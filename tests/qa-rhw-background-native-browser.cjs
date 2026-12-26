"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const url=process.env.QA_URL||pathToFileURL(path.resolve(__dirname,"../index.html")).href;
(async()=>{
const browser=await chromium.launch({headless:true,...(process.env.QA_CHROME?{executablePath:process.env.QA_CHROME}:{}),args:["--no-sandbox"]});
try{for(const width of [390,1440]){
 const p=await browser.newPage({viewport:{width,height:900}}),errors=[];
 p.on("pageerror",e=>errors.push(e.message));await p.goto(url,{waitUntil:"networkidle"});
 if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();
 if(await p.locator("#closeRuleset").isVisible())await p.locator("#closeRuleset").click();
 assert.equal(await p.evaluate(()=>BACKGROUNDS_2024.filter(b=>b.source==="rthw-2026").length),2,"兩張普通起源背景必須可用");
 for(const [name,feat,gp,tool] of [["受縈者","生存者",14,"骰子組"],["調查員","銳眼",16,"易容工具"]]){
 await p.evaluate(()=>{resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="吟遊詩人");S.classConfirmed=true;S.sp=SPECIES.find(x=>x.n==="矮人");S.spConfirmed=true;S.classLevels={吟遊詩人:1};go(1);renderOrigin()});
 const card=p.locator("#bgGrid .pick-card").filter({hasText:name}).first();
 assert((await card.innerText()).includes("Ravenloft"));
 assert.equal(await p.locator("#bgGrid .pick-card").filter({hasText:"迷霧行者"}).count(),0);
 assert.equal(await p.locator("#bgGrid .pick-card").filter({hasText:"通靈媒者"}).count(),0);
 assert((await p.locator("#rhwBackgroundReference").innerText()).includes("DM"));
 await card.click();
 assert.equal(await p.evaluate(()=>S.bg.feat),feat);
 assert((await p.locator("#bgDetail").innerText()).includes("Dark Gift"));
 assert.equal(await p.locator("#bgDetail [data-bg24tool]").count(),name==="受縈者"?1:0);
 if(name==="受縈者"){
 assert.equal(await p.evaluate(()=>backgroundChoicesReady14()),false);
 await p.locator("[data-bg24tool]").selectOption(tool);
 }
 assert(await p.evaluate(()=>backgroundChoicesReady14()));
 await p.locator(".confirm-bg button.btn-next").click();
 assert(await p.evaluate(f=>originFeats().includes(f),feat));
 await p.evaluate(()=>{go(3);renderSkills()});
 for(const skill of await p.evaluate(()=>S.bg.sk))assert(await p.locator('[data-skill="'+skill+'"]').isDisabled());
 await p.evaluate(()=>{for(const k of Object.keys(S.base))S.base[k]=10;S.bonusMode="21";S.bonus={b2:S.bg.ab[0],b1:S.bg.ab[1]};setMoneyCp(0);go(14)});
 assert.deepEqual(await p.evaluate(()=>S.bg.ab.map(k=>finalScore(k))),[12,11,10]);
 await p.locator('[data-bggear="A"]').click();
 const a=await p.evaluate(()=>({grant:S.gear.bgGearGrant24,money:moneyCp(),save:serialize()}));
 assert.equal(a.grant.owner,name);assert.equal(a.grant.goldCp,gp*100);assert.equal(a.money,gp*100);assert(a.grant.items.includes(tool));
 await p.evaluate(saved=>{deserialize(saved);go(14)},a.save);
 assert.deepEqual(await p.evaluate(()=>S.gear.bgGearGrant24),a.grant);
 assert(await p.evaluate(f=>originFeats().includes(f),feat));
 await p.locator('[data-bggear-edit]').click();await p.locator('[data-bggear="B"]').click();
 const b=await p.evaluate(()=>({g:S.gear.bgGearGrant24,cash:moneyCp(),items:S.gear.items}));
 assert.equal(b.cash,5000);assert.equal(b.g.mode,"B");assert.equal(b.g.owner,name);assert(!b.items.includes(a.grant.items));
 console.log("PASS",width,name,"ordinary Origin / abilities / skill+tool / A-B / JSON");
 }
 await p.evaluate(()=>{resetState();S.ruleset="2014";syncRulesetUI();renderOrigin()});
 assert.equal(await p.locator("#rhwBackgroundReference").count(),0);
 assert(!await p.evaluate(()=>BACKGROUNDS.some(b=>b.source==="rthw-2026")));
 assert.deepEqual(errors,[]);await p.close();
}}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
