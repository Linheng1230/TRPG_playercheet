const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.QA_URL||'http://127.0.0.1:18772/index.html';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,headless:true});
 try{
 for(const width of (process.env.QA_WIDTH?[Number(process.env.QA_WIDTH)]:[320,390,1440])){
 const page=await browser.newPage({viewport:{width,height:900}}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 page.setDefaultTimeout(7000); await page.goto(url);
 await page.waitForFunction(()=>typeof go==='function');
 if(await page.locator('#firstVisitModal.open').count())await page.locator('#firstVisitExpert').click();
 // Level 5 fighter: bonus sources must show beyond the level-1 help path.
 await page.evaluate(()=>{
  for(const id of ['rulesetModal','rosterModal'])document.getElementById(id)?.classList.remove('open');
  resetState();S.ruleset='2024';syncRulesetUI();
  S.cls=CLASSES.find(x=>x.n==='戰士');S.classConfirmed=true;S.classLevels={'戰士':5};S.level=5;
  S.sp=SPECIES.find(x=>x.n==='人類');S.bg=BACKGROUNDS.find(x=>x.n==='隱士');
  Object.assign(S.base,{str:16,dex:14,con:14,int:10,wis:12,cha:10});
  S.skills=new Set(['察覺','運動']);
  if(!saveCurrent(true))throw Error('seed save');
 });
 await page.evaluate(()=>go(11));
 await page.locator('#psStats > summary').click();
 const stats=await page.locator('#psStats .ps-stat').evaluateAll(els=>els.map(e=>e.textContent.replace(/\s+/g,' ').trim()));
 const find=label=>stats.find(t=>t.startsWith(label))||'';
 assert(find('先攻').includes('敏捷調整值 +2'),JSON.stringify(stats));
 assert(find('熟練加值').includes('+3')&&find('熟練加值').includes('等級 5'),JSON.stringify(stats));
 // Passive Perception = 10 + WIS +1 + proficiency +3 (trained, level 5).
 assert(find('被動察覺').includes('14')&&find('被動察覺').includes('10')&&find('被動察覺').includes('感知 +1')&&find('被動察覺').includes('熟練 +3'),JSON.stringify(stats));
 assert(find('護甲等級 AC').includes('敏捷調整值'),JSON.stringify(stats));
 // Save source at level 5 (not only level-1 help): fighter STR save = mod +3 + proficiency +3.
 const abilities=(await page.locator('.ps-abilities').textContent()).replace(/\s+/g,' ');
 assert(abilities.includes('16 → 調整值 +3 · 熟練 +3'),abilities.slice(0,400));
 // Skill source: Athletics +6 = STR +3 + proficiency +3.
 await page.locator('#psSkills > summary').click();
 const athletics=page.locator('[data-ps-skill-key="運動"]');
 await athletics.locator('.skill-source summary').click();
 const skillText=(await athletics.textContent()).replace(/\s+/g,' ');
 assert(skillText.includes('力量 +3')&&skillText.includes('熟練 +3'),skillText);
 // Weapon card source: greataxe hit +6 = STR +3 + proficiency +3; damage adds no proficiency.
 await page.evaluate(()=>{S.gear.weapons=['巨斧'];renderPlayStatusTab();});
 const deck=(await page.locator('#psActions').textContent()).replace(/\s+/g,' ');
 assert(deck.includes('命中來源：力量調整值 +3 · 熟練 +3'),deck.slice(0,600));
 assert(deck.includes('傷害只加屬性調整值，不加熟練'),deck.slice(0,600));
 // Cleric: spell attack / DC sources.
 await page.evaluate(()=>{
  resetState();S.ruleset='2024';syncRulesetUI();
  S.cls=CLASSES.find(x=>x.n==='牧師');S.classConfirmed=true;S.classLevels={'牧師':5};S.level=5;
  S.sp=SPECIES.find(x=>x.n==='人類');S.bg=BACKGROUNDS.find(x=>x.n==='隱士');
  Object.assign(S.base,{str:10,dex:12,con:14,int:10,wis:16,cha:12});
  if(!saveCurrent(true))throw Error('cleric save');
  renderPlayStatusTab();
 });
 const magic=(await page.locator('.ps-run-magic').textContent()).replace(/\s+/g,' ');
 assert(magic.includes('熟練 +3')&&magic.includes('感知調整值 +3'),magic);
 assert(magic.includes('8 · 熟練 +3 · 感知調整值 +3'),magic);
 // No horizontal overflow at this width.
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 assert(overflow<=1,'overflow '+overflow+' at '+width);
 assert.deepEqual(errors,[]);
 console.log('PASS bonus source breakdown '+width);
 await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
