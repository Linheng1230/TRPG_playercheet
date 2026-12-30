"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const root=process.env.QA_SITE_ROOT?path.resolve(process.env.QA_SITE_ROOT):path.resolve(__dirname,"..");
const nativePriceFacts=require("./fixtures/expected-srd52-native-equipment-prices.json").rows;
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{try{const file=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error("404");res.setHeader("Content-Type",types[path.extname(file)]||"application/octet-stream");fs.createReadStream(file).pipe(res)}catch(_){res.writeHead(404);res.end("not found")}});
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html";
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined});
 try{for(const width of [390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});await ctx.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(15000);
  try{
   await page.goto(url,{waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0?.professionOptions&&!!window.ZIZI_5R_CREATURES?.length);
   if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
   await page.evaluate(()=>{document.getElementById("rulesetModal")?.classList.remove("open");document.getElementById("rosterModal")?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="\u6230\u58eb");S.classConfirmed=true;S.classLevels={[S.cls.n]:1};S.sp=SPECIES[0];S.bg=BACKGROUNDS[0];for(const a of ABILITIES)S.base[a.k]=12;go(2);update()});

   await page.locator("#enableHouseP0").click();
   await page.evaluate(()=>{S.houseP0.professionChoices={primary:"crafting",secondary:"gathering"};S.gear=HouseRulesP0.reconcileProfessionToolGear(S.gear,S.houseP0.professionChoices);S.gear.professionTracked24=["srd52.scribe.fire-bolt","srd52.scribe.acid-splash","srd52.staff-of-charming","house.recipe.rope-mending"];S.gear.professionMaterials24={"srd52.raw-materials.spell-scroll-0":1,"house.mat.flax-thread":2,"srd52.raw-materials.antitoxin":1}});
   await page.locator("#hpCatalogOpen5R").click();const cat=page.locator("#houseProfessionCatalog5R");
   const snapshot=await page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play}));
   // Real 2024 shop and executable equipment recipes must stay in sync.
   // The site's existing round-down policy uses its stored denomination.
   const equipmentAudit=await page.evaluate(facts=>{
    const h=HouseRulesP0,recipes=h.professionRecipes.filter(r=>r.mode==="official"&&r.output?.kind==="equipment"),mats=new Map(h.professionMaterials.map(m=>[m.id,m])),shop=new Map(shopCatalog().map(x=>[x.id,x]));
    const denom={GP:100,SP:10,CP:1},sourcePrices=new Map(facts.map(f=>["srd52."+f.slug,f.sourcePriceCp]));
    const verify=(r,price)=>{
     const item=shop.get(r.output.id),m=mats.get(r.ingredients[0]?.id),match=m?.name.match(/([0-9.]+) (GP|SP|CP)/),unit=match&&denom[match[2]];
     return !!item&&Number.isSafeInteger(price)&&price>0&&r.hours===8*Math.ceil(price/1000)&&r.ingredients.length===1&&r.ingredients[0].quantity===1&&!!unit&&Math.round(m.gpValue*100)===Math.floor(price/unit/2)*unit;
    };
    return {count:recipes.length,sourceCount:sourcePrices.size,issues:recipes.filter(r=>!verify(r,shop.get(r.output.id)?.cp)||sourcePrices.get(r.id)!==shop.get(r.output.id)?.cp).map(r=>r.id),rejectsPriceDrift:!verify(recipes[0],shop.get(recipes[0].output.id).cp+1000)};
   },nativePriceFacts);
   assert.equal(equipmentAudit.count,94);assert.equal(equipmentAudit.sourceCount,94);assert.deepEqual(equipmentAudit.issues,[]);assert(equipmentAudit.rejectsPriceDrift,"must catch simulated purchase-price drift");

   await cat.locator("#hpcSearch5R").fill("\u528d\u5203\u9632\u8b77\u5377\u8ef8");
   const nonsrd=cat.locator('[data-hpc-recipe="phb24.scribe.blade-ward"]');
   assert.equal(await nonsrd.count(),1);
   const spellSource=nonsrd.locator("[data-hpc-spell-source]");
   assert.equal(await spellSource.count(),1,"non-SRD spell source must not be labeled SRD");
   assert.match(await spellSource.getAttribute("href"),/^https:\/\/www\.dndbeyond\.com\/spells\?/);
   assert.doesNotMatch(await spellSource.innerText(),/SRD|CC BY/);
   assert.match(await nonsrd.locator("[data-hpc-scroll-rule-source]").getAttribute("href"),/SRD_CC_v5\.2\.1\.pdf#page=103$/);
   await cat.locator("#hpcSearch5R").fill(await page.evaluate(()=>HouseRulesP0.professionRecipes.find(r=>r.id==="srd52.scribe.fire-bolt").name));
   const srd=cat.locator('[data-hpc-recipe="srd52.scribe.fire-bolt"]');
   assert.equal(await srd.count(),1);
   assert.equal(await srd.locator('a[href*="SRD_CC_v5.2.1.pdf"]').count(),1);
   assert.equal(await srd.locator('a[href*="creativecommons.org/licenses/by/4.0"]').count(),1);
   await cat.locator("#hpcSearch5R").fill("\u89e3\u6bd2\u5291");
   const antitoxin=cat.locator('[data-hpc-recipe="srd52.antitoxin"]');
   assert.equal(await antitoxin.count(),1);
   assert.equal(await antitoxin.locator("[data-hpc-craft-status]").getAttribute("data-hpc-state"),"ready","actual herbalism gift alone qualifies for Antitoxin");
   assert.match(await antitoxin.innerText(),/\u8349\u85e5\u5de5\u5177.*\u91c0\u9152\u5de5\u5177.*\u64c7\u4e00.*\u540c\u4e00/,"alternative-tool requirement must state only one held/proficient tool");
   await cat.locator('[data-hpc-view="gm"]').click();
   await cat.locator('[data-hpc-gm-kind="recipe"]').click();
   await cat.locator("#hpcSearch5R").fill("\u89e3\u6bd2\u5291");
   const gmAntitoxin=cat.locator('[data-hpc-gm-recipe="srd52.antitoxin"]');
   assert.equal(await gmAntitoxin.count(),1);
   assert.match(await gmAntitoxin.innerText(),/\u8349\u85e5\u5de5\u5177.*\u91c0\u9152\u5de5\u5177.*\u64c7\u4e00.*\u540c\u4e00/,"GM quick reference must use the same alternative requirement");
   // The GM must see actual official skills and every daily prepared spell, not just tools.
   for(const [id,kind] of [["srd52.staff-of-charming","staff"],["srd52.potion-of-healing","healing"],["srd52.scribe.fire-bolt","scroll"]]){
    const name=await page.evaluate(id=>HouseRulesP0.professionRecipes.find(r=>r.id===id).name,id);
    await cat.locator("#hpcSearch5R").fill(name);
    const recipe=cat.locator('[data-hpc-gm-recipe="'+id+'"]');
    assert.equal(await recipe.count(),1,id);
    const text=await recipe.innerText();
    if(kind==="staff"){
     assert.match(text,/\u6280\u80fd\u719f\u7df4\uff1a\u5967\u79d8/,"GM must see required Arcana");
     assert.match(text,/\u6bcf\u500b\u88fd\u4f5c\u65e5\u5747\u9808\u6e96\u5099\u300c[^\u3001\u300d]+\u3001[^\u3001\u300d]+\u3001[^\u3001\u300d]+\u300d/,"all three daily spells must be visible");
    }else{
     assert.doesNotMatch(text,/\u6280\u80fd\u719f\u7df4\uff1a\u5967\u79d8/,"do not add mandatory Arcana to healing or scroll");
     if(kind==="scroll")assert.match(text,/\u719f\u7df4\u5967\u79d8\u6216\u66f8\u6cd5\u5de5\u5177/);
    }
   }
   // GM preparation must disclose the same official raw-availability rule, but never apply it to other material types.
   await cat.locator('[data-hpc-gm-kind="material"]').click();
   for(const [id,expected] of [
    ["srd52.raw-materials.staff-of-charming",true],
    ["srd52.paid-base.staff-of-charming",false],
    ["srd52.raw-materials.spell-scroll-0",false],
    ["srd52.raw-materials.antitoxin",false],
    ["house.mat.flax-thread",false]
   ]){
    const name=await page.evaluate(id=>HouseRulesP0.professionMaterials.find(m=>m.id===id).name,id);
    await cat.locator("#hpcSearch5R").fill(name);
    const gmCard=cat.locator('article[data-hpc-gm-material="'+id+'"]');
    assert.equal(await gmCard.count(),1,id);
    const availability=gmCard.locator("[data-hpc-magic-availability]");
    assert.equal(await availability.count(),expected?1:0,id+" GM availability");
    if(expected){
     assert.match(await availability.innerText(),/75%.*25%.*7\s*\u5929/);
     assert.match(await availability.locator("a").getAttribute("href"),/dndbeyond\.com\/sources\/dnd\/br-2024\/magic-items$/);
    }
   }
   await cat.locator('[data-hpc-view="needs"]').click();
   const summary=cat.locator('[data-hpc-acquisition-summary]');await summary.waitFor({timeout:3000});
   assert.equal(await summary.getAttribute("data-official-value-cp"),"201500");assert.equal(await summary.getAttribute("data-official-paid-base-cp"),"20");assert.equal(await summary.getAttribute("data-house-missing-units"),"4");
   const raw=cat.locator('[data-hpc-need="srd52.raw-materials.spell-scroll-0"]'),base=cat.locator('[data-hpc-need="srd52.paid-base.staff-of-charming"]'),house=cat.locator('[data-hpc-need="house.mat.flax-thread"]');
   const magicRaw=cat.locator('[data-hpc-need="srd52.raw-materials.staff-of-charming"]');
   assert.match(await magicRaw.locator("[data-hpc-magic-availability]").innerText(),/75%.*25%.*7\s*\u5929/,"official magic-raw material availability belongs on the tracked row");
   assert.equal(await raw.locator("[data-hpc-magic-availability]").count(),0,"scribing fee is not DMG magic raw availability");
   assert.equal(await base.locator("[data-hpc-magic-availability]").count(),0,"paid base is a separate acquisition");
   assert.match(await base.innerText(),/\u5168\u50f9\u8cfc\u8cb7.*\u53e6\u884c\u88fd\u4f5c/,"purchase or manufacture must be visible on the tracked base");
   await base.locator("[data-hpc-material-link]").click();
   const baseCard=cat.locator('[data-hpc-material="srd52.paid-base.staff-of-charming"]');
   assert.match(await baseCard.innerText(),/\u5168\u50f9\u8cfc\u8cb7.*\u53e6\u884c\u88fd\u4f5c/);
   assert.match(await baseCard.innerText(),/\u4e0d\u53ef\u91cd\u8907\u767b\u8a18/);
   await cat.locator("[data-hpc-return]").click();
   assert.equal(await house.locator("[data-hpc-magic-availability]").count(),0,"no official availability chance for house samples");
   assert.equal(await house.locator("[data-hpc-normal-gear-price]").count(),0,"no ordinary gear price explanation for house material");
   await magicRaw.locator("[data-hpc-material-link]").click();
   const material=cat.locator('[data-hpc-material="srd52.raw-materials.staff-of-charming"]');
   assert.match(await material.locator("[data-hpc-magic-availability]").innerText(),/75%.*25%.*7\s*\u5929/);
   await cat.locator("[data-hpc-return]").click();
   assert.equal(await raw.getAttribute("data-hpc-acquisition-kind"),"official-value");assert.equal(await base.getAttribute("data-hpc-acquisition-kind"),"official-paid-base");assert.equal(await house.getAttribute("data-hpc-acquisition-kind"),"house-gm");assert.equal(await house.getAttribute("data-missing-cp"),null);
   assert.match(await house.innerText(),/亞麻農地/);
   assert.equal(await page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play})),snapshot);
   assert.match(await summary.innerText(),/2015 GP/);assert.match(await summary.innerText(),/0.2 GP/);
   await cat.locator("#hpcSearch5R").fill("flax-thread");await cat.locator("#hpcSearch5R").fill("麻線");
   assert.equal(await cat.locator("[data-hpc-need]").count(),1);
   assert.equal(await summary.getAttribute("data-official-value-cp"),"201500","summary is for all tracked recipes, not search results");
   await cat.locator("#hpcSearch5R").fill("Phandalin");
   assert.equal(await house.count(),1,"tracked flax must be searchable by canonical settlement template");
   assert.match(await house.locator("[data-hpc-player-places] summary").innerText(),/\u5730\u9ede/);
   await house.locator("[data-hpc-player-places] summary").click();
   assert.match(await house.locator("[data-hpc-player-places]").innerText(),/Phandalin/);
   await cat.locator("#hpcSearch5R").fill("Animated Armor");
   const dust=cat.locator('[data-hpc-need="house.mat.arcanedust"]');
   assert.equal(await dust.count(),1,"tracked dust must be searchable by the canonical construct source");
   assert.equal(await raw.count(),0,"official raw quota is not a fixed monster drop");
   await dust.locator("[data-hpc-player-sources] summary").click();
   assert.match(await dust.locator("[data-hpc-player-source-kind='residue']").first().innerText(),/\u6b98\u7559\u7d20\u6750\u5019\u9078/);
   assert.equal(await summary.getAttribute("data-official-value-cp"),"201500");
   assert.equal(await page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play})),snapshot);
   await cat.locator('[data-hpc-view="gm"]').click();await cat.locator('[data-hpc-gm-kind="material"]').click();
   await cat.locator("#hpcSearch5R").fill(await page.evaluate(()=>HouseRulesP0.professionMaterials.find(m=>m.id==="srd52.raw-materials.acid").name));
   const acidGM=cat.locator('[data-hpc-gm-material="srd52.raw-materials.acid"] [data-hpc-normal-gear-price]');
   assert.equal(await acidGM.count(),1,"GM source guide uses same price basis");
   assert((await acidGM.innerText()).includes("12.5 GP"));
   // A material shared by tracked recipes identifies exactly which recipes contribute;
   // its held stock is still subtracted only once, not allocated to either recipe.
   const oldFixture=await page.evaluate(()=>{const old={gear:JSON.parse(JSON.stringify(S.gear)),choices:{...S.houseP0.professionChoices}};S.houseP0.professionChoices={primary:"alchemy",secondary:"gathering"};S.gear=HouseRulesP0.reconcileProfessionToolGear(S.gear,S.houseP0.professionChoices);S.gear.professionTracked24=["srd52.scribe.fire-bolt","srd52.scribe.acid-splash","kcg107.alchemy.potion.potion-of-healing","house.recipe.potion-climbing"];S.gear.professionMaterials24={"srd52.raw-materials.spell-scroll-0":1,"classic-wow.item.3371":1};saveCurrent(true);renderCraftCatalog5R(document.querySelector("#houseProfessionCatalog5R").parentElement);return old});
   const contributorSnapshot=await page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:JSON.parse(localStorage.getItem(SK.char(S.id)))?.gear}));
   await cat.locator('[data-hpc-view="needs"]').click();
   for(const [mid,ids,kind,cost] of [["srd52.raw-materials.spell-scroll-0",["srd52.scribe.acid-splash","srd52.scribe.fire-bolt"],"official-value","1500"],["classic-wow.item.3371",["house.recipe.potion-climbing","kcg107.alchemy.potion.potion-of-healing"],"house-gm",null]]){
    const mname=await page.evaluate(mid=>HouseRulesP0.professionMaterials.find(m=>m.id===mid).name,mid);await cat.locator("#hpcSearch5R").fill(mname);
    const row=cat.locator('[data-hpc-need="'+mid+'"]'),links=row.locator("[data-hpc-contributors] [data-hpc-recipe-link]");
    assert.equal(await row.getAttribute("data-hpc-acquisition-kind"),kind);assert.equal(await row.getAttribute("data-missing-cp"),cost);
    assert.match(await row.innerText(),/\u7e3d\u9700\u6c42 2\uff0f\u6301\u6709 1\uff0f\u7f3a\u5c11 1/);
    assert.deepEqual((await links.evaluateAll(els=>els.map(e=>e.dataset.hpcRecipeLink))).sort(),ids,"exact tracked contributors, not all catalog links");
    for(const id of ids){
     const fact=await page.evaluate(id=>{const r=HouseRulesP0.professionRecipes.find(r=>r.id===id);return {name:r.name,label:r.sourceLabel}},id);
     const link=row.locator('[data-hpc-recipe-link="'+id+'"]');const t=await link.innerText();assert(t.includes(fact.name)&&t.includes(fact.label));
     assert.equal(await link.getAttribute("data-hpc-contribution-quantity"),"1");
     await link.click();assert.deepEqual(await cat.locator("[data-hpc-recipe]").evaluateAll(els=>els.map(e=>e.dataset.hpcRecipe)),[id]);
     await cat.locator("[data-hpc-return]").click();assert.equal(await row.count(),1);assert.equal(await cat.locator("#hpcSearch5R").inputValue(),mname);assert.equal(await link.evaluate(e=>e===document.activeElement),true);
    }
   }
   assert.equal(await page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:JSON.parse(localStorage.getItem(SK.char(S.id)))?.gear})),contributorSnapshot,"contributors are read-only");
   await page.evaluate(old=>{S.houseP0.professionChoices=old.choices;S.gear=old.gear;saveCurrent(true);renderCraftCatalog5R(document.querySelector("#houseProfessionCatalog5R").parentElement)},oldFixture);
   await cat.locator("#hpcSearch5R").fill("");
   await page.evaluate(()=>{S.houseP0=null;syncRulesetUI();renderCraftCatalog5R(document.querySelector("#houseProfessionCatalog5R").parentElement)});
   await cat.locator('[data-hpc-view="needs"]').click();
   assert.equal(await cat.locator('[data-hpc-need="house.mat.flax-thread"]').count(),0);
   assert.equal(await summary.getAttribute("data-house-missing-units"),"0");
   assert.equal(await summary.getAttribute("data-official-value-cp"),"201500");
   assert.equal(await cat.locator("[data-hpc-player-sources], [data-hpc-player-places]").count(),0,"official mode must not expose house source suggestions");
   for(const term of ["Phandalin","Animated Armor"]){
    await cat.locator("#hpcSearch5R").fill(term);
    assert.equal(await cat.locator("[data-hpc-need]").count(),0,"official raw quotas are not fixed region or creature drops");
    assert.equal(await summary.getAttribute("data-official-value-cp"),"201500");
   }


   // Ordinary gear source guide explains the existing calculation, never mutating inventory.
   await page.evaluate(()=>{S.gear.professionTracked24=["srd52.acid","srd52.bedroll","srd52.sling-bullets"];renderCraftCatalog5R(document.querySelector("#houseProfessionCatalog5R").parentElement)});
   const beforePriceGuide=await page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])}));
   await cat.locator('[data-hpc-view="needs"]').click();await cat.locator("#hpcSearch5R").fill("");
   for(const [slug,purchase,rawPrice,comparison] of [["acid","25 GP","12 GP","12.5 GP"],["bedroll","10 SP","5 SP",null],["sling-bullets","4 CP","2 CP",null]]){
    const id="srd52.raw-materials."+slug, row=cat.locator('[data-hpc-need="'+id+'"]');
    const guide=row.locator("[data-hpc-normal-gear-price]");
    assert.equal(await guide.count(),1,slug+" existing ordinary material calculation guide");
    const check=async el=>{const t=await el.innerText();assert(t.includes(purchase)&&t.includes(rawPrice));assert(t.includes("\u672c\u7ad9\u63a1\u7528\u7684\u63db\u7b97")&&t.includes("\u975e\u5b98\u65b9\u552f\u4e00\u53d6\u6574\u898f\u5247"));assert.equal(await el.locator("[data-hpc-cp-comparison]").count(),comparison?1:0);if(comparison)assert((await el.locator("[data-hpc-cp-comparison]").innerText()).includes(comparison));assert(await el.evaluate(e=>e.getBoundingClientRect().width<=innerWidth));};
    await check(guide);await row.locator("[data-hpc-material-link]").click();
    await check(cat.locator('[data-hpc-material="'+id+'"] [data-hpc-normal-gear-price]'));
    await cat.locator("[data-hpc-return]").click();
   }
   await cat.locator('[data-hpc-view="materials"]').click();
   for(const id of ["srd52.raw-materials.spell-scroll-0","srd52.paid-base.staff-of-charming","srd52.raw-materials.staff-of-charming"]){
    const name=await page.evaluate(id=>HouseRulesP0.professionMaterials.find(m=>m.id===id).name,id);
    await cat.locator("#hpcSearch5R").fill(name);
    const m=cat.locator('[data-hpc-material="'+id+'"]');
    assert.equal(await m.count(),1,id);assert.equal(await m.locator("[data-hpc-normal-gear-price]").count(),0,id+" not ordinary gear");
   }

   assert.equal(await page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])})),beforePriceGuide,"price explanations are read-only");
   // Scribing fee and real additional components are distinct, including reusable/consumed mixtures.
   const scrollIds=["srd52.scribe.clone","srd52.scribe.legend-lore","srd52.scribe.clairvoyance","srd52.scribe.true-strike","srd52.scribe.chromatic-orb","srd52.scribe.revivify","srd52.scribe.dancing-lights","srd52.scribe.fire-bolt"];
   await page.evaluate(ids=>{S.gear.professionTracked24=ids;S.gear.professionMaterials24={"srd52.raw-materials.spell-scroll-0":1,"srd52.raw-materials.spell-scroll-3":1};SpellMaterial5R.addMaterial(S.gear,"mat:鑽石",30000);saveCurrent(true);renderCraftCatalog5R(document.querySelector("#houseProfessionCatalog5R").parentElement)},scrollIds);
   const scrollFacts=await page.evaluate(ids=>ids.map(id=>HouseRulesP0.professionRecipes.find(r=>r.id===id)),scrollIds);
   const scrollStock=()=>page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:JSON.parse(localStorage.getItem(SK.char(S.id)))?.gear}));
   const beforeScroll=await scrollStock();
   await cat.locator('[data-hpc-view="needs"]').click();
   assert.equal(await summary.getAttribute("data-official-value-cp"),"1670500");
   assert.deepEqual((await cat.locator("[data-hpc-scribe-component]").evaluateAll(els=>els.map(e=>e.dataset.hpcScribeComponent))).sort(),scrollFacts.filter(r=>r.scribeSuppliedMaterials).map(r=>r.id).sort());
   for(const fact of scrollFacts.filter(r=>r.scribeSuppliedMaterials)){
    const row=cat.locator('[data-hpc-scribe-component="'+fact.id+'"]'),text=await row.innerText();
    assert(text.includes(fact.scribeSuppliedMaterials)&&text.includes(fact.sourceLabel));
    assert.equal(await row.locator('[data-hpc-recipe-link="'+fact.id+'"]').count(),1);
    if(!fact.scribePricedMaterial&&!fact.scribeGearMaterial)assert(text.includes("手動確認"));
    if(fact.scribePricedMaterial?.kind==="multi-priced"&&fact.scribePricedMaterial.components.some(c=>c.consumed)&&fact.scribePricedMaterial.components.some(c=>!c.consumed)){assert(text.includes("消耗")&&text.includes("不消耗"));}
   }
   assert.equal(await cat.locator('[data-hpc-scribe-component="srd52.scribe.fire-bolt"],[data-hpc-scribe-component="srd52.scribe.raise-dead"]').count(),0);
   assert.deepEqual((await cat.locator("[data-hpc-need] [data-hpc-recipe-link]").evaluateAll(els=>els.map(e=>e.dataset.hpcRecipeLink))).sort(),[...scrollIds].sort());
   const scrollFact=scrollFacts.find(r=>r.id==="srd52.scribe.revivify"),scrollLink=cat.locator('[data-hpc-scribe-component="'+scrollFact.id+'"] [data-hpc-recipe-link="'+scrollFact.id+'"]');
   await cat.locator("#hpcSearch5R").fill(scrollFact.scribeSuppliedMaterials);
   assert.equal(await scrollLink.count(),1);
   assert.equal(await summary.getAttribute("data-official-value-cp"),"1670500");
   await scrollLink.click();assert.deepEqual(await cat.locator("[data-hpc-recipe]").evaluateAll(els=>els.map(e=>e.dataset.hpcRecipe)),[scrollFact.id]);
   await cat.locator("[data-hpc-return]").click();
   assert.equal(await cat.locator("#hpcSearch5R").inputValue(),scrollFact.scribeSuppliedMaterials);
   assert.equal(await scrollLink.evaluate(e=>e===document.activeElement),true);
   assert.equal(await scrollStock(),beforeScroll,"additional components are read-only and never alter material or fee stock");
   assert.deepEqual(errors,[]);
   console.log("PASS acquisition checklist UI",width,"separate source-backed GP quotas/paid base, house location, no inventory mutation");
  }finally{await ctx.close()}
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
