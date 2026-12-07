import {test,expect} from '@playwright/test';

const chunkBytes=1048576,bytes=chunkBytes*2+11;
async function selectFile(page,{changed=false}={}){
 await page.locator('.demo-media input[type=file]').first().evaluate((input,{bytes,changed})=>{
  const content=new Uint8Array(bytes);content.fill(changed?9:7);
  const transfer=new DataTransfer();transfer.items.add(new File([content],'demo.mp4',{type:'video/mp4',lastModified:123456}));
  input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
 },{bytes,changed});
}
async function harness(page,{enabled=true,editable=true,staff=false}={}){
 const state={received:[],chunks:[],intents:0,completed:0,cancelled:0,hold:false,release:null,failures:0,locked:false,expires:Date.now()+3600000,completeError:null};
 await page.route('**/demo-media-harness',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="/demo-media.css"></head><body><main id="target"></main><script src="/demo-media.js"></script><script>window.addEventListener('load',()=>window.GHVDemoMedia?.${staff?'mountStaff':'mountMember'}(document.querySelector('main'),'APP-TEST'${staff?',2':''}));</script></body></html>`}));
 await page.route('**/api/e2e/demo-media/**',async route=>{
  const request=route.request(),url=new URL(request.url()),key=url.pathname.split('/').pop();
  let data={ok:true},responseStatus=200;
  const status=()=>({ok:true,id:'opaque-intent',status:'uploading',bytes,chunkBytes,received:[...state.received],expires_at:state.expires});
  if(key==='list')data={ok:true,enabled,editable:editable&&!state.locked,version:7,chunkBytes,maxBytes:100000000,slots:[1,2].map(position=>({position,song_title:'Song '+position,has_upload:staff,play_url:staff?'/api/e2e/demo-media/play?id=private-'+position:null}))};
  if(key==='intents'){state.intents++;state.intentBody=request.postDataJSON();data=status();}
  if(key==='status')data=status();
  if(key==='chunk'){
   const index=Number(url.searchParams.get('index'));state.chunks.push(index);
   if(state.failures>0){state.failures--;await route.abort('failed');return;}
   if(state.hold&&index===1)await new Promise(resolve=>{state.release=resolve;});
   if(!state.received.includes(index))state.received.push(index);
  }
  if(key==='complete'){state.completed++;data={ok:true,play_url:'/api/e2e/demo-media/play?id=private-2'};if(state.completeError){data={ok:false,error:state.completeError.error};responseStatus=state.completeError.status;}}
  if(key==='cancel'){state.cancelled++;}
  await route.fulfill({status:responseStatus,json:data}).catch(()=>{});
 });
 await page.goto('/demo-media-harness');
 return state;
}

test('local-only controls stay absent when the server feature is disabled',async({page})=>{
 await harness(page,{enabled:false});await expect(page.locator('.demo-media')).toHaveCount(0);
 expect(await page.evaluate(()=>typeof window.GHVDemoMedia)).toBe('object');
});

test('only registered song slots appear and locked applications cannot upload',async({page})=>{
 await harness(page,{editable:false});
 await expect(page.locator('.demo-media-slot')).toHaveCount(2);
 await expect(page.locator('.demo-media input[type=file]').first()).toBeDisabled();
 await expect(page.getByText('Locked', {exact:false})).toBeVisible();
});

test('uploads exact chunks and only shows playable completion after validation',async({page})=>{
 const state=await harness(page);await selectFile(page);
 await page.locator('.demo-media-start').first().click();
 await expect(page.locator('.demo-media-status').first()).toContainText('validated');
 expect(state.intentBody).toEqual({application_id:'APP-TEST',slot:1,expectedVersion:7,bytes,contentType:'video/mp4'});
 expect(state.chunks).toEqual([0,1,2]);expect(state.completed).toBe(1);
 await expect(page.locator('.demo-media video')).toHaveCount(1);
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('ghv_demo_media_')))).toEqual([]);
});

test('pause aborts the active upload and reselected file resumes missing server chunks after reload',async({page})=>{
 const state=await harness(page);state.hold=true;await selectFile(page);
 await page.locator('.demo-media-start').first().click();
 await expect.poll(()=>state.chunks.length).toBe(2);
 await expect(page.locator('.demo-media-progress').first()).toHaveAttribute('value',/^[1-9]/);
 await page.locator('.demo-media-pause').first().click();
 await expect(page.locator('.demo-media-status').first()).toContainText('Paused');
 const receipts=await page.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.startsWith('ghv_demo_media_')));
 expect(receipts).toHaveLength(1);expect(Object.keys(JSON.parse(receipts[0][1])).sort()).toEqual(['fingerprint','id']);
 state.hold=false;state.release();await page.reload();
 await expect(page.locator('.demo-media-status').first()).toContainText('reselect');
 await selectFile(page,{changed:true});await page.locator('.demo-media-start').first().click();
 await expect(page.locator('.demo-media-status').first()).toContainText('same file');expect(state.intents).toBe(1);
 await selectFile(page);await page.locator('.demo-media-start').first().click();
 await expect(page.locator('.demo-media-status').first()).toContainText('validated');
 expect(state.chunks).toEqual([0,1,2]);expect(state.intents).toBe(1);
});

test('explicit cancel cleans the server intent and local resume receipt',async({page})=>{
 const state=await harness(page);state.hold=true;await selectFile(page);await page.locator('.demo-media-start').first().click();
 await expect.poll(()=>state.chunks.length).toBe(2);await page.locator('.demo-media-cancel').first().click();
 await expect(page.locator('.demo-media-status').first()).toContainText('Cancelled');
 expect(state.cancelled).toBe(1);state.release();
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('ghv_demo_media_')))).toEqual([]);
});

test('staff loads just the selected song private player and mobile stays within viewport',async({page})=>{
 await page.setViewportSize({width:390,height:844});await harness(page,{staff:true});
 await expect(page.locator('.demo-media video')).toHaveCount(1);
 await expect(page.locator('video')).toHaveAttribute('src','/api/e2e/demo-media/play?id=private-2');
 await expect(page.locator('video')).toHaveAttribute('preload','none');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('public domains never request the local media API',async({page})=>{
 let calls=0;await page.route('https://public.example/**',async route=>{
  if(new URL(route.request().url()).pathname==='/demo-media.js')return route.fulfill({path:'public/demo-media.js',contentType:'text/javascript'});
  calls++;return route.fulfill({body:'<!doctype html><main></main><script src="/demo-media.js"></script><script>window.addEventListener("load",()=>window.GHVDemoMedia?.mountMember(document.querySelector("main"),"APP"));</script>',contentType:'text/html'});
 });
 await page.goto('https://public.example/');expect(calls).toBe(1);await expect(page.locator('.demo-media')).toHaveCount(0);
});

test('a late song response cannot place a player into a different staff view',async({page})=>{
 await harness(page,{staff:true});await expect(page.locator('video')).toHaveCount(1);
 let release;await page.route('**/api/e2e/demo-media/list?**',async route=>{
  await new Promise(resolve=>{release=resolve;});await route.fulfill({json:{ok:true,enabled:true,slots:[{position:1,has_upload:true,play_url:'/api/e2e/demo-media/play?id=old-song'}]}});
 });
 await page.evaluate(()=>{const target=document.querySelector('main');window.GHVDemoMedia.mountStaff(target,'OLD-APP',1);target.replaceChildren(document.createTextNode('Different view'));});
 await expect.poll(()=>typeof release).toBe('function');release();
 await page.waitForTimeout(100);await expect(page.locator('video')).toHaveCount(0);
});

test('an immediate pause and resume cannot leave an older transfer retrying in the background',async({page})=>{
 const state=await harness(page);state.hold=true;await selectFile(page);await page.locator('.demo-media-start').first().click();
 await expect.poll(()=>state.chunks.length).toBe(2);state.hold=false;state.release();
 await page.evaluate(()=>{document.querySelector('.demo-media-pause').click();document.querySelector('.demo-media-start').click();});
 await expect(page.locator('.demo-media-status').first()).toContainText('validated');
 await page.waitForTimeout(1800);expect(state.completed).toBe(1);expect(state.chunks.filter(index=>index===2)).toHaveLength(1);
 await expect(page.locator('.demo-media-status').first()).toContainText('validated');
});

test('a newly locked application disables upload controls before creating any intent',async({page})=>{
 const state=await harness(page);await selectFile(page);state.locked=true;await page.locator('.demo-media-start').first().click();
 await expect(page.locator('.demo-media-status').first()).toContainText('locked');
 await expect(page.locator('.demo-media input[type=file]').first()).toBeDisabled();expect(state.intents).toBe(0);
});

test('network failures stop after bounded retries and a later resume reuses the saved intent',async({page})=>{
 const state=await harness(page);state.failures=3;await selectFile(page);await page.locator('.demo-media-start').first().click();
 await expect(page.locator('.demo-media-status').first()).toContainText('could not continue');expect(state.chunks).toEqual([0,0,0]);
 await page.locator('.demo-media-start').first().click();await expect(page.locator('.demo-media-status').first()).toContainText('validated');expect(state.intents).toBe(1);
});

test('numeric epoch expiry stops an expired intent before any chunk is sent',async({page})=>{
 const state=await harness(page);state.expires=Date.now()-1000;await selectFile(page);await page.locator('.demo-media-start').first().click();
 await expect(page.locator('.demo-media-status').first()).toContainText('expired');expect(state.chunks).toEqual([]);
});

test('XHR upload progress includes only current bytes and pause returns to server acknowledged bytes',async({page})=>{
 await page.addInitScript(()=>{
  const Original=window.XMLHttpRequest;window.testUploads=[];
  window.XMLHttpRequest=function(...args){const request=new Original(...args);window.testUploads.push(request);return request;};
 });
 const state=await harness(page);state.hold=true;await selectFile(page);await page.locator('.demo-media-start').first().click();
 await expect.poll(()=>state.chunks.length).toBe(2);
 // Playwright's intercepted request is held before a native send; deliver its upload event explicitly.
 await page.evaluate(()=>window.testUploads.at(-1).upload.dispatchEvent(new ProgressEvent('progress',{loaded:12345,total:1048576,lengthComputable:true})));
 await expect(page.locator('.demo-media-progress').first()).toHaveJSProperty('value',1048576+12345);
 await page.locator('.demo-media-pause').first().click();
 await expect(page.locator('.demo-media-progress').first()).toHaveJSProperty('value',1048576);state.release();
});

test('media validation rejection asks the member to cancel and choose another file',async({page})=>{
 const state=await harness(page);state.completeError={status:422,error:'media_not_verified'};await selectFile(page);await page.locator('.demo-media-start').first().click();
 await expect(page.locator('.demo-media-status').first()).toContainText('validation failed');await expect(page.locator('.demo-media-cancel').first()).toBeEnabled();
});

test('inspection in progress preserves retry controls and reuses the same intent',async({page})=>{
 const state=await harness(page);state.completeError={status:409,error:'inspection_in_progress'};await selectFile(page);await page.locator('.demo-media-start').first().click();
 await expect(page.locator('.demo-media-status').first()).toContainText('still running');await expect(page.locator('.demo-media-start').first()).toBeEnabled();
 state.completeError=null;await page.locator('.demo-media-start').first().click();await expect(page.locator('.demo-media-status').first()).toContainText('validated');expect(state.intents).toBe(1);expect(state.chunks).toEqual([0,1,2]);
});


test('new compressed-video drafts recommend links and retain completed uploads', async ({ page }) => {
 await page.route('**/demo-media-draft-link-first', route => route.fulfill({
  contentType:'text/html; charset=utf-8',
  body:`<!doctype html><html lang="en"><body><form>
   <label>Song 1 link <input name="demo_url" type="url"></label>
   <label>Song 2 link <input name="demo_2_url" type="url"></label>
   </form><script src="/demo-media.js"></script>
   <script>window.GHVDemoMedia.mountDraft(document.querySelector('form'),()=>{});</script></body></html>`
 }));
 await page.route('**/api/e2e/demo-media/draft', route => route.fulfill({json:{
  ok:true,application_id:'APP-LINK-FIRST',editable:true,maxBytes:100_000_000,maxUploadBytes:20_000_000,
  slots:[{position:1},{position:2,ready_id:'completed-upload'}]
 }}));
 await page.goto('/demo-media-draft-link-first');

 const first = page.locator('.demo-draft-source').first();
 const second = page.locator('.demo-draft-source').nth(1);
 await expect(first.getByRole('button').first()).toHaveText('Use a video link');
 await expect(first.getByRole('button',{name:'Use a video link'})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('[name="demo_url"]')).toBeVisible();
 await expect(second.getByRole('button',{name:'Upload a video'})).toHaveAttribute('aria-pressed','true');
 await expect(first.locator('.demo-draft-help')).toContainText('recommend a video link');

 for(const [language,recommendation] of [['zh-Hant','建議優先使用影片連結'],['ne','भिडियोको लिङ्क राख्न सिफारिस गरिन्छ']]){
  await page.evaluate(locale=>{
   document.documentElement.lang=locale;
   window.dispatchEvent(new Event('ghv:languagechange'));
  },language);
  await expect(first.locator('.demo-draft-help')).toContainText(recommendation);
 }

 await first.getByRole('button').nth(1).click();
 await expect(first.locator('input[type="file"]')).toBeVisible();
 await first.getByRole('button').first().click();
 await expect(page.locator('[name="demo_url"]')).toBeVisible();
});



test('draft videos upload automatically within the limit and require confirmation after trimming', async ({page}) => {
 const submitted=[];
 const data={ok:true,enabled:true,application_id:'APP-TRIM',editable:true,version:0,maxBytes:100_000_000,maxUploadBytes:20_000_000,
  slots:[{position:1},{position:2},{position:3}]};
 await page.route('**/demo-media-trim-harness',route=>route.fulfill({contentType:'text/html',body:`
  <!doctype html><html lang="en"><body><form>
  <label>Song 1 <input name="demo_url" type="url"></label>
  <label>Song 2 <input name="demo_2_url" type="url"></label>
  <label>Song 3 <input name="demo_3_url" type="url"></label>
  </form><script src="/demo-media.js"></script>
  <script>window.GHVDemoMedia.mountDraft(document.querySelector('form'),()=>{});</script></body></html>`}));
 await page.route('**/demo-media-compression-worker.js',route=>route.fulfill({contentType:'text/javascript',body:`
  self.onmessage=({data:{file}})=>{
   if(file.name.startsWith('short')){self.postMessage({error:'duration'});return;}
   const trimmed=file.name.startsWith('long');
   self.postMessage({file,trimmed});
  };
 `}));
 await page.route('**/api/e2e/demo-media/**',async route=>{
  const {pathname}=new URL(route.request().url());
  if (pathname.endsWith('/intents')) {
   const intent=route.request().postDataJSON();
   submitted.push(intent.slot);
   return route.fulfill({json:{ok:true,id:'test-'+intent.slot,bytes:intent.bytes,received:[],chunkBytes,expires_at:Date.now()+120000}});
  }
  if (pathname.endsWith('/complete')) return route.fulfill({json:{ok:true,id:route.request().postDataJSON().id,status:'ready'}});
  return route.fulfill({json:data});
 });
 await page.goto('/demo-media-trim-harness');
 const songs=page.locator('.demo-draft-source');
 const select=async(position,name)=>{
  const song=songs.nth(position);
  await song.getByRole('button',{name:'Upload a video',exact:true}).click();
  await song.locator('input[type=file]').setInputFiles({name,mimeType:'video/mp4',buffer:Buffer.from([1,2,3])});
  return song;
 };

 const short=await select(0,'short.mp4');
 await expect(short.getByRole('status').last()).toContainText('at least 60 seconds');
 expect(submitted).toEqual([]);

 const ordinary=await select(1,'ordinary.mp4');
 await expect(ordinary.getByRole('status').last()).toContainText('Video checked');
 await expect(ordinary.locator('.demo-media-preview')).toBeHidden();
 expect(submitted).toEqual([2]);

 const long=await select(2,'long.mp4');
 await expect(long.locator('.demo-media-preview')).toBeVisible();
 await expect(long.getByRole('status').last()).toContainText('first 90 seconds');
 expect(submitted).toEqual([2]);
 await long.getByRole('button',{name:'Upload this clip',exact:true}).click();
 await expect(long.getByRole('status').last()).toContainText('Video checked');
 expect(submitted).toEqual([2,3]);
});
