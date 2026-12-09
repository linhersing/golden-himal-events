import test from 'node:test';
import assert from 'node:assert/strict';
import {publicMemberFixture} from './fixtures/public-member-submit.mjs';

const start = {action: 'start', round_code: '2027-01', position: 1};
const entry = {
  round_code: '2027-01', category: 'community', province: 'gandaki', location_basis: 'residence',
  affiliation: 'Test', stage_name: 'Test Singer', song_title: 'Test Song', original_artist: 'Test Artist',
  song_language: 'Nepali', song_key: 'Unknown', adult_confirmed: true, no_exclusive_contract: true,
};
const google = {
  STAGING_GOOGLE_FORM_VIDEO_ENABLED: 'true',
  STAGING_GOOGLE_FORM_ID: 'one_test_form',
  STAGING_GOOGLE_FORM_URL: 'https://docs.google.com/forms/d/e/PREVIEW_ONLY/viewform',
  STAGING_GOOGLE_FORM_CODE_ENTRY: 'entry.12345',
  STAGING_GOOGLE_FORM_CODE_QUESTION: 'q-code',
  STAGING_GOOGLE_FORM_VIDEO_QUESTION: 'q-video',
  STAGING_GOOGLE_FORM_DRIVE_FOLDER: 'test-folder',
  STAGING_FORM_OAUTH_CLIENT_ID: 'fixture-oauth-client',
  STAGING_FORM_OAUTH_CLIENT_SECRET: 'fixture-oauth-secret',
  STAGING_FORM_OAUTH_REFRESH_TOKEN: 'fixture-refresh',
};

test('links one Google-verified private video to the authorized registration in isolated D1', async t => {
  const f = publicMemberFixture({formVideo: google});
  t.after(() => f.close());
  assert.equal((await (await f.call(undefined, 'me')).json()).google_form_video_enabled, true);
  const missing = await f.call(entry);
  assert.equal(missing.status, 422, await missing.clone().text());
  assert.equal((await missing.json()).error, 'form_video_required');
  const initial = await (await f.call(start, 'google-form-video')).json();
  const url = new URL(initial.upload_url);
  const code = url.searchParams.get('entry.12345');
  assert.match(code, /^GHV-[a-f\d-]{36}$/);
  assert.equal((await (await f.call(start, 'google-form-video')).json()).upload_url, initial.upload_url);
  let submitted = false;
  let receipt = code;
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const endpoint = new URL(input);
    if (endpoint.hostname === 'oauth2.googleapis.com') {
      assert.equal(options.body.get('refresh_token'), google.STAGING_FORM_OAUTH_REFRESH_TOKEN);
      return Response.json({access_token: 'fictional-access-token'});
    }
    if (endpoint.hostname === 'forms.googleapis.com') {
      return Response.json({responses: submitted ? [{
        responseId: 'form_response_1', createTime: new Date().toISOString(),
        answers: {
          'q-code': {textAnswers: {answers: [{value: receipt}]}},
          'q-video': {fileUploadAnswers: {answers: [{fileId: 'fictional_drive_video', mimeType: 'video/mp4'}]}},
        },
      }] : []});
    }
    if (endpoint.hostname === 'www.googleapis.com' && endpoint.pathname.endsWith('/fictional_drive_video')) {
      return endpoint.searchParams.has('alt') ? new Response('fixture video') : Response.json({
        id: 'fictional_drive_video', mimeType: 'video/mp4', size: '13', parents: ['test-folder'],
        trashed: false, shared: false, permissions: [{type: 'user', role: 'owner', emailAddress: 'goldenhimalpalace@gmail.com'}], videoMediaMetadata: {durationMillis: '74000'},
      });
    }
    throw new Error('Unexpected endpoint');
  });
  const pending = await (await f.call({...start, action: 'check'}, 'google-form-video')).json();
  assert.equal(pending.received, false);
  submitted = true;
  f.sqlite.exec('UPDATE e2e_google_form_videos SET next_check_at=0');
  const check = await (await f.call({...start, action: 'check'}, 'google-form-video')).json();
  assert.equal(check.received, true);
  assert.equal((await f.call({...start, action: 'discard'}, 'google-form-video')).status, 200);
  const renewed = await (await f.call(start, 'google-form-video')).json();
  const nextCode = new URL(renewed.upload_url).searchParams.get('entry.12345');
  assert.notEqual(nextCode, code);
  assert.equal((await (await f.call({...start, action: 'check'}, 'google-form-video')).json()).received, false);
  assert.equal((await f.call(entry)).status, 422);
  receipt = nextCode;
  f.sqlite.exec('UPDATE e2e_google_form_videos SET next_check_at=0');
  assert.equal((await (await f.call({...start, action: 'check'}, 'google-form-video')).json()).received, true);
  const created = await f.call(entry);
  assert.equal(created.status, 201, await created.clone().text());
  const {application_id: id} = await created.json();
  const stored = f.sqlite.prepare('SELECT account_id, application_id, drive_file_id FROM e2e_google_form_videos').get();
  assert.equal(stored.account_id, 'public-browser');
  assert.equal(stored.application_id, id);
  assert.equal(stored.drive_file_id, 'fictional_drive_video');
  const path = 'google-form-video?application=' + id + '&position=1';
  const playback = await f.call(undefined, path);
  assert.equal(playback.status, 200, await playback.clone().text());
  assert.equal(await playback.text(), 'fixture video');
  // A current song link must point to the bound private receipt.
  f.sqlite.prepare("UPDATE e2e_google_form_videos SET round_code='2027-04' WHERE application_id=?").run(id);
  assert.equal((await f.call(undefined, path)).status, 404);
  f.sqlite.prepare("UPDATE e2e_google_form_videos SET round_code='2027-01' WHERE application_id=?").run(id);
  f.sqlite.prepare("UPDATE e2e_applications SET demo_url='https://youtu.be/updated' WHERE id=?").run(id);
  assert.equal((await f.call(undefined, path)).status, 404);
});
