// Direct Stream upload panel. Enabled only by authenticated TEST readiness.
import {transferStreamFile} from './stream-upload-TEST.js';
const COPY={
 en:{title:'Upload your singing video',hint:'MP4 or MOV · 60–90 seconds · up to 100 MB',pick:'Choose video',send:'Upload video',retry:'Resume upload',check:'Check video status',link:'Use a video link instead',direct:'Upload from my phone',idle:'Choose your original video file.',sending:'Uploading…',processing:'Upload transferred. Checking video duration and privacy.',ready:'Video verified and ready. Continue to review your registration.',error:'Upload not confirmed. Resume or check again; do not start a duplicate upload.',invalid:'Choose an MP4 or MOV file up to 100 MB.',pending:'Confirm the video before continuing.',fallback:'Existing video links are still accepted.'},
 zh:{title:'直接上傳演唱影片',hint:'MP4 或 MOV｜60–90 秒｜最多 100 MB',pick:'選擇手機影片',send:'開始上傳',retry:'繼續上傳',check:'查詢影片狀態',link:'改用影片連結',direct:'從手機直接上傳',idle:'請選擇原始演唱影片。',sending:'正在上傳影片…',processing:'檔案已傳送，正在確認影片長度與隱私。',ready:'影片已確認，可繼續檢查並送出報名。',error:'尚未確認成功。請續傳或再次查詢，勿重複建立上傳。',invalid:'請選擇不超過100 MB的MP4或MOV影片。',pending:'請先確認影片上傳成功。',fallback:'仍可使用原本的影片連結。'},
 ne:{title:'गायन भिडियो अपलोड गर्नुहोस्',hint:'MP4 वा MOV · ६०–९० सेकेन्ड · अधिकतम 100 MB',pick:'फोनबाट भिडियो छान्नुहोस्',send:'भिडियो अपलोड',retry:'अपलोड जारी राख्नुहोस्',check:'भिडियो स्थिति जाँच',link:'भिडियो लिंक प्रयोग गर्नुहोस्',direct:'फोनबाट अपलोड',idle:'आफ्नो मूल गायन भिडियो छान्नुहोस्।',sending:'भिडियो अपलोड हुँदैछ…',processing:'फाइल पठाइयो। भिडियोको अवधि र गोपनीयता जाँच हुँदैछ।',ready:'भिडियो प्रमाणित भयो। दर्ता समीक्षा गर्न अगाडि बढ्नुहोस्।',error:'अपलोड पुष्टि भएन। फेरि जाँच वा जारी गर्नुहोस्; दोहोर्‍याएर नपठाउनुहोस्।',invalid:'100 MB सम्मको MP4 वा MOV भिडियो छान्नुहोस्।',pending:'अगाडि बढ्नुअघि भिडियो पुष्टि गर्नुहोस्।',fallback:'पहिलेको भिडियो लिंक पनि प्रयोग गर्न सकिन्छ।'}
};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const endpoint='/api/e2e/stream-intake-test';
async function request(body){const r=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok||j.ok!==true)throw Error(j.error||'stream_failed');return j}
export function mountStreamMember(form,{api=request,transfer=transferStreamFile,locale=()=>window.GHVLocale?.lang||document.documentElement.lang||'en'}={}){
 const cards=[];let enabled=false,owner=null,working=false;
 const tr=()=>COPY[locale()==='ne'?'ne':String(locale()).startsWith('zh')?'zh':'en'];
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
  const fallback=el('small',null,'stream-member-hint');content.append(fileLabel,actions,meter,status,fallback);box.append(title,hint,toggle,content);label.before(box);
  const c={position,url,label,box,content,file,state:'idle',direct:false,intent:null,selected:null,controller:null,active:false,attempted:false};
  cards.push(c);
  function draw(){
   const t=tr();title.textContent=t.title;hint.textContent=t.hint;toggle.textContent=c.direct?t.link:t.direct;fileText.textContent=t.pick;send.textContent=c.intent?t.retry:t.send;check.textContent=t.check;fallback.textContent=t.fallback;status.textContent=t[c.state]||t.idle;status.dataset.state=c.state;
   content.hidden=!c.direct;label.hidden=c.direct;url.disabled=c.direct;url.required=!c.direct;
   // A separate file input validity guard prevents leaving the song step before verified.
   file.setCustomValidity(c.direct&&c.state!=='ready'?t.pending:'');
   file.disabled=!c.direct||c.active||!!c.intent||c.attempted; // intent is bound to the originally selected file
   send.disabled=working||c.state==='ready'||c.state==='processing'||(c.attempted&&!c.intent);check.disabled=working||!c.intent||c.state==='ready';toggle.disabled=working;
  }
  function repaint(){cards.forEach(v=>v.draw());refreshPending()}
  c.draw=draw;
  toggle.addEventListener('click',()=>{if(working)return;c.direct=!c.direct;draw();refreshPending()});
  file.addEventListener('change',()=>{if(c.intent||c.attempted)return;c.selected=file.files?.[0]||null;c.state='idle';progress.value=0;percent.textContent='0%';draw()});
  const updateProgress=(sent,total)=>{const p=Math.floor(sent/total*100);progress.value=p;percent.textContent=p+'%'};
  async function checkStatus(){const j=await api({action:'check',id:c.intent.id});if(j.state==='ready'&&j.id===c.intent.id)c.state='ready';else c.state='processing'}
  send.addEventListener('click',async()=>{
   if(working||!c.direct||c.state==='ready')return;
   const f=c.selected;if(!f||!['video/mp4','video/quicktime'].includes(f.type)||f.size<1||f.size>100000000){c.state='invalid';draw();return}
   working=true;c.active=true;c.controller=new AbortController();c.state='sending';repaint();
   try{
    if(!c.intent){c.attempted=true;const result=await api({action:'start',round_code:form.elements.round_code.value,position,bytes:f.size,mime:f.type});if(typeof result.id!=='string'||typeof result.uploadURL!=='string')throw Error('invalid_intent');c.intent={id:result.id,uploadURL:result.uploadURL};}
    await transfer({file:f,uploadURL:c.intent.uploadURL,signal:c.controller.signal,onProgress:updateProgress});
    c.state='processing';repaint();await checkStatus();
   }catch{c.state='error'}finally{working=false;c.active=false;c.controller=null;repaint()}
  });
  check.addEventListener('click',async()=>{if(working||!c.intent)return;working=true;c.active=true;repaint();try{await checkStatus()}catch{c.state='error'}finally{working=false;c.active=false;repaint()}});
  c.reset=()=>{c.controller?.abort();c.direct=false;c.intent=null;c.selected=null;c.attempted=false;c.state='idle';file.value='';progress.value=0;percent.textContent='0%';draw()};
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
  configure(value,accountId){if(owner!==accountId){cards.forEach(c=>c.reset());owner=accountId;if(value===true&&cards[0])cards[0].direct=true}enabled=value===true;refresh()},
  receipts(){return cards.filter(c=>c.direct&&!c.box.hidden&&(c.position===1||!c.url.closest('fieldset')?.hidden)).map(c=>{if(c.state!=='ready'||!c.intent)throw Error('stream_video_not_ready');return {position:c.position,intent_id:c.intent.id}})},
  clear(){enabled=false;owner=null;cards.forEach(c=>c.reset());refresh()}
 };
}
