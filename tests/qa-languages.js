const {chromium}=require('playwright');
const assert=require('assert');
const fs=require('fs');
const os=require('os');
const path=require('path');
const outDir=process.env.QA_OUT_DIR||path.join(os.tmpdir(),'dnd5r-languages');fs.mkdirSync(outDir,{recursive:true});
// Portable launch (same pattern as qa-player-journey-home): explicit
// QA_BROWSER wins, Windows uses installed Chrome, elsewhere Playwright's
// bundled Chromium. First-visit handling matches qa-creator-critical-path:
// choose the expert entrance, then close the ruleset chooser it opens,
// instead of stripping the modal class behind the product's back.
const launchOptions={headless:true,...(process.env.QA_BROWSER?{executablePath:process.env.QA_BROWSER}:process.platform==='win32'?{channel:'chrome'}:{})};
async function dismissFirstVisit(page){
 if(await page.locator('#firstVisitModal.open').count())await page.locator('#firstVisitExpert').click();
 if(await page.locator('#rulesetModal.open').isVisible())await page.locator('#closeRuleset').click();
}

(async()=>{
 const browser=await chromium.launch(launchOptions);
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 const errors=[]; page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(process.env.QA_URL||'http://127.0.0.1:18766/index.html',{waitUntil:'networkidle'});
 await dismissFirstVisit(page);

 const setup=async(name,level=1)=>{
  await page.evaluate(({name,level})=>{
   S.ruleset='2024';syncRulesetUI();
   S.cls=CLASSES.find(x=>x.n===name);S.level=level;S.classLevels={[name]:level};S.sub=null;
   S.bg=BACKGROUNDS_2024.find(x=>x.n==='罪犯');S.sp=SPECIES_2024.find(x=>x.n==='人類');
   S.languageChoices={};S.languageLocks={};document.getElementById('fName').value='語言測試';go(4);update();renderLanguages();
  },{name,level});
 };

 await setup('戰士',1);
 let state=await page.evaluate(()=>({slots:document.querySelectorAll('[data-language]').length,summary:languageSummary(),bg:document.getElementById('languageSources').innerText,nextDisabled:document.getElementById('next4').disabled}));
 assert.equal(state.slots,2);assert.equal(state.summary.text,'通用語');assert.equal(state.summary.missing.length,2);assert(state.bg.includes('2024 背景不提供額外語言'));assert.equal(state.nextDisabled,true);
 await page.selectOption('[data-language="base1"]','矮人語');
 await page.selectOption('[data-language="base2"]','精靈語');
 state=await page.evaluate(()=>({summary:languageSummary(),side:document.getElementById('shProfs').innerText,nextDisabled:document.getElementById('next4').disabled}));
 assert.deepEqual(state.summary.languages,['通用語','矮人語','精靈語']);assert(state.side.includes('語言:通用語、矮人語、精靈語'));
 assert.equal(state.summary.complete,true);assert.equal(state.summary.confirmed,false);assert.equal(state.nextDisabled,true,'選齊不代表已確認；必須按確定語言');
 assert.equal(await page.locator('#confirmLanguages').isEnabled(),true);
 await page.locator('#confirmLanguages').click();
 state=await page.evaluate(()=>({summary:languageSummary(),nextDisabled:document.getElementById('next4').disabled,locks:{...S.languageLocks}}));
 assert.equal(state.summary.confirmed,true);assert.equal(state.nextDisabled,false);
 assert.equal(Object.keys(state.locks).length,2,'須鎖定兩個語言槽位');assert(Object.values(state.locks).includes('矮人語'));assert(Object.values(state.locks).includes('精靈語'));
 assert.equal(await page.locator('[data-language="base1"]').isDisabled(),true);
 assert.equal(await page.locator('[data-language="base2"]').isDisabled(),true);
 assert.equal(await page.locator('#languageConfirmed').count(),1);
 await page.evaluate(()=>go(7));
 const finalText=await page.locator('#finalSheet').innerText();
 assert(finalText.includes('語言'));assert(finalText.includes('通用語、矮人語、精靈語'));
 const dlPromise=page.waitForEvent('download');await page.evaluate(()=>exportJSON());const dl=await dlPromise;const jsonPath=path.join(outDir,'qa-language-export.json');await dl.saveAs(jsonPath);const exported=JSON.parse(fs.readFileSync(jsonPath,'utf8'));assert.deepEqual(exported.語言,['通用語','矮人語','精靈語']);assert.deepEqual(exported._save.languageChoices,{base1:'矮人語',base2:'精靈語'});

 await page.evaluate(()=>{S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(x=>x.n==='遊蕩者');S.level=3;S.classLevels={遊蕩者:1};S.sub=3;S.bg=BACKGROUNDS_2024.find(x=>x.n==='罪犯');S.sp=SPECIES_2024.find(x=>x.n==='人類');S.languageChoices={};S.languageLocks={};document.getElementById('fName').value='等級保護測試';renderLanguages();update()});
 state=await page.evaluate(()=>({level:S.level,classLevels:{...S.classLevels},slots:languageSummary().slots.map(x=>x.k)}));
 assert.equal(state.level,3);assert.deepEqual(state.classLevels,{遊蕩者:3});assert.deepEqual(state.slots,['base1','base2','rogue1']);

 await setup('遊蕩者',1);
 state=await page.evaluate(()=>({slots:languageSummary().slots.map(x=>x.k),text:languageSummary().text}));
 assert.deepEqual(state.slots,['base1','base2','rogue1']);assert(state.text.includes('盜賊黑話'));
 await page.selectOption('[data-language="base1"]','矮人語');
 await page.selectOption('[data-language="base2"]','精靈語');
 await page.selectOption('[data-language="rogue1"]','天界語');
 state=await page.evaluate(()=>languageSummary());
 assert.deepEqual(state.languages,['通用語','盜賊黑話','矮人語','精靈語','天界語']);

 await setup('德魯伊',1);
 state=await page.evaluate(()=>languageSummary());
 assert(state.languages.includes('德魯伊語'));assert.equal(state.slots.length,2);

 await setup('遊俠',2);
 state=await page.evaluate(()=>({keys:languageSummary().slots.map(x=>x.k),rare:[...document.querySelector('[data-language="ranger1"]').options].map(x=>x.value)}));
 assert.deepEqual(state.keys,['base1','base2','ranger1','ranger2']);assert(state.rare.includes('地底通用語'));

 await page.evaluate(()=>{S.ruleset='2014';syncRulesetUI();S.cls=CLASSES.find(x=>x.n==='戰士');S.level=1;S.classLevels={戰士:1};S.bg=BACKGROUNDS_2014.find(x=>x.n==='侍僧');S.sp=SPECIES_2014.find(x=>x.n==='人類');S.bgChoices14={};S.languageChoices={};S.languageLocks={};document.getElementById('fName').value='2014語言測試';go(4);update();renderLanguages()});
 state=await page.evaluate(()=>({keys:languageSummary().slots.map(x=>x.k),missing:languageSummary().missing.length}));
 assert.deepEqual(state.keys,['race1','lang1','lang2']);assert.equal(state.missing,3);
 await page.selectOption('[data-language="race1"]','矮人語');await page.selectOption('[data-language="lang1"]','精靈語');await page.selectOption('[data-language="lang2"]','龍語');
 state=await page.evaluate(()=>({summary:languageSummary(),bg:{...S.bgChoices14}}));assert.deepEqual(state.summary.languages,['通用語','矮人語','精靈語','龍語']);assert.deepEqual(state.bg,{lang1:'精靈語',lang2:'龍語'});

 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({fighter:'PASS',rogue:'PASS',druid:'PASS',ranger:'PASS',legacy2014:'PASS'}));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});