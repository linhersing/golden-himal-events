import {validPerformanceLink} from './performance-link.js';

// Recognize link syntax; build previews only from fixed provider origins and validated media IDs. Never certify playback.
export function videoPlatform(value){
 if(!validPerformanceLink(value))return null;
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
 en:{optional:'Platform selection is optional. We identify it from your link automatically.',title:'Video preview (optional)',hint:'Preview is provided by the original platform. If it does not play here, open the original video and check that judges can watch without signing in. Preview is not required to submit.',fallback:'This link cannot be previewed here. Open the original video to check playback. You can still submit a valid link.',format:'Link format accepted; playback not checked.'},
 zh:{optional:'平台不必選擇，貼上影片連結後會自動辨識，不影響報名。',title:'影片預覽（選用）',hint:'播放器由原影片平台提供。若無法在此播放，請開啟原影片，確認評審不須登入即可觀看。不預覽也可送出報名。',fallback:'這個連結暫不支援站內預覽，請開啟原影片試播；有效連結仍可送出報名。',format:'連結格式可用；尚未驗證實際播放。'},
 ne:{optional:'प्लेटफर्म छान्न अनिवार्य छैन। लिङ्कबाट स्वतः पहिचान हुन्छ।',title:'भिडियो पूर्वावलोकन (ऐच्छिक)',hint:'प्लेयर मूल प्लेटफर्मबाट आउँछ। यहाँ नचले मूल भिडियो खोलेर निर्णायकले लगइन बिना हेर्न सक्छन् कि जाँच्नुहोस्। दर्ताका लागि पूर्वावलोकन अनिवार्य छैन।',fallback:'यो लिङ्क यहाँ हेर्न मिल्दैन। मूल भिडियो खोलेर जाँच्नुहोस्। मान्य लिङ्क दर्तामा पठाउन सक्नुहुन्छ।',format:'लिङ्कको ढाँचा ठीक छ; भिडियो चलेको जाँचिएको छैन।'}
};
const copy={
 en:{label:'Video platform',auto:'Choose a platform (optional)',other:'Another video platform',open:'Open video to test playback',
  entryHelp:'Platform and sharing settings',access:'Public posting is not required. Anyone with the link may watch. Test in a private window: the video must play without signing in, entering a password or requesting access.',
  waiting:'Paste the link to one singing video.',format:'Link format accepted; playback not checked.',invalid:'Use a public HTTPS video link.',
  help:{auto:'Temporary alternative while direct upload is being prepared: paste an existing video share link.',
   youtube:'Choose Unlisted, not Public. Copy the video share link, not a channel link. Anyone with the link may watch.',
   tiktok:'If your video is already public, copy its link. For a less public option, use an existing YouTube Unlisted link.',
   facebook:'If your video is already public, copy its link. If playback requires sign-in, or you prefer not to post publicly, use an existing YouTube Unlisted link.',
   instagram:'Copy the link to one public singing Reel or video post, not your profile. If it asks viewers to sign in, use an existing YouTube Unlisted link instead.',
   other:'Paste the share link to one video. Vimeo, Dropbox and OneDrive are examples.'}},
 zh:{label:'影片平台',auto:'選擇影片平台（選填）',other:'其他影片平台',open:'開啟影片試播',
  entryHelp:'影片平台與分享設定',access:'不需公開發布，任何取得連結的人仍可觀看。送出前請用無痕視窗試播，確認無須登入、輸入密碼或申請權限。',
  waiting:'請貼上單支演唱影片的分享連結。',format:'連結格式可用；尚未驗證實際播放。',invalid:'請使用公開的 HTTPS 影片連結。',
  help:{auto:'直傳準備期間的暫時備援：貼上既有影片分享連結。',
   youtube:'YouTube 請選「不公開」，不要選「公開」。複製單支影片連結，不要貼頻道首頁。任何取得連結的人仍可觀看。',
   tiktok:'若 TikTok 影片已公開，可複製單支影片連結。不想公開時，改用 既有 YouTube 不公開影片。',
   facebook:'若 Facebook 影片已公開，可複製單支影片連結。若播放需要登入，或不想公開發布，請改用 既有 YouTube 不公開影片。',
   instagram:'複製單支公開演唱 Reel 或影片貼文連結，不要貼個人首頁。若觀看時要求登入，請改用 既有 YouTube 不公開影片。',
   other:'Vimeo、Dropbox、OneDrive 等皆可。請貼單支影片的分享連結。'}},
 ne:{label:'भिडियो प्लेटफर्म',auto:'प्लेटफर्म छान्नुहोस् (ऐच्छिक)',other:'अन्य भिडियो प्लेटफर्म',open:'भिडियो खोलेर चलाउनुहोस्',
  entryHelp:'भिडियो प्लेटफर्म र लिङ्क साझा गर्ने सेटिङ',access:'भिडियो सार्वजनिक गर्न आवश्यक छैन। लिङ्क पाउने जोसुकैले हेर्न सक्छन्। निजी ब्राउजरमा लगइन, पासवर्ड वा पहुँचको अनुमति बिना भिडियो चल्छ कि जाँच्नुहोस्।',
  waiting:'आफ्नो एउटा गायन भिडियोको साझा लिङ्क राख्नुहोस्।',format:'लिङ्कको ढाँचा ठीक छ; भिडियो चलेको जाँचिएको छैन।',invalid:'सार्वजनिक HTTPS भिडियो लिङ्क प्रयोग गर्नुहोस्।',
  help:{auto:'प्रत्यक्ष अपलोडको तयारी हुँदा पहिलेको भिडियो लिङ्क राख्नुहोस्।',
   youtube:'YouTube मा Public होइन, Unlisted छान्नुहोस्। च्यानल होइन, एउटा भिडियोको लिङ्क राख्नुहोस्। लिङ्क पाउने जोसुकैले हेर्न सक्छन्।',
   tiktok:'TikTok भिडियो पहिले नै सार्वजनिक छ भने त्यसको लिङ्क कपी गर्नुहोस्। सार्वजनिक गर्न नचाहेमा पहिलेको YouTube Unlisted लिङ्क प्रयोग गर्नुहोस्।',
   facebook:'Facebook भिडियो पहिले नै सार्वजनिक छ भने लिङ्क कपी गर्नुहोस्। हेर्न लगइन चाहिन्छ वा सार्वजनिक गर्न चाहनुहुन्न भने पहिलेको YouTube Unlisted लिङ्क प्रयोग गर्नुहोस्。',
   instagram:'एउटा सार्वजनिक गायन Reel वा भिडियो पोस्टको लिङ्क कपि गर्नुहोस्, आफ्नो प्रोफाइलको होइन। हेर्न लगइन चाहिन्छ भने पहिलेको YouTube Unlisted लिङ्क प्रयोग गर्नुहोस्।',
   other:'Vimeo, Dropbox, OneDrive जस्ता प्लेटफर्म पनि प्रयोग गर्न सक्नुहुन्छ। एउटा भिडियोको साझा लिङ्क टाँस्नुहोस्।'}}
};

if(typeof document!=='undefined'){
 const guide=document.getElementById('phone-video-guide');
 if(guide)document.querySelector('.phone-video-guide-link')?.addEventListener('click',()=>{guide.open=true;});
 const states=new Set(),seen=new WeakSet(),sources=['auto','youtube','tiktok','facebook','instagram','other'];let sequence=0,scheduled=false;
 const language=()=>document.documentElement.lang.startsWith('zh')?'zh':document.documentElement.lang.startsWith('ne')?'ne':'en';
 const node=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el};
 const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 function update(s,detect=false){
  const t=copy[language()],pc=previewCopy[language()],value=s.input.value.trim(),platform=videoPlatform(value);
  if(!sources.includes(s.select.value))s.select.value='auto';
  if(platform)s.select.value=platform;
  else if(detect&&!value)s.select.value='auto';
  if(s.summary)text(s.summary,t.entryHelp);
  text(s.label,t.label);text(s.select.options[sources.indexOf('auto')],t.auto);text(s.select.options[sources.indexOf('other')],t.other);
  s.select.setAttribute('aria-label',t.label);text(s.help,t.help[s.select.value]);text(s.access,t.access);text(s.open,t.open);
  const fieldDisabled=s.input.matches(':disabled'),disabled=fieldDisabled||!!s.input.closest('[hidden]');
  if(s.select.disabled!==fieldDisabled)s.select.disabled=fieldDisabled;
  if(platform&&!disabled){s.open.href=value;s.open.removeAttribute('aria-disabled');s.open.removeAttribute('tabindex')}
  else{s.open.removeAttribute('href');s.open.setAttribute('aria-disabled','true');s.open.tabIndex=-1}
  text(s.status,!value?t.waiting:platform?t.format:t.invalid);
  text(s.optional,pc.optional);text(s.previewTitle,pc.title);s.frame.title=pc.title;
  const spec=platform&&!disabled?videoPreview(value):null;
  const visible=!!platform&&!disabled;
  if(s.preview.hidden!==!visible)s.preview.hidden=!visible;
  text(s.previewNote,spec?pc.hint:pc.fallback);
  if(s.frame.hidden!==!spec)s.frame.hidden=!spec;
  if(spec){if(s.frame.dataset.shape!==spec.shape)s.frame.dataset.shape=spec.shape;if(s.frame.getAttribute('src')!==spec.src)s.frame.src=spec.src;}
  else if(s.frame.hasAttribute('src'))s.frame.removeAttribute('src');
  if(s.summary){
   const hideStatus=!value,hideOpen=!platform||disabled;
   if(s.status.hidden!==hideStatus)s.status.hidden=hideStatus;
   if(s.open.hidden!==hideOpen)s.open.hidden=hideOpen;
  }
  // The original URL is the only data submitted; no platform field is stored.
 }
 function mount(input){
  if(seen.has(input))return;seen.add(input);
  const original=input.closest('label');if(!original)return;
  const box=node('div','video-platform-picker field full'),label=node('label','video-platform-label'),select=node('select','video-platform-source');
  select.id='video-platform-'+(++sequence);label.htmlFor=select.id;
  for(const source of sources){const option=node('option');option.value=source;option.textContent=({youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook',instagram:'Instagram'})[source]||source;select.append(option)}
  const help=node('p','video-platform-help minor'),status=node('p','video-platform-status minor'),open=node('a','video-platform-open small-link');
  const access=node('p','video-platform-access');
  const optional=node('p','video-platform-optional minor'),preview=node('section','video-link-preview'),previewTitle=node('strong'),frame=node('iframe','video-link-frame'),previewNote=node('p','minor');
  preview.hidden=true;frame.hidden=true;frame.loading='lazy';frame.referrerPolicy='origin';frame.allow='encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');preview.append(previewTitle,frame,previewNote);box.append(optional,preview);
  help.id=select.id+'-help';access.id=select.id+'-access';
  select.setAttribute('aria-describedby',help.id+' '+access.id);
  input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),access.id].filter(Boolean).join(' '));status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  open.target='_blank';open.rel='noopener noreferrer';open.referrerPolicy='no-referrer';
  const compact=!!input.closest('form[data-entry-wizard]');
  const summary=compact?node('summary'):null;
  if(summary){
   const options=node('details','entry-platform-options');
   options.append(summary,label,select,help,access);box.append(options);original.after(box);
  }else{box.append(label,select,help,access);original.after(box);}
  original.append(status,open);
  const state={input,box,label,select,help,access,status,open,summary,optional,preview,previewTitle,frame,previewNote};states.add(state);
  select.addEventListener('change',()=>update(state));input.addEventListener('input',()=>update(state,true));input.addEventListener('change',()=>update(state,true));
  update(state,true);
 }
 function scan(){
  scheduled=false;
  document.querySelectorAll('#application-form input[type=url],#member-edit-panel input[type=url]').forEach(input=>{
   if(input.name==='demo_url'||/^demo_\d+_url$/.test(input.name)||/^demo_edit_\d+_demo_url$/.test(input.name))mount(input);
  });
  for(const state of states)if(!state.input.isConnected){state.box.remove();states.delete(state)}
 }
 const refresh=()=>{for(const s of states)update(s)};
 new MutationObserver(records=>{
  if(records.some(r=>r.type==='attributes'))refresh();
  if(!scheduled){scheduled=true;queueMicrotask(scan)}
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','disabled']});
 new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('ghv:languagechange',refresh);document.addEventListener('reset',()=>queueMicrotask(()=>{for(const s of states)update(s,true)}));scan();
}
