import {validPerformanceLink} from './performance-link.js';

// Syntax and source identification only. Never fetch, embed or certify a URL.
export function videoPlatform(value){
 if(!validPerformanceLink(value))return null;
 const host=new URL(value).hostname.toLowerCase();
 const domain=name=>host===name||host.endsWith('.'+name);
 if(domain('youtube.com')||domain('youtu.be'))return 'youtube';
 if(domain('tiktok.com'))return 'tiktok';
 if(domain('instagram.com'))return 'instagram';
 if(domain('facebook.com')||domain('fb.watch')||domain('fb.com'))return 'facebook';
 if(host==='drive.google.com')return 'drive';
 return 'other';
}

const copy={
 en:{label:'Video platform',auto:'Choose a platform (optional)',other:'Another video platform',open:'Open video to test playback',
  entryHelp:'Platform and sharing settings',access:'Public posting is not required. Anyone with the link may watch. Test in a private window: the video must play without signing in, entering a password or requesting access. You are responsible for keeping each submitted video link viewable during the review period. Before submitting, test it in a private/incognito browser without signing in, or ask a trusted friend who has no special access to test it. If your privacy settings, deleted video, incorrect link or access restrictions prevent the organizer from viewing your entry, you are responsible for correcting the link under the applicable supplement rules. The organizer is not responsible for access problems caused by your link or settings.',
  waiting:'Paste the link to one singing video.',format:'Link format accepted; playback not checked.',invalid:'Use a public HTTPS video link.',
  help:{auto:'Upload your singing video to a platform, then copy its share link here. No video file is uploaded to this website.',
   youtube:'Choose Unlisted, not Public. Copy the video share link, not a channel link. Anyone with the link may watch.',
   drive:'In Google Drive, open Share and set General access to Anyone with the link — Viewer. Copy the video file link.',
   tiktok:'If your video is already public, copy its link. For a less public option, use YouTube Unlisted or a viewable Google Drive link.',
   facebook:'If your video is already public, copy its link. If playback requires sign-in, or you prefer not to post publicly, use YouTube Unlisted or a viewable Google Drive link.',
   instagram:'Copy the link to one public singing Reel or video post, not your profile. If it asks viewers to sign in, use YouTube Unlisted or a viewable Google Drive link instead.',
   other:'Paste the share link to one video. Vimeo, Dropbox and OneDrive are examples.'}},
 zh:{label:'影片平台',auto:'選擇影片平台（選填）',other:'其他影片平台',open:'開啟影片試播',
  entryHelp:'影片平台與分享設定',access:'不需公開發布，任何取得連結的人仍可觀看。送出前請用無痕視窗試播，確認無須登入、輸入密碼或申請權限。 參賽者須自行確保每支提交的影片連結於評審期間均可觀看。送出前請用無痕視窗免登入試播，或請沒有特別存取權限的可信任朋友協助測試。若因個人隱私設定、影片刪除、網址錯誤或存取限制，導致主辦方無法觀看，參賽者須依適用補件規則自行修正；主辦方不負責因參賽者連結或設定所造成的觀看問題。',
  waiting:'請貼上單支演唱影片的分享連結。',format:'連結格式可用；尚未驗證實際播放。',invalid:'請使用公開的 HTTPS 影片連結。',
  help:{auto:'先把演唱影片上傳至平台，再將分享連結貼在下方。本站目前不接收影片檔案。',
   youtube:'YouTube 請選「不公開」，不要選「公開」。複製單支影片連結，不要貼頻道首頁。任何取得連結的人仍可觀看。',
   drive:'Google Drive → 共用 → 一般存取權設為「知道連結的任何人」及「檢視者」，再複製影片檔案連結。',
   tiktok:'若 TikTok 影片已公開，可複製單支影片連結。不想公開時，改用 YouTube 不公開影片或可檢視的 Google Drive 連結。',
   facebook:'若 Facebook 影片已公開，可複製單支影片連結。若播放需要登入，或不想公開發布，請改用 YouTube 不公開影片或可檢視的 Google Drive 連結。',
   instagram:'複製單支公開演唱 Reel 或影片貼文連結，不要貼個人首頁。若觀看時要求登入，請改用 YouTube 不公開影片或可檢視的 Google Drive 連結。',
   other:'Vimeo、Dropbox、OneDrive 等皆可。請貼單支影片的分享連結。'}},
 ne:{label:'भिडियो प्लेटफर्म',auto:'प्लेटफर्म छान्नुहोस् (ऐच्छिक)',other:'अन्य भिडियो प्लेटफर्म',open:'भिडियो खोलेर चलाउनुहोस्',
  entryHelp:'भिडियो प्लेटफर्म र लिङ्क साझा गर्ने सेटिङ',access:'भिडियो सार्वजनिक गर्न आवश्यक छैन। लिङ्क पाउने जोसुकैले हेर्न सक्छन्। निजी ब्राउजरमा लगइन, पासवर्ड वा पहुँचको अनुमति बिना भिडियो चल्छ कि जाँच्नुहोस्। प्रतियोगीले बुझाएका प्रत्येक भिडियो लिङ्क मूल्याङ्कन अवधिभर हेर्न मिल्ने बनाइराख्ने जिम्मेवारी स्वयं लिनुपर्छ। बुझाउनुअघि लगइन नगरी निजी (Incognito) ब्राउजरमा चलाएर हेर्नुहोस् वा विशेष पहुँच अनुमति नभएका विश्वासिला साथीलाई जाँच्न भन्नुहोस्। आफ्नो गोपनीयता सेटिङ, मेटाइएको भिडियो, गलत लिङ्क वा पहुँच प्रतिबन्धका कारण आयोजकले भिडियो हेर्न नसकेमा लागू हुने पूरक सामग्री बुझाउने नियमअनुसार लिङ्क सच्याउने जिम्मेवारी प्रतियोगीकै हुनेछ। प्रतियोगीको लिङ्क वा सेटिङका कारण हुने पहुँच समस्याको जिम्मेवारी आयोजकले लिने छैन।',
  waiting:'आफ्नो एउटा गायन भिडियोको साझा लिङ्क राख्नुहोस्।',format:'लिङ्कको ढाँचा ठीक छ; भिडियो चलेको जाँचिएको छैन।',invalid:'सार्वजनिक HTTPS भिडियो लिङ्क प्रयोग गर्नुहोस्।',
  help:{auto:'गायन भिडियो प्लेटफर्ममा अपलोड गरी यसको साझा लिङ्क तल राख्नुहोस्। यस वेबसाइटमा भिडियो फाइल अपलोड हुँदैन।',
   youtube:'YouTube मा Public होइन, Unlisted छान्नुहोस्। च्यानल होइन, एउटा भिडियोको लिङ्क राख्नुहोस्। लिङ्क पाउने जोसुकैले हेर्न सक्छन्।',
   drive:'Google Drive मा Share → General access → Anyone with the link — Viewer छान्नुहोस् र भिडियो फाइलको लिङ्क कपि गर्नुहोस्।',
   tiktok:'TikTok भिडियो पहिले नै सार्वजनिक छ भने त्यसको लिङ्क कपी गर्नुहोस्। सार्वजनिक गर्न नचाहेमा YouTube Unlisted वा हेर्न मिल्ने Google Drive लिङ्क प्रयोग गर्नुहोस्।',
   facebook:'Facebook भिडियो पहिले नै सार्वजनिक छ भने लिङ्क कपी गर्नुहोस्। हेर्न लगइन चाहिन्छ वा सार्वजनिक गर्न चाहनुहुन्न भने YouTube Unlisted वा हेर्न मिल्ने Google Drive लिङ्क प्रयोग गर्नुहोस्。',
   instagram:'एउटा सार्वजनिक गायन Reel वा भिडियो पोस्टको लिङ्क कपि गर्नुहोस्, आफ्नो प्रोफाइलको होइन। हेर्न लगइन चाहिन्छ भने YouTube Unlisted वा हेर्न मिल्ने Google Drive लिङ्क प्रयोग गर्नुहोस्।',
   other:'Vimeo, Dropbox, OneDrive जस्ता प्लेटफर्म पनि प्रयोग गर्न सक्नुहुन्छ। एउटा भिडियोको साझा लिङ्क टाँस्नुहोस्।'}}
};

if(typeof document!=='undefined'){
 const guide=document.getElementById('phone-video-guide');
 if(guide)document.querySelector('.phone-video-guide-link')?.addEventListener('click',()=>{guide.open=true;});
 const states=new Set(),seen=new WeakSet(),sources=['auto','youtube','drive','tiktok','facebook','instagram','other'];let sequence=0,scheduled=false;
 const language=()=>document.documentElement.lang.startsWith('zh')?'zh':document.documentElement.lang.startsWith('ne')?'ne':'en';
 const node=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el};
 const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 function update(s,detect=false){
  const t=copy[language()],value=s.input.value.trim(),platform=videoPlatform(value);
  if(!sources.includes(s.select.value))s.select.value='auto';
  if(detect&&platform)s.select.value=platform;
  else if(detect&&!value)s.select.value='auto';
  if(s.summary)text(s.summary,t.entryHelp);
  text(s.label,t.label);text(s.select.options[sources.indexOf('auto')],t.auto);text(s.select.options[sources.indexOf('other')],t.other);
  s.select.setAttribute('aria-label',t.label);text(s.help,t.help[s.select.value]);text(s.access,t.access);text(s.open,t.open);
  const fieldDisabled=s.input.matches(':disabled'),disabled=fieldDisabled||!!s.input.closest('[hidden]');
  if(s.select.disabled!==fieldDisabled)s.select.disabled=fieldDisabled;
  if(platform&&!disabled){s.open.href=value;s.open.removeAttribute('aria-disabled');s.open.removeAttribute('tabindex')}
  else{s.open.removeAttribute('href');s.open.setAttribute('aria-disabled','true');s.open.tabIndex=-1}
  text(s.status,!value?t.waiting:platform?t.format:t.invalid);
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
  for(const source of sources){const option=node('option');option.value=source;option.textContent=({youtube:'YouTube',drive:'Google Drive',tiktok:'TikTok',facebook:'Facebook',instagram:'Instagram'})[source]||source;select.append(option)}
  const help=node('p','video-platform-help minor'),status=node('p','video-platform-status minor'),open=node('a','video-platform-open small-link');
  const access=node('p','video-platform-access');
  help.id=select.id+'-help';access.id=select.id+'-access';
  select.setAttribute('aria-describedby',help.id+' '+access.id);
  input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),access.id].filter(Boolean).join(' '));status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  open.target='_blank';open.rel='noopener noreferrer';open.referrerPolicy='no-referrer';
  const compact=!!input.closest('form[data-entry-wizard]');
  const summary=compact?node('summary'):null;
  if(summary){
   const options=node('details','entry-platform-options');
   options.append(summary,label,select,help,access);box.append(options);original.after(box);
  }else{box.append(label,select,help,access);original.before(box);}
  original.append(status,open);
  const state={input,box,label,select,help,access,status,open,summary};states.add(state);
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
