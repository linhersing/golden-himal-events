import test from 'node:test';import assert from 'node:assert/strict';
import {transferStreamFile} from '../public/stream-upload-TEST.js';
const url='https://upload.videodelivery.net/test',file=new Blob([new Uint8Array(9*1024*1024)],{type:'video/mp4'});
test('network failure after committed PATCH resumes at authoritative offset',async()=>{
 let at=0,patches=0;const progress=[];
 const result=await transferStreamFile({file,uploadURL:url,wait:async()=>{},onProgress:n=>progress.push(n),fetcher:async(u,o)=>{
  assert.equal(u,url);assert.equal(o.credentials,'omit');assert.equal(o.redirect,'error');
  if(o.method==='HEAD')return new Response(null,{status:200,headers:{'Upload-Offset':String(at),'Upload-Length':String(file.size)}});
  assert.equal(Number(o.headers['Upload-Offset']),at);at+=o.body.size;patches++;
  if(patches===1)throw Error('connection lost after commit');
  return new Response(null,{status:204,headers:{'Upload-Offset':String(at)}});
 }});
 assert.equal(patches,2);assert.equal(result.state,'processing');assert.equal(result.bytes,file.size);assert.deepEqual(progress,[0,8*1024*1024,file.size]);
});
test('rejects unsafe destination and malformed or backwards offsets',async()=>{
 let calls=0;
 await assert.rejects(transferStreamFile({file,uploadURL:'https://upload.videodelivery.net.evil.invalid/x',fetcher:async()=>{calls++;}}),/invalid_upload_endpoint/);
 assert.equal(calls,0);
 await assert.rejects(transferStreamFile({file,uploadURL:url,fetcher:async()=>new Response(null,{status:200})}),/invalid_upload_offset/);
 await assert.rejects(transferStreamFile({file,uploadURL:url,fetcher:async(u,o)=>new Response(null,{status:o.method==='HEAD'?200:204,headers:{'Upload-Offset':'0'}})}),/invalid_upload_offset/);
});
test('aborted requests never contact provider',async()=>{
 const c=new AbortController();c.abort();let calls=0;
 await assert.rejects(transferStreamFile({file,uploadURL:url,signal:c.signal,fetcher:async()=>{calls++}}),/upload_cancelled/);assert.equal(calls,0);
});
test('V2 upload uses 5 MB chunks and survives 4 transient failures with adaptive backoff',async()=>{
 let at=0,failures=0;const progress=[],waits=[];
 const result=await transferStreamFile({file,uploadURL:url,originalV2:true,wait:async ms=>{waits.push(ms)},onProgress:n=>progress.push(n),fetcher:async(u,o)=>{
  assert.equal(u,url);
  if(o.method==='HEAD')return new Response(null,{status:200,headers:{'Upload-Offset':String(at),'Upload-Length':String(file.size)}});
  assert.equal(Number(o.headers['Upload-Offset']),at);
  assert.ok(o.body.size<=5*1024*1024,'V2 chunk must not exceed 5 MB');
  if(failures<4){failures++;throw Error('weak mobile 4g drop')}
  at+=o.body.size;
  return new Response(null,{status:204,headers:{'Upload-Offset':String(at)}});
 }});
 assert.equal(result.state,'processing');
 assert.equal(result.bytes,file.size);
 assert.deepEqual(progress,[0,5*1024*1024,file.size]);
 assert.deepEqual(waits,[1000,2000,4000,6000]);
});
test('V2 upload survives transient initial HEAD, HTTP 408, and recovery HEAD failures on flaky 4G',async()=>{
 let at=0,initialHeads=0,patches=0,recoveryHeads=0;const waits=[];
 const result=await transferStreamFile({file,uploadURL:url,originalV2:true,wait:async ms=>{waits.push(ms)},fetcher:async(u,o)=>{
  assert.equal(u,url);
  if(o.method==='HEAD'){
   if(patches===0){initialHeads++;if(initialHeads<=2)throw Error('initial HEAD reset on 4G');}
   else{recoveryHeads++;if(recoveryHeads===1)throw Error('recovery HEAD timeout');}
   return new Response(null,{status:200,headers:{'Upload-Offset':String(at),'Upload-Length':String(file.size)}});
  }
  patches++;
  if(patches===1)return new Response(null,{status:408});
  at+=o.body.size;
  if(patches===2)throw Error('dropped after commit');
  return new Response(null,{status:204,headers:{'Upload-Offset':String(at)}});
 }});
 assert.equal(result.state,'processing');
 assert.equal(result.bytes,file.size);
 assert.equal(initialHeads,3);
 assert.equal(recoveryHeads,3);
 assert.equal(patches,3);
 assert.ok(waits.length>=4);
});

test('stalled PATCH and missing response offsets resume from server without resending bytes',async()=>{
 for(const stalled of [true,false]){
  let at=0,patches=0,heads=0;
  const result=await transferStreamFile({file,uploadURL:url,originalV2:true,patchTimeout:15,wait:async()=>{},fetcher:async(_,o)=>{
   if(o.method==='HEAD'){heads++;return new Response(null,{headers:{'Upload-Offset':String(at)}})}
   assert.equal(Number(o.headers['Upload-Offset']),at);
   at+=o.body.size;
   if(++patches===1){
    if(stalled)return new Promise((_,reject)=>o.signal.addEventListener('abort',()=>reject(Error('timeout'))));
    return new Response(null,{status:204});
   }
   return new Response(null,{status:204,headers:{'Upload-Offset':String(at)}});
  }});
  assert.equal(result.bytes,file.size);assert.equal(patches,2);assert.equal(heads,2);
 }
});
