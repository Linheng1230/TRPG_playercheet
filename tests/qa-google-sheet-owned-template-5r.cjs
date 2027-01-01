"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const P=require("../assets/google-sheet-sync-5r.js");
const O=require("../assets/google-sheet-owned-template-5r.js");
const who={accountKey:"qa-owner",characterId:"qa-char"};
const snapshot={name:"=1+1",player:"QA",hp:31,currentHP:23,tempHP:4,ac:{total:19},initiative:-1,speed:35,passive:14,proficiency:3,
 abilities:["str","dex","con","int","wis","cha"].map((key,i)=>({key,score:[18,8,16,10,14,12][i],mod:[4,-1,3,0,2,1][i],save:[7,-1,4,1,5,2][i],proficient:[true,false,false,false,true,false][i]})),
 skills:["運動","雜技","巧手","隱匿","奧秘","歷史","調查","自然","宗教","動物馴養","洞悉","醫藥","察覺","求生","欺瞞","威嚇","表演","說服"].map((rawName,i)=>({rawName,bonus:i-4,proficient:i<2,expert:i===0,parts:i===2?[{label:"萬事通",amount:1}]:[]})),
 spellStore:{slots:[{key:"l1",level:1,total:4,used:2},{key:"l2",level:2,total:2,used:1},{key:"pact",level:2,total:2,used:1}]}};
const tabs=O.TABS.map((title,i)=>({title,sheetId:i===0?0:100+i}));
const args={snapshot,identity:who,revision:1,tabs,existing:{contract:O.CONTRACT,...who,revision:0}};
const p=O.plan(args);
assert.equal(p.expected.length,101);assert.equal(p.requests.length,101);assert.equal(p.readyForLive,false);
assert.equal(new Set(p.expected.map(x=>x.tab+":"+x.cell)).size,101);
assert.equal(p.expected.find(x=>x.key==="hpCurrent").cell,"B8");
assert.equal(p.expected.find(x=>x.key==="pact.used").cell,"D14");
assert.deepEqual(p.requests[0].updateCells.rows[0].values[0].userEnteredValue,{stringValue:"=1+1"});
assert(p.requests.every(x=>x.updateCells.fields==="userEnteredValue"&&x.updateCells.start.sheetId!==107));
const actual={};for(const x of p.expected)(actual[x.tab]??={})[x.cell]=x.value;
assert(O.verify(p,actual).ok);assert(!O.verify(p,{...actual,"角色總覽":{...actual["角色總覽"],B10:99}}).ok);
assert.throws(()=>O.plan({...args,existing:{...args.existing,accountKey:"other"}}),/Wrong bound/);
assert.throws(()=>O.plan({...args,existing:{...args.existing,revision:1}}),/Stale/);
assert.throws(()=>O.plan({...args,tabs:tabs.slice(1)}),/Missing/);
assert.throws(()=>O.selectAdapter({kind:"player",contract:P.VERSION,rightsConfirmed:false,blankTemplateVerified:true}),/rights/);
assert.throws(()=>O.selectAdapter({kind:"player",contract:"arbitrary",rightsConfirmed:true,blankTemplateVerified:true}),/Unsupported/);
assert.equal(O.selectAdapter({kind:"player",contract:P.VERSION,rightsConfirmed:true,blankTemplateVerified:true}),"player-v551");
assert.equal(O.selectAdapter({kind:"owned",contract:O.CONTRACT,rightsConfirmed:true,blankTemplateVerified:true}),"owned-v1");
const next=O.plan({...args,revision:2,existing:{...args.existing,revision:1},snapshot:{...snapshot,name:"QA 原創角色",currentHP:18,ac:{total:21},spellStore:{slots:[{key:"l1",level:1,total:4,used:4},{key:"l2",level:2,total:2,used:0},{key:"pact",level:2,total:2,used:2}]}}});
assert.equal(next.expected.find(x=>x.key==="pact.used").value,2);
assert.equal(next.expected.find(x=>x.key==="ac").value,21);
if(process.env.QA_OWNED_PLAN)fs.writeFileSync(process.env.QA_OWNED_PLAN,JSON.stringify([p,next]));
console.log("PASS B/C template selection and original projection 70 core + 30 slot + revision, identity/revision, formula-injection safety, no notes writes, typed readback.");
