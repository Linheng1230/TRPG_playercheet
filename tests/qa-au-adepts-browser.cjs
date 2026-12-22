const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844}}),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(process.env.QA_URL||'http://127.0.0.1:18769/index.html',{waitUntil:'networkidle'});
 if(await p.locator('#firstVisitModal.open').count())await p.locator('#firstVisitExpert').click();
 if(await p.locator('#closeRuleset').isVisible())await p.locator('#closeRuleset').click();
 await p.evaluate(()=>{S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='法師');S.level=4;S.classLevels={'法師':4};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.sp=SPECIES_2024.find(s=>s.n==='人類');S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};S.base={str:10,dex:12,con:14,int:15,wis:13,cha:8};S.bonus={b2:'int',b1:'wis',c1:'',c2:'',c3:''};S.asi={};S.sub=0;go(5)});
 await p.locator('[data-feat-browse="4"]').click();await p.locator('[data-gf-source="au"]').click();
 const entry=p.locator('[data-gfeat-id="au-2026/abjuration-adept"] [data-feat-import]');assert.equal(await entry.count(),1);
 await entry.click();await p.locator('[data-asilv="4"] [data-role="featAb"]').selectOption('int');
 const r=await p.evaluate(()=>{
  const collect=()=>grantedSpells2024().filter(x=>x.src.includes('防護專家')).map(x=>({id:SPELLS.find(y=>y.n===x.n).identifier,mode:x.mode}));
  const out=[];for(const level of [4,5,7,9]){S.level=level;S.classLevels={'法師':level};out.push({level,spells:collect()})}
  const snap=JSON.parse(JSON.stringify(serialize())),rest=deserialize(snap);
  const saved={ok:rest.ok,spells:collect(),ability:featAbilityMap().int};
  const enchantment=[];S.asi={4:{t:"feat",feat:"惑控專家",featAb:"int"}};for(const level of [4,5,7,9]){S.level=level;S.classLevels={"法師":level};enchantment.push({level,spells:grantedSpells2024().filter(x=>x.src.includes("惑控專家")).map(x=>({id:SPELLS.find(y=>y.n===x.n).identifier,lv:x.lv}))})}
  const schools=FeatExpansion2024.catalog().filter(x=>x.source==='au-2026'&&x.id.endsWith('-adept')&&!x.hold);
  const each=[];S.level=9;S.classLevels={'法師':9};
  for(const f of schools){S.asi={4:{t:'feat',feat:f.n,featAb:'int'}};each.push({id:f.id,granted:grantedSpells2024().filter(x=>x.src.includes(f.n)).length,allPrepared:grantedSpells2024().filter(x=>x.src.includes(f.n)).every(x=>x.mode==='prepared')})}
  S.cls=CLASSES.find(c=>c.n==='戰士');S.classLevels={'戰士':9};S.sub=0;const denied=featEligibility2024(GFEATS_2024.find(x=>x.id==='au-2026/abjuration-adept'),4);S.asi={4:{t:'feat',feat:'防護專家',featAb:'int'}};const blocked=collect().length;
  return {out,saved,each,enchantment,denied,blocked};
 });
 assert.deepEqual(r.out.map(x=>x.spells.length),[2,3,4,5]);assert.ok(r.out.every(o=>o.spells.every(s=>s.mode==='prepared')));assert.deepEqual(r.out[3].spells.map(s=>s.id),['shield','lesser-restoration','protection-from-energy','banishment','mass-cure-wounds']);assert.equal(r.saved.ok,true);assert.equal(r.saved.ability,1);assert.equal(r.saved.spells.length,5);assert.equal(r.each.length,8);assert.deepEqual(r.enchantment.map(x=>x.spells.length),[2,3,4,5]);assert.equal(r.enchantment[0].spells.some(s=>s.id==="hold-person"),false);assert.deepEqual(r.enchantment[1].spells.find(s=>s.id==="hold-person"),{id:"hold-person",lv:2});assert.ok(r.each.every(x=>x.granted===5&&x.allPrepared),JSON.stringify(r.each));assert.match(r.denied,/施法/);assert.equal(r.blocked,0);assert.deepEqual(errs,[]);console.log('PASS',width,'eight Adept auto-prepared tiers 2/3/4/5, canonical IDs, class guard, JSON');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
