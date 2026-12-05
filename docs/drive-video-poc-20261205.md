# Golden Drive POC — preparation and compression evidence (2026-12-05)

## Status
Isolated branch based on #227. Do not merge or deploy. No production DB, R2, Google account or payment change.
Target account is goldenhimalpalace@gmail.com, pending owner authorization.
Existing scripts: drive-video-poc-20261205.mjs (mock transport and optional live synthetic test); drive-oauth-poc-20261205.mjs (desktop OAuth loopback, PKCE, state, exact account and quota checks, temporary credentials only). The OAuth script has not been executed against Google. Its live flow requires a Desktop OAuth client JSON outside the repository, Drive API enabled and a synthetic MP4. Never store credentials in Drive, GitHub or chat. Google external Testing refresh tokens can expire in seven days; production consent and backend secret storage require separate verification.

## Reproducible FFmpeg proof (desktop only)
The following commands were executed on a disposable Linux environment with FFmpeg/ffprobe. They are NOT a browser compression implementation.

```sh
ffmpeg -hide_banner -loglevel error -n -f lavfi -i 'testsrc2=size=1280x720:rate=30' -f lavfi -i 'sine=frequency=440:sample_rate=48000' -t 75 -c:v libx264 -preset ultrafast -b:v 4M -c:a aac -b:a 192k -movflags +faststart synthetic-source.mp4
ffmpeg -hide_banner -loglevel error -n -i synthetic-source.mp4 -map 0:v:0 -map 0:a:0 -vf "scale=w='min(1280,iw)':h='min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,fps=30" -c:v libx264 -preset fast -pix_fmt yuv420p -b:v 1500k -maxrate 1600k -bufsize 3200k -c:a copy -map_metadata -1 -map_chapters -1 -movflags +faststart synthetic-compressed.mp4
ffprobe -v error -show_entries format=size,duration:stream=codec_name,codec_type,width,height,bit_rate -of json synthetic-compressed.mp4
ffmpeg -v error -i synthetic-source.mp4 -map 0:a:0 -c:a copy -f hash -hash sha256 -
ffmpeg -v error -i synthetic-compressed.mp4 -map 0:a:0 -c:a copy -f hash -hash sha256 -
ffmpeg -v error -i synthetic-compressed.mp4 -f null -
```

Observed source 39003859 bytes; output 15560719 bytes, duration 75.000000 s before/after, 1280x720 H.264/AAC, audio bitrate 152026 both, encoded audio stream SHA256 identical: 6e88f0280efb638ddf5f31ece922c8f227257afb1c90cc39c1f1a55d05412ba5. Full output decode exited 0. This synthetic tone is not a singing-quality subjective test. Output size varies with input. For a real video, validate duration, codec, orientation, audio presence, byte size and full decode; if over 20MB do not truncate, retry video-only encoding or offer link fallback. Copy compatible audio only; do not add effects or change speed. iOS HEVC, portrait videos, incompatible audio and mobile memory remain untested.

## Isolated browser compression
The existing new-member registration form prepares media in a dedicated WebCodecs worker when the disposable Worker has `LOCAL_DEMO_COMPRESSION_ENABLED=true`. It previews the prepared file before upload, keeps valid original files, and passes compliant AAC through without re-encoding. The existing FFmpeg inspector remains authoritative. The local TEST D1 limit is 20 MB per file, five active slots and 100 MB per member, and a 10 GB local pool. The real Golden account's available storage and 3 GB reserve still require OAuth verification.

Run the ordinary `pnpm build` first, then `node scripts/build-local-demo-compression.mjs` to add the isolated worker asset. Run `node scripts/demo-media-draft-test.mjs <Wrangler dependencies directory>` with the existing FFmpeg fixture variables, plus `GHV_MEDIA_OVERSIZE` for a large synthetic video and `GHV_MEDIA_EVIDENCE` for the local evidence directory. The harness uses Edge with a 390 px touch viewport. An interrupted upload can resume in the same tab. Reselecting the original after a reload can produce a different encoded file, in which case the existing checksum guard asks the user to cancel that attempt and start again. The local test does not verify actual device memory, battery use, or on-device HEVC support.

## Next acceptance gates
1. Account owner enables Drive API, creates Desktop OAuth client, adds Golden test user and signs in using official Google page. Use local client JSON, never upload it to repo. Run helper with explicit GHV_DRIVE_POC_CONFIRM=SYNTHETIC_ONLY; no production intake.
2. Verify actual account email, quota, private synthetic upload/readback, SHA256, and actual permission isolation. POC retains test folder for inspection; explicit cleanup later.
3. Implement server-side quota reservation against 10GB provisional pool, 3GB account reserve, 20MB per file and 5 per entrant, atomic D1 checks, cleanup and private retrieval. The existing POC checks account quota only; it does not implement production concurrency or pool accounting.
4. Test phone-side compression feasibility on Android/iPhone and fallback. Desktop FFmpeg proof is evidence, not mobile feature. No production direct upload until cloud media inspection, authorization, recovery, and deployment accepted.
5. Keep external URL submission available; do not modify existing #227 or #228 unless agreed release scope. No need to repeat full core implementation or trigger Codex reviews while its quota is limited.
