import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {birthDateError,calculateAgeNepal,maximumBirthDate,normalizeFlexibleBirthDate,parseFrontline2027,frontlineJoin,frontlineSelect} from '../backend/frontline-2027.js';
import {publicMemberFixture} from './fixtures/public-member-submit.mjs';

const migration=readFileSync(new URL('../backend/migrations/1011_frontline_2027_registration_STAGING_ONLY.sql',import.meta.url),'utf8');
const backend=readFileSync(new URL('../backend/staging-e2e.js',import.meta.url),'utf8');
const base={frontline_2027:true,round_code:'2027-01',competition_region:'A',eligibility_basis:'enrolled',category:'university'};
test('2027 unified competition selects A/B independently of residential province',()=>{
 assert.deepEqual(parseFrontline2027(base),{entry:{competition_region:'A',eligibility_basis:'enrolled'}});
 assert.deepEqual(parseFrontline2027({...base,competition_region:'B',eligibility_basis:'graduated',category:'community'}),{entry:{competition_region:'B',eligibility_basis:'graduated'}});
 assert.deepEqual(parseFrontline2027({category:'university'}),{entry:null});
});
test('frontline fields fail closed on invalid region, eligibility, category, or outdated audition',()=>{
 for(const bad of [
  {...base,competition_region:'gandaki'},
  {...base,competition_region:'C'},
  {...base,eligibility_basis:'community'},
  {...base,category:'community'},
  {...base,round_code:'2027-04'}
 ])assert.ok(parseFrontline2027(bad).error,'should reject mismatched/invented input');
});
test('legacy D1 is not destructively changed and new region is not inferred from province',()=>{
 assert.match(migration,/CREATE TABLE IF NOT EXISTS e2e_frontline_2027_registration/);
 assert.match(migration,/CHECK\(competition_region IN \('A','B'\)\)/);
 assert.doesNotMatch(migration,/DROP TABLE|ALTER TABLE|UPDATE e2e_applications/i);
 assert.match(frontlineSelect(true),/competition_region/);
 assert.match(frontlineJoin(true),/LEFT JOIN/);
 assert.match(backend,/frontline_2027_registration_unavailable/);
 assert.match(backend,/insertFrontline2027/);
});

test('cross-region account guard is checked before the application is written',()=>{
 assert.match(backend,/competition_region_locked/);
 assert.match(backend,/priorRegion\.competition_region!==frontline\.entry\.competition_region/);
 const lock=readFileSync(new URL('../backend/migrations/1012_frontline_region_lock_STAGING_ONLY.sql',import.meta.url),'utf8');
 assert.match(lock,/BEFORE INSERT ON e2e_frontline_2027_registration/);
 assert.match(lock,/locked\.competition_region<>NEW\.competition_region/);
 assert.doesNotMatch(lock,/DROP TABLE|DELETE FROM|UPDATE e2e_/i);
});

test('age cutoff follows midnight in Nepal and rejects impossible Gregorian dates',()=>{
 const before=Date.parse('2026-12-01T18:14:59Z'),after=before+1000;
 assert.equal(maximumBirthDate(before),'2008-12-01');
 assert.equal(birthDateError('2008-12-02',before),'age_below_18');
 assert.equal(birthDateError('2008-12-02',after),null);
 for(const invalid of ['2008-02-30','2007-02-29','2008-2-09','','123','2001-13-01']){
  assert.equal(birthDateError(invalid,after),'birth_date_invalid');
 }
 assert.equal(birthDateError('2008-02-29',Date.parse('2026-02-28T12:00:00Z')),'age_below_18');
});

test('flexible birth date normalization and Nepal chronological age calculation work across formats',()=>{
 const now=Date.parse('2026-12-25T10:00:00Z');
 assert.equal(normalizeFlexibleBirthDate('19980512')?.iso,'1998-05-12');
 assert.equal(normalizeFlexibleBirthDate('12/05/1998')?.iso,'1998-05-12');
 assert.equal(normalizeFlexibleBirthDate('12051998')?.iso,'1998-05-12');
 assert.equal(normalizeFlexibleBirthDate('1998.5.12')?.iso,'1998-05-12');
 assert.equal(normalizeFlexibleBirthDate('1998 5 12')?.iso,'1998-05-12');
 assert.equal(normalizeFlexibleBirthDate('1998年5月12日')?.iso,'1998-05-12');
 assert.equal(normalizeFlexibleBirthDate('१९९८-०५-१२')?.iso,'1998-05-12');
 assert.equal(normalizeFlexibleBirthDate('１９９８／０５／１２')?.iso,'1998-05-12');
 const bs=normalizeFlexibleBirthDate('2055-01-01');
 assert.equal(bs?.bs,true);
 assert.equal(bs?.iso,'1998-04-14');
 assert.equal(calculateAgeNepal('1998-05-12',now),28);
 assert.equal(calculateAgeNepal('2008-12-25',Date.parse('2026-12-25T00:00:00+05:45')),18);
 assert.equal(calculateAgeNepal('2008-12-26',Date.parse('2026-12-25T00:00:00+05:45')),17);
});

test('age policy cannot be bypassed by a legacy payload and never persists birth dates',async()=>{
 const f=publicMemberFixture({age:true});
 try{
  const payload={round_code:'2027-01',competition_region:'B',frontline_2027:false,category:'university',eligibility_basis:'enrolled',student_confirmed:true,province:'gandaki',location_detail:'Sample municipality',location_basis:'work',
   stage_name:'TEST Singer',song_title:'TEST Song',original_artist:'TEST Artist',song_language:'Nepali',song_key:'Unknown',demo_url:'https://youtu.be/TEST_AGE18',
   full_name:'TEST Legal Name',contact_phone:'+977 9800000000',contact_email:'sample@example.invalid',contact_handle:'TEST contact',city:'TEST City',street_address:'TEST Tol',
   educational_background:'Self-taught, mechanic',short_description:'Example introduction',musical_training:'Community practice',no_exclusive_contract:true};
  for(const [date,error] of [['2018-01-01','age_below_18'],['2000-02-30','birth_date_invalid'],[undefined,'birth_date_invalid']]){
   const result=await f.call({...payload,birth_date:date});
   assert.equal(result.status,422);
   assert.equal((await result.json()).error,error);
  }
  assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM e2e_applications').get().n,0);
  const result=await f.call({...payload,birth_date:'19980512'});
  assert.equal(result.status,201,await result.clone().text());
  const {application_id}=await result.json();
  const [{id,category,competition_region,eligibility_basis,educational_background,...rest}]=(await (await f.call()).json()).applications;
  assert.deepEqual([id,category,competition_region,eligibility_basis,educational_background],[application_id,'community','B','age_18','Self-taught, mechanic']);
  assert.doesNotMatch(JSON.stringify(rest),/1998-05-12|19980512|birth_date/);
  assert.deepEqual(Object.keys(f.sqlite.prepare('SELECT * FROM e2e_frontline_age_registration').get()),['application_id','competition_region','created_at']);
 }finally{f.close()}
});
