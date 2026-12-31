import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registrationWindow,OFFICIAL_START_UTC,OFFICIAL_END_UTC} from '../backend/registration-window.js';
import {handleE2E} from '../backend/staging-e2e.js';

const state=(mode,at)=>registrationWindow({GHV_REGISTRATION_WINDOW_MODE:mode},Date.parse(at));
test('schedule opens at Taiwan 2027-01-01 00:00 and closes at Nepal 2027-02-01 00:00',()=>{
 assert.equal(new Date(OFFICIAL_START_UTC).toISOString(),'2026-12-31T16:00:00.000Z');
 assert.equal(new Date(OFFICIAL_END_UTC).toISOString(),'2027-01-31T18:15:00.000Z');
 assert.equal(OFFICIAL_END_UTC-OFFICIAL_START_UTC,31*86400000+2.25*3600000);
 assert.equal(state('scheduled','2026-12-31T15:59:59.999Z').phase,'countdown');
 assert.equal(state('scheduled','2026-12-31T16:00:00Z').phase,'awaiting_launch_approval');
 assert.equal(state('scheduled','2027-01-31T18:14:59.999Z').phase,'awaiting_launch_approval');
 assert.equal(state('scheduled','2027-01-31T18:15:00Z').phase,'closed');
});
test('TEST is explicit; operator can freeze immediately after acceptance',()=>{
 const testState=state('testing','2026-11-23T12:00:00Z');
 assert.equal(testState.phase,'testing');
 assert.equal(testState.testSubmissionsAllowed,true);
 assert.equal(testState.officialSubmissionsAllowed,false);
 for(const mode of ['paused','scheduled']){
  for(const date of ['2026-11-30T12:00:00Z','2026-12-31T18:15:00Z','2027-01-31T18:15:00Z']){
   const window=state(mode,date);
   assert.equal(window.testSubmissionsAllowed,false);
   assert.equal(window.officialSubmissionsAllowed,false);
   assert.equal(window.timeZone,'Asia/Kathmandu');
  }
 }
});
test('unknown mode is not mistaken for official mode',()=>{
 const s=registrationWindow({GHV_REGISTRATION_WINDOW_MODE:'live'});
 assert.equal(s.phase,'paused');
 assert.equal(s.officialSubmissionsAllowed,false);
 assert.throws(()=>registrationWindow({},NaN),/invalid_time/);
});
test('public endpoint accurately exposes safe countdown without database reads or applicant PII',async()=>{
 const req=new Request('https://goldenhimalpalace.com/api/e2e/registration-window');
 const env={STAGING_E2E_ENABLED:'true',STAGING_IDENTITY_SECRET:'x'.repeat(32),STAGING_PASSWORD_SIGNUP_ENABLED:'true',GHV_REGISTRATION_WINDOW_MODE:'scheduled',DB:{}};
 const response=await handleE2E(req,env);
 assert.equal(response.status,200);
 assert.equal(response.headers.get('cache-control'),'no-store');
 const data=await response.json();
 assert.equal(data.ok,true);
 assert.equal(data.timeZone,'Asia/Kathmandu');
 assert.equal(data.officialSubmissionsAllowed,false);
 assert.equal(data.testSubmissionsAllowed,false);
 assert.equal(data.opensAt,'2026-12-31T16:00:00.000Z');
 assert.doesNotMatch(JSON.stringify(data),/account_id|email|phone|token|password/i);
});
test('TEST submit, signup and state API have server-side gate (not merely a disabled button)',()=>{
 const code=readFileSync(new URL('../backend/staging-e2e.js',import.meta.url),'utf8');
 const submit=code.slice(code.indexOf('async function submitApplication'),code.indexOf('async function updateApplication'));
 assert.match(submit,/if\(!registrationWindow\(env\)\.testSubmissionsAllowed\)return deny\('registration_window_closed',403\);/);
 assert.ok(submit.indexOf('registration_window_closed')<submit.indexOf('INSERT INTO e2e_applications'));
 const signup=code.slice(code.indexOf('async function requestCode'),code.indexOf('async function verifyCode'));
 assert.match(signup,/!registrationWindow\(env\)\.testSubmissionsAllowed/);
 assert.match(code,/pathname==='\/api\/e2e\/registration-window'/);
});
test('all public entry countdown text has 3 locales and guard against interpreting count as admission',()=>{
 const ui=readFileSync(new URL('../public/registration-window-ui.js',import.meta.url),'utf8');
 for(const locale of ['zh:','en:','ne:'])assert.ok(ui.includes(locale));
 assert.ok(ui.includes('info.testSubmissionsAllowed'));
 assert.ok(ui.includes("awaiting_launch_approval"));
 const html=readFileSync(new URL('../public/member.html',import.meta.url),'utf8');
 assert.match(html,/id="ghv-entry-window"/);
 assert.match(html,/registration-window-ui\.js/);
});

test('official mode counts down before Jan 1 Taiwan 00:00, opens automatically until Jan 31 NPT, and closes Feb 1 NPT',()=>{
 const pre=state('official','2026-12-31T15:59:59.999Z');
 assert.equal(pre.phase,'official_countdown');
 assert.equal(pre.officialMode,true);
 assert.equal(pre.testSubmissionsAllowed,false);
 assert.equal(pre.officialSubmissionsAllowed,false);
 assert.equal(pre.publicCountdownVisible,true);

 const openStart=state('official','2026-12-31T16:00:00.000Z');
 assert.equal(openStart.phase,'official_open');
 assert.equal(openStart.officialMode,true);
 assert.equal(openStart.testSubmissionsAllowed,true);
 assert.equal(openStart.officialSubmissionsAllowed,true);
 assert.equal(openStart.publicCountdownVisible,false);

 const openEnd=state('official','2027-01-31T18:14:59.999Z');
 assert.equal(openEnd.phase,'official_open');
 assert.equal(openEnd.officialSubmissionsAllowed,true);

 const closed=state('official','2027-01-31T18:15:00.000Z');
 assert.equal(closed.phase,'closed');
 assert.equal(closed.officialMode,true);
 assert.equal(closed.competitionStage,'audition_judging');
 assert.equal(closed.testSubmissionsAllowed,false);
 assert.equal(closed.officialSubmissionsAllowed,false);
});

test('official mode automatically tracks all 2027 V21 competition milestones',()=>{
 const cases=[
  ['2026-12-31T15:59:59.999Z','pre_launch','2026-12-31T16:00:00.000Z'],
  ['2026-12-31T16:00:00.000Z','audition_open','2027-01-31T18:15:00.000Z'],
  ['2027-01-31T18:15:00.000Z','audition_judging','2027-02-11T18:15:00.000Z'],
  ['2027-02-11T18:15:00.000Z','round1_live','2027-03-04T18:15:00.000Z'],
  ['2027-03-04T18:15:00.000Z','semifinal_live','2027-03-11T18:15:00.000Z'],
  ['2027-03-11T18:15:00.000Z','regional_final_live','2027-04-13T18:15:00.000Z'],
  ['2027-04-13T18:15:00.000Z','grand_final_live','2027-04-15T18:15:00.000Z'],
  ['2027-04-15T18:15:00.000Z','season_complete',null]
 ];
 for(const [iso,expectedStage,expectedNext] of cases){
  const s=state('official',iso);
  assert.equal(s.competitionStage,expectedStage,'stage at '+iso);
  assert.equal(s.nextMilestoneAt,expectedNext,'next milestone at '+iso);
 }
 const testingState=state('testing','2026-12-19T12:00:00.000Z');
 assert.equal(testingState.competitionStage,'testing');
});

test('officialCopy separates demoMultiEnabled/demoMultiPending and staff-locale covers recycle/restore copy',()=>{
 const ui=readFileSync(new URL('../public/registration-window-ui.js',import.meta.url),'utf8');
 assert.equal((ui.match(/demoMultiEnabled:/g)||[]).length,3,'demoMultiEnabled in zh/en/ne');
 assert.equal((ui.match(/demoMultiPending:/g)||[]).length,3,'demoMultiPending in zh/en/ne');
 const staff=readFileSync(new URL('../public/staff-locale.js',import.meta.url),'utf8');
 for(const key of [
  '已更新',
  '已有評分或晉級；仍可移到資源回收桶（可還原）',
  '已有評分或晉級。內容已鎖定不可編輯，但仍可移到資源回收桶（可還原）。',
  '此選手已有評分、晉級或自行棄權紀錄；仍會移到資源回收桶，可還原。',
  '此選手已有評分、晉級或自行棄權紀錄；確認還原到主要名單？'
 ]){
  assert.ok(staff.includes(`"${key}":[`),'staff-locale missing '+key);
 }
});


