import {hasTestApproval} from './test-application-approval.js';
import {rejectionMailTable} from './member-mail.js';

// Used in both the organizer readback and the atomic decision. The public
// correction window must finish before a negative decision can be recorded.
export const testRejectionGuard=(supplements,now)=>`p.status IN ('submitted','under_review')
 AND NOT ${hasTestApproval('p')}
 AND EXISTS(SELECT 1 FROM e2e_admin_registrations r WHERE r.id=p.id AND r.state='active' AND r.protected=0)
 ${supplements?`AND NOT EXISTS(SELECT 1 FROM e2e_test_video_supplements s WHERE s.application_id=p.id
  AND s.submitted_at IS NULL AND s.requested_at+172800>${now})`:''}`;

export async function rejectTestApplication(request,db,actor,{json,deny,NOW,uuid,bodyJSON},supplements){
 const body=await bodyJSON(request);
 const id=body?.application_id,revision=body?.expected_updated_at;
 if(typeof id!=='string'||!id||id.length>100||!Number.isSafeInteger(revision)||revision<0||
   Object.keys(body).length!==2)return deny('invalid_application_id',422);
 const now=NOW();
 // D1 batch commits all three writes together. changes() prevents a denied
 // update from creating either an email or an audit record.
 const statements=[
  db.prepare(`UPDATE e2e_applications AS p SET status='rejected',updated_at=MAX(?,updated_at+1)
   WHERE id=? AND updated_at=? AND ${testRejectionGuard(supplements,'?')}`)
   .bind(now,id,revision,...(supplements?[now]:[])),
  db.prepare(`INSERT INTO ${rejectionMailTable}(application_id,locale,queued_at,next_attempt_at)
   SELECT p.id,COALESCE(m.locale,'en'),?,? FROM e2e_applications p
   LEFT JOIN e2e_member_mailboxes m ON m.account_id=p.account_id WHERE p.id=? AND changes()=1`)
   .bind(now,now,id),
  db.prepare(`INSERT INTO e2e_staff_audit(id,actor_id,actor_role,target_id,action,result,occurred_at,diff)
   SELECT ?,?,'organizer',?,'edit','success',?,? WHERE changes()=1`)
   .bind(uuid(),actor.id,id,now,JSON.stringify({status:{to:'rejected'}}))
 ];
 const [decision]=await db.batch(statements);
 if(!decision.meta?.changes)return deny('test_rejection_not_allowed',409);
 return json({ok:true,application_id:id,status:'rejected',email_notification:'queued',testOnly:true});
}
