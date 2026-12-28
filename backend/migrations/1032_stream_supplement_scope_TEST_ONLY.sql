-- Preserve all existing sources and receipts. Each supplement gets its own
-- upload slots, so a replacement can be verified before it supersedes a receipt.
ALTER TABLE e2e_stream_sources_v2_test ADD COLUMN supplement_application_id TEXT;
CREATE UNIQUE INDEX e2e_stream_v2_supplement_slot_test
 ON e2e_stream_sources_v2_test(account_id,supplement_application_id,position)
 WHERE state!='deleted' AND supplement_application_id IS NOT NULL;
DROP INDEX e2e_stream_v2_slot_test;
CREATE UNIQUE INDEX e2e_stream_v2_slot_test
 ON e2e_stream_sources_v2_test(account_id,round_code,position)
 WHERE state!='deleted' AND supplement_application_id IS NULL;
