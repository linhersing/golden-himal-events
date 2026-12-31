/* Minimal public front + authenticated invited staging screens. No fake payment or session. */
(()=>{'use strict';
const $=id=>document.getElementById(id),page=document.body.dataset.page;
const translations={
en:{topline:'GOLDEN HIMAL VOICE · 2027',headline:'Every voice deserves a stage.',subline:'A place for music, talent and connection. Your journey begins here.',apply:'Register / Member Login',applySub:'Enter the competition or sign in to view my entry',login:'Member login',loginSub:'View your entry and performance',news:'Latest news',newsSub:'Updates and official results',preview:'Preview stage · Official paid registration is not open',back:'Staff login',myHome:'My singer home',myHomeSub:'Review my entry and progress',startEntry:'Start my entry',startEntrySub:'Complete the application',memberArea:'My member area',memberAreaSub:'Continue where I left off'},
ne:{topline:'GOLDEN HIMAL VOICE · 2027',headline:'हरेक आवाजको आफ्नै मञ्च हुन्छ।',subline:'संगीत, प्रतिभा र सम्बन्धको लागि नयाँ मञ्च। यहाँबाट सुरु गर्नुहोस्।',apply:'दर्ता / सदस्य लगइन',applySub:'नयाँ दर्ता गर्नुहोस् वा मेरो आवेदन र स्थिति हेर्नुहोस्',login:'सदस्य लगइन',loginSub:'आफ्नो आवेदन हेर्नुहोस्',news:'नयाँ सूचना',newsSub:'समाचार र नतिजा',preview:'पूर्वावलोकन · वास्तविक शुल्कसहित दर्ता खुलेको छैन',back:'कर्मचारी लगइन',myHome:'मेरो प्रतियोगी पृष्ठ',myHomeSub:'मेरो विवरण र स्थिति हेर्नुहोस्',startEntry:'आवेदन सुरु गर्नुहोस्',startEntrySub:'प्रतियोगी विवरण भर्नुहोस्',memberArea:'मेरो सदस्य पृष्ठ',memberAreaSub:'मेरो आवेदन हेर्नुहोस्'},
zh:{topline:'GOLDEN HIMAL VOICE · 2027',headline:'你的聲音，值得被聽見。',subline:'一個為歌聲而生的舞台。從這裡，開啟你的旅程。',apply:'我要報名 / 會員登入',applySub:'新選手報名，或登入查看我的參賽進度與作品',login:'會員登入',loginSub:'查看我的報名與作品',news:'最新公告',newsSub:'賽事消息與公布資訊',preview:'網站預覽階段｜正式收費報名尚未開放',back:'工作人員入口',myHome:'我的參賽首頁',myHomeSub:'查看報名資料與進度',startEntry:'開始報名',startEntrySub:'填寫我的參賽資料',memberArea:'我的會員專區',memberAreaSub:'繼續查看自己的資料'}};
Object.assign(translations.en,{organizerLabel:'Organized by',organizerValue:'Golden Himal Palace',partnersLabel:'Co-organizers',partnersValue:'Synergy FM, Kalika FM; other partners to be announced',missionTitle:'Our purpose',missionDescription:'Support music development in Nepal and raise singing standards through musical exchange and performances, promoting health, joy, peace and happiness.',testNotice:'TEST PREVIEW ONLY. Official registration and real payments are not open.'});
Object.assign(translations.ne,{organizerLabel:'आयोजक',organizerValue:'Golden Himal Palace',partnersLabel:'सहआयोजक',partnersValue:'Synergy FM, Kalika FM; अन्य साझेदार पछि घोषणा गरिनेछन्',missionTitle:'उद्देश्य',missionDescription:'संगीत आदानप्रदान र मञ्चीय प्रस्तुतिमार्फत नेपालको संगीत विकास र गायन स्तर उकास्दै स्वास्थ्य, आनन्द, शान्ति र खुशी प्रवर्द्धन गर्नु।',testNotice:'यो परीक्षण वेबसाइट मात्र हो। आधिकारिक दर्ता र वास्तविक भुक्तानी खुला छैन।'});
Object.assign(translations.zh,{organizerLabel:'主辦單位',organizerValue:'Golden Himal Palace',partnersLabel:'協辦單位',partnersValue:'Synergy FM、Kalika FM；其他合作單位陸續公告',missionTitle:'活動宗旨',missionDescription:'帶動尼泊爾音樂發展，提升歌唱水平，透過歌唱交流與舞台演出，促進人民健康、歡樂、平安與幸福。',testNotice:'本網站僅供系統測試，尚未開放正式報名或真實付款。'});

Object.assign(translations.en,{rewardsEyebrow:"2027 · Awards",rewardsTitle:"A stage for every voice.",rewardsTop:"Each category: 1 first prize NPR 45,000; 3 second prizes of NPR 22,000 each; 5 third prizes of NPR 11,000 each.",rewardsStatus:"2027 contest rules preview only. Official registration, payments and voucher redemption are not yet open.",rewardsLink:"Explore awards and judging ↗"});
Object.assign(translations.ne,{rewardsEyebrow:"२०२७ · पुरस्कार",rewardsTitle:"हरेक स्वरलाई आफ्नै मञ्च।",rewardsTop:"प्रत्येक समूहमा पहिलो पुरस्कार १ जनालाई NPR 45,000, दोस्रो ३ जनालाई जनही NPR 22,000 र तेस्रो ५ जनालाई जनही NPR 11,000।",rewardsStatus:"२०२७ को नियमसम्बन्धी प्रारम्भिक जानकारी मात्र। आधिकारिक दर्ता, शुल्क भुक्तानी वा कुपन वितरण खुलेको छैन।",rewardsLink:"पुरस्कार र मूल्याङ्कन नियम हेर्नुहोस् ↗"});
Object.assign(translations.zh,{rewardsEyebrow:"2027 · 比賽獎項",rewardsTitle:"讓努力被看見，讓歌聲有舞台。",rewardsTop:"大學組、社會組各設第一名 1 位 NPR 45,000、第二名 3 位各 NPR 22,000、第三名 5 位各 NPR 11,000。",rewardsStatus:"以上為 2027 年度比賽辦法資訊；正式報名、付款及領券尚未開放。",rewardsLink:"查看獎項與評選規則 ↗"});

/* Public Golden Himal Palace contact translations: approved number only. */
Object.assign(translations.zh,{"contactHeading":"有問題需要聯絡我們？","contactIntro":"歌唱比賽相關問題請洽 Voice of Golden Himal 客服或 WhatsApp；場地與宮殿服務請洽 Golden Himal Palace 客服。","contactCall":"宮殿客服","contactWhatsapp":"WhatsApp 傳訊息","contactNote":"尼泊爾電話；通話費用依電信業者規定。","contactShortcut":"對比賽有疑問？聯絡我們 →"});
Object.assign(translations.en,{"contactHeading":"Questions about the contest?","contactIntro":"For singing competition support, call or message Voice of Golden Himal on WhatsApp; for venue inquiries, call Golden Himal Palace.","contactCall":"Palace support","contactWhatsapp":"Message on WhatsApp","contactNote":"Nepal mobile number; carrier charges may apply.","contactShortcut":"Questions? Contact us →"});
Object.assign(translations.ne,{"contactHeading":"प्रतियोगिताबारे प्रश्न छ?","contactIntro":"गायन प्रतियोगितासम्बन्धी सहायताका लागि Voice of Golden Himal मा फोन वा WhatsApp गर्नुहोस्; स्थान/प्यालेसका लागि Golden Himal Palace मा सम्पर्क गर्नुहोस्।","contactCall":"प्यालेस सहायता","contactWhatsapp":"WhatsApp मा सन्देश पठाउनुहोस्","contactNote":"यो नेपालको मोबाइल नम्बर हो; सेवा प्रदायकको शुल्क लाग्न सक्छ।","contactShortcut":"प्रश्न छ? सम्पर्क गर्नुहोस् →"});



/* 2026-11-17 prize labels for four responsive award cards. */
Object.assign(translations.en,{rewardFirst:'First prize · 1 winner',rewardSecond:'Second prize · 3 winners, each',rewardThird:'Third prize · 5 winners, each',rewardFinalist:'Finalists · 10 singers, each'});
Object.assign(translations.ne,{rewardFirst:'प्रथम पुरस्कार · १ जना',rewardSecond:'दोस्रो पुरस्कार · ३ जना, प्रत्येक',rewardThird:'तेस्रो पुरस्कार · ५ जना, प्रत्येक',rewardFinalist:'फाइनलमा छानिएका १० जना, प्रत्येक'});
Object.assign(translations.zh,{rewardFirst:'第一名 · 1位',rewardSecond:'第二名 · 3位，各得',rewardThird:'第三名 · 5位，各得',rewardFinalist:'決賽入圍 · 10位，各得'});

/* Audience copy: separate rules from updates; talent discovery is an aim, not a training/employment guarantee. */
Object.assign(translations.zh,{"headline":"下一位歌唱新星，會是你嗎？","talentLead":"不只是一場比賽，更希望發掘有潛力的歌手與社群創作者，讓好聲音被更多人聽見。","news":"比賽規則","newsSub":"報名前必讀｜資格、影片與獎項","announcementsShortcut":"最新公告・入選與賽事通知 →"});
Object.assign(translations.en,{"headline":"Could you be the next singing star?","talentLead":"More than a contest, Golden Himal Voice aims to discover promising singers and digital creators, giving talented voices a chance to be heard.","news":"Contest rules","newsSub":"Read before entering · Eligibility, video & prizes","announcementsShortcut":"Latest updates · Selections & event notices →"});
Object.assign(translations.ne,{"headline":"अर्को उदीयमान गायक तपाईं नै हो?","talentLead":"यो केवल प्रतियोगिता होइन। नयाँ गायक र डिजिटल सिर्जनशील प्रतिभा पहिचान गरी उनीहरूको आवाज धेरैसम्म पुर्‍याउने हाम्रो उद्देश्य हो।","news":"प्रतियोगिता नियम","newsSub":"भाग लिनुअघि पढ्नुहोस् · योग्यता र पुरस्कार","announcementsShortcut":"नयाँ सूचना · छनोट र कार्यक्रम →"});

/* 2026-11-16 frontline Word rules: latest authoritative contest copy; TEST functions remain gated. */
Object.assign(translations.zh,{"entryFeeLabel":"2027年1月線上海選","entryFeeAmount":"免費","entryFeeNote":"每人最多5支60–90秒Demo；2月12日第一次初選免費，3月5日第二次初選每人 NPR 300，3月12日晉級PK每人 NPR 500。","entryFeeStatus":"目前僅供測試；正式報名、多支影片送出與收款尚未開放。","rewardsTop":"單一組別：第一名1位 NPR 50,000、第二名3位各 NPR 30,000、第三名5位各 NPR 15,000；總決賽10名選手另各得入圍獎金 NPR 20,000。",});
Object.assign(translations.en,{"entryFeeLabel":"January 2027 online audition","entryFeeAmount":"FREE","entryFeeNote":"Up to five 60–90-second Demos per person. First selection on Feb 12 is free; second selection on Mar 5 is NPR 300 per person; Mar 12 PK round is NPR 500 per person.","entryFeeStatus":"TEST preview only. Official registration, multi-video submission and real payments are not open.","rewardsTop":"One division: first prize NPR 50,000 (1 winner); second prize NPR 30,000 each (3); third prize NPR 15,000 each (5). Ten finalists also receive NPR 20,000 each.",});
Object.assign(translations.ne,{"entryFeeLabel":"जनवरी २०२७ अनलाइन प्रारम्भिक छनोट","entryFeeAmount":"निःशुल्क","entryFeeNote":"प्रति व्यक्ति ६०–९० सेकेन्डका बढीमा ५ डेमो। फेब्रुअरी १२ को पहिलो छनोट निःशुल्क; मार्च ५ को दोस्रो छनोट प्रति व्यक्ति NPR 300; मार्च १२ को PK चरण प्रति व्यक्ति NPR 500।","entryFeeStatus":"परीक्षण वेबसाइट मात्र। आधिकारिक दर्ता, धेरै भिडियो पठाउने सुविधा र वास्तविक भुक्तानी खुलेका छैनन्।","rewardsTop":"एउटै समूह: पहिलो पुरस्कार १ जनालाई NPR 50,000; दोस्रो ३ जनालाई जनही NPR 30,000; तेस्रो ५ जनालाई जनही NPR 15,000। १० फाइनलिस्टलाई थप जनही NPR 20,000।",});

/* 2026-11-17 award clarification: top 9 are within the SAME 10 finalists. */
Object.assign(translations.zh,{"rewardsTop":"4月14日總決賽共有10位選手，10位皆獲入圍獎金 NPR 20,000（合計 NPR 200,000）；同一批10人再依成績統一排名，前9名另獲名次獎金：第一名1位 NPR 50,000、第二名3位各 NPR 30,000、第三名5位各 NPR 15,000（合計 NPR 215,000）。全場現金獎金總計 NPR 415,000。","rewardFinalist":"決賽10位選手 · 人人獲入圍獎"});
Object.assign(translations.en,{"rewardsTop":"All 10 contestants in the April 14 final receive a finalist cash award of NPR 20,000 each (NPR 200,000 total). The same 10 finalists are then ranked together: the top 9 also receive ranking prizes—1 first-place award of NPR 50,000, 3 second-place awards of NPR 30,000 each, and 5 third-place awards of NPR 15,000 each (NPR 215,000 total). Total cash awards: NPR 415,000.","rewardFinalist":"All 10 finalists · each receives"});
Object.assign(translations.ne,{"rewardsTop":"अप्रिल १४ को फाइनलमा पुग्ने १० जनाले जनही NPR 20,000 फाइनलिस्ट नगद पुरस्कार पाउँछन् (जम्मा NPR 200,000)। तिनै १० जनालाई फाइनलको नतिजाअनुसार एउटै समूहमा क्रमबद्ध गरिन्छ; शीर्ष ९ जनाले थप स्थान पुरस्कार पाउँछन्: पहिलो स्थान १ जनालाई NPR 50,000, दोस्रो स्थान ३ जनालाई जनही NPR 30,000 र तेस्रो स्थान ५ जनालाई जनही NPR 15,000 (स्थान पुरस्कार जम्मा NPR 215,000)। कुल नगद पुरस्कार NPR 415,000।","rewardFinalist":"फाइनलका सबै १० जना · प्रत्येकलाई"});

/* 2026-11-17 public five-stage schedule. Display-only; undecided scoring and billing stay private. */
Object.assign(translations.zh,{"journeyStatus":"目前為網站預覽測試階段，正式報名尚未開放。","journeyEyebrow":"2027 · 5 個賽事階段","journeyHeading":"從報名到決賽，5 步看懂","journeyLead":"1月上傳演唱影片、2月及3月參加分區選拔、4月由10位決賽選手登台。","journeyRegionTitle":"分區說明","journeyRegionA":"A 區｜Lumbini（藍毗尼）","journeyRegionB":"B 區｜Bagmati（巴格馬蒂）","journeyRegionNote":"只有一個競賽組別。A、B 是現場參賽地區，不是兩種選手組別；其他地區符合資格者也可選擇一區。","journeyDate1":"1月1日－31日","journeyChannel1":"線上進行","journeyTitle1":"線上海選","journeyDesc1":"提交演唱影片，每人最多5支，每支60–90秒；由專業評審評選。","journeyDate2":"2月12日","journeyChannel2":"A、B 兩區分別進行","journeyTitle2":"第一次初選","journeyDesc2":"海選入選者回原賽區，個人演唱自選曲，每人 90 秒。各區晉級名額於賽前公告。","journeyDate3":"3月5日","journeyChannel3":"A、B 兩區分別進行","journeyTitle3":"第二次初選","journeyDesc3":"第一次初選獲選者留在原賽區，可個人或組隊演唱。依參賽單位整體總分排名，獲選隊伍全員一同晉級。各區合計晉級 10 人，演唱時間與場地待公告。","journeyDate4":"3月12日","journeyChannel4":"A、B 兩區分別進行","journeyTitle4":"晉級賽","journeyDesc4":"各區 10 人以個人身分參賽，分為五對。每對勝者晉級，兩區共 10 人進入總決賽。配對、場地與演唱時間待公告。","journeyDate5":"4月14日","journeyChannel5":"Golden Himal Palace","journeyTitle5":"季度總決賽","journeyDesc5":"兩區10強同台競賽，最終成績由官網有效投票51%與專業評審49%組成；社群按讚不計入正式票數。","journeyTraining":"3月中旬起規劃自願參加的賽前音樂培訓，不是另一場淘汰賽；不參加也保留總決賽資格。","journeyNotice":"以上為2027年預定賽程；確切時間、地點與名額依主辦單位公告。所有日期及時間以尼泊爾當地時間為準。","journeyDetails":"查看詳細參賽規則 →","journeyShirt":"第一次初選晉級者贈送活動 T-shirt。領取時間與方式待主辦公告。","journeyShirtImage":"活動 T-shirt 正反面設計示意","journeyPosterTitle":"查看活動海報","journeyPosterNote":"宣傳設計預覽。正式報名時間以官網公告為準。"});
Object.assign(translations.en,{"journeyStatus":"TEST preview only. Official registration is not yet open.","journeyEyebrow":"2027 · 5 competition stages","journeyHeading":"Your journey to the final, in 5 steps","journeyLead":"Submit a video in January, compete in your selected area in February and March, and watch 10 finalists perform in April.","journeyRegionTitle":"Competition areas","journeyRegionA":"Area A · Lumbini","journeyRegionB":"Area B · Bagmati","journeyRegionNote":"There is only one competition division. A and B are in-person competition areas, not separate singer categories. Eligible entrants from other provinces may choose either area.","journeyDate1":"Jan 1–31","journeyChannel1":"Online","journeyTitle1":"Online audition","journeyDesc1":"Submit up to 5 singing videos per person, 60–90 seconds each. Professional judges review them.","journeyDate2":"Feb 12","journeyChannel2":"Held separately in Areas A & B","journeyTitle2":"First selection","journeyDesc2":"Audition qualifiers return to their chosen area and perform a solo song of their choice, up to 90 seconds. The organizer will announce how many contestants advance from each area.","journeyDate3":"Mar 5","journeyChannel3":"Held separately in Areas A & B","journeyTitle3":"Second selection","journeyDesc3":"Qualifiers compete in their original area as soloists or teams. Entries are ranked by overall performance, and all members of a qualifying team advance together. Ten people advance from each area. Venue and performance time limits will be announced.","journeyDate4":"Mar 12","journeyChannel4":"Held separately in Areas A & B","journeyTitle4":"Advancement round","journeyDesc4":"Ten solo contestants in each area compete in five pairs. The winner of each pair advances, for ten finalists across both areas. Pairings, venues and performance time limits will be announced.","journeyDate5":"Apr 14","journeyChannel5":"Golden Himal Palace","journeyTitle5":"Quarterly grand final","journeyDesc5":"Ten finalists compete in person. Valid votes on the official website count for 51% and professional judges for 49%; social-media likes are not official votes.","journeyTraining":"Optional music training is planned from mid-March. It is not another elimination round; finalists keep their place even if they do not attend.","journeyNotice":"These are planned 2027 dates. Exact times, venues and quotas will be confirmed by the organizer. All times are in Nepal local time.","journeyDetails":"Read the full competition rules →","journeyShirt":"Contestants who advance from the first selection receive an event T-shirt. The organizer will announce when and how to collect it.","journeyShirtImage":"Event T-shirt concept, front and back","journeyPosterTitle":"View event poster","journeyPosterNote":"Promotional design preview. See the official website announcement for registration dates."});
Object.assign(translations.ne,{"journeyStatus":"यो परीक्षण वेबसाइट हो। आधिकारिक दर्ता अझै खुलेको छैन।","journeyEyebrow":"२०२७ · प्रतियोगिताका ५ चरण","journeyHeading":"दर्तादेखि फाइनलसम्म: ५ सजिला चरण","journeyLead":"जनवरीमा गायन भिडियो पठाउनुहोस्, फेब्रुअरी–मार्चमा क्षेत्रीय छनोट, अप्रिलमा १० जनाको फाइनल।","journeyRegionTitle":"प्रतियोगिता क्षेत्र","journeyRegionA":"क्षेत्र A · लुम्बिनी (Lumbini)","journeyRegionB":"क्षेत्र B · बागमती (Bagmati)","journeyRegionNote":"प्रतियोगिता समूह एउटै हो। A र B फरक गायन समूह होइनन्, प्रत्यक्ष प्रतिस्पर्धा हुने क्षेत्र मात्र हुन्। अन्य प्रदेशका योग्य व्यक्तिले पनि एउटा क्षेत्र रोज्न सक्छन्।","journeyDate1":"जनवरी १–३१","journeyChannel1":"अनलाइन","journeyTitle1":"अनलाइन अडिसन","journeyDesc1":"प्रति व्यक्ति बढीमा ५ गायन भिडियो, प्रत्येक ६०–९० सेकेन्ड। पेशेवर निर्णायकले मूल्याङ्कन गर्छन्।","journeyDate2":"फेब्रुअरी १२","journeyChannel2":"A र B क्षेत्रमा छुट्टाछुट्टै","journeyTitle2":"पहिलो छनोट","journeyDesc2":"अडिसनबाट छानिएका प्रतियोगीले आफूले रोजेको क्षेत्रमा आफूले छानेको गीत एकल रूपमा प्रस्तुत गर्छन्। प्रत्येकलाई बढीमा ९० सेकेन्ड दिइन्छ। हरेक क्षेत्रबाट कति जना अघि बढ्छन् भन्ने कुरा आयोजकले घोषणा गर्नेछ।","journeyDate3":"मार्च ५","journeyChannel3":"A र B क्षेत्रमा छुट्टाछुट्टै","journeyTitle3":"दोस्रो छनोट","journeyDesc3":"पहिलो छनोटबाट छानिएकाहरूले आफ्नै क्षेत्रमा एकल वा समूहमा गाउन सक्छन्। समग्र अङ्कका आधारमा क्रम निर्धारण हुन्छ। छानिएको समूहका सबै सदस्य सँगै अघि बढ्छन्। प्रत्येक क्षेत्रबाट १० जना अघि बढ्छन्। प्रस्तुति अवधि र स्थान पछि घोषणा गरिनेछ।","journeyDate4":"मार्च १२","journeyChannel4":"A र B क्षेत्रमा छुट्टाछुट्टै","journeyTitle4":"अर्को चरणको छनोट","journeyDesc4":"प्रत्येक क्षेत्रका १० जना एकल प्रतियोगीलाई पाँच जोडीमा बाँडिन्छ। हरेक जोडीको विजेता अघि बढ्छ। दुवै क्षेत्रबाट जम्मा १० जना फाइनलमा पुग्छन्। जोडी, स्थान र प्रस्तुति अवधि पछि घोषणा गरिनेछ।","journeyDate5":"अप्रिल १४","journeyChannel5":"Golden Himal Palace","journeyTitle5":"त्रैमासिक ग्रान्ड फाइनल","journeyDesc5":"१० फाइनलिस्टले प्रत्यक्ष प्रस्तुति दिन्छन्। आधिकारिक वेबसाइटको मान्य मत ५१% र पेशेवर निर्णायकको अंक ४९% हुन्छ। सामाजिक सञ्जालका लाइक आधिकारिक मत होइनन्।","journeyTraining":"मार्चको मध्यदेखि स्वेच्छिक संगीत प्रशिक्षण योजना छ। यो अर्को छनोट होइन; सहभागी नभए पनि फाइनलको योग्यता कायम रहन्छ।","journeyNotice":"यी २०२७ का प्रस्तावित मिति हुन्। अन्तिम समय, स्थान र संख्या आयोजकले घोषणा गर्नेछ। सबै समय नेपालको स्थानीय समयअनुसार हुनेछ।","journeyDetails":"सम्पूर्ण प्रतियोगिता नियम हेर्नुहोस् →","journeyShirt":"पहिलो छनोटबाट अर्को चरणमा पुग्ने प्रतियोगीले कार्यक्रमको टी-सर्ट पाउँछन्। कहिले र कसरी लिन सकिन्छ भन्ने कुरा आयोजकले घोषणा गर्नेछ।","journeyShirtImage":"कार्यक्रमको टी-सर्टको अगाडि र पछाडिको नमुना","journeyPosterTitle":"कार्यक्रमको पोस्टर हेर्नुहोस्","journeyPosterNote":"यो प्रचार सामग्रीको नमुना हो। आधिकारिक दर्ताको मिति वेबसाइटमा घोषणा गरिनेछ।"});


/* 2026-11-18 Muse/Alan public policy: no entry-fee or payment copy in UI.
 * Internal stage amounts are retained in backend payment-readiness only.
 */
Object.assign(translations.zh,{
 preview:'網站預覽測試｜正式報名尚未開放',
 testNotice:'本網站僅供系統測試，尚未開放正式報名。',
 rewardsStatus:'以上為2027年預定賽事資訊；正式報名與餐券核發尚未開放。',
 entryFeeLabel:'海選影片與報名',entryFeeAmount:'準備參賽',
 entryFeeNote:'每人最多5支60–90秒的Demo影片，請確認影片及資格要求。',
 entryFeeStatus:'目前為測試階段，正式報名尚未開放。'
});
Object.assign(translations.en,{
 preview:'Website preview · Official registration is not yet open',
 testNotice:'TEST PREVIEW ONLY. Official registration is not yet open.',
 rewardsStatus:'2027 competition information; official entry and voucher issuance are not yet open.',
 entryFeeLabel:'Audition preparation',entryFeeAmount:'Apply online',
 entryFeeNote:'Up to five 60–90 second Demo videos per entrant. Review the video and eligibility requirements.',
 entryFeeStatus:'TEST preview only. Official registration is not open.'
});
Object.assign(translations.ne,{
 preview:'पूर्वावलोकन वेबसाइट · आधिकारिक दर्ता अझै खुलेको छैन',
 testNotice:'यो परीक्षण वेबसाइट मात्र हो। आधिकारिक दर्ता अझै खुलेको छैन।',
 rewardsStatus:'२०२७ को प्रतियोगितासम्बन्धी जानकारी। आधिकारिक दर्ता र कुपन वितरण खुला छैन।',
 entryFeeLabel:'अडिसनका लागि तयारी',entryFeeAmount:'अनलाइन आवेदन',
 entryFeeNote:'प्रति व्यक्ति बढीमा पाँच ६०–९० सेकेन्डका डेमो। भिडियो र योग्यता नियम जाँच्नुहोस्।',
 entryFeeStatus:'परीक्षण वेबसाइट मात्र। आधिकारिक दर्ता खुलेको छैन।'
});
Object.assign(translations.zh,{
 journeyRegionA:'A 區｜布德沃爾（Butwal）',
 journeyRegionB:'B 區｜婆羅多布爾（Bharatpur）',
 journeyRegionNote:'無報名費、年滿 18 歲、不限學歷職業、單一組別。A、B 是實體參賽地區；重點招募藍毗尼、巴格馬蒂（奇旺）與甘達基省，亦歡迎尼泊爾全國報名。',
 journeyChannel1:'線上海選（免費）',
 journeyTitle1:'線上海選（各區取 50 人，共 100 人）',
 journeyDesc1:'免費報名！每人最多提交 5 支 60–90 秒本人演唱影片，取最高分一支評選；兩區各選 50 人（共 100 人）進入區域初賽，2 月上旬公告結果。',
 journeyTitle2:'區域初賽（100 → 40 人）',
 journeyDesc2:'各區 50 人個人演唱自選曲 90 秒，依專業評審平均分各取 20 人（共 40 人）晉級。',
 journeyShirt:'A、B 區共 100 名區域初賽參賽者，每人均贈送 Golden Himal Palace T-shirt 一件。',
 journeyTitle3:'區域複賽（40 → 20 人）',
 journeyDesc3:'個人主唱演唱自選曲，可搭配樂手或舞者協演；僅依隊長（主唱）個人成績採評審加總分排名，各區取 10 人（共 20 人），協演人員不隨同晉級。',
 journeyTitle4:'區域決賽 PK（20 → 10 人）',
 journeyDesc4:'各區 10 人分 5 對 PK，每對平均分較高者勝出；各區 5 位勝者依成績頒發區域前五名獎金（每區 NPR 49,000），兩區共 10 人晉級總決賽。',
 journeyChannel5:'NP Rajahar Golden Himal Palace',
 journeyTitle5:'季度總決賽（10 強聯合競賽）',
 journeyDesc5:'兩區 10 強同台自指定曲目清單選唱一首（上限 4 分鐘），由官網有效投票 51%＋專業評審平均 49% 統一排名；社群按讚不計票。',
 journeyTraining:'3 月中旬至 4 月中旬安排自願參加之賽前音樂培訓（供 10 名入圍者自願報名），不影響總決賽資格，亦不納入成績。',
 rewardsEyebrow:'2027 · 總現金獎金 NPR 333,000',
 rewardsTitle:'獎金與參賽獎勵',
 prizePoolLabel:'總現金獎金',prizeMaxLabel:'雙料冠軍最高累計',prizeEntryEligibility:'免費報名 · 年滿18歲 · 不限學歷職業 · 單一組別',
 rewardsTop:'兩次頒獎可累計，總現金獎金合計 NPR 333,000（雙料冠軍最高累計 NPR 100,000）！區域決賽兩區合計 NPR 98,000（每區第 1–5 名依序 NPR 20,000 / 10,000 / 8,000 / 6,000 / 5,000）；季度總決賽 10 人合計 NPR 235,000（第 1 名 NPR 80,000、第 2–4 名各 NPR 30,000、第 5 名 NPR 15,000、第 6–10 名各 NPR 10,000），餐飲折抵券每張 NPR 10,000，領取資格及期限另行公告；A、B 區共 100 名區域初賽參賽者每人贈 T-shirt 一件。',
 rewardFirst:'總決賽第一名 · 1位',
 rewardSecond:'總決賽第二名 · 3位，各得',
 rewardThird:'總決賽第三名 · 1位（第5名）',
 rewardFinalist:'總決賽第6–10名 · 5位，各得',
 rewardRegionalFirst:'區域決賽第一名 · 每區1位',
 rewardsStatus:'以上為2027年預定賽事獎項；免報名費，正式報名與餐券核發尚未開放。',
 contactIntro:'歌唱比賽相關問題請洽 Voice of Golden Himal 客服或 WhatsApp；場地與宮殿服務請洽 Golden Himal Palace 客服。',
 contactContestDesk:'賽事客服',
 entryFeeLabel:'免費報名與海選',
 entryFeeAmount:'免費參賽',
 entryFeeNote:'全程免報名費！每人最多 5 支 60–90 秒 Demo 影片，年滿 18 歲不限學歷。'
});
Object.assign(translations.en,{
 journeyRegionA:'Area A · Butwal',
 journeyRegionB:'Area B · Bharatpur',
 journeyRegionNote:'Free entry, age 18+, no education or occupation limit, single division. Areas A & B are live competition locations; priority in Lumbini, Bagmati (Chitwan), and Gandaki, open nationwide in Nepal.',
 journeyChannel1:'Online Audition (Free)',
 journeyTitle1:'Online Audition (50/area, 100 total)',
 journeyDesc1:'Free entry! Submit up to 5 singing Demos (60–90s each); your highest-scoring Demo counts. 50 per area (100 total) advance to Regional Round 1; results in early Feb.',
 journeyTitle2:'Regional Round 1 (100 → 40)',
 journeyDesc2:'50 singers per area perform a 90s solo; 20 per area (40 total) advance by judges’ average score.',
 journeyShirt:'All 100 Regional Round 1 contestants across Areas A & B receive a Golden Himal Palace T-shirt.',
 journeyTitle3:'Regional Semi-Final (40 → 20)',
 journeyDesc3:'Solo lead vocalists may bring accompanists or dancers; ranked individually by judges’ sum score (lead vocalist only). 10 per area (20 total) advance.',
 journeyTitle4:'Regional Final PK (20 → 10)',
 journeyDesc4:'10 singers per area compete in 5 PK pairs; 5 winners per area share Regional Top 5 cash prizes (NPR 49,000/area), sending 10 finalists total to the Grand Final.',
 journeyChannel5:'NP Rajahar Golden Himal Palace',
 journeyTitle5:'Quarterly Grand Final (Top 10)',
 journeyDesc5:'10 finalists perform 1 song from the official list (max 4 min), ranked by 51% official website votes + 49% judges’ average; social likes do not count.',
 journeyTraining:'Voluntary pre-final music training runs mid-March to mid-April for the 10 finalists (does not affect eligibility or score).',
 rewardsEyebrow:'2027 · Total cash prizes NPR 333,000',
 rewardsTitle:'Cash prizes & participant rewards',
 prizePoolLabel:'Total cash prizes',prizeMaxLabel:'Maximum for a double champion',prizeEntryEligibility:'Free entry · Age 18+ · No education or occupation restriction · One division',
 rewardsTop:'Two cumulative cash award stages totaling NPR 333,000 (double winner up to NPR 100,000)! Regional Finals NPR 98,000 across both areas (1st–5th per area: NPR 20,000 / 10,000 / 8,000 / 6,000 / 5,000); Grand Final NPR 235,000 across 10 finalists (1st NPR 80,000, 2nd–4th NPR 30,000 each, 5th NPR 15,000, 6th–10th NPR 10,000 each), Dining vouchers worth NPR 10,000 each are subject to the organizer’s eligibility and validity announcement; each of the 100 Regional Round 1 contestants receives a T-shirt.',
 rewardFirst:'Grand Final 1st · 1 winner',
 rewardSecond:'Grand Final 2nd · 3 winners, each',
 rewardThird:'Grand Final 3rd (Rank 5) · 1 winner',
 rewardFinalist:'Grand Final ranks 6–10 · 5 winners, each',
 rewardRegionalFirst:'Regional Final 1st · 1 winner per area',
 rewardsStatus:'2027 competition awards; free entry. Official registration and voucher issuance are not yet open.',
 contactIntro:'For singing competition support, call or message Voice of Golden Himal on WhatsApp; for venue inquiries, call Golden Himal Palace.',
 contactContestDesk:'Contest support',
 entryFeeLabel:'Free entry & audition',
 entryFeeAmount:'Free to enter',
 entryFeeNote:'No registration fee! Submit up to 5 Demos (60–90s each). Open to singers aged 18+ with no education limit.'
});
Object.assign(translations.ne,{
 journeyRegionA:'क्षेत्र A · बुटवल (Butwal)',
 journeyRegionB:'क्षेत्र B · भरतपुर (Bharatpur)',
 journeyRegionNote:'निःशुल्क दर्ता, १८ वर्ष पूरा, शैक्षिक वा पेशागत सीमा छैन, एउटै वर्ग। क्षेत्र A र B प्रत्यक्ष प्रतिस्पर्धाका स्थान हुन्; लुम्बिनी, बागमती (चितवन) र गण्डकी प्राथमिकतामा छन् र नेपालभरबाट खुला छ।',
 journeyChannel1:'अनलाइन अडिसन (निःशुल्क)',
 journeyTitle1:'अनलाइन अडिसन (प्रति क्षेत्र ५०, कुल १००)',
 journeyDesc1:'निःशुल्क दर्ता! ६०–९० सेकेन्डका बढीमा ५ डेमो भिडियो पठाउनुहोस्; उच्चतम अङ्कको डेमो गनिन्छ। प्रति क्षेत्र ५० (कुल १००) प्राथमिक चरणमा पुग्छन्।',
 journeyTitle2:'क्षेत्रीय प्राथमिक चरण (100 → 40)',
 journeyDesc2:'प्रति क्षेत्र ५० जनाको ९० सेकेन्ड एकल गायन; निर्णायकको औसत अङ्कमा प्रति क्षेत्र २० (कुल ४०) छनोट।',
 journeyShirt:'क्षेत्र A र B का १०० प्राथमिक चरण सहभागी सबैलाई Golden Himal Palace T-shirt प्रदान गरिन्छ।',
 journeyTitle3:'क्षेत्रीय सेमिफाइनल (40 → 20)',
 journeyDesc3:'मुख्य गायकले वाद्यवादक वा नर्तक राख्न सक्छन्; मुख्य गायकको मात्र निर्णायक कुल योग अङ्कमा प्रति क्षेत्र १० (कुल २०) छनोट।',
 journeyTitle4:'क्षेत्रीय फाइनल PK (20 → 10)',
 journeyDesc4:'प्रति क्षेत्र १० जना ५ जोडी PK; ५ विजेतालाई क्षेत्रीय शीर्ष ५ नगद पुरस्कार (प्रति क्षेत्र NPR 49,000) र कुल १० फाइनलिस्ट ग्रान्ड फाइनलमा।',
 journeyChannel5:'NP Rajahar Golden Himal Palace',
 journeyTitle5:'त्रैमासिक ग्रान्ड फाइनल (शीर्ष १०)',
 journeyDesc5:'१० फाइनलिस्टले सूचीबाट १ गीत (अधिकतम ४ मिनेट) प्रस्तुत गर्नेछन्; आधिकारिक वेबसाइट मत ५१% + निर्णायक औसत ४९% बाट नतिजा।',
 journeyTraining:'१० फाइनलिस्टका लागि मार्च मध्यदेखि अप्रिल मध्यसम्म ऐच्छिक संगीत तालिम उपलब्ध छ (योग्यता वा अङ्कमा असर गर्दैन)।',
 rewardsEyebrow:'२०२७ · कुल नगद पुरस्कार NPR 333,000',
 rewardsTitle:'नगद पुरस्कार तथा सहभागीका उपहार',
 prizePoolLabel:'कुल नगद पुरस्कार',prizeMaxLabel:'दुवै चरणका विजेतालाई अधिकतम',prizeEntryEligibility:'निःशुल्क दर्ता · १८ वर्ष पूरा · शैक्षिक वा पेशागत सीमा छैन · एउटै वर्ग',
 rewardsTop:'दुई चरणका नगद पुरस्कार जोडिन्छन्: कुल NPR 333,000 (दोहोरो विजेतालाई अधिकतम NPR 100,000)! क्षेत्रीय फाइनल दुवै क्षेत्र कुल NPR 98,000 (प्रति क्षेत्र १–५: NPR 20,000 / 10,000 / 8,000 / 6,000 / 5,000); ग्रान्ड फाइनल १० जना कुल NPR 235,000 (प्रथम NPR 80,000, द्वितीय ३ जना प्रत्येक NPR 30,000, तृतीय NPR 15,000, स्थान ६–१० प्रत्येक NPR 10,000), NPR 10,000 मूल्यको भोजन भौचरको योग्यता र म्याद आयोजकले घोषणा गर्नेछन्; क्षेत्रीय पहिलो चरणका १०० सहभागीले जनही एक T-shirt पाउँछन्।',
 rewardFirst:'ग्रान्ड फाइनल प्रथम · १ जना',
 rewardSecond:'ग्रान्ड फाइनल द्वितीय · ३ जना, प्रत्येक',
 rewardThird:'ग्रान्ड फाइनल तृतीय (स्थान ५) · १ जना',
 rewardFinalist:'ग्रान्ड फाइनल स्थान ६–१० · ५ जना, प्रत्येक',
 rewardRegionalFirst:'क्षेत्रीय फाइनल प्रथम · प्रति क्षेत्र १ जना',
 rewardsStatus:'२०२७ को प्रतियोगिता पुरस्कार विवरण; निःशुल्क दर्ता। आधिकारिक दर्ता र भौचर वितरण खुला छैन।',
 contactIntro:'गायन प्रतियोगितासम्बन्धी सहायताका लागि Voice of Golden Himal मा फोन वा WhatsApp गर्नुहोस्; स्थान/प्यालेसका लागि Golden Himal Palace मा सम्पर्क गर्नुहोस्।',
 contactContestDesk:'प्रतियोगिता सहायता',
 entryFeeLabel:'निःशुल्क दर्ता र अडिसन',
 entryFeeAmount:'निःशुल्क प्रवेश',
 entryFeeNote:'कुनै दर्ता शुल्क छैन! ६०–९० सेकेन्डका बढीमा ५ डेमो पठाउनुहोस्। १८ वर्ष पूरा भएका सबैका लागि खुला।'
});
if(document.getElementById('contest-journey')){
 const stages=Array.from(document.querySelectorAll('details[name="ghv-stage"]'));
 for(const stage of stages)stage.addEventListener('toggle',()=>{if(stage.open)for(const other of stages)if(other!==stage)other.open=false});
}
if(page==='home'){
 const detectDeviceLang=()=>{const nav=typeof navigator!=='undefined'?navigator:null;if(!nav)return 'zh';const list=Array.isArray(nav.languages)&&nav.languages.length?nav.languages:[nav.language||''];for(const raw of list){const code=String(raw||'').trim().toLowerCase().replace(/_/g,'-');if(!code)continue;if(code==='zh'||code.startsWith('zh-'))return 'zh';if(code==='ne'||code.startsWith('ne-'))return 'ne';if(code==='en'||code.startsWith('en-'))return 'en'}return 'en'};
const readUrlLanguage=()=>{try{const value=new URL(location.href).searchParams.get('lang');if(['en','ne','zh'].includes(value)){try{sessionStorage.setItem('ghv_manual_language',value)}catch{}return value}return null}catch{return null}};
const readManualLanguage=()=>{try{const value=sessionStorage.getItem('ghv_manual_language');return ['en','ne','zh'].includes(value)?value:null}catch{return null}};
const setUrlLanguage=value=>{try{sessionStorage.setItem('ghv_manual_language',value)}catch{}try{const url=new URL(location.href);url.searchParams.set('lang',value);history.replaceState(history.state,'',url.href)}catch{}};

 let lang=readUrlLanguage()||readManualLanguage()||detectDeviceLang(),homeState='anonymous';
// Non-browser test harnesses may provide only localStorage.
if(typeof navigator==='undefined'&&typeof location==='undefined'){try{const saved=localStorage.getItem('ghv_ui_language_v1');if(['en','ne','zh'].includes(saved))lang=saved}catch{}}
 const applyHomeState=()=>{
  const first=document.getElementById('home-apply'),second=document.getElementById('home-login');
  if(!first||!second)return;
  const text=translations[lang],applyText=first.querySelector('strong'),applySub=first.querySelector('small'),
   loginText=second.querySelector('strong'),loginSub=second.querySelector('small');
  if(homeState==='entry'){
   applyText.textContent=text.myHome;applySub.textContent=text.myHomeSub;
  }else if(homeState==='member'){
   applyText.textContent=text.startEntry;applySub.textContent=text.startEntrySub;
  }
  second.hidden=true; // Unified Register / Member Login entry — no redundant second button to the same Email OTP page.
 };
 const apply=()=>{
  document.documentElement.lang=lang==='zh'?'zh-Hant':lang;
  document.querySelectorAll('[data-t]').forEach(el=>{const x=translations[lang][el.dataset.t];if(x)el.textContent=x});
   const skip=document.querySelector('.skip');if(skip)skip.textContent=({zh:'跳至主要內容',en:'Skip to main content',ne:'मुख्य सामग्रीमा जानुहोस्'})[lang];
  document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
  applyHomeState();
 };
 document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{
  lang=b.dataset.lang;setUrlLanguage(lang);try{localStorage.setItem('ghv_ui_language_v1',lang)}catch{}apply();window.dispatchEvent(new CustomEvent('ghv:languagechange',{detail:{lang}}))
 }));
 apply();
 // Read the HttpOnly server session; never infer a member account from localStorage.
 (async()=>{
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);
  try{
   const response=await fetch('/api/e2e/me',{credentials:'same-origin',cache:'no-store',headers:{'X-GHV-Scope':'member'},signal:controller.signal});
   if(!response.ok)return;
   const data=await response.json();
   if(data.ok!==true||data.account?.role!=='member')return; // Never switch staff roles here.
   homeState='member';applyHomeState();
   const appsResponse=await fetch('/api/e2e/applications',{credentials:'same-origin',cache:'no-store',signal:controller.signal});
   if(!appsResponse.ok)return;
   const apps=await appsResponse.json();
   if(apps.ok===true&&Array.isArray(apps.applications)&&apps.applications.length)homeState='entry';
   applyHomeState();
  }catch{}finally{clearTimeout(timeout)}
 })();
 return;
}
if(page==='news'){setupRuleNavigation();return;}
if(page==='announcements'){
 const pulseHost=$('announcements-pulse'),board=$('announcements-board'),empty=$('announcements-empty-state');
 if(!board)return;
 let cachedData=null,searchQuery='';
 const escEl=(tag,txt,cls)=>{const x=document.createElement(tag);if(txt!==undefined&&txt!==null)x.textContent=String(txt);if(cls)x.className=cls;return x;};
 function formatPubDate(ts,l){
  const n=Number(ts||0);if(!n)return '';
  try{
   const d=new Date(n>1e12?n:n*1000);
   return d.toLocaleDateString(l==='ne'?'ne-NP':l.startsWith('en')?'en-US':'zh-TW',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Kathmandu'});
  }catch{return ''}
 }
 function paintAnnouncements(){
  const l=window.GHVLocale?.lang||document.documentElement.lang||'zh';
  const isEn=l.startsWith('en'),isNe=l==='ne';
  const t=(zh,en,ne)=>isNe?ne:isEn?en:zh;
  const isTesting=cachedData?.mode==='testing';
  const stage=String(cachedData?.stage||'');
  const isPreLaunch=stage==='pre_launch';
  if(pulseHost&&cachedData?.stats&&typeof cachedData.stats==='object'){
   const st=cachedData.stats;
   const total=Math.max(0,Number(st.total||0));
   const regA=Math.max(0,Number(st.region_a||0));
   const regB=Math.max(0,Number(st.region_b||0));
   const demos=Math.max(0,Number(st.demos||0));
   const quota=Math.max(1,Number(st.quota_per_region||50));
   pulseHost.hidden=false;
   pulseHost.replaceChildren();
   const card=escEl('article',undefined,'ann-pulse');
   const head=escEl('div',undefined,'ann-pulse-head');
   const pill=escEl('span',undefined,'ann-live-pill'+(isTesting||isPreLaunch?' is-test':''));
   const dot=escEl('span',undefined,'ann-live-dot');
   dot.setAttribute('aria-hidden','true');
   pill.append(dot,document.createTextNode(isTesting?t('TEST · 測試即時統計','TEST · Preview Stats','TEST · परीक्षण तथ्याङ्क'):isPreLaunch?t('⏳ 即將開跑 · 1/1 00:00 尼泊爾時間','⏳ OPENING JAN 1 · 00:00 NPT','⏳ छिट्टै खुल्दै · जनवरी १ (००:०० NPT)'):t('LIVE · 即時報名動態','LIVE · Audition Pulse','LIVE · प्रत्यक्ष दर्ता स्थिति')));
   head.append(pill,escEl('span',t('2027 線上海選 · 1/1–1/31','Online Audition · Jan 1–31, 2027','अनलाइन अडिसन · २०२७ जनवरी १–३१'),'ann-pulse-window'));
   card.append(head);
   card.append(
    escEl('h2',t('🎤 參賽熱度即時看','🎤 Live Contestant Pulse','🎤 प्रत्यक्ष सहभागिता स्थिति'),'ann-pulse-title'),
    escEl('p',isPreLaunch
     ?t('2027 年 1 月 1 日 00:00（尼泊爾時間）準時開放免費線上海選！先準備好 60–90 秒演唱影片，開跑第一時間搶先報名。','Free online auditions open Jan 1, 2027 at 00:00 Nepal time! Prepare your 60–90s singing video to be among the first to enter.','नेपाल समयअनुसार २०२७ जनवरी १ (००:००) बाट निःशुल्क अनलाइन अडिसन सुरु हुन्छ! ६०–९० सेकेन्डको गायन भिडियो तयार राख्नुहोस्।')
     :total===0
      ?t('2027 線上海選熱烈開跑！搶先上傳演唱影片，成為第一批站上舞台的歌手。','2027 online auditions are underway! Upload your singing video and be among the first singers on the board.','२०२७ अनलाइन अडिसन सुरु! आफ्नो गायन भिडियो पठाएर पहिलो सहभागी बन्नुहोस्।')
      :t('各地好聲音陸續加入中！報名人數與下方「入選名單」分開統計；兩區各取 50 位晉級區域初賽。','Singers across Nepal are stepping up to the mic! Entry counts are separate from advancing results; top 50 per area advance.','नेपालभरिबाट गायकहरू जोडिँदै हुनुहुन्छ! दर्ता सङ्ख्या उत्तीर्ण सूचीभन्दा अलग हो; प्रति क्षेत्र ५० जना छनोट हुनेछन्।'),
    'ann-pulse-lead')
   );
   const grid=escEl('div',undefined,'ann-pulse-grid');
   const heroTile=escEl('div',undefined,'ann-stat-hero');
   heroTile.append(escEl('span',t('目前累計報名','Total Entrants','कुल सहभागी'),'ann-stat-label'));
   const valRow=escEl('div',undefined,'ann-stat-value');
   valRow.append(escEl('strong',total.toLocaleString(isNe?'en-US':isEn?'en-US':'zh-TW'),'ann-stat-num'),escEl('span',t('位選手','singers','जना'),'ann-stat-unit'));
   heroTile.append(valRow);
   heroTile.append(escEl('span',t(`🎬 已收到 ${demos} 支演唱作品`,`🎬 ${demos} audition video${demos===1?'':'s'}`,`🎬 ${demos} गायन भिडियो`),'ann-stat-sub'));
   grid.append(heroTile);
   for(const [label,count] of [
    [t('A 區 · 布德沃爾','Area A · Butwal','क्षेत्र A · बुटवल'),regA],
    [t('B 區 · 婆羅多布爾','Area B · Bharatpur','क्षेत्र B · भरतपुर'),regB]
   ]){
    const tile=escEl('div',undefined,'ann-stat-region');
    tile.append(escEl('span',label,'ann-stat-reg-title'));
    const rVal=escEl('div',undefined,'ann-stat-reg-value');
    rVal.append(escEl('strong',count.toLocaleString('en-US'),'ann-stat-reg-num'),escEl('span',t('位','singers','जना'),'ann-stat-reg-unit'));
    tile.append(rVal);
    const pct=count<=0?0:Math.min(100,Math.max(6,Math.round((count/quota)*100)));
    const meter=escEl('div',undefined,'ann-meter');
    meter.setAttribute('role','progressbar');
    meter.setAttribute('aria-label',label);
    meter.setAttribute('aria-valuemin','0');
    meter.setAttribute('aria-valuemax',String(quota));
    meter.setAttribute('aria-valuenow',String(count));
    const fill=escEl('span',undefined,'ann-meter-fill');
    fill.style.width=pct+'%';
    if(count>=quota)fill.classList.add('is-hot');
    meter.append(fill);
    tile.append(meter);
    tile.append(escEl('span',count>=quota
     ?t('🔥 競爭火熱 · 初賽取 50 席','🔥 High demand · 50 seats','🔥 कडा प्रतिस्पर्धा · ५० सिट')
     :t('區域初賽取 50 席','50 Round 1 seats','पहिलो चरण ५० सिट'),
    'ann-stat-reg-cap'));
    grid.append(tile);
   }
   card.append(grid);
   const foot=escEl('div',undefined,'ann-pulse-foot');
   foot.append(escEl('p',t('海選免費報名 · 每人最多上傳 5 支 60–90 秒演唱影片','Free entry · Upload up to 5 singing videos (60–90s each)','निःशुल्क दर्ता · ६०–९० सेकेन्डका बढीमा ५ गायन भिडियो'),'ann-pulse-note'));
   const closedStages=['audition_judging','round1_live','semifinal_live','regional_final_live','grand_final_live','season_complete'];
   const cta=document.createElement('a');
   cta.className='ann-pulse-cta';
   if(isPreLaunch){
    cta.href='./news.html';
    cta.textContent=t('報名前先看比賽規則 →','Read Rules Before Opening →','दर्ताअघि नियम पढ्नुहोस् →');
   }else if(closedStages.includes(stage)){
    cta.href='./member.html#login';
    cta.textContent=t('查看我的報名狀態 →','Check My Entry →','मेरो दर्ता हेर्नुहोस् →');
   }else{
    cta.href='./member.html#register';
    cta.textContent=t('我要報名參加 →','Enter Now →','अहिले दर्ता गर्नुहोस् →');
   }
   foot.append(cta);
   card.append(foot);
   pulseHost.append(card);
  }
  const regions=Array.isArray(cachedData?.regions)?cachedData.regions.filter(r=>Array.isArray(r.entrants)&&r.entrants.length):[];
  if(!regions.length){
   board.hidden=true;board.replaceChildren();
   if(empty)empty.hidden=false;
   return;
  }
  if(empty)empty.hidden=true;
  board.hidden=false;
  board.replaceChildren();
  const totalCount=regions.reduce((s,r)=>s+r.entrants.length,0);
  const latestPub=regions.reduce((m,r)=>Math.max(m,Number(r.published_at||0)),0);
  const dateText=formatPubDate(latestPub,l);

  const hero=escEl('header',undefined,'ann-honor-hero');
  const topRow=escEl('div',undefined,'ann-honor-top');
  topRow.append(escEl('span',isTesting?t('測試預覽名單 · TEST','TEST PREVIEW LIST','परीक्षण पूर्वावलोकन सूची'):t('官方正式公布 · OFFICIAL','OFFICIAL ANNOUNCEMENT','आधिकारिक घोषणा'),'ann-mode-pill'+(isTesting?' is-test':'')));
  if(dateText)topRow.append(escEl('span',t('更新日期：','Updated: ','अद्यावधिक: ')+dateText,'ann-date-tag'));
  hero.append(topRow);
  hero.append(
   escEl('h2',t('🏆 2027 區域初賽入選名單','🏆 2027 Regional Round 1 Advancing List','🏆 २०२७ क्षेत्रीय पहिलो चरण उत्तीर्ण सूची')),
   escEl('p',t(
    `恭喜以下共 ${totalCount} 位歌手通過線上海選，晉級 2027 年 2 月 12 日實體區域初賽！本名單按報名編號排序（不公開評審分數與個人隱私資料）。`,
    `Congratulations to the ${totalCount} singer(s) advancing from online auditions to the Feb 12, 2027 Regional Round 1! Listed by entry code (scores and private details are never published).`,
    `अनलाइन छनोटबाट २०२७ फेब्रुअरी १२ को क्षेत्रीय पहिलो चरणमा उत्तीर्ण हुनुभएका ${totalCount} जना गायक/गायिकालाई हार्दिक बधाई! (अङ्क र व्यक्तिगत विवरण गोप्य राखिएको छ।)`
   ),'ann-honor-sub')
  );
  const searchWrap=escEl('div',undefined,'ann-search-wrap');
  const searchInput=document.createElement('input');
  searchInput.type='search';
  searchInput.className='ann-search-input';
  searchInput.value=searchQuery;
  searchInput.placeholder=t('🔍 搜尋演出名稱／藝名或報名編號（如 GHV-）…','🔍 Search stage name or entry code (e.g. GHV-)…','🔍 प्रस्तुति नाम वा दर्ता कोड (GHV-) खोज्नुहोस्…');
  searchInput.setAttribute('aria-label',searchInput.placeholder);
  searchInput.addEventListener('input',()=>{searchQuery=searchInput.value;renderRegionCards();});
  searchWrap.append(searchInput);
  hero.append(searchWrap);
  board.append(hero);

  const regionsHost=escEl('div',undefined,'ann-regions-host');
  board.append(regionsHost);

  function renderRegionCards(){
   regionsHost.replaceChildren();
   const q=searchQuery.trim().toLowerCase();
   let matchedTotal=0;
   for(const reg of regions){
    const filtered=q?reg.entrants.filter(e=>e.stage_name.toLowerCase().includes(q)||e.code.toLowerCase().includes(q)):reg.entrants;
    if(q&&!filtered.length)continue;
    matchedTotal+=filtered.length;
    const card=escEl('section',undefined,'ann-region-card');
    const head=escEl('div',undefined,'ann-region-head');
    const regTitle=reg.region==='A'?t('A 區 · 布德沃爾（Butwal）','Area A · Butwal','क्षेत्र A · बुटवल'):t('B 區 · 婆羅多布爾（Bharatpur）','Area B · Bharatpur','क्षेत्र B · भरतपुर');
    head.append(
     escEl('h3',regTitle),
     escEl('span',t(`共 ${filtered.length} 位入選`,`${filtered.length} advancing`,`${filtered.length} जना उत्तीर्ण`),'ann-count-pill')
    );
    card.append(head);
    const grid=escEl('ol',undefined,'ann-entrant-grid');
    for(const item of filtered){
     const li=escEl('li',undefined,'ann-entrant-tile');
     const info=escEl('div',undefined,'ann-entrant-info');
     info.append(
      escEl('span',item.code,'ann-entrant-code'),
      escEl('strong',item.stage_name,'ann-entrant-name')
     );
     li.append(info,escEl('span',t('✨ 晉級初賽','✨ Advanced','✨ उत्तीर्ण'),'ann-entrant-badge'));
     grid.append(li);
    }
    card.append(grid);
    regionsHost.append(card);
   }
   if(q&&matchedTotal===0){
    regionsHost.append(escEl('p',t('找不到符合此名稱或編號的入選者，請確認輸入字元是否正確。','No matching advancing contestant found. Please check your spelling or entry code.','यो नाम वा कोडसँग मिल्ने उत्तीर्ण सहभागी भेटिएन।'),'ann-no-match'));
   }
  }
  renderRegionCards();

  const nextBox=escEl('aside',undefined,'ann-next-guide');
  nextBox.append(escEl('h3',t('下一階段 · 報到須知','Next Stage · Check-In','अर्को चरण · उपस्थिति')));
  const rows=[
   ['📅',t('2027/2/12','Feb 12, 2027','२०२७ फेब्रुअरी १२'),t('實體區域初賽（尼泊爾時間）。確切時間與場地以 Email 及本公告欄通知。','Regional Round 1 (Nepal Time). Exact time and venue by Email and on this board.','क्षेत्रीय पहिलो चरण। यकिन समय र स्थान इमेल र यहाँ सूचित गरिनेछ।')],
   ['🎁',t('全程免費','Free to enter','निःशुल्क'),t('贈官方紀念 T-shirt 乙件；另規劃 NPR 10,000 餐飲折抵券（依主辦公告）。','Official T-shirt included; NPR 10,000 dining voucher planned (per organizer notice).','आधिकारिक टी-सर्ट; NPR १०,००० खाना भाउचर योजना।')],
   ['🪪',t('攜帶證件正本','Bring original ID','सक्कल परिचयपत्र'),t('身分證、出生證明、學生證或工作證，擇一。','Citizenship, birth certificate, student or work ID — any one.','नागरिकता, जन्मदर्ता, विद्यार्थी वा कार्य परिचयपत्र मध्ये एक।')],
   ['✉️',t('48 小時內申訴','Appeal in 48 hours','४८ घण्टाभित्र उजुरी'),t('公布後 48 小時內，附具體事證寄 goldenhimalpalace@gmail.com。','Within 48 hours of publication, send evidence to goldenhimalpalace@gmail.com.','प्रकाशनपछि ४८ घण्टाभित्र प्रमाणसहित goldenhimalpalace@gmail.com मा पठाउनुहोस्।')]
  ];
  const list=escEl('div',undefined,'ann-next-rows');
  for(const [icon,head,body] of rows){
   const row=escEl('div',undefined,'ann-next-row');
   const copy=escEl('div',undefined,'ann-next-copy');
   copy.append(escEl('strong',head),escEl('span',body));
   row.append(escEl('span',icon,'ann-next-icon'),copy);
   list.append(row);
  }
  nextBox.append(list);
  board.append(nextBox);

  const privacyBox=escEl('aside',undefined,'ann-privacy-notice');
  privacyBox.append(escEl('strong',t('🛡️ 個資保護 · 官方防詐','🛡️ Privacy · Anti-Scam','🛡️ गोपनीयता · ठगीविरुद्ध')));
  const chips=escEl('div',undefined,'ann-chip-row');
  for(const [ok,txt] of [
   [true,t('報名短碼','Entry code','दर्ता कोड')],[true,t('演出名稱／藝名','Stage name','प्रस्तुति नाम')],
   [false,t('真實姓名','Legal name','वास्तविक नाम')],[false,t('電話 · Email · 地址','Phone · Email · Address','फोन · इमेल · ठेगाना')],[false,t('評審分數','Scores','अङ्क')]
  ])chips.append(escEl('span',(ok?'✓ ':'✕ ')+txt,'ann-chip '+(ok?'is-yes':'is-no')));
  privacyBox.append(chips,escEl('p',t('主辦方絕不會私下致電要求匯款。請認明官方網站與 goldenhimalpalace@gmail.com。','We never call to ask for money. Trust only the official site and goldenhimalpalace@gmail.com.','आयोजकले कहिल्यै रकम माग्दैन। आधिकारिक साइट र goldenhimalpalace@gmail.com मात्र विश्वास गर्नुहोस्।'),'ann-privacy-line'));
  board.append(privacyBox);
 }
 window.addEventListener('ghv:languagechange',()=>{if(cachedData)paintAnnouncements();});
 (async()=>{
  try{
   const r=await fetch('/api/e2e/public-announcements',{cache:'no-store'});
   if(!r.ok)return;
   const d=await r.json();
   if(d?.ok){cachedData=d;paintAnnouncements();}
  }catch{}
 })();
 return;
}
const node=(tag,txt,cls)=>{const x=document.createElement(tag);if(txt!==undefined&&txt!==null)x.textContent=String(txt);if(cls)x.className=cls;return x};
const safeLink=(url)=>{try{const u=new URL(url);return u.protocol==='https:'?u.href:null}catch{return null}};
const formValues=form=>Object.fromEntries(new FormData(form));
const mt=k=>window.GHVLocale?.t(k)||k;
const memberCopy=(key,value)=>value===undefined?mt(key):mt(key).replace('{value}',()=>String(value));
function localizeMember(el,key,value){el.dataset.l=key;if(value===undefined)delete el.dataset.lValue;else el.dataset.lValue=String(value);el.textContent=memberCopy(key,value);return el;}
const memberNode=(tag,key,cls,value)=>localizeMember(node(tag,undefined,cls),key,value);
const EXTRA_LANGUAGE_OPTIONS=[
 ['Tharu','Tharu'],['Nepal Bhasa','Nepal Bhasa (Newari)'],['Awadhi','Awadhi'],
 ['Gurung','Gurung'],['Magar','Magar'],['Limbu','Limbu'],['Urdu','Urdu'],
 ['Sanskrit','Sanskrit'],['Tibetan','Tibetan']
];
function enhanceLanguageSelect(select){
 if(!select)return;
 if(select._customLanguageInput)return;
 const other=[...select.options].find(o=>o.value==='Other');
 if(!other)return;
 for(const [value,label] of EXTRA_LANGUAGE_OPTIONS){
  if([...select.options].some(o=>o.value===value))continue;
  const option=node('option',label);option.value=value;select.insertBefore(option,other);
 }
 const custom=node('input',undefined,'song-language-other');
 custom.type='text';custom.maxLength=60;custom.minLength=2;custom.autocomplete='off';
 custom.dataset.lPlaceholder='songLangOtherPlaceholder';
 custom.placeholder=mt('songLangOtherPlaceholder');
 custom.setAttribute('aria-label',mt('songLangOtherLabel'));
 custom.hidden=true;custom.disabled=true;
 select.insertAdjacentElement('afterend',custom);select._customLanguageInput=custom;
 const sync=()=>{
  const active=select.value==='Other';
  custom.hidden=!active;custom.disabled=!active;custom.required=active&&!select.disabled;
 };
 select.addEventListener('change',sync);
 select._syncOtherLanguage=sync;
 sync();
}
function prepareLanguageSelects(root){
 root.querySelectorAll('select[name="song_language"],select[name^="demo_"][name$="_language"]').forEach(enhanceLanguageSelect);
}
function selectSongLanguage(select,saved){
 enhanceLanguageSelect(select);
 const name=String(saved||'').trim();
 if(name&&name!=='Other'&&![...select.options].some(x=>x.value===name)){
  select.value='Other';
  if(select._customLanguageInput)select._customLanguageInput.value=name;
 }else{
  select.value=name;
  if(select._customLanguageInput)select._customLanguageInput.value='';
 }
 select._syncOtherLanguage?.();
}
function songLanguageValue(select){
 if(!select)return '';
 return (select.value==='Other'
  ?select._customLanguageInput?.value||''
  :select.value||'').trim();
}

const staff=page==='back',prefix=staff?'back':'member';
let streamMemberUI=null,streamSupplementEnabled=false;
const supplementUploads=new Set();
function clearSupplementUploads(){
 for(const upload of supplementUploads)upload.dispose();
 supplementUploads.clear();
}
let busy=false,challenge=null,role=staff?'organizer':'member',account=null,profileEnabled=false,frontlineFormEnabled=false,museFormEnabled=false,fiveDemoEnabled=false,fiveDemoJanuaryOnly=false,eligibilityUploadEnabled=false;
let staffJudgingPolicy={mode:'final_only'};
let staffView='role';
const statusBox=$(prefix+'-status');
let staffSessionDeadline=0,staffSessionTimer=null;
function resetStaffSessionTimer(){
 if(staffSessionTimer!==null){clearInterval(staffSessionTimer);staffSessionTimer=null;}
 staffSessionDeadline=0;
 if(staff)$('staff-session-warning').hidden=true;
}
function updateStaffSessionReminder(){
 if(!staff||!account||!staffSessionDeadline)return;
 const seconds=Math.ceil((staffSessionDeadline-Date.now())/1000);
 if(seconds<=0){expireStaffSession();return;}
 const warning=$('staff-session-warning');
 warning.hidden=seconds>600;
 if(!warning.hidden){
  const minutes=Math.max(1,Math.ceil(seconds/60));
  const template='目前登入約剩 {minutes} 分鐘。請先儲存評分或完成操作；逾時後需重新使用 Email 驗證碼登入。';
  $('staff-session-warning-text').textContent=(window.GHVStaffLocale?.(template)||template).replace('{minutes}',String(minutes));
 }
}
function trackStaffSession(session){
 if(!staff)return;
 resetStaffSessionTimer();
 const seconds=Number(session?.session_expires_in_seconds);
 if(!Number.isFinite(seconds)||seconds<=0)return;
 staffSessionDeadline=Date.now()+seconds*1000;
 $('staff-session-expired').hidden=true;
 updateStaffSessionReminder();
 staffSessionTimer=setInterval(updateStaffSessionReminder,30000);
}
function expireStaffSession(){
 if(!staff||!account)return;
 account=null;
 resetStaffSessionTimer();
 authUI(false);
 staffTabs();
 authForms(true);
 const expired=$('staff-session-expired');
 expired.hidden=false;
 statusBox.hidden=true;
 expired.scrollIntoView({block:'start',behavior:'auto'});
 expired.querySelector('#staff-session-relogin')?.focus({preventScroll:true});
}
if(staff){
 $('staff-session-relogin')?.addEventListener('click',()=>location.reload());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateStaffSessionReminder()});
 window.addEventListener('pageshow',updateStaffSessionReminder);
}
function permittedPhoto(url){const href=safeLink(url);if(!href)return null;try{const x=new URL(href);if(x.username||x.password||(x.port&&x.port!=='443')||x.hostname==='localhost'||x.hostname.endsWith('.local')||x.hostname.endsWith('.internal'))return null;return href}catch{return null}}
function profileImage(url,large=false){
 const source=permittedPhoto(url);if(!source)return null;
 const img=node('img');img.className=large?'entrant-gallery-img':'entrant-avatar';
 img.src=source;img.loading='lazy';img.referrerPolicy='no-referrer';img.decoding='async';img.alt='參賽者自行提供的照片';
 img.addEventListener('error',()=>{img.replaceWith(node('span','照片暫時無法顯示','entrant-image-fallback'))});
 return img;
}
function profileGallery(a){
 const urls=[a.photo_url_1,a.photo_url_2,a.photo_url_3].filter(permittedPhoto);
 if(!urls.length)return null;
 const gallery=node('div',undefined,'entrant-gallery');
 for(const url of urls){
  const link=node('a',undefined,'entrant-photo-link');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';
  link.append(profileImage(url,true));gallery.append(link);
 }
 return gallery;
}
function enablePhotoPreview(){
 const field=$('entrant-photo-url-1'),box=$('entrant-photo-preview'),img=$('entrant-preview-img');
 if(!field||!box||!img)return;
 const refresh=()=>{
  const url=permittedPhoto(field.value.trim());
  box.hidden=!url;if(!url){img.removeAttribute('src');return}
  img.src=url;img.alt='主照片預覽';
 };
 img.addEventListener('error',()=>{box.hidden=true});
 field.addEventListener('change',refresh);field.addEventListener('input',refresh);
}
function setupProfileFields(ready){
 profileEnabled=Boolean(ready);
 const group=$('entrant-profile-fields');
 if(group)group.hidden=!profileEnabled;
 if(profileEnabled)enablePhotoPreview();
 const consent=$('entrant-profile-consent');
 const fields=group?.querySelectorAll('[name=gender],[name^=photo_url_]');
 const sync=()=>{
  if(!consent)return;
  consent.required=profileEnabled&&Array.from(fields||[]).some(f=>Boolean(f.value.trim()));
 };
 fields?.forEach(el=>el.addEventListener('input',sync));
 sync();
}

function status(text,bad=false){if(!statusBox)return;statusBox.hidden=false;statusBox.className='feedback'+(bad?' error':' success');delete statusBox.dataset.l;delete statusBox.dataset.lValue;statusBox.textContent=text;statusBox.scrollIntoView({block:'nearest',behavior:'smooth'})}
function localizedStatus(key,bad=false,value){status(memberCopy(key,value),bad);if(statusBox)localizeMember(statusBox,key,value);}
function friendlyError(e){
 if(page==='member'){
 const common={"e2e_not_configured":"errNoEmail","test_email_service_unavailable":"errMail","not_on_test_allowlist":"errAllow","expired_or_invalid_code":"errInvalid","login_required":"errLogin","human_check_required":"signupHumanRequired","too_many_code_requests":"signupLimited"};
 if(common[e?.message])return mt(common[e.message]);
 const errors={
 application_submit_timeout:mt('submitUncertain'),
 invalid_demo_count:mt('submitDemoCount'),
 invalid_demo_fields:mt('submitDemoFields'),
 duplicate_demo_url:mt('submitDuplicateVideo'),
 registration_window_closed:mt('registrationWindowClosed'),
 demo_first_mismatch:mt('submitDemoMismatch'),
 missing_song_or_identity_test_fields:mt('submitRequiredFields'),
 invalid_audition_window:mt('submitWindow'),
 frontline_round_unavailable:mt('submitWindow'),
 second_audition_not_open:mt('submitWindow'),
 january_entry_required:mt('submitJanuaryFirst'),
 invalid_competition_region:mt('submitRegion'),
 competition_region_locked:mt('submitRegionLocked'),
 invalid_eligibility_basis:mt('submitEligibility'),
 birth_date_invalid:mt('birthDateInvalid'),
 age_below_18:mt('ageBelow18'),
 legacy_eligibility_mismatch:mt('submitEligibility'),
 invalid_province:mt('submitLocation'),
 invalid_location_basis:mt('submitLocation'),
 invalid_category:mt('submitEligibility'),
 video_self_recording_confirmation_required:mt('submitVideoConfirm'),
 song_policy_declaration_required:mt('submitSongConfirm'),
 five_demo_not_enabled:mt('submitStorageUnavailable'),
 five_demo_round_unavailable:mt('submitWindow'),
 frontline_2027_registration_unavailable:mt('submitStorageUnavailable'),
 frontline_transaction_unavailable:mt('submitStorageUnavailable'),
 frontline_database_error:mt('submitStorageFailed'),
 temporary_service_error:mt('submitStorageFailed'),
 already_finalist:mt('submitFinalist'),
 invalid_json:mt('submitInvalidRequest'),
 origin_not_allowed:mt('submitReload'),
 muse_profile_missing:mt('contactRequired'),
 muse_profile_invalid:mt('contactInvalid'),
 muse_phone_invalid:mt('contactPhoneInvalid'),
 muse_email_invalid:mt('contactEmailInvalid'),
 muse_fields_not_enabled:mt('contactUnavailable'),
 member_only:'This account is not a singer account.',
 update_locked:mt('editLockedAfterReview'),
 delete_locked:mt('deleteProtectedEntry'),
 member_withdrawal_unavailable:mt('withdrawUnavailable'),
 invalid_demo_url:'Enter a valid public video link.',
 invalid_location_detail:mt('locationDetailHelp'),
 location_storage_unavailable:mt('provincePending'),
 video_supplement_unavailable:mt('supplementUnavailable'),
 region_roster_closed:'該賽區已確認晉級名單並封榜，無法再核准該區新報名。（測試階段若要重測，請先至「選手名單管理 → 資源回收桶」永久刪除該區舊的測試晉級選手，即可自動解除封榜）',
 video_supplement_pending_or_expired:'此選手正在等待 48 小時補件（或補件已逾期），無法直接核准。',
 demo_video_missing:'此選手尚未提供有效參賽影片，無法核准。',
 annual_category_locked:'Your annual competition category is already selected.',
 community_age_confirmation_required:'Confirm the community eligibility statement.',
 university_student_confirmation_required:'Confirm current university enrollment.',
 contract_declaration_required:'Confirm the exclusive-contract declaration.',
 duplicate_round:mt('submitAlreadyRegistered'),
 registration_email_locked:mt('registrationEmailLocked'),
 registration_email_required:mt('registrationEmailRequired'),
 registration_reentry_unavailable:mt('submitStorageUnavailable'),
 duplicate_round_or_database_rejected:mt('submitStorageFailed'),
 invalid_demo_url_or_fields:'Check song information and public video link.',
 profile_not_enabled:'照片資料目前尚未開通，請勿把照片視為已儲存。',
 profile_storage_unavailable:'照片資料儲存服務尚未就緒。',
 profile_database_error:'照片資料儲存失敗，請稍後再試。',
 profile_consent_required:'請先同意照片用途，才能送出外部照片網址或性別。',
 invalid_public_photo_url:'請輸入公開、安全的 HTTPS 照片網址。',
 invalid_gender:'請選擇有效的性別欄位。',
 main_photo_required:'填寫補充照片前，請先提供主照片網址。',
 invalid_song_language:mt('invalidSongLanguage'),
 readback_mismatch:mt('readbackFail'),
 correction_schema_pending:'更正申請功能尚待TEST資料庫部署，未儲存任何更正。',
 correction_pending_or_database_error:'已有待審申請，或資料庫儲存未成功。',
 correction_invalid_input:'請確認姓名、學校／職業，以及至少8個字的更正原因。',
 correction_use_normal_edit:'這筆報名尚未評分，請使用「修改報名資料」直接儲存。',
 correction_nothing_changed:'姓名與學校／職業都沒有變更。',
 correction_readback_failed:'更正申請的資料庫讀回失敗，請聯絡管理員確認。',
 mock_payment_not_allowed:'This application cannot be checked out.',
 test_payment_result_unverified:'TEST payment could not be verified. No charge was made.'
 };
 return errors[e?.message]||mt('errUnknown');
 }

 const errors={online_judging_frontline_managed:'本關由前線自行評選，不使用線上評分。',frontline_results_required:'本關由前線提供晉級結果，平台不再要求線上評分。',region_roster_closed:'該賽區已確認晉級名單並封榜，無法再核准該區新報名。',video_supplement_pending_or_expired:'此選手正在等待 48 小時補件（或補件已逾期），無法直接核准。',demo_video_missing:'此選手尚未提供有效參賽影片，無法核准。',january_roster_already_recorded:'該賽區已完成晉級名單確認。',admin_registration_conflict:'這筆報名已有更新，請確認目前資料後再試。',admin_registration_protected:'已有評分或晉級紀錄，這筆報名已鎖定。',admin_registration_readback_unavailable:'無法確認是否已儲存，請先重新查詢。',staff_human_check_unavailable:'工作人員真人驗證暫時無法使用，請稍後重試。',human_check_required:'請重新完成真人驗證，再寄送驗證碼。',staff_reauthentication_required:'請先在工作人員入口重新驗證登入。',self_review_disallowed:'同一信箱不能評自己的參賽作品，請由其他獨立評審評分。',too_many_code_requests:'驗證信已達次數限制，請稍候再試；登入後切換已授權身分不必重新寄信。',e2e_not_configured:'目前尚未開通 Email 驗證服務，無法登入。正式系統需先完成寄信設定。',test_email_service_unavailable:'寄信服務目前不可使用，請稍後或確認平台設定。',not_on_test_allowlist:'此 Email 尚未獲授權，目前只接受受邀帳號。',expired_or_invalid_code:'驗證碼錯誤或已過期，請重新取得。',login_required:'登入已逾時，請重新登入後台。',organizer_only:'這個帳號不是主辦單位，無權查看管理資料。',reviewer_only:'這個帳號不是評審，無權打分。',member_only:'此帳號並非會員。',update_locked:'這筆資料已進入審核或模擬繳費階段，無法直接修改。',delete_locked:'這筆資料已進入評審或後續流程，無法直接刪除。',invalid_demo_url:'請輸入有效的公開作品連結。',annual_category_locked:'年度組別已鎖定。',already_scored_or_unavailable:'你已評過這位選手，不能重複給分。'};return errors[e?.message]||('目前無法完成操作（'+(e?.message||'連線失敗')+'）。')}
async function api(path,body){
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),18000);
 try{
  const headers={'X-GHV-Scope':staff?'staff':'member',...(body===undefined?{}:{'Content-Type':'application/json'})};
  const r=await fetch('/api/e2e/'+path,{
   method:body===undefined?'GET':'POST',
   headers,
   body:body===undefined?undefined:JSON.stringify(body),
   credentials:'same-origin',cache:'no-store',signal:c.signal
  });
  const data=await r.json();
  if(!r.ok||data.ok!==true){
   if(staff&&account&&(data.error==='login_required'||data.error==='staff_reauthentication_required'||(r.status===401&&!['request-code','verify-code'].includes(path)))){
    expireStaffSession();
   }
   const err=new Error(data.error||('HTTP '+r.status));
   if(typeof data.field==='string')err.field=data.field;
   throw err;
  }
  return data;
 }catch(error){
  if(error?.name==='AbortError'&&path==='applications'&&body!==undefined)throw new Error('application_submit_timeout');
  throw error;
 }finally{clearTimeout(timer)}
}
async function run(fn){if(busy)return;busy=true;document.body.classList.add('requesting');try{await fn()}catch(e){status(friendlyError(e),true)}finally{busy=false;document.body.classList.remove('requesting')}}
async function downloadStaffExcel(scope,button){
 if(account?.role!==scope||button.disabled)return;
 button.disabled=true;
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),30000);
 try{
  const locale=encodeURIComponent(window.GHVLocale?.lang||'en');
  const response=await fetch('/api/e2e/'+scope+'-export?lang='+locale,{
   method:'POST',headers:{'Content-Type':'application/json','X-GHV-Scope':'staff'},body:'{}',
   credentials:'same-origin',cache:'no-store',signal:controller.signal
  });
  if(response.status===401){expireStaffSession();return}
  if(response.status===413){status(sw('名冊超過 2,000 筆，未匯出任何資料。'),true);return}
  if(!response.ok||!response.headers.get('content-type')?.startsWith('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')){
   throw new Error('Excel export failed');
  }
  const file=await response.blob();
  if(account?.role!==scope)return;
  const link=document.createElement('a');
  link.href=URL.createObjectURL(file);
  link.download='Golden-Himal-Voice-'+scope+'.xlsx';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  status(sw('已開始下載 Excel。'));
 }catch{status(sw('目前無法匯出 Excel，請稍後再試。'),true)}
 finally{clearTimeout(timeout);button.disabled=false;}
}
function clearStaffContact(){
 document.querySelectorAll('[data-staff-contact]').forEach(item=>item.remove());
}
function setStreamGuide(ready){
 const el=document.querySelector('#phone-video-guide [data-stream-guide]');
 if(!el)return;
 el.dataset.l=ready?'phoneVideoGuideReady':'phoneVideoGuideAccess';
 el.textContent=mt(el.dataset.l);
}
function authUI(signedIn){
 if(!staff&&!signedIn)setStreamGuide(false);
 if(staff)document.body.classList.toggle('staff-authenticated',signedIn);
 if(staff&&!signedIn){resetStaffSessionTimer();clearStaffContact();clearStaffWorkspace();clearStreamDiagnostics();window.GHVPaidServices?.clear();window.GHVOrganizerMonitor?.clear();window.GHVSheetViewer?.clear();if($('monitor-dashboard'))$('monitor-dashboard').hidden=true;}
 (staff?$('back-signin'):$('signin-panel')).hidden=signedIn;
 $(prefix+'-dashboard')?.setAttribute('hidden','');
 if(staff){
  $('back-dashboard').hidden=!signedIn;
  if(!signedIn)clearAdminRegistrations();
  if(!signedIn)$('organizer-correction-list').replaceChildren();
 }
 else{
  $('member-panel').hidden=!signedIn;
  if(!signedIn){$('entry-confirmation')?.remove();window.GHVMemberDraft?.detach()}
  if(!signedIn){streamMemberUI?.clear();clearSupplementUploads();}
  if(!signedIn){
   const heading=document.querySelector('.page-heading');
   if(heading){heading.dataset.l='memberTitle';heading.textContent=mt('memberTitle');}
   const intro=document.querySelector('.page-intro'),steps=document.querySelector('.steps');
   if(intro)intro.hidden=false;if(steps)steps.hidden=false;
  }
 }
}
function authForms(email){$(prefix+'-email-form').hidden=!email;$(prefix+'-code-form').hidden=email}
function setupMuseForm(ready){
 museFormEnabled=ready===true;
 const box=$('muse-test-fields'),notice=$('muse-fields-notice');
 if(!box)return;
 // Disabled fieldsets are omitted by FormData until private storage is ready.
 box.disabled=!museFormEnabled;
 const instructions=box.querySelector('[data-l="museInfo"]');
 if(instructions)instructions.hidden=!museFormEnabled;
 box.dataset.mode=museFormEnabled?'storage':'preview';
 const requiredMuseFields=new Set(['full_name','contact_phone','contact_email']);
 for(const input of box.querySelectorAll('input,textarea,select')){
  input.required=museFormEnabled&&requiredMuseFields.has(input.name);
  input.autocomplete='off';
 }
 for(const field of document.querySelectorAll('[data-private-address]')){
  field.hidden=!museFormEnabled;
  const input=field.querySelector('input');
  input.disabled=!museFormEnabled;
  input.required=false;
 }
 if(notice){
  notice.dataset.l=museFormEnabled?'museEnabled':'musePending';
  notice.textContent=mt(notice.dataset.l);
 }
}
function demoSlots(){return [...document.querySelectorAll('#demo-extra-list [data-demo-slot]')];}
function activeExtraDemoSlots(){return demoSlots().filter(el=>!el.hidden);}
function updateDemoCount(){
 const count=1+activeExtraDemoSlots().length;
 const counter=$('demo-counter'),add=$('demo-add');
 if(counter)counter.textContent=count+' / 5';
 if(add){
  add.hidden=count>=5;
  add.disabled=count>=5;
  add.setAttribute('aria-disabled',String(count>=5));
 }
}
function revealDemoSlot(card){
 card.hidden=false;card.disabled=false;
 const pos=card.dataset.demoSlot;
 for(const suffix of ['title','artist','language','url']){
  const el=card.querySelector('[name="demo_'+pos+'_'+suffix+'"]');
  if(el)el.required=true;
 }
 const details=card.querySelector('details.demo-work-card');
 if(details)details.open=true;
 card.querySelectorAll('select[name$="_language"]').forEach(select=>select._syncOtherLanguage?.());
}
function addDemoSlot(){
 const card=demoSlots().find(c=>c.hidden);
 if(!card){status(mt('demoLimit'),true);return;}
 revealDemoSlot(card);
 updateDemoCount();
 card.querySelector('input')?.focus({preventScroll:true});
}
function revealRecoveredVideoSlots(position){
 if(!fiveDemoEnabled||position<2)return;
 for(const card of demoSlots()){
  if(card.hidden&&Number(card.dataset.demoSlot)<=position)revealDemoSlot(card);
 }
 updateDemoCount();
}
function removeDemoSlot(card){
 if(!card)return;
 // Clear only the selected Demo slot so other Demos keep their entered titles and details.
 for(const input of card.querySelectorAll('input,select')){
  input.value='';input.required=false;
 }
 card.hidden=true;card.disabled=true;
 updateDemoCount();
}
function setupFiveDemo(enabled){
 fiveDemoEnabled=enabled===true;
 const notice=$('demo-storage-notice');
 if(notice){notice.dataset.l=fiveDemoEnabled?'demoMultiEnabled':'demoMultiPending';notice.textContent=mt(notice.dataset.l);}
 updateDemoCount();
}
function collectDemoEntries(form){
 const main=new FormData(form);
 const entries=[{
  song_title:String(main.get('song_title')||'').trim(),
  original_artist:String(main.get('original_artist')||'').trim(),
  song_language:songLanguageValue(form.querySelector('[name="song_language"]')),
  demo_url:String(main.get('demo_url')||'').trim()
 }];
 for(const card of activeExtraDemoSlots()){
  const i=card.dataset.demoSlot;
  entries.push({
   song_title:String(main.get('demo_'+i+'_title')||'').trim(),
   original_artist:String(main.get('demo_'+i+'_artist')||'').trim(),
   song_language:songLanguageValue(card.querySelector('[name="demo_'+i+'_language"]')),
   demo_url:String(main.get('demo_'+i+'_url')||'').trim()
  });
 }
 return entries;
}
function setupFrontlineForm(enabled,birthDateMax){
 if(page!=='member')return;
 const next=$('frontline-test-fields'),legacy=$('legacy-category-field'),form=$('application-form');
 if(!next||!legacy||!form)return;
 frontlineFormEnabled=enabled===true;
 const age=frontlineFormEnabled&&typeof birthDateMax==='string';
 next.hidden=!frontlineFormEnabled;next.disabled=!frontlineFormEnabled;
 legacy.hidden=frontlineFormEnabled;
 const birth=form.elements.birth_date,basis=form.elements.eligibility_basis,affiliation=form.elements.affiliation;
 const birthWrap=$('frontline-birth-date');
 birthWrap.hidden=!age;
 birth.disabled=!age;birth.required=age;birth.dataset.birthMax=age?birthDateMax:'';
 const normalizeBirth=raw=>{
  const s0=String(raw||'').trim();
  if(!s0||s0.length>64)return null;
  let s=s0.replace(/[\u0966-\u096F]/g,ch=>String(ch.charCodeAt(0)-0x0966))
   .replace(/[\uFF10-\uFF19]/g,ch=>String(ch.charCodeAt(0)-0xFF10))
   .replace(/[年／\.。．、]/g,'-')
   .replace(/月/g,'-')
   .replace(/[日号號]/g,'');
  const months={jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12};
  s=s.replace(/\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\b/gi,m=>String(months[m.toLowerCase()]));
  const toIso=(y,mo,d,bs=false)=>{
   if(!Number.isInteger(y)||!Number.isInteger(mo)||!Number.isInteger(d))return null;
   if(y>=2027&&y<=2085){
    if(mo<1||mo>12||d<1||d>32)return null;
    const approx=new Date(Date.UTC(y-57,3+(mo-1),d+13));
    if(!Number.isFinite(approx.getTime()))return null;
    return {iso:approx.toISOString().slice(0,10),bs:true};
   }
   if(y<1900||y>2026||mo<1||mo>12||d<1||d>31)return null;
   const dt=new Date(Date.UTC(y,mo-1,d));
   if(!Number.isFinite(dt.getTime())||dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return null;
   return {iso:`${String(y).padStart(4,'0')}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`,bs};
  };
  const compact=s.replace(/\s+/g,'');
  if(/^\d{8}$/.test(compact)){
   const yFirst=Number(compact.slice(0,4)),mFirst=Number(compact.slice(4,6)),dFirst=Number(compact.slice(6,8));
   if(yFirst>=1900&&yFirst<=2085){const res=toIso(yFirst,mFirst,dFirst);if(res)return res;}
   const yLast=Number(compact.slice(4,8)),p1=Number(compact.slice(0,2)),p2=Number(compact.slice(2,4));
   if(yLast>=1900&&yLast<=2085)return toIso(yLast,p2,p1)||toIso(yLast,p1,p2);
   return null;
  }
  const parts=s.split(/[^0-9]+/).filter(Boolean);
  if(parts.length!==3)return null;
  const [a,b,c]=parts.map(Number);
  if(parts[0].length===4)return toIso(a,b,c);
  if(parts[2].length===4){
   if(b>12&&a<=12)return toIso(c,a,b);
   return toIso(c,b,a)||toIso(c,a,b);
  }
  if(parts[0].length===2&&a>31&&parts[2].length===2)return toIso((a<=26?2000:1900)+a,b,c);
  if(parts[2].length===2&&parts[0].length<=2&&parts[1].length<=2){
   const y=(c<=26?2000:1900)+c;
   if(b>12&&a<=12)return toIso(y,a,b);
   return toIso(y,b,a)||toIso(y,a,b);
  }
  return null;
 };
 const calcNepalAge=iso=>{
  const [by,bm,bd]=iso.split('-').map(Number);
  const nepal=new Date(Date.now()+(5*60+45)*60_000);
  let realAge=nepal.getUTCFullYear()-by;
  const nm=nepal.getUTCMonth()+1,nd=nepal.getUTCDate();
  if(nm<bm||(nm===bm&&nd<bd))realAge--;
  return realAge;
 };
 birth._normalizeBirth=normalizeBirth;
 birth._calcNepalAge=calcNepalAge;
 if(!birthWrap.querySelector('.ghv-birth-selects')){
  const inputWrap=birth.closest('.ghv-birth-input-wrap')||birth.parentElement;
  const calWrap=node('span',undefined,'ghv-birth-cal-btn');
  calWrap.setAttribute('aria-hidden','true');
  const calIcon=node('span','📅');
  const calInput=node('input',undefined,'ghv-birth-cal-input');
  calInput.type='date';calInput.tabIndex=-1;calInput.setAttribute('aria-label','Calendar date picker');
  calWrap.append(calIcon,calInput);
  if(inputWrap.classList.contains('ghv-birth-input-wrap'))inputWrap.append(calWrap);
  const row=node('div',undefined,'ghv-birth-selects');
  const ySel=node('select',undefined,'ghv-birth-year'),mSel=node('select',undefined,'ghv-birth-month'),dSel=node('select',undefined,'ghv-birth-day');
  const badge=node('p',undefined,'ghv-birth-badge');badge.hidden=true;badge.setAttribute('aria-live','polite');
  const addOpt=(sel,v,label)=>{const o=node('option',label);o.value=v;sel.append(o)};
  const currentLang=()=>{const c=String(window.GHVLocale?.lang||document.documentElement.lang||'zh').toLowerCase();return c==='ne'?'ne':c.startsWith('zh')?'zh':'en'};
  const fillLabels=()=>{
   const l=currentLang();
   const ph={zh:['選擇西元年','月','日'],en:['Year','Month','Day'],ne:['वर्ष','महिना','दिन']}[l];
   if(ySel.options[0])ySel.options[0].textContent=ph[0];
   if(mSel.options[0])mSel.options[0].textContent=ph[1];
   if(dSel.options[0])dSel.options[0].textContent=ph[2];
  };
  addOpt(ySel,'','選擇西元年');
  for(let y=2010;y>=1925;y--)addOpt(ySel,String(y),String(y));
  addOpt(mSel,'','月');
  for(let mo=1;mo<=12;mo++)addOpt(mSel,String(mo).padStart(2,'0'),String(mo).padStart(2,'0'));
  addOpt(dSel,'','日');
  for(let d=1;d<=31;d++)addOpt(dSel,String(d).padStart(2,'0'),String(d).padStart(2,'0'));
  fillLabels();
  row.append(ySel,mSel,dSel);
  (inputWrap.classList.contains('ghv-birth-input-wrap')?inputWrap:birth).after(row,badge);
  const syncFromSelects=()=>{
   if(ySel.value&&mSel.value&&dSel.value){
    const res=normalizeBirth(`${ySel.value}-${mSel.value}-${dSel.value}`);
    if(res){birth.value=res.iso;birth.dispatchEvent(new Event('input',{bubbles:true}));birth.dispatchEvent(new Event('change',{bubbles:true}));}
   }
  };
  for(const sel of [ySel,mSel,dSel])sel.addEventListener('change',syncFromSelects);
  calInput.addEventListener('change',()=>{
   if(calInput.value){birth.value=calInput.value;birth.dispatchEvent(new Event('input',{bubbles:true}));birth.dispatchEvent(new Event('change',{bubbles:true}));}
  });
  calWrap.addEventListener('click',()=>{if(!calInput.disabled)try{calInput.showPicker?.()}catch{}});
  window.addEventListener('ghv:languagechange',fillLabels);
  birthWrap._birthUi={ySel,mSel,dSel,calInput,badge,fillLabels};
 }
 const ui=birthWrap._birthUi;
 const validateBirth=(formatText=false)=>{
  if(!ui)return;
  const maxIso=birth.dataset.birthMax||'';
  if(maxIso)ui.calInput.max=maxIso;
  const raw=birth.value.trim();
  birth.setCustomValidity('');
  if(!raw){ui.badge.hidden=true;return;}
  const parsed=normalizeBirth(raw);
  const lc=String(window.GHVLocale?.lang||document.documentElement.lang||'zh').toLowerCase();
  const l=lc==='ne'?'ne':lc.startsWith('zh')?'zh':'en';
  if(!parsed){
   if(formatText||raw.length>=8){
    ui.badge.hidden=false;ui.badge.dataset.state='warn';
    ui.badge.textContent={zh:'請輸入完整年月日（例如 19980512 或 1998-05-12），或點右側日曆 📅／下方選單。',en:'Enter full date (e.g. 19980512 or 1998-05-12), tap 📅, or pick below.',ne:'पूरा मिति लेख्नुहोस् (19980512 वा 1998-05-12), 📅 थिच्नुहोस् वा तल छान्नुहोस्।'}[l];
   }
   birth.setCustomValidity(mt('birthDateInvalid'));
   return;
  }
  const iso=parsed.iso;
  if(formatText&&birth.value!==iso)birth.value=iso;
  const [yy,mm,dd]=iso.split('-');
  if(ui.ySel.value!==yy)ui.ySel.value=yy;
  if(ui.mSel.value!==mm)ui.mSel.value=mm;
  if(ui.dSel.value!==dd)ui.dSel.value=dd;
  if(ui.calInput.value!==iso)ui.calInput.value=iso;
  const realAge=calcNepalAge(iso);
  const bsNote=parsed.bs?{zh:'・尼泊爾曆自動換算',en:' · B.S. converted',ne:' · वि.सं. बाट रूपान्तरित'}[l]:'';
  if(maxIso&&iso>maxIso){
   ui.badge.hidden=false;ui.badge.dataset.state='error';
   ui.badge.textContent={zh:`⚠️ 實歲 ${realAge} 歲（西元 ${iso}${bsNote}）— 送出當日須年滿 18 歲，無法報名。`,en:`⚠️ Age ${realAge} (${iso}${bsNote}) — must be 18+ on submission day.`,ne:`⚠️ उमेर ${realAge} वर्ष (${iso}${bsNote}) — १८ वर्ष नपुगेकाले दर्ता गर्न मिल्दैन।`}[l];
   birth.setCustomValidity(mt('ageBelow18'));
  }else{
   ui.badge.hidden=false;ui.badge.dataset.state='ok';
   ui.badge.textContent={zh:`✅ 實歲 ${realAge} 歲（西元 ${iso}${bsNote}・已滿 18 歲，符合資格）`,en:`✅ Age ${realAge} (${iso}${bsNote} · 18+ verified)`,ne:`✅ उमेर ${realAge} वर्ष (${iso}${bsNote} · १८ वर्ष पूरा भयो)`}[l];
   birth.setCustomValidity('');
  }
 };
 if(ui){
  for(const sel of [ui.ySel,ui.mSel,ui.dSel,ui.calInput])sel.disabled=!age;
  ui.fillLabels();
 }
 birth.oninput=()=>validateBirth(false);
 birth.onchange=()=>validateBirth(true);
 birth.onblur=()=>validateBirth(true);
 birth.oninvalid=()=>{
  validateBirth(true);
  if(!birth.validity.valid&&!birth.validationMessage)birth.setCustomValidity(mt('birthDateInvalid'));
 };
 validateBirth(false);
 $('frontline-education-basis').hidden=age;
 basis.disabled=age;basis.required=!age;
 $('registration-affiliation').hidden=age;
 affiliation.disabled=age;affiliation.required=!age;
 $('education-proof-types').hidden=age;
 $('age-proof-types').hidden=!age;
 const setCopy=(selector,key)=>{
  const node=document.querySelector(selector);
  if(node){node.dataset.l=key;node.textContent=mt(key);}
 };
 setCopy('#muse-test-fields [data-l="museEducation"], #muse-test-fields [data-l="mergedEducation"]',age?'mergedEducation':'museEducation');
 setCopy('#eligibility-docs [data-l="proofSignupHelp"], #eligibility-docs [data-l="ageProofHelp"]',age?'ageProofHelp':'proofSignupHelp');
 const notice=document.querySelector('[data-l="frontlineFormBoundary"]');
 if(notice){notice.dataset.l=age?'frontlineAgeNotice':frontlineFormEnabled?'frontlineEnabledNotice':'frontlineFormBoundary';notice.textContent=mt(notice.dataset.l);}
 if(frontlineFormEnabled){
  const sync=()=>{
   const basis=next.querySelector('[name=eligibility_basis]').value;
   form.elements.category.value=!age&&basis==='enrolled'?'university':'community';
   form.elements.category.dispatchEvent(new Event('change'));
  };
  next.querySelector('[name=eligibility_basis]').onchange=sync;sync();
 }
}
const isOfficialMode=()=>document.body?.dataset.ghvOfficialMode==='true';
const canViewMonitor=()=>Boolean(account&&(role==='organizer'||(Array.isArray(account.available_roles)&&account.available_roles.includes('organizer'))));
function applyStaffJudgingPolicy(value){
 if(value?.judging_policy)staffJudgingPolicy=value.judging_policy.mode==='all_stages_test'?{mode:'all_stages_test'}:{mode:'final_only'};
 const legacy=staffJudgingPolicy.mode==='all_stages_test',notice=$('staff-judging-notice');
 if(!legacy&&staffView==='advancement')staffView='role';
 if(staffView==='monitor'&&!canViewMonitor())staffView='role';
 if(notice){
  const l=window.GHVLocale?.lang||'zh';
  const isEn=l.startsWith('en'),isNe=l==='ne';
  const t=(zh,en,ne)=>isNe?ne:isEn?en:zh;
  let legacyText='';
  if(staffView==='monitor'&&canViewMonitor()){
   legacyText=t(
    '第 4 步｜系統監控（僅主辦方可見）：整合報名卡關追蹤、6 階段漏斗、Cloudflare Stream／Resend 額度與網站造訪統計，純唯讀不影響選手報名。',
    'Step 4 · System Monitor (organizer only): Unified read-only view of registration bottlenecks, 6-stage funnel, Cloudflare Stream / Resend quotas, and website visits.',
    'चरण ४ · प्रणाली निगरानी (आयोजकका लागि मात्र): आवेदन अवरोध, ६ चरणको प्रवाह, Cloudflare Stream / Resend कोटा र वेबसाइट भ्रमण तथ्याङ्क।'
   );
  }else if(staffView==='advancement'){
   legacyText=t(
    '第 3 步｜晉級名單：檢視 A 區／B 區評分結果，勾選晉級「2/12 區域初賽」選手並寄發錄取通知信。',
    'Step 3 · Advancing List: Review Area A & B scores, select contestants advancing to Feb 12 Regional Round 1, and send notifications.',
    'चरण ३ · उत्तीर्ण सूची: क्षेत्र A र B को नतिजा हेरी फेब्रुअरी १२ क्षेत्रीय पहिलो चरणका लागि छनोट गरी इमेल पठाउनुहोस्।'
   );
  }else if(role==='organizer'){
   legacyText=t(
    '第 1 步｜主辦審核：檢查報名資料與影片，決定「核准」、「48 小時補件」或「不核准」；核准後即送入第 2 步評審打分。',
    'Step 1 · Organizer Review: Verify registration details and videos to Approve, request a 48h supplement, or Reject. Approved entries move to Step 2 Judging.',
    'चरण १ · आयोजक समीक्षा: दर्ता विवरण र भिडियो जाँच गरी स्वीकृत, ४८ घण्टा पूरक वा अस्वीकृत गर्नुहोस्।'
   );
  }else{
   legacyText=t(
    '第 2 步｜評審打分：僅顯示已核准選手。評分標準：技巧 0–60 ＋ 情感 0–40，多支作品自動取最高分；評完請至第 3 步確認晉級。',
    'Step 2 · Judging: Only approved contestants appear here. Scoring: Technique 0–60 + Expression 0–40 (highest Demo auto-selected). Confirm advancing singers in Step 3.',
    'चरण २ · मूल्याङ्कन: स्वीकृत सहभागी मात्र यहाँ देखिन्छन्। अंक: प्रविधि 0–60 + भाव 0–40 (उच्चतम डेमो स्वतः छानिन्छ)।'
   );
  }
  const useInlineNotice=legacy||(staffView==='monitor'&&canViewMonitor());
  notice.dataset.staffText=useInlineNotice?legacyText:isOfficialMode()?'海選、初選與晉級賽依賽程評選。請於後台核對報名資料與評分紀錄。':'海選、初選與晉級賽由前線自行評選，平台不要求線上打分。決賽評分僅供受邀測試，正式使用待確認。';
  notice.textContent=useInlineNotice?legacyText:sw(notice.dataset.staffText);
 }
 
 for(const option of $('organizer-status')?.options||[])if(['scored','unscored'].includes(option.value)){option.hidden=!legacy;option.disabled=!legacy;if(!legacy&&option.selected)$('organizer-status').value=''}
 const heading=$('judge-roster-panel')?.querySelector('h2');if(heading){heading.removeAttribute('data-t');heading.dataset.staffText=legacy?'評審名冊':isOfficialMode()?'決賽評審名冊':'決賽評審名冊（TEST）';heading.textContent=sw(heading.dataset.staffText)}
}
function staffTabs(){
 const roles=account?.available_roles||[account?.role];
 const legacy=staffJudgingPolicy.mode==='all_stages_test';
 const hasMon=canViewMonitor();
 const isMon=hasMon&&staffView==='monitor';
 const isAdv=legacy&&!isMon&&staffView==='advancement';
 const l=window.GHVLocale?.lang||'zh';
 const isEn=l.startsWith('en'),isNe=l==='ne';
 const t=(zh,en,ne)=>isNe?ne:isEn?en:zh;
 const tabsWrap=document.querySelector('.role-tabs');
 tabsWrap?.toggleAttribute('hidden',!account);
 tabsWrap?.classList.toggle('has-advancement-tab',Boolean(account&&legacy));
 tabsWrap?.classList.toggle('has-monitor-tab',Boolean(account&&hasMon));
 document.querySelectorAll('[data-role-tab]').forEach(b=>{
  const tabRole=b.dataset.roleTab;
  b.hidden=!roles.includes(tabRole);
  b.classList.toggle('active',!isAdv&&!isMon&&tabRole===role);
  if(tabRole==='organizer'){
   if(legacy){b.removeAttribute('data-t');b.textContent=t('① 主辦審核','1. Review','१. समीक्षा');}
   else{b.dataset.staffText='主辦方';b.textContent=sw('主辦方');}
  }else if(tabRole==='reviewer'){
   b.removeAttribute('data-t');
   if(legacy){b.textContent=t('② 評審打分','2. Judging','२. मूल्याङ्कन');}
   else{b.dataset.staffText=isOfficialMode()?'決賽評審':'決賽評審（TEST）';b.textContent=sw(b.dataset.staffText);}
  }
 });
 const advTab=document.querySelector('[data-advancement-tab="advancement"]');
 if(advTab){
  advTab.hidden=!(account&&legacy);
  advTab.classList.toggle('active',isAdv);
  advTab.textContent=t('③ 晉級名單','3. Advancing','३. उत्तीर्ण');
 }
 const monTab=document.querySelector('[data-monitor-tab="monitor"]');
 if(monTab){
  monTab.hidden=!hasMon;
  monTab.classList.toggle('active',isMon);
  monTab.textContent=legacy?t('④ 系統監控','4. Monitor','४. निगरानी'):t('系統監控','Monitor','निगरानी');
 }
}
// An authenticated member may still have a transient application-list failure.
// Keep the verified session, let them type a local draft, but prevent an
// unverified duplicate submission until the list has been read successfully.
function memberRecoveryText(kind){
 const texts={
  zh:{failed:'會員已通過驗證，但暫時無法讀取既有報名資料。可先填寫，但請勿重複送出；按「重新載入報名資料」再試。',retry:'重新載入報名資料',ready:'報名資料已重新載入，可以繼續操作。',verification:'驗證後無法確認會員登入狀態。請確認網路連線並重新整理此頁；不要重複送出報名。'},
  en:{failed:'Your account is verified, but saved entries could not be loaded. You may prepare a draft, but submitting is paused to prevent duplicates. Retry loading your entries.',retry:'Retry loading entries',ready:'Your entries have loaded. You can continue.',verification:'We could not confirm your member session after verification. Check your connection and reload this page; do not submit a duplicate entry.'},
  ne:{failed:'तपाईंको खाता प्रमाणित भएको छ, तर पहिलेका आवेदनहरू लोड हुन सकेनन्। विवरण टाइप गर्न सक्नुहुन्छ, तर दोहोरिएको आवेदन रोक्न पठाउने सुविधा अस्थायी रूपमा बन्द छ। फेरि लोड गर्नुहोस्।',retry:'आवेदन फेरि लोड गर्नुहोस्',ready:'आवेदन विवरण लोड भयो। अब अगाडि बढ्न सक्नुहुन्छ।',verification:'प्रमाणीकरणपछि सदस्य सत्र पुष्टि हुन सकेन। इन्टरनेट जाँच गरी पृष्ठ फेरि खोल्नुहोस्; आवेदन दोहोर्‍याएर नपठाउनुहोस्।'}
 };
 const locale=window.GHVLocale?.lang||'zh';
 return (texts[locale]||texts.zh)[kind];
}
function showMemberDataRetry(){
 let retry=$('member-retry-load');
 if(!retry){
  retry=node('button',undefined,'btn btn-soft');
  retry.id='member-retry-load';retry.type='button';
  $('member-status')?.insertAdjacentElement('afterend',retry);
  retry.addEventListener('click',async()=>{
   retry.disabled=true;
   try{if(await loadSession()===true)status(memberRecoveryText('ready'))}
   finally{retry.disabled=false}
  });
 }
 retry.textContent=memberRecoveryText('retry');
 retry.hidden=false;
}
async function loadSession(followingOtp=false){let authenticatedMember=false;try{
 let v=await api('me');
 const granted=v.account.available_roles||[v.account.role];
 const target=staff?(granted.includes('organizer')?'organizer':granted.includes('reviewer')?'reviewer':null):'member';
 if(!target||!granted.includes(target)){account=null;authUI(false);staffTabs();return;}
 if(!staff&&v.account.role!=='member'){account=null;authUI(false);return;}
 if(staff&&!['organizer','reviewer'].includes(v.account.role)){
  v=await api('switch-role',{role:target});
  v=await api('me');
 }
 account=v.account;role=account.role;if(staff){staffJudgingPolicy={mode:'final_only'};applyStaffJudgingPolicy(v);}authUI(true);authenticatedMember=!staff;
 if(staff){trackStaffSession(v);staffTabs();}else{
  setupProfileFields(v.profile_enabled===true);
  setupFrontlineForm(v.frontline_form_enabled===true,v.birth_date_max);
  setupMuseForm(v.muse_form_enabled===true);
  setupFiveDemo(v.five_demo_enabled===true);
  streamSupplementEnabled=v.stream_supplement_enabled===true;
  if(v.stream_video_enabled===true){
   if(!streamMemberUI){const {mountStreamMember}=await import('./stream-member-TEST.js?v=20261231a');streamMemberUI=mountStreamMember($('application-form'),{revealThrough:revealRecoveredVideoSlots});}
   streamMemberUI.configure(true,account.id,v.stream_video_version===2?2:1);setStreamGuide(true);
  }else{streamMemberUI?.clear();setStreamGuide(false);}
  fiveDemoJanuaryOnly=v.five_demo_january_only===true;
  eligibilityUploadEnabled=v.eligibility_upload_enabled===true;
  const nationwide=v.nepal_locations_enabled===true,location=$('entrant-location-detail'),field=location.querySelector('input');
  location.hidden=!nationwide;field.disabled=!nationwide;field.required=false;
  const note=$('province-note');note.dataset.l=nationwide?'provinceHelp':'provincePending';note.textContent=mt(note.dataset.l);
  for(const option of $('application-form').elements.province.options){
   option.disabled=!nationwide&&!['bagmati','gandaki'].includes(option.value);option.hidden=option.disabled;
  }
 }
 try{
  await dashboard();
 }catch(e){
  if(!authenticatedMember)throw e;
  // A valid /me response is not invalidated by a later /applications outage.
  // Let the singer type while preventing an unknown duplicate D1 write.
  const save=$('application-form')?.querySelector('button[type="submit"]');
  if(save){save.dataset.entriesBlocked='true';save.disabled=true;}
  showMemberDataRetry();
  status(memberRecoveryText('failed'),true);
  return false;
 }
 if(authenticatedMember){
  if(!$('application-details')?.hidden)window.GHVMemberDraft?.activate(account.id);
  const save=$('application-form')?.querySelector('button[type="submit"]');
  if(save){delete save.dataset.entriesBlocked;save.disabled=save.dataset.windowBlocked==='true';}
  const retry=$('member-retry-load');if(retry)retry.hidden=true;
 }
 // Preserve the public QR URL: after successful OTP, take a first-time singer
 // straight to the visible form (even when entering without #register). Existing entrants remain on their dashboard.
 if(!staff&&(followingOtp||location.hash==='#register')){
  const registration=$('application-details');
  if(registration&&!registration.hidden){
   requestAnimationFrame(()=>{
    registration.scrollIntoView({block:'start',behavior:'auto'});
    registration.querySelector('h2')?.focus({preventScroll:true});
   });
  }
 }
 return true;
 }catch(e){
  if(authenticatedMember){
   const save=$('application-form')?.querySelector('button[type="submit"]');
   if(save){save.dataset.entriesBlocked='true';save.disabled=true;}
   showMemberDataRetry();
   status(memberRecoveryText('failed'),true);
   return false;
  }
  account=null;authUI(false);if(staff)staffTabs();
  if(e.message==='e2e_not_configured')status(friendlyError(e),true);
  else if(followingOtp&&!staff)status(memberRecoveryText('verification'),true);
  return false;
 }}
function setupAuth(){
const mailForm=$(prefix+'-email-form'),codeForm=$(prefix+'-code-form');
let challengeEmail,publicTest=false,staffHuman=false,humanToken,widgetId,widgetTimer,widgetScript;
const humanBox=$('signup-human-status'),retryButton=$('signup-human-retry');
const sendButton=mailForm?.querySelector('button[type="submit"]');
let widgetLoading=false,humanFailure=null;
let otpValidUntil=0,otpReminderTimer=null;
function stopOtpReminder(){
 if(otpReminderTimer!==null){clearInterval(otpReminderTimer);otpReminderTimer=null}
 otpValidUntil=0;
 if(staff)$('staff-otp-expiry').hidden=true;
}
function tickOtpReminder(){
 if(!staff||!otpValidUntil)return;
 const message=$('staff-otp-expiry');
 const submit=codeForm?.querySelector('button[type="submit"]');
 const remaining=Math.ceil((otpValidUntil-Date.now())/1000);
 if(remaining<=0){
  message.textContent=window.GHVStaffLocale?.('驗證碼已過期，請更換 Email 後重新取得。')||'驗證碼已過期，請更換 Email 後重新取得。';
  message.dataset.state='error';message.hidden=false;
  if(submit)submit.disabled=true;
 }else{
  const minutes=Math.max(1,Math.ceil(remaining/60));
  const template='驗證碼約剩 {minutes} 分鐘有效，逾時後請重新取得。';
  message.textContent=(window.GHVStaffLocale?.(template)||template).replace('{minutes}',String(minutes));
  message.dataset.state=remaining<=120?'warning':'info';message.hidden=false;
  if(submit)submit.disabled=false;
 }
}
function startOtpReminder(){
 if(!staff)return;
 stopOtpReminder();
 otpValidUntil=Date.now()+600000;
 tickOtpReminder();
 otpReminderTimer=setInterval(tickOtpReminder,30000);
}
if(staff)document.addEventListener('visibilitychange',()=>{if(!document.hidden)tickOtpReminder()});
const staffHumanCopy={signupHumanLoading:'正在載入真人驗證。',signupHumanPrompt:'請完成真人驗證後再寄送驗證碼。',signupHumanVerified:'真人驗證已完成。',signupHumanExpired:'真人驗證已過期，請重新驗證。',signupHumanBlocked:'真人驗證暫時無法使用，請重新載入。',signupHumanRequired:'請先完成真人驗證。'};
const humanCopy=key=>{const translated=mt(key);return translated!==key?translated:(staffHumanCopy[key]||key)};
function humanState(key,kind='pending'){
 if(!humanBox)return;
 if(kind!=='error')humanFailure=null;
 humanBox.hidden=false;
 humanBox.dataset.l=key;
 humanBox.dataset.state=kind;
 humanBox.textContent=humanCopy(key);
 if(retryButton)retryButton.hidden=kind!=='error';
 if((publicTest||staffHuman)&&sendButton)sendButton.disabled=!humanToken;
}
function clearHumanToken(){humanToken=undefined;if((publicTest||staffHuman)&&sendButton)sendButton.disabled=true}
function humanError(code){
 clearTimeout(widgetTimer);widgetLoading=false;clearHumanToken();
 humanFailure=window.GHVHumanVerification?.humanVerificationError(code)||{key:'signupHumanBlocked',code:'',retryable:true};
 humanState(humanFailure.key,'error');
 // A public Cloudflare error code helps diagnosis; do not log the widget token or keys.
 if(humanFailure.code)humanBox.textContent+=' (CF '+humanFailure.code+')';
 if(retryButton)retryButton.hidden=!humanFailure.retryable;
}
window.addEventListener('ghv:languagechange',()=>{
 if(!humanFailure||!humanBox)return;
 humanBox.textContent=humanCopy(humanFailure.key)+(humanFailure.code?' (CF '+humanFailure.code+')':'');
 if(retryButton)retryButton.hidden=!humanFailure.retryable;
});
function renderHumanWidget(siteKey){
 const widget=$('signup-turnstile');
 try{
  if(!window.turnstile||typeof window.turnstile.render!=='function')throw Error('widget_unavailable');
  // The async script's load event makes render available. Turnstile.ready rejects async scripts.
  widgetId=window.turnstile.render(widget,{
   sitekey:siteKey,size:widget.clientWidth<300?'compact':'normal',appearance:'always',theme:'light',
   action:staff?'ghv_staff_login':'ghv_signup','response-field':false,
   callback:token=>{
    clearTimeout(widgetTimer);widgetLoading=false;
    if(typeof token!=='string'||!token){humanError();return}
    humanToken=token;
    humanState('signupHumanVerified','verified');
   },
   'expired-callback':()=>{clearHumanToken();humanState('signupHumanExpired','pending')},
   'timeout-callback':()=>{clearHumanToken();humanState('signupHumanExpired','pending')},
   'error-callback':code=>humanError(code)
  });
  clearTimeout(widgetTimer);widgetLoading=false;
  if(!humanToken){
   humanState('signupHumanPrompt');
   // Turnstile mounts an iframe in a closed shadow tree. Check its host.
   widgetTimer=setTimeout(()=>{
    if(!humanToken&&!widget.firstElementChild)humanError();
   },10000);
  }
 }catch{humanError()}
}
function beginHumanWidget(siteKey){
 clearTimeout(widgetTimer);widgetLoading=true;
 clearHumanToken();widgetId=undefined;
 const widget=$('signup-turnstile');
 widget.hidden=false;widget.replaceChildren();
 humanState('signupHumanLoading');
 widgetTimer=setTimeout(()=>{if(widgetLoading)humanError()},12000);
 if(window.turnstile?.render){renderHumanWidget(siteKey);return}
 widgetScript?.remove();
 const script=widgetScript=document.createElement('script');
 script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
 script.async=true;
 script.onload=()=>{if(script===widgetScript)renderHumanWidget(siteKey)};
 script.onerror=()=>{if(script===widgetScript)humanError()};
 document.head.append(script);
}
function startHumanVerification(siteKey){
 retryButton?.addEventListener('click',()=>{
  if(widgetId!==undefined&&window.turnstile?.remove){
   try{window.turnstile.remove(widgetId)}catch{}
  }
  beginHumanWidget(siteKey);
 });
 beginHumanWidget(siteKey);
}
async function loadStaffVerification(){
 try{
  const config=await api('staff-login-config');
  if(config.required===false){
   staffHuman=false;
   sendButton.disabled=false;
   return;
  }
  if(config.required===true&&typeof config.siteKey==='string'){
   startHumanVerification(config.siteKey);
   return;
  }
 }catch{}
 humanError();
 if(retryButton)retryButton.onclick=()=>{retryButton.onclick=null;loadStaffVerification()};
}
let memberWindowPhase='',memberWindowAllowed=null;
function syncMemberWindowUi(){
 if(staff)return;
 const wl=window.GHVLocale?.lang||document.documentElement.lang||'zh';
 const isEn=wl.startsWith('en'),isNe=wl==='ne';
 const wt=(zh,en,ne)=>isNe?ne:isEn?en:zh;
 const notice=$('signup-mode');
 if(memberWindowPhase==='official_countdown'){
  if(notice){
   delete notice.dataset.l;
   notice.textContent=wt(
    '2027 年 1 月 1 日 00:00（尼泊爾時間）準時開放免費註冊報名，倒數結束後此頁會自動開啟。',
    'Free registration opens Jan 1, 2027 at 00:00 Nepal time. This page unlocks automatically when the countdown ends.',
    'नेपाल समयअनुसार २०२७ जनवरी १ (००:००) बाट निःशुल्क दर्ता सुरु हुन्छ; काउन्टडाउन सकिएपछि यो पृष्ठ स्वतः खुल्छ।'
   );
  }
  if(sendButton){sendButton.dataset.countdownBlocked='true';sendButton.disabled=true;}
 }else if(memberWindowPhase==='closed'){
  if(sendButton){
   delete sendButton.dataset.countdownBlocked;
   sendButton.disabled=Boolean(publicTest&&!humanToken);
  }
  if(notice){
   delete notice.dataset.l;
   notice.textContent=wt(
    '線上海選收件已截止；已報名的選手仍可由此登入查看審核進度、補件或晉級狀態。',
    'Online audition entries are closed. Already registered? Sign in here to check your entry, 48-hour correction, or advancing status.',
    'अनलाइन अडिसन दर्ता बन्द भइसकेको छ। पहिले दर्ता गरिसक्नुभएका सहभागीले यहाँ लगइन गरी आफ्नो स्थिति हेर्न सक्नुहुन्छ।'
   );
  }
 }else if(memberWindowAllowed===true){
  if(sendButton){
   delete sendButton.dataset.countdownBlocked;
   sendButton.disabled=Boolean(publicTest&&!humanToken);
  }
  if(publicTest&&notice){
   notice.dataset.l='signupPublicTest';
   notice.textContent=mt('signupPublicTest');
  }
 }
}
let publicSignupPromise=null;
function loadPublicSignupConfig(){
 if(staff||publicTest)return publicSignupPromise||Promise.resolve();
 publicSignupPromise=api('signup-config').then(config=>{
  if(config.mode!=='public_test'||typeof config.siteKey!=='string')return;
  publicTest=true;
  const notice=$('signup-mode');
  if(notice&&memberWindowPhase!=='official_countdown'&&memberWindowPhase!=='closed'){
   notice.dataset.l='signupPublicTest';
   notice.textContent=mt('signupPublicTest');
  }
  for(const [id,key] of [['member-auth-intro','signupPilotIntro'],['email-legacy-summary','signupPilotEmail']]){
   const copy=$(id);if(copy&&memberWindowPhase!=='closed'){copy.dataset.l=key;copy.textContent=mt(key);}
  }
  startHumanVerification(config.siteKey);
  syncMemberWindowUi();
 }).catch(()=>{publicSignupPromise=null;});
 return publicSignupPromise;
}
if(!staff){
 window.addEventListener('ghv:windowchange',e=>{
  memberWindowPhase=e.detail?.phase||'';
  memberWindowAllowed=typeof e.detail?.testSubmissionsAllowed==='boolean'?e.detail.testSubmissionsAllowed:null;
  if((memberWindowAllowed===true||memberWindowPhase==='closed')&&!publicTest)loadPublicSignupConfig();
  syncMemberWindowUi();
 });
 window.addEventListener('ghv:languagechange',()=>{if(memberWindowPhase==='official_countdown'||memberWindowPhase==='closed')syncMemberWindowUi();});
}
const signupConfig=staff?(staffHuman=true,sendButton.disabled=true,loadStaffVerification()):loadPublicSignupConfig();
mailForm.addEventListener('submit',e=>{e.preventDefault();run(async()=>{
 await signupConfig;
 if((publicTest||staffHuman)&&!humanToken){
  status(humanCopy('signupHumanRequired'),true);
  $('signup-turnstile')?.scrollIntoView({block:'center',behavior:'smooth'});
  return;
 }
 const {email}=formValues(mailForm);
 const locale=window.GHVLocale?.lang||'en';
 const payload={email,role:staff?'staff':role,...(staff?{}:{locale})};
 if(humanToken)payload.turnstile_token=humanToken;
 const origSendLabel=sendButton?sendButton.textContent:'';
 const sendBusyLabel=locale==='ne'?'⏳ कोड पठाउँदैछौँ…':locale.startsWith('zh')?'⏳ 正在寄送驗證碼，請稍候…':'⏳ Sending code…';
 if(sendButton){sendButton.disabled=true;sendButton.textContent=sendBusyLabel;}
 try{
  const v=await api('request-code',payload);
  challenge=v.challenge_id;
  challengeEmail=publicTest?email:undefined;
 }catch(error){
  if(!staff||error.message!=='not_on_test_allowlist')throw error;
  localizedStatus('staffEmailNotApproved',true);
  return;
 }finally{
  if(sendButton){sendButton.disabled=false;sendButton.textContent=origSendLabel;}
  if(payload.turnstile_token){
   clearHumanToken();
   if(widgetId!==undefined&&window.turnstile?.reset){
    try{window.turnstile.reset(widgetId);humanState('signupHumanPrompt')}
    catch{humanError()}
   }else humanError();
  }
 }
 authForms(false);
 if(staff){
  startOtpReminder();
  $('staff-no-code').open=false;
  statusBox.hidden=true;
 }else{
  const mailbox=$('member-code-mailbox');
  if(mailbox)mailbox.textContent=email.trim();
  localizedStatus('signupCodeRequested');
 }
 codeForm.querySelector('input').focus();
})});
codeForm.addEventListener('submit',e=>{e.preventDefault();run(async()=>{
 if(staff&&otpValidUntil&&Date.now()>=otpValidUntil){tickOtpReminder();return;}
 const code=String(formValues(codeForm).code||'').trim();
 const locale=window.GHVLocale?.lang||'en';
 try{await api('verify-code',{challenge_id:challenge,code,email:challengeEmail,...(staff?{}:{locale})});}
 catch(error){
  if(!staff||error.message!=='expired_or_invalid_code')throw error;
  localizedStatus('staffCodeFailed',true);
  return;
 }
 challengeEmail=undefined;
 stopOtpReminder();
 codeForm.reset();
 const loaded=await loadSession(true);
 if(account&&loaded===true)localizedStatus('signedIn');
})});
const change=$(staff?'back-change':'change-mail');change?.addEventListener('click',()=>{
 stopOtpReminder();authForms(true);challenge=null;challengeEmail=undefined;codeForm.reset();statusBox.hidden=true;
 if(!staff){
  const mailbox=$('member-code-mailbox');
  if(mailbox)mailbox.textContent='';
  mailForm.elements.email.focus();
 }
});
$(prefix+'-logout')?.addEventListener('click',()=>{if(staff&&!confirm(sw('確定要登出主辦方後台嗎？')))return;run(async()=>{await api('logout',{});account=null;staffView='role';authUI(false);if(staff){staffTabs();$('staff-session-expired').hidden=true;if($('advancement-dashboard'))$('advancement-dashboard').hidden=true;if($('monitor-dashboard'))$('monitor-dashboard').hidden=true;}challenge=null;stopOtpReminder();authForms(true);localizedStatus('signedOut')})});
}
async function renderAdvancementView(){
 clearStaffWorkspace();clearStaffContact();
 if($('organizer-entry-dialog'))$('organizer-entry-dialog').hidden=true;
 if($('judge-detail'))$('judge-detail').hidden=true;
 const org=$('organizer-dashboard'),judge=$('judge-dashboard'),adv=$('advancement-dashboard'),mon=$('monitor-dashboard'),january=$('january-roster-tools'),panel=$('january-test-roster');
 if(org)org.hidden=true;
 if(judge)judge.hidden=true;
 if(mon)mon.hidden=true;
 window.GHVOrganizerMonitor?.clear();
 if(!adv||!january||!panel)return;
 const enabled=staffJudgingPolicy.mode==='all_stages_test';
 adv.hidden=!enabled;
 january.hidden=!enabled;
 if(!enabled)return;
 const l=window.GHVLocale?.lang||'zh';
 const isEn=l.startsWith('en'),isNe=l==='ne';
 const t=(zh,en,ne)=>isNe?ne:isEn?en:zh;
 const eyebrow=$('advancement-eyebrow'),title=$('advancement-page-title'),refreshBtn=$('advancement-refresh-btn');
 if(eyebrow)eyebrow.textContent=t('STEP 3 · 晉級核定與通知','STEP 3 · ADVANCEMENT & NOTIFICATIONS','चरण ३ · उत्तीर्ण पुष्टि र सूचना');
 if(title)title.textContent=t('🏆 海選晉級名單（A 區／B 區）','🏆 Audition Advancing List (Area A & B)','🏆 छनोट उत्तीर्ण सूची (क्षेत्र A र B)');
 if(refreshBtn)refreshBtn.textContent=t('重新整理名單','Refresh List','सूची ताजा गर्नुहोस्');
 const canConfirm=Array.isArray(account?.available_roles)&&account.available_roles.includes('organizer');
 if(canConfirm){
  await renderJanuaryRoster();
 }else{
  panel.replaceChildren(node('p',
   t(
    '所有評審完成評分後，系統會自動彙整最高分 Demo 與平均分，由具備主辦權限的負責人在此核定 A 區／B 區前 50 名晉級名單並寄發通知信。',
    'Once judges finish scoring, the system aggregates the highest-scoring Demo and averages. Staff with organizer permission confirm the Area A & B advancing list here.',
    'सबै निर्णायकले मूल्याङ्कन पूरा गरेपछि आयोजकले यहाँबाट क्षेत्र A र B का उत्तीर्ण सूची पुष्टि गरी इमेल पठाउनेछन्।'
   ),
   'minor'
  ));
 }
}
async function renderMonitorView(){
 clearStaffWorkspace();clearStaffContact();
 if($('organizer-entry-dialog'))$('organizer-entry-dialog').hidden=true;
 if($('judge-detail'))$('judge-detail').hidden=true;
 const org=$('organizer-dashboard'),judge=$('judge-dashboard'),adv=$('advancement-dashboard'),mon=$('monitor-dashboard');
 if(org)org.hidden=true;
 if(judge)judge.hidden=true;
 if(adv)adv.hidden=true;
 if(!mon||!canViewMonitor())return;
 if(role!=='organizer'){
  const v=await api('switch-role',{role:'organizer'});
  const updated=await api('me');
  account=updated.account||v.account;role=account.role;trackStaffSession(updated);
  applyStaffJudgingPolicy(updated);staffTabs();
 }
 if(!account||role!=='organizer')return;
 mon.hidden=false;
 const monitorActor=account.id;
 window.GHVOrganizerMonitor?.mount({api,isCurrent:()=>staffView==='monitor'&&role==='organizer'&&account?.id===monitorActor});
 window.GHVPaidServices?.mount({api,isCurrent:()=>role==='organizer'&&account?.id===monitorActor});
}
async function dashboard(){if(!account)return;if(staff){if(staffView==='monitor'&&canViewMonitor()){clearAdminRegistrations();await renderMonitorView();}else if(staffView==='advancement'&&staffJudgingPolicy.mode==='all_stages_test'){clearAdminRegistrations();await renderAdvancementView();}else if(role==='organizer')await renderOrganizer();else{clearAdminRegistrations();await renderJudge()}}else await renderMember()}
function memberCanEdit(a){
 if(a.status==='withdrawn'||a.status==='rejected')return false;
 return a.can_edit===true||a.can_edit===1||a.can_edit==='1'||
  (a.can_edit===undefined&&a.payment_status==='unpaid'&&a.status==='submitted');
}
function memberCanDelete(a){
 // Prefer the authoritative, separate backend permission. Old fixtures/servers
 // without can_delete retain the conservative legacy fallback.
 if(a.can_delete!==undefined)return a.can_delete===true||a.can_delete===1||a.can_delete==='1';
 return a.payment_status==='unpaid'&&a.status==='submitted'&&a.phase==='demo'&&memberCanEdit(a)&&!a.has_uploaded_file&&!a.has_eligibility_file&&!a.has_receipt_file&&a.approval_state!=='approved'&&!a.video_supplement_state;
}
function editLockMessage(a){
 if(a.member_withdrawn)return mt('voluntaryWithdrawnHelp');
 if(a.status==='withdrawn')return mt('entryWithdrawnHelp');
 if(a.status==='rejected')return mt('entryRejectedHelp');
 if(a.approval_state==='approved'&&a.phase==='demo'&&['submitted','under_review'].includes(a.status))return mt('editApprovedLock');
 return a.approval_state==='pending'?mt('entryPendingLockedHelp'):mt('editLockedAfterReview');
}
function supplementDeadline(a){
 const lang=window.GHVLocale?.lang||'zh';
 const locale=lang==='zh'?'zh-TW':lang==='ne'?'ne-NP':'en-NP';
 return new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kathmandu'})
  .format(new Date(a.video_supplement_deadline*1000))+' · '+mt('nepalTime');
}
function drawMemberSupplement(box,a){
 const state=a.video_supplement_state;
 if(!state)return;
 const localized=(tag,key,className,value)=>{
  const el=node(tag,value===undefined?mt(key):mt(key).replace('{value}',value),className);
  el.dataset.l=key;
  if(value!==undefined)el.dataset.lValue=value;
  return el;
 };
 box.append(localized('p',{pending:'supplementPending',expired:'supplementExpired',submitted:'supplementSubmitted'}[state],'helper-banner'));
 if(state!=='pending')return;
 const deadline=node('p',supplementDeadline(a),'minor');
 box.append(deadline,localized('p','supplementEditScope','minor'),localized('p','supplementReplaceHelp','minor'),localized('p','supplementShortLinkHint','minor'));
 const form=node('form',undefined,'form-grid');
 form.dataset.supplementForm='true';
 deadline.dataset.supplementDeadline=a.video_supplement_deadline;
 const round=node('input');round.type='hidden';round.name='round_code';round.value=a.round_code;form.append(round);
 const videoInputs=new Map();
 const positions=[1,...(a.demo_entries||[]).map((demo,index)=>demo.position??index+1).filter(position=>position>1&&position<=5)];
 for(const position of positions){
  const field=node('label',undefined,'field'),input=node('input');
  input.type='url';input.name=position===1?'demo_url':'demo_'+position+'_url';input.maxLength=1000;
  field.append(localized('span','supplementSlotLink',undefined,String(position)),input);
  form.append(field);videoInputs.set(position,input);
 }
 const textFields=[['stage_name','supplementStageName'],...(a.eligibility_basis==='age_18'?[]:[['affiliation','supplementOccupation']]),['song_title','supplementSongTitle'],['original_artist','supplementArtist']];
 for(const [name,key] of textFields){
  const label=node('label',undefined,'field'),input=node('input');
  input.name=name;input.maxLength=100;if(a[name])input.placeholder=a[name];
  label.append(localized('span',key),input);form.append(label);
 }
 const keyField=$('song-key').closest('label').cloneNode(true);
 const keySelect=keyField.querySelector('select');
 keySelect.removeAttribute('id');
 keySelect.options[0].textContent=mt('supplementKeepKey');
 keySelect.options[0].dataset.l='supplementKeepKey';
 if(a.song_key&&![...keySelect.options].some(option=>option.value===a.song_key)){
  const prior=node('option',a.song_key);prior.value=a.song_key;keySelect.append(prior);
 }
 keySelect.value=a.song_key||'';
 form.append(keyField);
 const save=localized('button','supplementSubmit','btn btn-primary');save.type='submit';
 form.append(save);
 let upload;
 if(streamSupplementEnabled&&a.round_code==='2027-01'){
  save.disabled=true;
  import('./stream-member-TEST.js?v=20261231a').then(({mountStreamMember})=>{
   if(!form.isConnected)return;
   upload=mountStreamMember(form,{supplementId:a.id});
   supplementUploads.add(upload);
   upload.configure(true,account.id,2);
  }).catch(()=>{
   if(form.isConnected)form.prepend(localized('p','supplementUploadLoadError','helper-banner'));
  })
   .finally(()=>{save.disabled=false;});
 }else if(a.round_code==='2027-01'){
  form.prepend(localized('p','supplementUploadUnavailable','helper-banner'));
 }
 const markSupplementDirty=event=>{
  const target=event.target;
  if(!target)return;
  if(target.type==='file'?target.files?.length:(target===keySelect?target.value!==(a.song_key||''):String(target.value||'').trim()))form.dataset.supplementDirty='true';
 };
 form.oninput=event=>{
  const input=event.target;
  if(input.type==='url'&&input.value){
   const matches=input.value.match(new RegExp('https:'+'//[^\\s<>"\'()]+','gi'))||[];
   if(matches.length===1&&input.value.trim()!==matches[0])input.value=matches[0].replace(/[.,!?;:)\]}，。！？、；：】》]+$/,'');
  }
  markSupplementDirty(event);
 };
 form.onchange=markSupplementDirty;
 form.onsubmit=e=>{e.preventDefault();if(save.disabled)return;run(async()=>{
  const changes={};
  for(const [name] of textFields){const value=form.elements[name].value.trim();if(value)changes[name]=value;}
  if(keySelect.value&&keySelect.value!==(a.song_key||''))changes.song_key=keySelect.value;
  if(form.dataset.streamPending==='true'){
   status(mt('supplementWaitForVideo'),true);return;
  }
  const receipts=upload?.receipts()||[];
  if(receipts.length)changes.stream_receipts=receipts;
  for(const [position,input] of videoInputs){
   if(input.disabled||!input.value.trim())continue;
   if(position===1)changes.demo_url=input.value.trim();
   else (changes.video_links??=[]).push({position,url:input.value.trim()});
  }
  if(!changes.demo_url&&!a.demo_url?.trim()&&!a.has_uploaded_file&&!receipts.some(receipt=>receipt.position===1)){
   status(mt('supplementMissingVideo'),true);return;
  }
  if(!Object.keys(changes).length){status(mt('supplementEnterChange'),true);return;}
  save.disabled=true;
  try{
   const result=await api('submit-video-supplement',{application_id:a.id,...changes});
   if(result.application_id!==a.id||result.testOnly!==true)throw Error('readback_mismatch');
   await renderMember();status(mt('supplementSubmitted'));
  }finally{save.disabled=false;}
 });};
 box.append(form);
}
const shortEntryCode=id=>{const s=String(id||'').trim();return /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s)?'GHV-'+s.slice(0,8).toUpperCase():s;};
const entryReviewKey=entry=>entry.member_withdrawn?'voluntaryWithdrawn':entry.status==='withdrawn'?'entryWithdrawn':entry.status==='rejected'?'entryRejected':entry.approval_state==='approved'?'approvalAccepted':entry.approval_state==='pending'?'approvalPending':'entryReceived';
function memberResultCopy(){
 const l=window.GHVLocale?.lang||'zh';
 const key=l==='ne'?'ne':l.startsWith('en')?'en':'zh';
 return {
  zh:{
   advShort:'🏆 已晉級 2027 區域初賽',
   notSelShort:'本梯次未入選區域初賽',
   awaitingBadge:'📋 資格審核完成 · 等待評審評分',
   awaitingTitle:'您的報名資料與影片已核准，現正進入線上海選評審階段',
   awaitingWarnTitle:'⚠️ 重要提醒：目前尚未公布晉級結果',
   awaitingWarnBody:'資格核准不代表已晉級 2/12 實體區域初賽，請勿依此狀態前往現場；評審結束後，官方將於 2 月上旬以 Email、官網「最新公告」及本頁同步通知最終結果，請靜候通知。',
   notSelBadge:'✨ 線上海選結果通知',
   notSelTitle:'感謝您參與 2027《Voice of Golden Himal》！',
   notSelBody:'本賽區線上海選評審已完成並公布前 50 名晉級名單，很遺憾您本次未能入選 2/12 實體區域初賽（無須前往初賽現場）。由衷感謝您用歌聲參與這場盛會，歡迎瀏覽最新公告名單並持續關注 Golden Himal Palace 後續活動！',
   notSelLink:'查看官方最新公告名單 →'
  },
  en:{
   advShort:'🏆 Advanced to Round 1',
   notSelShort:'Not selected for Round 1',
   awaitingBadge:'📋 Qualification Checked · Awaiting Judging',
   awaitingTitle:'Your registration and video are approved and in the judging queue',
   awaitingWarnTitle:'⚠️ Important: This is NOT a Round 1 advancement notice',
   awaitingWarnBody:'Qualification approval does not mean you have advanced to Regional Round 1 (Feb 12). Please do not travel to the venue yet; wait for the official judging results via Email, Official Announcements, and this portal in early February.',
   notSelBadge:'✨ Online Audition Result',
   notSelTitle:'Thank You for Joining Voice of Golden Himal 2027!',
   notSelBody:'Judging for your competition area is complete and the Top 50 advancing list has been announced. Unfortunately, your entry was not selected for Live Regional Round 1 (Feb 12), so no venue check-in is needed. Thank you sincerely for sharing your voice with us — please feel free to view the official announcements and stay tuned for future Golden Himal Palace events!',
   notSelLink:'View Official Announcements →'
  },
  ne:{
   advShort:'🏆 क्षेत्रीय पहिलो चरणमा छनोट',
   notSelShort:'पहिलो चरणमा छनोट नभएको',
   awaitingBadge:'📋 योग्यता जाँच पूरा · मूल्याङ्कन बाँकी',
   awaitingTitle:'तपाईंको आवेदन र भिडियो स्वीकृत भई निर्णायक मूल्याङ्कन चरणमा प्रवेश गरेको छ',
   awaitingWarnTitle:'⚠️ महत्त्वपूर्ण सूचना: यो क्षेत्रीय चरणमा छनोट भएको सूचना होइन',
   awaitingWarnBody:'योग्यता स्वीकृतिले फेब्रुअरी १२ को क्षेत्रीय पहिलो चरणमा छनोट भइसकेको जनाउँदैन। कृपया अहिले कार्यक्रम स्थलमा नआउनुहोला; फेब्रुअरी पहिलो साता इमेल, आधिकारिक घोषणा र यस पोर्टलमार्फत अन्तिम नतिजा प्रतीक्षा गर्नुहोस्।',
   notSelBadge:'✨ अनलाइन अडिसन नतिजा',
   notSelTitle:'Voice of Golden Himal 2027 मा सहभागी हुनुभएकोमा धन्यवाद!',
   notSelBody:'तपाईंको क्षेत्रको अनलाइन मूल्याङ्कन पूरा भई शीर्ष ५० छनोट सूची प्रकाशित भइसकेको छ। यसपटक तपाईं फेब्रुअरी १२ को प्रत्यक्ष क्षेत्रीय पहिलो चरणमा छनोट हुन नसक्नुभएको जानकारी गराउँछौं (कार्यक्रम स्थलमा उपस्थित हुनुपर्दैन)। तपाईंको गायन र सहभागिताका लागि हार्दिक धन्यवाद — आधिकारिक घोषणा हेर्नुहोस् र Golden Himal Palace का आगामी कार्यक्रमहरूका लागि सम्पर्कमा रहनुहोला!',
   notSelLink:'आधिकारिक घोषणा सूची हेर्नुहोस् →'
  }
 }[key];
}
function drawEntry(a,withdrawalEnabled=false){
 const box=node('article',undefined,'entry member-entry');
 const title=node('div',undefined,'member-entry-main');
 const avatar=profileImage(a.photo_url_1);
 if(avatar)title.append(avatar);
 const copy=node('div',undefined,'member-entry-copy');
 copy.append(node('strong',a.stage_name||mt('unnamedEntry')));
 copy.append(node('small',(a.song_title||'')+' · '+(a.song_language||'')));
 title.append(copy);box.append(title);
 const meta=node('div',undefined,'member-entry-meta');
 for(const item of [
  [mt('entryId'),shortEntryCode(a.id),a.id],
  [mt('categoryLabel'),a.competition_region?mt('frontlineOneGroup')+' · '+a.competition_region:mt(a.category==='university'?'university':'community')],
  [mt('windowLabel'),a.round_code]
 ]){
  const field=node('div',undefined,'member-entry-field');
  const valNode=node('strong',item[1]);if(item[2])valNode.title=item[2];
  field.append(node('span',item[0]),valNode);
  meta.append(field);
 }
 box.append(meta);
 const resCopy=memberResultCopy();
 const isAdv=Boolean(a.advanced_round1),isNotSel=Boolean(!isAdv&&a.audition_result==='not_selected');
 const pillLabel=isAdv?resCopy.advShort:isNotSel?resCopy.notSelShort:mt(entryReviewKey(a));
 const pillCls=isAdv?'pill pill-pass':isNotSel?'pill pill-neutral':('pill '+(a.approval_state==='approved'?'pill-pass':'pill-warn'));
 box.append(node('span',pillLabel,pillCls));
 if(a.approval_state||a.status==='withdrawn'||isAdv||isNotSel)box.append(node('p',pillLabel,'minor'));
 if(a.status!=='withdrawn'&&a.status!=='rejected')drawMemberSupplement(box,a);
 const actions=node('div',undefined,'inline-actions member-entry-buttons');
 if(memberCanEdit(a)){
  const edit=node('button',mt('edit'),'btn btn-primary');edit.type='button';edit.onclick=()=>showEdit(a);actions.append(edit);
 }else if(!['withdrawn','rejected'].includes(a.status)&&!a.video_supplement_state&&a.approval_state!=='approved'){
  const correction=memberNode('button','correctionAction','btn btn-soft');correction.type='button';
  correction.onclick=()=>showCorrection(a);actions.append(correction);
 }

 if(a.round_code==='2027-01')box.append(memberNode('p','januaryTestNotice','minor'));
 box.append(actions);
 if(!memberCanEdit(a)&&!a.video_supplement_state)box.append(node('p',editLockMessage(a),'minor'));
 box.append(renderSubmittedDetails(a));
 return box;
}
function memberDetailCopy(){
 const l=window.GHVLocale?.lang||'zh';
 if(l==='ne')return {
  summary:'📋 मैले पठाएका पूरा विवरण हेर्नुहोस् (खोल्न/बन्द गर्न थिच्नुहोस्)',
  songs:'गीत र भिडियो विवरण',profile:'व्यक्तिगत र सम्पर्क विवरण',
  songTitle:'गीतको नाम',artist:'मूल गायक',lang:'भाषा',key:'सुर (Key)',watch:'भिडियो खोल्नुहोस् ↗',fullscreen:'⛶ पूर्ण स्क्रिन',
  stage_name:'प्रस्तुति नाम',id:'आवेदन नम्बर',round_code:'चरण',competition_region:'प्रतियोगिता क्षेत्र',
  regionA:'क्षेत्र A · बुटवल (Butwal)',regionB:'क्षेत्र B · भरतपुर (Bharatpur)',
  full_name:'पूरा नाम (परिचयपत्रअनुसार)',contact_phone:'फोन नम्बर',contact_email:'इमेल',contact_handle:'सम्पर्क खाता (WhatsApp / Viber / LINE)',
  province:'प्रदेश',location_detail:'जिल्ला र स्थानीय तह',location_basis:'योग्यता आधार',
  city:'सहर',street_address:'ठेगाना',educational_background:'शैक्षिक पृष्ठभूमि',affiliation:'विद्यालय / पेशा',
  short_description:'संक्षिप्त परिचय',musical_training:'संगीत शिक्षा / अनुभव',gender:'लिङ्ग',
  receiptTitle:'✅ तपाईंको आवेदन प्राप्त भयो',
  receiptBody:'आयोजकले आवेदन प्राप्त गरेका छन्। भिडियो जाँच बाँकी छ। समीक्षा नतिजा (स्वीकृति वा सुधार सूचना) तपाईंको इमेलमा स्वतः पठाइनेछ। तलबाट सबै विवरण जुनसुकै बेला हेर्न सक्नुहुन्छ।',
  receiptId:'आवेदन नम्बर:',receiptStatus:'हालको अवस्था:'
 };
 if(l.startsWith('en'))return {
  summary:'📋 My full submitted application details (tap to expand / collapse)',
  songs:'Songs & videos submitted',profile:'Personal & contact details',
  songTitle:'Song title',artist:'Original artist',lang:'Language',key:'Key',watch:'Open video ↗',fullscreen:'⛶ Fullscreen',
  stage_name:'Performance name',id:'Application ID',round_code:'Audition window',competition_region:'Competition area',
  regionA:'Area A · Butwal',regionB:'Area B · Bharatpur',
  full_name:'Legal full name',contact_phone:'Phone number',contact_email:'Email',contact_handle:'Messaging handle (WhatsApp / Viber / LINE)',
  province:'Province',location_detail:'District & municipality',location_basis:'Eligibility basis',
  city:'City',street_address:'Street address',educational_background:'Educational background',affiliation:'School / occupation',
  short_description:'Short description',musical_training:'Musical training',gender:'Gender',
  receiptTitle:'✅ Application received',
  receiptBody:'The organizer has received your application. Video review is still required. Review results (approval or correction notice) will be sent automatically to your email. You can review everything you submitted below anytime.',
  receiptId:'Application ID:',receiptStatus:'Current status:'
 };
 return {
  summary:'📋 我已送出的完整報名資料（點此展開／收合）',
  songs:'參賽歌曲與影片（可直接點擊播放）',profile:'個人與聯絡資料',
  songTitle:'歌曲名稱',artist:'原唱',lang:'歌曲語言',key:'調性',watch:'開啟外部連結 ↗',fullscreen:'⛶ 全螢幕',
  stage_name:'演出名稱',id:'報名編號',round_code:'報名梯次',competition_region:'參賽賽區',
  regionA:'A 區 · 布德沃爾（Butwal）',regionB:'B 區 · 婆羅多布爾（Bharatpur）',
  full_name:'真實姓名（與身分證一致）',contact_phone:'聯絡電話',contact_email:'聯絡 Email',contact_handle:'常用聯絡帳號（WhatsApp／Viber／LINE）',
  province:'居住省份',location_detail:'縣與市鎮',location_basis:'資格關聯',
  city:'城市',street_address:'地址',educational_background:'學歷背景',affiliation:'學校／職業',
  short_description:'個人簡介',musical_training:'學音樂／唱歌經驗',gender:'性別',
  receiptTitle:'✅ 已確認收到您的報名資料',
  receiptBody:'主辦方已收到報名資料，影片仍須由主辦方確認；審核結果（核准／補件通知）會自動寄送到您的 Email，您也可以隨時在下方直接播放確認自己的影片與資料。',
  receiptId:'報名編號：',receiptStatus:'目前狀態：'
 };
}
function renderSubmittedDetails(a){
 const c=memberDetailCopy();
 const colon=(window.GHVLocale?.lang||'zh').startsWith('zh')?'：':': ';
 const details=node('details',undefined,'member-submitted-details');
 details.open=true;
 details.append(node('summary',c.summary));
 const songsGroup=node('section',undefined,'member-submitted-group');
 songsGroup.append(node('h4',c.songs));
 const songsGrid=node('div',undefined,'member-submitted-songs-grid');
 const videos=Array.isArray(a.demo_entries)&&a.demo_entries.length?a.demo_entries:[{song_title:a.song_title,original_artist:a.original_artist,song_language:a.song_language,demo_url:a.demo_url}];
 videos.forEach((v,idx)=>{
  const card=node('div',undefined,'member-submitted-song');
  const head=node('div',undefined,'member-submitted-song-head');
  const title=node('strong','Demo '+(idx+1)+' · '+(v.song_title||''));
  const parts=[v.original_artist?c.artist+colon+v.original_artist:'',v.song_language?c.lang+colon+v.song_language:'',idx===0&&a.song_key?c.key+colon+a.song_key:''].filter(Boolean).join(' · ');
  head.append(title);
  if(parts)head.append(node('span',parts,'minor'));
  card.append(head);
  const link=safeLink(v.demo_url);
  if(link){
   const playerWrap=node('div',undefined,'member-mini-player');
   const frameWrap=node('div',undefined,'member-mini-frame-wrap');
   const fsBtn=node('button',c.fullscreen,'btn btn-soft member-mini-fs');
   fsBtn.type='button';
   fsBtn.onclick=()=>{
    const target=frameWrap.querySelector('iframe')||frameWrap;
    (target.requestFullscreen||target.webkitRequestFullscreen||frameWrap.requestFullscreen)?.call(target);
   };
   const mountMini=(src,sandbox)=>{
    const frame=document.createElement('iframe');
    frame.className='member-mini-frame';
    frame.loading='lazy';
    frame.allow='encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    if(sandbox)frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
    frame.title='Demo '+(idx+1)+' · '+(v.song_title||'');
    frame.src=src;
    frameWrap.replaceChildren(frame);
    playerWrap.append(frameWrap,fsBtn);
   };
   const parsed=new URL(link,location.origin);
   if(parsed.origin===location.origin&&parsed.pathname==='/api/e2e/stream-playback-test'){
    parsed.searchParams.set('embed','1');
    mountMini(parsed.pathname+parsed.search,false);
   }else{
    import('./video-platforms.js?v=20261231c').then(({videoPreview})=>{
     const spec=videoPreview(link);
     if(spec?.src){mountMini(spec.src,true);}
     else{
      const anchor=node('a',c.watch,'small-link');anchor.href=link;anchor.target='_blank';anchor.rel='noopener noreferrer';
      playerWrap.append(anchor);
     }
    }).catch(()=>{
     const anchor=node('a',c.watch,'small-link');anchor.href=link;anchor.target='_blank';anchor.rel='noopener noreferrer';
     playerWrap.append(anchor);
    });
   }
   card.append(playerWrap);
  }
  songsGrid.append(card);
 });
 songsGroup.append(songsGrid);
 details.append(songsGroup);
 const profileGroup=node('section',undefined,'member-submitted-group');
 profileGroup.append(node('h4',c.profile));
 const dl=node('dl',undefined,'member-submitted-dl');
 const regionLabel=a.competition_region==='A'?c.regionA:a.competition_region==='B'?c.regionB:a.competition_region;
 const pairs=[
  ['stage_name',a.stage_name],['id',shortEntryCode(a.id)],['round_code',a.round_code],['competition_region',regionLabel],
  ['full_name',a.full_name],['contact_phone',a.contact_phone],['contact_email',a.contact_email],['contact_handle',a.contact_handle],
  ['province',a.province],['location_detail',a.location_detail],['location_basis',a.location_basis],
  ['city',a.city],['street_address',a.street_address],['educational_background',a.educational_background],
  ['affiliation',a.affiliation],['short_description',a.short_description],['musical_training',a.musical_training],['gender',a.gender]
 ];
 for(const [key,val] of pairs){
  if(val===null||val===undefined||String(val).trim()==='')continue;
  const row=node('div',undefined,'member-submitted-row');
  const dd=node('dd',String(val).trim());
  if(key==='id')dd.title=a.id;
  row.append(node('dt',c[key]||key),dd);
  dl.append(row);
 }
 profileGroup.append(dl);
 details.append(profileGroup);
 return details;
}
function showEntryConfirmation(id,needsCheck){
 const panel=$('member-panel');
 if(!panel||panel.hidden)return;
 const l=window.GHVLocale?.lang||'zh';
 const [title,body,check,details]=l==='ne'?
  ['आवेदन पेश भयो','आवेदन नम्बर सुरक्षित राख्नुहोस्। समीक्षा वा सुधारका लागि इमेल हेर्नुहोस्। फेरि पेश गर्नु पर्दैन।','भिडियो पुष्टि हुन बाँकी छ। फेरि अपलोड नगर्नुहोस्। आवेदन नम्बर राखेर आयोजकलाई सम्पर्क गर्नुहोस्।','मेरो आवेदन हेर्नुहोस्']:
  l.startsWith('zh')?
  ['報名已送出','請保存報名編號，無須重複送出。報名仍待審核，請留意 Email 的審核或補件通知。','系統已建立報名編號，但還無法確認影片。請勿重複上傳，請至我的報名查看影片，若仍無法播放，請提供編號聯絡主辦方。','查看我的報名']:
  ['Application submitted','Save your application ID. No need to submit again. Check your email for review results or correction requests.','Your entry was saved, but the video could not be verified. Do not upload again. Check your entry and contact the organizer with your ID if it will not play.','View my entry'];
 $('entry-confirmation')?.remove();
 const card=node('section',undefined,'entry-confirmation');
 card.id='entry-confirmation';card.tabIndex=-1;card.setAttribute('aria-labelledby','entry-confirmation-title');
 const heading=node('h2',title);heading.id='entry-confirmation-title';
 const codeEl=node('strong',shortEntryCode(id));codeEl.title=id;
 const button=node('button',details,'btn btn-primary');button.type='button';
 button.onclick=()=>{card.remove();document.querySelector('.member-home')?.scrollIntoView({block:'start'})};
 card.append(node('span',needsCheck?'!':'✓'),heading,node('p',memberDetailCopy().receiptId),codeEl,node('p',needsCheck?check:body),button);
 panel.prepend(card);
 requestAnimationFrame(()=>{if(card.isConnected){card.focus({preventScroll:true});card.scrollIntoView({block:'start'})}});
}
async function renderMember(prefetched=null){
 const holder=$('entries'),editSlot=$('member-edit-panel');
 clearSupplementUploads();
 holder.replaceChildren();
 if(editSlot){editSlot.replaceChildren();editSlot.hidden=true;}
 const v=prefetched||await api('applications'),rows=Array.isArray(v.applications)?v.applications:[];
 if(v.organizer_reentry_enabled)for(const row of rows)row.organizer_reentry_enabled=true;
 const hasEntries=rows.length>0,first=rows[0];
 const proofBox=$('eligibility-private-upload'),proofBtn=$('eligibility-upload-submit');
 if(proofBox){
  const target=rows.find(row=>row.phase==='demo'&&row.status==='submitted'&&row.payment_status==='unpaid'&&!row.has_eligibility_file);
  proofBox.hidden=!eligibilityUploadEnabled||!target;
  if(proofBtn)proofBtn.dataset.applicationId=target?.id||'';
 }

 const hasPendingSupplement=rows.some(row=>row.video_supplement_state==='pending');
 const tools=$('member-account-tools');if(tools)tools.hidden=!hasEntries||hasPendingSupplement;
 const manageEdit=$('member-manage-edit'),manageNote=$('member-manage-note');
 const editable=rows.find(memberCanEdit),correctable=rows.find(row=>!['withdrawn','rejected'].includes(row.status)&&!row.video_supplement_state&&row.approval_state!=='approved');
 const approvedEntry=rows.find(row=>row.approval_state==='approved');
 if(manageEdit){
  manageEdit.hidden=!editable&&!correctable;
  manageEdit.disabled=!editable&&!correctable;
  manageEdit.dataset.l=editable?'accountEdit':'entryCorrectionAction';
  manageEdit.textContent=mt(manageEdit.dataset.l);
  manageEdit.onclick=editable?()=>showEdit(editable):correctable?()=>showCorrection(correctable):null;
 }
 if(manageNote){
  const l=window.GHVLocale?.lang||'zh';
  const langKey=l==='ne'?'ne':l.startsWith('en')?'en':'zh';
  const notSelMsg={
   zh:'🙏 本賽區線上海選評審已結束，感謝您的熱情參與！如有疑問請來信 goldenhimalpalace@gmail.com。',
   en:'🙏 Online audition judging for your area is complete. Thank you for joining! For questions, email goldenhimalpalace@gmail.com.',
   ne:'🙏 तपाईंको क्षेत्रको अनलाइन मूल्याङ्कन समाप्त भएको छ। सहभागिताका लागि धन्यवाद! प्रश्न भए goldenhimalpalace@gmail.com मा इमेल गर्नुहोस्।'
  }[langKey];
  const approvedMsg={
   zh:'📋 您的資格審核已完成，作品已進入評審評分階段（尚未公布晉級結果），目前無需修改資料；如有緊急更正需求，請來信 goldenhimalpalace@gmail.com。',
   en:'📋 Your qualification check is complete and your entry is locked in the judging queue (advancement results are not announced yet). For urgent corrections, email goldenhimalpalace@gmail.com.',
   ne:'📋 तपाईंको योग्यता जाँच पूरा भई आवेदन निर्णायक मूल्याङ्कन सूचीमा छ (अझै छनोट नतिजा प्रकाशित भएको छैन)। अत्यावश्यक संशोधनका लागि goldenhimalpalace@gmail.com मा इमेल गर्नुहोस्।'
  }[langKey];
  manageNote.textContent=editable?mt('accountEditable'):first?.audition_result==='not_selected'?notSelMsg:approvedEntry?approvedMsg:hasEntries?editLockMessage(correctable||first):'';
 }
 const close=$('member-manage-close');if(close)close.hidden=true;
 const erase=$('member-manage-delete');if(erase){erase.disabled=true;erase.hidden=true;}

 // The API must explicitly open the later TEST round; a January entry alone is not permission.
 const secondAudition=hasEntries&&v.next_audition_round==='2027-04';
 const callout=$('new-application-callout'),form=$('application-details');
 if(callout){
  callout.hidden=hasEntries&&!secondAudition;
  for(const [element,key] of [[$('new-application-title'),secondAudition?'secondAuditionTitle':'ready'],[$('start-application')?.querySelector('[data-l]'),secondAudition?'secondAuditionStart':'goToForm']]){
   if(element){element.dataset.l=key;element.textContent=mt(key);}
  }
  callout.querySelector('[data-l="startHelp"]').hidden=secondAudition;
  $('second-audition-help').hidden=!secondAudition;
 }
 if(form)form.hidden=hasEntries&&!secondAudition;
 const fields=$('application-form')?.elements;
 if(fields){
  for(const option of fields.round_code.options){
   if(option.value==='2027-04'){option.hidden=!secondAudition;option.disabled=!secondAudition;}
   else option.disabled=secondAudition;
  }
  for(const option of fields.category.options)option.disabled=secondAudition&&option.value!==first.category;
  if(secondAudition){
   fields.round_code.value='2027-04';fields.category.value=first.category;
   fields.category.dispatchEvent(new Event('change'));
  }
 }
 $('member-welcome').hidden=!hasEntries;
 $('member-entry-overview').hidden=!hasEntries;
 $('member-state-grid').hidden=!hasEntries;
 $('member-primary-actions').hidden=!hasEntries;
 $('member-official-boundary').hidden=!hasEntries;
 $('member-dashboard-help').hidden=hasEntries;
 const resCopy=memberResultCopy();
 const receipt=$('member-receipt-banner');
 if(receipt){
  const showReceipt=Boolean(hasEntries&&first&&!first.member_withdrawn&&first.status!=='withdrawn');
  const isAdv=Boolean(showReceipt&&first.advanced_round1);
  const isNotSel=Boolean(showReceipt&&!isAdv&&first.audition_result==='not_selected');
  const isAwaiting=Boolean(showReceipt&&!isAdv&&!isNotSel&&first.approval_state==='approved'&&first.status!=='rejected');
  receipt.hidden=!showReceipt;
  receipt.classList.toggle('is-advanced',isAdv);
  receipt.classList.toggle('is-not-selected',isNotSel);
  receipt.classList.toggle('is-awaiting-judging',isAwaiting);
  if(showReceipt){
   const rc=memberDetailCopy();
   const idSpan=node('span',shortEntryCode(first.id),'member-receipt-id');idSpan.title=first.id;
   const idLine=node('p');idLine.append(document.createTextNode(rc.receiptId+' '),idSpan);
   if(isAdv){
    const l=window.GHVLocale?.lang||'zh';
    const isNe=l==='ne',isEn=l.startsWith('en');
    const reg=first.advanced_region||first.competition_region||'A';
    const area=isNe?(reg==='B'?'क्षेत्र B · भरतपुर (Bharatpur)':'क्षेत्र A · बुटवल (Butwal)'):isEn?(reg==='B'?'Area B · Bharatpur':'Area A · Butwal'):(reg==='B'?'B 區 · 婆羅多布爾（Bharatpur）':'A 區 · 布德沃爾（Butwal）');
    const badge=node('span',isNe?'🏆 क्षेत्रीय पहिलो चरणमा छनोट':isEn?'🏆 Advanced to Regional Round 1':'🏆 恭喜晉級 2027 區域初賽', 'member-advance-badge');
    const title=node('strong',isNe?'बधाई छ! तपाईं २०२७ क्षेत्रीय पहिलो चरण (Round 1) मा प्रवेश गर्नुभएको छ':isEn?'Congratulations! You Advanced to Live Regional Round 1 (2027)':'恭喜您通過線上海選，正式晉級 2027 實體區域初賽！');
    const ul=node('ul',undefined,'member-advance-list');
    const items=isNe?[
     `प्रतियोगिता क्षेत्र: ${area}`,
     'प्रस्तावित मिति: २०२७ फेब्रुअरी १२ (नेपाल समय; ठ्याक्कै समय र स्थान इमेलबाट सूचित गरिनेछ)',
     '९० सेकेन्ड एकल गायन · पूर्णतः निःशुल्क · आधिकारिक T-shirt र NPR 10,000 भोजन भौचर (सर्त आयोजकअनुसार)',
     'दर्ता जाँचका लागि मान्य परिचयपत्रको मूल प्रति अनिवार्य ल्याउनुहोला'
    ]:isEn?[
     `Competition Area: ${area}`,
     'Planned Date: February 12, 2027 (Nepal time; exact venue & check-in time will be emailed)',
     '90s live solo · 100% FREE entry · Official Golden Himal Palace T-shirt + planned NPR 10,000 dining voucher (terms TBA)',
     'Bring your original valid ID (national ID, birth certificate, student ID, or work ID) to check in'
    ]:[
     `參賽賽區：${area}`,
     '預定日期：2027 年 2 月 12 日（尼泊爾時間；確切報到時間與場地另行公告）',
     '比賽方式與福利：現場 90 秒獨唱・全程免費・贈官方紀念 T-shirt 乙件（另規劃 NPR 10,000 餐飲折抵券，辦法以主辦公告為準）',
     '現場報到必備：有效身分證明文件正本（身分證、出生證明、學生證或工作證擇一）'
    ];
    items.forEach(txt=>ul.append(node('li',txt)));
    receipt.replaceChildren(badge,title,idLine,ul);
   }else if(isNotSel){
    const badge=node('span',resCopy.notSelBadge,'member-status-badge is-not-selected');
    const title=node('strong',resCopy.notSelTitle);
    const body=node('p',resCopy.notSelBody);
    const link=node('a',resCopy.notSelLink,'member-status-link');link.href='./announcements.html';
    receipt.replaceChildren(badge,title,body,idLine,link);
   }else if(isAwaiting){
    const badge=node('span',resCopy.awaitingBadge,'member-status-badge is-awaiting');
    const title=node('strong',resCopy.awaitingTitle);
    const warnBox=node('div',undefined,'member-status-callout');
    warnBox.append(node('strong',resCopy.awaitingWarnTitle),node('p',resCopy.awaitingWarnBody));
    const stateLine=node('p',rc.receiptStatus+' '+mt(entryReviewKey(first)));
    receipt.replaceChildren(badge,title,warnBox,idLine,stateLine);
   }else{
    const stateLine=node('p',rc.receiptStatus+' '+mt(entryReviewKey(first)));
    receipt.replaceChildren(node('strong',rc.receiptTitle),node('p',rc.receiptBody),idLine,stateLine);
   }
  }else receipt.replaceChildren();
 }
 const heading=document.querySelector('.page-heading'),intro=document.querySelector('.page-intro'),steps=document.querySelector('.steps');
 if(heading){heading.dataset.l=hasEntries?'dashboard':'memberTitle';heading.textContent=mt(heading.dataset.l);}
 if(intro)intro.hidden=true;
 if(steps)steps.hidden=true;
 if(!hasEntries)holder.append(node('p',mt('noEntries'),'minor'));
 if(hasEntries){
  $('member-welcome-name').textContent=first.stage_name||mt('unnamedEntry');
  $('member-welcome-meta').textContent=(first.competition_region?mt('frontlineOneGroup')+' · '+first.competition_region:mt(first.category==='university'?'university':'community'))+' · '+first.round_code;
  const avatar=$('member-hero-avatar');avatar.replaceChildren();
  avatar.append(profileImage(first.photo_url_1)||node('span','✦'));
  $('member-state-data').textContent=mt('dataSaved');
  $('member-state-payment').textContent=first.advanced_round1?resCopy.advShort:first.audition_result==='not_selected'?resCopy.notSelShort:mt(entryReviewKey(first));
  $('member-quick-edit').hidden=!memberCanEdit(first);
  $('member-quick-edit').onclick=()=>showEdit(first);
  const editReason=$('member-edit-lock-reason');
  editReason.hidden=memberCanEdit(first);
  editReason.textContent=editReason.hidden?'':editLockMessage(first);
  const video=$('member-view-video'),link=safeLink(first.demo_url);
  video.hidden=!link;if(link)video.href=link;else video.removeAttribute('href');
  $('member-show-details').onclick=()=>document.getElementById('member-entry-overview').scrollIntoView({behavior:'smooth',block:'start'});
  for(const a of rows)holder.append(drawEntry(a,v.member_withdrawal_enabled===true));
 }else{
  $('member-hero-avatar').replaceChildren();
  $('member-quick-edit').onclick=null;
  $('member-edit-lock-reason').hidden=true;
 }
 const done=$('test-completion');
 if(done){
  const l=window.GHVLocale?.lang||'zh';
  const advDone=l==='ne'?'🏆 बधाई छ! क्षेत्रीय पहिलो चरणमा छनोट':l.startsWith('en')?'🏆 Advanced to Regional Round 1':'🏆 恭喜晉級 2027 區域初賽';
  done.hidden=!first?.approval_state&&!first?.advanced_round1&&first?.audition_result!=='not_selected';
  done.textContent=first?.advanced_round1?advDone:first?.audition_result==='not_selected'?resCopy.notSelShort:(first?.approval_state?mt(entryReviewKey(first)):'');
 }
 $('step-login')?.classList.add('active');
 $('step-apply')?.classList.toggle('active',hasEntries);
 $('step-checkout')?.classList.toggle('active',hasEntries);
 return rows;
}
async function showCorrection(a){
 const usesLegacyAffiliation=a.eligibility_basis!=='age_18';
 const holder=$('member-edit-panel');if(!holder)return;
 holder.hidden=false;holder.replaceChildren();
 const box=node('div',undefined,'member-edit-box');box.dataset.editing='true';
 box.append(memberNode('h3','correctionTitle'),
  memberNode('p',usesLegacyAffiliation?'correctionHelp':'correctionAgeHelp','minor'));
 holder.append(box);holder.scrollIntoView({block:'start',behavior:'smooth'});
 let current;
 try{current=await api('member-corrections')}
 catch(e){status(friendlyError(e),true);return;}
 if(!current.enabled){
  box.append(memberNode('p','correctionUnavailable','feedback error'));
  return;
 }
 const prior=(current.requests||[]).find(x=>x.application_id===a.id&&x.state==='pending');
 if(prior){
  box.append(memberNode('p','correctionPending','notice',prior.id));
  return;
 }
 const form=node('form',undefined,'form-grid');
 for(const [name,caption,value,max] of [
  ['stage_name','correctionName',a.stage_name,60],
  ...(usesLegacyAffiliation?[['affiliation','correctionAffiliation',a.affiliation,100]]:[]),
  ['reason','correctionReason','',400]
 ]){
  const label=node('label',undefined,'field full'),input=name==='reason'?node('textarea'):node('input');
  input.name=name;input.required=true;input.maxLength=max;
  if(name==='reason')input.minLength=8;else input.value=value||'';
  label.append(memberNode('span',caption),input);form.append(label);
 }
 const buttons=node('div',undefined,'form-actions full');
 const submit=memberNode('button','correctionSubmit','btn btn-primary');submit.type='submit';
 const cancel=memberNode('button','cancel','btn btn-soft');cancel.type='button';cancel.onclick=()=>{holder.replaceChildren();holder.hidden=true;};
 buttons.append(submit,cancel);form.append(buttons);
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{
  const v=formValues(form);
  const result=await api('request-member-correction',{application_id:a.id,...v});
  if(!result.request?.id||result.request?.state!=='pending'||result.testOnly!==true)throw Error('readback_mismatch');
  const check=await api('member-corrections');
  if(!(check.requests||[]).some(x=>x.id===result.request.id&&x.state==='pending'))throw Error('readback_mismatch');
  await renderMember();localizedStatus('correctionSuccess',false,result.request.id);
 });});
 box.append(form);form.querySelector('input')?.focus({preventScroll:true});
}
function showEdit(a){
 if(!memberCanEdit(a)){status(editLockMessage(a),true);return;}
 const holder=$('member-edit-panel');holder.replaceChildren();holder.hidden=false;
 const box=node('div',undefined,'member-edit-box');box.dataset.editing='true';
 const heading=node('h3',mt('editHeader'));heading.dataset.l='editHeader';
 const guidance=node('p',mt('editGuidance'),'minor');guidance.dataset.l='editGuidance';
 box.append(heading,guidance);
 const form=node('form',undefined,'form-grid');
 const locationsEnabled=!$('entrant-location-detail').hidden;
 const fields=[
  ['stage_name','stageName'],['song_title','songTitle'],
  ['original_artist','artist'],['song_language','songLang'],['demo_url','videoUrl'],
  ...(a.eligibility_basis!=='age_18'&&a.affiliation?[['affiliation','occupation']]:[]),...(a.song_key?[['song_key','songKey']]:[]),
  ...(locationsEnabled?[['province','province'],['location_basis','basis'],['location_detail','locationDetail']]:[]),
  ...(museFormEnabled?[['full_name','museFullName'],['contact_phone','musePhone'],['contact_email','museEmail'],['contact_handle','museContact'],['city','museCity'],['street_address','museStreet'],['educational_background',a.eligibility_basis==='age_18'?'mergedEducation':'museEducation'],['short_description','museDescription'],['musical_training','museTraining']]:[]),
  ...(profileEnabled?[['gender','profileGender'],['photo_url_1','profileMainPhoto'],['photo_url_2','profilePhoto2'],['photo_url_3','profilePhoto3']]:[])
 ];
 for(const [name,key] of fields){
  const lab=node('label',undefined,'field'),label=node('span',mt(key));label.dataset.l=key;
  let input;
  if(name==='gender'){
   input=node('select');
   const options=[['','profileGenderNone'],['male','profileMale'],['female','profileFemale'],['other','profileOther'],['prefer_not_say','profilePreferNot']];
   for(const [value,textKey] of options){const opt=node('option',mt(textKey));opt.value=value;input.append(opt);}
  }else if(['song_language','province','location_basis'].includes(name)){
   input=$('application-form').elements[name].cloneNode(true);input.removeAttribute('id');
  }else{
   input=['educational_background','short_description','musical_training'].includes(name)?node('textarea'):node('input');
   if(name==='demo_url'||name.startsWith('photo_url_'))input.type='url';
   if(name==='contact_email'){input.type='email';if(a.organizer_reentry_enabled){input.readOnly=true;input.title=mt('registrationEmailLocked')}}
   if(name==='contact_phone')input.type='tel';
   input.maxLength={"full_name":120,"contact_phone":32,"contact_email":180,"contact_handle":160,"city":100,"street_address":160,"educational_background":400,"short_description":500,"musical_training":400}[name]||(name==='demo_url'?1000:name.startsWith('photo_url_')?600:name==='location_detail'?120:100);
  }
  input.name=name;input.value=a[name]||'';
  input.required=!['gender','photo_url_1','photo_url_2','photo_url_3','contact_handle','educational_background','short_description','musical_training','city','street_address','location_detail','song_key'].includes(name);
  lab.append(label,input);
  if(name==='song_language')selectSongLanguage(input,a[name]);
  if(name==='demo_url')lab.classList.add('full');
  form.append(lab);
 }
 const editDemoCards=[];
 if(fiveDemoEnabled&&(!fiveDemoJanuaryOnly||a.round_code==='2027-01')){
  const series=node('fieldset',undefined,'full demo-edit-series');
  const heading=node('legend',mt('demoMultiTitle'));series.append(heading);
  const note=node('p',mt('demoMultiRules'),'minor');series.append(note);
  const saved=Array.isArray(a.demo_entries)&&a.demo_entries.length?a.demo_entries:[{demo_url:a.demo_url,song_title:a.song_title,original_artist:a.original_artist,song_language:a.song_language}];
  for(let slot=2;slot<=5;slot++){
   const old=saved[slot-1]||{},card=node('section',undefined,'demo-edit-card');
   card.dataset.demoSlot=String(slot);card.hidden=slot>saved.length;
   card.append(memberNode('h4','demoNumber',undefined,slot));
   const group=node('div',undefined,'demo-extra-grid');
   for(const [name,key,max] of [['song_title','songTitle',100],['original_artist','artist',100],['song_language','songLang',30],['demo_url','videoUrl',1000]]){
    const label=node('label',undefined,'field');label.append(node('span',mt(key)));
    let input;
    if(name==='song_language'){
     input=$('application-form').elements.song_language.cloneNode(true);input.removeAttribute('id');
    }else{
     input=node('input');input.maxLength=max;
     if(name==='demo_url')input.type='url';
    }
    input.name='demo_edit_'+slot+'_'+name;input.value=old[name]||'';
    input.required=!card.hidden;input.disabled=card.hidden;
    label.append(input);
    if(name==='song_language')selectSongLanguage(input,old[name]);
    group.append(label);
   }
   card.append(group);
   const remove=node('button',mt('demoRemove'),'btn btn-soft');remove.type='button';
   remove.onclick=()=>{
    for(const c of editDemoCards.filter(c=>Number(c.dataset.demoSlot)>=slot)){
     c.hidden=true;
     for(const input of c.querySelectorAll('input,select')){input.value='';input.required=false;input.disabled=true;}
    }
    syncEditAdd();
   };
   card.append(remove);series.append(card);editDemoCards.push(card);
  }
  const add=node('button',mt('demoAdd'),'btn btn-soft');add.type='button';
  function syncEditAdd(){add.disabled=editDemoCards.every(c=>!c.hidden)}
  add.onclick=()=>{
   const card=editDemoCards.find(c=>c.hidden);if(!card)return;
   card.hidden=false;for(const input of card.querySelectorAll('input,select')){input.disabled=false;input.required=true;}
   card.querySelectorAll('select[name$="_song_language"]').forEach(select=>select._syncOtherLanguage?.());
   syncEditAdd();card.querySelector('input')?.focus({preventScroll:true});
  };
  syncEditAdd();series.append(add);form.append(series);
 }
 if(profileEnabled){
  const consent=node('label',undefined,'check full'),check=node('input');
  check.type='checkbox';check.name='profile_consent';check.required=true;
  consent.append(check,node('span',mt('profileConsent')));
  form.append(consent);
 }
 const buttons=node('div',undefined,'form-actions full');
 const save=node('button',mt('saveChanges'),'btn btn-primary');save.type='submit';save.dataset.l='saveChanges';
 const cancel=node('button',mt('cancel'),'btn btn-soft');cancel.type='button';cancel.dataset.l='cancel';
 cancel.onclick=()=>{holder.replaceChildren();holder.hidden=true;};
 buttons.append(save,cancel);form.append(buttons);
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{
  const payload={application_id:a.id,locale:window.GHVLocale?.lang||'en',...formValues(form)};
  payload.song_language=songLanguageValue(form.querySelector('[name="song_language"]'));
  let verifiedDemoEntries=null;
  if(fiveDemoEnabled&&(!fiveDemoJanuaryOnly||a.round_code==='2027-01')){
   verifiedDemoEntries=[{
    song_title:String(payload.song_title||'').trim(),
    original_artist:String(payload.original_artist||'').trim(),
    song_language:songLanguageValue(form.querySelector('[name="song_language"]')),
    demo_url:String(payload.demo_url||'').trim()
   }];
   for(const card of editDemoCards.filter(c=>!c.hidden)){
    const slot=card.dataset.demoSlot;
    verifiedDemoEntries.push(Object.fromEntries(['song_title','original_artist','song_language','demo_url']
      .map(k=>[k,k==='song_language' ?songLanguageValue(card.querySelector('[name="demo_edit_'+slot+'_song_language"]')):String(payload['demo_edit_'+slot+'_'+k]||'').trim()])));
   }
   for(const key of Object.keys(payload))if(key.startsWith('demo_edit_'))delete payload[key];
   payload.demo_entries=verifiedDemoEntries;
  }
  if(profileEnabled)payload.profile_consent=form.querySelector('[name=profile_consent]')?.checked===true;
  await api('update-application',payload);
  const check=await api('applications');
  const saved=(check.applications||[]).find(row=>row.id===a.id);
  const names=fields.map(([name])=>name);
  if(!saved||names.some(key=>{
   const entered=String(payload[key]??'').trim();
   // The server trims text and stores accepted photo URLs in their canonical form.
   const expected=entered&&key.startsWith('photo_url_')?new URL(entered).href:entered;
   return String(saved[key]??'')!==expected;
  }))throw Error('readback_mismatch');
  if(verifiedDemoEntries){
   if(!Array.isArray(saved.demo_entries)||saved.demo_entries.length!==verifiedDemoEntries.length)throw Error('readback_mismatch');
   for(let i=0;i<verifiedDemoEntries.length;i++)
    for(const k of ['song_title','original_artist','song_language','demo_url'])
     if(saved.demo_entries[i][k]!==verifiedDemoEntries[i][k])throw Error('readback_mismatch');
  }
  await renderMember();status(mt('savedChanges'));
 })});
 box.append(form);holder.append(box);
 holder.scrollIntoView({block:'start',behavior:'smooth'});
 form.querySelector('input')?.focus({preventScroll:true});
}
function makeRosterPager(target,page,totalPages,onPage){
 target.replaceChildren();
 if(totalPages<=1)return;
 const previous=node('button',sw('上一頁'),'btn btn-soft');previous.type='button';previous.disabled=page<=1;
 previous.onclick=()=>onPage(page-1);
 const next=node('button',sw('下一頁'),'btn btn-soft');next.type='button';next.disabled=page>=totalPages;
 next.onclick=()=>onPage(page+1);
 const label=node('span',page+' / '+totalPages,'minor');
 target.append(previous,label,next);
}
function scoredByJudge(a){
 if(a.per_video_scoring&&Array.isArray(a.demo_entries)&&a.demo_entries.length){
  return a.demo_entries.every(work=>Boolean(work.my_score));
 }
 const phase=a.phase||'demo';
 const first=phase==='demo'?a.demo_technique:a.live_technique;
 return first!==null&&first!==undefined;
}
const sw=key=>window.GHVStaffLocale?.(key)||key;
function staffWorks(entry){
 if(Array.isArray(entry.demo_entries)&&entry.demo_entries.length)return entry.demo_entries;
 return entry.song_title||entry.demo_url?[{position:1,song_title:entry.song_title,original_artist:entry.original_artist,song_language:entry.song_language,demo_url:entry.demo_url}]:[];
}
function staffGroup(entry){
 const group=sw(entry.frontline_2027||['2027-01','2027-04'].includes(entry.round_code)?'單一組別':entry.category==='university'?'大學組':entry.category==='community'?'舊制社會組':entry.category||'尚未提供');
 return group+(['A','B'].includes(entry.competition_region)?' · '+entry.competition_region+' '+(entry.competition_region==='A'?'Lumbini':'Bagmati'):'');
}
function staffShortId(entry){
 const id=String(entry.id||'');
 return id.length>16?id.slice(0,5)+'…'+id.slice(-6):id;
}
function staffButton(label,className,action){
 const button=node('button',label,className);
 button.type='button';button.onclick=action;
 return button;
}
function staffStep(label,subtitle,action){
 const button=staffButton(undefined,'organizer-step-button',action);
 button.append(node('strong',label));
 if(subtitle)button.append(node('span',subtitle,'minor'));
 const arrow=node('span','›','organizer-step-arrow');
 arrow.setAttribute('aria-hidden','true');button.append(arrow);
 return button;
}
function staffField(label,value){
 const row=node('div',undefined,'organizer-record-field');
 row.append(node('dt',sw(label)),node('dd',value===null||value===undefined||value===''?sw('尚未提供'):String(value)));
 return row;
}
function staffSong(container,work,index,length){
 const split=node('div',undefined,'staff-song-split');
 const metaCol=node('div',undefined,'staff-song-meta');
 const fields=node('dl',undefined,'organizer-record-fields');
 fields.append(staffField('歌曲',work.song_title),staffField('原唱',work.original_artist),staffField('歌曲語言',work.song_language));
 metaCol.append(node('p',index+' / '+length,'minor'),fields);
 split.append(metaCol);
 const url=safeLink(work.demo_url);
 if(url){
  const staffLang=document.documentElement.lang.split('-')[0];
  const stage=node('div',undefined,'staff-video-stage');
  const frameWrap=node('div',undefined,'staff-video-frame-wrap');
  const mountFrame=(src,sandbox)=>{
   const frame=document.createElement('iframe');
   frame.className='staff-video-frame';
   frame.loading='lazy';
   frame.allow='encrypted-media; picture-in-picture; fullscreen';
   frame.allowFullscreen=true;
   frame.referrerPolicy='strict-origin-when-cross-origin';
   if(sandbox)frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
   frame.title=(work.song_title||'Demo '+index)+' video';
   frame.src=src;
   frameWrap.replaceChildren(frame);
   stage.hidden=false;
  };
  stage.hidden=true;
  stage.append(frameWrap);
  const toolbar=node('div',undefined,'staff-video-toolbar');
  const fsBtn=node('button',{zh:'⛶ 全螢幕',en:'⛶ Fullscreen',ne:'⛶ पूर्ण स्क्रिन'}[staffLang]||'⛶ Fullscreen','btn btn-primary staff-video-fs');
  fsBtn.type='button';
  fsBtn.onclick=()=>{
   const target=frameWrap.querySelector('iframe')||frameWrap;
   (target.requestFullscreen||target.webkitRequestFullscreen||frameWrap.requestFullscreen)?.call(target);
  };
  const link=node('a',sw('觀看影片 ↗'),'btn btn-soft organizer-record-watch');
  link.href=url;link.target='_blank';link.rel='noopener noreferrer';
  toolbar.append(fsBtn,link);
  stage.append(toolbar);
  split.append(stage);
  const parsed=new URL(link.href,location.origin);
  if(parsed.origin===location.origin&&parsed.pathname==='/api/e2e/stream-playback-test'){
   parsed.searchParams.set('embed','1');
   mountFrame(parsed.pathname+parsed.search,false);
  }else{
   import('./video-platforms.js?v=20261231c').then(({videoPreview})=>{
    const spec=videoPreview(link.href);
    if(spec?.src){mountFrame(spec.src,true);}
    else{stage.hidden=false;frameWrap.hidden=true;fsBtn.hidden=true;}
   }).catch(()=>{stage.hidden=false;frameWrap.hidden=true;fsBtn.hidden=true;});
  }
  const check={zh:'核准前請確認畫面、聲音及歌曲相符。',en:'Before approval, check the picture, sound and song.',ne:'स्वीकृत गर्नुअघि दृश्य, आवाज र गीत जाँच्नुहोस्।'};
  metaCol.append(node('p',parsed.hostname+' · '+(check[staffLang]||check.en),'minor'));
 }
 container.append(split);
}
let staffScope=0,staffRoute=null;
const staffListPages={organizer:1,reviewer:1};
function clearStaffWorkspace(){
 staffRoute?.dispose();staffRoute=null;
}
function createStaffWorkspace(staffRole,list,workspace,content,render){
 clearStaffWorkspace();
 const scope=++staffScope;
 let scroll=0,trigger=null;
 function state(){
  const route=history.state?.ghvStaff;
  return route?.scope===scope?route:null;
 }
 function save(route,method){
  history[method]({...history.state,ghvStaff:route},'');
 }
 function display({focus=true}={}){
  if(!account||role!==staffRole)return;
  render.cleanup?.();
  const route=state(),visible=Boolean(route?.id);
  workspace.hidden=!visible;list.hidden=visible;content.replaceChildren();
  document.body.classList.toggle('staff-record-open',visible);
  if(visible){
   render(route);
   if(focus){content.focus({preventScroll:true});workspace.scrollIntoView({block:'start'});}
  }else if(focus){
   const button=trigger?.isConnected?trigger:Array.from(list.querySelectorAll('[data-application-id]')).find(item=>item.dataset.applicationId===trigger?.dataset.applicationId);
   window.scrollTo(0,scroll);button?.focus({preventScroll:true});
  }
 }
 function open(entry,button){
  scroll=window.scrollY;trigger=button;
  save({scope,id:entry.id,view:'overview',depth:1},'pushState');
  display();
 }
 function go(view,detail){
  const previous=state();
  if(!previous?.id)return;
  save({scope,id:previous.id,view,detail,depth:previous.depth+1},'pushState');
  display();
 }
 const back=()=>{if(state()?.id)history.back()};
 const close=()=>{if(state()?.depth)history.go(-state().depth)};
 const restore=()=>display();
 window.addEventListener('popstate',restore);
 save({scope,depth:0},'replaceState');
 workspace.hidden=true;list.hidden=false;
 staffRoute={
  state,open,go,back,close,display,
  replace(view,detail){const route=state();if(route?.id){save({...route,view,detail},'replaceState');display()}},
  switchEntry(entry){const route=state();if(route?.id&&entry?.id){save({...route,id:entry.id,view:'overview',detail:undefined},'replaceState');display()}},
  dispose(){
   window.removeEventListener('popstate',restore);
   render.cleanup?.();content.replaceChildren();workspace.hidden=true;list.hidden=false;
   document.body.classList.remove('staff-record-open');
   if(state())save(null,'replaceState');
  }
 };
 return staffRoute;
}


async function renderJanuaryRoster(){
 if(staffJudgingPolicy.mode!=='all_stages_test')return;
 const panel=$('january-test-roster');
 const l=window.GHVLocale?.lang||'zh';
 const isEn=l.startsWith('en'),isNe=l==='ne';
 const t=(zh,en,ne)=>isNe?ne:isEn?en:zh;
 const data=await api('january-test-roster');
 panel.replaceChildren();
 panel.append(
  node('p',t(
   '評完分後，勾選要進入「2/12 區域初賽」的選手並按下送出；系統會鎖定名單，並自動寄出錄取通知信（含免費參賽、官方 T-shirt 與現場證件報到說明）。',
   'Check the contestants advancing to Regional Round 1 (Feb 12) and click Confirm. The system locks the list and automatically emails each advancing singer.',
   'क्षेत्रीय पहिलो चरण (फेब्रुअरी १२) मा जाने सहभागीमा चिन्ह लगाई पुष्टि गर्नुहोस्; प्रणालीले स्वतः इमेल सूचना पठाउनेछ।'
  ),'minor advancement-intro')
 );
 const grid=node('div',undefined,'advancement-grid');
 for(const region of data.regions||[]){
  const card=node('section',undefined,'advancement-card');
  const regionName=region.region==='A'?t('A 區 · 布德沃爾（Butwal）','Area A · Butwal','क्षेत्र A · बुटवल'):t('B 區 · 婆羅多布爾（Bharatpur）','Area B · Bharatpur','क्षेत्र B · भरतपुर');
  const head=node('div',undefined,'advancement-head');
  const titleWrap=node('div');
  titleWrap.append(node('h3',regionName));
  if(region.seats)titleWrap.append(node('p',t(`名額上限：${region.seats} 名`,`Quota: up to ${region.seats}`,`कोटा: बढीमा ${region.seats}`),'minor'));
  const statusPill=node('span',
   region.published_at?t('✅ 已確認並通知','✅ Confirmed','✅ पुष्टि भयो'):(region.ranked?.length?t(`已評分 ${region.ranked.length} 位`,`${region.ranked.length} scored`,`${region.ranked.length} मूल्याङ्कन भयो`):t('尚未有評分','No scores yet','अङ्क छैन')),
   'pill '+(region.published_at?'pill-pass':region.ranked?.length?'pill-pass':'pill-warn')
  );
  head.append(titleWrap,statusPill);
  card.append(head);

  const rows=region.selected||region.ranked||[];
  const checkboxes=[];
  if(rows.length){
   const list=node('div',undefined,'advancement-list');
   const seats=Number(region.seats||50);
   rows.forEach((row,idx)=>{
    const item=node(region.published_at?'div':'label',undefined,'advancement-row'+(region.published_at?'':' is-checkable'));
    if(!region.published_at){
     const cb=document.createElement('input');
     cb.type='checkbox';
     cb.className='advancement-check';
     cb.value=row.application_id;
     cb.checked=idx<seats;
     checkboxes.push(cb);
     item.append(cb);
    }else{
     item.append(node('span','#'+(idx+1),'advancement-rank'));
    }
    const info=node('div',undefined,'advancement-info');
    info.append(node('strong',(region.published_at?'':`#${idx+1} `)+(row.stage_name||sw('選手'))));
    info.append(node('span',`Demo ${row.position} · ${row.average} ${t('分','pts','अङ्क')}`+(row.withdrawn?' · '+sw('已棄權'):''),'minor'));
    const badge=node('span',
     region.published_at?t('已晉級初賽','Advanced','उत्तीर्ण'):`${row.average} ${t('分','pts','अङ्क')}`,
     'advancement-badge is-pass'
    );
    item.append(info,badge);
    list.append(item);
   });
   card.append(list);
  }else{
   card.append(node('p',t('評完分後，選手會自動出現在這裡供勾選晉級。','Scored contestants will appear here automatically for selection.','अङ्क दिएपछि सहभागीहरू यहाँ स्वतः देखिनेछन्।'),'minor'));
  }

  if(!region.published_at&&region.incomplete?.length){
   card.append(node('p',t(`尚有 ${region.incomplete.length} 位選手未評分。`,`${region.incomplete.length} contestant(s) not scored yet.`,`${region.incomplete.length} जनाको मूल्याङ्कन बाँकी छ।`),'minor'));
  }

  if(!region.published_at&&rows.length){
   const splitNote=node('p',undefined,'minor advancement-split-note');
   const submit=node('button','','btn btn-primary advancement-submit');
   submit.type='button';
   const syncBtn=()=>{
    const picked=checkboxes.filter(cb=>cb.checked).length;
    const unpicked=Math.max(0,checkboxes.length-picked);
    submit.disabled=picked===0;
    submit.textContent=t(`確認勾選晉級並寄發通知信（已選 ${picked} 位）`,`Confirm & Email Selected (${picked})`,`छानिएका ${picked} जनालाई पुष्टि र इमेल पठाउनुहोस्`);
    splitNote.textContent=t(
     `將晉級 ${picked} 位（自動寄發錄取通知信＋公開於最新公告）｜未勾選 ${unpicked} 位（會員專區將自動更新為禮貌感謝與未入選通知，不佔用額外寄信額度）。`,
     `${picked} selected (auto-emailed + published on Official Announcements) · ${unpicked} unselected (Singer Portal automatically shows a polite thank-you / not-selected result; zero extra email quota used).`,
     `${picked} जना छानिएका (स्वतः इमेल र आधिकारिक घोषणामा प्रकाशित) · ${unpicked} जना नछानिएका (गायक पोर्टलमा स्वतः धन्यवाद / छनोट नभएको सन्देश देखिनेछ; अतिरिक्त इमेल कोटा लाग्दैन)।`
    );
   };
   checkboxes.forEach(cb=>cb.addEventListener('change',syncBtn));
   syncBtn();
   submit.onclick=()=>{
    const ids=checkboxes.filter(cb=>cb.checked).map(cb=>cb.value);
    if(!ids.length)return;
    const unpicked=Math.max(0,checkboxes.length-ids.length);
    const msg=t(
     `確定讓這 ${ids.length} 位選手晉級 ${region.region} 區初賽並立即寄出錄取通知信（含 2/12 初賽、官方 T-shirt 與報到須知）？未勾選的 ${unpicked} 位選手將在會員專區自動看到「未入選」感謝通知（不另發信）。確認後該區海選名單將鎖定。`,
     `Confirm ${ids.length} advancing contestant(s) for Area ${region.region} Round 1 and email them immediately? The ${unpicked} unselected contestant(s) will automatically see a polite thank-you / not-selected notice in their Singer Portal (no email sent).`,
     `यी ${ids.length} जनालाई क्षेत्र ${region.region} को पहिलो चरणमा पुष्टि गरी इमेल पठाउने हो? बाँकी ${unpicked} जनाले गायक पोर्टलमा स्वतः धन्यवाद सूचना देख्नेछन् (इमेल पठाइने छैन)।`
    );
    if(confirm(msg))run(async()=>{
     const res=await api('january-test-roster',{region:region.region,selected_ids:ids,send_email:true});
     const sent=res?.email_summary?.sent||0,skipped=res?.email_summary?.skipped||0,reason=res?.email_summary?.reason||'';
     status(t(
      `✅ 已確認 ${region.region} 區晉級名單（${ids.length} 位），已寄出 ${sent} 封錄取通知信${skipped?`（略過 ${skipped} 封${reason?'：'+reason:''}）`:''}。`,
      `✅ Area ${region.region} confirmed (${ids.length} advancing, ${sent} emails sent${skipped?`, ${skipped} skipped${reason?': '+reason:''}`:''}).`,
      `✅ क्षेत्र ${region.region} पुष्टि भयो (${ids.length} जना, ${sent} इमेल पठाइयो)।`
     ),sent===0&&ids.length>0);
     await renderJanuaryRoster();
    });
   };
   card.append(splitNote,submit);
  }
  if(region.published_at){
   card.append(node('p',t(
    '本區晉級名單已確認；未入選選手的「會員專區」會自動顯示禮貌感謝與未入選通知（不佔用額外寄信額度）。',
    'This area roster is confirmed. Non-advancing contestants automatically see a polite thank-you / not-selected notice in their Singer Portal (no extra email quota used).',
    'यो क्षेत्रको सूची पुष्टि भइसकेको छ। छनोट नभएका प्रतियोगीको गायक पोर्टलमा स्वतः धन्यवाद / छनोट नभएको सन्देश देखिनेछ।'
   ),'minor advancement-split-note'));
  }
  if(region.published_at&&Array.isArray(region.unconfirmed_ranked)&&region.unconfirmed_ranked.length){
   card.append(node('p',t('測試模式 · 新評分選手（可直接追加晉級並寄信）','Test mode · Newly scored contestants','परीक्षण मोड · नयाँ मूल्याङ्कन गरिएका सहभागी'),'minor'));
   const extraList=node('div',undefined,'advancement-list');
   const extraCbs=[];
   region.unconfirmed_ranked.forEach((row,idx)=>{
    const item=node('label',undefined,'advancement-row is-checkable');
    const cb=document.createElement('input');
    cb.type='checkbox';
    cb.className='advancement-check';
    cb.value=row.application_id;
    cb.checked=true;
    extraCbs.push(cb);
    item.append(cb);
    const info=node('div',undefined,'advancement-info');
    info.append(node('strong',`+${idx+1} `+(row.stage_name||sw('選手'))));
    info.append(node('span',`Demo ${row.position} · ${row.average} ${t('分','pts','अङ्क')}`,'minor'));
    item.append(info,node('span',`${row.average} ${t('分','pts','अङ्क')}`,'advancement-badge is-pass'));
    extraList.append(item);
   });
   card.append(extraList);
   const addBtn=node('button','','btn btn-primary advancement-submit');
   addBtn.type='button';
   const syncAdd=()=>{
    const picked=extraCbs.filter(cb=>cb.checked).length;
    addBtn.disabled=picked===0;
    addBtn.textContent=t(`追加確認晉級並寄發通知信（已選 ${picked} 位）`,`Add & Email Selected (${picked})`,`थप ${picked} जनालाई पुष्टि र इमेल पठाउनुहोस्`);
   };
   extraCbs.forEach(cb=>cb.addEventListener('change',syncAdd));
   syncAdd();
   addBtn.onclick=()=>{
    const ids=extraCbs.filter(cb=>cb.checked).map(cb=>cb.value);
    if(!ids.length)return;
    const msg=t(
     `確定追加這 ${ids.length} 位選手晉級 ${region.region} 區初賽，並立即寄出錄取通知信？`,
     `Add these ${ids.length} contestant(s) to Area ${region.region} Round 1 and email them immediately?`,
     `यी ${ids.length} जनालाई क्षेत्र ${region.region} मा थप गरी इमेल पठाउने हो?`
    );
    if(confirm(msg))run(async()=>{
     const res=await api('january-test-roster',{region:region.region,selected_ids:ids,send_email:true});
     const sent=res?.email_summary?.sent||0,skipped=res?.email_summary?.skipped||0,reason=res?.email_summary?.reason||'';
     status(t(
      `✅ 已追加 ${ids.length} 位選手晉級 ${region.region} 區，已寄出 ${sent} 封錄取通知信${skipped?`（略過 ${skipped} 封${reason?'：'+reason:''}）`:''}。`,
      `✅ Added ${ids.length} to Area ${region.region} (${sent} emails sent${skipped?`, ${skipped} skipped${reason?': '+reason:''}`:''}).`,
      `✅ क्षेत्र ${region.region} मा ${ids.length} जना थप गरियो (${sent} इमेल पठाइयो)।`
     ),sent===0&&ids.length>0);
     await renderJanuaryRoster();
    });
   };
   card.append(addBtn);
  }
  grid.append(card);
 }
 panel.append(grid);
}
const registrationStates={active:'有效',disabled:'已停用',deleted:'資源回收桶 · 可還原'};
const registrationActions={search:'查詢',audit_read:'查看操作紀錄',edit:'修改報名資料',disable:'停用報名',delete:'移至回收區',restore:'復原報名'};
const auditResults={success:'成功',conflict:'資料已更新或狀態不符',protected:'評分或晉級保護',missing:'找不到資料',invalid:'資料格式錯誤',failed:'暫時無法處理',denied:'權限拒絕'};
function clearAdminRegistrations(){
 staffBulk?.clear();staffManageBatchPick=null;staffManageReload=null;staffManageSetView=null;staffManageRelocalize=null;
 const panel=$('organizer-admin-registrations');
 if(!panel)return;
 panel.hidden=true;panel.open=false;panel.ontoggle=null;
 $('admin-registration-search').reset();
 for(const id of ['admin-registration-results','admin-registration-list','admin-registration-pager'])$(id).replaceChildren();
}
let staffManageNavigate=null,staffManageCard=null,staffManageChanged=null,staffManageBatchPick=null,staffManageReload=null,staffManageSetView=null,staffManageRelocalize=null,staffBulk=null;
function showAdminRegistrations(enabled){
 const panel=$('organizer-admin-registrations');
 if(!panel||!enabled){clearAdminRegistrations();return;}
 panel.hidden=false;
 const form=$('admin-registration-search'),list=$('admin-registration-list'),pager=$('admin-registration-pager');
 const stateFilter=form.elements.namedItem('state'),selectAll=$('admin-select-page'),
  count=$('admin-selected-count'),actionButton=$('admin-selected-action'),
  purgeSelectedButton=$('admin-selected-purge'),
  clearButton=$('admin-clear-selection'),hint=$('admin-recycle-hint');
 let offset=0,rows=[],selected=new Set(),searchGeneration=0;
 const currentTab=$('admin-current-tab'),trashTab=$('admin-trash-tab');
 function isTrash(){return stateFilter.value==='deleted'}
 function selectable(row){return (isTrash()?row.state==='deleted':row.state!=='deleted')}
 function syncSelected(){
  const allowed=rows.filter(selectable),checked=allowed.filter(row=>selected.has(row.id)).length;
  count.textContent=sw('已選')+' '+checked+' '+sw('筆');
  selectAll.checked=allowed.length>0&&checked===allowed.length;
  selectAll.indeterminate=checked>0&&checked<allowed.length;selectAll.disabled=!allowed.length;
  currentTab.setAttribute('aria-pressed',String(!isTrash()));trashTab.setAttribute('aria-pressed',String(isTrash()));
  actionButton.disabled=!checked;
  actionButton.textContent=sw(isTrash()?'還原所選':'移到資源回收桶')+' '+checked+' '+sw('筆');
  if(purgeSelectedButton){
   purgeSelectedButton.hidden=!isTrash();
   purgeSelectedButton.disabled=!checked;
   purgeSelectedButton.textContent=sw('🗑️ 永久刪除所選')+' '+checked+' '+sw('筆');
  }
  hint.textContent=isTrash()
   ?sw('可勾選選手還原，或按「永久刪除所選」直接刪除資料與影片，讓該 Email 立即重新報名。')
   :sw('只整理你勾選的選手；即使已評分或晉級，仍可移到回收桶並還原。成績與歷史會保留。');
 }
 if(purgeSelectedButton){
  purgeSelectedButton.onclick=()=>{
   const ids=rows.filter(r=>selectable(r)&&selected.has(r.id)).map(r=>r.id);
   if(!ids.length)return;
   if(!confirm(sw('確定要永久刪除所選')+' '+ids.length+' '+sw('筆選手資料、帳號與 Cloudflare 影片嗎？刪除後無法還原，該 Email 可立即重新報名。')))return;
   run(async()=>{
    const res=await api('organizer-registration-purge',{ids});
    status(sw('已永久刪除')+' '+(res.purged||0)+' '+sw('筆資料與影片。'));
    await search();
    if(staffManageChanged)await staffManageChanged();
   });
  };
 }
 async function search(){
  const generation=++searchGeneration;
  const query=new URLSearchParams({...formValues(form),offset:String(offset)});
  rows=[];selected.clear();list.replaceChildren();pager.replaceChildren();syncSelected();
  $('admin-registration-results').textContent=sw('正在讀取…');
  let data;
  try{data=await api('organizer-registrations?'+query)}catch(error){if(generation===searchGeneration)$('admin-registration-results').textContent=sw('無法讀取資料，請稍後重試。');throw error;}
  if(generation!==searchGeneration||!account||role!=='organizer'||panel.hidden)return;
  rows=data.registrations||[];selected.clear();list.replaceChildren();pager.replaceChildren();
  $('admin-registration-results').textContent=rows.length?sw('本頁')+' '+rows.length+' '+sw('筆')+' · '+sw('每頁最多25筆'):sw(isTrash()?'資源回收桶目前沒有資料。':'沒有符合條件的資料。');
  if(isTrash()&&rows.length){
   const purgeAllBtn=node('button',sw('🗑️ 清空資源回收桶（永久刪除全部資料與影片）'),'btn btn-danger-outline');purgeAllBtn.type='button';
   purgeAllBtn.style.marginBottom='10px';
   purgeAllBtn.onclick=()=>{
    if(!confirm(sw('確定要永久刪除資源回收桶內的全部選手資料、帳號與 Cloudflare 影片嗎？刪除後無法還原，該 Email 可立即重新報名。')))return;
    run(async()=>{
     const res=await api('organizer-registration-purge',{all:true});
     status(sw('已永久刪除')+' '+(res.purged||0)+' '+sw('筆資料與影片。'));
     await search();
     if(staffManageChanged)await staffManageChanged();
    });
   };
   list.append(purgeAllBtn);
  }
  for(const registration of rows)list.append(card(registration));
  syncSelected();
  for(const [to,label] of [[offset>0?offset-25:null,'上一頁'],[data.next_offset,'下一頁']]){
   if(to===null)continue;
   const button=node('button',sw(label),'btn btn-soft');button.type='button';
   button.onclick=()=>run(async()=>{offset=to;await search()});pager.append(button);
  }
 }
 selectAll.onchange=()=>{
  for(const row of rows.filter(selectable)){if(selectAll.checked)selected.add(row.id);else selected.delete(row.id)}
  list.querySelectorAll('input[data-admin-select-id]').forEach(input=>{input.checked=selected.has(input.dataset.adminSelectId)});
  syncSelected();
 };
 clearButton.onclick=()=>{
  selected.clear();list.querySelectorAll('input[data-admin-select-id]').forEach(input=>{input.checked=false});
  syncSelected();
 };
 actionButton.onclick=()=>{
  const ids=rows.filter(row=>selected.has(row.id)&&selectable(row)).map(row=>row.id);
  if(ids.length&&staffManageBatchPick)staffManageBatchPick(ids,isTrash()?'restore':'delete');
 };
 staffManageReload=search;
 staffManageSetView=(value)=>{stateFilter.value=value;form.elements.namedItem('q').value='';offset=0;rows=[];selected.clear();list.replaceChildren();pager.replaceChildren();syncSelected();};
 currentTab.onclick=()=>{staffManageSetView('available');run(search)};
 trashTab.onclick=()=>{staffManageSetView('deleted');run(search)};
 staffManageRelocalize=()=>{list.replaceChildren(...rows.map(row=>card(row)));syncSelected();};
 stateFilter.onchange=()=>{offset=0;run(search)};

 async function mutate(row,action,fields={}){
  try{
   const result=await api('organizer-registration-action',{id:row.id,action,version:row.version,updated_at:row.updated_at,...fields});
   if(!result.audit_id||result.registration?.id!==row.id)throw Error('admin_registration_readback_unavailable');
   await staffManageChanged?.();
   await search();
   staffManageNavigate?.({...row,...result.registration},true);
   status(sw('已更新')+' '+sw(registrationActions[action]));
  }catch(error){
   if(error.message==='admin_registration_conflict'||error.message==='admin_registration_protected')await search();
   throw error;
  }
 }
 function card(row,expanded=false){
  if(!expanded){
   const wrapper=node('div',undefined,'admin-select-row');
   const label=node('label',undefined,'admin-row-checkbox'),input=node('input');
   input.type='checkbox';input.dataset.adminSelectId=row.id;
   input.disabled=!selectable(row);input.checked=selected.has(row.id);
   input.setAttribute('aria-label',sw('選取')+' '+row.stage_name);
   input.onchange=()=>{if(input.checked)selected.add(row.id);else selected.delete(row.id);syncSelected()};
   label.append(input);
   const button=staffButton(undefined,'roster-entry roster-action',()=>staffManageNavigate?.(row));
   const text=node('span',undefined,'roster-entry-text');
   text.append(node('strong',row.stage_name),node('span',row.id+' · '+sw(row.member_withdrawn?'選手自行棄權':registrationStates[row.state]),'minor'));
   if(row.protected)text.append(node('span',sw('已有評分或晉級；仍可移到資源回收桶（可還原）'),'minor'));
   button.append(text,node('span',sw('查看選手')+' ›'));
   wrapper.append(label,button);return wrapper;
  }
  const item=node('article',undefined,'roster-entry');
  const info=node('div',undefined,'roster-entry-text');
  info.append(node('strong',row.stage_name),node('p',row.id+' · '+sw(row.member_withdrawn?'選手自行棄權':registrationStates[row.state]),'minor'));
  if(row.protected)info.append(node('p',sw('已有評分或晉級。內容已鎖定不可編輯，但仍可移到資源回收桶（可還原）。'),'minor'));
  if(!row.member_withdrawn&&!row.protected&&row.state==='active'){
   const edit=node('details');edit.append(node('summary',sw(registrationActions.edit)));
   const fields=node('form');
   for(const [name,label] of [['stage_name','演出名稱／藝名'],...(row.uses_legacy_affiliation===0?[]:[['affiliation','學校／職業']])]){
    const wrapper=node('label',sw(label),'field'),input=node('input');
    input.name=name;input.required=true;input.maxLength=120;input.value=row[name];
    wrapper.append(input);fields.append(wrapper);
   }
   const save=node('button',sw('儲存修改'),'btn btn-primary');save.type='submit';fields.append(save);
   fields.onsubmit=event=>{event.preventDefault();run(()=>mutate(row,'edit',formValues(fields)))};
   edit.append(fields);info.append(edit);
  }
  const side=node('div',undefined,'roster-entry-side');
  {
   const locked=Boolean(row.member_withdrawn||row.protected);
   const base=row.state==='active'?['disable','delete']:row.state==='disabled'?['delete','restore']:['restore'];
   for(const action of locked?base.filter(a=>a==='delete'||a==='restore'):base){
    const button=node('button',sw(registrationActions[action]),'btn btn-soft');button.type='button';
    button.onclick=()=>{
     const lockNote=action==='restore'
      ?'此選手已有評分、晉級或自行棄權紀錄；確認還原到主要名單？'
      :'此選手已有評分、晉級或自行棄權紀錄；仍會移到資源回收桶，可還原。';
     if(confirm(sw('確認這項操作？')+' '+sw(registrationActions[action])+(locked?'\n'+sw(lockNote):'')))run(()=>mutate(row,action,locked?{force:true}:{}));
    };
    side.append(button);
   }
   if(row.state==='deleted'){
    const purgeBtn=node('button',sw('🗑️ 永久刪除這筆'),'btn btn-danger-outline');purgeBtn.type='button';
    purgeBtn.onclick=()=>{
     if(!confirm(sw('確定永久刪除這位選手的所有資料、帳號與 Cloudflare 影片？刪除後無法還原，該 Email 可立即重新報名。')))return;
     run(async()=>{
      await api('organizer-registration-purge',{id:row.id});
      status(sw('已永久刪除這筆資料與影片。'));
      if(staffManageChanged)await staffManageChanged();else await search();
     });
    };
    side.append(purgeBtn);
   }
  }
  const history=node('details'),events=node('ol');
  history.append(node('summary',sw('操作紀錄')),events);
  history.ontoggle=()=>{
   if(!history.open)return;
   run(async()=>{
    const result=await api('organizer-registration-audit?id='+encodeURIComponent(row.id));
    events.replaceChildren();
    for(const event of result.events){
     const date=new Intl.DateTimeFormat('zh-TW',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Kathmandu'}).format(new Date(event.occurred_at*1000));
     const change=Object.keys(event.diff||{}).map(key=>({stage_name:'選手姓名',affiliation:'學校／職業',state:'報名狀態',status:'流程狀態'})[key]).filter(Boolean);
     events.append(node('li',[date,sw(registrationActions[event.action]),sw(auditResults[event.result]),event.actor_id,change.join('、')].filter(Boolean).join(' · ')));
    }
    if(!result.events.length)events.append(node('li',sw('目前沒有操作紀錄。')));
   });
  };
  info.append(history);item.append(info,side);return item;
 }
 staffManageCard=row=>card(row,true);
 panel.ontoggle=()=>{if(panel.open&&!list.childElementCount)run(search)};
 form.onsubmit=event=>{event.preventDefault();offset=0;run(search)};
 syncSelected();
}

function organizerState(entry){
 if(entry.status==='rejected')return '未通過';
 if(entry.video_supplement_state==='expired')return '補件已逾期';
 if(entry.video_supplement_state==='pending')return '待補件';
 return entry.approval_state==='approved'?'已核准':entry.approval_state==='pending'?'待審核':'待核對';
}
const contactViews={
 identity:['真實姓名',{full_name:'真實姓名'}],
 contact:['聯絡方式',{contact_phone:'電話',contact_email:'電子郵件',contact_handle:'常用聯絡帳號'}],
 address:['地址',{city:'城市',street_address:'街道／Tol 地址'}],
 background:['學歷與背景',{educational_background:'教育背景',short_description:'簡介',musical_training:'音樂訓練'}]
};
const organizerReviewLabels={pending:'待審核',supplement:'待補件',expired:'補件已逾期',approved:'已核准',rejected:'未通過',unverified:'待核對'};
function paintOrganizerOverview(overview){
 const {total,status:counts,regions}=overview||{};
 for(const [id,value] of [['pending-count',total],...Object.keys(organizerReviewLabels).map(key=>['organizer-'+key+'-count',counts?.[key]])]){
  $(id).textContent=String(value??'—');
 }
 $('organizer-unverified-stat').hidden=!counts?.unverified;
 $('organizer-rejected-stat').hidden=!counts?.rejected;
 $('organizer-overview-error').hidden=Boolean(overview);
 $('organizer-chart-panel').hidden=!overview;
 if(!overview)return;
 const locale=window.GHVLocale?.lang||'zh';
 const number=new Intl.NumberFormat({zh:'zh-TW',en:'en',ne:'ne-NP'}[locale]);
 const ring=$('organizer-review-ring'),legend=$('organizer-review-legend');
 $('organizer-review-total').textContent=number.format(total);
 const segments=[];
 let processed=0;
 legend.replaceChildren();
 for(const [key,label] of Object.entries(organizerReviewLabels)){
  const value=counts[key]??0,pct=total?value/total*100:0;
  if(value>0){
   segments.push(`var(--review-${key}) ${processed/total*100}% ${(processed+value)/total*100}%`);
   processed+=value;
  }
  const row=node('div');
  row.dataset.reviewState=key;
  if(['unverified','rejected'].includes(key)&&!value)row.hidden=true;
  row.append(node('dt',sw(label)),node('dd',number.format(value)+' · '+number.format(Math.round(pct))+'%'));
  legend.append(row);
 }
 ring.style.setProperty('--review-chart',segments.length?'conic-gradient('+segments.join(',')+')':'var(--chart-track)');
 const bars=$('organizer-region-bars');
 bars.replaceChildren();
 for(const [key,label] of Object.entries({A:translations[locale].journeyRegionA,B:translations[locale].journeyRegionB,other:sw('未指定賽區')})){
  const row=node('div',undefined,'organizer-region-row');
  row.dataset.region=key;
  const caption=node('div');
  caption.append(node('span',label),node('strong',number.format(regions[key])));
  const bar=node('progress');
  bar.value=regions[key];bar.max=total||1;bar.setAttribute('aria-label',label);
  row.append(caption,bar);bars.append(row);
 }
}
const STREAM_DIAG={
 zh:{title:'🔧 影片上傳查修與未送出草稿（客服排查用，平常免看）',hint:'平常審片請直接看上方「選手名冊」。只有選手反映「傳了影片卻沒看到」或「卡在轉碼」時，才需點開這裡查未送出的草稿或按「同步最新狀態」。',scopeLabel:'篩選範圍',scopeActive:'有效與待處理（預設）',scopeIssues:'僅看異常或待確認',scopeAll:'全部（含已刪除草稿）',searchLabel:'搜尋選手、歌曲或編號',searchPlaceholder:'輸入選手姓名、曲目或編號',load:'重新整理',watch:'▶ 觀看影片',sync:'同步最新狀態',syncing:'同步中…',synced:'已同步',openEntry:'開啟選手資料',deletedNote:'檔案已刪除，無法播放',draftOnly:'尚未送出報名草稿',submitted:'已送出報名',unnamedDraft:'未送出報名草稿',demo:'Demo',secUnit:'秒',page:'第 {n} 頁',summary:'有效 {ready} · 待確認／異常 {issues} · 已刪除草稿 {deleted}',summaryHidden:'（已刪除草稿預設隱藏）',emptyActive:'目前沒有有效或待處理的影片上傳紀錄（如要查看舊測試紀錄，請切換為「全部」）。',empty:'目前沒有符合條件的影片紀錄。',error:'暫時無法讀取影片紀錄。',prev:'上一頁',next:'下一頁',entryUploadsTitle:'此選手的影片上傳與規格紀錄',entryUploadsEmpty:'此選手目前沒有透過站內直傳的影片紀錄（可能使用外部連結）。',received:'已完整接收',unconfirmed:'尚未確認',unknown:'尚未確認',ready:'已完成轉碼',pending:'待確認',invalid:'不符合規定',valid:'符合規定',removed:'已刪除',failed:'處理失敗',check_required:'尚未向 Cloudflare 同步最新結果',provider_unavailable:'影片服務暫時無法查詢',video_missing:'找不到影片，請主辦方核對',privacy_unverified:'影片安全驗證未通過',processing_failed:'影片轉碼失敗，請更換影片',processingState:'正在處理影片',duration_unknown:'片長尚未確認',too_short:'影片不足 60 秒，請更換影片',source_too_long:'原始影片超過 10 分鐘',trim_required:'影片超過 90 秒，請裁剪至 60–90 秒',clip_invalid:'裁剪影片驗證未通過',qualified:'符合 60–90 秒規格',short_accepted:'已收件（片長不足 60 秒・可正常播放，必要時可通知補件）',long_accepted:'已收件（片長超過 90 秒・可正常播放，必要時可通知補件）',verification_failed:'影片未通過系統驗證',verification_pending:'已接收，尚待完成報名驗證',deleted:'影片已刪除，無法播放',delete_pending:'刪除結果待確認'},
 en:{title:'Video upload & eligibility records (by contestant)',hint:'Review and play submitted entries directly from the Contestant Roster above. This collapsible tool groups uploads and drafts by contestant and hides deleted drafts by default.',scopeLabel:'Filter',scopeActive:'Active & pending (default)',scopeIssues:'Issues or pending only',scopeAll:'All (including deleted drafts)',searchLabel:'Search contestant, song, or ID',searchPlaceholder:'Stage name, song, or ID',load:'Refresh',watch:'▶ Watch video',sync:'Sync live status',syncing:'Syncing…',synced:'Synced',openEntry:'Open contestant',deletedNote:'File deleted; playback unavailable',draftOnly:'Unsubmitted draft',submitted:'Submitted entry',unnamedDraft:'Unsubmitted draft',demo:'Demo',secUnit:'s',page:'Page {n}',summary:'Ready {ready} · Pending/Issues {issues} · Deleted drafts {deleted}',summaryHidden:'(deleted drafts hidden by default)',emptyActive:'No active or pending upload records. Switch filter to "All" to view deleted test drafts.',empty:'No matching video records.',error:'Video records unavailable.',prev:'Previous',next:'Next',entryUploadsTitle:'This contestant’s upload & eligibility records',entryUploadsEmpty:'No direct-upload video records for this contestant (may have used an external link).',received:'Received',unconfirmed:'Unconfirmed',unknown:'Unknown',ready:'Transcoded',pending:'Pending',invalid:'Not eligible',valid:'Eligible',removed:'Deleted',failed:'Processing failed',check_required:'Not synced with Cloudflare yet',provider_unavailable:'Video service unavailable',video_missing:'Video missing; organizer check required',privacy_unverified:'Security check failed',processing_failed:'Transcoding failed; replace video',processingState:'Processing video',duration_unknown:'Duration unverified',too_short:'Shorter than 60s; replace video',source_too_long:'Original exceeds 10 minutes',trim_required:'Over 90s; trim to 60–90s',clip_invalid:'Clip verification failed',qualified:'Meets 60–90s specification',short_accepted:'Accepted (under 60s · playable; organizer may request update if needed)',long_accepted:'Accepted (over 90s · playable; organizer may request update if needed)',verification_failed:'Video verification failed',verification_pending:'Received; registration validation pending',deleted:'Video deleted; unavailable',delete_pending:'Deletion unconfirmed'},
 ne:{title:'भिडियो अपलोड र योग्यता विवरण (प्रतिस्पर्धी अनुसार)',hint:'पेश भएका भिडियो माथिको सहभागी सूचीबाटै हेर्नुहोस्। यो उपकरणले अपलोड र अधुरा दर्ता प्रतिस्पर्धी अनुसार देखाउँछ र मेटाइएका ड्राफ्ट पूर्वनिर्धारित रूपमा लुकाउँछ।',scopeLabel:'फिल्टर',scopeActive:'सक्रिय र प्रतीक्षामा (पूर्वनिर्धारित)',scopeIssues:'समस्या वा प्रतीक्षामा मात्र',scopeAll:'सबै (मेटाइएका ड्राफ्ट सहित)',searchLabel:'नाम, गीत वा नम्बर खोज्नुहोस्',searchPlaceholder:'नाम, गीत वा नम्बर',load:'ताजा गर्नुहोस्',watch:'▶ भिडियो हेर्नुहोस्',sync:'स्थिति जाँच गर्नुहोस्',syncing:'जाँच हुँदैछ…',synced:'अद्यावधिक भयो',openEntry:'सहभागी विवरण खोल्नुहोस्',deletedNote:'फाइल मेटाइयो; प्लेब्याक उपलब्ध छैन',draftOnly:'पेश नभएको ड्राफ्ट',submitted:'दर्ता पेश भयो',unnamedDraft:'पेश नभएको ड्राफ्ट',demo:'Demo',secUnit:'से.',page:'पृष्ठ {n}',summary:'योग्य {ready} · प्रतीक्षा/समस्या {issues} · मेटाइएका {deleted}',summaryHidden:'(मेटाइएका ड्राफ्ट लुकाइएका छन्)',emptyActive:'सक्रिय वा प्रतीक्षामा रहेका भिडियो विवरण छैनन्। मेटाइएका हेर्न "सबै" छान्नुहोस्।',empty:'मिल्दो भिडियो विवरण छैन।',error:'भिडियो विवरण उपलब्ध छैन।',prev:'अघिल्लो',next:'अर्को',entryUploadsTitle:'यस सहभागीको भिडियो अपलोड विवरण',entryUploadsEmpty:'यस सहभागीको प्रत्यक्ष अपलोड भिडियो विवरण छैन।',received:'प्राप्त भयो',unconfirmed:'पुष्टि छैन',unknown:'अज्ञात',ready:'प्रशोधन पूरा',pending:'प्रतीक्षामा',invalid:'अयोग्य',valid:'योग्य',removed:'मेटाइयो',failed:'प्रशोधन असफल',check_required:'नयाँ स्थिति जाँच बाँकी छ',provider_unavailable:'भिडियो सेवा उपलब्ध छैन',video_missing:'भिडियो भेटिएन',privacy_unverified:'सुरक्षा जाँच असफल',processing_failed:'प्रशोधन असफल; भिडियो बदल्नुहोस्',processingState:'प्रशोधन हुँदैछ',duration_unknown:'अवधि पुष्टि छैन',too_short:'६० सेकेन्डभन्दा छोटो; भिडियो बदल्नुहोस्',source_too_long:'मूल भिडियो १० मिनेटभन्दा लामो',trim_required:'९० सेकेन्डभन्दा लामो; ६०–९० सेकेन्ड काट्नुहोस्',clip_invalid:'काटिएको भिडियो जाँच असफल',qualified:'६०–९० सेकेन्ड योग्य',short_accepted:'प्राप्त भयो (६० सेकेन्डभन्दा छोटो · प्ले गर्न मिल्ने)',long_accepted:'प्राप्त भयो (९० सेकेन्डभन्दा लामो · प्ले गर्न मिल्ने)',verification_failed:'भिडियो जाँच असफल',verification_pending:'प्राप्त भयो; पुष्टि बाँकी',deleted:'भिडियो मेटाइयो',delete_pending:'मेटाइएको पुष्टि छैन'}
};
function streamDiagCopy(){
 const lang=window.GHVLocale?.lang||'en';
 return STREAM_DIAG[lang==='ne'?'ne':lang.startsWith('zh')?'zh':'en'];
}
let streamDiagRelocalize=null;
function clearStreamDiagnostics(){
 streamDiagRelocalize=null;
 const panel=$('organizer-stream-diagnostics');if(!panel)return;
 panel.open=false;panel.hidden=true;
 const list=$('stream-diagnostics-list'),sum=$('stream-diagnostics-summary'),pg=$('stream-diagnostics-page');
 if(list)list.replaceChildren();
 if(sum){sum.textContent='';sum.hidden=true;}
 if(pg)pg.textContent='';
 const prev=$('stream-diagnostics-prev'),next=$('stream-diagnostics-next');
 if(prev)prev.hidden=true;if(next)next.hidden=true;
}
function renderStreamVideoRow(item,t,current,syncedTime=''){
 const row=node('div',null,'stream-diag-row');
 row.dataset.verdict=item.verdict||'pending';
 const value=k=>t[k==='processing'?'processingState':k]||k;
 const main=node('div',null,'stream-diag-row-main');
 const top=node('div',null,'stream-diag-row-top');
 const slot=node('strong',t.demo+' '+item.position,'stream-diag-slot');
 const badgeTone=item.verdict==='valid'?'ok':item.verdict==='invalid'?'danger':item.verdict==='removed'?'muted':'warn';
 const badge=node('span',value(item.verdict),'stream-diag-badge stream-diag-badge-'+badgeTone);
 top.append(slot,badge);
 if(item.songTitle)top.append(node('span',item.songTitle,'stream-diag-song'));
 if(item.seconds!==null&&item.seconds!==undefined)top.append(node('span',String(item.seconds)+' '+t.secUnit,'stream-diag-sec'));
 const reasonText=item.state==='deleted'?t.deletedNote:value(item.reason);
 const meta=node('p',reasonText,'minor stream-diag-reason');
 if(syncedTime)meta.append(' · ',node('span',t.synced+' '+syncedTime,'stream-diag-synced'));
 main.append(top,meta);
 const actions=node('div',null,'stream-diag-row-actions');
 const safePlay=item.playableUrl&&item.playableUrl.startsWith('/api/e2e/stream-playback-test?')?item.playableUrl:null;
 if(safePlay){
  const watch=node('a',t.watch,'btn btn-soft stream-diag-watch');
  watch.href=safePlay;watch.target='_blank';watch.rel='noopener noreferrer';
  actions.append(watch);
 }
 if(item.canSync&&item.state!=='deleted'){
  const syncBtn=staffButton(t.sync,'btn btn-soft stream-diag-sync',async()=>{
   syncBtn.disabled=true;syncBtn.textContent=t.syncing;
   try{
    const v=await api('organizer-stream-diagnostics?id='+encodeURIComponent(item.id));
    if(current()&&row.isConnected){
     const nowStr=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
     row.replaceWith(renderStreamVideoRow(v.item,streamDiagCopy(),current,nowStr));
    }
   }catch{
    if(current()&&row.isConnected){
     syncBtn.disabled=false;syncBtn.textContent=t.sync;
     meta.textContent=t.error;
    }
   }
  });
  actions.append(syncBtn);
 }else if(!safePlay&&item.state==='deleted'){
  actions.append(node('span',t.deletedNote,'minor stream-diag-deleted-tag'));
 }
 row.append(main,actions);
 return row;
}
function setupStreamDiagnostics(apps,openEntry){
 const panel=$('organizer-stream-diagnostics');if(!panel)return;
 const list=$('stream-diagnostics-list'),reload=$('stream-diagnostics-reload'),prev=$('stream-diagnostics-prev'),next=$('stream-diagnostics-next');
 const form=$('stream-diagnostics-form'),scopeEl=$('stream-diagnostics-scope'),searchEl=$('stream-diagnostics-search');
 const summaryEl=$('stream-diagnostics-summary'),pageEl=$('stream-diagnostics-page');
 const pageSize=10;
 let offset=0,epoch=0,loadedOnce=false,lastData=null;
 const actor=account?.id;
 const current=()=>role==='organizer'&&account?.id===actor;
 panel.hidden=false;panel.open=false;
 if(scopeEl)scopeEl.value='active';
 if(searchEl)searchEl.value='';
 list.replaceChildren();prev.hidden=next.hidden=true;summaryEl.hidden=true;pageEl.textContent='';
 function applyLabels(){
  const t=streamDiagCopy();
  $('stream-diagnostics-title').textContent=t.title;
  $('stream-diagnostics-hint').textContent=t.hint;
  $('stream-diagnostics-scope-label').textContent=t.scopeLabel;
  $('stream-diagnostics-search-label').textContent=t.searchLabel;
  searchEl.placeholder=t.searchPlaceholder;
  scopeEl.options[0].textContent=t.scopeActive;
  scopeEl.options[1].textContent=t.scopeIssues;
  scopeEl.options[2].textContent=t.scopeAll;
  reload.textContent=t.load;prev.textContent=t.prev;next.textContent=t.next;
  if(lastData)paint(lastData);
 }
 function paint(v){
  const t=streamDiagCopy();
  lastData=v;
  if(v.counts){
   const base=t.summary.replace('{ready}',String(v.counts.ready)).replace('{issues}',String(v.counts.issues)).replace('{deleted}',String(v.counts.deleted));
   summaryEl.textContent=v.scope==='active'&&v.counts.deleted>0?base+' '+t.summaryHidden:base;
   summaryEl.hidden=false;
  }else{
   summaryEl.hidden=true;
  }
  const items=v.items||[];
  if(!items.length){
   list.replaceChildren(node('p',v.scope==='active'&&(v.counts?.deleted||0)>0?t.emptyActive:t.empty,'minor'));
  }else{
   const groups=new Map();
   for(const item of items){
    const key=item.applicationId||item.memberRef||item.id;
    if(!groups.has(key))groups.set(key,{key,stageName:item.stageName,applicationId:item.applicationId,linked:item.linkedToApplication,shortRef:item.shortRef||String(item.memberRef||'').slice(0,8),items:[]});
    const g=groups.get(key);
    if(!g.stageName&&item.stageName)g.stageName=item.stageName;
    if(item.linkedToApplication)g.linked=true;
    g.items.push(item);
   }
   const nodes=[];
   for(const g of groups.values()){
    const card=node('article',null,'stream-diag-group');
    const head=node('header',null,'stream-diag-group-head');
    const titleWrap=node('div',null,'stream-diag-group-title');
    titleWrap.append(
     node('h4',g.stageName||t.unnamedDraft),
     node('span',g.linked?t.submitted:t.draftOnly,'stream-diag-pill '+(g.linked?'is-submitted':'is-draft')),
     node('code','#'+g.shortRef,'stream-diag-ref')
    );
    head.append(titleWrap);
    const matched=g.applicationId&&Array.isArray(apps)?apps.find(a=>a.id===g.applicationId):null;
    if(matched&&typeof openEntry==='function'){
     const btn=staffButton(t.openEntry,'btn btn-soft stream-diag-open-entry',()=>openEntry(matched,btn));
     head.append(btn);
    }
    const rows=node('div',null,'stream-diag-rows');
    for(const item of g.items)rows.append(renderStreamVideoRow(item,t,current));
    card.append(head,rows);
    nodes.push(card);
   }
   list.replaceChildren(...nodes);
  }
  prev.hidden=offset===0;
  next.hidden=!v.hasMore;
  pageEl.textContent=items.length||offset>0?t.page.replace('{n}',String(Math.floor(offset/pageSize)+1)):'';
 }
 async function load(){
  const ticket=++epoch,t=streamDiagCopy();
  reload.disabled=true;prev.disabled=next.disabled=true;
  list.replaceChildren(node('p','…','minor'));
  try{
   const params=new URLSearchParams({offset:String(offset),limit:String(pageSize),scope:scopeEl.value||'active'});
   const q=searchEl.value.trim();
   if(q)params.set('q',q);
   const v=await api('organizer-stream-diagnostics?'+params.toString());
   if(ticket!==epoch||!current())return;
   loadedOnce=true;
   paint(v);
  }catch(err){
   if(err?.message==='login_required'||err?.message==='staff_reauthentication_required'){expireStaffSession();return;}
   if(ticket===epoch&&current()){lastData=null;list.replaceChildren(node('p',t.error,'minor'));}
  }finally{
   reload.disabled=false;prev.disabled=next.disabled=false;
  }
 }
 applyLabels();
 streamDiagRelocalize=applyLabels;
 panel.ontoggle=()=>{if(panel.open&&!loadedOnce&&current())load();};
 form.onsubmit=event=>{event.preventDefault();offset=0;load();};
 scopeEl.onchange=()=>{offset=0;load();};
 prev.onclick=()=>{offset=Math.max(0,offset-pageSize);load();};
 next.onclick=()=>{offset+=pageSize;load();};
}
async function renderOrganizer(){
 clearStaffWorkspace();
 const dashboard=$('organizer-dashboard');
 dashboard.hidden=false;$('judge-dashboard').hidden=true;if($('advancement-dashboard'))$('advancement-dashboard').hidden=true;if($('monitor-dashboard'))$('monitor-dashboard').hidden=true;window.GHVOrganizerMonitor?.clear();
 paintOrganizerOverview(null);$('organizer-overview-error').hidden=true;
 let v;
 try{v=await api('organizer-queue?view=workbench')}
 catch(error){
  if(!account||role!=='organizer')throw error;
  $('organizer-overview-error').hidden=false;
  return;
 }
 const apps=v.applications||[];
 const mobileLayout=matchMedia('(max-width: 600px)');
 const charts=$('organizer-chart-panel');
 charts.open=!mobileLayout.matches;
 let rosterTrigger;
 dashboard.dataset.mobileView='summary';
 function mobileRoster(button){
  if(!mobileLayout.matches)return false;
  rosterTrigger=button;
  dashboard.dataset.mobileView='roster';
  const heading=$('organizer-roster-heading');
  heading.focus({preventScroll:true});
  heading.scrollIntoView({block:'start',behavior:'instant'});
  return true;
 }
 $('organizer-summary-back').onclick=()=>{
  dashboard.dataset.mobileView='summary';
  rosterTrigger?.focus({preventScroll:true});
  $('organizer-overview-title').scrollIntoView({block:'nearest',behavior:'instant'});
 };
 let overview=v.overview,batchFilter='',batchOffset=0,reviewReadback;
 if(!account||role!=='organizer')return;
 applyStaffJudgingPolicy(v);staffTabs();
 const paidActor=account.id;
 window.GHVPaidServices?.mount({api,isCurrent:()=>role==='organizer'&&account?.id===paidActor});
 window.GHVSheetViewer?.mount({
  allowed:()=>role==='organizer'&&account?.id===paidActor,
  expire:expireStaffSession,
  download:(btn)=>downloadStaffExcel('organizer',btn)
 });
 showAdminRegistrations(v.registration_management_enabled===true);
 let toolArea=dashboard.querySelector('.staff-tools');
 const paidServicesEl=$('organizer-paid-services');
 if(!toolArea){
  toolArea=node('div',undefined,'staff-tools');
  if(paidServicesEl&&paidServicesEl.parentElement===dashboard)paidServicesEl.before(toolArea);
  else dashboard.append(toolArea);
  // Secondary organizer tools stay cleanly collapsed below the main roster; billing monitor stays at very bottom.
  for(const element of [$('organizer-corrections'),$('organizer-stream-diagnostics'),dashboard.querySelector('.staff-system-note')]){
   if(element)toolArea.append(element);
  }
 }else if(paidServicesEl&&paidServicesEl.parentElement===dashboard){
  dashboard.append(paidServicesEl);
 }
 const holder=$('admin-apps'),pager=$('organizer-pagination'),summary=$('organizer-count');
 const search=$('organizer-search'),language=$('organizer-language'),category=$('organizer-category'),statusFilter=$('organizer-status');
 const sortFilter=$('organizer-sort'),clearFiltersBtn=$('organizer-clear-filters');
 const statusChipsEl=$('organizer-status-chips'),regionChipsEl=$('organizer-region-chips');
 const workProgEl=$('organizer-work-progress'),workProgText=$('organizer-work-progress-text'),workProgPct=$('organizer-work-progress-pct'),workProgBar=$('organizer-work-progress-bar');
 const seqBar=$('organizer-entry-seq'),seqPrev=$('organizer-entry-prev'),seqNext=$('organizer-entry-next'),seqPos=$('organizer-entry-seq-pos');
 let regionFilter='',currentFound=[];
 const workspace=$('organizer-entry-dialog'),panel=$('organizer-entry-content');
 const back=$('organizer-entry-back'),close=$('organizer-entry-close');
 let pageNo=staffListPages.organizer;const perPage=12;
 const viewLabels={overview:'選手總覽',songs:'歌曲與影片',song:'歌曲詳情',profile:'基本資料與照片',contact:'受控報名聯絡資料',review:'報名審核與補件'};
 const management=$('organizer-admin-registrations'),managementAnchor=node('span');
 management.before(managementAnchor);
 const managementRows=new Map();
 const nav=createStaffWorkspace('organizer',dashboard,workspace,panel,showRecord);
 setupStreamDiagnostics(apps,(entry,trigger)=>nav.open(entry,trigger));
 staffBulk?.clear();
 staffBulk=window.GHVRegistrationBulk.create({api,t:sw,isAllowed:()=>Boolean(account&&role==='organizer'&&staffRoute===nav),onChanged:()=>staffManageChanged?.()});
 showRecord.cleanup=()=>{
  managementAnchor.after(management);management.hidden=true;
 };
 const oldDispose=nav.dispose;
 nav.dispose=()=>{oldDispose();managementAnchor.remove();staffBulk?.clear();staffManageNavigate=null;staffManageChanged=null;};
 staffManageBatchPick=(ids,action)=>{staffBulk.openSelection(ids,action);nav.go('management-bulk')};
 staffManageNavigate=(row,replace=false)=>{
  managementRows.set(row.id,row);
  if(replace)nav.replace('management-entry',row.id);else nav.go('management-entry',row.id);
 };
 const batchSize=500;
 function queuePath(filter,offset){
  return 'organizer-queue?'+new URLSearchParams({view:'workbench',...(filter?{status:filter}:{}),...(offset?{offset}:{})});
 }
 function updateQueue(fresh){
  overview=fresh.overview;
  apps.splice(0,apps.length,...fresh.applications||[]);
 }
 async function loadBatch(filter,offset){
  const fresh=await api(queuePath(filter,offset));
  if(!account||role!=='organizer'||staffRoute!==nav)return false;
  updateQueue(fresh);
  batchFilter=filter;batchOffset=offset;pageNo=1;
  return true;
 }
 staffManageChanged=async()=>{
  const fresh=await api(queuePath(batchFilter,batchOffset));
  if(!account||role!=='organizer'||staffRoute!==nav)return;
  $('admin-registration-list').replaceChildren();$('admin-registration-pager').replaceChildren();
  updateQueue(fresh);paint();
  if(staffManageReload)await staffManageReload();
 };
 const tools=$('staff-management-open'),trash=$('staff-trash-open');
 $('staff-management-actions').hidden=!v.registration_management_enabled;
 tools.hidden=trash.hidden=!v.registration_management_enabled;
 tools.onclick=()=>{staffManageSetView?.('available');nav.open({id:'_management'},tools);};
 trash.onclick=()=>{staffManageSetView?.('deleted');nav.open({id:'_management'},trash);};
 $('admin-registration-bulk-open').onclick=()=>nav.go('management-bulk');
 management.hidden=true;
 back.onclick=nav.back;close.onclick=nav.close;
 function fields(container,rows){
  const list=node('dl',undefined,'organizer-record-fields');
  list.append(...rows.map(([key,value])=>staffField(key,value)));container.append(list);
 }
 function loadSection(container,path,onData){
  const feedback=node('p',sw('正在讀取…'),'minor');feedback.setAttribute('role','status');container.append(feedback);
  api(path).then(data=>{
   if(!container.isConnected||!account||role!=='organizer')return;
   feedback.remove();onData(data);
  }).catch(error=>{
   if(!container.isConnected)return;
   const contact=path.startsWith('organizer-contact');
   feedback.textContent=sw(contact&&error.message==='contact_not_found'?'尚無這類聯絡資料。':contact?'目前無法取得授權或稽核確認。':'無法讀取資料，請稍後重試。');
   if(error.message!=='contact_not_found')container.append(staffButton(sw('重新讀取'),'btn btn-soft',()=>{container.replaceChildren();loadSection(container,path,onData)}));
  });
 }
 function showRecord(route){
  if(seqBar)seqBar.hidden=true;
  if(route.id==='_management'){
   $('organizer-entry-title').textContent=sw('選手名單管理');
   $('organizer-entry-step').textContent=sw(isOfficialMode()?'報名資料':'測試資料');
   back.hidden=false;
   if(route.view==='management-entry'){
    const record=node('div');panel.append(record);
    loadSection(record,'organizer-registrations?'+new URLSearchParams({q:route.detail,state:'all'}),data=>{
     const row=data.registrations?.find(row=>row.id===route.detail);
     if(row&&staffManageCard)record.append(staffManageCard(row));
     else record.append(node('p',sw('沒有符合條件的資料。')));
    });
   }else if(route.view==='management-bulk'){
    panel.append(staffBulk.render());
   }else{
    panel.append(management);management.hidden=false;
    management.open=true;management.ontoggle?.();
   }
   return;
  }
  const entry=apps.find(item=>item.id===route.id)||(reviewReadback?.id===route.id?reviewReadback:null);
  if(!entry){panel.append(node('p',sw('沒有符合條件的資料。')));return;}
  if(seqBar&&seqPrev&&seqNext&&seqPos){
   const seqList=currentFound.length?currentFound:apps;
   const idx=seqList.findIndex(item=>item.id===entry.id);
   const lang=window.GHVLocale?.lang||'zh';
   const ui=lang==='ne'
    ?{prev:'← अघिल्लो सहभागी',next:'अर्को सहभागी →',pos:(a,b)=>`${a} / ${b}`}
    :lang.startsWith('en')
     ?{prev:'← Prev contestant',next:'Next contestant →',pos:(a,b)=>`Contestant ${a} of ${b}`}
     :{prev:'← 上一位選手',next:'下一位選手 →',pos:(a,b)=>`目前清單第 ${a} / ${b} 位`};
   if(idx>=0&&seqList.length>1){
    seqBar.hidden=false;
    seqPrev.textContent=ui.prev;seqNext.textContent=ui.next;
    seqPos.textContent=ui.pos(idx+1,seqList.length);
    seqPrev.disabled=idx<=0;seqNext.disabled=idx>=seqList.length-1;
    seqPrev.onclick=()=>{if(idx>0)nav.switchEntry(seqList[idx-1])};
    seqNext.onclick=()=>{if(idx<seqList.length-1)nav.switchEntry(seqList[idx+1])};
   }else{
    seqBar.hidden=true;
   }
  }
  const works=staffWorks(entry),step=route.view;
  const title=step==='contact-group'?contactViews[route.detail]?.[0]:viewLabels[step];
  $('organizer-entry-title').textContent=(entry.stage_name||sw('選手'))+' · '+sw(title||'選手總覽');
  const breadcrumb=$('organizer-entry-step');
  breadcrumb.textContent=sw('報名編號')+' '+staffShortId(entry);breadcrumb.title=entry.id;
  back.hidden=false;
   const profileCache=showRecord.profileCache||(showRecord.profileCache=new Map());
   function renderProfileInto(target){
    fields(target,[['演出名稱',entry.stage_name],['報名編號',entry.id],['比賽梯次',entry.round_code],['比賽組別',staffGroup(entry)],['地區',entry.province]]);
    const photos=node('div');target.append(photos);
    const cached=profileCache.get(entry.id);
    if(cached){
     const gallery=profileGallery(cached);
     if(gallery)photos.append(gallery);
     return;
    }
    loadSection(photos,'organizer-queue?'+new URLSearchParams({view:'profile',id:entry.id}),data=>{
     if(data.profile?.id!==entry.id)return;
     profileCache.set(entry.id,data.profile);
     const gallery=profileGallery(data.profile);
     if(gallery)photos.append(gallery);
    });
   }
   function renderReviewInto(target){
    const supplement=entry.video_supplement_state;
    const missingVideo=entry.phase==='demo'&&!entry.demo_url?.trim()&&!entry.has_uploaded_file;
    const reviewState=organizerState(entry);
    const mailCopy={queued:'通知信已排入寄送，稍後會處理。',accepted:'寄信服務已受理通知信。',unavailable:'無法以 Email 通知，請另外聯絡選手。',failed:'寄信失敗，請另外聯絡選手。',expired:'補件期限已過，未寄送通知信。'};
    const mailStatus=[['補件 Email',entry.supplement_email_state],['核准 Email',entry.approval_email_state],['未通過 Email',entry.rejection_email_state]].filter(([,state])=>mailCopy[state]).map(([label,state])=>[label,sw(mailCopy[state])]);
    fields(target,[['報名狀態',sw(reviewState)],...mailStatus]);
    if(entry.status==='rejected')return;
    if(['pending','expired'].includes(supplement)){
     if(Number(entry.video_supplement_deadline)>0)fields(target,[['補件截止時間',supplementDeadline(entry)]]);
     target.append(node('p',sw(supplement==='expired'?'48 小時補件期限已過，系統禁止直接核准。請由主辦確認逾期處理方式。':'已開放 48 小時補件，選手送出補件後才可核准。'),'notice'));
    }else if(supplement==='submitted')target.append(node('p',sw('選手已送出補件，請核對作品及資料後核准。'),'notice'));
    else if(entry.approval_state==='pending')target.append(node('p',sw(missingVideo?
     '尚未收到影片，請開放 48 小時補件。補交前無法核准。':
     '請逐一確認影片能播放。若未收到、無法播放或需要修正，請開放 48 小時補件。'),'notice'));
    else if(entry.approval_state!=='approved')target.append(node('p',sw('目前未取得核准狀態，請重新整理或聯絡管理員確認。'),'notice'));
    const actions=node('div',undefined,'organizer-roster-actions');
    async function refresh(message,notice){
     const fullRoster=overview?.total>batchSize;
     const fresh=await api(queuePath('',0)+(fullRoster?'&id='+encodeURIComponent(entry.id):''));
     const current=fresh.applications?.find(item=>item.id===entry.id);
     if(!account||role!=='organizer'||staffRoute!==nav)return;
     if(!current)throw Error('approval_readback_failed');
     if((message==='已核准測試報名。'||message==='已核准報名。')&&current.approval_state!=='approved')throw Error('approval_readback_failed');
     if(message==='已開放補正。'&&current.video_supplement_state!=='pending')throw Error('approval_readback_failed');
     if(message==='已標記為未通過。'&&current.status!=='rejected')throw Error('approval_readback_failed');
     if(fullRoster){if(!await loadBatch(batchFilter,batchOffset))return;reviewReadback=current}
     else{overview=fresh.overview;Object.assign(entry,current)}
     paint();
     if(nav.state()?.id===entry.id)nav.display({focus:false});
     status([sw(message),mailCopy[notice]?sw(mailCopy[notice]):''].filter(Boolean).join(' '));
    }
    if(entry.approval_state==='pending'&&entry.video_supplement_available){
     actions.append(staffButton(sw('要求 48 小時內補件'),'btn btn-soft',()=>{
      if(!confirm(sw('要開放補件嗎？期限從確認時起算 48 小時。')))return;
      run(async()=>{
       const result=await api('request-video-supplement',{application_id:entry.id});
       await refresh('已開放補正。',result.email_notification);
      });
     }));
    }
    if(!missingVideo&&entry.approval_state==='pending'&&!['pending','expired'].includes(entry.video_supplement_state)){
     actions.append(staffButton(sw(isOfficialMode()?'核准報名':'核准測試報名'),'btn btn-primary',()=>{
      if(!confirm(sw(isOfficialMode()?'核准這筆報名？':'核准這筆測試報名？')))return;
      run(async()=>{
       const result=await api('approve-test-application',{application_id:entry.id});
       if(result.approval_state!=='approved'||result.testOnly!==true)throw Error('approval_readback_failed');
       const approvedMsg=isOfficialMode()?'已核准報名。':'已核准測試報名。';
       await refresh(approvedMsg,result.email_notification);
      });
     }));
    }
    let rejectBox=null;
    if(entry.test_rejection_available===1){
     rejectBox=node('div',undefined,'organizer-reject-box');
     rejectBox.hidden=true;
     rejectBox.style.cssText='margin-top:10px;padding:12px 14px;border:1px solid #d9b5ad;border-radius:12px;background:#fff8f6;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;width:100%;max-width:560px;min-width:0;box-sizing:border-box';
     rejectBox.append(node('p',sw('若希望選手在 48 小時內修正補交，請改按上方「要求 48 小時內補件」。點選不通過結案後，系統會將下方原因與說明一併寄給選手。'),'minor'));
     const reasonWrap=node('label');
     reasonWrap.style.cssText='display:grid;grid-template-columns:minmax(0,1fr);gap:4px;font-weight:700;font-size:.9rem;color:#5f2c24;width:100%;min-width:0;box-sizing:border-box';
     reasonWrap.append(node('span',sw('不核准原因（選單）')));
     const reasonSelect=node('select');
     reasonSelect.style.cssText='width:100%;max-width:100%;min-width:0;box-sizing:border-box;min-height:44px;padding:6px 10px;border:1px solid #d4b0a7;border-radius:8px;background:#fff;font:inherit';
     const reasonOptions=[
      ['',sw('請選擇不核准原因（或留白）')],
      ['missing_video',sw('影片未收到或無法播放')],
      ['eligibility',sw('不符合參賽資格（須年滿 18 歲或基本資料不符）')],
      ['song_rules',sw('曲目不符合比賽規定（如內容限制或非本人演唱）')],
      ['audio_quality',sw('音質或畫面過於模糊，無法進行評審')],
      ['duplicate',sw('重複報名')],
      ['other',sw('其他原因（請填寫下方說明）')]
     ];
     for(const [val,label] of reasonOptions){
      const opt=node('option',label);
      opt.value=val;
      reasonSelect.append(opt);
     }
     reasonWrap.append(reasonSelect);
     rejectBox.append(reasonWrap);
     const noteWrap=node('label');
     noteWrap.style.cssText='display:grid;grid-template-columns:minmax(0,1fr);gap:4px;font-weight:700;font-size:.9rem;color:#5f2c24;width:100%;min-width:0;box-sizing:border-box';
     noteWrap.append(node('span',sw('給選手的說明／留言（選填，最多 500 字）')));
     const noteInput=node('textarea');
     noteInput.rows=3;
     noteInput.maxLength=500;
     noteInput.placeholder=sw('例如：影片沒有聲音，或曲目不符規定，請參考比賽規則。');
     noteInput.style.cssText='width:100%;max-width:100%;min-width:0;box-sizing:border-box;padding:8px 10px;border:1px solid #d4b0a7;border-radius:8px;background:#fff;font:inherit;resize:vertical';
     noteWrap.append(noteInput);
     rejectBox.append(noteWrap);
     const rejectBtns=node('div',undefined,'organizer-roster-actions');
     rejectBtns.append(
      staffButton(sw('確認不通過並寄信'),'btn btn-danger',()=>{
       const code=reasonSelect.value.trim();
       const note=noteInput.value.trim();
       if(code==='other'&&!note){status(sw('選擇「其他原因」時，請填寫給選手的說明。'),true);noteInput.focus();return}
       run(async()=>{
        try{
         const payload={application_id:entry.id,expected_updated_at:entry.review_updated_at};
         if(code)payload.reason_code=code;
         if(note)payload.reason_note=note;
         const result=await api('reject-test-application',payload);
         if(result.application_id!==entry.id||result.status!=='rejected'||result.testOnly!==true)throw Error('approval_readback_failed');
         await refresh('已標記為未通過。',result.email_notification);
        }catch(error){
         if(error.message!=='test_rejection_not_allowed')throw error;
         await refresh('報名已變更或目前不可標記為未通過，請核對最新狀態。');
        }
       });
      }),
      staffButton(sw('取消'),'btn btn-soft',()=>{rejectBox.hidden=true})
     );
     rejectBox.append(rejectBtns);
     actions.append(staffButton(sw('不通過（直接結案）'),'btn btn-soft',()=>{
      rejectBox.hidden=!rejectBox.hidden;
      if(!rejectBox.hidden)reasonSelect.focus();
     }));
    }
    target.append(actions);
    if(rejectBox)target.append(rejectBox);
   }
   const contactCache=showRecord.contactCache||(showRecord.contactCache=new Map());
   function renderAllContactInto(target){
    for(const [sectionKey,[label,fieldMap]] of Object.entries(contactViews)){
     const groupBox=node('div',undefined,'organizer-contact-group');
     groupBox.dataset.staffContact=sectionKey;
     groupBox.append(node('h5',sw(label),'organizer-contact-subheading'));
     const body=node('div');
     groupBox.append(body);
     target.append(groupBox);
     const cacheKey=entry.id+':'+sectionKey;
     const cached=contactCache.get(cacheKey);
     if(cached){
      fields(body,Object.entries(fieldMap).map(([k,lbl])=>[lbl,cached[k]]));
      continue;
     }
     loadSection(body,'organizer-contact?'+new URLSearchParams({id:entry.id,section:sectionKey}),data=>{
      if(data.section!==sectionKey||!data.contact)return;
      contactCache.set(cacheKey,data.contact);
      fields(body,Object.entries(fieldMap).map(([k,lbl])=>[lbl,data.contact[k]]));
     });
    }
   }
   if(step==='overview'){
    const full=node('div',undefined,'organizer-full-view');
    const secSongs=node('section',undefined,'organizer-full-section');
    const isZh=(window.GHVLocale?.lang||'zh').startsWith('zh');
    secSongs.append(node('h4',sw('歌曲與影片')+(isZh?'（':' (')+works.length+' '+sw('首作品')+(isZh?'）':')'),'organizer-full-heading'));
    works.forEach((work,index)=>{
     const item=node('div',undefined,'organizer-full-song-item');
     staffSong(item,work,index+1,works.length);
     secSongs.append(item);
    });
    const secProfile=node('section',undefined,'organizer-full-section');
    secProfile.append(node('h4',sw('基本資料與照片'),'organizer-full-heading'));
    renderProfileInto(secProfile);
    const secContact=node('section',undefined,'organizer-full-section');
    secContact.append(node('h4',sw('受控報名聯絡資料'),'organizer-full-heading'));
    renderAllContactInto(secContact);
    const secReview=node('section',undefined,'organizer-full-section');
    secReview.append(node('h4',sw('報名審核與補件'),'organizer-full-heading'));
    renderReviewInto(secReview);
    const menu=node('nav',undefined,'organizer-record-menu organizer-quick-nav');menu.setAttribute('aria-label',sw('選手總覽'));
    const jumpTo=sec=>sec.scrollIntoView({behavior:'smooth',block:'start'});
    menu.append(
     staffStep(sw('歌曲與影片'),works.length+' '+sw('首作品'),()=>jumpTo(secSongs)),
     staffStep(sw('基本資料與照片'),null,()=>jumpTo(secProfile)),
     staffStep(sw('受控報名聯絡資料'),null,()=>jumpTo(secContact)),
     staffStep(sw('報名審核與補件'),sw(organizerState(entry)),()=>jumpTo(secReview))
    );
    full.append(secSongs,secProfile,secContact,secReview);
    panel.append(menu,full);
    return;
   }
   if(step==='songs'){
    const menu=node('div',undefined,'organizer-record-menu');
    works.forEach((work,index)=>{
     const button=staffStep((index+1)+' / '+works.length+' · '+work.song_title,null,()=>nav.go('song',index));
     button.dataset.songPosition=String(work.position||index+1);menu.append(button);
    });
    panel.append(menu);
    const dt=streamDiagCopy();
    const box=node('details',null,'stream-entry-uploads');
    const sum=node('summary',dt.entryUploadsTitle);
    const body=node('div',null,'stream-diag-rows');
    box.append(sum,body);
    let loaded=false;
    const actorId=account?.id;
    const alive=()=>role==='organizer'&&account?.id===actorId;
    box.ontoggle=()=>{
     if(!box.open||loaded||!alive())return;
     loaded=true;
     const t=streamDiagCopy();
     body.replaceChildren(node('p','…','minor'));
     api('organizer-stream-diagnostics?'+new URLSearchParams({applicationId:entry.id,scope:'all',limit:'10'}).toString()).then(v=>{
      if(!box.isConnected||!alive())return;
      const items=v.items||[];
      if(!items.length){body.replaceChildren(node('p',t.entryUploadsEmpty,'minor'));return;}
      body.replaceChildren(...items.map(item=>renderStreamVideoRow(item,t,alive)));
     }).catch(()=>{
      if(box.isConnected&&alive()){loaded=false;body.replaceChildren(node('p',t.error,'minor'));}
     });
    };
    panel.append(box);
    return;
   }
   if(step==='song'){
    const work=works[route.detail];
    if(work)staffSong(panel,work,route.detail+1,works.length);
    return;
   }
   if(step==='profile'){
    renderProfileInto(panel);
    return;
   }
   if(step==='contact'){
    renderAllContactInto(panel);
    return;
   }
   if(step==='contact-group'){
    const group=contactViews[route.detail];
    if(!group)return;
    const privatePanel=node('div');privatePanel.dataset.staffContact='';panel.append(privatePanel);
    loadSection(privatePanel,'organizer-contact?'+new URLSearchParams({id:entry.id,section:route.detail}),data=>{
     if(data.section!==route.detail||!data.contact)return;
     const values=Object.entries(group[1]).map(([key,label])=>[label,data.contact[key]]);
     fields(privatePanel,values);
    });
    return;
   }
   if(step==='review'){
    renderReviewInto(panel);
   }
  }
 function entryRegionKey(entry){
  return entry?.competition_region==='A'?'A':entry?.competition_region==='B'?'B':'other';
 }
 function rosterUiCopy(){
  const lang=window.GHVLocale?.lang||'zh';
  if(lang==='ne')return {
   all:'सबै',allRegions:'सबै क्षेत्र',regionA:'क्षेत्र A (बुटवल Butwal)',regionB:'क्षेत्र B (भरतपुर Bharatpur)',regionOther:'अनिर्दिष्ट',
   regionShortA:'क्षेत्र A (Butwal)',regionShortB:'क्षेत्र B (Bharatpur)',
   sortLabel:'क्रमबद्धता',sortDefault:'पछिल्लो दर्ता (पूर्वनिर्धारित)',sortTodo:'बाँकी काम पहिले',sortRegion:'क्षेत्र अनुसार (A → B)',sortName:'नाम A → Z',
   clear:'फिल्टर हटाउनुहोस्',
   progress:(done,total,todo)=>`समीक्षा प्रगति: ${done} / ${total} सम्पन्न · ${todo} बाँकी`,
   statusAria:'अवस्था अनुसार द्रुत फिल्टर',regionAria:'क्षेत्र अनुसार द्रुत फिल्टर'
  };
  if(lang.startsWith('en'))return {
   all:'All',allRegions:'All regions',regionA:'Area A (Butwal)',regionB:'Area B (Bharatpur)',regionOther:'Unassigned',
   regionShortA:'Area A (Butwal)',regionShortB:'Area B (Bharatpur)',
   sortLabel:'Sort order',sortDefault:'Latest entries (default)',sortTodo:'Pending work first',sortRegion:'Group by region (A → B)',sortName:'Stage name A → Z',
   clear:'Clear filters',
   progress:(done,total,todo)=>`Review progress: ${done} / ${total} completed · ${todo} to review`,
   statusAria:'Quick filter by review status',regionAria:'Quick filter by region'
  };
  return {
   all:'全部',allRegions:'全部賽區',regionA:'A 區（布德沃爾 Butwal）',regionB:'B 區（婆羅多布爾 Bharatpur）',regionOther:'未指定賽區',
   regionShortA:'A 區（Butwal）',regionShortB:'B 區（Bharatpur）',
   sortLabel:'名單排序',sortDefault:'預設順序（最新報名）',sortTodo:'待處理優先（待審核／逾期在前）',sortRegion:'依賽區分組（A 區 → B 區）',sortName:'依姓名 A → Z',
   clear:'清除篩選',
   progress:(done,total,todo)=>`審核進度：已完成 ${done} / ${total} 位 · 尚待處理 ${todo} 位`,
   statusAria:'依審核狀態快速分類',regionAria:'依賽區快速分類'
  };
 }
 function statusPillClass(state){
  if(state==='已核准')return 'pill pill-pass';
  if(state==='待補件')return 'pill pill-info';
  if(state==='補件已逾期'||state==='未通過')return 'pill pill-danger';
  return 'pill pill-warn';
 }
 function todoRank(entry){
  const s=organizerState(entry);
  return s==='補件已逾期'?0:s==='待審核'?1:s==='待補件'?2:s==='待核對'?3:s==='已核准'?4:5;
 }
 function paint(){
  paintOrganizerOverview(overview);
  const ui=rosterUiCopy();
  const sortLbl=$('organizer-sort-label');
  if(sortLbl)sortLbl.textContent=ui.sortLabel;
  if(sortFilter){
   sortFilter.options[0].textContent=ui.sortDefault;
   sortFilter.options[1].textContent=ui.sortTodo;
   sortFilter.options[2].textContent=ui.sortRegion;
   sortFilter.options[3].textContent=ui.sortName;
  }
  if(clearFiltersBtn)clearFiltersBtn.textContent=ui.clear;
  const q=search.value.trim().toLowerCase(),lang=language.value,cat=category.value,st=statusFilter.value,sortMode=sortFilter?.value||'default';
  dashboard.querySelectorAll('[data-overview-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.overviewFilter===st)));

  // Make overview region bars clickable to filter the roster directly.
  dashboard.querySelectorAll('#organizer-region-bars .organizer-region-row').forEach(row=>{
   const key=row.dataset.region;
   if(!key)return;
   row.classList.add('is-clickable');
   row.classList.toggle('is-active',regionFilter===key);
   row.tabIndex=0;
   row.setAttribute('role','button');
   row.setAttribute('aria-pressed',String(regionFilter===key));
   const toggle=()=>{regionFilter=regionFilter===key?'':key;pageNo=1;paint();$('organizer-roster-panel')?.scrollIntoView({block:'nearest',behavior:'smooth'});};
   row.onclick=toggle;
   row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}};
  });

  // Render organizer work progress bar.
  if(workProgEl&&workProgText&&workProgPct&&workProgBar){
   const totalAll=Number(overview?.total ?? apps.length);
   if(totalAll>0){
    const doneCount=overview?.status
     ?Number(overview.status.approved||0)+Number(overview.status.rejected||0)
     :apps.filter(e=>{const s=organizerState(e);return s==='已核准'||s==='未通過'}).length;
    const todoCount=Math.max(0,totalAll-doneCount);
    const pct=Math.min(100,Math.round(doneCount/totalAll*100));
    workProgText.textContent=ui.progress(doneCount,totalAll,todoCount);
    workProgPct.textContent=pct+'%';
    workProgBar.value=pct;
    workProgEl.hidden=false;
   }else{
    workProgEl.hidden=true;
   }
  }

  // Render two-axis quick filter chips (Status + Region).
  if(statusChipsEl){
   statusChipsEl.setAttribute('aria-label',ui.statusAria);
   const sc={all:apps.length,pending:0,supplement:0,expired:0,approved:0,rejected:0};
   for(const e of apps){
    const s=organizerState(e);
    if(s==='待審核')sc.pending++;
    else if(s==='待補件')sc.supplement++;
    else if(s==='補件已逾期')sc.expired++;
    else if(s==='已核准')sc.approved++;
    else if(s==='未通過')sc.rejected++;
   }
   const tabs=[
    ['',ui.all,sc.all],
    ['pending',sw('待審核'),sc.pending],
    ['supplement',sw('待補件'),sc.supplement],
    ...(sc.expired>0||st==='expired'?[['expired',sw('補件已逾期'),sc.expired]]:[]),
    ['approved',sw('已核准'),sc.approved],
    ...(sc.rejected>0||st==='rejected'?[['rejected',sw('未通過'),sc.rejected]]:[])
   ];
   statusChipsEl.replaceChildren(...tabs.map(([val,label,cnt])=>{
    const b=node('button',null,'roster-chip'+(st===val?' is-active':''));
    b.type='button';b.dataset.rosterStatusTab=val;b.setAttribute('aria-pressed',String(st===val));
    b.append(node('span',label),node('span',String(cnt),'roster-chip-count'));
    b.onclick=()=>run(()=>showFilter(val));
    return b;
   }));
  }
  if(regionChipsEl){
   regionChipsEl.setAttribute('aria-label',ui.regionAria);
   const rc={all:apps.length,A:0,B:0,other:0};
   for(const e of apps)rc[entryRegionKey(e)]++;
   if(apps.length>0&&(rc.A>0||rc.B>0)){
    const rTabs=[
     ['',ui.allRegions,rc.all],
     ['A',ui.regionA,rc.A],
     ['B',ui.regionB,rc.B],
     ...(rc.other>0||regionFilter==='other'?[['other',ui.regionOther,rc.other]]:[])
    ];
    regionChipsEl.hidden=false;
    regionChipsEl.replaceChildren(...rTabs.map(([val,label,cnt])=>{
     const b=node('button',null,'roster-chip roster-chip-region'+(regionFilter===val?' is-active':''));
     b.type='button';b.dataset.rosterRegionTab=val;b.setAttribute('aria-pressed',String(regionFilter===val));
     b.append(node('span',label),node('span',String(cnt),'roster-chip-count'));
     b.onclick=()=>{regionFilter=val;pageNo=1;paint()};
     return b;
    }));
   }else{
    regionChipsEl.hidden=true;
    regionChipsEl.replaceChildren();
   }
  }

  let found=apps.filter(entry=>{
   const works=staffWorks(entry);
   if(q&&![entry.stage_name,entry.id,staffShortId(entry),entry.round_code,...works.flatMap(work=>[work.song_title,work.original_artist])].some(value=>String(value||'').toLowerCase().includes(q)))return false;
   if(lang&&!works.some(work=>work.song_language===lang))return false;
   if(cat&&(cat==='single'?!staffGroup(entry).startsWith(sw('單一組別')):entry.category!==cat||staffGroup(entry).startsWith(sw('單一組別'))))return false;
   if(regionFilter&&entryRegionKey(entry)!==regionFilter)return false;
   const judged=Number(entry.demo_judges||0)+Number(entry.live_judges||0)>0;
   if(st==='scored')return judged;
   if(st==='unscored')return !judged;
   return !Object.hasOwn(organizerReviewLabels,st)||organizerState(entry)===organizerReviewLabels[st];
  });
  if(sortMode==='todo'){
   found=[...found].sort((a,b)=>todoRank(a)-todoRank(b));
  }else if(sortMode==='region'){
   const rOrd={A:0,B:1,other:2};
   found=[...found].sort((a,b)=>(rOrd[entryRegionKey(a)]-rOrd[entryRegionKey(b)])||String(a.stage_name||'').localeCompare(String(b.stage_name||'')));
  }else if(sortMode==='name'){
   found=[...found].sort((a,b)=>String(a.stage_name||'').localeCompare(String(b.stage_name||'')));
  }
  currentFound=found;
  if(clearFiltersBtn){
   clearFiltersBtn.hidden=!(q||lang||cat||st||regionFilter||sortMode!=='default');
  }
  const pages=Math.max(1,Math.ceil(found.length/perPage));
  pageNo=staffListPages.organizer=Math.min(pageNo,pages);holder.replaceChildren();
  summary.textContent=sw('符合資料')+' '+found.length+' / '+apps.length;
  if(!found.length)holder.append(node('p',sw('沒有符合條件的資料。')));
  for(const entry of found.slice((pageNo-1)*perPage,pageNo*perPage)){
   const card=node('article',undefined,'roster-entry organizer-roster-entry organizer-record-row');
   const open=staffButton(undefined,'organizer-record-open',()=>nav.open(entry,open));open.dataset.applicationId=entry.id;
   open.setAttribute('aria-label',sw('查看選手')+' '+(entry.stage_name||sw('選手'))+' '+staffShortId(entry));
   const info=node('span',undefined,'roster-entry-text');
   const shownId=found.some(other=>other.id!==entry.id&&staffShortId(other)===staffShortId(entry))?entry.id:staffShortId(entry);
   const id=node('span',shownId,'roster-mini staff-entry-id');id.title=entry.id;
   const rKey=entryRegionKey(entry);
   const regionBadge=rKey==='A'?ui.regionShortA:rKey==='B'?ui.regionShortB:'';
   info.append(node('strong',entry.stage_name||sw('選手')),id,node('span',[regionBadge,entry.round_code,staffGroup(entry),staffWorks(entry).length+' '+sw('首作品')].filter(Boolean).join(' · '),'roster-mini'));
   open.append(info,node('span',sw('查看選手')+' ›','organizer-record-arrow'));
   const state=organizerState(entry),badge=node('span',sw(state),statusPillClass(state));
   const side=node('div',undefined,'organizer-record-status');side.append(badge);
   card.append(open,side);holder.append(card);
  }
  makeRosterPager(pager,pageNo,pages,p=>{pageNo=p;paint()});
  const total=batchFilter?overview?.status[batchFilter]:overview?.total;
  const batches=$('organizer-roster-batches');
  batches.hidden=$('organizer-roster-range').hidden=!(total>batchSize);
  batches.replaceChildren();
  if(!batches.hidden){
   for(const [label,offset,disabled] of [['上一批',batchOffset-batchSize,batchOffset===0],['下一批',batchOffset+batchSize,batchOffset+batchSize>=total]]){
    const button=staffButton(sw(label),'btn btn-soft',()=>run(async()=>{
     if(await loadBatch(batchFilter,offset))paint();
    }));
    button.disabled=disabled;batches.append(button);
   }
  }
 }
 search.oninput=()=>{pageNo=1;paint()};
 for(const control of [language,category,sortFilter].filter(Boolean))control.onchange=search.oninput;
 if(clearFiltersBtn){
  clearFiltersBtn.onclick=()=>run(async()=>{
   search.value='';language.value='';category.value='';regionFilter='';
   if(sortFilter)sortFilter.value='default';
   await showFilter('');
  });
 }
 async function showFilter(next,trigger){
  const filter=Object.hasOwn(organizerReviewLabels,next)?next:'';
  if((overview?.total>batchSize||batchFilter||batchOffset)&&(filter!==batchFilter||batchOffset)){
   statusFilter.value=dashboard.querySelector('[data-overview-filter][aria-pressed="true"]')?.dataset.overviewFilter||'';
   if(!await loadBatch(filter,0))return;
  }
  statusFilter.value=next;
  if(trigger){search.value='';language.value='';category.value='';regionFilter=''}
  pageNo=1;paint();
  if(trigger&&!mobileRoster(trigger)){statusFilter.focus({preventScroll:true});summary.scrollIntoView({block:'nearest',behavior:'instant'});}
 }
 $('organizer-roster-open').onclick=()=>run(()=>showFilter('',$('organizer-roster-open')));
 statusFilter.onchange=()=>run(()=>showFilter(statusFilter.value));
 dashboard.querySelectorAll('[data-overview-filter]').forEach(button=>{
  button.onclick=()=>run(()=>showFilter(button.dataset.overviewFilter,button));
 });
 paint();
 const correctionPanel=$('organizer-corrections'),correctionList=$('organizer-correction-list');
 let correctionState='loading',correctionRows=[];
 function paintCorrections(){
  if(!correctionPanel||!correctionList)return;
  correctionPanel.hidden=correctionState!=='ready'||!correctionRows.length;
  correctionList.replaceChildren();
  const count=correctionPanel.querySelector('[data-correction-count]');
  count.textContent=correctionState==='ready'?sw('待處理修改申請')+' '+correctionRows.length+' '+sw('筆'):sw(correctionState==='loading'?'正在讀取…':'無法讀取修改申請，請重新整理。');
  if(correctionState!=='ready')return;
  if(!correctionRows.length)correctionList.append(node('p',sw('目前沒有待處理的基本資料修改申請。'),'minor'));
  const colon=(window.GHVLocale?.lang||'zh').startsWith('zh')?'：':': ';
  for(const c of correctionRows){
   const card=node('article',undefined,'roster-entry');
   card.append(node('strong',sw('報名編號')+colon+c.application_id));
   card.append(node('p',sw('姓名')+colon+c.previous_stage_name+' → '+c.proposed_stage_name,'minor'));
   if(c.previous_affiliation||c.proposed_affiliation)card.append(node('p',sw('學校／職業')+colon+c.previous_affiliation+' → '+c.proposed_affiliation,'minor'));
   card.append(node('p',sw('更正原因')+colon+c.reason,'minor'));
   card.append(node('p',sw('已評分作品、影片與分數不受此更正影響。'),'minor'));
   for(const [decision,label] of [['accepted','同意更正基本資料'],['declined','不接受更正']]){
    const btn=node('button',sw(label),'btn btn-soft');btn.type='button';
    btn.onclick=()=>{if(!confirm(sw('確認這項操作？')+' '+sw(label)+' '+sw('本次操作會保留稽核紀錄。')))return;
     run(async()=>{
      const result=await api('decide-member-correction',{request_id:c.id,decision});
      if(result.decision!==decision)throw Error('readback_mismatch');
      await renderOrganizer();status(sw('更正申請已處理')+colon+sw(label));
     });
    };
    card.append(btn);
   }
   correctionList.append(card);
  }
 }
 window.staffRelocalize=()=>{paint();paintCorrections();staffManageRelocalize?.();nav.display({focus:false})};
 if(correctionPanel&&correctionList){
  paintCorrections();
  try{
   const reqs=await api('organizer-corrections');
   if(!account||role!=='organizer'||staffRoute!==nav)return;
   const approvedIds=new Set(apps.filter(a=>a.approval_state==='approved').map(a=>a.id));
   correctionState=reqs.enabled?'ready':'disabled';
   correctionRows=(reqs.requests||[]).filter(x=>x.state==='pending'&&!approvedIds.has(x.application_id));
  }catch{
   if(!account||role!=='organizer'||staffRoute!==nav)return;
   correctionState='error';
  }
  paintCorrections();
 }
}

async function renderJudge(){
 clearStaffWorkspace();clearStaffContact();clearAdminRegistrations();clearStreamDiagnostics();window.GHVPaidServices?.clear();window.GHVOrganizerMonitor?.clear();window.GHVSheetViewer?.clear();
 $('organizer-correction-list').replaceChildren();
 $('organizer-dashboard').hidden=true;$('judge-dashboard').hidden=false;if($('advancement-dashboard'))$('advancement-dashboard').hidden=true;if($('monitor-dashboard'))$('monitor-dashboard').hidden=true;
 const v=await api('reviewer-queue?view=workbench');
 applyStaffJudgingPolicy(v);staffTabs();
 const queue=(v.queue||[]).filter(entry=>staffJudgingPolicy.mode==='all_stages_test'||entry.phase==='final');
 if(!account||role!=='reviewer')return;
 const list=$('judge-list'),pager=$('judge-pagination'),summary=$('judge-count');
 const search=$('judge-search'),filter=$('judge-status');
 const judgeProgEl=$('judge-work-progress'),judgeProgText=$('judge-work-progress-text'),judgeProgPct=$('judge-work-progress-pct'),judgeProgBar=$('judge-work-progress-bar'),judgeTabsEl=$('judge-quick-tabs');
 const roster=$('judge-roster-panel'),workspace=$('judge-detail'),content=$('judge-queue');
 const back=$('judge-back-step'),close=$('judge-back-list');
 const drafts=new Map(),requests=new Set();
 const keyOf=(entry,position)=>entry.id+'|'+(entry.phase||'demo')+'|'+position;
 const navigation=createStaffWorkspace('reviewer',roster,workspace,content,showWork);
 const leaving=event=>{if(drafts.size||requests.size){event.preventDefault();event.returnValue=''}};
 window.addEventListener('beforeunload',leaving);
 const dispose=navigation.dispose;
 navigation.dispose=()=>{
  dispose();drafts.clear();requests.clear();window.removeEventListener('beforeunload',leaving);
 };
 back.onclick=navigation.back;close.onclick=navigation.close;
 let pageNo=staffListPages.reviewer;const perPage=10;
 function songs(entry){
  const works=staffWorks(entry);
  if((entry.phase||'demo')==='demo')return works;
  return [{position:1,song_title:entry.song_title,original_artist:entry.original_artist,song_language:entry.song_language}];
 }
 function progress(entry){
  const items=songs(entry);
  if(!entry.per_video_scoring)return sw(scoredByJudge(entry)?'已評分':'待評分');
  return items.filter(work=>work.my_score).length+' / '+items.length+' · '+sw('已評分');
 }
 function paint(){
  const q=search.value.trim().toLowerCase(),st=filter.value;
  const scoredCount=queue.filter(entry=>scoredByJudge(entry)).length;
  const unscoredCount=queue.length-scoredCount;
  const lang=window.GHVLocale?.lang||'zh';
  if(judgeProgEl&&judgeProgText&&judgeProgPct&&judgeProgBar){
   if(queue.length>0){
    const pct=Math.min(100,Math.round(scoredCount/queue.length*100));
    judgeProgText.textContent=lang==='ne'
     ?`मूल्याङ्कन प्रगति: ${scoredCount} / ${queue.length} सम्पन्न · ${unscoredCount} बाँकी`
     :lang.startsWith('en')
      ?`Judging progress: ${scoredCount} / ${queue.length} scored · ${unscoredCount} remaining`
      :`評分進度：已完成 ${scoredCount} / ${queue.length} 位 · 待評分 ${unscoredCount} 位`;
    judgeProgPct.textContent=pct+'%';
    judgeProgBar.value=pct;
    judgeProgEl.hidden=false;
   }else{
    judgeProgEl.hidden=true;
   }
  }
  if(judgeTabsEl){
   if(queue.length>0){
    const jTabs=[
     ['',sw('全部'),queue.length],
     ['unscored',sw('尚未評分'),unscoredCount],
     ['scored',sw('已評分'),scoredCount]
    ];
    judgeTabsEl.hidden=false;
    judgeTabsEl.replaceChildren(...jTabs.map(([val,label,cnt])=>{
     const b=node('button',null,'roster-chip'+(st===val?' is-active':''));
     b.type='button';b.dataset.judgeStatusTab=val;b.setAttribute('aria-pressed',String(st===val));
     b.append(node('span',label),node('span',String(cnt),'roster-chip-count'));
     b.onclick=()=>{filter.value=val;pageNo=1;paint()};
     return b;
    }));
   }else{
    judgeTabsEl.hidden=true;
    judgeTabsEl.replaceChildren();
   }
  }
  const found=queue.filter(entry=>{
   if(st==='scored'&&!scoredByJudge(entry)||st==='unscored'&&scoredByJudge(entry))return false;
   return !q||[entry.stage_name,entry.id,staffShortId(entry),entry.round_code,...songs(entry).flatMap(work=>[work.song_title,work.original_artist])].some(x=>String(x||'').toLowerCase().includes(q));
  });
  const pages=Math.max(1,Math.ceil(found.length/perPage));
  pageNo=staffListPages.reviewer=Math.min(pageNo,pages);list.replaceChildren();
  summary.textContent=sw('符合資料')+' '+found.length+' / '+queue.length;
  if(!found.length){
   const emptyMsg=!queue.length
    ?(lang==='ne'?'अहिले मूल्याङ्कनका लागि सहभागी छैनन् (आयोजकले आवेदन स्वीकृत गरेपछि यहाँ देखिनेछन्)।':lang.startsWith('en')?'No contestants ready for judging yet (entries appear here once approved by the organizer).':'目前尚無待評分選手（需由主辦方先核准報名，才會出現在此）。')
    :sw('沒有符合條件的資料。');
   list.append(node('p',emptyMsg,'minor'));
  }
  for(const entry of found.slice((pageNo-1)*perPage,pageNo*perPage)){
   const items=songs(entry);
   const scoredItems=items.map(w=>w.my_score?Number(w.my_score.technique||0)+Number(w.my_score.interpretation||0):null).filter(v=>v!==null);
   const liveTotal=!entry.per_video_scoring&&scoredByJudge(entry)
    ?((entry.phase||'demo')==='demo'
     ?Number(entry.demo_technique||0)+Number(entry.demo_interpretation||0)
     :Number(entry.live_technique||0)+Number(entry.live_interpretation||0)+Number(entry.stage_presence||0)+Number(entry.appearance||0))
    :null;
   const bestScore=scoredItems.length?Math.max(...scoredItems):liveTotal;
   const card=node('article',undefined,'roster-entry judge-roster-card');
   card.dataset.applicationId=entry.id;
   const row=staffButton(undefined,'roster-action judge-roster-main',()=>navigation.open(entry,row));
   const body=node('span',undefined,'roster-entry-text');
   body.append(node('strong',entry.stage_name||sw('選手')));
   const shownId=found.some(other=>other.id!==entry.id&&staffShortId(other)===staffShortId(entry))?entry.id:staffShortId(entry);
   const id=node('span',shownId,'roster-mini staff-entry-id');id.title=entry.id;
   body.append(id,node('span',[entry.round_code,staffGroup(entry)].filter(Boolean).join(' · '),'roster-mini'));
   if(Array.isArray(entry.scored_by)&&entry.scored_by.length){
    const names=entry.scored_by.map(j=>j.is_me?(lang==='ne'?`${j.label} (म)`:lang.startsWith('en')?`${j.label} (Me)`:`${j.label}（我）`):j.label).join(lang.startsWith('zh')?'、':', ');
    const byText=lang==='ne'?`निर्णायक: ${names}`:lang.startsWith('en')?`Judged by: ${names}`:`評審：${names}`;
    body.append(node('span',byText,'judge-scored-by'));
   }
   if(items.some(work=>drafts.has(keyOf(entry,work.position))))body.append(node('span',sw('有尚未儲存的分數'),'minor'));
   const scoreLabel=bestScore!==null
    ?(lang==='ne'?`⭐ ${bestScore} / 100 · ${progress(entry)}`:lang.startsWith('en')?`⭐ Best ${bestScore} / 100 · ${progress(entry)}`:`⭐ 最高 ${bestScore} 分 · ${progress(entry)}`)
    :progress(entry);
   const pill=node('span',scoreLabel,bestScore!==null?'pill is-done':'pill');
   row.append(body,pill);
   card.append(row);
   if(items.length){
    const worksStrip=node('div',undefined,'judge-roster-works');
    for(let i=0;i<items.length;i++){
     const w=items[i],pos=w.position||i+1;
     const itemRow=node('span',undefined,'judge-roster-work-row');
     const titleText=w.song_title?`D${pos} · ${w.song_title}`:`Demo ${pos}`;
     const title=node('span',titleText,'judge-roster-work-title');
     title.title=`Demo ${pos} · ${w.song_title||sw('現場評分')}`;
     itemRow.append(title);
     if(w.my_score){
      const tot=Number(w.my_score.technique||0)+Number(w.my_score.interpretation||0);
      const scText=lang==='ne'?`${tot} अङ्क`:lang.startsWith('en')?`${tot} pts`:`${tot} 分`;
      const sc=node('span',scText,'judge-roster-work-score is-scored');
      sc.title=lang==='ne'?`गायन सीप ${w.my_score.technique} / अभिव्यक्ति ${w.my_score.interpretation}`:lang.startsWith('en')?`Technique ${w.my_score.technique} / Expression ${w.my_score.interpretation}`:`技巧 ${w.my_score.technique} / 情感 ${w.my_score.interpretation}`;
      itemRow.append(sc);
     }else{
      itemRow.append(node('span',sw('待評分'),'judge-roster-work-score'));
     }
     const extUrl=safeLink(w.demo_url);
     if(extUrl){
      const extLink=node('a',lang==='ne'?'▶ ↗':lang.startsWith('en')?'▶ ↗':'▶ 影片 ↗','judge-roster-work-link');
      extLink.href=extUrl;extLink.target='_blank';extLink.rel='noopener noreferrer';
      extLink.title=w.song_title||('Demo '+pos);
      itemRow.append(extLink);
     }
     worksStrip.append(itemRow);
    }
    card.append(worksStrip);
   }
   list.append(card);
  }
  makeRosterPager(pager,pageNo,pages,p=>{pageNo=p;paint()});
 }
 function showWork(route){
  const entry=queue.find(item=>item.id===route.id);
  if(!entry){content.append(node('p',sw('沒有符合條件的資料。')));return}
  const phase=entry.phase||'demo',works=songs(entry),demo=phase==='demo';
  const l=window.GHVLocale?.lang||'zh';
  const heading=node('h2',entry.stage_name||sw('選手'));
  const idxInQueue=queue.findIndex(item=>item.id===entry.id);
  const makeSeqNav=()=>{
   if(queue.length<=1||idxInQueue<0)return null;
   const bar=node('div',undefined,'judge-seq-bar');
   const prev=staffButton(l==='ne'?'← अघिल्लो सहभागी':l.startsWith('en')?'← Previous':'← 上一位選手','btn btn-soft',()=>{if(idxInQueue>0)navigation.open(queue[idxInQueue-1]);});
   prev.disabled=idxInQueue<=0;
   const pos=node('span',(idxInQueue+1)+' / '+queue.length,'minor');
   const next=staffButton(l==='ne'?'अर्को सहभागी →':l.startsWith('en')?'Next →':'下一位選手 →','btn btn-primary',()=>{if(idxInQueue<queue.length-1)navigation.open(queue[idxInQueue+1]);});
   next.disabled=idxInQueue>=queue.length-1;
   bar.append(prev,pos,next);
   return bar;
  };
  const topSeq=makeSeqNav();
  if(topSeq)content.append(topSeq);
  content.append(heading,node('p',[staffShortId(entry),entry.round_code,staffGroup(entry),sw(demo?'線上海選':phase==='qualifier'?'現場初賽':'決賽'),progress(entry)].join(' · '),'minor judge-demo-progress'));
  if(Array.isArray(entry.scored_by)&&entry.scored_by.length){
   const names=entry.scored_by.map(j=>j.is_me?(l==='ne'?`${j.label} (म)`:l.startsWith('en')?`${j.label} (Me)`:`${j.label}（我）`):j.label).join('、');
   const byText=l==='ne'?`निर्णायक：${names}`:l.startsWith('en')?`Judged by: ${names}`:`評審：${names}`;
   content.append(node('p',byText,'judge-scored-by judge-scored-by-detail'));
  }
  const scoredTotals=works.map(w=>w.my_score?(Number(w.my_score.technique||0)+Number(w.my_score.interpretation||0)):null).filter(v=>v!==null);
  if(demo&&scoredTotals.length){
   const bestScore=Math.max(...scoredTotals);
   const bestCopy=l==='ne'?`⭐ यस सहभागीको उच्चतम अंक: ${bestScore} / 100`:l.startsWith('en')?`⭐ Contestant highest Demo score: ${bestScore} / 100`:`⭐ 此選手目前最高分作品：${bestScore} / 100 分（系統自動採計最高分）`;
   content.append(node('p',bestCopy,'judge-best-banner'));
  }
  const fairnessText=sw('我與這位選手沒有親屬或利益關係，保證公正評分。');
  function saveErrorMessage(err){
   const code=String(err?.message||'');
   if(code==='self_review_disallowed')return l==='ne'?'आफ्नै आवेदनमा अंक दिन मिल्दैन।':l.startsWith('en')?'You cannot score your own contestant application.':'無法替自己相同信箱的參賽報名評分。';
   if(code==='video_already_scored_or_closed'||code==='already_scored_or_unavailable')return l==='ne'?'यो भिडियो पहिले नै मूल्याङ्कन भइसकेको छ।':l.startsWith('en')?'This video has already been scored or judging is closed.':'這支作品已完成評分或該賽區已封榜。';
   if(code==='invalid_video_score'||code==='invalid_stage_scores'||code==='invalid_score_or_conflict_declaration')return l==='ne'?'कृपया मान्य अंक (0–60 र 0–40) भर्नुहोस्।':l.startsWith('en')?'Please enter valid integer scores within the allowed range.':'請確認分數在規定範圍內（技巧 0–60、情感 0–40）且已勾選確認。';
   return l==='ne'?'अंक सुरक्षित गर्न सकिएन, कृपया फेरि प्रयास गर्नुहोस्।':l.startsWith('en')?'Could not save score. Please try again.':'儲存失敗，請再按一次儲存按鈕。';
  }
  const unscoredCountForBatch=route.view!=='song'&&entry.per_video_scoring&&demo
   ?works.filter((w,i)=>!(entry.demo_entries?.find((item,j)=>(item.position||j+1)===(w.position||i+1))?.my_score)).length
   :0;
  const useBatchSubmit=unscoredCountForBatch>1;
  const batchItems=[];
  let refreshBatchSummary=()=>{};
  function renderSingleWork(target,work,index){
   const position=work.position||index+1;
   const card=node('section',undefined,'judge-demo-card');
   card.dataset.demoPosition=String(position);
   const single=entry.per_video_scoring&&demo;
   const criteria=demo?[['technique','歌唱技巧與音準',60],['interpretation','情感表達與歌曲詮釋',40]]:
    [['technique','歌唱技巧與音準',40],['interpretation','情感表達與歌曲詮釋',30],['stage_presence','舞台表現與台風',20],['appearance','儀態與整體呈現',10]];
   const key=keyOf(entry,position);
   function readStored(record){
    if(single)return record.demo_entries?.find((item,i)=>(item.position||i+1)===position)?.my_score||null;
    const prefix=demo?'demo_':'live_';
    if(record[prefix+'technique']==null)return null;
    return {technique:record[prefix+'technique'],interpretation:record[prefix+'interpretation'],stage_presence:record.stage_presence,appearance:record.appearance};
   }
   const prior=readStored(entry);
   const cardHead=node('div',undefined,'judge-demo-card-head');
   cardHead.append(node('h3',`Demo ${position} / ${works.length} · ${work.song_title||sw('現場評分')}`));
   cardHead.append(node('span',prior?(`✅ ${criteria.reduce((t,[n])=>t+Number(prior[n]||0),0)} / 100`):sw('待評分'),prior?'pill is-done':'pill'));
   card.append(cardHead);
   staffSong(card,work,index+1,works.length);
   if(demo&&works.length>1&&!entry.per_video_scoring){
    card.append(node('p',sw('目前僅能觀看作品。'),'notice'));
    target.append(card);return;
   }
   if(prior){
    const sum=criteria.reduce((total,[name])=>total+Number(prior[name]||0),0);
    const isZhScore=(window.GHVLocale?.lang||'zh').startsWith('zh');
    const detail=criteria.map(([name,label])=>`${sw(label)} ${prior[name]}`).join(isZhScore?' ＋ ':' + ');
    const saved=node('p',`✅ ${sw('已儲存')} · ${sum} / 100 ${sw('分')}${isZhScore?'（':' ('}${detail}${isZhScore?'）':')'}`,'judge-saved-confirmation');
    saved.setAttribute('role','status');card.append(saved);
    target.append(card);return;
   }
   const draft=drafts.get(key);
   const form=node(useBatchSubmit?'div':'form',undefined,'form-grid judge-score-form');
   if(single)form.dataset.demoPosition=String(position);
   form.setAttribute('aria-label',sw('評分')+' '+position);
   const isZhScore=(window.GHVLocale?.lang||'zh').startsWith('zh');
   const inputs=[];
   for(const [name,label,max] of criteria){
    const field=node('label',undefined,'field'),input=node('input');
    input.name=name;input.type='number';input.inputMode='numeric';input.min='0';input.max=String(max);input.step='1';input.required=true;
    input.placeholder='0–'+max;
    input.value=draft?.values[name]??'';
    inputs.push(input);
    field.append(node('span',sw(label)+(isZhScore?'（':' (')+'0–'+max+(isZhScore?'）':')')),input);form.append(field);
   }
   const liveTotal=node('p',undefined,'judge-live-total');
   const updateLiveTotal=()=>{
    const hasAny=inputs.some(i=>i.value!=='');
    const sum=inputs.reduce((t,i)=>t+(Number.isFinite(Number(i.value))?Number(i.value):0),0);
    liveTotal.textContent=l==='ne'?`कुल अंक: ${hasAny?sum:'—'} / 100`:l.startsWith('en')?`Total score: ${hasAny?sum:'—'} / 100`:`目前總分：${hasAny?sum:'—'} / 100 分`;
   };
   updateLiveTotal();
   form.append(liveTotal);
   if(useBatchSubmit){
    const captureBatch=()=>{
     updateLiveTotal();
     const values={};
     for(const input of inputs)values[input.name]=input.value;
     const current={values,checked:Boolean(drafts.get(entry.id+':batch')?.checked)};
     drafts.set(key,current);
     refreshBatchSummary();
     return current;
    };
    inputs.forEach(input=>{input.oninput=captureBatch});
    card.append(form);target.append(card);
    batchItems.push({position,work,key,criteria,inputs,card,capture:captureBatch});
    return;
   }
   const declaration=node('label',undefined,'check'),check=node('input');
   check.type='checkbox';check.name='conflict';check.required=true;check.checked=draft?.checked===true;
   declaration.append(check,node('span',fairnessText));form.append(declaration);
   const feedback=node('p',undefined,'judge-save-feedback');feedback.setAttribute('role','status');
   const save=node('button',sw('儲存評分'),'btn btn-primary judge-score-submit');save.type='submit';
   const actions=node('div',undefined,'staff-score-actions');
   actions.append(save);form.append(feedback,actions);card.append(form);target.append(card);
   function capture(){
    updateLiveTotal();
    const current={values:formValues(form),checked:check.checked};
    drafts.set(key,current);return current;
   }
   function indicator(message,state){
    feedback.textContent=message?sw(message):'';feedback.dataset.state=state||'';
    const running=requests.has(key);
    form.querySelectorAll('input').forEach(input=>{input.disabled=running});
    save.disabled=running;save.textContent=sw(running?'正在儲存…':'儲存評分');
   }
   if(requests.has(key))indicator('正在儲存…','pending');
   else indicator();
   form.oninput=capture;
   form.onsubmit=async event=>{
    event.preventDefault();
    if(requests.has(key))return;
    if(navigator.onLine===false){indicator('目前離線，分數尚未送出。','error');return}
    const pending=capture(),payload={application_id:entry.id,no_conflict:pending.checked,...(single?{position}:{phase})};
    for(const [name] of criteria)payload[name]=Number(pending.values[name]);
    requests.add(key);indicator('正在儲存…','pending');
    try {
     await api(single?'january-video-score':'score',payload);
     if(staffRoute!==navigation||!account||role!=='reviewer')return;
     if(single){
      work.my_score={technique:payload.technique,interpretation:payload.interpretation};
     }else if(demo){
      entry.demo_technique=payload.technique;entry.demo_interpretation=payload.interpretation;
     }else{
      entry.live_technique=payload.technique;entry.live_interpretation=payload.interpretation;
      entry.stage_presence=payload.stage_presence;entry.appearance=payload.appearance;
     }
     drafts.delete(key);requests.delete(key);paint();
     if(navigation.state()?.id===entry.id)navigation.display({focus:false});
     refreshJudgeAdvancement();
     return;
    }catch(err){
     requests.delete(key);
     if(form.isConnected)indicator(saveErrorMessage(err),'error');
    }
   };
  }
  if(route.view==='song'){
   const idx=works.findIndex((work,i)=>(work.position||i+1)===route.detail);
   if(idx>=0)renderSingleWork(content,works[idx],idx);
  }else{
   works.forEach((work,index)=>renderSingleWork(content,work,index));
  }
  if(useBatchSubmit&&batchItems.length){
   const batchKey=entry.id+':batch';
   const batchForm=node('form',undefined,'judge-batch-submit-card');
   const titleText=l==='ne'?`सबै ${batchItems.length} भिडियोको अङ्क एकैपटक पठाउनुहोस्`:l.startsWith('en')?`Submit all ${batchItems.length} Demo scores at once`:`統一確認並送出全部評分（共 ${batchItems.length} 支作品）`;
   batchForm.append(node('h3',titleText,'judge-batch-submit-title'));
   const summary=node('p',undefined,'judge-batch-submit-summary');
   batchForm.append(summary);
   const declaration=node('label',undefined,'check'),check=node('input');
   check.type='checkbox';check.name='conflict';check.required=true;check.checked=drafts.get(batchKey)?.checked===true;
   check.onchange=()=>{drafts.set(batchKey,{checked:check.checked});};
   declaration.append(check,node('span',fairnessText));
   batchForm.append(declaration);
   const feedback=node('p',undefined,'judge-save-feedback');feedback.setAttribute('role','status');
   const defaultBtnLabel=l==='ne'?`सबै अङ्क एकैपटक सुरक्षित गर्नुहोस् (${batchItems.length} भिडियो)`:l.startsWith('en')?`Save all ${batchItems.length} scores at once`:`一次送出全部評分（共 ${batchItems.length} 支）`;
   const saveAll=node('button',defaultBtnLabel,'btn btn-primary judge-score-submit');saveAll.type='submit';
   batchForm.append(feedback,saveAll);
   content.append(batchForm);
   const itemValid=item=>item.criteria.every(([name,,max],idx)=>{
    const raw=String(item.inputs[idx].value??'').trim();
    if(raw==='')return false;
    const n=Number(raw);
    return Number.isInteger(n)&&n>=0&&n<=max;
   });
   refreshBatchSummary=()=>{
    let filled=0,best=-1;
    for(const item of batchItems){
     if(itemValid(item)){
      filled++;
      const sum=item.inputs.reduce((t,inp)=>t+Number(inp.value),0);
      if(sum>best)best=sum;
     }
    }
    const allReady=filled===batchItems.length;
    summary.classList.toggle('is-ready',allReady);
    if(allReady){
     summary.textContent=l==='ne'?`✅ सबै ${batchItems.length} भिडियोको अङ्क भरियो (उच्चतम: ${best} / 100)`:l.startsWith('en')?`✅ All ${batchItems.length} Demos scored (Highest: ${best} / 100)`:`✅ 全部 ${batchItems.length} 支作品皆已填寫完成（最高分：${best} / 100 分），勾選下方確認即可一次送出。`;
    }else{
     summary.textContent=l==='ne'?`अहिले ${filled} / ${batchItems.length} भिडियोको अङ्क भरिएको छ`:l.startsWith('en')?`Scored ${filled} / ${batchItems.length} Demos — fill all scores above, then submit once below.`:`已填寫 ${filled} / ${batchItems.length} 支作品的分數（全部填完後，勾選下方確認即可一次送出）`;
    }
   };
   refreshBatchSummary();
   const setBatchBusy=(busy,msg)=>{
    batchItems.forEach(item=>item.inputs.forEach(inp=>{inp.disabled=busy}));
    check.disabled=busy;
    saveAll.disabled=busy;
    saveAll.textContent=busy?(msg||sw('正在儲存…')):defaultBtnLabel;
   };
   batchForm.onsubmit=async event=>{
    event.preventDefault();
    if(requests.has(batchKey))return;
    if(navigator.onLine===false){feedback.textContent=sw('目前離線，分數尚未送出。');feedback.dataset.state='error';return;}
    for(const item of batchItems){
     for(let i=0;i<item.criteria.length;i++){
      const [,label,max]=item.criteria[i],inp=item.inputs[i],raw=String(inp.value??'').trim(),n=Number(raw);
      if(raw===''||!Number.isInteger(n)||n<0||n>max){
       feedback.textContent=l==='ne'?`कृपया Demo ${item.position} को मान्य अङ्क (0–${max}) भर्नुहोस्।`:l.startsWith('en')?`Please enter a valid score for Demo ${item.position} (${sw(label)} 0–${max}).`:`請先填寫 Demo ${item.position} 的「${label}」（0–${max} 的整數），再一次送出。`;
       feedback.dataset.state='error';
       inp.scrollIntoView({behavior:'smooth',block:'center'});inp.focus();
       return;
      }
     }
    }
    if(!check.checked){
     feedback.textContent=l==='ne'?'कृपया तलको निष्पक्षता पुष्टि बक्समा टिक लगाउनुहोस्।':l.startsWith('en')?'Please check the fairness confirmation box before submitting.':'請先勾選上方的公正評分確認框，再送出。';
     feedback.dataset.state='error';check.focus();return;
    }
    requests.add(batchKey);
    feedback.textContent='';feedback.dataset.state='pending';
    let savedAny=false;
    try{
     for(let idx=0;idx<batchItems.length;idx++){
      const item=batchItems[idx];
      const prog=l==='ne'?`सुरक्षित हुँदैछ ${idx+1} / ${batchItems.length}…`:l.startsWith('en')?`Saving ${idx+1} / ${batchItems.length}…`:`正在儲存第 ${idx+1} / ${batchItems.length} 支…`;
      setBatchBusy(true,prog);
      const payload={application_id:entry.id,position:item.position,no_conflict:true};
      for(let i=0;i<item.criteria.length;i++)payload[item.criteria[i][0]]=Number(item.inputs[i].value);
      await api('january-video-score',payload);
      if(staffRoute!==navigation||!account||role!=='reviewer')return;
      item.work.my_score={technique:payload.technique,interpretation:payload.interpretation};
      drafts.delete(item.key);
      savedAny=true;
     }
     drafts.delete(batchKey);requests.delete(batchKey);
     paint();
     if(navigation.state()?.id===entry.id)navigation.display({focus:false});
     refreshJudgeAdvancement();
     return;
    }catch(err){
     requests.delete(batchKey);
     if(savedAny){
      paint();
      if(navigation.state()?.id===entry.id)navigation.display({focus:false});
      refreshJudgeAdvancement();
      status(saveErrorMessage(err),true);
     }else if(batchForm.isConnected){
      setBatchBusy(false);
      feedback.textContent=saveErrorMessage(err);
      feedback.dataset.state='error';
     }
    }
   };
  }
  const bottomSeq=makeSeqNav();
  if(bottomSeq)content.append(bottomSeq);
 }
 function refreshJudgeAdvancement(){
  if(staffView==='advancement')run(renderAdvancementView);
 }
 const judgeActor=account.id;
 function judgeEntryScoreMeta(entryId){
  const entry=queue.find(e=>e.id===entryId);
  if(!entry)return null;
  const works=songs(entry),phase=entry.phase||'demo',demo=phase==='demo';
  if(entry.per_video_scoring&&demo){
   const totals=works.map(w=>w.my_score?(Number(w.my_score.technique||0)+Number(w.my_score.interpretation||0)):null).filter(v=>v!==null);
   return {done:totals.length>=works.length&&works.length>0,doneCount:totals.length,total:works.length,best:totals.length?Math.max(...totals):null};
  }
  const done=scoredByJudge(entry);
  const sum=done?(demo?(Number(entry.demo_technique||0)+Number(entry.demo_interpretation||0)):(Number(entry.live_technique||0)+Number(entry.live_interpretation||0)+Number(entry.stage_presence||0)+Number(entry.appearance||0))):null;
  return {done,doneCount:done?1:0,total:1,best:sum};
 }
 function renderSheetScoreDrawer(drawer,entryId,{onSaved,onClose,onNextUnscored,hasNextUnscored}){
  const l=window.GHVLocale?.lang||'zh';
  const entry=queue.find(e=>e.id===entryId);
  drawer.replaceChildren();
  if(!entry){onClose();return;}
  const phase=entry.phase||'demo',demo=phase==='demo',works=songs(entry);
  const single=Boolean(entry.per_video_scoring&&demo);
  const criteria=demo?[['technique','歌唱技巧與音準',60],['interpretation','情感表達與歌曲詮釋',40]]:
   [['technique','歌唱技巧與音準',40],['interpretation','情感表達與歌曲詮釋',30],['stage_presence','舞台表現與台風',20],['appearance','儀態與整體呈現',10]];
  const fairnessText=sw('我與這位選手沒有親屬或利益關係，保證公正評分。');

  const head=node('div',undefined,'sheet-drawer-head');
  const titleWrap=node('div');
  titleWrap.append(
   node('h3',`${entry.stage_name||sw('選手')} · ${staffGroup(entry)}（${works.length} ${l==='ne'?'भिडियो':l.startsWith('en')?'Demo(s)':'支作品'}）`),
   node('span',`${staffShortId(entry)} · ${progress(entry)}`,'minor')
  );
  const headActs=node('div',undefined,'sheet-drawer-head-actions');
  if(hasNextUnscored?.()){
   const nextBtn=node('button',l==='ne'?'अर्को बाँकी सहभागी →':l.startsWith('en')?'Next unscored →':'下一位待評分 →','btn btn-soft');
   nextBtn.type='button';nextBtn.onclick=onNextUnscored;
   headActs.append(nextBtn);
  }
  const closeBtn=node('button',l==='ne'?'बन्द ✕':l.startsWith('en')?'Collapse ✕':'收合 ✕','btn btn-soft');
  closeBtn.type='button';closeBtn.onclick=onClose;
  headActs.append(closeBtn);
  head.append(titleWrap,headActs);
  drawer.append(head);

  const grid=node('div',undefined,'sheet-drawer-grid');
  const pendingItems=[];
  let updateDrawerSummary=()=>{};
  works.forEach((work,index)=>{
   const position=work.position||index+1;
   const key=keyOf(entry,position);
   const prior=single
    ?(entry.demo_entries?.find((item,i)=>(item.position||i+1)===position)?.my_score||null)
    :((entry[(demo?'demo_':'live_')+'technique']!=null)?{technique:entry[(demo?'demo_':'live_')+'technique'],interpretation:entry[(demo?'demo_':'live_')+'interpretation'],stage_presence:entry.stage_presence,appearance:entry.appearance}:null);
   const wCard=node('section',undefined,'sheet-drawer-work');
   const wHead=node('div',undefined,'sheet-drawer-work-head');
   wHead.append(
    node('span',`Demo ${position}/${works.length} · ${work.song_title||sw('現場評分')}`),
    node('span',prior?(`✅ ${criteria.reduce((t,[n])=>t+Number(prior[n]||0),0)} / 100`):sw('待評分'),prior?'pill is-done':'pill')
   );
   wCard.append(wHead);
   staffSong(wCard,work,index+1,works.length);
   if(prior){
    const sum=criteria.reduce((t,[n])=>t+Number(prior[n]||0),0);
    const isZhScore=(window.GHVLocale?.lang||'zh').startsWith('zh');
    const detail=criteria.map(([n,lbl])=>`${sw(lbl)} ${prior[n]}`).join(isZhScore?' ＋ ':' + ');
    wCard.append(node('p',`✅ ${sw('已儲存')} · ${sum} / 100 ${sw('分')}${isZhScore?'（':' ('}${detail}${isZhScore?'）':')'}`,'judge-saved-confirmation'));
    grid.append(wCard);return;
   }
   const draft=drafts.get(key);
   const inputsWrap=node('div',undefined,'sheet-drawer-inputs');
   const inputs=[];
   for(const [name,label,max] of criteria){
    const field=node('label',undefined,'field'),inp=node('input');
    inp.name=name;inp.type='number';inp.inputMode='numeric';inp.min='0';inp.max=String(max);inp.step='1';inp.required=true;
    inp.placeholder='0–'+max;inp.value=draft?.values?.[name]??'';
    inputs.push(inp);
    const isZhScore=(window.GHVLocale?.lang||'zh').startsWith('zh');
    field.append(node('span',sw(label)+(isZhScore?'（':' (')+'0–'+max+(isZhScore?'）':')')),inp);
    inputsWrap.append(field);
   }
   const live=node('p',undefined,'sheet-drawer-work-total');
   const syncOne=()=>{
    const hasAny=inputs.some(i=>i.value!=='');
    const sum=inputs.reduce((t,i)=>t+(Number.isFinite(Number(i.value))?Number(i.value):0),0);
    live.textContent=l==='ne'?`कुल अङ्क: ${hasAny?sum:'—'} / 100`:l.startsWith('en')?`Total: ${hasAny?sum:'—'} / 100`:`本支總分：${hasAny?sum:'—'} / 100 分`;
    const values={};inputs.forEach(i=>{values[i.name]=i.value});
    drafts.set(key,{values,checked:Boolean(drafts.get(entry.id+':batch')?.checked)});
    updateDrawerSummary();
   };
   inputs.forEach(inp=>{inp.oninput=syncOne});
   syncOne();
   wCard.append(inputsWrap,live);
   grid.append(wCard);
   pendingItems.push({position,work,key,inputs});
  });
  drawer.append(grid);

  if(!pendingItems.length){
   const meta=judgeEntryScoreMeta(entry.id);
   const doneBar=node('div',undefined,'sheet-drawer-submit-bar');
   doneBar.append(node('p',
    l==='ne'?`✅ सबै अङ्क सुरक्षित भइसकेको छ (उच्चतम: ${meta?.best??'—'} / 100)`:l.startsWith('en')?`✅ All scores saved for this contestant (Highest: ${meta?.best??'—'} / 100)`:`✅ 這位選手全部作品皆已完成評分（最高分：${meta?.best??'—'} / 100 分）。`,
    'judge-batch-submit-summary is-ready'
   ));
   if(hasNextUnscored?.()){
    const nextBtn=node('button',l==='ne'?'अर्को बाँकी सहभागीमा जानुहोस् →':l.startsWith('en')?'Continue to next unscored contestant →':'繼續評下一位待評分選手 →','btn btn-primary');
    nextBtn.type='button';nextBtn.onclick=onNextUnscored;
    doneBar.append(nextBtn);
   }
   drawer.append(doneBar);
   return;
  }

  const batchKey=entry.id+':batch';
  const bar=node('form',undefined,'sheet-drawer-submit-bar');
  const summaryEl=node('p',undefined,'judge-batch-submit-summary');
  bar.append(summaryEl);
  const decl=node('label',undefined,'check'),chk=node('input');
  chk.type='checkbox';chk.name='conflict';chk.required=true;chk.checked=drafts.get(batchKey)?.checked===true;
  chk.onchange=()=>{drafts.set(batchKey,{checked:chk.checked})};
  decl.append(chk,node('span',fairnessText));
  bar.append(decl);
  const fb=node('p',undefined,'judge-save-feedback');fb.setAttribute('role','status');
  const actions=node('div',undefined,'sheet-drawer-submit-actions');
  const defaultLbl=pendingItems.length>1
   ?(l==='ne'?`सबै अङ्क एकैपटक सुरक्षित गर्नुहोस् (${pendingItems.length} भिडियो)`:l.startsWith('en')?`Save all ${pendingItems.length} scores at once`:`一次送出全部評分（共 ${pendingItems.length} 支）`)
   :sw('儲存評分');
  const saveBtn=node('button',defaultLbl,'btn btn-primary');saveBtn.type='submit';
  actions.append(saveBtn);
  bar.append(fb,actions);
  drawer.append(bar);

  updateDrawerSummary=()=>{
   let filled=0,best=-1;
   for(const item of pendingItems){
    const ok=criteria.every(([, ,max],idx)=>{
     const raw=String(item.inputs[idx].value??'').trim();
     if(raw==='')return false;
     const n=Number(raw);
     return Number.isInteger(n)&&n>=0&&n<=max;
    });
    if(ok){
     filled++;
     const sum=item.inputs.reduce((t,i)=>t+Number(i.value),0);
     if(sum>best)best=sum;
    }
   }
   const allReady=filled===pendingItems.length;
   summaryEl.classList.toggle('is-ready',allReady);
   summaryEl.textContent=allReady
    ?(l==='ne'?`✅ सबै ${pendingItems.length} भिडियो भरियो (उच्चतम: ${best} / 100)`:l.startsWith('en')?`✅ All ${pendingItems.length} Demo(s) scored (Highest: ${best} / 100)`:`✅ 全部 ${pendingItems.length} 支作品皆已填寫（最高分：${best} / 100 分），勾選確認即可一次送出。`)
    :(l==='ne'?`भरिएको: ${filled} / ${pendingItems.length}`:l.startsWith('en')?`Filled ${filled} / ${pendingItems.length} Demo(s) above`:`已填寫 ${filled} / ${pendingItems.length} 支作品的分數`);
  };
  updateDrawerSummary();

  bar.onsubmit=async event=>{
   event.preventDefault();
   if(requests.has(batchKey))return;
   if(navigator.onLine===false){fb.textContent=sw('目前離線，分數尚未送出。');fb.dataset.state='error';return;}
   for(const item of pendingItems){
    for(let i=0;i<criteria.length;i++){
     const [,label,max]=criteria[i],inp=item.inputs[i],raw=String(inp.value??'').trim(),n=Number(raw);
     if(raw===''||!Number.isInteger(n)||n<0||n>max){
      fb.textContent=l==='ne'?`कृपया Demo ${item.position} को मान्य अङ्क (0–${max}) भर्नुहोस्।`:l.startsWith('en')?`Please enter a valid score for Demo ${item.position} (${sw(label)} 0–${max}).`:`請先填寫 Demo ${item.position} 的「${label}」（0–${max} 的整數）。`;
      fb.dataset.state='error';inp.scrollIntoView({behavior:'smooth',block:'center'});inp.focus();return;
     }
    }
   }
   if(!chk.checked){
    fb.textContent=l==='ne'?'कृपया निष्पक्षता पुष्टि बक्समा टिक लगाउनुहोस्।':l.startsWith('en')?'Please check the fairness confirmation box.':'請先勾選上方的公正評分確認框。';
    fb.dataset.state='error';chk.focus();return;
   }
   requests.add(batchKey);
   pendingItems.forEach(it=>it.inputs.forEach(inp=>{inp.disabled=true}));
   chk.disabled=true;saveBtn.disabled=true;fb.textContent='';fb.dataset.state='pending';
   let savedAny=false;
   try{
    for(let idx=0;idx<pendingItems.length;idx++){
     const item=pendingItems[idx];
     saveBtn.textContent=pendingItems.length>1
      ?(l==='ne'?`सुरक्षित हुँदैछ ${idx+1}/${pendingItems.length}…`:l.startsWith('en')?`Saving ${idx+1}/${pendingItems.length}…`:`正在儲存第 ${idx+1} / ${pendingItems.length} 支…`)
      :sw('正在儲存…');
     const payload={application_id:entry.id,no_conflict:true,...(single?{position:item.position}:{phase})};
     for(let i=0;i<criteria.length;i++)payload[criteria[i][0]]=Number(item.inputs[i].value);
     await api(single?'january-video-score':'score',payload);
     if(staffRoute!==navigation||!account||role!=='reviewer')return;
     if(single){item.work.my_score={technique:payload.technique,interpretation:payload.interpretation};}
     else if(demo){entry.demo_technique=payload.technique;entry.demo_interpretation=payload.interpretation;}
     else{entry.live_technique=payload.technique;entry.live_interpretation=payload.interpretation;entry.stage_presence=payload.stage_presence;entry.appearance=payload.appearance;}
     drafts.delete(item.key);
     savedAny=true;
    }
    drafts.delete(batchKey);requests.delete(batchKey);
    paint();refreshJudgeAdvancement();
    onSaved();
   }catch(err){
    requests.delete(batchKey);
    const code=String(err?.message||'');
    const msg=code==='self_review_disallowed'?'無法替自己相同信箱的參賽報名評分。':code==='video_already_scored_or_closed'||code==='already_scored_or_unavailable'?'這支作品已完成評分或該賽區已封榜。':'儲存失敗，請再試一次。';
    if(savedAny){paint();refreshJudgeAdvancement();onSaved();status(msg,true);}
    else{
     pendingItems.forEach(it=>it.inputs.forEach(inp=>{inp.disabled=false}));
     chk.disabled=false;saveBtn.disabled=false;saveBtn.textContent=defaultLbl;
     fb.textContent=msg;fb.dataset.state='error';
    }
   }
  };
 }
 window.GHVSheetViewer?.mount({
  mode:'reviewer',
  allowed:()=>role==='reviewer'&&account?.id===judgeActor,
  expire:expireStaffSession,
  download:(btn)=>downloadStaffExcel('reviewer',btn),
  getEntries:()=>queue,
  getScoreMeta:judgeEntryScoreMeta,
  renderDrawer:renderSheetScoreDrawer
 });
 search.oninput=()=>{pageNo=1;paint()};filter.onchange=search.oninput;
 paint();refreshJudgeAdvancement();
 window.staffRelocalize=()=>{paint();navigation.display({focus:false});refreshJudgeAdvancement()};
}


if(page==='member'){
 role='member';setupAuth();
 $('member-manage-delete')?.addEventListener('click',()=>{
  if(!account||account.role!=='member'){status(mt('errLogin'),true);return;}
  if(!confirm(mt('accountEraseConfirm')))return;
  const phrase=prompt(mt('accountErasePhrase'));
  if(phrase!=='DELETE'){status(mt('accountCanceled'));return;}
  run(async()=>{
   const result=await api('delete-my-data',{});
   if(result.deletedTestData!==true)throw Error('readback_mismatch');
   account=null;challenge=null;authUI(false);authForms(true);
   status(mt('accountErased'));
  });
 });
 window.addEventListener('ghv:languagechange',()=>{
  if(statusBox&&!statusBox.dataset.l)statusBox.hidden=true;
  document.querySelectorAll('.song-language-other').forEach(input=>{
   input.setAttribute('aria-label',mt('songLangOtherLabel'));
  });
  for(const el of document.querySelectorAll('[data-supplement-deadline]'))el.textContent=supplementDeadline({video_supplement_deadline:Number(el.dataset.supplementDeadline)});
  if(account&&account.role==='member'){
   const activeSupplement=[...document.querySelectorAll('form[data-supplement-form]')].some(f=>f.dataset.supplementDirty==='true'||f.dataset.streamUploading==='true'||f.dataset.streamPending==='true');
   if(document.querySelector('[data-editing]')||activeSupplement)return;
   renderMember().catch(e=>status(friendlyError(e),true));
  }
 });
 $('member-manage-close')?.addEventListener('click',()=>{
  if(!account||account.role!=='member'){status(mt('errLogin'),true);return;}
  if(!confirm(mt('accountCloseConfirm')))return;
  if(prompt(mt('accountClosePhrase'))!=='CLOSE'){status(mt('accountCanceled'));return;}
  run(async()=>{const result=await api('close-my-account',{});if(result.closedTestAccount!==true||result.retainedContestHistory!==true)throw Error('readback_mismatch');account=null;challenge=null;authUI(false);authForms(true);status(mt('accountClosed'));});
 });
 $('eligibility-upload-submit')?.addEventListener('click',()=>{
  const file=$('eligibility-upload-file')?.files?.[0];
  const button=$('eligibility-upload-submit');
  if(!eligibilityUploadEnabled||!button?.dataset.applicationId){
   status(mt('proofUploadNotReady'),true);return;
  }
  if(!file||!['application/pdf','image/jpeg','image/png'].includes(file.type)||file.size<100||file.size>5*1024*1024){
   status(mt('proofUploadInvalid'),true);return;
  }
  if(!confirm(mt('proofUploadConfirm')))return;
  run(async()=>{
   const url='/api/e2e/demo-upload?kind=eligibility&application='+encodeURIComponent(button.dataset.applicationId);
   const response=await fetch(url,{method:'POST',credentials:'same-origin',
    headers:{'Content-Type':file.type},body:file,cache:'no-store'});
   let result;
   try{result=await response.json()}catch{throw new Error('proof_upload_failed')}
   if(!response.ok||result.ok!==true||result.kind!=='eligibility'||result.private!==true||result.stored!==true)
    throw new Error(result.error||'proof_upload_failed');
   const check=await api('applications');
   const own=(check.applications||[]).find(a=>a.id===button.dataset.applicationId);
   if(!own?.has_eligibility_file)throw new Error('readback_mismatch');
   $('eligibility-upload-file').value='';
   await renderMember();
   status(mt('proofUploadDone'));
  });
 });
const application=$('application-form'),details=$('application-details'),start=$('start-application');
 prepareLanguageSelects(application);
 $('demo-add')?.addEventListener('click',addDemoSlot);
 document.querySelectorAll('[data-demo-remove]').forEach(button=>{
  button.addEventListener('click',()=>removeDemoSlot(button.closest('[data-demo-slot]')));
 });
 updateDemoCount();
 // No second click: for a member without an entry, the form is already visible.
 // This optional CTA is now only a shortcut to the expanded registration form.
 start?.addEventListener('click',()=>{
  if(details.hidden)return;
  details.scrollIntoView({block:'start',behavior:'smooth'});
  setTimeout(()=>application.querySelector('[name=stage_name]')?.focus({preventScroll:true}),180);
 });
 application.addEventListener('submit',e=>{e.preventDefault();
 const submitButton=application.querySelector('button[type="submit"]');
 if(submitButton?.dataset.entriesBlocked==='true'){status(memberRecoveryText('failed'),true);window.GHVShowValidationAlert?.(2,memberRecoveryText('failed'));return;}
 if(submitButton?.dataset.windowBlocked==='true'){status(mt('registrationWindowClosed'),true);window.GHVShowValidationAlert?.(2,mt('registrationWindowClosed'));return;}
 let streamReceipts=[];try{streamReceipts=streamMemberUI?.receipts()||[]}catch(e){const msg=friendlyError(e);status(msg,true);window.GHVShowValidationAlert?.(2,msg);return;}
 const selectedDemos=collectDemoEntries(application);
 const multiAllowed=fiveDemoEnabled&&(!fiveDemoJanuaryOnly||application.elements.namedItem('round_code')?.value==='2027-01');
 if(selectedDemos.length>1&&!multiAllowed){
  status(mt('demoMultiCannotSave'),true);
  window.GHVShowValidationAlert?.(1,mt('demoMultiCannotSave'));
  $('demo-storage-notice')?.scrollIntoView({block:'center',behavior:'smooth'});
  return;
 }
 run(async()=>{
 const l=window.GHVLocale?.lang||'zh';
 const origLabel=submitButton?submitButton.textContent:'';
 if(submitButton){
  submitButton.disabled=true;
  submitButton.textContent=l==='ne'?'⏳ आवेदन पठाउँदैछौँ, कृपया पर्खनुहोस्…':l.startsWith('en')?'⏳ Submitting your application, please wait…':'⏳ 正在確認送出報名，請稍候…';
 }
 let saved,verified=null,needsCheck=false;
 const submittingAccount=account?.id;
 try{
  const v=formValues(application);v.song_language=songLanguageValue(application.querySelector('[name="song_language"]'));
  if(typeof v.birth_date==='string'&&application.elements.birth_date?._normalizeBirth){
   const norm=application.elements.birth_date._normalizeBirth(v.birth_date);
   if(norm?.iso)v.birth_date=norm.iso;
  }
  const data={...v,locale:window.GHVLocale?.lang||'en',frontline_2027:frontlineFormEnabled,video_confirmed:application.querySelector('[name=video_confirmed]')?.checked===true,profile_consent:application.querySelector('[name=profile_consent]')?.checked===true,adult_confirmed:application.querySelector('[name=adult_confirmed]').checked,student_confirmed:application.querySelector('[name=student_confirmed]').checked,nonreligious_song_ack:application.querySelector('[name=nonreligious_song_ack]')?.checked===true,no_exclusive_contract:application.querySelector('[name=no_exclusive_contract]').checked};
  for(const key of Object.keys(data))if(/^demo_[2-5]_(title|artist|language|url)$/.test(key))delete data[key];
  if(multiAllowed)data.demo_entries=selectedDemos;
  if(streamReceipts.length){data.stream_receipts=streamReceipts;data.demo_url=selectedDemos[0].demo_url;}
  saved=await api('applications',data);
  if(typeof saved.application_id!=='string'||!saved.application_id.trim())throw Error('readback_mismatch');
  if(streamReceipts.length)try{
   verified=await api('applications');const record=verified.applications?.find(a=>a.id===saved.application_id);
   if(!record)throw Error('readback_mismatch');
   for(const receipt of streamReceipts){
    const actual=record.demo_entries?.[receipt.position-1]?.demo_url||(receipt.position===1?record.demo_url:null);
    const expected=new URL('/api/e2e/stream-playback-test',location.origin);expected.searchParams.set('application',saved.application_id);expected.searchParams.set('position',String(receipt.position));
    if(!actual||new URL(actual,location.origin).href!==expected.href)throw Error('readback_mismatch');
   }
  }catch{needsCheck=true}
 }catch(err){
  const msg=friendlyError(err);
  const fieldName=err?.field||({
   muse_phone_invalid:'contact_phone',
   muse_email_invalid:'contact_email',
   birth_date_invalid:'birth_date',
   age_below_18:'birth_date',
   invalid_location_detail:'location_detail',
   invalid_demo_url:'demo_url',
   video_self_recording_confirmation_required:'video_confirmed',
   contract_declaration_required:'no_exclusive_contract',
   song_policy_declaration_required:'nonreligious_song_ack'
  })[err?.message];
  const targetField=fieldName?application.elements.namedItem(fieldName):null;
  if(targetField&&targetField.nodeType===1&&window.GHVReportEntryField)window.GHVReportEntryField(targetField,msg);
  else window.GHVShowValidationAlert?.(2,msg);
  throw err;
 }finally{
  if(submitButton){
   submitButton.disabled=submitButton.dataset.windowBlocked==='true'||submitButton.dataset.entriesBlocked==='true';
   submitButton.textContent=origLabel||mt('save');
  }
 }
 if(!account||account.id!==submittingAccount)return;
 $('application-details').hidden=true;
 window.GHVMemberDraft?.complete();application.reset();demoSlots().forEach(card=>removeDemoSlot(card));
 application.querySelectorAll('select[name$="_language"],select[name="song_language"]').forEach(select=>select._syncOtherLanguage?.());toggle();
 status('✅ '+mt('saved')+' '+mt('entryId')+': '+saved.application_id);
 showEntryConfirmation(saved.application_id,needsCheck);
 try{await renderMember(verified)}catch{status(memberRecoveryText('failed'),true)}
 })});
 const toggle=()=>{const community=$('category').value==='community',modern=frontlineFormEnabled;const adult=application.querySelector('[name=adult_confirmed]'),student=application.querySelector('[name=student_confirmed]');$('community-statement').hidden=modern||!community;$('university-statement').hidden=modern||community;adult.required=!modern&&community;student.required=!modern&&!community;if(modern){adult.checked=false;student.checked=false;}else if(community)student.checked=false;else adult.checked=false;};
 $('category').addEventListener('change',toggle);toggle();
 // The #register deep link is handled by the same always-visible registration section.
 loadSession();
}else if(page==='back'){
 window.addEventListener('ghv:languagechange',()=>{if(statusBox&&!statusBox.dataset.l)statusBox.hidden=true;applyStaffJudgingPolicy();staffTabs();if(account){if(staffView==='monitor'){window.GHVOrganizerMonitor?.relocalize();window.GHVPaidServices?.relocalize()}else if(staffView==='advancement')run(renderAdvancementView);else{window.staffRelocalize?.();streamDiagRelocalize?.();window.GHVPaidServices?.relocalize();window.GHVSheetViewer?.relocalize()}}});
 setupAuth();staffTabs();
 document.querySelectorAll('[data-role-tab]').forEach(button=>button.addEventListener('click',()=>{
  const next=button.dataset.roleTab;
  if(!account)return;
  if(next===role&&staffView==='role')return;
  run(async()=>{
   staffView='role';
   if(next!==role){
    const v=await api('switch-role',{role:next});
    const updated=await api('me');
    account=updated.account||v.account;role=account.role;trackStaffSession(updated);
   }
   applyStaffJudgingPolicy();staffTabs();await dashboard();
   const l=window.GHVLocale?.lang||'zh';
   status(l==='ne'?(role==='organizer'?'आयोजक समीक्षामा सारियो।':'मूल्याङ्कनमा सारियो।'):l.startsWith('en')?(role==='organizer'?'Switched to Organizer Review.':'Switched to Judging.'):('已切換為'+(role==='organizer'?'主辦審核':'評審打分')+'。'));
  });
 }));
 document.querySelector('[data-advancement-tab="advancement"]')?.addEventListener('click',()=>{
  if(!account||staffJudgingPolicy.mode!=='all_stages_test'||staffView==='advancement')return;
  run(async()=>{
   staffView='advancement';
   applyStaffJudgingPolicy();staffTabs();await dashboard();
   const l=window.GHVLocale?.lang||'zh';
   status(l==='ne'?'उत्तीर्ण सूचीमा सारियो।':l.startsWith('en')?'Switched to Advancing List.':'已切換為海選晉級名單。');
  });
 });
 document.querySelector('[data-monitor-tab="monitor"]')?.addEventListener('click',()=>{
  if(!account||!canViewMonitor()||staffView==='monitor')return;
  run(async()=>{
   staffView='monitor';
   applyStaffJudgingPolicy();staffTabs();await dashboard();
   const l=window.GHVLocale?.lang||'zh';
   status(l==='ne'?'प्रणाली निगरानीमा सारियो।':l.startsWith('en')?'Switched to System Monitor.':'已切換為系統監控。');
  });
 });
 $('paid-services-top-alert-link')?.addEventListener('click',event=>{
  if(!account||!canViewMonitor())return;
  event.preventDefault();
  run(async()=>{
   staffView='monitor';
   applyStaffJudgingPolicy();staffTabs();await dashboard();
   requestAnimationFrame(()=>$('organizer-paid-services')?.scrollIntoView({block:'start',behavior:'smooth'}));
  });
 });
 $('advancement-refresh-btn')?.addEventListener('click',()=>{if(account)run(renderAdvancementView)});
 loadSession();
 for(const button of document.querySelectorAll('[data-staff-excel]')){
  button.addEventListener('click',()=>downloadStaffExcel(button.dataset.staffExcel,button));
 }
}
// Deep links to a rules topic should open it, rather than show a closed summary.
function setupRuleNavigation(){
 const openRuleFromHash=(fromClick=false)=>{
  let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return;}
  const row=id?document.getElementById(id):null;
  if(!row||!row.matches('details.news-row'))return;
  row.open=true;
  requestAnimationFrame(()=>{
   row.scrollIntoView({block:'start',behavior:'auto'});
   if(fromClick)row.querySelector('summary')?.focus({preventScroll:true});
  });
 };
 window.addEventListener('hashchange',()=>openRuleFromHash(true));
 // A second tap on the same hash must still reopen its disclosure.
 document.querySelectorAll('.news-quick-grid>a, .award-followups a').forEach(link=>{
  link.addEventListener('click',()=>{
   const hash=link.getAttribute('href')||'';
   const row=hash.startsWith('#')?document.getElementById(decodeURIComponent(hash.slice(1))):null;
   if(!row||!row.matches('details.news-row'))return;
   row.open=true;
   requestAnimationFrame(()=>{
    row.scrollIntoView({block:'start',behavior:'auto'});
    row.querySelector('summary')?.focus({preventScroll:true});
   });
  });
 });
 openRuleFromHash(false);
}
})();
