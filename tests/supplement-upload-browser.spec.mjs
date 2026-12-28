import {test,expect} from '@playwright/test';

for(const width of [390,1366])for(const lang of ['zh','en','ne']){
 test(`supplement keeps private upload, key and LINE (${width}, ${lang})`,async({page})=>{
  const entry={id:'fixture',round_code:'2027-01',phase:'demo',status:'submitted',approval_state:'pending',song_key:'C major',video_supplement_state:'pending',video_supplement_deadline:1820000000};
  let submitted;
  await page.setViewportSize({width,height:850});
  await page.route('**/api/e2e/**',async route=>{
   const key=new URL(route.request().url()).pathname.split('/').pop();
   const payload=route.request().method()==='POST'?route.request().postDataJSON():null;
   const result=key==='me'?{account:{id:'member',role:'member'},stream_supplement_enabled:true}
    :key==='applications'?{applications:[entry]}
    :key==='stream-intake-test'&&payload.action==='list'?{items:[{id:'ready-replacement',position:1,state:'ready'}]}
    :key==='stream-intake-test'&&payload.action==='check'?{id:'ready-replacement',state:'ready'}
    :key==='submit-video-supplement'?(submitted=payload,entry.video_supplement_state='submitted',{application_id:'fixture',testOnly:true}):{};
   await route.fulfill({json:{ok:true,...result}});
  });
  await page.goto('/member.html?lang='+lang);
  const form=page.locator('#entries form').filter({has:page.locator('[name=song_key]')});
  await expect(page.locator('[data-l=museContact]').first()).toContainText('LINE');
  await expect(form.locator('select[name=song_key]')).toHaveValue('C major');
  await expect(form.locator('.stream-member-card')).toBeVisible();
  await expect(form.locator('.stream-member-status')).toHaveAttribute('data-state','ready');
  await form.locator('select[name=song_key]').selectOption('D minor');
  await form.locator('button[type=submit]').click();
  await expect.poll(()=>submitted).toEqual({application_id:'fixture',song_key:'D minor',stream_receipts:[{position:1,intent_id:'ready-replacement',version:2}]});
 });
}

test('a phone file uploads privately during a correction and needs no public URL',async({page})=>{
 let requestBody,uploadedBytes=0;
 const entry={id:'fixture',round_code:'2027-01',phase:'demo',status:'submitted',approval_state:'pending',video_supplement_state:'pending',video_supplement_deadline:1820000000};
 await page.setViewportSize({width:390,height:850});
 await page.route('https://upload.videodelivery.net/**',async route=>{
  const req=route.request();
  if(req.method()==='PATCH')uploadedBytes+=req.postDataBuffer().length;
  await route.fulfill({status:204,headers:{'Upload-Offset':String(uploadedBytes),
   'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'HEAD, PATCH, OPTIONS',
   'Access-Control-Allow-Headers':'*','Access-Control-Expose-Headers':'Upload-Offset'}});
 });
 await page.route('**/api/e2e/**',async route=>{
  const key=new URL(route.request().url()).pathname.split('/').pop();
  const body=route.request().method()==='POST'?route.request().postDataJSON():null;
  let result={ok:true};
  if(key==='me')Object.assign(result,{account:{id:'member',role:'member'},stream_supplement_enabled:true});
  if(key==='applications')result.applications=[entry];
  if(key==='stream-intake-test'){
   expect(body.supplement_application_id).toBe(entry.id);
   if(body.action==='list')result.items=[];
   if(body.action==='start')Object.assign(result,{id:'new-video',uploadURL:'https://upload.videodelivery.net/fixture'});
   if(body.action==='check')Object.assign(result,{id:'new-video',state:uploadedBytes?'ready':'processing'});
  }
  if(key==='submit-video-supplement'){
   requestBody=body;entry.video_supplement_state='submitted';
   Object.assign(result,{testOnly:true,application_id:entry.id});
  }
  await route.fulfill({json:result});
 });
 await page.goto('/member.html?lang=en');
 const form=page.locator('#entries form').filter({has:page.locator('select[name=song_key]')});
 const card=form.locator('.stream-member-card');
 await expect(card.locator('.stream-pick-button')).toBeVisible();
 await card.locator('input[type=file]').setInputFiles({name:'fixture.mp4',mimeType:'video/mp4',buffer:Buffer.alloc(4096)});
 await expect(card.locator('.stream-member-status')).toHaveAttribute('data-state','ready',{timeout:12000});
 expect(uploadedBytes).toBe(4096);
 await expect(form.locator('[name=demo_url]')).toBeDisabled();
 await form.locator('button[type=submit]').click();
 await expect.poll(()=>requestBody).toEqual({application_id:'fixture',stream_receipts:[{position:1,intent_id:'new-video',version:2}]});
});

test('the default file picker does not require replacing an existing video to correct the song key',async({page})=>{
 const entry={id:'fixture',round_code:'2027-01',phase:'demo',status:'submitted',approval_state:'pending',
  song_key:'C major',demo_url:'https://youtu.be/fixture',video_supplement_state:'pending',video_supplement_deadline:1820000000};
 let submitted;
 await page.route('**/api/e2e/**',async route=>{
  const key=new URL(route.request().url()).pathname.split('/').pop();
  let result={ok:true};
  if(key==='me')Object.assign(result,{account:{id:'member',role:'member'},stream_supplement_enabled:true});
  if(key==='applications')result.applications=[entry];
  if(key==='stream-intake-test')result.items=[];
  if(key==='submit-video-supplement'){
   submitted=route.request().postDataJSON();
   entry.video_supplement_state='submitted';
   Object.assign(result,{application_id:entry.id,testOnly:true});
  }
  await route.fulfill({json:result});
 });
 await page.goto('/member.html?lang=en');
 const form=page.locator('#entries form').filter({has:page.locator('select[name=song_key]')});
 await expect(form.locator('.stream-pick-button')).toBeEnabled();
 await form.locator('select[name=song_key]').selectOption('D minor');
 await form.locator('button[type=submit]').click();
 await expect.poll(()=>submitted).toEqual({application_id:'fixture',song_key:'D minor'});
});
