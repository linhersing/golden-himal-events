// Compare existing state inside the INSERT, without a separate check/write race
// or a new table. Registration edits use the existing monotonic updated_at.
export function reviewRevisionSQL(approval,supplements){
 const approved=approval?"EXISTS(SELECT 1 FROM e2e_test_application_approvals rv WHERE rv.application_id=p.id)":'0';
 const correction=field=>supplements?`COALESCE((SELECT ${field} FROM e2e_test_video_supplements rv WHERE rv.application_id=p.id),0)`:'0';
 return `(CAST(p.updated_at AS TEXT)||':'||${approved}||':'||${correction('requested_at')}||':'||${correction('submitted_at')})`;
}
export const validReviewRevision=value=>typeof value==='string'&&/^\d{1,16}:[01]:\d{1,16}:\d{1,16}$/.test(value);

export async function commitReview(db,claim,{guarded,id,actor,time,decision}){
 if(!guarded)return claim.run();
 // Keep administration's timestamp token in sync too. Failure to write the
 // append-only audit rolls back the claim and timestamp in the same D1 batch.
 const [result]=await db.batch([claim,
  db.prepare('UPDATE e2e_applications SET updated_at=MAX(updated_at+1,?) WHERE id=? AND changes()=1').bind(time,id),
  db.prepare(`INSERT INTO e2e_staff_audit(id,actor_id,actor_role,target_id,action,result,occurred_at,diff)
   SELECT ?,?,? ,?,'edit','success',?,? WHERE changes()=1`)
   .bind(crypto.randomUUID(),actor.id,actor.role,id,time,JSON.stringify({access:'registration_review',decision}))
 ]);
 return result;
}
