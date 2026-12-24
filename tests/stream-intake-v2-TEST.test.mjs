import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';
import {makeV2Intake} from '../backend/stream-intake-v2-TEST.js';
function fixture(t,{duration=115,deleteFails=false}={}){
 const s=new DatabaseSync(':memory:');t.after(()=>s.close());for(const m of ['1029_stream_intents_TEST_ONLY.sql','1030_stream_sources_v2_TEST_ONLY.sql'])s.exec(readFileSync(new URL('../backend/migrations/'+m,import.meta.url),'utf8'));
 const db={prepare(sql){return {bind(...a){return {async run(){return {meta:{changes:Number(s.prepare(sql).run(...a).changes)}}},async first(){return s.prepare(sql).get(...a)||null},async all(){return {results:s.prepare(sql).all(...a)}}}}}}};
 const source='a'.repeat(32),clip='b'.repeat(32);let n=0,clipCalls=0,sourceCalls=0,now=1800000000;const removed=[];
 const provider={async deleteVideo(uid){removed.push(uid);return {ok:!deleteFails}},async signedPlayback(uid,now,opts){return {ok:true,token:uid+'.fixture.token'}},async storageUsage(){return {ok:true,paidSeconds:60000,occupiedSeconds:0}},async provisionTus(v){sourceCalls++;assert.equal(v.originalV2,true);assert.equal(v.plan.uploadLength,250000000);assert.equal(v.plan.reservationSeconds,390);return {ok:true,uid:sourceCalls===1?source:'c'.repeat(32),uploadURL:'https://upload.videodelivery.net/v2'}},async rawVideo(uid){return {ok:true,result:{uid,requireSignedURLs:true,status:{state:'ready'},readyToStream:true,duration:uid===source?duration:90,...(uid===clip?{clippedFrom:source}:{})}}}};
 const clipper={async create(v){clipCalls++;assert.equal(v.expectedUid,source);assert.equal(v.confirmed,true);assert.equal(v.reservationConfirmed,true);return {ok:true,uid:clip}}};
 return {s,removed,service:makeV2Intake({db,provider,clipper,authorizeSlot:async(a,r,p)=>a.id!=='blocked'&&r==='2027-01'&&p>=1&&p<=5,clock:()=>now,newId:()=> 'source-'+ ++n}),calls:()=>[sourceCalls,clipCalls],advance:()=>{now+=8}};
}
const actor={id:'member-a',role:'member'},b={round_code:'2027-01',position:1,extension:'mkv',bytes:250000000,request_key:'request-1'};
test('250MB original >90s becomes ready immediately as flexible source_ready and still supports explicit trim',async t=>{
 const f=fixture(t);const a=await f.service.start(actor,b);assert.equal(a.ok,true);assert.equal((await f.service.start(actor,b)).ok,false);assert.equal((await f.service.check({id:'other',role:'member'},a.id)).ok,false);
 assert.deepEqual(await f.service.check(actor,a.id),{ok:true,id:a.id,state:'ready',durationSeconds:115,flexibleDuration:true});
 const preTrim=f.s.prepare('SELECT state,source_seconds,final_seconds FROM e2e_stream_sources_v2_test').get();assert.equal(preTrim.state,'source_ready');assert.equal(preTrim.source_seconds,115);assert.equal(preTrim.final_seconds,115);
 assert.equal((await f.service.trim(actor,{id:a.id,start:10,end:100,confirmed:false})).ok,false);
 assert.equal((await f.service.trim(actor,{id:a.id,start:10,end:100,confirmed:true})).ok,true);
 assert.equal((await f.service.trim(actor,{id:a.id,start:10,end:100,confirmed:true})).ok,false);
 f.advance();assert.deepEqual(await f.service.check(actor,a.id),{ok:true,id:a.id,state:'ready',durationSeconds:90});assert.deepEqual(f.calls(),[1,1]);
 const row=f.s.prepare('SELECT state,source_seconds,final_seconds FROM e2e_stream_sources_v2_test').get();assert.equal(row.state,'ready');assert.equal(row.source_seconds,115);assert.equal(row.final_seconds,90);
});
test('250MB original already valid becomes ready without unnecessary clip',async t=>{const f=fixture(t,{duration:75});const a=await f.service.start(actor,b);assert.equal((await f.service.check(actor,a.id)).state,'ready');assert.deepEqual(f.calls(),[1,0])});
test('underlength 40s original is flexibly accepted as source_ready and playable; 0s is rejected',async t=>{
 const f=fixture(t,{duration:40});const a=await f.service.start(actor,b);
 assert.deepEqual(await f.service.check(actor,a.id),{ok:true,id:a.id,state:'ready',durationSeconds:40,flexibleDuration:true});
 const row=f.s.prepare('SELECT state,source_seconds,final_seconds FROM e2e_stream_sources_v2_test').get();assert.equal(row.state,'source_ready');assert.equal(row.source_seconds,40);assert.equal(row.final_seconds,40);
 const z=fixture(t,{duration:0});const az=await z.service.start(actor,b);
 assert.equal((await z.service.check(actor,az.id)).error,'too_short');
 assert.equal(z.s.prepare('SELECT state FROM e2e_stream_sources_v2_test').get().state,'invalid');
});

test('owner-only flexible source and final preview; pending and other members denied',async t=>{const f=fixture(t);const a=await f.service.start(actor,b);assert.equal((await f.service.preview(actor,a.id)).ok,false);await f.service.check(actor,a.id);assert.equal((await f.service.preview({id:'other',role:'member'},a.id)).ok,false);const orig=await f.service.preview(actor,a.id);assert.equal(orig.kind,'final');assert.equal(orig.durationSeconds,115);await f.service.trim(actor,{id:a.id,start:10,end:100,confirmed:true});f.advance();await f.service.check(actor,a.id);const v=await f.service.preview(actor,a.id);assert.equal(v.kind,'final');assert.equal(v.durationSeconds,90);assert.equal(v.token,'b'.repeat(32)+'.fixture.token');});
test('flexible short original remains ready on repeated status query',async t=>{const f=fixture(t,{duration:40});const a=await f.service.start(actor,b);assert.equal((await f.service.check(actor,a.id)).state,'ready');assert.equal((await f.service.check(actor,a.id)).flexibleDuration,true);});

test('owner deletes upload and reuploads; other member cannot delete',async t=>{const f=fixture(t,{duration:40});const a=await f.service.start(actor,b);await f.service.check(actor,a.id);assert.equal((await f.service.remove({id:'other',role:'member'},a.id)).ok,false);assert.equal((await f.service.list(actor,'2027-01')).items.length,1);assert.equal((await f.service.remove(actor,a.id)).state,'deleted');assert.equal((await f.service.remove(actor,a.id)).state,'deleted');assert.equal(f.removed.length,1);assert.equal((await f.service.list(actor,'2027-01')).items.length,0);assert.equal((await f.service.start(actor,{...b,request_key:'new-request'})).ok,true);});
test('delete clip and source, never a submitted receipt; list excludes receipt-bound videos',async t=>{const f=fixture(t);const a=await f.service.start(actor,b);await f.service.check(actor,a.id);await f.service.trim(actor,{id:a.id,start:10,end:100,confirmed:true});f.advance();await f.service.check(actor,a.id);f.s.prepare("INSERT INTO e2e_stream_receipts_v2_test VALUES('app',1,?,'member-a','2027-01')").run(a.id);assert.equal((await f.service.list(actor,'2027-01')).items.length,0);assert.equal((await f.service.remove(actor,a.id)).ok,false);assert.equal(f.removed.length,0);f.s.prepare("DELETE FROM e2e_stream_receipts_v2_test WHERE application_id='app'").run();assert.equal((await f.service.list(actor,'2027-01')).items.length,1);assert.equal((await f.service.remove(actor,a.id)).state,'deleted');assert.deepEqual(f.removed,['b'.repeat(32),'a'.repeat(32)]);});
test('ambiguous provider deletion retains reservation and prevents preview or replacement',async t=>{const f=fixture(t,{duration:75,deleteFails:true});const a=await f.service.start(actor,b);await f.service.check(actor,a.id);assert.equal((await f.service.remove(actor,a.id)).error,'delete_pending');assert.equal((await f.service.preview(actor,a.id)).ok,false);assert.equal((await f.service.check(actor,a.id)).error,'delete_pending');assert.equal((await f.service.start(actor,{...b,request_key:'retry'})).ok,false);assert.equal((await f.service.list(actor,'2027-01')).items[0].state,'delete_pending');});

test('short video duration retained in D1 and accepted as flexible source_ready',async t=>{const f=fixture(t,{duration:24});const a=await f.service.start(actor,b);assert.deepEqual(await f.service.check(actor,a.id),{ok:true,id:a.id,state:'ready',durationSeconds:24,flexibleDuration:true});assert.equal(f.s.prepare('SELECT source_seconds FROM e2e_stream_sources_v2_test WHERE id=?').get(a.id).source_seconds,24)});

test('Demo 2 direct upload self-heals legacy pending index when Demo 1 is flexible source_ready (101s)',async t=>{
 const f=fixture(t,{duration:101});
 // Simulate live D1 that still had the old index without source_ready.
 f.s.exec("DROP INDEX IF EXISTS e2e_stream_v2_pending_test; CREATE UNIQUE INDEX e2e_stream_v2_pending_test ON e2e_stream_sources_v2_test(account_id) WHERE state NOT IN ('ready','deleted');");
 const d1=await f.service.start(actor,{...b,position:1,request_key:'demo1-req'});
 assert.equal(d1.ok,true);
 const c1=await f.service.check(actor,d1.id);
 assert.equal(c1.state,'ready');
 assert.equal(f.s.prepare('SELECT state FROM e2e_stream_sources_v2_test WHERE id=?').get(d1.id).state,'source_ready');
 // Now start Demo 2 — ledger should self-heal the index and succeed!
 const d2=await f.service.start(actor,{...b,position:2,request_key:'demo2-req'});
 assert.equal(d2.ok,true,'Demo 2 direct upload must succeed after Demo 1 is source_ready');
 assert.equal((await f.service.list(actor,'2027-01')).items.length,2);
});
