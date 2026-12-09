import {test, expect} from '@playwright/test';

test('the singing-video step uses the form, preserves song fields and waits for a receipt', async ({page}, testInfo) => {
  await page.setViewportSize({width: 360, height: 800});
  const code = 'GHV-54b2fced-a4e1-4659-a4ca-08ce53903990';
  const external = 'https://docs.google.com/forms/d/e/PREVIEW_ONLY/viewform?entry.12345=' + code;
  let received = false;
  let starts = 0;
  await page.context().route('https://docs.google.com/forms/**', route => route.fulfill({
    contentType: 'text/html',
    body: '<h1>Isolated Google Forms hand-off test</h1>',
  }));
  await page.route('**/api/e2e/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname.split('/').pop();
    const account = {id: 'fictional-member', role: 'member'};
    if (path === 'me') return route.fulfill({json: {ok: true, account, google_form_video_enabled: true}});
    if (path === 'applications') return route.fulfill({json: {ok: true, account, applications: [], testOnly: true}});
    if (path === 'google-form-video') {
      const body = request.postDataJSON();
      expect(body).toMatchObject({round_code: '2027-01', position: 1});
      if (body.action === 'start') {
        starts++;
        return route.fulfill({json: {ok: true, upload_url: external}});
      }
      return route.fulfill({json: {ok: true, received}});
    }
    return route.fulfill({json: {ok: true, enabled: false, mode: 'invited', testOnly: true}});
  });
  await page.goto('/member.html#register');
  await page.locator('#application-form').waitFor({state: 'visible'});
  await page.locator('[data-entry-go="1"]').click();
  await page.locator('[data-lang="zh"]').click();
  await page.locator('[name="song_title"]').fill('測試歌名');
  const card = page.locator('.form-video-upload').first();
  await expect(card.getByRole('button', {name: '上傳影片'})).toBeVisible();
  await expect(page.locator('[name="demo_url"]')).toBeVisible();
  await expect(page.locator('.video-platform-picker').first()).toBeVisible();
  await card.screenshot({path: testInfo.outputPath('phone-video-before-receipt.png')});
  const next = page.waitForEvent('popup');
  await card.getByRole('button', {name: '上傳影片'}).click();
  const googleTab = await next;
  await googleTab.waitForURL(external);
  await expect(page.locator('[name="demo_url"]')).toBeHidden();
  await expect(page.locator('.video-platform-picker').first()).toBeHidden();
  await googleTab.close();
  expect(starts).toBe(1);
  await card.getByRole('button', {name: '確認影片已送出'}).click();
  await expect(card.getByRole('status')).toContainText('還沒收到影片');
  expect(await page.locator('[name="song_title"]').inputValue()).toBe('測試歌名');
  received = true;
  await card.getByRole('button', {name: '確認影片已送出'}).click();
  await expect(card.getByRole('status')).toContainText('已收到影片');
  await page.locator('[data-lang="en"]').click();
  await expect(card.getByRole('status')).toContainText('Video received');
  await page.locator('[data-lang="ne"]').click();
  await expect(card.getByRole('status')).toContainText('भिडियो प्राप्त भयो');
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(width[0]).toBeLessThanOrEqual(width[1]);
  await card.screenshot({path: testInfo.outputPath('phone-video-received-ne.png')});
});
