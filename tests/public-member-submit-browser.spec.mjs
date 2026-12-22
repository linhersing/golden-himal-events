import {test,expect} from '@playwright/test';
import {publicMemberFixture} from './fixtures/public-member-submit.mjs';
import {mkdir} from 'node:fs/promises';

for(const {width,age} of [{width:390,age:true},{width:390,age:false},{width:1280,age:false}])test('public member real handler stores '+(age?'18+':'legacy')+' browser form at '+width+'px',async({page})=>{
 test.setTimeout(60000);
 const db=publicMemberFixture({age});
 try{
  await page.setViewportSize({width,height:850});
  await page.route('**/api/e2e/**',async route=>{
   const request=route.request(),path=new URL(request.url()).pathname.split('/').pop();
   const response=await db.call(request.method()==='POST'?request.postDataJSON():undefined,path);
   await route.fulfill({status:response.status,body:await response.text(),contentType:'application/json'});
  });
  await page.goto('/member.html#register');
  const contact={full_name:'TEST Public Legal Name',contact_phone:'+977 9800000000',contact_email:'public@example.invalid',contact_handle:'TEST Contact',city:'TEST City',street_address:'TEST Tol',educational_background:'TEST Graduate',short_description:'TEST Description',musical_training:'TEST Training'};
  const fillContact=async ([key,value])=>{
   const input=page.locator('#application-form [name='+key+']');
   await expect(input).toBeEnabled();await input.fill(value);
  }
  const isAddress=([key])=>['city','street_address'].includes(key);
  for(const pair of Object.entries(contact).filter(pair=>!isAddress(pair)))await fillContact(pair);
  const name=width===390?'測':'TEST Codex 1120',count=width===390?5:1;
  await page.locator('[name=stage_name]').fill(name);
  if(width===390){
   await page.locator('[data-entry-next]:visible').click();
   await expect(page.locator('#application-form .entry-counter')).toHaveText('3 / 5');
  }
  await expect(page.locator('#frontline-test-fields')).toBeVisible();
  for(const pair of Object.entries(contact).filter(isAddress))await fillContact(pair);
  await page.locator('[name=location_detail]').fill('TEST Municipality');
  if(age){
   const birth=page.locator('[name=birth_date]');
   await expect(birth).toBeVisible();
   await expect(page.locator('[name=eligibility_basis]')).toBeHidden();
   await expect(page.locator('[name=affiliation]')).toBeHidden();
   await expect(page.locator('#registration-address [name=city]')).toBeVisible();
   await birth.fill('2015-01-01');
   expect(await birth.evaluate(element=>element.checkValidity())).toBe(false);
   await birth.fill('2000-01-01');
   expect(await birth.evaluate(element=>element.checkValidity())).toBe(true);
  }else await page.locator('[name=affiliation]').fill('TEST College');
  await page.locator('[data-entry-next]:visible').click();
  await page.locator('[name=song_title]').fill('TEST Song 1');
  await page.locator('[name=original_artist]').fill('TEST Artist');
  await page.locator('[name=song_language]').selectOption('Nepali');
  await page.locator('[name=song_key]').selectOption('Unknown');
  await page.locator('[name=demo_url]').fill('https://youtu.be/TEST_PUB001');
 await page.locator('[data-work-position="1"] .video-link-confirm').click();
  await page.locator('[name=video_confirmed]').check();
  const review=async()=>{
   await page.locator('[data-entry-next]:visible').click();
   for(const name of ['no_exclusive_contract','nonreligious_song_ack'])await page.locator('[name='+name+']').check();
  };
  const root=process.env.GHV_SCREENSHOT_DIR||'test-results/public-submit';await mkdir(root,{recursive:true});
  if(count===5){
   for(let i=2;i<=count;i++){
    await page.locator('#demo-add').click();
    await page.locator('[name=demo_'+i+'_title]').fill('TEST Song '+i);
    await page.locator('[name=demo_'+i+'_artist]').fill('TEST Artist');
    await page.locator('[name=demo_'+i+'_language]').selectOption('Nepali');
    await page.locator('[name=demo_'+i+'_url]').fill('https://youtu.be/TEST_PUB00'+i);
    await page.locator('[data-work-position="'+i+'"] .video-link-confirm').click();
    await expect(page.locator('.demo-work-card[open]')).toHaveCount(1);
   }
   const widths=await page.locator('.demo-work-card').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().width));
   expect(Math.max(...widths)-Math.min(...widths)).toBeLessThanOrEqual(1);
   await page.locator('[data-work-position="2"] > summary').click();
   await page.locator('[name=demo_2_url]').fill('https://youtu.be/TEST_PUB001');
   await page.locator('[data-work-position="2"] .video-link-confirm').click();
   await review();
   if(age){
    await page.locator('#entry-proof-details summary').click();
    await expect(page.locator('#age-proof-types')).toBeVisible();
   }
   for(const [button,message] of [['EN','A video link is repeated'],['नेपाली','भिडियो लिंक दोहोरिएको छ'],['中文','Demo 影片連結重複了']]){
    await page.getByRole('button',{name:button,exact:true}).click();
    const rejected=page.waitForResponse(r=>r.url().endsWith('/api/e2e/applications')&&r.request().method()==='POST');
    await page.locator('#application-form [type=submit]').click();
    expect((await rejected).status()).toBe(422);
    await expect(page.locator('#member-status')).toContainText(message);
    await expect(page.locator('[name=stage_name]')).toHaveValue(name);
    expect(db.sqlite.prepare('SELECT COUNT(*) AS n FROM e2e_applications').get().n).toBe(0);
   }
   await page.screenshot({path:root+'/public-submit-help-mobile.png'});
   await page.locator('[data-entry-back]:visible').click();
   await page.locator('[name=demo_2_url]').fill('https://youtu.be/TEST_PUB002');
   await page.locator('[data-work-position="2"] .video-link-confirm').click();
  }
  await review();
  const responsePromise=page.waitForResponse(r=>r.url().endsWith('/api/e2e/applications')&&r.request().method()==='POST');
  await page.locator('#application-form [type=submit]').click();
  const response=await responsePromise;
  expect(response.status(),JSON.stringify(await response.json())+' payload '+response.request().postData()).toBe(201);
  await expect(page.locator('#member-status')).toContainText('等待主辦方核准');
  await expect(page.locator('#entries')).toContainText(name);
  await expect(page.locator('#entries')).toContainText('等待主辦方核准');
  expect(db.sqlite.prepare('SELECT COUNT(*) AS n FROM e2e_applications').get().n).toBe(1);
  expect(db.sqlite.prepare('SELECT COUNT(*) AS n FROM e2e_demo_2027_videos').get().n).toBe(count);
  const stored=db.sqlite.prepare('SELECT contact_email,city FROM e2e_muse_audition_details').get();
  expect({...stored}).toEqual({contact_email:contact.contact_email,city:contact.city});
  await page.reload();await expect(page.locator('#entries')).toContainText(name);
  await page.screenshot({path:root+'/public-submit-saved-'+width+'.png'});
 }finally{db.close()}
});
