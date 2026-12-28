import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

test('static release obtains restore point and verifies existing D1 without any SQL import or write',()=>{
 const root=mkdtempSync(join(tmpdir(),'ghv-readonly-build-')),repo=resolve('.');
 try{
  const hook=join(root,'cli-fixture.mjs');
  writeFileSync(hook,`import child from 'node:child_process';import {syncBuiltinESMExports} from 'node:module';import {DatabaseSync} from 'node:sqlite';import {readFileSync,appendFileSync} from 'node:fs';import {join} from 'node:path';
const repo=${JSON.stringify(repo)},db=new DatabaseSync('service.db');
db.exec(readFileSync(join(repo,'backend/migrations/1000_e2e_staging_acceptance_ONLY.sql'),'utf8'));
db.exec(readFileSync(join(repo,'backend/migrations/1014_demo_five_2027_STAGING_ONLY.sql'),'utf8'));
db.exec("INSERT OR IGNORE INTO e2e_accounts VALUES('existing-account','fixture-email','fictional','member',1,1);INSERT OR IGNORE INTO e2e_applications(id,account_id,round_code,category,province,location_basis,affiliation,stage_name,song_title,original_artist,song_language,song_key,created_at,updated_at) VALUES('existing-application','existing-account','2027-01','community','bagmati','work','TEST','TEST','Song','Artist','English','C',1,1)");
if(process.env.SUPPLEMENT_FIXTURE==='1'){
 db.exec(readFileSync(join(repo,'backend/migrations/1029_stream_intents_TEST_ONLY.sql'),'utf8'));
 db.exec(readFileSync(join(repo,'backend/migrations/1030_stream_sources_v2_TEST_ONLY.sql'),'utf8'));
}
child.spawnSync=(command,args)=>{
 appendFileSync('calls.jsonl',JSON.stringify(args)+'\\n');
 try{
 if(args.includes('time-travel'))return {status:0,stdout:JSON.stringify({bookmark:'TEST-RESTORE-POINT'})};
 if(args.includes('--file')){const path=args[args.indexOf('--file')+1];if(process.env.READONLY_FIXTURE==='1'&&!(process.env.SUPPLEMENT_FIXTURE==='1'&&path==='backend/migrations/1032_stream_supplement_scope_TEST_ONLY.sql'))throw Error('READONLY_DDL_FORBIDDEN');db.exec(readFileSync(join(repo,path),'utf8'));return {status:0,stdout:'SQL imported'}}
 const sql=args[args.indexOf('--command')+1];if(!/^SELECT\\b/i.test(sql))throw Error('READONLY_SQL_FORBIDDEN');
 return {status:0,stdout:JSON.stringify([{success:true,results:db.prepare(sql).all()}])};
 }catch(e){return {status:1,stdout:'',stderr:e.message}}
};syncBuiltinESMExports();`);
  const script=resolve('scripts/provision-practice.mjs');
  const invoke=(verify,supplement=false)=>spawnSync(process.execPath,['--import',pathToFileURL(hook).href,script,...(verify?['--verify-only']:[]),...(supplement?['--apply-supplement-migration']:[])],{cwd:root,env:{...process.env,WORKERS_CI:'1',WORKERS_CI_BRANCH:'codex/initial-site',WORKERS_CI_COMMIT_SHA:verify?'b'.repeat(40):'a'.repeat(40),READONLY_FIXTURE:verify?'1':'0',SUPPLEMENT_FIXTURE:supplement?'1':'0'},encoding:'utf8'});
  const seed=invoke(false);assert.equal(seed.status,0,seed.stderr);
  const before=JSON.parse(readFileSync(join(root,'dist/practice-build.json'),'utf8'));
  writeFileSync(join(root,'calls.jsonl'),'');const release=invoke(true);assert.equal(release.status,0,release.stderr);
  const after=JSON.parse(readFileSync(join(root,'dist/practice-build.json'),'utf8'));
  assert.equal(after.status,'PASS');assert.equal(after.mode,'verify_only');assert.equal(after.revision,'b'.repeat(40));assert.equal(after.bookmark,'TEST-RESTORE-POINT');
  assert.deepEqual(after.before,before.before);assert.deepEqual(after.after,before.after);assert.deepEqual(after.competition_after,before.competition_after);
  const calls=readFileSync(join(root,'calls.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
  assert(calls.length>10);assert(!calls.some(a=>a.includes('--file')));
  for(const args of calls.filter(a=>a.includes('--command')))assert.match(args[args.indexOf('--command')+1],/^SELECT\b/i);
  for(const expected of [['backend/migrations/1032_stream_supplement_scope_TEST_ONLY.sql'],[]]){
   writeFileSync(join(root,'calls.jsonl'),'');
   const correctionRelease=invoke(true,true);
   assert.equal(correctionRelease.status,0,correctionRelease.stderr);
   const evidence=JSON.parse(readFileSync(join(root,'dist/practice-build.json'),'utf8'));
   assert.equal(evidence.streamSupplementSchemaReady,true);
   assert.deepEqual(evidence.after,before.after);
   assert.deepEqual(evidence.competition_after,before.competition_after);
   const importedFiles=readFileSync(join(root,'calls.jsonl'),'utf8').trim().split('\n').map(JSON.parse)
    .filter(args=>args.includes('--file')).map(args=>args[args.indexOf('--file')+1]);
   assert.deepEqual(importedFiles,expected);
  }
 }finally{rmSync(root,{recursive:true,force:true})}
});
