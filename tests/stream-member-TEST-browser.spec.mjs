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
