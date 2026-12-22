"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path");
const URL=process.env.QA_URL||"http://127.0.0.1:18773/index.html";
(async()=>{
const browser=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
try{
for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:920}});
 page.setDefaultTimeout(11000);
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(URL,{waitUntil:"networkidle",timeout:30000});
 if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
 if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
 await page.evaluate(()=>{
  S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="法師");
  S.level=4;S.classLevels={"法師":4};S.asi={};S.base={str:10,dex:14,con:13,int:15,wis:12,cha:15};S.sub=0;
  gfeatRefFilter.edition="official";Object.assign(gfeatRefFilter,{q:"",purpose:"all",category:"all",eligibleOnly:false});gfeatRefFilter.abilities.clear();
  go(5);
 });
 await page.locator('[data-feat-browse="4"]').click();
 await page.evaluate(()=>{Object.assign(gfeatRefFilter,{q:"",category:"all",purpose:"all",eligibleOnly:false});gfeatRefFilter.abilities.clear();renderRef()});
 assert.equal(await page.locator('[data-gfeat-edition="official"].active').count(),1);
 assert.equal(await page.locator('[data-gfeat-edition="house"]').count(),1);
 assert.equal(await page.locator('[data-house-thirdparty]').count(),0,"official area must NOT show third-party");
 assert.equal(await page.locator('[data-gf-purpose]').count(),3,"life/combat purpose filter also in official (expansion purpose)");
 assert.equal(await page.locator('tr[data-gfeat-id]').count(),152,"official PHB65 + existing expansion60 + AU/RHW27 (Doki 查閱標房規限定)");
 assert.equal(await page.locator('[data-gfeat-id="actor"] [data-feat-import]').count(),1,"official remains importable");
 assert((await page.locator('[data-gfeat-id="crafter"] [data-feat-source]').textContent()).includes("官方"));
 await page.locator('[data-gfeat-edition="house"]').click();
 assert.equal(await page.locator('[data-gfeat-edition="house"].active').count(),1);
 assert.equal(await page.locator('[data-gf-purpose]').count(),3,"life/combat 2 groups + all");
 assert.equal(await page.locator('[data-house-thirdparty]').count(),1);
 assert.equal(await page.locator('tr[data-house-feat-id]').count(),104,"130-26 已核准 Doki 移至主清單");
 assert.equal(await page.locator('tr[data-gfeat-id]').count(),152);
 assert.equal(await page.locator('[data-house-thirdparty] [data-feat-import]').count(),0);
 assert.equal(await page.locator('[data-gfeat-id] [data-feat-import]').count(),69+(await page.evaluate(()=>SPELLS.some(sp=>sp.identifier==="exp-au-battle-familiar"&&sp.lv===2&&sp.source==="AU"))?1:0),"original 55 + AU 14 selectable general + Warlike only with native spell; held feats excluded");
 const meta=await page.evaluate(()=>{
  const list=window.ZIZI_HOUSE_2024_THIRD_PARTY_FEATS||[];
  const ids=list.map(x=>x.id);
  const sources=list.every(x=>x.source_provenance?.source_type==="third_party"&&x.source_provenance?.source_url==="https://www.gmbinder.com/share/-M-2WEw7thUuz0wON-pN"&&!!x.source_provenance.work_title&&x.source_provenance.version==="v9.1"&&!x.selectable&&x.approval_status==="unapproved_research_only");
  const tags=window.ZIZI_FEAT_PURPOSE_5R;
  const counts=Object.values(tags).reduce((a,x)=>(a[x]=(a[x]||0)+1,a),{});
  return {total:list.length,uniqueIds:new Set(ids).size,sources,counts,thirdPartyLane:list.reduce((a,x)=>(a[x.lane]=(a[x.lane]||0)+1,a),{}),ruleState:Object.keys(S)};
 });
 assert.equal(meta.total,130);assert.equal(meta.uniqueIds,130);assert(meta.sources);
 assert.deepEqual(meta.counts,{life:23,combat:52});
 assert.deepEqual(meta.thirdPartyLane,{combat:77,life:53});
 const link=page.locator('tr[data-house-feat-id="doki-v9-1/ambush-artist"] a[data-third-party-source]');
 assert((await link.getAttribute("href")).startsWith("https://www.gmbinder.com/share/"));
 assert((await link.textContent()).includes("第三方"));
 assert.equal(await link.getAttribute("rel"),"noopener noreferrer");
 await page.locator('[data-gf-purpose="life"]').click();
 assert.equal(await page.locator('tr[data-gfeat-id]').count(),41,"PHB life23 + expansion life8 + AU/RHW life10");
 assert.equal(await page.locator('tr[data-house-feat-id]').count(),32,"53-21 已核准 Doki（#230 正確名單、原來源 life lane）");
 assert.equal(await page.locator('tr[data-gfeat-id="lucky"]').count(),1,"exploration/social grouping into life");
 await page.locator('[data-gf-purpose="combat"]').click();
 assert.equal(await page.locator('tr[data-gfeat-id]').count(),111,"PHB combat42 + expansion combat52 + AU/RHW combat17");
 assert.equal(await page.locator('tr[data-house-feat-id]').count(),72,"77-5 已核准 Doki（#230 正確名單、原來源 combat lane）");
 assert.equal(await page.locator('tr[data-gfeat-id="lucky"]').count(),0);
 await page.locator('[data-gfeat-edition="official"]').click();
 assert.equal(await page.locator('[data-house-thirdparty]').count(),0);
 assert.equal(await page.locator('[data-gfeat-id="actor"] [data-feat-import]').count(),1);
 assert.equal(await page.locator('[data-gf-purpose]').count(),3);
 assert.deepEqual(errors,[],"page Javascript errors");
 assert((await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=2,"mobile horizontal overflow");
 console.log("PASS",width,"2024 official/house isolated / 42 official import options + 130 third-party source-only / 23 Life+52 Combat");
 await page.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
