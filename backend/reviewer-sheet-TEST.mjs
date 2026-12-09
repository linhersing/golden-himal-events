// Isolated candidate: no route, no credentials, no production writes.
// Integration must use a single consistent authorized D1 snapshot, join receipt ownership,
// serialize writers and verify target tab/permissions and readback before publishing.
export function reviewerSheetRows(entries,receipts,validLink,origin){
 const id=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
 const key=(app,pos)=>app+":"+pos;
 const must=(ok,why)=>{if(!ok)throw Error(why)};
 const clean=(v)=>{must(typeof v==="string"&&v.trim().length>0&&v.length<=200,"invalid_text");return v};
 must(Array.isArray(entries)&&entries.length<=2000&&Array.isArray(receipts)&&typeof validLink==="function","invalid_snapshot");
 // This function receives a full server-authorized reviewer roster only.
 // Never pass arbitrary member input, raw Forms response or unrestricted organizer rows.
 must(origin==="https://goldenhimalpalace.com","invalid_origin");
 const linked=new Map(),files=new Set(),responseIds=new Set(),apps=new Set();
 for(const r of receipts){
   must(id.test(r.application_id)&&Number.isInteger(r.position)&&r.position>=1&&r.position<=5&&r.owner_verified===true,"invalid_receipt");
   must(/^[A-Za-z0-9_-]{1,160}$/.test(r.drive_file_id||"")&&/^[A-Za-z0-9_-]{1,160}$/.test(r.form_response_id||""),"invalid_receipt");
   const k=key(r.application_id,r.position);
   must(!linked.has(k)&&!files.has(r.drive_file_id)&&!responseIds.has(r.form_response_id),"duplicate_receipt");
   linked.set(k,r);files.add(r.drive_file_id);responseIds.add(r.form_response_id);
 }
 const result=[],seenReceipts=new Set();
 for(const a of entries){
   must(id.test(a.id)&&!apps.has(a.id),"duplicate_or_invalid_application");
   apps.add(a.id);
   must(!["withdrawn","rejected"].includes(a.status),"ineligible_application");
   const songs=a.demo_entries?.length?a.demo_entries:[{position:1,song_title:a.song_title,original_artist:a.original_artist,song_language:a.song_language,demo_url:a.demo_url}];
   must(Array.isArray(songs)&&songs.length>=1&&songs.length<=5,"invalid_song_count");
   const positions=new Set();
   for(const s of songs){
     const p=s.position;
     must(Number.isInteger(p)&&p>=1&&p<=songs.length&&!positions.has(p),"invalid_position");positions.add(p);
     const k=key(a.id,p),expected=origin+"/api/e2e/google-form-video?application="+a.id+"&position="+p;
     const url=s.demo_url;
     must(typeof url==="string"&&url.length<=2048&&validLink(url),"invalid_video_url");
     // Own-host links are reserved for exact server-authorized Forms playback only.
     // Existing R2 or other internal media are intentionally blocked pending integration.
     const authority=/^https:\/\/([a-z0-9.-]+)(?::443)?(?=\/|[?#]|$)/i.exec(url);
     must(authority&&!url.includes('\\'),'invalid_video_url');
     const host=authority[1].toLowerCase().replace(/\.$/,'');
     const internal=host==='goldenhimalpalace.com'||host.endsWith('.goldenhimalpalace.com');
     if(internal){must(url===expected&&linked.has(k),"private_video_mismatch");seenReceipts.add(k);}
     else must(!linked.has(k),"receipt_source_conflict");
     result.push([k,a.id,p,clean(a.stage_name),clean(s.song_title),clean(s.original_artist),clean(s.song_language),clean(a.round_code),clean(a.phase),internal?"Google Forms":"External URL",url]);
   }
   const first=songs.find(s=>s.position===1);
   must(first&&first.demo_url===a.demo_url&&first.song_title===a.song_title&&first.original_artist===a.original_artist&&first.song_language===a.song_language,"first_song_mismatch");
 }
 // Caller selects receipts for this eligible roster only. Never ignore unmatched rows.
 must(seenReceipts.size===linked.size,"orphan_receipt");
 return result.sort((a,b)=>a[1].localeCompare(b[1])||a[2]-b[2]);
}

export function reviewerSheetBatch(rows,{sheetId,gridRows,gridColumns,expectedHeader,existingHeader,completeSnapshot}){
 const header=["Work key","Entry ID","Song #","Performer","Song","Original artist","Language","Round","Phase","Source","Video URL"];
 if(!Array.isArray(rows))throw Error("invalid_rows");
 if(completeSnapshot!==true||!Number.isInteger(sheetId)||sheetId<0||!Number.isInteger(gridRows)||gridRows<rows.length+1||gridRows>10001||gridColumns!==11||!Array.isArray(expectedHeader)||!Array.isArray(existingHeader)||JSON.stringify(expectedHeader)!==JSON.stringify(header)||JSON.stringify(existingHeader)!==JSON.stringify(header))throw Error("sheet_guard");
 if(!Array.isArray(rows)||rows.some(r=>!Array.isArray(r)||r.length!==11)||new Set(rows.map(r=>r[0])).size!==rows.length)throw Error("invalid_rows");
 // Typed stringValue: never evaluate contestant content as formulas.
 // Full atomic replacement on a dedicated machine-owned tab, not a notes/scores tab.
 return {requests:[{updateCells:{range:{sheetId,startRowIndex:0,endRowIndex:gridRows,startColumnIndex:0,endColumnIndex:11},rows:[header,...rows].map((row,i)=>({values:row.map((v,j)=>({userEnteredValue:typeof v==="number"?{numberValue:v}:{stringValue:v},...(i>0&&j===10?{textFormatRuns:[{startIndex:0,format:{link:{uri:v}}}]}:{})}))})),fields:"userEnteredValue,textFormatRuns"}}]};
}
