"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME||"/tmp/chromium",args:["--no-sandbox"]});try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:900}}),errors=[];p.on("pageerror",e=>errors.push(e.message));await p.goto(process.env.QA_URL||"http://127.0.0.1:17978/index.html",{waitUntil:"networkidle"});
 if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();
 await p.evaluate(()=>{document.querySelector("#rulesetModal")?.classList.remove("open");S.ruleset="2024";syncRulesetUI();go(12)});
 await p.locator('#refTabs [data-r="class"]').click();
 const routes=[["吟遊詩人","靈魂學院",1],["邪術師","不死宗主",10],["術士","幽影術法",10],["牧師","墳墓領域",11],["遊俠","空洞守衛",5]];
 for(const [owner,sub,count] of routes){await p.locator('[data-cr5r-class="'+owner+'"]').click();await p.locator('[data-cr5r-sub="'+sub+'"]').click();const t=p.locator('[data-cr5r-spell-table="'+sub+'"]');assert.equal(await t.count(),1);assert.equal(await t.locator("[data-sref]").count(),count);const card=t.locator("[data-sref]").first();await card.evaluate(el=>{el.closest("details")?.setAttribute("open","");el.scrollIntoView({block:"center",behavior:"instant"})});await card.click();assert(await p.locator("#spellTip").isVisible());await p.locator('#spellTip [data-rule-popover-close]').click();assert.equal(await p.evaluate(()=>S.step),12);}
 assert.deepEqual(errors,[]);console.log("RTHW encyclopedia",width,"5 tables 37 cards; native detail stays in reference");await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
