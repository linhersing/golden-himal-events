// Isolated V2 ledger only. No provider calls or active route changes.
// The authenticated caller must verify slot eligibility and provider capacity.
// Existing V1 starts must count V2 reservations before V2 can be enabled.
import {SOURCE_POLICY,sourceFileHint,planSourceReservation} from './stream-source-v2-TEST.js';
const T='e2e_stream_sources_v2_test';
const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(v);
const validUid=v=>typeof v==='string'&&/^[a-f0-9]{32}$/i.test(v);
const fail=error=>({ok:false,error});
const changed=r=>r?.meta?.changes===1;
export function makeV2Ledger(db){
 if(!db)return null;
 async function reserve({actor,id,requestKey,position,name,bytes,now,availableSeconds,authorized,supplementId=null,budgetLimitSeconds=SOURCE_POLICY.pilotBudgetSeconds}={}){
  if(authorized!==true||actor?.role!=='member'||!validId(actor.id)||!validId(id)||!validId(requestKey)||!Number.isInteger(position)||position<1||position>5||!Number.isSafeInteger(now)||now<0||now>253402299799-7200)return fail('not_available');
  const file=sourceFileHint({name,bytes});if(!file.ok)return file;
  const plan=planSourceReservation({availableSeconds,localReservedSeconds:0,budgetLimitSeconds});if(!plan.ok)return plan;
  const cap=Number.isSafeInteger(budgetLimitSeconds)&&budgetLimitSeconds>=390?budgetLimitSeconds:SOURCE_POLICY.pilotBudgetSeconds;
  const budget=Math.min(availableSeconds,cap);
  try{
   await db.prepare(`UPDATE ${T} SET state='deleted',reserved_seconds=0 WHERE account_id=? AND state IN ('source_provisioning','source_issued') AND (expires_at<=? OR created_at<=?)`).bind(actor.id,now,now-600).run();
  }catch{}
  const runReserve=()=>db.prepare(`INSERT OR IGNORE INTO ${T}(id,account_id,round_code,position,request_key,created_at,expires_at,original_bytes,format_hint,reserved_seconds,state${supplementId?',supplement_application_id':''})
   SELECT ?,?,'2027-01',?,?,?,?,?, ?,390,'source_provisioning'${supplementId?',?':''}
   WHERE COALESCE((SELECT SUM(CASE WHEN state IN ('ready','source_ready') AND COALESCE(final_seconds,source_seconds) IS NOT NULL AND (clip_uid IS NULL OR next_check_at=-2) THEN CAST(COALESCE(final_seconds,source_seconds)+0.999999 AS INTEGER) ELSE reserved_seconds END) FROM ${T} WHERE state!='deleted'),0)+COALESCE((SELECT SUM(reserved_seconds) FROM e2e_stream_intents_test WHERE state!='deleted'),0)+390<=?
   ${supplementId?'':"AND NOT EXISTS(SELECT 1 FROM e2e_stream_intents_test WHERE account_id=? AND round_code='2027-01' AND position=? AND state!='deleted')"}
   AND NOT EXISTS(SELECT 1 FROM e2e_stream_intents_test WHERE account_id=? AND state NOT IN ('ready','deleted'))
   AND (SELECT COUNT(*) FROM ${T} WHERE account_id=? AND created_at>=?)+(SELECT COUNT(*) FROM e2e_stream_intents_test WHERE account_id=? AND created_at>=?)<15`)
   .bind(id,actor.id,position,requestKey,now,now+7200,bytes,file.extension,...(supplementId?[supplementId]:[]),budget,...(supplementId?[]:[actor.id,position]),actor.id,actor.id,now-86400,actor.id,now-86400).run();
  let r=await runReserve();
  if(!changed(r)){
   try{
    const idx=await db.prepare("SELECT sql FROM sqlite_master WHERE type='index' AND name='e2e_stream_v2_pending_test'").bind().first();
    if(idx?.sql&&!String(idx.sql).includes('source_ready')){
     await db.prepare('DROP INDEX IF EXISTS e2e_stream_v2_pending_test').bind().run();
     await db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS e2e_stream_v2_pending_test ON ${T}(account_id) WHERE state NOT IN ('ready','source_ready','deleted')`).bind().run();
     r=await runReserve();
    }
   }catch{}
  }
  return changed(r)?{ok:true,id,reservedSeconds:390}:fail('reservation_unavailable');
 }
 async function attachSource({accountId,id,uid}={}){
  if(!validId(accountId)||!validId(id)||!validUid(uid))return fail('invalid_source');
  const r=await db.prepare(`UPDATE ${T} SET source_uid=?,state='source_issued' WHERE id=? AND account_id=? AND state='source_provisioning'`).bind(uid,id,accountId).run();
  return changed(r)?{ok:true}:fail('source_state');
 }
 async function claimClip({accountId,id,start,end,confirmed}={}){
  if(!validId(accountId)||!validId(id)||confirmed!==true||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end-start<60||end-start>90)return fail('clip_range');
  const r=await db.prepare(`UPDATE ${T} SET clip_start=?,clip_end=?,state='clip_provisioning' WHERE id=? AND account_id=? AND state='source_ready' AND source_seconds>90 AND source_seconds<=300 AND source_seconds>=? AND clip_uid IS NULL`).bind(start,end,id,accountId,end).run();
  return changed(r)?{ok:true}:fail('clip_state');
 }
 return Object.freeze({reserve,attachSource,claimClip});
}
