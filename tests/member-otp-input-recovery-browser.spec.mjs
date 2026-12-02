import {test,expect} from '@playwright/test';

// No real OTP or shared D1 record is used. The fixture models a verified
// member session and a temporary failure to fetch that member's own entries.
for(const language of ['zh','en','ne']){
 test('video sharing instructions clarify YouTube is optional in '+language,async({page})=>{
  const expected={zh:'不必有自己的 YouTube 頻道',en:'No YouTube channel is required',ne:'YouTube च्यानल अनिवार्य छैन'};
  await page.addInitScript(lang=>localStorage.setItem('ghv_ui_language_v1',lang),language);
  await page.goto('/member');
  await expect(page.locator('[data-l="videoPlatformSimpleNote"]')).toContainText(expected[language]);
 });
 test('member OTP keeps editable draft and retries safely in '+language,async({page})=>{
  let verified=false,entryReads=0,submissions=0;
  await page.addInitScript(lang=>localStorage.setItem('ghv_ui_language_v1',lang),language);
  await page.route('**/api/e2e/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   let status=200,body={ok:true,testOnly:true};
   if(path.endsWith('/signup-config'))body={ok:true,mode:'invited',testOnly:true};
   else if(path.endsWith('/request-code'))body={ok:true,challenge_id:'1b0abcda-3d01-48a7-b416-7aa093b2b300'};
   else if(path.endsWith('/verify-code'))verified=true;
   else if(path.endsWith('/me')){
    if(!verified){status=401;body={ok:false,error:'login_required'}}
    else body={ok:true,account:{id:'member-001',role:'member',available_roles:['member']},muse_form_enabled:true,frontline_form_enabled:true,nepal_locations_enabled:true,five_demo_enabled:true};
   }else if(path.endsWith('/applications')&&route.request().method()==='POST'){
    submissions++;status=403;body={ok:false,error:'blocked_in_fixture'};
   }else if(path.endsWith('/applications')){
    entryReads++;
    if(entryReads===1){status=503;body={ok:false,error:'test_database_unavailable'}}
    else body={ok:true,applications:[]};
   }
   await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
  });
  await page.goto('/member');
  await page.locator('#member-email-form input[name="email"]').fill('test@example.org');
  await page.locator('#member-email-form button[type="submit"]').click();
  await expect(page.locator('#member-code-form')).toBeVisible();
  await page.locator('#member-code-form input[name="code"]').fill('123456');
  await page.locator('#member-code-form button[type="submit"]').click();
  await expect(page.locator('#member-panel')).toBeVisible();
  await expect(page.locator('#signin-panel')).toBeHidden();
  await expect(page.locator('#muse-test-fields input[name="full_name"]')).toBeEnabled();
  await page.locator('#muse-test-fields input[name="full_name"]').fill('TEST SINGER');
  await expect(page.locator('#muse-test-fields input[name="full_name"]')).toHaveValue('TEST SINGER');
  await expect(page.locator('#application-form button[type="submit"]')).toBeDisabled();
  await expect(page.locator('#member-retry-load')).toBeVisible();
  expect(submissions).toBe(0);

  await page.locator('#member-retry-load').click();
  await expect(page.locator('#member-retry-load')).toBeHidden();
  await expect(page.locator('#application-form button[type="submit"]')).toBeEnabled();
  await expect(page.locator('#signin-panel')).toBeHidden();
  expect(entryReads).toBe(2);
  expect(submissions).toBe(0);
 });

 test('member private fields remain locked without server storage capability in '+language,async({page})=>{
  await page.addInitScript(lang=>localStorage.setItem('ghv_ui_language_v1',lang),language);
  await page.route('**/api/e2e/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   let status=200,body={ok:true,testOnly:true};
   if(path.endsWith('/me'))body={ok:true,account:{id:'member-002',role:'member',available_roles:['member']}};
   else if(path.endsWith('/applications'))body={ok:true,applications:[]};
   else if(path.endsWith('/signup-config'))body={ok:true,mode:'invited'};
   await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
  });
  await page.goto('/member');
  await expect(page.locator('#member-panel')).toBeVisible();
  await expect(page.locator('#muse-test-fields input[name="full_name"]')).toBeDisabled();
  await expect(page.locator('#signin-panel')).toBeHidden();
 });
}


for(const allowed of [true,false])test('registration window cannot override the entry-list recovery gate: '+allowed,async({page})=>{
 let entryReads=0,posts=0;
 await page.route('**/api/staging/registration-window',route=>route.fulfill({json:{ok:true,phase:allowed?'testing':'countdown',testSubmissionsAllowed:allowed,opensAt:'2027-01-01T00:00:00+05:45',serverNow:'2026-11-24T10:00:00+05:45'}}));
 await page.route('**/api/e2e/**',async route=>{
  const key=new URL(route.request().url()).pathname.split('/').pop();
  if(key==='me')return route.fulfill({json:{ok:true,account:{id:'synthetic-member',role:'member',available_roles:['member']},muse_form_enabled:true}});
  if(key==='applications'&&route.request().method()==='POST'){posts++;return route.fulfill({status:409,json:{ok:false}})}
  if(key==='applications'){entryReads++;return route.fulfill(entryReads===1?{status:503,json:{ok:false,error:'test_database_unavailable'}}:{json:{ok:true,applications:[]}})}
  return route.fulfill({json:{ok:true}});
 });
 await page.goto('/member.html#register');
 const submit=page.locator('#application-form button[type=submit]');
 await expect(page.locator('#member-retry-load')).toBeVisible();
 await expect(page.locator('#ghv-entry-window')).toHaveAttribute('data-phase',allowed?'testing':'countdown');
 await page.locator('[data-lang=en]').click();
 await expect(submit).toBeDisabled();
 await page.locator('#member-retry-load').click();
 await expect(page.locator('#member-retry-load')).toBeHidden();
 if(allowed)await expect(submit).toBeEnabled();else await expect(submit).toBeDisabled();
 expect(posts).toBe(0);
});

const emailGuidance=[
 {lang:'zh',purpose:'確認這是你的信箱',send:'寄送驗證碼到我的 Email',code:'回到這一頁',help:'垃圾郵件',expiry:'10 分鐘'},
 {lang:'en',purpose:'confirm this email address is yours',send:'Email me a code',code:'return to this page',help:'Spam or Junk',expiry:'10 minutes'},
 {lang:'ne',purpose:'इमेल ठेगाना तपाईंको हो भनेर पुष्टि',send:'मेरो इमेलमा कोड पठाउनुहोस्',code:'यही पृष्ठमा फर्कनुहोस्',help:'स्प्याम वा जङ्क',expiry:'१० मिनेट'}
];
for(const copy of emailGuidance)test('registration email explains where to find the code in '+copy.lang,async({page})=>{
 const address='entry.guide@example.org';
 let requests=0;
 await page.setViewportSize({width:320,height:760});
 await page.addInitScript(lang=>localStorage.setItem('ghv_ui_language_v1',lang),copy.lang);
 await page.route('**/api/e2e/**',async route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop();
  if(path==='signup-config')return route.fulfill({json:{ok:true,mode:'invited'}});
  if(path==='request-code'){
   expect(route.request().postDataJSON().email).toBe(address);
   requests++;
   return route.fulfill(requests===1?{status:503,json:{ok:false,error:'test_email_service_unavailable'}}:
    {json:{ok:true,challenge_id:'1b0abcda-3d01-48a7-b416-7aa093b2b300'}});
  }
  return route.fulfill({status:401,json:{ok:false,error:'login_required'}});
 });
 await page.goto('/member.html#register');
 const email=page.locator('#member-email-form [name=email]');
 const send=page.locator('#member-email-form button[type=submit]');
 await expect(page.locator('#member-email-purpose')).toContainText(copy.purpose);
 await expect(send).toHaveText(copy.send);
 await email.fill(address);
 const failed=page.waitForResponse(r=>r.url().endsWith('/request-code')&&r.status()===503);
 await send.click();
 await failed;
 await expect(page.locator('#member-status')).toHaveClass(/error/);
 await expect(page.locator('#member-code-form')).toBeHidden();
 await expect(email).toHaveValue(address);
 await send.click();
 await expect(page.locator('#member-code-mailbox')).toHaveText(address);
 await expect(page.locator('#member-code-instructions')).toContainText(copy.code);
 await expect(page.locator('#member-code-instructions')).toContainText(copy.expiry);
 await expect(page.locator('#member-code-delivery-help')).toContainText(copy.help);
 await expect(page.locator('#member-code-form [name=code]')).toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
 await page.locator('#change-mail').click();
 await expect(page.locator('#member-code-form')).toBeHidden();
 await expect(email).toBeVisible();
 await expect(email).toBeFocused();
 await expect(email).toHaveValue(address);
 expect(requests).toBe(2);
});
