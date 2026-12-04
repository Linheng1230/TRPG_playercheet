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


async function installSyntheticProvider(page){
  await page.waitForFunction(()=>window.WowDlcPublicMetadata?.classes?.length===13&&window.WowDlcPublicMetadata?.specializations?.length===40);
  await page.evaluate(()=>{
    const meta=window.WowDlcPublicMetadata;
    const classRows=meta.classes.map(c=>({
      id:c.id,coreClassId:c.coreClassId,
      minLevel:['death-knight','demon-hunter','evoker'].includes(c.id)?3:1,
      earlyStartGMOnly:['death-knight','demon-hunter'].includes(c.id),
    }));
    const records={},progressionRows=[];
    for(const spec of meta.specializations){
      const id=('wowmatrix'+spec.id.replace(/[^a-z0-9]/gi,'')).slice(0,28).padEnd(12,'0');
      if(spec.sourceKind==='wow')records[id]={
        id,pack:'classes',name:'矩陣能力 '+spec.zh,
        description:'PRIVATE_MATRIX_DESCRIPTION '+spec.id,
        sourceSha:'a'.repeat(64),translationSha:'b'.repeat(64),mechanics:{},
      };
      for(const level of [1,2,3])progressionRows.push({
        classId:spec.classId,specializationId:spec.id,level,
        eligibility:'BASE_LEVEL_OK',subclassAvailable:level===3,
        grantItemIds:spec.sourceKind==='wow'&&level===3?[id]:[],
        overrideItemIds:[],spellTableItemIds:[],spellIds:[],
        resourceItemIds:[],choiceItemIds:[],coreProgressionInherited:true,
      });
    }
    const provider={
      ok:true,campaignId:'campaign_matrix',revision:1,
      manifestSha:'m'.repeat(64),contentBundleSha:'c'.repeat(64),sourceSnapshotSha:'s'.repeat(64),
      manifest:{
        schemaVersion:1,dlcId:'wow-2026',classes:classRows,
        specializations:meta.specializations,progressionRows,
        records:Object.fromEntries(Object.entries(records).map(([id,r])=>[
          id,{pack:r.pack,sourceSha:r.sourceSha,translationSha:r.translationSha}
        ])),
      },
      contentBundle:{schemaVersion:1,records},
    };
    Object.defineProperty(window,'WowPrivateRulesProvider',{value:provider,configurable:true});
    window.dispatchEvent(new Event('wow-private-provider-ready'));
  });
  await page.waitForFunction(()=>window.WowPrivateCreatorProjection?.ok===true);
  await page.waitForFunction(()=>document.querySelectorAll('#classGrid [data-wow-class-id]').length===13);
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(url+'?view=creator&wow-private=1',{waitUntil:'domcontentloaded'});
  await finishWowTestEntry(page);
  await installSyntheticProvider(page);
  assert.equal(await page.locator('#rulesetModal').evaluate(el=>el.classList.contains('open')),false);
  const meta=await page.evaluate(()=>({
    classes:window.WowDlcPublicMetadata.classes.map(x=>x.id),
    specs:window.WowDlcPublicMetadata.specializations.map(x=>({id:x.id,classId:x.classId})),
  }));
  const hero=new Set(['death-knight','demon-hunter','evoker']);
  const results=[];
  for(const classId of meta.classes){
    await page.evaluate(()=>{
      resetState();S.ruleset='2024';syncRulesetUI();go(0);renderClasses();
      window.WowPrivateCreatorProjection?.renderClasses?.();
    });
    await finishWowTestEntry(page);
    await page.waitForFunction(()=>document.querySelectorAll('#classGrid [data-wow-class-id]').length===13);
    if(hero.has(classId)){
      await page.waitForFunction(id=>!!document.querySelector('#wowHeroStartControls [data-wow-hero-start="'+CSS.escape(id)+'"]'),classId);
      await page.locator('#wowHeroStartControls [data-wow-hero-start="'+classId+'"]').click();
    }else{
      await page.locator('#classGrid [data-wow-class-id="'+classId+'"]').click();
      await page.locator('[data-step="0"] > .class-confirm-controls button').click();
    }
    const classState=await page.evaluate(()=>({wowClassId:S.wowClassId,level:S.level,confirmed:S.classConfirmed,core:S.cls?.n}));
    assert.equal(classState.wowClassId,classId,classId+' class identity');
    assert.equal(classState.confirmed,true,classId+' confirmation');
    if(hero.has(classId))assert.equal(classState.level,3,classId+' hero minimum start');
    await page.locator("#stepNav .nav-secondary button").filter({hasText:"升級"}).click();
    await page.locator("#lvUp").waitFor({state:"visible"});
    if(hero.has(classId)){
      assert.equal(await page.locator("#lvDown").isDisabled(),true,classId+" minimum floor");
    }else{
      assert.equal(await page.evaluate(()=>S.level),1);
      await page.locator("#lvUp").click();assert.equal(await page.evaluate(()=>S.level),2);
      assert.equal(await page.locator("#subGrid [data-sub]").count(),0,classId+" Lv2 no subclass");
      await page.locator("#lvUp").click();assert.equal(await page.evaluate(()=>S.level),3);
    }
    const expected=meta.specs.filter(x=>x.classId===classId).map(x=>x.id);
    await page.waitForFunction(count=>document.querySelectorAll('#subGrid [data-sub]').length===count,expected.length);
    const actual=await page.evaluate(()=>prog().subs.map(x=>x.wowSpecializationId));
    assert.deepEqual(actual,expected,classId+' specialization order/identity');
    assert.equal(await page.locator('#subGrid [data-sub]').count(),expected.length,classId+' specialization UI count');
    const confirmed=[];
    for(const [index,specId] of expected.entries()){
      if(index>0){
        await page.evaluate(()=>go(5));
        await page.locator('[data-creator-unlock="sub"]').click();
        const unlocked=await page.evaluate(()=>({id:S.wowSpecializationId,sub:S.sub,confirmed:S.subConfirmed,saved:serialize().wowSpecializationId}));
        assert.deepEqual(unlocked,{id:null,sub:null,confirmed:false,saved:null},specId+" unlock clears old identity");
      }
      await page.locator('#subGrid [data-sub]').nth(index).click();
      await page.locator('#confirmSubclass').click();
      const saved=await page.evaluate(()=>serialize());
      assert.equal(saved.wowClassId,classId,specId+' serialized class');
      assert.equal(saved.wowSpecializationId,specId,specId+' serialized specialization');
      const restored=await page.evaluate(save=>{
        resetState();const verdict=deserialize(save);
        return {verdict,state:{wowClassId:S.wowClassId,wowSpecializationId:S.wowSpecializationId,subConfirmed:S.subConfirmed}};
      },saved);
      assert.equal(restored.verdict.ok,true,specId+' deserialize');
      assert.equal(restored.state.wowClassId,classId,specId+' restored class');
      assert.equal(restored.state.wowSpecializationId,specId,specId+' restored specialization');
      assert.equal(restored.state.subConfirmed,true,specId+' restored specialization confirmation');
      const consumer=await page.evaluate(()=>{
        const meta=wowSpecMeta5R(S.wowSpecializationId),cls=wowClassMeta5R(S.wowClassId);
        const expected=meta.sourceKind==="core"?NAMES5R.subclasses?.[cls.coreClassId[0].toUpperCase()+cls.coreClassId.slice(1)+"|"+meta.coreSubclassName]||"":null;
        const core=activeCoreSubclass2024();
        return {expected,actual:core?displayName5R("subclasses",core.n,S.cls.n):null,modifier:modifierSubclass(S.cls.n),coreName:core?.n||"",selected:activeSubclassRecord2024()?.wowSpecializationId};
      });
      assert.equal(consumer.selected,specId,specId+" active consumer identity");
      assert.equal(consumer.actual,consumer.expected,specId+" canonical subclass mapping");
      assert.equal(consumer.modifier,consumer.coreName,specId+" modifier consumer");
      confirmed.push(specId);
    }
    results.push({classId,specCount:expected.length,confirmed,hero:hero.has(classId)});
  }
  assert.equal(results.length,13);
  assert.equal(results.reduce((n,x)=>n+x.specCount,0),40);
  assert.equal(results.filter(x=>x.hero).length,3);
  assert.equal(new Set(results.flatMap(x=>x.confirmed)).size,40);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({status:'WOW_PRIVATE_CREATOR_13_CLASS_40_SPEC_BROWSER_MATRIX_PASS',classes:13,specializations:40,heroClasses:3,roundtrips:40,pageErrors:0,results}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
