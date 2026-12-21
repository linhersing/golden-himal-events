import {test,expect} from '@playwright/test';

test('registration guide: language, six steps, FAQ, navigation and mobile layout',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('/registration-guide.html?lang=ne');
 await expect(page.locator('html')).toHaveAttribute('lang','ne');
 for(const [lang,htmlLang] of [['en','en'],['zh','zh-Hant'],['ne','ne']]){
  await page.locator('[data-guide-select="'+lang+'"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang',htmlLang);
  const guide=page.locator('[data-guide-lang="'+lang+'"]');
  await expect(guide).toBeVisible();
  await expect(guide.locator('.guide-steps>li')).toHaveCount(6);
  await expect(guide.locator('.guide-primary').first()).toHaveAttribute('href','./member.html?lang='+lang+'#register');
  await guide.locator('summary').first().click();
  await expect(guide.locator('details').first()).toHaveAttribute('open','');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 }
 await page.reload();
 await expect(page.locator('html')).toHaveAttribute('lang','ne');
 await page.goto('/voice.html?lang=ne');
 await expect(page.locator('.ghv-guide-entry')).toBeVisible();
 await expect(page.locator('.ghv-guide-entry [data-guide-label=ne]')).toBeVisible();
 await page.locator('.ghv-guide-entry').click();
 await expect(page.locator('html')).toHaveAttribute('lang','ne');
 await page.goto('/member.html?lang=ne#register');
 await expect(page.locator('.ghv-guide-entry')).toBeVisible();
});
