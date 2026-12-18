// Golden Himal Voice launch window, Nepal standard time (UTC+05:45).
// The official 2027 entry database has NOT been provisioned. This module
// never pretends STAGING E2E_DB test writes are official entries.
//
// The "scheduled" mode stops accepting TEST applications; reaching January 1
// yields "awaiting_launch_approval", never silently turns test data into live.
// Actual official admissions require a separate audited release.
export const OFFICIAL_START_UTC=Date.parse('2026-12-31T18:15:00Z'); // 2027-01-01 00:00 Nepal
export const OFFICIAL_END_UTC=Date.parse('2027-01-31T18:15:00Z');   // 2027-02-01 00:00 Nepal
const MODES=['testing','paused','scheduled','official'];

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
 return {
  phase,mode,officialMode:isOfficial,serverNow:new Date(now).toISOString(),
  opensAt:new Date(OFFICIAL_START_UTC).toISOString(),
  closesAt:new Date(OFFICIAL_END_UTC).toISOString(),
  timeZone:'Asia/Kathmandu',
  testSubmissionsAllowed:mode==='testing'||officialOpen,
  officialSubmissionsAllowed:officialOpen,
  publicCountdownVisible:mode==='scheduled'||mode==='paused'||phase==='official_countdown',
  ...(env.STAGING_FRONTLINE_2027_AGE_ENABLED==='true'?{januaryEligibility:'age_18'}:{}),
  note:isOfficial
   ?(officialOpen?'Official 2027 January audition registration is open (Nepal time).':'Official 2027 registration opens January 1, 2027 at 00:00 Nepal time.')
   :'Official opening requires approved real-registration backend deployment; countdown alone never opens TEST writes.'
 };
}
