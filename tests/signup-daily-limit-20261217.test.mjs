import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {reservePublicSend,resolvePublicSignupDailyLimit} from '../backend/staging-public-signup.js';

function sqliteD1(db){
 return {
  prepare(sql){
   const stmt=db.prepare(sql);
   return {
    bind(...args){
     return {
      async run(){const r=stmt.run(...args);return {success:true,meta:{changes:Number(r.changes||0)}}},
      async first(){return stmt.get(...args)||null},
      async all(){return {results:stmt.all(...args)}}
     };
    }
   };
  }
 };
}

test('resolvePublicSignupDailyLimit preserves 40 default and safely clamps configured values',()=>{
 assert.equal(resolvePublicSignupDailyLimit(undefined),40);
 assert.equal(resolvePublicSignupDailyLimit({}),40);
 assert.equal(resolvePublicSignupDailyLimit({GHV_PUBLIC_SIGNUP_DAILY_LIMIT:'10'}),40);
 assert.equal(resolvePublicSignupDailyLimit({GHV_PUBLIC_SIGNUP_DAILY_LIMIT:'abc'}),40);
 assert.equal(resolvePublicSignupDailyLimit({GHV_PUBLIC_SIGNUP_DAILY_LIMIT:'1000'}),1000);
 assert.equal(resolvePublicSignupDailyLimit({GHV_PUBLIC_SIGNUP_DAILY_LIMIT:'99999'}),10000);
});

test('configured daily limit allows >40 distinct-IP signups while enforcing per-IP anti-abuse cap',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE e2e_public_signup_attempts (challenge_id TEXT PRIMARY KEY, source_fingerprint TEXT NOT NULL, created_at INTEGER NOT NULL)');
 const d1=sqliteD1(db);
 const now=1_800_000_000;
 const env={GHV_PUBLIC_SIGNUP_DAILY_LIMIT:'1000'};
 for(let i=0;i<50;i++){
  const ok=await reservePublicSend(d1,'chal-'+i,'ip-'+i,now,env);
  assert.equal(ok,true,'distinct-IP signup #'+(i+1)+' should pass with 1000/day budget');
 }
 for(let i=0;i<8;i++){
  assert.equal(await reservePublicSend(d1,'burst-'+i,'same-ip',now,env),true);
 }
 assert.equal(await reservePublicSend(d1,'burst-overflow','same-ip',now,env),false,'per-IP 8/10min guard must remain enforced');
});

test('wrangler.jsonc configures 1000/day signup budget for Jan 1 launch readiness',async()=>{
 const cfg=JSON.parse(await readFile(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(cfg.vars.GHV_PUBLIC_SIGNUP_DAILY_LIMIT,'1000');
});
