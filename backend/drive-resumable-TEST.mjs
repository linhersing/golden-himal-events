// TEST-only transport primitive; no production routes, credentials, or live API calls.
// Caller must reserve owned intent atomically, validate private folder, protect session at rest, independently verify media and attach only after verification.
export function sessionUrl(raw){
 const prefix="https://www.googleapis.com/upload/drive/v3/files?";
 if(typeof raw!=="string"||raw.length>4096||!raw.startsWith(prefix)||/[\s#\\]/.test(raw))throw Error("invalid_session");
 const url=new URL(raw);
 const ids=url.searchParams.getAll("upload_id");
 if(url.origin!=="https://www.googleapis.com"||url.pathname!=="/upload/drive/v3/files"||
    ids.length!==1||!/^[A-Za-z0-9_.~+\/=-]+$/.test(ids[0]))throw Error("invalid_session");
 return raw;
}

export function binding({folderId,intentId,bytes,mime}){
 const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,200}$/.test(x);
 if(!id(folderId)||!id(intentId)||!Number.isSafeInteger(bytes)||bytes<1||bytes>20_000_000||!["video/mp4","video/quicktime"].includes(mime))throw Error("invalid_binding");
 return {folderId,intentId,bytes,mime};
}

export async function startDriveUpload({fetcher,accessToken,fileId,...input}){
 const b=binding(input);
 if(typeof accessToken!=="string"||!accessToken)throw Error("missing_token");
 if(fileId!==undefined&&!/^[A-Za-z0-9_-]{1,200}$/.test(fileId))throw Error("invalid_file_id");
 const r=await fetcher("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,size,mimeType,parents,trashed,shared,appProperties,md5Checksum",{method:"POST",redirect:"error",headers:{Authorization:"Bearer "+accessToken,"Content-Type":"application/json","X-Upload-Content-Type":b.mime,"X-Upload-Content-Length":String(b.bytes)},body:JSON.stringify({...(fileId?{id:fileId}:{}),name:"ghv-"+b.intentId+(b.mime==="video/mp4"?".mp4":".mov"),mimeType:b.mime,parents:[b.folderId],appProperties:{ghvIntentId:b.intentId}})});
 if(!r.ok)throw Error("init_failed");
 // Secret bearer session URL, server-side only; never log or send to browser.
 return sessionUrl(r.headers.get("location"));
}

export async function driveUploadStep({fetcher,session,offset,chunk,...input}){
 const b=binding(input),url=sessionUrl(session),probe=chunk==null;
 if(!probe&&(!Number.isSafeInteger(offset)||offset<0||offset>=b.bytes||offset%262144!==0||!(chunk instanceof Uint8Array)||chunk.byteLength<1||chunk.byteLength>1048576||offset+chunk.byteLength>b.bytes||(offset+chunk.byteLength<b.bytes&&chunk.byteLength%262144!==0)))throw Error("invalid_chunk");
 const end=probe?b.bytes:offset+chunk.byteLength;
 let r;
 try{r=await fetcher(url,{method:"PUT",redirect:"manual",headers:{"Content-Length":String(probe?0:chunk.byteLength),"Content-Range":probe?`bytes */${b.bytes}`:`bytes ${offset}-${end-1}/${b.bytes}`,...(probe?{}:{"Content-Type":b.mime})},...(probe?{}:{body:chunk})})}catch{return {status:"probe_required"}}
 if(r.status===308){
   if(r.headers.get("location"))throw Error("unexpected_redirect");
   const raw=r.headers.get("range"),m=raw==null?null:/^bytes=0-(\d+)$/.exec(raw);
   const next=raw==null?0:m?Number(m[1])+1:NaN;
   if(!Number.isSafeInteger(next)||next<0||next>=b.bytes||next>end||next%262144!==0||(!probe&&next<offset))throw Error("invalid_offset");
   return {status:"pending",offset:next};
 }
 if(r.status===404||r.status===410)return {status:"expired"};
 if(r.status===429||r.status>=500)return {status:"probe_required"};
 if(![200,201].includes(r.status))throw Error("upload_failed");
 const meta=await r.json();
 if(!/^[A-Za-z0-9_-]{1,200}$/.test(meta.id??"")||String(meta.size)!==String(b.bytes)||meta.mimeType!==b.mime||meta.trashed!==false||meta.shared!==false||!Array.isArray(meta.parents)||meta.parents.length!==1||meta.parents[0]!==b.folderId||meta.appProperties?.ghvIntentId!==b.intentId)throw Error("metadata_mismatch");
 return {status:"stored_unverified",fileId:meta.id};
}
