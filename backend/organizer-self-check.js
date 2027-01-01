// Manual organizer probe. No applicant, session, OTP or contest writes.
import {registrationWindow} from './registration-window.js';
import {mailProviderReady,mailSenderReady} from './staging-mail.js';
import {streamV2Ready} from './stream-intake-route-TEST.js';
import {makeStreamTestAdapter} from './stream-provider-TEST.js';
import {resolveStreamBudgetSeconds,sourceDecision,SOURCE_POLICY} from './stream-source-v2-TEST.js';
import {prepareStreamSubmission,streamPlaybackReceipt} from './stream-submission-TEST.js';

const now=()=>Math.floor(Date.now()/1000);
const ensure=value=>{if(!value)throw Error('probe_incomplete')};
const schema=[
 'CREATE TABLE IF NOT EXISTS ghv_probe_run (slot INTEGER PRIMARY KEY CHECK(slot=1), id TEXT UNIQUE, started INTEGER, uid TEXT, phase TEXT, report TEXT)',
 'CREATE TABLE IF NOT EXISTS ghv_probe_source (id TEXT PRIMARY KEY, account_id TEXT, round_code TEXT, position INTEGER, state TEXT, source_uid TEXT, clip_uid TEXT, supplement_application_id TEXT)',
 'CREATE TABLE IF NOT EXISTS ghv_probe_app (id TEXT PRIMARY KEY, account_id TEXT, round_code TEXT, status TEXT, phase TEXT, payment_status TEXT, demo_url TEXT)',
 'CREATE TABLE IF NOT EXISTS ghv_probe_link (application_id TEXT PRIMARY KEY, position INTEGER, source_id TEXT NOT NULL UNIQUE, account_id TEXT, round_code TEXT)'
];
// Reuse the website's receipt and playback validators. Only these shadow tables
// can receive writes. Reject any new statement shape, including legacy writes.
function shadow(db){
 return {prepare(sql){
  if(/^SELECT .* FROM (sqlite_master|pragma_table_info)/i.test(sql))return db.prepare(sql);
  const mapped=sql.replaceAll('e2e_stream_sources_v2_test','ghv_probe_source')
   .replaceAll('e2e_stream_receipts_v2_test','ghv_probe_link').replaceAll('e2e_applications','ghv_probe_app');
  if(sql.includes('FROM e2e_demo_2027_videos'))return db.prepare('SELECT demo_url FROM ghv_probe_app WHERE id=? AND ?=1');
  if(!/^(SELECT |INSERT INTO ghv_probe_link\()/.test(mapped)||/e2e_|;/.test(mapped))throw Error('unexpected_probe_query');
  return db.prepare(mapped);
 }};
}
async function bindAndRead(env,id,uid,origin,staff){
 const db=env.DB, isolated=shadow(db),actor={id,role:'member'};
 const body={round_code:'2027-01',demo_url:'',stream_receipts:[{version:2,position:1,intent_id:id}]};
 await db.prepare("INSERT INTO ghv_probe_source(id,account_id,round_code,position,state,source_uid) VALUES(?,?,'2027-01',1,'ready',?)").bind(id,id,uid).run();
 const prepared=await prepareStreamSubmission({env:{...env,DB:isolated},actor,body,application:id,origin});
 ensure(prepared.statements?.length===1);
 await db.batch([db.prepare("INSERT INTO ghv_probe_app VALUES(?,?,'2027-01','pending','audition','none',?)").bind(id,id,body.demo_url),...prepared.statements]);
 const r=await streamPlaybackReceipt(isolated,staff,id,1,origin,(a,app)=>a.role==='organizer'&&app.id===id);
 ensure(r?.uid===uid);
}
async function media(host,token,origin,send){
 const root='https://'+host;
 let url=new URL('/'+token+'/manifest/video.m3u8',root);
 for(let i=0;i<3;i++){
  ensure(url.origin===root&&!url.username&&!url.password);
  const r=await send(url.href,{redirect:'manual',headers:{Origin:origin,Referer:origin+'/'}});
  ensure(r.ok);
  if(i===2){
   const bytes=new Uint8Array(await r.arrayBuffer());
   ensure(bytes.length>188&&(bytes[0]===71||/^(styp|moof|ftyp|sidx|emsg)$/.test(String.fromCharCode(...bytes.slice(4,8)))));
   return;
  }
  const list=await r.text();
  ensure(list.startsWith('#EXTM3U'));
  const next=list.split(/\r?\n/).find(s=>s.trim()&&!s.startsWith('#'));
  ensure(next);url=new URL(next,url);
 }
}
async function clean(db,id,uid,provider){
 if(uid)ensure((await provider.deleteVideo(uid)).ok);
 await db.batch(['ghv_probe_link WHERE application_id','ghv_probe_source WHERE id','ghv_probe_app WHERE id'].map(t=>db.prepare('DELETE FROM '+t+'=?').bind(id)));
}
async function facts(env){
 const win=registrationWindow(env),start=Date.parse(win.opensAt)/1000;
 const out={open:win.officialSubmissionsAllowed,mail:!!(mailProviderReady(env)&&mailSenderReady(env))};
 if(!win.officialMode)return out;
 const db=env.DB;
 const queries={
  login:"SELECT MAX(verified_at) AS ts FROM e2e_accounts WHERE role='member' AND verified_at>=?",
  upload:"SELECT MAX(created_at) AS ts FROM e2e_stream_sources_v2_test WHERE state IN ('ready','source_ready') AND created_at>=? AND supplement_application_id IS NULL",
  direct:"SELECT MAX(a.created_at) AS ts FROM e2e_applications a JOIN e2e_stream_receipts_v2_test r ON r.application_id=a.id AND r.account_id=a.account_id JOIN e2e_stream_sources_v2_test s ON s.id=r.source_id AND s.account_id=a.account_id WHERE a.created_at>=? AND a.round_code='2027-01' AND s.supplement_application_id IS NULL AND s.state IN ('ready','source_ready') AND a.status!='withdrawn' AND NOT EXISTS(SELECT 1 FROM e2e_registration_controls c WHERE c.application_id=a.id AND c.state IN ('deleted','disabled'))"
 };
 for(const [k,q] of Object.entries(queries)){
  try{out[k]=(await db.prepare(q).bind(start).first()).ts??null}catch{out[k]='unknown'}
 }
 return out;
}
const current=db=>db.prepare('SELECT * FROM ghv_probe_run WHERE slot=1').first();
export async function selfCheck(env,staff,origin,start,send=fetch){
 ensure(staff?.role==='organizer');
 const db=env.DB;
 if(start)await db.batch(schema.map(q=>db.prepare(q)));
 const live=await facts(env);
 if(!start&&!(await db.prepare("SELECT name FROM sqlite_master WHERE name='ghv_probe_run'").first()))return {live};
 const old=await current(db);
 const view=()=>({live,report:old?.report?JSON.parse(old.report):null,phase:old?.phase,started:old?.started});
 if(!start)return view();
 const id='probe_'+crypto.randomUUID(),ts=now();
 const http=(url,init)=>send(url,{...init,signal:AbortSignal.timeout(6000)});
 const provider=makeStreamTestAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN,fetcher:http});
 if(old&&old.phase!=='done'){
  if(ts-old.started<180)return {...view(),busy:true};
  // Only retry cleanup of the last server-created probe. Never accept a UID from a client.
  if(old.phase==='issuing'&&!old.uid)return {...view(),ambiguous:true};
  await clean(db,old.id,old.uid,provider);
  await db.prepare("UPDATE ghv_probe_run SET phase='done',uid=NULL,report=? WHERE id=?").bind(JSON.stringify({cleanup:true,interrupted:true}),old.id).run();
  return {live,report:{cleanup:true,interrupted:true},started:old.started};
 }
 const lock=await db.prepare("INSERT INTO ghv_probe_run(slot,id,started,phase) VALUES(1,?,?,'running') ON CONFLICT(slot) DO UPDATE SET id=excluded.id,started=excluded.started,phase='running',report=NULL,uid=NULL WHERE phase='done' AND started<=?").bind(id,ts,ts-300).run();
 if(lock.meta.changes!==1)return {...view(),busy:true};
 const report={};let uid,step='access',ambiguous=false;
 try{
  ensure(provider&&await streamV2Ready(env,{role:'member',id}));
  report.access=true;step='capacity';
  const usage=await provider.storageUsage();
  ensure(usage.ok);
  const reserved=await db.prepare("SELECT COALESCE((SELECT SUM(reserved_seconds) FROM e2e_stream_sources_v2_test WHERE state!='deleted'),0)+COALESCE((SELECT SUM(reserved_seconds) FROM e2e_stream_intents_test WHERE state!='deleted'),0) AS n").first();
  const reserve=SOURCE_POLICY.reserveSeconds;
  ensure(reserved.n+reserve<=Math.min(usage.paidSeconds-usage.occupiedSeconds,resolveStreamBudgetSeconds(env)));
  report.capacity=true;step='issue';
  const data=await fixture();
  await db.prepare("UPDATE ghv_probe_run SET phase='issuing' WHERE id=?").bind(id).run();
  ambiguous=true;
  const issued=await provider.provisionTus({plan:{ok:true,uploadLength:data.byteLength,reservationSeconds:reserve,expiresAt:new Date((ts+900)*1000).toISOString(),displayName:'GHV-TEST-Demo1-'+id},reservationConfirmed:true,nowSeconds:now(),originalV2:true});
  if(!issued.ok&&/^provider_http_4/.test(issued.reason||''))ambiguous=false;
  ensure(issued.ok);uid=issued.uid;ambiguous=false;
  ensure((await db.prepare("UPDATE ghv_probe_run SET phase='uploading',uid=? WHERE id=?").bind(uid,id).run()).meta.changes===1);
  report.issue=true;step='upload';
  const transfer=await http(issued.uploadURL,{method:'PATCH',redirect:'manual',headers:{'Tus-Resumable':'1.0.0','Upload-Offset':'0','Content-Type':'application/offset+octet-stream'},body:data});
  ensure(transfer.status===204&&Number(transfer.headers.get('Upload-Offset'))===data.byteLength);
  report.upload=true;step='ready';
  for(let i=0;i<12;i++){
   const v=await provider.rawVideo(uid);
   if(v.ok&&sourceDecision({video:v.result,expectedUid:uid}).ok&&Math.abs(v.result.duration-62)<2){report.ready=true;break}
   if(v.result?.status?.state==='error')break;
   if(i<11)await new Promise(resolve=>setTimeout(resolve,2000));
  }
  ensure(report.ready);step='bind';
  await bindAndRead(env,id,uid,origin,staff);
  report.bind=true;step='sign';
  const playback=await provider.signedPlayback(uid,now(),{allowFlexibleDuration:true});
  ensure(playback.ok);report.sign=true;step='media';
  await media(env.STAGING_STREAM_PLAYER_HOST,playback.token,origin,http);
  report.media=true;
 }catch{report[step]=false}
 try{ensure(!ambiguous);await clean(db,id,uid,provider);report.cleanup=true}catch{report.cleanup=false}
 await db.prepare('UPDATE ghv_probe_run SET report=?,phase=?,uid=? WHERE id=?').bind(JSON.stringify(report),ambiguous?'issuing':report.cleanup?'done':'cleanup',report.cleanup?null:uid||null,id).run();
 return {live,report,started:ts,ambiguous};
}
// Original silent 62 s, 160x90 H.264 test pattern, gzip compressed.
async function fixture(){
 const bytes=Uint8Array.from(atob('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'),c=>c.charCodeAt(0));
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
