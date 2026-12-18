import {validVideoEntryLink} from './performance-link.js';

// Recognize link syntax; build previews only from fixed provider origins and validated media IDs. Never certify playback.
export function extractSharedVideoUrl(raw){
 const text=String(raw||'').trim();
 if(!text)return {url:'',extracted:false};
 if(validVideoEntryLink(text))return {url:text,extracted:false};
 const matches=text.match(new RegExp('https:'+'//[^\\s<>"\'()]+','gi'))||[];
 const valid=[];
 for(const m of matches){
  const cleaned=m.replace(/[.,!?;:)\]}，。！？、；：】》]+$/,'');
  if(validVideoEntryLink(cleaned)&&!valid.includes(cleaned))valid.push(cleaned);
 }
 if(valid.length===1)return {url:valid[0],extracted:true};
 return {url:text,extracted:false};
}

function googleDriveFileId(u){
 if(u.hostname.toLowerCase()!=='drive.google.com')return null;
 const path=u.pathname.replace(/\/+$/,'');
 const m=path.match(/^\/file\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{10,128})(?:\/view|\/preview)?$/);
 if(m)return m[1];
 if(path==='/open'){
  const id=u.searchParams.get('id')||'';
  if(/^[A-Za-z0-9_-]{10,128}$/.test(id))return id;
 }
 return null;
}

export function videoPlatform(value){
 if(!validVideoEntryLink(value))return null;
 const host=new URL(value).hostname.toLowerCase();
 const domain=name=>host===name||host.endsWith('.'+name);
 if(domain('youtube.com')||domain('youtu.be'))return 'youtube';
 if(domain('tiktok.com'))return 'tiktok';
 if(domain('instagram.com'))return 'instagram';
 if(domain('facebook.com')||domain('fb.watch')||domain('fb.com'))return 'facebook';
 if(host==='drive.google.com')return 'other'; // legacy platform key retained; dedicated Drive guidance & preview applied below
 return 'other';
}

 // No arbitrary URLs, redirects, server-side fetching, third-party scripts, or profile embeds.
 export function videoPreview(value){
  const platform=videoPlatform(value);if(!platform)return null;
  const u=new URL(value),host=u.hostname.toLowerCase(),p=u.pathname.split('/').filter(Boolean);
  const result=(src,shape='wide')=>({src,shape});
  if(platform==='youtube'&&['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(host)){
   const id=host==='youtu.be'&&p.length===1?p[0]:p.length===1&&p[0]==='watch'?u.searchParams.get('v'):p.length===2&&['shorts','embed','live'].includes(p[0])?p[1]:null;
   if(id&&/^[A-Za-z0-9_-]{11}$/.test(id))return result('https://www.youtube-nocookie.com/embed/'+id);
  }
  if(platform==='instagram'&&['instagram.com','www.instagram.com','m.instagram.com'].includes(host)&&p.length===2&&['reel','reels','p','tv'].includes(p[0])&&/^[A-Za-z0-9_-]{1,64}$/.test(p[1])){
   const kind=p[0]==='reels'?'reel':p[0];
   return result('https://www.instagram.com/'+kind+'/'+p[1]+'/embed/','portrait');
  }
  if(platform==='tiktok'&&['tiktok.com','www.tiktok.com','m.tiktok.com'].includes(host)&&p.length===3&&/^@[A-Za-z0-9_.-]+$/.test(p[0])&&p[1]==='video'&&/^\d{5,25}$/.test(p[2]))return result('https://www.tiktok.com/player/v1/'+p[2]+'?autoplay=0','portrait');
  if(platform==='facebook'&&['facebook.com','www.facebook.com','m.facebook.com'].includes(host)){
   let id=null,kind='watch';
   if(p.length===2&&p[0]==='reel'){id=p[1];kind='reel'}
   else if(p.length===3&&p[1]==='videos')id=p[2];
   else if(p.length===1&&['watch','video.php'].includes(p[0]))id=u.searchParams.get('v');
   if(id&&/^\d{1,25}$/.test(id)){const url=kind==='reel'?'https://www.facebook.com/reel/'+id+'/':'https://www.facebook.com/watch/?v='+id;return result('https://www.facebook.com/plugins/video.php?'+new URLSearchParams({href:url,show_text:'false',autoplay:'false'}),kind==='reel'?'portrait':'wide')}
  }
  const driveId=googleDriveFileId(u);
  if(driveId)return result('https://drive.google.com/file/d/'+driveId+'/preview','wide');
  return null;
 }
const previewCopy={
 en:{title:'Video preview (optional)',hint:'Preview is provided by the original platform. If it asks to sign in or fails here, check that sharing is set to Public or Anyone with the link (Unlisted) so judges can open it without signing in.',fallback:'This link cannot be previewed here. Open the original video to check playback and confirm anyone with the link can watch without signing in.'},
 zh:{title:'影片預覽（選用）',hint:'播放器由原影片平台提供。若這裡顯示需要登入或無法播放，請務必改為「公開」或「知道連結的任何人皆可觀看」，確保評審免登入即可開啟。',fallback:'這個連結暫不支援站內預覽，請點擊開啟原影片試播，確認已開放公開或免登入觀看後再送出。'},
 ne:{title:'भिडियो पूर्वावलोकन (ऐच्छिक)',hint:'प्लेयर मूल प्लेटफर्मबाट आउँछ। यहाँ लगइन माग्यो वा चलेन भने भिडियो सार्वजनिक वा लिङ्क पाउने जोसुकैले हेर्न मिल्ने बनाउनुहोस्।',fallback:'यो लिङ्क यहाँ हेर्न मिल्दैन। मूल भिडियो खोलेर लगइन बिना चल्छ कि जाँच्नुहोस्।'}
};
const confirmationCopy={
 en:{action:'Confirm this video link',done:'Video link confirmed',hint:'Confirm a valid link (Public / Anyone with the link) before continuing. Unopenable links will receive a 48-hour resubmission email.',status:'Video link confirmed for this form. You can continue registration; playback not checked.'},
 zh:{action:'確認使用此影片連結',done:'已確認影片連結',hint:'繼續前請確認影片已設為公開／知道連結即可觀看，否則將回信通知 48 小時補件。',status:'已確認使用此影片連結，可以繼續報名；尚未驗證實際播放。'},
 ne:{action:'यो भिडियो लिङ्क पुष्टि गर्नुहोस्',done:'भिडियो लिङ्क पुष्टि भयो',hint:'अगाडि बढ्नुअघि भिडियो सार्वजनिक वा लिङ्क हुने सबैले हेर्न मिल्ने पुष्टि गर्नुहोस्; नखुलेमा ४८ घण्टाभित्र सच्याउन इमेल पठाइनेछ।',status:'यस फारामका लागि भिडियो लिङ्क पुष्टि भयो। दर्ता जारी राख्न सक्नुहुन्छ; भिडियो चलेको जाँचिएको छैन।'}
};
const copy={
 en:{open:'Open video to test playback',
  extracted:'Cleaned shared text and extracted the video link automatically.',
  access:'⚠️ Your video must be Public or Anyone with the link can view (Unlisted — never Private). Test in a private window: the video must play without signing in, entering a password or requesting access. If organizers or judges cannot open it, we will email you to resubmit within 48 hours.',
  format:'Link format accepted; playback not checked.',invalid:'Paste the HTTPS share link for one video. Channel, profile and folder links cannot be submitted.',
  help:{youtube:'Set YouTube to Public or Unlisted (never Private). Copy the single video link, not a channel link. Anyone with the link must be able to watch without signing in.',
   gdrive:'⚠️ Google Drive: You MUST change sharing to “Anyone with the link → Viewer” (never Restricted). If organizers see “Request access”, we will email you to resubmit within 48 hours.',
   tiktok:'Set your TikTok video to Public and copy the single video link. If you prefer not to post publicly, use an Unlisted YouTube link or open-access Google Drive link.',
   facebook:'Set your Facebook video to Public and copy the single video link. If playback requires sign-in, or you prefer not to post publicly, use an Unlisted YouTube link.',
   instagram:'Copy the link to one Public singing Reel or video post, not your profile. If it asks viewers to sign in, use an Unlisted YouTube link instead.',
   other:'Vimeo, Dropbox, OneDrive and similar hosts are accepted. Ensure the single-video link opens publicly without login or password.'}},
 zh:{open:'開啟影片試播',
  extracted:'已自動從分享文字中擷取乾淨的影片連結。',
  access:'⚠️ 影片務必開啟「公開」或「知道連結的任何人皆可觀看（不公開／Unlisted）」，切勿設為私人！送出前請用無痕視窗試播，確認無須登入、輸入密碼或申請權限；若主辦方與評審無法開啟觀看，我們將會回信通知您於 48 小時內補件。',
  format:'連結格式可用；尚未驗證實際播放。',invalid:'請貼上單支影片的 HTTPS 分享連結。若貼到頻道、個人頁或資料夾，請先打開影片，再複製連結。',
  help:{youtube:'YouTube 請設為「公開」或「不公開（Unlisted）」，切勿設為「私人」！複製單支影片連結（不要貼頻道首頁），確保任何取得連結的人都能直接觀看。',
   gdrive:'⚠️ Google Drive 務必把共用權限改為「知道連結的任何人皆可檢視」，切勿停留在「受限制」！若評審點開顯示需要申請權限，主辦方將會回信通知您補件。',
   tiktok:'TikTok 影片請設為公開並複製單支影片連結。若不想公開發布，請改用 YouTube 不公開連結或開放檢視的 Google Drive 連結。',
   facebook:'Facebook 影片請設為公開並複製單支影片連結。若播放需要登入，或不想公開發布，請改用 YouTube 不公開連結。',
   instagram:'請複製單支公開演唱 Reel 或影片貼文連結，不要貼個人首頁。若觀看時要求登入，請改用 YouTube 不公開連結。',
   other:'Vimeo、Dropbox、OneDrive 等皆可。請貼單支影片的公開分享連結，確保評審免登入可直接開啟。'}},
 ne:{open:'भिडियो खोलेर चलाउनुहोस्',
  extracted:'सेयर पाठबाट भिडियो लिङ्क स्वतः निकालियो।',
  access:'⚠️ भिडियो सार्वजनिक (Public) वा लिङ्क पाउने जोसुकैले हेर्न मिल्ने (Unlisted) हुनुपर्छ; निजी (Private) नराख्नुहोस्। निजी ब्राउजरमा लगइन, पासवर्ड वा पहुँचको अनुमति बिना भिडियो चल्छ कि जाँच्नुहोस्। आयोजक वा निर्णायकले खोल्न नसकेमा ४८ घण्टाभित्र सच्याउन इमेल पठाइनेछ।',
  format:'लिङ्कको ढाँचा ठीक छ; भिडियो चलेको जाँचिएको छैन।',invalid:'एउटा भिडियोको HTTPS साझा लिङ्क टाँस्नुहोस्। च्यानल, प्रोफाइल वा फोल्डरको लिङ्क नदिनुहोस्।',
  help:{youtube:'YouTube मा Public वा Unlisted छान्नुहोस् (Private कहिल्यै नराख्नुहोस्)। च्यानल होइन, एउटा भिडियोको लिङ्क राख्नुहोस्।',
   gdrive:'⚠️ Google Drive मा सेयरिङ अनिवार्य रूपमा “Anyone with the link → Viewer” (लिङ्क हुने जोसुकैले हेर्न मिल्ने) बनाउनुहोस्। अनुमति मागेमा ४८ घण्टाभित्र सच्याउन इमेल पठाइनेछ।',
   tiktok:'TikTok भिडियो सार्वजनिक बनाएर एउटा भिडियोको लिङ्क कपी गर्नुहोस्। सार्वजनिक गर्न नचाहेमा YouTube Unlisted लिङ्क प्रयोग गर्नुहोस्।',
   facebook:'Facebook भिडियो सार्वजनिक बनाएर लिङ्क कपी गर्नुहोस्। हेर्न लगइन चाहिन्छ भने YouTube Unlisted लिङ्क प्रयोग गर्नुहोस्।',
   instagram:'एउटा सार्वजनिक गायन Reel वा भिडियो पोस्टको लिङ्क कपी गर्नुहोस्, प्रोफाइलको होइन। लगइन मागेमा YouTube Unlisted लिङ्क प्रयोग गर्नुहोस्।',
   other:'Vimeo, Dropbox, OneDrive जस्ता प्लेटफर्म पनि प्रयोग गर्न सक्नुहुन्छ। एउटा भिडियोको खुला साझा लिङ्क टाँस्नुहोस्।'}}
};

if(typeof document!=='undefined'){
 const guide=document.getElementById('phone-video-guide');
 if(guide)document.querySelector('.phone-video-guide-link')?.addEventListener('click',()=>{guide.open=true;});
 const states=new Set(),seen=new WeakSet();let sequence=0,scheduled=false;
 const language=()=>document.documentElement.lang.startsWith('zh')?'zh':document.documentElement.lang.startsWith('ne')?'ne':'en';
 const node=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el};
 const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 const hide=(el,value)=>{if(el.hidden!==value)el.hidden=value};

 function update(s){
  const lang=language(),t=copy[lang],pc=previewCopy[lang],cc=confirmationCopy[lang];
  const rawVal=s.input.value;
  const parsed=extractSharedVideoUrl(rawVal);
  if(parsed.extracted&&s.input.value!==parsed.url){
   s.input.value=parsed.url;
   s.wasExtracted=parsed.url;
  }else if(rawVal.trim()!==s.wasExtracted){
   s.wasExtracted='';
  }
  const value=s.input.value.trim();
  const inactive=s.input.matches(':disabled')||!!s.input.closest('label[hidden],fieldset[hidden]');
  if(s.confirmedValue!==value||inactive)s.confirmedValue=null;
  // Hiding the wizard step is not the same as deselecting a video source.
  const needsConfirmation=s.input.form?.id==='application-form'&&!inactive&&!!value&&!!videoPlatform(value)&&s.confirmedValue!==value;
  const position=s.input.name==='demo_url'?1:Number(s.input.name.match(/^demo_(\d+)_url$/)?.[1]||1);
  const invalidEntry=!inactive&&value&&!videoPlatform(value);
  s.input.setCustomValidity(invalidEntry?t.invalid:needsConfirmation?({en:'Please confirm the video link for Demo '+position+'.',zh:'請先確認第 '+position+' 部影片的連結。',ne:'कृपया भिडियो '+position+' को लिङ्क पुष्टि गर्नुहोस्।'}[lang]):'');
  const disabled=inactive||!!s.input.closest('[hidden]');
  const platform=disabled?null:videoPlatform(value);
  const isDrive=platform&&new URL(value).hostname.toLowerCase()==='drive.google.com';
  const spec=platform?videoPreview(value):null;
  hide(s.box,disabled||!value);
  hide(s.open,!platform);
  hide(s.preview,!platform);
  hide(s.help,!platform);
  hide(s.access,!platform);
  if(platform){
   if(s.open.getAttribute('href')!==value)s.open.href=value;
  }else if(s.open.hasAttribute('href'))s.open.removeAttribute('href');
  const confirmed=!!platform&&s.confirmedValue===value;
  hide(s.confirmBox,!platform);
  if(s.confirm.disabled!==confirmed)s.confirm.disabled=confirmed;
  text(s.confirm,confirmed?cc.done:cc.action);
  text(s.confirmHint,confirmed?'':cc.hint);
  hide(s.confirmHint,confirmed);
  if(s.status.dataset.confirmed!==String(confirmed))s.status.dataset.confirmed=String(confirmed);
  const statusBase=!value||disabled?'':platform?(confirmed?cc.status:t.format):t.invalid;
  text(s.status,s.wasExtracted&&value===s.wasExtracted&&platform&&!confirmed?t.extracted+' '+statusBase:statusBase);
  text(s.open,t.open);
  text(s.title,spec?pc.title:'');
  text(s.note,spec?pc.hint:pc.fallback);
  text(s.help,platform?(isDrive?t.help.gdrive:t.help[platform]):'');
  text(s.access,platform?t.access:'');
  s.frame.title=pc.title;
  hide(s.frame,!spec);
  if(spec){
   if(s.frame.dataset.shape!==spec.shape)s.frame.dataset.shape=spec.shape;
   if(s.frame.getAttribute('src')!==spec.src)s.frame.src=spec.src;
  }else if(s.frame.hasAttribute('src'))s.frame.removeAttribute('src');
 }

 function mount(input){
  if(seen.has(input))return;
  const original=input.closest('label');if(!original)return;
  seen.add(input);
  const box=node('div','video-platform-picker field full');
  const status=node('p','video-platform-status minor'),open=node('a','video-platform-open small-link');
  const preview=node('section','video-link-preview'),title=node('strong'),frame=node('iframe','video-link-frame'),note=node('p','minor');
  const help=node('p','video-platform-help minor'),access=node('p','video-platform-access');
  const confirmBox=node('div','video-link-confirm-box'),confirm=node('button','btn btn-primary video-link-confirm'),confirmHint=node('p','minor');
  confirm.type='button';confirmBox.append(confirm,confirmHint);confirmBox.hidden=true;
  status.id='video-link-status-'+(++sequence);
  input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),status.id].filter(Boolean).join(' '));
  status.setAttribute('role','status');
  open.target='_blank';open.rel='noopener noreferrer';open.referrerPolicy='no-referrer';
  frame.loading='lazy';frame.referrerPolicy='origin';frame.allow='encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
  preview.append(title,frame,note);
  box.append(status,preview,open,confirmBox,help,access);original.after(box);
  const state={input,box,status,open,preview,title,frame,note,help,access,confirmBox,confirm,confirmHint,confirmedValue:null,wasExtracted:''};states.add(state);
  confirm.addEventListener('click',()=>{const value=input.value.trim();if(input.matches(':disabled')||input.closest('[hidden]')||!videoPlatform(value))return;state.confirmedValue=value;update(state)});
  for(const event of ['input','change'])input.addEventListener(event,()=>update(state));
  update(state);
 }

 function scan(){
  scheduled=false;
  document.querySelectorAll('#application-form input[type=url],#member-edit-panel input[type=url]').forEach(input=>{
   if(input.name==='demo_url'||/^demo_\d+_url$/.test(input.name)||/^demo_edit_\d+_demo_url$/.test(input.name))mount(input);
  });
  for(const state of states)if(!state.input.isConnected){state.box.remove();states.delete(state)}
 }
 const refresh=()=>{for(const s of states)update(s)};
 // Programmatic draft recovery or a direct/link mode switch must also be checked before wizard validation.
 document.addEventListener('click',event=>{if(event.target.closest('[data-entry-next],button[type=submit],[data-entry-go]'))refresh()},true);
 document.addEventListener('submit',refresh,true);
 new MutationObserver(records=>{
  if(records.some(r=>r.type==='attributes'))refresh();
  if(!scheduled){scheduled=true;queueMicrotask(scan)}
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','disabled']});
 new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('ghv:languagechange',refresh);document.addEventListener('reset',event=>{for(const state of states)if(state.input.form===event.target){state.confirmedValue=null;state.wasExtracted='';}queueMicrotask(refresh)});scan();
}
