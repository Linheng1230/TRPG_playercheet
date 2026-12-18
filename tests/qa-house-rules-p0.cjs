"use strict";
const assert=require("node:assert/strict");
const h=require("../assets/house-rules-p0-5r.js");
const p=h.PROFILE;
// Shared pure Origin repeatability contract, no additional state or dice engine.
require("./qa-house-origin-repeat-policy.cjs");
let cases=0;
function check(name,fn){fn();cases++;console.log("PASS "+name);}
const comp=(a,method="double-ordered",ruleset="2024",profile=p)=>h.compensationSlots(ruleset,profile,method,a);
check("explicit 2024 opt-in only",()=>{assert(h.enabled("2024",p));for(const id of ["2014","wow",undefined])assert(!h.enabled(id,p));assert(!h.enabled("2024",undefined));});
check("exact sum72 max14 boundary",()=>assert.equal(comp([14,12,12,12,11,11]),1));
check("sum71 only",()=>assert.equal(comp([15,12,12,12,10,10]),2));
check("max13 only",()=>assert.equal(comp([13,13,13,13,10,10]),2));
check("both thresholds grant just one extra",()=>assert.equal(comp([13,10,10,10,10,10]),2));
check("ordinary methods and legacy not granted",()=>{for(const m of ["roll","point","standard"])assert.equal(comp([8,8,8,8,8,8],m),0);assert.equal(comp([8,8,8,8,8,8],"double-ordered","2014"),0);assert.equal(comp([8,8,8,8,8,8],"double-ordered","2024","official"),0);});
check("life slots stable total-level IDs at every boundary",()=>{for(let lv=1;lv<=20;lv++){const expected=[4,8,12,16].filter(n=>n<=lv).map(n=>"house-life-level-"+n);assert.deepEqual(h.lifeSlotIds("2024",p,lv),expected);}assert.deepEqual(h.lifeSlotIds("2014",p,20),[]);assert.deepEqual(h.lifeSlotIds("2024",null,20),[]);});
check("double ordered groups use shared core and whole group",()=>{let i=0;const raw=[1,2,3,4,6,6,6,6];const g=h.rollAbilityGroups({rng:()=>raw[i++%raw.length]});assert.equal(i,48);assert.deepEqual(h.chooseAbilityGroup(g,0),[9,18,9,18,9,18]);assert.deepEqual(h.chooseAbilityGroup(g,1),[9,18,9,18,9,18]);g[1][0].value=18;assert.throws(()=>h.chooseAbilityGroup(g,0));});
check("different groups preserve ordered values",()=>{let i=0;const g=h.rollAbilityGroups({rng:()=>++i<=24?2:5});assert.deepEqual(h.chooseAbilityGroup(g,0),[6,6,6,6,6,6]);assert.deepEqual(h.chooseAbilityGroup(g,1),[15,15,15,15,15,15]);assert.throws(()=>h.chooseAbilityGroup(g,2));});
check("HP early low rolls with reroll1 both attempts",()=>{const raw=[1,1,2,1,7];const r=h.rollHp(8,3,{rng:()=>raw.shift()});assert.deepEqual(r,{receipt:{first:[1,1,2],extra:[1,7]},die:8});assert.equal(h.resolveHpRoll(8,3,JSON.parse(JSON.stringify(r.receipt))),8);assert.equal(raw.length,0);});
check("HP Lv2-4 inclusive and choose high",()=>{for(const lv of [2,3,4])assert.equal(h.resolveHpRoll(8,lv,{first:[4],extra:[2]}),5);});
check("HP equal average no extra",()=>assert.equal(h.resolveHpRoll(8,4,{first:[5],extra:null}),6));
check("HP max dice plus one is legal",()=>{for(const d of [6,8,10,12])assert.equal(h.resolveHpRoll(d,2,{first:[d],extra:null}),d+1);});
check("HP Lv5+ never adds second roll",()=>{for(let lv=5;lv<=20;lv++)assert.equal(h.resolveHpRoll(8,lv,{first:[1,2],extra:null}),3);assert.throws(()=>h.resolveHpRoll(8,5,{first:[2],extra:[8]}));});
check("reject invalid and incomplete HP receipts",()=>{for(const first of [[],[1],[9],[2,3],[0]])assert.throws(()=>h.resolveHpRoll(8,5,{first,extra:null}));assert.throws(()=>h.resolveHpRoll(8,4,{first:[2],extra:null}));assert.throws(()=>h.resolveHpRoll(8,1,{first:[8],extra:null}));assert.throws(()=>h.resolveHpRoll(20,2,{first:[8],extra:null}));});
check("per-level fixed value excludes +1 and rejects conflicting receipts",()=>{
 for(const d of [6,8,10,12])assert.equal(h.resolveHpEntry(d,2,{mode:"fixed"}),Math.floor(d/2)+1);
 assert.equal(h.resolveHpEntry(8,4,{mode:"roll",roll:{first:[8],extra:null}}),9);
 assert.throws(()=>h.resolveHpEntry(8,4,{mode:"fixed",roll:{first:[8]}}));
 assert.throws(()=>h.resolveHpEntry(8,4,{mode:"unknown"}));
});
check("compensation origin slot count and stable identities",()=>{assert.deepEqual(h.compensationSlotIds(0),[]);assert.deepEqual(h.compensationSlotIds(2),["house-compensation-1","house-compensation-2"]);assert.deepEqual(h.validateCompensationSelections({"house-compensation-1":"堅韌"},1),{"house-compensation-1":"堅韌"});assert.throws(()=>h.validateCompensationSelections({"house-compensation-2":"堅韌"},1));assert.throws(()=>h.validateCompensationSelections({"house-compensation-1":"堅韌","house-compensation-2":"堅韌"},2));assert.throws(()=>h.validateCompensationSelections({"house-life-level-4":"堅韌"},2));assert.throws(()=>h.validateCompensationSelections({"house-compensation-1":"屬性值提升"},1));});
console.log("HOUSE P0 POLICY "+cases+"/"+cases+" PASS (isolated; no UI or persistence claim)");

if(process.argv.includes("--browser")){
 const fs=require("node:fs"),path=require("node:path"),http=require("node:http");
 const {chromium}=require("playwright"),root=path.resolve(__dirname,"..");
 const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".pdf":"application/pdf",".woff2":"font/woff2"};
 const server=http.createServer((req,res)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
   const file=path.resolve(root,"."+pathname);
   if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error("404");
   res.setHeader("Content-Type",types[path.extname(file)]||"application/octet-stream");fs.createReadStream(file).pipe(res);
  }catch(_){res.writeHead(404);res.end("not found")}
 });
 (async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url="http://127.0.0.1:"+server.address().port+"/index.html";
  const browser=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
  try{
   for(const width of [320,390,1440]){
    const page=await browser.newPage({viewport:{width,height:900},acceptDownloads:true});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(20000);
    await page.goto(url,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0);
    if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
    await page.evaluate(()=>{
     document.getElementById("rulesetModal")?.classList.remove("open");
     resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="戰士");S.classConfirmed=true;S.classLevels={"戰士":1};S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS[0];
     go(2);
    });
    assert.equal(await page.evaluate(()=>serialize().v),10);
    assert.equal(await page.locator("#houseOrderedMethod").isVisible(),false);
    await page.locator("#enableHouseP0").click();
    assert.equal(await page.evaluate(()=>serialize().v),12);
    const methods=await page.locator("#methodTabs button:visible").evaluateAll(btns=>btns.map(b=>({h:b.getBoundingClientRect().height,font:parseFloat(getComputedStyle(b).fontSize)})));
    assert.equal(methods.length,5,"opt-in shows all five methods");
    assert(methods.every(m=>m.h>=44&&m.font>=15),"accessible house method controls "+width+" "+JSON.stringify(methods));
    await page.locator("#houseOrderedMethod").click();
    await page.locator("#houseRollGroups").click();
    const groups=await page.evaluate(()=>JSON.parse(JSON.stringify(S.houseP0.groups)));
    assert.equal(groups.length,2);assert(groups.every(g=>g.length===6));
    assert.equal(await page.locator("#houseRollGroups").count(),0);
    await page.locator('[data-house-group="1"]').click();
    const picked=groups[1].map(r=>r.value);
    assert.deepEqual(await page.evaluate(()=>ABILITIES.map(a=>S.base[a.k])),picked);
    assert.equal(await page.locator("#methodTabs button:enabled").count(),0);
    assert.equal(await page.locator("[data-house-group]:enabled").count(),0);
    await page.evaluate(()=>go(5));
    const compSlots=page.locator("[data-house-feat-slot]");
    assert.equal(await compSlots.count(),await page.evaluate(()=>houseP0Entitlement().compensation));
    const hpWithoutFeat=await page.evaluate(()=>hpTotal());
    const scoreWithoutFeat=await page.evaluate(()=>ABILITIES.map(a=>finalScore(a.k)));
    page.once("dialog",d=>d.accept());
    await page.locator('[data-house-compensation-choice="house-compensation-1"]').selectOption("堅韌");
    await page.locator('[data-house-compensation-confirm="house-compensation-1"]').click();
    assert.equal(await page.evaluate(()=>hpTotal()),hpWithoutFeat+2);
    assert.deepEqual(await page.evaluate(()=>ABILITIES.map(a=>finalScore(a.k))),scoreWithoutFeat);
    assert.equal(await page.evaluate(()=>originFeats().filter(x=>x==="堅韌").length),1);
    assert.equal(await page.evaluate(()=>playStatusSelectedFeats().filter(x=>x.name==="堅韌"&&x.source.includes("創角補償")).length),1);
    assert.equal(await page.locator('[data-house-compensation-choice="house-compensation-1"]').count(),0);
    assert.equal(await page.locator('[data-house-compensation-choice] option[value="堅韌"]').count(),0);
    assert.equal(await page.evaluate(()=>serialize().houseP0.compensation["house-compensation-1"]),"堅韌");
    assert.deepEqual(await page.evaluate(()=>CharacterSheetProjection5R.collect().features.filter(r=>r[0].includes("創角補償"))),await page.evaluate(()=>houseCompensationRows().map(x=>[x.source,canonicalFeatName5R(x.feat)])));
    await page.evaluate(()=>go(2));
    const before=await page.evaluate(()=>serialize());
    assert.equal(before.houseP0.choice,1);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).houseP0.choice),1);
    await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0);
    await page.evaluate(id=>{document.getElementById("rulesetModal")?.classList.remove("open");const saved=JSON.parse(localStorage.getItem(SK.char(id)));if(!saved||!deserialize(saved).ok)throw Error("Reload failed");go(2)},before.id);
    assert.deepEqual(await page.evaluate(()=>S.houseP0.groups),groups);
    assert.deepEqual(await page.evaluate(()=>ABILITIES.map(a=>S.base[a.k])),picked);
    await page.evaluate(()=>go(5));
    for(let i=0;i<3;i++)await page.locator("#lvUp").click();
    assert.equal(await page.evaluate(()=>S.level),4);
    assert.equal(await page.evaluate(()=>houseP0Entitlement().life.length),1);
    assert.equal(await page.locator('[data-house-life-slot="house-life-level-4"]').count(),1);
    assert.equal(await page.evaluate(()=>houseCompensationRows()[0]?.feat),"堅韌");
    assert.equal(await page.evaluate(()=>originFeats().filter(x=>x==="堅韌").length),1);
    assert.equal(await page.evaluate(()=>{const s=serialize();s.houseP0.compensation["house-compensation-99"]="幸運";return deserialize(s).ok}),false);
    const fixed=await page.evaluate(()=>hpTotal());
    assert.equal(await page.evaluate(()=>houseP0PendingHp()),3);
    assert.equal(await page.locator("[data-hm]").count(),0);
    await page.locator('[data-house-hp-fixed="3"]').click();
    assert.equal(await page.evaluate(()=>S.houseP0.hp[3].mode),"fixed");
    assert.equal(await page.locator('[data-house-hp="3"],[data-house-hp-fixed="3"]').count(),0);
    assert.equal(await page.evaluate(()=>hpTotal()),fixed);
    assert.equal(await page.evaluate(()=>houseP0PendingHp()),2);
    await page.evaluate(()=>{window.crypto.getRandomValues=arr=>{arr.fill(9);return arr}});
    await page.locator('[data-house-hp="2"]').click();
    assert.equal(await page.evaluate(()=>S.houseP0.hp[2].roll.first[0]),10);
    assert.equal(await page.evaluate(()=>hpTotal()),fixed+5);
    assert.equal(await page.locator('[data-house-hp="2"]').count(),0);
    assert.equal(await page.locator('[data-house-hp-fixed="2"]').count(),0);
    await page.locator('[data-house-hp-fixed="4"]').click();
    assert.equal(await page.evaluate(()=>houseP0PendingHp()),0);
    await page.locator("#lvDown").click();await page.locator("#lvUp").click();
    assert.equal(await page.locator('[data-house-hp="4"],[data-house-hp-fixed="4"]').count(),0);
    assert.equal(await page.evaluate(()=>hpTotal()),fixed+5);
    const save=await page.evaluate(()=>{saveCurrent(true);return serialize()});
    const savedHp=await page.evaluate(()=>hpTotal());
    await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0);
    await page.evaluate(id=>{document.getElementById("rulesetModal")?.classList.remove("open");if(!deserialize(JSON.parse(localStorage.getItem(SK.char(id)))).ok)throw Error("HP reload failed");go(5)},save.id);
    assert.equal(await page.evaluate(()=>hpTotal()),savedHp);
    assert.equal(await page.locator('[data-house-hp="2"]').count(),0);
    assert.equal(await page.evaluate(()=>document.getElementById("shHP").textContent),String(savedHp));
    assert.deepEqual(await page.evaluate(()=>serialize().houseP0),save.houseP0);
    assert.equal(await page.evaluate(()=>houseP0PendingHp()),0);
    assert.equal(await page.locator('[data-house-hp="3"],[data-house-hp-fixed="3"]').count(),0);
    if(width===390){
     const PDFLib=require("../assets/vendor/pdf-lib.min.js");
     const downloadPromise=page.waitForEvent("download",{timeout:90000});
     await page.evaluate(async()=>{await exportOfficialCharacterSheet()});
     const dl=await downloadPromise;
     const doc=await PDFLib.PDFDocument.load(fs.readFileSync(await dl.path()));
     assert.equal(doc.getForm().getTextField("max").getText(),String(savedHp));
     console.log("PASS actual PDF max HP "+savedHp);
    }
    await page.evaluate(()=>{S.gear.weapons=["刺劍"];go(11)});
    const crit=page.locator('[data-ps-action-weapon] button[data-sd-label$="房規重擊（基礎骰）"]');
    assert.equal(await crit.count(),1);
    const expected=await page.evaluate(()=>{const w=weaponLine("刺劍");return 8+w.ab});
    assert.equal(await crit.getAttribute("data-sd-expr"),"1d8"+(expected>=0?"+":"")+expected);
    await page.evaluate(()=>{window.crypto.getRandomValues=buf=>{buf.fill(2);return buf}});
    await crit.click();
    assert.equal(await page.locator(".sd-history .sd-result").first().locator("b").innerText(),String(3+expected));
    await page.locator("[data-sd-close]").click();
    await page.locator("[data-house-judge] summary").click();
    const judge=page.locator("form[data-house-d20]");
    await judge.locator('[name="modifier"]').fill("10");
    await judge.locator('[name="dc"]').fill("15");
    await judge.locator('[name="flank"]').check();
    await judge.locator('[name="legal"]').check();
    await judge.locator('button[type="submit"]').click();
    assert.match(await judge.locator("[data-house-outcome]").innerText(),/自然 3.*總值 15.*命中.*夾擊/);
    await page.locator("[data-sd-close]").click();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"house judgement mobile overflow");
    // Actual checkout, canonical gift, real self-use, persisted one-step undo.
    let promptReply="";page.on("dialog",d=>d.type()==="prompt"?d.accept(promptReply):d.accept());
    const pid="potion-of-healing|xdmg",key="magic:"+pid;
    await page.evaluate(id=>{
     S.gear.gold={pp:0,gp:200,sp:0,cp:0};
     const shop=ShopStores5R.create({town:"QA",name:"QA 補給商人",tier:"city"});
     if(!shop.ok||!ShopStores5R.setItem(shop.id,"magic:"+id,1,50,shopCatalog()).ok)throw Error("potion stock fixture");
     if(!MagicItemImport5R.add(S,id).ok)throw Error("gift import failed");
     S.play.hp=1;shopFilter.q="Potion of Healing";shopFilter.cat="魔法物品";shopFilter.tier="city";go(10);
    },pid);
    await page.locator('[data-buy="'+key+'"]').click();
    assert.deepEqual(await page.evaluate(id=>[moneyCp(),S.gear.purchases["magic:"+id],S.gear.magicItems.find(x=>x.id===id).qty],pid),[15000,1,2]);
    const setPlaced=()=>page.evaluate(id=>{
     if(!S.gear.magicItems.some(x=>x.id==="bag-of-holding|xdmg")&&!MagicItemImport5R.add(S,"bag-of-holding|xdmg").ok)throw Error("bag setup failed");
     const placed=MagicItemImport5R.setCopyDetails(S,id,1,{bagIndex:0,volumeFt3:.1,weightLb:.5,notes:"保留這瓶"});
     if(!placed.ok)throw Error(placed.message);
     if(!saveCurrent(true))throw Error("fixture save");
     go(11);
    },pid);
    const bagCopy=()=>page.evaluate(id=>{const x=MagicItemImport5R.copyDetails(S,id,0);return [x?.bagIndex,x?.notes]},pid);
    await setPlaced();
    const potions=page.locator("[data-house-potions]");
    assert.match(await potions.locator('[data-potion-mode="action"]').first().textContent(),/主要動作.*房規/);
    assert.equal(await potions.locator("[data-potion-mode]").count(),2);
    assert.equal(await potions.locator('[data-potion-mode="out-of-combat"]').count(),0);
    const potionShortcut=page.locator('#psActions [data-ps-jump="psQuickPotions"]');
    assert.equal(await potionShortcut.count(),1);
    const beforeShortcut=await page.evaluate(()=>JSON.stringify([S.gear,S.play]));
    await potionShortcut.click();
    assert(await potions.evaluate(el=>el.open),"shortcut opens original potion panel");
    assert.equal(await page.evaluate(()=>JSON.stringify([S.gear,S.play])),beforeShortcut,"shortcut does not consume a potion");
    assert.equal(await potions.count(),1);
    const use=async mode=>{if(!await potions.evaluate(el=>el.open))await potions.locator("summary").click();await potions.locator('[data-ps-key="'+pid+'"][data-potion-mode="'+mode+'"]').click()};
    const status=()=>page.evaluate(id=>[S.play.hp,S.gear.magicItems.find(x=>x.id===id)?.qty||0,S.gear.purchases["magic:"+id]||0,S.gear.shopLedger.filter(x=>x.id==="magic:"+id).length,moneyCp()],pid);
    await page.evaluate(()=>{window.crypto.getRandomValues=buf=>{buf.fill(2);return buf}});
    await use("action");
    assert.deepEqual(await status(),[9,1,0,0,15000]);
    const potionSaved=await page.evaluate(()=>{if(!saveCurrent(true))throw Error("save failed");return S.id});
    await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0);
    await page.evaluate(id=>{document.getElementById("rulesetModal")?.classList.remove("open");if(!deserialize(JSON.parse(localStorage.getItem(SK.char(id)))).ok)throw Error("potion reload failed");go(11)},potionSaved);
    assert.deepEqual(await status(),[9,1,0,0,15000]);
    assert.deepEqual(await bagCopy(),[0,"保留這瓶"]);
    assert.match(await potions.textContent(),/先從次元袋取出一瓶/);
    assert(await potions.locator('[data-potion-mode="action"]').isDisabled(),"all bagged copies blocked");
    assert(await page.locator('[data-ps-action="undo"]').isEnabled(),"persisted inventory undo must be available");
    await page.locator('[data-ps-action="undo"]').click();
    assert.deepEqual(await status(),[1,2,1,1,15000]);
    assert.deepEqual(await page.evaluate(id=>[0,1].map(n=>MagicItemImport5R.copyDetails(S,id,n).bagIndex),pid),[null,0]);
    assert.equal(await page.evaluate(()=>PlayStatusUndo5R.available(S,hpTotal())),null);
    await page.evaluate(()=>{window.crypto.getRandomValues=buf=>{buf.fill(2);return buf}});
    await use("bonus");
    assert.deepEqual(await status(),[9,1,0,0,15000]);
    assert.equal(await page.locator(".sd-history .sd-result").first().locator("b").innerText(),"8");
    await page.locator("[data-sd-close]").click();
    await page.evaluate(()=>go(10));
    assert.equal(await page.locator('[data-refund="'+key+'"]').count(),0);
    await page.evaluate(id=>refundShopItem("magic:"+id),pid);
    assert.deepEqual(await status(),[9,1,0,0,15000]);
    await page.evaluate(()=>{S.play.hp=0;go(11)});
    await potions.locator("summary").click();
    assert(await potions.locator('[data-potion-mode="bonus"]').isDisabled());
    assert.equal(await page.evaluate(id=>MagicItemImport5R.consumeHealingPotion(S,{id,mode:"action",eligible:true,maxHp:hpTotal()}).ok,pid),false);
    assert.deepEqual(await status(),[0,1,0,0,15000]);
    await page.evaluate(id=>{
     const moved=MagicItemImport5R.setCopyDetails(S,id,0,{bagIndex:null,volumeFt3:.1,weightLb:.5,notes:"取出這瓶"});
     if(!moved.ok)throw Error(moved.message);
     S.play.hp=hpTotal()-1;go(11);
    },pid);
    await use("bonus");
    assert.deepEqual(await status(),[savedHp,0,0,0,15000]);
    assert.equal(await potions.count(),0);
    await page.locator('[data-ps-action="undo"]').click();
    assert.deepEqual(await status(),[savedHp-1,1,0,0,15000]);
    console.log("PASS loose copy consumed, stored copy preserved, bagged-only blocked, Undo restores both "+width+"px");
    // Legacy outside-combat callers roll all four canonical formulas normally.
    const outsideRolls=await page.evaluate(()=>{
     return ["potion-of-healing|xdmg","potion-of-greater-healing|xdmg","potion-of-superior-healing|xdmg","potion-of-supreme-healing|xdmg"].map(id=>{
      const draft={...S,gear:{magicItems:[],purchases:{},shopLedger:[]},play:{hp:1}};
      if(!MagicItemImport5R.add(draft,id).ok)throw Error("missing catalog");
      const r=MagicItemImport5R.consumeHealingPotion(draft,{id,mode:"out-of-combat",eligible:true,maxHp:100},{rng:()=>1});
      return [r.ok,r.rawHealing,draft.play.hp,draft.gear.magicItems.length];
     });
    });
    assert.deepEqual(outsideRolls,[[true,4,5,0],[true,8,9,0],[true,16,17,0],[true,30,31,0]]);
    const rolledAction=await page.evaluate(()=>{
      return ["potion-of-healing|xdmg","potion-of-greater-healing|xdmg","potion-of-superior-healing|xdmg","potion-of-supreme-healing|xdmg"].map(id=>{
       const draft={...S,gear:{magicItems:[],purchases:{},shopLedger:[]},play:{hp:1}};
       if(!MagicItemImport5R.add(draft,id).ok)throw Error("missing catalog");
       const r=MagicItemImport5R.consumeHealingPotion(draft,{id,mode:"action",eligible:true,maxHp:100},{rng:()=>1});
       return [r.ok,r.rawHealing,r.maximum,r.receipt?.total,draft.play.hp,draft.gear.magicItems.length];
      });
    });
    assert.deepEqual(rolledAction,[[true,4,false,4,5,0],[true,8,false,8,9,0],[true,16,false,16,17,0],[true,30,false,30,31,0]]);
    console.log("PASS action potion clearly marked house rule, rolls instead of maximum, paid receipt retired, undo, all four tiers "+width+"px");
    // Two distinct copies of the same rank: failure locks only the attempted
    // copy; ordinary remove and stale undo cannot clear its cooldown.
    const scrollId="spell-scroll-level-1|xdmg";
    const scrolls=page.locator("[data-house-scrolls]");
    await page.evaluate(id=>{
     S.play.hp=hpTotal();
     if(!MagicItemImport5R.add(S,id).ok||!MagicItemImport5R.add(S,id).ok)throw Error("scroll fixture");
     go(11);
    },scrollId);
    promptReply="Magic Missile";
    const scrollShortcut=page.locator('#psActions [data-ps-jump="psQuickScrolls"]');
    assert.equal(await scrollShortcut.count(),1);
    const beforeScrollJump=await page.evaluate(()=>JSON.stringify([S.gear,S.play]));
    await scrollShortcut.click();
    assert(await scrolls.evaluate(el=>el.open),"shortcut opens original scroll panel");
    assert.equal(await page.evaluate(()=>JSON.stringify([S.gear,S.play])),beforeScrollJump);
    const useScroll=async(index,action,face)=>{
     await page.evaluate(n=>{window.crypto.getRandomValues=buf=>{buf.fill(n-1);return buf}},face);
     if(!await scrolls.evaluate(el=>el.open))await scrolls.locator("summary").click();
     await scrolls.locator('[data-ps-action="'+action+'"][data-scroll-index="'+index+'"]').click();
    };
    // Force a normal failure on the retained disadvantage die (not a N1).
    await useScroll(0,"house-scroll",2);
    const locked=await page.evaluate(id=>MagicItemImport5R.scrollRecord(S,id,0),scrollId);
    assert.equal(locked.locked,true);
    assert.equal(await page.locator(".sd-history .sd-result").first().locator("small").innerText().then(x=>x.includes("2d20kl1")),true);
    await page.locator("[data-sd-close]").click();
    const noRetry=await page.evaluate(id=>{
     let rolls=0;
     const r=MagicItemImport5R.attemptScroll(S,{id,index:0,spell:MagicItemImport5R.scrollRecord(S,id,0).spell,eligible:true,hasSpellcasting:false,arcanaModifier:20},{rollReceipt:()=>{rolls++;return {total:20}}});
     return [r.ok,rolls,S.gear.magicItems.find(x=>x.id===id).qty,!!S.play.undo];
    },scrollId);
    assert.deepEqual(noRetry,[false,0,2,false]);
    // A natural 1 destroys the second copy, preserving the first copy's ID.
    await useScroll(1,"house-scroll",1);
    await page.locator("[data-sd-close]").click();
    assert.equal(await page.evaluate(id=>S.gear.magicItems.find(x=>x.id===id).qty,scrollId),1);
    assert.deepEqual(await page.evaluate(id=>MagicItemImport5R.scrollRecord(S,id,0),scrollId),locked);
    assert.equal(await page.evaluate(id=>MagicItemImport5R.remove(S,id),scrollId),false);
    const scrollSaved=await page.evaluate(()=>{if(!saveCurrent(true))throw Error("save failed");return S.id});
    await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0);
    await page.evaluate(id=>{document.getElementById("rulesetModal")?.classList.remove("open");if(!deserialize(JSON.parse(localStorage.getItem(SK.char(id)))).ok)throw Error("scroll reload failed");go(11)},scrollSaved);
    assert.deepEqual(await page.evaluate(id=>MagicItemImport5R.scrollRecord(S,id,0),scrollId),locked);
    assert.equal(await page.evaluate(id=>MagicItemImport5R.unlockScroll(S,{id,index:0,event:"",confirmed:true}).ok,scrollId),false);
    promptReply="QA DM 核定長休 1";
    await useScroll(0,"house-scroll-unlock",20);
    const unlocked=await page.evaluate(id=>MagicItemImport5R.scrollRecord(S,id,0),scrollId);
    assert.equal(unlocked.uid,locked.uid);assert.equal(unlocked.locked,false);
    assert.equal(unlocked.lastUnlock,promptReply);
    await useScroll(0,"house-scroll",20);
    await page.locator("[data-sd-close]").click();
    assert.equal(await page.evaluate(id=>S.gear.magicItems.some(x=>x.id===id),scrollId),false);
    assert.equal(await scrolls.count(),0);
    assert.equal(await page.evaluate(()=>PlayStatusUndo5R.available(S,hpTotal())),null);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"scroll controls overflow");
    console.log("PASS actual scroll per-copy lock, no reroll, natural1 destroys other copy, persisted ID, DM unlock, natural20 consumes "+width+"px");


    assert.equal(await page.evaluate(()=>hpTotal()),savedHp);
    await page.evaluate(()=>go(5));
    const missingProfile=await page.evaluate(()=>{const x=serialize();delete x.houseP0;x.method="custom";return deserialize(x).ok});
    assert.equal(missingProfile,false);
    const forgedLegacyHp=await page.evaluate(()=>{const x=serialize();x.hpRolls={3:10};return deserialize(x).ok});
    assert.equal(forgedLegacyHp,false);
    const reject=await page.evaluate(()=>{const x=serialize();x.base.str++;return deserialize(x).ok});
    assert.equal(reject,false);
    assert.equal(await page.evaluate(()=>hpTotal()),savedHp);
    const invalidHp=await page.evaluate(()=>{const x=serialize();x.houseP0.hp[2].roll.first=[1];return deserialize(x).ok});
    assert.equal(invalidHp,false);
    const clean=await page.evaluate(()=>{const x=serialize();delete x.houseP0;x.v=10;x.method="custom";x.id="qa-standard";x.hpMode="avg";const r=deserialize(x);return [r.ok,houseP0Enabled(),serialize().v,hpTotal()]});
    assert.deepEqual(clean,[true,false,10,fixed-2*4]);
    await page.evaluate(()=>{S.gear.weapons=["刺劍"];go(11)});
    assert.equal(await page.locator('[data-ps-action-weapon] button[data-sd-label$="房規重擊（基礎骰）"]').count(),0);
    const officialCrit=page.locator('[data-ps-action-weapon] button[data-sd-label$="重擊"]');
    assert.equal(await officialCrit.count(),1);
    assert.match(await officialCrit.getAttribute("data-sd-expr"),/^2d8(?:[+-]\d+)?$/);
    assert.equal(await page.locator("[data-house-judge]").count(),0);
    // Fresh synthetic caster fixture, then actual creator opt-in and play controls.
    await page.evaluate(()=>{
     resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="法師");S.classConfirmed=true;S.classLevels={"法師":1};S.sp=SPECIES[0];S.bg=BACKGROUNDS[0];renderMethod();go(2);
    });
    await page.locator("#enableHouseP0").click();
    const spellNames=await page.evaluate(()=>{
     ABILITIES.forEach(a=>S.base[a.k]=12);S.base.int=15;
     const fire=SPELLS.find(x=>x.eng==="Fire Bolt"),witch=SPELLS.find(x=>x.eng==="Witch Bolt");
     S.cantrips=new Set([fire.n]);S.prepared=new Set([witch.n]);go(11);return [fire.n,witch.n];
    });
    const fire=page.locator("[data-ps-action-spell]").filter({hasText:spellNames[0]}).first();
    await fire.locator("summary").click();
    const fireCrit=fire.locator('button[data-sd-label$="房規重擊（基礎骰）"]');
    assert.equal(await fireCrit.getAttribute("data-sd-expr"),"1d10+10");
    await page.evaluate(()=>{window.crypto.getRandomValues=buf=>{buf.fill(2);return buf}});
    await fireCrit.click();
    assert.equal(await page.locator(".sd-history .sd-result").first().locator("b").innerText(),"13");
    await page.locator("[data-sd-close]").click();
    const witch=page.locator("[data-ps-action-spell]").filter({hasText:spellNames[1]}).first();
    await witch.locator("summary").click();
    assert.equal(await witch.locator('button[data-sd-label$="房規重擊（基礎骰）"]').count(),1);
    assert.equal(await witch.locator('button[data-sd-label$="房規重擊（基礎骰）"]').getAttribute("data-sd-expr"),"2d12+24");
    console.log("PASS actual caster spell crit and contextual D20 "+width+"px");
    assert.deepEqual(errors,[]);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"mobile overflow");
    console.log("PASS house creator browser "+width+"px: opt-in, ordered whole-group, real save/reload, HP d10+1, entitlement, malformed save rejection, official fallback");
    await page.close();
   }
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
 })().catch(e=>{console.error(e.stack||e);server.close();process.exitCode=1});
}
