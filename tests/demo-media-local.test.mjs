import test from 'node:test';
import assert from 'node:assert/strict';
import {localDemoMediaEnabled,assembleLocalDemoMedia} from '../backend/demo-media-local.js';

test('media gate needs all bindings, explicit flag and loopback, never official domain',()=>{
 const env={LOCAL_DEMO_MEDIA_ENABLED:'true',DEMO_MEDIA:{},DEMO_MEDIA_INSPECTOR:{}};
 for(const host of ['127.0.0.1','localhost','[::1]'])assert.equal(localDemoMediaEnabled(new Request('http://'+host+':8787/api/e2e/demo-media/list'),env),true);
 for(const host of ['goldenhimalpalace.com','127.0.0.1.example.com','localhost.evil.invalid'])assert.equal(localDemoMediaEnabled(new Request('https://'+host),env),false);
 for(const key of Object.keys(env)){const missing={...env};delete missing[key];assert.equal(localDemoMediaEnabled(new Request('http://localhost'),missing),false)}
});

test('assembly releases backpressure when R2 rejects before consuming',async()=>{
 const previous=globalThis.FixedLengthStream;
 globalThis.FixedLengthStream=class extends TransformStream{constructor(){super()}};
 try{
  const bytes=new Uint8Array([1,2,3]);
  const bucket={get:async()=>({size:3,body:new Response(bytes).body}),put:async()=>{throw Error('storage offline')}};
  await assert.rejects(Promise.race([
   assembleLocalDemoMedia({DEMO_MEDIA:bucket},{bytes:3,object_key:'local'},[{object_key:'part',bytes:3}]),
   new Promise((_,reject)=>setTimeout(()=>reject(Error('assembly stalled')),500))
  ]),e=>e.message==='assembly_failed');
 }finally{if(previous)globalThis.FixedLengthStream=previous;else delete globalThis.FixedLengthStream}
});
