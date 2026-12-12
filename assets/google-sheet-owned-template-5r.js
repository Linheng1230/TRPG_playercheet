/* Original D&D 5R workbook v0.1. Independent layout and data only.
 * All values come from the shared canonical projection. No rules or external template assets. */
(function(root,factory){
 if(typeof module==="object"&&module.exports)module.exports=factory(require("./google-sheet-sync-5r.js"));
 else root.GoogleSheetOwnedTemplate5R=factory(root.GoogleSheetSync5R);
})(typeof globalThis!=="undefined"?globalThis:this,function(P){
 "use strict";
 const CONTRACT="dnd5r-owned-v1";
 const TABS=["角色總覽","屬性與技能","法術資源","職業與特性","裝備與物品","法術清單","生物與坐騎","冒險筆記","同步契約"];
 const summary=["name","player","hpMax","hpCurrent","tempHP","ac","initiative","speed","passive","pb"];
 const abilities=["str","dex","con","int","wis","cha"];
 const skills=["運動","雜技","巧手","隱匿","奧秘","歷史","調查","自然","宗教","動物馴養","洞悉","醫藥","察覺","求生","欺瞞","威嚇","表演","說服"];
 const id=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
 const typed=v=>typeof v==="number"?{numberValue:v}:typeof v==="boolean"?{boolValue:v}:{stringValue:v};
 const address=a=>{const m=/^([A-Z]+)([1-9]\d*)$/.exec(a);let c=0;for(const ch of m[1])c=c*26+ch.charCodeAt(0)-64;return {rowIndex:+m[2]-1,columnIndex:c-1};};
 function destination(tabs){
  if(!Array.isArray(tabs))throw Error("Missing tab metadata");
  const out={};
  for(const title of TABS){
   const m=tabs.filter(t=>t.title===title);
   if(m.length!==1||!Number.isSafeInteger(m[0].sheetId)||m[0].sheetId<0)throw Error("Missing or ambiguous original template tab: "+title);
   out[title]=m[0].sheetId;
  }
  if(new Set(Object.values(out)).size!==TABS.length)throw Error("Duplicate sheet identity");
  return out;
 }
 function selectAdapter({kind,contract,rightsConfirmed,blankTemplateVerified}){
  if(rightsConfirmed!==true||blankTemplateVerified!==true)throw Error("Template rights or clean verification required");
  if(kind==="player"&&contract===P.VERSION)return "player-v551";
  if(kind==="owned"&&contract===CONTRACT)return "owned-v1";
  throw Error("Unsupported template contract; do not guess cells");
 }
 function plan({snapshot,identity,revision,tabs,existing}){
  const d=destination(tabs);
  if(!id(identity?.accountKey)||!id(identity?.characterId)||!Number.isSafeInteger(revision)||revision<1)throw Error("Invalid identity/revision");
  if(existing?.contract!==CONTRACT||existing.accountKey!==identity.accountKey||existing.characterId!==identity.characterId||!Number.isSafeInteger(existing.revision)||existing.revision<0)throw Error("Wrong bound sheet");
  if(existing.revision>=revision)throw Error("Stale or same revision; verify before update");
  const source=P.coreValues(snapshot).concat(P.skillValues(snapshot));
  const vals=new Map(source.map(x=>[x.key,x.value]));
  const expected=[];
  const put=(tab,cell,key)=>{if(!vals.has(key))throw Error("Missing projection "+key);expected.push({tab,cell,value:vals.get(key),key});};
  summary.forEach((k,i)=>put("角色總覽","B"+(i+5),k));
  abilities.forEach((k,i)=>["score","mod","save","proficient"].forEach((p,j)=>put("屬性與技能","BCDE"[j]+(i+5),k+"."+p)));
  skills.forEach((k,i)=>["bonus","training"].forEach((p,j)=>put("屬性與技能","BC"[j]+(i+13),"skill."+k+"."+p)));
  if(expected.length!==source.length||new Set(expected.map(x=>x.key)).size!==source.length)throw Error("Incomplete core mapping");
  P.slotValues(snapshot).forEach((slot,i)=>["level","total","used"].forEach((p,j)=>expected.push({tab:"法術資源",cell:"BCD"[j]+(i+5),key:slot.key+"."+p,value:slot[p]})));
  expected.push({tab:"同步契約",cell:"B8",key:"revision",value:revision});
  const requests=expected.map(x=>({updateCells:{start:{sheetId:d[x.tab],...address(x.cell)},rows:[{values:[{userEnteredValue:typed(x.value)}]}],fields:"userEnteredValue"}}));
  return {contract:CONTRACT,identity:{...identity},revision,expected,requests,previewOnly:true,readyForLive:false,unsupported:["class/species/background/feats","equipment","spell list and casting profiles","creature instances","portrait","class resources","OAuth and exclusive cloud write coordinator"]};
 }
 function verify(plan,actual){
  if(plan?.contract!==CONTRACT||!actual)throw Error("Wrong projection");
  const mismatches=plan.expected.filter(x=>!Object.hasOwn(actual[x.tab]||{},x.cell)||actual[x.tab][x.cell]!==x.value);
  return {ok:mismatches.length===0,mismatches,previewOnly:true,readyForLive:false};
 }
 return Object.freeze({CONTRACT,TABS:Object.freeze(TABS),selectAdapter,plan,verify});
});
