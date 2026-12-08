import {sessionUrl,binding,startDriveUpload,driveUploadStep} from '../backend/drive-resumable-TEST.mjs';
async function test(sessionUrl,binding,startDriveUpload,driveUploadStep){
 let n=0;const ok=x=>{if(!x)throw Error("assertion "+(n+1));n++};
 const bad=async(fn,msg)=>{try{await fn()}catch(e){ok(e.message===msg);return}throw Error("expected "+msg)};
 const b={folderId:"folder",intentId:"intent",bytes:262145,mime:"video/mp4"};
 const s="https://www.googleapis.com/upload/drive/v3/files?upload_id=test";
 const googleLocation="https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,size,mimeType,parents,appProperties&upload_id=opaque_1&upload_protocol=resumable";
 ok(sessionUrl(googleLocation)===googleLocation);
 await bad(()=>sessionUrl(s+"&upload%5Fid=duplicate"),"invalid_session");
 await bad(()=>sessionUrl("https://www.googleapis.com@evil.example/upload/drive/v3/files?upload_id=x"),"invalid_session");
 const reply=(status,headers={},meta={})=>({status,ok:status>=200&&status<300,headers:{get:k=>headers[k]??null},json:async()=>meta});
 for(const x of ["http://www.googleapis.com/upload/drive/v3/files?upload_id=x","https://evil.example/upload/drive/v3/files?upload_id=x","https://www.googleapis.com/upload/drive/v3/files?upload_id=x#x","https://www.googleapis.com/upload/drive/v3/files?upload_id=x&upload_id=y"])await bad(()=>sessionUrl(x),"invalid_session");
 await bad(()=>binding({...b,bytes:20000001}),"invalid_binding");
 const start=await startDriveUpload({...b,accessToken:"mock",fetcher:async(u,o)=>{ok(o.redirect==="error"&&JSON.parse(o.body).appProperties.ghvIntentId==="intent"&&o.headers.Authorization==="Bearer mock");return reply(200,{location:s})}});ok(start===s);
 const a={...b,session:s,offset:0,chunk:new Uint8Array(262144)};
 const p=await driveUploadStep({...a,fetcher:async(u,o)=>{ok(o.redirect==="manual"&&o.headers["Content-Range"]==="bytes 0-262143/262145");return reply(308,{range:"bytes=0-262143"})}});ok(p.offset===262144&&p.status==="pending");
 const probe=await driveUploadStep({...a,chunk:null,fetcher:async(u,o)=>{ok(o.headers["Content-Range"]==="bytes */262145"&&o.body===undefined);return reply(308,{range:"bytes=0-262143"})}});ok(probe.offset===262144);
 const final={...a,offset:262144,chunk:new Uint8Array(1)};
 const meta={id:"file",size:"262145",mimeType:"video/mp4",parents:["folder"],trashed:false,shared:false,appProperties:{ghvIntentId:"intent"}};
 const done=await driveUploadStep({...final,fetcher:async()=>reply(201,{},meta)});ok(done.status==="stored_unverified"&&done.fileId==="file");
 ok((await driveUploadStep({...a,fetcher:async()=>{throw Error("network")}})).status==="probe_required");
 for(const [status,expected] of [[404,"expired"],[410,"expired"],[429,"probe_required"],[503,"probe_required"]])ok((await driveUploadStep({...a,fetcher:async()=>reply(status)})).status===expected);
 await bad(()=>driveUploadStep({...a,fetcher:async()=>reply(308,{location:"https://evil.example"})}),"unexpected_redirect");
 for(const range of ["bytes=0-262144","bytes=0-1","bytes=1-2"])await bad(()=>driveUploadStep({...a,fetcher:async()=>reply(308,{range})}),"invalid_offset");
 await bad(()=>driveUploadStep({...a,chunk:new Uint8Array(1),fetcher:async()=>reply(200)}),"invalid_chunk");
 for(const m of [{...meta,shared:true},{...meta,parents:["other"]},{...meta,size:"1"},{...meta,appProperties:{ghvIntentId:"other"}}])await bad(()=>driveUploadStep({...final,fetcher:async()=>reply(201,{},m)}),"metadata_mismatch");
 return n;
}
console.log('Drive resumable mock assertions passed:',await test(sessionUrl,binding,startDriveUpload,driveUploadStep));
