import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {selfCheck} from '../backend/organizer-self-check.js';
const origin='https://goldenhimalpalace.com',staff={role:'organizer'};
function setup(failure){
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE e2e_stream_sources_v2_test(state,reserved_seconds,created_at,supplement_application_id);
 CREATE TABLE e2e_stream_intents_test(state,reserved_seconds);
 CREATE TABLE e2e_stream_receipts_test(id);
 CREATE TABLE e2e_stream_receipts_v2_test(id);
 CREATE TABLE e2e_demo_2027_videos(id);
 CREATE TABLE e2e_applications(id);
 INSERT INTO e2e_applications VALUES ('real');`);
 const DB={prepare(sql){
  const s=db.prepare(sql);let args=[];
  return {bind(...a){args=a;return this},first(){return s.get(...args)},run(){return {meta:s.run(...args)}}};
 },batch(list){return list.map(s=>s.run())}};
 const env={DB,GHV_REGISTRATION_WINDOW_MODE:'official',STAGING_STREAM_OPEN_TO_ALL_MEMBERS:'true',STAGING_STREAM_INTAKE_TEST_ENABLED:'true',STAGING_STREAM_REGISTRATION_TEST_ENABLED:'true',STAGING_STREAM_V2_TEST_ENABLED:'true',STAGING_STREAM_ACCOUNT_ID:'a'.repeat(32),STAGING_STREAM_API_TOKEN:'dummy',STAGING_STREAM_PLAYER_HOST:'customer-example.cloudflarestream.com'};
 const uid='c'.repeat(32),calls=[];
 async function send(url,opt){
  calls.push(opt.method||'GET');
  const result=result=>Response.json({success:true,result});
  if(url.endsWith('storage-usage'))return result({totalStorageMinutes:0,totalStorageMinutesLimit:1000,videoCount:0});
  if(url.endsWith('direct_user=true'))return new Response(null,{status:201,headers:{location:'https://upload.videodelivery.net/example','stream-media-id':uid}});
  if(opt.method==='PATCH'){
   assert.equal(opt.body.byteLength,13887);
   return new Response(null,{status:failure==='upload'?400:204,headers:{'Upload-Offset':'13887'}});
  }
  if(opt.method==='DELETE'){
   assert.ok(url.endsWith('/'+uid));return new Response(null,{status:failure==='cleanup'?503:204});
  }
  if(url.endsWith('/token'))return result({token:'a.b.c'});
  if(url.endsWith(uid))return result({uid,requireSignedURLs:true,readyToStream:true,duration:62,status:{state:'ready'}});
  if(url.endsWith('video.m3u8'))return new Response('#EXTM3U\nlow.m3u8');
  if(url.endsWith('low.m3u8'))return new Response('#EXTM3U\nclip.ts');
  if(url.endsWith('clip.ts'))return new Response(new Uint8Array(376).fill(71));
  throw Error('unexpected');
 }
 return {db,calls,run:(actor=staff,start=true)=>selfCheck(env,actor,origin,start,send)};
}
test('organizer only; reading does not create tables or contact provider',async()=>{
 const {db,calls,run}=setup();
 await assert.rejects(run({role:'member'}));
 await assert.rejects(run({role:'judge'}));
 await run(staff,false);
 assert.equal(calls.length,0);
 assert.equal(db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE name LIKE 'ghv_probe_%'").get().n,0);
});
for(const failure of ['none','upload','cleanup'])test('isolated direct flow: '+failure,async()=>{
 const {run,calls,db}=setup(failure);
 const {report:r}=await run();
 assert.equal(r.upload,failure!=='upload',JSON.stringify(r));
 assert.equal(r.media,failure==='upload'?undefined:true,JSON.stringify(r));
 assert.equal(r.cleanup,failure!=='cleanup');
 assert.equal(calls.at(-1),'DELETE');
 assert.equal(db.prepare('SELECT id FROM e2e_applications').get().id,'real');
 assert.equal(db.prepare('SELECT count(*) n FROM e2e_stream_sources_v2_test').get().n,0);
 if(r.cleanup)for(const t of ['app','link','source'])assert.equal(db.prepare('SELECT count(*) n FROM ghv_probe_'+t).get().n,0);
 const n=calls.length;
 assert.deepEqual((await run(staff,false)).report,r);
 assert.equal((await run()).busy,true);assert.equal(calls.length,n);
});

import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
for(const lang of ['zh','en','ne'])test('manual only, preserved through refresh and cleared on logout: '+lang,async()=>{
 class Element{
  setAttribute(){}
  children=[];
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  all(){return [this,...this.children.flatMap(c=>c.all())]}
 }
 const root=new Element(),window={},requests=[];
 const source=readFileSync(new URL('../public/organizer-monitor.js',import.meta.url),'utf8');
 runInNewContext(source,{window,document:{documentElement:{lang},getElementById:()=>root,createElement:()=>new Element()},setInterval:()=>1,clearInterval(){},fetch:async(url,opt)=>{
  requests.push(opt.method);
  return {ok:true,json:async()=>({ok:true,started:1800000000,live:{open:true},report:{upload:true,cleanup:true}})};
 }});
 const ui=window.GHVOrganizerMonitor;
 ui.mount({api:async()=>null,isCurrent:()=>true});
 await ui.refresh();
 assert.equal(requests.length,0);
 const buttons=root.all().filter(n=>n.onclick&&n.id!=='monitor-refresh-btn');
 await buttons[1].onclick();
 await buttons[0].onclick();
 await ui.refresh();
 assert.deepEqual(requests,['GET','POST']);
 assert.ok(root.all().filter(n=>n.textContent?.includes('✓')).length>=3);
 ui.clear();assert.equal(root.children.length,0);
});
