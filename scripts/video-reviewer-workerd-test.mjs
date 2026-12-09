import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {isolatedStaffRuntime} from '../tests/fixtures/staff-workerd.mjs';
import {syncReviewerSheetFromD1} from '../backend/reviewer-sheet-worker.js';

const origin='https://goldenhimalpalace.com';
const title='Golden Himal Voice | Reviewer Works TEST ONLY';
const spreadsheetId='fictional_workerd_sheet';
const header=['Work key','Entry ID','Song #','Performer','Song','Original artist','Language','Round','Phase','Source','Video URL'];
const googleBindings={
 STAGING_GOOGLE_FORM_VIDEO_ENABLED:'true',STAGING_GOOGLE_FORM_ID:'test_form',
 STAGING_GOOGLE_FORM_URL:'https://docs.google.com/forms/d/e/TEST_ONLY/viewform',STAGING_GOOGLE_FORM_CODE_ENTRY:'entry.12345',
 STAGING_GOOGLE_FORM_CODE_QUESTION:'q-code',STAGING_GOOGLE_FORM_VIDEO_QUESTION:'q-video',STAGING_GOOGLE_FORM_DRIVE_FOLDER:'test-folder',
 STAGING_FORM_OAUTH_CLIENT_ID:'fictional',STAGING_FORM_OAUTH_CLIENT_SECRET:'fictional',STAGING_FORM_OAUTH_REFRESH_TOKEN:'fictional',
};
const sheetBindings={
 GHV_REGISTRATION_WINDOW_MODE:'testing',STAGING_E2E_ENABLED:'true',STAGING_TEST_APPROVAL_ENABLED:'true',
 STAGING_SUBMISSION_MODE:'links',STAGING_FIVE_DEMO_REHEARSAL:'true',STAGING_REVIEWER_SHEET_SYNC_ENABLED:'true',
 STAGING_REVIEWER_SHEET_ID:spreadsheetId,STAGING_REVIEWER_SHEET_TAB_ID:'0',STAGING_REVIEWER_SHEET_TITLE:title,
 STAGING_SHEETS_OAUTH_CLIENT_ID:'fictional',STAGING_SHEETS_OAUTH_CLIENT_SECRET:'fictional',STAGING_SHEETS_OAUTH_REFRESH_TOKEN:'fictional',
};
const contents='fictional private video payload';
let responses=[],works=[header],redirectOauth=false;
const externalCalls=[];
const provider=async (input,options)=>{
 const url=new URL(typeof input==='string'?input:input.url);
 externalCalls.push(url.hostname);
 if(url.hostname==='oauth2.googleapis.com')return redirectOauth
  ?new Response(null,{status:302,headers:{Location:'https://redirect.example.invalid/'}})
  :Response.json({access_token:'fixture-token'});
 if(url.hostname==='forms.googleapis.com')return Response.json({responses});
 if(url.hostname==='www.googleapis.com'&&url.pathname.endsWith('/file-a')){
  if(url.searchParams.has('alt'))return new Response(contents);
  return Response.json({id:'file-a',mimeType:'video/mp4',size:String(contents.length),parents:['test-folder'],
   trashed:false,shared:false,permissions:[{type:'user',role:'owner',emailAddress:'goldenhimalpalace@gmail.com'}],videoMediaMetadata:{durationMillis:'74000'}});
 }
 if(url.hostname==='www.googleapis.com'&&url.pathname.endsWith('/'+spreadsheetId))
  return Response.json({id:spreadsheetId,name:title,mimeType:'application/vnd.google-apps.spreadsheet',trashed:false,shared:false,
   permissions:[{type:'user',role:'owner',emailAddress:'goldenhimalpalace@gmail.com'}]});
 if(url.hostname==='sheets.googleapis.com'){
  if(url.pathname.endsWith(':batchUpdate')){
   const {requests:[{updateCells:{rows}}]}=JSON.parse(options.body);
   works=rows.map(row=>row.values.map(v=>v.userEnteredValue.stringValue??v.userEnteredValue.numberValue));
   return Response.json({spreadsheetId,replies:[{}]});
  }
  if(url.searchParams.has('fields'))return Response.json({spreadsheetId,properties:{title},sheets:[{properties:{sheetId:0,title:'Works',sheetType:'GRID',gridProperties:{rowCount:60,columnCount:11}}}]});
  return Response.json({values:url.pathname.endsWith('A1%3AK1')?[header]:works});
 }
 return new Response(null,{status:403});
};
const runtime=await isolatedStaffRuntime(process.cwd(),process.argv[2],undefined,{
 publicMemberCount:2,age:true,requestOrigin:origin,googleBindings,externalProvider:provider,
});
const sheet=()=>syncReviewerSheetFromD1({...sheetBindings,E2E_DB:runtime.db},provider);
const pathFor=(id,position)=>'/api/e2e/google-form-video?application='+id+'&position='+position;
const api=(role,path,body)=>runtime.fetchFor(role,'/api/e2e/'+path,body);
const roleA='public-member',roleB='public-member-1';
const song=(title,demo_url)=>({song_title:title,original_artist:'TEST Artist',song_language:'Nepali',demo_url});
const ext=song('TEST Song 1','https://youtu.be/TEST_EXT_ONE');
const form=song('TEST Song 2','');
const other=song('TEST Song 1','https://www.tiktok.com/@test/video/100');
const payload=demos=>({
 ...demos[0],demo_entries:demos,round_code:'2027-01',competition_region:'A',province:'lumbini',
 location_detail:'TEST Municipality',location_basis:'residence',stage_name:'TEST Same Name',song_key:'Unknown',
 birth_date:'2000-01-01',full_name:'TEST Fictional Name',contact_phone:'+977 9800000000',
 contact_email:'test-synthetic@example.invalid',contact_handle:'TEST Contact',city:'TEST City',street_address:'TEST Tol',
 educational_background:'TEST Background',short_description:'TEST Description',musical_training:'TEST Training',
 no_exclusive_contract:true,nonreligious_song_ack:true,video_confirmed:true,
});

try{
 const start={action:'start',round_code:'2027-01',position:2};
 const created=await api(roleA,'google-form-video',start);assert.equal(created.status,200,JSON.stringify(created.data));
 const code=new URL(created.data.upload_url).searchParams.get('entry.12345');
 redirectOauth=true;
 assert.equal((await api(roleA,'google-form-video',{...start,action:'check'})).status,503);
 assert.deepEqual(externalCalls,['oauth2.googleapis.com']);
 redirectOauth=false;
 await runtime.db.prepare('UPDATE e2e_google_form_videos SET next_check_at=0').run();
 const waiting=await api(roleA,'google-form-video',{...start,action:'check'});
 assert.equal(waiting.status,200,JSON.stringify({response:waiting.data,externalCalls}));
 assert.equal(waiting.data.received,false);
 assert.equal((await api(roleB,'applications',payload([ext,form]))).status,422);
 responses=[{responseId:'response-a',createTime:new Date().toISOString(),answers:{
  'q-code':{textAnswers:{answers:[{value:code}]}},'q-video':{fileUploadAnswers:{answers:[{fileId:'file-a',mimeType:'video/mp4'}]}},
 }}];
 await runtime.db.prepare('UPDATE e2e_google_form_videos SET next_check_at=0').run();
 assert.equal((await api(roleA,'google-form-video',{...start,action:'check'})).data.received,true);
 const results=await Promise.all([api(roleA,'applications',payload([ext,form])),api(roleB,'applications',payload([other]))]);
 for(const result of results)assert.equal(result.status,201,JSON.stringify(result.data));
 const [a,b]=results.map(result=>result.data.application_id);
 assert.notEqual(a,b);
 assert.equal((await api(roleA,'applications',payload([ext,form]))).status,409);
 const mine=(await api(roleA,'applications')).data.applications;
 assert.deepEqual(mine.map(row=>row.id),[a]);
 assert.deepEqual(mine[0].demo_entries.map(row=>row.demo_url),[ext.demo_url,origin+pathFor(a,2)]);
 assert.equal((await runtime.db.prepare('SELECT COUNT(*) AS n FROM e2e_google_form_videos WHERE application_id=? AND position=2').bind(a).first()).n,1);
 assert.equal((await api('guest','google-form-video?application='+a+'&position=2')).status,401);
 assert.equal((await api(roleB,'google-form-video?application='+a+'&position=2')).status,404);
 assert.equal((await api('reviewer','google-form-video?application='+a+'&position=2')).status,404);
 assert.equal(await (await runtime.requestFor('organizer',pathFor(a,2))).text(),contents);
 const organizer=(await api('organizer','organizer-queue?view=workbench')).data.applications;
 assert.equal(organizer.filter(row=>[a,b].includes(row.id)).length,2);
 const requested=await api('organizer','request-video-supplement',{application_id:b});
 assert.equal(requested.status,200,JSON.stringify(requested.data));
 const correction=await runtime.db.prepare('SELECT requested_at FROM e2e_test_video_supplements WHERE application_id=?').bind(b).first();
 assert.equal(requested.data.deadline-correction.requested_at,48*60*60);
 assert.equal((await api('organizer','approve-test-application',{application_id:b})).status,409);
 assert.equal((await api(roleB,'submit-video-supplement',{application_id:b,demo_url:origin+pathFor(a,2)})).status,422);
 const fixedURL='https://youtu.be/TEST_CORRECTED_B';
 assert.equal((await api(roleA,'submit-video-supplement',{application_id:b,demo_url:fixedURL})).status,409);
 assert.equal((await api(roleB,'submit-video-supplement',{application_id:b,demo_url:fixedURL})).status,200);
 const corrected=await runtime.db.prepare('SELECT demo_url FROM e2e_demo_2027_videos WHERE application_id=? AND position=1').bind(b).first();
 assert.equal(corrected.demo_url,fixedURL);
 for(const id of [a,b])assert.equal((await api('organizer','approve-test-application',{application_id:id})).status,200);
 assert.equal((await api('reviewer','reviewer-queue?view=workbench')).data.queue.some(row=>row.id===a),false);
 assert.equal((await api('reviewer','january-video-score',{application_id:a,position:2,no_conflict:true,technique:40,interpretation:30})).status,403);
 assert.equal((await api(roleA,'mock-payment',{application_id:a})).status,404);
 // Seed a completed offline handoff and fake payment state only in the disposable database.
 for(const id of [a,b]){
  await runtime.db.prepare("UPDATE e2e_applications SET phase='qualifier' WHERE id=?").bind(id).run();
  await runtime.db.prepare("UPDATE e2e_applications SET phase='final',status='shortlisted',payment_status='simulated_paid' WHERE id=?").bind(id).run();
 }
 const reviewed=(await api('reviewer','reviewer-queue?view=workbench')).data.queue.find(row=>row.id===a);
 assert.equal(reviewed.demo_entries.length,2);
 assert.equal(await (await runtime.requestFor('reviewer',pathFor(a,2))).text(),contents);
 const one={application_id:a,phase:'final',technique:38,interpretation:28,stage_presence:16,appearance:9,no_conflict:true};
 const graded=await api('reviewer','score',one);assert.equal(graded.status,200,JSON.stringify(graded.data));assert.equal(graded.data.score,91);
 assert.equal((await api('reviewer','score',one)).status,409);
 assert.equal((await api('reviewer-two','reviewer-queue?view=workbench')).data.queue.find(row=>row.id===a).live_technique,null);
 assert.equal((await runtime.db.prepare('SELECT technique+interpretation+stage_presence+appearance AS total FROM e2e_live_scores WHERE application_id=?').bind(a).first()).total,91);
 const before=await sheet();assert(before.ok);
 assert.deepEqual(works.filter(row=>[a,b].includes(row[1])).map(row=>[row[1],row[2],row[9]]).sort(),[[a,1,'External URL'],[a,2,'Google Forms'],[b,1,'External URL']].sort());
 assert.equal((await api(roleA,'withdraw-entry',{application_id:a})).status,200);
 assert.equal((await api('reviewer','google-form-video?application='+a+'&position=2')).status,404);
 const after=await sheet();assert(after.ok);assert.equal(after.workCount,before.workCount-2);
 assert.equal(works.some(row=>row[1]===a),false);
 assert.equal(works.some(row=>row[1]===b),true);
 assert.equal((await runtime.db.prepare('SELECT COUNT(*) AS n FROM e2e_live_scores WHERE application_id=?').bind(a).first()).n,1);
 const evidence={status:'PASS',runtime:'Cloudflare workerd and disposable D1',google:'simulated Forms, Drive and Sheets API responses',
  twoSameNameEntries:true,mixedSourcesStored:true,registrationReadBack:true,duplicateBlocked:true,memberAndGuestIsolation:true,
  organizerApprovedBoth:true,supplement48HoursAndOwnership:true,redirectNotFollowed:true,earlierOnlineGradingClosed:true,finalTestReadBack:91,otherReviewerScorePrivate:true,privatePlayback:true,
  sheetReadBack:true,withdrawalRemovesTwoWorks:true,preservedScoreHistory:true,officialPaymentRouteClosed:true};
 if(process.argv[3])await writeFile(process.argv[3],JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify(evidence,null,2));
}finally{await runtime.close()}
