import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const news=read('news.html'),voice=read('voice.html'),locale=read('page-locale.js');

function translated(lang,key){
 const win={dispatchEvent(){}};
 const ctx={
  window:win,document:{documentElement:{},querySelectorAll:()=>[],querySelector:()=>null},
  localStorage:{getItem:()=>lang,setItem(){}},CustomEvent:class {constructor(type,options){this.type=type;this.detail=options?.detail}}
 };
 runInNewContext(locale,ctx,{filename:'page-locale.js',timeout:1500});
 return win.GHVLocale.t(key);
}

test('10 finalists receive Grand Final prizes plus cumulative Regional Finals awards in three languages',()=>{
 const cases=[
  ['zh',/10位|10人|10位入圍者/,/NPR 100,000/],
  ['en',/10 finalists/,/NPR 100,000/],
  ['ne',/१० जना|१० फाइनलिस्ट/,/NPR 100,000/]
 ];
 for(const [lang,ten,doubleCap] of cases){
  const title=translated(lang,'awardOverviewTitle'),body=translated(lang,'awardOverviewBody');
  assert.match(title,ten,lang+' finalist count');
  assert.match(title,doubleCap,lang+' double-champion cap');
  for(const v of ['NPR 20,000','NPR 98,000','NPR 80,000','NPR 30,000','NPR 15,000','NPR 10,000','NPR 235,000'])
   assert.ok(body.includes(v),lang+' missing '+v);
  assert.ok(title.includes('NPR 333,000'),lang+' missing total NPR 333,000');
  assert.ok(!/9 winners \+ 10 finalists|9 ranking winners, plus|9名.*另10名|९ .*र १० फाइनलिस्टलाई छुट्टै/.test(title),
   lang+' must not look like 19 finalists');
  assert.ok(translated(lang,'guidePrizeText').includes('NPR 333,000'),lang+' guidePrizeText');
 }
});
test('V21 prize arithmetic and April 14 final are consistent',()=>{
 const regionalPerArea=20000+10000+8000+6000+5000;
 assert.equal(regionalPerArea,49000);
 assert.equal(regionalPerArea*2,98000);
 const grandFinalTotal=1*80000+3*30000+1*15000+5*10000;
 assert.equal(grandFinalTotal,235000);
 assert.equal(regionalPerArea*2+grandFinalTotal,333000);
 assert.equal(20000+80000,100000);
 assert.match(news,/4 月 14 日|4月14日/);
 assert.match(voice,/NPR 333,000/);
 assert.match(voice,/NPR 235,000/);
});
test('award summary separates ranking and regional awards while preserving page links',()=>{
 for(const [html,paths] of [
  [news,['#rules-awards','#rules-selection','#rules-voting']],
  [voice,['./news.html#rules-awards']]
 ]){
  for(const path of paths)assert.ok(html.includes('href="'+path+'"'));
 }
 assert.equal((news.match(/class="prize-table"/g)||[]).length,1);
 assert.equal((news.match(/class="award-overview"/g)||[]).length,1);
 assert.equal((voice.match(/class="voice-prize-tier"/g)||[]).length,5);
 assert.ok(news.includes('data-l="awardOverviewTitle"'));
 assert.ok(news.includes('data-l="awardOverviewBody"'));
 assert.ok(voice.includes('data-t="rewardsTop"'));
});
