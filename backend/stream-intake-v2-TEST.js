// Invited TEST V2: original upload and one continuous confirmed clip. Never
// release an ambiguous reservation or attach an unverified provider UID.
import {SOURCE_POLICY as P,sourceDecision,sourceFileHint} from './stream-source-v2-TEST.js';
import {makeV2Ledger} from './stream-ledger-v2-TEST.js';
const T='e2e_stream_sources_v2_test';
const fail=error=>({ok:false,error});
const idOK=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(v);
const uidOK=v=>typeof v==='string'&&/^[a-f0-9]{32}$/i.test(v);
const changed=r=>r?.meta?.changes===1;
export function makeV2Intake({db,provider,clipper,authorizeSlot,clock,supplementId=null,supplementSchema=false,newId=()=>crypto.randomUUID(),budgetLimitSeconds=P.pilotBudgetSeconds}){
 const ledger=makeV2Ledger(db);
 async function row(actor,id){if(actor?.role!=='member'||!idOK(actor.id)||!idOK(id))return null;const r=await db.prepare('SELECT * FROM '+T+' WHERE id=? AND account_id=?').bind(id,actor.id).first();return r&&(r.supplement_application_id??null)===supplementId&&await authorizeSlot(actor,r.round_code,r.position)?r:null}
 async function start(actor,b){
  if(b.round_code!=='2027-01'||!await authorizeSlot(actor,b.round_code,b.position))return fail('not_available');
  const file=sourceFileHint({name:'original.'+String(b.extension||''),bytes:b.bytes});if(!file.ok)return file;
  const usage=await provider.storageUsage();if(!usage?.ok||!Number.isSafeInteger(usage.paidSeconds)||!Number.isSafeInteger(usage.occupiedSeconds)||usage.occupiedSeconds<0){const reason=String(usage?.reason||'');console.warn(JSON.stringify({event:'stream_v2_start_rejected',stage:'capacity_read',reason:/^provider_(?:http_[1-5][0-9]{2}|invalid_usage|invalid_response|unavailable)$/.test(reason)?reason:'invalid_usage'}));return fail('usage_unavailable');}
  const now=clock(),id=newId();
  const reserve=await ledger.reserve({actor,id,requestKey:b.request_key,position:b.position,name:'original.'+file.extension,bytes:file.bytes,now,availableSeconds:usage.paidSeconds-usage.occupiedSeconds,authorized:true,budgetLimitSeconds,supplementId});if(!reserve.ok)return reserve;
  const expiresAt=new Date((now+7200)*1000).toISOString();let r;
  try{r=await provider.provisionTus({plan:{ok:true,uploadLength:file.bytes,reservationSeconds:390,expiresAt,displayName:'GHV-TEST-Demo'+b.position+'-'+id},reservationConfirmed:true,nowSeconds:now,originalV2:true})}catch{}
  if(!r?.ok||!uidOK(r.uid)||typeof r.uploadURL!=='string'){await db.prepare("UPDATE "+T+" SET state='source_ambiguous' WHERE id=? AND state='source_provisioning'").bind(id).run();return fail('provider_reconciliation_required')}
  if(!(await ledger.attachSource({accountId:actor.id,id,uid:r.uid})).ok)return fail('provider_reconciliation_required');
  return {ok:true,id,uploadURL:r.uploadURL,expiresAt};
 }
 async function check(actor,id){
  const r=await row(actor,id);if(!r)return fail('not_found');
  if(r.state==='ready')return {ok:true,id,state:'ready',durationSeconds:r.final_seconds};
  if(r.state==='source_ready')return {ok:true,id,state:'ready',durationSeconds:r.source_seconds,flexibleDuration:true};
  if(r.state==='deleted')return {ok:true,id,state:'deleted'};
  if(r.state==='invalid'&&r.next_check_at===-1)return fail('delete_pending');
  if(r.state==='invalid'){
   // Recover a specific explanation for previously invalidated originals, without reopening them.
   if(r.source_uid&&!r.clip_uid){const v=await provider.rawVideo(r.source_uid);if(v?.ok){const d=sourceDecision({expectedUid:r.source_uid,video:v.result});if(!d.ok&&['too_short','source_duration_limit','source_privacy_or_uid'].includes(d.error))return fail(d.error)}}
   return fail('video_invalid');
  }
  if(!['source_issued','clip_issued'].includes(r.state))return fail('provider_reconciliation_required');
  const now=clock();const lease=await db.prepare("UPDATE "+T+" SET next_check_at=? WHERE id=? AND account_id=? AND state=? AND next_check_at<=?").bind(now+7,id,actor.id,r.state,now).run();
  if(!changed(lease))return {ok:true,id,state:'processing'};
  if(r.state==='source_issued'){
   const result=await provider.rawVideo(r.source_uid);if(!result?.ok)return {ok:true,id,state:'processing'};
   const video=result.result;
   if(video?.status?.state==='error'){await db.prepare("UPDATE "+T+" SET state='invalid' WHERE id=? AND state='source_issued'").bind(id).run();return fail('video_invalid')}
   const v=sourceDecision({expectedUid:r.source_uid,video});
   if(!v.ok){if(v.error==='source_not_ready')return {ok:true,id,state:'processing'};await db.prepare("UPDATE "+T+" SET state='invalid',source_seconds=? WHERE id=? AND account_id=? AND state='source_issued'").bind(video?.uid===r.source_uid&&video.requireSignedURLs===true&&video.status?.state==='ready'&&Number.isFinite(video.duration)&&video.duration>=0?video.duration:null,id,actor.id).run();return fail(v.error)}
   const withinIdeal=v.duration>=60&&v.duration<=90;
   const state=withinIdeal?'ready':'source_ready';
   const saved=await db.prepare("UPDATE "+T+" SET state=?,source_seconds=?,final_seconds=? WHERE id=? AND account_id=? AND state='source_issued'").bind(state,v.duration,v.duration,id,actor.id).run();
   if(!changed(saved))return {ok:true,id,state:'processing'};
   return {ok:true,id,state:'ready',durationSeconds:v.duration,...(withinIdeal?{}:{flexibleDuration:true})};
  }
  const v=await provider.rawVideo(r.clip_uid);if(!v?.ok)return {ok:true,id,state:'processing'};
  const video=v.result;
  if(video?.status?.state==='error'){await db.prepare("UPDATE "+T+" SET state='invalid' WHERE id=? AND state='clip_issued'").bind(id).run();return fail('video_invalid')}
  if(video?.uid!==r.clip_uid||video.requireSignedURLs!==true)return fail('video_invalid');
  if(video.status?.state!=='ready'||video.readyToStream!==true)return {ok:true,id,state:'processing'};
  if(!Number.isFinite(video.duration)||video.duration<60||video.duration>90||Math.abs(video.duration-(r.clip_end-r.clip_start))>1||video.clippedFrom!==r.source_uid)return fail('video_invalid');
  const saved=await db.prepare("UPDATE "+T+" SET state='ready',final_seconds=? WHERE id=? AND account_id=? AND state='clip_issued'").bind(video.duration,id,actor.id).run();
  return changed(saved)?{ok:true,id,state:'ready',durationSeconds:video.duration}:{ok:true,id,state:'processing'};
 }
 async function trim(actor,b){
  const r=await row(actor,b.id);if(!r||r.state!=='source_ready')return fail('not_available');
  const claim=await ledger.claimClip({accountId:actor.id,id:r.id,start:b.start,end:b.end,confirmed:b.confirmed});if(!claim.ok)return claim;
  let v;try{v=await clipper.create({expectedUid:r.source_uid,start:b.start,end:b.end,confirmed:true,reservationConfirmed:true})}catch{}
  if(!v?.ok||!uidOK(v.uid)){await db.prepare("UPDATE "+T+" SET state='clip_ambiguous' WHERE id=? AND state='clip_provisioning'").bind(r.id).run();return fail('provider_reconciliation_required')}
  const saved=await db.prepare("UPDATE "+T+" SET state='clip_issued',clip_uid=?,next_check_at=0 WHERE id=? AND account_id=? AND state='clip_provisioning'").bind(v.uid,r.id,actor.id).run();
  return changed(saved)?{ok:true,id:r.id,state:'processing'}:fail('provider_reconciliation_required');
 }
 async function preview(actor,id){
  const r=await row(actor,id);if(!r||!['ready','source_ready'].includes(r.state))return fail('not_found');
  const original=r.state==='source_ready',uid=original?r.source_uid:(r.clip_uid||r.source_uid);
  if(!uidOK(uid))return fail('video_invalid');
  const signed=await provider.signedPlayback(uid,clock(),{originalPreview:original,allowFlexibleDuration:true});
  if(!signed?.ok)return fail('preview_unavailable');
  return {ok:true,token:signed.token,kind:'final',durationSeconds:r.final_seconds??r.source_seconds};
 }
 // A durable invalid/-1 tombstone blocks receipts and new reservations while
 // provider deletion is incomplete. No schema migration or release on ambiguity.
 async function remove(actor,id){
  const r=await row(actor,id);if(!r)return fail('not_found');
  if(r.state==='deleted')return {ok:true,id,state:'deleted'};
  if(!['source_issued','source_ready','clip_issued','ready','invalid'].includes(r.state)||!uidOK(r.source_uid)||(r.clip_uid&&!uidOK(r.clip_uid)))return fail('delete_reconciliation_required');
  const claim=await db.prepare("UPDATE "+T+" SET state='invalid',next_check_at=-1 WHERE id=? AND account_id=? AND state=? AND NOT EXISTS(SELECT 1 FROM e2e_stream_receipts_v2_test WHERE source_id=?)").bind(id,actor.id,r.state,id).run();
  if(!changed(claim))return fail('delete_pending');
  const targets=r.next_check_at===-2?[r.clip_uid].filter(Boolean):[r.clip_uid,r.source_uid].filter(Boolean);
  for(const uid of targets){
   const result=await provider.deleteVideo(uid);if(!result?.ok)return fail('delete_pending');
  }
  const done=await db.prepare("UPDATE "+T+" SET state='deleted',next_check_at=0 WHERE id=? AND account_id=? AND state='invalid' AND next_check_at=-1 AND NOT EXISTS(SELECT 1 FROM e2e_stream_receipts_v2_test WHERE source_id=?)").bind(id,actor.id,id).run();
  if(!changed(done)){const latest=await row(actor,id);if(latest?.state!=='deleted')return fail('delete_pending')}
  return {ok:true,id,state:'deleted'};
 }
 async function list(actor,round){
  if(actor?.role!=='member'||!idOK(actor.id)||round!=='2027-01')return fail('not_available');
  const rows=await db.prepare("SELECT id,position,state,next_check_at FROM "+T+" WHERE account_id=? AND round_code=? AND state!='deleted' "+(supplementSchema?"AND supplement_application_id IS ? ":"")+"AND NOT EXISTS(SELECT 1 FROM e2e_stream_receipts_v2_test r WHERE r.source_id="+T+".id) ORDER BY position").bind(actor.id,round,...(supplementSchema?[supplementId]:[])).all();
  const items=[];for(const r of rows.results||[]){if(await authorizeSlot(actor,round,r.position))items.push({id:r.id,position:r.position,state:r.next_check_at===-1?'delete_pending':r.state})}
  return {ok:true,items};
 }
 return {start,check,trim,preview,remove,list};
}
