import {test,expect} from '@playwright/test';

for(const [width,lang] of [[320,'en'],[375,'ne'],[390,'zh']]){
 test(`mobile contest entry and review at ${width}px in ${lang}`,async({page})=>{
  const writes=[];
  await page.route('**/api/**',route=>{
   const request=route.request();
   if(request.method()!=='GET')writes.push(new URL(request.url()).pathname);
   const path=new URL(request.url()).pathname;
   const json=path.endsWith('/me')?
    {ok:true,account:{id:'test-mobile',role:'member'},muse_form_enabled:true,
     frontline_form_enabled:true,nepal_locations_enabled:true,five_demo_enabled:true}:
    {ok:true,applications:[]};
   return route.fulfill({json});
  });
  await page.route('https://**/*',route=>route.abort());
  await page.setViewportSize({width,height:844});
  await page.goto('/voice.html');
  await page.locator('[data-lang='+lang+']').first().click();
  await expect(page.locator('.contest-dock a')).toHaveCount(5);
  await expect(page.locator('#home-apply')).toBeInViewport();
  await page.locator('.contest-dock a[href$="#register"]').click();
  const form=page.locator('#application-form');
  const counter=form.locator('.entry-counter');
  await expect(counter).toHaveText('2 / 5');
  await expect(page.locator('.contest-dock')).toBeHidden();
  const name=form.locator('[name=stage_name]');
  await name.fill('Demo Singer');
  await form.locator('.entry-steps .entry-region-tab').click();
  await expect(counter).toHaveText('3 / 5');
  await expect(name).toBeHidden();
  await form.locator('[name=competition_region]').selectOption('B');
  await page.reload();
  await expect(counter).toHaveText('3 / 5');
  await form.locator('[data-entry-go="1"]').click();
  await expect(counter).toHaveText('4 / 5');
  await form.locator('[name=song_title]').fill('Demo Song');
  await form.locator('[name=demo_url]').fill('https://youtu.be/abcdefghijk');
  await form.locator('[data-entry-go="2"]').click();
  await expect(counter).toHaveText('5 / 5');
  const review=form.locator('.mobile-review');
  await expect(review).toContainText('Demo Singer');
  await expect(review).toContainText('Demo Song');
  await review.locator('dd button').first().click();
  await expect(review.locator('iframe')).toHaveAttribute('src',/abcdefghijk/);
  await review.locator('h4 button').first().click();
  await name.fill('Changed Singer');
  await form.locator('.entry-return').click();
  await expect(review).toContainText('Changed Singer');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await form.locator('button[type=submit]').click();
  await expect(counter).toHaveText('2 / 5');
  expect(writes.filter(path=>path!=='/api/staging/site-traffic')).toEqual([]);
  await page.setViewportSize({width:1280,height:850});
  await expect(form.locator('.entry-region-tab').first()).toBeHidden();
  await expect(form.locator('[name=competition_region]')).toBeVisible();
 });
}

test('mobile next buttons validate each step and send the edited entry once to a mock API',async({page})=>{
 const submissions=[];
 await page.setViewportSize({width:390,height:844});
 await page.route('https://**/*',route=>route.abort());
 await page.route('**/api/**',route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  let json={ok:true,testOnly:true};
  if(path.endsWith('/me'))Object.assign(json,{account:{id:'mobile-01',role:'member'},frontline_form_enabled:true,nepal_locations_enabled:true});
  if(path.endsWith('/applications')){
   if(req.method()==='POST'){
    submissions.push(req.postDataJSON());
    json.application_id='TEST-MOBILE';
   }else json.applications=[];
  }
  return route.fulfill({json});
 });
 await page.goto('/member.html#register');
 const form=page.locator('#application-form');
 const field=name=>form.locator('[name="'+name+'"]');
 const next=()=>form.locator('[data-entry-next]:visible').click();
 await field('stage_name').fill('Test Singer');
 await next();
 await field('competition_region').selectOption('B');
 await field('eligibility_basis').selectOption('graduated');
 await next();
 await expect(form.locator('.entry-counter')).toHaveText('3 / 5');
 await field('province').selectOption('lumbini');
 await field('location_detail').fill('Sample Municipality');
 await field('affiliation').fill('Test College');
 await next();
 await field('song_title').fill('Test Song');
 await field('original_artist').fill('Test Artist');
 await field('song_language').selectOption('Nepali');
 await field('song_key').selectOption('Unknown');
 await field('demo_url').fill('https://youtu.be/abcdefghijk');
 await form.locator('[data-work-position="1"] .video-link-confirm').click();
 await field('video_confirmed').check();
 await next();
 await form.locator('.mobile-review h4 button').first().click();
 await field('stage_name').fill('Edited Singer');
 await form.locator('.entry-return').click();
 await field('no_exclusive_contract').check();
 await field('nonreligious_song_ack').check();
 await form.locator('button[type=submit]').click();
 await expect.poll(()=>submissions.length).toBe(1);
 await expect(page.locator("#entry-confirmation")).toContainText("TEST-MOBILE");
 await expect(page.locator("#entry-confirmation button")).toBeVisible();
 expect(submissions[0]).toMatchObject({stage_name:'Edited Singer',competition_region:'B',province:'lumbini',song_title:'Test Song',video_confirmed:true});
});

test('brand story dock, shared desktop prize source and ?lang= manual switch stay synced',async({page})=>{
 for(const [lang,firstLabel] of [['zh','首頁'],['en','Home'],['ne','गृह']]){
  await page.setViewportSize({width:390,height:844});
  await page.goto('/golden-himal.html');
  await page.locator('.ghp-shared-locale [data-lang="'+lang+'"]').click();
  const dock=page.locator('.contest-dock');
  await expect(dock).toBeVisible();
  await expect(dock.locator('a')).toHaveCount(5);
  await expect(dock.locator('a').first()).toContainText(firstLabel);
  await expect(dock.locator('a').first()).toHaveAttribute('href','./');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
 }
 await page.setViewportSize({width:1280,height:800});
 await expect(page.locator('.contest-dock')).toBeHidden();
 await page.goto('/?lang=en');
 await expect(page.locator('#home-competition .portal-prize-amount')).toHaveText('NPR 333,000');
 await expect(page.locator('.portal-prize-amount')).not.toContainText('{{voice-hero-');
 await page.locator('header [data-lang="zh"]').click();
 await expect(page).toHaveURL(/\?lang=zh$/);
 await page.reload();
 await expect(page.locator('html')).toHaveAttribute('lang','zh-Hant');
 await expect(page.locator('header [data-lang="zh"]')).toHaveAttribute('aria-pressed','true');
});

