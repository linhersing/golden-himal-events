import {validPerformanceLink} from '../public/performance-link.js';
const googleId = /^[A-Za-z0-9_-]{1,160}$/;
const codeFormat = /^GHV-[a-f0-9-]{36}$/;
const table = 'e2e_google_form_videos';
const uploadLifetime = 86400;
const fileLimit = 100_000_000;
const roundCodes = ['2027-01', '2027-04'];
const formPath = '/api/e2e/google-form-video';

export function formUploadLink(config, code) {
  if (!codeFormat.test(code) || !/^entry\.\d+$/.test(config.entry)) return null;
  try {
    const url = new URL(config.url);
    if (url.origin !== 'https://docs.google.com' || url.username || url.password ||
      !/^\/forms\/d\/e\/[\w-]+\/viewform$/.test(url.pathname)) return null;
    url.search = '';
    url.hash = '';
    url.searchParams.set('usp', 'pp_url');
    url.searchParams.set(config.entry, code);
    return url.href;
  } catch {
    return null;
  }
}

export function matchingGoogleVideo(responses, config, code, since) {
  const matches = responses.filter(response => {
    const created = Date.parse(response.createTime);
    const answers = response.answers?.[config.codeQuestion]?.textAnswers?.answers;
    return Number.isFinite(created) && created >= since &&
      answers?.length === 1 && answers[0].value === code;
  });
  if (matches.length !== 1) return null;
  const {responseId, answers} = matches[0];
  const files = answers[config.videoQuestion]?.fileUploadAnswers?.answers;
  if (files?.length !== 1 || !googleId.test(responseId || '')) return null;
  const {fileId, mimeType} = files[0];
  return googleId.test(fileId || '') && /^video\/[a-z\d][a-z\d.+-]*$/i.test(mimeType || '')
    ? {responseId, fileId} : null;
}

export function driveVideoDuration(file) {
  const value = file.videoMediaMetadata?.durationMillis;
  if (value == null) return 'processing';
  const duration = Number(value);
  return Number.isSafeInteger(duration) && duration >= 60000 && duration <= 90000 ? 'ready' : 'invalid';
}

export function verifiedVideoMetadata(file, folder, fileId) {
  const size = Number(file.size);
  const mimeType = file.mimeType;
  if (file.id !== fileId || file.trashed !== false || !file.parents?.includes(folder) ||
    !['video/mp4', 'video/quicktime'].includes(mimeType) ||
    !Number.isSafeInteger(size) || size < 1 || size > fileLimit ||
    file.shared!==false || !Array.isArray(file.permissions) || file.permissions.length!==1) return null;
  const [permission]=file.permissions;
  if(permission.type!=='user'||permission.role!=='owner'||
    permission.emailAddress?.toLowerCase()!=='goldenhimalpalace@gmail.com')return null;
  return {mimeType, size};
}

function googleConfig(env) {
  const config = {
    form: env.STAGING_GOOGLE_FORM_ID,
    url: env.STAGING_GOOGLE_FORM_URL,
    entry: env.STAGING_GOOGLE_FORM_CODE_ENTRY,
    codeQuestion: env.STAGING_GOOGLE_FORM_CODE_QUESTION,
    videoQuestion: env.STAGING_GOOGLE_FORM_VIDEO_QUESTION,
    folder: env.STAGING_GOOGLE_FORM_DRIVE_FOLDER,
  };
  if ([config.form, config.codeQuestion, config.videoQuestion, config.folder]
      .some(value => !googleId.test(value || '')) || config.codeQuestion === config.videoQuestion ||
      !formUploadLink(config, 'GHV-00000000-0000-0000-0000-000000000000') ||
      !env.STAGING_FORM_OAUTH_CLIENT_ID || !env.STAGING_FORM_OAUTH_CLIENT_SECRET ||
      !env.STAGING_FORM_OAUTH_REFRESH_TOKEN) return null;
  return config;
}

export async function googleFormVideoReady(env) {
  if (env.STAGING_GOOGLE_FORM_VIDEO_ENABLED !== 'true' || !googleConfig(env)) return false;
  return Boolean(await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").bind(table).first());
}

async function googleAccessToken(env) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    redirect: 'manual',
    body: new URLSearchParams({
      client_id: env.STAGING_FORM_OAUTH_CLIENT_ID,
      client_secret: env.STAGING_FORM_OAUTH_CLIENT_SECRET,
      refresh_token: env.STAGING_FORM_OAUTH_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  if (!response.ok) throw new Error('google_token_unavailable');
  const {access_token: token} = await response.json();
  if (typeof token !== 'string' || !token.length) throw new Error('google_token_unavailable');
  return token;
}

async function googleJSON(url, token) {
  const result = await fetch(url, {headers: {Authorization: 'Bearer ' + token}, redirect: 'manual'});
  if (!result.ok) throw new Error('google_read_unavailable');
  return result.json();
}

async function findSubmission(config, token, request) {
  const url = new URL('https://forms.googleapis.com/v1/forms/' + config.form + '/responses');
  url.searchParams.set('filter', 'timestamp >= ' + new Date(request.created_at * 1000).toISOString());
  url.searchParams.set('pageSize', '250');
  url.searchParams.set('fields', 'responses(responseId,createTime,answers),nextPageToken');
  const responses = [];
  for (let page = 0; page < 4; page++) {
    const data = await googleJSON(url, token);
    responses.push(...(data.responses || []));
    if (!data.nextPageToken) return matchingGoogleVideo(responses, config, request.code, request.created_at * 1000);
    url.searchParams.set('pageToken', data.nextPageToken);
  }
  throw new Error('google_response_limit');
}

function metadataURL(fileId) {
  const url = new URL('https://www.googleapis.com/drive/v3/files/' + fileId);
  url.searchParams.set('fields', 'id,mimeType,size,parents,trashed,shared,permissions(type,role,emailAddress),videoMediaMetadata(durationMillis)');
  return url;
}

export async function handleGoogleFormVideo(request, env, actor, {json, deny, NOW, bodyJSON, allowedPosition}) {
  if (actor.role !== 'member') return deny('member_only', 403);
  if (!await googleFormVideoReady(env)) return deny('form_video_unavailable', 503);
  const body = await bodyJSON(request);
  if (!body || !['start', 'check', 'discard'].includes(body.action) || !roundCodes.includes(body.round_code) ||
    !Number.isInteger(body.position) || body.position < 1 || body.position > 5 ||
    !await allowedPosition(body.round_code, body.position)) return deny('form_video_invalid_request', 422);
  const db = env.DB;
  const config = googleConfig(env);
  const keys = [actor.id, body.round_code, body.position];
  const now = NOW();
  if (body.action === 'discard') {
    await db.prepare(`UPDATE ${table} SET code=?, created_at=?, drive_file_id=NULL,
      form_response_id=NULL, next_check_at=0
      WHERE account_id=? AND round_code=? AND position=? AND application_id IS NULL`)
      .bind('GHV-' + crypto.randomUUID(), now, ...keys).run();
    return json({ok: true});
  }
  if (body.action === 'start') {
    await db.prepare(`INSERT INTO ${table}(account_id, round_code, position, code, created_at)
      VALUES(?,?,?,?,?)
      ON CONFLICT(account_id, round_code, position) DO UPDATE SET
      code=excluded.code, created_at=excluded.created_at, next_check_at=0
      WHERE application_id IS NULL AND drive_file_id IS NULL AND created_at<=?`)
      .bind(...keys, 'GHV-' + crypto.randomUUID(), now, now - uploadLifetime).run();
  }
  const row = await db.prepare(`SELECT code, created_at, drive_file_id, application_id
    FROM ${table} WHERE account_id=? AND round_code=? AND position=?`).bind(...keys).first();
  if (!row || row.application_id) return deny('form_video_start_required', 409);
  if (row.drive_file_id) return json({ok: true, received: true});
  if (row.created_at + uploadLifetime <= now) return deny('form_video_start_required', 409);
  if (body.action === 'start') return json({ok: true, upload_url: formUploadLink(config, row.code)});

  const lease = await db.prepare(`UPDATE ${table} SET next_check_at=? WHERE account_id=?
    AND round_code=? AND position=? AND code=? AND drive_file_id IS NULL AND next_check_at<=?`)
    .bind(now + 7, ...keys, row.code, now).run();
  if (!lease.meta?.changes) return json({ok: true, received: false, checking: true});
  try {
    const token = await googleAccessToken(env);
    const found = await findSubmission(config, token, row);
    if (!found) return json({ok: true, received: false});
    const file = await googleJSON(metadataURL(found.fileId), token);
    if (!verifiedVideoMetadata(file, config.folder, found.fileId)) return deny('form_video_invalid_file', 422);
    const duration = driveVideoDuration(file);
    if (duration === 'processing') return json({ok: true, received: false, checking: true});
    if (duration === 'invalid') return deny('form_video_invalid_duration', 422);
    const saved = await db.prepare(`UPDATE ${table} SET drive_file_id=?, form_response_id=?
      WHERE account_id=? AND round_code=? AND position=? AND code=? AND drive_file_id IS NULL`)
      .bind(found.fileId, found.responseId, ...keys, row.code).run();
    if (!saved.meta?.changes) return deny('form_video_check_again', 409);
    return json({ok: true, received: true});
  } catch {
    return deny('form_video_check_unavailable', 503);
  }
}

// Select each slot independently. A blank URL requests the authenticated
// account's already verified Google Forms receipt for that exact position.
export function planMixedFormSources(body,allowMultiple,isExternal){
 const rows=body?.demo_entries;
 if(rows!==undefined&&(!Array.isArray(rows)||rows.length<1||rows.length>(allowMultiple?5:1)||rows.some(r=>!r||typeof r!=="object"||Array.isArray(r))))return {error:"invalid_demo_count"};
 if(body.demo_url!==undefined&&typeof body.demo_url!=="string")return {error:"invalid_demo_url"};
 const first=(body.demo_url||"").trim();
 const sources=rows??[{demo_url:first}];
 if(sources.some(s=>typeof s.demo_url!=="string"))return {error:"invalid_demo_fields"};
 if(sources[0].demo_url.trim()!==first)return {error:"demo_first_mismatch"};
 const slots=[];
 for(const [index,row] of sources.entries()){
  const url=row.demo_url.trim();
  if(url&&!isExternal(url))return {error:"invalid_demo_url"};
  slots.push({position:index+1,url,source:url?"external":"form"});
 }
 return {slots};
}

function validExternalVideo(url,origin){
 if(!validPerformanceLink(url))return false;
 try{
  const u=new URL(url),host=u.hostname.toLowerCase();
  if(u.origin===origin||host==='goldenhimalpalace.com'||host.endsWith('.goldenhimalpalace.com'))return false;
  return !decodeURIComponent(u.pathname).toLowerCase().includes('/api/e2e/');
 }catch{return false}
}

export function googleFormVideoURL(origin,application,position){
  const canonical=origin==='https://www.goldenhimalpalace.com'?'https://goldenhimalpalace.com':origin;
  const url=new URL(formPath,canonical);
  url.searchParams.set('application',application);
  url.searchParams.set('position',String(position));
  return url.href;
}
export function isFormVideoURL(origin,link){
  try{
    const url=new URL(link);
    const host=url.hostname.toLowerCase().replace(/\.$/,'');
    return (url.origin===origin||host==='goldenhimalpalace.com'||host.endsWith('.goldenhimalpalace.com'))&&
      decodeURIComponent(url.pathname)===formPath;
  }catch{return false;}
}

export async function retainedFormVideoLinks(db,origin,application,links){
  const internal=links.map((url,index)=>({url,position:index+1})).filter(({url})=>isFormVideoURL(origin,url));
  if(!internal.length)return true;
  const {results}=await db.prepare(`SELECT v.position,COALESCE(d.demo_url,CASE WHEN v.position=1 THEN p.demo_url END) AS url
    FROM ${table} v JOIN e2e_applications p ON p.id=v.application_id AND p.account_id=v.account_id AND p.round_code=v.round_code
    LEFT JOIN e2e_demo_2027_videos d ON d.application_id=p.id AND d.position=v.position
    WHERE v.application_id=? AND v.drive_file_id IS NOT NULL AND v.form_response_id IS NOT NULL`).bind(application).all();
  return internal.every(({url,position})=>url===googleFormVideoURL(origin,application,position)&&
    results.some(row=>row.position===position&&row.url===url));
}

export async function verifiedFormVideos(env, origin, actor, body, application, allowMultiple) {
  const plan=planMixedFormSources(body,allowMultiple,url=>validExternalVideo(url,origin));
  if(plan.error)return plan;
  const required=plan.slots.filter(slot=>slot.source==='form');
  if(!required.length)return {statements:[]};
  const positions=required.map(slot=>slot.position);
  const result=await env.DB.prepare(`SELECT position, drive_file_id, form_response_id FROM ${table}
    WHERE account_id=? AND round_code=? AND position IN (${positions.map(()=>'?').join(',')})
    AND drive_file_id IS NOT NULL AND form_response_id IS NOT NULL AND application_id IS NULL ORDER BY position`)
    .bind(actor.id,body.round_code,...positions).all();
  const receipts=result.results||[];
  if(receipts.length!==positions.length||receipts.some((row,index)=>row.position!==positions[index]||
    !googleId.test(row.drive_file_id||'')||!googleId.test(row.form_response_id||'')))return {error:'form_video_required'};
  const links=new Map(plan.slots.map(slot=>[slot.position,slot.url]));
  for(const {position} of receipts)links.set(position,googleFormVideoURL(origin,application,position));
  const statements=receipts.map(({position,drive_file_id,form_response_id})=>env.DB.prepare(
    // A concurrent replacement must roll back the registration batch. The
    // receipt row persists across discards, and code is NOT NULL.
    `UPDATE ${table} SET application_id=?, code=CASE
      WHEN drive_file_id=? AND form_response_id=? AND application_id IS NULL THEN code ELSE NULL END
      WHERE account_id=? AND round_code=? AND position=?`)
    .bind(application,drive_file_id,form_response_id,actor.id,body.round_code,position));
  body.demo_url=links.get(1);
  body.demo_entries?.forEach((row,index)=>{row.demo_url=links.get(index+1)});
  return {statements};
}

export async function openGoogleFormVideo(request, env, query, secureHeaders, deny) {
  const config = googleConfig(env);
  if (!config) return deny('form_video_unavailable', 503);
  const url = new URL(request.url);
  const application = url.searchParams.get('application');
  const position = Number(url.searchParams.get('position'));
  if (!application || !Number.isInteger(position) || position < 1 || position > 5) return deny('not_found', 404);
  const video = await query(application, position);
  if (!video || !googleId.test(video.drive_file_id || '')) return deny('not_found', 404);
  const range = request.headers.get('Range');
  if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return deny('invalid_range', 416);
  try {
    const token = await googleAccessToken(env);
    const file = verifiedVideoMetadata(await googleJSON(metadataURL(video.drive_file_id), token), config.folder, video.drive_file_id);
    if (!file) return deny('not_found', 404);
    const result = await fetch('https://www.googleapis.com/drive/v3/files/' + video.drive_file_id + '?alt=media', {
      redirect: 'manual',
      headers: {Authorization: 'Bearer ' + token, ...(range ? {Range: range} : {})},
    });
    if (![200, 206, 416].includes(result.status)) return deny('form_video_unavailable', 503);
    const headers = new Headers({...secureHeaders, 'Content-Type': file.mimeType,
      'Content-Disposition': 'inline', 'Content-Security-Policy': 'sandbox'});
    for (const name of ['Content-Length', 'Content-Range', 'Accept-Ranges']) {
      if (result.headers.has(name)) headers.set(name, result.headers.get(name));
    }
    return new Response(result.body, {status: result.status, headers});
  } catch {
    return deny('form_video_unavailable', 503);
  }
}
