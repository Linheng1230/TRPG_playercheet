"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
const base=(process.env.QA_BASE||"http://127.0.0.1:18899").replace(/\/$/,"");
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined});
 const output=process.env.QA_UX_SCREENSHOTS;
 if(output)fs.mkdirSync(output,{recursive:true});
 try{
  for(const width of [320,390,1440,2048]){
   const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<600});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(base+"/index.html?view=creator",{waitUntil:"load"});
   for(const sel of ["#firstVisitExpert","#closeRuleset"])if(await page.locator(sel).isVisible())await page.locator(sel).click();
   assert.equal(await page.locator('link[href*="house-rules-ui-polish"]').evaluate(el=>!!el.sheet),true);
   assert.equal(await page.locator('link[href*="play-status-ui-polish"]').evaluate(el=>!!el.sheet),true);
   await page.evaluate(()=>{
    resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="戰士");S.classConfirmed=true;S.classLevels={戰士:1};
    S.sp=SPECIES[0];S.bg=BACKGROUNDS[0];go(2);
   });
   await page.locator("#enableHouseP0").click();
   assert.equal(await page.locator("#houseP0Mode").getAttribute("data-house-active"),"true");
   await page.locator("#houseOrderedMethod").click();
   await page.locator("#houseRollGroups").click();
   const groups=page.locator("[data-house-ability-row]");
   assert.equal(await groups.count(),2);
   for(const row of await groups.all()){
    assert.equal(await row.locator("[data-house-ability-values] > span").count(),6);
    assert((await row.locator("[data-house-group]").boundingBox()).height>=43.5);
   }
   if(output)await page.locator("#houseOrderedArea").screenshot({path:path.join(output,`house-groups-${width}.png`)});
   await groups.nth(1).locator("[data-house-group]").click();
   assert.equal(await page.locator("[data-house-selected]").count(),1);
   assert.equal(await page.evaluate(()=>S.houseP0.choice),1);
   assert.equal(await page.locator("[data-house-group]:enabled").count(),0);
   await page.evaluate(()=>go(5));
   await page.locator("#lvUp").click();
   const hpPanel=page.locator("[data-house-hp-panel]");
   assert(await hpPanel.isVisible());
   assert((await hpPanel.locator("[data-house-hp-fixed='2']").boundingBox()).height>=43.5);
   await hpPanel.locator("[data-house-hp-fixed='2']").click();
   assert.match(await hpPanel.innerText(),/固定值.+已確認/);
   const hpBefore=await page.evaluate(()=>{
    S.level=4;S.classLevels={戰士:4};
    S.houseP0.hp[2]={mode:"roll",roll:{first:[1,1,4],extra:[1,6]}};
    S.houseP0.hp[3]={mode:"roll",roll:{first:[7],extra:null}};
    S.houseP0.hp[4]={mode:"roll",roll:{first:[1,5],extra:[5]}};
    S.hpMode="roll";
    const before=[hpTotal(),JSON.stringify(S.houseP0.hp)];
    go(5);return before;
   });
   const records=hpPanel.locator(".hlab");
   assert.equal(await records.count(),3);
   const geometry=await records.evaluateAll(rows=>rows.map(row=>{
    const r=row.getBoundingClientRect();return {width:r.width,height:r.height,scroll:row.scrollWidth,client:row.clientWidth};
   }));
   assert(geometry.every(r=>r.width>170&&r.height<115&&r.scroll<=r.client+1),JSON.stringify(geometry));
   assert.match(await records.nth(0).innerText(),/1→1→4.*1→6.*已確認/s);
   assert.deepEqual(await page.evaluate(()=>[hpTotal(),JSON.stringify(S.houseP0.hp)]),hpBefore,"visual rendering does not change finalized rolls or HP");
   if(output)await hpPanel.screenshot({path:path.join(output,`house-hp-records-${width}.png`)});

   await page.evaluate(()=>{document.querySelector("#fName").value="測試角色｜群星下的行旅者";go(11)});
   const play=page.locator('#playStatusBody[data-house-play="true"]');
   assert.match(await play.locator(".ps-hero").innerText(),/2024 房規/);
   const rail=play.locator(".ps-jump-scroll");
   assert.equal((await rail.locator("button").first().innerText()).trim(),"行動速查");
   assert.equal(await rail.getByRole("button",{name:"英雄激勵",exact:true}).count(),1);
   const before=await page.evaluate(()=>S.play.hp);
   const dmg=play.locator(".ps-run-hud [data-ps-action='damage1']");
   assert((await dmg.boundingBox()).height>=43.5);
   await dmg.click();
   assert.equal(await page.evaluate(()=>S.play.hp),before-1);
   await play.locator("[data-ps-action='undo']").click();
   assert.equal(await page.evaluate(()=>S.play.hp),before);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),"page overflows");
   if(output)await play.locator(".ps-run-hud").screenshot({path:path.join(output,`play-hud-${width}.png`)});
   await page.evaluate(()=>{resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="戰士");S.classLevels={戰士:1};S.base={str:15,dex:12,con:14,int:10,wis:10,cha:10};go(11)});
   assert.equal(await play.count(),0);
   assert.doesNotMatch(await page.locator("#playStatusBody .ps-hero").innerText(),/房規/);
   assert.deepEqual(errors,[]);
   console.log("HOUSE_PLAY_UI_PASS "+width+"px");
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
