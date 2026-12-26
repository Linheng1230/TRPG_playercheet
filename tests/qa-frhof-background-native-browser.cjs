"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const url=process.env.QA_URL||pathToFileURL(path.resolve(__dirname,"../index.html")).href;
(async()=>{
const browser=await chromium.launch({headless:true,...(process.env.QA_CHROME?{executablePath:process.env.QA_CHROME}:{}),args:["--no-sandbox"]});
try{
 for(const width of [390,1440]){
  const p=await browser.newPage({viewport:{width,height:900}}),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url,{waitUntil:"networkidle"});
  if(await p.locator("#firstVisitModal.open").count()) await p.locator("#firstVisitExpert").click();
  if(await p.locator("#closeRuleset").isVisible()) await p.locator("#closeRuleset").click();
  await p.evaluate(()=>{resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="吟遊詩人");S.classConfirmed=true;S.sp=SPECIES.find(x=>x.n==="矮人");S.spConfirmed=true;S.classLevels={吟遊詩人:1};go(1);renderOrigin()});
  await p.locator("#bgGrid .pick-card").filter({hasText:"紫龍侍從"}).first().click();
  await p.locator('[data-originpick="background"][data-value="表演"]').click();
  await p.locator(".confirm-bg button.btn-next").click();
  await p.evaluate(()=>{go(3);renderSkills()});
  const skill=p.locator('[data-skill="表演"]');
  assert.equal(await skill.getAttribute("data-skill-owned"),"起源專長","紫龍新兵已取得表演，職業技能選擇不得重複使用名額");
  assert(await skill.isDisabled(),"已有起源技能不應可選");
  for(const name of ["奧秘","歷史","說服"]) await p.locator('[data-skill="'+name+'"]').click();
  await p.locator(".confirm-skills button.btn-next").click();
  const result=await p.evaluate(()=>({selected:[...S.skills],all:[...allSkills()],valid:classSkillSelectionValid(),locked:S.skillsConfirmed,saved:serialize()}));
  assert.equal(result.valid,true);
  assert.equal(result.locked,true);
  assert.deepEqual(result.selected.sort(),["奧秘","歷史","說服"].sort());
  assert.equal(result.all.length,6);
  await p.evaluate(save=>{deserialize(save);go(3);renderSkills()},result.saved);
  assert.equal(await skill.getAttribute("data-skill-owned"),"起源專長");
  assert.equal(await p.evaluate(()=>classSkillSelectionValid()),true);
  assert.deepEqual(errors,[]);
  await p.close();
  console.log("PASS",width,"Purple Dragon Squire origin skill locked, unique class proficiency and JSON reload");
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
