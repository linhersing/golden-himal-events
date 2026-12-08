// Isolated TEST candidate: not wired into routes or deployed. No credentials or user identifiers.
// Server-side authorized attachment only. Drive file creation must set ghvIntentId and keep it private.
export function mediaRange(raw,size){
 if(!Number.isSafeInteger(size)||size<1||size>20_000_000)throw Error("invalid_size");
 if(raw==null||raw==="")return null;
 const m=/^bytes=(\d*)-(\d*)$/.exec(raw);
 if(!m||(!m[1]&&!m[2]))throw Error("invalid_range");
 let start,end;
 if(!m[1]){const suffix=Number(m[2]);if(!Number.isSafeInteger(suffix)||suffix<1)throw Error("invalid_range");start=Math.max(0,size-suffix);end=size-1}
 else {start=Number(m[1]);end=m[2]?Number(m[2]):size-1;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||start>end)throw Error("invalid_range");end=Math.min(end,size-1)}
 return {start,end,length:end-start+1,header:`bytes=${start}-${end}`};
}
export async function readPrivateDriveMetadata({fetcher,accessToken,fileId,folderId,intentId,expectedBytes,expectedMime}){
 // Caller MUST authorize actor and resolve these values from a verified server-side attachment, never client input.
 const validId=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,200}$/.test(x);
 if(!validId(fileId)||!validId(folderId)||!validId(intentId)||typeof accessToken!=="string"||!accessToken||!["video/mp4","video/quicktime"].includes(expectedMime))throw Error("invalid_binding");
 mediaRange(null,expectedBytes);
 const base="https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(fileId);
 const auth={Authorization:"Bearer "+accessToken};
 const metaResponse=await fetcher(base+"?fields=id,size,mimeType,parents,trashed,shared,appProperties",{headers:auth,redirect:"error"});
 if(metaResponse.status===404)throw Error("drive_file_not_found");
 if(!metaResponse.ok)throw Error("drive_metadata_unavailable");
 const meta=await metaResponse.json();
 if(meta.id!==fileId||meta.trashed!==false||meta.shared!==false||String(meta.size)!==String(expectedBytes)||meta.mimeType!==expectedMime||!Array.isArray(meta.parents)||meta.parents.length!==1||meta.parents[0]!==folderId||meta.appProperties?.ghvIntentId!==intentId)throw Error("drive_binding_mismatch");
 return meta;
}
export async function openPrivateDriveMedia(input){
 const {fetcher,accessToken,fileId,expectedBytes,expectedMime,rangeHeader}=input;
 const range=mediaRange(rangeHeader,expectedBytes);
 await readPrivateDriveMetadata(input);
 const response=await fetcher("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(fileId)+"?alt=media",
  {headers:{Authorization:"Bearer "+accessToken,...(range?{Range:range.header}:{})},redirect:"error"});
 const length=range?range.length:expectedBytes;
 if(response.status!==(range?206:200)||response.headers.get("content-length")!==String(length)||response.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!==expectedMime||!response.body)throw Error("drive_media_mismatch");
 if(range&&response.headers.get("content-range")!==`bytes ${range.start}-${range.end}/${expectedBytes}`)throw Error("drive_range_mismatch");
 if(!range&&response.headers.get("content-range"))throw Error("drive_range_mismatch");
 return {body:response.body,status:range?206:200,headers:{"Content-Type":expectedMime,"Content-Length":String(length),"Accept-Ranges":"bytes","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",...(range?{"Content-Range":`bytes ${range.start}-${range.end}/${expectedBytes}`}:{})}};
}
