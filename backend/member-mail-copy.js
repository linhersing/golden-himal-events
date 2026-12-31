const memberPage='https://goldenhimalpalace.com/member.html#register';
export const mailLocale=value=>['zh','en','ne'].includes(value)?value:'en';
export const REJECTION_REASON_CODES=['missing_video','eligibility','song_rules','audio_quality','duplicate','other'];
const shortEntryId=id=>/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(id||''))?'GHV-'+String(id).slice(0,8).toUpperCase():String(id||'');

const words={
 zh:{
  lang:'zh-Hant',memberRole:'參賽者',format:'zh-TW',
  brandEyebrow:'GOLDEN HIMAL PALACE · NEPAL',brandTitle:'Voice of Golden Himal 2027',
  test:'2027 年 1 月 1 日 00:00（尼泊爾時間）正式開放免費線上海選報名。',
  supportLine:'賽事客服：goldenhimalpalace@gmail.com ｜ WhatsApp：+977 9802888858',
  otp:'Email 驗證碼',otpBadge:'身分驗證碼',code:'你的六位數驗證碼是',use:'請回到網站輸入驗證碼，10 分鐘內有效。如果你沒有要求寄送，可忽略這封信。',
  ref:'查詢編號',entry:'報名編號',open:'前往我的報名專區 →',
  approved:'報名資料已核准｜進入評審評分階段（尚未公布晉級）',approvedBadge:'📋 資格審核完成 · 等待評審評分',
  approvalBody:'感謝您報名 2027《Voice of Golden Himal》！主辦單位已確認您的報名資料與參賽影片符合海選資格，作品已正式排入線上海選評審名單（無需重複送件）。',
  approvalNoticeTitle:'⚠️ 重要提醒：此信「並非」晉級通知',
  approvalNoticeBody:'資格核准僅代表您的資料與影片符合參賽規定、正式進入評審評分階段，尚未代表晉級「2/12 實體區域初賽」。請勿僅憑此信前往比賽現場，務必靜候評審完成後的官方正式通知！',
  nextTitle:'接下來會如何進行？（請靜候官方通知）',
  nextSteps:[
   {step:'01',title:'線上海選評審中（2027/01/01–01/31）',desc:'評審依「技巧 60%＋情感 40%」評分，多支 Demo 自動取最高分；A、B 兩區各選出 50 名晉級（共 100 名）。目前您無需進行任何操作。'},
   {step:'02',title:'2 月上旬公布最終晉級結果（請靜候通知）',desc:'評審結束後，官方將於官網「最新公告」公布入選名單，並同步更新您的「會員專區」狀態；獲選晉級者將另行收到《2027 區域初賽正式晉級邀請信》（請留意垃圾郵件匣）。'},
   {step:'03',title:'2027/02/12（預定）實體區域初賽（僅限獲正式晉級通知者）',desc:'於所選賽區（A 區 Butwal／B 區 Bharatpur）進行 90 秒獨唱，全程免費參賽；100 名正式入圍者皆贈 Golden Himal Palace 官方紀念 T-shirt 乙件（另規劃 NPR 10,000 餐飲折抵券，辦法以主辦公告為準）。確切場地與現場報到須知僅會寄發給正式晉級者。'},
   {step:'04',title:'後續賽程與總獎金一覽',desc:'3/5 區域複賽 → 3/12 區域決賽 → 4/14 季度總決賽（NP Rajahar Golden Himal Palace），總現金獎金 NPR 333,000（雙料冠軍最高累計 NPR 100,000）。'}
  ],
  nextCaveat:'* 以上日期均為尼泊爾當地時間（預定）；最終晉級結果請以官方晉級通知信、官網「最新公告」及「會員專區」為準。',
  rejected:'報名未通過審核',rejectedBadge:'審核結果通知',
  rejectionBody:'謝謝你報名參加 Golden Himal Voice。你的報名未通過本梯次審核。',
  reasonLabel:'未通過原因：',noteLabel:'主辦說明：',
  reasons:{
   missing_video:'影片未收到或無法播放',
   eligibility:'不符合參賽資格（須年滿 18 歲或基本資料不符）',
   song_rules:'曲目不符合比賽規定（如內容限制或非本人演唱）',
   audio_quality:'音質或畫面過於模糊，無法進行評審',
   duplicate:'重複報名',
   other:'其他原因（請見主辦說明）'
  },
  nextAudition:'歡迎準備好後再報名參加下一梯次。',
  supplement:'請在 48 小時內補件',supplementBadge:'⚠ 需於 48 小時內補件',
  supplementBody:'主辦已開放 48 小時補件。請登入報名專區補交或更換影片，也可更正補件頁列出的欄位。請在截止前送出。',
  due:'補件截止（尼泊爾時間）',
  advanceBadge:'🏆 恭喜晉級實體區域初賽'
 },
 en:{
  lang:'en',format:'en-GB',
  brandEyebrow:'GOLDEN HIMAL PALACE · NEPAL',brandTitle:'Voice of Golden Himal 2027',
  test:'Official free online audition opens January 1, 2027 (00:00 Nepal time).',
  supportLine:'Support: goldenhimalpalace@gmail.com · WhatsApp: +977 9802888858',
  otp:'Email verification code',otpBadge:'Verification Code',code:'Your one-time verification code is',use:'Return to the website and enter this code within 10 minutes. If you did not request a code, you can ignore this email.',
  ref:'Request reference',entry:'Application ID',open:'Open My Application →',
  approved:'Application approved — Entered judging queue (not yet advanced)',approvedBadge:'📋 Qualification Checked · Awaiting Judging',
  approvalBody:'Thank you for applying to Voice of Golden Himal 2027! The organizer has verified that your application details and audition video meet entry requirements. Your entry is now officially in the online audition judging queue (no further action is needed right now).',
  approvalNoticeTitle:'⚠️ Important: This is NOT an advancement notice',
  approvalNoticeBody:'Qualification approval only confirms that your registration and video have entered the judging queue. It does NOT mean you have advanced to Live Regional Round 1 (Feb 12) yet. Please do not travel to any venue based on this email — wait for the official judging results.',
  nextTitle:'What Happens Next (Please Wait for Official Results)',
  nextSteps:[
   {step:'01',title:'Online Audition Judging (Jan 1–31, 2027)',desc:'Judges score Technique (60%) + Emotion (40%). If you submitted multiple Demos, your highest score counts. Top 50 per area (100 total) advance. No action is needed from you right now.'},
   {step:'02',title:'Early February — Official Results Release',desc:'Once judging finishes, the advancing list will be published on our Official Announcements page and your Singer Portal status will update automatically. Officially advancing contestants will receive a separate Round 1 Invitation Email (please check Spam/Junk too).'},
   {step:'03',title:'Feb 12, 2027 (Planned) — Live Regional Round 1 (Advancing Contestants Only)',desc:'90-second live solo performance in your area (Area A Butwal / Area B Bharatpur). Participation is 100% FREE. All 100 advancing singers receive an official Golden Himal Palace T-shirt, plus planned NPR 10,000 dining vouchers (terms announced by organizer). Exact venue and check-in instructions are sent only to officially advancing contestants.'},
   {step:'04',title:'Upcoming Live Rounds & Prizes',desc:'Mar 5 Semi-Final → Mar 12 Regional Final → Apr 14 Grand Final at NP Rajahar Golden Himal Palace. Total cash prize pool: NPR 333,000 (up to NPR 100,000 for double champions).'}
  ],
  nextCaveat:'* All dates are planned Nepal local time. Final advancement results are confirmed only by the official Advancement Email, Official Announcements page, and your Singer Portal.',
  rejected:'Application not approved',rejectedBadge:'Review Update',
  rejectionBody:'Thank you for applying to Golden Himal Voice. Your application was not approved for this audition round.',
  reasonLabel:'Reason: ',noteLabel:'Organizer note: ',
  reasons:{
   missing_video:'Video missing or cannot be played',
   eligibility:'Does not meet eligibility criteria (18+ or mismatched details)',
   song_rules:'Song does not meet contest rules (restricted content or not self-performed)',
   audio_quality:'Audio or video quality is too unclear to judge',
   duplicate:'Duplicate registration',
   other:'Other reason (see organizer note)'
  },
  nextAudition:'You are welcome to apply for the next audition round when you are ready.',
  supplement:'Please update your entry within 48 hours',supplementBadge:'⚠ 48-Hour Correction Needed',
  supplementBody:'The organizer has given you 48 hours to submit corrections. Sign in to add or replace a video or update the fields listed on the correction page. Submit before the deadline.',
  due:'Correction deadline (Nepal time)',
  advanceBadge:'🏆 Advanced to Live Regional Round 1'
 },
 ne:{
  lang:'ne',memberRole:'प्रतियोगी',format:'ne-NP',
  brandEyebrow:'GOLDEN HIMAL PALACE · NEPAL',brandTitle:'Voice of Golden Himal 2027',
  test:'आधिकारिक निःशुल्क अनलाइन अडिसन २०२७ जनवरी १ (नेपाल समय ००:००) बाट सुरु हुन्छ।',
  supportLine:'सम्पर्क: goldenhimalpalace@gmail.com · WhatsApp: +977 9802888858',
  otp:'इमेल प्रमाणीकरण कोड',otpBadge:'प्रमाणीकरण कोड',code:'तपाईंको एकपटक प्रयोग हुने कोड',use:'वेबसाइटमा फर्केर १० मिनेटभित्र यो कोड राख्नुहोस्। तपाईंले कोड माग्नुभएको छैन भने यो इमेल बेवास्ता गर्न सक्नुहुन्छ।',
  ref:'अनुरोधको सन्दर्भ नम्बर',entry:'आवेदन नम्बर',open:'मेरो आवेदन खोल्नुहोस् →',
  approved:'आवेदन स्वीकृत भयो — मूल्याङ्कन चरणमा प्रवेश (अझै छनोट नभएको)',approvedBadge:'📋 योग्यता जाँच पूरा · मूल्याङ्कन बाँकी',
  approvalBody:'Voice of Golden Himal 2027 मा आवेदन दिनुभएकोमा धन्यवाद! आयोजकले तपाईंको आवेदन विवरण र अडिसन भिडियो नियमअनुसार उपयुक्त रहेको पुष्टि गरेका छन्। तपाईंको प्रस्तुति अब अनलाइन अडिसनको निर्णायक मूल्याङ्कन सूचीमा समावेश भएको छ (अहिले थप केही गर्नुपर्दैन)।',
  approvalNoticeTitle:'⚠️ महत्त्वपूर्ण सूचना: यो अर्को चरणमा छनोट भएको सूचना होइन',
  approvalNoticeBody:'योग्यता स्वीकृतिले तपाईंको आवेदन र भिडियो निर्णायक मूल्याङ्कन चरणमा प्रवेश गरेको मात्र जनाउँछ। यसले तपाईं फेब्रुअरी १२ को प्रत्यक्ष क्षेत्रीय पहिलो चरणमा छनोट भइसक्नुभएको जनाउँदैन। कृपया यो इमेलको भरमा कार्यक्रम स्थलमा नआउनुहोला — निर्णायक मूल्याङ्कनपछिको आधिकारिक नतिजा प्रतीक्षा गर्नुहोस्।',
  nextTitle:'अबको प्रक्रिया के हुन्छ? (आधिकारिक नतिजा प्रतीक्षा गर्नुहोस्)',
  nextSteps:[
   {step:'01',title:'अनलाइन अडिसन मूल्याङ्कन (२०२७ जनवरी १–३१)',desc:'निर्णायकले सीप (६०%) र भाव (४०%) का आधारमा अङ्क दिनेछन् (धेरै भिडियो भए उच्चतम अङ्क मान्य)। प्रत्येक क्षेत्रबाट ५० जना (जम्मा १०० जना) छनोट हुनेछन्। अहिले तपाईंले केही गर्नु पर्दैन।'},
   {step:'02',title:'फेब्रुअरी पहिलो साता — आधिकारिक नतिजा प्रकाशन',desc:'मूल्याङ्कन सकिएपछि छनोट सूची वेबसाइटको आधिकारिक घोषणा पृष्ठमा प्रकाशित हुनेछ र तपाईंको गायक पोर्टलमा अवस्था अद्यावधिक हुनेछ। छनोट भएका प्रतियोगीलाई मात्र छुट्टै क्षेत्रीय पहिलो चरणको निमन्त्रणा इमेल पठाइनेछ (Spam फोल्डर पनि जाँच गर्नुहोला)।'},
   {step:'03',title:'२०२७ फेब्रुअरी १२ (प्रस्तावित) — प्रत्यक्ष क्षेत्रीय पहिलो चरण (छनोट भएका प्रतियोगीका लागि मात्र)',desc:'तपाईंले रोजेको क्षेत्र (A बुटवल / B भरतपुर) मा ९० सेकेन्डको प्रत्यक्ष एकल गायन। सहभागिता पूर्णतः निःशुल्क छ। छनोट भएका सबै १०० प्रतियोगीलाई Golden Himal Palace को आधिकारिक T-shirt र NPR 10,000 भोजन भौचर (सर्त आयोजकको घोषणाअनुसार) प्रदान गरिनेछ। स्थान र उपस्थितिको विवरण आधिकारिक रूपमा छनोट भएका प्रतियोगीलाई मात्र पठाइनेछ।'},
   {step:'04',title:'अगामी प्रत्यक्ष चरण र पुरस्कार',desc:'मार्च ५ सेमिफाइनल → मार्च १२ क्षेत्रीय फाइनल → अप्रिल १४ ग्रान्ड फाइनल (NP Rajahar Golden Himal Palace)। कुल नगद पुरस्कार NPR 333,000।'}
  ],
  nextCaveat:'* सबै मितिहरू नेपालको स्थानीय समयअनुसार प्रस्तावित हुन्; अन्तिम छनोट नतिजा आधिकारिक छनोट इमेल, वेबसाइटको घोषणा पृष्ठ र गायक पोर्टलबाट मात्र पुष्टि हुनेछ।',
  rejected:'आवेदन स्वीकृत भएन',rejectedBadge:'समीक्षा सूचना',
  rejectionBody:'Golden Himal Voice मा आवेदन दिनुभएकोमा धन्यवाद। यस चरणका लागि तपाईंको आवेदन स्वीकृत भएन।',
  reasonLabel:'कारण: ',noteLabel:'आयोजकको सन्देश: ',
  reasons:{
   missing_video:'भिडियो प्राप्त भएन वा प्ले गर्न सकिएन',
   eligibility:'सहभागिता योग्यता पूरा भएन (१८ वर्ष वा विवरण नमिलेको)',
   song_rules:'गीत प्रतियोगिताको नियमअनुकूल छैन',
   audio_quality:'अडियो वा भिडियो स्पष्ट नभएकाले मूल्याङ्कन गर्न सकिएन',
   duplicate:'दोहोरिएको दर्ता',
   other:'अन्य कारण (आयोजकको सन्देश हेर्नुहोस्)'
  },
  nextAudition:'तयारी पूरा भएपछि अर्को चरणको अडिसनका लागि फेरि आवेदन दिन सक्नुहुन्छ।',
  supplement:'४८ घण्टाभित्र आवेदन सच्याउनुहोस्',supplementBadge:'⚠ ४८ घण्टाभित्र सच्याउनुहोस्',
  supplementBody:'आयोजकले संशोधनका लागि ४८ घण्टाको समय दिएका छन्। लगइन गरेर भिडियो थप्नुहोस् वा बदल्नुहोस्, वा संशोधन पृष्ठमा देखाइएका विवरण सच्याउनुहोस्। समयसीमाभित्र बुझाउनुहोस्।',
  due:'सच्याउने अन्तिम समय (नेपालको समय)',
  advanceBadge:'🏆 क्षेत्रीय पहिलो चरणमा छनोट'
 }
};

const escapeHtml=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);

const BADGE_STYLES={
 success:{bg:'#e8f6ee',border:'#b8e2c8',fg:'#146038'},
 info:{bg:'#f6efe2',border:'#d8be8f',fg:'#5a3812'},
 gold:{bg:'#fef5dd',border:'#e8c87a',fg:'#7a5008'},
 warning:{bg:'#fff4e5',border:'#f2c588',fg:'#8a4b08'},
 neutral:{bg:'#f3f1ed',border:'#ddd6cb',fg:'#4c443b'}
};

function renderBrandedHtml(w,{badge,tone='gold',heading,introLines=[],noticeTitle='',noticeBody='',otpCode='',facts=[],roadmapTitle='',roadmapSteps=[],roadmapCaveat='',withLink=false}){
 const st=BADGE_STYLES[tone]||BADGE_STYLES.gold;
 const noticeHtml=(noticeTitle||noticeBody)?`<div style="margin:14px 0 18px;padding:14px 16px;background:#fff7e6;border:1px solid #e6c687;border-left:4px solid #b98324;border-radius:10px;">
  ${noticeTitle?`<div style="font-size:14px;font-weight:800;color:#6b3b0a;margin:0 0 6px;line-height:1.45;">${escapeHtml(noticeTitle)}</div>`:''}
  ${noticeBody?`<div style="font-size:14px;line-height:1.65;color:#3d2814;margin:0;">${escapeHtml(noticeBody)}</div>`:''}
 </div>`:'';
 const factsHtml=facts.length?`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;background:#fbf7ee;border:1px solid #eadcc2;border-radius:12px;">
  ${facts.map((f,i)=>`<tr><td style="padding:10px 14px;${i>0?'border-top:1px solid #efe4cf;':''}font-size:13px;line-height:1.5;color:#6e5b43;width:36%;vertical-align:top;font-weight:600;">${escapeHtml(f.label)}</td><td style="padding:10px 14px;${i>0?'border-top:1px solid #efe4cf;':''}font-size:14px;line-height:1.5;color:#241910;font-weight:${f.strong?'700':'500'};vertical-align:top;">${escapeHtml(f.value)}</td></tr>`).join('')}
 </table>`:'';
 const otpHtml=otpCode?`<div style="margin:20px 0;padding:18px 16px;text-align:center;background:#fbf7ee;border:2px solid #d4a24c;border-radius:14px;">
  <div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#2b1810;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">${escapeHtml(otpCode)}</div>
 </div>`:'';
 const roadmapHtml=roadmapSteps.length?`<div style="margin:22px 0 8px;padding:16px 16px 14px;background:#faf5ea;border:1px solid #e6d4b2;border-radius:14px;">
  <div style="font-size:15px;font-weight:800;color:#3d2410;margin:0 0 12px;letter-spacing:0.2px;">${escapeHtml(roadmapTitle)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
   ${roadmapSteps.map((s,i)=>`<tr>
    <td style="width:34px;vertical-align:top;padding:${i>0?'10px':'2px'} 8px 6px 0;">
     <div style="width:26px;height:26px;line-height:26px;text-align:center;border-radius:999px;background:#3a2010;color:#f5d58c;font-size:12px;font-weight:800;">${escapeHtml(s.step)}</div>
    </td>
    <td style="vertical-align:top;padding:${i>0?'10px':'2px'} 0 6px 0;${i>0?'border-top:1px solid #ecdfc6;':''}">
     <div style="font-size:14px;font-weight:700;color:#241910;margin:0 0 3px;">${escapeHtml(s.title)}</div>
     <div style="font-size:13px;line-height:1.6;color:#554434;">${escapeHtml(s.desc)}</div>
    </td>
   </tr>`).join('')}
  </table>
  ${roadmapCaveat?`<p style="margin:10px 0 0;font-size:12px;line-height:1.55;color:#7a6752;">${escapeHtml(roadmapCaveat)}</p>`:''}
 </div>`:'';
 const ctaHtml=withLink?`<div style="margin:24px 0 8px;text-align:center;">
  <a href="${memberPage}" style="display:inline-block;padding:13px 28px;background:#b98324;background:linear-gradient(135deg,#c99432,#9e6b16);color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;border-radius:999px;letter-spacing:0.3px;">${escapeHtml(w.open)}</a>
 </div>`:'';
 return `<!doctype html><html lang="${w.lang}"><body style="margin:0;padding:0;background:#f4efe6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;color:#241910;">
<div lang="${w.lang}" style="background:#f4efe6;padding:20px 12px;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e7dbc6;box-shadow:0 6px 24px rgba(43,24,16,0.08);">
  <tr><td style="background:#2b1810;background:linear-gradient(135deg,#2b1810 0%,#4b2613 65%,#633719 100%);padding:22px 22px 20px;border-bottom:3px solid #d4a24c;">
   <div style="font-size:11px;letter-spacing:1.8px;color:#e8c574;font-weight:700;text-transform:uppercase;margin:0 0 6px;">${escapeHtml(w.brandEyebrow)}</div>
   <div style="font-size:21px;font-weight:800;color:#fff8eb;line-height:1.3;margin:0;">${escapeHtml(w.brandTitle)}</div>
  </td></tr>
  <tr><td style="padding:22px 22px 18px;">
   ${badge?`<div style="margin:0 0 14px;"><span style="display:inline-block;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;background:${st.bg};border:1px solid ${st.border};color:${st.fg};">${escapeHtml(badge)}</span></div>`:''}
   ${heading?`<h1 style="margin:0 0 12px;font-size:20px;line-height:1.35;color:#241910;font-weight:800;">${escapeHtml(heading)}</h1>`:''}
   ${introLines.map(line=>`<p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#382b1e;">${escapeHtml(line)}</p>`).join('')}
   ${noticeHtml}${otpHtml}${factsHtml}${roadmapHtml}${ctaHtml}
  </td></tr>
  <tr><td style="padding:14px 22px 18px;background:#faf6ee;border-top:1px solid #ece1ce;">
   <p style="margin:0 0 6px;font-size:12px;line-height:1.55;color:#6c5a46;">${escapeHtml(w.test)}</p>
   <p style="margin:0;font-size:12px;line-height:1.55;color:#85725c;">${escapeHtml(w.supportLine)}</p>
  </td></tr>
 </table>
</div></body></html>`;
}

function letter(w,subject,lines,withLink=false,rich=null){
 const text=[...lines,...(withLink?[w.open+' '+memberPage]:[]),w.test,w.supportLine].join('\n\n');
 const html=rich
  ?renderBrandedHtml(w,{...rich,withLink})
  :renderBrandedHtml(w,{heading:subject,introLines:lines,withLink});
 return {subject:'Golden Himal Voice · '+subject,text,html};
}

export function verificationMail({locale,code,ref,role}){
 const w=words[mailLocale(locale)];
 const subject=w.otp+' ['+(role==='member'?w.memberRole||role:role)+'] · '+ref;
 const lines=[w.code+' '+code,w.use,w.ref+' '+ref];
 return letter(w,subject,lines,false,{
  badge:w.otpBadge,tone:'gold',heading:w.otp,
  introLines:[w.code,w.use],otpCode:String(code),
  facts:[{label:w.ref,value:String(ref),strong:true}]
 });
}

export function reviewMail({locale,kind,applicationId,deadline,inviteNextAudition=false,reasonCode='',reasonNote=''}){
 const w=words[mailLocale(locale)],supplement=kind==='supplement',approved=kind==='approved';
 const displayId=shortEntryId(applicationId);
 const bodyKey={approved:'approvalBody',supplement:'supplementBody',rejected:'rejectionBody'}[kind];
 const lines=[w[bodyKey]];
 if(approved)lines.push(w.approvalNoticeTitle+'\n'+w.approvalNoticeBody);
 const facts=[{label:w.entry,value:displayId,strong:true}];
 if(kind==='rejected'){
  const label=typeof reasonCode==='string'&&w.reasons[reasonCode];
  if(label){lines.push(w.reasonLabel+label);facts.push({label:w.reasonLabel.replace(/[：:]\s*$/,''),value:label});}
  const cleanNote=typeof reasonNote==='string'?reasonNote.trim().slice(0,500):'';
  if(cleanNote){lines.push(w.noteLabel+cleanNote);facts.push({label:w.noteLabel.replace(/[：:]\s*$/,''),value:cleanNote});}
  if(inviteNextAudition)lines.push(w.nextAudition);
 }
 lines.push(w.entry+' '+displayId);
 if(supplement){
  const date=new Intl.DateTimeFormat(w.format,{timeZone:'Asia/Kathmandu',dateStyle:'medium',timeStyle:'short',hourCycle:'h23'}).format(new Date(deadline*1000));
  lines.push(w.due+' '+date);
  facts.push({label:w.due,value:date,strong:true});
 }
 if(approved){
  const sep=w.lang==='zh-Hant'?'：':': ';
  lines.push(w.nextTitle);
  for(const s of w.nextSteps)lines.push(s.step+'. '+s.title+sep+s.desc);
  lines.push(w.nextCaveat);
 }
 const badge={approved:w.approvedBadge,supplement:w.supplementBadge,rejected:w.rejectedBadge}[kind];
 const tone={approved:'info',supplement:'warning',rejected:'neutral'}[kind];
 return letter(w,w[kind],lines,true,{
  badge,tone,heading:w[kind],
  introLines:[w[bodyKey],...(kind==='rejected'&&inviteNextAudition?[w.nextAudition]:[])],
  facts,
  ...(approved?{noticeTitle:w.approvalNoticeTitle,noticeBody:w.approvalNoticeBody,roadmapTitle:w.nextTitle,roadmapSteps:w.nextSteps,roadmapCaveat:w.nextCaveat}:{})
 });
}

export function advancementMail({locale,stageName='',applicationId='',region='A'}){
 const l=mailLocale(locale);
 const shortCode=shortEntryId(applicationId);
 const w=words[l]||words.en;
 const area={
  zh:region==='B'?'B 區 · 婆羅多布爾（Bharatpur）':'A 區 · 布德沃爾（Butwal）',
  en:region==='B'?'Area B · Bharatpur':'Area A · Butwal',
  ne:region==='B'?'क्षेत्र B · भरतपुर (Bharatpur)':'क्षेत्र A · बुटवल (Butwal)'
 }[l];
 if(l==='zh'){
  const intro=(stageName?stageName+' 您好，':'您好，')+'恭喜您通過線上海選，正式晉級 2027《Voice of Golden Himal》實體區域初賽（Regional Round 1）！';
  const facts=[
   {label:'報名編號',value:shortCode,strong:true},
   {label:'參賽賽區',value:area,strong:true},
   {label:'預定初賽日期',value:'2027 年 2 月 12 日（尼泊爾時間；確切報到時間與場地另行公告）',strong:true},
   {label:'比賽方式與費用',value:'實體現場個人演唱 90 秒（各區 50 取 20 晉級複賽）｜全程免費參賽'},
   {label:'初賽專屬福利',value:'100 名初賽選手均贈 Golden Himal Palace 官方紀念 T-shirt 乙件；另規劃每張 NPR 10,000 餐飲折抵券（辦法以主辦公告為準）'},
   {label:'現場報到必備',value:'有效身分證明文件正本（身分證、出生證明、學生證或工作證擇一）'}
  ];
  const lines=[intro,...facts.map(f=>f.label+'：'+f.value)];
  return letter(w,'恭喜晉級 2027 區域初賽｜Voice of Golden Himal',lines,true,{
   badge:w.advanceBadge,tone:'gold',heading:'恭喜晉級 2027 區域初賽！',
   introLines:[intro],facts
  });
 }
 if(l==='ne'){
  const intro=(stageName?stageName+' ज्यू, ':'')+'बधाई छ! तपाईं अनलाइन अडिसनबाट छनोट भई २०२७ Voice of Golden Himal को प्रत्यक्ष क्षेत्रीय पहिलो चरण (Regional Round 1) मा प्रवेश गर्नुभएको छ।';
  const facts=[
   {label:'आवेदन नम्बर',value:shortCode,strong:true},
   {label:'प्रतियोगिता क्षेत्र',value:area,strong:true},
   {label:'प्रस्तावित मिति',value:'२०२७ फेब्रुअरी १२ (नेपालको स्थानीय समय; समय र स्थान आयोजकले घोषणा गर्नेछन्)',strong:true},
   {label:'चरण र शुल्क',value:'प्रत्यक्ष मञ्चमा ९० सेकेन्ड एकल गायन (५० बाट २० छनोट) · सहभागिता निःशुल्क'},
   {label:'विशेष सुविधा',value:'सबै १०० सहभागीलाई Golden Himal Palace को आधिकारिक T-shirt एक थान र NPR 10,000 भोजन भौचर (सर्त आयोजकको घोषणाअनुसार)'},
   {label:'उपस्थिति सूचना',value:'मान्य परिचयपत्रको मूल प्रति (नागरिकता, जन्मदर्ता, विद्यार्थी वा कर्मचारी परिचयपत्र) साथमा ल्याउनुहोला'}
  ];
  const lines=[intro,...facts.map(f=>f.label+': '+f.value)];
  return letter(w,'बधाई छ! तपाईं २०२७ क्षेत्रीय पहिलो चरणमा छनोट हुनुभयो',lines,true,{
   badge:w.advanceBadge,tone:'gold',heading:'बधाई छ! क्षेत्रीय पहिलो चरणमा छनोट',
   introLines:[intro],facts
  });
 }
 const intro=(stageName?'Dear '+stageName+', ':'Hello, ')+'congratulations! You have passed the online audition and advanced to Live Regional Round 1 of Voice of Golden Himal 2027.';
 const facts=[
  {label:'Application ID',value:shortCode,strong:true},
  {label:'Competition Area',value:area,strong:true},
  {label:'Planned Date',value:'February 12, 2027 (Nepal local time; exact check-in time & venue TBA)',strong:true},
  {label:'Format & Entry Fee',value:'Live 90-second solo performance (50 → 20 per area) · 100% FREE entry'},
  {label:'Round 1 Perks',value:'Official Golden Himal Palace T-shirt for all 100 contestants, plus planned NPR 10,000 dining vouchers (terms announced by organizer)'},
  {label:'Check-in Reminder',value:'Bring your original valid ID (national ID, birth certificate, student ID, or work ID)'}
 ];
 const lines=[intro,...facts.map(f=>f.label+': '+f.value)];
 return letter(w,'Congratulations! You Advanced to Regional Round 1',lines,true,{
  badge:w.advanceBadge,tone:'gold',heading:'Congratulations! Welcome to Regional Round 1',
  introLines:[intro],facts
 });
}

const backofficePage='https://goldenhimalpalace.com/backoffice.html';
const safeHttpUrl=raw=>{try{const u=new URL(String(raw||'').trim());return (u.protocol==='https:'||u.protocol==='http:')?u.href:'';}catch{return '';}};

export function organizerNewEntryMail({
 applicationId='',submittedAt=0,region='',stageName='',fullName='',birthDate='',
 contactPhone='',contactEmail='',contactHandle='',locationText='',
 education='',musicalTraining='',bio='',demos=[]
}){
 const shortCode=shortEntryId(applicationId);
 const areaLabel=region==='B'?'B 區 · 婆羅多布爾（Bharatpur）':region==='A'?'A 區 · 布德沃爾（Butwal）':'未指定';
 const timeStr=submittedAt
  ?new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Kathmandu',dateStyle:'medium',timeStyle:'short',hourCycle:'h23'}).format(new Date(submittedAt*1000))+'（尼泊爾時間）'
  :'剛剛';
 const clean=v=>String(v||'').trim();
 const rows=[
  ['報名編號',shortCode,true],
  ['送出時間',timeStr,false],
  ['參賽賽區',areaLabel,true],
  ['演出名稱／藝名',clean(stageName)||'—',true],
  ['真實姓名',clean(fullName),false],
  ['出生日期',clean(birthDate),false],
  ['聯絡電話',clean(contactPhone),false],
  ['Email',clean(contactEmail),false],
  ['常用聯絡帳號',clean(contactHandle),false],
  ['居住地區',clean(locationText),false],
  ['教育背景',clean(education),false],
  ['音樂訓練經歷',clean(musicalTraining),false],
  ['簡短自我介紹',clean(bio),false]
 ].filter(([,val])=>val);

 const demoList=(Array.isArray(demos)?demos:[]).filter(Boolean);
 const demoCardsHtml=demoList.length?`<div style="margin:20px 0 8px;padding:16px 16px 12px;background:#faf5ea;border:1px solid #e6d4b2;border-radius:14px;">
  <div style="font-size:15px;font-weight:800;color:#3d2410;margin:0 0 12px;">🎵 參賽作品清單（共 ${demoList.length} 支 Demo）</div>
  ${demoList.map((d,idx)=>{
   const pos=d.position||idx+1;
   const title=clean(d.song_title)||'未填曲名';
   const artist=clean(d.original_artist);
   const lang=clean(d.song_language);
   const key=clean(d.song_key)&&clean(d.song_key)!=='Unknown'?clean(d.song_key):'';
   const meta=[artist?'原唱：'+artist:'',lang,key?'調性：'+key:''].filter(Boolean).join(' · ');
   const href=safeHttpUrl(d.demo_url);
   const videoBadge=d.directStream
    ?`<div style="margin-top:6px;display:inline-block;padding:4px 10px;border-radius:999px;background:#e8f6ee;border:1px solid #b8e2c8;color:#146038;font-size:12px;font-weight:700;">📱 手機直傳影片（請至後台播放審核）</div>`
    :(href?`<div style="margin-top:6px;"><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" style="color:#9e6b16;font-size:13px;font-weight:700;text-decoration:underline;word-break:break-all;">🔗 開啟外部影片連結 →</a></div>`
     :`<div style="margin-top:6px;font-size:12px;color:#7a6752;">未附外部連結（請至後台查看）</div>`);
   return `<div style="padding:10px 12px;${idx>0?'margin-top:8px;':''}background:#ffffff;border:1px solid #eadcc2;border-radius:10px;">
    <div style="font-size:14px;font-weight:800;color:#241910;">Demo ${pos}｜《${escapeHtml(title)}》</div>
    ${meta?`<div style="margin-top:3px;font-size:12px;color:#6e5b43;">${escapeHtml(meta)}</div>`:''}
    ${videoBadge}
   </div>`;
  }).join('')}
 </div>`:'';

 const tableHtml=`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;background:#fbf7ee;border:1px solid #eadcc2;border-radius:12px;">
  ${rows.map(([label,val,strong],i)=>`<tr>
   <td style="padding:9px 14px;${i>0?'border-top:1px solid #efe4cf;':''}font-size:13px;line-height:1.5;color:#6e5b43;width:34%;vertical-align:top;font-weight:600;">${escapeHtml(label)}</td>
   <td style="padding:9px 14px;${i>0?'border-top:1px solid #efe4cf;':''}font-size:14px;line-height:1.55;color:#241910;font-weight:${strong?'700':'500'};vertical-align:top;word-break:break-word;">${escapeHtml(val)}</td>
  </tr>`).join('')}
 </table>`;

 const subject=`Golden Himal Voice · 新選手報名通知｜${clean(stageName)||shortCode}（${shortCode}）`;
 const textLines=[
  `新選手報名進件：${clean(stageName)||shortCode}（${shortCode}）`,
  ...rows.map(([l,v])=>`${l}：${v}`),
  ...(demoList.length?['',`參賽作品（共 ${demoList.length} 支）：`,...demoList.map((d,i)=>`Demo ${d.position||i+1}：${clean(d.song_title)} / ${clean(d.original_artist)} / ${clean(d.song_language)} ${d.directStream?'[手機直傳影片，請至後台播放]':(safeHttpUrl(d.demo_url)||'')}`)]:[]),
  '',`前往後台觀看影片、核准與評分：${backofficePage}`
 ];

 const html=`<!doctype html><html lang="zh-Hant"><body style="margin:0;padding:0;background:#f4efe6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;color:#241910;">
<div lang="zh-Hant" style="background:#f4efe6;padding:20px 12px;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e7dbc6;box-shadow:0 6px 24px rgba(43,24,16,0.08);">
  <tr><td style="background:#2b1810;background:linear-gradient(135deg,#2b1810 0%,#4b2613 65%,#633719 100%);padding:20px 22px 18px;border-bottom:3px solid #d4a24c;">
   <div style="font-size:11px;letter-spacing:1.8px;color:#e8c574;font-weight:700;text-transform:uppercase;margin:0 0 5px;">GOLDEN HIMAL PALACE · ORGANIZER DESK</div>
   <div style="font-size:20px;font-weight:800;color:#fff8eb;line-height:1.3;margin:0;">Voice of Golden Himal 2027</div>
  </td></tr>
  <tr><td style="padding:20px 22px 18px;">
   <div style="margin:0 0 12px;"><span style="display:inline-block;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;background:#fef5dd;border:1px solid #e8c87a;color:#7a5008;">🆕 新報名進件 · 待主辦核准</span></div>
   <h1 style="margin:0 0 8px;font-size:20px;line-height:1.35;color:#241910;font-weight:800;">${escapeHtml(clean(stageName)||shortCode)} 已送出報名</h1>
   <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#554434;">以下為此位選手的完整報名資料與參賽作品清單。請點下方按鈕進入後台播放影片、核准資格與評分。</p>
   ${tableHtml}
   ${demoCardsHtml}
   <div style="margin:22px 0 8px;text-align:center;">
    <a href="${backofficePage}" style="display:inline-block;padding:13px 28px;background:#b98324;background:linear-gradient(135deg,#c99432,#9e6b16);color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;border-radius:999px;letter-spacing:0.3px;">前往後台觀看影片與審核 →</a>
   </div>
  </td></tr>
  <tr><td style="padding:14px 22px 18px;background:#faf6ee;border-top:1px solid #ece1ce;">
   <p style="margin:0 0 6px;font-size:12px;line-height:1.55;color:#6c5a46;">提醒：為確保影片播放、評審紀錄與帳號安全，核准與評分統一於管理後台完成（登入狀態可保持 7 天，免頻繁重登）。</p>
   <p style="margin:0;font-size:12px;line-height:1.55;color:#85725c;">Golden Himal Palace · 賽事管理自動通知信（請勿直接轉發含選手個資之信件）</p>
  </td></tr>
 </table>
</div></body></html>`;

 return {subject,text:textLines.join('\n'),html};
}
