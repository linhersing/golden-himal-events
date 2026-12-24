// Member-only automatic browser draft. Silently auto-saves to sessionStorage & localStorage per account (7-day TTL).
(()=>{const form=document.querySelector('#application-form');if(!form)return;
const names=new Set('stage_name full_name contact_phone contact_email contact_handle educational_background short_description musical_training gender round_code competition_region eligibility_basis category province location_detail city street_address location_basis affiliation song_title original_artist song_language song_key demo_url'.split(' '));
const permitted=n=>names.has(n)||/^demo_[2-5]_(title|artist|language|url)$/.test(n);
const ttl=7*86400000,prefix='ghv-member-draft-v1:';
let owner=null,round=null,restoring=false,dirty=false;
const key=()=>prefix+encodeURIComponent(owner)+':'+round;
function store(type){try{return window[type]}catch{return null}}
function read(type){try{const s=store(type),raw=s?.getItem(key());if(!raw)return null;const d=JSON.parse(raw);if(d.version!==1||d.owner!==owner||d.round!==round||!Number.isFinite(d.at)||Date.now()-d.at>ttl||d.at>Date.now()+60000||!d.fields||typeof d.fields!=='object'){s.removeItem(key());return null}return d}catch{return null}}
function remove(type){try{store(type)?.removeItem(key())}catch{}}
function capture(){const fields={};for(const f of form.elements){if(!permitted(f.name)||f.matches(':disabled')||f.type==='file'||f.type==='checkbox')continue;let v=f.value;if(f._customLanguageInput&&v==='Other')v=f._customLanguageInput.value;fields[f.name]=String(v).slice(0,1000)}return {version:1,owner,round,at:Date.now(),region:!!form.querySelector('.entry-region-tab[aria-current=step]'),step:Number(form.querySelector('[data-entry-go][aria-current=step]')?.dataset.entryGo||0),fields}}
function save(){if(!owner||!dirty||restoring||form.closest('#application-details')?.hidden)return;const raw=JSON.stringify(capture());try{store('sessionStorage')?.setItem(key(),raw)}catch{}try{store('localStorage')?.setItem(key(),raw)}catch{}}
function restore(d){if(!d)return false;restoring=true;try{const fields=d.fields;const max=Math.max(1,...Object.keys(fields).filter(permitted).map(n=>Number(n.match(/^demo_([2-5])_/)?.[1]||1)));for(let i=2;i<=max;i++){const c=form.querySelector('[data-demo-slot="'+i+'"]');if(c?.hidden)form.querySelector('#demo-add')?.click()}
for(const [n,v] of Object.entries(fields)){if(!permitted(n)||typeof v!=='string'||n==='round_code')continue;const f=form.elements.namedItem(n);if(!f||f.matches(':disabled')||f.type==='checkbox')continue;if(f.tagName==='SELECT'){const opt=[...f.options].find(o=>o.value===v&&!o.disabled);if(opt)f.value=v;else if(f._customLanguageInput){f.value='Other';f._customLanguageInput.value=v.slice(0,60)}else continue;f.dispatchEvent(new Event('change',{bubbles:true}));}else f.value=v.slice(0,f.maxLength>0?f.maxLength:1000)}
const step=Number(d.step);const region=form.querySelector('.entry-region-tab:not([hidden])');
if(step===0&&d.region&&region)region.click();
else if([0,1,2].includes(step))form.querySelector('[data-entry-go="'+step+'"]')?.click();return true}finally{restoring=false}}
function clear(){if(owner){remove('sessionStorage');remove('localStorage')}dirty=false}
const edited=e=>{if(!owner||restoring||!permitted(e.target?.name)||e.target.matches(':disabled'))return;dirty=true;save()};form.addEventListener('input',edited);form.addEventListener('change',edited);
form.addEventListener('click',e=>{if(e.target.closest('.entry-region-tab,.mobile-review button,[data-entry-go],[data-entry-next],[data-entry-back],[data-demo-remove],#demo-add')&&!restoring)queueMicrotask(()=>{if(dirty)save()})});
window.addEventListener('pagehide',save);
window.GHVMemberDraft={activate(id){if(typeof id!=='string'||!id)return;const next=form.elements.round_code.value;if(owner===id&&round===next)return;if(owner&&owner!==id){remove('sessionStorage');restoring=true;form.reset();for(const b of form.querySelectorAll('[data-demo-remove]'))b.click();restoring=false;}owner=id;round=next;dirty=false;const a=read('sessionStorage'),b=read('localStorage');const d=[a,b].filter(Boolean).sort((x,y)=>y.at-x.at)[0];dirty=!!d;restore(d)},detach(){if(owner){remove('sessionStorage');owner=null;round=null;dirty=false;restoring=true;form.reset();for(const b of form.querySelectorAll('[data-demo-remove]'))b.click();restoring=false}},complete(){clear();owner=null;round=null}};
// Expire persisted drafts on the next site visit; never expose another account's values.
for(const type of ['sessionStorage','localStorage'])try{const st=store(type);for(let i=st.length-1;i>=0;i--){const k=st.key(i);if(!k?.startsWith(prefix))continue;try{const d=JSON.parse(st.getItem(k));if(!Number.isFinite(d?.at)||Date.now()-d.at>ttl)st.removeItem(k)}catch{st.removeItem(k)}}}catch{}
})();
