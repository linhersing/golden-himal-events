/**
 * Local TEST media inspector for Miniflare serviceBindings.DEMO_MEDIA_INSPECTOR.
 * Accepts the private object's bytes, never a client-supplied URL or file path.
 * scanPassed means container validation and a full FFmpeg decode, NOT antivirus.
 * Keep this Node service local; this is not a production malware sandbox.
 */
import { mkdtemp, open, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, isAbsolute } from 'node:path';
import { spawn } from 'node:child_process';

const HARD_MAX_BYTES = 100_000_000;
class InspectionError extends Error {
  constructor(error, status = 422) { super(error); this.status = status; }
}
const fail = (error, status) => { throw new InspectionError(error, status); };
const bounded = (value, fallback, max) => Number.isFinite(value) && value > 0 ? Math.min(value, max) : fallback;
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

function subprocess(binary, args, timeoutMs, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new InspectionError('inspection_aborted', 408));
    const child = spawn(binary, args, { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', outputBytes = 0, pendingError;
    const terminate = error => { pendingError ||= error; child.kill('SIGKILL'); };
    const timer = setTimeout(() => terminate(new InspectionError('inspection_timeout', 408)), timeoutMs);
    const abort = () => terminate(new InspectionError('inspection_aborted', 408));
    signal?.addEventListener('abort', abort, { once: true });
    for (const [stream, kind] of [[child.stdout, 'stdout'], [child.stderr, 'stderr']]) {
      stream.on('data', chunk => {
        outputBytes += chunk.length;
        if (outputBytes > 1_048_576) return terminate(new InspectionError('inspection_output_limit'));
        if (kind === 'stdout') stdout += chunk.toString(); else stderr += chunk.toString();
      });
    }
    child.on('error', () => { pendingError ||= new InspectionError('inspector_unavailable', 503); });
    child.on('close', code => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      if (pendingError) reject(pendingError); else resolve({ code, stdout, stderr });
    });
  });
}

async function validateContainer(file, bytes, expectedType) {
  // Walk actual top-level ISO-BMFF boxes so a fast-start moov cannot hide a
  // physically truncated mdat. ffprobe alone may report its declared duration.
  let position = 0, contentType, hasMoov = false, hasMdat = false;
  const header = Buffer.alloc(16);
  while (position < bytes) {
    if (bytes - position < 8) fail('invalid_container');
    await file.read(header, 0, Math.min(16, bytes - position), position);
    let size = header.readUInt32BE(0), headerBytes = 8;
    const kind = header.toString('ascii', 4, 8);
    if (size === 1) {
      if (bytes - position < 16) fail('invalid_container');
      const large = header.readBigUInt64BE(8);
      if (large > BigInt(bytes)) fail('invalid_container');
      size = Number(large); headerBytes = 16;
    } else if (size === 0) size = bytes - position;
    if (size < headerBytes || size > bytes - position) fail('invalid_container');
    if (position === 0) {
      if (kind !== 'ftyp' || size < 16 || size > 4096) fail('invalid_container');
      const brand = header.toString('ascii', 8, 12);
      contentType = brand === 'qt  ' ? 'video/quicktime' : /^(?:isom|iso[2-9]|mp4[12]|avc1|M4V |MSNV)$/.test(brand) ? 'video/mp4' : null;
      if (!contentType || contentType !== expectedType) fail('container_type_mismatch');
    }
    if (kind === 'moov') hasMoov = true;
    if (kind === 'mdat' && size > headerBytes) hasMdat = true;
    position += size;
  }
  if (!hasMoov || !hasMdat) fail('invalid_container');
  return contentType;
}

async function readWithDeadline(reader, deadline, signal) {
  if (signal?.aborted) fail('inspection_aborted', 408);
  const remaining = deadline - Date.now();
  if (remaining <= 0) fail('upload_timeout', 408);
  let timer, abort;
  try {
    return await Promise.race([
      reader.read(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new InspectionError('upload_timeout', 408)), remaining);
        abort = () => reject(new InspectionError('inspection_aborted', 408));
        signal?.addEventListener('abort', abort, { once: true });
      }),
    ]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export function createLocalMediaInspector({ ffmpegPath, ffprobePath, tempRoot = tmpdir(), maxBytes = HARD_MAX_BYTES, processTimeoutMs = 30_000, readTimeoutMs = 30_000 } = {}) {
  // Executable paths belong exclusively to the trusted local runner's config.
  // They are never selected from request headers, query strings or body fields.
  const limit = bounded(maxBytes, HARD_MAX_BYTES, HARD_MAX_BYTES);
  const processTimeout = bounded(processTimeoutMs, 30_000, 60_000);
  const readTimeout = bounded(readTimeoutMs, 30_000, 60_000);
  return async request => {
    let directory, file, reader, bytes = 0;
    try {
      if (request.method !== 'POST') fail('method_not_allowed', 405);
      const expectedType = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
      if (!['video/mp4', 'video/quicktime'].includes(expectedType)) fail('unsupported_media_type', 415);
      const expectedHeader = request.headers.get('X-Expected-Bytes');
      if (expectedHeader !== null && (!/^[1-9]\d*$/.test(expectedHeader) || !Number.isSafeInteger(Number(expectedHeader)))) fail('invalid_expected_bytes', 400);
      if (!request.body) fail('empty_media');
      directory = await mkdtemp(join(tempRoot, 'ghv-media-inspect-'));
      const filename = join(directory, 'input.media');
      file = await open(filename, 'wx+', 0o600);
      reader = request.body.getReader();
      const deadline = Date.now() + readTimeout;
      for (;;) {
        const { done, value } = await readWithDeadline(reader, deadline, request.signal);
        if (done) break;
        if (!(value instanceof Uint8Array)) fail('invalid_media_stream');
        bytes += value.byteLength;
        if (bytes > limit) fail('media_too_large', 413);
        await file.writeFile(value);
      }
      if (bytes === 0) fail('empty_media');
      if (expectedHeader !== null && bytes !== Number(expectedHeader)) fail('media_size_mismatch');
      const contentType = await validateContainer(file, bytes, expectedType);
      await file.close(); file = undefined;
      if (!ffmpegPath || !ffprobePath || !isAbsolute(ffmpegPath) || !isAbsolute(ffprobePath)) fail('inspector_unavailable', 503);
      // Browser-trimmed MP4 may need a longer probe to identify its video pixel format.
      const inputArgs = ['-protocol_whitelist', 'file', '-f', 'mov', '-enable_drefs', '0', '-use_absolute_path', '0',
        '-analyzeduration', '15000000', '-probesize', '5000000'];
      const probe = await subprocess(ffprobePath, ['-v', 'error', '-max_alloc', '134217728', ...inputArgs, '-show_format', '-show_streams', '-of', 'json', filename], processTimeout, request.signal);
      if (probe.code !== 0 || probe.stderr.trim()) fail('media_probe_failed');
      let metadata;
      try { metadata = JSON.parse(probe.stdout); } catch { fail('media_probe_failed'); }
      const videos = (metadata.streams || []).filter(stream => stream.codec_type === 'video');
      const durationSeconds = Number(metadata.format?.duration);
      if (!metadata.format?.format_name?.split(',').includes('mov') || Number(metadata.format?.size) !== bytes || videos.length !== 1) fail('invalid_media_streams');
      if (!Number.isFinite(durationSeconds) || durationSeconds < 60 || durationSeconds > 90) fail('invalid_media_duration');
      const video = videos[0];
      // Full FFmpeg decoding alone does not imply HTML5 playback support.
      // The isolated TEST player is verified with ordinary 8-bit H.264/AAC.
      if (video.codec_name !== 'h264' || video.pix_fmt !== 'yuv420p' || (metadata.streams || []).some(stream => stream.codec_type === 'audio' && stream.codec_name !== 'aac')) fail('unsupported_codec');
      if (!video.codec_name || !(video.width > 0) || !(video.height > 0) || video.width > 7680 || video.height > 4320 || video.disposition?.attached_pic) fail('invalid_video_stream');
      const videoDuration = Number(video.duration);
      if (!Number.isFinite(videoDuration) || videoDuration < 60 || videoDuration > 90) fail('invalid_media_duration');
      const decoded = await subprocess(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-nostdin', '-xerror', '-max_error_rate', '0', '-max_alloc', '134217728', '-err_detect', 'explode', '-threads', '2', ...inputArgs, '-i', filename, '-map', '0:v:0', '-map', '0:a?', '-threads', '2', '-progress', 'pipe:1', '-nostats', '-f', 'null', '-'], processTimeout, request.signal);
      if (decoded.code !== 0 || decoded.stderr.trim()) fail('media_decode_failed');
      const times = [...decoded.stdout.matchAll(/^out_time_us=(\d+)$/gm)].map(match => Number(match[1]) / 1_000_000);
      const frames = [...decoded.stdout.matchAll(/^frame=(\d+)$/gm)].map(match => Number(match[1]));
      const decodedSeconds = Math.max(0, ...times);
      if (!decoded.stdout.includes('progress=end') || decodedSeconds < durationSeconds - 1 || decodedSeconds > durationSeconds + 1 || !frames.length || Math.max(...frames) < 1) fail('media_decode_incomplete');
      if (/^\d+$/.test(String(video.nb_frames)) && Math.max(...frames) !== Number(video.nb_frames)) fail('media_decode_incomplete');
      const [frameRateNumerator, frameRateDenominator] = String(video.avg_frame_rate).split('/').map(Number);
      const frameRate = frameRateNumerator / frameRateDenominator;
      const audioTracks = metadata.streams.filter(stream => stream.codec_type === 'audio').length;
      return json({ ok: true, bytes, contentType, durationSeconds, playable: true, scanPassed: true,
        width: video.width, height: video.height, frameRate, audioTracks });
    } catch (error) {
      const known = error instanceof InspectionError;
      return json({ ok: false, bytes, playable: false, scanPassed: false, error: known ? error.message : 'media_inspection_failed' }, known ? error.status : 422);
    } finally {
      // A stalled source's cancel promise may never settle; don't await it.
      if (reader) { void reader.cancel().catch(() => {}); }
      if (file) await file.close().catch(() => {});
      if (directory) await rm(directory, { recursive: true, force: true });
    }
  };
}
