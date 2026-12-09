"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{
 try{const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname),file=path.resolve(root,"."+pathname);
 if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error("404");
 res.setHeader("Content-Type",types[path.extname(file)]||"application/octet-stream");fs.createReadStream(file).pipe(res);
 }catch(_){res.writeHead(404);res.end("not found")}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const url=new URL("index.html?view=creator",process.env.QA_BASE||"http://127.0.0.1:"+server.address().port+"/").href;
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_BROWSER||undefined});
 try{
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(10000);
  await page.goto(url,{waitUntil:"domcontentloaded"});
  await page.locator("#firstVisitBeginner").click();
  await page.locator('#rulesetModal.open [data-ruleset="2024"]').click();
  await page.locator("#firstVisitStartGuide").click();
  // Only set the synthetic class and stage. All house and guide buttons are clicked in the real DOM.
  await page.evaluate(()=>{resetState();S.ruleset="2024";syncRulesetUI();
   S.cls=CLASSES.find(x=>x.n==="戰士");S.classLevels={"戰士":1};S.classConfirmed=true;
   S.level=1;S.method="array";renderMethod();go(2);update();
  });
  if(width>=700)await page.locator("#academyCoachLocate").click();
  await page.waitForFunction(()=>document.querySelector(".dnd5r-guide-focus")?.id==="methodTabs");
  const focus=()=>page.evaluate(()=>document.querySelector(".dnd5r-guide-focus")?.id||"");
  assert.equal(await focus(),"methodTabs","guide step2 starts with method choice");
  // Official 2024 journey keeps its original order; pause the coach to opt in via native UI.
  await page.locator("#academyCoachToggle").click();
  assert(await page.locator("#journeyShade").isHidden());
  await page.locator("#enableHouseP0").click();
  assert.equal(await page.evaluate(()=>houseP0Enabled()),true,"real click must enable opt-in house");
  const note=await page.locator("#houseP0ModeNote").innerText();
  assert(/v12|雲端/.test(note)&&!/v0\.48/.test(note),"v12 Cloud limitation must be visible: "+note);
  await page.locator("#academyCoachToggle").click();
  if(width>=700)await page.locator("#academyCoachLocate").click();
  if(width<700)await page.waitForFunction(()=>document.querySelector(".dnd5r-guide-focus")?.id==="methodTabs");
  let found=false;
  for(let i=0;i<7;i++){
   if(await focus()==="methodTabs"){found=true;break;}
   if(width<700||!await page.locator("#journeyBack").isEnabled())break;
   await page.locator("#journeyBack").click();
  }
  assert(found,"guide must point at existing method tabs");
  await page.locator("#houseOrderedMethod").click();
  if(width>=700)await page.locator("#academyCoachLocate").click();
  await page.waitForFunction(()=>document.querySelector(".dnd5r-guide-focus")?.id==="houseRollGroups");
  assert.equal(await focus(),"houseRollGroups","guide must point to the one-time two-group roll");
  await page.locator("#houseRollGroups").click();
  if(width>=700)await page.locator("#academyCoachLocate").click();
  await page.waitForFunction(()=>document.querySelector(".dnd5r-guide-focus")?.id==="houseOrderedArea");
  const group=await focus();
  assert.equal(group,"houseOrderedArea","guide must point to selecting a complete group: "+group);
  await page.locator('#houseOrderedArea [data-house-group="0"]').click();
  assert.equal(await page.evaluate(()=>S.houseP0.choice!==null),true);
  assert.deepEqual(errors,[]);
  console.log("PASS "+width+" live Academy -> House opt-in -> ordered groups, Cloud v12 warning");
  await page.close();
 }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
