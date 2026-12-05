# Local private Demo media implementation plan

> **For agentic workers:** Use superpowers:subagent-driven-development task by task. Preserve PR225 and PR226.

**Goal:** Actual resumable private video uploads for existing TEST registration song slots, with server media inspection and authorized staff playback.

**Architecture:** Reuse existing applications and five-song rows. A local-only migration adds intents, chunk receipts, attachments and an audit ledger, never a second application or song table. Default-off routes require loopback, a private local R2 binding and an independent inspector service. Existing URL submissions are retained as fallbacks.

**Tech stack:** Workers/workerd, D1/SQLite, Miniflare R2, browser XHR, Node and FFmpeg for isolated inspection.

**Spec:** User request 2026-12-04; PR225 f570980 and PR226 85f30b4; current 00_MASTER and 00_AI_BRIDGE.

## Constraints and scope rulings

- No paid service, card, production migration, official intake change or deployment.
- Only an existing editable January 2027 Demo registration and its existing slots 1–5 can receive media. File-only registration before a registration exists is a separate remaining integration gap; no fabricated link is saved.
- MP4/MOV, max 100,000,000 bytes and 60–90 seconds are local TEST policy limits, not newly approved public competition rules.
- Session/role/ownership, protected state, withdrawal, version and approval guards are derived server-side and repeated when committing.
- Retain final_only judging policy by default; no new early-stage review grant.
- Inspector validates actual bytes and decode; this is not a claim of production antivirus protection.

## API contract

Authenticated same-origin `/api/e2e/demo-media/` routes, GET list?application_id=ID and status?id=ID; POST intents JSON `{application_id,slot,expectedVersion,bytes,contentType}`; POST chunk?id=ID&index=N with binary body max 1MiB and exact expected length; POST complete/cancel JSON `{id}`. GET play?id=ID supports Range. Configured list returns `{ok,enabled,application_id,version,editable,chunkBytes,maxBytes,slots:[{position,song_title,original_artist,song_language,has_upload,play_url,intent_id}]}`. Intent/status returns `{ok,id,status,chunkBytes,bytes,received:[indices],expires_at}`. Unknown/unauthorized IDs never expose object keys. POST intents returns the same status shape. Other domain / missing binding / missing flag fails closed.

## Tasks

- [x] Storage: red tests for missing API; additive local migration; chunk upload/resume, actual assembly and inspection, transactional attach, audit and private Range playback.
- [x] Inspector: actual generated valid/corrupt/short files, full decode and independent duration/container/size checks, isolated service binding.
- [x] UI: existing member work list upload control with progress/pause/retry/reselect resume; organizer per-song private player; minimal mobile presentation and browser tests.
- [x] Verify: fictional accounts only; sixth slot, ownership, stale approval, repeated requests, malformed bytes, expiry, default-off, final_only isolation, browser reload/readback and desktop/mobile checks. Process-restart persistence is explicitly not accepted.
- [ ] Review and delivery: whole-branch review, full existing regression, commit and draft integration PR, append evidence and remaining gaps to both existing Drive documents.

## Ledger

- Setup: isolated branch codex/local-demo-media-20261204 incorporates both existing draft PR heads. Production branch unchanged. No source implementation has been overwritten.
- Reviews: two backend security passes plus whole-branch review; stream failures, transient inspection outages, stale cleanup, legacy save cascades, expired quota and late cancellation writes fixed with regression tests. H.264/AAC restriction added after a real unsupported-codec red test.
- Local verification: 374/375 unit cases passed (one existing Windows skip); 251 browser cases passed with two workers; 15 upload UI cases passed after final text change; actual Chrome + workerd MP4/MOV resume and private playback passed. Full evidence and scope gaps: docs/local-demo-media-handoff-20261204.md.
