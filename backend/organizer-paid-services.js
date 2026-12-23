// Organizer-only live telemetry for paid external services (Cloudflare Stream + Resend).
// Read-only: reuses existing Stream storage-usage permission and existing D1 tables.
// Never exposes API keys, account IDs, tokens, player hosts, or raw email addresses.
import {makeStreamTestAdapter} from './stream-provider-TEST.js';
import {resolveStreamBudgetSeconds} from './stream-source-v2-TEST.js';

const FREE_DAILY_MAIL_LIMIT=100;
const FREE_MONTHLY_MAIL_LIMIT=3000;
const PRO_MONTHLY_MAIL_LIMIT=50000;
const STARTER_INCLUDED_DELIVERY_MINUTES=5000;

const round1=n=>Math.round((n+1e-9)*10)/10;

function utcBoundaries(nowSeconds){
 const d=new Date(nowSeconds*1000);
 const dayStart=Math.floor(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())/1000);
 const monthStart=Math.floor(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)/1000);
 return {dayStart,monthStart,nextResetAt:new Date((dayStart+86400)*1000).toISOString()};
}

async function existingTables(db,names){
 if(!db||!names.length)return new Set();
 try{
  const placeholders=names.map(()=>'?').join(',');
  const rows=(await db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name IN (${placeholders})`).bind(...names).all()).results||[];
  return new Set(rows.map(r=>r.name));
 }catch{return new Set()}
}

async function scalar(db,sql,...args){
 try{
  const row=await db.prepare(sql).bind(...args).first();
  const v=Number(row?.n??0);
  return Number.isFinite(v)&&v>=0?v:0;
 }catch{return 0}
}

export function classifyStreamStatus({officialAvailable,percentUsed,remainingSeconds}){
 if(!officialAvailable||!Number.isFinite(percentUsed)||!Number.isFinite(remainingSeconds))return 'unavailable';
 if(percentUsed>=85||remainingSeconds<90)return 'critical';
 if(percentUsed>=70)return 'warning';
 return 'safe';
}

export function classifyResendStatus({todaySent,monthSent,todayFailed,plan='free'}){
 if(plan==='pro'){
  const pct=monthSent/PRO_MONTHLY_MAIL_LIMIT*100;
  if(pct>=85)return 'critical';
  if(pct>=70)return 'warning';
  return 'safe';
 }
 if(todaySent>=95||todayFailed>0||monthSent>=2850)return 'critical';
 if(todaySent>=70||monthSent>=2100)return 'warning';
 return 'safe';
}

export async function buildOrganizerPaidServicesReport({db,env={},actor,provider,now=Math.floor(Date.now()/1000)}={}){
 if(actor?.role!=='organizer')return {ok:false,error:'organizer_only'};
 const {dayStart,monthStart,nextResetAt}=utcBoundaries(now);
 const tables=await existingTables(db,[
  'e2e_applications',
  'e2e_email_challenges',
  'e2e_member_review_mail',
  'e2e_test_rejection_mail',
  'e2e_stream_sources_v2_test',
  'e2e_stream_intents_test',
  'e2e_demo_2027_scores',
  'e2e_judge_scores'
 ]);

 // 1. Live contestant & video pipeline pulse
 const totalApplications=tables.has('e2e_applications')
  ?await scalar(db,'SELECT COUNT(*) AS n FROM e2e_applications WHERE 1=?',1):0;
 const todayApplications=tables.has('e2e_applications')
  ?await scalar(db,'SELECT COUNT(*) AS n FROM e2e_applications WHERE created_at>=?',dayStart):0;

 // 2. Live Cloudflare Stream storage + D1 in-flight reservations + delivery estimate
 const streamAdapter=provider!==undefined
  ?provider
  :makeStreamTestAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN});
 const streamConfigured=Boolean(streamAdapter);
 let usage=null;
 if(streamAdapter){
  try{usage=await streamAdapter.storageUsage();}catch{usage={ok:false,reason:'provider_unavailable'}}
 }
 const officialAvailable=Boolean(
  usage?.ok&&Number.isSafeInteger(usage.paidSeconds)&&usage.paidSeconds>0&&
  Number.isSafeInteger(usage.occupiedSeconds)&&usage.occupiedSeconds>=0
 );

 let v2PendingCount=0,v2PendingSeconds=0,v2ReadyCount=0,v2UnreclaimedRaw=0,v2MonthUploads=0;
 if(tables.has('e2e_stream_sources_v2_test')){
  v2PendingCount=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_sources_v2_test WHERE state NOT IN ('ready','source_ready','deleted','invalid') AND 1=?",1);
  v2PendingSeconds=await scalar(db,"SELECT COALESCE(SUM(reserved_seconds),0) AS n FROM e2e_stream_sources_v2_test WHERE state NOT IN ('ready','source_ready','deleted','invalid') AND 1=?",1);
  v2ReadyCount=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_sources_v2_test WHERE state IN ('ready','source_ready') AND 1=?",1);
  v2UnreclaimedRaw=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_sources_v2_test WHERE state='ready' AND clip_uid IS NOT NULL AND next_check_at!=-2 AND 1=?",1);
  v2MonthUploads=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_sources_v2_test WHERE state!='deleted' AND created_at>=?",monthStart);
 }
 let v1PendingCount=0,v1PendingSeconds=0,v1ReadyCount=0,v1MonthUploads=0;
 if(tables.has('e2e_stream_intents_test')){
  v1PendingCount=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_intents_test WHERE state NOT IN ('ready','deleted','invalid') AND 1=?",1);
  v1PendingSeconds=await scalar(db,"SELECT COALESCE(SUM(reserved_seconds),0) AS n FROM e2e_stream_intents_test WHERE state NOT IN ('ready','deleted','invalid') AND 1=?",1);
  v1ReadyCount=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_intents_test WHERE state='ready' AND 1=?",1);
  v1MonthUploads=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_stream_intents_test WHERE state!='deleted' AND created_at>=?",monthStart);
 }
 const pendingUploads=v2PendingCount+v1PendingCount;
 const pendingReservedSeconds=v2PendingSeconds+v1PendingSeconds;
 const readyVideos=v2ReadyCount+v1ReadyCount;
 const appBudgetSeconds=resolveStreamBudgetSeconds(env);

 let monthScoredViews=0;
 if(tables.has('e2e_demo_2027_scores')){
  monthScoredViews+=await scalar(db,'SELECT COUNT(*) AS n FROM e2e_demo_2027_scores WHERE created_at>=?',monthStart);
 }
 if(tables.has('e2e_judge_scores')){
  monthScoredViews+=await scalar(db,'SELECT COUNT(*) AS n FROM e2e_judge_scores WHERE created_at>=?',monthStart);
 }
 const estimatedDeliveryMinutes=round1((monthScoredViews+v2MonthUploads+v1MonthUploads)*1.5);

 let stream;
 if(officialAvailable){
  const effectiveOccupiedSeconds=usage.occupiedSeconds+pendingReservedSeconds;
  const remainingSeconds=Math.max(0,usage.paidSeconds-effectiveOccupiedSeconds);
  const percentUsed=round1(effectiveOccupiedSeconds/usage.paidSeconds*100);
  const status=classifyStreamStatus({officialAvailable:true,percentUsed,remainingSeconds});
  stream={
   officialAvailable:true,
   configured:streamConfigured,
   status,
   occupiedMinutes:round1(usage.occupiedSeconds/60),
   pendingReservedMinutes:round1(pendingReservedSeconds/60),
   effectiveOccupiedMinutes:round1(effectiveOccupiedSeconds/60),
   paidMinutes:Math.round(usage.paidSeconds/60),
   appBudgetMinutes:Math.round(appBudgetSeconds/60),
   remainingMinutes:round1(remainingSeconds/60),
   percentUsed,
   videoCount:usage.videoCount,
   remainingFiveVideoEntrants:Math.floor(remainingSeconds/450),
   remainingNinetySecVideos:Math.floor(remainingSeconds/90),
   pendingUploads,
   readyVideos,
   unreclaimedRawSources:v2UnreclaimedRaw,
   estimatedDeliveryMinutes,
   includedDeliveryMinutes:STARTER_INCLUDED_DELIVERY_MINUTES,
   deliveryEstimateBasis:'scores_and_uploads_1_5m',
   openToAllMembers:env.STAGING_STREAM_OPEN_TO_ALL_MEMBERS==='true'
  };
 }else{
  stream={
   officialAvailable:false,
   configured:streamConfigured,
   status:'unavailable',
   occupiedMinutes:null,
   pendingReservedMinutes:round1(pendingReservedSeconds/60),
   effectiveOccupiedMinutes:null,
   paidMinutes:null,
   appBudgetMinutes:Math.round(appBudgetSeconds/60),
   remainingMinutes:null,
   percentUsed:null,
   videoCount:null,
   remainingFiveVideoEntrants:null,
   remainingNinetySecVideos:null,
   pendingUploads,
   readyVideos,
   unreclaimedRawSources:v2UnreclaimedRaw,
   estimatedDeliveryMinutes,
   includedDeliveryMinutes:STARTER_INCLUDED_DELIVERY_MINUTES,
   deliveryEstimateBasis:'scores_and_uploads_1_5m',
   openToAllMembers:env.STAGING_STREAM_OPEN_TO_ALL_MEMBERS==='true'
  };
 }

 // 3. Live Resend daily/monthly sent count from existing D1 tables
 let memberOtpToday=0,memberOtpMonth=0,staffOtpToday=0,staffOtpMonth=0,otpFailedToday=0;
 if(tables.has('e2e_email_challenges')){
  memberOtpToday=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_email_challenges WHERE kind='member' AND created_at>=?",dayStart);
  memberOtpMonth=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_email_challenges WHERE kind='member' AND created_at>=?",monthStart);
  staffOtpToday=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_email_challenges WHERE kind IN ('organizer','reviewer') AND created_at>=?",dayStart);
  staffOtpMonth=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_email_challenges WHERE kind IN ('organizer','reviewer') AND created_at>=?",monthStart);
  otpFailedToday=await scalar(db,'SELECT COUNT(*) AS n FROM e2e_email_challenges WHERE created_at>=? AND used_at IS NOT NULL AND attempts=0 AND (used_at-created_at)<=15',dayStart);
 }
 let reviewNoticeToday=0,reviewNoticeMonth=0,reviewFailedToday=0;
 if(tables.has('e2e_member_review_mail')){
  reviewNoticeToday+=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_member_review_mail WHERE status='accepted' AND next_attempt_at>=?",dayStart);
  reviewNoticeMonth+=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_member_review_mail WHERE status='accepted' AND next_attempt_at>=?",monthStart);
  reviewFailedToday+=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_member_review_mail WHERE status='failed' AND next_attempt_at>=?",dayStart);
 }
 if(tables.has('e2e_test_rejection_mail')){
  reviewNoticeToday+=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_test_rejection_mail WHERE status='accepted' AND next_attempt_at>=?",dayStart);
  reviewNoticeMonth+=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_test_rejection_mail WHERE status='accepted' AND next_attempt_at>=?",monthStart);
  reviewFailedToday+=await scalar(db,"SELECT COUNT(*) AS n FROM e2e_test_rejection_mail WHERE status='failed' AND next_attempt_at>=?",dayStart);
 }

 const todaySent=memberOtpToday+staffOtpToday+reviewNoticeToday;
 const monthSent=memberOtpMonth+staffOtpMonth+reviewNoticeMonth;
 const todayFailed=otpFailedToday+reviewFailedToday;
 const serverPlan=String(env.GHV_RESEND_PLAN||'').toLowerCase()==='pro'?'pro':'free';

 const resend={
  configured:env.STAGING_EMAIL_PROVIDER==='resend',
  serverPlan,
  todaySent,
  monthSent,
  todayFailed,
  freeDailyLimit:FREE_DAILY_MAIL_LIMIT,
  freeMonthlyLimit:FREE_MONTHLY_MAIL_LIMIT,
  proMonthlyLimit:PRO_MONTHLY_MAIL_LIMIT,
  nextUtcResetAt:nextResetAt,
  statusFree:classifyResendStatus({todaySent,monthSent,todayFailed,plan:'free'}),
  statusPro:classifyResendStatus({todaySent,monthSent,todayFailed,plan:'pro'}),
  breakdown:{
   today:{memberOtp:memberOtpToday,staffOtp:staffOtpToday,reviewNotices:reviewNoticeToday},
   month:{memberOtp:memberOtpMonth,staffOtp:staffOtpMonth,reviewNotices:reviewNoticeMonth}
  }
 };

 return {
  ok:true,
  checkedAt:new Date(now*1000).toISOString(),
  pulse:{totalApplications,todayApplications,pendingUploads,readyVideos},
  stream,
  resend
 };
}
