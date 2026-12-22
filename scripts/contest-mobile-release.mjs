import {readFile} from 'node:fs/promises';
const base='https://goldenhimalpalace.com/';
for(const file of ['','voice.html','member.html','news.html','announcements.html','contest-mobile.css','contest-mobile.js','brand-portal.css','brand-portal.js','member-entry.js','member-draft.js']){
 const res=await fetch(base+file,{cache:'no-store',signal:AbortSignal.timeout(10000)});
 const body=await res.text();
 const match=file===''?body.includes('class="contest-entry"'):file.endsWith('.html')?body.includes('contest-mobile.js')&&body.includes('contest-mobile.css'):body===await readFile('public/'+file,'utf8');
 console.log('::warning::'+(file||'homepage')+' HTTP '+res.status+' release match '+match);
 if(!match)process.exitCode=1;
}
