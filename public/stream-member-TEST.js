// Direct Stream upload panel. Enabled only by authenticated TEST readiness.
import {transferStreamFile} from './stream-upload-TEST.js';
const COPY={
 en:{title:'Upload your singing video',hint:'MP4 or MOV · 60–90 seconds · up to 100 MB',pick:'Choose video',send:'Upload video',retry:'Resume upload',check:'Check video status',link:'Use a video link instead',direct:'Upload from my phone',idle:'Choose your original video file.',sending:'Uploading…',processing:'Upload transferred. Checking video duration and privacy.',ready:'Video verified and ready. Continue to review your registration.',error:'Upload not confirmed. Resume or check again; do not start a duplicate upload.',invalid:'Choose an MP4 or MOV file up to 100 MB.',pending:'Confirm the video before continuing.',fallback:'Existing video links are still accepted.'},
 zh:{title:'直接上傳演唱影片',hint:'MP4 或 MOV｜60–90 秒｜最多 100 MB',pick:'選擇手機影片',send:'開始上傳',retry:'繼續上傳',check:'查詢影片狀態',link:'改用影片連結',direct:'從手機直接上傳',idle:'請選擇原始演唱影片。',sending:'正在上傳影片…',processing:'檔案已傳送，正在確認影片長度與隱私。',ready:'影片已確認，可繼續檢查並送出報名。',error:'尚未確認成功。請續傳或再次查詢，勿重複建立上傳。',invalid:'請選擇不超過100 MB的MP4或MOV影片。',pending:'請先確認影片上傳成功。',fallback:'仍可使用原本的影片連結。'},
 ne:{title:'गायन भिडियो अपलोड गर्नुहोस्',hint:'MP4 वा MOV · ६०–९० सेकेन्ड · अधिकतम 100 MB',pick:'फोनबाट भिडियो छान्नुहोस्',send:'भिडियो अपलोड',retry:'अपलोड जारी राख्नुहोस्',check:'भिडियो स्थिति जाँच',link:'भिडियो लिंक प्रयोग गर्नुहोस्',direct:'फोनबाट अपलोड',idle:'आफ्नो मूल गायन भिडियो छान्नुहोस्।',sending:'भिडियो अपलोड हुँदैछ…',processing:'फाइल पठाइयो। भिडियोको अवधि र गोपनीयता जाँच हुँदैछ।',ready:'भिडियो प्रमाणित भयो। दर्ता समीक्षा गर्न अगाडि बढ्नुहोस्।',error:'अपलोड पुष्टि भएन। फेरि जाँच वा जारी गर्नुहोस्; दोहोर्‍याएर नपठाउनुहोस्।',invalid:'100 MB सम्मको MP4 वा MOV भिडियो छान्नुहोस्।',pending:'अगाडि बढ्नुअघि भिडियो पुष्टि गर्नुहोस्।',fallback:'पहिलेको भिडियो लिंक पनि प्रयोग गर्न सकिन्छ।'}
};
const V2_COPY={en:{hint:'Choose your original recording · common video formats · up to 1 GB / 5 min · final 60–90 seconds',invalid:'Choose a supported video up to 1 GB. Ask the organizer for help with larger files.',trim:'Your video is longer than 90 seconds. Choose the start of a continuous 90-second excerpt and confirm.',trimLabel:'Start time in seconds',trimButton:'Confirm 90-second excerpt',processing:'Video received. The system is converting and checking it.',fallback:'No manual compression or conversion needed. Video links remain an alternative.'},zh:{hint:'直接選擇原始影片｜常見格式｜原檔最多1 GB、5分鐘｜作品60–90秒',invalid:'請選擇1 GB以內的常見影片格式。更大的影片請聯絡主辦方協助。',trim:'影片超過90秒。請選擇連續90秒演唱的起點並確認。',trimLabel:'從第幾秒開始',trimButton:'確認保留90秒',processing:'已收到影片，系統正在轉碼及檢查。',fallback:'不需自行壓縮或轉檔，也可使用影片連結。'},ne:{hint:'मूल भिडियो छान्नुहोस् · 1 GB / ५ मिनेटसम्म · अन्तिम ६०–९० सेकेन्ड',invalid:'1 GB सम्मको समर्थित भिडियो छान्नुहोस्। ठूलो फाइलका लागि आयोजकसँग सहयोग माग्नुहोस्।',trim:'भिडियो ९० सेकेन्डभन्दा लामो छ। लगातार ९० सेकेन्डको सुरु समय छानेर पुष्टि गर्नुहोस्।',trimLabel:'सुरु हुने सेकेन्ड',trimButton:'९० सेकेन्ड पुष्टि गर्नुहोस्',processing:'भिडियो प्राप्त भयो। रूपान्तरण र जाँच भइरहेको छ।',fallback:'आफैँ फाइल सानो बनाउन वा ढाँचा बदल्नुपर्दैन। भिडियो लिङ्क पनि प्रयोग गर्न सकिन्छ।'}};
// Explicit pre-provisioning rejections only; ambiguous requests stay locked.
const safeStartErrors=new Set(['not_available','source_size','unsupported_source','usage_unavailable','capacity_limit','reservation_unavailable','stream_test_unavailable','stream_test_invite_required','stream_refresh_required']);
const supportErrors=new Set([...safeStartErrors,'provider_reconciliation_required','too_short','source_duration_limit','video_invalid','not_found','clip_range','clip_state']);
const FAIL={en:{startBlocked:'Upload did not start. Check the support code below; you may retry after the problem is resolved.',unknownStart:'Creation of the upload could not be confirmed. Contact the organizer before trying another upload.',code:'Support code',reservation_unavailable:'An unfinished upload, existing work or capacity limit may be blocking this request.',usage_unavailable:'Video service capacity could not be verified.',not_available:'This entry is not eligible for a new upload.'},zh:{startBlocked:'影片尚未開始上傳。請確認下方原因，排除問題後可重試。',unknownStart:'系統尚未確認是否建立上傳。請聯絡主辦方協助，不要重複上傳。',code:'問題代碼',reservation_unavailable:'可能有尚未完成的上傳、已存在的作品或容量限制。',usage_unavailable:'目前無法確認影片服務容量。',not_available:'此報名目前不符合新增影片條件。'},ne:{startBlocked:'अपलोड सुरु भएन। समस्या समाधान भएपछि फेरि प्रयास गर्नुहोस्।',unknownStart:'अपलोड सिर्जना भएको पुष्टि भएन। आयोजकसँग सहयोग माग्नुहोस्।',code:'समस्या कोड',reservation_unavailable:'अधुरो अपलोड, पहिलेको गीत वा क्षमता सीमा हुन सक्छ।',usage_unavailable:'भिडियो सेवा क्षमता जाँच हुन सकेन।',not_available:'यस दर्ताका लागि नयाँ अपलोड उपलब्ध छैन।'}};
const supported=new Set('mp4 m4v mov qt mkv avi flv ts mts m2ts mpg mpeg vob mxf lxf gxf 3gp webm'.split(' '));
const ext=f=>f?.name?.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const endpoint='/api/e2e/stream-intake-test';
async function request(body){const r=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok||j.ok!==true)throw Error(j.error||'stream_failed');return j}
export function mountStreamMember(form,{api=request,transfer=transferStreamFile,locale=()=>window.GHVLocale?.lang||document.documentElement.lang||'en'}={}){
 const cards=[];let enabled=false,owner=null,working=false,version=1;
 const tr=()=>{const lang=locale()==='ne'?'ne':String(locale()).startsWith('zh')?'zh':'en';return {...COPY[lang],...(version===2?V2_COPY[lang]:{}),...FAIL[lang]}};
 for(let position=1;position<=5;position++){
  const url=form.querySelector('[name="'+(position===1?'demo_url':'demo_'+position+'_url')+'"]');if(!url)continue;
  const label=url.closest('label');if(!label)continue;
  const box=el('section',null,'stream-member-card');box.hidden=true;box.dataset.streamPosition=position;
  const title=el('h3'),hint=el('p',null,'stream-member-hint'),toggle=el('button',null,'btn btn-soft stream-mode-toggle');toggle.type='button';
  const content=el('div',null,'stream-member-content');content.hidden=true;
  const fileLabel=el('label',null,'stream-file-label'),fileText=el('span'),file=el('input');file.type='file';file.accept='video/mp4,video/quicktime,.mp4,.mov';fileLabel.append(fileText,file);
  const actions=el('div',null,'stream-member-actions'),send=el('button',null,'btn btn-primary'),check=el('button',null,'btn btn-soft');send.type=check.type='button';actions.append(send,check);
  const progress=el('progress');progress.max=100;progress.value=0;progress.setAttribute('aria-label','Upload progress');const percent=el('span','0%','stream-percent');
  const meter=el('div',null,'stream-meter');meter.append(progress,percent);
  const status=el('p',null,'stream-member-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const trimBox=el('div'),trimLabel=el('label'),trimText=el('span'),trimStart=el('input'),trimButton=el('button',null,'btn btn-primary');trimStart.type='number';trimStart.min=0;trimStart.step=1;trimStart.value=0;trimButton.type='button';trimLabel.append(trimText,trimStart);trimBox.append(trimLabel,trimButton);trimBox.hidden=true;
  const fallback=el('small',null,'stream-member-hint');content.append(fileLabel,actions,meter,status,trimBox,fallback);box.append(title,hint,toggle,content);label.before(box);
  const c={position,url,label,box,content,file,state:'idle',direct:false,intent:null,selected:null,controller:null,active:false,attempted:false,duration:0,timer:null,failure:null};
  cards.push(c);
  function draw(){
   const t=tr();file.accept=version===2?'video/*,'+[...supported].map(x=>'.'+x).join(','):'video/mp4,video/quicktime,.mp4,.mov';trimBox.hidden=c.state!=='trim';trimText.textContent=t.trimLabel||'';trimButton.textContent=t.trimButton||'';trimStart.max=Math.max(0,Math.floor(c.duration)-90);trimButton.disabled=working;title.textContent=t.title;hint.textContent=t.hint;toggle.textContent=c.direct?t.link:t.direct;fileText.textContent=t.pick;send.textContent=c.intent?t.retry:t.send;check.textContent=t.check;fallback.textContent=t.fallback;status.textContent=(t[c.state]||t.idle)+(c.failure?' '+(t[c.failure]||'')+' ('+t.code+': '+c.failure+')':'');status.dataset.state=c.state;
   content.hidden=!c.direct;label.hidden=c.direct;url.disabled=c.direct;url.required=!c.direct;
   // A separate file input validity guard prevents leaving the song step before verified.
   file.setCustomValidity(c.direct&&c.state!=='ready'?t.pending:'');
   file.disabled=!c.direct||c.active||!!c.intent||c.attempted; // intent is bound to the originally selected file
   send.disabled=working||c.state==='ready'||c.state==='processing'||c.state==='trim'||(c.attempted&&!c.intent);check.disabled=working||!c.intent||c.state==='ready'||c.state==='trim';toggle.disabled=working;
  }
  function repaint(){cards.forEach(v=>v.draw());refreshPending()}
  c.draw=draw;
  toggle.addEventListener('click',()=>{if(working)return;c.direct=!c.direct;draw();refreshPending()});
  file.addEventListener('change',()=>{if(c.intent||c.attempted)return;c.selected=file.files?.[0]||null;c.failure=null;c.state='idle';progress.value=0;percent.textContent='0%';draw()});
  const updateProgress=(sent,total)=>{const p=Math.floor(sent/total*100);progress.value=p;percent.textContent=p+'%'};
  async function checkStatus(){const j=await api({action:'check',id:c.intent.id,...(version===2?{version:2}:{})});if(j.state==='ready'&&j.id===c.intent.id)c.state='ready';else if(version===2&&j.state==='trim'&&j.id===c.intent.id&&Number.isFinite(j.durationSeconds)&&j.durationSeconds>90){c.duration=j.durationSeconds;c.state='trim'}else c.state='processing'}
  function poll(){clearTimeout(c.timer);if(version!==2||c.state!=='processing'||!c.intent)return;c.timer=setTimeout(async()=>{if(working){poll();return}working=true;repaint();try{await checkStatus()}catch{c.state='error'}finally{working=false;repaint();poll()}},8000)}
  trimButton.addEventListener('click',async()=>{const start=Number(trimStart.value);if(working||version!==2||c.state!=='trim'||!Number.isInteger(start)||start<0||start+90>c.duration)return;working=true;repaint();try{const j=await api({action:'trim',version:2,id:c.intent.id,start,end:start+90,confirmed:true});if(j.state!=='processing')throw Error('clip_failed');c.state='processing'}catch{c.state='error'}finally{working=false;repaint();poll()}});
  send.addEventListener('click',async()=>{
   if(working||!c.direct||c.state==='ready')return;
   const f=c.selected;if(!f||f.size<1||(version===2?(!supported.has(ext(f))||f.size>1000000000):(!['video/mp4','video/quicktime'].includes(f.type)||f.size>100000000))){c.state='invalid';draw();return}
   working=true;c.active=true;c.controller=new AbortController();c.failure=null;c.state='sending';repaint();
   try{
    if(!c.intent){c.attempted=true;const result=await api({action:'start',round_code:form.elements.round_code.value,position,bytes:f.size,mime:f.type,...(version===2?{version:2,extension:ext(f),request_key:crypto.randomUUID()}:{})});if(typeof result.id!=='string'||typeof result.uploadURL!=='string')throw Error('invalid_intent');c.intent={id:result.id,uploadURL:result.uploadURL};}
    await transfer({file:f,uploadURL:c.intent.uploadURL,signal:c.controller.signal,onProgress:updateProgress,originalV2:version===2});
    c.state='processing';repaint();await checkStatus();
   }catch(e){const code=String(e?.message||'');c.failure=supportErrors.has(code)?code:null;if(!c.intent){if(safeStartErrors.has(code)){c.attempted=false;c.state='startBlocked'}else c.state='unknownStart'}else c.state='error'}finally{working=false;c.active=false;c.controller=null;repaint();poll()}
  });
  check.addEventListener('click',async()=>{if(working||!c.intent)return;working=true;c.active=true;repaint();try{await checkStatus()}catch{c.state='error'}finally{working=false;c.active=false;repaint();poll()}});
  c.reset=()=>{clearTimeout(c.timer);c.controller?.abort();c.direct=false;c.intent=null;c.selected=null;c.attempted=false;c.failure=null;c.state='idle';file.value='';progress.value=0;percent.textContent='0%';draw()};
  draw();url.required=position===1; // preserve existing hidden extra slots until enabled
 }
 function refreshPending(){form.dataset.streamPending=String(cards.some(c=>c.direct&&!c.box.hidden&&(c.position===1||!c.url.closest('fieldset')?.hidden)&&c.state!=='ready'))}
 function refresh(){
  document.body.dataset.streamMemberReady=String(enabled&&form.elements.round_code.value==='2027-01');
  for(const c of cards){
   const show=enabled&&form.elements.round_code.value==='2027-01';
   c.box.hidden=!show;
   if(!show){if(c.direct)c.reset();c.file.disabled=true;c.file.setCustomValidity('');c.label.hidden=false;c.url.disabled=false; if(c.position>1&&c.url.closest('fieldset')?.hidden)c.url.required=false;}
   else c.draw();
  }
  refreshPending();
 }
 form.addEventListener('change',event=>{if(event.target.name==='round_code')refresh()});
 form.addEventListener('reset',()=>{cards.forEach(c=>c.reset());refresh()});
 form.addEventListener('click',event=>{const b=event.target.closest('[data-demo-remove]');if(b){const p=Number(b.dataset.demoRemove);for(const c of cards.filter(v=>v.position>=p))c.reset();refresh()}});
 window.addEventListener('ghv:languagechange',refresh);
 return {
  configure(value,accountId,requestedVersion=1){if(owner!==accountId||version!==requestedVersion){cards.forEach(c=>c.reset());owner=accountId;version=requestedVersion===2?2:1;if(value===true&&cards[0])cards[0].direct=true}enabled=value===true;refresh()},
  receipts(){return cards.filter(c=>c.direct&&!c.box.hidden&&(c.position===1||!c.url.closest('fieldset')?.hidden)).map(c=>{if(c.state!=='ready'||!c.intent)throw Error('stream_video_not_ready');return {position:c.position,intent_id:c.intent.id,...(version===2?{version:2}:{})}})},
  clear(){enabled=false;owner=null;cards.forEach(c=>c.reset());refresh()}
 };
}
