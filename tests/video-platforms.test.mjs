import test from 'node:test';
import assert from 'node:assert/strict';
const module=await import('../public/video-platforms.js').catch(()=>({}));
test('recognizes real platform boundaries and preserves safe generic video hosts',()=>{
 assert.equal(typeof module.videoPlatform,'function');
 for(const [url,source] of [
  ['https://youtu.be/abc','youtube'],['https://m.youtube.com/shorts/abc','youtube'],
  ['https://vm.tiktok.com/abc/','tiktok'],['https://www.tiktok.com/@singer/video/123','tiktok'],
  ['https://www.facebook.com/reel/123','facebook'],['https://fb.watch/abc/','facebook'],
  ['https://www.instagram.com/reel/ABC/?igsh=sample','instagram'],['https://instagram.com/p/ABC/','instagram'],
  ['https://instagram.com.evil.net/reel/ABC/','other'],['https://notinstagram.com/reel/ABC/','other'],
  ['https://drive.google.com/file/d/abc/view','other'],['https://vimeo.com/123','other'],
  ['https://youtube.com.evil.net/watch?v=abc','other'],['https://notfacebook.com/video','other']
 ])assert.equal(module.videoPlatform(url),source,url);
});
test('unsafe/private-looking URLs cannot become an open-video link',()=>{
 assert.equal(typeof module.videoPlatform,'function');
 for(const url of ['javascript:alert(1)','http://youtube.com/a','https://user:pass@youtube.com/a','https://127.0.0.1/a','https://host.internal/a','https://youtube.com:8443/a','https://youtube.com/a b','https://user:pass@instagram.com/reel/ABC/','https://instagram.com:8443/reel/ABC/'])assert.equal(module.videoPlatform(url),null,url);
});
