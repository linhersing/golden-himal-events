import { test, expect } from '@playwright/test';

for (const { locale, htmlLang, navVoice, memberHeading } of [
 { locale: 'ne-NP', htmlLang: 'ne', navVoice: 'गायन प्रतियोगिता', memberHeading: 'गायक दर्ता' },
 { locale: 'en-US', htmlLang: 'en', navVoice: 'Singing Contest', memberHeading: 'Singer registration' },
 { locale: 'zh-TW', htmlLang: 'zh-Hant', navVoice: '歌唱比賽', memberHeading: '歌手報名' },
 { locale: 'ja-JP', htmlLang: 'en', navVoice: 'Singing Contest', memberHeading: 'Singer registration' }
]) {
 test('first-time visitor auto-detects site language from device locale ' + locale, async ({ browser }) => {
  const context = await browser.newContext({ locale, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  try {
   await page.goto('/');
   await expect(page.locator('html')).toHaveAttribute('lang', htmlLang);

   await page.goto('/voice.html');
   await expect(page.locator('html')).toHaveAttribute('lang', htmlLang);
   await expect(page.locator('.ghp-shared-nav [data-ghp-nav="voice"]')).toHaveText(navVoice);

   await page.goto('/member.html');
   await expect(page.locator('html')).toHaveAttribute('lang', htmlLang);
   await expect(page.locator('h1.page-heading')).toContainText(memberHeading);
   await expect(page.locator('.ghp-shared-nav [data-ghp-nav="voice"]')).toHaveText(navVoice);

   await page.goto('/news.html');
   await expect(page.locator('html')).toHaveAttribute('lang', htmlLang);
  } finally {
   await context.close();
  }
 });
}

test('manual language selection overrides device locale and persists across pages', async ({ browser }) => {
 const context = await browser.newContext({ locale: 'ne-NP', viewport: { width: 390, height: 844 } });
 const page = await context.newPage();
 try {
  await page.goto('/voice.html');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ne');
  await page.locator('.ghp-shared-locale [data-lang="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.ghp-shared-nav [data-ghp-nav="voice"]')).toHaveText('Singing Contest');

  await page.goto('/member.html');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.ghp-shared-nav [data-ghp-nav="voice"]')).toHaveText('Singing Contest');
 } finally {
  await context.close();
 }
});

test('member registration stages maintain unified readable mobile typography without overflow', async ({ page }) => {
 await page.setViewportSize({ width: 390, height: 844 });
 const account = { id: 'typo-member-fixture', role: 'member' };
 await page.route('**/api/e2e/**', route => {
  const path = new URL(route.request().url()).pathname.split('/').pop();
  if (path === 'me') return route.fulfill({ json: { ok: true, account, frontline_2027_enabled: true, frontline_2027_age_enabled: true } });
  if (path === 'applications') return route.fulfill({ json: { ok: true, account, applications: [], testOnly: true } });
  return route.fulfill({ json: { ok: true, enabled: false, mode: 'invited', testOnly: true } });
 });

 await page.goto('/member.html#register');
 await expect(page.locator('#application-form')).toBeVisible();

 // Stage 0 (Personal details)
 const stage0Metrics = await page.evaluate(() => {
  const input = document.querySelector('#entry-stage-0 input[name="stage_name"]');
  const btn = document.querySelector('#entry-stage-0 [data-entry-next]');
  return {
   overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
   inputFont: parseFloat(getComputedStyle(input).fontSize),
   inputHeight: input.getBoundingClientRect().height,
   btnFont: parseFloat(getComputedStyle(btn).fontSize),
   btnHeight: btn.getBoundingClientRect().height
  };
 });
 expect(stage0Metrics.overflow).toBeLessThanOrEqual(1);
 expect(stage0Metrics.inputFont).toBeGreaterThanOrEqual(18);
 expect(stage0Metrics.inputHeight).toBeGreaterThanOrEqual(52);
 expect(stage0Metrics.btnFont).toBeGreaterThanOrEqual(18);
 expect(stage0Metrics.btnHeight).toBeGreaterThanOrEqual(52);

 // Stage 2 (Review and submit)
 await page.locator('[data-entry-go="2"]').click();
 const stage2Metrics = await page.evaluate(() => {
  const submit = document.querySelector('#entry-stage-2 button[type="submit"]');
  return {
   overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
   btnFont: parseFloat(getComputedStyle(submit).fontSize),
   btnHeight: submit.getBoundingClientRect().height
  };
 });
 expect(stage2Metrics.overflow).toBeLessThanOrEqual(1);
 expect(stage2Metrics.btnFont).toBeGreaterThanOrEqual(18);
 expect(stage2Metrics.btnHeight).toBeGreaterThanOrEqual(52);
});
