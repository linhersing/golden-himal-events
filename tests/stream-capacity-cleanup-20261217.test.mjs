import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readFileSync as readSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {resolveStreamBudgetSeconds,planSourceReservation} from '../backend/stream-source-v2-TEST.js';
import {makeV2Ledger} from '../backend/stream-ledger-v2-TEST.js';
import {drainStreamV2Cleanup} from '../backend/stream-cleanup-cron-TEST.js';
import {streamMemberAuthorized} from '../backend/stream-intake-route-TEST.js';

function makeDb(t){
 const s=new DatabaseSync(':memory:');
 t.after(()=>s.close());
 for(const m of ['1029_stream_intents_TEST_ONLY.sql','1030_stream_sources_v2_TEST_ONLY.sql']){
  s.exec(readSync(new URL('../backend/migrations/'+m,import.meta.url),'utf8'));
 }
 const db={
  prepare(sql){
   const exec=(...a)=>({
    async run(){return {meta:{changes:Number(s.prepare(sql).run(...a).changes)}}},
    async first(){return s.prepare(sql).get(...a)||null},
    async all(){return {results:s.prepare(sql).all(...a)}}
   });
   return {...exec(),bind(...a){return exec(...a)}};
  }
 };
 return {s,db};
}

test('resolveStreamBudgetSeconds keeps 6000s default, clamps safely, and wrangler.jsonc sets 54000s (900 min)',async()=>{
 assert.equal(resolveStreamBudgetSeconds(undefined),6000);
 assert.equal(resolveStreamBudgetSeconds({GHV_STREAM_BUDGET_SECONDS:'1000'}),6000);
 assert.equal(resolveStreamBudgetSeconds({GHV_STREAM_BUDGET_SECONDS:'abc'}),6000);
 assert.equal(resolveStreamBudgetSeconds({GHV_STREAM_BUDGET_SECONDS:'54000'}),54000);
 assert.equal(resolveStreamBudgetSeconds({GHV_STREAM_BUDGET_SECONDS:'9999999'}),600000);
 assert.equal(planSourceReservation({availableSeconds:54000,localReservedSeconds:53610,budgetLimitSeconds:54000}).ok,true);
 assert.equal(planSourceReservation({availableSeconds:54000,localReservedSeconds:53611,budgetLimitSeconds:54000}).error,'capacity_limit');
 const cfg=JSON.parse(await readFile(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(cfg.vars.GHV_STREAM_BUDGET_SECONDS,'54000');
 assert.equal(cfg.vars.STAGING_STREAM_OPEN_TO_ALL_MEMBERS,'true','all-member Stream upload enabled for Jan 1 launch readiness');
 assert.equal(cfg.vars.STAGING_PASSWORD_SIGNUP_ENABLED,'true','no-Email password backup signup enabled to protect against Resend daily cap');
});

test('effective V2 ledger releases unused 300s after ready direct original or reclaimed clipped raw source',async t=>{
 const {s,db}=makeDb(t);
 const ledger=makeV2Ledger(db);
 const now=1_800_000_000;
 // Insert a ready clipped row whose raw source has NOT yet been reclaimed (counts 390s)
 const srcA='a'.repeat(32),clipA='b'.repeat(32);
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid,clip_uid,source_seconds,clip_start,clip_end,final_seconds) VALUES('r1','m1','2027-01',1,'rk1',?,?,0,200000000,'mp4',390,'ready',?,?,150,10,100,90)").run(now,now+7200,srcA,clipA);
 // With availableSeconds = 480, 390 + 390 > 480 -> blocked before raw source reclaim
 assert.equal((await ledger.reserve({actor:{id:'m2',role:'member'},id:'r2',requestKey:'rk2',position:1,name:'song.mp4',bytes:1000000,now,availableSeconds:480,authorized:true,budgetLimitSeconds:54000})).ok,false);
 // Once cron marks raw source reclaimed (next_check_at = -2), effective usage drops from 390 -> 90; 90 + 390 = 480 -> allowed!
 s.prepare("UPDATE e2e_stream_sources_v2_test SET next_check_at=-2 WHERE id='r1'").run();
 assert.equal((await ledger.reserve({actor:{id:'m2',role:'member'},id:'r2',requestKey:'rk2',position:1,name:'song.mp4',bytes:1000000,now,availableSeconds:480,authorized:true,budgetLimitSeconds:54000})).ok,true);
});

test('drainStreamV2Cleanup reclaims verified clipped raw sources, cleans expired orphans, never deletes submitted receipts, and alerts >=80%',async t=>{
 const {s,db}=makeDb(t);
 const now=1_800_000_000;
 const srcClipped='1'.repeat(32),clipReady='2'.repeat(32);
 const srcUnready='3'.repeat(32),clipNotReady='4'.repeat(32);
 const srcOrphan='5'.repeat(32),srcPendingDel='6'.repeat(32),srcSubmitted='7'.repeat(32);

 // 1. Clipped ready row -> should verify clipReady, delete srcClipped, mark next_check_at=-2
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid,clip_uid,source_seconds,clip_start,clip_end,final_seconds) VALUES('clipped','m1','2027-01',1,'rk1',?,?,0,200000,'mp4',390,'ready',?,?,160,0,90,90)").run(now-100,now+7200,srcClipped,clipReady);
 // 2. Clipped row whose clip is NOT ready on provider -> must NOT delete srcUnready!
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid,clip_uid,source_seconds,clip_start,clip_end,final_seconds) VALUES('unready','m2','2027-01',1,'rk2',?,?,0,200000,'mp4',390,'ready',?,?,160,0,90,90)").run(now-100,now+7200,srcUnready,clipNotReady);
 // 3. Expired abandoned upload -> should delete srcOrphan and mark deleted
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid) VALUES('orphan','m3','2027-01',1,'rk3',?,?,0,200000,'mp4',390,'source_issued',?)").run(now-9000,now-600,srcOrphan);
 // 4. Stuck delete_pending tombstone -> should retry delete and mark deleted
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid) VALUES('pendingdel','m4','2027-01',1,'rk4',?,?,-1,200000,'mp4',390,'invalid',?)").run(now-500,now+7200,srcPendingDel);
 // 5. Submitted direct original (in receipts) -> must NEVER be deleted
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid,source_seconds,final_seconds) VALUES('submitted','m5','2027-01',1,'rk5',?,?,0,200000,'mp4',390,'ready',?,75,75)").run(now-9000,now-600,srcSubmitted);
 s.prepare("INSERT INTO e2e_stream_receipts_v2_test(application_id,position,source_id,account_id,round_code) VALUES('app-1',1,'submitted','m5','2027-01')").run();

 const deleted=[];
 const warnings=[];
 const provider={
  async rawVideo(uid){
   if(uid===clipReady)return {ok:true,result:{uid,requireSignedURLs:true,status:{state:'ready'},readyToStream:true,duration:90}};
   return {ok:true,result:{uid,requireSignedURLs:true,status:{state:'inprogress'},readyToStream:false}};
  },
  async deleteVideo(uid){deleted.push(uid);return {ok:true}},
  async storageUsage(){return {ok:true,paidSeconds:60000,occupiedSeconds:50000}}
 };
 const res=await drainStreamV2Cleanup({db,provider,clock:()=>now,budgetLimitSeconds:54000,logger:{warn:m=>warnings.push(m)}});
 assert.equal(res.ok,true);
 assert.equal(res.reclaimedRawSources,1);
 assert.equal(res.retriedDeletes,1);
 assert.equal(res.cleanedOrphans,1);
 assert.equal(res.alertLevel,'warning');
 assert.deepEqual(deleted.sort(),[srcClipped,srcOrphan,srcPendingDel].sort());
 assert.equal(s.prepare("SELECT next_check_at FROM e2e_stream_sources_v2_test WHERE id='clipped'").get().next_check_at,-2);
 assert.equal(s.prepare("SELECT next_check_at FROM e2e_stream_sources_v2_test WHERE id='unready'").get().next_check_at,0);
 assert.equal(s.prepare("SELECT state FROM e2e_stream_sources_v2_test WHERE id='orphan'").get().state,'deleted');
 assert.equal(s.prepare("SELECT state FROM e2e_stream_sources_v2_test WHERE id='pendingdel'").get().state,'deleted');
 assert.equal(s.prepare("SELECT state FROM e2e_stream_sources_v2_test WHERE id='submitted'").get().state,'ready');
 assert.equal(warnings.length,1);
 assert.match(warnings[0],/stream_capacity_alert/);
});

test('streamMemberAuthorized enforces allowlist by default and opens to all members only when opted in',()=>{
 const member={id:'m1',role:'member',email:'new-singer@example.invalid'};
 const invited={id:'m2',role:'member',email:'vip@example.invalid'};
 const organizer={id:'o1',role:'organizer',email:'vip@example.invalid'};
 assert.equal(streamMemberAuthorized({STAGING_STREAM_TEST_EMAILS:'vip@example.invalid'},member),false);
 assert.equal(streamMemberAuthorized({STAGING_STREAM_TEST_EMAILS:'vip@example.invalid'},invited),true);
 assert.equal(streamMemberAuthorized({STAGING_STREAM_OPEN_TO_ALL_MEMBERS:'true'},member),true);
 assert.equal(streamMemberAuthorized({STAGING_STREAM_OPEN_TO_ALL_MEMBERS:'true'},organizer),false);
 assert.equal(streamMemberAuthorized({STAGING_STREAM_OPEN_TO_ALL_MEMBERS:'true'},null),false);
});
