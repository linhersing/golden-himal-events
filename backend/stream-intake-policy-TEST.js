// Unwired TEST-only Stream policy. Never invoke from a public route yet.
// Caller must authenticate, check ownership/version/window and reserve quota in D1
// atomically before asking Stream to create a URL. All counters are server facts.
// Do not treat browser size/type or a successful upload as proof of media validity.
export const STREAM_TEST_POLICY=Object.freeze({
 maxBytes:100_000_000,minSeconds:60,maxSeconds:90,maxWorks:5,
 maxPendingPerAccount:1,expirySeconds:1800,pilotBudgetSeconds:6000
});
const fail=error=>({ok:false,error});
const nonneg=v=>Number.isSafeInteger(v)&&v>=0;
export function planStreamUpload({enabled,authorized,editable,slot,existingWorks,replacing,
 pendingForAccount,reservedOrStoredSeconds,budgetSeconds,bytes,contentType,nowSeconds}={}){
 const p=STREAM_TEST_POLICY;
 if(enabled!==true||authorized!==true||editable!==true)return fail('not_available');
 if(!Number.isInteger(slot)||slot<1||slot>p.maxWorks||!nonneg(existingWorks)||existingWorks>p.maxWorks||typeof replacing!=='boolean')return fail('invalid_slot');
 if(!replacing&&existingWorks>=p.maxWorks)return fail('work_limit');
 if(!nonneg(pendingForAccount)||pendingForAccount>=p.maxPendingPerAccount)return fail('pending_limit');
 if(!nonneg(bytes)||bytes===0||bytes>p.maxBytes)return fail('invalid_size');
 if(!['video/mp4','video/quicktime'].includes(contentType))return fail('invalid_type');
 if(!nonneg(budgetSeconds)||budgetSeconds===0||budgetSeconds>p.pilotBudgetSeconds||!nonneg(reservedOrStoredSeconds)||reservedOrStoredSeconds>budgetSeconds-p.maxSeconds)return fail('capacity_limit');
 if(!nonneg(nowSeconds)||nowSeconds>253402299799-p.expirySeconds)return fail('invalid_time');
 // Only this server-generated metadata may be sent to the tus initiation API.
 // Upload-Length must be the checked bytes, and deferred length is forbidden.
 const expiresAt=new Date((nowSeconds+p.expirySeconds)*1000).toISOString();
 return {ok:true,uploadLength:bytes,reservationSeconds:p.maxSeconds,expiresAt,
  metadata:{maxDurationSeconds:p.maxSeconds,requiresignedurls:true,expiry:expiresAt}};
}
export function verifyStreamReadback({expectedUid,video}={}){
 // video must be fetched directly by the server from the authorized Stream account.
 if(typeof expectedUid!=='string'||!/^[a-f0-9]{32}$/i.test(expectedUid)||video?.uid!==expectedUid)return fail('uid_mismatch');
 if(video.requireSignedURLs!==true)return fail('privacy_not_verified');
 if(video.status?.state!=='ready'||video.readyToStream!==true)return fail('not_ready');
 const seconds=video.duration;
 if(!Number.isFinite(seconds)||seconds<STREAM_TEST_POLICY.minSeconds||seconds>STREAM_TEST_POLICY.maxSeconds)return fail('invalid_duration');
 return {ok:true,uid:expectedUid,durationSeconds:seconds,chargedSeconds:Math.ceil(seconds)};
}
