"use strict";
const receiptId=require("./qa-profession-receipt-assert.cjs");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
try{for(const width of [390,1440]){
 const c=await b.newContext({viewport:{width,height:900}}),p=await c.newPage(),errors=[],dialogs=[];p.on("pageerror",e=>errors.push(e.message));let decline=false;p.on("dialog",d=>{dialogs.push(d.message());if(decline){decline=false;return d.dismiss()}return d.accept()});p.setDefaultTimeout(30000);await p.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof serialize==="function"&&!!window.HouseRulesP0);
 await p.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="戰士");S.classConfirmed=true;S.classLevels={"戰士":1};S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS.find(b=>b.n==="工匠");for(const a of ABILITIES)S.base[a.k]=12;S.skills=new Set(["奧秘"]);S.gear.gold={gp:500};if(!saveCurrent(true))throw Error("fixture");go(13)});
 for(const [slug,search,tool,hours,raw,base,paidType,tier] of [
  ["apparatus-of-kwalish","Apparatus of Kwalish","修補工具",2000,100000,null,null,"advanced"],
  ["horn-of-blasting","Horn of Blasting","修補工具",400,2000,3,"樂器","advanced"]
 ]){
  const id="srd52."+slug,itemId=slug+"|xdmg",rawId="srd52.raw-materials."+slug,paidId="srd52.paid-base."+slug;
  const before=await p.evaluate(tool=>{S.bgChoice2024={tool};S.gear.items=tool;if(!saveCurrent(true))throw Error("tool");go(13);return {gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases),items:S.gear.items,hp:S.play.hp}},tool);
  await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator('[data-hpc-tier="'+tier+'"]').click();await p.locator("#hpcSearch5R").fill(search);const card=p.locator('[data-hpc-recipe="'+id+'"]');
  assert((await card.innerText()).includes(raw+" GP"));assert(!(await card.innerText()).includes("每個製作日均須準備"));
  await card.locator('[data-hpc-material-link="'+rawId+'"]').click();await p.locator('[data-hpc-material="'+rawId+'"] [data-hpc-add]').click();await p.locator("[data-hpc-return]").click();
  if(base!==null){
   assert(await card.locator('[data-hpc-work="start"]').isDisabled(),"paid base missing");
   await card.locator('[data-hpc-material-link="'+paidId+'"]').click();const add=p.locator('[data-hpc-material="'+paidId+'"] [data-hpc-add]');decline=true;await add.click();assert.match(dialogs.at(-1),new RegExp("基底"+paidType+"另行全價購得.*非背包內"+paidType));assert.equal(await p.evaluate(id=>S.gear.professionMaterials24[id]||0,paidId),0);
   await add.click();assert.match(dialogs.at(-1),new RegExp("基底"+paidType+"另行全價購得.*非背包內"+paidType));assert.equal(await p.evaluate(id=>S.gear.professionMaterials24[id]||0,paidId),1);await p.locator("[data-hpc-return]").click();
  }
  await card.locator('[data-hpc-work="start"]').click();await card.locator("[data-hpc-log-hours]").fill(String(hours));await card.locator('[data-hpc-work="hours"]').click();
  await card.locator('[data-hpc-craft="'+id+'"]').click();
  const after=await p.evaluate(({id,itemId})=>{loadChar(S.id);return {gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases),items:S.gear.items,hp:S.play.hp,stock:S.gear.professionMaterials24,qty:S.gear.magicItems.find(x=>x.id===itemId)?.qty,history:S.gear.professionHistory24.at(-1)}},{id,itemId});
  assert.deepEqual(after,{...before,stock:{},qty:1,history:{recipeId:id,hours,quantity:1,receiptId:receiptId(after.history)}});
  if(slug==="apparatus-of-kwalish"){
   assert.deepEqual(await p.evaluate(itemId=>{const d=MagicItemImport5R.copyDetails(S,itemId,0);return {weight:d.weightLb,fixed:d.fixedWeight,carried:MagicItemImport5R.weightSummary(S).knownLb,charges:d.maxCharges} },itemId),{weight:500,fixed:true,carried:500,charges:null});
   await p.evaluate(()=>{go(7);renderFinal()});const editor=p.locator('[data-magic-copy-editor="'+itemId+'"]');await editor.evaluate(e=>{for(let x=e;x;x=x.parentElement)if(x.tagName==="DETAILS")x.open=true});const weight=editor.locator('[data-inv-field="weightLb"]');assert.equal(await weight.inputValue(),"500");assert(await weight.getAttribute("readonly")!==null);
   // Simulate a pre-existing second copy with an orphan placement, first copy clean.
   await p.evaluate(itemId=>{if(!MagicItemImport5R.add(S,itemId).ok)throw Error("second copy");S.gear.magicItemDetails={...(S.gear.magicItemDetails||{}),[itemId]:[{}, {bagIndex:7,volumeFt3:1}]};if(!saveCurrent(true))throw Error("legacy fixture save");loadChar(S.id);go(7);renderFinal()},itemId);
   assert.deepEqual(await p.evaluate(itemId=>[MagicItemImport5R.copyDetails(S,itemId,0).bagIndex,MagicItemImport5R.copyDetails(S,itemId,1).bagIndex,MagicItemImport5R.bagSummary(S).orphanQty],itemId),[null,7,1]);
   await editor.evaluate(e=>{for(let x=e;x;x=x.parentElement)if(x.tagName==="DETAILS")x.open=true});
   const placement=editor.locator('[data-inv-field="bagIndex"]');assert.deepEqual(await placement.locator("option").evaluateAll(xs=>xs.map(x=>[x.value,x.textContent])),[["","不放入"]]);
   await editor.locator("[data-magic-copy-choice]").selectOption("1");assert.equal(await placement.inputValue(),"");assert.equal(await placement.evaluate(e=>e.selectedIndex),0);
   await editor.locator("[data-inv-save-copy]").click();
   assert.equal(await p.evaluate(itemId=>JSON.parse(localStorage.getItem(SK.char(S.id))).gear.magicItemDetails[itemId][1].bagIndex,itemId),null,"explicit save must synchronously persist");
   assert.deepEqual(await p.evaluate(itemId=>{loadChar(S.id);return [MagicItemImport5R.copyDetails(S,itemId,0).bagIndex,MagicItemImport5R.copyDetails(S,itemId,1).bagIndex,MagicItemImport5R.bagSummary(S).orphanQty,MagicItemImport5R.weightSummary(S).knownLb]},itemId),[null,null,0,1000]);

  }else{
   await p.evaluate(()=>{go(7);renderFinal()});const item=p.locator('[data-magic-owned-id="'+itemId+'"]');await item.evaluate(e=>e.open=true);const rule=(await item.innerText()).replace(/\s+/g,"");assert.match(rule,/未穿戴或攜帶.*10d8.*雷鳴傷害.*10d6.*力場傷害/);assert.doesNotMatch(rule,/火焰傷害|劣勢/);
  }

 }
 assert.deepEqual(errors,[]);await c.close();console.log("PASS",width,"Apparatus fixed official 500lb and Horn corrected rules; paid base cancellation, persisted native output, ordinary inventory and HP unchanged");
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
