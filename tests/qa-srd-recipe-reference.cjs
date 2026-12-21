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
  // Every newly craftable ordinary item is the actual priced shop identity.
  const newGear=[["g:滾珠袋",100,2],["g:鐵蒺藜袋",100,2],["g:鐵鍊（10 呎）",500,10],["g:攀爬工具",2500,12],["g:睡袋",100,7],["mkt:鈴鐺",100,0],["g:麻繩（50 呎）",100,5],["mkt:狩獵陷阱",500,25],["mkt:弩矢匣",100,1],["mkt:地圖或卷軸筒",100,1],["mkt:箭袋",100,1],["mkt:長袍",100,4]];
  const actualGear=await page.evaluate(rows=>rows.map(([id])=>{const item=shopCatalog().find(i=>i.id===id);return [id,item?.cp,item?.cat]}),newGear);
  assert.deepEqual(actualGear,newGear.map(([id,cp])=>[id,cp,"冒險用品"]));
  await page.getByRole("button",{name:"製作配方",exact:true}).click(); // default 20s: heavy catalog render can exceed 3.5s on loaded CI runners
  assert.equal(await page.locator("[data-official-craft-recipe]").count(),90,"ninety initial-tier official executable recipes");
  // Integrated totals: 115 official (103 craftable + 12 reference-only) + 104 house = 219
  assert.deepEqual(await page.evaluate(()=>{const a=window.HouseRulesP0;return {craftable:a.professionOfficialRecipes.map(r=>r.id),gear:a.professionOfficialGearRecipes.length,reference:a.professionOfficialReferenceRecipes.length,recipes:a.professionRecipes.length,total:new Set([...a.professionRecipes,...a.professionOfficialReferenceRecipes.filter(r=>r.referenceOnly)].map(r=>r.id)).size}}),
   {craftable:["srd52.potion-of-healing","srd52.antitoxin","srd52.backpack","srd52.barrel","srd52.iron-pot","srd52.glass-bottle","srd52.crowbar","srd52.grappling-hook","srd52.manacles","srd52.shovel","srd52.travelers-clothes","srd52.tent","srd52.ink","srd52.lock","srd52.bullseye-lantern","srd52.magnifying-glass","srd52.spyglass","srd52.paper","srd52.portable-ram","srd52.waterskin","srd52.flask","srd52.basket","srd52.ink-pen","srd52.jug","srd52.barding-padded-armor","srd52.barding-leather-armor","srd52.barding-studded-leather-armor","srd52.barding-hide-armor","srd52.barding-chain-shirt","srd52.barding-scale-mail","srd52.barding-breastplate","srd52.barding-half-plate","srd52.barding-ring-mail","srd52.barding-chain-mail","srd52.barding-splint-armor","srd52.barding-plate-armor","srd52.chest","srd52.fine-clothes","srd52.costume","srd52.hooded-lantern","srd52.mirror","srd52.bucket","srd52.lamp","srd52.blanket","srd52.pouch","srd52.component-pouch","srd52.healers-kit","srd52.rations","srd52.ball-bearings","srd52.caltrops","srd52.chain","srd52.climbers-kit","srd52.bedroll","srd52.bell","srd52.rope","srd52.hunting-trap","srd52.crossbow-bolt-case","srd52.map-scroll-case","srd52.quiver","srd52.robe","srd52.padded-armor","srd52.studded-leather-armor","srd52.chain-mail","srd52.leather-armor","srd52.hide-armor","srd52.chain-shirt","srd52.scale-mail","srd52.breastplate","srd52.half-plate","srd52.ring-mail","srd52.splint-armor","srd52.plate-armor","srd52.dagger","srd52.light-hammer","srd52.battleaxe","srd52.flail","srd52.glaive","srd52.greataxe","srd52.greatsword","srd52.halberd","srd52.lance","srd52.maul","srd52.shortsword","srd52.heavy-crossbow","srd52.longbow","srd52.blowgun","srd52.whip","srd52.greatclub","srd52.quarterstaff","srd52.potion-of-climbing","srd52.potion-of-growth","srd52.potion-of-water-breathing","srd52.potion-of-clairvoyance","srd52.potion-of-diminution","srd52.potion-of-gaseous-form","srd52.potion-of-heroism","srd52.potion-of-invisibility","srd52.potion-of-invulnerability","srd52.potion-of-mind-reading","srd52.potion-of-flying","srd52.potion-of-longevity","srd52.potion-of-speed","srd52.potion-of-vitality"],gear:1,reference:115,recipes:207,total:219});
  const antitoxinCard=page.locator('[data-hpc-recipe="srd52.antitoxin"]');
  for(const x of ["解毒劑","草藥工具或釀酒工具","熟練","25 GP","40","附贈動作","1 小時","中毒","優勢"])assert((await antitoxinCard.innerText()).includes(x),x);
  // #402 official gear reference view (reference-only, no craft buttons, no state change)
  const gearBefore=await page.evaluate(()=>JSON.stringify(S.gear));
  await page.locator('[data-hpc-view="official"]').click();
  const refCard=page.locator("[data-official-craft-recipe]");
  assert.equal(await refCard.count(),12,"bulk official equipment, scroll and potion reference set");
  assert.equal(await refCard.getByRole("button").count(),0,"reference-only: no craft buttons");
  const filter=page.getByRole("searchbox",{name:"搜尋製作配方"});
  await page.getByLabel("配方分類").selectOption("藥水與藥劑");
  assert.equal(await refCard.filter({visible:true}).count(),1);
  const potionRefs=[["animal-friendship",40,100]];
  for(const [slug,hours,cost] of potionRefs){
   const r=page.locator('[data-official-craft-recipe="srd52.potion-of-'+slug+'"]');assert.equal(await r.isVisible(),true,slug);
   const body=await r.innerText();
   for(const x of [hours+" 小時","原料價值 "+cost+" GP","熟練奧秘，並使用且熟練鍊金工具或草藥工具"])assert(body.includes(x),slug+" "+x);
   assert.equal(body.includes("每天準備「化獸為友」"),slug==="animal-friendship",slug);
   assert.match(await r.getByRole("link",{name:"SRD 5.2.1",exact:true}).getAttribute("href"),/#page=207$/);
  }
  await filter.fill("potion of animal friendship");assert.equal(await refCard.filter({visible:true}).count(),1);
  assert(await page.evaluate(()=>window.GlobalSearch5R.results("Potion of Climbing").some(x=>x.type==="recipe"&&x.id==="srd52.potion-of-climbing")));
  await filter.fill("");
  await page.getByLabel("配方分類").selectOption("法術卷軸");
  assert.equal(await refCard.filter({visible:true}).count(),10);
  await filter.fill("spell scroll level 9");
  assert(await page.evaluate(()=>window.GlobalSearch5R.results("Spell Scroll Level 9").some(x=>x.type==="recipe"&&x.id==="srd52.spell-scroll-9")),"scroll is discoverable in existing global search");
  const scroll=refCard.filter({visible:true});
  assert.equal(await scroll.count(),1);
  for(const x of ["9 環法術卷軸","50000 GP","960 小時","熟練奧秘或書法工具","卷軸完成時"])assert((await scroll.innerText()).includes(x),x);
  await filter.fill("");await page.getByLabel("配方分類").selectOption("");
  await filter.fill("heavy crossbow");
  assert.equal(await refCard.filter({visible:true}).count(),0,"native weapon not duplicated as reference");
  await filter.fill("板甲");
  assert.equal(await refCard.filter({visible:true}).count(),0,"armor no longer duplicated as reference");
  await filter.fill("不可能存在的配方");
  assert.equal(await refCard.filter({visible:true}).count(),0);
  assert.equal(await page.getByText("沒有符合的配方。",{exact:true}).isVisible(),true);
  await filter.fill("");
  assert.equal(await page.getByLabel("配方分類").locator("option[value=武器]").count(),0);
  await page.getByLabel("配方分類").selectOption("");
  assert.equal(await refCard.filter({visible:true}).count(),12);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"page does not overflow"); // +2px sub-pixel/font tolerance, as in feat separation QA
  assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),gearBefore,"browsing reference recipes must not mutate gear");
  await page.locator('[data-hpc-view="recipes"]').click();
  assert.equal(await page.locator("[data-official-craft-recipe]").count(),90,"back to craftable official recipes");
  await page.locator('#hpcSearch5R').fill("Iron Pot");
  assert.equal(await page.locator('[data-hpc-recipe="srd52.iron-pot"]').count(),1);
  assert(await page.evaluate(()=>window.GlobalSearch5R.results("Iron Pot").some(x=>x.type==="recipe"&&x.id==="srd52.iron-pot")));
  await page.locator('#hpcSearch5R').fill("");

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
  assert.equal(await page.locator("[data-hpc-material]").count(),103);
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
  // Existing inventory flow: a fitted leather barding is a custom item, not a character armor slot.
  const beforeBarding=await page.evaluate(()=>{S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool:"皮匠工具"};S.gear.items="皮匠工具";if(!saveCurrent(true))throw Error("artisan fixture");go(13);return {armor:S.gear.armor,gold:JSON.stringify(S.gear.gold),hp:S.play.hp};});
  await page.getByRole("button",{name:"製作配方",exact:true}).click();
  await page.locator("#hpcSearch5R").fill("獸甲（皮甲）");
  const barding=page.locator('[data-hpc-recipe="srd52.barding-leather-armor"]');
  for(const x of ["32","20 GP","40 GP","重量 20 磅","皮匠工具","不自動裝備"])assert((await barding.innerText()).includes(x),x);
  assert(await page.evaluate(()=>window.GlobalSearch5R.results("Barding (Leather Armor)").some(x=>x.type==="recipe"&&x.id==="srd52.barding-leather-armor")));
  await barding.locator('[data-hpc-material-link="srd52.raw-materials.barding-leather-armor"]').click();
  await page.locator('[data-hpc-material="srd52.raw-materials.barding-leather-armor"] [data-hpc-add]').click();
  await page.locator("[data-hpc-return]").click();
  await barding.locator('[data-hpc-work="start"]').click();
  await barding.locator("[data-hpc-log-hours]").fill("32");
  await barding.locator('[data-hpc-work="hours"]').click();
  await barding.locator('[data-hpc-craft="srd52.barding-leather-armor"]').click();
  const afterBarding=await page.evaluate(()=>{const saved=JSON.parse(localStorage.getItem(SK.char(S.id)));return {item:saved.gear.customInventory.find(x=>x.name==="獸甲（皮甲）"),stock:saved.gear.professionMaterials24,armor:saved.gear.armor,gold:JSON.stringify(saved.gear.gold),hp:saved.play.hp,history:saved.gear.professionHistory24.at(-1)}});
  assert.equal(afterBarding.item.qty,1);assert.equal(+afterBarding.item.weightLb,20);assert.deepEqual(afterBarding.stock,{});
  assert.deepEqual({armor:afterBarding.armor,gold:afterBarding.gold,hp:afterBarding.hp},beforeBarding);
  assert.deepEqual(afterBarding.history,{recipeId:"srd52.barding-leather-armor",hours:32,quantity:1});
  assert.equal(await page.evaluate(()=>{const id=S.id;loadChar(id);return S.gear.customInventory.find(x=>x.name==="獸甲（皮甲）").qty;}),1);
  // All remaining wearable armor: real material registration, logging, crafting,
  // then explicit native equip and persisted AC (never auto-equip or auto-charge gold).
  for(const [slug,name,tool,hours,cost] of [["padded-armor","襯墊甲","織布工具",8,2],["studded-leather-armor","鑲釘皮甲","皮匠工具",40,22],["chain-mail","鍊甲","鐵匠工具",64,37]]){
   const id="srd52."+slug,mid="srd52.raw-materials."+slug,gearId="a:"+name;
   const before=await page.evaluate(tool=>{S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool};S.gear.items=tool;S.gear.shield=false;if(!saveCurrent(true))throw Error("armor fixture");go(13);return {armor:S.gear.armor,money:moneyCp(),hp:S.play.hp};},tool);
   await page.getByRole("button",{name:"製作配方",exact:true}).click();
   await page.locator("#hpcSearch5R").fill(name);
   const row=page.locator('[data-hpc-recipe="'+id+'"]');
   assert((await row.innerText()).includes(cost+" GP"),name);
   assert((await row.innerText()).includes(tool),name);
   await row.locator('[data-hpc-material-link="'+mid+'"]').click();
   await page.locator('[data-hpc-material="'+mid+'"] [data-hpc-add]').click();
   await page.locator("[data-hpc-return]").click();
   await row.locator('[data-hpc-work="start"]').click();
   if(hours>8){
    await row.locator("[data-hpc-log-hours]").fill(String(hours));
    await row.locator('[data-hpc-work="hours"]').click();
   }else for(let n=0;n<hours;n++)await row.locator('[data-hpc-work="hour"]').click();
   await row.locator('[data-hpc-craft="'+id+'"]').click();
   const crafted=await page.evaluate(({gearId,mid})=>({qty:(S.gear.purchases?.[gearId]||0),raw:S.gear.professionMaterials24?.[mid]||0,armor:S.gear.armor,money:moneyCp(),hp:S.play.hp}),{gearId,mid});
   assert.deepEqual(crafted,{qty:1,raw:0,...before});
   await page.evaluate(()=>go(7));
   await page.locator('#finalSheet [data-sgl-equip="'+gearId+'"]').click();
   await page.waitForFunction(name=>JSON.parse(localStorage.getItem(SK.char(S.id))).gear.armor===name,name);
   const saved=await page.evaluate(()=>{const id=S.id;loadChar(id);return {armor:S.gear.armor,ac:acInfo().total,dex:mod(finalScore("dex")),hp:S.play.hp,money:moneyCp()};});
   assert.equal(saved.armor,name);assert.equal(saved.ac,slug==="chain-mail"?16:(slug==="padded-armor"?11:12)+saved.dex);
   assert.equal(saved.hp,before.hp);assert.equal(saved.money,before.money);
  }

  // Three different rules/tool paths: the existing shop ID receives the crafted
  // item, raw materials are spent, no gold is debited, weight/save are correct.
  for(const [slug,name,gearId,tool,hours,weight] of [["bucket","水桶","mkt:水桶","鐵匠工具",8,2],["component-pouch","材料包","g:材料包","鍊金工具",24,2],["rations","口糧（1 日）","g:口糧（1 日）","炊具",8,2],["bedroll","睡袋","g:睡袋","織布工具",8,7],["quiver","箭袋","mkt:箭袋","皮匠工具",8,1],["chain","鐵鍊（10 呎）","g:鐵鍊（10 呎）","鐵匠工具",8,10]]){
   const id="srd52."+slug,mid="srd52.raw-materials."+slug;
   const before=await page.evaluate(tool=>{S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool};S.gear.items=tool;if(!saveCurrent(true))throw Error("gear fixture");go(13);return {money:moneyCp(),hp:S.play.hp,armor:S.gear.armor};},tool);
   await page.getByRole("button",{name:"製作配方",exact:true}).click();
   await page.locator("#hpcSearch5R").fill(name);
   const row=page.locator('[data-hpc-recipe="'+id+'"]');
   await row.locator('[data-hpc-material-link="'+mid+'"]').click();
   await page.locator('[data-hpc-material="'+mid+'"] [data-hpc-add]').click();
   await page.locator("[data-hpc-return]").click();
   await row.locator('[data-hpc-work="start"]').click();
   await row.locator("[data-hpc-log-hours]").fill(String(hours));
   await row.locator('[data-hpc-work="hours"]').click();
   await row.locator('[data-hpc-craft="'+id+'"]').click();
   const state=await page.evaluate(({id,gearId,mid})=>{const s=JSON.parse(localStorage.getItem(SK.char(S.id)));const receipt=s.gear.shopLedger.findLast(x=>x.id===gearId);return {stock:s.gear.purchases[gearId],raw:s.gear.professionMaterials24[mid]||0,receipt,history:s.gear.professionHistory24.at(-1),weight:MagicItemImport5R.normalWeightSummary(S).rows.find(x=>x.key==="buy:"+gearId)?.weightLb,money:moneyCp(),hp:S.play.hp,armor:S.gear.armor};},{id,gearId,mid});
   assert.deepEqual(state,{stock:1,raw:0,receipt:{id:gearId,cp:0,shopId:null,source:"craft"},history:{recipeId:id,hours,quantity:1},weight,...before});
   assert.equal(await page.evaluate(gearId=>{const id=S.id;loadChar(id);return S.gear.purchases[gearId]},gearId),1);
   if(slug==="component-pouch"){
    assert.equal(await page.evaluate(()=>SpellMaterial5R.check(S,SPELLS.find(x=>x.identifier==="fireball")).ok),true,"crafted component pouch counts for unpriced material");
   }
   await page.evaluate(()=>go(10));
   await page.locator('[data-refund="'+gearId+'"]').click();
   assert.equal(await page.evaluate(gearId=>S.gear.purchases[gearId]||0,gearId),0);
   assert.equal(await page.evaluate(()=>moneyCp()),before.money,"crafted item removal never refunds gold");
  }
  console.log("PASS",width,"24 new ordinary recipes, six native craft / weight / reload / removal paths");
  await page.evaluate(()=>{S.bg=BACKGROUNDS[0];S.bgChoice2024={tool:"草藥工具"};S.gear.items="草藥工具";if(!saveCurrent(true))throw Error("restore fixture");});
  await page.evaluate(()=>{const saved=JSON.parse(localStorage.getItem(SK.char(S.id)));saved.gear.professionMaterials24={"srd52.raw-materials.healing-potion":5};localStorage.setItem(SK.char(S.id),JSON.stringify(saved));go(13)});
  await page.getByRole("button",{name:"製作配方",exact:true}).click();
  await page.locator('[data-hpc-view="materials"]').click();
  await page.locator('[data-hpc-material="srd52.raw-materials.healing-potion"] [data-hpc-add]').click();
  assert.equal(await page.evaluate(()=>S.gear.professionMaterials24?.["srd52.raw-materials.healing-potion"]||0),0,"stale registration rolled back");
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).gear.professionMaterials24["srd52.raw-materials.healing-potion"]),5);
  await page.evaluate(()=>{S.ruleset="2024";S.dlcId=null;S.houseP0={profile:window.HouseRulesP0.PROFILE,hp:{},professionChoices:{primary:"alchemy",secondary:"gathering"}};syncRulesetUI();activateReferenceCatalog5R(13);refTab="craft";renderRef()});
  assert(await page.locator("[data-hpc-recipe]").count()>=9,"house character sees official and house recipes");assert.equal(await page.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"]').count(),1);
  await page.locator('[data-hpc-tier="intermediate"]').click();
  assert.equal(await page.locator('[data-hpc-recipe="srd52.potion-of-growth"]').count(),1,"official magic item not rank-gated in House");
  assert.equal(await page.locator('[data-hpc-recipe][data-official-craft-recipe]').count(),2);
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
