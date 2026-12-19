"use strict";
const {enableArchivedCreatorFixture}=require("./support/legacy-2014-fixture.cjs");
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const URL=process.env.QA_URL||"http://127.0.0.1:19759/index.html";
const base=[["str","15"],["dex","14"],["con","13"],["int","12"],["wis","10"],["cha","8"]];
async function navigateCreationStep(page,i){
  // Follow the visible Next button, as a new player would. The optional
  // "創角步驟" menu is collapsed by default and must not gate this workflow.
  let active=Number(await page.locator(".step-panel.active").getAttribute("data-step"));
  assert(active<=i,"Creator advanced past the requested step "+i);
  // Some legacy confirmation paths return to the class step. Follow every
  // visible Next control again rather than assuming which step is still active.
  while(active<i){
   const next=page.locator("#next"+active);
   assert(await next.isVisible(),"Next button must be visible on creator step "+active);
   assert(await next.isEnabled(),"Next button must be enabled after confirmation on step "+active);
   await next.click();
   const arrived=Number(await page.locator(".step-panel.active").getAttribute("data-step"));
   assert.equal(arrived,active+1,"Next button did not advance from step "+active);
   active=arrived;
  }
}
async function lockOnce(page,selector){
 const unexpected=[];
 const onDialog=d=>{unexpected.push(d.message());return d.dismiss()};
 page.on("dialog",onDialog);
 try{await page.locator(selector).click()}finally{page.off("dialog",onDialog)}
 assert.deepEqual(unexpected,[],"single-click lock should not open a second confirmation");
}
async function begin(page,rs){
 await page.goto(URL+"?uat="+Date.now()+"-"+Math.random(),{waitUntil:"networkidle"});
 if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
 if(!await page.locator("#rulesetModal").isVisible())await page.locator("#btnRuleset").click();
 await page.locator('[data-ruleset="'+rs+'"]').click();
 await page.locator('#classGrid [data-class-name="德魯伊"]').click();
 await lockOnce(page,"[data-step='0'] .class-confirm-controls button");
  if(rs==="2014"){
   // Legacy starting gear must be resolved before its visible Next button unlocks.
   // Use the real starting-gold flow so no weapon package is silently invented.
   await page.locator('#classDetail [data-start-mode="gold"]').click();
   await page.locator("#rollStartGold14").click();
   assert(await page.locator("#next0").isEnabled(),"2014 starting gold unlocks progression");
  }
 await navigateCreationStep(page,1);
 await page.locator("#bgGrid button.pick-card").filter({hasText:"隱士"}).first().click();
}
async function attributes(page){
 await navigateCreationStep(page,2);
 for(const [key,value] of base)await page.locator('#abilityGrid select[data-ab="'+key+'"]').selectOption(value);
}
async function reload(page){
 await page.waitForTimeout(1500);
 await page.reload({waitUntil:"networkidle"});
 if(await page.locator("#rulesetModal").isVisible())await page.locator("#closeRuleset").click();
}
async function check2024(browser,width){
 const page=await browser.newPage({viewport:{width,height:width===390?844:900}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await begin(page,"2024");
 assert(await page.locator("#bgDetail").isVisible(),"bg preview before lock");
 assert(await page.locator(".confirm-bg button").isEnabled(),"first confirmation button is ready");
 assert(await page.locator(".confirm-bg button").isEnabled(),"background remains editable before lock");
 await lockOnce(page,".confirm-bg button");
 assert.strictEqual(await page.locator(".confirm-bg button.btn-next").count(),0,"no direct background confirmation while locked");
   assert.equal(await page.locator(".confirm-bg [data-creator-unlock]").count(),1,"explicit correction control exists");
 const other_bg=page.locator("#bgGrid button.pick-card.creator-preview-only").filter({hasText:"侍僧"}).first();
 const locked_bg=await page.evaluate(()=>S.bg.n);
 assert(await other_bg.isEnabled(),"alternative card can be previewed");
 await other_bg.click();
 assert.equal(await page.evaluate(()=>S.bg.n),locked_bg,"preview cannot change committed origin");
 await page.locator('[data-creator-comparison="bg"] .creator-comparison-close').click();
 await page.locator("#spGrid button.pick-card").filter({hasText:"精靈"}).first().click();
 assert(await page.locator(".confirm-sp button").isDisabled(),"species detail before final");
 await page.locator('[data-spch="eSkill"]').selectOption("求生");
 await page.locator('[data-spch="eLine"]').selectOption("卓爾");
 await page.locator('[data-spch="eCast"]').selectOption("wis");
 await lockOnce(page,"[data-confirm-species-choices]");
 assert(await page.locator(".confirm-sp button").isEnabled(),"first confirmation button is ready");
 assert(await page.locator(".confirm-sp button").isEnabled(),"species remains editable before lock");
 await lockOnce(page,".confirm-sp button");
 assert.strictEqual(await page.locator(".confirm-sp button.btn-next").count(),0,"no direct species confirmation while locked");
   assert.equal(await page.locator(".confirm-sp [data-creator-unlock]").count(),1,"explicit correction control exists");
 const other_sp=page.locator("#spGrid button.pick-card.creator-preview-only").filter({hasText:"人類"}).first();
 const locked_sp=await page.evaluate(()=>S.sp.n);
 assert(await other_sp.isEnabled(),"alternative card can be previewed");
 await other_sp.click();
 assert.equal(await page.evaluate(()=>S.sp.n),locked_sp,"preview cannot change committed origin");
 await page.locator('[data-creator-comparison="sp"] .creator-comparison-close').click();
 await attributes(page);
 assert(await page.locator("#next2").isDisabled(),"cannot proceed without abilities confirm");
 assert(await page.locator("#confirmAbilities").isDisabled({timeout:3000}),"bonus missing disables ability confirm");
 await page.locator('[data-bk="b2"]').selectOption("wis");
 await page.locator('[data-bk="b1"]').selectOption("con");
 assert(await page.locator("#confirmAbilities").isEnabled(),"ability confirm enabled");
 assert(await page.locator("#confirmAbilities").isEnabled(),"first confirmation button is ready");
 assert(await page.locator('#abilityGrid select[data-ab="str"]').isEnabled(),"attributes remain editable before lock");
 await lockOnce(page,"#confirmAbilities");
 assert((await page.locator("#abilityConfirmBar").innerText()).includes("已最終確認"));
 assert.strictEqual(await page.locator("#confirmAbilities").count(),0);
 assert(await page.locator('[data-bk="b2"]').isDisabled(),"bonus locked");
 assert(await page.locator('#abilityGrid select[data-ab="str"]').isDisabled(),"base locked");
 assert(await page.locator('#methodTabs [data-m="roll"]').isDisabled(),"method locked");
 assert(await page.locator("#next2").isEnabled(),"next2 available");
 const saved=await page.evaluate(()=>serialize());
 assert(saved.bgConfirmed&&saved.spConfirmed&&saved.abilitiesConfirmed,"confirmed flags serialized");
 await reload(page);
 await navigateCreationStep(page,1);
 assert((await page.locator(".confirm-bg").innerText()).includes("已確認並鎖定"));
 assert((await page.locator(".confirm-sp").innerText()).includes("已確認並鎖定"));
 await navigateCreationStep(page,2);
 assert((await page.locator("#abilityConfirmBar").innerText()).includes("已最終確認"));
 assert(await page.locator('[data-bk="b1"]').isDisabled(),"persisted bonus locked");
 const restored=await page.evaluate(()=>serialize());
 assert.deepEqual(restored.base,saved.base);
 assert.deepEqual(restored.bonus,saved.bonus);
 assert(restored.bgConfirmed&&restored.spConfirmed&&restored.abilitiesConfirmed);
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 assert(overflow<=3,"2024 width "+width+" overflow "+overflow);
 assert.deepEqual(errors,[]);
 console.log("QA_PASS 2024 "+width+"px bg+species single-click locks, six attributes and bonus, reload persistence");
 await page.close();
}
async function check2014(browser,width){
 const page=await browser.newPage({viewport:{width,height:width===390?844:900}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await enableArchivedCreatorFixture(page.context());
 await begin(page,"2014");
 await page.locator('[data-bg14="lang1"]').selectOption({index:1});
 await lockOnce(page,".confirm-bg button");
 await page.locator("#spGrid button.pick-card").filter({hasText:"半精靈"}).first().click();
 await lockOnce(page,".confirm-sp button");
 await attributes(page);
 assert(await page.locator("#confirmAbilities").isDisabled(),"2014 flexible attributes required");
 await page.locator('[data-raceab="flex1"]').selectOption("str");
 await page.locator('[data-raceab="flex2"]').selectOption("dex");
 assert(await page.locator("#confirmAbilities").isEnabled(),"2014 flex complete");
 await lockOnce(page,"#confirmAbilities");
 assert(await page.locator('[data-raceab="flex1"]').isDisabled(),"2014 racial bonus locked");
 await navigateCreationStep(page,3);
 assert(await page.locator('[data-raceskill="hSkill"]').isEnabled(),"deferred racial skill still editable");
 await page.locator('[data-raceskill="hSkill"]').selectOption("求生");
 await page.locator('[data-raceskill="eSkill"]').selectOption("洞悉");
 assert((await page.locator('#skillGrid [data-skill="求生"]').innerText()).includes("已擁有"));
 await reload(page);
 await navigateCreationStep(page,2);
 assert((await page.locator("#abilityConfirmBar").innerText()).includes("已最終確認"));
 assert(await page.locator('[data-raceab="flex2"]').isDisabled());
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 assert(overflow<=3,"2014 width "+width+" overflow "+overflow);
 assert.deepEqual(errors,[]);
 // Correction-only unlock does not erase 2014 racial choice or other identity.
 const original=await page.evaluate(()=>serialize());
 const u=page.locator('.step-panel.active [data-creator-unlock="abilities"]');
 page.once("dialog",d=>d.dismiss());await u.click();
 assert.equal(await page.evaluate(()=>S.abilitiesConfirmed),true);
 page.once("dialog",d=>d.accept());await u.click();
 assert.equal(await page.evaluate(()=>S.abilitiesConfirmed),false);
 assert(await page.locator('[data-raceab="flex1"]').isEnabled());
 await lockOnce(page,"#confirmAbilities");
 const restoredUnlock=await page.evaluate(()=>serialize());
 assert.deepEqual(restoredUnlock.base,original.base);
 assert.deepEqual(restoredUnlock.spChoices,original.spChoices);
 assert.equal(restoredUnlock.id,original.id);
 console.log("QA_PASS 2014 correction unlock/reconfirm "+width);
 console.log("QA_PASS 2014 "+width+"px bg+species locks, deferred species abilities, skill choices, reload");
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({args:["--no-proxy-server"],headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 try{for(const width of [1440,390]){await check2014(browser,width)}}
 finally{await browser.close()}
})().catch(e=>{console.error("QA_FAIL",e.stack||e);process.exit(1)});
