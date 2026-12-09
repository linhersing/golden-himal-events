-- TEST only. A persistent lock prevents overlapping or uncertain Sheets writes.
CREATE TABLE IF NOT EXISTS e2e_reviewer_sheet_writer (
 id INTEGER PRIMARY KEY CHECK (id=1),
 token TEXT NOT NULL,
 locked_at INTEGER NOT NULL
);
