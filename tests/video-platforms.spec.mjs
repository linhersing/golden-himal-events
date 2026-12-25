import {test,expect} from '@playwright/test';
async function form(page){
 await page.route('**/video-link-harness',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/video-platforms.css"></head><body><form id="application-form"><label>Video link<input name="demo_url" type="url" required></label><fieldset data-demo-slot="2"><label>Demo 2<input name="demo_2_url" type="url"></label></fieldset></form><script type="module" src="/video-platforms.js"></script></body></html>'}));
 await page.goto('/video-link-harness');
}
test('the share link is the only submitted video field',async({page})=>{
 await form(page);
 await expect(page.locator('form select')).toHaveCount(0);
 await expect(page.locator('.video-platform-picker')).toHaveCount(2);
 const url='https://vm.tiktok.com/ABC/';
 await page.locator('[name=demo_url]').fill(url);
 expect(await page.locator('form').evaluate(f=>Object.fromEntries(new FormData(f)))).toEqual({demo_url:url,demo_2_url:''});
});

test('the original link opens safely without certifying playback',async({page})=>{
 await form(page);
 const input=page.locator('[name=demo_url]'),open=page.locator('.video-platform-open').first();
 await input.fill('javascript:alert(1)');
 await expect(open).toBeHidden();
 await expect(open).not.toHaveAttribute('href');
 await input.fill('https://www.facebook.com/share/v/ABC/');
 await expect(open).toHaveAttribute('href','https://www.facebook.com/share/v/ABC/');
 await expect(open).toHaveAttribute('rel','noopener noreferrer');
 await expect(open).toHaveAttribute('target','_blank');
 await expect(page.locator('.video-platform-status').first()).toContainText('not checked');
 await expect(page.locator('.video-platform-help').first()).toContainText('sign-in');
});

test('new entry and member edit slots use the same clear link instructions',async({page})=>{
 await page.setViewportSize({width:320,height:800});await form(page);
 await page.evaluate(()=>{
  const label=document.createElement('label');label.innerHTML='Extra<input type="url" name="demo_3_url">';document.querySelector('form').append(label);
  const panel=document.createElement('div');panel.id='member-edit-panel';panel.innerHTML='<label>Edit song<input type="url" name="demo_edit_2_demo_url"></label>';document.body.append(panel);
 });
 await expect(page.locator('.video-platform-picker')).toHaveCount(4);
 const original=page.locator('#member-edit-panel .video-platform-open');
 await page.locator('[name=demo_edit_2_demo_url]').fill('https://vimeo.com/123?h=keep');
 await expect(original).toHaveAttribute('href','https://vimeo.com/123?h=keep');
 for(const [lang,word] of [['zh-Hant','開啟影片試播'],['ne','भिडियो खोलेर चलाउनुहोस्'],['en','Open video to test playback']]){
  await page.evaluate(value=>{document.documentElement.lang=value},lang);
  await expect(original).toHaveText(word);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

test('hidden and disabled slots remove stale frames and links; reset clears the preview',async({page})=>{
 await page.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({contentType:'text/html',body:'<p>Provider fixture</p>'}));
 await form(page);
 const field=page.locator('fieldset'),input=field.locator('input'),frame=field.locator('iframe'),open=field.locator('.video-platform-open');
 const url='https://youtu.be/M7lc1UVf-VE';
 await input.fill(url);
 await expect(frame).toBeVisible();
 await field.evaluate(el=>el.disabled=true);
 await expect(frame).toBeHidden();
 await expect(frame).not.toHaveAttribute('src');
 await expect(open).not.toHaveAttribute('href');
 await field.evaluate(el=>el.disabled=false);
 await expect(open).toHaveAttribute('href',url);
 await field.evaluate(el=>el.hidden=true);
 await expect(frame).not.toHaveAttribute('src');
 await field.evaluate(el=>el.hidden=false);
 await expect(frame).toBeVisible();
 await page.locator('form').evaluate(el=>el.reset());
 await expect(frame).not.toHaveAttribute('src');
 await expect(open).not.toHaveAttribute('href');
});

test('other providers keep the exact share link and explain playback in three languages',async({page})=>{
 await page.setViewportSize({width:320,height:800});await form(page);
 const input=page.locator('[name=demo_url]'),access=page.locator('.video-platform-access').first(),open=page.locator('.video-platform-open').first();
 for(const url of ['https://vimeo.com/12345?h=share-fixture','https://www.dropbox.com/scl/fi/fixture/song.mp4?rlkey=share-fixture&dl=0','https://1drv.ms/v/s!fixture']){
  await input.fill(url);
  await expect(open).toHaveAttribute('href',url);
  await expect(page.locator('.video-link-frame').first()).toBeHidden();
  expect(await page.locator('form').evaluate(f=>new FormData(f).get('demo_url'))).toBe(url);
 }
 await expect(page.locator('.video-platform-help').first()).toContainText('Vimeo');
 for(const [lang,permission] of [['zh-Hant','無痕視窗'],['ne','पासवर्ड'],['en','without signing in']]){
  await page.evaluate(value=>{document.documentElement.lang=value},lang);
  await expect(access).toContainText(permission);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 }
});

test('contestants can read and reopen the phone submission guide before signing in',async({page})=>{
 await page.setViewportSize({width:320,height:800});
 await page.route('**/api/**',route=>route.fulfill({status:503,json:{ok:false}}));
 await page.goto('/member.html');
 const guide=page.locator('#phone-video-guide');
 const steps=guide.locator('ol > li');
 const summary=guide.locator('summary');
 await page.locator('.ghp-shared-locale [data-lang=en]').click();
 await expect(summary).toHaveText('Upload your singing video');
 await expect(steps.first()).toBeHidden();
 await summary.press('Enter');
 await expect(steps).toHaveCount(4);
 await expect(steps.first()).toBeVisible();
 await summary.press('Enter');
 await expect(steps.first()).toBeHidden();
 await summary.press('Enter');
 await expect(steps.first()).toBeVisible();
 await expect(steps.nth(1)).toContainText('invited test accounts');
 await expect(steps.nth(2)).toContainText('MP4 or MOV');
 await expect(steps.nth(3)).toContainText('registration confirmation');
 for(const [lang,heading,step] of [['zh','手機直接上傳演唱影片','MP4 或 MOV'],['ne','फोनबाट गायन भिडियो अपलोड','MP4 वा MOV']]){
  await page.locator('.ghp-shared-locale [data-lang="'+lang+'"]').click();
  await expect(summary).toHaveText(heading);
  await expect(steps.nth(2)).toContainText(step);
  expect(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 }
 await summary.click();
 await expect(steps.first()).toBeHidden();
 await page.locator('#member-panel').evaluate(panel=>{panel.hidden=false});
 await page.locator('[data-entry-go="1"]').click();
 const jump=page.locator('#application-form a[href="#phone-video-guide"]');
 await jump.click();
 await expect(page).toHaveURL(/#phone-video-guide$/);
 await expect(steps.first()).toBeVisible();
});

test('pasting a supported URL shows a preview without a platform choice or required playback',async({page})=>{
 await page.setViewportSize({width:320,height:870});
 await page.route(/https:\/\/www\.(instagram\.com|youtube-nocookie\.com|tiktok\.com|facebook\.com)\//,r=>r.fulfill({contentType:'text/html',body:'<p>Provider fixture</p>'}));
 await form(page);
 const input=page.locator('[name=demo_url]'),box=page.locator('.video-platform-picker').first(),frame=box.locator('iframe');
 await expect(box).toBeHidden();
 const url='https://www.instagram.com/reel/ABC_123/?igsh=sample';
 await input.fill(url);
 await expect(frame).toBeVisible();
 await expect(frame).toHaveAttribute('src','https://www.instagram.com/reel/ABC_123/embed/');
 await expect(box.locator('.video-platform-open')).toHaveAttribute('href',url);
 await expect(box.getByRole('status')).toContainText('not checked');
 expect(await page.locator('form').evaluate(f=>f.checkValidity())).toBe(false);
 for(const [lang,heading] of [['zh-Hant','影片預覽（選用）'],['ne','भिडियो पूर्वावलोकन (ऐच्छिक)'],['en','Video preview (optional)']]){
  await page.evaluate(value=>{document.documentElement.lang=value},lang);
  await expect(frame).toHaveAttribute('title',heading);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 }
 await input.fill('https://youtu.be/M7lc1UVf-VE');
 await expect(frame).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/M7lc1UVf-VE');
 await input.fill('https://www.tiktok.com/@fictional/video/123456789');
 await expect(frame).toHaveAttribute('src','https://www.tiktok.com/player/v1/123456789?autoplay=0');
 await input.fill('https://vm.tiktok.com/ABC/');
 await expect(frame).toBeHidden();
 await expect(frame).not.toHaveAttribute('src');
 await expect(box).toContainText('Confirm a valid link');
 expect(await page.locator('form').evaluate(f=>f.checkValidity())).toBe(false);
 await input.fill('https://instagram.com.evil.net/reel/ABC/');
 await expect(frame).not.toHaveAttribute('src');
 await input.fill('');
 await expect(box).toBeHidden();
});

test('required confirmation applies only to the current active video URL',async({page})=>{
 await page.setViewportSize({width:320,height:800});await form(page);
 const input=page.locator('[name=demo_url]'),box=page.locator('.video-platform-picker').first(),confirm=box.locator('.video-link-confirm'),status=box.getByRole('status');
 await expect(confirm).toBeHidden();
 await input.fill('https://vm.tiktok.com/ABC/');
 await expect(confirm).toHaveText('Confirm this video link');
 expect(await page.locator('form').evaluate(f=>f.checkValidity())).toBe(false);
 await confirm.click();expect(await page.locator('form').evaluate(f=>f.checkValidity())).toBe(true);await expect(confirm).toBeDisabled();await expect(status).toContainText('Video link confirmed for this form');await expect(status).toContainText('playback not checked');
 await page.evaluate(()=>document.documentElement.lang='zh-Hant');await expect(confirm).toHaveText('已確認影片連結');
 await input.fill('https://www.facebook.com/share/v/NEW/');
 await expect(confirm).toBeEnabled();await expect(confirm).toHaveText('確認使用此影片連結');await expect(status).toContainText('尚未驗證實際播放');
 await confirm.click();
 await page.evaluate(()=>document.documentElement.lang='ne');await expect(confirm).toHaveText('भिडियो लिङ्क पुष्टि भयो');
 expect(await page.locator('form').evaluate(f=>Object.fromEntries(new FormData(f)))).toEqual({demo_url:'https://www.facebook.com/share/v/NEW/',demo_2_url:''});
 await input.fill('javascript:alert(1)');await expect(confirm).toBeHidden();
 await input.fill('https://vm.tiktok.com/ABC/');await expect(confirm).toBeEnabled();
 await confirm.click();await page.locator('form').evaluate(f=>f.reset());await expect(confirm).toBeHidden();
 await input.fill('https://vm.tiktok.com/ABC/');await expect(confirm).toBeEnabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

test('each link needs its own confirmation and hiding a wizard step does not clear it',async({page})=>{
 await form(page);
 const first=page.locator('[name=demo_url]'),second=page.locator('[name=demo_2_url]');
 await first.fill('https://www.facebook.com/share/v/ONE/');
 await second.fill('https://www.facebook.com/share/v/TWO/');
 const confirms=page.locator('.video-link-confirm');
 await confirms.first().click();
 expect(await first.evaluate(el=>el.validity.valid)).toBe(true);
 expect(await second.evaluate(el=>el.validity.valid)).toBe(false);
 await confirms.nth(1).click();
 expect(await page.locator('form').evaluate(el=>el.checkValidity())).toBe(true);
 await page.locator('form').evaluate(el=>el.hidden=true);
 expect(await page.locator('form').evaluate(el=>el.checkValidity())).toBe(true);
 await page.locator('form').evaluate(el=>el.hidden=false);
 await expect(confirms.nth(1)).toBeDisabled();
 await second.fill('https://www.facebook.com/share/v/NEW/');
 expect(await first.evaluate(el=>el.validity.valid)).toBe(true);
 expect(await second.evaluate(el=>el.validity.valid)).toBe(false);
 await second.evaluate(el=>el.disabled=true);
 expect(await page.locator('form').evaluate(el=>el.checkValidity())).toBe(true);
 await second.evaluate(el=>el.disabled=false);
 expect(await second.evaluate(el=>el.validity.valid)).toBe(false);
});

test('auto-extracts share text, previews Google Drive & IG /reels/, and warns about open access and 48h resubmission',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.route(/https:\/\/(www\.(youtube-nocookie|instagram)\.com|drive\.google\.com)\//,r=>r.fulfill({contentType:'text/html',body:'<p>Provider fixture</p>'}));
 await form(page);
 const input=page.locator('[name=demo_url]'),box=page.locator('.video-platform-picker').first(),frame=box.locator('iframe');
 await page.evaluate(()=>{document.documentElement.lang='zh-Hant'});

 // 1) Messy mobile share text auto-extracts clean URL
 await input.fill('快來聽我清唱 https://youtu.be/M7lc1UVf-VE！');
 await expect(input).toHaveValue('https://youtu.be/M7lc1UVf-VE');
 await expect(box.getByRole('status')).toContainText('已自動從分享文字中擷取乾淨的影片連結');
 await expect(frame).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/M7lc1UVf-VE');
 await expect(box.locator('.video-platform-access')).toContainText('48 小時內補件');

 // 2) Google Drive shows dedicated open-access guidance & built-in /preview iframe
 await input.fill('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view?usp=sharing');
 await expect(frame).toBeVisible();
 await expect(frame).toHaveAttribute('src','https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/preview');
 await expect(box.locator('.video-platform-help')).toContainText('知道連結的任何人皆可檢視');
 await expect(box.locator('.video-platform-help')).toContainText('回信通知您補件');

 // 3) Instagram /reels/ plural builds embed iframe
 await input.fill('https://www.instagram.com/reels/XYZ_987/?igsh=share');
 await expect(frame).toHaveAttribute('src','https://www.instagram.com/reel/XYZ_987/embed/');

 // 4) English & Nepali open-access + 48h warning check with zero mobile overflow
 await page.evaluate(()=>{document.documentElement.lang='en'});
 await expect(box.locator('.video-platform-access')).toContainText('48 hours');
 await page.evaluate(()=>{document.documentElement.lang='ne'});
 await expect(box.locator('.video-platform-access')).toContainText('४८ घण्टाभित्र');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

