/* Golden Himal Voice — scheduled entry status. The server, not this clock,
   decides whether a TEST application may be submitted. */
(()=>{
'use strict';
const root=document.getElementById('ghv-entry-window');
const heading=document.getElementById('ghv-entry-window-title');
const note=document.getElementById('ghv-entry-window-note');
const clock=document.getElementById('ghv-entry-window-clock');
const text={
 zh:{testing:['距離 2027 正式海選報名開跑','2027 年 1 月 1 日 00:00（尼泊爾時間）正式開放免費線上海選報名，請先準備好您的演唱影片！'],
 paused:['測試結束，報名尚未開放','2027年1月1日開始海選收件；請先準備演唱Demo。'],
 countdown:['距離海選報名開始','2027年1月1日零時（尼泊爾時間）起收件；目前不能送出正式報名。'],
 official_countdown:['距離 2027 正式海選報名開跑','2027 年 1 月 1 日 00:00（尼泊爾時間）準時開放線上報名，請先準備好您的演唱影片！'],
 official_open:['2027 年 1 月線上海選正式開放報名中','收件期間：2027 年 1 月 1 日至 1 月 31 日（尼泊爾時間）。歡迎年滿 18 歲歌唱愛好者免費報名！'],
 awaiting_launch_approval:['預定日期已到，等待主辦確認開放','為保護參賽資料，正式報名系統尚未啟用；請以官網公告為準。'],
 closed:['本次海選收件已截止','正式收件期間為2027年1月1日至31日（尼泊爾時間）。'],
 unavailable:['暫時無法確認報名狀態','請重新整理頁面。正式報名仍以主辦公告為準。'],
 countdownLabel:['距離開始',''],day:'天',hour:'小時',minute:'分鐘'},
 en:{testing:['Countdown to Official 2027 Registration','Official free online audition opens January 1, 2027, at 00:00 Nepal time. Prepare your 60–90-second singing video!'],
 paused:['Registration is not open yet','Prepare your singing Demo; the planned opening is January 1, 2027.'],
 countdown:['Countdown to audition entry','Opens January 1, 2027, at 00:00 Nepal time. Official entries cannot be submitted yet.'],
 official_countdown:['Countdown to Official 2027 Registration','Opens January 1, 2027, at 00:00 Nepal time. Prepare your 60–90-second singing video!'],
 official_open:['Official 2027 Audition Registration Is Open','Open January 1–31, 2027 (Nepal time). Free online audition entry for singers aged 18+!'],
 awaiting_launch_approval:['Opening date reached — awaiting organizer approval','The official submission system is not enabled yet. Check the official announcement.'],
 closed:['Audition entries are closed','The official entry window is January 1–31, 2027 (Nepal time).'],
 unavailable:['Entry status temporarily unavailable','Refresh this page. The official organizer notice controls opening.'],
 countdownLabel:['Time until opening',''],day:'d',hour:'h',minute:'min'},
 ne:{testing:['२०२७ आधिकारिक दर्ता खुल्न बाँकी समय','नेपाल समयअनुसार २०२७ जनवरी १, राति १२:०० बाट आधिकारिक निःशुल्क अनलाइन दर्ता सुरु हुन्छ!'],
 paused:['आधिकारिक दर्ता अझै खुलेको छैन','गीतको डेमो तयार गर्नुहोस्। दर्ता १ जनवरी २०२७ बाट सुरु हुने योजना छ।'],
 countdown:['दर्ता खुल्न बाँकी समय','नेपाल समयअनुसार १ जनवरी २०२७, बिहान १२:०० बाट दर्ता सुरु हुने योजना छ।'],
 official_countdown:['२०२७ आधिकारिक दर्ता खुल्न बाँकी समय','नेपाल समयअनुसार २०२७ जनवरी १, राति १२:०० बाट आधिकारिक अनलाइन दर्ता सुरु हुन्छ!'],
 official_open:['२०२७ अनलाइन अडिसन दर्ता खुला छ','अवधि: २०२७ जनवरी १–३१ (नेपाल समय)। १८ वर्ष पूरा भएका गायकहरूले निःशुल्क दर्ता गर्न सक्नुहुन्छ!'],
 awaiting_launch_approval:['मिति आएको छ, आयोजकको स्वीकृति बाँकी छ','आधिकारिक दर्ता प्रणाली अझै खोलिएको छैन। आधिकारिक सूचना हेर्नुहोस्।'],
 closed:['यो चरणको दर्ता बन्द भएको छ','आधिकारिक दर्ता अवधि १–३१ जनवरी २०२७ (नेपाल समय) हो।'],
 unavailable:['दर्ता स्थिति जाँच्न सकिएन','पृष्ठ पुनः खोल्नुहोस्। आयोजकको आधिकारिक सूचना हेर्नुहोस्।'],
 countdownLabel:['दर्ता खुल्न बाँकी',''],day:'दिन',hour:'घण्टा',minute:'मिनेट'}
};
const officialCopy={
 zh:{
  memberFeeBoundaryVisible:'歡迎報名 Golden Himal Voice 2027！首次使用請先完成帳號登入，即可填寫正式海選報名表（海選免費）。',
  formLead:'2027 年 1 月線上海選正式報名表。標有 * 的欄位為必填。',
  entryPeriodHelp:'正式收件期間為 2027 年 1 月 1 日至 1 月 31 日（尼泊爾時間）。',
  frontlineHeading:'2027 單一競賽組別｜參賽地區與資格',
  frontlineAgeNotice:'請填寫正確個人資料與出生日期，並選擇 A 區布德沃爾（Butwal）或 B 區婆羅多布爾（Bharatpur）。參賽者須年滿 18 歲，學歷不限；大學生與其他成年人同一競賽組別。',
  demoMultiEnabled:'每人最多可提交 5 支 60–90 秒本人演唱 Demo，由評審逐支評選取最高分一支。',
  demoMultiPending:'目前僅開放第 1 支 Demo 儲存；第 2–5 支多影片儲存暫未就緒，請先完成第 1 支影片報名。',
  demoFeeBoundary:'免報名費，每人最多可提交 5 支 60–90 秒演唱 Demo。',
  locationDetailHelp:'請填寫居住、就學或工作所在地的縣與市鎮。',
  proofSignupHelp:'依比賽辦法須備妥可證明年齡之有效身分證明文件。請勿透過公開影片連結分享敏感證件。',
  invitedOnly:'請輸入您的 Email 接收 6 位數驗證碼登入並填寫正式報名表。',
  musePending:'聯絡與個人簡介欄位暫未開放儲存，您仍可先完成下方報名表與 Demo 影片欄位。',
  provincePending:'全尼泊爾七省報名欄位目前待啟用。',
  privacy:'照片與證件上傳功能將依主辦方正式公告開放。',
  adult:'我已年滿 18 歲。',
  student:'我目前具有大學在學身分。',
  ageProofTypes:'身分核對可準備身分證、出生證明、學生證或工作證任一份；請勿將身分證件上傳至公開影片連結。',
  entryProofReminder:'請填寫真實聯絡資訊以便主辦方聯繫；請勿將身分證件上傳至公開連結。',
  proofUploadAction:'上傳資格證明文件',
  proofUploadTestOnly:'請依主辦方通知提交資格證明文件。',
  save:'確認送出正式報名',
  saveHelp:'送出後主辦方將審查您的資料與影片，並以信件通知審核結果。',
  officialBoundary:'Golden Himal Voice 2027 官方報名系統。',
  footer:'Golden Himal Voice 2027 · 官方參賽入口',
  rewardsStatus:'2027 年度正式賽事獎項資訊（總獎金 NPR 333,000，免報名費）；各階段細節依主辦單位官網公告。',
  awardCaution:'2027 年度正式季度賽獎項與規則；各階段確切時間、場地與餐券細則以主辦單位官網公告為準。',
  noticeDisclaimer:'Golden Himal Voice 2027 官方比賽規則與資訊。',
  news04lead:'免費報名｜線上提交 1–5 支 Demo 影片',
  guideFeeText:'免費報名 · 最多 5 支 Demo 影片',
  phoneVideoGuideAccess:'登入後即可在「歌曲與影片」步驟直接從手機上傳影片，或貼上公開／不公開的外部影片連結。',
  phoneVideoGuideReady:'已啟用手機影片直傳！請在「歌曲與影片」步驟選擇上傳影片或貼上外部連結。',
  videoPlatformSimpleNote:'登入後可選擇直接上傳手機影片，或貼上開放觀看的 YouTube／TikTok／雲端影片連結。',
  accountToolsEyebrow:'參賽帳號管理',
  accountErase:'永久刪除我的帳號',
  deleteEntry:'刪除這筆報名',
  manageEmptyNote:'目前尚未送出報名；填妥上方報名表並送出後，可在此查看或管理您的報名紀錄。',
  pwIntro:'免收驗證信！直接設定自己的帳號與密碼即可快速登入報名。',
  pwCreate:'建立參賽帳號',
  pwDoCreate:'建立參賽帳號',
  pwReady:'請務必妥善保存建立帳號時顯示的一次性救援碼，忘記密碼時可使用。',
  entryReceived:'已送出報名',
  approvalAccepted:'資格已核准（等待評審評分）',
  entryRejectedHelp:'這筆報名未通過審核。如有疑問，請聯絡主辦單位。',
  signupPilotIntro:'請使用您的 Email 接收驗證碼，登入後即可送出報名並等待主辦方審核。',
  otpRequested:'驗證信已寄出，請查看收件匣與垃圾郵件匣。',
  delete:'刪除此筆報名',
  deleted:'報名資料已刪除。',
  delTitle:'確定刪除這筆報名？',
  editHeader:'修改報名資料',
  dataSaved:'報名資料已儲存',
  frontlineEnabledNotice:'2027 正式報名：請選擇 A／B 賽區並確認年滿 18 歲資格。',
  museEnabled:'請填寫真實聯絡與演出資料，以便主辦單位聯繫與審核。',
  contactRequired:'請重新整理頁面並填寫聯絡與基本資料欄位。',
  submitWindow:'請選擇目前開放的 2027 年 1 月線上海選梯次。',
  accountEraseConfirm:'永久刪除未受保護的帳號及資料後無法復原。確定繼續？',
  accountErased:'已永久刪除帳號及相關資料。',
  accountClosed:'已關閉帳號，參賽紀錄與評分保留。',
  januaryTestNotice:'2027 年 1 月線上海選｜將依參賽資格審核',
  ageProofHelp:'主辦方可用下列任一證件核對身分。請勿將身分證件上傳至公開連結。',
  errAllow:'此 Email 尚未完成授權，請確認輸入是否正確或改用一般註冊登入。',
  feeCalculatorNote:'海選不依 Demo 數量收費；每人最多提交 5 支。',
  entryFeeStatus:'2027 年 1 月線上海選免費報名。',
  preview:'Golden Himal Voice 2027｜官方賽事網站',
  signupPublicTest:'開放免費註冊報名。請使用您能收信的 Email，並填寫真實個人資料。',
  registrationWindowClosed:'目前非開放收件期間，請留意官網最新公告。',
  backBoundary:'工作人員後台僅供受邀主辦與評審帳號使用。'
 },
 en:{
  memberFeeBoundaryVisible:'Welcome to Golden Himal Voice 2027! Sign in first to complete your official online audition entry (free to enter).',
  formLead:'Official January 2027 Online Audition Registration. Fields marked * are required.',
  entryPeriodHelp:'Official audition submissions are open January 1–31, 2027 (Nepal time).',
  frontlineHeading:'2027 Single Division · Competition Area & Eligibility',
  frontlineAgeNotice:'Enter your accurate personal details and date of birth, and choose Area A (Butwal) or Area B (Bharatpur). Entrants must be 18 or older; no education requirement. University students and all other adults compete in one division.',
  demoMultiEnabled:'Submit up to 5 singing Demo videos (60–90 seconds each); judges score each video and count your highest score.',
  demoMultiPending:'Additional demo slots (Demo 2–5) are currently unavailable. Please submit Demo 1 first.',
  demoFeeBoundary:'Free to enter — up to 5 singing Demo videos (60–90 seconds each) per contestant.',
  locationDetailHelp:'Enter the district and municipality where you live, study or work.',
  proofSignupHelp:'Keep a valid age ID ready per competition rules. Never share sensitive identity documents on public links.',
  invitedOnly:'Enter your email to receive a 6-digit verification code and complete your official entry.',
  musePending:'Contact and background fields are temporarily unavailable for storage. You may continue with the application and Demo fields below.',
  provincePending:'Nationwide province selection is awaiting activation.',
  privacy:'Photo and ID document uploads will open as announced by the organizer.',
  adult:'I confirm that I am at least 18 years old.',
  student:'I am currently enrolled in a university.',
  ageProofTypes:'Prepare any valid age ID (national ID, birth certificate, student ID, or work ID). Never share identity documents on public links.',
  entryProofReminder:'Please enter accurate contact information so organizers can reach you. Do not share identity documents on public links.',
  proofUploadAction:'Upload eligibility ID',
  proofUploadTestOnly:'Submit eligibility documents only as instructed by the organizer.',
  save:'Confirm and submit official application',
  saveHelp:'After submission, organizers will review your entry and notify you of the result.',
  officialBoundary:'Golden Himal Voice 2027 Official Registration Portal.',
  footer:'Golden Himal Voice 2027 · Official Contestant Portal',
  rewardsStatus:'Official 2027 competition awards (total NPR 333,000, free entry). Event details follow organizer announcements.',
  awardCaution:'Official 2027 quarterly competition awards and rules. Exact dates, venues, and voucher details follow official announcements.',
  noticeDisclaimer:'Official Golden Himal Voice 2027 competition rules and information.',
  news04lead:'Free entry · Submit 1–5 Demo videos online',
  guideFeeText:'Free entry · Up to 5 Demo videos',
  phoneVideoGuideAccess:'After signing in, upload directly from your phone or paste an open-access external video link in the Song & Video step.',
  phoneVideoGuideReady:'Phone direct upload is ready! Open the Song & Video step to upload from your phone or paste an open-access link.',
  videoPlatformSimpleNote:'Sign in to upload directly from your phone or paste an open-access YouTube, TikTok, or cloud video link.',
  accountToolsEyebrow:'Contestant account management',
  accountErase:'Permanently delete my account',
  deleteEntry:'Delete this application',
  manageEmptyNote:'No application submitted yet. Complete and submit the form above to view or manage your entry here.',
  pwIntro:'No email code required — create your own username and password to sign in and apply right away.',
  pwCreate:'Create contestant account',
  pwDoCreate:'Create contestant account',
  pwReady:'Keep your one-time recovery code safe in case you ever need to reset your password.',
  entryReceived:'Application submitted',
  approvalAccepted:'Qualification approved (awaiting judging)',
  entryRejectedHelp:'This application was not approved. Contact the organizer if you have questions.',
  signupPilotIntro:'Verify your email, then submit your official entry for organizer review.',
  otpRequested:'Verification email sent. Please check your inbox and spam folder.',
  delete:'Delete this application',
  deleted:'Application permanently deleted.',
  delTitle:'Delete this application?',
  editHeader:'Edit your application',
  dataSaved:'Application saved',
  frontlineEnabledNotice:'2027 official entry: choose Area A or B and confirm age 18+ eligibility.',
  museEnabled:'Please provide accurate contact and performance details so organizers can review and reach you.',
  contactRequired:'Reload the page and complete the contact and profile fields.',
  submitWindow:'Please select the open January 2027 online audition window.',
  accountEraseConfirm:'Permanently delete unprotected account data? This cannot be undone.',
  accountErased:'Account and associated data deleted.',
  accountClosed:'Account closed. Contest records and scores retained.',
  januaryTestNotice:'January 2027 Online Audition — eligibility review applies',
  ageProofHelp:'Organizers can use any one of these documents to check your identity. Never share IDs on public links.',
  errAllow:'This email is not authorized for that sign-in path. Please check the address or use regular signup.',
  feeCalculatorNote:'The audition is free regardless of the number of Demos (maximum five per person).',
  entryFeeStatus:'January 2027 online audition entry is free.',
  preview:'Golden Himal Voice 2027 · Official Contest Portal',
  signupPublicTest:'Free registration is open. Use an email you control and enter accurate details.',
  registrationWindowClosed:'Submissions are not currently open. Please check official announcements.',
  backBoundary:'Staff portal is restricted to invited organizer and judge accounts.'
 },
 ne:{
  memberFeeBoundaryVisible:'Golden Himal Voice 2027 मा स्वागत छ! पहिले लगइन गरी आधिकारिक अनलाइन अडिसन फाराम भर्नुहोस् (अडिसन निःशुल्क छ)।',
  formLead:'२०२७ जनवरी अनलाइन अडिसन आधिकारिक दर्ता फाराम। * चिन्ह भएका विवरण अनिवार्य छन्।',
  entryPeriodHelp:'आधिकारिक दर्ता अवधि २०२७ जनवरी १–३१ (नेपाल समय) हो।',
  frontlineHeading:'२०२७ एउटै वर्ग · प्रतियोगिता क्षेत्र र योग्यता',
  frontlineAgeNotice:'सही व्यक्तिगत विवरण र जन्म मिति भर्नुहोस् तथा क्षेत्र A बुटवल (Butwal) वा क्षेत्र B भरतपुर (Bharatpur) छान्नुहोस्। १८ वर्ष पूरा भएको हुनुपर्छ; शैक्षिक योग्यता अनिवार्य छैन। विश्वविद्यालयका विद्यार्थी र अन्य वयस्क सबै एउटै वर्गमा प्रतिस्पर्धा गर्छन्।',
  demoMultiEnabled:'प्रति व्यक्ति ६०–९० सेकेन्डका बढीमा ५ गायन डेमो भिडियो पठाउन सकिन्छ; उच्चतम अङ्कको डेमो गणना हुन्छ।',
  demoMultiPending:'थप डेमो (डेमो २–५) भण्डारण हाल उपलब्ध छैन। कृपया पहिले डेमो १ बाट आवेदन पठाउनुहोस्।',
  demoFeeBoundary:'निःशुल्क दर्ता — प्रति व्यक्ति बढीमा ५ गायन डेमो भिडियो (६०–९० सेकेन्ड)।',
  locationDetailHelp:'बसोबास, अध्ययन वा काम गर्ने जिल्ला र स्थानीय तह लेख्नुहोस्।',
  proofSignupHelp:'नियमअनुसार उमेर प्रमाणित गर्ने मान्य परिचयपत्र तयार राख्नुहोस्। सार्वजनिक लिङ्कमा संवेदनशील कागजात नराख्नुहोस्।',
  invitedOnly:'आधिकारिक आवेदन भर्न आफ्नो इमेलमा ६ अङ्कको कोड प्राप्त गरी लगइन गर्नुहोस्।',
  musePending:'सम्पर्क र पृष्ठभूमि विवरण अहिले सुरक्षित गर्न मिल्दैन। तलको आवेदन र डेमो विवरण भर्न सक्नुहुन्छ।',
  provincePending:'सबै प्रदेश छनोट सुविधा सक्रिय हुन बाँकी छ।',
  privacy:'फोटो र परिचयपत्र अपलोड आयोजकको सूचनाअनुसार खुला हुनेछ।',
  adult:'म १८ वर्ष वा सोभन्दा बढी उमेरको छु।',
  student:'म हाल विश्वविद्यालयमा अध्ययनरत छु।',
  ageProofTypes:'उमेर प्रमाणित गर्ने मान्य परिचयपत्र (नागरिकता, जन्मदर्ता, विद्यार्थी वा कर्मचारी परिचयपत्र) तयार राख्नुहोस्; सार्वजनिक लिङ्कमा नराख्नुहोस्।',
  entryProofReminder:'आयोजकले सम्पर्क गर्न सक्ने सही विवरण भर्नुहोस्। सार्वजनिक लिङ्कमा परिचयपत्र नराख्नुहोस्।',
  proofUploadAction:'योग्यता प्रमाणपत्र अपलोड गर्नुहोस्',
  proofUploadTestOnly:'आयोजकको निर्देशनअनुसार मात्र योग्यता प्रमाणपत्र पठाउनुहोस्।',
  save:'निश्चित गरी आधिकारिक आवेदन पठाउनुहोस्',
  saveHelp:'पठाएपछि आयोजकले तपाईंको विवरण र भिडियो जाँच गरी नतिजा जानकारी गराउनेछन्।',
  officialBoundary:'Golden Himal Voice 2027 आधिकारिक दर्ता पोर्टल।',
  footer:'Golden Himal Voice 2027 · आधिकारिक सहभागी पोर्टल',
  rewardsStatus:'२०२७ आधिकारिक प्रतियोगिता पुरस्कार विवरण (कुल NPR 333,000, निःशुल्क दर्ता)।',
  awardCaution:'२०२७ आधिकारिक त्रैमासिक प्रतियोगिता नियम र पुरस्कार; अन्तिम मिति, स्थान र भौचर विवरण आयोजकको सूचनाअनुसार हुनेछ।',
  noticeDisclaimer:'Golden Himal Voice 2027 आधिकारिक नियम र जानकारी।',
  news04lead:'निःशुल्क दर्ता · अनलाइनबाट १–५ डेमो भिडियो पठाउनुहोस्',
  guideFeeText:'निःशुल्क दर्ता · बढीमा ५ डेमो भिडियो',
  phoneVideoGuideAccess:'लगइन गरेपछि गीत र भिडियो चरणमा फोनबाट प्रत्यक्ष अपलोड गर्न वा खुला भिडियो लिङ्क राख्न सकिन्छ।',
  phoneVideoGuideReady:'फोनबाट प्रत्यक्ष अपलोड उपलब्ध छ! गीत र भिडियो चरणमा भिडियो अपलोड गर्नुहोस् वा खुला लिङ्क राख्नुहोस्।',
  videoPlatformSimpleNote:'लगइन गरी फोनबाट भिडियो अपलोड गर्न वा खुला YouTube/TikTok/क्लाउड लिङ्क राख्न सकिन्छ।',
  accountToolsEyebrow:'सहभागी खाता व्यवस्थापन',
  accountErase:'मेरो खाता स्थायी रूपमा मेट्नुहोस्',
  deleteEntry:'यो आवेदन मेटाउनुहोस्',
  manageEmptyNote:'अहिलेसम्म आवेदन पठाइएको छैन। माथिको फाराम भरेर पठाएपछि यहाँबाट व्यवस्थापन गर्न सक्नुहुन्छ।',
  pwIntro:'इमेल कोड नचाहिने — आफ्नै प्रयोगकर्ता नाम र पासवर्ड बनाएर तुरुन्तै दर्ता गर्नुहोस्।',
  pwCreate:'सहभागी खाता बनाउनुहोस्',
  pwDoCreate:'सहभागी खाता बनाउनुहोस्',
  pwReady:'पासवर्ड बिर्सेमा प्रयोग गर्न एकपटकको रिकभरी कोड सुरक्षित राख्नुहोस्।',
  entryReceived:'आवेदन पेस भयो',
  approvalAccepted:'योग्यता स्वीकृत (मूल्याङ्कन बाँकी)',
  entryRejectedHelp:'यो आवेदन स्वीकृत भएन। कुनै प्रश्न भए आयोजकलाई सम्पर्क गर्नुहोस्।',
  signupPilotIntro:'इमेल पुष्टि गरी आधिकारिक आवेदन पठाउनुहोस्। आयोजकले आवेदन जाँच गर्नेछन्।',
  otpRequested:'प्रमाणीकरण इमेल पठाइएको छ। कृपया इनबक्स र स्प्याम फोल्डर हेर्नुहोस्।',
  delete:'यो आवेदन हटाउनुहोस्',
  deleted:'आवेदन मेटाइयो।',
  delTitle:'यो आवेदन हटाउने?',
  editHeader:'आवेदन सच्याउनुहोस्',
  dataSaved:'आवेदन विवरण सुरक्षित भयो',
  frontlineEnabledNotice:'२०२७ आधिकारिक दर्तामा क्षेत्र A वा B छान्नुहोस् र १८+ योग्यता पुष्टि गर्नुहोस्।',
  museEnabled:'आयोजकले सम्पर्क र समीक्षा गर्न सकुन् भन्नका लागि सही विवरण भर्नुहोस्।',
  contactRequired:'पृष्ठ फेरि खोलेर सम्पर्क र आधारभूत विवरण पूरा गर्नुहोस्।',
  submitWindow:'कृपया खुला रहेको २०२७ जनवरी अनलाइन अडिसन चरण छान्नुहोस्।',
  accountEraseConfirm:'सुरक्षित नभएको खाता र विवरण स्थायी रूपमा मेट्ने? यो फेरि फर्काउन मिल्दैन।',
  accountErased:'खाता र सम्बन्धित विवरण मेटियो।',
  accountClosed:'खाता बन्द भयो। प्रतियोगिताका अभिलेख र अङ्क सुरक्षित छन्।',
  januaryTestNotice:'जनवरी २०२७ अनलाइन अडिसन — योग्यता जाँच गरिनेछ',
  ageProofHelp:'आयोजकले यीमध्ये कुनै एउटा कागजातबाट पहिचान जाँच गर्न सक्छन्। सार्वजनिक लिङ्कमा परिचयपत्र नराख्नुहोस्।',
  errAllow:'यो इमेल त्यस लगइनका लागि स्वीकृत छैन। ठेगाना जाँच्नुहोस् वा सामान्य दर्ता प्रयोग गर्नुहोस्।',
  feeCalculatorNote:'डेमो बढीमा पाँच भए पनि अनलाइन प्रारम्भिक छनोट निःशुल्क हो।',
  entryFeeStatus:'२०२७ जनवरी अनलाइन अडिसन दर्ता निःशुल्क छ।',
  preview:'Golden Himal Voice 2027 · आधिकारिक प्रतियोगिता पोर्टल',
  signupPublicTest:'निःशुल्क दर्ता खुला छ। आफूले प्रयोग गर्न सक्ने इमेल र सही विवरण भर्नुहोस्।',
  registrationWindowClosed:'हाल आवेदन खुला छैन। आधिकारिक सूचना हेर्नुहोस्।',
  backBoundary:'कर्मचारी पोर्टल आमन्त्रित आयोजक र निर्णायक खाताका लागि मात्र हो।'
 }
};
const stageCopy={
 pre_launch:{
  zh:{title:'距離 2027 正式海選報名開跑',desc:'2027 年 1 月 1 日 00:00（尼泊爾時間）準時開放線上免費報名，請先準備好您的演唱影片！',status:'2027 正式報名即將開跑',note:'2027 年 1 月 1 日 00:00（尼泊爾時間）起正式收件，免報名費。'},
  en:{title:'Countdown to Official 2027 Registration',desc:'Opens January 1, 2027, at 00:00 Nepal time. Prepare your 60–90-second singing video!',status:'Official 2027 registration opens soon',note:'Free online audition submissions open Jan 1, 2027 at 00:00 Nepal time.'},
  ne:{title:'२०२७ आधिकारिक दर्ता खुल्न बाँकी समय',desc:'नेपाल समयअनुसार २०२७ जनवरी १, राति १२:०० बाट आधिकारिक अनलाइन दर्ता सुरु हुन्छ!',status:'२०२७ आधिकारिक दर्ता छिट्टै खुल्दैछ',note:'नेपाल समयअनुसार २०२७ जनवरी १, राति १२:०० बाट निःशुल्क दर्ता सुरु हुन्छ।'}
 },
 audition_open:{
  zh:{title:'2027 年 1 月線上海選正式開放報名中',desc:'收件期間：2027 年 1 月 1 日至 1 月 31 日（尼泊爾時間）。歡迎年滿 18 歲歌唱愛好者免費報名！',status:'2027 線上海選正式報名中',note:'收件期間：2027 年 1 月 1 日至 1 月 31 日（尼泊爾時間），免報名費。'},
  en:{title:'Official 2027 Audition Registration Is Open',desc:'Open January 1–31, 2027 (Nepal time). Free online audition entry for singers aged 18+!',status:'Official 2027 audition is open now',note:'Free online submissions open January 1–31, 2027 (Nepal time).'},
  ne:{title:'२०२७ अनलाइन अडिसन दर्ता खुला छ',desc:'अवधि: २०२७ जनवरी १–३१ (नेपाल समय)। १८ वर्ष पूरा भएका गायकहरूले निःशुल्क दर्ता गर्न सक्नुहुन्छ!',status:'२०२७ अनलाइन अडिसन दर्ता खुला छ',note:'नेपाल समयअनुसार २०२७ जनवरी १–३१ सम्म निःशुल्क दर्ता खुला छ।'}
 },
 audition_judging:{
  zh:{title:'線上海選收件已截止・評審評選進行中',desc:'感謝踴躍報名！專業評審團隊正在評選作品，預計 2 月上旬公布 A／B 兩區共 100 名入選區域初賽名單。',status:'線上海選已截止・評審評選中',note:'兩區各取 50 人（共 100 人）晉級 2 月 12 日區域初賽；入選結果將於官網公告。'},
  en:{title:'Online Audition Closed — Judging in Progress',desc:'Thank you for entering! Professional judges are reviewing submissions; the 100 regional qualifiers (50 per area) will be announced in early February.',status:'Online audition closed · Judging in progress',note:'50 singers per area (100 total) advance to Feb 12 Regional Round 1; results posted here.'},
  ne:{title:'अनलाइन अडिसन बन्द · मूल्याङ्कन जारी छ',desc:'सहभागिताका लागि धन्यवाद! व्यावसायिक निर्णायकहरूले भिडियो मूल्याङ्कन गर्दै हुनुहुन्छ; फेब्रुअरी सुरुमा १०० जनाको सूची प्रकाशित हुनेछ।',status:'अनलाइन अडिसन बन्द · मूल्याङ्कन जारी',note:'प्रति क्षेत्र ५० (कुल १००) जना फेब्रुअरी १२ को क्षेत्रीय प्राथमिक चरणमा छनोट हुनेछन्।'}
 },
 round1_live:{
  zh:{title:'第二階段｜區域初賽進行中（100 → 40 人）',desc:'2 月 12 日起於 A 區布德沃爾（Butwal）與 B 區婆羅多布爾（Bharatpur）進行區域初賽，各區取 20 人晉級 3 月 5 日區域複賽。',status:'區域初賽階段（100 → 40 人）',note:'A 區 Butwal／B 區 Bharatpur 同步進行；最新晉級名單與通知請見最新公告頁。'},
  en:{title:'Stage 2 · Regional Round 1 Underway (100 → 40)',desc:'Regional Round 1 runs from Feb 12 in Area A (Butwal) and Area B (Bharatpur), advancing 20 per area (40 total) to the Mar 5 Semi-Final.',status:'Regional Round 1 underway (100 → 40)',note:'Held in Area A (Butwal) & Area B (Bharatpur); check Latest Updates for advancing lists.'},
  ne:{title:'दोस्रो चरण · क्षेत्रीय प्राथमिक चरण जारी (100 → 40)',desc:'फेब्रुअरी १२ देखि क्षेत्र A बुटवल र क्षेत्र B भरतपुरमा क्षेत्रीय प्राथमिक चरण हुँदैछ; कुल ४० जना मार्च ५ को सेमिफाइनलमा पुग्नेछन्।',status:'क्षेत्रीय प्राथमिक चरण (100 → 40)',note:'क्षेत्र A बुटवल र क्षेत्र B भरतपुरमा सञ्चालन; नतिजाका लागि नयाँ सूचना हेर्नुहोस्।'}
 },
 semifinal_live:{
  zh:{title:'第三階段｜區域複賽進行中（40 → 20 人）',desc:'3 月 5 日起 A、B 兩區 40 強展開區域複賽，各區取 10 人晉級 3 月 12 日區域決賽 PK。',status:'區域複賽階段（40 → 20 人）',note:'兩區各取 10 人晉級 3 月 12 日區域決賽 PK；最新公告將即時更新。'},
  en:{title:'Stage 3 · Regional Semi-Final Underway (40 → 20)',desc:'From Mar 5, 40 singers compete across Areas A & B, advancing 10 per area (20 total) to the Mar 12 Regional Final PK.',status:'Regional Semi-Final underway (40 → 20)',note:'10 per area advance to the Mar 12 Regional Final PK; check Latest Updates.'},
  ne:{title:'तेस्रो चरण · क्षेत्रीय सेमिफाइनल जारी (40 → 20)',desc:'मार्च ५ देखि दुवै क्षेत्रका ४० प्रतियोगीबीच सेमिफाइनल हुँदैछ; प्रति क्षेत्र १० जना मार्च १२ को क्षेत्रीय फाइनल PK मा पुग्नेछन्।',status:'क्षेत्रीय सेमिफाइनल (40 → 20)',note:'प्रति क्षेत्र १० जना मार्च १२ को क्षेत्रीय फाइनलमा पुग्नेछन्।'}
 },
 regional_final_live:{
  zh:{title:'第四階段｜區域決賽 PK 暨 10 強總決賽備戰期',desc:'3 月 12 日兩區 5 對 PK 誕生 10 強並頒發區域獎金（NPR 98,000）；3 月中～4 月中進行自願賽前培訓，全力迎接 4 月 14 日季度總決賽！',status:'區域決賽 PK 暨總決賽倒數中',note:'兩區共 10 強將於 4 月 14 日齊聚 NP Rajahar Golden Himal Palace 進行季度總決賽！'},
  en:{title:'Stage 4 · Regional Final PK & Road to Grand Final',desc:'Mar 12 PK matches crown the 10 finalists and award NPR 98,000 in regional prizes, followed by voluntary training ahead of the Apr 14 Grand Final!',status:'Regional Final PK & Grand Final countdown',note:'10 finalists compete at NP Rajahar Golden Himal Palace on April 14, 2027!'},
  ne:{title:'चौथो चरण · क्षेत्रीय फाइनल PK र ग्रान्ड फाइनल तयारी',desc:'मार्च १२ को PK बाट १० फाइनलिस्ट छनोट भई क्षेत्रीय पुरस्कार (NPR 98,000) प्रदान गरिन्छ; अप्रिल १४ को ग्रान्ड फाइनलको तयारी जारी छ!',status:'क्षेत्रीय फाइनल PK र ग्रान्ड फाइनल तयारी',note:'अप्रिल १४ मा NP Rajahar Golden Himal Palace मा १० फाइनलिस्टबीच ग्रान्ड फाइनल हुँदैछ!'}
 },
 grand_final_live:{
  zh:{title:'第五階段｜2027 季度總決賽盛典進行中！',desc:'4 月 14 日於 NP Rajahar Golden Himal Palace 盛大登場！兩區 10 強同台決戰（官網有效投票 51%＋專業評審平均 49%），角逐總決賽總獎金 NPR 235,000！',status:'季度總決賽盛典進行中！',note:'NP Rajahar Golden Himal Palace 現場決戰・官網投票 51% + 專業評審 49%。'},
  en:{title:'Stage 5 · 2027 Quarterly Grand Final Is Live!',desc:'Live on April 14 at NP Rajahar Golden Himal Palace! 10 finalists compete for NPR 235,000 (51% official website votes + 49% professional judges).',status:'Quarterly Grand Final is live!',note:'Live at NP Rajahar Golden Himal Palace · 51% official votes + 49% judges.'},
  ne:{title:'पाँचौँ चरण · २०२७ त्रैमासिक ग्रान्ड फाइनल जारी छ!',desc:'अप्रिल १४ मा NP Rajahar Golden Himal Palace मा १० फाइनलिस्टबीच भव्य प्रतिस्पर्धा (आधिकारिक मत ५१% + निर्णायक ४९%)!',status:'त्रैमासिक ग्रान्ड फाइनल जारी छ!',note:'NP Rajahar Golden Himal Palace मा प्रत्यक्ष · ५१% आधिकारिक मत + ४९% निर्णायक।'}
 },
 season_complete:{
  zh:{title:'2027 第一季圓滿落幕・感謝全尼泊爾共襄盛舉',desc:'感謝所有參賽歌手、評審、合作電台與觀眾的支持！得獎榮譽與下一季開賽時間請持續關注官網最新公告。',status:'2027 第一季圓滿落幕',note:'感謝參與 Voice of Golden Himal 2027；下一季賽程將於官網公告。'},
  en:{title:'2027 Season 1 Complete — Thank You, Nepal!',desc:'Thank you to every singer, judge, partner station, and supporter! Stay tuned to Latest Updates for winner highlights and upcoming seasons.',status:'2027 Season 1 complete',note:'Thank you for joining Voice of Golden Himal 2027; next season dates will be posted here.'},
  ne:{title:'२०२७ सिजन १ भव्य रूपमा सम्पन्न — धन्यवाद!',desc:'सबै सहभागी गायक, निर्णायक, सहयोगी रेडियो र दर्शकलाई हार्दिक धन्यवाद! आगामी सिजनको जानकारीका लागि वेबसाइट हेर्दै रहनुहोस्।',status:'२०२७ सिजन १ सम्पन्न',note:'Voice of Golden Himal 2027 मा सहभागिताका लागि धन्यवाद; अर्को सिजन छिट्टै घोषणा हुनेछ।'}
 }
};
let info=null,offset=0,midnightRefreshScheduled=false;
const lang=()=>['en','ne','zh'].includes(window.GHVLocale?.lang)?window.GHVLocale.lang:(document.documentElement.lang?.startsWith('zh')?'zh':document.documentElement.lang?.startsWith('ne')?'ne':'en');
function currentStage(){
 if(!info||info.officialMode!==true)return null;
 if(info.competitionStage&&stageCopy[info.competitionStage])return info.competitionStage;
 if(info.phase==='official_countdown')return 'pre_launch';
 if(info.phase==='official_open')return 'audition_open';
 if(info.phase==='closed')return 'audition_judging';
 return null;
}
const officialStaffMap={
 '工作人員後台僅供受邀測試帳號使用。':'工作人員後台僅供受邀主辦與評審帳號使用。',
 '測試階段｜全庫有效報名':'2027 正式賽季｜全庫有效報名',
 '測試報名筆數':'總報名筆數',
 '網站狀態｜目前為測試階段':'網站狀態｜2027 正式賽季',
 '正式報名：尚未開放':'正式報名：已啟用',
 '測試報名與正式報名分開計算。海選免費；本階段不處理線上付款。':'2027 線上海選免費報名；本階段不處理線上付款。',
 '海選、初選與晉級賽由前線自行評選，平台不要求線上打分。決賽評分僅供受邀測試，正式使用待確認。':'海選、初選與晉級賽依賽程評選。請於後台核對報名資料與評分紀錄。'
};
let lastWindowEventKey='';
function applyOfficialBranding(){
 const active=info?.officialMode===true;
 if(document.body){
  if(active)document.body.dataset.ghvOfficialMode='true';
  else delete document.body.dataset.ghvOfficialMode;
 }
 const stageKey=currentStage();
 if(document.body){
  if(stageKey)document.body.dataset.ghvStage=stageKey;
  else delete document.body.dataset.ghvStage;
 }
 window.GHVLocale?.setOfficial?.(active?officialCopy:null);
 if(info)document.querySelectorAll('.test-site-banner').forEach(el=>{el.hidden=true});
 document.querySelectorAll('[data-staff-text]').forEach(el=>{
  const key=el.dataset.staffText;
  if(active&&officialStaffMap[key]){
   if(!el.dataset.staffTextTest)el.dataset.staffTextTest=key;
   el.dataset.staffText=officialStaffMap[key];
   el.textContent=window.GHVStaffLocale?window.GHVStaffLocale(el.dataset.staffText):el.dataset.staffText;
  }else if(!active&&el.dataset.staffTextTest){
   el.dataset.staffText=el.dataset.staffTextTest;
   delete el.dataset.staffTextTest;
   el.textContent=window.GHVStaffLocale?window.GHVStaffLocale(el.dataset.staffText):el.dataset.staffText;
  }
 });
 document.querySelectorAll('.organizer-eyebrow').forEach(el=>{
  if(active&&/TEST/i.test(el.textContent||'')){
   if(!el.dataset.testText)el.dataset.testText=el.textContent;
   el.textContent='GOLDEN HIMAL VOICE · 2027';
  }else if(!active&&el.dataset.testText){
   el.textContent=el.dataset.testText;
   delete el.dataset.testText;
  }
 });
 const eventKey=[active,info?.phase||'',stageKey||'',lang(),Boolean(info?.testSubmissionsAllowed),Boolean(info?.officialSubmissionsAllowed)].join('|');
 if(eventKey!==lastWindowEventKey){
  lastWindowEventKey=eventKey;
  window.dispatchEvent(new CustomEvent('ghv:windowchange',{detail:{officialMode:active,phase:info?.phase||null,competitionStage:stageKey,testSubmissionsAllowed:Boolean(info?.testSubmissionsAllowed),officialSubmissionsAllowed:Boolean(info?.officialSubmissionsAllowed)}}));
 }
 if(!active)return;
 const l=lang();
 const oc=Object.assign({},officialCopy[l]||officialCopy.en);
 const sc=stageKey&&stageCopy[stageKey]?(stageCopy[stageKey][l]||stageCopy[stageKey].en):null;
 if(sc){
  oc.publicRegistrationStatus=sc.status;
  oc.publicRegistrationNote=sc.note;
  oc.journeyStatus=sc.title+' — '+sc.note;
  oc.registrationPrepareStatus=sc.title+(l==='zh'?'。':' — ')+sc.note;
  oc.printBriefState=sc.title+(l==='zh'?'｜':' · ')+sc.note;
 }
 document.querySelectorAll('[data-l],[data-t]').forEach(el=>{
  const key=el.dataset.l||el.dataset.t;
  if(key&&Object.hasOwn(oc,key))el.textContent=oc[key];
 });
 const manageNote=document.getElementById('member-manage-note');
 if(manageNote&&/測試|TEST/i.test(manageNote.textContent||'')){manageNote.textContent=oc.manageEmptyNote;}
 const authIntro=document.getElementById('member-auth-intro');
 if(authIntro&&/測試|TEST|परीक्षण/i.test(authIntro.textContent||'')){
  authIntro.textContent={
   zh:'請使用 Email 驗證登入，或使用帳號密碼登入開始正式報名。',
   en:'Sign in with Email verification or username/password to submit your official entry.',
   ne:'आधिकारिक आवेदनका लागि इमेल प्रमाणीकरण वा खाता लगइन प्रयोग गर्नुहोस्।'
  }[l]||'Sign in with Email verification or username/password to submit your official entry.';
 }
 const legacySummary=document.getElementById('email-legacy-summary');
 if(legacySummary&&/測試|TEST|परीक्षण/i.test(legacySummary.textContent||'')){
  legacySummary.textContent={
   zh:'使用 Email 驗證碼登入',
   en:'Sign in with Email verification code',
   ne:'इमेल प्रमाणीकरण कोडबाट लगइन'
  }[l]||'Sign in with Email verification code';
 }
 if(document.body?.dataset.page==='portal'&&sc){
  const phoneFacts=document.querySelector('.phone-event [data-p="phoneFacts"]');
  const phoneApplyLabel=document.querySelector('.phone-event [data-p="phoneApply"]');
  const phoneApplyLink=document.querySelector('.phone-event .phone-apply');
  if(stageKey==='audition_open'){
   if(phoneFacts)phoneFacts.textContent={
    zh:'2027/1/1–1/31 正式報名中 · 免費 · 18+ 單一組別',
    en:'Open Jan 1–31, 2027 · Free · Age 18+ · One division',
    ne:'२०२७ जनवरी १–३१ दर्ता खुला · निःशुल्क · १८+ एक समूह'
   }[l]||'Open Jan 1–31, 2027 · Free · Age 18+ · One division';
  }else if(stageKey!=='pre_launch'){
   if(phoneFacts)phoneFacts.textContent=sc.status;
   if(phoneApplyLabel)phoneApplyLabel.textContent={
    zh:'查看我的報名',
    en:'My entry & status',
    ne:'मेरो दर्ता हेर्नुहोस्'
   }[l]||'My entry & status';
   if(phoneApplyLink)phoneApplyLink.setAttribute('href','./member.html#login');
  }
 }
 const pwMap={intro:'pwIntro',create:'pwCreate',doCreate:'pwDoCreate',ready:'pwReady'};
 document.querySelectorAll('[data-pw]').forEach(el=>{
  const mapped=pwMap[el.dataset.pw];
  if(mapped&&oc[mapped])el.textContent=oc[mapped];
 });
}
function draw(){
 applyOfficialBranding();
 if(!root||!heading||!note||!clock)return;
 const l=lang(),t=text[l],state=info?.phase&&t[info.phase]?info.phase:'unavailable';
 const stageKey=currentStage();
 const sc=stageKey&&stageCopy[stageKey]?(stageCopy[stageKey][l]||stageCopy[stageKey].en):null;
 const [title,description]=sc?[sc.title,sc.desc]:t[state];
 heading.textContent=title;note.textContent=description;
 root.dataset.phase=state;
 if(stageKey)root.dataset.stage=stageKey;
 const formButton=document.querySelector('#application-form button[type="submit"]');
 if(formButton&&info){formButton.dataset.windowBlocked=String(!info.testSubmissionsAllowed);formButton.disabled=formButton.dataset.windowBlocked==='true'||formButton.dataset.entriesBlocked==='true';}
 if(!info||state==='official_open'||state==='closed'||state==='awaiting_launch_approval'){
  clock.hidden=true;clock.textContent='';return;
 }
 const left=Math.max(0,Date.parse(info.opensAt)-(Date.now()+offset));
 if(!Number.isFinite(left)||left===0){
  clock.hidden=true;clock.textContent='';
  if(info?.phase==='official_countdown'&&!midnightRefreshScheduled){
   midnightRefreshScheduled=true;
   setTimeout(()=>{midnightRefreshScheduled=false;refresh();},1500);
  }
  return;
 }
 const minutes=Math.ceil(left/60000);
 const days=Math.floor(minutes/(24*60));
 const hours=Math.floor((minutes%(24*60))/60);
 const mins=minutes%60;
 clock.hidden=false;
 clock.textContent=[days+t.day,hours+t.hour,mins+t.minute].join(' · ');
}
async function refresh(){
 try{
  const res=await fetch('/api/staging/registration-window',{cache:'no-store',credentials:'same-origin'});
  if(!res.ok)throw Error('window_unavailable');
  const data=await res.json();
  if(data.ok!==true||typeof data.opensAt!=='string'||!data.serverNow)throw Error('window_unavailable');
  info=data;
  offset=Date.parse(data.serverNow)-Date.now();
 }catch{info=null}
 draw();
}
window.addEventListener('ghv:languagechange',draw);
document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>queueMicrotask(draw)));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
refresh();
setInterval(draw,30000);
setInterval(refresh,300000);
})();
