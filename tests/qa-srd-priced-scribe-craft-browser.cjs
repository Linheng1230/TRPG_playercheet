"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
try{for(const width of process.env.QA_SCRIBE_WIDTH?[Number(process.env.QA_SCRIBE_WIDTH)]:[390,1440]){
 const c=await b.newContext({viewport:{width,height:900}}),p=await c.newPage(),errors=[],dialogs=[];p.on("pageerror",e=>errors.push(e.message));let decline=false;p.on("dialog",d=>{dialogs.push(d.message());if(decline){decline=false;return d.dismiss()}return d.accept()});p.setDefaultTimeout(30000);await p.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof serialize==="function"&&!!window.HouseRulesP0);
 await p.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="\u6cd5\u5e2b");S.classConfirmed=true;S.classLevels={"\u6cd5\u5e2b":20};S.level=20;S.sp=SPECIES.find(x=>x.n==="\u4eba\u985e")||SPECIES[0];S.bg=BACKGROUNDS.find(b=>b.n==="\u5de5\u5320");for(const a of ABILITIES)S.base[a.k]=16;S.gear.gold={gp:100000,cp:0};S.gear.items="";S.cantrips=new Set();S.spellbook=new Set();S.prepared=new Set();S.skills=new Set(["\u5967\u79d8"]);if(!saveCurrent(true))throw Error("wizard fixture")});
 const core=[["find-familiar",1,8,"initial","priced",1000,true],["identify",1,8,"initial","priced",10000,false],["gentle-repose",2,24,"intermediate","coins",2,true]],alias=[["heroes-feast",6,320,"advanced","priced",100000,true],["mordenkainens-magnificent-mansion",7,400,"advanced","priced",1500,false],["mordenkainens-sword",7,400,"advanced","priced",25000,false]];
 const part=process.env.QA_SCRIBE_PART,spellList=part==="core"?core:part==="alias"||process.env.QA_PRICED_ALIAS_ONLY?alias:[...core,...alias];
 for(const [slug,rank,hours,tier,kind,cp,consumed] of spellList){
  const id="srd52.scribe."+slug,fee="srd52.raw-materials.spell-scroll-"+rank,itemId="spell-scroll-level-"+rank+"|xdmg";
  const req=await p.evaluate(({slug,kind,cp,consumed})=>{loadChar(S.id);const cls=slug==="heroes-feast"?"牧師":"法師";S.cls=CLASSES.find(x=>x.n===cls);S.classLevels={[cls]:20};S.classConfirmed=true;S.spellbook=new Set();S.prepared=new Set();const sp=spells2024ForMode().find(x=>x.identifier===slug);S.spellbook.add(sp.n);S.prepared.add(sp.n);if(kind==="coins")S.gear.gold.cp=0;if(!saveCurrent(true))throw Error("prepared fixture");go(13);const r=SpellMaterial5R.requirement({...sp,comp:SPELL_META[sp.n]?.comp||""});return {key:r.key,label:r.label,costCp:r.costCp,kind:r.kind,consumed:r.consumed}},{slug,kind,cp,consumed});
  assert.deepEqual([req.kind,req.costCp,req.consumed],[kind,cp,consumed]);
  const open=async()=>{await p.getByRole("button",{name:"\u88fd\u4f5c\u914d\u65b9",exact:true}).click();if(tier!=="initial")await p.locator('[data-hpc-tier="'+tier+'"]').click();await p.locator("#hpcSearch5R").fill(await p.evaluate(slug=>spells2024ForMode().find(x=>x.identifier===slug).n,slug))};
  await open();const card=p.locator('[data-hpc-recipe="'+id+'"]');
  await card.locator('[data-hpc-material-link="'+fee+'"]').click();await p.locator('[data-hpc-material="'+fee+'"] [data-hpc-add]').click();await p.locator("[data-hpc-return]").click();
  assert(await card.locator('[data-hpc-work="start"]').isDisabled(),"paid fee but missing actual spell component");assert.match(await card.locator("[data-hpc-craft-status]").innerText(),/\u7f3a\u5c11\u6cd5\u8853\u6210\u5206/);
  if(kind==="priced"){
   const item=await p.evaluate(({key,cp})=>{go(10);const item=shopCatalog().find(x=>x.materialKey===key&&x.valueCp===cp);return item&&{id:item.id,n:item.n,cp:item.cp}},{key:req.key,cp});assert(item&&item.cp===cp);
   const buy=p.locator('[data-spell-materials] [data-buy="'+item.id+'"]');assert.equal(await buy.count(),1);await buy.click();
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
  assert.equal(after.qty,consumed?before.qty-(kind==="coins"?cp:1):before.qty);assert.equal(after.fee,0);assert.equal(after.gold,before.gold-(kind==="coins"&&consumed?cp:0));assert.equal(after.logs,before.logs);assert.equal(after.slots,before.slots);assert.equal(after.copies,before.copies+1);assert.equal(after.rec.spellId,slug);assert.deepEqual(after.history,{recipeId:id,hours,quantity:1});
 }
 assert.deepEqual(errors,[]);await c.close();console.log("PASS",width,"actual priced spell materials and alias purchase, shortage/cancel/recheck, consumed or reusable, exact fee and scroll save");
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exit(1)});
