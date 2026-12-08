import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';

const imported = await import('../scripts/local-media-inspector.mjs').catch(() => ({}));
test('exports an independent bytes-only inspection service', () => {
  assert.equal(typeof imported.createLocalMediaInspector, 'function');
});

const execute = promisify(execFile);
const configured = Boolean(process.env.FFMPEG_PATH && process.env.FFPROBE_PATH);
const available = typeof imported.createLocalMediaInspector === 'function';
const local = (name, fn) => test(name, { skip: !available }, fn);
const real = (name, fn) => test(name, { skip: !available || !configured }, fn);
const options = { ffmpegPath: process.env.FFMPEG_PATH || 'missing-ffmpeg', ffprobePath: process.env.FFPROBE_PATH || 'missing-ffprobe' };
const request = (bytes, headers = {}, signal) => new Request('http://inspector/inspect', {
  method: 'POST', body: bytes, duplex: 'half', headers: { 'Content-Type': 'video/mp4', ...headers }, signal,
});
async function isolated(t, extra = {}) {
  const tempRoot = await mkdtemp(join(tmpdir(), 'ghv-inspector-test-'));
  t.after(() => rm(tempRoot, { recursive: true, force: true }));
  const inspect = imported.createLocalMediaInspector({ ...options, tempRoot, ...extra });
  return { inspect, tempRoot };
}
async function rejected(response, status) {
  assert.equal(response.status, status);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.playable, false);
  assert.equal(body.scanPassed, false);
  assert.ok(body.error);
  return body;
}

local('rejects non-POST and JSON file/URL commands without opening a client path', async t => {
  const { inspect, tempRoot } = await isolated(t);
  await rejected(await inspect(new Request('http://inspector/?path=C:/Windows/win.ini')), 405);
  await rejected(await inspect(request('{"path":"C:/Windows/win.ini","url":"http://127.0.0.1/"}', { 'Content-Type': 'application/json' })), 415);
  await rejected(await inspect(request('file:///C:/Windows/win.ini')), 422);
  assert.deepEqual(await readdir(tempRoot), []);
});

local('counts streamed bytes instead of trusting Content-Length or X-Expected-Bytes', async t => {
  const { inspect, tempRoot } = await isolated(t, { maxBytes: 32 });
  const body = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(20)); controller.enqueue(new Uint8Array(20)); controller.close(); } });
  const result = await rejected(await inspect(request(body, { 'Content-Length': '1', 'X-Expected-Bytes': '1' })), 413);
  assert.equal(result.bytes, 40);
  assert.deepEqual(await readdir(tempRoot), []);
});

local('enforces the actual 100,000,000 byte hard ceiling even when configured higher', async t => {
  const { inspect, tempRoot } = await isolated(t, { maxBytes: 200_000_000 });
  let cancelled = false;
  const stream = new ReadableStream({ pull(controller) { controller.enqueue(new Uint8Array(1_000_000)); }, cancel() { cancelled = true; } });
  await rejected(await inspect(request(stream, { 'X-Expected-Bytes': '1' })), 413);
  assert.equal(cancelled, true);
  assert.deepEqual(await readdir(tempRoot), []);
});

local('rejects expected-size mismatch and malformed length without leaving temporary files', async t => {
  const { inspect, tempRoot } = await isolated(t);
  await rejected(await inspect(request('123456', { 'X-Expected-Bytes': '7' })), 422);
  await rejected(await inspect(request('123456', { 'X-Expected-Bytes': 'NaN' })), 400);
  assert.deepEqual(await readdir(tempRoot), []);
});

local('bounds stalled stream reads and cleans up after stream failure and abort', async t => {
  const { inspect, tempRoot } = await isolated(t, { readTimeoutMs: 40 });
  await rejected(await inspect(request(new ReadableStream({ pull() { return new Promise(() => {}); } }))), 408);
  await rejected(await inspect(request(new ReadableStream({ start(c) { c.error(new Error('client disconnected')); } }))), 422);
  const controller = new AbortController();
  controller.abort();
  await rejected(await inspect(request('123456', {}, controller.signal)), 408);
  assert.deepEqual(await readdir(tempRoot), []);
});

let fixtures;
async function media(t) {
  if (!fixtures) fixtures = (async () => {
    const dir = await mkdtemp(join(tmpdir(), 'ghv-real-media-'));
    const mp4 = join(dir, 'valid-75.mp4');
    await execute(options.ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=10', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '75', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', mp4], { timeout: 60_000, windowsHide: true });
    await execute(options.ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', mp4, '-t', '5', '-c', 'copy', '-movflags', '+faststart', join(dir, 'short.mp4')], { timeout: 30_000, windowsHide: true });
    await execute(options.ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', mp4, '-c', 'copy', '-f', 'mov', '-movflags', '+faststart', join(dir, 'valid-75.mov')], { timeout: 30_000, windowsHide: true });
    return dir;
  })();
  return fixtures;
}
test.after(async () => { if (fixtures) await rm(await fixtures, { recursive: true, force: true }); });

for (const [file, type] of [['valid-75.mp4', 'video/mp4'], ['valid-75.mov', 'video/quicktime']]) {
  real(`fully decodes and accepts real 75-second ${type} bytes, ignoring client file paths`, async t => {
    const { inspect, tempRoot } = await isolated(t);
    const bytes = await readFile(join(await media(t), file));
    const response = await inspect(request(bytes, { 'Content-Type': type, 'X-Expected-Bytes': String(bytes.length), 'X-File-Path': 'C:/Windows/win.ini', 'X-Duration': '1' }));
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual({ ...result, durationSeconds: 75 }, {
      ok: true, bytes: bytes.length, contentType: type, durationSeconds: 75, playable: true, scanPassed: true,
      width: 320, height: 180, frameRate: 10, audioTracks: 1,
    });
    assert.ok(Math.abs(result.durationSeconds - 75) < 0.2);
    assert.deepEqual(await readdir(tempRoot), []);
  });
}

real('does not accept swapped MIME, 5-second duration, or a truncated real container', async t => {
  const { inspect, tempRoot } = await isolated(t);
  const dir = await media(t);
  const valid = await readFile(join(dir, 'valid-75.mp4'));
  await rejected(await inspect(request(valid, { 'Content-Type': 'video/quicktime' })), 422);
  await rejected(await inspect(request(await readFile(join(dir, 'short.mp4')), { 'X-Duration': '75' })), 422);
  await rejected(await inspect(request(valid.subarray(0, Math.floor(valid.length * 0.7)))), 422);
  assert.deepEqual(await readdir(tempRoot), []);
});

real('rejects corrupt video packets even when container duration and sizes remain valid', async t => {
  const { inspect, tempRoot } = await isolated(t);
  const bytes = Buffer.from(await readFile(join(await media(t), 'valid-75.mp4')));
  const mdat = bytes.indexOf(Buffer.from('mdat'));
  assert.ok(mdat > 0);
  // Corrupt late packets, past ffprobe's initial stream analysis, to require
  // actual full decoding rather than metadata-only acceptance.
  const damage = Math.floor(bytes.length * 0.75);
  bytes.fill(0, damage, Math.min(bytes.length, damage + 100_000));
  const result = await rejected(await inspect(request(bytes)), 422);
  assert.equal(result.error, 'media_decode_failed');
  assert.deepEqual(await readdir(tempRoot), []);
});

real('fails closed for unavailable binaries and bounded subprocess timeouts', async t => {
  const bytes = await readFile(join(await media(t), 'valid-75.mp4'));
  const absent = await isolated(t, { ffprobePath: join(tmpdir(), 'does-not-exist-ffprobe.exe') });
  await rejected(await absent.inspect(request(bytes)), 503);
  assert.deepEqual(await readdir(absent.tempRoot), []);
  const bounded = await isolated(t, { processTimeoutMs: 1 });
  await rejected(await bounded.inspect(request(bytes)), 408);
  assert.deepEqual(await readdir(bounded.tempRoot), []);
});

real('rejects FFmpeg-decodable codecs that the tested browser player cannot promise',async t=>{
 const {inspect,tempRoot}=await isolated(t),dir=await media(t),target=join(dir,'mpeg4-not-h264.mp4');
 await execute(options.ffmpegPath,['-hide_banner','-loglevel','error','-nostdin','-y','-i',join(dir,'valid-75.mp4'),'-c:v','mpeg4','-q:v','5','-c:a','copy',target],{timeout:30000,windowsHide:true});
 const result=await rejected(await inspect(request(await readFile(target))),422);
 assert.equal(result.error,'unsupported_codec');assert.deepEqual(await readdir(tempRoot),[]);
});
