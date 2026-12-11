import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium,expect} from '@playwright/test';
import {isolatedStaffRuntime} from '../tests/fixtures/staff-workerd.mjs';
const deps=resolve(process.argv[2]),evidence=resolve(process.argv[3]);
const r=await isolatedStaffRuntime(process.cwd(),deps,undefined,{publicMemberCount:2,age:true});
const api=(role,path,body)=>r.fetchFor(role,'/api/e2e/'+path,body);
const links=['https://youtu.be/TEST_LINK01','https://drive.google.com/file/d/TEST_FILE_ID/view','https://www.tiktok.com/@fictional/video/123456789','https://www.facebook.com/reel/123456789','https://vimeo.com/123456789'];
const demos=links.map((demo_url,i)=>({song_title:'TEST Platform Song '+(i+1),original_artist:'TEST Artist',song_language:'Nepali',demo_url}));
const payload={round_code:'2027-01',competition_region:'A',birth_date:'2000-01-01',province:'bagmati',location_detail:'TEST Municipality',location_basis:'work',
 stage_name:'TEST Platform Singer',song_key:'Unknown',...demos[0],demo_entries:demos,no_exclusive_contract:true,video_confirmed:true,nonreligious_song_ack:true,
 full_name:'TEST Legal Name',contact_phone:'+977 9800000000',contact_email:'platform-test@example.invalid',contact_handle:'TEST Messenger',city:'TEST City',street_address:'TEST Tol',educational_background:'TEST Education',short_description:'TEST Description',musical_training:'TEST Training'};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
let browser;
try{
 await mkdir(evidence,{recursive:true});
 const baseline=(await r.db.prepare('SELECT * FROM e2e_demo_2027_videos ORDER BY application_id,position').all()).results;
 for(const demo_url of ['javascript:alert(1)','http://youtube.com/123','https://127.0.0.1/a','https://user:pass@youtube.com/a']){
  const invalid=await api('public-member','applications',{...payload,demo_url,demo_entries:[{...demos[0],demo_url}]});assert.equal(invalid.status,422,JSON.stringify(invalid.data));
 }
 const sixth=await api('public-member','applications',{...payload,demo_entries:[...demos,{...demos[0],demo_url:'https://youtu.be/TEST_SIXTH1'}]});assert.equal(sixth.status,422);
 const created=await api('public-member','applications',payload);assert.equal(created.status,201,JSON.stringify(created.data));const id=created.data.application_id;
 assert.equal((await api('public-member','applications',payload)).status,409);
 const snapshot=async()=>(await r.db.prepare('SELECT song_title,original_artist,song_language,demo_url FROM e2e_demo_2027_videos WHERE application_id=? ORDER BY position').bind(id).all()).results;
 const before=await snapshot();assert.deepEqual(before,demos);
 const member=(await api('public-member','applications')).data.applications.find(x=>x.id===id);assert.deepEqual(member.demo_entries.map(x=>x.demo_url),links);
 const organizer=(await api('organizer','organizer-queue')).data.applications.find(x=>x.id===id);assert.deepEqual(organizer.demo_entries.map(x=>x.demo_url),links);
 for(const role of ['member','reviewer'])assert.equal((await api(role,'approve-test-application',{application_id:id})).status,403);
 assert.equal((await api('organizer','approve-test-application',{application_id:id})).status,200);
 assert.deepEqual(await snapshot(),before);
 assert.equal((await api('public-member','applications')).data.applications.find(x=>x.id===id).approval_state,'approved');
 assert.equal(hash((await r.db.prepare('SELECT * FROM e2e_demo_2027_videos WHERE application_id<>? ORDER BY application_id,position').bind(id).all()).results),hash(baseline));
 const report={result:'PASS',environment:'LOCAL workerd/D1 with fictional accounts; outbound requests blocked',links,canonicalRows:before,
  duplicateRejected:409,sixthRejected:422,unsafeRejected:422,approvalUnauthorizedRejected:403,approvalPreservesFive:true,legacySongsPreserved:true,
  externalPlayback:'These are fictional URLs. D1 storage/links were verified, not external playback.',screenshots:[]};
 browser=await chromium.launch({channel:'msedge',headless:true});
 for(const width of [320,1280]){
  const context=await r.injectContext(browser,'public-member-1',{viewport:{width,height:900},locale:'en-US'}),page=await context.newPage();
  await context.route('https://www.tiktok.com/player/**',route=>route.fulfill({contentType:'text/html',body:'<p>Provider fixture</p>'}));
  await context.addInitScript(()=>localStorage.setItem('ghv_ui_language_v1','en'));
  await page.goto(r.origin+'/member.html#register');const form=page.locator('#application-form');
  await expect(form).toBeVisible();await expect(form.locator('.video-platform-picker')).toHaveCount(5);
  await form.locator('[data-entry-go="1"]').click();
  await form.locator('[name=demo_url]').fill(links[1]);await expect(form.locator('.video-platform-open').first()).toHaveAttribute('href',links[1]);
  await expect(form.locator('.video-platform-help').first()).toBeVisible();
  await expect(form.locator('.video-platform-access').first()).toContainText('Anyone with the link');
  await page.locator('#demo-add').click();await form.locator('[name=demo_2_url]').fill(links[2]);
  await expect(form.locator('[data-demo-slot="2"] .video-link-frame')).toHaveAttribute('src','https://www.tiktok.com/player/v1/123456789?autoplay=0');
  for(const [lang,text] of [['zh','開啟影片試播'],['ne','भिडियो खोलेर चलाउनुहोस्'],['en','Open video to test playback']]){
   await page.locator('.ghp-shared-locale [data-lang='+lang+']').click();await expect(form.locator('.video-platform-open').first()).toHaveText(text);
  }
  const geometry=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&e.getBoundingClientRect().width>0).slice(0,35).map(e=>({tag:e.tagName,cls:e.className,name:e.getAttribute('name'),width:e.getBoundingClientRect().width,right:e.getBoundingClientRect().right}))}));
  assert(geometry.overflow<=1,JSON.stringify(geometry));
  await form.locator('.video-platform-picker').first().scrollIntoViewIfNeeded();
  const path=join(evidence,'member-platform-links-'+width+'.png');await page.screenshot({path});report.screenshots.push(path);await context.close();
 }
 const staff=await r.injectContext(browser,'organizer',{viewport:{width:390,height:844},locale:'en-US'}),page=await staff.newPage();
 await page.goto(r.origin+'/backoffice.html');await expect(page.locator('#organizer-count')).toHaveText(/\d/);
 if(!await page.locator('#organizer-search').isVisible())await page.locator('#organizer-roster-open').click();
 await page.locator('#organizer-search').fill(id);await page.locator('#admin-apps [data-application-id="'+id+'"]').click();
 const detail=page.locator('#organizer-entry-dialog');await detail.locator('.organizer-step-button').first().click();await expect(detail.locator('[data-song-position]')).toHaveCount(5);
 for(let position=1;position<=5;position++){
  await detail.locator('[data-song-position="'+position+'"]').click();await expect(detail.locator('a.organizer-record-watch')).toHaveAttribute('href',links[position-1]);
  await expect(detail.locator('a.organizer-record-watch')).toHaveAttribute('rel','noopener noreferrer');
  await page.locator('#organizer-entry-back').click();
 }
 await detail.locator('[data-song-position="2"]').click();
 const staffShot=join(evidence,'organizer-platform-link-mobile.png');await page.screenshot({path:staffShot});report.screenshots.push(staffShot);
 await staff.close();await writeFile(join(evidence,'platform-links-d1-evidence.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser?.close();await r.close()}
