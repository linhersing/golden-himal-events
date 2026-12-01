import {reviewRevisionSQL,validReviewRevision,commitReview} from './staff-review-revision.js';
export const approvalRequired=env=>env.STAGING_TEST_APPROVAL_ENABLED==='true';

export async function approvalSchemaReady(env){
 try{
  await env.DB.prepare('SELECT application_id,approved_by,approved_at FROM e2e_test_application_approvals LIMIT 0').first();
  return true;
 }catch{return false}
}

// The caller supplies a literal application table alias, never request data.
export const hasTestApproval=alias=>`EXISTS(SELECT 1 FROM e2e_test_application_approvals approval WHERE approval.application_id=${alias}.id)`;
export const approvalColumn=enabled=>enabled?`, CASE WHEN ${hasTestApproval('p')} THEN 'approved' ELSE 'pending' END AS approval_state`:'';
export const approvalGuard=(enabled,alias)=>enabled?` AND ${hasTestApproval(alias)}`:'';
export const pendingGuard=(enabled,alias)=>enabled?` AND NOT ${hasTestApproval(alias)}`:'';

export async function approveTestApplication(request,db,organizer,{json,deny,NOW,bodyJSON,requireRevision=false,supplements=false},extraGuard=''){
 const body=await bodyJSON(request);
 if(!body||Object.keys(body).some(key=>!['application_id','expected_review_revision'].includes(key))||typeof body.application_id!=='string'||!body.application_id||body.application_id.length>100)
  return deny('invalid_application_id',422);
 const expected=body.expected_review_revision;
 if(requireRevision&&!validReviewRevision(expected))return deny('review_refresh_required',428);
 if(expected!==undefined&&!validReviewRevision(expected))return deny('invalid_review_revision',422);
 const revision=reviewRevisionSQL(true,supplements);
 const id=body.application_id;
 const time=NOW();
 const claim=db.prepare(`INSERT INTO e2e_test_application_approvals(application_id,approved_by,approved_at)
  SELECT p.id,?,? FROM e2e_applications p WHERE p.id=? AND p.status NOT IN ('withdrawn','rejected')${extraGuard}${expected!==undefined?' AND '+revision+'=?':''}
  ON CONFLICT(application_id) DO NOTHING`).bind(organizer.id,time,id,...(expected!==undefined?[expected]:[]));
 const result=await commitReview(db,claim,{guarded:requireRevision,id,actor:organizer,time,decision:'approved'});
 const approved={ok:true,application_id:id,approval_state:'approved',testOnly:true};
 if(result.meta?.changes)return json(approved);
 const existing=await db.prepare(`SELECT p.status${approvalColumn(true)},${revision} AS review_revision FROM e2e_applications p WHERE p.id=?`).bind(id).first();
 if(!existing)return deny('application_not_found',404);
 if(expected!==undefined&&existing.review_revision!==expected)return deny('review_conflict',409);
 if(['withdrawn','rejected'].includes(existing.status))return deny('test_approval_not_allowed',409);
 if(existing.approval_state==='approved')return json({...approved,already:true});
 if(extraGuard)return deny('video_supplement_pending_or_expired',409);
 return deny('test_approval_unavailable',503);
}
