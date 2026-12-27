import {emailAddress,mailProviderReady,sendTestEmail,verifiedResendSender} from './staging-mail.js';
import {mailLocale,reviewMail} from './member-mail-copy.js';
import {registrationWindow} from './registration-window.js';

export const rejectionMailTable='e2e_test_rejection_mail';
const encoder=new TextEncoder(),decoder=new TextDecoder();
const retryWindow=20*3600;
const enabled=env=>env.STAGING_APPLICATION_EMAIL_ENABLED==='true';
const encode=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)));
const decode=value=>Uint8Array.from(atob(value),ch=>ch.charCodeAt(0));
async function identityKey(env){
 return crypto.subtle.importKey('raw',encoder.encode(env.STAGING_IDENTITY_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
}
export async function sign(env,message){
 const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',await identityKey(env),encoder.encode(message)));
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
async function cipherKey(env){
 const material=await crypto.subtle.sign('HMAC',await identityKey(env),encoder.encode('GHV:member-review-mailbox:v1'));
 return crypto.subtle.importKey('raw',material,'AES-GCM',false,['encrypt','decrypt']);
}
export async function rememberVerifiedMailbox(env,id,email,locale){
 if(!enabled(env)||!emailAddress(email))return;
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(id)},await cipherKey(env),encoder.encode(email));
 await env.DB.prepare("INSERT INTO e2e_member_mailboxes(account_id,address_ciphertext,locale) SELECT id,?,? FROM e2e_accounts WHERE id=? AND role='member' AND verified_at IS NOT NULL ON CONFLICT(account_id) DO UPDATE SET address_ciphertext=excluded.address_ciphertext,locale=excluded.locale")
  .bind(encode(iv)+'.'+encode(bytes),mailLocale(locale),id).run();
}
export async function rememberMemberLocale(env,id,locale){
 if(!enabled(env)||!['zh','en','ne'].includes(locale))return;
 await env.DB.prepare('UPDATE e2e_member_mailboxes SET locale=? WHERE account_id=?').bind(locale,id).run();
}
async function recipient(env,id,kind){
 if(kind==='supplement'){
  const open=await env.DB.prepare('SELECT 1 FROM e2e_test_video_supplements WHERE application_id=? AND submitted_at IS NULL').bind(id).first();
  if(!open)return null;
 }
 const row=await env.DB.prepare(
  `SELECT a.id,a.email_fingerprint,m.address_ciphertext FROM e2e_applications p
   JOIN e2e_accounts a ON a.id=p.account_id LEFT JOIN e2e_member_mailboxes m ON m.account_id=a.id
   WHERE p.id=? AND a.role='member' AND a.verified_at IS NOT NULL
   AND ${kind==='rejected'?"p.status='rejected'":"p.status NOT IN ('withdrawn','rejected')"}`
 ).bind(id).first();
 if(!row)return null;
 if(row.address_ciphertext){
  const [iv,ciphertext]=row.address_ciphertext.split('.').map(decode);
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:encoder.encode(row.id)},await cipherKey(env),ciphertext);
  const address=decoder.decode(bytes);
  return emailAddress(address)?address:null;
 }
 // Older entrants have no encrypted mailbox yet. Reuse an address only when
 // its normalized value matches the identity that actually passed OTP.
 const hasContact=await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_muse_audition_details'").first();
 const contact=hasContact?(await env.DB.prepare('SELECT contact_email FROM e2e_muse_audition_details WHERE application_id=?').bind(id).first())?.contact_email:null;
 const candidates=new Set([contact,...String(env.STAGING_ALLOWED_EMAILS||'').split(',')].map(v=>String(v||'').trim().toLowerCase()).filter(emailAddress));
 for(const email of candidates){
  if(row.email_fingerprint===await sign(env,'email:'+email)||row.email_fingerprint===await sign(env,'role-account:member:'+email))return email;
 }
 return null;
}
export async function verifiedMemberEmail(env,id){
 try{return await recipient(env,id,'approved')}catch{return null}
}
async function canInviteNextAudition(env,id,now){
 const closing=env.STAGING_SECOND_AUDITION_CLOSES_AT;
 // The legacy April switch alone does not establish an announced second audition.
 if(env.STAGING_SECOND_AUDITION_ENABLED!=='true'||typeof closing!=='string'||
  !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|\+05:45)$/.test(closing)||
  !(Date.parse(closing)>now*1000)||!registrationWindow(env,now*1000).testSubmissionsAllowed)return false;
 return Boolean(await env.DB.prepare(`SELECT 1 FROM e2e_applications p
  JOIN e2e_test_video_supplements s ON s.application_id=p.id AND s.submitted_at IS NOT NULL
  WHERE p.id=? AND p.round_code='2027-01' AND NOT EXISTS(
   SELECT 1 FROM e2e_applications other WHERE other.account_id=p.account_id
   AND (other.round_code='2027-04' OR other.phase='final'))`).bind(id).first());
}
export async function reviewMailReady(env){
 if(!enabled(env))return false;
 return Boolean(await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_member_review_mail'").first());
}
export async function rejectionMailReady(env){
 if(!enabled(env))return false;
 return Boolean(await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").bind(rejectionMailTable).first());
}
export async function reviewNoticeState(env,id,kind){
 if(!enabled(env))return null;
 try{
  const row=kind==='rejected'
   ?await env.DB.prepare(`SELECT status FROM ${rejectionMailTable} WHERE application_id=?`).bind(id).first()
   :await env.DB.prepare('SELECT status FROM e2e_member_review_mail WHERE application_id=? AND kind=?').bind(id,kind).first();
  return row?.status??'unavailable';
 }catch{return 'unavailable'}
}
export async function drainReviewMail(env,now=Math.floor(Date.now()/1000)){
 if(!enabled(env)||!env.DB||!verifiedResendSender(env)||!mailProviderReady(env))return;
 await drainQueue(env,now,false);
 if(await rejectionMailReady(env))await drainQueue(env,now,true);
}

async function drainQueue(env,now,rejections){
 const db=env.DB,table=rejections?rejectionMailTable:'e2e_member_review_mail';
 const deadline=rejections?'NULL':'deadline';
 const kindFilter=rejections?'':' AND kind=?';
 await db.prepare(`UPDATE ${table} SET status=CASE WHEN ${deadline} IS NOT NULL AND ${deadline}<=? THEN 'expired' ELSE 'failed' END
  WHERE status='queued' AND (queued_at<=? OR (${deadline} IS NOT NULL AND ${deadline}<=?) OR (attempts>=5 AND next_attempt_at<=?))`)
  .bind(now,now-retryWindow,now,now).run();
 const ready=`status='queued' AND attempts<5 AND next_attempt_at<=? AND queued_at>? AND (${deadline} IS NULL OR ${deadline}>?)`;
 const {results}=await db.prepare(`SELECT application_id,${rejections?"'rejected' AS kind":'kind'} FROM ${table}
  WHERE ${ready} ORDER BY next_attempt_at,application_id LIMIT 8`).bind(now,now-retryWindow,now).all();
 for(const {application_id:id,kind} of results){
  // Reserving the next-attempt time is an atomic two-minute lease. An
  // overlapping cron can neither claim the same event nor replace its result.
  const key=rejections?[id]:[id,kind];
  const event=await db.prepare(`UPDATE ${table} SET attempts=attempts+1,next_attempt_at=? WHERE application_id=?${kindFilter}
   AND ${ready} RETURNING locale,attempts,${deadline} AS deadline`)
   .bind(now+120,...key,now,now-retryWindow,now).first();
  if(!event)continue;
  const finish=(state,providerId=null,next=now)=>db.prepare(`UPDATE ${table} SET status=?,provider_id=?,next_attempt_at=?
   WHERE application_id=?${kindFilter} AND attempts=? AND status='queued'`)
   .bind(state,providerId,next,...key,event.attempts).run();
  let address,providerId;
  try{
   address=await recipient(env,id,kind);
   if(address){
    const inviteNextAudition=kind==='rejected'&&await canInviteNextAudition(env,id,now);
    let reasonCode='',reasonNote='';
    if(kind==='rejected'){
     try{
      const audit=await db.prepare(`SELECT diff FROM e2e_staff_audit
       WHERE target_id=? AND action='edit' AND result='success' AND json_extract(diff,'$.status.to')='rejected'
       ORDER BY occurred_at DESC LIMIT 1`).bind(id).first();
      if(audit?.diff){
       const parsed=JSON.parse(audit.diff);
       if(typeof parsed?.reason_code==='string')reasonCode=parsed.reason_code;
       if(typeof parsed?.reason_note==='string')reasonNote=parsed.reason_note;
      }
     }catch{}
    }
    providerId=await sendTestEmail(env,{from:env.STAGING_FROM_EMAIL,to:address,replyTo:env.STAGING_APPLICATION_REPLY_TO,
     ...reviewMail({locale:event.locale,kind,applicationId:id,deadline:event.deadline,inviteNextAudition,reasonCode,reasonNote})},'ghv-review/'+id+'/'+kind);
   }
  }catch{
   const backoff=[60,300,900,1800][event.attempts-1];
   await finish(backoff?'queued':'failed',null,now+(backoff||0));
   continue;
  }
  if(!address)await finish('unavailable');
  else await finish('accepted',providerId);
 }
}
