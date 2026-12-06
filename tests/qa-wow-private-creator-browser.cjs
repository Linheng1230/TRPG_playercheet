'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.QA_URL||'http://127.0.0.1:18766/index.html';
async function finishWowTestEntry(page){
 await page.waitForTimeout(350);
 if(await page.locator('#firstVisitModal.open').count())
   await page.locator('#firstVisitExpert').click();
 if(await page.locator('#rulesetModal.open').count()){
   if(await page.evaluate(()=>S.ruleset)==='2024')
     await page.locator('#closeRuleset').click();
   else await page.locator('#rulesetModal.open [data-ruleset="2024"]').click();
 }
 await page.waitForFunction(()=>!document.querySelector('#firstVisitModal.open,#rulesetModal.open'));
}

(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(url+'?view=creator&wow-private=1',{waitUntil:'domcontentloaded'});
  await finishWowTestEntry(page);
  await page.waitForFunction(()=>window.WowDlcPublicMetadata?.classes?.length===13&&window.WowDlcPublicMetadata?.specializations?.length===40);
  await page.evaluate(()=>{
    const meta=window.WowDlcPublicMetadata;
    const classRows=meta.classes.map(c=>({id:c.id,coreClassId:c.coreClassId,minLevel:['death-knight','demon-hunter','evoker'].includes(c.id)?3:1,earlyStartGMOnly:['death-knight','demon-hunter'].includes(c.id)}));
    const records={},rows=[];
    for(const spec of meta.specializations){
      const id=('wowtest'+spec.id.replace(/[^a-z0-9]/gi,'')).slice(0,28).padEnd(12,'0');
      if(spec.sourceKind==='wow')records[id]={id,pack:'classes',name:'測試能力 '+spec.zh,description:'PRIVATE_TEST_DESCRIPTION '+spec.id,sourceSha:'a'.repeat(64),translationSha:'b'.repeat(64)};
      for(const level of [1,2,3])rows.push({classId:spec.classId,specializationId:spec.id,level,eligibility:'BASE_LEVEL_OK',subclassAvailable:level===3,grantItemIds:spec.sourceKind==='wow'&&level===3?[id]:[],overrideItemIds:[],spellTableItemIds:[],spellIds:[],resourceItemIds:[],choiceItemIds:[],coreProgressionInherited:true});
    }
    const extra=[
      ['wowOverrideTest01','classes','測試覆寫','PRIVATE_TEST_OVERRIDE',{}],
      ['wowSpellTest00001','spells','測試法術','PRIVATE_TEST_SPELL',{}],
      ['wowResourceTest01','classes','測試資源','PRIVATE_TEST_RESOURCE',{uses:{max:2,recovery:[{period:'lr'}]}}],
      ['wowChoiceTest001','classes','測試選項','PRIVATE_TEST_CHOICE',{}],
    ];
    for(const [id,pack,name,description,mechanics] of extra)
      records[id]={id,pack,name,description,mechanics,sourceSha:'a'.repeat(64),translationSha:'b'.repeat(64)};
    const monk3=rows.find(r=>r.specializationId==='monk.brewmaster'&&r.level===3);
    monk3.overrideItemIds=['wowOverrideTest01'];
    monk3.spellIds=['wowSpellTest00001'];
    monk3.resourceItemIds=['wowResourceTest01'];
    monk3.choiceItemIds=['wowChoiceTest001'];
    const provider={ok:true,campaignId:'campaign_test',revision:1,manifestSha:'m'.repeat(64),contentBundleSha:'c'.repeat(64),sourceSnapshotSha:'s'.repeat(64),
      manifest:{schemaVersion:1,dlcId:'wow-2026',classes:classRows,specializations:meta.specializations,progressionRows:rows,records:Object.fromEntries(Object.entries(records).map(([id,r])=>[id,{pack:r.pack,sourceSha:r.sourceSha,translationSha:r.translationSha}]))},
      contentBundle:{schemaVersion:1,records}};
    Object.defineProperty(window,'WowPrivateRulesProvider',{value:provider,configurable:true});
    window.dispatchEvent(new Event('wow-private-provider-ready'));
  });
  await page.waitForFunction(()=>window.WowPrivateCreatorProjection?.ok===true);
  assert.equal(await page.locator("#rulesetModal").evaluate(el=>el.classList.contains("open")),false,"私人 WoW provider 啟用後規則選擇 modal 必須關閉");
  await page.waitForFunction(()=>document.querySelectorAll('#classGrid [data-wow-class-id]').length===13);
  const cards=await page.locator('#classGrid [data-wow-class-id]').evaluateAll(xs=>xs.map(x=>({id:x.dataset.wowClassId,disabled:x.disabled,text:x.innerText.replace(/\s+/g,' ').trim()})));
  assert.equal(cards.length,13);assert.equal(cards.filter(x=>x.disabled).length,3);
  assert.deepEqual(cards.filter(x=>x.disabled).map(x=>x.id).sort(),['death-knight','demon-hunter','evoker']);
  await page.waitForFunction(()=>document.querySelectorAll('#wowHeroStartControls [data-wow-hero-start]').length===3);
  await page.locator('#wowHeroStartControls [data-wow-hero-start="death-knight"]').click();
  const heroState=await page.evaluate(()=>({wow:S.wowClassId,level:S.level,confirmed:S.classConfirmed,core:S.cls?.n}));
  assert.equal(heroState.wow,'death-knight');assert.equal(heroState.level,3);assert.equal(heroState.confirmed,true);
  await page.locator("#stepNav .nav-secondary button").filter({hasText:"升級"}).click();
  await page.locator("#lvDown").waitFor({state:"visible"});
  assert.equal(await page.locator("#lvDown").isDisabled(),true,"英雄職業不得降至官方最低等級以下");
  const belowMinimum=await page.evaluate(()=>{const save=serialize();save.level=2;save.classLevels={[S.cls.n]:2};const result=deserialize(save);return{result,level:S.level}});
  assert.equal(belowMinimum.result.ok,false,"英雄職業低等級存檔必須拒絕");assert.equal(belowMinimum.level,3);
  await page.evaluate(()=>{resetState();go(0);renderClasses();window.WowPrivateCreatorProjection?.renderClasses?.()});
  await finishWowTestEntry(page);
  await page.waitForFunction(()=>document.querySelectorAll('#classGrid [data-wow-class-id]').length===13);
  await page.locator('#classGrid [data-wow-class-id="monk"]').click();
  assert.match(await page.locator('[data-step="0"] > .class-confirm-controls').innerText(),/武僧|Monk/);
  await page.locator('[data-step="0"] > .class-confirm-controls button').click();
  const classState=await page.evaluate(()=>({core:S.cls?.n,wow:S.wowClassId,confirmed:S.classConfirmed}));
  assert.equal(classState.wow,'monk');assert.equal(classState.confirmed,true);
  await page.locator("#stepNav .nav-secondary button").filter({hasText:"升級"}).click();
  await page.locator("#lvUp").waitFor({state:"visible"});
  assert.equal(await page.evaluate(()=>S.level),1);
  await page.locator("#lvUp").click();assert.equal(await page.evaluate(()=>S.level),2);
  assert.equal(await page.locator("#subGrid [data-sub]").count(),0,"Lv2 不得確認專精");
  await page.locator("#lvUp").click();assert.equal(await page.evaluate(()=>S.level),3);
  await page.waitForFunction(()=>document.querySelectorAll('#subGrid [data-sub]').length===3);
  assert.equal(await page.locator('#wowPrivateProjection').count(),0,'專精確認前不可投影酒仙專屬內容');
  const subs=await page.locator('#subGrid [data-sub]').evaluateAll(xs=>xs.map(x=>x.innerText.replace(/\s+/g,' ').trim()));
  assert.ok(subs.some(x=>/酒仙|Brewmaster/.test(x)));assert.ok(subs.some(x=>/織霧|Mistweaver/.test(x)));assert.ok(subs.some(x=>/御風|Windwalker/.test(x)));
  await page.locator('#subGrid [data-sub]').filter({hasText:'酒仙'}).click();
  await page.locator('#subclassPreview').waitFor({state:'visible'});
  // CreatorUX relocates the canonical preview out of #subComparisonPreview.
  await page.locator('#subclassPreview .subclass-feature-body').filter({hasText:'PRIVATE_TEST_DESCRIPTION'}).waitFor({state:'visible'});
  await page.locator('#confirmSubclass').click();
  await page.evaluate(()=>window.WowPrivateCreatorProjection?.renderLevel?.());
  await page.waitForFunction(()=>document.querySelector('#wowPrivateProjection')?.textContent?.includes('PRIVATE_TEST_OVERRIDE'));
  for(const [kind,description] of [['WoW 覆寫','PRIVATE_TEST_OVERRIDE'],['職業資源','PRIVATE_TEST_RESOURCE'],['職業選項','PRIVATE_TEST_CHOICE']]){
    const card=page.locator('#wowPrivateProjection [data-wow-private-kind="'+kind+'"]').filter({hasText:description});
    await card.locator('summary').click();
    await card.locator('.subclass-feature-body').filter({hasText:description}).waitFor({state:'visible'});
  }
  await page.locator("#stepNav .nav-secondary button").filter({hasText:"法術"}).click();
  await page.locator('[data-step="6"].active').waitFor({state:"visible"});
  await page.waitForFunction(()=>document.querySelector('#wowPrivateSpellProjection')?.textContent?.includes('PRIVATE_TEST_SPELL'));
  assert.equal(await page.locator('#wowPrivateSpellProjection [data-wow-private-spell="wowSpellTest00001"]').count(),1);
  const resourceProjection=await page.evaluate(async()=>{
    const mod=await import('./assets/wow-private-creator-projection.mjs');
    return mod.numericWowPrivateResources(window.WowPrivateRulesProvider,S).map(x=>({key:x.key,max:x.max,rest:x.rest}));
  });
  assert.deepEqual(resourceProjection,[{key:'wow:wowResourceTest01',max:2,rest:'long'}]);
  const saved=await page.evaluate(()=>serialize());
  assert.equal(saved.dlcId,'wow-2026');assert.equal(saved.wowClassId,'monk');assert.equal(saved.wowSpecializationId,'monk.brewmaster');
  assert.deepEqual(Object.keys(saved.wowProvider).sort(),['campaignId','contentBundleSha','manifestSha','revision','sourceSnapshotSha']);
  const restore=await page.evaluate(save=>{resetState();const result=deserialize(save);return{result,state:{core:S.cls?.n,wowClassId:S.wowClassId,wowSpecializationId:S.wowSpecializationId,sub:S.sub,confirmed:S.subConfirmed}}},saved);
  assert.equal(restore.result.ok,true);assert.equal(restore.state.wowClassId,'monk');assert.equal(restore.state.wowSpecializationId,'monk.brewmaster');assert.equal(restore.state.confirmed,true);
  const denied=await page.evaluate(save=>{const bad=structuredClone(save);bad.wowProvider.manifestSha='tampered';return deserialize(bad)},saved);
  assert.equal(denied.ok,false);
  assert.deepEqual(errors,[]);
  await page.close();

  const normal=await browser.newPage({viewport:{width:390,height:844}});
  await normal.goto(url+'?view=creator',{waitUntil:'domcontentloaded'});
  await normal.waitForFunction(()=>document.querySelectorAll('#classGrid .pick-card').length>=12);
  assert.equal(await normal.locator('#classGrid [data-wow-class-id]').count(),0);
  assert.equal(await normal.locator('#classGrid [data-class-name]').count(),12);
  await normal.close();
  console.log(JSON.stringify({status:'WOW_PRIVATE_CREATOR_LV1_3_PROJECTION_ROUNDTRIP_PASS',officialClasses:13,lockedMinLevel3:3,heroLv3Start:true,monkSpecializations:3,privatePreview:true,overrideProjection:true,spellProjection:true,numericResourceProjection:true,choiceProjection:true,preSpecLeakBlocked:true,saveRoundtrip:true,tamperDenied:true,ordinary2024Unchanged:true,pageErrors:0}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
