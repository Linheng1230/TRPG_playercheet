const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.QA_URL||'http://127.0.0.1:8119/index.html';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,headless:true});
 try{
 for(const width of (process.env.QA_WIDTH?[Number(process.env.QA_WIDTH)]:[320,390,1440])){
 const page=await browser.newPage({viewport:{width,height:850}}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 page.setDefaultTimeout(7000); await page.goto(url);
 await page.waitForFunction(()=>typeof go==='function');
 if(await page.locator('#firstVisitModal.open').count())await page.locator('#firstVisitExpert').click();
 await page.evaluate(()=>{
 for(const id of ['rulesetModal','rosterModal'])document.getElementById(id)?.classList.remove('open');
 resetState();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(x=>x.n==='戰士'); S.classConfirmed=true;S.classLevels={'戰士':1};
 S.sp=SPECIES.find(x=>x.n==='人類');S.bg=BACKGROUNDS.find(x=>x.n==='隱士');
 for(const a of ABILITIES)S.base[a.k]=12;
 if(!saveCurrent(true))throw Error('seed save');
 });
 await page.evaluate(()=>go(11));
 const hud=page.locator('[data-5r-mobile-quick]');
 assert.equal(await hud.isVisible(),width<700);
 if(width<700){
  const fit=await hud.evaluate(e=>{
   const rect=e.getBoundingClientRect(),css=getComputedStyle(e);const parts=[...e.children].map(x=>({w:x.scrollWidth,c:x.clientWidth,y:x.getBoundingClientRect().top}));
   return {left:rect.left,right:rect.right,parts,viewport:innerWidth,pos:css.position};
  });
  assert.equal(fit.parts.length,4);assert(fit.left>=0&&fit.right<=fit.viewport+1);
  assert(fit.parts.every(p=>p.y===fit.parts[0].y&&p.w<=p.c+1));
  const expected=await page.evaluate(()=>[String(acInfo().total),String(passivePerceptionTotal())]);
  const metrics=await hud.locator('b').allTextContents();
  assert.deepEqual([metrics[0],metrics[3]],expected);
  const hp=await page.evaluate(()=>S.play.hp);
  await page.locator('.ps-run-hud [data-ps-action="damage1"]').click();
  assert.equal((await hud.locator('b').allTextContents())[1].split('/')[0],String(hp-1));
  await page.evaluate(()=>{S.ruleset="2014";syncRulesetUI();renderPlayStatusTab()});
  assert.equal(await hud.count(),0);
 }
 assert.deepEqual(errors,[]);
 console.log("PASS mobile 5R quick figures "+width);
 await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
