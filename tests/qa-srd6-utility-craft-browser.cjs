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
  ["daern-s-instant-fortress","Daern's Instant Fortress","修補工具",400,2000,null,null,"advanced"],
  ["horn-of-valhalla-silver","Horn of Valhalla, Silver","修補工具",400,2000,3,"樂器","advanced"],
  ["staff-of-the-python","Staff of the Python","木雕工具",80,200,0.2,"武器","intermediate"]
 ]){
  const id="srd52."+slug,itemId=slug+"|xdmg",rawId="srd52.raw-materials."+slug,paidId="srd52.paid-base."+slug;
  const before=await p.evaluate(tool=>{S.bgChoice2024={tool};S.gear.items=tool;if(!saveCurrent(true))throw Error("tool");go(13);return {gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases),items:S.gear.items}},tool);
  await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator('[data-hpc-tier="'+tier+'"]').click();await p.locator("#hpcSearch5R").fill(search);const card=p.locator('[data-hpc-recipe="'+id+'"]');
  assert((await card.innerText()).includes(raw+" GP"));assert(!(await card.innerText()).includes("每個製作日均須準備"));
  await card.locator('[data-hpc-material-link="'+rawId+'"]').click();await p.locator('[data-hpc-material="'+rawId+'"] [data-hpc-add]').click();await p.locator("[data-hpc-return]").click();
  if(base!==null){
   assert(await card.locator('[data-hpc-work="start"]').isDisabled(),"paid base missing");
   await card.locator('[data-hpc-material-link="'+paidId+'"]').click();const add=p.locator('[data-hpc-material="'+paidId+'"] [data-hpc-add]');decline=true;await add.click();assert.match(dialogs.at(-1),new RegExp("基底"+paidType+"另行全價購得.*非背包內"+paidType));assert.equal(await p.evaluate(id=>S.gear.professionMaterials24[id]||0,paidId),0);
   await add.click();assert.match(dialogs.at(-1),new RegExp("基底"+paidType+"另行全價購得.*非背包內"+paidType));assert.equal(await p.evaluate(id=>S.gear.professionMaterials24[id]||0,paidId),1);await p.locator("[data-hpc-return]").click();
  }
  const variant=card.locator('[data-hpc-gm-variant="'+id+'"]'),requireVariant=slug.startsWith("horn-of-valhalla-");
  if(requireVariant){
   assert(await card.locator('[data-hpc-work="start"]').isDisabled(),"paid base alone is insufficient");
   decline=true;await variant.click();assert.match(dialogs.at(-1),/DM 已選定或擲出.*白銀/);assert(!(await variant.isChecked()));assert(await card.locator('[data-hpc-work="start"]').isDisabled());
   await variant.click();assert(await variant.isChecked());assert(!(await card.locator('[data-hpc-work="start"]').isDisabled()));
  }
  await card.locator('[data-hpc-work="start"]').click();await card.locator("[data-hpc-log-hours]").fill(String(hours));await card.locator('[data-hpc-work="hours"]').click();
  if(requireVariant){await variant.click();assert(!(await variant.isChecked()));assert(await card.locator('[data-hpc-craft="'+id+'"]').isDisabled(),"withdrawn variant blocks debit");assert.equal(await p.evaluate(key=>S.gear.professionMaterials24[key],paidId),1);await variant.click();assert(await variant.isChecked())}
  await card.locator('[data-hpc-craft="'+id+'"]').click();
  const after=await p.evaluate(({id,itemId})=>{loadChar(S.id);return {gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases),items:S.gear.items,stock:S.gear.professionMaterials24,qty:S.gear.magicItems.find(x=>x.id===itemId)?.qty,history:S.gear.professionHistory24.at(-1)}},{id,itemId});
  assert.deepEqual(after,{...before,stock:{},qty:1,history:{recipeId:id,hours,quantity:1,receiptId:receiptId(after.history)}});
 }
 assert.deepEqual(errors,[]);await c.close();console.log("PASS",width,"craft-only fortress, paid horn and staff; cancellation, receipt, persisted native output and unchanged ordinary backpack");
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
