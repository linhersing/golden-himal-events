-- Isolated TEST only; do not include in automatic production migrations.
CREATE TABLE IF NOT EXISTS e2e_stream_intents_test (
 id TEXT PRIMARY KEY NOT NULL, account_id TEXT NOT NULL,
 round_code TEXT NOT NULL CHECK(round_code IN ('2027-01','2027-04')),
 position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 5),
 created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
 next_check_at INTEGER NOT NULL DEFAULT 0,
 state TEXT NOT NULL CHECK(state IN ('provisioning','issued','ambiguous','invalid','ready','deleted')),
 reserved_seconds INTEGER NOT NULL CHECK(reserved_seconds=90),
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 100000000),
 mime TEXT NOT NULL CHECK(mime IN ('video/mp4','video/quicktime')),
 uid TEXT UNIQUE, duration_seconds REAL,
 CHECK(state NOT IN ('issued','ready','invalid') OR uid IS NOT NULL),
 CHECK(state!='ready' OR (duration_seconds IS NOT NULL AND duration_seconds>=60 AND duration_seconds<=90))
);
CREATE UNIQUE INDEX IF NOT EXISTS e2e_stream_slot_test ON e2e_stream_intents_test(account_id,round_code,position) WHERE state!='deleted';
CREATE UNIQUE INDEX IF NOT EXISTS e2e_stream_pending_test ON e2e_stream_intents_test(account_id) WHERE state IN ('provisioning','issued','ambiguous','invalid');
CREATE INDEX IF NOT EXISTS e2e_stream_intent_owner_test ON e2e_stream_intents_test(account_id,created_at);

-- Bind a verified receipt exactly once. Application write and receipt INSERT must be
-- in the same D1 batch; failed SELECT must violate NOT NULL and roll back the batch.
CREATE TABLE IF NOT EXISTS e2e_stream_receipts_test (
 application_id TEXT NOT NULL,
 position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 5),
 intent_id TEXT NOT NULL UNIQUE REFERENCES e2e_stream_intents_test(id),
 account_id TEXT NOT NULL,
 round_code TEXT NOT NULL,
 PRIMARY KEY(application_id,position)
);
