const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844}}),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(process.env.QA_URL||'http://127.0.0.1:18769/index.html',{waitUntil:'networkidle'});
 if(await p.locator('#firstVisitModal.open').count())await p.locator('#firstVisitExpert').click();
 if(await p.locator('#closeRuleset').isVisible())await p.locator('#closeRuleset').click();
 await p.evaluate(()=>{S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='戰士');S.level=1;S.classLevels={'戰士':1};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.bgConfirmed=true;S.sp=null;S.spConfirmed=false;S.skillsConfirmed=false;S.speciesChoicesConfirmed=false;S.spChoices={};S.base={str:15,dex:12,con:14,int:10,wis:13,cha:8};S.bonus={b2:'str',b1:'con',c1:'',c2:'',c3:''};go(1);renderOrigin();});
 await p.locator('#spGrid .pick-card').filter({hasText:'人類'}).first().click();
 await p.locator('[data-spch="sizeChoice"]').selectOption('中型');await p.locator('[data-spch="hSkill"]').selectOption('察覺');
 assert.equal(await p.locator('[data-spch="hFeat"] option[value="奧術送葬者"]').count(),1);
 await p.locator('[data-spch="hFeat"]').selectOption('奧術送葬者');
 const choices=await p.evaluate(()=>originFeatChoiceSpec2024('奧術送葬者'));
 assert.equal(choices.groups.length,2);assert.deepEqual(choices.groups[0],['智力','感知','魅力']);assert.ok(choices.groups[1].length);
 const spell=choices.groups[1][0];
 await p.locator('[data-originpick="human"][data-value="智力"]').click();
 assert.equal(await p.locator('[data-confirm-species-choices]').isEnabled(),false);
 await p.locator('[data-originpick="human"][data-value="魅力"]').click(); // one per group, replaces previous choice
 assert.equal(await p.locator('[data-confirm-species-choices]').isEnabled(),false);
 await p.locator('[data-originpick="human"][data-value="'+spell+'"]').click();
 await p.locator('[data-confirm-species-choices]').click();await p.locator('.confirm-sp button.btn-next').click();
 const r=await p.evaluate(()=>{const row=featGrantedSpells().find(g=>g.src.includes('奧術送葬者'));const res=playStatusFeatResources().find(g=>g.label.includes('死亡理解'));const serialized=JSON.parse(JSON.stringify(serialize()));const restore=deserialize(serialized);return {row,res,restore:restore.ok,picks:S.originFeatChoices.human.picks}});
 assert.equal(r.row.n,spell);assert.match(r.row.note,/魅力/);assert.equal(r.res.max,1);assert.equal(r.restore,true);assert.deepEqual(r.picks,['魅力',spell]);
 const bad=await p.evaluate(()=>{S.originFeatChoices.human.picks=['智力','魅力'];return {granted:featGrantedSpells().filter(x=>x.src.includes('奧術送葬者')).length,eligible:expansionOwnedFeats().some(x=>x.feat.id==='au-2026/arcane-undertaker')}});
 assert.deepEqual(bad,{granted:0,eligible:false});assert.deepEqual(errs,[]);console.log('PASS',width,'Undertaker groups, legal necromancy choice, cast ability, resource, JSON, invalid blocked');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
