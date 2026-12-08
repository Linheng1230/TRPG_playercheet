"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const root=(process.env.QA_BASE||"http://127.0.0.1:18899").replace(/\/$/,"");
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined});
  try{
    for(const width of [320,390,1440]){
      const mobile=width<500;
      const page=await browser.newPage({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile});
      const errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("dialog",d=>d.accept());
      await page.goto(root+"/index.html?view=spells",{waitUntil:"load"});
      for(const sel of ["#firstVisitExpert","#closeRuleset"])if(await page.locator(sel).isVisible())await page.locator(sel).click();
      const name=await page.evaluate(()=>SPELLS.find(s=>s.identifier==="blindness-deafness").n);
      await page.locator("#srefQ").fill(name);
      await page.waitForFunction(()=>document.querySelectorAll(".sref-entry").length===1);
      const row=page.locator(".sref-entry").first();
      assert.equal(await row.locator("[data-spell-condition]").count(),2);
      for(const id of ["blinded","deafened"]){
        const disclosure=row.locator(`[data-spell-condition="${id}"]`);
        const trigger=disclosure.locator("summary");
        if(mobile) await trigger.tap();
        else {await trigger.focus();await trigger.press("Enter");}
        await disclosure.locator(".spell-condition-note p").first().waitFor({state:"visible"});
        assert.match(await disclosure.locator("a").getAttribute("href"),/br-2024\/rules-glossary/);
      }
      assert.match(page.url(),/view=spells/);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
  console.log("SPELL_CONDITION_CARDS_BROWSER_PASS 320/390/1440");
})().catch(e=>{console.error(e);process.exitCode=1;});
