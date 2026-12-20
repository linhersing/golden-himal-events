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
test('same verified mailbox enters official season once despite withdrawn TEST entry',async t=>{
 t.mock.method(Date,'now',()=>Date.parse('2027-01-05T12:00:00Z'));
 const db=new DatabaseSync(':memory:');
 const inbox=[];
 db.exec(await readFile(new URL('../backend/migrations/1000_e2e_staging_acceptance_ONLY.sql',import.meta.url),'utf8'));
 const env={DB:dbAdapter(db),STAGING_E2E_ENABLED:'true',STAGING_ONLINE_JUDGING_MODE:'all_stages_test',
  STAGING_IDENTITY_SECRET:'J'.repeat(64),STAGING_SUBMISSION_MODE:'links',
  STAGING_ALLOWED_EMAILS:'singer@example.invalid,other@example.invalid',
  STAGING_REVIEWER_EMAILS:'judge@example.invalid',
  STAGING_FROM_EMAIL:'test@example.invalid',EMAIL:{async send(m){inbox.push(m)}}};
 const live=new DatabaseSync(':memory:');
 live.exec(await readFile(new URL('../backend/migrations/1000_e2e_staging_acceptance_ONLY.sql',import.meta.url),'utf8'));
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
