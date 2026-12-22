import {test,expect} from '@playwright/test';
import {publicMemberFixture} from './fixtures/public-member-submit.mjs';

const languages=[
 {locale:'zh',htmlLang:'zh-Hant',age:/18 歲/,noDegree:/學歷不限/,birthday:/出生年月日/,proof:/身分證、出生證明、學生證或工作證/},
 {locale:'en',htmlLang:'en',age:/(?:at least 18|18 or older)/i,noDegree:/no education requirement/i,birthday:/Date of birth/i,proof:/national ID.*birth certificate.*student ID.*work ID/i},
 {locale:'ne',htmlLang:'ne',age:/१८ वर्ष/,noDegree:/शैक्षिक योग्यता अनिवार्य छैन/,birthday:/जन्म मिति/,proof:/नागरिकता.*जन्मदर्ता.*विद्यार्थी.*कर्मचारी/}
];
for(const language of languages)test('2027 eligibility, proof choices and form agree in '+language.locale,async({page})=>{
 const fixture=publicMemberFixture({age:true});
 try{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/api/staging/registration-window',route=>route.fulfill({json:{mode:'testing',officialRegistrationOpen:false,januaryEligibility:'age_18'}}));
  await page.route('**/api/e2e/**',async route=>{
   const request=route.request(),path=new URL(request.url()).pathname.split('/').pop();
   const response=await fixture.call(request.method()==='POST'?request.postDataJSON():undefined,path);
   await route.fulfill({status:response.status,body:await response.text(),contentType:'application/json'});
  });
  await page.goto('/news.html');
  await page.locator('[data-lang='+language.locale+']').click();
  await page.locator('#rules-eligibility summary').click();
  const eligibility=page.locator('[data-l=ageNewsBody]');
  await expect(eligibility).toContainText(language.age);
  await expect(eligibility).toContainText(language.noDegree);
  await expect(page.locator('[data-l=ageNewsProof]')).toContainText(language.proof);
  await page.goto('/member.html#register');
  await expect(page.locator('html')).toHaveAttribute('lang',language.htmlLang);
  await page.locator('.entry-steps .entry-region-tab').click();
  await expect(page.locator('[name=birth_date]')).toBeVisible();
  await expect(page.locator('#legacy-category-field')).toBeHidden();
  await expect(page.locator('#frontline-education-basis')).toBeHidden();
  await expect(page.locator('#university-statement')).toBeHidden();
  await expect(page.locator('#community-statement')).toBeHidden();
  await expect(page.locator('[name=competition_region]')).toBeVisible();
  await expect(page.locator('[data-l=frontlineBirthDate]')).toContainText(language.birthday);
  await expect(page.locator('[data-l=frontlineAgeNotice]')).toContainText(language.age);
  await expect(page.locator('[data-l=frontlineAgeNotice]')).toContainText(language.noDegree);
  await expect(page.locator('#age-proof-types')).toContainText(language.proof);
  await expect(page.locator('#eligibility-private-upload')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
 }finally{fixture.close()}
});
