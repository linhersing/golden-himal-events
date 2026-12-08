// Golden Himal Drive transport POC; standalone Node 24, no Worker routes or production dependencies.
// Default: mock only. --live requires explicit environment confirmation and a synthetic MP4.
// This tests transport, not real media validation, browser compression, quota concurrency, or permissions integration.
function requireMediaSize(bytes){if(!Number.isSafeInteger(bytes)||bytes<1||bytes>20_000_000)throw Error("VIDEO_SIZE_LIMIT");return bytes}

function requireQuota(q,bytes){const limit=Number(q?.limit),used=Number(q?.usage);if(!Number.isSafeInteger(limit)||!Number.isSafeInteger(used)||used<0||limit-used-bytes<3_000_000_000)throw Error("DRIVE_QUOTA_BLOCKED")}

function checkedSession(raw){if(typeof raw!=="string"||!/^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files\?[^#\s]+$/.test(raw))throw Error("INVALID_SESSION");return raw}

function offsetFromRange(range,total){if(!range)return 0;const m=/^bytes=0-(\d+)$/.exec(range);const next=m?Number(m[1])+1:NaN;if(!Number.isSafeInteger(next)||next<1||next>total)throw Error("INVALID_UPLOAD_RANGE");return next}

async function driveJson(fetcher,token,path,opts={}){const r=await fetcher("https://www.googleapis.com/drive/v3/"+path,{...opts,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",...opts.headers},redirect:"error"});if(!r.ok)throw Error("DRIVE_HTTP_"+r.status);return r.json()}

// Drive uses HTTP 308 to report an incomplete upload. Inspect that response without following redirects.
async function uploadSynthetic(fetcher,token,folderId,data){const total=requireMediaSize(data.byteLength);const init=await fetcher("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,size,md5Checksum,mimeType,parents",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json","X-Upload-Content-Type":"video/mp4","X-Upload-Content-Length":String(total)},body:JSON.stringify({name:"SYNTHETIC-ONLY.mp4",mimeType:"video/mp4",parents:[folderId],appProperties:{purpose:"ghv-drive-poc"}}),redirect:"error"});if(!init.ok)throw Error("INIT_HTTP_"+init.status);const session=checkedSession(init.headers.get("location"));let offset=0,attempts=0;const chunk=1024*1024;while(offset<total&&attempts++<80){const end=Math.min(offset+chunk,total);let response;try{response=await fetcher(session,{method:"PUT",headers:{"Content-Type":"video/mp4","Content-Length":String(end-offset),"Content-Range":`bytes ${offset}-${end-1}/${total}`},body:data.subarray(offset,end),redirect:"manual"});if(response.status===429||response.status>=500)throw Error("RETRY_STATUS")}catch{response=await fetcher(session,{method:"PUT",headers:{"Content-Length":"0","Content-Range":`bytes */${total}`},redirect:"manual"})}if(response.status===308){const next=offsetFromRange(response.headers.get("range"),total);if(next<offset||next>end||next===total)throw Error("INVALID_RESUME_OFFSET");offset=next;continue}if(response.ok){const meta=await response.json();if(!meta.id||Number(meta.size)!==total||meta.mimeType!=="video/mp4"||!meta.parents?.includes(folderId))throw Error("UPLOAD_METADATA_MISMATCH");return meta}throw Error("UPLOAD_HTTP_"+response.status)}throw Error("UPLOAD_NOT_CONFIRMED")}

async function selfTest(){let n=0;const check=(ok)=>{if(!ok)throw Error("SELF_TEST_FAILED");n++};const fails=(f)=>{let failed=false;try{f()}catch{failed=true}check(failed)};check(requireMediaSize(20_000_000)===20_000_000);fails(()=>requireMediaSize(20_000_001));fails(()=>requireMediaSize(0));fails(()=>requireQuota({limit:"15000000000",usage:"12900000000"},10));requireQuota({limit:"15000000000",usage:"1000000000"},20_000_000);check(true);fails(()=>checkedSession("https://example.com/upload/drive/v3/files"));check(offsetFromRange("bytes=0-1048575",2000000)===1048576);fails(()=>offsetFromRange("bytes=1-2",10));const data=new Uint8Array(1_048_580);let calls=0;const reply=(status,headers={},body={})=>({status,ok:status>=200&&status<300,headers:{get:k=>headers[k]??null},json:async()=>body});const mock=async(url,opts)=>{calls++;if(calls===1){check(opts.method==="POST"&&JSON.parse(opts.body).parents[0]==="test-folder");return reply(200,{location:"https://www.googleapis.com/upload/drive/v3/files?upload_id=mock"})}if(calls===2){check(opts.headers["Content-Range"]==="bytes 0-1048575/1048580");throw Error("SIMULATED_NETWORK_DROP")}if(calls===3){check(opts.headers["Content-Range"]==="bytes */1048580");return reply(308,{range:"bytes=0-1048575"})}check(opts.headers["Content-Range"]==="bytes 1048576-1048579/1048580");return reply(200,{}, {id:"fake-file",size:"1048580",mimeType:"video/mp4",parents:["test-folder"]})};const meta=await uploadSynthetic(mock,"mock-token","test-folder",data);check(meta.id==="fake-file"&&calls===4);return n}

async function live(){
  const {readFile,stat}=await import("node:fs/promises");
  const {createHash}=await import("node:crypto");
  const env=process.env;
  if(env.GHV_DRIVE_POC_CONFIRM!=="SYNTHETIC_ONLY")throw Error("LIVE_CONFIRMATION_REQUIRED");
  for(const k of ["GHV_GOOGLE_CLIENT_ID","GHV_GOOGLE_CLIENT_SECRET","GHV_GOOGLE_REFRESH_TOKEN","GHV_GOOGLE_EXPECTED_EMAIL","GHV_SYNTHETIC_MP4"])if(!env[k])throw Error("MISSING_"+k);
  if(!/\.mp4$/i.test(env.GHV_SYNTHETIC_MP4))throw Error("MP4_REQUIRED");
  requireMediaSize((await stat(env.GHV_SYNTHETIC_MP4)).size);
  const data=await readFile(env.GHV_SYNTHETIC_MP4);requireMediaSize(data.byteLength);
  const t=await fetch("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({client_id:env.GHV_GOOGLE_CLIENT_ID,client_secret:env.GHV_GOOGLE_CLIENT_SECRET,refresh_token:env.GHV_GOOGLE_REFRESH_TOKEN,grant_type:"refresh_token"}),redirect:"error"});
  if(!t.ok)throw Error("OAUTH_HTTP_"+t.status);
  const token=(await t.json()).access_token;if(!token)throw Error("NO_ACCESS_TOKEN");
  const about=await driveJson(fetch,token,"about?fields=user(emailAddress),storageQuota(limit,usage)");
  if(about.user?.emailAddress?.toLowerCase()!==env.GHV_GOOGLE_EXPECTED_EMAIL.toLowerCase())throw Error("WRONG_GOOGLE_ACCOUNT");
  requireQuota(about.storageQuota,data.byteLength);
  const folder=await driveJson(fetch,token,"files?fields=id",{method:"POST",body:JSON.stringify({name:"GHV TEST ONLY - "+new Date().toISOString(),mimeType:"application/vnd.google-apps.folder",appProperties:{purpose:"ghv-drive-poc"}})});
  if(!folder.id)throw Error("FOLDER_NOT_CONFIRMED");
  console.log("Private test folder created; retain for manual inspection/cleanup:",folder.id);
  const meta=await uploadSynthetic(fetch,token,folder.id,data);
  const read=await driveJson(fetch,token,"files/"+encodeURIComponent(meta.id)+"?fields=id,size,md5Checksum,mimeType,parents,trashed");
  const expected=createHash("md5").update(data).digest("hex");
  if(read.trashed||Number(read.size)!==data.byteLength||read.md5Checksum!==expected||read.mimeType!=="video/mp4"||!read.parents?.includes(folder.id))throw Error("READBACK_MISMATCH");
  const raw=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(meta.id)+"?alt=media",{headers:{Authorization:"Bearer "+token},redirect:"error"});
  if(!raw.ok)throw Error("READBACK_HTTP_"+raw.status);
  const buffer=Buffer.from(await raw.arrayBuffer());if(buffer.byteLength!==data.byteLength||createHash("sha256").update(buffer).digest("hex")!==createHash("sha256").update(data).digest("hex"))throw Error("BYTE_READBACK_MISMATCH");
  console.log("SYNTHETIC transport readback PASS; file ID:",meta.id,"bytes:",buffer.byteLength);
}
try{if(process.argv.includes("--live"))await live();else console.log("Mock assertions passed:",await selfTest());}catch(e){console.error("POC blocked:", /^[A-Z0-9_]+$/.test(e?.message??"")?e.message:"UNEXPECTED_ERROR");process.exitCode=1;}
