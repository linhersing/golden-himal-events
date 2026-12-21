import {test,expect} from '@playwright/test';

test('news and voice award explanations remain consistent in Chinese, English and Nepali',async({page})=>{
 for(const lang of ['zh','en','ne']){
  await page.goto('/news.html');
  await page.locator('[data-lang="'+lang+'"]').click();
  const overview=page.locator('[data-l="awardOverviewBody"]');
  await expect(overview).toContainText('NPR 98,000');
  await expect(overview).toContainText('NPR 235,000');
  await expect(overview).toContainText('NPR 80,000');
  const title=page.locator('[data-l="awardOverviewTitle"]');
  await expect(title).toContainText('NPR 333,000');
  const titleText=await title.textContent();
  expect(titleText).toContain(lang==='ne'?'१०':'10');
  await expect(page.locator('[data-l="guidePrizeText"]')).not.toContainText('＋10');
  await expect(page.locator('a[href="#rules-awards"]')).toHaveCount(1);

  await page.goto('/voice.html');
  await page.locator('[data-lang="'+lang+'"]').click();
  const reward=page.locator('[data-t="rewardsTop"]');
  for(const amount of ['NPR 20,000','NPR 98,000','NPR 235,000','NPR 333,000']){
   await expect(reward).toContainText(amount);
  }
  await expect(page.locator('.voice-prize-tier')).toHaveCount(5);
  await expect(page.locator('a[href="./news.html#rules-awards"]')).toHaveCount(1);
 }
});
test('mobile award descriptions do not change the award grid or introduce horizontal scrolling',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/voice.html');
 await expect(page.locator('.voice-prize-tier')).toHaveCount(5);
 await expect(page.locator('[data-t="rewardsTop"]')).toContainText('NPR 333,000');
 await page.goto('/news.html');
 await page.locator('#rules-awards summary').click();
 await expect(page.locator('[data-l="awardOverviewBody"]')).toBeVisible();
 await expect(page.locator('.prize-table [role="listitem"]')).toHaveCount(5);
});

test('cash prizes appear before the entry action and schedule, without overflow in all languages',async({page})=>{
 for(const width of [320,390,1280]){
  await page.setViewportSize({width,height:844});
  await page.goto('/voice.html');
  for(const lang of ['zh','en','ne']){
   await page.locator('[data-lang="'+lang+'"]').click();
   await expect(page.locator('#voice-hero-pool')).toHaveText('NPR 333,000');
   await expect(page.locator('#voice-hero-max')).toHaveText('NPR 100,000');
   await expect(page.locator('.voice-hero-prizes')).toBeVisible();
   const geometry=await page.evaluate(()=>{
    const hero=document.querySelector('.voice-hero-prizes'),apply=document.querySelector('#home-apply'),prizes=document.querySelector('#voice-prizes'),journey=document.querySelector('#contest-journey');
    const rect=hero.getBoundingClientRect();
    return {beforeApply:hero.compareDocumentPosition(apply)&Node.DOCUMENT_POSITION_FOLLOWING,beforeJourney:prizes.compareDocumentPosition(journey)&Node.DOCUMENT_POSITION_FOLLOWING,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,fit:rect.left>=0&&rect.right<=innerWidth,top:rect.top+scrollY};
   });
   expect(geometry.beforeApply).toBeTruthy();expect(geometry.beforeJourney).toBeTruthy();expect(geometry.fit).toBeTruthy();expect(geometry.overflow).toBeLessThanOrEqual(1);expect(geometry.top).toBeLessThan(844);
  }
 }
 await page.goto('/');
 await expect(page.locator('#home-competition .portal-prize-amount')).toHaveText('NPR 333,000');
 await page.goto('/news.html');
 await expect(page.locator('.news-quick-grid>a').first()).toHaveAttribute('href','#rules-awards');
});
