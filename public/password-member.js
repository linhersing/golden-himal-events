/* Progressive no-email member login. Fail closed until the Worker explicitly enables it.
 * Never store passwords or recovery codes in localStorage / logs.
 */
(()=>{'use strict';
const byId=id=>document.getElementById(id);
const portal=byId('password-portal'),email=byId('email-signin-wrap');
if(!portal||!email)return;
const dict={
 zh:{title:'使用帳號與密碼',intro:'不需要 Email。請使用自己設定的帳號和密碼進行測試報名。',login:'登入',create:'建立測試帳號',recover:'忘記密碼？使用救援碼',username:'帳號（英文字母開頭，4–32 碼）','password':'密碼（至少15個字元）',passwordAgain:'再次輸入密碼',doLogin:'登入我的帳號',doCreate:'建立測試帳號',doRecover:'重設密碼',recoverCode:'註冊時保存的救援碼','newPassword':'新密碼（至少15個字元）',ready:'此網站只開放測試報名，不是真正的比賽登記。',notReady:'帳號密碼報名功能正在準備中，現在仍只接受受邀帳號測試。',rescueTitle:'請先保存這組一次性救援碼',rescueHint:'這組碼只顯示這一次。請安全保存，忘記密碼時會用到；不要傳給客服或其他人。',copyCode:'複製救援碼',continue:'我已保存，進入會員中心',copied:'已複製。請存到安全位置。',mismatch:'兩次密碼不一致。',unknown:'目前無法完成操作，請再試一次。',errors:{invalid_username:'帳號必須以英文字母開頭，使用4–32個小寫英文字母、數字或 . _ - 。','invalid_password':'請設定至少15個字元的密碼。',invalid_credentials:'帳號或密碼不正確。',invalid_recovery:'帳號或救援碼不正確。',username_taken:'這個帳號已被使用，請換一個。',username_taken_or_storage_error:'帳號建立失敗或已有使用者，請換一個再試。',too_many_password_attempts:'操作太頻繁，請稍後再試。',account_temporarily_locked:'為保護帳號，暫時禁止登入，請15分鐘後再試。',human_check_required:'請完成真人驗證再試。',password_test_not_ready:'帳號密碼測試服務尚未開通。'}},
 en:{title:'Username & password',intro:'No Email required. Choose your own username and password to rehearse registration.',login:'Log in',create:'Create TEST account',recover:'Forgot password? Use recovery code',username:'Username (4–32 characters)','password':'Password (15+ characters)',passwordAgain:'Confirm password',doLogin:'Log in',doCreate:'Create TEST account',doRecover:'Reset password',recoverCode:'Your saved recovery code','newPassword':'New password (15+ characters)',ready:'TEST applications only. This is not official registration.',notReady:'Username signup is being prepared. Invited Email accounts can still test.',rescueTitle:'Save your one-time recovery code now',rescueHint:'This code appears only once. Keep it secure. Never share it with anyone, including staff.',copyCode:'Copy code',continue:'I saved it — open my account',copied:'Copied. Save it somewhere secure.',mismatch:'Passwords do not match.',unknown:'Could not finish. Please try again.',errors:{invalid_username:'Use 4–32 lowercase letters, digits, dots, underscores or hyphens, starting with a letter.','invalid_password':'Use a password with at least 15 characters.',invalid_credentials:'Incorrect username or password.',invalid_recovery:'Incorrect username or recovery code.',username_taken:'This username is already taken.',username_taken_or_storage_error:'Could not create account. Please try another username.',too_many_password_attempts:'Too many attempts. Try later.',account_temporarily_locked:'Account temporarily locked. Try in 15 minutes.',human_check_required:'Please complete human verification.',password_test_not_ready:'Username TEST login is not available yet.'}},
 ne:{title:'प्रयोगकर्ता नाम र पासवर्ड',intro:'इमेल आवश्यक छैन। परीक्षणका लागि आफ्नो प्रयोगकर्ता नाम र पासवर्ड प्रयोग गर्नुहोस्।',login:'लगइन',create:'परीक्षण खाता बनाउनुहोस्',recover:'पासवर्ड बिर्सनुभयो? रिकभरी कोड',username:'प्रयोगकर्ता नाम (४–३२ अक्षर)','password':'पासवर्ड (कम्तीमा १५ अक्षर)',passwordAgain:'फेरि पासवर्ड',doLogin:'लगइन गर्नुहोस्',doCreate:'परीक्षण खाता बनाउनुहोस्',doRecover:'पासवर्ड परिवर्तन गर्नुहोस्',recoverCode:'तपाईंको रिकभरी कोड','newPassword':'नयाँ पासवर्ड (१५+ अक्षर)',ready:'परीक्षण मात्र; आधिकारिक दर्ता होइन।',notReady:'यो सुविधा तयार हुँदैछ। निमन्त्रित इमेल खाताबाट परीक्षण गर्न सकिन्छ।',rescueTitle:'अहिले रिकभरी कोड सुरक्षित राख्नुहोस्',rescueHint:'यो कोड एक पटक मात्र देखाइन्छ। कर्मचारीसँग समेत नबाँड्नुहोस्।',copyCode:'कोड प्रतिलिपि गर्नुहोस्',continue:'कोड सुरक्षित भयो — मेरो खाता',copied:'प्रतिलिपि भयो। सुरक्षित राख्नुहोस्।',mismatch:'दुई पासवर्ड मिलेनन्।',unknown:'काम पूरा भएन, फेरि प्रयास गर्नुहोस्।',errors:{invalid_username:'प्रयोगकर्ता नाम ४–३२ अक्षरको हुनुपर्छ।','invalid_password':'कम्तीमा १५ अक्षरको पासवर्ड चाहिन्छ।',invalid_credentials:'गलत प्रयोगकर्ता नाम वा पासवर्ड।',invalid_recovery:'गलत प्रयोगकर्ता नाम वा रिकभरी कोड।',username_taken:'यो प्रयोगकर्ता नाम प्रयोग भइसकेको छ।',username_taken_or_storage_error:'खाता बनाउन सकिएन।',too_many_password_attempts:'धेरै प्रयास भयो, पछि प्रयास गर्नुहोस्।',account_temporarily_locked:'खाता अस्थायी रूपमा बन्द गरिएको छ।',human_check_required:'मानव प्रमाणीकरण पूरा गर्नुहोस्।',password_test_not_ready:'यो सुविधा अझै खुला छैन।'}}};
const shell={
 zh:{step:'① 登入',pendingIntro:'目前僅開放受邀 Email 驗證登入測試。一般民眾的 Email＋密碼註冊尚未開通。',readyIntro:'目前是帳號密碼內部測試。正式註冊將另外加入 Email 驗證，現在仍不開放一般報名。',legacy:'受邀 Email 登入（測試用）'},
 en:{step:'1 · Sign in',pendingIntro:'Invited testers can sign in using Email. Public Email + password registration is not open yet.',readyIntro:'Username/password is available for internal testing only. Public signup will require separate Email verification later.',legacy:'Invited Email sign-in (TEST)'},
 ne:{step:'१ · लगइन',pendingIntro:'हाल आमन्त्रित व्यक्तिले मात्र इमेलबाट परीक्षण लगइन गर्न सक्छन्। सार्वजनिक इमेल र पासवर्ड दर्ता अझै खुलेको छैन।',readyIntro:'प्रयोगकर्ता नाम र पासवर्ड अहिले आन्तरिक परीक्षणका लागि मात्र हो। सार्वजनिक दर्ताका लागि पछि इमेल प्रमाणीकरण चाहिन्छ।',legacy:'आमन्त्रित इमेल लगइन (परीक्षण)'}
};
const officialDict={
 zh:{intro:'免收驗證信！直接設定自己的帳號與密碼即可快速登入報名。',create:'建立參賽帳號',doCreate:'建立參賽帳號',ready:'請務必妥善保存建立帳號時顯示的一次性救援碼，忘記密碼時可使用。',notReady:'帳號密碼報名功能正在準備中，目前請先使用 Email 登入報名。',errors:{password_test_not_ready:'帳號密碼報名服務尚未開通。'}},
 en:{intro:'No email code required — create your own username and password to sign in and apply right away.',create:'Create contestant account',doCreate:'Create contestant account',ready:'Keep your one-time recovery code safe in case you ever need to reset your password.',notReady:'Username signup is being prepared. Please sign in with Email to apply.',errors:{password_test_not_ready:'Username signup is not available yet.'}},
 ne:{intro:'इमेल कोड नचाहिने — आफ्नै प्रयोगकर्ता नाम र पासवर्ड बनाएर तुरुन्तै दर्ता गर्नुहोस्।',create:'सहभागी खाता बनाउनुहोस्',doCreate:'सहभागी खाता बनाउनुहोस्',ready:'पासवर्ड बिर्सेमा प्रयोग गर्न एकपटकको रिकभरी कोड सुरक्षित राख्नुहोस्।',notReady:'प्रयोगकर्ता नाम दर्ता तयार हुँदैछ। अहिले इमेलबाट लगइन गर्नुहोस्।',errors:{password_test_not_ready:'यो सुविधा अझै खुला छैन।'}}
};
const officialShell={
 zh:{step:'① 登入',pendingIntro:'請使用 Email 驗證碼登入開始正式報名。',readyIntro:'請使用帳號密碼登入，或展開下方改用 Email 驗證碼登入。',legacy:'使用 Email 驗證碼登入'},
 en:{step:'1 · Sign in',pendingIntro:'Sign in with your Email verification code to submit your official entry.',readyIntro:'Sign in with username/password, or expand below to use an Email verification code.',legacy:'Sign in with Email verification code'},
 ne:{step:'१ · लगइन',pendingIntro:'आधिकारिक आवेदनका लागि इमेल प्रमाणीकरण कोडबाट लगइन गर्नुहोस्।',readyIntro:'प्रयोगकर्ता नाम र पासवर्डबाट लगइन गर्नुहोस्, वा तल इमेल प्रमाणीकरण कोड प्रयोग गर्नुहोस्।',legacy:'इमेल प्रमाणीकरण कोडबाट लगइन'}
};
const formValue=(form,name)=>String(new FormData(form).get(name)||'');
const isOfficial=()=>document.body?.dataset.ghvOfficialMode==='true';
let lang='zh',widgetId,challengeToken,ready=false;
function translation(){lang=window.GHVLocale?.lang||'zh';if(!dict[lang])lang='en';const base=dict[lang];if(!isOfficial())return base;const ov=officialDict[lang]||officialDict.en;return {...base,...ov,errors:{...base.errors,...(ov.errors||{})}}}
function apply(){
 const t=translation(),ui=isOfficial()?(officialShell[lang]||officialShell.en):shell[lang];
 portal.querySelectorAll('[data-pw]').forEach(el=>{el.textContent=t[el.dataset.pw]||el.dataset.pw});
 portal.querySelectorAll('[data-pw-ph]').forEach(el=>el.placeholder=t[el.dataset.pwPh]||'');
 const intro=byId('member-auth-intro');if(intro&&!intro.dataset.l)intro.textContent=ready?ui.readyIntro:ui.pendingIntro;
 const step=byId('step-login');if(step)step.textContent=ui.step;
 const legacy=byId('email-legacy-summary');if(legacy&&!legacy.dataset.l)legacy.textContent=ui.legacy;
}
function message(s,bad=false){const box=byId('password-feedback');box.hidden=false;box.textContent=s;box.className='feedback'+(bad?' error':' success');}
function panel(name){for(const id of ['password-login-form','password-register-form','password-recover-form'])byId(id).hidden=(id!=='password-'+name+'-form');portal.querySelectorAll('[data-pw-tab]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.pwTab===name)));messageBoxHide();}
function messageBoxHide(){byId('password-feedback').hidden=true;}
async function call(path,payload){const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),30000);try{const r=await fetch('/api/e2e/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'same-origin',cache:'no-store',signal:ctl.signal});const data=await r.json();if(!r.ok||data.ok!==true)throw Error(data.error||'unknown');return data}finally{clearTimeout(timer)}}
let busy=false;
async function submit(path,form){if(busy)return;const t=translation(),button=form.querySelector('[type=submit]');busy=true;button.disabled=true;try{
 const payload={username:formValue(form,'username'),'password':formValue(form,'password')};
 if(path==='password-register'){
  if(payload.password!==formValue(form,'confirm'))throw Error('mismatch');
  payload.turnstile_token=challengeToken;
 }else if(path==='password-recover')payload.recovery_code=formValue(form,'recovery_code');
 const result=await call(path,payload);
 if(result.recovery_code){
  byId('password-recovery-output').textContent=result.recovery_code;
  byId('password-rescue-screen').hidden=false;
  byId('password-auth-screen').hidden=true;
  byId('password-auth-disclaimer').hidden=true;
 }else location.reload();
}catch(e){
 const key=e?.message||'unknown';message(key==='mismatch'?t.mismatch:t.errors[key]||t.unknown,true);
}finally{busy=false;button.disabled=false;if(path==='password-register'&&widgetId!==undefined){challengeToken=undefined;try{window.turnstile.reset(widgetId)}catch{}}}}
function passwordHumanError(code){
 challengeToken=undefined;
 const failure=window.GHVHumanVerification?.humanVerificationError(code);
 const copy=failure?window.GHVLocale?.t(failure.key):null;
 message((copy||translation().errors.human_check_required)+(failure?.code?' (CF '+failure.code+')':''),true);
}
async function init(){
 apply();
 email.open=true;
 let conf;try{const r=await fetch('/api/e2e/password-config',{credentials:'same-origin',cache:'no-store'});conf=await r.json()}catch{}
 const screen=byId('password-auth-screen'),disclaimer=byId('password-auth-disclaimer');
 if(conf?.enabled!==true||typeof conf.siteKey!=='string'){
  portal.hidden=true;screen.hidden=true;disclaimer.hidden=true;email.open=true;return;
 }
 ready=true;apply();portal.hidden=false;screen.hidden=false;disclaimer.hidden=false;email.open=false;
 const renderTurnstile=()=>{try{widgetId=window.turnstile.render(byId('password-turnstile'),{sitekey:conf.siteKey,size:'compact',action:'ghv_signup','response-field':false,callback:token=>{challengeToken=token},'expired-callback':()=>{challengeToken=undefined},'error-callback':code=>passwordHumanError(code)})}catch{passwordHumanError()}};
 if(window.turnstile?.render){renderTurnstile();}
 else{
  const existing=document.querySelector('script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]');
  if(existing){existing.addEventListener('load',renderTurnstile,{once:true});existing.addEventListener('error',()=>passwordHumanError(),{once:true});}
  else{
   const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
   // An async Turnstile script exposes render at its load event; ready() rejects this mode.
   script.onload=renderTurnstile;
   script.onerror=()=>passwordHumanError();
   document.head.append(script);
  }
 }
 panel('login');
}
portal.querySelectorAll('[data-pw-tab]').forEach(button=>button.addEventListener('click',()=>panel(button.dataset.pwTab)));
for(const mode of ['login','register','recover']){const form=byId('password-'+mode+'-form');form.addEventListener('submit',e=>{e.preventDefault();submit('password-'+mode,form)})}
byId('password-rescue-continue').addEventListener('click',()=>location.reload());
byId('password-copy-code').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(byId('password-recovery-output').textContent);message(translation().copied)}catch{}});
window.addEventListener('ghv:languagechange',apply);
window.addEventListener('ghv:windowchange',apply);
init();
})();
