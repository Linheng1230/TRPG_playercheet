const {enableArchivedCreatorFixture}=require("./support/legacy-2014-fixture.cjs");
"use strict";
/* Human-equivalent local browser acceptance: no direct go() or state changes. */
const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const base=process.env.QA_BASE?.replace(/\/?$/,"/")||("file:///"+root.replace(/\\/g,"/")+"/");
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 const report=[];
 try{
  for(const [width,caster,wizard] of [[390,false],[1440,false],[390,true],[1440,true],[390,true,true]]){
   const ctx=await browser.newContext({viewport:{width,height:width===390?844:900},reducedMotion:"reduce"});
   const page=await ctx.newPage(),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   page.on("dialog",d=>d.accept());
   // Start from the actual shared directory URL on HTTP; file:// retains explicit creator behavior.
   await page.goto(base.startsWith("file:")?base+"home.html":base,{waitUntil:"domcontentloaded"});
   await page.locator("#journeyTryDice").click();
   await page.locator("#academyContinueQuiz").click();
   for(let i=0;i<10;i++){
    await page.locator(".academy-choice").first().click();
    await page.locator(".academy-nav button").last().click();
   }
   const recommended=await page.locator("#academyResult2 h3").innerText();
   await page.locator("#academyResult2 [data-action=academy-start-class]").click();
   await page.waitForURL(/index\.html\?view=creator/);
   await page.waitForTimeout(350);
   if(await page.locator("#rulesetModal.open").isVisible())await page.locator("#closeRuleset").click();
   assert.equal(await page.evaluate(()=>S.cls),null);
   assert.equal(await page.locator("#classGrid [data-class-name].selected").count(),1);
   const chosen=wizard?"法師":caster?"術士":recommended;
   if(caster)await page.locator("#classGrid [data-class-name="+JSON.stringify(chosen)+"]").click();
   await page.locator('[data-step="0"] .class-confirm-controls button').click();
   assert.equal(await page.evaluate(()=>S.cls.n),chosen);
   if(width>=700)await page.locator("#next0").click();
   else assert.equal(await page.evaluate(()=>S.step),1,"mobile confirm continues to origin");
   if(caster){
    if(await page.locator("#bgGuide [data-bg-view=all]").isVisible())await page.locator("#bgGuide [data-bg-view=all]").click();
    await page.locator("#bgGrid .pick-card").filter({has:page.locator(".name",{hasText:/士兵/})}).click();
    await page.locator("#spGrid .pick-card").filter({has:page.locator(".name",{hasText:/矮人/})}).click();
   }
   await page.waitForFunction(()=>!!S.bg&&!!S.sp);
   const bg=await page.evaluate(()=>S.bg.n),sp=await page.evaluate(()=>S.sp.n);
   for(const sel of await page.locator("#bgDetail select[data-bg24tool]").all()){
    if(await sel.locator("option").count()>1)await sel.selectOption({index:1});
   }
   const originOptions=page.locator("#bgDetail [data-originpick]");
   for(let i=0;i<3;i++){
    const ready=await page.locator(".confirm-bg button").isEnabled();
    if(ready)break;
    const first=originOptions.filter({hasNot:page.locator("[aria-pressed=true]")}).first();
    if(await first.count())await first.click();
   }
   assert.equal(await page.locator(".confirm-bg button").isEnabled(),true,"background still requires inputs: "+bg);
   await page.locator(".confirm-bg button").click();
   assert.equal(await page.evaluate(()=>S.bgConfirmed),true);
   const options=page.locator("#spDetail select[data-spch]");
   for(const select of await options.all()){
    const items=select.locator("option");if(await items.count()>1&&await select.isEnabled())await select.selectOption({index:1});
   }
   const speciesChoiceConfirm=page.locator("#spDetail [data-confirm-species-choices]");
   if(await speciesChoiceConfirm.count()&&await speciesChoiceConfirm.isEnabled())await speciesChoiceConfirm.click();
   assert.equal(await page.locator(".confirm-sp button").isEnabled(),true,"species still needs inputs: "+sp);
   await page.locator(".confirm-sp button").click();
   assert.equal(await page.evaluate(()=>S.spConfirmed),true);
   assert.equal(await page.locator("#next1").isEnabled(),true,"must allow advancing to abilities");
   if(width>=700)await page.locator("#next1").click();
   assert.equal(await page.evaluate(()=>S.step),2,"final origin confirmation must navigate to abilities");
   await page.locator("#academyApplySuggestedAbilities").click();
   assert.equal(await page.locator("#confirmAbilities").isEnabled(),true,"background bonuses and ability values must satisfy existing gates");
   await page.locator("#confirmAbilities").click();
   if(width<700)assert.equal(await page.evaluate(()=>S.step),3);
   assert.equal(await page.evaluate(()=>S.abilitiesConfirmed),true,"original final ability confirmation used");
   const snapshot=await page.evaluate(()=>({cls:S.cls.n,bg:S.bg.n,sp:S.sp.n,base:S.base,bonus:S.bonus,classConfirmed:S.classConfirmed,bgConfirmed:S.bgConfirmed,spConfirmed:S.spConfirmed,abilityConfirmed:S.abilitiesConfirmed,step:S.step}));
   await page.reload({waitUntil:"domcontentloaded"});
   assert.deepEqual(await page.evaluate(()=>({cls:S.cls.n,bg:S.bg.n,sp:S.sp.n,base:S.base,bonus:S.bonus,classConfirmed:S.classConfirmed,bgConfirmed:S.bgConfirmed,spConfirmed:S.spConfirmed,abilityConfirmed:S.abilitiesConfirmed})),((({step,...rest})=>rest)(snapshot)),"reload must preserve original Creator data (navigation restarts at step 0)");
   // Continue after the original reload assertions through the real creator gates.
   // No go(), direct S writes or synthetic imported role: every change is a UI action.
   await page.locator("#stepNav .nav-primary button").filter({hasText:/^角色創建$/}).click();
   await page.locator("#next0").click();
   await page.locator("#next1").click();
   await page.locator("#next2").click();
   assert.equal(await page.evaluate(()=>S.step),3);
   for(let i=0;i<12&&!await page.locator(".confirm-skills button").isEnabled();i++){
    const open=page.locator('#skillGrid [data-skill]:not([disabled]):not([aria-pressed="true"])').first();
    assert(await open.count(),"remaining legal skill selection required");
    await open.click();
   }
   assert(await page.locator(".confirm-skills button").isEnabled());
   await page.locator(".confirm-skills button").click();
   assert(await page.evaluate(()=>skillsReady()));
   if(width>=700)await page.locator("#next3").click();
   else assert.equal(await page.evaluate(()=>S.step),4);
   await page.locator("#fName").fill("QA 新手冒險者 "+width);
   const optionalDetails=page.locator("#creatorOptionalDetails:not([open]) > summary");
   if(await optionalDetails.isVisible())await optionalDetails.click();
   await page.locator("#fPlayer").fill("QA");
   for(let i=0;i<12;i++){
    const select=page.locator('#languageChoices select:not([disabled])').filter({has:page.locator('option[value=""]:checked')}).first();
    if(!await select.count())break;
    await select.selectOption({index:1});
   }
   const confirmLang=page.locator("#confirmLanguages");
   if(await confirmLang.count()){assert(await confirmLang.isEnabled());await confirmLang.click();}
   assert(await page.evaluate(()=>languageSummary().confirmed));
   if(width>=700)await page.locator("#next4").click();
   else assert.equal(await page.evaluate(()=>S.step),5);
   assert.equal(await page.evaluate(()=>S.level),1);
   assert.equal(await page.evaluate(()=>S.cls.n),chosen);
   const mastery=await page.evaluate(()=>masteryCount());
   const opts=await page.locator("#mastGrid [data-mw]").evaluateAll(xs=>xs.map(x=>x.dataset.mw));
   assert(opts.length>=mastery);
   for(const name of opts.slice(0,mastery)){
    await page.locator("#mastGrid [data-mw="+JSON.stringify(name)+"]").click();
   }
   assert(await page.evaluate(()=>classChoicesReady2024()),"class feature choices must satisfy canonical gate");
   assert(await page.locator("#next5").isEnabled());
   await page.locator("#next5").click();
   assert.equal(await page.evaluate(()=>S.step),6);
   if(caster){
    const ci=await page.evaluate(()=>castInfo());assert(ci&&ci.cant>0&&ci.prep>0&&ci.book===!!wizard);
    assert.equal(await page.locator("#next6").isEnabled(),false);
    assert.match(await page.locator("#initialSpellStatus").innerText(),new RegExp("戲法 0/"+ci.cant));
    if(width===390&&!wizard){
     // The step navigation still allows preview and draft saving, not a false completion.
     await page.locator("#stepNav .nav-secondary button").filter({hasText:/初始裝備/}).click();
     await page.locator('[data-classgear="B"]').click();
     await page.locator('[data-bggear="B"]').click();
     await page.locator("[data-startgear-final]").click();
     assert.equal(await page.locator("#nextGear").innerText(),"補選法術");
     await page.locator("#nextGear").click();
     assert.equal(await page.evaluate(()=>S.step),6);
     await page.locator("#stepNav .nav-primary button").filter({hasText:/^角色卡$/}).click();
     assert.equal(await page.locator("#academyReview6").innerText(),"回到法術");
     assert.equal(await page.locator("#finalSkillPractice").isVisible(),false);
     assert.equal(await page.locator("#academyFirstSession").isVisible(),false);
     assert.equal(await page.locator("#academyStartPlay").isVisible(),false);
     await page.locator("#academySaveCharacter").click();
     assert(await page.evaluate(()=>!!localStorage.getItem("dnd5r:char:"+S.id)));
     await page.locator(".fs-to-play").click();
     assert.equal(await page.evaluate(()=>S.step),6);
    }
    const choose=selector=>page.locator("#spellBody button[data-"+selector+"]:not(.selected):not(.inbook):not([disabled])").first().click({position:{x:5,y:5}});
    for(let i=0;i<ci.cant;i++)await choose("cant");
    if(wizard){
     const quota=await page.evaluate(()=>spellbookMax());
     assert.match(await page.locator("#initialSpellStatus").innerText(),new RegExp("法術書 0/"+quota));
     for(let i=0;i<quota;i++)await choose("book");
    }
    for(let i=0;i<ci.prep-1;i++)await choose("prep");
    assert.equal(await page.locator("#next6").isEnabled(),false,"the last choice is required");
    await choose("prep");
    assert.deepEqual(await page.evaluate(()=>({cantrips:S.cantrips.size,prepared:S.prepared.size})),{cantrips:ci.cant,prepared:ci.prep});
    const drop=page.locator("#spellBody button[data-prep].selected:enabled").first();
    const chosenSpell=await drop.getAttribute("data-prep");
    await drop.click({position:{x:5,y:5}});
    assert.equal(await page.locator("#next6").isEnabled(),false,"removal reopens the requirement");
    await page.locator("#spellBody button[data-prep="+JSON.stringify(chosenSpell)+"]").click({position:{x:5,y:5}});
   }else assert.equal(await page.evaluate(()=>castInfo()),null,"non-caster must not require ordinary spells");
   assert(await page.locator("#next6").isEnabled());
   assert.equal(await page.locator("#initialSpellStatus").isVisible(),false);
   await page.locator("#next6").click();
   assert.equal(await page.evaluate(()=>S.step),14);
   if(!await page.evaluate(()=>isStartingGear24Final())){
    await page.locator(caster?'[data-classgear="B"]':'[data-classgear="A"]').click();
    await page.locator('[data-bggear="B"]').click();
    const direct=await page.locator("[data-startgear-finish]").isVisible();
    await page.locator("[data-startgear-final]").click();
    assert.equal(await page.evaluate(()=>S.step),direct?7:14,"confirmation follows the displayed action");
   }
   assert(await page.evaluate(()=>isStartingGear24Final()));
   if(await page.evaluate(()=>S.step===14))await page.locator("#nextGear").click();
   assert.equal(await page.evaluate(()=>S.step),7);
   await page.locator("#academyFinishReview").waitFor({state:"visible"});
   assert.match(await page.locator("#academyFinishReview").innerText(),/基本項目已核對/);
   assert.equal(await page.locator("#academyFinishReview button[id^=academyReview]").count(),0);
   await page.locator("#academySaveCharacter").click();
   assert.match(await page.locator("#academyFinishReview [role=status]").innerText(),/已儲存目前角色至本機/);
   const completed=await page.evaluate(()=>({
    id:S.id,name:document.getElementById("fName").value,
    stored:JSON.parse(localStorage.getItem("dnd5r:char:"+S.id)||"null"),
    skills:skillsReady(),language:languageSummary().confirmed,choices:classChoicesReady2024(),gear:isStartingGear24Final(),
    cantrips:[...S.cantrips].sort(),prepared:[...S.prepared].sort()
   }));
   assert(completed.stored&&completed.stored.meta.name===completed.name&&completed.stored.cls===chosen&&completed.skills&&completed.language&&completed.choices&&completed.gear);
   // This is a disposable, normally created local QA role, never a real account.
   // Follow the actual character-to-practice link, then return to the same saved role.
   await page.locator("#academyFirstSession").click();
   if(width<700){
    assert(await page.locator("#finalSkillPractice").evaluate(el=>el.open));
    assert.match(page.url(),/index\.html\?view=creator/);
   }else{
    await page.waitForURL(/home\.html\?step=practice\.intro/);
    await page.locator("details.academy-foundations-card").first().waitFor({state:"visible"});
    assert.equal(await page.locator("details.academy-foundations-card").count(),12);
    await page.getByRole("link",{name:"先回角色卡"}).click();
    await page.waitForURL(/index\.html\?view=sheet/);
    if(await page.locator("#rulesetModal.open").isVisible())await page.locator("#closeRuleset").click();
   }
   assert.equal(await page.evaluate(()=>S.id),completed.id);
   await page.locator(".fs-to-play").click();
   const diceReceipt=process.env.QA_SHARED_DICE==="1"?await require("./qa-shared-dice-real-player.cjs").exercise(page,{width,caster}):null;
   const hp=page.locator("#playStatusBody .ps-run-hp-row strong");
   const undo=page.locator('#playStatusBody [data-ps-action="undo"]');
   const initial=await hp.innerText();
   await page.locator('#playStatusBody [data-ps-action="damage1"]').click();
   assert.notEqual(await hp.innerText(),initial);
   await undo.click();assert.equal(await hp.innerText(),initial);
   if(caster){
    const slot=page.locator('#playStatusBody [data-ps-action="slot"][data-ps-key="l1"][data-ps-delta="1"]');
    const count=()=>slot.locator("xpath=../..").locator(".ps-count").innerText();
    const before=await count();await slot.click();assert.notEqual(await count(),before);
    await undo.click();assert.equal(await count(),before);
   }
   await page.waitForTimeout(1100);
   await page.reload({waitUntil:"domcontentloaded"});
   if(await page.locator("#rulesetModal.open").isVisible())await page.locator("#closeRuleset").click();
   assert.deepEqual(await page.evaluate(()=>({id:S.id,name:document.getElementById("fName").value,skills:skillsReady(),language:languageSummary().confirmed,choices:classChoicesReady2024(),gear:isStartingGear24Final()})),{id:completed.id,name:completed.name,skills:true,language:true,choices:true,gear:true});
   assert.deepEqual(await page.evaluate(()=>({cantrips:[...S.cantrips].sort(),prepared:[...S.prepared].sort()})),{cantrips:completed.cantrips,prepared:completed.prepared},"reload preserves exact spell selections");
   await page.locator("#stepNav .nav-primary button").filter({hasText:/^跑團狀態$/}).click();
   assert.equal(await hp.innerText(),initial);
   if(diceReceipt)await require("./qa-shared-dice-real-player.cjs").reloaded(page,diceReceipt);
   if(width===390&&!caster){
    await page.goto(base+"home.html",{waitUntil:"domcontentloaded"});
    await page.getByRole("link",{name:"我已有角色，開啟角色庫"}).click();
    await page.locator("#rosterModal.open").waitFor({state:"visible"});
    const role=page.locator("#rosterList [data-load="+JSON.stringify(completed.id)+"]");
    assert(await role.isVisible());
    await role.click();
    assert.equal(await page.evaluate(()=>S.id),completed.id);
    assert.equal(await page.locator("#fName").inputValue(),completed.name);
    assert.equal(await page.locator("#rosterModal.open").count(),0);
   }
   assert.deepEqual(errors,[],"browser errors");
   report.push({width,caster,cls:chosen,bg,sp,confirmed:"class+origin+abilities+skills+language+class choices+gear+save+HP undo+reload",state:snapshot,errors});
   await ctx.close();
  }
  // The 2014 beginner follows its own rule chooser and native starting-gear,
  // racial-ability and language controls; never route it through the 2024 quiz.
  for(const [width,caster] of [[390,false],[1440,false],[390,true],[1440,true]]){
   const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});await enableArchivedCreatorFixture(ctx);const page=await ctx.newPage(),errors=[];
   page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
   try{
    await page.goto(base.startsWith("file:")?base+"home.html":base,{waitUntil:"domcontentloaded"});
    await page.locator("#journeyTryDice").click();
    await page.locator("#academyChooseRules").click();
    const original2014=page.locator("#rulesetModal.open [data-ruleset='2014']");
    const alternateEditions=page.locator("#rulesetModal.open [data-novice-edition-more]");
    if(width<700){
     await alternateEditions.waitFor({state:"visible"});
     assert(await page.locator("#rulesetModal.open [data-ruleset='2024']").isVisible(),"first-time mobile shows the recommended edition");
     assert(await original2014.isHidden(),"2014 is disclosed only on request, not removed");
     await alternateEditions.click();
     assert.equal(await alternateEditions.getAttribute("aria-expanded"),"true");
    }else assert.equal(await alternateEditions.count(),0,"desktop edition chooser unchanged");
    await original2014.click();
    await page.locator("#academyGuidedCoach").waitFor({state:"visible"});
    assert.equal(await page.locator("#firstVisitGuideMenu.open").count(),0,"direct 2014 route should not present a second guide choice");
    assert(await page.locator("#firstVisitOpenQuiz").isHidden());
    const chosen=caster?"術士":"野蠻人";
    await page.locator("#classGrid [data-class-name="+JSON.stringify(chosen)+"]").click();
    await page.locator('[data-step="0"] .class-confirm-controls button').click();
    for(let i=0;i<12;i++){
     const select=page.locator('select[data-sg14-weapon]:not([disabled])').filter({has:page.locator('option[value=""]:checked')}).first();
     if(!await select.count())break;
     await select.selectOption({index:1});
    }
    assert(await page.evaluate(()=>S.ruleset==="2014"&&startingGearReady2014()));
    await page.locator("#next0").click();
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
    await page.locator("#next1").click();
    for(const [i,k] of ["str","dex","con","int","wis","cha"].entries())await page.locator('#abilityGrid select[data-ab="'+k+'"]').selectOption(String((caster?[8,14,13,10,12,15]:[15,13,14,8,12,10])[i]));
    await page.locator("#confirmAbilities").click();
    await page.locator("#next2").click();
    for(let i=0;i<12&&!await page.locator(".confirm-skills button").isEnabled();i++){
     const open=page.locator('#skillGrid [data-skill]:not([disabled]):not([aria-pressed="true"])').first();
     assert(await open.count());await open.click();
    }
    await page.locator(".confirm-skills button").click();
    await page.locator("#next3").click();
    await page.locator("#fName").fill("QA 2014 初次冒險者 "+width);
    for(let i=0;i<12;i++){
     const select=page.locator('#languageChoices select:not([disabled])').filter({has:page.locator('option[value=""]:checked')}).first();
     if(!await select.count())break;
     await select.selectOption({index:1});
    }
    const confirmLang=page.locator("#confirmLanguages");
    if(await confirmLang.count()){assert(await confirmLang.isEnabled());await confirmLang.click();}
    await page.locator("#next4").click();
    if(caster){
     const sub=page.locator("#lvlBody [data-sub]").first();
     await sub.click();
     await page.locator("#confirmSubclass").click();
     for(let i=0;i<8;i++){
      const sel=page.locator('#lvlBody select[data-c14]:not([disabled])').filter({has:page.locator('option[value=""]:checked')}).first();
      if(!await sel.count())break;
      await sel.selectOption({index:1});
     }
    }
    assert(await page.evaluate(()=>classChoicesReady14()));
    await page.locator("#next5").click();
    if(caster){
     const ci=await page.evaluate(()=>castingProfiles2014().find(x=>x.name==="術士"));
     assert(ci&&ci.kind==="known"&&ci.cant>0&&ci.prep>0);
     for(let i=0;i<ci.cant;i++)await page.locator('#spellBody button[data-sk="cantrips"]:not(.selected):not([disabled])').first().click({position:{x:5,y:5}});
     for(let i=0;i<ci.prep;i++)await page.locator('#spellBody button[data-sk="known"]:not(.selected):not([disabled])').first().click({position:{x:5,y:5}});
     assert.deepEqual(await page.evaluate(()=>({cantrips:spellStore2014("術士").cantrips.length,known:spellStore2014("術士").known.length})),{cantrips:ci.cant,known:ci.prep});
    }
    assert(await page.evaluate(()=>spellsReady2014()));
    await page.locator("#next6").click();
    assert.equal(await page.evaluate(()=>S.step),7);
    await page.locator("#academyFinishReview").waitFor({state:"visible"});
    assert.match(await page.locator("#academyFinishReview").innerText(),/基本項目已核對/);
    assert.equal(await page.locator("#academyFirstSession").count(),0,"2014 must not show 2024-only practice");
    await page.locator("#academySaveCharacter").click();
    const snap=await page.evaluate(()=>({id:S.id,name:document.getElementById("fName").value,ruleset:S.ruleset,skills:skillsReady(),lang:languageSummary().confirmed,gear:startingGearReady2014(),choices:classChoicesReady14(),stored:JSON.parse(localStorage.getItem("dnd5r:char:"+S.id)||"null")}));
    assert(snap.stored&&snap.stored.ruleset==="2014"&&snap.stored.meta.name===snap.name&&snap.skills&&snap.lang&&snap.gear&&snap.choices);
    const spells=await page.evaluate(()=>S.cls.n==="術士"?JSON.parse(JSON.stringify(spellStore2014("術士"))):null);
    if(process.env.QA_SHARED_DICE==="1"&&!caster){
     // 2014 starting kit records ownership, while the native gear selector chooses equipped weapons.
     const weapon=await page.evaluate(()=>startingWeapons2014()[0]);assert(weapon,"2014 kit supplies a weapon");
     if(!await page.evaluate(()=>S.gear.weapons.length))await page.locator("#wpnAdd").selectOption(weapon);
     assert(await page.evaluate(w=>S.gear.weapons.includes(w),weapon),"actual gear selector equipped the starting weapon");
    }
    await page.locator(".fs-to-play").click();
    const diceReceipt=process.env.QA_SHARED_DICE==="1"?await require("./qa-shared-dice-real-player.cjs").exercise(page,{width,caster}):null;
    const hp=page.locator("#playStatusBody .ps-run-hp-row strong"),undo=page.locator('#playStatusBody [data-ps-action="undo"]');
    const initial=await hp.innerText();await page.locator('#playStatusBody [data-ps-action="damage1"]').click();assert.notEqual(await hp.innerText(),initial);await undo.click();assert.equal(await hp.innerText(),initial);
    if(caster){
     const slot=page.locator('#playStatusBody [data-ps-action="slot"][data-ps-key="l1"][data-ps-delta="1"]');
     const count=()=>slot.locator("xpath=../..").locator(".ps-count").innerText();
     const before=await count();await slot.click();assert.notEqual(await count(),before);
     await undo.click();assert.equal(await count(),before);
    }
    await page.waitForTimeout(1100);await page.reload({waitUntil:"domcontentloaded"});
    if(await page.locator("#rulesetModal.open").isVisible())await page.locator("#closeRuleset").click();
    assert.deepEqual(await page.evaluate(()=>({id:S.id,name:document.getElementById("fName").value,ruleset:S.ruleset,skills:skillsReady(),lang:languageSummary().confirmed,gear:startingGearReady2014(),choices:classChoicesReady14()})),{id:snap.id,name:snap.name,ruleset:"2014",skills:true,lang:true,gear:true,choices:true});
    await page.locator("#stepNav .nav-primary button").filter({hasText:/^跑團狀態$/}).click();
    assert.equal(await hp.innerText(),initial);
    if(diceReceipt)await require("./qa-shared-dice-real-player.cjs").reloaded(page,diceReceipt);
    if(caster)assert.deepEqual(await page.evaluate(()=>spellStore2014("術士")),spells);
    assert.deepEqual(errors,[]);
    report.push({width,ruleset:"2014",cls:chosen,confirmed:"complete native UI, save, HP and spell slots as applicable, undo and reload",errors});
   }finally{await ctx.close()}
  }
  console.log("PASS ACADEMY_INLINE_REAL_CREATOR_PATH",JSON.stringify(report));
 }finally{await browser.close();}
})().catch(e=>{console.error("FAIL ACADEMY_INLINE_REAL_CREATOR_PATH",e.stack);process.exitCode=1});
