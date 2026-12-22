// Read-only checks. Do not request OTPs or submit an application.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';

const site = new URL('https://goldenhimalpalace.com/');
async function read(path) {
  const url = new URL(path,site);
  assert.equal(url.origin,site.origin);
  const response = await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});
  assert.equal(new URL(response.url).origin,site.origin);
  assert(response.ok, url.pathname+' HTTP '+response.status);
  return response.text();
}
function link(html,id) {
  const href=html.match(new RegExp('<a[^>]*id="'+id+'"[^>]*href="([^"]+)"'))?.[1];
  assert(href,'Missing '+id);
  return href;
}
async function verify() {
  const home=await read('/');
  const contest=await read(link(home,'home-competition'));
  const member=await read(link(contest,'home-apply'));
  for(const id of ['member-email-form','member-code-form','signup-turnstile','application-form'])
    assert(member.includes('id="'+id+'"'),'Missing '+id);
  const config=JSON.parse(await read('/api/e2e/signup-config'));
  assert(config.ok && config.mode,'Signup configuration unavailable');
  if(config.mode==='public_test')assert(config.siteKey,'Verification configuration missing');
  console.log('Official contest, signup forms and verification configuration reachable');
  if(process.env.GITHUB_EVENT_NAME==='pull_request')return;
  assert(home.includes('class="contest-entry"'),'Waiting for homepage');
  assert(home.includes('class="phone-apply"') && !home.includes("{{voice-hero-"),"Waiting for mobile contest home");
  for(const page of [home,contest,member,await read('/golden-himal.html'),await read('/news.html'),await read('/announcements.html')])
    assert(page.includes('contest-mobile.css')&&page.includes('contest-mobile.js'),'Waiting for mobile pages');
  for(const file of ['contest-mobile.css','contest-mobile.js','member-entry.js','member-draft.js','brand-portal.css','brand-portal.js']){
    const asset=await read('/'+file);
    assert(asset===await readFile('public/'+file,'utf8'),'Waiting for '+file);
  }
  console.log('Official mobile assets match the release');
}
for(let attempt=0;;attempt++){
  try{await verify();break}
  catch(error){
    if(attempt>=(process.env.GITHUB_EVENT_NAME==='pull_request'?2:24))throw error;
    console.log(error.message);
    await delay(15000);
  }
}
