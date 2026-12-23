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
 assert.equal(await page.locator('tr[data-gfeat-id]').count(),157,"official PHB65 + expansion92（含WoW5） (Doki 查閱標房規限定)");
 assert.equal(await page.locator('[data-gfeat-id="actor"] [data-feat-import]').count(),1,"official remains importable");
 assert((await page.locator('[data-gfeat-id="crafter"] [data-feat-source]').textContent()).includes("官方"));
 await page.locator('[data-gfeat-edition="house"]').click();
 assert.equal(await page.locator('[data-gfeat-edition="house"].active').count(),1);
 assert.equal(await page.locator('[data-gf-purpose]').count(),3,"life/combat 2 groups + all");
 assert.equal(await page.locator('[data-house-thirdparty]').count(),1);
 assert.equal(await page.locator('tr[data-house-feat-id]').count(),104,"130-26 已核准 Doki 移至主清單");
 assert.equal(await page.locator('tr[data-gfeat-id]').count(),157);
 assert.equal(await page.locator('[data-house-thirdparty] [data-feat-import]').count(),0);
 assert.equal(await page.locator('[data-gfeat-id] [data-feat-import]').count(),75,"general 102-ASI-Doki26(官方角色房規限定)=75; origin excluded, WoW擴充可導入");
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
 const allMainIds=await page.locator('tr[data-gfeat-id]').evaluateAll(rows=>rows.map(r=>r.dataset.gfeatId).sort());
 const expectedLife=[
  ...'alert crafter healer lucky musician skilled actor athlete chef inspiring-leader keen-mind observant poisoner ritual-caster shadow-touched skill-expert skulker speedy telepathic boon-of-fate boon-of-skill boon-of-speed boon-of-truesight'.split(' '),
  ...'emerald-enclave-fledgling harper-agent enclave-magic boon-of-communication'.split(' ').map(x=>'frhof-2025/'+x),
  ...'natural-climber fisherman streetwise lucid-dreamer'.split(' ').map(x=>'third-party/doki-v9.1/'+x),
  ...'arcane-artist arcane-eloquence arcane-undertaker portal-jumper transmuted-anatomy'.split(' ').map(x=>'au-2026/'+x),
  'rthw-2026/sharp-eye'
 ].sort();
 assert.equal(new Set(allMainIds).size,157,"unique native catalogue rows");
 await page.locator('[data-gf-purpose="life"]').click();
 const lifeIds=await page.locator('tr[data-gfeat-id]').evaluateAll(rows=>rows.map(r=>r.dataset.gfeatId).sort());
 assert.equal(lifeIds.length,37,"PHB life23 + FRHoF4 + Doki4 + AU5 + RTHW1");
 assert.deepEqual(lifeIds,expectedLife,"exact approved life purpose identities");
 assert.equal(await page.locator('tr[data-house-feat-id]').count(),32,"53-21 已核准 Doki（#230 正確名單、原來源 life lane）");
 assert.equal(await page.locator('tr[data-gfeat-id="lucky"]').count(),1,"exploration/social grouping into life");
 await page.locator('[data-gf-purpose="combat"]').click();
 const combatIds=await page.locator('tr[data-gfeat-id]').evaluateAll(rows=>rows.map(r=>r.dataset.gfeatId).sort());
 assert.equal(combatIds.length,120,"PHB combat42 + expansion combat78（含WoW5）");
 assert.deepEqual(combatIds,allMainIds.filter(id=>!expectedLife.includes(id)),"life/combat exact nonoverlapping partition, no lost/new rows");
 assert.equal(await page.locator('tr[data-house-feat-id]').count(),72,"77-5 已核准 Doki（#230 正確名單、原來源 combat lane）");
 assert.equal(await page.locator('tr[data-gfeat-id="lucky"]').count(),0);
 const policy=await page.evaluate(()=>{
  const api=window.FeatExpansion2024,before={houseP0:S.houseP0,asi:S.asi,boon:S.boon,boonAb:S.boonAb,level:S.level,classLevels:S.classLevels,houseBoonLifeNoAsi:S.houseBoonLifeNoAsi};
  try{
   const life=api.catalog().filter(f=>f.purpose==="life"),sourceCounts=life.reduce((m,f)=>(m[f.source]=(m[f.source]||0)+1,m),{});
   const addedLife=life.filter(f=>f.source==="au-2026"||f.source==="rthw-2026");
   const lifeSlots=api.lifeFeatOptions().map(f=>f.id).sort(),doki=api.byId("third-party/doki-v9.1/fisherman");
   S.level=19;S.classLevels={"法師":19};S.asi={4:{t:"feat",feat:"結社魔法",featAb:"wis"}};S.boon="溝通恩惠";S.boonAb="cha";S.houseBoonLifeNoAsi=false;S.houseP0={};
   const official={feat:featAbilityMap().wis,boon:boonAbilityMap().cha};
   S.houseP0={profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{}};
   const house={active:houseP0Enabled(),feat:featAbilityMap().wis,boon:boonAbilityMap().cha,castingChoice:featNeedsAbilityChoice2024(api.byId("frhof-2025/enclave-magic"),S.asi[4])};
   return {sourceCounts,allNewLifeOrigin:addedLife.every(f=>f.category==="origin"&&f.asiBonus===0&&!f.lifeSlotAllowed),lifeSlots,official,house,dokiOfficial:api.modeAllowed(doki,{ruleset:"2024"}),dokiHouse:api.modeAllowed(doki,{ruleset:"2024",house:true}),dokiWow:api.modeAllowed(doki,{ruleset:"2024",wow:true})};
  }finally{Object.assign(S,before);}
 });
 assert.deepEqual(policy,{sourceCounts:{"frhof-2025":4,"doki-v9.1":4,"au-2026":5,"rthw-2026":1},allNewLifeOrigin:true,lifeSlots:'fisherman lucid-dreamer natural-climber streetwise'.split(' ').map(x=>'third-party/doki-v9.1/'+x).sort(),official:{feat:1,boon:1},house:{active:true,feat:0,boon:0,castingChoice:true},dokiOfficial:false,dokiHouse:true,dokiWow:false},"new life origins preserve ASI/slot separation and official/house/Doki eligibility");
 await page.locator('[data-gfeat-edition="official"]').click();
 assert.equal(await page.locator('[data-house-thirdparty]').count(),0);
 assert.equal(await page.locator('[data-gfeat-id="actor"] [data-feat-import]').count(),1);
 assert.equal(await page.locator('[data-gf-purpose]').count(),3);
 assert.deepEqual(errors,[],"page Javascript errors");
 assert((await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=2,"mobile horizontal overflow");
 console.log("PASS",width,"2024 official/house isolated / 42 official import options + 130 third-party source-only / 37 Life+120 Combat (all catalog)");
 await page.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
