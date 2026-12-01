import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {strFromU8,unzipSync} from 'fflate';
import {maximumBirthDate} from '../backend/frontline-2027.js';
import {MUSE_FIELDS} from '../backend/muse-audition.js';
import {fixtures,isolatedStaffRuntime} from '../tests/fixtures/staff-workerd.mjs';

const [dependencies,evidence]=process.argv.slice(2);
if(!dependencies||!evidence)throw Error('Usage: node scripts/december-acceptance-isolated-test.mjs <runtime tools> <evidence directory>');
const count=60;
const f=await isolatedStaffRuntime(process.cwd(),dependencies,undefined,{publicMemberCount:count,age:true,privateEvidence:true});
const api=async(role,path,body)=>{
 if(role==='organizer'&&body&&['approve-test-application','request-video-supplement'].includes(path)){
  const snapshot=await f.fetchFor(role,'/api/e2e/organizer-queue?view=workbench&id='+body.application_id);
  body={...body,expected_review_revision:snapshot.data.applications[0]?.review_revision};
 }
 return f.fetchFor(role,'/api/e2e/'+path,body);
};
const idFor=i=>i?'public-member-'+i:'public-member';
const assertStatus=(result,expected)=>assert.equal(result.status,expected,JSON.stringify(result.data));
const read=(role,id)=>api(role,'applications').then(r=>r.data.applications.find(row=>row.id===id));
const privateData={full_name:'TEST Legal Name',contact_phone:'+977 9800000000',contact_email:'qa@example.invalid',contact_handle:'TEST messenger',
 city:'TEST City',street_address:'TEST Tol',educational_background:'TEST training and occupation',short_description:'TEST intro',musical_training:'TEST music background'};
const demos=Array.from({length:5},(_,i)=>({song_title:'TEST Song '+(i+1),original_artist:'TEST Artist',song_language:'Nepali',demo_url:'https://youtu.be/TEST_DQA00'+i}));
const birth=maximumBirthDate(),tomorrow=new Date(Date.parse(birth)+86400000).toISOString().slice(0,10);
const payload={round_code:'2027-01',competition_region:'A',birth_date:birth,province:'bagmati',location_detail:'TEST Municipality',location_basis:'work',
 stage_name:'TEST December Singer',song_key:'Unknown',...demos[0],demo_entries:demos,no_exclusive_contract:true,video_confirmed:true,nonreligious_song_ack:true,...privateData};
const edits={application_id:null,stage_name:'TEST Edited Stage',song_key:'Unknown',...demos[0],...privateData,
 full_name:'TEST Edited Legal Name',educational_background:'TEST changed education and occupation'};

function fictionalPdf(label){
 const content='BT /F1 16 Tf 48 720 Td (TEST ONLY - '+label+') Tj ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
  '<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 let pdf='%PDF-1.4\n';
 const offsets=objects.map((object,i)=>{const offset=pdf.length;pdf+=(i+1)+' 0 obj\n'+object+'\nendobj\n';return offset});
 const xref=pdf.length;
 pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(offset=>String(offset).padStart(10,'0')+' 00000 n \n').join('')+
  'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(pdf);
}

try{
 for(const [value,error] of [[tomorrow,'age_below_18'],['2008-02-30','birth_date_invalid'],[undefined,'birth_date_invalid']]){
  const result=await api('public-member','applications',{...payload,birth_date:value,frontline_2027:false,eligibility_basis:'graduated',category:'university'});
  assertStatus(result,422);assert.equal(result.data.error,error);
 }
 const started=performance.now();
 const requests=Array.from({length:count},(_,i)=>api(idFor(i),'applications',{...payload,stage_name:payload.stage_name+' '+i}));
 const allResults=await Promise.all([...requests,api(idFor(count-1),'applications',payload)]);
 const finalPair=allResults.slice(-2).sort((a,b)=>a.status-b.status);
 assertStatus(finalPair[0],201);assertStatus(finalPair[1],409);
 assert.equal(finalPair[1].data.error,'duplicate_round');
 const results=[...allResults.slice(0,-2),finalPair[0]];
 const burstMs=Math.round(performance.now()-started);
 for(const result of results)assertStatus(result,201);
 const ids=results.map(r=>r.data.application_id);
 assert.equal(new Set(ids).size,count);
 const [id,expiring,proof]=ids;
 const duplicate=await api('public-member','applications',payload);
 assert.equal(duplicate.status,409,JSON.stringify(duplicate.data));
 assert.equal((await f.db.prepare('SELECT count(*) AS n FROM e2e_frontline_age_registration').first()).n,count);
 const own=await read('public-member',id);
 const judge=(await api('reviewer','organizer-contact?id='+id+'&section=contact'));
 assertStatus(judge,403);
 const contact={};
 for(const section of ['identity','contact','address','background']){
  const result=await api('organizer','organizer-contact?id='+id+'&section='+section);
  assertStatus(result,200);assert.equal(result.cache,'no-store');Object.assign(contact,result.data.contact);
 }
 assert.deepEqual(contact,privateData);
 const raw=await f.db.prepare('SELECT '+MUSE_FIELDS.join(',')+' FROM e2e_muse_audition_details WHERE application_id=?').bind(id).first();
 assert.deepEqual(raw,privateData);
 assert.deepEqual(Object.fromEntries(MUSE_FIELDS.map(k=>[k,own[k]])),privateData);
 assert.equal(own.eligibility_basis,'age_18');
 assert.equal(own.affiliation,'');
 assert.equal('birth_date' in own,false);
 const roster=(await api('organizer','organizer-queue')).data.applications.find(a=>a.id===id);
 assert.ok(roster);
 assert.deepEqual(roster.demo_entries.map(x=>x.demo_url),demos.map(x=>x.demo_url));
 for(const k of MUSE_FIELDS)assert.equal(k in roster,false);
 assertStatus(await api('member','update-application',{...edits,application_id:id}),404);
 assertStatus(await api('public-member','update-application',{...edits,application_id:id,affiliation:'TEST stale field'}),422);
 assertStatus(await api('public-member','update-application',{...edits,application_id:id}),200);
 const changed=await read('public-member',id);
 assert.equal(changed.full_name,edits.full_name);assert.equal(changed.stage_name,edits.stage_name);
 assert.equal(changed.educational_background,edits.educational_background);
 const supplement=await api('organizer','request-video-supplement',{application_id:id});
 assertStatus(supplement,200);
 const correction={application_id:id,demo_url:'https://youtu.be/TEST_QAFIX1',stage_name:'TEST Supplement Name'};
 assertStatus(await api('public-member','submit-video-supplement',{...correction,affiliation:'TEST stale field'}),422);
 assertStatus(await api('public-member','submit-video-supplement',correction),200);
 assertStatus(await api('public-member','submit-video-supplement',correction),409);
 const updated=await read('public-member',id);
 assert.equal(updated.demo_entries[0].demo_url,correction.demo_url);
 assert.deepEqual(updated.demo_entries.slice(1).map(song=>song.demo_url),demos.slice(1).map(song=>song.demo_url));
 assert.equal((await api('organizer','organizer-queue')).data.applications.find(a=>a.id===id).demo_entries[0].demo_url,correction.demo_url);
 assertStatus(await api('organizer','request-video-supplement',{application_id:expiring}),200);
 await f.db.prepare('UPDATE e2e_test_video_supplements SET requested_at=unixepoch()-172800 WHERE application_id=?').bind(expiring).run();
 assert.equal((await read('public-member-1',expiring)).video_supplement_state,'expired');
 assertStatus(await api('public-member-1','submit-video-supplement',{...correction,application_id:expiring}),409);
 assert.equal((await read('public-member-1',expiring)).demo_url,demos[0].demo_url);
 const upload='/api/e2e/demo-upload?kind=eligibility&application='+proof;
 const download=upload.replace('demo-upload','demo-download');
 assert.equal((await f.requestFor('public-member-2',upload,Buffer.alloc(125),'application/pdf')).status,415);
 const labels=['Fictional identity card','Fictional birth certificate','Fictional student ID','Fictional work ID'];
 for(const label of labels){
  const pdf=fictionalPdf(label);
  assert.equal((await f.requestFor('public-member-2',upload,pdf,'application/pdf')).status,200);
  const allowed=await f.requestFor('organizer',download);
  assert.equal(allowed.status,200);assert.equal(allowed.headers.get('cache-control'),'no-store');assert.equal(allowed.headers.get('content-security-policy'),'sandbox');
  assert.deepEqual(Buffer.from(await allowed.arrayBuffer()),pdf);
  assert.equal((await f.requestFor('public-member-2',download)).status,200);
  assert.equal((await f.requestFor('public-member',download)).status,404);
  assert.equal((await f.requestFor('reviewer',download)).status,404);
  assert.equal((await f.requestFor('guest',download)).status,401);
  assert.equal((await f.bucket.list()).objects.length,1);
 }
 assertStatus(await api('public-member-2','delete-my-data',{}),200);
 assert.equal((await f.bucket.list()).objects.length,0);
 assert.equal((await f.requestFor('organizer',download)).status,404);
 assert.equal((await f.db.prepare('SELECT count(*) AS n FROM e2e_removed_member_media').first()).n,0);
 const xlsx=async(role,scope)=>{
  const response=await f.requestFor(role,'/api/e2e/'+scope+'-export?lang=en',{});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  return Object.fromEntries(Object.entries(unzipSync(new Uint8Array(await response.arrayBuffer())))
   .map(([name,bytes])=>[name,strFromU8(bytes)]));
 };
 const finalist=fixtures.at(-1);
 for(const [judge,technique] of [['reviewer',38],['reviewer-two',25]]){
  const auth=await api(judge,'me');
  await f.db.prepare("INSERT INTO e2e_live_scores VALUES(?,?,'final',?,12,11,6,1,unixepoch())").bind(finalist.id,auth.data.account.id,technique).run();
 }
 const all=await xlsx('organizer','organizer');
 const entries=all['xl/worksheets/sheet2.xml'];
 assert.match(entries,/<autoFilter /);
 assert.ok(entries.includes(privateData.contact_email)&&entries.includes(edits.full_name));
 assert.ok(all['xl/charts/chart1.xml'].includes('<c:doughnutChart>')&&all['xl/charts/chart2.xml'].includes('<c:barChart>'));
 const songLinks=all['xl/worksheets/_rels/sheet2.xml.rels'];
 for(const link of [correction.demo_url,...demos.slice(1).map(song=>song.demo_url)])assert.ok(songLinks.includes(link));
 for(const [judge,myScore,otherScore] of [['reviewer',67,54],['reviewer-two',54,67]]){
  const excel=await xlsx(judge,'reviewer');
  const reviewerRows=excel['xl/worksheets/sheet2.xml'];
  assert.ok(reviewerRows.includes(finalist.id));
  assert.ok(reviewerRows.includes('<v>'+myScore+'</v>'));
  assert.ok(!reviewerRows.includes('<v>'+otherScore+'</v>'));
  assert.ok(!Object.values(excel).join('').includes(privateData.contact_email));
  assert.equal((await f.requestFor(judge,'/api/e2e/organizer-export',{})).status,403);
 }
 assert.equal((await f.requestFor('guest','/api/e2e/organizer-export',{})).status,401);
 const result={result:'PASS',excel:'organizer contacts, filters, charts and five links; each reviewer sees only their own distinguishable score',runtime:'Cloudflare workerd/D1 and private R2 emulator with synthetic records',successfulConcurrentSubmissions:count,burstMs,duplicateRejected:duplicate.status,age:'18th birthday accepted, underage/missing/impossible dates rejected, DOB absent from readback',database:'all 9 controlled fields match member, D1 and organizer sections; 5 links match organizer queue',edit:'member name, legal name and background saved',supplement:'valid first Demo replaces only position 1, duplicates and 48-hour expiry rejected',privateEvidence:'4 independent fictional alternatives; owner and organizer only; replacement and account erase removed R2 objects'};
 await mkdir(evidence,{recursive:true});
 await writeFile(join(evidence,'december-acceptance-workerd.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
}finally{await f.close()}
