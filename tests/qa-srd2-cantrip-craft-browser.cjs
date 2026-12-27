"use strict";
const receiptId=require("./qa-profession-receipt-assert.cjs");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
try{for(const width of [390,1440]){
 const c=await b.newContext({viewport:{width,height:900}}),p=await c.newPage(),errors=[],dialogs=[];p.on("pageerror",e=>errors.push(e.message));let decline=false;p.on("dialog",d=>{dialogs.push(d.message());if(decline){decline=false;return d.dismiss()}return d.accept()});p.setDefaultTimeout(30000);await p.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof serialize==="function"&&!!window.HouseRulesP0);
 await p.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.classConfirmed=true;S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS.find(b=>b.n==="工匠");for(const a of ABILITIES)S.base[a.k]=16;S.skills=new Set(["奧秘"]);S.gear.gold={gp:500};});
 for(const [slug,search,cname,level,tool,hours,raw,base,cantrips,leveled] of [
  ["ring-of-shooting-stars","Ring of Shooting Stars","吟遊詩人",4,"珠寶工具",1000,20000,null,["dancing-lights","light"],["faerie-fire"]],
  ["staff-of-the-magi","Staff of the Magi","法師",20,"木雕工具",2000,100000,0.2,["mage-hand","light"],["arcane-lock","conjure-elemental","detect-magic","dispel-magic","enlarge-reduce","fireball","flaming-sphere","ice-storm","invisibility","knock","lightning-bolt","passwall","plane-shift","protection-from-evil-and-good","telekinesis","wall-of-fire","web"]]
 ]){
  const id="srd52."+slug,itemId=slug+"|xdmg",rawId="srd52.raw-materials."+slug,paidId="srd52.paid-base."+slug;
  const before=await p.evaluate(({cname,level,tool,cantrips,leveled})=>{const name=id=>{const s=spells2024ForMode().find(x=>x.identifier===id);if(!s)throw Error("missing spell "+id);return s.n;};S.cls=CLASSES.find(x=>x.n===cname);S.classLevels={[cname]:level};S.level=level;S.sub=null;S.bgChoice2024={tool};S.gear.items=tool;S.cantrips=new Set([name(cantrips[0])]);S.prepared=new Set(leveled.map(name));if(S.spellbook instanceof Set)S.spellbook=new Set(leveled.map(name));if(!saveCurrent(true))throw Error("fixture");go(13);return {gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases),items:S.gear.items,hp:S.play.hp}},{cname,level,tool,cantrips,leveled});
  const open=async()=>{await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator('[data-hpc-tier="advanced"]').click();await p.locator("#hpcSearch5R").fill(search)};
  await open();const card=p.locator('[data-hpc-recipe="'+id+'"]');
  assert((await card.innerText()).includes(raw+" GP"));assert.match(await card.innerText(),/戲法.*已習得/);
  await card.locator('[data-hpc-material-link="'+rawId+'"]').click();await p.locator('[data-hpc-material="'+rawId+'"] [data-hpc-add]').click();await p.locator("[data-hpc-return]").click();
  if(base!==null){
   await card.locator('[data-hpc-material-link="'+paidId+'"]').click();const add=p.locator('[data-hpc-material="'+paidId+'"] [data-hpc-add]');decline=true;await add.click();assert.match(dialogs.at(-1),/基底武器另行全價購得.*非背包內武器/);assert.equal(await p.evaluate(id=>S.gear.professionMaterials24[id]||0,paidId),0);
   await add.click();assert.match(dialogs.at(-1),/基底武器另行全價購得.*非背包內武器/);assert.equal(await p.evaluate(id=>S.gear.professionMaterials24[id]||0,paidId),1);await p.locator("[data-hpc-return]").click();
  }
  assert(await card.locator('[data-hpc-work="start"]').isDisabled(),"mere class list doesn't count as known");
  const learn=async(known)=>{await p.evaluate(known=>{loadChar(S.id);const n=spells2024ForMode().find(x=>x.identifier==="light").n;if(known)S.cantrips.add(n);else S.cantrips.delete(n);if(!saveCurrent(true))throw Error("learn fixture");go(13)},known);await open()};
  await learn(true);assert(!(await card.locator('[data-hpc-work="start"]').isDisabled()));await card.locator('[data-hpc-work="start"]').click();
  await card.locator("[data-hpc-log-hours]").fill("8");await card.locator('[data-hpc-work="hours"]').click();assert.match(dialogs.at(-1),/戲法已習得/);
  await learn(false);assert(await card.locator('[data-hpc-work="hours"]').isDisabled(),"reloaded missing cantrip blocks work");
  assert.equal(await p.evaluate(id=>S.gear.professionWork24[id],id),8);
  await learn(true);await card.locator("[data-hpc-log-hours]").fill(String(hours-8));await card.locator('[data-hpc-work="hours"]').click();
  await learn(false);assert(await card.locator('[data-hpc-craft="'+id+'"]').isDisabled(),"missing cantrip blocks final debit");
  assert.equal(await p.evaluate(id=>S.gear.professionMaterials24[id],rawId),1);
  await learn(true);await card.locator('[data-hpc-craft="'+id+'"]').click();assert.match(dialogs.at(-1),/戲法已習得/);
  const after=await p.evaluate(({id,itemId})=>{loadChar(S.id);return {gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases),items:S.gear.items,hp:S.play.hp,stock:S.gear.professionMaterials24,qty:S.gear.magicItems.find(x=>x.id===itemId)?.qty,history:S.gear.professionHistory24.at(-1)}},{id,itemId});
  assert.deepEqual(after,{...before,stock:{},qty:1,history:{recipeId:id,hours,quantity:1,receiptId:receiptId(after.history)}});
 }
 assert.deepEqual(errors,[]);await c.close();console.log("PASS",width,"actual known cantrips, daily all-of, paid base and save/reload native output; no activation or cash change");
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
