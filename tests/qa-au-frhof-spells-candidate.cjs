"use strict";
const assert=require("node:assert/strict"), {chromium}=require("playwright");
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME||undefined,args:["--no-sandbox"]});try{
for(const width of [390,1440]){
 const p=await browser.newPage({viewport:{width,height:844}}),errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(process.env.QA_URL||"http://127.0.0.1:17964/index.html",{waitUntil:"networkidle"});
 await p.waitForTimeout(350);if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();
 const base=await p.evaluate(()=>{document.querySelector("#rulesetModal")?.classList.remove("open");resetAll();S.ruleset="2024";syncRulesetUI();return {raw:SPELLS_2024_TUPLES.length,count:spellDb().length,spell:spellDb().find(x=>x.eng==="Spellfire Flare")?.n}});
 assert.equal(base.raw,391);assert.equal(base.count,443,"combined 391+52 native spell catalogue");assert.equal(base.spell,"魔焰閃燃");
 await p.evaluate(()=>go(9));await p.locator('#srefQ').fill("Spellfire Flare");await p.waitForTimeout(250);
 const fr=p.locator('#srefBody [data-sref="魔焰閃燃"]');assert(await fr.count());assert((await fr.innerText()).includes("費倫"));assert((await fr.innerText()).includes("2d10"));
 await p.locator('#srefClear').click();await p.locator('[data-sf-group="source"][data-sf-value="AU"]').click();assert.equal(await p.locator('#srefBody .sref-entry').count(),33);
 await p.locator('#srefClear').click();await p.locator('[data-sf-group="source"][data-sf-value="FRHoF"]').click();assert.equal(await p.locator('#srefBody .sref-entry').count(),19);
 await p.locator('#srefClear').click();
 const found=await p.evaluate(()=>{S.cls=CLASSES.find(x=>x.n==="術士");S.level=3;S.classLevels={"術士":3};S.sub=0;S.subConfirmed=true;S.base={str:10,dex:12,con:14,int:10,wis:12,cha:17};go(6);renderSpells();return {sel:spellsFor("S",1).find(x=>x.eng==="Spellfire Flare")?.n,wrong:spellsFor("C",1).some(x=>x.eng==="Spellfire Flare"),name:spellNameFromEng2024("Spellfire Flare"),choice:levelUpSpellRecords(["魔焰閃燃"])[0]?.identifier}});
 assert.equal(found.sel,"魔焰閃燃");assert(!found.wrong);assert.equal(found.name,"魔焰閃燃");assert.equal(found.choice,"exp-frhof-spellfire-flare");
 const choice=p.locator('[data-prep="魔焰閃燃"]');assert(await choice.count(),"real spell selection");await choice.click();assert(await p.evaluate(()=>S.prepared.has("魔焰閃燃")));
 const grant=await p.evaluate(()=>{const sub=prog().subs[S.sub].n;const old=SUB_SPELLS[sub];try{SUB_SPELLS[sub]=spellMapFromEng2024({[sub]:{3:["Spellfire Flare"]}})[sub];return alwaysPrepared().some(x=>x.n==="魔焰閃燃");}finally{SUB_SPELLS[sub]=old}});assert(grant,"existing subclass fixed grants resolve expansion English identity");
 const saved=await p.evaluate(()=>{const s=JSON.parse(JSON.stringify(serialize()));const ok=deserialize(s).ok;return {ok,prepared:S.prepared.has("魔焰閃燃"),overflow:document.documentElement.scrollWidth-innerWidth}});
 assert(saved.ok && saved.prepared && saved.overflow<=2);
 const edition=await p.evaluate(()=>{S.ruleset="2014";const archive=spellDb().some(x=>x.n==="魔焰閃燃");S.ruleset="2024";S.wowClassId="mage";return {archive,wow:spellDb().some(x=>x.n==="魔焰閃燃")}});assert.deepEqual(edition,{archive:false,wow:false});
 assert.deepEqual(errors,[]);console.log(JSON.stringify({width,base,found,grant,saved,edition,errors}));await p.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
