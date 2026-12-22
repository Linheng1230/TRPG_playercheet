"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright"),core=require("../assets/shared-dice-core.js");
(async()=>{const b=await chromium.launch({headless:true,...(process.platform==="win32"?{executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe"}:{})});let checks=0;
try{
 const p=await b.newPage();
 await p.goto("https://5rtool-tw.pages.dev/spells",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>typeof Renderer!=="undefined"&&Renderer.dice?.lang?.getTree3&&typeof RollerUtil!=="undefined",{timeout:30000});
 const samples=[["1d20+5",[12]],["2d20kh1+3",[4,17]],["2d20kl1-1",[4,17]],["9d6",[1,2,3,4,5,6,1,2,3]],["2d6+1d8+3",[2,4,8]],["4d6dl1",[1,4,5,6]],["2*(1d4+2)",[3]],["2d6r1",[1,4,5]],["1d6x6",[6,2]],["3d6cs>=4",[2,4,6]]];
 for(const [expression,values] of samples){
  let i=0;const a=core.roll(expression,{rng:()=>values[i++]});
  const n=await p.evaluate(({expression,values})=>{const old=RollerUtil.randomise;let i=0;try{RollerUtil.randomise=()=>values[i++];const ast=Renderer.dice.lang.getTree3(expression,false);const meta={};const total=ast.tree.evl(meta);return {total,count:i,text:(meta.text||[]).join(""),md:(meta.md||[]).join("")};}finally{RollerUtil.randomise=old;}},{expression,values});
  assert.equal(n.total,a.total,expression);assert.equal(n.count,values.length,expression);assert.equal(n.text,a.detail,expression);assert.equal(n.md,a.detailMarkdown,expression);checks+=4;
 }
 console.log(JSON.stringify({pass:true,checks,source:"live 5Rtool native vs creator candidate",version:core.version}));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
