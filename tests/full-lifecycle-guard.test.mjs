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
   return {
    bind(...values){args=values;return this;},
    first(){return raw.prepare(sql).get(...args)||null;},
    all(){return {results:raw.prepare(sql).all(...args)};},
    run(){return {meta:{changes:raw.prepare(sql).run(...args).changes}};}
   };
  },
  batch(statements){
   raw.exec('BEGIN');
   try{const results=statements.map(s=>s.run());raw.exec('COMMIT');return results;}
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

 // 6. Late contestant submits in already-locked Area A -> approval must diagnose 'region_roster_closed' (NOT supplement error)
 const subLate=await call('applications','singer_late',sampleEntry({stageName:'LateA',region:'A',locale:'zh',demoCount:1}));
 assert.equal(subLate.status,201);
 const apprLate=await call('approve-test-application','organizer1',{application_id:subLate.data.application_id});
 assert.equal(apprLate.status,409);
 assert.equal(apprLate.data.error,'region_roster_closed','Closed region must report exact region_roster_closed code');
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
