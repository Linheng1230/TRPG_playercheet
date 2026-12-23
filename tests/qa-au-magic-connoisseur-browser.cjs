const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844}}),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(process.env.QA_URL||'http://127.0.0.1:18769/index.html',{waitUntil:'networkidle'});
 if(await p.locator('#firstVisitModal.open').count())await p.locator('#firstVisitExpert').click();
 if(await p.locator('#closeRuleset').isVisible())await p.locator('#closeRuleset').click();
 await p.evaluate(()=>{S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='戰士');S.level=4;S.classLevels={'戰士':4};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.sp=SPECIES_2024.find(s=>s.n==='人類');S.spChoices={hFeat:'法術新手(法師)',hSkill:'察覺',sizeChoice:'中型'};S.featSpells={oghu:{ab:'感知',c1:'火焰箭',c2:'魔法伎倆',s1:'護盾術'}};S.base={str:15,dex:12,con:14,int:10,wis:13,cha:8};S.bonus={b2:'str',b1:'con',c1:'',c2:'',c3:''};S.asi={};S.sub=0;go(5)});
 await p.locator('[data-feat-browse="4"]').click();await p.locator('[data-gf-source="au"]').click();
 const entry=p.locator('[data-gfeat-id="au-2026/magic-connoisseur"] [data-feat-import]');assert.equal(await entry.count(),1);await entry.click();const slot=p.locator('[data-asilv="4"]');
 await slot.locator('[data-role="featAb"]').selectOption('int');assert.equal(await p.evaluate(()=>featExtraReady2024(S.asi[4])),false);assert.equal(await p.evaluate(()=>playStatusFeatResources().filter(x=>x.label.includes('魔法行家')).length),0);await slot.locator('[data-role="featMiSource"]').selectOption('oghu');await slot.locator('[data-role="featMiSpell1"]').selectOption('魔法飛彈');await slot.locator('[data-role="featMiSpell2"]').selectOption('迷蹤步');await slot.locator('[data-confirm-feat="4"]').click();
 const r=await p.evaluate(()=>{const row=featGrantedSpells({keepDistinctSources:true}).filter(x=>x.src.includes('魔法行家'));const resources=playStatusFeatResources().filter(x=>x.label.includes('魔法行家'));const snap=JSON.parse(JSON.stringify(serialize())),rest=deserialize(snap);return {row,resources,ok:rest.ok,v:S.asi[4],locked:featIsConfirmed('戰士',4)}});
 assert.equal(r.row.length,2);assert.ok(r.row.every(x=>x.mode==='prepared'&&x.note.includes('感知')));assert.equal(r.resources.length,2);assert.ok(r.resources.every(x=>x.max===1));assert.deepEqual(r.resources.map(x=>decodeURIComponent(x.k).split('|').at(-1)).sort(),['magic-connoisseur-1','magic-connoisseur-2']);assert.equal(r.ok,true);assert.equal(r.locked,true);
 await p.evaluate(()=>{S.level=5;S.classLevels={'戰士':5};go(5)});
 await slot.locator('[data-role="featMiSpell1"]').selectOption('燃燒之手');
 assert.equal(await slot.locator('[data-role="featMiSpell2"]').isEnabled(),false);
 assert.equal(await p.evaluate(()=>S.asi[4].featMiChangedAt),5);
 const revoked=await p.evaluate(()=>{S.spChoices.hFeat='警覺';return {grants:featGrantedSpells({keepDistinctSources:true}).filter(x=>x.src.includes('魔法行家')).length,resources:playStatusFeatResources().filter(x=>x.label.includes('魔法行家')).length}});assert.deepEqual(revoked,{grants:0,resources:0});assert.deepEqual(errs,[]);console.log('PASS',width,'Magic Connoisseur actual source + 1st/2nd ring, source ability, independent uses, JSON, one swap per earned level');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
