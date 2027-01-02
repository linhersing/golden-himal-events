import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../backend/staging-registration-worker.js';

test('Cloudflare preview serves static assets and only isolated staging API',async()=>{
  const cfg=JSON.parse(await readFile(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
  assert.equal(cfg.name,'golden-himal-voice-preview');
  assert.equal(cfg.assets.directory,'./dist');
  assert.equal(cfg.assets.binding,'ASSETS');
  assert.deepEqual(cfg.assets.run_worker_first,['/api/staging/*','/api/e2e/*','/member','/member.html','/member-login*','/member-portal*','/e2e-stage*','/payment-lab*','/test-lab*','/practice*','/admin-center*','/judge-stage*','/organizer-stage*','/architecture-preview*','/backoffice','/backoffice.html','/media/voice-of-golden-himal-2027-official-promo.mp4']);
  assert.equal(cfg.vars.STAGING_E2E_ENABLED,undefined, 'E2E enable requires a separately provisioned Cloudflare secret');
  assert.equal(cfg.vars.STAGING_PUBLIC_SIGNUP_ENABLED,undefined,'Public test signup requires an explicit runtime opt-in');
  assert.equal(cfg.main,'./backend/staging-registration-worker.js');
  assert.equal(cfg.vars.STAGING_TEST_WRITE_ENABLED,'false');
  assert.equal(cfg.d1_databases[0].database_name,'ghv-staging');
  assert.equal(cfg.d1_databases[0].binding,'DB');
  assert.equal(JSON.stringify(cfg).includes('backend/src/index.js'),false,
     'Never deploy draft real voting backend in demo preview');
  assert.equal(JSON.stringify(cfg).includes('OTP_PEPPER'),false);
});

test('Turnstile policy is limited to the main signup page while the flag is on',async()=>{
 const policy="default-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'";
 const env={ASSETS:{fetch:async request=>request.headers.has('If-None-Match')?
  new Response(null,{status:304}):new Response('test',{headers:{
  'Content-Type':'text/html','Content-Security-Policy':policy,'X-Frame-Options':'DENY'
 }})}};
 const header=async(path,headers={})=>(await worker.fetch(new Request('https://example.invalid'+path,{headers}),env)).headers;
 const previewPolicy=(await header('/member')).get('Content-Security-Policy');
 assert.match(previewPolicy,/frame-src 'self' https:\/\/www\.youtube-nocookie\.com https:\/\/www\.instagram\.com https:\/\/www\.tiktok\.com https:\/\/www\.facebook\.com https:\/\/drive\.google\.com;/);
 assert.match(previewPolicy,/script-src 'self';/);
 assert.ok(!previewPolicy.includes('challenges.cloudflare.com'));
 env.STAGING_PUBLIC_SIGNUP_ENABLED='true';
 for(const path of ['/member','/member.html']){
  const headers=await header(path,{'If-None-Match':'"old-html"'}),csp=headers.get('Content-Security-Policy');
  assert.equal(headers.get('Cache-Control'),'no-store');
  assert.match(csp,/script-src 'self' https:\/\/challenges\.cloudflare\.com;/);
  assert.match(csp,/frame-src https:\/\/challenges\.cloudflare\.com 'self' https:\/\/www\.youtube-nocookie\.com https:\/\/www\.instagram\.com https:\/\/www\.tiktok\.com https:\/\/www\.facebook\.com https:\/\/drive\.google\.com;/);
  assert.ok(csp.endsWith("connect-src 'self'; frame-ancestors 'none'"));
  assert.equal(headers.get('X-Frame-Options'),'DENY');
 }
 env.STAGING_STREAM_INTAKE_TEST_ENABLED='true';
 env.STAGING_STREAM_REGISTRATION_TEST_ENABLED='true';
 env.STAGING_STREAM_V2_TEST_ENABLED='true';
 env.STAGING_STREAM_PLAYER_HOST='customer-fixture.cloudflarestream.com';
 const combined=(await header('/member.html')).get('Content-Security-Policy');
 assert.match(combined,/frame-src https:\/\/challenges\.cloudflare\.com https:\/\/customer-fixture\.cloudflarestream\.com 'self' https:\/\/www\.youtube-nocookie\.com /);
 assert.match(combined,/script-src 'self' https:\/\/challenges\.cloudflare\.com;/);
 assert.equal((await header('/')).get('Content-Security-Policy'),policy);
});
