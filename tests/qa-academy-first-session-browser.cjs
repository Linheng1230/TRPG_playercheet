"use strict";
const {enableArchivedCreatorFixture}=require("./support/legacy-2014-fixture.cjs");
const assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright");
const curriculum=require("../assets/first-session-tutorial-5r.js");
const base=process.env.QA_BASE?.replace(/\/?$/,"/");
if(!base)throw Error("QA_BASE required");
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 try{
  for(const width of [320,390,1440]){
   const c=await browser.newContext({viewport:{width,height:900}});const p=await c.newPage(),errors=[];
   p.on("pageerror",e=>errors.push(e.message));
   try{
    await p.goto(base+"academy.html?step=lesson.welcome",{waitUntil:"networkidle"});
    await p.locator("#academyContinueQuiz").click();
    await p.locator(".academy-choice").first().click();await p.locator(".academy-nav button").last().click();
    const before=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    await p.goto(base+"academy.html?step=practice.intro",{waitUntil:"networkidle"});
    assert(await p.locator("#academyQuiz").isHidden());
    assert.equal(await p.locator("details.academy-foundations-card").count(),curriculum.topics.length);
    assert.match(await p.locator(".academy-practice-notice").innerText(),/不擲骰.*不改角色資料/);
    await p.locator("details.academy-foundations-card summary").first().click();
    assert(await p.locator("details[open] .academy-example").first().isVisible());
    await p.getByRole("button",{name:"開始探索、社交、戰鬥情境"}).click();
    let count=0;
    for(const scene of curriculum.scenarios){
     for(const step of scene.steps){
      assert.match(await p.locator(".academy-panel h3").first().innerText(),new RegExp(step.title));
      assert(await p.locator("#academyPracticeNext").isDisabled());
      const practiceHint=p.locator("#academyPracticeNextHint");
      assert.match(await practiceHint.innerText(),/請先選擇一個行動/);
      assert.equal(await practiceHint.getAttribute("role"),"status");
      assert.equal(await practiceHint.getAttribute("aria-live"),"polite");
      assert.equal(await p.locator("#academyPracticeNext").getAttribute("aria-describedby"),"academyPracticeNextHint");
      const choice=step.choices.find(x=>x.feedback.tone==="hint")||step.choices[0];
      await p.getByRole("button",{name:choice.label,exact:true}).click();
      assert.equal(await p.locator("#academyPracticeFeedback h3").innerText(),choice.feedback.title);
      assert.match(await p.locator("#academyPracticeFeedback").innerText(),/角色卡位置/);
      assert(await p.locator("#academyPracticeNext").isEnabled());
      assert.match(await practiceHint.innerText(),/已選擇一個行動/);
      assert.equal(await p.evaluate(()=>document.activeElement?.id),"academyPracticeFeedback","keep existing feedback focus");
      assert(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);
      await p.locator("#academyPracticeNext").click();count++;
     }
    }
    assert.equal(await p.locator(".academy-practice-result h3").innerText(),"三種情境已練習完畢");
    assert.equal(await p.getByRole("link",{name:"回角色卡，查看自己的數值"}).getAttribute("href"),"./index.html?view=sheet");
    assert.equal(await p.getByRole("link",{name:"進入正式跑團工具"}).getAttribute("href"),"./index.html?view=play");
    assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),before,"practice never changes saved characters or quiz answers");
    await p.goto(base+"academy.html?step=lesson.welcome",{waitUntil:"networkidle"});
    assert.match(await p.locator("#academyContinueQuiz").innerText(),/已回答 1 \/ 10/);
    assert.deepEqual(errors,[]);
    console.log("PASS practice",width,count,"actual choices, feedback, complete, no storage writes, quiz preserved");
   }finally{await c.close()}
  }
  for(const edition of ["2024","2014"]){
   const c=await browser.newContext({viewport:{width:390,height:900}});const p=await c.newPage(),errors=[];
   if(edition==="2014")await enableArchivedCreatorFixture(c);
   p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());
   try{
    await p.goto(base+"academy.html?step=lesson.welcome",{waitUntil:"networkidle"});
    await p.locator("#academyChooseRules").click();
    await p.locator("#rulesetModal.open [data-ruleset='"+edition+"']").click();
    await p.locator("#firstVisitGuideMenu.open").waitFor({state:"visible"});
    await p.locator("#firstVisitStartGuide").click();
    await p.locator("#academyGuidedCoach").waitFor({state:"visible"});
    assert.match(await p.locator("#coachHeading").innerText(),new RegExp(edition==="2024"?"/ 9":"/ 8"));
    assert.equal(await p.locator("#academyFirstSession").count(),0,"practice link must not exist before character review");
    await p.locator("#classGrid [data-class-name='戰士']").click();
    await p.locator('[data-step="0"] .class-confirm-controls button').click();
    await p.locator("#stepNav .nav-primary button").filter({hasText:/^角色卡$/}).click();
    await p.locator("#academyFinishReview").waitFor({state:"visible"});
    assert.match(await p.locator("#academyFinishReview").innerText(),/仍待確認/);
    assert(await p.locator("#academyReview1").isVisible());
    assert.equal(await p.locator("#academyFirstSession").isVisible(),edition==="2024");
    await p.locator("#academySaveCharacter").click();
    assert.match(await p.locator("#academyFinishReview [role=status]").innerText(),/已儲存目前角色至本機/);
    const saved=await p.evaluate(()=>({id:S.id,saved:JSON.parse(localStorage.getItem("dnd5r:char:"+S.id)||"null")}));
    assert(saved.saved&&saved.saved.cls==="戰士");
    // Native navigation must clear stale review controls before its next animation frame.
    const exitReview=await p.evaluate(async()=>{go(1);await Promise.resolve();return {
      step:S.step,link:document.querySelectorAll("#academyFirstSession").length,
      hidden:document.getElementById("academyFinishReview").hidden
    };});
    assert.deepEqual(exitReview,{step:1,link:0,hidden:true},"review link and section must be cleared on navigation microtask");
    await p.evaluate(()=>go(7));
    await p.locator("#academyFinishReview").waitFor({state:"visible"});
    assert.equal(await p.locator("#academyFirstSession").isVisible(),edition==="2024");
    await p.locator("#academyReview1").click();assert.equal(await p.evaluate(()=>S.step),1);
    assert.equal(await p.locator("#academyFirstSession").count(),0,"practice link must be removed when leaving review");
    assert.deepEqual(errors,[]);
    console.log("PASS creator review",edition,"native save and missing-step navigation; no false completion");
   }finally{await c.close()}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
