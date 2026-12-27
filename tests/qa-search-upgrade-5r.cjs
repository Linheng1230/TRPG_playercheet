"use strict";
/* Search upgrade batch (2026-12-27): shared token-AND matching on every
 * surface, shared alias table, zero-result next-step hints, home-page search
 * entry, and the creator spell-picker text search. Global-search ranking /
 * cap / suggestions are asserted in qa-global-search-5r.cjs. */
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
try{
 const ctx=await b.newContext({viewport:{width:1440,height:900}}),page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());page.setDefaultTimeout(30000);
 await page.route("**/*",r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 await page.goto(base+"/index.html?view=creator",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>typeof serialize==="function");
 await page.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.level=1;S.cls=CLASSES.find(x=>x.n==="戰士");S.classLevels={"戰士":1};S.classConfirmed=true;S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS.find(x=>x.n==="工匠");S.bgChoice2024={tool:"草藥工具"};S.gear.items="草藥工具";for(const a of ABILITIES)S.base[a.k]=12;S.skills=new Set();S.gear.gold={gp:500};if(!saveCurrent(true))throw Error("fixture")});

 // --- Shared matcher unit surface (loaded on index.html) ---
 const unit=await page.evaluate(()=>{const SM=window.SearchMatch5R;return {
  loaded:!!SM,
  multi:SM.matches(["治療傷勢"],"治療 傷勢"),
  crossField:SM.matches(["火球術","Fireball","造成火焰傷害"],"火球 傷害"),
  missingOf:SM.matches(["Cloak of Protection"],"cloak protection"),
  spaceless:SM.matches(["Herbalism Kit"],"herbalismkit"),
  aliasKit:SM.matches(["草藥工具"],"草藥師工具"),
  aliasBolt:SM.matches(["曳光彈"],"光導箭"),
  aliasHeal:SM.matches(["療傷術"],"治療 傷勢"),
  noFalse:SM.matches(["火球術"],"火球 傷勢"),
  scoreToken:SM.score(["火球術","Fireball","爆炸造成火焰傷害"],"火球 傷害"),
  scoreExact:SM.score(["療傷術","治療傷勢"],"治療傷勢")
 }});
 assert.deepEqual(unit,{loaded:true,multi:true,crossField:true,missingOf:true,spaceless:true,aliasKit:true,aliasBolt:true,aliasHeal:true,noFalse:false,scoreToken:3,scoreExact:0},JSON.stringify(unit));

 // --- Spell compendium (step 9 list renderer) ---
 const spellRef=await page.evaluate(()=>{
  const run=q=>{document.querySelector("#srefQ").value=q;renderSpellRefList();const body=document.querySelector("#srefBody");return {text:body.textContent,bolt:!!body.querySelector('[data-sref="曳光彈"]')}};
  return {heal:run("治療 傷勢"),fire:run("火球 傷害"),bolt:run("光導箭"),none:run("不存在的法術xyz")};
 });
 assert(spellRef.heal.text.includes("療傷術"),"spell ref: 治療 傷勢 finds 療傷術");
 assert(spellRef.fire.text.includes("火球術"),"spell ref: 火球 傷害 finds 火球術");
 assert(spellRef.bolt.bolt,"spell ref: 光導箭 finds the Guiding Bolt entry (曳光彈) via shared alias table");
 assert(spellRef.none.text.includes("沒有符合條件的法術"),"spell ref: zero-result message intact");

 // --- Magic item compendium ---
 const itemRef=await page.evaluate(()=>{
  const run=q=>{refTab="item";itemRefState.q=q;renderRef();return document.querySelector("#refBody").textContent};
  return {reversed:run("protection cloak"),zh:run("斗篷 防護"),none:run("不存在的物品xyz")};
 });
 assert(itemRef.reversed.includes("防護斗篷"),"item ref: reversed English tokens find Cloak of Protection");
 assert(itemRef.zh.includes("防護斗篷"),"item ref: 斗篷 防護 finds 防護斗篷");
 assert(itemRef.none.includes("找不到符合的魔法物品"),"item ref: zero-result next-step hint shown");

 // --- Creature compendium ---
 const creatureRef=await page.evaluate(()=>{
  const run=q=>{refTab="creature";creatureRefState.q=q;renderRef();return document.querySelector("#refBody").textContent};
  return {reversed:run("snake constrictor"),none:run("不存在的生物xyz")};
 });
 assert(creatureRef.reversed.includes("Giant Constrictor Snake"),"creature ref: reversed tokens find Giant Constrictor Snake");
 assert(creatureRef.none.includes("找不到符合的生物"),"creature ref: zero-result next-step hint shown");

 // --- Feat compendium ---
 const featRef=await page.evaluate(()=>{
  gfeatRefFilter.q="";const all=filteredGeneralFeats5R();const f=all.find(x=>x.en&&x.en.trim().split(/\s+/).length>1);
  const reversed=f.en.trim().split(/\s+/).reverse().join(" ");
  gfeatRefFilter.q=reversed;const hit=filteredGeneralFeats5R().some(x=>x.id===f.id);
  gfeatRefFilter.q="不存在的專長xyz";const hint=renderGeneralFeatQuick5R().includes("找不到符合的專長");
  gfeatRefFilter.q="";return {name:f.en,reversed,hit,hint,total:all.length};
 });
 assert(featRef.hit,"feat ref: reversed English tokens find "+featRef.name+" via "+featRef.reversed);
 assert(featRef.hint,"feat ref: zero-result next-step hint shown");

 // --- Shop ---
 const shop=await page.evaluate(()=>{
  const run=q=>{shopFilter.q=q;shopFilter.cat="全部";renderShop();return {count:document.querySelector(".shop-result-count")?.textContent||"",names:[...document.querySelectorAll(".shop-item .sn")].map(e=>e.textContent)}};
  return {spaceless:run("herbalismkit"),tokens:run("工具 草藥"),none:run("不存在的裝備xyz")};
 });
 assert(shop.spaceless.names.some(n=>n.includes("草藥工具")),"shop: herbalismkit finds the herbalism kit row: "+shop.spaceless.count+" / "+JSON.stringify(shop.spaceless.names));
 assert(shop.tokens.names.some(n=>n.includes("草藥工具")),"shop: 工具 草藥 token AND finds the herbalism kit row");
 assert(shop.none.count.includes("符合 0 件"),"shop: zero-result count line");

 // --- Character-sheet loot picker (shared API) ---
 const loot=await page.evaluate(()=>{
  const cat=ShopGearLink5R.lootCatalog(S,shopCatalog(),2),run=q=>ShopGearLink5R.lootMatches(S,cat,q).map(x=>x.id);
  return {alias:run("草藥師工具"),tokens:run("草藥 工具"),spaceless:run("herbalismkit"),none:run("不存在的物品xyz")};
 });
 assert(loot.alias.includes("t:草藥工具"),"loot: 草藥師工具 alias finds t:草藥工具");
 assert(loot.tokens.includes("t:草藥工具"),"loot: 草藥 工具 token AND finds t:草藥工具");
 assert(loot.spaceless.includes("t:草藥工具"),"loot: herbalismkit finds t:草藥工具");
 assert.equal(loot.none.length,0,"loot: nonsense query empty");

 // --- Craft catalog (recipes view, text matcher path) ---
 await page.evaluate(()=>go(13));
 await page.getByRole("button",{name:"製作配方",exact:true}).click();
 await page.locator("#hpcSearch5R").fill("potion healing");
 await page.locator('[data-hpc-recipe="srd52.potion-of-healing"]').waitFor({state:"visible"});
 assert.equal(await page.locator('[data-hpc-recipe="srd52.potion-of-healing"]').count(),1,"craft catalog: 'potion healing' (missing 'of') finds Potion of Healing recipe");
 await page.locator("#hpcSearch5R").fill("不存在的配方xyz");
 await page.waitForFunction(()=>document.querySelector("#hpcResults5R").textContent.includes("找不到符合的配方"));
 assert(true,"craft catalog: zero-result next-step hint shown");

 // --- Creator spell picker (step 7 in UI, S.step 6) ---
 const wiz=await ctx.newPage();wiz.on("pageerror",e=>errors.push(e.message));wiz.on("dialog",d=>d.accept());
 await wiz.goto(base+"/index.html?view=creator",{waitUntil:"domcontentloaded"});
 await wiz.waitForFunction(()=>typeof serialize==="function");
 await wiz.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.level=1;S.cls=CLASSES.find(x=>x.n==="法師");S.classLevels={"法師":1};S.classConfirmed=true;S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS[0];for(const a of ABILITIES)S.base[a.k]=12;S.skills=new Set();if(!saveCurrent(true))throw Error("wizard fixture");go(6)});
 await wiz.locator("#spellPickQ").waitFor({state:"visible"});
 await wiz.locator("#spellPickQ").fill("魔法 飛彈");
 await wiz.locator('[data-book="魔法飛彈"]').waitFor({state:"visible"});
 assert(true,"spell picker: 魔法 飛彈 token AND finds 魔法飛彈");
 await wiz.locator('[data-book="魔法飛彈"]').click();
 await wiz.locator("#spellPickQ").fill("火球");
 await wiz.waitForFunction(()=>document.querySelector(".spell-pick-search-row .cnt")?.textContent.includes("符合 0 道"));
 assert.equal(await wiz.locator('[data-book="魔法飛彈"]').count(),1,"spell picker: selected spell stays visible under non-matching search");
 assert.equal(await wiz.locator('[data-book="燃燒之手"]').count(),0,"spell picker: non-matching unselected spell hidden");
 await wiz.close();

 // --- Home page search entry -> index.html?gsq= carries into global search ---
 const home=await ctx.newPage();home.on("pageerror",e=>errors.push(e.message));
 await home.goto(base+"/home.html",{waitUntil:"domcontentloaded"});
 await home.locator("#homeSearchQ").fill("火球");
 await home.locator(".home-search button[type=submit]").click();
 await home.waitForURL(/index\.html\?gsq=/);
 await home.locator("[data-gs-index]").first().waitFor({state:"visible"});
 assert.equal(await home.locator("#globalSearch5RInput").inputValue(),"火球","gsq param fills the global search input");
 assert.equal(await home.locator("[data-gs-index] .gs5r-name").first().textContent(),"火球術","gsq search shows 火球術 first");
 await home.close();

 assert.deepEqual(errors,[],"page errors: "+errors.join(" | "));
 console.log(JSON.stringify({pass:true,surfaces:["matcher","spellRef","itemRef","creatureRef","featRef","shop","loot","craftCatalog","spellPicker","homeEntry"]},null,2));
 await ctx.close();
}finally{await b.close();server.close()}})().catch(e=>{console.error(e.stack||e);server.close();process.exit(1)});
