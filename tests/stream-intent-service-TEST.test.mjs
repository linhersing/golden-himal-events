import test from 'node:test';import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';
import {makeStreamIntentService} from '../backend/stream-intent-service-TEST.js';
function fixture(t,{paid=60000,used=0,fail=false}={}){
 const s=new DatabaseSync(':memory:');t.after(()=>s.close());
 s.exec(readFileSync(new URL('../backend/migrations/1029_stream_intents_TEST_ONLY.sql',import.meta.url),'utf8'));
 const db={prepare(sql){return {bind(...a){return {async run(){const r=s.prepare(sql).run(...a);return {meta:{changes:Number(r.changes)}}},async first(){return s.prepare(sql).get(...a)||null}}}}}};
 let n=0,calls=0,ready=false;
 const provider={async storageUsage(){return {ok:true,paidSeconds:paid,occupiedSeconds:used}},async provisionTus(){calls++;return fail?{ok:false}:{ok:true,uid:String(calls).padStart(32,'a'),uploadURL:'https://upload.videodelivery.net/test'}},async videoStatus(uid){return ready?{ok:true,uid,durationSeconds:75}:{ok:false,reason:'not_ready'}}};
 const service=makeStreamIntentService({db,provider,enabled:true,authorizeSlot:async a=>a.id!=='blocked',clock:()=>1800000000,newId:()=> 'intent-'+ ++n});
 return {s,service,ready:()=>{ready=true;s.exec('UPDATE e2e_stream_intents_test SET next_check_at=0')},calls:()=>calls};
}
const actor={id:'member-a',role:'member'}, input={round:'2027-01',position:1,bytes:1000,mime:'video/mp4'};
test('atomic reservation, owner-only receipt, ready status and one slot',async t=>{
 const f=fixture(t);
 const results=await Promise.all([f.service.start(actor,input),f.service.start(actor,input)]);
 const winner=results.find(x=>x.ok);assert.ok(winner);assert.equal(results.filter(x=>x.ok).length,1);assert.equal(f.calls(),1);
 assert.equal((await f.service.check({id:'member-b',role:'member'},winner.id)).ok,false);
 assert.equal((await f.service.check(actor,winner.id)).state,'processing');f.ready();
 const done=await f.service.check(actor,winner.id);assert.equal(done.state,'ready');assert.equal(done.durationSeconds,75);assert.equal(done.uploadURL,undefined);
 assert.equal((await f.service.start(actor,input)).ok,false);
 assert.equal((await f.service.start(actor,{...input,position:2})).ok,true);
});
test('two members compete for final 90 seconds; no over-reservation',async t=>{
 const f=fixture(t,{paid:60000,used:59910});
 const r=await Promise.all([f.service.start(actor,input),f.service.start({id:'member-b',role:'member'},input)]);
 assert.equal(r.filter(x=>x.ok).length,1);assert.equal(f.calls(),1);
});
test('ambiguous outcome retains reservation and blocks repeat',async t=>{
 const f=fixture(t,{fail:true});
 assert.equal((await f.service.start({id:'blocked',role:'member'},input)).ok,false);
 assert.equal((await f.service.start({id:'staff',role:'organizer'},input)).ok,false);
 assert.equal((await f.service.start(actor,{...input,bytes:100000001})).ok,false);
 assert.equal(f.calls(),0);assert.equal((await f.service.start(actor,input)).error,'provider_reconciliation_required');
 assert.equal((await f.service.start(actor,{...input,position:2})).ok,false);assert.equal(f.calls(),1);
 assert.equal(f.s.prepare('SELECT state FROM e2e_stream_intents_test').get().state,'ambiguous');
});
