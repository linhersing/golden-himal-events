-- Non-destructive index refresh: allow multiple ready or flexible-duration (source_ready)
-- slots per account while still permitting at most one in-flight/ambiguous/invalid draft.
DROP INDEX IF EXISTS e2e_stream_v2_pending_test;
CREATE UNIQUE INDEX IF NOT EXISTS e2e_stream_v2_pending_test
ON e2e_stream_sources_v2_test(account_id)
WHERE state NOT IN ('ready','source_ready','deleted');
