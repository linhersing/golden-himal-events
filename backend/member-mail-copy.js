const memberPage='https://goldenhimalpalace.com/member.html#register';
export const mailLocale=value=>['zh','en','ne'].includes(value)?value:'en';
export const REJECTION_REASON_CODES=['missing_video','eligibility','song_rules','audio_quality','duplicate','other'];
const words={
 zh:{
  lang:'zh-Hant',memberRole:'參賽者',format:'zh-TW',test:'2027 年 1 月 1 日 00:00（尼泊爾時間）正式開放免費線上海選報名。',
  otp:'Email 驗證碼',code:'你的六位數驗證碼是',use:'請回到網站輸入驗證碼，10 分鐘內有效。如果你沒有要求寄送，可忽略這封信。',
  ref:'查詢編號',entry:'報名編號',open:'返回報名專區',
  approved:'報名資料已核准',approvalBody:'主辦已核准你的報名資料與影片（完成報名資格確認）。後續海選與晉級名單將依賽程另行通知，你可隨時登入網站查看狀態。',
  rejected:'報名未通過審核',rejectionBody:'謝謝你報名參加 Golden Himal Voice。你的報名未通過本梯次審核。',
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
  supplement:'請在 48 小時內補件',supplementBody:'主辦請你在 48 小時內補正報名作品。請登入報名專區，按頁面指示更正作品資料。',
  due:'補件截止（尼泊爾時間）'
 },
 en:{
  lang:'en',format:'en-GB',test:'Official free online audition opens January 1, 2027 (00:00 Nepal time).',
  otp:'Email verification code',code:'Your one-time verification code is',use:'Return to the website and enter this code within 10 minutes. If you did not request a code, you can ignore this email.',
  ref:'Request reference',entry:'Application ID',open:'Open your application',
  approved:'Application approved',approvalBody:'The organizer has approved your application details and video (eligibility confirmed). Audition and advancement results will be announced separately according to the schedule. Sign in anytime to view your status.',
  rejected:'Application not approved',rejectionBody:'Thank you for applying to Golden Himal Voice. Your application was not approved for this audition round.',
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
  supplement:'Please update your entry within 48 hours',supplementBody:'The organizer has requested a correction to your entry within 48 hours. Sign in and follow the instructions to update your work.',
  due:'Correction deadline (Nepal time)'
 },
 ne:{
  lang:'ne',memberRole:'प्रतियोगी',format:'ne-NP',test:'आधिकारिक निःशुल्क अनलाइन अडिसन २०२७ जनवरी १ (नेपाल समय ००:००) बाट सुरु हुन्छ।',
  otp:'इमेल प्रमाणीकरण कोड',code:'तपाईंको एकपटक प्रयोग हुने कोड',use:'वेबसाइटमा फर्केर १० मिनेटभित्र यो कोड राख्नुहोस्। तपाईंले कोड माग्नुभएको छैन भने यो इमेल बेवास्ता गर्न सक्नुहुन्छ।',
  ref:'अनुरोधको सन्दर्भ नम्बर',entry:'आवेदन नम्बर',open:'आफ्नो आवेदन खोल्नुहोस्',
  approved:'आवेदन स्वीकृत भयो',approvalBody:'आयोजकले तपाईंको आवेदन विवरण र भिडियो स्वीकृत गरेका छन् (दर्ता योग्यता पुष्टि भयो)। अडिसन तथा छनोट नतिजा तालिकाअनुसार छुट्टै जानकारी गराइनेछ।',
  rejected:'आवेदन स्वीकृत भएन',rejectionBody:'Golden Himal Voice मा आवेदन दिनुभएकोमा धन्यवाद। यस चरणका लागि तपाईंको आवेदन स्वीकृत भएन।',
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
  supplement:'४८ घण्टाभित्र आवेदन सच्याउनुहोस्',supplementBody:'आयोजकले तपाईंको आवेदनमा बुझाएको प्रस्तुति ४८ घण्टाभित्र सच्याउन अनुरोध गरेका छन्। वेबसाइटमा लगइन गरेर त्यहाँका निर्देशन पालना गर्नुहोस्।',
  due:'सच्याउने अन्तिम समय (नेपालको समय)'
 }
};
const escapeHtml=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
function letter(w,subject,lines,withLink=false){
 return {subject:'Golden Himal Voice · '+subject,
  text:[...lines,...(withLink?[w.open+' '+memberPage]:[]),w.test].join('\n\n'),
  html:'<div lang="'+w.lang+'">'+lines.map(line=>'<p>'+escapeHtml(line)+'</p>').join('')+
   (withLink?'<p><a href="'+memberPage+'">'+escapeHtml(w.open)+'</a></p>':'')+'<p>'+escapeHtml(w.test)+'</p></div>'};
}
export function verificationMail({locale,code,ref,role}){
 const w=words[mailLocale(locale)];
 return letter(w,w.otp+' ['+(role==='member'?w.memberRole||role:role)+'] · '+ref,[w.code+' '+code,w.use,w.ref+' '+ref]);
}
export function reviewMail({locale,kind,applicationId,deadline,inviteNextAudition=false,reasonCode='',reasonNote=''}){
 const w=words[mailLocale(locale)],supplement=kind==='supplement';
 const bodyKey={approved:'approvalBody',supplement:'supplementBody',rejected:'rejectionBody'}[kind];
 const lines=[w[bodyKey]];
 if(kind==='rejected'){
  const label=typeof reasonCode==='string'&&w.reasons[reasonCode];
  if(label)lines.push(w.reasonLabel+label);
  const cleanNote=typeof reasonNote==='string'?reasonNote.trim().slice(0,500):'';
  if(cleanNote)lines.push(w.noteLabel+cleanNote);
  if(inviteNextAudition)lines.push(w.nextAudition);
 }
 lines.push(w.entry+' '+applicationId);
 if(supplement){
  const date=new Intl.DateTimeFormat(w.format,{timeZone:'Asia/Kathmandu',dateStyle:'medium',timeStyle:'short',hourCycle:'h23'}).format(new Date(deadline*1000));
  lines.push(w.due+' '+date);
 }
 return letter(w,w[kind],lines,true);
}

export function advancementMail({locale,stageName='',applicationId='',region='A'}){
 const l=mailLocale(locale);
 const shortCode=/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(applicationId||''))?'GHV-'+String(applicationId).slice(0,8).toUpperCase():String(applicationId||'');
 const w=COPY[l]||COPY.en;
 const area={
  zh:region==='B'?'B 區 · 婆羅多布爾（Bharatpur）':'A 區 · 布德沃爾（Butwal）',
  en:region==='B'?'Area B · Bharatpur':'Area A · Butwal',
  ne:region==='B'?'क्षेत्र B · भरतपुर (Bharatpur)':'क्षेत्र A · बुटवल (Butwal)'
 }[l];
 if(l==='zh'){
  return letter(w,'恭喜晉級 2027 區域初賽｜Voice of Golden Himal',[
   (stageName?stageName+' 您好，':'您好，')+'恭喜您通過線上海選，正式晉級 2027《Voice of Golden Himal》區域初賽！',
   '報名編號：'+shortCode,
   '參賽賽區：'+area,
   '預定初賽日期：2027 年 2 月 12 日（尼泊爾時間；確切報到時間與場地將由主辦單位另行公告）',
   '初賽方式：實體現場個人演唱 90 秒（各區 50 取 20 晉級複賽），全程免費參賽。',
   '初賽專屬福利：所有 100 名初賽入圍選手每人均贈 Golden Himal Palace 官方紀念 T-shirt 一件，並規劃每張 NPR 10,000 餐飲折抵券（領取資格與使用方式以主辦方現場公告為準）。',
   '報到提醒：初賽報到時請務必攜帶有效身分證明文件正本（身分證、出生證明、學生證或工作證擇一）供主辦方核對身分。'
  ],true);
 }
 if(l==='ne'){
  return letter(w,'बधाई छ! तपाईं २०२७ क्षेत्रीय पहिलो चरणमा छनोट हुनुभयो｜Voice of Golden Himal',[
   (stageName?stageName+' ज्यू, ':'')+'बधाई छ! तपाईं अनलाइन अडिसनबाट छनोट भई २०२७ Voice of Golden Himal को क्षेत्रीय पहिलो चरण (Regional Round 1) मा प्रवेश गर्नुभएको छ।',
   'आवेदन नम्बर: '+shortCode,
   'प्रतियोगिता क्षेत्र: '+area,
   'प्रस्तावित मिति: २०२७ फेब्रुअरी १२ (नेपालको स्थानीय समय; ठ्याक्कै समय र स्थान आयोजकले घोषणा गर्नेछन्)',
   'चरण विवरण: प्रत्यक्ष मञ्चमा ९० सेकेन्ड एकल गायन (प्रति क्षेत्र ५० बाट २० जना अर्को चरणमा), सहभागिता निःशुल्क।',
   'विशेष सुविधा: क्षेत्रीय पहिलो चरणका सबै १०० सहभागीलाई Golden Himal Palace को आधिकारिक T-shirt एक थान प्रदान गरिनेछ र NPR 10,000 भोजन भौचर (सर्त र म्याद आयोजकको घोषणाअनुसार) व्यवस्था गरिएको छ।',
   'उपस्थिति सूचना: प्रत्यक्ष चरणमा दर्ता जाँचका लागि मान्य परिचयपत्रको मूल प्रति (नागरिकता, जन्मदर्ता, विद्यार्थी वा कर्मचारी परिचयपत्र) साथमा ल्याउनुहोला।'
  ],true);
 }
 return letter(w,'Congratulations! You Advanced to Regional Round 1 | Voice of Golden Himal',[
  (stageName?'Dear '+stageName+', ':'Hello, ')+'congratulations! You have passed the online audition and advanced to Regional Round 1 of Voice of Golden Himal 2027.',
  'Application ID: '+shortCode,
  'Competition Area: '+area,
  'Planned Date: February 12, 2027 (Nepal local time; exact check-in time and venue will be announced by the organizer).',
  'Format: Live 90-second solo performance (50 → 20 per area). Participation is completely free.',
  'Round 1 Perks: All 100 Regional Round 1 contestants receive an official Golden Himal Palace T-shirt, plus planned NPR 10,000 Golden Himal Palace dining vouchers (eligibility and terms announced by the organizer).',
  'Check-in Reminder: Please bring your original valid ID (national ID, birth certificate, student ID, or work ID) for in-person verification.'
 ],true);
}
