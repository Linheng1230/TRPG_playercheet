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
   const contrast=el=>el.evaluate(n=>{
    const rgb=(v)=>v.match(/[\d.]+/g).map(Number);
    const light=(v)=>v.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
    let bg=[255,255,255];
    for(let box=n;box;box=box.parentElement){
     const v=rgb(getComputedStyle(box).backgroundColor);
     if(v.length===3||v[3]===1){bg=v;break;}
    }
    const v=[light(rgb(getComputedStyle(n).color)),light(bg)].sort((a,b)=>b-a);
    return (v[0]+.05)/(v[1]+.05);
   });
   const expand=async (card,id,edition="2024")=>{
    const details=card.locator('[data-rule-condition="'+id+'"]').first();
    const summary=details.locator("summary");
    if(mobile)await summary.tap();else {await summary.focus();await summary.press("Enter");}
    await details.locator(".spell-condition-note a").waitFor({state:"visible"});
    const href=await details.locator("a").getAttribute("href");
    assert.match(href,edition==="2014"?/basic-rules-2014\/appendix-a-conditions#/:/br-2024\/rules-glossary#.+Condition$/);
    assert.equal(await details.locator("p").count(),edition==="2014"?0:2);
   };
   // Real origin preview from the reported screenshot: halfling Bravery → Frightened.
   await page.evaluate(()=>go(1));
   await page.locator("#spGrid .pick-card").filter({hasText:"半身人"}).first().click();
   const origin=page.locator("#spDetail");
   const manualDice=page.locator("#sharedDiceDock .sd-toggle");
   await manualDice.waitFor({state:"visible"});
   await expand(origin,"frightened");
   assert.equal(await manualDice.isVisible(),!mobile,"closed manual dice cannot cover expanded origin rules on a phone");
   const note=origin.locator('[data-rule-condition="frightened"] .spell-condition-note').first();
   const named=note.locator(".rule-em-condition").first();
   const check=note.locator(".rule-em-check").first(), bad=note.locator(".rule-em-disadvantage").first();
   assert.equal(await named.innerText(),"恐慌");
   assert.equal(await check.innerText(),"檢定");
   assert.equal(await bad.innerText(),"劣勢");
   const colors=await Promise.all([named,check,bad].map(el=>el.evaluate(n=>getComputedStyle(n).color)));
   assert.equal(new Set(colors).size,3,"condition, check, and disadvantage use distinct meanings");
   for(const el of [named,check,bad])assert(await contrast(el)>=4.5,"highlight contrast on parchment");
   assert.match(await bad.evaluate(n=>getComputedStyle(n).textDecorationLine),/underline/);
   assert.equal(await bad.evaluate(n=>n.getClientRects().length),1,"劣勢 must not split between lines");
   assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
   if(process.env.QA_CONDITION_SHOT&&mobile)await note.screenshot({path:process.env.QA_CONDITION_SHOT});
   const hide=origin.locator('[data-rule-condition="frightened"] summary').first();
   await hide.click();
   await manualDice.waitFor({state:"visible"});
   await page.evaluate(()=>go(8));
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
   await page.keyboard.press("Escape");
   await page.evaluate(()=>{
    S.ruleset="2024";
    const button=document.querySelector("#qaLegacyFeature");
    button.dataset.tip=ZIZI_5R_SPECIES_RULES["半身人|勇氣"];
   });
   if(mobile)await legacy.tap();else await legacy.click();
   const dark=page.locator("#featureTip");
   await expand(dark,"frightened");
   const darkNote=dark.locator('[data-rule-condition="frightened"] .spell-condition-note').first();
   for(const name of ["condition","check","disadvantage"]){
    assert(await contrast(darkNote.locator(".rule-em-"+name).first())>=4.5,"highlight contrast in dark popover: "+name);
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
 } finally {await browser.close();}
 console.log("ALL_CARD_CONDITIONS_BROWSER_PASS 390/1440");
})().catch(e=>{console.error(e);process.exitCode=1;});
