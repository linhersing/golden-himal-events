# Staff export and simultaneous review

User scope, December 1: download detailed contestant data as a normal file, clarify approval/correction email delivery, and prevent conflicting organizers from overwriting the same entry. Public entry and final acceptance use https://goldenhimalpalace.com/backoffice only.

## Changes

- The existing download is a standard OOXML `.xlsx` with the Excel MIME type. Its application icon is selected by the local operating system. No website can require Excel to be installed or change that association for every recipient.
- Keep Excel and add an independent, self-contained `.html` download for browser reading and printing/PDF. Both use the existing full active-entry query and role-scoped fields, including the five canonical Demo records. No new data store. Existing export caps, authorization, same-origin POST, masked audit and no-store remain. HTML escapes user content, permits only HTTPS links, and blocks executable or automatically loaded remote content.
- Display the current user's verified staff email and active role. This is not an online-presence list. Other staff remain free to sign in concurrently.
- Organizer review snapshots include `review_revision`. With existing staff administration enabled, approval and correction requests require `expected_review_revision`; missing/invalid snapshots return 428, stale snapshots return 409. Read the current organizer queue before trying again. Existing member/reviewer authorization checks still apply.
- The snapshot comparison is part of the INSERT. Its state change, monotonic application timestamp, and append-only staff audit commit in one D1 batch, using existing tables. A stale administration edit/disable is therefore rejected as well. A batch/audit failure rolls back all three writes. The UI reloads the current entry after conflict and never retries the old decision automatically. A removed/disabled entry returns to the refreshed roster.
- Scores, Demo records and adjudication rules do not change. An existing approval is not overwritten by a second organizer's conflicting action. Staff must discuss disagreements and explicitly review the latest state; the system does not invent a majority-vote policy.

## Email gap: still open

Approval and the 48-hour correction operation currently do not send email. No completed rejection-notification pipeline was found. The correction period starts at the server-recorded organizer confirmation time. The UI now explicitly warns that organizers must notify contestants themselves, and asks them to confirm notification before starting the timer. This is a manual acknowledgement, not proof of receipt.

Automatic approval/correction/rejection email remains unfinished. Completion needs a verified recipient route, durable delivery state, retries/idempotency, failure/bounce visibility and actual delivery evidence. Do not claim provider acceptance or an on-screen status proves receipt. No real mail is sent in this change.

## Verification and release boundaries

- Regression-first tests: HTML format/full-field export/injection/roles; two organizers on the same and different records; stale edit/disable after review; missing snapshot; atomic rollback; own staff identity; mobile conflict refresh and removed-entry navigation.
- `node --test tests/*.test.mjs` and targeted Edge browser suites.
- `node scripts/staff-review-export-isolated-test.mjs <runtime-tools> <evidence-dir>` runs real local workerd/D1 and two separate Edge sessions. It races approval against correction, expects 200/409, verifies one review audit, rereads all five works, validates XLSX/HTML and denied reviewer access, and preserves existing fixture works. All data is fictional and outbound service access is denied.
- Existing December/five-Demo acceptance scripts now read a fresh review snapshot before review mutations.
- No new migrations or flags. Real registration, payments, voting and real qualification uploads remain unchanged. Local tests are development evidence; verify the deployed SHA and assets on the official domain before calling this published.

Continue appending results and remaining gaps to the existing Google Drive `00_MASTER` and `00_AI_BRIDGE`; preserve failed and successful test history.
