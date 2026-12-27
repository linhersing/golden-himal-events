// Staff online spreadsheet viewer:
// - Organizer mode: full sheet including private registration fields (POST /api/e2e/organizer-export?format=json)
// - Reviewer mode: no-PII judging sheet (POST /api/e2e/reviewer-export?format=json) with inline single-contestant scoring drawer
// - Responsive mobile-friendly card view (default on phones <=760px) with 1-tap toggle to Excel table view
(()=>{
 const COPY={
  zh:{
   limited:'完整總表暫時無法讀取。下方只列出目前名冊的前 500 筆以內，不含聯絡資料。按「重新讀取」重試完整總表。',
   roster:['選手名冊', '報名編號', '演出名稱', '賽區', '歌曲'],
   denied:'沒有總表查閱權限，請重新登入。',
   openBtn:'線上瀏覽總表（含個資・免下載）',
   judgeOpenBtn:'線上瀏覽總表＆快速評分（免下載）',
   title:'線上選手總表（含個資）',
   judgeTitle:'線上評審總表（不含個資）',
   privacyNote:'僅於螢幕即時瀏覽，不在電腦下載或留下任何個資檔案（完整總表查閱會留下稽核紀錄）',
   judgePrivacyNote:'點選任一位選手的「▶ 評分」，上方即展開小影片播放器與評分欄，評完一次儲存並自動更新總表。',
   close:'關閉 ✕',
   refresh:'重新讀取',
   downloadBackup:'下載 .xlsx',
   loading:'正在安全讀取線上選手總表…',
   tooLarge:'名冊超過 2,000 筆，無法一次載入總表。',
   error:'暫時無法載入線上總表，請稍後重試。',
   updated:(ts)=>`更新時間（尼泊爾）：${ts}`,
   presetAll:'全部欄位',
   presetPersonal:'聯絡與個資',
   presetSongs:'報名與影片',
   searchPlaceholder:'搜尋姓名、電話、Email、歌曲、城市或編號…',
   judgeSearchPlaceholder:'搜尋演出名稱、歌曲、語言或編號…',
   allRegions:'全部賽區',
   regionA:'A 區（布德沃爾 Butwal）',
   regionB:'B 區（婆羅多布爾 Bharatpur）',
   regionOther:'未指定賽區',
   allStatuses:'全部狀態',
   count:(shown,total)=>`顯示 ${shown} / ${total} 筆`,
   empty:'目前沒有符合條件的資料。',
   watch:'▶ 觀看影片',
   photo:'檢視照片 ↗',
   scoreCol:'評分',
   scoreBtn:'▶ 評分',
   scorePart:(done,total)=>`▶ 評分 (${done}/${total})`,
   scoreDone:(best)=>best!=null?`✅ ${best} 分`:'✅ 已評分',
   viewCards:'卡片',
   viewTable:'表格',
   filterBtn:'🔍 篩選',
   moreFields:(n)=>`展開其餘 ${n} 項欄位 ▾`
  },
  en:{
   limited:'Full sheet unavailable. Showing up to the first 500 roster entries without contacts. Refresh to retry the full sheet.',
   roster:['Roster', 'Entry ID', 'Performer', 'Region', 'Songs'],
   denied:'Sign in with an authorized staff account.',
   openBtn:'View full sheet online (no download)',
   judgeOpenBtn:'Online Judging Sheet & Quick Score',
   title:'Online Contestant Sheet (With Personal Data)',
   judgeTitle:'Online Judging Sheet (Inline Scoring)',
   privacyNote:'Viewed securely on screen only — no file is saved to your computer (access is audit-logged).',
   judgePrivacyNote:'Tap "▶ Score" on any contestant to open their compact video player & score drawer above.',
   close:'Close ✕',
   refresh:'Refresh',
   downloadBackup:'.xlsx',
   loading:'Loading online sheet securely…',
   tooLarge:'The roster exceeds 2,000 entries and cannot be loaded at once.',
   error:'Unable to load the online sheet right now. Please try again.',
   updated:(ts)=>`Updated (Nepal): ${ts}`,
   presetAll:'All columns',
   presetPersonal:'Contacts & personal data',
   presetSongs:'Songs & videos',
   searchPlaceholder:'Search name, phone, email, song, city, or ID…',
   judgeSearchPlaceholder:'Search performer, song, language, or ID…',
   allRegions:'All regions',
   regionA:'Area A (Butwal)',
   regionB:'Area B (Bharatpur)',
   regionOther:'Unspecified',
   allStatuses:'All statuses',
   count:(shown,total)=>`Showing ${shown} / ${total} rows`,
   empty:'No matching rows.',
   watch:'▶ Watch video',
   photo:'View photo ↗',
   scoreCol:'Score',
   scoreBtn:'▶ Score',
   scorePart:(done,total)=>`▶ Score (${done}/${total})`,
   scoreDone:(best)=>best!=null?`✅ ${best} pts`:'✅ Scored',
   viewCards:'Cards',
   viewTable:'Table',
   filterBtn:'🔍 Filter',
   moreFields:(n)=>`Show ${n} more fields ▾`
  },
  ne:{
   limited:'पूर्ण तालिका उपलब्ध छैन। सम्पर्क विवरण बिनाका पहिलो ५०० सम्मका दर्ता मात्र देखाइएका छन्। फेरि प्रयास गर्नुहोस्।',
   roster:['सूची', 'दर्ता नम्बर', 'नाम', 'क्षेत्र', 'गीत'],
   denied:'कृपया अधिकृत खाताबाट फेरि लगइन गर्नुहोस्।',
   openBtn:'अनलाइन पूर्ण तालिका हेर्नुहोस् (डाउनलोड बिना)',
   judgeOpenBtn:'अनलाइन निर्णायक तालिका र द्रुत मूल्याङ्कन',
   title:'अनलाइन सहभागी तालिका',
   judgeTitle:'अनलाइन निर्णायक तालिका',
   privacyNote:'स्क्रिनमा मात्र सुरक्षित रूपमा देखाइन्छ; कम्प्युटरमा कुनै फाइल सुरक्षित हुँदैन।',
   judgePrivacyNote:'कुनै पनि सहभागीको "▶ अङ्क दिनुहोस्" थिच्दा माथि भिडियो र अङ्क दिने बक्स खुल्छ।',
   close:'बन्द ✕',
   refresh:'ताजा',
   downloadBackup:'.xlsx',
   loading:'अनलाइन तालिका लोड हुँदैछ…',
   tooLarge:'सूची २,००० भन्दा बढी भएकाले लोड गर्न सकिएन।',
   error:'अहिले अनलाइन तालिका लोड गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।',
   updated:(ts)=>`अद्यावधिक (नेपाल): ${ts}`,
   presetAll:'सबै स्तम्भ',
   presetPersonal:'सम्पर्क र व्यक्तिगत विवरण',
   presetSongs:'गीत र भिडियो',
   searchPlaceholder:'नाम, फोन, इमेल, गीत वा नम्बर खोज्नुहोस्…',
   judgeSearchPlaceholder:'नाम, गीत, भाषा वा नम्बर खोज्नुहोस्…',
   allRegions:'सबै क्षेत्र',
   regionA:'क्षेत्र A (बुटवल)',
   regionB:'क्षेत्र B (भरतपुर)',
   regionOther:'अनिर्दिष्ट',
   allStatuses:'सबै अवस्था',
   count:(shown,total)=>`${shown} / ${total} देखाइएको छ`,
   empty:'मिल्दो विवरण छैन।',
   watch:'▶ भिडियो हेर्नुहोस्',
   photo:'फोटो हेर्नुहोस् ↗',
   scoreCol:'अङ्क',
   scoreBtn:'▶ अङ्क दिनुहोस्',
   scorePart:(done,total)=>`▶ अङ्क (${done}/${total})`,
   scoreDone:(best)=>best!=null?`✅ ${best}`:'✅ अङ्क दिइयो',
   viewCards:'कार्ड',
   viewTable:'तालिका',
   filterBtn:'🔍 छान्नुहोस्',
   moreFields:(n)=>`थप ${n} विवरण हेर्नुहोस् ▾`
  }
 };

 const UUID_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const PRIMARY_KEYS=new Set([
  'full_name','contact_phone','contact_email','contact_handle',
  'song_title','original_artist','song_language','songs','demo_url','video','demo_count',
  'position','province','city','location_detail'
 ]);

 let mode='organizer',data=null,activeSheet='entries',preset='all',searchText='',regionVal='',statusVal='',loading=false,epoch=0;
 let selectedEntryId=null,lastFilteredIds=[];
 let viewMode='table',filtersOpen=true;
 let isAllowed=()=>false,onExpire=null,onDownload=null,getEntries=null,getScoreMeta=null,renderDrawerFn=null;
 let openerEl=null,escBound=false;

 function isMobileScreen(){return typeof window!=='undefined'&&window.innerWidth<=760;}
 function langKey(){
  const raw=String(window.GHVLocale?.lang||document.documentElement.lang||'zh').toLowerCase();
  return raw==='ne'?'ne':raw.startsWith('en')?'en':'zh';
 }
 function copy(){return COPY[langKey()]}
 function el(tag,text,cls){
  const n=document.createElement(tag);
  if(text!==undefined&&text!==null)n.textContent=text;
  if(cls)n.className=cls;
  return n;
 }
 function safeHref(href,kind){
  const s=String(href||'').trim();
  if(!s)return null;
  if(kind==='video'&&s.startsWith('/api/e2e/stream-playback-test?'))return s;
  try{
   const u=new URL(s);
   return u.protocol==='https:'?u.toString():null;
  }catch{return null}
 }
 function cellText(cell){
  if(cell&&typeof cell==='object')return String(cell.label||'');
  return String(cell??'');
 }
 function formatDisplay(text){
  const s=String(text??'').trim();
  if(UUID_RE.test(s))return 'GHV-'+s.slice(0,8).toUpperCase();
  return s;
 }
 function visibleColumnIndexes(sheet){
  if(sheet.id!=='entries'||preset==='all')return sheet.columns.map((_,i)=>i);
  if(preset==='personal')return sheet.columns.map((c,i)=>(c.group==='core'||c.group==='personal'?i:-1)).filter(i=>i>=0);
  if(preset==='songs')return sheet.columns.map((c,i)=>(c.group==='core'||c.group==='songs'?i:-1)).filter(i=>i>=0);
  return sheet.columns.map((_,i)=>i);
 }
 function applyButtonLabel(){
  const orgBtn=document.getElementById('organizer-sheet-preview-open');
  if(orgBtn)orgBtn.textContent=copy().openBtn;
  const judgeBtn=document.getElementById('judge-sheet-preview-open');
  if(judgeBtn)judgeBtn.textContent=copy().judgeOpenBtn;
 }
 function closeDrawer(){
  selectedEntryId=null;
  const modal=document.getElementById('organizer-sheet-modal');
  if(modal)modal.classList.remove('has-score-drawer');
  const drawer=document.getElementById('staff-sheet-score-drawer');
  if(drawer){drawer.replaceChildren();drawer.hidden=true;}
 }
 function openDrawer(entryId){
  const drawer=document.getElementById('staff-sheet-score-drawer');
  const modal=document.getElementById('organizer-sheet-modal');
  if(!drawer||mode!=='reviewer'||typeof renderDrawerFn!=='function'){closeDrawer();return;}
  selectedEntryId=entryId;
  if(modal)modal.classList.add('has-score-drawer');
  drawer.hidden=false;
  renderDrawerFn(drawer,entryId,{
   onSaved:()=>{
    render();
    if(selectedEntryId===entryId)openDrawer(entryId);
   },
   onClose:()=>{closeDrawer();render();},
   onNextUnscored:()=>{
    const ordered=lastFilteredIds.length?lastFilteredIds:(getEntries?.()||[]).map(e=>e.id);
    const startIdx=Math.max(0,ordered.indexOf(entryId));
    const rotated=[...ordered.slice(startIdx+1),...ordered.slice(0,startIdx)];
    const nextId=rotated.find(id=>{
     const meta=getScoreMeta?.(id);
     return meta&&!meta.done;
    });
    if(nextId){openDrawer(nextId);render();}
    else{closeDrawer();render();}
   },
   hasNextUnscored:()=>{
    const ordered=lastFilteredIds.length?lastFilteredIds:(getEntries?.()||[]).map(e=>e.id);
    return ordered.some(id=>{
     if(id===entryId)return false;
     const meta=getScoreMeta?.(id);
     return meta&&!meta.done;
    });
   }
  });
  drawer.scrollTop=0;
  render();
 }

 function buildCellNode(cell,t){
  if(cell&&typeof cell==='object'&&cell.href){
   const href=safeHref(cell.href,cell.kind);
   if(href){
    const a=el('a',cell.kind==='video'?t.watch:t.photo,'btn btn-soft staff-sheet-link');
    a.href=href;a.target='_blank';a.rel='noopener noreferrer';
    return a;
   }
  }
  return document.createTextNode(formatDisplay(cellText(cell)));
 }

 function renderCards(sheet,filtered,colIdx,t,isRev,showScoreCol,bodyEl){
  const wrap=el('div',null,'staff-sheet-cards');
  const findCol=(keys)=>colIdx.find(i=>keys.includes(sheet.columns[i]?.key));
  const idIdx=findCol(['id','application_id','entry_id','col0']);
  const nameIdx=findCol(['stage_name','performer','name']);
  const regionIdx=findCol(['region','competition_region','area']);
  const statusIdx=findCol(['status','approval_state','review_status']);
  const headerHandled=new Set([idIdx,nameIdx,regionIdx,statusIdx].filter(x=>x!==undefined));

  filtered.forEach((row,rowIndex)=>{
   const rowId=row.id||String(cellText(row.cells[0])||'');
   const card=el('article',null,'staff-sheet-card'+(isRev&&selectedEntryId&&rowId===selectedEntryId?' is-sheet-selected':''));

   const head=el('div',null,'staff-sheet-card-head');
   const titleBox=el('div',null,'staff-sheet-card-title');
   const nameVal=nameIdx!==undefined?cellText(row.cells[nameIdx]):(cellText(row.cells[1])||cellText(row.cells[0]));
   titleBox.append(el('div',`#${rowIndex+1}  ${formatDisplay(nameVal)}`,'staff-sheet-card-name'));

   const sub=el('div',null,'staff-sheet-card-sub');
   const idVal=idIdx!==undefined?formatDisplay(cellText(row.cells[idIdx])):formatDisplay(rowId);
   if(idVal)sub.append(el('span',idVal,'staff-sheet-card-chip'));
   const regVal=regionIdx!==undefined?cellText(row.cells[regionIdx]).trim():'';
   if(regVal&&regVal!=='—')sub.append(el('span',regVal,'staff-sheet-card-chip'));
   const stVal=statusIdx!==undefined?cellText(row.cells[statusIdx]).trim():(row.statusLabel||'');
   if(stVal&&stVal!=='—')sub.append(el('span',stVal,'staff-sheet-card-chip'));
   titleBox.append(sub);
   head.append(titleBox);

   if(showScoreCol){
    const meta=getScoreMeta?.(rowId);
    if(meta){
     const label=meta.done?t.scoreDone(meta.best):(meta.doneCount>0?t.scorePart(meta.doneCount,meta.total):t.scoreBtn);
     const btn=el('button',label,'sheet-score-action-btn'+(meta.done?' is-done':''));
     btn.type='button';
     btn.onclick=()=>openDrawer(rowId);
     head.append(btn);
    }
   }
   card.append(head);

   const primaryFields=[],extraFields=[];
   colIdx.forEach(idx=>{
    if(headerHandled.has(idx))return;
    const col=sheet.columns[idx];
    const cell=row.cells[idx];
    const txt=cellText(cell).trim();
    const hasLink=Boolean(cell&&typeof cell==='object'&&cell.href&&safeHref(cell.href,cell.kind));
    if(!hasLink&&(!txt||txt==='—'||txt==='-'))return;
    const item={col,cell,hasLink,txt};
    if(PRIMARY_KEYS.has(col.key)||hasLink||primaryFields.length<4){
     primaryFields.push(item);
    }else{
     extraFields.push(item);
    }
   });

   const makeFieldGrid=(items)=>{
    const g=el('div',null,'staff-sheet-card-grid');
    items.forEach(({col,cell,hasLink,txt})=>{
     const wide=hasLink||txt.length>24||col.key==='contact_email'||col.key==='songs'||col.key==='song_title';
     const f=el('div',null,'staff-sheet-card-field'+(wide?' is-wide':''));
     f.append(el('span',col.label,'staff-sheet-card-label'));
     const v=el('div',null,'staff-sheet-card-val');
     v.append(buildCellNode(cell,t));
     f.append(v);
     g.append(f);
    });
    return g;
   };

   if(primaryFields.length)card.append(makeFieldGrid(primaryFields));
   if(extraFields.length){
    const details=el('details',null,'staff-sheet-card-more');
    details.append(el('summary',t.moreFields(extraFields.length)),makeFieldGrid(extraFields));
    card.append(details);
   }
   wrap.append(card);
  });
  bodyEl.replaceChildren(wrap);
 }

 function render(){
  const modal=document.getElementById('organizer-sheet-modal');
  if(!modal||modal.hidden)return;
  const t=copy();
  const isRev=mode==='reviewer';
  const titleEl=document.getElementById('staff-sheet-title');
  const noteEl=document.getElementById('staff-sheet-privacy');
  const updatedEl=document.getElementById('staff-sheet-updated');
  const closeBtn=document.getElementById('staff-sheet-close');
  const refreshBtn=document.getElementById('staff-sheet-refresh');
  const dlBtn=document.getElementById('staff-sheet-download');
  const tabsEl=document.getElementById('staff-sheet-tabs');
  const presetsEl=document.getElementById('staff-sheet-presets');
  const viewToggleEl=document.getElementById('staff-sheet-view-toggle');
  const filterToggleBtn=document.getElementById('staff-sheet-filter-toggle');
  const filtersBox=document.getElementById('staff-sheet-filters');
  const searchEl=document.getElementById('staff-sheet-search');
  const regionEl=document.getElementById('staff-sheet-region');
  const statusEl=document.getElementById('staff-sheet-status');
  const countEl=document.getElementById('staff-sheet-count');
  const bodyEl=document.getElementById('staff-sheet-body');
  if(!bodyEl)return;

  if(titleEl)titleEl.textContent=isRev?t.judgeTitle:t.title;
  if(noteEl)noteEl.textContent=data?.limited?t.limited+' ('+data.reason+')':(isRev?'🎯 '+t.judgePrivacyNote:'🔒 '+t.privacyNote);
  if(closeBtn)closeBtn.textContent=t.close;
  if(refreshBtn){refreshBtn.textContent=isMobileScreen()?'↻':t.refresh;refreshBtn.title=t.refresh;refreshBtn.disabled=loading;}
  if(dlBtn){dlBtn.textContent=isMobileScreen()?'.xlsx':t.downloadBackup;dlBtn.title=t.downloadBackup;dlBtn.hidden=typeof onDownload!=='function';}
  if(searchEl)searchEl.placeholder=isRev?t.judgeSearchPlaceholder:t.searchPlaceholder;
  if(regionEl){
   regionEl.options[0].textContent=t.allRegions;
   regionEl.options[1].textContent=t.regionA;
   regionEl.options[2].textContent=t.regionB;
   regionEl.options[3].textContent=t.regionOther;
  }

  if(viewToggleEl){
   viewToggleEl.replaceChildren(...[['cards',t.viewCards],['table',t.viewTable]].map(([k,lbl])=>{
    const b=el('button',lbl,viewMode===k?'is-active':'');
    b.type='button';b.setAttribute('aria-pressed',String(viewMode===k));
    b.onclick=()=>{viewMode=k;render()};
    return b;
   }));
  }
  const activeFilters=[searchText.trim(),regionVal,statusVal].filter(Boolean).length;
  if(filterToggleBtn){
   filterToggleBtn.hidden=!isMobileScreen();
   filterToggleBtn.classList.toggle('has-active',activeFilters>0);
   filterToggleBtn.textContent=t.filterBtn+(activeFilters?` (${activeFilters})`:'')+(filtersOpen?' ▴':' ▾');
   filterToggleBtn.onclick=()=>{filtersOpen=!filtersOpen;render()};
  }
  if(filtersBox){
   filtersBox.classList.toggle('is-collapsed',isMobileScreen()&&!filtersOpen);
  }

  if(loading&&!data){
   if(updatedEl)updatedEl.textContent='';
   if(countEl)countEl.textContent='';
   if(tabsEl)tabsEl.replaceChildren();
   if(presetsEl)presetsEl.replaceChildren();
   bodyEl.replaceChildren(el('p',t.loading,'staff-sheet-msg'));
   return;
  }
  if(!data||!Array.isArray(data.sheets)){
   return;
  }
  if(updatedEl)updatedEl.textContent=data.exportedAt?t.updated(data.exportedAt):'';
  const sheet=data.sheets.find(s=>s.id===activeSheet)||data.sheets[0];
  activeSheet=sheet.id;

  if(tabsEl){
   tabsEl.replaceChildren(...data.sheets.map(s=>{
    const b=el('button',`${s.title} (${s.rows.length})`,'roster-chip'+(s.id===activeSheet?' is-active':''));
    b.type='button';b.dataset.sheetTab=s.id;b.setAttribute('aria-pressed',String(s.id===activeSheet));
    b.onclick=()=>{activeSheet=s.id;render()};
    return b;
   }));
  }

  if(presetsEl){
   if(sheet.id==='entries'&&!isRev&&viewMode==='table'){
    presetsEl.hidden=false;
    const items=[['all',t.presetAll],['personal',t.presetPersonal],['songs',t.presetSongs]];
    presetsEl.replaceChildren(...items.map(([key,label])=>{
     const b=el('button',label,'roster-chip roster-chip-region'+(preset===key?' is-active':''));
     b.type='button';b.dataset.sheetPreset=key;b.setAttribute('aria-pressed',String(preset===key));
     b.onclick=()=>{preset=key;render()};
     return b;
    }));
   }else{
    presetsEl.hidden=true;
    presetsEl.replaceChildren();
   }
  }

  if(statusEl){
   const seen=new Map();
   for(const r of sheet.rows){if(r.statusKey&&!seen.has(r.statusKey))seen.set(r.statusKey,r.statusLabel||r.statusKey);}
   const prev=statusVal;
   statusEl.replaceChildren(new Option(t.allStatuses,''));
   for(const [k,label] of seen.entries())statusEl.append(new Option(label,k));
   statusEl.value=seen.has(prev)?prev:'';
   statusVal=statusEl.value;
  }

  const colIdx=visibleColumnIndexes(sheet);
  const q=searchText.trim().toLowerCase();
  const filtered=sheet.rows.filter(r=>{
   if(regionVal&&r.regionKey!==regionVal)return false;
   if(statusVal&&r.statusKey!==statusVal)return false;
   if(q&&!r.cells.some(c=>cellText(c).toLowerCase().includes(q)))return false;
   return true;
  });

  if(isRev){
   const seenIds=new Set();
   lastFilteredIds=[];
   for(const r of filtered){
    const rid=r.id||String(cellText(r.cells[0])||'');
    if(rid&&!seenIds.has(rid)){seenIds.add(rid);lastFilteredIds.push(rid);}
   }
  }

  if(countEl)countEl.textContent=t.count(filtered.length,sheet.rows.length);
  if(!filtered.length){
   bodyEl.replaceChildren(el('p',t.empty,'staff-sheet-msg'));
   return;
  }

  const showScoreCol=isRev&&typeof renderDrawerFn==='function';
  if(viewMode==='cards'){
   renderCards(sheet,filtered,colIdx,t,isRev,showScoreCol,bodyEl);
   return;
  }

  const table=el('table',null,'staff-sheet-table');
  const thead=document.createElement('thead');
  const headRow=document.createElement('tr');
  const numTh=el('th','#','sheet-col-num');
  numTh.scope='col';
  headRow.append(numTh);
  if(showScoreCol){
   const actTh=el('th',t.scoreCol);
   actTh.scope='col';
   headRow.append(actTh);
  }
  colIdx.forEach(idx=>{
   const col=sheet.columns[idx];
   const th=el('th',col.label,col.key==='stage_name'?'sheet-col-sticky':'');
   th.scope='col';
   headRow.append(th);
  });
  thead.append(headRow);

  const tbody=document.createElement('tbody');
  filtered.forEach((row,rowIndex)=>{
   const tr=document.createElement('tr');
   const rowId=row.id||String(cellText(row.cells[0])||'');
   if(isRev&&selectedEntryId&&rowId===selectedEntryId)tr.classList.add('is-sheet-selected');
   const numTd=el('td',String(rowIndex+1),'sheet-col-num');
   tr.append(numTd);
   if(showScoreCol){
    const actTd=document.createElement('td');
    const meta=getScoreMeta?.(rowId);
    if(meta){
     const label=meta.done?t.scoreDone(meta.best):(meta.doneCount>0?t.scorePart(meta.doneCount,meta.total):t.scoreBtn);
     const btn=el('button',label,'sheet-score-action-btn'+(meta.done?' is-done':''));
     btn.type='button';
     btn.onclick=()=>openDrawer(rowId);
     actTd.append(btn);
    }else{
     actTd.textContent='—';
    }
    tr.append(actTd);
   }
   colIdx.forEach(idx=>{
    const col=sheet.columns[idx];
    const cell=row.cells[idx];
    const td=el('td',null,col.key==='stage_name'?'sheet-col-sticky':'');
    td.append(buildCellNode(cell,t));
    tr.append(td);
   });
   tbody.append(tr);
  });
  table.append(thead,tbody);
  bodyEl.replaceChildren(table);
 }

 function basicRoster(applications,reason,t){
  const [title,...labels]=t.roster;
  const columns=labels.map((label,i)=>({key:i===0?'id':i===1?'stage_name':i===2?'region':'songs',label,group:'core'}));
  const rows=applications.map(r=>({
   id:r.id,regionKey:r.competition_region||'Unspecified',
   cells:[r.id,r.stage_name,r.competition_region||'—',
    r.demo_entries?.length?r.demo_entries.map(song=>song.song_title).join(' · '):r.song_title]
  }));
  return {limited:Boolean(reason),reason:reason||'',sheets:[{id:'entries',title,columns,rows}]};
 }
 let pending;
 async function fetchSheet(){
  if(!isAllowed())return;
  const ticket=++epoch;
  const current=()=>ticket===epoch&&isAllowed();
  pending?.abort();
  data=null;loading=true;render();
  const t=copy();
  const bodyEl=document.getElementById('staff-sheet-body');
  let reason='NETWORK';
  const isRev=mode==='reviewer';
  const exportUrl=isRev?'/api/e2e/reviewer-export?format=json&lang='+langKey():'/api/e2e/organizer-export?format=json&lang='+langKey();
  const fallbackUrl=isRev?'/api/e2e/reviewer-queue?view=workbench':'/api/e2e/organizer-queue?view=workbench';
  try{
   for(let attempt=0;attempt<3&&current();attempt++){
    const limited=attempt===2;
    const controller=pending=new AbortController();
    const timer=setTimeout(()=>controller.abort(),attempt===0?12000:20000);
    try{
     const res=await fetch(limited?fallbackUrl:exportUrl,{
      ...(limited?{headers:{'X-GHV-Scope':'staff'}}:{method:'POST',headers:{'Content-Type':'application/json','X-GHV-Scope':'staff'},body:'{}'}),
      credentials:'same-origin',cache:'no-store',signal:controller.signal
     });
     if(!current())return;
     if(res.status===401){close();onExpire?.();return}
     if(res.status===403||res.status===413){
      bodyEl.replaceChildren(el('p',res.status===403?t.denied:t.tooLarge,'staff-sheet-msg'));
      return;
     }
     if(!res.ok){
      reason='HTTP '+res.status;
      if(res.status<500)break;
     }else{
      const payload=await res.json();
      if(!current())return;
      if(limited){
       const list=isRev?(payload.queue||payload.entries):(payload.registration_management_enabled===true?payload.applications:null);
       if(payload.ok&&Array.isArray(list)){
        data=basicRoster(list,reason,t);
        return;
       }
      }
      if(!limited&&payload.ok===true&&Array.isArray(payload.sheets)&&payload.sheets.length&&
       payload.sheets.every(sheet=>Array.isArray(sheet.columns)&&Array.isArray(sheet.rows))){
       data=payload;
       return;
      }
      reason='FORMAT';
     }
    }catch(error){
     reason=controller.signal.aborted?'TIMEOUT':error instanceof SyntaxError?'FORMAT':'NETWORK';
    }finally{clearTimeout(timer)}
    if(attempt===0&&current())await new Promise(resolve=>setTimeout(resolve,500));
   }
   if(isRev&&typeof getEntries==='function'&&current()){
    const local=getEntries();
    if(Array.isArray(local)&&local.length){
     data=basicRoster(local,'',t);
     return;
    }
   }
   if(current())bodyEl.replaceChildren(el('p',t.error+' ('+reason+')','staff-sheet-msg'));
  }finally{
   if(ticket===epoch){pending=null;loading=false;render()}
  }
 }

 function open(trigger){
  if(!isAllowed())return;
  const modal=document.getElementById('organizer-sheet-modal');
  if(!modal)return;
  openerEl=trigger||document.activeElement;
  activeSheet='entries';preset='all';searchText='';regionVal='';statusVal='';
  viewMode=isMobileScreen()?'cards':'table';
  filtersOpen=!isMobileScreen();
  closeDrawer();
  const searchEl=document.getElementById('staff-sheet-search');
  const regionEl=document.getElementById('staff-sheet-region');
  const statusEl=document.getElementById('staff-sheet-status');
  if(searchEl)searchEl.value='';
  if(regionEl)regionEl.value='';
  if(statusEl)statusEl.value='';
  modal.hidden=false;
  document.body.classList.add('staff-sheet-open');
  if(!escBound){
   escBound=true;
   window.addEventListener('keydown',onKeyDown);
  }
  document.getElementById('staff-sheet-close')?.focus({preventScroll:true});
  fetchSheet();
 }

 function onKeyDown(e){
  const modal=document.getElementById('organizer-sheet-modal');
  if(e.key==='Escape'&&modal&&!modal.hidden){e.preventDefault();close();}
 }

 function close({restoreFocus=true}={}){
  epoch++;
  pending?.abort();pending=null;
  data=null;loading=false;
  closeDrawer();
  const modal=document.getElementById('organizer-sheet-modal');
  const bodyEl=document.getElementById('staff-sheet-body');
  if(bodyEl)bodyEl.replaceChildren();
  if(modal)modal.hidden=true;
  document.body.classList.remove('staff-sheet-open');
  if(restoreFocus&&openerEl&&openerEl.isConnected)openerEl.focus({preventScroll:true});
  openerEl=null;
 }

 window.GHVSheetViewer={
  mount(opts){
   mode=opts.mode==='reviewer'?'reviewer':'organizer';
   isAllowed=opts.allowed||(()=>false);
   onExpire=opts.expire||null;
   onDownload=opts.download||null;
   getEntries=opts.getEntries||null;
   getScoreMeta=opts.getScoreMeta||null;
   renderDrawerFn=opts.renderDrawer||null;
   applyButtonLabel();
   const openBtn=document.getElementById(mode==='reviewer'?'judge-sheet-preview-open':'organizer-sheet-preview-open');
   if(openBtn)openBtn.onclick=()=>open(openBtn);
   const closeBtn=document.getElementById('staff-sheet-close');
   if(closeBtn)closeBtn.onclick=()=>close();
   const refreshBtn=document.getElementById('staff-sheet-refresh');
   if(refreshBtn)refreshBtn.onclick=()=>fetchSheet();
   const dlBtn=document.getElementById('staff-sheet-download');
   if(dlBtn)dlBtn.onclick=()=>onDownload?.(dlBtn);
   const searchEl=document.getElementById('staff-sheet-search');
   if(searchEl)searchEl.oninput=()=>{searchText=searchEl.value;render()};
   const regionEl=document.getElementById('staff-sheet-region');
   if(regionEl)regionEl.onchange=()=>{regionVal=regionEl.value;render()};
   const statusEl=document.getElementById('staff-sheet-status');
   if(statusEl)statusEl.onchange=()=>{statusVal=statusEl.value;render()};
  },
  clear(){
   isAllowed=()=>false;onExpire=null;onDownload=null;getEntries=null;getScoreMeta=null;renderDrawerFn=null;
   close({restoreFocus:false});
  },
  relocalize(){
   applyButtonLabel();
   const modal=document.getElementById('organizer-sheet-modal');
   if(modal&&!modal.hidden&&isAllowed())fetchSheet();
  }
 };
})();
