import {museAuditionReady} from './muse-audition.js';
import {legacyAffiliationExpression} from './frontline-2027.js';
import {handleRegistrationBulk} from './staging-registration-bulk.js';
import {originalOwner,organizerRecycled,moveStreamOwners} from './registration-reentry.js';
import {makeStreamTestAdapter} from './stream-provider-TEST.js';

const searchPath='/api/e2e/organizer-registrations';
const actionPath='/api/e2e/organizer-registration-action';
const auditPath='/api/e2e/organizer-registration-audit';
const bulkPath='/api/e2e/organizer-registration-bulk';
const purgePath='/api/e2e/organizer-registration-purge';
const routes=new Map([[searchPath,'search'],[actionPath,'edit'],[auditPath,'audit_read'],[bulkPath,'search'],[purgePath,'delete']]);
const transitions={disable:'disabled',delete:'deleted',restore:'active',edit:'active'};
const results={conflict:409,missing:404,protected:409,invalid:422,failed:503};
const validId=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const publicAuditDiff=diff=>{if(diff&&typeof diff==='object'){delete diff.registration_identity;delete diff.original_account_id}return diff};
const safeValue=value=>typeof value==='string'&&value.trim().length>0&&value.length<=120&&!/[\x00-\x1f\x7f]/.test(value);
const writeEvent=(db,actor,entry)=>db.prepare(
 'INSERT INTO e2e_staff_audit(id,actor_id,actor_role,target_id,action,result,occurred_at,diff) VALUES(?,?,?,?,?,?,?,?)'
).bind(entry.id,actor.id,actor.role,entry.target,entry.action,entry.result,entry.time,entry.detail?JSON.stringify(entry.detail):null).run();

export async function adminManagementReady(env){
 if(env.STAGING_ADMIN_MANAGEMENT_ENABLED!=='true'||env.STAGING_STAFF_TURNSTILE_REQUIRED!=='true')return false;
 try{
  await env.DB.prepare('SELECT id,state,protected FROM e2e_admin_registrations LIMIT 0').all();
  await env.DB.prepare('SELECT id,actor_id,occurred_at FROM e2e_staff_audit LIMIT 0').all();
  return true;
 }catch{return false;}
}


const contactFields=new Map([
 ['identity',['full_name']],
 ['contact',['contact_phone','contact_email','contact_handle']],
 ['address',['city','street_address']],
 ['background',['educational_background','short_description','musical_training']],
]);

export async function handleOrganizerContact(request,env,actor,{json,deny,NOW,uuid}){
 const params=new URL(request.url).searchParams;
 const section=params.get('section');
 const db=env.DB;
 if(actor.role!=='organizer'){
  const fields=contactFields.get(section);
  if(fields&&await adminManagementReady(env)){
   try{await writeEvent(db,actor,{
    id:uuid(),target:null,time:NOW(),action:'audit_read',result:'denied',
    detail:{access:'organizer_contact',section},
   })}catch{} // Access is denied even if an audit of the attempt cannot be recorded.
  }
  return deny('organizer_only',403);
 }
 const id=params.get('id');
 if(!validId(id))return deny('invalid_application_id',422);
 // A legacy unscoped request must never export the entire private record.
 // Require the caller to choose one explicit, audited section.
 const fields=contactFields.get(section);
 if(!fields)return deny('invalid_contact_section',422);
 if(!await museAuditionReady(env))return deny('contact_storage_unavailable',503);
 if(!await adminManagementReady(env)||typeof db.batch!=='function')return deny('contact_audit_unavailable',503);
 try{
  const detail=JSON.stringify({access:'organizer_contact',section});
  const event=db.prepare(`INSERT INTO e2e_staff_audit(id,actor_id,actor_role,target_id,action,result,occurred_at,diff)
   VALUES(?,?,?,?,'audit_read',CASE WHEN EXISTS(SELECT 1 FROM e2e_muse_audition_details WHERE application_id=?)
    THEN 'success' ELSE 'missing' END,?,?)`).bind(uuid(),actor.id,actor.role,id,id,NOW(),detail);
  const read=db.prepare(`SELECT ${fields.join(',')} FROM e2e_muse_audition_details WHERE application_id=?`).bind(id);
  const [recorded,selected]=await db.batch([event,read]);
  if(recorded.meta?.changes!==1||!Array.isArray(selected.results))return deny('contact_audit_unavailable',503);
  const contact=selected.results[0];
  return contact?json({ok:true,contact,section,testOnly:true}):deny('contact_not_found',404);
 }catch{return deny('contact_audit_unavailable',503);}
}

async function changeRegistration(db,actor,body,event){
 const {id:target,action,version,updated_at:updatedAt}=body;
 const name=action==='edit'?body.stage_name.trim():null;
 const affiliation=action==='edit'?body.affiliation?.trim()??null:null;
 const usesLegacy=action==='edit'?await legacyAffiliationExpression(db,'a'):'1';
 const next=transitions[action];
 const hasContact=!!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_muse_audition_details'").first();
 // Restoring an archived application returns it to its original account.
 // The unique key and the contact-email guard are evaluated in the same batch.
 const restoreConflict=`EXISTS(SELECT 1 FROM e2e_applications p JOIN e2e_applications old ON old.id=a.id
  WHERE p.id<>old.id AND ((p.account_id=${originalOwner('old')} AND p.round_code=old.round_code) OR (p.account_id=${originalOwner('old')} AND NOT (${organizerRecycled('p')}))
  OR (NOT (${organizerRecycled('p')}) AND EXISTS(SELECT 1 FROM e2e_staff_audit x,json_each(x.diff,'$.registration_identity') j JOIN e2e_staff_audit y ON y.target_id=old.id JOIN json_each(y.diff,'$.registration_identity') k ON k.value=j.value WHERE x.target_id=p.id AND x.result='success' AND y.result='success'))
  ${hasContact?`OR (NOT (${organizerRecycled('p')}) AND EXISTS(SELECT 1 FROM e2e_muse_audition_details x JOIN e2e_muse_audition_details y ON lower(trim(x.contact_email))=lower(trim(y.contact_email)) WHERE x.application_id=p.id AND y.application_id=old.id AND trim(y.contact_email)<>''))`:''}))`;
 // Organizer-only override: scored/advanced or member-withdrawn entries may still be moved to or
 // restored from the recycle bin. This is a soft delete; scores and audit history are kept.
 const force=body.force===true&&actor.role==='organizer'&&(action==='delete'||action==='restore')?1:0;
 // All checks, the masked audit, the update and the readback share a D1 transaction.
 const decision=db.prepare(`INSERT INTO e2e_staff_audit
 (id,actor_id,actor_role,target_id,action,occurred_at,result,diff)
 WITH requested(action,version,updated_at,name,affiliation,force) AS (VALUES(?,?,?,?,?,?)),
 classified AS (
  SELECT a.*,r.action,r.name,r.affiliation AS new_affiliation,
   CASE WHEN a.id IS NULL THEN 'missing'
    WHEN r.force=0 AND (a.protected=1 OR EXISTS(SELECT 1 FROM e2e_staff_audit e WHERE e.target_id=a.id AND e.actor_role='member' AND e.result='success' AND json_extract(e.diff,'$.member_withdrawal')=1)) THEN 'protected'
    WHEN a.version<>r.version OR a.updated_at<>r.updated_at THEN 'conflict'
    WHEN r.action IN ('edit','disable') AND a.state<>'active' THEN 'conflict'
    WHEN r.action='delete' AND a.state='deleted' THEN 'conflict'
    WHEN r.action='restore' AND (a.state='active' OR ${restoreConflict}) THEN 'conflict'
    WHEN r.action='edit' AND ((${usesLegacy})<>(r.affiliation IS NOT NULL)) THEN 'invalid'
    WHEN r.action='edit' AND a.stage_name=r.name AND a.affiliation=COALESCE(r.affiliation,a.affiliation) THEN 'conflict'
    ELSE 'success' END AS result
  FROM requested r LEFT JOIN e2e_admin_registrations a ON a.id=?
 )
 SELECT ?,?,?,?,?,?,result,CASE
  WHEN result<>'success' THEN NULL
  WHEN action='edit' THEN json_patch(
   CASE WHEN stage_name<>name THEN json_object('stage_name',json_array('[redacted]','[redacted]')) ELSE '{}' END,
   CASE WHEN affiliation<>new_affiliation THEN json_object('affiliation',json_array('[redacted]','[redacted]')) ELSE '{}' END
  )
  ELSE json_object('state',json_array(state,?),'status',json_array(status,CASE WHEN action='restore'
   THEN (SELECT previous_status FROM e2e_registration_controls WHERE application_id=classified.id) ELSE 'withdrawn' END))
 END FROM classified`)
 .bind(action,version,updatedAt,name,affiliation,force,target,event.id,actor.id,actor.role,target,action,event.time,next);
 const store=db.prepare(`INSERT INTO e2e_registration_controls(application_id,state,previous_status,version,last_event_id)
  SELECT a.id,?,a.status,a.version+1,? FROM e2e_admin_registrations a
  JOIN e2e_staff_audit e ON e.id=? AND e.target_id=a.id AND e.result='success'
  ON CONFLICT(application_id) DO UPDATE SET state=excluded.state,version=excluded.version,
   previous_status=CASE WHEN e2e_registration_controls.state='active' THEN excluded.previous_status ELSE e2e_registration_controls.previous_status END,
   last_event_id=excluded.last_event_id`).bind(next,event.id,event.id);
 const apply=db.prepare(`UPDATE e2e_applications SET account_id=CASE WHEN ?='restore' THEN ${originalOwner('e2e_applications')} ELSE account_id END,stage_name=COALESCE(?,stage_name),affiliation=COALESCE(?,affiliation),
  status=CASE WHEN ?='edit' THEN status WHEN ?='restore' THEN
   (SELECT previous_status FROM e2e_registration_controls WHERE application_id=e2e_applications.id)
   ELSE 'withdrawn' END,
  updated_at=MAX(updated_at+1,?) WHERE id=? AND EXISTS(SELECT 1 FROM e2e_registration_controls c
   WHERE c.application_id=e2e_applications.id AND c.last_event_id=?)`).bind(action,name,affiliation,action,action,event.time,target,event.id);
 const verify=db.prepare(`SELECT e.result,a.id,a.state,a.version,a.updated_at,a.stage_name,a.affiliation,a.status
  FROM e2e_staff_audit e LEFT JOIN e2e_admin_registrations a ON a.id=e.target_id WHERE e.id=?`).bind(event.id);
 const media=action==='restore'?await moveStreamOwners(db,event.id,true):[];
 const [, , updated, ...tail]=await db.batch([decision,store,apply,...media,verify]);
 const checked=tail.at(-1);
 const row=checked.results?.[0];
 if(!row||row.result==='success'&&updated.meta?.changes!==1)throw Error('staff_admin_readback_failed');
 return row;
}

export async function handleAdminRegistration(request,env,actor,{json,deny,NOW,uuid,bodyJSON}){
 const url=new URL(request.url),path=url.pathname;
 if(!routes.has(path))return null;
 const mutating=path===actionPath||path===bulkPath||path===purgePath;
 if(request.method!==(mutating?'POST':'GET'))return deny('method_not_allowed',405);
 const enabled=await adminManagementReady(env);
 if(!enabled)return deny('admin_registration_unavailable',503);
 const db=env.DB, event={id:uuid(),time:NOW(),target:null,action:routes.get(path)};
 if(actor.role!=='organizer'){
  // Keep the published target and payload opaque to actors without permission.
  await writeEvent(db,actor,{...event,result:'denied'});
  return deny('organizer_only',403);
 }
 if(path===purgePath){
  const body=await bodyJSON(request);
  const purgeAll=body?.all===true;
  const rawIds=Array.isArray(body?.ids)?body.ids:[];
  const selectedIds=!purgeAll?[...new Set(rawIds.filter(validId))].slice(0,50):[];
  const singleId=!purgeAll&&!selectedIds.length&&validId(body?.id)?body.id:null;
  const requestedIds=selectedIds.length?selectedIds:(singleId?[singleId]:[]);
  if(!purgeAll&&!requestedIds.length)return deny('invalid_purge_request',422);
  const chunk=(arr,size=25)=>{const out=[];for(let i=0;i<arr.length;i+=size)out.push(arr.slice(i,i+size));return out;};
  const ph=n=>Array(n).fill('?').join(',');
  let targets=[];
  if(purgeAll){
   targets=(await db.prepare("SELECT p.id,p.account_id FROM e2e_applications p JOIN e2e_registration_controls c ON c.application_id=p.id WHERE c.state='deleted' LIMIT 50").all()).results||[];
  }else{
   for(const ids of chunk(requestedIds)){
    const rows=(await db.prepare(`SELECT p.id,p.account_id FROM e2e_applications p JOIN e2e_registration_controls c ON c.application_id=p.id WHERE p.id IN (${ph(ids.length)}) AND c.state='deleted'`).bind(...ids).all()).results||[];
    targets.push(...rows);
   }
  }
  if(!targets.length)return json({ok:true,testOnly:true,purged:0});
  const targetIds=targets.map(t=>t.id);
  const tables=new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()).results.map(x=>x.name));
  const adapter=makeStreamTestAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN});
  const streamUids=new Set();
  const accountIds=new Set();
  for(const t of targets){if(t.account_id)accountIds.add(t.account_id);}
  for(const ids of chunk(targetIds)){
   try{
    const origRows=(await db.prepare(`SELECT DISTINCT json_extract(diff,'$.original_account_id') AS oid FROM e2e_staff_audit WHERE target_id IN (${ph(ids.length)}) AND json_extract(diff,'$.original_account_id') IS NOT NULL`).bind(...ids).all()).results||[];
    for(const r of origRows){if(r.oid)accountIds.add(r.oid);}
   }catch{}
  }
  const accList=[...accountIds];
  for(const accs of chunk(accList)){
   if(tables.has('e2e_stream_sources_v2_test')){
    try{
     const srows=(await db.prepare(`SELECT source_uid,clip_uid FROM e2e_stream_sources_v2_test WHERE account_id IN (${ph(accs.length)})`).bind(...accs).all()).results||[];
     for(const r of srows){if(r.source_uid)streamUids.add(r.source_uid);if(r.clip_uid)streamUids.add(r.clip_uid);}
    }catch{}
   }
   if(tables.has('e2e_stream_intents_test')){
    try{
     const irows=(await db.prepare(`SELECT provider_uid FROM e2e_stream_intents_test WHERE account_id IN (${ph(accs.length)})`).bind(...accs).all()).results||[];
     for(const r of irows){if(r.provider_uid)streamUids.add(r.provider_uid);}
    }catch{}
   }
  }
  if(adapter&&streamUids.size){
   await Promise.allSettled([...streamUids].slice(0,20).map(uid=>adapter.deleteVideo(uid)));
  }
  const appChildTables=['e2e_registration_controls','e2e_demo_2027_scores','e2e_demo_2027_videos','e2e_judge_scores','e2e_live_scores','e2e_promotion_events','e2e_final_votes','e2e_votes','e2e_member_corrections','e2e_muse_audition_details','e2e_entrant_profiles','e2e_entrant_locations','e2e_application_locations','e2e_frontline_2027_registration','e2e_frontline_age_registration','e2e_test_application_approvals','e2e_test_video_supplements','e2e_member_review_mail','e2e_test_review_mail','e2e_test_rejection_mail','e2e_stream_receipts_v2_test','e2e_stream_receipts_test','e2e_scores','e2e_video_scores'].filter(tbl=>tables.has(tbl));
  const preserveTriggerSql="CREATE TRIGGER IF NOT EXISTS e2e_managed_registration_preserve_delete BEFORE DELETE ON e2e_applications WHEN EXISTS(SELECT 1 FROM e2e_admin_registrations a WHERE a.id=OLD.id AND (a.state<>'active' OR a.protected=1)) BEGIN SELECT RAISE(ABORT,'managed_registration_preserved'); END";
  let purgedCount=0;
  for(const ids of chunk(targetIds)){
   const stmts=[];
   for(const tbl of appChildTables)stmts.push(db.prepare(`DELETE FROM ${tbl} WHERE application_id IN (${ph(ids.length)})`).bind(...ids));
   if(tables.has('e2e_january_demo_test_rosters')){
    try{
     const idSet=new Set(ids);
     const liveAppIds=new Set(((await db.prepare('SELECT id FROM e2e_applications').all()).results||[]).map(x=>String(x.id)));
     const rRows=(await db.prepare('SELECT region,roster FROM e2e_january_demo_test_rosters').all()).results||[];
     for(const r of rRows){
      const parsed=JSON.parse(r.roster||'[]');
      const kept=parsed.filter(item=>{const aid=String(item?.application_id||'');return aid&&!idSet.has(aid)&&liveAppIds.has(aid);});
      if(kept.length===parsed.length)continue;
      if(kept.length)stmts.push(db.prepare('UPDATE e2e_january_demo_test_rosters SET roster=? WHERE region=?').bind(JSON.stringify(kept),r.region));
      else stmts.push(db.prepare('DELETE FROM e2e_january_demo_test_rosters WHERE region=?').bind(r.region));
     }
    }catch{}
   }
   stmts.push(db.prepare('DROP TRIGGER IF EXISTS e2e_managed_registration_preserve_delete'));
   stmts.push(db.prepare(`DELETE FROM e2e_applications WHERE id IN (${ph(ids.length)})`).bind(...ids));
   stmts.push(db.prepare(preserveTriggerSql));
   await db.batch(stmts);
   purgedCount+=ids.length;
  }
  if(accList.length){
   const busyAccs=new Set();
   for(const accs of chunk(accList)){
    try{
     const rem=(await db.prepare(`SELECT DISTINCT account_id FROM e2e_applications WHERE account_id IN (${ph(accs.length)})`).bind(...accs).all()).results||[];
     for(const r of rem)busyAccs.add(r.account_id);
    }catch{}
   }
   const freeAccs=accList.filter(id=>!busyAccs.has(id));
   const accChildTables=['e2e_sessions','e2e_member_mailboxes','e2e_password_accounts','e2e_public_signup_accounts','e2e_stream_sources_v2_test','e2e_stream_intents_test'].filter(tbl=>tables.has(tbl));
   for(const accs of chunk(freeAccs)){
    const memberRows=(await db.prepare(`SELECT id,email_fingerprint FROM e2e_accounts WHERE id IN (${ph(accs.length)}) AND role='member'`).bind(...accs).all()).results||[];
    if(!memberRows.length)continue;
    const mids=memberRows.map(m=>m.id);
    const fps=[...new Set(memberRows.map(m=>m.email_fingerprint).filter(Boolean))];
    const stmts=[];
    for(const tbl of accChildTables)stmts.push(db.prepare(`DELETE FROM ${tbl} WHERE account_id IN (${ph(mids.length)})`).bind(...mids));
    if(fps.length&&tables.has('e2e_email_challenges'))stmts.push(db.prepare(`DELETE FROM e2e_email_challenges WHERE kind='member' AND email_fingerprint IN (${ph(fps.length)})`).bind(...fps));
    stmts.push(db.prepare(`DELETE FROM e2e_accounts WHERE id IN (${ph(mids.length)}) AND role='member'`).bind(...mids));
    try{await db.batch(stmts);}catch{for(const s of stmts){try{await s.run();}catch{}}}
   }
  }
  await writeEvent(db,actor,{...event,target:singleId,result:'success',detail:{purge:true,count:targets.length}});
  return json({ok:true,testOnly:true,purged:targets.length});
 }
 if(path===bulkPath)return handleRegistrationBulk(request,env,actor,{json,deny,NOW,uuid,bodyJSON,writeEvent,changeRegistration});
 if(path===searchPath){
  const search=(url.searchParams.get('q')||'').trim(),state=url.searchParams.get('state')||'active';
  const offset=Number(url.searchParams.get('offset')||0);
  if(search.length>100||!['available','active','disabled','deleted','all'].includes(state)||!Number.isInteger(offset)||offset<0||offset>10000)
   return deny('invalid_admin_filter',422);
  const usesLegacy=await legacyAffiliationExpression(db,'r');
  const rows=await db.prepare(`SELECT r.*,${usesLegacy} AS uses_legacy_affiliation,CASE WHEN EXISTS(SELECT 1 FROM e2e_staff_audit e WHERE e.target_id=r.id AND e.actor_role='member' AND e.result='success' AND json_extract(e.diff,'$.member_withdrawal')=1) THEN 1 ELSE 0 END AS member_withdrawn FROM e2e_admin_registrations r WHERE (?='all' OR (?='available' AND state IN ('active','disabled')) OR state=?)
   AND (?='' OR instr(lower(stage_name),lower(?))>0 OR instr(lower(song_title),lower(?))>0 OR instr(id,lower(?))>0)
   ORDER BY updated_at DESC,id ASC LIMIT 26 OFFSET ?`).bind(state,state,state,search,search,search,search,offset).all();
  await writeEvent(db,actor,{...event,result:'success'});
  return json({ok:true,testOnly:true,registrations:rows.results.slice(0,25),next_offset:rows.results.length>25?offset+25:null});
 }
 if(path===auditPath){
  const id=url.searchParams.get('id');
  if(!validId(id))return deny('invalid_registration_id',422);
  const rows=await db.prepare(`SELECT actor_id,actor_role,target_id,action,result,occurred_at,diff
   FROM e2e_staff_audit WHERE target_id=? AND (action<>'audit_read' OR json_extract(diff,'$.access')='organizer_contact') ORDER BY occurred_at DESC,rowid DESC LIMIT 25`).bind(id).all();
  await writeEvent(db,actor,{...event,target:id,result:'success'});
  return json({ok:true,testOnly:true,events:rows.results.map(row=>({...row,diff:row.diff?publicAuditDiff(JSON.parse(row.diff)):null}))});
 }
 const body=await bodyJSON(request);
 if(!body||!Object.hasOwn(transitions,body.action)||!validId(body.id)||!Number.isSafeInteger(body.version)||body.version<0||
  !Number.isSafeInteger(body.updated_at)||body.updated_at<0||
  (body.action==='edit'&&(!safeValue(body.stage_name)||(Object.hasOwn(body,'affiliation')&&!safeValue(body.affiliation))))){
  await writeEvent(db,actor,{...event,result:'invalid'});
  return deny('invalid_registration_action',422);
 }
 event.action=body.action;event.target=body.id;
 try{
  const {result,...registration}=await changeRegistration(db,actor,body,event);
  if(result!=='success')return deny('admin_registration_'+result,results[result]);
  return json({ok:true,testOnly:true,registration,audit_id:event.id});
 }catch{
  // A thrown D1 batch rolls back the mutation and its audit row together.
  // A readback/network failure can have an unknown commit outcome.
  return deny('admin_registration_readback_unavailable',503);
 }
}

export async function managedEraseAvailable(db){
 const found=await db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name='e2e_removed_member_media'").first();
 return Boolean(found);
}
export async function drainRemovedMemberMedia(db,bucket){
 if(!db||!bucket||!await managedEraseAvailable(db))return;
 const keys=await db.prepare('SELECT object_key FROM e2e_removed_member_media ORDER BY queued_at LIMIT 50').all();
 for(const {object_key:key} of keys.results){
  try{await bucket.delete(key)}catch{continue}
  await db.prepare('DELETE FROM e2e_removed_member_media WHERE object_key=?').bind(key).run();
 }
}
