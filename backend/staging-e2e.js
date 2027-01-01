import {selfCheck} from './organizer-self-check.js';
import {humanSignupSource,publicSignupReady,publicSignupChecklist,reservePublicSend} from './staging-public-signup.js';
import {staffLoginConfig,staffProtection,staffSource,reserveStaffAttempt} from './staging-staff-security.js';
import {passwordModeReady,passwordIdentity,passwordRequest} from './staging-password-auth.js';
import {emailAddress,mailProviderReady,mailSenderReady,sendTestEmail,verifiedResendSender} from './staging-mail.js';
import {siteTrafficStats,trafficOrigin} from './site-traffic.js';
import {sign,rememberVerifiedMailbox,rememberMemberLocale,drainReviewMail} from './member-mail.js';
import {verificationMail,organizerNewEntryMail} from './member-mail-copy.js';
import {validVideoEntryLink} from '../public/performance-link.js';
import {parseFiveDemos,fiveDemoReady,insertFiveDemos,replaceFiveDemos,attachFiveDemos,fiveDemoRehearsal} from './demo-five-2027.js';
import {validSongLanguage} from './song-language.js';
import {handleV2Route} from './staging-v2-flow.js';
import {onlineJudgingPolicy,earlierOnlineJudging,judgingPhaseGuard} from './online-judging-policy.js';
import {parseProfileInput,profileReady,attachProfiles,profileInsert,profileUpsert} from './entrant-profile.js';
import {approvalRequired,approvalSchemaReady,approvalColumn,approvalGuard,pendingGuard} from './test-application-approval.js';
import {parseLocation,entrantLocationsReady,entrantLocationFields,entrantLocationJoin,insertEntrantLocation,updateEntrantLocation} from './entrant-location.js';
import {legacyAffiliationExpression,agePolicyEnabled,maximumBirthDate,parseFrontline2027,frontline2027Ready,frontlineSource,insertFrontline2027,frontlineSelect,frontlineJoin} from './frontline-2027.js';
import {MUSE_FIELDS,museHasFields,parseMuseAudition,museAuditionReady,insertMuseAudition,updateMuseAudition,attachMuseAudition} from './muse-audition.js';
import {handleVideoSupplement,supplementColumns,supplementGuard,supplementJoin,videoSupplementsReady} from './test-video-supplement.js';
import {handleAdminRegistration,handleOrganizerContact,managedEraseAvailable,drainRemovedMemberMedia} from './staging-admin-registration.js';
import {handleCorrectionRoute} from './member-corrections.js';
import {registrationWindow} from './registration-window.js';
import {reentryEnabled,reentrySchema,organizerRecycled,identityMatch,blockingSql,blocked,archiveRecycled,historySql,hasRegistrationHistory} from './registration-reentry.js';
import {handleStreamTestIntake,streamMemberReady,streamV2Ready,streamSupplementReady} from './stream-intake-route-TEST.js';
import {prepareStreamSubmission,streamPlaybackReceipt,externalStreamLink,streamPlaybackURL} from './stream-submission-TEST.js';
import {makeStreamTestAdapter} from './stream-provider-TEST.js';
import {staffVideoDiagnostics,describeVideo} from './stream-video-diagnostics-TEST.js';
import {buildOrganizerPaidServicesReport} from './organizer-paid-services.js';
import {buildOrganizerMonitorReport} from './organizer-monitor.js';
import {publicAnnouncements,publicRegistrationStats} from './january-demo-test.js';
/* Golden Himal Voice: real D1-backed, test-only acceptance API.
 * Invited staff and an opt-in, protected self-service path for test singers.
 * No official entries, actual payments, or exposed R2 URLs.
 */
const COOKIE='__Host-ghv-e2e';
const STAFF_COOKIE='__Host-ghv-staff';
const MAX_AGE=7*24*3600;
const STAFF_MAX_AGE=30*24*3600;
const STAFF_REFRESH_THRESHOLD=25*24*3600;
const isStaffRole=role=>role==='organizer'||role==='reviewer';
const NOW=()=>Math.floor(Date.now()/1000);
const otpTrace=(stage)=>console.info(JSON.stringify({event:'staging_otp_flow',stage}));
const secureHeaders={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin'};
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{...secureHeaders,...headers}});
const deny=(code,status=400)=>json({ok:false,error:code},status);
const uuid=()=>crypto.randomUUID();
const encode=u=>Array.from(u,b=>b.toString(16).padStart(2,'0')).join('');
const random=()=>crypto.getRandomValues(new Uint8Array(32));
const norm=s=>String(s||'').trim().toLowerCase();
function emails(env,name){return String(env[name]||'').split(',').map(norm).filter(Boolean)}
function hint(email){const [name,domain]=email.split('@');return (name.slice(0,2)||'*')+'***@'+domain}
function emailAllowed(email,env,role){
 const list=emails(env,role==='organizer'?'STAGING_ORGANIZER_EMAILS':role==='reviewer'?'STAGING_REVIEWER_EMAILS':'STAGING_ALLOWED_EMAILS');
 return list.includes(email);
}
const ROLES=['member','reviewer','organizer'];
function grantedRoles(email,env){return ROLES.filter(role=>emailAllowed(email,env,role))}
// account() has already verified the server session and member identity proof.
// Public/password members deliberately have no recovered allowlisted email.
// Their own private form uses the same storage gate, never the staff invite list.
const memberContactReady=(env,actor)=>actor.role==='member'&&museAuditionReady(env);
async function emailForFingerprint(env,fingerprint,role){
 const list=emails(env,role==='organizer'?'STAGING_ORGANIZER_EMAILS':role==='reviewer'?'STAGING_REVIEWER_EMAILS':'STAGING_ALLOWED_EMAILS');
 for(const email of list){
  if(fingerprint===await sign(env,'email:'+email)||fingerprint===await sign(env,'role-account:'+role+':'+email))return email;
 }
 return null;
}
async function roleAccount(env,email,role){
 // Preserve legacy IDs (and applications/scores). Extra roles get separate,
 // deterministic HMAC identities; no schema change or account-role overwrite.
 const legacy=await sign(env,'email:'+email);
 const scoped=await sign(env,'role-account:'+role+':'+email);
 const existing=await env.DB.prepare('SELECT id,role FROM e2e_accounts WHERE email_fingerprint=?').bind(scoped).first();
 if(existing?.role===role)return existing;
 let a=await env.DB.prepare('SELECT id,role FROM e2e_accounts WHERE email_fingerprint=?').bind(legacy).first();
 if(a?.role===role)return a;
 const fingerprint=a?scoped:legacy;
 await env.DB.prepare('INSERT OR IGNORE INTO e2e_accounts(id,email_fingerprint,email_hint,role,verified_at,created_at) VALUES(?,?,?,?,?,?)')
  .bind(uuid(),fingerprint,'verified-test-mailbox',role,NOW(),NOW()).run();
 a=await env.DB.prepare('SELECT id,role FROM e2e_accounts WHERE email_fingerprint=?').bind(fingerprint).first();
 // Another role may have claimed the legacy row concurrently.
 if(a?.role!==role&&fingerprint===legacy)return roleAccount(env,email,role);
 return a?.role===role?a:null;
}
const sessionLabel=(env,role)=>staffProtection(env,role)?'staff-session:':'session:';
const challengeLabel=(env,role)=>staffProtection(env,role)?'staff-challenge:':'challenge:';
async function newSession(env,a){
 const token=encode(random()),sessionHash=await sign(env,sessionLabel(env,a.role)+token);
 const ttl=isStaffRole(a.role)?STAFF_MAX_AGE:MAX_AGE;
 await env.DB.prepare('INSERT INTO e2e_sessions(session_fingerprint,account_id,expires_at,created_at) VALUES(?,?,?,?)')
  .bind(sessionHash,a.id,NOW()+ttl,NOW()).run();
 return token;
}
function publicAccount(a,env){return {id:a.id,role:a.role,available_roles:a.email?grantedRoles(a.email,env):['member']}}
async function ownsApplication(env,a,ownerId){
 if(a.usernameAccount)return a.id===ownerId;
 const owner=await env.DB.prepare('SELECT email_fingerprint FROM e2e_accounts WHERE id=?').bind(ownerId).first();
 if(!owner)return false;
 return owner.email_fingerprint===await sign(env,'email:'+a.email)||owner.email_fingerprint===await sign(env,'role-account:member:'+a.email);
}
function configured(env){
 return env.STAGING_E2E_ENABLED==='true'&&env.DB&&
 typeof env.STAGING_IDENTITY_SECRET==='string'&&env.STAGING_IDENTITY_SECRET.length>=32&&
 ((mailProviderReady(env)&&mailSenderReady(env)&&
   (env.STAGING_PUBLIC_SIGNUP_ENABLED==='true'||emails(env,'STAGING_ALLOWED_EMAILS').length>0||
    emails(env,'STAGING_ORGANIZER_EMAILS').length>0||emails(env,'STAGING_REVIEWER_EMAILS').length>0))||
  env.STAGING_PASSWORD_SIGNUP_ENABLED==='true');
}
function cookie(token,age=MAX_AGE,name=COOKIE){return name+'='+token+'; Path=/; Max-Age='+age+'; HttpOnly; Secure; SameSite=Lax'}
const sessionCookie=(role,token,age)=>cookie(token,age??(isStaffRole(role)?STAFF_MAX_AGE:MAX_AGE),isStaffRole(role)?STAFF_COOKIE:COOKIE);
function readCookie(request,name){
 const match=request.headers.get('cookie')?.match(new RegExp('(?:^|;\\s*)'+name+'=([a-f0-9]{64})(?:;|$)'));
 return match?match[1]:null;
}
const STAFF_ONLY_PATHS=new Set(['/api/e2e/score','/api/e2e/january-video-score','/api/e2e/january-test-roster','/api/e2e/approve-test-application','/api/e2e/reject-test-application','/api/e2e/request-video-supplement','/api/e2e/decide-member-correction','/api/e2e/demo-download','/api/e2e/switch-role']);
const MEMBER_ONLY_PATHS=new Set(['/api/e2e/applications','/api/e2e/update-application','/api/e2e/delete-application','/api/e2e/mock-payment','/api/e2e/demo-upload','/api/e2e/submit-video-supplement','/api/e2e/withdraw-entry','/api/e2e/close-my-account','/api/e2e/delete-my-data','/api/e2e/stream-intake-test','/api/e2e/member-corrections','/api/e2e/request-member-correction']);
function requestScope(pathname){
 if(pathname.startsWith('/api/e2e/organizer-')||pathname.startsWith('/api/e2e/reviewer-')||STAFF_ONLY_PATHS.has(pathname))return 'staff';
 if(MEMBER_ONLY_PATHS.has(pathname))return 'member';
 return null;
}
async function bodyJSON(request,max=2600){
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return null;
 if(Number(request.headers.get('content-length')||0)>max)return null;
 const raw=await request.text();if(raw.length>max)return null;
 try{const value=JSON.parse(raw);return value&&typeof value==='object'&&!Array.isArray(value)?value:null}catch{return null}
}
async function resolveCookieAccount(env,token,cookieName){
 if(!token)return null;
 const fingerprint=await sign(env,'session:'+token);
 const staffFingerprint=env.STAGING_STAFF_TURNSTILE_REQUIRED==='true'?await sign(env,'staff-session:'+token):fingerprint;
 const a=await env.DB.prepare('SELECT a.id,a.role,a.email_fingerprint,s.session_fingerprint,s.expires_at AS session_expires_at FROM e2e_sessions s JOIN e2e_accounts a ON a.id=s.account_id WHERE s.session_fingerprint IN (?,?) AND s.expires_at>?').bind(fingerprint,staffFingerprint,NOW()).first();
 if(!a||!ROLES.includes(a.role))return null;
 if(a.session_fingerprint!==(staffProtection(env,a.role)?staffFingerprint:fingerprint))return null;
 const base={id:a.id,role:a.role,sessionExpiresAt:Number(a.session_expires_at),sessionFingerprint:a.session_fingerprint,token,cookieName};
 const email=await emailForFingerprint(env,a.email_fingerprint,a.role);
 if(email)return {...base,email};
 if(a.role==='member'&&await passwordIdentity(env,a.id))return {...base,usernameAccount:true};
 if(a.role!=='member'||!await publicSignupReady(env))return null;
 const proof=await env.DB.prepare('SELECT mailbox_fingerprint FROM e2e_public_signup_accounts WHERE account_id=?').bind(a.id).first();
 return proof?{...base,mailboxFingerprint:proof.mailbox_fingerprint}:null;
}
async function account(request,env,scope=null,strictScope=false){
 const staffToken=readCookie(request,STAFF_COOKIE);
 const memberToken=readCookie(request,COOKIE);
 if(scope==='member'){
  const m=await resolveCookieAccount(env,memberToken,COOKIE);
  if(!m)return null;
  if(strictScope&&m.role!=='member')return null;
  return m;
 }
 if(scope==='staff'){
  const s=await resolveCookieAccount(env,staffToken,STAFF_COOKIE);
  if(s)return s;
  const legacy=await resolveCookieAccount(env,memberToken,COOKIE);
  if(!legacy)return null;
  if(strictScope&&legacy.role==='member')return null;
  return legacy;
 }
 const primary=await resolveCookieAccount(env,memberToken,COOKIE);
 if(primary)return primary;
 return resolveCookieAccount(env,staffToken,STAFF_COOKIE);
}
const sameOrigin=request=>request.headers.get('Origin')===new URL(request.url).origin;
function requireRole(a,role){return a&&a.role===role}
function selectApplication(db,id,userId){
 return db.prepare('SELECT * FROM e2e_applications WHERE id=? AND account_id=?').bind(id,userId).first();
}
const codeRequested=id=>json({ok:true,challenge_id:id,request_ref:id.slice(0,8),resend_after:60,message:'Check your test mailbox. Code expires in 10 minutes.'});
async function requestCode(request,env){
 const b=await bodyJSON(request);if(!b)return deny('invalid_json');
 const email=norm(b.email);
 const role=b.role==='staff'?(emailAllowed(email,env,'organizer')?'organizer':'reviewer'):(ROLES.includes(b.role)?b.role:'member');
 if(!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(email)||email.length>250)return deny('invalid_email');
 const invited=emailAllowed(email,env,role);
 const publicTest=!invited&&role==='member'&&await publicSignupReady(env);
 const closedPhase=registrationWindow(env).phase==='closed';
 const existingMember=role==='member'&&!invited&&closedPhase&&Boolean(await env.DB.prepare("SELECT 1 FROM e2e_accounts WHERE role='member' AND verified_at IS NOT NULL AND email_fingerprint IN (?,?) LIMIT 1").bind(await sign(env,'email:'+email),await sign(env,'role-account:member:'+email)).first());
 if(!invited&&role==='member'&&!registrationWindow(env).testSubmissionsAllowed&&!existingMember)return deny('registration_window_closed',403);
 const staffProtected=staffProtection(env,role);
 if(staffProtected){
  const config=await staffLoginConfig(env);
  if(!config.siteKey)return deny('staff_human_check_unavailable',503);
  const source=staffSource(request);
  if(!source)return deny('human_check_required',403);
  const allowed=await reserveStaffAttempt(env.DB,'request',await sign(env,'staff-source:'+source),NOW());
  if(!allowed)return deny('too_many_code_requests',429);
  if(!await humanSignupSource(request,env,b.turnstile_token,'ghv_staff_login'))return deny('human_check_required',403);
 }
 if(!invited&&!publicTest)return deny('not_on_test_allowlist',403);
 if(publicTest&&!emailAddress(email))return deny('invalid_email');
 let source;
 if(publicTest){
  source=await humanSignupSource(request,env,b.turnstile_token);
  if(!source)return deny('human_check_required',403);
 }
 otpTrace(publicTest?'human_check_passed':'allowlist_passed');
 const fingerprint=await sign(env,'email:'+email);
 const period=NOW()-600;
 const recent=await env.DB.prepare('SELECT COUNT(*) AS n FROM e2e_email_challenges WHERE email_fingerprint=? AND created_at>?').bind(fingerprint,period).first();
 if(Number(recent?.n||0)>=3)return deny('too_many_code_requests',429);
 const id=uuid(),digits=new Uint32Array(1);
 do{crypto.getRandomValues(digits)}while(digits[0]>=4294000000);
 const code=String(digits[0]%1000000).padStart(6,'0');
 if(source&&!await reservePublicSend(env.DB,id,await sign(env,'signup-source:'+source),NOW(),env))
  return deny('too_many_code_requests',429);
 const hashed=await sign(env,challengeLabel(env,role)+id+':'+code);
 // D1 executes this single write atomically: parallel requests may all pass
 // the early read, but only three may reserve a send slot across all roles.
 const reserved=await env.DB.prepare('INSERT INTO e2e_email_challenges(id,email_fingerprint,code_fingerprint,kind,expires_at,created_at) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM e2e_email_challenges WHERE email_fingerprint=? AND created_at>?)<3')
 .bind(id,fingerprint,hashed,role,NOW()+600,NOW(),fingerprint,period).run();
 if(!reserved.meta?.changes)return deny('too_many_code_requests',429);
 otpTrace('challenge_saved');
 try{
  await sendTestEmail(env,{from:env.STAGING_FROM_EMAIL,to:email,
   ...verificationMail({locale:role==='member'?b.locale:'en',code,ref:id.slice(0,8),role})});
  otpTrace('provider_accepted');
 }catch{
  otpTrace('send_failed');
  await env.DB.prepare('UPDATE e2e_email_challenges SET used_at=? WHERE id=?').bind(NOW(),id).run();
  return deny('test_email_service_unavailable',503)
 }
 return codeRequested(id);
}
async function verifyCode(request,env){
 const b=await bodyJSON(request);if(!b||!/^\d{6}$/.test(String(b.code||''))||!/^[-a-f0-9]{36}$/i.test(String(b.challenge_id||'')))return deny('invalid_challenge');
 const challenge=await env.DB.prepare('SELECT * FROM e2e_email_challenges WHERE id=?').bind(b.challenge_id).first();
 if(!challenge||challenge.used_at||challenge.expires_at<=NOW()||challenge.attempts>=5)return deny('expired_or_invalid_code',401);
 if(staffProtection(env,challenge.kind)){
  const source=staffSource(request);
  if(!source)return deny('expired_or_invalid_code',401);
  if(!await reserveStaffAttempt(env.DB,'verify',await sign(env,'staff-source:'+source),NOW()))return deny('too_many_code_requests',429);
 }
 const attempt=await env.DB.prepare('UPDATE e2e_email_challenges SET attempts=attempts+1 WHERE id=? AND used_at IS NULL AND expires_at>? AND attempts<5').bind(challenge.id,NOW()).run();
 // Attempts can race: only a successfully incremented slot may test a code.
 if(!attempt.meta?.changes)return deny('expired_or_invalid_code',401);
 const hash=await sign(env,challengeLabel(env,challenge.kind)+challenge.id+':'+b.code);
 if(hash!==challenge.code_fingerprint)return deny('expired_or_invalid_code',401);
 if(!ROLES.includes(challenge.kind))return deny('not_on_test_allowlist',403);
 const invitedEmail=await emailForFingerprint(env,challenge.email_fingerprint,challenge.kind);
 let email=invitedEmail;
 if(!email){
  if(challenge.kind!=='member'||!await publicSignupReady(env))return deny('not_on_test_allowlist',403);
  email=norm(b.email);
  if(email.length>250||!emailAddress(email)||await sign(env,'email:'+email)!==challenge.email_fingerprint)
   return deny('expired_or_invalid_code',401);
  const reserved=await env.DB.prepare('SELECT challenge_id FROM e2e_public_signup_attempts WHERE challenge_id=?').bind(challenge.id).first();
  if(!reserved)return deny('not_on_test_allowlist',403);
 }
 const used=await env.DB.prepare('UPDATE e2e_email_challenges SET used_at=? WHERE id=? AND used_at IS NULL AND expires_at>? AND attempts<=5').bind(NOW(),challenge.id,NOW()).run();
 if(!used.meta?.changes)return deny('expired_or_invalid_code',401);
 const a=await roleAccount(env,email,challenge.kind);
 if(!a)return deny('wrong_account_role',403);
 if(!invitedEmail){
  await env.DB.prepare('INSERT OR IGNORE INTO e2e_public_signup_accounts(account_id,mailbox_fingerprint) VALUES(?,?)')
   .bind(a.id,challenge.email_fingerprint).run();
 }
 if(a.role==='member'){
  try{await rememberVerifiedMailbox(env,a.id,email,b.locale)}
  catch{otpTrace('review_mailbox_storage_unavailable')}
 }
 const token=await newSession(env,a);
 return json({ok:true,role:a.role,account_id:a.id,available_roles:publicAccount({...a,email:invitedEmail},env).available_roles},200, {'Set-Cookie':sessionCookie(a.role,token)});
}
async function switchRole(request,env,a){
 const b=await bodyJSON(request);
 if(!b||!ROLES.includes(b.role))return deny('invalid_role');
 if(!a.email||!emailAllowed(a.email,env,b.role))return deny('not_on_test_allowlist',403);
 if(a.role==='member'&&staffProtection(env,b.role))return deny('staff_reauthentication_required',403);
 const target=await roleAccount(env,a.email,b.role);
 if(!target)return deny('wrong_account_role',403);
 const token=await newSession(env,target);
 await logout(request,env,a);
 return json({ok:true,account:publicAccount({...target,email:a.email},env),testOnly:true},200,{'Set-Cookie':sessionCookie(target.role,token)});
}
async function logout(request,env,a){
 const fingerprint=a?.sessionFingerprint;
 if(fingerprint)await env.DB.prepare('DELETE FROM e2e_sessions WHERE session_fingerprint=?').bind(fingerprint).run();
 return json({ok:true},200,{'Set-Cookie':cookie('',0,a?.cookieName||COOKIE)});
}
// Self-deletion and correction are independent permissions. The 48-hour
// supplement deadline limits correction submissions, not voluntary withdrawal.
async function memberDeletionPolicy(env){
 const managed=await managedEraseAvailable(env.DB);
 const modern=Boolean(await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_demo_2027_scores'").first());
 const approvals=approvalRequired(env)||await approvalSchemaReady(env);
 const guard=alias=>`${alias}.phase='demo' AND ${alias}.status='submitted' AND ${alias}.payment_status='unpaid'
 AND ${alias}.media_key IS NULL AND ${alias}.eligibility_key IS NULL AND ${alias}.receipt_key IS NULL
 AND NOT EXISTS(SELECT 1 FROM e2e_judge_scores s WHERE s.application_id=${alias}.id)
 AND NOT EXISTS(SELECT 1 FROM e2e_live_scores s WHERE s.application_id=${alias}.id)
 AND NOT EXISTS(SELECT 1 FROM e2e_promotion_events s WHERE s.application_id=${alias}.id)
 ${modern?` AND NOT EXISTS(SELECT 1 FROM e2e_demo_2027_scores s WHERE s.application_id=${alias}.id)`:''}
 ${managed?` AND EXISTS(SELECT 1 FROM e2e_admin_registrations r WHERE r.id=${alias}.id AND r.state='active' AND r.protected=0)`:''}
 ${pendingGuard(approvals,alias)}`;
 return {managed,guard};
}
async function applications(a,env,supplements){
 const approval=approvalRequired(env);
 const locations=await entrantLocationsReady(env.DB);
 const frontlineReady=await frontline2027Ready(env.DB);
 const source=frontlineReady?await frontlineSource(env.DB):undefined;
 const deletion=await memberDeletionPolicy(env);
 const reentry=reentryEnabled(env)&&await reentrySchema(env.DB);
 const withdrawalColumns=deletion.managed?`, CASE WHEN EXISTS(SELECT 1 FROM e2e_staff_audit e WHERE e.target_id=p.id AND e.actor_role='member' AND e.result='success' AND json_extract(e.diff,'$.member_withdrawal')=1) THEN 1 ELSE 0 END AS member_withdrawn`:'';
 const rows=await env.DB.prepare(`SELECT p.id,p.round_code,p.category,${entrantLocationFields(locations)},p.location_basis,p.affiliation,p.stage_name,p.song_title,p.original_artist,p.song_language,p.song_key,p.demo_url${frontlineSelect(frontlineReady)},
 p.media_key IS NOT NULL AS has_uploaded_file,p.eligibility_key IS NOT NULL AS has_eligibility_file,p.receipt_key IS NOT NULL AS has_receipt_file,
 p.phase,p.status,p.payment_status,p.created_at,p.updated_at,
 CASE WHEN p.phase='demo' AND p.status IN ('submitted','under_review') AND p.payment_status IN ('unpaid','simulated_paid')
 AND NOT EXISTS(SELECT 1 FROM e2e_judge_scores s WHERE s.application_id=p.id)
 AND NOT EXISTS(SELECT 1 FROM e2e_live_scores s WHERE s.application_id=p.id)
 AND NOT EXISTS(SELECT 1 FROM e2e_promotion_events s WHERE s.application_id=p.id)${pendingGuard(approval,'p')}${supplementGuard(supplements,'p')}
 THEN 1 ELSE 0 END AS can_edit, CASE WHEN ${reentry?'0':deletion.guard('p')} THEN 1 ELSE 0 END AS can_delete${approvalColumn(approval)}${supplementColumns(supplements)}${withdrawalColumns}
 FROM e2e_applications p${entrantLocationJoin(locations)}${frontlineJoin(frontlineReady,source)}${supplementJoin(supplements)} WHERE p.account_id=?${reentry?` AND NOT (${organizerRecycled('p')})`:''} ORDER BY p.created_at DESC,p.round_code DESC`).bind(a.id).all();
 const entries=rows.results||[];
 const protectedAccount=deletion.managed&&Boolean(await env.DB.prepare(`SELECT 1 FROM e2e_admin_registrations r JOIN e2e_applications p ON p.id=r.id WHERE p.account_id=? AND (${reentry?'1=1':"r.state<>'active' OR r.protected=1"}) LIMIT 1`).bind(a.id).first());
 // April is a separately released TEST window, never auto-opened simply because January was saved.
 const nextRound=env.STAGING_SECOND_AUDITION_ENABLED==='true'&&entries.some(row=>row.round_code==='2027-01')&&
  !entries.some(row=>row.round_code==='2027-04'||row.phase==='final')?'2027-04':null;
 const decorated=await attachProfiles(env,entries);
 const personal=a.role==='member'?await attachMuseAudition(env,decorated):decorated;
 const withDemos=a.role==='member'?await attachFiveDemos(env,personal):personal;
 try{
  const rosters=(await env.DB.prepare('SELECT region,roster,published_at FROM e2e_january_demo_test_rosters').all()).results||[];
  if(rosters.length&&withDemos.length){
   const hasControls=Boolean(await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_registration_controls'").first());
   const liveSql=hasControls
    ?`SELECT p.id FROM e2e_applications p LEFT JOIN e2e_registration_controls c ON c.application_id=p.id JOIN json_each(?) j ON p.id=json_extract(j.value,'$.application_id') WHERE p.status NOT IN ('withdrawn','rejected') AND (c.state IS NULL OR c.state='active')`
    :`SELECT p.id FROM e2e_applications p JOIN json_each(?) j ON p.id=json_extract(j.value,'$.application_id') WHERE p.status NOT IN ('withdrawn','rejected')`;
   const advMap=new Map();
   const publishedRegions=new Map();
   for(const r of rosters){
    const liveRows=(await env.DB.prepare(liveSql).bind(r.roster||'[]').all()).results||[];
    if(!liveRows.length)continue;
    const regionKey=String(r.region);
    const pubAt=Number(r.published_at||0);
    publishedRegions.set(regionKey,pubAt);
    for(const lr of liveRows){
     if(lr?.id)advMap.set(String(lr.id),{region:regionKey,published_at:pubAt});
    }
   }
   const isOfficial=env.GHV_REGISTRATION_WINDOW_MODE==='official';
   const scoredIds=new Set();
   if(!isOfficial&&publishedRegions.size){
    try{
     const appIds=withDemos.map(e=>String(e.id)).filter(Boolean);
     if(appIds.length){
      const scoredRows=(await env.DB.prepare(`SELECT DISTINCT application_id FROM e2e_demo_2027_scores WHERE application_id IN (${appIds.map(()=>'?').join(',')})`).bind(...appIds).all()).results||[];
      for(const sr of scoredRows)if(sr?.application_id)scoredIds.add(String(sr.application_id));
     }
    }catch{}
   }
   for(const entry of withDemos){
    const idKey=String(entry.id);
    const hit=advMap.get(idKey);
    if(hit&&entry.status!=='withdrawn'&&!entry.member_withdrawn){
     entry.advanced_round1=true;
     entry.advanced_region=hit.region;
     entry.advanced_at=hit.published_at;
    }else if(entry.round_code==='2027-01'&&entry.approval_state==='approved'&&entry.status!=='withdrawn'&&entry.status!=='rejected'&&!entry.member_withdrawn&&entry.competition_region&&publishedRegions.has(String(entry.competition_region))){
     const pubAt=publishedRegions.get(String(entry.competition_region));
     if(isOfficial||(scoredIds.has(idKey)&&Number(entry.created_at||0)<=pubAt)){
      entry.audition_result='not_selected';
      entry.roster_published_at=pubAt;
     }
    }
   }
  }
 }catch{}
 return json({ok:true,account:{id:a.id,role:a.role},applications:withDemos,next_audition_round:nextRound,member_withdrawal_enabled:deletion.managed,account_erase_allowed:!protectedAccount&&!(reentry&&await hasRegistrationHistory(env.DB,a.id)),organizer_reentry_enabled:reentry,testOnly:true});
}
async function notifyOrganizersNewEntry(env,entry){
 if(!verifiedResendSender(env)||!mailProviderReady(env))return;
 const custom=emails(env,'STAGING_SUBMISSION_NOTIFY_EMAILS');
 const rawList=custom.length?custom:[...emails(env,'STAGING_ORGANIZER_EMAILS'),String(env.STAGING_APPLICATION_REPLY_TO||'').trim().toLowerCase()];
 const recipients=[...new Set(rawList.filter(emailAddress))];
 if(!recipients.length)return;
 const mail=organizerNewEntryMail(entry);
 for(let i=0;i<recipients.length;i++){
  try{
   await sendTestEmail(env,{
    from:env.STAGING_FROM_EMAIL,to:recipients[i],
    replyTo:emailAddress(entry.contactEmail)?entry.contactEmail:env.STAGING_APPLICATION_REPLY_TO,
    ...mail
   },'ghv-new-entry/'+entry.applicationId+'/'+i);
  }catch{}
 }
}
async function submitApplication(request,env,a,ctx){
 if(!requireRole(a,'member'))return deny('member_only',403);
 if(!registrationWindow(env).testSubmissionsAllowed)return deny('registration_window_closed',403);
 const b=await bodyJSON(request,13500);if(!b)return deny('invalid_json');
 const reentry=reentryEnabled(env);
 if(reentry&&(!await reentrySchema(env.DB)||typeof env.DB.batch!=='function'))return deny('registration_reentry_unavailable',503);
 const ignoreRecycled=reentry?` AND NOT (${organizerRecycled('p')})`:'';
 if(!['2027-01','2027-04'].includes(b.round_code))return deny('invalid_audition_window');
 if(b.round_code==='2027-04'){
  if(env.STAGING_SECOND_AUDITION_ENABLED!=='true')return deny('second_audition_not_open',409);
  const january=await env.DB.prepare(`SELECT p.id FROM e2e_applications p WHERE p.account_id=? AND p.round_code='2027-01'${ignoreRecycled} LIMIT 1`).bind(a.id).first();
  if(!january)return deny('january_entry_required',409);
 }
 const age=agePolicyEnabled(env)&&b.round_code==='2027-01';
 if(!age&&!['university','community'].includes(b.category))return deny('invalid_category');
 const frontline=parseFrontline2027(b,{age});
 if(frontline.error)return deny(frontline.error,frontline.status);
 if(frontline.entry&&!await frontline2027Ready(env.DB))return deny('frontline_2027_registration_unavailable',503);
 const source=frontline.entry?await frontlineSource(env.DB):null;
 if(age&&(source!=='e2e_frontline_registration_all'||!await entrantLocationsReady(env.DB)||!await memberContactReady(env,a)))return deny('frontline_2027_registration_unavailable',503);
 const priorRegion=frontline.entry
  ?await env.DB.prepare(`SELECT f.competition_region FROM ${source} f
     JOIN e2e_applications p ON p.id=f.application_id
     WHERE p.account_id=?${ignoreRecycled} LIMIT 1`).bind(a.id).first()
  :null;
 if(priorRegion&&priorRegion.competition_region!==frontline.entry.competition_region)
  return deny('competition_region_locked',409);

 const location=parseLocation(age?{...b,location_detail:b.location_detail??''}:b);
 if(location.error)return deny(location.error,location.status);
 if(age&&!location.location)return deny('invalid_location_detail',422);
 if(location.location&&!await entrantLocationsReady(env.DB))return deny('location_storage_unavailable',503);
 if(!['residence','study','work'].includes(b.location_basis))return deny('invalid_location_basis');
 // 2027-01 frontline: ONE competition group. Degree status is eligibility,
 // not an 18+ community/college category. Legacy TEST keeps its old checks.
 if(!frontline.entry){
  if(b.category==='community'&&b.adult_confirmed!==true)return deny('community_age_confirmation_required',422);
  if(b.category==='university'&&b.student_confirmed!==true)return deny('university_student_confirmation_required',422);
 }
 if(b.no_exclusive_contract!==true)return deny('contract_declaration_required',422);
 if(Object.hasOwn(b,'nonreligious_song_ack')&&b.nonreligious_song_ack!==true)return deny('song_policy_declaration_required',422);
 // A self-declared filming checklist is not automatic inspection of an external video.
 if(Object.hasOwn(b,'video_confirmed')&&b.video_confirmed!==true)return deny('video_self_recording_confirmation_required',422);
 const fields=['stage_name','affiliation','song_title','original_artist','song_language','song_key'];
 const values=fields.map(k=>age&&k==='affiliation'?'':(k==='song_key'?(String(b[k]||'').trim()||'Unknown'):String(b[k]||'').trim()));
 // A performance name may legitimately be one character. It is a display name,
 // not a credential; the verified member session determines ownership.
 if(values.some((x,i)=>(!age||fields[i]!=='affiliation')&&(x.length<1||x.length>100)))return deny('missing_song_or_identity_test_fields',422);
 if(!validSongLanguage(values[4]))return deny('invalid_song_language',422);
 const id=uuid(),now=NOW();
 const stream=await prepareStreamSubmission({env,actor:a,body:b,application:id,origin:new URL(request.url).origin});
 if(stream.error)return deny(stream.error,422);
 const url=String(b.demo_url||'').trim();
 if((env.STAGING_SUBMISSION_MODE==='links'&&!url)||(url&&!validVideoEntryLink(url)))return deny('invalid_demo_url',422);
 const five=parseFiveDemos(b,validVideoEntryLink);
 if(five.error)return deny(five.error,422);
 if(five.entries&&fiveDemoRehearsal(env)&&b.round_code!=='2027-01')return deny('five_demo_round_unavailable',422);
 if(five.entries&&!await fiveDemoReady(env))return deny('five_demo_not_enabled',503);
 const parsed=parseProfileInput(b);
 if(parsed.error)return deny(parsed.error,422);
 const profile=parsed.profile;
 if(profile&&!(await profileReady(env)))return deny('profile_not_enabled',503);
 const museReady=await memberContactReady(env,a);
 if(museHasFields(b)&&!museReady)return deny('muse_fields_not_enabled',503);
 const muse=museReady&&(frontline.entry||museHasFields(b))?parseMuseAudition(b):{profile:null};
 if(muse.error)return json({ok:false,error:muse.error,...(muse.field?{field:muse.field}:{})},422);
 const match=reentry?await identityMatch(env.DB,env,a,muse.profile?.contact_email):null;
 if(reentry&&await blocked(env.DB,b.round_code,match))return deny('duplicate_round',409);
 if(registrationWindow(env).officialMode&&env.GHV_OFFICIAL_SINGLE_DB!=='true'){
  // The TEST store is frozen for admissions when official mode is selected.
  const legacy=env.TEST_REENTRY_DB;
  if(!legacy||!await reentrySchema(legacy))return deny('registration_reentry_unavailable',503);
  if(!a.email&&!a.mailboxFingerprint&&!muse.profile?.contact_email)return deny('registration_email_required',422);
  if(await blocked(legacy,b.round_code,await identityMatch(legacy,env,a,muse.profile?.contact_email)))return deny('duplicate_round',409);
 }
 const prior=await env.DB.prepare(`SELECT category,phase FROM e2e_applications p WHERE p.account_id=?${ignoreRecycled} LIMIT 1`).bind(a.id).first();
 const category=age?(prior?.category||'community'):b.category;
 if(prior&&prior.category!==category)return deny('annual_category_locked',409);
 const finalist=await env.DB.prepare(`SELECT p.id FROM e2e_applications p WHERE p.account_id=? AND p.phase='final'${ignoreRecycled} LIMIT 1`).bind(a.id).first();
 if(finalist)return deny('already_finalist',409);
 try{
  const createApp=env.DB.prepare(`INSERT INTO e2e_applications(id,account_id,round_code,category,province,location_basis,affiliation,stage_name,song_title,original_artist,song_language,song_key,demo_url,created_at,updated_at) VALUES(?,${reentry?`CASE WHEN EXISTS(${blockingSql(match)}) THEN NULL ELSE ? END`:'?'},?,?,?,?,?,?,?,?,?,?,?,?,?)`)
   .bind(id,...(reentry?[b.round_code,...match.params]:[]),a.id,b.round_code,category,location.legacyProvince,b.location_basis,...values.slice(1,2),values[0],...values.slice(2),url||null,now,now);
  // Save the actual province and optional profile in the same transaction as the entry.
  if(reentry||profile||location.location||frontline.entry||muse.profile||five.entries||stream.statements.length){
   if(typeof env.DB.batch!=='function')return deny('frontline_transaction_unavailable',503);
   const statements=[...(reentry?await archiveRecycled(env.DB,a.id,b.round_code,now,uuid()):[]),createApp,...stream.statements];
   if(reentry&&match.hashes.length)statements.push(env.DB.prepare("INSERT INTO e2e_staff_audit(id,actor_id,actor_role,target_id,action,result,occurred_at,diff) VALUES(?,?,'member',?,'edit','success',?,?)").bind(uuid(),a.id,id,now,JSON.stringify({registration_identity:match.hashes})));
   if(profile)statements.push(profileInsert(env.DB,id,profile,now));
   if(location.location)statements.push(insertEntrantLocation(env.DB,id,location.location));
   if(frontline.entry)statements.push(insertFrontline2027(env.DB,id,frontline.entry,now));
   if(muse.profile)statements.push(insertMuseAudition(env.DB,id,muse.profile,now));
   if(five.entries)statements.push(...insertFiveDemos(env.DB,id,five.entries,now));
   await env.DB.batch(statements);
  }else await createApp.run();
 }catch{
  // The unique application key still decides simultaneous requests. A fresh
  // read distinguishes a duplicate from a failed transaction or unavailable D1.
  const existing=await env.DB.prepare('SELECT id FROM e2e_applications WHERE account_id=? AND round_code=?').bind(a.id,b.round_code).first();
  if(existing||reentry&&await blocked(env.DB,b.round_code,match))return deny('duplicate_round',409);
  return deny(frontline.entry?'frontline_database_error':profile?'profile_database_error':'duplicate_round_or_database_rejected',frontline.entry||profile?503:409);
 }
 if(['zh','en','ne'].includes(b.locale)){try{await rememberMemberLocale(env,a.id,b.locale)}catch{}}
 if(typeof ctx?.waitUntil==='function'){
  const locParts=[location.location?.province||location.legacyProvince,location.location?.location_detail,muse.profile?.city,muse.profile?.street_address].filter(Boolean);
  const demoEntries=five.entries?.length
   ?five.entries.map(e=>({position:e.position,song_title:e.song_title,original_artist:e.original_artist,song_language:e.song_language,song_key:e.song_key,demo_url:e.demo_url||'',directStream:!e.demo_url&&stream.statements.length>0}))
   :[{position:1,song_title:values[2],original_artist:values[3],song_language:values[4],song_key:values[5],demo_url:url||'',directStream:!url&&stream.statements.length>0}];
  ctx.waitUntil(notifyOrganizersNewEntry(env,{
   applicationId:id,submittedAt:now,region:frontline.entry?.competition_region||'',
   stageName:values[0],fullName:muse.profile?.full_name||'',birthDate:frontline.entry?.birth_date||'',
   contactPhone:muse.profile?.contact_phone||'',contactEmail:muse.profile?.contact_email||a.email||'',
   contactHandle:muse.profile?.contact_handle||'',locationText:locParts.join(' · '),
   education:muse.profile?.educational_background||'',musicalTraining:muse.profile?.musical_training||'',
   bio:muse.profile?.short_description||'',demos:demoEntries
  }));
 }
 return json({ok:true,application_id:id,phase:'demo',status:'submitted',source:'cloudflare-d1-staging',testOnly:true,
  ...(frontline.entry?{frontline_2027:true,competition_region:frontline.entry.competition_region}:{}),
  ...(approvalRequired(env)?{approval_state:'pending'}:{})},201);
}
// An invited member may correct an unscored, unpromoted TEST application (including simulated-paid).
// Deletion stays limited to unpaid entries; neither operation affects real payment or grading.
// These routes do not change the payment state and cannot update another account.
async function updateApplication(request,env,a,supplements){
 if(!requireRole(a,'member'))return deny('member_only',403);
 const b=await bodyJSON(request,13500);if(!b)return deny('invalid_json');
 const profileFields=['gender','photo_url_1','photo_url_2','photo_url_3','profile_consent'];
 const locationFields=['province','location_detail','location_basis'];
 const allowed=['application_id','locale','stage_name','song_title','original_artist','song_language','demo_url','affiliation','song_key',...locationFields,...profileFields,...MUSE_FIELDS,'demo_entries'];
 if(Object.keys(b).some(k=>!allowed.includes(k)))return deny('update_fields_only',422);
 const id=String(b.application_id||'');
 const values=['stage_name','song_title','original_artist','demo_url'].map(k=>typeof b[k]==='string'?b[k].trim():'');
 if(values.some((v,i)=>!v||v.length>(i===3?1000:100))||!externalStreamLink(values[3]))
   return deny('invalid_demo_url_or_fields',422);
 const fiveEditing=Object.hasOwn(b,'demo_entries');
 const five=fiveEditing?parseFiveDemos(b,externalStreamLink):{entries:null};
 if(five.error)return deny(five.error,422);
 if(fiveEditing&&!await fiveDemoReady(env))return deny('five_demo_not_enabled',503);
 const museEditing=museHasFields(b);
 const museReady=await memberContactReady(env,a);
 if(museEditing&&!museReady)return deny('muse_fields_not_enabled',503);
 const muse=museEditing?parseMuseAudition(b):{profile:null};
 if(muse.error)return json({ok:false,error:muse.error,...(muse.field?{field:muse.field}:{})},422);
 const editingProfile=profileFields.some(key=>Object.hasOwn(b,key));
 const parsed=editingProfile?parseProfileInput(b):{profile:null};
 if(parsed.error)return deny(parsed.error,422);
 if(editingProfile&&!(await profileReady(env)))return deny('profile_not_enabled',503);
 const app=await selectApplication(env.DB,id,a.id);
 if(!app)return deny('application_not_found',404);
 if(reentryEnabled(env)&&museEditing){
  const prior=await env.DB.prepare('SELECT contact_email FROM e2e_muse_audition_details WHERE application_id=?').bind(id).first();
  if(!prior||String(prior.contact_email).trim().toLowerCase()!==muse.profile.contact_email.trim().toLowerCase())return deny('registration_email_locked',409);
 }
 if(fiveEditing&&fiveDemoRehearsal(env)&&app.round_code!=='2027-01')return deny('five_demo_round_unavailable',422);
 const affiliation=Object.hasOwn(b,'affiliation')?(typeof b.affiliation==='string'?b.affiliation.trim():''):null;
 if(affiliation!==null){
  const usesLegacy=await legacyAffiliationExpression(env.DB,'p');
  const policy=await env.DB.prepare('SELECT '+usesLegacy+' AS legacy FROM e2e_applications p WHERE p.id=? AND p.account_id=?').bind(id,a.id).first();
  if(!policy?.legacy)return deny('update_fields_only',422);
 }
 const songKey=Object.hasOwn(b,'song_key')?(typeof b.song_key==='string'?(b.song_key.trim()||'Unknown'):''):null;
 if([affiliation,songKey].some(value=>value!==null&&(!value||value.length>100)))return deny('invalid_demo_url_or_fields',422);
 const editingLocation=locationFields.some(key=>Object.hasOwn(b,key));
 const location=editingLocation?parseLocation(b):{legacyProvince:app.province};
 if(location.error)return deny(location.error,location.status);
 if(editingLocation&&!location.location)return deny('invalid_location_detail',422);
 if(editingLocation&&!['residence','study','work'].includes(b.location_basis))return deny('invalid_location_basis',422);
 if(editingLocation&&!await entrantLocationsReady(env.DB))return deny('location_storage_unavailable',503);
 const songLanguage=b.song_language===undefined?app.song_language:String(b.song_language).trim();
 if(!validSongLanguage(songLanguage))return deny('invalid_song_language',422);
 if(!['unpaid','simulated_paid'].includes(app.payment_status)||!['submitted','under_review'].includes(app.status)||app.phase!=='demo')
   return deny('update_locked',409);
 const anyScores=await env.DB.prepare("SELECT EXISTS(SELECT 1 FROM e2e_judge_scores WHERE application_id=?) + EXISTS(SELECT 1 FROM e2e_live_scores WHERE application_id=?) + EXISTS(SELECT 1 FROM e2e_promotion_events WHERE application_id=?) AS n").bind(id,id,id).first();
 if(Number(anyScores?.n||0)>0)return deny('update_locked',409);
 const approval=approvalRequired(env),pendingProfile=pendingGuard(approval,'p')+supplementGuard(supplements,'p');
 const updateStmt=env.DB.prepare(`UPDATE e2e_applications SET stage_name=?,song_title=?,original_artist=?,song_language=?,demo_url=?,affiliation=COALESCE(?,affiliation),song_key=COALESCE(?,song_key),province=COALESCE(?,province),location_basis=COALESCE(?,location_basis),updated_at=? WHERE id=? AND account_id=? AND payment_status IN ('unpaid','simulated_paid') AND status IN ('submitted','under_review') AND phase='demo'
  AND NOT EXISTS(SELECT 1 FROM e2e_judge_scores s WHERE s.application_id=e2e_applications.id)
  AND NOT EXISTS(SELECT 1 FROM e2e_live_scores s WHERE s.application_id=e2e_applications.id)
  AND NOT EXISTS(SELECT 1 FROM e2e_promotion_events s WHERE s.application_id=e2e_applications.id)${pendingGuard(approval,'e2e_applications')}${supplementGuard(supplements,'e2e_applications')}`)
  .bind(...values.slice(0,3),songLanguage,values[3],affiliation,songKey,editingLocation?location.legacyProvince:null,editingLocation?b.location_basis:null,NOW(),id,a.id);
 let affected=0;
 try {
  if(editingProfile||editingLocation||museEditing||fiveEditing){
   if(typeof env.DB.batch!=='function')return deny(editingLocation?'location_storage_unavailable':'profile_storage_unavailable',503);
   const statements=[updateStmt];
   if(editingLocation)statements.push(updateEntrantLocation(env.DB,id,location.location));
   if(editingProfile){
   const profileStmt=parsed.profile?
    profileUpsert(env.DB,id,a.id,parsed.profile,NOW(),pendingProfile):
    env.DB.prepare(`DELETE FROM e2e_application_profiles WHERE application_id=? AND EXISTS(SELECT 1 FROM e2e_applications p
    WHERE p.id=? AND p.account_id=? AND p.phase='demo' AND p.status IN ('submitted','under_review')
    AND p.payment_status IN ('unpaid','simulated_paid')
    AND NOT EXISTS(SELECT 1 FROM e2e_judge_scores s WHERE s.application_id=p.id)
    AND NOT EXISTS(SELECT 1 FROM e2e_live_scores s WHERE s.application_id=p.id)
    AND NOT EXISTS(SELECT 1 FROM e2e_promotion_events s WHERE s.application_id=p.id)${pendingProfile})`).bind(id,id,a.id);
    statements.push(profileStmt);
   }
   if(museEditing)statements.push(updateMuseAudition(env.DB,id,a.id,muse.profile,NOW(),pendingProfile));
   if(fiveEditing)statements.push(...replaceFiveDemos(env.DB,id,a.id,five.entries,NOW(),pendingProfile));
   const result=await env.DB.batch(statements);
   affected=Number(result?.[0]?.meta?.changes||0);
  }else{
   const result=await updateStmt.run();
   affected=Number(result?.meta?.changes||0);
  }
 }catch{return deny(editingLocation?'location_storage_unavailable':editingProfile?'profile_database_error':'update_locked',editingLocation||editingProfile?503:409)}
 if(!affected)return deny('update_locked',409);
 if(['zh','en','ne'].includes(b.locale)){try{await rememberMemberLocale(env,a.id,b.locale)}catch{}}
 const result=await selectApplication(env.DB,id,a.id);
 return json({ok:true,application_id:result.id,stage_name:result.stage_name,song_title:result.song_title,original_artist:result.original_artist,song_language:result.song_language,demo_url:result.demo_url,testOnly:true});
}
async function deleteApplication(request,env,a){
 if(!requireRole(a,'member'))return deny('member_only',403);
 const b=await bodyJSON(request);if(!b||Object.keys(b).some(k=>k!=='application_id'))
   return deny('invalid_json',422);
 if(reentryEnabled(env))return deny('delete_locked',409);
 const id=String(b.application_id||'');
 const app=await selectApplication(env.DB,id,a.id);
 if(!app)return deny('application_not_found',404);
 const db=env.DB,policy=await memberDeletionPolicy(env);
 const where=`id=? AND account_id=? AND ${policy.guard('e2e_applications')}`;
 const remove=db.prepare(`DELETE FROM e2e_applications WHERE ${where}`).bind(id,a.id);
 let changed;
 try{
  if(policy.managed){
   // Keep a non-PII, append-only receipt even though the member's application
   // and its dependent correction rows are removed by foreign-key cascade.
   const audit=db.prepare(`INSERT INTO e2e_staff_audit(id,actor_id,actor_role,target_id,action,result,occurred_at,diff)
    SELECT ?,?,'member',id,'delete','success',?,? FROM e2e_applications WHERE ${where}`)
    .bind(uuid(),a.id,NOW(),JSON.stringify({member_self_delete:true}),id,a.id);
   [,changed]=await db.batch([audit,remove]);
  }else changed=await remove.run();
 }catch(e){if(String(e?.message).includes('managed_registration_preserved'))return deny('delete_locked',409);throw e;}
 if(!changed.meta?.changes)return deny('delete_locked',409);
 return json({ok:true,deleted_application_id:id,testOnly:true});
}
async function mockPayment(request,env,a){
 if(!requireRole(a,'member'))return deny('member_only',403);
 const b=await bodyJSON(request);if(!b)return deny('invalid_json');
 const db=env.DB;
 const app=await selectApplication(db,b.application_id,a.id);if(!app)return deny('application_not_found',404);
 // Legacy simulated-payment endpoint remains TEST-only for historical E2E scoring fixtures.
 // Do not expose it as January checkout; a proper fee-waived approval state requires migration.
 const paid={ok:true,status:'simulated_paid',amount_npr:500,testOnly:true,realCharge:false};
 if(app.payment_status==='simulated_paid')return json({...paid,already:true});
 if(app.status!=='submitted'||app.phase!=='demo')return deny('mock_payment_not_allowed',409);
 const payable="id=? AND account_id=? AND phase='demo' AND status='submitted' AND payment_status='unpaid'";
 const now=NOW();
 // Commit the event and application state together, with the owner rechecked inside both writes.
 const [,changed]=await db.batch([
  db.prepare(`INSERT INTO e2e_payment_events(id,application_id,event_type,created_at)
   SELECT ?,id,'SIMULATED_PAYMENT',? FROM e2e_applications WHERE ${payable}
   ON CONFLICT(application_id) DO NOTHING`).bind(uuid(),now,app.id,a.id),
  db.prepare(`UPDATE e2e_applications SET payment_status='simulated_paid',status='under_review',updated_at=?
   WHERE ${payable}`).bind(now,app.id,a.id)
 ]);
 if(changed.meta?.changes)return json(paid);
 const current=await selectApplication(db,app.id,a.id);
 if(!current)return deny('application_not_found',404);
 if(current.payment_status==='simulated_paid')return json({...paid,already:true});
 return deny('mock_payment_not_allowed',409);
}
// Demo media and private eligibility/TEST receipt evidence share private R2, not URLs.
// Judge access is limited to performance media, never eligibility/receipt documents.
async function mediaUpload(request,env,a){
 if(!requireRole(a,'member'))return deny('member_only',403);
 const url=new URL(request.url);
 const kind=url.searchParams.get('kind')||'demo';
 if(!['demo','eligibility','receipt'].includes(kind))return deny('upload_kind_not_allowed',422);
 // Only a separately reviewed private eligibility lane may bypass the
 // existing links-only VIDEO workflow. Never auto-enable it via deployment.
 const privateProof=kind==='eligibility'&&env.STAGING_ELIGIBILITY_UPLOAD_ENABLED==='true';
 if(kind==='eligibility'&&!privateProof&&env.STAGING_SUBMISSION_MODE==='links')return deny('eligibility_upload_not_open',503);
 if(env.STAGING_SUBMISSION_MODE==='links'&&!privateProof)return deny('link_submission_only',409);
 if(!env.STAGING_MEDIA)return deny('r2_bucket_not_configured',503);
 const app=await selectApplication(env.DB,url.searchParams.get('application'),a.id);
 if(!app||app.status==='withdrawn')return deny('application_not_found',404);
 if(privateProof){
  if(app.phase!=='demo'||app.status!=='submitted'||app.payment_status!=='unpaid')return deny('eligibility_upload_locked',409);
  const hasScores=await env.DB.prepare("SELECT EXISTS(SELECT 1 FROM e2e_judge_scores WHERE application_id=?) + EXISTS(SELECT 1 FROM e2e_live_scores WHERE application_id=?) + EXISTS(SELECT 1 FROM e2e_promotion_events WHERE application_id=?) AS n").bind(app.id,app.id,app.id).first();
  if(Number(hasScores?.n||0)>0)return deny('eligibility_upload_locked',409);
 }
 const type=(request.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
 const allowed=kind==='demo'?['video/mp4','video/webm']:['application/pdf','image/png','image/jpeg'];
 if(!allowed.includes(type))return deny('media_type_not_allowed',415);
 const max=(kind==='demo'?20:5)*1024*1024;
 if(Number(request.headers.get('content-length')||0)>max)return deny('file_too_large',413);
 const data=await request.arrayBuffer();
 if(data.byteLength<100||data.byteLength>max)return deny('invalid_file_size',413);
 if(privateProof){
  const v=new Uint8Array(data.slice(0,16));
  const pdf=type==='application/pdf'&&v[0]===0x25&&v[1]===0x50&&v[2]===0x44&&v[3]===0x46&&v[4]===0x2d;
  const png=type==='image/png'&&v[0]===0x89&&v[1]===0x50&&v[2]===0x4e&&v[3]===0x47&&v[4]===0x0d&&v[5]===0x0a&&v[6]===0x1a&&v[7]===0x0a;
  const jpeg=type==='image/jpeg'&&v[0]===0xff&&v[1]===0xd8&&v[2]===0xff;
  if(!(pdf||png||jpeg))return deny('invalid_file_signature',415);
 }
 const column=kind==='demo'?'media_key':kind==='eligibility'?'eligibility_key':'receipt_key';
 const key='e2e/'+app.account_id+'/'+app.id+'/'+kind+'/'+uuid();
 await env.STAGING_MEDIA.put(key,data,{httpMetadata:{contentType:type},customMetadata:{applicationId:app.id,kind}});
 let changed;
 try{
  const approval=approvalRequired(env);
  const boundary=privateProof
   ?" AND eligibility_key IS ? AND phase='demo' AND status='submitted' AND payment_status='unpaid' AND NOT EXISTS(SELECT 1 FROM e2e_judge_scores s WHERE s.application_id=e2e_applications.id) AND NOT EXISTS(SELECT 1 FROM e2e_live_scores s WHERE s.application_id=e2e_applications.id) AND NOT EXISTS(SELECT 1 FROM e2e_promotion_events s WHERE s.application_id=e2e_applications.id)"
   :"";
  changed=await env.DB.prepare(`UPDATE e2e_applications SET ${column}=?,updated_at=? WHERE id=? AND account_id=? AND status<>'withdrawn'${boundary}${pendingGuard(approval,'e2e_applications')}`)
   .bind(key,NOW(),app.id,a.id,...(privateProof?[app.eligibility_key]:[])).run();
  if((approval||privateProof)&&!changed.meta?.changes){
   await env.STAGING_MEDIA.delete(key);return deny('eligibility_upload_locked',409);
  }
 }catch{await env.STAGING_MEDIA.delete(key);return deny('database_unavailable',503)}
 if(app[column])await env.STAGING_MEDIA.delete(app[column]);
 return json({ok:true,stored:true,kind,application_id:app.id,bytes:data.byteLength,private:true,testOnly:true});
}
async function streamMedia(request,env,a){
 if(!a)return deny('login_required',401);
 if(!env.STAGING_MEDIA)return deny('r2_bucket_not_configured',503);
 const url=new URL(request.url),kind=url.searchParams.get('kind')||'demo';
 if(!['demo','eligibility','receipt'].includes(kind))return deny('not_found',404);
 const column=kind==='demo'?'media_key':kind==='eligibility'?'eligibility_key':'receipt_key';
 const reviewerGate=approvalRequired(env)&&a.role==='reviewer';
 const app=await env.DB.prepare(`SELECT p.id,p.account_id,p.${column} AS asset_key FROM e2e_applications p WHERE p.id=?${approvalGuard(reviewerGate,'p')}${reviewerGate?" AND p.payment_status='simulated_paid'":''}${a.role==='reviewer'?" AND p.status NOT IN ('withdrawn','rejected')"+judgingPhaseGuard(env):''}`).bind(url.searchParams.get('application')).first();
 if(!app||!app.asset_key)return deny('not_found',404);
 if(app.account_id!==a.id&&a.role!=='organizer'&&!(a.role==='reviewer'&&kind==='demo'))return deny('not_found',404);
 const obj=await env.STAGING_MEDIA.get(app.asset_key);if(!obj)return deny('not_found',404);
 return new Response(obj.body,{headers:{...secureHeaders,'Content-Type':obj.httpMetadata?.contentType||'application/octet-stream','Content-Disposition':'attachment; filename="staging-'+kind+'"','Content-Security-Policy':'sandbox'}});
}
async function judgeQueue(env,a){
 if(!requireRole(a,'reviewer'))return deny('reviewer_only',403);
 const rows=await env.DB.prepare(`SELECT p.id,p.round_code,p.category,p.stage_name,p.demo_url,p.media_key IS NOT NULL AS has_uploaded_file,p.status,p.payment_status,s.technique,s.interpretation FROM e2e_applications p LEFT JOIN e2e_judge_scores s ON s.application_id=p.id AND s.reviewer_id=? WHERE p.payment_status='simulated_paid' AND p.status<>'withdrawn'${judgingPhaseGuard(env)} ORDER BY p.created_at DESC LIMIT 100`).bind(a.id).all();
 return json({ok:true,queue:rows.results||[],role:'reviewer',judging_policy:onlineJudgingPolicy(env),testOnly:true});
}
async function submitScore(request,env,a){
 if(!requireRole(a,'reviewer'))return deny('reviewer_only',403);
 if(!earlierOnlineJudging(env))return deny('online_judging_frontline_managed',403);
 const b=await bodyJSON(request);if(!b)return deny('invalid_json');
 if(!Number.isInteger(b.technique)||b.technique<0||b.technique>60||
    !Number.isInteger(b.interpretation)||b.interpretation<0||b.interpretation>40||
    b.no_conflict!==true)return deny('invalid_score_or_conflict_declaration',422);
 const app=await env.DB.prepare('SELECT id,account_id FROM e2e_applications WHERE id=? AND payment_status=? AND status NOT IN (?,?)')
  .bind(b.application_id,'simulated_paid','withdrawn','rejected').first();
 if(!app)return deny('not_reviewable',409);
 if(env.GHV_REGISTRATION_WINDOW_MODE!=='testing'&&await ownsApplication(env,a,app.account_id))return deny('self_review_disallowed',403);
 try{await env.DB.prepare('INSERT INTO e2e_judge_scores(application_id,reviewer_id,technique,interpretation,conflict_checked,created_at) VALUES(?,?,?,?,1,?)')
 .bind(app.id,a.id,b.technique,b.interpretation,NOW()).run()}
 catch{return deny('already_scored_or_unavailable',409)}
 await env.DB.prepare("UPDATE e2e_applications SET status='scored',updated_at=? WHERE id=? AND status='under_review'").bind(NOW(),app.id).run();
 return json({ok:true,score:b.technique+b.interpretation,storedIn:'cloudflare-d1-staging',testOnly:true});
}
// Voluntary withdrawal is not physical deletion. Keep scores, promotions,
// immutable audit and published roster history; retire the application from active work.
async function memberWithdrawalStatements(db,a,target=null,reentry=false){
 const event=uuid(),now=NOW();
 const filter=target?' AND id=?':'',args=target?[a.id,target]:[a.id];
 const audit=db.prepare(`INSERT INTO e2e_staff_audit(id,actor_id,actor_role,target_id,action,result,occurred_at,diff)
  SELECT ?||':'||id,?,'member',id,'delete','success',?,json_object('member_withdrawal',1,'prior_status',status)
  FROM e2e_applications WHERE account_id=?${filter}
  ${reentry?`AND NOT (${organizerRecycled('e2e_applications')})`:''}
  AND NOT EXISTS(SELECT 1 FROM e2e_staff_audit e WHERE e.target_id=e2e_applications.id AND e.actor_role='member' AND e.result='success' AND json_extract(e.diff,'$.member_withdrawal')=1)`)
  .bind(event,a.id,now,...args);
 const control=db.prepare(`INSERT INTO e2e_registration_controls(application_id,state,previous_status,version,last_event_id)
  SELECT p.id,?,'withdrawn',1,e.id FROM e2e_applications p JOIN e2e_staff_audit e ON e.id=?||':'||p.id WHERE p.account_id=?
  ON CONFLICT(application_id) DO UPDATE SET state=excluded.state,previous_status='withdrawn',version=e2e_registration_controls.version+1,last_event_id=excluded.last_event_id`).bind(reentry?'disabled':'deleted',event,a.id);
 const update=db.prepare(`UPDATE e2e_applications SET status='withdrawn',updated_at=MAX(updated_at+1,?) WHERE account_id=?
  AND EXISTS(SELECT 1 FROM e2e_staff_audit e WHERE e.id=?||':'||e2e_applications.id)`).bind(now,a.id,event);
 return [audit,control,update];
}
async function cleanupMemberStreamVideos(env,accountId,applicationId=null){
 try{
  const adapter=makeStreamTestAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN});
  if(!adapter||!env.DB)return;
  const db=env.DB;
  const tables=new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('e2e_stream_sources_v2_test','e2e_stream_receipts_v2_test','e2e_stream_intents_test','e2e_stream_receipts_test')").all()).results.map(x=>x.name));
  const uids=new Set();
  if(tables.has('e2e_stream_sources_v2_test')){
   const rows=applicationId&&tables.has('e2e_stream_receipts_v2_test')
    ?await db.prepare("SELECT s.id,s.source_uid,s.clip_uid FROM e2e_stream_sources_v2_test s JOIN e2e_stream_receipts_v2_test r ON r.source_id=s.id WHERE s.account_id=? AND r.application_id=? AND s.state!='deleted'").bind(accountId,applicationId).all()
    :await db.prepare("SELECT id,source_uid,clip_uid FROM e2e_stream_sources_v2_test WHERE account_id=? AND state!='deleted'").bind(accountId).all();
   for(const r of rows.results||[]){
    if(r.source_uid)uids.add(r.source_uid);
    if(r.clip_uid)uids.add(r.clip_uid);
    await db.prepare("UPDATE e2e_stream_sources_v2_test SET state='deleted',updated_at=? WHERE id=?").bind(NOW(),r.id).run();
   }
  }
  if(tables.has('e2e_stream_intents_test')){
   const rows=applicationId&&tables.has('e2e_stream_receipts_test')
    ?await db.prepare("SELECT i.id,i.provider_uid FROM e2e_stream_intents_test i JOIN e2e_stream_receipts_test r ON r.intent_id=i.id WHERE i.account_id=? AND r.application_id=? AND i.state!='deleted'").bind(accountId,applicationId).all()
    :await db.prepare("SELECT id,provider_uid FROM e2e_stream_intents_test WHERE account_id=? AND state!='deleted'").bind(accountId).all();
   for(const r of rows.results||[]){
    if(r.provider_uid)uids.add(r.provider_uid);
    await db.prepare("UPDATE e2e_stream_intents_test SET state='deleted',updated_at=? WHERE id=?").bind(NOW(),r.id).run();
   }
  }
  for(const uid of uids){try{await adapter.deleteVideo(uid)}catch{}}
 }catch{}
}
async function withdrawMemberEntry(request,env,a){
 if(!requireRole(a,'member'))return deny('member_only',403);
 if(!await managedEraseAvailable(env.DB))return deny('member_withdrawal_unavailable',503);
 const b=await bodyJSON(request);
 if(!b||typeof b.application_id!=='string'||Object.keys(b).some(k=>k!=='application_id'))return deny('invalid_json',422);
 const id=b.application_id,db=env.DB;
 if(!await selectApplication(db,id,a.id))return deny('application_not_found',404);
 await db.batch(await memberWithdrawalStatements(db,a,id,reentryEnabled(env)));
 const verified=await db.prepare(`SELECT p.status,c.state FROM e2e_applications p JOIN e2e_registration_controls c ON c.application_id=p.id
  WHERE p.id=? AND p.account_id=? AND EXISTS(SELECT 1 FROM e2e_staff_audit e WHERE e.target_id=p.id AND e.actor_role='member' AND e.result='success' AND json_extract(e.diff,'$.member_withdrawal')=1)`).bind(id,a.id).first();
 if(verified?.status!=='withdrawn'||verified.state!==(reentryEnabled(env)?'disabled':'deleted'))return deny('readback_mismatch',503);
 await cleanupMemberStreamVideos(env,a.id,id);
 return json({ok:true,application_id:id,withdrawn:true,testOnly:true});
}
async function closeMemberAccount(env,a){
 if(!requireRole(a,'member'))return deny('member_only',403);
 const db=env.DB;
 if(reentryEnabled(env)&&await hasRegistrationHistory(db,a.id))return deny('delete_locked',409);
 if(!await managedEraseAvailable(db))return deny('member_withdrawal_unavailable',503);
 const tables=new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('e2e_password_accounts','e2e_public_signup_accounts')").all()).results.map(x=>x.name));
 const mail=a.mailboxFingerprint||(a.email?await sign(env,'email:'+a.email):null);
 const retired=await sign(env,'retired-test-account:'+uuid());
 const statements=reentryEnabled(env)?[env.DB.prepare(`INSERT INTO e2e_staff_audit(id,actor_id,actor_role,action,result,occurred_at,diff) VALUES(?,?,'member','delete',CASE WHEN EXISTS(${historySql}) THEN NULL ELSE 'success' END,?,'{}')`).bind(uuid(),a.id,a.id,a.id,NOW())]:await memberWithdrawalStatements(db,a);
 if(tables.has('e2e_password_accounts'))statements.push(db.prepare('DELETE FROM e2e_password_accounts WHERE account_id=?').bind(a.id));
 if(tables.has('e2e_public_signup_accounts'))statements.push(db.prepare('DELETE FROM e2e_public_signup_accounts WHERE account_id=?').bind(a.id));
 if(mail)statements.push(db.prepare("DELETE FROM e2e_email_challenges WHERE kind='member' AND email_fingerprint=?").bind(mail));
 statements.push(db.prepare('DELETE FROM e2e_sessions WHERE account_id=?').bind(a.id));
 // Keep an unloginable internal reference for existing contest history.
 statements.push(db.prepare("UPDATE e2e_accounts SET email_fingerprint=?,email_hint='closed TEST account',verified_at=NULL WHERE id=? AND role='member'").bind(retired,a.id));
 try{await db.batch(statements)}catch(error){if(reentryEnabled(env)&&await hasRegistrationHistory(db,a.id))return deny('delete_locked',409);throw error}
 const check=await db.prepare('SELECT email_fingerprint,verified_at FROM e2e_accounts WHERE id=?').bind(a.id).first();
 const sessions=await db.prepare('SELECT COUNT(*) n FROM e2e_sessions WHERE account_id=?').bind(a.id).first();
 if(check?.email_fingerprint!==retired||check.verified_at!==null||Number(sessions?.n)!==0)return deny('readback_mismatch',503);
 await cleanupMemberStreamVideos(env,a.id);
 return json({ok:true,closedTestAccount:true,retainedContestHistory:true,testOnly:true},200,{'Set-Cookie':cookie('',0)});
}
async function eraseMember(env,a){
 if(!requireRole(a,'member'))return deny('member_only',403);
 if(reentryEnabled(env)&&await hasRegistrationHistory(env.DB,a.id))return deny('delete_locked',409);
 await cleanupMemberStreamVideos(env,a.id);
 const rows=await env.DB.prepare('SELECT media_key,eligibility_key,receipt_key FROM e2e_applications WHERE account_id=?').bind(a.id).all();
 if(rows.results?.some(x=>x.media_key||x.eligibility_key||x.receipt_key)&&!env.STAGING_MEDIA)return deny('r2_cleanup_unavailable',503);
 if(await managedEraseAvailable(env.DB)){
  const db=env.DB;
  const mail=a.mailboxFingerprint||(a.email?await sign(env,'email:'+a.email):null);
  try{
   await db.batch([
    ...(reentryEnabled(env)?[db.prepare(`INSERT INTO e2e_staff_audit(id,actor_id,actor_role,action,result,occurred_at,diff) VALUES(?,?,'member','delete',CASE WHEN EXISTS(${historySql}) THEN NULL ELSE 'success' END,?,'{}')`).bind(uuid(),a.id,a.id,a.id,NOW())]:[]),
    db.prepare(`INSERT OR IGNORE INTO e2e_removed_member_media(object_key,queued_at) SELECT object_key,? FROM (
     SELECT media_key AS object_key FROM e2e_applications WHERE account_id=?
     UNION SELECT eligibility_key FROM e2e_applications WHERE account_id=?
     UNION SELECT receipt_key FROM e2e_applications WHERE account_id=?
    ) WHERE object_key IS NOT NULL`).bind(NOW(),a.id,a.id,a.id),
    db.prepare("DELETE FROM e2e_email_challenges WHERE kind='member' AND email_fingerprint=?").bind(mail),
    db.prepare('DELETE FROM e2e_accounts WHERE id=?').bind(a.id)
   ]);
  }catch(error){
   if(String(error?.message).includes('managed_registration_preserved')||reentryEnabled(env)&&await hasRegistrationHistory(db,a.id))return deny('delete_locked',409);
   throw error;
  }
  try{await drainRemovedMemberMedia(db,env.STAGING_MEDIA)}catch{
   // D1 saved a durable cleanup task. The scheduled TEST job retries it.
  }
  return json({ok:true,deletedTestData:true},200,{'Set-Cookie':cookie('',0)});
 }
 for(const row of rows.results||[])for(const key of [row.media_key,row.eligibility_key,row.receipt_key])if(key)await env.STAGING_MEDIA.delete(key);
 // Remove pending verification challenges too. Otherwise an unused emailed OTP
 // could recreate the just-deleted TEST member until its expiry.
 if(a.mailboxFingerprint||a.email)await env.DB.prepare("DELETE FROM e2e_email_challenges WHERE email_fingerprint=? AND kind='member'").bind(a.mailboxFingerprint||await sign(env,'email:'+a.email)).run();
 await env.DB.prepare('DELETE FROM e2e_accounts WHERE id=?').bind(a.id).run();
 return json({ok:true,deletedTestData:true},200,{'Set-Cookie':cookie('',0)});
}
async function playStreamTest(request,env,a){
 if(env.STAGING_STREAM_REGISTRATION_TEST_ENABLED!=='true'||env.STAGING_STREAM_INTAKE_TEST_ENABLED!=='true')return deny('not_found',404);
 const host=env.STAGING_STREAM_PLAYER_HOST||'';
 if(!/^customer-[a-z0-9]+\.cloudflarestream\.com$/.test(host))return deny('stream_test_unavailable',503);
 const u=new URL(request.url),application=u.searchParams.get('application'),position=Number(u.searchParams.get('position'));
 const receipt=await streamPlaybackReceipt(env.DB,a,application,position,u.origin,async(actor,app)=>{
  if(actor.role==='member')return actor.id===app.account_id;
  if(actor.role==='organizer')return true;
  if(actor.role!=='reviewer')return false;
  // Reuse the same authoritative workbench visibility predicate; no extra eligibility.
  const q=new URL('/api/e2e/reviewer-queue?view=workbench',u.origin);q.searchParams.set('id',app.id);
  const r=await handleV2Route(new Request(q,{headers:request.headers}),env,actor,{json,deny,uuid,NOW,bodyJSON,ownsApplication,attachProfiles,approval:approvalRequired(env),supplements:await videoSupplementsReady(env,approvalRequired(env))});
  if(!r?.ok)return false;
  const data=await r.json();return data.queue?.some(v=>v.id===app.id)===true;
 });
 if(!receipt)return deny('not_found',404);
 const provider=makeStreamTestAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN});
 if(!provider)return deny('stream_test_unavailable',503);
 const signed=await provider.signedPlayback(receipt.uid,NOW(),{allowFlexibleDuration:true});
 if(!signed.ok){
  const status=describeVideo({source_uid:receipt.uid,state:'ready'},await provider.rawVideo(receipt.uid));
  const messages={too_short:'Video shorter than 60 seconds / 影片不足60秒 / भिडियो ६० सेकेन्डभन्दा छोटो छ',source_too_long:'Video exceeds permitted duration / 影片超過規定長度',trim_required:'Video exceeds 90 seconds / 影片超過90秒',processing_failed:'Video processing failed / 影片處理失敗',video_missing:'Video missing / 找不到影片',privacy_unverified:'Security check failed / 影片安全驗證未通過',processing:'Video processing / 影片處理中',duration_unknown:'Duration unverified / 片長尚未確認',provider_unavailable:'Video service unavailable / 影片服務暫時無法查詢'};
  const message=messages[status.reason]||'Private playback unavailable / 暫時無法播放私人影片 / भिडियो अहिले हेर्न सकिएन';
  return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Video status</title><h1>Video status / 影片狀態</h1><p>'+message+'</p><p>Demo '+position+'</p><p>Do not score an unavailable video. / 影片無法確認時請勿評分。</p></html>',{status:409,headers:{...secureHeaders,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'"}});
 }
 const embed=new URL(request.url).searchParams.get('embed')==='1';
 const src='https://'+host+'/'+signed.token+'/iframe';
 let meta=null;
 if(!embed&&application){
  try{
   meta=await env.DB.prepare('SELECT a.stage_name, COALESCE(v.song_title, a.song_title) AS song_title, COALESCE(v.original_artist, a.original_artist) AS original_artist FROM e2e_applications a LEFT JOIN e2e_application_videos v ON v.application_id=a.id AND v.position=? WHERE a.id=?').bind(position,application).first();
  }catch{
   try{meta=await env.DB.prepare('SELECT stage_name, song_title, original_artist FROM e2e_applications WHERE id=?').bind(application).first();}catch{}
  }
 }
 const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const songLine=[meta?.song_title,meta?.original_artist].filter(Boolean).join(' — ');
 const mainTitle=esc([meta?.stage_name,songLine].filter(Boolean).join(' · ')||('Demo '+position));
 const subTitle='Demo '+position+' · Golden Himal Voice 2027';
 const style=embed
  ?'*{box-sizing:border-box}html,body{margin:0;padding:0;width:100%;height:100%;background:#110d0a;overflow:hidden}iframe{display:block;width:100%;height:100%;border:0}'
  :'*{box-sizing:border-box}html,body{margin:0;width:100%;min-height:100vh;background:radial-gradient(circle at top,#2b1d15 0%,#120d0a 65%);color:#fff7e8;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px 24px}header{width:min(1360px,94vw);display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid rgba(233,203,136,.32)}header strong{font-size:clamp(1.1rem,2vw,1.45rem);color:#ffffff;font-weight:800;letter-spacing:.02em}header span{font-size:.92rem;color:#e8c474;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.stage{width:min(1360px,94vw);height:min(765px,calc(94vw * 9 / 16),82vh);background:#000;border-radius:14px;overflow:hidden;border:1.5px solid rgba(233,203,136,.42);box-shadow:0 24px 64px rgba(0,0,0,.65)}iframe{display:block;width:100%;height:100%;border:0}';
 const body=embed
  ?'<iframe src="'+src+'" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="origin" title="Audition singing video"></iframe>'
  :'<header><strong>'+mainTitle+'</strong><span>'+subTitle+'</span></header><div class="stage"><iframe src="'+src+'" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="origin" title="'+mainTitle+'"></iframe></div>';
 return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+mainTitle+' · Golden Himal Voice</title><style>'+style+'</style><body>'+body+'</body></html>',{headers:{...secureHeaders,'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-src https://"+host+"; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"}});
}

export async function handleE2E(request,env,ctx){
 if(!configured(env)){
  if(new URL(request.url).pathname==='/api/e2e/request-code')otpTrace('configuration_blocked');
  return deny('e2e_not_configured',503);
 }
 const {pathname}=new URL(request.url);
 const isPost=request.method==='POST';
 if(isPost&&!sameOrigin(request))return deny('origin_not_allowed',403);
 if(!['GET','POST'].includes(request.method))return deny('method_not_allowed',405);
 try{
  if(pathname==='/api/e2e/registration-window'&&!isPost)return json({ok:true,...registrationWindow(env)},200,{'Cache-Control':'no-store'});
  if(pathname==='/api/e2e/public-announcements'&&!isPost){
   const win=registrationWindow(env);
   const [regions,stats]=await Promise.all([publicAnnouncements(env),publicRegistrationStats(env)]);
   return json({ok:true,mode:win.mode,stage:win.competitionStage,stats,regions},200,{'Cache-Control':'no-store'});
  }
  if(pathname==='/api/e2e/staff-login-config'&&!isPost)return json({ok:true,testOnly:true,...await staffLoginConfig(env)});
  if(pathname==='/api/e2e/signup-config'&&!isPost){
   const win=registrationWindow(env);
   const ready=await publicSignupReady(env)&&(win.testSubmissionsAllowed||win.phase==='closed');
   return json(ready?{ok:true,testOnly:true,mode:'public_test',siteKey:env.STAGING_TURNSTILE_SITE_KEY}:
    {ok:true,testOnly:true,mode:'invited'});
  }
  if(pathname==='/api/e2e/password-config'&&!isPost){const ready=await passwordModeReady(env);return json(ready?{ok:true,enabled:true,siteKey:env.STAGING_TURNSTILE_SITE_KEY,testOnly:true}:{ok:true,enabled:false,testOnly:true});}
  if(pathname==='/api/e2e/password-register'&&isPost&&!registrationWindow(env).testSubmissionsAllowed)
   return deny('registration_window_closed',403);
  if(['/api/e2e/password-register','/api/e2e/password-login','/api/e2e/password-recover'].includes(pathname)&&isPost)
   return await passwordRequest(request,env,{json,deny,uuid,NOW,bodyJSON,sign,newSession,cookie});
  if(pathname==='/api/e2e/request-code'&&isPost)return await requestCode(request,env);
  if(pathname==='/api/e2e/verify-code'&&isPost)return await verifyCode(request,env);
  const reqUrl=new URL(request.url);
  const rawScope=(request.headers.get('x-ghv-scope')||reqUrl.searchParams.get('scope')||'').toLowerCase();
  const explicitScope=rawScope==='staff'||rawScope==='member'?rawScope:null;
  const scope=explicitScope||requestScope(pathname);
  const a=await account(request,env,scope,Boolean(explicitScope));
  if(!a)return deny('login_required',401);
  let setRenewedStaffCookie=false;
  if(isStaffRole(a.role)){
   const nowSec=NOW();
   const needsRefresh=(a.sessionExpiresAt-nowSec)<STAFF_REFRESH_THRESHOLD||a.cookieName!==STAFF_COOKIE;
   if(needsRefresh){
    const renewed=nowSec+STAFF_MAX_AGE;
    try{
     await env.DB.prepare('UPDATE e2e_sessions SET expires_at=? WHERE session_fingerprint=?').bind(renewed,a.sessionFingerprint).run();
     a.sessionExpiresAt=renewed;
    }catch{}
    setRenewedStaffCookie=true;
   }
  }
  if(pathname==='/api/e2e/stream-playback-test'&&!isPost){
   const first=await playStreamTest(request,env,a);
   if(first.status===404&&readCookie(request,COOKIE)&&readCookie(request,STAFF_COOKIE)){
    const otherCookie=a.cookieName===STAFF_COOKIE?COOKIE:STAFF_COOKIE;
    const other=await resolveCookieAccount(env,readCookie(request,otherCookie),otherCookie);
    if(other&&other.sessionFingerprint!==a.sessionFingerprint)return await playStreamTest(request,env,other);
   }
   return first;
  }
  if(pathname==='/api/e2e/stream-intake-test'&&isPost)return await handleStreamTestIntake(request,env,a,{json,deny,NOW,bodyJSON,registrationWindow,fiveDemoReady,fiveDemoRehearsal});
  if(pathname==='/api/e2e/organizer-stream-diagnostics'&&!isPost){
   if(a.role!=='organizer')return deny('organizer_only',403);
   if(env.STAGING_STREAM_V2_TEST_ENABLED!=='true'||env.STAGING_STREAM_INTAKE_TEST_ENABLED!=='true')return deny('stream_test_unavailable',503);
   const u=new URL(request.url),provider=makeStreamTestAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN});
   const limitParam=u.searchParams.get('limit');
   try{
    const v=await staffVideoDiagnostics({
     db:env.DB,actor:a,provider,
     id:u.searchParams.get('id'),
     offset:Number(u.searchParams.get('offset')||0),
     limit:limitParam===null?10:Number(limitParam),
     scope:u.searchParams.get('scope')||'active',
     q:u.searchParams.get('q')||'',
     applicationId:u.searchParams.get('applicationId')||null
    });
    return v.ok?json({...v,testOnly:true},200,{'Cache-Control':'no-store'}):deny(v.error,v.error==='not_found'?404:v.error==='invalid_stream_request'?400:503);
   }catch(err){
    console.error(JSON.stringify({event:'stream_diagnostics_error',message:String(err?.message||'unknown')}));
    return deny('stream_diagnostics_unavailable',503);
   }
  }
  if(pathname==='/api/e2e/organizer-paid-services'){
   if(a.role!=='organizer')return deny('organizer_only',403);
   if(isPost)return deny('method_not_allowed',405);
   const report=await buildOrganizerPaidServicesReport({db:env.DB,env,actor:a,now:NOW()});
   return report.ok?json({...report,testOnly:true},200,{'Cache-Control':'no-store'}):deny(report.error,403);
  }
  if(pathname==='/api/e2e/organizer-self-check'){
   if(a.role!=='organizer')return deny('organizer_only',403);
   if(isPost&&(await bodyJSON(request,100))?.action!=='run')return deny('invalid_request',400);
   const probe=selfCheck(env,a,new URL(request.url).origin,isPost);
   if(isPost&&ctx?.waitUntil)ctx.waitUntil(probe.catch(()=>{}));
   try{return json({ok:true,...await probe},200,{'Cache-Control':'private, no-store'})}
   catch{return deny('self_check_unavailable',503)}
  }
  if(pathname==='/api/e2e/organizer-monitor'){
   if(a.role!=='organizer')return deny('organizer_only',403);
   if(isPost)return deny('method_not_allowed',405);
   const report=await buildOrganizerMonitorReport({db:env.DB,env,actor:a,now:NOW()});
   return report.ok?json({...report,testOnly:true},200,{'Cache-Control':'no-store'}):deny(report.error,403);
  }
  if(pathname==='/api/e2e/organizer-traffic'){
   if(a.role!=='organizer')return deny('organizer_only',403);
   if(isPost)return deny('method_not_allowed',405);
   if(!trafficOrigin(request,env))return deny('not_found',404);
   try{return json(await siteTrafficStats(env,true))}catch{return deny('traffic_unavailable',503)}
  }
  if(pathname==='/api/e2e/organizer-signup-readiness'&&!isPost){
   if(a.role!=='organizer')return deny('organizer_only',403);
   const report=await publicSignupChecklist(env);
   return json({ok:true,testOnly:true,...report,
    note:'TEST configuration only. Ready does not prove email delivery, login or official registration.'});
  }
  if(pathname==='/api/e2e/organizer-contact'&&!isPost)
   return await handleOrganizerContact(request,env,a,{json,deny,NOW,uuid});
  if(pathname==='/api/e2e/logout'&&isPost)return await logout(request,env,a);
  if(pathname==='/api/e2e/switch-role'&&isPost)return await switchRole(request,env,a);
  const admin=await handleAdminRegistration(request,env,a,{json,deny,bodyJSON,uuid,NOW});
  if(admin)return admin;
  const corrections=await handleCorrectionRoute(request,env,a,{json,deny,bodyJSON,uuid,NOW});
  if(corrections)return corrections;
  const approval=approvalRequired(env);
  if(approval&&!await approvalSchemaReady(env))return deny('test_approval_schema_unavailable',503);
   const triggerReviewMail=res=>{
    if(res?.ok&&typeof ctx?.waitUntil==='function')
     ctx.waitUntil(drainReviewMail(env).catch(()=>console.error('member_review_mail_drain_unavailable')));
    return res;
   };
   const supplements=await videoSupplementsReady(env,approval);
   if(supplements&&isPost&&['/api/e2e/request-video-supplement','/api/e2e/submit-video-supplement'].includes(pathname)){
    const res=await handleVideoSupplement(pathname,request,env,a,{json,deny,NOW,bodyJSON,streamSupplementReady,streamPlaybackURL,externalStreamLink});
    return pathname==='/api/e2e/request-video-supplement'?triggerReviewMail(res):res;
   }
  if(!a.email&&['/api/e2e/finalists','/api/e2e/test-vote'].includes(pathname))return deny('not_on_test_allowlist',403);
   const v2=await handleV2Route(request,env,a,{json,deny,uuid,NOW,bodyJSON,ownsApplication,attachProfiles,approval,supplements});
  if(v2)return isPost&&['/api/e2e/approve-test-application','/api/e2e/reject-test-application'].includes(pathname)?triggerReviewMail(v2):v2;
   if(pathname==='/api/e2e/me'&&!isPost)return json({ok:true,account:publicAccount(a,env),judging_policy:onlineJudgingPolicy(env),session_expires_at:a.sessionExpiresAt,session_expires_in_seconds:Math.max(0,a.sessionExpiresAt-NOW()),profile_enabled:await profileReady(env),testOnly:true,
    ...(await streamMemberReady(env,a)?{stream_video_enabled:true}:{}),
    ...(await streamV2Ready(env,a)?{stream_video_version:2}:{}),
    ...(await streamSupplementReady(env,a)?{stream_supplement_enabled:true}:{}),
    ...(a.role==='member'&&await entrantLocationsReady(env.DB)?{nepal_locations_enabled:true}:{}),
    ...(a.role==='member'&&(agePolicyEnabled(env)||env.STAGING_FRONTLINE_2027_ENABLED==='true')&&await entrantLocationsReady(env.DB)&&await frontline2027Ready(env.DB)?{frontline_form_enabled:true}:{}),
    ...(a.role==='member'&&agePolicyEnabled(env)?{birth_date_max:maximumBirthDate()}:{}),
    ...(await memberContactReady(env,a)?{muse_form_enabled:true}:{}),
    ...(a.role==='member'&&await fiveDemoReady(env)?{five_demo_enabled:true,five_demo_january_only:fiveDemoRehearsal(env)}:{}),
    ...(a.role==='member'&&env.STAGING_ELIGIBILITY_UPLOAD_ENABLED==='true'&&Boolean(env.STAGING_MEDIA)?{eligibility_upload_enabled:true}:{}),
    ...(approval?{approval_enabled:true}:{})},200,setRenewedStaffCookie?{'Set-Cookie':sessionCookie(a.role,a.token,STAFF_MAX_AGE)}:{});
  if(pathname==='/api/e2e/applications'&&!isPost)return await applications(a,env,supplements);
  if(pathname==='/api/e2e/applications'&&isPost){
   const response=await submitApplication(request,env,a,ctx);
   if(!response.ok){
    // Server-defined codes only: never log request bodies, identity, links or contacts.
    const {error}=await response.clone().json();
    console.info(JSON.stringify({event:'staging_application_rejected',status:response.status,error}));
   }
   return response;
  }
    if(pathname==='/api/e2e/update-application'&&isPost)return await updateApplication(request,env,a,supplements);
    if(pathname==='/api/e2e/delete-application'&&isPost)return await deleteApplication(request,env,a);
  if(pathname==='/api/e2e/mock-payment'&&isPost)return await mockPayment(request,env,a);
  if(pathname==='/api/e2e/demo-upload'&&isPost)return await mediaUpload(request,env,a);
  if(pathname==='/api/e2e/demo-download'&&!isPost)return await streamMedia(request,env,a);
  if(pathname==='/api/e2e/reviewer-queue'&&!isPost)return await judgeQueue(env,a);
  if(pathname==='/api/e2e/score'&&isPost)return await submitScore(request,env,a);
  if(pathname==='/api/e2e/withdraw-entry'&&isPost)return await withdrawMemberEntry(request,env,a);
  if(pathname==='/api/e2e/close-my-account'&&isPost)return await closeMemberAccount(env,a);
  if(pathname==='/api/e2e/delete-my-data'&&isPost)return await eraseMember(env,a);
  return deny('not_found',404);
 }catch{return deny('temporary_service_error',503)}
}
