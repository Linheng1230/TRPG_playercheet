"use strict";
// Release gate: verify UI projection of canonical 2024 terms, rather than only
// checking that a translation dictionary exists. A newly added reference tab
// is automatically included in the visible-surface sweep.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const verifyAcademyTerminology=require("./qa-academy-terminology.cjs");
const BASE=process.env.QA_BASE||"http://127.0.0.1:18766";
const sizes=[[1440,900,"desktop"],[390,844,"mobile"]];
const output=[];
function leak(text,legacy){
 const normalized=String(text||"");
 return Object.entries(legacy).filter(([old,correct])=>old!==correct&&normalized.includes(old))
   .map(([old,correct])=>({old,correct}));
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const [width,height,label] of sizes){
   const page=await browser.newPage({viewport:{width,height}});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(BASE+"/index.html?translation-gate="+label,{waitUntil:"domcontentloaded"});
   await page.locator('#refTabs [data-r="class"]').waitFor({state:"attached"});
   await page.waitForTimeout(250);
   if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
   if(await page.locator("#rulesetModal").evaluate(el=>el.classList.contains("open")))
    await page.locator("#closeRuleset").click();
   const model=await page.evaluate(()=>{
    S.ruleset="2024";syncRulesetUI();go(12);
    const migration=globalThis.ZIZI_5R_NAME_MIGRATIONS?.skills||{};
    return {
     migration,
     classes:CLASSES.map(c=>({id:c.n,raw:[...c.sk],
      display:c.sk.map(n=>displayName5R("skills",n))})),
     actual:Object.fromEntries(SKILLS.map(s=>[s.n,displayName5R("skills",s.n)]))
    };
   });
   assert.equal(model.classes.length,12,label+": expected 12 PHB2024 classes");
   assert.equal(model.actual["動物馴養"],"馴獸",label+": canonical 馴獸 lookup");
   assert.equal(model.actual["雜技"],"特技",label+": canonical 特技 lookup");
   assert.equal(model.migration["遊說"],"說服",label+": legacy 說服 alias");
   await page.locator('#refTabs [data-r="class"]').click();
   let checked=0;
   for(const c of model.classes){
    await page.locator('[data-cr5r-class="'+c.id+'"]').click();
    const details=page.locator(".cr5r-skills");
    await details.locator("summary").click();
    const actual=(await details.locator("p").innerText()).split("、").map(x=>x.trim()).filter(Boolean);
    assert.deepEqual(actual,c.display,label+": "+c.id+" bypassed canonical display projection");
    assert.deepEqual(leak(actual.join("、"),model.migration),[],label+": old skill labels in "+c.id);
    checked++;
   }
   // Prove this test actually catches the original regression (mutation QA).
   const target=page.locator(".cr5r-skills p");
   const previous=await target.innerText();
   await target.evaluate(el=>el.textContent="動物馴養");
   assert(leak(await target.innerText(),model.migration).some(x=>x.old==="動物馴養"),
    label+": mutation must be rejected by visibility auditor");
   await target.evaluate((el,value)=>el.textContent=value,previous);
   // Sweep all registered quick-reference tabs, not only the newly patched class tab.
   // New tabs are audited automatically; no per-feature registration is necessary.
   const violations=[];let tabCount=0;
   // All independent reference catalogs share the same canonical display resolver.
   for(const step of [8,12,13]){
    await page.evaluate(i=>go(i),step);
    const tabs=await page.locator('#refTabs [data-r]').evaluateAll(nodes=>
     [...new Set(nodes.map(n=>n.dataset.r).filter(Boolean))]);
    tabCount+=tabs.length;
    for(const tab of tabs){
     await page.locator('#refTabs [data-r="'+tab+'"]').first().click();
     const surface=page.locator("#refBody");
     const visible=await surface.innerText();
     if(tab==="gfeat"&&await surface.locator('[data-gfeat-edition="house"]').count()){
      await surface.locator('[data-gfeat-edition="house"]').click();
      const mode=await surface.innerText();
      assert(mode.includes("2024 房規版")&&mode.includes("生活專長")&&mode.includes("戰鬥專長"),label+": house-feat variant must be included in canonical translation gate");
      assert.equal(await surface.locator('[data-house-thirdparty] [data-feat-import]').count(),0,label+": unapproved third-party options must stay read-only");
      // Preserve every previously available official import, not only the total.
      const expectedImports={
       phb:"actor athlete charger chef crossbow-expert crusher defensive-duelist dual-wielder durable elemental-adept fey-touched grappler great-weapon-master heavily-armored heavy-armor-master inspiring-leader keen-mind lightly-armored mage-slayer martial-weapon-training medium-armor-master moderately-armored mounted-combatant observant piercer poisoner polearm-master resilient ritual-caster sentinel shadow-touched sharpshooter shield-master skill-expert skulker slasher speedy spell-sniper telekinetic telepathic war-caster weapon-master".split(" "),
       frhof:"cold-caster dragonscarred enclave-magic fairy-trickster genie-magic harper-teamwork lordly-resolve mythal-touched orders-resilience purple-dragon-commandant spellfire-adept street-justice zhentarim-tactics".split(" ").map(x=>"frhof-2025/"+x),
       au:"abjuration-adept conjuration-adept divination-adept enchantment-adept evocation-adept illusion-adept necromancy-adept transmutation-adept elemental-familiar otherworldly-familiar soothing-familiar warlike-familiar magic-connoisseur spell-resistant spell-subterfuge".split(" ").map(x=>"au-2026/"+x),
       wow:"fingers-of-frost fists-of-fury hot-streak elusive-brawler clearcasting".split(" ").map(x=>"wow/"+x)
      };
      const imports=await surface.locator('tr[data-gfeat-id] [data-feat-import]').evaluateAll(buttons=>buttons.map(b=>{
       const row=b.closest("tr");return {id:b.dataset.featImport,rowId:row.dataset.gfeatId,source:row.dataset.featSourceKey||"phb",category:row.dataset.featCategory};
      }));
      assert.equal(imports.length,75,label+": 42 PHB + 13 FRHoF + 15 AU + 5 distinct public WoW general feat imports");
      assert(imports.every(x=>x.id===x.rowId&&x.category==="general"&&Object.hasOwn(expectedImports,x.source)),label+": no mismatched rows, origin/boon or third-party imports");
      for(const [source,ids] of Object.entries(expectedImports)){
       assert.deepEqual(imports.filter(x=>x.source===source).map(x=>x.id).sort(),ids.sort(),label+": exact official import identities for "+source);
      }
      const compatibility=await page.evaluate(()=>{const api=window.FeatExpansion2024,legacy=api.byId("au-2026/warlike-familiar"),fresh=api.byId("arcana-unleashed/warlike-familiar"),familiar=api.byId("arcana-unleashed/familiar-friend");return {same:legacy.id===fresh.id&&legacy.id==="au-2026/warlike-familiar",familiar:familiar.id,spell:legacy.grants[0].spell,resource:legacy.resources[0].id,normal:api.modeAllowed(legacy,{ruleset:"2024"}),wow:api.modeAllowed(legacy,{ruleset:"2024",wow:true}),doki:api.modeAllowed(api.byId("third-party/doki-v9.1/natural-climber"),{ruleset:"2024"}),publicWow:api.modeAllowed(api.byId("wow/fingers-of-frost"),{ruleset:"2024",wow:true})}});
      assert.deepEqual(compatibility,{same:true,familiar:"au-2026/familiar-friend",spell:"battle-familiar",resource:"exp-au-battle-familiar",normal:true,wow:false,doki:false,publicWow:true},label+": stable feat IDs, prior free-cast ledger, canonical AU spell and mode isolation");
      // 104 = 130 third-party source rows - 26 approved Doki moved into the main catalog.
      assert.equal(await surface.locator('tr[data-house-feat-id]').count(),104,label+": house source catalog provenance count");
      const ancient=Object.fromEntries(Object.entries(model.migration).filter(([old])=>old.length>=4));
      for(const item of leak(mode,ancient))violations.push({step,tab,edition:"house",kind:"text",...item});
      await surface.locator('[data-gfeat-edition="official"]').click();
     }
     const longLegacy=Object.fromEntries(Object.entries(model.migration).filter(([old])=>old.length>=4));
     for(const item of leak(visible,longLegacy))violations.push({step,tab,kind:"text",...item});
     const uiLabels=await surface.locator('button,label,summary,option,th,dt,h1,h2,h3,h4,h5,h6,[role="option"]').allTextContents();
     for(const text of uiLabels.map(x=>x.trim()).filter(Boolean)){
      for(const [old,correct] of Object.entries(model.migration)){
       if(old===correct)continue;
       if(text===old||text.startsWith(old+"（")||text.startsWith(old+" (")||text.startsWith(old+"："))
        violations.push({step,tab,kind:"label",old,correct,text:text.slice(0,80)});
      }
     }
    }
   }
   assert.deepEqual(violations,[],label+": visible 2024 reference terms drifted: "+JSON.stringify(violations));
   // Character sheet is a distinct consumer of the same creature projection.
   // Open the actual collapsed source block, rather than checking only the card markup.
   const companions=await page.evaluate(()=>{
    resetState();S.ruleset="2024";syncRulesetUI();
    S.cls=CLASSES.find(x=>x.n==="\u904a\u4fe0");S.classConfirmed=true;
    S.level=3;S.classLevels={"\u904a\u4fe0":3};
    S.sub=PROG_2024["\u904a\u4fe0"].subs.findIndex(x=>x.n==="\u7378\u738b");S.subConfirmed=true;
    S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];
    S.base={str:10,dex:14,con:14,int:10,wis:18,cha:8};
    return ZIZI_5R_CREATURES.filter(x=>x.summonedByClass?.startsWith("Ranger")).map(x=>{
     const z=ZIZI_5R_CREATURES_ZH[x.id];
     return {id:x.id,name:z.nameZh,english:x.name,page:x.page,expected:[z.acZh,z.hpZh,...z.actionsZh.map(a=>a.t)]};
    });
   });
   assert.equal(companions.length,3);
   const compact=t=>String(t).replace(/\s+/g,"");
   for(const c of companions){
    await page.evaluate(name=>{classChoiceStore2024("\u904a\u4fe0").primalBeast=name;go(7);},c.name);
    await page.locator('#finalJumpNav [data-sheet-jump="creatures"]').click();
    const card=page.locator('#ciSheet .ci-card[data-ci-kind="companion"]');
    assert.equal(await card.getAttribute("data-ci-id"),c.id);
    await card.locator(':scope > summary').click();
    assert.equal(await card.locator('.ci-stat-grid').count(),1,label+": compact grid");
    const art=await card.locator('.ci-metric').first().evaluate(async e=>{
     const c=getComputedStyle(e),i=getComputedStyle(e.querySelector('b'),'::before');
     const url=i.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
     let decoded=false;if(url){const img=new Image();img.src=url;try{await img.decode();decoded=img.naturalWidth>0}catch{}}
     return {radius:parseFloat(c.borderTopLeftRadius),gradient:c.backgroundImage,icon:i.backgroundImage,decoded};
    });
    assert(art.radius>=9&&art.gradient.includes("linear-gradient")&&art.icon.includes("painted-icons.webp")&&art.decoded,label+": creature dossier painted art must actually render");
    assert(await card.locator('.ci-ability-stat').first().evaluate(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius)>=9&&getComputedStyle(e.querySelector('b'),'::before').backgroundImage.includes("painted-icons.webp")),label+": ability ornament");

    assert.equal(await card.locator('.ci-metric').count(),8);
    assert.equal(await card.locator('.ci-ability-stat').count(),6);
    assert.equal(await card.locator('.ci-calc[open]').count(),0,label+": calculations default closed");
    assert.equal(await card.locator('.ci-calc-body:visible').count(),0);
    const intel=card.locator('.ci-ability-stat').nth(3);
    assert.equal(await intel.locator('.ci-check strong').innerText(),'+1',label+": level 3 intelligence result");
    assert(await intel.locator('.ci-check strong').evaluate(x=>parseFloat(getComputedStyle(x).fontSize)>=24),label+": result readable");
    await intel.locator('.ci-calc>summary').click();
    assert.equal(await intel.locator('.ci-calc-body').innerText(),'\u667a\u529b\u8abf\u6574\u503c -1 + \u719f\u7df4 +2');
    assert.equal(await intel.locator('.ci-calc-body [data-ability-modifier="1"]').innerText(),'\u667a\u529b\u8abf\u6574\u503c -1');
    assert.equal(await intel.locator('.ci-calc-body .proficiency-semantic').innerText(),'\u719f\u7df4 +2');
    await intel.locator('.ci-calc>summary').click();
    assert.equal(await intel.locator('.ci-calc-body').isVisible(),false);
    assert(await card.locator('.ci-damage-type').isVisible(),label+": damage type always visible");
    const source=card.locator('details.ci-rules').filter({has:page.locator('summary').filter({hasText:"\u539f\u59cb\u8cc7\u6599\u4f86\u6e90"})});
    await source.locator(':scope > summary').click();
    const actual=await source.locator(".ci-rule p").allInnerTexts();
    assert.deepEqual(actual.map(compact),c.expected.map(compact),label+": expanded companion source must use canonical Chinese projection: "+c.id);
    const heading=await source.locator(':scope > summary').innerText();
    assert(heading.includes(c.name)&&heading.includes(c.english)&&heading.includes("XPHB "+c.page),label+": bilingual identity/source");
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
    assert(overflow<=2,label+": expanded companion overflow "+c.id);
    await page.evaluate(()=>go(11));
    const play=page.locator('#psCreatures .psc-card[data-psc-kind="companion"]');
    const calculation=play.locator('.ci-stat-grid .ci-calc');
    assert(await play.locator('.ci-metric').first().evaluate(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius)>=9&&getComputedStyle(e.querySelector('b'),'::before').backgroundImage.includes("painted-icons.webp")),label+": same play dossier art");
    assert.equal(await play.locator('.ci-calc[open]').count(),0,label+": play calculation collapsed");
    assert.equal(await play.locator('.ci-calc-body:visible').count(),0);
    assert(await play.locator('.ci-metric>b').first().evaluate(x=>parseFloat(getComputedStyle(x).fontSize)>=22));
    for(const summary of await calculation.locator('summary').all())await summary.click();
    assert(await play.locator('.ci-stat-grid .ci-calc-body').first().isVisible());
    assert.equal(await play.locator('.ci-stat-grid .ci-calc-body .proficiency-semantic').count(),2);

   }
   assert.deepEqual(errors,[],label+": browser errors");
   const viewport=await page.evaluate(()=>({
    documentWidth:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth
   }));
   assert(viewport.documentWidth<=viewport.viewport+2,label+": horizontal overflow");
   output.push({label,checkedClasses:checked,referenceTabs:tabCount,companionSourceCards:companions.length,termViolations:0,errors:0,viewport});
   await page.close();
   output[output.length-1].academy=await verifyAcademyTerminology(browser,BASE,width,height);
  }
  console.log(JSON.stringify({PASS:true,gate:"2024 canonical translation projection",output},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
