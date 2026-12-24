"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),P=require("../assets/google-sheet-sync-5r.js");
const fixture={name:"QA spell",eng:"QA Spell",level:1,available:true,school:"QA",time:"動作",range:"自身",duration:"即效",components:"聲音、材料（姿勢字樣）",effect:"QA text",concentration:false,ritual:true,source:"法師",origins:["QA origin"]};
const options={catalog:[{name:"QA spell",eng:"QA Spell",level:1}],filters:Array.from({length:10},(_,i)=>i===1?["QA spell"]:[]),sources:["法師","其他"]};
const snapshot={spellStore:{rows:[fixture]}};
const read=a=>Object.fromEntries(a.map(x=>[x.cell,x.value]));
const v=read(P.activeSpellValues(snapshot,options));
assert.equal(Object.keys(v).length,1008);assert.equal(v.E33,"QA spell");assert.equal(v.C33,true);assert.equal(v.T33,false);assert.equal(v.U33,true);assert.equal(v.R33,true);assert.equal(v.E34,"");assert.equal(v.C34,false);
assert.equal(read(P.activeSpellValues({spellStore:{rows:[]}},options)).E33,"");
assert.throws(()=>P.activeSpellValues({spellStore:{rows:[{...fixture,time:"—"}]}},options),/Incomplete canonical/);
assert.throws(()=>P.activeSpellValues({spellStore:{rows:[fixture,fixture]}},options),/identity/);
assert.throws(()=>P.activeSpellValues(snapshot,{...options,catalog:[]}),/Unsupported/);
assert.throws(()=>P.activeSpellValues(snapshot,{...options,catalog:[...options.catalog,...options.catalog]}),/ambiguous/);
const many=Array.from({length:11},(_,i)=>({...fixture,name:"test"+i,eng:"test"+i}));
assert.throws(()=>P.activeSpellValues({spellStore:{rows:many}},{...options,catalog:many.map(({name,eng,level})=>({name,eng,level})),filters:options.filters.map((v,i)=>i===1?many.map(x=>x.name):v)}),/capacity exceeded/);
if(process.env.QA_NATIVE_SPELL_DIR){
 const dir=process.env.QA_NATIVE_SPELL_DIR,readFile=f=>JSON.parse(fs.readFileSync(dir+"/"+f,"utf8"));
 const snapshots=readFile("sheets-v551-spell-fixtures-20261203.json"),nativeOptions=readFile("sheets-v551-spell-options-20261203.json"),profileOptions=readFile("sheets-v551-profile-options-20261203.json"),layout=readFile("sheets-v551-spell-layout-20261203.json");
 const plans=snapshots.map((s,i)=>P.planV551ActiveSpells({snapshot:s,identity:{accountKey:"qa-owner",characterId:"qa-char"},revision:7+i,mainSheetId:2050592502,dataSheetId:214,spellSheetId:1651112411,dataRowCount:119,conditionalFormats:[],installedNote:P.SLOT_NOTE,options:profileOptions,spellOptions:nativeOptions,spellLayout:i?layout.map(x=>x.cell==="C40"?{...x,type:"BOOLEAN"}:x):layout}));
 assert.equal(plans[0].activeSpells.count,6);assert.equal(plans[1].activeSpells.count,5);
 const a=read(plans[0].activeSpells.expected),b=read(plans[1].activeSpells.expected);
 assert.equal(a.E48,"迷蹤步");assert.equal(b.E48,"");assert.equal(b.C48,false);assert.equal(a.I18,"動作");assert.equal(a.L18,"120 呎");assert.equal(a.D19,"契術師");
 assert(plans[0].requests.some(r=>r.updateCells?.fields==="dataValidation"));assert(!plans[1].requests.some(r=>r.updateCells?.fields==="dataValidation"));
 assert.throws(()=>P.planV551ActiveSpells({snapshot:snapshots[0],identity:{accountKey:"qa-owner",characterId:"qa-char"},revision:7,mainSheetId:2050592502,dataSheetId:214,spellSheetId:1651112411,dataRowCount:119,conditionalFormats:[],installedNote:P.SLOT_NOTE,options:profileOptions,spellOptions:nativeOptions,spellLayout:layout.filter(x=>x.cell!=="E18")}),/layout mismatch/);
 plans.forEach((p,i)=>fs.writeFileSync(dir+"/sheets-v551-active-plan-"+(i+7)+".json",JSON.stringify(p)));
 console.log("PASS native plan generation: six to five active spells, metadata preserved, stale rows cleared, missing checkbox repaired only once.");
}
console.log("PASS active spell list: canonical typed values, range and capacity, component flags, unavailable metadata fails closed.");
