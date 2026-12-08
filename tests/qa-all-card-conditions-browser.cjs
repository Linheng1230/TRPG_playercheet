"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const qa=(process.env.QA_BASE||"http://127.0.0.1:18899").replace(/\/$/,"");
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined});
 try{
  for(const width of [390,1440]){
   const mobile=width<500;
   const page=await browser.newPage({viewport:{width,height:890},hasTouch:mobile,isMobile:mobile});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
   await page.goto(qa+"/index.html?view=creator",{waitUntil:"load"});
   await page.waitForTimeout(300);
   for(const sel of ["#firstVisitExpert","#closeRuleset"])if(await page.locator(sel).isVisible())await page.locator(sel).click();
   await page.evaluate(()=>go(8)); // Existing rules reference.
   const tab=id=>page.locator('#refTabs [data-r="'+id+'"]');
   const expand=async (card,id,edition="2024")=>{
    const details=card.locator('[data-rule-condition="'+id+'"]').first();
    const summary=details.locator("summary");
    if(mobile)await summary.tap();else {await summary.focus();await summary.press("Enter");}
    await details.locator(".spell-condition-note a").waitFor({state:"visible"});
    const href=await details.locator("a").getAttribute("href");
    assert.match(href,edition==="2014"?/basic-rules-2014\/appendix-a-conditions#/:/br-2024\/rules-glossary#.+Condition$/);
    assert.equal(await details.locator("p").count(),edition==="2014"?0:2);
   };
   await tab("ability").click();
   await page.locator("#abilityRefQ").fill("震懾拳");
   const ability=page.locator(".ability-ref-card").filter({has:page.locator(".ability-ref-name").getByText("震懾拳",{exact:true})});
   await page.waitForFunction(()=>document.querySelectorAll(".ability-ref-card").length<12);
   await ability.locator(":scope > summary").click();
   await expand(ability,"stunned");
   await page.evaluate(()=>go(12)); // Existing character encyclopedia.
   await tab("gfeat").click();
   const poison=page.locator('tr[data-gfeat-id="poisoner"]');
   await expand(poison,"poisoned");
   await page.evaluate(()=>go(13)); // Existing tools compendium.
   await tab("item").click();
   await page.locator("#itemRefQ").fill("Wand of Paralysis");
   await page.waitForFunction(()=>document.querySelectorAll(".item-card").length===1);
   const wand=page.locator(".item-card").filter({hasText:"Wand of Paralysis"}).first();
   await wand.locator(":scope > summary").click();
   assert(await wand.evaluate(el=>el.open));
   await expand(wand,"paralyzed");
   await tab("creature").click();
   await page.locator("#creatureRefQ").fill("Giant Frog");
   await page.waitForFunction(()=>document.querySelectorAll(".creature-card").length===1);
   const frog=page.locator(".creature-card").filter({hasText:"Giant Frog"}).first();
   await frog.locator(":scope > summary").click();
   assert(await frog.evaluate(el=>el.open));
   await expand(frog,"restrained");
   // Fixture uses a real canonical feature and the production popover trigger/rendering.
   await page.evaluate(()=>{
    const button=document.createElement("button");
    button.className="ft";button.id="qaLegacyFeature";
    button.dataset.tipTitle="野蠻人 · 心靈空白狂暴";
    button.dataset.tip=Object.values(ALLDESC14).find(x=>typeof x==="string"&&x.includes("魅惑"))||"狂暴時免疫魅惑。";
    button.textContent="2014 特性詳情";button.style.cssText="position:fixed;bottom:50px;left:15px;z-index:999";
    S.ruleset="2014";document.body.append(button);
   });
   const legacy=page.locator("#qaLegacyFeature");
   if(mobile)await legacy.tap();else await legacy.click();
   await expand(page.locator("#featureTip"),"charmed","2014");
   assert.deepEqual(errors,[]);
   await page.close();
  }
 } finally {await browser.close();}
 console.log("ALL_CARD_CONDITIONS_BROWSER_PASS 390/1440");
})().catch(e=>{console.error(e);process.exitCode=1;});
