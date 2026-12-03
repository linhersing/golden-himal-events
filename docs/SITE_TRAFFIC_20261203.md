# Site visits and online estimate

User request: a small count at the bottom of the official site, optionally with organizer details. Official site: https://goldenhimalpalace.com/ . Base: b698237, preserving the December 2 mail changes. No merge of the unrelated pending export PR.

## Design and implementation plan

1. Count anonymous browser visits, not verified people or registrations. The same session is not added again on refresh/navigation. A session becomes a new visit after 30 minutes without activity. Online means a visible page sent activity in the last 5 minutes; refresh activity every 2 minutes. Test use on the official domain is included. Separate browser profiles/devices can count separately.
2. Show cumulative visits and approximate online sessions in a quiet footer in Chinese, English and Nepali. Organizer-only details include today (Nepal time), seven daily totals and the start date. No new menus or changes to registration/review flows.
3. Use three small, separate metrics tables in the existing E2E_DB: totals, daily aggregates and expiring sessions. Do not duplicate entrant data or read it for analytics. Hash the random browser session ID. Use a daily keyed source digest for bounded anti-abuse checks; never store raw IP, email, user-agent or page URLs. Clean session/source records after 24 hours without activity in bounded scheduled batches; retain only aggregate totals/history.
4. Public same-origin activity POST accepts a bounded UUID-only payload. Deduplicate and increment counters atomically using SQLite triggers; throttle repeated heartbeats and limit new sessions per source. Public GET returns counts only. Shared edge summaries cache for up to 30 seconds to bound online-row read cost; organizer reads remain uncached. Organizer details retain existing authenticated role checks. Only the configured official origin counts. Known crawler agents are excluded; this remains an estimate, not fraud-proof human verification.
5. Use an additive 1022 migration, disabled by default until the main site's explicit flag is deployed. Missing configuration/schema fails only the optional statistics feature. No runtime DDL. Preserve existing applications, scores, roles, mail, payment/voting/document gates.
6. Test real isolated SQLite/workerd/D1, refresh/multiple tabs, duplicate/concurrent POSTs, 5-minute expiry, 30-minute return, source limits, invalid/foreign payloads, daily boundary and privacy. Check mobile/desktop and all three labels. Review before merge, verify CI, fresh backup/restore point before migration, then verify exact deployed SHA, actual D1 aggregate readback and the official footer.

## Historical data

No prior visitor tracking was found in the repository. Do not seed counts from registrations, page requests, bots, build checks or invented historical tests. Cloudflare HTTP analytics and browser visits have different definitions; do not silently combine them. Display the real start date. Import historical visitor totals only if a verified, compatible source is obtained and its coverage is recorded separately.

Append operation history, tests, failures, deployment state and remaining gaps to the existing Google Drive 00_MASTER and 00_AI_BRIDGE. Keep local tests distinct from official-domain acceptance.

## Verification and release history

December 3: 346 Node passes, one Windows POSIX-only skip; 10 focused browser passes; actual disposable D1/workerd and Edge passed, two browser sessions read back as total2/online2, refresh/navigation deduplicated, 20 applications preserved. Privacy scan passed. Independent review found storage write fallback and unbounded public read cost; both fixed and regression tested. Public counts cache up to30s, per-isolate bounded240 requests/source/minute precedes D1; global D1 new-session cap remains120/source/10min. This is best-effort protection, not a distributed WAF or unique-human proof.

Encrypted-backup run47113728296 failed before export because existing dedicated repository secrets were missing; no ciphertext or restore test was produced. Local wrangler is unauthenticated. Deployment uses the existing trusted build to obtain a fresh D1 Time Travel bookmark before any migration, stopping if unavailable, then applies additive1022 and reads back3 tables/2 triggers plus entrant/score preservation. Do not describe the failed encrypted workflow as successful.
