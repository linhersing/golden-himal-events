import {test,expect} from '@playwright/test';
import {overviewOf} from './fixtures/organizer-overview.mjs';

const OFFICIAL_GMAIL_URL='https://accounts.google.com/AccountChooser?Email=goldenhimalpalace@gmail.com&continue=https%3A%2F%2Fmail.google.com%2Fmail%2F%3Fauthuser%3Dgoldenhimalpalace%2540gmail.com';

const sampleApp={
 id:'app-101',
 account_id:'acc-101',
 round_code:'2027-01',
 category:'university',
 province:'bagmati',
 stage_name:'Aarav Vocal',
 song_title:'Himalayan Echo',
 original_artist:'Artist A',
 song_language:'Nepali',
 song_key:'C',
 status:'submitted',
 approval_state:'pending',
 demo_url:'/api/e2e/stream-playback-test?application=app-101&position=1',
 videos:[{position:1,song_title:'Himalayan Echo',original_artist:'Artist A',song_language:'Nepali',demo_url:'/api/e2e/stream-playback-test?application=app-101&position=1'}]
};

const activeItem={
 id:'src-ready-1',
 memberRef:'acc-101',
 shortRef:'app-101',
 round:'2027-01',
 position:1,
 title:'GHV-TEST-Demo1-src-ready-1',
 stageName:'Aarav Vocal',
 songTitle:'Himalayan Echo',
 applicationId:'app-101',
 applicationStatus:'submitted',
 linkedToApplication:true,
 playableUrl:'/api/e2e/stream-playback-test?application=app-101&position=1',
 canSync:true,
 state:'ready',
 transfer:'received',
 processing:'ready',
 verdict:'valid',
 seconds:72.4,
 reason:'qualified'
};

const deletedItem={
 id:'src-del-2',
 memberRef:'acc-101',
 shortRef:'app-101',
 round:'2027-01',
 position:2,
 title:'GHV-TEST-Demo2-src-del-2',
 stageName:'Aarav Vocal',
 songTitle:null,
 applicationId:'app-101',
 applicationStatus:'submitted',
 linkedToApplication:false,
 playableUrl:null,
 canSync:false,
 state:'deleted',
 transfer:'unconfirmed',
 processing:'unknown',
 verdict:'removed',
 seconds:60.1,
 reason:'deleted'
};

async function mountBackoffice(page,role='organizer'){
 await page.addInitScript(()=>{try{localStorage.setItem('ghv_ui_language_v1','zh')}catch{}});
 await page.route('**/api/e2e/**',async route=>{
  const u=new URL(route.request().url());
  const path=u.pathname.split('/').at(-1);
  if(path==='me'){
   await route.fulfill({status:200,json:{ok:true,account:{id:'org-1',role,available_roles:['organizer','reviewer']},session_expires_in_seconds:7200}});
   return;
  }
  if(path==='organizer-queue'){
   await route.fulfill({status:200,json:{ok:true,applications:[sampleApp],overview:overviewOf([sampleApp])}});
   return;
  }
  if(path==='reviewer-queue'){
   await route.fulfill({status:200,json:{ok:true,queue:[]}});
   return;
  }
  if(path==='organizer-paid-services'){
   await route.fulfill({status:200,json:{ok:true,stream:{officialAvailable:true,usedMinutes:10,limitMinutes:1000,percentUsed:1,remainingFiveVideoContestants:132,remainingNinetySecVideos:660,deliveredMinutesThisMonth:20,deliveryLimitMinutes:5000,status:'safe'},resend:{todaySent:2,dailyLimit:100,monthSent:10,monthlyLimit:3000,todayFailed:0,status:'safe'},pulse:{totalApplications:1,todayApplications:0,pendingUploads:0,readyVideos:1}}});
   return;
  }
  if(path==='organizer-stream-diagnostics'){
   const id=u.searchParams.get('id');
   if(id==='src-ready-1'){
    await route.fulfill({status:200,json:{ok:true,item:{...activeItem,seconds:73.0},syncedAt:1797465600}});
    return;
   }
   const scope=u.searchParams.get('scope')||'active';
   const appId=u.searchParams.get('applicationId');
   const items=scope==='all'||appId?[activeItem,deletedItem]:[activeItem];
   await route.fulfill({status:200,json:{ok:true,scope,limit:10,offset:0,counts:{total:2,active:1,ready:1,issues:0,deleted:1},items,hasMore:false}});
   return;
  }
  await route.fulfill({status:200,json:{ok:true,required:false}});
 });
 await page.goto('/backoffice.html');
}

test('official Gmail button targets goldenhimalpalace@gmail.com and video panel stays collapsed below roster with grouped contestant rows',async({page})=>{
 await page.setViewportSize({width:1200,height:900});
 await mountBackoffice(page,'organizer');

 // 1. Official Gmail button points directly to goldenhimalpalace@gmail.com chooser + authuser.
 const gmailLink=page.locator('#organizer-inquiry-reminder a');
 await expect(gmailLink).toHaveAttribute('href',OFFICIAL_GMAIL_URL);

 // 2. Video records panel starts collapsed and sits BELOW #organizer-roster-panel (not between overview and roster).
 const panel=page.locator('#organizer-stream-diagnostics');
 await expect(panel).toBeVisible();
 await expect(panel).not.toHaveAttribute('open','');
 const rosterBox=await page.locator('#organizer-roster-panel').boundingBox();
 const panelBox=await panel.boundingBox();
 expect(panelBox.y).toBeGreaterThanOrEqual(rosterBox.y+rosterBox.height-2);

 // 3. Opening panel auto-loads active records grouped by contestant, hiding deleted drafts by default.
 await panel.locator('> summary').click();
 await expect(panel.locator('#stream-diagnostics-summary')).toContainText('已刪除草稿 1');
 await expect(panel.locator('.stream-diag-group')).toHaveCount(1);
 await expect(panel.locator('.stream-diag-group h4')).toHaveText('Aarav Vocal');
 await expect(panel.locator('.stream-diag-watch')).toHaveAttribute('href','/api/e2e/stream-playback-test?application=app-101&position=1');
 await expect(panel.locator('.stream-diag-row')).toHaveCount(1);

 // 4. Clicking Sync live status updates the row and shows visible sync timestamp feedback.
 await panel.locator('.stream-diag-sync').click();
 await expect(panel.locator('.stream-diag-synced')).toContainText('已同步');
 await expect(panel.locator('.stream-diag-sec')).toContainText('73');

 // 5. Switching to "All" reveals deleted draft WITHOUT any dead Check/Sync button.
 await panel.locator('#stream-diagnostics-scope').selectOption('all');
 await expect(panel.locator('.stream-diag-row')).toHaveCount(2);
 const deletedRow=panel.locator('.stream-diag-row[data-verdict="removed"]');
 await expect(deletedRow).toContainText('檔案已刪除，無法播放');
 await expect(deletedRow.locator('button')).toHaveCount(0);

 // 6. Opening contestant directly from group shortcut reaches Songs & Videos with per-contestant upload records.
 await panel.locator('.stream-diag-open-entry').click();
 await expect(page.locator('#organizer-entry-dialog')).toBeVisible();
 await page.locator('.organizer-record-menu button').first().click();
 const perEntry=page.locator('.stream-entry-uploads');
 await expect(perEntry).toBeVisible();
 await perEntry.locator('> summary').click();
 await expect(perEntry.locator('.stream-diag-row')).toHaveCount(2);
});

test('mobile viewport has zero horizontal overflow and reviewer never sees organizer video records panel',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await mountBackoffice(page,'organizer');
 const panel=page.locator('#organizer-stream-diagnostics');
 await panel.locator('> summary').click();
 await expect(panel.locator('.stream-diag-group')).toHaveCount(1);
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 expect(overflow).toBeLessThanOrEqual(0);

 await mountBackoffice(page,'reviewer');
 await expect(page.locator('#organizer-stream-diagnostics')).toBeHidden();
});

test('105 contestants stay paginated at 12 rows, support status+region quick chips, sorting, clear filters, and Prev/Next sequential switcher',async({page})=>{
 const many=Array.from({length:105},(_,i)=>({
  id:`app-${String(i+1).padStart(3,'0')}`,
  account_id:`acc-${i+1}`,
  round_code:'2027-01',
  category:'university',
  competition_region:i<60?'A':'B',
  province:i<60?'bagmati':'gandaki',
  stage_name:`Singer ${String(i+1).padStart(3,'0')}`,
  song_title:`Song ${i+1}`,
  original_artist:'Artist',
  song_language:'Nepali',
  song_key:'C',
  status:'submitted',
  approval_state:i%3===0?'approved':'pending',
  demo_url:'https://example.org/demo'
 }));
 await page.addInitScript(()=>{try{localStorage.setItem('ghv_ui_language_v1','zh')}catch{}});
 await page.route('**/api/e2e/**',async route=>{
  const path=new URL(route.request().url()).pathname.split('/').at(-1);
  if(path==='me')return route.fulfill({json:{ok:true,account:{id:'org-1',role:'organizer',available_roles:['organizer']},session_expires_in_seconds:7200}});
  if(path==='organizer-queue')return route.fulfill({json:{ok:true,applications:many,overview:overviewOf(many)}});
  return route.fulfill({json:{ok:true,required:false}});
 });
 await page.setViewportSize({width:1280,height:900});
 await page.goto('/backoffice.html');

 // Always capped at 12 rows per page even with 105 contestants.
 await expect(page.locator('#admin-apps .organizer-record-row')).toHaveCount(12);
 await expect(page.locator('#organizer-work-progress')).toContainText('已完成 35 / 105 位');

 // Filter by Region B using 1-click quick chip -> 45 contestants.
 await page.locator('[data-roster-region-tab="B"]').click();
 await expect(page.locator('#organizer-count')).toContainText('45 / 105');
 await expect(page.locator('#organizer-clear-filters')).toBeVisible();

 // Combine with Pending quick chip -> 30 contestants (45 * 2/3).
 await page.locator('[data-roster-status-tab="pending"]').click();
 await expect(page.locator('#organizer-count')).toContainText('30 / 105');

 // Open first contestant -> sequential Prev/Next switcher moves cleanly across filtered list.
 await page.locator('#admin-apps .organizer-record-open').first().click();
 await expect(page.locator('#organizer-entry-seq')).toBeVisible();
 await expect(page.locator('#organizer-entry-seq-pos')).toContainText('1 / 30');
 await expect(page.locator('#organizer-entry-prev')).toBeDisabled();
 await page.locator('#organizer-entry-next').click();
 await expect(page.locator('#organizer-entry-seq-pos')).toContainText('2 / 30');
 await page.locator('#organizer-entry-close').click();

 // Clear filters restores full 105 count.
 await page.locator('#organizer-clear-filters').click();
 await expect(page.locator('#organizer-count')).toContainText('105 / 105');
 await expect(page.locator('#organizer-clear-filters')).toBeHidden();
});

test('organizer can browse full personal-data spreadsheet on screen without downloading any file, filter presets/tabs, and wipe DOM on close',async({page})=>{
 let downloadTriggered=false;
 page.on('download',()=>{downloadTriggered=true});
 const previewPayload={
  ok:true,testOnly:true,role:'organizer',exportedAt:'2027-01-05 14:20',total:2,
  sheets:[
   {
    id:'entries',title:'選手名單',
    columns:[
     {key:'id',label:'報名編號',group:'core'},
     {key:'stage_name',label:'演出名稱',group:'core'},
     {key:'competition_region',label:'賽區',group:'core'},
     {key:'export_state',label:'狀態',group:'core'},
     {key:'song_1',label:'歌曲 1',group:'songs'},
     {key:'video_1',label:'影片 1',group:'songs'},
     {key:'full_name',label:'真實姓名',group:'personal'},
     {key:'contact_phone',label:'電話',group:'personal'},
     {key:'contact_email',label:'Email',group:'personal'}
    ],
    rows:[
     {id:'app-1',regionKey:'A',statusKey:'Pending review',statusLabel:'待審核',cells:['app-1','Aarav Vocal','A 區','待審核','Himalayan Echo',{label:'觀看影片 1',href:'/api/e2e/stream-playback-test?application=app-1&position=1',kind:'video'},'Aarav Legal','+977-9800000001','aarav@example.invalid']},
     {id:'app-2',regionKey:'B',statusKey:'Approved',statusLabel:'已核准',cells:['app-2','Maya Singer','B 區','已核准','Pokhara Breeze',{label:'觀看影片 1',href:'https://youtu.be/dQw4w9WgXcQ',kind:'video'},'Maya Legal','+977-9800000002','maya@example.invalid']}
    ]
   },
   {
    id:'songs',title:'歌曲明細',
    columns:[
     {key:'id',label:'報名編號',group:'core'},
     {key:'stage_name',label:'演出名稱',group:'core'},
     {key:'song_title',label:'歌曲',group:'songs'},
     {key:'demo_url',label:'影片',group:'songs'}
    ],
    rows:[
     {id:'app-1',regionKey:'A',statusKey:'Pending review',statusLabel:'待審核',cells:['app-1','Aarav Vocal','Himalayan Echo',{label:'觀看影片 1',href:'/api/e2e/stream-playback-test?application=app-1&position=1',kind:'video'}]}
    ]
   }
  ]
 };
 await page.addInitScript(()=>{try{localStorage.setItem('ghv_ui_language_v1','zh')}catch{}});
 await page.route('**/api/e2e/**',async route=>{
  const u=new URL(route.request().url());
  const path=u.pathname.split('/').at(-1);
  if(path==='me')return route.fulfill({json:{ok:true,account:{id:'org-1',role:'organizer',available_roles:['organizer']},session_expires_in_seconds:7200}});
  if(path==='organizer-queue')return route.fulfill({json:{ok:true,applications:[],overview:overviewOf([])}});
  if(path==='organizer-export'&&u.searchParams.get('format')==='json')return route.fulfill({json:previewPayload});
  return route.fulfill({json:{ok:true,required:false}});
 });
 await page.setViewportSize({width:1280,height:900});
 await page.goto('/backoffice.html');

 // Open online spreadsheet without triggering any browser file download.
 await page.locator('#organizer-sheet-preview-open').click();
 const modal=page.locator('#organizer-sheet-modal');
 await expect(modal).toBeVisible();
 await expect(modal).toContainText('Aarav Legal');
 await expect(modal).toContainText('+977-9800000001');
 await expect(modal.locator('.staff-sheet-table tbody tr')).toHaveCount(2);
 await expect(modal.locator('a.staff-sheet-link').first()).toHaveAttribute('href','/api/e2e/stream-playback-test?application=app-1&position=1');
 expect(downloadTriggered).toBe(false);

 // Column view preset "聯絡與個資" hides song columns while keeping personal fields.
 await modal.locator('[data-sheet-preset="personal"]').click();
 await expect(modal.locator('.staff-sheet-table thead')).toContainText('電話');
 await expect(modal.locator('.staff-sheet-table thead')).not.toContainText('歌曲 1');

 // Region filter + search filter narrow rows immediately.
 await modal.locator('#staff-sheet-region').selectOption('B');
 await expect(modal.locator('.staff-sheet-table tbody tr')).toHaveCount(1);
 await expect(modal.locator('.staff-sheet-table tbody')).toContainText('Maya Legal');

 // Switch to Songs tab.
 await modal.locator('#staff-sheet-region').selectOption('');
 await modal.locator('[data-sheet-tab="songs"]').click();
 await expect(modal.locator('.staff-sheet-table tbody tr')).toHaveCount(1);
 await expect(modal.locator('.staff-sheet-table tbody')).toContainText('Himalayan Echo');

 // Mobile viewport fits cleanly with zero page overflow.
 await page.setViewportSize({width:390,height:844});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 expect(overflow).toBeLessThanOrEqual(1);

 // Closing wipes all personal data from DOM immediately.
 await modal.locator('#staff-sheet-close').click();
 await expect(modal).toBeHidden();
 await expect(page.locator('#staff-sheet-body')).toBeEmpty();
 expect(downloadTriggered).toBe(false);
});

test('sheet retries, falls back to authorized roster, recovers on refresh and stops on denial',async({page})=>{
 let calls=0,queues=0;
 await page.route('**/api/e2e/**',route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop();
  if(path==='me')return route.fulfill({json:{ok:true,account:{id:'org-1',role:'organizer',available_roles:['organizer']},session_expires_in_seconds:7200}});
  if(path==='organizer-queue'){
   queues++;
   return route.fulfill({json:{ok:true,registration_management_enabled:true,applications:[{...sampleApp,contact_phone:'NOT_IN_ROSTER'}],overview:overviewOf([sampleApp])}});
  }
  if(path==='organizer-export'){
   calls++;
   if(calls===1)return route.abort();
   if(calls===2)return route.fulfill({status:503,json:{ok:false}});
   if(calls===3)return route.fulfill({json:{ok:true,sheets:[{id:'entries',title:'Entries',columns:[{label:'Name'}],rows:[{cells:['Full sheet restored']}]}]}});
   return route.fulfill({status:403,json:{ok:false}});
  }
  return route.fulfill({json:{ok:true,required:false}});
 });
 await page.goto('/backoffice.html?lang=zh');
 await page.locator('#organizer-sheet-preview-open').click();
 const modal=page.locator('#organizer-sheet-modal');
 await expect(modal).toContainText('HTTP 503');
 await expect(modal).toContainText('Aarav Vocal');
 await expect(modal).not.toContainText('NOT_IN_ROSTER');
 const count=queues;
 await page.locator('#staff-sheet-refresh').click();
 await expect(modal).toContainText('Full sheet restored');
 await page.locator('#staff-sheet-refresh').click();
 await expect(modal).not.toContainText('Full sheet restored');
 await expect(page.locator('#staff-sheet-refresh')).toBeEnabled();
 expect(calls).toBe(4);
 expect(queues).toBe(count);
});
