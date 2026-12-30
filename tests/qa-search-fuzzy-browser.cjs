"use strict";
/* Search fuzzy batch (2026-12-30): one-edit typo tolerance and
 * simplified<->traditional cross-search on top of the 2026-12-27 search
 * upgrade. Asserts, per surface: a correct query still hits first, a
 * one-typo query finds the traditional entry, a simplified query finds
 * the traditional entry (displayed in traditional), fuzzy hits never
 * outrank exact hits, and nonsense queries still return nothing. */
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

 // --- Shared matcher: typo tolerance + simplified folding (unit surface) ---
 const unit=await page.evaluate(()=>{const SM=window.SearchMatch5R;return {
  foldLoaded:!!window.SearchFold5R,
  typoSub:SM.score(["火球術","Fireball"],"火求術"),
  typoExtra:SM.matches(["魔法飛彈"],"魔法飛彈彈"),
  typoEng:SM.matches(["Fireball"],"firebalx"),
  shortNoFuzzy:SM.score(["火球術"],"火術"),
  simpHeal:SM.matches(["療傷術"],"疗伤术"),
  simpCloakScore:SM.score(["防護斗篷","Cloak of Protection"],"防护斗篷"),
  simpFire:SM.matches(["火球術"],"火球术"),
  variantFold:SM.matches(["干涉"],"乾涉"),
  nonsense:SM.matches(["火球術"],"不存在的法術xyz"),
  noCrossTerm:SM.score(["火球術","Fireball"],"火球 傷害"),
  exactFirst:SM.orderFuzzyLast([{n:"f1",s:4},{n:"e1",s:1},{n:"f2",s:4},{n:"e0",s:0}],r=>r.s).map(r=>r.n).join(",")
 }});
 assert.deepEqual(unit,{foldLoaded:true,typoSub:4,typoExtra:true,typoEng:true,shortNoFuzzy:-1,simpHeal:true,simpCloakScore:0,simpFire:true,variantFold:true,nonsense:false,noCrossTerm:-1,exactFirst:"e1,e0,f1,f2"},JSON.stringify(unit));

 // --- Global search: typo + simplified find the traditional entry ---
 const gs=await page.evaluate(()=>{const G=window.GlobalSearch5R;return {
  exact:G.results("火球術").map(x=>x.name),
  typo:G.results("火求術").map(x=>x.name),
  simp:G.results("火球术").map(x=>x.name),
  cloakTypo:G.results("防護斗蓬").map(x=>x.name),
  fireDmg:G.results("火球 傷害").length
 }});
 assert.equal(gs.exact[0],"火球術","global: exact query ranks 火球術 first");
 assert.equal(gs.typo[0],"火球術","global: one-typo query 火求術 finds 火球術 first: "+JSON.stringify(gs.typo));
 assert(gs.typo.length<=8,"global: fuzzy results stay behind a threshold, got "+gs.typo.length);
 assert.equal(gs.simp[0],"火球術","global: simplified 火球术 finds traditional 火球術 first");
 assert(gs.cloakTypo.includes("防護斗篷"),"global: typo 防護斗蓬 finds 防護斗篷");
 assert.equal(gs.fireDmg,0,"global: 火球 傷害 still returns nothing (no fuzzy cross-term leak)");

 // --- Spell compendium ---
 const spellRef=await page.evaluate(()=>{
  const run=q=>{document.querySelector("#srefQ").value=q;renderSpellRefList();return document.querySelector("#srefBody").textContent};
  return {typo:run("火求術"),simp:run("火球术"),none:run("不存在的法術xyz")};
 });
 assert(spellRef.typo.includes("火球術"),"spell ref: typo 火求術 finds 火球術");
 assert(spellRef.simp.includes("火球術"),"spell ref: simplified 火球术 finds 火球術");
 assert(spellRef.none.includes("沒有符合條件的法術"),"spell ref: zero-result message intact");

 // --- Magic item compendium ---
 const itemRef=await page.evaluate(()=>{
  const run=q=>{refTab="item";itemRefState.q=q;renderRef();return document.querySelector("#refBody").textContent};
  return {simp:run("防护斗篷"),typo:run("防護斗蓬"),none:run("不存在的物品xyz")};
 });
 assert(itemRef.simp.includes("防護斗篷"),"item ref: simplified 防护斗篷 finds 防護斗篷");
 assert(itemRef.typo.includes("防護斗篷"),"item ref: typo 防護斗蓬 finds 防護斗篷");
 assert(itemRef.none.includes("找不到符合的魔法物品"),"item ref: zero-result hint intact");

 // --- Creature compendium (English one-edit typo) ---
 const creatureRef=await page.evaluate(()=>{
  creatureRefState.mode=new Set();
  const run=q=>{refTab="creature";creatureRefState.q=q;renderRef();return document.querySelector("#refBody").textContent};
  return {typo:run("beholdr"),none:run("不存在的生物xyz")};
 });
 assert(creatureRef.typo.includes("Beholder"),"creature ref: typo beholdr finds Beholder");
 assert(creatureRef.none.includes("找不到符合的生物"),"creature ref: zero-result hint intact");

 // --- Feat compendium: dynamic typo + folded simplified query ---
 const featRef=await page.evaluate(()=>{
  const SM=window.SearchMatch5R;
  gfeatRefFilter.q="";const all=filteredGeneralFeats5R();
  const f=all.find(x=>x.en&&x.en.trim().length>=5&&/^[\x00-\x7F]+$/.test(x.en.trim()));
  const typoEn=f.en.trim().slice(0,-1);
  gfeatRefFilter.q=typoEn;const typoHit=filteredGeneralFeats5R().some(x=>x.id===f.id);
  const c=all.find(x=>/[\u4e00-\u9fff]/.test(canonicalFeatName5R(x)));
  gfeatRefFilter.q=SM.fold(canonicalFeatName5R(c));const simpHit=filteredGeneralFeats5R().some(x=>x.id===c.id);
  gfeatRefFilter.q="";return {en:f.en,typoEn,typoHit,simpName:canonicalFeatName5R(c),simpHit};
 });
 assert(featRef.typoHit,"feat ref: one-char-shorter English query "+featRef.typoEn+" finds "+featRef.en);
 assert(featRef.simpHit,"feat ref: folded simplified query finds "+featRef.simpName);

 // --- Shop ---
 const shop=await page.evaluate(()=>{
  const run=q=>{shopFilter.q=q;shopFilter.cat="全部";renderShop();return {count:document.querySelector(".shop-result-count")?.textContent||"",names:[...document.querySelectorAll(".shop-item .sn")].map(e=>e.textContent)}};
  return {simp:run("草药工具"),typo:run("草藥工貝"),none:run("不存在的裝備xyz")};
 });
 assert(shop.simp.names.some(n=>n.includes("草藥工具")),"shop: simplified 草药工具 finds 草藥工具");
 assert(shop.typo.names.some(n=>n.includes("草藥工具")),"shop: typo 草藥工貝 finds 草藥工具");
 assert(shop.none.count.includes("符合 0 件"),"shop: zero-result count line intact");

 // --- Character-sheet loot picker ---
 const loot=await page.evaluate(()=>{
  const cat=ShopGearLink5R.lootCatalog(S,shopCatalog(),2),run=q=>ShopGearLink5R.lootMatches(S,cat,q).map(x=>x.id);
  return {simp:run("草药工具"),typo:run("草藥工貝"),none:run("不存在的物品xyz")};
 });
 assert(loot.simp.includes("t:草藥工具"),"loot: simplified 草药工具 finds t:草藥工具");
 assert(loot.typo.includes("t:草藥工具"),"loot: typo 草藥工貝 finds t:草藥工具");
 assert.equal(loot.none.length,0,"loot: nonsense query empty");

 // --- Craft catalog (recipes view) ---
 await page.evaluate(()=>go(13));
 await page.getByRole("button",{name:"製作配方",exact:true}).click();
 await page.locator("#hpcSearch5R").fill("治疗药水");
 await page.locator('[data-hpc-recipe="srd52.potion-of-healing"]').waitFor({state:"visible"});
 assert.equal(await page.locator('[data-hpc-recipe="srd52.potion-of-healing"]').count(),1,"craft catalog: simplified 治疗药水 finds the healing potion recipe");
 await page.locator("#hpcSearch5R").fill("治療藥水水");
 await page.locator('[data-hpc-recipe="srd52.potion-of-healing"]').waitFor({state:"visible"});
 assert.equal(await page.locator('[data-hpc-recipe="srd52.potion-of-healing"]').count(),1,"craft catalog: extra-char typo 治療藥水水 finds the healing potion recipe");
 await page.locator("#hpcSearch5R").fill("不存在的配方xyz");
 await page.waitForFunction(()=>document.querySelector("#hpcResults5R").textContent.includes("找不到符合的配方"));
 assert(true,"craft catalog: zero-result hint intact");

 // --- Creator spell picker ---
 const wiz=await ctx.newPage();wiz.on("pageerror",e=>errors.push(e.message));wiz.on("dialog",d=>d.accept());
 await wiz.goto(base+"/index.html?view=creator",{waitUntil:"domcontentloaded"});
 await wiz.waitForFunction(()=>typeof serialize==="function");
 await wiz.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.level=1;S.cls=CLASSES.find(x=>x.n==="法師");S.classLevels={"法師":1};S.classConfirmed=true;S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS[0];for(const a of ABILITIES)S.base[a.k]=12;S.skills=new Set();if(!saveCurrent(true))throw Error("wizard fixture");go(6)});
 await wiz.locator("#spellPickQ").waitFor({state:"visible"});
 await wiz.locator("#spellPickQ").fill("魔法飛單");
 await wiz.locator('[data-book="魔法飛彈"]').waitFor({state:"visible"});
 assert(true,"spell picker: typo 魔法飛單 finds 魔法飛彈");
 await wiz.locator("#spellPickQ").fill("魔法飞弹");
 await wiz.locator('[data-book="魔法飛彈"]').waitFor({state:"visible"});
 assert(true,"spell picker: simplified 魔法飞弹 finds 魔法飛彈");
 await wiz.close();

 assert.deepEqual(errors,[],"page errors: "+errors.join(" | "));
 console.log(JSON.stringify({pass:true,surfaces:["matcher","globalSearch","spellRef","itemRef","creatureRef","featRef","shop","loot","craftCatalog","spellPicker"]},null,2));
 await ctx.close();
}finally{await b.close();server.close()}})().catch(e=>{console.error(e.stack||e);server.close();process.exit(1)});
