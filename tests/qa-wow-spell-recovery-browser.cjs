'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.QA_URL||'http://127.0.0.1:18766/index.html';
const spell="wowsplShadowWord";
function fixture(meta){
 const pins={wowclcShadowSpel:["bfd153eaa7cd5c1318b0c0c88231aec047ca4f02e6f2d3a7212e4598f341ce8f","c970d4489c83909d5bf3768ad578055201b5b6128de18ac55799785baa7d025d"],wowclcDiscipSpel:["068c126542b3b0bbe07f7d3599c5ca649ab90add5483543f8d55fb121408d203","f7da3894c366b7099495a12519890614e973562752cbde3a168a26268a6cbb24"],wowsplShadowWord:["d1c11cdba801cf601521da0a49e97b568d85d3eda037c806c4079eeb10f5d019","126baa1aef5517fd873fc4b0f94892620e889c0e60704aefd7d697af4384ebed"]};
 const records=Object.fromEntries(Object.entries(pins).map(([id,[sourceSha,translationSha]])=>[id,{id,pack:id.startsWith("wowclc")?"classes":"spells",sourceSha,translationSha,semantic:"PASS",mechanics:"PASS",nativeMapping:"PASS"}]));
 const bundle=structuredClone(records);
 const specs=[["priest.shadow","wowclcShadowSpel",["phbsplCrownofMad","phbsplDissonantW","phbsplMindSpike0"],["wowsplShadowWord"]],["priest.discipline","wowclcDiscipSpel",["phbsplArcaneVigo","phbsplGuidingBol","phbsplMagicWeapo","phbsplShieldofFa"],[]]];
 const rows=[];
 for(const s of meta.specializations) for(let level=1;level<=3;level++) rows.push({classId:s.classId,specializationId:s.id,level,eligibility:'BASE_LEVEL_OK',subclassAvailable:level===3,grantItemIds:[],overrideItemIds:[],spellTableItemIds:[],spellIds:[],resourceItemIds:[],choiceItemIds:[],coreProgressionInherited:true});
 for(const [spec,table,core,privateIds] of specs){
   bundle[table].name="SYNTHETIC_RULE_FIXTURE";
   bundle[table].description="Synthetic table.";
   bundle[table].mechanics={advancement:{x:{_id:"MFJrYbkyavjm7NkA",type:"ItemGrant",level:3,configuration:{optional:false,spell:{method:"spell",prepared:2,uses:{max:"",per:"",requireSlot:false}},items:[...core.map(id=>({uuid:"Compendium.dnd-players-handbook.spells.Item."+id,optional:false})),...privateIds.map(id=>({uuid:"Compendium.dnd-world-warcraft.spells.Item."+id,optional:false}))]}}}};
   Object.assign(rows.find(r=>r.specializationId===spec&&r.level===3),{grantItemIds:[table],spellTableItemIds:[table],spellIds:privateIds});
 }
 Object.assign(bundle.wowsplShadowWord,{name:"SYNTHETIC_SPELL",description:"SYNTHETIC_PRIVATE_SPELL_FIXTURE",mechanics:{identifier:"shadow-word-pain",level:1,method:"spell",school:"nec",properties:["vocal"]}});
 return {ok:true,campaignId:'synthetic',revision:1,manifestSha:'m'.repeat(64),contentBundleSha:'c'.repeat(64),sourceSnapshotSha:'s'.repeat(64),manifest:{schemaVersion:1,dlcId:'wow-2026',classes:meta.classes.map(c=>({id:c.id,coreClassId:c.coreClassId,minLevel:1})),specializations:meta.specializations,progressionRows:rows,records},contentBundle:{schemaVersion:1,records:bundle}};
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:18766')?r.continue():r.abort());
 await page.goto(url+'?view=creator&wow-private=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.WowDlcPublicMetadata?.spells?.length===30);
 await page.evaluate(()=>{S.ruleset='2024';go(9);renderSpellRefList()});
 assert.equal(await page.locator('[id^="sref-wow:"]').count(),30);
 const labels=await page.locator('[id^="sref-wow:"] .sr-sub').allTextContents();assert.ok(labels.every(t=>t.startsWith('WoW 擴充 · ')));
 assert.equal(await page.locator('[id^="sref-wow:"] .sr-rule-content').filter({hasText:'僅名稱預覽'}).count(),30);
 const meta=await page.evaluate(()=>window.WowDlcPublicMetadata);
 await page.evaluate(p=>{Object.defineProperty(window,'WowPrivateRulesProvider',{value:p,configurable:true});window.dispatchEvent(new Event('wow-private-provider-ready'));},fixture(meta));
 await page.waitForFunction(()=>window.WowPrivateCreatorProjection?.ok===true);
 await page.evaluate(()=>{go(9);renderSpellRefList()});
 assert.equal(await page.locator('[id^="sref-wow:"] .sr-rule-content').filter({hasText:'僅名稱預覽'}).count(),29);
 assert.equal(await page.locator('[id="sref-wow:wowsplShadowWord"] .sr-rule-content').textContent(),"SYNTHETIC_PRIVATE_SPELL_FIXTURE");
 const result=await page.evaluate(()=>{
   S.ruleset='2024';S.wowClassId='priest';S.classConfirmed=true;S.level=3;S.subConfirmed=true;S.wowSpecializationId='priest.shadow';let core=alwaysPrepared(),native=wowFixedSpellGrants5R();
   S.subConfirmed=false;const pre=[alwaysPrepared().length,wowFixedSpellGrants5R().length];S.subConfirmed=true;S.wowSpecializationId='priest.discipline';let discipline=alwaysPrepared(),disciplineNative=wowFixedSpellGrants5R();
   S.wowSpecializationId='priest.shadow';S.level=2;let low=[alwaysPrepared().length,wowFixedSpellGrants5R().length];S.level=3;
   return {core:core.map(x=>({name:x.n,free:x.countsAgainstPreparation})),native:native.map(x=>({id:x.wowPrivateId,free:x.countsAgainstPreparation})),pre,discipline:discipline.map(x=>({name:x.n,free:x.countsAgainstPreparation})),disciplineNative:disciplineNative.length,low};
 });
 assert.equal(result.core.length,3); assert.equal(result.native.length,1);assert.equal(result.native[0].id,spell);assert.ok(result.core.every(x=>x.free===false));
 assert.equal(result.discipline.length,4);assert.equal(result.disciplineNative,0);assert.deepEqual(result.pre,[0,0]);assert.deepEqual(result.low,[0,0]);
 await page.evaluate(()=>{window.WowPrivateRulesProvider.manifest.records.wowsplShadowWord.semantic='PENDING';renderSpellRefList()});
 assert.equal(await page.locator('[id^="sref-wow:"] .sr-rule-content').filter({hasText:'僅名稱預覽'}).count(),30);
 assert.equal(await page.evaluate(()=>wowFixedSpellGrants5R().length),0);
 await page.evaluate(()=>{S.ruleset='2014';renderSpellRefList()});assert.equal(await page.locator('[id^="sref-wow:"]').count(),0);
 const normal=await browser.newPage({viewport:{width,height:900}});await normal.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:18766')?r.continue():r.abort());
 await normal.goto(url+'?view=creator');await normal.waitForFunction(()=>typeof renderSpellRefList==='function');
 await normal.evaluate(()=>{S.ruleset='2024';go(9);renderSpellRefList()});assert.equal(await normal.locator('[id^="sref-wow:"]').count(),0);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({width,status:'PASS',publicNames:30,providerFallback:30,...result,pageErrors:errors.length}));await page.close();await normal.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
