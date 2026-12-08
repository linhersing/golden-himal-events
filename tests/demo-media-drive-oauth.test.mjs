import assert from 'node:assert/strict';
import test from 'node:test';
import { testDriveEnabled, verifyTestDriveAsset } from '../backend/drive-demo-media-TEST.js';

const file = {id:'file', mimeType:'video/mp4', size:'12', parents:['folder'], trashed:false, shared:false,
 appProperties:{ghvIntentId:'intent'}};
const intent = {id:'intent', drive_file_id:'file', drive_folder_id:'folder', bytes:12, content_type:'video/mp4'};
const scope = 'https://www.googleapis.com/auth/drive.file';
function fixture(tokenResponse) {
 const requests = [];
 const env = {
  DEMO_TEST_DRIVE_ACCOUNT:'golden@example.invalid',
  DEMO_TEST_DRIVE_FOLDER:'folder',
  DEMO_TEST_DRIVE_OAUTH_CLIENT_ID:'fake-client',
  DEMO_TEST_DRIVE_OAUTH_CLIENT_SECRET:'fake-secret',
  DEMO_TEST_DRIVE_OAUTH_REFRESH_TOKEN:'fake-refresh',
  DEMO_TEST_DRIVE_API:{ async fetch(url, init) {
   requests.push({url, init});
   if (url === 'https://oauth2.googleapis.com/token') {
    assert.equal(init.method, 'POST');
    assert.equal(init.redirect, 'manual');
    assert.equal(init.body.get('grant_type'), 'refresh_token');
    assert.equal(init.body.get('client_id'), 'fake-client');
    assert.equal(init.body.get('client_secret'), 'fake-secret');
    assert.equal(init.body.get('refresh_token'), 'fake-refresh');
    return tokenResponse ? tokenResponse() : Response.json({access_token:'fixture-access',token_type:'Bearer',expires_in:3600,scope});
   }
   assert.equal(new URL(url).hostname, 'www.googleapis.com');
   assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer fixture-access');
   return Response.json(file);
  }}
 };
 return {env, requests};
}

test('renewal is reused for concurrent and subsequent private reads, then refreshed before expiry', async t => {
 t.mock.timers.enable({apis:['Date'], now:1000});
 const {env, requests} = fixture();
 assert.equal(testDriveEnabled(env), true);
 assert.deepEqual(await Promise.all([verifyTestDriveAsset(env,intent),verifyTestDriveAsset(env,intent)]), [file,file]);
 assert.deepEqual(await verifyTestDriveAsset({...env},intent), file);
 const refreshes = () => requests.filter(r=>r.url === 'https://oauth2.googleapis.com/token').length;
 assert.equal(refreshes(), 1);
 t.mock.timers.tick(3_565_000);
 await verifyTestDriveAsset(env,intent);
 assert.equal(refreshes(), 2);
});

test('an incomplete OAuth configuration does not fall back to the legacy fixture token', async () => {
 const {env, requests} = fixture();
 delete env.DEMO_TEST_DRIVE_OAUTH_CLIENT_SECRET;
 env.DEMO_TEST_DRIVE_TOKEN = 'fixture-access';
 assert.equal(testDriveEnabled(env), false);
 await assert.rejects(async()=>verifyTestDriveAsset(env,intent), {message:'drive_unavailable'});
 assert.equal(requests.length,0);
});

test('OAuth failure is sanitized and a later request can recover without caching the failure', async () => {
 let attempt=0;
 const {env, requests} = fixture(()=>++attempt===1
  ? Response.json({error_description:'fixture sensitive details'}, {status:400})
  : Response.json({access_token:'fixture-access',token_type:'Bearer',expires_in:3600,scope}));
 await assert.rejects(async()=>verifyTestDriveAsset(env,intent), {message:'drive_oauth_unavailable'});
 assert.equal(requests.length,1);
 assert.deepEqual(await verifyTestDriveAsset(env,intent),file);
 assert.equal(requests.length,3);
});

test('overbroad scope is rejected before calling Drive, while legacy isolated fixtures still operate', async () => {
 const {env,requests} = fixture(()=>Response.json({access_token:'fixture-access',token_type:'Bearer',expires_in:3600,
  scope:'https://www.googleapis.com/auth/drive'}));
 await assert.rejects(async()=>verifyTestDriveAsset(env,intent), {message:'drive_oauth_unavailable'});
 assert.equal(requests.length,1);
 for(const key of Object.keys(env).filter(key=>key.startsWith('DEMO_TEST_DRIVE_OAUTH_'))) delete env[key];
 env.DEMO_TEST_DRIVE_TOKEN='fixture-access';
 assert.deepEqual(await verifyTestDriveAsset(env,intent),file);
});

test('OAuth redirects are rejected without calling Drive or the redirect destination', async () => {
 const {env,requests} = fixture(()=>new Response(null,{status:302,headers:{Location:'https://example.invalid/'}}));
 await assert.rejects(async()=>verifyTestDriveAsset(env,intent), {message:'drive_oauth_unavailable'});
 assert.equal(requests.length,1);
});
