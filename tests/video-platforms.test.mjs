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

test('preview uses only fixed provider iframe origins and validated canonical media IDs',()=>{
 const pairs=[
  ['https://youtu.be/dQw4w9WgXcQ?t=5','https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
  ['https://www.youtube.com/shorts/dQw4w9WgXcQ','https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
  ['https://www.instagram.com/reel/ABC_123/?igsh=private','https://www.instagram.com/reel/ABC_123/embed/'],
  ['https://www.tiktok.com/@singer/video/1234567890','https://www.tiktok.com/player/v1/1234567890?autoplay=0']
 ];
 for(const [url,src] of pairs)assert.equal(module.videoPreview(url)?.src,src);
 const fb=new URL(module.videoPreview('https://www.facebook.com/reel/123456?tracking=1').src);
 assert.equal(fb.origin,'https://www.facebook.com');assert.equal(fb.searchParams.get('href'),'https://www.facebook.com/reel/123456/');
 for(const url of ['https://instagram.com.evil.net/reel/ABC/','https://www.instagram.com/singer/','https://www.instagram.com/reel/%3Cscript%3E/','https://user:pass@instagram.com/reel/ABC/','https://vm.tiktok.com/abc/','https://fb.watch/abc/','https://example.com/video.mp4','https://youtu.be/abc','https://www.facebook.com/watch/?v=abc','http://instagram.com/reel/ABC/'])assert.equal(module.videoPreview(url),null,url);
});

test('channel, folder and profile URLs cannot be confirmed as entries',()=>{
 for(const url of ['https://www.youtube.com/@singer','https://youtube.com/watch','https://drive.google.com/drive/folders/abc','https://instagram.com/singer','https://tiktok.com/@singer']){
  assert.equal(module.videoPlatform(url),null,url);
 }
});
