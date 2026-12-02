-- Additive TEST-only notification storage. Existing approvals and requests
-- are intentionally left alone. No raw mailbox address is written here.
CREATE TABLE IF NOT EXISTS e2e_member_mailboxes (
 account_id TEXT PRIMARY KEY REFERENCES e2e_accounts(id) ON DELETE CASCADE,
 address_ciphertext TEXT NOT NULL,
 locale TEXT NOT NULL CHECK(locale IN ('zh','en','ne'))
);
CREATE TABLE IF NOT EXISTS e2e_member_review_mail (
 application_id TEXT NOT NULL REFERENCES e2e_applications(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('approved','supplement')),
 locale TEXT NOT NULL CHECK(locale IN ('zh','en','ne')),
 queued_at INTEGER NOT NULL,
 deadline INTEGER,
 next_attempt_at INTEGER NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5),
 status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','accepted','unavailable','failed','expired')),
 provider_id TEXT,
 PRIMARY KEY(application_id,kind)
);
CREATE INDEX IF NOT EXISTS e2e_member_review_mail_pending ON e2e_member_review_mail(next_attempt_at) WHERE status='queued';
CREATE TRIGGER IF NOT EXISTS e2e_clear_retired_member_mailbox AFTER UPDATE OF verified_at ON e2e_accounts
WHEN NEW.verified_at IS NULL
BEGIN
 DELETE FROM e2e_member_mailboxes WHERE account_id=NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS e2e_approved_member_mail AFTER INSERT ON e2e_test_application_approvals
BEGIN
 INSERT INTO e2e_member_review_mail(application_id,kind,locale,queued_at,next_attempt_at)
 SELECT p.id,'approved',COALESCE(m.locale,'en'),NEW.approved_at,NEW.approved_at
 FROM e2e_applications p LEFT JOIN e2e_member_mailboxes m ON m.account_id=p.account_id WHERE p.id=NEW.application_id
 ON CONFLICT(application_id,kind) DO NOTHING;
END;
CREATE TRIGGER IF NOT EXISTS e2e_supplement_member_mail AFTER INSERT ON e2e_test_video_supplements
BEGIN
 INSERT INTO e2e_member_review_mail(application_id,kind,locale,queued_at,next_attempt_at,deadline)
 SELECT p.id,'supplement',COALESCE(m.locale,'en'),NEW.requested_at,NEW.requested_at,NEW.requested_at+172800
 FROM e2e_applications p LEFT JOIN e2e_member_mailboxes m ON m.account_id=p.account_id WHERE p.id=NEW.application_id
 ON CONFLICT(application_id,kind) DO NOTHING;
END;
