const {restoreLegacyDraft}=require("./support/legacy-2014-fixture.cjs");
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict'),{chromium}=require('playwright');
const root=process.cwd(),server=http.createServer((q,s)=>{const p=path.resolve(root,'.'+new URL(q.url,'http://x').pathname);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){s.writeHead(404);return s.end()}s.setHeader("Content-Type",({".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8"})[path.extname(p)]||"application/octet-stream");fs.createReadStream(p).pipe(s)});
const snapshot=p=>p.evaluate(()=>{const {ts,...rest}=serialize(); if(rest.gear && rest.gear.purchases===undefined)rest.gear={...rest.gear,purchases:{}};return JSON.stringify(rest)});
const log=[],check=async(p,q,type,id,selector,extra)=>{
 console.log('checking '+q+' / '+type); p.setDefaultTimeout(6000); const before=await snapshot(p),input=p.locator('#globalSearch5RInput');
 await input.fill(q);
 const rows=await p.evaluate(q=>GlobalSearch5R.results(q),q);
 const i=rows.findIndex(r=>r.type===type&&(id===null||r.id===id||r.id.includes(id)));
 assert(i>=0,q+': result missing '+JSON.stringify(rows));
 await p.locator('[data-gs-index="'+i+'"]').click();
 if(selector)await p.locator(selector).first().waitFor({state:'visible',timeout:5000});
 if(extra)await extra(p,rows[i]);
 assert.equal(await snapshot(p),before,q+': character mutation');
 log.push({q,type,id:rows[i].id});
};
const catalogueFailures=[];
async function catalogueSearchFields(browser,url){
 const failures=catalogueFailures,base=new URL(url);
 for(const width of [390,1440]){
 const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce",serviceWorkers:"block"});
 await ctx.route("**/*",r=>{const req=r.request(),u=new URL(req.url());return req.method()==="GET"&&u.origin===base.origin&&u.pathname.startsWith("/")?r.continue():r.abort()});assert.equal(typeof ctx.routeWebSocket,"function");await ctx.routeWebSocket("**/*",ws=>ws.close());
 const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(15000);p.on("pageerror",e=>errors.push(e.message));
 try{
 await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0?.professionOptions&&!!window.GlobalSearch5R);
 if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();
 await p.evaluate(()=>{document.getElementById("rulesetModal")?.classList.remove("open");document.getElementById("rosterModal")?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="\u6230\u58eb");S.classConfirmed=true;S.classLevels={[S.cls.n]:1};S.sp=SPECIES[0];S.bg=BACKGROUNDS[0];for(const a of ABILITIES)S.base[a.k]=12;go(2);update();saveCurrent(true);GlobalSearch5R.rebuild()});
 const input=p.locator("#globalSearch5RInput"),cat=p.locator("#houseProfessionCatalog5R"),localQ=cat.locator("#hpcSearch5R");
 const snapshot=()=>p.evaluate(()=>{const {ts,...rest}=serialize();if(rest.gear&&rest.gear.purchases===undefined)rest.gear={...rest.gear,purchases:{}};return JSON.stringify(rest)});
 const result=async(q,type,id)=>{await input.fill(q);const all=await p.evaluate(q=>({rows:GlobalSearch5R.results(q),total:GlobalSearch5R.total(q)}),q);const i=all.rows.findIndex(r=>r.type===type&&r.id===id);console.log("GLOBAL_QUERY",width,type,id,JSON.stringify(q),"count="+(i<0?0:1),"total="+all.total);return {i,all}};
 const missing=async(q,type,id,label)=>{const {i,all}=await result(q,type,id);if(i<0)failures.push({width,label,id,q,total:all.total});else {assert(await p.locator('[data-gs-index="'+i+'"]').isVisible());await p.locator('[data-gs-index="'+i+'"]').click();await cat.locator('article[data-hpc-'+type+'="'+id+'"]').waitFor({state:"visible"})}};
 const baseline=async(q,type,id)=>{const {i}=await result(q,type,id);assert(i>=0,"baseline name search "+id);await p.locator('[data-gs-index="'+i+'"]').click();const target=cat.locator('[data-hpc-'+type+'="'+id+'"]');await target.waitFor({state:"visible"});await target.evaluate(el=>{if(!el.dataset.hpcRecipe&&!el.dataset.hpcMaterial)throw Error("wrong exact identity")});return target};
 const officialStaff="srd52.staff-of-striking",staff="srd52.paid-base.staff-of-striking",bottle="classic-wow.item.3371",smoke="house.recipe.smoke-bomb",locked="house.recipe.potion-greater-healing";
 const label1="\u53e6\u884c\u88fd\u4f5c",label2="\u5408\u683c\u7a7a\u74f6",effect1="\u653b\u64ca\u6aa2\u5b9a\u8207\u50b7\u5bb3\u64f2\u9ab0",effect2="\u5f37\u98a8\u5439\u6563";
 const names=await p.evaluate(({staff,bottle,officialStaff,smoke,locked})=>({staff:HouseRulesP0.professionMaterials.find(m=>m.id===staff),bottle:HouseRulesP0.professionMaterials.find(m=>m.id===bottle),recipe:HouseRulesP0.professionRecipes.find(r=>r.id===officialStaff),smoke:HouseRulesP0.professionRecipes.find(r=>r.id===smoke),locked:HouseRulesP0.professionRecipes.find(r=>r.id===locked)}),{staff,bottle,officialStaff,smoke,locked});
 assert(names.staff.acquisition.includes(label1)&&names.bottle.acquisition.includes(label2)&&names.smoke.effect.includes(effect2));
 const noHouse=await snapshot();
 let card=await baseline(names.staff.name,"material",staff);assert((await card.innerText()).includes(label1));
 // The selected exact ID must be accessible; duplicate base rows are advisory unless navigation really fails.
 const sameName=await cat.locator("[data-hpc-material]").count();console.log("GLOBAL_DUPLICATE_NAV",width,staff,"rows="+sameName,"exact="+await card.count());
 await localQ.fill(names.staff.name+" "+label1);assert.equal(await card.count(),1,"native material combined query works");
 await missing(names.staff.name+" "+label1,"material",staff,"official acquisition");
 card=await baseline("Staff of Striking","recipe",officialStaff);assert((await card.innerText()).includes(effect1),"effect appears in actual recipe card");
 await localQ.fill("Staff of Striking "+effect1);assert.equal(await card.count(),1,"native recipe combined query works");
 await missing("Staff of Striking "+effect1,"recipe",officialStaff,"official effect");
 assert.equal((await result(label2,"material",bottle)).i,-1,"ordinary 2024 never exposes trial bottle");
 assert.equal((await result(names.smoke.name,"recipe",smoke)).i,-1,"ordinary 2024 never exposes trial recipe");
 assert.equal(await snapshot(),noHouse,"ordinary search no character mutation");
 const duplicateGroups=[
 ["staff-of-charming","staff-of-healing","staff-of-fire","staff-of-frost","staff-of-power","staff-of-swarming-insects","staff-of-the-woodlands","staff-of-the-magi","staff-of-the-python","staff-of-striking","staff-of-thunder-and-lightning","weapon-plus-1-quarterstaff"],
 ["horn-of-valhalla-silver","horn-of-valhalla-brass","horn-of-valhalla-bronze","horn-of-valhalla-iron","horn-of-blasting"],
 ["dagger-of-venom","weapon-plus-1-dagger"],["mace-of-smiting","weapon-plus-1-mace"]];
 for(const group of duplicateGroups){
  const ids=group.map(k=>"srd52.paid-base."+k);
  const meta=await p.evaluate(({ids,group})=>({materials:ids.map(id=>HouseRulesP0.professionMaterials.find(m=>m.id===id)),recipes:group.map(k=>HouseRulesP0.professionRecipes.find(r=>r.id==="srd52."+k))}),{ids,group});
  assert.equal(new Set(meta.materials.map(m=>m.name)).size,1);
  const name=meta.materials[0].name,seen=[];
  await input.fill(name);
  const results=await p.evaluate(q=>GlobalSearch5R.results(q),name);
  for(let n=0;n<ids.length;n++){
   const id=ids[n],i=results.findIndex(r=>r.type==="material"&&r.id===id);
   assert(i>=0,name+": missing exact id "+id);
   const button=p.locator('[data-gs-index="'+i+'"]');
   const label=await button.innerText();seen.push(label);
   assert(label.includes(meta.recipes[n].name),"same-name material result must show its eligible corresponding recipe: "+id);
  }
  assert.equal(new Set(seen).size,ids.length,"all same-name result labels distinguishable");
  for(let n=0;n<ids.length;n++){
   const id=ids[n];await input.fill(name);
   const i=await p.evaluate(({name,id})=>GlobalSearch5R.results(name).findIndex(x=>x.type==="material"&&x.id===id),{name,id});
   assert(i>=0);await p.locator('[data-gs-index="'+i+'"]').click();
   const cards=cat.locator("article[data-hpc-material]");
   const target=cat.locator('[data-hpc-material="'+id+'"]');
   await target.waitFor({state:"visible"});assert.equal(await cards.count(),1,"global selection focuses only exact material id");
   assert((await target.locator("[data-hpc-base-use]").innerText()).includes(meta.recipes[n].name));
   assert.equal(await target.locator('[data-hpc-stock="'+id+'"]').innerText(),"0");
   assert.equal(await snapshot(),noHouse,"duplicate focus never mutates character");
  }
  await localQ.fill("");await localQ.fill(name);
  assert.deepEqual((await cat.locator("article[data-hpc-material]").evaluateAll(rows=>rows.map(x=>x.dataset.hpcMaterial))).filter(id=>ids.includes(id)).sort(),ids.slice().sort(),"manual search restores all same-name materials");
 }

 // Official reference-only scrolls use exactly the same displayed-field matcher.
 const refs=await p.evaluate(()=>HouseRulesP0.professionOfficialReferenceRecipes.filter(x=>x.referenceOnly));
 assert.equal(refs.length,14);assert.equal(new Set(refs.map(x=>x.id)).size,14);
 const refBefore=await snapshot(),firstRef=refs[0];
 await input.fill(firstRef.name);
 const fi=await p.evaluate(({name,id})=>GlobalSearch5R.results(name).findIndex(r=>r.type==="recipe"&&r.id===id),firstRef);assert(fi>=0);
 await p.locator('[data-gs-index="'+fi+'"]').click();
 await p.locator('[data-official-craft-recipe="'+firstRef.id+'"]').waitFor({state:"visible"});
 const refCases=refs.flatMap(r=>[["name",r.name],["english",r.english],["effect",r.name+" "+r.effect.split(/[\uff0c\u3002\uff1b]/)[0]],["fee",r.name+" "+r.materialSummary.split(/[\uff0c\u3002]/)[0]],["requirement",r.name+" "+r.requirement.slice(0,4)],["source",r.name+" "+r.sourceLabel]].map(([field,q])=>({id:r.id,field,q})));
 const refResults=await p.evaluate(cases=>{
   const qi=document.querySelector("[data-recipe-query]"),cards=[...document.querySelectorAll("[data-official-craft-recipe]")];
   const run=q=>{qi.value=q;qi.dispatchEvent(new Event("input",{bubbles:true}));};
   const rows=cases.map(({id,field,q})=>{run(q);return{id,field,q,local:cards.some(c=>c.dataset.officialCraftRecipe===id&&!c.hidden&&getComputedStyle(c).display!=="none"),global:GlobalSearch5R.results(q).some(r=>r.type==="recipe"&&r.id===id)}});run("");return rows;
 },refCases);
 for(const r of refResults){if(!r.local||!r.global)catalogueFailures.push({width,label:"official-reference-fields",...r});}
 let routes=0;
 for(const entry of refCases.filter(r=>r.field==="source"||r.field==="effect")){
   await input.fill(entry.q);const n=await p.evaluate(({id,q})=>GlobalSearch5R.results(q).findIndex(r=>r.type==="recipe"&&r.id===id),entry);
   if(n<0){catalogueFailures.push({width,label:"official-reference-route",...entry});continue;}
   await p.locator('[data-gs-index="'+n+'"]').click();const target=p.locator('[data-official-craft-recipe="'+entry.id+'"]');await target.waitFor({state:"visible"});assert.equal(await target.count(),1);assert.equal(await target.locator("[data-hpc-track],[data-hpc-craft]").count(),0);assert.equal(await snapshot(),refBefore);routes++;
 }
 const refQuery=p.locator("[data-recipe-query]"),refCategory=p.locator("[data-recipe-category]");
 await refQuery.fill("");assert.equal(await p.locator("[data-official-craft-recipe]:visible").count(),14);
 await refCategory.selectOption(firstRef.category);assert.equal(await p.locator("[data-official-craft-recipe]:visible").count(),14);
 for(let level=1;level<=9;level++){
  await refQuery.fill("Spell Scroll Level "+level);
  assert.deepEqual(await p.locator("[data-official-craft-recipe]:visible").evaluateAll(cards=>cards.map(c=>c.dataset.officialCraftRecipe)),["srd52.spell-scroll-"+level],"exact numeric level must not match adjacent levels as typos");
 }
 await refQuery.fill("Drawmijx Instant Summons Scroll");
 assert.equal(await p.locator('[data-official-craft-recipe="srd52.scribe-reference.drawmijs-instant-summons"]:visible').count(),1,"one-edit fallback remains available without precise results");
 await refQuery.fill("NO-MATCH-REFERENCE-QA");assert.equal(await p.locator("[data-official-craft-recipe]:visible").count(),0);
 await refQuery.fill("");await refCategory.selectOption("");assert.equal(await p.locator("[data-official-craft-recipe]:visible").count(),14);
 assert.equal(await snapshot(),refBefore);console.log("REFERENCE_SEARCH_FIELDS",width,refResults.filter(r=>r.local).length,refResults.filter(r=>r.global).length,"routes",routes);
 await p.evaluate(()=>{go(2);update()});await p.locator("#enableHouseP0").click();
 await p.evaluate(()=>{S.houseP0.professionChoices={primary:"alchemy",secondary:"gathering"};S.gear=HouseRulesP0.reconcileProfessionToolGear(S.gear,S.houseP0.professionChoices);S.gear.professionMaterials24={};syncRulesetUI();saveCurrent(true);GlobalSearch5R.rebuild()});
 const house=await snapshot();
 card=await baseline(names.bottle.name,"material",bottle);assert((await card.innerText()).includes(label2));assert.equal(await card.locator('[data-hpc-stock="'+bottle+'"]').innerText(),"0");
 await localQ.fill(label2);assert.equal(await card.count(),1,"native bottle acquisition query works despite zero stock");
 await missing(label2,"material",bottle,"trial acquisition");
 card=await baseline(names.smoke.name,"recipe",smoke);assert((await card.innerText()).includes(effect2),"effect appears in actual trial card");await localQ.fill(names.smoke.name+" "+effect2);assert.equal(await card.count(),1);
 await missing(names.smoke.name+" "+effect2,"recipe",smoke,"trial effect");
 assert.equal((await result(names.locked.name,"recipe",locked)).i,-1,"locked recipe cannot be indexed at Lv1");
 assert.equal(await snapshot(),house,"house search no character mutation");
 assert.deepEqual(errors,[]);console.log("CONTROLS_PASS",width);
 }finally{await ctx.close()}

 }
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/index.html',browser=await chromium.launch(process.platform==="win32"?{headless:true,channel:"chrome"}:{headless:true,executablePath:process.env.QA_BROWSER||undefined});
 try{
 await catalogueSearchFields(browser,url);
 // Deliberately withhold two optional modules. Native search must work before
 // their responses arrive, then presentation enhancements must recover.
 const weak=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const held=new Set(),weakErrors=[];weak.on('pageerror',e=>weakErrors.push(e.message));
 let release;const barrier=new Promise(r=>release=r);
 await weak.route(/\/assets\/(?:damage-semantic-5r|site-update-notice)\.js(?:\?|$)/,async route=>{held.add(new URL(route.request().url()).pathname.split('/').pop());await barrier;await route.continue()});
 try{
  await weak.goto(url,{waitUntil:'domcontentloaded',timeout:20000});
  assert.equal(held.size,2,'both optional modules must still be withheld');
  if(await weak.locator('#firstVisitExpert').isVisible())await weak.locator('#firstVisitExpert').click();
  if(await weak.locator('#rulesetModal [data-ruleset="2024"]').isVisible())await weak.locator('#rulesetModal [data-ruleset="2024"]').click();
  if(await weak.locator('#closeRuleset').isVisible())await weak.locator('#closeRuleset').click();
  await check(weak,'Fireball','spell',null,'#sref-\u706b\u7403\u8853.flash');
  assert.equal(await weak.evaluate(()=>!!window.ZIZI_DAMAGE_SEMANTICS_5R),false,'search works before semantic module arrives');
  release();
  await weak.waitForFunction(()=>!!window.ZIZI_DAMAGE_SEMANTICS_5R);
  await weak.waitForFunction(()=>!!document.querySelector('#sref-\u706b\u7403\u8853 .damage-semantic'));
  assert.deepEqual(weakErrors,[]);
  log.push({optionalResourcesNonblocking:true,lateDecorationRecovered:true});
 }finally{release();await weak.close()}
 const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const startupRequests=[];
 p.on('request',r=>startupRequests.push(new URL(r.url()).pathname));
 const legacyRequests=()=>startupRequests.filter(x=>x.endsWith('/spells-phb-2014.json')).length;
 await p.goto(url,{waitUntil:'networkidle'});if(await p.locator('#firstVisitExpert').isVisible())await p.locator('#firstVisitExpert').click();if(await p.locator('#rulesetModal [data-ruleset="2024"]').isVisible())await p.locator('#rulesetModal [data-ruleset="2024"]').click();if(await p.locator('#closeRuleset').isVisible())await p.locator('#closeRuleset').click();
 assert.equal(legacyRequests(),0,'2024 startup must not fetch 2014 metadata');
 assert.equal(startupRequests.filter(x=>x.includes('/species-watercolor/')).length,0,'hidden species art must not load at creator startup');
 await check(p,'Fireball','spell','火球術','#sref-火球術.flash');
 await check(p,'Cloak of Protection','item','cloak-of-protection|xdmg','.item-card[open] .pr-name',async p=>assert.match(await p.locator('.item-card[open] .pr-name').first().textContent(),/Cloak of Protection/));
 await check(p,'Giant Constrictor Snake','creature','giant-constrictor-snake|xmm','.creature-card[open] .pr-name',async p=>assert.match(await p.locator('.creature-card[open] .pr-name').first().textContent(),/Giant Constrictor Snake/));
 await check(p,'Fighter','class','戰士','#cr5rDetail',async p=>assert.equal(await p.evaluate(()=>classRefState5R.className),'戰士'));
 await check(p,'Ranger','class','遊俠','#cr5rDetail',async p=>assert.equal(await p.evaluate(()=>classRefState5R.className),'遊俠'));
 await check(p,'Beast Master','subclass','遊俠|','#cr5rTimeline',async (p,r)=>assert.equal(await p.evaluate(()=>classRefState5R.className+"|"+classRefState5R.subName),r.id));
 await check(p,'Human','species','人類','.catalog-reference-grid .asi-block.flash',async p=>assert.match(await p.locator('.catalog-reference-grid .asi-block.flash h3').textContent(),/Human/));
 await check(p,'Soldier','background',null,'.catalog-reference-grid .asi-block.flash',async p=>assert.match(await p.locator('.catalog-reference-grid .asi-block.flash h3').textContent(),/Soldier/));
 await check(p,'Alert','feat','alert','tr[data-gfeat-id="alert"].flash');
 await check(p,'Rage','ability',null,'.ability-ref-card[open]',async (p,r)=>assert.equal(await p.locator('.ability-ref-card[open] .ability-ref-name').first().textContent(),r.name));
 await check(p,'Longsword','equipment','w:長劍','#refBody tr.flash',async p=>assert.match(await p.locator('#refBody tr.flash').first().textContent(),/長劍/));
 await check(p,'Shield','equipment','a:盾牌','.shop-item.flash [data-buy="a:盾牌"]');
 await check(p,"Alchemist's Supplies",'equipment',"Alchemist's Supplies",'.tool-ref-card[open]',async p=>assert.match(await p.locator('.tool-ref-card[open] .pr-name').textContent(),/Alchemist's Supplies/));
 await check(p,'Grappled','condition',null,'.rc-card[open]',async p=>assert.match(await p.locator('.rc-card[open] summary').textContent(),/Grappled/));
 await check(p,'Dash','rule',null,'.rc-card[open]',async p=>assert.match(await p.locator('.rc-card[open] summary').textContent(),/Dash/));
 // Verify repeated cross-catalog navigation, not just a single lucky open.
 for(let i=0;i<3;i++){
  await check(p,"Alchemist's Supplies",'equipment',"Alchemist's Supplies",'.tool-ref-card[open]');
  await check(p,'Grappled','condition','Grappled','.rc-card[open]',async p=>assert.equal(await p.locator('.rc-card[open] summary > span').first().textContent(),'Grappled'));
  await check(p,'Dash','rule','Dash','.rc-card[open]',async p=>assert.equal(await p.locator('.rc-card[open] summary > span').first().textContent(),'Dash'));
 }
 // Deterministic stale native-search timer: switch catalogs in the same browser task.
 await check(p,"Alchemist's Supplies",'equipment',"Alchemist's Supplies",'.tool-ref-card[open]');
 const beforeStale=await snapshot(p);
 await p.locator('#globalSearch5RInput').fill('Grappled');
 await p.evaluate(()=>{
  const q=document.querySelector('#toolRefQ');
  if(!q)throw Error('missing native tool search');
  q.value='Alchemist';q.dispatchEvent(new Event('input',{bubbles:true}));
  const result=[...document.querySelectorAll('[data-gs-index]')].find(n=>n.textContent.includes('Grappled'));
  if(!result)throw Error('missing Grappled result');
  result.click();
 });
 await p.waitForFunction(()=>!LIVE_SEARCH_TIMERS.has('toolRefQ'));
 assert.equal(await p.locator('.rc-card[open] summary > span').first().textContent(),'Grappled','stale tool search must not close target');
 assert.equal(await snapshot(p),beforeStale,'stale timer transition mutated character');
 log.push({staleNativeTimer:true});
 const official=await p.evaluate(()=>({count:GlobalSearch5R.count(),alchemy:GlobalSearch5R.results('alchemy').filter(x=>x.type==='profession')}));
 assert.equal(official.alchemy.length,0);
 // Search upgrade (2026-12-27): shared token-AND matching, body-before-derived
 // ranking, raised cap with total count, zero-result suggestions.
 const up=await p.evaluate(()=>({
  heal:GlobalSearch5R.results('治療 傷勢').map(x=>x.name),
  fire:GlobalSearch5R.results('火球 傷害').map(x=>x.name),
  cloak:GlobalSearch5R.results('cloak protection').map(x=>x.name+':'+x.type),
  cloakZh:GlobalSearch5R.results('斗篷').map(x=>x.name+':'+x.type),
  healZh:GlobalSearch5R.results('治療').map(x=>x.name+':'+x.type),
  kit:GlobalSearch5R.results('herbalismkit').map(x=>x.name+':'+x.type),
  broad:(()=>{for(const q of ['龍','藥水','戒指','卷軸','治療','護甲','武器']){const t=GlobalSearch5R.total(q);if(t>36)return {q,t,n:GlobalSearch5R.results(q).length}}return null})()
 }));
 assert(up.heal.includes('療傷術'),'token AND + shared alias: 治療 傷勢 finds 療傷術: '+JSON.stringify(up.heal));
 assert.equal(up.fire.length,0,'global index is name-only: 火球 傷害 has no name match (body match lives in the spell compendium; suggestions cover it below)');
 assert.equal(up.cloak[0],'防護斗篷:item','cloak protection (missing "of") finds Cloak of Protection first: '+JSON.stringify(up.cloak));
 assert(up.cloakZh.slice(0,5).includes('防護斗篷:item'),'斗篷 body entry 防護斗篷 in front segment: '+JSON.stringify(up.cloakZh.slice(0,6)));
 const lastBodyIdx=up.cloakZh.reduce((m,x,i)=>/:recipe$|:material$/.test(x)?m:i,-1),firstDerivedIdx=up.cloakZh.findIndex(x=>/:recipe$|:material$/.test(x));
 assert(firstDerivedIdx===-1||firstDerivedIdx>lastBodyIdx,'derived entries rank after body entries for 斗篷: '+JSON.stringify(up.cloakZh));
 assert(up.healZh.some(x=>x.startsWith('治療藥水')),'治療 body entry 治療藥水 present: '+JSON.stringify(up.healZh));
 assert(up.healZh.indexOf('治療藥水:item')<up.healZh.findIndex(x=>/:recipe$|:material$/.test(x)),'治療藥水 body ranks before derived entries: '+JSON.stringify(up.healZh));
 assert(up.kit.some(x=>x.includes('草藥')),'herbalismkit finds herbalism kit entries: '+JSON.stringify(up.kit));
 assert(up.broad&&up.broad.n===36,'broad query capped at 36 with total reported: '+JSON.stringify(up.broad));
 await p.locator('#globalSearch5RInput').fill(up.broad.q);
 await p.locator('[data-gs-index]').first().waitFor();
 assert.equal(await p.locator('[data-gs-index]').count(),36,'broad query renders 36 rows');
 const countText=await p.locator('.gs5r-count').textContent();
 assert(countText.includes('共 '+up.broad.t+' 項'),'count line shows total '+up.broad.t+': '+countText);
 await p.locator('#globalSearch5RInput').fill('火球 傷害');
 await p.locator('.gs5r-empty').waitFor();
 const sugNames=await p.locator('[data-gs-suggest] .gs5r-name').allTextContents();
 assert(sugNames.length>0&&sugNames.some(n=>n.includes('火球術')),'zero-result suggestions for 火球 傷害 include 火球術: '+JSON.stringify(sugNames));
 log.push({searchUpgrade:{broad:up.broad,suggestions:sugNames}});
 await p.locator('#btnRuleset').click();await p.locator('#houseRulesEntry').click();
 assert(await p.evaluate(()=>houseP0Enabled()));
 await check(p,'alchemy','profession','alchemy','[data-profession-card="alchemy"].flash');
 for(const tool of ['smithing','crafting','cooking']){
  await check(p,tool,'profession',tool,'[data-profession-card="craft"].flash');
  await p.locator('[data-profession-card="craft"].flash').waitFor({state:'detached',timeout:3000});
 }
 const house=await p.evaluate(()=>GlobalSearch5R.count());
 assert(house>=official.count+60,'professions + mass house materials indexed; official already indexed, locked recipes excluded');
 await restoreLegacyDraft(p);
 assert.equal(await p.evaluate(()=>S.ruleset),'2014');
 assert(await p.evaluate(async()=>{const a=loadSpellMeta14(),b=loadSpellMeta14();return await a===true&&await b===true}),'2014 metadata loaded');
 assert.equal(legacyRequests(),1,'2014 metadata loads once on entry');
 const legacy=await p.evaluate(()=>({count:GlobalSearch5R.count(),item:GlobalSearch5R.results('Cloak of Protection'),creature:GlobalSearch5R.results('Giant Constrictor Snake'),profession:GlobalSearch5R.results('alchemy'),fireball:GlobalSearch5R.results('Fireball')}));
 assert(!legacy.item.some(x=>x.type==='item'));assert(!legacy.creature.some(x=>x.type==='creature'));assert(!legacy.profession.some(x=>x.type==='profession'));assert(legacy.fireball.some(x=>x.type==='spell'));
 await check(p,'Fireball','spell','火球術','#sref-火球術.flash');
 await p.locator('#btnRuleset').click();await p.locator('[data-ruleset="2024"]').click();assert.equal(await p.evaluate(()=>GlobalSearch5R.count()),official.count);
 assert.equal(await p.evaluate(()=>loadSpellMeta14()),true);
 assert.equal(legacyRequests(),1,'resolved legacy metadata must not be downloaded again');
 log.push({legacyModeDemandLoad:true,hiddenSpeciesArtDeferred:true});
 assert.deepEqual(errors,[]);
 console.log('checking keyboard/IME'); const keyInput=p.locator('#globalSearch5RInput');
 await p.keyboard.press('Control+K'); assert.equal(await keyInput.evaluate(el=>document.activeElement===el),true);
 await keyInput.fill('Fireball'); await keyInput.press('ArrowDown'); assert.equal(await keyInput.getAttribute('aria-activedescendant'),'gs5r-option-0'); await keyInput.press('Enter');
 await p.locator('#sref-\u706b\u7403\u8853.flash').waitFor({state:'visible'});
 await keyInput.fill('Fireball'); await keyInput.press('Escape'); assert.equal(await p.locator('#globalSearch5RResults').isVisible(),false);
 await keyInput.focus();
 await p.evaluate(()=>{const i=document.querySelector('#globalSearch5RInput');i.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));i.value='\u706b';i.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));});
 assert.equal(await p.locator('#globalSearch5RResults').isVisible(),false);
 await p.evaluate(()=>document.querySelector('#globalSearch5RInput').dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
 assert(await p.locator('[data-gs-index]').count()); assert(await p.locator('#btnNewPlayerGuide').isVisible());
 await p.close();
 console.log('checking saved fixture'); const saved=await browser.newPage({viewport:{width:1440,height:900}});saved.on('pageerror',e=>errors.push(e.message));
 const fixture=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/legacy-wizard.json'),'utf8')).save;
 await saved.goto(url,{waitUntil:'networkidle'});if(await saved.locator('#firstVisitExpert').isVisible())await saved.locator('#firstVisitExpert').click();if(await saved.locator('#rulesetModal [data-ruleset="2024"]').isVisible())await saved.locator('#rulesetModal [data-ruleset="2024"]').click();
 const loaded=await saved.evaluate(f=>{resetAll();const r=deserialize(f);if(!r.ok)return r;renderFinal();renderSpells();return {ok:saveCurrent(true),id:S.id,cls:S.cls?.n,level:S.level};},fixture);assert(loaded.ok&&loaded.cls&&loaded.level>1,JSON.stringify(loaded));
 await saved.reload({waitUntil:'networkidle'});assert.equal(await saved.evaluate(()=>S.id),loaded.id);
 const beforeSaved=await snapshot(saved);
 await check(saved,'Fireball','spell',null,'#sref-\u706b\u7403\u8853.flash');
 await check(saved,'Cloak of Protection','item','cloak-of-protection|xdmg','.item-card[open] .pr-name');
 await check(saved,'Shield','equipment',null,'.shop-item.flash');
 assert.equal(await snapshot(saved),beforeSaved,'saved character changed after search');
 assert(await saved.evaluate(()=>saveCurrent(true)));
 await saved.reload({waitUntil:'networkidle'});assert.equal(await snapshot(saved),beforeSaved,'saved character changed after reload');
 await saved.close();assert.deepEqual(errors,[]);log.push({savedFixture:'legacy-wizard.json',class:loaded.cls,level:loaded.level,roundTrip:true});
 const w=await browser.newPage({viewport:{width:390,height:844}});await w.goto(url+'?wow-private=1',{waitUntil:'networkidle'});
 // WoW rules option: search indexes the WoW catalogue (source-labelled)
 // (13 classes + 40 specializations + 16 species chapters + 5 branches = 74).
 assert.equal(await w.evaluate(()=>GlobalSearch5R.count()),74,'wow catalogue count'); // 74 names, no pending-authorization placeholder
 const wowRows=await w.evaluate(()=>({cls:GlobalSearch5R.results('死亡騎士'),spec:GlobalSearch5R.results('血魄'),sp:GlobalSearch5R.results('哈拉尼爾'),br:GlobalSearch5R.results('血精靈'),fire:GlobalSearch5R.results('Fireball')}));
 assert(wowRows.cls.some(x=>x.type==='wowClass'&&x.id==='wow-class:death-knight'),JSON.stringify(wowRows.cls));
 assert(wowRows.spec.some(x=>x.type==='wowSpec'&&x.id==='wow-spec:death-knight.blood'),JSON.stringify(wowRows.spec));
 assert(wowRows.sp.some(x=>x.type==='wowSpecies'),JSON.stringify(wowRows.sp));
 assert(wowRows.br.some(x=>x.type==='wowBranch'),JSON.stringify(wowRows.br));
 assert.equal(wowRows.fire.length,0,'core 2024 entries must not masquerade as WoW');
 if(await w.locator('#firstVisitExpert').isVisible())await w.locator('#firstVisitExpert').click();
 if(await w.locator('#closeRuleset').isVisible())await w.locator('#closeRuleset').click();
 await w.locator('#globalSearch5RInput').fill('血魄');
 await w.locator('[data-gs-index]').first().click();
 assert.equal(await w.evaluate(()=>document.getElementById('wowDlcReadiness').open),true,'wow result opens public catalogue');
 assert.equal(await w.evaluate(()=>document.querySelector('[data-wow-catalog="specializations"]').open),true,'specializations section expands');
 // Loading an ordinary valid save from the roster must exit WoW browsing.
 const regular=await w.evaluate(()=>{resetState();S.ruleset="2024";S.cls=CLASSES.find(x=>x.n==="戰士");S.classConfirmed=true;S.level=1;S.classLevels={"戰士":1};S.bg=BACKGROUNDS[0];S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];for(const a of ABILITIES)S.base[a.k]=12;document.getElementById("fName").value="普通測試角色";return serialize()});
 await w.evaluate(()=>document.getElementById("wowDlcReadiness").close());
 const after=await w.evaluate(o=>{const r=deserialize(o);return {ok:r.ok,query:new URLSearchParams(location.search).get("wow-private"),fire:GlobalSearch5R.results("Fireball"),wow:GlobalSearch5R.results("血魄")}},regular);
 assert(after.ok);assert.equal(after.query,null);assert(after.fire.some(x=>x.type==="spell"));assert.equal(after.wow.filter(x=>x.type==="wowSpec").length,0);
 const stateOnly=await w.evaluate(()=>{S.wowClassId="death-knight";const r={count:GlobalSearch5R.count(),fire:GlobalSearch5R.results("Fireball")};S.wowClassId=null;return r});
 assert.equal(stateOnly.count,74);assert.equal(stateOnly.fire.length,0);
 await w.close();
 // ...and WoW names never leak into the D&D 2024 index.
 const dnd=await browser.newPage({viewport:{width:390,height:844}});await dnd.goto(url,{waitUntil:'networkidle'});
 assert.equal(await dnd.evaluate(()=>GlobalSearch5R.results('死亡騎士').filter(x=>x.type.startsWith('wow')).length),0,'wow names isolated from 2024 search');
 await dnd.close();
 for(const width of [320,390,1440]){
  const v=await browser.newPage({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500});await v.goto(url,{waitUntil:'networkidle'});if(await v.locator('#firstVisitExpert').isVisible())await v.locator('#firstVisitExpert').click();if(await v.locator('#rulesetModal [data-ruleset="2024"]').isVisible())await v.locator('#rulesetModal [data-ruleset="2024"]').click();if(await v.locator('#closeRuleset').isVisible())await v.locator('#closeRuleset').click();
  await v.locator('#globalSearch5RInput').fill('Fireball');await v.locator('[data-gs-index]').first().waitFor();
  assert.equal(await v.locator('[data-gs-index]').first().locator('.gs5r-name').textContent(),'\u706b\u7403\u8853','canonical spell result label');
  assert.equal(await v.locator('[data-gs-index]').first().locator('.gs5r-type').textContent(),'\u6cd5\u8853','Traditional Chinese result category');
  const layout=await v.evaluate(()=>{const r=document.querySelector('#globalSearch5RInput').getBoundingClientRect(),d=document.querySelector('#globalSearch5RResults').getBoundingClientRect();return {width:innerWidth,input:r.width,inputLeft:r.left,inputRight:r.right,resultsLeft:d.left,resultsRight:d.right,documentWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth}});
  assert(layout.input>=120&&layout.inputLeft>=0&&layout.inputRight<=width&&layout.resultsLeft>=0&&layout.resultsRight<=width&&layout.documentWidth<=width&&layout.clientWidth===width,JSON.stringify(layout));
  if(process.env.QA_SCREENSHOTS)await v.screenshot({path:path.join(process.env.QA_SCREENSHOTS,'search-'+width+'.png')});
  log.push({layout});await v.close();
 }
 assert.deepEqual(catalogueFailures,[],"global catalogue acquisition/effect search matches native cards without changing character state or revealing locked/other-mode rows");
 console.log(JSON.stringify({pass:true,official:official.count,house,legacy:legacy.count,checks:log,errors},null,2).replace(/[^\x00-\x7f]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e.stack||e);server.close();process.exit(1)});
