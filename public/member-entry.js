const form=document.querySelector('form[data-entry-wizard]');
const panels=[...form.querySelectorAll('[data-entry-stage]')];
const nav=form.querySelector('.entry-steps');
const tabs=[...nav.querySelectorAll('[data-entry-go]')];
let current=0;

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
  const label=stream==='ready'?t.ready:direct?t.processing:confirmed?t.confirmed:url?.value.trim()?t.pending:t.empty;
  const status=work.querySelector('.demo-work-summary-status');
  const value=[title,label].filter(Boolean).join(' · ');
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
   openWork(visible.at(-1));visible.at(-1)?.querySelector('summary')?.focus({preventScroll:true});
  }
  if(event.target.closest('[data-demo-remove]')){
   const visible=works.filter(work=>!work.closest('fieldset[hidden]'));openWork(visible.at(-1));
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


function showEntryStage(index,focus=false){
 if(!panels[index])return;
 current=index;
 panels.forEach((panel,i)=>{panel.hidden=i!==index});
 tabs.forEach((tab,i)=>{
  if(i===index)tab.setAttribute('aria-current','step');
  else tab.removeAttribute('aria-current');
 });
 if(focus){
  const title=panels[index].querySelector('.entry-stage-title');
  title.focus({preventScroll:true});
  title.scrollIntoView({block:'start'});
 }
}

const firstInvalid=fields=>[...fields].find(field=>field.willValidate&&!field.validity.valid);

function reportEntryField(field){
 const panel=field.closest('[data-entry-stage]');
 if(panel?.hidden)showEntryStage(Number(panel.dataset.entryStage));
 openWork(field.closest('.demo-work-card'));
 for(let node=field.parentElement;node&&node!==panel&&node!==form;node=node.parentElement){
  if(node.tagName==='DETAILS')node.open=true;
 }
 field.reportValidity();
}

function advanceEntryStage(){
 if(current===1&&form.dataset.streamPending==='true'){
  const active=[...panels[current].querySelectorAll('.stream-member-card:not([hidden])')].find(c=>!c.closest('fieldset')?.hidden&&c.querySelector('.stream-member-content:not([hidden])')&&c.querySelector('[role="status"]')?.dataset.state!=='ready');
  if(active){openWork(active.closest('.demo-work-card'));active.scrollIntoView({block:'center'});active.querySelector('button:not(:disabled)')?.focus();return;}
 }
 const invalid=firstInvalid(panels[current].querySelectorAll('input,select,textarea'));
 if(invalid)reportEntryField(invalid);
 else showEntryStage(current+1,true);
}

nav.hidden=false;
form.querySelectorAll('.entry-stage-actions[hidden],button[data-entry-back][hidden]').forEach(node=>{node.hidden=false});
showEntryStage(0);
form.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button)return;
 if(button.hasAttribute('data-entry-go'))showEntryStage(Number(button.dataset.entryGo),true);
 else if(button.hasAttribute('data-entry-next'))advanceEntryStage();
 else if(button.hasAttribute('data-entry-back'))showEntryStage(current-1,true);
});

form.addEventListener('keydown',event=>{
 if(event.key!=='Enter'||event.isComposing||current===panels.length-1)return;
 if(!event.target.matches('input:not([type]),input[type=text],input[type=email],input[type=tel],input[type=url]'))return;
 event.preventDefault();
 advanceEntryStage();
});

// Reveal a hidden step before reporting its first invalid field with native validation.
form.addEventListener('submit',event=>{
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
