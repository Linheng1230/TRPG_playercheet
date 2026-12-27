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
 ['武僧','神秘武者','神秘施法',3,['3 級','4–6 級','7–9 級','10–12 級','13–15 級','16–18 級','19–20 級']],
 ['遊蕩者','鬼魅','逝者信物',9,['死亡喪鐘','生命精華','靈魂詢問','取得信物']],
 ['遊蕩者','鬼魅','幽魂漫步',13,['飛行','朦朧形體','虛體移動']],
 ['牧師','奧秘領域','奧秘引導',3,['強化法術','頑固法術']]
]){
 const click=async l=>{await l.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await l.click()};
 await click(p.locator('[data-cr5r-class='+JSON.stringify(cls)+']'));await click(p.locator('[data-cr5r-sub='+JSON.stringify(sub)+']'));
 const card=p.locator('[data-cr5r-feature='+JSON.stringify([cls,sub,feature,lv].join('|'))+']');
 const summary=p.locator('#cr5rLv'+lv+' > summary');if(!await card.isVisible())await click(summary);assert(await card.isVisible(),feature+' card must be visible');
 const heads=await card.locator('.cr5r-explicit-rule-line > strong').allTextContents();
 for(const label of labels)assert(heads.includes(label+'：'),feature+' missing a separate labeled line '+label);
 assert(await card.evaluate(c=>c.scrollWidth-c.clientWidth<=2),feature+' horizontal overflow');
 console.log('PASS',width,feature,labels.length,'labeled rule lines');
}
for(const [cls,sub,feature,lv,cues] of [
 ['遊俠','獸王','原初夥伴',3,['護甲等級 AC 13','生命值 HP 5','生命值 HP 4','野獸的熟練加值等於遊俠的熟練加值']],
 ['邪術師','殘影宗主','殘影夥伴',3,['殘影夥伴的生命值降至0','護甲等級：13','生命值上限：4']],
 ['遊俠','極境行者','獵人之霜',3,['臨時生命值等於1d10']],
 ['遊俠','極境行者','堅韌魂意',7,['各自恢復等於1d10＋遊俠等級的生命值']],
 ['戰士','旗手','團體恢復',3,['每名被選中的盟友恢復等於1d4＋戰士等級的生命值']],
 ['遊俠','空洞守衛','飢渴之力',7,['遊俠的體質豁免','遊俠恢復1d10＋遊俠的感知調整值']],
 ['遊俠','空洞守衛','腐朽與暴虐',11,['荒野之怒啟用期間','額外套用削弱（Sap）或減速（Slow）']],
 ['邪術師','不死宗主','恐懼形態',3,['該目標對契術師陷入恐慌狀態','契術師的下一個回合結束']],
 ['邪術師','不死宗主','靈魂投射',14,['鈍擊、穿刺、揮砍傷害','契術師自己的回合結束','1d10點力場傷害']],
 ['術士','幽影術法','幽影形態',18,['術士自己的回合結束','只恢復使用次數']],
 ['戰士','靈能武士','防護力場',3,['擲靈能骰的結果加你的智力調整值']],
 ['戰士','靈能武士','靈能打擊',3,['擲靈能骰的結果加你的智力調整值']]

]){
 const click=async l=>{await l.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await l.click()};
 const card=p.locator('[data-cr5r-feature='+JSON.stringify([cls,sub,feature,lv].join('|'))+']');
 if(!await card.count()){await click(p.locator('[data-cr5r-class='+JSON.stringify(cls)+']'));await click(p.locator('[data-cr5r-sub='+JSON.stringify(sub)+']'));}
 if(!await card.isVisible())await click(p.locator('#cr5rLv'+lv+' > summary'));
 assert(await card.isVisible(),feature+' card must be visible');
 const text=(await card.innerText()).replace(/\s+/g,' ');
 for(const cue of cues)assert(text.includes(cue),feature+' missing explicit label '+cue+' actual '+text);
 assert(await card.evaluate(c=>c.scrollWidth-c.clientWidth<=2),feature+' horizontal overflow');
 console.log('PASS',width,feature,'explicit resource labels');
}
assert.deepEqual(errors,[]);await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
