// V2 development only. Do not use until durable source/clip reservations and reconciliation exist.
export const SOURCE_POLICY=Object.freeze({maxBytes:1_000_000_000,maxSourceSeconds:120,minFinalSeconds:60,maxFinalSeconds:90,reserveSeconds:390,pilotBudgetSeconds:6000});
const types=Object.freeze({mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',qt:'video/quicktime',mkv:'video/x-matroska',avi:'video/x-msvideo',flv:'video/x-flv',ts:'video/mp2t',mts:'video/mp2t',m2ts:'video/mp2t',mpg:'video/mpeg',mpeg:'video/mpeg',vob:'video/mpeg',mxf:'application/mxf',lxf:'application/octet-stream',gxf:'application/octet-stream','3gp':'video/3gpp',webm:'video/webm'});
export const SOURCE_ACCEPT='video/*,'+Object.keys(types).map(ext=>'.'+ext).join(',');
const fail=error=>({ok:false,error});
// Extension/MIME are routing hints, NOT content verification. Provider readback is authoritative.
export function sourceFileHint({name,bytes}={}){
 if(!Number.isSafeInteger(bytes)||bytes<1||bytes>SOURCE_POLICY.maxBytes)return fail('source_size');
 const ext=typeof name==='string'?name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1]:null;
 if(!ext||!Object.hasOwn(types,ext))return fail('unsupported_source');
 return {ok:true,mime:types[ext],extension:ext,bytes};
}
export function resolveStreamBudgetSeconds(env){
 const raw=env?.GHV_STREAM_BUDGET_SECONDS;
 if(raw===undefined||raw===null||raw==='')return SOURCE_POLICY.pilotBudgetSeconds;
 const n=Number(raw);
 if(!Number.isSafeInteger(n)||n<SOURCE_POLICY.pilotBudgetSeconds)return SOURCE_POLICY.pilotBudgetSeconds;
 return Math.min(n,600000);
}
export function planSourceReservation({availableSeconds,localReservedSeconds,budgetLimitSeconds=SOURCE_POLICY.pilotBudgetSeconds}={}){
 const reserve=SOURCE_POLICY.reserveSeconds;
 const cap=Number.isSafeInteger(budgetLimitSeconds)&&budgetLimitSeconds>=reserve?budgetLimitSeconds:SOURCE_POLICY.pilotBudgetSeconds;
 if(![availableSeconds,localReservedSeconds].every(v=>Number.isSafeInteger(v)&&v>=0)||localReservedSeconds+reserve>Math.min(availableSeconds,cap))return fail('capacity_limit');
 return {ok:true,sourceSeconds:SOURCE_POLICY.maxSourceSeconds,clipSeconds:SOURCE_POLICY.maxFinalSeconds,reserveSeconds:reserve};
}
export function sourceDecision({expectedUid,video}={}){
 if(!/^[a-f0-9]{32}$/i.test(expectedUid||'')||video?.uid!==expectedUid||video.requireSignedURLs!==true)return fail('source_privacy_or_uid');
 if(video.status?.state!=='ready'||video.readyToStream!==true)return fail('source_not_ready');
 const duration=video.duration;
 if(!Number.isFinite(duration)||duration<=0)return fail('too_short');
 if(duration>SOURCE_POLICY.maxSourceSeconds)return fail('source_duration_limit');
 return {ok:true,action:'use_original',duration,flexibleDuration:duration<SOURCE_POLICY.minFinalSeconds||duration>SOURCE_POLICY.maxFinalSeconds};
}
export function planClip({source,expectedUid,start,end,confirmed}={}){
 const v=sourceDecision({expectedUid,video:source});
 if(!v.ok||v.duration<=SOURCE_POLICY.maxFinalSeconds||v.duration>SOURCE_POLICY.maxSourceSeconds||confirmed!==true)return fail('clip_confirmation_required');
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>v.duration||end-start<SOURCE_POLICY.minFinalSeconds||end-start>SOURCE_POLICY.maxFinalSeconds)return fail('clip_range');
 return {ok:true,body:{clippedFromVideoUID:expectedUid,startTimeSeconds:start,endTimeSeconds:end,requireSignedURLs:true,allowedOrigins:['goldenhimalpalace.com']}};
}
