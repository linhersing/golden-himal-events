import {test,expect} from '@playwright/test';
async function form(page){
 await page.route('**/video-link-harness',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/video-platforms.css"></head><body><form id="application-form"><label>Video link<input name="demo_url" type="url" required></label><fieldset data-demo-slot="2"><label>Demo 2<input name="demo_2_url" type="url"></label></fieldset></form><script type="module" src="/video-platforms.js"></script></body></html>'}));
 await page.goto('/video-link-harness');
}
test('each work offers temporary link sources without adding registration payload fields',async({page})=>{
 await form(page);await expect(page.locator('.video-platform-source')).toHaveCount(2);
 const source=page.locator('.video-platform-source').first();
 await expect(source.locator('option')).toHaveCount(6);
 for(const name of ['YouTube','TikTok','Facebook','Instagram'])await expect(source).toContainText(name);
 await expect(source.locator('option[value=drive]')).toHaveCount(0);await expect(source).not.toContainText('Google Drive');
 await page.locator('[name=demo_url]').fill('https://vm.tiktok.com/ABC/');await expect(source).toHaveValue('tiktok');
 const saved=await page.locator('form').evaluate(f=>Object.fromEntries(new FormData(f)));assertPayload(saved);
});
function assertPayload(value){expect(Object.keys(value).sort()).toEqual(['demo_2_url','demo_url']);expect(value.demo_url).toBe('https://vm.tiktok.com/ABC/');}
test('open link is enabled only for safe HTTPS; recognition is not a playback certificate',async({page})=>{
 await form(page);const input=page.locator('[name=demo_url]'),open=page.locator('.video-platform-open').first();
 await input.fill('javascript:alert(1)');await expect(open).not.toHaveAttribute('href');
 await input.fill('https://www.facebook.com/reel/123');await expect(open).toHaveAttribute('href','https://www.facebook.com/reel/123');
 await expect(open).toHaveAttribute('rel','noopener noreferrer');await expect(open).toHaveAttribute('target','_blank');
 await expect(page.locator('.video-platform-status').first()).toContainText('not checked');
 await expect(page.locator('.video-platform-help').first()).toContainText('sign-in');
});
test('new edit slots, language changes and mobile width remain usable',async({page})=>{
 await page.setViewportSize({width:320,height:800});await form(page);
 await page.evaluate(()=>{const label=document.createElement('label');label.innerHTML='Extra<input type="url" name="demo_3_url">';document.querySelector('form').append(label);const panel=document.createElement('div');panel.id='member-edit-panel';panel.innerHTML='<label>Edit song<input type="url" name="demo_edit_2_demo_url"></label>';document.body.append(panel)});
 await expect(page.locator('.video-platform-source')).toHaveCount(4);
 for(const [lang,word] of [['zh-Hant','影片平台'],['ne','भिडियो प्लेटफर्म'],['en','Video platform']]){
  await page.evaluate(lang=>{document.documentElement.lang=lang;window.dispatchEvent(new Event('ghv:languagechange'))},lang);
  await expect(page.locator('.video-platform-label').first()).toContainText(word);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});
test('disabled extra slots and reset never retain a stale open link or observer loop',async({page})=>{
 await form(page);const field=page.locator('fieldset'),input=field.locator('input'),source=field.locator('select');
 await input.fill('https://drive.google.com/file/d/TEST/view');
 await field.evaluate(el=>el.disabled=true);await expect(source).toBeDisabled();
 await expect(field.locator('.video-platform-open')).not.toHaveAttribute('href');
 await field.evaluate(el=>el.disabled=false);await expect(source).toBeEnabled();
 await expect(field.locator('.video-platform-open')).toHaveAttribute('href','https://drive.google.com/file/d/TEST/view');
 await page.locator('form').evaluate(el=>el.reset());await expect(field.locator('.video-platform-open')).not.toHaveAttribute('href');await expect(source).toHaveValue('auto');
});

test('Instagram is recognized, guidance is translated, URL remains exact and playback is not certified',async({page})=>{
 await form(page);const input=page.locator('[name=demo_url]'),source=page.locator('.video-platform-source').first(),open=page.locator('.video-platform-open').first();
 const url='https://www.instagram.com/reel/ABC/?igsh=example';await input.fill(url);await expect(source).toHaveValue('instagram');await expect(open).toHaveAttribute('href',url);await expect(page.locator('.video-platform-help').first()).toContainText('YouTube Unlisted');await expect(page.locator('.video-platform-status').first()).toContainText('not checked');
 for(const [lang,word] of [['zh-Hant','個人首頁'],['ne','प्रोफाइल'],['en','not your profile']]){await page.evaluate(lang=>{document.documentElement.lang=lang;window.dispatchEvent(new Event('ghv:languagechange'))},lang);await expect(page.locator('.video-platform-help').first()).toContainText(word)}
 expect(await page.locator('form').evaluate(f=>Object.fromEntries(new FormData(f)).demo_url)).toBe(url);
 await input.fill('https://instagram.com.evil.net/reel/ABC/');await expect(source).toHaveValue('other');await input.fill('');await expect(source).toHaveValue('auto');await expect(open).not.toHaveAttribute('href');
});

test('other video platforms keep the exact share link and show viewing instructions in each language',async({page})=>{
 await page.setViewportSize({width:320,height:800});
 await form(page);
 const input=page.locator('[name=demo_url]');
 const source=page.locator('.video-platform-source').first();
 const access=page.locator('.video-platform-access').first();
 const open=page.locator('.video-platform-open').first();
 await expect(access).toContainText('Anyone with the link');
 const urls=['https://vimeo.com/12345?h=share-fixture','https://www.dropbox.com/scl/fi/fixture/song.mp4?rlkey=share-fixture&dl=0','https://1drv.ms/v/s!fixture'];
 for(const url of urls){
  await input.fill(url);
  await expect(source).toHaveValue('other');
  await expect(open).toHaveAttribute('href',url);
  expect(await page.locator('form').evaluate(f=>new FormData(f).get('demo_url'))).toBe(url);
 }
 await expect(page.locator('.video-platform-help').first()).toContainText('Vimeo');
 for(const [lang,option,permission,button] of [
  ['zh-Hant','其他影片平台','無痕視窗','開啟影片試播'],
  ['ne','अन्य भिडियो प्लेटफर्म','पासवर्ड','भिडियो खोलेर चलाउनुहोस्'],
  ['en','Another video platform','without signing in','Open video to test playback']
 ]){
  await page.evaluate(lang=>{document.documentElement.lang=lang},lang);
  await expect(source.locator('option[value=other]')).toHaveText(option);
  await expect(access).toContainText(permission);
  await expect(open).toHaveText(button);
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
 await expect(steps.first()).toBeVisible();
 await summary.press('Enter');
 await expect(steps.first()).toBeHidden();
 await summary.press('Enter');
 await expect(steps).toHaveCount(4);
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

test('link automatically embeds supported video without requiring a platform choice or playback',async({page})=>{
 await page.setViewportSize({width:320,height:800});
 await page.route(/https:\/\/www\.(instagram\.com|youtube-nocookie\.com|tiktok\.com|facebook\.com)\//,r=>r.fulfill({contentType:'text/html',body:'<p>Provider fixture</p>'}));
 await form(page);
 const input=page.locator('[name=demo_url]'),select=page.locator('.video-platform-source').first(),frame=page.locator('.video-link-frame').first();
 await expect(select).toHaveValue('auto');
 await input.fill('https://www.instagram.com/reel/ABC_123/?igsh=sample');
 await expect(select).toHaveValue('instagram');await expect(frame).toBeVisible();await expect(frame).toHaveAttribute('src','https://www.instagram.com/reel/ABC_123/embed/');
 await expect(page.locator('.video-platform-optional').first()).toContainText('optional');
 await select.selectOption('auto');await expect(select).toHaveValue('instagram');
 expect(await page.locator('form').evaluate(f=>f.checkValidity())).toBe(true);
 await expect(page.locator('.video-platform-status').first()).toContainText('not checked');
 await input.fill('https://youtu.be/dQw4w9WgXcQ');await expect(frame).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
 await input.fill('https://vm.tiktok.com/ABC/');await expect(frame).toBeHidden();await expect(frame).not.toHaveAttribute('src');
 await expect(page.locator('.video-link-preview').first()).toContainText('still submit');
 expect(await page.locator('form').evaluate(f=>f.checkValidity())).toBe(true);
 await input.fill('https://instagram.com.evil.net/reel/ABC/');await expect(frame).not.toHaveAttribute('src');
 await input.fill('');await expect(page.locator('.video-link-preview').first()).toBeHidden();await expect(select).toHaveValue('auto');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});
