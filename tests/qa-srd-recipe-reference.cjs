"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".pdf":"application/pdf",".woff2":"font/woff2"};
const server=process.env.QA_URL?null:http.createServer((req,res)=>{try{const file=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error("404");res.setHeader("Content-Type",types[path.extname(file)]||"application/octet-stream");fs.createReadStream(file).pipe(res);}catch(_){res.writeHead(404);res.end("not found")}});
(async()=>{
 if(server)await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const url=process.env.QA_URL||"http://127.0.0.1:"+server.address().port+"/index.html?view=creator";
 const browser=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
 try{
 for(const width of [320,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage(),errors=[];let cancelNext=false;
  page.on("pageerror",e=>errors.push(e.message));
  page.on("dialog",d=>{if(cancelNext){cancelNext=false;return d.dismiss()}return d.accept()});
  page.setDefaultTimeout(20000);
  await page.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.goto(url,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof serialize==="function"&&!!window.HouseRulesP0?.professionRecipes);
  await page.evaluate(()=>{
   for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");
   resetState();S.ruleset="2024";syncRulesetUI();
   S.cls=CLASSES.find(x=>x.n==="戰士");S.classConfirmed=true;S.classLevels={"戰士":1};
   S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS[0];
   for(const a of ABILITIES)S.base[a.k]=12;
   S.bgChoice2024={tool:"草藥工具"};S.gear.items="草藥工具";
   if(!saveCurrent(true))throw Error("fixture save failed");
   go(13);
  });
  await page.getByRole("button",{name:"製作配方",exact:true}).click(); // default 20s: heavy catalog render can exceed 3.5s on loaded CI runners
  assert.equal(await page.locator("[data-official-craft-recipe]").count(),2,"official healing and antitoxin");
  // Integrated totals: 61 official (2 craftable + 59 reference-only) + 104 house = 165
  assert.deepEqual(await page.evaluate(()=>{const a=window.HouseRulesP0;return {craftable:a.professionOfficialRecipes.map(r=>r.id),gear:a.professionOfficialGearRecipes.length,reference:a.professionOfficialReferenceRecipes.length,recipes:a.professionRecipes.length,total:new Set([...a.professionRecipes,...a.professionOfficialReferenceRecipes.filter(r=>r.referenceOnly)].map(r=>r.id)).size}}),
   {craftable:["srd52.potion-of-healing","srd52.antitoxin"],gear:49,reference:61,recipes:106,total:165});
  const antitoxinCard=page.locator('[data-hpc-recipe="srd52.antitoxin"]');
  for(const x of ["解毒劑","草藥工具或釀酒工具","熟練","25 GP","40","附贈動作","1 小時","中毒","優勢"])assert((await antitoxinCard.innerText()).includes(x),x);
  // #402 official gear reference view (reference-only, no craft buttons, no state change)
  const gearBefore=await page.evaluate(()=>JSON.stringify(S.gear));
  await page.locator('[data-hpc-view="official"]').click();
  const refCard=page.locator("[data-official-craft-recipe]");
  assert.equal(await refCard.count(),59,"bulk official gear reference set");
  assert.equal(await refCard.getByRole("button").count(),0,"reference-only: no craft buttons");
  const filter=page.getByRole("searchbox",{name:"搜尋製作配方"});
  await page.getByLabel("配方分類").selectOption("法術卷軸");
  assert.equal(await refCard.filter({visible:true}).count(),10);
  await filter.fill("spell scroll level 9");
  assert(await page.evaluate(()=>window.GlobalSearch5R.results("Spell Scroll Level 9").some(x=>x.type==="recipe"&&x.id==="srd52.spell-scroll-9")),"scroll is discoverable in existing global search");
  const scroll=refCard.filter({visible:true});
  assert.equal(await scroll.count(),1);
  for(const x of ["9 環法術卷軸","50000 GP","960 小時","熟練奧秘或書法工具","卷軸完成時"])assert((await scroll.innerText()).includes(x),x);
  await filter.fill("");await page.getByLabel("配方分類").selectOption("");
  await filter.fill("heavy crossbow");
  assert.equal(await refCard.filter({visible:true}).count(),1);
  for(const x of ["重弩","木雕工具","25 GP","40 小時"])assert((await refCard.filter({visible:true}).innerText()).includes(x),x);
  await filter.fill("板甲");
  const plate=refCard.filter({visible:true}).filter({has:page.getByRole("heading",{name:"板甲 · 5R 官方配方",exact:true})});
  for(const x of ["鐵匠工具","750 GP","1200 小時"])assert((await plate.innerText()).includes(x),x);
  await filter.fill("不可能存在的配方");
  assert.equal(await refCard.filter({visible:true}).count(),0);
  assert.equal(await page.getByText("沒有符合的配方。",{exact:true}).isVisible(),true);
  await filter.fill("");
  await page.getByLabel("配方分類").selectOption("防具");
  assert.equal(await refCard.filter({visible:true}).count(),9);
  await page.getByLabel("配方分類").selectOption("");
  assert.equal(await refCard.filter({visible:true}).count(),59);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"page does not overflow"); // +2px sub-pixel/font tolerance, as in feat separation QA
  assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),gearBefore,"browsing reference recipes must not mutate gear");
  await page.locator('[data-hpc-view="recipes"]').click();
  assert.equal(await page.locator("[data-official-craft-recipe]").count(),2,"back to craftable official recipes");
  const card=page.locator('[data-hpc-recipe="srd52.potion-of-healing"]');
  for(const x of ["治療藥水","5R 官方","草藥工具","熟練","25 GP","8","2d4＋2","SRD 5.2.1"])assert((await card.innerText()).includes(x),x);
  assert.match(await card.getByRole("link",{name:"SRD 5.2.1",exact:true}).getAttribute("href"),/^https:\/\/media\.dndbeyond\.com\/.*SRD_CC_v5\.2\.1\.pdf#page=103$/);
  assert.equal(await page.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"]').count(),0,"trial hidden for general 2024");
  assert.doesNotMatch(await page.locator("#houseProfessionCatalog5R").innerText(),/寧神花|銀葉草/);
  assert.equal(await page.locator('#hpcSource5R option[value="trial"]').count(),0);
  const search=await page.evaluate(()=>({raw:window.GlobalSearch5R.results("治療藥水原料"),trial:window.GlobalSearch5R.results("寧神花")}));
  assert(search.raw.some(x=>x.type==="material"&&x.id==="srd52.raw-materials.healing-potion"),JSON.stringify(search));
  assert(!search.trial.some(x=>x.type==="material"||x.type==="recipe"),"trial leaked into global search");
  await card.locator('[data-hpc-track="srd52.potion-of-healing"]').click();
  await page.locator('[data-hpc-view="needs"]').click();
  assert.equal(await page.locator("[data-hpc-need]").count(),1);
  assert.match(await page.locator('[data-hpc-need="srd52.raw-materials.healing-potion"]').innerText(),/總需求 1／持有 0／缺少 1/);
  await page.locator('[data-hpc-view="materials"]').click();
  assert.equal(await page.locator("[data-hpc-material]").count(),2);
  await page.locator('[data-hpc-material="srd52.raw-materials.healing-potion"] [data-hpc-add]').click();
  assert.equal(await page.locator('[data-hpc-stock="srd52.raw-materials.healing-potion"]').innerText(),"1");
  await page.locator('[data-hpc-view="bag"]').click();
  assert.equal(await page.locator("[data-hpc-material]").count(),1);
  assert.equal(await page.evaluate(()=>MagicItemImport5R.normalWeightSummary(S).rows.filter(r=>r.professionStock).length),1,"official raw projected into backpack");
  await page.locator('[data-hpc-view="region"]').click();
  assert.match(await page.locator("#houseProfessionCatalog5R").innerText(),/待核|GM 裁定/);
  await page.locator('[data-hpc-view="recipes"]').click();
  await card.locator('[data-hpc-work="start"]').click();
  for(let i=0;i<8;i++)await card.locator('[data-hpc-work="hour"]').click();
  assert.match(await card.locator("[data-hpc-hours]").innerText(),/8 \/ 8/);
  const beforeCancel=await page.evaluate(()=>JSON.stringify(S.gear));
  cancelNext=true;await card.locator('[data-hpc-craft="srd52.potion-of-healing"]').click();
  assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),beforeCancel,"cancel must preserve materials and work");
  await page.evaluate(()=>{S.gear.magicItems=[{id:"potion-of-healing|xdmg",qty:99}];if(!saveCurrent(true))throw Error("capacity fixture")});
  const beforeFull=await page.evaluate(()=>JSON.stringify(S.gear));
  await card.locator('[data-hpc-craft="srd52.potion-of-healing"]').click();
  assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),beforeFull,"full backpack (99) must not deduct");
  await page.evaluate(()=>{S.gear.magicItems=[];if(!saveCurrent(true))throw Error("capacity restore")});
  await card.locator('[data-hpc-craft="srd52.potion-of-healing"]').click();
  const crafted=await page.evaluate(()=>{const g=JSON.parse(localStorage.getItem(SK.char(S.id))).gear;return {qty:g.magicItems.find(x=>x.id==="potion-of-healing|xdmg")?.qty||0,stock:g.professionMaterials24,work:g.professionWork24,history:g.professionHistory24}});
  assert.equal(crafted.qty,1,"finished potion enters gear.magicItems");
  assert.deepEqual(crafted.stock,{});assert.deepEqual(crafted.work,{});
  assert.deepEqual(crafted.history,[{recipeId:"srd52.potion-of-healing",hours:8,quantity:1}]);
  assert.equal(await page.evaluate(()=>deserialize(serialize()).ok),true,"general craft save round-trips");
  assert.equal(await page.evaluate(()=>{const s=serialize();s.gear.professionMaterials24={"classic-wow.item.2447":1};return deserialize(s).ok}),false,"trial stock rejected in general save");
  await page.evaluate(()=>loadChar(S.id));
  await page.evaluate(()=>{S.play.hp=1;if(!saveCurrent(true))throw Error("hp fixture");go(11);window.crypto.getRandomValues=buf=>{buf.fill(2);return buf}});
  const potion=page.locator("[data-house-potions]");
  assert.equal(await potion.locator('[data-potion-mode="action"]').count(),0,"no house action mode for general character");
  if(!(await potion.evaluate(e=>e.open)))await potion.locator("summary").click();
  const beforeUse=await page.evaluate(()=>({hp:S.play.hp,max:hpTotal()}));
  await potion.locator('[data-ps-key="potion-of-healing|xdmg"][data-potion-mode="bonus"]').click();
  const used=await page.evaluate(()=>{const saved=JSON.parse(localStorage.getItem(SK.char(S.id)));return {hp:S.play.hp,qty:saved.gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg")?.qty||0}});
  assert.equal(used.hp,Math.min(beforeUse.max,beforeUse.hp+8));assert.equal(used.qty,0);
  // Potion roll opens the shared dice panel; at 320px it covers most of the viewport
  // (680px tall, fixed), so later catalog buttons are unreachable until it is closed.
  // Without CJK fonts (CI) the materials button centre lands under the panel/sticky nav
  // and Playwright's minimal scroll can never uncover it -> deterministic 20s timeout.
  const dicePanel=page.locator("#sharedDicePanel");
  if(await dicePanel.isVisible())await dicePanel.locator("[data-sd-close]").click();
  assert.equal(await dicePanel.isVisible(),false,"dice panel closed before returning to catalog");
  await page.evaluate(()=>{const saved=JSON.parse(localStorage.getItem(SK.char(S.id)));saved.gear.professionMaterials24={"srd52.raw-materials.healing-potion":5};localStorage.setItem(SK.char(S.id),JSON.stringify(saved));go(13)});
  await page.getByRole("button",{name:"製作配方",exact:true}).click();
  await page.locator('[data-hpc-view="materials"]').click();
  await page.locator('[data-hpc-material="srd52.raw-materials.healing-potion"] [data-hpc-add]').click();
  assert.equal(await page.evaluate(()=>S.gear.professionMaterials24?.["srd52.raw-materials.healing-potion"]||0),0,"stale registration rolled back");
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).gear.professionMaterials24["srd52.raw-materials.healing-potion"]),5);
  await page.evaluate(()=>{S.ruleset="2024";S.dlcId=null;S.houseP0={profile:window.HouseRulesP0.PROFILE,hp:{},professionChoices:{primary:"alchemy",secondary:"gathering"}};syncRulesetUI();activateReferenceCatalog5R(13);refTab="craft";renderRef()});
  assert(await page.locator("[data-hpc-recipe]").count()>=9,"house character sees official and house recipes");assert.equal(await page.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"]').count(),1);
  for(const mode of ["wow","2014"]){
   await page.evaluate(mode=>{S.ruleset=mode==="2014"?"2014":"2024";S.houseP0=null;S.dlcId=mode==="wow"?"wow-2026":null;syncRulesetUI();activateReferenceCatalog5R(13)},mode);
   assert.equal(await page.getByRole("button",{name:"製作配方",exact:true}).count(),0,mode);
  }
  assert.deepEqual(errors,[]);
  await context.close();
  console.log("PASS",width,"official craft 8h, deduction, backpack, bonus-action potion, cancel/full/stale, mode isolation");
 }
 }finally{await browser.close();if(server)server.close()}
})().catch(e=>{console.error(e);if(server)server.close();process.exitCode=1});
