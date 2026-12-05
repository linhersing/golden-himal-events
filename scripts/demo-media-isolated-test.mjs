import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {isolatedStaffRuntime,fixtures} from '../tests/fixtures/staff-workerd.mjs';
import {createLocalMediaInspector} from './local-media-inspector.mjs';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
const repo=resolve('.'),deps=resolve(process.argv[2]);
const runtime=await isolatedStaffRuntime(repo,deps);
try {
 const r=await runtime.fetchFor('member','/api/e2e/demo-media/list?application_id='+fixtures[0].id);
 assert.equal(r.status,404);
 assert.equal(r.data.error,'demo_media_disabled');
 console.log('Media isolation guard passed');
}finally{await runtime.close();}

if(!process.env.GHV_FFMPEG||!process.env.GHV_FFPROBE||!process.env.GHV_MEDIA_MP4)throw Error('Set GHV_FFMPEG, GHV_FFPROBE and GHV_MEDIA_MP4 to real local fixtures.');
const inspector=createLocalMediaInspector({ffmpegPath:process.env.GHV_FFMPEG,ffprobePath:process.env.GHV_FFPROBE});
let inspectionHook,inspectionResponse,backupProof;
const evidence=resolve(process.argv[3]||'test-results/local-media');await mkdir(evidence,{recursive:true});
async function backupAndRestore(db){
 const schema=(await db.prepare("SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT GLOB '_cf_*' AND sql IS NOT NULL ORDER BY type,name").all()).results;
 const tables={};
 for(const {name,type} of schema){if(type==='table')tables[name]=(await db.prepare('SELECT * FROM "'+name.replaceAll('"','""')+'"').all()).results}
 const snapshot={fictionalOnly:true,schema,tables},text=JSON.stringify(snapshot),sha256=createHash('sha256').update(text).digest('hex');
 await writeFile(join(evidence,'before-media-migration-fictional.json'),text);
 const restored=new DatabaseSync(':memory:');
 try{
  restored.exec('PRAGMA foreign_keys=OFF');
  for(const s of schema.filter(s=>s.type==='table'))restored.exec(s.sql);
  for(const [table,rows] of Object.entries(tables))for(const row of rows){const fields=Object.keys(row);restored.prepare('INSERT INTO "'+table+'"('+fields.map(f=>'"'+f+'"').join(',')+') VALUES('+fields.map(()=>'?').join(',')+')').run(...fields.map(f=>row[f]))}
  for(const s of schema.filter(s=>s.type!=='table'))restored.exec(s.sql);
  for(const [table,rows] of Object.entries(tables))assert.equal(restored.prepare('SELECT COUNT(*) AS n FROM "'+table+'"').get().n,rows.length);
  assert.deepEqual(restored.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{restored.close()}
 return {sha256,restored:true,tables:Object.fromEntries(Object.entries(tables).map(([k,v])=>[k,v.length])),snapshot};
}
const local=await isolatedStaffRuntime(repo,deps,join(repo,'dist'),{demoMedia:true,mediaInspector:async request=>{
 const response=inspectionResponse?await inspectionResponse(request):await inspector(request);if(inspectionHook)await inspectionHook();return response;
},beforeDemoMediaMigration:async db=>{
 // Historical 90-point result belongs to another fictional application.
 await db.prepare('INSERT INTO e2e_judge_scores VALUES(?,?,55,35,1,1)').bind(fixtures[1].id,'01000000-0000-4000-a000-000000000002').run();
 backupProof=await backupAndRestore(db);
}});
const checks={environment:'LOCAL Miniflare workerd / D1 / private R2 only',outbound:'denied',cases:[]};
const pass=s=>{checks.cases.push(s);console.log('PASS '+s)};
const p='/api/e2e/demo-media/';
const sample=fixtures[0],db=local.db;
const get=(role,route)=>local.fetchFor(role,p+route);
const post=(role,route,body)=>local.fetchFor(role,p+route,body);
async function ok(response,status=200){assert.equal(response.status,status,JSON.stringify(response.data));assert.equal(response.data.ok,true);return response.data}
const mp4=await readFile(process.env.GHV_MEDIA_MP4);
async function prepare(slot,bytes=mp4.length,type='video/mp4'){
 const list=await ok(await get('member','list?application_id='+sample.id));
 return ok(await post('member','intents',{application_id:sample.id,slot,expectedVersion:list.version,bytes,contentType:type}),201);
}
async function send(i,bytes=mp4){
 for(let index=0;index<Math.ceil(bytes.length/i.chunkBytes);index++){
  const r=await local.requestFor('member',p+'chunk?id='+i.id+'&index='+index,bytes.subarray(index*i.chunkBytes,(index+1)*i.chunkBytes),'application/octet-stream');
  assert.equal(r.status,200,await r.text());
 }
}
try{
 for(const [table,rows] of Object.entries(backupProof.snapshot.tables)){
  const current=(await db.prepare('SELECT * FROM "'+table+'"').all()).results;
  assert.deepEqual(current,rows,'Migration must not change existing '+table);
 }
 checks.backup={...backupProof,snapshot:undefined};pass('pre-migration fictional backup restored independently with counts and FK check; additive migration preserved all rows');
 // Reversible fixtures only: same existing registration and song table, no cloned schema.
 await db.prepare('DELETE FROM e2e_test_application_approvals WHERE application_id=?').bind(sample.id).run();
 for(let n=2;n<=5;n++)await db.prepare('INSERT INTO e2e_demo_2027_videos VALUES(?,?,?,?,?,?,?)').bind(sample.id,n,'TEST Song '+n,'TEST Artist','Nepali','https://youtu.be/0000000TES'+n,Date.now()/1000|0).run();
 const before=(await db.prepare('SELECT * FROM e2e_demo_2027_videos WHERE application_id=? ORDER BY position').bind(sample.id).all()).results;
 assert.equal((await get('guest','list?application_id='+sample.id)).status,401);
 assert.equal((await get('member','list?application_id='+fixtures[1].id)).status,404);
 assert.equal((await get('reviewer','list?application_id='+sample.id)).status,404);
 const initial=await ok(await get('member','list?application_id='+sample.id));assert.equal(initial.slots.length,5);assert.equal(initial.editable,true);
 pass('authenticated list, five existing slots, cross-account and final_only reviewer isolation');
 for(const [slot,bytes,contentType] of [[6,mp4.length,'video/mp4'],[0,mp4.length,'video/mp4'],[1,100000001,'video/mp4'],[1,1,'text/html']]){
  const r=await post('member','intents',{application_id:sample.id,slot,expectedVersion:initial.version,bytes,contentType});assert.equal(r.data.ok,false);
 }
 assert.equal((await post('organizer','intents',{application_id:sample.id,slot:1,expectedVersion:initial.version,bytes:mp4.length,contentType:'video/mp4'})).status,404);
 assert.equal((await local.requestFor('member',p+'intents',{application_id:sample.id},'application/json',{Origin:'https://evil.invalid'})).status,403);
 assert.equal((await local.requestFor('member',p+'chunk?id=unknown&index=0',Buffer.alloc(1048577),'application/octet-stream')).status,404);
 pass('sixth slot, oversized file, MIME and wrong-role upload rejected');

 const first=await prepare(1);
 assert.equal((await post('member','complete',{id:first.id})).data.error,'chunks_incomplete');
 const firstChunk=mp4.subarray(0,first.chunkBytes);
 const chunk=await local.requestFor('member',p+'chunk?id='+first.id+'&index=0',firstChunk,'application/octet-stream');assert.equal(chunk.status,200);
 const again=await local.requestFor('member',p+'chunk?id='+first.id+'&index=0',firstChunk,'application/octet-stream');assert.equal(again.status,200);
 const changed=Buffer.from(firstChunk);changed[0]^=255;
 assert.equal((await local.requestFor('member',p+'chunk?id='+first.id+'&index=0',changed,'application/octet-stream')).status,409);
 assert.equal((await local.requestFor('reviewer',p+'chunk?id='+first.id+'&index=0',firstChunk,'application/octet-stream')).status,404);
 const resumed=await ok(await get('member','status?id='+first.id));assert.deepEqual(resumed.received,[0]);
 assert.equal((await get('organizer','status?id='+first.id)).status,404);
 await send(first);
 const saved=await ok(await post('member','complete',{id:first.id}));assert.equal(saved.status,'ready');
 await ok(await post('member','complete',{id:first.id}));
 pass('actual chunk storage, disconnected-client status readback, same-chunk retry, conflict and idempotent complete');

 const full=await local.requestFor('organizer',saved.play_url);assert.equal(full.status,200);assert.deepEqual(Buffer.from(await full.arrayBuffer()),mp4);
 assert.match(full.headers.get('cache-control'),/no-store/);assert.equal(full.headers.get('content-type'),'video/mp4');
 assert.equal((await local.requestFor('reviewer',saved.play_url)).status,404);
 assert.equal((await local.requestFor('guest',saved.play_url)).status,401);
 const ranged=await local.requestFor('organizer',saved.play_url,undefined,undefined,{Range:'bytes=0-99'});
 assert.equal(ranged.status,206);assert.equal(ranged.headers.get('Content-Range'),'bytes 0-99/'+mp4.length);assert.deepEqual(Buffer.from(await ranged.arrayBuffer()),mp4.subarray(0,100));
 const suffix=await local.requestFor('member',saved.play_url,undefined,undefined,{Range:'bytes=-30'});assert.equal(suffix.status,206);assert.deepEqual(Buffer.from(await suffix.arrayBuffer()),mp4.subarray(-30));
 for(const Range of ['bytes=999999999-','bytes=20-10','bytes=-0','bytes=0-2,8-9','garbage'])assert.equal((await local.requestFor('organizer',saved.play_url,undefined,undefined,{Range})).status,416);
 const key=await db.prepare('SELECT object_key FROM e2e_demo_media_intents WHERE id=?').bind(first.id).first();
 assert.equal((await local.mediaBucket.head(key.object_key)).size,mp4.length);
 pass('private R2 exact byte readback; organizer/member playback and anonymous/reviewer denial');

 for(let slot=2;slot<=5;slot++){
  const i=await prepare(slot);await send(i);await ok(await post('member','complete',{id:i.id}));
 }
 const afterList=await ok(await get('organizer','list?application_id='+sample.id));assert.equal(afterList.slots.filter(s=>s.has_upload).length,5);
 assert.deepEqual((await db.prepare('SELECT * FROM e2e_demo_2027_videos WHERE application_id=? ORDER BY position').bind(sample.id).all()).results,before);
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM e2e_demo_media_attachments WHERE application_id=?').bind(sample.id).first()).n,5);
 pass('five real uploads independently inspected and attached, legacy song/link rows exactly preserved');

 const payload={application_id:sample.id,stage_name:'TEST Renamed without losing uploads',...Object.fromEntries(['song_title','original_artist','song_language','demo_url'].map(k=>[k,before[0][k]])),demo_entries:before.map(({song_title,original_artist,song_language,demo_url})=>({song_title,original_artist,song_language,demo_url}))};
 await ok(await local.fetchFor('member','/api/e2e/update-application',payload));
 assert.deepEqual((await ok(await get('organizer','list?application_id='+sample.id))).slots.map(s=>s.intent_id),afterList.slots.map(s=>s.intent_id));
 pass('ordinary legacy application save preserves all five uploaded attachments');

 const outage=await prepare(1);await send(outage);
 inspectionResponse=async request=>{await request.arrayBuffer();return new Response(null,{status:503})};
 assert.equal((await post('member','complete',{id:outage.id})).status,503);
 assert.equal((await ok(await get('member','status?id='+outage.id))).status,'pending');inspectionResponse=null;
 const replaced=await ok(await post('member','complete',{id:outage.id}));assert.equal(replaced.status,'ready');
 const retired=await db.prepare('SELECT status,object_key FROM e2e_demo_media_intents WHERE id=?').bind(first.id).first();assert.equal(retired.status,'cancelled');assert.equal(await local.mediaBucket.head(retired.object_key),null);
 pass('inspector503 keeps retryable chunks; retry commits and retires only superseded media with audit');

 const successor=await prepare(5);await send(successor);
 inspectionResponse=async request=>{await request.arrayBuffer();return new Response(null,{status:422})};
 inspectionHook=async()=>{
  await db.prepare("UPDATE e2e_demo_media_intents SET status='ready',lease_token='successor-lease' WHERE id=?").bind(successor.id).run();
  await db.prepare('UPDATE e2e_demo_media_attachments SET intent_id=? WHERE application_id=? AND slot=5').bind(successor.id,sample.id).run();inspectionHook=null;
 };
 assert.equal((await post('member','complete',{id:successor.id})).status,422);inspectionResponse=null;
 const successorKey=(await db.prepare('SELECT object_key FROM e2e_demo_media_intents WHERE id=?').bind(successor.id).first()).object_key;
 assert.equal((await local.mediaBucket.head(successorKey)).size,mp4.length);
 pass('stale inspection lease cannot delete a successor ready object');

 const beforeApprovalList=await ok(await get('organizer','list?application_id='+sample.id));

 const stale=await prepare(1);await send(stale);
 inspectionHook=async()=>{await db.prepare('INSERT INTO e2e_test_application_approvals VALUES(?,?,?)').bind(sample.id,'01000000-0000-4000-a000-000000000001',Date.now()/1000|0).run();inspectionHook=null};
 const staleResult=await post('member','complete',{id:stale.id});assert.equal(staleResult.status,409);assert.equal(staleResult.data.error,'entry_locked');
 const afterApproval=await ok(await get('organizer','list?application_id='+sample.id));
 assert.deepEqual(afterApproval.slots.map(s=>s.intent_id),beforeApprovalList.slots.map(s=>s.intent_id));
 assert.equal((await get('reviewer','list?application_id='+sample.id)).status,404);
 assert.equal((await prepare(1).catch(e=>({failed:true}))).failed,true);
 pass('approval during inspection prevents stale commit; five attachments preserved after approval and re-read');

 await db.prepare('DELETE FROM e2e_test_application_approvals WHERE application_id=?').bind(sample.id).run();
 const invalid=await prepare(1,32);await send(invalid,Buffer.alloc(32));
 const failed=await post('member','complete',{id:invalid.id});assert.equal(failed.status,422);assert.equal(failed.data.error,'media_not_verified');
 assert.equal(await local.mediaBucket.head((await db.prepare('SELECT object_key FROM e2e_demo_media_intents WHERE id=?').bind(invalid.id).first()).object_key),null);
 pass('actual invalid bytes rejected despite declared MP4 MIME and no published attachment');
 const exp=await prepare(1);await db.prepare('UPDATE e2e_demo_media_intents SET expires_at=0 WHERE id=?').bind(exp.id).run();
 assert.equal((await post('member','complete',{id:exp.id})).status,410);await ok(await post('member','cancel',{id:exp.id}));
 const cancelled=await prepare(2);await send(cancelled);await ok(await post('member','cancel',{id:cancelled.id}));
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM e2e_demo_media_chunks WHERE intent_id=?').bind(cancelled.id).first()).n,0);
 pass('expired upload rejected and cancellation deletes private chunks');
 const malformed=await prepare(1);
 assert.equal((await local.requestFor('member',p+'chunk?id='+malformed.id+'&index=0',Buffer.alloc(1048577),'application/octet-stream')).status,413);
 assert.equal((await local.requestFor('member',p+'chunk?id='+malformed.id+'&index=0',Buffer.alloc(1),'application/octet-stream')).status,422);
 assert.equal((await local.requestFor('member',p+'chunk?id='+malformed.id+'&index=-1',Buffer.alloc(1),'application/octet-stream')).status,422);
 await ok(await post('member','cancel',{id:malformed.id}));
 for(const [status,phase] of [['withdrawn','demo'],['rejected','demo'],['submitted','qualifier']]){
  await db.prepare('UPDATE e2e_applications SET status=?,phase=? WHERE id=?').bind(status,phase,sample.id).run();
  assert.equal((await post('member','intents',{application_id:sample.id,slot:1,expectedVersion:(await db.prepare('SELECT updated_at AS v FROM e2e_applications WHERE id=?').bind(sample.id).first()).v,bytes:mp4.length,contentType:'video/mp4'})).status,409);
 }
 pass('stream body cap, wrong chunk length/index, withdrawn, rejected and non-demo entries rejected');
 const auditRows=(await db.prepare('SELECT action,result FROM e2e_demo_media_audit ORDER BY occurred_at').all()).results;
 assert(auditRows.some(r=>r.action==='attach'&&r.result==='success'));
 assert(auditRows.some(r=>r.result==='entry_locked'));assert(auditRows.some(r=>r.result==='media_not_verified'));
 await assert.rejects(db.prepare("UPDATE e2e_demo_media_audit SET result='changed'").run());
 const historical=await db.prepare('SELECT technique,interpretation FROM e2e_judge_scores WHERE application_id=?').bind(fixtures[1].id).first();
 assert.deepEqual(historical,{technique:55,interpretation:35});checks.preservedHistoricalScore=90;
 checks.audit=auditRows;checks.attachments=afterApproval.slots;checks.migrations=local.migrations;
 await writeFile(join(evidence,'media-d1-r2-evidence.json'),JSON.stringify(checks,null,2));
 console.log(JSON.stringify({passed:checks.cases.length,evidence},null,2));
}finally{await local.close()}
