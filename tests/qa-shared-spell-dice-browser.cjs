"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url");
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe"});let checks=0;
 try{for(const width of [390,1440]){
 const ctx=await browser.newContext({viewport:{width,height:900}}),p=await ctx.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve(__dirname,"../index.html")).href,{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>window.CreatorDiceUI&&window.SharedSpellDice5R&&typeof renderPlayStatusTab==="function");
 if(await p.locator("#closeRuleset").isVisible())await p.locator("#closeRuleset").click({force:true});
 const fixture=await p.evaluate(()=>{
  S.ruleset="2024";S.id="qa-spell-dice";S.cls=CLASSES.find(c=>c.n==="\u6cd5\u5e2b");if(!S.cls)throw Error("wizard unavailable");
  S.level=7;S.classLevels={[S.cls.n]:7};ABILITIES.forEach(a=>S.base[a.k]=10);S.base.int=16;
  S.cantrips=new Set([SPELLS.find(x=>x.eng==="Fire Bolt").n]);S.prepared=new Set([SPELLS.find(x=>x.eng==="Fireball").n]);S.slotsUsed={};
  renderPlayStatusTab();
  const buttons=id=>[...document.querySelectorAll('[data-ps-action-spell="'+id+'"] [data-sd-expr]')].map(x=>x.dataset.sdExpr);
  return {firebolt:buttons("2024:fire-bolt"),fireball:buttons("2024:fireball"),attack:playStatusSpellcasting()[0]?.attack,slots:playStatusSlots()};
 });
 assert.ok(fixture.firebolt.includes("2d10"),JSON.stringify(fixture));checks++;
 assert.ok(fixture.firebolt.includes("1d20+"+fixture.attack),JSON.stringify(fixture));checks++;
 assert.ok(fixture.fireball.includes("8d6")&&fixture.fireball.includes("9d6"),JSON.stringify(fixture));checks++;
 const before=await p.evaluate(()=>JSON.stringify({slots:S.slotsUsed,play:S.play}));
 await p.evaluate(()=>{document.querySelector('[data-ps-action-spell="2024:fireball"] [data-sd-expr="9d6"]').click();});
 assert.match(await p.locator("#sharedDicePanel .sd-result").first().innerText(),/9d6/);checks++;
 assert.equal(await p.evaluate(()=>JSON.stringify({slots:S.slotsUsed,play:S.play})),before);checks++;
 const scaled=await p.evaluate(()=>{S.level=17;S.classLevels={[S.cls.n]:17};renderPlayStatusTab();return [...document.querySelectorAll('[data-ps-action-spell="2024:fire-bolt"] [data-sd-expr]')].map(x=>x.dataset.sdExpr);});
 assert.ok(scaled.includes("4d10"));checks++;
 assert.deepEqual(errors,[]);checks++;
 await ctx.close();
 }console.log(JSON.stringify({pass:true,checks,widths:[390,1440]}));}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
