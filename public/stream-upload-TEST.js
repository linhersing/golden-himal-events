// TEST transport only. Caller obtains a one-time TUS URL from an authenticated server.
// Do not store the URL in localStorage, logs or analytics. No automatic new intent.
const hosts=new Set(['upload.videodelivery.net','videodelivery.net','upload.cloudflarestream.com']);
const CHUNK=8*1024*1024;
function endpoint(raw){const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!hosts.has(u.hostname))throw Error('invalid_upload_endpoint');return u.href;}
function offset(response,size){const raw=response.headers.get('Upload-Offset');if(raw===null||!/^\d+$/.test(raw))throw Error('invalid_upload_offset');const n=Number(raw);if(!Number.isSafeInteger(n)||n<0||n>size)throw Error('invalid_upload_offset');return n;}
function aborted(signal){if(signal?.aborted)throw Error('upload_cancelled');}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function transferStreamFile({file,uploadURL,signal,onProgress=()=>{},fetcher=fetch,wait=delay,maxRetries=3,originalV2=false}={}){
 if(!file||!Number.isSafeInteger(file.size)||file.size<1||file.size>(originalV2?1000000000:100000000)||(!originalV2&&!['video/mp4','video/quicktime'].includes(file.type))||typeof file.slice!=='function')throw Error('invalid_file');
 const url=endpoint(uploadURL),size=file.size;
 const headers={'Tus-Resumable':'1.0.0'};
 async function head(){aborted(signal);const r=await fetcher(url,{method:'HEAD',headers,redirect:'error',credentials:'omit',cache:'no-store',signal});if(!r.ok)throw Error('upload_status_unavailable');const len=r.headers.get('Upload-Length');if(len!==null&&(!/^\d+$/.test(len)||Number(len)!==size))throw Error('upload_length_mismatch');return offset(r,size);}
 let sent=await head();onProgress(sent,size);
 let retries=0;
 while(sent<size){
  aborted(signal);const end=Math.min(sent+CHUNK,size);
  let r;
  try{r=await fetcher(url,{method:'PATCH',headers:{...headers,'Upload-Offset':String(sent),'Content-Type':'application/offset+octet-stream'},body:file.slice(sent,end),redirect:'error',credentials:'omit',signal});}catch{aborted(signal);}
  if(r?.status===204){
   const next=offset(r,size);
   if(next<=sent||next>end)throw Error('invalid_upload_offset');
   sent=next;retries=0;onProgress(sent,size);continue;
  }
  if(r&&![409,423,429,500,502,503,504].includes(r.status))throw Error('upload_rejected');
  if(retries++>=maxRetries)throw Error('upload_retry_limit');
  await wait(500*2**(retries-1));aborted(signal);
  // Recover the authoritative offset after an ambiguous PATCH response.
  const next=await head();if(next<sent||next>end)throw Error('invalid_upload_offset');
  if(next>sent){sent=next;onProgress(sent,size);}
 }
 // Transfer complete does NOT mean the provider processed, validated or attached the video.
 return {transferred:true,bytes:sent,state:'processing'};
}
