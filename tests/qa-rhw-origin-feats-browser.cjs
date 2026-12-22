const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844}}),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(process.env.QA_URL||'http://127.0.0.1:18769/index.html',{waitUntil:'networkidle'});
 if(await p.locator('#firstVisitModal.open').count())await p.locator('#firstVisitExpert').click();
 if(await p.locator('#closeRuleset').isVisible())await p.locator('#closeRuleset').click();
 await p.evaluate(()=>{S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='戰士');S.level=5;S.classLevels={'戰士':5};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.bgConfirmed=true;S.sp=null;S.spConfirmed=false;S.skillsConfirmed=false;S.speciesChoicesConfirmed=false;S.spChoices={};S.base={str:15,dex:12,con:14,int:10,wis:13,cha:8};S.bonus={b2:'str',b1:'con',c1:'',c2:'',c3:''};go(1);renderOrigin();});
 await p.locator('#spGrid .pick-card').filter({hasText:'人類'}).first().click();await p.locator('[data-spch="sizeChoice"]').selectOption('中型');await p.locator('[data-spch="hSkill"]').selectOption('察覺');
 assert.match(await p.locator('[data-spch="hFeat"] option[value="銳眼"]').innerText(),/RHW/);
 await p.locator('[data-spch="hFeat"]').selectOption('銳眼');await p.locator('[data-confirm-species-choices]').click();await p.locator('.confirm-sp button.btn-next').click();
 const r=await p.evaluate(()=>{const eye=playStatusFeatResources().find(x=>x.label.includes('銳眼'));const snap=JSON.parse(JSON.stringify(serialize())),rest=deserialize(snap),name=S.spChoices.hFeat;S.spChoices.hFeat='生存者';const survivor=playStatusFeatResources().find(x=>x.label.includes('鋼鐵心志'));return {eye,survivor,rest:rest.ok,name}});
 assert.equal(r.eye.max,3);assert.match(r.eye.effect,/成功才扣除/);assert.equal(r.survivor.max,1);assert.equal(r.rest,true);assert.equal(r.name,'銳眼');assert.deepEqual(errs,[]);console.log('PASS',width,'RHW origin selection, PB max, successful-check consumption note, Survivor resource, JSON');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
