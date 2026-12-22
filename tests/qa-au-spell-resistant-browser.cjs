const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844}}),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(process.env.QA_URL||'http://127.0.0.1:18769/index.html',{waitUntil:'networkidle'});
 if(await p.locator('#firstVisitModal.open').count())await p.locator('#firstVisitExpert').click();
 if(await p.locator('#closeRuleset').isVisible())await p.locator('#closeRuleset').click();
 await p.evaluate(()=>{S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='戰士');S.level=4;S.classLevels={'戰士':4};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.sp=SPECIES_2024.find(s=>s.n==='人類');S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};S.base={str:15,dex:12,con:14,int:10,wis:13,cha:8};S.bonus={b2:'str',b1:'wis',c1:'',c2:'',c3:''};S.asi={};S.sub=0;go(5)});
 await p.locator('[data-feat-browse="4"]').click();await p.locator('[data-gf-source="au"]').click();
 const entry=p.locator('[data-gfeat-id="au-2026/spell-resistant"] [data-feat-import]');assert.equal(await entry.count(),1);
 await entry.click();const asi=p.locator('[data-asilv="4"]');
 await asi.locator('[data-role="featAb"]').selectOption('con');
 assert.equal(await p.evaluate(()=>featExtraReady2024(S.asi[4])),false);
 const options=await asi.locator('[data-role="featResistance"] option').evaluateAll(a=>a.map(x=>x.value).filter(Boolean));assert.deepEqual(options,['黯蝕','心靈','光耀','雷鳴']);
 await asi.locator('[data-role="featResistance"]').selectOption('雷鳴');
 const r=await p.evaluate(()=>{const f=expansionFeatOf('法術抗性'),v=S.asi[4];const res=playStatusFeatResources().find(x=>x.label.includes('魔法抵抗'));const before={ability:featAbilityMap().con,res,notes:expansionGrantNotes(f,v),ready:featExtraReady2024(v),selected:v.featResistance};const snap=JSON.parse(JSON.stringify(serialize())),ok=deserialize(snap);return {before,ok:ok.ok,restored:S.asi[4].featResistance}});
 assert.equal(r.before.ability,1);assert.equal(r.before.res.max,2);assert.match(r.before.notes.join(' '),/雷鳴/);assert.equal(r.before.ready,true);assert.equal(r.ok,true);assert.equal(r.restored,'雷鳴');assert.deepEqual(errs,[]);console.log('PASS',width,'Spell Resistant import, +1 con, 4 choices, PB resource and JSON');
 await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
