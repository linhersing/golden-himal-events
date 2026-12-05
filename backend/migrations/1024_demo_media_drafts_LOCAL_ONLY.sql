-- Isolated TEST only. Preserve existing media, song and score rows.
CREATE TABLE e2e_demo_media_drafts (
 id TEXT PRIMARY KEY,
 account_id TEXT NOT NULL REFERENCES e2e_accounts(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
);
CREATE INDEX e2e_demo_media_drafts_owner ON e2e_demo_media_drafts(account_id,expires_at);
ALTER TABLE e2e_demo_media_attachments RENAME TO e2e_demo_media_attachments_old;
ALTER TABLE e2e_demo_media_chunks RENAME TO e2e_demo_media_chunks_old;
ALTER TABLE e2e_demo_media_intents RENAME TO e2e_demo_media_intents_old;
DROP INDEX e2e_demo_media_owner;
CREATE TABLE IF NOT EXISTS e2e_demo_media_intents (
 id TEXT PRIMARY KEY,
 account_id TEXT NOT NULL REFERENCES e2e_accounts(id) ON DELETE CASCADE,
 application_id TEXT NOT NULL,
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
 created_at INTEGER NOT NULL,
 draft_duration_seconds REAL CHECK(draft_duration_seconds BETWEEN 60 AND 90)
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
INSERT INTO e2e_demo_media_intents SELECT *,NULL FROM e2e_demo_media_intents_old;
INSERT INTO e2e_demo_media_chunks SELECT * FROM e2e_demo_media_chunks_old;
INSERT INTO e2e_demo_media_attachments SELECT * FROM e2e_demo_media_attachments_old;
DROP TABLE e2e_demo_media_attachments_old;
DROP TABLE e2e_demo_media_chunks_old;
DROP TABLE e2e_demo_media_intents_old;
CREATE TRIGGER e2e_demo_media_target_owner BEFORE INSERT ON e2e_demo_media_intents
WHEN NOT EXISTS(SELECT 1 FROM e2e_applications WHERE id=NEW.application_id AND account_id=NEW.account_id)
 AND NOT EXISTS(SELECT 1 FROM e2e_demo_media_drafts WHERE id=NEW.application_id AND account_id=NEW.account_id)
BEGIN SELECT RAISE(ABORT,'invalid_media_target'); END;
CREATE TRIGGER e2e_demo_media_application_delete AFTER DELETE ON e2e_applications
BEGIN
 DELETE FROM e2e_demo_media_attachments WHERE application_id=OLD.id;
 DELETE FROM e2e_demo_media_intents WHERE application_id=OLD.id;
 DELETE FROM e2e_demo_media_drafts WHERE id=OLD.id;
END;
