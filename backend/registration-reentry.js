// A recycled application keeps its ID, videos, score rows and audit history.
// The existing UNIQUE(account_id,round_code) is retained for concurrent writes.
// Only a successful organizer delete can release that slot; member withdrawal
// and disabled records remain blocking. Archived rows receive a non-login account
// atomically when the replacement draft or entry is opened.
import {registrationWindow} from './registration-window.js';
import {sign} from './member-mail.js';

export const reentryEnabled=env=>env.GHV_ORGANIZER_REREGISTRATION_ENABLED==='true'||registrationWindow(env).officialMode;
export const organizerRecycled=p=>`EXISTS(SELECT 1 FROM e2e_registration_controls c JOIN e2e_staff_audit e ON e.id=c.last_event_id AND e.target_id=c.application_id WHERE c.application_id=${p}.id AND c.state='deleted' AND e.actor_role='organizer' AND e.action='delete' AND e.result='success')`;
export async function reentrySchema(db){
 try{await db.prepare('SELECT application_id,last_event_id FROM e2e_registration_controls LIMIT 0').all();await db.prepare('SELECT id,actor_role,target_id FROM e2e_staff_audit LIMIT 0').all();return true}catch{return false}
}
export async function identityMatch(db,env,actor,contact){
 const emails=[...new Set([contact,actor.email].map(value=>String(value||'').trim().toLowerCase()).filter(Boolean))];
 const fingerprints=new Set([actor.mailboxFingerprint]);
 if(actor.email){fingerprints.add(await sign(env,'email:'+actor.email));fingerprints.add(await sign(env,'role-account:member:'+actor.email))}
 for(const email of emails){fingerprints.add(await sign(env,'email:'+email));fingerprints.add(await sign(env,'role-account:member:'+email))}
 const hashes=[...fingerprints].filter(Boolean);
 const rows=(await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('e2e_public_signup_accounts','e2e_muse_audition_details')").all()).results;
 const tables=new Set(rows.map(r=>r.name)),params=[actor.id];
 const conditions=['p.account_id=?'];
 if(hashes.length){const marks=hashes.map(()=>'?').join(',');conditions.push(`EXISTS(SELECT 1 FROM e2e_accounts a WHERE a.id=p.account_id AND a.role='member' AND a.email_fingerprint IN (${marks}))`);params.push(...hashes);
  if(tables.has('e2e_public_signup_accounts')){conditions.push(`EXISTS(SELECT 1 FROM e2e_public_signup_accounts a WHERE a.account_id=p.account_id AND a.mailbox_fingerprint IN (${marks}))`);params.push(...hashes)}}
 if(hashes.length){conditions.push(`EXISTS(SELECT 1 FROM e2e_staff_audit e,json_each(e.diff,'$.registration_identity') j WHERE e.target_id=p.id AND e.actor_role='member' AND e.result='success' AND j.value IN (${hashes.map(()=>'?').join(',')}))`);params.push(...hashes)}
 if(emails.length&&tables.has('e2e_muse_audition_details')){conditions.push(`EXISTS(SELECT 1 FROM e2e_muse_audition_details m WHERE m.application_id=p.id AND lower(trim(m.contact_email)) IN (${emails.map(()=>'?').join(',')}))`);params.push(...emails)}
 return {sql:'('+conditions.join(' OR ')+')',params,hashes};
}
export function blockingSql(match){return `SELECT p.id FROM e2e_applications p WHERE p.round_code IN ('2027-01','2027-04') AND ? IN ('2027-01','2027-04') AND ${match.sql} AND NOT (${organizerRecycled('p')}) LIMIT 1`}
export async function blocked(db,round,match){return Boolean(await db.prepare(blockingSql(match)).bind(round,...match.params).first())}
export const historySql=`SELECT 1 FROM e2e_applications WHERE account_id=? UNION ALL SELECT 1 FROM e2e_staff_audit WHERE json_extract(diff,'$.reentry_archived')=1 AND json_extract(diff,'$.original_account_id')=? LIMIT 1`;
export async function hasRegistrationHistory(db,account){return Boolean(await db.prepare(historySql).bind(account,account).first())}
export async function archiveRecycled(db,account,round,now,event){
 const where=`p.account_id=? AND p.round_code=? AND ${organizerRecycled('p')}`;
 const args=[account,round];
 const statements=[
  db.prepare(`INSERT OR IGNORE INTO e2e_accounts(id,email_fingerprint,email_hint,role,verified_at,created_at)
   SELECT 'recycled:'||p.id,'recycled:'||p.id,'recycled registration','member',NULL,? FROM e2e_applications p WHERE ${where}`).bind(now,...args),
  db.prepare(`INSERT INTO e2e_staff_audit(id,actor_id,actor_role,target_id,action,result,occurred_at,diff)
   SELECT ?,?,'member',p.id,'edit','success',?,json_object('reentry_archived',1,'original_account_id',p.account_id)
   FROM e2e_applications p WHERE ${where}`).bind(event,account,now,...args),
  db.prepare(`UPDATE e2e_applications AS p SET account_id='recycled:'||p.id WHERE ${where}
   AND EXISTS(SELECT 1 FROM e2e_staff_audit e WHERE e.id=? AND e.target_id=p.id AND json_extract(e.diff,'$.reentry_archived')=1)`).bind(...args,event)
 ];
 // Move only receipts actually attached to the recycled application. Drafts
 // belonging to another application and all provider objects stay untouched.
 statements.push(...await moveStreamOwners(db,event,false));
 return statements;
}
// The archive event is immutable and identifies the original member account.
export const originalOwner=p=>`COALESCE((SELECT json_extract(e.diff,'$.original_account_id') FROM e2e_staff_audit e WHERE e.target_id=${p}.id AND e.action='edit' AND e.result='success' AND json_extract(e.diff,'$.reentry_archived')=1 ORDER BY e.rowid DESC LIMIT 1),${p}.account_id)`;

// Both stream ledger generations retain their existing IDs and provider UIDs.
export async function moveStreamOwners(db,event,restore){
 const tables=new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('e2e_stream_intents_test','e2e_stream_receipts_test','e2e_stream_sources_v2_test','e2e_stream_receipts_v2_test')").all()).results.map(r=>r.name));
 const statements=[];
 for(const [sources,receipts,key] of [['e2e_stream_intents_test','e2e_stream_receipts_test','intent_id'],['e2e_stream_sources_v2_test','e2e_stream_receipts_v2_test','source_id']]){
  if(!tables.has(sources)||!tables.has(receipts))continue;
  const gate=restore?"e.action='restore' AND e.result='success'":"e.action='edit' AND e.result='success' AND json_extract(e.diff,'$.reentry_archived')=1";
  const owner=restore?originalOwner('p'):"'recycled:'||p.id";
  statements.push(db.prepare(`UPDATE ${sources} SET account_id=(SELECT ${owner} FROM e2e_applications p JOIN e2e_staff_audit e ON e.target_id=p.id AND e.id=? AND ${gate} JOIN ${receipts} r ON r.application_id=p.id WHERE r.${key}=${sources}.id) WHERE id IN (SELECT r.${key} FROM ${receipts} r JOIN e2e_staff_audit e ON e.target_id=r.application_id AND e.id=? AND ${gate})`).bind(event,event));
  statements.push(db.prepare(`UPDATE ${receipts} SET account_id=(SELECT ${owner} FROM e2e_applications p WHERE p.id=${receipts}.application_id) WHERE application_id IN (SELECT e.target_id FROM e2e_staff_audit e WHERE e.id=? AND ${gate})`).bind(event));
 }
 return statements;
}
