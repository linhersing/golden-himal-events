// TEST transport only. Caller obtains a one-time TUS URL from an authenticated server.
// Do not store the URL in localStorage, logs or analytics. No automatic new intent.
const hosts=new Set(['upload.videodelivery.net','videodelivery.net','upload.cloudflarestream.com']);
const CHUNK_V1=8*1024*1024;
const CHUNK_V2=5*1024*1024; // Cloudflare Stream TUS minimum non-final chunk (5 MB) for weak-network recovery
const CHUNK_V2_FAST=16*1024*1024; // Start faster on normal mobile/Wi-Fi connections (fewer round-trips)
const CHUNK_V2_MAX=32*1024*1024; // Step up to 32 MB when connection is fast
const V2_BACKOFF=[1000,2000,4000,6000,10000,10000,12000,15000];
const RETRYABLE_STATUS=new Set([408,409,423,429,500,502,503,504]);
function endpoint(raw){const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!hosts.has(u.hostname))throw Error('invalid_upload_endpoint');return u.href;}
function offset(response,size){const raw=response.headers.get('Upload-Offset');if(raw===null||!/^\d+$/.test(raw))throw Error('invalid_upload_offset');const n=Number(raw);if(!Number.isSafeInteger(n)||n<0||n>size)throw Error('invalid_upload_offset');return n;}
function aborted(signal){if(signal?.aborted)throw Error('upload_cancelled');}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function xhrPatch({url,headers,body,signal,timeout,onChunkProgress}){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(Error('upload_cancelled'));return;}
  const xhr=new XMLHttpRequest();
  xhr.open('PATCH',url,true);
  xhr.withCredentials=false;
  xhr.timeout=timeout;
  for(const [k,v] of Object.entries(headers))xhr.setRequestHeader(k,v);
  let settled=false;
  const cleanup=()=>{signal?.removeEventListener('abort',onAbort);};
  const onAbort=()=>{if(settled)return;settled=true;try{xhr.abort()}catch{}cleanup();reject(Error('upload_cancelled'));};
  signal?.addEventListener('abort',onAbort,{once:true});
  if(xhr.upload&&typeof onChunkProgress==='function'){
   xhr.upload.onprogress=e=>{if(!settled&&e.lengthComputable)onChunkProgress(e.loaded);};
  }
  xhr.onload=()=>{
   if(settled)return;settled=true;cleanup();
   const hdrs=new Headers();
   const off=xhr.getResponseHeader('Upload-Offset');
   if(off!==null)hdrs.set('Upload-Offset',off);
   resolve({status:xhr.status,ok:xhr.status>=200&&xhr.status<300,headers:hdrs});
  };
  xhr.onerror=()=>{if(settled)return;settled=true;cleanup();reject(Error('upload_network_error'));};
  xhr.ontimeout=()=>{if(settled)return;settled=true;cleanup();reject(Error('upload_timeout'));};
  xhr.onabort=()=>{if(settled)return;settled=true;cleanup();reject(Error('upload_cancelled'));};
  xhr.send(body);
 });
}
export async function transferStreamFile({file,uploadURL,signal,onProgress=()=>{},onRetry=()=>{},fetcher=fetch,wait=delay,maxRetries,originalV2=false,freshIntent=false,headTimeout=25000,patchTimeout=180000}={}){
 if(!file||!Number.isSafeInteger(file.size)||file.size<1||file.size>(originalV2?1000000000:100000000)||(!originalV2&&!['video/mp4','video/quicktime'].includes(file.type))||typeof file.slice!=='function')throw Error('invalid_file');
 const useBrowserXhr=fetcher===fetch&&typeof XMLHttpRequest==='function';
 let chunk=originalV2?(useBrowserXhr?CHUNK_V2_FAST:CHUNK_V2):CHUNK_V1;
 const retryLimit=Number.isSafeInteger(maxRetries)&&maxRetries>=0?maxRetries:(originalV2?8:3);
 const url=endpoint(uploadURL),size=file.size;
 const headers={'Tus-Resumable':'1.0.0'};
 let retries=0;
 const backoff=attempt=>originalV2?(V2_BACKOFF[attempt-1]??15000):(500*2**(attempt-1));
 // A stalled mobile connection may never resolve fetch. Abort only this attempt;
 // after an ambiguous write HEAD must confirm the offset before retransmitting.
 async function timedRequest(options){
  aborted(signal);
  const controller=new AbortController();
  const cancel=()=>controller.abort();
  signal?.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(cancel,options.method==='HEAD'?headTimeout:patchTimeout);
  try{return await fetcher(url,{...options,signal:controller.signal})}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
 }
 async function headOnce(){
  aborted(signal);
  const r=await timedRequest({method:'HEAD',headers,redirect:'error',credentials:'omit',cache:'no-store',signal});
  if(!r.ok){
   const err=Error('upload_status_unavailable');
   err.retryable=RETRYABLE_STATUS.has(r.status);
   throw err;
  }
  const len=r.headers.get('Upload-Length');
  if(len!==null&&(!/^\d+$/.test(len)||Number(len)!==size))throw Error('upload_length_mismatch');
  return offset(r,size);
 }
 async function headWithRetry(){
  while(true){
   aborted(signal);
   try{
    return await headOnce();
   }catch(err){
    aborted(signal);
    const msg=String(err?.message||'');
    if(msg==='invalid_upload_offset'||msg==='upload_length_mismatch'||err?.retryable===false)throw err;
    if(retries++>=retryLimit)throw Error('upload_retry_limit');
    onRetry(retries,retryLimit);await wait(backoff(retries));aborted(signal);
   }
  }
 }
 // Skip the initial HEAD round-trip on brand-new browser intents (offset is always 0).
 let sent=(freshIntent&&useBrowserXhr)?0:await headWithRetry();
 onProgress(sent,size);
 retries=0;
 while(sent<size){
  aborted(signal);const end=Math.min(sent+chunk,size);
  const chunkHeaders={...headers,'Upload-Offset':String(sent),'Content-Type':'application/offset+octet-stream'};
  const chunkBody=file.slice(sent,end);
  const startedAt=Date.now();
  let r;
  try{
   if(useBrowserXhr){
    r=await xhrPatch({url,headers:chunkHeaders,body:chunkBody,signal,timeout:patchTimeout,onChunkProgress:loaded=>{
     onProgress(Math.min(sent+loaded,end),size);
    }});
   }else{
    r=await timedRequest({method:'PATCH',headers:chunkHeaders,body:chunkBody,redirect:'error',credentials:'omit',signal});
   }
  }catch{aborted(signal);}
  if(r?.status===204&&!r.headers.has('Upload-Offset')){
   // Some intermediaries omit the response header despite a committed PATCH.
   r=null;
  }
  if(r?.status===204){
   const next=offset(r,size);
   if(next<=sent||next>end)throw Error('invalid_upload_offset');
   const elapsed=Date.now()-startedAt;
   if(useBrowserXhr&&originalV2&&elapsed<2500&&chunk<CHUNK_V2_MAX)chunk=Math.min(CHUNK_V2_MAX,chunk*2);
   sent=next;retries=0;onProgress(sent,size);continue;
  }
  if(r&&!RETRYABLE_STATUS.has(r.status))throw Error('upload_rejected');
  if(useBrowserXhr&&originalV2)chunk=CHUNK_V2; // Step down to 5 MB on flaky connections
  if(retries++>=retryLimit)throw Error('upload_retry_limit');
  onRetry(retries,retryLimit);await wait(backoff(retries));aborted(signal);
  // Recover the authoritative offset after an ambiguous PATCH response.
  const next=await headWithRetry();if(next<sent||next>end)throw Error('invalid_upload_offset');
  if(next>sent){sent=next;retries=0;onProgress(sent,size);}
 }
 // Transfer complete does NOT mean the provider processed, validated or attached the video.
 return {transferred:true,bytes:sent,state:'processing'};
}
