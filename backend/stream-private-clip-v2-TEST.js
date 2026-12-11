// Workers compatibility: manual redirects + reject non-success responses;
// never forward bearer credentials to a redirect target. Works before 2026-12-22.
// Isolated provider adapter; no calls on import. Not wired to routes.
// Caller must own source and reserve both original + derivative durably before invocation.
// Ambiguous outcomes retain reservations; no automatic POST retry.
import {planClip} from './stream-source-v2-TEST.js';
export function makePrivateClipAdapter({accountId,apiToken,fetcher=fetch}={}){
 if(!/^[a-f0-9]{32}$/i.test(accountId||'')||typeof apiToken!=='string'||!apiToken.trim()||/[\r\n]/.test(apiToken)||typeof fetcher!=='function')return null;
 const base='https://api.cloudflare.com/client/v4/accounts/'+accountId+'/stream';
 const headers={Authorization:'Bearer '+apiToken};
 return Object.freeze({async create({expectedUid,start,end,confirmed,reservationConfirmed}={}){
  if(reservationConfirmed!==true||!/^[a-f0-9]{32}$/i.test(expectedUid||''))return {ok:false,error:'reservation_required'};
  let source;try{
   const r=await fetcher(base+'/'+expectedUid,{method:'GET',headers,redirect:'manual',cache:'no-store'});
   if(!r.ok)return {ok:false,error:'source_unavailable'};
   const j=await r.json();if(j.success!==true)return {ok:false,error:'source_unavailable'};source=j.result;
  }catch{return {ok:false,error:'source_unavailable'}}
  const p=planClip({source,expectedUid,start,end,confirmed});if(!p.ok)return p;
  try{
   const r=await fetcher(base+'/clip',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(p.body),redirect:'manual',cache:'no-store'});
   if(!r.ok)return {ok:false,error:'clip_reconciliation_required',ambiguous:true};
   const j=await r.json(),v=j.result;
   if(j.success!==true||!/^[a-f0-9]{32}$/i.test(v?.uid||'')||v.uid===expectedUid||v.requireSignedURLs!==true)return {ok:false,error:'clip_reconciliation_required',ambiguous:true};
   return {ok:true,uid:v.uid,state:'processing'}; // never a verified receipt until separate readback
  }catch{return {ok:false,error:'clip_reconciliation_required',ambiguous:true}}
 }});
}
