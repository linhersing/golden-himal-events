// Direct Stream upload panel. Enabled only by authenticated TEST readiness.
import {transferStreamFile} from './stream-upload-TEST.js?v=20261223d';
const COPY={
 en:{title:'Upload your singing video',hint:'MP4 or MOV · 60–90 seconds · up to 100 MB',pick:'Choose video',send:'Upload video',retry:'Resume upload',check:'Check video status',link:'Use a video link instead',direct:'Upload from my phone',idle:'Choose your original video file.',sending:'Uploading…',processing:'Upload transferred. Checking video duration and privacy.',ready:'Video verified and ready. Continue to review your registration.',error:'Upload not confirmed. Resume or check again; do not start a duplicate upload.',invalid:'Choose an MP4 or MOV file up to 100 MB.',pending:'Confirm the video before continuing.',fallback:'Existing video links are still accepted.'},
 zh:{title:'直接上傳演唱影片',hint:'MP4 或 MOV｜60–90 秒｜最多 100 MB',pick:'選擇手機影片',send:'開始上傳',retry:'繼續上傳',check:'查詢影片狀態',link:'改用影片連結',direct:'從手機直接上傳',idle:'請選擇原始演唱影片。',sending:'正在上傳影片…',processing:'檔案已傳送，正在確認影片長度與隱私。',ready:'影片已確認，可繼續檢查並送出報名。',error:'尚未確認成功。請續傳或再次查詢，勿重複建立上傳。',invalid:'請選擇不超過100 MB的MP4或MOV影片。',pending:'請先確認影片上傳成功。',fallback:'仍可使用原本的影片連結。'},
 ne:{title:'गायन भिडियो अपलोड गर्नुहोस्',hint:'MP4 वा MOV · ६०–९० सेकेन्ड · अधिकतम 100 MB',pick:'फोनबाट भिडियो छान्नुहोस्',send:'भिडियो अपलोड',retry:'अपलोड जारी राख्नुहोस्',check:'भिडियो स्थिति जाँच',link:'भिडियो लिंक प्रयोग गर्नुहोस्',direct:'फोनबाट अपलोड',idle:'आफ्नो मूल गायन भिडियो छान्नुहोस्।',sending:'भिडियो अपलोड हुँदैछ…',processing:'फाइल पठाइयो। भिडियोको अवधि र गोपनीयता जाँच हुँदैछ।',ready:'भिडियो प्रमाणित भयो। दर्ता समीक्षा गर्न अगाडि बढ्नुहोस्।',error:'अपलोड पुष्टि भएन। फेरि जाँच वा जारी गर्नुहोस्; दोहोर्‍याएर नपठाउनुहोस्।',invalid:'100 MB सम्मको MP4 वा MOV भिडियो छान्नुहोस्।',pending:'अगाडि बढ्नुअघि भिडियो पुष्टि गर्नुहोस्।',fallback:'पहिलेको भिडियो लिंक पनि प्रयोग गर्न सकिन्छ।'}
};
const V2_COPY={en:{hint:'Choose your original recording · common video formats · up to 1 GB · 60–90 seconds',invalid:'Choose a supported video up to 1 GB. Ask the organizer for help with larger files.',trim:'Thank you for your performance! We received your video. Please choose the start of a continuous 90-second section that best showcases your singing, then confirm your choice.',trimLabel:'Start time in seconds',trimButton:'Confirm 90-second excerpt',processing:'We’ve received your video and are preparing it for playback and checking its duration.',fallback:'No manual compression or conversion needed. Video links remain an alternative.'},zh:{hint:'直接選擇原始影片｜常見格式｜原檔最多1 GB｜60–90秒',invalid:'請選擇1 GB以內的常見影片格式。更大的影片請聯絡主辦方協助。',trim:'謝謝您的用心演唱！您的影片已收到。請從中選擇一段連續90秒、最能展現您歌唱實力的演出，並確認保留這個片段。',trimLabel:'從第幾秒開始',trimButton:'確認保留90秒',processing:'影片已收到，正在準備播放並確認片長。',fallback:'不需自行壓縮或轉檔，也可使用影片連結。'},ne:{hint:'मूल भिडियो छान्नुहोस् · 1 GB सम्म · ६०–९० सेकेन्ड',invalid:'1 GB सम्मको समर्थित भिडियो छान्नुहोस्। ठूलो फाइलका लागि आयोजकसँग सहयोग माग्नुहोस्।',trim:'तपाईंको प्रस्तुतिका लागि धन्यवाद! भिडियो प्राप्त भयो। कृपया आफ्नो गायन प्रतिभा राम्रोसँग देखाउने लगातार ९० सेकेन्डको अंशको सुरु समय छान्नुहोस् र पुष्टि गर्नुहोस्।',trimLabel:'सुरु हुने सेकेन्ड',trimButton:'९० सेकेन्ड पुष्टि गर्नुहोस्',processing:'तपाईंको भिडियो प्राप्त भयो। हेर्न मिल्ने गरी तयार गर्दै यसको अवधि जाँच गर्दैछौँ।',fallback:'आफैँ फाइल सानो बनाउन वा ढाँचा बदल्नुपर्दैन। भिडियो लिङ्क पनि प्रयोग गर्न सकिन्छ।'}};
// Explicit pre-provisioning rejections only; ambiguous requests stay locked.
const safeStartErrors=new Set(['not_available','source_size','unsupported_source','usage_unavailable','capacity_limit','reservation_unavailable','stream_test_unavailable','stream_test_invite_required','stream_refresh_required','login_required','invalid_stream_request']);
const supportErrors=new Set([...safeStartErrors,'provider_reconciliation_required','too_short','source_duration_limit','video_invalid','not_found','clip_range','clip_state']);
const FAIL={en:{startBlocked:'We’re sorry, but the upload could not start. Your form details are safe. Try again in a moment, or switch to the backup video link below.',unknownStart:'Creation of the upload could not be confirmed. Your form details are safe, but do NOT upload again yet—tap “Reload my videos” below to check first.',reservation_unavailable:'A previous video may still be awaiting confirmation. Your form details are safe. Tap “Reload my videos” to check before continuing, or contact the organizer.',capacity_limit:'Direct video upload space is temporarily full. Your form details are safe—tap “Use video link instead” below to continue right away with a YouTube or Google Drive link.',usage_unavailable:'Direct video service is temporarily unavailable. Your form details are safe—try again later, or tap “Use video link instead” below to continue.',not_available:'A new video cannot be added to this entry right now. Your saved details remain safe. Contact the organizer to continue.'},zh:{startBlocked:'很抱歉，影片暫時未能開始上傳。其他報名資料已安全保留；請稍後再試，或改用下方「備用影片連結」繼續報名。',unknownStart:'系統尚未確認是否建立上傳。其他報名資料安全保留；目前請勿重複上傳，請先點「重新載入我的影片」確認後再決定能否繼續。',reservation_unavailable:'目前可能已有一支影片尚待確認。其他報名資料安全保留；請先點選「重新載入我的影片」查看，確認後才能繼續。',capacity_limit:'目前直接上傳影片空間已滿。其他報名資料已保留—請點下方「改用外部影片連結（YouTube / Google Drive）」繼續完成報名。',usage_unavailable:'目前影片直傳服務暫時無法使用。其他報名資料已保留—您可以稍後再試，或點下方「改用外部影片連結（YouTube / Google Drive）」繼續報名。',not_available:'目前這個報名欄位暫時不能新增影片。其他資料安全保留；請聯絡主辦方協助確認下一步。'},ne:{startBlocked:'माफ गर्नुहोस्, भिडियो अपलोड सुरु हुन सकेन। अरू विवरण सुरक्षित छन्—केही बेरपछि फेरि प्रयास गर्नुहोस् वा तलको वैकल्पिक लिङ्क प्रयोग गर्नुहोस्।',unknownStart:'अपलोड सिर्जना भएको पुष्टि भएन। अरू विवरण सुरक्षित छन्—फेरि अपलोड नगरी पहिले “मेरा भिडियो फेरि लोड गर्नुहोस्” थिचेर जाँच गर्नुहोस्।',reservation_unavailable:'पहिलेको भिडियो पुष्टि हुन बाँकी हुन सक्छ। अरू विवरण सुरक्षित छन्—कृपया “मेरा भिडियो फेरि लोड गर्नुहोस्” थिचेर जाँच गर्नुहोस्।',capacity_limit:'सिधा भिडियो अपलोडको स्थान भरिएको छ। अरू विवरण सुरक्षित छन्—तलको “भिडियो लिंक प्रयोग गर्नुहोस्” थिचेर तुरुन्तै जारी राख्नुहोस्।',usage_unavailable:'सिधा भिडियो सेवा अहिले उपलब्ध छैन। अरू विवरण सुरक्षित छन्—पछि प्रयास गर्नुहोस् वा तलको “भिडियो लिंक प्रयोग गर्नुहोस्” बाट जारी राख्नुहोस्।',not_available:'यो दर्तामा अहिले नयाँ भिडियो थप्न मिल्दैन। अरू विवरण सुरक्षित छन्—अर्को चरणका लागि आयोजकलाई सम्पर्क गर्नुहोस्।'}};
const MODES={
 en:{method:'Video submission',phone:'Upload video',phoneHelp:'Pick from phone or computer (60–90s · up to 1 GB)',linkMode:'Paste video link',linkHelp:'Public or Unlisted YouTube / Drive link',selected:'Selected',fileStep:'1. Choose your recording',sendStep:'2. Upload your video',linkStep:'Paste a Public or Unlisted video link:',useLinkFallback:'Use video link instead (YouTube / Google Drive)'},
 zh:{method:'影片提交方式',phone:'直接上傳影片',phoneHelp:'從手機或電腦選片（60–90 秒・上限 1 GB）',linkMode:'貼上已有的影片連結（推薦・免等待）',linkHelp:'YouTube／雲端連結（須公開或不公開，否則通知 48 小時補件）',selected:'已選擇',fileStep:'1. 選擇手機或電腦中的影片',sendStep:'2. 開始上傳',linkStep:'貼上公開或不公開的影片連結：',useLinkFallback:'改用外部影片連結（YouTube / Google Drive）'},
 ne:{method:'भिडियो बुझाउने तरिका',phone:'भिडियो अपलोड',phoneHelp:'फोन वा कम्प्युटरबाट छान्नुहोस् (६०–९० सेकेन्ड · 1 GB सम्म)',linkMode:'भिडियो लिंक राख्नुहोस्',linkHelp:'खुला (Public वा Unlisted) YouTube / Drive लिंक',selected:'छानिएको',fileStep:'१. आफ्नो भिडियो छान्नुहोस्',sendStep:'२. भिडियो अपलोड गर्नुहोस्',linkStep:'खुला भिडियो लिंक यहाँ राख्नुहोस्:',useLinkFallback:'भिडियो लिंक प्रयोग गर्नुहोस् (YouTube / Google Drive)'}
};
const REVIEW={
 en:{ready:'Video upload successful! Your video passed the system check. You can continue registration without previewing.',processing:'Video received. Checking length and playback…',checkPending:'File received. Rechecking soon — do not upload again.',preview:'Preview video (optional)',previewHint:'Optional preview — you can continue without watching.',preview_unavailable:'Preview unavailable right now; verified video is ready.',too_short:'Thank you for sharing your voice with us! We received your video, but it is shorter than 60 seconds. To give the judges enough time to enjoy your singing, please tap “Replace video” and upload a 60–90-second performance. We look forward to hearing you!',not_found:'We’re sorry, but we can’t find your earlier video right now. Please tap “Replace video” to choose it again, or contact the organizer for help. We look forward to receiving your performance!',source_duration_limit:'Video is over 2 minutes. Please trim it under 2 minutes or use a video link.',source_privacy_or_uid:'We’re sorry, but we cannot confirm that this video can be played securely yet. Please contact the organizer so we can help you check your recording.',video_invalid:'Thank you for sending your video! We cannot confirm that it meets the entry requirements yet. Please contact the organizer so we can help you check your video and complete your registration.',terminal:'Thank you for taking part! This video cannot be used as an entry yet. Please contact the organizer; we’ll be happy to help you complete your registration.'},
 zh:{ready:'影片上傳成功！已通過系統驗證，可繼續報名。',processing:'影片已收到，正在確認片長與播放，請稍候。',checkPending:'檔案已收到，暫時無法確認影片狀態，系統會自動重查，請勿重傳。',preview:'預覽影片（選用）',previewHint:'可選用預覽，不預覽也能繼續報名。',preview_unavailable:'暫時無法預覽，已驗證的影片仍可繼續報名。',too_short:'謝謝您分享您的歌聲！我們已收到您的影片，但演唱時間不足60秒。為了讓評審更充分地欣賞您的演唱，請點選「更換影片」，上傳一段60～90秒的演唱影片。期待您的精彩演出！',not_found:'很抱歉，我們暫時找不到您先前上傳的影片。請點選「更換影片」重新選擇，或聯絡主辦方協助。期待收到您的演唱！',source_duration_limit:'影片超過 2 分鐘上限。請先剪短至 2 分鐘內，或改用影片連結。',source_privacy_or_uid:'很抱歉，我們暫時無法確認這支影片能否安全播放。歡迎聯絡主辦方，我們會協助您確認影片。',video_invalid:'謝謝您提供影片！我們暫時無法確認這支影片是否符合參賽規格。歡迎聯絡主辦方，讓我們協助您確認影片並完成報名。',terminal:'謝謝您的參與！這支影片暫時還不能作為參賽作品。歡迎聯絡主辦方，我們很樂意協助您完成報名。'},
 ne:{ready:'भिडियो सफलतापूर्वक अपलोड भयो। दर्ता जारी राख्न सक्नुहुन्छ।',processing:'भिडियो प्राप्त भयो, अवधि जाँच हुँदैछ…',checkPending:'फाइल प्राप्त भयो। स्थिति फेरि जाँच हुँदैछ, दोहोर्‍याएर अपलोड नगर्नुहोस्।',preview:'भिडियो हेर्नुहोस् (ऐच्छिक)',previewHint:'भिडियो नहेरी पनि दर्ता जारी राख्न सक्नुहुन्छ।',preview_unavailable:'अहिले भिडियो हेर्न सकिएन, तर प्रमाणित भिडियो तयार छ।',too_short:'आफ्नो स्वर हामीसँग बाँड्नुभएकोमा धन्यवाद! तपाईंको भिडियो प्राप्त भयो, तर यो ६० सेकेन्डभन्दा छोटो छ। निर्णायकहरूले तपाईंको गायन राम्रोसँग सुन्न सकून् भनेर कृपया “भिडियो बदल्नुहोस्” थिची ६०–९० सेकेन्डको गायन भिडियो पठाउनुहोस्। तपाईंको प्रस्तुति सुन्न हामी उत्सुक छौँ!',not_found:'माफ गर्नुहोस्, तपाईंको पहिलेको भिडियो अहिले भेटिएन। कृपया “भिडियो बदल्नुहोस्” थिचेर फेरि छान्नुहोस् वा सहयोगका लागि आयोजकलाई सम्पर्क गर्नुहोस्। तपाईंको प्रस्तुति प्राप्त गर्न हामी उत्सुक छौँ!',source_duration_limit:'भिडियो २ मिनेटभन्दा लामो छ। कृपया २ मिनेटभित्र काट्नुहोस् वा भिडियो लिङ्क प्रयोग गर्नुहोस्।',source_privacy_or_uid:'माफ गर्नुहोस्, यो भिडियो सुरक्षित रूपमा चलाउन मिल्छ कि मिल्दैन भन्ने पुष्टि भएको छैन। भिडियो जाँच गर्न सहयोगका लागि कृपया आयोजकलाई सम्पर्क गर्नुहोस्।',video_invalid:'भिडियो पठाउनुभएकोमा धन्यवाद! यो भिडियो प्रतियोगिताका नियमअनुसार छ कि छैन भन्ने पुष्टि गर्न सकेका छैनौँ। भिडियो जाँच र दर्ता पूरा गर्न कृपया आयोजकलाई सम्पर्क गर्नुहोस्।',terminal:'सहभागी हुनुभएकोमा धन्यवाद! यो भिडियो अहिले प्रतियोगितामा प्रयोग गर्न मिल्दैन। दर्ता पूरा गर्न सहयोग चाहिए कृपया आयोजकलाई सम्पर्क गर्नुहोस्।'}
};
const MANAGE={
 en:{remove:'Delete video',replace:'Replace video',deleteConfirm:'Delete this video permanently? Your other registration information will be kept.',replaceConfirm:'Delete this video and select a new one? Your other registration information will be kept.',deleted:'Video deleted. Choose another video to upload.',delete_pending:'Deletion is not yet confirmed. Your other form details are safe, but this slot is paused until deleted—tap “Delete video” again (do NOT upload a duplicate), or contact the organizer.',delete_reconciliation_required:'The organizer must resolve this incomplete upload before it can be removed. Your other form details are safe.',deleteBusy:'Deleting video…',restored:'An earlier upload was found. Check its status, preview it when ready, or delete it to start again.',restoredWaiting:'Checking your previous upload. The transfer is not yet confirmed.',restoreFailed:'Could not load previous uploads. Your form details are safe—tap “Reload my videos” before uploading.',reloadDraft:'Reload my videos',recovering:'Checking for an earlier upload…',unknownStart:'The upload could not be confirmed. Your form details are safe—tap “Reload my videos” to check before continuing.'},
 zh:{remove:'刪除影片',replace:'更換影片',deleteConfirm:'確定永久刪除這支影片？其他報名資料會保留。',replaceConfirm:'確定刪除原影片，再選擇新影片？其他報名資料會保留。',deleted:'影片已刪除，可以重新選擇影片上傳。',delete_pending:'尚未確認刪除成功。其他報名資料安全保留，但此欄暫停不可繼續；請再按「刪除影片」（請勿重複上傳），或聯絡主辦方處理。',delete_reconciliation_required:'這筆未完成上傳需要主辦方協助處理，暫時不能繼續或刪除。其他報名資料安全保留。',deleteBusy:'正在刪除影片…',restored:'已找到先前上傳的影片。可查詢狀態、完成後預覽，或刪除後重新上傳。',restoredWaiting:'正在查詢先前的影片，尚未確認檔案是否完整接收。',restoreFailed:'暫時無法讀取先前影片。其他報名資料安全保留；請先點「重新載入我的影片」。',reloadDraft:'重新載入我的影片',recovering:'正在檢查先前的上傳…',unknownStart:'暫時無法確認上傳。其他報名資料安全保留；請按「重新載入我的影片」確認後再繼續。'},
 ne:{remove:'भिडियो मेटाउनुहोस्',replace:'भिडियो बदल्नुहोस्',deleteConfirm:'यो भिडियो स्थायी रूपमा मेटाउने? अरू दर्ता विवरण सुरक्षित रहनेछ।',replaceConfirm:'पुरानो भिडियो मेटाएर नयाँ छान्ने? अरू विवरण सुरक्षित रहनेछ।',deleted:'भिडियो मेटियो। अर्को भिडियो छान्नुहोस्।',delete_pending:'मेटाइएको पुष्टि भएन। अरू विवरण सुरक्षित छन्, तर यो स्लट अहिले रोकिएको छ—दोहोर्‍याएर अपलोड नगरी फेरि “भिडियो मेटाउनुहोस्” थिच्नुहोस् वा आयोजकलाई सम्पर्क गर्नुहोस्।',delete_reconciliation_required:'यो अधुरो अपलोड हटाउन आयोजकको सहयोग आवश्यक छ। अरू विवरण सुरक्षित छन्।',deleteBusy:'भिडियो मेटाउँदै…',restored:'पहिलेको अपलोड भेटियो। स्थिति जाँच गर्नुहोस् वा मेटाएर फेरि अपलोड गर्नुहोस्।',restoredWaiting:'पहिलेको अपलोड जाँच हुँदैछ। फाइल प्राप्त भएको पुष्टि भएको छैन।',restoreFailed:'पहिलेका भिडियो लोड भएनन्। अरू विवरण सुरक्षित छन्—पहिले फेरि लोड गर्नुहोस्।',reloadDraft:'मेरा भिडियो फेरि लोड गर्नुहोस्',recovering:'पहिलेको अपलोड जाँच हुँदैछ…',unknownStart:'अपलोड पुष्टि भएन। अरू विवरण सुरक्षित छन्—अगाडि बढ्नुअघि “मेरा भिडियो फेरि लोड गर्नुहोस्” थिच्नुहोस्।'}
};
const FILE_HELP={
 zh:{size:'影片超過1 GB，尚未上傳。請重選較小影片或改用連結。',format:'不支援此影片格式，請重選其他影片或改用連結。',empty:'影片無法讀取，請重新選擇。',shortNotice:(s)=>`影片約 ${s} 秒（作品規定 60–90 秒），請點「2. 開始上傳」。`,tooShort:(s)=>`影片約 ${s} 秒（建議 60–90 秒，仍可直接上傳）。`,tooLong:(c)=>`影片約 ${c}，超過 2 分鐘上限，尚未上傳。請剪短至 2 分鐘內，或改用影片連結。`,trimNotice:(c)=>`影片約 ${c}（作品規定 60–90 秒），請點「2. 開始上傳」。`,pickAgain:'＋ 重新選擇影片'},
 en:{size:'Video is over 1 GB and not uploaded. Pick a smaller file or use a link.',format:'Unsupported video format. Pick another file or use a link.',empty:'Empty video file. Please pick another video.',shortNotice:(s)=>`Length ~${s}s (rule: 60–90s). Tap “2. Upload your video”.`,tooShort:(s)=>`Length ~${s}s (recommended 60–90s; you can still upload).`,tooLong:(c)=>`Length ~${c} exceeds the 2-minute limit (not uploaded). Trim under 2 minutes or use a video link.`,trimNotice:(c)=>`Length ~${c} (rule: 60–90s). Tap “2. Upload your video”.`,pickAgain:'＋ Choose another video'},
 ne:{size:'भिडियो 1 GB भन्दा ठूलो छ, अपलोड गरिएन। सानो फाइल छान्नुहोस् वा लिङ्क प्रयोग गर्नुहोस्।',format:'यो भिडियो ढाँचा समर्थित छैन। अर्को भिडियो वा लिङ्क छान्नुहोस्।',empty:'भिडियो फाइल खाली छ। अर्को भिडियो छान्नुहोस्।',shortNotice:(s)=>`भिडियो करिब ${s} सेकेन्ड (नियम ६०–९० सेकेन्ड)। अपलोड थिच्नुहोस्।`,tooShort:(s)=>`भिडियो लगभग ${s} सेकेन्ड (सिधै अपलोड गर्न मिल्छ)।`,tooLong:(c)=>`भिडियो लगभग ${c} को छ (२ मिनेटभन्दा लामो), अपलोड गरिएन। २ मिनेटभित्र काट्नुहोस् वा लिङ्क राख्नुहोस्।`,trimNotice:(c)=>`भिडियो करिब ${c} (नियम ६०–९० सेकेन्ड)। अपलोड थिच्नुहोस्।`,pickAgain:'＋ अर्को भिडियो छान्नुहोस्'}
};
const terminalChecks=new Set(['too_short','source_duration_limit','source_privacy_or_uid','video_invalid','not_found','provider_reconciliation_required','delete_pending']);
const supported=new Set('mp4 m4v mov qt mkv avi flv ts mts m2ts mpg mpeg vob mxf lxf gxf 3gp webm'.split(' '));
const ext=f=>f?.name?.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const formatClock=sec=>{const s=Math.max(0,Math.floor(Number(sec)||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const formatSize=bytes=>{const n=Number(bytes)||0;if(n>=1000000)return (n/1000000).toFixed(1)+' MB';if(n>=1000)return Math.max(1,Math.round(n/1000))+' KB';return n+' B'};
function probeLocalDuration(file){
 if(typeof document==='undefined'||typeof URL?.createObjectURL!=='function'||!file)return Promise.resolve(null);
 return new Promise(resolve=>{
  let settled=false;
  const objUrl=URL.createObjectURL(file);
  const v=document.createElement('video');
  v.preload='metadata';v.muted=true;
  const done=val=>{if(settled)return;settled=true;clearTimeout(t);v.onloadedmetadata=v.onerror=null;v.removeAttribute('src');try{v.load()}catch{}try{URL.revokeObjectURL(objUrl)}catch{}resolve(val)};
  const t=setTimeout(()=>done(null),4000);
  v.onloadedmetadata=()=>done(Number.isFinite(v.duration)&&v.duration>0?v.duration:null);
  v.onerror=()=>done(null);
  v.src=objUrl;
 });
}
const endpoint='/api/e2e/stream-intake-test';
async function request(body){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
 try{
  const r=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});
  const j=await r.json();
  if(!r.ok||j.ok!==true)throw Error(j.error||'stream_failed');
  return j;
 }finally{clearTimeout(timer)}
}
export function mountStreamMember(form,{api=request,transfer=transferStreamFile,revealThrough=()=>{},locale=()=>window.GHVLocale?.lang||document.documentElement.lang||'en'}={}){
 const cards=[];let enabled=false,owner=null,working=false,version=1,recovering=false,recoverFailed=false,recoveryEpoch=0;
 const tr=()=>{const lang=locale()==='ne'?'ne':String(locale()).startsWith('zh')?'zh':'en';return {...COPY[lang],...(version===2?V2_COPY[lang]:{}),...FAIL[lang],...MODES[lang],...(version===2?{...REVIEW[lang],...MANAGE[lang]}:{})}};
 for(let position=1;position<=5;position++){
  const url=form.querySelector('[name="'+(position===1?'demo_url':'demo_'+position+'_url')+'"]');if(!url)continue;
  const label=url.closest('label');if(!label)continue;
  const box=el('section',null,'stream-member-card');box.hidden=true;box.dataset.streamPosition=position;
  const title=el('h3'),hint=el('p',null,'stream-member-hint');
  const modes=el('fieldset',null,'stream-methods'),legend=el('legend');modes.append(legend);
  function choice(value){const wrap=el('label',null,'stream-choice'),radio=el('input'),copy=el('span',null,'stream-choice-copy'),heading=el('strong'),detail=el('span'),selected=el('span',null,'stream-choice-selected');radio.type='radio';radio.name='stream_method_'+position;radio.value=value;copy.append(heading,detail,selected);wrap.append(radio,copy);modes.append(wrap);return {wrap,radio,heading,detail,selected}}
  const phone=choice('file'),linkChoice=choice('link'),linkStep=el('p',null,'stream-link-step'),pasteUrlBtn=el('button',null,'btn btn-soft stream-paste-btn');pasteUrlBtn.type='button';pasteUrlBtn.hidden=true;
  pasteUrlBtn.addEventListener('click',async()=>{try{const txt=await navigator.clipboard.readText();if(txt&&txt.trim()){url.value=txt.trim();url.dispatchEvent(new Event('input',{bubbles:true}));url.dispatchEvent(new Event('change',{bubbles:true}));url.focus();}}catch{url.focus();}});
  const content=el('div',null,'stream-member-content');content.hidden=true;
  const seniorSteps=el('div',null,'stream-senior-steps');
  const limitGrid=el('div',null,'stream-limit-grid');
  const limitWork=el('div',null,'stream-limit-item is-work'),limitRaw=el('div',null,'stream-limit-item is-raw');
  limitGrid.append(limitWork,limitRaw);
  const stageBar=el('ol',null,'stream-stage-bar');
  const stageItems=[0,1,2,3].map(()=>{const li=el('li',null,'stream-stage-item');stageBar.append(li);return li});
  const nextStep=el('p',null,'stream-next-step');nextStep.setAttribute('aria-live','polite');
  const fileLabel=el('div',null,'stream-file-label'),fileText=el('span'),file=el('input');file.type='file';file.accept='video/mp4,video/quicktime,.mp4,.mov';const pickButton=el('button',null,'btn btn-primary stream-pick-button'),pickedName=el('span',null,'stream-picked-name');pickButton.type='button';file.tabIndex=-1;file.id='stream-file-'+position;file.setAttribute('aria-labelledby','stream-file-label-'+position);fileText.id='stream-file-label-'+position;fileLabel.append(fileText,file,pickButton,pickedName);pickButton.addEventListener('click',e=>{e.preventDefault();if(!file.disabled)file.click()});
  const actions=el('div',null,'stream-member-actions'),send=el('button',null,'btn btn-primary'),check=el('button',null,'btn btn-soft');send.type=check.type='button';actions.append(send,check);
  const progress=el('progress');progress.max=100;progress.value=0;progress.setAttribute('aria-label','Upload progress');const percent=el('span','0%','stream-percent');
  const meter=el('div',null,'stream-meter');meter.append(progress,percent);const uploadHint=el('p',null,'stream-member-hint');uploadHint.hidden=true;
  const status=el('p',null,'stream-member-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const durationMeta=el('p',null,'stream-duration-meta');durationMeta.hidden=true;
  const trimBox=el('div',null,'stream-trim-box'),trimGuide=el('p',null,'stream-trim-guide'),trimSummary=el('p',null,'stream-trim-summary'),trimTrack=el('div',null,'stream-trim-track'),trimWindow=el('div',null,'stream-trim-window'),trimRange=el('input',null,'stream-trim-range'),trimControls=el('div',null,'stream-trim-controls'),trimMinus=el('button','-10s','btn btn-soft stream-trim-step'),trimPlus=el('button','+10s','btn btn-soft stream-trim-step'),trimLabel=el('label'),trimText=el('span'),trimStart=el('input'),trimButton=el('button',null,'btn btn-primary');trimTrack.append(trimWindow);trimRange.type='range';trimRange.min='0';trimRange.max='0';trimRange.step='1';trimRange.value='0';trimStart.type='number';trimStart.min=0;trimStart.step=1;trimStart.value=0;trimMinus.type=trimPlus.type=trimButton.type='button';trimLabel.append(trimText,trimStart);trimControls.append(trimMinus,trimLabel,trimPlus);trimBox.append(trimGuide,trimSummary,trimTrack,trimRange,trimControls,trimButton);trimBox.hidden=true;
  const reviewBox=el('div',null,'stream-review'),reviewHint=el('p'),previewButton=el('button',null,'btn btn-soft'),frame=el('iframe');
  previewButton.type='button';frame.hidden=true;frame.allow='encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='origin';reviewBox.append(reviewHint,previewButton,frame);
  const manage=el('div',null,'stream-member-actions stream-manage'),replaceButton=el('button',null,'btn btn-primary'),deleteButton=el('button',null,'btn btn-soft'),reload=el('button',null,'btn btn-soft'),linkFallback=el('button',null,'btn btn-soft stream-link-fallback');replaceButton.type=deleteButton.type=reload.type=linkFallback.type='button';manage.append(replaceButton,deleteButton,reload,linkFallback);
  const support=el('p',null,'stream-member-hint stream-support-box'),supportText=el('span'),supportWa=el('a','WhatsApp 專人協助 (+977 9802888858)','stream-wa-link'),supportMail=el('a','goldenhimalpalace@gmail.com'),supportPhone=el('a','+977 9802888858');supportWa.href='https://wa.me/9779802888858';supportWa.target='_blank';supportWa.rel='noopener noreferrer';supportMail.href='mailto:goldenhimalpalace@gmail.com';supportPhone.href='tel:+9779802888858';support.append(supportText,document.createTextNode(' '),supportWa,document.createTextNode(' · '),supportPhone,document.createTextNode(' · '),supportMail);support.hidden=true;
  const fallback=el('small',null,'stream-member-hint');content.append(limitGrid,stageBar,nextStep,fileLabel,status,durationMeta,manage,actions,meter,uploadHint,reviewBox,trimBox,fallback);box.append(title,modes,seniorSteps,hint,content,linkStep,pasteUrlBtn,support);label.before(box);
  const c={position,url,label,box,content,file,state:'idle',direct:false,intent:null,selected:null,controller:null,active:false,attempted:false,duration:0,localSeconds:0,pickSeq:0,timer:null,failure:null,transferred:false,previewLoaded:false};
  cards.push(c);
  linkFallback.addEventListener('click',()=>{if(working||recovering||c.intent)return;c.pickSeq++;c.direct=false;c.failure=null;c.fileProblem=null;c.rejectedName='';c.localSeconds=0;c.state='idle';repaint();url.focus()});
  function clampTrimStart(raw){const maxStart=Math.max(0,Math.floor(c.duration)-90);const num=Number.isFinite(Number(raw))?Math.floor(Number(raw)):0;return Math.min(maxStart,Math.max(0,num))}
  function updateTrimSummary(){
   if(c.state!=='trim'||!(c.duration>90)){trimGuide.textContent='';trimSummary.textContent='';return}
   const maxStart=Math.max(0,Math.floor(c.duration)-90);
   const start=clampTrimStart(trimStart.value);
   const lang=locale()==='ne'?'ne':String(locale()).startsWith('zh')?'zh':'en';
   const totalSec=Math.round(c.duration);
   trimGuide.textContent={
    zh:'拖曳滑桿選出 90 秒片段，再按確認。',
    en:'Drag the slider to pick 90 seconds, then tap Confirm.',
    ne:'९० सेकेन्ड छान्न स्लाइडर तान्नुहोस्, अनि पुष्टि थिच्नुहोस्।'
   }[lang];
   trimSummary.textContent={
    zh:`原片總長 ${totalSec} 秒（${formatClock(totalSec)}）｜將保留 ${formatClock(start)} ～ ${formatClock(start+90)}（90 秒）`,
    en:`Original ${totalSec}s (${formatClock(totalSec)}) · Selected excerpt: ${formatClock(start)} – ${formatClock(start+90)} (90s)`,
    ne:`मूल भिडियो ${totalSec} सेकेन्ड (${formatClock(totalSec)}) · छानिएको अंश: ${formatClock(start)} – ${formatClock(start+90)} (९० सेकेन्ड)`
   }[lang];
   const leftPct=totalSec>0?(start/totalSec)*100:0;
   const widthPct=totalSec>0?Math.min(100-leftPct,(90/totalSec)*100):100;
   trimWindow.style.left=leftPct.toFixed(2)+'%';
   trimWindow.style.width=widthPct.toFixed(2)+'%';
   trimWindow.textContent=`${formatClock(start)} – ${formatClock(start+90)}`;
   trimRange.max=String(maxStart);
   trimRange.value=String(start);
   trimRange.disabled=working||maxStart<=0;
   trimRange.setAttribute('aria-label',tr().trimLabel||'Start time');
   trimMinus.disabled=working||start<=0;
   trimPlus.disabled=working||start>=maxStart;
  }
  trimRange.addEventListener('input',()=>{trimStart.value=String(clampTrimStart(trimRange.value));updateTrimSummary()});
  trimStart.addEventListener('input',updateTrimSummary);
  trimMinus.addEventListener('click',()=>{trimStart.value=String(clampTrimStart(Number(trimStart.value)-10));updateTrimSummary()});
  trimPlus.addEventListener('click',()=>{trimStart.value=String(clampTrimStart(Number(trimStart.value)+10));updateTrimSummary()});
  function draw(){
   const t=tr();replaceButton.textContent=t.replace||'';deleteButton.textContent=t.remove||'';reload.textContent=t.reloadDraft||'';linkFallback.textContent=t.useLinkFallback||'';replaceButton.hidden=deleteButton.hidden=version!==2||!c.intent;reload.hidden=version!==2||!(recoverFailed||c.state==='unknownStart'||c.failure==='reservation_unavailable');linkFallback.hidden=!!c.intent||(!['capacity_limit','usage_unavailable'].includes(c.failure)&&!['tooLong','size'].includes(c.fileProblem));manage.hidden=replaceButton.hidden&&deleteButton.hidden&&reload.hidden&&linkFallback.hidden;replaceButton.disabled=deleteButton.disabled=working||recovering;reload.disabled=working||recovering;linkFallback.disabled=working||recovering;reviewBox.hidden=version!==2||!['trim','ready'].includes(c.state);reviewHint.textContent=t.previewHint||'';previewButton.textContent=t.preview||'';previewButton.disabled=working;frame.title=t.preview||'';file.accept=version===2?'video/*,'+[...supported].map(x=>'.'+x).join(','):'video/mp4,video/quicktime,.mp4,.mov';trimBox.hidden=c.state!=='trim';trimText.textContent=t.trimLabel||'';trimButton.textContent=t.trimButton||'';trimStart.max=Math.max(0,Math.floor(c.duration)-90);trimButton.disabled=working;updateTrimSummary();title.textContent=t.title;hint.textContent=t.hint;legend.textContent=t.method;phone.heading.textContent=t.phone;phone.detail.textContent=t.phoneHelp;linkChoice.heading.textContent=t.linkMode;linkChoice.detail.textContent=t.linkHelp;for(const [choice,selected] of [[phone,c.direct],[linkChoice,!c.direct]]){choice.radio.checked=selected;choice.radio.disabled=working||recovering||!enabled||(version===2&&!!c.intent&&!selected);choice.wrap.dataset.locked=String(version===2&&!!c.intent&&!selected);choice.wrap.dataset.selected=String(selected);choice.selected.textContent=t.selected;choice.selected.hidden=!selected}linkStep.textContent=t.linkStep;linkStep.hidden=c.direct;hint.hidden=!c.direct||version===2;fileText.textContent=t.fileStep;fileText.hidden=true;send.textContent=c.intent?t.retry:t.sendStep;check.textContent=t.check;fallback.textContent=t.fallback;fallback.hidden=true;
   const fileLang=locale()==='ne'?'ne':String(locale()).startsWith('zh')?'zh':'en',fileHelp=FILE_HELP[fileLang];
   const rawHelp=version===2&&c.fileProblem?fileHelp[c.fileProblem]:null;
   const formattedHelp=typeof rawHelp==='function'?(c.fileProblem==='tooShort'?rawHelp(c.localSeconds):rawHelp(formatClock(c.localSeconds))):rawHelp;
   const trimPreHint=version===2&&c.state==='idle'&&c.selected?(c.localSeconds>0&&c.localSeconds<60?fileHelp.shortNotice(c.localSeconds):(c.localSeconds>90&&c.localSeconds<=120?fileHelp.trimNotice(formatClock(c.localSeconds)):null)):null;
   const explanation=formattedHelp||(c.failure!=='preview_unavailable'&&Object.hasOwn(t,c.failure)?t[c.failure]:null)||trimPreHint;
   status.textContent=recovering?t.recovering:recoverFailed?t.restoreFailed:(explanation||t[c.state]||t.idle);
   status.dataset.state=c.state;
   status.hidden=c.state==='idle'&&!explanation&&!recovering&&!recoverFailed;
   const showDuration=c.state==='ready'&&Number.isFinite(c.duration)&&c.duration>0;
   durationMeta.hidden=!showDuration;
   if(showDuration){const sec=Math.round(c.duration);const base={zh:`已確認影片長度：${sec} 秒（${formatClock(sec)}）`,en:`Verified length: ${sec}s (${formatClock(sec)})`,ne:`प्रमाणित अवधि: ${sec} सेकेन्ड (${formatClock(sec)})`}[fileLang];durationMeta.textContent=base}
   const helpLang=locale()==='ne'?'ne':String(locale()).startsWith('zh')?'zh':'en';
   supportText.textContent={zh:'需要協助？',en:'Need help?',ne:'सहयोग चाहिन्छ?'}[helpLang];
   support.hidden=!(recoverFailed||c.fileProblem||c.failure||['error','invalid','terminal','delete_pending','startBlocked','unknownStart'].includes(c.state));
   seniorSteps.hidden=true;
   const limitCopy={
    zh:{wL:'作品時長',wV:'60–90 秒',rL:'檔案上限',rV:'1 GB'},
    en:{wL:'Length',wV:'60–90 sec',rL:'Max file',rV:'1 GB'},
    ne:{wL:'अवधि',wV:'६०–९० सेकेन्ड',rL:'सीमा',rV:'1 GB'}
   }[helpLang];
   limitWork.replaceChildren(el('small',limitCopy.wL),el('strong',limitCopy.wV));
   limitRaw.replaceChildren(el('small',limitCopy.rL),el('strong',limitCopy.rV));
   const stageLabels={
    zh:['1. 選檔','2. 上傳中','3. 確認影片','4. 送出報名'],
    en:['1. Pick','2. Upload','3. Verify','4. Submit'],
    ne:['१. छान्नुहोस्','२. अपलोड','३. पुष्टि','४. पेश']
   }[helpLang];
   const activeStage=c.state==='ready'?3:(['processing','trim','checkPending','restoredWaiting'].includes(c.state)?2:(c.state==='sending'?1:0));
   stageItems.forEach((li,idx)=>{
    li.textContent=stageLabels[idx];
    li.dataset.status=idx<activeStage?'done':idx===activeStage?'current':'todo';
   });
   const nextCopy={
    zh:{
     pick:'點下方「＋ 選擇我的影片」即可上傳。',
     upload:'影片已選好，請點「2. 開始上傳」。',
     sending:'上傳中，請保持畫面開啟。',
     error:'連線中斷，請點「繼續上傳」接續。',
     processing:'上傳完成，系統確認中，請稍候。',
     trim:'滑動選出 90 秒片段，按「確認保留 90 秒」。',
     ready:'✅ 影片已確認！請按「下一步」並於最後送出報名。',
     delete_pending:'此欄暫停中，請再按「刪除影片」。',
     deleteBusy:'正在刪除影片…',
     unknownStart:'請先點「重新載入我的影片」確認狀態。',
     checkPending:'檔案已收到，可稍候或點「查詢影片狀態」。',
     deleted:'已刪除，可重新選片。',
     terminal:'此影片無法使用，請點「更換影片」。'
    },
    en:{
     pick:'Tap “＋ Choose my video” below.',
     upload:'File ready — tap “2. Upload your video”.',
     sending:'Uploading — keep this page open.',
     error:'Paused — tap “Resume upload” to continue.',
     processing:'Uploaded — verifying video, please wait.',
     trim:'Select 90 seconds, then tap Confirm.',
     ready:'✅ Video ready! Tap Next and submit at the end.',
     delete_pending:'Slot paused — tap “Delete video” again.',
     deleteBusy:'Deleting video…',
     unknownStart:'Tap “Reload my videos” to check status.',
     checkPending:'File received — wait or tap “Check video status”.',
     deleted:'Deleted — pick a new video.',
     terminal:'Video unusable — tap “Replace video”.'
    },
    ne:{
     pick:'तल “＋ मेरो भिडियो छान्नुहोस्” थिच्नुहोस्।',
     upload:'फाइल छानियो — “२. भिडियो अपलोड गर्नुहोस्” थिच्नुहोस्।',
     sending:'अपलोड हुँदैछ — यो पृष्ठ खुला राख्नुहोस्।',
     error:'रोकियो — “अपलोड जारी राख्नुहोस्” थिच्नुहोस्।',
     processing:'अपलोड भयो — जाँच हुँदैछ, कृपया पर्खनुहोस्।',
     trim:'९० सेकेन्ड छानेर पुष्टि थिच्नुहोस्।',
     ready:'✅ भिडियो पुष्टि भयो! तल “अर्को” थिचेर फारम पठाउनुहोस्।',
     delete_pending:'स्लट रोकियो — फेरि “भिडियो मेटाउनुहोस्” थिच्नुहोस्।',
     deleteBusy:'भिडियो मेटाउँदै…',
     unknownStart:'पहिले “मेरा भिडियो फेरि लोड गर्नुहोस्” थिच्नुहोस्।',
     checkPending:'फाइल प्राप्त भयो — स्थिति जाँच गर्नुहोस्।',
     deleted:'मेटाइयो — नयाँ भिडियो छान्नुहोस्।',
     terminal:'“भिडियो बदल्नुहोस्” थिच्नुहोस्।'
    }
   }[helpLang];
   const nextKey=recovering||recoverFailed?'unknownStart':c.state==='error'?'error':c.state==='delete_pending'?'delete_pending':c.state==='deleteBusy'?'deleteBusy':c.state==='deleted'?'deleted':c.state==='terminal'?'terminal':c.state==='ready'?'ready':c.state==='trim'?'trim':c.state==='sending'?'sending':c.state==='processing'||c.state==='restoredWaiting'?'processing':c.state==='checkPending'?'checkPending':c.state==='unknownStart'?'unknownStart':c.selected&&!c.transferred&&!c.intent?'upload':'pick';
   nextStep.textContent=nextCopy[nextKey]||nextCopy.pick;
   nextStep.dataset.tone=['error','delete_pending','terminal','unknownStart'].includes(nextKey)?'warn':nextKey==='ready'?'ok':'info';
   pasteUrlBtn.hidden=c.direct;
   pasteUrlBtn.textContent={zh:'📋 貼上影片網址',en:'📋 Paste video link',ne:'📋 भिडियो लिङ्क पेस्ट गर्नुहोस्'}[helpLang];
   uploadHint.hidden=true;
   if(c.state==='trim')reviewHint.textContent={zh:'預覽為選用；請在下方選出 90 秒並確認。',en:'Preview is optional. Select 90 seconds below and confirm.',ne:'हेर्नु ऐच्छिक हो। तल ९० सेकेन्ड छानेर पुष्टि गर्नुहोस्।'}[helpLang];
   if(c.failure==='preview_unavailable')reviewHint.textContent=t.preview_unavailable;
   else if(c.previewLoaded&&!frame.hidden&&c.state==='ready')reviewHint.textContent={zh:'不預覽也能繼續報名。',en:'You can continue without previewing.',ne:'नहेरी पनि दर्ता जारी राख्न सक्नुहुन्छ।'}[helpLang];
   content.hidden=!c.direct;label.hidden=c.direct;url.disabled=c.direct;url.required=!c.direct;
   // A separate file input validity guard prevents leaving the song step before verified.
   file.setCustomValidity(c.direct&&c.state!=='ready'?t.pending:'');
   file.disabled=recovering||recoverFailed||!c.direct||c.active||!!c.intent||c.attempted;
   const local=String(locale());pickButton.textContent=local.startsWith('zh')?'＋ 選擇我的影片':local==='ne'?'＋ मेरो भिडियो छान्नुहोस्':'＋ Choose my video';
   if(version===2&&c.fileProblem)pickButton.textContent=fileHelp.pickAgain;
   pickButton.disabled=file.disabled;fileLabel.hidden=version===2&&(recovering||recoverFailed||!!c.intent||c.attempted);
   const selectedLabel=c.selected?(local.startsWith('zh')?`${c.selected.name}（${formatSize(c.selected.size)}）`:`${c.selected.name} (${formatSize(c.selected.size)})`):'';
   pickedName.textContent=selectedLabel||c.rejectedName||'';
   pickedName.hidden=!pickedName.textContent;
   // intent is bound to the originally selected file
   send.hidden=version===2&&(recovering||recoverFailed||!c.selected||c.transferred||(c.intent&&!c.intent.uploadURL)||['unknownStart','delete_pending','deleteBusy','terminal'].includes(c.state));
   send.disabled=working||recovering||recoverFailed||!c.selected||c.state==='ready'||c.state==='processing'||c.state==='trim'||(c.attempted&&!c.intent);
   check.hidden=version===2&&(!c.intent||['ready','trim','terminal','delete_pending'].includes(c.state));
   // Never show a stale 100% progress bar during delete_pending/deleteBusy/deleted/terminal.
   const hideMeterForState=['delete_pending','deleteBusy','deleted','terminal','unknownStart','startBlocked'].includes(c.state);
   meter.hidden=hideMeterForState||(version===2&&!c.transferred&&!c.active&&!c.intent?.uploadURL);
   check.disabled=working||!c.intent||c.state==='ready'||c.state==='trim';
   // Highlight strictly ONE primary action button for the current state.
   const primaryBtn=
    !deleteButton.hidden&&!deleteButton.disabled&&c.state==='delete_pending'?deleteButton
    :!reload.hidden&&!reload.disabled?reload
    :!trimButton.hidden&&!trimButton.disabled&&c.state==='trim'?trimButton
    :!send.hidden&&!send.disabled&&c.selected&&!c.transferred?send
    :!fileLabel.hidden&&!pickButton.disabled&&!c.selected?pickButton
    :!check.hidden&&!check.disabled&&c.state==='checkPending'?check
    :null;
   for(const btn of [pickButton,send,trimButton,deleteButton,reload,check])btn.classList.toggle('stream-send-highlight',btn===primaryBtn);
  }
  function repaint(){cards.forEach(v=>v.draw());refreshPending()}
  c.draw=draw;
  for(const [choice,direct] of [[phone,true],[linkChoice,false]])choice.radio.addEventListener('change',()=>{if(working||recovering||!choice.radio.checked||(version===2&&c.intent))return;c.direct=direct;if(direct){if(url.value.trim())c.savedUrl=url.value;url.value='';url.dispatchEvent(new Event('input',{bubbles:true}));}else{c.selected=null;file.value='';c.fileProblem=null;c.rejectedName='';c.localSeconds=0;c.state='idle';if(!url.value.trim()&&c.savedUrl){url.value=c.savedUrl;url.dispatchEvent(new Event('input',{bubbles:true}));}}draw();refreshPending()});
  function localFileProblem(f){return !f||f.size<1?'empty':f.size>1000000000?'size':!supported.has(ext(f))?'format':null}
  function rejectLocalFile(f,problem,seconds=0){c.pickSeq++;c.rejectedName=f?.name||'';c.fileProblem=problem;c.localSeconds=seconds;c.selected=null;c.failure=null;c.attempted=false;c.state='invalid';file.value='';progress.value=0;percent.textContent='0%';repaint()}
  file.addEventListener('change',()=>{
   if(c.intent||c.attempted)return;
   const f=file.files?.[0]||null;const seq=++c.pickSeq;
   if(f){if(url.value.trim())c.savedUrl=url.value;url.value='';url.dispatchEvent(new Event('input',{bubbles:true}));}
   c.fileProblem=null;c.rejectedName='';c.selected=f;c.localSeconds=0;c.failure=null;c.state='idle';progress.value=0;percent.textContent='0%';
   if(version===2&&f&&localFileProblem(f)){rejectLocalFile(f,localFileProblem(f));return}
   repaint();
   if(version===2&&f){
    probeLocalDuration(f).then(dur=>{
     if(seq!==c.pickSeq||c.selected!==f||c.intent||c.attempted||c.active)return;
     if(!Number.isFinite(dur)||dur<=0)return;
     if(dur>120.5){rejectLocalFile(f,'tooLong',Math.round(dur));return}
     c.localSeconds=Math.round(dur);
     repaint();
    }).catch(()=>{});
   }
  });
  const updateProgress=(sent,total)=>{const p=Math.floor(sent/total*100);progress.value=p;percent.textContent=p+'%'};
  async function checkStatus(){
   const intent=c.intent;
   let j;
   try{j=await api({action:'check',id:intent.id,...(version===2?{version:2}:{})})}
   catch(error){if(c.intent!==intent)return;throw error}
   if(c.intent!==intent)return;
   if(j.id!==intent.id)throw Error('readback_mismatch');
   if(version===2&&j.state==='deleted'&&j.id===c.intent.id){c.reset();c.direct=true;c.state='deleted';return}if(j.state==='ready'&&j.id===c.intent.id){c.failure=null;c.duration=Number.isFinite(j.durationSeconds)?j.durationSeconds:c.duration;c.transferred=true;updateProgress(1,1);c.state='ready';}else if(version===2&&j.state==='trim'&&j.id===c.intent.id&&Number.isFinite(j.durationSeconds)&&j.durationSeconds>90){c.duration=j.durationSeconds;trimStart.value=String(clampTrimStart(trimStart.value));c.transferred=true;updateProgress(1,1);c.state='trim'}else {c.failure=null;c.state=version===2&&!c.transferred?'restoredWaiting':'processing'}}
  function checkFailure(e){const code=String(e?.message||'');if(version===2&&c.intent&&(c.transferred||!c.intent.uploadURL||terminalChecks.has(code))){if(code==='too_short'||code==='source_duration_limit'){c.transferred=true;updateProgress(1,1)}c.failure=terminalChecks.has(code)?code:null;c.state=code==='delete_pending'?'delete_pending':terminalChecks.has(code)?'terminal':c.transferred?'checkPending':'restoredWaiting'}else c.state='error'}
  function poll(delay=8000){clearTimeout(c.timer);if(version!==2||!['processing','checkPending','restoredWaiting'].includes(c.state)||!c.intent)return;c.timer=setTimeout(async()=>{if(working||recovering){poll();return}working=true;repaint();try{await checkStatus()}catch(e){checkFailure(e)}finally{working=false;repaint();poll()}},delay)}
  previewButton.addEventListener('click',async()=>{
   if(working||!c.intent||!['trim','ready'].includes(c.state))return;
   working=true;c.failure=null;repaint();
   try{const j=await api({action:'preview',version:2,id:c.intent.id});const u=new URL(j.previewURL);
    if(j.id!==c.intent.id||!['original','final'].includes(j.kind)||u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||!/^customer-[a-z0-9]+\.cloudflarestream\.com$/.test(u.hostname)||!/^\/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\/iframe$/.test(u.pathname))throw Error('preview_unavailable');
    frame.src=u.href;frame.hidden=false;c.previewLoaded=true;
   }catch{c.failure='preview_unavailable'}finally{working=false;repaint()}
  });
  trimButton.addEventListener('click',async()=>{const start=clampTrimStart(trimStart.value);trimStart.value=String(start);if(working||version!==2||c.state!=='trim'||!Number.isInteger(start)||start<0||start+90>c.duration)return;working=true;repaint();try{const j=await api({action:'trim',version:2,id:c.intent.id,start,end:start+90,confirmed:true});if(j.state!=='processing')throw Error('clip_failed');c.previewLoaded=false;frame.hidden=true;frame.removeAttribute('src');c.failure=null;c.state='processing'}catch(e){checkFailure(e)}finally{working=false;repaint();poll()}});
  async function remove(replace){
   if(working||recovering||version!==2||!c.intent||!window.confirm(tr()[replace?'replaceConfirm':'deleteConfirm']))return;
   clearTimeout(c.timer);working=true;c.failure=null;c.state='deleteBusy';frame.hidden=true;frame.removeAttribute('src');repaint();
   try{const j=await api({action:'delete',version:2,id:c.intent.id,confirmed:true});if(j.id!==c.intent.id||j.state!=='deleted')throw Error('delete_pending');c.reset();c.direct=true;c.state='deleted';}
   catch(e){c.state='delete_pending';c.failure=e?.message==='delete_reconciliation_required'?'delete_reconciliation_required':null}
   finally{working=false;repaint();if(replace&&c.state==='deleted')pickButton.focus()}
  }
  deleteButton.addEventListener('click',()=>remove(false));replaceButton.addEventListener('click',()=>remove(true));reload.addEventListener('click',()=>recover({focusRecovered:true}));
  c.restore=r=>{c.direct=true;c.intent={id:r.id};c.attempted=true;c.state=r.state==='delete_pending'?'delete_pending':'restoredWaiting';draw();poll(r.state==='ready'||r.state==='source_ready'?50:8000)};
  send.addEventListener('click',async()=>{
   if(working||recovering||recoverFailed||!c.direct||c.transferred||c.state==='ready'||(c.intent&&!c.intent.uploadURL))return;
   const f=c.selected;if(version===2&&localFileProblem(f)){rejectLocalFile(f,localFileProblem(f));return}if(version!==2&&(!f||f.size<1||!['video/mp4','video/quicktime'].includes(f.type)||f.size>100000000)){c.state='invalid';draw();return}
   working=true;c.active=true;c.controller=new AbortController();c.failure=null;c.state='sending';repaint();
   try{
    const session=c.controller;
    if(!c.intent){c.attempted=true;const result=await api({action:'start',round_code:form.elements.round_code.value,position,bytes:f.size,mime:f.type,...(version===2?{version:2,extension:ext(f),request_key:crypto.randomUUID()}:{})});if(session.signal.aborted)return;if(typeof result.id!=='string'||typeof result.uploadURL!=='string')throw Error('invalid_intent');c.intent={id:result.id,uploadURL:result.uploadURL};}
    await transfer({file:f,uploadURL:c.intent.uploadURL,signal:session.signal,originalV2:version===2,
     onProgress(sent,total){
      if(session.signal.aborted)return;
      updateProgress(sent,total);
      status.textContent=tr().sending;
     },
     onRetry(attempt,limit){
      if(session.signal.aborted)return;
      const lang=String(locale());
      const message=lang.startsWith('zh')?'連線中斷，正在自動續傳。請保留此頁，不必重選影片。':
       lang==='ne'?'सञ्जालमा समस्या भयो। पुनः प्रयास हुँदैछ। पृष्ठ खुला राख्नुहोस्।':
       'Reconnecting automatically. Keep this page open. Do not select the video again.';
      status.textContent=message+' ('+attempt+'/'+limit+')';
     }
    });
    if(session.signal.aborted)return;
    c.transferred=true;c.state='processing';repaint();await checkStatus();
   }catch(e){if(!c.active)return;const code=String(e?.message||'');c.failure=supportErrors.has(code)?code:null;if(!c.intent){if(safeStartErrors.has(code)){c.attempted=false;c.state='startBlocked'}else c.state='unknownStart'}else checkFailure(e)}finally{working=false;c.active=false;c.controller=null;repaint();poll()}
  });
  check.addEventListener('click',async()=>{if(working||recovering||!c.intent)return;working=true;c.active=true;repaint();try{await checkStatus()}catch(e){checkFailure(e)}finally{working=false;c.active=false;repaint();poll()}});
  c.reset=()=>{clearTimeout(c.timer);c.controller?.abort();c.active=false;c.pickSeq++;c.direct=false;c.intent=null;c.selected=null;c.fileProblem=null;c.rejectedName='';c.localSeconds=0;c.attempted=false;c.failure=null;c.duration=0;c.transferred=false;c.previewLoaded=false;frame.hidden=true;frame.removeAttribute('src');trimStart.value='0';trimRange.value='0';trimRange.max='0';c.state='idle';file.value='';progress.value=0;percent.textContent='0%';draw()};
  draw();url.required=position===1; // preserve existing hidden extra slots until enabled
 }
 function refreshPending(){
  const pending=recovering||recoverFailed||cards.some(c=>c.direct&&!c.box.hidden&&(c.position===1||!c.url.closest('fieldset')?.hidden)&&c.state!=='ready');
  const busy=cards.some(c=>c.direct&&!c.box.hidden&&(c.active||c.state==='sending'||c.state==='processing'));
  form.dataset.streamPending=String(pending);
  form.dataset.streamUploading=String(busy);
  const songPanel=cards[0]?.box?.closest('[data-entry-panel]');
  const nextBtn=songPanel?.querySelector('[data-entry-next]');
  if(nextBtn){
   if(!nextBtn.dataset.origLabel)nextBtn.dataset.origLabel=nextBtn.textContent;
   const l=locale()==='ne'?'ne':String(locale()).startsWith('zh')?'zh':'en';
   if(busy){
    nextBtn.disabled=true;
    nextBtn.textContent={zh:'⏳ 影片上傳處理中，請稍候…',en:'⏳ Uploading & checking video, please wait…',ne:'⏳ भिडियो अपलोड र जाँच हुँदैछ, कृपया पर्खनुहोस्…'}[l];
   }else{
    nextBtn.disabled=false;
    if(nextBtn.dataset.origLabel)nextBtn.textContent=nextBtn.dataset.origLabel;
   }
  }
 }
 function refresh(){
  document.body.dataset.streamMemberReady=String(enabled&&form.elements.round_code.value==='2027-01');
  for(const c of cards){
   const show=enabled&&form.elements.round_code.value==='2027-01';
   c.box.hidden=!show;
   if(!show){if(c.direct)c.reset();c.file.disabled=true;c.file.setCustomValidity('');c.label.hidden=false;c.url.disabled=false; if(c.position>1&&c.url.closest('fieldset')?.hidden)c.url.required=false;}
   else c.draw();
  }
  refreshPending();
 }
 async function recover({focusRecovered=false}={}){
  if(!enabled||version!==2||form.elements.round_code.value!=='2027-01'||recovering||working)return;
  const epoch=++recoveryEpoch,restoredPositions=[];recovering=true;recoverFailed=false;cards.forEach(c=>c.draw());refreshPending();
  try{
   const result=await api({action:'list',version:2,round_code:'2027-01'});
   if(epoch!==recoveryEpoch||form.elements.round_code.value!=='2027-01')return;
   if(!Array.isArray(result.items))throw Error('restore_failed');
   const drafts=new Map(result.items.map(item=>[item.position,item]));
   revealThrough(Math.max(1,...cards.filter(c=>typeof drafts.get(c.position)?.id==='string').map(c=>c.position)));
   for(const c of cards){
    const draft=drafts.get(c.position);
    if(!c.intent&&typeof draft?.id==='string'){c.restore(draft);restoredPositions.push(c.position)}
    else if(!draft&&c.state==='unknownStart'){
     // A fresh start still goes through the server's one-reservation-per-slot guard.
     c.attempted=false;c.failure=null;c.state='idle';
    }
   }
  }
  catch{if(epoch===recoveryEpoch)recoverFailed=true}finally{if(epoch===recoveryEpoch){recovering=false;refresh();if(focusRecovered&&!recoverFailed&&restoredPositions.length)form.dispatchEvent(new CustomEvent('ghv:video-recovered',{detail:{positions:restoredPositions}}))}}
 }
 form.addEventListener('change',event=>{if(event.target.name==='round_code'){refresh();recover()}});

 form.addEventListener('reset',()=>{cards.forEach(c=>c.reset());refresh();recover()});
 form.addEventListener('click',event=>{const b=event.target.closest('[data-demo-remove]');if(b){const p=Number(b.dataset.demoRemove);for(const c of cards.filter(v=>v.position>=p))c.reset();refresh()}});
 window.addEventListener('ghv:languagechange',refresh);
 window.addEventListener('beforeunload',event=>{if(cards.some(c=>c.active)){event.preventDefault();event.returnValue=''}});
 return {
  configure(value,accountId,requestedVersion=1){const changed=owner!==accountId||version!==requestedVersion||enabled!==(value===true);if(changed){recoveryEpoch++;recovering=false;recoverFailed=false;cards.forEach(c=>c.reset());owner=accountId;version=requestedVersion===2?2:1;if(value===true&&cards[0])cards[0].direct=true}enabled=value===true;refresh();if(changed)recover()},
  receipts(){return cards.filter(c=>c.direct&&!c.box.hidden&&(c.position===1||!c.url.closest('fieldset')?.hidden)).map(c=>{if(c.state!=='ready'||!c.intent)throw Error('stream_video_not_ready');return {position:c.position,intent_id:c.intent.id,...(version===2?{version:2}:{})}})},
  clear(){recoveryEpoch++;recovering=false;recoverFailed=false;enabled=false;owner=null;cards.forEach(c=>c.reset());refresh()}
 };
}
