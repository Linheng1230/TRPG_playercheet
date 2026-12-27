"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{const b=await chromium.launch({headless:true});try{
for(const width of [390,1440]){
const p=await b.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.goto((process.env.QA_URL||'http://127.0.0.1:18766/index.html')+'?copy-clarity='+width,{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>typeof renderClassRef5R==='function');await p.waitForTimeout(350);
if(await p.locator('#firstVisitModal.open').count())await p.locator('#firstVisitExpert').click();if(await p.locator('#rulesetModal.open').count())await p.locator('#closeRuleset').click();
await p.evaluate(()=>{S.ruleset='2024';syncRulesetUI();go(12)});
await p.locator('#refTabs [data-r="class"]').click();
for(const [cls,sub,feature,n] of [['吟遊詩人','靈魂學院','彼世之靈',12],['戰士','奧術射手','奧術射擊',8]]){
 const click=async l=>{await l.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await l.click()};
 await click(p.locator('[data-cr5r-class='+JSON.stringify(cls)+']'));await click(p.locator('[data-cr5r-sub='+JSON.stringify(sub)+']'));
 const card=p.locator('[data-cr5r-feature='+JSON.stringify([cls,sub,feature,3].join('|'))+']');
 assert.equal(await card.locator('[data-cr5r-numbered-option]').count(),n,feature+' option count');
 assert.equal(await card.locator(".cr5r-rule > .cr5r-rule-lead").count(),4,feature+" four clear timing/resource labels");
 const cards=await card.locator('[data-cr5r-numbered-option]').all();for(let i=0;i<cards.length;i++){assert(await cards[i].isVisible());assert.equal(await cards[i].getAttribute('data-cr5r-numbered-option'),String(i+1));assert((await cards[i].locator('h4').textContent()).startsWith((i+1)+' '));}
 const text=await card.innerText();assert(!/(?:[＋+−-]\s*(?:魅力|智力)(?!調整值)|(?<![A-Za-z0-9])D(?![A-Za-z0-9])|半傷(?!害))/.test(text),feature+' shorthand left');
 const dimensions=await card.evaluate(c=>({overflow:c.scrollWidth-c.clientWidth,headings:[...c.querySelectorAll('[data-cr5r-numbered-option] h4')].map(e=>e.getBoundingClientRect().y)}));
 assert(dimensions.overflow<=2);assert(dimensions.headings.every((y,i,a)=>i===0||y>a[i-1]));await card.scrollIntoViewIfNeeded();
 if(process.env.QA_OUTPUT)await card.screenshot({path:process.env.QA_OUTPUT+'/'+width+'-'+feature+'.png'});
 console.log('PASS',width,feature,n,'independently labeled and readable options');
}
for(const [cls,sub,feature,lv,labels] of [
 ['遊俠','空洞守衛','荒野之怒',3,['遠古護甲','潛獵報復','不安靈光']],
 ['戰士','奧術射手','奧術箭矢',7,['暗影','開鎖','藤蔓']],
 ['武僧','神秘武者','神秘施法',3,['3 級','4–6 級','7–9 級','10–12 級','13–15 級','16–18 級','19–20 級']]
]){
 const click=async l=>{await l.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await l.click()};
 await click(p.locator('[data-cr5r-class='+JSON.stringify(cls)+']'));await click(p.locator('[data-cr5r-sub='+JSON.stringify(sub)+']'));
 const card=p.locator('[data-cr5r-feature='+JSON.stringify([cls,sub,feature,lv].join('|'))+']');
 const heads=await card.locator('.cr5r-explicit-rule-line > strong').allTextContents();
 for(const label of labels)assert(heads.includes(label+'：'),feature+' missing a separate labeled line '+label);
 assert(await card.evaluate(c=>c.scrollWidth-c.clientWidth<=2),feature+' horizontal overflow');
 console.log('PASS',width,feature,labels.length,'labeled rule lines');
}
assert.deepEqual(errors,[]);await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
