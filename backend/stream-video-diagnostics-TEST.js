// Read-only organizer diagnostics for isolated TEST drafts. Never expose provider UID or token.
const idOK=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const uidOK=v=>typeof v==='string'&&/^[a-f0-9]{32}$/i.test(v);
export function describeVideo(row,readback){
 const stored=Number.isFinite(row.final_seconds)?row.final_seconds:(Number.isFinite(row.source_seconds)?row.source_seconds:null);
 const d={transfer:'unconfirmed',processing:'unknown',verdict:'pending',reason:'check_required',seconds:Number.isFinite(row.source_seconds)?row.source_seconds:stored};
 if(row.state==='deleted')return {...d,verdict:'removed',reason:'deleted'};
 if(row.next_check_at===-1)return {...d,reason:'delete_pending'};
 if(!readback?.ok){
  if(!readback&&row.state==='invalid'&&d.seconds!==null&&d.seconds<60)return {...d,transfer:'received',processing:'ready',verdict:'invalid',reason:'too_short'};
  if(!readback&&row.state==='invalid')return {...d,verdict:'invalid',reason:'check_required'};
  if(!readback&&['ready','source_ready'].includes(row.state)&&d.seconds!==null&&d.seconds>0&&d.seconds<=120){
   const reason=d.seconds<60?'short_accepted':d.seconds>90?'long_accepted':'qualified';
   return {...d,transfer:'received',processing:'ready',verdict:'valid',reason};
  }
  return {...d,reason:readback?.reason==='provider_http_404'?'video_missing':readback?'provider_unavailable':'check_required'};
 }
 const v=readback.result,uid=row.clip_uid||row.source_uid;
 if(!uidOK(uid)||v?.uid!==uid||v.requireSignedURLs!==true)return {...d,verdict:'invalid',reason:'privacy_unverified'};
 if(v.status?.state==='error')return {...d,processing:'failed',verdict:'invalid',reason:'processing_failed'};
 if(v.status?.state!=='ready'||v.readyToStream!==true)return {...d,processing:'pending',reason:'processing'};
 const seconds=Number.isFinite(v.duration)&&v.duration>=0?v.duration:null;
 const ready={...d,transfer:'received',processing:'ready',seconds};
 if(seconds===null)return {...ready,reason:'duration_unknown'};
 if(seconds<=0)return {...ready,verdict:'invalid',reason:'too_short'};
 if(seconds>120)return {...ready,verdict:'invalid',reason:'source_too_long'};
 if(row.state==='invalid')return {...ready,verdict:'invalid',reason:seconds<60?'too_short':'verification_failed'};
 if(row.clip_uid&&(seconds>90||v.clippedFrom!==row.source_uid||!Number.isFinite(row.clip_start)||!Number.isFinite(row.clip_end)||Math.abs(seconds-(row.clip_end-row.clip_start))>1))return {...ready,verdict:'invalid',reason:'clip_invalid'};
 if(['ready','source_ready'].includes(row.state)){
  const reason=seconds<60?'short_accepted':seconds>90?'long_accepted':'qualified';
  return {...ready,verdict:'valid',reason};
 }
 return {...ready,reason:'verification_pending'};
}
const SCOPES=new Set(['active','issues','all','deleted']);
function shortRefOf(value){
 const s=String(value||'').trim();
 if(!s)return '';
 return s.length>10?s.slice(0,8):s;
}
function escapeLike(value){
 return value.replace(/[\\%_]/g,ch=>'\\'+ch);
}
async function hasTable(db,name){
 const row=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").bind(name).first();
 return Boolean(row?.name);
}
export async function staffVideoDiagnostics({db,actor,provider,id,offset=0,limit=10,scope='active',q='',applicationId=null}){
 if(actor?.role!=='organizer')return {error:'organizer_only'};
 if(!db||!provider)return {error:'stream_test_unavailable'};
 if(!await hasTable(db,'e2e_stream_sources_v2_test'))return {error:'stream_test_unavailable'};
 const hasReceipts=await hasTable(db,'e2e_stream_receipts_v2_test');
 const hasApps=await hasTable(db,'e2e_applications');
 const hasVideos=hasApps&&await hasTable(db,'e2e_demo_2027_videos');
 const selectCols=[
  's.id,s.account_id,s.round_code,s.position,s.state,s.next_check_at,s.source_uid,s.clip_uid,s.source_seconds,s.final_seconds,s.clip_start,s.clip_end,s.created_at',
  hasReceipts?'r.application_id AS receipt_application_id':'NULL AS receipt_application_id',
  hasApps?'a.id AS app_id,a.stage_name AS stage_name,a.song_title AS app_song_title,a.status AS app_status':'NULL AS app_id,NULL AS stage_name,NULL AS app_song_title,NULL AS app_status',
  hasVideos?'v.song_title AS demo_song_title':'NULL AS demo_song_title'
 ].join(',');
 const joins=[
  hasReceipts?'LEFT JOIN e2e_stream_receipts_v2_test r ON r.source_id=s.id':'',
  hasApps?(hasReceipts
   ?'LEFT JOIN e2e_applications a ON a.id=r.application_id OR (r.application_id IS NULL AND a.account_id=s.account_id AND a.round_code=s.round_code)'
   :'LEFT JOIN e2e_applications a ON a.account_id=s.account_id AND a.round_code=s.round_code'):'',
  hasVideos?'LEFT JOIN e2e_demo_2027_videos v ON v.application_id=COALESCE(r.application_id,a.id) AND v.position=s.position':''
 ].filter(Boolean).join(' ');
 const item=r=>{
  const appId=r.receipt_application_id||r.app_id||null;
  const linked=Boolean(r.receipt_application_id);
  const songTitle=r.demo_song_title||(r.position===1?r.app_song_title:null)||null;
  const playableUrl=['ready','source_ready'].includes(r.state)&&linked
   ?'/api/e2e/stream-playback-test?application='+encodeURIComponent(r.receipt_application_id)+'&position='+encodeURIComponent(String(r.position))
   :null;
  return {
   id:r.id,
   memberRef:r.account_id,
   shortRef:shortRefOf(appId||r.account_id),
   round:r.round_code,
   position:r.position,
   title:'GHV-TEST-Demo'+r.position+'-'+r.id,
   stageName:r.stage_name||null,
   songTitle,
   applicationId:appId,
   applicationStatus:r.app_status||null,
   linkedToApplication:linked,
   playableUrl,
   canSync:r.state!=='deleted'&&r.next_check_at!==-1,
   createdAt:r.created_at,
   state:r.state,
   ...describeVideo(r)
  };
 };
 if(id!==null&&id!==undefined){
  if(!idOK(id))return {error:'invalid_stream_request'};
  const row=await db.prepare('SELECT '+selectCols+' FROM e2e_stream_sources_v2_test s '+joins+' WHERE s.id=?').bind(id).first();
  if(!row)return {error:'not_found'};
  const uid=row.clip_uid||row.source_uid;
  const live=uidOK(uid)&&row.state!=='deleted'&&row.next_check_at!==-1?await provider.rawVideo(uid):null;
  return {
   ok:true,
   item:{...item(row),...describeVideo(row,live)},
   skippedDeleted:row.state==='deleted',
   syncedAt:Math.floor(Date.now()/1000)
  };
 }
 if(!Number.isSafeInteger(offset)||offset<0||offset>10000)return {error:'invalid_stream_request'};
 const safeLimit=Number.isSafeInteger(limit)&&limit>=1&&limit<=20?limit:10;
 const safeScope=SCOPES.has(scope)?scope:'active';
 const query=typeof q==='string'?q.trim().slice(0,80):'';
 if(applicationId!==null&&applicationId!==undefined&&applicationId!==''&&!idOK(applicationId))
  return {error:'invalid_stream_request'};
 const where=[],binds=[];
 if(applicationId){
  if(hasApps&&hasReceipts){
   where.push('(r.application_id=? OR s.account_id=(SELECT account_id FROM e2e_applications WHERE id=?))');
   binds.push(applicationId,applicationId);
  }else if(hasReceipts){
   where.push('r.application_id=?');
   binds.push(applicationId);
  }else if(hasApps){
   where.push('s.account_id=(SELECT account_id FROM e2e_applications WHERE id=?)');
   binds.push(applicationId);
  }else{
   where.push('1=0');
  }
 }
 const countWhere=where.length?' WHERE '+where.join(' AND '):'';
 const countStmt=db.prepare(
  "SELECT COUNT(*) AS total,"+
  "SUM(CASE WHEN s.state!='deleted' THEN 1 ELSE 0 END) AS active,"+
  "SUM(CASE WHEN s.state IN ('ready','source_ready') THEN 1 ELSE 0 END) AS ready,"+
  "SUM(CASE WHEN s.state NOT IN ('ready','source_ready','deleted') THEN 1 ELSE 0 END) AS issues,"+
  "SUM(CASE WHEN s.state='deleted' THEN 1 ELSE 0 END) AS deleted "+
  'FROM e2e_stream_sources_v2_test s '+joins+countWhere
 );
 const countRow=await (binds.length?countStmt.bind(...binds):countStmt).first();
 const counts={
  total:Number(countRow?.total||0),
  active:Number(countRow?.active||0),
  ready:Number(countRow?.ready||0),
  issues:Number(countRow?.issues||0),
  deleted:Number(countRow?.deleted||0)
 };
 if(safeScope==='active')where.push("s.state!='deleted'");
 else if(safeScope==='issues')where.push("s.state NOT IN ('ready','deleted')");
 else if(safeScope==='deleted')where.push("s.state='deleted'");
 if(query){
  const like='%'+escapeLike(query.toLowerCase())+'%';
  const terms=["LOWER(s.id) LIKE ? ESCAPE '\\'","LOWER(s.account_id) LIKE ? ESCAPE '\\'"];
  binds.push(like,like);
  if(hasReceipts){terms.push("LOWER(COALESCE(r.application_id,'')) LIKE ? ESCAPE '\\'");binds.push(like);}
  if(hasApps){
   terms.push("LOWER(COALESCE(a.id,'')) LIKE ? ESCAPE '\\'","LOWER(COALESCE(a.stage_name,'')) LIKE ? ESCAPE '\\'","LOWER(COALESCE(a.song_title,'')) LIKE ? ESCAPE '\\'");
   binds.push(like,like,like);
  }
  if(hasVideos){terms.push("LOWER(COALESCE(v.song_title,'')) LIKE ? ESCAPE '\\'");binds.push(like);}
  where.push('('+terms.join(' OR ')+')');
 }
 const whereSql=where.length?' WHERE '+where.join(' AND '):'';
 const rows=await db.prepare(
  'SELECT '+selectCols+' FROM e2e_stream_sources_v2_test s '+joins+whereSql+
  ' ORDER BY CASE WHEN s.state=\'deleted\' THEN 1 ELSE 0 END ASC,s.created_at DESC,s.id LIMIT ? OFFSET ?'
 ).bind(...binds,safeLimit+1,offset).all();
 const list=rows.results||[];
 return {
  ok:true,
  scope:safeScope,
  limit:safeLimit,
  offset,
  counts,
  items:list.slice(0,safeLimit).map(item),
  hasMore:list.length>safeLimit
 };
}
