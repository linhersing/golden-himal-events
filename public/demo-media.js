/* Private TEST uploads. Inert outside loopback; the authenticated server flag is authoritative. */
(()=>{'use strict';
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const base='/api/e2e/demo-media/',states=new Set(),draftForms=new WeakMap();
const words={
 en:{title:'Local TEST · private Demo video',policy:'MP4 / MOV · up to 100 MB · 60–90 seconds. Existing video links remain available. Uploaded videos are kept private for this TEST.',locked:'Locked · this application cannot accept uploads.',choose:'Choose video',start:'Upload / resume',pause:'Pause',cancel:'Cancel upload',ready:'Choose a video for this song.',reselect:'Unfinished upload: reselect the same file to resume.',same:'Please reselect the same file used for this upload.',paused:'Paused. Select Upload / resume to continue.',offline:'Offline. Upload paused; resume when your connection returns.',uploading:'Uploading',validating:'Uploaded. Validating the actual video; please wait…',done:'Video validated and saved privately.',cancelled:'Cancelled. Uploaded temporary parts were removed.',failed:'Upload could not continue. Resume to check saved chunks and try again.',invalid:'Choose an MP4 or MOV file no larger than 100 MB.',unavailable:'This upload is locked or unavailable. Refresh your application.',expired:'This upload has expired. Cancel it, then select the file again.',play:'Private TEST video',retry:'Connection interrupted. Retrying…'},
 zh:{title:'本機 TEST · 私人 Demo 影片',policy:'MP4 / MOV · 最大 100 MB · 60–90 秒。保留原影片連結。上傳的影片在此 TEST 中以私人方式保存。',locked:'已鎖定 · 此報名目前無法上傳。',choose:'選擇影片',start:'上傳／續傳',pause:'暫停',cancel:'取消上傳',ready:'請為這首歌曲選擇影片。',reselect:'有未完成的上傳：請重新選擇相同檔案以續傳。',same:'請重新選擇這次上傳原本使用的相同檔案。',paused:'已暫停，按「上傳／續傳」繼續。',offline:'網路已中斷，上傳暫停；恢復連線後可續傳。',uploading:'上傳中',validating:'已傳送，正在驗證實際影片，請稍候…',done:'影片已驗證並私人儲存。',cancelled:'已取消，暫存片段已移除。',failed:'上傳暫時無法繼續，按續傳可檢查已儲存片段並重試。',invalid:'請選擇不超過 100 MB 的 MP4 或 MOV 影片。',unavailable:'此上傳已鎖定或無法使用，請重新整理報名資料。',expired:'此次上傳已過期，請先取消，再重新選擇影片。',play:'私人 TEST 影片',retry:'連線中斷，正在重試…'},
 ne:{title:'स्थानीय TEST · निजी Demo भिडियो',policy:'MP4 / MOV · अधिकतम 100 MB · ६०–९० सेकेन्ड। पुरानो भिडियो लिङ्क कायम रहन्छ। अपलोड गरिएका भिडियो यस परीक्षणका लागि निजी रूपमा राखिन्छन्।',locked:'बन्द · यस आवेदनमा अपलोड गर्न मिल्दैन।',choose:'भिडियो छान्नुहोस्',start:'अपलोड / जारी राख्नुहोस्',pause:'रोक्नुहोस्',cancel:'अपलोड रद्द गर्नुहोस्',ready:'यस गीतको भिडियो छान्नुहोस्।',reselect:'अधुरो अपलोड: जारी राख्न उही फाइल फेरि छान्नुहोस्।',same:'यस अपलोडको उही फाइल फेरि छान्नुहोस्।',paused:'रोकिएको छ। जारी राख्न अपलोड बटन थिच्नुहोस्।',offline:'इन्टरनेट छैन। जडान आएपछि जारी राख्नुहोस्।',uploading:'अपलोड हुँदैछ',validating:'अपलोड भयो। वास्तविक भिडियो जाँच हुँदैछ…',done:'भिडियो जाँच गरी निजी रूपमा सुरक्षित गरियो।',cancelled:'रद्द गरियो। अस्थायी भाग हटाइयो।',failed:'अपलोड जारी हुन सकेन। सुरक्षित भाग जाँच गर्न फेरि प्रयास गर्नुहोस्।',invalid:'१०० MB भन्दा सानो MP4 वा MOV छान्नुहोस्।',unavailable:'यो अपलोड बन्द छ वा उपलब्ध छैन। आवेदन रिफ्रेस गर्नुहोस्।',expired:'समय सकियो। रद्द गरी फाइल फेरि छान्नुहोस्।',play:'निजी TEST भिडियो',retry:'जडान टुट्यो। फेरि प्रयास हुँदैछ…'}
};
Object.assign(words.en,{rejected:'Video validation failed. Cancel this upload, then choose another MP4 or MOV (60–90 seconds).',checking:'Video validation is still running. Use Upload / resume in a moment to check again.'});
Object.assign(words.zh,{rejected:'影片驗證未通過。請取消此次上傳，再選擇另一部 60–90 秒的 MP4 或 MOV 影片。',checking:'影片仍在驗證中。請稍候，再按「上傳／續傳」查看結果。'});
Object.assign(words.ne,{rejected:'भिडियो जाँच असफल भयो। यो अपलोड रद्द गरी अर्को ६०–९० सेकेन्डको MP4 वा MOV छान्नुहोस्।',checking:'भिडियो जाँच अझै हुँदैछ। केही समयपछि अपलोड / जारी राख्नुहोस् थिचेर फेरि जाँच्नुहोस्।'});
words.en.policy+=' Local TEST accepts H.264 / AAC; HEVC and ProRes need conversion first.';
words.zh.policy+=' 本機 TEST 限 H.264／AAC；HEVC、ProRes 須先轉換。';
words.ne.policy+=' स्थानीय TEST मा H.264 / AAC मात्र; HEVC र ProRes पहिले रूपान्तरण गर्नुपर्छ।';
Object.assign(words.en,{link:'Use a video link',file:'Upload a video',draftDone:'Video checked. Submit the registration to send it to the organizer.',draftWait:'Finish uploading and checking the selected video before submitting.',draftRetry:'A selected video could not be confirmed. Check its upload and try again.',chooseSource:'For each song, enter the title, original artist and language. We recommend a video link. To send a file from your phone, choose Upload a video.'});
Object.assign(words.zh,{link:'使用影片連結',file:'直接上傳影片',draftDone:'影片已驗證。送出報名後，主辦方才能查看。',draftWait:'請先等選取的影片上傳並通過驗證，再送出報名。',draftRetry:'有影片尚無法確認。請檢查上傳狀態再試一次。',chooseSource:'每首請填寫歌曲名稱、原唱和語言。建議優先使用影片連結。若要從手機傳送檔案，請選「直接上傳影片」。'});
Object.assign(words.ne,{link:'भिडियोको लिङ्क राख्नुहोस्',file:'भिडियो अपलोड गर्नुहोस्',draftDone:'भिडियो जाँच भयो। आयोजकलाई पठाउन आवेदन बुझाउनुहोस्।',draftWait:'आवेदन बुझाउनुअघि छानेको भिडियो अपलोड र जाँच पूरा गर्नुहोस्।',draftRetry:'छानेको भिडियो पुष्टि हुन सकेन। अपलोड जाँच गरी फेरि प्रयास गर्नुहोस्।',chooseSource:'हरेक गीतको शीर्षक, मूल गायक र भाषा भर्नुहोस्। भिडियोको लिङ्क राख्न सिफारिस गरिन्छ। फोनबाट फाइल पठाउन भिडियो अपलोड गर्ने विकल्प छान्नुहोस्।'});
const compressionWords={
 en:{preparing:'Preparing video on this device',compressed:'Compressed',original:'Original',unchanged:'Original file kept',duration:'Choose a video at least 60 seconds long.',trimReady:'This preview keeps the first 90 seconds. Upload this clip if you want to use it.',trimUse:'Upload this clip',missingTracks:'Choose a video with one picture track and one audio track.',compressUnavailable:'This device could not prepare the video. Try again, compress it in your photo app, record it again, or use a video link.',compressOversize:'The prepared file exceeds 20 MB. Try a smaller recording or use a video link.',prepared:'Video is ready. Starting upload…',draftPolicy:'MP4 / MOV · 60–90 seconds · original file up to 100 MB. We compress automatically when needed (20 MB upload limit). Longer videos show a preview of the first 90 seconds before upload.',preview:'Preview before upload'},
 zh:{preparing:'正在這部裝置準備影片',compressed:'壓縮後',original:'原始檔',unchanged:'已保留原始檔',duration:'請選擇至少 60 秒的影片。',trimReady:'這是保留的前 90 秒。確認後，按「上傳這段影片」。',trimUse:'上傳這段影片',missingTracks:'請選擇含一個影像軌和一個音軌的影片。',compressUnavailable:'這部裝置無法準備影片。可再試一次、先用相簿壓縮、重新錄製，或改用影片連結。',compressOversize:'準備後仍超過 20 MB。請試用較小的影片，或改用影片連結。',prepared:'影片已準備好，正在開始上傳…',draftPolicy:'MP4／MOV，60–90 秒，原始檔最多 100 MB。系統會視需要自動壓縮，單支上傳上限 20 MB。超過 90 秒會先預覽前 90 秒。',preview:'上傳前預覽'},
 ne:{preparing:'यही उपकरणमा भिडियो तयार हुँदैछ',compressed:'कम्प्रेस गरेपछि',original:'मूल फाइल',unchanged:'मूल फाइल जस्ताको तस्तै राखियो',duration:'कम्तीमा ६० सेकेन्डको भिडियो छान्नुहोस्।',trimReady:'पूर्वावलोकनमा सुरुको ९० सेकेन्ड राखिएको छ। यो अंश ठीक भए अपलोड गर्नुहोस्।',trimUse:'यो अंश अपलोड गर्नुहोस्',missingTracks:'एउटा भिडियो ट्र्याक र एउटा अडियो ट्र्याक भएको फाइल छान्नुहोस्।',compressUnavailable:'यो उपकरणमा भिडियो तयार गर्न सकिएन। फेरि प्रयास गर्नुहोस्, फोटो एपमा कम्प्रेस गर्नुहोस्, पुनः रेकर्ड गर्नुहोस् वा भिडियोको लिङ्क राख्नुहोस्।',compressOversize:'तयार फाइल २० MB भन्दा ठूलो छ। सानो भिडियो छान्नुहोस् वा लिङ्क राख्नुहोस्।',prepared:'भिडियो तयार भयो। अपलोड सुरु हुँदैछ…',draftPolicy:'MP4 / MOV, ६०–९० सेकेन्ड। मूल फाइल बढीमा १०० MB हुन सक्छ। आवश्यक परे स्वतः कम्प्रेस हुन्छ र अपलोडको सीमा २० MB हो। लामो भिडियोको सुरुको ९० सेकेन्ड पहिले हेर्न सकिन्छ।',preview:'अपलोडअघि पूर्वावलोकन'}
};
for(const language of Object.keys(words))Object.assign(words[language],compressionWords[language]);
function t(key){const lang=document.documentElement.lang;return words[lang.startsWith('zh')?'zh':lang.startsWith('ne')?'ne':'en'][key];}
function el(tag,text,cls){const item=document.createElement(tag);if(text)item.textContent=text;if(cls)item.className=cls;return item;}
function error(code,status){const issue=new Error(code);issue.status=status;return issue;}
async function api(path,data,signal){
 const response=await fetch(base+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',signal,headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
 const result=await response.json().catch(()=>({}));if(!response.ok||result.ok!==true)throw error(result.error||'request_failed',response.status);return result;
}
function receiptRead(key){try{const data=JSON.parse(localStorage.getItem(key));return typeof data?.id==='string'&&/^[a-f0-9]{64}$/.test(data.fingerprint)?{id:data.id,fingerprint:data.fingerprint}:null;}catch{return null;}}
function receiptSave(key,value){try{if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);}catch{/* Upload still works when storage is unavailable. */}}
async function hash(buffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');}
async function fingerprint(file){const digest=await hash(await file.arrayBuffer());return hash(new TextEncoder().encode(JSON.stringify([file.name,file.size,file.type,file.lastModified,digest])));}
function slots(data){return Array.isArray(data.slots)?data.slots.filter((slot,index,all)=>Number.isInteger(slot.position)&&slot.position>=1&&slot.position<=5&&all.findIndex(other=>other.position===slot.position)===index):[];}
function player(container,url){
 if(!url)return;let safe;try{safe=new URL(url,location.origin);}catch{return;}
 if(safe.origin!==location.origin||safe.pathname!==base+'play')return;
 container.querySelector('video')?.remove();const video=el('video');video.controls=true;video.preload='none';video.playsInline=true;video.setAttribute('aria-label',t('play'));video.setAttribute('src',safe.pathname+safe.search);container.append(video);
}
function acknowledged(state){return [...state.received].reduce((total,index)=>total+Math.min(state.chunkBytes,state.file.size-index*state.chunkBytes),0);}
function progress(state,current=0){state.progress.max=state.file?.size||1;state.progress.value=state.file?Math.min(state.file.size,acknowledged(state)+current):0;}
function controls(state){
 const unavailable=!state.editable||state.busy||state.cancelling||!!state.readyId;
 state.input.disabled=unavailable||!!state.worker;
 state.start.disabled=unavailable||!!state.worker||(!state.file&&!state.sourceFile);
 if(state.maxUploadBytes){
  state.start.textContent=t(state.trimPending?'trimUse':'start');
  state.start.hidden=Boolean(state.busy||state.worker||state.readyId||(!state.file&&!state.sourceFile));
 }
 state.pause.disabled=!state.busy;
 state.cancel.disabled=state.cancelling||(!state.receipt&&!state.busy&&!state.readyId&&!state.worker&&!state.sourceFile);
}
function clearPreview(state){
 if(!state.previewUrl)return;
 state.previewVideo.removeAttribute('src');state.previewVideo.load();state.preview.hidden=true;
 URL.revokeObjectURL(state.previewUrl);state.previewUrl=null;
}
function stopPreparation(state){
 state.worker?.terminate();state.worker=null;
}
function showPreparedSize(state){
 if(!state.file||!state.sourceFile)return;
 const size=bytes=>new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:2}).format(bytes/1e6)+' MB';
 state.sizes.textContent=state.file.size===state.sourceFile.size?t('unchanged')+' · '+size(state.file.size):
  t('original')+' '+size(state.sourceFile.size)+' → '+t('compressed')+' '+size(state.file.size);
}
function prepareSelectedVideo(state){
 if(state.worker||!state.sourceFile)return;
 state.file=null;state.trimPending=false;clearPreview(state);state.sizes.textContent='';
 const file=state.sourceFile;
 if(!/\.(mp4|mov)$/i.test(file.name)||file.size<=0||file.size>state.maxBytes){uploadStatus(state,'invalid');controls(state);return;}
 let worker;
 try{worker=new Worker(new URL('demo-media-compression-worker.js',document.baseURI),{type:'module'});}
 catch{uploadStatus(state,'compressUnavailable');controls(state);return;}
 state.worker=worker;
 const failed=key=>{if(state.worker!==worker)return;stopPreparation(state);progress(state);uploadStatus(state,key);controls(state);};
 worker.onerror=()=>failed('compressUnavailable');
 worker.onmessage=({data})=>{
  if(state.worker!==worker)return;
  if(typeof data.progress==='number'){state.progress.value=Math.max(0,Math.min(1,data.progress));return;}
  if(data.error){failed(data.error);return;}
  if(!(data.file instanceof File)||data.file.size>state.maxUploadBytes){failed('compressOversize');return;}
  stopPreparation(state);state.file=data.file;state.trimPending=data.trimmed===true;
  if(state.trimPending){
   state.previewUrl=URL.createObjectURL(data.file);
   state.previewVideo.src=state.previewUrl;state.preview.hidden=false;
  }
  showPreparedSize(state);progress(state);
  uploadStatus(state,state.trimPending?'trimReady':navigator.onLine===false?'offline':'prepared');controls(state);
  if(!state.trimPending&&state.useFile&&state.root.isConnected&&navigator.onLine!==false)void upload(state);
 };
 state.progress.max=1;state.progress.value=0;uploadStatus(state,'preparing');controls(state);
 worker.postMessage({file,maxBytes:state.maxUploadBytes});
}
function uploadStatus(state,key){state.status.dataset.uploadMessage=key;state.status.textContent=t(key);}
function pause(state,message='paused'){state.operation=(state.operation||0)+1;state.paused=true;state.controller?.abort();state.xhr?.abort();state.busy=false;progress(state);uploadStatus(state,message);controls(state);}
function chunk(state,index){return new Promise((resolve,reject)=>{
 const xhr=new XMLHttpRequest();state.xhr=xhr;xhr.open('POST',base+'chunk?'+new URLSearchParams({id:state.receipt.id,index}));xhr.setRequestHeader('Content-Type','application/octet-stream');xhr.timeout=60000;
 xhr.upload.onprogress=event=>{if(!state.paused)progress(state,event.loaded);};
 xhr.onload=()=>{state.xhr=null;let data;try{data=JSON.parse(xhr.responseText);}catch{}if(xhr.status>=200&&xhr.status<300&&data?.ok===true)resolve();else reject(error(data?.error||'chunk_failed',xhr.status));};
 xhr.onerror=xhr.ontimeout=()=>{state.xhr=null;reject(error('network_failed',0));};xhr.onabort=()=>{state.xhr=null;reject(error('aborted',0));};
 const start=index*state.chunkBytes;xhr.send(state.file.slice(start,Math.min(start+state.chunkBytes,state.file.size)));
 });}
async function sendChunk(state,index){
 const signal=state.controller.signal;
 for(let attempt=0;;attempt++){
  if(signal.aborted||state.paused||!state.root.isConnected)throw error('aborted');
  try{return await chunk(state,index);}catch(issue){
   if(signal.aborted||state.paused||navigator.onLine===false||attempt>=2||(issue.status&&issue.status<500))throw issue;
   uploadStatus(state,'retry');
   await new Promise((resolve,reject)=>{const timer=setTimeout(resolve,500*(attempt+1));signal.addEventListener('abort',()=>{clearTimeout(timer);reject(error('aborted'));},{once:true});});
  }
 }
}
async function upload(state){
 if(state.busy||!state.file||!state.editable)return;state.trimPending=false;state.busy=true;state.paused=false;state.controller=new AbortController();controls(state);
 const operation=state.operation=(state.operation||0)+1,signal=state.controller.signal;
 try{
  if(!/\.(mp4|mov)$/i.test(state.file.name)||state.file.size<=0||state.file.size>state.maxBytes)throw error('invalid');
  const selected=await fingerprint(state.file);if(signal.aborted)return;
  if(state.receipt&&selected!==state.receipt.fingerprint)throw error('same');
  const listing=await api('list?'+new URLSearchParams({application_id:state.application}),undefined,state.controller.signal);
  if(listing.enabled!==true||listing.editable!==true||!slots(listing).some(slot=>slot.position===state.position))throw error('unavailable',409);
  let intent;
  if(state.receipt)intent=await api('status?'+new URLSearchParams({id:state.receipt.id}),undefined,state.controller.signal);
  else{
   const contentType=['video/mp4','video/quicktime'].includes(state.file.type)?state.file.type:/\.mov$/i.test(state.file.name)?'video/quicktime':'video/mp4';
   intent=await api('intents',{application_id:state.application,slot:state.position,expectedVersion:listing.version,bytes:state.file.size,contentType},state.controller.signal);
   state.receipt={id:intent.id,fingerprint:selected};receiptSave(state.key,state.receipt);controls(state);
  }
  const expires=typeof intent.expires_at==='number'?intent.expires_at:Date.parse(intent.expires_at);
  if(intent.status==='rejected')throw error('rejected');
  if(['expired','cancelled'].includes(intent.status)||(!Number.isFinite(expires)||expires<Date.now())&&intent.status!=='ready')throw error('expired');
  if(intent.bytes!==state.file.size||!Number.isInteger(intent.chunkBytes)||intent.chunkBytes<1||intent.chunkBytes>1048576)throw error('unavailable');
  state.chunkBytes=intent.chunkBytes;const count=Math.ceil(state.file.size/state.chunkBytes);
  state.received=new Set((intent.received||[]).filter(index=>Number.isInteger(index)&&index>=0&&index<count));progress(state);
  for(let index=0;index<count;index++){
   if(state.received.has(index))continue;uploadStatus(state,'uploading');await sendChunk(state,index);if(signal.aborted)return;state.received.add(index);progress(state);
  }
  if(signal.aborted)return;uploadStatus(state,'validating');
  const complete=await api('complete',{id:state.receipt.id},state.controller.signal);
  if(state.draft&&complete.status!=='ready')throw error('request_failed');
  if(state.draft)state.readyId=complete.id;
  clearPreview(state);
  receiptSave(state.key,null);state.receipt=null;uploadStatus(state,state.draft?'draftDone':'done');player(state.root,complete.play_url);
 }catch(issue){
  if(operation===state.operation&&!state.paused){
   const locked=[401,403].includes(issue.status)||['entry_locked','version_conflict','unavailable'].includes(issue.message);
   if(locked)for(const item of states)if(item.application===state.application){item.editable=false;controls(item);}
   uploadStatus(state,['invalid','same','expired','rejected'].includes(issue.message)?issue.message:issue.status===410?'expired':issue.status===422?'rejected':issue.message==='inspection_in_progress'?'checking':locked||issue.status===404?'unavailable':navigator.onLine===false?'offline':'failed');progress(state);
  }
 }finally{if(operation===state.operation){state.busy=false;controls(state);}}
}
async function cancel(state){
 if(state.cancelling)return;stopPreparation(state);pause(state);state.cancelling=true;controls(state);
 try{
  const id=state.readyId||state.receipt?.id;
  if(id)await api('cancel',{id});
  receiptSave(state.key,null);state.receipt=null;state.readyId=null;state.file=null;state.sourceFile=null;state.trimPending=false;clearPreview(state);if(state.sizes)state.sizes.textContent='';state.input.value='';state.received.clear();progress(state);uploadStatus(state,'cancelled');
 }
 catch{uploadStatus(state,'failed');}finally{state.cancelling=false;controls(state);}
}
async function mountMember(container,application){
 if(!local||!container||container.querySelector('.demo-media'))return;
 let data;try{data=await api('list?'+new URLSearchParams({application_id:application}));}catch{return;}
 if(data.enabled!==true||!container.isConnected)return;
 const panel=el('section',null,'demo-media');panel.append(el('h3',t('title')),el('p',t('policy'),'minor'));
 if(!data.editable)panel.append(el('p',t('locked'),'notice'));
 for(const slot of slots(data))panel.append((await buildSlot({...data,application_id:application},slot)).root);
 if(container.isConnected)container.append(panel);
}
async function buildSlot(data,slot,draft=false){
  const application=data.application_id;
  const key='ghv_demo_media_v1_'+(await hash(new TextEncoder().encode(application+':'+slot.position))).slice(0,24);
  const root=el('section',null,'demo-media-slot');root.dataset.songPosition=slot.position;
  const compress=draft&&Number.isSafeInteger(data.maxUploadBytes);
  const policy=el('p',t(compress?'draftPolicy':'policy'),'minor');
  if(draft)root.append(policy);
  else{root.append(el('h4',slot.position+' · '+slot.song_title));player(root,slot.play_url);}

  const label=el('label',t('choose'));const input=el('input');input.type='file';input.accept='.mp4,.mov,video/mp4,video/quicktime';label.append(input);root.append(label);
  const bar=el('progress',null,'demo-media-progress');bar.max=1;bar.value=0;bar.setAttribute('aria-label',t('uploading'));root.append(bar);
  const actions=el('div',null,'demo-media-actions');
  const buttons=['start','pause','cancel'].map(name=>{const button=el('button',t(name),'btn btn-soft demo-media-'+name);button.type='button';actions.append(button);return button;});root.append(actions);
  const status=el('p',null,'demo-media-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);
  const state={root,application,draft,maxUploadBytes:compress?data.maxUploadBytes:null,position:slot.position,key,input,progress:bar,start:buttons[0],pause:buttons[1],cancel:buttons[2],status,editable:data.editable===true,maxBytes:Math.min(data.maxBytes||100000000,100000000),chunkBytes:data.chunkBytes||1048576,received:new Set(),receipt:slot.ready_id?null:receiptRead(key),readyId:slot.ready_id,busy:false,file:null};
  if(slot.ready_id)receiptSave(key,null);
  if(compress){
   state.sizes=el('p',null,'demo-media-sizes');state.sizes.setAttribute('role','status');
   state.preview=el('section',null,'demo-media-preview');state.preview.hidden=true;
   state.previewTitle=el('h4',t('preview'));state.previewVideo=el('video');
   state.previewVideo.controls=true;state.previewVideo.playsInline=true;state.previewVideo.preload='metadata';state.previewVideo.disablePictureInPicture=true;
   state.preview.append(state.previewTitle,state.previewVideo);input.closest('label').after(state.sizes,state.preview);
  }
  uploadStatus(state,state.readyId?'draftDone':state.receipt?'reselect':'ready');
  state.relocalize=()=>{
   policy.textContent=t(compress?'draftPolicy':'policy');label.firstChild.textContent=t('choose');
   if(compress){state.previewTitle.textContent=t('preview');showPreparedSize(state);}bar.setAttribute('aria-label',t('uploading'));
   ['start','pause','cancel'].forEach((name,index)=>{buttons[index].textContent=t(name);});controls(state);
   uploadStatus(state,status.dataset.uploadMessage);
  };
  input.onchange=()=>{
   if(compress){state.sourceFile=input.files[0]||null;prepareSelectedVideo(state);}
   else{state.file=input.files[0]||null;controls(state);}
  };
  buttons[0].onclick=()=>state.file?upload(state):prepareSelectedVideo(state);buttons[1].onclick=()=>pause(state);buttons[2].onclick=()=>cancel(state);states.add(state);controls(state);
  return state;
}
async function mountDraft(form,reveal){
 if(!local||!form||draftForms.has(form))return;
 const mounting=[];
 draftForms.set(form,mounting);
 let data;try{data=await api('draft',{});}catch{if(draftForms.get(form)===mounting)draftForms.delete(form);return;}
 if(draftForms.get(form)!==mounting)return;
 if(!form.isConnected||form.closest('[hidden]')){draftForms.delete(form);return;}
 const fields=await Promise.all(slots(data).map(slot=>buildSlot(data,slot,true)));
 if(draftForms.get(form)!==mounting||form.closest('[hidden]'))return;
 for(const state of fields){
  const name=state.position===1?'demo_url':'demo_'+state.position+'_url';
  const url=form.elements.namedItem(name),label=url.closest('label');
  const panel=el('section',null,'demo-media demo-draft-source full');
  const actions=el('div',null,'demo-media-actions'),link=el('button',t('link'),'btn btn-soft'),file=el('button',t('file'),'btn btn-soft');
  for(const button of [link,file])button.type='button';
  actions.append(link,file);panel.append(actions,state.root);label.before(panel);
  const relocalize=state.relocalize;
  state.relocalize=()=>{
   relocalize();link.textContent=t('link');file.textContent=t('file');
   const help=panel.querySelector('.demo-draft-help');if(help)help.textContent=t('chooseSource');
  };
  if(state.position===1)panel.prepend(el('p',t('chooseSource'),'minor demo-draft-help'));
  state.setMode=useFile=>{
   if(!useFile&&state.busy)pause(state);
   if(!useFile&&state.worker){stopPreparation(state);uploadStatus(state,'paused');controls(state);}
   state.useFile=useFile;
   const inactive=label.closest('fieldset[hidden]')!==null;
   url.disabled=useFile;url.required=!useFile&&!inactive;label.hidden=useFile;state.root.hidden=!useFile;
   link.setAttribute('aria-pressed',String(!useFile));file.setAttribute('aria-pressed',String(useFile));
  };
  link.onclick=()=>state.setMode(false);file.onclick=()=>state.setMode(true);
  if(state.readyId||state.receipt)reveal(state.position);
  state.setMode(Boolean(state.readyId||state.receipt));
 }
 draftForms.set(form,fields);
}
function draftForSubmit(form,count){
 const fields=(draftForms.get(form)||[]).slice(0,count);
 const uploads=fields.map(state=>state.useFile?state.readyId:null);
 if(fields.some(state=>state.useFile&&(!state.readyId||state.busy||state.cancelling)))return {wait:t('draftWait')};
 return uploads.some(Boolean)?{draft_id:fields[0].application,demo_media_intents:uploads}:null;
}
function removeDraftSlot(form,position){
 const state=(draftForms.get(form)||[]).find(item=>item.position===position);
 if(!state)return;
 state.setMode(false);
 if(state.readyId||state.receipt||state.busy||state.sourceFile)void cancel(state);
}
function clearDraft(form,submitted=false){
 const fields=draftForms.get(form);
 if(!fields)return false;
 draftForms.delete(form);
 for(const state of fields){
  state.setMode(false);stopPreparation(state);clearPreview(state);
  state.root.closest('.demo-draft-source')?.remove();
  if(submitted)receiptSave(state.key,null);
 }
 return true;
}
async function mountStaff(container,application,position){
 if(!local||!container)return;const anchor=document.createComment('local media view');container.append(anchor);
 let data;try{data=await api('list?'+new URLSearchParams({application_id:application}));}catch{anchor.remove();return;}
 const current=anchor.isConnected;anchor.remove();
 if(data.enabled!==true||!current)return;const slot=slots(data).find(item=>item.position===Number(position));if(!slot?.has_upload)return;
 const panel=el('section',null,'demo-media');panel.append(el('h3',t('play')));player(panel,slot.play_url);if(panel.querySelector('video'))container.append(panel);
}
window.GHVDemoMedia=Object.freeze({mountMember,mountStaff,mountDraft,draftForSubmit,removeDraftSlot,clearDraft,draftRetry:()=>t('draftRetry')});
if(local){window.addEventListener('ghv:languagechange',()=>{for(const state of states)if(state.draft)state.relocalize();});window.addEventListener('offline',()=>{for(const state of states)if(state.busy)pause(state,'offline');});new MutationObserver(()=>{for(const state of states)if(!state.root.isConnected){if(state.busy)pause(state);stopPreparation(state);clearPreview(state);states.delete(state);}}).observe(document.documentElement,{childList:true,subtree:true});}
})();
