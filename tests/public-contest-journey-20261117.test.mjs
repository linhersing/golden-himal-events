import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const voice=read('public/voice.html');
const news=read('public/news.html');
const locale=read('public/page-locale.js');
const voiceLocale=read('public/simple.js');
const css=read('public/contest-timeline.css');

test('five planned stages appear in chronological order, with regions explained once',()=>{
 assert.match(voice,/id="contest-journey"/);
 assert.match(voice,/class="ghv-journey-steps"/);
 assert.equal((voice.match(/class="ghv-step-number"/g)||[]).length,5);
 const dates=[...voice.matchAll(/<time datetime="([^"]+)"/g)].map(x=>x[1]);
 assert.deepEqual(dates,['2027-01-01','2027-02-12','2027-03-05','2027-03-12','2027-04-14']);
 assert.match(voice,/單一組別|只有一個競賽組別/);
 assert.match(voice,/亦歡迎尼泊爾全國報名|其他地區符合資格者也可選擇一區/);
 assert.match(voice,/自願參加之賽前音樂培訓|自願參加的賽前音樂培訓/);
 assert.match(voice,/尼泊爾當地時間/);
 assert.match(voice,/官網有效投票\s*51%.*專業評審.*49%/);
 assert.match(voice,/社群按讚不計/);
 assert.match(voice,/href="\.\/news\.html#rules-schedule"/);
 assert.doesNotMatch(voice,/每人\s*NPR\s*(300|500)/);
});

test('original public navigation and rule deep links remain available',()=>{
 for(const href of ['./','./golden-himal.html','./voice.html','./news.html','./member.html#register','./member.html#login','./announcements.html','./backoffice.html']){
  assert.ok(voice.includes('href="'+href+'"'),'public URL missing: '+href);
 }
 for(const id of ['rules-schedule','rules-eligibility','rules-demo','rules-registration','rules-awards','rules-selection','rules-voting']){
  assert.ok(news.includes('id="'+id+'"'),'rule anchor missing: '+id);
 }
 assert.doesNotMatch(news,/NPR\s*(300|500)/);
});

test('five-stage schedule has independent Chinese, English, Nepali display strings and mobile CSS',()=>{
 for(const key of ['journeyHeading','journeyRegionNote','journeyDate1','journeyDate2','journeyDate3','journeyDate4','journeyDate5','journeyTraining','journeyNotice','journeyDetails']){
  assert.ok((voiceLocale.match(new RegExp('"'+key+'"\\s*:', 'g'))||[]).length>=3,key+' should be translated in three languages');
 }
 for(const key of ['registrationPrepareTitle','registrationPrepareBody','registrationPrepareStatus']){
  assert.ok((locale.match(new RegExp('"'+key+'"\\s*:', 'g'))||[]).length>=3,key+' should be translated in three languages');
 }
 assert.match(voice,/href="\.\/contest-timeline\.css"/);
 assert.match(css,/@media\(max-width:690px\)/);
 assert.match(css,/@media\(max-width:360px\)/);
});

test('advancement overview and non-elimination milestones are visible in the five-stage journey',()=>{
 const summary=voice.match(/<ol class="ghv-advancement-grid">([\s\S]*?)<\/ol>/)?.[1];
 assert.ok(summary);
 assert.deepEqual([...summary.matchAll(/<strong>(\d+)<\/strong>/g)].map(m=>Number(m[1])),[100,40,20,10]);
 const milestones=[...voice.matchAll(/<aside class="ghv-journey-milestone">([\s\S]*?)<\/aside>/g)];
 assert.equal(milestones.length,2);
 assert.match(milestones[0][1],/2 月上旬（預定）.*海選結果公告/);
 assert.match(milestones[1][1],/3 月中旬至 4 月中旬（預定）.*自願參加.*不影響總決賽資格/);
 assert.ok(milestones[0].index<voice.indexOf('datetime="2027-02-12"'));
 assert.ok(milestones[1].index<voice.indexOf('datetime="2027-04-14"'));
 for(const key of ['advancementHeading','advancementAudition','advancementPreliminary','advancementSemi','advancementFinal','advancementArea50','advancementArea20','advancementArea10','advancementArea5','journeyResultDate','journeyResultNote','journeyTrainingDate']){
  assert.equal((voiceLocale.match(new RegExp('"'+key+'"\\s*:','g'))||[]).length,3,key+' should be translated in three languages');
 }
});
