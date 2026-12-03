-- Optional anonymous site statistics. Additive; no registration data is read.
CREATE TABLE IF NOT EXISTS ghv_site_traffic_totals (
 id INTEGER PRIMARY KEY CHECK(id=1), total INTEGER NOT NULL DEFAULT 0 CHECK(total>=0), since INTEGER NOT NULL
);
INSERT OR IGNORE INTO ghv_site_traffic_totals(id,total,since) VALUES(1,0,unixepoch());
CREATE TABLE IF NOT EXISTS ghv_site_traffic_daily (
 day TEXT PRIMARY KEY, visits INTEGER NOT NULL CHECK(visits>=0)
);
CREATE TABLE IF NOT EXISTS ghv_site_traffic_sessions (
 id_hash TEXT PRIMARY KEY, source_hash TEXT NOT NULL, started_at INTEGER NOT NULL,
 last_seen_at INTEGER NOT NULL, day TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ghv_site_traffic_online ON ghv_site_traffic_sessions(last_seen_at);
CREATE INDEX IF NOT EXISTS ghv_site_traffic_source ON ghv_site_traffic_sessions(source_hash,started_at);
CREATE TRIGGER IF NOT EXISTS ghv_site_traffic_new AFTER INSERT ON ghv_site_traffic_sessions
BEGIN
 UPDATE ghv_site_traffic_totals SET total=total+1 WHERE id=1;
 INSERT INTO ghv_site_traffic_daily(day,visits) VALUES(NEW.day,1)
 ON CONFLICT(day) DO UPDATE SET visits=visits+1;
END;
CREATE TRIGGER IF NOT EXISTS ghv_site_traffic_return AFTER UPDATE ON ghv_site_traffic_sessions
WHEN NEW.started_at<>OLD.started_at
BEGIN
 UPDATE ghv_site_traffic_totals SET total=total+1 WHERE id=1;
 INSERT INTO ghv_site_traffic_daily(day,visits) VALUES(NEW.day,1)
 ON CONFLICT(day) DO UPDATE SET visits=visits+1;
END;
