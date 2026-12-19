"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{
  try{
  const requested=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
  let target=path.resolve(root,"."+requested);
  if(!target.startsWith(path.resolve(root)+path.sep))throw Error("404");
  if(fs.statSync(target).isDirectory())target=path.join(target,"index.html");
  if(!fs.statSync(target).isFile())throw Error("404");
  res.setHeader("Content-Type",types[path.extname(target)]||"application/octet-stream");fs.createReadStream(target).pipe(res)}
  catch{res.writeHead(404);res.end("not found")}
});
(async()=>{await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.QA_BROWSER||undefined});
try{for(const width of [320,390,1440]){
const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"}),errors=[];
page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());page.setDefaultTimeout(15000);
await page.goto("http://127.0.0.1:"+server.address().port+"/index.html?view=creator",{waitUntil:"domcontentloaded"});
if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
if(!(await page.locator("#rulesetModal.open").count()))await page.locator("#btnRuleset").click();
await page.locator("#rulesetModal.open #wowDlcEntry").click();
await page.waitForFunction(()=>new URL(location.href).searchParams.get("wow-private")==="1");
const state=await page.evaluate(()=>({
 chooser:document.getElementById("rulesetModal").classList.contains("open"),
 preview:document.getElementById("wowDlcReadiness").open,
 badge:document.getElementById("rulesetBadge").textContent,
 gate:!document.getElementById("wowDlcInlineAccess").hidden,
 gateBody:document.body.classList.contains("wow-private-awaiting"),
 classGrid:document.getElementById("classGrid").getBoundingClientRect().width,
 nav:document.getElementById("stepNav").getBoundingClientRect().width,
 step:S.step,house:S.houseP0,
 cta:(()=>{const l=document.querySelector("#wowDlcInlineAccess .wow-dlc-authorized-link"),r=l.getBoundingClientRect();return {href:l.href,visible:r.width>0&&r.height>=40}})(),
 overflow:document.documentElement.scrollWidth>window.innerWidth+2
}));
assert.equal(state.chooser,false,"WoW mode must close choice modal");assert.equal(!!state.preview,false,"no old popup");
assert.match(state.badge,/WoW/);assert.equal(state.gate,true);assert.equal(state.gateBody,true);
assert.equal(state.classGrid,0,"unlicensed core choices must remain hidden");assert.equal(state.nav,0);
assert.equal(state.step,0);assert.equal(state.house,null);
assert.match(state.cta.href,/cloud-vault\/\?wow-creator=1#wow-campaign-setup$/);
assert.equal(state.cta.visible,true);
assert.equal(state.overflow,false,"mobile horizontal clipping");
await page.locator("#btnRuleset").click();
assert(await page.locator('#rulesetModal.open [data-ruleset="2014"]').isHidden());
await page.locator('#rulesetModal.open [data-ruleset="2024"]').click();
assert.equal(await page.evaluate(()=>S.ruleset),"2024");assert.equal(new URL(page.url()).searchParams.get("wow-private"),null);
assert.equal(await page.locator("#wowDlcInlineAccess").isHidden(),true);
assert.equal(await page.locator("#classGrid").isVisible(),true);
await page.locator("#btnRuleset").click();await page.locator("#houseRulesEntry").click();
assert.match(await page.locator("#rulesetBadge").innerText(),/房規/);
await page.locator("#btnRuleset").click();await page.locator("#wowDlcEntry").click();
assert.match(await page.locator("#rulesetBadge").innerText(),/WoW/);
assert.equal(await page.evaluate(()=>S.houseP0),null);
assert.equal(await page.locator("#wowDlcInlineAccess").isVisible(),true);
assert.deepEqual(errors,[],"no browser JS error");
const navResult=await Promise.all([
  page.waitForNavigation({waitUntil:"domcontentloaded"}),
  page.locator("#wowDlcInlineAccess .wow-dlc-authorized-link").click()
]);
assert.equal(navResult[0]?.status(),200,"the campaign authorization destination must really exist");
assert.equal(new URL(page.url()).searchParams.get("wow-creator"),"1");
assert.equal(new URL(page.url()).hash,"#wow-campaign-setup");
assert.ok(await page.locator("#root").count(),"cloud vault application shell must load");
if(process.env.QA_SHOT_OUT){fs.mkdirSync(process.env.QA_SHOT_OUT,{recursive:true});await page.screenshot({path:path.join(process.env.QA_SHOT_OUT,"oneclick-"+width+".png"),fullPage:false})}
console.log("PASS WoW chooser",width,"native close, inline scoped gate, official 5R exit, House retained and no JSON modal");
await page.close();
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1;});
