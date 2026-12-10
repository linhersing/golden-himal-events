import test from 'node:test';import assert from 'node:assert/strict';
import {publicMemberFixture} from './fixtures/public-member-submit.mjs';
const config={STAGING_STREAM_INTAKE_TEST_ENABLED:'true',STAGING_STREAM_REGISTRATION_TEST_ENABLED:'true',STAGING_STREAM_ACCOUNT_ID:'a'.repeat(32),STAGING_STREAM_API_TOKEN:'fixture-only-token',STAGING_STREAM_TEST_EMAILS:'public-browser@example.invalid',STAGING_STREAM_PLAYER_HOST:'customer-fixture.cloudflarestream.com',GHV_REGISTRATION_WINDOW_MODE:'testing'};
const entry={round_code:'2027-01',category:'community',province:'gandaki',location_basis:'residence',affiliation:'Test',stage_name:'Synthetic Singer',song_title:'Test Song',original_artist:'Test Artist',song_language:'Nepali',song_key:'Unknown',adult_confirmed:true,no_exclusive_contract:true,demo_url:''};
const uid='b'.repeat(32);
test('Stream member integration: real isolated SQLite transaction, verified receipt, private playback, forged link rejection',async t=>{
 const f=publicMemberFixture({streamVideo:config});t.after(()=>f.close());
 assert.equal((await (await f.call(undefined,'me')).json()).stream_video_enabled,true);
 const initial=await f.call({...entry,demo_url:'https://goldenhimalpalace.com/api/e2e/stream-playback-test?application=forged&position=1'});
 assert.equal(initial.status,422);
 let ready=false,tokens=0;
 t.mock.method(globalThis,'fetch',async(input,options)=>{
  const u=new URL(input);
  assert.equal(u.hostname,'api.cloudflare.com');assert.equal(options.headers.Authorization,'Bearer fixture-only-token');
  if(u.pathname.endsWith('/storage-usage'))return Response.json({success:true,result:{totalStorageMinutes:0,totalStorageMinutesLimit:1000,videoCount:0}});
  if(u.searchParams.get('direct_user')==='true')return new Response(null,{status:201,headers:{'stream-media-id':uid,location:'https://upload.videodelivery.net/fixture'}});
  if(u.pathname.endsWith('/token')){tokens++;const b=JSON.parse(options.body);assert.equal(b.downloadable,false);return Response.json({success:true,result:{token:'fixture.signed.token'}})}
  if(u.pathname.endsWith('/'+uid))return Response.json({success:true,result:{uid,requireSignedURLs:true,readyToStream:ready,duration:ready?75:0,status:{state:ready?'ready':'inprogress'}}});
  throw Error('Unexpected provider call');
 });
 const start=await f.call({action:'start',round_code:'2027-01',position:1,bytes:4096,mime:'video/mp4'},'stream-intake-test');
 assert.equal(start.status,200,await start.clone().text());const {id}=await start.json();
 const payload={...entry,stream_receipts:[{position:1,intent_id:id}]};
 const before=await f.call(payload);assert.equal(before.status,422,await before.clone().text());
 const check=await f.call({action:'check',id},'stream-intake-test');assert.equal((await check.json()).state,'processing');
 ready=true;f.sqlite.exec('UPDATE e2e_stream_intents_test SET next_check_at=0');
 assert.equal((await (await f.call({action:'check',id},'stream-intake-test')).json()).state,'ready');
 const submit=await f.call(payload);assert.equal(submit.status,201,await submit.clone().text());const {application_id}=await submit.json();
 const receipt=f.sqlite.prepare('SELECT * FROM e2e_stream_receipts_test').get();assert.equal(receipt.application_id,application_id);assert.equal(receipt.intent_id,id);
 const stored=f.sqlite.prepare('SELECT demo_url FROM e2e_applications WHERE id=?').get(application_id);assert.equal(stored.demo_url,'https://goldenhimalpalace.com/api/e2e/stream-playback-test?application='+application_id+'&position=1');
 const read=await (await f.call(undefined,'applications')).json();assert.equal(read.applications[0].demo_url,stored.demo_url);
 const player=await f.call(undefined,'stream-playback-test?application='+application_id+'&position=1');assert.equal(player.status,200,await player.clone().text());assert.match(await player.text(),/customer-fixture\.cloudflarestream\.com\/fixture\.signed\.token\/iframe/);assert.equal(tokens,1);
 f.sqlite.prepare('UPDATE e2e_applications SET demo_url=? WHERE id=?').run('https://youtu.be/external',application_id);
 const stale=await f.call(undefined,'stream-playback-test?application='+application_id+'&position=1');assert.equal(stale.status,404);assert.equal(tokens,1);
});
