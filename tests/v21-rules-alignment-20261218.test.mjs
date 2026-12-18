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

test('V21 Contest Desk phone (9802888858) is shown alongside verified Palace line (+9779801199996) without breaking contact contracts',()=>{
 for(const file of ['public/voice.html','public/news.html','public/member.html']){
  const html=read(file);
  assert.equal((html.match(/href="tel:\+9779801199996"/g)||[]).length,1,file+' keeps single verified palace tel');
  assert.ok(html.includes('href="tel:+9779802888858"'),file+' includes Muse contest desk tel');
  assert.ok(html.includes('ghv-contact-contest-phone'),file+' uses dedicated contest phone class');
 }
 const brief=read('public/print-brief.html');
 assert.ok(brief.includes('9802888858'),'print-brief includes Muse phone');
 assert.ok(!brief.includes('歌唱嘉年華'),'print-brief retired old name');
 assert.ok(!brief.includes('V21'),'print-brief does not expose internal draft tag');
});
