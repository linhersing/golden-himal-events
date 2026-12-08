import {reviewerSheetRows,reviewerSheetBatch} from '../backend/reviewer-sheet-TEST.mjs';
async function runTests(project,batch){
 let n=0;const ok=(x)=>{if(!x)throw Error("assertion "+(n+1));n++};const bad=(f,e)=>{try{f()}catch(x){ok(x.message===e);return}throw Error("expected "+e)};
 const A="11111111-1111-4111-8111-111111111111",B="22222222-2222-4222-8222-222222222222",origin="https://goldenhimalpalace.com";
 const local=(a,p)=>origin+"/api/e2e/google-form-video?application="+a+"&position="+p;
 // Injected fixture guard; actual caller must use repo validPerformanceLink.
 const valid=v=>/^https:\/\/[^\s/]+\/[^\s]+$/.test(v);
 const s=(p,url,title="Test Song "+p)=>({position:p,song_title:title,original_artist:"TEST Artist",song_language:"Nepali",demo_url:url});
 const a=(id,ss)=>({id,stage_name:"=TEST same name",round_code:"2027-01",phase:"demo",status:"approved",...ss[0],demo_entries:ss});
 const first=a(A,[s(1,"https://youtu.be/TEST_A"),s(2,local(A,2))]),second=a(B,[s(1,"https://www.tiktok.com/@TEST/video/123")]);
 const receipt={application_id:A,position:2,owner_verified:true,drive_file_id:"private-test-A2",form_response_id:"response-A2"};
 const run=(e=[first,second],r=[receipt])=>project(e,r,valid,origin);
 const rows=run();ok(rows.length===3);ok(rows[1][0]===A+":2"&&rows[1][10]===local(A,2));ok(rows[2][1]===B&&rows[2][10].includes("tiktok"));ok(JSON.stringify(run([second,first]))===JSON.stringify(rows));ok(!JSON.stringify(rows).includes("private-test-A2"));ok(!JSON.stringify(rows).includes("response-A2"));
 const edited=a(A,[s(1,"https://www.instagram.com/reel/TEST_A/"),s(2,local(A,2))]);const updated=run([edited,second]);ok(updated[0][0]===rows[0][0]&&updated[0][10]!==rows[0][10]);
 bad(()=>run([first,first]),"duplicate_or_invalid_application");bad(()=>run([first,second],[]),"private_video_mismatch");
 bad(()=>run([a(A,[s(1,"https://goldenhimalpalace.com:443/api/e2e/google-form-video?application="+B+"&position=1"),s(2,local(A,2))]),second]),"private_video_mismatch");
 bad(()=>run([a(A,[s(1,"https://www.goldenhimalpalace.com/api/e2e/google-form-video?application="+B+"&position=1"),s(2,local(A,2))]),second]),"private_video_mismatch");
 bad(()=>run([a(A,[s(1,"https://%67oldenhimalpalace.com/api/e2e/google-form-video?application="+B+"&position=1"),s(2,local(A,2))]),second]),"invalid_video_url");
 bad(()=>run([a(A,[s(1,local(B,1)),s(2,local(A,2))]),second]),"private_video_mismatch");
 bad(()=>run([first,second],[{...receipt,owner_verified:false}]),"invalid_receipt");
 bad(()=>run([first,second],[receipt,{...receipt,application_id:B,position:1}]),"duplicate_receipt");
 bad(()=>run([a(A,[s(1,"https://youtu.be/TEST_A"),s(2,"https://youtu.be/TEST_A2")]),second]),"receipt_source_conflict");
 bad(()=>run([first,{...second,status:"withdrawn"}]),"ineligible_application");
 bad(()=>run([{...first,demo_url:"https://youtu.be/OTHER"},second]),"first_song_mismatch");
 bad(()=>run([a(A,[s(1,"https://youtu.be/TEST_A"),s(1,local(A,2))]),second]),"invalid_position");
 bad(()=>run([second]),"orphan_receipt");
 const h=["Work key","Entry ID","Song #","Performer","Song","Original artist","Language","Round","Phase","Source","Video URL"];
 const cfg={sheetId:10,gridRows:20,gridColumns:11,expectedHeader:h,existingHeader:h,completeSnapshot:true};
 const b=batch(rows,cfg).requests[0].updateCells;ok(b.rows.length===4);ok(b.range.endRowIndex===20&&b.fields==="userEnteredValue,textFormatRuns");ok(b.rows[1].values[3].userEnteredValue.stringValue==="=TEST same name");ok(!JSON.stringify(b).includes("formulaValue"));ok(b.rows[1].values[10].textFormatRuns[0].format.link.uri===rows[0][10]);ok(b.rows[1].values[2].userEnteredValue.numberValue===1);
 bad(()=>batch(rows,{...cfg,completeSnapshot:false}),"sheet_guard");
 bad(()=>batch(rows,{...cfg,existingHeader:["wrong"]}),"sheet_guard");
 bad(()=>batch(rows,{...cfg,gridRows:3}),"sheet_guard");
 bad(()=>batch([rows[0],rows[0]],cfg),"invalid_rows");
 ok(batch([],{...cfg}).requests[0].updateCells.rows.length===1);
 return n;
}
console.log('Reviewer sheet mock assertions passed:',await runTests(reviewerSheetRows,reviewerSheetBatch));
