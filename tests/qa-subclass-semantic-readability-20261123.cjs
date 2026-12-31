"use strict";
/* Browser contract for canonical-preserving subclass typography and semantic ink. */
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const reviewedSubclassFixture=require("./fixtures/expected-expansion-subclass-sources-2024.json");
const root=path.resolve(__dirname,"..");
const out=path.join(root,"tmp","qa-subclass-semantic-20261123");
const fileType=f=>f.endsWith(".js")?"text/javascript; charset=utf-8":f.endsWith(".css")?"text/css; charset=utf-8":f.endsWith(".html")?"text/html; charset=utf-8":"application/octet-stream";
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/+/,"")||"index.html");
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 fs.readFile(file,(err,data)=>{
  if(err){res.writeHead(404).end();return;}
  res.writeHead(200,{"Content-Type":fileType(file)}).end(data);
 });
});
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
 const browser=await chromium.launch({headless:true,...(process.env.CI?{}:{channel:"chrome"})});
 try{
  for(const width of [320,390,480,1440]){
   const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500,locale:"zh-TW"});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   const result=await page.goto("http://127.0.0.1:"+server.address().port+"/index.html",{waitUntil:"networkidle"});
   assert.equal(result.status(),200);
   if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
   if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
   const audit=await page.evaluate(async()=>{
    const normalize=s=>String(s||"").replace(/\s/gu,"");
    const counts={classes:0,subclasses:0,features:0,paragraphs:0,semantic:0,damage:0,resources:0};
    const failures=[];let spellTables=0,spellTiers=0,spellCards=0;
    const root=document.getElementById("lvlBody");
    S.ruleset="2024";syncRulesetUI();
    S.base={str:12,dex:14,con:14,int:12,wis:18,cha:16};
    const mount=document.createElement("div");mount.id="semanticQaMount";root.appendChild(mount);
    for(const cls of CLASSES){
     counts.classes++;
     const prog=PROG_2024[cls.n];if(!prog){failures.push(cls.n+" missing prog");continue;}
     for(let i=0;i<prog.subs.length;i++){
      counts.subclasses++;S.cls=cls;S.level=3;S.sub=null;S.subConfirmed=false;pendingSubclass=null;
      const before=JSON.stringify({sub:S.sub,confirmed:S.subConfirmed,pending:pendingSubclass,choices:S.classChoices2024});
      // Detached verification is intentionally side-effect-free and avoids 48x
      // reconnecting the MutationObservers. Browser DOM/style is checked below.
      const detached=document.createElement("div");detached.innerHTML=subclassPreview5R(prog,i);
      const rows=[...detached.querySelectorAll(".subclass-feature-body")];
      if(prog.subs[i].sourceStatus==="candidate"&&/指定繁中參考規則已逐項核對|原文待核|擴充候選/.test(detached.textContent))failures.push("internal review copy leaked "+prog.subs[i].n);
      const sub=prog.subs[i].n,land=sub==="大地結社";
      const tables=land?Object.entries(LAND_SPELLS):SUB_SPELLS[sub]?[[sub,SUB_SPELLS[sub]]]:[];
      const preview=detached.querySelector("[data-subclass-prepared-preview]");
      if(Boolean(preview)!==Boolean(tables.length))failures.push("spell table presence "+sub);
      if(preview){
       spellTables+=tables.length;
       for(const [terrain,table] of tables){
        const host=land?[...preview.querySelectorAll("[data-subclass-prepared-terrain]")].find(x=>x.dataset.subclassPreparedTerrain===terrain):preview;
        if(!host){failures.push("missing terrain "+terrain);continue;}
        for(const [level,names] of Object.entries(table)){
         spellTiers++;
         const tier=host.querySelector('[data-subclass-prepared-tier="'+level+'"]');
         const cards=tier?[...tier.querySelectorAll("[data-upgrade-spell-card]")]:[];
         spellCards+=cards.length;
         if(sub==="\u6d77\u6d0b\u7d50\u793e"&&Number(level)===3){
          // Independent official PHB table identity, not merely a higher card count.
          const sourceIds=["fog-cloud","gust-of-wind","ray-of-frost","shatter","thunderwave"];
          const expectedIds=sourceIds.map(id=>spells2024ForMode().find(sp=>sp.identifier===id)).filter(Boolean).map(sp=>normalizeSpellName2024(sp.n)).sort();
          const actualIds=cards.map(card=>card.getAttribute("data-upgrade-spell-card")).sort();
          if(expectedIds.length!==5||new Set(expectedIds).size!==5||JSON.stringify(actualIds)!==JSON.stringify(expectedIds))failures.push("Sea level 3 exact PHB spell preview identity");
         }
         if(!tier||tier.open!==(Number(level)<=S.level)||cards.length!==names.length||!names.every(n=>cards.some(c=>c.getAttribute("data-upgrade-spell-card")===normalizeSpellName2024(n))))failures.push("spell tier/card mismatch "+sub+" "+terrain+" "+level);
        }
       }
      }
      const expected=Object.entries(prog.subs[i].f).sort((a,b)=>Number(a[0])-Number(b[0]))
       .flatMap(([level,raw])=>String(raw).split("、").filter(Boolean).map(name=>resolveFeatureRule2024(cls.n,prog.subs[i].n,name,Number(level))||""));
      if(rows.length!==expected.length)failures.push(cls.n+"/"+prog.subs[i].n+" row count "+rows.length+"/"+expected.length);
      for(let j=0;j<Math.min(rows.length,expected.length);j++){
       counts.features++;
       const read=rows[j].querySelector(".subclass-rule-readable");
       if(!read){failures.push(cls.n+"/"+prog.subs[i].n+" missing readable block "+j);continue}
       const raw=expected[j],rendered=read.textContent;
       if(!raw)failures.push(cls.n+"/"+prog.subs[i].n+" canonical empty "+j);
       if(raw&&normalize(raw)!==normalize(rendered))
        failures.push(cls.n+"/"+prog.subs[i].n+" canonical characters changed "+j+" ("+normalize(raw).length+"/"+normalize(rendered).length+")");
       const ps=[...read.querySelectorAll(".subclass-rule-paragraph")];counts.paragraphs+=ps.length;
       if(!ps.length)failures.push("missing paragraphs "+cls.n+"/"+prog.subs[i].n);
       // Visual geometry cannot be measured in detached DOM. See mounted sample.
      }
      if(before!==JSON.stringify({sub:S.sub,confirmed:S.subConfirmed,pending:pendingSubclass,choices:S.classChoices2024}))
       failures.push("preview mutated selection "+cls.n+"/"+prog.subs[i].n);
     }
    }
    // Mount and exercise a representative long subclass in the actual viewport.
    S.cls=CLASSES.find(c=>c.n==="野蠻人");S.level=14;S.sub=0;S.subConfirmed=true;
    mount.innerHTML=subclassPreview5R(PROG_2024["野蠻人"],0);
    await new Promise(resolve=>setTimeout(resolve,0));
    const paragraphs=[...mount.querySelectorAll(".subclass-rule-paragraph")];
    const font=paragraphs.length?getComputedStyle(paragraphs[0]):null;
    if(!font||parseFloat(font.fontSize)<15)failures.push("subclass preview font too small");
    if(font&&parseFloat(font.lineHeight)/parseFloat(font.fontSize)<1.7)failures.push("subclass preview line-height too tight");
    const rich=mount.querySelector(".subclass-rule-readable");
    if(rich&&rich.scrollWidth>rich.clientWidth+2)failures.push("subclass preview horizontally overflowed");
    counts.semantic+=mount.querySelectorAll(".sr-dice,.sr-save,.sr-action,.sr-condition,.sr-advantage,.sr-resource,.sp-preview-attack").length;
    counts.damage+=mount.querySelectorAll(".damage-semantic[data-damage-type]").length;
    counts.resources+=mount.querySelectorAll(".sr-resource").length;
    // A representative branch-choice panel must receive the SAME semantic styles.
    S.cls=CLASSES.find(c=>c.n==="遊俠");S.level=7;S.sub=PROG_2024["遊俠"].subs.findIndex(x=>x.n==="獵人");
    S.subConfirmed=true;S.classChoices2024={};pendingSubclass=null;
    mount.innerHTML=renderClassChoices2024("遊俠",7);
    await new Promise(resolve=>setTimeout(resolve,0));
    const variants=[...mount.querySelectorAll(".class-choice-variant-preview")];
    if(variants.length<2)failures.push("Hunter branch previews absent");
    if(variants.length&&variants.some(v=>!v.querySelector(".choice-menu-option")))
     failures.push("Choice variant missing source details");
    const readability=mount.querySelector(".choice-menu-option");
    if(readability&&parseFloat(getComputedStyle(readability).fontSize)<15)failures.push("choice text too small");
    const scroll=document.documentElement.scrollWidth-document.documentElement.clientWidth;
    if(scroll>2)failures.push("horizontal viewport overflow "+scroll);
    const styles={text:readability?getComputedStyle(readability).fontSize:"",body:mount.querySelector(".subclass-feature-body")?.textContent?.slice(0,25)};
    mount.innerHTML=subclassPreview5R(PROG_2024["遊俠"],S.sub);
    await new Promise(resolve=>setTimeout(resolve,0));
    return {counts,reviewedSubclasses:Object.entries(PROG_2024).flatMap(([className,x])=>x.subs.filter(s=>s.expansion2024).map(s=>({className,name:s.n,source:s.source,status:s.sourceStatus,en:s.en??null,id:s.id??null}))),spellTables,spellTiers,spellCards,failures,scroll,variants:variants.length,highlighter:ZIZI_SUBCLASS_READABILITY_5R.stats(),styles};
   });
   if(audit.failures.length)console.error("SUBCLASS_SEMANTIC_FAILURES",JSON.stringify({width,failures:audit.failures.slice(0,30),count:audit.failures.length}));
   assert.equal(audit.counts.classes,12);
   assert.equal(audit.counts.subclasses,70);
   assert.deepEqual(audit.reviewedSubclasses,reviewedSubclassFixture.subclasses,"exact source candidate identities in preview audit");
   assert.equal(audit.counts.features,362);
   assert.equal(audit.spellTables,36);assert.equal(audit.spellTiers,143);assert.equal(audit.spellCards,298); // Sea level 3 restores exactly two PHB spell cards.
   assert(audit.counts.paragraphs>=362);
   assert(audit.counts.semantic>3,"Semantic highlights missing from mounted long rules");
   assert(audit.counts.resources>0,"Rest/range resource highlights absent");
   assert.deepEqual(audit.failures,[],"Canonical/visual/selection parity failed");
   assert.deepEqual(errors,[],"Runtime script errors");
   // Screenshot an actually expanded subclass long-form rule in the same browser.
   await page.evaluate(()=>{
    S.cls=CLASSES.find(c=>c.n==="野蠻人");S.level=14;S.sub=PROG_2024["野蠻人"].subs.findIndex(x=>x.n==="狂戰士道途");
    if(S.sub<0)S.sub=0;
    S.subConfirmed=true;go(5);
   });
   await page.locator(".subclass-preview-tier").last().locator(":scope > summary").click();
   await page.locator(".subclass-preview-tier").last().scrollIntoViewIfNeeded();
   await page.screenshot({path:path.join(out,"subclass-"+width+".png"),fullPage:false});
   console.log("SUBCLASS_SEMANTIC_QA_PASS",JSON.stringify({width,...audit,failures:0}));
   await page.close();
  }
 }finally{await browser.close();await new Promise(ok=>server.close(ok));}
})().catch(err=>{console.error(err.stack||err);process.exitCode=1;});
