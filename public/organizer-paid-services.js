// Organizer-only dynamic paid services monitor (Cloudflare Stream + Resend).
// Mounts ONLY when role === 'organizer' inside #organizer-paid-services.
// Never exposes API tokens, Account IDs, or raw emails. Never renders 0 when official API fails.
(()=>{
 const PRO_KEY='ghv_organizer_resend_pro_v1';
 const AUTO_REFRESH_MS=60000;
 const COPY={
  zh:{
   title:'付費服務主動偵測與額度應對中心',
   subtitle:'僅主辦方可見｜即時偵測 Cloudflare Stream 與 Resend 真實用量（GitHub 與 D1 皆免費不計入）',
   refresh:'立即重新偵測',
   refreshing:'偵測中…',
   lastChecked:'最後偵測時間：',
   pulse:(p)=>`即時概況：總報名 ${p.totalApplications} 筆（今日 +${p.todayApplications}）｜影片進行中上傳 ${p.pendingUploads} 筆｜已就緒影片 ${p.readyVideos} 支`,
   apiError:'暫時無法讀取付費服務偵測資料，請點擊「立即重新偵測」重試（不以 0 誤顯示）。',
   streamTitle:'Cloudflare Stream 影片空間與播放流量',
   streamPlan:'已購 US$5 / 約 NT$160 入門套件（1,000 分鐘儲存＋5,000 分鐘觀看）',
   streamUnavailableBadge:'⚪ 無法讀取',
   streamUnavailableMsg:'暫時無法讀取官方數據，請點擊「立即重新偵測」重試（系統不會誤顯示為 0）。',
   streamStorageLabel:(used,limit,pct)=>`已用儲存：${used} 分鐘 ／ 總上限 ${limit} 分鐘（${pct}%）`,
   streamReservedNote:(pendingMin,pendingCount,rawCount)=>`含 D1 預留中上傳：${pendingMin} 分鐘（${pendingCount} 筆進行中）｜待回收 5 分鐘原片：${rawCount} 支`,
   streamCapacityCalc:(entrants,videos)=>`剩餘空間大約還可容納 ${entrants} 位傳滿 5 支影片的選手（或 ${videos} 支 90 秒影片）`,
   streamDeliveryLabel:(est,inc)=>`本月預估觀看流量：${est} 分鐘 ／ 入門套件含 ${inc} 分鐘（超過每千分鐘 US$1，依本月評審評分與預覽推估）`,
   streamSafeBadge:'🟢 安全充裕',
   streamSafeMsg:'目前 NT$160 入門套件額度充足，暫時不需加購。',
   streamWarnBadge:'🟡 提前預警',
   streamWarnMsg:'容量已達 70% 以上！若報名持續湧入，建議點擊下方連結加購下一包 1,000 分鐘（+US$5 / 約 NT$160）。',
   streamCritBadge:'🔴 緊急爆量',
   streamCritMsg:'容量即將滿額！系統已自動啟動防護，將新選手引導改貼 YouTube / Google Drive 外部連結（報名不會中斷）。若要恢復手機直接上傳，請立即點擊下方連結擴充容量。',
   streamBtnBuy:'前往 Cloudflare Stream 方案與加購 ↗',
   streamBtnBill:'查看 Cloudflare 帳單用量 ↗',
   resendTitle:'Resend 每日／每月寄信額度偵測',
   resendPlanFree:'目前免費版 $0（每日硬上限 100 封｜每月上限 3,000 封）',
   resendPlanPro:'已切換為 Resend Pro 模式（無單日 100 封上限｜每月上限 50,000 封）',
   resendTodayFree:(n,lim)=>`今日已寄出：${n} 封 ／ 免費上限 ${lim} 封（UTC 0:00 / 台灣 08:00 自動重置）`,
   resendTodayPro:(n)=>`今日已寄出：${n} 封（Pro 方案無單日 100 封上限）`,
   resendMonth:(n,lim)=>`本月累計寄出：${n} 封 ／ ${lim} 封`,
   resendBreakdown:(b)=>`今日明細：會員驗證碼 ${b.memberOtp} 封｜工作人員登入碼 ${b.staffOtp} 封｜審核／補件通知信 ${b.reviewNotices} 封`,
   resendFailedNote:(n)=>`偵測到今日有 ${n} 筆寄信失敗或遭拒寄，請優先檢查 Resend 額度。`,
   resendSafeBadge:'🟢 安全充裕',
   resendSafeMsg:'今日免費寄信額度充裕，不需付費。',
   resendWarnBadge:'🟡 接近單日上限',
   resendWarnMsg:'今日寄信量已逼近 100 封免費上限！若今天或即將正式開賽，建議點擊下方連結升級 Resend Pro（US$20 / 約 NT$650，解除單日 100 封限制）。',
   resendCritBadge:'🔴 單日滿額應對',
   resendCritMsg:'今日 100 封免費扣打已用盡（將於明天 UTC 0:00 / 台灣時間 08:00 自動重置）。緊急應對方案：可通知今日新選手在報名頁改用「免 Email 帳號密碼＋救援碼」直接註冊報名，或立即點擊下方連結升級 Resend Pro 即刻解除限制。',
   resendProSafeMsg:'已標記升級 Resend Pro（50,000 封／月，無單日 100 封限制），本月額度充裕。',
   resendProWarnMsg:'本月 Resend Pro 寄信量已達 70% 以上，請留意每月 50,000 封額度。',
   resendProCritMsg:'本月 Resend Pro 寄信量已達 85% 以上，請至 Resend 後台確認用量。',
   resendProToggle:'我已升級 Resend Pro（解除單日 100 封警告）',
   resendBtnPro:'前往 Resend 方案升級 Pro ↗',
   resendBtnLogs:'查看 Resend 發信紀錄與用量 ↗',
   eyebrow:'系統維運與額度監控（設計與管理端專用）',
   topAlertPrefix:'系統額度提醒：',
   topAlertJump:'查看下方額度中心 ↓'
  },
  en:{
   title:'Paid Services Live Quota & Action Center',
   subtitle:'Organizer only · Real-time Cloudflare Stream & Resend telemetry (GitHub & D1 are free and excluded)',
   refresh:'Refresh now',
   refreshing:'Checking…',
   lastChecked:'Last checked: ',
   pulse:(p)=>`Live pulse: ${p.totalApplications} entries (+${p.todayApplications} today) · ${p.pendingUploads} uploads in progress · ${p.readyVideos} videos ready`,
   apiError:'Temporarily unable to load official usage data. Click “Refresh now” to retry (never shown as 0).',
   streamTitle:'Cloudflare Stream Storage & Delivery',
   streamPlan:'Starter Bundle US$5/mo (1,000 stored min + 5,000 delivered min)',
   streamUnavailableBadge:'⚪ Unavailable',
   streamUnavailableMsg:'Temporarily unable to read official Cloudflare Stream usage. Click “Refresh now” to retry (never shown as 0).',
   streamStorageLabel:(used,limit,pct)=>`Stored: ${used} min / ${limit} min limit (${pct}%)`,
   streamReservedNote:(pendingMin,pendingCount,rawCount)=>`Includes ${pendingMin} min reserved in D1 (${pendingCount} active) · ${rawCount} raw 5-min sources awaiting auto-cleanup`,
   streamCapacityCalc:(entrants,videos)=>`Remaining capacity fits approx. ${entrants} full 5-video contestants (or ${videos} 90-second videos)`,
   streamDeliveryLabel:(est,inc)=>`Estimated monthly delivery: ${est} min / ${inc} min included ($1 per extra 1,000 min; based on scores & uploads)`,
   streamSafeBadge:'🟢 Healthy',
   streamSafeMsg:'Starter Bundle capacity is healthy. No add-on needed right now.',
   streamWarnBadge:'🟡 Early Warning',
   streamWarnMsg:'Usage has reached 70%+! If registrations keep rising, click below to add another 1,000 minutes (+US$5/mo).',
   streamCritBadge:'🔴 Critical Capacity',
   streamCritMsg:'Storage is nearly full! Auto-protection is active and guides new contestants to paste YouTube / Google Drive links without stopping registration. Click below to expand capacity to restore phone uploads.',
   streamBtnBuy:'Open Cloudflare Stream Plans ↗',
   streamBtnBill:'View Cloudflare Billing Usage ↗',
   resendTitle:'Resend Daily & Monthly Email Quota',
   resendPlanFree:'Free Plan $0 (100 emails/day cap · 3,000/month)',
   resendPlanPro:'Resend Pro mode enabled (No 100/day cap · 50,000/month)',
   resendTodayFree:(n,lim)=>`Sent today: ${n} / ${lim} free daily cap (resets 00:00 UTC)`,
   resendTodayPro:(n)=>`Sent today: ${n} (No daily cap on Pro)`,
   resendMonth:(n,lim)=>`Sent this month: ${n} / ${lim}`,
   resendBreakdown:(b)=>`Today: Member OTP ${b.memberOtp} · Staff OTP ${b.staffOtp} · Review/Supplement notices ${b.reviewNotices}`,
   resendFailedNote:(n)=>`Detected ${n} failed or rejected sends today. Check Resend quota immediately.`,
   resendSafeBadge:'🟢 Healthy',
   resendSafeMsg:'Free daily email allowance is healthy. No upgrade needed today.',
   resendWarnBadge:'🟡 Near Daily Cap',
   resendWarnMsg:'Daily sends are approaching the 100/day free cap! Upgrade to Resend Pro (US$20/mo) before opening day to remove the daily cap.',
   resendCritBadge:'🔴 Daily Cap Action',
   resendCritMsg:'The 100/day free quota is exhausted (resets 00:00 UTC / 08:00 Taiwan). Emergency action: direct today’s new contestants to password + recovery-code signup, or upgrade to Resend Pro immediately.',
   resendProSafeMsg:'Marked as Resend Pro (50,000/month, no daily limit). Monthly allowance is healthy.',
   resendProWarnMsg:'Monthly Resend Pro usage reached 70%+. Monitor your 50,000/month quota.',
   resendProCritMsg:'Monthly Resend Pro usage reached 85%+. Check your Resend dashboard.',
   resendProToggle:'I have upgraded to Resend Pro (clear 100/day warning)',
   resendBtnPro:'Upgrade to Resend Pro ↗',
   resendBtnLogs:'View Resend Logs & Usage ↗',
   eyebrow:'System & Billing Telemetry (Admin / Technical)',
   topAlertPrefix:'Quota notice: ',
   topAlertJump:'Jump to quota center ↓'
  },
  ne:{
   title:'सशुल्क सेवा कोटा र कार्य केन्द्र',
   subtitle:'आयोजकको लागि मात्र · Cloudflare Stream र Resend को प्रत्यक्ष प्रयोग (GitHub र D1 निःशुल्क छन्)',
   refresh:'अहिले ताजा गर्नुहोस्',
   refreshing:'जाँच हुँदैछ…',
   lastChecked:'अन्तिम जाँच: ',
   pulse:(p)=>`प्रत्यक्ष स्थिति: कुल दर्ता ${p.totalApplications} (आज +${p.todayApplications}) · अपलोड जारी ${p.pendingUploads} · तयार भिडियो ${p.readyVideos}`,
   apiError:'आधिकारिक डाटा पढ्न सकिएन। कृपया “अहिले ताजा गर्नुहोस्” थिचेर फेरि प्रयास गर्नुहोस् (० देखाइने छैन)।',
   streamTitle:'Cloudflare Stream भिडियो भण्डारण र स्ट्रिमिङ',
   streamPlan:'Starter प्याकेज US$5/महिना (१,००० मिनेट भण्डारण + ५,००० मिनेट स्ट्रिमिङ)',
   streamUnavailableBadge:'⚪ उपलब्ध छैन',
   streamUnavailableMsg:'आधिकारिक Cloudflare Stream डाटा पढ्न सकिएन। कृपया पुनः प्रयास गर्नुहोस् (० देखाइने छैन)।',
   streamStorageLabel:(used,limit,pct)=>`प्रयोग भएको भण्डारण: ${used} मिनेट / ${limit} मिनेट सीमा (${pct}%)`,
   streamReservedNote:(pendingMin,pendingCount,rawCount)=>`D1 मा आरक्षित: ${pendingMin} मिनेट (${pendingCount} जारी) · सफाइ बाँकी मूल फाइल: ${rawCount}`,
   streamCapacityCalc:(entrants,videos)=>`बाँकी स्थानमा लगभग ${entrants} जना ५-भिडियो सहभागी (वा ${videos} वटा ९०-सेकेन्ड भिडियो) अटाउँछन्`,
   streamDeliveryLabel:(est,inc)=>`अनुमानित मासिक प्रसारण: ${est} मिनेट / ${inc} मिनेट समावेश (प्रति १,००० अतिरिक्त मिनेट US$1)`,
   streamSafeBadge:'🟢 पर्याप्त छ',
   streamSafeMsg:'Starter प्याकेजको कोटा पर्याप्त छ; अहिले थप्नु पर्दैन।',
   streamWarnBadge:'🟡 अग्रिम चेतावनी',
   streamWarnMsg:'प्रयोग ७०% नाघेको छ! दर्ता बढिरहेमा तलको लिङ्कबाट थप १,००० मिनेट (+US$5) थप्नुहोस्।',
   streamCritBadge:'🔴 आपतकालीन सीमा',
   streamCritMsg:'स्थान भरिने क्रममा छ! प्रणालीले नयाँ सहभागीलाई YouTube / Google Drive लिङ्क प्रयोग गर्न मार्गदर्शन गरिरहेको छ। फोन अपलोड पुनः सुरु गर्न तलबाट कोटा थप्नुहोस्।',
   streamBtnBuy:'Cloudflare Stream योजना खोल्नुहोस् ↗',
   streamBtnBill:'Cloudflare बिल र प्रयोग हेर्नुहोस् ↗',
   resendTitle:'Resend दैनिक / मासिक इमेल कोटा',
   resendPlanFree:'निःशुल्क योजना $0 (दैनिक सीमा १०० · मासिक ३,०००)',
   resendPlanPro:'Resend Pro मोड सक्रिय (दैनिक १०० सीमा छैन · मासिक ५०,०००)',
   resendTodayFree:(n,lim)=>`आज पठाइएको: ${n} / ${lim} निःशुल्क दैनिक सीमा (UTC 0:00 मा रिसेट)`,
   resendTodayPro:(n)=>`आज पठाइएको: ${n} (Pro मा दैनिक सीमा छैन)`,
   resendMonth:(n,lim)=>`यो महिना जम्मा: ${n} / ${lim}`,
   resendBreakdown:(b)=>`आजको विवरण: सदस्य OTP ${b.memberOtp} · कर्मचारी OTP ${b.staffOtp} · समीक्षा सूचना ${b.reviewNotices}`,
   resendFailedNote:(n)=>`आज ${n} इमेल असफल वा अस्वीकृत भए। कृपया Resend कोटा जाँच गर्नुहोस्।`,
   resendSafeBadge:'🟢 पर्याप्त छ',
   resendSafeMsg:'आजको निःशुल्क इमेल कोटा पर्याप्त छ।',
   resendWarnBadge:'🟡 दैनिक सीमा नजिक',
   resendWarnMsg:'आजको इमेल १०० को सीमा नजिक पुगेको छ! Resend Pro (US$20/महिना) मा अपग्रेड गर्ने विचार गर्नुहोस्।',
   resendCritBadge:'🔴 दैनिक सीमा पूरा',
   resendCritMsg:'आजको १०० निःशुल्क इमेल कोटा सकियो (भोलि UTC 0:00 मा रिसेट)। नयाँ सहभागीलाई पासवर्ड दर्ता प्रयोग गर्न भन्नुहोस् वा Resend Pro मा अपग्रेड गर्नुहोस्।',
   resendProSafeMsg:'Resend Pro (५०,०००/महिना) चिन्ह लगाइएको छ। मासिक कोटा पर्याप्त छ।',
   resendProWarnMsg:'मासिक Resend Pro प्रयोग ७०% नाघेको छ।',
   resendProCritMsg:'मासिक Resend Pro प्रयोग ८५% नाघेको छ।',
   resendProToggle:'मैले Resend Pro मा अपग्रेड गरिसकेँ (दैनिक १०० चेतावनी हटाउनुहोस्)',
   resendBtnPro:'Resend Pro मा अपग्रेड गर्नुहोस् ↗',
   resendBtnLogs:'Resend लग र प्रयोग हेर्नुहोस् ↗',
   eyebrow:'प्रणाली र कोटा निगरानी (प्रशासकका लागि)',
   topAlertPrefix:'कोटा सूचना: ',
   topAlertJump:'तलको कोटा केन्द्र हेर्नुहोस् ↓'
  }
 };

 let state=null,fetchError=false,loading=false,epoch=0,timer=null,activeApi=null,checkCurrent=()=>false;

 function langKey(){
  const raw=String(window.GHVLocale?.lang||document.documentElement.lang||'zh').toLowerCase();
  return raw==='ne'?'ne':raw.startsWith('en')?'en':'zh';
 }
 function readProFlag(){
  try{return localStorage.getItem(PRO_KEY)==='true'}catch{return false}
 }
 function writeProFlag(val){
  try{localStorage.setItem(PRO_KEY,val?'true':'false')}catch{}
 }
 function el(tag,text,cls){
  const e=document.createElement(tag);
  if(text!==undefined&&text!==null)e.textContent=text;
  if(cls)e.className=cls;
  return e;
 }
 function extLink(href,text,cls){
  const a=el('a',text,cls||'btn btn-soft');
  a.href=href;a.target='_blank';a.rel='noopener noreferrer';
  return a;
 }
 function badgeNode(level,text){
  const span=el('span',text,'paid-status-badge paid-status-'+level);
  span.dataset.statusLevel=level;
  return span;
 }
 function meterNode(value,max,level,label){
  const wrap=el('div',null,'paid-meter');
  const p=document.createElement('progress');
  p.max=Math.max(1,Number(max)||1);
  p.value=Math.max(0,Math.min(p.max,Number(value)||0));
  p.dataset.statusLevel=level;
  p.setAttribute('aria-label',label);
  wrap.append(p);
  return wrap;
 }

 function render(){
  const root=document.getElementById('organizer-paid-services');
  if(!root||root.hidden)return;
  const t=COPY[langKey()];
  const eyebrowEl=document.getElementById('paid-services-eyebrow');
  const titleEl=document.getElementById('paid-services-title');
  const subEl=document.getElementById('paid-services-subtitle');
  const btn=document.getElementById('paid-services-refresh');
  const meta=document.getElementById('paid-services-meta');
  const pulse=document.getElementById('paid-services-pulse');
  const grid=document.getElementById('paid-services-grid');
  const topAlert=document.getElementById('paid-services-top-alert');
  const topAlertText=document.getElementById('paid-services-top-alert-text');
  const topAlertLink=document.getElementById('paid-services-top-alert-link');
  if(!titleEl||!grid)return;

  if(eyebrowEl)eyebrowEl.textContent=t.eyebrow;
  titleEl.textContent=t.title;
  if(subEl)subEl.textContent=t.subtitle;
  if(topAlertLink)topAlertLink.textContent=t.topAlertJump;
  if(btn){btn.textContent=loading?t.refreshing:t.refresh;btn.disabled=loading}
  if(meta){
   if(state?.checkedAt){
    const dt=new Date(state.checkedAt);
    const formatted=Number.isFinite(dt.getTime())?dt.toLocaleTimeString(langKey()==='zh'?'zh-TW':langKey()==='ne'?'ne-NP':'en-US',{hour12:false}):state.checkedAt;
    meta.textContent=t.lastChecked+formatted;
   }else{meta.textContent=''}
  }
  if(pulse){
   pulse.hidden=!state?.pulse;
   pulse.textContent=state?.pulse?t.pulse(state.pulse):'';
  }

  grid.replaceChildren();
  if(fetchError&&!state){
   if(topAlert)topAlert.hidden=true;
   const err=el('p',t.apiError,'paid-alert-box paid-status-unavailable');
   err.setAttribute('role','status');
   grid.append(err);
   return;
  }
  if(!state){
   if(topAlert)topAlert.hidden=true;
   grid.append(el('p',t.refreshing,'minor'));
   return;
  }

  // Card 1: Cloudflare Stream
  const s=state.stream||{officialAvailable:false,status:'unavailable'};
  const streamCard=el('article',null,'paid-service-card');
  streamCard.id='paid-card-stream';
  const streamHead=el('div',null,'paid-card-head');
  const streamTitleWrap=el('div');
  streamTitleWrap.append(el('h4',t.streamTitle),el('p',t.streamPlan,'minor'));
  const streamBadgeText=s.status==='safe'?t.streamSafeBadge:s.status==='warning'?t.streamWarnBadge:s.status==='critical'?t.streamCritBadge:t.streamUnavailableBadge;
  streamHead.append(streamTitleWrap,badgeNode(s.status,streamBadgeText));
  streamCard.append(streamHead);

  if(s.officialAvailable){
   const used=s.effectiveOccupiedMinutes??s.occupiedMinutes;
   const limit=s.paidMinutes;
   const pct=s.percentUsed;
   streamCard.append(
    el('p',t.streamStorageLabel(used,limit,pct),'paid-metric-main'),
    meterNode(used,limit,s.status,t.streamTitle),
    el('p',t.streamCapacityCalc(s.remainingFiveVideoEntrants,s.remainingNinetySecVideos),'paid-metric-calc'),
    el('p',t.streamReservedNote(s.pendingReservedMinutes??0,s.pendingUploads??0,s.unreclaimedRawSources??0),'minor'),
    el('p',t.streamDeliveryLabel(s.estimatedDeliveryMinutes??0,s.includedDeliveryMinutes??5000),'paid-metric-sub')
   );
   const msg=s.status==='safe'?t.streamSafeMsg:s.status==='warning'?t.streamWarnMsg:t.streamCritMsg;
   streamCard.append(el('p',msg,'paid-advice paid-advice-'+s.status));
  }else{
   const msgBox=el('p',t.streamUnavailableMsg,'paid-advice paid-advice-unavailable');
   msgBox.dataset.streamUnavailable='true';
   streamCard.append(
    msgBox,
    el('p',t.streamReservedNote(s.pendingReservedMinutes??0,s.pendingUploads??0,s.unreclaimedRawSources??0),'minor')
   );
  }
  const streamActions=el('div',null,'paid-card-actions');
  streamActions.append(
   extLink('https://dash.cloudflare.com/?to=/:account/stream',t.streamBtnBuy,'btn btn-primary'),
   extLink('https://dash.cloudflare.com/?to=/:account/billing',t.streamBtnBill,'btn btn-soft')
  );
  streamCard.append(streamActions);

  // Card 2: Resend
  const r=state.resend||{todaySent:0,monthSent:0,todayFailed:0,freeDailyLimit:100,freeMonthlyLimit:3000,proMonthlyLimit:50000,breakdown:{today:{memberOtp:0,staffOtp:0,reviewNotices:0}}};
  const isPro=readProFlag()||r.serverPlan==='pro';
  const rStatus=isPro?r.statusPro:r.statusFree;
  const resendCard=el('article',null,'paid-service-card');
  resendCard.id='paid-card-resend';
  const resendHead=el('div',null,'paid-card-head');
  const resendTitleWrap=el('div');
  resendTitleWrap.append(el('h4',t.resendTitle),el('p',isPro?t.resendPlanPro:t.resendPlanFree,'minor'));
  const resendBadgeText=rStatus==='safe'?t.resendSafeBadge:rStatus==='warning'?t.resendWarnBadge:t.resendCritBadge;
  resendHead.append(resendTitleWrap,badgeNode(rStatus,resendBadgeText));
  resendCard.append(resendHead);

  const monthLimit=isPro?(r.proMonthlyLimit||50000):(r.freeMonthlyLimit||3000);
  resendCard.append(
   el('p',isPro?t.resendTodayPro(r.todaySent):t.resendTodayFree(r.todaySent,r.freeDailyLimit||100),'paid-metric-main'),
   isPro?meterNode(r.monthSent,monthLimit,rStatus,t.resendTitle):meterNode(r.todaySent,r.freeDailyLimit||100,rStatus,t.resendTitle),
   el('p',t.resendMonth(r.monthSent,monthLimit),'paid-metric-calc'),
   el('p',t.resendBreakdown(r.breakdown?.today||{memberOtp:0,staffOtp:0,reviewNotices:0}),'minor')
  );
  if(r.todayFailed>0){
   resendCard.append(el('p',t.resendFailedNote(r.todayFailed),'paid-metric-warn'));
  }
  const rMsg=isPro
   ?(rStatus==='safe'?t.resendProSafeMsg:rStatus==='warning'?t.resendProWarnMsg:t.resendProCritMsg)
   :(rStatus==='safe'?t.resendSafeMsg:rStatus==='warning'?t.resendWarnMsg:t.resendCritMsg);
  resendCard.append(el('p',rMsg,'paid-advice paid-advice-'+rStatus));

  const proLabel=el('label',null,'paid-pro-toggle');
  const proCheck=document.createElement('input');
  proCheck.type='checkbox';proCheck.id='paid-resend-pro-toggle';proCheck.checked=isPro;
  proCheck.addEventListener('change',()=>{writeProFlag(proCheck.checked);render()});
  proLabel.append(proCheck,el('span',t.resendProToggle));
  resendCard.append(proLabel);

  const resendActions=el('div',null,'paid-card-actions');
  resendActions.append(
   extLink('https://resend.com/pricing',t.resendBtnPro,'btn btn-primary'),
   extLink('https://resend.com/emails',t.resendBtnLogs,'btn btn-soft')
  );
  resendCard.append(resendActions);

  grid.append(streamCard,resendCard);

  if(topAlert&&topAlertText){
   const alerts=[];
   if(s.status==='critical'||s.status==='warning'||s.status==='unavailable'){
    alerts.push('Cloudflare Stream ('+streamBadgeText+')');
   }
   if(rStatus==='critical'||rStatus==='warning'){
    alerts.push('Resend ('+resendBadgeText+')');
   }
   if(alerts.length){
    const sev=s.status==='critical'||rStatus==='critical'?'critical':s.status==='warning'||rStatus==='warning'?'warning':'unavailable';
    topAlert.dataset.severity=sev;
    topAlertText.textContent=t.topAlertPrefix+alerts.join(' · ');
    topAlert.hidden=false;
   }else{
    topAlert.hidden=true;
    topAlertText.textContent='';
   }
  }
 }

 async function refresh(){
  if(!activeApi||!checkCurrent())return;
  const ticket=++epoch;
  loading=true;fetchError=false;render();
  try{
   const data=await activeApi('organizer-paid-services');
   if(ticket!==epoch||!checkCurrent())return;
   if(data&&data.ok===true&&data.stream&&data.resend){state=data;fetchError=false}
   else{fetchError=true}
  }catch{
   if(ticket!==epoch||!checkCurrent())return;
   fetchError=true;
  }finally{
   if(ticket===epoch&&checkCurrent()){loading=false;render()}
  }
 }

 function stopTimer(){if(timer){clearInterval(timer);timer=null}}

 window.GHVPaidServices={
  mount({api,isCurrent}){
   const root=document.getElementById('organizer-paid-services');
   if(!root)return;
   stopTimer();
   activeApi=api;checkCurrent=isCurrent;state=null;fetchError=false;loading=false;
   root.hidden=false;
   const btn=document.getElementById('paid-services-refresh');
   if(btn)btn.onclick=()=>refresh();
   render();
   refresh();
   timer=setInterval(()=>{if(document.visibilityState==='visible'&&checkCurrent())refresh()},AUTO_REFRESH_MS);
  },
  clear(){
   stopTimer();epoch++;activeApi=null;checkCurrent=()=>false;state=null;fetchError=false;loading=false;
   const topAlert=document.getElementById('paid-services-top-alert');
   if(topAlert)topAlert.hidden=true;
   const root=document.getElementById('organizer-paid-services');
   if(root){
    root.hidden=true;
    const grid=document.getElementById('paid-services-grid');
    if(grid)grid.replaceChildren();
   }
  },
  relocalize(){
   if(checkCurrent())render();
  }
 };
})();
