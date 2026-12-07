import { driveUploadStep, startDriveUpload } from './drive-resumable-TEST.mjs';
import { openPrivateDriveMedia, readPrivateDriveMetadata } from './drive-private-playback-TEST.mjs';

const DRIVE = 'https://www.googleapis.com/drive/v3/';
const MIN_REMAINING_BYTES = 3_000_000_000;
const validId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,200}$/.test(value);

export function testDriveEnabled(env) {
 return Boolean(env.DEMO_TEST_DRIVE_API && env.DEMO_TEST_DRIVE_TOKEN
  && env.DEMO_TEST_DRIVE_ACCOUNT && validId(env.DEMO_TEST_DRIVE_FOLDER));
}

function drive(env) {
 if (!testDriveEnabled(env)) throw Error('drive_unavailable');
 return {
  accessToken: env.DEMO_TEST_DRIVE_TOKEN,
  // Workers supports manual redirects. The Drive helpers validate each response status.
  fetcher: (url, init) => env.DEMO_TEST_DRIVE_API.fetch(url, {...init,redirect:'manual'})
 };
}

function asset(env, intent) {
 return {
  ...drive(env), fileId:intent.drive_file_id, folderId:intent.drive_folder_id, intentId:intent.id,
  expectedBytes:intent.bytes, expectedMime:intent.content_type
 };
}

function call({ fetcher, accessToken }, path, method = 'GET') {
 return fetcher(DRIVE + path, { method, redirect:'error', headers:{ Authorization:'Bearer '+accessToken } });
}

async function responseJson(response) {
 if (!response.ok) throw Error('drive_request_failed');
 return response.json();
}

async function allocate(env, intent, lease) {
 const api = drive(env);
 const folderId = intent.drive_folder_id || env.DEMO_TEST_DRIVE_FOLDER;
 const [about,folder] = await Promise.all([
  call(api,'about?fields=user(emailAddress),storageQuota(limit,usage)').then(responseJson),
  call(api,'files/'+encodeURIComponent(folderId)+'?fields=id,mimeType,trashed,shared').then(responseJson)
 ]);
 const limit=Number(about.storageQuota?.limit),used=Number(about.storageQuota?.usage);
 if (about.user?.emailAddress?.toLowerCase() !== env.DEMO_TEST_DRIVE_ACCOUNT.toLowerCase()
  || !Number.isSafeInteger(limit) || !Number.isSafeInteger(used) || used<0
  || limit-used-intent.bytes<MIN_REMAINING_BYTES) throw Error('drive_quota_or_account');
 if (folder.id!==folderId || folder.mimeType!=='application/vnd.google-apps.folder' || folder.trashed!==false || folder.shared!==false)
  throw Error('drive_folder_mismatch');
 if (intent.drive_file_id) return intent;
 const generated=await call(api,'files/generateIds?count=1&space=drive&type=files').then(responseJson);
 const fileId=generated.ids?.[0];
 if (!validId(fileId)) throw Error('drive_id_unavailable');
 const changed=await env.DB.prepare(`UPDATE e2e_demo_media_intents SET drive_file_id=?,drive_folder_id=?
  WHERE id=? AND status='checking' AND lease_token=? AND drive_file_id IS NULL
  AND EXISTS(SELECT 1 FROM e2e_accounts WHERE id=e2e_demo_media_intents.account_id AND verified_at IS NOT NULL)`).bind(fileId,folderId,intent.id,lease).run();
 if (changed.meta.changes!==1) throw Error('drive_lease_lost');
 return {...intent,drive_file_id:fileId,drive_folder_id:folderId};
}

async function verifyBytes(stream, chunks) {
 const reader=stream.getReader();
 const buffer=new Uint8Array(1048576);
 let index=0, size=0;
 try {
  for (;;) {
   const {done,value}=await reader.read();
   if (done) break;
   for (let offset=0;offset<value.length;) {
    const chunk=chunks[index];
    if (!chunk) throw Error('drive_unexpected_bytes');
    const count=Math.min(value.length-offset,chunk.bytes-size);
    buffer.set(value.subarray(offset,offset+count),size);
    offset+=count;size+=count;
    if (size!==chunk.bytes) continue;
    const digest=await crypto.subtle.digest('SHA-256',buffer.subarray(0,size));
    const hash=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
    if (hash!==chunk.digest) throw Error('drive_checksum_mismatch');
    index++;size=0;
   }
  }
  if (index!==chunks.length||size!==0) throw Error('drive_incomplete_bytes');
 } finally { await reader.cancel().catch(()=>{});reader.releaseLock(); }
}

export async function archiveTestDriveMedia(env, intent, chunks, lease, chunkSize, deadline) {
 const allocated=await allocate(env,intent,lease);
 const target=asset(env,allocated);
 // A reserved ID lets retries verify the already-stored file after an ambiguous completion.
 if (intent.drive_file_id) {
  try {
   await verifyBytes((await openPrivateDriveMedia(target)).body,chunks);
   return;
  } catch (error) { if (error.message!=='drive_file_not_found') throw error; }
 }
 const input={...target,bytes:intent.bytes,mime:intent.content_type};
 if(Date.now()>=deadline)throw Error('drive_lease_lost');
 const session=await startDriveUpload(input);
 let offset=0,probe=false,failures=0;
 for (let attempt=0;attempt<chunks.length*4+8;attempt++) {
  let chunk;
  if (!probe) {
   const part=chunks[Math.floor(offset/chunkSize)];
   const object=await env.DEMO_MEDIA.get(part.object_key);
   if (!object||object.size!==part.bytes) throw Error('drive_source_missing');
   chunk=new Uint8Array(await new Response(object.body).arrayBuffer()).subarray(offset%chunkSize);
  }
  if(Date.now()>=deadline)throw Error('drive_lease_lost');
  const result=await driveUploadStep({...input,session,offset,chunk});
  if (result.status==='stored_unverified') {
   if (result.fileId!==target.fileId) throw Error('drive_id_mismatch');
   await verifyBytes((await openPrivateDriveMedia(target)).body,chunks);
   return;
  }
  if (result.status==='expired') throw Error('drive_session_expired');
  if (result.status==='probe_required') {
   if (++failures>3) throw Error('drive_upload_unavailable');
   probe=true;
  } else {
   if (result.offset<offset) throw Error('drive_offset_regressed');
   if (result.offset>offset) failures=0;
   offset=result.offset;
   probe=false;
  }
 }
 throw Error('drive_upload_incomplete');
}

export function verifyTestDriveAsset(env,intent) {
 return readPrivateDriveMetadata(asset(env,intent));
}

export function readTestDriveAsset(env,intent,rangeHeader) {
 return openPrivateDriveMedia({...asset(env,intent),rangeHeader});
}

export async function discardTestDriveAsset(env,intent) {
 if(await env.DB.prepare('SELECT 1 FROM e2e_demo_media_drive_recycle WHERE intent_id=?').bind(intent.id).first())return false;
 try { await verifyTestDriveAsset(env,intent); }
 catch (error) { if (error.message==='drive_file_not_found') return true; throw error; }
 const removed=await call(drive(env),'files/'+encodeURIComponent(intent.drive_file_id),'DELETE');
 if (removed.status!==204 && removed.status!==404) throw Error('drive_cleanup_failed');
 return true;
}

async function recycleTestDriveAsset(env,intent) {
 const api=drive(env);
 const file='files/'+encodeURIComponent(intent.drive_file_id);
 const response=await call(api,file+'?fields=id,size,mimeType,parents,trashed,shared,appProperties');
 if(response.status===404)return;
 const meta=await responseJson(response);
 if(meta.id!==intent.drive_file_id || meta.shared!==false || String(meta.size)!==String(intent.bytes) ||
  meta.mimeType!==intent.content_type || meta.parents?.length!==1 || meta.parents[0]!==intent.drive_folder_id ||
  meta.appProperties?.ghvIntentId!==intent.intent_id) throw Error('drive_binding_mismatch');
 if(meta.trashed===true)return;
 if(meta.trashed!==false)throw Error('drive_binding_mismatch');
 const trashed=await api.fetcher(DRIVE+file+'?fields=id,trashed',{
  method:'PATCH',redirect:'manual',headers:{Authorization:'Bearer '+api.accessToken,'Content-Type':'application/json'},
  body:JSON.stringify({trashed:true})
 }).then(responseJson);
 if(trashed.id!==intent.drive_file_id||trashed.trashed!==true)throw Error('drive_recycle_not_confirmed');
}

export async function drainTestDriveRecycle(env,{application=null,account=null}={}) {
 if(!env.DB||!testDriveEnabled(env))return;
 const db=env.DB,now=Date.now();
 const rows=(await db.prepare(`SELECT * FROM e2e_demo_media_drive_recycle WHERE completed_at IS NULL AND next_attempt_at<=?
  AND (? IS NULL OR application_id=?) AND (? IS NULL OR account_id=?) ORDER BY next_attempt_at LIMIT 5`)
  .bind(now,application,application,account,account).all()).results||[];
 if(!rows.length)return;
 const about=await call(drive(env),'about?fields=user(emailAddress)').then(responseJson);
 if(about.user?.emailAddress?.toLowerCase()!==env.DEMO_TEST_DRIVE_ACCOUNT.toLowerCase())throw Error('drive_account_mismatch');
 await Promise.all(rows.map(async intent=>{
  const lease=await db.prepare(`UPDATE e2e_demo_media_drive_recycle SET next_attempt_at=?
   WHERE intent_id=? AND completed_at IS NULL AND next_attempt_at<=?`).bind(now+60_000,intent.intent_id,now).run();
  if(lease.meta.changes!==1)return;
  try{
   await recycleTestDriveAsset(env,intent);
   await db.batch([
    db.prepare('UPDATE e2e_demo_media_drive_recycle SET completed_at=? WHERE intent_id=?').bind(Date.now(),intent.intent_id),
    db.prepare('UPDATE e2e_demo_media_intents SET storage_cleared=1 WHERE id=?').bind(intent.intent_id)
   ]);
  }catch{/* Leave the task for the next scheduled retry. Never hide a mismatched Drive file. */}
 }));
}
