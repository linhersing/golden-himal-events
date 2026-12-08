// TEST-only Sheets transport. No live tokens, endpoints or scheduler configured.
import {reviewerSheetRows,reviewerSheetBatch} from './reviewer-sheet-TEST.mjs';
export async function syncReviewerSheetTEST({enabled,spreadsheetId,sheetId,expectedTitle,expectedOwnerEmail,accessToken,fetcher,withExclusiveSync,loadAuthorizedSnapshot,validLink,project=reviewerSheetRows,batch=reviewerSheetBatch}){
 const must=(ok,reason)=>{if(!ok)throw Error(reason)};
 must(enabled===true&&/^[A-Za-z0-9_-]{10,160}$/.test(spreadsheetId||"")&&Number.isInteger(sheetId)&&sheetId>=0&&typeof expectedTitle==="string"&&expectedTitle.includes("TEST ONLY")&&typeof expectedOwnerEmail==="string"&&expectedOwnerEmail.includes("@")&&typeof accessToken==="string"&&accessToken.length>0&&typeof fetcher==="function"&&typeof withExclusiveSync==="function"&&typeof loadAuthorizedSnapshot==="function","test_config_required");
 // Server-only, isolated TEST. Caller must implement a durable exclusive writer lease,
 // verify a complete reviewer-authorized D1 snapshot and join receipt ownership.
 const result=await withExclusiveSync(async()=>{
  const header=["Work key","Entry ID","Song #","Performer","Song","Original artist","Language","Round","Phase","Source","Video URL"];
  const get=async(url,body)=>{
   const response=await fetcher(url,{method:body===undefined?"GET":"POST",redirect:"error",headers:{Authorization:"Bearer "+accessToken,...(body===undefined?{}:{"Content-Type":"application/json"})},...(body===undefined?{}:{body:JSON.stringify(body)})});
   must(response?.ok===true,"sheet_api_failed");
   return response.json();
  };
  const file=await get("https://www.googleapis.com/drive/v3/files/"+spreadsheetId+"?fields=id,name,mimeType,trashed,shared,permissions(type,role,emailAddress)");
  must(file.id===spreadsheetId&&file.name===expectedTitle&&file.mimeType==="application/vnd.google-apps.spreadsheet"&&file.trashed===false&&file.shared===false&&Array.isArray(file.permissions)&&file.permissions.length===1&&file.permissions[0].type==="user"&&file.permissions[0].role==="owner"&&file.permissions[0].emailAddress?.toLowerCase()===expectedOwnerEmail.toLowerCase(),"test_sheet_privacy_mismatch");
  const base="https://sheets.googleapis.com/v4/spreadsheets/"+spreadsheetId;
  const meta=await get(base+"?fields=spreadsheetId,properties(title),sheets(properties(sheetId,title,sheetType,gridProperties(rowCount,columnCount)))");
  const tab=meta.sheets?.[0]?.properties;
  must(meta.spreadsheetId===spreadsheetId&&meta.properties?.title===expectedTitle&&meta.sheets?.length===1&&tab?.sheetId===sheetId&&tab.title==="Works"&&tab.sheetType==="GRID"&&tab.gridProperties?.columnCount===11&&Number.isInteger(tab.gridProperties?.rowCount)&&tab.gridProperties.rowCount>=1&&tab.gridProperties.rowCount<=10001,"test_sheet_structure_mismatch");
  const readRange=range=>get(base+"/values/"+encodeURIComponent(range)+"?valueRenderOption=UNFORMATTED_VALUE");
  const previous=await readRange("Works!A1:K1");
  must(JSON.stringify(previous.values?.[0])===JSON.stringify(header),"sheet_header_mismatch");
  const snap=await loadAuthorizedSnapshot();
  must(snap?.completeSnapshot===true,"incomplete_snapshot");
  const rows=project(snap.entries,snap.receipts,validLink,"https://goldenhimalpalace.com");
  const payload=batch(rows,{sheetId,gridRows:tab.gridProperties.rowCount,gridColumns:11,expectedHeader:header,existingHeader:previous.values[0],completeSnapshot:true});
  const wrote=await get(base+":batchUpdate",payload);
  must(wrote.spreadsheetId===spreadsheetId&&Array.isArray(wrote.replies)&&wrote.replies.length===1,"sheet_write_unconfirmed");
  const observed=await readRange("Works!A1:K"+tab.gridProperties.rowCount);
  must(JSON.stringify(observed.values)===JSON.stringify([header,...rows]),"sheet_readback_mismatch");
  return {ok:true,workCount:rows.length,testOnly:true};
 });
 must(result?.ok===true,"lease_or_sync_unconfirmed");
 return result;
}
