"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{try{if(req.method!=="GET")throw Error("405");const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);const file=path.resolve(root,"."+(pathname==="/cloud-vault/"?"/cloud-vault/index.html":pathname));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error("404");res.setHeader("Content-Type",types[path.extname(file)]||"application/octet-stream");fs.createReadStream(file).pipe(res)}catch(_){res.writeHead(404);res.end("not found")}});
const trackedSearchFailures=[];
const materialAcquisitionFailures=[];
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html";
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined});
 try{for(const width of process.env.QA_WIDTH?[Number(process.env.QA_WIDTH)]:[390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce",serviceWorkers:"block"});await ctx.route("**/*",r=>r.request().method()==="GET"&&new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());if(typeof ctx.routeWebSocket!=="function")throw Error("WEBSOCKET_BLOCK_UNAVAILABLE");await ctx.routeWebSocket("**/*",ws=>ws.close());
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(15000);
  try{
   await page.goto(url,{waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0?.professionOptions&&!!window.ZIZI_5R_CREATURES?.length);
   if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
   await page.evaluate(()=>{document.getElementById("rulesetModal")?.classList.remove("open");document.getElementById("rosterModal")?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="\u6230\u58eb");S.classConfirmed=true;S.classLevels={[S.cls.n]:1};S.sp=SPECIES[0];S.bg=BACKGROUNDS[0];for(const a of ABILITIES)S.base[a.k]=12;go(2);update()});
   await page.locator("#enableHouseP0").click();await page.locator("#hpCatalogOpen5R").click();const cat=page.locator("#houseProfessionCatalog5R");
   {
    // Search displayed acquisition guidance without changing character stock, source, tier or mode.
    const acquisitionFixture=await page.evaluate(()=>({house:S.houseP0,gear:S.gear}));
    const search=cat.locator("#hpcSearch5R"),source=cat.locator("#hpcSource5R"),tier=cat.locator("#hpcMaterialTier5R");
    const selectView=id=>cat.locator('[data-hpc-view="'+id+'"]').click();
    const material=id=>cat.locator('[data-hpc-material="'+id+'"]'),need=id=>cat.locator('[data-hpc-need="'+id+'"]');
    const rerender=()=>page.evaluate(()=>renderCraftCatalog5R(document.querySelector("#houseProfessionCatalog5R").parentElement));
    const state=()=>page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:JSON.parse(localStorage.getItem(SK.char(S.id)))?.gear}));
    const staff="srd52.paid-base.staff-of-striking",bottle="classic-wow.item.3371",rid="srd52.staff-of-striking",br="kcg107.alchemy.potion.potion-of-healing";
    const meta=await page.evaluate(ids=>ids.map(id=>HouseRulesP0.professionMaterials.find(m=>m.id===id)),[staff,bottle]);
    assert(meta[0].acquisition.includes("\u53e6\u884c\u88fd\u4f5c"));assert(meta[1].acquisition.includes("\u5408\u683c\u7a7a\u74f6"));assert.equal(meta[0].mode,"official");assert.equal(meta[1].mode,"trial");assert.equal(meta[1].rarity,null);
    const query1="\u53e6\u884c\u88fd\u4f5c",query2="\u5408\u683c\u7a7a\u74f6";
    const observe=async(label,id,query,row)=>{await search.fill(query);const count=await row(id).count();console.log("ACQUISITION_QUERY",width,label,id,JSON.stringify(query),"count="+count);if(count!==1)materialAcquisitionFailures.push({width,label,id,count});};
    const setup=async(stock,house)=>{await page.evaluate(({staff,bottle,rid,br,stock,house})=>{if(!house)S.houseP0=null;else S.houseP0.professionChoices={primary:"alchemy",secondary:"gathering"};S.gear.professionTracked24=[rid,br];S.gear.professionMaterials24=stock?{[staff]:1,[bottle]:1}:{};syncRulesetUI();saveCurrent(true)},{staff,bottle,rid,br,stock,house});await rerender()};
    await setup(false,true);
    const before=await state();
    await selectView("materials");await source.selectOption("official");await tier.selectOption("all");await search.fill(meta[0].name);assert.equal(await material(staff).count(),1);assert((await material(staff).innerText()).includes(query1));
    await observe("materials official",staff,query1,material);
    await source.selectOption("trial");await search.fill(meta[0].name);assert.equal(await material(staff).count(),0);
    await search.fill(meta[1].name);assert.equal(await material(bottle).count(),1);assert((await material(bottle).innerText()).includes(query2));
    await observe("materials trial",bottle,query2,material);
    await tier.selectOption("initial");await search.fill(meta[1].name);assert.equal(await material(bottle).count(),0);
    await tier.selectOption("unknown");await search.fill(meta[1].name);assert.equal(await material(bottle).count(),1);
    await observe("materials trial unknown tier",bottle,query2,material);
    await tier.selectOption("all");await source.selectOption("official");await search.fill(meta[1].name);assert.equal(await material(bottle).count(),0);
    await source.selectOption("all");await selectView("needs");await search.fill(meta[0].name);assert.equal(await need(staff).count(),1);await observe("needs official",staff,query1,need);
    await search.fill(meta[1].name);assert.equal(await need(bottle).count(),1);await observe("needs trial",bottle,query2,need);
    await selectView("bag");for(const [id,query] of [[staff,query1],[bottle,query2]]){await search.fill(query);assert.equal(await material(id).count(),0,"empty bag does not create stock")}
    for(const v of ["region","monster"]){await selectView(v);for(const [id,query] of [[staff,query1],[bottle,query2]]){await search.fill(query);assert.equal(await material(id).count(),0,v+" must not invent source")}}
    assert.equal(await state(),before,"read-only search and filters");
    await setup(true,true);const stocked=await state();
    await selectView("materials");await source.selectOption("all");await tier.selectOption("all");await selectView("bag");
    for(const [id,m,query] of [[staff,meta[0],query1],[bottle,meta[1],query2]]){await search.fill(m.name);assert.equal(await material(id).count(),1);assert.equal(await material(id).locator('[data-hpc-stock="'+id+'"]').innerText(),"1");await observe("stocked bag",id,query,material)}
    assert.equal(await state(),stocked);
    await setup(true,false);const official=await state();await selectView("materials");await search.fill(meta[1].name);assert.equal(await material(bottle).count(),0);await selectView("bag");await search.fill(meta[1].name);assert.equal(await material(bottle).count(),0,"official mode hides legacy trial stock");
    await search.fill(meta[0].name);assert.equal(await material(staff).count(),1);await observe("official mode stocked bag",staff,query1,material);
    assert.equal(await state(),official);
    await page.evaluate(f=>{S.houseP0=f.house;S.gear=f.gear;syncRulesetUI();saveCurrent(true)},acquisitionFixture);await rerender();
   }
   {
    // Tracking is a view of the same authorized recipes: text search must have the same field coverage.
    const savedFixture=await page.evaluate(()=>({house:S.houseP0,gear:S.gear,skills:[...S.skills],bgChoice:S.bgChoice2024,bg:S.bg?.n}));
    const rerender=()=>page.evaluate(()=>renderCraftCatalog5R(document.querySelector("#houseProfessionCatalog5R").parentElement));
    const state=()=>page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:JSON.parse(localStorage.getItem(SK.char(S.id)))?.gear}));
    const row=id=>cat.locator('[data-hpc-recipe="'+id+'"]');
    const search=cat.locator("#hpcSearch5R"),source=cat.locator("#hpcSource5R"),ready=cat.locator("#hpcReadyOnly5R");
    const selectView=id=>cat.locator('[data-hpc-view="'+id+'"]').click();
    const tier=id=>cat.locator('#hpcTiers5R [data-hpc-tier="'+id+'"]').click();
    const staff="srd52.staff-of-striking",thunder="srd52.staff-of-thunder-and-lightning",smoke="house.recipe.smoke-bomb",locked="house.recipe.potion-greater-healing";
    const compare=async({mode,id,selectedTier,sourceValue,readyOnly=false,queries})=>{
     const before=await state();
     for(const [field,query] of queries){
      await selectView("recipes");await source.selectOption(sourceValue);await ready.setChecked(readyOnly);await tier(selectedTier);await search.fill(query);
      assert.equal(await row(id).count(),1,mode+" normal "+field+" fixture must match");
      assert.equal(await row(id).locator("[data-hpc-track]").getAttribute("aria-pressed"),"true");
      await selectView("tracked");await search.fill(query);
      const count=await row(id).count();if(count!==1)trackedSearchFailures.push({width,mode,field,id,count});
      console.log("TRACKED_SEARCH_FIELD",width,mode,field,"normal=1","tracked="+count);
      assert.equal(await source.inputValue(),sourceValue);assert.equal(await ready.isChecked(),readyOnly);
     }
     assert.equal(await state(),before,mode+" query navigation remains read-only");
    };
    await page.evaluate(({staff,thunder,smoke})=>{S.houseP0=null;syncRulesetUI();const tool="\u6728\u96d5\u5de5\u5177";S.bg=BACKGROUNDS.find(b=>b.n==="\u5de5\u5320");S.bgChoice2024={tool};S.skills=new Set(["\u5967\u79d8"]);S.gear.items=tool;S.gear.professionTracked24=[staff,thunder,smoke];S.gear.professionMaterials24={"srd52.raw-materials.staff-of-striking":1,"srd52.paid-base.staff-of-striking":1};saveCurrent(true)},{staff,thunder,smoke});await rerender();
    await compare({mode:"official",id:staff,selectedTier:"advanced",sourceValue:"official",readyOnly:true,queries:[["English","Staff of Striking"],["source","SRD 5.2.1"],["tool","\u6728\u96d5\u5de5\u5177"],["effect","\u653b\u64ca\u6aa2\u5b9a\u8207\u50b7\u5bb3\u64f2\u9ab0"],["name","\u5f37\u8972\u6cd5\u6756"],["ingredient","\u6728\u6756"]]});
    const beforeOfficialNegatives=await state();
    await search.fill("Staff of Thunder and Lightning");assert.equal(await row(thunder).count(),0,"ready-only excludes missing-stock tracked recipe");
    await ready.uncheck();await search.fill("\u96f7\u9706\u6cd5\u6756");assert.equal(await row(thunder).count(),1,"tracked but not ready remains visible when filter relaxed");
    await search.fill("Staff of Power");assert.equal(await row("srd52.staff-of-power").count(),0,"untracked matches never appear");
    await search.fill("\u7159\u9727\u5f48");assert.equal(await row(smoke).count(),0,"official mode excludes imported trial tracking");
    await search.fill("\u5f37\u8972\u6cd5\u6756");const sourceLink=row(staff).locator('[data-hpc-material-link="srd52.paid-base.staff-of-striking"]');
    await sourceLink.click();await cat.locator("[data-hpc-return]").click();assert.equal(await row(staff).count(),1);assert(await sourceLink.evaluate(e=>e===document.activeElement));assert.equal(await search.inputValue(),"\u5f37\u8972\u6cd5\u6756");
    assert.equal(await state(),beforeOfficialNegatives);
    await page.evaluate(({f,smoke,staff,locked})=>{S.houseP0=f.house;S.gear=f.gear;S.skills=new Set(f.skills);S.bgChoice2024=f.bgChoice;S.bg=BACKGROUNDS.find(x=>x.n===f.bg)||BACKGROUNDS[0];S.houseP0.professionChoices={primary:"alchemy",secondary:"gathering"};S.gear=HouseRulesP0.reconcileProfessionToolGear(S.gear,S.houseP0.professionChoices);S.gear.professionTracked24=[smoke,staff,locked];syncRulesetUI();saveCurrent(true)},{f:savedFixture,smoke,staff,locked});await rerender();
    await compare({mode:"house",id:smoke,selectedTier:"initial",sourceValue:"trial",queries:[["source","DM \u6838\u51c6"],["tool","\u934a\u91d1\u5de5\u5177"],["effect","\u5f37\u98a8\u5439\u6563"],["name","\u7159\u9727\u5f48"],["ingredient","\u70ad\u7c89"]]});
    const beforeHouseNegatives=await state();
    await search.fill("Staff of Striking");assert.equal(await row(staff).count(),0,"trial source excludes tracked official recipes");
    await source.selectOption("official");await search.fill("\u7159\u9727\u5f48");assert.equal(await row(smoke).count(),0,"official source excludes tracked trial recipes");
    await source.selectOption("trial");await search.fill("\u5f37\u6548\u6cbb\u7642\u85e5\u6c34");assert.equal(await row(locked).count(),0,"locked trial recipe is never shown even when present in old tracking");
    await search.fill("");assert.equal(await row(locked).count(),0);
    assert.equal(await state(),beforeHouseNegatives);
    await page.evaluate(f=>{S.houseP0=f.house;S.gear=f.gear;S.skills=new Set(f.skills);S.bgChoice2024=f.bgChoice;S.bg=BACKGROUNDS.find(x=>x.n===f.bg)||BACKGROUNDS[0];syncRulesetUI();saveCurrent(true)},savedFixture);await rerender();
   }
   // Search results must explain the selected tier without silently changing any filter.
   const originalTierFixture=await page.evaluate(()=>({house:S.houseP0,gear:S.gear,skills:[...S.skills],bgChoice:S.bgChoice2024,bg:S.bg?.n,level:S.level,classLevels:S.classLevels}));
   const rerenderCatalog=()=>page.evaluate(()=>renderCraftCatalog5R(document.querySelector('#houseProfessionCatalog5R').parentElement));
   const tierSearchState=()=>page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:JSON.parse(localStorage.getItem(SK.char(S.id)))?.gear}));
   const tierHint=cat.locator('[data-hpc-tier-suggestions]');
   const tierButton=id=>tierHint.locator('[data-hpc-tier-suggestion="'+id+'"]');
   const searchField=cat.locator('#hpcSearch5R'),sourceField=cat.locator('#hpcSource5R'),professionField=cat.locator('#hpcProfession5R'),readyField=cat.locator('#hpcReadyOnly5R');
   await page.evaluate(()=>{S.houseP0=null;syncRulesetUI();const tool="\u6728\u96d5\u5de5\u5177";S.bg=BACKGROUNDS.find(b=>b.n==="\u5de5\u5320");S.bgChoice2024={tool};S.skills=new Set(["\u5967\u79d8"]);S.gear.items=tool;S.gear.professionMaterials24={"srd52.raw-materials.staff-of-striking":1,"srd52.paid-base.staff-of-striking":1};saveCurrent(true)});await rerenderCatalog();
   const tierBefore=await tierSearchState(),staff=cat.locator('[data-hpc-recipe="srd52.staff-of-striking"]');
   await sourceField.selectOption("official");await professionField.selectOption("enchanting");await readyField.check();
   assert.equal(await tierHint.count(),0,"no empty-query suggestion");
   await searchField.fill("Staff of Striking");
   assert.equal(await staff.count(),0,"manual search retains initial tier");
   assert.equal(await tierButton("advanced").count(),1,"existing exact qualified recipe must have a cross-tier escape");
   assert.equal(await tierButton("advanced").getAttribute("data-hpc-tier-match-count"),"1");
   assert.equal(await cat.locator('[data-hpc-tier][aria-pressed="true"]').first().getAttribute("data-hpc-tier"),"initial");
   await tierButton("advanced").click();
   assert.equal(await staff.count(),1);assert(await staff.locator('[data-hpc-work="start"]').isEnabled());
   assert.equal(await tierHint.count(),0,"no suggestion when current tier has results");
   assert.equal(await searchField.inputValue(),"Staff of Striking");assert.equal(await sourceField.inputValue(),"official");assert.equal(await professionField.inputValue(),"enchanting");assert(await readyField.isChecked());
   const ingredient=staff.locator('[data-hpc-material-link="srd52.paid-base.staff-of-striking"]');await ingredient.click();await cat.locator('[data-hpc-return]').click();
   assert.equal(await staff.count(),1);assert(await ingredient.evaluate(e=>e===document.activeElement));assert(await readyField.isChecked());
   await cat.locator('#hpcTiers5R [data-hpc-tier="initial"]').click();
   await professionField.selectOption("alchemy");assert.equal(await tierHint.count(),0,"wrong profession must not suggest hidden recipe");
   await professionField.selectOption("enchanting");await searchField.fill("Staff of Thunder and Lightning");
   assert.equal(await tierHint.count(),0,"ready-only suppresses an unqualified or missing-stock recipe");
   await readyField.uncheck();assert.equal(await tierButton("advanced").count(),1,"relaxing ready-only restores the ordinary matches");
   await searchField.fill("Horn of Valhalla");
   const hornCount=Number(await tierButton("advanced").getAttribute("data-hpc-tier-match-count"));assert(hornCount>1,"multiple matching recipes are counted separately");
   await tierButton("advanced").click();
   assert.equal(await cat.locator('[data-hpc-recipe]').count(),hornCount,"suggested count equals the existing tier filter results");
   assert.equal(await tierSearchState(),tierBefore,"official cross-tier navigation remains read-only");
   await page.evaluate(f=>{S.houseP0=f.house;S.gear=f.gear;S.skills=new Set(f.skills);S.bgChoice2024=f.bgChoice;S.bg=BACKGROUNDS.find(b=>b.n===f.bg)||BACKGROUNDS[0];S.level=f.level;S.classLevels=f.classLevels;S.houseP0.professionChoices={primary:"alchemy",secondary:"gathering"};S.gear=HouseRulesP0.reconcileProfessionToolGear(S.gear,S.houseP0.professionChoices);syncRulesetUI();saveCurrent(true)},originalTierFixture);await rerenderCatalog();
   const lockedBefore=await tierSearchState();
   await sourceField.selectOption("trial");await professionField.selectOption("alchemy");await searchField.fill("\u5f37\u6548\u6cbb\u7642\u85e5\u6c34");
   assert.equal(await cat.locator('[data-hpc-recipe="house.recipe.potion-greater-healing"]').count(),0);assert.equal(await tierHint.count(),0,"locked trial match is not disclosed");
   assert(await cat.locator('#hpcTiers5R [data-hpc-tier="intermediate"]').isDisabled());
   assert.equal(await tierSearchState(),lockedBefore);
   // The same recipe becomes discoverable only when the existing rank unlocks it.
   await page.evaluate(()=>{S.level=5;S.classLevels={[S.cls.n]:5};saveCurrent(true)});await rerenderCatalog();
   const unlockedBefore=await tierSearchState();
   await sourceField.selectOption("trial");await professionField.selectOption("alchemy");await searchField.fill("\u5f37\u6548\u6cbb\u7642\u85e5\u6c34");
   assert.equal(await tierButton("intermediate").count(),1,"unlocked house recipe may link to intermediate");
   assert.equal(await tierButton("intermediate").getAttribute("data-hpc-tier-match-count"),"1");
   await tierButton("intermediate").click();assert.equal(await cat.locator('[data-hpc-recipe="house.recipe.potion-greater-healing"]').count(),1);assert.equal(await cat.locator('[data-hpc-recipe][data-official-craft-recipe]').count(),0);
   await cat.locator('#hpcTiers5R [data-hpc-tier="initial"]').click();await searchField.fill("\u5353\u8d8a\u6cbb\u7642\u85e5\u6c34");
   assert.equal(await tierHint.count(),0,"higher locked house rank is still not disclosed");
   assert.equal(await tierSearchState(),unlockedBefore);
   await page.evaluate(f=>{S.houseP0=f.house;S.gear=f.gear;S.skills=new Set(f.skills);S.bgChoice2024=f.bgChoice;S.bg=BACKGROUNDS.find(b=>b.n===f.bg)||BACKGROUNDS[0];S.level=f.level;S.classLevels=f.classLevels;syncRulesetUI();saveCurrent(true)},originalTierFixture);await rerenderCatalog();
   const snapshot=await page.evaluate(()=>JSON.stringify({house:S.houseP0,gear:S.gear}));
   const exact=await page.evaluate(()=>{const api=window.HouseRulesP0,view=api.projectProfessionRecipeCatalog({ruleset:S.ruleset,profile:S.houseP0.profile,selection:S.houseP0.professionChoices,totalLevel:S.level,proficiencyBonus:pb(),recipes:api.professionRecipes,materials:api.professionMaterials}),ref=api.projectProfessionGMReference({ruleset:S.ruleset,profile:S.houseP0.profile,selection:S.houseP0.professionChoices,totalLevel:S.level,proficiencyBonus:pb(),creatures:window.ZIZI_5R_CREATURES,creatureZh:window.ZIZI_5R_CREATURES_ZH});const c=ref.creatures.find(x=>x.id==="brass-dragon-wyrmling|xmm"),place=ref.locationTemplates.find(x=>x.id==="place-phandalin"),ids=new Set(view.materials.filter(m=>m.mode==="trial").map(m=>m.id));return {creature:c.name,materials:c.candidates.map(x=>x.materialId).filter(id=>ids.has(id)).sort(),place:place.english,placeIds:place.materialIds.filter(id=>ids.has(id)).sort(),locked:view.recipes.every(r=>r.mode!=="trial")}});
   assert(exact.locked);assert(exact.materials.includes("house.mat.dragonorchid"));assert(exact.materials.includes("house.mat.dragoncrystal"));
   await cat.locator('[data-hpc-view="monster"]').click();await cat.locator('#hpcSearch5R').fill(exact.creature);
   assert.deepEqual((await cat.locator('[data-hpc-material]').evaluateAll(els=>els.map(x=>x.dataset.hpcMaterial))).sort(),exact.materials,"player monster search must use exact canonical creature candidates");
   const crystal=cat.locator('[data-hpc-material="house.mat.dragoncrystal"]');await crystal.locator('[data-hpc-player-sources] summary').click();
   assert.match(await crystal.locator('[data-hpc-player-source-kind="lair"]').first().innerText(),/\u5de2\u7a74.*\u4e0d\u662f\u5f9e\u9f8d\u7684\u5c4d\u9ad4/);
   assert.equal(await crystal.locator('[data-hpc-recipe-link]').count(),0,"locked house recipes not leaked by source search");
   await cat.locator('[data-hpc-view="region"]').click();await cat.locator('#hpcSearch5R').fill(exact.place);
   assert.deepEqual((await cat.locator('[data-hpc-material]').evaluateAll(els=>els.map(x=>x.dataset.hpcMaterial))).sort(),exact.placeIds,"player named-place search uses existing terrain mapping");
   assert(await cat.locator('[data-hpc-player-places]').count()>0);
   // Public geography identifies a named waypoint, not the house material distribution.
   const geoExpected={
    "place-misty-forest":"https://www.dndbeyond.com/posts/520-encounter-of-the-week-misty-marauders",
    "place-lizard-marsh":"https://www.dndbeyond.com/sources/dnd/skt",
    "place-daggerford":"https://www.dndbeyond.com/posts/517-encounter-of-the-week-danger-in-daggerford",
    "place-julkoun":"https://www.dndbeyond.com/sources/dnd/skt",
    "place-phandalin":"https://www.dndbeyond.com/posts/1515-visit-phandalin-d-ds-most-popular-starter-town",
    "place-sword-coast":"https://www.dndbeyond.com/posts/1515-visit-phandalin-d-ds-most-popular-starter-town",
    "place-neverwinter":"https://www.dndbeyond.com/posts/1515-visit-phandalin-d-ds-most-popular-starter-town",
    "place-neverwinter-wood":"https://www.dndbeyond.com/sources/dnd/skt",
    "place-triboar-trail":"https://www.dndbeyond.com/sources/dnd/skt",
    "place-sword-mountains":"https://www.dndbeyond.com/posts/1515-visit-phandalin-d-ds-most-popular-starter-town",
    ...Object.fromEntries(["place-wave-echo-cave","place-cragmaw-hideout","place-redbrand-hideout","place-cragmaw-castle","place-thundertree","place-old-owl-well","place-conyberry","place-agatha-lair","place-wyvern-tor"].map(id=>[id,"https://www.dndbeyond.com/sources/dnd/pbtso"]))
   };
   const geoRows=await page.evaluate(()=>{const a=HouseRulesP0,r=a.projectProfessionGMReference({ruleset:S.ruleset,profile:S.houseP0.profile,selection:S.houseP0.professionChoices,totalLevel:S.level,proficiencyBonus:pb(),creatures:window.ZIZI_5R_CREATURES,creatureZh:window.ZIZI_5R_CREATURES_ZH});return r.locationTemplates.map(l=>({id:l.id,name:l.name,english:l.english,source:l.geographySource,materialIds:l.materialIds}))});
   assert.equal(geoRows.length,158);
   for(const [id,url] of Object.entries(geoExpected))assert.equal(geoRows.find(l=>l.id===id)?.source,url,id+" exact public geography source");
   const unverified=["place-delimbiyr","place-firehammer-hold","place-laughing-hollow","place-qunlin","place-north-hills"];
   assert.deepEqual(geoRows.filter(l=>!l.source).map(l=>l.id).sort(),unverified.sort());
   const placeGeography=cat.locator("[data-hpc-player-geography]");
   assert.equal(await placeGeography.count(),1,"named-place result displays source once, not once per material");
   assert.equal(await placeGeography.locator("a").getAttribute("href"),geoExpected["place-phandalin"]);
   assert.match(await placeGeography.innerText(),/\u975e\u5b98\u65b9\u56fa\u5b9a\u5206\u5e03/);
   for(const placeId of ["place-julkoun","place-wave-echo-cave","place-qunlin"]){
    const entry=geoRows.find(l=>l.id===placeId);await cat.locator("#hpcSearch5R").fill(entry.english||entry.name);
    const shown=cat.locator("[data-hpc-player-geography]");assert.equal(await shown.count(),1);
    assert.equal(await shown.getAttribute("data-hpc-player-geography"),placeId);
    if(entry.source)assert.equal(await shown.locator("a").getAttribute("href"),entry.source);
    else {assert.equal(await shown.locator("a").count(),0);assert.match(await shown.innerText(),/\u5f85\u6838/)}
   }
   await cat.locator("#hpcSearch5R").fill(exact.place);
   await cat.locator('#hpcSource5R').selectOption("official");assert.equal(await cat.locator('[data-hpc-material]').count(),0,"official sources not invented");assert.equal(await cat.locator("[data-hpc-player-geography]").count(),0,"official mode cannot expose house geography");
   assert.equal(await page.evaluate(()=>JSON.stringify({house:S.houseP0,gear:S.gear})),snapshot,"source navigation remains read-only");assert.deepEqual(errors,[]);
   await page.evaluate(()=>{S.gear.professionMaterials24={"house.mat.flax-thread":3}});
   const pendingBefore=await page.evaluate(()=>JSON.stringify({gear:S.gear,play:S.play}));
   await cat.locator('[data-hpc-view="bag"]').click();
   const proposal=cat.locator('[data-hpc-process-proposal]');
   assert.equal(await proposal.count(),1,"house bag exposes manual GM processing proposal");
   assert.equal(await proposal.locator('[data-hpc-process-output-qty]').inputValue(),"","no invented default quantity");
   await proposal.locator('[data-hpc-process-input]').selectOption('house.mat.flax-thread');
   await proposal.locator('[data-hpc-process-output]').selectOption('house.mat.cloth');
   await proposal.locator('[data-hpc-process-input-qty]').fill('4');
   await proposal.locator('[data-hpc-process-output-qty]').fill('2');
   await proposal.locator('[data-hpc-process-preview]').click();
   assert.equal(await proposal.locator('[data-hpc-process-text]').inputValue(),"","insufficient stock blocks proposal");
   await proposal.locator('[data-hpc-process-input-qty]').fill('3');
   await proposal.locator('[data-hpc-process-preview]').click();
   const text=await proposal.locator('[data-hpc-process-text]').inputValue();
   assert(text.includes("3")&&text.includes("2")&&text.includes("\u5f85 GM"),"GM pending text, explicit quantities");
   assert(!text.includes("DC"),"no fabricated rule/DC");
   await proposal.locator('[data-hpc-process-output]').selectOption('house.mat.flax-thread');
   assert.equal(await proposal.locator('[data-hpc-process-text]').inputValue(),"","obsolete proposed text clears");
   await proposal.locator('[data-hpc-process-preview]').click();
   assert.equal(await proposal.locator('[data-hpc-process-text]').inputValue(),"","same material cannot be proposed as a transformation");
   assert.equal(await page.evaluate(()=>JSON.stringify({gear:S.gear,play:S.play})),pendingBefore,"proposal cannot alter inventory, history or play");
   await page.evaluate(()=>{S.houseP0.professionChoices={primary:"alchemy",secondary:"gathering"};S.gear=HouseRulesP0.reconcileProfessionToolGear(S.gear,S.houseP0.professionChoices);S.gear.professionMaterials24={"house.mat.flax-thread":3,"house.mat.hardwood":4};S.gear.professionTracked24=["house.recipe.smoke-bomb"];renderCraftCatalog5R(document.querySelector("#houseProfessionCatalog5R").parentElement)});
   const untouched=()=>page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])}));
   const savedBefore=await untouched();await cat.locator('[data-hpc-view="needs"]').click();
   const cloudLink=async scope=>{
    const link=scope.getByRole("link",{name:"前往戰役素材加工",exact:true});
    assert.equal(await link.count(),1,"canonical pair has direct safe cloud navigation");
    assert.equal(await link.getAttribute("href"),"./cloud-vault/");
    assert.equal(await link.getAttribute("target"),"_blank");
    const resolved=new URL(await link.getAttribute("href"),page.url());assert.equal(resolved.origin,new URL(page.url()).origin);assert.equal(resolved.search+resolved.hash,"");
    assert.match(await link.getAttribute("rel"),/noopener/);
    assert(await link.isVisible());assert(await link.evaluate(e=>{const r=e.getBoundingClientRect();return r.height>=44&&r.width<=innerWidth}),"cloud CTA is visible, touch-sized and fits current viewport");
    return link;
   };
   for(const [output,input,held,name,source] of [["house.mat.cloth","house.mat.flax-thread","3","麻線","紡織工坊"],["house.mat.charcoal","house.mat.hardwood","4","硬木原木","伐木場"]]){
    const row=cat.locator('[data-hpc-need="'+output+'"]'),hint=row.locator('[data-hpc-processing-hint]');
    assert.equal(await hint.count(),1,"tracked processed material must disclose its GM candidate: "+output);
    await cloudLink(hint);
    assert.equal(await hint.getAttribute("data-hpc-processing-input"),input);assert.equal(await hint.getAttribute("data-hpc-processing-output"),output);
    assert.equal(await hint.locator('[data-hpc-processing-held]').innerText(),held);
    assert(await hint.evaluate(el=>el.getBoundingClientRect().width<=innerWidth&&[...el.querySelectorAll("button")].every(b=>b.getBoundingClientRect().width<=el.getBoundingClientRect().width)),"processing hint fits current viewport");
    assert.match(await hint.innerText(),new RegExp(name));assert.match(await hint.innerText(),new RegExp(source));assert.match(await hint.innerText(),/GM.*裁定/);assert.match(await hint.innerText(),/不保證|沒有固定/);
   }
   const clothNeed=cat.locator('[data-hpc-need="house.mat.cloth"]');
   await clothNeed.locator('[data-hpc-processing-hint] [data-hpc-material-link]').click();
   const flaxCard=cat.locator('[data-hpc-material="house.mat.flax-thread"]');assert.equal(await flaxCard.count(),1);
   assert.equal(await flaxCard.locator('[data-hpc-add="house.mat.flax-thread"]').count(),1,"reuse native acquisition card");
   await cat.locator('[data-hpc-return]').click();assert.equal(await clothNeed.count(),1);
   const charcoalNeed=cat.locator('[data-hpc-need="house.mat.charcoal"]');
   await charcoalNeed.locator('[data-hpc-processing-proposal-link]').click();
   const suggested=cat.locator('[data-hpc-process-proposal]');
   const vaultLink=await cloudLink(suggested);
   const guidance=await suggested.locator("[data-hpc-cloud-processing-guide]").innerText();
   for(const word of ["同步同一房規角色","選擇戰役","分享角色給 DM","房規素材加工","配對","數量","GM 核准","領取一次","其他"])assert(guidance.includes(word),"ordered guide needs "+word);
   assert.match(guidance,/不.*手動.*登記/);
   const steps=suggested.locator("[data-hpc-cloud-processing-guide] ol > li");assert.equal(await steps.count(),4);assert((await steps.allInnerTexts()).map((t,i)=>t.includes(["同步同一房規角色","選擇戰役","房規素材加工","GM 核准"][i])).every(Boolean));assert(await steps.evaluateAll(els=>els.every(e=>getComputedStyle(e).display==="list-item")),"steps keep visible ordered-list numbering");
   assert.equal(await suggested.locator('[data-hpc-process-input]').inputValue(),"house.mat.hardwood");assert.equal(await suggested.locator('[data-hpc-process-output]').inputValue(),"house.mat.charcoal");
   assert.equal(await suggested.locator('[data-hpc-process-input-qty]').inputValue(),"");assert.equal(await suggested.locator('[data-hpc-process-output-qty]').inputValue(),"");
   await suggested.locator('[data-hpc-process-input-qty]').fill("2");await suggested.locator('[data-hpc-process-output-qty]').fill("1");await suggested.locator('[data-hpc-process-preview]').click();
   assert.match(await suggested.locator('[data-hpc-process-text]').inputValue(),/待 GM.*[\s\S]*硬木原木.*2[\s\S]*炭粉.*1/);
   assert.match(await suggested.locator("[data-hpc-process-status]").innerText(),/未送出或核准/);
   const draft=await suggested.locator("[data-hpc-process-text]").inputValue();
   const [vault]=await Promise.all([ctx.waitForEvent("page"),vaultLink.click()]);
   try{
    await vault.waitForURL(new URL("./cloud-vault/",page.url()).href);
    await vault.locator("#authJourneyTitle").waitFor();assert.equal(await vault.locator("#authJourneyTitle").innerText(),"登入並接續角色");
    assert.equal(await vault.locator("[data-profession-processing-panel],#campaign-share-panel,#dm-campaign-panel").count(),0,"signed-out route cannot send or reveal processing role");
   }finally{await vault.close()}
   assert.equal(await suggested.locator("[data-hpc-process-text]").inputValue(),draft,"local draft stays in original page");
   assert.equal(await untouched(),savedBefore,"opening signed-out campaign page cannot change current role or storage");
   await cat.locator('[data-hpc-return]').click();assert.equal(await charcoalNeed.count(),1);
   await clothNeed.locator(':scope > [data-hpc-material-link]').click();
   const clothCard=cat.locator('[data-hpc-material="house.mat.cloth"]');assert.equal(await clothCard.locator('[data-hpc-processing-hint]').count(),1);await cloudLink(clothCard.locator("[data-hpc-processing-hint]"));
   assert.equal(await untouched(),savedBefore,"source/processing proposal navigation changes neither local character nor storage");
   await page.evaluate(()=>{delete S.gear.professionMaterials24["house.mat.flax-thread"];renderCraftCatalog5R(document.querySelector("#houseProfessionCatalog5R").parentElement)});
   await cat.locator('[data-hpc-view="needs"]').click();
   const empty=cat.locator('[data-hpc-need="house.mat.cloth"] [data-hpc-processing-hint]');assert.equal(await empty.locator('[data-hpc-processing-held]').innerText(),"0");assert.equal(await empty.locator('[data-hpc-processing-proposal-link]').isDisabled(),true);
   await cloudLink(empty);
   const normalBefore=await untouched();await empty.locator('[data-hpc-material-link]').click();assert.equal(await cat.locator('[data-hpc-material="house.mat.flax-thread"]').count(),1);assert.equal(await untouched(),normalBefore);
   // Exact reverse link must not confuse identical official and house recipe names.
   await page.evaluate(()=>saveCurrent(true));
   await cat.locator('[data-hpc-view="recipes"]').click();
   const ready=cat.locator("#hpcReadyOnly5R");
   await ready.check();
   const beforeRecipeFocus=await page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:JSON.parse(localStorage.getItem(SK.char(S.id)))?.gear}));
   for(const [mid,rid,mode] of [["srd52.raw-materials.healing-potion","srd52.potion-of-healing","official"],["classic-wow.item.2447","kcg107.alchemy.potion.potion-of-healing","trial"]]){
    await cat.locator('[data-hpc-view="materials"]').click();
    const name=await page.evaluate(mid=>HouseRulesP0.professionMaterials.find(m=>m.id===mid).name,mid);
    await cat.locator("#hpcSource5R").selectOption(mode);await cat.locator("#hpcSearch5R").fill(name);
    const card=cat.locator('[data-hpc-material="'+mid+'"]'),link=card.locator('[data-hpc-recipe-link="'+rid+'"]');
    assert.equal(await link.count(),1);
    await link.click();
    assert.deepEqual(await cat.locator('[data-hpc-recipe]').evaluateAll(els=>els.map(x=>x.dataset.hpcRecipe)),[rid],"exact linked recipe remains visible regardless of ready-only");
    const result=cat.locator('[data-hpc-recipe="'+rid+'"]');
    assert.equal(await result.getAttribute("data-official-craft-recipe"),mode==="official"?"":null);
    assert.match(await result.innerText(),mode==="official"?/8\s*\u5c0f\u6642/:/2\s*\u5c0f\u6642/);
    await result.locator('[data-hpc-material-link="'+mid+'"]').click();
    assert.equal(await card.count(),1);
    await cat.locator("[data-hpc-return]").click();
    assert.deepEqual(await cat.locator('[data-hpc-recipe]').evaluateAll(els=>els.map(x=>x.dataset.hpcRecipe)),[rid],"nested material navigation restores exact recipe focus");
    await cat.locator("[data-hpc-return]").click();
    assert.equal(await card.count(),1);assert.equal(await cat.locator("#hpcSource5R").inputValue(),mode);assert.equal(await cat.locator("#hpcSearch5R").inputValue(),name);
    assert.equal(await ready.isChecked(),true,"ready-only restored");
    assert.equal(await link.evaluate(el=>el===document.activeElement),true,"return focuses the exact originating link");
    await link.click();await cat.locator("#hpcSearch5R").fill("\u6cbb\u7642\u85e5\u6c34");await ready.uncheck();await cat.locator("#hpcSource5R").selectOption("all");
    assert.deepEqual((await cat.locator('[data-hpc-recipe]').evaluateAll(els=>els.map(x=>x.dataset.hpcRecipe))).sort(),["kcg107.alchemy.potion.potion-of-healing","srd52.potion-of-healing"],"typed search continues ordinary semantics");
    await cat.locator("#hpcSource5R").selectOption(mode);
    assert.deepEqual(await cat.locator('[data-hpc-recipe]').evaluateAll(els=>els.map(x=>x.dataset.hpcRecipe)),[rid],"normal source filter preserved");
    await cat.locator("[data-hpc-return]").click();assert.equal(await ready.isChecked(),true);
   }
   assert.equal(await page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:JSON.parse(localStorage.getItem(SK.char(S.id)))?.gear})),beforeRecipeFocus,"recipe navigation does not alter character or saved inventory");
   // Same-name native base materials have independent stock IDs and recipe bindings.
   const baseGroups=[
    ["staff-of-charming","staff-of-healing","staff-of-fire","staff-of-frost","staff-of-power","staff-of-swarming-insects","staff-of-the-woodlands","staff-of-the-magi","staff-of-the-python","staff-of-striking","staff-of-thunder-and-lightning","weapon-plus-1-quarterstaff"],
    ["horn-of-valhalla-silver","horn-of-valhalla-brass","horn-of-valhalla-bronze","horn-of-valhalla-iron","horn-of-blasting"],
    ["dagger-of-venom","weapon-plus-1-dagger"],
    ["mace-of-smiting","weapon-plus-1-mace"]
   ];
   const materialIds=()=>cat.locator('[data-hpc-material]').evaluateAll(els=>els.map(x=>x.dataset.hpcMaterial));
   await page.evaluate(ids=>{S.gear.professionTracked24=ids;saveCurrent(true)},baseGroups.flat().map(id=>"srd52."+id));
   const baseState=()=>page.evaluate(()=>JSON.stringify({gear:S.gear,house:S.houseP0,play:S.play,persisted:JSON.parse(localStorage.getItem(SK.char(S.id)))?.gear}));
   const baseBefore=await baseState();
   for(const group of baseGroups){
    const mids=group.map(id=>"srd52.paid-base."+id),names=await page.evaluate(ids=>HouseRulesP0.professionMaterials.filter(m=>ids.includes(m.id)).map(m=>m.name),mids);
    assert.equal(new Set(names).size,1,"fixture group remains same-name");assert.equal(names.length,group.length);
    await cat.locator('[data-hpc-view="needs"]').click();
    await cat.locator("#hpcSearch5R").fill(names[0]);
    for(const id of group){
     const mid="srd52.paid-base."+id,rid="srd52."+id,need=cat.locator('[data-hpc-need="'+mid+'"]'),fromNeed=need.locator(':scope > [data-hpc-material-link]');
     await fromNeed.click();
     assert.deepEqual(await materialIds(),[mid],"exact needs material link must not confuse "+group.length+" independent same-name bases: "+mid);
     const card=cat.locator('[data-hpc-material="'+mid+'"]'),backRecipe=card.locator('[data-hpc-recipe-link="'+rid+'"]');
     assert.equal(await card.locator('[data-hpc-add="'+mid+'"]').count(),1);
     const recipeName=await page.evaluate(rid=>HouseRulesP0.professionRecipes.find(r=>r.id===rid).name,rid);
     assert((await card.locator("[data-hpc-base-use]").innerText()).includes(recipeName),"same-name base has its existing recipe use before registration");
     await backRecipe.click();
     assert.deepEqual(await cat.locator('[data-hpc-recipe]').evaluateAll(els=>els.map(e=>e.dataset.hpcRecipe)),[rid]);
     const fromRecipe=cat.locator('[data-hpc-recipe="'+rid+'"] [data-hpc-material-link="'+mid+'"]');
     await fromRecipe.click();
     assert.deepEqual(await materialIds(),[mid],"recipe ingredient exact link: "+mid);
     await cat.locator('[data-hpc-return]').click();
     assert(await fromRecipe.evaluate(e=>e===document.activeElement));
     await cat.locator('[data-hpc-return]').click();
     assert.deepEqual(await materialIds(),[mid],"nested return restores exact material");
     assert(await backRecipe.evaluate(e=>e===document.activeElement));
     await cat.locator('[data-hpc-return]').click();
     assert.equal(await cat.locator('#hpcSearch5R').inputValue(),names[0]);
     assert(await fromNeed.evaluate(e=>e===document.activeElement),"restore exact needs button");
    }
    // Explicit search/filter/tab returns to the ordinary collection, not a hidden exact restriction.
    const first=cat.locator('[data-hpc-need="'+mids[0]+'"]');
    await first.locator(':scope > [data-hpc-material-link]').click();
    await cat.locator('#hpcSearch5R').fill("");await cat.locator('#hpcSearch5R').fill(names[0]);
    assert.deepEqual((await materialIds()).filter(id=>mids.includes(id)).sort(),mids.slice().sort(),"manual same-name search remains complete");
    await cat.locator('[data-hpc-return]').click();
    await first.locator(':scope > [data-hpc-material-link]').click();
    await cat.locator('#hpcSource5R').selectOption("official");
    assert.deepEqual((await materialIds()).filter(id=>mids.includes(id)).sort(),mids.slice().sort(),"manual source filter restores collection");
    await cat.locator('[data-hpc-return]').click();
    await first.locator(':scope > [data-hpc-material-link]').click();
    const materialTier=cat.locator('#hpcMaterialTier5R');
    const knownTier=await page.evaluate(mid=>({common:"initial",uncommon:"intermediate"}[HouseRulesP0.professionMaterials.find(m=>m.id===mid)?.rarity]||"advanced"),mids[0]);
    await materialTier.selectOption(knownTier);await materialTier.selectOption("all");
    assert.deepEqual((await materialIds()).filter(id=>mids.includes(id)).sort(),mids.slice().sort(),"manual material tier filter restores collection");
    await cat.locator('[data-hpc-return]').click();
    await first.locator(':scope > [data-hpc-material-link]').click();await cat.locator('[data-hpc-view="materials"]').click();await cat.locator('#hpcSearch5R').fill(names[0]);
    assert.deepEqual((await materialIds()).filter(id=>mids.includes(id)).sort(),mids.slice().sort(),"tab navigation clears exact focus");
   }
   assert.equal(await baseState(),baseBefore,"all exact material links remain read-only");
   await page.evaluate(()=>{S.houseP0=null;syncRulesetUI();renderCraftCatalog5R(document.querySelector('#houseProfessionCatalog5R').parentElement)});
   await cat.locator('[data-hpc-view="bag"]').click();
   assert.equal(await cat.locator('[data-hpc-process-proposal], [data-hpc-processing-hint]').count(),0,"no house processing in official mode");
   assert.equal(await cat.getByRole("link",{name:"前往戰役素材加工",exact:true}).count(),0,"official mode no house cloud CTA");
   assert.deepEqual(await page.evaluate(()=>HouseRulesP0.projectProfessionProcessingHints({ruleset:"2014",profile:HouseRulesP0.PROFILE,gear:{},visibleMaterials:HouseRulesP0.professionHouseMaterials})),[],"2014 remains excluded without changing or processing any 2014 role");
   await cat.locator('[data-hpc-view="materials"]').click();await cat.locator("#hpcSearch5R").fill("\u6cbb\u7642\u85e5\u6c34\u539f\u6599");
   assert.equal(await cat.locator('[data-hpc-material="classic-wow.item.2447"]').count(),0);
   await cat.locator('[data-hpc-material="srd52.raw-materials.healing-potion"] [data-hpc-recipe-link="srd52.potion-of-healing"]').click();
   assert.deepEqual(await cat.locator('[data-hpc-recipe]').evaluateAll(els=>els.map(x=>x.dataset.hpcRecipe)),["srd52.potion-of-healing"],"official exact link cannot expose trial recipe");
   await cat.locator('[data-hpc-view="needs"]').click();
   const officialMid="srd52.paid-base.staff-of-healing",officialNeed=cat.locator('[data-hpc-need="'+officialMid+'"]');
   await officialNeed.locator(':scope > [data-hpc-material-link]').click();
   assert.deepEqual(await materialIds(),[officialMid],"ordinary 2024 exact material navigation remains isolated");
   assert.equal(await cat.locator('[data-hpc-processing-hint]').count(),0);
   await cat.locator('[data-hpc-return]').click();
   assert.equal(await officialNeed.count(),1);
   assert.deepEqual(errors,[]);
   console.log("PASS player source",width,exact.materials.length,"dragon source candidates",exact.placeIds.length,"Phandalin terrain candidates");
  }finally{await ctx.close()}
 }}finally{await browser.close();server.close()}
 assert.deepEqual(trackedSearchFailures,[],"tracked recipe search must match the ordinary recipe fields");
 assert.deepEqual(materialAcquisitionFailures,[],"acquisition description must match material and bag queries while preserving all controls");
})().catch(e=>{console.error(e);server.close();process.exit(1)});
