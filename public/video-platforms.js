import {validVideoEntryLink} from './performance-link.js';

// Recognize link syntax; build previews only from fixed provider origins and validated media IDs. Never certify playback.
export function videoPlatform(value){
 if(!validVideoEntryLink(value))return null;
 const host=new URL(value).hostname.toLowerCase();
 const domain=name=>host===name||host.endsWith('.'+name);
 if(domain('youtube.com')||domain('youtu.be'))return 'youtube';
 if(domain('tiktok.com'))return 'tiktok';
 if(domain('instagram.com'))return 'instagram';
 if(domain('facebook.com')||domain('fb.watch')||domain('fb.com'))return 'facebook';
 if(host==='drive.google.com')return 'other'; // legacy links remain playable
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
  if(platform==='instagram'&&['instagram.com','www.instagram.com','m.instagram.com'].includes(host)&&p.length===2&&['reel','p','tv'].includes(p[0])&&/^[A-Za-z0-9_-]{1,64}$/.test(p[1]))return result('https://www.instagram.com/'+p[0]+'/'+p[1]+'/embed/','portrait');
  if(platform==='tiktok'&&['tiktok.com','www.tiktok.com','m.tiktok.com'].includes(host)&&p.length===3&&/^@[A-Za-z0-9_.-]+$/.test(p[0])&&p[1]==='video'&&/^\d{5,25}$/.test(p[2]))return result('https://www.tiktok.com/player/v1/'+p[2]+'?autoplay=0','portrait');
  if(platform==='facebook'&&['facebook.com','www.facebook.com','m.facebook.com'].includes(host)){
   let id=null,kind='watch';
   if(p.length===2&&p[0]==='reel'){id=p[1];kind='reel'}
   else if(p.length===3&&p[1]==='videos')id=p[2];
   else if(p.length===1&&['watch','video.php'].includes(p[0]))id=u.searchParams.get('v');
   if(id&&/^\d{1,25}$/.test(id)){const url=kind==='reel'?'https://www.facebook.com/reel/'+id+'/':'https://www.facebook.com/watch/?v='+id;return result('https://www.facebook.com/plugins/video.php?'+new URLSearchParams({href:url,show_text:'false',autoplay:'false'}),kind==='reel'?'portrait':'wide')}
  }
  return null;
 }
const previewCopy={
 en:{title:'Video preview (optional)',hint:'Preview is provided by the original platform. If it does not play here, open the original video and check that judges can watch without signing in. Preview is not required to submit.',fallback:'This link cannot be previewed here. Open the original video to check playback. Confirm a valid link before submitting.'},
 zh:{title:'影片預覽（選用）',hint:'播放器由原影片平台提供。若無法在此播放，請開啟原影片，確認評審不須登入即可觀看。不預覽也可送出報名。',fallback:'這個連結暫不支援站內預覽，請開啟原影片試播；確認有效連結後即可送出報名。'},
 ne:{title:'भिडियो पूर्वावलोकन (ऐच्छिक)',hint:'प्लेयर मूल प्लेटफर्मबाट आउँछ। यहाँ नचले मूल भिडियो खोलेर निर्णायकले लगइन बिना हेर्न सक्छन् कि जाँच्नुहोस्। दर्ताका लागि पूर्वावलोकन अनिवार्य छैन।',fallback:'यो लिङ्क यहाँ हेर्न मिल्दैन। मूल भिडियो खोलेर जाँच्नुहोस्। मान्य लिङ्क पुष्टि गरेपछि दर्ता पठाउन सक्नुहुन्छ।'}
};
const confirmationCopy={
 en:{action:'Confirm this video link',done:'Video link confirmed',hint:'Confirm this link before continuing registration.',status:'Video link confirmed for this form. You can continue registration; playback not checked.'},
 zh:{action:'確認使用此影片連結',done:'已確認影片連結',hint:'請先確認要使用這個連結，再繼續報名。',status:'已確認使用此影片連結，可以繼續報名；尚未驗證實際播放。'},
 ne:{action:'यो भिडियो लिङ्क पुष्टि गर्नुहोस्',done:'भिडियो लिङ्क पुष्टि भयो',hint:'दर्ता जारी राख्न यो भिडियो लिङ्क पुष्टि गर्नुहोस्।',status:'यस फारामका लागि भिडियो लिङ्क पुष्टि भयो। दर्ता जारी राख्न सक्नुहुन्छ; भिडियो चलेको जाँचिएको छैन।'}
};
const copy={
 en:{open:'Open video to test playback',
  access:'Public posting is not required. Anyone with the link may watch. Test in a private window: the video must play without signing in, entering a password or requesting access.',
  format:'Link format accepted; playback not checked.',invalid:'Paste the HTTPS share link for one video. Channel, profile and folder links cannot be submitted.',
  help:{youtube:'Choose Unlisted, not Public. Copy the video share link, not a channel link. Anyone with the link may watch.',
   tiktok:'If your video is already public, copy its link. For a less public option, use an existing YouTube Unlisted link.',
   facebook:'If your video is already public, copy its link. If playback requires sign-in, or you prefer not to post publicly, use an existing YouTube Unlisted link.',
   instagram:'Copy the link to one public singing Reel or video post, not your profile. If it asks viewers to sign in, use an existing YouTube Unlisted link instead.',
   other:'Paste the share link to one video. Vimeo, Dropbox and OneDrive are examples.'}},
 zh:{open:'開啟影片試播',
  access:'不需公開發布，任何取得連結的人仍可觀看。送出前請用無痕視窗試播，確認無須登入、輸入密碼或申請權限。',
  format:'連結格式可用；尚未驗證實際播放。',invalid:'請貼上單支影片的 HTTPS 分享連結。若貼到頻道、個人頁或資料夾，請先打開影片，再複製連結。',
  help:{youtube:'YouTube 請選「不公開」，不要選「公開」。複製單支影片連結，不要貼頻道首頁。任何取得連結的人仍可觀看。',
   tiktok:'若 TikTok 影片已公開，可複製單支影片連結。不想公開時，改用 既有 YouTube 不公開影片。',
   facebook:'若 Facebook 影片已公開，可複製單支影片連結。若播放需要登入，或不想公開發布，請改用 既有 YouTube 不公開影片。',
   instagram:'複製單支公開演唱 Reel 或影片貼文連結，不要貼個人首頁。若觀看時要求登入，請改用 既有 YouTube 不公開影片。',
   other:'Vimeo、Dropbox、OneDrive 等皆可。請貼單支影片的分享連結。'}},
 ne:{open:'भिडियो खोलेर चलाउनुहोस्',
  access:'भिडियो सार्वजनिक गर्न आवश्यक छैन। लिङ्क पाउने जोसुकैले हेर्न सक्छन्। निजी ब्राउजरमा लगइन, पासवर्ड वा पहुँचको अनुमति बिना भिडियो चल्छ कि जाँच्नुहोस्।',
  format:'लिङ्कको ढाँचा ठीक छ; भिडियो चलेको जाँचिएको छैन।',invalid:'एउटा भिडियोको HTTPS साझा लिङ्क टाँस्नुहोस्। च्यानल, प्रोफाइल वा फोल्डरको लिङ्क नदिनुहोस्।',
  help:{youtube:'YouTube मा Public होइन, Unlisted छान्नुहोस्। च्यानल होइन, एउटा भिडियोको लिङ्क राख्नुहोस्। लिङ्क पाउने जोसुकैले हेर्न सक्छन्।',
   tiktok:'TikTok भिडियो पहिले नै सार्वजनिक छ भने त्यसको लिङ्क कपी गर्नुहोस्। सार्वजनिक गर्न नचाहेमा पहिलेको YouTube Unlisted लिङ्क प्रयोग गर्नुहोस्।',
   facebook:'Facebook भिडियो पहिले नै सार्वजनिक छ भने लिङ्क कपी गर्नुहोस्। हेर्न लगइन चाहिन्छ वा सार्वजनिक गर्न चाहनुहुन्न भने पहिलेको YouTube Unlisted लिङ्क प्रयोग गर्नुहोस्。',
   instagram:'एउटा सार्वजनिक गायन Reel वा भिडियो पोस्टको लिङ्क कपि गर्नुहोस्, आफ्नो प्रोफाइलको होइन। हेर्न लगइन चाहिन्छ भने पहिलेको YouTube Unlisted लिङ्क प्रयोग गर्नुहोस्।',
   other:'Vimeo, Dropbox, OneDrive जस्ता प्लेटफर्म पनि प्रयोग गर्न सक्नुहुन्छ। एउटा भिडियोको साझा लिङ्क टाँस्नुहोस्।'}}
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
  const lang=language(),t=copy[lang],pc=previewCopy[lang],cc=confirmationCopy[lang],value=s.input.value.trim();
  const inactive=s.input.matches(':disabled')||!!s.input.closest('label[hidden],fieldset[hidden]');
  if(s.confirmedValue!==value||inactive)s.confirmedValue=null;
  // Hiding the wizard step is not the same as deselecting a video source.
  const needsConfirmation=s.input.form?.id==='application-form'&&!inactive&&!!value&&!!videoPlatform(value)&&s.confirmedValue!==value;
  const position=s.input.name==='demo_url'?1:Number(s.input.name.match(/^demo_(\d+)_url$/)?.[1]||1);
  const invalidEntry=!inactive&&value&&!videoPlatform(value);
  s.input.setCustomValidity(invalidEntry?t.invalid:needsConfirmation?({en:'Please confirm the video link for Demo '+position+'.',zh:'請先確認第 '+position+' 部影片的連結。',ne:'कृपया भिडियो '+position+' को लिङ्क पुष्टि गर्नुहोस्।'}[lang]):'');
  const disabled=inactive||!!s.input.closest('[hidden]');
  const platform=disabled?null:videoPlatform(value);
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
  text(s.status,!value||disabled?'':platform?(confirmed?cc.status:t.format):t.invalid);
  text(s.open,t.open);
  text(s.title,spec?pc.title:'');
  text(s.note,spec?pc.hint:pc.fallback);
  text(s.help,platform?t.help[platform]:'');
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
  const state={input,box,status,open,preview,title,frame,note,help,access,confirmBox,confirm,confirmHint,confirmedValue:null};states.add(state);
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
 window.addEventListener('ghv:languagechange',refresh);document.addEventListener('reset',event=>{for(const state of states)if(state.input.form===event.target)state.confirmedValue=null;queueMicrotask(refresh)});scan();
}
