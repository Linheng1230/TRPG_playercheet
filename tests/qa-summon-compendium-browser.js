"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path"),fs=require("node:fs"),{pathToFileURL}=require("node:url");
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CI?{}:{channel:"chrome"})});
 try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  const url=process.env.QA_URL||pathToFileURL(path.join(__dirname,"../index.html")).href;
  await page.goto(url,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.CreatureImport5R&&window.PlayStatusCreatures5R);
  await require("./enter-expert-creator.cjs")(page);
  // Check the same canonical cost card in each player-facing renderer.
  const materialAudit=await page.evaluate(()=>{
   const priced=SPELLS.filter(sp=>sp.signature?.c?.[2]&&sp.signature.c[3]!=null);
   const failures=[];
   for(const sp of priced){
    const c=sp.signature.c,price=c[3]<1?Math.round(c[3]*100)+" CP":c[3]+" GP";
    for(const [surface,html] of [["sheet",spellSheetEntry({n:sp.n,lv:sp.lv})],["tooltip",spellTipHTML(sp.n)]]){
     const box=document.createElement("div");box.innerHTML=html;
     const amount=box.querySelector(".ci-material-price"),consume=box.querySelector(".ci-material-consume");
     if(!amount?.textContent.includes(price)||!consume||consume.textContent.includes("\u4e0d\u6d88\u8017")===!!c[4])failures.push([sp.eng,surface,price]);
    }
   }
   const noCost=SPELLS.find(sp=>sp.eng==="Fire Bolt");
   return {count:priced.length,totalSpells:SPELLS.length,coreCount:priced.filter(sp=>!sp.expansion).length,expansionIds:priced.filter(sp=>sp.expansion).map(sp=>sp.identifier).sort(),sourceMismatches:priced.filter(sp=>(globalThis.SPELL_EXPANSION_2024?.sourceById?.[sp.identifier]||"")!==sp.expansion).map(sp=>sp.identifier),failures,noCost:spellSheetEntry({n:noCost.n,lv:0}).includes("ci-material-price")};
  });
  // Keep the 67 PHB priced spells and verify all 15 expansion stable IDs through
  // the same sheet/tooltip renderer, rather than simply raising a count.
  assert.deepEqual(materialAudit,{count:82,totalSpells:447,coreCount:67,expansionIds:[
   "battle-familiar","dueling-ground","summon-plant","summon-dinosaur","iron-body","hindsight","invulnerability",
   "death-armor","deryans-helpful-homunculi","laerals-silver-lance","alustriels-mooncloak","songals-elemental-suffusion","elminsters-effulgent-spheres",
   "booming-blade","green-flame-blade"
  ].sort(),sourceMismatches:[],failures:[],noCost:false});
  const save=JSON.parse(fs.readFileSync(path.join(__dirname,"fixtures","legacy-wizard.json"),"utf8")).save;
  save.id="QA_SUMMON_"+width+"_"+Date.now();save.meta={...(save.meta||{}),name:save.id};save.creatureLibrary={wildShape:[],mounts:[],summons:[]};
  await page.locator("#fileInput").setInputFiles({name:save.id+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(save),"utf8")});
  await page.evaluate(()=>gotoSpell("野獸召喚術"));
  const ref=page.locator('.sref-entry').filter({hasText:"Summon Beast"});
  await ref.waitFor({state:"visible"});
  const entry=ref.locator('[data-ci-open="spell"][data-ci-spell="Summon Beast"]');
  assert.match(await ref.locator(".ci-material").innerText(),/200 GP/);
  // Test the same popover renderer used by the creator, followed by an actual button click.
  await page.evaluate(()=>showSpellTip(document.querySelector('[data-sref="野獸召喚術"]'),true));
  const popup=page.locator('#spellTip [data-ci-open="spell"][data-ci-spell="Summon Beast"]');
  assert.match(await page.locator("#spellTip .ci-material-price").innerText(),/200 GP/);
  await popup.click();
  assert.equal(await page.evaluate(()=>creatureRefState.q),"Summon Beast");
  const add=page.locator('[data-ci-import="summon"][data-ci-id="bestial-spirit|xphb"][data-ci-spell="Summon Beast"]');
  await add.click();
  const sheet=page.locator('#ciSheet .ci-card[data-ci-id="bestial-spirit|xphb"]');
  await sheet.locator(":scope > summary").click();
  await sheet.locator("[data-ci-form]").selectOption("Land");await sheet.locator("[data-ci-slot]").selectOption("2");
  await sheet.locator("[data-ci-config]").click();
  assert.match(await sheet.locator(".ci-stat-grid").innerText(),/護甲等級\s*13/);
  assert.match(await sheet.locator(".ci-stat-grid").innerText(),/生命值\s*30/);
  assert.match(await sheet.locator(".ci-summon-attacks").innerText(),/1d8\+6 穿刺/);
  const nav=label=>page.locator("#stepNav .nav-primary button").filter({hasText:label});
  await nav("跑團狀態").click();
  const play=page.locator('#psCreatures .psc-card[data-psc-kind="summon"][data-psc-id="bestial-spirit|xphb"]');
  assert.match(await play.locator(".psc-hp-label").innerText(),/30 \/ 30/);
  assert.match(await play.locator(".ci-material-price").innerText(),/200 GP/);
  await play.locator("[data-psc-amount]").fill("7");await play.locator('[data-psc-op="damage"]').click();
  assert.match(await play.locator(".psc-hp-label").innerText(),/23 \/ 30/);
  await play.locator("[data-ci-form]").selectOption("Air");await play.locator("[data-ci-slot]").selectOption("4");
  await play.locator("[data-ci-config]").click();
  assert.match(await play.locator(".psc-hp-label").innerText(),/23 \/ 30/);
  assert.match(await play.locator(".ci-stat-grid").innerText(),/飛行 60 呎/);
  assert.doesNotMatch(await play.locator(".ci-stat-grid").innerText(),/攀爬/);
  assert.match(await play.locator(".ci-summon-attacks").innerText(),/1d8\+8 穿刺/);
  const hit=play.locator(".ci-summon-attacks [data-sd-kind=d20]").first();
  assert(await hit.count(),"actual caster hit button");
  await hit.click();
  const panel=page.locator("#sharedDicePanel");
  await panel.locator('[data-sd-mode="adv"]').click();
  await panel.locator('[data-sd-close]').click();
  await hit.click();
  assert.match(await panel.locator(".sd-history").innerText(),/2d20kh1/i);
  await panel.locator('[data-sd-close]').click();
  const damage=play.locator(".ci-summon-attacks [data-sd-kind=damage]").first();
  assert.equal(await damage.getAttribute("data-sd-expr"),"1d8+8");
  await damage.click();
  assert.match(await panel.locator(".sd-history").innerText(),/1d8\s*\+\s*8/i);
  await panel.locator('[data-sd-close]').click();
  const id=await page.evaluate(()=>S.id);
  await page.waitForFunction(id=>{try{return JSON.parse(localStorage.getItem("dnd5r:char:"+id)||"null")?.creatureLibrary?.summons?.some(r=>r.form==="Air"&&r.slot===4)}catch{return false}},id);
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof loadChar==="function"&&window.PlayStatusCreatures5R);
  await page.evaluate(id=>{loadChar(id);go(11);document.getElementById("rulesetModal")?.classList.remove("open")},id);
  assert.equal(await play.locator("[data-ci-form]").inputValue(),"Air");
  assert.equal(await play.locator("[data-ci-slot]").inputValue(),"4");
  assert.match(await play.locator(".psc-hp-label").innerText(),/23 \/ 30/);
  const overflow=await play.evaluate(el=>el.scrollWidth>el.clientWidth+2);
  assert.equal(overflow,false,"summon card must not overflow");
  await play.locator('[data-ci-remove="summon"]').click();
  assert.equal(await play.count(),0);assert.equal(await page.evaluate(()=>S.creatureLibrary.summons.length),0);
  // Elemental Spirit: exact catalogue source and selected-form defensive card.
  await page.evaluate(()=>gotoSpell("元素召喚術"));
  const elemRef=page.locator('.sref-entry').filter({hasText:"Summon Elemental"});
  await elemRef.waitFor({state:"visible"});
  await elemRef.locator('[data-ci-open="spell"][data-ci-spell="Summon Elemental"]').click();
  const elemCat=page.locator('.creature-card').filter({hasText:"Elemental Spirit"});
  await elemCat.locator(":scope > summary").click();
  const catalogText=await elemCat.locator(".pr-body").innerText();
  for(const phrase of ["閃電、雷鳴（僅氣）","穿刺、揮砍（僅土）","強酸（僅水）","火焰（僅火）","懸浮；僅氣"])assert(catalogText.includes(phrase),phrase);
  await page.locator('[data-ci-import="summon"][data-ci-id="elemental-spirit|xphb"][data-ci-spell="Summon Elemental"]').click();
  const elemSheet=page.locator('#ciSheet .ci-card[data-ci-id="elemental-spirit|xphb"]');
  await elemSheet.locator(":scope > summary").click();
  await elemSheet.locator("[data-ci-form]").selectOption("Air");
  await elemSheet.locator("[data-ci-slot]").selectOption("4");
  await elemSheet.locator("[data-ci-config]").click();
  assert.match(await elemSheet.locator(".ci-defense").innerText(),/傷害抗性：閃電、雷鳴/);
  await nav("跑團狀態").click();
  const elemPlay=page.locator('#psCreatures .psc-card[data-psc-kind="summon"][data-psc-id="elemental-spirit|xphb"]');
  for(const [form,resist,immune,speed] of [["Air","閃電、雷鳴","毒素","懸浮"],["Earth","穿刺、揮砍","毒素","挖掘"],["Fire","無","毒素、火焰","步行"],["Water","強酸","毒素","游泳"]]){
   await elemPlay.locator("[data-ci-form]").selectOption(form);
   await elemPlay.locator("[data-ci-config]").click();
   const lines=(await elemPlay.locator(".ci-defense").innerText()).split("\n").filter(x=>x.trim());
   assert.deepEqual(lines,["傷害抗性："+resist,"傷害免疫："+immune,"狀態免疫：力竭、麻痺、石化、中毒"],form);
   assert((await elemPlay.locator(".ci-stat-grid").innerText()).includes(speed),form);
   assert.match(await elemPlay.locator(".psc-hp-label").innerText(),/50 \/ 50/);
   assert.equal(await elemPlay.evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
  }
  await page.waitForFunction(id=>{try{return JSON.parse(localStorage.getItem("dnd5r:char:"+id)||"null")?.creatureLibrary?.summons?.some(r=>r.creatureId==="elemental-spirit|xphb"&&r.form==="Water"&&r.slot===4)}catch{return false}},id);
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof loadChar==="function"&&window.PlayStatusCreatures5R);
  await page.evaluate(id=>{loadChar(id);go(11);document.getElementById("rulesetModal")?.classList.remove("open")},id);
  assert.match(await elemPlay.locator(".ci-defense").innerText(),/傷害抗性：強酸/);
  await elemPlay.locator('[data-ci-remove="summon"]').click();
  assert.equal(await elemPlay.count(),0);
  console.log("PASS "+width+"px Elemental Spirit catalogue, four form defenses, HP, persisted Water form");
  assert.deepEqual(errors,[]);
  console.log("PASS "+width+"px: popup -> catalogue -> import -> configure -> play HP -> reload -> remove");
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
