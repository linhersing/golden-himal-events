// Deliberately LOCAL ONLY: no production binding/config, public R2 URL or upload bypass.
import {prepareDemoMediaIntent,verifyDemoMediaIntent,DEMO_MEDIA_MAX_BYTES} from './demo-media-intent-policy.js';
import {onlineStageAllowed} from './online-judging-policy.js';
import {registrationWindow} from './registration-window.js';
import {fiveDemoReady} from './demo-five-2027.js';
import {archiveTestDriveMedia,discardTestDriveAsset,readTestDriveAsset,testDriveEnabled,verifyTestDriveAsset} from './drive-demo-media-TEST.js';

export const DEMO_CHUNK_BYTES=1048576;
const compressedDraftLimit=20_000_000;
const compressedDraftAccountLimit=5*compressedDraftLimit;
const compressedDraftPoolLimit=10_000_000_000;
const compressionEnabled=env=>env.LOCAL_DEMO_COMPRESSION_ENABLED==='true';
const prefix='/api/e2e/demo-media/';
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin'};
const json=(v,s=200)=>Response.json(v,{status:s,headers});
const no=(error,status=400)=>json({ok:false,error},status);
export function localDemoMediaEnabled(request,env){
 const u=new URL(request.url);
 return ['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&
  env.LOCAL_DEMO_MEDIA_ENABLED==='true'&&!!env.DEMO_MEDIA&&!!env.DEMO_MEDIA_INSPECTOR;
}
async function limitedBody(request,max){
 if(Number(request.headers.get('Content-Length'))>max)throw Error('body_too_large');
 const reader=request.body?.getReader();if(!reader)return new Uint8Array();
 const chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max)throw Error('body_too_large');chunks.push(value)}}
 catch(e){await reader.cancel().catch(()=>{});throw e}
 const body=new Uint8Array(size);let off=0;for(const chunk of chunks){body.set(chunk,off);off+=chunk.length}return body;
}
async function bodyJSON(request){
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))throw Error('invalid_json');
 const v=JSON.parse(new TextDecoder().decode(await limitedBody(request,8192)));
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('invalid_json');return v;
}
const editableSQL=`p.round_code='2027-01' AND p.phase='demo' AND p.status IN ('submitted','under_review')
 AND p.payment_status IN ('unpaid','simulated_paid') AND r.state='active' AND r.protected=0
 AND NOT EXISTS(SELECT 1 FROM e2e_test_application_approvals a WHERE a.application_id=p.id)
 AND NOT EXISTS(SELECT 1 FROM e2e_staff_audit e WHERE e.target_id=p.id AND e.actor_role='member' AND e.result='success' AND json_extract(e.diff,'$.member_withdrawal')=1)`;
async function application(env,id){
 return env.DB.prepare(`SELECT p.id,p.account_id,p.phase,p.round_code,p.status,p.updated_at AS version,r.state,r.protected,
 EXISTS(SELECT 1 FROM e2e_test_application_approvals a WHERE a.application_id=p.id) AS approved,
 CASE WHEN ${editableSQL} THEN 1 ELSE 0 END AS can_edit
 FROM e2e_applications p JOIN e2e_admin_registrations r ON r.id=p.id WHERE p.id=?`).bind(id).first();
}
const openDraftSQL=`d.expires_at>? AND NOT EXISTS(SELECT 1 FROM e2e_applications p WHERE p.account_id=d.account_id AND p.round_code='2027-01')`;
async function openDraft(env,actor,id){
 if(actor.role!=='member'||!validId(id))return null;
 return env.DB.prepare(`SELECT d.id,d.account_id,'demo' AS phase,0 AS version,1 AS can_edit,0 AS protected,1 AS is_draft
  FROM e2e_demo_media_drafts d WHERE d.id=? AND d.account_id=? AND ${openDraftSQL}`).bind(id,actor.id,Date.now()).first();
}
async function mediaTarget(env,actor,id){
 return (await application(env,id))??(await openDraft(env,actor,id));
}
const privatePlayUrl=id=>prefix+'play?id='+encodeURIComponent(id);
async function draftState(env,draft){
 const ready=(await env.DB.prepare(`SELECT i.id,i.slot FROM e2e_demo_media_intents i WHERE application_id=? AND status='ready' AND draft_duration_seconds IS NOT NULL ORDER BY created_at,id`).bind(draft.id).all()).results||[];
 const bySlot=new Map(ready.map(i=>[i.slot,i.id]));
 return {ok:true,enabled:true,application_id:draft.id,version:0,editable:true,chunkBytes:DEMO_CHUNK_BYTES,maxBytes:DEMO_MEDIA_MAX_BYTES,
  ...(compressionEnabled(env)?{maxUploadBytes:compressedDraftLimit}:{}),
  slots:Array.from({length:5},(_,index)=>({position:index+1,ready_id:bySlot.get(index+1)??null}))};
}
async function beginDraft(env,actor){
 if(actor.role!=='member')return no('not_found',404);
 if(!registrationWindow(env).testSubmissionsAllowed||!await fiveDemoReady(env))return no('registration_window_closed',403);
 const id=crypto.randomUUID(),now=Date.now();
 const result=await env.DB.prepare(`INSERT INTO e2e_demo_media_drafts
  SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM e2e_demo_media_drafts d WHERE d.account_id=? AND ${openDraftSQL})
  AND NOT EXISTS(SELECT 1 FROM e2e_applications WHERE account_id=? AND round_code='2027-01')`)
  .bind(id,actor.id,now+86400000,actor.id,now,actor.id).run();
 const draft=await env.DB.prepare(`SELECT d.id FROM e2e_demo_media_drafts d WHERE d.account_id=? AND ${openDraftSQL}
  AND NOT EXISTS(SELECT 1 FROM e2e_applications WHERE account_id=d.account_id AND round_code='2027-01')`).bind(actor.id,now).first();
 return draft?json(await draftState(env,draft),result.meta.changes===1?201:200):no('entry_locked',409);
}
export async function draftSubmission(request,env,actor,b,validLink){
 if(!localDemoMediaEnabled(request,env)||b.round_code!=='2027-01'||!validId(b.draft_id))return {error:'not_found',status:404};
 const rows=b.demo_entries,ids=b.demo_media_intents;
 if(!Array.isArray(rows)||!Array.isArray(ids)||rows.length<1||rows.length>5||ids.length!==rows.length||!ids.some(Boolean))return {error:'invalid_demo_fields',status:422};
 const target=await openDraft(env,actor,b.draft_id);
 if(!target){
  const saved=await env.DB.prepare("SELECT id FROM e2e_applications WHERE id=? AND account_id=? AND round_code='2027-01'").bind(b.draft_id,actor.id).first();
  return saved?{id:saved.id,saved:true}:{error:'not_found',status:404};
 }
 if(typeof b.demo_url!=='string'||b.demo_url.trim()!==String(rows[0]?.demo_url??'').trim())return {error:'demo_first_mismatch',status:422};
 const entries=[],uploads=[],urls=new Set();
 for(const [index,row] of rows.entries()){
  const id=ids[index];
  if(id===null&&typeof row?.demo_url==='string'&&validLink(row.demo_url.trim())){entries.push(row);continue}
  if(!validId(id)||row?.demo_url!=='')return {error:'invalid_demo_fields',status:422};
  const slot=index+1;
  const i=await env.DB.prepare(`SELECT * FROM e2e_demo_media_intents
   WHERE id=? AND account_id=? AND application_id=? AND slot=? AND status='ready' AND draft_duration_seconds IS NOT NULL`)
   .bind(id,actor.id,target.id,slot).first();
  if(!i)return {error:'media_not_verified',status:409};
  if(i.drive_file_id){
   try{await verifyTestDriveAsset(env,i);}catch{return {error:'media_not_verified',status:409};}
  }else if((await env.DEMO_MEDIA.head(i.object_key))?.size!==i.bytes)return {error:'media_not_verified',status:409};
  const url=privatePlayUrl(id);
  urls.add(url);uploads.push({id,slot});entries.push({...row,demo_url:url});
 }
 return {id:target.id,uploads,urls,body:{...b,demo_entries:entries,demo_url:entries[0].demo_url}};
}
export function insertDraftAttachments(db,actor,submission,version){
 const time=Date.now();
 // A missing or cancelled intent produces NULL for a required attachment field, rolling back the entire D1 batch.
 return submission.uploads.flatMap(({id,slot})=>[db.prepare(`INSERT INTO e2e_demo_media_attachments
  (application_id,slot,intent_id,song_version,duration_seconds,attached_at)
  SELECT ?,?,i.id,?,i.draft_duration_seconds,? FROM (SELECT 1)
  LEFT JOIN e2e_demo_media_drafts d ON d.id=? AND d.account_id=? AND d.expires_at>?
  LEFT JOIN e2e_demo_media_intents i ON i.application_id=d.id AND i.account_id=d.account_id AND i.id=? AND i.slot=?
   AND i.status='ready' AND i.draft_duration_seconds IS NOT NULL`)
  .bind(submission.id,slot,version,time,submission.id,actor.id,time,id,slot),
  db.prepare("INSERT INTO e2e_demo_media_audit VALUES(?,?,?,?,'attach','success',?)").bind(crypto.randomUUID(),actor.id,submission.id,id,time)
 ]);
}
const policyApplication=a=>a&&({...a,editable:a.can_edit===1,protected:a.protected!==0});
function visible(actor,a,env){
 if(!a||a.state!=='active'||['withdrawn','rejected'].includes(a.status))return false;
 if(actor.role==='organizer')return true;
 if(actor.role==='member')return a.account_id===actor.id;
 return actor.role==='reviewer'&&a.approved===1&&onlineStageAllowed(env,a.phase);
}
async function audit(env,actor,app,id,action,result){
 await env.DB.prepare('INSERT INTO e2e_demo_media_audit VALUES(?,?,?,?,?,?,?)')
 .bind(crypto.randomUUID(),actor.id,app??null,id??null,action,result,Date.now()).run();
}
async function retireSuperseded(env,actor){
 // A bounded replacement grace avoids exhausting quota after five full-size files.
 // Only unreferenced, previously ready objects are retired, AFTER a replacement commits.
 // Keep their original intent/audit metadata and all old external song links.
 const rows=(await env.DB.prepare(`SELECT i.* FROM e2e_demo_media_intents i
  WHERE i.account_id=? AND i.status='ready' AND NOT EXISTS(SELECT 1 FROM e2e_demo_media_attachments a WHERE a.intent_id=i.id)
  AND NOT EXISTS(SELECT 1 FROM e2e_demo_media_drafts d WHERE d.id=i.application_id AND ${openDraftSQL}) LIMIT 5`).bind(actor.id,Date.now()).all()).results||[];
 for(const i of rows){
  try{
   if(i.drive_file_id&&!await discardTestDriveAsset(env,i))continue;
   await env.DEMO_MEDIA.delete(i.object_key);
   await env.DB.prepare("UPDATE e2e_demo_media_intents SET status='cancelled',storage_cleared=1 WHERE id=? AND status='ready' AND NOT EXISTS(SELECT 1 FROM e2e_demo_media_attachments WHERE intent_id=?)").bind(i.id,i.id).run();
   await env.DB.prepare('DELETE FROM e2e_demo_media_chunks WHERE intent_id=?').bind(i.id).run();
   await audit(env,actor,i.application_id,i.id,'retire_superseded','success');
  }catch{/* Count retained objects against quota until a subsequent cleanup succeeds. */}
 }
}
export async function discardLocalDemoMedia(env,id){
 // Terminal states never return to pending/ready. A stale writer can therefore
 // clean its late result here without touching any successor's ready object.
 const i=await env.DB.prepare("SELECT * FROM e2e_demo_media_intents WHERE id=? AND status IN ('cancelled','rejected')").bind(id).first();
 if(!i)return false;
 if(i.drive_file_id&&!await discardTestDriveAsset(env,i))return false;
 let cursor;
 do{
  const page=await env.DEMO_MEDIA.list({prefix:i.object_key+'/',limit:1000,...(cursor?{cursor}:{})});
  if(page.objects.length)await env.DEMO_MEDIA.delete(page.objects.map(o=>o.key));
  cursor=page.truncated?page.cursor:undefined;
 }while(cursor);
 await env.DEMO_MEDIA.delete(i.object_key);
 await env.DB.batch([
  env.DB.prepare('DELETE FROM e2e_demo_media_chunks WHERE intent_id=?').bind(id),
  env.DB.prepare("UPDATE e2e_demo_media_intents SET storage_cleared=1 WHERE id=? AND status IN ('cancelled','rejected')").bind(id)
 ]);
 return true;
}
async function reclaimExpired(env,actor){
 const now=Date.now();
 const rows=(await env.DB.prepare(`SELECT id FROM e2e_demo_media_intents WHERE account_id=?
  AND storage_cleared=0 AND ((status IN ('pending','checking') AND expires_at<=? AND COALESCE(lease_until,0)<=?)
  OR status IN ('cancelled','rejected')) LIMIT 10`).bind(actor.id,now,now).all()).results||[];
 for(const i of rows){
  await env.DB.prepare("UPDATE e2e_demo_media_intents SET status='cancelled' WHERE id=? AND status IN ('pending','checking') AND expires_at<=? AND COALESCE(lease_until,0)<=?").bind(i.id,now,now).run();
  await discardLocalDemoMedia(env,i.id);
 }
}
async function owned(env,actor,id){
 if(actor.role!=='member'||!validId(id))return null;
 return env.DB.prepare('SELECT * FROM e2e_demo_media_intents WHERE id=? AND account_id=?').bind(id,actor.id).first();
}
async function status(env,intent){
 const attached=intent.status==='ready'&&(!intent.draft_duration_seconds||await env.DB.prepare('SELECT 1 FROM e2e_demo_media_attachments WHERE intent_id=?').bind(intent.id).first());
 const chunks=(await env.DB.prepare('SELECT chunk_index FROM e2e_demo_media_chunks WHERE intent_id=? ORDER BY chunk_index').bind(intent.id).all()).results||[];
 return {ok:true,id:intent.id,status:intent.status,chunkBytes:DEMO_CHUNK_BYTES,bytes:intent.bytes,received:chunks.map(c=>c.chunk_index),expires_at:intent.expires_at,
  ...(attached?{play_url:privatePlayUrl(intent.id)}:{})};
}
async function ensureEditable(env,actor,intent){
 const a=await mediaTarget(env,actor,intent.application_id);
 if(!a||a.account_id!==actor.id)return no('not_found',404);
 if(!a.can_edit)return no('entry_locked',409);
 if(a.version!==intent.expected_version)return no('version_conflict',409);
 if(intent.expires_at<=Date.now())return no('intent_expired',410);
 return null;
}
async function list(env,actor,id){
 if(!validId(id))return no('not_found',404);
 const app=await application(env,id);
 if(!app){const draft=await openDraft(env,actor,id);return draft?json(await draftState(env,draft)):no('not_found',404)}
 if(!visible(actor,app,env))return no('not_found',404);
 const slots=(await env.DB.prepare(`SELECT v.position,v.song_title,v.original_artist,v.song_language,
  i.id AS intent_id FROM e2e_demo_2027_videos v
  LEFT JOIN e2e_demo_media_attachments m ON m.application_id=v.application_id AND m.slot=v.position AND m.song_version=v.updated_at
  LEFT JOIN e2e_demo_media_intents i ON i.id=m.intent_id AND i.status='ready'
  WHERE v.application_id=? ORDER BY v.position`).bind(id).all()).results||[];
 return json({ok:true,enabled:true,application_id:id,version:app.version,editable:actor.role==='member'&&app.can_edit===1,chunkBytes:DEMO_CHUNK_BYTES,maxBytes:DEMO_MEDIA_MAX_BYTES,
  slots:slots.map(s=>({...s,has_upload:!!s.intent_id,play_url:s.intent_id?prefix+'play?id='+encodeURIComponent(s.intent_id):null}))});
}
async function createIntent(env,actor,b){
 const app=validId(b.application_id)?await mediaTarget(env,actor,b.application_id):null;
 const compressedDraft=app?.is_draft&&compressionEnabled(env);
 if(compressedDraft&&b.bytes>compressedDraftLimit)return no('media_size_limit',422);
 const id=crypto.randomUUID(),now=Date.now();
 const prepared=prepareDemoMediaIntent({enabled:true,actor,application:policyApplication(app),slot:b.slot,expectedVersion:b.expectedVersion,intentId:id,bytes:b.bytes,contentType:b.contentType,now});
 if(!prepared.ok)return no(prepared.error,prepared.error==='not_found'?404:409);
 const v=app.is_draft?{updated_at:0}:await env.DB.prepare('SELECT updated_at FROM e2e_demo_2027_videos WHERE application_id=? AND position=?').bind(app.id,b.slot).first();
 if(!v)return no('slot_not_registered',422);
 await reclaimExpired(env,actor);
 await retireSuperseded(env,actor);
 const i=prepared.intent;
 // D1 enforces owner quota and app version in the same statement as insertion.
 const target=app.is_draft
  ? 'e2e_demo_media_drafts d WHERE d.id=? AND d.account_id=? AND 0=? AND '+openDraftSQL
  : 'e2e_applications p JOIN e2e_admin_registrations r ON r.id=p.id WHERE p.id=? AND p.account_id=? AND p.updated_at=? AND '+editableSQL;
 const created=await env.DB.prepare(`INSERT INTO e2e_demo_media_intents
 (id,account_id,application_id,slot,expected_version,song_version,object_key,bytes,content_type,expires_at,status,created_at)
 SELECT ?,?,?,?,?,?,?,?,?,?,'pending',? FROM ${target}
 AND (SELECT COUNT(*) FROM e2e_demo_media_intents WHERE account_id=? AND status IN ('pending','checking') AND expires_at>?)<5
 AND (SELECT COALESCE(SUM(bytes),0) FROM e2e_demo_media_intents WHERE account_id=? AND storage_cleared=0)+?<=?
 ${compressedDraft?`AND (SELECT COUNT(*) FROM e2e_demo_media_intents WHERE application_id=? AND
  (status='ready' OR (status IN ('pending','checking') AND expires_at>?)))<5
  AND (SELECT COALESCE(SUM(bytes),0) FROM e2e_demo_media_intents WHERE storage_cleared=0)+?<=?`:''}`)
 .bind(i.id,i.account_id,i.application_id,i.slot,i.expected_version,v.updated_at,i.object_key,i.bytes,i.content_type,i.expires_at,now,
  app.id,actor.id,i.expected_version,...(app.is_draft?[now]:[]),actor.id,now,actor.id,i.bytes,compressedDraft?compressedDraftAccountLimit:600000000,
  ...(compressedDraft?[app.id,now,i.bytes,compressedDraftPoolLimit]:[])).run();
 if(created.meta.changes!==1)return no('quota_or_version_conflict',409);
 await audit(env,actor,app.id,id,'intent','success');
 return json(await status(env,i),201);
}
async function uploadChunk(request,env,actor,id,index){
 const i=await owned(env,actor,id);if(!i)return no('not_found',404);
 const guard=await ensureEditable(env,actor,i);if(guard)return guard;
 if(i.status!=='pending')return no('intent_not_pending',409);
 const count=Math.ceil(i.bytes/DEMO_CHUNK_BYTES);
 if(!Number.isSafeInteger(index)||index<0||index>=count)return no('invalid_chunk',422);
 if(request.headers.get('Content-Type')!=='application/octet-stream')return no('invalid_type',415);
 const bytes=await limitedBody(request,DEMO_CHUNK_BYTES);
 if(bytes.byteLength!==Math.min(DEMO_CHUNK_BYTES,i.bytes-index*DEMO_CHUNK_BYTES))return no('invalid_chunk_size',422);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 const key=i.object_key+'/chunks/'+index+'-'+digest;
 const old=await env.DB.prepare('SELECT digest FROM e2e_demo_media_chunks WHERE intent_id=? AND chunk_index=?').bind(id,index).first();
 if(old){if(old.digest!==digest)return no('chunk_conflict',409);return json(await status(env,i))}
 await env.DEMO_MEDIA.put(key,bytes);
 const result=await env.DB.prepare(`INSERT OR IGNORE INTO e2e_demo_media_chunks SELECT ?,?,?,?,?
 WHERE EXISTS(SELECT 1 FROM e2e_demo_media_intents i WHERE i.id=? AND i.status='pending' AND i.expires_at>?
 AND (EXISTS(SELECT 1 FROM e2e_applications p JOIN e2e_admin_registrations r ON r.id=p.id
  WHERE p.id=i.application_id AND p.account_id=i.account_id AND p.updated_at=i.expected_version AND ${editableSQL})
 OR EXISTS(SELECT 1 FROM e2e_demo_media_drafts d WHERE d.id=i.application_id AND d.account_id=i.account_id
  AND i.expected_version=0 AND ${openDraftSQL})))`).bind(id,index,bytes.byteLength,digest,key,id,Date.now(),Date.now()).run();
 const stored=await env.DB.prepare('SELECT digest FROM e2e_demo_media_chunks WHERE intent_id=? AND chunk_index=?').bind(id,index).first();
 if(stored?.digest!==digest){await env.DEMO_MEDIA.delete(key);return no(result.meta.changes===0?'chunk_or_version_conflict':'chunk_conflict',409)}
 return json(await status(env,i));
}
export async function assembleLocalDemoMedia(env,i,chunks){
 // FixedLengthStream lets R2 stream the assembled file without a 100MB array buffer.
 const stream=new FixedLengthStream(i.bytes),writer=stream.writable.getWriter();
 const filling=(async()=>{try{for(const c of chunks){const part=await env.DEMO_MEDIA.get(c.object_key);if(!part||part.size!==c.bytes)throw Error('missing_chunk');
  const reader=part.body.getReader();while(true){const {done,value}=await reader.read();if(done)break;await writer.write(value)}}await writer.close()}
  catch(e){await writer.abort(e).catch(()=>{});throw e}})();
 const stored=env.DEMO_MEDIA.put(i.object_key,stream.readable,{httpMetadata:{contentType:i.content_type}}).catch(async e=>{
  // Wake a producer blocked on backpressure when the storage consumer fails.
  void writer.abort(e).catch(()=>{});
  if(!stream.readable.locked)await stream.readable.cancel(e).catch(()=>{});
  throw e;
 });
 const results=await Promise.allSettled([filling,stored]);if(results.some(r=>r.status==='rejected'))throw Error('assembly_failed');
}
async function complete(env,actor,id){
 const i=await owned(env,actor,id);if(!i)return no('not_found',404);
 if(i.status==='ready'){
  const attached=await env.DB.prepare('SELECT 1 FROM e2e_demo_media_attachments WHERE intent_id=?').bind(id).first();
  return attached||(i.draft_duration_seconds&&await openDraft(env,actor,i.application_id))?json(await status(env,i)):no('attachment_replaced',409);
 }
 const guard=await ensureEditable(env,actor,i);if(guard)return guard;
 if(!['pending','checking'].includes(i.status))return no('intent_not_pending',409);
 const chunks=(await env.DB.prepare('SELECT * FROM e2e_demo_media_chunks WHERE intent_id=? ORDER BY chunk_index').bind(id).all()).results||[];
 const count=Math.ceil(i.bytes/DEMO_CHUNK_BYTES);
 if(chunks.length!==count||chunks.some((c,n)=>c.chunk_index!==n||c.bytes!==Math.min(DEMO_CHUNK_BYTES,i.bytes-n*DEMO_CHUNK_BYTES)))return no('chunks_incomplete',409);
 const token=crypto.randomUUID(),now=Date.now();
 const lease=await env.DB.prepare("UPDATE e2e_demo_media_intents SET status='checking',lease_token=?,lease_until=? WHERE id=? AND (status='pending' OR (status='checking' AND lease_until<?))").bind(token,now+180000,id,now).run();
 if(lease.meta.changes!==1)return no('inspection_in_progress',409);
 try{
  await assembleLocalDemoMedia(env,i,chunks);
  const object=await env.DEMO_MEDIA.get(i.object_key);
  if(!object||object.size!==i.bytes)throw Error('object_mismatch');
  const checked=await env.DEMO_MEDIA_INSPECTOR.fetch(new Request('http://media-inspector.local/inspect',{method:'POST',headers:{'Content-Type':i.content_type,'X-Expected-Bytes':String(object.size)},body:object.body,duplex:'half'}));
  if(checked.status>=500||[408,429].includes(checked.status))throw Error('inspection_unavailable');
  const probe=checked.ok?await checked.json():{ok:false,bytes:object.size,contentType:i.content_type,scanPassed:false,playable:false};
  const app=await mediaTarget(env,actor,i.application_id);
  const withinCompressedPolicy=!app?.is_draft||!compressionEnabled(env)||(i.bytes<=compressedDraftLimit&&
   probe?.audioTracks===1&&Math.max(probe.width,probe.height)<=1280&&Math.min(probe.width,probe.height)<=720&&
   Number.isFinite(probe.frameRate)&&probe.frameRate>0&&probe.frameRate<=30.05);
  const verified=verifyDemoMediaIntent({enabled:true,actor,application:policyApplication(app),intent:{...i,status:'pending'},
   probe:probe?{...probe,scanPassed:probe.scanPassed===true&&withinCompressedPolicy,key:i.object_key}:null,now:Date.now()});
  if(!verified.ok){
   await env.DB.prepare("UPDATE e2e_demo_media_intents SET status='rejected' WHERE id=? AND lease_token=? AND status='checking'").bind(id,token).run();
   await audit(env,actor,i.application_id,id,'complete',verified.error);
   // A timed-out older request must not delete a successor's ready object.
   await discardLocalDemoMedia(env,id); // no-op for a successor ready lease
   return no(verified.error,verified.error==='media_not_verified'||verified.error==='object_mismatch'?422:409);
  }
  const time=Date.now();
  if(app.is_draft){
   const archive=Boolean(i.drive_file_id)||(compressionEnabled(env)&&testDriveEnabled(env));
   if(archive)await archiveTestDriveMedia(env,i,chunks,token,DEMO_CHUNK_BYTES,now+180000);
   const ready=await env.DB.prepare(`UPDATE e2e_demo_media_intents AS i SET status='ready',draft_duration_seconds=?,lease_token=NULL,lease_until=NULL
    WHERE i.id=? AND i.lease_token=? AND i.status='checking' AND i.expires_at>?
    AND EXISTS(SELECT 1 FROM e2e_demo_media_drafts d WHERE d.id=i.application_id AND d.account_id=i.account_id AND ${openDraftSQL})`)
    .bind(probe.durationSeconds,id,token,Date.now(),Date.now()).run();
   if(ready.meta.changes!==1){await discardLocalDemoMedia(env,id);return no('version_conflict',409);}
   await env.DEMO_MEDIA.delete(archive?[i.object_key,...chunks.map(c=>c.object_key)]:chunks.map(c=>c.object_key));
   await audit(env,actor,i.application_id,id,'draft_ready','success');
   return json(await status(env,{...i,status:'ready',draft_duration_seconds:probe.durationSeconds}));
  }
  const op=crypto.randomUUID();
  const decision=env.DB.prepare(`INSERT INTO e2e_demo_media_audit
   SELECT ?,?,?,?,'attach','success',? FROM e2e_applications p JOIN e2e_admin_registrations r ON r.id=p.id
   JOIN e2e_demo_2027_videos v ON v.application_id=p.id AND v.position=? AND v.updated_at=?
   JOIN e2e_demo_media_intents i ON i.id=? AND i.lease_token=? AND i.status='checking' AND i.expires_at>?
   WHERE p.id=? AND p.account_id=? AND p.updated_at=? AND ${editableSQL}`)
   .bind(op,actor.id,i.application_id,id,time,i.slot,i.song_version,id,token,time,i.application_id,actor.id,i.expected_version);
  const committed=`EXISTS(SELECT 1 FROM e2e_demo_media_audit WHERE id=?)`;
  const attach=env.DB.prepare(`INSERT INTO e2e_demo_media_attachments SELECT ?,?,?,?,?,? WHERE ${committed}
   ON CONFLICT(application_id,slot) DO UPDATE SET intent_id=excluded.intent_id,song_version=excluded.song_version,duration_seconds=excluded.duration_seconds,attached_at=excluded.attached_at`)
   .bind(i.application_id,i.slot,id,i.song_version,probe.durationSeconds,time,op);
  const ready=env.DB.prepare(`UPDATE e2e_demo_media_intents SET status='ready' WHERE id=? AND ${committed}`).bind(id,op);
  const change=env.DB.prepare(`UPDATE e2e_applications SET updated_at=MAX(updated_at+1,?) WHERE id=? AND ${committed}`).bind(Math.floor(time/1000),i.application_id,op);
  const result=await env.DB.batch([decision,attach,ready,change]);
  if(result[0].meta.changes!==1){await discardLocalDemoMedia(env,id);await audit(env,actor,i.application_id,id,'attach','version_conflict');return no('version_conflict',409)}
  await env.DEMO_MEDIA.delete(chunks.map(c=>c.object_key));
  await retireSuperseded(env,actor);
  return json(await status(env,{...i,status:'ready'}));
 }catch(error){
  if(env.DEMO_TEST_DRIVE_TRACE==='true'&&testDriveEnabled(env)){
   const code=/^[a-z_]+$/.test(error.message??'')?error.message:'unexpected_error';
   console.warn('Isolated Drive verification:',code);
  }
  // Keep receipts so a network/inspection outage can be retried; never publish unverified data.
  await env.DB.prepare("UPDATE e2e_demo_media_intents SET status='pending',lease_token=NULL,lease_until=NULL WHERE id=? AND lease_token=? AND status='checking'").bind(id,token).run();
  await discardLocalDemoMedia(env,id);
  await audit(env,actor,i.application_id,id,'complete','inspection_unavailable');
  return no('inspection_unavailable',503);
 }
}
async function cancel(env,actor,id){
 const i=await owned(env,actor,id);if(!i)return no('not_found',404);
 if(i.status==='checking'&&i.lease_until>Date.now())return no('inspection_in_progress',409);
 const changed=await env.DB.prepare(`UPDATE e2e_demo_media_intents AS i SET status='cancelled' WHERE id=?
  AND (status<>'checking' OR lease_until<=?) AND (status<>'ready' OR (draft_duration_seconds IS NOT NULL
  AND EXISTS(SELECT 1 FROM e2e_demo_media_drafts d WHERE d.id=i.application_id AND d.account_id=i.account_id AND ${openDraftSQL})))`)
  .bind(id,Date.now(),Date.now()).run();
 if(i.status==='ready'&&changed.meta.changes!==1)return no('attachment_locked',409);
 if(changed.meta.changes!==1)return no('intent_not_pending',409);
 await discardLocalDemoMedia(env,id);
 await audit(env,actor,i.application_id,id,'cancel','success');return json({ok:true,id,status:'cancelled'});
}
async function play(request,env,actor,id){
 if(!validId(id))return no('not_found',404);
 const i=await env.DB.prepare(`SELECT i.* FROM e2e_demo_media_intents i
 JOIN e2e_demo_media_attachments m ON m.intent_id=i.id JOIN e2e_demo_2027_videos v ON v.application_id=m.application_id AND v.position=m.slot AND v.updated_at=m.song_version
 WHERE i.id=? AND i.status='ready'`).bind(id).first();
 if(!i||!visible(actor,await application(env,i.application_id),env))return no('not_found',404);
 const h={...headers,'Content-Type':i.content_type,'Content-Disposition':'inline; filename="demo-'+i.slot+(i.content_type==='video/quicktime'?'.mov':'.mp4')+'"','Accept-Ranges':'bytes'};
 const range=request.headers.get('Range');let offset=0,length=i.bytes;
 if(range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!m||!m[1]&&!m[2])return new Response(null,{status:416,headers:{...h,'Content-Range':'bytes */'+i.bytes}});
  if(m[1]){offset=Number(m[1]);const end=m[2]?Math.min(Number(m[2]),i.bytes-1):i.bytes-1;length=end-offset+1}
  else{length=Math.min(Number(m[2]),i.bytes);offset=i.bytes-length}
  if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(length)||offset<0||offset>=i.bytes||length<=0)return new Response(null,{status:416,headers:{...h,'Content-Range':'bytes */'+i.bytes}});
  h['Content-Range']=`bytes ${offset}-${offset+length-1}/${i.bytes}`;
 }
 if(i.drive_file_id){
  const object=await readTestDriveAsset(env,i,range?`bytes=${offset}-${offset+length-1}`:null);
  return new Response(object.body,{status:object.status,headers:{...h,...object.headers}});
 }
 const object=await env.DEMO_MEDIA.get(i.object_key,{range:{offset,length}});if(!object)return no('media_unavailable',503);
 return new Response(object.body,{status:range?206:200,headers:{...h,'Content-Length':String(length)}});
}
export async function handleLocalDemoMedia(request,env,actor){
 const u=new URL(request.url);if(!u.pathname.startsWith(prefix))return null;
 if(!localDemoMediaEnabled(request,env))return no('demo_media_disabled',404);
 const route=u.pathname.slice(prefix.length),method=request.method;
 if(!['list','status','play','intents','chunk','complete','cancel','draft'].includes(route))return no('not_found',404);
 if(method!==(['list','status','play'].includes(route)?'GET':'POST'))return no('method_not_allowed',405);
 if(method==='POST'&&request.headers.get('Origin')!==u.origin)return no('origin_not_allowed',403);
 try{
  if(route==='list')return await list(env,actor,u.searchParams.get('application_id'));
  if(route==='play')return await play(request,env,actor,u.searchParams.get('id'));
  if(route==='status'){const i=await owned(env,actor,u.searchParams.get('id'));return i?json(await status(env,i)):no('not_found',404)}
  if(route==='chunk')return await uploadChunk(request,env,actor,u.searchParams.get('id'),/^\d+$/.test(u.searchParams.get('index')||'')?Number(u.searchParams.get('index')):NaN);
  const b=await bodyJSON(request);
  if(route==='draft')return await beginDraft(env,actor);
  if(route==='intents')return await createIntent(env,actor,b);
  if(route==='complete')return await complete(env,actor,b.id);
  return await cancel(env,actor,b.id);
 }catch(e){return no(e.message==='body_too_large'?'body_too_large':'media_service_unavailable',e.message==='body_too_large'?413:503)}
}
