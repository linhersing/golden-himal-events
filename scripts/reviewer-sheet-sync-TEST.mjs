import {syncReviewerSheetTEST} from '../backend/reviewer-sheet-sync-TEST.mjs';
async function syncMockChecks(sync){
 const title="TEST ONLY candidate",id="private_sheet_fixture",email="owner@example.invalid",h=["Work key","Entry ID","Song #","Performer","Song","Original artist","Language","Round","Phase","Source","Video URL"];
 const row=["A:1","A",1,"TEST A","Song","Artist","Nepali","2027-01","demo","External URL","https://youtu.be/TEST_A"];
 let n=0;const ok=x=>{if(!x)throw Error("sync assertion "+(n+1));n++};
 const test=async(mode)=>{
  let written=0,locked=false,loaded=0;const cfg={enabled:true,spreadsheetId:id,sheetId:0,expectedTitle:title,expectedOwnerEmail:email,accessToken:"fixture-only",validLink:()=>true,
  withExclusiveSync:async fn=>{locked=true;try{return await fn()}finally{locked=false}},
  loadAuthorizedSnapshot:async()=>{ok(locked);loaded++;return {completeSnapshot:mode!=="incomplete",entries:[1],receipts:[]}},
  project:()=>[row],batch:()=>({requests:[{updateCells:{fields:"userEnteredValue,textFormatRuns"}}]}),
  fetcher:async(url,options)=>{ok(locked&&options.redirect==="manual"&&options.headers.Authorization==="Bearer fixture-only");
   let data;
   if(url.includes("/drive/v3/"))data={id,name:title,mimeType:"application/vnd.google-apps.spreadsheet",trashed:false,shared:mode==="shared",permissions:[{type:"user",role:"owner",emailAddress:mode==="owner"?"wrong@example.invalid":email}]};
   else if(url.includes("?fields="))data={spreadsheetId:id,properties:{title},sheets:[{properties:{sheetId:0,title:"Works",sheetType:"GRID",gridProperties:{rowCount:20,columnCount:mode==="structure"?12:11}}}]};
   else if(url.includes("A1%3AK1"))data={values:[mode==="header"?["wrong"]:h]};
   else if(url.endsWith(":batchUpdate")){written++;ok(options.method==="POST");data={spreadsheetId:id,replies:[{}]};}
   else data={values:mode==="readback"?[h]:[h,row]};
   return {ok:true,json:async()=>data};
  }};
  try{const r=await sync(cfg);ok(mode==="ok"&&r.workCount===1&&written===1&&loaded===1)}
  catch(e){const reasons={shared:"test_sheet_privacy_mismatch",owner:"test_sheet_privacy_mismatch",structure:"test_sheet_structure_mismatch",header:"sheet_header_mismatch",incomplete:"incomplete_snapshot",readback:"sheet_readback_mismatch"};if(!reasons[mode])throw e;ok(e.message===reasons[mode]);ok(written===(mode==="readback"?1:0));}
 };
 for(const m of ["ok","shared","owner","structure","header","incomplete","readback"])await test(m);
 return n;
}
console.log('Sheet transport mock assertions passed:',await syncMockChecks(syncReviewerSheetTEST));
