"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const base=process.env.QA_BASE||"http://127.0.0.1:18766/",out=process.env.QA_OUT_DIR;
// Screenshots are debugging artifacts, not assertions; encoding 14 PNGs per
// run cost seconds in the gate. Opt in with QA_OUT_DIR (same pattern as
// qa-journey-choices.cjs).
if(out)fs.mkdirSync(out,{recursive:true});
const shot=async(p,name)=>{if(out)await p.screenshot({path:path.join(out,name)})};
async function checkMonkPreview(p,width,mode){
 const view=p.locator("#classDetail"),rules=view.locator("[data-native-class-rules]");
 await p.locator('#classGrid [data-class-name="武僧"]').click();
 assert.equal(await p.evaluate(()=>S.cls),null,"preview is not a choice");
 assert.match(await view.locator('[data-class-trait-help="preview"]').innerText(),/徒手連擊.*走位.*不靠護甲/);
 const summary=rules.locator("summary");
 assert.match(await summary.innerText(),/職業數值與規則/);
 assert.equal(await rules.evaluate(el=>el.open),false,"start with the play style, not a full list of rules");
 assert(await p.locator("#sharedDiceDock .sd-toggle").isHidden(),"closed dice shortcut cannot cover class decisions with either entrance");
 const confirm=p.locator('[data-step="0"] .class-confirm-controls button.btn-next:enabled');
 assert.equal(await confirm.count(),1);
 await p.evaluate(()=>{
  const card=document.querySelector("#classDetail").getBoundingClientRect(),nav=document.querySelector("#stepNav").getBoundingClientRect();
  scrollBy(0,card.top-nav.bottom-12);
 });
 const visible=await confirm.evaluate(el=>{
  const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
  return r.top>=0&&r.bottom<=innerHeight&&el.contains(hit);
 });
 assert(visible,"one confirmation is visible and tappable after reaching the summary");
 await shot(p,`monk-choice-${mode}-${width}.png`);
 await summary.click();
 const skill=view.locator('[data-class-trait-help="skill"]'),armor=view.locator('[data-class-trait-help="armor"]');
 assert.match(await skill.innerText(),/運動.*檢定.*熟練加值/);
 assert.doesNotMatch(await skill.innerText(),/說服|察覺/);
 assert.match(await armor.innerText(),/力量或敏捷.*擲兩顆取低.*不能施法.*盾牌/);
 assert.equal(await view.locator('[data-class-trait-help="spell"]').count(),0);
 await skill.scrollIntoViewIfNeeded();
 assert(await p.locator("#sharedDiceDock .sd-toggle").isHidden(),"reading expanded rules is also unobstructed");
 const key=view.locator('[data-class-skill-list="武僧"]');
 assert(await key.isVisible());
 assert.equal(await p.evaluate(()=>S.cls),null,"reading rules never commits");
 await summary.click();
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.QA_BROWSER});try{
for(const width of [320,390]){
 const p=await browser.newPage({viewport:{width,height:844},reducedMotion:"reduce",serviceWorkers:"block"});
 await p.goto(base+"home.html",{waitUntil:"domcontentloaded"});
 await p.locator('[data-journey-mode="expert"]').click();await p.waitForURL(/index\.html\?view=creator$/);
 const rules=p.locator('#rulesetModal.open [data-ruleset="2024"]');
 if(await rules.isVisible())await rules.click();
 await checkMonkPreview(p,width,"direct-no-guide");
 await p.locator('[data-step="0"] .class-confirm-controls button.btn-next').click();
 assert.equal(await p.evaluate(()=>S.cls?.n),"武僧");
 assert(await p.locator('[data-step="0"] [data-creator-unlock="class"]').isVisible(),"real correction action matches the copy");
 await p.close();
}
// Optional sharding: QA_SHARD="i/n" partitions the 4 main pathways.
const shard=(()=>{const m=/^(\d+)\/(\d+)$/.exec(process.env.QA_SHARD||"");return m?{i:+m[1],n:+m[2]}:null})();
for(const [comboPos,[width,pathway]] of [[320,"direct"],[390,"direct"],[1440,"direct"],[390,"quiz"]].entries()){
 if(shard&&comboPos%shard.n!==shard.i)continue;
 const noSpells=width===320;
 const ctx=await browser.newContext({viewport:{width,height:844},reducedMotion:"reduce",serviceWorkers:"block"});
 const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(8000);p.on("pageerror",e=>errors.push(e.message));
 const loc=s=>p.locator(s).first(),click=s=>loc(s).click();
 const active=async n=>{
  assert.equal(await loc(".step-panel.active").getAttribute("data-step"),String(n));
  await loc("#academyGuidedCoach").waitFor({state:"visible"});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  if(width<700){
   assert(await loc("#journeyShade").isHidden()&&await loc("#dnd5rGuidePointer").isHidden());
   assert(await loc("#academyCoachNext").isHidden(),"only native next actions on mobile");
   if(n!==7&&n!==11){
    await p.waitForFunction(()=>document.body.hasAttribute("data-guide-mobile-creating"));
    for(const name of ["角色創建","角色卡","跑團狀態"]){
     assert(await loc("#stepNav .nav-primary").getByRole("button",{name,exact:true}).isVisible(),name+" stays available during the guide");
    }
    if(n!==0||!await loc("#academyMobileClassRules").count())await loc(".step-panel.active #academyInlineHint").waitFor();
   }
  }
  console.log(width,"step",n);
 };
 await p.goto(base+"home.html",{waitUntil:"domcontentloaded"});
 if(pathway==="direct"){
  await click('[data-journey-mode="novice"]');
  await p.waitForURL(/index\.html\?view=creator&guide=start/);
  await loc("#rulesetModal.open").waitFor();
  assert.equal(await p.locator("#firstVisitModal.open").count(),0);
  await click('#rulesetModal.open [data-ruleset="2024"]');
  await active(0);
  assert.equal(await p.locator("#firstVisitGuideMenu.open").count(),0);
  assert.equal(await p.evaluate(()=>S.cls),null);
  if(width<700)await checkMonkPreview(p,width,"guided");
  // The Paladin preview explains what each real value does before any commitment.
  await click('#classGrid [data-class-name="聖武士"]');
  const traits=p.locator("#classDetail .row [data-class-trait-help]");
  if(width<700){
   const summary=loc("#academyMobileClassRules > summary");
   await summary.waitFor();
   assert.match(await loc('#classDetail [data-class-trait-help="preview"]').innerText(),/前線.*神聖魔法/);
   assert(await traits.first().isHidden(),"details are optional on mobile");
   await summary.click();
  }
  assert.equal(await traits.count(),6);
  for(const item of await traits.all())assert(await item.isVisible());
  assert.match(await loc('[data-class-trait-help="hit-die"]').innerText(),/10 面骰.*短休.*不用擲骰/);
  assert.match(await loc('[data-class-trait-help="save"]').innerText(),/抵抗.*熟練加值/);
  assert.match(await loc('[data-class-trait-help="armor"]').innerText(),/不等於已領裝備.*劣勢.*擲兩顆取低.*盾牌/);
  assert.match(await loc('[data-class-trait-help="weapon"]').innerText(),/命中.*不加在傷害/);
  assert.match(await loc('[data-class-trait-help="skill"]').innerText(),/技能步驟.*熟練加值/);
  assert.match(await loc('[data-class-trait-help="spell"]').innerText(),/法術命中.*抵抗法術/);
  assert.equal(await p.evaluate(()=>S.cls),null,"reading what the traits mean is not class selection");
  assert.equal(await p.locator(".class-confirm-controls button.btn-next:enabled").count(),1);
  if(width<700){
   await click('#classGrid [data-class-name="邪術師"]');
   await loc("#academyMobileClassRules").waitFor();
   assert.match(await loc("#classDetail > p").innerText(),/契術師.*還沒選定/);
   assert(await loc("#academyMobileClassRules [data-class-skill-list]").isHidden());
   await click("#academyMobileClassRules > summary");
   assert(await loc("#academyMobileClassRules [data-class-skill-list]").isVisible());
   assert(await loc("#journeyShade").isHidden(),"rules and class comparison never darken");
   await click("#academyCompareClasses");
   assert.equal(await p.evaluate(()=>S.cls),null,"previewing and comparing never selects a class");
  }
  await click('#classGrid [data-class-name="野蠻人"]');
  assert.equal(await loc("#classDetail").locator('[data-class-trait-help="spell"]').count(),0,"no spellcasting hint on the Barbarian");
  if(width<700){
   await p.waitForFunction(()=>document.querySelector(".class-confirm-controls button.btn-next")?.textContent==="選擇野蠻人，繼續");
   assert(await loc("#academyMobileClassRules [data-class-skill-list]").isHidden());
   await shot(p,"novice-inline-class-"+width+".png");
  }
 }else{
 await click("#journeyTryDice");
 await p.waitForURL(/home\.html\?step=lesson\.welcome/);
 assert(await loc("#academyHome").isVisible());assert.equal(await p.locator("#site-account-root").count(),1);assert.equal(await p.locator("iframe").count(),0);
 await click("#academyRollD20");await click("#academyContinueQuiz");
 for(let i=0;i<10;i++){await click(".academy-choice");await p.locator(".academy-nav button").last().click();}
 await click("#academyResult2 [data-action=academy-start-class]");
 await p.waitForURL(/index\.html\?view=creator/);
 await p.waitForLoadState("networkidle");
 if(await loc("#rulesetModal.open").isVisible())await click("#closeRuleset");
 await active(0);
 assert.equal(await p.evaluate(()=>S.cls),null);
 }
 await click(".class-confirm-controls button.btn-next");assert.equal(await p.evaluate(()=>S.cls.n),"野蠻人");if(width>=700)await click("#next0");
 await active(1);
 await click("#bgGuide [data-bg-view=all]");
 for(const [background,allowed] of [["隱士","體質、感知、魅力"],["士兵","力量、敏捷、體質"]]){
  await p.locator("#bgGrid .pick-card").filter({hasText:background}).first().click();
  const preview=loc("#bgDetail .row");
  assert(await preview.isVisible());
  const copy=await preview.innerText();
  assert(copy.includes("可加值的屬性")&&copy.includes(allowed));
  assert.match(copy,/在「屬性」步驟選一項 \+2、另一項 \+1，或三項各 \+1/);
  assert(await p.evaluate(()=>!S.bgConfirmed&&Object.values(bonusMap()).every(value=>value===0)));
 }
 if(await loc("[data-bg24tool]").count())await loc("[data-bg24tool]").selectOption({index:1});
 await click(".confirm-bg button.btn-next");
 await p.locator("#spGrid .pick-card").filter({hasText:noSpells?"半身人":"精靈"}).first().click();
 if(!noSpells){await loc('[data-spch="eSkill"]').selectOption("求生");await loc('[data-spch="eLine"]').selectOption("卓爾");await loc('[data-spch="eCast"]').selectOption("wis");await click("[data-confirm-species-choices]");}
 await click(".confirm-sp button.btn-next");if(width>=700)await click("#next1");
 await active(2);
 await click("#academyApplySuggestedAbilities");await click("#confirmAbilities");if(width>=700)await click("#next2");
 await active(3);
 if(width<700){
  const archive=loc("#skillGrid .creator-skill-reference");
  assert.equal(await archive.evaluate(el=>el.open),false);
  const available=await p.evaluate(()=>classSkillPool(S.cls).filter(n=>!skillPriorGrantSources().has(n)));
  assert.deepEqual((await p.locator("#skillGrid .skill-chip:visible").evaluateAll(nodes=>nodes.map(n=>n.dataset.skill))).sort(),available.sort());
  assert.equal(await p.locator("#skillGrid .skill-chip").count(),18);
  assert.match(await loc("#classSkillSummary").innerText(),/選 2 項職業技能.*熟練加值.*\+2/);
  const athletics=archive.locator('[data-skill="運動"]');
  assert(await athletics.isHidden(),"initially only legal class choices are shown");
  await archive.locator("summary").click();
  assert(await athletics.isVisible()&&await athletics.isDisabled(),"read existing background proficiency without selecting it");
  assert.match(await athletics.innerText(),/已擁有（背景）/);
  await archive.locator("summary").click();
 }
 for(let i=0;i<12&&!await loc(".confirm-skills button.btn-next").isEnabled();i++)await click("#skillGrid button.skill-chip:not(.fixed):not(.selected):not(:disabled)");
 if(width<700){
  const confirm=loc(".confirm-skills button.btn-next");
  await confirm.scrollIntoViewIfNeeded();
  await loc("#journeyShade").waitFor({state:"visible"});
  assert(await loc("#dnd5rGuidePointer").isHidden(),"spotlight adds no floating coach");
  assert(await p.evaluate(()=>{
   const b=document.querySelector(".confirm-skills button.btn-next").getBoundingClientRect();
   const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
   return !!hit?.closest(".confirm-skills button.btn-next");
  }),"spotlight does not intercept the real button");
  if(width===320)await loc("#journeyShade").waitFor({state:"hidden",timeout:2500});
  else{
   await p.keyboard.press("Shift");
   await loc("#journeyShade").waitFor({state:"hidden"});
  }
 }
 await click(".confirm-skills button.btn-next");if(width>=700)await click("#next3");
 await active(4);await loc("#fName").fill("教學驗收角色");
 const base1=loc('[data-language="base1"]'),base2=loc('[data-language="base2"]');
 if(width<700){
  const optional=loc("#creatorOptionalDetails");
  assert(await loc("#creatorLanguagePurpose").isVisible());
  assert.match(await loc("#creatorLanguagePurpose").innerText(),/溝通和讀寫.*通用語.*再選兩種/);
  assert(await loc("#fPlayer").isHidden()&&await loc("#fAlign").isVisible(),"alignment remains directly visible while other optional details are collapsed");
  assert.equal(await optional.evaluate(el=>el.open),false);
   const nameBox=await loc("#fName").boundingBox(),alignBox=await loc("#fAlign").boundingBox();
   assert(nameBox&&alignBox&&nameBox.height>=44&&alignBox.height>=44&&nameBox.x+nameBox.width<=alignBox.x+1&&alignBox.x+alignBox.width<=width+1,"compact name and alignment remain separate full touch targets");

  const gap=await p.evaluate(()=>document.querySelector('[data-language="base1"]').getBoundingClientRect().top-document.getElementById("fName").getBoundingClientRect().top);
  assert(gap<350,"choose a language without scrolling past optional character fields");
  await optional.locator("summary").click();await loc("#fFaith").fill("驗收信仰");await optional.locator("summary").click();
  assert.equal(await loc("#fFaith").inputValue(),"驗收信仰");
 }else assert.equal(await p.locator("#creatorOptionalDetails").count(),0);
 assert(await loc("#fAlign").isVisible());assert.equal(await p.locator("#fAlign option").count(),10);await loc("#fAlign").selectOption("混沌善良");
 await base1.selectOption("龍語");assert.equal(await base2.locator('option[value="龍語"]').count(),0,"the same language cannot occupy both slots");
 await base2.selectOption("矮人語");await click("#confirmLanguages");if(width>=700)await click("#next4");
 assert.deepEqual(await p.evaluate(()=>languageSummary().languages),["通用語","龍語","矮人語"]);
 await active(5);
 const levelCharacter=await p.evaluate(()=>S.id);
 if(width<700){
  assert.equal(await loc("#levelStepTitle").innerText(),"六、1 級特性");
  assert.match(await loc("#stepNav .nav-secondary button.active").innerText(),/1 級特性/);
  assert.match(await loc("#next4").textContent(),/1 級特性/);
  assert.match(await loc("#firstLevelHint").innerText(),/不用升級.*選.*2 種武器.*精通效果/);
  assert(await loc("#advancedLevelHint").isHidden()&&await loc("#lvUp").isVisible());
 }else{
  assert.equal(await loc("#levelStepTitle").innerText(),"六、角色升級");
  assert(await loc("#firstLevelHint").isHidden());
 }
 assert(await loc("#next5").isDisabled(),"unpicked mastery cannot skip validation");
 let count=0;
 for(let i=0;i<6&&!await loc("#next5").isEnabled();i++){
  const b=loc("#mastGrid [data-mw]:not(.selected):not(:disabled)");if(!await b.count())break;await b.click();count++;
  if(width<700&&count===1)assert.match(await loc("#firstLevelHint").innerText(),/剩下的 1 種武器/);
 }
 assert(await loc("#next5").isEnabled(),"level choices must be complete");
 assert.deepEqual(await p.evaluate(()=>[S.id,S.level,S.mastery.size]),[levelCharacter,1,2]);
 if(width<700)assert.match(await loc("#firstLevelHint").innerText(),/不用升級，可以繼續/);
 assert.match(await loc("#next5").innerText(),noSpells?/初始裝備/:/法術/);
 await click("#next5");
 if(noSpells){
  await active(14);
  assert.match(await loc("#backGear").innerText(),/等級與特性/);
  await click("#backGear");await active(5);
  // Manual navigation to the original spell page remains available.
  await loc("#stepNav .nav-secondary").getByRole("button",{name:/法術/}).click();
  await active(6);assert.equal(await p.locator("[data-fixed-spell]").count(),0);
  await click('.step-panel.active .btn-back');await active(5);
  await click("#next5");
 }else{
  await active(6);
  assert(await loc('[data-fixed-spell="舞光術"]').isVisible(),"Drow's granted spell stays visible without an ordinary class quota");
  assert(await loc("#initialSpellStatus").isHidden());
  assert(await loc("#next6").isEnabled(),"a non-caster may continue without picking ordinary spells");
  await click("#next6");
 }
 await active(14);await click('[data-classgear="A"]');await click('[data-bggear="B"]');
 const beforeGearConfirm=await p.evaluate(()=>JSON.stringify([S.id,S.gear.gold,S.gear.items,S.gear.weapons]));
 const gearConfirm=loc("[data-startgear-final]");
 if(width<700){
  assert(await loc("[data-startgear-finish]").isVisible()&&await loc("#nextGear").isHidden());
  assert.equal(await gearConfirm.innerText(),"確認裝備並查看角色卡");
  await p.evaluate(()=>document.addEventListener("click",function verifyGearReceipt(e){
   if(!e.target.closest("[data-startgear-finish]"))return;
   document.removeEventListener("click",verifyGearReceipt);
   const save=JSON.parse(localStorage.getItem("dnd5r:char:"+S.id)||"null");
   window.qaSavedOnGearClick=save&&{id:save.id,gear:save.gear};
  }));
 }else assert.equal(await p.locator("[data-startgear-finish]").count(),0);
 await gearConfirm.click();
 if(width<700)assert(await p.evaluate(()=>{
  const s=window.qaSavedOnGearClick,gr=s?.gear,live=S.gear;
  return s?.id===S.id&&!!gr?.startingGearFinal24&&JSON.stringify([gr.startingGearFinal24,gr.gold,gr.items,gr.weapons])===JSON.stringify([live.startingGearFinal24,live.gold,live.items,live.weapons]);
 }),"the confirmation click persists the exact gear before a mobile exit can cancel the delayed save");
 if(width>=700)await click("#nextGear");
 assert.equal(await p.evaluate(()=>JSON.stringify([S.id,S.gear.gold,S.gear.items,S.gear.weapons])),beforeGearConfirm,"confirming and continuing cannot grant gear twice");
 await active(7);
 const snapshot=await p.evaluate(()=>({id:S.id,name:document.getElementById("fName").value,align:document.getElementById("fAlign").value,cls:S.cls.n,bg:S.bg.n,sp:S.sp.n,level:S.level,base:{...S.base},gear:isStartingGear24Final(),all:[S.classConfirmed,S.bgConfirmed,S.spConfirmed,S.abilitiesConfirmed,skillsReady(),languageSummary().confirmed,classChoicesReady2024()]}));
 assert(snapshot.id&&snapshot.all.every(Boolean)&&snapshot.gear&&snapshot.level===1&&snapshot.cls==="野蠻人"&&snapshot.align==="混沌善良");
 const practice=p.locator("#finalSkillPractice");
 if(width<700){
  const cta=loc("#academyFirstSession");
  assert.equal(await cta.getAttribute("href"),"#finalSkillPractice");
  assert.equal(await cta.evaluate(el=>el.parentElement.firstElementChild===el),true);
  assert(await cta.evaluate(el=>{
   const r=el.getBoundingClientRect();
   return r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }),"same-character practice must be visible and tappable before scrolling");
  assert(await loc("#academyStartPlay").isEnabled(),"practice is optional");
  const url=p.url();
  await cta.click();
  assert.equal(p.url(),url,"keep the character sheet route");
  assert.equal(await p.evaluate(()=>S.id),snapshot.id);
  assert(await practice.evaluate(el=>el.open&&el.contains(document.activeElement)));
  assert.equal(await p.locator("#finalPracticeRoll:visible").count(),1);
 }else await practice.locator("summary").click();
 if(width<700)assert(await loc("#finalPracticeRoll").evaluate(el=>{const r=el.getBoundingClientRect();return r.width>=44&&r.height>=44}),"first-roll practice has a phone-size tap target");
 // Finish the already queued creator save using the normal save guard, so
 // the exact storage comparison below measures only practice interactions.
 assert.equal(await p.evaluate(()=>window.DND5RSafeVersionReload()),true);
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem("dnd5r:char:"+S.id)||"null")?.gear?.startingGearFinal24?.bgMode==="B");
 const beforePractice=await p.evaluate(()=>JSON.stringify({play:S.play,slots:S.slotsUsed,gear:S.gear,storage:{...localStorage}}));
 const check=async(skill,parts,bonus,trained)=>{
  await practice.locator("select").selectOption(skill);
  assert.equal(await loc("#finalPracticeBonus").textContent(),"練習難度 12，達到就成功。");
  const source=await loc("#finalPracticeSource").innerText();
  assert.match(source,trained?/力量 (16|17) → 調整值 \+3；熟練運動，加上熟練加值/:/敏捷 \d+ → 調整值 \+1；未熟練隱匿，不加熟練加值/);
  assert(await loc("#finalPracticeSource").evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}));
  assert.equal(await loc("#finalPracticeResult").textContent(),"","show the breakdown only after rolling");
  await click("#finalPracticeRoll");
  const result=await loc("#finalPracticeResult").textContent();
  const [,die,formula,total,state,untrained]=result.match(/^骰點 (\d+)(.*?) ＝ (-?\d+)｜(成功|失敗)(（這項技能未熟練）)?$/)||[];
  assert(+die>=1&&+die<=20);
  assert.equal(formula,parts);
  assert.equal(!untrained,trained);
  assert.equal(+total,+die+bonus);
  assert.equal(state,+total>=12?"成功":"失敗");
 };
 await check("隱匿"," ＋ 敏捷 1",1,false);
 await check("運動"," ＋ 力量 3 ＋ 熟練 2",5,true);
 assert.equal(await p.evaluate(()=>JSON.stringify({play:S.play,slots:S.slotsUsed,gear:S.gear,storage:{...localStorage}})),beforePractice,"practice must not mutate gameplay/saves");
 await practice.locator("summary").click();
 await shot(p,"novice-sheet-"+pathway+"-"+width+".png");
 if(width<=400){
  const priorViewport=p.viewportSize();
  await p.setViewportSize({width,height:520});
  await p.evaluate(()=>window.scrollTo(0,0));
  const head=p.locator("#stepNav .nav-primary");
  const playTab=head.getByRole("button",{name:"跑團狀態",exact:true});
  const bounds=await playTab.evaluate(b=>{
   const r=b.getBoundingClientRect(),bar=b.parentElement.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   return {x,y,ok:r.left>=bar.left&&r.right<=bar.right+.5&&r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(x,y))};
  });
  assert(bounds.ok,"the entire Play label and hit target fit without horizontal swipe including Back");
  const role=await p.evaluate(()=>S.id);
  await p.mouse.click(bounds.x,bounds.y);await active(11);
  assert.equal(await p.evaluate(()=>S.id),role);
  await head.locator(".nav-ux-back").click();await active(7);
  assert.equal(await p.evaluate(()=>S.id),role);
  await p.setViewportSize(priorViewport);
 }
 await click(".fs-to-play");await active(11);
 assert.equal(await p.evaluate(()=>S.id),snapshot.id,"play opens the character that just practiced");
 assert(await loc("#sharedDiceDock .sd-toggle").isVisible(),"manual dice remains available in play");
 await click('.ps-jump-scroll [data-ps-jump="psActions"]');
 const cue=loc("#psActions .ps-ad-explain");
 assert.equal(await cue.innerText(),"先報命中總值，DM 確認後再報基礎傷害。");
 const weapon=p.locator("#psActions [data-ps-action-weapon]").filter({hasText:/巨斧/}).first();
 const combined=weapon.locator("button[data-basic-weapon-roll]");
 const receipt=weapon.locator("[data-basic-weapon-result]");
 const rolls=weapon.locator("button[data-sd-expr]");
 assert.deepEqual(await rolls.evaluateAll(bs=>bs.map(b=>b.dataset.sdExpr)),["1d20+5","1d12+3","2d12+3"]);
 assert(await rolls.first().isHidden(),"separate controls start collapsed");
 const beforeAttack=await p.evaluate(()=>JSON.stringify([S.id,S.play,S.slotsUsed,S.gear]));
 const history=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("dnd5r.shared-dice.v1:"+encodeURIComponent(S.ruleset)+":"+encodeURIComponent(S.id))||"[]"));
 const beforeRoll=await history();
 await p.evaluate(()=>{
  const core=window.SharedDiceCore, faces=[11,6,8,5,1,20,2,7];
  window.restoreTestDice=()=>{window.SharedDiceCore=core;delete window.restoreTestDice;};
  window.SharedDiceCore={...core,roll:expr=>core.roll(expr,{rng:n=>{
   const x=faces.shift();if(!Number.isInteger(x)||x<1||x>n)throw new Error("Unexpected dice draw");return x;
  }})};
 });
 try{
  const priorViewport=p.viewportSize();
  if(width<700){
   await p.setViewportSize({width,height:520});
   await combined.scrollIntoViewIfNeeded();
   if(pathway==="quiz")await combined.click();
   else {await combined.focus();await p.keyboard.press("Enter");}
   await p.waitForFunction(()=>{
    const choices=document.querySelector("#psActions [data-basic-weapon-choices]:not([hidden])");
    const result=choices?.previousElementSibling;
    const controls=[result,...(choices?.querySelectorAll("button")||[])];
    return controls.length===3&&controls.every(el=>{
     if(!el)return false;
     const r=el.getBoundingClientRect();
     return r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
   });
   await p.setViewportSize(priorViewport);
  }else await combined.click();
  const hit=weapon.getByRole("button",{name:"命中",exact:true});
  const miss=weapon.getByRole("button",{name:"未命中",exact:true});
  assert.equal(await receipt.innerText(),"命中總值 16，請 DM 確認。");
  assert.deepEqual((await history()).map(x=>x.expr),["1d20+5",...beforeRoll.map(x=>x.expr)]);
  await hit.click();
  assert.equal(await receipt.innerText(),"命中｜9 點揮砍傷害（基礎）");
  assert.equal((await history())[0].expr,"1d12+3");
  await combined.click();
  const preMiss=await history();
  await miss.click();
  assert.equal(await receipt.innerText(),"未命中");
  assert.deepEqual(await history(),preMiss,"miss must not publish damage");
  await combined.click();
  assert.equal(await receipt.innerText(),"自然 1｜未命中");
  assert.equal((await history())[0].expr,"1d20+5");
  await combined.click();
  assert.equal(await receipt.innerText(),"自然 20｜重擊｜12 點揮砍傷害（基礎）");
  assert.equal((await history())[0].expr,"2d12+3");
 }finally{await p.evaluate(()=>window.restoreTestDice?.());}
 await weapon.getByText("分開擲骰",{exact:true}).click();
 for(const [i,formula] of [[0,"1d20+5"],[1,"1d12+3"]]){
  if(width<700)assert(await rolls.nth(i).evaluate(b=>{
   const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   return r.top>=0&&r.bottom<=innerHeight&&b.contains(hit);
  }),"ordinary weapon dice are visible and tappable after using the action shortcut");
  await rolls.nth(i).click();
  assert.match(await loc("#sharedDicePanel .sd-result small").innerText(),new RegExp(formula.replace("+","[+ ]*")));
  await click("[data-sd-close]");
 }
 assert.equal(await p.evaluate(()=>JSON.stringify([S.id,S.play,S.slotsUsed,S.gear])),beforeAttack,"weapon dice do not alter the character");

 const skillsJump=loc('.ps-jump-scroll [data-ps-jump="psSkills"]');
 assert.equal(await skillsJump.getAttribute("aria-controls"),"psSkills");
 assert.equal(await p.locator(".ps-jump-scroll button").nth(1).getAttribute("data-ps-jump"),"psSkills","skill checks follow the action shortcut");
 assert(await skillsJump.evaluate(b=>b.getBoundingClientRect().right<=b.parentElement.getBoundingClientRect().right),"skill checks are reachable without swiping the rail");
 if(width<700&&pathway==="direct"){
  await skillsJump.focus();
  await p.keyboard.press("Enter");
  assert(await loc("#psSkills > summary").evaluate(e=>document.activeElement===e),"keyboard shortcut focuses the native skill heading");
  await p.keyboard.press("Tab");
  assert(await loc("#psSkills [data-sd-expr]").evaluate(e=>document.activeElement===e),"next Tab reaches the first skill roll");
  const normalViewport=p.viewportSize();
  await p.setViewportSize({...normalViewport,height:480});
  await skillsJump.focus();
  await p.keyboard.press("Enter");
  assert(await loc('#psSkills [data-sd-label="奧秘檢定"]').evaluate(el=>{
   const r=el.getBoundingClientRect(),heading=document.querySelector("#psSkills > summary");
   const gap=heading.getBoundingClientRect().top-document.querySelector(".ps-jump-nav").getBoundingClientRect().bottom;
   return document.activeElement===heading&&gap>=8&&gap<=16&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
  }),"short-phone explicit Skills jump leaves the heading and fifth native roll hittable");
  await p.setViewportSize(normalViewport);
  await skillsJump.focus();
  await p.keyboard.press("Enter");
 }else await skillsJump.click();
 assert(await loc("#psSkills").evaluate(el=>el.open),"shortcut opens the native skill list");
 const skillHelp=loc("#psSkills > [data-ps-skill-help]");
 assert.match(await skillHelp.innerText(),/主持人（DM）指定技能.*來源/);
 if(width<700)assert(await skillHelp.evaluate(e=>{
  const r=e.getBoundingClientRect();
  return r.top>=document.querySelector(".ps-jump-nav").getBoundingClientRect().bottom-2 && r.bottom<=innerHeight;
 }),"first-level skill context is readable after the phone shortcut");

 await p.waitForFunction(()=>{
  const heading=document.querySelector("#psSkills summary").getBoundingClientRect();
  const rail=document.querySelector(".ps-jump-nav").getBoundingClientRect();
  return heading.top>=rail.bottom-2&&heading.bottom<=innerHeight;
 });
 const skill=p.locator("#psSkills .ps-line").filter({hasText:/^運動（力量）/}).locator("[data-sd-expr]");
 assert.equal(await skill.getAttribute("data-sd-expr"),"1d20+5","STR 17 (+3, after Soldier background) and Athletics proficiency (+2)");
 if(width<700){
  await skill.focus();
  await p.keyboard.press("Enter");
  assert((await loc(".sd-result").innerText()).includes("1d20"));
  await p.waitForFunction(()=>document.activeElement.matches("#sharedDicePanel [data-sd-close]"));
  await p.keyboard.press("Escape");
  assert(await loc("#sharedDicePanel").isHidden());
  await p.waitForFunction(e=>document.activeElement===e,await skill.elementHandle());
 }else{
  await skill.click();assert((await loc(".sd-result").innerText()).includes("1d20"));await click("[data-sd-close]");
 }
 const stealth=p.locator("#psSkills .ps-line").filter({hasText:/^隱匿（敏捷）/}).locator("[data-sd-expr]");
 assert.equal(await stealth.getAttribute("data-sd-expr"),"1d20+1","DEX 13 (+1), without Stealth proficiency");
 if(width<700){
  const source=loc('#psSkills details.skill-source:has(summary[aria-label="運動加值來源"])');
  assert.equal(await source.evaluate(el=>el.open),false,"play skill breakdown starts collapsed (short-phone reachability); final sheet is resident");
  const sourceToggle=source.locator("summary");
  assert(await sourceToggle.evaluate(el=>{const r=el.getBoundingClientRect();return r.width>=44&&r.height>=44;}),"skill source has a phone-size target");
  await sourceToggle.click();
  assert.equal(await source.locator("div").innerText(),"力量 +3 · 熟練 +2");
  assert.equal(await skill.getAttribute("data-sd-expr"),"1d20+5","the explanation does not change the native roll");
  await sourceToggle.click();
  const nav=loc("#stepNav .nav-primary");
  const position=await p.evaluate(()=>[S.id,scrollY,JSON.stringify(S.play)]);
  assert(position[1]>0,"start from the actual skill list, not the page top");
  await nav.getByRole("button",{name:"角色卡",exact:true}).click();await active(7);
  await nav.getByRole("button",{name:"跑團狀態",exact:true}).click();await active(11);
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert(await loc("#psSkills").evaluate(el=>el.open),"the same character reopens skill checks on return with the guide active");
  const returned=await p.evaluate(()=>[S.id,scrollY,JSON.stringify(S.play)]);
  assert.deepEqual([returned[0],returned[2]],[position[0],position[2]]);
  assert(Math.abs(returned[1]-position[1])<=2,"the old sheet hint must not reset the play position");
 }
 const statsJump=loc('.ps-jump-scroll [data-ps-jump="psStats"]');
 assert.equal(await p.locator('.ps-jump-scroll [data-ps-jump="psStats"]').count(),1,"move the existing shortcut without duplicating it");
 if(width<700){
  assert.equal(await statsJump.innerText(),"先攻");
  assert.equal(await p.locator(".ps-jump-scroll button").nth(2).getAttribute("data-ps-jump"),"psStats");
  assert(await statsJump.evaluate(b=>{
   const r=b.getBoundingClientRect(),rail=b.parentElement.getBoundingClientRect();
   return r.left>=rail.left&&r.right<=rail.right&&b.parentElement.scrollLeft===0;
  }),"initiative is reachable without swiping the shortcuts");
  assert.equal(await loc("#psStats").evaluate(el=>el.open),false,"existing optional stats stay collapsed until requested");
  await statsJump.click();
 }else{
  assert.equal(await statsJump.innerText(),"數值速查");
  await click("#psStats summary");
 }
 assert(await loc("#psStats").evaluate(el=>el.open));
 if(width<700){
  const section=p.locator("#psCurrentConditions");
  const record=section.getByRole("button",{name:"記錄狀態",exact:true});
  await p.locator('.ps-jump-scroll [data-ps-jump="psCurrentConditions"]').click();
  assert.equal(await record.getAttribute("aria-controls"),"psConditionEditor");
  assert(await record.evaluate(b=>{
   const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }));
  await record.click();
  assert.equal(await p.locator('section[aria-label="狀態效果管理"]').count(),1);
  const native=p.locator('#psConditionEditor [data-session-condition="blinded"]');
  assert(await native.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
  await p.locator('.ps-jump-scroll [data-ps-jump="psCurrentConditions"]').click();
  await record.focus();
  await p.keyboard.press("Enter");
  assert(await p.locator("#psConditionEditor").evaluate(e=>document.activeElement===e));
  await p.keyboard.press("Tab");
  assert(await native.evaluate(e=>document.activeElement===e));
  await p.keyboard.press("Enter");
  assert(await native.evaluate(e=>document.activeElement===e&&e.getAttribute("aria-pressed")==="true"));
  await p.keyboard.press("Tab");
  assert(await native.locator("../details/summary").evaluate(e=>document.activeElement===e));
  const rule=native.locator("../details");
  await p.keyboard.press("Enter");
  assert(await rule.evaluate(e=>e.open));
  await p.keyboard.press("Shift+Tab");
  assert(await native.evaluate(e=>document.activeElement===e));
  await p.keyboard.press("Space");
  assert(await native.evaluate(e=>document.activeElement===e&&e.getAttribute("aria-pressed")==="false"));
  assert(await rule.evaluate(e=>e.open),"removing a condition keeps its open explanation");
  await p.keyboard.press("Enter");
  assert(await rule.evaluate(e=>e.open),"applying a condition keeps its open explanation");
  const chip=section.locator('[data-session-chip="blinded"]');
  await chip.focus();
  await p.keyboard.press("Enter");
  const removal=section.locator('#sessionConditionDialog[open] [data-session-remove]');
  await removal.focus();
  await p.keyboard.press("Enter");
  await record.evaluate(e=>e.isConnected);
  await p.waitForFunction(()=>document.activeElement?.dataset.psJump==="psConditionEditor");
  assert.equal(await chip.count(),0);
  const undo=p.locator('button[data-ps-action="undo"]');
  await undo.focus();
  await p.keyboard.press("Enter");
  const undoStatus=p.locator(".ps-undo-row small");
  await p.waitForFunction(()=>document.activeElement.matches(".ps-undo-row small"));
  assert.match(await undoStatus.innerText(),/尚無可撤銷操作/);
  assert(await chip.isVisible(),"undo restores the actual condition on the same character");
  assert.equal(await p.evaluate(()=>S.id),snapshot.id);
  await p.keyboard.press("Tab");
  assert(await p.evaluate(()=>document.activeElement.matches(".ps-section summary")&&!document.activeElement.closest(".ps-jump-nav")));
  await native.click();
  assert.equal(await chip.count(),0);
  await p.locator('.ps-jump-scroll [data-ps-jump="psStats"]').click();
 }else{
  assert(await p.locator('#psCurrentConditions [data-ps-jump="psConditionEditor"]').isHidden());
 }
 const initiativeRoll=loc('#psStats [data-sd-label="先攻"]');
 const initiativeCard=initiativeRoll.locator("../..");
 assert.match(await initiativeCard.locator(".ps-caption").innerText(),/開戰時擲，總值高的先行動。 · 敏捷調整值 \+1/);

 const initiativeExpr=await p.evaluate(()=>{const n=initiativeDetails().total;return "1d20"+(n===0?"":n>0?"+"+n:n)});
 assert.equal(await initiativeRoll.getAttribute("data-sd-expr"),initiativeExpr);
 if(width<700)await p.waitForFunction(()=>{
  const e=document.querySelector('#psStats [data-sd-label="先攻"]'),r=e.getBoundingClientRect(),nav=document.querySelector(".ps-jump-nav").getBoundingClientRect();
  return r.top>=nav.bottom&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
 });
 await initiativeRoll.click();
 assert((await loc(".sd-result").innerText()).includes("1d20"));
 assert.equal(await p.evaluate(()=>S.id),snapshot.id);
 await click("[data-sd-close]");
 const savingJump=loc('.ps-jump-scroll [data-ps-jump="psSavingThrows"]');
 assert.equal(await p.locator('.ps-jump-scroll [data-ps-jump="psSavingThrows"]').count(),1,"use the existing saves section, do not duplicate it");
 if(width<700){
  assert.equal(await savingJump.innerText(),"豁免");
  assert.equal(await p.locator(".ps-jump-scroll button").nth(3).getAttribute("data-ps-jump"),"psSavingThrows");
  assert(await savingJump.evaluate(b=>{
   const r=b.getBoundingClientRect(),parent=b.parentElement,rail=parent.getBoundingClientRect();
   return parent.scrollLeft===0&&r.left>=rail.left&&r.right<=rail.right;
  }),"saving throws are visible without swiping the rail");
  const conditions=p.locator('.ps-jump-scroll [data-ps-jump="psCurrentConditions"]');
  assert.equal(await conditions.count(),1);
  assert(await conditions.evaluate(b=>{
   const r=b.getBoundingClientRect(),n=b.parentElement.getBoundingClientRect();
   return r.left>=n.left&&r.right<=n.right&&r.height>=44&&r.width>=44;
  }),"keep the existing conditions shortcut visible and tappable");
  const previousViewport=p.viewportSize();
  await p.setViewportSize({width,height:520});
  if(pathway==="direct"){
   await savingJump.focus();
   await p.keyboard.press("Enter");
  }else await savingJump.click();
  const saveHelp=p.locator("#psSavingThrows [data-ps-save-help]");
  assert.match(await saveHelp.innerText(),/豁免抵抗危險.*DM 指定的屬性/);
  const save=p.locator('#psSavingThrows [data-sd-label="力量豁免"]');
  const dexSave=p.locator('#psSavingThrows [data-sd-label="敏捷豁免"]');
  assert.match(await save.locator("..").locator("small").innerText(),/17 → 調整值 \+3 · 熟練 \+2/);
  assert.match(await dexSave.locator("..").locator("small").innerText(),/13 → 調整值 \+1 · 未熟練/);
  assert.equal(await dexSave.getAttribute("data-sd-expr"),"1d20+1");
  await p.waitForFunction(()=>["力量","敏捷"].every(k=>{
   const n=document.querySelector(`#psSavingThrows [data-sd-label="${k}豁免"]`),r=n.getBoundingClientRect();
   const bar=document.querySelector(".ps-jump-nav").getBoundingClientRect();
   return r.top>=bar.bottom&&r.bottom<=innerHeight&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }));
  assert.equal(await save.getAttribute("data-sd-expr"),"1d20+5");
  const before=await p.evaluate(()=>JSON.stringify([S.id,S.play,S.slotsUsed,S.gear]));
  if(pathway==="direct"){
   assert(await save.evaluate(e=>document.activeElement===e),"saving throw shortcut should target the actual save, not a plain check or the rail");
   await p.keyboard.press("Enter");
   await p.waitForFunction(()=>document.activeElement.matches("#sharedDicePanel [data-sd-close]"));
  }else await save.click();
  assert.match(await loc(".sd-history .sd-result").innerText(),/力量豁免/);
  if(pathway==="direct"){
   await p.keyboard.press("Escape");
   assert(await loc("#sharedDicePanel").isHidden());
   await p.waitForFunction(e=>document.activeElement===e,await save.elementHandle());
  }else await click("[data-sd-close]");
  await dexSave.click();
  assert.match(await loc(".sd-history .sd-result").innerText(),/敏捷豁免/);
  assert.equal(await p.evaluate(()=>JSON.stringify([S.id,S.play,S.slotsUsed,S.gear])),before);
  await click("[data-sd-close]");
  await p.setViewportSize(previousViewport);
 }else{
  assert.equal(await savingJump.innerText(),"屬性調整值／豁免");
 }
 await shot(p,"novice-play-"+pathway+"-"+width+".png");
 const namesAsset=u=>u.pathname.endsWith("/name-migrations-5r.js");
 let namesLoads=0;
 if(width===390)await p.route(namesAsset,r=>namesLoads++===0?r.abort():r.continue());
 await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof S!=="undefined"&&!!S.cls);
 if(width===390){
  assert.equal(namesLoads,2,"one interrupted names resource triggers exactly one retry");
  assert.equal(await p.evaluate(()=>typeof window.ZIZI_5R_PROJECT_NAME),"function");
  assert(await p.evaluate(()=>sessionStorage.getItem("dnd5r:creator:rule-names-retry")===null),"internal retry marker cleared");
  await p.unroute(namesAsset);
 }
 assert.deepEqual(await p.evaluate(()=>({id:S.id,name:document.getElementById("fName").value,align:document.getElementById("fAlign").value,cls:S.cls.n,bg:S.bg.n,sp:S.sp.n,level:S.level,base:{...S.base},gear:isStartingGear24Final(),all:[S.classConfirmed,S.bgConfirmed,S.spConfirmed,S.abilitiesConfirmed,skillsReady(),languageSummary().confirmed,classChoicesReady2024()]})),snapshot);
 if(pathway==="direct"&&(width===390||width===1440)){
  const read=page=>page.evaluate(()=>{
   const saved=JSON.parse(localStorage.getItem("dnd5r:char:"+S.id));
   return {id:S.id,spent:saved?.play?.res?.rage??0,hp:saved?.play?.hp,liveSpent:S.play.res.rage??0,liveHP:S.play.hp};
  });
  const enter=async page=>{
   await page.waitForFunction(()=>typeof S!=="undefined"&&!!S.cls);
   await page.locator("#stepNav .nav-primary button").filter({hasText:/^跑團狀態$/}).click();
   await page.locator("[data-ps-resource=rage]").waitFor();
  };
  const reopen=async page=>{await page.reload({waitUntil:"domcontentloaded"});await enter(page)};
  const saved=(page,key,value)=>page.waitForFunction(([key,value])=>{
   const play=JSON.parse(localStorage.getItem("dnd5r:char:"+S.id))?.play;
   return (key==="rage"?play?.res?.rage:play?.hp)===value;
  },[key,value]);
  await enter(p);
  const old=await ctx.newPage();
  await old.goto(base+"index.html",{waitUntil:"domcontentloaded"});await enter(old);
  const initial=await read(old);
  await click('[data-ps-resource=rage] [data-ps-action=res][data-ps-delta="1"]');
  await saved(p,"rage",1);
  await reopen(p);
  const spent={...initial,spent:1,liveSpent:1};
  assert.deepEqual(await read(p),spent,"ordinary reload keeps spent rage");
  await old.locator(".ps-run-hp [data-ps-action=damage1]").click();
  assert.match(await old.locator("#toast").innerText(),/其他分頁已更新跑團紀錄/);
  assert.equal((await read(old)).liveHP,initial.hp,"stale tab cannot apply damage from the wrong baseline");
  await reopen(old);
  assert.deepEqual(await read(old),spent,"stale tab reload cannot give spent rage back");
  await old.locator(".ps-run-hp [data-ps-action=damage1]").click();
  await saved(old,"hp",initial.hp-1);
  await reopen(p);
  assert.deepEqual(await read(p),{...spent,hp:initial.hp-1,liveHP:initial.hp-1},"after reloading, normal writes are accepted and the other tab cannot undo them");
  await old.close();
 }
 await p.locator("#stepNav .nav-primary button").filter({hasText:/^跑團狀態$/}).click();
 const session=await p.evaluate(()=>({id:S.id,hp:S.play.hp,gear:S.gear.gold.gp}));
 await click(".ps-run-hp [data-ps-action=damage1]");
 await p.waitForFunction(([id,hp])=>JSON.parse(localStorage.getItem("dnd5r:char:"+id)||"null")?.play?.hp===hp-1,[session.id,session.hp]);
 await p.goto(base+"home.html",{waitUntil:"domcontentloaded"});
 await click('a[href*="entry=roster"]');
 const roster=loc("#rosterModal.open"),read=roster.locator('[data-load="'+session.id+'"]');
 await read.waitFor({state:"visible"});
 assert.equal(await p.locator("#rulesetModal.open").count(),0);
 assert.deepEqual(await read.evaluate(e=>[...e.parentElement.querySelectorAll("button")].map(b=>b.textContent)),["讀取","複製","複製並轉房規版","匯出","刪除"]);
 assert.equal(await roster.locator('[data-dup-house="'+session.id+'"]').count(),1,"the new explicit house-copy action belongs to the same role");
 if(width<=620){
  assert(await read.evaluate(e=>{
   const box=e.getBoundingClientRect(),fill=getComputedStyle(e).backgroundColor;
   const create=getComputedStyle(document.getElementById("actNew")).backgroundColor;
   return box.height>=44&&box.width>=44&&box.left>=0&&box.right<=innerWidth&&fill!==create&&fill!==getComputedStyle(e.parentElement.querySelector("[data-del]")).backgroundColor;
  }),"reading an existing role stands out and has a mobile tap target");
   assert(await read.evaluate(e=>{
    const actions=e.parentElement,r=actions.getBoundingClientRect();
    const buttons=[...actions.querySelectorAll("button")],conversion=actions.querySelector("[data-dup-house]");
    return buttons.every(b=>{const box=b.getBoundingClientRect();return box.width>=44&&box.height>=44&&box.left>=0&&box.right<=innerWidth+1})&&conversion.getBoundingClientRect().width>=r.width-2;
   }),"all five mobile roster actions retain tap targets; the long conversion action occupies a readable full row");

 }else assert.equal(await read.evaluate(e=>getComputedStyle(e).backgroundColor),"rgba(0, 0, 0, 0)","desktop roster stays unchanged");
 await read.click();
 await roster.waitFor({state:"hidden"});
 assert.deepEqual(await p.evaluate(()=>[S.step,S.id,S.play.hp,S.gear.gold.gp]),[7,session.id,session.hp-1,session.gear]);
 const mediumRail=width===390&&pathway==="direct";
 if(width<700)await p.setViewportSize({width,height:mediumRail?720:480});
 // Force overflow regardless of platform font metrics; measure the actual inset, not a fixed scroll distance.
 if(mediumRail)await p.addStyleTag({content:"#playStatusBody .ps-jump-nav{margin-top:100px}"});
 await p.locator("#stepNav .nav-primary button").filter({hasText:/^跑團狀態$/}).click();
 assert.equal(await p.evaluate(()=>S.id),session.id,"return to play without creating another role");
 if(width<700){
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  if(mediumRail){
   const inset=await p.locator("#playStatusBody .ps-jump-nav").evaluate(el=>({
    y:scrollY,bottom:innerHeight-el.getBoundingClientRect().bottom
   }));
   assert(inset.y>0&&Math.abs(inset.bottom-8)<=2,"overflowing rail settles at the viewport inset: "+JSON.stringify(inset));
  }
  const skillsShortcut=loc('.ps-jump-nav :is([data-ps-jump="psSkills"],[data-ps-workspace-view="checks"]):visible');
  assert(await skillsShortcut.evaluate(el=>{
   const r=el.getBoundingClientRect();
   return r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
  }),"short-phone roster return shows the active Skills or Skills/Saves shortcut without extra scrolling");
  await skillsShortcut.click();
  assert(await loc("#psSkills").evaluate(el=>el.open),"visible shortcut opens native Skills");
 }
 assert.deepEqual(errors,[]);console.log("NOVICE_UI_PASS",width,pathway,JSON.stringify(snapshot));await ctx.close();
}
}finally{await browser.close()}})().catch(e=>{console.log(e.stack||e);process.exitCode=1});
