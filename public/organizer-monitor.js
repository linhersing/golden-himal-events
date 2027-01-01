// Organizer-only read-only registration funnel & bottleneck monitor UI.
// Safe DOM rendering only (no innerHTML). Zero PII displayed or requested.
(()=>{'use strict';
 const AUTO_REFRESH_MS=60000;
 const COPY={
  zh:{
   eyebrow:'系統監控 · 唯讀即時追蹤',
   title:'報名流程追蹤與卡關監控',
   subtitle:'直接讀取現有資料庫統計，不改動選手報名主程式；每 60 秒自動更新，讓您即時掌握選手停在哪個步驟。',
   refresh:'立即重新整理',
   refreshing:'讀取中…',
   lastChecked:'最後更新：',
   lastSubmit:'最新送出報名：',
   noSubmit:'尚無有效報名',
   minsAgo:n=>`${n} 分鐘前`,
   hoursAgo:n=>`${n} 小時前`,
   daysAgo:n=>`${n} 天前`,
   justNow:'剛剛',
   nepalDay:'尼泊爾日期：',
   apiError:'暫時無法讀取監控統計，請點「立即重新整理」重試（不會誤顯示為 0）。',
   healthOk:'🟢 報名通道運作順暢，目前沒有異常卡關',
   healthWarn:'🟡 偵測到部分卡關提醒，建議留意以下項目',
   healthCrit:'🔴 偵測到重要異常，請立即確認以下環節',
   alerts:{
    otp_send_failed:m=>({title:`今日驗證信疑似寄送異常（${m} 筆）`,action:'請立刻查看下方 Resend 額度與發信紀錄，確認是否到達每日上限或遭拒收。'}),
    otp_login_drop:m=>({title:`請求驗證碼後完成登入比例偏低（${m}%）`,action:'可能信件跑進垃圾郵件或寄送延遲；建議檢查 Resend 紀錄並測試收信。'}),
    video_upload_failures:m=>({title:`近 24 小時影片上傳失敗或卡住（${m} 筆）`,action:'請檢查下方 Cloudflare Stream 容量與「影片上傳紀錄」，必要時引導改貼外部連結。'}),
    uploaded_video_not_submitted:m=>({title:`有 ${m} 位選手傳完影片但尚未送出報名`,action:'可能忘記勾選同意條款或漏填必填欄位；可留意是否有客服詢問。'}),
    logged_in_not_submitted:m=>({title:`已登入但未送出報名比例偏高（${m}%）`,action:'選手可能停在資料填寫或影片準備步驟，屬常見流失點，建議持續觀察。'}),
    high_visits_no_otp:m=>({title:`今日造訪達 ${m} 人，但尚無人請求驗證碼`,action:'請確認報名頁入口與真人驗證（Turnstile）是否正常載入。'}),
    review_mail_failed:m=>({title:`有 ${m} 封審核通知信寄送失敗`,action:'請至「① 主辦審核」查看或改以 WhatsApp / Email 聯繫該選手。'})
   },
   stuckHeading:'現在停在哪裡（即時快照）',
   stuckOnline:'目前在線／登入中',
   stuckOnlineSub:(on,ses)=>`網站 ${on} 人在線 · ${ses} 位會員登入中`,
   stuckOtp:'問了驗證碼還沒登入',
   stuckOtpSub:'尚未完成 6 碼驗證',
   stuckForm:'已登入還沒送出報名',
   stuckFormSub:'停在填寫資料或準備影片',
   stuckVideo:'影片傳好還沒按送出',
   stuckVideoSub:(flight,inv)=>`上傳中 ${flight} · 24h 異常 ${inv}`,
   funnelHeading:'報名 6 階段轉換漏斗',
   periodTotal:'全部累計',
   periodToday:'今日（尼泊爾時間）',
   stage1:'① 官網造訪',
   stage1Note:'匿名瀏覽人次（每 30 分鐘重計）',
   stage2:'② 請求 Email 驗證碼',
   stage2Note:n=>`累計寄出 ${n} 封會員驗證碼`,
   stage3:'③ 成功驗證登入',
   stage3Note:'較第 ② 步登入成功率',
   stage4:'④ 開始手機直傳影片',
   stage4Note:'改貼 YouTube / Drive 連結者會跳過此步',
   stage5:'⑤ 影片驗證就緒',
   stage5Note:'較第 ④ 步影片通過率',
   stage6:'⑥ 完成送出報名',
   stage6Note:'較第 ③ 步登入後完成率（排除回收桶）',
   convLabel:p=>`${p}%`,
   noBase:'—',
   breakdownsHeading:'交叉分布（選手來源與進度）',
   langTitle:'三語使用分布（已登入選手）',
   langNe:'尼泊爾文 (NE)',
   langEn:'英文 (EN)',
   langZh:'中文 (ZH)',
   langUnknown:'未記錄',
   uploadTitle:'影片提交方式（有效報名）',
   uploadDirect:'手機直接上傳',
   uploadLink:'外部影片連結',
   regionTitle:'參賽賽區分布（有效報名）',
   regionA:'A 區 · Butwal',
   regionB:'B 區 · Bharatpur',
   regionOther:'未指定賽區',
   reviewTitle:'主辦審核進度（有效報名）',
   revPending:'待審核',
   revSupplement:'48h 補件中',
   revApproved:'已核准',
   revRejected:'未通過',
   mailNote:(failed,queued)=>failed>0||queued>0?`審核通知佇列：待寄 ${queued} 封 · 失敗 ${failed} 封`:'審核通知信佇列正常（0 失敗）',
   healthLightsHeading:'全站與影片上傳健康總覽',
   lightLabels:{green:'🟢 正常健康',yellow:'🟡 需留意',red:'🔴 異常'},
   groups:{video:'影片上傳與播放',site:'全站基礎服務'},
   modeLabels:{testing:'測試模式',official_countdown:'開賽倒數中',official_open:'正式開放中',closed:'報名已截止'},
   checkTitles:{
    video_upload_engine:'手機／電腦影片直傳',
    video_supplement_upload:'48 小時補件影片直傳',
    video_playback_embed:'站內影片播放與嵌入',
    email_delivery:'驗證信與通知信',
    registration_db:'報名系統與資料庫',
    turnstile_site:'真人驗證與造訪偵測'
   },
   checkReasons:{
    healthy:(id,m)=>{
     if(id==='video_upload_engine')return `雲端連線正常｜已用 ${m.percentUsed??0}%｜剩 ${m.remainingMinutes??'—'} 分鐘`;
     if(id==='video_supplement_upload')return '補件影片直傳通道就緒';
     if(id==='video_playback_embed')return '直傳播放器與 YouTube 來源標頭正常';
     if(id==='email_delivery')return m.serverPlan==='pro'?`寄信正常｜今日已寄 ${m.todayMailSent??0} 封（Pro）`:`寄信正常｜今日已寄 ${m.todayMailSent??0} / 100 封`;
     if(id==='registration_db')return `資料庫正常｜有效報名 ${m.submittedTotal??0} 筆（今日 ${m.submittedToday??0}）`;
     return `防護與流量正常｜在線 ${m.onlineNow??0} 人｜今日 ${m.todayVisits??0}`;
    },
    config_missing:()=>'影片直傳開關、金鑰或資料表設定不完整，請立刻通知工程檢查。',
    stream_api_unreachable:()=>'暫時無法連上 Cloudflare Stream 偵測容量，請確認金鑰與服務狀態。',
    quota_critical:(_,m)=>`雲端影片空間告急（已用 ${m.percentUsed??'—'}%，剩 ${m.remainingMinutes??0} 分鐘），請加購或引導貼外部連結。`,
    upload_failures_high:(_,m)=>`近 24 小時上傳異常偏高（失敗 ${m.videoInvalid24h??0} · 卡住 ${m.videoStuck??0}），請立刻排查。`,
    invite_only:()=>'目前僅限受邀帳號直傳，尚未對全部會員開放。',
    quota_warning:(_,m)=>`影片空間已達 ${m.percentUsed??'—'}%（剩 ${m.remainingMinutes??'—'} 分鐘），建議留意容量。`,
    uploads_need_attention:(_,m)=>`偵測到上傳卡住 ${m.videoStuck??0} 筆或失敗 ${m.videoInvalid24h??0} 筆，建議觀察紀錄。`,
    supplement_unavailable:()=>'48 小時補件影片直傳尚未完整就緒，請檢查欄位或開關。',
    engine_down:()=>'因主要影片直傳異常，補件上傳也會受影響，請先排查上方紅燈。',
    engine_warning:()=>'主要影片直傳出現黃燈提醒，補件上傳請一併留意。',
    player_not_configured:()=>'私人播放器網域或金鑰未設定完成，直傳影片可能無法預覽。',
    stream_probe_unverified:()=>'尚未能向 Cloudflare Stream 確認播放器連線狀態。',
    referrer_blocked:()=>'後台頁首來源標頭非 strict-origin-when-cross-origin，YouTube 可能再現錯誤 153。',
    mail_not_configured:()=>'寄信服務金鑰或寄件人尚未設定完成，選手可能收不到驗證碼。',
    otp_send_failed:(_,m)=>`今日有 ${m.otpFailedToday??0} 筆驗證信疑似寄送失敗，請立即查看 Resend。`,
    mail_quota_critical:(_,m)=>`今日寄信達 ${m.todayMailSent??0} / 100 封免費上限，即將停寄驗證碼。`,
    review_mail_failed:(_,m)=>`有 ${m.reviewMailFailed??0} 封審核通知信失敗，請補寄或改用 WhatsApp。`,
    otp_login_drop:()=>'要了驗證碼卻沒完成登入的比例偏高，請留意信件是否掉垃圾桶。',
    mail_quota_warning:(_,m)=>`今日已寄 ${m.todayMailSent??0} / 100 封，接近免費版單日上限。`,
    db_unavailable:()=>'核心報名資料表或後端開關未就緒，請立刻排查。',
    funnel_attention:()=>'有部分選手停在登入或傳完影片未送出，請看下方提醒。',
    turnstile_missing:()=>'後台已啟用真人驗證，但缺少 Turnstile 金鑰設定。',
    turnstile_optional_missing:()=>'尚未設定完整 Turnstile 金鑰，建議開賽前確認。',
    traffic_unavailable:()=>'網站造訪統計資料表尚未就緒，但不影響選手報名。'
   }
  },
  en:{
   eyebrow:'SYSTEM MONITOR · READ-ONLY LIVE TRACKING',
   title:'Registration Funnel & Bottleneck Monitor',
   subtitle:'Reads existing database counts only without touching contestant registration code. Auto-refreshes every 60s so you see where singers drop off.',
   refresh:'Refresh now',
   refreshing:'Loading...',
   lastChecked:'Updated: ',
   lastSubmit:'Latest submission: ',
   noSubmit:'No active submissions yet',
   minsAgo:n=>`${n} min ago`,
   hoursAgo:n=>`${n} hr ago`,
   daysAgo:n=>`${n} d ago`,
   justNow:'Just now',
   nepalDay:'Nepal date: ',
   apiError:'Could not load monitor metrics. Click Refresh to try again (zeros are never fabricated).',
   healthOk:'🟢 Registration funnel is healthy with no bottleneck alerts.',
   healthWarn:'🟡 Attention recommended: check the bottleneck items below.',
   healthCrit:'🔴 Critical issue detected: please inspect the items below right away.',
   alerts:{
    otp_send_failed:m=>({title:`OTP email send issue today (${m})`,action:'Check Resend quota and delivery logs below for daily limits or rejections.'}),
    otp_login_drop:m=>({title:`Low OTP-to-login rate (${m}%)`,action:'Emails may be delayed or landing in spam. Check Resend logs and run a quick inbox test.'}),
    video_upload_failures:m=>({title:`Video upload failures or stuck items in 24h (${m})`,action:'Check Cloudflare Stream storage below and upload diagnostics; switch entrants to external links if needed.'}),
    uploaded_video_not_submitted:m=>({title:`${m} singer(s) finished uploading a video but have not submitted`,action:'They may have missed required checkboxes or fields. Watch for support messages.'}),
    logged_in_not_submitted:m=>({title:`High share of signed-in singers have not submitted (${m}%)`,action:'Common drop-off while filling details or recording a video. Keep monitoring.'}),
    high_visits_no_otp:m=>({title:`${m} visits today with zero OTP requests`,action:'Verify the signup page and Turnstile human verification load cleanly.'}),
    review_mail_failed:m=>({title:`${m} review notification email(s) failed`,action:'Check tab 1 review list and contact affected singers by WhatsApp or email.'})
   },
   stuckHeading:'Where singers are paused right now',
   stuckOnline:'Online / Signed in',
   stuckOnlineSub:(on,ses)=>`${on} browsing now · ${ses} signed-in sessions`,
   stuckOtp:'Requested OTP, not logged in',
   stuckOtpSub:'Have not completed 6-digit code yet',
   stuckForm:'Logged in, not submitted',
   stuckFormSub:'Filling form or preparing video',
   stuckVideo:'Video ready, not submitted',
   stuckVideoSub:(flight,inv)=>`In-flight ${flight} · 24h invalid ${inv}`,
   funnelHeading:'6-Stage Registration Funnel',
   periodTotal:'All-time total',
   periodToday:'Today (Nepal time)',
   stage1:'1. Website visits',
   stage1Note:'Anonymous sessions (resets after 30 min idle)',
   stage2:'2. Requested Email OTP',
   stage2Note:n=>`${n} member OTP email(s) sent`,
   stage3:'3. Verified & signed in',
   stage3Note:'Conversion from stage 2',
   stage4:'4. Started direct upload',
   stage4Note:'External YouTube / Drive links skip this step',
   stage5:'5. Video verified ready',
   stage5Note:'Conversion from stage 4',
   stage6:'6. Submitted application',
   stage6Note:'Conversion from stage 3 (excludes recycle bin)',
   convLabel:p=>`${p}%`,
   noBase:'—',
   breakdownsHeading:'Cross-Tab Breakdown',
   langTitle:'Language split (signed-in singers)',
   langNe:'Nepali (NE)',
   langEn:'English (EN)',
   langZh:'Chinese (ZH)',
   langUnknown:'Unknown',
   uploadTitle:'Video method (active entries)',
   uploadDirect:'Direct upload',
   uploadLink:'External video link',
   regionTitle:'Competition region (active entries)',
   regionA:'Area A · Butwal',
   regionB:'Area B · Bharatpur',
   regionOther:'Unspecified',
   reviewTitle:'Review status (active entries)',
   revPending:'Pending review',
   revSupplement:'48h supplement',
   revApproved:'Approved',
   revRejected:'Not approved',
   mailNote:(failed,queued)=>failed>0||queued>0?`Review mail queue: ${queued} queued · ${failed} failed`:'Review mail queue healthy (0 failed)',
   healthLightsHeading:'Site & Video Upload Health',
   lightLabels:{green:'🟢 Healthy',yellow:'🟡 Watch',red:'🔴 Issue'},
   groups:{video:'Video Upload & Playback',site:'Core Site Services'},
   modeLabels:{testing:'Testing mode',official_countdown:'Countdown',official_open:'Official open',closed:'Closed'},
   checkTitles:{
    video_upload_engine:'Direct Video Upload',
    video_supplement_upload:'48h Supplement Upload',
    video_playback_embed:'In-Page Video Playback',
    email_delivery:'OTP & Notice Email',
    registration_db:'Registration & Database',
    turnstile_site:'Human Check & Traffic'
   },
   checkReasons:{
    healthy:(id,m)=>{
     if(id==='video_upload_engine')return `Cloudflare connected · ${m.percentUsed??0}% used · ${m.remainingMinutes??'—'} min left`;
     if(id==='video_supplement_upload')return 'Supplement direct upload is ready';
     if(id==='video_playback_embed')return 'Stream player & YouTube origin policy OK';
     if(id==='email_delivery')return m.serverPlan==='pro'?`Healthy · ${m.todayMailSent??0} sent today (Pro)`:`Healthy · ${m.todayMailSent??0} / 100 sent today`;
     if(id==='registration_db')return `DB healthy · ${m.submittedTotal??0} active (${m.submittedToday??0} today)`;
     return `Healthy · ${m.onlineNow??0} online · ${m.todayVisits??0} today`;
    },
    config_missing:()=>'Video upload flags, keys, or tables are incomplete.',
    stream_api_unreachable:()=>'Could not reach Cloudflare Stream to verify storage.',
    quota_critical:(_,m)=>`Stream storage critical (${m.percentUsed??'—'}% used, ${m.remainingMinutes??0} min left).`,
    upload_failures_high:(_,m)=>`High upload issues in 24h (${m.videoInvalid24h??0} invalid · ${m.videoStuck??0} stuck).`,
    invite_only:()=>'Direct upload is still limited to invited accounts.',
    quota_warning:(_,m)=>`Stream storage at ${m.percentUsed??'—'}% (${m.remainingMinutes??'—'} min left).`,
    uploads_need_attention:(_,m)=>`${m.videoStuck??0} stuck or ${m.videoInvalid24h??0} invalid upload(s) detected.`,
    supplement_unavailable:()=>'48h supplement direct upload is not fully configured.',
    engine_down:()=>'Affected by main video upload outage above.',
    engine_warning:()=>'Main video upload shows a watch notice above.',
    player_not_configured:()=>'Private player host or Stream credentials missing.',
    stream_probe_unverified:()=>'Could not confirm Stream player status via API.',
    referrer_blocked:()=>'Backoffice referrer meta is not strict-origin-when-cross-origin; YouTube Error 153 may return.',
    mail_not_configured:()=>'Email provider key or sender is not configured.',
    otp_send_failed:(_,m)=>`${m.otpFailedToday??0} OTP email send issue(s) today.`,
    mail_quota_critical:(_,m)=>`${m.todayMailSent??0} / 100 free daily emails sent.`,
    review_mail_failed:(_,m)=>`${m.reviewMailFailed??0} review notification email(s) failed.`,
    otp_login_drop:()=>'Low OTP-to-login rate; check spam folder delivery.',
    mail_quota_warning:(_,m)=>`${m.todayMailSent??0} / 100 daily emails used.`,
    db_unavailable:()=>'Core registration tables or backend flag unavailable.',
    funnel_attention:()=>'Some entrants paused before submitting; see alerts above.',
    turnstile_missing:()=>'Turnstile is required but keys are missing.',
    turnstile_optional_missing:()=>'Turnstile keys are not fully configured.',
    traffic_unavailable:()=>'Traffic stats table not ready (registration unaffected).'
   }
  },
  ne:{
   eyebrow:'प्रणाली निगरानी · प्रत्यक्ष तथ्याङ्क',
   title:'आवेदन प्रवाह र अवरोध निगरानी',
   subtitle:'मुख्य दर्ता प्रणाली नछोइकन हालकै डाटाबेसबाट तथ्याङ्क पढिन्छ। हरेक ६० सेकेन्डमा स्वतः ताजा हुन्छ।',
   refresh:'अहिले ताजा गर्नुहोस्',
   refreshing:'लोड हुँदैछ…',
   lastChecked:'पछिल्लो अद्यावधिक: ',
   lastSubmit:'पछिल्लो आवेदन: ',
   noSubmit:'अझै सक्रिय आवेदन छैन',
   minsAgo:n=>`${n} मिनेट अघि`,
   hoursAgo:n=>`${n} घण्टा अघि`,
   daysAgo:n=>`${n} दिन अघि`,
   justNow:'भर्खरै',
   nepalDay:'नेपाल मिति: ',
   apiError:'निगरानी तथ्याङ्क लोड भएन। कृपया पुनः प्रयास गर्नुहोस् (० देखाइने छैन)।',
   healthOk:'🟢 आवेदन प्रणाली सामान्य छ, अहिले कुनै अवरोध चेतावनी छैन।',
   healthWarn:'🟡 केही चरणमा ध्यान दिन आवश्यक छ, तलका बुँदा हेर्नुहोस्।',
   healthCrit:'🔴 महत्वपूर्ण समस्या देखियो, कृपया तलका विवरण तुरुन्तै जाँच गर्नुहोस्।',
   alerts:{
    otp_send_failed:m=>({title:`आज OTP इमेल पठाउन समस्या (${m})`,action:'तल Resend कोटा र इमेल लग जाँच गर्नुहोस्।'}),
    otp_login_drop:m=>({title:`OTP पछि लगइन दर कम (${m}%)`,action:'इमेल स्प्याममा गएको वा ढिलो भएको हुन सक्छ। Resend लग र इनबक्स परीक्षण गर्नुहोस्।'}),
    video_upload_failures:m=>({title:`२४ घण्टामा भिडियो अपलोड असफल वा अड्किएको (${m})`,action:'तल Cloudflare Stream क्षमता र अपलोड विवरण जाँच गर्नुहोस्।'}),
    uploaded_video_not_submitted:m=>({title:`${m} प्रतियोगीले भिडियो अपलोड गरे तर पेश गरेका छैनन्`,action:'आवश्यक कोठा वा सहमति चिह्न छुटेको हुन सक्छ।'}),
    logged_in_not_submitted:m=>({title:`लगइन गरेर आवेदन पेश नगर्ने दर उच्च (${m}%)`,action:'विवरण वा भिडियो तयारी चरणमा रोकिएको हुन सक्छ।'}),
    high_visits_no_otp:m=>({title:`आज ${m} भ्रमण भए तर OTP अनुरोध शून्य छ`,action:'दर्ता पृष्ठ र Turnstile मानव प्रमाणीकरण सामान्य छ कि छैन जाँच गर्नुहोस्।'}),
    review_mail_failed:m=>({title:`${m} समीक्षा सूचना इमेल असफल भयो`,action:'पहिलो ट्याबमा जाँच गरी WhatsApp वा इमेलबाट सम्पर्क गर्नुहोस्।'})
   },
   stuckHeading:'प्रतियोगीहरू अहिले कहाँ रोकिएका छन्',
   stuckOnline:'अनलाइन / लगइन',
   stuckOnlineSub:(on,ses)=>`${on} जना साइटमा · ${ses} लगइन सत्र`,
   stuckOtp:'OTP मागे तर लगइन छैन',
   stuckOtpSub:'६ अङ्कको कोड पूरा गरेका छैनन्',
   stuckForm:'लगइन भयो, आवेदन पेश छैन',
   stuckFormSub:'फारम भर्दै वा भिडियो तयारी गर्दै',
   stuckVideo:'भिडियो तयार, पेश बाँकी',
   stuckVideoSub:(flight,inv)=>`अपलोड जारी ${flight} · २४ घण्टा असफल ${inv}`,
   funnelHeading:'आवेदन ६ चरणको प्रवाह',
   periodTotal:'कुल जम्मा',
   periodToday:'आज (नेपाल समय)',
   stage1:'१. वेबसाइट भ्रमण',
   stage1Note:'नामरहित सत्र (३० मिनेट पछि पुनः गणना)',
   stage2:'२. इमेल OTP अनुरोध',
   stage2Note:n=>`कुल ${n} सदस्य OTP इमेल पठाइयो`,
   stage3:'३. सफलतापूर्वक लगइन',
   stage3Note:'चरण २ बाट लगइन दर',
   stage4:'४. सिधै भिडियो अपलोड सुरु',
   stage4Note:'YouTube / Drive लिङ्क प्रयोगकर्ताले यो चरण छोड्छन्',
   stage5:'५. भिडियो प्रमाणित र तयार',
   stage5Note:'चरण ४ बाट सफलता दर',
   stage6:'६. आवेदन पेश सम्पन्न',
   stage6Note:'चरण ३ बाट पूर्णता दर (रिसाइकल बिन बाहेक)',
   convLabel:p=>`${p}%`,
   noBase:'—',
   breakdownsHeading:'विभाजन र अवस्था',
   langTitle:'भाषा प्रयोग (लगइन गरेका प्रतियोगी)',
   langNe:'नेपाली (NE)',
   langEn:'अङ्ग्रेजी (EN)',
   langZh:'चिनियाँ (ZH)',
   langUnknown:'उल्लेख छैन',
   uploadTitle:'भिडियो बुझाउने तरिका (सक्रिय आवेदन)',
   uploadDirect:'सिधै अपलोड',
   uploadLink:'बाहिरी भिडियो लिङ्क',
   regionTitle:'प्रतियोगिता क्षेत्र (सक्रिय आवेदन)',
   regionA:'क्षेत्र A · बुटवल',
   regionB:'क्षेत्र B · भरतपुर',
   regionOther:'क्षेत्र तोकिएको छैन',
   reviewTitle:'समीक्षा अवस्था (सक्रिय आवेदन)',
   revPending:'समीक्षा बाँकी',
   revSupplement:'४८ घण्टा सुधार',
   revApproved:'स्वीकृत',
   revRejected:'स्वीकृत भएन',
   mailNote:(failed,queued)=>failed>0||queued>0?`समीक्षा इमेल सूची: ${queued} बाँकी · ${failed} असफल`:'समीक्षा इमेल सूची सामान्य छ (० असफल)',
   healthLightsHeading:'वेबसाइट र भिडियो अपलोड स्वास्थ्य',
   lightLabels:{green:'🟢 सामान्य',yellow:'🟡 ध्यान',red:'🔴 समस्या'},
   groups:{video:'भिडियो अपलोड र प्लेब्याक',site:'मुख्य वेबसाइट सेवा'},
   modeLabels:{testing:'परीक्षण चरण',official_countdown:'काउन्टडाउन',official_open:'औपचारिक खुला',closed:'बन्द'},
   checkTitles:{
    video_upload_engine:'सिधा भिडियो अपलोड',
    video_supplement_upload:'४८ घण्टा सुधार अपलोड',
    video_playback_embed:'पृष्ठभित्र भिडियो प्लेब्याक',
    email_delivery:'OTP र सूचना इमेल',
    registration_db:'दर्ता प्रणाली र डाटाबेस',
    turnstile_site:'मानव प्रमाणीकरण र ट्राफिक'
   },
   checkReasons:{
    healthy:(id,m)=>{
     if(id==='video_upload_engine')return `Cloudflare जोडिएको · ${m.percentUsed??0}% प्रयोग · ${m.remainingMinutes??'—'} मिनेट बाँकी`;
     if(id==='video_supplement_upload')return 'सुधार भिडियो अपलोड तयार छ';
     if(id==='video_playback_embed')return 'प्लेयर र YouTube स्रोत नीति सामान्य छ';
     if(id==='email_delivery')return m.serverPlan==='pro'?`सामान्य · आज ${m.todayMailSent??0} पठाइयो (Pro)`:`सामान्य · आज ${m.todayMailSent??0} / 100 पठाइयो`;
     if(id==='registration_db')return `डाटाबेस सामान्य · ${m.submittedTotal??0} सक्रिय (आज ${m.submittedToday??0})`;
     return `सामान्य · ${m.onlineNow??0} अनलाइन · आज ${m.todayVisits??0}`;
    },
    config_missing:()=>'भिडियो अपलोड सेटिङ वा तालिका अधुरो छ।',
    stream_api_unreachable:()=>'Cloudflare Stream मा जडान हुन सकेन।',
    quota_critical:(_,m)=>`भण्डारण सीमा नजिक (${m.percentUsed??'—'}%, ${m.remainingMinutes??0} मिनेट बाँकी)।`,
    upload_failures_high:(_,m)=>`२४ घण्टामा धेरै अपलोड समस्या (${m.videoInvalid24h??0} असफल · ${m.videoStuck??0} अड्किएको)।`,
    invite_only:()=>'सिधा अपलोड अझै आमन्त्रित खातामा मात्र सीमित छ।',
    quota_warning:(_,m)=>`भिडियो भण्डारण ${m.percentUsed??'—'}% पुग्यो (${m.remainingMinutes??'—'} मिनेट बाँकी)।`,
    uploads_need_attention:(_,m)=>`${m.videoStuck??0} अड्किएको वा ${m.videoInvalid24h??0} असफल अपलोड भेटियो।`,
    supplement_unavailable:()=>'४८ घण्टा सुधार अपलोड तयार छैन।',
    engine_down:()=>'मुख्य भिडियो अपलोड समस्याले प्रभावित।',
    engine_warning:()=>'मुख्य भिडियो अपलोडमा पहेँलो चेतावनी छ।',
    player_not_configured:()=>'निजी प्लेयर वा कुञ्जी सेट गरिएको छैन।',
    stream_probe_unverified:()=>'API बाट प्लेयर स्थिति पुष्टि भएन।',
    referrer_blocked:()=>'स्रोत नीति strict-origin-when-cross-origin छैन; YouTube त्रुटि 153 आउन सक्छ।',
    mail_not_configured:()=>'इमेल सेवा कुञ्जी वा प्रेषक सेट छैन।',
    otp_send_failed:(_,m)=>`आज ${m.otpFailedToday??0} OTP इमेल समस्या देखियो।`,
    mail_quota_critical:(_,m)=>`आज ${m.todayMailSent??0} / 100 नि:शुल्क इमेल प्रयोग भयो।`,
    review_mail_failed:(_,m)=>`${m.reviewMailFailed??0} समीक्षा इमेल असफल भयो।`,
    otp_login_drop:()=>'OTP पछि लगइन दर कम छ; स्प्याम फोल्डर जाँच गर्नुहोस्।',
    mail_quota_warning:(_,m)=>`आज ${m.todayMailSent??0} / 100 इमेल प्रयोग भयो।`,
    db_unavailable:()=>'मुख्य दर्ता डाटाबेस वा सेवा उपलब्ध छैन।',
    funnel_attention:()=>'केही प्रतियोगी पेश नगरी रोकिएका छन्; माथिको चेतावनी हेर्नुहोस्।',
    turnstile_missing:()=>'Turnstile आवश्यक छ तर कुञ्जी सेट छैन।',
    turnstile_optional_missing:()=>'Turnstile कुञ्जी पूर्ण छैन।',
    traffic_unavailable:()=>'ट्राफिक तथ्याङ्क तयार छैन (दर्तामा असर छैन)।'
   }
  }
 };

 let activeApi=null,checkCurrent=()=>false,state=null,loading=false,fetchError=false,period='total',timer=null,epoch=0;

 const langKey=()=>{const l=window.GHVLocale?.lang||document.documentElement?.lang||'zh';return l==='ne'?'ne':String(l).startsWith('en')?'en':'zh'};
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n};
 const fmtNum=v=>v===null||v===undefined||!Number.isFinite(Number(v))?'—':new Intl.NumberFormat(langKey()==='zh'?'zh-TW':langKey()==='ne'?'ne-NP':'en-US').format(Number(v));
 const fmtPct=(num,den)=>den>0?Math.min(100,Math.round(num/den*100)):null;

 function formatRelative(epochSec,t){
  if(!epochSec||!Number.isFinite(Number(epochSec)))return t.noSubmit;
  const diff=Math.max(0,Math.floor(Date.now()/1000)-Number(epochSec));
  if(diff<60)return t.justNow;
  if(diff<3600)return t.minsAgo(Math.floor(diff/60));
  if(diff<86400)return t.hoursAgo(Math.floor(diff/3600));
  return t.daysAgo(Math.floor(diff/86400));
 }

 function buildBarRows(items,total){
  const list=el('div',null,'monitor-dist-list');
  const denom=Math.max(1,total);
  for(const item of items){
   const pct=total>0?Math.round(item.value/denom*100):0;
   const row=el('div',null,'monitor-dist-row');
   const head=el('div',null,'monitor-dist-head');
   head.append(el('span',item.label),el('strong',`${fmtNum(item.value)} (${total>0?pct:0}%)`));
   const track=el('div',null,'monitor-bar-track');
   const fill=el('div',null,'monitor-bar-fill'+(item.tone?' is-'+item.tone:''));
   fill.style.width=`${total>0?Math.max(item.value>0?4:0,pct):0}%`;
   track.append(fill);
   row.append(head,track);
   list.append(row);
  }
  return list;
 }

 // Manual diagnostic. Keep its state independent of the periodic funnel refresh.
 let probeData=null,probeBusy=false,probeError=false,probeEpoch=0;
 function clearProbe(){probeEpoch++;probeBusy=false;probeData=null;probeError=false}
 async function getProbe(run){
  if(probeBusy||!checkCurrent())return;
  const ticket=++probeEpoch;
  probeBusy=true;probeError=false;
  render();
  try{
   const result=await fetch('/api/e2e/organizer-self-check',{
    method:run?'POST':'GET',credentials:'same-origin',cache:'no-store',
    headers:{'X-GHV-Scope':'staff','Content-Type':'application/json'},
    ...(run?{body:JSON.stringify({action:'run'})}:{})
   });
   const data=await result.json();
   if(!result.ok||!data.ok||!data.live)throw Error('probe');
   if(ticket===probeEpoch)probeData=data;
  }catch{if(ticket===probeEpoch)probeError=true}
  finally{if(ticket===probeEpoch){probeBusy=false;if(checkCurrent())render()}}
 }
 function probePanel(){
  const tr=(zh,en,ne)=>({zh,en,ne})[langKey()];
  const box=el('article',null,'monitor-dist-card');
  box.append(el('h3',tr('直傳報名自我檢測','Direct upload self-check','भिडियो अपलोड जाँच')));
  const note=s=>box.append(el('p',s,'minor'));
  note(tr('手動上傳 62 秒測試片，使用少量 Stream 額度，完成後自動清理。每 5 分鐘限一次，不占參賽名額。','Uploads a 62-second test clip, uses some Stream quota and cleans up automatically. Once per 5 minutes. No contest slot used.','६२ सेकेन्डको परीक्षण भिडियो अपलोड गरेर स्वतः हटाइन्छ। केही Stream कोटा लाग्छ। ५ मिनेटमा एक पटक। प्रतियोगिताको स्थान लिँदैन।'));
  const button=el('button',probeBusy?tr('檢查中…','Checking…','जाँच हुँदैछ…'):tr('執行直傳報名檢測','Run upload check','अपलोड जाँच गर्नुहोस्'),'btn btn-primary');
  button.type='button';button.disabled=probeBusy;button.onclick=()=>getProbe(true);
  const read=el('button',tr('讀取最近結果','Read latest result','पछिल्लो नतिजा हेर्नुहोस्'),'btn btn-soft');
  read.type='button';read.disabled=probeBusy;read.onclick=()=>getProbe(false);
  box.append(button,read);
  if(probeError){note(tr('結果讀取失敗，請稍後讀取最近結果。','Unavailable. Read the latest result later.','नतिजा उपलब्ध छैन। पछि हेर्नुहोस्।'));return box}
  if(!probeData||probeBusy)return box;
  const {report:r,started,phase,busy,ambiguous,live}=probeData;
  const date=ts=>new Date(ts*1000).toLocaleString(undefined,{timeZone:'Asia/Kathmandu'});
  if(busy)note(tr('執行中或尚在冷卻，本次未重跑。','Running or cooling down. No new run.','जाँच चलिरहेको छ वा केही समय पर्खनुहोस्।'));
  if(ambiguous||phase==='issuing')note(tr('上傳授權尚未確認，請稍後讀取結果。若持續未確認，請核對 Stream。','Upload authorization unconfirmed. Check Stream if this persists.','अपलोड अनुमति पुष्टि भएको छैन। आवश्यक परे Stream हेर्नुहोस्।'));
  box.append(el('h4',tr('正式站紀錄 · 尼泊爾時間','Live evidence · Nepal time','प्रत्यक्ष तथ्याङ्क · नेपाल समय')));
  note(tr('報名開放','Registration open','दर्ता खुला')+' '+(live.open?'✓':'—')+' · '+tr('寄信設定','Email configuration','इमेल सेटिङ')+' '+(live.mail?'✓':'—'));
  const unknown=tr('未驗證','Not verified','पुष्टि छैन');
  for(const [key,label] of [['login',tr('最近會員驗證','Latest member verification','पछिल्लो सदस्य प्रमाणीकरण')],['upload',tr('最近就緒原片的建立時間','Latest ready source created','तयार भिडियो सिर्जना')],['direct',tr('最近有效直傳報名','Latest active direct entry','पछिल्लो प्रत्यक्ष दर्ता')]]){
   note(label+' · '+(Number.isFinite(live[key])?date(live[key]):live[key]==='unknown'?unknown:tr('無紀錄','No record','रेकर्ड छैन')));
  }
  box.append(el('h4',tr('隔離測試','Isolated test','छुट्टै परीक्षण')+' · '+(started?date(started):unknown)));
  if(!r&&started)note(tr('尚無結果。若中斷，3 分鐘後再按執行以清理。','No result yet. If interrupted, run again after 3 minutes to clean up.','रोकिएमा ३ मिनेटपछि सफा गर्न फेरि चलाउनुहोस्।'));
  if(r){
   const labels=tr(['會員直傳設定','空間與額度','取得上傳授權','測試片傳輸','轉檔與片長','測試報名寫入、綁定及回讀','播放授權','讀取串流片段','清理測試資料'],['Member upload settings','Capacity','Upload authorization','Test transfer','Encoding and duration','Test entry, binding and readback','Playback authorization','Stream segment','Cleanup'],['सदस्य सेटिङ','क्षमता','अपलोड अनुमति','भिडियो अपलोड','रूपान्तरण र अवधि','परीक्षण दर्ता र पुनः जाँच','प्ले अनुमति','भिडियो खण्ड','सफाइ']);
   const keys=['access','capacity','issue','upload','ready','bind','sign','media','cleanup'];
   if(r.interrupted)note(tr('上次中斷，已清理。','Interrupted test cleaned up.','रोकिएको परीक्षण सफा भयो।'));
   keys.forEach((k,i)=>note(labels[i]+' · '+(r[k]===true?tr('✓ 通過','✓ Passed','✓ सफल'):r[k]===false?tr('⚠ 未通過','⚠ Not passed','⚠ असफल'):unknown)));
   if(!r.cleanup)note(tr('清理未確認，請檢查 Stream，勿重複上傳。','Cleanup unconfirmed. Check Stream before retrying.','सफाइ पुष्टि भएन। Stream जाँच गर्नुहोस्।'));
  }
  note(tr('測試不寄驗證信，不操作正式選手表單。讀取串流不代表手機已播放。','No OTP or live entry. Segment access does not verify playback on a phone.','OTP पठाइँदैन र वास्तविक दर्ता हुँदैन। फोनमा प्लेब्याक जाँच गरिएको छैन।'));
  return box;
 }
 function render(){
  const root=document.getElementById('organizer-funnel-monitor');
  if(!root||root.hidden)return;
  const t=COPY[langKey()];
  root.replaceChildren();

  const header=el('header',null,'monitor-head');
  const titleWrap=el('div');
  titleWrap.append(
   el('span',t.eyebrow,'organizer-eyebrow'),
   Object.assign(el('h2',t.title),{id:'monitor-funnel-title'}),
   el('p',t.subtitle,'minor')
  );
  const controls=el('div',null,'monitor-controls');
  const refreshBtn=el('button',loading?t.refreshing:t.refresh,'btn btn-soft');
  refreshBtn.type='button';refreshBtn.id='monitor-refresh-btn';refreshBtn.disabled=loading;
  refreshBtn.onclick=()=>refresh();
  const meta=el('small',null,'minor monitor-meta');
  if(state?.checkedAt){
   const dt=new Date(state.checkedAt);
   const timeStr=Number.isFinite(dt.getTime())?dt.toLocaleTimeString(langKey()==='zh'?'zh-TW':langKey()==='ne'?'ne-NP':'en-US',{hour12:false}):state.checkedAt;
   meta.textContent=`${t.lastChecked}${timeStr} · ${t.nepalDay}${state.nepalDay||''}`;
  }
  controls.append(refreshBtn,meta);
  header.append(titleWrap,controls);
  root.append(header);
  root.append(probePanel());

  if(fetchError&&!state){
   const err=el('p',t.apiError,'paid-alert-box paid-status-unavailable');
   err.setAttribute('role','status');
   root.append(err);
   return;
  }
  if(!state){
   root.append(el('p',t.refreshing,'minor'));
   return;
  }

  // 1. Adjust traffic-light checks with live client-side DOM/toggle state
  const referrerOk=(()=>{try{return document.querySelector('meta[name="referrer"]')?.getAttribute('content')==='strict-origin-when-cross-origin'}catch{return true}})();
  const proOverride=(()=>{try{return localStorage.getItem('ghv_organizer_resend_pro_v1')==='true'}catch{return false}})();
  const rawChecks=Array.isArray(state.systemChecks)?state.systemChecks:[];
  const effectiveChecks=rawChecks.map(chk=>{
   const metrics={...(chk.metrics||{})};
   if(chk.id==='video_playback_embed'&&!referrerOk){
    return {...chk,light:'red',reason:'referrer_blocked',metrics};
   }
   if(chk.id==='email_delivery'&&proOverride&&['mail_quota_warning','mail_quota_critical'].includes(chk.reason)){
    metrics.serverPlan='pro';
    return {...chk,light:'green',reason:'healthy',metrics};
   }
   return {...chk,metrics};
  });
  const hasAlertCrit=Array.isArray(state.alerts)&&state.alerts.some(a=>a.level==='critical');
  const hasAlertWarn=Array.isArray(state.alerts)&&state.alerts.some(a=>a.level==='warning');
  const effectiveLight=(effectiveChecks.some(c=>c.light==='red')||hasAlertCrit||state.overallLight==='red'&&!effectiveChecks.length||state.health==='critical')?'red'
   :(effectiveChecks.some(c=>c.light==='yellow')||hasAlertWarn||state.overallLight==='yellow'&&!effectiveChecks.length||state.health==='warning')?'yellow':'green';
  const barTone=effectiveLight==='red'?'critical':effectiveLight==='yellow'?'warning':'ok';

  // Top overall health banner + mode pill
  const healthBar=el('div',null,`monitor-health-bar is-${barTone}`);
  healthBar.setAttribute('role','status');
  const healthMsg=effectiveLight==='red'?t.healthCrit:effectiveLight==='yellow'?t.healthWarn:t.healthOk;
  healthBar.append(el('strong',healthMsg));
  const metaGroup=el('div',null,'monitor-health-meta');
  const modeLabel=t.modeLabels?.[state.windowPhase];
  if(modeLabel)metaGroup.append(el('span',modeLabel,'monitor-mode-pill'));
  metaGroup.append(el('span',`${t.lastSubmit}${formatRelative(state.stuck?.lastSubmittedAt,t)}`,'monitor-latest-submit'));
  healthBar.append(metaGroup);
  root.append(healthBar);

  if(Array.isArray(state.alerts)&&state.alerts.length){
   const list=el('ul',null,'monitor-alert-list');
   for(const a of state.alerts){
    const copyFn=t.alerts[a.code];
    if(!copyFn)continue;
    const info=copyFn(a.metric);
    const li=el('li',null,`monitor-alert-item is-${a.level}`);
    li.append(el('strong',info.title),el('span',info.action));
    list.append(li);
   }
   root.append(list);
  }

  // 1B. 6-card whole-site & video upload traffic-light health matrix
  if(effectiveChecks.length){
   root.append(el('h3',t.healthLightsHeading,'monitor-subhead'));
   const healthGrid=el('div',null,'monitor-health-grid');
   for(const chk of effectiveChecks){
    const light=chk.light==='red'?'red':chk.light==='yellow'?'yellow':'green';
    const card=el('article',null,`monitor-health-card is-${light}`);
    card.dataset.healthCheck=chk.id;
    card.dataset.healthLight=light;
    const top=el('div',null,'monitor-health-card-top');
    const titleWrap=el('div');
    titleWrap.append(
     el('div',t.groups?.[chk.group]||'', 'monitor-health-group'),
     el('h4',t.checkTitles?.[chk.id]||chk.id,'monitor-health-card-title')
    );
    const badge=el('span',t.lightLabels?.[light]||light,'monitor-light-badge');
    top.append(titleWrap,badge);
    const reasonFn=t.checkReasons?.[chk.reason];
    const detail=reasonFn?reasonFn(chk.id,chk.metrics||{}):(t.checkReasons?.healthy(chk.id,chk.metrics||{})||'');
    card.append(top,el('p',detail,'monitor-health-detail'));
    healthGrid.append(card);
   }
   root.append(healthGrid);
  }

  // 2. Live stuck-user snapshot (4 flat cards)
  const st=state.stuck||{};
  root.append(el('h3',t.stuckHeading,'monitor-subhead'));
  const stuckGrid=el('div',null,'monitor-stuck-grid');
  const stuckCards=[
   {label:t.stuckOnline,val:st.onlineNow,sub:t.stuckOnlineSub(fmtNum(st.onlineNow),fmtNum(st.activeMemberSessions)),warn:false},
   {label:t.stuckOtp,val:st.otpNotVerified,sub:t.stuckOtpSub,warn:(st.otpNotVerified||0)>=3},
   {label:t.stuckForm,val:st.loggedInNotSubmitted,sub:t.stuckFormSub,warn:(st.loggedInNotSubmitted||0)>=3},
   {label:t.stuckVideo,val:st.videoReadyNotSubmitted,sub:t.stuckVideoSub(fmtNum(st.videoInFlight),fmtNum(st.videoInvalid24h)),warn:(st.videoReadyNotSubmitted||0)>=1}
  ];
  for(const item of stuckCards){
   const card=el('article',null,'monitor-stuck-card'+(item.warn?' is-warn':''));
   card.append(el('small',item.label),el('strong',fmtNum(item.val),'monitor-stuck-num'),el('span',item.sub,'minor'));
   stuckGrid.append(card);
  }
  root.append(stuckGrid);

  // 3. 6-Stage funnel with Total / Today (Nepal) toggle
  const fHead=el('div',null,'monitor-funnel-head');
  fHead.append(el('h3',t.funnelHeading,'monitor-subhead'));
  const toggle=el('div',null,'monitor-period-toggle');
  toggle.setAttribute('role','group');
  for(const [key,label] of [['total',t.periodTotal],['today',t.periodToday]]){
   const b=el('button',label,'monitor-period-btn'+(period===key?' active':''));
   b.type='button';b.dataset.monitorPeriod=key;b.setAttribute('aria-pressed',String(period===key));
   b.onclick=()=>{period=key;render()};
   toggle.append(b);
  }
  fHead.append(toggle);
  root.append(fHead);

  const fData=state.funnel?.[period]||{};
  const maxRef=Math.max(1,Number(fData.visits??0),Number(fData.otpUsers??0),Number(fData.verified??0),Number(fData.videoStarted??0),Number(fData.submitted??0));
  const otpToVer=fmtPct(fData.verified||0,fData.otpUsers||0);
  const vidToReady=fmtPct(fData.videoReady||0,fData.videoStarted||0);
  const verToSub=fmtPct(fData.submitted||0,fData.verified||0);

  const stages=[
   {name:t.stage1,count:fData.visits,note:t.stage1Note,pct:null,warn:false,bar:fData.visits===null?0:Math.round((fData.visits||0)/maxRef*100)},
   {name:t.stage2,count:fData.otpUsers,note:t.stage2Note(fmtNum(fData.otpRequests||0)),pct:null,warn:false,bar:Math.round((fData.otpUsers||0)/maxRef*100)},
   {name:t.stage3,count:fData.verified,note:t.stage3Note,pct:otpToVer,warn:(fData.otpUsers||0)>=5&&otpToVer!==null&&otpToVer<40,bar:Math.round((fData.verified||0)/maxRef*100)},
   {name:t.stage4,count:fData.videoStarted,note:t.stage4Note,pct:null,warn:false,bar:Math.round((fData.videoStarted||0)/maxRef*100)},
   {name:t.stage5,count:fData.videoReady,note:t.stage5Note,pct:vidToReady,warn:(fData.videoStarted||0)>=3&&vidToReady!==null&&vidToReady<60,bar:Math.round((fData.videoReady||0)/maxRef*100)},
   {name:t.stage6,count:fData.submitted,note:t.stage6Note,pct:verToSub,warn:(fData.verified||0)>=5&&verToSub!==null&&verToSub<45,bar:Math.round((fData.submitted||0)/maxRef*100)}
  ];

  const funnelList=el('div',null,'monitor-funnel-list');
  for(const s of stages){
   const row=el('div',null,'monitor-stage-row'+(s.warn?' is-warn':''));
   const top=el('div',null,'monitor-stage-top');
   const left=el('div',null,'monitor-stage-label');
   left.append(el('strong',s.name),el('span',s.note,'minor'));
   const right=el('div',null,'monitor-stage-metrics');
   right.append(el('strong',fmtNum(s.count),'monitor-stage-count'));
   if(s.pct!==null){
    right.append(el('span',t.convLabel(s.pct),'monitor-stage-pct'+(s.warn?' is-warn':'')));
   }else if(s.name===t.stage3||s.name===t.stage5||s.name===t.stage6){
    right.append(el('span',t.noBase,'monitor-stage-pct'));
   }
   top.append(left,right);
   const track=el('div',null,'monitor-bar-track');
   const fill=el('div',null,'monitor-bar-fill'+(s.warn?' is-warn':''));
   fill.style.width=`${s.count>0?Math.max(4,Math.min(100,s.bar)):0}%`;
   track.append(fill);
   row.append(top,track);
   funnelList.append(row);
  }
  root.append(funnelList);

  // 4. Cross-tab breakdown grid (4 clean cards)
  const b=state.breakdowns||{};
  root.append(el('h3',t.breakdownsHeading,'monitor-subhead'));
  const grid=el('div',null,'monitor-breakdowns-grid');

  const langObj=b.languages||{ne:0,en:0,zh:0,unknown:0};
  const langTotal=(langObj.ne||0)+(langObj.en||0)+(langObj.zh||0)+(langObj.unknown||0);
  const langCard=el('article',null,'monitor-dist-card');
  langCard.append(el('h4',t.langTitle),buildBarRows([
   {label:t.langNe,value:langObj.ne||0,tone:'gold'},
   {label:t.langEn,value:langObj.en||0,tone:'bronze'},
   {label:t.langZh,value:langObj.zh||0,tone:'sage'},
   ...(langObj.unknown?[{label:t.langUnknown,value:langObj.unknown,tone:'muted'}]:[])
  ],langTotal));

  const upObj=b.uploadMethods||{direct:0,externalLink:0};
  const upTotal=(upObj.direct||0)+(upObj.externalLink||0);
  const upCard=el('article',null,'monitor-dist-card');
  upCard.append(el('h4',t.uploadTitle),buildBarRows([
   {label:t.uploadDirect,value:upObj.direct||0,tone:'gold'},
   {label:t.uploadLink,value:upObj.externalLink||0,tone:'bronze'}
  ],upTotal));

  const regObj=b.regions||{A:0,B:0,other:0};
  const regTotal=(regObj.A||0)+(regObj.B||0)+(regObj.other||0);
  const regCard=el('article',null,'monitor-dist-card');
  regCard.append(el('h4',t.regionTitle),buildBarRows([
   {label:t.regionA,value:regObj.A||0,tone:'gold'},
   {label:t.regionB,value:regObj.B||0,tone:'bronze'},
   ...(regObj.other?[{label:t.regionOther,value:regObj.other,tone:'muted'}]:[])
  ],regTotal));

  const revObj=b.reviewPipeline||{pending:0,supplement:0,approved:0,rejected:0};
  const revTotal=(revObj.pending||0)+(revObj.supplement||0)+(revObj.approved||0)+(revObj.rejected||0);
  const revCard=el('article',null,'monitor-dist-card');
  revCard.append(el('h4',t.reviewTitle),buildBarRows([
   {label:t.revPending,value:revObj.pending||0,tone:'gold'},
   {label:t.revSupplement,value:revObj.supplement||0,tone:'warn'},
   {label:t.revApproved,value:revObj.approved||0,tone:'sage'},
   {label:t.revRejected,value:revObj.rejected||0,tone:'muted'}
  ],revTotal));

  grid.append(langCard,upCard,regCard,revCard);
  root.append(grid);

  const mailInfo=state.mail||{};
  root.append(el('p',t.mailNote(mailInfo.reviewMailFailed||0,mailInfo.reviewMailQueued||0),'minor monitor-mail-note'));
 }

 async function refresh(){
  if(!activeApi||!checkCurrent())return;
  const ticket=++epoch;
  loading=true;fetchError=false;render();
  try{
   const data=await activeApi('organizer-monitor');
   if(ticket!==epoch||!checkCurrent())return;
   if(data&&data.ok===true&&data.funnel&&data.stuck){state=data;fetchError=false}
   else{fetchError=true}
  }catch{
   if(ticket!==epoch||!checkCurrent())return;
   fetchError=true;
  }finally{
   if(ticket===epoch&&checkCurrent()){loading=false;render()}
  }
 }

 function stopTimer(){if(timer){clearInterval(timer);timer=null}}

 window.GHVOrganizerMonitor={
  mount({api,isCurrent}){
   const root=document.getElementById('organizer-funnel-monitor');
   if(!root)return;
   stopTimer();
   clearProbe();
   activeApi=api;checkCurrent=isCurrent;state=null;fetchError=false;loading=false;
   root.hidden=false;
   render();
   refresh();
   timer=setInterval(()=>{if(document.visibilityState==='visible'&&checkCurrent())refresh()},AUTO_REFRESH_MS);
  },
  clear(){
   clearProbe();
   stopTimer();epoch++;activeApi=null;checkCurrent=()=>false;state=null;fetchError=false;loading=false;
   const root=document.getElementById('organizer-funnel-monitor');
   if(root)root.replaceChildren();
  },
  relocalize(){
   if(checkCurrent())render();
  },
  refresh
 };
})();
