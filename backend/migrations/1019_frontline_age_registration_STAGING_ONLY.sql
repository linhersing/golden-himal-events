-- Add the new age eligibility rule without rewriting earlier entries.
CREATE TABLE IF NOT EXISTS e2e_frontline_age_registration (
 application_id TEXT PRIMARY KEY NOT NULL REFERENCES e2e_applications(id) ON DELETE CASCADE,
 competition_region TEXT NOT NULL CHECK(competition_region IN ('A','B')),
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS e2e_frontline_age_region ON e2e_frontline_age_registration(competition_region);

CREATE VIEW IF NOT EXISTS e2e_frontline_registration_all AS
 SELECT application_id,competition_region,eligibility_basis,created_at FROM e2e_frontline_2027_registration
 UNION ALL
 SELECT application_id,competition_region,'age_18' AS eligibility_basis,created_at FROM e2e_frontline_age_registration;

CREATE TRIGGER IF NOT EXISTS e2e_frontline_age_region_guard
BEFORE INSERT ON e2e_frontline_age_registration
BEGIN
 SELECT RAISE(ABORT,'competition_region_locked') WHERE EXISTS(
  SELECT 1 FROM e2e_frontline_registration_all f
  JOIN e2e_applications existing ON existing.id=f.application_id
  JOIN e2e_applications entrant ON entrant.id=NEW.application_id
  WHERE existing.account_id=entrant.account_id AND f.competition_region<>NEW.competition_region
 );
END;

CREATE TRIGGER IF NOT EXISTS e2e_frontline_legacy_age_region_guard
BEFORE INSERT ON e2e_frontline_2027_registration
BEGIN
 SELECT RAISE(ABORT,'competition_region_locked') WHERE EXISTS(
  SELECT 1 FROM e2e_frontline_age_registration f
  JOIN e2e_applications existing ON existing.id=f.application_id
  JOIN e2e_applications entrant ON entrant.id=NEW.application_id
  WHERE existing.account_id=entrant.account_id AND f.competition_region<>NEW.competition_region
 );
END;
