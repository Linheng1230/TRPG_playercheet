"use strict";
const receiptId=require("./qa-profession-receipt-assert.cjs");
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
 const widthArg=process.env.QA_RECIPE_WIDTH;
 assert(widthArg===undefined||widthArg==="320"||widthArg==="1440","QA_RECIPE_WIDTH must be 320 or 1440");
 const partArg=process.env.QA_RECIPE_PART;
 assert(partArg===undefined||["core","gear","spells","magic1","magic2","magic3","modes"].includes(partArg),"QA_RECIPE_PART must be core, gear, spells, magic1, magic2, magic3 or modes");
 // 閘門分片：全配方矩陣單支逾 900 秒（每寬約 930 秒本機實測），故 gate-chain
 // 以 QA_RECIPE_PART x QA_RECIPE_WIDTH 分片執行；無 env 時仍跑全部段落與寬度。
 // 每片結尾都驗 pageerror 為空，與未分片時的最終斷言等價（且更早攔截）。
 const inPart=name=>partArg===undefined||partArg===name;
 for(const width of widthArg===undefined?[320,1440]:[Number(widthArg)]){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage(),errors=[],dialogs=[];let cancelNext=false;
  page.on("pageerror",e=>errors.push(e.message));
  page.on("dialog",d=>{dialogs.push(d.message());if(cancelNext){cancelNext=false;return d.dismiss()}return d.accept()});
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
  if(inPart("core")){
  // Every newly craftable ordinary item is the actual priced shop identity.
  const newGear=[["g:滾珠袋",100,2],["g:鐵蒺藜袋",100,2],["g:鐵鍊（10 呎）",500,10],["g:攀爬工具",2500,12],["g:睡袋",100,7],["mkt:鈴鐺",100,0],["g:麻繩（50 呎）",100,5],["mkt:狩獵陷阱",500,25],["mkt:弩矢匣",100,1],["mkt:地圖或卷軸筒",100,1],["mkt:箭袋",100,1],["mkt:長袍",100,4],["mkt:滑輪組",100],["mkt:鐵釘（10 枚）",100],["mkt:小玻璃瓶",100],["mkt:羊皮紙",10],["mkt:哨子",5],["g:火絨盒",50],["mkt:地圖",100],["mkt:網",100],["mkt:梯子",10],["mkt:長桿",5],["mkt:細繩",10],["mkt:奧術法器（水晶）", 1000, 1],["mkt:奧術法器（法球）", 2000, 3],["mkt:奧術法器（權杖）", 1000, 2],["mkt:奧術法器（魔杖）", 1000, 1],["mkt:德魯伊法器（槲寄生）", 100, 0],["mkt:德魯伊法器（紫杉魔杖）", 1000, 1],["mkt:聖徽（護符）", 500, 1],["mkt:聖徽（徽記）", 500, 0],["mkt:聖徽（聖物匣）", 500, 2],["mkt:奧術法器（長棍）",500,4],["mkt:德魯伊法器（木杖）",500,4]];
  const actualGear=await page.evaluate(rows=>rows.map(([id])=>{const item=shopCatalog().find(i=>i.id===id);return [id,item?.cp,item?.cat]}),newGear);
  assert.deepEqual(actualGear,newGear.map(([id,cp])=>[id,cp,"冒險用品"]));
  const fantasyPrices=[["w:手斧",500],["w:標槍",50],["w:釘頭錘",500],["w:輕弩",2500],["w:短弓",2500],["w:長劍",1500],["w:晨星",1500],["w:長槍",500],["w:刺劍",2500],["w:彎刀",2500],["w:三叉戟",500],["w:戰錘",1500],["w:戰鎬",500],["w:手弩",7500]];
  assert.deepEqual(await page.evaluate(rows=>rows.map(([id])=>{const item=shopCatalog().find(i=>i.id===id);return [id,item?.cp,item?.cat]}),fantasyPrices),fantasyPrices.map(([id,cp])=>[id,cp,"武器"]));
  await page.getByRole("button",{name:"製作配方",exact:true}).click(); // default 20s: heavy catalog render can exceed 3.5s on loaded CI runners
  assert.equal(await page.locator("[data-official-craft-recipe]").count(),233,"233 initial-tier official executable recipes");
  // Integrated totals: 940 official (926 craftable + 14 reference-only) + 136 house = 1076
  assert.deepEqual(await page.evaluate(()=>{const a=window.HouseRulesP0;return {craftable:a.professionOfficialRecipes.map(r=>r.id),gear:a.professionOfficialGearRecipes.length,reference:a.professionOfficialReferenceRecipes.length,recipes:a.professionRecipes.length,total:new Set([...a.professionRecipes,...a.professionOfficialReferenceRecipes.filter(r=>r.referenceOnly)].map(r=>r.id)).size}}),
   {craftable:["srd52.potion-of-healing","srd52.antitoxin","srd52.scribe.fire-bolt","srd52.scribe.magic-missile","srd52.scribe.misty-step","srd52.scribe.counterspell","srd52.scribe.dimension-door","srd52.scribe.telekinesis","srd52.scribe.heal","srd52.scribe.teleport","srd52.scribe.power-word-stun","srd52.scribe.power-word-kill","srd52.scribe.acid-splash","srd52.scribe.chill-touch","srd52.scribe.druidcraft","srd52.scribe.eldritch-blast","srd52.scribe.elementalism","srd52.scribe.guidance","srd52.scribe.mage-hand","srd52.scribe.poison-spray","srd52.scribe.prestidigitation","srd52.scribe.produce-flame","srd52.scribe.ray-of-frost","srd52.scribe.resistance","srd52.scribe.sacred-flame","srd52.scribe.shocking-grasp","srd52.scribe.sorcerous-burst","srd52.scribe.spare-the-dying","srd52.scribe.starry-wisp","srd52.scribe.thaumaturgy","srd52.scribe.burning-hands","srd52.scribe.charm-person","srd52.scribe.command","srd52.scribe.cure-wounds","srd52.scribe.detect-evil-and-good","srd52.scribe.detect-magic","srd52.scribe.disguise-self","srd52.scribe.dissonant-whispers","srd52.scribe.divine-favor","srd52.scribe.divine-smite","srd52.scribe.ensnaring-strike","srd52.scribe.entangle","srd52.scribe.expeditious-retreat","srd52.scribe.faerie-fire","srd52.scribe.fog-cloud","srd52.scribe.guiding-bolt","srd52.scribe.healing-word","srd52.scribe.hellish-rebuke","srd52.scribe.heroism","srd52.scribe.hunters-mark","srd52.scribe.inflict-wounds","srd52.scribe.purify-food-and-drink","srd52.scribe.ray-of-sickness","srd52.scribe.searing-smite","srd52.scribe.shield","srd52.scribe.speak-with-animals","srd52.scribe.thunderwave","srd52.scribe.alter-self","srd52.scribe.blindness-deafness","srd52.scribe.blur","srd52.scribe.calm-emotions","srd52.scribe.enthrall","srd52.scribe.find-steed","srd52.scribe.find-traps","srd52.scribe.knock","srd52.scribe.lesser-restoration","srd52.scribe.mind-spike","srd52.scribe.mirror-image","srd52.scribe.prayer-of-healing","srd52.scribe.protection-from-poison","srd52.scribe.ray-of-enfeeblement","srd52.scribe.scorching-ray","srd52.scribe.silence","srd52.scribe.spiritual-weapon","srd52.scribe.zone-of-truth","srd52.scribe.beacon-of-hope","srd52.scribe.bestow-curse","srd52.scribe.blink","srd52.scribe.call-lightning","srd52.scribe.conjure-animals","srd52.scribe.create-food-and-water","srd52.scribe.daylight","srd52.scribe.dispel-magic","srd52.scribe.mass-healing-word","srd52.scribe.meld-into-stone","srd52.scribe.phantom-steed","srd52.scribe.plant-growth","srd52.scribe.protection-from-energy","srd52.scribe.remove-curse","srd52.scribe.speak-with-plants","srd52.scribe.vampiric-touch","srd52.scribe.aura-of-life","srd52.scribe.blight","srd52.scribe.charm-monster","srd52.scribe.compulsion","srd52.scribe.conjure-minor-elementals","srd52.scribe.conjure-woodland-beings","srd52.scribe.death-ward","srd52.scribe.dominate-beast","srd52.scribe.fabricate","srd52.scribe.giant-insect","srd52.scribe.greater-invisibility","srd52.scribe.guardian-of-faith","srd52.scribe.phantasmal-killer","srd52.scribe.animate-objects","srd52.scribe.antilife-shell","srd52.scribe.cloudkill","srd52.scribe.commune-with-nature","srd52.scribe.conjure-elemental","srd52.scribe.contact-other-plane","srd52.scribe.contagion","srd52.scribe.dominate-person","srd52.scribe.geas","srd52.scribe.mass-cure-wounds","srd52.scribe.mislead","srd52.scribe.modify-memory","srd52.scribe.seeming","srd52.scribe.tree-stride","srd52.scribe.blade-barrier","srd52.scribe.conjure-fey","srd52.scribe.eyebite","srd52.scribe.harm","srd52.scribe.planar-ally","srd52.scribe.transport-via-plants","srd52.scribe.word-of-recall","srd52.scribe.conjure-celestial","srd52.scribe.divine-word","srd52.scribe.etherealness","srd52.scribe.finger-of-death","srd52.scribe.fire-storm","srd52.scribe.mirage-arcane","srd52.scribe.prismatic-spray","srd52.scribe.animal-shapes","srd52.scribe.demiplane","srd52.scribe.dominate-monster","srd52.scribe.glibness","srd52.scribe.incendiary-cloud","srd52.scribe.maze","srd52.scribe.mind-blank","srd52.scribe.tsunami","srd52.scribe.mass-heal","srd52.scribe.meteor-swarm","srd52.scribe.power-word-heal","srd52.scribe.prismatic-wall","srd52.scribe.storm-of-vengeance","srd52.scribe.time-stop","srd52.scribe.weird","srd52.scribe.wish","srd52.scribe.dancing-lights","srd52.scribe.light","srd52.scribe.mending","srd52.scribe.message","srd52.scribe.minor-illusion","srd52.scribe.shillelagh","srd52.scribe.animal-friendship","srd52.scribe.bane","srd52.scribe.color-spray","srd52.scribe.comprehend-languages","srd52.scribe.create-or-destroy-water","srd52.scribe.detect-poison-and-disease","srd52.scribe.false-life","srd52.scribe.feather-fall","srd52.scribe.goodberry","srd52.scribe.grease","srd52.scribe.hex","srd52.scribe.ice-knife","srd52.scribe.jump","srd52.scribe.longstrider","srd52.scribe.mage-armor","srd52.scribe.sanctuary","srd52.scribe.shield-of-faith","srd52.scribe.silent-image","srd52.scribe.sleep","srd52.scribe.unseen-servant","srd52.scribe.alarm","srd52.scribe.aid","srd52.scribe.animal-messenger","srd52.scribe.barkskin","srd52.scribe.darkness","srd52.scribe.darkvision","srd52.scribe.detect-thoughts","srd52.scribe.enhance-ability","srd52.scribe.enlarge-reduce","srd52.scribe.flame-blade","srd52.scribe.flaming-sphere","srd52.scribe.gust-of-wind","srd52.scribe.heat-metal","srd52.scribe.hold-person","srd52.scribe.invisibility","srd52.scribe.levitate","srd52.scribe.locate-animals-or-plants","srd52.scribe.locate-object","srd52.scribe.moonbeam","srd52.scribe.pass-without-trace","srd52.scribe.phantasmal-force","srd52.scribe.rope-trick","srd52.scribe.see-invisibility","srd52.scribe.shatter","srd52.scribe.spider-climb","srd52.scribe.spike-growth","srd52.scribe.suggestion","srd52.scribe.web","srd52.scribe.animate-dead","srd52.scribe.fear","srd52.scribe.fireball","srd52.scribe.fly","srd52.scribe.gaseous-form","srd52.scribe.haste","srd52.scribe.hypnotic-pattern","srd52.scribe.lightning-bolt","srd52.scribe.major-image","srd52.scribe.sending","srd52.scribe.sleet-storm","srd52.scribe.slow","srd52.scribe.speak-with-dead","srd52.scribe.spirit-guardians","srd52.scribe.stinking-cloud","srd52.scribe.tongues","srd52.scribe.water-breathing","srd52.scribe.water-walk","srd52.scribe.wind-wall","srd52.scribe.arcane-eye","srd52.scribe.banishment","srd52.scribe.confusion","srd52.scribe.control-water","srd52.scribe.fire-shield","srd52.scribe.freedom-of-movement","srd52.scribe.hallucinatory-terrain","srd52.scribe.ice-storm","srd52.scribe.locate-creature","srd52.scribe.polymorph","srd52.scribe.stone-shape","srd52.scribe.vitriolic-sphere","srd52.scribe.wall-of-fire","srd52.scribe.commune","srd52.scribe.cone-of-cold","srd52.scribe.creation","srd52.scribe.dispel-evil-and-good","srd52.scribe.dream","srd52.scribe.flame-strike","srd52.scribe.hold-monster","srd52.scribe.insect-plague","srd52.scribe.passwall","srd52.scribe.wall-of-force","srd52.scribe.wall-of-stone","srd52.scribe.chain-lightning","srd52.scribe.disintegrate","srd52.scribe.flesh-to-stone","srd52.scribe.globe-of-invulnerability","srd52.scribe.mass-suggestion","srd52.scribe.move-earth","srd52.scribe.sunbeam","srd52.scribe.wall-of-ice","srd52.scribe.wall-of-thorns","srd52.scribe.wind-walk","srd52.scribe.delayed-blast-fireball","srd52.scribe.regenerate","srd52.scribe.reverse-gravity","srd52.scribe.antimagic-field","srd52.scribe.befuddlement","srd52.scribe.control-weather","srd52.scribe.earthquake","srd52.scribe.sunburst","srd52.scribe.foresight","srd52.scribe.true-polymorph","srd52.scribe.clairvoyance","srd52.scribe.plane-shift","srd52.scribe.imprisonment","srd52.scribe.augury","srd52.scribe.find-the-path","srd52.scribe.scrying","srd52.scribe.magic-jar","srd52.scribe.contingency","srd52.scribe.project-image","srd52.scribe.leomunds-secret-chest","srd52.scribe.clone","srd52.scribe.warding-bond","srd52.scribe.legend-lore","srd52.scribe.bless","srd52.scribe.chromatic-orb","srd52.scribe.find-familiar","srd52.scribe.identify","srd52.scribe.illusory-script","srd52.scribe.protection-from-evil-and-good","srd52.scribe.arcane-lock","srd52.scribe.continual-flame","srd52.scribe.gentle-repose","srd52.scribe.magic-mouth","srd52.scribe.glyph-of-warding","srd52.scribe.magic-circle","srd52.scribe.nondetection","srd52.scribe.revivify","srd52.scribe.divination","srd52.scribe.stoneskin","srd52.scribe.awaken","srd52.scribe.greater-restoration","srd52.scribe.hallow","srd52.scribe.planar-binding","srd52.scribe.raise-dead","srd52.scribe.reincarnate","srd52.scribe.summon-dragon","srd52.scribe.teleportation-circle","srd52.scribe.circle-of-death","srd52.scribe.guards-and-wards","srd52.scribe.programmed-illusion","srd52.scribe.true-seeing","srd52.scribe.forcecage","srd52.scribe.resurrection","srd52.scribe.sequester","srd52.scribe.simulacrum","srd52.scribe.symbol","srd52.scribe.holy-aura","srd52.scribe.gate","srd52.scribe.shapechange","srd52.scribe.true-resurrection","phb24.scribe.blade-ward","phb24.scribe.mind-sliver","phb24.scribe.thunderclap","phb24.scribe.toll-the-dead","phb24.scribe.vicious-mockery","phb24.scribe.arms-of-hadar","phb24.scribe.compelled-duel","phb24.scribe.hail-of-thorns","phb24.scribe.thunderous-smite","phb24.scribe.wrathful-smite","phb24.scribe.arcane-vigor","phb24.scribe.beast-sense","phb24.scribe.crown-of-madness","phb24.scribe.magic-weapon","phb24.scribe.shining-smite","phb24.scribe.aura-of-vitality","phb24.scribe.blinding-smite","phb24.scribe.crusaders-mantle","phb24.scribe.elemental-weapon","phb24.scribe.lightning-arrow","phb24.scribe.aura-of-purity","phb24.scribe.fount-of-moonlight","phb24.scribe.grasping-vine","phb24.scribe.staggering-smite","phb24.scribe.banishing-smite","phb24.scribe.circle-of-power","phb24.scribe.destructive-wave","phb24.scribe.synaptic-static","phb24.scribe.arcane-gate","phb24.scribe.ottos-irresistible-dance","phb24.scribe.power-word-fortify","phb24.scribe.cordon-of-arrows","phb24.scribe.telepathy","srd52.scribe.tashas-hideous-laughter","srd52.scribe.tensers-floating-disk","srd52.scribe.melfs-acid-arrow","srd52.scribe.nystuls-magic-aura","srd52.scribe.leomunds-tiny-hut","srd52.scribe.evards-black-tentacles","srd52.scribe.mordenkainens-faithful-hound","srd52.scribe.mordenkainens-private-sanctum","srd52.scribe.otilukes-resilient-sphere","srd52.scribe.bigbys-hand","srd52.scribe.rarys-telepathic-bond","srd52.scribe.otilukes-freezing-sphere","srd52.scribe.antipathy-sympathy","phb24.scribe.dragons-breath","srd52.scribe.heroes-feast","srd52.scribe.mordenkainens-magnificent-mansion","srd52.scribe.mordenkainens-sword","phb24.scribe.friends","phb24.scribe.thorn-whip","phb24.scribe.word-of-radiance","phb24.scribe.armor-of-agathys","phb24.scribe.witch-bolt","phb24.scribe.cloud-of-daggers","phb24.scribe.feign-death","phb24.scribe.hunger-of-hadar","phb24.scribe.jailarzs-storm-of-radiance","phb24.scribe.yolandes-regal-presence","phb24.scribe.summon-beast","phb24.scribe.summon-fey","phb24.scribe.summon-undead","phb24.scribe.summon-aberration","phb24.scribe.summon-elemental","phb24.scribe.summon-fiend","phb24.scribe.tashas-bubbling-cauldron","phb24.scribe.summon-construct","phb24.scribe.summon-celestial","srd52.scribe.true-strike","phb24.scribe.conjure-barrage","phb24.scribe.conjure-volley","phb24.scribe.steel-wind-strike","phb24.scribe.swift-quiver","au24.scribe.disruptive-tune","au24.scribe.inflict-doubt","au24.scribe.distorted-distance","au24.scribe.festering-blast","au24.scribe.zone-of-amicability","au24.scribe.enervation","au24.scribe.mordenkainens-lucubration","au24.scribe.aura-of-evasion","au24.scribe.fractured-awareness","au24.scribe.power-word-pain","au24.scribe.reweave-fate","au24.scribe.transfix","au24.scribe.illusory-dragon","au24.scribe.moment-of-prescience","au24.scribe.vision-of-elapsing-eons","au24.scribe.wail-of-the-banshee","frhof24.scribe.spellfire-flare","frhof24.scribe.elminsters-elusion","frhof24.scribe.cacophonic-shield","frhof24.scribe.backlash","frhof24.scribe.spellfire-storm","frhof24.scribe.dirge","frhof24.scribe.simbuls-synostodweomer","frhof24.scribe.holy-star-of-mystra","frhof24.scribe.blade-of-disaster","scag24.scribe.lightning-lure","scag24.scribe.sword-burst","srd52.backpack","srd52.barrel","srd52.iron-pot","srd52.glass-bottle","srd52.crowbar","srd52.grappling-hook","srd52.manacles","srd52.shovel","srd52.travelers-clothes","srd52.tent","srd52.ink","srd52.lock","srd52.bullseye-lantern","srd52.magnifying-glass","srd52.spyglass","srd52.paper","srd52.portable-ram","srd52.waterskin","srd52.flask","srd52.basket","srd52.ink-pen","srd52.jug","srd52.barding-padded-armor","srd52.barding-leather-armor","srd52.barding-studded-leather-armor","srd52.barding-hide-armor","srd52.barding-chain-shirt","srd52.barding-scale-mail","srd52.barding-breastplate","srd52.barding-half-plate","srd52.barding-ring-mail","srd52.barding-chain-mail","srd52.barding-splint-armor","srd52.barding-plate-armor","srd52.sling-bullets","srd52.chest","srd52.fine-clothes","srd52.costume","srd52.hooded-lantern","srd52.mirror","srd52.bucket","srd52.lamp","srd52.blanket","srd52.pouch","srd52.component-pouch","srd52.healers-kit","srd52.rations","srd52.ball-bearings","srd52.caltrops","srd52.chain","srd52.climbers-kit","srd52.bedroll","srd52.bell","srd52.rope","srd52.hunting-trap","srd52.crossbow-bolt-case","srd52.map-scroll-case","srd52.quiver","srd52.robe","srd52.block-and-tackle","srd52.iron-spikes","srd52.vial","srd52.parchment","srd52.signal-whistle","srd52.tinderbox","srd52.map","srd52.net","srd52.ladder","srd52.pole","srd52.string","srd52.arcane-focus-crystal","srd52.arcane-focus-orb","srd52.arcane-focus-rod","srd52.arcane-focus-wand","srd52.druidic-focus-mistletoe","srd52.druidic-focus-yew-wand","srd52.holy-symbol-amulet","srd52.holy-symbol-emblem","srd52.holy-symbol-reliquary","srd52.arcane-focus-staff","srd52.druidic-focus-staff","srd52.perfume","srd52.alchemists-fire","srd52.acid","srd52.basic-poison","srd52.padded-armor","srd52.studded-leather-armor","srd52.chain-mail","srd52.leather-armor","srd52.hide-armor","srd52.chain-shirt","srd52.scale-mail","srd52.breastplate","srd52.half-plate","srd52.ring-mail","srd52.splint-armor","srd52.plate-armor","srd52.dagger","srd52.light-hammer","srd52.battleaxe","srd52.flail","srd52.glaive","srd52.greataxe","srd52.greatsword","srd52.halberd","srd52.lance","srd52.maul","srd52.shortsword","srd52.heavy-crossbow","srd52.longbow","srd52.blowgun","srd52.whip","srd52.greatclub","srd52.quarterstaff","srd52.handaxe","srd52.javelin","srd52.mace","srd52.light-crossbow","srd52.shortbow","srd52.longsword","srd52.morningstar","srd52.pike","srd52.rapier","srd52.scimitar","srd52.trident","srd52.warhammer","srd52.war-pick","srd52.hand-crossbow","srd52.potion-of-climbing","srd52.potion-of-animal-friendship","srd52.potion-of-growth","srd52.potion-of-water-breathing","srd52.potion-of-clairvoyance","srd52.potion-of-diminution","srd52.potion-of-gaseous-form","srd52.potion-of-heroism","srd52.potion-of-invisibility","srd52.potion-of-invulnerability","srd52.potion-of-mind-reading","srd52.potion-of-flying","srd52.potion-of-longevity","srd52.potion-of-speed","srd52.potion-of-vitality","srd52.potion-of-acid-resistance","srd52.potion-of-cold-resistance","srd52.potion-of-fire-resistance","srd52.potion-of-force-resistance","srd52.potion-of-lightning-resistance","srd52.potion-of-necrotic-resistance","srd52.potion-of-poison-resistance","srd52.potion-of-psychic-resistance","srd52.potion-of-radiant-resistance","srd52.potion-of-thunder-resistance","srd52.potion-of-hill-giant-strength","srd52.potion-of-frost-giant-strength","srd52.potion-of-stone-giant-strength","srd52.potion-of-fire-giant-strength","srd52.potion-of-cloud-giant-strength","srd52.potion-of-storm-giant-strength","srd52.potion-of-greater-healing","srd52.potion-of-superior-healing","srd52.potion-of-supreme-healing","srd52.potion-of-poison","srd52.elixir-of-health","srd52.oil-of-etherealness","srd52.oil-of-sharpness","srd52.oil-of-slipperiness","srd52.philter-of-love","srd52.ring-of-mind-shielding","srd52.ring-of-swimming","srd52.ring-of-warmth","srd52.ring-of-jumping","srd52.ring-of-water-walking","srd52.ring-of-evasion","srd52.ring-of-feather-falling","srd52.ring-of-free-action","srd52.ring-of-protection","srd52.ring-of-the-ram","srd52.ring-of-x-ray-vision","srd52.ring-of-regeneration","srd52.ring-of-invisibility","srd52.ring-of-spell-turning","srd52.ring-of-acid-resistance","srd52.ring-of-cold-resistance","srd52.ring-of-fire-resistance","srd52.ring-of-force-resistance","srd52.ring-of-lightning-resistance","srd52.ring-of-necrotic-resistance","srd52.ring-of-poison-resistance","srd52.ring-of-psychic-resistance","srd52.ring-of-radiant-resistance","srd52.ring-of-thunder-resistance","srd52.amulet-of-proof-against-detection-and-location","srd52.brooch-of-shielding","srd52.necklace-of-adaptation","srd52.periapt-of-health","srd52.periapt-of-wound-closure","srd52.amulet-of-health","srd52.periapt-of-proof-against-poison","srd52.boots-of-elvenkind","srd52.boots-of-striding-and-springing","srd52.boots-of-the-winterlands","srd52.winged-boots","srd52.boots-of-speed","srd52.cloak-of-elvenkind","srd52.cloak-of-protection","srd52.cloak-of-the-manta-ray","srd52.cloak-of-displacement","srd52.gloves-of-missile-snaring","srd52.gloves-of-swimming-and-climbing","srd52.gloves-of-thievery","srd52.belt-of-dwarvenkind","srd52.bracers-of-defense","srd52.bag-of-holding","srd52.decanter-of-endless-water","srd52.eversmoking-bottle","srd52.eyes-of-minute-seeing","srd52.eyes-of-the-eagle","srd52.gauntlets-of-ogre-power","srd52.goggles-of-night","srd52.headband-of-intellect","srd52.rope-of-climbing","srd52.bag-of-devouring","srd52.bracers-of-archery","srd52.broom-of-flying","srd52.cloak-of-invisibility","srd52.dimensional-shackles","srd52.folding-boat","srd52.gem-of-brightness","srd52.lantern-of-revealing","srd52.mantle-of-spell-resistance","srd52.mirror-of-life-trapping","srd52.pearl-of-power","srd52.pipes-of-haunting","srd52.pipes-of-the-sewers","srd52.portable-hole","srd52.robe-of-eyes","srd52.robe-of-scintillating-colors","srd52.rope-of-entanglement","srd52.slippers-of-spider-climbing","srd52.stone-of-good-luck","srd52.wings-of-flying","srd52.talisman-of-the-sphere","srd52.gem-of-seeing","srd52.immovable-rod","srd52.rod-of-rulership","srd52.rod-of-security","srd52.rod-of-absorption","srd52.wand-of-secrets","srd52.wand-of-enemy-detection","srd52.wand-of-paralysis","srd52.1-wand-of-the-war-mage","srd52.2-wand-of-the-war-mage","srd52.3-wand-of-the-war-mage","srd52.wand-of-magic-detection","srd52.wand-of-magic-missiles","srd52.wand-of-web","srd52.wand-of-fireballs","srd52.wand-of-lightning-bolts","srd52.wand-of-polymorph","srd52.bag-of-tricks-gray","srd52.bag-of-tricks-rust","srd52.bag-of-tricks-tan","srd52.carpet-of-flying-3-ft-5-ft","srd52.carpet-of-flying-4-ft-6-ft","srd52.carpet-of-flying-5-ft-7-ft","srd52.carpet-of-flying-6-ft-9-ft","srd52.horseshoes-of-speed","srd52.horseshoes-of-a-zephyr","srd52.boots-of-levitation","srd52.cape-of-the-mountebank","srd52.cloak-of-arachnida","srd52.cloak-of-the-bat","srd52.eyes-of-charming","srd52.hat-of-disguise","srd52.helm-of-comprehending-languages","srd52.helm-of-teleportation","srd52.medallion-of-thoughts","srd52.sending-stones","srd52.wind-fan","srd52.crystal-ball","srd52.crystal-ball-of-true-seeing","srd52.ring-of-telekinesis","srd52.circlet-of-blasting","srd52.bowl-of-commanding-water-elementals","srd52.brazier-of-commanding-fire-elementals","srd52.censer-of-controlling-air-elementals","srd52.stone-of-controlling-earth-elementals","srd52.elemental-gem-blue-sapphire","srd52.elemental-gem-emerald","srd52.elemental-gem-red-corundum","srd52.elemental-gem-yellow-diamond","srd52.dust-of-disappearance","srd52.dust-of-sneezing-and-choking","srd52.bead-of-force","srd52.belt-of-hill-giant-strength","srd52.belt-of-frost-giant-strength","srd52.belt-of-stone-giant-strength","srd52.belt-of-fire-giant-strength","srd52.belt-of-cloud-giant-strength","srd52.belt-of-storm-giant-strength","srd52.figurine-of-wondrous-power-bronze-griffon","srd52.figurine-of-wondrous-power-ebony-fly","srd52.figurine-of-wondrous-power-golden-lions","srd52.figurine-of-wondrous-power-ivory-goats","srd52.figurine-of-wondrous-power-marble-elephant","srd52.figurine-of-wondrous-power-obsidian-steed","srd52.figurine-of-wondrous-power-onyx-dog","srd52.figurine-of-wondrous-power-serpentine-owl","srd52.figurine-of-wondrous-power-silver-raven","srd52.ioun-stone-agility","srd52.ioun-stone-awareness","srd52.ioun-stone-fortitude","srd52.ioun-stone-insight","srd52.ioun-stone-intellect","srd52.ioun-stone-leadership","srd52.ioun-stone-mastery","srd52.ioun-stone-protection","srd52.ioun-stone-regeneration","srd52.ioun-stone-strength","srd52.ioun-stone-sustenance","srd52.iron-flask","srd52.robe-of-the-archmagi","srd52.sphere-of-annihilation","srd52.well-of-many-worlds","srd52.bead-of-nourishment","srd52.quaal-s-feather-token-anchor","srd52.quaal-s-feather-token-fan","srd52.quaal-s-feather-token-tree","srd52.quaal-s-feather-token-bird","srd52.quaal-s-feather-token-swan-boat","srd52.quaal-s-feather-token-whip","srd52.manual-of-bodily-health","srd52.manual-of-gainful-exercise","srd52.manual-of-quickness-of-action","srd52.tome-of-clear-thought","srd52.tome-of-leadership-and-influence","srd52.tome-of-understanding","srd52.ring-of-djinni-summoning","srd52.amulet-of-the-planes","srd52.robe-of-stars","srd52.iron-bands-of-bilarro","srd52.heward-s-handy-haversack","srd52.quiver-of-ehlonna","srd52.crystal-ball-of-mind-reading","srd52.crystal-ball-of-telepathy","srd52.cube-of-force","srd52.cubic-gate","srd52.helm-of-telepathy","srd52.ring-of-elemental-command-air","srd52.ring-of-elemental-command-earth","srd52.ring-of-elemental-command-fire","srd52.ring-of-elemental-command-water","srd52.rod-of-alertness","srd52.rod-of-resurrection","srd52.staff-of-charming","srd52.staff-of-healing","srd52.staff-of-fire","srd52.staff-of-frost","srd52.staff-of-power","srd52.staff-of-swarming-insects","srd52.staff-of-the-woodlands","srd52.wand-of-binding","srd52.wand-of-fear","srd52.ring-of-shooting-stars","srd52.staff-of-the-magi","srd52.daern-s-instant-fortress","srd52.horn-of-valhalla-silver","srd52.horn-of-valhalla-brass","srd52.horn-of-valhalla-bronze","srd52.horn-of-valhalla-iron","srd52.staff-of-the-python","srd52.apparatus-of-kwalish","srd52.horn-of-blasting","srd52.dagger-of-venom","srd52.mace-of-smiting","srd52.staff-of-striking","srd52.staff-of-thunder-and-lightning","srd52.weapon-plus-1-longsword","srd52.weapon-plus-1-dagger","srd52.weapon-plus-1-rapier","srd52.weapon-plus-1-greatsword","srd52.weapon-plus-1-quarterstaff","srd52.weapon-plus-1-longbow","srd52.weapon-plus-1-hand-crossbow","srd52.weapon-plus-1-whip","srd52.weapon-plus-1-light-hammer","srd52.weapon-plus-1-battleaxe","srd52.weapon-plus-1-flail","srd52.weapon-plus-1-glaive","srd52.weapon-plus-1-greataxe","srd52.weapon-plus-1-halberd","srd52.weapon-plus-1-lance","srd52.weapon-plus-1-maul","srd52.weapon-plus-1-shortsword","srd52.weapon-plus-1-heavy-crossbow","srd52.weapon-plus-1-blowgun","srd52.weapon-plus-1-greatclub","srd52.weapon-plus-1-handaxe","srd52.weapon-plus-1-javelin","srd52.weapon-plus-1-mace","srd52.weapon-plus-1-light-crossbow","srd52.weapon-plus-1-shortbow","srd52.weapon-plus-1-morningstar","srd52.weapon-plus-1-pike","srd52.weapon-plus-1-scimitar","srd52.weapon-plus-1-trident","srd52.weapon-plus-1-warhammer","srd52.weapon-plus-1-war-pick","srd52.armor-plus-1-padded-armor","srd52.armor-plus-1-leather-armor","srd52.armor-plus-1-studded-leather-armor","srd52.armor-plus-1-hide-armor","srd52.armor-plus-1-chain-shirt","srd52.armor-plus-1-scale-mail","srd52.armor-plus-1-breastplate","srd52.armor-plus-1-half-plate","srd52.armor-plus-1-ring-mail","srd52.armor-plus-1-chain-mail","srd52.armor-plus-1-splint-armor","srd52.armor-plus-1-plate-armor","srd52.weapon-plus-2-longsword","srd52.weapon-plus-2-dagger","srd52.weapon-plus-2-rapier","srd52.weapon-plus-2-greatsword","srd52.weapon-plus-2-quarterstaff","srd52.weapon-plus-2-longbow","srd52.weapon-plus-2-hand-crossbow","srd52.weapon-plus-2-whip","srd52.weapon-plus-2-light-hammer","srd52.weapon-plus-2-battleaxe","srd52.weapon-plus-2-flail","srd52.weapon-plus-2-glaive","srd52.weapon-plus-2-greataxe","srd52.weapon-plus-2-halberd","srd52.weapon-plus-2-lance","srd52.weapon-plus-2-maul","srd52.weapon-plus-2-shortsword","srd52.weapon-plus-2-heavy-crossbow","srd52.weapon-plus-2-blowgun","srd52.weapon-plus-2-greatclub","srd52.weapon-plus-2-handaxe","srd52.weapon-plus-2-javelin","srd52.weapon-plus-2-mace","srd52.weapon-plus-2-light-crossbow","srd52.weapon-plus-2-shortbow","srd52.weapon-plus-2-morningstar","srd52.weapon-plus-2-pike","srd52.weapon-plus-2-scimitar","srd52.weapon-plus-2-trident","srd52.weapon-plus-2-warhammer","srd52.weapon-plus-2-war-pick","srd52.weapon-plus-3-longsword","srd52.weapon-plus-3-dagger","srd52.weapon-plus-3-rapier","srd52.weapon-plus-3-greatsword","srd52.weapon-plus-3-quarterstaff","srd52.weapon-plus-3-longbow","srd52.weapon-plus-3-hand-crossbow","srd52.weapon-plus-3-whip","srd52.weapon-plus-3-light-hammer","srd52.weapon-plus-3-battleaxe","srd52.weapon-plus-3-flail","srd52.weapon-plus-3-glaive","srd52.weapon-plus-3-greataxe","srd52.weapon-plus-3-halberd","srd52.weapon-plus-3-lance","srd52.weapon-plus-3-maul","srd52.weapon-plus-3-shortsword","srd52.weapon-plus-3-heavy-crossbow","srd52.weapon-plus-3-blowgun","srd52.weapon-plus-3-greatclub","srd52.weapon-plus-3-handaxe","srd52.weapon-plus-3-javelin","srd52.weapon-plus-3-mace","srd52.weapon-plus-3-light-crossbow","srd52.weapon-plus-3-shortbow","srd52.weapon-plus-3-morningstar","srd52.weapon-plus-3-pike","srd52.weapon-plus-3-scimitar","srd52.weapon-plus-3-trident","srd52.weapon-plus-3-warhammer","srd52.weapon-plus-3-war-pick","srd52.armor-plus-2-padded-armor","srd52.armor-plus-2-leather-armor","srd52.armor-plus-2-studded-leather-armor","srd52.armor-plus-2-hide-armor","srd52.armor-plus-2-chain-shirt","srd52.armor-plus-2-scale-mail","srd52.armor-plus-2-breastplate","srd52.armor-plus-2-half-plate","srd52.armor-plus-2-ring-mail","srd52.armor-plus-2-chain-mail","srd52.armor-plus-2-splint-armor","srd52.armor-plus-2-plate-armor","srd52.armor-plus-3-padded-armor","srd52.armor-plus-3-leather-armor","srd52.armor-plus-3-studded-leather-armor","srd52.armor-plus-3-hide-armor","srd52.armor-plus-3-chain-shirt","srd52.armor-plus-3-scale-mail","srd52.armor-plus-3-breastplate","srd52.armor-plus-3-half-plate","srd52.armor-plus-3-ring-mail","srd52.armor-plus-3-chain-mail","srd52.armor-plus-3-splint-armor","srd52.armor-plus-3-plate-armor","srd52.shield-plus-1","srd52.shield-plus-2","srd52.shield-plus-3"],gear:0,reference:940,recipes:1062,total:1076});
  const namedCoverage=await page.evaluate(()=>{const a=window.HouseRulesP0;return {core:SPELLS_2024_TUPLES.filter(t=>!t[15]).map(t=>t[0]).sort(),native:a.professionOfficialRecipes.filter(r=>r.output?.scribe&&!r.id.startsWith("au24.scribe.")&&!r.id.startsWith("frhof24.scribe.")&&!r.id.startsWith("scag24.scribe.")).map(r=>r.output.scribe.spellId).sort(),expansionNative:a.professionOfficialRecipes.filter(r=>r.id.startsWith("au24.scribe.")||r.id.startsWith("frhof24.scribe.")||r.id.startsWith("scag24.scribe.")).map(r=>r.output.scribe.spellId).sort(),expansionSource:SPELLS_2024_TUPLES.filter(t=>t[15]&&!t[14].c[2]).map(t=>t[0]).sort(),manual:a.professionOfficialReferenceRecipes.filter(r=>r.referenceOnly&&r.id.startsWith("srd52.scribe-reference.")).map(r=>r.id.slice("srd52.scribe-reference.".length)).sort()}});
  assert.equal(namedCoverage.core.length,391);assert.equal(namedCoverage.native.length,387);assert.equal(namedCoverage.manual.length,4);assert.deepEqual([...namedCoverage.native,...namedCoverage.manual].sort(),namedCoverage.core,"every core 2024 spell has exactly one named recipe or explicit manual reference");assert.equal(namedCoverage.expansionNative.length,27);assert.deepEqual(namedCoverage.expansionNative,namedCoverage.expansionSource,"all 27 no-M expansion spell identities, no duplicate or wrong source");
  const antitoxinCard=page.locator('[data-hpc-recipe="srd52.antitoxin"]');
  for(const x of ["解毒劑","草藥工具或釀酒工具","熟練","25 GP","40","附贈動作","1 小時","中毒","優勢"])assert((await antitoxinCard.innerText()).includes(x),x);
  // #402 official gear reference view (reference-only, no craft buttons, no state change)
  const gearBefore=await page.evaluate(()=>JSON.stringify(S.gear));
  await page.locator('[data-hpc-view="official"]').click();
  const refCard=page.locator("[data-official-craft-recipe]");
  // Conditional spell components are official references only, no executable recipe or state mutation.
  for(const [slug,name,search] of [["create-undead","喚起亡靈","Create Undead"],["astral-projection","星界投影","Astral Projection"],["drawmijs-instant-summons","卓姆吉瞬間召喚","Drawmij"],["forbiddance","禁制術","Forbiddance"]]){
   const id="srd52.scribe-reference."+slug,card=page.locator('[data-official-craft-recipe="'+id+'"]');
   assert.equal(await card.count(),1,"named conditional scroll reference "+slug);
   await page.getByRole("searchbox",{name:"搜尋製作配方"}).fill(search);assert(await card.isVisible());
   assert.match(await card.innerText(),/DM 裁定/);assert.match(await card.innerText(),new RegExp(name));assert.equal(await card.getByRole("button").count(),0);
   assert(await page.evaluate(({search,id})=>window.GlobalSearch5R.results(search).some(x=>x.type==="recipe"&&x.id===id),{search,id}));
  }
  await page.getByRole("searchbox",{name:"搜尋製作配方"}).fill("");
  assert.equal(await refCard.count(),14,"bulk official equipment, scroll and potion reference set");
  assert.equal(await refCard.getByRole("button").count(),0,"reference-only: no craft buttons");
  const filter=page.getByRole("searchbox",{name:"搜尋製作配方"});
  assert.equal(await page.getByLabel("配方分類").locator("option[value=藥水與藥劑]").count(),0);
  await filter.fill("potion of animal friendship");assert.equal(await refCard.filter({visible:true}).count(),0,"no duplicate read-only potion");
  assert(await page.evaluate(()=>window.GlobalSearch5R.results("Potion of Animal Friendship").some(x=>x.type==="recipe"&&x.id==="srd52.potion-of-animal-friendship")));
  assert(await page.evaluate(()=>window.GlobalSearch5R.results("Potion of Climbing").some(x=>x.type==="recipe"&&x.id==="srd52.potion-of-climbing")));
  await filter.fill("");
  await page.getByLabel("配方分類").selectOption("法術卷軸");
  assert.equal(await refCard.filter({visible:true}).count(),14);
  await filter.fill("spell scroll level 9");
  assert(await page.evaluate(()=>window.GlobalSearch5R.results("Spell Scroll Level 9").some(x=>x.type==="recipe"&&x.id==="srd52.spell-scroll-9")),"scroll is discoverable in existing global search");
  const scroll=refCard.filter({visible:true});
  assert.equal(await scroll.count(),1);
  for(const x of ["9 環法術卷軸","50000 GP","960 小時","熟練奧秘或書法工具","須先指定法術","每天須準備","完成時消耗","暫不登記製作"])assert((await scroll.innerText()).includes(x),x);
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
  assert.equal(await refCard.filter({visible:true}).count(),14);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"page does not overflow"); // +2px sub-pixel/font tolerance, as in feat separation QA
  assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),gearBefore,"browsing reference recipes must not mutate gear");
  await page.locator('[data-hpc-view="recipes"]').click();
  assert.equal(await page.locator("[data-official-craft-recipe]").count(),233,"back to craftable official recipes");
  await page.locator('#hpcSearch5R').fill("Sling Bullets");
  const slingCard=page.locator('[data-hpc-recipe="srd52.sling-bullets"]');
  assert.equal(await slingCard.count(),1,"new SRD bundle is discoverable");
  for(const x of ["\u6295\u77f3\u7d22\u5f48\u4e38","\u9435\u5320\u5de5\u5177","2 CP"])assert((await slingCard.innerText()).includes(x),x);
  assert(await page.evaluate(()=>window.GlobalSearch5R.results("Sling Bullets").some(x=>x.type==="recipe"&&x.id==="srd52.sling-bullets")));
  await page.locator('#hpcSearch5R').fill("Iron Pot");
  assert.equal(await page.locator('[data-hpc-recipe="srd52.iron-pot"]').count(),1);
  assert(await page.evaluate(()=>window.GlobalSearch5R.results("Iron Pot").some(x=>x.type==="recipe"&&x.id==="srd52.iron-pot")));
  await page.locator('#hpcSearch5R').fill("鍊金火");
  const fireCard=page.locator('[data-hpc-recipe="srd52.alchemists-fire"]');
  assert.equal(await fireCard.count(),1,"alchemist's fire craftable card");
  for(const x of ["鍊金火","鍊金工具","25 GP","40"])assert((await fireCard.innerText()).includes(x),x);
  await page.locator('#hpcSearch5R').fill("戲法法術卷軸");
  assert.equal(await page.locator('[data-hpc-recipe="srd52.spell-scroll-0"]').count(),0,"unbound scroll cannot be crafted");
  await page.locator('[data-hpc-view="official"]').click();
  const scrollCard=page.locator('[data-srd-recipe-list] [data-official-craft-recipe="srd52.spell-scroll-0"]');
  assert.equal(await scrollCard.count(),1,"cantrip scroll reference");
  for(const x of ["戲法法術卷軸","熟練奧秘","書法工具","15 GP"])assert((await scrollCard.innerText()).includes(x),x);
  assert.equal(await scrollCard.locator("[data-hpc-craft],[data-hpc-work]").count(),0);
  const oldGear=await page.evaluate(()=>{const old=JSON.parse(JSON.stringify(S.gear)); S.gear.professionWork24={"srd52.spell-scroll-0":8};S.gear.professionMaterials24={"srd52.raw-materials.spell-scroll-0":1};S.gear.professionHistory24=[{recipeId:"srd52.spell-scroll-0",hours:8,quantity:1}];if(!saveCurrent(true))throw Error("legacy fixture save");return old});
  await page.locator('[data-hpc-view="work"]').click();
  const archive=page.locator('[data-hpc-legacy-cancel="srd52.spell-scroll-0"]');
  assert.equal(await archive.count(),1);assert.equal(await archive.locator("..").locator("[data-hpc-craft],[data-hpc-work]").count(),0);
  await archive.click();
  assert.equal(await archive.count(),0);
  assert.deepEqual(await page.evaluate(()=>({job:S.gear.professionWork24,stock:S.gear.professionMaterials24["srd52.raw-materials.spell-scroll-0"],hist:S.gear.professionHistory24[0].recipeId})),{job:{},stock:1,hist:"srd52.spell-scroll-0"});
  await page.evaluate(old=>{S.gear=old;if(!saveCurrent(true))throw Error("test fixture cleanup")},oldGear);
  await page.locator('[data-hpc-view="recipes"]').click();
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
  assert.equal(await page.locator("[data-hpc-material]").count(),549);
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
  assert.deepEqual(crafted.history,[{recipeId:"srd52.potion-of-healing",hours:8,quantity:1,receiptId:receiptId(crafted.history[0])}]);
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
  // Navigate directly from the spell encyclopedia/detail popup to the exact recipe.
  const crossLinkState=await page.evaluate(()=>JSON.stringify({gear:S.gear,play:S.play,slots:S.slotsUsed}));
  for(const [spellId,recipeId,manual,popup] of [["fire-bolt","srd52.scribe.fire-bolt",false,true],["astral-projection","srd52.scribe-reference.astral-projection",true,false],["spellfire-flare","frhof24.scribe.spellfire-flare",false,false]]){
   const name=await page.evaluate(id=>{const sp=spellDb().find(s=>s.identifier===id);gotoSpell(sp.n);return sp.n},spellId);
   const entry=page.locator('.sref-entry[data-sref="'+name+'"]');assert.equal(await entry.locator('[data-spell-scroll-recipe="'+recipeId+'"]').count(),1,"spell encyclopedia has exact scroll link "+spellId);
   if(popup)await entry.evaluate(el=>showSpellTip(el,true));
   const button=(popup?page.locator("#spellTip"):entry).locator('[data-spell-scroll-recipe="'+recipeId+'"]');assert.match(await button.innerText(),manual?/DM 裁定/:/卷軸製作/);
   await button.click();const target=page.locator((manual?'[data-official-craft-recipe="':'[data-hpc-recipe="')+recipeId+'"]');assert(await target.isVisible());if(manual)assert.equal(await target.getByRole("button").count(),0);
   assert.equal(await page.evaluate(()=>JSON.stringify({gear:S.gear,play:S.play,slots:S.slotsUsed})),crossLinkState,"view link is read only");
   assert.equal(await page.locator("#spellTip").isVisible(),false);
  }
  await page.evaluate(()=>{const sp=spellDb().find(s=>s.identifier==="battle-familiar");gotoSpell(sp.n)});assert.equal(await page.locator('.sref-entry[data-sref="戰鬥魔寵"] [data-spell-scroll-recipe]').count(),0,"unverified recipe cannot be linked");
  const editionLinks=await page.evaluate(()=>{const sp=SPELLS.find(x=>x.identifier==="fire-bolt"),old=S.ruleset,dlc=S.dlcId;try{S.ruleset="2014";const legacy=spellScrollCraftLinkHTML5R(sp);S.ruleset="2024";S.dlcId="wow-2026";return [legacy,spellScrollCraftLinkHTML5R(sp)]}finally{S.ruleset=old;S.dlcId=dlc}});assert.deepEqual(editionLinks,["",""]);
  await page.evaluate(()=>go(11));
  assert.deepEqual(errors,[]);
  }
  if(inPart("gear")){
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
  assert.deepEqual(afterBarding.history,{recipeId:"srd52.barding-leather-armor",hours:32,quantity:1,receiptId:receiptId(afterBarding.history)});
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
  for(const [slug,name,gearId,tool,hours,weight] of [["bucket","水桶","mkt:水桶","鐵匠工具",8,2],["component-pouch","材料包","g:材料包","鍊金工具",24,2],["rations","口糧（1 日）","g:口糧（1 日）","炊具",8,2],["bedroll","睡袋","g:睡袋","織布工具",8,7],["quiver","箭袋","mkt:箭袋","皮匠工具",8,1],["chain","鐵鍊（10 呎）","g:鐵鍊（10 呎）","鐵匠工具",8,10],["map","地圖","mkt:地圖","製圖工具",8,0],["ladder","梯子","mkt:梯子","木匠工具",8,25],["block-and-tackle","滑輪組","mkt:滑輪組","石匠工具",8,5],["arcane-focus-orb","奧術法器（法球）","mkt:奧術法器（法球）","珠寶工具",16,3],["druidic-focus-yew-wand","德魯伊法器（紫杉魔杖）","mkt:德魯伊法器（紫杉魔杖）","木雕工具",8,1],["holy-symbol-reliquary","聖徽（聖物匣）","mkt:聖徽（聖物匣）","繪畫工具",8,2],["arcane-focus-staff","奧術法器（長棍）","mkt:奧術法器（長棍）","木雕工具",8,4],["druidic-focus-staff","德魯伊法器（木杖）","mkt:德魯伊法器（木杖）","繪畫工具",8,4],["longsword","長劍","w:長劍","鐵匠工具",16,3],["shortbow","短弓","w:短弓","木雕工具",24,2],["perfume","香水","mkt:香水","鍊金工具",8,0]]){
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
   assert.deepEqual(state,{stock:1,raw:0,receipt:{id:gearId,cp:0,shopId:null,source:"craft"},history:{recipeId:id,hours,quantity:1,receiptId:receiptId(state.history)},weight,...before});
   assert.equal(await page.evaluate(gearId=>{const id=S.id;loadChar(id);return S.gear.purchases[gearId]},gearId),1);
   if(slug==="component-pouch"){
    assert.equal(await page.evaluate(()=>SpellMaterial5R.check(S,SPELLS.find(x=>x.identifier==="fireball")).ok),true,"crafted component pouch counts for unpriced material");
   }
   if(slug.includes("-focus-")||slug.startsWith("holy-symbol-")){
    const focus=await page.evaluate(({slug,gearId})=>{
     const [cls,spellId]=slug.startsWith("arcane")?["法師","fireball"]:slug.startsWith("druidic")?["德魯伊","goodberry"]:["牧師","bane"]; // Bless requires an actual priced Holy Symbol; Bane tests ordinary focus substitution.
     const sp=SPELLS.find(x=>x.identifier===spellId),spell={...sp,comp:SPELL_META[sp.n]?.comp||""};
     const state={...S,cls:CLASSES.find(x=>x.n===cls),classLevels:{[cls]:1},prepared:new Set([sp.n])};
     const used=SpellMaterial5R.check(state,spell),wrong=SpellMaterial5R.check({...state,cls:{n:"戰士"},classLevels:{"戰士":1}},spell);
     return {kind:used.req.kind,ok:used.ok,wrong:wrong.ok};
    },{slug,gearId});
    assert.deepEqual(focus,{kind:"focus",ok:true,wrong:false},"crafted focus applies only to eligible spell source");
   }
   const staffWeaponBefore=await page.evaluate(()=>S.gear.weapons.filter(x=>x==="木杖").length);
   if(slug.endsWith("-focus-staff")){
    await page.evaluate(()=>go(7));await page.locator('#finalSheet [data-sgl-equip="'+gearId+'"]').click();
    assert.deepEqual(await page.evaluate(id=>({n:S.gear.weapons.filter(x=>x==="木杖").length,linked:S.gear.shopEquipped[id],weight:MagicItemImport5R.normalWeightSummary(S).rows.filter(r=>r.key==="buy:"+id).map(r=>r.weightLb)}),gearId),{n:staffWeaponBefore+1,linked:1,weight:[4]});
   }
   await page.evaluate(()=>go(10));
   await page.locator('[data-refund="'+gearId+'"]').click();
   assert.equal(await page.evaluate(gearId=>S.gear.purchases[gearId]||0,gearId),0);
   assert.equal(await page.evaluate(()=>moneyCp()),before.money,"crafted item removal never refunds gold");
   if(slug.endsWith("-focus-staff"))assert.equal(await page.evaluate(()=>S.gear.weapons.filter(x=>x==="木杖").length),staffWeaponBefore,"crafted staff removal clears equipped weapon");
  }
  console.log("PASS",width,"47 new ordinary recipes, seventeen native craft / weight / reload / removal paths");
  assert.deepEqual(errors,[]);
  }
  if(inPart("spells")){
  // Only the real prepared spell satisfies the five-day potion recipe.
  const animalId="srd52.potion-of-animal-friendship",animalMid="srd52.raw-materials.potion-of-animal-friendship",animalName="potion-of-animal-friendship|xdmg";
  const animalBefore=await page.evaluate(()=>{
   S.cls=CLASSES.find(c=>c.n==="德魯伊");S.classLevels={"德魯伊":3};S.level=3;S.sub=null;S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool:"草藥工具"};S.skills=new Set(["奧秘"]);S.gear.items="草藥工具";S.prepared=new Set();
   if(!saveCurrent(true))throw Error("animal fixture");go(13);return {money:moneyCp(),hp:S.play.hp,gold:JSON.stringify(S.gear.gold)};
  });
  const openAnimal=async()=>{await page.getByRole("button",{name:"製作配方",exact:true}).click();await page.locator('[data-hpc-tier="intermediate"]').click();await page.locator("#hpcSearch5R").fill("Potion of Animal Friendship");};
  await openAnimal();
  const animal=page.locator('[data-hpc-recipe="'+animalId+'"]');
  assert((await animal.innerText()).includes("100 GP"));assert((await animal.innerText()).includes("3 環"));assert((await animal.innerText()).includes("每個製作日"));
  await animal.locator('[data-hpc-material-link="'+animalMid+'"]').click();await page.locator('[data-hpc-material="'+animalMid+'"] [data-hpc-add]').click();await page.locator("[data-hpc-return]").click();
  assert(await animal.locator('[data-hpc-work="start"]').isDisabled(),"unprepared cannot start");
  assert.match(await animal.locator("[data-hpc-craft-status]").innerText(),/需先準備/);
  await page.evaluate(()=>{S.prepared.add(SPELLS.find(s=>s.identifier==="animal-friendship").n);if(!saveCurrent(true))throw Error("prepare save");go(13);});
  await openAnimal();await animal.locator('[data-hpc-work="start"]').click();
  cancelNext=true;await animal.locator("[data-hpc-log-hours]").fill("16");await animal.locator('[data-hpc-work="hours"]').click();
  assert.equal(await page.evaluate(id=>S.gear.professionWork24[id],animalId),0);
  await animal.locator("[data-hpc-log-hours]").fill("16");await animal.locator('[data-hpc-work="hours"]').click();
  assert.equal(await page.evaluate(id=>S.gear.professionWork24[id],animalId),16);
  await page.evaluate(()=>{const id=S.id;loadChar(id);S.prepared.clear();if(!saveCurrent(true))throw Error("unprepare save");go(13);});
  await openAnimal();assert(await animal.locator('[data-hpc-work="hours"]').isDisabled(),"unprepared cannot log");
  await page.evaluate(()=>{S.prepared.add(SPELLS.find(s=>s.identifier==="animal-friendship").n);if(!saveCurrent(true))throw Error("reprepare save");go(13);});
  await openAnimal();await animal.locator("[data-hpc-log-hours]").fill("24");await animal.locator('[data-hpc-work="hours"]').click();
  await animal.locator('[data-hpc-craft="'+animalId+'"]').click();
  const animalDone=await page.evaluate(({animalId,animalMid,animalName})=>{const id=S.id;loadChar(id);return {money:moneyCp(),hp:S.play.hp,gold:JSON.stringify(S.gear.gold),qty:S.gear.magicItems.find(x=>x.id===animalName)?.qty,stock:S.gear.professionMaterials24[animalMid]||0,work:S.gear.professionWork24[animalId]??null,history:S.gear.professionHistory24.at(-1)};},{animalId,animalMid,animalName});
  assert.deepEqual(animalDone,{...animalBefore,qty:1,stock:0,work:null,history:{recipeId:animalId,hours:40,quantity:1,receiptId:receiptId(animalDone.history)}});
  console.log("PASS",width,"Animal Friendship prepared spell, declined work, pause when unprepared, save, 40h, native magic item");
  // Two explicitly named spells: use the same prepared spell sources and existing work record.
  const multiId="srd52.helm-of-telepathy",multiMid="srd52.raw-materials.helm-of-telepathy";
  await page.evaluate(()=>{S.cls=CLASSES.find(c=>c.n==="法師");S.classLevels={"法師":5};S.level=5;S.sub=null;S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool:"修補工具"};S.skills=new Set(["奧秘"]);S.gear.items="修補工具";S.prepared=new Set([SPELLS.find(s=>s.identifier==="detect-thoughts").n]);if(!saveCurrent(true))throw Error("multi fixture");go(13)});
  const openMulti=async()=>{await page.getByRole("button",{name:"製作配方",exact:true}).click();await page.locator('[data-hpc-tier="intermediate"]').click();await page.locator("#hpcSearch5R").fill("Helm of Telepathy");};
  await openMulti();const multi=page.locator('[data-hpc-recipe="'+multiId+'"]');
  await multi.locator('[data-hpc-material-link="'+multiMid+'"]').click();await page.locator('[data-hpc-material="'+multiMid+'"] [data-hpc-add]').click();await page.locator("[data-hpc-return]").click();
  assert(await multi.locator('[data-hpc-work="start"]').isDisabled(),"one spell cannot start");
  assert.match(await multi.locator("[data-hpc-craft-status]").innerText(),/尚缺/);
  await page.evaluate(()=>{S.prepared.add(SPELLS.find(s=>s.identifier==="suggestion").n);if(!saveCurrent(true))throw Error("multi prepare");go(13)});
  await openMulti();await multi.locator('[data-hpc-work="start"]').click();await multi.locator('[data-hpc-work="hour"]').click();
  await page.evaluate(()=>{loadChar(S.id);S.prepared.delete(SPELLS.find(s=>s.identifier==="detect-thoughts").n);if(!saveCurrent(true))throw Error("multi unprepare");go(13)});
  await openMulti();assert(await multi.locator('[data-hpc-work="hours"]').isDisabled(),"partial set cannot log again after reload");
  await page.evaluate(()=>{S.prepared.add(SPELLS.find(s=>s.identifier==="detect-thoughts").n);if(!saveCurrent(true))throw Error("multi reprepare");go(13)});
  await openMulti();await multi.locator("[data-hpc-log-hours]").fill("79");await multi.locator('[data-hpc-work="hours"]').click();
  await multi.locator('[data-hpc-craft="'+multiId+'"]').click();
  const multiDone=await page.evaluate(({multiId,multiMid})=>{loadChar(S.id);return {qty:S.gear.magicItems.find(x=>x.id==="helm-of-telepathy|xdmg")?.qty,stock:S.gear.professionMaterials24[multiMid]||0,work:S.gear.professionWork24[multiId]??null,history:S.gear.professionHistory24.at(-1)}},{multiId,multiMid});assert.deepEqual(multiDone,{qty:1,stock:0,work:null,history:{recipeId:multiId,hours:80,quantity:1,receiptId:receiptId(multiDone.history)}});
  console.log("PASS",width,"two-spell craft blocks partial selection and reload, logs and finishes native item");
  // A multi-spell staff uses the existing separate, full-price paid weapon base receipt.
  const staffId="srd52.staff-of-charming",staffRaw="srd52.raw-materials.staff-of-charming",staffPaid="srd52.paid-base.staff-of-charming";
  const staffBefore=await page.evaluate(()=>{S.cls=CLASSES.find(c=>c.n==="吟遊詩人");S.classLevels={"吟遊詩人":5};S.level=5;S.sub=null;S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool:"木雕工具"};S.skills=new Set(["奧秘"]);S.gear.items="木雕工具";S.prepared=new Set(["charm-person","command","comprehend-languages"].map(id=>SPELLS.find(s=>s.identifier===id).n));if(!saveCurrent(true))throw Error("staff fixture");go(13);return {gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases),items:S.gear.items}});
  await page.getByRole("button",{name:"製作配方",exact:true}).click();await page.locator('[data-hpc-tier="advanced"]').click();await page.locator("#hpcSearch5R").fill("Staff of Charming");const staff=page.locator('[data-hpc-recipe="'+staffId+'"]');
  await staff.locator('[data-hpc-material-link="'+staffRaw+'"]').click();await page.locator('[data-hpc-material="'+staffRaw+'"] [data-hpc-add]').click();await page.locator("[data-hpc-return]").click();
  assert(await staff.locator('[data-hpc-work="start"]').isDisabled(),"missing full price base");
  await staff.locator('[data-hpc-material-link="'+staffPaid+'"]').click();const paidAdd=page.locator('[data-hpc-material="'+staffPaid+'"] [data-hpc-add]');
  cancelNext=true;await paidAdd.click();assert.match(dialogs.at(-1),/基底武器另行全價購得.*非背包內武器/);assert.equal(await page.evaluate(id=>S.gear.professionMaterials24[id]||0,staffPaid),0);
  await paidAdd.click();assert.match(dialogs.at(-1),/基底武器另行全價購得.*非背包內武器/);assert.equal(await page.evaluate(id=>S.gear.professionMaterials24[id],staffPaid),1);await page.locator("[data-hpc-return]").click();
  await staff.locator('[data-hpc-work="start"]').click();await staff.locator("[data-hpc-log-hours]").fill("400");await staff.locator('[data-hpc-work="hours"]').click();await staff.locator('[data-hpc-craft="'+staffId+'"]').click();
  const staffDone=await page.evaluate(({staffRaw,staffPaid})=>{loadChar(S.id);return {gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases),items:S.gear.items,raw:S.gear.professionMaterials24[staffRaw]||0,paid:S.gear.professionMaterials24[staffPaid]||0,qty:S.gear.magicItems.find(x=>x.id==="staff-of-charming|xdmg")?.qty}},{staffRaw,staffPaid});
  assert.deepEqual(staffDone,{...staffBefore,raw:0,paid:0,qty:1});
  console.log("PASS",width,"multi-spell staff paid base cancellation, confirmation, native output and unchanged ordinary backpack");
  assert.deepEqual(errors,[]);
  }
  if(inPart("magic1")){
  // Native magic rings: actual material registration, eligibility, work and saved item identity.
  for(const [slug,search,spell] of [["swimming","Ring of Swimming",null],["jumping","Ring of Jumping","jump"],["acid-resistance","Ring of Acid Resistance",null]]){
   const rare=slug==="acid-resistance",hours=rare?400:80,cost=rare?2000:200;
   const ringId="srd52.ring-of-"+slug,ringMid="srd52.raw-materials.ring-of-"+slug,ringItem="ring-of-"+slug+"|xdmg";
   const ringBefore=await page.evaluate(()=>{
    S.cls=CLASSES.find(c=>c.n==="法師");S.classLevels={"法師":3};S.level=3;S.sub=null;
    S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool:"珠寶工具"};S.skills=new Set(["奧秘"]);S.gear.items="珠寶工具";S.prepared=new Set();
    if(!saveCurrent(true))throw Error("ring fixture");go(13);return {money:moneyCp(),hp:S.play.hp};
   });
   const openRing=async()=>{await page.getByRole("button",{name:"製作配方",exact:true}).click();await page.locator('[data-hpc-tier="'+(rare?"advanced":"intermediate")+'"]').click();await page.locator("#hpcSearch5R").fill(search);};
   await openRing();const ring=page.locator('[data-hpc-recipe="'+ringId+'"]');assert((await ring.innerText()).includes(cost+" GP"));if(rare)assert((await ring.innerText()).includes("珍珠"));
   await ring.locator('[data-hpc-material-link="'+ringMid+'"]').click();await page.locator('[data-hpc-material="'+ringMid+'"] [data-hpc-add]').click();await page.locator("[data-hpc-return]").click();
   if(spell){assert(await ring.locator('[data-hpc-work="start"]').isDisabled());await page.evaluate(spell=>{S.prepared.add(SPELLS.find(s=>s.identifier===spell).n);if(!saveCurrent(true))throw Error("ring prepare");go(13)},spell);await openRing();}
   await ring.locator('[data-hpc-work="start"]').click();
   await ring.locator("[data-hpc-log-hours]").fill(String(hours));await ring.locator('[data-hpc-work="hours"]').click();
   await ring.locator('[data-hpc-craft="'+ringId+'"]').click();
   const state=await page.evaluate(({ringId,ringMid,ringItem})=>{const id=S.id;loadChar(id);return {money:moneyCp(),hp:S.play.hp,qty:S.gear.magicItems.find(x=>x.id===ringItem)?.qty,stock:S.gear.professionMaterials24[ringMid]||0,work:S.gear.professionWork24[ringId]??null,history:S.gear.professionHistory24.at(-1)};},{ringId,ringMid,ringItem});
   assert.deepEqual(state,{...ringBefore,qty:1,stock:0,work:null,history:{recipeId:ringId,hours,quantity:1,receiptId:receiptId(state.history)}});
  }
  console.log("PASS",width,"three native rings incl rare resistance (400h), daily prepared spell gate, exact material and saved magic inventory");
  // Wondrous jewelry: exact tool, material deduction and native saved magic inventory.
  const jewelId="srd52.brooch-of-shielding",jewelMid="srd52.raw-materials.brooch-of-shielding",jewelItem="brooch-of-shielding|xdmg";
  const jewelBefore=await page.evaluate(()=>{S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool:"修補工具"};S.skills=new Set(["奧秘"]);S.gear.items="修補工具";S.prepared=new Set();if(!saveCurrent(true))throw Error("jewelry fixture");go(13);return {money:moneyCp(),hp:S.play.hp};});
  await page.getByRole("button",{name:"製作配方",exact:true}).click();await page.locator('[data-hpc-tier="intermediate"]').click();await page.locator("#hpcSearch5R").fill("Brooch of Shielding");
  const jewel=page.locator('[data-hpc-recipe="'+jewelId+'"]');assert.match(await jewel.innerText(),/200 GP/);
  await jewel.locator('[data-hpc-material-link="'+jewelMid+'"]').click();await page.locator('[data-hpc-material="'+jewelMid+'"] [data-hpc-add]').click();await page.locator("[data-hpc-return]").click();
  await jewel.locator('[data-hpc-work="start"]').click();await jewel.locator("[data-hpc-log-hours]").fill("80");await jewel.locator('[data-hpc-work="hours"]').click();await jewel.locator('[data-hpc-craft="'+jewelId+'"]').click();
  const jewelDone=await page.evaluate(({jewelId,jewelMid,jewelItem})=>{const id=S.id;loadChar(id);return {money:moneyCp(),hp:S.play.hp,qty:S.gear.magicItems.find(x=>x.id===jewelItem)?.qty,stock:S.gear.professionMaterials24[jewelMid]||0,work:S.gear.professionWork24[jewelId]??null,history:S.gear.professionHistory24.at(-1)};},{jewelId,jewelMid,jewelItem});
  assert.deepEqual(jewelDone,{...jewelBefore,qty:1,stock:0,work:null,history:{recipeId:jewelId,hours:80,quantity:1,receiptId:receiptId(jewelDone.history)}});
  console.log("PASS",width,"native wondrous brooch, Tinker’s Tools, 80h, exact saved inventory");
  const bootId="srd52.boots-of-striding-and-springing",bootMid="srd52.raw-materials.boots-of-striding-and-springing",bootItem="boots-of-striding-and-springing|xdmg";
  const bootBefore=await page.evaluate(()=>{S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool:"修補工具"};S.skills=new Set(["奧秘"]);S.gear.items="修補工具";S.prepared=new Set();if(!saveCurrent(true))throw Error("boots fixture");go(13);return {money:moneyCp(),hp:S.play.hp};});
  await page.getByRole("button",{name:"製作配方",exact:true}).click();await page.locator('[data-hpc-tier="intermediate"]').click();await page.locator("#hpcSearch5R").fill("Boots of Striding and Springing");
  const boot=page.locator('[data-hpc-recipe="'+bootId+'"]');assert.match(await boot.innerText(),/200 GP/);
  await boot.locator('[data-hpc-material-link="'+bootMid+'"]').click();await page.locator('[data-hpc-material="'+bootMid+'"] [data-hpc-add]').click();await page.locator("[data-hpc-return]").click();
  await boot.locator('[data-hpc-work="start"]').click();await boot.locator("[data-hpc-log-hours]").fill("80");await boot.locator('[data-hpc-work="hours"]').click();await boot.locator('[data-hpc-craft="'+bootId+'"]').click();
  const bootDone=await page.evaluate(({bootId,bootMid,bootItem})=>{const id=S.id;loadChar(id);return {money:moneyCp(),hp:S.play.hp,qty:S.gear.magicItems.find(x=>x.id===bootItem)?.qty,stock:S.gear.professionMaterials24[bootMid]||0,work:S.gear.professionWork24[bootId]??null,history:S.gear.professionHistory24.at(-1)};},{bootId,bootMid,bootItem});
  assert.deepEqual(bootDone,{...bootBefore,qty:1,stock:0,work:null,history:{recipeId:bootId,hours:80,quantity:1,receiptId:receiptId(bootDone.history)}});
  console.log("PASS",width,"native wondrous boots, Tinker’s Tools, 80h, exact saved inventory");
  const nextCraftId="srd52.gem-of-seeing",nextCraftMid="srd52.raw-materials.gem-of-seeing",nextCraftItem="gem-of-seeing|xdmg";
  const nextCraftBefore=await page.evaluate(()=>{S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool:"修補工具"};S.skills=new Set(["奧秘"]);S.gear.items="修補工具";S.prepared=new Set();if(!saveCurrent(true))throw Error("nextCrafts fixture");go(13);return {money:moneyCp(),hp:S.play.hp};});
  await page.getByRole("button",{name:"製作配方",exact:true}).click();await page.locator('[data-hpc-tier="advanced"]').click();await page.locator("#hpcSearch5R").fill("Gem of Seeing");
  const nextCraft=page.locator('[data-hpc-recipe="'+nextCraftId+'"]');assert.match(await nextCraft.innerText(),/2[,.]?000 GP/);
  await nextCraft.locator('[data-hpc-material-link="'+nextCraftMid+'"]').click();await page.locator('[data-hpc-material="'+nextCraftMid+'"] [data-hpc-add]').click();await page.locator("[data-hpc-return]").click();
  await nextCraft.locator('[data-hpc-work="start"]').click();await nextCraft.locator("[data-hpc-log-hours]").fill("400");await nextCraft.locator('[data-hpc-work="hours"]').click();await nextCraft.locator('[data-hpc-craft="'+nextCraftId+'"]').click();
  const nextCraftDone=await page.evaluate(({nextCraftId,nextCraftMid,nextCraftItem})=>{const id=S.id;loadChar(id);return {money:moneyCp(),hp:S.play.hp,qty:S.gear.magicItems.find(x=>x.id===nextCraftItem)?.qty,stock:S.gear.professionMaterials24[nextCraftMid]||0,work:S.gear.professionWork24[nextCraftId]??null,history:S.gear.professionHistory24.at(-1)};},{nextCraftId,nextCraftMid,nextCraftItem});
  assert.deepEqual(nextCraftDone,{...nextCraftBefore,qty:1,stock:0,work:null,history:{recipeId:nextCraftId,hours:400,quantity:1,receiptId:receiptId(nextCraftDone.history)}});
  console.log("PASS",width,"native next craft gem, Tinker’s Tools, 400h, exact saved inventory");
  const oilCraftId="srd52.oil-of-slipperiness",oilCraftMid="srd52.raw-materials.oil-of-slipperiness",oilCraftItem="oil-of-slipperiness|xdmg";
  const oilCraftBefore=await page.evaluate(()=>{S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool:"草藥工具"};S.skills=new Set(["奧秘"]);S.gear.items="草藥工具";S.prepared=new Set();if(!saveCurrent(true))throw Error("oilCrafts fixture");go(13);return {money:moneyCp(),hp:S.play.hp};});
  await page.getByRole("button",{name:"製作配方",exact:true}).click();await page.locator('[data-hpc-tier="intermediate"]').click();await page.locator("#hpcSearch5R").fill("Oil of Slipperiness");
  const oilCraft=page.locator('[data-hpc-recipe="'+oilCraftId+'"]');assert.match(await oilCraft.innerText(),/100 GP/);
  await oilCraft.locator('[data-hpc-material-link="'+oilCraftMid+'"]').click();await page.locator('[data-hpc-material="'+oilCraftMid+'"] [data-hpc-add]').click();await page.locator("[data-hpc-return]").click();
  await oilCraft.locator('[data-hpc-work="start"]').click();await oilCraft.locator("[data-hpc-log-hours]").fill("40");await oilCraft.locator('[data-hpc-work="hours"]').click();await oilCraft.locator('[data-hpc-craft="'+oilCraftId+'"]').click();
  const oilCraftDone=await page.evaluate(({oilCraftId,oilCraftMid,oilCraftItem})=>{const id=S.id;loadChar(id);return {money:moneyCp(),hp:S.play.hp,qty:S.gear.magicItems.find(x=>x.id===oilCraftItem)?.qty,stock:S.gear.professionMaterials24[oilCraftMid]||0,work:S.gear.professionWork24[oilCraftId]??null,history:S.gear.professionHistory24.at(-1)};},{oilCraftId,oilCraftMid,oilCraftItem});
  assert.deepEqual(oilCraftDone,{...oilCraftBefore,qty:1,stock:0,work:null,history:{recipeId:oilCraftId,hours:40,quantity:1,receiptId:receiptId(oilCraftDone.history)}});
  console.log("PASS",width,"native oil, Herbalism Kit, 40h, exact saved inventory");
  const strengthCraftId="srd52.potion-of-storm-giant-strength",strengthCraftMid="srd52.raw-materials.potion-of-storm-giant-strength",strengthCraftItem="potion-of-storm-giant-strength|xdmg";
  const strengthCraftBefore=await page.evaluate(()=>{S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool:"鍊金工具"};S.skills=new Set(["奧秘"]);S.gear.items="鍊金工具";S.prepared=new Set();if(!saveCurrent(true))throw Error("strengthCrafts fixture");go(13);return {money:moneyCp(),hp:S.play.hp};});
  await page.getByRole("button",{name:"製作配方",exact:true}).click();await page.locator('[data-hpc-tier="advanced"]').click();await page.locator("#hpcSearch5R").fill("Potion of Storm Giant Strength");
  const strengthCraft=page.locator('[data-hpc-recipe="'+strengthCraftId+'"]');assert.match(await strengthCraft.innerText(),/50[,.]?000 GP/);
  await strengthCraft.locator('[data-hpc-material-link="'+strengthCraftMid+'"]').click();await page.locator('[data-hpc-material="'+strengthCraftMid+'"] [data-hpc-add]').click();await page.locator("[data-hpc-return]").click();
  await strengthCraft.locator('[data-hpc-work="start"]').click();await strengthCraft.locator("[data-hpc-log-hours]").fill("1000");await strengthCraft.locator('[data-hpc-work="hours"]').click();await strengthCraft.locator('[data-hpc-craft="'+strengthCraftId+'"]').click();
  const strengthCraftDone=await page.evaluate(({strengthCraftId,strengthCraftMid,strengthCraftItem})=>{const id=S.id;loadChar(id);return {money:moneyCp(),hp:S.play.hp,qty:S.gear.magicItems.find(x=>x.id===strengthCraftItem)?.qty,stock:S.gear.professionMaterials24[strengthCraftMid]||0,work:S.gear.professionWork24[strengthCraftId]??null,history:S.gear.professionHistory24.at(-1)};},{strengthCraftId,strengthCraftMid,strengthCraftItem});
  assert.deepEqual(strengthCraftDone,{...strengthCraftBefore,qty:1,stock:0,work:null,history:{recipeId:strengthCraftId,hours:1000,quantity:1,receiptId:receiptId(strengthCraftDone.history)}});
  console.log("PASS",width,"native storm strength potion, Alchemist’s Supplies, 1000h, exact saved inventory");
  assert.deepEqual(errors,[]);
  }
  if(inPart("magic2")||inPart("magic3")){
  // Exact native rod, prepared spell wand and fixed carpet variant.
  for(const [mi,[slug,search,tool,hours,cost,spell]] of [["immovable-rod","Immovable Rod","木雕工具",80,200,null],["wand-of-magic-missiles","Wand of Magic Missiles","木雕工具",80,200,"magic-missile"],["carpet-of-flying-3-ft-5-ft","Carpet of Flying","修補工具",1000,20000,null],["sending-stones","Sending Stones","修補工具",80,200,"sending"],["bowl-of-commanding-water-elementals","Bowl of Commanding Water Elementals","修補工具",400,2000,null],["elemental-gem-blue-sapphire","Elemental Gem, Blue Sapphire","修補工具",40,100,null],["bead-of-force","Bead of Force","修補工具",200,1000,null],["belt-of-hill-giant-strength","Belt of Hill Giant Strength","修補工具",400,2000,null],["figurine-of-wondrous-power-golden-lions","Golden Lions","修補工具",400,2000,null],["figurine-of-wondrous-power-silver-raven","Silver Raven","修補工具",80,200,"animal-messenger"],["ioun-stone-protection","Ioun Stone, Protection","修補工具",400,2000,null],["bead-of-nourishment","Bead of Nourishment","修補工具",20,25,null],["quaal-s-feather-token-anchor","Quaal's Feather Token, Anchor","修補工具",40,100,null],["manual-of-bodily-health","Manual of Bodily Health","修補工具",1000,20000,null],["amulet-of-the-planes","Amulet of the Planes","修補工具",1000,20000,"plane-shift"],["robe-of-stars","Robe of Stars","修補工具",1000,20000,"magic-missile"]].entries()){if(partArg==="magic2"&&mi>=8)continue;if(partArg==="magic3"&&mi<8)continue;
   const recipeId="srd52."+slug,mid="srd52.raw-materials."+slug,item=slug+"|xdmg";
   const before=await page.evaluate(({tool,spell})=>{const cname=spell==="animal-messenger"?"德魯伊":"法師";S.cls=CLASSES.find(c=>c.n===cname);const level=spell==="plane-shift"?13:5;S.classLevels={[cname]:level};S.level=level;S.sub=null;S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.bgChoice2024={tool};S.skills=new Set(["奧秘"]);S.gear.items=tool;S.prepared=new Set();if(!saveCurrent(true))throw Error("magic tools fixture");go(13);return {money:moneyCp(),hp:S.play.hp};},{tool,spell});
   const open=async()=>{await page.getByRole("button",{name:"製作配方",exact:true}).click();await page.locator('[data-hpc-tier="'+(slug==="bead-of-nourishment"?"initial":hours<=80?"intermediate":"advanced")+'"]').click();await page.locator("#hpcSearch5R").fill(search);};
   await open();const card=page.locator('[data-hpc-recipe="'+recipeId+'"]');assert.match((await card.innerText()).replace(/,/g,""),new RegExp(cost+" GP"));assert((await card.innerText()).includes(tool));
   await card.locator('[data-hpc-material-link="'+mid+'"]').click();await page.locator('[data-hpc-material="'+mid+'"] [data-hpc-add]').click();await page.locator("[data-hpc-return]").click();
   if(spell){assert(await card.locator('[data-hpc-work="start"]').isDisabled());await page.evaluate(spell=>{S.prepared.add(SPELLS.find(s=>s.identifier===spell).n);if(!saveCurrent(true))throw Error("wand prepare");go(13)},spell);await open();}
   await card.locator('[data-hpc-work="start"]').click();await card.locator("[data-hpc-log-hours]").fill(String(hours));
   if(spell){cancelNext=true;await card.locator('[data-hpc-work="hours"]').click();assert.equal(await page.evaluate(id=>S.gear.professionWork24[id],recipeId),0);}
   await card.locator('[data-hpc-work="hours"]').click();await card.locator('[data-hpc-craft="'+recipeId+'"]').click();
   const state=await page.evaluate(({recipeId,mid,item})=>{const id=S.id;loadChar(id);return {money:moneyCp(),hp:S.play.hp,qty:S.gear.magicItems.find(x=>x.id===item)?.qty,stock:S.gear.professionMaterials24[mid]||0,work:S.gear.professionWork24[recipeId]??null,history:S.gear.professionHistory24.at(-1)};},{recipeId,mid,item});
   assert.deepEqual(state,{...before,qty:1,stock:0,work:null,history:{recipeId,hours,quantity:1,receiptId:receiptId(state.history)}});
  }
  console.log("PASS",width,"native rod, wand, carpet, sending pair, elemental vessel, gem, bead, belt, figurines, Ioun stone, nourishment bead, feather, manual, amulet and robe; prepared spell, materials, reload");
  assert.deepEqual(errors,[]);
  }
  if(inPart("modes")){
  await page.evaluate(()=>{S.cls=CLASSES.find(c=>c.n==="戰士");S.classLevels={"戰士":1};S.level=1;S.sub=null;S.skills=new Set();S.prepared.clear();});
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
  // Exact IDs, not an initial-tier count reused for the intermediate tier.
  // The canonical full recipe identity set is independently pinned by qa-craft-mass-catalog.
  const actualIntermediateIds=await page.locator('[data-hpc-recipe][data-official-craft-recipe]').evaluateAll(cards=>cards.map(card=>card.dataset.hpcRecipe).sort());
  const expectedIntermediateIds=await page.evaluate(()=>window.HouseRulesP0.professionOfficialRecipes.filter(r=>r.rarity==="uncommon").map(r=>r.id).sort());
  assert.deepEqual(actualIntermediateIds,expectedIntermediateIds,"House retains every official intermediate-tier executable recipe, without duplicate IDs");
  assert.equal(await page.locator('[data-hpc-recipe="srd52.scribe.warding-bond"]').count(),1,"House includes the same official Warding Bond scroll");
  for(const mode of ["wow","2014"]){
   await page.evaluate(mode=>{S.ruleset=mode==="2014"?"2014":"2024";S.houseP0=null;S.dlcId=mode==="wow"?"wow-2026":null;syncRulesetUI();activateReferenceCatalog5R(13)},mode);
   assert.equal(await page.getByRole("button",{name:"製作配方",exact:true}).count(),0,mode);
  }
  assert.deepEqual(errors,[]);
  console.log("PASS",width,"official craft 8h, deduction, backpack, bonus-action potion, cancel/full/stale, mode isolation");
  }
  await context.close();
 }
 }finally{await browser.close();if(server)server.close()}
})().catch(e=>{console.error(e);if(server)server.close();process.exitCode=1});
