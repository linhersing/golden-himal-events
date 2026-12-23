import {test,expect} from '@playwright/test';
test('Stream member upload panel: synthetic provider, real browser UI, progress and verified receipt',async({page},testInfo)=>{
 await page.setViewportSize({width:390,height:844});
 const account={id:'stream-browser-fixture',role:'member'};
 let ready=false,offset=0,starts=0;
 const upload='https://upload.videodelivery.net/fixture-stream';
 const id='fixture-stream-intent';
 await page.route('**/api/e2e/**',async route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop();
  if(path==='me')return route.fulfill({json:{ok:true,account,stream_video_enabled:true}});
  if(path==='applications')return route.fulfill({json:{ok:true,account,applications:[],testOnly:true}});
  if(path==='stream-intake-test'){
   const b=route.request().postDataJSON();
   if(b.action==='start'){starts++;expect(b).toMatchObject({round_code:'2027-01',position:1,mime:'video/mp4',bytes:4096});return route.fulfill({json:{ok:true,id,uploadURL:upload}})}
   expect(b).toMatchObject({action:'check',id});return route.fulfill({json:{ok:true,id,state:ready?'ready':'processing',durationSeconds:ready?75:undefined}});
  }
  return route.fulfill({json:{ok:true,enabled:false,mode:'invited',testOnly:true}});
 });
 await page.route(upload,async route=>{
  const method=route.request().method();
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'HEAD,PATCH,OPTIONS','access-control-allow-headers':'Tus-Resumable,Upload-Offset,Content-Type','access-control-expose-headers':'Upload-Offset,Upload-Length','Upload-Offset':String(offset),'Upload-Length':'4096','Tus-Resumable':'1.0.0'};
  if(method==='OPTIONS')return route.fulfill({status:204,headers});
  if(method==='HEAD')return route.fulfill({status:200,headers});
  expect(method).toBe('PATCH');offset+=route.request().postDataBuffer().length;
  return route.fulfill({status:204,headers:{...headers,'Upload-Offset':String(offset)}});
 });
 await page.goto('/member.html#register');
 await page.locator('#application-form').waitFor({state:'visible'});
 await page.locator('[data-entry-go="1"]').click();
 await page.locator('[data-lang="zh"]').click();
 const card=page.locator('[data-stream-position="1"]');
 await expect(card).toBeVisible();
 await expect(page.locator('[data-stream-guide]')).toContainText('此測試帳號已啟用影片直傳');
 // First demo is direct upload by default once the authenticated TEST capability is enabled.
 await expect(card.getByRole('radio',{name:/直接上傳影片/})).toBeChecked();
 await expect(card.getByRole('radio',{name:/貼上已有的影片連結/})).toBeVisible();
 await card.getByRole('radio',{name:/貼上已有的影片連結/}).check();
 await expect(page.locator('[name="demo_url"]')).toBeVisible();
 await card.getByRole('radio',{name:/直接上傳影片/}).check();
 await expect(card.locator('input[type=file]')).toBeVisible();
 await expect(card.getByRole('button',{name:'2. 開始上傳'})).toBeDisabled();
 await expect(card.locator('input[type=file]')).toBeVisible();
 await card.locator('input[type=file]').setInputFiles({name:'synthetic-test.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(4096)});
 await card.screenshot({path:testInfo.outputPath('stream-01-mobile-selected-zh.png')});
 await card.getByRole('button',{name:'2. 開始上傳'}).click();
 await expect(card.getByRole('status')).toContainText('檔案已傳送');
 await expect(card.locator('.stream-percent')).toHaveText('100%');
 await expect(page.locator('#application-form')).toHaveAttribute('data-stream-pending','true');
 await card.screenshot({path:testInfo.outputPath('stream-02-mobile-processing-zh.png')});
 ready=true;
 await card.getByRole('button',{name:'查詢影片狀態'}).click();
 await expect(card.getByRole('status')).toContainText('影片已確認');
 await expect(page.locator('#application-form')).toHaveAttribute('data-stream-pending','false');
 expect(starts).toBe(1);
 await card.screenshot({path:testInfo.outputPath('stream-03-mobile-verified-zh.png')});
 await page.locator('[data-lang="en"]').click();await expect(card.getByRole('status')).toContainText('Video verified');
 await card.screenshot({path:testInfo.outputPath('stream-04-mobile-verified-en.png')});
 await page.locator('[data-lang="ne"]').click();await expect(card.getByRole('status')).toContainText('भिडियो प्रमाणित भयो');
 await card.screenshot({path:testInfo.outputPath('stream-05-mobile-verified-ne.png')});
 await card.getByRole('radio',{name:/पहिलेको भिडियो लिंक राख्नुहोस्/}).check();
 await expect(page.locator('[name="demo_url"]')).toBeVisible();
});

test('V2 verified upload is ready without optional private preview',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const account={id:'stream-v2-fixture',role:'member'},id='fixture-v2-intent',upload='https://upload.videodelivery.net/fixture-v2',previewURL='https://customer-fixture.cloudflarestream.com/aaa.bbb.ccc/iframe';
 let offset=0,checks=0,starts=0,previews=0;
 await page.route('**/api/e2e/**',async route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop();
  if(path==='me')return route.fulfill({json:{ok:true,account,stream_video_enabled:true,stream_video_version:2}});
  if(path==='applications')return route.fulfill({json:{ok:true,account,applications:[],testOnly:true}});
  if(path==='stream-intake-test'){
   const b=route.request().postDataJSON();
   if(b.action==='list')return route.fulfill({json:{ok:true,items:[]}});
   if(b.action==='delete')return route.fulfill({json:{ok:true,id,state:'deleted'}});
   if(b.action==='start'){starts++;expect(b.version).toBe(2);return route.fulfill({json:{ok:true,id,uploadURL:upload}})}
   if(b.action==='preview'){previews++;expect(b).toMatchObject({id,version:2});if(previews===1)return route.fulfill({status:503,json:{ok:false,error:'temporary_unavailable'}});return route.fulfill({json:{ok:true,id,kind:'final',previewURL,durationSeconds:75}})}
   checks++;if(checks===1)return route.fulfill({status:503,json:{ok:false,error:'temporary_unavailable'}});
   return route.fulfill({json:{ok:true,id,state:'ready',durationSeconds:75}});
  }
  return route.fulfill({json:{ok:true,enabled:false,mode:'invited',testOnly:true}});
 });
 await page.route(upload,async route=>{
  const method=route.request().method();
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'HEAD,PATCH,OPTIONS','access-control-allow-headers':'Tus-Resumable,Upload-Offset,Content-Type','access-control-expose-headers':'Upload-Offset,Upload-Length','Upload-Offset':String(offset),'Upload-Length':'4096','Tus-Resumable':'1.0.0'};
  if(method==='OPTIONS')return route.fulfill({status:204,headers});
  if(method==='HEAD')return route.fulfill({status:200,headers});
  offset+=route.request().postDataBuffer().length;return route.fulfill({status:204,headers:{...headers,'Upload-Offset':String(offset)}});
 });
 await page.route(previewURL,route=>route.fulfill({contentType:'text/html',body:'<p>Mock player</p>'}));
 await page.goto('/member.html#register');
 await page.locator('#application-form').waitFor({state:'visible'});
 await page.locator('[data-entry-go="1"]').click();await page.locator('[data-lang="zh"]').click();
 const card=page.locator('[data-stream-position="1"]');
 await expect(card.getByRole('button',{name:/選擇我的影片/})).toBeVisible();
 await expect(card.locator('a[href="mailto:goldenhimalpalace@gmail.com"]')).toBeVisible();
 await expect(card.locator('a[href="tel:+9779802888858"]')).toBeVisible();
 expect((await card.getByRole('button',{name:/選擇我的影片/}).boundingBox()).height).toBeGreaterThanOrEqual(60);
 await card.locator('input[type=file]').setInputFiles({name:'test.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(4096)});
 await card.getByRole('button',{name:'2. 開始上傳'}).click();
 await expect(card.locator('.stream-percent')).toHaveText('100%');
 await expect(card.getByRole('status')).toContainText('暫時無法確認影片狀態');
 await expect(card.getByRole('button',{name:'繼續上傳'})).not.toBeVisible();
 await card.getByRole('button',{name:'查詢影片狀態'}).click();
 await expect(card.getByRole('status')).toContainText('已通過系統驗證');
 await expect(page.locator('#application-form')).toHaveAttribute('data-stream-pending','false');
 await expect(card.getByRole('button',{name:'確認這是我的影片'})).toHaveCount(0);
 await expect(card.locator('iframe')).toBeHidden();
 expect(previews).toBe(0);
 await page.locator('[data-lang="en"]').click();
 await expect(card.getByRole('button',{name:'Preview video (optional)',exact:true})).toBeVisible();
 await expect(card.getByRole('button',{name:'Confirm this is my video'})).toHaveCount(0);
 await page.locator('[data-lang="ne"]').click();
 await expect(card.getByRole('button',{name:'भिडियो हेर्नुहोस् (ऐच्छिक)',exact:true})).toBeVisible();
 await page.locator('[data-lang="zh"]').click();
 const preview=card.getByRole('button',{name:'預覽影片（選用）',exact:true});
 await preview.click();
 await expect(card.locator('.stream-review p')).toContainText('暫時無法預覽');
 await expect(card.getByRole('status')).toContainText('影片上傳成功');
 await expect(page.locator('#application-form')).toHaveAttribute('data-stream-pending','false');
 await preview.click();
 await expect(card.locator('iframe')).toHaveAttribute('src',previewURL);
 await expect(card.getByRole('status')).toContainText('影片上傳成功');
 await expect(page.locator('#application-form')).toHaveAttribute('data-stream-pending','false');
 expect(starts).toBe(1);expect(previews).toBe(2);
 page.once('dialog',d=>d.accept());await card.getByRole('button',{name:'刪除影片',exact:true}).click();await expect(card.getByRole('status')).toContainText('影片已刪除');await expect(card.locator('input[type=file]')).toBeEnabled();await expect(card.getByRole('button',{name:/選擇我的影片/})).toBeVisible();await expect(card.locator('.stream-percent')).toHaveText('0%');await expect(card.locator('iframe')).not.toBeVisible();
 offset=0;await card.locator('input[type=file]').setInputFiles({name:'replacement.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(4096)});await card.getByRole('button',{name:'2. 開始上傳'}).click();await expect(card.getByRole('status')).toContainText('已通過系統驗證');expect(starts).toBe(2);
});

for(const draftPosition of [0,1,2])test('V2 recovers a lost start response in slot '+draftPosition,async({page},info)=>{
 await page.setViewportSize({width:390,height:844});
 const id='fixture-recovered-intent',upload='https://upload.videodelivery.net/recover-fixture';
 let lists=0,starts=0,deletes=0;
 await page.route('**/api/e2e/**',async route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop();
  const account={id:'recover-fixture',role:'member'};
  if(path==='me')return route.fulfill({json:{ok:true,account,stream_video_enabled:true,stream_video_version:2,five_demo_enabled:true}});
  if(path==='applications')return route.fulfill({json:{ok:true,account,applications:[],testOnly:true}});
  if(path==='stream-intake-test'){
   const action=route.request().postDataJSON().action;
   if(action==='list')return route.fulfill({json:{ok:true,items:++lists>1&&draftPosition?[{id,position:draftPosition,state:'source_issued'}]:[]}});
   if(action==='start'&&++starts===1)return route.abort('failed');
   if(action==='start')return route.fulfill({json:{ok:true,id,uploadURL:upload}});
   if(action==='delete'){deletes++;return route.fulfill({json:{ok:true,id,state:'deleted'}})}
   return route.fulfill({json:{ok:true,id,state:'ready',durationSeconds:75}});
  }
  return route.fulfill({json:{ok:true,enabled:false,mode:'invited',testOnly:true}});
 });
 let offset=0;
 await page.route(upload,route=>{
  const m=route.request().method();
  if(m==='PATCH')offset+=route.request().postDataBuffer().length;
  return route.fulfill({status:m==='HEAD'?200:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'HEAD,PATCH,OPTIONS','access-control-allow-headers':'Tus-Resumable,Upload-Offset,Content-Type','access-control-expose-headers':'Upload-Offset,Upload-Length','Upload-Offset':String(offset),'Upload-Length':'4096'}});
 });
 await page.goto('/member.html#register');
 await expect(page.locator('#application-form')).toBeVisible();
 await page.locator('[data-entry-go="1"]').click();
 await page.locator('[data-lang="zh"]').click();
 const card=page.locator('[data-stream-position="1"]'),picker=card.getByRole('button',{name:/選擇我的影片/});
 const setClip=()=>card.locator('input[type=file]').setInputFiles({name:'test-retry.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(4096)});
 const title=page.locator('[name="song_title"]');
 await title.fill('TEST song kept');
 await expect(picker).toBeEnabled();await setClip();
 await card.getByRole('button',{name:'2. 開始上傳'}).click();
 await expect(card.getByRole('button',{name:'重新載入我的影片'})).toBeEnabled();
 await expect(picker).not.toBeVisible();
 if(!draftPosition){
  await page.locator('[data-lang="en"]').click();
  await expect(card.getByRole('button',{name:'Reload my videos'})).toBeVisible();
  await page.locator('[data-lang="ne"]').click();
  await expect(card.getByRole('button',{name:'मेरा भिडियो फेरि लोड गर्नुहोस्'})).toBeVisible();
  await page.locator('[data-lang="zh"]').click();
 }
 await card.getByRole('button',{name:'重新載入我的影片'}).click();
 if(draftPosition){
  const recovered=page.locator('[data-stream-position="'+draftPosition+'"]');
  const recoveredWork=page.locator('.demo-work-card[data-work-position="'+draftPosition+'"]');
  await expect(recoveredWork).toHaveJSProperty('open',true);
  await expect(recovered.getByRole('button',{name:'更換影片'})).toBeEnabled();
  await expect(page.locator('.demo-work-card[open]')).toHaveCount(1);
  expect(starts).toBe(1);
  page.once('dialog',d=>d.accept());await recovered.getByRole('button',{name:'更換影片'}).click();
  await expect(recovered.getByRole('status')).toContainText('影片已刪除');
  if(draftPosition!==1){
   const firstWork=page.locator('.demo-work-card[data-work-position="1"]');
   await firstWork.locator('summary').first().click();
   await expect(firstWork).toHaveJSProperty('open',true);
   await expect(recoveredWork).toHaveJSProperty('open',false);
  }
 }
 await expect(title).toHaveValue('TEST song kept');
 await expect(picker).toBeEnabled();
 const opening=page.waitForEvent('filechooser');await picker.click();
 await (await opening).setFiles({name:'replacement.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(4096)});
 await card.getByRole('button',{name:'2. 開始上傳'}).click();
 await expect(card.getByRole('status')).toContainText('已通過系統驗證');
 await expect(title).toHaveValue('TEST song kept');
 expect(starts).toBe(2);
 expect(deletes).toBe(draftPosition?1:0);
 await card.screenshot({path:info.outputPath('upload-recovered-zh.png')});
});

test('short videos show a localized next step with no technical code',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});
 const id='short-video-fixture',account={id:'short-video-member',role:'member'};
 let cause='too_short';
 await page.route('**/api/e2e/**',route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop();
  if(path==='me')return route.fulfill({json:{ok:true,account,stream_video_enabled:true,stream_video_version:2}});
  if(path==='applications')return route.fulfill({json:{ok:true,account,applications:[],testOnly:true}});
  if(path==='stream-intake-test'){
   if(route.request().postDataJSON().action==='list')return route.fulfill({json:{ok:true,items:[{id,position:1,state:'invalid'}]}});
   return route.fulfill({status:409,json:{ok:false,error:cause}});
  }
  return route.fulfill({json:{ok:true,enabled:false,mode:'invited',testOnly:true}});
 });
 await page.goto('/member.html#register');
 await expect(page.locator('#application-form')).toBeVisible();
 await page.locator('[data-entry-go="1"]').click();
 await page.locator('[data-lang="zh"]').click();
 const card=page.locator('[data-stream-position="1"]'),status=card.getByRole('status');
 await card.getByRole('button',{name:'查詢影片狀態'}).click();
 await expect(status).toHaveText('謝謝您分享您的歌聲！我們已收到您的影片，但演唱時間不足60秒。為了讓評審更充分地欣賞您的演唱，請點選「更換影片」，上傳一段60～90秒的演唱影片。期待您的精彩演出！');
 await expect(card.getByRole('button',{name:'更換影片'})).toBeEnabled();
 await expect(card.locator('a[href="mailto:goldenhimalpalace@gmail.com"]')).toBeVisible();
 await expect(card.locator('a[href="tel:+9779802888858"]')).toBeVisible();
 await expect(page.locator('#contact a[href="mailto:goldenhimalpalace@gmail.com"]')).toHaveCount(1);
 await card.screenshot({path:info.outputPath('short-video-notice-zh.png')});
 for(const [lang,expected] of [['en','Thank you for sharing your voice with us! We received your video, but it is shorter than 60 seconds. To give the judges enough time to enjoy your singing, please tap “Replace video” and upload a 60–90-second performance. We look forward to hearing you!'],['ne','आफ्नो स्वर हामीसँग बाँड्नुभएकोमा धन्यवाद! तपाईंको भिडियो प्राप्त भयो, तर यो ६० सेकेन्डभन्दा छोटो छ। निर्णायकहरूले तपाईंको गायन राम्रोसँग सुन्न सकून् भनेर कृपया “भिडियो बदल्नुहोस्” थिची ६०–९० सेकेन्डको गायन भिडियो पठाउनुहोस्। तपाईंको प्रस्तुति सुन्न हामी उत्सुक छौँ!']]){
  await page.locator('[data-lang="'+lang+'"]').click();
  await expect(status).toHaveText(expected);
 }
 await page.locator('[data-lang="zh"]').click();
 cause='not_found';
 await page.reload();
 await expect(page.locator('#application-form')).toBeVisible();
 await page.locator('[data-entry-go="1"]').click();
 await card.getByRole('button',{name:'查詢影片狀態'}).click();
 await expect(status).toHaveText('很抱歉，我們暫時找不到您先前上傳的影片。請點選「更換影片」重新選擇，或聯絡主辦方協助。期待收到您的演唱！');
});

 test('V2 rejects an oversized local AVI immediately and lets the member reselect without losing form data',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 let starts=0;
 await page.addInitScript(()=>{const size=Object.getOwnPropertyDescriptor(Blob.prototype,'size').get;Object.defineProperty(File.prototype,'size',{configurable:true,get(){return this.name==='too-big.avi'?1000000001:size.call(this)}})});
 await page.route('**/api/e2e/**',route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop(),account={id:'size-fixture',role:'member'};
  if(path==='me')return route.fulfill({json:{ok:true,account,stream_video_enabled:true,stream_video_version:2}});
  if(path==='applications')return route.fulfill({json:{ok:true,account,applications:[],testOnly:true}});
  if(path==='stream-intake-test'){const b=route.request().postDataJSON();if(b.action==='list')return route.fulfill({json:{ok:true,items:[]}});if(b.action==='start')starts++;return route.fulfill({status:409,json:{ok:false,error:'not_available'}})}
  return route.fulfill({json:{ok:true,enabled:false,mode:'invited',testOnly:true}});
 });
 await page.goto('/member.html#register');await expect(page.locator('#application-form')).toBeVisible();
 await page.locator('[data-entry-go="1"]').click();await page.locator('[data-lang="zh"]').click();
 const card=page.locator('[data-stream-position="1"]'),input=card.locator('input[type=file]'),title=page.locator('[name="song_title"]');
 await title.fill('Keep this song');
 await input.setInputFiles({name:'too-big.avi',mimeType:'video/x-msvideo',buffer:Buffer.alloc(4096)});
 await expect(card.getByRole('status')).toContainText('超過1 GB，尚未上傳');
 await expect(card.getByRole('button',{name:/重新選擇影片/})).toBeEnabled();
 await expect(card.getByRole('button',{name:'2. 開始上傳'})).toBeHidden();
 expect(starts).toBe(0);
 await input.setInputFiles({name:'small.avi',mimeType:'video/x-msvideo',buffer:Buffer.alloc(4096)});
 await expect(card.locator('.stream-picked-name')).toContainText('small.avi（4 KB）');
 await expect(card.getByRole('button',{name:'2. 開始上傳'})).toBeEnabled();
 await expect(card.getByRole('status')).not.toContainText('超過1 GB');
 await expect(title).toHaveValue('Keep this song');
 expect(starts).toBe(0);
 });

test('V2 immediately restores ready draft with verified duration and supports mobile trim stepper controls',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const account={id:'restore-trim-fixture',role:'member'},id='fixture-ready-draft';
 let listState='ready',trimPayload=null;
 await page.route('**/api/e2e/**',route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop();
  if(path==='me')return route.fulfill({json:{ok:true,account,stream_video_enabled:true,stream_video_version:2}});
  if(path==='applications')return route.fulfill({json:{ok:true,account,applications:[],testOnly:true}});
  if(path==='stream-intake-test'){
   const b=route.request().postDataJSON();
   if(b.action==='list')return route.fulfill({json:{ok:true,items:[{id,position:1,state:listState}]}});
   if(b.action==='check'&&listState==='ready')return route.fulfill({json:{ok:true,id,state:'ready',durationSeconds:75}});
   if(b.action==='check'&&listState==='source_ready')return route.fulfill({json:{ok:true,id,state:'trim',durationSeconds:145}});
   if(b.action==='trim'){trimPayload=b;return route.fulfill({json:{ok:true,id,state:'processing'}})}
  }
  return route.fulfill({json:{ok:true,enabled:false,mode:'invited',testOnly:true}});
 });

 // 1) Ready draft restores right away without waiting 8 seconds and displays verified duration
 await page.goto('/member.html#register');
 await expect(page.locator('#application-form')).toBeVisible();
 await page.locator('[data-entry-go="1"]').click();
 const card=page.locator('[data-stream-position="1"]');
 await expect(card.getByRole('status')).toContainText('影片上傳成功',{timeout:3000});
 await expect(card.locator('.stream-duration-meta')).toHaveText('已確認影片長度：75 秒（1:15）');
 await expect(page.locator('#application-form')).toHaveAttribute('data-stream-pending','false');

 // 2) Long video draft (>90s / 145s) immediately opens trim UI with live range preview and +/-10s buttons
 listState='source_ready';
 await page.reload();
 await expect(page.locator('#application-form')).toBeVisible();
 await page.locator('[data-entry-go="1"]').click();
 const summary=card.locator('.stream-trim-summary');
 await expect(summary).toHaveText('原片總長 145 秒（2:25）｜將保留 0:00 ～ 1:30（90 秒）',{timeout:3000});
 await card.getByRole('button',{name:'+10s',exact:true}).click();
 await expect(summary).toHaveText('原片總長 145 秒（2:25）｜將保留 0:10 ～ 1:40（90 秒）');
 await card.getByRole('button',{name:'確認保留90秒'}).click();
 expect(trimPayload).toMatchObject({action:'trim',version:2,id,start:10,end:100,confirmed:true});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 expect(overflow).toBeLessThanOrEqual(1);
});

test('V2 capacity_limit guides contestant to 1-tap external video link fallback without losing form data',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const account={id:'capacity-fallback-fixture',role:'member'};
 await page.route('**/api/e2e/**',route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop();
  if(path==='me')return route.fulfill({json:{ok:true,account,stream_video_enabled:true,stream_video_version:2}});
  if(path==='applications')return route.fulfill({json:{ok:true,account,applications:[],testOnly:true}});
  if(path==='stream-intake-test'){
   const b=route.request().postDataJSON();
   if(b.action==='list')return route.fulfill({json:{ok:true,items:[]}});
   if(b.action==='start')return route.fulfill({status:409,json:{ok:false,error:'capacity_limit'}});
  }
  return route.fulfill({json:{ok:true,enabled:false,mode:'invited',testOnly:true}});
 });
 await page.goto('/member.html#register');
 await expect(page.locator('#application-form')).toBeVisible();
 await page.locator('[name="stage_name"]').fill('Himal Capacity Singer');
 await page.locator('[data-entry-go="1"]').click();
 const card=page.locator('[data-stream-position="1"]');
 await card.locator('input[type=file]').setInputFiles({name:'audition.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(4096)});
 await card.getByRole('button',{name:'2. 開始上傳'}).click();
 await expect(card.getByRole('status')).toContainText('目前直接上傳影片空間已滿');
 const fallbackBtn=card.locator('.stream-link-fallback');
 await expect(fallbackBtn).toBeVisible();
 await fallbackBtn.click();
 await expect(page.locator('[name="demo_url"]')).toBeVisible();
 await expect(page.locator('[name="stage_name"]')).toHaveValue('Himal Capacity Singer');
});

test('V2 local duration pre-check allows <60s & 90-600s with advisories, blocks >600s at 0 bytes, and syncs trim range slider',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 let starts=0,trimPayload=null;
 // Simulate <video> metadata duration keyed by selected file name
 await page.addInitScript(()=>{
  const origCreate=Document.prototype.createElement;
  const origCreateUrl=URL.createObjectURL.bind(URL);
  const urlToDur=new Map();
  URL.createObjectURL=blob=>{
   const u=origCreateUrl(blob);
   const name=String(blob?.name||'');
   if(name.includes('short30'))urlToDur.set(u,30);
   else if(name.includes('long660'))urlToDur.set(u,660);
   else if(name.includes('mid150'))urlToDur.set(u,150);
   return u;
  };
  Document.prototype.createElement=function(tag,...rest){
   const el=origCreate.call(this,tag,...rest);
   if(String(tag).toLowerCase()==='video'){
    let fakeDur=NaN;
    Object.defineProperty(el,'duration',{configurable:true,get(){return fakeDur}});
    Object.defineProperty(el,'src',{
     configurable:true,
     set(val){
      if(urlToDur.has(val)){
       fakeDur=urlToDur.get(val);
       setTimeout(()=>{if(typeof el.onloadedmetadata==='function')el.onloadedmetadata()},10);
      }else{
       setTimeout(()=>{if(typeof el.onerror==='function')el.onerror()},10);
      }
     }
    });
   }
   return el;
  };
 });
 await page.route('**/api/e2e/**',route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop(),account={id:'precheck-fixture',role:'member'};
  if(path==='me')return route.fulfill({json:{ok:true,account,stream_video_enabled:true,stream_video_version:2}});
  if(path==='applications')return route.fulfill({json:{ok:true,account,applications:[],testOnly:true}});
  if(path==='stream-intake-test'){
   const b=route.request().postDataJSON();
   if(b.action==='list')return route.fulfill({json:{ok:true,items:[]}});
   if(b.action==='start'){starts++;return route.fulfill({json:{ok:true,id:'precheck-id',uploadURL:'https://upload.videodelivery.net/precheck'}})}
   if(b.action==='check')return route.fulfill({json:{ok:true,id:'precheck-id',state:'trim',durationSeconds:150}});
   if(b.action==='trim'){trimPayload=b;return route.fulfill({json:{ok:true,id:'precheck-id',state:'processing'}})}
  }
  return route.fulfill({json:{ok:true,enabled:false,mode:'invited',testOnly:true}});
 });
 await page.route('https://upload.videodelivery.net/precheck',route=>{
  const m=route.request().method();
  return route.fulfill({status:m==='HEAD'?200:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'HEAD,PATCH,OPTIONS','access-control-allow-headers':'Tus-Resumable,Upload-Offset,Content-Type','access-control-expose-headers':'Upload-Offset,Upload-Length','Upload-Offset':m==='PATCH'?'4096':'0','Upload-Length':'4096'}});
 });
 await page.goto('/member.html#register');
 await expect(page.locator('#application-form')).toBeVisible();
 await page.locator('[data-entry-go="1"]').click();
 await page.locator('[data-lang="zh"]').click();
 const card=page.locator('[data-stream-position="1"]'),input=card.locator('input[type=file]');

 // 1) Link-first recommendation & 48h open-access guidance visible
 await expect(card).toContainText('貼上已有的影片連結（推薦・免等待）');
 await expect(card).toContainText('48 小時補件');

 // 2) Short (<60s) shows non-blocking advisory and keeps upload button enabled
 await input.setInputFiles({name:'short30.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(4096)});
 await expect(card.getByRole('status')).toContainText('約 30 秒');
 await expect(card.getByRole('status')).toContainText('2. 開始上傳');
 await expect(card.getByRole('button',{name:'2. 開始上傳'})).toBeEnabled();
 expect(starts).toBe(0);

 // 3) Too long (>600s) rejected at 0 bytes + reveals 1-tap external link fallback
 await input.setInputFiles({name:'long660.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(4096)});
 await expect(card.getByRole('status')).toContainText('超過 10 分鐘上限');
 await expect(card.locator('.stream-link-fallback')).toBeVisible();
 expect(starts).toBe(0);

 // 4) 150s video accepted with non-blocking advisory, uploads, and visual range slider syncs with mock trim controls
 await input.setInputFiles({name:'mid150.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(4096)});
 await expect(card.getByRole('status')).toContainText('作品規定 60–90 秒');
 await card.getByRole('button',{name:'2. 開始上傳'}).click();
 const slider=card.locator('.stream-trim-range'),summary=card.locator('.stream-trim-summary');
 await expect(slider).toBeVisible();
 await expect(slider).toHaveAttribute('max','60');
 await slider.fill('35');
 await expect(summary).toHaveText('原片總長 150 秒（2:30）｜將保留 0:35 ～ 2:05（90 秒）');
 await card.getByRole('button',{name:'確認保留90秒'}).click();
 expect(trimPayload).toMatchObject({action:'trim',version:2,id:'precheck-id',start:35,end:125,confirmed:true});
 expect(starts).toBe(1);
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 expect(overflow).toBeLessThanOrEqual(1);
});



