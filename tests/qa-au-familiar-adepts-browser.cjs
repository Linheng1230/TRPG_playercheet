const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844}}),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(process.env.QA_URL||'http://127.0.0.1:18769/index.html',{waitUntil:'networkidle'});
 if(await p.locator('#firstVisitModal.open').count())await p.locator('#firstVisitExpert').click();
 if(await p.locator('#closeRuleset').isVisible())await p.locator('#closeRuleset').click();
 const before=await p.evaluate(()=>{S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='戰士');S.level=8;S.classLevels={'戰士':8};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.sp=SPECIES_2024.find(s=>s.n==='人類');S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};S.base={str:15,dex:12,con:14,int:10,wis:13,cha:8};S.bonus={b2:'str',b1:'con',c1:'',c2:'',c3:''};S.asi={};S.sub=0;const f=GFEATS_2024.find(x=>x.id==='au-2026/elemental-familiar');return featEligibility2024(f,4)});
 assert.match(before,/魔寵之友/);
 await p.evaluate(()=>{S.spChoices.hFeat='魔寵之友';S.originFeatChoices={human:{feat:'魔寵之友',picks:['感知']}};go(5)});
 await p.locator('[data-feat-browse="4"]').click();await p.locator('[data-gf-source="au"]').click();const entry=p.locator('[data-gfeat-id="au-2026/elemental-familiar"] [data-feat-import]');assert.equal(await entry.count(),1);await entry.click();await p.locator('[data-asilv="4"] [data-role="featAb"]').selectOption('con');
 await p.evaluate(()=>{S.asi[6]={t:'feat',feat:'異界魔寵',featAb:'dex'};S.asi[8]={t:'feat',feat:'療癒魔寵',featAb:'wis'};go(7);renderFinal()});
 await p.locator('#warlockFamiliar #wfSearch').fill('cat');await p.locator('[data-wf-choose="cat|xmm"]').click();
 await p.locator('#wfAuElement').selectOption('火焰');await p.locator('#wfAuOther').selectOption('心靈');await p.locator('[data-wf-au-cast]').click();
 const r=await p.evaluate(()=>{const attrs=WarlockFamiliar.selectedStats(S),snap=JSON.parse(JSON.stringify(serialize())),rest=deserialize(snap);return {attrs,rest:rest.ok,stored:S.familiar,asi:featAbilityMap()}});
 assert.equal(r.stored.auElement,'火焰');assert.equal(r.stored.auOther,'心靈');assert.match(r.attrs,/火焰/);assert.match(r.attrs,/心靈/);assert.match(r.attrs,/療癒魔寵/);assert.equal(r.rest,true);assert.equal(r.asi.con,1);
 assert.deepEqual(errs,[]);console.log('PASS',width,'Familiar prereq, real feat import, recast-dependent element selections, aura note, JSON');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
