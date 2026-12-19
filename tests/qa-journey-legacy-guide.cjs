const {enableArchivedCreatorFixture}=require("./support/legacy-2014-fixture.cjs");
const {chromium}=require("playwright"),assert=require("node:assert/strict"),base=process.env.QA_BASE||"http://127.0.0.1:18766/";
(async()=>{const browser=await chromium.launch({executablePath:process.env.QA_BROWSER});try{
  for(const [width,caster] of [[320,false],[320,true],[390,false],[1440,false],[390,true],[1440,true]]){
   const ctx=await browser.newContext({viewport:{width,height:900}});await enableArchivedCreatorFixture(ctx);const page=await ctx.newPage(),errors=[];
   page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
   try{
    page.setDefaultTimeout(15000);
    await page.goto(base+"index.html?view=creator");
    await page.locator("#firstVisitBeginner").click();
    async function advance(id){
     if(width<700){await page.locator(id).click();return;}
     for(let i=0;i<10;i++){
      await page.waitForFunction(()=>document.querySelector(".dnd5r-guide-focus"));
      await page.locator("#academyCoachLocate").click();
      const next=page.locator("#journeyNext");
      const label=await next.innerText();
      console.log(width,caster,id,label,await page.locator("#academyCoachHint").innerText());
      if(label==="前往下一階段"){
       assert(await page.locator(id+".dnd5r-guide-focus:enabled").isVisible());
       await next.click();return;
      }
      assert.equal(label,"下一步");await next.click();
     }
     throw Error("No stage transition");
    }
    await page.locator("#rulesetModal.open [data-ruleset='2014']").click();
    await page.locator("#firstVisitGuideMenu.open").waitFor({state:"visible"});
    assert(await page.locator("#firstVisitOpenQuiz").isHidden());
    await page.locator("#firstVisitStartGuide").click();
    const chosen=caster?"術士":"野蠻人";
    await page.locator("#classGrid [data-class-name="+JSON.stringify(chosen)+"]").click();
    await page.locator('[data-step="0"] .class-confirm-controls button').click();
    for(let i=0;i<12;i++){
     const select=page.locator('select[data-sg14-weapon]:not([disabled])').filter({has:page.locator('option[value=""]:checked')}).first();
     if(!await select.count())break;
     await select.selectOption({index:1});
    }
    assert(await page.evaluate(()=>S.ruleset==="2014"&&startingGearReady2014()));
    await advance("#next0");
    await page.locator("#bgGrid .pick-card").filter({has:page.locator(".name",{hasText:/士兵/})}).click();
    for(let i=0;i<12;i++){
     const select=page.locator('#bgDetail select[data-bg14]:not([disabled])').filter({has:page.locator('option[value=""]:checked')}).first();
     if(!await select.count())break;
     await select.selectOption({index:1});
    }
    await page.locator(".confirm-bg button").click();
    await page.locator("#spGrid .pick-card").filter({has:page.locator(".name",{hasText:/矮人/})}).click();
    for(let i=0;i<12;i++){
     const select=page.locator('#spDetail select[data-spch]:not([disabled])').filter({has:page.locator('option[value=""]:checked')}).first();
     if(!await select.count())break;
     await select.selectOption({index:1});
    }
    await page.locator(".confirm-sp button").click();
    await advance("#next1");
    for(const [i,k] of ["str","dex","con","int","wis","cha"].entries())await page.locator('#abilityGrid select[data-ab="'+k+'"]').selectOption(String((caster?[8,14,13,10,12,15]:[15,13,14,8,12,10])[i]));
    await page.locator("#confirmAbilities").click();
    await advance("#next2");
    for(let i=0;i<12&&!await page.locator(".confirm-skills button").isEnabled();i++){
     const open=page.locator('#skillGrid [data-skill]:not([disabled]):not([aria-pressed="true"])').first();
     assert(await open.count());await open.click();
    }
    await page.locator(".confirm-skills button").click();
    await advance("#next3");
    await page.locator("#fName").fill("QA 2014 初次冒險者 "+width);
    for(let i=0;i<12;i++){
     const select=page.locator('#languageChoices select:not([disabled])').filter({has:page.locator('option[value=""]:checked')}).first();
     if(!await select.count())break;
     await select.selectOption({index:1});
    }
    const confirmLang=page.locator("#confirmLanguages");
    if(await confirmLang.count()){assert(await confirmLang.isEnabled());await confirmLang.click();}
    await advance("#next4");
    if(caster){
     const sub=page.locator("#lvlBody [data-sub]").first();
     await page.waitForSelector(".dnd5r-guide-focus [data-sub]");await sub.click();
     await page.locator("#confirmSubclass.dnd5r-guide-focus").click();
     for(let i=0;i<8;i++){
      const sel=page.locator('#lvlBody select[data-c14]:not([disabled])').filter({has:page.locator('option[value=""]:checked')}).first();
      if(!await sel.count())break;
      await sel.selectOption({index:1});
     }
    }
    assert(await page.evaluate(()=>classChoicesReady14()));
    await advance("#next5");
    if(caster){
     const ci=await page.evaluate(()=>castingProfiles2014().find(x=>x.name==="術士"));
     assert(ci&&ci.kind==="known"&&ci.cant>0&&ci.prep>0);
     for(let i=0;i<ci.cant;i++)await page.locator('#spellBody .dnd5r-guide-focus button[data-sk="cantrips"]:not(.selected):not([disabled])').first().click({position:{x:5,y:5}});
     for(let i=0;i<ci.prep;i++)await page.locator('#spellBody .dnd5r-guide-focus button[data-sk="known"]:not(.selected):not([disabled])').first().click({position:{x:5,y:5}});
     assert.deepEqual(await page.evaluate(()=>({cantrips:spellStore2014("術士").cantrips.length,known:spellStore2014("術士").known.length})),{cantrips:ci.cant,known:ci.prep});
    }
    assert(await page.evaluate(()=>spellsReady2014()));
    await advance("#next6");
    assert.equal(await page.evaluate(()=>S.step),7);
    await page.locator("#academyFinishReview").waitFor({state:"visible"});
    assert.match(await page.locator("#academyFinishReview").innerText(),/基本項目已核對/);
    assert.equal(await page.locator("#academyFirstSession").count(),0,"2014 must not show 2024-only practice");
    assert.deepEqual(errors,[]);console.log("LEGACY_PASS",width,caster);
   }finally{await ctx.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
