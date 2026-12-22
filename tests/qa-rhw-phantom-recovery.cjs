"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME||"/tmp/chromium",args:["--no-sandbox"]});try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844}}),errors=[];p.on("pageerror",e=>errors.push(e.message));await p.goto(process.env.QA_URL||"http://127.0.0.1:17977/index.html",{waitUntil:"networkidle"});await p.waitForTimeout(350);if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();
 const start=await p.evaluate(()=>{document.querySelector("#rulesetModal")?.classList.remove("open");resetAll();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="遊蕩者");S.level=3;S.classLevels={"遊蕩者":3};S.sub=null;S.subConfirmed=false;pendingSubclass=null;S.base={str:10,dex:18,con:14,int:10,wis:12,cha:12};go(5);renderLevel();return{idx:prog().subs.findIndex(s=>s.n==="鬼魅"),legacy:PROG_2014["遊蕩者"].subs.map(s=>s.n)}});
 assert(start.idx>=4);assert(!start.legacy.includes("鬼魅"));
 await p.locator("#subGrid [data-sub]").nth(start.idx).click();await p.locator("#confirmSubclass").click();
 const choice=p.locator('[data-c24key="phantomWhisper"]');assert(await choice.count());await choice.selectOption("奧秘");assert(await p.evaluate(()=>featSkillState2024().skills.has("奧秘")));await choice.selectOption("草藥工具");assert(!(await p.evaluate(()=>featSkillState2024().skills.has("奧秘"))));assert(await p.evaluate(()=>proficiencySummary14().tools.includes("草藥工具")));
 const r=await p.evaluate(()=>{const rows=[];for(const lv of [9,13,17]){S.level=lv;S.classLevels={"遊蕩者":lv};const all=classResources();const t=all.find(x=>x.k.includes("rthw-phantom-soul-trinkets"));rows.push({lv,cap:t.max,held:t.max-(S.play.res[t.k]||0),key:t.k});}const saved=JSON.parse(JSON.stringify(serialize()));const ok=deserialize(saved).ok;const grants=grantedSpells2024().map(x=>SPELLS.find(s=>s.n===x.n)?.eng);renderFinal();go(11);return{rows,ok,grants,saved:saved.subName}});
 assert.deepEqual(r.rows.map(t=>[t.cap,t.held]),[[2,2],[3,2],[4,2]]);assert(r.ok&&r.saved==="鬼魅");assert(r.grants.includes("Augury")&&r.grants.includes("Speak with Dead"));
 const k=r.rows[2].key;await p.locator('[data-ps-resource='+JSON.stringify(k)+'] [data-ps-action="res"][data-ps-delta="1"]').click();
 const held=()=>p.evaluate(k=>4-S.play.res[k],k);assert.equal(await held(),1);
 await p.locator('[data-ps-action="rest-short"]').click();await p.locator("[data-rest-submit]").click();await p.locator("[data-rest-close]").click();assert.equal(await held(),1);
 await p.locator('[data-ps-action="rest-long"]').click();await p.locator("[data-rest-close]").click();assert.equal(await held(),2);
 await p.locator('[data-ps-resource='+JSON.stringify(k)+'] [data-ps-action="res"][data-ps-delta="-1"]').click();assert.equal(await held(),3);
 await p.locator('[data-ps-action="rest-long"]').click();await p.locator("[data-rest-close]").click();assert.equal(await held(),3);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({width,...r,choiceReplaced:true,restFloor:true}));await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
