import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {describeVideo,staffVideoDiagnostics} from '../backend/stream-video-diagnostics-TEST.js';
const uid='a'.repeat(32),row={source_uid:uid,state:'invalid',source_seconds:24};
const video=duration=>({ok:true,result:{uid,requireSignedURLs:true,status:{state:'ready'},readyToStream:true,duration}});
test('24 second legacy invalid video stays visible as invalid while flexible ready/source_ready videos are valid with duration tags',()=>{
 const s=describeVideo(row,video(24));assert.equal(s.transfer,'received');assert.equal(s.processing,'ready');assert.equal(s.verdict,'invalid');assert.equal(s.reason,'too_short');assert.equal(s.seconds,24);assert.equal(describeVideo(row).reason,'too_short');
 const flexShort=describeVideo({...row,state:'source_ready',source_seconds:24},video(24));assert.equal(flexShort.verdict,'valid');assert.equal(flexShort.reason,'short_accepted');
 const flexLong=describeVideo({...row,state:'source_ready',source_seconds:115},video(115));assert.equal(flexLong.verdict,'valid');assert.equal(flexLong.reason,'long_accepted');
 assert.equal(describeVideo({...row,state:'source_ready',source_seconds:130},video(130)).reason,'source_too_long');
});
test('long source, failed processing, missing, unknown and ready are distinct',()=>{assert.equal(describeVideo({...row,state:'source_ready'},video(115)).reason,'long_accepted');assert.equal(describeVideo(row,{ok:true,result:{...video(24).result,status:{state:'error'}}}).reason,'processing_failed');assert.equal(describeVideo(row,{ok:false,reason:'provider_http_404'}).reason,'video_missing');assert.equal(describeVideo({...row,state:'ready'},video(75)).verdict,'valid');assert.equal(describeVideo({...row,state:'ready'},video(75)).reason,'qualified');assert.equal(describeVideo({...row,state:'ready'},video(24)).verdict,'valid');assert.equal(describeVideo({...row,state:'ready'},video(24)).reason,'short_accepted')});
test('non-organizer cannot read draft diagnostics',async()=>{for(const role of ['member','reviewer'])assert.equal((await staffVideoDiagnostics({actor:{role},db:{prepare(){throw Error('must not read')}}})).error,'organizer_only')});

test('previously invalid records do not disappear or become eligible when status is unavailable',()=>{assert.equal(describeVideo({...row,source_seconds:null}).verdict,'invalid');assert.equal(describeVideo({...row,state:'deleted'}).verdict,'removed')});

function makeDb(t){
 const s=new DatabaseSync(':memory:');
 t.after(()=>s.close());
 for(const m of [
  '1000_e2e_staging_acceptance_ONLY.sql',
  '1014_demo_five_2027_STAGING_ONLY.sql',
  '1030_stream_sources_v2_TEST_ONLY.sql'
 ]){
  s.exec(readFileSync(new URL('../backend/migrations/'+m,import.meta.url),'utf8'));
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

test('staffVideoDiagnostics hides deleted drafts by default, enriches contestant names/songs/playback, supports search & per-application lookup, and never leaks provider UIDs',async t=>{
 const {s,db}=makeDb(t);
 const now=1797465600;
 s.prepare("INSERT INTO e2e_accounts(id,email_fingerprint,email_hint,role,verified_at,created_at) VALUES (?,?,?,?,?,?)")
  .run('acc-1','fp1','a***@example.com','member',now,now);
 s.prepare("INSERT INTO e2e_accounts(id,email_fingerprint,email_hint,role,verified_at,created_at) VALUES (?,?,?,?,?,?)")
  .run('acc-2','fp2','b***@example.com','member',now,now);
 s.prepare("INSERT INTO e2e_applications(id,account_id,round_code,category,province,location_basis,affiliation,stage_name,song_title,original_artist,song_language,song_key,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
  .run('app-1','acc-1','2027-01','university','bagmati','residence','Chitwan','Aarav Vocal','Himalayan Echo','Artist A','Nepali','C','submitted',now,now);
 s.prepare("INSERT INTO e2e_demo_2027_videos(application_id,position,song_title,original_artist,song_language,demo_url,updated_at) VALUES (?,?,?,?,?,?,?)")
  .run('app-1',2,'Chitwan Sunset','Artist B','Nepali','/api/e2e/stream-playback-test?application=app-1&position=2',now);
 const u1='1'.repeat(32),u2='2'.repeat(32),u3='3'.repeat(32);
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid,source_seconds,final_seconds) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
  .run('src-ready','acc-1','2027-01',2,'rk-1',now-10,now+3600,0,5000000,'video/mp4',390,'ready',u1,72.5,72.5);
 s.prepare("INSERT INTO e2e_stream_receipts_v2_test(application_id,position,source_id,account_id,round_code) VALUES (?,?,?,?,?)")
  .run('app-1',2,'src-ready','acc-1','2027-01');
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid,source_seconds) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
  .run('src-short','acc-2','2027-01',1,'rk-2',now-20,now+3600,0,3000000,'video/mp4',390,'invalid',u2,28);
 s.prepare("INSERT INTO e2e_stream_sources_v2_test(id,account_id,round_code,position,request_key,created_at,expires_at,next_check_at,original_bytes,format_hint,reserved_seconds,state,source_uid,source_seconds) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
  .run('src-deleted','acc-1','2027-01',3,'rk-3',now-30,now+3600,0,3000000,'video/mp4',390,'deleted',u3,60.1);

 let providerCalls=0;
 const provider={async rawVideo(v){providerCalls++;return {ok:true,result:{uid:v,requireSignedURLs:true,status:{state:'ready'},readyToStream:true,duration:72.5}}}};
 const org={role:'organizer',id:'org-1'};

 const activeRes=await staffVideoDiagnostics({db,actor:org,provider});
 assert.equal(activeRes.ok,true);
 assert.equal(activeRes.scope,'active');
 assert.deepEqual(activeRes.counts,{total:3,active:2,ready:1,issues:1,deleted:1});
 assert.equal(activeRes.items.length,2);
 const readyItem=activeRes.items.find(i=>i.id==='src-ready');
 assert.equal(readyItem.stageName,'Aarav Vocal');
 assert.equal(readyItem.songTitle,'Chitwan Sunset');
 assert.equal(readyItem.applicationId,'app-1');
 assert.equal(readyItem.linkedToApplication,true);
 assert.equal(readyItem.playableUrl,'/api/e2e/stream-playback-test?application=app-1&position=2');
 assert.equal(readyItem.canSync,true);
 assert.equal(JSON.stringify(activeRes).includes(u1),false);
 assert.equal(JSON.stringify(activeRes).includes(u2),false);

 const allRes=await staffVideoDiagnostics({db,actor:org,provider,scope:'all'});
 assert.equal(allRes.items.length,3);
 const delItem=allRes.items.find(i=>i.id==='src-deleted');
 assert.equal(delItem.canSync,false);
 assert.equal(delItem.playableUrl,null);

 const searchRes=await staffVideoDiagnostics({db,actor:org,provider,scope:'all',q:'Chitwan Sunset'});
 assert.equal(searchRes.items.length,1);
 assert.equal(searchRes.items[0].id,'src-ready');

 const byApp=await staffVideoDiagnostics({db,actor:org,provider,scope:'all',applicationId:'app-1'});
 assert.equal(byApp.items.length,2);
 assert.deepEqual(byApp.items.map(i=>i.id).sort(),['src-deleted','src-ready']);

 const delSync=await staffVideoDiagnostics({db,actor:org,provider,id:'src-deleted'});
 assert.equal(delSync.ok,true);
 assert.equal(delSync.skippedDeleted,true);
 assert.equal(providerCalls,0);

 const liveSync=await staffVideoDiagnostics({db,actor:org,provider,id:'src-ready'});
 assert.equal(liveSync.ok,true);
 assert.equal(liveSync.item.verdict,'valid');
 assert.equal(providerCalls,1);
});
