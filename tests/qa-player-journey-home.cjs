const {enableArchivedCreatorFixture}=require("./support/legacy-2014-fixture.cjs");
"use strict";
// Real navigation tests for the first player journey slice, no account creation.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(process.env.QA_PACKAGE||path.join(__dirname,".."));
const out=process.env.QA_ART_OUT||path.join(root,"tmp","qa-player-journey");
fs.mkdirSync(out,{recursive:true});
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"application/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{
 let f;try{f=path.resolve(root,decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/+/,""));if(fs.statSync(f).isDirectory())f=path.join(f,"index.html");if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error("bad path");}catch{res.writeHead(404);res.end();return}
 res.writeHead(200,{"Content-Type":mime[path.extname(f)]||"application/octet-stream","Cache-Control":"no-store"});fs.createReadStream(f).pipe(res);
});
const modeKey="dnd5r:first-visit:mode:v1";
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port+"/";
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.QA_BROWSER?{executablePath:process.env.QA_BROWSER}:process.platform==="win32"?{channel:"chrome"}:{})});
  for(const width of [320,390,768,1440,2560]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});const page=await context.newPage();const errors=[],failed=[];
   page.on("pageerror",e=>errors.push(e.message));page.on("response",r=>{if(r.status()>=400&&r.url().startsWith(base)&&/\.(?:js|css|webp|png|html)(?:\?|$)/i.test(r.url()))failed.push(r.url().split("?")[0]);});
   try{
    await page.goto(base,{waitUntil:"networkidle"});await page.waitForURL(/home\.html$/);
    const home=await page.evaluate(()=>{
     const paths=[...document.querySelectorAll(".journey-paths>a")],routes=[...document.querySelectorAll(".wcs-home-card")],links=[...document.querySelectorAll("a[href]")].filter(a=>a.getClientRects().length&&!a.closest("dialog:not([open])")).map(a=>a.getAttribute("href"));
     return {paths:paths.map(a=>({label:a.getAttribute("aria-label"),href:a.getAttribute("href"),height:a.getBoundingClientRect().height})),routes:routes.map(a=>a.dataset.route),overflow:document.documentElement.scrollWidth-innerWidth,duplicates:links.filter((v,i)=>v.startsWith("./index.html?view=")&&links.indexOf(v)!==i),images:[...document.querySelectorAll(".journey-path img,.wcs-home-card img")].every(i=>i.complete&&i.naturalWidth>0),primaryTop:paths[0]?.getBoundingClientRect().top};
    });
    assert.deepEqual(home.routes,["creator","sheet","play","campaigns","spells","shop","characters","adventures","rules"]);
    assert.equal(home.paths.length,3);assert.deepEqual(home.duplicates,[]);assert.equal(home.images,true);assert(home.overflow<=1,JSON.stringify(home));assert(home.paths.every(x=>x.height>=44));assert(home.primaryTop<900);
    await page.screenshot({path:path.join(out,"home-"+width+".png"),fullPage:true});
    if(width===390){
     await page.goto(base+"?_dnd5r_build=qa",{waitUntil:"domcontentloaded"});
     await page.waitForURL(/home\.html\?_dnd5r_build=qa$/);
     await page.goto(base+"?view=creator",{waitUntil:"domcontentloaded"});
     assert(new URL(page.url()).searchParams.get("view")==="creator"&&!page.url().includes("home.html"));
     await page.goto(base+"home.html",{waitUntil:"domcontentloaded"});
    }
    // Regression: the real beginner learning link and expandable primer must be tappable on phones.
    const accountTap=await page.locator("#site-account-root .site-account-trigger,#site-account-root .wcs-home-toplink").first().boundingBox();
    const legalLinks=await page.locator(".wcs-note a").all();
    assert(accountTap&&accountTap.height>=44,`Home account button too short at ${width}: ${accountTap?.height}`);
    for(const legal of legalLinks){const box=await legal.boundingBox();assert(box&&box.height>=44,`Home policy link too short at ${width}: ${box?.height}`)}
    const brandTap=await page.locator(".wcs-home-topbar .journey-brand").boundingBox();
    const diceTap=await page.locator("#journeyTryDice").boundingBox();
    const primerTap=await page.locator(".journey-primer summary").boundingBox();
    assert(brandTap&&brandTap.height>=44,`Home brand link touch target too short at ${width}: ${brandTap?.height}`);
    assert(diceTap&&diceTap.height>=44,`D20 entry touch target too short at ${width}: ${diceTap?.height}`);
    assert(primerTap&&primerTap.height>=44,`Primer disclosure touch target too short at ${width}: ${primerTap?.height}`);
    await page.locator("#journeyTryDice").click();
    await page.waitForURL(/home\.html\?step=lesson\.welcome/);await page.locator("#academyContinueQuiz").waitFor({state:"visible"});
    const returnTap=await page.locator("#academyHome .academy-footer a").boundingBox();
    assert(returnTap&&returnTap.height>=44,`Academy return-home link too short at ${width}: ${returnTap?.height}`);
    assert.equal(await page.locator(".academy-foundations-card").count(),2);
    assert.match(await page.locator(".academy-foundations-card").last().innerText(),/d20/i);
    assert.equal(await page.locator(".academy-choice").count(),0);
    assert(await page.locator("#academyQuiz").isHidden(),"no duplicate restart on welcome");
    assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,"foundation overflow");
    await page.screenshot({path:path.join(out,"foundations-"+width+".png"),fullPage:true});
    if(width===390){
     const direct=await browser.newContext({viewport:{width:390,height:900},reducedMotion:"reduce"});
     try{
      const p=await direct.newPage();
      await p.goto(base+"home.html?step=lesson.welcome");
      await p.getByRole("link",{name:"建立我的第一個角色",exact:true}).click();
      const edition=p.locator("#rulesetModal.open [data-ruleset='2014']");
      const more=p.locator("#rulesetModal.open [data-novice-edition-more]");
      await more.waitFor({state:"visible"});
      assert(await edition.isHidden(),"mobile guided 2014 starts collapsed");
      await more.click();
      assert.equal(await more.getAttribute("aria-expanded"),"true");
      assert(await edition.isHidden(),"archived 2014 never appears in public chooser");
      await p.locator("#rulesetModal.open [data-ruleset='2024']").click();
      await p.locator("#academyGuidedCoach").waitFor({state:"visible"});
      assert.equal(await p.locator("#firstVisitModal.open,#firstVisitGuideMenu.open").count(),0);
      assert.equal(await p.evaluate(()=>S.ruleset),"2024");
      assert.equal(await p.evaluate(()=>S.cls),null);
     }finally{await direct.close()}
     const legacy=await browser.newContext({viewport:{width:390,height:900},reducedMotion:"reduce"});
     await enableArchivedCreatorFixture(legacy);
     try{
      const p=await legacy.newPage();
      await p.goto(base+"academy.html?step=lesson.welcome",{waitUntil:"domcontentloaded"});
      await p.locator("#academyChooseRules").click();
      await p.waitForURL(/index\.html\?view=creator/);
      await p.locator("#rulesetModal.open [data-ruleset='2014']").click();
      await p.locator("#firstVisitGuideMenu.open").waitFor({state:"visible"});
      assert(await p.locator("#firstVisitOpenQuiz").isHidden());
      await p.locator("#firstVisitStartGuide").click();
      await p.locator("#academyGuidedCoach").waitFor({state:"visible"});
      assert.equal(await p.evaluate(()=>S.ruleset),"2014");
     }finally{await legacy.close()}
    }
    await page.locator("#academyContinueQuiz").click();await page.waitForURL(/home\.html\?step=quiz\.intro/);await page.locator(".academy-choice").first().waitFor({state:"visible"});
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),modeKey),"novice");
    assert.equal(await page.locator(".academy-choice").count(),4);
    const quizHint=page.locator("#academyQuizAnswerHint");
    assert.match(await quizHint.innerText(),/請先選一個答案/);
    assert.equal(await page.locator(".academy-nav button").last().getAttribute("aria-describedby"),"academyQuizAnswerHint");
    const quizSrc=await page.locator('script[src*="academy-quiz-journey.js"]').getAttribute("src");
    assert(fs.readFileSync(path.join(root,"academy.html"),"utf8").includes(quizSrc),"home and academy routes must share the quiz cache key");
    await page.locator(".academy-choice").first().click();
    assert.match(await quizHint.innerText(),/已選擇 A/);
    await page.locator(".academy-nav button").last().click();
    await page.reload({waitUntil:"domcontentloaded"});assert.match(await page.locator(".academy-progress").innerText(),/2\s*\/\s*10/);
    await page.goto(base+"academy.html?step=lesson.welcome",{waitUntil:"domcontentloaded"});assert.match(await page.locator("#academyContinueQuiz").innerText(),/已回答 1 \/ 10/);
    await page.locator("#academyContinueQuiz").click();assert.match(await page.locator(".academy-progress").innerText(),/2\s*\/\s*10/);
    await page.goto(base+"home.html",{waitUntil:"networkidle"});
    const beforePractice=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    const practice=page.getByRole("link",{name:"第一次跑團示範（2024）",exact:true});
    assert.equal(await practice.count(),1);
    assert.match(await page.locator(".journey-practice-link").innerText(),/用示範數值擲骰/);
    assert((await practice.boundingBox()).height>=44);
    await practice.click();
    await page.waitForURL(/home\.html\?step=practice\.intro/);
    await page.locator("details.academy-foundations-card").first().waitFor({state:"visible"});
    assert.equal(await page.locator("details.academy-foundations-card").count(),12);
    await page.locator("#academyDiceAttack").waitFor({state:"visible"});
    assert.equal(await page.locator("#academyDiceAttack").innerText(),"一起擲命中與傷害");
    assert.equal(await page.locator("#academyDiceDamage").count(),0);
    const diceSrc=await page.locator('script[src*="academy-practice-dice-5r.js"]').getAttribute("src");
    assert(fs.readFileSync(path.join(root,"academy.html"),"utf8").includes(diceSrc),"both routes must share the same dice cache key");
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforePractice);
    await page.getByRole("link",{name:"回冒險首頁"}).click();
    await page.waitForURL(/home\.html$/);
    const beforeRoster=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    await page.getByRole("link",{name:"我已有角色，開啟角色庫"}).click();
    await page.waitForURL(/index\.html\?view=sheet&entry=roster/);
    await page.locator("#rosterModal.open").waitFor({state:"visible"});
    assert(await page.locator("#actImport").isVisible());
    assert(await page.locator("#actExportAll").isVisible());
    assert.match(await page.locator("#rosterModal .mhint").innerText(),/不必先選規則版本/);
    await page.waitForTimeout(250);
    assert.equal(await page.locator("#firstVisitModal.open,#rulesetModal.open,#firstVisitGuideMenu.open").count(),0);
    assert.equal(await page.evaluate(()=>!!S.cls),false);
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeRoster);
    await page.goto(base+"home.html",{waitUntil:"domcontentloaded"});
    await page.getByRole("link",{name:"我已經會創角，直接開始"}).click();
    await page.waitForURL(/index\.html\?view=creator/);await page.locator("#rulesetModal.open").waitFor({state:"visible"});
    assert.equal(await page.locator("#firstVisitModal.open").count(),0,"explicit homepage expert choice must not ask skill level again");
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),modeKey),"expert");
    await page.locator("#closeRuleset").click();await page.locator("#classGrid .pick-card").first().waitFor({state:"visible"});
    if(process.env.QA_PACKAGE){
     await page.goto(base+"cloud-vault/",{waitUntil:"domcontentloaded"});
     const google=page.getByRole("button",{name:"使用 Google 登入並同步角色",exact:true});
     await google.waitFor({state:"visible",timeout:20000});
     const beforeLegacy=await page.evaluate(()=>({
      overflow:document.documentElement.scrollWidth-innerWidth,
      googleHeight:document.querySelector(".journey-google-button")?.getBoundingClientRect().height||0,
      recommended:!!document.querySelector(".journey-auth-recommended"),
      username:!!document.querySelector('input[name="username"]'),
      password:!!document.querySelector('input[type=password]'),
      guest:document.querySelector(".journey-auth-guest a[href='../home.html']")?.textContent,
      oldNav:document.querySelectorAll(".auth-wrap>.site-account-links").length,
      art:document.querySelector(".journey-auth-heading img")?.naturalWidth
     }));
     assert(beforeLegacy.googleHeight>=44&&beforeLegacy.recommended&&!beforeLegacy.username&&!beforeLegacy.password&&beforeLegacy.guest&&beforeLegacy.oldNav===0&&beforeLegacy.art>0&&beforeLegacy.overflow<=1,JSON.stringify(beforeLegacy));
     await page.getByRole("button",{name:"我以前使用帳號密碼登入"}).click();
     const info=await page.evaluate(()=>{
      const g=document.querySelector(".journey-google-button"),u=document.querySelector('input[name="username"]');
      return {overflow:document.documentElement.scrollWidth-innerWidth,googleFirst:!!g&&!!u&&g.getBoundingClientRect().top<u.getBoundingClientRect().top,password:!!document.querySelector('input[type=password]')};
     });
     assert(info.googleFirst&&info.password&&info.overflow<=1,JSON.stringify(info));
     await page.screenshot({path:path.join(out,"login-"+width+".png"),fullPage:true});
     await page.getByRole("button",{name:"沒有舊帳號？建立帳密帳號"}).click();assert.equal(await page.locator('input[type=password]').getAttribute("autocomplete"),"new-password");
     await page.getByRole("button",{name:"已有帳密帳號？返回登入"}).click();assert.equal(await page.locator('input[type=password]').getAttribute("autocomplete"),"current-password");
     await page.getByRole("link",{name:"回冒險首頁"}).click();await page.waitForURL(/home\.html/);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
    console.log("PASS",width,"three starting paths, unique routes, original art, zero overflow, quiz persistence, expert no repeat, Google priority/legacy/guest",JSON.stringify(home));
   }finally{await context.close()}
  }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
