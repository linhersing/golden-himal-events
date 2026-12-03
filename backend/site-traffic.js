const canonical='https://goldenhimalpalace.com';
const clock=()=>Math.floor(Date.now()/1000);
const dayAt=now=>new Date((now+20700)*1000).toISOString().slice(0,10);
const dbFor=env=>env.E2E_DB||env.DB;
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(status===429?{'Retry-After':'600'}:{})}});
export const trafficOrigin=(request,env)=>new URL(request.url).origin===(env.SITE_TRAFFIC_ORIGIN||canonical);
const enabled=env=>env.SITE_TRAFFIC_ENABLED==='true'&&Boolean(dbFor(env));
const requestWindows=new Map();
function allowRequest(source,now){
 // Best-effort per-isolate budget, ahead of D1. The atomic database limit still
 // caps new visits across isolates. This is not a replacement for edge DDoS controls.
 let entry=requestWindows.get(source);
 if(!entry||now<entry.start||now-entry.start>=60){
  if(requestWindows.size>=4096)requestWindows.delete(requestWindows.keys().next().value);
  entry={start:now,count:0};requestWindows.set(source,entry);
 }
 return ++entry.count<=240;
}

async function digest(env,value){
 if(typeof env.STAGING_IDENTITY_SECRET!=='string'||env.STAGING_IDENTITY_SECRET.length<32)throw Error('traffic_key_unavailable');
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.STAGING_IDENTITY_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const bytes=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode('site-traffic:v1:'+value));
 return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
}
async function payload(request){
 if(Number(request.headers.get('Content-Length'))>256)return {error:413};
 const reader=request.body?.getReader();if(!reader)return {error:400};
 const chunks=[];let length=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>256){await reader.cancel();return {error:413}}chunks.push(value)}
  const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
  const body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(!body||Object.keys(body).length!==1||typeof body.session_id!=='string'||! /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.session_id))return {error:400};
  return body;
 }catch{return {error:400}}finally{reader.releaseLock()}
}

export async function siteTrafficStats(env,history=false,now=clock()){
 if(!enabled(env))throw Error('traffic_unavailable');
 const db=dbFor(env),queries=[db.prepare('SELECT total,since FROM ghv_site_traffic_totals WHERE id=1'),
  db.prepare('SELECT COUNT(*) AS online FROM ghv_site_traffic_sessions WHERE last_seen_at>?').bind(now-300)];
 if(history)queries.push(db.prepare('SELECT day,visits FROM ghv_site_traffic_daily WHERE day>=? ORDER BY day DESC LIMIT 7').bind(dayAt(now-6*86400)));
 const [summary,presence,daily]=await db.batch(queries);
 const totals=summary.results?.[0];if(!totals)throw Error('traffic_unavailable');
 const result={ok:true,total:Number(totals.total),online:Number(presence.results[0].online),since:Number(totals.since),as_of:now,online_window_seconds:300,session_idle_seconds:1800,historical_imported:false};
 if(history){result.today=Number(daily.results.find(row=>row.day===dayAt(now))?.visits||0);const recorded=new Map(daily.results.map(row=>[row.day,Number(row.visits)]));result.days=Array.from({length:7},(_,i)=>dayAt(now-i*86400)).filter(day=>day>=dayAt(Number(totals.since))).map(day=>({day,visits:recorded.get(day)||0}));result.time_zone='Asia/Kathmandu'}
 return result;
}

async function publicStats(env,now){
 // Shared edge cache prevents each heartbeat from scanning all online rows.
 // No account data or request-specific identifiers enter this cache.
 const cache=globalThis.caches?.default;
 const ttl=env.SITE_TRAFFIC_CACHE_SECONDS==='0'?0:30;
 if(!cache||!ttl)return siteTrafficStats(env,false,now);
 const key=new Request((env.SITE_TRAFFIC_ORIGIN||canonical)+'/api/staging/site-traffic?summary=v1');
 try{
  const hit=await cache.match(key);
  if(hit){const data=await hit.json();if(data.as_of>now-ttl&&data.as_of<=now)return data}
 }catch{}
 const data=await siteTrafficStats(env,false,now);
 try{await cache.put(key,Response.json(data,{headers:{'Cache-Control':'public, max-age='+ttl}}))}catch{}
 return data;
}

export async function handleSiteTraffic(request,env){
 if(!trafficOrigin(request,env))return response({ok:false,error:'not_found'},404);
 if(!['GET','POST'].includes(request.method))return response({ok:false,error:'method_not_allowed'},405);
 if(!enabled(env))return response({ok:false,error:'traffic_unavailable'},503);
 if(request.method==='POST'){
  if(request.headers.get('Origin')!==new URL(request.url).origin||['cross-site','same-site'].includes(request.headers.get('Sec-Fetch-Site')))return response({ok:false,error:'origin_denied'},403);
  if(/bot|spider|crawler|curl|wget/i.test(request.headers.get('User-Agent')||''))return response({ok:false,error:'crawler_not_counted'},403);
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return response({ok:false,error:'invalid_traffic_payload'},400);
 }
 try{
  const now=clock();
  const source=await digest(env,'source:'+dayAt(now)+':'+(request.headers.get('CF-Connecting-IP')||'unknown'));
  if(!allowRequest(source,now))return response({ok:false,error:'traffic_rate_limited'},429);
  if(request.method==='POST'){
   const body=await payload(request);if(body.error)return response({ok:false,error:'invalid_traffic_payload'},body.error);
   const id=await digest(env,'session:'+body.session_id);
   // Daily keyed source digest expires with the session row. Never persist raw
   // IP, user agent, requested URL, account or contact information.
   const setting=Number(env.SITE_TRAFFIC_NEW_SESSION_LIMIT||120);
   const limit=Number.isSafeInteger(setting)&&setting>=1&&setting<=1000?setting:120;
   const db=dbFor(env);
   const claim=await db.prepare(`INSERT INTO ghv_site_traffic_sessions(id_hash,source_hash,started_at,last_seen_at,day)
    SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM ghv_site_traffic_sessions WHERE id_hash=? AND last_seen_at>?)
     OR (SELECT COUNT(*) FROM ghv_site_traffic_sessions WHERE source_hash=? AND started_at>?)<?
    ON CONFLICT(id_hash) DO UPDATE SET source_hash=excluded.source_hash,
     started_at=CASE WHEN ghv_site_traffic_sessions.last_seen_at<=? THEN excluded.started_at ELSE ghv_site_traffic_sessions.started_at END,
     day=CASE WHEN ghv_site_traffic_sessions.last_seen_at<=? THEN excluded.day ELSE ghv_site_traffic_sessions.day END,
     last_seen_at=excluded.last_seen_at WHERE ghv_site_traffic_sessions.last_seen_at<=?`)
    .bind(id,source,now,now,dayAt(now),id,now-1800,source,now-600,limit,now-1800,now-1800,now-90).run();
   if(!claim.meta?.changes&&!await db.prepare('SELECT 1 AS present FROM ghv_site_traffic_sessions WHERE id_hash=?').bind(id).first())return response({ok:false,error:'traffic_rate_limited'},429);
  }
  return response(await publicStats(env,now));
 }catch{return response({ok:false,error:'traffic_unavailable'},503)}
}

export async function pruneSiteTraffic(env){
 if(!enabled(env))return;
 try{await dbFor(env).prepare('DELETE FROM ghv_site_traffic_sessions WHERE id_hash IN (SELECT id_hash FROM ghv_site_traffic_sessions WHERE last_seen_at<? LIMIT 1000)').bind(clock()-86400).run()}catch{}
}
