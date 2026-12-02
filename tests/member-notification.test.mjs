import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bulkFixture} from './fixtures/registration-bulk.mjs';
import {verificationMail,reviewMail} from '../backend/member-mail-copy.js';
import {drainReviewMail,rememberVerifiedMailbox,reviewNoticeState} from '../backend/member-mail.js';

const address='fictional@example.invalid';

test('a completed correction receives the next-audition invitation only for a confirmed, unexpired and available entry',async t=>{
 const f=bulkFixture(7);t.after(()=>f.close());
 const {env,sqlite,ids}=f;
 const now=Date.UTC(2027,0,27)/1000;
 for(const file of ['1020_member_review_mail_STAGING_ONLY.sql','1021_test_rejection_mail_STAGING_ONLY.sql'])
  sqlite.exec(readFileSync(new URL('../backend/migrations/'+file,import.meta.url),'utf8'));
 Object.assign(env,{STAGING_APPLICATION_EMAIL_ENABLED:'true',STAGING_EMAIL_PROVIDER:'resend',
  STAGING_RESEND_API_KEY:'re_'+'x'.repeat(30),STAGING_RESEND_VERIFIED_DOMAIN:'example.invalid',STAGING_FROM_EMAIL:'mail@example.invalid'});
 const sent=new Map();
 t.mock.method(globalThis,'fetch',async (_url,opts)=>{
  const body=JSON.parse(opts.body);
  sent.set(body.to[0],body.text);
  return Response.json({id:'fake-accepted-'+sent.size});
 });
 const queue=async(index,{corrected=true,lastRound=false,alreadyEntered=false}={})=>{
  const id=ids[index],account='entrant-'+(index+1),email=account+'@example.invalid';
  await rememberVerifiedMailbox(env,account,email,'zh');
  if(corrected)sqlite.prepare('INSERT INTO e2e_test_video_supplements VALUES(?,?,?,?)').run(id,'organizer',now-3600,now-2600);
  if(lastRound)sqlite.prepare("UPDATE e2e_applications SET round_code='2027-04' WHERE id=?").run(id);
  if(alreadyEntered)sqlite.prepare(`INSERT INTO e2e_applications(id,account_id,round_code,category,province,location_basis,affiliation,stage_name,
   song_title,original_artist,song_language,song_key,created_at,updated_at)
   SELECT 'april-existing',account_id,'2027-04',category,province,location_basis,affiliation,stage_name,
   song_title,original_artist,song_language,song_key,created_at,updated_at FROM e2e_applications WHERE id=?`).run(id);
  sqlite.prepare("UPDATE e2e_applications SET status='rejected' WHERE id=?").run(id);
  sqlite.prepare("INSERT INTO e2e_test_rejection_mail(application_id,locale,queued_at,next_attempt_at) VALUES(?,'zh',?,?)").run(id,now,now);
  return email;
 };
 const noNext=await queue(2);
 await drainReviewMail(env,now);
 assert.match(sent.get(noNext),/謝謝你報名參加 Golden Himal Voice。你的報名未通過本梯次審核/);
 assert.doesNotMatch(sent.get(noNext),/下一梯次/);
 env.STAGING_SECOND_AUDITION_ENABLED='true';
 const unconfirmed=await queue(3);
 await drainReviewMail(env,now);
 assert.doesNotMatch(sent.get(unconfirmed),/下一梯次/);
 const closing='2027-05-01T00:00:00+05:45';
 env.STAGING_SECOND_AUDITION_CLOSES_AT=closing;
 const eligible=await queue(4);
 const final=await queue(5,{lastRound:true});
 const duplicate=await queue(6,{alreadyEntered:true});
 const uncorrected=await queue(0,{corrected:false});
 await drainReviewMail(env,now);
 assert.match(sent.get(eligible),/準備好後再報名參加下一梯次/);
 for(const email of [final,duplicate,uncorrected])assert.doesNotMatch(sent.get(email),/下一梯次/);
 const expired=await queue(1);
 env.STAGING_SECOND_AUDITION_CLOSES_AT=new Date(now*1000).toISOString();
 await drainReviewMail(env,now);
 assert.doesNotMatch(sent.get(expired),/下一梯次/);
 for(const [locale,thanks,invitation] of [['zh','謝謝','下一梯次'],['en','Thank you','next audition round'],['ne','धन्यवाद','अर्को चरण']]){
  const args={locale,kind:'rejected',applicationId:'TEST-ID'};
  assert.ok(reviewMail(args).text.includes(thanks));
  assert.ok(reviewMail({...args,inviteNextAudition:true}).text.includes(invitation));
  assert.ok(!reviewMail(args).text.includes(invitation));
 }
});

test('organizer can record a TEST rejection and send exactly one localized email only to the verified mailbox',async t=>{
 const {handleE2E}=await import('../backend/staging-e2e.js');
 const {sign}=await import('../backend/member-mail.js');
 const f=bulkFixture(5);t.after(()=>f.close());
 const {env,sqlite,ids}=f;
 for(const file of ['1020_member_review_mail_STAGING_ONLY.sql','1021_test_rejection_mail_STAGING_ONLY.sql'])
  sqlite.exec(readFileSync(new URL('../backend/migrations/'+file,import.meta.url),'utf8'));
 Object.assign(env,{STAGING_APPLICATION_EMAIL_ENABLED:'true',STAGING_EMAIL_PROVIDER:'resend',
  STAGING_RESEND_API_KEY:'re_'+'x'.repeat(30),STAGING_RESEND_VERIFIED_DOMAIN:'example.invalid',STAGING_FROM_EMAIL:'mail@example.invalid'});
 env.STAGING_APPLICATION_REPLY_TO='organizer@example.invalid';
 const cookies=Object.fromEntries(await Promise.all(['organizer','reviewer','member'].map(async role=>[role,'__Host-ghv-e2e='+await sign(env,role)])));
 const host='https://example.invalid';
 const post=(path,id,role='organizer',revision=1)=>handleE2E(new Request(host+'/api/e2e/'+path,{
  method:'POST',headers:{Cookie:cookies[role],Origin:host,'Content-Type':'application/json'},
  body:JSON.stringify({application_id:id,...(path==='reject-test-application'?{expected_updated_at:revision}:{})})
 }),env);
 for(const [locale,phrase] of [['zh','未通過'],['en','not approved'],['ne','स्वीकृत भएन']])
  assert.ok(reviewMail({locale,kind:'rejected',applicationId:'TEST-ID'}).subject.includes(phrase));
 const id=ids[2];
 await rememberVerifiedMailbox(env,'entrant-3',address,'ne');
 assert.equal((await post('reject-test-application',id,'reviewer')).status,403);
 assert.equal((await post('reject-test-application',id,'member')).status,403);
 assert.equal((await post('reject-test-application',id,'organizer',0)).status,409);
 assert.equal((await post('reject-test-application',ids[0])).status,409,'scored entry is protected');
 assert.equal((await post('request-video-supplement',ids[3])).status,200);
 assert.equal((await post('reject-test-application',ids[3])).status,409,'active correction is protected');
 assert.equal((await post('approve-test-application',ids[4])).status,200);
 assert.equal((await post('reject-test-application',ids[4])).status,409,'approval cannot be reversed here');
 f.setFail(true);
 assert.notEqual((await post('reject-test-application',id)).status,200);
 assert.equal(sqlite.prepare('SELECT status FROM e2e_applications WHERE id=?').get(id).status,'submitted');
 assert.equal(await reviewNoticeState(env,id,'rejected'),'unavailable');
 f.setFail(false);
 const rejected=await post('reject-test-application',id);
 assert.equal(rejected.status,200,await rejected.clone().text());
 assert.equal((await rejected.json()).email_notification,'queued');
 assert.equal((await post('reject-test-application',id)).status,409);
 assert.equal((await post('approve-test-application',id)).status,409);
 assert.equal((await post('request-video-supplement',id)).status,409);
 assert.equal(sqlite.prepare('SELECT status FROM e2e_applications WHERE id=?').get(id).status,'rejected');
 assert.equal(sqlite.prepare("SELECT count(*) n FROM e2e_staff_audit WHERE target_id=? AND json_extract(diff,'$.status.to')='rejected'").get(id).n,1);
 const sent=[];
 t.mock.method(globalThis,'fetch',async (_url,opts)=>{
  sent.push({key:new Headers(opts.headers).get('Idempotency-Key'),payload:JSON.parse(opts.body)});
  return Response.json({id:'fictional-rejection'});
 });
 await drainReviewMail(env);
 await drainReviewMail(env);
 assert.equal(await reviewNoticeState(env,id,'rejected'),'accepted');
 assert.equal(sent.length,1);
 assert.equal(sent[0].key,'ghv-review/'+id+'/rejected');
 assert.deepEqual(sent[0].payload.to,[address]);
 assert.equal(sent[0].payload.from,'mail@example.invalid');
 assert.equal(sent[0].payload.reply_to,'organizer@example.invalid');
 assert.match(sent[0].payload.subject,/स्वीकृत भएन/);
});

test('verification and application email use the selected language, with the original six digits',()=>{
 for(const [locale,otp,approved,supplement] of [
  ['zh','驗證碼','已核准','48 小時'],['en','verification code','approved','48 hours'],['ne','प्रमाणीकरण कोड','स्वीकृत','४८ घण्टा']
 ]){
  const code=verificationMail({locale,code:'012345',ref:'abcd1234',role:'member'});
  assert.ok(code.subject.includes(otp));assert.ok(code.text.includes('012345'));assert.ok(code.html.includes('012345'));
  assert.ok(reviewMail({locale,kind:'approved',applicationId:'TEST-ID'}).subject.includes(approved));
  const correction=reviewMail({locale,kind:'supplement',applicationId:'TEST-ID',deadline:Date.UTC(2026,11,2,12,15)/1000});
  assert.ok(correction.text.includes(supplement));
  assert.match(correction.text,/https:\/\/goldenhimalpalace\.com\/member\.html/);
  assert.ok(correction.text.includes(locale==='ne'?'१८:००':'18:00'));
 }
 assert.match(verificationMail({locale:'invalid',code:'012345',ref:'abcd1234',role:'member'}).subject,/verification code/);
});

test('review transitions queue one message per kind, safely retry, and keep the verified address encrypted',async t=>{
 const f=bulkFixture(3);t.after(()=>f.close());
 const {env,sqlite}=f;
 const now=Math.trunc(Date.now()/1000);
 sqlite.prepare('INSERT INTO e2e_test_application_approvals VALUES(?,?,?)').run(f.ids[1],'organizer',now);
 sqlite.exec(readFileSync(new URL('../backend/migrations/1020_member_review_mail_STAGING_ONLY.sql',import.meta.url),'utf8'));
 assert.equal(sqlite.prepare('SELECT count(*) n FROM e2e_member_review_mail').get().n,0,'no historical fan-out');
 Object.assign(env,{
  STAGING_APPLICATION_EMAIL_ENABLED:'true',STAGING_EMAIL_PROVIDER:'resend',STAGING_RESEND_API_KEY:'re_'+'x'.repeat(30),
  STAGING_RESEND_VERIFIED_DOMAIN:'mail.example.invalid',STAGING_FROM_EMAIL:'verify@mail.example.invalid'
 });
 const id=f.ids[2];
 await rememberVerifiedMailbox(env,'entrant-3',address,'ne');
 const saved=sqlite.prepare('SELECT * FROM e2e_member_mailboxes WHERE account_id=?').get('entrant-3');
 assert.equal(saved.locale,'ne');assert.ok(!saved.address_ciphertext.includes(address));
 sqlite.prepare('INSERT INTO e2e_test_video_supplements(application_id,requested_by,requested_at) VALUES(?,?,?)').run(id,'organizer',now);
 assert.equal(await reviewNoticeState(env,id,'supplement'),'queued');
 const requests=[];
 t.mock.method(globalThis,'fetch',async (_url,opts)=>{
  requests.push({key:new Headers(opts.headers).get('Idempotency-Key'),payload:opts.body});
  return requests.length===1?new Response(null,{status:503}):Response.json({id:'fictional-accepted'});
 });
 await drainReviewMail(env,now);
 assert.equal(await reviewNoticeState(env,id,'supplement'),'queued');
 const retryAt=sqlite.prepare("SELECT next_attempt_at FROM e2e_member_review_mail WHERE kind='supplement'").get().next_attempt_at;
 await Promise.all([drainReviewMail(env,retryAt),drainReviewMail(env,retryAt)]);
 assert.equal(await reviewNoticeState(env,id,'supplement'),'accepted');
 assert.deepEqual(requests[0],requests[1]);assert.equal(requests.length,2);
 assert.deepEqual(JSON.parse(requests[1].payload).to,[address]);
 assert.match(JSON.parse(requests[1].payload).subject,/४८/);
 sqlite.prepare('INSERT INTO e2e_test_application_approvals VALUES(?,?,?)').run(id,'organizer',retryAt);
 await drainReviewMail(env,retryAt);
 assert.equal(await reviewNoticeState(env,id,'approved'),'accepted');
 assert.match(JSON.parse(requests[2].payload).subject,/स्वीकृत/);
 sqlite.prepare('INSERT INTO e2e_test_video_supplements(application_id,requested_by,requested_at) VALUES(?,?,?)').run(f.ids[0],'organizer',now-172800);
 await drainReviewMail(env,now);
 assert.equal(await reviewNoticeState(env,f.ids[0],'supplement'),'expired');
 assert.equal(requests.length,3);
 const legacy=f.add(4);
 sqlite.exec('CREATE TABLE e2e_muse_audition_details(application_id TEXT,contact_email TEXT)');
 sqlite.prepare('INSERT INTO e2e_muse_audition_details VALUES(?,?)').run(legacy,'unverified-victim@example.invalid');
 sqlite.prepare('INSERT INTO e2e_test_application_approvals VALUES(?,?,?)').run(legacy,'organizer',retryAt);
 await drainReviewMail(env,retryAt);
 assert.equal(await reviewNoticeState(env,legacy,'approved'),'unavailable');
 assert.equal(requests.length,3);
});


test('the member OTP endpoint localizes the actual email and review sends only to the verified mailbox',async t=>{
 const {handleE2E}=await import('../backend/staging-e2e.js');
 const {sign}=await import('../backend/member-mail.js');
 const f=bulkFixture(3);t.after(()=>f.close());
 const {env,sqlite}=f;
 sqlite.exec(readFileSync(new URL('../backend/migrations/1020_member_review_mail_STAGING_ONLY.sql',import.meta.url),'utf8'));
 const inbox=[];
 Object.assign(env,{STAGING_APPLICATION_EMAIL_ENABLED:'true',STAGING_FROM_EMAIL:'mail@example.invalid',EMAIL:{send:async message=>inbox.push(message)}});
 env.STAGING_APPLICATION_REPLY_TO='organizer@example.invalid';
 const origin='https://example.invalid';
 const post=(path,body,cookie)=>handleE2E(new Request(origin+'/api/e2e/'+path,{method:'POST',body:JSON.stringify(body),
  headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})}}),env);
 let memberCookie;
 for(const [locale,phrase] of [['zh','驗證碼'],['en','verification code'],['ne','प्रमाणीकरण कोड']]){
  const result=await post('request-code',{email:'member@example.invalid',role:'member',locale});
  assert.equal(result.status,200,await result.clone().text());
  const {challenge_id}=await result.json();
  const message=inbox.at(-1);
  assert.ok(message.subject.includes(phrase));
  assert.equal(message.to,'member@example.invalid');
  assert.equal(message.replyTo,undefined);
  const code=message.text.match(/\b\d{6}\b/)[0];
  const verified=await post('verify-code',{challenge_id,code,locale});
  assert.equal(verified.status,200,await verified.clone().text());
  memberCookie=verified.headers.get('set-cookie').split(';')[0];
 }
 assert.equal(sqlite.prepare('SELECT locale FROM e2e_member_mailboxes WHERE account_id=?').get('member').locale,'ne');
 const id=f.ids[2];
 sqlite.prepare('UPDATE e2e_applications SET account_id=? WHERE id=?').run('member',id);
 sqlite.exec("CREATE TABLE e2e_muse_audition_details(application_id TEXT,contact_email TEXT);");
 sqlite.prepare('INSERT INTO e2e_muse_audition_details VALUES(?,?)').run(id,'unverified-alternate@example.invalid');
 const organizer='__Host-ghv-e2e='+await sign(env,'organizer');
 const reviewer='__Host-ghv-e2e='+await sign(env,'reviewer');
 assert.equal((await post('request-video-supplement',{application_id:id},reviewer)).status,403);
 const request=await post('request-video-supplement',{application_id:id},organizer);
 assert.equal(request.status,200,await request.clone().text());
 assert.equal((await request.json()).email_notification,'queued');
 assert.equal((await post('request-video-supplement',{application_id:id},organizer)).status,409);
 assert.equal((await post('approve-test-application',{application_id:id},organizer)).status,409);
 const delivery=[];
 Object.assign(env,{STAGING_EMAIL_PROVIDER:'resend',STAGING_RESEND_API_KEY:'re_'+'z'.repeat(30),STAGING_RESEND_VERIFIED_DOMAIN:'example.invalid'});
 t.mock.method(globalThis,'fetch',async (_url,opts)=>{
  delivery.push(JSON.parse(opts.body));
  return Response.json({id:'fictional-accepted-'+delivery.length});
 });
 await drainReviewMail(env);
 const correction=await post('submit-video-supplement',{application_id:id,demo_url:'https://youtu.be/TEST_CHANGE'},memberCookie);
 assert.equal(correction.status,200,await correction.clone().text());
 const approval=await post('approve-test-application',{application_id:id},organizer);
 assert.equal(approval.status,200,await approval.clone().text());
 assert.equal((await approval.json()).email_notification,'queued');
 await drainReviewMail(env);
 assert.equal((await (await post('approve-test-application',{application_id:id},organizer)).json()).email_notification,'accepted');
 assert.deepEqual(delivery.map(mail=>mail.to),[['member@example.invalid'],['member@example.invalid']]);
 assert.deepEqual(delivery.map(mail=>mail.from),['mail@example.invalid','mail@example.invalid']);
 assert.deepEqual(delivery.map(mail=>mail.reply_to),['organizer@example.invalid','organizer@example.invalid']);
 assert.match(delivery[0].subject,/४८/);assert.match(delivery[1].subject,/स्वीकृत/);
 sqlite.prepare('UPDATE e2e_accounts SET verified_at=NULL WHERE id=?').run('member');
 assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM e2e_member_mailboxes').get().n,0);
});
