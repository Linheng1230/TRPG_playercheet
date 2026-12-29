"use strict";
const {enableArchivedCreatorFixture}=require("./support/legacy-2014-fixture.cjs");
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.QA_BROWSER||undefined});
 try{
 for(const width of [1440])for(const edition of ["2014","2024"])for(const caster of [false,true]){
  const page=await browser.newPage({viewport:{width,height:800},reducedMotion:"reduce"});
  if(edition==="2014"){
   await enableArchivedCreatorFixture(page.context());
   // Archived 2014 rules are outside the current product fix. This compatibility
   // fixture exercises the existing no-art fallback deterministically, rather
   // than requiring a third-party 2024 artwork host during legacy mechanics QA.
   // The original guide assertions below remain unchanged; native 2024 delayed
   // artwork and failure paths have a dedicated real-browser regression.
   await page.route('https://5rtool-tw-assets.pages.dev/img/classes/**',route=>route.abort());
  }
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const loc=s=>page.locator(s).first(),click=s=>loc(s).click();
  await page.goto(new URL("index.html?view=creator",process.env.QA_BASE||"http://127.0.0.1:18977/").href);
  await click("#firstVisitBeginner");
  await click('#rulesetModal.open [data-ruleset="'+edition+'"]');
  await click("#firstVisitStartGuide");
  async function marked(sel){
   await page.waitForFunction(s=>{
    const el=document.querySelector(s),tip=document.querySelector("#dnd5rGuidePointer");
    if(!el?.classList.contains("dnd5r-guide-focus")||tip.hidden||document.querySelector("#journeyShade").hidden)return false;
    const a=el.getBoundingClientRect(),b=tip.getBoundingClientRect();
    return (b.bottom<=a.top||b.top>=a.bottom)&&b.left>=0&&b.right<=innerWidth&&a.top<innerHeight;
   },sel);
  }
  await marked("#classGrid");
  assert.equal(await loc("#journeyNext").isDisabled(),true,"unselected class must not prematurely end the tour");
  assert.equal(await loc("#journeyNext").innerText(),"等待選擇");
  await click('#classGrid [data-class-name="'+(caster?"德魯伊":"戰士")+'"]');
  if(edition==="2014")await page.locator('#classDetail .class-detail-art').waitFor({state:'detached'});
  await marked(".class-confirm-controls button.btn-next");
  assert.equal(await page.evaluate(()=>!!S.classConfirmed),false,"guide must not confirm the class on behalf of the player");
  assert.equal(await page.locator("#journeySkip").count(),0);
  try{await click("#journeyBack");}catch(error){
   const layout=await page.evaluate(()=>{
    const rect=s=>{const el=document.querySelector(s);if(!el)return null;const r=el.getBoundingClientRect(),css=getComputedStyle(el);return {hidden:el.hidden,visible:css.visibility,display:css.display,disabled:!!el.disabled,top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height};};
    return {scrollY,innerHeight,innerWidth,step:S.step,ruleset:S.ruleset,active:document.activeElement?.id,fontStatus:document.fonts.status,highlight:rect(".dnd5r-guide-focus"),pointer:rect("#dnd5rGuidePointer"),back:rect("#journeyBack"),fallback:rect("#academyCoachPrev"),nav:rect("#stepNav"),dialog:!!document.querySelector(".modal-bg.open,dialog[open],#sharedDicePanel:not([hidden])")};
   });
   console.error("JOURNEY_BACK_LAYOUT",JSON.stringify(layout));throw error;
  }
  await marked("#classGrid");
  await click("#journeyNext");await marked(".class-confirm-controls button.btn-next");
  if(edition==="2024"){
   await click('[data-step="0"] .class-confirm-controls button');
   assert(await page.evaluate(()=>S.classConfirmed));
   await click("#next0");await marked("#bgGrid");
  }
  // Disposable mechanics fixture only. Human cloud and novice acceptance are separate.
  await page.evaluate(({caster,edition})=>{
   S.ruleset=edition;S.cls=CLASSES.find(c=>c.n===(caster?"德魯伊":"戰士"));
   S.level=1;S.classLevels={[S.cls.n]:1};S.id="qa-spotlight";
   for(const a of ABILITIES)S.base[a.k]=a.k==="dex"?8:12;
   go(7);
  },{caster,edition});
  await click("#academyCoachLocate");
  const sheetTargets=await page.evaluate(()=>[
   "#finalSheet .head-info","#finalSheet .fs-statrow","#finalSheet .fs-abrow","#final-jump-skills","#final-jump-class","#finalSheet .spell-sheet","#final-jump-equipment","#finalJumpNav","[data-step='7'] .fs-toolbar"
  ].filter(s=>document.querySelector(s)?.getClientRects().length));
  assert(sheetTargets.includes("#finalSheet .fs-statrow")&&sheetTargets.includes("#final-jump-skills")&&sheetTargets.length>=6);
  for(let i=0;i<sheetTargets.length;i++){
   await marked(sheetTargets[i]);
   if(i<sheetTargets.length-1)await click("#journeyNext");
  }
  assert.equal(await loc("#journeyNext").innerText(),"前往下一階段");
  await click("#journeyNext");
  await marked(".ps-run-hud");
  const before=await page.evaluate(()=>JSON.stringify(S.play));
  await loc("#journeyNext").press("Enter");
  await marked("#psStats");
  await click("#psStats summary");
  await click("#psStats [data-sd-expr]");
  await loc("#journeyShade").waitFor({state:"hidden"});
  assert.match(await loc(".sd-result").innerText(),/1d20-1/);
  await click("[data-sd-mode=adv]");await click("[data-sd-close]");
  await click("#academyCoachLocate");await click("#journeyNext");await marked("#psSkills");
  await click("#psSkills summary");await click("#psSkills [data-sd-expr]");
  assert.match(await loc(".sd-result").innerText(),/2d20kh1/);
  await click("[data-sd-mode=dis]");await click("[data-sd-close]");
  await click("#academyCoachLocate");await click("#journeyNext");await marked(".ps-abilities");
  await click(".ps-ability small ~ [data-sd-expr]");
  assert.match(await loc(".sd-result").innerText(),/2d20kl1/);
  assert.equal(await page.locator(".sd-result").count(),3);
  await click("[data-sd-close]");
  await click("#academyCoachLocate");await click("#journeyNext");await marked("#psActions");
  await click("#journeyNext");
  if(caster){await marked(".ps-run-magic");await click("#journeyNext");}
  await marked("#psRest");
  assert.equal(await loc("#journeyNext").innerText(),"完成新手教學");
  await click("#journeyNext");
  await loc("#journeyShade").waitFor({state:"hidden"});
  assert.equal(await page.evaluate(()=>JSON.stringify(S.play)),before);
  await click("#btnNewPlayerGuide");await click("#firstVisitStartGuide");await marked(".ps-run-hud");
  await click("#journeyClose");await page.reload();
  assert.equal(await loc("#dnd5rGuidePointer").isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log("PASS",width,edition,caster);await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
