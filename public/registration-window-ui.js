/* Golden Himal Voice — scheduled entry status. The server, not this clock,
   decides whether a TEST application may be submitted. */
(()=>{
'use strict';
const root=document.getElementById('ghv-entry-window');
const heading=document.getElementById('ghv-entry-window-title');
const note=document.getElementById('ghv-entry-window-note');
const clock=document.getElementById('ghv-entry-window-clock');
const text={
 zh:{testing:['目前開放內部測試','測試資料不算正式海選報名。前線驗收通過後將關閉測試收件。'],
 paused:['測試結束，報名尚未開放','2027年1月1日開始海選收件；請先準備演唱Demo。'],
 countdown:['距離海選報名開始','2027年1月1日零時（尼泊爾時間）起收件；目前不能送出正式報名。'],
 official_countdown:['距離 2027 正式海選報名開跑','2027 年 1 月 1 日 00:00（尼泊爾時間）準時開放線上報名，請先準備好您的演唱影片！'],
 official_open:['2027 年 1 月線上海選正式開放報名中','收件期間：2027 年 1 月 1 日至 1 月 31 日（尼泊爾時間）。歡迎年滿 18 歲歌唱愛好者免費報名！'],
 awaiting_launch_approval:['預定日期已到，等待主辦確認開放','為保護參賽資料，正式報名系統尚未啟用；請以官網公告為準。'],
 closed:['本次海選收件已截止','正式收件期間為2027年1月1日至31日（尼泊爾時間）。'],
 unavailable:['暫時無法確認報名狀態','請重新整理頁面。正式報名仍以主辦公告為準。'],
 countdownLabel:['距離開始',''],day:'天',hour:'小時',minute:'分鐘'},
 en:{testing:['Internal TEST is available','TEST applications are not official contest entries. TEST closes after acceptance.'],
 paused:['Registration is not open yet','Prepare your singing Demo; the planned opening is January 1, 2027.'],
 countdown:['Countdown to audition entry','Opens January 1, 2027, at 00:00 Nepal time. Official entries cannot be submitted yet.'],
 official_countdown:['Countdown to Official 2027 Registration','Opens January 1, 2027, at 00:00 Nepal time. Prepare your 60–90-second singing video!'],
 official_open:['Official 2027 Audition Registration Is Open','Open January 1–31, 2027 (Nepal time). Free online audition entry for singers aged 18+!'],
 awaiting_launch_approval:['Opening date reached — awaiting organizer approval','The official submission system is not enabled yet. Check the official announcement.'],
 closed:['Audition entries are closed','The official entry window is January 1–31, 2027 (Nepal time).'],
 unavailable:['Entry status temporarily unavailable','Refresh this page. The official organizer notice controls opening.'],
 countdownLabel:['Time until opening',''],day:'d',hour:'h',minute:'min'},
 ne:{testing:['आन्तरिक परीक्षण चलिरहेको छ','परीक्षणमा बुझाएको फाराम आधिकारिक प्रतियोगिताको आवेदन होइन।'],
 paused:['आधिकारिक दर्ता अझै खुलेको छैन','गीतको डेमो तयार गर्नुहोस्। दर्ता १ जनवरी २०२७ बाट सुरु हुने योजना छ।'],
 countdown:['दर्ता खुल्न बाँकी समय','नेपाल समयअनुसार १ जनवरी २०२७, बिहान १२:०० बाट दर्ता सुरु हुने योजना छ।'],
 official_countdown:['२०२७ आधिकारिक दर्ता खुल्न बाँकी समय','नेपाल समयअनुसार २०२७ जनवरी १, राति १२:०० बाट आधिकारिक अनलाइन दर्ता सुरु हुन्छ!'],
 official_open:['२०२७ अनलाइन अडिसन दर्ता खुला छ','अवधि: २०२७ जनवरी १–३१ (नेपाल समय)। १८ वर्ष पूरा भएका गायकहरूले निःशुल्क दर्ता गर्न सक्नुहुन्छ!'],
 awaiting_launch_approval:['मिति आएको छ, आयोजकको स्वीकृति बाँकी छ','आधिकारिक दर्ता प्रणाली अझै खोलिएको छैन। आधिकारिक सूचना हेर्नुहोस्।'],
 closed:['यो चरणको दर्ता बन्द भएको छ','आधिकारिक दर्ता अवधि १–३१ जनवरी २०२७ (नेपाल समय) हो।'],
 unavailable:['दर्ता स्थिति जाँच्न सकिएन','पृष्ठ पुनः खोल्नुहोस्। आयोजकको आधिकारिक सूचना हेर्नुहोस्।'],
 countdownLabel:['दर्ता खुल्न बाँकी',''],day:'दिन',hour:'घण्टा',minute:'मिनेट'}
};
const officialCopy={
 zh:{
  memberFeeBoundaryVisible:'歡迎報名 Golden Himal Voice 2027！首次使用請先完成帳號登入，即可填寫正式海選報名表（海選免費）。',
  formLead:'2027 年 1 月線上海選正式報名表。標有 * 的欄位為必填。',
  entryPeriodHelp:'正式收件期間為 2027 年 1 月 1 日至 1 月 31 日（尼泊爾時間）。',
  frontlineAgeNotice:'請填寫正確個人資料與出生日期，並選擇 A 區布德沃爾（Butwal）或 B 區婆羅多布爾（Bharatpur）。參賽者須年滿 18 歲，學歷不限。',
  entryProofReminder:'請填寫真實聯絡資訊以便主辦方聯繫；請勿將身分證件上傳至公開連結。',
  save:'送出我的正式報名',
  saveHelp:'送出後主辦方將審查您的資料與影片，並以信件通知審核結果。',
  officialBoundary:'Golden Himal Voice 2027 官方報名系統。',
  footer:'Golden Himal Voice 2027 · 官方參賽入口',
  rewardsStatus:'2027 年度正式賽事獎項資訊；各階段細節依主辦單位官網公告。',
  noticeDisclaimer:'Golden Himal Voice 2027 官方比賽規則與資訊。',
  news04lead:'報名前資料準備與海選影片提交說明',
  guideFeeText:'報名資料 · Demo 規則 · 免費海選',
  phoneVideoGuideAccess:'登入後即可在「歌曲與影片」步驟直接從手機上傳影片，或貼上公開／不公開的外部影片連結。',
  phoneVideoGuideReady:'已啟用手機影片直傳！請在 1 月報名的「歌曲與影片」步驟選擇上傳影片或貼上外部連結。',
  videoPlatformSimpleNote:'登入後可選擇直接上傳手機影片，或貼上開放觀看的 YouTube／TikTok／雲端影片連結。',
  accountToolsEyebrow:'參賽帳號管理',
  accountErase:'永久刪除我的帳號',
  deleteEntry:'刪除這筆報名',
  pwIntro:'免收驗證信！直接設定自己的帳號與密碼即可快速登入報名。',
  pwCreate:'建立參賽帳號',
  pwDoCreate:'建立參賽帳號',
  pwReady:'請務必妥善保存建立帳號時顯示的一次性救援碼，忘記密碼時可使用。'
 },
 en:{
  memberFeeBoundaryVisible:'Welcome to Golden Himal Voice 2027! Sign in first to complete your official online audition entry (free to enter).',
  formLead:'Official January 2027 Online Audition Registration. Fields marked * are required.',
  entryPeriodHelp:'Official audition submissions are open January 1–31, 2027 (Nepal time).',
  frontlineAgeNotice:'Enter your accurate personal details and date of birth, and choose Area A (Butwal) or Area B (Bharatpur). Entrants must be 18 or older; no education requirement.',
  entryProofReminder:'Please enter accurate contact information so organizers can reach you. Do not share identity documents on public links.',
  save:'Submit my official application',
  saveHelp:'After submission, organizers will review your entry and notify you of the result.',
  officialBoundary:'Golden Himal Voice 2027 Official Registration Portal.',
  footer:'Golden Himal Voice 2027 · Official Contestant Portal',
  rewardsStatus:'Official 2027 competition awards. Event details follow organizer announcements.',
  noticeDisclaimer:'Official Golden Himal Voice 2027 competition rules and information.',
  news04lead:'What to prepare before submitting your 2027 audition entry',
  guideFeeText:'Entry details · Demo rules · Free audition',
  phoneVideoGuideAccess:'After signing in, upload directly from your phone or paste an open-access external video link in the Song & Video step.',
  phoneVideoGuideReady:'Phone direct upload is ready! Open the Song & Video step to upload from your phone or paste an open-access link.',
  videoPlatformSimpleNote:'Sign in to upload directly from your phone or paste an open-access YouTube, TikTok, or cloud video link.',
  accountToolsEyebrow:'Contestant account management',
  accountErase:'Permanently delete my account',
  deleteEntry:'Delete this application',
  pwIntro:'No email code required — create your own username and password to sign in and apply right away.',
  pwCreate:'Create contestant account',
  pwDoCreate:'Create contestant account',
  pwReady:'Keep your one-time recovery code safe in case you ever need to reset your password.'
 },
 ne:{
  memberFeeBoundaryVisible:'Golden Himal Voice 2027 मा स्वागत छ! पहिले लगइन गरी आधिकारिक अनलाइन अडिसन फाराम भर्नुहोस् (अडिसन निःशुल्क छ)।',
  formLead:'२०२७ जनवरी अनलाइन अडिसन आधिकारिक दर्ता फाराम। * चिन्ह भएका विवरण अनिवार्य छन्।',
  entryPeriodHelp:'आधिकारिक दर्ता अवधि २०२७ जनवरी १–३१ (नेपाल समय) हो।',
  frontlineAgeNotice:'सही व्यक्तिगत विवरण र जन्म मिति भर्नुहोस् तथा क्षेत्र A बुटवल (Butwal) वा क्षेत्र B भरतपुर (Bharatpur) छान्नुहोस्। १८ वर्ष पूरा भएको हुनुपर्छ; शैक्षिक योग्यता अनिवार्य छैन।',
  entryProofReminder:'आयोजकले सम्पर्क गर्न सक्ने सही विवरण भर्नुहोस्। सार्वजनिक लिङ्कमा परिचयपत्र नराख्नुहोस्।',
  save:'मेरो आधिकारिक आवेदन पठाउनुहोस्',
  saveHelp:'पठाएपछि आयोजकले तपाईंको विवरण र भिडियो जाँच गरी नतिजा जानकारी गराउनेछन्।',
  officialBoundary:'Golden Himal Voice 2027 आधिकारिक दर्ता पोर्टल।',
  footer:'Golden Himal Voice 2027 · आधिकारिक सहभागी पोर्टल',
  rewardsStatus:'२०२७ आधिकारिक प्रतियोगिता पुरस्कार विवरण।',
  noticeDisclaimer:'Golden Himal Voice 2027 आधिकारिक नियम र जानकारी।',
  news04lead:'दर्ताअघि तयार गर्नुपर्ने विवरण र भिडियो जानकारी',
  guideFeeText:'दर्ता विवरण · डेमो नियम · निःशुल्क अडिसन',
  phoneVideoGuideAccess:'लगइन गरेपछि गीत र भिडियो चरणमा फोनबाट प्रत्यक्ष अपलोड गर्न वा खुला भिडियो लिङ्क राख्न सकिन्छ।',
  phoneVideoGuideReady:'फोनबाट प्रत्यक्ष अपलोड उपलब्ध छ! गीत र भिडियो चरणमा भिडियो अपलोड गर्नुहोस् वा खुला लिङ्क राख्नुहोस्।',
  videoPlatformSimpleNote:'लगइन गरी फोनबाट भिडियो अपलोड गर्न वा खुला YouTube/TikTok/क्लाउड लिङ्क राख्न सकिन्छ।',
  accountToolsEyebrow:'सहभागी खाता व्यवस्थापन',
  accountErase:'मेरो खाता स्थायी रूपमा मेट्नुहोस्',
  deleteEntry:'यो आवेदन मेटाउनुहोस्',
  pwIntro:'इमेल कोड नचाहिने — आफ्नै प्रयोगकर्ता नाम र पासवर्ड बनाएर तुरुन्तै दर्ता गर्नुहोस्।',
  pwCreate:'सहभागी खाता बनाउनुहोस्',
  pwDoCreate:'सहभागी खाता बनाउनुहोस्',
  pwReady:'पासवर्ड बिर्सेमा प्रयोग गर्न एकपटकको रिकभरी कोड सुरक्षित राख्नुहोस्।'
 }
};
let info=null,offset=0;
const lang=()=>['en','ne','zh'].includes(window.GHVLocale?.lang)?window.GHVLocale.lang:(document.documentElement.lang?.startsWith('zh')?'zh':document.documentElement.lang?.startsWith('ne')?'ne':'en');
function applyOfficialBranding(){
 const active=info?.officialMode===true;
 if(document.body){
  if(active)document.body.dataset.ghvOfficialMode='true';
  else delete document.body.dataset.ghvOfficialMode;
 }
 if(!active)return;
 document.querySelectorAll('.test-site-banner').forEach(el=>{el.hidden=true});
 const oc=officialCopy[lang()]||officialCopy.en;
 document.querySelectorAll('[data-l],[data-t]').forEach(el=>{
  const key=el.dataset.l||el.dataset.t;
  if(key&&Object.hasOwn(oc,key))el.textContent=oc[key];
 });
 const pwMap={intro:'pwIntro',create:'pwCreate',doCreate:'pwDoCreate',ready:'pwReady'};
 document.querySelectorAll('[data-pw]').forEach(el=>{
  const mapped=pwMap[el.dataset.pw];
  if(mapped&&oc[mapped])el.textContent=oc[mapped];
 });
}
function draw(){
 applyOfficialBranding();
 if(!root||!heading||!note||!clock)return;
 const t=text[lang()],state=info?.phase&&t[info.phase]?info.phase:'unavailable';
 const [title,description]=t[state];
 heading.textContent=title;note.textContent=description;
 root.dataset.phase=state;
 const formButton=document.querySelector('#application-form button[type="submit"]');
 if(formButton&&info){formButton.dataset.windowBlocked=String(!info.testSubmissionsAllowed);formButton.disabled=formButton.dataset.windowBlocked==='true'||formButton.dataset.entriesBlocked==='true';}
 if(!info||state==='testing'||state==='official_open'||state==='closed'||state==='awaiting_launch_approval'){
  clock.hidden=true;clock.textContent='';return;
 }
 const left=Math.max(0,Date.parse(info.opensAt)-(Date.now()+offset));
 if(!Number.isFinite(left)||left===0){clock.hidden=true;clock.textContent='';return}
 const minutes=Math.ceil(left/60000);
 const days=Math.floor(minutes/(24*60));
 const hours=Math.floor((minutes%(24*60))/60);
 const mins=minutes%60;
 clock.hidden=false;
 clock.textContent=[days+t.day,hours+t.hour,mins+t.minute].join(' · ');
}
async function refresh(){
 try{
  const res=await fetch('/api/staging/registration-window',{cache:'no-store',credentials:'same-origin'});
  if(!res.ok)throw Error('window_unavailable');
  const data=await res.json();
  if(data.ok!==true||typeof data.opensAt!=='string'||!data.serverNow)throw Error('window_unavailable');
  info=data;
  offset=Date.parse(data.serverNow)-Date.now();
 }catch{info=null}
 draw();
}
window.addEventListener('ghv:languagechange',draw);
document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>queueMicrotask(draw)));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
refresh();
setInterval(draw,30000);
setInterval(refresh,300000);
})();
