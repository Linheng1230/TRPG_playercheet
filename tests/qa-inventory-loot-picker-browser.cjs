"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".webp":"image/webp"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM}:{})});
try{for(const width of [390,1440]){
 const ctx=await b.newContext({viewport:{width,height:900}}),p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof renderFinal==="function"&&!!window.ShopGearLink5R);
 const fixture=async (house=false)=>p.evaluate(house=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="德魯伊");S.classConfirmed=true;S.level=2;S.classLevels={"德魯伊":2};S.sp=SPECIES.find(x=>x.n==="人類");S.bg=BACKGROUNDS.find(x=>x.n==="農夫");S.method="array";for(const a of ABILITIES)S.base[a.k]=a.k==="wis"?16:a.k==="con"?14:10;S.gear.items="原有自訂文字";S.gear.gold={pp:0,gp:100,sp:0,cp:0};S.gear.purchases={};S.gear.shopLedger=[];if(house)S.houseP0={profile:HouseRulesP0.PROFILE,groups:null,choice:null,hp:{},professionChoices:{primary:"alchemy",secondary:"gathering"}};document.querySelector("#fName").value="QA 背包";go(7);if(!saveCurrent(true))throw Error("fixture save");return {gear:JSON.stringify(S.gear),gold:S.gear.gold}},house);
 const f=await fixture(false);
 const picker=p.locator("[data-loot-picker]"),q=picker.locator("[data-loot-query]"),qty=picker.locator("[data-loot-qty]"),results=picker.locator("[data-loot-results]");
 assert.equal(await picker.count(),1);await q.fill("草");
 assert.equal(await results.locator('[data-loot-add="t:草藥工具"]').count(),1);assert(await results.locator('button').count()>1,"all matching internal results");
 await qty.fill("2");await results.locator('[data-loot-add="t:草藥工具"]').click();await q.fill("草藥師工具");await qty.fill("3");await results.locator('[data-loot-add="t:草藥工具"]').click();
 assert.deepEqual(await p.evaluate(()=>({qty:S.gear.purchases["t:草藥工具"],gold:S.gear.gold,ledger:S.gear.shopLedger.filter(r=>r.id==="t:草藥工具"),text:S.gear.items})),{qty:5,gold:f.gold,ledger:Array.from({length:5},()=>({id:"t:草藥工具",cp:0,shopId:null,source:"loot"})),text:"原有自訂文字"});
 const wt=await p.evaluate(()=>MagicItemImport5R.normalWeightSummary(S).rows.filter(r=>r.key==="buy:t:草藥工具"));assert.equal(wt.length,1);assert.equal(wt[0].qty,5);assert.equal(wt[0].source,"持有");
 assert.equal(await q.evaluate(el=>el===document.activeElement),true);assert.equal(await picker.evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
 await p.evaluate(()=>{const id=S.id;loadChar(id);go(7)});assert.equal(await p.evaluate(()=>S.gear.purchases["t:草藥工具"]),5);
 await q.fill("QA不在圖鑑的特殊石頭");await qty.fill("2");await results.locator("[data-loot-custom]").click();
 const editor=p.locator('.pr-inv-custom [data-inv-custom=""]');assert(await editor.isVisible());assert.equal(await editor.locator('[data-inv-field="name"]').inputValue(),"QA不在圖鑑的特殊石頭");assert.equal(await editor.locator('[data-inv-field="qty"]').inputValue(),"2");await editor.locator('[data-inv-save-custom]').click();assert.equal(await p.evaluate(()=>S.gear.items),"原有自訂文字");
 assert.match(await p.locator(".pr-inv-custom").innerText(),/QA不在圖鑑的特殊石頭/);
 await p.evaluate(()=>go(10));await p.locator('[data-refund="t:草藥工具"]').click();assert.equal(await p.evaluate(()=>S.gear.purchases["t:草藥工具"]),4);assert.deepEqual(await p.evaluate(()=>S.gear.gold),f.gold);
 await p.evaluate(()=>go(7));let magic=await p.evaluate(()=>shopCatalog().find(x=>x.marketKind==="magic"&&/治療藥水/.test(x.n)));assert(magic);await q.fill(magic.n);await qty.fill('2');await results.locator('[data-loot-add='+JSON.stringify(magic.id)+']').click();
 assert.equal(await p.evaluate(id=>MagicItemImport5R.rows(S).find(r=>r.id===id)?.qty,magic.magicId),2);assert.equal(await p.evaluate(id=>S.gear.purchases[id]??0,magic.id),0);assert.deepEqual(await p.evaluate(()=>S.gear.gold),f.gold);
 // An actual failure to save does not leave a free item in the character.
 await q.fill("草");await qty.fill("1");await p.evaluate(()=>{window.qaSave=window.saveCurrent;window.saveCurrent=()=>false});try{await results.locator('[data-loot-add="t:草藥工具"]').click();assert.equal(await p.evaluate(()=>S.gear.purchases["t:草藥工具"]),4)}finally{await p.evaluate(()=>{window.saveCurrent=window.qaSave;delete window.qaSave})}

 // Adding a new duplicate from the native loot picker must preserve the already-known, worn attuned copy.
 await fixture(false);const cloakId="cloak-of-protection|xdmg";
 const protectState=()=>p.evaluate(id=>({charId:S.id,qty:S.gear.magicItems.find(x=>x.id===id)?.qty||0,copy:MagicItemImport5R.resolvedAttunedCopy(S,id),attuned:MagicItemImport5R.attuned(S).includes(id),ac:acInfo().total,saves:ABILITIES.map(a=>saveTotal(a.k)),gold:S.gear.gold}),cloakId);
 const initial=await protectState();assert.equal(initial.qty,0);
 await p.locator('[data-magic-open-reference]').click();await p.locator('[data-magic-add='+JSON.stringify(cloakId)+']').click();await p.evaluate(()=>go(7));
 const cloak=p.locator('[data-magic-owned-id='+JSON.stringify(cloakId)+']');await cloak.locator(':scope > summary').click();await cloak.locator('[data-magic-attune]').click();if(!await cloak.locator('[data-magic-quick-wear]').isVisible())await cloak.locator(':scope > summary').click();await cloak.locator('[data-magic-quick-wear]').click();
 const known=await protectState();assert.equal(known.qty,1);assert.equal(known.copy,0);assert.equal(known.attuned,true);assert.equal(known.ac,initial.ac+1);assert.deepEqual(known.saves,initial.saves.map(n=>n+1));
 const cloakLoot=await p.evaluate(id=>shopCatalog().find(x=>x.magicId===id),cloakId);assert(cloakLoot);await q.fill(cloakLoot.n);await qty.fill('1');await results.locator('[data-loot-add='+JSON.stringify(cloakLoot.id)+']').click();
 const duplicate=await protectState();assert.deepEqual(duplicate,{...known,qty:2},'append known attuned copy, no second bonus or coin mutation');
 await p.waitForFunction(({id,cloakId})=>JSON.parse(localStorage.getItem(SK.char(id))||'null')?.gear?.magicItems?.find(x=>x.id===cloakId)?.qty===2,{id:known.charId,cloakId});
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof loadChar==='function'&&!!window.MagicItemImport5R);await p.evaluate(id=>{for(const x of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(x)?.classList.remove('open');loadChar(id);go(7)},known.charId);assert.deepEqual(await protectState(),duplicate);
 await cloak.locator(':scope > summary').click();await cloak.locator('[data-magic-remove]').click();assert.deepEqual(await protectState(),known,'removing only the newer copy preserves original');
 console.log('ATTUNED_LOOT_APPEND_BROWSER_PASS',width);
 await fixture(true);await q.fill("草");assert.equal(await results.locator('[data-loot-add="t:草藥工具"]').count(),1);
 const mats=await p.evaluate(()=>ShopGearLink5R.lootMatches(S,ShopGearLink5R.lootCatalog(S,shopCatalog(),pb()),"草").filter(x=>x.professionMaterial&&!x.paidBase).map(x=>[x.id,x.professionMaterial]));
 assert(mats.length>0,"eligible native herb material must be searchable");{await qty.fill("2");await results.locator('[data-loot-add='+JSON.stringify(mats[0][0])+']').click();assert.equal(await p.evaluate(id=>S.gear.professionMaterials24?.[id]??0,mats[0][1]),2)}
 await p.evaluate(()=>{const u=new URL(location.href);u.searchParams.set("wow-private","1");history.replaceState(null,"",u);renderFinal()});assert.equal(await picker.count(),0);
 await p.evaluate(()=>{const u=new URL(location.href);u.searchParams.delete("wow-private");history.replaceState(null,"",u);S.ruleset="2014";syncRulesetUI();go(7)});assert.equal(await picker.count(),0);
 assert.deepEqual(errors,[]);await ctx.close();console.log("PASS",width,"canonical tool autocomplete + repeated acquisition, no coins, no duplicate, reload, custom editor, no-refund, native magic and save rollback, mode guards");
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
