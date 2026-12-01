import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {handleE2E} from '../backend/staging-e2e.js';
import {bulkFixture} from './fixtures/registration-bulk.mjs';

function fixture(){
 const f=bulkFixture(6),origin='https://example.invalid';
 f.request=(path,actor='organizer',body)=>handleE2E(new Request(origin+'/api/e2e/'+path,{
  method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',
   Cookie:'__Host-ghv-e2e='+createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update(actor).digest('hex')},
  ...(body?{body:JSON.stringify(body)}:{})
 }),f.env);
 f.snapshot=async(id,actor='organizer')=>{
  const response=await f.request('organizer-queue?view=workbench&id='+id,actor);
  assert.equal(response.status,200);
  return (await response.json()).applications[0];
 };
 return f;
}

test('two organizers cannot approve and request corrections from the same stale snapshot',async()=>{
 const f=fixture();
 try{
  const id=f.ids[4],a=await f.snapshot(id),b=await f.snapshot(id,'other');
  assert.equal(typeof a.review_revision,'string');
  assert.equal(a.review_revision,b.review_revision);
  const before=f.sqlite.prepare('SELECT * FROM e2e_demo_2027_videos WHERE application_id=? ORDER BY position').all(id);
  assert.equal((await f.request('approve-test-application','organizer',{application_id:id,expected_review_revision:a.review_revision})).status,200);
  assert.equal((await f.request('request-video-supplement','other',{application_id:id,expected_review_revision:b.review_revision})).status,409);
  assert.equal((await f.request('approve-test-application','other',{application_id:id,expected_review_revision:b.review_revision})).status,409);
  assert.equal(f.sqlite.prepare('SELECT approved_by FROM e2e_test_application_approvals WHERE application_id=?').get(id).approved_by,'organizer');
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM e2e_test_video_supplements WHERE application_id=?').get(id).n,0);
  assert.equal((await f.request('organizer-registration-action','other',{id,action:'disable',version:0,updated_at:1})).status,409);
  assert.deepEqual(f.sqlite.prepare('SELECT * FROM e2e_demo_2027_videos WHERE application_id=? ORDER BY position').all(id),before);
  const id2=f.ids[3],snap=await f.snapshot(id2);
  assert.equal((await f.request('request-video-supplement','other',{application_id:id2,expected_review_revision:snap.review_revision})).status,200);
  assert.equal((await f.request('approve-test-application','organizer',{application_id:id2,expected_review_revision:snap.review_revision})).status,409);
  assert.equal((await f.snapshot(id2)).video_supplement_state,'pending');
  assert.equal(f.sqlite.prepare('SELECT requested_by FROM e2e_test_video_supplements WHERE application_id=?').get(id2).requested_by,'other');
 }finally{f.close()}
});

test('a review audit failure rolls back approval and the concurrency token together',async()=>{
 const f=fixture();
 try{
  const id=f.ids[4],before=await f.snapshot(id);
  f.setFail(true);
  assert.equal((await f.request('approve-test-application','organizer',{application_id:id,expected_review_revision:before.review_revision})).status,503);
  f.setFail(false);
  assert.equal((await f.snapshot(id)).review_revision,before.review_revision);
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM e2e_test_application_approvals WHERE application_id=?').get(id).n,0);
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) n FROM e2e_staff_audit WHERE json_extract(diff,'$.access')='registration_review'").get().n,0);
 }finally{f.close()}
});

test('review refuses blind or stale edits while allowing two organizers on different records',async()=>{
 const f=fixture();
 try{
  const id=f.ids[2],old=await f.snapshot(id);
  assert.equal((await f.request('approve-test-application','organizer',{application_id:id})).status,428);
  assert.equal((await f.request('request-video-supplement','organizer',{application_id:id})).status,428);
  assert.equal((await f.request('approve-test-application','reviewer',{application_id:id,expected_review_revision:old.review_revision})).status,403);
  const changed=await f.request('organizer-registration-action','other',{id,action:'edit',version:0,updated_at:1,stage_name:'Fictional updated name',affiliation:'TEST College'});
  assert.equal(changed.status,200);
  assert.equal((await f.request('approve-test-application','organizer',{application_id:id,expected_review_revision:old.review_revision})).status,409);
  const fresh=await f.snapshot(id),second=await f.snapshot(f.ids[4],'other');
  const results=await Promise.all([
   f.request('approve-test-application','organizer',{application_id:id,expected_review_revision:fresh.review_revision}),
   f.request('approve-test-application','other',{application_id:second.id,expected_review_revision:second.review_revision})
  ]);
  assert.deepEqual(results.map(r=>r.status),[200,200]);
 }finally{f.close()}
});

test('staff can identify their own signed-in email without exposing it in member responses',async()=>{
 const f=fixture();
 try{
  for(const actor of ['organizer','other'])assert.equal((await (await f.request('me',actor)).json()).account.email,actor+'@example.invalid');
  assert.equal(Object.hasOwn((await (await f.request('me','member')).json()).account,'email'),false);
 }finally{f.close()}
});
