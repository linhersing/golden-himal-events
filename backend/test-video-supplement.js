import {reviewNoticeState} from './member-mail.js';
import {validVideoEntryLink} from '../public/performance-link.js';
import {pendingGuard} from './test-application-approval.js';

import {legacyAffiliationExpression} from './frontline-2027.js';

const table='e2e_test_video_supplements';
const duration=48*3600;
const eligible=`p.phase='demo' AND p.status IN ('submitted','under_review')
 ${pendingGuard(true,'p')}
 AND NOT EXISTS(SELECT 1 FROM e2e_judge_scores scores WHERE scores.application_id=p.id)
 AND NOT EXISTS(SELECT 1 FROM e2e_live_scores scores WHERE scores.application_id=p.id)
 AND NOT EXISTS(SELECT 1 FROM e2e_promotion_events promotions WHERE promotions.application_id=p.id)`;

export async function videoSupplementsReady(env,approval){
 if(!approval||env.STAGING_SUBMISSION_MODE!=='links')return false;
 return Boolean(await env.DB.prepare('SELECT 1 FROM sqlite_master WHERE type=? AND name=?').bind('table',table).first());
}

export function supplementGuard(enabled,alias,unsubmittedOnly=false){
 return enabled?` AND NOT EXISTS(SELECT 1 FROM ${table} s WHERE s.application_id=${alias}.id${unsubmittedOnly?' AND s.submitted_at IS NULL':''})`:'';
}

export const supplementState=enabled=>enabled?`CASE WHEN s.submitted_at IS NOT NULL THEN 'submitted'
 WHEN s.requested_at+${duration}<=unixepoch() THEN 'expired'
 WHEN s.application_id IS NOT NULL THEN 'pending' END`:'NULL';

export const supplementColumns=enabled=>enabled?`, s.requested_at AS video_supplement_requested_at,
 s.requested_at+${duration} AS video_supplement_deadline,
 ${supplementState(true)} AS video_supplement_state,
 CASE WHEN s.application_id IS NULL AND ${eligible} THEN 1 ELSE 0 END AS video_supplement_available`:'';
export const supplementJoin=enabled=>enabled?` LEFT JOIN ${table} s ON s.application_id=p.id`:'';

async function supplementSchema(db){
 const {results=[]}=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('e2e_demo_2027_videos','e2e_demo_2027_scores','e2e_registration_controls')").all();
 return new Set(results.map(row=>row.name));
}
function entryGuard(names){
 return eligible+(names.has('e2e_demo_2027_scores')?
  ' AND NOT EXISTS(SELECT 1 FROM e2e_demo_2027_scores scores WHERE scores.application_id=p.id)':'')+
  (names.has('e2e_registration_controls')?
   " AND NOT EXISTS(SELECT 1 FROM e2e_registration_controls c WHERE c.application_id=p.id AND c.state<>'active')":'');
}
function slotGuard(names,position){
 return position===1?'':names.has('e2e_demo_2027_videos')?
  ' AND EXISTS(SELECT 1 FROM e2e_demo_2027_videos v WHERE v.application_id=p.id AND v.position='+position+')':' AND 0';
}
export async function openSupplementSlot(db,accountId,id,position,now){
 if(!Number.isInteger(position)||position<1||position>5)return false;
 const names=await supplementSchema(db);
 return Boolean(await db.prepare(`SELECT 1 FROM e2e_applications p JOIN ${table} s ON s.application_id=p.id
  WHERE p.id=? AND p.account_id=? AND p.round_code='2027-01' AND s.submitted_at IS NULL
  AND s.requested_at<=? AND s.requested_at+${duration}>? AND ${entryGuard(names)}${slotGuard(names,position)}`)
  .bind(id,accountId,now,now).first());
}

export async function handleVideoSupplement(path,request,env,account,{json,deny,NOW,bodyJSON,streamSupplementReady,streamPlaybackURL,externalStreamLink}){
 const requesting=path==='/api/e2e/request-video-supplement';
 if(account.role!==(requesting?'organizer':'member'))return deny('video_supplement_forbidden',403);
 const body=await bodyJSON(request);
 if(typeof body?.application_id!=='string'||!body.application_id||body.application_id.length>100)return deny('invalid_application_id',422);
 const id=body.application_id,now=NOW(),db=env.DB;
 // Detect storage independently of feature flags: persisted demo rows remain
 // authoritative even when a rehearsal flag is subsequently switched off.
 const names=await supplementSchema(db);
 const guard=entryGuard(names);
 if(requesting){
  const result=await db.prepare(`INSERT INTO ${table}(application_id,requested_by,requested_at)
   SELECT p.id,?,? FROM e2e_applications p WHERE p.id=? AND ${guard}
   ON CONFLICT(application_id) DO NOTHING`).bind(account.id,now,id).run();
  if(!result.meta?.changes)return deny('video_supplement_unavailable',409);
  const notice=await reviewNoticeState(env,id,'supplement');
  return json({ok:true,deadline:now+duration,testOnly:true,...(notice?{email_notification:notice}:{})});
 }
 const fields=['demo_url','stage_name','affiliation','song_title','original_artist','song_key'];
 if(Object.keys(body).some(key=>!['application_id','stream_receipts','video_links'].includes(key)&&!fields.includes(key)))return deny('update_fields_only',422);
 const values=fields.map(key=>Object.hasOwn(body,key)?(typeof body[key]==='string'?body[key].trim():''):null);
 if(values.some((value,i)=>value!==null&&(value.length<(i===1?2:1)||value.length>(i===0?1000:100))))
  return deny('invalid_demo_url_or_fields',422);
 if(values[2]!==null){
  const usesLegacy=await legacyAffiliationExpression(db,'p');
  const policy=await db.prepare('SELECT '+usesLegacy+' AS legacy FROM e2e_applications p WHERE p.id=? AND p.account_id=?').bind(id,account.id).first();
  if(policy?.legacy===0)return deny('update_fields_only',422);
 }
 if(values[0]!==null&&!(externalStreamLink||validVideoEntryLink)(values[0]))return deny('invalid_demo_url',422);
 const receipts=body.stream_receipts;
 const replacements=new Map();
 if(receipts!==undefined){
  if(!Array.isArray(receipts)||!receipts.length||receipts.length>5||!streamSupplementReady||!await streamSupplementReady(env,account))
   return deny('stream_test_unavailable',409);
  for(const receipt of receipts){
   const {position,intent_id,version}=receipt||{};
   if(version!==2||!Number.isInteger(position)||position<1||position>5||replacements.has(position)||
    (position===1&&values[0]!==null)||typeof intent_id!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(intent_id))
    return deny('invalid_stream_receipt',422);
   replacements.set(position,intent_id);
  }
 }

 const origin=new URL(request.url).origin;
 const linkUpdates=new Map([...replacements.keys()].map(position=>[position,streamPlaybackURL(origin,id,position)]));
 if(values[0]!==null)linkUpdates.set(1,values[0]);
 if(body.video_links!==undefined){
  if(!Array.isArray(body.video_links)||!body.video_links.length||body.video_links.length>4)return deny('invalid_demo_url',422);
  for(const link of body.video_links){
   const {position,url}=link||{};
   if(!Number.isInteger(position)||position<2||position>5||linkUpdates.has(position)||typeof url!=='string'||url.length>1000||!(externalStreamLink||validVideoEntryLink)(url))
    return deny('invalid_demo_url',422);
   linkUpdates.set(position,url);
  }
 }
 if(!linkUpdates.size&&values.every(value=>value===null))return deny('invalid_demo_url_or_fields',422);
 values[0]=linkUpdates.get(1)??null;

 // The window claim and provider receipt swap share a transaction. Keeping the
 // old receipt until this point preserves playback if upload fails or expires.
 const needsVideo=values[0]===null?" AND (NULLIF(TRIM(p.demo_url),'') IS NOT NULL OR p.media_key IS NOT NULL)":"";
 const slotGuards=[...linkUpdates.keys()].map(position=>slotGuard(names,position)).join('');
 const receiptGuard=[...replacements].map(([position])=>` AND EXISTS(
  SELECT 1 FROM e2e_stream_sources_v2_test v WHERE v.id=? AND v.account_id=p.account_id
  AND v.supplement_application_id=p.id AND v.round_code=p.round_code AND v.position=${position}
  AND v.state IN ('ready','source_ready')
  AND NOT EXISTS(SELECT 1 FROM e2e_stream_receipts_v2_test r WHERE r.source_id=v.id))`).join('');
 const statements=[db.prepare(`UPDATE ${table} SET submitted_at=? WHERE application_id=? AND submitted_at IS NULL
  AND requested_at<=? AND requested_at+${duration}>? AND EXISTS(SELECT 1 FROM e2e_applications p
  WHERE p.id=? AND p.account_id=? AND ${guard}${needsVideo}${slotGuards}${receiptGuard})`)
  .bind(now,id,now,now,id,account.id,...replacements.values())];
 const oldSources=[];
 for(const [position,sourceId] of replacements){
  const old=await db.prepare('SELECT source_id FROM e2e_stream_receipts_v2_test WHERE application_id=? AND position=?').bind(id,position).first();
  if(old)oldSources.push({position,sourceId,oldId:old.source_id});
  statements.push(db.prepare(`INSERT INTO e2e_stream_receipts_v2_test(application_id,position,source_id,account_id,round_code)
   SELECT ?,?,?,?,'2027-01' WHERE changes()=1
   ON CONFLICT(application_id,position) DO UPDATE SET source_id=excluded.source_id`).bind(id,position,sourceId,account.id));
 }
 statements.push(db.prepare(`UPDATE e2e_applications SET demo_url=COALESCE(?,demo_url),stage_name=COALESCE(?,stage_name),
  affiliation=COALESCE(?,affiliation),song_title=COALESCE(?,song_title),original_artist=COALESCE(?,original_artist),
  song_key=COALESCE(?,song_key),updated_at=? WHERE id=? AND account_id=? AND changes()=1`)
  .bind(...values,now,id,account.id));
 if(names.has('e2e_demo_2027_videos')&&(linkUpdates.size||values[3]!==null||values[4]!==null)){
  const cases=[...linkUpdates].map(()=> 'WHEN ? THEN ?').join(' ');
  const positions=new Set(linkUpdates.keys());
  if(values[3]!==null||values[4]!==null)positions.add(1);
  statements.push(db.prepare(`UPDATE e2e_demo_2027_videos SET
   demo_url=${cases?'CASE position '+cases+' ELSE demo_url END':'demo_url'},
   song_title=CASE WHEN position=1 THEN COALESCE(?,song_title) ELSE song_title END,
   original_artist=CASE WHEN position=1 THEN COALESCE(?,original_artist) ELSE original_artist END,updated_at=?
   WHERE application_id=? AND position IN (${[...positions].join(',')}) AND changes()=1`).bind(...[...linkUpdates].flat(),values[3],values[4],now,id));
 }
 // Keep the displaced provider asset private and out of normal draft recovery.
 for(const {position,sourceId,oldId} of oldSources)
  statements.push(db.prepare(`UPDATE e2e_stream_sources_v2_test SET supplement_application_id='retired:'||id
   WHERE id=? AND id<>? AND EXISTS(SELECT 1 FROM e2e_stream_receipts_v2_test
   WHERE application_id=? AND position=? AND source_id=?)`).bind(oldId,sourceId,id,position,sourceId));
 const [result]=await db.batch(statements);
 if(!result.meta?.changes)return deny('video_supplement_unavailable',409);
 return json({ok:true,application_id:id,demo_url:values[0],testOnly:true});
}
