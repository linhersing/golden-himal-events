// Isolated TEST receipt association; no live route. Caller validates submission,
// runs create application + these statements in a single D1 batch, then reads back.
const T='e2e_stream_intents_test', R='e2e_stream_receipts_test';
const id=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(s);
const slot=n=>Number.isInteger(n)&&n>=1&&n<=5;
export function streamReceiptStatement(db,{accountId,round,position,intentId,applicationId}={}){
 if(![accountId,intentId,applicationId].every(id)||!slot(position)||!['2027-01','2027-04'].includes(round))throw Error('invalid_stream_receipt');
 // Scalar subquery returns NULL for a missing, foreign, wrong-slot, unready or
 // already-associated receipt; NOT NULL forces transaction rollback.
 return db.prepare(`INSERT INTO ${R}(application_id,position,intent_id,account_id,round_code)
 VALUES(?,?,(SELECT i.id FROM ${T} i WHERE i.id=? AND i.account_id=? AND i.round_code=? AND i.position=? AND i.state='ready' AND NOT EXISTS(SELECT 1 FROM ${R} r WHERE r.intent_id=i.id)),?,?)`)
 .bind(applicationId,position,intentId,accountId,round,position,accountId,round);
}
export async function verifiedStreamReceipt(db,{applicationId,position,actor,authorizePlayback}={}){
 if(!id(applicationId)||!slot(position)||!actor||typeof authorizePlayback!=='function')return null;
 const row=await db.prepare(`SELECT r.application_id,r.account_id,r.round_code,r.position,i.uid
 FROM ${R} r JOIN ${T} i ON i.id=r.intent_id AND i.account_id=r.account_id AND i.round_code=r.round_code AND i.position=r.position
 WHERE r.application_id=? AND r.position=? AND i.state='ready'`).bind(applicationId,position).first();
 if(!row||!/^[a-f0-9]{32}$/i.test(row.uid)||await authorizePlayback(actor,row)!==true)return null;
 // Never return the provider UID or bearer token directly to the member UI.
 // This result is for the server-only signed playback adapter.
 return row;
}
