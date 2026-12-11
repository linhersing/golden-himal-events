import test from 'node:test';
import assert from 'node:assert/strict';
import {makeStreamTestAdapter} from '../backend/stream-provider-TEST.js';
import {planStreamUpload} from '../backend/stream-intake-policy-TEST.js';
const id='a'.repeat(32),uid='b'.repeat(32),now=1796860000;
const plan=planStreamUpload({enabled:true,authorized:true,editable:true,slot:1,existingWorks:0,replacing:false,pendingForAccount:0,reservedOrStoredSeconds:0,budgetSeconds:6000,bytes:12345,contentType:'video/mp4',nowSeconds:now});
const json=result=>Response.json({success:true,result});
const adapter=fetcher=>makeStreamTestAdapter({accountId:id,apiToken:'synthetic-token',fetcher});
test('storage read uses fixed provider path, rounds conservatively and never exposes token',async()=>{
 const a=adapter(async(url,opts)=>{assert.equal(url,'https://api.cloudflare.com/client/v4/accounts/'+id+'/stream/storage-usage');assert.equal(opts.method,'GET');assert.equal(opts.redirect,'manual');return json({totalStorageMinutes:12.345,totalStorageMinutesLimit:1000,videoCount:5});});
 assert.deepEqual(await a.storageUsage(),{ok:true,occupiedSeconds:741,paidSeconds:60000,videoCount:5});
 assert.equal(await adapter(async()=>json({totalStorageMinutes:-1,totalStorageMinutesLimit:1000})).storageUsage().then(x=>x.ok),false);
});
test('video readback requires expected private ready UID and duration',async()=>{
 const a=adapter(async()=>json({uid,requireSignedURLs:true,status:{state:'ready'},readyToStream:true,duration:75}));
 assert.equal((await a.videoStatus(uid)).chargedSeconds,75);
 assert.equal((await a.videoStatus('../secret')).ok,false);
 assert.equal((await adapter(async()=>json({uid,requireSignedURLs:false,status:{state:'ready'},readyToStream:true,duration:75})).videoStatus(uid)).ok,false);
});
test('tus preflight requires reservation, controls headers and disallows redirect',async()=>{
 let calls=0;const a=adapter(async(url,opts)=>{calls++;assert.match(url,/stream\?direct_user=true$/);assert.equal(opts.redirect,'manual');assert.equal(opts.headers['Upload-Length'],'12345');assert.match(opts.headers['Upload-Metadata'],/maxDurationSeconds OTA=,requiresignedurls,expiry /);assert.equal(opts.headers['Upload-Defer-Length'],undefined);return new Response(null,{status:201,headers:{location:'https://upload.videodelivery.net/'+uid,'stream-media-id':uid}});});
 assert.equal((await a.provisionTus({plan,nowSeconds:now})).ok,false);assert.equal(calls,0);
 assert.equal((await a.provisionTus({plan,nowSeconds:now,reservationConfirmed:true})).uid,uid);assert.equal(calls,1);
});
test('ambiguous provider failure and malicious location never return upload URL',async()=>{
 for(const f of [async()=>{throw Error('synthetic-token');},async()=>new Response(null,{status:503}),async()=>new Response(null,{status:201,headers:{location:'https://upload.videodelivery.net.evil.invalid/x','stream-media-id':uid}})]){
  const r=await adapter(f).provisionTus({plan,nowSeconds:now,reservationConfirmed:true});assert.equal(r.ok,false);assert.equal(r.ambiguous,true);assert.equal(r.uploadURL,undefined);assert.doesNotMatch(JSON.stringify(r),/synthetic-token/);
 }
});

test('older Worker redirect compatibility and no credential forwarding on 3xx',async()=>{
 let calls=0;const a=adapter(async(url,opts)=>{calls++;assert.equal(opts.redirect,'manual');return new Response(null,{status:302,headers:{location:'https://redirect.invalid/'}})});
 assert.deepEqual(await a.storageUsage(),{ok:false,reason:'provider_http_302',ambiguous:false});assert.equal(calls,1);
 assert.deepEqual(await a.provisionTus({plan,nowSeconds:now,reservationConfirmed:true}),{ok:false,reason:'provider_http_302',ambiguous:true});assert.equal(calls,2);
});

test('delete accepts confirmed success or verified absence, rejects uncertain or invalid requests',async()=>{let calls=0;const a=adapter(async(url,opts)=>{calls++;assert.equal(opts.redirect,'manual');assert.ok(url.endsWith('/'+uid));return new Response(null,{status:204})});assert.equal((await a.deleteVideo('../bad')).ok,false);assert.equal(calls,0);assert.equal((await a.deleteVideo(uid)).ok,true);assert.equal(calls,1);const b=adapter(async()=>new Response(null,{status:404}));assert.equal((await b.deleteVideo(uid)).ok,true);const c=adapter(async()=>new Response(null,{status:403}));assert.equal((await c.deleteVideo(uid)).ok,false);const d=adapter(async()=>new Response(null,{status:302}));assert.equal((await d.deleteVideo(uid)).ok,false);});

test('server generated test video name is sent without user personal data',async()=>{const name='GHV-TEST-Demo2-opaque123';const a=adapter(async(url,opts)=>{assert.ok(opts.headers['Upload-Metadata'].includes(',name '+btoa(name)));return new Response(null,{status:201,headers:{location:'https://upload.videodelivery.net/'+uid,'stream-media-id':uid}})});assert.equal((await a.provisionTus({plan:{...plan,displayName:name},nowSeconds:now,reservationConfirmed:true})).ok,true);const b=adapter(async(url,opts)=>{assert.ok(!opts.headers['Upload-Metadata'].includes(',name '));return new Response(null,{status:201,headers:{location:'https://upload.videodelivery.net/'+uid,'stream-media-id':uid}})});assert.equal((await b.provisionTus({plan:{...plan,displayName:'person@example.com'},nowSeconds:now,reservationConfirmed:true})).ok,true);});
