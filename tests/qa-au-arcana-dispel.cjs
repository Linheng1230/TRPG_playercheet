"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const run=(src,undoSrc)=>{
const a=src.indexOf("function arcanaRecoveryState2024("),b=src.indexOf("function expansionRechargeRule2024(");
let code=a>=0?src.slice(a,b):"";
const cases=[];function t(n,f){try{cases.push([n,!!f()])}catch(e){cases.push([n,false,String(e)])}}
const undoWindow={};new Function("window",undoSrc)(undoWindow);const undo=undoWindow.PlayStatusUndo5R;
function setup({level=6,sub="奧秘領域",ruleset="2024",confirmed=true,wowClassId=null,used=0,cd=0,slot=0,cdMax=null}={}){
const k="class-use:2024:"+["牧師","奧秘領域","au-arcana-dispel"].map(encodeURIComponent).join("|");
const S={id:"character1",level,ruleset,cls:{n:"牧師"},classLevels:{"牧師":level},subConfirmed:confirmed,wowClassId,play:{hp:20,res:{[k]:used,cd},resMax:cdMax==null?{}:{cd:cdMax}},slotsUsed:{l1:slot,l3:1}};
const resources=[{k,max:1},{k:"cd",max:3}],slots=[{key:"l1",level:1,max:2},{key:"l3",level:3,max:2}];
const api=new Function("S","frSubclass","frKey","classResources","playStatusSlots",code+";return {run:typeof arcanaRecoveryCommit2024==='function'?arcanaRecoveryCommit2024:null};")(S,(cls,sv,at)=>S.ruleset==="2024"&&!S.wowClassId&&S.cls.n===cls&&sub===sv&&S.level>=at,(c,s,id)=>"class-use:2024:"+[c,s,id].map(encodeURIComponent).join("|"),()=>resources,()=>slots);
const recordSlot=(key="l1",delta=1,also=null)=>{const before=undo.snapshot(S);S.slotsUsed[key]=(S.slotsUsed[key]??0)+delta;if(also)also(S);undo.record(S,"法術位變更",before,20)};
const run=(action,key,confirm=true,save=()=>true,undoAPI=undo)=>api.run(action,key,confirm,20,undoAPI,save);
return {S,k,api,undo,recordSlot,run}}
t("new cast deduct once and free counter",()=>{const {S,k,run}=setup();return run("cast-new","l1")&&S.slotsUsed.l1===1&&S.slotsUsed.l3===1&&S.play.res[k]===1&&S.play.res.cd===0});
t("last slot already used no double debit",()=>{const {S,k,run,recordSlot}=setup({slot:1});recordSlot();return run("cast-recorded","l1")&&S.slotsUsed.l1===2&&S.play.res[k]===1});
t("old arbitrary slot not receipt",()=>{const {S,run}=setup({slot:2});return !run("cast-recorded","l1")&&S.slotsUsed.l1===2});
t("wrong selected slot or zero change blocked",()=>{const {S,run,recordSlot}=setup();recordSlot();return !run("cast-recorded","l3")&&S.slotsUsed.l1===1});
t("wrong role receipt blocked",()=>{const {S,run,recordSlot}=setup();recordSlot();S.id="character2";return !run("cast-recorded","l1")});
t("intervening state change rejected",()=>{const {S,run,recordSlot}=setup();recordSlot();S.play.hp=15;return !run("cast-recorded","l1")});
t("receipt from multi-slot change rejected",()=>{const {S,run,recordSlot}=setup();recordSlot("l1",1,s=>s.slotsUsed.l3++);return !run("cast-recorded","l1")});
t("native slot restoration isn't qualifying receipt",()=>{const {S,run,recordSlot}=setup({slot:2});recordSlot("l1",-1);return !run("cast-recorded","l1")});
t("cast cancellation no mutation for both",()=>{const {S,k,run,recordSlot}=setup();recordSlot();const p=JSON.stringify(S);return !run("cast-recorded","l1",false)&&!run("cast-new","l1",false)&&JSON.stringify(S)===p});
t("duplicate voucher blocked even after CD refresh",()=>{const {S,k,run,recordSlot}=setup();recordSlot();return run("cast-recorded","l1")&&!run("cast-recorded","l1")&&run("reset","")&&!run("cast-recorded","l1")&&S.slotsUsed.l1===1&&S.play.res[k]===0&&S.play.res.cd===1});
t("Undo after recorded dispel preserves original debit and invalidates replay",()=>{const {S,k,run,recordSlot}=setup({slot:1});recordSlot();return run("cast-recorded","l1")&&undo.undo(S,20).ok&&S.slotsUsed.l1===2&&S.play.res[k]===0&&!run("cast-recorded","l1")});
t("Undo new cast restores slot and counter",()=>{const {S,k,run}=setup();return run("cast-new","l1")&&undo.undo(S,20).ok&&S.slotsUsed.l1===0&&S.play.res[k]===0});
t("save false rolls back both and restores original receipt",()=>{const {S,k,run,recordSlot}=setup();recordSlot();const p=JSON.stringify(S);return !run("cast-recorded","l1",true,()=>false)&&JSON.stringify(S)===p&&run("cast-recorded","l1")});
t("thrown save rollback both",()=>{const {S,run}=setup();const p=JSON.stringify(S);return !run("cast-new","l1",true,()=>{throw Error("serialization")})&&JSON.stringify(S)===p});
t("thrown undo.record rollback",()=>{const {S,run}=setup();const p=JSON.stringify(S);return !run("cast-new","l1",true,()=>true,{...undo,record(){throw Error("undo")}})&&JSON.stringify(S)===p});
t("no availability, unknown slot, no repeated use",()=>{const {S,run}=setup({slot:2});return !run("cast-new","l1")&&!run("cast-new","pact")});
t("one CD restore and effective display cap respected",()=>{const {S,k,run}=setup({used:1,cd:1,cdMax:2});return run("reset","")&&S.play.res[k]===0&&S.play.res.cd===2&&!run("reset","")});
t("exhausted effective CD cannot restore",()=>{const {S,k,run}=setup({used:1,cd:2,cdMax:2});return !run("reset","")&&S.play.res[k]===1&&S.play.res.cd===2});
t("mode/level/subclass/confirmation guard",()=>[{level:5},{confirmed:false},{ruleset:"2014"},{wowClassId:"wow"},{sub:"戰爭領域"}].every(o=>{const {S,run}=setup(o);return !run("cast-new","l1")&&!run("cast-recorded","l1")&&!run("reset","")&&S.slotsUsed.l1===0}));
return cases;};
const cases=run(fs.readFileSync(path.join(__dirname,"../index.html"),"utf8"),fs.readFileSync(path.join(__dirname,"../assets/play-status-undo-5r.js"),"utf8")); console.log(cases);assert(cases.every(x=>x[1]===true));
