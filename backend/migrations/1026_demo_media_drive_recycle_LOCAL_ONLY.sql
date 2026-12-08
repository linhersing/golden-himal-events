-- Disposable TEST only. Keep Drive cleanup tasks across application and account deletion.
CREATE TABLE e2e_demo_media_drive_recycle (
 intent_id TEXT PRIMARY KEY,
 application_id TEXT NOT NULL,
 account_id TEXT NOT NULL,
 drive_file_id TEXT NOT NULL UNIQUE,
 drive_folder_id TEXT NOT NULL,
 bytes INTEGER NOT NULL,
 content_type TEXT NOT NULL,
 next_attempt_at INTEGER NOT NULL,
 completed_at INTEGER
);
CREATE INDEX e2e_demo_media_drive_recycle_pending
 ON e2e_demo_media_drive_recycle(next_attempt_at) WHERE completed_at IS NULL;

CREATE TRIGGER e2e_demo_drive_application_withdrawn
 AFTER UPDATE OF status ON e2e_applications
 WHEN NEW.status='withdrawn' AND OLD.status<>'withdrawn'
 BEGIN
  INSERT OR IGNORE INTO e2e_demo_media_drive_recycle
   (intent_id,application_id,account_id,drive_file_id,drive_folder_id,bytes,content_type,next_attempt_at)
   SELECT id,application_id,account_id,drive_file_id,drive_folder_id,bytes,content_type,
    MAX(unixepoch()*1000,COALESCE(lease_until+30000,0))
   FROM e2e_demo_media_intents WHERE application_id=NEW.id AND drive_file_id IS NOT NULL;
 END;

CREATE TRIGGER e2e_demo_drive_account_closed
 AFTER UPDATE OF verified_at ON e2e_accounts
 WHEN NEW.role='member' AND OLD.verified_at IS NOT NULL AND NEW.verified_at IS NULL
 BEGIN
  INSERT OR IGNORE INTO e2e_demo_media_drive_recycle
   (intent_id,application_id,account_id,drive_file_id,drive_folder_id,bytes,content_type,next_attempt_at)
   SELECT id,application_id,account_id,drive_file_id,drive_folder_id,bytes,content_type,
    MAX(unixepoch()*1000,COALESCE(lease_until+30000,0))
   FROM e2e_demo_media_intents WHERE account_id=NEW.id AND drive_file_id IS NOT NULL;
 END;

CREATE TRIGGER e2e_demo_drive_intent_removed
 BEFORE DELETE ON e2e_demo_media_intents
 WHEN OLD.drive_file_id IS NOT NULL
 BEGIN
  INSERT OR IGNORE INTO e2e_demo_media_drive_recycle
   (intent_id,application_id,account_id,drive_file_id,drive_folder_id,bytes,content_type,next_attempt_at)
   VALUES(OLD.id,OLD.application_id,OLD.account_id,OLD.drive_file_id,OLD.drive_folder_id,
    OLD.bytes,OLD.content_type,MAX(unixepoch()*1000,COALESCE(OLD.lease_until+30000,0)));
 END;
