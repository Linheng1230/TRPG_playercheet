"use strict";
const assert=require("node:assert/strict");
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const reports=process.env.QA_EVIDENCE_DIR||path.join(root,"tmp","play-action-deck");
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2"};
async function startServer(){
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,"http://localhost");
  const p=path.resolve(root,"."+decodeURIComponent(url.pathname));
  const relative=path.relative(root,p);
  if(relative.startsWith("..")||path.isAbsolute(relative)){res.writeHead(403);res.end();return}
  fs.readFile(p,(err,data)=>{
   if(err){res.writeHead(404);res.end();return}
   res.setHeader("Content-Type",(mime[path.extname(p)]||"application/octet-stream")+"; charset=utf-8");
   res.writeHead(200);res.end(data);
  });
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 return {server,url:"http://127.0.0.1:"+server.address().port+"/index.html"};
}

async function verifyCoreProjectionMatrix(page){
 const results=await page.evaluate(()=>{
 const failures=[],errors=[],coverage={cases:0,comparisons:0,edition:{},subclasses:0};
 const norm=v=>String(v??"").replace(/\s|呎/g,"").replace(/^\+/,"").replace(/−/g,"-");
 const text=(el,q)=>el?.querySelector(q)?.textContent??"";
 const compare=(caseId,field,a,b)=>{coverage.comparisons++;if(norm(a)!==norm(b))failures.push({caseId,field,sheet:String(a),consumer:String(b)});};
 const originalDownload=downloadBlob;
 function run(edition,cls,level,sub){
  const id=edition+"/"+cls+"/"+level+"/"+(sub??"base");
  try{
   resetState();S.ruleset=edition;syncRulesetUI();S.cls=CLASSES.find(c=>c.n===cls);S.level=level;S.classLevels={[cls]:level};S.sub=sub;S.subConfirmed=sub!=null;
   S.base={str:15,dex:14,con:13,int:12,wis:16,cha:17};S.bg=(edition==="2024"?BACKGROUNDS_2024:BACKGROUNDS_2014)[0];S.sp=(edition==="2024"?SPECIES_2024:SPECIES_2014)[0];S.classConfirmed=true;
   S.gear.armor="";S.gear.shield=false;S.play.hp=null;S.play.hpMax=null;S.play.hd=null;
   document.getElementById("fName").value="QA_"+id;
   renderFinal();renderPlayStatusTab();
   const sheet=document.querySelector("#finalSheet"),play=document.querySelector("#playStatusBody");
   const stats=[...sheet.querySelectorAll(".fs-statrow .stat-box .sv")].map(x=>x.textContent);
   const pStats=[...play.querySelectorAll(".ps-secondary-stats .ps-stat .ps-value")].map(x=>x.textContent);
   const metrics=[...play.querySelectorAll(".ps-run-metric strong")].map(x=>x.textContent);
   const magic=[...play.querySelectorAll(".ps-run-magic-stat strong")].map(x=>x.textContent);
   if(stats.length!==8||pStats.length!==3||metrics.length!==3)throw Error("missing core stat fields "+JSON.stringify({sheet:stats.length,play:pStats.length,metrics:metrics.length}));
   const expectedProfiles=playStatusSpellcasting();
   if(magic.length!==2*expectedProfiles.length)throw Error("missing spellcasting metrics "+magic.length);
   if([...stats,...pStats,...metrics,...magic].some(v=>!String(v).trim()))throw Error("blank required stat");
   compare(id,"HP",stats[0],text(play,".ps-run-hp-row strong"));
   compare(id,"AC",stats[1],metrics[0]);compare(id,"initiative",stats[2],pStats[0]);compare(id,"speed",stats[3],metrics[1]);compare(id,"PB",stats[4],pStats[1]);compare(id,"passive perception",stats[5],pStats[2]);
   if(magic.length===2){compare(id,"spell DC",stats[6],magic[1]);compare(id,"spell attack",stats[7],magic[0]);}
   const a=[...sheet.querySelectorAll(".fs-abrow .ab-box")],p=[...play.querySelectorAll(".ps-abilities .ps-ability")];
   if(a.length!==6||p.length!==6)throw Error("missing abilities");
   for(let i=0;i<6;i++){compare(id,"ability mod "+i,text(a[i],".am"),text(p[i],"b"));compare(id,"save "+i,text(a[i],".as-save").match(/豁免\s*([+-]?\d+)/)?.[1],text(p[i],"small").match(/豁免\s*([+-]?\d+)/)?.[1]);}
   let exported;window.downloadBlob=data=>{exported=data;};
   exportJSON();window.downloadBlob=originalDownload;
   if(!exported?._save)throw Error("readable export capture missing");
   compare(id,"JSON AC",stats[1],exported["護甲等級"]);compare(id,"JSON HP max",stats[0].split("/").at(-1),exported["生命值上限"]);compare(id,"JSON speed",stats[3],exported["速度"]);compare(id,"JSON PB",stats[4],exported["熟練加值"]);
   for(let i=0;i<6;i++){const name=ABILITIES[i].n;compare(id,"JSON ability "+name,text(a[i],".am"),exported["屬性"][name]["調整值"]);compare(id,"JSON save "+name,text(a[i],".as-save").match(/豁免\s*([+-]?\d+)/)?.[1],exported["豁免"][name]["加值"]);}
   coverage.cases++;coverage.edition[edition]=(coverage.edition[edition]||0)+1;if(sub!=null)coverage.subclasses++;
  }catch(e){errors.push({id,error:String(e)});}finally{window.downloadBlob=originalDownload;}
 }
 for(const edition of ["2024","2014"]){
  const table=edition==="2024"?PROG_2024:PROG_2014;
  for(const cls of Object.keys(table)){
   if(!CLASSES.some(c=>c.n===cls))continue;
   for(const level of [1,3,5,11,20])run(edition,cls,level,null);
   if(edition==="2024")for(let sub=0;sub<(table[cls].subs||[]).length;sub++)run(edition,cls,20,sub);
  }
 }
 // Negative regression on an actual independently rendered consumer: corrupt its AC,
 // ensure the same comparator flags it, then restore the DOM and keep totals intact.
 const acNode=document.querySelector("#playStatusBody .ps-run-metric strong");
 const finalAC=document.querySelectorAll("#finalSheet .fs-statrow .stat-box .sv")[1]?.textContent;
 if(!acNode||!finalAC)throw Error("negative fixture missing");
 const oldAC=acNode.textContent,originalCount=coverage.comparisons,originalFailures=failures.length;
 acNode.textContent=String(Number(finalAC)+1);
 compare("negative-mutation","AC",finalAC,acNode.textContent);
 const negativeRejected=failures.length===originalFailures+1&&failures.at(-1)?.caseId==="negative-mutation";
 acNode.textContent=oldAC;
 failures.splice(originalFailures);coverage.comparisons=originalCount;
 return {coverage,failures,errors,negativeRejected};
 });
 console.log('CROSS_SURFACE_CORE_MATRIX '+JSON.stringify(results.coverage));
 assert.equal(results.coverage.cases,168);
 assert.equal(results.coverage.subclasses,48);
 assert.equal(results.negativeRejected,true,'gate must reject a divergent independently rendered value');
 assert.deepEqual(results.errors,[],'core projection fixtures must execute');
 assert.deepEqual(results.failures,[],'sheet, play and readable JSON values must stay in sync');
}
(async()=>{
 const {server,url}=await startServer();
 const localBrave="C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe";
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"&&fs.existsSync(localBrave)?{executablePath:localBrave}:{})});
 fs.mkdirSync(reports,{recursive:true});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},locale:"zh-TW"});
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(url,{waitUntil:"domcontentloaded",timeout:30000});
  await page.waitForFunction(()=>typeof renderPlayStatusTab==="function"&&!!window.PlayActionDeck5R,{timeout:30000});
  await page.locator("#firstVisitModal.open, #rulesetModal.open").first().waitFor({state:"visible",timeout:7000});
  if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
  if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
  const basics=await page.evaluate(()=>{
   S.ruleset="2024";
   S.cls=CLASSES.find(c=>c.n==="法師");
   S.level=5;S.classLevels={[S.cls.n]:5};S.sub=null;
   ABILITIES.forEach(a=>S.base[a.k]=12);S.base.con=14;S.base.int=18;
   document.getElementById("fName").value="隔離測試法師";
   const get=e=>SPELLS.find(s=>s.eng===e)?.n||null;
   const names=Object.fromEntries(["Shield","Misty Step","Counterspell","Cure Wounds","Healing Word","Alarm","Fireball","Mage Hand","Elementalism"].map(x=>[x,get(x)]));
   S.cantrips=new Set([names["Mage Hand"],names.Elementalism].filter(Boolean));
   S.prepared=new Set(Object.entries(names).filter(([k,v])=>v&&k!=="Mage Hand").map(([,v])=>v));
   S.customSpells=[];S.play.hp=null;S.play.hpMax=null;S.play.hd=null;S.slotsUsed={};
   go(11);
   return {names,pre:[...S.prepared],can:[...S.cantrips]};
  });
  console.log("DATA",JSON.stringify(basics));
  const coverage=await page.evaluate(()=>{
   const counts={action:0,bonus:0,reaction:0,other:0},otherTimes=new Set(),missing=[];
   for(const sp of SPELLS){
    const time=SPELL_META[sp.n]?.time||"";
    if(!time)missing.push(sp.eng||sp.n);
    const bucket=window.PlayActionDeck5R.classify(time);
    counts[bucket]++;
    const dom=new DOMParser().parseFromString(spellSheetEntry({n:sp.n,lv:sp.lv}),"text/html");
    const fields=[...dom.querySelectorAll(".ss-entry-field")];
    const castFields=fields.filter(x=>x.querySelector(".ss-k")?.textContent.includes("施法時間"));
    if(castFields.length!==1||castFields[0].querySelector(".ss-k")?.textContent!=="施法時間"||castFields[0].querySelector(".ss-v")?.textContent!==(/^1\s*分鐘$/.test(time)?"1 分鐘（10 回合）":time))missing.push("casting-time display mismatch: "+sp.eng);

    if(bucket==="other")otherTimes.add(time);
   }
   return {total:SPELLS.length,counts,missing:missing.slice(0,15),otherTimes:[...otherTimes].slice(0,40)};
  });
  console.log("ALL_2024_CASTING_TIME_COVERAGE",JSON.stringify(coverage));
  assert.equal(coverage.total,447,"PHB2024 391 + AU 33 + Faerûn 19 + SCAG 4 canonical spells");
  assert.deepEqual(coverage.missing,[],"all spell previews must use the canonical casting time without an action label");
  for(const k of ["Shield","Misty Step","Counterspell","Healing Word","Cure Wounds","Alarm"])assert(basics.names[k],"missing canonical 2024 spell: "+k);
  const modeAudit=await page.evaluate(()=>{
   const oldPrepared=S.prepared,oldCantrips=S.cantrips;
   try{
    S.prepared=new Set(SPELLS.filter(s=>s.lv>0).map(s=>s.n));
    S.cantrips=new Set(SPELLS.filter(s=>s.lv===0).map(s=>s.n));
    const doc=new DOMParser().parseFromString(playStatusActionDeckHTML(),"text/html");
    const nodes=[...doc.querySelectorAll("[data-ps-action-spell]")];
    const byId=new Map(nodes.map(c=>[c.dataset.psActionSpell,c]));
    const errors=[],counts={action:0,bonus:0,reaction:0,other:0},getGroup=c=>c?.closest("[data-ps-action-group]")?.dataset.psActionGroup;
    for(const sp of SPELLS){
     const id="2024:"+sp.identifier,t=SPELL_META[sp.n]?.time||"",c=byId.get(id);
     const expected=/^附贈動作/.test(t)?"bonus":/^反應/.test(t)?"reaction":/^動作/.test(t)?"action":"other";
     counts[expected]++;
     if(getGroup(c)!==expected)errors.push(id+" expected "+expected+" got "+getGroup(c));
     if(sp.rit&&expected!=="other"&&getGroup(byId.get(id+":ritual"))!=="other")errors.push(id+" missing ritual route");
     if(sp.rit&&expected==="other"&&!c?.querySelector("[data-ps-cast-route]")?.textContent.includes("不耗法術位"))errors.push(id+" missing ritual choice");
     if(id==="2024:plant-growth"&&getGroup(byId.get(id+":long"))!=="other")errors.push(id+" missing eight hour route");
    }
    const scagRoutes=Object.entries(window.SPELL_EXPANSION_2024.sourceById).filter(([,source])=>source==="SCAG").map(([id])=>[id,getGroup(byId.get("2024:"+id))]).sort(([a],[b])=>a.localeCompare(b));
    return {total:SPELLS.length,counts,routeCards:nodes.length,errors,scagRoutes};
   }finally{S.prepared=oldPrepared;S.cantrips=oldCantrips}
  });
  console.log("ALL_ACTUAL_RUN_CAST_ROUTES",JSON.stringify(modeAudit));
  assert.deepEqual(modeAudit.errors,[],"all 447 spells must reach their proper actual action group and eligible ritual modes");
  assert.deepEqual(modeAudit.counts,{action:342,bonus:41,reaction:7,other:57});
  assert.deepEqual(modeAudit.scagRoutes,[["booming-blade","action"],["green-flame-blade","action"],["lightning-lure","action"],["sword-burst","action"]],"four SCAG cantrips must use the main action group");
  const layout=await page.evaluate(()=>{
   const a=document.querySelector("#psActions"),s=document.querySelector("#psSlots"),r=document.querySelector("#psResources"),w=document.querySelector(".ps-unified-workspace");
   const e=document.querySelector(".ps-ad-explain"),css=getComputedStyle(e);
   const rect=x=>({x:x.getBoundingClientRect().x,y:x.getBoundingClientRect().y,w:x.getBoundingClientRect().width});
   return {valid:!!w&&a?.parentElement?.classList.contains("ps-unified-main")&&s?.parentElement?.classList.contains("ps-unified-rail"),counts:[document.querySelectorAll("#psActions").length,document.querySelectorAll("#psSlots").length,document.querySelectorAll("#psResources").length],slots:rect(s),action:rect(a),color:css.color,opacity:css.opacity};
  });
  assert(layout.valid,"original resource counters and action deck live in single workspace");
  assert.deepEqual(layout.counts,[1,1,1],"no duplicate resource counters");
  assert(layout.slots.y<layout.action.y,"mobile resources before long action list");
  assert.equal(layout.opacity,"1","action explanation not faded");
  assert.equal(layout.color,"rgb(59, 43, 33)","action explanation readable foreground");
  const magicValues=await page.evaluate(()=>({
   expected:playStatusSpellcasting().flatMap(p=>[fmt(p.attack),String(p.dc)]),
   shown:[...document.querySelectorAll(".ps-run-magic-stat strong")].map(x=>x.textContent.trim()),
   visible:[...document.querySelectorAll(".ps-run-magic-stat")].every(x=>x.getClientRects().length>0)
  }));
  assert.equal(magicValues.visible,true,"spellcasting HUD must always be visible without opening advanced stats");
  assert.deepEqual(magicValues.shown,magicValues.expected,"spell attack and save DC reuse existing character spellcasting calculations");
  assert.equal(await page.locator('.ps-secondary-stats .ps-stat').count(),4,"advanced stats: initiative/proficiency/passive/AC with sources, no second hidden spell attack/DC copy");
  await page.evaluate(()=>go(7));
  const finalLabels=await page.locator("#finalSheet .fs-statrow .stat-box .sl").allInnerTexts();
  assert.equal(finalLabels.length,8,"final sheet projects 8 core facts from existing State");
  assert(finalLabels.includes("法術豁免 DC")&&finalLabels.includes("法術攻擊命中"),"spell attack/DC available in final sheet");
  await page.evaluate(()=>go(11));
  const groups=await page.locator("#psActions [data-ps-action-group]").evaluateAll(es=>Object.fromEntries(es.map(e=>[e.getAttribute("data-ps-action-group"),Array.from(e.querySelectorAll(".ps-ad-card")).map(c=>c.textContent.replace(/\s+/g," ").slice(0,110))])));
  console.log("2024_GROUPS",JSON.stringify(groups));
  if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
  function contains(bucket,name){return groups[bucket].some(s=>s.includes(name))}
  assert(contains("reaction",basics.names.Shield),"Shield reaction");
  assert(contains("reaction",basics.names.Counterspell),"Counterspell reaction");
  assert(contains("bonus",basics.names["Misty Step"]),"Misty Step bonus");
  assert(contains("bonus",basics.names["Healing Word"]),"Healing Word bonus");
  assert(contains("action",basics.names["Cure Wounds"]),"Cure Wounds action");
  assert(contains("other",basics.names.Alarm),"Alarm longer casting time");
  const alarm=page.locator('#psActions [data-ps-action-group="other"] .ps-ad-card').filter({hasText:basics.names.Alarm});
  assert.equal(await alarm.count(),1);
  const alarmFields=await alarm.locator(".ss-entry-field").evaluateAll(es=>es.map(e=>[e.querySelector(".ss-k")?.textContent,e.querySelector(".ss-v")?.textContent]));
  assert.deepEqual(alarmFields.filter(([k])=>k?.includes("施法時間")),[["施法時間","1 分鐘（10 回合）"]]);

  const noImpliedSlot=await page.evaluate(name=>{
   const original=window.grantedSpells2024,oldPrepared=S.prepared;
   try{
    S.prepared=new Set();
    window.grantedSpells2024=()=>[{n:name,mode:"feature",src:"QA：限定授予",note:"每長休免費一次"}];
    const dom=new DOMParser().parseFromString(playStatusActionDeckHTML(),"text/html");
    return {cards:dom.querySelectorAll("[data-ps-action-spell]").length,slotLinks:dom.querySelectorAll('button[data-ps-jump="psSlots"]').length};
   }finally{window.grantedSpells2024=original;S.prepared=oldPrepared}
  },basics.names.Shield);
  assert(noImpliedSlot.cards>=1&&noImpliedSlot.slotLinks===0,"feature-only grant must not imply spell slot eligibility");
  const ritualOnly=await page.evaluate(()=>{
   const detect=SPELLS.find(sp=>sp.eng==="Detect Magic")?.n;
   const nonRitual=SPELLS.find(sp=>sp.eng==="False Life")?.n;
   const oldBook=S.spellbook,oldPrepared=S.prepared;
   function cards(name){
    const doc=new DOMParser().parseFromString(playStatusActionDeckHTML(),"text/html");
    return [...doc.querySelectorAll("[data-ps-action-spell]")].filter(c=>c.querySelector(".ps-ad-static-name")?.textContent?.includes(name)).map(c=>({
     group:c.closest("[data-ps-action-group]")?.dataset.psActionGroup,
     text:c.textContent,
     slot:!!c.querySelector('[data-ps-jump="psSlots"]')
    }));
   }
   try{
    S.spellbook=new Set([detect,nonRitual]);
    const slots=JSON.stringify(S.slotsUsed);
    const unprepared=cards(detect),ineligible=cards(nonRitual);
    S.prepared=new Set([...oldPrepared,detect]);
    const prepared=cards(detect);
    return {detect,nonRitual,unprepared,ineligible,prepared,slotsUnchanged:slots===JSON.stringify(S.slotsUsed)};
   }finally{S.spellbook=oldBook;S.prepared=oldPrepared;}
  });
  assert(ritualOnly.detect&&ritualOnly.nonRitual);
  assert.equal(ritualOnly.unprepared.length,1);
  assert.equal(ritualOnly.unprepared[0].group,"other");
  assert.match(ritualOnly.unprepared[0].text,/另加 10 分鐘，不耗法術位/);
  assert.equal(ritualOnly.unprepared[0].slot,false);
  assert.equal(ritualOnly.ineligible.length,0,"unprepared non-rituals cannot be cast");
  assert.equal(ritualOnly.prepared.length,2,"instant and ritual modes must be reachable in separate groups");
  assert.equal(ritualOnly.prepared.find(x=>x.group==="action").slot,true,"ordinary casting remains available after preparation");
  assert.equal(ritualOnly.prepared.find(x=>x.group==="other").slot,false,"ritual route must not present a slot deduction button");
  assert(ritualOnly.slotsUnchanged,"reading a spell card cannot spend a slot");

  const longer=page.locator('#psActions [data-ps-action-group="other"]');
  assert.equal(await longer.getAttribute("open"),null,"longer casts collapsed by default");
  await longer.locator("summary.ps-ad-group-title").click();
  assert.equal(await longer.getAttribute("open"),"","longer cast list expands by touch");
  await longer.locator("summary.ps-ad-group-title").click();
  assert.equal(await longer.getAttribute("open"),null,"longer cast list re-collapses");
  // Every card starts as the complete canonical sheet glance, rather than a title-only shell.
  const previewCards=page.locator("#psActions [data-ps-action-spell]");
  const previewCount=await previewCards.count();
  assert(previewCount>=8,"fixture must render enough distinct spell types");
  const previewState=await previewCards.evaluateAll(cards=>cards.map(c=>{
    const preview=c.querySelector(":scope > summary .ss-entry");
    const keys=[...preview?.querySelectorAll(".ss-entry-field .ss-k")||[]].map(x=>x.textContent.trim());
    return {open:c.open,preview:!!preview,keys,ruleVisible:!!c.querySelector(".ps-ad-rule")?.getClientRects().length,
      metaCopies:c.querySelectorAll(".ss-entry").length,hasPopup:c.querySelectorAll("summary .sref[data-sref]").length};
  }));
  for(const item of previewState){
    assert(!item.open&&item.preview&&!item.ruleVisible,"closed card must expose quick metadata, not full rule");
    assert.equal(item.metaCopies,1,"summary metadata should exist exactly once");
    assert.equal(item.hasPopup,0,"no nested popup that intercepts click-to-expand");
    for(const key of ["學派","施法時間","施法距離","持續時間","聲／勢／材"])
      assert(item.keys.includes(key),"missing canonical preview field "+key);
  }
  const search=page.locator(".ps-action-search");
  await search.fill("  SHIELD  ");
  assert.equal(await page.locator('#psActions .ps-ad-card[data-ps-action-spell]:visible').count(),1,"English spell search returns one prepared shield card");
  assert.match(await page.locator('#psActions .ps-ad-card[data-ps-action-spell]:visible').innerText(),/Shield/i);
  await search.fill(basics.names.MistyStep||basics.names["Misty Step"]);
  assert.equal(await page.locator('#psActions .ps-ad-group[data-ps-action-group="bonus"] .ps-ad-card:visible').count(),1,"Chinese spell search in bonus action");
  await page.locator(".ps-action-clear").click();
  assert.equal(await page.locator('#psActions .ps-ad-card[hidden]').count(),0,"clearing restores all cards");
  // Stage 8: structured filters, canonical pin, direct navigation restore.
  const rank=page.locator('.ps-spell-filters select').first(),tag=page.locator('.ps-spell-filters select').last();
  await rank.selectOption("1");
  assert(await page.locator('[data-ps-action-spell]:visible').count()>0);
  assert.equal(await page.locator('[data-ps-action-spell]:visible:not([data-ps-spell-level="1"])').count(),0);
  await rank.selectOption("all");
  await tag.selectOption("rit");
  assert(await page.locator('[data-ps-action-spell]:visible').count()>0);
  assert.equal(await page.locator('[data-ps-action-spell]:visible:not([data-ps-spell-rit="1"])').count(),0);
  await tag.selectOption("all");
  const oldPrepared=await page.evaluate(()=>{
   const prior=[...S.prepared],spell=SPELLS.find(sp=>sp.eng==="Detect Magic");
   if(!spell||!spell.con)throw Error("missing canonical concentration fixture");
   S.prepared.add(spell.n);go(11);return prior;
  });
  await tag.selectOption("con");
  assert(await page.locator('[data-ps-action-spell]:visible').count()>0);
  assert.equal(await page.locator('[data-ps-action-spell]:visible:not([data-ps-spell-con="1"])').count(),0);
  const beforeCon=await page.evaluate(()=>{
   const prior={name:S.play.concentration2024,checks:[...S.play.concentrationChecks2024],slots:JSON.stringify(S.slotsUsed)};
   S.play.concentration2024="QA Active Focus";S.play.concentrationChecks2024=[12];go(11);return prior;
  });
  const focusCards=page.locator('[data-ps-action-spell][data-ps-spell-con="1"]');
  assert(await focusCards.count()>0);
  assert.equal(await focusCards.locator(".ps-concentration-reminder").count(),await focusCards.count());
  assert.equal(await page.locator('[data-ps-action-spell][data-ps-spell-con="0"] .ps-concentration-reminder').count(),0);
  const notice=focusCards.first().locator(".ps-concentration-reminder");
  assert.match(await notice.textContent(),/QA Active Focus/);
  assert(await notice.isVisible());
  await focusCards.first().locator("summary").click();
  assert.deepEqual(await page.evaluate(()=>[S.play.concentration2024,S.play.concentrationChecks2024,JSON.stringify(S.slotsUsed)]),["QA Active Focus",[12],beforeCon.slots],"reminder and rule preview never mutate concentration or slots");
  await page.evaluate(prior=>{S.play.concentration2024=prior.name||"";S.play.concentrationChecks2024=prior.checks;S.prepared=new Set(prior.prepared);go(11)},{...beforeCon,prepared:oldPrepared});
  assert.equal(await page.locator(".ps-concentration-reminder").count(),0,"ending recorded concentration removes reminder");
  await tag.selectOption("all");
  const allSlots=await page.evaluate(()=>{const prior={...S.slotsUsed};for(const r of playStatusSlots())S.slotsUsed[r.key]=r.max;go(11);return prior});
  await tag.selectOption("slot");
  assert(await page.locator('[data-ps-action-spell]:visible').count()>0);
  assert.equal(await page.locator('[data-ps-action-spell]:visible:not([data-ps-spell-level="0"])').count(),0,"exhausted slots do not appear in slot filter");
  await page.evaluate(prior=>{S.slotsUsed=prior;go(11)},allSlots);
  await page.locator(".ps-spell-reset").click();
  const shield=page.locator('[data-ps-action-spell]').filter({hasText:basics.names.Shield}).first();
  await shield.locator("summary").click();
  await shield.locator(".ps-action-pin").click();
  await page.locator('[data-ps-filter="favorites"]').click();
  assert.equal(await page.locator('[data-ps-action-spell]:visible').count(),1);
  assert(await shield.isVisible());
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:900});
   await shield.scrollIntoViewIfNeeded();
   const location=await page.evaluate(()=>({y:scrollY,slots:JSON.stringify(S.slotsUsed),id:S.id}));
   await page.evaluate(()=>go(7));
   await page.evaluate(()=>go(11));
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.equal(await page.locator('[data-ps-filter="favorites"]').getAttribute("aria-pressed"),"true");
   assert.equal(await shield.getAttribute("open"),"");
   assert(Math.abs((await page.evaluate(()=>scrollY))-location.y)<=20,"direct return restores scroll at "+width+"px");
   assert.equal(await page.evaluate(()=>JSON.stringify(S.slotsUsed)),location.slots,"UI preferences never spend slots");
   assert.equal(await page.evaluate(()=>document.documentElement.style.overflowAnchor),"","temporary scroll anchor override cleared");
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator(".ps-spell-reset").click();
  // An actual click on the existing dice control updates recents, not resources.
  const unarmed=page.locator('[data-ps-action-unarmed]');
  await unarmed.locator('button[data-sd-expr]').first().click();
  assert(await page.locator("#sharedDicePanel").isVisible(),"existing dice panel opens");
  await page.locator("#sharedDicePanel [data-sd-close]").click();
  assert.equal(await page.locator("#sharedDicePanel").isVisible(),false,"existing close restores action access");
  await page.locator('[data-ps-filter="recent"]').click();
  assert.equal(await page.locator('.ps-ad-card:visible').count(),1);
  assert(await unarmed.isVisible());
  await page.locator(".ps-spell-reset").click();
  const beforeSwap=await page.evaluate(()=>{const old=S.id;S.id=newId();go(11);return old});
  await page.locator('[data-ps-filter="favorites"]').click();
  assert.equal(await page.locator('.ps-ad-card:visible').count(),0,"preferences cannot leak to another character");
  await page.evaluate(old=>{S.id=old;go(11)},beforeSwap);
  await page.locator('[data-ps-filter="favorites"]').click();
  assert(await shield.isVisible(),"original character retains favorites");
  await page.locator(".ps-spell-reset").click();
  await page.evaluate(()=>{for(const card of document.querySelectorAll("[data-ps-action-spell]"))card.open=false});
  const elementalism=page.locator("#psActions .ps-ad-card").filter({hasText:basics.names.Elementalism}).first();
  assert.equal(await elementalism.locator("summary .ss-quick-effect").count(),1,"Elementalism effect should be available without clicking");
  await elementalism.scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(reports,"action-deck-collapsed-390.png"),fullPage:false});
  await elementalism.locator("summary").click();
  assert.match(await elementalism.locator(".ps-ad-rule").innerText(),/召氣/,"click reveals canonical full rules with named options");
  assert.equal(await elementalism.locator(".ss-entry").count(),1,"full-rule expansion must not repeat sheet metadata");
  await elementalism.locator("summary").click();
  assert.equal(await elementalism.getAttribute("open"),null,"second click closes the detail");
  const card=page.locator("#psActions [data-ps-action-group=reaction] .ps-ad-card").first();
  assert.equal(await card.getAttribute("open"),null,"full rule starts closed");
  await card.locator("summary").focus();
  await page.keyboard.press("Enter");
  assert.equal(await card.getAttribute("open"),"","keyboard Enter expands the same card");
  assert(await card.locator(".ss-entry").count()>=1,"canonical rule card used");
  assert((await card.innerText()).length>100,"full rules visible");
  assert(await card.locator(".ps-ad-rule").innerText().then(t=>t.trim().length)>20,"canonical full text rather than a repeated metadata card");
  assert.equal(await card.locator(".ss-entry").count(),1,"expanded detail cannot duplicate preview metadata");
  assert.equal(await card.locator('button[data-ps-jump="psSlots"]').count(),1,"spell uses original slots counter");
  await card.locator('button[data-ps-jump="psSlots"]').click();
  await page.locator('#psSlots [data-ps-action="slot"][data-ps-key="l1"][data-ps-delta="1"]').click();
  assert.equal(await page.evaluate(()=>S.slotsUsed.l1),1,"existing slot counter is the only state writer");
  await page.locator('#psSlots [data-ps-action="slot"][data-ps-key="l1"][data-ps-delta="-1"]').click();
  assert.equal(await page.evaluate(()=>S.slotsUsed.l1),0,"original slot counter can restore");
  await page.screenshot({path:path.join(reports,"action-deck-390.png"),fullPage:true});
  const saved=await page.evaluate(()=>({ok:saveCurrent(true),id:S.id}));
  assert(saved.ok&&saved.id,"official character save accepted");
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof renderPlayStatusTab==="function");
  if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
  await page.evaluate(()=>go(11));
  assert(await page.locator("#psActions [data-ps-action-group=reaction] .ps-ad-card").count()>=2,"reaction spells survive save/reload");
  assert(await page.locator("#psActions [data-ps-action-group=bonus] .ps-ad-card").count()>=2,"bonus spells survive save/reload");
  await page.locator('[data-ps-filter="favorites"]').click();
  assert.equal(await page.locator('[data-ps-action-spell]:visible').count(),1,"favorite survives reload of saved character");
  assert(await shield.isVisible(),"saved favorite retains canonical spell");
  await page.locator('[data-ps-filter="recent"]').click();
  assert(await page.locator('[data-ps-action-unarmed]').isVisible(),"recent action survives reload");
  await page.locator(".ps-spell-reset").click();
  for(const width of [320,360,480,768,1024,1440]){
   await page.setViewportSize({width,height:900});
   const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,inner:innerWidth,board:document.querySelector("#psActions")?.getBoundingClientRect().width}));
   assert(size.scroll<=size.inner+1,"no overflow at "+width+"px: "+JSON.stringify(size));
   if(width===1440){
    const pos=await page.evaluate(()=>({a:document.querySelector("#psActions").getBoundingClientRect().x,r:document.querySelector("#psSlots").getBoundingClientRect().x}));
    assert(pos.a>pos.r+100,"desktop has existing counters in the left rail and actions in the center");
    const board=await page.evaluate(()=>{
     const play=document.querySelector('#playStatusBody');
     const sheet=document.querySelector('main > aside.sheet');
     const cols=play.querySelector('.ps-action-columns');
     return {
      sheetDisplay:getComputedStyle(sheet).display,
      outerWidth:document.querySelector('main').getBoundingClientRect().width,
      playWidth:play.getBoundingClientRect().width,
      columns:getComputedStyle(cols).gridTemplateColumns.split(' ').length,
      actions:play.querySelectorAll('#psActions').length,
      slots:play.querySelectorAll('#psSlots').length,
      resources:play.querySelectorAll('#psResources').length,
      death:play.querySelectorAll('.ps-main-quick #psDeath').length,
      ability:play.querySelectorAll('.ps-main-quick .ps-abilities').length,
      controls:play.querySelectorAll('.ps-desktop-tools button').length
     };
    });
    assert.equal(board.sheetDisplay,'none',"play page hides duplicate character sheet only at desktop");
    assert(board.playWidth>1050&&board.outerWidth>1100,"play workspace reclaims the full desktop width");
    assert.equal(board.columns,2,"action + bonus/reaction/checks become two columns next to left status rail");
    assert.deepEqual([board.actions,board.slots,board.resources,board.death,board.ability,board.controls],[1,1,1,1,1,3],"single State controls and export routes are preserved");
    const exportRoutes=await page.evaluate(()=>{
     const buttons=[...document.querySelectorAll('#playStatusBody .ps-desktop-tools button')];
     const oldJSON=window.exportJSON,oldPDF=window.exportOfficialCharacterSheet;
     const calls={json:0,pdf:0};
     try{
      window.exportJSON=()=>{calls.json++};
      window.exportOfficialCharacterSheet=()=>{calls.pdf++};
      buttons[1].click();buttons[2].click();
     }finally{window.exportJSON=oldJSON;window.exportOfficialCharacterSheet=oldPDF}
     return calls;
    });
    assert.deepEqual(exportRoutes,{json:1,pdf:1},"desktop export shortcuts call existing JSON/PDF producers");
    await page.locator('#playStatusBody .ps-desktop-tools button').first().click();
    assert.equal(await page.locator('.step-panel[data-step="7"].active').count(),1,"desktop shortcut opens original full character card");
    await page.evaluate(()=>go(0));
    assert.notEqual(await page.locator('main > aside.sheet').evaluate(el=>getComputedStyle(el).display),'none',"creator pages keep the original live character-sheet rail and exports");
    await page.evaluate(()=>go(11));
    await page.screenshot({path:path.join(reports,"action-deck-1440.png"),fullPage:false});
   }
  }
  const granted=await page.evaluate(()=>{
   S.ruleset="2024";S.cls=CLASSES.find(c=>c.n==="戰士");
   S.level=5;S.classLevels={[S.cls.n]:5};
   S.sp=SPECIES_2024.find(sp=>sp.n==="精靈");
   S.spChoices.eLine="高等精靈";S.spChoices.eCast="cha";
   S.cantrips=new Set();S.prepared=new Set();S.customSpells=[];S.styleCantrips2024=[];
   const source=grantedSpells2024().map(x=>x.n);
   go(11);
   return {source,shown:[...document.querySelectorAll("#psActions .ps-ad-card")].map(x=>x.innerText)};
  });
  assert(granted.source.includes(basics.names["Misty Step"]),"high elf grants Misty Step");
  assert(granted.shown.some(x=>x.includes(basics.names["Misty Step"])),"granted bonus spell appears without prepared spell");
  const freeCard=page.locator('#psActions [data-ps-action-group="bonus"] .ps-ad-card').filter({hasText:basics.names["Misty Step"]}).first();
  await freeCard.locator("summary").click();
  assert.equal(await freeCard.locator('button[data-ps-jump="psResources"]').count(),1,"grant links back to species free cast counter");
  assert.equal(await freeCard.locator('button[data-ps-jump="psSlots"]').count(),0,"noncaster grant does not claim nonexistent spell slots");
  await freeCard.locator('button[data-ps-jump="psResources"]').click();
  const freeResource=page.locator("#psResources [data-ps-resource]").filter({hasText:basics.names["Misty Step"]}).first();
  assert.equal(await freeResource.count(),1,"only canonical free-cast counter exists");
  await freeResource.locator('button[data-ps-action="res"][data-ps-delta="1"]').click();
  assert.equal(await page.evaluate(()=>{const r=playStatusSpeciesSpellGrants().find(x=>x.name==="迷蹤步");return r&&S.play.res[r.k]}),1,"free cast consumption remains in existing S.play.res");
  const synced=await page.evaluate(()=>{
   const r=playStatusSpeciesSpellGrants().find(x=>x.name==="迷蹤步");
   const saved=saveCurrent(true);
   const doc=JSON.parse(localStorage.getItem("dnd5r:char:"+S.id));
   go(7);go(11);
   return {saved,rawUsed:doc?.play?.res?.[r.k],liveUsed:S.play.res[r.k]};
  });
  assert(synced.saved&&synced.rawUsed===1&&synced.liveUsed===1,"same creator save and play status state, no duplicate usage ledger");
  const noCaster=await page.evaluate(()=>{
   S.sp=null;S.spChoices={};S.level=2;S.classLevels={[S.cls.n]:2};S.cantrips.clear();S.prepared.clear();go(11);
   return document.querySelectorAll("#psActions [data-ps-action-spell]").length;
  });
  assert.equal(noCaster,0,"noncaster without grants shows no borrowed spells");
  assert.equal(await page.locator(".ps-run-magic").count(),0,"noncaster must not see misleading spell DC/attack");
  // Hold the canonical legacy metadata until the first 2014 play view is rendered.
  // The real navigation must start the fetch and refresh the action group on arrival.
  let releaseLegacy,seenLegacy;
  const legacyBarrier=new Promise(r=>releaseLegacy=r),legacyStarted=new Promise(r=>seenLegacy=r);
  let legacyRequests=0;
  await page.route("**/assets/data/spells-phb-2014.json",async route=>{legacyRequests++;seenLegacy();await legacyBarrier;await route.continue()});
  await page.evaluate(()=>{
   S.ruleset="2014";S.cls=CLASSES.find(c=>c.n==="法師");S.level=5;S.classLevels={[S.cls.n]:5};
   // Shield identity is independent of the metadata request that is still held.
   const chosen=SPELLS14.find(sp=>sp.n==="護盾術");
   if(!chosen)throw Error("2014 shield not found");
   S.spellByClass={"法師":{cantrips:[],known:[],book:[chosen.n],prepared:[chosen.n]}};
   S.cantrips=new Set();S.prepared=new Set();S.customSpells=[];
   go(11);
  });
  try{
   await Promise.race([legacyStarted,new Promise((_,reject)=>setTimeout(()=>reject(Error("2014 navigation did not request canonical metadata")),5000))]);
   assert.equal(legacyRequests,1,"exactly one pending legacy request");
  }finally{releaseLegacy()}
  assert.equal(await page.evaluate(()=>loadSpellMeta14()),true,"canonical legacy metadata must resolve");
  await page.locator('#psActions [data-ps-action-group="reaction"] [data-ps-action-spell] summary').first().waitFor({state:"visible"});
  assert.equal(legacyRequests,1,"repeated metadata requests must be shared");
  const legacy=await page.locator("#psActions").innerText();
  assert(legacy.includes("2014")||legacy.includes("法術")||legacy.includes("盾"),"2014 action deck renders");
  assert.equal(await page.locator(".ps-run-magic-stat").count(),2,"2014 caster retains visible spell attack and save DC");
  const oldCard=page.locator('#psActions [data-ps-action-group="reaction"] [data-ps-action-spell]').first();
  assert.equal(await oldCard.locator("summary .ss-entry").count(),1,"2014 uses the same glance before expansion");
  assert.equal(await oldCard.getAttribute("open"),null);
  await oldCard.locator("summary").click();
  assert(await oldCard.locator(".ps-ad-rule").innerText().then(t=>t.trim().length)>10,"2014 full rule available on expansion");
  assert.equal(await oldCard.locator(".ss-entry").count(),1,"2014 avoids duplicate metadata");
  console.log("2014_GROUPS",JSON.stringify(await page.locator("#psActions [data-ps-action-group]").evaluateAll(es=>es.map(e=>[e.dataset.psActionGroup,e.querySelectorAll(".ps-ad-card").length]))));

  // Exercise every actual renderer, including the specialized cantrip tooltip override.
  // Use a separate browser page: no changes to the prior character's State.
  const auditPage=await browser.newPage({viewport:{width:1440,height:900}});
  const auditErrors=[];
  auditPage.on("pageerror",e=>auditErrors.push(e.message));
  await auditPage.goto(url+"?view=spells",{waitUntil:"networkidle"});
  await auditPage.waitForFunction(()=>!!globalThis.cantripTooltip2024Ready);
  const parity=await auditPage.evaluate(async()=>{
   await loadSpellMeta14();
   const results=[];
   const parse=h=>new DOMParser().parseFromString(h,"text/html");
   const expect=t=>/^1\s*分鐘$/.test(t.trim())?"1 分鐘（10 回合）":t;
   const txt=(d,s)=>d?.querySelector(s)?.textContent.trim();
   const field=(d,sel,k,v,key)=>[...d.querySelectorAll(sel)].find(e=>txt(e,k)===key)?.querySelector(v)?.textContent.trim();
   for(const ed of ["2024","2014"]){
    S.ruleset=ed;
    const db=spellDb(),meta=spellMetaDb(),failures=[];
    let oneMinute=0,checks=0;
    if(ed==="2014"){
     const plant=db.find(sp=>sp.n==="植物滋長");
     if(!/動作.*／.*8 小時/.test(meta[plant.n]?.time||""))failures.push("legacy Plant Growth lost alternate 8-hour casting time");
    }

    clearSpellRefFilters();renderSpellRefList();
    const refs=new Map([...document.querySelectorAll(".sref-entry")].map(e=>[e.dataset.sref,e]));
    for(const sp of db){
     const m=meta[sp.n]||{},t=m.time||"",expected=expect(t),key=sp.eng||sp.n;
     if(!t||t==="—")failures.push(key+" missing canonical time");
     if(t==="1 分鐘")oneMinute++;
     const sheet=parse(spellSheetEntry({n:sp.n,lv:sp.lv}));
     const tip=parse(spellTipHTML(sp.n));
     const ref=refs.get(sp.n);
     const upgrade=parse(levelUpSpellCardHTML(sp));
     const compact=ed==="2024"&&sp.lv===0;
     const values={
      sheet:field(sheet,".ss-entry-field",".ss-k",".ss-v","施法時間"),
      tooltip:compact?field(tip,".ct-fact",".ct-label",".ct-value","施法時間"):txt(tip,".tip-m b"),
      reference:txt(ref,".sr-meta span:first-child b"),
      upgrade:txt(upgrade,".upgrade-spell-meta")?.split(" · ")[0]?.replace(/^施法 /,"")
     };
     const check=(surface,actual,want)=>{checks++;if(actual!==want)failures.push(key+" "+surface+" expected "+want+" got "+actual)};
     if(ed==="2024"){
      const grant=parse(grantedSpellCardHTML2024(sp));
      values.grant=field(grant,".grant-field","span","b","施法時間");
      const host=document.createElement("div");
      host.innerHTML='<div class="spell-grid"><div class="spell-chip"><div class="sn"><span class="sref"></span><span class="tags"></span></div><div class="sd"></div></div></div>';
      host.querySelector(".sref").dataset.sref=sp.n;
      enhanceCreatorSpellSelection2024(host);
      const raw=globalThis.ZIZI_CREATOR_SPELL_PREVIEW_2024.action(t).label;
      const badge=txt(host,".creator-spell-action")?.replace(/^·\s*/,"");
      check("creator",badge,raw.replace(/1\s*分鐘$/,v=>expect(v)));
      if(t==="1 分鐘")check("creator one-minute explicit",badge?.includes("10 回合"),true);
      check("grant duration",field(grant,".grant-field","span","b","持續時間"),m.dur||"—");
     }
     for(const [surface,actual] of Object.entries(values))check(surface,actual,expected);
     check("sheet duration",field(sheet,".ss-entry-field",".ss-k",".ss-v","持續時間"),m.dur||"—");
     check("reference duration",txt(ref,".sr-meta span:nth-child(4) b"),m.dur||"—");
     if(compact)check("cantrip tooltip duration",field(tip,".ct-fact",".ct-label",".ct-value","持續時間"),m.dur||"—");
    }
    results.push({ed,total:db.length,refs:refs.size,oneMinute,checks,failures});
   }
   return results;
  });
  await auditPage.close();
  console.log("ALL_CASTING_TIME_SURFACES",JSON.stringify(parity));
  assert.deepEqual(parity.map(x=>[x.ed,x.total,x.refs,x.oneMinute]),[["2024",447,447,28],["2014",361,361,32]],"complete spell inventory");
  assert.deepEqual(parity.flatMap(x=>x.failures),[],"every web renderer uses the same casting time; duration unchanged");
  assert.deepEqual(auditErrors,[],"no cross-surface client errors");

  for(const width of [390,1440]){
   await page.setViewportSize({width,height:900});
   const weaponState=await page.evaluate(()=>{
    S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="戰士");S.level=5;S.sub=null;S.subConfirmed=false;
    S.base={str:16,dex:14,con:14,int:10,wis:10,cha:10};S.mastery=new Set(["匕首","短劍"]);S.style="雙武器戰鬥";
    S.gear.weapons=["匕首","短劍"];S.gear.shield=false;S.cantrips=new Set();S.prepared=new Set();S.styleCantrips2024=[];S.customSpells=[];
    go(11);
    return {base:weaponLine("匕首").dmg,main:[...document.querySelectorAll('[data-ps-action-group="action"] [data-ps-action-weapon]')].map(x=>x.textContent),bonus:[...document.querySelectorAll('[data-ps-action-group="bonus"] [data-ps-action-weapon]')].map(x=>x.textContent),text:document.querySelector("#psActions").textContent,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
   });
   assert.equal(weaponState.main.length,3);assert.equal(weaponState.bonus.length,1);
   assert(weaponState.main.some(t=>t.includes("迅捷")&&t.includes(weaponState.base)));
   assert(weaponState.text.includes("攻擊 2 次"));assert(weaponState.text.includes("互斥選項"));
   assert(weaponState.overflow<=2);
   await page.evaluate(()=>{S.gear.weapons=["匕首"];go(11)});
   assert.equal(await page.locator('[data-ps-action-weapon]').count(),1);
   assert((await page.locator("[data-ps-action-unarmed]").innerText()).includes("4 鈍擊"));
   const advanced=await page.evaluate(()=>{
    S.asi={4:{t:"feat",feat:"雙武器高手"}};S.gear.weapons=["匕首","刺劍","巨劍"];go(11);
    const dual=[...document.querySelectorAll('[data-ps-action-group="bonus"] [data-ps-action-weapon$=":dual"]')].map(e=>e.textContent);
    S.asi={};S.gear.weapons=["長弓"];S.style="雙武器戰鬥";const base=weaponLine("長弓").atk;S.style="射術";go(11);
    const bow=weaponLine("長弓");return {dual,delta:bow.atk-base,archery:bow.archery,text:document.querySelector("[data-ps-action-weapon]").textContent};
   });
   assert(advanced.dual.some(t=>t.includes("刺劍"))&&!advanced.dual.some(t=>t.includes("巨劍")));
   assert.equal(advanced.delta,2);assert(advanced.archery&&advanced.text.includes("射術 +2"));
   const crossbow=await page.evaluate(()=>{S.asi={4:{t:"feat",feat:"弩術專家"}};S.gear.weapons=["匕首","手弩"];S.style="射術";go(11);return {bonus:[...document.querySelectorAll('[data-ps-action-group="bonus"] [data-ps-action-weapon]')].map(e=>e.textContent),ab:weaponLine("手弩").ab,text:document.querySelector("#psActions").textContent}});
   assert(crossbow.bonus.some(t=>t.includes("手弩")&&t.includes("1d6+"+crossbow.ab)));
   assert(crossbow.text.includes("無視弩的裝填"));
   await page.evaluate(()=>{S.asi={};S.gear.weapons=["匕首"]});
   console.log("WEAPON_STYLE_UAT_PASS",JSON.stringify({width,dual:true,archeryDelta:2,crossbowExpert:true}));
   const monk=await page.evaluate(()=>{S.cls=CLASSES.find(c=>c.n==="武僧");S.level=5;S.gear.armor="";S.gear.shield=false;go(11);return document.querySelector("[data-ps-action-unarmed]").textContent});
   assert(monk.includes("1d8+3"));
   const shield=await page.evaluate(()=>{S.gear.shield=true;go(11);return document.querySelector("[data-ps-action-unarmed]").textContent});
   assert(!shield.includes("武術選項"));
   const old=await page.evaluate(()=>{S.ruleset="2014";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="戰士");S.level=16;S.classLevels={戰士:11,武僧:5};S.sub=null;S.classSubs={};S.gear.weapons=["匕首","短劍"];S.gear.shield=false;go(11);return document.getElementById("psActions").textContent});
   assert(old.includes("攻擊 3 次"),"2014 multiclass Extra Attack does not stack");
   assert(old.includes("1d6+3"),"2014 Monk die is 1d6 at level 5");
   console.log("WEAPON_ACTION_QA_PASS",JSON.stringify({width,main:3,bonus:1,oneWeapon:1,overflow:weaponState.overflow,unarmed:true,legacyAttackCount:3}));
  }
  const corePage=await browser.newPage({viewport:{width:1440,height:900}});
  try{await corePage.goto(url,{waitUntil:'domcontentloaded'});await corePage.waitForFunction(()=>typeof renderFinal==='function'&&typeof renderPlayStatusTab==='function'&&window.PlayActionDeck5R);await verifyCoreProjectionMatrix(corePage);}finally{await corePage.close();}
  assert.deepEqual(errors,[],"no client errors");
  console.log("PASS BROWSER: 2024 class-projected spell action/bonus/reaction/long, canonical full rules, 360/390/480/1440 responsive, 2014 render");
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error("FAIL",e.stack||e);process.exitCode=1});
