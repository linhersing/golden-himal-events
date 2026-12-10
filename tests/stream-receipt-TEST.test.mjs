import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';
import {streamReceiptStatement,verifiedStreamReceipt} from '../backend/stream-receipt-TEST.js';
function fixture(t){
 const s=new DatabaseSync(':memory:');t.after(()=>s.close());s.exec(readFileSync(new URL('../backend/migrations/1029_stream_intents_TEST_ONLY.sql',import.meta.url),'utf8'));
 const db={prepare(q){return {bind(...a){return {run:()=>s.prepare(q).run(...a),first:()=>s.prepare(q).get(...a)}}}}};
 s.prepare("INSERT INTO e2e_stream_intents_test(id,account_id,round_code,position,created_at,expires_at,state,reserved_seconds,bytes,mime,uid,duration_seconds) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run('intent-a','a','2027-01',1,1,2,'ready',90,100,'video/mp4','a'.repeat(32),75);
 return {s,db};
}
const binding={accountId:'a',round:'2027-01',position:1,intentId:'intent-a',applicationId:'app-a'};
test('ready receipt binds once; foreign/wrong-slot and reused receipt reject',async t=>{
 const {db,s}=fixture(t);
 for(const change of [{accountId:'b'},{position:2},{round:'2027-04'},{intentId:'missing'}])assert.throws(()=>streamReceiptStatement(db,{...binding,...change}).run());
 streamReceiptStatement(db,binding).run();
 assert.throws(()=>streamReceiptStatement(db,{...binding,applicationId:'app-b'}).run());
 assert.equal(s.prepare('SELECT count(*) n FROM e2e_stream_receipts_test').get().n,1);
 const args={applicationId:'app-a',position:1,actor:{id:'a'},authorizePlayback:async(a,r)=>a.id===r.account_id};
 assert.equal((await verifiedStreamReceipt(db,args)).uid,'a'.repeat(32));
 assert.equal(await verifiedStreamReceipt(db,{...args,actor:{id:'b'}}),null);
 assert.equal(await verifiedStreamReceipt(db,{...args,position:2}),null);
});
test('invalid receipt rolls back entire registration transaction',t=>{
 const {s,db}=fixture(t);s.exec('CREATE TABLE applications(id TEXT PRIMARY KEY)');
 s.exec('BEGIN');s.prepare('INSERT INTO applications VALUES(?)').run('app-a');
 try{streamReceiptStatement(db,{...binding,intentId:'missing'}).run();s.exec('COMMIT');assert.fail('unexpected commit')}catch{s.exec('ROLLBACK')}
 assert.equal(s.prepare('SELECT count(*) n FROM applications').get().n,0);
});
