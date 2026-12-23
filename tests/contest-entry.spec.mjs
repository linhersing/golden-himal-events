import { test, expect } from '@playwright/test';

test('contest entry is readable and opens the contest in each language', async ({page}) => {
  const link = page.locator('.contest-entry');
  for (const [lang, label] of [
    ['zh','進入歌唱比賽'],
    ['en','Explore the singing contest'],
    ['ne','गायन प्रतियोगिता हेर्नुहोस्'],
  ]) {
    await page.goto('/');
    await page.locator(`[data-lang="${lang}"]`).first().click();

    for (const width of [320,375,390,650,651,768,1280]) {
      await page.setViewportSize({width,height:width < 650 ? 640 : 800});
      await expect(page.locator('#home-competition')).toHaveAttribute('href','./voice.html');
      if(width>650){
        await expect(link).toBeHidden();
        await expect(page.locator('#home-competition')).toBeVisible();
        continue;
      }
      await expect(link).toHaveAccessibleName(label);
      await expect(link).toBeInViewport({ratio:0.99});
      expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.setViewportSize({width:320,height:640});
    await page.addStyleTag({content:'html {font-size:200% !important}'});
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeInViewport({ratio:0.99});
    expect(await link.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await link.click();
    await expect(page).toHaveURL(/\/voice\.html/);
  }
});

test('phone homepage exposes contest navigation in both orientations', async ({browser}) => {
  const page = await browser.newPage({hasTouch:true,isMobile:true,locale:'zh-TW'});
  await page.goto('/');
  const dock = page.locator('.contest-dock');
  for (const [width,height] of [[320,568],[390,664],[844,390]]) {
    await page.setViewportSize({width,height});
    await expect(page.locator(".phone-apply")).toHaveAttribute("href","./member.html#register");
    await expect(page.locator(".phone-awards")).toContainText("NPR");
    if(width < height) await expect(page.locator(".phone-apply")).toBeInViewport({ratio:0.99});
    await expect(dock).toBeInViewport({ratio:0.99});
    await expect(dock.getByText('報名')).toBeVisible();
    await expect(dock.locator('[aria-current=page]')).toHaveText('首頁');
    await dock.getByText('首頁').click({trial:true});
  }
  await dock.getByText('規則').click();
  await expect(dock.locator('[aria-current=page]')).toHaveText('規則');
  await dock.getByText('首頁').click();
  await expect(page).toHaveURL(/\/(?:index\.html)?$/);
  await expect(dock.locator('[aria-current=page]')).toHaveText('首頁');
  await page.setViewportSize({width:1366,height:900});
  await expect(dock).toBeHidden();
  await expect(page.locator(".phone-event")).toBeHidden();
  await page.goto('/');
  await expect(dock).toBeHidden();
  await expect(page.locator(".phone-event")).toBeHidden();
  await page.close();
});
