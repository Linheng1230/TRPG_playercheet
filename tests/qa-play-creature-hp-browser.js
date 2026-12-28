"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path"),fs=require("node:fs"),{createHash}=require("node:crypto"),{pathToFileURL}=require("node:url");
// Exhaustive eligible-reference parity gate: part of existing PR / Pages / published QA.
// Compare independently rendered sheet and play DOM, not just the shared function output.
async function checkAllCreatureProjections(page){
 const result=await page.evaluate(()=>{
  const all=window.ZIZI_5R_CREATURES, ci=window.CreatureImport5R, ps=window.PlayStatusCreatures5R, wf=window.WarlockFamiliar, shop=window.ShopGearLink5R;
  const counts={wildShape:0,mount:0,summon:0,familiar:0,chain:0,companion:0,ownedMount:0,negative:0,defenseParity:0,defenseNegative:0};
  const parse=html=>{const el=document.createElement("template");el.innerHTML=html;return el.content};
  const selector=".ci-stat-grid,.ci-defense,.ci-abilities,.ci-rules,.ci-companion-actual,.ci-material,.ci-summon-config,.ci-summon-attacks,.ci-note";
  const content=(el,sel=selector)=>[...el.children].filter(x=>x.matches(sel)).map(x=>x.outerHTML).join("");
  const same=(a,b,key)=>{if(!a||!b||a!==b)throw Error("Creature parity missing or divergent: "+key)};
  const fresh=(cls="戰士",level=20)=>({...S,cls:CLASSES.find(c=>c.n===cls),ruleset:"2024",level,classLevels:{[cls]:level},sub:null,classChoices2024:{},creatureLibrary:{wildShape:[],mounts:[],summons:[]},familiar:null,gear:{purchases:{},weapons:[]},play:{}});
  function verify(kind,x,s,spell=""){
   const f=parse(ci.render(s)).querySelector(".ci-card");
   const p=parse(ps.render(s)).querySelector(".psc-card");
   if(f?.dataset.ciId!==x.id||p?.dataset.pscId!==x.id||p.dataset.pscKind!==kind)throw Error("identity mismatch "+kind+" "+x.id);
   const shared=p.querySelector(".psc-shared-stats");
   same(content(f),shared?.innerHTML,kind+" "+x.id+" "+spell);
   if(!shared.querySelector(".ci-abilities"))throw Error("six attributes missing "+x.id);
   // Defense rows are new shared content, not card-only controls. Preserve exact parity
   // and explicitly prove the gate rejects a missing defense block.
   if(f.querySelector(".ci-defense")){
    same(f.querySelector(".ci-defense").outerHTML,shared.querySelector(".ci-defense")?.outerHTML,"defense "+kind+" "+x.id);
    counts.defenseParity++;
    if(counts.defenseNegative===0){
     const broken=shared.cloneNode(true);broken.querySelector(".ci-defense").remove();
     let rejected=false;try{same(content(f),broken.innerHTML,"defense mutation");}catch{rejected=true;}
     if(!rejected)throw Error("parity gate accepted omitted defenses");
     counts.defenseNegative++;
    }
   }
   if(counts.negative===0){
    const broken=shared.cloneNode(true);broken.querySelector(".ci-abilities").remove();
    let rejected=false;try{same(content(f),broken.innerHTML,"mutation");}catch{rejected=true;}
    if(!rejected)throw Error("parity gate accepted omitted attributes");
    counts.negative++;
   }
   counts[kind]++;
  }
  const druid=fresh("德魯伊");
  druid.sub=PROG_2024["德魯伊"].subs.findIndex(x=>x.n==="月亮結社");
  for(const x of all){
   if(ci.wildEligible(druid,x)){const s={...druid,creatureLibrary:{wildShape:[x.id],mounts:[],summons:[]}};verify("wildShape",x,s);}
   if(prMountKind(x)){const s=fresh();s.creatureLibrary.mounts=[x.id];verify("mount",x,s);}
   for(const spell of ci.summonSpellNames(x)){const s=fresh();s.creatureLibrary.summons=[{creatureId:x.id,spell}];verify("summon",x,s,spell);}
  }
  function familiar(x,s,key){
   s.familiar={creatureId:x.id,spirit:"fey",status:"present",notes:""};
   const f=parse(wf.render(s)).querySelector(".wf-selected");
   const p=parse(ps.render(s)).querySelector(".psc-card[data-psc-kind=familiar] .psc-shared-stats");
   same(content(f,".wf-stats,.wf-attributes,.wf-note,.wf-rule,.wf-ruletext"),p?.innerHTML,key+" "+x.id);
   if(p.querySelectorAll(".wf-attributes .wf-item").length!==6)throw Error("familiar attributes "+x.id);
   counts[key]++;
  }
  for(const x of all.filter(x=>wf.eligible(x,false)))familiar(x,fresh("法師"),"familiar");
  const prev={...S};
  try{
   Object.assign(S,fresh("邪術師",5),{invocations:new Set(["鎖鏈之契","鎖鏈大師之資"])});
   if(!wf.permission(S)||!wf.hasInvestment(S))throw Error("chain fixture invalid");
   for(const x of all.filter(x=>wf.eligible(x,true)&&!wf.eligible(x,false)))familiar(x,S,"chain");
   Object.assign(S,fresh("遊俠",3),{base:{str:10,dex:14,con:14,int:10,wis:18,cha:10}});
   S.sub=PROG_2024["遊俠"].subs.findIndex(x=>x.n==="獸王");
   for(const level of [3,5,11,15,20]){
    S.level=level;S.classLevels={遊俠:level};
    for(const x of all.filter(x=>x.source==="XPHB"&&String(x.summonedByClass||"").startsWith("Ranger"))){
     S.classChoices2024={遊俠:{primalBeast:window.ZIZI_5R_CREATURES_ZH[x.id].nameZh}};
     verify("companion",x,S);
    }
   }
  }finally{Object.assign(S,prev)}
  const s=fresh();for(const id of Object.keys(shop.mountNames))s.gear.purchases[id]=2;
  const f=parse(shop.renderMounts(s,false)),p=parse(shop.renderMounts(s,true));
  for(const card of f.querySelectorAll(".sgl-card")){
   const other=[...p.querySelectorAll(".sgl-card")].find(x=>x.dataset.pscId===card.dataset.pscId);
   same(content(card.querySelector(".sgl-body")),content(other.querySelector(".sgl-body")),"owned mount "+card.dataset.pscId);
   counts.ownedMount++;
  }
  return {catalog:all.length,counts};
 });
 for(const [key,count] of Object.entries(result.counts))assert(count>0,"empty parity category "+key);
 assert.equal(result.counts.ownedMount,16);
 assert.equal(result.counts.companion,15);
 console.log("PASS exhaustive creature projection "+JSON.stringify(result));
}
// Use the same visible import and navigation path as an actual player.
async function checkSteedPlayerPath(browser,width){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 try{
  const url=process.env.QA_URL||pathToFileURL(path.join(__dirname,"../index.html")).href;
  await page.goto(url,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.PlayStatusCreatures5R&&window.CreatureImport5R);
  await require("./enter-expert-creator.cjs")(page);
  const save=JSON.parse(fs.readFileSync(path.join(__dirname,"fixtures","legacy-wizard.json"),"utf8")).save;
  const marker="QA_STEED_"+width+"_"+Date.now();
  save.id=marker;save.meta={...(save.meta||{}),name:marker};
  save.creatureLibrary={wildShape:[],mounts:[],summons:[]};
  await page.locator("#fileInput").setInputFiles({name:marker+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(save),"utf8")});
  // FileReader and handleImport are asynchronous; use the imported character, not a fresh default.
  await page.waitForFunction(({marker,cls})=>document.getElementById("fName")?.value===marker&&S.cls?.n===cls&&S.ruleset==="2024"&&!!S.id,{marker,cls:save.cls});
  const nav=label=>page.locator("#stepNav .nav-primary button").filter({hasText:label});
  await nav("跑團狀態").click();
  await page.locator('#psCreatures [data-ps-action="creatureImport"]').click();
  const add=page.locator('[data-ci-import="summon"][data-ci-id="otherworldly-steed|xphb"][data-ci-spell="Find Steed"]');
  const source=add.locator("xpath=ancestor::details[1]");
  await source.locator(":scope > summary").click();
  await add.click();
  const sheet=page.locator('#ciSheet .ci-card[data-ci-kind="summon"][data-ci-id="otherworldly-steed|xphb"]');
  await sheet.locator(":scope > summary").click();
  const cardContent=await sheet.evaluate(el=>[...el.children].filter(x=>x.matches(".ci-stat-grid,.ci-defense,.ci-abilities,.ci-rules,.ci-material,.ci-summon-config,.ci-summon-attacks,.ci-note")).map(x=>x.textContent).join(""));
  assert.equal(await sheet.locator(".ci-abilities > span").count(),6);
  await nav("跑團狀態").click();
  const steed=page.locator('#psCreatures .psc-card[data-psc-kind="summon"][data-psc-id="otherworldly-steed|xphb"]');
  const shared=steed.locator(".psc-shared-stats");
  assert.equal(await shared.textContent(),cardContent,"all steed stats and rules identical on actual player path");
  assert.equal(await shared.locator(".ci-abilities > span").count(),6);
  assert.equal(await shared.locator(".ci-stat-grid").count(),1,"no duplicate creature stats");
  const actions=shared.locator("details.ci-rules").filter({has:page.locator("summary").filter({hasText:/^動作/})});
  await actions.locator(":scope > summary").click();
  assert(await actions.locator(".ci-rule p").first().isVisible(),"full action rule reachable in play");
  await steed.locator("[data-psc-max]").fill("25");
  await steed.locator('[data-psc-op="max"]').click();
  assert.match(await steed.locator(".psc-hp-label").innerText(),/25 \/ 25/);
  await steed.locator("[data-psc-amount]").fill("7");
  await steed.locator('[data-psc-op="damage"]').click();
  assert.match(await steed.locator(".psc-hp-label").innerText(),/18 \/ 25/);
  await steed.locator("[data-psc-amount]").fill("2");
  await steed.locator('[data-psc-op="heal"]').click();
  assert.match(await steed.locator(".psc-hp-label").innerText(),/20 \/ 25/);
  await steed.locator('[data-ps-action="creature"]').click();
  assert(await sheet.isVisible());
  assert.equal(await sheet.getAttribute("open"),"");
  await page.waitForTimeout(1300);
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForTimeout(350);
  if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
  await nav("跑團狀態").click();
  assert.match(await steed.locator(".psc-hp-label").innerText(),/20 \/ 25/);
  assert.equal(await shared.textContent(),cardContent);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  assert.deepEqual(errors,[]);
  if(process.env.QA_SCREENSHOT_DIR){fs.mkdirSync(process.env.QA_SCREENSHOT_DIR,{recursive:true});await steed.screenshot({path:path.join(process.env.QA_SCREENSHOT_DIR,"steed-player-path-"+width+".png")});}
  console.log("PASS visible Find Steed import, sheet parity, HP, navigation and reload "+width+"px");
 }finally{await page.close();}
}
async function checkWildShapePlayerPath(browser,width){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 try{
  await page.goto(process.env.QA_URL||pathToFileURL(path.join(__dirname,"../index.html")).href,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.PlayStatusCreatures5R&&window.CreatureImport5R&&typeof go==="function");
  await require("./enter-expert-creator.cjs")(page);
  const wolf="wolf|xmm";
  await page.evaluate(()=>{
   S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="德魯伊");S.level=3;S.classLevels={德魯伊:3};
   S.sub=PROG_2024["德魯伊"].subs.findIndex(x=>x.n==="月亮結社");S.classSubs={};
   S.base={str:10,dex:12,con:14,int:10,wis:16,cha:10};S.bg=null;S.sp=null;S.asi={};S.asiByClass={};S.creatureLibrary={wildShape:[],mounts:[],summons:[]};S.familiar=null;
   document.getElementById("fName").value="QA Moon Druid";go(11);
  });
  await page.locator('#psCreatures [data-ps-action="creatureImport"]').click();
  const add=page.locator('[data-ci-import="wildShape"][data-ci-id="'+wolf+'"]').first();
  await add.click();
  const sheet=page.locator('#ciSheet .ci-card[data-ci-kind="wildShape"][data-ci-id="'+wolf+'"]');
  if(!(await sheet.evaluate(el=>el.open)))await sheet.locator(":scope > summary").click();
  const summary=sheet.locator("[data-ci-wild-reference]");
  const actual=await page.evaluate(()=>({wis:finalScore("wis"),id:S.id}));
  assert.equal(actual.wis,16);assert(actual.id);
  assert.match(await summary.innerText(),/獸形 AC：16/);
  assert.match(await summary.innerText(),/臨時 HP：9/);
  await page.locator("#stepNav .nav-primary button").filter({hasText:"跑團狀態"}).click();
  const card=page.locator('#psCreatures .psc-card[data-psc-kind="wildShape"][data-psc-id="'+wolf+'"]');
  assert.equal(await card.locator("[data-ci-wild-reference]").textContent(),await summary.textContent());
  assert.equal(await card.locator("[data-psc-op]").count(),0);
  const identity=await page.evaluate(()=>({id:S.id,ref:serialize().creatureLibrary.wildShape,oldHP:S.play.hp,oldTHP:S.play.thp}));
  assert.equal(identity.id,actual.id);assert(identity.ref.includes(wolf));
  assert.match(await page.evaluate(()=>classResources().find(x=>x.k==="ws").effect),/三倍德魯伊等級/);
  const health=await page.evaluate(()=>{S.play.thp=9;go(11);return {hp:S.play.hp,thp:S.play.thp,old:JSON.stringify(S.play.creatureHp||{})};});
  await page.locator('#playStatusBody [data-ps-action="damage1"]').click();
  const after=await page.evaluate(()=>({hp:S.play.hp,thp:S.play.thp,old:JSON.stringify(S.play.creatureHp||{})}));
  assert.deepEqual(after,{...health,thp:8},"original damage action consumes real player THP, without a second pool");
  await page.evaluate(()=>{S.sub=null;S.level=4;S.classLevels={德魯伊:4};go(11);});
  assert.doesNotMatch(await page.evaluate(()=>classResources().find(x=>x.k==="ws").effect),/三倍/);
  assert.match(await card.locator("[data-ci-wild-reference]").innerText(),/獸形 AC：12/);
  assert.match(await card.locator("[data-ci-wild-reference]").innerText(),/臨時 HP：4/);
  assert.equal(await card.locator("[data-psc-op]").count(),0);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  assert.deepEqual(errors,[]);
  console.log("PASS actual Moon/normal wolf import and card AC/THP, no duplicate pool "+width+"px");
 }finally{await page.close();}
}
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CI?{}:{channel:"chrome"})});
 try{
  for(const width of [390,480,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
   let releaseMeta;const metaGate=new Promise(r=>releaseMeta=r);await page.route("**/assets/data/spells-phb-2014.json",async route=>{await metaGate;await route.continue()});
   // Bare directory URLs now intentionally lead to the adventure home.
   // This suite tests the Creator directly, not homepage onboarding.
   const target=new URL(process.env.QA_URL||pathToFileURL(path.join(__dirname,"../index.html")).href);
   if(target.pathname.endsWith("/"))target.pathname+="index.html";
   await page.goto(target.href,{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>window.PlayStatusCreatures5R&&window.ShopGearLink5R&&typeof go==="function");
   const loaded=await page.evaluate(()=>[...document.scripts].map(x=>x.src).filter(Boolean));
   for(const [asset,version] of [["creature-import-5r.js",createHash("sha256").update(fs.readFileSync(path.join(__dirname,"../assets/creature-import-5r.js"),"utf8").replace(/\r\n/g,"\n")).digest("hex").slice(0,16)],["play-status-creatures-5r.js",createHash("sha256").update(fs.readFileSync(path.join(__dirname,"../assets/play-status-creatures-5r.js"),"utf8").replace(/\r\n/g,"\n")).digest("hex").slice(0,16)],["shop-gear-link-5r.js",createHash("sha256").update(fs.readFileSync(path.join(__dirname,"../assets/shop-gear-link-5r.js"),"utf8").replace(/\r\n/g,"\n")).digest("hex").slice(0,16)],["warlock-familiar-5r.js",createHash("sha256").update(fs.readFileSync(path.join(__dirname,"../assets/warlock-familiar-5r.js"),"utf8").replace(/\r\n/g,"\n")).digest("hex").slice(0,16)]]){
    assert(loaded.some(src=>src.includes("/assets/"+asset+"?v="+version)),"Expected versioned creature asset: "+asset);
   }
   await page.locator("#firstVisitModal.open, #rulesetModal.open").first().waitFor({state:"visible"});
   if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
   await page.locator("#rulesetModal.open").waitFor({state:"visible"});await page.locator("#closeRuleset").click();
   const ids=await page.evaluate(()=>{
    const c=window.ZIZI_5R_CREATURES;
    const wild=c.find(x=>x.name==="Cat"&&x.source==="XMM");
    const land=c.find(x=>x.name==="Beast of the Land"&&x.source==="XPHB");
    const summons=c.find(x=>x.name==="Bestial Spirit"&&x.source==="XPHB");
    S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="遊俠");S.level=3;
    S.classLevels={"遊俠":3};S.sub=PROG_2024["遊俠"].subs.findIndex(x=>x.n==="獸王");S.base={str:10,dex:14,con:14,int:10,wis:18,cha:10};
    S.classChoices2024={"遊俠":{primalBeast:(window.ZIZI_5R_CREATURES_ZH[land.id].nameZh)}};
    S.creatureLibrary={wildShape:[wild.id],mounts:[wild.id],summons:[{creatureId:summons.id,spell:"Summon Beast"}]};
    S.play.creatureHp={["wildShape|"+wild.id]:{current:1}}; // historical erroneous reference HP; preserve, do not edit
    S.familiar={creatureId:wild.id,spirit:"fey",status:"present"};
    S.gear=S.gear||{};S.gear.purchases={"mkt:乘用馬":2};
    S.gear.shopMounts=[];
    document.getElementById("fName").value="QA Creature HP";go(11);
    return {land:land.id,wild:wild.id,summon:summons.id};
   });
   await page.evaluate(()=>document.getElementById("rulesetModal")?.classList.remove("open"));
   if(width===390)await checkAllCreatureProjections(page);
   const over=await page.evaluate(()=>({vw:innerWidth,html:document.documentElement.scrollWidth,body:document.body.scrollWidth}));
   assert(over.html<=over.vw+2&&over.body<=over.vw+2,"Creature HP page horizontal overflow "+JSON.stringify(over));
   if(process.env.QA_SCREENSHOT_DIR){fs.mkdirSync(process.env.QA_SCREENSHOT_DIR,{recursive:true});await page.locator("#psCreatures").screenshot({path:path.join(process.env.QA_SCREENSHOT_DIR,"play-creature-hp-"+width+".png")});}
   const companion=page.locator('.psc-card[data-psc-kind="companion"]');
   assert.equal(await companion.count(),1);
   assert(await companion.locator(".ci-damage-type").isVisible(),"固定傷害加值保持可見");
   assert.match(await companion.locator(".ci-damage-type").innerText(),/固定傷害加值 \+2/);
   const formula=companion.locator(".ci-metric").filter({has:page.locator(".ci-damage-type")}).locator(".ci-calc");
   await formula.locator("summary").click();
   assert.match(await formula.innerText(),/固定傷害加值/);
   await formula.locator("summary").click();
   assert.match(await companion.locator(".psc-hp-label").innerText(),/20 \/ 20/);
   await companion.locator("[data-psc-amount]").fill("7");
   if(process.env.QA_URL){
    await page.evaluate(()=>{const original=applySpellMeta14;window.applySpellMeta14=function(data){const result=original(data);window.__qaSpellMeta14Applied=true;return result}});
    // Startup no longer fetches legacy metadata in 2024. Explicitly start a late legacy request to preserve this cross-mode race regression.
    await page.evaluate(()=>{void loadSpellMeta14()});
    releaseMeta();await page.waitForFunction(()=>window.__qaSpellMeta14Applied===true);
   }else releaseMeta();
   assert.equal(await companion.locator("[data-psc-amount]").inputValue(),"7","2014 metadata must not replace a 2024 HP edit");
   await companion.locator('[data-psc-op="damage"]').click();
   assert.match(await companion.locator(".psc-hp-label").innerText(),/13 \/ 20/);
   const familiar=page.locator('.psc-card[data-psc-kind="familiar"]');
   await familiar.locator("[data-psc-current]").fill("0");
   await familiar.locator('[data-psc-op="set"]').click();
   assert.match(await familiar.locator(".psc-hp-label").innerText(),/0 \/ 2/);
   const wildShape=page.locator('.psc-card[data-psc-kind="wildShape"]');
   assert.equal(await wildShape.locator("[data-psc-op]").count(),0,"2024 wild shape is not a separate creature HP pool");
   assert(await page.evaluate(id=>{const before=JSON.stringify(S.play);return !PlayStatusCreatures5R.adjust(S,"wildShape",id,"","damage",1)&&JSON.stringify(S.play)===before;},ids.wild),"direct legacy action must not mutate saved HP");
   const ordinaryMount=page.locator('.psc-card[data-psc-kind="mount"]');
   await ordinaryMount.locator("[data-psc-current]").fill("0");
   await ordinaryMount.locator('[data-psc-op="set"]').click();
   assert.match(await ordinaryMount.locator(".psc-hp-label").innerText(),/0 \/ 2/);
   const summon=page.locator('.psc-card[data-psc-kind="summon"]');
   await summon.locator("[data-psc-max]").fill("35");
   await summon.locator('[data-psc-op="max"]').click();
   assert.match(await summon.locator(".psc-hp-label").innerText(),/35 \/ 35/);
   const mounts=page.locator(".sgl-card[data-psc-kind=ownedMount]");
   assert.equal(await mounts.count(),2);
   await mounts.nth(0).locator(":scope > summary").click();
   assert(await mounts.nth(0).locator(".ci-stat-grid").isVisible(),"owned mount uses full character sheet stat card");
   assert.equal(await mounts.nth(0).locator(".ci-abilities > span").count(),6);
   await mounts.nth(0).locator("[data-psc-amount]").fill("5");
   await mounts.nth(0).locator('[data-psc-op="damage"]').click();
   assert.equal(await mounts.nth(0).getAttribute("open"),"","The purchased mount remains expanded after HP edit");
   const hp=await page.evaluate(()=>JSON.parse(JSON.stringify(S.play.creatureHp)));
   assert.equal(hp["companion|"+ids.land].current,13);
   assert.equal(hp["familiar|"+ids.wild].current,0);
   assert.equal(hp["wildShape|"+ids.wild].current,1);
   assert.equal(hp["mount|"+ids.wild].current,0);
   assert.equal(hp["summon|"+ids.summon+"|Summon Beast"].max,35);
   assert.equal(hp["ownedMount|"+await mounts.nth(0).getAttribute("data-psc-id")].current,8);
   const two=await mounts.evaluateAll(els=>els.map(el=>({id:el.dataset.pscId,hp:el.querySelector(".psc-hp-label")?.textContent})));
   assert.notEqual(two[0].id,two[1].id);assert.notEqual(two[0].hp,two[1].hp);
   const same=await page.evaluate(()=>{const data=serialize();const old=JSON.stringify(S.play.creatureHp);deserialize(data);return JSON.stringify(S.play.creatureHp)===old;});
   assert.equal(same,true);
   const savedId=await page.evaluate(()=>S.id);
   assert(savedId,"Character save ID is required");
   await page.waitForFunction(id=>{
    try{const raw=localStorage.getItem("dnd5r:char:"+id);return !!JSON.parse(raw||"null")?.play?.creatureHp?.["companion|beast-of-the-land|xphb"];}catch{return false}
   },savedId,{timeout:6000});
   await page.reload({waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>typeof loadChar==="function"&&!!window.PlayStatusCreatures5R);
   await page.evaluate(id=>{loadChar(id);go(11);document.getElementById("rulesetModal")?.classList.remove("open");},savedId);
   const persisted=await page.evaluate(()=>JSON.parse(JSON.stringify(S.play.creatureHp)));
   assert.equal(persisted["companion|"+ids.land].current,13);
   assert.equal(persisted["familiar|"+ids.wild].current,0);
   assert.equal(persisted["wildShape|"+ids.wild].current,1);
   assert.equal(persisted["mount|"+ids.wild].current,0);
   assert.equal(persisted["summon|"+ids.summon+"|Summon Beast"].max,35);
   assert.deepEqual(errors,[]);
   console.log("PASS browser "+width+"px: actions, same-shape independent mounts, save roundtrip");
   await page.close();
   if(width!==480){await checkSteedPlayerPath(browser,width);await checkWildShapePlayerPath(browser,width);}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
