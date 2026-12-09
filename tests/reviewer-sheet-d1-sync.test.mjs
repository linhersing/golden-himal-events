import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bulkFixture} from './fixtures/registration-bulk.mjs';
import {syncReviewerSheetFromD1} from '../backend/reviewer-sheet-worker.js';

const origin='https://goldenhimalpalace.com';
const title='Golden Himal Voice｜評審作品總表 TEST ONLY';
const spreadsheetId='fictional_sheet_target';
const header=['Work key','Entry ID','Song #','Performer','Song','Original artist','Language','Round','Phase','Source','Video URL'];
const videoURL=id=>origin+'/api/e2e/google-form-video?application='+id+'&position=2';
function setup(t){
 const f=bulkFixture(4);
 t.after(f.close);
 for(const name of ['1027_google_form_video_STAGING_ONLY.sql','1028_reviewer_sheet_sync_STAGING_ONLY.sql'])
  f.sqlite.exec(readFileSync(new URL('../backend/migrations/'+name,import.meta.url),'utf8'));
 const [early,a,b,pending]=f.ids;
 for(const id of [early,a,b,pending]){
  f.sqlite.prepare("UPDATE e2e_applications SET stage_name='TEST Same name',song_title='TEST Song 1',payment_status='simulated_paid' WHERE id=?").run(id);
  if(id!==pending&&id!==early)f.sqlite.prepare('INSERT INTO e2e_test_application_approvals VALUES(?,?,1)').run(id,'organizer');
 }
 f.sqlite.prepare('UPDATE e2e_demo_2027_videos SET demo_url=? WHERE application_id=? AND position=2').run(videoURL(a),a);
 f.sqlite.prepare("INSERT INTO e2e_google_form_videos(account_id,round_code,position,code,created_at,form_response_id,drive_file_id,application_id) VALUES('entrant-2','2027-01',2,'test-code',1,'responseA','fileA',?)").run(a);
 const env={...f.env,E2E_DB:f.env.DB,GHV_REGISTRATION_WINDOW_MODE:'testing',STAGING_ONLINE_JUDGING_MODE:'all_stages_test',STAGING_REVIEWER_SHEET_SYNC_ENABLED:'true',
  STAGING_REVIEWER_SHEET_ID:spreadsheetId,STAGING_REVIEWER_SHEET_TAB_ID:'0',STAGING_REVIEWER_SHEET_TITLE:title,
  STAGING_SHEETS_OAUTH_CLIENT_ID:'fictional',STAGING_SHEETS_OAUTH_CLIENT_SECRET:'fictional',STAGING_SHEETS_OAUTH_REFRESH_TOKEN:'fictional'};
 let stored=[header],writes=0,failure, shared=false,visitors=[];
 const fetcher=async(url,options)=>{
  const path=new URL(url);
  if(path.hostname==='oauth2.googleapis.com')return Response.json({access_token:'fixture-token'});
  if(path.hostname==='www.googleapis.com')return Response.json({id:spreadsheetId,name:title,mimeType:'application/vnd.google-apps.spreadsheet',trashed:false,shared,permissions:[{type:'user',role:'owner',emailAddress:'goldenhimalpalace@gmail.com'},...visitors]});
  if(path.pathname.endsWith(':batchUpdate')){
   writes++;
   if(failure==='timeout')throw Error('response_lost');
   if(failure==='rejected')return Response.json({}, {status:429});
   const {requests:[{updateCells:{rows}}]}=JSON.parse(options.body);
   stored=rows.map(r=>r.values.map(v=>v.userEnteredValue.stringValue??v.userEnteredValue.numberValue));
   return Response.json({spreadsheetId,replies:[{}]});
  }
  if(path.searchParams.has('fields'))return Response.json({spreadsheetId,properties:{title},sheets:[{properties:{title:'Works',sheetId:0,sheetType:'GRID',gridProperties:{rowCount:20,columnCount:11}}}]});
  return Response.json({values:path.pathname.endsWith('A1%3AK1')?[header]:stored});
 };
 return {...f,env,early,a,b,pending,run:()=>syncReviewerSheetFromD1(env,fetcher),stored:()=>stored,writes:()=>writes,fail:mode=>{failure=mode},share:(allowed=[])=>{shared=true;visitors=allowed}};
}
test('sync uses the live reviewer roster and same work slot, clearing withdrawn or replaced rows',async t=>{
 const f=setup(t);
 assert.equal((await f.run()).workCount,6);
 assert.deepEqual(new Set(f.stored().slice(1).map(row=>row[1])),new Set([f.a,f.b]));
 const form=f.stored().find(row=>row[0]===f.a+':2');
 assert.deepEqual(form.slice(9),['Google Forms',videoURL(f.a)]);
 assert.equal(f.stored().find(row=>row[1]===f.b)[9],'External URL');
 f.sqlite.prepare("UPDATE e2e_applications SET status='withdrawn' WHERE id=?").run(f.b);
 f.sqlite.prepare("UPDATE e2e_demo_2027_videos SET demo_url='https://youtu.be/replacement' WHERE application_id=? AND position=2").run(f.a);
 assert.equal((await f.run()).workCount,5);
 assert.equal(f.stored().find(row=>row[0]===f.a+':2')[9],'External URL');
 assert.equal(f.stored().some(row=>row[1]===f.b),false);
});
test('owner-only sheet sync refuses wrong receipt ownership and a shared sheet',async t=>{
 const f=setup(t);
 f.sqlite.prepare("UPDATE e2e_google_form_videos SET account_id='entrant-3' WHERE application_id=?").run(f.a);
 await assert.rejects(f.run(),/invalid_receipt/);
 assert.equal(f.writes(),0);
 f.sqlite.prepare("UPDATE e2e_google_form_videos SET account_id='entrant-2' WHERE application_id=?").run(f.a);
 f.share();
 await assert.rejects(f.run(),/test_sheet_privacy_mismatch/);
 assert.equal(f.writes(),0);
});
test('overlap cannot write twice and an unconfirmed write keeps later runs stopped',async t=>{
 const f=setup(t);
 const runs=await Promise.all([f.run(),f.run()]);
 assert.equal(runs.filter(r=>r.ok).length,1);
 assert.equal(f.writes(),1);
 f.fail('rejected');
 await assert.rejects(f.run(),/sheet_api_failed/);
 f.fail('timeout');
 await assert.rejects(f.run(),/response_lost/);
 f.fail(undefined);
 assert.equal((await f.run()).state,'locked');
 assert.equal(f.writes(),3);
 f.env.GHV_REGISTRATION_WINDOW_MODE='paused';
 assert.equal((await f.run()).state,'disabled');
});

test('a Golden sheet can be synced with exactly the explicitly invited read-only reviewers',async t=>{
 const f=setup(t);
 f.env.STAGING_REVIEWER_SHEET_VIEWERS='reviewer@example.invalid';
 f.share([{type:'user',role:'reader',emailAddress:'reviewer@example.invalid'}]);
 assert.equal((await f.run()).ok,true);
 assert.equal(f.writes(),1);
 f.share([{type:'user',role:'writer',emailAddress:'reviewer@example.invalid'}]);
 await assert.rejects(f.run(),/test_sheet_privacy_mismatch/);
 f.env.STAGING_REVIEWER_SHEET_VIEWERS='not-invited@example.invalid';
 f.share([{type:'user',role:'reader',emailAddress:'not-invited@example.invalid'}]);
 await assert.rejects(f.run(),/sheet_viewer_not_invited/);
 assert.equal(f.writes(),1);
});