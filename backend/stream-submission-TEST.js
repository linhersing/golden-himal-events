// Convert only owner-verified one-time receipts to internal player links.
import {streamReceiptStatement,verifiedStreamReceipt} from './stream-receipt-TEST.js';
import {streamMemberReady,streamV2Ready,streamV2Schema,streamSupplementSchema} from './stream-intake-route-TEST.js';
import {validVideoEntryLink} from '../public/performance-link.js';
const path='/api/e2e/stream-playback-test';
export function isStreamLink(value){try{return decodeURIComponent(new URL(value).pathname).replace(/\/+$/,'').toLowerCase()===path}catch{return false}}
export const externalStreamLink=value=>validVideoEntryLink(value)&&!isStreamLink(value);
export function streamPlaybackURL(origin,application,position){const u=new URL(path,origin);u.searchParams.set('application',application);u.searchParams.set('position',String(position));return u.href}
export async function prepareStreamSubmission({env,actor,body,application,origin}){
 const receipts=body.stream_receipts;
 const rows=Array.isArray(body.demo_entries)?body.demo_entries:[{demo_url:body.demo_url}];
 // Reject forged internal player links even when Stream is disabled.
 if(isStreamLink(body.demo_url)||rows.some(r=>isStreamLink(r?.demo_url)))return {error:'invalid_demo_url'};
 if(receipts===undefined)return {statements:[]};
 if(!Array.isArray(receipts)||receipts.length<1||receipts.length>5||body.round_code!=='2027-01'||!await streamMemberReady(env,actor))return {error:'stream_test_unavailable'};
 if(rows.length<1||rows.length>5||rows.some(r=>!r||typeof r.demo_url!=='string')||rows[0].demo_url!==body.demo_url)return {error:'invalid_demo_fields'};
 const used=new Set(),statements=[];
 const normalScope=await streamSupplementSchema(env.DB)?" AND supplement_application_id IS NULL":"";
 for(const r of receipts){
  if(!r||!Number.isInteger(r.position)||r.position<1||r.position>rows.length||used.has(r.position)||typeof r.intent_id!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(r.intent_id)||rows[r.position-1].demo_url.trim()!=='')return {error:'invalid_stream_receipt'};
  used.add(r.position);
  if(r.version===2){
   if(!await streamV2Ready(env,actor))return {error:'stream_test_unavailable'};
   const v=await env.DB.prepare("SELECT id FROM e2e_stream_sources_v2_test WHERE id=? AND account_id=? AND round_code=? AND position=? AND state IN ('ready','source_ready')"+normalScope+" AND NOT EXISTS(SELECT 1 FROM e2e_stream_receipts_v2_test WHERE source_id=e2e_stream_sources_v2_test.id)").bind(r.intent_id,actor.id,body.round_code,r.position).first();
   if(!v)return {error:'stream_video_not_ready'};
   statements.push(env.DB.prepare("INSERT INTO e2e_stream_receipts_v2_test(application_id,position,source_id,account_id,round_code) VALUES(?,?,(SELECT id FROM e2e_stream_sources_v2_test WHERE id=? AND account_id=? AND round_code=? AND position=? AND state IN ('ready','source_ready')"+normalScope+" AND NOT EXISTS(SELECT 1 FROM e2e_stream_receipts_v2_test WHERE source_id=e2e_stream_sources_v2_test.id)),?,?)").bind(application,r.position,r.intent_id,actor.id,body.round_code,r.position,actor.id,body.round_code));
   continue;
  }
  const row=await env.DB.prepare("SELECT id FROM e2e_stream_intents_test WHERE id=? AND account_id=? AND round_code=? AND position=? AND state='ready' AND NOT EXISTS(SELECT 1 FROM e2e_stream_receipts_test r WHERE r.intent_id=e2e_stream_intents_test.id)").bind(r.intent_id,actor.id,body.round_code,r.position).first();
  if(!row)return {error:'stream_video_not_ready'};
  statements.push(streamReceiptStatement(env.DB,{accountId:actor.id,round:body.round_code,position:r.position,intentId:r.intent_id,applicationId:application}));
 }
 for(let i=0;i<rows.length;i++){if(used.has(i+1))rows[i].demo_url=streamPlaybackURL(origin,application,i+1);else if(!externalStreamLink(rows[i].demo_url))return {error:'invalid_demo_url'}}
 body.demo_url=rows[0].demo_url;
 return {statements};
}
export async function streamPlaybackReceipt(db,actor,application,position,origin,authorize){
 const authorizePlayback=async(a,row)=>{
  const app=await db.prepare("SELECT id,account_id,round_code,status,phase,payment_status,demo_url FROM e2e_applications WHERE id=?").bind(application).first();
  if(!app||app.account_id!==row.account_id||app.round_code!==row.round_code||['withdrawn','rejected'].includes(app.status)||!await authorize(a,app))return false;
  const hasMulti=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='e2e_demo_2027_videos'").first();
  const video=hasMulti?await db.prepare("SELECT demo_url FROM e2e_demo_2027_videos WHERE application_id=? AND position=?").bind(application,position).first():null;
  const link=video?.demo_url||(position===1?app.demo_url:null);
  return link===streamPlaybackURL(origin,application,position);
 };
 const legacy=()=>verifiedStreamReceipt(db,{applicationId:application,position,actor,authorizePlayback});
 if(!await streamV2Schema(db))return legacy();
 const row=await db.prepare("SELECT r.application_id,r.account_id,r.round_code,r.position,COALESCE(i.clip_uid,i.source_uid) AS uid FROM e2e_stream_receipts_v2_test r JOIN e2e_stream_sources_v2_test i ON i.id=r.source_id AND i.account_id=r.account_id AND i.round_code=r.round_code AND i.position=r.position WHERE r.application_id=? AND r.position=? AND i.state IN ('ready','source_ready')").bind(application,position).first();
 return row&&/^[a-f0-9]{32}$/i.test(row.uid)&&await authorizePlayback(actor,row)?row:row?null:legacy();
}
