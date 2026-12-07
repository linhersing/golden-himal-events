// Isolated maintainer OAuth bootstrap. Node 22+. No dependencies, no production routes.
// Run: node scripts/drive-oauth-poc-20261205.mjs <desktop-client.json> <synthetic.mp4>
// Secrets remain in memory and child process environment; never printed or written.
import {readFile,stat} from "node:fs/promises";
import {randomBytes,createHash,timingSafeEqual} from "node:crypto";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {fileURLToPath,pathToFileURL} from "node:url";
const EMAIL="goldenhimalpalace@gmail.com";
const SCOPE="https://www.googleapis.com/auth/drive.file";
function equal(a,b){const x=Buffer.from(a??""),y=Buffer.from(b??"");return x.length===y.length&&timingSafeEqual(x,y)}
function safeQuota(q,n){const l=Number(q?.limit),u=Number(q?.usage);return Number.isSafeInteger(l)&&Number.isSafeInteger(u)&&l>0&&u>=0&&Number.isSafeInteger(n)&&n>0&&n<=20_000_000&&l-u-n>=3_000_000_000}
function selfTest(){
  const cases=[equal("abc","abc"),!equal("abc","abd"),!equal("abc","ab"),safeQuota({limit:"15000000000",usage:"1000000000"},20_000_000),!safeQuota({limit:"15000000000",usage:"12000000000"},1),!safeQuota({},1),!safeQuota({limit:"15000000000",usage:"0"},20_000_001)];
  if(!cases.every(Boolean))throw Error("SELF_TEST_FAILED");console.log("OAuth helper policy assertions passed:",cases.length)
}
export async function authorize(client){
  const verifier=randomBytes(48).toString("base64url");
  const challenge=createHash("sha256").update(verifier).digest("base64url");
  const state=randomBytes(32).toString("base64url");
  let redirect,resolveCode,rejectCode;
  const codePromise=new Promise((resolve,reject)=>{resolveCode=resolve;rejectCode=reject});
  const server=createServer((req,res)=>{
    res.setHeader("Cache-Control","no-store");res.setHeader("Content-Type","text/plain; charset=utf-8");
    if(req.method!=="GET"||!redirect){res.writeHead(404).end("Not found");return}
    const u=new URL(req.url,redirect);
    if(u.pathname!=="/oauth2callback"||req.headers.host!==new URL(redirect).host){res.writeHead(404).end("Not found");return}
    if(!equal(u.searchParams.get("state"),state)){res.writeHead(400).end("Invalid authorization state");return}
    const code=u.searchParams.get("code");
    if(!code||u.searchParams.has("error")){res.writeHead(400).end("Authorization declined");rejectCode(Error("OAUTH_DENIED"));return}
    res.end("Authorization received. Return to your terminal. Account verification is still pending.");
    resolveCode(code);
  });
  let timeout;
  try{
    await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});
    redirect="http://127.0.0.1:"+server.address().port+"/oauth2callback";
    const auth=new URL("https://accounts.google.com/o/oauth2/v2/auth");
    auth.search=new URLSearchParams({client_id:client.client_id,redirect_uri:redirect,response_type:"code",scope:SCOPE,access_type:"offline",prompt:"consent",login_hint:EMAIL,state,code_challenge:challenge,code_challenge_method:"S256"});
    console.log("Open this official Google authorization URL in your browser (do not share it):");
    console.log(auth.href);
    timeout=setTimeout(()=>rejectCode(Error("OAUTH_TIMEOUT")),300000);
    const code=await codePromise;
    const response=await fetch("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({client_id:client.client_id,client_secret:client.client_secret,code,code_verifier:verifier,redirect_uri:redirect,grant_type:"authorization_code"}),redirect:"error",signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw Error("OAUTH_EXCHANGE_FAILED");
    const t=await response.json();
    if(!t.access_token||!t.refresh_token||!t.scope?.split(" ").includes(SCOPE))throw Error("REQUIRED_GRANT_MISSING");
    return t;
  }finally{clearTimeout(timeout);server.close();server.closeAllConnections()}
}
async function main(){
  if(process.argv.includes("--self-test"))return selfTest();
  const [clientPath,mediaPath]=process.argv.slice(2);
  if(!clientPath||!mediaPath)throw Error("DESKTOP_CLIENT_AND_SYNTHETIC_MP4_REQUIRED");
  const bytes=(await stat(mediaPath)).size;
  if(!/\.mp4$/i.test(mediaPath)||bytes<1||bytes>20_000_000)throw Error("SYNTHETIC_MP4_LIMIT");
  if(process.env.GHV_DRIVE_POC_CONFIRM!=="SYNTHETIC_ONLY")throw Error("LIVE_CONFIRMATION_REQUIRED");
  const client=JSON.parse(await readFile(clientPath,"utf8")).installed;
  if(!client?.client_id||!client.client_secret)throw Error("DESKTOP_OAUTH_CLIENT_REQUIRED");
  const t=await authorize(client);
  const res=await fetch("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress),storageQuota(limit,usage)",{headers:{Authorization:"Bearer "+t.access_token},redirect:"error",signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error("DRIVE_ABOUT_FAILED");
  const a=await res.json();
  if(a.user?.emailAddress?.toLowerCase()!==EMAIL)throw Error("WRONG_GOOGLE_ACCOUNT");
  if(!safeQuota(a.storageQuota,bytes))throw Error("DRIVE_QUOTA_BLOCKED");
  console.log("Golden account and quota verified. Running synthetic-only upload/readback.");
  const script=fileURLToPath(new URL("./drive-video-poc-20261205.mjs",import.meta.url));
  const child=spawn(process.execPath,[script,"--live"],{stdio:"inherit",shell:false,env:{...process.env,GHV_GOOGLE_CLIENT_ID:client.client_id,GHV_GOOGLE_CLIENT_SECRET:client.client_secret,GHV_GOOGLE_REFRESH_TOKEN:t.refresh_token,GHV_GOOGLE_EXPECTED_EMAIL:EMAIL,GHV_SYNTHETIC_MP4:mediaPath}});
  const status=await new Promise((resolve,reject)=>{child.once("error",reject);child.once("exit",resolve)});
  if(status!==0)throw Error("TRANSPORT_TEST_FAILED");
  console.log("Synthetic transport complete; no persistent token saved. Production credential setup is separate.");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{await main()}catch(e){console.error("Blocked:",/^[A-Z0-9_]+$/.test(e?.message??"")?e.message:"UNEXPECTED_ERROR");process.exitCode=1}
}
