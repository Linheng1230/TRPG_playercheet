"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),src=fs.readFileSync(path.join(root,"index.html"),"utf8");
const pick=(start,end)=>{const a=src.indexOf(start),b=src.indexOf(end,a+1);assert(a>=0&&b>a,start);return src.slice(a,b)};
const ctx=vm.createContext({S:{ruleset:"2024"}});
const run=code=>vm.runInContext(code,ctx);
run(fs.readFileSync(path.join(root,"assets/session-effects-2024.js"),"utf8"));
run(fs.readFileSync(path.join(root,"assets/data/spell-rules-2024.js"),"utf8"));
run(pick("function escFeatureHTML(","function featureRuleParts("));
run(pick("let featureSemanticRe5R=","function featureTipHTML("));
const E=ctx.DND5RSessionEffects,canonical=ctx.SPELLS_2024_FULL_RULES;
const render=raw=>{ctx.raw=raw;return run("formatSpellRuleHTML(raw)")};
const clean=raw=>raw.replace(/<[^>]+>/g,"").replace(/&(?:amp|lt|gt|quot|#39);/g,x=>({"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&#39;":"'"}[x])).replaceAll(E.D20_TEST_SHORT,"").replaceAll("重複豁免／解除","").replace(/[\s：:，,]/gu,"");
const ray=canonical["ray-of-enfeeblement"],h=render(ray);
const finalSource=fs.readFileSync(path.join(root,"assets/cantrip-tooltip-2024.js"),"utf8");
const begin=finalSource.indexOf("  const emphasisRe="),end=finalSource.indexOf("  function readableCantrip(",begin);
assert(begin>=0&&end>begin);
run('const damageTypes=["火焰"];const damagePattern=damageTypes.join("|");const conditionPattern="倒地";const conditionModel=null;const escape=escFeatureHTML;');
run(finalSource.slice(begin,end));
const highlight=raw=>{ctx.raw=raw;return run("highlightRule(raw)")};
const labels=[...h.matchAll(/class="sr-rule-label">([^<]+)/g)].map(m=>m[1]);
assert.deepEqual(labels,["豁免成功，","豁免失敗，"]);
assert.match(h,/豁免成功，<\/div>[\s\S]*?下一次攻擊擲骰上具有劣勢/);
assert.match(h,/豁免失敗，<\/div>[\s\S]*?力量屬性的[\s\S]*?D20檢定[\s\S]*?所有的傷害擲骰獲得1d8的減值/);
assert.match(h,/data-rule-section="repeat-save">[\s\S]*?每個其回合結束時[\s\S]*?法術終止/);
assert.match(highlight(ray),/data-tip-title="D20 檢定"/);
assert(!highlight(ray).includes(E.D20_TEST_SHORT),"Canonical spell tooltip must not add source text");
assert.match(E.D20_TEST_DEFINITION,/不包含傷害擲骰/);
assert.match(E.D20_TEST_DEFINITION,/限定某項屬性/);
let glossaryCount=0;
for(const [id,raw] of Object.entries(canonical)){
 const html=render(raw);
 assert.equal(clean(html),raw.replace(/[\s：:，,]/gu,""),"Rule rendering lost text: "+id);
 if(/D20\s*檢定/iu.test(raw)){assert.match(highlight(raw),/data-tip-title="D20 檢定"/,id);glossaryCount++;}
}
assert.equal(Object.keys(canonical).length,391);
for(const raw of ["D20 檢定","d20檢定","力量屬性的D20檢定"]){
 assert.match(E.semanticText(raw),/data-tip-title="D20 檢定"/);
 ctx.raw=raw;assert.match(run("featureSemanticHTML5R(raw,false)"),/data-tip-title="D20 檢定"/);
 assert.match(E.d20TestTermHTML(raw,{interactive:false}),/屬性檢定／攻擊擲骰／豁免擲骰/);
}
assert.doesNotMatch(render("<img src=x onerror=alert(1)> D20檢定"),/<img /);
ctx.S.ruleset="2014";
assert.doesNotMatch(render("D20 檢定"),/data-tip-title|屬性檢定／攻擊擲骰／豁免擲骰/);
assert.equal(canonical["ray-of-enfeeblement"],ray);
console.log("D20_RULE_READABILITY_PASS",JSON.stringify({rules:391,glossarySpells:glossaryCount,rayOutcomeLabels:labels,canonicalUnchanged:true,editionIsolation:true}));

if(process.env.QA_URL)(async()=>{
 const {chromium}=require("playwright"),browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 try{
  for(const width of [320,390,1440]){
   const c=await browser.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600});
   const page=await c.newPage(),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(process.env.QA_URL,{waitUntil:"networkidle",timeout:45000});
   if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
   if(await page.locator("#firstVisitExpert").isVisible())await page.locator("#firstVisitExpert").click();
   if(await page.locator('button[data-ruleset="2024"]').isVisible())await page.locator('button[data-ruleset="2024"]').click();
   page.setDefaultTimeout(8000);
   await page.evaluate(()=>go(9));
   await page.locator("#srefQ").fill("衰弱射線");
   await page.waitForTimeout(300);
   await page.evaluate(()=>renderSpellRefList());
   const entry=page.locator('.sref-entry[data-sref="衰弱射線"]');
   await entry.waitFor({state:"visible"});
   assert.deepEqual(await entry.locator(".sr-rule-label").allTextContents(),["豁免成功，","豁免失敗，"]);
   assert.match(await entry.locator('[data-rule-section="repeat-save"]').innerText(),/重複豁免/);
   const term=entry.locator(".d20-test-term").first();
   assert(await term.isVisible());
   assert.equal(await term.getAttribute("role"),"button");
   assert.equal(await term.getAttribute("tabindex"),"0");
   if(width<600)await term.tap();else await term.click();
   const pop=page.locator("#featureTip");
   await pop.waitFor({state:"visible"});
   assert.match(await pop.innerText(),/不包含傷害擲骰/);
   assert.match(await pop.innerText(),/限定某項屬性/);
   const metrics=await entry.evaluate(el=>({entry:el.scrollWidth-el.clientWidth,body:document.body.scrollWidth-innerWidth}));
   assert(metrics.entry<=2&&metrics.body<=2,JSON.stringify(metrics));
   assert.deepEqual(errors,[]);
   console.log("D20_BROWSER_PASS",width,JSON.stringify(metrics));
   await c.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
