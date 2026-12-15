// Read-only organizer diagnostics for isolated TEST drafts. Never expose provider UID or token.
const idOK=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const uidOK=v=>typeof v==='string'&&/^[a-f0-9]{32}$/i.test(v);
export function describeVideo(row,readback){
 const d={transfer:'unconfirmed',processing:'unknown',verdict:'pending',reason:'check_required',seconds:Number.isFinite(row.source_seconds)?row.source_seconds:null};
 if(row.state==='deleted')return {...d,verdict:'removed',reason:'deleted'};
 if(row.next_check_at===-1)return {...d,reason:'delete_pending'};
 if(!readback?.ok){
  if(!readback&&row.state==='invalid'&&d.seconds!==null&&d.seconds<50)return {...d,transfer:'received',processing:'ready',verdict:'invalid',reason:'too_short'};
  if(!readback&&row.state==='invalid')return {...d,verdict:'invalid',reason:'check_required'};
  return {...d,reason:readback?.reason==='provider_http_404'?'video_missing':readback?'provider_unavailable':'check_required'};
 }
 const v=readback.result,uid=row.clip_uid||row.source_uid;
 if(!uidOK(uid)||v?.uid!==uid||v.requireSignedURLs!==true)return {...d,verdict:'invalid',reason:'privacy_unverified'};
 if(v.status?.state==='error')return {...d,processing:'failed',verdict:'invalid',reason:'processing_failed'};
 if(v.status?.state!=='ready'||v.readyToStream!==true)return {...d,processing:'pending',reason:'processing'};
 const seconds=Number.isFinite(v.duration)&&v.duration>=0?v.duration:null;
 const ready={...d,transfer:'received',processing:'ready',seconds};
 if(seconds===null)return {...ready,reason:'duration_unknown'};
 if(seconds<(row.clip_uid?60:50))return {...ready,verdict:'invalid',reason:'too_short'};
 if(seconds>300)return {...ready,verdict:'invalid',reason:'source_too_long'};
 if((seconds>100||row.state==='source_ready')&&!row.clip_uid)return {...ready,reason:'trim_required'};
 if(row.clip_uid&&(seconds>90||v.clippedFrom!==row.source_uid||!Number.isFinite(row.clip_start)||!Number.isFinite(row.clip_end)||Math.abs(seconds-(row.clip_end-row.clip_start))>1))return {...ready,verdict:'invalid',reason:'clip_invalid'};
 if(row.state==='ready')return {...ready,verdict:'valid',reason:'qualified'};
 if(row.state==='invalid')return {...ready,verdict:'invalid',reason:'verification_failed'};
 return {...ready,reason:'verification_pending'};
}
export async function staffVideoDiagnostics({db,actor,provider,id,offset=0}){
 if(actor?.role!=='organizer')return {error:'organizer_only'};
 if(!db||!provider)return {error:'stream_test_unavailable'};
 const table=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='e2e_stream_sources_v2_test'").first();
 if(!table)return {error:'stream_test_unavailable'};
 const columns="id,account_id,round_code,position,state,next_check_at,source_uid,clip_uid,source_seconds,final_seconds,clip_start,clip_end,created_at";
 const item=r=>({id:r.id,memberRef:r.account_id,round:r.round_code,position:r.position,title:'GHV-TEST-Demo'+r.position+'-'+r.id,createdAt:r.created_at,state:r.state,...describeVideo(r)});
 if(id!==null&&id!==undefined){
  if(!idOK(id))return {error:'invalid_stream_request'};
  const row=await db.prepare("SELECT "+columns+" FROM e2e_stream_sources_v2_test WHERE id=?").bind(id).first();
  if(!row)return {error:'not_found'};
  const uid=row.clip_uid||row.source_uid;
  const live=uidOK(uid)&&row.state!=='deleted'&&row.next_check_at!==-1?await provider.rawVideo(uid):null;
  return {ok:true,item:{...item(row),...describeVideo(row,live)}};
 }
 if(!Number.isSafeInteger(offset)||offset<0||offset>10000)return {error:'invalid_stream_request'};
 const rows=await db.prepare("SELECT "+columns+" FROM e2e_stream_sources_v2_test ORDER BY created_at DESC,id LIMIT 21 OFFSET ?").bind(offset).all();
 return {ok:true,items:(rows.results||[]).slice(0,20).map(item),hasMore:(rows.results||[]).length>20};
}
