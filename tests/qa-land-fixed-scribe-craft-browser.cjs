"use strict";
const receiptId=require("./qa-profession-receipt-assert.cjs");
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.env.QA_SITE_ROOT||path.join(__dirname,".."));
const types={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(req.method!=="GET"||!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
// 2024 Free Rules, Character Classes: Circle of the Land, all four land tables.
// https://www.dndbeyond.com/sources/dnd/br-2024/character-classes
const samples=[
["\u8352\u6f20",3,"burning-hands",1,false,"none"],
["\u8352\u6f20",3,"fire-bolt",0,false,"none"],
["\u6975\u5730",3,"fog-cloud",1,true,"none"],
["\u6975\u5730",3,"ray-of-frost",0,false,"none"],
["\u6eab\u5e36",3,"misty-step",2,false,"none"],
["\u6eab\u5e36",3,"shocking-grasp",0,false,"none"],
["\u71b1\u5e36",3,"acid-splash",0,false,"none"],
["\u6eab\u5e36",5,"lightning-bolt",3,false,"manual"],
["\u6975\u5730",9,"cone-of-cold",5,true,"manual"]];
const name="\u5fb7\u9b6f\u4f0a",sub="\u5927\u5730\u7d50\u793e";
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",origin=new URL(url).origin,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM}:{})});
try{const w=process.env.QA_SCRIBE_WIDTH;assert(w===undefined||["390","1440"].includes(w));for(const width of w?[Number(w)]:[390,1440]){const ctx=await b.newContext({viewport:{width,height:900},serviceWorkers:"block"});try{const p=await ctx.newPage(),errors=[],dialogs=[];let decline=false;p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>{dialogs.push(d.message());if(decline){decline=false;return d.dismiss()}return d.accept()});await ctx.route("**/*",r=>r.request().method()==="GET"&&new URL(r.request().url()).origin===origin?r.continue():r.abort());await ctx.routeWebSocket("**/*",ws=>ws.close());await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0);
const part=process.env.QA_SCRIBE_PART;
assert(part===undefined||["land-a","land-b","land-c"].includes(part),"invalid exact land shard");
const chosen=part==="land-a"?samples.slice(0,3):part==="land-b"?samples.slice(3,6):part==="land-c"?samples.slice(6,9):samples;
assert.equal(chosen.length,part===undefined?9:3);
for(const [land,level,slug,rank,listed,kind] of chosen){
 const id="srd52.scribe."+slug,fee="srd52.raw-materials.spell-scroll-"+rank,itemId=rank===0?"spell-scroll-cantrip|xdmg":"spell-scroll-level-"+rank+"|xdmg",tier=rank<=1?"initial":rank<4?"intermediate":"advanced";
 const before=await p.evaluate(({name,sub,level,slug,id,fee,kind,land})=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n===name);S.classConfirmed=true;S.level=level;S.classLevels={[name]:level};S.sub=prog().subs.findIndex(x=>x.n===sub);S.subConfirmed=true;S.spChoices.land=land;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.bgChoice2024={tool:"\u66f8\u6cd5\u7528\u5177"};for(const a of ABILITIES)S.base[a.k]=16;S.skills=new Set();S.gear.items="";S.gear.gold={gp:0};S.cantrips=new Set();S.spellbook=new Set();const ci=castInfo({confirmedGameplay:true}),sp=spells2024ForMode().find(s=>s.identifier===slug),recipe=HouseRulesP0.professionRecipes.find(r=>r.id===id),grants=alwaysPrepared({confirmedGameplay:true});if(S.sub<0||!grants.some(g=>g.n===sp.n&&g.at===level))throw Error("grant fixture");const n=new Set(grants.map(g=>g.n));S.prepared=new Set(spells2024ForMode().filter(s=>s.lv>0&&s.lv<=ci.max&&s.cls.includes(ci.code)&&!n.has(s.n)).slice(0,ci.prep).map(s=>s.n));if(S.prepared.size!==ci.prep||S.prepared.has(sp.n))throw Error("ordinary fixture");S.gear.professionMaterials24={[fee]:1};if(!saveCurrent(true))throw Error("save");go(13);const stats=playStatusSpellcasting()[0],row=(globalThis.SPELLS_2024_TUPLES||[]).find(x=>x[0]===slug),rq=SpellMaterial5R.requirement(row,{scribing:true});return {listed:sp.cls.includes(ci.code),max:ci.max,rank:sp.lv,subIndex:S.sub,spell:sp.n,prepared:[...S.prepared],hours:recipe.hours,component:recipe.scribeSuppliedMaterials||null,priced:recipe.scribePricedMaterial||null,rq:rq?{key:rq.key,costCp:rq.costCp,kind:rq.kind,consumed:rq.consumed}:null,stats:{dc:stats.dc,attack:stats.attack},gold:moneyCp(),slots:JSON.stringify(S.slotsUsed),hp:S.play.hp,ledger:JSON.stringify(S.gear.shopLedger)};},{name,sub,level,slug,id,fee,kind,land});
 assert.equal(before.listed,listed);assert.equal(before.rank,rank);assert(before.max>=rank);
 const open=async()=>{await p.getByRole("button",{name:"\u88fd\u4f5c\u914d\u65b9",exact:true}).click();if(tier!=="initial")await p.locator('[data-hpc-tier="'+tier+'"]').click();await p.locator("#hpcSearch5R").fill(slug.replaceAll("-"," "))};
 const card=p.locator('[data-hpc-recipe="'+id+'"]'),start=()=>card.locator('[data-hpc-work="start"]'),finish=()=>card.locator('[data-hpc-craft="'+id+'"]');
 await open();assert.equal(await card.count(),1,slug);
 if(kind==="priced"){assert(before.priced&&before.rq.kind==="priced");assert(await start().isDisabled(),"missing actual component must block");await p.evaluate(({key,costCp})=>{SpellMaterial5R.addMaterial(S.gear,key,costCp);saveCurrent(true);go(13)},before.rq);await open();}
 assert(!(await start().isDisabled()),"confirmed fixed subclass prepared spell must be eligible "+slug);
 // Never rely on generic grant lists, preview-only flags, or an off-class injected prepared entry.
 await p.evaluate(({spell,listed})=>{S.subConfirmed=false;if(!listed){S.prepared=new Set([...S.prepared].slice(1));S.prepared.add(spell)}go(13)},{spell:before.spell,listed});await open();assert(await start().isDisabled(),"unconfirmed subclass cannot scribe "+slug);
 await p.evaluate(({subIndex,prepared})=>{loadChar(S.id);S.sub=subIndex;S.subConfirmed=true;S.prepared=new Set(prepared);S.classConfirmed=false;go(13)},before);await open();assert(await start().isDisabled(),"unconfirmed parent cannot scribe "+slug);
 await p.evaluate(({prepared})=>{loadChar(S.id);S.classConfirmed=true;S.subConfirmed=true;S.sub=null;S.prepared=new Set(prepared);go(13)},before);await open();assert(await start().isDisabled(),"no selected subclass cannot scribe "+slug);
 await p.evaluate(({subIndex,prepared})=>{loadChar(S.id);S.classConfirmed=true;S.subConfirmed=true;S.sub=subIndex;S.prepared=new Set(prepared);go(13)},before);await open();assert(!(await start().isDisabled()));
 if(slug==="fire-bolt"){await p.evaluate(({name,level})=>{S.level=level-1;S.classLevels={[name]:level-1};go(13)},{name,level});await open();assert(await start().isDisabled(),"prior subclass level must remain blocked even within spell rank");await p.evaluate(()=>{loadChar(S.id);go(13)});await open();assert(!(await start().isDisabled()));}
 // Unknown/invalid land must never fall through to a different grant or an injected off-list cantrip.
 await p.evaluate(({spell,listed,rank})=>{S.spChoices.land="__invalid__";if(!listed&&rank===0)S.cantrips.add(spell);go(13)}, {spell:before.spell,listed,rank});await open();assert(await start().isDisabled(),"invalid land cannot scribe "+slug);
 await p.evaluate(()=>{loadChar(S.id);go(13)});await open();assert(!(await start().isDisabled()));
 await start().click();await card.locator("[data-hpc-log-hours]").fill(String(before.hours));await card.locator('[data-hpc-work="hours"]').click();
 // Real existing land selector switches the validated current grant while work is pending.
 const other=land==="\u8352\u6f20"?"\u6975\u5730":"\u8352\u6f20";
 await p.evaluate(()=>go(6));await p.locator("#landSel").selectOption(other);await p.evaluate(()=>{saveCurrent(true);loadChar(S.id);go(13)});await open();assert(await finish().isDisabled(),"old land grant must block completion "+slug);assert.equal(await p.evaluate(f=>S.gear.professionMaterials24[f],fee),1);
 await p.evaluate(()=>go(6));await p.locator("#landSel").selectOption(land);await p.evaluate(()=>{saveCurrent(true);loadChar(S.id);go(13)});await open();assert(!(await finish().isDisabled()),"restored land must reenable completion"); await p.evaluate(()=>{S.subConfirmed=false;go(13)});await open();assert(await finish().isDisabled(),"must recheck grant at completion");assert.equal(await p.evaluate(f=>S.gear.professionMaterials24[f],fee),1);
 await p.evaluate(()=>{loadChar(S.id);S.subConfirmed=true;go(13)});await open();assert(!(await finish().isDisabled()));
 if(kind==="priced"){await p.evaluate(({key,costCp})=>{SpellMaterial5R.removeMaterial(S.gear,key,costCp);saveCurrent(true);go(13)},before.rq);await open();assert(await finish().isDisabled(),"component removed before completion");assert.equal(await p.evaluate(f=>S.gear.professionMaterials24[f],fee),1);await p.evaluate(({key,costCp})=>{SpellMaterial5R.addMaterial(S.gear,key,costCp);saveCurrent(true);go(13)},before.rq);await open();}
 decline=true;await finish().click();assert.equal(await p.evaluate(f=>S.gear.professionMaterials24[f],fee),1);if(kind==="manual")assert(dialogs.at(-1).includes(before.component),"manual supplied component explicit");
 await finish().click();
 const after=await p.evaluate(({id,itemId,fee,rq})=>{loadChar(S.id);return {q:S.gear.magicItems.find(x=>x.id===itemId)?.qty,rec:MagicItemImport5R.scribeRecord(S,itemId,0),history:S.gear.professionHistory24.at(-1),stock:S.gear.professionMaterials24[fee]||0,componentQty:rq?.kind==="priced"?(S.gear.materials[rq.key]?.[rq.costCp]||0):null,prepared:[...S.prepared],gold:moneyCp(),hp:S.play.hp,slots:JSON.stringify(S.slotsUsed),ledger:JSON.stringify(S.gear.shopLedger)}},{id,itemId,fee,rq:before.rq});
 assert.equal(after.q,1);assert.equal(after.rec.spellId,slug);assert.equal(after.rec.rank,rank);assert.equal(after.rec.casterLevel,level);assert.equal(after.rec.dc,before.stats.dc);assert.equal(after.rec.attack,before.stats.attack);assert.equal(after.stock,0);assert.deepEqual(after.history,{recipeId:id,hours:before.hours,quantity:1,receiptId:receiptId(after.history)});for(const k of ["prepared","gold","hp","slots","ledger"])assert.deepEqual(after[k],before[k],slug+" "+k);if(kind==="priced")assert.equal(after.componentQty,before.rq.consumed?0:1);
 console.log("LAND_NATIVE_CRAFT_PASS",width,slug,kind);
}assert.deepEqual(errors,[]);}finally{await ctx.close()}}}finally{await b.close();server.close()}console.log("LAND_NATIVE_CRAFT_ALL_PASS")})().catch(e=>{console.error(e);server.close();process.exitCode=1});
