const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844}}),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(process.env.QA_URL||'http://127.0.0.1:18769/index.html',{waitUntil:'networkidle'});
 if(await p.locator('#firstVisitModal.open').count())await p.locator('#firstVisitExpert').click();
 if(await p.locator('#closeRuleset').isVisible())await p.locator('#closeRuleset').click();
 await p.evaluate(()=>{S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='法師');S.level=4;S.classLevels={'法師':4};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.sp=SPECIES_2024.find(s=>s.n==='人類');S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};S.base={str:10,dex:12,con:14,int:15,wis:13,cha:8};S.bonus={b2:'str',b1:'con',c1:'',c2:'',c3:''};S.asi={};S.sub=0;go(5)});
 await p.locator('[data-feat-browse="4"]').click();await p.locator('[data-gf-source="au"]').click();
 const entry=p.locator('[data-gfeat-id="au-2026/spell-subterfuge"] [data-feat-import]');assert.equal(await entry.count(),1);await entry.click();await p.locator('[data-asilv="4"] [data-role="featAb"]').selectOption('int');
 const r=await p.evaluate(()=>{const read=()=>{const r=playStatusFeatResources().find(x=>x.label.includes('隱蔽法術'));return {asi:featAbilityMap().int,max:r.max,rule:playStatusSelectedFeats().find(x=>x.name==='法術詭計').full}};const official=read();S.houseP0={profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{}};const house=read();renderLevel();return {official,house,needed:featNeedsAbilityChoice2024(GFEATS_2024.find(x=>x.n==='法術詭計'),S.asi[4])}});
 assert.equal(r.official.asi,1);assert.equal(r.official.max,3);assert.equal(r.house.asi,0);assert.equal(r.house.max,2);assert.equal(r.needed,true);assert.doesNotMatch(r.house.rule,/智力、感知或魅力\+1/);assert.deepEqual(errs,[]);console.log('PASS',width,'Spell Subterfuge real import, dynamic chosen modifier max, house no ASI but retains choice');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
