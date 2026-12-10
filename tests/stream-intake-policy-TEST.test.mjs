import test from 'node:test';
import assert from 'node:assert/strict';
import {planStreamUpload,verifyStreamReadback} from '../backend/stream-intake-policy-TEST.js';
const input={enabled:true,authorized:true,editable:true,slot:1,existingWorks:0,replacing:false,pendingForAccount:0,reservedOrStoredSeconds:0,budgetSeconds:6000,bytes:100_000_000,contentType:'video/mp4',nowSeconds:1800000000};
test('TEST policy defaults closed; authorized request reserves 90 seconds and short private tus upload',()=>{
 assert.equal(planStreamUpload().ok,false);
 const result=planStreamUpload(input);assert.equal(result.ok,true);assert.equal(result.uploadLength,100_000_000);assert.equal(result.reservationSeconds,90);
 assert.equal(result.metadata.requiresignedurls,true);assert.equal(Date.parse(result.expiresAt)/1000-input.nowSeconds,1800);
});
test('blocks unauthorized or locked entries, invalid slots, sixth work and parallel uploads',()=>{
 for(const change of [{enabled:false},{authorized:false},{editable:false},{slot:6},{existingWorks:5},{pendingForAccount:1}])assert.equal(planStreamUpload({...input,...change}).ok,false);
 assert.equal(planStreamUpload({...input,existingWorks:5,replacing:true}).ok,true);
});
test('rejects invalid size/type, capacity and unknown counters; exact remaining capacity is permitted',()=>{
 for(const change of [{bytes:100_000_001},{bytes:0},{contentType:'image/png'},{reservedOrStoredSeconds:5911},{budgetSeconds:6001},{budgetSeconds:null},{reservedOrStoredSeconds:NaN},{pendingForAccount:null}])assert.equal(planStreamUpload({...input,...change}).ok,false);
 assert.equal(planStreamUpload({...input,reservedOrStoredSeconds:5910}).ok,true);
});
test('trusted provider readback must match UID, privacy, readiness and duration',()=>{
 const uid='a'.repeat(32),video={uid,requireSignedURLs:true,status:{state:'ready'},readyToStream:true,duration:75.2};
 assert.deepEqual(verifyStreamReadback({expectedUid:uid,video}),{ok:true,uid,durationSeconds:75.2,chargedSeconds:76});
 for(const change of [{uid:'b'.repeat(32)},{requireSignedURLs:false},{readyToStream:false},{status:{state:'error'}},{duration:59.9},{duration:90.1},{duration:null}])assert.equal(verifyStreamReadback({expectedUid:uid,video:{...video,...change}}).ok,false);
});
