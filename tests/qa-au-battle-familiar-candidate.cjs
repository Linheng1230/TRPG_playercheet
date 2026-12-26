"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME||undefined,args:["--no-sandbox"]});try{
for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844}}),errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(process.env.QA_URL||"http://127.0.0.1:17969/index.html",{waitUntil:"networkidle"});
 if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();
 await p.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetAll();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="法師");S.level=5;S.classLevels={"法師":5};S.base={str:10,dex:12,con:14,int:18,wis:12,cha:12};S.prepared.add("戰鬥魔寵");SpellMaterial5R.addMaterial(S.gear,"mat:鑽石",2500);S.name="隔離候選驗收";go(11);renderPlayStatusTab();saveCurrent(true);go(7);renderFinal();});
 assert(await p.locator("#warlockFamiliar [data-bf-start]").count(),"prepared AU spell should expose native familiar record");
 await p.locator("#warlockFamiliar [data-bf-form]").selectOption("brute");await p.locator("#warlockFamiliar [data-bf-cost]").selectOption("class|l3");await p.locator("#warlockFamiliar [data-bf-confirm]").check();await p.locator("#warlockFamiliar [data-bf-start]").click();
 assert.equal(await p.evaluate(()=>S.familiar.battle.hp),35);assert.equal(await p.evaluate(()=>S.familiar.battle.form),"brute");
 const stat=await p.evaluate(()=>BattleFamiliar5R.stats(S.familiar.battle));assert.equal(stat.ac,16);assert.equal(stat.attack,7);assert.equal(stat.damage,"1d8+6");assert.equal(stat.attacks,1);
 await p.locator("#warlockFamiliar [data-bf-hp]").fill("20");await p.locator("#warlockFamiliar [data-bf-hp]").press("Tab");
 assert.equal(await p.evaluate(()=>S.familiar.battle.hp),20);
 const saved=await p.evaluate(()=>{let o=JSON.parse(JSON.stringify(serialize()));return {ok:deserialize(o).ok,record:S.familiar}});assert(saved.ok&&saved.record.battle.hp===20);
 await p.evaluate(()=>renderFinal());await p.locator("#warlockFamiliar [data-bf-end]").click();assert.equal(await p.evaluate(()=>S.familiar),null);
 await p.evaluate(()=>{const c=WarlockFamiliar.candidates(false)[0];S.familiar={creatureId:c.id,spirit:"fey",status:"present",notes:"保留紀錄",auCastLevel:5,auHp:3};S.play.turn.action=false;saveCurrent(true);renderFinal();});
 const base=await p.evaluate(()=>S.familiar.creatureId);
 await p.locator("#warlockFamiliar [data-bf-form]").selectOption("flyer");await p.locator("#warlockFamiliar [data-bf-confirm]").check();await p.locator("#warlockFamiliar [data-bf-start]").click();
 assert.equal(await p.evaluate(()=>S.familiar.creatureId),base);assert.equal(await p.evaluate(()=>S.familiar.battle.hp),20);
 assert.equal(await p.evaluate(()=>BattleFamiliar5R.stats(S.familiar.battle).fly),30);
 await p.locator("#warlockFamiliar [data-bf-hp]").fill("0");await p.locator("#warlockFamiliar [data-bf-hp]").press("Tab");
 assert.equal(await p.evaluate(()=>S.familiar.creatureId),base);assert.equal(await p.evaluate(()=>S.familiar.battle),undefined);assert.equal(await p.evaluate(()=>S.familiar.notes),"保留紀錄");
 assert.equal(await p.evaluate(()=>S.familiar.auHp),3);
 await p.evaluate(()=>{S.ruleset="2014";renderFinal();});assert.equal(await p.locator("#warlockFamiliar [data-bf-start]").count(),0);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({width,stat,saved,normalRestored:true,errors}));await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
