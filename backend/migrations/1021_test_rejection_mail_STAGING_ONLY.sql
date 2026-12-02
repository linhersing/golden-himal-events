-- TEST only. Keep the existing approval/correction queue and its history intact.
CREATE TABLE IF NOT EXISTS e2e_test_rejection_mail (
 application_id TEXT PRIMARY KEY REFERENCES e2e_applications(id) ON DELETE CASCADE,
 locale TEXT NOT NULL CHECK(locale IN ('zh','en','ne')),
 queued_at INTEGER NOT NULL,
 next_attempt_at INTEGER NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5),
 status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','accepted','unavailable','failed','expired')),
 provider_id TEXT
);
CREATE INDEX IF NOT EXISTS e2e_test_rejection_mail_pending ON e2e_test_rejection_mail(next_attempt_at) WHERE status='queued';
