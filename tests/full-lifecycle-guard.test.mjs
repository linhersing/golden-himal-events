// Full-Lifecycle Regression Guard for Voice of Golden Himal 2027.
// Verifies the entire competition loop end-to-end so changing feature A can never silently break B or C:
// 1) Registration & 5-Demo submission + organizer dual-inbox dossier email
// 2) Organizer review gates: Approve, 48h Supplement (block -> submit -> approve), Reject (reason_code + note)
// 3) Trilingual (zh / en / ne) contestant email localization matching latest registration UI language
// 4) Judge 5-Demo scoring (highest Demo auto-selected; scores hidden from contestant)
// 5) Advancement roster lock + advancement email to OTP-verified mailbox + contestant homepage Round 1 badge
// 6) Exact approval error diagnosis (region_roster_closed vs video_supplement_pending_or_expired)
// 7) Static asset cache-version parity between member.html and backoffice.html
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {handleE2E} from '../backend/staging-e2e.js';
import {drainReviewMail,rememberVerifiedMailbox} from '../backend/member-mail.js';

const MIGRATIONS=[
 '1000_e2e_staging_acceptance_ONLY.sql',
 '1007_test_application_approval_STAGING_ONLY.sql',
 '1009_test_video_supplements_STAGING_ONLY.sql',
 '1010_nepal_locations_STAGING_ONLY.sql',
 '1011_frontline_2027_registration_STAGING_ONLY.sql',
 '1013_muse_audition_details_STAGING_ONLY.sql',
 '1014_demo_five_2027_STAGING_ONLY.sql',
 '1015_muse_contact_handle_STAGING_ONLY.sql',
 '1016_january_demo_test_rosters_ONLY.sql',
 '1018_admin_registration_audit_STAGING_ONLY.sql',
 '1019_frontline_age_registration_STAGING_ONLY.sql',
 '1020_member_review_mail_STAGING_ONLY.sql',
 '1021_test_rejection_mail_STAGING_ONLY.sql'
];
const HOST='https://test.example.invalid';

async function createFixture(t){
 const raw=new DatabaseSync(':memory:');
 t.after(()=>raw.close());
 for(const file of MIGRATIONS){
  raw.exec(await readFile(new URL('../backend/migrations/'+file,import.meta.url),'utf8'));
 }
 const DB={
  prepare(sql){
   let args=[];
   const isSelect=/^\s*select\b/i.test(sql);
   return {
    _isSelect:isSelect,
    bind(...values){args=values;return this;},
    first(){return raw.prepare(sql).get(...args)||null;},
    all(){return {results:raw.prepare(sql).all(...args)};},
    run(){return {meta:{changes:raw.prepare(sql).run(...args).changes}};}
   };
  },
  batch(statements){
   raw.exec('BEGIN');
   try{const results=statements.map(s=>s._isSelect?s.all():s.run());raw.exec('COMMIT');return results;}
   catch(err){raw.exec('ROLLBACK');throw err;}
  }
 };

 const sentEmails=[];
 const originalFetch=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
  if(String(url)==='https://api.resend.com/emails'){
   const body=JSON.parse(init.body);
   sentEmails.push({
    to:body.to?.[0]||'',
    from:body.from,
    reply_to:body.reply_to||'',
    subject:body.subject,
    text:body.text,
    html:body.html,
    idem:init.headers?.['Idempotency-Key']||''
   });
   return new Response(JSON.stringify({id:'re_guard_'+sentEmails.length}),{status:200,headers:{'Content-Type':'application/json'}});
  }
  return originalFetch(url,init);
 };
 t.after(()=>{globalThis.fetch=originalFetch;});

 const secret='ghv-full-lifecycle-guard-secret'.repeat(3);
 const sign=v=>createHmac('sha256',secret).update(v).digest('hex');
 const members=['singer_zh','singer_late','singer_ne','singer_en'];
 const organizers=['organizer1'];
 const reviewers=['judge1'];
 const toEmails=list=>list.map(id=>id+'@example.invalid').join(',');
 const env={
  DB,
  STAGING_IDENTITY_SECRET:secret,
  STAGING_E2E_ENABLED:'true',
  STAGING_ONLINE_JUDGING_MODE:'all_stages_test',
  STAGING_SUBMISSION_MODE:'links',
  STAGING_TEST_APPROVAL_ENABLED:'true',
  STAGING_FIVE_DEMO_REHEARSAL:'true',
  STAGING_FRONTLINE_2027_ENABLED:'true',
  STAGING_FRONTLINE_2027_AGE_ENABLED:'true',
  STAGING_MUSE_AUDITION_ENABLED:'true',
  STAGING_ADMIN_MANAGEMENT_ENABLED:'true',
  STAGING_STAFF_TURNSTILE_REQUIRED:'true',
  STAGING_APPLICATION_EMAIL_ENABLED:'true',
  STAGING_EMAIL_PROVIDER:'resend',
  STAGING_RESEND_API_KEY:'re_guard_key_0123456789abcdefghij',
  STAGING_RESEND_VERIFIED_DOMAIN:'voice.example.invalid',
  STAGING_FROM_EMAIL:'verify@voice.example.invalid',
  STAGING_APPLICATION_REPLY_TO:'goldenhimalpalace@gmail.com',
  STAGING_JANUARY_TEST_SEATS_A:'50',
  STAGING_JANUARY_TEST_SEATS_B:'50',
  STAGING_JANUARY_TEST_PANEL_SIZE:'1',
  GHV_REGISTRATION_WINDOW_MODE:'testing',
  STAGING_ALLOWED_EMAILS:toEmails(members),
  STAGING_ORGANIZER_EMAILS:toEmails(organizers),
  STAGING_REVIEWER_EMAILS:toEmails(reviewers)
 };

 const cookies={};
 for(const [role,ids] of [['member',members],['organizer',organizers],['reviewer',reviewers]]){
  for(const id of ids){
   const email=id+'@example.invalid';
   await DB.prepare('INSERT INTO e2e_accounts VALUES(?,?,?,?,?,?)').bind(id,sign('email:'+email),'TEST',role,1,1).run();
   const token=sign(id+':session');
   await DB.prepare('INSERT INTO e2e_sessions VALUES(?,?,?,?)').bind(sign((role==='member'?'session:':'staff-session:')+token),id,9999999999,1).run();
   cookies[id]=(role==='member'?'__Host-ghv-e2e=':'__Host-ghv-staff=')+token;
   if(role==='member'){
    const initialLocale=id==='singer_ne'?'ne':id==='singer_en'?'en':'en';
    await rememberVerifiedMailbox(env,id,email,initialLocale);
   }
  }
 }

 const pendingTasks=[];
 const ctx={waitUntil(promise){pendingTasks.push(Promise.resolve(promise));}};
 async function flushWaitUntil(){
  while(pendingTasks.length){
   const batch=pendingTasks.splice(0,pendingTasks.length);
   await Promise.all(batch);
  }
 }
 async function call(path,actorId,body){
  const req=new Request(HOST+'/api/e2e/'+path,{
   method:body!==undefined?'POST':'GET',
   headers:{
    ...(actorId?{Cookie:cookies[actorId]}:{}),
    ...(body!==undefined?{Origin:HOST,'Content-Type':'application/json'}:{})
   },
   body:body!==undefined?JSON.stringify(body):undefined
  });
  const res=await handleE2E(req,env,ctx);
  await flushWaitUntil();
  return {status:res.status,data:await res.json()};
 }

 function sampleEntry({stageName,region='A',locale='zh',contactEmail='form-only@example.invalid',demoCount=1}){
  const demos=Array.from({length:demoCount},(_,i)=>({
   song_title:`Guard Song ${i+1}`,
   original_artist:`Artist ${i+1}`,
   song_language:['Chinese','Nepali','English','Hindi','Tamang'][i%5],
   demo_url:`https://youtu.be/GuardDemo${stageName}_${i+1}`
  }));
  return {
   round_code:'2027-01',
   frontline_2027:true,
   competition_region:region,
   birth_date:'1998-05-10',
   province:'bagmati',
   location_basis:'residence',
   location_detail:'Chitwan',
   stage_name:stageName,
   full_name:`Legal ${stageName}`,
   contact_phone:'+977 9801112233',
   contact_email:contactEmail,
   contact_handle:'@'+stageName,
   city:'Bharatpur',
   street_address:'Main St 1',
   educational_background:'College',
   musical_training:'Vocal',
   short_description:'Testing full lifecycle.',
   song_title:demos[0].song_title,
   original_artist:demos[0].original_artist,
   song_language:demos[0].song_language,
   song_key:'C',
   demo_url:demos[0].demo_url,
   demo_entries:demos,
   locale,
   no_exclusive_contract:true,
   nonreligious_song_ack:true,
   video_confirmed:true
  };
 }

 return {env,sentEmails,call,sampleEntry};
}

test('Gate 1–6: Full competition lifecycle (submit -> dual organizer mail -> approve -> 5-Demo score -> advance mail & member badge -> closed-region diagnosis)',async t=>{
 const {env,sentEmails,call,sampleEntry}=await createFixture(t);

 // 1. Singer A logged in with 'en' initially, then switched UI to 'zh' when submitting 5 Demos.
 // Also intentionally sets a DIFFERENT form contact_email to verify advancement mail prioritizes verified login mailbox.
 const subA=await call('applications','singer_zh',sampleEntry({
  stageName:'StarZH',region:'A',locale:'zh',contactEmail:'other-contact@example.invalid',demoCount:5
 }));
 assert.equal(subA.status,201,JSON.stringify(subA.data));
 const appA=subA.data.application_id;

 // Verify dual organizer new-entry dossier emails sent to organizer1 + goldenhimalpalace@gmail.com
 const orgMails=sentEmails.filter(m=>m.subject.includes('新選手報名'));
 const orgRecipients=new Set(orgMails.map(m=>m.to));
 assert.ok(orgRecipients.has('organizer1@example.invalid'),'organizer1 must receive new entry dossier');
 assert.ok(orgRecipients.has('goldenhimalpalace@gmail.com'),'goldenhimalpalace@gmail.com must receive new entry dossier');
 assert.ok(orgMails[0].html.includes('StarZH')&&orgMails[0].html.includes('Guard Song 5'));

 // 2. Organizer approves Singer A -> drainReviewMail sends Traditional Chinese approved email with 4-step roadmap
 const apprA=await call('approve-test-application','organizer1',{application_id:appA});
 assert.equal(apprA.status,200,JSON.stringify(apprA.data));
 await drainReviewMail(env);
 const apprMail=sentEmails.find(m=>m.to==='singer_zh@example.invalid'&&m.subject.includes('報名資料已核准'));
 assert.ok(apprMail,'Singer A must receive Traditional Chinese approval email (synced from submit locale)');
 assert.ok(apprMail.html.includes('2027/02/12')&&apprMail.html.includes('T-shirt'));

 // 3. Judge scores all 5 Demos; highest score is Demo 3 (56+38=94)
 const demoScores=[[45,30],[50,32],[56,38],[48,31],[52,35]];
 for(let i=0;i<5;i++){
  const sc=await call('january-video-score','judge1',{
   application_id:appA,position:i+1,technique:demoScores[i][0],interpretation:demoScores[i][1],no_conflict:true
  });
  assert.equal(sc.status,201,JSON.stringify(sc.data));
 }

 // Verify contestant's own GET /applications does NOT leak numeric scores
 const appsBefore=await call('applications','singer_zh');
 assert.equal(appsBefore.status,200);
 const ownBefore=appsBefore.data.applications.find(a=>a.id===appA);
 assert.equal(ownBefore.demo_technique,undefined);
 assert.equal(ownBefore.advanced_round1,undefined);

 // 4. Organizer confirms Area A advancement roster & sends advancement email
 const adv=await call('january-test-roster','organizer1',{region:'A',selected_ids:[appA],send_email:true});
 assert.equal(adv.status,201,JSON.stringify(adv.data));
 assert.equal(adv.data.email_summary?.sent,1,'Advancement email must send to 1 contestant');
 assert.equal(adv.data.email_summary?.skipped,0,'Advancement email must skip 0 contestants');

 // Verify advancement email went to OTP-VERIFIED mailbox (singer_zh@example.invalid) in Traditional Chinese!
 const advMail=sentEmails.find(m=>m.to==='singer_zh@example.invalid'&&m.subject.includes('恭喜晉級'));
 assert.ok(advMail,'Advancement email must be delivered to verified login mailbox in zh');
 assert.ok(advMail.html.includes('2027 年 2 月 12 日')&&advMail.html.includes('T-shirt')&&advMail.html.includes('身分證明文件正本'));

 // 5. Verify contestant personal homepage API now reports advanced_round1 === true
 const appsAfter=await call('applications','singer_zh');
 const ownAfter=appsAfter.data.applications.find(a=>a.id===appA);
 assert.equal(ownAfter.advanced_round1,true,'Contestant homepage must show Round 1 advancement');
 assert.equal(ownAfter.advanced_region,'A');

 // 6A. In testing mode, a new contestant in Area A can STILL be approved, scored, and incrementally promoted
 // without deleting previously promoted test contestants (and only the newly added contestant receives advancement mail).
 const subLate=await call('applications','singer_late',sampleEntry({stageName:'LateA',region:'A',locale:'zh',demoCount:1}));
 assert.equal(subLate.status,201);
 const appLate=subLate.data.application_id;
 const apprLate=await call('approve-test-application','organizer1',{application_id:appLate});
 assert.equal(apprLate.status,200,'Testing mode must allow approving new contestants even when an earlier test roster exists');
 const scLate=await call('january-video-score','judge1',{application_id:appLate,position:1,technique:55,interpretation:37,no_conflict:true});
 assert.equal(scLate.status,201,'Testing mode must allow scoring new contestants even when an earlier test roster exists');
 const rosterMid=await call('january-test-roster','organizer1');
 const regAMid=rosterMid.data.regions.find(r=>r.region==='A');
 assert.equal(regAMid.testing_reopen_allowed,true);
 assert.ok(regAMid.unconfirmed_ranked.some(r=>r.application_id===appLate),'Newly scored contestant must appear in unconfirmed_ranked');
 const emailsBeforeAdd=sentEmails.length;
 const advLate=await call('january-test-roster','organizer1',{region:'A',selected_ids:[appLate],send_email:true});
 assert.equal(advLate.status,201,JSON.stringify(advLate.data));
 assert.equal(advLate.data.email_summary?.sent,1,'Incremental testing promotion must email only the newly added contestant');
 const newAdvMails=sentEmails.slice(emailsBeforeAdd);
 assert.equal(newAdvMails.length,1);
 assert.equal(newAdvMails[0].to,'singer_late@example.invalid');
 const lateApps=await call('applications','singer_late');
 assert.equal(lateApps.data.applications.find(a=>a.id===appLate)?.advanced_round1,true);

 // 6B. In official mode, a closed region MUST strictly block late approvals with exact 'region_roster_closed' and disallow reopen
 const subOfficialLate=await call('applications','singer_en',sampleEntry({stageName:'OfficialLateA',region:'A',locale:'en',demoCount:1}));
 assert.equal(subOfficialLate.status,201);
 env.GHV_REGISTRATION_WINDOW_MODE='official';
 const apprOfficialLate=await call('approve-test-application','organizer1',{application_id:subOfficialLate.data.application_id});
 assert.equal(apprOfficialLate.status,409);
 assert.equal(apprOfficialLate.data.error,'region_roster_closed','Official closed region must report exact region_roster_closed code');
 const reopenOfficial=await call('january-test-roster','organizer1',{region:'A',action:'reopen'});
 assert.equal(reopenOfficial.status,409,'Official mode must reject roster reopen');

 // 6C. Switching back to testing mode allows explicit reopen of the test roster
 env.GHV_REGISTRATION_WINDOW_MODE='testing';
 const reopenTest=await call('january-test-roster','organizer1',{region:'A',action:'reopen'});
 assert.equal(reopenTest.status,200);
 assert.equal(reopenTest.data.reopened,true);
});

test('Gate 3B & 3C: 48-hour supplement (Nepali) and rejection with reason (English) work cleanly without regressions',async t=>{
 const {env,sentEmails,call,sampleEntry}=await createFixture(t);

 // Nepali contestant -> 48h supplement -> blocked approval -> submit corrected link -> approved
 const subNe=await call('applications','singer_ne',sampleEntry({stageName:'HimalNE',region:'B',locale:'ne',demoCount:1}));
 assert.equal(subNe.status,201);
 const appNe=subNe.data.application_id;

 const reqSup=await call('request-video-supplement','organizer1',{application_id:appNe});
 assert.equal(reqSup.status,200,JSON.stringify(reqSup.data));
 await drainReviewMail(env);
 const supMail=sentEmails.find(m=>m.to==='singer_ne@example.invalid'&&m.subject.includes('४८ घण्टाभित्र'));
 assert.ok(supMail,'Nepali contestant must receive 48-hour supplement email in Nepali');

 // Cannot approve while 48h supplement is pending -> exact error code
 const blockedAppr=await call('approve-test-application','organizer1',{application_id:appNe});
 assert.equal(blockedAppr.status,409);
 assert.equal(blockedAppr.data.error,'video_supplement_pending_or_expired');

 // Contestant submits corrected video -> organizer can now approve -> Nepali approved email
 const submitSup=await call('submit-video-supplement','singer_ne',{application_id:appNe,demo_url:'https://youtu.be/CorrectedNe1'});
 assert.equal(submitSup.status,200,JSON.stringify(submitSup.data));
 const okAppr=await call('approve-test-application','organizer1',{application_id:appNe});
 assert.equal(okAppr.status,200,JSON.stringify(okAppr.data));
 await drainReviewMail(env);
 const neApprMail=sentEmails.find(m=>m.to==='singer_ne@example.invalid'&&m.subject.includes('आवेदन स्वीकृत भयो'));
 assert.ok(neApprMail,'Nepali contestant must receive approval email in Nepali after supplement');

 // English contestant -> rejected with structured reason_code + note -> English rejection email
 const subEn=await call('applications','singer_en',sampleEntry({stageName:'VoiceEN',region:'B',locale:'en',demoCount:1}));
 assert.equal(subEn.status,201);
 const appEn=subEn.data.application_id;
 const orgList=await call('organizer-queue?view=workbench','organizer1');
 const enRow=orgList.data.applications.find(a=>a.id===appEn);
 assert.ok(enRow,'Organizer queue must contain newly submitted entry');

 const rej=await call('reject-test-application','organizer1',{
  application_id:appEn,expected_updated_at:enRow.review_updated_at,reason_code:'audio_quality',reason_note:'Please record in a quieter room.'
 });
 assert.equal(rej.status,200,JSON.stringify(rej.data));
 await drainReviewMail(env);
 const rejMail=sentEmails.find(m=>m.to==='singer_en@example.invalid'&&m.subject.includes('Application not approved'));
 assert.ok(rejMail,'English contestant must receive English rejection email');
 assert.ok(rejMail.html.includes('Audio or video quality is too unclear to judge')&&rejMail.html.includes('Please record in a quieter room.'));
});

test('Gate 7: member.html and backoffice.html keep identical simple.js and simple.css cache versions',async()=>{
 const [memberHtml,backHtml]=await Promise.all([
  readFile(new URL('../public/member.html',import.meta.url),'utf8'),
  readFile(new URL('../public/backoffice.html',import.meta.url),'utf8')
 ]);
 const mJs=memberHtml.match(/simple\.js\?v=([a-z0-9]+)/i)?.[1];
 const bJs=backHtml.match(/simple\.js\?v=([a-z0-9]+)/i)?.[1];
 const mCss=memberHtml.match(/simple\.css\?v=([a-z0-9]+)/i)?.[1];
 const bCss=backHtml.match(/simple\.css\?v=([a-z0-9]+)/i)?.[1];
 assert.ok(mJs&&bJs,'Both HTML pages must include versioned simple.js');
 assert.equal(mJs,bJs,'member.html and backoffice.html simple.js?v= must match');
 assert.ok(mCss&&bCss,'Both HTML pages must include versioned simple.css');
 assert.equal(mCss,bCss,'member.html and backoffice.html simple.css?v= must match');
});

test('Gate 8–11: Eligibility bounds (18+, <=5 Demos, no duplicate), edit-before/lock-after approval, reviewer PII isolation, and self-withdrawal',async t=>{
 const {call,sampleEntry}=await createFixture(t);

 // Gate 8A: Under-18 contestant must be rejected
 const under18=await call('applications','singer_en',{...sampleEntry({stageName:'TooYoung',region:'A',locale:'en',demoCount:1}),birth_date:'2015-01-01'});
 assert.equal(under18.status,422);
 assert.equal(under18.data.error,'age_below_18');

 // Gate 8B: More than 5 Demos must be rejected
 const tooMany=await call('applications','singer_en',sampleEntry({stageName:'SixDemos',region:'A',locale:'en',demoCount:6}));
 assert.equal(tooMany.status,422);
 assert.equal(tooMany.data.error,'invalid_demo_count');

 // Gate 9A: Valid submission -> editable BEFORE approval -> duplicate in same round blocked
 const sub=await call('applications','singer_en',sampleEntry({stageName:'EditMe',region:'A',locale:'en',demoCount:1}));
 assert.equal(sub.status,201,JSON.stringify(sub.data));
 const appId=sub.data.application_id;

 const dup=await call('applications','singer_en',sampleEntry({stageName:'EditMeDup',region:'A',locale:'en',demoCount:1}));
 assert.equal(dup.status,409);

 const editBefore=await call('update-application','singer_en',{
  application_id:appId,locale:'zh',stage_name:'EditMeUpdated',
  song_title:'Updated Song',original_artist:'Updated Artist',song_language:'Chinese',
  demo_url:'https://youtu.be/UpdatedDemo1'
 });
 assert.equal(editBefore.status,200,JSON.stringify(editBefore.data));
 assert.equal(editBefore.data.stage_name,'EditMeUpdated');

 // Gate 9B: After organizer approval, contestant can NO LONGER edit
 const appr=await call('approve-test-application','organizer1',{application_id:appId});
 assert.equal(appr.status,200);
 const editAfter=await call('update-application','singer_en',{
  application_id:appId,stage_name:'SneakySwap',
  song_title:'Sneaky Song',original_artist:'Sneaky Artist',song_language:'Chinese',
  demo_url:'https://youtu.be/SneakyDemo1'
 });
 assert.equal(editAfter.status,409);
 assert.equal(editAfter.data.error,'update_locked');

 // Gate 10: Reviewer queue & online sheet export MUST NEVER leak private PII; Organizer export DOES include it
 const revQueue=await call('reviewer-queue?view=workbench','judge1');
 assert.equal(revQueue.status,200);
 const revJson=JSON.stringify(revQueue.data);
 assert.ok(!revJson.includes('+977 9801112233'),'reviewer-queue must never leak phone');
 assert.ok(!revJson.includes('form-only@example.invalid'),'reviewer-queue must never leak contact email');
 assert.ok(!revJson.includes('Main St 1'),'reviewer-queue must never leak street address');

 const revSheet=await call('reviewer-export?format=json&lang=zh','judge1',{});
 assert.equal(revSheet.status,200,JSON.stringify(revSheet.data));
 const revSheetJson=JSON.stringify(revSheet.data);
 assert.ok(revSheetJson.includes('EditMeUpdated'),'reviewer sheet must include approved stage name');
 assert.ok(!revSheetJson.includes('+977 9801112233'),'reviewer sheet must never leak phone');
 assert.ok(!revSheetJson.includes('form-only@example.invalid'),'reviewer sheet must never leak contact email');

 const orgSheet=await call('organizer-export?format=json&lang=zh','organizer1',{});
 assert.equal(orgSheet.status,200,JSON.stringify(orgSheet.data));
 assert.ok(JSON.stringify(orgSheet.data).includes('+977 9801112233'),'organizer sheet must include full contact details');

 // Gate 11: Contestant voluntary withdrawal locks entry from approval
 const subW=await call('applications','singer_ne',sampleEntry({stageName:'WithdrawMe',region:'B',locale:'ne',demoCount:1}));
 assert.equal(subW.status,201);
 const wd=await call('withdraw-entry','singer_ne',{application_id:subW.data.application_id});
 assert.equal(wd.status,200,JSON.stringify(wd.data));
 const apprW=await call('approve-test-application','organizer1',{application_id:subW.data.application_id});
 assert.equal(apprW.status,409);
 assert.equal(apprW.data.error,'test_approval_not_allowed');
});

test('Gate 12: Core frontend scripts pass syntax verification with zero errors',async()=>{
 const {execFileSync}=await import('node:child_process');
 const files=[
  'public/simple.js',
  'public/organizer-sheet-viewer.js',
  'public/page-locale.js',
  'public/staff-locale.js',
  'public/stream-upload-TEST.js',
  'public/stream-member-TEST.js'
 ];
 for(const file of files){
  execFileSync(process.execPath,['--check',file],{stdio:'pipe'});
 }
});

test('Gate 13: Backoffice friendlyError maps approval and roster error codes to Chinese messages',async()=>{
 const simpleJs=await readFile(new URL('../public/simple.js',import.meta.url),'utf8');
 const staffErrorsIdx=simpleJs.indexOf('online_judging_frontline_managed:');
 assert.ok(staffErrorsIdx>0,'Backoffice errors map must exist');
 const staffErrorsSlice=simpleJs.slice(staffErrorsIdx,staffErrorsIdx+1800);
 for(const code of ['region_roster_closed','video_supplement_pending_or_expired','demo_video_missing','january_roster_already_recorded']){
  assert.ok(staffErrorsSlice.includes(code+':'),`Backoffice friendlyError must map ${code}`);
 }
 const backHtml=await readFile(new URL('../public/backoffice.html',import.meta.url),'utf8');
 assert.equal((backHtml.match(/data-role-tab="/g)||[]).length,2,'Backoffice must keep exactly 2 data-role-tab buttons');
 assert.ok(backHtml.includes('data-advancement-tab="advancement"'),'Backoffice must include dedicated 3rd advancement tab');
 assert.ok(backHtml.includes('id="advancement-dashboard"'),'Backoffice must separate advancement roster into #advancement-dashboard');
});

test('Gate 14: Public announcements board enforces zero-PII privacy and real-time sync with Recycle Bin, Restore, and Surgical Purge',async t=>{
 const {call,sampleEntry}=await createFixture(t);

 // 1. Empty state before any promotion
 const before=await call('public-announcements',null);
 assert.equal(before.status,200);
 assert.deepEqual(before.data.regions,[]);

 // 2. Register, approve, score, and promote 2 contestants in Area A
 const sub1=await call('applications','singer_zh',sampleEntry({stageName:'StarHonor',region:'A',locale:'zh',contactEmail:'secret1@example.invalid',demoCount:1}));
 const sub2=await call('applications','singer_late',sampleEntry({stageName:'TrashTestSinger',region:'A',locale:'zh',contactEmail:'secret2@example.invalid',demoCount:1}));
 assert.equal(sub1.status,201);assert.equal(sub2.status,201);
 const id1=sub1.data.application_id,id2=sub2.data.application_id;
 assert.equal((await call('approve-test-application','organizer1',{application_id:id1})).status,200);
 assert.equal((await call('approve-test-application','organizer1',{application_id:id2})).status,200);
 assert.equal((await call('january-video-score','judge1',{application_id:id1,position:1,technique:55,interpretation:36,no_conflict:true})).status,201);
 assert.equal((await call('january-video-score','judge1',{application_id:id2,position:1,technique:52,interpretation:34,no_conflict:true})).status,201);
 assert.equal((await call('january-test-roster','organizer1',{region:'A',selected_ids:[id1,id2],send_email:false})).status,201);

 // 3. Public announcements immediately lists BOTH with ONLY short code + stage_name and ZERO PII / ZERO scores
 const pub1=await call('public-announcements',null);
 assert.equal(pub1.status,200);
 assert.equal(pub1.data.regions.length,1);
 const pubA=pub1.data.regions[0];
 assert.equal(pubA.region,'A');
 assert.equal(pubA.entrants.length,2);
 const pubRaw=JSON.stringify(pub1.data);
 assert.ok(pubRaw.includes('StarHonor')&&pubRaw.includes('TrashTestSinger'));
 for(const forbidden of ['Legal Name','+977','secret1@example.invalid','secret2@example.invalid','Main St 1',id1,id2,'average','points']){
  assert.ok(!pubRaw.includes(forbidden),`Public announcements must NEVER leak sensitive data: ${forbidden}`);
 }
 // Scores are excluded by the field allowlist. A short entry code can contain the same digits as a score.
 for(const item of pubA.entrants){
  assert.deepEqual(Object.keys(item).sort(),['code','stage_name']);
  assert.match(item.code,/^GHV-[0-9A-F]{8}$/);
 }

 // 4. Move contestant #2 to Recycle Bin -> IMMEDIATELY disappears from public announcements AND Tab 3
 const regList=await call('organizer-registrations?state=all','organizer1');
 const rec2=regList.data.registrations.find(r=>r.id===id2);
 assert.ok(rec2);
 const del2=await call('organizer-registration-action','organizer1',{id:id2,action:'delete',version:rec2.version,updated_at:rec2.updated_at,force:true});
 assert.equal(del2.status,200,JSON.stringify(del2.data));

 const pubAfterTrash=await call('public-announcements',null);
 assert.equal(pubAfterTrash.data.regions.length,1);
 assert.equal(pubAfterTrash.data.regions[0].entrants.length,1);
 assert.equal(pubAfterTrash.data.regions[0].entrants[0].stage_name,'StarHonor');

 const tab3AfterTrash=await call('january-test-roster','organizer1');
 const tab3A=tab3AfterTrash.data.regions.find(r=>r.region==='A');
 assert.equal(tab3A.selected.length,1,'Tab 3 in testing mode must also hide recycled contestant');
 assert.equal(tab3A.selected[0].application_id,id1);

 // 5. Restore contestant #2 from Recycle Bin -> cleanly reappears
 const regList2=await call('organizer-registrations?state=deleted','organizer1');
 const delRec2=regList2.data.registrations.find(r=>r.id===id2);
 const rest2=await call('organizer-registration-action','organizer1',{id:id2,action:'restore',version:delRec2.version,updated_at:delRec2.updated_at,force:true});
 assert.equal(rest2.status,200,JSON.stringify(rest2.data));
 const pubAfterRestore=await call('public-announcements',null);
 assert.equal(pubAfterRestore.data.regions[0].entrants.length,2,'Restored contestant must reappear on announcements board');

 // 6. Move contestant #2 back to Recycle Bin and PERMANENTLY PURGE -> ONLY #2 is removed; #1 remains intact!
 const regList3=await call('organizer-registrations?state=all','organizer1');
 const rec2Again=regList3.data.registrations.find(r=>r.id===id2);
 assert.equal((await call('organizer-registration-action','organizer1',{id:id2,action:'delete',version:rec2Again.version,updated_at:rec2Again.updated_at,force:true})).status,200);
 const purge2=await call('organizer-registration-purge','organizer1',{ids:[id2]});
 assert.equal(purge2.status,200,JSON.stringify(purge2.data));
 const pubAfterPurge=await call('public-announcements',null);
 assert.equal(pubAfterPurge.data.regions.length,1,'Surgical purge of one contestant must NOT wipe other promoted contestants');
 assert.equal(pubAfterPurge.data.regions[0].entrants.length,1);
 assert.equal(pubAfterPurge.data.regions[0].entrants[0].stage_name,'StarHonor');

 // 7. Move remaining contestant #1 to Recycle Bin -> public announcements reverts to empty regions: []
 const regList4=await call('organizer-registrations?state=all','organizer1');
 const rec1=regList4.data.registrations.find(r=>r.id===id1);
 assert.equal((await call('organizer-registration-action','organizer1',{id:id1,action:'delete',version:rec1.version,updated_at:rec1.updated_at,force:true})).status,200);
 const pubEmpty=await call('public-announcements',null);
 assert.deepEqual(pubEmpty.data.regions,[],'When all promoted contestants are recycled, public announcements must revert to empty state');
});

test('Gate 15: All optional form fields are truly optional in ZH, EN, and NE (labels, frontend required flags, and blank-optional backend submission)',async t=>{
 const vm=await import('node:vm');
 const [localeCode,simpleJs,memberHtml]=await Promise.all([
  readFile(new URL('../public/page-locale.js',import.meta.url),'utf8'),
  readFile(new URL('../public/simple.js',import.meta.url),'utf8'),
  readFile(new URL('../public/member.html',import.meta.url),'utf8')
 ]);
 // 1. Verify all optional field labels across ZH, EN, NE have NO '*' and explicitly mark Optional / 選填 / ऐच्छिक
 const sandbox={
  window:{location:{search:'',pathname:'/member.html'},addEventListener(){},dispatchEvent(){}},
  document:{documentElement:{lang:'en'},body:{dataset:{page:'member'}},querySelectorAll(){return []},querySelector(){return null},getElementById(){return null}},
  localStorage:{getItem(){return null},setItem(){}},
  navigator:{language:'en'},CustomEvent:function(){},URLSearchParams
 };
 sandbox.globalThis=sandbox;
 vm.runInNewContext(localeCode.replace(/window\.GHVLocale\s*=/,'globalThis.__texts=texts;window.GHVLocale='),sandbox);
 const T=sandbox.__texts;
 const optionalKeys=['museContact','museEducation','mergedEducation','museDescription','museTraining','locationDetail','museCity','museStreet','songKey'];
 for(const key of optionalKeys){
  for(const [lang,marker] of [['zh','選填'],['en','optional'],['ne','ऐच्छिक']]){
   const label=String(T[lang]?.[key]||'');
   assert.ok(label.length>0,`Missing ${lang}.${key}`);
   assert.ok(!/[*＊]/.test(label),`Optional label ${lang}.${key} must NOT contain asterisk: ${label}`);
   assert.ok(label.toLowerCase().includes(marker),`Optional label ${lang}.${key} must indicate optional (${marker}): ${label}`);
  }
 }
 // 2. Verify neither member.html nor simple.js marks any optional field as required
 assert.ok(!simpleJs.includes('field.required=nationwide'),'simple.js must NOT force location_detail required');
 for(const name of ['contact_handle','educational_background','short_description','musical_training','location_detail','city','street_address','song_key']){
  const rx=new RegExp(`name="${name}"[^>]*\\brequired\\b`);
  assert.ok(!rx.test(memberHtml),`member.html must NOT put required attribute on optional field ${name}`);
 }
 // 3. Real end-to-end backend submission with ALL 8 optional fields left completely blank across EN, ZH, NE (including Bagmati omitted location_detail)
 const {call,sampleEntry}=await createFixture(t);
 for(const [singer,locale,province,omitLoc] of [
  ['singer_en','en','bagmati',true],
  ['singer_zh','zh','lumbini',false],
  ['singer_ne','ne','gandaki',true]
 ]){
  const entry=sampleEntry({stageName:'OptBlank_'+locale,region:'A',locale,demoCount:1});
  entry.province=province;
  entry.contact_handle='';
  entry.educational_background='';
  entry.short_description='';
  entry.musical_training='';
  entry.city='';
  entry.street_address='';
  entry.song_key='';
  if(omitLoc)delete entry.location_detail;else entry.location_detail='';
  const res=await call('applications',singer,entry);
  assert.equal(res.status,201,`Blank optional fields must succeed for locale=${locale} province=${province}: ${JSON.stringify(res.data)}`);
 }
});

test('Gate 16: Instant approval/supplement emails (normal + post-48h-supplement), LINE in ZH/EN/NE contact labels, and concise 3-language supplement rules',async t=>{
 const vm=await import('node:vm');
 const localeCode=await readFile(new URL('../public/page-locale.js',import.meta.url),'utf8');
 const sandbox={
  window:{location:{search:'',pathname:'/member.html'},addEventListener(){},dispatchEvent(){}},
  document:{documentElement:{lang:'zh'},body:{dataset:{page:'member'}},querySelectorAll(){return []},querySelector(){return null},getElementById(){return null}},
  localStorage:{getItem(){return null},setItem(){}},
  navigator:{language:'zh'},CustomEvent:function(){},URLSearchParams
 };
 sandbox.globalThis=sandbox;
 vm.runInNewContext(localeCode.replace(/window\.GHVLocale\s*=/,'globalThis.__texts=texts;window.GHVLocale='),sandbox);
 const T=sandbox.__texts;
 for(const lang of ['zh','en','ne']){
  assert.ok(String(T[lang]?.museContact||'').includes('LINE'),`${lang}.museContact must include LINE`);
  assert.ok(String(T[lang]?.supplementEditScope||'').length>10&&String(T[lang]?.supplementEditScope||'').length<=130,`${lang}.supplementEditScope must be concise`);
  assert.ok(String(T[lang]?.supplementReplaceHelp||'').length>10&&String(T[lang]?.supplementReplaceHelp||'').length<=150,`${lang}.supplementReplaceHelp must be concise`);
  assert.ok(String(T[lang]?.supplementShortLinkHint||'').length>10&&String(T[lang]?.supplementShortLinkHint||'').length<=120,`${lang}.supplementShortLinkHint must be concise`);
 }
 assert.ok(!String(T.zh.supplementReplaceHelp).includes('舊制'),`zh.supplementReplaceHelp should not use internal jargon`);

 // Verify BOTH post-48h-supplement approval AND normal approval send email immediately via ctx.waitUntil (without waiting for 5-min cron)
 const {sentEmails,call,sampleEntry}=await createFixture(t);
 // (A) 48h supplement flow -> immediate supplement email -> submit supplement -> approve -> immediate approval email
 const sub48=await call('applications','singer_zh',sampleEntry({stageName:'InstantSup48',region:'A',locale:'zh',demoCount:1}));
 assert.equal(sub48.status,201);
 const id48=sub48.data.application_id;
 const req48=await call('request-video-supplement','organizer1',{application_id:id48});
 assert.equal(req48.status,200);
 assert.ok(sentEmails.some(m=>m.to==='singer_zh@example.invalid'&&m.subject.includes('48 小時')),'48h supplement email must send immediately via waitUntil');
 const fix48=await call('submit-video-supplement','singer_zh',{application_id:id48,demo_url:'https://youtu.be/dQw4w9WgXcQ',song_key:'G major'});
 assert.equal(fix48.status,200);
 const app48=await call('approve-test-application','organizer1',{application_id:id48});
 assert.equal(app48.status,200);
 assert.ok(sentEmails.some(m=>m.to==='singer_zh@example.invalid'&&m.subject.includes('報名資料已核准')),'Post-48h-supplement approval email must send immediately via waitUntil');

 // (B) Normal approval flow (no 48h supplement) -> immediate approval email
 const subNorm=await call('applications','singer_en',sampleEntry({stageName:'InstantNormal',region:'B',locale:'en',demoCount:1}));
 assert.equal(subNorm.status,201);
 const appNorm=await call('approve-test-application','organizer1',{application_id:subNorm.data.application_id});
 assert.equal(appNorm.status,200);
 assert.ok(sentEmails.some(m=>m.to==='singer_en@example.invalid'&&m.subject.includes('Application approved')),'Normal approval email must send immediately via waitUntil');
});

test('Gate 17: Jan 1 official mode is active with single-DB opt-in, wired backoffice, and zero TEST copy in official overrides',async()=>{
 const vm=await import('node:vm');
 const cfg=JSON.parse(await readFile(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(cfg.vars.GHV_REGISTRATION_WINDOW_MODE,'official','Official mode must be active for Jan 1, 2027 launch');
 assert.equal(cfg.vars.GHV_OFFICIAL_SINGLE_DB,'true','GHV_OFFICIAL_SINGLE_DB must be enabled for clean Jan 1 switch');

 const backHtml=await readFile(new URL('../public/backoffice.html',import.meta.url),'utf8');
 assert.match(backHtml,/registration-window-ui\.js/,'backoffice.html must load registration-window-ui.js');

 const pageLocale=await readFile(new URL('../public/page-locale.js',import.meta.url),'utf8');
 assert.match(pageLocale,/setOfficial\(/,'page-locale.js must expose setOfficial');

 const pwJs=await readFile(new URL('../public/password-member.js',import.meta.url),'utf8');
 assert.match(pwJs,/ghv:windowchange/,'password-member.js must listen to ghv:windowchange');

 const staffLocale=await readFile(new URL('../public/staff-locale.js',import.meta.url),'utf8');
 assert.match(staffLocale,/ghv:windowchange/,'staff-locale.js must listen to ghv:windowchange');

 const regUi=await readFile(new URL('../public/registration-window-ui.js',import.meta.url),'utf8');
 const regSandbox={
  window:{addEventListener(){},dispatchEvent(){}},
  document:{documentElement:{lang:'zh'},body:{dataset:{}},querySelectorAll(){return []},getElementById(){return null},addEventListener(){}},
  CustomEvent:function(){},queueMicrotask:()=>{},setInterval:()=>0,
  fetch:()=>Promise.reject(new Error('offline'))
 };
 regSandbox.globalThis=regSandbox;
 vm.runInNewContext(regUi.replace(/function applyOfficialBranding\(\)/,'globalThis.__oc=officialCopy;globalThis.__osm=officialStaffMap;function applyOfficialBranding()'),regSandbox);
 const testLeakRe=/測試|\bTEST\b|परीक्षण/i;
 for(const lang of ['zh','en','ne']){
  const map=regSandbox.__oc?.[lang];
  assert.ok(map&&Object.keys(map).length>=40,`officialCopy.${lang} must be populated`);
  for(const [k,v] of Object.entries(map)){
   assert.ok(!testLeakRe.test(String(v)),`officialCopy.${lang}.${k} contains forbidden test wording: ${v}`);
  }
 }
 for(const [k,v] of Object.entries(regSandbox.__osm||{})){
  assert.ok(!testLeakRe.test(String(v)),`officialStaffMap["${k}"] contains forbidden test wording: ${v}`);
 }

 const extractPw=()=>{
  const mDict=pwJs.match(/const officialDict=(\{[\s\S]*?\n\});/);
  const mShell=pwJs.match(/const officialShell=(\{[\s\S]*?\n\});/);
  assert.ok(mDict&&mShell,'password-member.js must define officialDict and officialShell');
  return vm.runInNewContext(`({d:${mDict[1]},s:${mShell[1]}})`);
 };
 const {d:od,s:os}=extractPw();
 for(const lang of ['zh','en','ne']){
  for(const [k,v] of Object.entries(od[lang])){
   if(typeof v==='string')assert.ok(!testLeakRe.test(v),`officialDict.${lang}.${k} contains forbidden test wording: ${v}`);
   else if(v&&typeof v==='object')for(const [ek,ev] of Object.entries(v))assert.ok(!testLeakRe.test(String(ev)),`officialDict.${lang}.${k}.${ek} contains forbidden test wording: ${ev}`);
  }
  for(const [k,v] of Object.entries(os[lang])){
   assert.ok(!testLeakRe.test(String(v)),`officialShell.${lang}.${k} contains forbidden test wording: ${v}`);
  }
 }
});

test('Gate 18: Public announcements live registration pulse reports zero-PII real-time totals, region counts, and demo counts synced with Recycle Bin, restore, reject, and purge',async t=>{
 const {call,sampleEntry}=await createFixture(t);

 // 1. Empty state returns strictly zeroed aggregate allowlist
 const s0=await call('public-announcements',null);
 assert.equal(s0.status,200);
 assert.deepEqual(Object.keys(s0.data.stats).sort(),['demos','quota_per_region','region_a','region_b','total','updated_at']);
 assert.equal(s0.data.stats.total,0);
 assert.equal(s0.data.stats.region_a,0);
 assert.equal(s0.data.stats.region_b,0);
 assert.equal(s0.data.stats.demos,0);
 assert.equal(s0.data.stats.quota_per_region,50);
 assert.deepEqual(s0.data.regions,[]);

 // 2. Contestant A submits 3 Demos (UNAPPROVED yet) -> pulse immediately increments even before review or advancing list!
 const subA=await call('applications','singer_zh',sampleEntry({stageName:'PulseSingerA',region:'A',locale:'zh',contactEmail:'pulse_a@example.invalid',demoCount:3}));
 assert.equal(subA.status,201);
 const idA=subA.data.application_id;
 const s1=await call('public-announcements',null);
 assert.equal(s1.data.stats.total,1);
 assert.equal(s1.data.stats.region_a,1);
 assert.equal(s1.data.stats.region_b,0);
 assert.equal(s1.data.stats.demos,3);
 assert.deepEqual(s1.data.regions,[]);
 const rawStats=JSON.stringify(s1.data.stats);
 for(const forbidden of ['PulseSingerA','pulse_a@example.invalid','+977','Legal Name',idA,'average','points']){
  assert.ok(!rawStats.includes(forbidden),`stats must NEVER leak ${forbidden}`);
 }

 // 3. Contestant B submits 1 Demo in Area B -> totals reflect 2 singers, A=1, B=1, demos=4
 const subB=await call('applications','singer_en',sampleEntry({stageName:'PulseSingerB',region:'B',locale:'en',contactEmail:'pulse_b@example.invalid',demoCount:1}));
 assert.equal(subB.status,201);
 const idB=subB.data.application_id;
 const s2=await call('public-announcements',null);
 assert.equal(s2.data.stats.total,2);
 assert.equal(s2.data.stats.region_a,1);
 assert.equal(s2.data.stats.region_b,1);
 assert.equal(s2.data.stats.demos,4);

 // 4. Move contestant A to Recycle Bin -> total=1, region_a=0, region_b=1, demos=1
 const list1=await call('organizer-registrations?state=all','organizer1');
 const recA=list1.data.registrations.find(r=>r.id===idA);
 assert.equal((await call('organizer-registration-action','organizer1',{id:idA,action:'delete',version:recA.version,updated_at:recA.updated_at,force:true})).status,200);
 const s3=await call('public-announcements',null);
 assert.equal(s3.data.stats.total,1);
 assert.equal(s3.data.stats.region_a,0);
 assert.equal(s3.data.stats.region_b,1);
 assert.equal(s3.data.stats.demos,1);

 // 5. Restore contestant A -> counts immediately bounce back
 const listDel=await call('organizer-registrations?state=deleted','organizer1');
 const delRecA=listDel.data.registrations.find(r=>r.id===idA);
 assert.equal((await call('organizer-registration-action','organizer1',{id:idA,action:'restore',version:delRecA.version,updated_at:delRecA.updated_at,force:true})).status,200);
 const s4=await call('public-announcements',null);
 assert.equal(s4.data.stats.total,2);
 assert.equal(s4.data.stats.region_a,1);
 assert.equal(s4.data.stats.demos,4);

 // 6. Reject contestant B -> immediately excluded from active pulse
 const qList=await call('organizer-queue?view=workbench','organizer1');
 const rowB=qList.data.applications.find(a=>a.id===idB);
 assert.equal((await call('reject-test-application','organizer1',{application_id:idB,expected_updated_at:rowB.review_updated_at,reason_code:'audio_quality',reason_note:'Audio unclear in test.'})).status,200);
 const s5=await call('public-announcements',null);
 assert.equal(s5.data.stats.total,1);
 assert.equal(s5.data.stats.region_a,1);
 assert.equal(s5.data.stats.region_b,0);
 assert.equal(s5.data.stats.demos,3);

 // 7. Permanently purge contestant A -> back to zero
 const listAll=await call('organizer-registrations?state=all','organizer1');
 const recA2=listAll.data.registrations.find(r=>r.id===idA);
 assert.equal((await call('organizer-registration-action','organizer1',{id:idA,action:'delete',version:recA2.version,updated_at:recA2.updated_at,force:true})).status,200);
 assert.equal((await call('organizer-registration-purge','organizer1',{ids:[idA]})).status,200);
 const s6=await call('public-announcements',null);
 assert.equal(s6.data.stats.total,0);
 assert.equal(s6.data.stats.region_a,0);
 assert.equal(s6.data.stats.region_b,0);
 assert.equal(s6.data.stats.demos,0);
});

test('Gate 19: Pre-launch Jan 1 hardening — brand isolation, FAQ wording, closed-phase returning member login, signup-config phases, and orphaned roster cleanup',async t=>{
 // 1. Brand isolation on homepage
 const homeHtml=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(!/MOSES PROJECT/i.test(homeHtml),'index.html must not contain MOSES PROJECT');
 assert.ok(homeHtml.includes('GOLDEN HIMAL PALACE · ARCHITECTURE'),'index.html should use pure venue architecture tag');

 // 2. No stale pre-opening wording in news.html or EN/NE awardFaq1A
 const newsHtml=await readFile(new URL('../public/news.html',import.meta.url),'utf8');
 assert.ok(!newsHtml.includes('報名開放前'),'news.html must not mention 報名開放前');
 const localeCode=await readFile(new URL('../public/page-locale.js',import.meta.url),'utf8');
 const vm=await import('node:vm');
 const sandbox={
  window:{location:{search:'',pathname:'/news.html'},addEventListener(){},dispatchEvent(){}},
  document:{documentElement:{lang:'zh'},body:{dataset:{page:'news'}},querySelectorAll(){return []},querySelector(){return null},getElementById(){return null}},
  localStorage:{getItem(){return null},setItem(){}},
  fetch:()=>Promise.resolve({ok:false}),
  navigator:{language:'zh'},CustomEvent:function(){},URLSearchParams
 };
 sandbox.globalThis=sandbox;
 vm.runInNewContext(localeCode.replace(/window\.GHVLocale\s*=/,'globalThis.__texts=texts;window.GHVLocale='),sandbox);
 assert.ok(!/before registration opens/i.test(String(sandbox.__texts.en.awardFaq1A||'')),'en.awardFaq1A must not say before registration opens');
 assert.ok(!String(sandbox.__texts.ne.awardFaq1A||'').includes('दर्ता खुल्नुअघि'),'ne.awardFaq1A must not say दर्ता खुल्नुअघि');

 // 3. Closed phase (Feb 5, 2027) & official_countdown (Dec 31, 2026) signup-config + returning member OTP
 const raw=new DatabaseSync(':memory:');
 t.after(()=>raw.close());
 for(const file of ['1000_e2e_staging_acceptance_ONLY.sql','1004_self_service_signup_STAGING_ONLY.sql','1007_test_application_approval_STAGING_ONLY.sql']){
  raw.exec(await readFile(new URL('../backend/migrations/'+file,import.meta.url),'utf8'));
 }
 const closedDb={
  prepare(sql){
   let args=[];
   return {
    bind(...v){args=v;return this;},
    first(){return raw.prepare(sql).get(...args)||null;},
    all(){return {results:raw.prepare(sql).all(...args)};},
    run(){return {meta:{changes:raw.prepare(sql).run(...args).changes}};}
   };
  }
 };
 const secret='ghv-gate19-secret-0123456789abcdef0123456789';
 const sign=v=>createHmac('sha256',secret).update(v).digest('hex');
 const existingEmail='existing-singer@example.invalid';
 const newEmail='stranger-new@example.invalid';
 await closedDb.prepare('INSERT INTO e2e_accounts VALUES(?,?,?,?,?,?)').bind('mem-existing',sign('email:'+existingEmail),'TEST','member',1,1).run();
 const origFetch=globalThis.fetch;
 const sent=[];
 globalThis.fetch=async(url,init)=>{
  if(String(url)==='https://challenges.cloudflare.com/turnstile/v0/siteverify'){
   return Response.json({success:true,hostname:new URL(HOST).hostname,action:'ghv_signup'});
  }
  if(String(url)==='https://api.resend.com/emails'){
   sent.push(JSON.parse(init.body));
   return Response.json({id:'re_gate19_'+sent.length});
  }
  return origFetch(url,init);
 };
 t.after(()=>{globalThis.fetch=origFetch;});
 const closedEnv={
  DB:closedDb,
  STAGING_IDENTITY_SECRET:secret,
  STAGING_E2E_ENABLED:'true',
  STAGING_PUBLIC_SIGNUP_ENABLED:'true',
  STAGING_TEST_APPROVAL_ENABLED:'true',
  STAGING_SUBMISSION_MODE:'links',
  STAGING_EMAIL_PROVIDER:'resend',
  STAGING_RESEND_API_KEY:'re_gate19_key_0123456789abcdefghij',
  STAGING_RESEND_VERIFIED_DOMAIN:'voice.example.invalid',
  STAGING_FROM_EMAIL:'verify@voice.example.invalid',
  STAGING_TURNSTILE_SITE_KEY:'0x4AAAAAA_gate19_sitekey_12345',
  STAGING_TURNSTILE_SECRET_KEY:'0x4AAAAAA_gate19_secret_123456',
  GHV_REGISTRATION_WINDOW_MODE:'official'
 };
 const origNow=Date.now;
 t.after(()=>{Date.now=origNow;});

 // 3a. During official_countdown (2026-12-31 15:00 UTC = 23:00 Taiwan), signup-config must stay 'invited'
 Date.now=()=>Date.parse('2026-12-31T15:00:00Z');
 const scPre=await (await handleE2E(new Request(HOST+'/api/e2e/signup-config'),closedEnv)).json();
 assert.equal(scPre.mode,'invited','signup-config must stay invited during official_countdown');

 // 3b. During closed phase (2027-02-05 UTC), signup-config returns 'public_test' for returning member Turnstile
 Date.now=()=>Date.parse('2027-02-05T10:00:00Z');
 const scClosed=await (await handleE2E(new Request(HOST+'/api/e2e/signup-config'),closedEnv)).json();
 assert.equal(scClosed.mode,'public_test','signup-config must enable Turnstile during closed phase');

 // 3c. Existing verified member can request login OTP in closed phase; brand-new email is blocked 403
 const reqOtp=email=>handleE2E(new Request(HOST+'/api/e2e/request-code',{
  method:'POST',
  headers:{Origin:HOST,'Content-Type':'application/json','CF-Connecting-IP':'203.0.113.9'},
  body:JSON.stringify({email,role:'member',turnstile_token:'tok-ok',locale:'en'})
 }),closedEnv);
 const resExisting=await reqOtp(existingEmail);
 assert.equal(resExisting.status,200,'existing verified member must be able to sign in during closed phase');
 const resNew=await reqOtp(newEmail);
 assert.equal(resNew.status,403,'unregistered email must stay blocked during closed phase');
 assert.equal((await resNew.json()).error,'registration_window_closed');

 // 4. Orphaned roster IDs are pruned when purging another recycled entry
 Date.now=origNow;
 const {env:fixtureEnv,call,sampleEntry}=await createFixture(t);
 const sub=await call('applications','singer_zh',sampleEntry({stageName:'OrphanTestSinger',region:'A',locale:'zh',demoCount:1}));
 assert.equal(sub.status,201);
 const appId=sub.data.application_id;
 const orphanId='00000000-0000-4000-8000-00000000dead';
 await fixtureEnv.DB.prepare('INSERT INTO e2e_january_demo_test_rosters(region,organizer_id,published_at,seat_limit,roster) VALUES(?,?,?,?,?)')
  .bind('A','organizer1',1798628000,50,JSON.stringify([{application_id:appId,stage_name:'OrphanTestSinger'},{application_id:orphanId,stage_name:'Ghost'}])).run();
 const regList=await call('organizer-registrations?state=all','organizer1');
 const rec=regList.data.registrations.find(r=>r.id===appId);
 assert.equal((await call('organizer-registration-action','organizer1',{id:appId,action:'delete',version:rec.version,updated_at:rec.updated_at,force:true})).status,200);
 assert.equal((await call('organizer-registration-purge','organizer1',{ids:[appId]})).status,200);
 const leftRosters=await fixtureEnv.DB.prepare('SELECT * FROM e2e_january_demo_test_rosters').all();
 assert.equal(leftRosters.results.length,0,'purge must remove both targeted and orphaned roster entries so official mode stays clean');
});

test('Gate 20: trilingual purity across dictionaries, Stream upload buttons, 48h supplement, and backoffice',async()=>{
 const vm=await import('node:vm');
 const CJK=/[\u4E00-\u9FFF]/;
 const CJK_PUNCT=/[：，。（）！？；「」『』、]/;
 const DEV=/[\u0900-\u097F]/;

 const checkValue=(ctx,lang,val)=>{
  if(typeof val==='string'){
   if(lang==='en'||lang==='ne'){
    assert.ok(!CJK.test(val),`${ctx} [${lang}] contains CJK: ${val}`);
    assert.ok(!CJK_PUNCT.test(val),`${ctx} [${lang}] contains CJK punctuation: ${val}`);
   }
   if(lang==='zh'||lang==='en'){
    assert.ok(!DEV.test(val),`${ctx} [${lang}] contains Devanagari: ${val}`);
   }
  }else if(val&&typeof val==='object'&&!Array.isArray(val)){
   for(const [k,v] of Object.entries(val))checkValue(`${ctx}.${k}`,lang,v);
  }
 };

 // 1a. page-locale.js dictionary purity
 const plSrc=await readFile('public/page-locale.js','utf8');
 const plSb={
  window:{location:{search:'',href:'https://goldenhimalpalace.com/',pathname:'/'},addEventListener(){},dispatchEvent(){}},
  document:{documentElement:{lang:'zh-Hant'},body:{dataset:{page:'home'}},querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){}},
  localStorage:{getItem:()=>null,setItem(){}},
  navigator:{language:'zh-TW'},
  URLSearchParams,URL,CustomEvent:function(){},
  fetch:()=>Promise.resolve({ok:false}),
  setTimeout,clearTimeout,console
 };
 vm.runInNewContext(plSrc.replace(/window\.GHVLocale\s*=\s*\{/,'window.__PL_TEXTS=texts;window.GHVLocale={'),plSb);
 for(const lang of ['zh','en','ne']){
  assert.ok(plSb.window.__PL_TEXTS?.[lang],`page-locale missing ${lang}`);
  checkValue('page-locale',lang,plSb.window.__PL_TEXTS[lang]);
 }

 // 1b. staff-locale.js dictionary purity + completeness against simple.js, bulk JS, and backoffice.html
 const slSrc=await readFile('public/staff-locale.js','utf8');
 const slSb={window:{GHVLocale:{lang:'en'},addEventListener(){}},document:{querySelectorAll:()=>[]}};
 vm.runInNewContext(slSrc.replace('window.GHVStaffLocale=t;','window.__SL_WORDS=words;window.GHVStaffLocale=t;'),slSb);
 const words=slSb.window.__SL_WORDS;
 assert.ok(words&&Object.keys(words).length>200,'staff-locale words should load');
 for(const [zh,pair] of Object.entries(words)){
  assert.ok(Array.isArray(pair)&&pair[0]&&pair[1],`staff-locale incomplete pair for ${zh}`);
  checkValue(`staff-locale[${zh}]`,'en',pair[0]);
  checkValue(`staff-locale[${zh}]`,'ne',pair[1]);
 }

 const simpleSrc=await readFile('public/simple.js','utf8');
 const bulkSrc=await readFile('public/staff-registration-bulk.js','utf8');
 const boHtml=await readFile('public/backoffice.html','utf8');
 const memberHtml=await readFile('public/member.html','utf8');

 const checkStaffKeys=(src,fnName,label)=>{
  const re=new RegExp(`\\b${fnName}\\s*\\(([^\\n;]{1,300})\\)`,'g');
  let m;
  while((m=re.exec(src))){
   const inner=m[1];
   const strRe=/(['"])((?:\\.|(?!\1).)+)\1/g;
   let sm;
   while((sm=strRe.exec(inner))){
    const s=sm[2];
    if(CJK.test(s)){
     assert.ok(Object.hasOwn(words,s),`missing staff-locale key from ${label}: ${JSON.stringify(s)}`);
    }
   }
  }
 };
 checkStaffKeys(simpleSrc,'sw','simple.js');
 checkStaffKeys(bulkSrc,'t','staff-registration-bulk.js');
 for(const m of boHtml.matchAll(/data-staff-(?:text|placeholder|aria)="([^"]+)"/g)){
  if(CJK.test(m[1]))assert.ok(Object.hasOwn(words,m[1]),`missing staff-locale key from backoffice.html: ${JSON.stringify(m[1])}`);
 }

 // 1c. stream-member-TEST.js dictionary purity + no origLabel caching + localized supportWa
 const smSrc=await readFile('public/stream-member-TEST.js','utf8');
 const smSb={};
 const smDicts=['COPY','V2_COPY','FAIL','MODES','REVIEW','MANAGE','FILE_HELP'];
 const smPrefix=smSrc.slice(smSrc.indexOf('const COPY='),smSrc.indexOf('const terminalChecks='));
 vm.runInNewContext(smPrefix+'\nthis.__DICTS={COPY,V2_COPY,FAIL,MODES,REVIEW,MANAGE,FILE_HELP};',smSb);
 for(const name of smDicts){
  const d=smSb.__DICTS[name];
  assert.ok(d,`stream-member-TEST missing ${name}`);
  for(const lang of ['zh','en','ne'])checkValue(`stream-member-TEST.${name}`,lang,d[lang]);
 }
 assert.ok(!smSrc.includes('dataset.origLabel'),'stream-member-TEST.js must never cache dataset.origLabel');
 assert.ok(smSrc.includes('supportWa.textContent='),'stream-member-TEST.js must dynamically localize supportWa.textContent');
 assert.ok(smSrc.includes('WhatsApp Support')&&smSrc.includes('WhatsApp सहयोग'),'stream-member-TEST.js supportWa must include EN and NE labels');

 // 1d. password-member.js dictionary purity
 const pwSrc=await readFile('public/password-member.js','utf8');
 const pwSb={};
 const pwSlice=pwSrc.slice(pwSrc.indexOf('const dict='),pwSrc.indexOf('const formValue='));
 vm.runInNewContext(pwSlice+'\nthis.__PW={dict,shell,officialDict,officialShell};',pwSb);
 for(const [name,d] of Object.entries(pwSb.__PW)){
  for(const lang of ['zh','en','ne']){
   assert.ok(d[lang],`password-member.${name} missing ${lang}`);
   checkValue(`password-member.${name}`,lang,d[lang]);
  }
 }
 assert.ok(pwSb.__PW.dict.en.copyCode&&pwSb.__PW.dict.ne.copyCode&&pwSb.__PW.dict.zh.copyCode,'password-member must define copyCode in all 3 languages');

 // 2. member.html Demo 2-5 Other options localized + memberDetailCopy LINE in all 3 languages
 for(const pos of [2,3,4,5]){
  const re=new RegExp(`<select name="demo_${pos}_language">[\\s\\S]*?<option value="Other" data-l="otherLang">`);
  assert.match(memberHtml,re,`member.html Demo ${pos} Other option must include data-l="otherLang"`);
 }
 const detailMatch=simpleSrc.match(/function memberDetailCopy\(\)\{[\s\S]*?\n\}/);
 assert.ok(detailMatch,'memberDetailCopy must exist');
 const lineHits=[...detailMatch[0].matchAll(/contact_handle:'[^']*LINE[^']*'/g)];
 assert.equal(lineHits.length,3,'memberDetailCopy contact_handle must include LINE in zh, en, and ne');

 // 3. drawMemberSupplement uses dataset.supplementForm (not unconditional dataset.editing)
 const suppMatch=simpleSrc.match(/function drawMemberSupplement\(box,a\)\{[\s\S]*?\n\}/);
 assert.ok(suppMatch,'drawMemberSupplement must exist');
 assert.ok(suppMatch[0].includes("form.dataset.supplementForm='true'"),'drawMemberSupplement must set dataset.supplementForm');
 assert.ok(!suppMatch[0].includes("form.dataset.editing='true'"),'drawMemberSupplement must not unconditionally set dataset.editing=true');
 assert.ok(simpleSrc.includes('./stream-member-TEST.js?v=20261231b')&&!simpleSrc.includes('./stream-member-TEST.js?v=20261231a'),'simple.js must use bumped stream-member-TEST.js?v=20261231b at all import sites');

 // 4. official-backoffice-decor.js supports en/ne and ghv:languagechange
 const decorSrc=await readFile('public/official-backoffice-decor.js','utf8');
 assert.ok(decorSrc.includes('Official Site')&&decorSrc.includes('आधिकारिक साइट')&&decorSrc.includes("ghv:languagechange"),'official-backoffice-decor.js must localize for en/ne and listen to ghv:languagechange');
});

test('Gate 21: organizer-only system monitor funnel, bottleneck alerts, zero-PII, and 4th tab wiring',async t=>{
 const vm=await import('node:vm');
 const {evaluateMonitorAlerts,evaluateSystemHealthChecks,buildOrganizerMonitorReport}=await import('../backend/organizer-monitor.js');
 const raw=new DatabaseSync(':memory:');
 t.after(()=>raw.close());
 for(const file of [...MIGRATIONS,'1022_site_traffic.sql','1030_stream_sources_v2_TEST_ONLY.sql']){
  raw.exec(await readFile(new URL('../backend/migrations/'+file,import.meta.url),'utf8'));
 }
 const DB={
  prepare(sql){
   let args=[];
   return {
    bind(...values){args=values;return this;},
    first(){return raw.prepare(sql).get(...args)||null;},
    all(){return {results:raw.prepare(sql).all(...args)};},
    run(){return {meta:{changes:raw.prepare(sql).run(...args).changes}};}
   };
  }
 };

 const now=Math.floor(Date.parse('2027-01-05T10:00:00Z')/1000);
 const origNow=Date.now;
 Date.now=()=>now*1000;
 t.after(()=>{Date.now=origNow;});

 const secret='ghv-gate21-monitor-secret-key-0123456789abcdef';
 const sign=v=>createHmac('sha256',secret).update(v).digest('hex');
 const env={
  DB,
  STAGING_IDENTITY_SECRET:secret,
  STAGING_E2E_ENABLED:'true',
  STAGING_ONLINE_JUDGING_MODE:'all_stages_test',
  STAGING_SUBMISSION_MODE:'links',
  STAGING_STAFF_TURNSTILE_REQUIRED:'true',
  STAGING_EMAIL_PROVIDER:'resend',
  STAGING_RESEND_API_KEY:'re_guard_key_0123456789abcdefghij',
  STAGING_RESEND_VERIFIED_DOMAIN:'voice.example.invalid',
  STAGING_FROM_EMAIL:'verify@voice.example.invalid',
  STAGING_ORGANIZER_EMAILS:'org@example.invalid',
  STAGING_REVIEWER_EMAILS:'rev@example.invalid',
  STAGING_ALLOWED_EMAILS:'sita.secret@example.invalid,john.secret@example.invalid,lin.secret@example.invalid',
  GHV_REGISTRATION_WINDOW_MODE:'official'
 };

 // Accounts & sessions (organizer, reviewer, 3 verified members: ne, en, zh)
 const insAcc=raw.prepare('INSERT INTO e2e_accounts(id,email_fingerprint,email_hint,role,verified_at,created_at) VALUES(?,?,?,?,?,?)');
 const insSes=raw.prepare('INSERT INTO e2e_sessions(session_fingerprint,account_id,expires_at,created_at) VALUES(?,?,?,?)');
 const makeCookie=(id,tok,role)=>{insSes.run(sign((role==='member'?'session:':'staff-session:')+tok),id,now+3600,now-60);return tok;};
 insAcc.run('org-1',sign('email:org@example.invalid'),'o***@example.invalid','organizer',now-86400,now-86400);
 insAcc.run('rev-1',sign('email:rev@example.invalid'),'r***@example.invalid','reviewer',now-86400,now-86400);
 insAcc.run('m-ne',sign('email:sita.secret@example.invalid'),'s***@example.invalid','member',now-600,now-700);
 insAcc.run('m-en',sign('email:john.secret@example.invalid'),'j***@example.invalid','member',now-600,now-700);
 insAcc.run('m-zh',sign('email:lin.secret@example.invalid'),'l***@example.invalid','member',now-172800,now-172800);
 const orgTok=makeCookie('org-1',sign('org-1:session'),'organizer');
 const revTok=makeCookie('rev-1',sign('rev-1:session'),'reviewer');
 const memTok=makeCookie('m-ne',sign('m-ne:session'),'member');

 // 1. Non-organizer access strictly rejected 403
 const callMonitor=(cookie,isStaff=true)=>handleE2E(new Request(HOST+'/api/e2e/organizer-monitor',{
  headers:{Cookie:(isStaff?'__Host-ghv-staff=':'__Host-ghv-e2e=')+cookie}
 }),env);
 assert.equal((await callMonitor(memTok,false)).status,403,'member must not access organizer-monitor');
 assert.equal((await callMonitor(revTok,true)).status,403,'reviewer must not access organizer-monitor');

 // 2. Populate traffic, OTP challenges (unverified + failed today), languages, stream v2, applications (+1 recycled)
 const nepalDay=new Date((now+20700)*1000).toISOString().slice(0,10);
 raw.prepare('INSERT INTO ghv_site_traffic_sessions(id_hash,source_hash,started_at,last_seen_at,day) VALUES(?,?,?,?,?)').run('s1','h1',now-120,now-60,nepalDay);
 raw.prepare('INSERT INTO ghv_site_traffic_sessions(id_hash,source_hash,started_at,last_seen_at,day) VALUES(?,?,?,?,?)').run('s2','h2',now-120,now-400,nepalDay);

 const insOtp=raw.prepare('INSERT INTO e2e_email_challenges(id,email_fingerprint,code_fingerprint,kind,expires_at,used_at,attempts,created_at) VALUES(?,?,?,?,?,?,?,?)');
 insOtp.run('c-ne',sign('email:sita.secret@example.invalid'),'cf1','member',now+600,now-500,1,now-700);
 insOtp.run('c-en',sign('email:john.secret@example.invalid'),'cf2','member',now+600,now-500,1,now-700);
 insOtp.run('c-zh',sign('email:lin.secret@example.invalid'),'cf3','member',now-1000,now-172000,1,now-172800);
 insOtp.run('c-unv',sign('email:stuck@example.invalid'),'cf4','member',now+600,null,0,now-300);
 insOtp.run('c-fail',sign('email:bounce@example.invalid'),'cf5','member',now+600,now-295,0,now-300);

 const insBox=raw.prepare('INSERT INTO e2e_member_mailboxes(account_id,address_ciphertext,locale) VALUES(?,?,?)');
 insBox.run('m-ne','enc-ne','ne');
 insBox.run('m-en','enc-en','en');
 insBox.run('m-zh','enc-zh','zh');

 // Stream v2: m-ne ready (and submits), m-en ready (does NOT submit!), m-zh invalid + stuck
 const insV2=raw.prepare('INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid,source_seconds,final_seconds) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
 insV2.run('v2-ne','m-ne','2027-01',1,'rk1',now-500,now+3600,0,100000,'mp4',390,'ready','a'.repeat(32),75,75);
 insV2.run('v2-en','m-en','2027-01',1,'rk2',now-400,now+3600,0,100000,'mp4',390,'ready','b'.repeat(32),70,70);
 insV2.run('v2-inv','m-zh','2027-01',1,'rk3',now-300,now+3600,0,100000,'mp4',390,'invalid','c'.repeat(32),12,null);
 insV2.run('v2-stk','m-en','2027-01',2,'rk4',now-1200,now+3600,0,100000,'mp4',390,'source_ambiguous','d'.repeat(32),null,null);

 // Applications: m-ne active (direct upload, Area A, approved), m-zh active (external link, Area B, pending), m-en recycled (MUST be excluded!)
 const insApp=raw.prepare('INSERT INTO e2e_applications(id,account_id,round_code,category,province,location_basis,affiliation,stage_name,song_title,original_artist,song_language,song_key,demo_url,phase,status,payment_status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
 insApp.run('app-ne','m-ne','2027-01','community','gandaki','residence','NA','Sita Thapa','Resham','Artist','Nepali','C major',null,'demo','submitted','unpaid',now-200,now-200);
 insApp.run('app-zh','m-zh','2027-01','community','bagmati','residence','NA','Lin Chen','Moon','Artist','Chinese','G major','https://youtu.be/abc12345678','demo','submitted','unpaid',now-170000,now-170000);
 insApp.run('app-en-del','m-en','2027-01','community','bagmati','residence','NA','John Secret','Song','Artist','English','D major','https://youtu.be/xyz12345678','demo','submitted','unpaid',now-100,now-100);
 raw.prepare('INSERT INTO e2e_registration_controls(application_id,state,previous_status,version,last_event_id) VALUES(?,?,?,?,?)').run('app-en-del','deleted','submitted',1,'ev1');
 raw.prepare('INSERT INTO e2e_stream_receipts_v2_test(application_id,position,source_id,account_id,round_code) VALUES(?,?,?,?,?)').run('app-ne',1,'v2-ne','m-ne','2027-01');
 raw.prepare('INSERT INTO e2e_frontline_age_registration(application_id,competition_region,created_at) VALUES(?,?,?)').run('app-ne','A',now-200);
 raw.prepare('INSERT INTO e2e_frontline_age_registration(application_id,competition_region,created_at) VALUES(?,?,?)').run('app-zh','B',now-170000);
 raw.prepare('INSERT INTO e2e_test_application_approvals(application_id,approved_by,approved_at) VALUES(?,?,?)').run('app-ne','org-1',now-50);

 const res=await callMonitor(orgTok,true);
 assert.equal(res.status,200,'organizer must access organizer-monitor');
 const report=await res.json();
 assert.equal(report.ok,true);
 assert.equal(report.timeZone,'Asia/Kathmandu');
 assert.equal(report.funnel.total.visits,2);
 assert.equal(report.funnel.today.visits,2);
 assert.equal(report.stuck.onlineNow,1);
 assert.equal(report.funnel.total.otpUsers,5);
 assert.equal(report.funnel.today.otpUsers,4);
 assert.equal(report.funnel.total.verified,3);
 assert.equal(report.funnel.today.verified,2);
 assert.equal(report.funnel.total.submitted,2,'recycled app must be excluded');
 assert.equal(report.funnel.today.submitted,1,'only m-ne submitted today');
 assert.equal(report.stuck.otpNotVerified,2);
 assert.equal(report.stuck.loggedInNotSubmitted,1,'m-en has only recycled app');
 assert.equal(report.stuck.videoReadyNotSubmitted,1,'m-en video ready without active app');
 assert.equal(report.stuck.videoStuck,1);
 assert.equal(report.stuck.videoInvalid24h,1);
 assert.ok(report.dailyTrend&&Array.isArray(report.dailyTrend.series),'organizer-monitor must include dailyTrend.series');
 assert.equal(report.dailyTrend.until,report.nepalDay);
 assert.equal(report.dailyTrend.dayCount,report.dailyTrend.series.length);
 assert.ok(report.dailyTrend.series.length>=2,'dailyTrend must include earlier day and today');
 const nepalDayOf=s=>new Date((s+20700)*1000).toISOString().slice(0,10);
 const earlierDay=nepalDayOf(now-170000);
 const todayRow=report.dailyTrend.series.find(r=>r.day===report.nepalDay);
 const earlierRow=report.dailyTrend.series.find(r=>r.day===earlierDay);
 assert.ok(todayRow&&earlierRow,'dailyTrend must contain both today and earlier day buckets');
 assert.equal(todayRow.visits,2);
 assert.equal(todayRow.otpUsers,4);
 assert.equal(todayRow.verified,2);
 assert.equal(todayRow.submitted,1,'today bucket must exclude recycled app-en-del');
 assert.equal(todayRow.directSubmitted,1);
 assert.equal(todayRow.linkSubmitted,0);
 assert.equal(todayRow.regionA,1);
 assert.equal(todayRow.regionB,0);
 assert.equal(earlierRow.submitted,1);
 assert.equal(earlierRow.linkSubmitted,1);
 assert.equal(earlierRow.regionB,1);
 assert.equal(report.dailyTrend.series[report.dailyTrend.series.length-1].cumSubmitted,2);
 assert.equal(report.dailyTrend.totals.submitted,2);
 assert.deepEqual(report.breakdowns.languages,{ne:1,en:1,zh:1,unknown:0});
 assert.deepEqual(report.breakdowns.uploadMethods,{direct:1,externalLink:1});
 assert.deepEqual(report.breakdowns.regions,{A:1,B:1,other:0});
 assert.deepEqual(report.breakdowns.reviewPipeline,{pending:1,supplement:0,approved:1,rejected:0});
 assert.equal(report.mail.otpFailedToday,1);
 assert.equal(report.health,'critical');
 assert.ok(report.alerts.some(a=>a.code==='otp_send_failed'));

 // 3. Strict zero-PII check
 const rawJson=JSON.stringify(report);
 for(const secretVal of ['sita.secret','john.secret','lin.secret','Sita Thapa','John Secret','Lin Chen','m-ne','m-en','m-zh','app-ne','org-1']){
  assert.ok(!rawJson.includes(secretVal),`organizer-monitor must never expose PII/ID: ${secretVal}`);
 }

 // 4. Alert rules unit checks
 assert.equal(evaluateMonitorAlerts({windowPhase:'official_open',todayVisits:25,otpUsersToday:0}).alerts[0]?.code,'high_visits_no_otp');
 assert.equal(evaluateMonitorAlerts({windowPhase:'testing',todayVisits:25,otpUsersToday:0}).alerts.length,0,'must not false-alarm during testing');
 assert.equal(evaluateMonitorAlerts({otpUsersToday:10,verifiedToday:2,otpUsersTotal:10,verifiedTotal:2}).alerts[0]?.code,'otp_login_drop');
 assert.equal(evaluateMonitorAlerts({videoStarted24h:4,videoInvalid24h:3}).alerts[0]?.code,'video_upload_failures');
 assert.equal(evaluateMonitorAlerts({videoReadyNotSubmitted:2}).alerts[0]?.code,'uploaded_video_not_submitted');
 assert.equal(evaluateMonitorAlerts({verifiedTotal:10,loggedInNotSubmitted:6}).alerts[0]?.code,'logged_in_not_submitted');
 assert.equal(evaluateMonitorAlerts({reviewMailFailed:1}).alerts[0]?.code,'review_mail_failed');
 const healthy=evaluateMonitorAlerts({windowPhase:'official_open',todayVisits:50,otpUsersToday:20,otpUsersTotal:20,verifiedToday:18,verifiedTotal:18,videoStarted24h:10,videoInvalid24h:0,loggedInNotSubmitted:2});
 assert.equal(healthy.health,'ok');
 assert.equal(healthy.alerts.length,0);

 // 4B. Traffic-light whole-site & video upload health matrix (green / yellow / red + zero secrets)
 const baseHealth={
  windowPhase:'official_open',streamFlagsReady:true,openToAllMembers:true,streamSchemaReady:true,
  playerHostOk:true,streamConfigured:true,streamApiOk:true,percentUsed:20,remainingSeconds:48000,
  videoStarted24h:5,videoInvalid24h:0,videoStuck:0,videoInFlight:0,supplementReady:true,
  mailReady:true,serverPlan:'free',todayMailSent:10,otpFailedToday:0,reviewMailFailed:0,otpDrop:false,
  e2eEnabled:true,dbCoreReady:true,submittedTotal:5,submittedToday:2,funnelAttention:false,
  staffTurnstileRequired:true,turnstileReady:true,trafficAvailable:true,onlineNow:3,todayVisits:15
 };
 const gRes=evaluateSystemHealthChecks(baseHealth);
 assert.equal(gRes.overallLight,'green');
 assert.equal(gRes.systemChecks.length,6);
 assert.ok(gRes.systemChecks.every(c=>c.light==='green'));
 const yRes=evaluateSystemHealthChecks({...baseHealth,percentUsed:75,videoStuck:1});
 assert.equal(yRes.overallLight,'yellow');
 assert.equal(yRes.systemChecks.find(c=>c.id==='video_upload_engine').light,'yellow');
 assert.equal(yRes.systemChecks.find(c=>c.id==='video_supplement_upload').light,'yellow');
 const rRes=evaluateSystemHealthChecks({...baseHealth,streamApiOk:false});
 assert.equal(rRes.overallLight,'red');
 assert.equal(rRes.systemChecks.find(c=>c.id==='video_upload_engine').light,'red');
 assert.equal(rRes.systemChecks.find(c=>c.id==='video_supplement_upload').light,'red');
 const rFull=evaluateSystemHealthChecks({...baseHealth,percentUsed:90,remainingSeconds:100});
 assert.equal(rFull.overallLight,'red');
 assert.equal(rFull.systemChecks.find(c=>c.id==='video_upload_engine').reason,'quota_critical');
 const secretEnv={
  ...env,
  STAGING_STREAM_INTAKE_TEST_ENABLED:'true',
  STAGING_STREAM_REGISTRATION_TEST_ENABLED:'true',
  STAGING_STREAM_V2_TEST_ENABLED:'true',
  STAGING_STREAM_OPEN_TO_ALL_MEMBERS:'true',
  STAGING_STREAM_ACCOUNT_ID:'secret-cf-acct-99999',
  STAGING_STREAM_API_TOKEN:'secret-cf-tok-88888',
  STAGING_STREAM_PLAYER_HOST:'customer-secretabc123.cloudflarestream.com',
  STAGING_TEST_APPROVAL_ENABLED:'true',
  STAGING_TURNSTILE_SITE_KEY:'0xSECRET_SITE_KEY_12345',
  STAGING_TURNSTILE_SECRET_KEY:'0xSECRET_PRIV_KEY_67890'
 };
 const liveReport=await buildOrganizerMonitorReport({
  db:DB,env:secretEnv,actor:{id:'org-1',role:'organizer'},now,
  provider:{storageUsage:async()=>({ok:true,paidSeconds:60000,occupiedSeconds:1200,videoCount:10})}
 });
 assert.equal(liveReport.systemChecks.length,6);
 const liveJson=JSON.stringify(liveReport);
 for(const sec of ['secret-cf-acct-99999','secret-cf-tok-88888','customer-secretabc123.cloudflarestream.com','0xSECRET_SITE_KEY_12345','0xSECRET_PRIV_KEY_67890','re_guard_key_0123456789abcdefghij']){
  assert.ok(!liveJson.includes(sec),`monitor report must NEVER leak secret: ${sec}`);
 }

 // 5. Trilingual purity of public/organizer-monitor.js
 const monSrc=await readFile('public/organizer-monitor.js','utf8');
 const monSb={};
 const copySlice=monSrc.slice(monSrc.indexOf('const COPY='),monSrc.indexOf('let activeApi='));
 vm.runInNewContext(copySlice+'\nthis.__COPY=COPY;',monSb);
 const CJK=/[\u4E00-\u9FFF]/;
 const CJK_PUNCT=/[：，。（）！？；「」『』、]/;
 const DEV=/[\u0900-\u097F]/;
 const sampleMetrics={percentUsed:40,remainingMinutes:600,todayMailSent:12,submittedTotal:20,submittedToday:5,onlineNow:6,todayVisits:30,videoInvalid24h:1,videoStuck:1,otpFailedToday:1,reviewMailFailed:1,serverPlan:'free'};
 const checkCopy=(ctx,lang,val)=>{
  if(typeof val==='string'){
   if(lang==='en'||lang==='ne'){
    assert.ok(!CJK.test(val),`${ctx} [${lang}] contains CJK: ${val}`);
    assert.ok(!CJK_PUNCT.test(val),`${ctx} [${lang}] contains CJK punct: ${val}`);
   }
   if(lang==='zh'||lang==='en')assert.ok(!DEV.test(val),`${ctx} [${lang}] contains Devanagari: ${val}`);
  }else if(typeof val==='function'){
   if(ctx.endsWith('.healthy')){
    for(const id of ['video_upload_engine','video_supplement_upload','video_playback_embed','email_delivery','registration_db','turnstile_site']){
     checkCopy(`${ctx}(${id})`,lang,val(id,sampleMetrics));
     checkCopy(`${ctx}(${id},pro)`,lang,val(id,{...sampleMetrics,serverPlan:'pro'}));
    }
   }else{
    checkCopy(ctx+'()',lang,val(5,sampleMetrics));
   }
  }else if(val&&typeof val==='object'){
   for(const [k,v] of Object.entries(val))checkCopy(`${ctx}.${k}`,lang,v);
  }
 };
 for(const lang of ['zh','en','ne'])checkCopy('organizer-monitor.COPY',lang,monSb.__COPY[lang]);

 // 6. Backoffice HTML Tab 4 consolidation check
 const boHtml=await readFile('public/backoffice.html','utf8');
 assert.ok(boHtml.includes('data-monitor-tab="monitor"'),'backoffice must include 4th monitor tab button');
 assert.ok(boHtml.includes('organizer-monitor-trends.css?v=20270102a'),'backoffice must load organizer-monitor-trends.css');
 assert.ok(boHtml.includes('organizer-monitor.js?v=20270102trend1'),'backoffice must load updated organizer-monitor.js');
 const monBlockStart=boHtml.indexOf('<div id="monitor-dashboard"');
 assert.ok(monBlockStart>0,'backoffice must include #monitor-dashboard');
 const monBlock=boHtml.slice(monBlockStart);
 assert.ok(monBlock.includes('id="organizer-funnel-monitor"'),'#organizer-funnel-monitor must sit inside #monitor-dashboard');
 assert.ok(monBlock.includes('id="organizer-paid-services"'),'#organizer-paid-services must sit inside #monitor-dashboard');
 assert.ok(monBlock.includes('id="monitor-traffic-slot"'),'#monitor-traffic-slot must sit inside #monitor-dashboard');
 const simpleJs=await readFile('public/simple.js','utf8');
 for(const fn of ['async function renderAdvancementView(){','async function renderMonitorView(){']){
  const start=simpleJs.indexOf(fn);
  assert.ok(start>0,`missing ${fn}`);
  const block=simpleJs.slice(start,start+600);
  const clearIdx=block.indexOf('clearStaffWorkspace();');
  const hideIdx=block.indexOf('if(org)org.hidden=true;');
  assert.ok(clearIdx>0,`${fn} must call clearStaffWorkspace()`);
  assert.ok(hideIdx>clearIdx,`${fn} must call clearStaffWorkspace() before hiding organizer-dashboard`);
 }
});

test('Gate 22: YouTube embed referrer policy prevents Error 153 across backoffice, member, and preview iframes',async()=>{
 const [backoffice,simpleJs,platformsJs,memberEntryJs]=await Promise.all([
  readFile('public/backoffice.html','utf8'),
  readFile('public/simple.js','utf8'),
  readFile('public/video-platforms.js','utf8'),
  readFile('public/member-entry.js','utf8')
 ]);
 assert.ok(backoffice.includes('<meta name="referrer" content="strict-origin-when-cross-origin">'));
 assert.ok(!backoffice.includes('<meta name="referrer" content="no-referrer">'));
 for(const fn of ['const mountMini=(src,sandbox)=>{','const mountFrame=(src,sandbox)=>{']){
  const start=simpleJs.indexOf(fn);
  assert.ok(start>0,`missing ${fn}`);
  const block=simpleJs.slice(start,start+520);
  const rpIdx=block.indexOf("frame.referrerPolicy='strict-origin-when-cross-origin'");
  const srcIdx=block.indexOf('frame.src=src');
  assert.ok(rpIdx>0,`${fn} must set strict-origin-when-cross-origin`);
  assert.ok(!block.includes('no-referrer'),`${fn} must not use no-referrer`);
  assert.ok(srcIdx>rpIdx,`${fn} must set referrerPolicy before frame.src`);
 }
 assert.ok(platformsJs.includes("frame.referrerPolicy='strict-origin-when-cross-origin'"));
 assert.ok(memberEntryJs.includes("frame.referrerPolicy='strict-origin-when-cross-origin'"));
});

test('Gate 23: Step 1 approval email & portal clearly separate qualification from Round 1 advancement, non-advancing portal status syncs with roster & Recycle Bin, and all 3 languages stay pure',async t=>{
 const vm=await import('node:vm');
 const {reviewMail,advancementMail}=await import('../backend/member-mail-copy.js');
 const CJK=/[\u4E00-\u9FFF]/;
 const CJK_PUNCT=/[：，。（）！？；「」『』、]/;
 const DEV=/[\u0900-\u097F]/;
 const checkPure=(ctx,lang,val)=>{
  if(lang==='en'||lang==='ne'){
   assert.ok(!CJK.test(val),`${ctx} [${lang}] contains CJK: ${val}`);
   assert.ok(!CJK_PUNCT.test(val),`${ctx} [${lang}] contains CJK punctuation: ${val}`);
  }
  if(lang==='zh'||lang==='en')assert.ok(!DEV.test(val),`${ctx} [${lang}] contains Devanagari: ${val}`);
 };

 // 1. Step 1 approval email vs Step 3 advancement email wording & strict purity across ALL 3 languages
 const appUuid='11111111-2222-4333-8444-555555555555';
 const warningChecks={
  zh:['並非','晉級'],
  en:['NOT an advancement notice','not yet advanced'],
  ne:['छनोट भएको सूचना होइन','अझै छनोट नभएको']
 };
 const celebrateChecks={
  zh:'恭喜',
  en:'congratulations',
  ne:'बधाई'
 };
 for(const lang of ['zh','en','ne']){
  const appr=reviewMail({locale:lang,kind:'approved',applicationId:appUuid});
  for(const part of ['subject','text','html']){
   const s=String(appr[part]||'');
   checkPure(`reviewMail(approved).${part}`,lang,s);
   assert.ok(!s.includes('恭喜'),`Step 1 approved ${lang}.${part} must not contain 恭喜`);
   assert.ok(!/congratulations/i.test(s),`Step 1 approved ${lang}.${part} must not contain congratulations`);
   assert.ok(!s.includes('बधाई'),`Step 1 approved ${lang}.${part} must not contain बधाई`);
  }
  for(const must of warningChecks[lang]){
   assert.ok((appr.subject+' '+appr.text+' '+appr.html).includes(must),`Step 1 approved ${lang} missing explicit warning: ${must}`);
  }
  assert.ok(appr.subject.includes(warningChecks[lang][1])||appr.text.includes(warningChecks[lang][1]),`Step 1 approved ${lang} missing ${warningChecks[lang][1]}`);
  const sup=reviewMail({locale:lang,kind:'supplement',applicationId:appUuid,deadline:Date.UTC(2027,0,10,12,0)/1000});
  const rej=reviewMail({locale:lang,kind:'rejected',applicationId:appUuid,reasonCode:'audio_quality',reasonNote:lang==='zh'?'請降低背景雜音':'Please reduce background noise.'});
  const adv=advancementMail({locale:lang,stageName:'Test Star',applicationId:appUuid,region:'A'});
  for(const [name,mail] of [['supplement',sup],['rejected',rej],['advancement',adv]]){
   for(const part of ['subject','text','html'])checkPure(`reviewMail(${name}).${part}`,lang,String(mail[part]||''));
  }
  assert.ok((adv.subject+' '+adv.text+' '+adv.html).toLowerCase().includes(celebrateChecks[lang].toLowerCase()),`advancementMail ${lang} must retain celebratory wording`);
 }

 // 2. End-to-end backend test of non-advancing status + Recycle Bin sync + testing/official timing
 const {env,call,sampleEntry}=await createFixture(t);
 const subZh=await call('applications','singer_zh',sampleEntry({stageName:'AdvanceWinner',region:'A',locale:'zh',contactEmail:'winner@example.invalid',demoCount:1}));
 const subEn=await call('applications','singer_en',sampleEntry({stageName:'PoliteThanks',region:'A',locale:'en',contactEmail:'thanks@example.invalid',demoCount:1}));
 assert.equal(subZh.status,201);assert.equal(subEn.status,201);
 const idZh=subZh.data.application_id,idEn=subEn.data.application_id;
 assert.equal((await call('approve-test-application','organizer1',{application_id:idZh})).status,200);
 assert.equal((await call('approve-test-application','organizer1',{application_id:idEn})).status,200);
 assert.equal((await call('january-video-score','judge1',{application_id:idZh,position:1,technique:55,interpretation:36,no_conflict:true})).status,201);
 assert.equal((await call('january-video-score','judge1',{application_id:idEn,position:1,technique:48,interpretation:32,no_conflict:true})).status,201);

 // Before roster confirmation, neither contestant shows advanced or not_selected
 const zhPre=(await call('applications','singer_zh')).data.applications.find(a=>a.id===idZh);
 const enPre=(await call('applications','singer_en')).data.applications.find(a=>a.id===idEn);
 assert.equal(zhPre.advanced_round1,undefined);assert.equal(zhPre.audition_result,undefined);
 assert.equal(enPre.advanced_round1,undefined);assert.equal(enPre.audition_result,undefined);

 // Confirm ONLY singer_zh in Area A
 const pub=await call('january-test-roster','organizer1',{region:'A',selected_ids:[idZh],send_email:false});
 assert.equal(pub.status,201,JSON.stringify(pub.data));

 const zhPost=(await call('applications','singer_zh')).data.applications.find(a=>a.id===idZh);
 const enPost=(await call('applications','singer_en')).data.applications.find(a=>a.id===idEn);
 assert.equal(zhPost.advanced_round1,true);
 assert.equal(zhPost.audition_result,undefined);
 assert.equal(enPost.advanced_round1,undefined);
 assert.equal(enPost.audition_result,'not_selected');
 assert.equal(enPost.demo_technique,undefined,'member API must never leak numeric score');
 assert.equal(enPost.average,undefined,'member API must never leak average score');

 // Recycle winner -> region has 0 live advancing entries -> singer_en reverts to undefined
 const regList=await call('organizer-registrations?state=all','organizer1');
 const recZh=regList.data.registrations.find(r=>r.id===idZh);
 assert.equal((await call('organizer-registration-action','organizer1',{id:idZh,action:'delete',version:recZh.version,updated_at:recZh.updated_at,force:true})).status,200);
 const enAfterTrash=(await call('applications','singer_en')).data.applications.find(a=>a.id===idEn);
 assert.equal(enAfterTrash.audition_result,undefined,'recycling sole advancing entry must revert region non-advancing status');

 // Restore winner -> singer_en returns to not_selected
 const delList=await call('organizer-registrations?state=deleted','organizer1');
 const delZh=delList.data.registrations.find(r=>r.id===idZh);
 assert.equal((await call('organizer-registration-action','organizer1',{id:idZh,action:'restore',version:delZh.version,updated_at:delZh.updated_at,force:true})).status,200);
 const enAfterRestore=(await call('applications','singer_en')).data.applications.find(a=>a.id===idEn);
 assert.equal(enAfterRestore.audition_result,'not_selected','restoring advancing entry must restore non-advancing status');

 // Unscored approved entry in testing mode must NOT prematurely show not_selected; in official mode it MUST
 const subLate=await call('applications','singer_late',sampleEntry({stageName:'UnscoredApproved',region:'A',locale:'zh',contactEmail:'unscored@example.invalid',demoCount:1}));
 assert.equal(subLate.status,201);
 const idLate=subLate.data.application_id;
 assert.equal((await call('approve-test-application','organizer1',{application_id:idLate})).status,200);
 const lateTest=(await call('applications','singer_late')).data.applications.find(a=>a.id===idLate);
 assert.equal(lateTest.audition_result,undefined,'testing mode must not mark unscored entry not_selected');
 env.GHV_REGISTRATION_WINDOW_MODE='official';
 const lateOfficial=(await call('applications','singer_late')).data.applications.find(a=>a.id===idLate);
 assert.equal(lateOfficial.audition_result,'not_selected','official mode must mark non-roster approved entry not_selected');

 // 3. Trilingual purity check on memberResultCopy() in public/simple.js
 const simpleJs=await readFile(new URL('../public/simple.js',import.meta.url),'utf8');
 const fnMatch=simpleJs.match(/function memberResultCopy\(\)\{[\s\S]*?\n\}/);
 assert.ok(fnMatch,'memberResultCopy must exist in public/simple.js');
 for(const lang of ['zh','en','ne']){
  const sb={window:{GHVLocale:{lang}}};
  vm.runInNewContext(fnMatch[0]+'\nthis.__out=memberResultCopy();',sb);
  for(const [k,v] of Object.entries(sb.__out)){
   assert.ok(typeof v==='string'&&v.length>0,`memberResultCopy.${lang}.${k} must be non-empty`);
   checkPure(`memberResultCopy.${k}`,lang,v);
  }
  assert.ok(!sb.__out.awaitingBadge.includes('恭喜')&&!/congratulations/i.test(sb.__out.awaitingTitle)&&!sb.__out.awaitingTitle.includes('बधाई'),`awaiting copy [${lang}] must not celebrate advancement`);
 }
});

test('Gate 24: Exact-path official promo MP4 streams HTTP 206 byte ranges without full buffering or affecting other assets',async()=>{
 const promoPath='/media/voice-of-golden-himal-2027-official-promo.mp4';
 const cfg=JSON.parse(await readFile(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
 assert.ok(cfg.assets.run_worker_first.includes(promoPath),'run_worker_first must include exact promo MP4 path');
 assert.ok(!cfg.assets.run_worker_first.includes('/voice')&&!cfg.assets.run_worker_first.includes('/voice.html'),'must not intercept /voice');
 assert.ok(!cfg.assets.run_worker_first.includes('/media/*')&&!cfg.assets.run_worker_first.includes('/media/'),'must not wildcard /media/*');

 const {default:worker}=await import('../backend/staging-registration-worker.js');
 const total=16384;
 const payload=new Uint8Array(total);
 for(let i=0;i<total;i++)payload[i]=(i*31+17)&0xff;
 const chunkSize=1000;
 const etag='"promo-test-etag"';

 const makeEnv=({includeLength=true}={})=>{
  const stats={chunksRead:0,cancelled:false,calls:[]};
  const env={
   ASSETS:{
    async fetch(req){
     const u=new URL(req.url);
     stats.calls.push({pathname:u.pathname,method:req.method,hasRange:req.headers.has('Range')});
     if(u.pathname!==promoPath){
      return new Response('unrelated-static',{status:200,headers:{'Content-Type':'text/html','X-Pass-Through':'1'}});
     }
     let offset=0;
     const body=new ReadableStream({
      pull(controller){
       if(offset>=total){controller.close();return;}
       stats.chunksRead++;
       const end=Math.min(offset+chunkSize,total);
       controller.enqueue(payload.slice(offset,end));
       offset=end;
      },
      cancel(){stats.cancelled=true;}
     },{highWaterMark:0});
     const headers={
      'Content-Type':'video/mp4',
      'ETag':etag,
      'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"default-src 'self'"
     };
     if(includeLength)headers['Content-Length']=String(total);
     return new Response(body,{status:200,headers});
    }
   }
  };
  return {env,stats};
 };
 const eqBytes=(buf,start,end)=>assert.deepEqual(new Uint8Array(buf),payload.subarray(start,end+1));

 // HEAD (no Range) -> 200 with Accept-Ranges + exact Content-Length, empty body, cancelled before reading chunks
 {
  const {env,stats}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath,{method:'HEAD'}),env);
  assert.equal(r.status,200);
  assert.equal(r.headers.get('Accept-Ranges'),'bytes');
  assert.equal(r.headers.get('Content-Length'),String(total));
  assert.equal(r.headers.get('Content-Type'),'video/mp4');
  assert.equal((await r.arrayBuffer()).byteLength,0);
  assert.equal(stats.calls[0].method,'GET','must fetch GET from env.ASSETS to obtain Content-Length');
  assert.equal(stats.chunksRead,0,'HEAD must not read body chunks');
  assert.equal(stats.cancelled,true,'HEAD must cancel upstream body');
 }

 // GET (no Range) -> 200 with full bytes and security headers preserved
 {
  const {env}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath),env);
  assert.equal(r.status,200);
  assert.equal(r.headers.get('Accept-Ranges'),'bytes');
  assert.equal(r.headers.get('Content-Length'),String(total));
  assert.equal(r.headers.get('X-Content-Type-Options'),'nosniff');
  assert.equal(r.headers.get('Content-Security-Policy'),"default-src 'self'");
  assert.equal(r.headers.get('Cache-Control'),'public, max-age=86400');
  eqBytes(await r.arrayBuffer(),0,total-1);
 }

 // Conditional GET If-None-Match -> 304
 {
  const {env,stats}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath,{headers:{'If-None-Match':etag}}),env);
  assert.equal(r.status,304);
  assert.equal(r.headers.get('ETag'),etag);
  assert.equal((await r.arrayBuffer()).byteLength,0);
  assert.equal(stats.chunksRead,0);
  assert.equal(stats.cancelled,true);
 }

 // iOS Safari probe: Range: bytes=0-1 -> 206 streaming ONLY 1 chunk then cancelling upstream
 {
  const {env,stats}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath,{headers:{Range:'bytes=0-1'}}),env);
  assert.equal(r.status,206);
  assert.equal(r.headers.get('Accept-Ranges'),'bytes');
  assert.equal(r.headers.get('Content-Range'),`bytes 0-1/${total}`);
  assert.equal(r.headers.get('Content-Length'),'2');
  eqBytes(await r.arrayBuffer(),0,1);
  assert.equal(stats.chunksRead,1,'bytes=0-1 must read only 1 upstream chunk');
  assert.equal(stats.cancelled,true,'bytes=0-1 must cancel upstream after emitting slice');
 }

 // Cross-chunk middle seek: Range: bytes=2500-5199
 {
  const {env,stats}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath,{headers:{Range:'bytes=2500-5199'}}),env);
  assert.equal(r.status,206);
  assert.equal(r.headers.get('Content-Range'),`bytes 2500-5199/${total}`);
  assert.equal(r.headers.get('Content-Length'),'2700');
  eqBytes(await r.arrayBuffer(),2500,5199);
  assert.equal(stats.cancelled,true);
 }

 // Open-ended seek: Range: bytes=15000-
 {
  const {env}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath,{headers:{Range:'bytes=15000-'}}),env);
  assert.equal(r.status,206);
  assert.equal(r.headers.get('Content-Range'),`bytes 15000-16383/${total}`);
  assert.equal(r.headers.get('Content-Length'),'1384');
  eqBytes(await r.arrayBuffer(),15000,16383);
 }

 // Clamped over-end range: Range: bytes=16000-99999
 {
  const {env}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath,{headers:{Range:'bytes=16000-99999'}}),env);
  assert.equal(r.status,206);
  assert.equal(r.headers.get('Content-Range'),`bytes 16000-16383/${total}`);
  assert.equal(r.headers.get('Content-Length'),'384');
  eqBytes(await r.arrayBuffer(),16000,16383);
 }

 // Suffix range: Range: bytes=-256
 {
  const {env}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath,{headers:{Range:'bytes=-256'}}),env);
  assert.equal(r.status,206);
  assert.equal(r.headers.get('Content-Range'),`bytes 16128-16383/${total}`);
  assert.equal(r.headers.get('Content-Length'),'256');
  eqBytes(await r.arrayBuffer(),16128,16383);
 }

 // Mismatched If-Range -> 200 full body
 {
  const {env}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath,{headers:{Range:'bytes=0-100','If-Range':'"stale-etag"'}}),env);
  assert.equal(r.status,200);
  assert.equal(r.headers.get('Content-Length'),String(total));
  eqBytes(await r.arrayBuffer(),0,total-1);
 }

 // Unsatisfiable ranges -> 416
 for(const badRange of ['bytes=16384-','bytes=99999-100000','bytes=500-400','bytes=-0']){
  const {env,stats}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath,{headers:{Range:badRange}}),env);
  assert.equal(r.status,416,`${badRange} must return 416`);
  assert.equal(r.headers.get('Content-Range'),`bytes */${total}`);
  assert.equal(r.headers.get('Content-Length'),'0');
  assert.equal(stats.cancelled,true,`${badRange} must cancel upstream body`);
 }

 // Disallowed method POST -> 405
 {
  const {env}=makeEnv();
  const r=await worker.fetch(new Request(HOST+promoPath,{method:'POST'}),env);
  assert.equal(r.status,405);
  assert.equal(r.headers.get('Allow'),'GET, HEAD');
 }

 // Fallback when upstream omits Content-Length -> still returns 206 exact slice
 {
  const {env}=makeEnv({includeLength:false});
  const r=await worker.fetch(new Request(HOST+promoPath,{headers:{Range:'bytes=10-29'}}),env);
  assert.equal(r.status,206);
  assert.equal(r.headers.get('Content-Range'),`bytes 10-29/${total}`);
  assert.equal(r.headers.get('Content-Length'),'20');
  eqBytes(await r.arrayBuffer(),10,29);
 }

 // Unrelated path passes straight through to env.ASSETS unmodified
 {
  const {env,stats}=makeEnv();
  const r=await worker.fetch(new Request(HOST+'/voice.html'),env);
  assert.equal(r.status,200);
  assert.equal(r.headers.get('X-Pass-Through'),'1');
  assert.equal(await r.text(),'unrelated-static');
  assert.equal(stats.calls[0].pathname,'/voice.html');
 }
});

test('Gate 25: Official TikTok contact link is trilingual on index/voice, styled safely, and omitted from member.html',async()=>{
 const [homeHtml,voiceHtml,memberHtml,portalCss,voiceCss]=await Promise.all([
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../public/voice.html',import.meta.url),'utf8'),
  readFile(new URL('../public/member.html',import.meta.url),'utf8'),
  readFile(new URL('../public/brand-portal.css',import.meta.url),'utf8'),
  readFile(new URL('../public/voice-portal.css',import.meta.url),'utf8'),
 ]);
 const expectedUrl='https://www.tiktok.com/@voice.of.golden.himal';
 const cjkRe=/[\u3400-\u9fff\u3000-\u303f\uff00-\uffef：，。（）！？；「」『』、]/;
 const devaRe=/[\u0900-\u097f]/;
 for(const [label,html,spanCls] of [
  ['index.html',homeHtml,'portal-promo-l'],
  ['public/voice.html',voiceHtml,'voice-promo-l'],
 ]){
  assert.equal((html.match(/https:\/\/www\.tiktok\.com\/@voice\.of\.golden\.himal/g)||[]).length,1,`${label} must include exact TikTok URL once`);
  const m=html.match(/<a class="ghv-contact-tiktok" href="([^"]+)" target="_blank" rel="noopener noreferrer">([\s\S]*?)<\/a>/);
  assert.ok(m,`${label} must render .ghv-contact-tiktok with target="_blank" and rel="noopener noreferrer"`);
  assert.equal(m[1],expectedUrl,`${label} TikTok href mismatch`);
  const block=m[2];
  for(const lang of ['zh','en','ne']){
   const lm=block.match(new RegExp(`<span class="${spanCls}" lang="${lang}">([^<]+)<\\/span>`));
   assert.ok(lm,`${label} missing ${lang} TikTok action label`);
   const txt=lm[1];
   if(lang==='zh') assert.ok(!devaRe.test(txt),`${label} zh label must not contain Devanagari`);
   if(lang==='en') assert.ok(!cjkRe.test(txt)&&!devaRe.test(txt),`${label} en label must stay pure English`);
   if(lang==='ne') assert.ok(!cjkRe.test(txt)&&devaRe.test(txt),`${label} ne label must contain Nepali without CJK`);
  }
 }
 assert.ok(!/tiktok\.com/i.test(memberHtml),'public/member.html must not include TikTok links (live conversion & freeze protection)');
 assert.match(portalCss,/body\[data-page="portal"\] \.ghv-contact-tiktok:focus-visible/);
 assert.match(voiceCss,/body\[data-page="home"\] \.ghv-contact-tiktok:focus-visible/);
});










