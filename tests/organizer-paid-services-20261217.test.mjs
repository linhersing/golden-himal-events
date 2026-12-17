import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {buildOrganizerPaidServicesReport,classifyStreamStatus,classifyResendStatus} from '../backend/organizer-paid-services.js';

function makeDb(t){
 const s=new DatabaseSync(':memory:');
 t.after(()=>s.close());
 for(const m of [
  '1000_e2e_staging_acceptance_ONLY.sql',
  '1007_test_application_approval_STAGING_ONLY.sql',
  '1009_test_video_supplements_STAGING_ONLY.sql',
  '1014_demo_five_2027_STAGING_ONLY.sql',
  '1020_member_review_mail_STAGING_ONLY.sql',
  '1021_test_rejection_mail_STAGING_ONLY.sql',
  '1029_stream_intents_TEST_ONLY.sql',
  '1030_stream_sources_v2_TEST_ONLY.sql'
 ]){
  s.exec(readFileSync(new URL('../backend/migrations/'+m,import.meta.url),'utf8'));
 }
 const db={
  prepare(sql){
   const exec=(...a)=>({
    async run(){return {meta:{changes:Number(s.prepare(sql).run(...a).changes)}}},
    async first(){return s.prepare(sql).get(...a)||null},
    async all(){return {results:s.prepare(sql).all(...a)}}
   });
   return {...exec(),bind(...a){return exec(...a)}};
  }
 };
 return {s,db};
}

test('classifyStreamStatus and classifyResendStatus follow exact organizer thresholds',()=>{
 assert.equal(classifyStreamStatus({officialAvailable:false,percentUsed:0,remainingSeconds:60000}),'unavailable');
 assert.equal(classifyStreamStatus({officialAvailable:true,percentUsed:69.9,remainingSeconds:18000}),'safe');
 assert.equal(classifyStreamStatus({officialAvailable:true,percentUsed:70,remainingSeconds:18000}),'warning');
 assert.equal(classifyStreamStatus({officialAvailable:true,percentUsed:84.9,remainingSeconds:9000}),'warning');
 assert.equal(classifyStreamStatus({officialAvailable:true,percentUsed:85,remainingSeconds:9000}),'critical');
 assert.equal(classifyStreamStatus({officialAvailable:true,percentUsed:50,remainingSeconds:89}),'critical');

 assert.equal(classifyResendStatus({todaySent:69,monthSent:500,todayFailed:0,plan:'free'}),'safe');
 assert.equal(classifyResendStatus({todaySent:70,monthSent:500,todayFailed:0,plan:'free'}),'warning');
 assert.equal(classifyResendStatus({todaySent:94,monthSent:500,todayFailed:0,plan:'free'}),'warning');
 assert.equal(classifyResendStatus({todaySent:95,monthSent:500,todayFailed:0,plan:'free'}),'critical');
 assert.equal(classifyResendStatus({todaySent:10,monthSent:500,todayFailed:1,plan:'free'}),'critical');
 assert.equal(classifyResendStatus({todaySent:150,monthSent:500,todayFailed:0,plan:'pro'}),'safe');
 assert.equal(classifyResendStatus({todaySent:150,monthSent:36000,todayFailed:0,plan:'pro'}),'warning');
 assert.equal(classifyResendStatus({todaySent:150,monthSent:43000,todayFailed:0,plan:'pro'}),'critical');
});

test('buildOrganizerPaidServicesReport enforces organizer-only access and never leaks secrets',async t=>{
 const {db}=makeDb(t);
 const secretEnv={
  STAGING_STREAM_ACCOUNT_ID:'abcdef1234567890abcdef1234567890',
  STAGING_STREAM_API_TOKEN:'SECRET_CF_STREAM_TOKEN_DO_NOT_LEAK',
  STAGING_RESEND_API_KEY:'re_SECRET_RESEND_KEY_DO_NOT_LEAK',
  STAGING_EMAIL_PROVIDER:'resend',
  GHV_STREAM_BUDGET_SECONDS:'54000'
 };
 for(const badActor of [null,{id:'m1',role:'member'},{id:'r1',role:'reviewer'}]){
  const denied=await buildOrganizerPaidServicesReport({db,env:secretEnv,actor:badActor,provider:null});
  assert.deepEqual(denied,{ok:false,error:'organizer_only'});
 }
 const ok=await buildOrganizerPaidServicesReport({
  db,env:secretEnv,actor:{id:'org-1',role:'organizer'},
  provider:{async storageUsage(){return {ok:true,paidSeconds:60000,occupiedSeconds:12000,videoCount:133}}},
  now:Date.UTC(2027,0,5,10,0,0)/1000
 });
 assert.equal(ok.ok,true);
 const serialized=JSON.stringify(ok);
 assert.equal(serialized.includes('abcdef1234567890abcdef1234567890'),false);
 assert.equal(serialized.includes('SECRET_CF_STREAM_TOKEN'),false);
 assert.equal(serialized.includes('re_SECRET_RESEND_KEY'),false);
});

test('buildOrganizerPaidServicesReport aggregates live Stream + D1 reservations + Resend UTC counts accurately',async t=>{
 const {s,db}=makeDb(t);
 const now=Date.UTC(2027,0,10,12,0,0)/1000; // Jan 10, 2027 12:00 UTC
 const yesterday=now-86400;
 // Accounts & applications
 s.prepare("INSERT INTO e2e_accounts(id,email_fingerprint,email_hint,role,verified_at,created_at) VALUES('acc1','fp1','a***','member',?,?)").run(now,now);
 s.prepare("INSERT INTO e2e_applications(id,account_id,round_code,category,province,location_basis,affiliation,stage_name,song_title,original_artist,song_language,song_key,demo_url,status,payment_status,created_at,updated_at) VALUES('app1','acc1','2027-01','university','bagmati','study','Test Univ','Singer One','Song A','Artist A','Nepali','C','https://youtu.be/aaaaaaaaaaa','submitted','unpaid',?,?)").run(now,now);
 s.prepare("INSERT INTO e2e_applications(id,account_id,round_code,category,province,location_basis,affiliation,stage_name,song_title,original_artist,song_language,song_key,demo_url,status,payment_status,created_at,updated_at) VALUES('app2','acc1','2027-04','university','bagmati','study','Test Univ','Singer Two','Song B','Artist B','Nepali','D','https://youtu.be/bbbbbbbbbbb','submitted','unpaid',?,?)").run(yesterday,yesterday);

 // Stream V2: 1 in-progress (390s reserved) + 1 ready clipped unreclaimed
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid) VALUES('v2p','acc1','2027-01',1,'rk1',?,?,0,1000,'mp4',390,'source_issued',?)").run(now,now+7200,'1'.repeat(32));
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid,clip_uid,source_seconds,clip_start,clip_end,final_seconds) VALUES('v2r','acc1','2027-01',2,'rk2',?,?,0,1000,'mp4',390,'ready',?,?,150,0,90,90)").run(now,now+7200,'2'.repeat(32),'3'.repeat(32));

 // Resend D1 mail rows: 70 member OTP today, 2 staff OTP today, 5 member OTP yesterday (same month), 1 review notice accepted today
 const insCh=s.prepare("INSERT INTO e2e_email_challenges(id,email_fingerprint,code_fingerprint,kind,expires_at,created_at) VALUES(?,?,?,?,?,?)");
 for(let i=0;i<70;i++)insCh.run('m-today-'+i,'ef'+i,'cf'+i,'member',now+600,now-60);
 for(let i=0;i<2;i++)insCh.run('s-today-'+i,'sf'+i,'scf'+i,'organizer',now+600,now-60);
 for(let i=0;i<5;i++)insCh.run('m-yest-'+i,'yf'+i,'ycf'+i,'member',yesterday+600,yesterday);
 s.prepare("INSERT INTO e2e_member_review_mail(application_id,kind,locale,queued_at,next_attempt_at,attempts,status,provider_id) VALUES('app1','approved','zh',?,?,1,'accepted','resend-id-1')").run(now-30,now-20);

 // Stream official storage: 45,000s (750 min) used out of 60,000s (1,000 min) + 390s (6.5 min) pending = 45,390s (75.7%) -> warning
 const report=await buildOrganizerPaidServicesReport({
  db,
  env:{STAGING_EMAIL_PROVIDER:'resend',GHV_STREAM_BUDGET_SECONDS:'54000'},
  actor:{id:'org-1',role:'organizer'},
  provider:{async storageUsage(){return {ok:true,paidSeconds:60000,occupiedSeconds:45000,videoCount:500}}},
  now
 });
 assert.equal(report.ok,true);
 assert.equal(report.pulse.totalApplications,2);
 assert.equal(report.pulse.todayApplications,1);
 assert.equal(report.pulse.pendingUploads,1);
 assert.equal(report.pulse.readyVideos,1);

 assert.equal(report.stream.officialAvailable,true);
 assert.equal(report.stream.occupiedMinutes,750);
 assert.equal(report.stream.pendingReservedMinutes,6.5);
 assert.equal(report.stream.effectiveOccupiedMinutes,756.5);
 assert.equal(report.stream.paidMinutes,1000);
 assert.equal(report.stream.percentUsed,75.7);
 assert.equal(report.stream.status,'warning');
 assert.equal(report.stream.remainingFiveVideoEntrants,Math.floor((60000-45390)/450));
 assert.equal(report.stream.remainingNinetySecVideos,Math.floor((60000-45390)/90));
 assert.equal(report.stream.unreclaimedRawSources,1);

 assert.equal(report.resend.todaySent,73); // 70 member + 2 staff + 1 approved notice
 assert.equal(report.resend.monthSent,78); // 73 + 5 yesterday
 assert.equal(report.resend.statusFree,'warning');
 assert.equal(report.resend.statusPro,'safe');
 assert.deepEqual(report.resend.breakdown.today,{memberOtp:70,staffOtp:2,reviewNotices:1});
});

test('buildOrganizerPaidServicesReport fails closed without reporting 0 when Cloudflare Stream API is unreachable',async t=>{
 const {db}=makeDb(t);
 const report=await buildOrganizerPaidServicesReport({
  db,
  env:{STAGING_EMAIL_PROVIDER:'resend'},
  actor:{id:'org-1',role:'organizer'},
  provider:{async storageUsage(){return {ok:false,reason:'provider_unavailable'}}},
  now:Date.UTC(2027,0,10,12,0,0)/1000
 });
 assert.equal(report.ok,true);
 assert.equal(report.stream.officialAvailable,false);
 assert.equal(report.stream.status,'unavailable');
 assert.equal(report.stream.occupiedMinutes,null);
 assert.equal(report.stream.paidMinutes,null);
 assert.equal(report.stream.percentUsed,null);
 assert.equal(report.stream.remainingFiveVideoEntrants,null);
});
