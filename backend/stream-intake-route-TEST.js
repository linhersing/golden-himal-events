// Default-off, invite-only TEST endpoint. Do not set its flag before isolated D1,
// provider permission and end-to-end acceptance. No public signup or registration mutation.
import {makeStreamTestAdapter} from './stream-provider-TEST.js';
import {makeStreamIntentService} from './stream-intent-service-TEST.js';
import {makePrivateClipAdapter} from './stream-private-clip-v2-TEST.js';
import {makeV2Intake} from './stream-intake-v2-TEST.js';
import {reentryEnabled,reentrySchema,identityMatch,blocked,archiveRecycled,organizerRecycled} from './registration-reentry.js';
import {approvalRequired} from './test-application-approval.js';
import {videoSupplementsReady, openSupplementSlot} from './test-video-supplement.js';
import {resolveStreamBudgetSeconds} from './stream-source-v2-TEST.js';
export async function streamV2Schema(db){try{return Number((await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('e2e_stream_sources_v2_test','e2e_stream_receipts_v2_test')").first())?.n)===2}catch{return false}}
export function streamMemberAuthorized(env,actor){
 if(actor?.role!=='member')return false;
 if(env.STAGING_STREAM_OPEN_TO_ALL_MEMBERS==='true')return true;
 return Boolean(actor.email&&String(env.STAGING_STREAM_TEST_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean).includes(actor.email.toLowerCase()));
}
export async function streamSupplementSchema(db){
 try{return Boolean(await db.prepare("SELECT 1 FROM pragma_table_info('e2e_stream_sources_v2_test') WHERE name='supplement_application_id'").first());}catch{return false;}
}
export async function streamSupplementReady(env,actor){
 return await streamV2Ready(env,actor)&&await videoSupplementsReady(env,approvalRequired(env))&&await streamSupplementSchema(env.DB);
}
export async function streamV2Ready(env,actor){return env.STAGING_STREAM_V2_TEST_ENABLED==='true'&&await streamMemberReady(env,actor)&&await streamV2Schema(env.DB);}
export async function streamMemberReady(env,actor){
 if(env.STAGING_STREAM_INTAKE_TEST_ENABLED!=='true'||env.STAGING_STREAM_REGISTRATION_TEST_ENABLED!=='true'||!env.DB)return false;
 if(!streamMemberAuthorized(env,actor))return false;
 if(!makeStreamTestAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN}))return false;
 if(!/^customer-[a-z0-9]+\.cloudflarestream\.com$/.test(env.STAGING_STREAM_PLAYER_HOST||''))return false;
 try{const row=await env.DB.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('e2e_stream_intents_test','e2e_stream_receipts_test')").first();return Number(row?.n)===2;}catch{return false;}
}
export async function handleStreamTestIntake(request,env,actor,{json,deny,NOW,bodyJSON,registrationWindow,fiveDemoReady,fiveDemoRehearsal}){
 if(env.STAGING_STREAM_INTAKE_TEST_ENABLED!=='true'||!env.DB)return deny('stream_test_unavailable',503);
 if(!streamMemberAuthorized(env,actor))return deny('stream_test_invite_required',403);
 const provider=makeStreamTestAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN});
 if(!provider)return deny('stream_test_unavailable',503);
 const schema=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='e2e_stream_intents_test'").first();
 if(!schema)return deny('stream_test_unavailable',503);
 const body=await bodyJSON(request);
 if(!body||!['start','check','trim','preview','delete','list'].includes(body.action))return deny('invalid_stream_request',422);
 const supplementId=body.supplement_application_id??null;
 if(supplementId!==null&&(body.version!==2||typeof supplementId!=='string'||!supplementId||supplementId.length>100||!await streamSupplementReady(env,actor)))
  return deny('stream_test_unavailable',503);
 const authorizeSlot=async(a,round,position)=>{
  if(supplementId)return round==='2027-01'&&await openSupplementSlot(env.DB,a.id,supplementId,position,NOW());
  if(!registrationWindow(env).testSubmissionsAllowed)return false;
  if(!Number.isInteger(position)||position<1||position>5||round!=='2027-01')return false; // The normal registration uploader supports the January round.
  if(position>1&&(!await fiveDemoReady(env)||!fiveDemoRehearsal(env)))return false;
  if(reentryEnabled(env)){
   if(!await reentrySchema(env.DB)||await blocked(env.DB,round,await identityMatch(env.DB,env,a)))return false;
   if(registrationWindow(env).officialMode&&env.GHV_OFFICIAL_SINGLE_DB!=='true'){const legacy=env.TEST_REENTRY_DB;if(!legacy||!await reentrySchema(legacy)||await blocked(legacy,round,await identityMatch(legacy,env,a)))return false}
   return true;
  }
  const existing=await env.DB.prepare('SELECT id FROM e2e_applications WHERE account_id=? AND round_code=? LIMIT 1').bind(a.id,round).first();
  return !existing; // New application draft only; no overwrite of submitted work.
 };
 if(!supplementId&&body.action==='start'&&reentryEnabled(env)&&await authorizeSlot(actor,body.round_code,body.position)){
  const recycled=await env.DB.prepare(`SELECT p.id FROM e2e_applications p WHERE p.account_id=? AND p.round_code=? AND ${organizerRecycled('p')} LIMIT 1`).bind(actor.id,body.round_code).first();
  if(recycled){try{await env.DB.batch(await archiveRecycled(env.DB,actor.id,body.round_code,NOW(),crypto.randomUUID()))}catch{return deny('registration_reentry_unavailable',503)}}
 }
 const v2=await streamV2Ready(env,actor);
 if(body.version===2){
  if(!v2)return deny('stream_test_unavailable',503);
  const clipper=makePrivateClipAdapter({accountId:env.STAGING_STREAM_ACCOUNT_ID,apiToken:env.STAGING_STREAM_API_TOKEN});
  const service=makeV2Intake({db:env.DB,provider,clipper,authorizeSlot,clock:NOW,supplementId,supplementSchema:await streamSupplementSchema(env.DB),budgetLimitSeconds:resolveStreamBudgetSeconds(env)});
  if(body.action==='list'||body.action==='delete'){
   if(body.action==='delete'&&body.confirmed!==true)return deny('delete_confirmation_required',422);
   if(!supplementId&&body.action==='delete'&&reentryEnabled(env)&&typeof body.id==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(body.id)){
    const recycledBound=await env.DB.prepare(`SELECT p.id,p.round_code FROM e2e_stream_receipts_v2_test r JOIN e2e_applications p ON p.id=r.application_id WHERE r.source_id=? AND p.account_id=? AND ${organizerRecycled('p')} LIMIT 1`).bind(body.id,actor.id).first();
    if(recycledBound){
     try{await env.DB.batch(await archiveRecycled(env.DB,actor.id,recycledBound.round_code,NOW(),crypto.randomUUID()));return json({ok:true,id:body.id,state:'deleted',testOnly:true},200,{'Cache-Control':'no-store'});}
     catch{return deny('delete_pending',409);}
    }
   }
   const v=body.action==='list'?await service.list(actor,body.round_code):await service.remove(actor,body.id);
   return v.ok?json({...v,testOnly:true},200,{'Cache-Control':'no-store'}):deny(v.error,409);
  }
  if(body.action==='preview'){
   const v=await service.preview(actor,body.id);
   if(!v.ok)return deny(v.error,409);
   const host=env.STAGING_STREAM_PLAYER_HOST;
   if(!/^customer-[a-z0-9]+\.cloudflarestream\.com$/.test(host||''))return deny('preview_unavailable',503);
   return json({ok:true,id:body.id,kind:v.kind,durationSeconds:v.durationSeconds,previewURL:'https://'+host+'/'+v.token+'/iframe',testOnly:true},200,{'Cache-Control':'no-store'});
  }
  const result=body.action==='start'?await service.start(actor,body):body.action==='trim'?await service.trim(actor,body):await service.check(actor,body.id);
  if(!result.ok&&body.action==='start')console.warn(JSON.stringify({event:'stream_v2_start_rejected',stage:'start',reason:result.error}));
  return result.ok?json({...result,testOnly:true},200,{'Cache-Control':'no-store'}):deny(result.error,409);
 }
 if(['trim','preview','delete','list'].includes(body.action)||(v2&&body.action==='start'))return deny('stream_refresh_required',409);
 const service=makeStreamIntentService({db:env.DB,provider,enabled:true,authorizeSlot,clock:NOW});
 const result=body.action==='start'?await service.start(actor,{round:body.round_code,position:body.position,bytes:body.bytes,mime:body.mime}):await service.check(actor,body.id);
 if(!result.ok)return deny(result.error,['not_available','not_found'].includes(result.error)?403:['usage_unavailable','provider_reconciliation_required'].includes(result.error)?503:409);
 return json({...result,testOnly:true},200,{'Cache-Control':'no-store'});
}
