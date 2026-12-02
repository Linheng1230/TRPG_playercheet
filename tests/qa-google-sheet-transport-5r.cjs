"use strict";
const assert=require("node:assert/strict");
const P=require("../assets/google-sheet-sync-5r.js");
const T=require("../assets/google-sheet-transport-5r.js");
const identity={accountKey:"qa-owner",characterId:"qa-char"},fileId="qa-sheet",templateId="qa-template";
const snapshot={name:"QA",player:"",ruleset:"D&D 5e（2014）",className:"法師 3／邪術師 3",level:6,species:"人類",background:"侍僧",hp:31,currentHP:20,tempHP:0,ac:{total:17},initiative:1,speed:30,passive:13,proficiency:2,abilities:["str","dex","con","int","wis","cha"].map(key=>({key,score:12,mod:1,save:1,proficient:false})),skills:["運動","雜技","巧手","隱匿","奧秘","歷史","調查","自然","宗教","動物馴養","洞悉","醫藥","察覺","求生","欺瞞","威嚇","表演","說服"].map(rawName=>({rawName,bonus:1,proficient:false,expert:false,parts:[]})),spellStore:{rows:[{name:"測試法術",eng:"QA Spell",level:1,available:true,school:"測試",time:"動作",range:"自身",duration:"即效",components:"聲音",effect:"測試效果",concentration:false,ritual:false,source:"法師",origins:["測試"]}],profiles:[{name:"法師",dc:14,attack:6},{name:"邪術師",dc:13,attack:5}],slots:[{key:"l1",level:1,total:4,used:2},{key:"pact",level:2,total:2,used:1}]}};
const typed=v=>typeof v==="number"?{numberValue:v}:typeof v==="boolean"?{boolValue:v}:{stringValue:v};
const pairs=[["L7","AA27"],["S7","AN27"],["B14","C46"],["B15","C47"],...Array.from({length:6},(_,i)=>[["D"+(7+i),"G"+(15+i)],["F"+(7+i),"J"+(15+i)],["I"+(7+i),"W"+(15+i)]]).flat(),...Array.from({length:9},(_,i)=>[["P"+(9+i),"C"+(27+i)],["V"+(9+i),"C"+(36+i)]]).flat()];
const options={classes:["法師-Wizard","契術師-Warlock"],species:["人類 Human"],backgrounds:["侍僧 Acolyte"]};
const spellOptions={catalog:[{name:"測試法術",eng:"QA Spell",level:1}],filters:Array.from({length:10},(_,i)=>i===1?["測試法術"]:[]),sources:["法師","其他"]};
const sections=[[18,27],[33,42],[48,55],[61,68],[74,81],[87,94],[100,105],[111,116],[122,125],[131,134]];
const spellLayout=sections.flatMap(([a,b],level)=>Array.from({length:b-a+1},(_,i)=>a+i).flatMap(r=>[{cell:"C"+r,type:"BOOLEAN",range:""},{cell:"D"+r,type:"ONE_OF_RANGE",range:"='索引資料'!$E$3:$E$14"},{cell:"E"+r,type:"ONE_OF_RANGE",range:"='法術篩選'!$"+String.fromCharCode(65+level)+"$2:$"+String.fromCharCode(65+level)+"$200"}]));
function grid(revision,{wrongIdentity=false,mismatch=false,profileMismatch=false,missingValidation=false,wrongOptions=false,spellMismatch=false,wrongSpellLayout=false,identity:who=identity,fileId:target=fileId}={}){
 const plan=P.planV551ActiveSpells({options,spellOptions,spellLayout,snapshot,identity:who,revision,mainSheetId:1,spellSheetId:3,dataSheetId:4,dataRowCount:119,conditionalFormats:[],installedNote:P.SLOT_NOTE});
 const main=Object.fromEntries(plan.expected.map(x=>[x.cell,{effectiveValue:typed(x.value)}]));
 if(mismatch)main.AN27={effectiveValue:typed(99)};
 const mini=Object.fromEntries(pairs.map(([a,b])=>[a,{...main[b]}]));
 const spell=Object.fromEntries(plan.spell.slots.map(x=>[x.cell,x.available?{effectiveValue:typed(x.used),dataValidation:{condition:{type:"BOOLEAN"}}}:{}]));
 spell.F6={note:P.SLOT_NOTE};spell.H13={effectiveValue:typed(plan.spell.levelText)};
 const data={A1:{effectiveValue:typed("contract")},B1:{effectiveValue:typed(P.VERSION)},A2:{effectiveValue:typed("account")},B2:{effectiveValue:typed(wrongIdentity?"wrong":who.accountKey)},A3:{effectiveValue:typed("character")},B3:{effectiveValue:typed(who.characterId)},A4:{effectiveValue:typed("revision")},B4:{effectiveValue:typed(revision)}};
 for(const [i,row]of plan.spell.expectedData.entries()){data["A"+(75+i)]={effectiveValue:typed(row[0])};data["B"+(75+i)]={effectiveValue:typed(row[1])};}
 for(const x of plan.profile.expected)(x.tab==="角色卡"?main:spell)[x.cell]={effectiveValue:typed(x.value),...(["Y7","AY9","AB16","AB17","AB18"].includes(x.cell)?{dataValidation:{condition:{type:"ONE_OF_RANGE"}}}:{})};
 for(const x of [...plan.activeSpells.expected,...plan.activeSpells.headers])spell[x.cell]={effectiveValue:typed(x.value)};
 for(const x of spellLayout)spell[x.cell].dataValidation={condition:{type:x.type,...(x.range?{values:[{userEnteredValue:x.range}]}:{})}};
 if(spellMismatch)spell.N33={effectiveValue:typed("incorrect")};
 if(wrongSpellLayout)delete spell.E33.dataValidation;
 if(profileMismatch)spell.O10={effectiveValue:typed(99)};
 if(missingValidation)delete main.AB16.dataValidation;
 for(const [i,row]of plan.profile.expectedData.entries()){data["A"+(105+i)]={effectiveValue:typed(row[0])};data["B"+(105+i)]={effectiveValue:typed(row[1])};}
 function tab(title,sheetId,cells,hidden=false){return {properties:{title,sheetId,hidden,gridProperties:{rowCount:119,columnCount:100}},conditionalFormats:[],data:Object.entries(cells).map(([key,c])=>{const m=/^([A-Z]+)(\d+)$/.exec(key);let col=0;for(const ch of m[1])col=col*26+ch.charCodeAt(0)-64;return {startRow:+m[2]-1,startColumn:col-1,rowData:[{values:[c]}]};})};}
 return {spreadsheetId:target,sheets:[tab("角色卡",1,main),tab("角色簡卡",2,mini),tab("法術表",3,spell),tab(P.DATA_TAB,4,data,true),tab("職業能力",5,wrongOptions?{}:{A1:{effectiveValue:typed(options.classes[0])},B1:{effectiveValue:typed(options.classes[1])}},true),tab("物種",6,{A2:{effectiveValue:typed(options.species[0])}},true),tab("背景",7,{A2:{effectiveValue:typed(options.backgrounds[0])}},true),tab("法術資料",8,{K2:{effectiveValue:typed("測試法術")},L2:{effectiveValue:typed("QA Spell")},M2:{effectiveValue:typed(1)}},true),tab("法術篩選",9,{B2:{effectiveValue:typed("測試法術")}},true),tab("索引資料",10,{E3:{effectiveValue:typed("法師")},E4:{effectiveValue:typed("其他")}},true)]};
}
function fixture({before=1,revision=2,wrongOwner=false,wrongIdentity=false,uncertain=false,notCommitted=false,mismatch=false,profileMismatch=false,missingValidation=false,wrongOptions=false,leaseLost=false,spellMismatch=false,wrongSpellLayout=false}={}){
 let writes=0,checks=0,reads=0;
 const api={getFile:async()=>({id:fileId,mimeType:"application/vnd.google-apps.spreadsheet",ownedByMe:true,trashed:false,capabilities:{canEdit:true},appProperties:{dnd5rAccount:wrongOwner?"other":identity.accountKey,dnd5rCharacter:identity.characterId}}),getGrid:async()=>{reads++;return grid(writes&&!notCommitted?revision:before,{wrongIdentity,mismatch:reads>1&&mismatch,profileMismatch:reads>1&&profileMismatch,missingValidation:reads>1&&missingValidation,wrongOptions,spellMismatch:reads>1&&spellMismatch,wrongSpellLayout});},write:async(f,requests)=>{assert.equal(f,fileId);assert.equal(requests.length,275);writes++;if(uncertain)throw Error("network");return {spreadsheetId:fileId};}};
 const withExclusiveWrite=async(key,fn)=>{assert.deepEqual(key,{identity,fileId});return fn({identity,fileId,revision,snapshot,assertCurrent:async()=>{checks++;if(leaseLost&&checks===2)throw Error("LEASE_LOST");}});};
 return {args:{api,withExclusiveWrite,identity,fileId,templateId},counts:()=>({writes,checks,reads})};
}
module.exports={snapshot,grid};
if(require.main===module)(async()=>{
 let f=fixture(),r=await T.updateExistingPreview(f.args);assert.equal(r.verified,true);assert.equal(r.readyForLive,false);assert.equal(f.counts().writes,1);
 f=fixture({before:2});r=await T.updateExistingPreview(f.args);assert.equal(r.unchanged,true);assert.equal(f.counts().writes,0);
 for(const [options,pattern]of [[{before:3},/STALE_REVISION/],[{wrongOwner:true},/FILE_BINDING_MISMATCH/],[{wrongIdentity:true},/SHEET_BINDING_MISMATCH/],[{leaseLost:true},/LEASE_LOST/],[{before:2,mismatch:true},/SAME_REVISION_DIVERGED/]]){
  f=fixture(options);await assert.rejects(()=>T.updateExistingPreview(f.args),pattern);assert.equal(f.counts().writes,0);
 }
 f=fixture({uncertain:true});r=await T.updateExistingPreview(f.args);assert.equal(r.recoveredResponse,true);assert.equal(f.counts().writes,1);
 f=fixture({uncertain:true,notCommitted:true});await assert.rejects(()=>T.updateExistingPreview(f.args),/WRITE_OUTCOME_UNCERTAIN/);assert.equal(f.counts().writes,1);
 f=fixture({mismatch:true});await assert.rejects(()=>T.updateExistingPreview(f.args),/READBACK_MISMATCH/);assert.equal(f.counts().writes,1);
 for(const options of [{profileMismatch:true},{missingValidation:true},{spellMismatch:true}]){f=fixture(options);await assert.rejects(()=>T.updateExistingPreview(f.args),/READBACK_MISMATCH/);assert.equal(f.counts().writes,1);}
 f=fixture({wrongSpellLayout:true});await assert.rejects(()=>T.updateExistingPreview(f.args),/layout mismatch/);assert.equal(f.counts().writes,0);
 f=fixture({wrongOptions:true});await assert.rejects(()=>T.updateExistingPreview(f.args),/Unsupported/);assert.equal(f.counts().writes,0);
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
