import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../public/',import.meta.url);
const source=name=>readFileSync(new URL(name,root),'utf8');
const news=source('news.html'),voice=source('voice.html');
const newsLocale=source('page-locale.js'),homeLocale=source('simple.js');

import {runInNewContext} from 'node:vm';

function evalLocale(sourceText,lang){
 const win={dispatchEvent(){}};
 const ctx={
  window:win,document:{documentElement:{},querySelectorAll:()=>[],querySelector:()=>null},
  localStorage:{getItem:()=>lang,setItem(){}},CustomEvent:class {constructor(type,options){this.type=type;this.detail=options?.detail}}
 };
 runInNewContext(sourceText,ctx,{filename:'page-locale.js',timeout:1500});
 return win.GHVLocale;
}
const regionalPerArea=20000+10000+8000+6000+5000;
const regionalTotal=regionalPerArea*2;
const grandFinalTotal=1*80000+3*30000+1*15000+5*10000;
test('V21 cumulative awards total NPR 333,000 across Regional Finals and Grand Final',()=>{
 assert.equal(regionalTotal,98000);
 assert.equal(grandFinalTotal,235000);
 assert.equal(regionalTotal+grandFinalTotal,333000);
 for(const text of [news,voice]){
  assert(text.includes('NPR 98,000'));
  assert(text.includes('NPR 235,000'));
  assert(text.includes('NPR 333,000'));
  assert(text.includes('NPR 100,000'));
  assert(!text.includes('9名得獎者＋10名入圍者'));
  assert(!text.includes('9名名次得獎者；另10名'));
 }
});
test('news page localized keys explicitly describe V21 cumulative awards and exact cash totals',()=>{
 for(const lang of ['zh','en','ne']){
  const loc=evalLocale(newsLocale,lang);
  const title=loc.t('awardOverviewTitle');
  const body=loc.t('awardOverviewBody');
  assert(title.includes('NPR 333,000'),lang+' title missing NPR 333,000');
  assert(title.includes('NPR 100,000'),lang+' title missing NPR 100,000');
  for(const money of ['NPR 20,000','NPR 80,000','NPR 30,000','NPR 15,000','NPR 10,000','NPR 98,000','NPR 235,000']){
   assert(body.includes(money),lang+' missing '+money);
  }
  assert(lang==='ne'?body.includes('१०'):body.includes('10'));
 }
});
test('voice homepage language copy includes V21 cumulative cash totals across all three languages',()=>{
 for(const money of ['NPR 20,000','NPR 80,000','NPR 30,000','NPR 15,000','NPR 10,000','NPR 98,000','NPR 235,000','NPR 333,000']){
  assert(homeLocale.includes(money),'simple.js missing '+money);
 }
});
test('existing award-card monetary amounts and navigation targets match V21',()=>{
 for(const v of ['NPR 80,000','NPR 30,000','NPR 15,000','NPR 10,000','NPR 98,000'])assert(news.includes('<strong>'+v+' <small'),v);
 for(const v of ['NPR 80,000','NPR 30,000','NPR 15,000','NPR 10,000','NPR 20,000'])assert(voice.includes('<strong>'+v+'</strong>'),v);
 assert(news.includes('href="#rules-awards"'));
 assert(news.includes('id="rules-awards"'));
 assert(voice.includes('href="./news.html#rules-awards"'));
});

test('the cash pool and double champion maximum are separate first-screen amounts',()=>{
 assert(voice.indexOf('id="voice-hero-pool"')<voice.indexOf('id="home-apply"'));
 assert(voice.indexOf('id="voice-prizes"')<voice.indexOf('id="contest-journey"'));
 assert.match(voice,/id="voice-hero-pool">NPR 333,000/);
 assert.match(voice,/id="voice-hero-max">NPR 100,000/);
 assert.match(voice,/data-t="rewardFinalist"[^<]*>[^<]*<\/span><strong>NPR 10,000/);
 assert.match(voice,/data-t="rewardRegionalFirst"[^<]*>[^<]*<\/span><strong>NPR 20,000/);
 assert.equal((voice.match(/class="voice-prize-tier"/g)||[]).length,5);
 for(const language of ['zh','en','ne']){
  const locale=evalLocale(newsLocale,language);
  assert.match(locale.t('awardFaq1A'),/NPR 10,000/);
 }
});
