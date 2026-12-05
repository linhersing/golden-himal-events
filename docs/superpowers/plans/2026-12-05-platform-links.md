# Multi-platform video links

Goal: publish a clear link-only singer flow, preserving private phone-upload work in PR227.

Base: PR225 f570980, including the existing trilingual four-platform guidance. Branch codex/platform-links-20261205. No new D1 fields, migrations, media subscriptions, intake/role changes or server URL fetching.

- [x] Add tested platform recognition, concise trilingual platform selection/help and a safe original-link test action for each existing Demo URL, including edit/add slots. Preserve arbitrary safe HTTPS legacy links and exact saved URLs.
- [x] Verify syntax/auth boundaries and 1–5 mixed links with disposable workerd/D1; verify mobile, desktop and three languages. External playback is a separate observation, never inferred from valid syntax.
- [ ] Review, commit/PR and required CI once stable. Check actual Cloudflare access and the current version/restore point before publication. Avoid the trusted main-branch database provisioning build for a static-only release.
- [ ] Confirm official-domain assets/flow and append versions, tests, external-provider limits and unresolved items to existing Drive masters.

Native managed worktree creation did not return; request cell was terminated. Existing clean isolated worktree was reused on a distinct branch; PR227 and its commits are preserved.

Validation: 354 Node tests (353 pass, one existing platform skip), 18 focused browser tests, real local workerd/D1 five-source insert/readback/approval/authorization and 320/1280px checks passed. Source/dist privacy scans and independent review passed. Read-only build preflight verified with native SQLite fixture, including SQL batch/file/other-binding rejection. Live publication is pending.
