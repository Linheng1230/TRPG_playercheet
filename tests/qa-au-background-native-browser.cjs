"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const url=process.env.QA_URL||pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const cases=[
["第九羽筆特工","奧術滲透者",17],["珠光秘會間諜","奧術雄辯家",5],["寰宇黎明實驗體","變形者解剖學",30],["墳墓盟約新兵","奧術送葬者",16],["熔爐看守追風人","奧術超載",15],["魔寵訓練師","魔寵之友",44],["地平線織者初學者","傳送門躍遷者",18],["幻象馬戲團表演者","奧術藝術家",12],["先知學徒","奧術預兆",11],["庇護之手被監護者","奧法庇護",40]];
(async()=>{
const browser=await chromium.launch({headless:true,...(process.env.QA_CHROME?{executablePath:process.env.QA_CHROME}:{}),args:["--no-sandbox"]});
try{for(const width of [390,1440]){
 const p=await browser.newPage({viewport:{width,height:900}}),errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url,{waitUntil:"networkidle"});
 if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();
 if(await p.locator("#closeRuleset").isVisible())await p.locator("#closeRuleset").click();
 assert.equal(await p.evaluate(()=>BACKGROUNDS_2024.filter(b=>b.source==="au-2026").length),10,"AU十個新背景須實際接入");
 for(const [name,feat,gp] of cases){
 await p.evaluate(()=>{resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="吟遊詩人");S.classConfirmed=true;S.sp=SPECIES.find(x=>x.n==="矮人");S.spConfirmed=true;S.classLevels={吟遊詩人:1};go(1);renderOrigin()});
 await p.locator("#bgGrid .pick-card").filter({hasText:name}).first().click();
 assert.equal(await p.evaluate(()=>S.bg.feat),feat);
 const choice=await p.evaluate(()=>BG_TOOL_CHOICES_2024[S.bg.n]?.()[0]);
 if(choice) await p.locator("[data-bg24tool]").selectOption(choice);
 const spec=await p.evaluate(()=>originFeatChoiceSpec2024(S.bg.feat));
 if(spec){
 const picks=spec.groups?spec.groups.map(g=>g[0]):spec.opts.slice(0,spec.max);
 for(const [i,pick] of picks.entries()){
 await p.locator('[data-originpick="background"][data-value="'+pick+'"]').click();
 if(spec.groups&&i===0)assert(await p.locator('[data-originpick="background"][data-value="'+spec.groups[0][1]+'"]').isDisabled(),"死靈專長不可選兩個屬性");
 }
 }
 assert(await p.evaluate(()=>backgroundChoicesReady14()),name+" origin selections valid");
 await p.locator(".confirm-bg button.btn-next").click();
 await p.evaluate(()=>{go(3);renderSkills()});
 const skills=await p.evaluate(()=>S.bg.sk);
 for(const skill of skills){assert(await p.locator('[data-skill="'+skill+'"]').isDisabled(),name+" duplicate skill blocked");}
 await p.evaluate(()=>{setMoneyCp(0);go(14)});
 if(name==="幻象馬戲團表演者"){
 await p.locator('[data-bggear="A"]').click();
 assert.equal(await p.evaluate(()=>!!S.gear.bgGearGrant24),false);
 await p.locator("#bgGearGame24").selectOption("骰子組");
 }
 await p.locator('[data-bggear="A"]').click();
 const a=await p.evaluate(()=>({grant:S.gear.bgGearGrant24,money:moneyCp(),save:serialize()}));
 assert.equal(a.grant.owner,name);assert.equal(a.grant.goldCp,gp*100);assert.equal(a.money,gp*100);assert(!/一種工匠工具|一種賭具/.test(a.grant.items));if(choice)assert(a.grant.items.includes(choice));
 await p.evaluate(saved=>{deserialize(saved);go(14)},a.save);
 assert.deepEqual(await p.evaluate(()=>S.gear.bgGearGrant24),a.grant);assert.equal(await p.evaluate(()=>S.bg.feat),feat);
 await p.locator('[data-bggear-edit]').click();await p.locator('[data-bggear="B"]').click();
 const b=await p.evaluate(()=>({g:S.gear.bgGearGrant24,cash:moneyCp(),items:S.gear.items,weapons:S.gear.weapons}));
 assert.equal(b.cash,5000);assert.equal(b.g.mode,"B");assert.equal(b.g.owner,name);assert.equal(b.items.includes(a.grant.items),false);
 console.log("PASS",width,name,"origin, proficiency, A/B, reload");
 }
 assert.deepEqual(errors,[]);await p.close();
}}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
