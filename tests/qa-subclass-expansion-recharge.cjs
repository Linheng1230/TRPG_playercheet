"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const i=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8"),d=fs.readFileSync(path.join(__dirname,"../assets/shared-dice-ui.js"),"utf8");
const ex=(src,a,b)=>src.includes(a)?src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a))):'';
const run=(i,d)=> {
 let result=[];
 function check(n,fn){try{if(!fn())throw Error("false");result.push([n,true])}catch(e){result.push([n,false,String(e)])}}
 const f=ex(i,"function frSubclass(","const FR_BANNERET_LANGUAGES");
 const h=ex(i,"function expansionRechargeRule2024(","function frSubclass(");
 let state,slots,records;
 const context={};
 const code=f+"\n"+h+"\nreturn {recharge:typeof expansionRecharge2024==='function'?expansionRecharge2024:null,held:typeof phantomSoulHeld2024==='function'?phantomSoulHeld2024:null,mode:typeof expansionDiceMode2024==='function'?expansionDiceMode2024:null,initiative:typeof phantomInitiative2024==='function'?phantomInitiative2024:null,archerState:typeof archerInitiativeState2024==='function'?archerInitiativeState2024:null,archerCommit:typeof archerInitiativeCommit2024==='function'?archerInitiativeCommit2024:null}";
 function setup(cls,sub,level,use=2,slotUsed=0,max=2,extra={}){
  state={ruleset:"2024",cls:{n:cls},level,classConfirmed:true,subConfirmed:true,id:"sample",play:{res:{},resMax:{}},slotsUsed:{l3:slotUsed,l5:0},...extra};
  const key=(id)=>"class-use:2024:"+[cls,sub,id].map(encodeURIComponent).join("|");
  for(const [id,u] of [["au-conjurer-transpose",use],["au-conjurer-double",use],["rthw-phantom-soul-trinkets",use],["au-archer-shot",use]]) {state.play.res[key(id)]=u;state.play.resMax[key(id)]=max;}
  slots=[{key:"l3",level:3,max:2},{key:"l5",level:5,max:1}];records=[{k:key("au-conjurer-transpose"),max},{k:key("au-conjurer-double"),max:1},{k:key("au-archer-shot"),max}];
  const api=new Function("S","houseP0DlcBlocked","activeCoreSubclass2024","frKey","playStatusSlots","classResources",code)(state,s=>!!s.wowClassId,()=>({n:sub}),(c,s,id)=>"class-use:2024:"+[c,s,id].map(encodeURIComponent).join("|"),()=>slots,()=>records);
  return {api,key,state};
 }
 check("Conjurer L6 recharge 1 and spend slot",()=>{let {api,key,state}=setup("法師","咒法系",6);return api.recharge("au-conjurer-transpose","l3")&&state.play.res[key("au-conjurer-transpose")]===1&&state.slotsUsed.l3===1});
 check("Conjurer level 5 not eligible",()=>{let {api,state}=setup("法師","咒法系",5);return api.recharge&&!api.recharge("au-conjurer-transpose","l3")&&state.slotsUsed.l3===0});
 check("Conjurer no slot",()=>{let {api,state}=setup("法師","咒法系",6,2,2);return api.recharge&&!api.recharge("au-conjurer-transpose","l3")&&state.slotsUsed.l3===2});
 check("Conjurer no spent uses",()=>{let {api,state}=setup("法師","咒法系",6,0);return api.recharge&&!api.recharge("au-conjurer-transpose","l3")&&state.slotsUsed.l3===0});
 check("Conjurer summon minimum fifth",()=>{let {api,key,state}=setup("法師","咒法系",14,1,0,2);return api.recharge&&!api.recharge("au-conjurer-double","l3")&&api.recharge("au-conjurer-double","l5")&&state.slotsUsed.l5===1&&state.play.res[key("au-conjurer-double")]===0});
 check("WoW not eligible",()=>{let {api}=setup("法師","咒法系",14,1,0,2,{wowClassId:"example"});return api.recharge&&!api.recharge("au-conjurer-double","l5")});
 check("Phantom CON death advant, unrelated not",()=>{let {api}=setup("遊蕩者","鬼魅",9,1);return api.mode("體質豁免","normal")==="adv"&&api.mode("死亡豁免","normal")==="adv"&&api.mode("敏捷豁免","normal")==="normal"&&api.mode("體質豁免","dis")==="normal"});
 check("Phantom unconfirmed class or subclass grants no passive and cannot spend",()=>{for(const extra of [{classConfirmed:false},{subConfirmed:false}]){let {api,key,state}=setup("遊蕩者","鬼魅",17,4,0,4,extra);if(api.held()!==null||api.mode("體質豁免","normal")!=="normal"||api.mode("死亡豁免","normal")!=="normal"||api.initiative()||state.play.res[key("rthw-phantom-soul-trinkets")]!==4)return false;}return true;});
 check("Phantom zero no advantage",()=>{let {api}=setup("遊蕩者","鬼魅",9,2);return api.mode("體質豁免","normal")==="normal"});
 check("Phantom initiative only at 17 empty",()=>{let {api,key,state}=setup("遊蕩者","鬼魅",17,4,0,4);return api.initiative()&&state.play.res[key("rthw-phantom-soul-trinkets")]===3&&!api.initiative()});
 check("Phantom initiative below 17 and 2014",()=>{let {api}=setup("遊蕩者","鬼魅",16,3,0,3);let other=setup("遊蕩者","鬼魅",17,4,0,4,{ruleset:"2014"});return api.initiative&&!api.initiative()&&!other.api.initiative()});
 const receipt={expression:"1d20+2",rolls:[{faces:20,result:12}],total:14};
 const undo={snapshot:s=>JSON.parse(JSON.stringify(s.play)),record:(s)=>{s.play.undo={ok:true};return true}};
 check("Arcane Archer confirmed initiative restores a single spent use, once per receipt",()=>{const {api,key,state}=setup("戰士","奧術射手",10,2,0,4);const event={receipt,used:false};if(typeof api.archerCommit!=="function"||!api.archerState())return false;const prior=JSON.stringify(state.slotsUsed);return !!api.archerCommit(event,40,undo,()=>true)&&state.play.res[key("au-archer-shot")]===1&&event.used&&!api.archerCommit(event,40,undo,()=>true)&&JSON.stringify(state.slotsUsed)===prior});
 check("Arcane Archer below 10, unconfirmed, full, 2014, WoW and other subclass excluded",()=>{return [[9,2,{}],[10,2,{subConfirmed:false}],[10,0,{}],[10,2,{ruleset:"2014"}],[10,2,{wowClassId:"example"}]].every(([lv,u,e])=>{const {api}=setup("戰士","奧術射手",lv,u,0,4,e);return typeof api.archerState==="function"&&!api.archerState()})&&!setup("戰士","冠軍",10,2,0,4).api.archerState()});
 check("Arcane Archer invalid roll and failed save preserve original state",()=>{const {api,state}=setup("戰士","奧術射手",10,2,0,4);const before=JSON.stringify(state.play);const broken={receipt:{...receipt,total:99},used:false},event={receipt,used:false};return typeof api.archerCommit==="function"&&!api.archerCommit(broken,40,undo,()=>true)&&JSON.stringify(state.play)===before&&!api.archerCommit(event,40,undo,()=>false)&&event.used&&JSON.stringify(state.play)===before});
 return result;
};
for(const [n,pass,error] of run(i,d)){assert(pass,n+(error?": "+error:""));}
// Invoke the actual post-roll function against isolated state with a simulated persistence failure.
const post=i.slice(i.indexOf("function expansionDiceAfterRoll2024("),i.indexOf("function frSubclass("));
function postCase({accept=true,save=true,stale=false,owner=true}={}){
 const S={id:owner?"qa":null,level:17,play:{res:{s:4},resMax:{s:4},undo:{prior:true}}};let saves=0,prompts=0,render=0,fateCalls=[];const prior=JSON.stringify(S.play);
 const f=new Function("S","phantomSoulHeld2024","localPlayRevision","playSaveConflict5R","newestPlaySave5R","warnPlaySaveConflict5R","window","hpTotal","confirm","phantomInitiative2024","saveCurrent","renderPlayStatusTab","toast","boonFateAfterInitiative2024",post+";return expansionDiceAfterRoll2024;")(S,()=>({held:4-S.play.res.s}),{id:S.id},()=>stale,()=>({}),()=>{}, {PlayStatusUndo5R:{snapshot:()=>({}),record:()=>{S.play.undo={new:true};return true}}},()=>10,()=>{prompts++;return accept},()=>{S.play.res.s=3;return true},()=>{saves++;return save},()=>render++,()=>{},(name)=>fateCalls.push(name));
 f("體質豁免");assert.equal(prompts,0);f("先攻");assert.deepEqual(fateCalls,["體質豁免","先攻"]);return {S,prior,saves,prompts,render};
}
let r=postCase({accept:false});assert.equal(r.prompts,1);assert.equal(JSON.stringify(r.S.play),r.prior);assert.equal(r.saves,0);
r=postCase({save:false});assert.equal(r.saves,1);assert.equal(JSON.stringify(r.S.play),r.prior);
r=postCase({stale:true});assert.equal(r.prompts,0);assert.equal(JSON.stringify(r.S.play),r.prior);
r=postCase({});assert.equal(r.S.play.res.s,3);assert.equal(r.saves,1);
// Exact actual dice roll function must retain valid roll receipt when extra resource update throws.
const rollSource=d.slice(d.indexOf("function roll("),d.indexOf("function remember("));
const status={dataset:{}},receipt={expression:"2d20kh1",total:18},diceContext={resolveD20Mode:()=> "adv",afterD20:()=>{throw Error("test postroll")}};
let used;const role={id:"qa-receipt"},diceAPI=new Function("open","mount","sync","mode","diceContext","root","remember","status","console","getCharacter","key","revision","let lastSave=null;"+rollSource+";return {roll,readSave:()=>lastSave};")(()=>{},()=>{},()=>{},"normal",diceContext,{SharedDiceCore:{roll:expr=>{used=expr;return receipt}}},r=>r,status,{warn:()=>{}},()=>role,"qa-receipt",1);const roll=diceAPI.roll;
assert.equal(roll("1d20","體質豁免","d20"),receipt);assert.equal(used,"2d20kh1");assert.match(status.textContent,/擲骰成功/);assert.equal(status.dataset.error,undefined);assert.deepEqual(diceAPI.readSave(),{receipt,name:"體質豁免",role,key:"qa-receipt",revision:1});
console.log("PASS subclass recharge and Phantom native helpers, confirmation, save failure rollback, and valid dice receipt after callback failure");
