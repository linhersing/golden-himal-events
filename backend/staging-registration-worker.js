import {handlePractice,runPracticeSchedule} from './practice.js';
import {handleManagement} from './management.js';
import {architecturePreview} from './architecture-preview.js';
import {mailProviderReady,mailSenderReady,emailAddress} from './staging-mail.js';
import {staffLoginConfig} from './staging-staff-security.js';
import {drainRemovedMemberMedia} from './staging-admin-registration.js';
import {handleE2E} from './staging-e2e.js';
import {registrationWindow} from './registration-window.js';
import {drainReviewMail} from './member-mail.js';
import {monitorSecurity} from './security-monitor.js';
import {handleSiteTraffic,pruneSiteTraffic} from './site-traffic.js';
import {streamSupplementReady,streamSupplementSchema} from './stream-intake-route-TEST.js';
import {runStreamV2Cron} from './stream-cleanup-cron-TEST.js';
import {PROMO_VIDEO_PATH,servePromoVideoRange} from './promo-video-range.js';
/*
 * Golden Himal Voice — SAFE STAGING SMOKE TEST ONLY.
 *
 * Never collect names, emails, files, receipts, payments, or votes here.
 * The public registration form remains a client-side demonstration.
 * For test operations only, a fixed fictional row can be read or inserted.
 * No production registration API and no admin endpoints are exposed.
 */

const SAMPLE = Object.freeze({
  display_name: 'TEST-SINGER-API-001',
  category: 'university',
  round_code: '2027-03',
});
const HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
function json(payload, status=200) {
  return Response.json(payload, {status, headers: HEADERS});
}
function failure(error, status) {
  return json({ok:false, error}, status);
}
function sameOrigin(request) {
  // Browser-originated POSTs must originate from the Worker host.
  // CORS/origin are not authentication, so this endpoint accepts ONLY a
  // deterministic synthetic payload and cannot create arbitrary rows.
  const origin = request.headers.get('Origin');
  return !!origin && origin === new URL(request.url).origin;
}
async function tableReady(db) {
  // Read-only query: safe to run while write mode remains disabled.
  try {
    await db.prepare(
      "SELECT 1 FROM sqlite_master WHERE type='table' AND name='ghv_test_registrations' LIMIT 1"
    ).first();
    const row=await db.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='ghv_test_registrations' LIMIT 1"
    ).first();
    return Boolean(row?.name);
  } catch {
    return false;
  }
}
async function handleHealth(request,env) {
  if(request.method!=='GET') return failure('method_not_allowed',405);
  if(!env.DB) return failure('database_not_bound',503);
  const ready=await tableReady(env.DB);
  return json({ok:ready, testOnly:true, tableReady:ready,
    canWrite:env.STAGING_TEST_WRITE_ENABLED==='true'});
}
// Read-only end-to-end evidence from the manually-created fictional D1 row.
// This never returns real registrations or allows user-supplied search terms.
async function handleSampleRead(request,env) {
  if(request.method!=='GET') return failure('method_not_allowed',405);
  if(!env.DB) return failure('database_not_bound',503);
  if(!await tableReady(env.DB)) return failure('test_table_missing',503);
  try {
    const row=await env.DB.prepare(
      'SELECT id,display_name,category,round_code,status FROM ghv_test_registrations '+
      'WHERE display_name=? AND round_code=? ORDER BY id ASC LIMIT 1'
    ).bind('TEST-SINGER-001','2027-03').first();
    if(!row)return failure('fictional_fixture_missing',404);
    return json({ok:true,testOnly:true,source:'d1-staging',sample:row});
  }catch{return failure('test_database_unavailable',503)}
}
async function handleCiFixtureRead(request,env){
  if(request.method!=='GET')return failure('method_not_allowed',405);
  if(!env.DB)return failure('database_not_bound',503);
  if(!await tableReady(env.DB))return failure('test_table_missing',503);
  try{
    const row=await env.DB.prepare(
      'SELECT id,display_name,category,round_code,status FROM ghv_test_registrations '+
      'WHERE display_name=? AND round_code=? ORDER BY id ASC LIMIT 1'
    ).bind(SAMPLE.display_name,SAMPLE.round_code).first();
    if(!row)return failure('ci_fixture_missing',404);
    return json({ok:true,testOnly:true,source:'d1-staging',sample:row});
  }catch{return failure('test_database_unavailable',503)}
}
// Test-only public aggregate. NEVER query or reveal real applications.
async function handleTestDashboard(request,env) {
  if(request.method!=='GET')return failure('method_not_allowed',405);
  if(!env.DB)return failure('database_not_bound',503);
  if(!await tableReady(env.DB))return failure('test_table_missing',503);
  try{
    const row=await env.DB.prepare(
      "SELECT COUNT(*) AS registered, "+
      "SUM(CASE WHEN category='university' THEN 1 ELSE 0 END) AS university, "+
      "SUM(CASE WHEN category='community' THEN 1 ELSE 0 END) AS community "+
      "FROM ghv_test_registrations WHERE display_name LIKE 'TEST-%' AND round_code='2027-03'"
    ).first();
    return json({
      ok:true,testOnly:true,source:'cloudflare-d1',
      stats:{registered:Number(row?.registered||0),
        university:Number(row?.university||0),
        community:Number(row?.community||0)},
      scope:'2027-03 / synthetic only',canWrite:false
    });
  }catch{return failure('test_database_unavailable',503)}
}
async function handleSampleRegistration(request,env) {
  if(request.method!=='POST') return failure('method_not_allowed',405);
  if(!env.DB) return failure('database_not_bound',503);
  if(env.STAGING_TEST_WRITE_ENABLED!=='true') return failure('staging_write_disabled',503);
  if(!sameOrigin(request))return failure('origin_not_allowed',403);
  if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
    return failure('json_required',415);
  const contentLength=Number(request.headers.get('content-length')||0);
  if(contentLength>100) return failure('body_too_large',413);
  let raw;
  try {raw=await request.text();} catch {return failure('invalid_body',400)}
  if(raw.length>100) return failure('body_too_large',413);
  let body;
  try {body=JSON.parse(raw)} catch {return failure('invalid_json',400)}
  if(!body || typeof body!=='object' || Array.isArray(body) ||
      Object.keys(body).length!==1 || body.sample!=='TEST-SINGER-API-001')
    return failure('fictional_sample_only',400);

  if(!await tableReady(env.DB))return failure('test_table_missing',503);
  try {
    // One conditional INSERT statement: repeating the same request never
    // creates an unbounded number of fictional registrations.
    // An eventual formal registration table must use a DB UNIQUE constraint.
    await env.DB.prepare(
      'INSERT INTO ghv_test_registrations (display_name,category,round_code) '+
      'SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM ghv_test_registrations '+
      'WHERE display_name=? AND round_code=?)'
    ).bind(SAMPLE.display_name,SAMPLE.category,SAMPLE.round_code,
      SAMPLE.display_name,SAMPLE.round_code).run();
    const row=await env.DB.prepare(
      'SELECT id,display_name,category,round_code,status,created_at FROM '+
      'ghv_test_registrations WHERE display_name=? AND round_code=? '+
      'ORDER BY id ASC LIMIT 1'
    ).bind(SAMPLE.display_name,SAMPLE.round_code).first();
    if(!row)return failure('test_row_not_found',503);
    return json({ok:true, testOnly:true, stored:row});
  }catch{
    return failure('test_database_unavailable',503);
  }
}
// Public, read-only STAGING infrastructure check. Reports booleans, never
// secrets, token values, domains, emails, SQL contents, bucket names or data.
async function handleE2EReadiness(request,env){
 if(request.method!=='GET')return failure('method_not_allowed',405);
 const databaseBound=Boolean(env.E2E_DB);
 const mediaBound=Boolean(env.STAGING_MEDIA);
 const emailBound=Boolean(env.EMAIL);
 const emailConfigured=mailProviderReady(env);
 const senderSet=mailSenderReady(env);
 const allowlistSet=Boolean(env.STAGING_ALLOWED_EMAILS);
 const secretSet=typeof env.STAGING_IDENTITY_SECRET==='string'&&env.STAGING_IDENTITY_SECRET.length>=32;
 let schemaReady=false;
 if(databaseBound){
  try{
   const row=await env.E2E_DB.prepare(
    "SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('e2e_accounts','e2e_email_challenges','e2e_sessions','e2e_applications','e2e_payment_events','e2e_judge_scores','e2e_live_scores','e2e_final_votes','e2e_promotion_events')"
   ).first();
   schemaReady=Number(row?.n)===9;
  }catch{schemaReady=false}
 }
 // Read-only profile rollout gate: show why photo fields are still hidden.
 let profileTableReady=false;
 if(databaseBound){
  try{
   const row=await env.E2E_DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='e2e_application_profiles'").first();
   profileTableReady=row?.name==='e2e_application_profiles';
  }catch{profileTableReady=false}
 }
 // Staff-only capability probe is read-only; never expose email addresses,
 // challenge tokens, provider secrets, or permit an OTP request from this route.
 const invitedEmails=name=>String(env[name]||'').split(',').map(value=>value.trim().toLowerCase()).filter(emailAddress);
 const organizerEmails=invitedEmails('STAGING_ORGANIZER_EMAILS');
 const reviewerEmails=invitedEmails('STAGING_REVIEWER_EMAILS');
 const organizerInvites=organizerEmails.length>0;
 const reviewerInvites=reviewerEmails.length>0;
 // A user who requires both roles must occur on BOTH server-side lists.
 // Expose only a Boolean: do not reveal or log any address.
 const dualRoleInviteConfigured=organizerEmails.some(email=>reviewerEmails.includes(email));
 let staffSchemaReady=false;
 if(databaseBound){
  try{
   const row=await env.E2E_DB.prepare(
    "SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('e2e_accounts','e2e_email_challenges','e2e_sessions','e2e_staff_auth_attempts','e2e_staff_audit','e2e_registration_controls')"
   ).first();
   staffSchemaReady=Number(row?.n)===6;
  }catch{staffSchemaReady=false}
 }
 const staffHumanCheckEnabled=env.STAGING_STAFF_TURNSTILE_REQUIRED==='true';
 let staffHumanCheckReady=false;
 if(databaseBound&&staffSchemaReady&&staffHumanCheckEnabled){
  try{
   const config=await staffLoginConfig({...env,DB:env.E2E_DB});
   staffHumanCheckReady=Boolean(config.required&&config.siteKey);
  }catch{staffHumanCheckReady=false}
 }
 const profileFeatureEnabled=env.STAGING_PROFILE_URLS_ENABLED==='true';
 const otpEnabled=env.STAGING_E2E_ENABLED==='true';
 const linkMode=env.STAGING_SUBMISSION_MODE==='links';
 const ready=databaseBound&&schemaReady&&(linkMode||mediaBound)&&emailConfigured&&senderSet&&allowlistSet&&secretSet&&otpEnabled;
 const staffReady=databaseBound&&staffSchemaReady&&staffHumanCheckReady&&organizerInvites&&reviewerInvites&&emailConfigured&&senderSet&&secretSet&&otpEnabled;
 const dualRoleReady=staffReady&&dualRoleInviteConfigured;
 const supplementDb={...env,DB:env.E2E_DB};
 const supplementUploadSchemaReady=databaseBound&&await streamSupplementSchema(supplementDb.DB);
 const supplementDirectUploadReady=supplementUploadSchemaReady&&await streamSupplementReady(supplementDb,{role:'member'});
 return json({
  ok:true,testOnly:true,readiness:ready?'READY_FOR_INVITED_OTP_TEST':'BLOCKED',
  submissionMode:linkMode?'external_links':'private_uploads',privateMediaRequired:!linkMode,
  staff:{readyForLoginTest:staffReady,dualRoleReadyForLoginTest:dualRoleReady,
   dualRoleInviteConfigured,staffSchemaReady,organizerInviteListConfigured:organizerInvites,
   reviewerInviteListConfigured:reviewerInvites,humanCheckEnabled:staffHumanCheckEnabled,humanCheckReady:staffHumanCheckReady,
   emailProviderConfigured:emailConfigured,senderConfigured:senderSet,identitySecretConfigured:secretSet,
   explicitTestModeEnabled:otpEnabled},
  resources:{databaseBound,schemaReady,privateMediaBound:mediaBound,emailBound,emailServiceConfigured:emailConfigured,
   senderConfigured:senderSet,memberAllowlistConfigured:allowlistSet,
   identitySecretConfigured:secretSet,explicitTestModeEnabled:otpEnabled,
   profileTableReady,profileFeatureEnabled,profileUsable:profileTableReady&&profileFeatureEnabled,
   supplementUploadSchemaReady,supplementDirectUploadReady},
  note:'Read-only capability flags. READY does not prove an email was delivered, a record saved, or a file uploaded.'
 });
}
// Select the entire identity, entry, scoring and audit store together.
// A TEST session must never grant access to an official entry.
async function contestStore(env){
 if(!registrationWindow(env).officialMode)return env.E2E_DB;
 if(env.GHV_OFFICIAL_SINGLE_DB==='true'&&!env.OFFICIAL_DB&&env.E2E_DB)return env.E2E_DB;
 const db=env.OFFICIAL_DB;
 if(!db||!env.E2E_DB||db===env.E2E_DB)return null;
 try{
  const [season,alias]=await Promise.all([
   db.prepare("SELECT season FROM ghv_official_season WHERE season='2027-01'").first(),
   env.E2E_DB.prepare("SELECT name FROM sqlite_master WHERE name='ghv_official_season'").first()
  ]);
  return season?.season==='2027-01'&&!alias?db:null;
 }catch{return null}
}
export default {
  async scheduled(controller,env,ctx){
    const db=await contestStore(env);
    const contest={...env,E2E_DB:db,DB:db};
    await Promise.all([runPracticeSchedule(env),db&&drainRemovedMemberMedia(db,env.STAGING_MEDIA),
      db&&monitorSecurity(contest),pruneSiteTraffic(env),db&&drainReviewMail(contest).catch(()=>console.error('member_review_mail_drain_unavailable')),
      db&&runStreamV2Cron(contest).catch(()=>console.error('stream_v2_cleanup_cron_unavailable'))]);
  },
  async fetch(request,env,ctx) {
    const url=new URL(request.url);
    const {pathname}=url;
    if(pathname==='/api/staging/site-traffic')return handleSiteTraffic(request,env);
    const brand=['goldenhimalpalace.com','www.goldenhimalpalace.com'].includes(url.hostname);
    const alias=pathname.replace(/^\/+|\/+$/g,'').replace(/\.html$/,'');
    if(brand&&['member-login','member-portal','e2e-stage','payment-lab','test-lab','practice','admin-center'].includes(alias))
      return Response.redirect(new URL('/member.html#register',url),302);
    if(brand&&['judge-stage','organizer-stage'].includes(alias))
      return Response.redirect(new URL('/backoffice.html',url),302);
    if(brand&&alias==='architecture-preview')return Response.redirect(new URL('/news.html',url),302);
    if(brand&&pathname==='/api/e2e/mock-payment')return failure('checkout_paused',404);
    if(registrationWindow(env).officialMode&&(pathname.startsWith('/api/e2e/')||
       pathname==='/api/staging/registration-window'||pathname.startsWith('/api/staging/management/')||
       pathname==='/api/staging/e2e-readiness')){
      const db=await contestStore(env);
      if(!db)return failure('official_database_unavailable',503);
      const singleDb=env.GHV_OFFICIAL_SINGLE_DB==='true'&&db===env.E2E_DB;
      env=singleDb?{...env,E2E_DB:db}:{...env,TEST_REENTRY_DB:env.E2E_DB,E2E_DB:db};
    }
    if(pathname==='/api/staging/registration-window'){
      if(request.method!=='GET')return failure('method_not_allowed',405);
      return Response.json({ok:true,...registrationWindow(env)},{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
    }
    if(pathname.startsWith('/api/e2e/')){
      // Do not mix new applicant/OTP data with the legacy synthetic D1 fixture.
      // E2E_DB auto-provisions separately from the existing ghv-staging DB.
      if(!env.E2E_DB)return failure('e2e_database_not_bound',503);
      return handleE2E(request,{...env,DB:env.E2E_DB},ctx);
    }
    if(pathname.startsWith('/api/staging/management/'))return handleManagement(request,env,ctx);
    if(pathname.startsWith('/api/staging/practice/'))return handlePractice(request,env);
    if(pathname==='/api/staging/architecture-preview')return architecturePreview(request,env);
    if(pathname==='/api/staging/e2e-readiness')return handleE2EReadiness(request,env);
    if(pathname==='/api/staging/health')return handleHealth(request,env);
    if(pathname==='/api/staging/dashboard')return handleTestDashboard(request,env);
    if(pathname==='/api/staging/sample-read')return handleSampleRead(request,env);
    if(pathname==='/api/staging/ci-read')return handleCiFixtureRead(request,env);
    if(pathname==='/api/staging/registration-test')return handleSampleRegistration(request,env);
    if(pathname.startsWith('/api/'))return failure('not_found',404);
    if(pathname===PROMO_VIDEO_PATH)return servePromoVideoRange(request,env);
    const memberPage=['/member','/member.html'].includes(pathname);
    const memberChallenge=memberPage&&
      (env.STAGING_PUBLIC_SIGNUP_ENABLED==='true'||env.STAGING_PASSWORD_SIGNUP_ENABLED==='true');
    const staffPage=['/backoffice','/backoffice.html'].includes(pathname);
    const staffChallenge=staffPage&&env.STAGING_STAFF_TURNSTILE_REQUIRED==='true';
    const streamChallenge=['/member','/member.html'].includes(pathname)&&env.STAGING_STREAM_INTAKE_TEST_ENABLED==='true'&&env.STAGING_STREAM_REGISTRATION_TEST_ENABLED==='true';
    if(!memberPage&&!staffPage&&!streamChallenge)
      return env.ASSETS.fetch(request);
    // The asset ETag identifies the HTML, not the flag-dependent CSP.
    const headers=new Headers(request.headers);
    headers.delete('If-None-Match');
    headers.delete('If-Modified-Since');
    const asset=await env.ASSETS.fetch(new Request(request,{headers}));
    if(!asset.headers.get('Content-Type')?.includes('text/html'))return asset;
    const policy=asset.headers.get('Content-Security-Policy');
    if(!policy?.includes("script-src 'self';"))return asset;
    const turnstile='https://challenges.cloudflare.com';
    const response=new Response(asset.body,asset);
    response.headers.set('Cache-Control','no-store');
    let nextPolicy=policy;
    if(memberChallenge||staffChallenge)nextPolicy=nextPolicy.replace("script-src 'self';","script-src 'self' "+turnstile+"; frame-src "+turnstile+";");
    if(streamChallenge)nextPolicy=nextPolicy.replace("connect-src 'self';","connect-src 'self' https://upload.videodelivery.net https://videodelivery.net https://upload.cloudflarestream.com;");
    if(streamChallenge&&env.STAGING_STREAM_V2_TEST_ENABLED==='true'&&/^customer-[a-z0-9]+\.cloudflarestream\.com$/.test(env.STAGING_STREAM_PLAYER_HOST||'')){
      const origin='https://'+env.STAGING_STREAM_PLAYER_HOST;
      if(nextPolicy.includes('frame-src '))nextPolicy=nextPolicy.replace(/frame-src ([^;]+);/,'frame-src $1 '+origin+';');
      else nextPolicy=nextPolicy.replace("script-src 'self';","script-src 'self'; frame-src "+origin+";");
    }
    // External media frames only on member and staff review pages, with fixed provider origins. Never widen script/connect sources.
    if(memberPage||staffPage){const videoOrigins="'self' https://www.youtube-nocookie.com https://www.instagram.com https://www.tiktok.com https://www.facebook.com https://drive.google.com";
      if(nextPolicy.includes('frame-src '))nextPolicy=nextPolicy.replace(/frame-src ([^;]+);/,'frame-src $1 '+videoOrigins+';');
      else nextPolicy=nextPolicy.replace("script-src 'self';","script-src 'self'; frame-src "+videoOrigins+";");
    }
    response.headers.set('Content-Security-Policy',nextPolicy);
    return response;
  }
};
