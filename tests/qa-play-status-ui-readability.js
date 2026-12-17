"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const url=pathToFileURL(path.join(root,"index.html")).href;
const output="D:\\Tools\\zizi-ai-runtime\\trpg-playercheet-qa\\play-status-ui-20261215";
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  for(const width of [320,390,480,1440]){
   const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
   const errors=[],dialogs=[];
   page.on("pageerror",e=>errors.push(e.message));
   page.on("dialog",async dialog=>{dialogs.push(dialog.type());await dialog.dismiss()});
   await page.goto(url,{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>window.DND5RSessionEffects&&typeof go==="function"&&typeof playStatusActionDeckHTML==="function"&&typeof arrangePlayActionWorkspace==="function");
   await page.evaluate(()=>{
    S.ruleset="2024";syncRulesetUI();S.id=newId();
    S.cls=CLASSES.find(x=>x.n==="戰士");S.level=4;S.classLevels={戰士:4};
    S.base={str:16,dex:12,con:14,int:10,wis:10,cha:10};
    S.play={hp:25,hpMax:hpTotal(),thp:0,hd:4,ds:{s:0,f:0},insp:false,res:{},resMax:{},custom:[],notes:"視覺 QA"};
    document.querySelector("#fName").value="Play UI QA "+S.id;
    go(11);document.querySelector("#rulesetModal")?.classList.remove("open");
   });
   await page.waitForTimeout(750);
   if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").evaluate(el=>el.click());
   const panel=page.locator("#playStatusBody");
   const life=panel.locator("#psLife");
   const conc=panel.locator('.session-effects[aria-label="專注管理"]');
   const states=panel.locator('.session-effects[aria-label="狀態效果管理"]');
   const main=panel.locator(".ps-unified-main");
   const rail=panel.locator(".ps-unified-rail");
   const notes=panel.locator("#psNotes");
   assert.equal(await panel.locator("[data-session-condition]").count(),14);
   assert.equal(await main.locator("#psResources").count(),1,"resources stay in main workspace");
   assert.equal(await main.locator("#psNotes").count(),1,"notes stay in main workspace");
   assert.equal(await rail.locator("#psResources").count(),0,"long resources must not stretch combat rail");
   assert.equal(await panel.locator(".ps-vitals-grid").count(),1);
   assert.equal(await panel.locator("#psHPAmount").count(),1);
   assert.equal(await panel.locator("#psTempAmount").count(),1);
   const geom=await page.evaluate(()=>{
    const a=document.querySelector(".ps-vitals-main").getBoundingClientRect();
    const b=document.querySelector(".ps-vitals-side").getBoundingClientRect();
    return {sameRow:Math.abs(a.top-b.top)<10,documentOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
   });
   assert.equal(geom.sameRow,width>=721,"HP/HD layout at "+width);
   assert(geom.documentOverflow<=1,"whole page overflow "+width+": "+geom.documentOverflow);
   const noteHeight=await notes.evaluate(el=>el.getBoundingClientRect().height);
   assert(noteHeight>=(width>=850?320:220),"notes editor too short at "+width+": "+noteHeight);
   const noteJump=panel.locator('.ps-workspace-views [data-ps-workspace-view="notes"]');
   assert.equal(await noteJump.count(),1,"one notes workspace entry");
   assert(await panel.locator(".ps-jump-scroll").isHidden(),"duplicate legacy row is not visible in normal play");
   assert.equal(await panel.locator(".ps-action-note-shortcut").count(),1,"dedicated note entry available");
   await noteJump.click();
   assert(await notes.isVisible());
   const expand=panel.locator(".ps-note-expand");
   await expand.click();
   assert.equal(await expand.getAttribute("aria-expanded"),"true");
   assert(await notes.evaluate(el=>el.getBoundingClientRect().height)>noteHeight,"expand actually increases note editor height");
   await expand.click();
   assert.equal(await expand.getAttribute("aria-expanded"),"false");
   const noteValue="視覺 QA 筆記 "+width;
   await notes.fill(noteValue);
   await page.waitForTimeout(30);
   assert.equal(await page.evaluate(()=>S.play.notes),noteValue,"notes must keep using S.play.notes");
   const query=panel.locator(".ps-note-find-input"),previous=panel.locator(".ps-note-find-prev"),next=panel.locator(".ps-note-find-next"),count=panel.locator(".ps-note-find-count");
   const searchNote="NPC：莫文 (A+)\n"+Array.from({length:30},(_,i)=>"場次 "+i+"：線索紀錄").join("\n")+"\nNPC：莫文 (A+)";
   await notes.fill(searchNote);
   await query.fill("NPC");
   assert.equal(await count.innerText(),"共 2 筆");
   await next.click();
   assert.equal(await notes.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),"NPC");
   assert.equal(await count.innerText(),"1 / 2 筆");
   await next.click();
   assert.equal(await notes.evaluate(e=>e.selectionStart),searchNote.lastIndexOf("NPC"));
   assert((await notes.evaluate(e=>e.scrollTop))>0,"late note match is visibly revealed inside the editor");
   assert.equal(await count.innerText(),"2 / 2 筆");
   await previous.click();
   assert.equal(await notes.evaluate(e=>e.selectionStart),0);
   await query.fill("(A+)");
   assert.equal(await count.innerText(),"共 2 筆","regex punctuation is literal");
   await query.press("Shift+Enter");
   assert.equal(await notes.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),"(A+)");
   await query.fill("不存在");
   assert.equal(await count.innerText(),"找不到符合的文字");
   assert(await next.isDisabled()&&await previous.isDisabled());
   assert.equal(await page.evaluate(()=>S.play.notes),searchNote,"search does not change canonical note text");
   await query.fill("");
   await notes.fill(noteValue);
   assert.equal(await panel.locator('#psRunNotes [data-ps-property]').count(),0,"property controls are outside notes");
   assert.equal(await panel.locator(".ps-note-heading").count(),6,"six narrative shortcuts in one editor");
   const iconCheck=await panel.locator(".ps-ui-icon").evaluateAll(async imgs=>{
    await Promise.all(imgs.map(img=>img.decode().catch(()=>{})));
    return {count:imgs.length,distinct:new Set(imgs.map(img=>img.src)).size,wrongSource:imgs.filter(img=>!img.src.includes("/assets/art/watercolor-academy/web/icons/play-20261216/")).map(img=>img.src),broken:imgs.filter(img=>!img.complete||!img.naturalWidth||img.alt!=="").map(img=>img.src)};
   });
   assert(iconCheck.count>=25,"all new tools have watercolor icons");
   assert.deepEqual(iconCheck.broken,[],"icon files resolve and stay decorative");
   assert(iconCheck.distinct>=24,"different commands use distinct artwork");
   assert.deepEqual(iconCheck.wrongSource,[],"all new icons use canonical shared catalog");
   if(width>=1280)await page.evaluate(()=>window.dispatchEvent(new Event("scroll")));
   assert(!/戰利品|裝備|物品/.test(await notes.getAttribute("placeholder")),"no property management in journal prompt");
   await notes.evaluate(el=>el.setSelectionRange(el.value.length,el.value.length));
   await panel.locator('[data-ps-note-heading="NPC"]').click();
   const expandedNote=noteValue+"\n\n## NPC\n";
   assert.equal(await notes.inputValue(),expandedNote);
   assert.equal(await page.evaluate(()=>S.play.notes),expandedNote,"heading insertion uses canonical note state");
   await panel.locator(".ps-note-back").click();
   const reaction=panel.locator('[data-ps-filter="reaction"]');
   await reaction.click();
   assert.equal(await reaction.getAttribute("aria-pressed"),"true");
   assert.equal(await panel.locator('.ps-ad-group:not([hidden])').count(),1,"only selected action group visible");
   assert.equal(await panel.locator('.ps-ad-group[data-ps-action-group="reaction"]').evaluate(el=>el.open),true);
   await panel.locator('[data-ps-filter="all"]').click();
   assert.equal(await panel.locator('.ps-ad-group[hidden]').count(),0,"all original action groups restored");
   const viewBar=panel.locator(".ps-workspace-views");
   assert.equal(await viewBar.count(),1,"one workspace switcher");
   await viewBar.locator('[data-ps-workspace-view="notes"]').click();
   assert(await notes.isVisible(),"focused notes visible");
   assert.equal(await panel.locator("#psActions").isVisible(),false,"focused notes hides action deck");
   assert.equal(await panel.locator("#psResources").isVisible(),false,"focused notes hides unrelated resources");
   assert.equal(await panel.locator("#psNotes").count(),1,"same note editor");
   if(width<=699){
    const dock=page.locator("#sharedDiceDock .sd-toggle");
    assert.equal(await dock.isVisible(),false,"collapsed dice overlay never covers focused journal");
    await panel.locator(".ps-note-dice").click();
    assert(await page.locator("#sharedDicePanel").isVisible(),"journal opens original dice panel");
    await page.locator("#sharedDicePanel [data-sd-close]").click();
    assert.equal(await dock.isVisible(),false,"closing dice restores unobstructed journal");
   }
   await panel.locator(".ps-note-back").click();
   assert(await panel.locator("#psActions").isVisible(),"jump reveals hidden original target");
   assert.equal(await viewBar.locator('[data-ps-workspace-view="actions"]').getAttribute("aria-pressed"),"true");
   await viewBar.locator('[data-ps-workspace-view="checks"]').click();
   assert(await panel.locator("#psSkills").isVisible());
   assert.equal(await panel.locator("#psSkills").evaluate(el=>el.open),true);
   await viewBar.locator('[data-ps-workspace-view="all"]').click();
   assert(await panel.locator("#psResources").isVisible(),"all mode restores resource controls");
   assert(await notes.isVisible(),"all mode restores notes");
   await viewBar.locator('[data-ps-workspace-view="property"]').click();
   assert.equal(await panel.locator("#psNotes").isVisible(),false);
   assert(await panel.locator("#psProperty").isVisible());
   assert.equal(await panel.locator("#psProperty [data-ps-property]").count(),4);
   if(width===390||width===1440)await panel.locator("#psProperty").screenshot({path:path.join(output,"property-"+width+".png")});
   const beforeGear=await page.evaluate(()=>JSON.stringify(S.gear));
   await panel.locator('[data-ps-property="equipment"]').click();
   assert.equal(await page.evaluate(()=>S.step),7,"equipment opens canonical character sheet");
   assert(await page.locator("#armorSel").isVisible());
   await page.evaluate(()=>go(11));
   await panel.locator('[data-ps-property="items"]').click();
   assert.equal(await page.evaluate(()=>S.step),7,"items opens canonical character sheet");
   assert(await page.locator('[data-bio="gearItems"]').isVisible());
   await page.evaluate(()=>go(11));
   await panel.locator('[data-ps-property="loot"]').click();
   assert.equal(await page.evaluate(()=>S.step),7,"received loot uses original inventory");
   assert(await page.locator('[data-gold="gp"]').isVisible());
   await page.evaluate(()=>go(11));
   assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),beforeGear,"navigation alone never creates items or gold");
   assert.equal(await notes.inputValue(),expandedNote,"notes preserved across inventory visits");
   if(width===390||width===1440){
    await panel.locator('[data-ps-property="magic-loot"]').click();
    assert.equal(await page.evaluate(()=>S.step),13,"received magic loot opens existing magic item catalog");
    assert.equal(await page.evaluate(()=>refTab),"item");
    await page.evaluate(()=>go(11));
    assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),beforeGear,"catalog entry never silently grants an item");
    await viewBar.locator('[data-ps-workspace-view="notes"]').click();
    await panel.locator("#psRunNotes").screenshot({path:path.join(output,"journal-"+width+".png")});
   }
   await viewBar.locator('[data-ps-workspace-view="all"]').click();
   const actionSearch=panel.locator(".ps-action-search");
   await actionSearch.fill("徒手打擊");
   assert.equal(await panel.locator(".ps-ad-card[data-ps-action-unarmed]:visible").count(),1,"matching unarmed action visible");
   assert.match(await panel.locator(".ps-action-results").innerText(),/1/);
   const pin=panel.locator("[data-ps-action-unarmed] .ps-action-pin");
   await pin.click();
   assert.equal(await pin.getAttribute("aria-pressed"),"true");
   await panel.locator(".ps-action-clear").click();
   await panel.locator('[data-ps-filter="favorites"]').click();
   assert.equal(await panel.locator(".ps-ad-card:visible").count(),1,"favorite filter uses original card");
   await pin.click();
   assert.equal(await panel.locator(".ps-ad-card:visible").count(),0,"unfavorite removes it");
   await panel.locator(".ps-spell-reset").click();
   await panel.locator('.ps-spell-filters select').first().selectOption("spells");
   assert.equal(await panel.locator("[data-ps-action-unarmed]").isVisible(),false);
   await panel.locator(".ps-spell-reset").click();
   await actionSearch.fill("NoSuchActionQAXXX");
   assert.equal(await panel.locator(".ps-ad-group:not([hidden])").count(),0);
   assert(await panel.locator(".ps-action-results").isVisible(),"no-result feedback");
   await panel.locator(".ps-action-clear").click();
   assert.equal(await actionSearch.inputValue(),"");
   assert.equal(await panel.locator(".ps-ad-card[hidden]").count(),0);
   await panel.locator(".ps-action-note-shortcut").click();
   assert(await notes.isVisible(),"note jump from action toolbar");
   await panel.locator(".ps-note-back").click();
   await page.evaluate(()=>{
    const nav=document.querySelector(".ps-jump-nav");
    const probe=document.createElement("button");
    probe.type="button";probe.dataset.psJump="qa-missing-play-target";
    nav.append(probe);probe.click();probe.remove();
   });
   await page.waitForTimeout(20);
   assert(!errors.some(message=>message.includes("contains")&&message.includes("Node")),"missing legacy jump target must fail closed");
   if(width>=1280){
    await page.evaluate(()=>window.scrollTo(0,document.querySelector("#psRunNotes").offsetTop/2));
    const pinned=await rail.evaluate(el=>{
     const nav=document.querySelector(".ps-jump-nav");
     return {position:getComputedStyle(el).position,top:el.getBoundingClientRect().top,navBottom:nav.getBoundingClientRect().bottom,bottom:el.getBoundingClientRect().bottom,height:innerHeight};
    });
    assert.equal(pinned.position,"sticky","combat rail is sticky on wide desktop");
    assert(pinned.top>=pinned.navBottom-2&&pinned.bottom<=pinned.height+2,"combat rail remains in viewport "+JSON.stringify(pinned));
    const rest=panel.locator("#psRest");
    await rail.evaluate(el=>el.scrollTop=0);
    await rest.evaluate(el=>el.classList.add("dnd5r-guide-focus"));
    await page.waitForTimeout(50);
    const guideRail=await rail.evaluate(el=>{
     const rr=el.getBoundingClientRect(),target=el.querySelector("#psRest"),tr=target.getBoundingClientRect();
     return {scrollTop:el.scrollTop,visible:tr.top>=rr.top-1&&tr.bottom<=rr.bottom+1};
    });
    assert(guideRail.scrollTop>0&&guideRail.visible,"guided target inside sticky rail must be revealed "+JSON.stringify(guideRail));
    await rest.evaluate(el=>el.classList.remove("dnd5r-guide-focus"));
    assert.deepEqual(errors,[],"guided sticky-rail scroll must not emit page errors");
   }
   if(width>=850){
    const flow=await page.evaluate(()=>{
     const a=document.querySelector("#psActions")?.getBoundingClientRect();
     const r=document.querySelector(".ps-unified-support > *")?.getBoundingClientRect();
     return {gap:a&&r?r.top-a.bottom:null};
    });
    assert(flow.gap!=null&&flow.gap>=0&&flow.gap<=32,"main workspace must continue directly after actions: "+flow.gap);
   }
   await states.locator('.session-condition-row:has([data-session-condition="blinded"]) summary').click();
   assert(await states.locator('.session-condition-row:has([data-session-condition="blinded"]) .ps-term-disadvantage').count()>0);
   assert(await states.locator('.session-condition-row:has([data-session-condition="blinded"]) .ps-term-advantage').count()>0);
   await states.locator('.session-condition-row:has([data-session-condition="restrained"]) summary').click();
   assert(await states.locator('.session-condition-row:has([data-session-condition="restrained"]) .ps-term-save').count()>0);
   const computed=await states.locator(".session-rule-lines p").first().evaluate(el=>({
    size:parseFloat(getComputedStyle(el).fontSize),
    lineHeight:parseFloat(getComputedStyle(el).lineHeight),
    width:el.getBoundingClientRect().width,
    scrollWidth:el.scrollWidth
   }));
   assert(computed.size>=15,"rule text too small "+width);
   assert(computed.lineHeight>=24,"line-height too low "+width);
   assert(computed.scrollWidth<=computed.width+2,"rule line overflow "+width);
   await life.screenshot({path:path.join(output,"life-"+width+".png")});
   await conc.screenshot({path:path.join(output,"concentration-"+width+".png")});
   await states.screenshot({path:path.join(output,"conditions-"+width+".png")});
   if(width===390||width===1440)await panel.screenshot({path:path.join(output,"play-status-full-"+width+".png")});
   await conc.locator("[data-session-start]").click();
   assert.equal(await page.evaluate(()=>S.play.concentration2024),"專注中");
   assert(await conc.locator("[data-session-start]").isDisabled());
   assert(await conc.locator("[data-session-end]").isEnabled());
   await page.locator("#psHPAmount").fill("22");
   await life.locator('[data-ps-action="damage"]').click();
   assert.match(await conc.locator(".session-save-alert").innerText(),/DC\s*11/);
   await conc.locator('[data-session-save="success"]').click();
   assert.equal(await page.evaluate(()=>S.play.concentration2024),"專注中");
   await conc.locator("[data-session-end]").click();
   assert.equal(await page.evaluate(()=>S.play.concentration2024),"");
   assert(await conc.locator("[data-session-start]").isEnabled());
   await panel.locator('[data-ps-action="hd"][data-ps-delta="-1"]').first().click();
   assert.equal(await page.evaluate(()=>S.play.hd),3);
   const popup=panel.locator(".ps-resource-tip.ft").first();
   if(await popup.count()){
    await popup.hover();
    await page.waitForTimeout(150);
    assert(await page.locator("#featureTip .ps-term").count()>0,"feature tooltip terms missing at "+width);
   }
   if(width===390||width===1440){
    const saved=await page.evaluate(()=>({ok:saveCurrent(true),id:S.id}));
    assert(saved.ok&&saved.id,"canonical character save accepted");
    await page.reload({waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>typeof arrangePlayActionWorkspace==="function"&&typeof go==="function");
    if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").evaluate(el=>el.click());
    await page.evaluate(()=>go(11));
    await viewBar.locator('[data-ps-workspace-view="notes"]').click();
    assert.equal(await notes.inputValue(),expandedNote,"journal text and inserted heading survive reload");
   }
   assert.deepEqual(dialogs,[],"no modal prompt expected");
   assert.deepEqual(errors,[],"script errors");
   console.log("PASS viewport "+width+"px: responsive, semantic rules, no prompt, HP/HD, save DC, captures");
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
