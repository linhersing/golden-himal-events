// Workers compatibility: manual redirects + reject non-success responses;
// never forward bearer credentials to a redirect target. Works before 2026-12-22.
// Unwired server-only TEST adapter. No routes or provider calls on import.
// Only invoke provisioning after an authenticated, durable atomic D1 reservation.
// Ambiguous outcomes must retain reservations until provider reconciliation.
import {STREAM_TEST_POLICY as P,verifyStreamReadback} from './stream-intake-policy-TEST.js';
import {SOURCE_POLICY as V2} from './stream-source-v2-TEST.js';
const uidPattern=/^[a-f0-9]{32}$/i;
const validUid=v=>typeof v==='string'&&uidPattern.test(v);
const failure=(reason,ambiguous=false)=>({ok:false,reason,ambiguous});
const ascii64=v=>btoa(String(v));
export function makeStreamTestAdapter({accountId,apiToken,fetcher=fetch}={}){
 if(!validUid(accountId)||typeof apiToken!=='string'||!apiToken.trim()||/[\r\n]/.test(apiToken)||typeof fetcher!=='function')return null;
 const base='https://api.cloudflare.com/client/v4/accounts/'+accountId+'/stream';
 const headers={Authorization:'Bearer '+apiToken};
 async function read(path){
  try{
   const r=await fetcher(base+path,{method:'GET',headers,redirect:'manual',cache:'no-store'});
   if(!r.ok)return failure('provider_http_'+r.status);
   const j=await r.json();
   if(j.success!==true||!j.result||typeof j.result!=='object')return failure('provider_invalid_response');
   return {ok:true,result:j.result};
  }catch{return failure('provider_unavailable');}
 }
 return Object.freeze({
  async storageUsage(){
   const r=await read('/storage-usage');if(!r.ok)return r;
   const {totalStorageMinutes:used,totalStorageMinutesLimit:limit,videoCount}=r.result;
   if(!Number.isFinite(used)||used<0||!Number.isFinite(limit)||limit<=0||!Number.isSafeInteger(Math.ceil(used*60))||!Number.isSafeInteger(Math.floor(limit*60)))return failure('provider_invalid_usage');
   // Provider usage is not a substitute for durable pending-reservation accounting.
   return {ok:true,occupiedSeconds:Math.ceil(used*60),paidSeconds:Math.floor(limit*60),videoCount:Number.isSafeInteger(videoCount)&&videoCount>=0?videoCount:null};
  },
  async deleteVideo(uid){
   if(!validUid(uid))return failure('invalid_uid');
   try{
    const r=await fetcher(base+'/'+uid,{method:'DELETE',headers,redirect:'manual',cache:'no-store'});
    if(r.status===204)return {ok:true};
    if(r.status===200){const body=await r.text();if(!body.trim())return {ok:true};try{if(JSON.parse(body).success===true)return {ok:true}}catch{}}
    if(r.status===404){const absent=await read('/'+uid);if(absent.reason==='provider_http_404')return {ok:true};}
    console.warn(JSON.stringify({event:'stream_delete_unconfirmed',status:r?.status??0}));
    return failure('delete_unconfirmed',true);
   }catch{console.warn(JSON.stringify({event:'stream_delete_unconfirmed',status:0}));return failure('delete_unconfirmed',true)}
  },
  async rawVideo(expectedUid){if(!validUid(expectedUid))return failure('invalid_uid');return read('/'+expectedUid);},
  async videoStatus(expectedUid){
   if(!validUid(expectedUid))return failure('invalid_uid');
   const r=await read('/'+expectedUid);if(!r.ok)return r;
   const v=verifyStreamReadback({expectedUid,video:r.result});
   return v.ok?v:failure(v.error);
  },
  async signedPlayback(expectedUid,nowSeconds,{originalPreview=false,allowFlexibleDuration=false}={}){
   if(!validUid(expectedUid)||!Number.isSafeInteger(nowSeconds)||nowSeconds<0)return failure('invalid_uid');
   const video=await read('/'+expectedUid);
   if(!video.ok)return failure('video_not_ready');
   const v=video.result;
   if((originalPreview||allowFlexibleDuration)?!(v?.uid===expectedUid&&v.requireSignedURLs===true&&v.status?.state==='ready'&&v.readyToStream===true&&Number.isFinite(v.duration)&&v.duration>0&&v.duration<=V2.maxSourceSeconds):!verifyStreamReadback({expectedUid,video:v}).ok)return failure('video_not_ready');
   try{
    const r=await fetcher(base+'/'+expectedUid+'/token',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({exp:nowSeconds+300,downloadable:false}),redirect:'manual',cache:'no-store'});
    if(!r.ok)return failure('playback_unavailable');
    const j=await r.json(),token=j?.result?.token;
    if(j.success!==true||typeof token!=='string'||token.length>4096||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))return failure('playback_unavailable');
    return {ok:true,token};
   }catch{return failure('playback_unavailable')}
  },
  async provisionTus({plan,reservationConfirmed,nowSeconds,originalV2=false}={}){
   const maxSeconds=originalV2?V2.maxSourceSeconds:P.maxSeconds,maxBytes=originalV2?V2.maxBytes:P.maxBytes,expirySeconds=originalV2?7200:P.expirySeconds;
   // reservationConfirmed is a caller contract, not an authorization primitive.
   // No route may accept it from the browser. A failed/ambiguous response is never retried here.
   if(reservationConfirmed!==true||plan?.ok!==true||plan.reservationSeconds!==(originalV2?V2.reserveSeconds:P.maxSeconds)||!Number.isSafeInteger(plan.uploadLength)||plan.uploadLength<1||plan.uploadLength>maxBytes||!Number.isSafeInteger(nowSeconds))return failure('reservation_required');
   const expiry=Date.parse(plan.expiresAt);
   if(!Number.isFinite(expiry)||expiry<=nowSeconds*1000+120000||expiry>(nowSeconds+expirySeconds)*1000)return failure('invalid_expiry');
   const label=typeof plan.displayName==='string'&&/^GHV-TEST-Demo[1-5]-[A-Za-z0-9_-]{1,64}$/.test(plan.displayName)?',name '+ascii64(plan.displayName):'';
   const metadata='maxDurationSeconds '+ascii64(maxSeconds)+',requiresignedurls,expiry '+ascii64(new Date(expiry).toISOString())+',allowedorigins '+ascii64('goldenhimalpalace.com')+label;
   try{
    const r=await fetcher(base+'?direct_user=true',{method:'POST',headers:{...headers,'Tus-Resumable':'1.0.0','Upload-Length':String(plan.uploadLength),'Upload-Metadata':metadata},redirect:'manual'});
    if(r.status!==201)return failure('provider_http_'+r.status,true);
    const uid=r.headers.get('stream-media-id');const location=r.headers.get('location');
    let u;try{u=new URL(location);}catch{return failure('invalid_provider_location',true);}
    // Only documented Cloudflare video-delivery host(s); unknown hosts fail closed.
    if(!validUid(uid)||u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!(u.hostname==='upload.videodelivery.net'||u.hostname==='videodelivery.net'||u.hostname==='upload.cloudflarestream.com'))return failure('invalid_provider_location',true);
    return {ok:true,uid,uploadURL:u.href,expiresAt:new Date(expiry).toISOString()};
   }catch{return failure('provider_unavailable',true);}
  }
 });
}
