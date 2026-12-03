import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import worker from '../backend/staging-registration-worker.js';
import {bulkFixture} from './fixtures/registration-bulk.mjs';
import {pruneSiteTraffic} from '../backend/site-traffic.js';

const origin='https://example.invalid',base=Math.floor(Date.parse('2026-12-03T08:00:00Z')/1000);
const session=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
function fixture(t,{migrated=true}={}){
 const f=bulkFixture(1);t.after(()=>f.close());let now=base;
 t.mock.method(Date,'now',()=>now*1000);
 if(migrated){f.sqlite.exec(readFileSync(new URL('../backend/migrations/1022_site_traffic.sql',import.meta.url),'utf8'));f.sqlite.prepare('UPDATE ghv_site_traffic_totals SET since=? WHERE id=1').run(base)}
 const env={...f.env,E2E_DB:f.env.DB,SITE_TRAFFIC_ENABLED:'true',SITE_TRAFFIC_CACHE_SECONDS:'0',SITE_TRAFFIC_ORIGIN:origin};
 const request=(body,extra={})=>worker.fetch(new Request(origin+'/api/staging/site-traffic',{
  method:body===undefined?'GET':'POST',headers:{Origin:origin,'CF-Connecting-IP':'198.51.100.7','User-Agent':'ExampleBrowser/1.0',...(body===undefined?{}:{'Content-Type':'application/json'}),...extra},
  ...(body===undefined?{}:{body:JSON.stringify(body)})
 }),env,{});
 const admin=role=>worker.fetch(new Request(origin+'/api/e2e/organizer-traffic',{headers:role?{Cookie:'__Host-ghv-e2e='+createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update(role).digest('hex')}: {}}),env,{});
 return {...f,env,request,admin,advance:seconds=>{now+=seconds}};
}

test('anonymous activity deduplicates refreshes and concurrent tabs, with accurate online expiry',async t=>{
 const f=fixture(t);
 assert.equal((await (await f.request()).json()).total,0);
 const same=await Promise.all(Array.from({length:12},()=>f.request({session_id:session(1)})));
 assert.ok(same.every(r=>r.status===200));
 await f.request({session_id:session(2)});
 let data=await (await f.request()).json();assert.equal(data.total,2);assert.equal(data.online,2);
 f.advance(300);data=await (await f.request()).json();assert.equal(data.total,2);assert.equal(data.online,0);
 await f.request({session_id:session(1)});data=await (await f.request()).json();assert.equal(data.total,2);assert.equal(data.online,1);
 f.advance(1800);await f.request({session_id:session(1)});assert.equal((await (await f.request()).json()).total,3);
 assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM e2e_applications').get().n,1);
});

test('traffic rejects malformed, foreign and crawler writes without storing identity data',async t=>{
 const f=fixture(t);
 assert.equal((await f.request({session_id:session(1)}, {Origin:'https://other.invalid'})).status,403);
 assert.equal((await f.request({session_id:session(1)}, {'Sec-Fetch-Site':'cross-site'})).status,403);
 assert.equal((await f.request({session_id:session(1)}, {'User-Agent':'Googlebot'})).status,403);
 assert.equal((await f.request({session_id:'bad'})).status,400);
 assert.equal((await f.request({session_id:'---------0000-4000-8000-000000000001'})).status,400);
 assert.equal((await f.request({session_id:session(1),email:'private@example.invalid'})).status,400);
 await f.request({session_id:session(1)});
 const stored=JSON.stringify(f.sqlite.prepare('SELECT * FROM ghv_site_traffic_sessions').all());
 assert.doesNotMatch(stored,/198\.51\.100\.7|private@example|ExampleBrowser|10000000-0000/);
 assert.equal((await (await f.request()).json()).total,1);
 f.env.SITE_TRAFFIC_ENABLED='false';assert.equal((await f.request()).status,503);
});

test('source limits protect new visits but permit existing sessions to stay online',async t=>{
 const f=fixture(t);f.env.SITE_TRAFFIC_NEW_SESSION_LIMIT='3';
 for(let i=1;i<=3;i++)assert.equal((await f.request({session_id:session(i)})).status,200);
 assert.equal((await f.request({session_id:session(4)})).status,429);
 f.advance(301);assert.equal((await f.request({session_id:session(1)})).status,200);
 const data=await (await f.request()).json();assert.equal(data.total,3);assert.equal(data.online,1);
});

test('organizer history remains role protected and repeat migration preserves real totals',async t=>{
 const f=fixture(t);await f.request({session_id:session(1)});
 for(const [role,status] of [[null,401],['member',403],['reviewer',403],['organizer',200]])assert.equal((await f.admin(role)).status,status);
 const response=await f.admin('organizer'),history=await response.json();
 assert.equal(response.headers.get('Cache-Control'),'no-store');
 assert.equal(history.today,1);assert.equal(history.days[0].day,'2026-12-03');
 assert.doesNotMatch(JSON.stringify(history),/"session_id"|source_hash|198\.51/);
 f.sqlite.exec(readFileSync(new URL('../backend/migrations/1022_site_traffic.sql',import.meta.url),'utf8'));
 assert.equal((await (await f.request()).json()).total,1);
});

test('missing statistics schema fails without breaking the existing member/staff API',async t=>{
 const f=fixture(t,{migrated:false});
 assert.equal((await f.request()).status,503);
 const role='organizer',cookie=createHmac('sha256',f.env.STAGING_IDENTITY_SECRET).update(role).digest('hex');
 const response=await worker.fetch(new Request(origin+'/api/e2e/me',{headers:{Cookie:'__Host-ghv-e2e='+cookie}}),f.env,{});
 assert.equal(response.status,200);
});

test('Nepal day rollover and pruning preserve cumulative counts without retaining old session data',async t=>{
 const f=fixture(t);
 await f.request({session_id:session(1)});
 // 18:15 UTC is midnight in Nepal. Session activity is attributed to its start day.
 f.advance(10*3600+15*60);await f.request({session_id:session(2)});
 const history=await (await f.admin('organizer')).json();
 assert.equal(history.today,1);assert.deepEqual(history.days.map(x=>x.day),['2026-12-04','2026-12-03']);
 f.advance(86401);await pruneSiteTraffic(f.env);
 assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM ghv_site_traffic_sessions').get().n,0);
 assert.equal((await (await f.request()).json()).total,2);
 assert.equal(f.sqlite.prepare('SELECT SUM(visits) n FROM ghv_site_traffic_daily').get().n,2);
});

test('failed counter trigger rolls back session and aggregate mutations together',async t=>{
 const f=fixture(t);f.sqlite.exec("CREATE TRIGGER reject_daily BEFORE INSERT ON ghv_site_traffic_daily BEGIN SELECT RAISE(ABORT,'TEST failure'); END;");
 assert.equal((await f.request({session_id:session(1)})).status,503);
 assert.equal(f.sqlite.prepare('SELECT total FROM ghv_site_traffic_totals').get().total,0);
 assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM ghv_site_traffic_sessions').get().n,0);
 f.sqlite.exec('DROP TRIGGER reject_daily');
 assert.equal((await f.request({session_id:session(1)})).status,200);
 assert.equal((await (await f.request()).json()).total,1);
});

test('public summary cache bounds online reads and never caches organizer history',async t=>{
 const f=fixture(t);f.env.SITE_TRAFFIC_CACHE_SECONDS='30';
 const saved=Object.getOwnPropertyDescriptor(globalThis,'caches');let cached;
 Object.defineProperty(globalThis,'caches',{configurable:true,value:{default:{match:async()=>cached?.clone(),put:async(_key,value)=>{cached=value.clone()}}}});
 t.after(()=>{if(saved)Object.defineProperty(globalThis,'caches',saved);else delete globalThis.caches});
 await f.request({session_id:session(1)});
 const cachedView=await (await f.request({session_id:session(2)})).json();assert.equal(cachedView.total,1);
 assert.equal((await (await f.admin('organizer')).json()).total,2);
 f.advance(31);assert.equal((await (await f.request()).json()).total,2);
});

test('repeated requests are bounded before database work, beyond the new-session cap',async t=>{
 const f=fixture(t);let limited=false;
 for(let i=0;i<241;i++){const r=await f.request();if(r.status===429){limited=true;break}}
 assert.equal(limited,true);
 f.advance(61);assert.equal((await f.request()).status,200);
});
