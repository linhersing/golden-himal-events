(()=>{'use strict';
 if(document.getElementById('site-traffic'))return;
 const copy={
  zh:{total:'累計造訪',online:'目前在線',title:'網站造訪統計',today:'今日造訪（尼泊爾時間）',since:'統計起算',day:'日期',visits:'造訪',none:'尚無造訪紀錄。',failed:'目前無法取得統計，請稍後再試。',help:'匿名瀏覽計數；30分鐘未活動後重計一次。在線為最近5分鐘的估計，最多延遲30秒，包含官網測試使用。啟用前沒有完整紀錄的流量未補入。'},
  en:{total:'Visits',online:'Online',title:'Website visits',today:'Today (Nepal time)',since:'Counting since',day:'Date',visits:'Visits',none:'No visits recorded yet.',failed:'Statistics are unavailable. Try again later.',help:'Anonymous browsing sessions; a new visit starts after 30 minutes of inactivity. Online estimates activity in the last 5 minutes, with up to 30 seconds of delay, including site testing. Earlier unrecorded visits are not added.'},
  ne:{total:'कुल भ्रमण',online:'अहिले अनलाइन',title:'वेबसाइट भ्रमण',today:'आज (नेपाल समय)',since:'गणना सुरु',day:'मिति',visits:'भ्रमण',none:'अझै भ्रमण रेकर्ड छैन।',failed:'अहिले तथ्याङ्क उपलब्ध छैन। पछि प्रयास गर्नुहोस्।',help:'नामरहित ब्राउजिङ सत्र; ३० मिनेट निष्क्रिय भएपछि नयाँ भ्रमण गनिन्छ। अनलाइन संख्या पछिल्ला ५ मिनेटको अनुमान हो र परीक्षण पनि समावेश हुन्छ। पहिले रेकर्ड नभएका भ्रमण थपिएका छैनन्।'}
 };
 const lang=()=>document.documentElement.lang.startsWith('ne')?'ne':document.documentElement.lang.startsWith('en')?'en':'zh';
 const words=()=>copy[lang()];
 const number=n=>new Intl.NumberFormat(lang()==='zh'?'zh-TW':lang()==='ne'?'ne-NP':'en').format(n);
 const date=n=>new Intl.DateTimeFormat(lang()==='zh'?'zh-TW':lang()==='ne'?'ne-NP':'en',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Kathmandu'}).format(new Date(n));
 const node=(tag,text)=>{const element=document.createElement(tag);if(text!==undefined)element.textContent=text;return element};
 const css=node('link');css.rel='stylesheet';css.href=new URL('site-traffic.css',document.currentScript?.src||location.href).href;document.head.append(css);
 const footer=node('div');footer.id='site-traffic';footer.className='site-traffic';footer.hidden=true;footer.setAttribute('aria-live','off');document.body.append(footer);
 let lastStats=null,inFlight=false,timer=null,memorySession=null,privateStats=null,privateGeneration=0;
 const trafficSlot=document.getElementById('monitor-traffic-slot');
 const dashboard=trafficSlot?document.getElementById('monitor-dashboard'):document.getElementById('organizer-dashboard');
 const details=dashboard?node('details'):null,summary=details?node('summary'):null,privateBody=details?node('div'):null;
 if(details){details.id='organizer-site-traffic';details.className='site-traffic-admin';details.hidden=true;details.append(summary,privateBody);(trafficSlot||dashboard).append(details)}
 const valid=data=>data?.ok===true&&['total','online','since'].every(key=>Number.isSafeInteger(data[key])&&data[key]>=0);
 function paint(){
  const t=words();footer.setAttribute('aria-label',t.title);footer.title=t.help;
  if(lastStats){footer.textContent=t.total+' '+number(lastStats.total)+' · '+t.online+' ≈ '+number(lastStats.online);footer.hidden=false}
  if(!details)return;summary.textContent=t.title;
  if(!privateStats)return;
  privateBody.replaceChildren(node('p',t.total+' '+number(privateStats.total)+' · '+t.today+' '+number(privateStats.today)+' · '+t.online+' ≈ '+number(privateStats.online)),node('p',t.since+': '+date(privateStats.since*1000)),node('p',t.help));
  if(!privateStats.days.length){privateBody.append(node('p',t.none));return}
  const table=node('table'),head=node('tr');head.append(node('th',t.day),node('th',t.visits));table.append(head);
  for(const row of privateStats.days){const line=node('tr');line.append(node('td',date(Date.parse(row.day+'T00:00:00Z'))),node('td',number(row.visits)));table.append(line)}
  privateBody.append(table);
 }
 async function get(path,body){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
  try{
   const response=await fetch(path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',signal:controller.signal,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
   if(!response.ok)throw Error('statistics_unavailable');const data=await response.json();if(!valid(data))throw Error('statistics_unavailable');return data;
  }finally{clearTimeout(timeout)}
 }
 function session(){
  const now=Date.now(),key='ghv_site_visit_v1';let saved;
  try{saved=JSON.parse(localStorage.getItem(key)||'null')||memorySession}catch{saved=memorySession}
  // A failed write can leave an expired record readable forever. Prefer the
  // newer in-memory heartbeat rather than recreating an ID on every tick.
  if(memorySession&&(!saved||!Number.isFinite(saved.seen)||memorySession.seen>saved.seen))saved=memorySession;
  if(!saved||! /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(saved.id)||!Number.isFinite(saved.seen)||now-saved.seen>=1800000||now<saved.seen)saved={id:crypto.randomUUID()};
  saved.seen=now;memorySession=saved;try{localStorage.setItem(key,JSON.stringify(saved))}catch{}
  return saved.id;
 }
 async function privateRefresh(){
  if(!details?.open||dashboard.hidden||details.hidden)return;const generation=privateGeneration;
  try{
   const data=await get('/api/e2e/organizer-traffic');
   if(generation!==privateGeneration||dashboard.hidden||!details.open)return;
   if(!Number.isSafeInteger(data.today)||data.today<0||!Array.isArray(data.days))throw Error('statistics_unavailable');
   privateStats=data;paint();
  }catch{if(generation===privateGeneration&&!dashboard.hidden)privateBody.replaceChildren(node('p',words().failed))}
 }
 async function tick(){
  if(document.visibilityState!=='visible'||inFlight)return;inFlight=true;
  try{lastStats=await get('/api/staging/site-traffic',{session_id:session()});paint()}catch{footer.hidden=true;lastStats=null}
  finally{inFlight=false}
  await privateRefresh();
 }
 function watchRole(){
  privateGeneration++;privateStats=null;if(!details)return;
  details.hidden=dashboard.hidden;
  if(details.hidden){details.open=false;privateBody.replaceChildren()}
  else if(trafficSlot){if(!details.open)details.open=true;else privateRefresh()}
 }
 if(details){details.addEventListener('toggle',()=>{if(details.open)privateRefresh()});new MutationObserver(watchRole).observe(dashboard,{attributes:true,attributeFilter:['hidden']});watchRole()}
 new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('ghv:languagechange',paint);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
 const start=()=>{if(timer!==null)return;timer=setInterval(tick,120000);tick()};
 window.addEventListener('pagehide',()=>{clearInterval(timer);timer=null});window.addEventListener('pageshow',start);
 paint();start();
})();
