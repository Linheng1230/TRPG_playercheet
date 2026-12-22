"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const cases=[["邪術師","不死宗主",14,10,[4,1],["long","short"]],["術士","幽影術法",18,10,[1,1],["long","long"]],["牧師","墳墓領域",17,11,[4,1],["long","short"]],["吟遊詩人","靈魂學院",14,1,[1,1],["long","short"]],["遊俠","空洞守衛",17,5,[1],["long"]]];
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME||"/usr/bin/chromium",args:["--no-sandbox"]});try{
for(const width of (process.env.QA_WIDTH?[+process.env.QA_WIDTH]:[390,1440]))for(const [owner,sub,level,spellCount,caps,rests] of cases.filter(c=>!process.env.QA_SUB||c[1]===process.env.QA_SUB)){
 const p=await b.newPage({viewport:{width,height:844}}),errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(process.env.QA_URL||"http://127.0.0.1:17976/index.html",{waitUntil:"networkidle"});await p.waitForTimeout(350);
 if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();
 const start=await p.evaluate(({owner,sub})=>{document.querySelector("#rulesetModal")?.classList.remove("open");resetAll();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n===owner);S.level=3;S.classLevels={[owner]:3};S.sub=null;S.subConfirmed=false;pendingSubclass=null;S.base={str:10,dex:18,con:14,int:10,wis:18,cha:18};go(5);renderLevel();return{idx:prog().subs.findIndex(s=>s.n===sub),legacy:PROG_2014[owner].subs.map(s=>s.n),core:Object.values(PROG_2024).reduce((n,p)=>n+p.subs.filter(s=>!s.expansion2024).length,0)}},{owner,sub});
 assert(start.idx>=4);assert(!start.legacy.includes(sub));assert.equal(start.core,48);
 await p.locator("#subGrid [data-sub]").nth(start.idx).click();assert.equal(await p.evaluate(()=>S.sub),null);await p.locator("#confirmSubclass").click();
 const result=await p.evaluate(({owner,level,sub})=>{S.level=level;S.classLevels={[owner]:level};const selected=activeCoreSubclass2024();const spellNames=alwaysPrepared().map(x=>SPELLS.find(s=>s.n===x.n)?.eng);const resources=classResources().filter(x=>x.k.includes(encodeURIComponent(selected.n)));const extras={guidance:grantedSpells2024().some(x=>x.n==="神導術"&&x.mode==="learned"&&String(x.note).includes("60")),tools:proficiencySummary14().tools,con:saveTotal("con"),hm:classResources().find(x=>x.k==="hm")?.effect};const saved=JSON.parse(JSON.stringify(serialize()));const loaded=deserialize(saved);renderFinal();go(11);return{extras,spellNames,resources,save:saved.subName,load:loaded.ok,core:activeCoreSubclass2024()?.n,overflow:document.documentElement.scrollWidth-innerWidth}},{owner,level,sub});
 assert.equal(result.spellNames.length,spellCount,JSON.stringify(result.spellNames));assert.deepEqual(result.resources.map(x=>x.max),caps);assert.deepEqual(result.resources.map(x=>x.rest),rests);assert(result.load&&result.save===sub&&result.core===sub&&result.overflow<=2);
 if(sub==="靈魂學院"){assert(result.extras.guidance);assert(result.extras.tools.includes("紙牌"));}if(sub==="空洞守衛"){assert.equal(result.extras.con,6);assert(result.extras.hm.includes("荒野之怒"));}
 const keys=result.resources.map(x=>x.k);for(const k of keys)await p.locator('[data-ps-resource='+JSON.stringify(k)+'] [data-ps-action="res"][data-ps-delta="1"]').click();
 assert.deepEqual(await p.evaluate(keys=>keys.map(k=>S.play.res[k]),keys),caps.map(()=>1));
 await p.locator('[data-ps-action="rest-short"]').click();await p.locator("[data-rest-submit]").click();await p.locator("[data-rest-close]").click();assert.deepEqual(await p.evaluate(keys=>keys.map(k=>S.play.res[k]),keys),rests.map(r=>r==="short"?0:1));
 await p.locator('[data-ps-action="rest-long"]').click();await p.locator("[data-rest-close]").click();assert.deepEqual(await p.evaluate(keys=>keys.map(k=>S.play.res[k]),keys),caps.map(()=>0));assert.deepEqual(errors,[]);
 console.log(JSON.stringify({width,owner,sub,spells:spellCount,caps,rests,actualCounterAndSave:true}));await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
