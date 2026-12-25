/* 2026-11-16 frontline rules / TEST extension only.
 * Keep physical competition region separate from residential province.
 * Preserve legacy records; all new entry writes fail closed when migration is absent.
 */
const REGIONS=['A','B'],ELIGIBILITY=['enrolled','graduated'];

export const agePolicyEnabled=env=>env.STAGING_FRONTLINE_2027_AGE_ENABLED==='true';

// Normalize Devanagari (०-९), full-width (０-９), CJK/Nepali units, or separatorless dates into canonical YYYY-MM-DD.
export function normalizeFlexibleBirthDate(raw){
 if(typeof raw!=='string'&&typeof raw!=='number')return null;
 let s=String(raw).trim();
 if(!s||s.length>64)return null;
 s=s.replace(/[\u0966-\u096F]/g,ch=>String(ch.charCodeAt(0)-0x0966))
  .replace(/[\uFF10-\uFF19]/g,ch=>String(ch.charCodeAt(0)-0xFF10))
  .replace(/[年／\.。．、]/g,'-')
  .replace(/月/g,'-')
  .replace(/[日号號]/g,'');
 const months={jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12};
 s=s.replace(/\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\b/gi,m=>String(months[m.toLowerCase()]));
 const toIso=(y,mo,d,bs=false)=>{
  if(!Number.isInteger(y)||!Number.isInteger(mo)||!Number.isInteger(d))return null;
  if(y>=2027&&y<=2085){
   if(mo<1||mo>12||d<1||d>32)return null;
   const approx=new Date(Date.UTC(y-57,3+(mo-1),d+13));
   if(!Number.isFinite(approx.getTime()))return null;
   return {iso:approx.toISOString().slice(0,10),bs:true};
  }
  if(y<1900||y>2026||mo<1||mo>12||d<1||d>31)return null;
  const dt=new Date(Date.UTC(y,mo-1,d));
  if(!Number.isFinite(dt.getTime())||dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return null;
  return {iso:`${String(y).padStart(4,'0')}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`,bs};
 };
 const compact=s.replace(/\s+/g,'');
 if(/^\d{8}$/.test(compact)){
  const yFirst=Number(compact.slice(0,4)),mFirst=Number(compact.slice(4,6)),dFirst=Number(compact.slice(6,8));
  if(yFirst>=1900&&yFirst<=2085){const res=toIso(yFirst,mFirst,dFirst);if(res)return res;}
  const yLast=Number(compact.slice(4,8)),p1=Number(compact.slice(0,2)),p2=Number(compact.slice(2,4));
  if(yLast>=1900&&yLast<=2085){
   return toIso(yLast,p2,p1)||toIso(yLast,p1,p2);
  }
  return null;
 }
 const parts=s.split(/[^0-9]+/).filter(Boolean);
 if(parts.length!==3)return null;
 const [a,b,c]=parts.map(Number);
 if(parts[0].length===4)return toIso(a,b,c);
 if(parts[2].length===4){
  if(b>12&&a<=12)return toIso(c,a,b);
  return toIso(c,b,a)||toIso(c,a,b);
 }
 if(parts[0].length===2&&a>31&&parts[2].length===2)return toIso((a<=26?2000:1900)+a,b,c);
 if(parts[2].length===2&&parts[0].length<=2&&parts[1].length<=2){
  const y=(c<=26?2000:1900)+c;
  if(b>12&&a<=12)return toIso(y,a,b);
  return toIso(y,b,a)||toIso(y,a,b);
 }
 return null;
}

// Exact chronological age in Nepal time (+05:45), computed on submission date without storing birth date.
export function calculateAgeNepal(isoDate,now=Date.now()){
 if(typeof isoDate!=='string'||!/^[1-9][0-9]{3}-\d{2}-\d{2}$/.test(isoDate))return null;
 const [by,bm,bd]=isoDate.split('-').map(Number);
 const nepal=new Date(now+(5*60+45)*60_000);
 const ny=nepal.getUTCFullYear(),nm=nepal.getUTCMonth()+1,nd=nepal.getUTCDate();
 let age=ny-by;
 if(nm<bm||(nm===bm&&nd<bd))age--;
 return age;
}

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
  const normalized=normalizeFlexibleBirthDate(body.birth_date)?.iso??body.birth_date;
  const error=birthDateError(normalized,now);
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
