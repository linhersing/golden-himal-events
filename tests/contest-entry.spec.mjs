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
