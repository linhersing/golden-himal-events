// Synthetic TEST-only fixtures: moving color chart and a 440 Hz tone.
// Usage: node scripts/generate-local-media.mjs <output-directory>
// Set FFMPEG_PATH to a trusted local executable. No downloads or paid services.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join, isAbsolute } from 'node:path';

const ffmpegPath = process.env.FFMPEG_PATH;
if (!ffmpegPath || !isAbsolute(ffmpegPath) || !process.argv[2]) {
  console.error('Set absolute FFMPEG_PATH and pass a local output directory.');
  process.exitCode = 1;
} else {
  const output = resolve(process.argv[2]);
  await mkdir(output, { recursive: true });
  const execute = promisify(execFile);
  const run = args => execute(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', ...args], { timeout: 60_000, maxBuffer: 1_048_576, windowsHide: true });
  const mp4 = join(output, 'valid-75.mp4');
  await run(['-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=12', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '75', '-c:v', 'libx264', '-preset', 'ultrafast', '-threads', '2', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', mp4]);
  await run(['-i', mp4, '-c', 'copy', '-f', 'mov', '-movflags', '+faststart', join(output, 'valid-75.mov')]);
  await run(['-i', mp4, '-t', '5', '-c', 'copy', '-movflags', '+faststart', join(output, 'invalid-short-5.mp4')]);
  const valid = await readFile(mp4);
  await writeFile(join(output, 'invalid-truncated.mp4'), valid.subarray(0, Math.floor(valid.length * 0.7)));
  const corrupt = Buffer.from(valid);
  corrupt.fill(0, Math.floor(corrupt.length * 0.75), Math.floor(corrupt.length * 0.75) + 100_000);
  await writeFile(join(output, 'invalid-corrupt-packets.mp4'), corrupt);
  await writeFile(join(output, 'invalid-spoofed.mp4'), Buffer.from('This is not a video, regardless of its extension or Content-Type.'));
  console.log(JSON.stringify({ output, files: ['valid-75.mp4', 'valid-75.mov', 'invalid-short-5.mp4', 'invalid-truncated.mp4', 'invalid-corrupt-packets.mp4', 'invalid-spoofed.mp4'] }, null, 2));
}
