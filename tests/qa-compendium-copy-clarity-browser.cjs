"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{const b=await chromium.launch({headless:true});try{for(const width of [320,390,1440]){
const p=await b.newPage({viewport:{width,height:900}}),errors=[];p.on("pageerror",e=>errors.push(String(e)));
await p.goto((process.env.QA_URL||"http://127.0.0.1:18766/index.html")+"?compendium-copy="+width,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof renderCreatureRef==="function");
await p.waitForTimeout(350);if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();if(await p.locator("#rulesetModal.open").count())await p.locator("#closeRuleset").click();
await p.evaluate(()=>{S.ruleset="2024";syncRulesetUI();go(13)});
for(const [tab,q,search,css,phrase] of [["creature","Steam Mephit","#creatureRefQ",".creature-card","僅受到一半傷害"],["item","Rival Coin","#itemRefQ",".item-card","僅受一半傷害"]]){
await p.locator('[data-r='+JSON.stringify(tab)+']').click();if(tab==='creature'){await p.locator('button[data-pr-filter=\"mode\"][data-pr-value=\"all\"]').click();await p.locator('button[data-pr-filter=\"source\"][data-pr-value=\"all\"]').click();}await p.locator(search).fill(q);const card=p.locator(css).filter({hasText:q}).first();await card.waitFor({state:"attached"});await card.locator(":scope > summary").evaluate(x=>x.scrollIntoView({block:"center",behavior:"instant"}));await card.locator(":scope > summary").click();
const body=card.locator(".pr-body");const text=await body.innerText();assert(text.includes(phrase),tab+" new explicit outcome");assert(!/半傷(?!害)/u.test(text));const layout=await body.evaluate(x=>({client:x.clientWidth,scroll:x.scrollWidth,wrap:getComputedStyle(x).overflowWrap,overflow:[...x.querySelectorAll("*")].filter(n=>n.scrollWidth-n.clientWidth>2).map(n=>({tag:n.tagName,cls:String(n.className),client:n.clientWidth,scroll:n.scrollWidth,text:n.innerText?.slice(0,100)})).slice(0,8)}));assert.equal(layout.wrap,"anywhere","5R detail bodies must wrap long unbroken rule phrases across browser fonts");assert(layout.scroll-layout.client<=2,JSON.stringify(layout));console.log("PASS",width,q,phrase);
}
assert.deepEqual(errors,[]);await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
