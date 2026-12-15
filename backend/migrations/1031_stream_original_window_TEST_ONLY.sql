-- Apply as one D1 migration. Preserve submissions, foreign keys and all slot indexes.
ALTER TABLE e2e_stream_receipts_v2_test RENAME TO old_stream_receipts_1031;
ALTER TABLE e2e_stream_sources_v2_test RENAME TO old_stream_sources_1031;
DROP INDEX e2e_stream_v2_slot_test;
DROP INDEX e2e_stream_v2_pending_test;
DROP INDEX e2e_stream_v2_owner_test;
CREATE TABLE IF NOT EXISTS e2e_stream_sources_v2_test (
 id TEXT PRIMARY KEY NOT NULL,
 account_id TEXT NOT NULL,
 round_code TEXT NOT NULL CHECK(round_code='2027-01'),
 position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 5),
 request_key TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 next_check_at INTEGER NOT NULL DEFAULT 0,
 original_bytes INTEGER NOT NULL CHECK(original_bytes BETWEEN 1 AND 1000000000),
 format_hint TEXT NOT NULL,
 reserved_seconds INTEGER NOT NULL CHECK(reserved_seconds=390),
 state TEXT NOT NULL CHECK(state IN ('source_provisioning','source_issued','source_ambiguous','source_ready','clip_provisioning','clip_issued','clip_ambiguous','ready','invalid','deleted')),
 source_uid TEXT UNIQUE,
 clip_uid TEXT UNIQUE,
 source_seconds REAL,
 clip_start INTEGER,
 clip_end INTEGER,
 final_seconds REAL,
 CHECK(source_uid IS NULL OR length(source_uid)=32),
 CHECK(clip_uid IS NULL OR (length(clip_uid)=32 AND clip_uid!=source_uid)),
 CHECK(state NOT IN ('source_issued','source_ready','clip_provisioning','clip_issued','clip_ambiguous','ready') OR source_uid IS NOT NULL),
 CHECK(state NOT IN ('clip_provisioning','clip_issued','clip_ambiguous') OR (source_seconds IS NOT NULL AND source_seconds>90 AND source_seconds<=300 AND clip_start IS NOT NULL AND clip_end IS NOT NULL AND clip_start>=0 AND clip_end<=source_seconds AND clip_end-clip_start BETWEEN 60 AND 90)),
 CHECK(state!='clip_issued' OR clip_uid IS NOT NULL),
 CHECK(state!='ready' OR (final_seconds IS NOT NULL AND final_seconds BETWEEN 50 AND 100 AND source_seconds IS NOT NULL AND source_seconds BETWEEN 50 AND 300 AND ((source_seconds<=100 AND clip_uid IS NULL AND final_seconds=source_seconds) OR (source_seconds>90 AND final_seconds BETWEEN 60 AND 90 AND clip_uid IS NOT NULL AND clip_start IS NOT NULL AND clip_end IS NOT NULL AND clip_start>=0 AND clip_end<=source_seconds AND clip_end-clip_start BETWEEN 60 AND 90)))),
 UNIQUE(account_id,request_key)
);
CREATE UNIQUE INDEX IF NOT EXISTS e2e_stream_v2_slot_test ON e2e_stream_sources_v2_test(account_id,round_code,position) WHERE state!='deleted';
CREATE UNIQUE INDEX IF NOT EXISTS e2e_stream_v2_pending_test ON e2e_stream_sources_v2_test(account_id) WHERE state NOT IN ('ready','deleted');
CREATE INDEX IF NOT EXISTS e2e_stream_v2_owner_test ON e2e_stream_sources_v2_test(account_id,created_at);
CREATE TABLE IF NOT EXISTS e2e_stream_receipts_v2_test (
 application_id TEXT NOT NULL,
 position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 5),
 source_id TEXT NOT NULL UNIQUE REFERENCES e2e_stream_sources_v2_test(id),
 account_id TEXT NOT NULL,
 round_code TEXT NOT NULL CHECK(round_code='2027-01'),
 PRIMARY KEY(application_id,position)
);
INSERT INTO e2e_stream_sources_v2_test SELECT * FROM old_stream_sources_1031;
INSERT INTO e2e_stream_receipts_v2_test SELECT * FROM old_stream_receipts_1031;
DROP TABLE old_stream_receipts_1031;
DROP TABLE old_stream_sources_1031;
