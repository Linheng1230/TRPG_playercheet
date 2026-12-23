"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path"),fs=require("node:fs"),os=require("node:os");
const QA_URL=process.env.QA_URL||"http://127.0.0.1:18766/index.html",QA_SCREENSHOT_DIR=process.env.QA_SCREENSHOT_DIR||path.join(os.tmpdir(),"dnd5r-feat-purpose-navigation");
fs.mkdirSync(QA_SCREENSHOT_DIR,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
 try {
 for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:900}});
 page.setDefaultTimeout(9000);const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(QA_URL,{waitUntil:"networkidle",timeout:30000});
 await page.waitForSelector("#firstVisitModal.open,#rulesetModal.open",{timeout:10000}).catch(()=>{});if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
 if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
 if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
 await page.evaluate(()=>{S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="\u6cd5\u5e2b");S.level=4;S.classLevels={"\u6cd5\u5e2b":4};S.asi={};S.base={str:10,dex:14,con:13,int:15,wis:12,cha:15};S.sub=0;go(5)});
 const coverage=await page.evaluate(()=>({core:Object.keys(window.ZIZI_5R_FEAT_RULES).length,meta:Object.keys(window.ZIZI_FEAT_PURPOSE_5R).length,match:Object.keys(window.ZIZI_5R_FEAT_RULES).every(k=>k in window.ZIZI_FEAT_PURPOSE_5R),coreCount:GFEATS_2024.length,groups:Object.groupBy(Object.keys(window.ZIZI_FEAT_PURPOSE_5R),featPurpose5R)}));
 assert.equal(coverage.core,75);assert.equal(coverage.meta,75);assert(coverage.match);assert.equal(coverage.coreCount,102); // 43 PHB + 59 expansion general, including 5 public WoW
 const expansion=await page.evaluate(()=>{const rows=FeatExpansion2024.catalog();return {
  official:rows.filter(f=>f.source==="frhof-2025").length,au:rows.filter(f=>f.source==="arcana-unleashed").length,doki:rows.filter(f=>f.source==="doki-v9.1").length,wow:rows.filter(f=>f.source==="wow").length,au2026:rows.filter(f=>f.source==="au-2026").length,rthw:rows.filter(f=>f.source==="rthw-2026").length,wowIds:rows.filter(f=>f.source==="wow").map(f=>f.id).sort(),wowBoundary:rows.every(f=>FeatExpansion2024.modeAllowed(f,{ruleset:"2024",house:false,wow:true})===(f.source==="wow"&&!f.hold&&!f.presumed)),wowPurpose:rows.filter(f=>f.source==="wow").every(f=>f.category==="general"&&featPurpose5R(f.id)==="combat"&&!f.lifeSlotAllowed&&/WoW/.test(FeatExpansion2024.sourceLabel(f))),
  life:rows.filter(f=>featPurpose5R(f.id)==="life").length,
  combat:rows.filter(f=>featPurpose5R(f.id)==="combat").length,
  general:GFEATS_2024.filter(f=>f.expansion).map(f=>f.id).sort(),
  expected:rows.filter(f=>f.category==="general").map(f=>f.id).sort(),
  blocked:rows.filter(f=>f.hold&&FeatExpansion2024.modeAllowed(f,{ruleset:"2024",house:true})).map(f=>f.id)
 }});
 assert.deepEqual({official:expansion.official,au:expansion.au,doki:expansion.doki,wow:expansion.wow,au2026:expansion.au2026,rthw:expansion.rthw,life:expansion.life,combat:expansion.combat},{official:34,au:0,doki:26,wow:5,au2026:25,rthw:2,life:14,combat:78});
 const wowIds=["wow/clearcasting","wow/elusive-brawler","wow/fingers-of-frost","wow/fists-of-fury","wow/hot-streak"];assert.deepEqual(expansion.wowIds,wowIds);assert(expansion.wowBoundary);assert(expansion.wowPurpose);assert.equal(expansion.general.length,59);assert.deepEqual(expansion.general,expansion.expected);assert.deepEqual(expansion.blocked,[]);
 const binary=await page.evaluate(()=>{
  const ids=Object.keys(window.ZIZI_5R_FEAT_RULES),roles=window.ZIZI_FEAT_PURPOSE_5R;
  const counts=ids.reduce((acc,id)=>(acc[roles[id]]=(acc[roles[id]]||0)+1,acc),{});
  return {counts,unknown:ids.filter(id=>!["life","combat"].includes(roles[id])),
    origin:featSourceLabel5R({id:"crafter"}),
    thirdparty:featSourceLabel5R({id:"mock",source_provenance:{source_type:"third_party",work_title:"Doki Revised Feats for 5th Edition",version:"v9.1",source_url:"https://www.gmbinder.com/share/-M-2WEw7thUuz0wON-pN"}}),
    missing:featSourceLabel5R({id:"unknown",source_provenance:{source_type:"third_party",work_title:"Bad",version:"v1"}}),
    styles:FSTYLES.every(x=>featPurpose5R(x.id)==="combat")
  };
 });
 assert.deepEqual(binary.counts,{life:23,combat:52},"binary classifier must cover all official PHB2024 feats");
 assert.equal(binary.unknown.length,0,"no official feat may be unclassified");
 assert(binary.styles,"all fighting-style feats are combat");
 const semantics=await page.evaluate(()=>{
  const t=FEAT_NAV_TAGS_5R,ids=new Set([...t.life,...t.exploration,...t.social]);
  const failures=[...ids].filter(id=>featPurpose5R(id)!=="life");
  const cases={alert:featPurpose5R("alert"),lucky:featPurpose5R("lucky"),
    speedy:featPurpose5R("speedy"),skulker:featPurpose5R("skulker"),
    boonSpeed:featPurpose5R("boon-of-speed"),warCaster:featPurpose5R("war-caster")};
  return {failures,cases};
 });
 assert.deepEqual(semantics.failures,[],"all Life/Exploration/Social tagged feats must be Life");
 assert.deepEqual(semantics.cases,{alert:"life",lucky:"life",speedy:"life",skulker:"life",boonSpeed:"life",warCaster:"combat"});
 assert(binary.origin.includes("官方")&&binary.origin.includes("2024"));
 assert(binary.thirdparty.includes("第三方")&&binary.thirdparty.includes("Doki")&&binary.thirdparty.includes("v9.1"));
 assert(binary.missing.includes("來源不完整"),"missing third-party provenance must never display as official");
 await page.locator('[data-feat-browse="4"]').click();
 assert.equal(await page.locator('[data-gfeat-edition="official"].active').count(),1);
 await page.locator('[data-gfeat-edition="house"]').click();
 await page.evaluate(()=>{Object.assign(gfeatRefFilter,{category:"all",purpose:"all",source:"all",q:"",eligibleOnly:false});gfeatRefFilter.abilities.clear();renderRef()});
 assert.equal(await page.locator('[data-gfeat-quick="1"]').count(),1);
 const visibleLabels=await page.locator('[data-gf-purpose]').allTextContents();
 assert.deepEqual(visibleLabels,["全部","生活專長","戰鬥專長"],"main feat classification must be Life and Combat only");
 const visibleEligibility=await page.locator('label:has([data-gf-eligible-only])').textContent();
 assert(visibleEligibility?.includes("\u53ea\u986f\u793a\u76ee\u524d\u7b26\u5408\u8cc7\u683c\u7684\u901a\u7528\u5c08\u9577"),"eligibility filter label must display correctly");
 const eligibleSize=await page.locator('label:has([data-gf-eligible-only])').evaluate(e=>{
   const rect=e.getBoundingClientRect(),parent=e.parentElement?.getBoundingClientRect(),css=getComputedStyle(e);
   const lineHeight=parseFloat(css.lineHeight)||parseFloat(css.fontSize)*1.35;
   return {width:rect.width,height:rect.height,parentWidth:parent?.width??0,lineHeight};
 });
 assert(eligibleSize.height<=eligibleSize.lineHeight*1.65&&eligibleSize.width<=eligibleSize.parentWidth+2,"eligibility text wrapped or overflowed: "+JSON.stringify(eligibleSize));
 const noticeText=await page.locator('[data-gfeat-quick] > p.ref-quick-note').first().textContent();
 assert(noticeText?.includes("不新增免費專長名額"),"house guidance must not promise free feat slots");
 assert(!/[?]{2,}|\uFFFD/.test(visibleLabels.join(" ")+visibleEligibility+noticeText),"No mojibake in new filter labels");
 const officialOrigin=page.locator('[data-gfeat-id="crafter"] [data-feat-source]');
 assert((await officialOrigin.textContent()).includes("官方"),"visible feat source needed");
 assert((await officialOrigin.textContent()).includes("2024"));
 await page.locator('[data-gf-source="wow"]').click();assert.deepEqual((await page.locator('tr[data-gfeat-id]').evaluateAll(rows=>rows.map(e=>e.dataset.gfeatId))).sort(),wowIds);const wowLabels=await page.locator('tr[data-gfeat-id] [data-feat-source]').allTextContents();assert.equal(wowLabels.length,5);assert(wowLabels.every(t=>/WoW/.test(t)));await page.locator('[data-gf-purpose="life"]').click();assert.equal(await page.locator('tr[data-gfeat-id]').count(),0);await page.locator('[data-gf-purpose="combat"]').click();assert.deepEqual((await page.locator('tr[data-gfeat-id]').evaluateAll(rows=>rows.map(e=>e.dataset.gfeatId))).sort(),wowIds);await page.locator('[data-gf-purpose="all"]').click();await page.locator('[data-gf-source="all"]').click();
 await page.locator('[data-gf-purpose="life"]').click();
 assert.equal(await page.locator('[data-gfeat-id="chef"]').count(),1,"Chef is life");
 assert.equal(await page.locator('[data-gfeat-id="actor"]').count(),1,"Actor is life, not a third main category");
 assert.equal(await page.locator('[data-gfeat-id="sentinel"]').count(),0,"Sentinel is combat");
 assert.equal(await page.locator('[data-gfeat-id="lucky"]').count(),1,"Social/Exploration-tagged Lucky is Life");
 assert.equal(await page.locator('[data-gfeat-id="alert"]').count(),1,"Exploration-tagged Alert is Life");
 await page.locator('[data-gf-purpose="combat"]').click();
 assert.equal(await page.locator('[data-gfeat-id="sentinel"]').count(),1);
 assert.equal(await page.locator('[data-gfeat-id="actor"]').count(),0,"Actor is not combat");
 assert.equal(await page.locator('[data-gfeat-id="lucky"]').count(),0,"Lucky classified as Life");
 assert.equal(await page.locator('[data-gfeat-id="alert"]').count(),0,"Alert classified as Life");
 assert.equal(await page.locator('[data-gfeat-id="magic-initiate"]').count(),1,"Magic Initiate is Combat; magic remains a secondary tag");
 await page.locator('[data-gf-purpose="all"]').click();
 assert.equal(await page.locator('[data-feat-tree-preview]').count(),0);
 for(const ability of ["str","dex","con","int","wis","cha","none"]){
   await page.locator('[data-gf-ability="all"]').click();
   await page.locator('[data-gf-ability="'+ability+'"]').click();
   const r=await page.evaluate(ability=>({actual:[...document.querySelectorAll('tr[data-gfeat-id]')].map(e=>e.dataset.gfeatId),expected:featReferenceRows5R().filter(f=>f.category===gfeatRefFilter.category||gfeatRefFilter.category==="all").filter(f=>ability==="none"?gfeatAbilities5R(f).length===0:gfeatAbilities5R(f).includes(ability)).map(f=>f.id||f.n)}),ability);
   assert.deepEqual(r.actual,r.expected,"ability filter "+ability);
 }
 await page.locator('[data-gf-ability="all"]').click();
 await page.locator('[data-gf-ability="str"]').click();
 await page.locator('[data-gf-ability="dex"]').click();
 const multi=await page.evaluate(()=>({
  selected:[...gfeatRefFilter.abilities],
  actual:[...document.querySelectorAll('tr[data-gfeat-id]')].map(e=>e.dataset.gfeatId),
  expected:featReferenceRows5R().filter(f=>["str","dex"].some(ab=>gfeatAbilities5R(f).includes(ab))).map(f=>f.id||f.n)
 }));
 assert.deepEqual(multi.selected,["str","dex"],"multi-select must retain both pressed attributes");
 assert.deepEqual(multi.actual,multi.expected,"multi-select uses union, not intersection");
 await page.locator('[data-gf-ability="all"]').click();
 await page.locator('[data-gf-purpose="life"]').click();
 await page.locator('[data-gf-ability="cha"]').click();
 const combo=await page.evaluate(()=>({actual:[...document.querySelectorAll('tr[data-gfeat-id]')].map(e=>e.dataset.gfeatId),expected:featReferenceRows5R().filter(f=>f.category===gfeatRefFilter.category||gfeatRefFilter.category==="all").filter(f=>featPurposeMatches5R(f.id,"life")&&gfeatAbilities5R(f).includes("cha")).map(f=>f.id||f.n)}));
 assert.deepEqual(combo.actual,combo.expected);
 await page.locator('[data-gf-purpose="all"]').click();
 await page.locator('[data-gf-ability="all"]').click();
 await page.screenshot({path:path.join(QA_SCREENSHOT_DIR,"reference-no-tree-"+width+".png"),fullPage:false});
 await page.locator('[data-gf-purpose="all"]').click();
 for(const [purpose,id] of [["combat","war-caster"],["life","observant"],["life","actor"]]){
   await page.locator('[data-gf-purpose="'+purpose+'"]').click();
   assert.equal(await page.locator('[data-gfeat-id="'+id+'"]').count(),1,purpose+" "+id);
 }
 await page.locator('[data-gf-purpose="all"]').click();
 await page.locator('[data-gfeat-edition="official"]').click();
 await page.locator('[data-gf-eligible-only]').check();
 assert.equal(await page.locator('[data-gfeat-id="actor"]').count(),1,"CHA15 eligible");
 await page.evaluate(()=>{S.base.cha=8;renderRef()});
 assert.equal(await page.locator('[data-gfeat-id="actor"]').count(),0,"CHA8 forbidden");
 await page.locator('[data-gf-eligible-only]').uncheck();
 await page.evaluate(()=>{S.base.cha=15;renderRef()});
 await page.locator('#gfeatRefQ').fill("Actor");
 await page.waitForFunction(()=>document.querySelectorAll('[data-gfeat-id]').length===1&&document.querySelector('[data-gfeat-id="actor"]'));
 await page.locator('[data-gfeat-id="actor"] [data-feat-import]').click();
 assert.equal(await page.evaluate(()=>S.step),5);
 assert.equal(await page.evaluate(()=>S.asi[4]?.feat),"\u6f14\u54e1");
 const select=page.locator('[data-asilv="4"] [data-role="feat"]');
 assert.equal(await select.inputValue(),"\u6f14\u54e1");
 const all=await select.evaluate(e=>({groups:[...e.querySelectorAll("optgroup")].map(g=>g.label),values:[...e.querySelectorAll("option")].filter(o=>o.value).map(o=>o.value)}));
 assert.deepEqual(all.groups,["生活專長","戰鬥專長"],"upgrade feat chooser must have exactly two life/combat groups");
 assert.equal(all.values.length,new Set(all.values).size);
 // 官方模式：PHB+費倫擴充全在下拉；Doki 第三方不出現（房規限定）
 const missing=await page.evaluate(values=>({missing:GFEATS_2024.filter(f=>f.source!=="doki-v9.1"&&!values.includes(f.n)).map(f=>[f.id,f.n]),unexpected:GFEATS_2024.filter(f=>f.source==="doki-v9.1"&&values.includes(f.n)).map(f=>[f.id,f.n])}),all.values);assert.deepEqual(missing,{missing:[],unexpected:[]});
 const normalModeChecks=await select.evaluate(e=>({actual:[...e.options].filter(o=>o.value).map(o=>[o.value,o.disabled]),expected:GFEATS_2024.filter(f=>!f.expansion||f.source!=="doki-v9.1").map(f=>[f.n,!!featEligibility2024(f,4)&&S.asi[4]?.feat!==f.n])}));for(const [n,disabled] of normalModeChecks.expected)assert.deepEqual(normalModeChecks.actual.find(x=>x[0]===n),[n,disabled],n);
 const sourceIsolation=await page.evaluate(()=>{
  const prior=location.href;try{const u=new URL(prior);u.searchParams.set("wow-private","1");history.replaceState(null,"",u);renderLevel();const el=document.querySelector('[data-asilv="4"] [data-role="feat"]'),values=[...el.options].map(o=>o.value);return {wow:expansionModeContext5R().wow,expansions:GFEATS_2024.filter(f=>f.expansion&&values.includes(f.n)).map(f=>f.id).sort(),disabledWrong:[...el.options].filter(o=>o.value&&o.value!==S.asi[4]?.feat&&o.disabled!==!!featEligibility2024(GFEATS_2024.find(f=>f.n===o.value),4)).map(o=>o.value)}}finally{history.replaceState(null,"",prior);renderLevel()}
 });
 assert.deepEqual(sourceIsolation,{wow:true,expansions:wowIds,disabledWrong:[]});

 let save=await page.evaluate(()=>JSON.parse(JSON.stringify(serialize())));
 await page.evaluate(x=>{deserialize(x);renderLevel()},save);
 assert.equal(await page.evaluate(()=>S.asi[4]?.feat),"\u6f14\u54e1");
 await page.screenshot({path:path.join(QA_SCREENSHOT_DIR,"upgrade-"+width+".png"),fullPage:false});
 assert((await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=2);
 assert.deepEqual(errors,[]);
 console.log("PASS",width,"75 stable IDs / life+combat filters / six ability filters / no tree / English lookup / original ASI selection+serialize/deserialize");
 await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});