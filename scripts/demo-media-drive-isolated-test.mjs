import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { isolatedStaffRuntime } from '../tests/fixtures/staff-workerd.mjs';
import worker from '../backend/staging-registration-worker.js';

const fixture = new Uint8Array(1_048_576 + 13).map((_, index) => index % 239);
const folder = 'GHV_FICTIONAL_FOLDER';
const email = 'golden-drive-test@example.invalid';
let fileId = 'GHV_FICTIONAL_FILE';
const sessions = new Map();
const oauth = {
 DEMO_TEST_DRIVE_OAUTH_CLIENT_ID:'fictional-client',
 DEMO_TEST_DRIVE_OAUTH_CLIENT_SECRET:'fictional-secret',
 DEMO_TEST_DRIVE_OAUTH_REFRESH_TOKEN:'fictional-refresh'
};
let meta, content, probes = 0, dropped = false, recycleCalls=0, renewals=0;
const json = (data, status = 200) => Response.json(data, { status });
const drive = async request => {
 const url = new URL(request.url);
 if (url.href === 'https://oauth2.googleapis.com/token') {
  assert.equal(request.method,'POST');
  const grant=new URLSearchParams(await request.text());
  assert.equal(grant.get('grant_type'),'refresh_token');
  assert.equal(grant.get('client_id'),oauth.DEMO_TEST_DRIVE_OAUTH_CLIENT_ID);
  assert.equal(grant.get('client_secret'),oauth.DEMO_TEST_DRIVE_OAUTH_CLIENT_SECRET);
  assert.equal(grant.get('refresh_token'),oauth.DEMO_TEST_DRIVE_OAUTH_REFRESH_TOKEN);
  renewals++;
  return json({access_token:'fictional',token_type:'Bearer',expires_in:3600,scope:'https://www.googleapis.com/auth/drive.file'});
 }
 assert.equal(url.origin, 'https://www.googleapis.com');
 assert.equal(request.headers.get('Authorization'),request.method==='PUT'?null:'Bearer fictional');
 if (url.pathname.endsWith('/about')) return json({ user:{emailAddress:email}, storageQuota:{limit:'15000000000',usage:'0'} });
 if (url.pathname.endsWith('/generateIds')) return json({ids:[fileId]});
 if (url.pathname.endsWith('/'+folder)) return json({id:folder,mimeType:'application/vnd.google-apps.folder',trashed:false,shared:false});
 if (request.method === 'POST' && url.pathname.endsWith('/files')) {
  const data = await request.json();
  assert.equal(data.id,fileId);
  sessions.set('test', {data, bytes:new Uint8Array(fixture.length), offset:0});
  return new Response(null,{headers:{Location:'https://www.googleapis.com/upload/drive/v3/files?upload_id=test'}});
 }
 if (request.method === 'PUT') {
  const ongoing = sessions.get(url.searchParams.get('upload_id'));
  assert(ongoing);
  const range = request.headers.get('Content-Range');
  const pending = () => new Response(null,{status:308,headers:ongoing.offset?{Range:'bytes=0-'+(ongoing.offset-1)}:{}});
  if (range.startsWith('bytes */')) { probes++; return pending(); }
  const [,start,end] = /^bytes (\d+)-(\d+)\//.exec(range);
  assert.equal(+start,ongoing.offset);
  ongoing.bytes.set(new Uint8Array(await request.arrayBuffer()),+start);
  ongoing.offset=+end+1;
  if (!dropped) { dropped=true; return new Response(null,{status:503}); }
  if (ongoing.offset<fixture.length) return pending();
  content=ongoing.bytes;
  meta={...ongoing.data,size:String(content.length),trashed:false,shared:false};
  return json(meta);
 }
 if (url.pathname.endsWith('/'+fileId)) {
  if (!meta) return json({},404);
  if (request.method==='DELETE') { meta=null; content=null; return new Response(null,{status:204}); }
  if (request.method==='PATCH') {
   assert.deepEqual(await request.json(),{trashed:true});
   recycleCalls++;
   if(recycleCalls===1)return json({},503);
   meta.trashed=true;
   return json(meta);
  }
  if (url.searchParams.get('alt')!=='media') return json(meta);
  const range=request.headers.get('Range');
  const [,first,last]=range?/^bytes=(\d+)-(\d+)$/.exec(range):[null,0,content.length-1];
  const body=content.slice(+first,+last+1);
  return new Response(body,{status:range?206:200,headers:{
   'Content-Type':meta.mimeType,'Content-Length':String(body.length),
   ...(range?{'Content-Range':`bytes ${first}-${last}/${content.length}`}:{})
  }});
 }
 return json({},404);
};
const runtime=await isolatedStaffRuntime(resolve('.'),resolve(process.argv[2]),undefined,{
 demoMedia:true,demoCompression:true,publicMemberCount:4,age:true,
 demoDrive:{folder,email,oauth,fetch:drive,trace:true},
 mediaInspector:async request=>json({ok:true,bytes:(await request.arrayBuffer()).byteLength,contentType:'video/mp4',
  durationSeconds:75,width:1280,height:720,frameRate:30,audioTracks:1,scanPassed:true,playable:true})
});
const member='public-member', other='public-member-1';
const prefix='/api/e2e/demo-media/';
const request=(role,route,body)=>runtime.fetchFor(role,prefix+route,body);
try {
 const draft=(await request(member,'draft',{})).data;
 const created=await request(member,'intents',{application_id:draft.application_id,slot:1,expectedVersion:0,bytes:fixture.length,contentType:'video/mp4'});
 assert.equal(created.status,201,JSON.stringify(created.data));
 const {id,chunkBytes}=created.data;
 for(let index=0;index<2;index++){
  const put=await runtime.requestFor(member,prefix+'chunk?id='+id+'&index='+index,fixture.subarray(index*chunkBytes,(index+1)*chunkBytes),'application/octet-stream');
  assert.equal(put.status,200,await put.text());
 }
 const ready=await request(member,'complete',{id});
 assert.equal(ready.status,200,JSON.stringify({result:ready.data,renewals,dropped,probes}));
 assert.equal(ready.data.status,'ready');
 assert.equal(probes,1);
 assert.deepEqual(content,fixture);
 assert.equal((await runtime.mediaBucket.list()).objects.length,0);
 assert.equal((await request('organizer','play?id='+id)).status,404);
 const song={song_title:'TEST Drive song',original_artist:'TEST artist',song_language:'Nepali',demo_url:''};
 const body={draft_id:draft.application_id,demo_media_intents:[id],demo_entries:[song],round_code:'2027-01',
  stage_name:'TEST Drive Singer',song_key:'Unknown',...song,birth_date:'2000-01-01',competition_region:'A',province:'bagmati',
  location_detail:'TEST Municipality',location_basis:'work',full_name:'TEST Drive Singer',contact_phone:'+977 9800000000',
  contact_email:'public-member@example.invalid',contact_handle:'TEST messenger',city:'TEST City',street_address:'TEST Tol',
  educational_background:'TEST education',short_description:'TEST description',musical_training:'TEST experience',
  no_exclusive_contract:true,video_confirmed:true,nonreligious_song_ack:true};
 const submissions=await Promise.all([1,2].map(()=>runtime.fetchFor(member,'/api/e2e/applications',body)));
 assert.deepEqual(submissions.map(r=>r.status).sort(),[200,201],JSON.stringify(submissions));
 const attachment=await runtime.db.prepare('SELECT intent_id FROM e2e_demo_media_attachments WHERE application_id=?').bind(draft.application_id).first();
 assert.equal(attachment.intent_id,id);
 assert.equal((await request(other,'play?id='+id)).status,404);
 assert.equal((await request('reviewer','play?id='+id)).status,404);
 assert.equal((await request('guest','play?id='+id)).status,401);
 const playback=await runtime.requestFor('organizer',prefix+'play?id='+id,undefined,undefined,{Range:'bytes=8-31'});
 assert.equal(playback.status,206);
 assert.equal(playback.headers.get('Cache-Control'),'private, no-store');
 assert.deepEqual(new Uint8Array(await playback.arrayBuffer()),fixture.subarray(8,32));
 meta.shared=true;
 assert.equal((await request('organizer','play?id='+id)).status,503);
 meta.shared=false;
 const application_id=draft.application_id;
 assert.equal((await runtime.fetchFor(other,'/api/e2e/withdraw-entry',{application_id})).status,404);
 assert.equal(recycleCalls,0);
 assert.equal((await runtime.fetchFor(member,'/api/e2e/withdraw-entry',{application_id})).status,200);
 assert.equal((await request('organizer','play?id='+id)).status,404);
 assert.equal(recycleCalls,1);
 assert.equal(meta.trashed,false);
 const pending=()=>runtime.db.prepare('SELECT completed_at FROM e2e_demo_media_drive_recycle WHERE intent_id=?').bind(id).first();
 assert.equal((await pending()).completed_at,null);
 await runtime.db.prepare('UPDATE e2e_demo_media_drive_recycle SET next_attempt_at=0 WHERE intent_id=?').bind(id).run();
 await worker.scheduled({scheduledTime:Date.now()},{
  E2E_DB:runtime.db,DEMO_TEST_DRIVE_FOLDER:folder,...oauth,
  DEMO_TEST_DRIVE_ACCOUNT:email,DEMO_TEST_DRIVE_API:{fetch:(url,options)=>drive(new Request(url,options))}
 });
 assert.equal(recycleCalls,2);
 assert.equal(meta.trashed,true);
 assert.ok((await pending()).completed_at);
 assert.equal((await runtime.fetchFor(member,'/api/e2e/withdraw-entry',{application_id})).status,200);
 assert.equal(recycleCalls,2);
 assert.equal((await runtime.db.prepare('SELECT status FROM e2e_applications WHERE id=?').bind(application_id).first()).status,'withdrawn');
 assert.equal((await runtime.db.prepare('SELECT intent_id FROM e2e_demo_media_attachments WHERE application_id=?').bind(application_id).first()).intent_id,id);
 const readyFor=async(role,name)=>{
  fileId=name;
  meta=null;
  const draft=(await request(role,'draft',{})).data;
  const created=await request(role,'intents',{application_id:draft.application_id,slot:1,expectedVersion:0,
   bytes:fixture.length,contentType:'video/mp4'});
  assert.equal(created.status,201,JSON.stringify(created.data));
  const {id,chunkBytes}=created.data;
  for(let index=0;index<2;index++){
   const part=await runtime.requestFor(role,prefix+'chunk?id='+id+'&index='+index,
    fixture.subarray(index*chunkBytes,(index+1)*chunkBytes),'application/octet-stream');
   assert.equal(part.status,200,await part.text());
  }
  const complete=await request(role,'complete',{id});
  assert.equal(complete.status,200,JSON.stringify(complete.data));
  return {id,application_id:draft.application_id};
 };
 const wasRecycled=async id=>{
  const task=await runtime.db.prepare('SELECT completed_at FROM e2e_demo_media_drive_recycle WHERE intent_id=?').bind(id).first();
  assert.ok(task?.completed_at);
  assert.equal(meta.trashed,true);
 };
 const closing=await readyFor(other,'GHV_FICTIONAL_CLOSE');
 assert.equal((await runtime.fetchFor(other,'/api/e2e/close-my-account',{})).status,200);
 await wasRecycled(closing.id);
 assert.equal((await request(other,'status?id='+closing.id)).status,401);

 const erased=await readyFor('public-member-2','GHV_FICTIONAL_ERASE');
 assert.equal((await runtime.fetchFor('public-member-2','/api/e2e/delete-my-data',{})).status,200);
 await wasRecycled(erased.id);
 assert.equal(await runtime.db.prepare('SELECT id FROM e2e_demo_media_intents WHERE id=?').bind(erased.id).first(),null);

 const removed=await readyFor('public-member-3','GHV_FICTIONAL_DELETE');
 const saved=await runtime.fetchFor('public-member-3','/api/e2e/applications',{
  ...body,draft_id:removed.application_id,demo_media_intents:[removed.id],contact_email:'public-member-3@example.invalid'
 });
 assert.equal(saved.status,201,JSON.stringify(saved.data));
 assert.equal((await runtime.fetchFor('public-member-3','/api/e2e/delete-application',{application_id:removed.application_id})).status,200);
 await wasRecycled(removed.id);
 assert.equal(await runtime.db.prepare('SELECT id FROM e2e_applications WHERE id=?').bind(removed.application_id).first(),null);
 assert(renewals >= 2);
 console.log('PASS isolated Drive OAuth refresh, resume, private playback, withdrawal retry, account closure, account deletion and registration deletion');
} finally { await runtime.close(); }
