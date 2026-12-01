import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,expect} from '@playwright/test';
import {unzipSync,strFromU8} from 'fflate';
import {isolatedStaffRuntime} from '../tests/fixtures/staff-workerd.mjs';
import {maximumBirthDate} from '../backend/frontline-2027.js';

const [dependencies,evidence]=process.argv.slice(2);
if(!dependencies||!evidence)throw Error('Usage: node scripts/staff-review-export-isolated-test.mjs <tools> <evidence directory>');
const f=await isolatedStaffRuntime(process.cwd(),dependencies,undefined,{publicMemberCount:3,age:true,secondOrganizer:true});
let browser;
try{
 await mkdir(evidence,{recursive:true});
 const api=(actor,path,body)=>f.fetchFor(actor,'/api/e2e/'+path,body);
 const before=(await f.db.prepare('SELECT application_id,position,song_title,original_artist,song_language,demo_url FROM e2e_demo_2027_videos ORDER BY application_id,position').all()).results;
 const demos=Array.from({length:5},(_,i)=>({song_title:'TEST QA Song '+(i+1),original_artist:'TEST QA Artist',song_language:'Nepali',demo_url:'https://youtu.be/TEST_QA000'+i}));
 const payload={round_code:'2027-01',competition_region:'A',birth_date:maximumBirthDate(),province:'bagmati',location_detail:'TEST Town',location_basis:'work',
  stage_name:'TEST QA Concurrency Singer',song_key:'Unknown',...demos[0],demo_entries:demos,no_exclusive_contract:true,video_confirmed:true,nonreligious_song_ack:true,
  full_name:'TEST QA Full Name',contact_phone:'+977 9800000000',contact_email:'qa@example.invalid',contact_handle:'TEST QA Contact',city:'TEST QA City',street_address:'TEST QA Street',educational_background:'TEST QA Education',short_description:'TEST QA Biography',musical_training:'TEST QA Music'};
 const created=await api('public-member','applications',payload);
 assert.equal(created.status,201,JSON.stringify(created.data));
 const id=created.data.application_id;
 browser=await chromium.launch({channel:'msedge',headless:true});
 const contexts=await Promise.all(['organizer','organizer-two'].map(actor=>f.injectContext(browser,actor,{viewport:{width:1280,height:850},locale:'en-US'})));
 const pages=await Promise.all(contexts.map(context=>context.newPage()));
 for(const [i,page] of pages.entries()){
  page.setDefaultTimeout(15000);
  await page.goto(f.origin+'/backoffice.html');
  await page.locator('[data-lang=en]').click();
  await expect(page.locator('#staff-current-account')).toContainText(i?'organizer-two@example.invalid':'organizer@example.invalid');
  await page.locator('#organizer-search').fill('TEST QA Concurrency Singer');
  await page.locator('#admin-apps .organizer-record-open').click();
  await page.locator('#organizer-entry-content').getByRole('button',{name:/Review.*correction/i}).click();
  page.on('dialog',dialog=>dialog.accept());
 }
 const responses=pages.map(page=>page.waitForResponse(response=>/approve-test-application|request-video-supplement/.test(response.url())&&response.request().method()==='POST'));
 await Promise.all([
  pages[0].getByRole('button',{name:'Approve test entry',exact:true}).click(),
  pages[1].getByRole('button',{name:'Allow corrections for 48 hours',exact:true}).click()
 ]);
 const outcomes=(await Promise.all(responses)).map(response=>response.status()).sort();
 assert.deepEqual(outcomes,[200,409]);
 for(const page of pages)await expect(page.locator('#back-status')).toContainText(/Test entry approved|Correction window opened|Another staff member updated/);
 const readback=await api('organizer','organizer-queue?view=workbench&id='+id);
 const row=readback.data.applications[0];
 assert.equal(row.demo_entries.length,5);
 assert.equal(row.approval_state==='approved'?row.video_supplement_state==null:row.video_supplement_state==='pending',true);
 assert.deepEqual(row.demo_entries.map(({song_title,original_artist,song_language,demo_url})=>({song_title,original_artist,song_language,demo_url})),demos);
 const notices=(await f.db.prepare("SELECT actor_role,diff FROM e2e_staff_audit WHERE target_id=? AND json_extract(diff,'$.access')='registration_review'").bind(id).all()).results;
 assert.equal(notices.length,1);
 const newIds=[id],editRaces=[];
 for(const [i,decision] of ['approve-test-application','request-video-supplement'].entries()){
  const added=await api('public-member-'+(i+1),'applications',{...payload,stage_name:'TEST edit race '+i});
  assert.equal(added.status,201,JSON.stringify(added.data));const target=added.data.application_id;newIds.push(target);
  const snapshot=(await api('organizer','organizer-queue?view=workbench&id='+target)).data.applications[0];
  const listing=await api('organizer-two','organizer-registrations?q='+target);
  const management=listing.data.registrations.find(row=>row.id===target);
  const results=await Promise.all([
   api('organizer',decision,{application_id:target,expected_review_revision:snapshot.review_revision}),
   api('organizer-two','organizer-registration-action',{id:target,action:'edit',version:management.version,updated_at:management.updated_at,stage_name:'TEST edit winner '+i})
  ]);
  const statuses=results.map(result=>result.status).sort();assert.deepEqual(statuses,[200,409]);editRaces.push({decision,statuses});
  const saved=(await api('organizer','organizer-queue?view=workbench&id='+target)).data.applications[0];
  assert.equal(saved.stage_name,results[1].status===200?'TEST edit winner '+i:payload.stage_name.replace('TEST QA Concurrency Singer','TEST edit race '+i));
  const successful=await f.db.prepare("SELECT COUNT(*) n FROM e2e_staff_audit WHERE target_id=? AND result='success'").bind(target).first();
  assert.equal(successful.n,1);
 }
 const html=await f.requestFor('organizer','/api/e2e/organizer-export?format=html&lang=en',{});
 assert.equal(html.status,200);assert.match(html.headers.get('content-type'),/^text\/html/);
 const report=await html.text();assert.ok(report.includes('TEST QA Full Name')&&report.includes('TEST QA Song 5'));
 const excel=await f.requestFor('organizer','/api/e2e/organizer-export?lang=en',{});
 assert.equal(excel.status,200);assert.match(excel.headers.get('content-type'),/spreadsheetml/);
 const archive=unzipSync(new Uint8Array(await excel.arrayBuffer()));
 assert.ok(strFromU8(archive['xl/worksheets/sheet3.xml']).includes('TEST QA Song 5'));
 assert.equal((await f.requestFor('reviewer','/api/e2e/organizer-export?format=html',{})).status,403);
 const page=pages[0];
 for(const [device,width,height] of [['desktop',1280,850],['mobile',390,844]]){
  await page.setViewportSize({width,height});
  await page.screenshot({path:join(evidence,'review-'+device+'.png'),fullPage:true});
 }
 const after=(await f.db.prepare('SELECT application_id,position,song_title,original_artist,song_language,demo_url FROM e2e_demo_2027_videos WHERE application_id NOT IN (?,?,?) ORDER BY application_id,position').bind(...newIds).all()).results;
 assert.deepEqual(after,before);
 const result={result:'PASS',runtime:'isolated Cloudflare workerd, D1 and Edge',actors:2,concurrentResponses:outcomes,editRaces,canonicalDemoReadback:5,reviewAuditRows:notices.length,xlsx:'PASS',standaloneHtml:'PASS',unauthorizedExport:403,existingDemosPreserved:true,realEmailSent:false};
 await writeFile(join(evidence,'result.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
}finally{await browser?.close();await f.close()}
