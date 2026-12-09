import {planMixedFormSources} from '../backend/google-form-video.js';
function mixedPlanAssertions(plan){
 let n=0;const ok=x=>{if(!x)throw Error("mixed assertion "+(n+1));n++};
 const ext=v=>/^https:\/\/(?:youtu\.be|www\.tiktok\.com|www\.instagram\.com)\//.test(v);
 const a="https://youtu.be/A?x=1",b="https://www.tiktok.com/@TEST/video/1";
 const go=(first,urls,allow=true)=>plan({demo_url:first,demo_entries:urls?.map(demo_url=>({demo_url}))},allow,ext);
 let p=go(a,[a,"",b]);ok(p.slots.length===3&&p.slots[0].source==="external"&&p.slots[1].source==="form"&&p.slots[2].url===b);
 p=go("",["",a]);ok(p.slots[0].position===1&&p.slots[1].position===2&&p.slots[1].url===a);
 ok(go(a,[a]).slots[0].url===a);
 ok(plan({},false,ext).slots[0].source==="form");
 ok(plan({demo_url:b},false,ext).slots[0].source==="external");
 ok(go(a,[b]).error==="demo_first_mismatch");
 ok(go(a,[a,""],false).error==="invalid_demo_count");
 ok(go("",[]).error==="invalid_demo_count");
 ok(go("",["","","","","",""]).error==="invalid_demo_count");
 ok(go("",["","https://goldenhimalpalace.com/api/e2e/google-form-video?application=B&position=1"]).error==="invalid_demo_url");
 ok(go("javascript:alert(1)",["javascript:alert(1)"]).error==="invalid_demo_url");
 ok(plan({demo_url:42},true,ext).error==="invalid_demo_url");
 ok(plan({demo_url:a,demo_entries:[null]},true,ext).error==="invalid_demo_count");
 ok(plan({demo_url:a,demo_entries:[{demo_url:a},{demo_url:null}]},true,ext).error==="invalid_demo_fields");
 return n;
}
console.log('Mixed source mock assertions passed:',mixedPlanAssertions(planMixedFormSources));
