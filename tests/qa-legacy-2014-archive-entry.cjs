const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM||process.env.QA_BROWSER,headless:true});
 try{
 for(const width of [390,1440]) {
 const url=process.env.QA_URL||'http://127.0.0.1:8119/index.html';
 const page=await browser.newPage({viewport:{width,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await page.goto(url.replace('index.html','home.html'));
 assert.doesNotMatch(await page.locator('body').innerText(),/選擇 2014/);
 await page.goto(url);
 await page.waitForFunction(()=>typeof go==='function');
 if(await page.locator('#firstVisitModal.open').count())await page.locator('#firstVisitExpert').click();
 await page.evaluate(()=>document.getElementById("btnRuleset").click());
 assert.equal(await page.locator('#rulesetModal [data-ruleset="2014"]').isVisible(),false);
 assert.equal(await page.locator('#rulesetModal [data-ruleset="2024"]').isVisible(),true);
 assert.equal(await page.locator('#houseRulesEntry').isVisible(),true);
 await page.evaluate(()=>document.getElementById("closeRuleset").click());
 await page.evaluate(()=>chooseRuleset("2014"));assert.equal(await page.evaluate(()=>S.ruleset),'2024');
 const archived=await page.evaluate(()=>{
   resetState();S.ruleset="2014";syncRulesetUI();
   S.cls=CLASSES.find(x=>x.n==="戰士");S.classConfirmed=true;S.classLevels={"戰士":1};
   for(const a of ABILITIES)S.base[a.k]=12;
   document.getElementById("fName").value="2014 QA archived";
   if(!saveCurrent(true))throw Error("legacy fixture save");
   return {id:S.id,raw:JSON.parse(localStorage.getItem(SK.char(S.id)))};
 });
 await page.evaluate(()=>newChar());
 assert.equal(await page.evaluate(()=>S.ruleset),'2024');
 const preserved=await page.evaluate(id=>JSON.parse(localStorage.getItem(SK.char(id))),archived.id);
 assert.equal(preserved.ruleset,'2014');assert.deepEqual(preserved.base,archived.raw.base);assert.deepEqual(preserved.meta,archived.raw.meta);
 await page.evaluate(id=>loadChar(id),archived.id);assert.equal(await page.evaluate(()=>S.ruleset),'2014');
 assert.equal(await page.evaluate(()=>serialize().meta.name),'2014 QA archived');
 await page.evaluate(()=>resetAll());assert.equal(await page.evaluate(()=>S.ruleset),'2024');
 assert.equal(await page.evaluate(id=>JSON.parse(localStorage.getItem(SK.char(id))).ruleset,archived.id),'2014');
 assert.deepEqual(errors,[]);
 console.log("PASS archived 2014 use and new default 2024 "+width);
 await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
