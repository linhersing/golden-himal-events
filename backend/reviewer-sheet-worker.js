import {syncReviewerSheetTEST} from './reviewer-sheet-sync-TEST.mjs';
import {judgingPhaseGuard} from './online-judging-policy.js';
import {hasTestApproval,reviewablePaymentSQL} from './test-application-approval.js';
import {validPerformanceLink} from '../public/performance-link.js';
import {fiveDemoReady,fiveDemoRehearsal} from './demo-five-2027.js';

const origin='https://goldenhimalpalace.com';
const rowLimit=2000;
const lockTable='e2e_reviewer_sheet_writer';
const emails=value=>String(value||'').split(',').map(email=>email.trim().toLowerCase()).filter(Boolean);

async function loadReviewerSnapshot(env){
 const freeJanuary=fiveDemoRehearsal(env)&&await fiveDemoReady(env);
 // One D1 SELECT supplies both the eligible roster and its current per-song receipts.
 const {results}=await env.DB.prepare(`
  SELECT p.id,p.stage_name,p.song_title,p.original_artist,p.song_language,p.demo_url,p.round_code,p.phase,p.status,
   (SELECT json_group_array(json_object('position',d.position,'song_title',d.song_title,
    'original_artist',d.original_artist,'song_language',d.song_language,'demo_url',d.demo_url))
    FROM e2e_demo_2027_videos d WHERE d.application_id=p.id) AS songs_json,
   (SELECT json_group_array(json_object('application_id',v.application_id,'position',v.position,
    'drive_file_id',v.drive_file_id,'form_response_id',v.form_response_id,
    'owner_verified',v.account_id=p.account_id AND v.round_code=p.round_code))
    FROM e2e_google_form_videos v LEFT JOIN e2e_demo_2027_videos d
      ON d.application_id=p.id AND d.position=v.position
    WHERE v.application_id=p.id AND COALESCE(d.demo_url,CASE WHEN v.position=1 THEN p.demo_url END)
      =?||'/api/e2e/google-form-video?application='||p.id||'&position='||v.position) AS receipts_json
  FROM e2e_applications p
  WHERE ${reviewablePaymentSQL(freeJanuary)} AND ${hasTestApproval('p')}
    AND length(trim(p.demo_url))>0 AND p.status NOT IN ('withdrawn','rejected')${judgingPhaseGuard(env)}
  ORDER BY p.id LIMIT ${rowLimit+1}`).bind(origin).all();
 if(!Array.isArray(results)||results.length>rowLimit)throw Error('reviewer_snapshot_limit');
 const receipts=[];
 const entries=results.map(({songs_json,receipts_json,...entry})=>{
  for(const r of JSON.parse(receipts_json))receipts.push({...r,owner_verified:r.owner_verified===1});
  return {...entry,demo_entries:JSON.parse(songs_json)};
 });
 return {completeSnapshot:true,entries,receipts};
}

export async function syncReviewerSheetFromD1(env,send=fetch){
 if(env.STAGING_REVIEWER_SHEET_SYNC_ENABLED!=='true'||env.GHV_REGISTRATION_WINDOW_MODE!=='testing'||
    env.STAGING_E2E_ENABLED!=='true'||env.STAGING_TEST_APPROVAL_ENABLED!=='true'||
    env.STAGING_SUBMISSION_MODE!=='links')return {state:'disabled'};
 const db=env.E2E_DB;
 const tabId=env.STAGING_REVIEWER_SHEET_TAB_ID;
 if(!db||!/^\d{1,10}$/.test(tabId||'')||[
  env.STAGING_SHEETS_OAUTH_CLIENT_ID,env.STAGING_SHEETS_OAUTH_CLIENT_SECRET,env.STAGING_SHEETS_OAUTH_REFRESH_TOKEN
 ].some(value=>!value))throw Error('sheet_config_unavailable');
 const viewers=emails(env.STAGING_REVIEWER_SHEET_VIEWERS);
 const invited=new Set([...emails(env.STAGING_REVIEWER_EMAILS),...emails(env.STAGING_ORGANIZER_EMAILS)]);
 if(viewers.some(email=>!invited.has(email)))throw Error('sheet_viewer_not_invited');
 const token=crypto.randomUUID();
 const acquired=await db.prepare(`INSERT INTO ${lockTable}(id,token,locked_at) VALUES(1,?,?)
   ON CONFLICT(id) DO NOTHING`).bind(token,Math.floor(Date.now()/1000)).run();
 if(acquired.meta?.changes!==1)return {state:'locked'};
 let unconfirmedWrite=false;
 const fetcher=async (url,options)=>{
  const writes=options.method==='POST'&&url.endsWith(':batchUpdate');
  if(writes)unconfirmedWrite=true;
  const response=await send(url,{...options,signal:AbortSignal.timeout(15000)});
  if(writes&&(response.ok||(response.status>=400&&response.status<500&&response.status!==408)))unconfirmedWrite=false;
  return response;
 };
 try{
  const response=await fetcher('https://oauth2.googleapis.com/token',{
   method:'POST',redirect:'manual',body:new URLSearchParams({
    client_id:env.STAGING_SHEETS_OAUTH_CLIENT_ID,
    client_secret:env.STAGING_SHEETS_OAUTH_CLIENT_SECRET,
    refresh_token:env.STAGING_SHEETS_OAUTH_REFRESH_TOKEN,
    grant_type:'refresh_token',
   }),
  });
  if(!response.ok)throw Error('sheet_token_unavailable');
  const {access_token:accessToken}=await response.json();
  return await syncReviewerSheetTEST({
   enabled:true,spreadsheetId:env.STAGING_REVIEWER_SHEET_ID,sheetId:Number(tabId),
   expectedTitle:env.STAGING_REVIEWER_SHEET_TITLE,expectedOwnerEmail:'goldenhimalpalace@gmail.com',
   expectedViewers:[...new Set(viewers)],accessToken,fetcher,withExclusiveSync:operation=>operation(),
   loadAuthorizedSnapshot:()=>loadReviewerSnapshot({...env,DB:db}),validLink:validPerformanceLink,
  });
 }finally{
  // If Google may still apply an unconfirmed write, leave the lock for reconciliation.
  // A retry must never allow an older snapshot to overwrite a later one.
  if(!unconfirmedWrite)await db.prepare(`DELETE FROM ${lockTable} WHERE id=1 AND token=?`).bind(token).run();
 }
}
