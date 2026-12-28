"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{const b=await chromium.launch({headless:true});try{for(const width of [320,390,1440]){
const p=await b.newPage({viewport:{width,height:900}}),errors=[];p.on("pageerror",e=>errors.push(String(e)));
await p.goto((process.env.QA_URL||"http://127.0.0.1:18766/index.html")+"?compendium-copy="+width,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof renderCreatureRef==="function");
await p.waitForTimeout(350);if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();if(await p.locator("#rulesetModal.open").count())await p.locator("#closeRuleset").click();
await p.evaluate(()=>{S.ruleset="2024";syncRulesetUI();go(13)});
for(const [tab,q,search,css,phrase] of [["creature","Steam Mephit","#creatureRefQ",".creature-card","僅受到一半傷害"],["item","Rival Coin","#itemRefQ",".item-card","僅受一半傷害"],["creature","Hydra","#creatureRefQ",".creature-card","一回合中受到至少25傷害"],["item","Bag of Beans","#itemRefQ",".item-card","擲骰隨機決定"],["creature","Adult Copper Dragon","#creatureRefQ",".creature-card","赤銅龍移動至多等於其速度一半的距離"],["creature","Ancient Silver Dragon","#creatureRefQ",".creature-card","銀龍施展以下一道法術"],["creature","Aboleth","#creatureRefQ",".creature-card","生物。豁免失敗"],["item","Cloak of Billowing","#itemRefQ",".item-card","一個附贈動作令它"],["creature","Adult Bronze Dragon","#creatureRefQ",".creature-card","距離青銅龍90呎內的一點"],["creature","Gelatinous Cube","#creatureRefQ",".creature-card","距離方塊5呎內的一處未佔據空間"],["creature","Erinyes","#creatureRefQ",".creature-card","魔繩距離罪魔至少5呎達1小時或更久"],["item","Universal Solvent","#itemRefQ",".item-card","至多1平方呎的粘合劑"],["item","Bag of Holding","#itemRefQ",".item-card","內部約為長2呎、寬2呎、深4呎"],["item","Whelm","#itemRefQ",".item-card","你選擇的每名距離撞擊點60呎內且位於地面上的生物"],["creature","Elemental Spirit","#creatureRefQ",".creature-card","閃電、雷鳴（僅氣）；穿刺、揮砍（僅土）；強酸（僅水）"]]){
await p.locator('[data-r='+JSON.stringify(tab)+']').click();if(tab==='creature'){await p.locator('button[data-pr-filter=\"mode\"][data-pr-value=\"all\"]').click();await p.locator('button[data-pr-filter=\"source\"][data-pr-value=\"all\"]').click();}// Search replaces the catalog asynchronously; do not click a card in the old DOM.
const input=p.locator(search),oldInput=await input.elementHandle();assert(oldInput);
await input.fill(q);await p.waitForFunction(el=>!el.isConnected,oldInput);await oldInput.dispose();
assert.equal(await input.inputValue(),q);
const card=p.locator(css).filter({has:p.locator("summary .pr-name").filter({hasText:new RegExp("｜"+q+"$")})});
await card.waitFor({state:"attached"});assert.equal(await card.count(),1,tab+" exact catalog identity");
await card.locator(":scope > summary").evaluate(x=>x.scrollIntoView({block:"center",behavior:"instant"}));await card.locator(":scope > summary").click();
const body=card.locator(".pr-body");await body.waitFor({state:"visible"});assert.notEqual(await card.getAttribute("open"),null,tab+" detail is open");
const text=await body.innerText();assert(text.includes(phrase),tab+" new explicit outcome: "+text.slice(-400));assert(!/半傷(?!害)/u.test(text));const layout=await body.evaluate(x=>({client:x.clientWidth,scroll:x.scrollWidth,wrap:getComputedStyle(x).overflowWrap,overflow:[...x.querySelectorAll("*")].filter(n=>n.scrollWidth-n.clientWidth>2).map(n=>({tag:n.tagName,cls:String(n.className),client:n.clientWidth,scroll:n.scrollWidth,text:n.innerText?.slice(0,100)})).slice(0,8)}));assert.equal(layout.wrap,"anywhere","5R detail bodies must wrap long unbroken rule phrases across browser fonts");assert(layout.scroll-layout.client<=2,JSON.stringify(layout));console.log("PASS",width,q,phrase);
}
assert.deepEqual(errors,[]);await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
