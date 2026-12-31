// Golden Himal Voice launch window, Nepal standard time (UTC+05:45).
// The official 2027 entry database has NOT been provisioned. This module
// never pretends STAGING E2E_DB test writes are official entries.
//
// The "scheduled" mode stops accepting TEST applications; reaching January 1
// yields "awaiting_launch_approval", never silently turns test data into live.
// Actual official admissions require a separate audited release.
export const OFFICIAL_START_UTC=Date.parse('2026-12-31T16:00:00Z');       // 2027-01-01 00:00 Taiwan (UTC+08:00) Official Audition Opens
export const OFFICIAL_END_UTC=Date.parse('2027-01-31T18:15:00Z');         // 2027-02-01 00:00 Nepal (Audition Closes -> Judging)
export const ROUND1_START_UTC=Date.parse('2027-02-11T18:15:00Z');         // 2027-02-12 00:00 Nepal (Regional Round 1: 100->40)
export const SEMIFINAL_START_UTC=Date.parse('2027-03-04T18:15:00Z');      // 2027-03-05 00:00 Nepal (Regional Semi-Final: 40->20)
export const REGIONAL_FINAL_START_UTC=Date.parse('2027-03-11T18:15:00Z'); // 2027-03-12 00:00 Nepal (Regional Final PK: 20->10)
export const GRAND_FINAL_START_UTC=Date.parse('2027-04-13T18:15:00Z');    // 2027-04-14 00:00 Nepal (Quarterly Grand Final: Top 10)
export const SEASON_COMPLETE_UTC=Date.parse('2027-04-15T18:15:00Z');      // 2027-04-16 00:00 Nepal (Q1 2027 Complete)
const MODES=['testing','paused','scheduled','official'];

function resolveCompetitionStage(isOfficial,now){
 if(!isOfficial)return {competitionStage:'testing',nextMilestoneAt:new Date(OFFICIAL_START_UTC).toISOString()};
 if(now<OFFICIAL_START_UTC)return {competitionStage:'pre_launch',nextMilestoneAt:new Date(OFFICIAL_START_UTC).toISOString()};
 if(now<OFFICIAL_END_UTC)return {competitionStage:'audition_open',nextMilestoneAt:new Date(OFFICIAL_END_UTC).toISOString()};
 if(now<ROUND1_START_UTC)return {competitionStage:'audition_judging',nextMilestoneAt:new Date(ROUND1_START_UTC).toISOString()};
 if(now<SEMIFINAL_START_UTC)return {competitionStage:'round1_live',nextMilestoneAt:new Date(SEMIFINAL_START_UTC).toISOString()};
 if(now<REGIONAL_FINAL_START_UTC)return {competitionStage:'semifinal_live',nextMilestoneAt:new Date(REGIONAL_FINAL_START_UTC).toISOString()};
 if(now<GRAND_FINAL_START_UTC)return {competitionStage:'regional_final_live',nextMilestoneAt:new Date(GRAND_FINAL_START_UTC).toISOString()};
 if(now<SEASON_COMPLETE_UTC)return {competitionStage:'grand_final_live',nextMilestoneAt:new Date(SEASON_COMPLETE_UTC).toISOString()};
 return {competitionStage:'season_complete',nextMilestoneAt:null};
}

export function registrationWindow(env={},now=Date.now()){
 const requested=env.GHV_REGISTRATION_WINDOW_MODE;
 // Preserve current TEST behavior only when no mode was specified at all.
 // An operator typo must never accidentally reopen submissions.
 const mode=requested===undefined?'testing':MODES.includes(requested)?requested:'paused';
 if(!Number.isFinite(now))throw Error('registration_window_invalid_time');
 const within=now>=OFFICIAL_START_UTC&&now<OFFICIAL_END_UTC;
 const isOfficial=mode==='official';
 const phase=mode==='testing'?'testing'
  :mode==='paused'?'paused'
  :isOfficial?(now<OFFICIAL_START_UTC?'official_countdown':within?'official_open':'closed')
  :now<OFFICIAL_START_UTC?'countdown'
  :within?'awaiting_launch_approval':'closed';
 const officialOpen=isOfficial&&within;
 const {competitionStage,nextMilestoneAt}=resolveCompetitionStage(isOfficial,now);
 return {
  phase,mode,officialMode:isOfficial,competitionStage,nextMilestoneAt,serverNow:new Date(now).toISOString(),
  opensAt:new Date(OFFICIAL_START_UTC).toISOString(),
  closesAt:new Date(OFFICIAL_END_UTC).toISOString(),
  timeZone:'Asia/Kathmandu',
  testSubmissionsAllowed:mode==='testing'||officialOpen,
  officialSubmissionsAllowed:officialOpen,
  publicCountdownVisible:mode==='scheduled'||mode==='paused'||phase==='official_countdown',
  ...(env.STAGING_FRONTLINE_2027_AGE_ENABLED==='true'?{januaryEligibility:'age_18'}:{}),
  note:isOfficial
   ?(officialOpen?'Official 2027 January audition registration is open (Nepal time).':'Official 2027 competition lifecycle active (Nepal time).')
   :'Official opening requires approved real-registration backend deployment; countdown alone never opens TEST writes.'
 };
}
