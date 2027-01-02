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
   return {battleLoaded:SPELLS.some(sp=>sp.identifier==="battle-familiar"&&sp.lv===2&&sp.expansion==="AU"),total:document.querySelectorAll('tr[data-gfeat-id]').length,au:document.querySelectorAll('tr[data-feat-source-key="au"]').length,rhw:document.querySelectorAll('tr[data-feat-source-key="rthw"]').length,hold:document.querySelectorAll('tr[data-feat-source-key="au"] [data-expansion-hold]').length,source:document.querySelector('[data-feat-source="au-2026/arcane-artist"]').innerText,overflow:document.body.scrollWidth-innerWidth}
  });
  assert.equal(ref.battleLoaded,true);assert.equal(ref.total,157);assert.equal(ref.au,27);assert.equal(ref.rhw,0);assert.equal(ref.hold,0);assert.match(ref.source,/Arcana Unleashed/);assert.ok(ref.overflow<=2,JSON.stringify(ref));
  await page.locator('[data-gf-source="au"]').click();assert.equal(await page.locator('tr[data-gfeat-id]').count(),27);
  assert.equal(await page.locator('[data-gfeat-id="au-2026/warlike-familiar"] [data-feat-import]').count(),1);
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
  // RHW Sharp Eye: real Human origin selection must preserve the special success-only consumption hint.
  await page.evaluate(()=>{S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='戰士');S.level=5;S.classLevels={'戰士':5};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.bgConfirmed=true;S.sp=null;S.spConfirmed=false;S.skillsConfirmed=false;S.speciesChoicesConfirmed=false;S.spChoices={};S.originFeatChoices={};go(1);renderOrigin()});
  await page.locator('#spGrid .pick-card').filter({hasText:'人類'}).first().click();await page.locator('[data-spch="sizeChoice"]').selectOption('中型');await page.locator('[data-spch="hSkill"]').selectOption('察覺');
  assert.match(await page.locator('[data-spch="hFeat"] option[value="銳眼"]').innerText(),/RHW/);await page.locator('[data-spch="hFeat"]').selectOption('銳眼');await page.locator('[data-confirm-species-choices]').click();await page.locator('.confirm-sp button.btn-next').click();
  const sharp=await page.evaluate(()=>{const first=playStatusFeatResources().find(x=>x.label.includes('銳眼'));const restored=deserialize(JSON.parse(JSON.stringify(serialize()))).ok;const name=S.spChoices.hFeat;go(11);renderPlayStatusTab();return {first,restored,name}});
  assert.equal(sharp.restored,true);assert.equal(sharp.name,'銳眼');assert.equal(sharp.first.max,3);assert.equal(sharp.first.rest,'long');assert.match(sharp.first.rule,/檢定失敗不消耗/);
  const sharpCard=page.locator('[data-ps-resource='+JSON.stringify(sharp.first.k)+']'),sharpHint=page.locator('[data-ps-res-help='+JSON.stringify(sharp.first.k)+']');assert.equal(await sharpCard.count(),1);assert.equal(await sharpHint.count(),1);
  const visible=await sharpHint.innerText();assert.match(visible,/搜索或研究/);assert.match(visible,/檢定失敗不消耗/);assert.match(visible,/成功才扣除/);assert.doesNotMatch(visible,/每次使用請手動扣除/);
  const survivor=await page.evaluate(()=>{S.spChoices.hFeat='生存者';renderPlayStatusTab();return playStatusFeatResources().find(x=>x.label.includes('鋼鐵心志'))});
  assert.equal(survivor.max,1);assert.equal(survivor.rest,'long');assert.doesNotMatch(survivor.effect,/成功才扣除/);
  console.log('SHARP_EYE_HINT_REGRESSION_PASS',width);
  const blocked=await page.evaluate(()=>{S.ruleset='2014';return originFeatOptions().includes('奧術藝術家')});assert.equal(blocked,false);
  assert.deepEqual(errors,[]);console.log('PASS',width,JSON.stringify({ref,grant:result.grant.n,resource:result.resource.max,speed}));
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
