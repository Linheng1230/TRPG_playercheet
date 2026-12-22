"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html;charset=utf-8",".js":"text/javascript;charset=utf-8",".css":"text/css;charset=utf-8",".json":"application/json;charset=utf-8"};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/,"")||"index.html");
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.stat(file,(e,st)=>{if(e||!st.isFile()){res.writeHead(404);return res.end()}
 res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream","Cache-Control":"no-store"});fs.createReadStream(file).pipe(res)});
});
(async()=>{
 const base=await new Promise(resolve=>server.listen(0,"127.0.0.1",()=>resolve("http://127.0.0.1:"+server.address().port)));
 let browser;
 try{browser=await chromium.launch({headless:true})}
 catch(err){if(!/Executable doesn't exist/i.test(err.message))throw err;browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})})}
 const expected=["行動速查","法術位","職業資源","特性說明","目前狀態","短休／長休","數值速查","屬性調整值／豁免","狀態影響投影","生命值與生命骰","死亡豁免與英雄激勵","英雄激勵","專注管理","狀態效果","跑團筆記"];
 const output=process.env.QA_SCREEN_DIR||"";
 if(output)fs.mkdirSync(output,{recursive:true});
 try{
  for(const width of [320,390,480,1440]){
   const page=await browser.newPage({viewport:{width,height:width===1440?900:844},reducedMotion:"reduce"});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(8000);
   await page.goto(base+"/index.html",{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>typeof go==="function"&&window.PlayStatusCreatures5R);
   await page.waitForTimeout(250);
   if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
   if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
   await page.evaluate(()=>{
    S.ruleset="2024";S.cls=CLASSES.find(c=>c.n==="德魯伊");S.level=4;S.classLevels={德魯伊:4};
    ABILITIES.forEach(a=>S.base[a.k]=10);S.base.con=14;S.base.wis=16;S.base.dex=14;
    S.play.hp=null;S.play.hpMax=null;S.play.hd=null;S.play.ds={s:0,f:0};
    S.play.res={};S.play.resMax={};S.play.custom=[];S.slotsUsed={};S.play.insp=false;
    document.getElementById("fName").value="新版跑團導覽 QA";go(11);
   });
   if(width===320||width===390){
    const muralBefore=await page.locator(".wcs-inner-mural").evaluate(el=>getComputedStyle(el).backgroundImage);
    await page.setViewportSize({width,height:width===320?640:667});
    await page.evaluate(()=>window.scrollTo(0,0));
    const compact=await page.evaluate(()=>{
     const mural=document.querySelector(".wcs-inner-mural"),quick=document.querySelector(".ps-mobile-quick");
     return {art:getComputedStyle(mural).backgroundImage,muralHeight:mural.getBoundingClientRect().height,
      quickBottom:quick.getBoundingClientRect().bottom,quickTop:quick.getBoundingClientRect().top,viewport:innerHeight,color:getComputedStyle(quick).color,
      ink:getComputedStyle(document.querySelector("#playStatusBody")).getPropertyValue("--ps-ink").trim(),
      stats:[...quick.querySelectorAll("span")].map(s=>s.textContent.trim()),overflow:document.documentElement.scrollWidth-innerWidth};
    });
    assert.equal(compact.art,muralBefore,"original watercolor asset stays identical");
    assert.equal(compact.muralHeight,32,"short-phone play view reduces decorative mural height");
    assert(compact.quickTop>=0&&compact.quickBottom<=compact.viewport,"same-character quick stats visible on first screen: "+JSON.stringify(compact));
    assert.equal(compact.color,"rgb(55, 42, 33)","mobile quick numbers use dark parchment-readable ink");
    assert.deepEqual(compact.stats.map(t=>t.split(" ")[0]),["AC","HP","先攻","被動察覺"]);
    assert(compact.overflow<=1);
    await page.evaluate(()=>go(7));
    assert.equal(await page.locator(".wcs-inner-mural").evaluate(el=>el.getBoundingClientRect().height),112,"ordinary character view retains full artwork");
    await page.evaluate(()=>go(11));
    await page.setViewportSize({width,height:844});
   }
   if(width===390){
    await page.evaluate(()=>{document.querySelector("#fName").value="QA_LONG_UNBROKEN_CHARACTER_NAME_WITH_MORE_THAN_FIFTY_CHARACTERS_20261120";renderPlayStatusTab()});
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(overflow<=1,"long unbroken character names must wrap, not overflow: "+overflow);
   }
   const nav=page.locator("#playStatusBody > .ps-jump-nav");
   await nav.waitFor({state:"visible"});
    const legacy=nav.locator(".ps-jump-scroll");
    const workspace=nav.locator(".ps-workspace-views");
    assert(await legacy.isHidden(),"legacy row is hidden in ordinary play");
    assert(await workspace.isVisible(),"single illustrated workspace is visible");
    const labels=await legacy.locator("button").allTextContents();
    const statsLabel=width<700?"先攻":"數值速查";
    assert(expected.every(name=>labels.includes(name==="數值速查"?statsLabel:name)),"original section targets retained: "+labels.join(" / "));
    const targetIds=await legacy.locator("button").evaluateAll(buttons=>buttons.map(b=>b.dataset.psJump));
    assert.equal(new Set(targetIds).size,targetIds.length,"no duplicate target links");
    const views=await workspace.locator("button").evaluateAll(buttons=>buttons.map(b=>b.dataset.psWorkspaceView));
    assert.deepEqual(views,["all","actions","checks","resources","creatures","status","property","notes"].filter(k=>views.includes(k)));
    assert(["all","actions","checks","resources","status","property","notes"].every(k=>views.includes(k)));
    const bookmarks=await workspace.locator("button").evaluateAll(buttons=>buttons.map(b=>({key:b.dataset.psWorkspaceView,label:b.textContent.trim(),shadow:getComputedStyle(b).boxShadow,selected:b.getAttribute("aria-pressed")})));
    assert(bookmarks.every(b=>b.label&&b.shadow!=="none"&&b.shadow.includes("inset")),"visible workspace bookmarks should have color accents: "+JSON.stringify(bookmarks));
    assert(new Set(bookmarks.map(b=>b.shadow)).size>=6,"distinguishable section colors, not a single accent");
    assert.equal(bookmarks.filter(b=>b.selected==="true").length,1,"existing active-state indicator retained");
   assert.equal(await page.locator('#psLife [data-ps-action="damage1"],#psLife [data-ps-action="heal1"],#psLife [data-ps-action="hd"][data-ps-delta="-1"]').count(),0,"duplicated detail quick controls removed");
   assert.equal(await page.locator('.ps-run-hud [data-ps-action="damage1"],.ps-run-hud [data-ps-action="heal1"],.ps-run-hud [data-ps-action="hd"][data-ps-delta="-1"]').count(),3,"single primary HUD controls remain");
   assert.deepEqual(await page.locator(".ps-secondary-stats .ps-stat .ps-label").allTextContents(),["先攻","熟練加值","被動察覺","護甲等級 AC"],"advanced stats include AC sources without duplicating always-visible spell attack/DC");
   const ac=await page.evaluate(()=>acInfo());
   const advancedAC=page.locator(".ps-secondary-stats .ps-stat").filter({has:page.locator(".ps-label",{hasText:"護甲等級 AC"})});
   assert.equal((await advancedAC.locator(".ps-value").textContent()).trim(),String(ac.total),"AC detail shares the real character total");
   assert.equal((await advancedAC.locator(".ps-caption").textContent()).trim(),ac.rows.map(r=>r.l+" "+(r.v>=0?"+"+r.v:r.v)).join(" · "),"AC detail shows canonical source values");
   assert.deepEqual(await page.locator(".ps-run-magic-stat strong").allTextContents(),await page.evaluate(()=>playStatusSpellcasting().flatMap(p=>[fmt(p.attack),String(p.dc)])),"always-visible spell attack and DC use the actual character totals");
   assert.equal(await page.locator(".ps-run-magic-stat").count(),2,"caster HUD always shows spell attack and DC");
   const missing=await page.evaluate(()=>[...document.querySelectorAll('#playStatusBody .ps-section')].filter(s=>s.querySelector(':scope > h3')&&!document.querySelector('#playStatusBody [data-ps-jump="'+s.id+'"]')).map(s=>s.querySelector('h3').textContent));
   assert.deepEqual(missing,[],"every major heading has a jump");

   assert.equal(await page.locator('#playStatusBody [data-ps-action="creatureJump"]').count(),0);
    const geometry=await workspace.evaluate(el=>{
     const buttons=[...el.querySelectorAll("button")];
     return {wrap:getComputedStyle(el).flexWrap,rows:[...new Set(buttons.map(b=>Math.round(b.getBoundingClientRect().top)))],
       heights:buttons.map(b=>b.getBoundingClientRect().height),horizontal:el.scrollWidth-el.clientWidth,
       documentOverflow:document.documentElement.scrollWidth-innerWidth};
    });
    assert.equal(geometry.wrap,"nowrap");assert.equal(geometry.rows.length,1);
    assert(geometry.heights.every(h=>h>=43));assert(geometry.documentOverflow<=2);
    if(width===390)assert(geometry.horizontal>0,"mobile workspace uses one horizontally scrollable row");
    await page.evaluate(()=>{
     const el=document.querySelector("#playStatusBody > .ps-jump-nav");
     window.scrollTo(0,Math.ceil(window.scrollY+el.getBoundingClientRect().top+240));
    });
    await page.waitForTimeout(120);
    const sticky=await page.evaluate(()=>{
     const el=document.querySelector("#playStatusBody > .ps-jump-nav");
     return {top:el.getBoundingClientRect().top,global:document.querySelector("#stepNav").getBoundingClientRect().height};
    });
    assert(Math.abs(sticky.top-sticky.global)<10,"single workspace stays below global nav "+JSON.stringify(sticky));
    if(output)await page.screenshot({path:path.join(output,"e-live-sticky-"+width+".png"),fullPage:false});
    const reached=new Set();
    for(const key of views){
     const button=workspace.locator('[data-ps-workspace-view="'+key+'"]');
     assert.equal(await button.count(),1);
     await button.click();
     assert.equal(await button.getAttribute("aria-pressed"),"true");
     const visible=await page.evaluate(ids=>ids.filter(id=>{
      const el=document.getElementById(id);
      if(!el)return false;
      const outer=el.closest("details:not([open])");
      return !!(outer||el).getClientRects().length;
     }),targetIds);
     visible.forEach(id=>reached.add(id));
     if(key==="checks")assert(await page.locator("#psSkills").evaluate(el=>el.open),"checks opens native skill list");
    }
    assert.deepEqual(targetIds.filter(id=>!reached.has(id)),[],"every original target remains reachable through the workspace or permanent combat rail");
     if(width<700){
      await workspace.locator('[data-ps-workspace-view="notes"]').click();
      const offset=await workspace.evaluate(el=>el.scrollLeft);
      assert(offset>0,"last workspace entry requires horizontal scrolling");
      await page.evaluate(()=>renderPlayStatusTab());
      assert.equal(await workspace.locator('[data-ps-workspace-view="notes"]').getAttribute("aria-pressed"),"true");
      assert(Math.abs((await workspace.evaluate(el=>el.scrollLeft))-offset)<=2,"same-character rerender preserves horizontal nav offset");
      await page.evaluate(()=>go(7));
      await page.evaluate(()=>go(11));
      assert(Math.abs((await workspace.evaluate(el=>el.scrollLeft))-offset)<=2,"return to play preserves horizontal nav offset");
     }
     await workspace.locator('[data-ps-workspace-view="all"]').click();
    await page.locator('#playStatusBody [data-ps-action="damage1"]').click();
   const hpBefore=await page.evaluate(()=>S.play.hp);
   await page.locator('#playStatusBody [data-ps-action="heal1"]').click();
   assert.equal(await page.evaluate(()=>S.play.hp),hpBefore+1);
   assert.deepEqual(await legacy.locator("button").allTextContents(),labels,"shortcut survives state rerender");
   assert.equal(await page.locator("#stepNav .nav-ux-back").count(),1,"existing global back preserved");
   if(width===390){
    await page.evaluate(()=>{S.cls=CLASSES.find(c=>c.n==="野蠻人");S.classLevels={野蠻人:4};S.slotsUsed={};renderPlayStatusTab()});
    const noSlots=await legacy.locator("button").allTextContents();
    assert(!noSlots.includes("法術位"),"barbarian without slots must hide spell shortcut");
    assert(noSlots.includes("職業資源")&&noSlots.includes("特性說明"));
    await page.evaluate(()=>{S.ruleset="2014";renderPlayStatusTab()});
    const legacyLabels=await legacy.locator("button").allTextContents();
    for(const name of ["目前狀態","狀態影響投影","專注管理","狀態效果","法術位"])
     assert(!legacyLabels.includes(name),"2014/noncaster must not show "+name);
    const legacyMissing=await page.evaluate(()=>[...document.querySelectorAll("#playStatusBody .ps-section")].filter(s=>s.querySelector(":scope > h3")&&!document.querySelector('#playStatusBody [data-ps-jump="'+s.id+'"]')).map(s=>s.querySelector("h3").textContent));
    assert.deepEqual(legacyMissing,[],"2014 all major headings reachable");
   }
   assert.deepEqual(errors,[],"no page errors");
   console.log("PASS E modern sticky quick-nav "+width+"px: "+labels.join(" / "));
   await page.close();
  }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(err=>{console.error(err.stack||err);process.exitCode=1;server.close()});