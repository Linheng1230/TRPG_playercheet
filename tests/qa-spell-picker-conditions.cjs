"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const base=(process.env.QA_BASE||"http://127.0.0.1:18899").replace(/\/$/,"");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM||undefined,headless:true});
 try{
  for(const width of [390,1440])for(const edition of ["2014","2024"]){
   const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390});
   await page.goto(base+"/index.html?view=creator",{waitUntil:"load"});
   for(const sel of ["#firstVisitExpert","#closeRuleset"])if(await page.locator(sel).isVisible())await page.locator(sel).click();
   const name=await page.evaluate(ed=>{
    S.ruleset=ed;S.level=1;
    S.cls=CLASSES.find(c=>c.n==="法師");S.classLevels={法師:1};
    go(6);
    return (ed==="2014"?SPELLS14:SPELLS).find(s=>s.n==="睡眠術"||s.n==="睡眠").n;
   },edition);
   const select=type=>page.locator(edition==="2014"?`#spellBody [data-sk="${type}"][data-sp="${name}"]`:`#spellBody [data-${type==="prepared"?"prep":type}="${name}"]`);
   const state=()=>page.evaluate(()=>JSON.stringify({book:[...S.spellbook],prep:[...S.prepared],byClass:S.spellByClass}));
   const inspect=async choice=>{
    const prev=await state();
    const cell=choice.locator("..");
    assert.equal(await cell.getAttribute("class"),"spell-picker-condition-cell");
    const summary=cell.locator(':scope > .spell-condition-cards [data-rule-condition="unconscious"] > summary');
    if(width===390)await summary.tap({timeout:4000});
    else {await summary.focus();await summary.press("Enter");}
    const panel=summary.locator("..");
    assert.match(await panel.locator("a").getAttribute("href"),edition==="2014"?/basic-rules-2014\/appendix-a-conditions#Unconscious$/:/br-2024\/rules-glossary#UnconsciousCondition$/);
    assert(await panel.locator("a").isVisible());
    assert.equal(await state(),prev,"reading a condition must not select a spell");
   };
   const book=select("book");
   await inspect(book);
   assert(!(await book.getAttribute("class")).includes("inbook"));
   await book.locator(".sd").click();
   assert((await book.getAttribute("class")).includes("inbook"));
   const prepared=select("prepared");
   await inspect(prepared);
   await prepared.locator(".sd").click();
   assert((await prepared.getAttribute("class")).includes("selected"));
   if(edition==="2024"){
    await page.locator('[data-cf-group="tag"][data-cf-value="rit"]').click();
    assert(!(await book.locator("..").isVisible()),"filter hides the controls and card together");
   }
   await page.close();
  }
 }finally{await browser.close()}
 console.log("SPELL_PICKER_CONDITIONS_PASS 2014/2024 390/1440");
})().catch(e=>{console.error(e);process.exitCode=1});
