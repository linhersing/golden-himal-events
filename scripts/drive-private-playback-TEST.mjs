import {mediaRange,openPrivateDriveMedia} from "../backend/drive-private-playback-TEST.mjs";
async function runTests(mediaRange,openPrivateDriveMedia){
 let n=0;
 const check=(x)=>{if(!x)throw Error("assertion "+(n+1));n++};
 const fails=async(f,e)=>{try{await f()}catch(err){check(err.message===e);return}throw Error("expected "+e)};
 const good={id:"file1",size:"1000",mimeType:"video/mp4",parents:["folder1"],trashed:false,shared:false,appProperties:{ghvIntentId:"intent1"}};
 const mock=(meta=good,{status=206,len="10",cr="bytes 10-19/1000",mime="video/mp4"}={})=>{
  let calls=0;return async(url,opts)=>{calls++;check(opts.redirect==="error"&&opts.headers.Authorization==="Bearer fake-token"&&url.startsWith("https://www.googleapis.com/drive/v3/files/file1?"));if(calls===1)return {ok:true,json:async()=>meta};return {status,body:{stream:true},headers:{get:key=>({"content-length":len,"content-range":cr,"content-type":mime})[key]??null}}}
 };
 const args={accessToken:"fake-token",fileId:"file1",folderId:"folder1",intentId:"intent1",expectedBytes:1000,expectedMime:"video/mp4",rangeHeader:"bytes=10-19"};
 check(mediaRange("bytes=-10",1000).start===990);
 check(mediaRange("bytes=990-",1000).length===10);
 check(mediaRange("bytes=990-3000",1000).end===999);
 for(const r of ["bytes=1000-","bytes=10-1","bytes=1-2,4-5","bytes=-0","bytes=1e2-","bytes=-"])await fails(()=>mediaRange(r,1000),"invalid_range");
 await fails(()=>mediaRange(null,20000001),"invalid_size");
 const part=await openPrivateDriveMedia({...args,fetcher:mock()});check(part.status===206&&part.headers["Content-Range"]==="bytes 10-19/1000"&&part.headers["Cache-Control"]==="private, no-store");
 const all=await openPrivateDriveMedia({...args,rangeHeader:null,fetcher:mock(good,{status:200,len:"1000",cr:null})});check(all.status===200&&all.headers["Content-Length"]==="1000"&&!all.headers["Content-Range"]);
 for(const bad of [{...good,shared:true},{...good,trashed:true},{...good,parents:["other"]},{...good,size:"999"},{...good,appProperties:{ghvIntentId:"other"}},{...good,mimeType:"text/plain"},{...good,id:"other"}])await fails(()=>openPrivateDriveMedia({...args,fetcher:mock(bad)}),"drive_binding_mismatch");
 await fails(()=>openPrivateDriveMedia({...args,fileId:"https://evil.example",fetcher:mock()}),"invalid_binding");
 await fails(()=>openPrivateDriveMedia({...args,fetcher:mock(good,{status:200})}),"drive_media_mismatch");
 await fails(()=>openPrivateDriveMedia({...args,fetcher:mock(good,{len:"11"})}),"drive_media_mismatch");
 await fails(()=>openPrivateDriveMedia({...args,fetcher:mock(good,{cr:"bytes 11-20/1000"})}),"drive_range_mismatch");
 await fails(()=>openPrivateDriveMedia({...args,fetcher:mock(good,{mime:"text/html"})}),"drive_media_mismatch");
 return n;
}
console.log("Private Drive mock assertions passed:",await runTests(mediaRange,openPrivateDriveMedia));
