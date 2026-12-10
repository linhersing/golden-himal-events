import test from 'node:test';import assert from 'node:assert/strict';
import {handleStreamTestIntake} from '../backend/stream-intake-route-TEST.js';
const req=new Request('https://goldenhimalpalace.com/api/e2e/stream-intake-test',{method:'POST'});
const deps={json:(x,status)=>({x,status}),deny:(error,status)=>({error,status}),NOW:()=>1800000000,bodyJSON:async()=>({action:'start',round_code:'2027-01',position:1,bytes:100,mime:'video/mp4'}),registrationWindow:()=>({testSubmissionsAllowed:false}),fiveDemoReady:async()=>false,fiveDemoRehearsal:()=>false};
const a={role:'member',id:'test-a',email:'test@example.invalid'};
test('route fails closed without flag, denies non-invited actor, and never calls provider with missing config',async()=>{
 const db={prepare(){throw Error('unexpected SQL')}};
 assert.equal((await handleStreamTestIntake(req,{DB:db},a,deps)).status,503);
 const env={DB:db,STAGING_STREAM_INTAKE_TEST_ENABLED:'true',STAGING_STREAM_TEST_EMAILS:'test@example.invalid'};
 assert.equal((await handleStreamTestIntake(req,env,{...a,role:'reviewer'},deps)).status,403);
 assert.equal((await handleStreamTestIntake(req,env,{...a,email:'other@example.invalid'},deps)).status,403);
 assert.equal((await handleStreamTestIntake(req,env,a,deps)).status,503);
});
test('closed registration window stops even an invited user before provider calls',async()=>{
 let sql=0;const db={prepare(q){sql++;assert.match(q,/sqlite_master/);return {first:async()=>({name:'e2e_stream_intents_test'})}}};
 const env={DB:db,STAGING_STREAM_INTAKE_TEST_ENABLED:'true',STAGING_STREAM_TEST_EMAILS:'test@example.invalid',STAGING_STREAM_ACCOUNT_ID:'a'.repeat(32),STAGING_STREAM_API_TOKEN:'fixture-only'};
 const res=await handleStreamTestIntake(req,env,a,deps);assert.equal(res.status,403);assert.equal(sql,1);
});
