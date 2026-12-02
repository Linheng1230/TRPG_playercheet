"use strict";
const assert=require("node:assert/strict");
const P=require("../assets/google-sheet-sync-5r.js");
const T=require("../assets/google-sheet-transport-5r.js");
const identity={accountKey:"qa-owner",characterId:"qa-char"},fileId="qa-sheet",templateId="qa-template";
const snapshot={name:"QA",player:"",hp:31,currentHP:20,tempHP:0,ac:{total:17},initiative:1,speed:30,passive:13,proficiency:2,abilities:["str","dex","con","int","wis","cha"].map(key=>({key,score:12,mod:1,save:1,proficient:false})),skills:["運動","雜技","巧手","隱匿","奧秘","歷史","調查","自然","宗教","動物馴養","洞悉","醫藥","察覺","求生","欺瞞","威嚇","表演","說服"].map(rawName=>({rawName,bonus:1,proficient:false,expert:false,parts:[]})),spellStore:{slots:[{key:"l1",level:1,total:4,used:2},{key:"pact",level:2,total:2,used:1}]}};
const typed=v=>typeof v==="number"?{numberValue:v}:typeof v==="boolean"?{boolValue:v}:{stringValue:v};
const pairs=[["L7","AA27"],["S7","AN27"],["B14","C46"],["B15","C47"],...Array.from({length:6},(_,i)=>[["D"+(7+i),"G"+(15+i)],["F"+(7+i),"J"+(15+i)],["I"+(7+i),"W"+(15+i)]]).flat(),...Array.from({length:9},(_,i)=>[["P"+(9+i),"C"+(27+i)],["V"+(9+i),"C"+(36+i)]]).flat()];
function grid(revision,{wrongIdentity=false,mismatch=false}={}){
 const plan=P.planCoreWithSlots({snapshot,identity,revision,mainSheetId:1,spellSheetId:3,dataSheetId:4,dataRowCount:104,conditionalFormats:[],installedNote:P.SLOT_NOTE});
 const main=Object.fromEntries(plan.expected.map(x=>[x.cell,{effectiveValue:typed(x.value)}]));
 if(mismatch)main.AN27={effectiveValue:typed(99)};
 const mini=Object.fromEntries(pairs.map(([a,b])=>[a,{...main[b]}]));
 const spell=Object.fromEntries(plan.spell.slots.map(x=>[x.cell,x.available?{effectiveValue:typed(x.used),dataValidation:{condition:{type:"BOOLEAN"}}}:{}]));
 spell.F6={note:P.SLOT_NOTE};spell.H13={effectiveValue:typed(plan.spell.levelText)};
 const data={A1:{effectiveValue:typed("contract")},B1:{effectiveValue:typed(P.VERSION)},A2:{effectiveValue:typed("account")},B2:{effectiveValue:typed(wrongIdentity?"wrong":identity.accountKey)},A3:{effectiveValue:typed("character")},B3:{effectiveValue:typed(identity.characterId)},A4:{effectiveValue:typed("revision")},B4:{effectiveValue:typed(revision)}};
 for(const [i,row]of plan.spell.expectedData.entries()){data["A"+(75+i)]={effectiveValue:typed(row[0])};data["B"+(75+i)]={effectiveValue:typed(row[1])};}
 function tab(title,sheetId,cells,hidden=false){return {properties:{title,sheetId,hidden,gridProperties:{rowCount:104,columnCount:100}},conditionalFormats:[],data:Object.entries(cells).map(([key,c])=>{const m=/^([A-Z]+)(\d+)$/.exec(key);let col=0;for(const ch of m[1])col=col*26+ch.charCodeAt(0)-64;return {startRow:+m[2]-1,startColumn:col-1,rowData:[{values:[c]}]};})};}
 return {spreadsheetId:fileId,sheets:[tab("角色卡",1,main),tab("角色簡卡",2,mini),tab("法術表",3,spell),tab(P.DATA_TAB,4,data,true)]};
}
function fixture({before=1,revision=2,wrongOwner=false,wrongIdentity=false,uncertain=false,notCommitted=false,mismatch=false,leaseLost=false}={}){
 let writes=0,checks=0,reads=0;
 const api={getFile:async()=>({id:fileId,mimeType:"application/vnd.google-apps.spreadsheet",ownedByMe:true,trashed:false,capabilities:{canEdit:true},appProperties:{dnd5rAccount:wrongOwner?"other":identity.accountKey,dnd5rCharacter:identity.characterId}}),getGrid:async()=>{reads++;return grid(writes&&!notCommitted?revision:before,{wrongIdentity,mismatch:reads>1&&mismatch});},write:async(f,requests)=>{assert.equal(f,fileId);assert.equal(requests.length,100);writes++;if(uncertain)throw Error("network");return {spreadsheetId:fileId};}};
 const withExclusiveWrite=async(key,fn)=>{assert.deepEqual(key,{identity,fileId});return fn({identity,fileId,revision,snapshot,assertCurrent:async()=>{checks++;if(leaseLost&&checks===2)throw Error("LEASE_LOST");}});};
 return {args:{api,withExclusiveWrite,identity,fileId,templateId},counts:()=>({writes,checks,reads})};
}
(async()=>{
 let f=fixture(),r=await T.updateExistingPreview(f.args);assert.equal(r.verified,true);assert.equal(r.readyForLive,false);assert.equal(f.counts().writes,1);
 f=fixture({before:2});r=await T.updateExistingPreview(f.args);assert.equal(r.unchanged,true);assert.equal(f.counts().writes,0);
 for(const [options,pattern]of [[{before:3},/STALE_REVISION/],[{wrongOwner:true},/FILE_BINDING_MISMATCH/],[{wrongIdentity:true},/SHEET_BINDING_MISMATCH/],[{leaseLost:true},/LEASE_LOST/],[{before:2,mismatch:true},/SAME_REVISION_DIVERGED/]]){
  f=fixture(options);await assert.rejects(()=>T.updateExistingPreview(f.args),pattern);assert.equal(f.counts().writes,0);
 }
 f=fixture({uncertain:true});r=await T.updateExistingPreview(f.args);assert.equal(r.recoveredResponse,true);assert.equal(f.counts().writes,1);
 f=fixture({uncertain:true,notCommitted:true});await assert.rejects(()=>T.updateExistingPreview(f.args),/WRITE_OUTCOME_UNCERTAIN/);assert.equal(f.counts().writes,1);
 f=fixture({mismatch:true});await assert.rejects(()=>T.updateExistingPreview(f.args),/READBACK_MISMATCH/);assert.equal(f.counts().writes,1);
 await assert.rejects(()=>T.updateExistingPreview({...f.args,withExclusiveWrite:null}),/SYNC_NOT_AUTHORIZED/);
 await assert.rejects(()=>T.updateExistingPreview({...f.args,templateId:fileId}),/SYNC_NOT_AUTHORIZED/);
 const seen=[];
 const api=T.createApi({accessToken:"synthetic-test-token",fetchImpl:async(url,opts)=>{seen.push({url,opts});return {ok:true,json:async()=>({spreadsheetId:fileId})};}});
 await api.getFile(fileId);await api.getGrid(fileId,["'角色卡'!C7:C7"]);await api.write(fileId,[{updateCells:{}}]);
 assert.equal(seen.length,3);assert(seen.every(x=>x.opts.headers.Authorization==="Bearer synthetic-test-token"&&x.opts.redirect==="error"&&x.opts.credentials==="omit"));
 assert.equal(new URL(seen[0].url).hostname,"www.googleapis.com");assert.equal(new URL(seen[1].url).hostname,"sheets.googleapis.com");assert.equal(seen[2].opts.method,"POST");
 assert.throws(()=>api.getFile("../wrong"),/INVALID_FILE_ID/);
 const expired=T.createApi({accessToken:"test",fetchImpl:async()=>({ok:false,status:401})});await assert.rejects(()=>expired.getFile(fileId),/GOOGLE_AUTH_EXPIRED/);
 console.log("PASS same-file transport: revision/owner/lease guards, idempotent readback, uncertain write recovery without retry, readback divergence, fixed API origins, token expiry. Mock only; no live OAuth or writes.");
})().catch(e=>{console.error(e);process.exitCode=1;});
