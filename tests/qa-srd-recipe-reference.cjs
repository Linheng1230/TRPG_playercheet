"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
 const url=process.env.QA_URL||"http://127.0.0.1:8119/index.html?view=creator";
 const browser=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
 try{
 for(const width of [320,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.goto(url);await page.waitForFunction(()=>typeof serialize==="function");
  const state=await page.evaluate(()=>{
   for(const id of ["rulesetModal","firstVisitModal"])document.getElementById(id)?.classList.remove("open");resetAll();S.ruleset="2024";syncRulesetUI();go(13);
   const {ts,...saved}=serialize();return JSON.stringify({saved,storage:{...localStorage}})
  });
  await page.getByRole("button",{name:"製作配方",exact:true}).click({timeout:3500});
  const card=page.locator("[data-official-craft-recipe]");
  assert.equal(await card.count(),2,"official healing and antitoxin references");
  const antitoxin=card.filter({has:page.getByRole("heading",{name:"解毒劑 · 5R 官方配方",exact:true})});
  for(const x of ["草藥工具","熟練","25 GP","40 小時","附贈動作","1 小時","中毒","優勢"])assert((await antitoxin.innerText()).includes(x),x);
  assert.equal(await antitoxin.getByRole("button").count(),0);
  assert.deepEqual(await page.evaluate(()=>window.HouseRulesP0.professionOfficialRecipes.map(r=>r.id)),["srd52.potion-of-healing"]);
  const healing=card.filter({has:page.getByRole("heading",{name:"治療藥水 · 5R 官方配方",exact:true})});
  for(const x of ["治療藥水","草藥工具","熟練","25 GP","8 小時","2d4＋2","SRD 5.2.1"])assert((await healing.innerText()).includes(x),x);
  assert.match(await healing.getByRole("link",{name:"SRD 5.2.1",exact:true}).getAttribute("href"),/^https:\/\/media\.dndbeyond\.com\/.*SRD_CC_v5\.2\.1\.pdf#page=103$/);
  assert.equal(await card.getByRole("button").count(),0);
  assert.equal(await page.evaluate(()=>{const {ts,...saved}=serialize();return JSON.stringify({saved,storage:{...localStorage}})}),state);
  for(const mode of ["house","wow","2014"]){
   await page.evaluate(mode=>{S.ruleset=mode==="2014"?"2014":"2024";S.houseP0=mode==="house"?{profile:window.HouseRulesP0.PROFILE}:null;S.dlcId=mode==="wow"?"wow-2026":null;syncRulesetUI();activateReferenceCatalog5R(13)},mode);
   assert.equal(await page.getByRole("button",{name:"製作配方",exact:true}).count(),0,mode);
   assert.equal(await card.count(),0,mode);
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("PASS",width);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
