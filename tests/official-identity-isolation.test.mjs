import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import worker from '../backend/staging-registration-worker.js';
import {bulkFixture} from './fixtures/registration-bulk.mjs';

const host='https://example.invalid';
const request=(path,body,cookie)=>new Request(host+'/api/e2e/'+path,{method:'POST',
 headers:{Origin:host,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},
 body:JSON.stringify(body)});
const read=(path,cookie)=>new Request(host+'/api/e2e/'+path,{headers:{Cookie:cookie}});
function dbAdapter(db){return {prepare(sql){let args=[];return {
 bind(...v){args=v;return this},
 first(){return db.prepare(sql).get(...args)||null},
 all(){return {results:db.prepare(sql).all(...args)}},
 run(){const r=db.prepare(sql).run(...args);return {meta:{changes:r.changes}}}
}},batch(statements){
 db.exec('BEGIN');
 try{const results=statements.map(statement=>statement.run());db.exec('COMMIT');return results}
 catch(error){db.exec('ROLLBACK');throw error}
}}}
test('official mailbox blocked until organizer recycles TEST entry, then may enter once',async t=>{
 t.mock.method(Date,'now',()=>Date.parse('2027-01-05T12:00:00Z'));
 const db=new DatabaseSync(':memory:');
 const inbox=[];
 const schema=async db=>{for(const f of ['1000_e2e_staging_acceptance_ONLY.sql','1007_test_application_approval_STAGING_ONLY.sql','1009_test_video_supplements_STAGING_ONLY.sql','1014_demo_five_2027_STAGING_ONLY.sql','1016_january_demo_test_rosters_ONLY.sql','1017_staff_auth_limits_STAGING_ONLY.sql','1018_admin_registration_audit_STAGING_ONLY.sql'])db.exec(await readFile(new URL('../backend/migrations/'+f,import.meta.url),'utf8'))};
 await schema(db);
 const env={DB:dbAdapter(db),STAGING_E2E_ENABLED:'true',STAGING_ONLINE_JUDGING_MODE:'all_stages_test',
  STAGING_IDENTITY_SECRET:'J'.repeat(64),STAGING_SUBMISSION_MODE:'links',
  STAGING_ALLOWED_EMAILS:'singer@example.invalid,other@example.invalid',
  STAGING_REVIEWER_EMAILS:'judge@example.invalid',
  STAGING_FROM_EMAIL:'test@example.invalid',EMAIL:{async send(m){inbox.push(m)}}};
 const live=new DatabaseSync(':memory:');
 await schema(live);
 env.E2E_DB=env.DB;
 async function auth(email,role){
  const start=await worker.fetch(request('request-code',{email,role}),env);
  assert.equal(start.status,200,email+' challenge');
  const {challenge_id}=await start.json();
  const code=inbox.at(-1).text.match(/\b\d{6}\b/)[0];
  const confirmed=await worker.fetch(request('verify-code',{challenge_id,code}),env);
  assert.equal(confirmed.status,200,email+' OTP');
  return confirmed.headers.get('set-cookie').split(';')[0];
 }
 try{
  const member=await auth('singer@example.invalid','member');

  const demo={round_code:'2027-01',category:'community',province:'gandaki',location_basis:'residence',
   affiliation:'FICTIONAL',stage_name:'Original Singer',song_title:'Original Song',
   original_artist:'TEST Artist',song_language:'Nepali',song_key:'C',demo_url:'https://youtu.be/dQw4w9WgXcQ',
   adult_confirmed:true,no_exclusive_contract:true};
  const first=await worker.fetch(request('applications',demo,member),env);
  assert.equal(first.status,201);
  db.exec("UPDATE e2e_applications SET phase='qualifier'; UPDATE e2e_applications SET phase='final',status='withdrawn'");
  env.GHV_REGISTRATION_WINDOW_MODE='official';
  const check=()=>worker.fetch(read('applications',member),env);
  assert.equal((await check()).status,503);
  env.OFFICIAL_DB=env.E2E_DB;
  assert.equal((await check()).status,503);
  env.OFFICIAL_DB=dbAdapter(live);
  assert.equal((await check()).status,503);
  live.exec(await readFile(new URL('../backend/official-2027-init.sql',import.meta.url),'utf8'));
  assert.equal((await check()).status,401);
  const real=await auth('singer@example.invalid','member');
  assert.deepEqual((await (await worker.fetch(read('applications',real),env)).json()).applications,[]);
  assert.equal((await worker.fetch(request('applications',demo,real),env)).status,409);
  db.exec("INSERT INTO e2e_staff_audit SELECT 'recycle','organizer','organizer',id,'delete','success',1,NULL FROM e2e_applications; INSERT INTO e2e_registration_controls SELECT id,'deleted','withdrawn',1,'recycle' FROM e2e_applications");
  const results=await Promise.all([1,2].map(()=>worker.fetch(request('applications',demo,real),env)));
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
  assert.equal((await results.find(r=>r.status===409).json()).error,'duplicate_round');
  assert.equal(live.prepare('SELECT COUNT(*) n FROM e2e_applications').get().n,1);
  assert.equal(db.prepare('SELECT status FROM e2e_applications').get().status,'withdrawn');
  assert.equal(live.prepare('SELECT status FROM e2e_applications').get().status,'submitted');
  env.E2E_DB=dbAdapter(live);
  assert.equal((await check()).status,503);
 }finally{live.close();db.close()}
});
test('approved scored entrant leaves active list and retains approval and score',async()=>{
 const f=bulkFixture(3);
 try{
  const id=f.ids[0];
  f.sqlite.prepare("INSERT INTO e2e_test_application_approvals VALUES(?,'organizer',1)").run(id);
  const plan=await (await f.call('preview',{ids:[id],action:'delete',force:true})).json();
  assert.equal(plan.total,1);
  const result=await (await f.call('apply',{batch_id:plan.batch_id,confirmation:'DELETE TEST',offset:0})).json();
  assert.equal(result.current_applied,1);
  assert.equal(f.sqlite.prepare("SELECT state FROM e2e_admin_registrations WHERE id=?").get(id).state,'deleted');
  for(const table of ['e2e_test_application_approvals','e2e_judge_scores'])assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM '+table+' WHERE application_id=?').get(id).n,1);
 }finally{f.close()}
});

test('organizer recycling permits a fresh five-song entry and blocks restoring the replaced entry',async()=>{
 const f=bulkFixture(0);
 try{
  f.env.GHV_ORGANIZER_REREGISTRATION_ENABLED='true';
  f.env.STAGING_FIVE_DEMO_ENABLED='true'; f.env.STAGING_PER_VIDEO_JUDGING_ENABLED='true';
  const {createHmac}=await import('node:crypto');
  const {handleE2E}=await import('../backend/staging-e2e.js');
  const cookie='__Host-ghv-e2e='+createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update('member').digest('hex');
  const submit=body=>handleE2E(request('applications',body,cookie),f.env);
  const member=async(path,body)=>handleE2E(request(path,body,cookie),f.env);
  const entries=Array.from({length:5},(_,i)=>({song_title:'Song '+i,original_artist:'Singer',song_language:'Nepali',demo_url:'https://youtu.be/DEMO000000'+i}));
  const demo={round_code:'2027-01',category:'community',province:'gandaki',location_basis:'residence',affiliation:'Fixture',stage_name:'Singer',song_key:'C',adult_confirmed:true,no_exclusive_contract:true,...entries[0],demo_entries:entries};
  const first=await submit(demo);assert.equal(first.status,201,await first.clone().text());const {application_id:old}=await first.json();
  assert.equal((await submit(demo)).status,409);
  assert.equal((await member('delete-application',{application_id:old})).status,409);
  assert.equal((await member('close-my-account',{})).status,409);
  assert.equal((await member('withdraw-entry',{application_id:old})).status,200);
  assert.equal((await submit(demo)).status,409);
  const plan=await (await f.call('preview',{ids:[old],action:'delete',force:true})).json();assert.equal(plan.total,1);
  assert.equal((await (await f.call('apply',{batch_id:plan.batch_id,confirmation:'DELETE TEST',offset:0})).json()).current_applied,1);
  assert.deepEqual((await (await handleE2E(read('applications',cookie),f.env)).json()).applications,[]);
  const tooMany={...demo,demo_entries:[...entries,{...entries[0],demo_url:'https://youtu.be/DEMO0000006'}]};
  assert.equal((await submit(tooMany)).status,422);
  const retries=await Promise.all([submit(demo),submit(demo)]);assert.deepEqual(retries.map(r=>r.status).sort(),[201,409]);
  const replacement=(await retries.find(r=>r.status===201).json()).application_id;assert.notEqual(replacement,old);
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) n FROM e2e_demo_2027_videos WHERE application_id=?").get(old).n,5);
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) n FROM e2e_demo_2027_videos WHERE application_id=?").get(replacement).n,5);
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) n FROM e2e_admin_registrations WHERE state<>'deleted'").get().n,1);
  const restore=await (await f.call('preview',{ids:[old],action:'restore',force:true})).json();
  const result=await (await f.call('apply',{batch_id:restore.batch_id,confirmation:'RESTORE TEST',offset:0})).json();
  assert.equal(result.conflict,1);assert.equal(result.current_applied,0);
  assert.equal(f.sqlite.prepare("SELECT state FROM e2e_admin_registrations WHERE id=?").get(old).state,'deleted');
 }finally{f.close()}
});

test('the same contact email cannot win two concurrent registrations under different logins',async()=>{
 const f=bulkFixture(0);
 try{
  for(const file of ['1013_muse_audition_details_STAGING_ONLY.sql','1015_muse_contact_handle_STAGING_ONLY.sql'])f.sqlite.exec(await readFile(new URL('../backend/migrations/'+file,import.meta.url),'utf8'));
  f.env.GHV_ORGANIZER_REREGISTRATION_ENABLED='true';f.env.STAGING_MUSE_AUDITION_ENABLED='true';
  const {createHmac}=await import('node:crypto');const {handleE2E}=await import('../backend/staging-e2e.js');
  const hash=s=>createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update(s).digest('hex');
  f.env.STAGING_ALLOWED_EMAILS+=',second@example.invalid';
  f.sqlite.prepare('INSERT INTO e2e_accounts VALUES(?,?,?,?,?,?)').run('second',hash('email:second@example.invalid'),'fixture','member',1,1);
  f.sqlite.prepare('INSERT INTO e2e_sessions VALUES(?,?,?,?)').run(hash('session:'+hash('second')),'second',4102444800,1);
  const c=id=>'__Host-ghv-e2e='+hash(id);
  const demo={round_code:'2027-01',category:'community',province:'gandaki',location_basis:'residence',affiliation:'Fixture',stage_name:'Singer',song_key:'C',adult_confirmed:true,no_exclusive_contract:true,song_title:'Song',original_artist:'Author',song_language:'Nepali',demo_url:'https://youtu.be/DEMO0000000',full_name:'Fixture Singer',contact_phone:'9800000000',contact_email:'same@example.invalid',contact_handle:'fixture',city:'Fixture',street_address:'Fixture Street',educational_background:'Fixture Education',short_description:'Fixture description',musical_training:'Fixture training'};
  const submit=(id,body)=>handleE2E(request('applications',body,c(id)),f.env);
  const results=await Promise.all([submit('member',demo),submit('second',{...demo,contact_email:' SAME@EXAMPLE.INVALID '})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
  const old=(await results.find(r=>r.status===201).json()).application_id;
  const other=results[0].status===201?'second':'member';
  const plan=await (await f.call('preview',{ids:[old],action:'delete',force:true})).json();
  assert.equal((await (await f.call('apply',{batch_id:plan.batch_id,confirmation:'DELETE TEST',offset:0})).json()).current_applied,1);
  const replacement=await submit(other,demo);assert.equal(replacement.status,201,await replacement.clone().text());
  const restore=await (await f.call('preview',{ids:[old],action:'restore',force:true})).json();
  assert.equal((await (await f.call('apply',{batch_id:restore.batch_id,confirmation:'RESTORE TEST',offset:0})).json()).conflict,1);
 }finally{f.close()}
});

test('archiving frees the submitted stream position and restoration restores its ownership without deleting the receipt',async()=>{
 const f=bulkFixture(1);
 try{
  for(const file of ['1029_stream_intents_TEST_ONLY.sql','1030_stream_sources_v2_TEST_ONLY.sql'])f.sqlite.exec(await readFile(new URL('../backend/migrations/'+file,import.meta.url),'utf8'));
  const {archiveRecycled}=await import('../backend/registration-reentry.js');
  const old=f.ids[0],owner='entrant-1';
  f.sqlite.prepare("INSERT INTO e2e_stream_intents_test(id,account_id,round_code,position,created_at,expires_at,state,reserved_seconds,bytes,mime,uid,duration_seconds) VALUES('intent',?,'2027-01',1,1,2,'ready',90,10,'video/mp4',?,70)").run(owner,'a'.repeat(32));
  f.sqlite.prepare("INSERT INTO e2e_stream_receipts_test VALUES(?,1,'intent',?,'2027-01')").run(old,owner);
  f.sqlite.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,original_bytes,format_hint,reserved_seconds,state,source_uid,source_seconds,final_seconds) VALUES('source',?,'2027-01',2,'key',1,2,10,'mp4',390,'ready',?,70,70)").run(owner,'b'.repeat(32));
  f.sqlite.prepare("INSERT INTO e2e_stream_receipts_v2_test VALUES(?,2,'source',?,'2027-01')").run(old,owner);
  const plan=await (await f.call('preview',{ids:[old],action:'delete',force:true})).json();
  assert.equal((await (await f.call('apply',{batch_id:plan.batch_id,confirmation:'DELETE TEST',offset:0})).json()).current_applied,1);
  await f.env.DB.batch(await archiveRecycled(f.env.DB,owner,'2027-01',2,'archive-event'));
  for(const table of ['e2e_stream_intents_test','e2e_stream_sources_v2_test','e2e_stream_receipts_test','e2e_stream_receipts_v2_test'])assert.equal(f.sqlite.prepare('SELECT account_id FROM '+table).get().account_id,'recycled:'+old);
  const restore=await (await f.call('preview',{ids:[old],action:'restore',force:true})).json();
  assert.equal((await (await f.call('apply',{batch_id:restore.batch_id,confirmation:'RESTORE TEST',offset:0})).json()).current_applied,1);
  for(const table of ['e2e_stream_intents_test','e2e_stream_sources_v2_test','e2e_stream_receipts_test','e2e_stream_receipts_v2_test'])assert.equal(f.sqlite.prepare('SELECT account_id FROM '+table).get().account_id,owner);
 }finally{f.close()}
});

test('organizer purge permanently deletes promoted (qualifier/final) and withdrawn recycle-bin entries and allows immediate re-registration',async()=>{
 const f=bulkFixture(0);
 try{
  f.env.GHV_ORGANIZER_REREGISTRATION_ENABLED='true';
  const {createHmac}=await import('node:crypto');
  const {handleE2E}=await import('../backend/staging-e2e.js');
  const hash=s=>createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update(s).digest('hex');
  const memberCookie='__Host-ghv-e2e='+hash('member');
  const orgCookie='__Host-ghv-e2e='+hash('organizer');
  const demo={round_code:'2027-01',category:'community',province:'gandaki',location_basis:'residence',affiliation:'Fixture',stage_name:'Promoted Singer',song_title:'Song',original_artist:'Artist',song_language:'Nepali',song_key:'C',demo_url:'https://youtu.be/DEMO0000001',adult_confirmed:true,no_exclusive_contract:true};
  const first=await handleE2E(request('applications',demo,memberCookie),f.env);
  assert.equal(first.status,201);
  const {application_id:appId}=await first.json();
  // Promote to qualifier (protected=1 and guarded by e2e_stage_quota trigger) then move to recycle bin
  f.sqlite.prepare("UPDATE e2e_applications SET phase='qualifier',status='shortlisted' WHERE id=?").run(appId);
  const plan=await (await f.call('preview',{ids:[appId],action:'delete',force:true})).json();
  assert.equal((await (await f.call('apply',{batch_id:plan.batch_id,confirmation:'DELETE TEST',offset:0})).json()).current_applied,1);
  // Permanently purge recycle bin
  const purged=await handleE2E(new Request('https://example.invalid/api/e2e/organizer-registration-purge',{method:'POST',headers:{Origin:'https://example.invalid','Content-Type':'application/json',Cookie:orgCookie},body:JSON.stringify({all:true})}),f.env);
  assert.equal(purged.status,200,await purged.clone().text());
  assert.equal((await purged.json()).purged,1);
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM e2e_applications').get().n,0);
  // Preserve trigger must still be restored after batch
  const trig=f.sqlite.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name='e2e_managed_registration_preserve_delete'").get();
  assert.equal(trig?.name,'e2e_managed_registration_preserve_delete');
 }finally{f.close()}
});

test('GHV_OFFICIAL_SINGLE_DB allows official mode on E2E_DB while default still fails closed without OFFICIAL_DB',async t=>{
 t.mock.method(Date,'now',()=>Date.parse('2027-01-05T12:00:00Z'));
 const db=new DatabaseSync(':memory:');
 const inbox=[];
 for(const f of ['1000_e2e_staging_acceptance_ONLY.sql','1007_test_application_approval_STAGING_ONLY.sql','1009_test_video_supplements_STAGING_ONLY.sql','1014_demo_five_2027_STAGING_ONLY.sql','1016_january_demo_test_rosters_ONLY.sql','1017_staff_auth_limits_STAGING_ONLY.sql','1018_admin_registration_audit_STAGING_ONLY.sql'])
  db.exec(await readFile(new URL('../backend/migrations/'+f,import.meta.url),'utf8'));
 const adapter=dbAdapter(db);
 const env={DB:adapter,E2E_DB:adapter,STAGING_E2E_ENABLED:'true',STAGING_ONLINE_JUDGING_MODE:'all_stages_test',
  STAGING_IDENTITY_SECRET:'K'.repeat(64),STAGING_SUBMISSION_MODE:'links',
  STAGING_ALLOWED_EMAILS:'singer@example.invalid',
  STAGING_FROM_EMAIL:'test@example.invalid',
  GHV_REGISTRATION_WINDOW_MODE:'official',
  EMAIL:{async send(m){inbox.push(m)}}};
 try{
  // Without GHV_OFFICIAL_SINGLE_DB, missing OFFICIAL_DB must still fail closed with 503.
  assert.equal((await worker.fetch(new Request(host+'/api/staging/registration-window'),env)).status,503);

  // With GHV_OFFICIAL_SINGLE_DB='true', official mode operates cleanly on E2E_DB.
  env.GHV_OFFICIAL_SINGLE_DB='true';
  const winRes=await worker.fetch(new Request(host+'/api/staging/registration-window'),env);
  assert.equal(winRes.status,200);
  const win=await winRes.json();
  assert.equal(win.officialMode,true);
  assert.equal(win.phase,'official_open');

  const start=await worker.fetch(request('request-code',{email:'singer@example.invalid',role:'member'}),env);
  assert.equal(start.status,200);
  const {challenge_id}=await start.json();
  const code=inbox.at(-1).text.match(/\b\d{6}\b/)[0];
  const confirmed=await worker.fetch(request('verify-code',{challenge_id,code}),env);
  assert.equal(confirmed.status,200);
  const member=confirmed.headers.get('set-cookie').split(';')[0];

  const demo={round_code:'2027-01',category:'community',province:'gandaki',location_basis:'residence',
   affiliation:'FICTIONAL',stage_name:'Official SingleDB Singer',song_title:'Song One',
   original_artist:'Artist',song_language:'Nepali',song_key:'C',demo_url:'https://youtu.be/dQw4w9WgXcQ',
   adult_confirmed:true,no_exclusive_contract:true};
  const first=await worker.fetch(request('applications',demo,member),env);
  assert.equal(first.status,201,await first.clone().text());
  const dup=await worker.fetch(request('applications',demo,member),env);
  assert.equal(dup.status,409);
  assert.equal((await dup.json()).error,'duplicate_round');
 }finally{db.close()}
});

