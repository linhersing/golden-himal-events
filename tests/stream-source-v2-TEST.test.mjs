import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceFileHint,planSourceReservation,sourceDecision,planClip} from '../backend/stream-source-v2-TEST.js';
import {makePrivateClipAdapter} from '../backend/stream-private-clip-v2-TEST.js';
const uid='a'.repeat(32),clip='b'.repeat(32);
const source={uid,requireSignedURLs:true,readyToStream:true,status:{state:'ready'},duration:115};
test('common formats and empty browser MIME; bounded original sizes',()=>{
 for(const ext of ['MP4','MOV','AVI','MKV','FLV','TS','MPG','MXF','LXF','GXF','3GP','WEBM','QT','MTS','M2TS'])assert.equal(sourceFileHint({name:'song.'+ext,bytes:150_000_000}).ok,true,ext);
 for(const name of ['x.exe','x.mp4.exe','x.zip','x'])assert.equal(sourceFileHint({name,bytes:1}).ok,false);
 assert.equal(sourceFileHint({name:'x.mov',bytes:1_000_000_001}).ok,false);
});
test('reserve source and derivative; unknown or exhausted quota fails closed',()=>{
 assert.equal(planSourceReservation({availableSeconds:6000,localReservedSeconds:0}).reserveSeconds,390);
 assert.equal(planSourceReservation({availableSeconds:389,localReservedSeconds:0}).ok,false);
 assert.equal(planSourceReservation({availableSeconds:6000,localReservedSeconds:5611}).ok,false);
 assert.equal(planSourceReservation({}).ok,false);
});
test('duration, privacy and confirmed continuous selection',()=>{
 assert.equal(sourceDecision({expectedUid:uid,video:{...source,duration:75}}).action,'use_original');
 assert.equal(sourceDecision({expectedUid:uid,video:{...source,duration:75}}).flexibleDuration,false);
 assert.deepEqual(sourceDecision({expectedUid:uid,video:{...source,duration:30}}),{ok:true,action:'use_original',duration:30,flexibleDuration:true});
 assert.deepEqual(sourceDecision({expectedUid:uid,video:source}),{ok:true,action:'use_original',duration:115,flexibleDuration:true});
 assert.equal(sourceDecision({expectedUid:uid,video:{...source,duration:0}}).ok,false);
 assert.equal(sourceDecision({expectedUid:uid,video:{...source,duration:601}}).ok,false);
 assert.equal(sourceDecision({expectedUid:uid,video:{...source,requireSignedURLs:false}}).ok,false);
 assert.equal(planClip({source,expectedUid:uid,start:30,end:110,confirmed:true}).body.requireSignedURLs,true);
 for(const [start,end,confirmed] of [[0,91,true],[0,59,true],[50,140,true],[0,90,false]])assert.equal(planClip({source,expectedUid:uid,start,end,confirmed}).ok,false);
});
test('provider posts private clip only after source readback and reservation; never claims ready',async()=>{
 let calls=0;
 const adapter=makePrivateClipAdapter({accountId:uid,apiToken:'test-fixture',fetcher:async(url,opts)=>{
 calls++;assert.equal(opts.redirect,'manual');if(opts.method==='GET')return Response.json({success:true,result:source});
 assert.ok(url.endsWith('/stream/clip'));assert.deepEqual(JSON.parse(opts.body),{clippedFromVideoUID:uid,startTimeSeconds:30,endTimeSeconds:110,requireSignedURLs:true,allowedOrigins:['goldenhimalpalace.com']});
 return Response.json({success:true,result:{uid:clip,requireSignedURLs:true}});
 }});
 assert.equal((await adapter.create({expectedUid:uid,start:30,end:110,confirmed:true})).ok,false);assert.equal(calls,0);
 assert.deepEqual(await adapter.create({expectedUid:uid,start:30,end:110,confirmed:true,reservationConfirmed:true}),{ok:true,uid:clip,state:'processing'});assert.equal(calls,2);
});
test('ambiguous clip response requires reconciliation without retry',async()=>{
 let posts=0;const a=makePrivateClipAdapter({accountId:uid,apiToken:'test-fixture',fetcher:async(url,opts)=>{if(opts.method==='GET')return Response.json({success:true,result:source});posts++;return new Response('',{status:503})}});
 const result=await a.create({expectedUid:uid,start:30,end:110,confirmed:true,reservationConfirmed:true});
 assert.equal(result.ambiguous,true);assert.equal(posts,1);
});

test('clip adapter refuses redirect response without forwarding credentials',async()=>{
 let calls=0;const a=makePrivateClipAdapter({accountId:uid,apiToken:'test-fixture',fetcher:async(url,opts)=>{calls++;assert.equal(opts.redirect,'manual');return new Response(null,{status:302,headers:{location:'https://redirect.invalid/'}})}});
 assert.equal((await a.create({expectedUid:uid,start:30,end:110,confirmed:true,reservationConfirmed:true})).ok,false);assert.equal(calls,1);
});
