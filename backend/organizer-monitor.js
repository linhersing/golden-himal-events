// Organizer-only read-only registration funnel, bottleneck & whole-site health monitor.
// Queries ONLY existing D1 tables defensively + read-only Stream usage probe: zero migrations, zero writes, zero PII, zero secrets.
import {registrationWindow} from './registration-window.js';
import {makeStreamTestAdapter} from './stream-provider-TEST.js';
import {mailProviderReady,mailSenderReady} from './staging-mail.js';

const NEPAL_OFFSET_SECONDS=20700; // UTC+05:45 (Asia/Kathmandu)
const PLAYER_HOST_RE=/^customer-[a-z0-9]+\.cloudflarestream\.com$/;
const round1=n=>Math.round((n+1e-9)*10)/10;

const nepalDayOf=nowSeconds=>new Date((nowSeconds+NEPAL_OFFSET_SECONDS)*1000).toISOString().slice(0,10);
const nepalDayStartOf=dayStr=>Math.floor(Date.parse(dayStr+'T00:00:00Z')/1000)-NEPAL_OFFSET_SECONDS;
const utcDayStartOf=nowSeconds=>{const d=new Date(nowSeconds*1000);return Math.floor(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())/1000);};

async function existingTables(db,names){
 if(!db||!names.length)return new Set();
 try{
  const placeholders=names.map(()=>'?').join(',');
  const rows=(await db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name IN (${placeholders})`).bind(...names).all()).results||[];
  return new Set(rows.map(r=>r.name));
 }catch{return new Set();}
}

async function scalar(db,sql,...args){
 try{
  const row=await db.prepare(sql).bind(...args).first();
  const v=Number(row?.n??0);
  return Number.isFinite(v)&&v>=0?v:0;
 }catch{return 0;}
}

async function nullableScalar(db,sql,...args){
 try{
  const row=await db.prepare(sql).bind(...args).first();
  if(!row||row.n===null||row.n===undefined)return null;
  const v=Number(row.n);
  return Number.isFinite(v)&&v>=0?v:null;
 }catch{return null;}
}

const LAUNCH_DAY='2027-01-01';
const addDays=(dayStr,delta)=>new Date(Date.parse(dayStr+'T00:00:00Z')+delta*86400000).toISOString().slice(0,10);
function buildDayRange(nepalDay){
 const minWindow=addDays(nepalDay,-89);
 const startDay=nepalDay>=LAUNCH_DAY?(minWindow>LAUNCH_DAY?minWindow:LAUNCH_DAY):addDays(nepalDay,-6);
 const days=[];
 for(let d=startDay;d<=nepalDay&&days.length<90;d=addDays(d,1))days.push(d);
 if(!days.length)days.push(nepalDay);
 return days;
}

async function queryRows(db,sql,...args){
 try{
  const res=await db.prepare(sql).bind(...args).all();
  return Array.isArray(res?.results)?res.results:[];
 }catch{return [];}
}

export function evaluateMonitorAlerts({
 windowPhase='testing',
 todayVisits=null,
 otpUsersToday=0,
 otpUsersTotal=0,
 otpFailedToday=0,
 verifiedToday=0,
 verifiedTotal=0,
 videoStarted24h=0,
 videoInvalid24h=0,
 videoStuck=0,
 videoReadyNotSubmitted=0,
 loggedInNotSubmitted=0,
 reviewMailFailed=0
}={}){
 const alerts=[];
 if(otpFailedToday>0){
  alerts.push({code:'otp_send_failed',level:'critical',metric:otpFailedToday});
 }
 if((otpUsersToday>=5&&verifiedToday/otpUsersToday<0.40)||(otpUsersTotal>=5&&verifiedTotal/otpUsersTotal<0.40)){
  const useToday=otpUsersToday>=5&&verifiedToday/otpUsersToday<0.40;
  const rate=Math.round((useToday?verifiedToday/otpUsersToday:verifiedTotal/otpUsersTotal)*100);
  alerts.push({code:'otp_login_drop',level:'warning',metric:rate});
 }
 if((videoInvalid24h>=3&&videoInvalid24h/Math.max(1,videoStarted24h)>=0.35)||videoStuck>=3){
  alerts.push({code:'video_upload_failures',level:'critical',metric:videoInvalid24h+videoStuck});
 }
 if(videoReadyNotSubmitted>=2){
  alerts.push({code:'uploaded_video_not_submitted',level:'warning',metric:videoReadyNotSubmitted});
 }
 if(verifiedTotal>=5&&loggedInNotSubmitted/verifiedTotal>=0.55){
  alerts.push({code:'logged_in_not_submitted',level:'warning',metric:Math.round(loggedInNotSubmitted/verifiedTotal*100)});
 }
 if(windowPhase==='official_open'&&todayVisits!==null&&todayVisits>=20&&otpUsersToday===0){
  alerts.push({code:'high_visits_no_otp',level:'warning',metric:todayVisits});
 }
 if(reviewMailFailed>0){
  alerts.push({code:'review_mail_failed',level:'warning',metric:reviewMailFailed});
 }
 const health=alerts.some(a=>a.level==='critical')?'critical':alerts.some(a=>a.level==='warning')?'warning':'ok';
 return {health,alerts};
}

export function evaluateSystemHealthChecks({
 windowPhase='testing',
 streamFlagsReady=false,
 openToAllMembers=false,
 streamSchemaReady=false,
 playerHostOk=false,
 streamConfigured=false,
 streamApiOk=false,
 percentUsed=null,
 remainingSeconds=null,
 videoStarted24h=0,
 videoInvalid24h=0,
 videoStuck=0,
 videoInFlight=0,
 supplementReady=false,
 mailReady=false,
 serverPlan='free',
 todayMailSent=0,
 otpFailedToday=0,
 reviewMailFailed=0,
 otpDrop=false,
 e2eEnabled=false,
 dbCoreReady=false,
 submittedTotal=0,
 submittedToday=0,
 funnelAttention=false,
 staffTurnstileRequired=false,
 turnstileReady=false,
 trafficAvailable=false,
 onlineNow=null,
 todayVisits=null
}={}){
 // 1. Video upload engine (Cloudflare Stream direct upload)
 let vidLight='green',vidReason='healthy';
 if(!streamFlagsReady||!streamSchemaReady||!playerHostOk||!streamConfigured){
  vidLight='red';vidReason='config_missing';
 }else if(!streamApiOk){
  vidLight='red';vidReason='stream_api_unreachable';
 }else if((Number.isFinite(percentUsed)&&percentUsed>=85)||(Number.isFinite(remainingSeconds)&&remainingSeconds<90)){
  vidLight='red';vidReason='quota_critical';
 }else if(videoStuck>=3||(videoInvalid24h>=3&&videoInvalid24h/Math.max(1,videoStarted24h)>=0.35)){
  vidLight='red';vidReason='upload_failures_high';
 }else if(!openToAllMembers){
  vidLight='yellow';vidReason='invite_only';
 }else if(Number.isFinite(percentUsed)&&percentUsed>=70){
  vidLight='yellow';vidReason='quota_warning';
 }else if(videoStuck>=1||videoInvalid24h>=2){
  vidLight='yellow';vidReason='uploads_need_attention';
 }
 const videoUploadEngine={
  id:'video_upload_engine',
  group:'video',
  light:vidLight,
  reason:vidReason,
  metrics:{
   percentUsed:Number.isFinite(percentUsed)?percentUsed:null,
   remainingMinutes:Number.isFinite(remainingSeconds)?Math.max(0,round1(remainingSeconds/60)):null,
   videoInvalid24h,
   videoStuck,
   videoInFlight
  }
 };

 // 2. 48h supplement direct video upload
 let supLight='green',supReason='healthy';
 if(!supplementReady){supLight='red';supReason='supplement_unavailable';}
 else if(vidLight==='red'){supLight='red';supReason='engine_down';}
 else if(vidLight==='yellow'){supLight='yellow';supReason='engine_warning';}
 const videoSupplementUpload={
  id:'video_supplement_upload',
  group:'video',
  light:supLight,
  reason:supReason,
  metrics:{supplementReady}
 };

 // 3. Video playback & embed (Stream private player + YouTube embed origin check augmented client-side)
 let playLight='green',playReason='healthy';
 if(!playerHostOk||!streamConfigured){playLight='red';playReason='player_not_configured';}
 else if(!streamApiOk){playLight='yellow';playReason='stream_probe_unverified';}
 const videoPlaybackEmbed={
  id:'video_playback_embed',
  group:'video',
  light:playLight,
  reason:playReason,
  metrics:{playerHostOk,streamApiOk}
 };

 // 4. Email delivery (Resend / OTP / review notices)
 let mailLight='green',mailReason='healthy';
 if(!mailReady){mailLight='red';mailReason='mail_not_configured';}
 else if(otpFailedToday>0){mailLight='red';mailReason='otp_send_failed';}
 else if(serverPlan!=='pro'&&todayMailSent>=95){mailLight='red';mailReason='mail_quota_critical';}
 else if(reviewMailFailed>0){mailLight='yellow';mailReason='review_mail_failed';}
 else if(otpDrop){mailLight='yellow';mailReason='otp_login_drop';}
 else if(serverPlan!=='pro'&&todayMailSent>=70){mailLight='yellow';mailReason='mail_quota_warning';}
 const emailDelivery={
  id:'email_delivery',
  group:'site',
  light:mailLight,
  reason:mailReason,
  metrics:{todayMailSent,otpFailedToday,reviewMailFailed,serverPlan}
 };

 // 5. Registration database & funnel
 let dbLight='green',dbReason='healthy';
 if(!e2eEnabled||!dbCoreReady){dbLight='red';dbReason='db_unavailable';}
 else if(funnelAttention){dbLight='yellow';dbReason='funnel_attention';}
 const registrationDb={
  id:'registration_db',
  group:'site',
  light:dbLight,
  reason:dbReason,
  metrics:{submittedTotal,submittedToday,windowPhase}
 };

 // 6. Human check (Turnstile) & site traffic
 let siteLight='green',siteReason='healthy';
 if(staffTurnstileRequired&&!turnstileReady){siteLight='red';siteReason='turnstile_missing';}
 else if(!turnstileReady){siteLight='yellow';siteReason='turnstile_optional_missing';}
 else if(!trafficAvailable){siteLight='yellow';siteReason='traffic_unavailable';}
 const turnstileSite={
  id:'turnstile_site',
  group:'site',
  light:siteLight,
  reason:siteReason,
  metrics:{onlineNow:onlineNow??null,todayVisits:todayVisits??null}
 };

 const systemChecks=[
  videoUploadEngine,
  videoSupplementUpload,
  videoPlaybackEmbed,
  emailDelivery,
  registrationDb,
  turnstileSite
 ];
 const overallLight=systemChecks.some(c=>c.light==='red')?'red':systemChecks.some(c=>c.light==='yellow')?'yellow':'green';
 return {overallLight,systemChecks};
}

export async function buildOrganizerMonitorReport({db,env={},actor,provider,now=Math.floor(Date.now()/1000)}={}){
 if(actor?.role!=='organizer')return {ok:false,error:'organizer_only'};
 const nepalDay=nepalDayOf(now);
 const nepalDayStart=nepalDayStartOf(nepalDay);
 const utcDayStart=utcDayStartOf(now);
 const last24hStart=now-86400;
 const stuckBefore=now-900;
 let windowPhase='testing';
 try{windowPhase=registrationWindow(env,now*1000).phase;}catch{}

 const tables=await existingTables(db,[
  'ghv_site_traffic_totals',
  'ghv_site_traffic_daily',
  'ghv_site_traffic_sessions',
  'e2e_email_challenges',
  'e2e_accounts',
  'e2e_sessions',
  'e2e_stream_sources_v2_test',
  'e2e_stream_intents_test',
  'e2e_stream_receipts_v2_test',
  'e2e_stream_receipts_test',
  'e2e_applications',
  'e2e_registration_controls',
  'e2e_frontline_2027_registration',
  'e2e_frontline_age_registration',
  'e2e_member_mailboxes',
  'e2e_test_application_approvals',
  'e2e_test_video_supplements',
  'e2e_member_review_mail',
  'e2e_test_rejection_mail'
 ]);

 const hasControls=tables.has('e2e_registration_controls');
 const activeAppCond=alias=>hasControls
  ?`${alias}.status != 'withdrawn' AND NOT EXISTS (SELECT 1 FROM e2e_registration_controls rc WHERE rc.application_id = ${alias}.id AND rc.state IN ('deleted','disabled'))`
  :`${alias}.status != 'withdrawn'`;

 // 1. Traffic (optional, null when traffic tables are absent)
 const trafficAvailable=tables.has('ghv_site_traffic_totals')&&tables.has('ghv_site_traffic_daily')&&tables.has('ghv_site_traffic_sessions');
 const totalVisits=trafficAvailable?await nullableScalar(db,'SELECT total AS n FROM ghv_site_traffic_totals WHERE id=?',1):null;
 const todayVisits=trafficAvailable?await scalar(db,'SELECT COALESCE(SUM(visits),0) AS n FROM ghv_site_traffic_daily WHERE day=?',nepalDay):null;
 const onlineNow=trafficAvailable?await scalar(db,'SELECT COUNT(*) AS n FROM ghv_site_traffic_sessions WHERE last_seen_at>?',now-300):null;

 // 2. OTP & Login
 let otpUsersTotal=0,otpUsersToday=0,otpRequestsTotal=0,otpRequestsToday=0,otpFailedToday=0,otpNotVerified=0;
 if(tables.has('e2e_email_challenges')){
  otpUsersTotal=await scalar(db,"SELECT COUNT(DISTINCT email_fingerprint) AS n FROM e2e_email_challenges WHERE kind='member' AND 1=?",1);
  otpUsersToday=await scalar(db,"SELECT COUNT(DISTINCT email_fingerprint) AS n FROM e2e_email_challenges WHERE kind='member' AND created_at>=?",nepalDayStart);
  otpRequestsTotal=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_email_challenges WHERE kind='member' AND 1=?",1);
  otpRequestsToday=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_email_challenges WHERE kind='member' AND created_at>=?",nepalDayStart);
  otpFailedToday=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_email_challenges WHERE kind='member' AND created_at>=? AND used_at IS NOT NULL AND attempts=0 AND (used_at-created_at)<=15",nepalDayStart);
  if(tables.has('e2e_accounts')){
   otpNotVerified=await scalar(db,"SELECT COUNT(DISTINCT c.email_fingerprint) AS n FROM e2e_email_challenges c WHERE c.kind='member' AND NOT EXISTS (SELECT 1 FROM e2e_accounts acc WHERE acc.email_fingerprint=c.email_fingerprint AND acc.role='member' AND acc.verified_at IS NOT NULL) AND 1=?",1);
  }
 }

 let verifiedTotal=0,verifiedToday=0,activeMemberSessions=0;
 if(tables.has('e2e_accounts')){
  verifiedTotal=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_accounts WHERE role='member' AND verified_at IS NOT NULL AND 1=?",1);
  verifiedToday=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_accounts WHERE role='member' AND verified_at IS NOT NULL AND verified_at>=?",nepalDayStart);
  if(tables.has('e2e_sessions')){
   activeMemberSessions=await scalar(db,"SELECT COUNT(DISTINCT s.account_id) AS n FROM e2e_sessions s JOIN e2e_accounts acc ON acc.id=s.account_id WHERE acc.role='member' AND s.expires_at>?",now);
  }
 }

 // 3. Video Upload Pipeline (v2 primary, v1 fallback if v2 table is empty/absent)
 let videoStartedTotal=0,videoStartedToday=0,videoReadyAccountsTotal=0,videoReadyAccountsToday=0;
 let videoInFlight=0,videoStuck=0,videoInvalid24h=0,videoStarted24h=0,videoReadyNotSubmitted=0;
 if(tables.has('e2e_stream_sources_v2_test')){
  videoStartedTotal=await scalar(db,"SELECT COUNT(DISTINCT account_id) AS n FROM e2e_stream_sources_v2_test WHERE state!='deleted' AND 1=?",1);
  videoStartedToday=await scalar(db,"SELECT COUNT(DISTINCT account_id) AS n FROM e2e_stream_sources_v2_test WHERE state!='deleted' AND created_at>=?",nepalDayStart);
  videoReadyAccountsTotal=await scalar(db,"SELECT COUNT(DISTINCT account_id) AS n FROM e2e_stream_sources_v2_test WHERE state IN ('ready','source_ready') AND 1=?",1);
  videoReadyAccountsToday=await scalar(db,"SELECT COUNT(DISTINCT account_id) AS n FROM e2e_stream_sources_v2_test WHERE state IN ('ready','source_ready') AND created_at>=?",nepalDayStart);
  videoInFlight=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_sources_v2_test WHERE state IN ('source_provisioning','source_issued','source_ambiguous','clip_provisioning','clip_issued','clip_ambiguous') AND expires_at>?",now);
  videoStuck=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_sources_v2_test WHERE state IN ('source_ambiguous','clip_ambiguous') OR (state IN ('source_provisioning','source_issued','clip_provisioning','clip_issued') AND created_at<?)",stuckBefore);
  videoInvalid24h=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_sources_v2_test WHERE state='invalid' AND created_at>=?",last24hStart);
  videoStarted24h=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_sources_v2_test WHERE state!='deleted' AND created_at>=?",last24hStart);
  if(tables.has('e2e_applications')){
   videoReadyNotSubmitted=await scalar(db,`SELECT COUNT(DISTINCT v.account_id) AS n FROM e2e_stream_sources_v2_test v WHERE v.state IN ('ready','source_ready') AND NOT EXISTS (SELECT 1 FROM e2e_applications a WHERE a.account_id=v.account_id AND ${activeAppCond('a')}) AND 1=?`,1);
  }
 }
 if(videoStartedTotal===0&&tables.has('e2e_stream_intents_test')){
  videoStartedTotal=await scalar(db,"SELECT COUNT(DISTINCT account_id) AS n FROM e2e_stream_intents_test WHERE state!='deleted' AND 1=?",1);
  videoStartedToday=await scalar(db,"SELECT COUNT(DISTINCT account_id) AS n FROM e2e_stream_intents_test WHERE state!='deleted' AND created_at>=?",nepalDayStart);
  videoReadyAccountsTotal=await scalar(db,"SELECT COUNT(DISTINCT account_id) AS n FROM e2e_stream_intents_test WHERE state='ready' AND 1=?",1);
  videoReadyAccountsToday=await scalar(db,"SELECT COUNT(DISTINCT account_id) AS n FROM e2e_stream_intents_test WHERE state='ready' AND created_at>=?",nepalDayStart);
  videoInFlight=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_intents_test WHERE state IN ('provisioning','issued','ambiguous') AND expires_at>?",now);
  videoStuck=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_intents_test WHERE state='ambiguous' OR (state IN ('provisioning','issued') AND created_at<?)",stuckBefore);
  videoInvalid24h=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_intents_test WHERE state='invalid' AND created_at>=?",last24hStart);
  videoStarted24h=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_intents_test WHERE state!='deleted' AND created_at>=?",last24hStart);
  if(tables.has('e2e_applications')){
   videoReadyNotSubmitted=await scalar(db,`SELECT COUNT(DISTINCT v.account_id) AS n FROM e2e_stream_intents_test v WHERE v.state='ready' AND NOT EXISTS (SELECT 1 FROM e2e_applications a WHERE a.account_id=v.account_id AND ${activeAppCond('a')}) AND 1=?`,1);
  }
 }

 // 4. Active Submissions & Logged-in-not-submitted
 let submittedTotal=0,submittedToday=0,lastSubmittedAt=null,loggedInNotSubmitted=0;
 if(tables.has('e2e_applications')){
  submittedTotal=await scalar(db,`SELECT COUNT(*) AS n FROM e2e_applications a WHERE ${activeAppCond('a')} AND 1=?`,1);
  submittedToday=await scalar(db,`SELECT COUNT(*) AS n FROM e2e_applications a WHERE ${activeAppCond('a')} AND a.created_at>=?`,nepalDayStart);
  lastSubmittedAt=await nullableScalar(db,`SELECT MAX(a.created_at) AS n FROM e2e_applications a WHERE ${activeAppCond('a')} AND 1=?`,1);
  if(tables.has('e2e_accounts')){
   loggedInNotSubmitted=await scalar(db,`SELECT COUNT(*) AS n FROM e2e_accounts acc WHERE acc.role='member' AND acc.verified_at IS NOT NULL AND NOT EXISTS (SELECT 1 FROM e2e_applications a WHERE a.account_id=acc.id AND ${activeAppCond('a')}) AND 1=?`,1);
  }
 }

 // 5. Review mail health
 let reviewMailFailed=0,reviewMailQueued=0;
 for(const tbl of ['e2e_member_review_mail','e2e_test_rejection_mail']){
  if(tables.has(tbl)){
   reviewMailFailed+=await scalar(db,`SELECT COUNT(*) AS n FROM ${tbl} WHERE status='failed' AND 1=?`,1);
   reviewMailQueued+=await scalar(db,`SELECT COUNT(*) AS n FROM ${tbl} WHERE status='queued' AND 1=?`,1);
  }
 }

 // 6. Breakdowns
 const languages={ne:0,en:0,zh:0,unknown:0};
 if(tables.has('e2e_accounts')&&tables.has('e2e_member_mailboxes')){
  try{
   const rows=(await db.prepare("SELECT COALESCE(m.locale,'unknown') AS loc, COUNT(*) AS n FROM e2e_accounts acc LEFT JOIN e2e_member_mailboxes m ON m.account_id=acc.id WHERE acc.role='member' AND acc.verified_at IS NOT NULL GROUP BY loc").all()).results||[];
   for(const r of rows){
    const key=r.loc==='ne'||r.loc==='en'||r.loc==='zh'?r.loc:'unknown';
    languages[key]+=Math.max(0,Number(r.n)||0);
   }
  }catch{}
 }

 const uploadMethods={direct:0,externalLink:0};
 if(tables.has('e2e_applications')&&submittedTotal>0){
  const hasV2R=tables.has('e2e_stream_receipts_v2_test');
  const hasV1R=tables.has('e2e_stream_receipts_test');
  if(hasV2R||hasV1R){
   const clauses=[];
   if(hasV2R)clauses.push('EXISTS (SELECT 1 FROM e2e_stream_receipts_v2_test r2 WHERE r2.application_id=a.id)');
   if(hasV1R)clauses.push('EXISTS (SELECT 1 FROM e2e_stream_receipts_test r1 WHERE r1.application_id=a.id)');
   uploadMethods.direct=await scalar(db,`SELECT COUNT(*) AS n FROM e2e_applications a WHERE ${activeAppCond('a')} AND (${clauses.join(' OR ')}) AND 1=?`,1);
  }
  uploadMethods.externalLink=Math.max(0,submittedTotal-uploadMethods.direct);
 }

 const regions={A:0,B:0,other:0};
 if(tables.has('e2e_applications')&&submittedTotal>0){
  const regionSources=[];
  if(tables.has('e2e_frontline_2027_registration'))regionSources.push('SELECT application_id, competition_region FROM e2e_frontline_2027_registration');
  if(tables.has('e2e_frontline_age_registration'))regionSources.push('SELECT application_id, competition_region FROM e2e_frontline_age_registration');
  if(regionSources.length){
   try{
    const unionSql=regionSources.join(' UNION ');
    const rows=(await db.prepare(`SELECT COALESCE(f.competition_region,'other') AS reg, COUNT(DISTINCT a.id) AS n FROM e2e_applications a LEFT JOIN (${unionSql}) f ON f.application_id=a.id WHERE ${activeAppCond('a')} GROUP BY reg`).all()).results||[];
    for(const r of rows){
     const key=r.reg==='A'||r.reg==='B'?r.reg:'other';
     regions[key]+=Math.max(0,Number(r.n)||0);
    }
   }catch{regions.other=submittedTotal;}
  }else{
   regions.other=submittedTotal;
  }
 }

 const reviewPipeline={pending:0,supplement:0,approved:0,rejected:0};
 if(tables.has('e2e_applications')&&submittedTotal>0){
  const hasApp=tables.has('e2e_test_application_approvals');
  const hasSup=tables.has('e2e_test_video_supplements');
  reviewPipeline.rejected=await scalar(db,`SELECT COUNT(*) AS n FROM e2e_applications a WHERE ${activeAppCond('a')} AND a.status='rejected' AND 1=?`,1);
  if(hasApp){
   reviewPipeline.approved=await scalar(db,`SELECT COUNT(*) AS n FROM e2e_applications a WHERE ${activeAppCond('a')} AND a.status!='rejected' AND EXISTS (SELECT 1 FROM e2e_test_application_approvals ap WHERE ap.application_id=a.id) AND 1=?`,1);
  }
  if(hasSup){
   const notApproved=hasApp?'AND NOT EXISTS (SELECT 1 FROM e2e_test_application_approvals ap WHERE ap.application_id=a.id)':'';
   reviewPipeline.supplement=await scalar(db,`SELECT COUNT(*) AS n FROM e2e_applications a WHERE ${activeAppCond('a')} AND a.status!='rejected' ${notApproved} AND EXISTS (SELECT 1 FROM e2e_test_video_supplements sp WHERE sp.application_id=a.id AND sp.submitted_at IS NULL) AND 1=?`,1);
  }
  reviewPipeline.pending=Math.max(0,submittedTotal-reviewPipeline.rejected-reviewPipeline.approved-reviewPipeline.supplement);
 }

 // 6B. Daily trend series (since 2027-01-01 Nepal time, 100% read-only & zero PII)
 const trendDays=buildDayRange(nepalDay);
 const trendStartDay=trendDays[0];
 const trendStartEpoch=nepalDayStartOf(trendStartDay);
 const visitsMap=new Map(),otpMap=new Map(),verifiedMap=new Map(),videoMap=new Map(),appMap=new Map();
 if(trafficAvailable){
  for(const r of await queryRows(db,'SELECT day, COALESCE(SUM(visits),0) AS n FROM ghv_site_traffic_daily WHERE day>=? AND day<=? GROUP BY day',trendStartDay,nepalDay)){
   if(r?.day)visitsMap.set(String(r.day),Math.max(0,Number(r.n)||0));
  }
 }
 if(tables.has('e2e_email_challenges')){
  for(const r of await queryRows(db,"SELECT date(created_at+20700,'unixepoch') AS day, COUNT(DISTINCT email_fingerprint) AS n FROM e2e_email_challenges WHERE kind='member' AND created_at>=? GROUP BY day",trendStartEpoch)){
   if(r?.day)otpMap.set(String(r.day),Math.max(0,Number(r.n)||0));
  }
 }
 if(tables.has('e2e_accounts')){
  for(const r of await queryRows(db,"SELECT date(verified_at+20700,'unixepoch') AS day, COUNT(*) AS n FROM e2e_accounts WHERE role='member' AND verified_at IS NOT NULL AND verified_at>=? GROUP BY day",trendStartEpoch)){
   if(r?.day)verifiedMap.set(String(r.day),Math.max(0,Number(r.n)||0));
  }
 }
 if(tables.has('e2e_stream_sources_v2_test')&&videoStartedTotal>0){
  const v2Rows=await queryRows(db,"SELECT date(created_at+20700,'unixepoch') AS day, COUNT(DISTINCT account_id) AS started, COUNT(DISTINCT CASE WHEN state IN ('ready','source_ready') THEN account_id END) AS ready FROM e2e_stream_sources_v2_test WHERE state!='deleted' AND created_at>=? GROUP BY day",trendStartEpoch);
  for(const r of v2Rows){
   if(r?.day)videoMap.set(String(r.day),{started:Math.max(0,Number(r.started)||0),ready:Math.max(0,Number(r.ready)||0)});
  }
 }
 if(videoMap.size===0&&tables.has('e2e_stream_intents_test')){
  const v1Rows=await queryRows(db,"SELECT date(created_at+20700,'unixepoch') AS day, COUNT(DISTINCT account_id) AS started, COUNT(DISTINCT CASE WHEN state='ready' THEN account_id END) AS ready FROM e2e_stream_intents_test WHERE state!='deleted' AND created_at>=? GROUP BY day",trendStartEpoch);
  for(const r of v1Rows){
   if(r?.day)videoMap.set(String(r.day),{started:Math.max(0,Number(r.started)||0),ready:Math.max(0,Number(r.ready)||0)});
  }
 }
 if(tables.has('e2e_applications')){
  const directClauses=[];
  if(tables.has('e2e_stream_receipts_v2_test'))directClauses.push('EXISTS (SELECT 1 FROM e2e_stream_receipts_v2_test r2 WHERE r2.application_id=a.id)');
  if(tables.has('e2e_stream_receipts_test'))directClauses.push('EXISTS (SELECT 1 FROM e2e_stream_receipts_test r1 WHERE r1.application_id=a.id)');
  const directExpr=directClauses.length?directClauses.join(' OR '):'0';
  const regionSources=[];
  if(tables.has('e2e_frontline_2027_registration'))regionSources.push('SELECT application_id, competition_region FROM e2e_frontline_2027_registration');
  if(tables.has('e2e_frontline_age_registration'))regionSources.push('SELECT application_id, competition_region FROM e2e_frontline_age_registration');
  const regionJoin=regionSources.length?`LEFT JOIN (${regionSources.join(' UNION ')}) f ON f.application_id=a.id`:'';
  const regAExpr=regionSources.length?"COUNT(DISTINCT CASE WHEN f.competition_region='A' THEN a.id END)":'0';
  const regBExpr=regionSources.length?"COUNT(DISTINCT CASE WHEN f.competition_region='B' THEN a.id END)":'0';
  for(const r of await queryRows(db,`SELECT date(a.created_at+20700,'unixepoch') AS day, COUNT(DISTINCT a.id) AS submitted, COUNT(DISTINCT CASE WHEN (${directExpr}) THEN a.id END) AS direct_submitted, ${regAExpr} AS region_a, ${regBExpr} AS region_b FROM e2e_applications a ${regionJoin} WHERE ${activeAppCond('a')} AND a.created_at>=? GROUP BY day`,trendStartEpoch)){
   if(r?.day){
    const sub=Math.max(0,Number(r.submitted)||0);
    const dir=Math.min(sub,Math.max(0,Number(r.direct_submitted)||0));
    appMap.set(String(r.day),{submitted:sub,directSubmitted:dir,regionA:Math.max(0,Number(r.region_a)||0),regionB:Math.max(0,Number(r.region_b)||0)});
   }
  }
 }
 let cumSubmitted=0;
 const trendTotals={visits:trafficAvailable?0:null,otpUsers:0,verified:0,videoStarted:0,videoReady:0,submitted:0,directSubmitted:0,linkSubmitted:0,regionA:0,regionB:0};
 let peakVisits=trafficAvailable?{day:nepalDay,value:0}:null;
 let peakSubmitted={day:nepalDay,value:0};
 const trendSeries=trendDays.map(day=>{
  const visits=trafficAvailable?(visitsMap.get(day)||0):null;
  const otpUsers=otpMap.get(day)||0;
  const verified=verifiedMap.get(day)||0;
  const vid=videoMap.get(day)||{started:0,ready:0};
  const app=appMap.get(day)||{submitted:0,directSubmitted:0,regionA:0,regionB:0};
  const linkSubmitted=Math.max(0,app.submitted-app.directSubmitted);
  cumSubmitted+=app.submitted;
  if(trafficAvailable){
   trendTotals.visits+=visits;
   if(visits>peakVisits.value)peakVisits={day,value:visits};
  }
  trendTotals.otpUsers+=otpUsers;
  trendTotals.verified+=verified;
  trendTotals.videoStarted+=vid.started;
  trendTotals.videoReady+=vid.ready;
  trendTotals.submitted+=app.submitted;
  trendTotals.directSubmitted+=app.directSubmitted;
  trendTotals.linkSubmitted+=linkSubmitted;
  trendTotals.regionA+=app.regionA;
  trendTotals.regionB+=app.regionB;
  if(app.submitted>peakSubmitted.value)peakSubmitted={day,value:app.submitted};
  return {
   day,visits,otpUsers,verified,
   videoStarted:vid.started,videoReady:vid.ready,
   submitted:app.submitted,directSubmitted:app.directSubmitted,linkSubmitted,
   regionA:app.regionA,regionB:app.regionB,cumSubmitted
  };
 });
 const dailyTrend={
  since:trendStartDay,
  until:nepalDay,
  dayCount:trendSeries.length,
  trafficAvailable,
  totals:trendTotals,
  peaks:{visits:peakVisits,submitted:peakSubmitted},
  series:trendSeries
 };

 // 7. Live read-only system health lights (zero writes, zero secret leakage)
 const streamFlagsReady=env.STAGING_STREAM_INTAKE_TEST_ENABLED==='true'&&env.STAGING_STREAM_REGISTRATION_TEST_ENABLED==='true'&&env.STAGING_STREAM_V2_TEST_ENABLED==='true';
 const openToAllMembers=env.STAGING_STREAM_OPEN_TO_ALL_MEMBERS==='true';
 const streamSchemaReady=['e2e_stream_intents_test','e2e_stream_receipts_test','e2e_stream_sources_v2_test','e2e_stream_receipts_v2_test'].every(t=>tables.has(t));
 const playerHostOk=PLAYER_HOST_RE.test(env.STAGING_STREAM_PLAYER_HOST||'');
 const streamAdapter=provider!==undefined
  ?provider
  :makeStreamTestAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN});
 const streamConfigured=Boolean(streamAdapter);
 let usage=null;
 if(streamAdapter){
  try{usage=await streamAdapter.storageUsage();}catch{usage={ok:false,reason:'provider_unavailable'};}
 }
 const streamApiOk=Boolean(
  usage?.ok&&Number.isSafeInteger(usage.paidSeconds)&&usage.paidSeconds>0&&
  Number.isSafeInteger(usage.occupiedSeconds)&&usage.occupiedSeconds>=0
 );
 let pendingReservedSeconds=0;
 if(tables.has('e2e_stream_sources_v2_test')){
  pendingReservedSeconds+=await scalar(db,"SELECT COALESCE(SUM(reserved_seconds),0) AS n FROM e2e_stream_sources_v2_test WHERE state NOT IN ('ready','source_ready','deleted','invalid') AND 1=?",1);
 }
 if(tables.has('e2e_stream_intents_test')){
  pendingReservedSeconds+=await scalar(db,"SELECT COALESCE(SUM(reserved_seconds),0) AS n FROM e2e_stream_intents_test WHERE state NOT IN ('ready','deleted','invalid') AND 1=?",1);
 }
 const percentUsed=streamApiOk?round1((usage.occupiedSeconds+pendingReservedSeconds)/usage.paidSeconds*100):null;
 const remainingSeconds=streamApiOk?Math.max(0,usage.paidSeconds-(usage.occupiedSeconds+pendingReservedSeconds)):null;

 let supplementColReady=false;
 if(tables.has('e2e_stream_sources_v2_test')){
  try{
   supplementColReady=Boolean(await db.prepare("SELECT 1 FROM pragma_table_info('e2e_stream_sources_v2_test') WHERE name='supplement_application_id'").first());
  }catch{supplementColReady=false;}
 }
 const supplementReady=streamFlagsReady&&streamSchemaReady&&tables.has('e2e_test_video_supplements')&&supplementColReady&&env.STAGING_TEST_APPROVAL_ENABLED==='true';

 let todayMailSent=0;
 if(tables.has('e2e_email_challenges')){
  todayMailSent+=await scalar(db,'SELECT COUNT(*) AS n FROM e2e_email_challenges WHERE created_at>=?',utcDayStart);
 }
 for(const tbl of ['e2e_member_review_mail','e2e_test_rejection_mail']){
  if(tables.has(tbl)){
   todayMailSent+=await scalar(db,"SELECT COUNT(*) AS n FROM "+tbl+" WHERE queued_at>=? AND status='accepted'",utcDayStart);
  }
 }
 const mailReady=Boolean(mailProviderReady(env)&&mailSenderReady(env));
 const serverPlan=env.GHV_RESEND_PLAN==='pro'?'pro':'free';
 const dbCoreReady=['e2e_accounts','e2e_sessions','e2e_applications','e2e_registration_controls'].every(t=>tables.has(t))&&(tables.has('e2e_frontline_age_registration')||tables.has('e2e_frontline_2027_registration'));
 const turnstileReady=typeof env.STAGING_TURNSTILE_SITE_KEY==='string'&&env.STAGING_TURNSTILE_SITE_KEY.trim().length>=10&&typeof env.STAGING_TURNSTILE_SECRET_KEY==='string'&&env.STAGING_TURNSTILE_SECRET_KEY.trim().length>=10;

 const {health:alertHealth,alerts}=evaluateMonitorAlerts({
  windowPhase,
  todayVisits,
  otpUsersToday,
  otpUsersTotal,
  otpFailedToday,
  verifiedToday,
  verifiedTotal,
  videoStarted24h,
  videoInvalid24h,
  videoStuck,
  videoReadyNotSubmitted,
  loggedInNotSubmitted,
  reviewMailFailed
 });

 const {overallLight:checksLight,systemChecks}=evaluateSystemHealthChecks({
  windowPhase,
  streamFlagsReady,
  openToAllMembers,
  streamSchemaReady,
  playerHostOk,
  streamConfigured,
  streamApiOk,
  percentUsed,
  remainingSeconds,
  videoStarted24h,
  videoInvalid24h,
  videoStuck,
  videoInFlight,
  supplementReady,
  mailReady,
  serverPlan,
  todayMailSent,
  otpFailedToday,
  reviewMailFailed,
  otpDrop:alerts.some(a=>a.code==='otp_login_drop'),
  e2eEnabled:env.STAGING_E2E_ENABLED==='true',
  dbCoreReady,
  submittedTotal,
  submittedToday,
  funnelAttention:alerts.some(a=>['high_visits_no_otp','logged_in_not_submitted','uploaded_video_not_submitted'].includes(a.code)),
  staffTurnstileRequired:env.STAGING_STAFF_TURNSTILE_REQUIRED==='true',
  turnstileReady,
  trafficAvailable,
  onlineNow,
  todayVisits
 });

 const overallLight=(checksLight==='red'||alertHealth==='critical')?'red':(checksLight==='yellow'||alertHealth==='warning')?'yellow':'green';
 const health=overallLight==='red'?'critical':overallLight==='yellow'?'warning':'ok';

 return {
  ok:true,
  checkedAt:new Date(now*1000).toISOString(),
  timeZone:'Asia/Kathmandu',
  nepalDay,
  windowPhase,
  overallLight,
  health,
  systemChecks,
  alerts,
  stuck:{
   onlineNow,
   activeMemberSessions,
   otpNotVerified,
   loggedInNotSubmitted,
   videoReadyNotSubmitted,
   videoInFlight,
   videoStuck,
   videoInvalid24h,
   lastSubmittedAt
  },
  funnel:{
   total:{
    visits:totalVisits,
    otpUsers:otpUsersTotal,
    otpRequests:otpRequestsTotal,
    verified:verifiedTotal,
    videoStarted:videoStartedTotal,
    videoReady:videoReadyAccountsTotal,
    submitted:submittedTotal
   },
   today:{
    visits:todayVisits,
    otpUsers:otpUsersToday,
    otpRequests:otpRequestsToday,
    verified:verifiedToday,
    videoStarted:videoStartedToday,
    videoReady:videoReadyAccountsToday,
    submitted:submittedToday
   }
  },
  breakdowns:{languages,uploadMethods,regions,reviewPipeline},
  dailyTrend,
  mail:{otpFailedToday,reviewMailFailed,reviewMailQueued}
 };
}
