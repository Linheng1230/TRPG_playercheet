const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'chrome'}:{})});try{for(const width of [390,1440]) for(const [cls,sub,key,action,check,flag] of [
['吟遊詩人','月亮學院','moonBardSkill','fr-moon-free','data-fr-moon-heal','frMoonVitality'],
['遊俠','極境行者',null,'fr-winter-rime','data-fr-winter-mark','frWinterRime'],
['聖武士','巨靈之誓','genieSkill','fr-genie-smite','data-fr-genie-smite','frGenieSmite']]){
const p=await b.newPage({viewport:{width,height:900}});p.on('dialog',d=>d.accept());
await p.goto(process.env.QA_URL||'http://127.0.0.1:18766/index.html',{waitUntil:'networkidle'});
if(await p.locator('#firstVisitModal.open').count())await p.locator('#firstVisitExpert').click();if(await p.locator('#closeRuleset').isVisible())await p.locator('#closeRuleset').click();
await p.evaluate(cls=>{resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(x=>x.n===cls);S.level=20;S.classLevels={[cls]:20};S.classConfirmed=true;S.sub=null;S.base={str:10,dex:14,con:14,int:12,wis:18,cha:16};S.bg=BACKGROUNDS_2024[0];S.sp=SPECIES_2024[0];go(5)},cls);
const subIndex=await p.evaluate(({cls,sub})=>PROG_2024[cls].subs.findIndex(x=>x.n===sub),{cls,sub});
await p.locator('#subGrid [data-sub="'+subIndex+'"]').click();await p.locator('#confirmSubclass').click();
if(key)await p.locator('[data-c24key="'+key+'"]').selectOption({index:1});
if(cls==='吟遊詩人')await p.locator('[data-c24key="moonBardCantrip"]').selectOption({index:1});
if(cls==='聖武士')await p.locator('[data-c24key="genieAura"]').selectOption({index:1});
await p.evaluate(()=>{S.name='FR QA';go(11);renderPlayStatusTab()});
await p.locator('['+check+']').evaluate(e=>e.checked=true);await p.locator('[data-ps-action="'+action+'"]').click();
const result=await p.evaluate(flag=>({id:S.id,flag:S.play.turn[flag],turn:S.play.turn,resetDisabled:document.querySelector('[data-ps-action="turn-reset"]').disabled}),flag);
assert(result.flag===true);console.log(JSON.stringify({width,cls,sub,result}));
const reset=p.locator('[data-ps-action="turn-reset"]');
assert.equal(await reset.isEnabled(),true,sub+" must allow starting a new turn even if manual tracking was not used");
const before=await p.evaluate(()=>({res:structuredClone(S.play.res),hp:S.play.hp,thp:S.play.thp}));
await reset.click();
assert.equal(await p.evaluate(flag=>S.play.turn[flag],flag),false);
assert.deepEqual(await p.evaluate(()=>({res:structuredClone(S.play.res),hp:S.play.hp,thp:S.play.thp})),before);
await p.locator('[data-ps-action="undo"]').click();
assert.equal(await p.evaluate(flag=>S.play.turn[flag],flag),true);
assert.equal(await reset.isEnabled(),true);
await reset.click();
if(cls==="聖武士"){
 await p.locator('[data-ps-action="fr-genie-noble"]').click();
 const duration=await p.evaluate(()=>S.play.genieNoble2024.rounds);
 assert(duration>0&&await reset.isEnabled(), "active Noble Scion duration must advance even without tracked attacks");
 await reset.click();
 assert.equal(await p.evaluate(()=>S.play.genieNoble2024.rounds),duration-1);
 await p.locator('[data-ps-action="undo"]').click();
 assert.equal(await p.evaluate(()=>S.play.genieNoble2024.rounds),duration);
}
console.log("PASS native FR next-turn",width,sub);
await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});