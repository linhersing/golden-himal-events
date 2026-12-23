import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {strFromU8,unzipSync} from 'fflate';
import {handleE2E} from '../backend/staging-e2e.js';
import {bulkFixture} from './fixtures/registration-bulk.mjs';

const origin='https://example.invalid';
function download(f,role,scope,requestOrigin=origin,locale='en'){
 const token=role?createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update(role).digest('hex'):null;
 const headers={Origin:requestOrigin,'Content-Type':'application/json'};
 if(token)headers.Cookie='__Host-ghv-e2e='+token;
 return handleE2E(new Request(origin+'/api/e2e/'+scope+'-export?lang='+locale,{method:'POST',headers,body:'{}'}),f.env);
}
async function workbook(response){
 assert.equal(response.status,200,await response.clone().text().then(s=>s.startsWith('{')?s:''));
 assert.match(response.headers.get('content-type'),/spreadsheetml/);
 assert.equal(response.headers.get('cache-control'),'no-store');
 return Object.fromEntries(Object.entries(unzipSync(new Uint8Array(await response.arrayBuffer()))).map(([name,bytes])=>[name,strFromU8(bytes)]));
}

test('staff workbook downloads are audited, complete beyond 500 rows and role scoped',async()=>{
 const f=bulkFixture(502);
 try{
  for(const file of ['1011_frontline_2027_registration_STAGING_ONLY.sql','1013_muse_audition_details_STAGING_ONLY.sql','1015_muse_contact_handle_STAGING_ONLY.sql','1019_frontline_age_registration_STAGING_ONLY.sql']){
   f.sqlite.exec(readFileSync(new URL('../backend/migrations/'+file,import.meta.url),'utf8'));
  }
  f.env.STAGING_MUSE_AUDITION_ENABLED='true';
  f.env.STAGING_FIVE_DEMO_REHEARSAL='true';
  const personal='EXAMPLE private legal name';
  f.sqlite.prepare("INSERT INTO e2e_muse_audition_details(application_id,full_name,contact_phone,contact_email,city,street_address,educational_background,short_description,musical_training,updated_at,contact_handle) VALUES(?,?,?,?,?,?,?,?,?,1,?)")
   .run(f.ids[1],personal,'+977 9870000000','private@example.invalid','Fictional City','Private Address','Example School','Example Bio','Example Training','Private Chat');
  f.sqlite.prepare("UPDATE e2e_applications SET stage_name='=1+1',payment_status='simulated_paid' WHERE id=?").run(f.ids[1]);
  f.sqlite.prepare('INSERT INTO e2e_test_application_approvals VALUES(?,?,1)').run(f.ids[1],'organizer');
  f.sqlite.prepare("INSERT INTO e2e_frontline_age_registration VALUES(?,'B',1)").run(f.ids[1]);

  assert.equal((await download(f,null,'organizer')).status,401);
  assert.equal((await download(f,'member','organizer')).status,403);
  assert.equal((await download(f,'reviewer','organizer')).status,403);
  assert.equal((await download(f,'organizer','reviewer')).status,403);
  assert.equal((await download(f,'organizer','organizer','https://wrong.example')).status,403);
  const org=await workbook(await download(f,'organizer','organizer'));
  assert.match(org['xl/worksheets/sheet1.xml'],/<f>COUNTIF/);
  assert.ok(org['xl/charts/chart1.xml'].includes('<c:doughnutChart>'));
  assert.ok(org['xl/charts/chart2.xml'].includes('<c:barChart>'));
  const roster=org['xl/worksheets/sheet2.xml'];
  assert.match(roster,/<autoFilter ref="A1:[A-Z]+503"/);
  assert.match(roster,/<c r="[^"]+" t="inlineStr"><is><t xml:space="preserve">=1\+1<\/t>/);
  assert.match(roster,/EXAMPLE private legal name/);
  assert.match(roster,/private@example\.invalid/);
  assert.ok(roster.includes('Age 18+')&&roster.includes('Single competition group'));
  assert.doesNotMatch(roster,/birth_date/);
  assert.match(roster,/TEST Singer 502/);
  assert.doesNotMatch(roster,/entrant-502/);
  assert.ok(org['xl/worksheets/_rels/sheet2.xml.rels'].includes('TEST_BULK05'));
  const judge=await workbook(await download(f,'reviewer','reviewer'));
  const judgeText=Object.values(judge).join('');
  assert.match(judgeText,/02000000-0000-4000-8000-000000000002/);
  assert.doesNotMatch(judgeText,/TEST Singer 502|Private Address|private@example\.invalid|EXAMPLE private legal name/);
  const audit=f.sqlite.prepare("SELECT actor_role,diff FROM e2e_staff_audit WHERE json_extract(diff,'$.access')='staff_excel_export' ORDER BY rowid").all();
  assert.deepEqual(audit.map(e=>[e.actor_role,JSON.parse(e.diff).entries]),[['organizer',502],['reviewer',1]]);
  assert.doesNotMatch(JSON.stringify(audit),/private@example\.invalid|Private Address/);
  const zh=await workbook(await download(f,'organizer','organizer',origin,'zh'));
  assert.ok(zh['xl/worksheets/sheet2.xml'].includes('觀看影片 5'));
  const ne=await workbook(await download(f,'reviewer','reviewer',origin,'ne'));
  assert.ok(ne['xl/worksheets/sheet1.xml'].includes('अङ्क दिन बाँकी'));
  f.sqlite.exec('DROP TABLE e2e_staff_audit');
  assert.equal((await download(f,'organizer','organizer')).status,503);
 }finally{f.close()}
});

test('an oversized workbook is refused without an audit success or partial rows',async()=>{
 const f=bulkFixture(2001);
 try{
  const response=await download(f,'organizer','organizer');
  assert.equal(response.status,413);
  assert.equal((await response.json()).error,'staff_excel_export_too_large');
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM e2e_staff_audit').get().n,0);
 }finally{f.close()}
});

test('reviewer workbook distinguishes zero, partial and complete per-song scores from a final score',async()=>{
 const {buildStaffWorkbook}=await import('../backend/staff-xlsx.js');
 const song={song_title:'TEST song',demo_url:'https://youtu.be/TEST_BULK01'};
 const scored={...song,my_score:{technique:0,interpretation:0}};
 const demo={phase:'demo',per_video_scoring:true};
 const entries=[
  {...demo,id:'none',demo_entries:[song,song]},
  {...demo,id:'partial',demo_entries:[scored,song]},
  {...demo,id:'all',demo_entries:[scored,scored]},
  {id:'final',phase:'final',demo_entries:[song,song],live_technique:20,live_interpretation:20,stage_presence:20,appearance:20}
 ];
 const workbook=buildStaffWorkbook({role:'reviewer',entries,locale:'en',exportedAt:1});
 const archive=unzipSync(new Uint8Array(workbook));
 const entriesXml=strFromU8(archive['xl/worksheets/sheet2.xml']);
 for(const [row,expected] of [[2,'Awaiting score'],[3,'Partially scored'],[4,'Scored'],[5,'Scored']])
  assert.ok(entriesXml.includes('<c r="F'+row+'" t="inlineStr"><is><t xml:space="preserve">'+expected+'</t>'),expected);
});

test('organizer can edit a modern stage name while stale affiliation writes are refused',async()=>{
 const f=bulkFixture(3);
 try{
  for(const file of ['1011_frontline_2027_registration_STAGING_ONLY.sql','1019_frontline_age_registration_STAGING_ONLY.sql'])
   f.sqlite.exec(readFileSync(new URL('../backend/migrations/'+file,import.meta.url),'utf8'));
  const id=f.ids[2];
  f.sqlite.prepare("UPDATE e2e_applications SET affiliation='' WHERE id=?").run(id);
  f.sqlite.prepare("INSERT INTO e2e_frontline_age_registration VALUES(?,'A',1)").run(id);
  const token=createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update('organizer').digest('hex');
  const headers={Origin:origin,'Content-Type':'application/json',Cookie:'__Host-ghv-e2e='+token};
  const search=await handleE2E(new Request(origin+'/api/e2e/organizer-registrations',{headers}),f.env);
  const row=(await search.json()).registrations.find(row=>row.id===id);
  assert.equal(row.uses_legacy_affiliation,0);
  const payload={id,action:'edit',version:row.version,updated_at:row.updated_at,stage_name:'Corrected name'};
  const change=body=>handleE2E(new Request(origin+'/api/e2e/organizer-registration-action',{method:'POST',headers,body:JSON.stringify(body)}),f.env);
  assert.equal((await change({...payload,affiliation:'Stale field'})).status,422);
  const edited=await change(payload);
  assert.equal(edited.status,200,await edited.clone().text());
  const saved=f.sqlite.prepare('SELECT stage_name,affiliation FROM e2e_applications WHERE id=?').get(id);
  assert.equal(saved.stage_name,payload.stage_name);
  assert.equal(saved.affiliation,'');
 }finally{f.close()}
});

test('organizer online sheet preview (format=json) returns audited no-store sheets with safe links and rejects non-organizers',async()=>{
 const f=bulkFixture(3);
 try{
  const orgToken=createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update('organizer').digest('hex');
  const revToken=createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update('reviewer').digest('hex');
  const req=(token,lang='zh')=>handleE2E(new Request(origin+'/api/e2e/organizer-export?format=json&lang='+lang,{
   method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:'__Host-ghv-e2e='+token},body:'{}'
  }),f.env);

  const denied=await req(revToken);
  assert.equal(denied.status,403);

  const res=await req(orgToken,'zh');
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
  const data=await res.json();
  assert.equal(data.ok,true);
  assert.equal(data.role,'organizer');
  assert.equal(data.total,3);
  assert.equal(data.sheets.length,2);
  assert.equal(data.sheets[0].id,'entries');
  assert.equal(data.sheets[0].rows.length,3);
  assert.equal(data.sheets[1].id,'songs');
  const audit=f.sqlite.prepare("SELECT actor_role,diff FROM e2e_staff_audit WHERE json_extract(diff,'$.access')='staff_sheet_preview'").all();
  assert.equal(audit.length,1);
  assert.equal(audit[0].actor_role,'organizer');
  assert.equal(JSON.parse(audit[0].diff).entries,3);
 }finally{f.close()}
});


test('a malformed legacy date does not take down the whole organizer preview',async()=>{
 const f=bulkFixture(4);
 try{
  f.sqlite.prepare("UPDATE e2e_applications SET created_at='unknown' WHERE id=?").run(f.ids[1]);
  const token=createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update('organizer').digest('hex');
  const res=await handleE2E(new Request(origin+'/api/e2e/organizer-export?format=json&lang=zh',{
   method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:'__Host-ghv-e2e='+token},body:'{}'
  }),f.env);
  assert.equal(res.status,200);
  const {sheets}=await res.json();
  assert.equal(sheets[0].rows.length,4);
  const col=sheets[0].columns.findIndex(c=>c.key==='submittedAt');
  assert.equal(sheets[0].rows.find(r=>r.id===f.ids[1]).cells[col],'');
  assert.ok(sheets[0].rows.find(r=>r.id===f.ids[0]).cells[col]);
 }finally{f.close()}
});
