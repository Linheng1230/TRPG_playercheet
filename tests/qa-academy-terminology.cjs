"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const profiles=[
 {ref:"邪術師",label:"契術師",answers:"CDCCDDBDDD"},
 {ref:"聖武士",label:"聖騎士",answers:"ADBAABBACA"}
];
const legacyClassTerms=["邪術師","魔契師","聖武士"];
function assertNoLegacy(text){
 for(const term of legacyClassTerms)assert(!text.includes(term),"legacy class term visible: "+term);
}
async function verifyAcademyTerminology(browser,base,width,height){
 const context=await browser.newContext({viewport:{width,height}});
 const page=await context.newPage(),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 try{
  await page.goto(base.replace(/\/$/,"")+"/index.html",{waitUntil:"networkidle"});
  const names=await page.evaluate(()=>Object.fromEntries(Object.entries(ZIZI_5R_NAME_MIGRATIONS).map(([kind,mapping])=>[kind,Object.fromEntries(Object.keys(mapping).map(key=>[key,displayName5R(kind,key)]))])));
  const name=(kind,key)=>names[kind]?.[key]||key;
  for(const profile of profiles){
   await page.goto(base.replace(/\/$/,"")+"/academy.html",{waitUntil:"networkidle"});
   await page.locator("#academyQuiz").click();
   for(const letter of profile.answers){
    await page.locator(".academy-choice").nth("ABCD".indexOf(letter)).click();
    await page.locator(".academy-nav button").last().click();
   }
   const result=await page.evaluate(()=>ZIZI_CLASS_FIT_5R.evaluate(DND5RAcademyBridge.restoreProgress().answers,DND5RAcademyCatalog2024));
   assert.equal(result.recommendations[0].classRef,profile.ref,"fixture must exercise requested legacy identity");
   for(const r of result.recommendations){
    const card=page.locator("#academyResult"+r.rank);
    assert.equal(await card.locator("h3").innerText(),name("classes",r.classRef),"canonical result heading");
    assert((await card.locator("[data-action='academy-start-class']").innerText()).includes("「"+name("classes",r.classRef)+"」"),"canonical CTA");
    await card.locator("summary").click();
    const detail=await card.locator("details").innerText();
    assert(detail.includes(name("backgrounds",r.background.ref)),"canonical background");
    assert(detail.includes(name("species",r.species.ref)),"canonical species");
    assert(detail.includes(name("subclasses",r.subclass.ref)),"canonical subclass");
    assertNoLegacy(await card.innerText());
   }
   const first=page.locator("#academyResult1 h3");
   assert.equal(await first.innerText(),profile.label,"approved explicit class label");
   await first.evaluate((el,legacy)=>el.textContent=legacy,profile.ref);
   const bad=await first.innerText();assert.throws(()=>assertNoLegacy(bad),/legacy class term visible/,"visible DOM mutation must fail");
   await page.reload({waitUntil:"networkidle"});
   assert.equal(await first.innerText(),profile.label,"stored quiz result uses current display name after reload");
   await page.locator("#academyResult1 [data-action='academy-start-class']").click();
   await page.waitForURL(/index\.html.*academy=1/);
   await page.waitForFunction(ref=>typeof pendingClassChoice!=="undefined"&&pendingClassChoice?.n===ref,profile.ref);
   const state=await page.evaluate(()=>({confirmed:S.classConfirmed,ref:pendingClassChoice?.n,visible:document.querySelector("#classGrid .selected .name")?.textContent,route:DND5RAcademyBridge.getRoute()?.suggestion?.canonicalRef}));
   assert.equal(state.ref,profile.ref);assert.equal(state.route,profile.ref);assert.equal(state.confirmed,false);assert(state.visible.includes(profile.label));
  }
  assert.deepEqual(errors,[]);
  return {width,profiles:profiles.length,legacyLeaks:0,stableIdentity:true};
 }finally{await context.close();}
}
module.exports=verifyAcademyTerminology;
if(require.main===module)(async()=>{
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 try{for(const width of [390,1440])console.log("PASS academy terminology",await verifyAcademyTerminology(browser,process.env.QA_BASE||"http://127.0.0.1:18766",width,900));}
 finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
