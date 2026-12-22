const {enableArchivedCreatorFixture}=require("./support/legacy-2014-fixture.cjs");
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const evidence=process.env.QA_FIRST_VISIT_EVIDENCE||path.resolve(root,"..","evidence-first-visit");
fs.mkdirSync(evidence,{recursive:true});
const types={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".webp":"image/webp",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2",".jpg":"image/jpeg"};
function server(){
 return http.createServer((req,res)=>{
  const url=new URL(req.url,"http://localhost");
  const name=decodeURIComponent(url.pathname).replace(/^\/+/,"")||"index.html";
  const target=path.resolve(root,name);
  if(!target.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  fs.readFile(target,(error,bytes)=>{
   if(error){res.writeHead(404);res.end("Missing");return;}
   res.writeHead(200,{"Content-Type":types[path.extname(target)]||"application/octet-stream","Cache-Control":"no-store"});
   res.end(bytes);
  });
 });
}
const outcomes=[];
async function makePage(browser,width){
 const ctx=await browser.newContext({viewport:{width,height:width<500?844:900},reducedMotion:"reduce"});
 const page=await ctx.newPage();
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 page.on("dialog",d=>d.accept());
 return {ctx,page,errors};
}
async function firstPage(page,url){
 await page.goto(url+"index.html",{waitUntil:"domcontentloaded"});
 await page.locator("#firstVisitModal.open").waitFor({timeout:20000});
 assert.equal(await page.locator("#rulesetModal.open").count(),0,"intro precedes ruleset");
 for(const id of ["firstVisitBeginner","firstVisitExpert"]){
  const b=await page.locator("#"+id).boundingBox();
  assert(b&&b.height>=44,"touch target height "+id);
 }
}
async function noOverflow(page,label){
 const measure=await page.evaluate(()=>({
  diff:document.documentElement.scrollWidth-document.documentElement.clientWidth,
  guide:document.querySelector("#btnNewPlayerGuide")?.getBoundingClientRect().height||null
 }));
 assert(measure.diff<=2,label+": horizontal overflow "+measure.diff);
 if(measure.guide!==null)assert(measure.guide>=44,label+": guide action too small "+measure.guide);
}
async function experienced(browser,url){
 const {ctx,page,errors}=await makePage(browser,1440);
 try{
  await firstPage(page,url);
  await page.locator("#firstVisitExpert").click();
  await page.locator("#rulesetModal.open").waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem("dnd5r:first-visit:mode:v1")),"expert");
  await page.locator('#rulesetModal [data-ruleset="2024"]').click();
  assert.equal(await page.locator("#firstVisitGuideMenu.open").count(),0);
  await page.reload({waitUntil:"domcontentloaded"});await page.waitForTimeout(260);
  assert.equal(await page.locator("#firstVisitModal.open").count(),0,"expert should not be prompted again");
  await page.locator("#closeRuleset").click();
  assert.equal(await page.locator("#academyGuidedCoach").isHidden(),true,"expert has no automatic coach");
  await page.locator("#btnNewPlayerGuide").click();
  await page.locator("#firstVisitStartGuide").click();
  await page.locator("#academyGuidedCoach").waitFor({state:"visible"});
  assert.equal(await page.locator("#dnd5rGuidePointer").isVisible(),true,"coach pointer marks actual control");
  await noOverflow(page,"expert 1440");
  await page.screenshot({path:path.join(evidence,"expert-1440.png"),animations:"disabled"});
  assert.deepEqual(errors,[],"expert browser errors");
  outcomes.push({mode:"expert",width:1440,reloaded:true,pointer:true});
 }finally{await ctx.close();}
}
async function noviceQuiz(browser,url){
 const {ctx,page,errors}=await makePage(browser,390);
 try{
  await firstPage(page,url);
  await noOverflow(page,"novice modal 390");
  await page.screenshot({path:path.join(evidence,"first-visit-390.png"),animations:"disabled"});
  await page.locator("#firstVisitBeginner").click();
  await page.locator("#rulesetModal.open").waitFor();
  await page.locator('#rulesetModal [data-ruleset="2024"]').click();
  await page.locator("#firstVisitGuideMenu.open").waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem("dnd5r:first-visit:mode:v1")),"novice");
  await page.locator("#firstVisitOpenQuiz").click();
  await page.waitForURL(/home\.html\?step=quiz\.intro/);
  await page.locator(".academy-choice").first().waitFor();
  await noOverflow(page,"novice quiz 390");
  for(let i=0;i<10;i++){
   await page.locator(".academy-choice").first().click();
   await page.locator(".academy-nav button").last().click();
  }
  await page.locator("#academyResult1 [data-action=academy-start-class]").click();
  await page.waitForURL(/index\.html\?view=creator/);
  await page.waitForTimeout(400);
  assert.equal(await page.locator("#firstVisitModal.open").count(),0,"returning from quiz must not re-prompt");
  assert.equal(await page.locator("#rulesetModal.open").count(),0,"quiz return must not force edition chooser");
  assert.equal(await page.locator("#academyGuidedCoach").isVisible(),true,"quiz return opens shared guide");
  const state=await page.evaluate(()=>({
   classConfirmed:S.classConfirmed, cls:S.cls?.n||null,
   pending:typeof pendingClassChoice!=="undefined"?pendingClassChoice?.n:null,
   overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth
  }));
  assert.equal(state.classConfirmed,false);
  assert.equal(state.cls,null);
  assert(state.pending,"quiz should highlight an unconfirmed class");
  assert(state.overflow<=2,"quiz return mobile overflow");
  await page.screenshot({path:path.join(evidence,"quiz-return-390.png"),animations:"disabled"});
  assert.deepEqual(errors,[],"novice quiz browser errors");
  outcomes.push({mode:"novice",width:390,quizReturned:true,pending:state.pending});
 }finally{await ctx.close();}
}
async function novice2014(browser,url){
 const {ctx,page,errors}=await makePage(browser,390);
 try{
  await enableArchivedCreatorFixture(ctx);
  await firstPage(page,url);
  await page.locator("#firstVisitBeginner").click();
  await page.locator('#rulesetModal [data-ruleset="2014"]').click();
  await page.locator("#firstVisitGuideMenu.open").waitFor();
  assert.equal(await page.locator("#firstVisitOpenQuiz").isHidden(),true,"2024 quiz cannot be offered for 2014");
  assert.equal(await page.locator("#firstVisitQuizNote").isVisible(),true);
  await page.locator("#firstVisitStartGuide").click();
  assert.equal(await page.evaluate(()=>S.ruleset),"2014");
  await page.locator("#academyGuidedCoach").waitFor({state:"visible"});
  await page.locator("#academyInlineHint").waitFor({state:"visible"});
  assert(await page.locator("#dnd5rGuidePointer").isHidden());
  assert(await page.locator("#journeyShade").isHidden());
  await noOverflow(page,"novice 2014 390");
  await page.locator("#btnNewPlayerGuide").click();
  await page.locator("#firstVisitCloseGuide").click();
  assert.equal(await page.locator("#academyGuidedCoach").isHidden(),true,"guide may be dismissed");
  await page.reload({waitUntil:"domcontentloaded"});await page.waitForTimeout(260);
  assert.equal(await page.locator("#firstVisitModal.open").count(),0,"novice choice also persists");
  assert.deepEqual(errors,[],"2014 browser errors");
  outcomes.push({mode:"novice-2014",width:390,persisted:true,guideDismissed:true});
 }finally{await ctx.close();}
}
async function delayedGuide(browser,url){
 const route="**/assets/first-visit-onboarding-5r.js*";
 for(const [mode,width] of [["delay",320],["delay",390],["delay",1440],["abort",390],["normal",390],["expert",390],["novice",390],["academy",390],["invalid",390],["reference",390]]){
  const {ctx,page,errors}=await makePage(browser,width);
  try{
   if(["delay","expert","novice","reference"].includes(mode))await page.route(route,async r=>{await new Promise(resolve=>setTimeout(resolve,1200));await r.continue()});
   if(mode==="abort")await page.route(route,r=>r.abort());
   await page.addInitScript(()=>{
    window.__modalTrace=[];
    new MutationObserver(ms=>{for(const m of ms){const n=m.target;if(["rulesetModal","rosterModal","firstVisitModal","firstVisitGuideMenu"].includes(n.id))window.__modalTrace.push({id:n.id,open:n.classList.contains("open")})}}).observe(document,{subtree:true,attributes:true,attributeFilter:["class"]});
   });
   const roster=["delay","abort","normal"].includes(mode);
   const q=roster?"?view=sheet&entry=roster":mode==="academy"?"?view=creator&academy=1":mode==="invalid"?"?entry=roster":mode==="reference"?"?view=characters":"?view=creator";
   await page.goto(url+"index.html"+q,{waitUntil:"networkidle"});
   if(roster){
    await page.locator("#rosterModal.open").waitFor({state:"visible"});
    assert.equal(await page.locator("#firstVisitModal.open,#rulesetModal.open,#firstVisitGuideMenu.open").count(),0);
    assert(await page.locator("#actImport").isVisible());
    assert(await page.locator("#actCloudVault").isVisible());
    assert.equal(await page.evaluate(()=>!!S.cls),false);
    assert.deepEqual(await page.evaluate(()=>window.__modalTrace.filter(x=>x.id==="rulesetModal"&&x.open)),[],"ruleset must never open for roster");
   }else if(mode==="academy"||mode==="reference"){
    assert.equal(await page.locator("#firstVisitModal.open,#rulesetModal.open,#firstVisitGuideMenu.open,#rosterModal.open").count(),0);
    if(mode==="reference")assert.equal(await page.evaluate(()=>S.step),12);
   }else{
    await page.locator("#firstVisitModal.open").waitFor({state:"visible"});
    assert.equal(await page.locator("#rulesetModal.open,#rosterModal.open").count(),0);
    if(mode==="expert"){
     await page.locator("#firstVisitExpert").click();
     await page.locator("#rulesetModal.open").waitFor({state:"visible"});
     await page.locator("#closeRuleset").click();
    }else if(mode==="novice"){
     await page.locator("#firstVisitBeginner").click();
     assert(await page.locator("#rulesetModal.open [data-ruleset='2014']").isHidden());
     await page.locator("#rulesetModal.open [data-ruleset='2024']").click();
     await page.locator("#firstVisitGuideMenu.open").waitFor({state:"visible"});
     assert(await page.locator("#firstVisitOpenQuiz").isVisible());
    }
   }
   assert.deepEqual(errors,[]);
   outcomes.push({case:"script-load-race",mode,width,passed:true});
  }finally{await ctx.close();}
 }
}
async function referenceEntry(browser,url){
 for(const width of [390,1440]){
  const {ctx,page,errors}=await makePage(browser,width);
  try{
   for(const [view,step] of [["characters",12],["spells",9],["rules",8],["adventures",13]]){
    await page.goto(url+"index.html?view="+view,{waitUntil:"networkidle"});
    assert.equal(await page.evaluate(()=>S.step),step);
    assert.equal(await page.locator("#firstVisitModal.open,#rulesetModal.open,#firstVisitGuideMenu.open").count(),0,"reference view must not prompt for creation");
    assert(await page.locator("main > aside.sheet").isHidden(),"reference view has no unrelated character preview");
    assert(await page.locator("#btnRuleset").isVisible(),"explicit edition switch remains available");
    assert.equal(await page.evaluate(()=>localStorage.getItem("dnd5r:first-visit:mode:v1")),null);
    await noOverflow(page,view+" "+width);
   }
   await page.goto(url+"index.html?view=characters",{waitUntil:"domcontentloaded"});
   await page.locator("#btnRuleset").click();
   assert(await page.locator("#rulesetModal.open [data-ruleset='2014']").isHidden());
   await page.locator("#rulesetModal.open [data-ruleset='2024']").click();
   assert.equal(await page.evaluate(()=>S.ruleset),"2024");
   assert.equal(await page.evaluate(()=>S.step),12,"explicit reference edition switch stays in encyclopedia");
   assert.equal(await page.locator("#firstVisitModal.open,#rulesetModal.open").count(),0);
   await page.locator("#stepNav .nav-primary button").filter({hasText:/^角色創建$/}).click();
   await page.locator("#firstVisitModal.open").waitFor({state:"visible"});
   await page.locator("#firstVisitExpert").click();
   await page.locator("#rulesetModal.open [data-ruleset='2024']").click();
   assert.equal(await page.evaluate(()=>S.step),0);
   assert.equal(await page.evaluate(()=>S.ruleset),"2024");
   assert.equal(await page.evaluate(()=>!!S.cls),false);
   assert.equal(await page.locator("main > aside.sheet").isVisible(),width===1440);
   assert.deepEqual(errors,[]);
   outcomes.push({case:"reference-entry",width,views:4,editionSwitch:true,deferredCreation:true});
  }finally{await ctx.close();}
 }
}
async function restore(browser,url){
 const {ctx,page,errors}=await makePage(browser,1440);
 try{
  await firstPage(page,url);
  await page.evaluate(()=>{
   S.cls=CLASSES.find(x=>x.n==="法師");S.classConfirmed=true;
   S.id=newId();saveCurrent(true);
  });
  await page.reload({waitUntil:"domcontentloaded"});await page.waitForTimeout(260);
  assert.equal(await page.locator("#firstVisitModal.open").count(),0,"existing character should not get intro");
  assert.equal(await page.evaluate(()=>S.cls?.n),"法師");
  assert.deepEqual(errors,[],"saved character browser errors");
  outcomes.push({case:"legacy-restored",preserved:true});
 }finally{await ctx.close();}
}
(async()=>{
 const serverInstance=server();
 await new Promise(resolve=>serverInstance.listen(0,"127.0.0.1",resolve));
 const url="http://127.0.0.1:"+serverInstance.address().port+"/";
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_BROWSER||undefined,...(process.platform==="win32"?{channel:"chrome"}:{})});
 try{
  await experienced(browser,url);
  await noviceQuiz(browser,url);
  await novice2014(browser,url);
  await restore(browser,url);
  await referenceEntry(browser,url);
  await delayedGuide(browser,url);
  console.log("PASS FIRST_VISIT_BROWSER",JSON.stringify(outcomes));
 }finally{
  await browser.close();
  await new Promise(resolve=>serverInstance.close(resolve));
 }
})().catch(e=>{console.error("FAIL FIRST_VISIT_BROWSER",e.stack||e);process.exitCode=1;});
