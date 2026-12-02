/* Same-file update transport, deliberately NOT loaded by the production page.
 * A cloud-owner exclusive coordinator must supply the saved snapshot and revision.
 * No token storage, OAuth activation, copy, sharing, automatic retries or UI writes. */
(function(root,factory){
 if(typeof module==="object"&&module.exports)module.exports=factory(require("./google-sheet-sync-5r.js"));
 else root.GoogleSheetTransport5R=factory(root.GoogleSheetSync5R);
})(typeof globalThis!=="undefined"?globalThis:this,function(planner){
 "use strict";
 const MIME="application/vnd.google-apps.spreadsheet";
 const id=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
 const enc=encodeURIComponent;
 const stop=code=>{throw Error(code);};
 function createApi({accessToken,fetchImpl=globalThis.fetch}){
  if(typeof accessToken!=="string"||!accessToken||/[\r\n]/.test(accessToken)||typeof fetchImpl!=="function")stop("GOOGLE_AUTH_REQUIRED");
  async function call(url,body){
   let res;
   try{res=await fetchImpl(url,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+accessToken,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:"no-store",redirect:"error",credentials:"omit"});}
   catch{stop("GOOGLE_NETWORK_UNCERTAIN");}
   if(!res.ok)stop(res.status===401?"GOOGLE_AUTH_EXPIRED":res.status===403?"GOOGLE_PERMISSION_DENIED":res.status===404?"GOOGLE_FILE_NOT_FOUND":res.status===429?"GOOGLE_RATE_LIMIT":"GOOGLE_API_"+res.status);
   try{return await res.json();}catch{stop("GOOGLE_INVALID_RESPONSE");}
  }
  const sheet=fileId=>{if(!id(fileId))stop("INVALID_FILE_ID");return "https://sheets.googleapis.com/v4/spreadsheets/"+enc(fileId);};
  return Object.freeze({
   getFile(fileId){if(!id(fileId))stop("INVALID_FILE_ID");return call("https://www.googleapis.com/drive/v3/files/"+enc(fileId)+"?fields="+enc("id,mimeType,trashed,ownedByMe,capabilities(canEdit),appProperties"));},
   getGrid(fileId,ranges){const query=new URLSearchParams({fields:"spreadsheetId,sheets(properties(sheetId,title,hidden,gridProperties),conditionalFormats,data(startRow,startColumn,rowData(values(effectiveValue,userEnteredValue,note,dataValidation))) )".replace(/ /g,""),includeGridData:"true"});for(const range of ranges)query.append("ranges",range);return call(sheet(fileId)+"?"+query.toString());},
   write(fileId,requests){if(!Array.isArray(requests)||!requests.length)stop("INVALID_BATCH");return call(sheet(fileId)+":batchUpdate",{requests});}
  });
 }
 function col(n){let s="";for(;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;}
 const value=c=>{const v=c?.effectiveValue;if(v?.errorValue)return Symbol("error");return v?.numberValue??v?.boolValue??v?.stringValue??"";};
 function cellMap(sheet){const out={};for(const d of sheet.data||[])for(const [i,row] of(d.rowData||[]).entries())for(const[j,c]of(row.values||[]).entries())out[col((d.startColumn||0)+j+1)+((d.startRow||0)+i+1)]=c;return out;}
 const PRE=["'角色卡'!C7:C7","'角色簡卡'!B7:B7","'法術表'!F6:F6","'網站同步資料'!A1:B4"];
 const READ=["'角色卡'!C7:C7","'角色卡'!P7:P7","'角色卡'!G15:W20","'角色卡'!AB25:AB25","'角色卡'!X27:AN27","'角色卡'!AY18:AY18","'角色卡'!C27:N47","'角色簡卡'!B7:V17","'法術表'!F6:M13","'網站同步資料'!A1:B104"];
 function tabs(grid,fileId){
  if(grid?.spreadsheetId!==fileId||!Array.isArray(grid.sheets))stop("WRONG_SHEET");
  const names=["角色卡","角色簡卡","法術表",planner.DATA_TAB],out={};
  for(const n of names){const found=grid.sheets.filter(x=>x.properties?.title===n);if(found.length!==1)stop("TEMPLATE_TAB_MISMATCH");out[n]=found[0];}
  if(new Set(names.map(n=>out[n].properties.sheetId)).size!==4||out[planner.DATA_TAB].properties.hidden!==true)stop("TEMPLATE_TAB_MISMATCH");
  return out;
 }
 function verifyBinding(file,fileId,templateId,identity){
  if(!id(fileId)||!id(templateId)||fileId===templateId||!id(identity?.accountKey)||!id(identity?.characterId))stop("INVALID_BINDING");
  if(file?.id!==fileId||file.mimeType!==MIME||file.trashed!==false||file.ownedByMe!==true||file.capabilities?.canEdit!==true||file.appProperties?.dnd5rAccount!==identity.accountKey||file.appProperties?.dnd5rCharacter!==identity.characterId)stop("FILE_BINDING_MISMATCH");
 }
 function readRevision(tab,identity){
  const a=cellMap(tab);
  if(value(a.A1)!=="contract"||value(a.B1)!==planner.VERSION||value(a.A2)!=="account"||value(a.B2)!==identity.accountKey||value(a.A3)!=="character"||value(a.B3)!==identity.characterId||value(a.A4)!=="revision")stop("SHEET_BINDING_MISMATCH");
  const r=value(a.B4);if(!Number.isSafeInteger(r)||r<0)stop("INVALID_SHEET_REVISION");return r;
 }
 function verifyResult(grid,fileId,plan){
  const t=tabs(grid,fileId),main=cellMap(t["角色卡"]),mini=cellMap(t["角色簡卡"]),spell=cellMap(t["法術表"]),data=cellMap(t[planner.DATA_TAB]);
  if(readRevision(t[planner.DATA_TAB],plan.identity)!==plan.revision)return false;
  // Absent blank strings are valid in the API response; missing nonblank values fail.
  if(plan.expected.some(x=>value(main[x.cell])!==x.value))return false;
  const pairs=[["L7","AA27"],["S7","AN27"],["B14","C46"],["B15","C47"],...Array.from({length:6},(_,i)=>[["D"+(7+i),"G"+(15+i)],["F"+(7+i),"J"+(15+i)],["I"+(7+i),"W"+(15+i)]]).flat(),...Array.from({length:9},(_,i)=>[["P"+(9+i),"C"+(27+i)],["V"+(9+i),"C"+(36+i)]]).flat()];
  if(pairs.some(([a,b])=>value(mini[a])!==value(main[b])))return false;
  if(plan.spell.slots.some(x=>value(spell[x.cell])!==(x.available?x.used:"")||(spell[x.cell]?.dataValidation?.condition?.type??"")!==(x.available?"BOOLEAN":"")))return false;
  if(value(spell.H13)!==plan.spell.levelText||spell.F6?.note!==planner.SLOT_NOTE)return false;
  if(plan.spell.expectedData.some((row,i)=>value(data["A"+(plan.spell.dataStartRow+i+1)])!==row[0]||value(data["B"+(plan.spell.dataStartRow+i+1)])!==row[1]))return false;
  return true;
 }
 async function updateExistingPreview({api,withExclusiveWrite,identity,fileId,templateId}){
  if(!planner||!api||typeof withExclusiveWrite!=="function"||!id(fileId)||!id(templateId)||fileId===templateId||!id(identity?.accountKey)||!id(identity?.characterId))stop("SYNC_NOT_AUTHORIZED");
  // This callback is an integration contract, NOT an implemented server lock.
  // It must hold an authenticated cloud owner/character lock for the entire operation.
  return withExclusiveWrite({identity,fileId},async lease=>{
   if(!lease||lease.identity?.accountKey!==identity.accountKey||lease.identity?.characterId!==identity.characterId||lease.fileId!==fileId||!Number.isSafeInteger(lease.revision)||lease.revision<1||typeof lease.assertCurrent!=="function"||!lease.snapshot)stop("INVALID_CLOUD_LEASE");
   await lease.assertCurrent();
   verifyBinding(await api.getFile(fileId),fileId,templateId,identity);
   const t=tabs(await api.getGrid(fileId,PRE),fileId),data=t[planner.DATA_TAB],sp=t["法術表"];
   const before=readRevision(data,identity);
   if(before>lease.revision)stop("STALE_REVISION");
   const plan=planner.planCoreWithSlots({snapshot:lease.snapshot,identity,revision:lease.revision,mainSheetId:t["角色卡"].properties.sheetId,spellSheetId:sp.properties.sheetId,dataSheetId:data.properties.sheetId,dataRowCount:data.properties.gridProperties.rowCount,conditionalFormats:sp.conditionalFormats||[],installedNote:cellMap(sp).F6?.note||""});
   await lease.assertCurrent();
   if(before===lease.revision){
    if(!verifyResult(await api.getGrid(fileId,READ),fileId,plan))stop("SAME_REVISION_DIVERGED");
    await lease.assertCurrent();
    return {fileId,revision:lease.revision,verified:true,unchanged:true,previewOnly:true,readyForLive:false};
   }
   let uncertain=false;
   try{const response=await api.write(fileId,plan.requests);if(response?.spreadsheetId!==fileId)uncertain=true;}catch{uncertain=true;}
   // Never retry writes automatically; even an ambiguous response may have committed.
   let verified=false;
   try{verified=verifyResult(await api.getGrid(fileId,READ),fileId,plan);}catch{}
   if(!verified)stop(uncertain?"WRITE_OUTCOME_UNCERTAIN":"READBACK_MISMATCH");
   await lease.assertCurrent();
   return {fileId,revision:lease.revision,verified:true,unchanged:false,recoveredResponse:uncertain,previewOnly:true,readyForLive:false};
  });
 }
 return Object.freeze({createApi,updateExistingPreview,verifyResult});
});
