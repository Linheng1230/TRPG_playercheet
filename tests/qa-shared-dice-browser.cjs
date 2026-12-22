"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url");
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 let checks=0;
 try{
  // Real site CSS: a history-first panel must contain every control and long record.
  for(const [width,height] of [[320,640],[390,720],[390,844],[1440,900],[667,375]]){
   const context=await browser.newContext({viewport:{width,height}});
   const page=await context.newPage();
   await page.goto(process.env.QA_URL||pathToFileURL(path.resolve(__dirname,"../index.html")).href,{waitUntil:"domcontentloaded"});
   await page.waitForSelector("#firstVisitModal.open,#rulesetModal.open",{timeout:10000}).catch(()=>{});if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
   await page.waitForFunction(()=>window.CreatorDiceUI&&window.SharedDiceCore&&document.querySelector("#sharedDiceDock"));
   await page.evaluate(()=>{S.ruleset="2024";S.id="qa-layout";CreatorDiceUI.sync();for(let i=0;i<12;i++)CreatorDiceUI.roll("2d6+3","StarryWisp".repeat(12),"damage");});
   const panel=page.locator("#sharedDicePanel");
   const geometry=await panel.evaluate(p=>{
    const r=p.getBoundingClientRect(), h=p.querySelector(".sd-history"), hr=h.getBoundingClientRect();
    const inside=[...p.querySelectorAll("header,form,button,input,small,.sd-result strong,.sd-result b")].every(e=>{const b=e.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1&&e.scrollWidth<=e.clientWidth+2;});
    const controls=[...p.children].filter(e=>e!==h).map(e=>e.getBoundingClientRect().height);
    return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,height:r.height,history:hr.height,historyScroll:h.scrollHeight>h.clientHeight,overflow:p.scrollWidth>p.clientWidth+1,verticalScroll:p.scrollHeight>p.clientHeight+1,inside,controls,largest:hr.height>Math.max(...controls)};
   });
   console.log("dice-layout",width,height,JSON.stringify(geometry));
   assert.ok(geometry.x>=0&&geometry.y>=0&&geometry.right<=width+1&&geometry.bottom<=height+1,"panel fits viewport");
   assert.ok(geometry.inside&&!geometry.overflow,"text and controls fit horizontally");
   if(width<=640){
    const quickTargets=await panel.locator(".sd-quick button").evaluateAll(buttons=>buttons.map(button=>{const r=button.getBoundingClientRect();return {w:r.width,h:r.height}}));
    assert.equal(quickTargets.length,7,"seven quick dice remain available");
    assert.ok(quickTargets.every(x=>x.w>=44&&x.h>=44),"mobile quick dice meet 44px touch targets: "+JSON.stringify(quickTargets));
   }
   assert.ok(geometry.historyScroll,"history independently scrolls");
   assert.ok(geometry.largest,"history is the largest region");
   if(height>=640){assert.ok(!geometry.verticalScroll,"all controls fit normal portrait/desktop panel");assert.ok(geometry.history>=geometry.height*.38,"history gets meaningful space");}
   await panel.locator(".sd-history").evaluate(h=>h.scrollTop=h.scrollHeight);
   assert.ok(await panel.locator(".sd-history").evaluate(h=>h.scrollTop>0));
   await panel.locator("form input").fill("not-a-die");
   await panel.locator("form button").click();
   assert.equal(await panel.locator('[role="status"]').getAttribute("data-error"),"true");
   assert.ok(await panel.locator('[role="status"]').evaluate(e=>e.getBoundingClientRect().height>10&&e.scrollWidth<=e.clientWidth+2));
   assert.equal(await panel.locator(".sd-result").count(),12);
   await panel.locator("form input").fill("1d20");
   await panel.locator("form button").click({force:true});
   assert.match(await panel.locator(".sd-result").first().innerText(),/1d20/);
   assert.equal(await panel.locator('[role="status"]').getAttribute("data-error"),null);
   assert.equal(await panel.locator(".sd-history").evaluate(h=>h.scrollTop),0);
   await context.close();checks+=12;
  }

  for(const width of [390,1440]){
   const context=await browser.newContext({viewport:{width,height:width===390?844:900}});
   const page=await context.newPage(), errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(process.env.QA_URL||pathToFileURL(path.resolve(__dirname,"../index.html")).href,{waitUntil:"domcontentloaded"});
   await page.waitForSelector("#firstVisitModal.open,#rulesetModal.open",{timeout:10000}).catch(()=>{});if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
   await page.waitForFunction(()=>window.CreatorDiceUI&&window.SharedDiceCore&&document.querySelector("#sharedDiceDock"));
   const dock=page.locator("#sharedDiceDock"),panel=page.locator("#sharedDicePanel");
   // Use isolated QA state; never write a real character.
   await page.evaluate(()=>{S.ruleset="2024"; S.cls=CLASSES.find(c=>c.n==="\u5fb7\u9b6f\u4f0a")||CLASSES[0]; S.level=4;S.classLevels={[S.cls.n]:4};ABILITIES.forEach(a=>S.base[a.k]=10);S.base.str=16;S.base.dex=14;S.base.wis=16;S.id="qa-dice-a";if(S.gear) S.gear.weapons=[WEAPONS.find(w=>w[1]==="\u9577\u528d")?.[1]||WEAPONS[0][1]];renderPlayStatusTab();});
   // Clear first-visit modal in disposable browser if present, without changing production settings.
   if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
   await page.evaluate(()=>{for(const x of document.querySelectorAll("dialog[open]"))x.close();});
   const fixture=await page.evaluate(()=>{const b=document.querySelector("#playStatusBody .ps-ability button[data-sd-expr]");return {expr:b?.dataset.sdExpr,expected:mod(finalScore("str")),rolls:document.querySelectorAll("#playStatusBody .ps-ability button[data-sd-expr]").length,weapon:[...document.querySelectorAll("#playStatusBody [data-ps-action-weapon] button[data-sd-expr]")].map(x=>x.dataset.sdExpr)};});
   assert.equal(fixture.rolls,12);assert.equal(fixture.expr,"1d20"+(fixture.expected>=0?"+":"")+fixture.expected);checks+=2;
   assert.ok(fixture.weapon.length>=2,"weapon roll projections");checks++;
   // System-owned rolls (for example a merchant table draw) still persist, but
   // must not force the mobile overlay open and block the next page action.
   await page.evaluate(()=>{
    const id=S.id;
    S.id="qa-dice-system";CreatorDiceUI.sync();
    CreatorDiceUI.roll("1d6","系統抽選","damage",false);
    S.id=id;CreatorDiceUI.sync();
   });
   assert.equal(await panel.isVisible(),false,"system roll must not force the dice overlay open");checks++;
   await dock.locator(".sd-toggle").click({force:true});
   assert.equal(await panel.isVisible(),true);checks++;
   const box=await panel.boundingBox();assert.ok(box&&box.x>=0&&box.x+box.width<=width+1);checks++;
   await panel.locator("[data-sd-mode=adv]").click({force:true});
   await panel.locator("[data-sd-quick='1d20']").click({force:true});
   assert.match(await panel.locator(".sd-result").first().innerText(),/2d20kh1/);checks++;
   await panel.locator("input").fill("2d6+3");await panel.locator("form button").click({force:true});
   assert.match(await panel.locator(".sd-result").first().innerText(),/2d6\+3/);checks++;
   const before=await page.evaluate(()=>JSON.stringify(S.play));
   // Activate the real generated character-card button, independent of onboarding routing.
   await page.evaluate(()=>document.querySelector("#playStatusBody .ps-ability button[data-sd-expr]").click());
   assert.match(await panel.locator(".sd-result").first().innerText(),/2d20kh1/);checks++;
   assert.equal(await page.evaluate(()=>JSON.stringify(S.play)),before);checks++;
   await page.evaluate(()=>{S.id="qa-dice-b";CreatorDiceUI.sync()});
   assert.equal(await panel.locator(".sd-result").count(),0);checks++;
   await page.evaluate(()=>{S.id="qa-dice-a";CreatorDiceUI.sync()});
   assert.equal(await panel.locator(".sd-result").count(),3);checks++;
   // Verify persisted history after a real page reload, using the same disposable character ID.
   await page.reload({waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>window.CreatorDiceUI&&document.querySelector("#sharedDiceDock"));
   await page.evaluate(()=>{S.ruleset="2024";S.id="qa-dice-a";CreatorDiceUI.sync();go(11);});
   // Resume history from the play surface, where manual dice must remain available.
   assert.equal(await dock.locator(".sd-toggle").isVisible(),true);checks++;
   await dock.locator(".sd-toggle").click();
   assert.equal(await panel.locator(".sd-result").count(),3);checks++;
   // A separate 2014 character uses the exact existing legacy score and weapon projections.
   const legacy=await page.evaluate(()=>{S.ruleset="2014";S.id="qa-dice-legacy";S.cls=CLASSES.find(c=>c.n==="\u6230\u58eb")||CLASSES[0];S.level=3;S.classLevels={[S.cls.n]:3};ABILITIES.forEach(a=>S.base[a.k]=10);S.base.str=16;S.gear.weapons=[WEAPONS.find(w=>w[1]==="\u9577\u528d")?.[1]||WEAPONS[0][1]];renderPlayStatusTab();const b=document.querySelector("#playStatusBody .ps-ability button[data-sd-expr]");const w=document.querySelector("#playStatusBody [data-ps-action-weapon] button[data-sd-expr]");return {expr:b?.dataset.sdExpr,mod:mod(finalScore("str")),weapon:w?.dataset.sdExpr};});
   assert.equal(legacy.expr,"1d20"+(legacy.mod>=0?"+":"")+legacy.mod);assert.ok(legacy.weapon?.startsWith("1d20"));checks+=2;
   assert.equal(await panel.locator(".sd-result").count(),0);checks++;
   await page.evaluate(()=>{S.ruleset="2024";S.id="qa-dice-a";CreatorDiceUI.sync();});
   await panel.locator("[data-sd-clear]").click({force:true});
   assert.equal(await panel.locator(".sd-result").count(),0);checks++;
   // Manual quick rolls honor the selected mode for every die; the shared core keeps one result.
   for(const sides of [4,6,8,10,12,20,100]){
    for(const [mode,keep,expected] of [["adv","kh1",sides],["dis","kl1",1]]){
     await panel.locator("[data-sd-mode="+mode+"]").click({force:true});
     await page.evaluate(s=>{let i=0;const old=crypto.getRandomValues;crypto.getRandomValues=function(a){a[0]=i++?s-1:0;if(i===2)crypto.getRandomValues=old;return a;};},sides);
     await panel.locator("[data-sd-quick='1d"+sides+"']").click({force:true});
     const row=panel.locator(".sd-result").first();
     assert.match(await row.innerText(),new RegExp("2d"+sides+keep));
     assert.equal(await row.locator("b").textContent(),String(expected));checks+=2;
    }
   }
   await panel.locator("[data-sd-mode=adv]").click({force:true});
   await panel.locator("input").fill("1d8+3");await panel.locator("form button").click({force:true});
   assert.match(await panel.locator(".sd-result").first().innerText(),/2d8kh1\+3/);checks++;
   await page.evaluate(()=>CreatorDiceUI.roll("1d8","damage","damage"));
   assert.match(await panel.locator(".sd-result").first().innerText(),/1d8：/);checks++;
   await panel.locator("[data-sd-mode=normal]").click({force:true});
   await panel.locator("[data-sd-quick='1d8']").click({force:true});
   assert.match(await panel.locator(".sd-result").first().innerText(),/1d8：/);checks++;
   await panel.locator("[data-sd-close]").click({force:true});assert.equal(await panel.isVisible(),false);checks++;
   assert.deepEqual(errors,[]);checks++;
   await context.close();
  }
  console.log(JSON.stringify({pass:true,checks,widths:[390,1440]}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
