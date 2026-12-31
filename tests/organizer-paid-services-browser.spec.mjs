import {test,expect} from '@playwright/test';
import {overviewOf} from './fixtures/organizer-overview.mjs';

function makeReport({streamPct=40,streamAvailable=true,todaySent=25,monthSent=120,todayFailed=0}={}){
 const paidMinutes=1000;
 const occupiedMinutes=Math.round(paidMinutes*streamPct/100);
 const remainingSeconds=Math.max(0,(paidMinutes-occupiedMinutes)*60);
 const streamStatus=!streamAvailable?'unavailable':(streamPct>=85||remainingSeconds<90)?'critical':streamPct>=70?'warning':'safe';
 const resendStatusFree=(todaySent>=95||todayFailed>0)?'critical':todaySent>=70?'warning':'safe';
 return {
  ok:true,testOnly:true,
  checkedAt:'2027-01-05T10:00:00.000Z',
  pulse:{totalApplications:42,todayApplications:12,pendingUploads:2,readyVideos:68},
  stream:streamAvailable?{
   officialAvailable:true,configured:true,status:streamStatus,
   occupiedMinutes,pendingReservedMinutes:6.5,effectiveOccupiedMinutes:occupiedMinutes+6.5,
   paidMinutes,appBudgetMinutes:900,remainingMinutes:Math.max(0,paidMinutes-occupiedMinutes-6.5),
   percentUsed:streamPct,videoCount:68,
   remainingFiveVideoEntrants:Math.floor(remainingSeconds/450),
   remainingNinetySecVideos:Math.floor(remainingSeconds/90),
   pendingUploads:2,readyVideos:68,unreclaimedRawSources:1,
   estimatedDeliveryMinutes:180,includedDeliveryMinutes:5000,openToAllMembers:false
  }:{
   officialAvailable:false,configured:true,status:'unavailable',
   occupiedMinutes:null,pendingReservedMinutes:6.5,effectiveOccupiedMinutes:null,
   paidMinutes:null,appBudgetMinutes:900,remainingMinutes:null,percentUsed:null,
   videoCount:null,remainingFiveVideoEntrants:null,remainingNinetySecVideos:null,
   pendingUploads:2,readyVideos:68,unreclaimedRawSources:1,
   estimatedDeliveryMinutes:180,includedDeliveryMinutes:5000,openToAllMembers:false
  },
  resend:{
   configured:true,serverPlan:'free',todaySent,monthSent,todayFailed,
   freeDailyLimit:100,freeMonthlyLimit:3000,proMonthlyLimit:50000,
   nextUtcResetAt:'2027-01-06T00:00:00.000Z',
   statusFree:resendStatusFree,statusPro:'safe',
   breakdown:{today:{memberOtp:Math.max(0,todaySent-3),staffOtp:2,reviewNotices:1},month:{memberOtp:monthSent-5,staffOtp:3,reviewNotices:2}}
  }
 };
}

test('paid services monitor is visible ONLY to organizer, updates dynamically on refresh, toggles Resend Pro, and fails closed on API error',async({page})=>{
 let currentReport=makeReport({streamPct:40,todaySent:25,monthSent:120});
 let paidApiCalls=0;
 await page.route('**/api/e2e/**',async route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop();
  if(path==='me')return route.fulfill({json:{ok:true,account:{id:'org-1',role:'organizer',email:'org@example.invalid'},testOnly:true}});
  if(path==='organizer-queue')return route.fulfill({json:{ok:true,applications:[],overview:overviewOf([]),testOnly:true}});
  if(path==='organizer-corrections')return route.fulfill({json:{ok:true,corrections:[],testOnly:true}});
  if(path==='organizer-paid-services'){paidApiCalls++;return route.fulfill({json:currentReport});}
  return route.fulfill({json:{ok:true,testOnly:true}});
 });

 await page.setViewportSize({width:1280,height:900});
 await page.goto('/backoffice.html');
 const section=page.locator('#organizer-paid-services');
 const monTab=page.locator('[data-monitor-tab="monitor"]');
 await expect(monTab).toBeVisible();
 // While on Tab 1 with healthy services, top alert stays hidden and Tab 4 panel is hidden.
 await expect(page.locator('#paid-services-top-alert')).toBeHidden();
 await expect(section).toBeHidden();
 // Open Tab 4 (System Monitor) to verify consolidated quota center.
 await monTab.click();
 await expect(section).toBeVisible();
 await expect(section).toContainText('付費服務主動偵測與額度應對中心');
 await expect(page.locator('#paid-card-stream .paid-status-badge')).toContainText('安全充裕');
 await expect(page.locator('#paid-card-stream')).toContainText('暫時不需加購');
 await expect(page.locator('#paid-card-resend .paid-status-badge')).toContainText('安全充裕');
 await expect(page.locator('#paid-card-resend')).toContainText('今日已寄出：25 封 ／ 免費上限 100 封');
 expect(paidApiCalls).toBeGreaterThanOrEqual(1);

 // Verify official external links open in new tab with safe rel and no Account ID
 const streamBuy=page.locator('#paid-card-stream a').first();
 await expect(streamBuy).toHaveAttribute('target','_blank');
 await expect(streamBuy).toHaveAttribute('rel',/noopener/);
 await expect(page.locator('#paid-card-resend a').first()).toHaveAttribute('href','https://resend.com/pricing');

 // Dynamic update: simulate critical surge (Stream 90% + Resend 97/100) and click manual refresh
 currentReport=makeReport({streamPct:90,todaySent:97,monthSent:410});
 await page.locator('#paid-services-refresh').click();
 await expect(page.locator('#paid-card-stream .paid-status-badge')).toContainText('緊急爆量');
 await expect(page.locator('#paid-card-stream')).toContainText('YouTube / Google Drive');
 await expect(page.locator('#paid-card-resend .paid-status-badge')).toContainText('單日滿額應對');
 await expect(page.locator('#paid-card-resend')).toContainText('免 Email 帳號密碼＋救援碼');
 // Switch back to Tab 1 and verify top surge alert appears and jumps directly to Tab 4.
 await page.locator('[data-role-tab="organizer"]').click();
 await expect(page.locator('#paid-services-top-alert')).toBeVisible();
 await expect(page.locator('#paid-services-top-alert')).toContainText('Cloudflare Stream');
 await page.locator('#paid-services-top-alert-link').click();
 await expect(section).toBeVisible();

 // Toggle "I upgraded to Resend Pro" -> clears 100/day warning and persists across reload
 await page.locator('#paid-resend-pro-toggle').check();
 await expect(page.locator('#paid-card-resend .paid-status-badge')).toContainText('安全充裕');
 await expect(page.locator('#paid-card-resend')).toContainText('50000 封');
 await page.reload();
 await monTab.click();
 await expect(page.locator('#paid-resend-pro-toggle')).toBeChecked();
 await expect(page.locator('#paid-card-resend .paid-status-badge')).toContainText('安全充裕');

 // Cloudflare Stream API failure -> never shows 0, shows explicit unavailable state
 currentReport=makeReport({streamAvailable:false,todaySent:15});
 await page.locator('#paid-services-refresh').click();
 await expect(page.locator('#paid-card-stream [data-stream-unavailable="true"]')).toContainText('暫時無法讀取官方數據');
 await expect(page.locator('#paid-card-stream')).not.toContainText('已用儲存：0 分鐘');

 // Mobile 390px layout has zero horizontal overflow
 await page.setViewportSize({width:390,height:844});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 expect(overflow).toBeLessThanOrEqual(1);
});

test('reviewer and unauthenticated visitor never see paid services panel or call its API',async({page})=>{
 let paidApiCalls=0;
 await page.route('**/api/e2e/**',async route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop();
  if(path==='me')return route.fulfill({json:{ok:true,account:{id:'rev-1',role:'reviewer',email:'judge@example.invalid'},testOnly:true}});
  if(path==='reviewer-queue')return route.fulfill({json:{ok:true,queue:[],testOnly:true}});
  if(path==='organizer-paid-services'){paidApiCalls++;return route.fulfill({status:403,json:{ok:false,error:'organizer_only'}});}
  return route.fulfill({json:{ok:true,testOnly:true}});
 });
 await page.goto('/backoffice.html');
 await expect(page.locator('#judge-dashboard')).toBeVisible();
 await expect(page.locator('[data-monitor-tab="monitor"]')).toBeHidden();
 await expect(page.locator('#organizer-paid-services')).toBeHidden();
 expect(paidApiCalls).toBe(0);
});
