"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
const base=(process.env.QA_BASE||"http://127.0.0.1:18899").replace(/\/$/,"");
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined});
 const output=process.env.QA_UX_SCREENSHOTS;
 if(output)fs.mkdirSync(output,{recursive:true});
 try{
  for(const width of [320,390,1440,2048]){
   const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<600});
   const page=await context.newPage();
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(base+"/index.html?view=creator",{waitUntil:"load"});
   for(const sel of ["#firstVisitExpert","#closeRuleset"])if(await page.locator(sel).isVisible())await page.locator(sel).click();
   assert.equal(await page.locator('link[href*="house-rules-ui-polish"]').evaluate(el=>!!el.sheet),true);
   assert.equal(await page.locator('link[href*="play-status-ui-polish"]').evaluate(el=>!!el.sheet),true);
   await page.evaluate(()=>{
    resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="戰士");S.classConfirmed=true;S.classLevels={戰士:1};
    S.sp=SPECIES[0];S.bg=BACKGROUNDS[0];go(2);
   });
   await page.locator("#enableHouseP0").click();
   assert.equal(await page.locator("#houseP0Mode").getAttribute("data-house-active"),"true");
   await page.locator("#houseOrderedMethod").click();
   await page.locator("#houseRollGroups").click();
   const groups=page.locator("[data-house-ability-row]");
   assert.equal(await groups.count(),2);
   for(const row of await groups.all()){
    assert.equal(await row.locator("[data-house-ability-values] > span").count(),6);
    assert((await row.locator("[data-house-group]").boundingBox()).height>=43.5);
   }
   if(output)await page.locator("#houseOrderedArea").screenshot({path:path.join(output,`house-groups-${width}.png`)});
   await groups.nth(1).locator("[data-house-group]").click();
   assert.equal(await page.locator("[data-house-selected]").count(),1);
   assert.equal(await page.evaluate(()=>S.houseP0.choice),1);
   assert.equal(await page.locator("[data-house-group]:enabled").count(),0);
   await page.evaluate(()=>go(5));
   await page.locator("#lvUp").click();
   const hpPanel=page.locator("[data-house-hp-panel]");
   assert(await hpPanel.isVisible());
   assert((await hpPanel.locator("[data-house-hp-fixed='2']").boundingBox()).height>=43.5);
   await hpPanel.locator("[data-house-hp-fixed='2']").click();
   assert.match(await hpPanel.innerText(),/固定值.+已確認/);
   const cancel=hpPanel.locator('[data-house-hp-cancel="2"]');
   const answer=async (accept)=>{
    const requested=page.waitForEvent("dialog");
    const clicking=cancel.click();
    const dialog=await requested;
    assert.equal(dialog.type(),"confirm");assert.match(dialog.message(),/取消 Lv2/);
    await (accept?dialog.accept():dialog.dismiss());
    await clicking;
   };
   const beforeCancel=await page.evaluate(()=>localStorage.getItem(SK.char(S.id)));
   const savedHp=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).houseP0.hp);
   await answer(false);
   assert.deepEqual(await savedHp(),JSON.parse(beforeCancel).houseP0.hp,"dismiss keeps the saved receipt");
   if(width===390){
    await page.evaluate(()=>{
     window.qaRestoreSetItem=Storage.prototype.setItem;
     Storage.prototype.setItem=function(key,value){if(key===SK.char(S.id))throw Error("simulated write failure");return window.qaRestoreSetItem.call(this,key,value)};
    });
    try{
     await answer(true);
     assert.equal(await cancel.count(),1,"write failure restores the confirmed choice");
     assert.deepEqual(await savedHp(),JSON.parse(beforeCancel).houseP0.hp);
    }finally{await page.evaluate(()=>{Storage.prototype.setItem=window.qaRestoreSetItem;delete window.qaRestoreSetItem})}
   }
   const stale=width===390?await page.context().newPage():null;
   if(stale){
    await stale.goto(base+"/index.html?view=creator",{waitUntil:"load"});
    await stale.evaluate(o=>{if(!deserialize(o).ok)throw Error("stale fixture did not load");go(5)},JSON.parse(beforeCancel));
   }
   await answer(true);
   assert(await hpPanel.locator('[data-house-hp-fixed="2"]').isVisible());
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).houseP0.hp[2]),undefined);
   if(stale){
    assert.equal(await stale.evaluate(()=>saveCurrent(true)),false,"a stale tab cannot resurrect a cancelled receipt");
    await stale.close();
   }
   const manual=hpPanel.locator('[data-house-hp-custom="2"]'),first=manual.locator('input[name="first"]'),extra=manual.locator('input[name="extra"]');
   await manual.locator("summary").click();
   assert.equal(await extra.isVisible(),false);
   await first.fill("1");
   assert.equal(await first.evaluate(el=>el.validity.valid),false,"physical die 1 must be rerolled");
   await first.fill("11");assert.equal(await first.evaluate(el=>el.validity.valid),false);
   await first.fill("10");assert.equal(await extra.isVisible(),false);
   await first.fill("4");
   assert.equal(await extra.isVisible(),true);assert.equal(await extra.getAttribute("required"),"");
   assert.equal(await extra.evaluate(el=>el.validity.valid),false,"needed extra roll cannot be skipped");
   if(output)await manual.screenshot({path:path.join(output,`house-hp-manual-${width}.png`)});
   await extra.fill("6");
   await manual.getByRole("button",{name:"確認骰值"}).click();
   assert.match(await hpPanel.innerText(),/擲骰 7.*4.*追加 6.*已確認/s);
   const customSave=await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))));
   assert.deepEqual(customSave.houseP0.hp[2],{cls:"戰士",faces:10,mode:"roll",roll:{first:[4],extra:[6]}});
   assert.equal(customSave.v,12);
   await page.evaluate(o=>{if(!deserialize(o).ok)throw Error("manual receipt did not reload");go(5)},customSave);
   assert.equal(await cancel.count(),1);
   await answer(true);
   await hpPanel.locator('[data-house-hp="2"]').click();
   assert.match(await hpPanel.innerText(),/擲骰 .+已確認/s);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).houseP0.hp[2].mode),"roll");

   const hpBefore=await page.evaluate(()=>{
    S.level=4;S.classLevels={戰士:4};
    S.houseP0.hp[2]={mode:"roll",roll:{first:[1,1,4],extra:[1,6]}};
    S.houseP0.hp[3]={mode:"roll",roll:{first:[7],extra:null}};
    S.houseP0.hp[4]={mode:"roll",roll:{first:[1,5],extra:[5]}};
    S.hpMode="roll";
    const before=[hpTotal(),JSON.stringify(S.houseP0.hp)];
    go(5);return before;
   });
   const records=hpPanel.locator(".hlab");
   assert.equal(await records.count(),3);
   const geometry=await records.evaluateAll(rows=>rows.map(row=>{
    const r=row.getBoundingClientRect();return {width:r.width,height:r.height,scroll:row.scrollWidth,client:row.clientWidth};
   }));
   assert(geometry.every(r=>r.width>170&&r.height<155&&r.scroll<=r.client+1),JSON.stringify(geometry));
   assert.match(await records.nth(0).innerText(),/1→1→4.*1→6.*已確認/s);
   assert.deepEqual(await page.evaluate(()=>[hpTotal(),JSON.stringify(S.houseP0.hp)]),hpBefore,"visual rendering does not change finalized rolls or HP");
   if(output)await hpPanel.screenshot({path:path.join(output,`house-hp-records-${width}.png`)});

   await page.evaluate(()=>{document.querySelector("#fName").value="測試角色｜群星下的行旅者";go(11)});
   const play=page.locator('#playStatusBody[data-house-play="true"]');
   assert.match(await play.locator(".ps-hero").innerText(),/2024 房規/);
   const rail=play.locator(".ps-workspace-views");
   assert(await rail.isVisible());
   assert(await play.locator(".ps-jump-scroll").isHidden());
   assert.equal((await rail.locator("button").first().innerText()).trim(),"全部");
   assert(await play.locator("#psInspiration").isVisible(),"heroic inspiration remains accessible in all view");
   const collision=play.locator("[data-house-collision]");
   assert.equal(await collision.count(),1);
   await collision.locator("summary").click();
   assert(await collision.locator("[data-house-collision-cues] .rule-em-number").count()>=2);
   assert(await collision.locator("[data-house-collision-cues] .rule-em-check").count()>=1);
   assert(await collision.locator("[data-house-collision-cues] [data-damage-type=bludgeoning]").count()>=1);
   const collisionForm=collision.locator("form[data-house-push-collision]");
   const collisionHP=await page.evaluate(()=>S.play.hp);
   await collisionForm.locator('[name="remaining"]').fill("20");
   await collisionForm.locator('[name="confirmed"]').check();
   await collisionForm.locator('button[type="submit"]').click();
   assert.match(await collisionForm.locator("[data-house-collision-result]").innerText(),/被推者 \d+ 點.*鈍擊.*最後一個空位/);
   assert(await collisionForm.locator("[data-house-collision-result] [data-damage-type=bludgeoning]").count()>=1);
   assert.equal(await page.evaluate(()=>S.play.hp),collisionHP,"collision calculator must not auto-damage character");
   assert.equal(await collisionForm.locator('[name="confirmed"]').isChecked(),false);
   assert(await collision.locator("summary").isVisible());
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),"collision card overflows the page");
   if(await page.locator("[data-sd-close]").isVisible())await page.locator("[data-sd-close]").click();
   const before=await page.evaluate(()=>S.play.hp);
   const dmg=play.locator(".ps-run-hud [data-ps-action='damage1']");
   assert((await dmg.boundingBox()).height>=43.5);
   await dmg.click();
   assert.equal(await page.evaluate(()=>S.play.hp),before-1);
   await play.locator("[data-ps-action='undo']").click();
   assert.equal(await page.evaluate(()=>S.play.hp),before);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),"page overflows");
   if(output)await play.locator(".ps-run-hud").screenshot({path:path.join(output,`play-hud-${width}.png`)});
   await page.evaluate(()=>{resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="戰士");S.classLevels={戰士:1};S.base={str:15,dex:12,con:14,int:10,wis:10,cha:10};go(11)});
   assert.equal(await play.count(),0);
   assert.equal(await page.locator("[data-house-collision]").count(),0);
   assert.doesNotMatch(await page.locator("#playStatusBody .ps-hero").innerText(),/房規/);
   assert.deepEqual(errors,[]);
   console.log("HOUSE_PLAY_UI_PASS "+width+"px");
   await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
