// Only the already-authorized Cloudflare deployment build may touch remote E2E_DB.
// No runtime DDL; no token or raw CLI error output; no legacy database operations.
import {spawnSync} from 'node:child_process';
import {writeFileSync,mkdirSync} from 'node:fs';
import {readOnlyD1Command} from './read-only-d1-command.mjs';
if(process.env.WORKERS_CI!=='1'||process.env.WORKERS_CI_BRANCH!=='codex/initial-site'){
 console.log('Practice provisioning SKIPPED: not the trusted deployment build.');
}else{
 const verifyOnly=process.argv.includes('--verify-only');
 const applySupplementMigration=process.argv.includes('--apply-supplement-migration');
 const supplementFile='backend/migrations/1032_stream_supplement_scope_TEST_ONLY.sql';
 const supplementMigrationArgs=['d1','execute','E2E_DB','--remote','--file',supplementFile,'--yes','--json'];
 const evidence={revision:process.env.WORKERS_CI_COMMIT_SHA||null,status:'BLOCKED',database:'E2E_DB',...(verifyOnly?{mode:'verify_only'}:{})};
 const run=args=>{const isRequestedSupplementMigration=applySupplementMigration&&JSON.stringify(args)===JSON.stringify(supplementMigrationArgs);if(verifyOnly&&!isRequestedSupplementMigration&&!readOnlyD1Command(args))throw Error('read_only_release_write_refused');const r=spawnSync('npx',['--yes','wrangler@4.156.0',...args],{encoding:'utf8',timeout:60000,maxBuffer:2*1024*1024});if(r.status!==0)throw Error('cloudflare_permission_or_command_unavailable');if(args.includes('--file'))return null;try{return JSON.parse(r.stdout)}catch{throw Error('cloudflare_evidence_unreadable')}};
 const rows=value=>{if(Array.isArray(value)){for(const x of value){const r=rows(x);if(r)return r}}if(value&&Array.isArray(value.results))return value.results;return null;};
 const bookmark=value=>{if(value&&typeof value==='object'){if(typeof value.bookmark==='string')return value.bookmark;for(const x of Object.values(value)){const b=bookmark(x);if(b)return b}}return null;};
 const query=sql=>{const value=run(['d1','execute','E2E_DB','--remote','--command',sql,'--json']);const result=rows(value);if(!result?.length)throw Error('cloudflare_count_evidence_unavailable');return result[0]};
 const counts="SELECT (SELECT COUNT(*) FROM e2e_accounts) AS accounts,(SELECT COUNT(*) FROM e2e_applications) AS applications";
 const competition="SELECT (SELECT COUNT(*) FROM e2e_demo_2027_videos) AS videos,(SELECT COUNT(*) FROM e2e_demo_2027_scores) AS video_scores,(SELECT COALESCE(SUM(technique+interpretation),0) FROM e2e_demo_2027_scores) AS video_points,(SELECT COUNT(*) FROM e2e_judge_scores) AS legacy_scores,(SELECT COALESCE(SUM(technique+interpretation),0) FROM e2e_judge_scores) AS legacy_points,(SELECT COUNT(*) FROM e2e_live_scores) AS live_scores";
 try{
  evidence.phase='bookmark';evidence.bookmark=bookmark(run(['d1','time-travel','info','E2E_DB','--json']));
  if(!evidence.bookmark)throw Error('restore_bookmark_unavailable');
  evidence.phase='before_counts';evidence.before=query(counts);
  evidence.competition_before=query(competition);
  evidence.phase=verifyOnly?'schema_verification':'additive_migration';
  if(!verifyOnly)for(const file of [
   '1002_private_practice_ONLY.sql',
   '1004_self_service_signup_STAGING_ONLY.sql',
   '1007_test_application_approval_STAGING_ONLY.sql',
   '1009_test_video_supplements_STAGING_ONLY.sql',
   '1010_nepal_locations_STAGING_ONLY.sql',
   '1011_frontline_2027_registration_STAGING_ONLY.sql',
   '1012_frontline_region_lock_STAGING_ONLY.sql',
   '1013_member_corrections_STAGING_ONLY.sql',
   '1014_demo_five_2027_STAGING_ONLY.sql',
   '1016_january_demo_test_rosters_ONLY.sql',
   '1017_staff_auth_limits_STAGING_ONLY.sql',
   '1018_admin_registration_audit_STAGING_ONLY.sql',
   '1019_frontline_age_registration_STAGING_ONLY.sql',
   '1020_member_review_mail_STAGING_ONLY.sql',
   '1021_test_rejection_mail_STAGING_ONLY.sql',
   '1022_site_traffic.sql'
  ])run(['d1','execute','E2E_DB','--remote','--file','backend/migrations/'+file,'--yes','--json']);
  const streamV2Table="SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name='e2e_stream_sources_v2_test'";
  if(!verifyOnly&&Number(query(streamV2Table).n)===1)
   run(['d1','execute','E2E_DB','--remote','--file','backend/migrations/1031_stream_flexible_duration_TEST_ONLY.sql','--yes','--json']);
  const supplementScope="SELECT COUNT(*) AS n FROM pragma_table_info('e2e_stream_sources_v2_test') WHERE name='supplement_application_id'";
  if(!verifyOnly||applySupplementMigration){
   const streamSchemaPresent=Number(query(streamV2Table).n)===1;
   if(applySupplementMigration&&!streamSchemaPresent)throw Error('supplement_stream_schema_missing');
   if(streamSchemaPresent){
    evidence.phase='supplement_upload_schema';
    if(Number(query(supplementScope).n)===0)run(supplementMigrationArgs);
    const indexes=query("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='index' AND name='e2e_stream_v2_supplement_slot_test'");
    if(Number(query(supplementScope).n)!==1||Number(indexes.n)!==1)throw Error('supplement_upload_schema_readback_mismatch');
    evidence.streamSupplementSchemaReady=true;
   }
  }
  evidence.phase='contact_preflight';
  const contactTable="SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name='e2e_muse_audition_details'";
  const contactRows="SELECT COUNT(*) AS n FROM e2e_muse_audition_details";
  const contactColumn="SELECT COUNT(*) AS n FROM pragma_table_info('e2e_muse_audition_details') WHERE name='contact_handle'";
  evidence.contact_before=Number(query(contactTable).n)===1?Number(query(contactRows).n):0;
  evidence.phase=verifyOnly?'contact_schema_verification':'contact_migration';
  if(!verifyOnly)run(['d1','execute','E2E_DB','--remote','--file','backend/migrations/1013_muse_audition_details_STAGING_ONLY.sql','--yes','--json']);
  if(!verifyOnly&&Number(query(contactColumn).n)!==1)
   run(['d1','execute','E2E_DB','--remote','--file','backend/migrations/1015_muse_contact_handle_STAGING_ONLY.sql','--yes','--json']);
  evidence.contact_after=Number(query(contactRows).n);
  evidence.contact_schema_ready=Number(query(contactColumn).n)===1;
  if(!evidence.contact_schema_ready||evidence.contact_before!==evidence.contact_after)throw Error('contact_migration_readback_mismatch');
  evidence.phase='readback';evidence.after=query(counts);
  evidence.schema=query("SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name LIKE 'ghv_practice_%') AS tables,(SELECT COUNT(*) FROM sqlite_master WHERE type='trigger' AND name LIKE 'ghv_practice_%') AS triggers");
  evidence.external_test_schema=query("SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('e2e_public_signup_attempts','e2e_public_signup_accounts')) AS signup_tables,(SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='e2e_test_application_approvals') AS approval_tables,(SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='e2e_test_video_supplements') AS video_supplement_tables");
  if(evidence.before.accounts!==evidence.after.accounts||evidence.before.applications!==evidence.after.applications||Number(evidence.schema.tables)!==12||Number(evidence.schema.triggers)!==21||Number(evidence.external_test_schema.signup_tables)!==2||Number(evidence.external_test_schema.approval_tables)!==1||Number(evidence.external_test_schema.video_supplement_tables)!==1)throw Error('practice_provision_readback_mismatch');
  evidence.location_schema=query("SELECT COUNT(*) AS tables FROM sqlite_master WHERE type='table' AND name='e2e_application_locations'");
  if(Number(evidence.location_schema.tables)!==1)throw Error('location_provision_readback_mismatch');
  evidence.frontline_and_corrections=query("SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='e2e_frontline_2027_registration') AS frontline,(SELECT COUNT(*) FROM sqlite_master WHERE type='trigger' AND name='e2e_frontline_2027_account_region_guard') AS region_guard,(SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='e2e_member_correction_requests') AS correction_requests,(SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='e2e_member_correction_audit') AS correction_audit");
  if(Object.values(evidence.frontline_and_corrections).some(v=>Number(v)!==1))throw Error('frontline_correction_schema_readback_mismatch');
  evidence.frontline_age=query("SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='e2e_frontline_age_registration') AS age_table,(SELECT COUNT(*) FROM sqlite_master WHERE type='view' AND name='e2e_frontline_registration_all') AS region_view,(SELECT COUNT(*) FROM sqlite_master WHERE type='trigger' AND name IN ('e2e_frontline_age_region_guard','e2e_frontline_legacy_age_region_guard')) AS region_guards");
  if(Number(evidence.frontline_age.age_table)!==1||Number(evidence.frontline_age.region_view)!==1||Number(evidence.frontline_age.region_guards)!==2)throw Error('frontline_age_schema_readback_mismatch');
  evidence.member_mail=query("SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('e2e_member_mailboxes','e2e_member_review_mail')) AS tables,(SELECT COUNT(*) FROM sqlite_master WHERE type='trigger' AND name IN ('e2e_approved_member_mail','e2e_supplement_member_mail','e2e_clear_retired_member_mailbox')) AS triggers");
  if(Number(evidence.member_mail.tables)!==2||Number(evidence.member_mail.triggers)!==3)throw Error('member_mail_schema_readback_mismatch');
  evidence.rejection_mail=query("SELECT COUNT(*) AS tables FROM sqlite_master WHERE type='table' AND name='e2e_test_rejection_mail'");
  if(Number(evidence.rejection_mail.tables)!==1)throw Error('rejection_mail_schema_readback_mismatch');
  evidence.site_traffic_schema=query("SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('ghv_site_traffic_totals','ghv_site_traffic_daily','ghv_site_traffic_sessions')) AS tables,(SELECT COUNT(*) FROM sqlite_master WHERE type='trigger' AND name IN ('ghv_site_traffic_new','ghv_site_traffic_return')) AS triggers");
  if(Number(evidence.site_traffic_schema.tables)!==3||Number(evidence.site_traffic_schema.triggers)!==2)throw Error('site_traffic_schema_readback_mismatch');
  evidence.five_demo_schema=query("SELECT COUNT(*) AS tables FROM sqlite_master WHERE type='table' AND name IN ('e2e_demo_2027_videos','e2e_demo_2027_scores')");
  if(Number(evidence.five_demo_schema.tables)!==2)throw Error('five_demo_schema_readback_mismatch');
  evidence.january_roster_schema=query("SELECT COUNT(*) AS tables FROM sqlite_master WHERE type='table' AND name='e2e_january_demo_test_rosters'");
  if(Number(evidence.january_roster_schema.tables)!==1)throw Error('january_roster_schema_readback_mismatch');
  evidence.staff_schema=query("SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('e2e_staff_auth_attempts','e2e_staff_audit','e2e_registration_controls','e2e_removed_member_media')) AS tables,(SELECT COUNT(*) FROM sqlite_master WHERE type='view' AND name='e2e_admin_registrations') AS views");
  if(Number(evidence.staff_schema.tables)!==4||Number(evidence.staff_schema.views)!==1)throw Error('staff_schema_readback_mismatch');
  query('SELECT COUNT(*) AS n FROM e2e_admin_registrations');
  evidence.competition_after=query(competition);
  if(JSON.stringify(evidence.competition_before)!==JSON.stringify(evidence.competition_after))throw Error('competition_preservation_readback_mismatch');
  evidence.status='PASS';evidence.phase='complete';
 }catch(e){evidence.reason=e.message;}
 mkdirSync('dist',{recursive:true});writeFileSync('dist/practice-build.json',JSON.stringify(evidence));
 console.log((verifyOnly?'Practice read-only release evidence: ':'Practice remote provisioning evidence: ')+JSON.stringify(evidence));
 if(evidence.status!=='PASS')throw Error('E2E_D1 rollout stopped: '+evidence.reason);
}
