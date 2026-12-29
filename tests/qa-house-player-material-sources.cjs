"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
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
   await page.locator("#enableHouseP0").click();await page.locator("#hpCatalogOpen5R").click();const cat=page.locator("#houseProfessionCatalog5R");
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
   await cat.locator('#hpcSource5R').selectOption("official");assert.equal(await cat.locator('[data-hpc-material]').count(),0,"official sources not invented");
   assert.equal(await page.evaluate(()=>JSON.stringify({house:S.houseP0,gear:S.gear})),snapshot,"source navigation remains read-only");assert.deepEqual(errors,[]);
   console.log("PASS player source",width,exact.materials.length,"dragon source candidates",exact.placeIds.length,"Phandalin terrain candidates");
  }finally{await ctx.close()}
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
