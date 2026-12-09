import test from 'node:test';
import assert from 'node:assert/strict';
import {formUploadLink, matchingGoogleVideo, verifiedVideoMetadata, driveVideoDuration} from '../backend/google-form-video.js';

const config = {
  url: 'https://docs.google.com/forms/d/e/1FA_TEST/viewform',
  entry: 'entry.12345',
  codeQuestion: 'q-code',
  videoQuestion: 'q-video',
  folder: 'private-folder',
};
const code = 'GHV-54b2fced-a4e1-4659-a4ca-08ce53903990';
const submitted = '2026-12-08T02:20:00.000Z';
const since = Date.parse('2026-12-08T02:15:00.000Z');
const answer = (values, receipt = code, responseId = 'response_1') => ({
  responseId,
  createTime: submitted,
  answers: {
    'q-code': {textAnswers: {answers: [{value: receipt}]}},
    'q-video': {fileUploadAnswers: {answers: values}},
  },
});

test('prefills only the opaque receipt in the configured Google Forms address', () => {
  const url = new URL(formUploadLink(config, code));
  assert.equal(url.origin, 'https://docs.google.com');
  assert.equal(url.searchParams.get('entry.12345'), code);
  assert.equal(formUploadLink({...config, url: 'https://wrong.example/forms/d/e/1FA_TEST/viewform'}, code), null);
});

test('accepts only matching, recent, single-video responses', () => {
  const file = {fileId: 'drive_file_1', mimeType: 'video/mp4'};
  assert.deepEqual(matchingGoogleVideo([answer([file])], config, code, since), {
    responseId: 'response_1', fileId: 'drive_file_1',
  });
  assert.equal(matchingGoogleVideo([answer([file], 'different')], config, code, since), null);
  assert.equal(matchingGoogleVideo([answer([file, file])], config, code, since), null);
  assert.equal(matchingGoogleVideo([answer([{...file, mimeType: 'image/jpeg'}])], config, code, since), null);
  assert.equal(matchingGoogleVideo([answer([file])], config, code, Date.parse(submitted) + 1), null);
  assert.equal(matchingGoogleVideo([answer([file]), answer([file], code, 'another')], config, code, since), null);
});

test('Drive video duration waits for metadata and enforces 60–90 seconds', () => {
  assert.equal(driveVideoDuration({}), 'processing');
  for (const n of [59999,90001,-1,NaN]) assert.equal(driveVideoDuration({videoMediaMetadata:{durationMillis:String(n)}}), 'invalid');
  for (const n of [60000,74000,90000]) assert.equal(driveVideoDuration({videoMediaMetadata:{durationMillis:String(n)}}), 'ready');
});

test('requires a readable, private Golden intake file that meets the configured size cap', () => {
  const file = {id: 'drive_file_1', name: 'test.mp4', mimeType: 'video/mp4',
    parents: ['private-folder'], size: '103002', trashed: false,
    permissions: [{type: 'user', role: 'owner', emailAddress: 'goldenhimalpalace@gmail.com'}], shared: false};
  assert.deepEqual(verifiedVideoMetadata(file, config.folder, 'drive_file_1'), {mimeType: 'video/mp4', size: 103002});
  for (const mismatch of [
    {parents: ['unrelated']}, {mimeType: 'text/html'}, {size: '100000001'},
    {trashed: true}, {shared: true}, {permissions: [{type: 'user', role: 'owner', emailAddress: 'wrong@example.invalid'}]}, {permissions: [{type: 'anyone', role: 'reader'}]}, {id: 'another'},
  ]) assert.equal(verifiedVideoMetadata({...file, ...mismatch}, config.folder, 'drive_file_1'), null);
});
