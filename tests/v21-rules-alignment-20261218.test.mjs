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

test('V21 protective clauses and Nepali parity exist cleanly in all three languages with zero script leakage',()=>{
 const news=read('public/news.html');
 const CJK=/[\u4e00-\u9fff]/;
 const CJK_PUNCT=/[。｜、，；：（）「」]/;
 const newPairs=[
  ['awardPayoutLabel','awardPayoutRule'],
  ['awardVoucherLabel','awardVoucherRule'],
  ['awardContractLabel','awardContractRule'],
  ['ruleLiveExpensesLabel','ruleLiveExpensesRule'],
  ['ruleLiveBackingLabel','ruleLiveBackingRule'],
  ['ruleCheckinMediaLabel','ruleCheckinMediaRule'],
  ['ruleTiebreakerLabel','ruleTiebreakerRule'],
  ['ruleFairnessChangesLabel','ruleFairnessChangesRule']
 ];
 const checkedKeys=[
  ...newPairs.flat(),
  'news03body','registrationPrepareBody','agePrepareBody','news06lead',
  'news02body','ageNewsBody','awardFaq2A','ruleSong','ruleAccompaniment','scoring'
 ];
 assert.ok(news.includes('class="news-key-points"'),'news.html must include flat news-key-points lists');
 for(const [labelKey,ruleKey] of newPairs){
  assert.ok(news.includes(`data-l="${labelKey}"`),`news.html missing ${labelKey}`);
  assert.ok(news.includes(`data-l="${ruleKey}"`),`news.html missing ${ruleKey}`);
 }
 for(const lang of ['zh','en','ne']){
  const loc=loadLocale(lang);
  for(const key of checkedKeys){
   const val=loc.t(key);
   assert.ok(typeof val==='string'&&val.trim().length>0&&val!==key,`${lang} missing ${key}`);
   if(lang==='en'||lang==='ne'){
    assert.ok(!CJK.test(val),`${lang} ${key} contains CJK characters: ${val}`);
    assert.ok(!CJK_PUNCT.test(val),`${lang} ${key} contains CJK punctuation: ${val}`);
   }
  }
  assert.ok(loc.t('registrationPrepareBody')===loc.t('agePrepareBody'),`${lang} registrationPrepareBody and agePrepareBody must match`);
  assert.ok(loc.t('news02body')===loc.t('ageNewsBody'),`${lang} news02body and ageNewsBody must match`);
 }
 assert.ok(loadLocale('zh').t('registrationPrepareBody').includes('選填'));
 assert.ok(loadLocale('en').t('registrationPrepareBody').toLowerCase().includes('optional'));
 assert.ok(loadLocale('ne').t('registrationPrepareBody').includes('वैकल्पिक'));
 assert.ok(loadLocale('ne').t('news02body').includes('सम्झौता'));
 assert.ok(loadLocale('ne').t('ageNewsBody').includes('सम्झौता'));
 assert.ok(loadLocale('ne').t('ruleSong').includes('सम्झौता'));
 assert.ok(loadLocale('ne').t('ruleAccompaniment').includes('सट्टा'));
 assert.ok(loadLocale('ne').t('scoring').includes('अर्को चरणमा सारिँदैन'));
 assert.ok(loadLocale('ne').t('awardFaq2A').includes('आगामी सिजन'));
 assert.ok(loadLocale('zh').t('news03body').includes('海選結果公布'));
 assert.ok(loadLocale('en').t('news03body').includes('until audition results are announced'));
 assert.ok(loadLocale('ne').t('news03body').includes('अडिसन नतिजा प्रकाशित नभएसम्म'));
});

test('Official-mode registrationPrepareStatus and printBriefState have zero Chinese punctuation in EN and NE',async()=>{
 const src=read('public/registration-window-ui.js');
 const payload={
  ok:true,mode:'official',officialMode:true,phase:'official_open',competitionStage:'audition_open',
  opensAt:'2026-12-31T16:00:00.000Z',closesAt:'2027-01-31T18:15:00.000Z',serverNow:'2027-01-01T00:10:00.000Z'
 };
 for(const lang of ['zh','en','ne']){
  const els={
   registrationPrepareStatus:{dataset:{l:'registrationPrepareStatus'},textContent:''},
   printBriefState:{dataset:{l:'printBriefState'},textContent:''}
  };
  const ctx={
   window:{
    GHVLocale:{lang,setOfficial(){}},
    addEventListener(){},
    dispatchEvent(){}
   },
   document:{
    documentElement:{lang:lang==='zh'?'zh-Hant':lang},
    body:{dataset:{page:'news'}},
    hidden:false,
    getElementById:()=>null,
    querySelector:()=>null,
    querySelectorAll:sel=>sel==='[data-l],[data-t]'?Object.values(els):[],
    addEventListener(){}
   },
   fetch:()=>Promise.resolve({ok:true,json:()=>Promise.resolve(payload)}),
   CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail;}},
   setTimeout:()=>0,
   clearTimeout(){},
   setInterval:()=>0,
   queueMicrotask:fn=>fn(),
   console
  };
  runInNewContext(src,ctx,{filename:'registration-window-ui.js',timeout:1500});
  await new Promise(r=>setTimeout(r,20));
  const prep=els.registrationPrepareStatus.textContent;
  const brief=els.printBriefState.textContent;
  assert.ok(prep.length>0,`${lang} registrationPrepareStatus populated`);
  assert.ok(brief.length>0,`${lang} printBriefState populated`);
  if(lang==='zh'){
   assert.ok(prep.includes('。'),'zh registrationPrepareStatus uses Chinese period');
   assert.ok(brief.includes('｜'),'zh printBriefState uses Chinese bar');
  }else{
   assert.ok(!prep.includes('。'),`${lang} registrationPrepareStatus must not contain Chinese period: ${prep}`);
   assert.ok(!brief.includes('｜'),`${lang} printBriefState must not contain Chinese bar: ${brief}`);
   assert.ok(prep.includes(' — '),`${lang} registrationPrepareStatus uses clean separator: ${prep}`);
   assert.ok(brief.includes(' · '),`${lang} printBriefState uses clean separator: ${brief}`);
  }
 }
});

test('Official 2027 promo video band is safely wired with faststart MP4, poster, and pure trilingual labels',async()=>{
 const {statSync}=await import('node:fs');
 const voice=read('public/voice.html');
 const sectionMatch=voice.match(/<section[^>]*id="official-promo"[\s\S]*?<\/section>/);
 assert.ok(sectionMatch,'voice.html must include #official-promo section');
 const section=sectionMatch[0];
 assert.ok(voice.indexOf('id="official-promo"')>voice.indexOf('id="ghv-entry-window"'),'promo sits after entry status bar');
 assert.ok(voice.indexOf('id="official-promo"')<voice.indexOf('id="voice-prizes"'),'promo sits before prize section');
 assert.ok(section.includes('preload="none"'),'video must use preload="none" for mobile speed');
 assert.ok(section.includes('playsinline'),'video must use playsinline');
 assert.ok(section.includes('controls'),'video must include native controls');
 const mp4Rel='public/media/voice-of-golden-himal-2027-official-promo.mp4';
 const posterRel='public/media/voice-of-golden-himal-2027-official-promo-poster.jpg';
 assert.ok(section.includes('./media/voice-of-golden-himal-2027-official-promo.mp4'),'references promo mp4');
 assert.ok(section.includes('./media/voice-of-golden-himal-2027-official-promo-poster.jpg'),'references promo poster');
 const mp4Size=statSync(new URL('../'+mp4Rel,import.meta.url)).size;
 const posterSize=statSync(new URL('../'+posterRel,import.meta.url)).size;
 assert.ok(mp4Size>100*1024&&mp4Size<24*1024*1024,`mp4 size out of bounds: ${mp4Size}`);
 assert.ok(posterSize>10*1024&&posterSize<500*1024,`poster size out of bounds: ${posterSize}`);
 const CJK=/[\u4e00-\u9fff]/;
 const CJK_PUNCT=/[。｜、，；：（）「」]/;
 for(const lang of ['zh','en','ne']){
  const matches=[...section.matchAll(new RegExp(`<span class="voice-promo-l" lang="${lang}">([^<]+)</span>`,'g'))];
  assert.ok(matches.length>=2,`missing ${lang} promo heading/lead`);
  if(lang==='en'||lang==='ne'){
   for(const m of matches){
    assert.ok(!CJK.test(m[1]),`${lang} promo text contains CJK: ${m[1]}`);
    assert.ok(!CJK_PUNCT.test(m[1]),`${lang} promo text contains CJK punctuation: ${m[1]}`);
   }
  }
 }

 const home=read('index.html');
 const homeSectionMatch=home.match(/<section[^>]*id="official-promo"[\s\S]*?<\/section>/);
 assert.ok(homeSectionMatch,'index.html must include #official-promo section');
 const homeSection=homeSectionMatch[0];
 assert.ok(home.indexOf('id="official-promo"')>home.indexOf('class="portal-announcements-rail wrap"'),'homepage promo sits after announcements rail');
 assert.ok(home.indexOf('id="official-promo"')<home.indexOf('class="portal-about wrap"'),'homepage promo sits before about section');
 assert.ok(homeSection.includes('preload="none"'),'homepage video must use preload="none"');
 assert.ok(homeSection.includes('playsinline'),'homepage video must use playsinline');
 assert.ok(homeSection.includes('controls'),'homepage video must include native controls');
 assert.ok(homeSection.includes('./media/voice-of-golden-himal-2027-official-promo.mp4'),'homepage references promo mp4');
 assert.ok(homeSection.includes('./media/voice-of-golden-himal-2027-official-promo-poster.jpg'),'homepage references promo poster');
 assert.equal((home.match(/class="portal-choice(?: portal-choice-primary)?"/g)||[]).length,3,'homepage keeps exactly 3 portal choice cards');
 assert.ok(home.includes('./brand-portal.css?v=20270102b'),'index.html cache-busts brand-portal.css');
 for(const lang of ['zh','en','ne']){
  const matches=[...homeSection.matchAll(new RegExp(`<span class="portal-promo-l" lang="${lang}">([^<]+)</span>`,'g'))];
  assert.ok(matches.length>=2,`missing homepage ${lang} promo heading/lead`);
  if(lang==='en'||lang==='ne'){
   for(const m of matches){
    assert.ok(!CJK.test(m[1]),`homepage ${lang} promo text contains CJK: ${m[1]}`);
    assert.ok(!CJK_PUNCT.test(m[1]),`homepage ${lang} promo text contains CJK punctuation: ${m[1]}`);
   }
  }
 }

 const member=read('public/member.html');
 const memberSectionMatch=member.match(/<section[^>]*id="official-promo"[\s\S]*?<\/section>/);
 assert.ok(memberSectionMatch,'public/member.html must include #official-promo section');
 const memberSection=memberSectionMatch[0];
 assert.ok(member.indexOf('id="official-promo"')>member.indexOf('id="signin-panel"'),'member promo sits after signin panel');
 assert.ok(member.indexOf('id="official-promo"')<member.indexOf('class="member-app-choices"'),'member promo sits before member-app-choices');
 assert.ok(memberSection.includes('preload="none"'),'member video must use preload="none"');
 assert.ok(memberSection.includes('playsinline'),'member video must use playsinline');
 assert.ok(memberSection.includes('controls'),'member video must include native controls');
 assert.ok(memberSection.includes('./media/voice-of-golden-himal-2027-official-promo.mp4'),'member references promo mp4');
 assert.ok(memberSection.includes('./media/voice-of-golden-himal-2027-official-promo-poster.jpg'),'member references promo poster');
 assert.ok(member.includes('./member-entry.css?v=20270102a'),'member.html cache-busts member-entry.css');
 for(const lang of ['zh','en','ne']){
  const matches=[...memberSection.matchAll(new RegExp(`<span class="member-promo-l" lang="${lang}">([^<]+)</span>`,'g'))];
  assert.ok(matches.length>=2,`missing member ${lang} promo heading/lead`);
  if(lang==='en'||lang==='ne'){
   for(const m of matches){
    assert.ok(!CJK.test(m[1]),`member ${lang} promo text contains CJK: ${m[1]}`);
    assert.ok(!CJK_PUNCT.test(m[1]),`member ${lang} promo text contains CJK punctuation: ${m[1]}`);
   }
  }
 }
 const memberCss=read('public/member-entry.css');
 assert.match(memberCss,/body\[data-page="member"\]:has\(#member-panel:not\(\[hidden\]\)\)\s*:is\([^)]*\.member-promo-band[^)]*\)/,'member-entry.css must auto-hide .member-promo-band when logged in');
});


