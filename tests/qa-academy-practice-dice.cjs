"use strict";
const assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright");
const adapter=require("../assets/academy-practice-dice-5r.js");
const core=require(process.env.QA_DICE_CORE||path.resolve(__dirname,"../assets/shared-dice-core.js"));
const base=process.env.QA_BASE?.replace(/\/?$/,"/");
if(!base)throw Error("QA_BASE required");
// Use the actual shared parser/evaluator with deterministic RNG only in unit tests.
function run(mode,rolls){
 let i=0;const r=adapter.evaluate({roll:expression=>core.roll(expression,{rng:()=>rolls[i++]})},mode);
 assert.equal(i,rolls.length);return r;
}
assert.equal(run("normal",[10]).success,true);
assert.equal(run("normal",[9]).success,false);
assert.equal(run("advantage",[3,17]).total,20);
assert.equal(run("disadvantage",[3,17]).total,6);
assert.equal(run("attack",[1]).hit,false);
assert.equal(run("attack",[20]).critical,true);
assert.equal(run("attack",[9]).hit,true);
assert.equal(run("attack",[8]).hit,false);
assert.equal(run("damage",[8]).total,11);
assert.equal(run("critical",[8,7]).total,18);
assert.throws(()=>adapter.evaluate({roll:()=>({rolls:[{faces:20,result:9}],total:99})},"normal"));
assert.throws(()=>adapter.evaluate(null,"normal"));
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 try{
  for(const width of [320,390,1440]){
   const c=await browser.newContext({viewport:{width,height:900}});const p=await c.newPage(),errors=[];
   p.on("pageerror",e=>errors.push(e.message));
   try{
    await p.goto(base+"academy.html?step=lesson.welcome",{waitUntil:"networkidle"});
    await p.locator("#academyContinueQuiz").click();await p.locator(".academy-choice").first().click();await p.locator(".academy-nav button").last().click();
    const before=await p.evaluate(()=>({local:Object.fromEntries(Object.entries(localStorage)),session:Object.fromEntries(Object.entries(sessionStorage))}));
    await p.goto(base+"academy.html?step=practice.intro",{waitUntil:"networkidle"});
    assert.equal(await p.evaluate(()=>SharedDiceCore.version),core.version);
    const read=async id=>JSON.parse(await p.locator("#"+id).getAttribute("data-result"));
    for(const mode of ["normal","advantage","disadvantage"]){
     await p.locator("#academyDice-"+mode).click();const r=await read("academyDiceCheckResult");
     assert.equal(r.mode,mode);const keep=mode==="advantage"?Math.max(...r.dice):mode==="disadvantage"?Math.min(...r.dice):r.dice[0];
     assert.equal(r.total,keep+3);assert.equal(r.success,r.total>=13);assert(r.dice.every(x=>x>=1&&x<=20));
    }
    assert.equal(await p.locator("#academyDiceDamage").count(),0,"one action resolves the practice attack");
    // Release acceptance needs all outcomes. Keep ordinary CI independent of rare natural 20s.
    const full=process.env.QA_ALL_OUTCOMES==="1",seen=new Set();
    for(let i=0;i<(full?300:40);i++){
     await p.locator("#academyDiceAttack").click();const attack=await read("academyDiceAttackResult");
     const n=attack.dice[0];
     assert(Number.isInteger(n)&&n>=1&&n<=20);
     assert.equal(attack.total,n+5);
     assert.equal(attack.critical,n===20);
     assert.equal(attack.hit,n+5>=14);

     const kind=attack.critical?"critical":attack.hit?"damage":"miss";
     const label={critical:"重擊",damage:"命中",miss:"失手"}[kind];
     assert((await p.locator("#academyDiceAttackResult").innerText()).includes(label));
     seen.add(kind);
     if(attack.hit){
      const r=await read("academyDiceDamageResult");
      assert.equal(r.mode,kind);
      assert.equal(r.total,r.dice.reduce((a,b)=>a+b,3));
      assert.equal(r.dice.length,attack.critical?2:1);
      assert(r.dice.every(x=>Number.isInteger(x)&&x>=1&&x<=8));
     }else{
      assert.equal(await p.locator("#academyDiceDamageResult").getAttribute("data-result"),null);
      assert.match(await p.locator("#academyDiceDamageResult").innerText(),/不報傷害/);
     }
     if(full?seen.size===3:attack.hit)break;
    }
    assert(full?seen.size===3:seen.has("damage")||seen.has("critical"),"Incomplete real-roll coverage: "+[...seen]);
    console.log("Observed",width,[...seen]);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);
    assert.deepEqual(await p.evaluate(()=>({local:Object.fromEntries(Object.entries(localStorage)),session:Object.fromEntries(Object.entries(sessionStorage))})),before);
    await p.getByRole("button",{name:"開始探索、社交、戰鬥情境"}).click();
    assert(await p.locator(".academy-choice").first().isVisible());
    await p.reload({waitUntil:"networkidle"});assert.equal(await p.locator("#academyDiceCheckResult").getAttribute("data-result"),null);
    await p.goto(base+"academy.html?step=lesson.welcome",{waitUntil:"networkidle"});
    assert.match(await p.locator("#academyContinueQuiz").innerText(),/已回答 1 \/ 10/);
    assert.deepEqual(errors,[]);
    console.log("PASS shared dice practice",width,core.version,"real rolls, hit/damage, no persistence, original quiz preserved");
   }finally{await c.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
