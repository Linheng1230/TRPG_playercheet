"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const url=process.env.QA_URL||"http://127.0.0.1:18789/index.html";
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||(process.platform==="win32"?"chrome":undefined)});
 try{
  for(const width of [390,1440]){
   const context=await browser.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600});
   const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(url,{waitUntil:"networkidle",timeout:45000});
   if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
   if(await page.locator("#firstVisitExpert").isVisible())await page.locator("#firstVisitExpert").click();
   if(await page.locator('button[data-ruleset="2024"]').isVisible())await page.locator('button[data-ruleset="2024"]').click();
   const result=await page.evaluate(()=>{
    S.ruleset="2024";syncRulesetUI();
    const norm=s=>String(s||"").replace(/\s+/gu,"");
    const counts={total:0,withSections:0,success:0,failure:0,repeat:0,levels:{}};
    const bad=[],samples={};const el=document.createElement("div");
    const checkIds=new Set(["fireball","burning-hands","ray-of-enfeeblement","hold-person","blindness-deafness","faerie-fire","sleep","mind-sliver","hypnotic-pattern","bane","glyph-of-warding"]);
    for(const row of SPELLS_2024_TUPLES){
     const id=row[0],sp=SPELLS.find(s=>s.n===row[3]);if(!sp){bad.push(id+":missing");continue;}
     el.innerHTML=formatSpellRuleHTML(sp.d);counts.total++;
     if(norm(el.textContent)!==norm(sp.d))bad.push(id+":text parity");
     const sections=[...el.querySelectorAll("[data-rule-section]")].map(node=>({kind:node.dataset.ruleSection,text:node.textContent}));
     const level=String(sp.lv);counts.levels[level]=(counts.levels[level]||0)+1;
     if(sections.length)counts.withSections++;
     for(const s of sections){
      if(s.kind==="save-success"){counts.success++;if(!/^\s*豁免(?:檢定|擲骰)?成功/u.test(s.text))bad.push(id+":success label");}
      else if(s.kind==="save-failure"){counts.failure++;if(!/^\s*豁免(?:檢定|擲骰)?失敗/u.test(s.text))bad.push(id+":failure label");}
      else if(s.kind==="repeat-save"){counts.repeat++;if(!/豁免/u.test(s.text))bad.push(id+":repeat label");}
     }
     if(checkIds.has(id))samples[id]={name:sp.n,sections};
    }
    S.ruleset="2014";syncRulesetUI();const legacy=SPELLS14.every(sp=>!formatSpellRuleHTML(sp.d).includes('data-rule-section='));
    S.ruleset="2024";syncRulesetUI();return {counts,bad,samples,legacy};
   });
   assert.equal(result.counts.total,443); // PHB 391 + expansion 52assert(result.counts.withSections>=110&&result.counts.success>=77&&result.counts.failure>=109&&result.counts.repeat>=23);assert.equal(Object.keys(result.counts.levels).length,10);assert.deepEqual(result.bad,[]);assert(result.legacy);
   const has=(id,kind,re)=>assert(result.samples[id].sections.some(s=>s.kind===kind&&re.test(s.text)),id+":"+kind+" "+JSON.stringify(result.samples[id]));
   for(const id of ["fireball","burning-hands"]){has(id,"save-failure",/傷害/);has(id,"save-success",/傷害減半|一半傷害/);}
   has("ray-of-enfeeblement","save-failure",/力量屬性.*D20檢定/);
   has("ray-of-enfeeblement","save-success",/下一次攻擊擲骰/);
   has("hold-person","repeat-save",/每回合結束時.*豁免成功/);
   has("blindness-deafness","repeat-save",/回合結束時.*重複此豁免/);
   has("sleep","repeat-save",/下個回合結束時.*重複此豁免/);
   assert(!result.samples["faerie-fire"].sections.some(s=>s.kind==="repeat-save"));
   assert(!result.samples["bane"].sections.some(s=>s.kind==="save-failure"&&/^豁免失敗於/u.test(s.text)));
   await page.evaluate(()=>go(9));
   for(const id of ["fireball","burning-hands","hold-person"]){
    const name=result.samples[id].name;await page.locator("#srefQ").fill(name);await page.evaluate(()=>renderSpellRefList());
    const entry=page.locator('.sref-entry[data-sref='+JSON.stringify(name)+']');
    await entry.waitFor({state:"visible"});
    const size=await entry.evaluate(e=>({card:e.scrollWidth-e.clientWidth,page:document.body.scrollWidth-innerWidth,sections:e.querySelectorAll('[data-rule-section]').length}));
    assert(size.card<=2&&size.page<=2&&size.sections>0,id+":"+JSON.stringify(size));
   }
   assert.deepEqual(errors,[]);console.log("SPELL_OUTCOME_391_PASS",width,JSON.stringify(result.counts));await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
