import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {resolve} from 'node:path';
import {chromium,expect} from '@playwright/test';
import {isolatedStaffRuntime} from '../tests/fixtures/staff-workerd.mjs';
import {createLocalMediaInspector} from './local-media-inspector.mjs';
import {authorize} from './drive-oauth-poc-20261205.mjs';

const deps=resolve(process.argv[2]);
const largeSample=process.env.GHV_MEDIA_OVERSIZE;
const focused=process.env.GHV_MEDIA_FOCUSED==='true';
const expectsTrim=process.env.GHV_MEDIA_EXPECT_TRIM==='true';
const evidence=process.env.GHV_MEDIA_EVIDENCE?resolve(process.env.GHV_MEDIA_EVIDENCE):null;
const execute=promisify(execFile);
if(evidence)await mkdir(evidence,{recursive:true});
const probeMedia=process.env.GHV_MEDIA_MP4&&createLocalMediaInspector({ffmpegPath:process.env.GHV_FFMPEG,ffprobePath:process.env.GHV_FFPROBE});
const inspector=focused&&probeMedia ? async request=>{
 const result=await probeMedia(request);
 console.log('TEST media inspection:',result.status,await result.clone().json());
 return result;
} : probeMedia;
const liveDrive=process.env.GHV_ISOLATED_DRIVE_CONFIRM==='SYNTHETIC_BROWSER_ONLY';
let demoDrive;
if(liveDrive){
 const folder=process.env.GHV_ISOLATED_DRIVE_FOLDER;
 assert(/^[A-Za-z0-9_-]{1,200}$/.test(folder??''),'A dedicated private TEST folder is required');
 assert(inspector&&largeSample&&evidence,'Existing fictional media, inspector and evidence paths are required');
 let access_token=process.env.GHV_ISOLATED_DRIVE_RUN_TOKEN;
 delete process.env.GHV_ISOLATED_DRIVE_RUN_TOKEN;
 if(!access_token){
  const client=JSON.parse(await readFile(process.env.GHV_ISOLATED_DRIVE_CLIENT,'utf8')).installed;
  assert(client?.client_id&&client.client_secret,'Existing desktop TEST credentials are required');
  ({access_token}=await authorize(client));
 }
 demoDrive={folder,email:'goldenhimalpalace@gmail.com',accessToken:access_token,trace:true,fetch:async request=>{
  const url=new URL(request.url);
  if(url.origin!=='https://www.googleapis.com'||!/^\/(?:upload\/)?drive\/v3\//.test(url.pathname))return new Response(null,{status:403});
  const headers=new Headers();
  for(const field of ['Authorization','Content-Type','Content-Length','Content-Range','X-Upload-Content-Type','X-Upload-Content-Length','Range']){
   const value=request.headers.get(field);
   if(value)headers.set(field,value);
  }
  headers.set('Accept-Encoding','identity');
  const response=await fetch(url,{method:request.method,headers,redirect:'manual',signal:AbortSignal.timeout(25000),
   ...(request.body?{body:await request.arrayBuffer()}:{})});
  const stage=url.pathname.endsWith('/about')?'account':url.pathname.endsWith('/generateIds')?'reserve':
   url.pathname.startsWith('/upload/')?(request.method==='POST'?'start':'chunk'):
   url.searchParams.get('alt')==='media'?'readback':'metadata';
  if(response.status!==308)console.log('Golden Drive TEST',stage,response.status);
  if(stage==='start'&&response.ok){
   const location=response.headers.get('location');
   try{
    const session=new URL(location);
    console.log('Golden Drive TEST session shape',{
     standardHost:session.origin==='https://www.googleapis.com',standardPath:session.pathname==='/upload/drive/v3/files',
     hasUploadId:session.searchParams.has('upload_id'),hasFields:session.searchParams.has('fields')
    });
   }catch{console.log('Golden Drive TEST session header missing or invalid');}
  }
  return response;
 }};
}
const test=await isolatedStaffRuntime(resolve('.'),deps,undefined,{demoMedia:true,demoCompression:!!largeSample,publicMemberCount:3,age:true,demoDrive,
 mediaInspector:inspector||(()=>new Response(null,{status:503}))});
console.log('Isolated registration URL:',test.origin+'/member.html#register');
const media='/api/e2e/demo-media/',first='public-member',second='public-member-1',third='public-member-2';
const api=(role,route,body)=>test.fetchFor(role,media+route,body);
const submit=(role,body)=>test.fetchFor(role,'/api/e2e/applications',body);
const read=async(result,status)=>{assert.equal(result.status,status,JSON.stringify(result.data));return result.data};
try{
 if(!liveDrive&&!focused){
 const draft=await read(await api(first,'draft',{}),201);
 assert.equal((await api(first,'draft',{})).data.application_id,draft.application_id);
 assert.equal((await api('organizer','list?application_id='+draft.application_id)).status,404);
 assert.equal((await api(second,'list?application_id='+draft.application_id)).status,404);
 assert.equal((await test.db.prepare('SELECT count(*) n FROM e2e_applications WHERE id=?').bind(draft.application_id).first()).n,0);
 if(!inspector)throw Error('Set GHV_MEDIA_MP4 / GHV_FFMPEG / GHV_FFPROBE to verified local fixtures');
 const bytes=await readFile(process.env.GHV_MEDIA_MP4);
 const start=(role,item,slot)=>api(role,'intents',{application_id:item.application_id,slot,expectedVersion:item.version,bytes:bytes.length,contentType:'video/mp4'});
 const chunk=(role,intent,index)=>test.requestFor(role,media+'chunk?id='+intent.id+'&index='+index,bytes.subarray(index*intent.chunkBytes,(index+1)*intent.chunkBytes),'application/octet-stream');
 const song=(n,upload)=>({song_title:'TEST song '+n,original_artist:'TEST artist',song_language:'Nepali',demo_url:upload?'':'https://youtu.be/TEST_LINK0'+n});
 const payload=(draft,rows,intents)=>({draft_id:draft.application_id,demo_media_intents:intents,demo_entries:rows,round_code:'2027-01',
  stage_name:'TEST New Singer',song_key:'Unknown',...rows[0],birth_date:'2000-01-01',competition_region:'A',province:'bagmati',
  location_detail:'TEST Municipality',location_basis:'work',full_name:'TEST New Singer',contact_phone:'+977 9800000000',
  contact_email:'new-singer@example.invalid',contact_handle:'TEST messenger',city:'TEST City',street_address:'TEST Tol',
  educational_background:'TEST education',short_description:'TEST description',musical_training:'TEST experience',
  no_exclusive_contract:true,video_confirmed:true,nonreligious_song_ack:true});
 if(largeSample){
  assert.equal(draft.maxUploadBytes,20_000_000);
  assert.equal((await api(first,'intents',{application_id:draft.application_id,slot:1,expectedVersion:draft.version,bytes:20_000_001,contentType:'video/mp4'})).status,422);
 }
 assert.equal((await start(first,draft,6)).status,409);
 assert.equal((await start(second,draft,1)).status,404);
 const upload=await read(await start(first,draft,1),201);
 const input=payload(draft,[song(1,true)],[upload.id]);
 assert.equal((await submit(first,input)).status,409);
 assert.equal((await submit(second,input)).status,404);
 assert.equal((await api(second,'status?id='+upload.id)).status,404);
 assert.equal((await chunk(first,upload,0)).status,200);
 assert.equal((await chunk(first,upload,0)).status,200);
 assert.deepEqual((await api(first,'status?id='+upload.id)).data.received,[0]);
 assert.equal((await chunk(second,upload,0)).status,404);
 for(let n=1;n<Math.ceil(bytes.length/upload.chunkBytes);n++)assert.equal((await chunk(first,upload,n)).status,200);
 const ready=await read(await api(first,'complete',{id:upload.id}),200);
 assert.equal(ready.status,'ready');assert.equal(ready.play_url,undefined);
 assert.equal((await api('organizer','play?id='+upload.id)).status,404);
 assert.equal((await api(first,'play?id='+upload.id)).status,404);
 const attempts=await Promise.all([submit(first,input),submit(first,input)]);
 assert.deepEqual(attempts.map(r=>r.status).sort(),[200,201]);
 for(const result of attempts)assert.equal(result.data.application_id,draft.application_id);
 const listed=await read(await api('organizer','list?application_id='+draft.application_id),200);
 assert.equal(listed.slots.length,1);assert.equal(listed.slots[0].has_upload,true);
 const range=await test.requestFor('organizer',listed.slots[0].play_url,undefined,undefined,{Range:'bytes=0-127'});
 assert.equal(range.status,206);assert.deepEqual(Buffer.from(await range.arrayBuffer()),bytes.subarray(0,128));
 assert.equal((await test.requestFor('reviewer',listed.slots[0].play_url)).status,404);
 assert.equal((await test.requestFor(second,listed.slots[0].play_url)).status,404);
 assert.equal((await api(first,'draft',{})).status,409);
 const owned=await read(await submit(first),200);
 assert.equal(owned.applications[0].demo_entries[0].demo_url,null);
 assert.equal((await test.fetchFor('organizer','/api/e2e/approve-test-application',{application_id:draft.application_id})).status,200);
 assert.equal((await start(first,{...draft,version:listed.version},1)).status,409);

 const mixed=await read(await api(second,'draft',{}),201);
 const other=await read(await start(second,mixed,2),201);
 for(let n=0;n<Math.ceil(bytes.length/other.chunkBytes);n++)assert.equal((await chunk(second,other,n)).status,200);
 await read(await api(second,'complete',{id:other.id}),200);
 const removed=await read(await start(second,mixed,3),201);
 assert.equal((await api(second,'status?id='+other.id)).data.status,'ready');
 assert.equal((await api(second,'cancel',{id:removed.id})).status,200);
 const rows=Array.from({length:5},(_,i)=>song(i+1,i===1));
 assert.equal((await submit(second,payload(mixed,[...rows,song(6,false)],[null,other.id,null,null,null,null]))).status,422);
 assert.equal((await submit(second,payload(mixed,rows,[null,removed.id,null,null,null]))).status,409);
 await read(await submit(second,payload(mixed,rows,[null,other.id,null,null,null])),201);
 const works=(await read(await submit(second),200)).applications[0].demo_entries;
 assert.deepEqual(works.map(x=>x.demo_url),rows.map(x=>x.demo_url||null));
 assert.equal((await read(await api('organizer','list?application_id='+mixed.application_id),200)).slots[1].has_upload,true);
 const expired=await read(await api(third,'draft',{}),201);
 if(largeSample){
  const reserve=slot=>api(third,'intents',{application_id:expired.application_id,slot,expectedVersion:0,bytes:20_000_000,contentType:'video/mp4'});
  const reservations=await Promise.all([1,2,3,4,5].map(reserve));
  assert(reservations.every(result=>result.status===201),JSON.stringify(reservations));
  assert.equal((await reserve(5)).status,409);
  for(const item of reservations)await read(await api(third,'cancel',{id:item.data.id}),200);
  const released=await read(await reserve(5),201);
  await read(await api(third,'cancel',{id:released.id}),200);
 }
 await test.db.prepare('UPDATE e2e_demo_media_drafts SET expires_at=0 WHERE id=?').bind(expired.application_id).run();
 assert.equal((await start(third,expired,1)).status,404);
 console.log('PASS new-member upload, independent draft, idempotent submit, mixed five demos, ownership, playback, lock and expiry');
 }

 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const member=await test.injectContext(browser,third,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await member.addInitScript(()=>localStorage.setItem('ghv_ui_language_v1','en'));
  const page=await member.newPage();
  await page.goto(test.origin+'/member.html#register');
  const form=page.locator('#application-form'),source=form.locator('.demo-draft-source').first();
  await expect(source).toBeVisible();
  for(const [locale,label] of [['中文','直接上傳影片'],['नेपाली','भिडियो अपलोड गर्नुहोस्'],['EN','Upload a video']]){
   await page.getByRole('button',{name:locale,exact:true}).click();
   await expect(source.getByRole('button',{name:label,exact:true})).toBeVisible();
  }
  await expect(source.getByRole('button',{name:'Use a video link',exact:true})).toHaveAttribute('aria-pressed','true');
  if(evidence){
   await page.getByRole('button',{name:'中文',exact:true}).click();
   await source.screenshot({path:resolve(evidence,'00-mobile-link-first.png')});
   await page.getByRole('button',{name:'EN',exact:true}).click();
  }
  await source.getByRole('button',{name:'Upload a video',exact:true}).click();
  await expect(form.locator('[name=demo_url]')).toBeHidden();
  await expect(form.locator('[name=demo_url]')).toBeDisabled();
  const person={stage_name:'TEST Mobile Direct',full_name:'TEST Mobile Singer',contact_phone:'+977 9800000000',
   contact_email:'public-member-2@example.invalid',contact_handle:'TEST Contact',city:'TEST City',street_address:'TEST Tol',
   educational_background:'TEST education',short_description:'TEST description',musical_training:'TEST experience',
   location_detail:'TEST Municipality',birth_date:'2000-01-01',song_title:'TEST Mobile Song',original_artist:'TEST Artist'};
  for(const [key,value] of Object.entries(person))await form.locator('[name='+key+']').fill(value);
  await form.locator('[name=song_language]').selectOption('Nepali');
  await form.locator('[name=song_key]').selectOption('Unknown');
  for(const key of ['video_confirmed','no_exclusive_contract','nonreligious_song_ack'])await form.locator('[name='+key+']').check();
  const button=form.locator('button[type=submit]');
  await button.click();
  await expect(page.locator('#member-status')).toContainText('Finish uploading');
  const body=page.locator('body');
  assert.equal(await body.evaluate(el=>el.scrollWidth<=innerWidth+1),true);

  let disconnected=false;
  await page.route('**/api/e2e/demo-media/chunk?**',async route=>{
   if(!disconnected){disconnected=true;await route.abort();return}
   await route.continue();
  });
  const picker=source.locator('input[type=file]');
  if(largeSample){
   const sizes=source.locator('.demo-media-sizes'),preview=source.locator('.demo-media-preview video');
   const uploadStatus=source.locator('.demo-media-status');
   if(focused){
    await picker.setInputFiles(process.env.GHV_MEDIA_MP4);
    await expect(sizes).toContainText('Original file kept',{timeout:30000});
    await expect(uploadStatus).toContainText('Video checked',{timeout:60000});
    await expect(preview).toBeHidden();
    if(evidence)await source.screenshot({path:resolve(evidence,'01-auto-upload.png')});
    await source.locator('.demo-media-cancel').click();
    await expect(uploadStatus).toContainText('Cancelled');
   }
   await picker.setInputFiles(largeSample);
   await expect(sizes).toContainText('Compressed',{timeout:180000});
   if(expectsTrim){
    await expect(preview).toBeVisible();
    await expect.poll(()=>preview.evaluate(video=>video.duration),{timeout:15000}).toBeGreaterThan(89);
    assert(await preview.evaluate(video=>video.duration)<=90);
    await expect(uploadStatus).toContainText('first 90 seconds');
    assert.equal((await test.db.prepare("SELECT count(*) n FROM e2e_demo_media_intents WHERE status IN ('pending','checking','ready')").first()).n,0);
    await preview.evaluate(async video=>{video.muted=true;await video.play();});
    await expect.poll(()=>preview.evaluate(video=>video.currentTime),{timeout:10000}).toBeGreaterThan(.2);
    await preview.evaluate(video=>video.pause());
   }else await expect(preview).toBeHidden();
   if(evidence){
    await page.getByRole('button',{name:'中文',exact:true}).click();
    await expect(sizes).toContainText('壓縮後');
    await source.screenshot({path:resolve(evidence,'01-mobile-compression.png')});
    await page.getByRole('button',{name:'EN',exact:true}).click();
   }
   if(expectsTrim){
    const validation=page.waitForResponse(response=>response.url().endsWith('/api/e2e/demo-media/complete'));
    await source.getByRole('button',{name:'Upload this clip',exact:true}).click();
    const result=await validation;
    assert.equal(result.status(),200,await result.text());
   }
  }else{
   await picker.setInputFiles(process.env.GHV_MEDIA_MOV||process.env.GHV_MEDIA_MP4);
   await source.locator('.demo-media-start').click();
  }
  await expect(source.locator('.demo-media-status')).toContainText('Video checked',{timeout:liveDrive?120000:60000});
  assert(disconnected);
  const before=await read(await submit(third),200);assert.equal(before.applications.length,0);

  let savedPost=false,blockedReadback=false;
  const appPattern='**/api/e2e/applications';
  const interruptReadback=async route=>{
   if(route.request().method()==='POST'){savedPost=true;await route.continue();return}
   if(savedPost&&!blockedReadback){blockedReadback=true;await route.abort();return}
   await route.continue();
  };
  await page.route(appPattern,interruptReadback);
  const post=()=>page.waitForResponse(r=>r.url().endsWith('/api/e2e/applications')&&r.request().method()==='POST');
  let response=post();await button.click();
  const initial=await response;
  assert.equal(initial.status(),201,await initial.text());
  const application=(await initial.json()).application_id;
  await expect(page.locator('#member-status')).toHaveClass(/error/);
  await expect(form.locator('[name=stage_name]')).toHaveValue(person.stage_name);
  assert(blockedReadback);
  await page.unroute(appPattern,interruptReadback);
  response=post();await button.click();assert.equal((await response).status(),200);
  await expect(page.locator('#member-status')).toContainText(application);
  await expect(page.locator('#entries')).toContainText(person.stage_name);
  assert.equal((await read(await submit(third),200)).applications.length,1);
  if(evidence){
   await page.getByRole('button',{name:'中文',exact:true}).click();
   await expect(page.locator('#entries')).toContainText(person.stage_name);
   await page.locator('#entries').screenshot({path:resolve(evidence,'02-registration-confirmed.png')});
  }
  const staff= await test.injectContext(browser,'organizer',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await staff.addInitScript(()=>localStorage.setItem('ghv_ui_language_v1','zh'));
  const work=await staff.newPage();
  await work.goto(test.origin+'/backoffice.html');
  await expect(work.locator('#organizer-count')).toHaveText(/\d/);
  if(!await work.locator('#organizer-search').isVisible())await work.locator('#organizer-roster-open').click();
  await work.locator('#organizer-search').fill(application);
  await work.locator('#admin-apps [data-application-id="'+application+'"]').click();
  const detail=work.locator('#organizer-entry-dialog');
  await detail.locator('.organizer-step-button').first().click();
  await detail.locator('[data-song-position="1"]').click();
  const video=detail.locator('.demo-media video');
  await expect(video).toHaveCount(1);
  await video.evaluate(async element=>{element.muted=true;await element.play();});
  await expect.poll(()=>video.evaluate(element=>element.currentTime),{timeout:15000}).toBeGreaterThan(.2);
  if(evidence)await detail.screenshot({path:resolve(evidence,'03-organizer-private-playback.png')});
  if(largeSample){
   assert(evidence,'Set GHV_MEDIA_EVIDENCE to an isolated output directory');
   const stored=(await read(await api('organizer','list?application_id='+application),200)).slots[0];
   const download=await test.requestFor('organizer',stored.play_url);
   assert.equal(download.status,200);
   const bytes=Buffer.from(await download.arrayBuffer()),original=await readFile(largeSample);
   assert(bytes.length<original.length&&bytes.length<=20_000_000);
   const output=resolve(evidence,'synthetic-mobile-readback.mp4');
   await writeFile(output,bytes);
   if(expectsTrim){
    // The clip omits AAC preroll packets, so compare payloads in the retained interval.
    const packets=async file=>JSON.parse((await execute(process.env.GHV_FFPROBE,[
     '-v','error','-select_streams','a:0','-read_intervals','%+#128','-show_packets','-show_data_hash','sha256',
     '-show_entries','packet=data_hash','-of','json',file
    ],{windowsHide:true})).stdout).packets.map(packet=>packet.data_hash);
    const [originalPackets,trimmedPackets]=await Promise.all([packets(largeSample),packets(output)]);
    const first=originalPackets.indexOf(trimmedPackets[0]);
    assert(first>=0);
    assert.deepEqual(trimmedPackets.slice(0,64),originalPackets.slice(first,first+64));
   }else{
    const audioChecksum=async file=>(await execute(process.env.GHV_FFMPEG,['-v','error','-i',file,'-map','0:a:0','-c:a','copy',
     '-f','hash','-hash','sha256','-'],{windowsHide:true})).stdout.trim();
    assert.equal(await audioChecksum(output),await audioChecksum(largeSample));
   }
   const probe=async file=>JSON.parse((await execute(process.env.GHV_FFPROBE,['-v','error','-show_entries','format=duration:stream=codec_name,width,height,avg_frame_rate','-of','json',file],{windowsHide:true})).stdout);
   const sourceProbe=await probe(largeSample),resultProbe=await probe(output);
   const duration=Number(resultProbe.format.duration),videoTrack=resultProbe.streams.find(track=>track.codec_name==='h264');
   if(expectsTrim){assert(Number(sourceProbe.format.duration)>90);assert(duration>89&&duration<=90);}
   else assert(Math.abs(duration-Number(sourceProbe.format.duration))<.1);
   assert(Math.max(videoTrack.width,videoTrack.height)<=1280&&Math.min(videoTrack.width,videoTrack.height)<=720);
   const originalTrack=sourceProbe.streams.find(track=>track.codec_name==='h264');
   assert.equal(videoTrack.width>videoTrack.height,originalTrack.width>originalTrack.height);
   console.log(JSON.stringify({originalBytes:original.length,uploadedBytes:bytes.length,duration,width:videoTrack.width,height:videoTrack.height,fps:videoTrack.avg_frame_rate,originalAacPreserved:true,trimmed:expectsTrim}));
  }
  if(liveDrive){
   const storage=await test.db.prepare(`SELECT i.id,i.drive_file_id,i.drive_folder_id,i.bytes FROM e2e_demo_media_intents i
    JOIN e2e_demo_media_attachments a ON a.intent_id=i.id WHERE a.application_id=? AND a.slot=1`).bind(application).first();
   assert(storage?.drive_file_id&&storage.drive_folder_id===demoDrive.folder);
   const clip=media+'play?id='+storage.id;
   assert.equal((await test.requestFor('guest',clip)).status,401);
   assert.equal((await test.requestFor(first,clip)).status,404);
   assert.equal((await test.requestFor('reviewer',clip)).status,404);
   assert.equal((await test.mediaBucket.list()).objects.length,0);
   console.log('PASS real private Drive storage, D1 attachment and role checks',JSON.stringify({registration:application,bytes:storage.bytes,driveFile:storage.drive_file_id}));
   if(process.env.GHV_ISOLATED_DRIVE_RECYCLE==='true'){
    const result=await test.fetchFor(third,'/api/e2e/withdraw-entry',{application_id:application});
    assert.equal(result.status,200,JSON.stringify(result.data));
    assert.equal((await test.requestFor('organizer',clip)).status,404);
    const job=await test.db.prepare('SELECT completed_at FROM e2e_demo_media_drive_recycle WHERE intent_id=?').bind(storage.id).first();
    assert.ok(job?.completed_at,'Recycling must be confirmed before completion');
    const url='https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(storage.drive_file_id)+'?fields=id,trashed';
    const remote=await demoDrive.fetch(new Request(url,{headers:{Authorization:'Bearer '+demoDrive.accessToken}}));
    assert.equal(remote.status,200);
    assert.deepEqual(await remote.json(),{id:storage.drive_file_id,trashed:true});
    console.log('PASS real Golden Drive recycle and withdrawn playback denial');
   }
  }
  console.log('PASS Edge 390px touch viewport: three-language mode, upload retry, lost readback without false success, one registration, organizer playback');
 }finally{await browser.close()}
 if(process.env.GHV_ISOLATED_DRIVE_KEEP_OPEN==='true'){
  const preview=await chromium.launch({channel:'msedge',headless:false});
  try{
   const context=await test.injectContext(preview,first,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   await context.addInitScript(()=>localStorage.setItem('ghv_ui_language_v1','zh'));
   const page=await context.newPage();
   await page.goto(test.origin+'/member.html#register');
   await expect(page.locator('.demo-draft-source').first()).toBeVisible();
   console.log('READY interactive isolated registration:',page.url());
   const keepAlive=setTimeout(()=>void preview.close(),30*60_000);
   await new Promise(resolve=>preview.once('disconnected',resolve));
   clearTimeout(keepAlive);
  }finally{await preview.close();}
 }
}finally{await test.close()}
