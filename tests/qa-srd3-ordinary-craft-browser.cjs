"use strict";
const receiptId=require("./qa-profession-receipt-assert.cjs");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
try{for(const width of [390,1440]){
 const c=await b.newContext({viewport:{width,height:900}}),p=await c.newPage(),errors=[],dialogs=[];p.on("pageerror",e=>errors.push(e.message));let decline=false;p.on("dialog",d=>{dialogs.push(d.message());if(decline){decline=false;return d.dismiss()}return d.accept()});p.setDefaultTimeout(30000);await p.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof serialize==="function"&&!!window.HouseRulesP0);
 await p.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.classConfirmed=true;S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS.find(b=>b.n==="工匠");for(const a of ABILITIES)S.base[a.k]=12;S.skills=new Set();S.gear.gold={gp:500};});
 for(const [slug,name,tool,hours,raw,weight] of [
  ["alchemists-fire","鍊金火","鍊金工具",40,25,1],
  ["acid","酸液（瓶）","鍊金工具",24,12,1],
  ["basic-poison","普通毒藥","毒藥工具",80,50,0]
 ]){
  const id="srd52."+slug,gearId="mkt:"+name,mid="srd52.raw-materials."+slug;
  const before=await p.evaluate(({tool,slug})=>{if(slug==="basic-poison"){S.cls=CLASSES.find(x=>x.n==="遊蕩者");S.classLevels={"遊蕩者":3};S.level=3;S.sub=PROG_2024["遊蕩者"].subs.findIndex(x=>x.n==="刺客");if(S.sub<0)throw Error("assassin fixture");S.subConfirmed=true;S.bgChoice2024={tool:"鍊金工具"};S.gear.items="毒藥工具";}else{S.cls=CLASSES.find(x=>x.n==="戰士");S.classLevels={"戰士":1};S.level=1;S.sub=null;S.bgChoice2024={tool};S.gear.items=tool;}if(!saveCurrent(true))throw Error("fixture");go(13);return {money:moneyCp(),hp:S.play.hp,armor:S.gear.armor,weapons:JSON.stringify(S.gear.weapons),magic:JSON.stringify(S.gear.magicItems)}},{tool,slug});
  const open=async()=>{await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator("#hpcSearch5R").fill(name)};
  await open();const card=p.locator('[data-hpc-recipe="'+id+'"]');assert.match(await card.innerText(),new RegExp(raw+" GP"));assert.match(await card.innerText(),new RegExp(tool));assert.equal(await card.locator('[data-hpc-work="start"]').isDisabled(),true);
  await card.locator('[data-hpc-material-link="'+mid+'"]').click();
  decline=true;await p.locator('[data-hpc-material="'+mid+'"] [data-hpc-add]').click();assert.equal(await p.evaluate(mid=>S.gear.professionMaterials24?.[mid]||0,mid),0);
  await p.locator('[data-hpc-material="'+mid+'"] [data-hpc-add]').click();await p.locator("[data-hpc-return]").click();
  const qualification=await p.evaluate(tool=>({tool,canonical:displayName5R("tools",tool),profs:proficiencySummary14().tools,held:MagicItemImport5R.normalWeightSummary(S).rows.filter(x=>x.qty>0).map(x=>x.name),className:S.cls?.n,sub:S.sub}),tool);assert(qualification.profs.split("、").includes(qualification.canonical),slug+" actual proficiency: "+JSON.stringify(qualification));assert(qualification.held.some(n=>n===tool||n===qualification.canonical),slug+" actual held tool: "+JSON.stringify(qualification));assert(!(await card.locator('[data-hpc-work="start"]').isDisabled()),slug+" actual held and proficient tool qualifies without Arcana: "+JSON.stringify(qualification));
  await card.locator('[data-hpc-work="start"]').click();await card.locator("[data-hpc-log-hours]").fill(String(hours));await card.locator('[data-hpc-work="hours"]').click();
  await card.locator('[data-hpc-craft="'+id+'"]').click();
  const state=await p.evaluate(({id,gearId,mid})=>{loadChar(S.id);const g=S.gear,receipt=g.shopLedger.findLast(x=>x.id===gearId);return {stock:g.purchases[gearId],raw:g.professionMaterials24[mid]||0,receipt,history:g.professionHistory24.at(-1),weight:MagicItemImport5R.normalWeightSummary(S).rows.find(x=>x.key==="buy:"+gearId)?.weightLb,money:moneyCp(),hp:S.play.hp,armor:g.armor,weapons:JSON.stringify(g.weapons),magic:JSON.stringify(g.magicItems)}},{id,gearId,mid});
  assert.deepEqual(state,{stock:1,raw:0,receipt:{id:gearId,cp:0,shopId:null,source:"craft"},history:{recipeId:id,hours,quantity:1,receiptId:receiptId(state.history)},weight,...before});
 }
 const refs=await p.evaluate(()=>HouseRulesP0.professionOfficialReferenceRecipes.filter(x=>x.referenceOnly&&/^srd52\.spell-scroll-[0-9]$/.test(x.id)).map(x=>x.id));assert.equal(refs.length,10);assert(refs.every(id=>id.startsWith("srd52.spell-scroll-")));
 assert.deepEqual(errors,[]);await c.close();console.log("PASS",width,"three ordinary crafted items, actual tools, cancellation, native stock/receipt, weights, persistence, no automatic use");
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
