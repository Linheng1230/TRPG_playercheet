"use strict";
const receiptId=require("./qa-profession-receipt-assert.cjs");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
try{for(const width of process.env.QA_SCRIBE_WIDTH?[Number(process.env.QA_SCRIBE_WIDTH)]:[390,1440]){
 const c=await b.newContext({viewport:{width,height:900}}),p=await c.newPage(),errors=[],dialogs=[];p.on("pageerror",e=>errors.push(e.message));let decline=false;p.on("dialog",d=>{dialogs.push(d.message());if(decline){decline=false;return d.dismiss()}return d.accept()});p.setDefaultTimeout(30000);await p.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof serialize==="function"&&!!window.HouseRulesP0);
 await p.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="\u6cd5\u5e2b");S.classConfirmed=true;S.classLevels={"\u6cd5\u5e2b":20};S.level=20;S.sp=SPECIES.find(x=>x.n==="\u4eba\u985e")||SPECIES[0];S.bg=BACKGROUNDS.find(b=>b.n==="\u5de5\u5320");for(const a of ABILITIES)S.base[a.k]=16;S.gear.gold={gp:100000,cp:0};S.gear.items="";S.cantrips=new Set();S.spellbook=new Set();S.prepared=new Set();S.skills=new Set(["\u5967\u79d8"]);if(!saveCurrent(true))throw Error("wizard fixture")});
 const core=[["find-familiar",1,8,"initial","priced",1000,true],["identify",1,8,"initial","priced",10000,false],["gentle-repose",2,24,"intermediate","coins",2,true],["summon-beast",2,24,"intermediate","priced",20000,false],["summon-undead",3,40,"intermediate","priced",30000,false]],alias=[["heroes-feast",6,320,"advanced","priced",100000,true],["mordenkainens-magnificent-mansion",7,400,"advanced","priced",1500,false],["mordenkainens-sword",7,400,"advanced","priced",25000,false],["summon-aberration",4,80,"advanced","priced",40000,false],["tashas-bubbling-cauldron",6,320,"advanced","priced",50000,false]],precise=[["summon-construct",4,80,"advanced","priced",40000,false],["summon-celestial",5,200,"advanced","priced",50000,false]];
 const part=process.env.QA_SCRIBE_PART,spellList=["multi","physical","likeness","focusA","focusB","targetA","targetB"].includes(part)?[]:part==="precise"?precise:part==="core"?core:part==="alias"||process.env.QA_PRICED_ALIAS_ONLY?alias:[...core,...alias,...precise];
 for(const [slug,rank,hours,tier,kind,cp,consumed] of spellList){
  const id=(/^(summon-|tashas-bubbling-cauldron)/.test(slug)?"phb24.scribe.":"srd52.scribe.")+slug,fee="srd52.raw-materials.spell-scroll-"+rank,itemId="spell-scroll-level-"+rank+"|xdmg";
  const req=await p.evaluate(({slug,kind,cp,consumed})=>{loadChar(S.id);const cls=slug==="heroes-feast"||slug==="summon-celestial"?"牧師":slug==="summon-beast"?"德魯伊":"法師";S.cls=CLASSES.find(x=>x.n===cls);S.classLevels={[cls]:20};S.classConfirmed=true;S.spellbook=new Set();S.prepared=new Set();const sp=spells2024ForMode().find(x=>x.identifier===slug);S.spellbook.add(sp.n);S.prepared.add(sp.n);if(kind==="coins")S.gear.gold.cp=0;if(!saveCurrent(true))throw Error("prepared fixture");go(13);const r=SpellMaterial5R.requirement({...sp,comp:SPELL_META[sp.n]?.comp||""});return {key:r.key,label:r.label,costCp:r.costCp,kind:r.kind,consumed:r.consumed}},{slug,kind,cp,consumed});
  assert.deepEqual([req.kind,req.costCp,req.consumed],[kind,cp,consumed]);
  const legacyKey=slug==="summon-construct"?"mat:上鎖的盒子":slug==="summon-celestial"?"mat:聖物匣":null;
  if(legacyKey)await p.evaluate(({legacyKey,cp,slug})=>{SpellMaterial5R.addMaterial(S.gear,legacyKey,cp);const sp=spells2024ForMode().find(x=>x.identifier===slug);const test=SpellMaterial5R.check(S,{...sp,comp:SPELL_META[sp.n]?.comp||""});if(test.ok||!test.manual)throw Error("legacy stock must require DM confirmation");if(!saveCurrent(true))throw Error("legacy fixture");},{legacyKey,cp,slug});

  const open=async()=>{await p.getByRole("button",{name:"\u88fd\u4f5c\u914d\u65b9",exact:true}).click();if(tier!=="initial")await p.locator('[data-hpc-tier="'+tier+'"]').click();await p.locator("#hpcSearch5R").fill(await p.evaluate(slug=>spells2024ForMode().find(x=>x.identifier===slug).n,slug))};
  await open();const card=p.locator('[data-hpc-recipe="'+id+'"]');
  await card.locator('[data-hpc-material-link="'+fee+'"]').click();await p.locator('[data-hpc-material="'+fee+'"] [data-hpc-add]').click();await p.locator("[data-hpc-return]").click();
  assert(await card.locator('[data-hpc-work="start"]').isDisabled(),"paid fee but missing actual spell component");assert.match(await card.locator("[data-hpc-craft-status]").innerText(),/\u7f3a\u5c11\u6cd5\u8853\u6210\u5206/);
  if(kind==="priced"){
   const item=await p.evaluate(({key,cp})=>{go(10);const item=shopCatalog().find(x=>x.materialKey===key&&x.valueCp===cp);return item&&{id:item.id,n:item.n,cp:item.cp}},{key:req.key,cp});assert(item&&item.cp===cp);
   const buy=p.locator('[data-spell-materials] [data-buy="'+item.id+'"]');assert.equal(await buy.count(),1);
   if(legacyKey){const materialRow=buy.locator("xpath=..");assert.match(await materialRow.innerText(),/舊版材料.*DM 確認/);}
   await buy.click();
   assert.equal(await p.evaluate(({key,cp})=>S.gear.materials[key][cp],{key:req.key,cp}),1);
  }else await p.evaluate(()=>{S.gear.gold.cp=4;if(!saveCurrent(true))throw Error("coin fixture")});
  await p.evaluate(()=>{loadChar(S.id);go(13)});await open();
  assert(!(await card.locator('[data-hpc-work="start"]').isDisabled()),slug+" actual component ready");
  const before=await p.evaluate(({key,cp,kind,itemId})=>({qty:kind==="coins"?S.gear.gold.cp:S.gear.materials[key][cp],fee:0,gold:moneyCp(),slots:JSON.stringify(S.slotsUsed),logs:JSON.stringify(S.gear.materialLog||[]),copies:S.gear.magicItems?.find(x=>x.id===itemId)?.qty||0}),{key:req.key,cp,kind,itemId});
  await card.locator('[data-hpc-work="start"]').click();await card.locator("[data-hpc-log-hours]").fill(String(hours));await card.locator('[data-hpc-work="hours"]').click();
  decline=true;await card.locator('[data-hpc-craft="'+id+'"]').click();
  assert(dialogs.at(-1).includes(req.label));assert.equal(await p.evaluate(fee=>S.gear.professionMaterials24[fee],fee),1);
  // Recheck current component on the final saved state; absence must not consume the fee.
  await p.evaluate(({key,cp,kind})=>{if(kind==="coins")S.gear.gold.cp=0;else SpellMaterial5R.removeMaterial(S.gear,key,cp);if(!saveCurrent(true))throw Error("component removed");go(13)},{key:req.key,cp,kind});await open();assert(await card.locator('[data-hpc-craft="'+id+'"]').isDisabled());assert.equal(await p.evaluate(fee=>S.gear.professionMaterials24[fee],fee),1);
  // Restore only the test component; no fake purchases or extra fee.
  await p.evaluate(({key,cp,kind,qty})=>{if(kind==="coins")S.gear.gold.cp=qty;else SpellMaterial5R.addMaterial(S.gear,key,cp);if(!saveCurrent(true))throw Error("component restored");go(13)},{key:req.key,cp,kind,qty:before.qty});await open();assert(!(await card.locator('[data-hpc-craft="'+id+'"]').isDisabled()));
  await card.locator('[data-hpc-craft="'+id+'"]').click();
  const after=await p.evaluate(({key,cp,kind,itemId,fee})=>{loadChar(S.id);const q=S.gear.magicItems.find(x=>x.id===itemId).qty;return {qty:kind==="coins"?S.gear.gold.cp:S.gear.materials[key]?.[cp]||0,fee:S.gear.professionMaterials24[fee]||0,gold:moneyCp(),slots:JSON.stringify(S.slotsUsed),logs:JSON.stringify(S.gear.materialLog||[]),copies:q,rec:MagicItemImport5R.scribeRecord(S,itemId,q-1),history:S.gear.professionHistory24.at(-1)}},{key:req.key,cp,kind,itemId,fee});
  if(legacyKey)assert.equal(await p.evaluate(({legacyKey,cp})=>S.gear.materials[legacyKey]?.[cp],{legacyKey,cp}),1,"legacy stock unchanged through actual manufacture");
  assert.equal(after.qty,consumed?before.qty-(kind==="coins"?cp:1):before.qty);assert.equal(after.fee,0);assert.equal(after.gold,before.gold-(kind==="coins"&&consumed?cp:0));assert.equal(after.logs,before.logs);assert.equal(after.slots,before.slots);assert.equal(after.copies,before.copies+1);assert.equal(after.rec.spellId,slug);assert.deepEqual(after.history,{recipeId:id,hours,quantity:1,receiptId:receiptId(after.history)});
 }
 if((part==="multi"||part===undefined)&&!process.env.QA_PRICED_ALIAS_ONLY){
  const slug="legend-lore",id="srd52.scribe.legend-lore",fee="srd52.raw-materials.spell-scroll-5",itemId="spell-scroll-level-5|xdmg";
  await p.evaluate(()=>{loadChar(S.id);S.cls=CLASSES.find(x=>x.n==="法師");S.classLevels={"法師":20};S.classConfirmed=true;const sp=spells2024ForMode().find(x=>x.identifier==="legend-lore");S.prepared=new Set([sp.n]);S.spellbook=new Set([sp.n]);if(!saveCurrent(true))throw Error("legend fixture");go(13)});
  const open=async()=>{await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator('[data-hpc-tier="advanced"]').click();await p.locator("#hpcSearch5R").fill("通曉傳奇")};
  await open();const card=p.locator('[data-hpc-recipe="'+id+'"]');
  await card.locator('[data-hpc-material-link="'+fee+'"]').click();await p.locator('[data-hpc-material="'+fee+'"] [data-hpc-add]').click();await p.locator("[data-hpc-return]").click();
  assert(await card.locator('[data-hpc-work="start"]').isDisabled());
  const ids=await p.evaluate(()=>{go(10);return ["mat:薰香","mat:象牙片"].map((k,i)=>shopCatalog().find(x=>x.materialKey===k&&x.valueCp===[25000,5000][i])?.id)});
  assert(ids.every(Boolean));const incense=p.locator('[data-spell-materials] [data-buy="'+ids[0]+'"]'),ivory=p.locator('[data-spell-materials] [data-buy="'+ids[1]+'"]');
  assert.equal(await incense.count(),1);assert.equal(await ivory.count(),1);await incense.click();for(let i=0;i<3;i++)await ivory.click();
  await p.evaluate(()=>{loadChar(S.id);go(13)});await open();assert(await card.locator('[data-hpc-work="start"]').isDisabled(),"three strips cannot start");
  await p.evaluate(()=>go(10));await ivory.click();await p.evaluate(()=>{loadChar(S.id);go(13)});await open();assert(!(await card.locator('[data-hpc-work="start"]').isDisabled()),"exact fourth strip completes requirements");
  const before=await p.evaluate(()=>({ivory:S.gear.materials["mat:象牙片"][5000],incense:S.gear.materials["mat:薰香"][25000],money:moneyCp(),slots:JSON.stringify(S.slotsUsed),log:JSON.stringify(S.gear.materialLog),copies:S.gear.magicItems?.find(x=>x.id==="spell-scroll-level-5|xdmg")?.qty||0}));
  assert.equal(before.ivory,4);assert.equal(before.incense,1);
  await card.locator('[data-hpc-work="start"]').click();await card.locator("[data-hpc-log-hours]").fill("200");await card.locator('[data-hpc-work="hours"]').click();
  decline=true;await card.locator('[data-hpc-craft="'+id+'"]').click();assert.match(dialogs.at(-1),/只扣除標明消耗/);assert.equal(await p.evaluate(f=>S.gear.professionMaterials24[f],fee),1);
  await p.evaluate(()=>{SpellMaterial5R.removeMaterial(S.gear,"mat:象牙片",5000);if(!saveCurrent(true))throw Error("remove component");go(13)});await open();assert(await card.locator('[data-hpc-craft="'+id+'"]').isDisabled());
  await p.evaluate(()=>{SpellMaterial5R.addMaterial(S.gear,"mat:象牙片",5000);if(!saveCurrent(true))throw Error("restore component");go(13)});await open();
  await card.locator('[data-hpc-craft="'+id+'"]').click();const after=await p.evaluate(({fee,itemId})=>{loadChar(S.id);const q=S.gear.magicItems.find(x=>x.id===itemId).qty;return {ivory:S.gear.materials["mat:象牙片"][5000],incense:S.gear.materials["mat:薰香"]?.[25000]||0,fee:S.gear.professionMaterials24[fee]||0,money:moneyCp(),slots:JSON.stringify(S.slotsUsed),log:JSON.stringify(S.gear.materialLog),copies:q,rec:MagicItemImport5R.scribeRecord(S,itemId,q-1)}},{fee,itemId});
  assert.deepEqual([after.ivory,after.incense,after.fee,after.money,after.slots,after.log,after.copies,after.rec.spellId],[4,0,0,before.money,before.slots,before.log,before.copies+1,slug]);
  console.log("PASS",width,"multi-component Legend Lore: buy four strips individually, shortage/cancel/recheck, only incense consumed, retained strips and scroll saved");
  {
   // Exercise the actual action card, not another simulated planner.
   await p.evaluate(()=>go(10));await incense.click();await p.evaluate(()=>go(11));
   const spellCard=p.locator("details.ps-ad-card").filter({has:p.locator('[data-material-cast="legend-lore"]')});
   const btn=spellCard.locator('[data-material-cast="legend-lore"]');const group=p.locator('#psActions [data-ps-action-group="other"]');const expand=async()=>{if(!(await group.evaluate(e=>e.open)))await group.locator(":scope > summary").click();if(!(await spellCard.evaluate(e=>e.open)))await spellCard.locator(":scope > summary").click()};
   await expand();assert.match(await spellCard.locator("[data-spell-material]").innerText(),/材料齊備/);
   const castBefore=await p.evaluate(()=>({log:S.gear.materialLog.length,slots:JSON.stringify(S.slotsUsed),ivory:S.gear.materials["mat:象牙片"][5000]}));
   decline=true;await btn.click();assert.match(dialogs.at(-1),/只扣除標明消耗的材料/);assert.equal(await p.evaluate(()=>S.gear.materials["mat:薰香"][25000]),1);
   await btn.click();const castAfter=await p.evaluate(()=>{loadChar(S.id);return {incense:S.gear.materials["mat:薰香"]?.[25000]||0,ivory:S.gear.materials["mat:象牙片"][5000],log:S.gear.materialLog,slots:JSON.stringify(S.slotsUsed)}});
   assert.equal(castAfter.incense,0);assert.equal(castAfter.ivory,castBefore.ivory);assert.equal(castAfter.slots,castBefore.slots);assert.equal(castAfter.log.length,castBefore.log+1);assert.equal(castAfter.log.at(-1).spellId,"legend-lore");
   console.log("PASS",width,"actual Legend Lore action-card cast cancellation, exact component deduction, log and reload");
  }
  {
   const slug="warding-bond",id="srd52.scribe.warding-bond",fee="srd52.raw-materials.spell-scroll-2",itemId="spell-scroll-level-2|xdmg";
   await p.evaluate(()=>{loadChar(S.id);S.cls=CLASSES.find(x=>x.n==="牧師");S.classLevels={"牧師":20};S.classConfirmed=true;S.prepared=new Set(["守護之鏈"]);S.spellbook=new Set();if(!saveCurrent(true))throw Error("warding fixture");go(13)});
   const open=async()=>{await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator('[data-hpc-tier="intermediate"]').click();await p.locator("#hpcSearch5R").fill("守護之鏈")};
   await open();const card=p.locator('[data-hpc-recipe="'+id+'"]');
   await card.locator('[data-hpc-material-link="'+fee+'"]').click();await p.locator('[data-hpc-material="'+fee+'"] [data-hpc-add]').click();await p.locator("[data-hpc-return]").click();assert(await card.locator('[data-hpc-work="start"]').isDisabled());
   const item=await p.evaluate(()=>{go(10);return shopCatalog().find(x=>x.materialKey==="mat:白金戒指"&&x.valueCp===5000)?.id});assert(item);
   const buy=p.locator('[data-spell-materials] [data-buy="'+item+'"]');assert.equal(await buy.count(),1);assert.match(await p.locator("[data-spell-materials]").innerText(),/DM 確認/);
   await buy.click();await p.evaluate(()=>{loadChar(S.id);go(13)});await open();assert(await card.locator('[data-hpc-work="start"]').isDisabled(),"one ring is insufficient");
   await p.evaluate(()=>go(10));await buy.click();await p.evaluate(()=>{loadChar(S.id);go(13)});await open();assert(!(await card.locator('[data-hpc-work="start"]').isDisabled()));
   const before=await p.evaluate(()=>({rings:S.gear.materials["mat:白金戒指"][5000],money:moneyCp(),slots:JSON.stringify(S.slotsUsed),log:JSON.stringify(S.gear.materialLog),copies:S.gear.magicItems?.find(x=>x.id==="spell-scroll-level-2|xdmg")?.qty||0}));
   assert.equal(before.rings,2);
   await card.locator('[data-hpc-work="start"]').click();await card.locator("[data-hpc-log-hours]").fill("24");await card.locator('[data-hpc-work="hours"]').click();
   decline=true;await card.locator('[data-hpc-craft="'+id+'"]').click();assert.match(dialogs.at(-1),/白金戒指/);assert.equal(await p.evaluate(f=>S.gear.professionMaterials24[f],fee),1);
   await p.evaluate(()=>{SpellMaterial5R.removeMaterial(S.gear,"mat:白金戒指",5000);if(!saveCurrent(true))throw Error("remove ring");go(13)});await open();assert(await card.locator('[data-hpc-craft="'+id+'"]').isDisabled());
   await p.evaluate(()=>{SpellMaterial5R.addMaterial(S.gear,"mat:白金戒指",5000);if(!saveCurrent(true))throw Error("restore ring");go(13)});await open();
   await card.locator('[data-hpc-craft="'+id+'"]').click();const after=await p.evaluate(({fee,itemId})=>{loadChar(S.id);const q=S.gear.magicItems.find(x=>x.id===itemId).qty;return {rings:S.gear.materials["mat:白金戒指"][5000],fee:S.gear.professionMaterials24[fee]||0,money:moneyCp(),slots:JSON.stringify(S.slotsUsed),log:JSON.stringify(S.gear.materialLog),copies:q,rec:MagicItemImport5R.scribeRecord(S,itemId,q-1)}},{fee,itemId});
   assert.deepEqual([after.rings,after.fee,after.money,after.slots,after.log,after.copies,after.rec.spellId],[2,0,before.money,before.slots,before.log,before.copies+1,slug]);
   await p.evaluate(()=>go(11));
   const spellCard=p.locator("details.ps-ad-card").filter({has:p.locator('[data-material-cast="warding-bond"]')});const group=spellCard.locator("xpath=ancestor::details[@data-ps-action-group][1]");if(await group.count()&&!(await group.evaluate(e=>e.open)))await group.locator(":scope > summary").click();if(!(await spellCard.evaluate(e=>e.open)))await spellCard.locator(":scope > summary").click();
   assert.match(await spellCard.locator("[data-spell-material]").innerText(),/施法者與目標各戴一枚/);assert.match(await spellCard.locator("[data-spell-material]").innerText(),/DM 確認/);
   decline=true;await spellCard.locator('[data-material-cast="warding-bond"]').click();assert.match(dialogs.at(-1),/持用條件/);
   assert.equal(await p.evaluate(()=>JSON.stringify(S.gear.materialLog)),before.log);
   console.log("PASS",width,"Warding Bond: buy two distinct rings, scribe/save both retained, physical wearer confirmation remains manual");
  }
 }
 if((!part||part==="physical"||part==="likeness"||part==="focusA"||part==="focusB"||part==="targetA"||part==="targetB")&&!process.env.QA_PRICED_ALIAS_ONLY)for(const [slug,rank,hours,parts,condition] of [
 ["leomunds-secret-chest",4,80,[["mat:稀有材質寶箱",500000,false],["mat:同材質微型寶箱複製品",5000,false]],/DM 確認.*同材質/],
 ["clone",8,480,[["mat:鑽石",100000,true],["mat:可密封容器",200000,false]],/DM 確認.*容納/],
 ["contingency",6,320,[["mat:鑲寶石自身小雕像",150000,false]],/DM 確認.*本人.*隨身/],
 ["project-image",7,400,[["mat:自身小雕像",500,false]],/DM 確認.*本人/],
 ["augury",2,24,[["mat:占卜用品",2500,false]],/DM 確認.*記號.*占卜/],
 ["find-the-path",6,320,[["mat:占卜用品",10000,false]],/DM 確認.*一組.*占卜工具/],
 ["scrying",5,200,[["mat:探知專用法器",100000,false]],/DM 確認.*水晶球.*鏡子.*水盆/],
 ["magic-jar",6,320,[["mat:魔魂壺用容器",50000,false]],/DM 確認.*寶石.*水晶.*聖物匣/],
 ["clairvoyance",3,40,[["mat:鷹眼術用法器",10000,false]],/DM 確認.*角笛.*聆聽.*玻璃眼.*觀看/],
 ["plane-shift",7,400,[["mat:位面調諧分叉金屬棒",25000,false]],/DM 確認.*位面/],
 ["imprisonment",9,960,[["mat:禁錮對象小雕像",500000,false]],/DM 確認.*目標.*外貌/]
 ].filter(x=>!part||({physical:["leomunds-secret-chest","clone"],likeness:["contingency","project-image"],focusA:["augury","find-the-path"],focusB:["scrying","magic-jar"],targetA:["clairvoyance","plane-shift"],targetB:["imprisonment"]}[part]||[]).includes(x[0]))){
  const id="srd52.scribe."+slug,fee="srd52.raw-materials.spell-scroll-"+rank,itemId="spell-scroll-level-"+rank+"|xdmg";
  const name=await p.evaluate(slug=>{loadChar(S.id);const cls=slug==="find-the-path"?"牧師":"法師";S.cls=CLASSES.find(x=>x.n===cls);S.classLevels={[cls]:20};S.classConfirmed=true;const sp=spells2024ForMode().find(x=>x.identifier===slug);S.spellbook=new Set([sp.n]);S.prepared=new Set([sp.n]);if(!saveCurrent(true))throw Error("physical fixture");go(13);return sp.n},slug);
  const open=async()=>{await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator('[data-hpc-tier="'+(rank<=3?"intermediate":"advanced")+'"]').click();await p.locator("#hpcSearch5R").fill(name)};
  await open();const card=p.locator('[data-hpc-recipe="'+id+'"]');
  await card.locator('[data-hpc-material-link="'+fee+'"]').click();await p.locator('[data-hpc-material="'+fee+'"] [data-hpc-add]').click();await p.locator("[data-hpc-return]").click();
  assert(await card.locator('[data-hpc-work="start"]').isDisabled());
  for(const [i,[key,cp]] of parts.entries()){
    const item=await p.evaluate(({key,cp})=>{go(10);return shopCatalog().find(x=>x.materialKey===key&&x.valueCp===cp)?.id},{key,cp});assert(item);
    const buy=p.locator('[data-spell-materials] [data-buy="'+item+'"]');assert.equal(await buy.count(),1);assert.match(await p.locator("[data-spell-materials]").innerText(),/DM 確認/);await buy.click();
    await p.evaluate(()=>{loadChar(S.id);go(13)});await open();assert.equal(await card.locator('[data-hpc-work="start"]').isDisabled(),i<parts.length-1);
  }
  const before=await p.evaluate(({parts,itemId})=>({stock:parts.map(([k,c])=>S.gear.materials[k][c]),money:moneyCp(),slots:JSON.stringify(S.slotsUsed),log:JSON.stringify(S.gear.materialLog),copies:S.gear.magicItems?.find(x=>x.id===itemId)?.qty||0}),{parts,itemId});
  assert.deepEqual(before.stock,parts.map(()=>1));
  await card.locator('[data-hpc-work="start"]').click();await card.locator("[data-hpc-log-hours]").fill(String(hours));await card.locator('[data-hpc-work="hours"]').click();
  decline=true;await card.locator('[data-hpc-craft="'+id+'"]').click();assert.match(dialogs.at(-1),condition);assert.equal(await p.evaluate(f=>S.gear.professionMaterials24[f],fee),1);
  await p.evaluate(([k,cp])=>{SpellMaterial5R.removeMaterial(S.gear,k,cp);if(!saveCurrent(true))throw Error("removed physical material");go(13)},parts.at(-1));await open();assert(await card.locator('[data-hpc-craft="'+id+'"]').isDisabled());
  await p.evaluate(([k,cp])=>{SpellMaterial5R.addMaterial(S.gear,k,cp);if(!saveCurrent(true))throw Error("restored physical material");go(13)},parts.at(-1));await open();
  await card.locator('[data-hpc-craft="'+id+'"]').click();
  const after=await p.evaluate(({parts,fee,itemId})=>{loadChar(S.id);const q=S.gear.magicItems.find(x=>x.id===itemId).qty;return {stock:parts.map(([k,c])=>S.gear.materials[k]?.[c]||0),fee:S.gear.professionMaterials24[fee]||0,money:moneyCp(),slots:JSON.stringify(S.slotsUsed),log:JSON.stringify(S.gear.materialLog),copies:q,rec:MagicItemImport5R.scribeRecord(S,itemId,q-1)}},{parts,fee,itemId});
  assert.deepEqual([after.stock,after.fee,after.money,after.slots,after.log,after.copies,after.rec.spellId],[parts.map(x=>x[2]?0:1),0,before.money,before.slots,before.log,before.copies+1,slug]);
  console.log("PASS",width,slug,"physical component confirmation, cancel, recheck, exact stock and saved scroll");
 }
 assert.deepEqual(errors,[]);await c.close();console.log("PASS",width,"actual priced spell materials and alias purchase, shortage/cancel/recheck, consumed or reusable, exact fee and scroll save");
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exit(1)});
