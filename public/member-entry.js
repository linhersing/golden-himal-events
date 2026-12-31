const form=document.querySelector('form[data-entry-wizard]');
const panels=[...form.querySelectorAll('[data-entry-stage]')];
const nav=form.querySelector('.entry-steps');
const tabs=[...nav.querySelectorAll('[data-entry-go]')];
let current=0;
function keepBrandTopOnLanding(){
 if(location.hash!=='#register'&&location.hash!=='#login')return;
 const memberPanel=document.getElementById('member-panel');
 if(memberPanel&&!memberPanel.hidden)return;
 window.scrollTo(0,0);
}
keepBrandTopOnLanding();
requestAnimationFrame(keepBrandTopOnLanding);
window.addEventListener('pageshow',keepBrandTopOnLanding);

const works=[...form.querySelectorAll('.demo-work-card')];
const workLang=()=>document.documentElement.lang.startsWith('zh')?'zh':document.documentElement.lang.startsWith('ne')?'ne':'en';
const workCopy={
 en:{ready:'Video uploaded',confirmed:'Link confirmed',pending:'Not yet confirmed',empty:'Not yet completed',processing:'Video pending'},
 zh:{ready:'影片已上傳',confirmed:'連結已確認',pending:'連結待確認',empty:'尚未完成',processing:'影片處理中／待完成'},
 ne:{ready:'भिडियो अपलोड भयो',confirmed:'लिङ्क पुष्टि भयो',pending:'लिङ्क पुष्टि बाँकी',empty:'पूरा भएको छैन',processing:'भिडियो तयार हुँदैछ'}
};
function openWork(work){
 if(!work)return;
 for(const item of works)if(item!==work&&item.open)item.open=false;
 if(!work.open)work.open=true;
}
function summarizeWorks(){
 const t=workCopy[workLang()];
 for(const work of works){
  const position=Number(work.dataset.workPosition);
  const title=work.querySelector('[name="'+(position===1?'song_title':'demo_'+position+'_title')+'"]')?.value.trim();
  const url=work.querySelector('[name="'+(position===1?'demo_url':'demo_'+position+'_url')+'"]');
  const direct=work.querySelector('.stream-member-card:not([hidden]) .stream-member-content:not([hidden])');
  const stream=direct?.querySelector('.stream-member-status')?.dataset.state;
  const confirmed=work.querySelector('.video-platform-status[data-confirmed=true]');
  const isDone=stream==='ready'||Boolean(confirmed);
  const nextWorkState=isDone?'done':(direct&&stream&&stream!=='idle'?'busy':'todo');
  if(work.dataset.workState!==nextWorkState)work.dataset.workState=nextWorkState;
  const label=stream==='ready'?t.ready:direct?t.processing:confirmed?t.confirmed:url?.value.trim()?t.pending:t.empty;
  const status=work.querySelector('.demo-work-summary-status');
  const value=[title,(isDone?'✅ ':'')+label].filter(Boolean).join(' · ');
  if(status&&status.textContent!==value)status.textContent=value;
 }
}
for(const work of works){
 const summary=work.querySelector('summary');
 const localized=summary?.getAttribute('data-l');
 if(localized){const title=document.createElement('span');title.dataset.l=localized;title.textContent=summary.textContent;summary.removeAttribute('data-l');summary.replaceChildren(title)}
 const status=document.createElement('span');status.className='demo-work-summary-status';summary?.append(status);
 summary?.addEventListener('click',event=>{
  if(work.open)return;
  event.preventDefault();openWork(work);
 });
}
if(works.length){
 form.addEventListener('input',summarizeWorks);
 form.addEventListener('change',summarizeWorks);
 form.addEventListener('click',event=>{
  if(event.target.closest('#demo-add')){
   const visible=works.filter(work=>!work.closest('fieldset[hidden]'));
   const target=visible.at(-1);
   openWork(target);target?.querySelector('summary')?.focus({preventScroll:true});target?.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  if(event.target.closest('[data-demo-remove]')){
   const visible=works.filter(work=>!work.closest('fieldset[hidden]'));
   const target=visible.at(-1);
   openWork(target);target?.querySelector('summary')?.focus({preventScroll:true});target?.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  queueMicrotask(summarizeWorks);
 });
 form.addEventListener('ghv:video-recovered',event=>{
  const restored=works.filter(work=>event.detail.positions.includes(Number(work.dataset.workPosition))&&!work.closest('[hidden]'));
  if(current!==1||!restored.length)return;
  const target=restored.find(work=>work.open)||restored[0];
  const changed=!target.open;
  openWork(target);
  if(changed){target.querySelector('summary')?.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})}
  summarizeWorks();
 });
 form.addEventListener('reset',()=>queueMicrotask(()=>{openWork(works[0]);summarizeWorks()}));
 new MutationObserver(summarizeWorks).observe(form,{subtree:true,childList:true,attributes:true,attributeFilter:['data-state','data-confirmed','hidden','disabled']});
 window.addEventListener('ghv:languagechange',summarizeWorks);
 summarizeWorks();
}


// Mobile separates the two halves of the existing basics stage without
// changing field names, server flags, draft stage IDs or submit handlers.
const compact=matchMedia('(max-width:650px), (pointer:coarse) and (orientation:landscape) and (max-height:500px) and (max-width:1000px)');
const regionOptions=document.getElementById('frontline-test-fields');
const splitRegion=()=>false;
const regionTab=document.createElement('button');
regionTab.type='button';
regionTab.className='entry-region-tab';
regionTab.setAttribute('aria-controls',panels[0].id);
tabs[0].after(regionTab);
const regionBack=document.createElement('button');
regionBack.type='button';
regionBack.className='btn btn-soft entry-region-tab';
panels[0].querySelector('.entry-stage-actions').prepend(regionBack);
const counter=document.createElement('span');
const signIn=document.getElementById('signin-panel');
const loginProgress=counter.cloneNode();
loginProgress.className='entry-counter';
signIn.prepend(loginProgress);
const loginBar=make('progress','');
loginBar.max=5;
loginBar.value=1;
loginProgress.append('1 / 5',loginBar);
const returnButton=make('button','');
returnButton.type='button';
returnButton.className='btn btn-primary entry-return';
returnButton.hidden=true;
returnButton.onclick=()=>showEntryStage(2,true);
let editing=false;
counter.className='entry-counter full';
nav.before(counter);
const review=document.createElement('div');
review.className='mobile-review full';
panels[2].querySelector('.entry-stage-title').after(review);
const mobileLabels={
 zh:['賽區與地址','修改','上一步','返回預覽','尚未填寫'],
 en:['Region & address','Edit','Back','Review','Not filled in'],
 ne:['क्षेत्र र ठेगाना','सम्पादन','पछाडि','समीक्षा','भरिएको छैन']
};
const regionFields=panels[0].querySelector('[name=round_code]').closest('label');
let inRegion=false;
for(const child of panels[0].children){
 if(child===regionFields)inRegion=true;
 if(child.matches('label,fieldset'))child.setAttribute(inRegion?'data-region-field':'data-profile-field','');
}

function make(tag,text){
 const node=document.createElement(tag);
 node.textContent=text;
 return node;
}
function buildReview(){
 const words=mobileLabels[workLang()];
 function group(title,index,part,work){
  const box=document.createElement('section');
  const heading=make('h4',title);
  const edit=make('button',words[1]);
  edit.type='button';
  edit.setAttribute('aria-label',words[1]+' · '+title);
  edit.onclick=()=>{
   showEntryStage(index,true,part,true);
   if(work){openWork(work);work.querySelector('summary').focus()}
  };
  heading.append(edit);
  const list=document.createElement('dl');
  box.append(heading,list);
  review.append(box);
  return list;
 }
 const basics=group(tabs[0].textContent,0,'profile');
 const address=group(words[0],0,'region');
 const slots=new Map();
 summarizeWorks();
 for(const panel of panels.slice(0,2)){
  for(const field of panel.querySelectorAll('input[name],select[name],textarea[name]')){
   if(field.matches(':disabled,[type=hidden],[type=file],[type=checkbox],[type=radio],[type=password]'))continue;
   const label=field.closest('label')?.querySelector('span');
   if(!label)continue;
   let parent=field;
   while(parent!==panel&&!parent.hidden)parent=parent.parentElement;
   if(parent!==panel)continue;
   let value=field.value.trim();
   if(!value&&!field.required)continue;
   if(value&&field.tagName==='SELECT'){
    value=value==='Other'&&field._customLanguageInput?field._customLanguageInput.value:field.selectedOptions[0].textContent;
   }else if(value&&field.name==='birth_date'&&field._normalizeBirth&&field._calcNepalAge){
    const parsed=field._normalizeBirth(value);
    if(parsed?.iso){
     const ageNum=field._calcNepalAge(parsed.iso);
     const ageText={zh:`（實歲 ${ageNum} 歲）`,en:` (Age ${ageNum})`,ne:` (${ageNum} वर्ष)`}[workLang()];
     value=parsed.iso+ageText;
    }
   }
   const work=field.closest('.demo-work-card');
   let list=field.closest('[data-region-field]')?address:basics;
   if(work){
    if(!slots.has(work)){
     const slot=group('Demo '+work.dataset.workPosition,1,'',work);
     slot.before(make('p',work.querySelector('.demo-work-summary-status')?.textContent||''));
     const streamCard=work.querySelector('.stream-member-card:not([hidden])');
     const streamFrame=streamCard?.querySelector('.stream-review iframe');
     const previewUrl=streamCard?.dataset.previewUrl||(streamFrame&&!streamFrame.hidden?streamFrame.src:'');
     if(previewUrl){
      const miniWrap=document.createElement('div');
      miniWrap.className='review-video-mini';
      const miniFrame=document.createElement('iframe');
      miniFrame.src=previewUrl;
      miniFrame.title='Demo '+work.dataset.workPosition+' · '+({zh:'影片預覽',en:'Video preview',ne:'भिडियो पूर्वावलोकन'}[workLang()]);
      miniFrame.allow='encrypted-media; picture-in-picture; fullscreen';
      miniFrame.allowFullscreen=true;
      miniFrame.referrerPolicy='origin';
      miniFrame.loading='lazy';
      miniWrap.append(miniFrame);
      slot.after(miniWrap);
     }
     slots.set(work,slot);
    }
    list=slots.get(work);
   }
   list.append(make('dt',label.textContent.replace(/\s*\*$/,'')),make('dd',value||words[4]));
   if(work&&field.type==='url'&&value)attachPreview(list.lastElementChild,value,work);

  }
 }
}
// Use the same provider allowlist as the entry field. Never embed arbitrary user URLs.
async function attachPreview(container,url,work){
 const {videoPreview}=await import('./video-platforms.js?v=20261231c');
 const spec=videoPreview(url);
 if(!spec||!container.isConnected)return;
 const play=make('button', {zh:'播放預覽',en:'Preview video',ne:'भिडियो हेर्नुहोस्'}[workLang()]);
 play.type='button';
 play.onclick=()=>{
  const frame=document.createElement('iframe');
  frame.className='video-link-frame';
  frame.title=play.textContent+' · Demo '+work.dataset.workPosition;
  frame.dataset.shape=spec.shape;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.allow='encrypted-media; fullscreen; picture-in-picture';
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
  frame.src=spec.src;
  play.replaceWith(frame);
 };
 container.append(document.createElement('br'),play);
}

function syncMobile(){
 const words=mobileLabels[workLang()];
 form.toggleAttribute('data-split-region',splitRegion());
 const region=splitRegion()&&current===0&&form.dataset.part==='region';
 regionTab.textContent=words[0];
 returnButton.hidden=!editing;
 returnButton.textContent=words[3];
 if(editing)panels[current].querySelector('.entry-stage-actions').append(returnButton);
 for(const next of form.querySelectorAll('[data-entry-next]'))next.hidden=editing&&panels[current].contains(next);
 regionBack.textContent=words[2];
 regionBack.hidden=!region;
 regionTab.hidden=!splitRegion();
 if(region)regionTab.setAttribute('aria-current','step');
 else regionTab.removeAttribute('aria-current');
 if(current===0){
  if(region)tabs[0].removeAttribute('aria-current');
  else tabs[0].setAttribute('aria-current','step');
  panels[0].querySelector('.entry-stage-title').textContent=region?words[0]:tabs[0].textContent;
 }
 const total=3;
 const step=current+1;
 const progress=document.createElement('progress');
 progress.max=total;progress.value=step;
 counter.replaceChildren(step+' / '+total,progress);
 review.replaceChildren();
 if(current===2)buildReview();
}
regionTab.onclick=()=>showEntryStage(0,true,'region');
regionBack.onclick=()=>showEntryStage(0,true);
new MutationObserver(syncMobile).observe(regionOptions,{attributes:true,attributeFilter:['hidden']});
compact.addEventListener('change',syncMobile);
window.addEventListener('ghv:languagechange',syncMobile);

function showEntryStage(index,focus=false,part='profile',fromReview=false){
 if(!panels[index])return;
 current=index;
 editing=fromReview;
 form.dataset.part=part;
 panels.forEach((panel,i)=>{panel.hidden=i!==index});
 tabs.forEach((tab,i)=>{
  if(i===index)tab.setAttribute('aria-current','step');
  else tab.removeAttribute('aria-current');
 });
 syncMobile();
 if(focus){
  const title=panels[index].querySelector('.entry-stage-title');
  title.focus({preventScroll:true});
  (compact.matches?counter:title).scrollIntoView({block:'start'});
 }
}

const firstInvalid=fields=>[...fields].find(field=>field.willValidate&&!field.validity.valid);

const validationCopy={
 zh:{missing:'請先完成這個必填欄位：',pending:'影片尚未完成上傳或確認，請先完成下方影片處理再按「下一步」。',check:'請先勾選這個必要確認項目：'},
 en:{missing:'Please complete this required field first: ',pending:'Your video is still uploading or waiting for confirmation. Please finish it below before continuing.',check:'Please check this required confirmation first: '},
 ne:{missing:'कृपया पहिले यो अनिवार्य विवरण भर्नुहोस्: ',pending:'भिडियो अपलोड वा पुष्टि पूरा भएको छैन। अगाडि बढ्नुअघि तलको भिडियो पूरा गर्नुहोस्।',check:'कृपया पहिले यो अनिवार्य पुष्टि चिन्ह लगाउनुहोस्: '}
};
const validationAlert=make('p','');
validationAlert.className='entry-validation-alert full';
validationAlert.setAttribute('role','alert');
validationAlert.hidden=true;
let highlightedField=null;
function clearValidationAlert(){
 validationAlert.hidden=true;
 validationAlert.textContent='';
 if(highlightedField){highlightedField.classList.remove('entry-field-invalid');highlightedField=null;}
}
function showValidationAlert(panel,message){
 const actions=panel?.querySelector('.entry-stage-actions');
 if(actions)actions.before(validationAlert);
 else panel?.append(validationAlert);
 validationAlert.textContent=message;
 validationAlert.hidden=false;
}
function describeField(field){
 const work=field.closest('.demo-work-card');
 const prefix=work?'Demo '+work.dataset.workPosition+' · ':'';
 if(field.type==='file'){
  return prefix+{zh:'演唱影片檔案',en:'Singing video file',ne:'गायन भिडियो फाइल'}[workLang()];
 }
 const labelledBy=field.getAttribute('aria-labelledby');
 const labelledText=labelledBy?labelledBy.split(/\s+/).map(id=>document.getElementById(id)?.textContent||'').join(' ').trim():'';
 const label=field.closest('label')?.querySelector('span')?.textContent?.replace(/\s*\*$/,'').trim()
  ||field.closest('label')?.textContent?.replace(/\s*\*$/,'').trim()
  ||labelledText
  ||field.getAttribute('aria-label')
  ||field.name;
 return prefix+label;
}
form.addEventListener('input',clearValidationAlert);
form.addEventListener('change',clearValidationAlert);

function reportEntryField(field,customReason=''){
 clearValidationAlert();
 const panel=field.closest('[data-entry-stage]');
 if(compact.matches&&panel===panels[0])showEntryStage(0,false,field.closest('[data-region-field]')?'region':'profile');
 else if(panel?.hidden)showEntryStage(Number(panel.dataset.entryStage));
 openWork(field.closest('.demo-work-card'));
 for(let node=field.parentElement;node&&node!==panel&&node!==form;node=node.parentElement){
  if(node.tagName==='DETAILS')node.open=true;
 }
 const lang=workLang(),t=validationCopy[lang],sep=lang==='zh'?'：':': ';
 const fieldLabel=describeField(field);
 let msg;
 let highlightTarget=field.type==='file'?(field.closest('.stream-member-card')||field):field;
 if(customReason){
  msg=fieldLabel+sep+customReason;
 }else if(field.validity?.customError&&field.validationMessage){
  msg=fieldLabel+sep+field.validationMessage;
  if(field.type==='url'){
   const confirmBtn=field.closest('.demo-work-card')?.querySelector('.video-link-confirm:not(:disabled)');
   if(confirmBtn&&!confirmBtn.closest('[hidden]')){
    highlightTarget=confirmBtn;
    msg+={zh:'（請點下方「確認使用此影片連結」按鈕）',en:' (tap “Confirm this video link” below)',ne:' (तलको “यो भिडियो लिङ्क पुष्टि गर्नुहोस्” थिच्नुहोस्)'}[lang];
   }
  }
 }else if(field.validity?.tooShort){
  msg=fieldLabel+{zh:`：請至少輸入 ${field.minLength} 個字`,en:` — please enter at least ${field.minLength} characters`,ne:` — कृपया कम्तीमा ${field.minLength} अक्षर लेख्नुहोस्`}[lang];
 }else if(field.validity?.typeMismatch){
  msg=fieldLabel+{zh:'：格式不正確，請檢查是否有空格或拼寫錯誤',en:' — invalid format; please check for spaces or typos',ne:' — ढाँचा मिलेन; कृपया जाँच्नुहोस्'}[lang];
 }else if(field.validity?.rangeOverflow||field.validity?.rangeUnderflow){
  msg=fieldLabel+sep+(field.validationMessage||'');
 }else{
  msg=(field.type==='checkbox'?t.check:t.missing)+fieldLabel;
 }
 showValidationAlert(panel||panels[current],msg);
 highlightedField=highlightTarget;
 highlightedField.classList.add('entry-field-invalid');
 highlightedField.scrollIntoView({behavior:'smooth',block:'center'});
 if(field.type!=='file'&&highlightTarget===field&&!customReason)field.reportValidity();
}
window.GHVReportEntryField=reportEntryField;
window.GHVShowValidationAlert=(panelIndex,message)=>{
 clearValidationAlert();
 const target=panels[panelIndex]||panels[current];
 showValidationAlert(target,message);
 validationAlert.scrollIntoView({behavior:'smooth',block:'center'});
};

function pruneEmptyExtraDemos(){
 const extras=[...form.querySelectorAll('#demo-extra-list [data-demo-slot]:not([hidden])')];
 for(const card of extras){
  const pos=card.dataset.demoSlot;
  const hasText=['title','artist','language','url'].some(suffix=>{
   const el=card.querySelector('[name="demo_'+pos+'_'+suffix+'"]');
   return Boolean(el&&String(el.value||'').trim());
  });
  const streamState=card.querySelector('.stream-member-card [role="status"]')?.dataset.state||'';
  const hasStream=Boolean(streamState&&streamState!=='idle'&&streamState!=='deleted');
  if(!hasText&&!hasStream){
   card.querySelector('[data-demo-remove]')?.click();
  }
 }
}

function advanceEntryStage(){
 clearValidationAlert();
 if(current===1)pruneEmptyExtraDemos();
 if(current===1&&form.dataset.streamPending==='true'){
  const active=[...panels[current].querySelectorAll('.stream-member-card:not([hidden])')].find(c=>!c.closest('fieldset')?.hidden&&c.querySelector('.stream-member-content:not([hidden])')&&c.querySelector('[role="status"]')?.dataset.state!=='ready');
  if(active){
   openWork(active.closest('.demo-work-card'));
   showValidationAlert(panels[current],validationCopy[workLang()].pending);
   active.scrollIntoView({block:'center'});
   active.querySelector('button:not(:disabled)')?.focus();
   return;
  }
 }
 const profile=splitRegion()&&current===0&&form.dataset.part==='profile';
 const fields=[...panels[current].querySelectorAll('input,select,textarea')];
 const invalid=firstInvalid(profile?fields.filter(f=>!f.closest('[data-region-field]')):fields);
 if(invalid)reportEntryField(invalid);
 else if(profile)showEntryStage(0,true,'region');
 else showEntryStage(current+1,true);
}
form.addEventListener('submit',()=>{form.elements.birth_date?.setCustomValidity('')},true);

nav.hidden=false;
form.querySelectorAll('.entry-stage-actions[hidden],button[data-entry-back][hidden]').forEach(node=>{node.hidden=false});
showEntryStage(0);
form.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button)return;
 if(button.hasAttribute('data-entry-go')){
  const targetStage=Number(button.dataset.entryGo);
  if(targetStage===2&&form.dataset.streamUploading==='true')return;
  showEntryStage(targetStage,true);
 }
 else if(button.hasAttribute('data-entry-next'))advanceEntryStage();
 else if(button.hasAttribute('data-entry-back'))showEntryStage(current-1,true,current===1&&splitRegion()?'region':'profile');
});

form.addEventListener('keydown',event=>{
 if(event.key!=='Enter'||event.isComposing||current===panels.length-1)return;
 if(!event.target.matches('input:not([type]),input[type=text],input[type=email],input[type=tel],input[type=url]'))return;
 event.preventDefault();
 advanceEntryStage();
});

// Reveal a hidden step before reporting its first invalid field with native validation.
form.addEventListener('submit',event=>{
 pruneEmptyExtraDemos();
 const reviewing=current===panels.length-1;
 const invalid=reviewing?firstInvalid(form.elements):null;
 if(reviewing&&!invalid)return;
 event.preventDefault();
 event.stopImmediatePropagation();
 if(invalid)reportEntryField(invalid);
 else advanceEntryStage();
},true);
form.noValidate=true;

form.addEventListener('reset',()=>showEntryStage(0));
document.getElementById('start-application')?.addEventListener('click',()=>showEntryStage(0));

