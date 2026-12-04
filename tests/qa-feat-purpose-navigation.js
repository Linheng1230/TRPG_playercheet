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
 if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
 if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
 await page.evaluate(()=>{S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="\u6cd5\u5e2b");S.level=4;S.classLevels={"\u6cd5\u5e2b":4};S.asi={};S.base={str:10,dex:14,con:13,int:15,wis:12,cha:15};S.sub=0;go(5)});
 const coverage=await page.evaluate(()=>({core:Object.keys(window.ZIZI_5R_FEAT_RULES).length,meta:Object.keys(window.ZIZI_FEAT_PURPOSE_5R).length,match:Object.keys(window.ZIZI_5R_FEAT_RULES).every(k=>k in window.ZIZI_FEAT_PURPOSE_5R),coreCount:GFEATS_2024.length,groups:Object.groupBy(Object.keys(window.ZIZI_FEAT_PURPOSE_5R),featPurpose5R)}));
 assert.equal(coverage.core,75);assert.equal(coverage.meta,75);assert(coverage.match);assert.equal(coverage.coreCount,43);
 await page.locator('[data-feat-browse="4"]').click();
 assert.equal(await page.locator('[data-gfeat-quick="1"]').count(),1);
 const visibleLabels=await page.locator('[data-gf-purpose]').allTextContents();
 assert.deepEqual(visibleLabels,["\u5168\u90e8", "\u6230\u9b25", "\u9b54\u6cd5", "\u751f\u6d3b", "\u63a2\u7d22", "\u793e\u4ea4"],"purpose buttons must display Traditional Chinese, no ??");
 const visibleEligibility=await page.locator('label:has([data-gf-eligible-only])').textContent();
 assert(visibleEligibility?.includes("\u53ea\u986f\u793a\u76ee\u524d\u7b26\u5408\u8cc7\u683c\u7684\u901a\u7528\u5c08\u9577"),"eligibility filter label must display correctly");
 const eligibleSize=await page.locator('label:has([data-gf-eligible-only])').evaluate(e=>{
   const rect=e.getBoundingClientRect(),parent=e.parentElement?.getBoundingClientRect(),css=getComputedStyle(e);
   const lineHeight=parseFloat(css.lineHeight)||parseFloat(css.fontSize)*1.35;
   return {width:rect.width,height:rect.height,parentWidth:parent?.width??0,lineHeight};
 });
 assert(eligibleSize.height<=eligibleSize.lineHeight*1.65&&eligibleSize.width<=eligibleSize.parentWidth+2,"eligibility text wrapped or overflowed: "+JSON.stringify(eligibleSize));
 const noticeText=await page.locator('[data-gfeat-quick] > p.ref-quick-note').first().textContent();
 assert(noticeText?.includes("\u4e0d\u65b0\u589e\u5148\u6c7a\u689d\u4ef6"),"guidance must explain filters do not add prerequisites");
 assert(!/[?]{2,}|\uFFFD/.test(visibleLabels.join(" ")+visibleEligibility+noticeText),"No mojibake in new filter labels");
 await page.locator('[data-gf-purpose="life"]').click();
 assert.equal(await page.locator('[data-gfeat-id="chef"]').count(),1,"Chef is life");
 assert.equal(await page.locator('[data-gfeat-id="actor"]').count(),0,"Actor is social, not life");
 assert.equal(await page.locator('[data-gfeat-id="sentinel"]').count(),0,"Sentinel is combat");
 await page.locator('[data-gf-purpose="combat"]').click();
 assert.equal(await page.locator('[data-gfeat-id="sentinel"]').count(),1);
 assert.equal(await page.locator('[data-gfeat-id="actor"]').count(),0,"Actor is not combat");
 assert.equal(await page.locator('[data-gfeat-id="magic-initiate"]').count(),0,"Magic Initiate is magic");
 await page.locator('[data-gf-purpose="all"]').click();
 assert.equal(await page.locator('[data-feat-tree-preview]').count(),0);
 for(const ability of ["str","dex","con","int","wis","cha","none"]){
   await page.locator('[data-gf-ability="'+ability+'"]').click();
   const r=await page.evaluate(ability=>({actual:[...document.querySelectorAll('tr[data-gfeat-id]')].map(e=>e.dataset.gfeatId),expected:featReferenceRows5R().filter(f=>f.category===gfeatRefFilter.category||gfeatRefFilter.category==="all").filter(f=>ability==="none"?gfeatAbilities5R(f).length===0:gfeatAbilities5R(f).includes(ability)).map(f=>f.id||f.n)}),ability);
   assert.deepEqual(r.actual,r.expected,"ability filter "+ability);
 }
 await page.locator('[data-gf-ability="all"]').click();
 await page.locator('[data-gf-purpose="life"]').click();
 await page.locator('[data-gf-ability="cha"]').click();
 const combo=await page.evaluate(()=>({actual:[...document.querySelectorAll('tr[data-gfeat-id]')].map(e=>e.dataset.gfeatId),expected:featReferenceRows5R().filter(f=>f.category===gfeatRefFilter.category||gfeatRefFilter.category==="all").filter(f=>featPurposeMatches5R(f.id,"life")&&gfeatAbilities5R(f).includes("cha")).map(f=>f.id||f.n)}));
 assert.deepEqual(combo.actual,combo.expected);
 await page.locator('[data-gf-purpose="all"]').click();
 await page.locator('[data-gf-ability="all"]').click();
 await page.screenshot({path:path.join(QA_SCREENSHOT_DIR,"reference-no-tree-"+width+".png"),fullPage:false});
 await page.locator('[data-gf-purpose="all"]').click();
 for(const [purpose,id] of [["magic","war-caster"],["exploration","observant"],["social","actor"]]){
   await page.locator('[data-gf-purpose="'+purpose+'"]').click();
   assert.equal(await page.locator('[data-gfeat-id="'+id+'"]').count(),1,purpose+" "+id);
 }
 await page.locator('[data-gf-purpose="all"]').click();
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
 assert(all.groups.includes("\u6230\u9b25")&&all.groups.includes("\u793e\u4ea4")&&all.groups.includes("\u9b54\u6cd5")&&all.groups.includes("\u63a2\u7d22"),"2024 feat groups should reflect actual tags, not Mixed");
 assert.equal(all.values.length,new Set(all.values).size);
 assert.equal(await page.evaluate(values=>GFEATS_2024.every(f=>values.includes(f.n)),all.values),true);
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