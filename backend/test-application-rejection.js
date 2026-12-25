import {hasTestApproval} from './test-application-approval.js';
import {rejectionMailTable} from './member-mail.js';
import {REJECTION_REASON_CODES} from './member-mail-copy.js';

const ALLOWED_KEYS=new Set(['application_id','expected_updated_at','reason_code','reason_note']);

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
 const keys=body&&typeof body==='object'?Object.keys(body):[];
 if(typeof id!=='string'||!id||id.length>100||!Number.isSafeInteger(revision)||revision<0||
   !keys.every(k=>ALLOWED_KEYS.has(k)))return deny('invalid_application_id',422);
 const rawCode=typeof body.reason_code==='string'?body.reason_code.trim():'';
 if(rawCode&&!REJECTION_REASON_CODES.includes(rawCode))return deny('invalid_rejection_reason',422);
 const rawNote=typeof body.reason_note==='string'?body.reason_note.trim():'';
 if(rawNote.length>500)return deny('invalid_rejection_note',422);
 const now=NOW();
 const diff={status:{to:'rejected'}};
 if(rawCode)diff.reason_code=rawCode;
 if(rawNote)diff.reason_note=rawNote;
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
   .bind(uuid(),actor.id,id,now,JSON.stringify(diff))
 ];
 const [decision]=await db.batch(statements);
 if(!decision.meta?.changes)return deny('test_rejection_not_allowed',409);
 return json({ok:true,application_id:id,status:'rejected',email_notification:'queued',testOnly:true});
}
