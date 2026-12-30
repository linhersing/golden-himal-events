import {hasTestApproval} from './test-application-approval.js';
import {earlierOnlineJudging} from './online-judging-policy.js';
import {frontlineSource} from './frontline-2027.js';
import {sign,verifiedMemberEmail} from './member-mail.js';
import {advancementMail} from './member-mail-copy.js';
import {emailAddress,mailProviderReady,sendTestEmail,verifiedResendSender} from './staging-mail.js';

const limitFor = (env,region) => {
 const raw=env['STAGING_JANUARY_TEST_SEATS_'+region];
 return /^[1-9]\d{0,2}$/.test(raw||'')?Number(raw):null;
};
export const januaryDemoPanel = env => {
 const size=Number(env.STAGING_JANUARY_TEST_PANEL_SIZE??3);
 return Number.isInteger(size)&&size>=1&&size<=5?size:null;
};
export async function januaryDemoReady(env){
 try{
  const row=await env.DB.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('e2e_frontline_2027_registration','e2e_january_demo_test_rosters')").first();
  return Number(row?.n)===2&&januaryDemoPanel(env)!==null;
 }catch{return false}
}
export const januaryDemoEligible = alias => `${alias}.round_code='2027-01' AND ${alias}.phase='demo'
 AND ${alias}.status NOT IN ('withdrawn','rejected') AND ${hasTestApproval(alias)}`;

async function reviewerLabels(env,reviewerIds){
 const labels=new Map();
 const ids=[...new Set(reviewerIds.filter(Boolean))];
 if(!ids.length)return labels;
 const fpMap=new Map();
 const allowed=String(env.STAGING_REVIEWER_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
 if(allowed.length&&typeof env.STAGING_IDENTITY_SECRET==='string'&&env.STAGING_IDENTITY_SECRET.length>=32){
  for(const email of allowed){
   const shortLabel=email.split('@')[0]||email;
   fpMap.set(await sign(env,'email:'+email),shortLabel);
   fpMap.set(await sign(env,'role-account:reviewer:'+email),shortLabel);
  }
 }
 try{
  const rows=(await env.DB.prepare(`SELECT id,email_fingerprint FROM e2e_accounts WHERE id IN (${ids.map(()=>'?').join(',')})`).bind(...ids).all()).results||[];
  for(const r of rows){
   const matched=fpMap.get(r.email_fingerprint);
   labels.set(r.id,matched||('#'+String(r.id).slice(0,6)));
  }
 }catch{}
 for(const id of ids)if(!labels.has(id))labels.set(id,'#'+String(id).slice(0,6));
 return labels;
}

export async function attachJanuaryScores(env,rows,reviewerId,exporting=false){
 const active=rows.filter(row=>row.round_code==='2027-01'&&row.phase==='demo'&&row.demo_entries?.length);
 const queries=[];
 const byId=new Map(active.map(row=>[row.id,row]));
 for(let i=0;i<active.length;i+=75){
  const chunk=active.slice(i,i+75);
  queries.push(env.DB.prepare(`SELECT application_id,position,reviewer_id,technique,interpretation
   FROM e2e_demo_2027_scores WHERE application_id IN (${chunk.map(()=>'?').join(',')})`)
   .bind(...chunk.map(row=>row.id)));
 }
 if(!queries.length)return rows;
 const results=[];
 if(exporting)results.push(...await env.DB.batch(queries));
 else for(const query of queries)results.push(await query.all());
 const panel=januaryDemoPanel(env);
 const allScores=results.flatMap(r=>r.results||[]);
 const labels=await reviewerLabels(env,allScores.map(s=>s.reviewer_id));
 const rowJudges=new Map();
 for(const row of active){row.per_video_scoring=true;if(panel)row.panel_size=panel;}
 for(const score of allScores){
  const row=byId.get(score.application_id);
  const demo=row?.demo_entries[score.position-1];
  if(score.reviewer_id===reviewerId&&demo){
   demo.my_score={technique:score.technique,interpretation:score.interpretation};
  }
  if(row){
   if(!rowJudges.has(row.id))rowJudges.set(row.id,new Map());
   rowJudges.get(row.id).set(score.reviewer_id,{label:labels.get(score.reviewer_id)||('#'+String(score.reviewer_id).slice(0,6)),is_me:score.reviewer_id===reviewerId});
  }
 }
 for(const row of active){
  const judges=rowJudges.get(row.id);
  if(judges?.size)row.scored_by=[...judges.values()];
 }
 return rows;
}
export async function submitJanuaryScore(request,env,reviewer,context){
 const {json,deny,NOW,bodyJSON,ownsApplication}=context;
 if(!earlierOnlineJudging(env))return deny('online_judging_frontline_managed',403);
 const b=await bodyJSON(request);
 if(!b||typeof b.application_id!=='string'||b.application_id.length>100||!Number.isInteger(b.position)||b.position<1||b.position>5||
    b.no_conflict!==true||!Number.isInteger(b.technique)||b.technique<0||b.technique>60||
    !Number.isInteger(b.interpretation)||b.interpretation<0||b.interpretation>40)return deny('invalid_video_score',422);
 const db=env.DB;
 const owner=await db.prepare('SELECT account_id FROM e2e_applications WHERE id=?').bind(b.application_id).first();
 if(!owner)return deny('not_reviewable',409);
 if(env.GHV_REGISTRATION_WINDOW_MODE!=='testing'&&await ownsApplication(env,reviewer,owner.account_id))return deny('self_review_disallowed',403);
 const panel=januaryDemoPanel(env);
 const maxJudges=panel===1?2:panel;
 const rosterClosedGuard=env.GHV_REGISTRATION_WINDOW_MODE==='testing'?'':' AND NOT EXISTS(SELECT 1 FROM e2e_january_demo_test_rosters r WHERE r.region=f.competition_region)';
 const result=await db.prepare(`INSERT INTO e2e_demo_2027_scores(application_id,position,reviewer_id,technique,interpretation,created_at)
  SELECT p.id,v.position,?,?,?,? FROM e2e_applications p
  JOIN e2e_demo_2027_videos v ON v.application_id=p.id
  LEFT JOIN ${await frontlineSource(db)} f ON f.application_id=p.id
  WHERE p.id=? AND p.account_id=? AND v.position=? AND ${januaryDemoEligible('p')}${rosterClosedGuard}
  AND (SELECT COUNT(*) FROM e2e_demo_2027_scores s WHERE s.application_id=p.id AND s.position=v.position)<?
  ON CONFLICT(application_id,position,reviewer_id) DO NOTHING`)
  .bind(reviewer.id,b.technique,b.interpretation,NOW(),b.application_id,owner.account_id,b.position,maxJudges).run();
 if(!result.meta?.changes)return deny('video_already_scored_or_closed',409);
 return json({ok:true,position:b.position,score:b.technique+b.interpretation,testOnly:true},201);
}

const applicantScores=(source)=>`SELECT p.id,p.account_id,p.stage_name,f.competition_region AS region,v.position,
 COUNT(s.reviewer_id) AS judges,COALESCE(SUM(s.technique+s.interpretation),0) AS points,
 COALESCE(SUM(s.technique),0) AS technique_points,COALESCE(SUM(s.interpretation),0) AS interpretation_points
 FROM e2e_applications p JOIN ${source} f ON f.application_id=p.id
 JOIN e2e_demo_2027_videos v ON v.application_id=p.id
 LEFT JOIN e2e_demo_2027_scores s ON s.application_id=p.id AND s.position=v.position
 WHERE ${januaryDemoEligible('p')} AND f.competition_region=?
 GROUP BY p.id,v.position ORDER BY p.id,v.position`;
const compare=(a,b)=>(b.points*a.judges-a.points*b.judges)||((b.technique_points||0)*a.judges-(a.technique_points||0)*b.judges)||((b.interpretation_points||0)*a.judges-(a.interpretation_points||0)*b.judges);
function rank(rows,panel){
 const entries=new Map();
 for(const row of rows){
  if(!entries.has(row.id))entries.set(row.id,{application_id:row.id,stage_name:row.stage_name,account_id:row.account_id,videos:[]});
  entries.get(row.id).videos.push({position:row.position,judges:Number(row.judges),points:Number(row.points),technique_points:Number(row.technique_points||0),interpretation_points:Number(row.interpretation_points||0)});
 }
 const incomplete=[],bestByAccount=new Map();
 for(const entry of entries.values()){
  const {videos,account_id, ...identity}=entry;
  if(videos.some(v=>v.judges<panel)){incomplete.push({...identity,videos});continue}
  const best=[...videos].sort(compare)[0];
  const candidate={...identity,...best,average:Math.round(best.points/best.judges*100)/100,videos};
  const prior=bestByAccount.get(account_id);
  if(!prior||compare(candidate,prior)<0)bestByAccount.set(account_id,candidate);
 }
 return {ranked:[...bestByAccount.values()].sort(compare),incomplete};
}
async function notifyAdvancingContestants(env,db,region,selected){
 if(!selected.length)return {sent:0,skipped:0};
 if(!verifiedResendSender(env)||!mailProviderReady(env))return {sent:0,skipped:selected.length,reason:'provider_not_ready'};
 let sent=0,skipped=0,lastReason='';
 for(const row of selected){
  try{
   let to=null;
   const verified=await verifiedMemberEmail(env,row.application_id);
   if(emailAddress(verified))to=verified;
   if(!to){
    const contact=await db.prepare('SELECT contact_email FROM e2e_muse_audition_details WHERE application_id=?').bind(row.application_id).first();
    const rawTo=String(contact?.contact_email||'').trim();
    if(emailAddress(rawTo))to=rawTo;
   }
   if(!to){skipped++;lastReason=lastReason||'no_email';continue;}
   let locale='en';
   try{
    const boxRow=await db.prepare('SELECT m.locale FROM e2e_applications p JOIN e2e_member_mailboxes m ON m.account_id=p.account_id WHERE p.id=?').bind(row.application_id).first();
    if(boxRow?.locale)locale=boxRow.locale;
    else{
     const mailRow=await db.prepare('SELECT locale FROM e2e_member_review_mail WHERE application_id=? ORDER BY queued_at DESC LIMIT 1').bind(row.application_id).first();
     if(mailRow?.locale)locale=mailRow.locale;
     else{
      const appRow=await db.prepare('SELECT song_language FROM e2e_applications WHERE id=?').bind(row.application_id).first();
      if(appRow?.song_language==='Chinese')locale='zh';
      else if(appRow?.song_language==='Nepali')locale='ne';
     }
    }
   }catch{}
   await sendTestEmail(env,{
    from:env.STAGING_FROM_EMAIL,to,replyTo:env.STAGING_APPLICATION_REPLY_TO,
    ...advancementMail({locale,stageName:row.stage_name,applicationId:row.application_id,region})
   },'ghv-advance/'+region+'/'+row.application_id);
   sent++;
  }catch{skipped++;lastReason='send_failed';}
 }
 console.info(JSON.stringify({event:'advancement_mail_summary',region,sent,skipped,...(lastReason?{reason:lastReason}:{})}));
 return {sent,skipped,...(lastReason?{reason:lastReason}:{})};
}
export async function januaryRoster(request,env,organizer,context){
 if(!earlierOnlineJudging(env))return context.deny('frontline_results_required',409);
 const {json,deny,NOW,bodyJSON}=context;
 const post=request.method==='POST',db=env.DB;
 const testingMode=env.GHV_REGISTRATION_WINDOW_MODE==='testing';
 const scores=applicantScores(await frontlineSource(db));
 const signature=`SELECT COALESCE(group_concat(id||':'||position||':'||judges||':'||points,'|'),'') FROM (${scores})`;
 const body=post?await bodyJSON(request):null;
 const regions=post?[body?.region]:['A','B'];
 if(regions.some(region=>!['A','B'].includes(region)))return deny('invalid_region',422);
 if(post&&body?.action==='reopen'){
  if(!testingMode)return deny('january_roster_already_recorded',409);
  const region=regions[0];
  await db.prepare('DELETE FROM e2e_january_demo_test_rosters WHERE region=?').bind(region).run();
  return json({ok:true,region,reopened:true,testOnly:true});
 }
 const results=[];
 for(const region of regions){
  const seats=limitFor(env,region),panel=januaryDemoPanel(env);
  const stored=await db.prepare('SELECT roster,published_at,seat_limit FROM e2e_january_demo_test_rosters WHERE region=?').bind(region).first();
  if(stored){
   const selected=JSON.parse(stored.roster);
   if(post){
    if(!testingMode)return deny('january_roster_already_recorded',409);
    const manualIds=Array.isArray(body?.selected_ids)?new Set(body.selected_ids.map(String)):null;
    if(!manualIds?.size)return deny('january_roster_already_recorded',409);
    const rows=(await db.prepare(scores).bind(region).all()).results||[];
    const {ranked}=rank(rows,panel);
    const existingIds=new Set(selected.map(r=>r.application_id));
    const newlySelected=ranked.filter(r=>manualIds.has(r.application_id)&&!existingIds.has(r.application_id));
    if(!newlySelected.length)return deny('no_candidates',422);
    const merged=[...selected,...newlySelected];
    await db.prepare('UPDATE e2e_january_demo_test_rosters SET roster=?,organizer_id=?,published_at=? WHERE region=?')
     .bind(JSON.stringify(merged),organizer.id,NOW(),region).run();
    const email_summary=body?.send_email===true?await notifyAdvancingContestants(env,db,region,newlySelected):null;
    return json({ok:true,region,selected:merged,added:newlySelected,...(email_summary?{email_summary}:{}),testOnly:true},201);
   }
   // Never rewrite the historical roster; annotate withdrawn entries at read time.
   const withdrawn=await db.prepare(`SELECT p.id FROM e2e_applications p JOIN json_each(?) j ON p.id=json_extract(j.value,'$.application_id') WHERE p.status='withdrawn'`).bind(stored.roster).all();
   const ids=new Set((withdrawn.results||[]).map(r=>r.id));
   let visibleSelected=selected.map(row=>ids.has(row.application_id)?{...row,withdrawn:true}:row);
   let extra={};
   if(testingMode){
    const hasControls=Boolean(await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_registration_controls'").first());
    const liveSql=hasControls
     ?`SELECT p.id,p.stage_name FROM e2e_applications p LEFT JOIN e2e_registration_controls c ON c.application_id=p.id JOIN json_each(?) j ON p.id=json_extract(j.value,'$.application_id') WHERE p.status NOT IN ('withdrawn','rejected') AND (c.state IS NULL OR c.state='active')`
     :`SELECT p.id,p.stage_name FROM e2e_applications p JOIN json_each(?) j ON p.id=json_extract(j.value,'$.application_id') WHERE p.status NOT IN ('withdrawn','rejected')`;
    const liveRows=(await db.prepare(liveSql).bind(stored.roster).all()).results||[];
    const liveMap=new Map(liveRows.map(r=>[String(r.id),r.stage_name]));
    visibleSelected=selected.filter(row=>liveMap.has(String(row.application_id))).map(row=>({...row,stage_name:liveMap.get(String(row.application_id))||row.stage_name}));
    const rows=(await db.prepare(scores).bind(region).all()).results||[];
    const {ranked,incomplete}=rank(rows,panel);
    const existingIds=new Set(visibleSelected.map(r=>r.application_id));
    extra={testing_reopen_allowed:true,unconfirmed_ranked:ranked.filter(r=>!existingIds.has(r.application_id)),incomplete};
   }
   results.push({region,seats:stored.seat_limit,panel,selected:visibleSelected,published_at:stored.published_at,...extra});continue;
  }
  const rows=(await db.prepare(scores).bind(region).all()).results||[];
  const {ranked,incomplete}=rank(rows,panel);
  const manualIds=Array.isArray(body?.selected_ids)?new Set(body.selected_ids.map(String)):null;
  const cutoffTie=!manualIds&&!!(seats&&ranked.length>seats&&compare(ranked[seats-1],ranked[seats])===0);
  const blocker=!seats?'seat_limit_pending':(!manualIds&&incomplete.length)?'scores_incomplete':cutoffTie?'cutoff_tie_pending':!ranked.length?'no_candidates':null;
  if(!post){results.push({region,seats,panel,ranked,incomplete,blocker});continue;}
  if(blocker)return deny(blocker,409);
  const fingerprint=rows.map(r=>[r.id,r.position,r.judges,r.points].join(':')).join('|');
  const selected=manualIds?ranked.filter(r=>manualIds.has(r.application_id)).slice(0,seats):ranked.slice(0,seats);
  if(!selected.length)return deny('no_candidates',422);
  const result=await db.prepare(`INSERT INTO e2e_january_demo_test_rosters(region,organizer_id,published_at,seat_limit,roster)
   SELECT ?,?,?,?,? WHERE (${signature})=? ON CONFLICT(region) DO NOTHING`)
   .bind(region,organizer.id,NOW(),seats,JSON.stringify(selected),region,fingerprint).run();
  if(!result.meta?.changes)return deny('january_roster_changed_reload',409);
  const email_summary=body?.send_email===true?await notifyAdvancingContestants(env,db,region,selected):null;
  return json({ok:true,region,selected,...(email_summary?{email_summary}:{}),testOnly:true},201);
 }
 return json({ok:true,regions:results,testOnly:true});
}

const shortPublicCode=id=>{const s=String(id||'').trim();return /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s)?'GHV-'+s.slice(0,8).toUpperCase():s.slice(0,12).toUpperCase();};

// Public read-only announcement feed: STRICT zero-PII allowlist (short code + chosen stage_name only).
// Automatically excludes contestants moved to the Recycle Bin, disabled, withdrawn, rejected, or purged.
export async function publicAnnouncements(env){
 const db=env.DB;
 const regions=[];
 try{
  const hasRoster=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_january_demo_test_rosters'").first();
  if(!hasRoster)return regions;
  const rows=(await db.prepare('SELECT region,roster,published_at FROM e2e_january_demo_test_rosters ORDER BY region ASC').all()).results||[];
  if(!rows.length)return regions;
  const hasControls=Boolean(await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_registration_controls'").first());
  const liveSql=hasControls
   ?`SELECT p.id,p.stage_name FROM e2e_applications p LEFT JOIN e2e_registration_controls c ON c.application_id=p.id JOIN json_each(?) j ON p.id=json_extract(j.value,'$.application_id') WHERE p.status NOT IN ('withdrawn','rejected') AND (c.state IS NULL OR c.state='active')`
   :`SELECT p.id,p.stage_name FROM e2e_applications p JOIN json_each(?) j ON p.id=json_extract(j.value,'$.application_id') WHERE p.status NOT IN ('withdrawn','rejected')`;
  for(const row of rows){
   const liveRows=(await db.prepare(liveSql).bind(row.roster||'[]').all()).results||[];
   if(!liveRows.length)continue;
   const seen=new Set();
   const entrants=[];
   for(const r of liveRows){
    const id=String(r.id||'');
    if(!id||seen.has(id))continue;
    seen.add(id);
    entrants.push({code:shortPublicCode(id),stage_name:String(r.stage_name||'').trim()});
   }
   entrants.sort((a,b)=>a.code.localeCompare(b.code));
   regions.push({region:row.region,published_at:row.published_at,count:entrants.length,entrants});
  }
 }catch{}
 return regions;
}

// Public read-only live registration pulse: STRICT aggregate integers only (ZERO PII, ZERO IDs, ZERO scores).
// Counts active 2027-01 entries (pending + approved) and immediately excludes Recycle Bin, disabled,
// withdrawn, rejected, or purged entries.
export async function publicRegistrationStats(env){
 const fallback=()=>({total:0,region_a:0,region_b:0,demos:0,quota_per_region:50,updated_at:Math.floor(Date.now()/1000)});
 const db=env.DB;
 try{
  const hasApps=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_applications'").first();
  if(!hasApps)return fallback();
  const hasControls=Boolean(await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_registration_controls'").first());
  const hasRegionView=Boolean(await db.prepare("SELECT 1 FROM sqlite_master WHERE type='view' AND name='e2e_frontline_registration_all'").first());
  const hasRegionTbl=hasRegionView?true:Boolean(await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_frontline_2027_registration'").first());
  const regionSource=hasRegionTbl?await frontlineSource(db):null;
  const hasVideos=Boolean(await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='e2e_demo_2027_videos'").first());
  const joins=[
   hasControls?'LEFT JOIN e2e_registration_controls c ON c.application_id=p.id':'',
   regionSource?`LEFT JOIN ${regionSource} f ON f.application_id=p.id`:'',
   hasVideos?'LEFT JOIN (SELECT application_id, COUNT(*) AS cnt FROM e2e_demo_2027_videos GROUP BY application_id) v ON v.application_id=p.id':''
  ].filter(Boolean).join(' ');
  const where=hasControls
   ?"p.round_code='2027-01' AND p.status NOT IN ('withdrawn','rejected') AND (c.state IS NULL OR c.state='active')"
   :"p.round_code='2027-01' AND p.status NOT IN ('withdrawn','rejected')";
  const regionCols=regionSource
   ?"COALESCE(SUM(CASE WHEN f.competition_region='A' THEN 1 ELSE 0 END),0) AS region_a, COALESCE(SUM(CASE WHEN f.competition_region='B' THEN 1 ELSE 0 END),0) AS region_b"
   :'0 AS region_a, 0 AS region_b';
  const demoCol=hasVideos
   ?'COALESCE(SUM(CASE WHEN COALESCE(v.cnt,0)>0 THEN v.cnt ELSE 1 END),0) AS demos'
   :'COUNT(*) AS demos';
  const row=await db.prepare(`SELECT COUNT(*) AS total, ${regionCols}, ${demoCol} FROM e2e_applications p ${joins} WHERE ${where}`).first();
  return {
   total:Number(row?.total||0),
   region_a:Number(row?.region_a||0),
   region_b:Number(row?.region_b||0),
   demos:Number(row?.demos||0),
   quota_per_region:50,
   updated_at:Math.floor(Date.now()/1000)
  };
 }catch{
  return fallback();
 }
}

