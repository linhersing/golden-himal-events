import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';
import {makeV2Intake} from '../backend/stream-intake-v2-TEST.js';
function fixture(t,{duration=130}={}){
 const s=new DatabaseSync(':memory:');t.after(()=>s.close());for(const m of ['1029_stream_intents_TEST_ONLY.sql','1030_stream_sources_v2_TEST_ONLY.sql'])s.exec(readFileSync(new URL('../backend/migrations/'+m,import.meta.url),'utf8'));
 const db={prepare(sql){return {bind(...a){return {async run(){return {meta:{changes:Number(s.prepare(sql).run(...a).changes)}}},async first(){return s.prepare(sql).get(...a)||null}}}}}};
 const source='a'.repeat(32),clip='b'.repeat(32);let n=0,clipCalls=0,sourceCalls=0,now=1800000000;
 const provider={async signedPlayback(uid,now,opts){return {ok:true,token:uid+'.fixture.token'}},async storageUsage(){return {ok:true,paidSeconds:60000,occupiedSeconds:0}},async provisionTus(v){sourceCalls++;assert.equal(v.originalV2,true);assert.equal(v.plan.uploadLength,250000000);assert.equal(v.plan.reservationSeconds,390);return {ok:true,uid:source,uploadURL:'https://upload.videodelivery.net/v2'}},async rawVideo(uid){return {ok:true,result:{uid,requireSignedURLs:true,status:{state:'ready'},readyToStream:true,duration:uid===source?duration:90,...(uid===clip?{clippedFrom:source}:{})}}}};
 const clipper={async create(v){clipCalls++;assert.equal(v.expectedUid,source);assert.equal(v.confirmed,true);assert.equal(v.reservationConfirmed,true);return {ok:true,uid:clip}}};
 return {s,service:makeV2Intake({db,provider,clipper,authorizeSlot:async(a,r,p)=>a.id!=='blocked'&&r==='2027-01'&&p===1,clock:()=>now,newId:()=> 'source-'+ ++n}),calls:()=>[sourceCalls,clipCalls],advance:()=>{now+=8}};
}
const actor={id:'member-a',role:'member'},b={round_code:'2027-01',position:1,extension:'mkv',bytes:250000000,request_key:'request-1'};
test('250MB original -> trim -> verified private 90s derivative; cross-account and duplicate guard',async t=>{
 const f=fixture(t);const a=await f.service.start(actor,b);assert.equal(a.ok,true);assert.equal((await f.service.start(actor,b)).ok,false);assert.equal((await f.service.check({id:'other',role:'member'},a.id)).ok,false);
 assert.deepEqual(await f.service.check(actor,a.id),{ok:true,id:a.id,state:'trim',durationSeconds:130});
 assert.equal((await f.service.trim(actor,{id:a.id,start:30,end:120,confirmed:false})).ok,false);
 assert.equal((await f.service.trim(actor,{id:a.id,start:30,end:120,confirmed:true})).ok,true);
 assert.equal((await f.service.trim(actor,{id:a.id,start:30,end:120,confirmed:true})).ok,false);
 f.advance();assert.deepEqual(await f.service.check(actor,a.id),{ok:true,id:a.id,state:'ready',durationSeconds:90});assert.deepEqual(f.calls(),[1,1]);
 const row=f.s.prepare('SELECT state,source_seconds,final_seconds FROM e2e_stream_sources_v2_test').get();assert.equal(row.state,'ready');assert.equal(row.source_seconds,130);assert.equal(row.final_seconds,90);
});
test('250MB original already valid becomes ready without unnecessary clip',async t=>{const f=fixture(t,{duration:75});const a=await f.service.start(actor,b);assert.equal((await f.service.check(actor,a.id)).state,'ready');assert.deepEqual(f.calls(),[1,0])});
test('underlength original is rejected rather than artificially extended',async t=>{const f=fixture(t,{duration:40});const a=await f.service.start(actor,b);assert.equal((await f.service.check(actor,a.id)).error,'too_short');assert.equal(f.s.prepare('SELECT state FROM e2e_stream_sources_v2_test').get().state,'invalid');});

test('owner-only original and final preview; pending and other members denied',async t=>{const f=fixture(t);const a=await f.service.start(actor,b);assert.equal((await f.service.preview(actor,a.id)).ok,false);await f.service.check(actor,a.id);assert.equal((await f.service.preview({id:'other',role:'member'},a.id)).ok,false);assert.equal((await f.service.preview(actor,a.id)).kind,'original');await f.service.trim(actor,{id:a.id,start:30,end:120,confirmed:true});f.advance();await f.service.check(actor,a.id);const v=await f.service.preview(actor,a.id);assert.equal(v.kind,'final');assert.equal(v.durationSeconds,90);assert.equal(v.token,'b'.repeat(32)+'.fixture.token');});
test('invalid short original remains specifically explained on repeated status query',async t=>{const f=fixture(t,{duration:40});const a=await f.service.start(actor,b);assert.equal((await f.service.check(actor,a.id)).error,'too_short');assert.equal((await f.service.check(actor,a.id)).error,'too_short');});
