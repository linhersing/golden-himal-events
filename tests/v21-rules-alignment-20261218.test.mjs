import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

function loadLocale(lang){
 const win={dispatchEvent(){}};
 const ctx={
  window:win,
  document:{documentElement:{},querySelectorAll:()=>[],querySelector:()=>null},
  localStorage:{getItem:()=>lang,setItem(){}},
  CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail;}}
 };
 runInNewContext(read('public/page-locale.js'),ctx,{filename:'page-locale.js',timeout:1500});
 return win.GHVLocale;
}

test('V21 competition regions use Area A Butwal and Area B Bharatpur across public pages and backoffice',()=>{
 for(const file of ['public/voice.html','public/news.html','public/member.html','public/print-brief.html','public/backoffice.html','public/simple.js']){
  const src=read(file);
  assert.ok(src.includes('Butwal'),file+' missing Butwal');
  assert.ok(src.includes('Bharatpur'),file+' missing Bharatpur');
 }
 for(const lang of ['zh','en','ne']){
  const loc=loadLocale(lang);
  assert.ok(loc.t('frontlineA').includes('Butwal'),lang+' frontlineA');
  assert.ok(loc.t('frontlineB').includes('Bharatpur'),lang+' frontlineB');
  assert.ok(loc.t('frontlineScope').includes('Butwal')&&loc.t('frontlineScope').includes('Bharatpur'),lang+' frontlineScope');
  assert.ok(loc.t('guideCategoryText').includes('Butwal')&&loc.t('guideCategoryText').includes('Bharatpur'),lang+' guideCategoryText');
 }
});

test('V21 prizes, quotas, judging panel, and free entry are aligned in all three languages',()=>{
 for(const lang of ['zh','en','ne']){
  const loc=loadLocale(lang);
  assert.ok(loc.t('awardOverviewTitle').includes('NPR 333,000'),lang+' total 333k');
  assert.ok(loc.t('awardOverviewTitle').includes('NPR 100,000'),lang+' double winner 100k');
  const body=loc.t('awardOverviewBody');
  for(const amt of ['NPR 98,000','NPR 20,000','NPR 49,000','NPR 235,000','NPR 80,000','NPR 30,000','NPR 15,000','NPR 10,000']){
   assert.ok(body.includes(amt),lang+' awardOverviewBody missing '+amt);
  }
  assert.ok(loc.t('judges').includes('Synergy FM')&&loc.t('judges').includes('Kalika FM'),lang+' partner radio stations');
  assert.ok(loc.t('appealMuse').includes('9802888858'),lang+' Muse appeal contact');
  assert.ok(loc.t('scheduleSepDate').includes('NP Rajahar Golden Himal Palace'),lang+' Grand Final venue');
 }
});

test('Finalized Voice of Golden Himal (+9779802888858) and Golden Himal Palace (+9779825499996) lines are consistent site-wide with zero retired 9801199996',()=>{
 for(const file of ['index.html','public/golden-himal.html','public/announcements.html','public/voice.html','public/news.html','public/member.html']){
  const html=read(file);
  assert.equal((html.match(/href="tel:\+9779825499996"/g)||[]).length,1,file+' keeps single verified Golden Himal Palace tel');
  assert.equal((html.match(/href="tel:\+9779802888858"/g)||[]).length,1,file+' keeps single verified Voice of Golden Himal tel');
  assert.ok(html.includes('ghv-contact-contest-phone'),file+' uses dedicated contest phone class');
  assert.ok(!html.includes('9801199996'),file+' must not retain retired number 9801199996');
 }
 for(const file of ['public/voice.html','public/news.html','public/member.html']){
  const html=read(file);
  assert.ok(html.includes('https://wa.me/9779802888858'),file+' uses Voice of Golden Himal WhatsApp');
 }
 const streamJs=read('public/stream-member-TEST.js');
 assert.ok(streamJs.includes('tel:+9779802888858'),'stream upload help uses Voice of Golden Himal tel');
 assert.ok(!streamJs.includes('9801199996'),'stream upload help removes retired number');
 const brief=read('public/print-brief.html');
 assert.ok(brief.includes('9802888858'),'print-brief includes Voice of Golden Himal phone');
 assert.ok(brief.includes('9825499996'),'print-brief includes Golden Himal Palace phone');
 assert.ok(!brief.includes('9801199996'),'print-brief removes retired number');
 assert.ok(!brief.includes('歌唱嘉年華'),'print-brief retired old name');
 assert.ok(!brief.includes('V21'),'print-brief does not expose internal draft tag');
});
