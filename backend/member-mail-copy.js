const memberPage='https://goldenhimalpalace.com/member.html#register';
export const mailLocale=value=>['zh','en','ne'].includes(value)?value:'en';
const words={
 zh:{
  lang:'zh-Hant',memberRole:'參賽者',format:'zh-TW',test:'2027 年 1 月 1 日 00:00（尼泊爾時間）正式開放免費線上海選報名。',
  otp:'Email 驗證碼',code:'你的六位數驗證碼是',use:'請回到網站輸入驗證碼，10 分鐘內有效。如果你沒有要求寄送，可忽略這封信。',
  ref:'查詢編號',entry:'報名編號',open:'返回報名專區',
  approved:'報名資料已核准',approvalBody:'主辦已核准你的報名資料與影片（完成報名資格確認）。後續海選與晉級名單將依賽程另行通知，你可隨時登入網站查看狀態。',
  rejected:'報名未通過審核',rejectionBody:'謝謝你報名參加 Golden Himal Voice。你的報名未通過本梯次審核。',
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
export function reviewMail({locale,kind,applicationId,deadline,inviteNextAudition=false}){
 const w=words[mailLocale(locale)],supplement=kind==='supplement';
 const bodyKey={approved:'approvalBody',supplement:'supplementBody',rejected:'rejectionBody'}[kind];
 const lines=[w[bodyKey]];
 if(kind==='rejected'&&inviteNextAudition)lines.push(w.nextAudition);
 lines.push(w.entry+' '+applicationId);
 if(supplement){
  const date=new Intl.DateTimeFormat(w.format,{timeZone:'Asia/Kathmandu',dateStyle:'medium',timeStyle:'short',hourCycle:'h23'}).format(new Date(deadline*1000));
  lines.push(w.due+' '+date);
 }
 return letter(w,w[kind],lines,true);
}
