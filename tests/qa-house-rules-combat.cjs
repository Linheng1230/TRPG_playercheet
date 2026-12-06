"use strict";
const assert=require("node:assert/strict");
const h=require("../assets/house-rules-combat-5r.js");
const profile=require("../assets/house-rules-p0-5r.js").PROFILE;
const house={ruleset:"2024",profile},official={ruleset:"2024"},legacy={ruleset:"2014",profile};
let count=0;
function check(n,f){f();count++;console.log("PASS "+n)}
const ev=(c,kind,face,modifier,dc)=>h.evaluateD20(c,{kind,face,modifier,dc,legal:true});
check("house natural 20 succeeds legal check or save even below DC",()=>{for(const kind of ["check","save"])assert.equal(ev(house,kind,20,-2,25).status,"success")});
check("house natural 1 fails legal check or save even above DC",()=>{for(const kind of ["check","save"])assert.equal(ev(house,kind,1,12,10).status,"failure")});
check("official 2024 and legacy check/save remain total-based",()=>{for(const c of [official,legacy])for(const k of ["check","save"]){assert.equal(ev(c,k,20,-2,25).status,"failure");assert.equal(ev(c,k,1,12,10).status,"success")}});
check("attack natural 20 and 1 preserve normal crit/miss; house DM consequence only",()=>{for(const c of [house,official,legacy]){assert.equal(ev(c,"attack",20,-3,30).critical,true);assert.equal(ev(c,"attack",1,30,10).status,"failure")}assert.equal(ev(house,"attack",1,30,10).minorDmConsequence,true);assert.equal(ev(official,"attack",1,30,10).minorDmConsequence,false)});
check("illegal target never rolls or receives natural success",()=>{assert.deepEqual(h.rollD20(house,{kind:"attack",legal:false},{rng:()=>{throw Error("unexpected RNG")}}),{status:"not-legal"});assert.deepEqual(h.evaluateD20(house,{kind:"check",face:20,legal:false}),{status:"not-legal"})});
check("initiative compares total, no automatic ordering",()=>{assert.deepEqual(ev(house,"initiative",1,30),{status:"ordered",face:1,total:31})});
check("opposed disarm totals only; tie stays unchanged",()=>{const f=(face,mod,other)=>h.evaluateD20(house,{kind:"opposed",face,modifier:mod,opponentTotal:other,legal:true}).status;assert.equal(f(20,0,21),"failure");assert.equal(f(1,10,10),"success");assert.equal(f(20,0,20),"failure")});
check("death saves are not generic checks",()=>assert.throws(()=>ev(house,"death",20,0,10)));
check("natural outcome uses retained advantage/disadvantage die",()=>{const input={kind:"save",dc:25,modifier:0,legal:true};let a=[1,20];const good=h.rollD20(house,{...input,rollState:"advantage"},{rng:()=>a.shift()});assert.equal(good.face,20);assert.equal(good.status,"success");assert.equal(good.receipt.rolls.length,2);a=[20,1];const bad=h.rollD20(house,{...input,rollState:"disadvantage"},{rng:()=>a.shift()});assert.equal(bad.face,1);assert.equal(bad.status,"failure")});
check("flanking +2 only qualified melee; no advantage stacking",()=>{for(const rollState of ["normal","disadvantage"])assert.equal(h.flankBonus(house,{qualified:true,melee:true,rollState}),2);assert.equal(h.flankBonus(house,{qualified:true,melee:true,rollState:"advantage"}),0);assert.equal(h.flankBonus(house,{qualified:true,melee:false}),0);assert.equal(h.flankBonus(house,{qualified:false,melee:true}),0);assert.equal(h.flankBonus(official,{qualified:true,melee:true}),0);assert.equal(h.flankBonus(legacy,{qualified:true,melee:true}),0)});
const input={kind:"attack",critical:true,playerControlled:true,base:[{count:1,faces:8}],extra:[{count:2,faces:6}],modifier:3};
check("player crit base maximum, sneak attack dice double, fixed once",()=>{const p=h.damagePlan(house,input);assert.equal(p.expression,"1d8+4d6+11");assert.equal(p.fixed,11);assert.equal(p.enhanced,true);let a=[8,6,6,6,6];assert.equal(h.rollDamage(house,input,{rng:()=>a.shift()}).receipt.total,43);assert.equal(a.length,0)});
check("monster and official crit double all eligible dice",()=>{for(const [c,i] of [[house,{...input,playerControlled:false}],[official,input],[legacy,input]])assert.equal(h.damagePlan(c,i).expression,"2d8+4d6+3")});
check("player-controlled summon crit uses same policy, greatsword and spell",()=>{assert.equal(h.damagePlan(house,{...input,base:[{count:2,faces:6}],extra:[]}).expression,"2d6+15");assert.equal(h.damagePlan(house,{...input,base:[{count:4,faces:6}],extra:[],modifier:0}).expression,"4d6+24")});
check("critical-only dice granted by specific feature count once",()=>assert.equal(h.damagePlan(house,{...input,criticalOnly:[{count:1,faces:10}]}).expression,"1d8+4d6+1d10+11"));
check("normal damage unaffected; saving throw damage cannot crit",()=>{assert.equal(h.damagePlan(house,{...input,critical:false}).expression,"1d8+2d6+3");assert.equal(h.damagePlan(house,{...input,kind:"nonattack",critical:false}).expression,"1d8+2d6+3");assert.throws(()=>h.damagePlan(house,{...input,kind:"nonattack"}))});
check("bounds and invalid inputs fail rather than make up a result",()=>{assert.throws(()=>ev(house,"attack",21,0,10));assert.throws(()=>ev(house,"save",10,0,undefined));assert.throws(()=>h.damagePlan(house,{...input,base:[{count:1,faces:0}]}));assert.throws(()=>h.damagePlan(house,{...input,critical:false,criticalOnly:[{count:1,faces:8}]}))});
const potion={eligible:true,healingDice:[{count:2,faces:4}],modifier:2,currentHp:4,maxHp:20};
check("bonus action and HOUSE RULE main Action roll normally; only out-of-combat maximizes",()=>{
 const rolls=[1,3],r=h.potionHealing(house,{...potion,mode:"bonus"},{rng:()=>rolls.shift()});
 assert.equal(r.healing,6);assert.equal(r.rawHealing,6);assert.equal(rolls.length,0);assert(r.consumePotion);assert.equal(r.maximum,false);assert(r.receipt);
 const actionRolls=[1,1],action=h.potionHealing(house,{...potion,mode:"action"},{rng:()=>actionRolls.shift()});
 assert.equal(action.healing,4);assert.equal(action.rawHealing,4);assert.equal(action.maximum,false);assert(action.receipt);assert.equal(actionRolls.length,0);assert(action.consumePotion);
 const outside=h.potionHealing(house,{...potion,mode:"out-of-combat"},{rng:()=>{throw Error("out-of-combat maximum must not roll")}});
 assert.equal(outside.healing,10);assert.equal(outside.rawHealing,10);assert.equal(outside.maximum,true);assert.equal(outside.receipt,null);assert(outside.consumePotion);
});
check("potion HP cap, no automatic effect in official mode or illegal target",()=>{
 const r=h.potionHealing(house,{...potion,currentHp:19,mode:"action"},{rng:()=>1});assert.equal(r.rawHealing,4);assert.equal(r.healing,1);assert.equal(r.maximum,false);
 assert.deepEqual(h.potionHealing(official,{...potion,mode:"action"}),{status:"not-applicable"});
 assert.deepEqual(h.potionHealing(house,{...potion,eligible:false,mode:"bonus"}),{status:"not-legal"});
});
const scroll={eligible:true,spellLevel:3,hasSpellcasting:true,arcanaModifier:2};
check("cross-list scroll uses Arcana DC10+level; success consumes scroll",()=>{
 const r=h.crossListScroll(house,scroll,{rng:()=>11});assert.equal(r.dc,13);assert.equal(r.status,"success");assert(r.consumeScroll&&r.castAllowed&&!r.scrollLongRestCooldown);
});
check("ordinary scroll failure retains scroll and sets scroll-specific long-rest cooldown",()=>{
 const r=h.crossListScroll(house,scroll,{rng:()=>10});assert.equal(r.status,"failure");assert(!r.consumeScroll&&!r.castAllowed&&r.scrollLongRestCooldown);
});
check("natural one destroys scroll, natural twenty succeeds",()=>{
 const a=h.crossListScroll(house,{...scroll,arcanaModifier:40},{rng:()=>1});assert(a.destroyed&&a.consumeScroll&&!a.castAllowed&&!a.scrollLongRestCooldown);
 const b=h.crossListScroll(house,{...scroll,arcanaModifier:-40},{rng:()=>20});assert(b.castAllowed&&b.consumeScroll&&!b.destroyed);
});
check("noncaster scroll disadvantage cancels other advantage as usual",()=>{
 let a=[20,1];const r=h.crossListScroll(house,{...scroll,hasSpellcasting:false},{rng:()=>a.shift()});assert.equal(r.rollState,"disadvantage");assert.equal(r.face,1);assert(r.destroyed);
 let n=0;const x=h.crossListScroll(house,{...scroll,hasSpellcasting:false,advantage:true},{rng:()=>{n++;return 11}});assert.equal(x.rollState,"normal");assert.equal(n,1);assert(x.castAllowed);
});
check("scroll cooldown and illegal cast do not roll; original mode untouched",()=>{
 const options={rng:()=>{throw Error("must not roll")}};
 assert.deepEqual(h.crossListScroll(house,{...scroll,scrollLocked:true},options),{status:"cooldown"});
 assert.deepEqual(h.crossListScroll(house,{...scroll,eligible:false},options),{status:"not-legal"});
 assert.deepEqual(h.crossListScroll(official,scroll,options),{status:"not-applicable"});
 const x=h.crossListScroll(house,{...scroll,spellLevel:0,arcanaModifier:0},{rng:()=>10});assert.equal(x.dc,10);assert(x.castAllowed);
});
console.log("HOUSE COMBAT POLICY "+count+"/"+count+" PASS (no website activation)");

if(process.argv.includes("--deck-browser")){
 const path=require("node:path");
 const {chromium}=require("playwright");
 (async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
  try{
   const page=await browser.newPage({viewport:{width:390,height:844}});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.setContent('<!doctype html><html lang="zh-TW"><body><main id="actions"></main></body></html>');
   const add=async name=>page.addScriptTag({path:path.resolve(__dirname,"../assets",name)});
   for(const name of ["shared-dice-core.js","house-rules-p0-5r.js","shared-dice-ui.js","play-action-deck-5r.js"])await add(name);
   await page.evaluate(()=>{
    window.qaProfile=window.HouseRulesP0.PROFILE;
    window.qaRender=(profile,edition="2024",ability=3)=>{
     const weapons=[{name:"刺劍",die:"1d8",damageType:"穿刺",ability,attack:"+5",attackBonus:5,damage:"1d8"+(ability>=0?"+":"")+ability+" 穿刺"}];
     document.getElementById("actions").innerHTML=window.PlayActionDeck5R.render([],{weapons,edition,houseProfile:profile});
    };
    window.qaRender(window.qaProfile);
   });
   assert.match(await page.locator("#actions").innerText(),/房規重擊尚未載入/);
   assert.equal(await page.locator("#actions [data-sd-expr]").count(),2);
   await add("house-rules-combat-5r.js");
   await page.evaluate(()=>{
    window.crypto.getRandomValues=buf=>{buf.fill(2);return buf};
    window.qaRender(window.qaProfile);
   });
   const crit=page.locator('#actions button[data-sd-label$="房規重擊（基礎骰）"]');
   assert.equal(await crit.getAttribute("data-sd-expr"),"1d8+11");
   await crit.click();
   assert.equal(await page.locator(".sd-history .sd-result").first().locator("b").innerText(),"14");
   assert.match(await page.locator(".sd-history .sd-result").first().innerText(),/房規重擊/);
   await page.evaluate(()=>window.qaRender(null));
   const normal=page.locator('#actions button[data-sd-label$="重擊"]');
   assert.equal(await normal.getAttribute("data-sd-expr"),"2d8+3");
   await normal.click();
   assert.equal(await page.locator(".sd-history .sd-result").first().locator("b").innerText(),"9");
   await page.evaluate(()=>window.qaRender(window.qaProfile,"2014"));
   assert.equal(await page.locator('#actions button[data-sd-label$="重擊"]').getAttribute("data-sd-expr"),"2d8+3");
   await page.evaluate(()=>window.qaRender(window.qaProfile,"2024",-2));
   assert.equal(await page.locator('#actions button[data-sd-label$="房規重擊（基礎骰）"]').getAttribute("data-sd-expr"),"1d8+6");
   // Existing dice dock is the only roller/history, even when its quick
   // mode differs from the explicit contextual final roll state.
   await page.locator("[data-sd-close]").click();
   await page.locator("[data-house-judge] summary").click();
   const form=page.locator("form[data-house-d20]"),out=form.locator("[data-house-outcome]");
   const set=async(name,value)=>form.locator('[name="'+name+'"]').fill(String(value));
   const choose=async(name,value)=>form.locator('[name="'+name+'"]').selectOption(value);
   const run=async(values)=>{
    await page.evaluate(v=>{window.qaRng=v.slice();window.qaCalls=0;window.crypto.getRandomValues=buf=>{window.qaCalls++;if(!window.qaRng.length)throw Error("Unexpected additional RNG");buf.fill(window.qaRng.shift());return buf}},values);
    await form.locator('button[type="submit"]').click();
   };
   await set("modifier",5);await set("dc",15);
   await form.locator('[name="flank"]').check();
   const before=await page.locator(".sd-history .sd-result").count();
   await run([7]);
   assert.equal(await page.evaluate(()=>window.qaCalls),0,"illegal attempt must not roll");
   assert.equal(await page.locator(".sd-history .sd-result").count(),before);
   await form.locator('[name="legal"]').check();
   await run([7]);
   assert.match(await out.innerText(),/自然 8.*總值 15.*命中.*夾擊/);
   assert.equal(await page.evaluate(()=>window.qaCalls),1);
   await page.locator("[data-sd-mode=adv]").click();
   await page.locator("[data-sd-close]").click();
   await choose("rollState","advantage");await run([0,19]);
   assert.match(await out.innerText(),/自然 20.*總值 25.*重擊命中/);
   assert(!/夾擊/.test(await out.innerText()));
   assert.equal(await page.evaluate(()=>window.qaCalls),2);
   await page.locator("[data-sd-close]").click();
   await choose("rollState","disadvantage");await run([19,0]);
   assert.match(await out.innerText(),/自然 1.*總值 8.*未命中.*夾擊.*DM/);
   await page.locator("[data-sd-close]").click();
   await choose("kind","check");assert(await form.locator('[name="flank"]').isDisabled());
   await choose("rollState","normal");await set("modifier",-5);await set("dc",30);await run([19]);
   assert.match(await out.innerText(),/自然 20.*總值 15.*成功/);
   assert.equal(await page.evaluate(()=>window.qaCalls),1,"explicit normal ignores dock advantage");
   await page.locator("[data-sd-close]").click();
   await choose("kind","save");await set("modifier",20);await set("dc",5);await run([0]);
   assert.match(await out.innerText(),/自然 1.*總值 21.*失敗/);
   await page.locator("[data-sd-close]").click();
   // Use the canonical projected spell options, not handwritten dice.
   await add("data/shared-spell-dice-5r.js");await add("shared-spell-dice-5r.js");
   await page.evaluate(()=>{
    const rows=[["Fire Bolt",0],["Eldritch Blast",0],["Guiding Bolt",1],["Witch Bolt",1],["Fireball",3],["Magic Missile",1],["Sorcerous Burst",0]].map(([eng,lv])=>{
     const sp={eng,lv,n:eng};return {id:eng,n:eng,name:eng,lv,time:"動作",rollOptions:window.SharedSpellDice5R.options("2024",sp,5,[2,3],{abilityMod:3,attack:5})};
    });
    window.qaSpells=rows;
    document.getElementById("actions").innerHTML=window.PlayActionDeck5R.render(rows,{edition:"2024",houseProfile:window.qaProfile});
   });
   const bySpell=name=>page.locator('[data-ps-action-spell="'+name+'"]');
   const spellCrit=name=>bySpell(name).locator('button[data-sd-label$="房規重擊（基礎骰）"]');
   assert.equal(await spellCrit("Fire Bolt").getAttribute("data-sd-expr"),"2d10+20");
   assert.equal(await spellCrit("Eldritch Blast").getAttribute("data-sd-expr"),"1d10+10");
   assert.deepEqual(await spellCrit("Guiding Bolt").evaluateAll(bs=>bs.map(b=>b.dataset.sdExpr)),["4d6+24","5d6+30","6d6+36"]);
   assert.deepEqual(await spellCrit("Witch Bolt").evaluateAll(bs=>bs.map(b=>b.dataset.sdExpr)),["2d12+24","3d12+36","4d12+48"]);
   for(const name of ["Fireball","Magic Missile","Sorcerous Burst"])assert.equal(await spellCrit(name).count(),0,name);
   await bySpell("Eldritch Blast").locator("summary").click();
   await page.evaluate(()=>{window.crypto.getRandomValues=buf=>{buf.fill(2);return buf}});
   await spellCrit("Eldritch Blast").click();
   assert.equal(await page.locator(".sd-history .sd-result").first().locator("b").innerText(),"13");
   await page.evaluate(()=>{document.getElementById("actions").innerHTML=window.PlayActionDeck5R.render(window.qaSpells,{edition:"2024"})});
   assert.equal(await page.locator('[data-house-judge],#actions button[data-sd-label$="房規重擊（基礎骰）"]').count(),0);
   assert.deepEqual(errors,[]);
   console.log("PASS contextual AC/DC natural 20/1, flank +2, explicit advantage, illegal no-roll and canonical spell crit browser fixture");
   console.log("PASS action deck fixture: actual shared dice dock click, house/official/2014, missing-module safety, negative modifier; no creator routing claim");
  }finally{await browser.close()}
 })().catch(e=>{console.error(e.stack||e);process.exitCode=1});
}
