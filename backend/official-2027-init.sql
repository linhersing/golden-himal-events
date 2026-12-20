-- Run manually ONLY on a fresh, fully provisioned official D1 database.
-- No TEST accounts, credentials, sessions, entries or scores should be imported.
CREATE TABLE ghv_official_season (season TEXT PRIMARY KEY CHECK(season='2027-01'));
INSERT INTO ghv_official_season(season)
SELECT '2027-01' WHERE NOT EXISTS(SELECT 1 FROM e2e_accounts)
 AND NOT EXISTS(SELECT 1 FROM e2e_applications)
 AND NOT EXISTS(SELECT 1 FROM e2e_sessions)
 AND NOT EXISTS(SELECT 1 FROM e2e_email_challenges);
