// Isolated TEST service. Authentication and slot authorization MUST be server-derived.
// No live route; retain reservations until provider-confirmed cleanup. Never persist upload URLs.
import {STREAM_TEST_POLICY as P,planStreamUpload} from './stream-intake-policy-TEST.js';
const T='e2e_stream_intents_test', reject=error=>({ok:false,error});
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(s);
const validUid=s=>typeof s==='string'&&/^[a-f0-9]{32}$/i.test(s);
const changes=r=>r?.meta?.changes===1;
export function makeStreamIntentService({db,provider,enabled=false,authorizeSlot,clock=()=>Math.floor(Date.now()/1000),newId=()=>crypto.randomUUID()}={}){
 if(!db||!provider||typeof authorizeSlot!=='function')return null;
 async function allowed(actor,round,position){
  return enabled===true&&actor?.role==='member'&&validId(actor.id)&&['2027-01','2027-04'].includes(round)&&Number.isInteger(position)&&position>=1&&position<=5&&await authorizeSlot(actor,round,position)===true;
 }
 async function start(actor,{round,position,bytes,mime}={}){
  if(!await allowed(actor,round,position))return reject('not_available');
  const now=clock(),id=newId();
  if(!Number.isSafeInteger(now)||now<0||!validId(id))return reject('invalid_intent');
  const usage=await provider.storageUsage();
  if(!usage?.ok||!Number.isSafeInteger(usage.paidSeconds)||!Number.isSafeInteger(usage.occupiedSeconds)||usage.occupiedSeconds<0||usage.paidSeconds<90)return reject('usage_unavailable');
  // Conservatively count all local reservations on top of account storage until reconciled.
  const budget=Math.min(P.pilotBudgetSeconds,usage.paidSeconds-usage.occupiedSeconds);
  const plan=planStreamUpload({enabled:true,authorized:true,editable:true,slot:position,existingWorks:0,replacing:false,pendingForAccount:0,reservedOrStoredSeconds:0,budgetSeconds:budget,bytes,contentType:mime,nowSeconds:now});
  if(!plan.ok)return reject(plan.error);
  // One statement is the concurrency boundary, reinforced by unique partial indexes.
  const hasV2=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").bind('e2e_stream_sources_v2_test').first();
  const v2Capacity=hasV2?"+COALESCE((SELECT SUM(reserved_seconds) FROM e2e_stream_sources_v2_test WHERE state!='deleted'),0)":"";
  const v2Guard=hasV2?" AND NOT EXISTS(SELECT 1 FROM e2e_stream_sources_v2_test WHERE account_id=? AND ((round_code=? AND position=?) OR state NOT IN ('ready','deleted')) AND state!='deleted')":"";
  const reserve=await db.prepare(`INSERT OR IGNORE INTO ${T}
   (id,account_id,round_code,position,created_at,expires_at,state,reserved_seconds,bytes,mime)
   SELECT ?,?,?,?,?,?,'provisioning',90,?,?
   WHERE COALESCE((SELECT SUM(reserved_seconds) FROM ${T} WHERE state!='deleted'),0)${v2Capacity}+90<=?
   AND (SELECT COUNT(*) FROM ${T} WHERE account_id=? AND created_at>=?)<15${v2Guard}`)
   .bind(id,actor.id,round,position,now,now+P.expirySeconds,bytes,mime,budget,actor.id,now-86400,...(hasV2?[actor.id,round,position]:[])).run();
  if(!changes(reserve))return reject('reservation_unavailable');
  let result;try{result=await provider.provisionTus({plan,reservationConfirmed:true,nowSeconds:now});}catch{result=null;}
  if(!result?.ok||!validUid(result.uid)||typeof result.uploadURL!=='string'){
   await db.prepare(`UPDATE ${T} SET state='ambiguous' WHERE id=? AND state='provisioning'`).bind(id).run();
   return reject('provider_reconciliation_required');
  }
  const saved=await db.prepare(`UPDATE ${T} SET uid=?,state='issued' WHERE id=? AND state='provisioning'`).bind(result.uid,id).run();
  if(!changes(saved))return reject('provider_reconciliation_required');
  return {ok:true,id,uploadURL:result.uploadURL,expiresAt:plan.expiresAt};
 }
 async function check(actor,id){
  if(!enabled||actor?.role!=='member'||!validId(actor.id)||!validId(id))return reject('not_available');
  const row=await db.prepare(`SELECT * FROM ${T} WHERE id=? AND account_id=?`).bind(id,actor.id).first();
  if(!row||!await allowed(actor,row.round_code,row.position))return reject('not_found');
  if(row.state==='ready')return {ok:true,state:'ready',id,durationSeconds:row.duration_seconds};
  if(row.state!=='issued')return reject('provider_reconciliation_required');
  const now=clock();if(!Number.isSafeInteger(now)||now<0)return reject('invalid_time');
  const lease=await db.prepare(`UPDATE ${T} SET next_check_at=? WHERE id=? AND account_id=? AND state='issued' AND next_check_at<=?`).bind(now+7,id,actor.id,now).run();
  if(!changes(lease))return {ok:true,state:'processing',id};
  const v=await provider.videoStatus(row.uid);
  if(!v?.ok){
   if(['invalid_duration','privacy_not_verified','uid_mismatch'].includes(v?.reason)){
    await db.prepare(`UPDATE ${T} SET state='invalid' WHERE id=? AND state='issued' AND uid=?`).bind(id,row.uid).run();
    return reject('video_invalid');
   }
   return {ok:true,state:'processing',id};
  }
  if(v.uid!==row.uid||!Number.isFinite(v.durationSeconds)||v.durationSeconds<60||v.durationSeconds>90)return reject('video_invalid');
  if(!await allowed(actor,row.round_code,row.position))return reject('not_available');
  const saved=await db.prepare(`UPDATE ${T} SET duration_seconds=?,state='ready' WHERE id=? AND account_id=? AND state='issued' AND uid=?`).bind(v.durationSeconds,id,actor.id,row.uid).run();
  if(!changes(saved))return reject('check_again');
  return {ok:true,state:'ready',id,durationSeconds:v.durationSeconds};
 }
 return Object.freeze({start,check});
}
