const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.QA_BASE||'http://127.0.0.1:18772/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,headless:true});
 try{
 for(const width of [320,390,1440]){
 const ctx=await browser.newContext({viewport:{width,height:900}});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 page.setDefaultTimeout(8000);
 // 1) Homepage -> 2024 creator entry (one primary action per path).
 await page.goto(base+'home.html');
 const entry=page.locator('a[href*="guide=start"]').first();
 await entry.click();
 await page.waitForFunction(()=>typeof go==='function'&&typeof saveCurrent==='function');
 if(await page.locator('#firstVisitModal.open').count())await page.locator('#firstVisitExpert').click();
 // 2) Build a minimal real 2024 character and save it.
 const saved=await page.evaluate(()=>{
  for(const id of ['rulesetModal','rosterModal'])document.getElementById(id)?.classList.remove('open');
  resetState();S.ruleset='2024';syncRulesetUI();
  S.cls=CLASSES.find(x=>x.n==='戰士');S.classConfirmed=true;S.classLevels={'戰士':1};S.level=1;
  S.sp=SPECIES.find(x=>x.n==='人類');S.bg=BACKGROUNDS.find(x=>x.n==='隱士');
  Object.assign(S.base,{str:16,dex:14,con:14,int:10,wis:12,cha:10});
  S.skills=new Set(['運動','察覺']);
  document.getElementById('fName').value='關鍵路徑測試角';
  if(!saveCurrent(true))throw Error('save failed');
  return {id:S.id,name:document.getElementById('fName').value};
 });
 assert(saved.id,'saved character has an id');
 // 3) Reload: same character id must come back from storage.
 await page.reload();
 await page.waitForFunction(()=>typeof S!=='undefined'&&S.id);
 if(await page.locator('#firstVisitModal.open').count())await page.locator('#firstVisitExpert').click();
 const reloaded=await page.evaluate(()=>({id:S.id,name:document.getElementById('fName').value,ruleset:S.ruleset}));
 assert.equal(reloaded.id,saved.id,'reload keeps same character id');
 assert.equal(reloaded.name,saved.name);
 assert.equal(reloaded.ruleset,'2024');
 // 4) First roll with the same character: Athletics +5 = STR +3 + proficiency +2.
 await page.evaluate(()=>go(11));
 await page.locator('#psSkills > summary').click();
 const athletics=page.locator('[data-ps-skill-key="運動"]');
 const rollBtn=athletics.locator('button[data-sd-expr]');
 assert.equal((await rollBtn.textContent()).trim(),'+5');
 await rollBtn.click();
 await page.waitForFunction(()=>document.querySelector('#sharedDiceDock .sd-result, .sd-result')?.textContent.trim().length>0).catch(()=>{});
 const dock=await page.evaluate(()=>document.querySelector('#sharedDiceDock')?.textContent.replace(/\s+/g,' ')||'');
 assert(/運動/.test(dock),'first roll is labelled 運動: '+dock);
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 assert(overflow<=1,'overflow '+overflow+' at '+width);
 assert.deepEqual(errors,[]);
 console.log('PASS creator critical path home->2024->save->reload same id->first roll '+width);
 await ctx.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
