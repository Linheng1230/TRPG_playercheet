"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
const base=(process.env.QA_BASE||"http://127.0.0.1:18521/").replace(/\/?$/,"/");
const out=process.env.QA_OUT_DIR||"D:/Tools/zizi-ai-runtime/trpg-playercheet-qa/academy-first-d20-20261205";

const contrast=(front,back)=>{
 const lum=s=>{const rgb=(s.match(/\d+(?:\.\d+)?/g)||[]).slice(0,3).map(Number);assert.equal(rgb.length,3,"expected CSS rgb color");return rgb.reduce((n,v,i)=>n+([.2126,.7152,.0722][i])*(v/255<=.04045?v/255/12.92:Math.pow((v/255+.055)/1.055,2.4)),0)};
 const x=lum(front),y=lum(back);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
};

(async()=>{
 const launch={headless:true};
 const brave=process.env.QA_BRAVE||(process.platform==="win32"?"C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe":null);
 if(brave&&fs.existsSync(brave))launch.executablePath=brave;
 const browser=await chromium.launch(launch);
 const results=[];fs.mkdirSync(out,{recursive:true});
 try{
  for(const width of [320,390,1440]){
   const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:"block",reducedMotion:"reduce"});
   const page=await context.newPage();const errors=[];
   page.on("pageerror",e=>errors.push(String(e.message)));
   const response=await page.goto(base+"academy.html?step=lesson.welcome",{waitUntil:"networkidle",timeout:40000});
   assert.equal(response.status(),200);
   await page.locator("#academyRollD20").waitFor({state:"visible"});
   const sharedCore=await page.evaluate(()=>{
    const core=window.SharedDiceCore;
    if(!core||typeof core.roll!=="function")return null;
    const originalRoll=core.roll;
    window.__academyDiceCoreExpressions=[];
    window.SharedDiceCore={...core,roll(expression){window.__academyDiceCoreExpressions.push(expression);return originalRoll(expression)}};
    return {version:core.version};
   });
   assert(sharedCore?.version?.startsWith("native-2.28.1-"),"academy must load the already-shared dice core");
   const meta=await page.evaluate(()=>{
    const text=(selector)=>document.querySelector(selector)?.textContent||"";
    const cs=sel=>{const s=getComputedStyle(document.querySelector(sel));return {font:s.fontSize,lineHeight:s.lineHeight,background:s.backgroundColor,color:s.color}};
    return {welcome:text("#academyContentTitle"),intro:text("#academyFirstDiceLesson"),links:[["#academyContinueQuiz","./academy.html?step=quiz.intro"],["#academyChooseRules","./index.html?view=creator"]].map(([sel,href])=>document.querySelector(sel)?.getAttribute("href")===href),scrollWidth:document.documentElement.scrollWidth,styles:{roll:cs(".academy-d20-number-roll"),bonus:cs(".academy-d20-number-bonus"),dc:cs(".academy-d20-target"),paragraph:{...cs(".academy-d20-explain p"),background:cs(".academy-first-dice").background}},storage:JSON.stringify({...localStorage})};
   });
   assert(meta.intro.includes("二十面骰")&&meta.intro.includes("DM（主持人）")&&meta.intro.includes("敏捷（隱匿）檢定")&&meta.intro.includes("沒有隱匿熟練"));
   assert(meta.intro.includes("有對應熟練才加熟練加值")&&meta.intro.includes("能力檢定擲出 20 不一定成功")&&meta.intro.includes("護甲等級（AC）"));
   assert(!/(藍色|綠色|橘色)/.test(meta.intro),"colours clarify the UI, not the reading instructions");
   assert.deepEqual(await page.locator(".academy-d20-number-label").allTextContents(),["骰點","敏捷調整值","總計"]);
   assert.equal(await page.locator(".academy-d20-number-bonus strong").textContent(),"2","addition sign shown only once");
   assert.equal(await page.locator(".academy-d20-target").textContent(),"難度（DC）12：總計達到 12 就成功。");
   assert.equal(await page.locator("#academyD20Feedback").textContent(),"","no redundant pre-roll instructions");
   assert(meta.links.every(Boolean),"existing creators and quiz links must remain unchanged");
   assert((await page.locator("#academyRollJump").getAttribute("href"))==="#academyFirstDiceLesson","quick CTA jumps to teaching activity");
   assert(meta.styles.roll.background!==meta.styles.bonus.background&&meta.styles.bonus.background!==meta.styles.dc.background,"colours must encode distinct meanings");
   assert(parseFloat(meta.styles.paragraph.font)>=15.5,"main lesson paragraph not tiny");
   for(const key of ["roll","bonus","dc","paragraph"]){assert(contrast(meta.styles[key].color,meta.styles[key].background)>=4.5,"colour contrast below WCAG AA: "+key)}
   assert(meta.scrollWidth<=width+1,"whole page overflows before rolling");
   const outcomes=new Set();
   for(let i=0;i<35;i++){
    await page.locator("#academyRollD20").click();
    const result=await page.evaluate(()=>{
      const n=Number(document.querySelector("#academyD20Rolled").textContent);
      const sum=Number(document.querySelector("#academyD20Total").textContent);
      const f=document.querySelector("#academyD20Feedback");
      return {n,sum,outcome:f.dataset.outcome,feedback:f.textContent,aria:f.getAttribute("aria-live"),scrollWidth:document.documentElement.scrollWidth};
    });
    assert(Number.isInteger(result.n)&&result.n>=1&&result.n<=20);
    assert.equal(result.sum,result.n+2);
    assert.equal(result.outcome,result.sum>=12?"success":"failure");
    assert.equal(result.feedback,result.outcome==="success"?"成功，你溜過橋了。":"失敗，哥布林發現你了。");
    assert.equal(result.aria,"polite");
    assert(result.scrollWidth<=width+1,"roll creates horizontal overflow");
    outcomes.add(result.outcome);
   }
   const sharedCalls=await page.evaluate(()=>window.__academyDiceCoreExpressions);
   assert.equal(sharedCalls.length,35,"every tutorial roll must call the common core exactly once");
   assert(sharedCalls.every(expression=>expression==="1d20"),"tutorial should use the shared 1d20 expression");
   assert(outcomes.has("success")&&outcomes.has("failure"),"both success and failure must be observable during 35 actual rolls");
   await page.evaluate(()=>{window.SharedDiceCore=undefined});
   await page.locator("#academyRollD20").click();
   const missingCore=await page.evaluate(()=>({outcome:document.querySelector("#academyD20Feedback").dataset.outcome,feedback:document.querySelector("#academyD20Feedback").textContent,face:document.querySelector("#academyD20Rolled").textContent,total:document.querySelector("#academyD20Total").textContent}));
   assert.equal(missingCore.outcome,"error","missing core must not silently use another RNG");
   assert(missingCore.feedback.includes("擲骰暫時無法使用"));
   assert.equal(missingCore.face,"？");assert.equal(missingCore.total,"？");
   const after=await page.evaluate(()=>JSON.stringify({...localStorage}));
   assert.equal(after,meta.storage,"dice exercise must not save or modify localStorage");
   const imageName="academy-d20-"+width+".png";
   await page.screenshot({path:path.join(out,imageName),fullPage:true});
   assert.deepEqual(errors,[],"browser errors");
   results.push({width,rolls:35,observed:[...outcomes],overflow:0,styles:meta.styles,screenshot:imageName,pass:true});
   await context.close();
  }
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"block"});
  const p=await context.newPage();
  for(const step of ["quiz.intro","practice.intro"]){
   await p.goto(base+"academy.html?step="+step,{waitUntil:"networkidle",timeout:40000});
   assert.equal(await p.locator("#academyFirstDiceLesson").count(),0,step+" must not include tutorial mini-game");
   assert((await p.locator("#academyContentTitle").textContent()).length>0);
  }
  await context.close();
 }finally{await browser.close()}
 fs.writeFileSync(path.join(out,"result.json"),JSON.stringify({result:"PASS",results},null,2));
 console.log("ACADEMY_FIRST_D20_PASS",JSON.stringify({sizes:results.map(r=>r.width),realRolls:results.reduce((s,r)=>s+r.rolls,0),quizAndPracticeUnaffected:true}));
})().catch(e=>{console.error("ACADEMY_FIRST_D20_FAIL",e?.stack||e);process.exitCode=1});
