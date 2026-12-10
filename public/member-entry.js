const form=document.querySelector('form[data-entry-wizard]');
const panels=[...form.querySelectorAll('[data-entry-stage]')];
const nav=form.querySelector('.entry-steps');
const tabs=[...nav.querySelectorAll('[data-entry-go]')];
let current=0;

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
 for(let node=field.parentElement;node&&node!==panel&&node!==form;node=node.parentElement){
  if(node.tagName==='DETAILS')node.open=true;
 }
 field.reportValidity();
}

function advanceEntryStage(){
 if(current===1&&form.dataset.streamPending==='true'){
  const active=[...panels[current].querySelectorAll('.stream-member-card:not([hidden])')].find(c=>!c.closest('fieldset')?.hidden&&c.querySelector('.stream-member-content:not([hidden])')&&c.querySelector('[role="status"]')?.dataset.state!=='ready');
  if(active){active.scrollIntoView({block:'center'});active.querySelector('button:not(:disabled)')?.focus();return;}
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
