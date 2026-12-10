import test from 'node:test';
import assert from 'node:assert/strict';
import {validPerformanceLink} from '../public/performance-link.js';
import {readFileSync} from 'node:fs';
test('frontline platform URL examples pass existing syntax guard; playback is separate',()=>{
 for(const link of ['https://www.youtube.com/watch?v=example','https://www.tiktok.com/@example/video/123','https://vm.tiktok.com/example/','https://www.facebook.com/reel/123','https://fb.watch/example/','https://www.instagram.com/reel/example/','https://drive.google.com/file/d/example/view','https://vimeo.com/12345?h=share-fixture','https://www.dropbox.com/scl/fi/fixture/song.mp4?rlkey=share-fixture&dl=0','https://1drv.ms/v/s!fixture']) assert.equal(validPerformanceLink(link),true,link);
});
test('existing guard rejects dangerous or internal link formats',()=>{
 for(const link of ['javascript:alert(1)','http://facebook.com/reel/123','https://user:pass@tiktok.com/video/123','https://127.0.0.1/a','https://host.internal/a','https://www.facebook.com:8443/a']) assert.equal(validPerformanceLink(link),false,link);
});
test('member guidance removes Drive instructions and identifies direct upload as invite-only',()=>{
 const html=readFileSync(new URL('../public/member.html',import.meta.url),'utf8');
 const locale=readFileSync(new URL('../public/page-locale.js',import.meta.url),'utf8');
 for(const name of ['YouTube']){assert.ok(html.includes(name));assert.ok(locale.includes(name));}
 assert.ok(locale.includes('Direct upload is limited to invited test accounts.'));assert.ok(!html.includes('Google Drive'));assert.ok(!locale.includes('Google Drive'));
});
