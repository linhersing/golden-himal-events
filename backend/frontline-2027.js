/* 2026-11-16 frontline rules / TEST extension only.
 * Keep physical competition region separate from residential province.
 * Preserve legacy records; all new entry writes fail closed when migration is absent.
 */
const REGIONS=['A','B'],ELIGIBILITY=['enrolled','graduated'];

export const agePolicyEnabled=env=>env.STAGING_FRONTLINE_2027_AGE_ENABLED==='true';

// Age is evaluated on the submission date in Nepal. No birth date is stored.
export function maximumBirthDate(now=Date.now()){
 const nepal=new Date(now+(5*60+45)*60_000);
 const year=nepal.getUTCFullYear()-18,month=nepal.getUTCMonth();
 const day=Math.min(nepal.getUTCDate(),new Date(Date.UTC(year,month+1,0)).getUTCDate());
 return new Date(Date.UTC(year,month,day)).toISOString().slice(0,10);
}
export function birthDateError(value,now=Date.now()){
 if(typeof value!=='string'||!/^[1-9][0-9]{3}-\d{2}-\d{2}$/.test(value))return 'birth_date_invalid';
 const date=new Date(value+'T00:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)return 'birth_date_invalid';
 return value<=maximumBirthDate(now)?null:'age_below_18';
}

export function parseFrontline2027(body,{age=false,now=Date.now()}={}){
 if(!age&&body?.frontline_2027!==true)return {entry:null};
 if(body.round_code!=='2027-01')return {error:'frontline_round_unavailable',status:422};
 const competition_region=body.competition_region;
 const eligibility_basis=body.eligibility_basis;
 if(!REGIONS.includes(competition_region))return {error:'invalid_competition_region',status:422};
 if(age){
  const error=birthDateError(body.birth_date,now);
  return error?{error,status:422}:{entry:{competition_region,eligibility_basis:'age_18'}};
 }
 if(!ELIGIBILITY.includes(eligibility_basis))return {error:'invalid_eligibility_basis',status:422};
 // Compatibility guard only; it is NOT the public competition category.
 // All entrants compete together regardless of enrollment/graduation.
 const legacyCategory=eligibility_basis==='enrolled'?'university':'community';
 if(body.category!==legacyCategory)return {error:'legacy_eligibility_mismatch',status:422};
 return {entry:{competition_region,eligibility_basis}};
}

export async function frontlineSource(db){
 const combined=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='view' AND name='e2e_frontline_registration_all'").first();
 return combined?'e2e_frontline_registration_all':'e2e_frontline_2027_registration';
}

export async function legacyAffiliationExpression(db,applicationAlias){
 const source=await frontlineSource(db);
 return source==='e2e_frontline_registration_all'
  ? "NOT EXISTS(SELECT 1 FROM e2e_frontline_registration_all fr WHERE fr.application_id="+applicationAlias+".id AND fr.eligibility_basis='age_18')"
  : '1';
}

export async function frontline2027Ready(db){
 return Boolean(await db.prepare(
  "SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_frontline_2027_registration'"
 ).first());
}

export function insertFrontline2027(db,id,{competition_region,eligibility_basis},now){
 if(eligibility_basis==='age_18')return db.prepare('INSERT INTO e2e_frontline_age_registration(application_id,competition_region,created_at) VALUES(?,?,?)').bind(id,competition_region,now);
 return db.prepare('INSERT INTO e2e_frontline_2027_registration(application_id,competition_region,eligibility_basis,created_at) VALUES(?,?,?,?)')
  .bind(id,competition_region,eligibility_basis,now);
}

export const frontlineSelect=ready=>ready?',fr.competition_region,fr.eligibility_basis':',NULL AS competition_region,NULL AS eligibility_basis';
export const frontlineJoin=(ready,source='e2e_frontline_2027_registration')=>ready?` LEFT JOIN ${source} fr ON fr.application_id=p.id`:'';
