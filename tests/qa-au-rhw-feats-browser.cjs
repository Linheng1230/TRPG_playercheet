const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
 try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(process.env.QA_URL||'http://127.0.0.1:18769/index.html',{waitUntil:'networkidle'});
  if(await page.locator('#firstVisitModal.open').count())await page.locator('#firstVisitExpert').click();
  if(await page.locator('#closeRuleset').isVisible())await page.locator('#closeRuleset').click();
  const ref=await page.evaluate(()=>{
   S.ruleset='2024';syncRulesetUI();go(12);refTab='gfeat';Object.assign(gfeatRefFilter,{q:'',category:'all',purpose:'all',source:'all',edition:'official'});gfeatRefFilter.abilities.clear();renderRef();
   return {battleLoaded:SPELLS.some(sp=>sp.identifier==="exp-au-battle-familiar"&&sp.lv===2&&sp.source==="AU"),total:document.querySelectorAll('tr[data-gfeat-id]').length,au:document.querySelectorAll('tr[data-feat-source-key="au"]').length,rhw:document.querySelectorAll('tr[data-feat-source-key="rthw"]').length,hold:document.querySelectorAll('tr[data-feat-source-key="au"] [data-expansion-hold]').length,source:document.querySelector('[data-feat-source="au-2026/arcane-artist"]').innerText,overflow:document.body.scrollWidth-innerWidth}
  });
  assert.equal(ref.total,152);assert.equal(ref.au,25);assert.equal(ref.rhw,2);assert.equal(ref.hold,ref.battleLoaded?0:1);assert.match(ref.source,/Arcana Unleashed/);assert.ok(ref.overflow<=2,JSON.stringify(ref));
  await page.locator('[data-gf-source="au"]').click();assert.equal(await page.locator('tr[data-gfeat-id]').count(),25);
  if(ref.battleLoaded)assert.equal(await page.locator('[data-gfeat-id="au-2026/warlike-familiar"] [data-expansion-blocked]').count(),0);else assert.ok(await page.locator('[data-gfeat-id="au-2026/warlike-familiar"] [data-expansion-blocked]').isVisible());
  await page.evaluate(()=>{S.ruleset='2024';S.cls=CLASSES.find(c=>c.n==='戰士');S.level=1;S.classLevels={'戰士':1};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.bgConfirmed=true;S.sp=null;S.spConfirmed=false;S.skillsConfirmed=false;S.speciesChoicesConfirmed=false;S.spChoices={};S.base={str:15,dex:12,con:14,int:10,wis:13,cha:8};S.bonus={b2:'str',b1:'con',c1:'',c2:'',c3:''};go(1);renderOrigin();});
  await page.locator('#spGrid .pick-card').filter({hasText:'人類'}).first().click();
  await page.locator('[data-spch="sizeChoice"]').selectOption('中型');
  await page.locator('[data-spch="hSkill"]').selectOption('察覺');
  const opt=page.locator('[data-spch="hFeat"]');assert.equal(await opt.locator('option[value="奧術藝術家"]').count(),1);
  assert.match(await opt.locator('option[value="奧術藝術家"]').innerText(),/AU/);
  assert.equal(await opt.locator('option[value="奧術送葬者"]').count(),1);
  await opt.selectOption('奧術藝術家');
  assert.equal(await page.locator('[data-confirm-species-choices]').isEnabled(),false);
  await page.locator('[data-originpick="human"][data-value="感知"]').click();
  await page.locator('[data-confirm-species-choices]').click();
  await page.locator('.confirm-sp button.btn-next').click();
  const result=await page.evaluate(()=>{
   const grants=featGrantedSpells({keepDistinctSources:true}),r=playStatusFeatResources(),saved=serialize(),restored=deserialize(JSON.parse(JSON.stringify(saved)));
   return {grant:grants.find(g=>g.src.includes('奧術藝術家')),resource:r.find(x=>x.label.includes('激勵魔法')),choices:S.originFeatChoices.human,restored:restored.ok,tool:proficiencySummary14().tools,feat:playStatusSelectedFeats().find(x=>x.name==='奧術藝術家')};
  });
  assert.ok(result.grant,JSON.stringify(result));assert.match(result.grant.note,/施法屬性：感知/);assert.equal(result.resource.max,1);assert.equal(result.resource.rest,'long');assert.equal(result.restored,true);assert.deepEqual(result.choices.picks,['感知']);assert.doesNotMatch(result.tool,/感知/);assert.ok(result.feat);
  const speed=await page.evaluate(()=>{S.spChoices.hFeat='變形者解剖學';delete S.originFeatChoices.human;return speedInfo().total});
  assert.equal(speed,35);
  const blocked=await page.evaluate(()=>{S.ruleset='2014';return originFeatOptions().includes('奧術藝術家')});assert.equal(blocked,false);
  assert.deepEqual(errors,[]);console.log('PASS',width,JSON.stringify({ref,grant:result.grant.n,resource:result.resource.max,speed}));
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
