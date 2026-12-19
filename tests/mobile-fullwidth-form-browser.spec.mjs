import {test,expect} from '@playwright/test';

test('mobile registration form uses full edge-to-edge width without nested side borders or overflow',async({page})=>{
 const member={
  ok:true,
  judging_policy:{mode:'all_stages_test'},
  account:{id:'test-member',role:'member',available_roles:['member']},
  muse_form_enabled:true,
  frontline_form_enabled:true,
  nepal_locations_enabled:true,
  five_demo_enabled:true,
  profile_enabled:false
 };
 await page.route('**/api/e2e/**',async route=>{
  const p=new URL(route.request().url()).pathname.split('/').pop();
  const payload=p==='me'?member:p==='applications'?{ok:true,applications:[]}:{ok:true};
  await route.fulfill({status:200,json:payload});
 });

 for(const width of [320,375,390]){
  await page.setViewportSize({width,height:844});
  await page.goto('/member.html#register');
  await page.locator('[data-lang="zh"]').first().click();
  await expect(page.locator('#member-panel')).toBeVisible();
  if(await page.locator('#start-application').isVisible())await page.locator('#start-application').click();
  await expect(page.locator('#application-form input[name="stage_name"]')).toBeVisible();
  await expect(page.locator('#muse-test-fields input[name="full_name"]')).toBeVisible();

  const metrics=await page.evaluate(()=>{
   const panel=document.getElementById('application-details').getBoundingClientRect();
   const fieldset=document.getElementById('muse-test-fields');
   const fsStyle=getComputedStyle(fieldset);
   const stageInput=document.querySelector('#application-form input[name="stage_name"]').getBoundingClientRect();
   const fullNameInput=document.querySelector('#muse-test-fields input[name="full_name"]').getBoundingClientRect();
   return {
    viewport:document.documentElement.clientWidth,
    scroll:document.documentElement.scrollWidth,
    panelWidth:panel.width,
    fsBorderTop:fsStyle.borderTopWidth,
    fsBorderLeft:fsStyle.borderLeftWidth,
    fsBorderRight:fsStyle.borderRightWidth,
    stageWidth:stageInput.width,
    fullNameWidth:fullNameInput.width
   };
  });

  expect(metrics.scroll).toBeLessThanOrEqual(metrics.viewport);
  expect(metrics.panelWidth).toBeGreaterThanOrEqual(width-1);
  expect(parseFloat(metrics.fsBorderTop)).toBeGreaterThanOrEqual(4);
  expect(metrics.fsBorderLeft).toBe('0px');
  expect(metrics.fsBorderRight).toBe('0px');
  expect(metrics.stageWidth/width).toBeGreaterThanOrEqual(0.94);
  expect(metrics.fullNameWidth/width).toBeGreaterThanOrEqual(0.94);
 }

 // Verify desktop stays cleanly framed
 await page.setViewportSize({width:1280,height:900});
 const desktopPanel=await page.locator('#application-details').evaluate(el=>el.getBoundingClientRect().width);
 expect(desktopPanel).toBeLessThan(1050);
});
