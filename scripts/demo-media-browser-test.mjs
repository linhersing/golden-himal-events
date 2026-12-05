import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile,access} from 'node:fs/promises';
import {join,resolve,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium,expect} from '@playwright/test';
import {isolatedStaffRuntime,fixtures} from '../tests/fixtures/staff-workerd.mjs';
import {createLocalMediaInspector} from './local-media-inspector.mjs';

const [dependencies,evidence]=process.argv.slice(2),repo=resolve('.');
if(!dependencies||!evidence||!isAbsolute(dependencies)||!isAbsolute(evidence))throw Error('Usage: node scripts/demo-media-browser-test.mjs <absolute runtime dependencies directory> <absolute evidence directory>');
const ffmpegPath=process.env.GHV_FFMPEG,ffprobePath=process.env.GHV_FFPROBE;
if(!ffmpegPath||!ffprobePath)throw Error('Set GHV_FFMPEG and GHV_FFPROBE to local executables.');
const mediaRoot=resolve(repo,'../ghv-media-tools/fixtures');
const mp4Path=process.env.GHV_MEDIA_MP4||join(mediaRoot,'valid-75.mp4');
const movPath=process.env.GHV_MEDIA_MOV||join(mediaRoot,'valid-75.mov');
const inspector=createLocalMediaInspector({ffmpegPath,ffprobePath});
const runtime=await isolatedStaffRuntime(repo,dependencies,join(repo,'dist'),{demoMedia:true,mediaInspector:inspector});
let browser;
const report={result:'RUNNING',environment:'LOCAL disposable workerd / D1 / private R2 with actual FFmpeg decode',outbound:'denied by fixture',checks:[],screenshots:[]};
const sample=fixtures[0],prefix='/api/e2e/demo-media/';
const sha=buffer=>createHash('sha256').update(buffer).digest('hex');
const result=async(role,path,body)=>{const response=await runtime.fetchFor(role,prefix+path,body);assert.equal(response.status,200,JSON.stringify(response.data));return response.data;};
async function capture(page,name){assert((await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=1);const path=join(evidence,name+'.png');await page.screenshot({path,fullPage:true});report.screenshots.push(path);}
async function status(slot){return (await result('organizer','list?application_id='+sample.id)).slots.find(row=>row.position===slot);}
async function checkBytes(slot,path){
 const attachment=await status(slot),original=await readFile(path),response=await runtime.requestFor('organizer',attachment.play_url);
 assert.equal(response.status,200);const actual=Buffer.from(await response.arrayBuffer());assert.equal(sha(actual),sha(original));
 const stored=await runtime.db.prepare('SELECT i.bytes,i.object_key FROM e2e_demo_media_intents i JOIN e2e_demo_media_attachments a ON a.intent_id=i.id WHERE a.application_id=? AND a.slot=?').bind(sample.id,slot).first();
 assert.equal(stored.bytes,original.length);assert.equal((await runtime.mediaBucket.head(stored.object_key)).size,original.length);
 return {slot,bytes:actual.length,sha256:sha(actual),privateReadback:true};
}
try{
 await mkdir(evidence,{recursive:true});
 await runtime.db.prepare('DELETE FROM e2e_test_application_approvals WHERE application_id=?').bind(sample.id).run();
 for(let n=2;n<=5;n++)await runtime.db.prepare('INSERT INTO e2e_demo_2027_videos VALUES(?,?,?,?,?,?,?)').bind(sample.id,n,'TEST Song '+n,'TEST Artist','Nepali','https://youtu.be/0000000TES'+n,Date.now()/1000|0).run();
 const songsBefore=(await runtime.db.prepare('SELECT * FROM e2e_demo_2027_videos WHERE application_id=? ORDER BY position').bind(sample.id).all()).results;
 let channel='chrome';try{await access('C:/Program Files/Google/Chrome/Application/chrome.exe');}catch{channel='msedge';}
 browser=await chromium.launch({channel,headless:true});report.browser=channel;
 const member=await runtime.injectContext(browser,'member',{viewport:{width:1280,height:960},locale:'en-US'});
 await member.addInitScript(()=>localStorage.setItem('ghv_ui_language_v1','en'));
 const page=await member.newPage();
 let dropped=false,held=false,releaseHeld;
 await member.route('**/api/e2e/demo-media/chunk?**',async route=>{
  const index=Number(new URL(route.request().url()).searchParams.get('index'));
  if(index===1&&!dropped){dropped=true;await route.abort('failed');return;}
  if(index===2&&!held){held=true;await new Promise(resolve=>{releaseHeld=resolve;});await route.abort('aborted').catch(()=>{});return;}
  await route.continue();
 });
 await page.goto(runtime.origin+'/member.html#login');
 const panel=page.locator('.demo-media'),slot1=panel.locator('[data-song-position="1"]');
 await expect(panel.locator('.demo-media-slot')).toHaveCount(5);
 await slot1.locator('input[type=file]').setInputFiles(mp4Path);await slot1.locator('.demo-media-start').click();
 await expect.poll(()=>held,{timeout:30000}).toBe(true);await expect(slot1.locator('progress')).toHaveJSProperty('value',2097152);
 await slot1.locator('.demo-media-pause').click();await expect(slot1.locator('.demo-media-status')).toContainText('Paused');
 await capture(page,'member-paused-desktop');
 const receipt=await page.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.startsWith('ghv_demo_media_')));
 assert.equal(receipt.length,1);assert.deepEqual(Object.keys(JSON.parse(receipt[0][1])).sort(),['fingerprint','id']);
 const intentId=JSON.parse(receipt[0][1]).id;
 const partial=await result('member','status?id='+intentId);assert.deepEqual(partial.received,[0,1]);
 releaseHeld();await page.reload();
 await expect(slot1.locator('.demo-media-status')).toContainText('reselect');
 await slot1.locator('input[type=file]').setInputFiles(mp4Path);await slot1.locator('.demo-media-start').click();
 await expect(slot1.locator('.demo-media-status')).toContainText('validated',{timeout:60000});
 assert.equal((await status(1)).intent_id,intentId);
 report.checks.push({name:'MP4 browser upload / one network failure / bounded automatic retry / pause / reload / exact-file reselect / server-receipt resume',...(await checkBytes(1,mp4Path))});
 const slot2=panel.locator('[data-song-position="2"]');
 await slot2.locator('input[type=file]').setInputFiles(movPath);await slot2.locator('.demo-media-start').click();
 await expect(slot2.locator('.demo-media-status')).toContainText('validated',{timeout:60000});
 report.checks.push({name:'MOV browser upload and actual independent validation',...(await checkBytes(2,movPath))});
 assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('ghv_demo_media_')).length),0);
 await capture(page,'member-completed-desktop');await page.setViewportSize({width:390,height:844});await capture(page,'member-completed-mobile');
 assert.deepEqual((await runtime.db.prepare('SELECT * FROM e2e_demo_2027_videos WHERE application_id=? ORDER BY position').bind(sample.id).all()).results,songsBefore);
 await member.close();
 for(const [device,width] of [['desktop',1280],['mobile',390]]){
  const staff=await runtime.injectContext(browser,'organizer',{viewport:{width,height:960},locale:'en-US'});
  await staff.addInitScript(()=>localStorage.setItem('ghv_ui_language_v1','en'));
  const work=await staff.newPage(),ranges=[];
  work.on('response',response=>{if(response.url().includes(prefix+'play?'))ranges.push(response.status());});
  await work.goto(runtime.origin+'/backoffice.html');
  // Wait for real data and navigation handlers, rather than clicking a visible
  // but not-yet-wired overview button during initial authenticated rendering.
  await expect(work.locator('#organizer-count')).toHaveText(/\d/);
  if(!await work.locator('#organizer-search').isVisible())await work.locator('#organizer-roster-open').click();
  await expect(work.locator('#organizer-search')).toBeVisible();await work.locator('#organizer-search').fill(sample.id);
  await expect(work.locator('#admin-apps .organizer-record-row')).toHaveCount(1);assert.equal(await work.locator('video').count(),0);
  await work.locator('#admin-apps [data-application-id="'+sample.id+'"]').click();
  const detail=work.locator('#organizer-entry-dialog');
  await detail.locator('.organizer-step-button').first().click();await expect(detail.locator('[data-song-position]')).toHaveCount(5);
  await detail.locator('[data-song-position="1"]').click();
  const video=detail.locator('.demo-media video');await expect(video).toHaveCount(1);await expect(video).toHaveAttribute('preload','none');
  await expect(detail.locator('a.organizer-record-watch')).toHaveAttribute('href',songsBefore[0].demo_url);
  await video.evaluate(async element=>{element.muted=true;await element.play();});
  await expect.poll(()=>video.evaluate(element=>element.currentTime),{timeout:15000}).toBeGreaterThan(.2);
  await video.evaluate(element=>element.pause());await capture(work,'organizer-private-playback-'+device);
  report.checks.push({name:'Organizer selected-song playback '+device,players:await work.locator('video').count(),actualPlaybackSeconds:await video.evaluate(element=>element.currentTime),rangeResponses:ranges,legacyLinkPreserved:true});
  await staff.close();
 }
 const forbidden=await runtime.fetchFor('reviewer',prefix+'list?application_id='+sample.id);assert.equal(forbidden.status,404);
 const anonymous=await runtime.requestFor('guest',(await status(1)).play_url);assert.equal(anonymous.status,401);
 report.checks.push({name:'final_only reviewer and anonymous private playback denied',reviewerStatus:forbidden.status,anonymousStatus:anonymous.status});
 report.result='PASS';
 console.log(JSON.stringify(report,null,2));
}catch(error){report.result='FAIL';report.error=error.message;throw error;}
finally{await writeFile(join(evidence,'demo-media-browser-report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await runtime.close();}
