// Scheduled maintenance for Cloudflare Stream V2 drafts and clipped raw sources.
// Never deletes a video linked to a submitted receipt, and never deletes a raw source
// until the clipped 60-90s derivative is independently verified ready on Cloudflare Stream.
import {makeStreamTestAdapter} from './stream-provider-TEST.js';
import {resolveStreamBudgetSeconds} from './stream-source-v2-TEST.js';
import {assessStreamCapacity} from './stream-capacity-alert-TEST.js';

const T='e2e_stream_sources_v2_test';
const R='e2e_stream_receipts_v2_test';
const uidOK=v=>typeof v==='string'&&/^[a-f0-9]{32}$/i.test(v);

export async function drainStreamV2Cleanup({db,provider,clock=()=>Math.floor(Date.now()/1000),budgetLimitSeconds=6000,batchSize=10,logger=console}={}){
 if(!db||!provider)return {ok:true,skipped:true};
 try{
  const schema=await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('e2e_stream_sources_v2_test','e2e_stream_receipts_v2_test')").first();
  if(Number(schema?.n)!==2)return {ok:true,skipped:true};
 }catch{return {ok:true,skipped:true}}

 const now=clock();
 const limit=Math.max(1,Math.min(25,Number(batchSize)||10));
 const stats={reclaimedRawSources:0,retriedDeletes:0,cleanedOrphans:0,alertLevel:null};

 // 1. Reclaim 5-minute raw source videos after their 60-90s clip is verified ready.
 const clipped=(await db.prepare(
  `SELECT id,source_uid,clip_uid FROM ${T} WHERE state='ready' AND clip_uid IS NOT NULL AND source_uid IS NOT NULL AND next_check_at!=-2 ORDER BY created_at ASC LIMIT ?`
 ).bind(limit).all()).results||[];
 for(const row of clipped){
  if(!uidOK(row.clip_uid)||!uidOK(row.source_uid)||row.clip_uid===row.source_uid)continue;
  const clipCheck=await provider.rawVideo(row.clip_uid);
  const v=clipCheck?.ok?clipCheck.result:null;
  if(!v||v.uid!==row.clip_uid||v.requireSignedURLs!==true||v.status?.state!=='ready'||v.readyToStream!==true)continue;
  const del=await provider.deleteVideo(row.source_uid);
  if(del?.ok){
   const marked=await db.prepare(`UPDATE ${T} SET next_check_at=-2 WHERE id=? AND state='ready' AND clip_uid=?`).bind(row.id,row.clip_uid).run();
   if(marked?.meta?.changes===1)stats.reclaimedRawSources++;
  }
 }

 // 2. Retry pending deletion tombstones (invalid / next_check_at=-1) with no submitted receipt.
 const pendingDeletes=(await db.prepare(
  `SELECT id,source_uid,clip_uid FROM ${T} WHERE state='invalid' AND next_check_at=-1 AND NOT EXISTS(SELECT 1 FROM ${R} WHERE source_id=${T}.id) ORDER BY created_at ASC LIMIT ?`
 ).bind(limit).all()).results||[];
 for(const row of pendingDeletes){
  let allDeleted=true;
  for(const uid of [row.clip_uid,row.source_uid].filter(uidOK)){
   const res=await provider.deleteVideo(uid);
   if(!res?.ok){allDeleted=false;break}
  }
  if(allDeleted){
   const done=await db.prepare(`UPDATE ${T} SET state='deleted',next_check_at=0 WHERE id=? AND state='invalid' AND next_check_at=-1 AND NOT EXISTS(SELECT 1 FROM ${R} WHERE source_id=?)`).bind(row.id,row.id).run();
   if(done?.meta?.changes===1)stats.retriedDeletes++;
  }
 }

 // 3. Clean expired unuploaded/abandoned drafts (>5 min past expiry) and stale invalid drafts (>1 hr old) with no receipt.
 const orphans=(await db.prepare(
  `SELECT id,state,source_uid,clip_uid FROM ${T}
   WHERE NOT EXISTS(SELECT 1 FROM ${R} WHERE source_id=${T}.id)
   AND ((state IN ('source_provisioning','source_issued') AND expires_at<=?)
        OR (state='invalid' AND next_check_at!=-1 AND created_at<=?))
   ORDER BY created_at ASC LIMIT ?`
 ).bind(now-300,now-3600,limit).all()).results||[];
 for(const row of orphans){
  let allDeleted=true;
  for(const uid of [row.clip_uid,row.source_uid].filter(uidOK)){
   const res=await provider.deleteVideo(uid);
   if(!res?.ok){allDeleted=false;break}
  }
  if(allDeleted){
   const done=await db.prepare(`UPDATE ${T} SET state='deleted',next_check_at=0 WHERE id=? AND state=? AND NOT EXISTS(SELECT 1 FROM ${R} WHERE source_id=?)`).bind(row.id,row.state,row.id).run();
   if(done?.meta?.changes===1)stats.cleanedOrphans++;
  }
 }

 // 4. Assess live Cloudflare Stream capacity and emit structured alert when >=80%.
 const usage=await provider.storageUsage();
 if(usage?.ok&&Number.isSafeInteger(usage.paidSeconds)&&usage.paidSeconds>0&&Number.isSafeInteger(usage.occupiedSeconds)&&usage.occupiedSeconds>=0){
  const appLimit=Math.min(usage.paidSeconds,Math.max(90,Number(budgetLimitSeconds)||6000));
  const assessment=assessStreamCapacity({
   paidSeconds:usage.paidSeconds,
   appLimitSeconds:appLimit,
   occupiedSeconds:usage.occupiedSeconds,
   remainingSlots:0,
   deliveredSeconds:0,
   deliveryBudgetSeconds:300000
  });
  if(assessment.ok){
   stats.alertLevel=assessment.level;
   if(assessment.notifyOwner){
    logger.warn(JSON.stringify({
     event:'stream_capacity_alert',
     level:assessment.level,
     applicationLevel:assessment.applicationLevel,
     actualPercent:Math.round(assessment.actualPercent*10)/10,
     occupiedMinutes:Math.round(usage.occupiedSeconds/60*10)/10,
     paidMinutes:Math.round(usage.paidSeconds/60),
     appLimitMinutes:Math.round(appLimit/60),
     pauseNewUploads:assessment.pauseNewUploads
    }));
   }
  }
 }
 return {ok:true,...stats};
}

export async function runStreamV2Cron(env){
 if(env?.STAGING_STREAM_INTAKE_TEST_ENABLED!=='true'||env?.STAGING_STREAM_V2_TEST_ENABLED!=='true'||!env?.E2E_DB)return {ok:true,skipped:true};
 const provider=makeStreamTestAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN});
 if(!provider)return {ok:true,skipped:true};
 return drainStreamV2Cleanup({
  db:env.E2E_DB,
  provider,
  budgetLimitSeconds:resolveStreamBudgetSeconds(env)
 });
}
