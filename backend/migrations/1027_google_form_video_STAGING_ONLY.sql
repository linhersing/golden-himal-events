-- TEST only. Existing registration and media rows are left intact.
CREATE TABLE IF NOT EXISTS e2e_google_form_videos (
  account_id TEXT NOT NULL REFERENCES e2e_accounts(id) ON DELETE CASCADE,
  round_code TEXT NOT NULL,
  position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 5),
  code TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  next_check_at INTEGER NOT NULL DEFAULT 0,
  form_response_id TEXT UNIQUE,
  drive_file_id TEXT UNIQUE,
  application_id TEXT REFERENCES e2e_applications(id) ON DELETE CASCADE,
  PRIMARY KEY (account_id, round_code, position),
  UNIQUE (application_id, position)
);
