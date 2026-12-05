// Isolated browser TEST only. The original file stays on this device.
import { BlobSource, BufferTarget, Conversion, Input, MP4, Mp4OutputFormat, Output, QTFF } from 'mediabunny';

const MEDIA_FORMATS = [MP4, QTFF];
const TARGET_BYTES = 16_500_000;
const mediaError = code => Object.assign(new Error(code), { code });

function scaledDimensions(width, height) {
 const scale = Math.min(1, 1280 / Math.max(width, height), 720 / Math.min(width, height));
 return [width, height].map(dimension => Math.max(2, Math.floor(dimension * scale / 2) * 2));
}

async function prepareVideo(file, limit) {
 const input = new Input({ source: new BlobSource(file), formats: MEDIA_FORMATS });
 try {
  const [videoTracks, audioTracks] = await Promise.all([input.getVideoTracks(), input.getAudioTracks()]);
  if (videoTracks.length !== 1 || audioTracks.length !== 1) throw mediaError('missingTracks');
  const [video] = videoTracks, [audio] = audioTracks;
  const [duration, videoCodec, audioCodec, width, height, videoStats, audioStats, decoder] = await Promise.all([
   input.computeDuration(), video.getCodec(), audio.getCodec(), video.getDisplayWidth(), video.getDisplayHeight(),
   video.computePacketStats(120), audio.computePacketStats(180), video.getDecoderConfig()
  ]);
  if (!Number.isFinite(duration) || duration < 60 || duration > 90) throw mediaError('duration');
  const fps = videoStats.averagePacketRate;
  const withinFrameLimits = Math.max(width, height) <= 1280 && Math.min(width, height) <= 720 && fps <= 30.05;
  const compatibleVideo = videoCodec === 'avc' && /^avc[13]\.(42|4d|64)/i.test(decoder?.codec || '');
  const aac = audioCodec === 'aac';
  if (file.size <= limit && withinFrameLimits && compatibleVideo && aac) return file;

  const [outWidth, outHeight] = scaledDimensions(width, height);
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const audioBitrate = aac ? Math.max(128_000, audioStats.averageBitrate || 0) : 192_000;
  const videoBitrate = Math.max(250_000, Math.min(1_800_000, Math.floor(TARGET_BYTES * 8 / duration - audioBitrate)));
  const conversion = await Conversion.init({
   input, output,
   video: { codec: 'avc', width: outWidth, height: outHeight, fit: 'contain', frameRate: Math.min(30, Math.max(1, Math.round(fps))),
    bitrate: videoBitrate, forceTranscode: true, hardwareAcceleration: 'no-preference' },
   audio: aac ? {} : { codec: 'aac', bitrate: audioBitrate },
   tags: {}
  });
  if (!conversion.isValid || conversion.discardedTracks.length) throw mediaError('compressUnavailable');
  conversion.onProgress = value => self.postMessage({ progress: value });
  await conversion.execute();
  if (!target.buffer || target.buffer.byteLength > limit) throw mediaError('compressOversize');
  return new File([target.buffer], file.name.replace(/\.[^.]+$/, '') + '.mp4', {
   type: 'video/mp4', lastModified: file.lastModified
  });
 } finally {
  input.dispose();
 }
}

self.onmessage = async ({ data: { file, maxBytes } }) => {
 try {
  const prepared = await prepareVideo(file, Math.min(20_000_000, maxBytes));
  self.postMessage({ file: prepared });
 } catch (error) {
  self.postMessage({ error: error.code || 'compressUnavailable' });
 }
};
