-- Disposable TEST only. Reserve a private Drive file ID before exporting an inspected object.
ALTER TABLE e2e_demo_media_intents ADD COLUMN drive_file_id TEXT;
ALTER TABLE e2e_demo_media_intents ADD COLUMN drive_folder_id TEXT;
CREATE UNIQUE INDEX e2e_demo_media_drive_file_id ON e2e_demo_media_intents(drive_file_id) WHERE drive_file_id IS NOT NULL;
