-- LOCAL Miniflare only. Never included in production provisioning.
-- Existing application/song rows and their links are intentionally untouched.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS e2e_demo_media_intents (
 id TEXT PRIMARY KEY,
 account_id TEXT NOT NULL REFERENCES e2e_accounts(id) ON DELETE CASCADE,
 application_id TEXT NOT NULL REFERENCES e2e_applications(id) ON DELETE CASCADE,
 slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 5),
 expected_version INTEGER NOT NULL,
 song_version INTEGER NOT NULL,
 object_key TEXT NOT NULL UNIQUE,
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 100000000),
 content_type TEXT NOT NULL CHECK(content_type IN ('video/mp4','video/quicktime')),
 expires_at INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('pending','checking','ready','cancelled','rejected')),
 lease_token TEXT,
 lease_until INTEGER,
 storage_cleared INTEGER NOT NULL DEFAULT 0 CHECK(storage_cleared IN (0,1)),
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS e2e_demo_media_owner ON e2e_demo_media_intents(account_id,status,expires_at);
CREATE TABLE IF NOT EXISTS e2e_demo_media_chunks (
 intent_id TEXT NOT NULL REFERENCES e2e_demo_media_intents(id) ON DELETE CASCADE,
 chunk_index INTEGER NOT NULL CHECK(chunk_index BETWEEN 0 AND 95),
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 1048576),
 digest TEXT NOT NULL CHECK(length(digest)=64),
 object_key TEXT NOT NULL UNIQUE,
 PRIMARY KEY(intent_id,chunk_index)
);
CREATE TABLE IF NOT EXISTS e2e_demo_media_attachments (
 application_id TEXT NOT NULL,
 slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 5),
 intent_id TEXT NOT NULL UNIQUE REFERENCES e2e_demo_media_intents(id),
 song_version INTEGER NOT NULL,
 duration_seconds REAL NOT NULL CHECK(duration_seconds BETWEEN 60 AND 90),
 attached_at INTEGER NOT NULL,
 PRIMARY KEY(application_id,slot),
 FOREIGN KEY(application_id,slot) REFERENCES e2e_demo_2027_videos(application_id,position) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS e2e_demo_media_audit (
 id TEXT PRIMARY KEY,
 actor_id TEXT NOT NULL,
 application_id TEXT,
 intent_id TEXT,
 action TEXT NOT NULL,
 result TEXT NOT NULL,
 occurred_at INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS e2e_demo_media_audit_no_update BEFORE UPDATE ON e2e_demo_media_audit
BEGIN SELECT RAISE(ABORT,'media_audit_append_only'); END;
CREATE TRIGGER IF NOT EXISTS e2e_demo_media_audit_no_delete BEFORE DELETE ON e2e_demo_media_audit
BEGIN SELECT RAISE(ABORT,'media_audit_append_only'); END;
