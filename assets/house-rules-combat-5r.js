/* Approved house combat policy: COMBAT-001/002/005, MAGIC-004, v0.48.
 * No target discovery, character mutation, inventory or second dice engine.
 * Callers must establish legal targets and apply special rule exceptions. */
(function(root){
"use strict";
const node=typeof module==="object"&&module.exports;
const house=node?require("./house-rules-p0-5r.js"):root.HouseRulesP0;
const dice=node?require("./shared-dice-core.js"):root.SharedDiceCore;
const integer=(n,label)=>{if(!Number.isSafeInteger(n))throw new RangeError("Invalid "+label);return n};
const state=s=>{if(!["normal","advantage","disadvantage"].includes(s))throw new RangeError("Invalid final roll state");return s};
const active=c=>house.enabled(c.ruleset,c.profile);
function flankBonus(c,{qualified=false,melee=false,rollState="normal"}={}){
 state(rollState);
 return active(c)&&qualified===true&&melee===true&&rollState!=="advantage"?2:0;
}
function evaluateD20(c,{kind,face,modifier=0,dc,legal,opponentTotal}){
 if(!["attack","check","save","initiative","opposed"].includes(kind))throw new RangeError("Use special rule for this roll");
 if(legal!==true)return {status:"not-legal"};
 integer(face,"natural face");if(face<1||face>20)throw new RangeError("Invalid natural face");
 const total=face+integer(modifier,"modifier");integer(total,"total");
 if(kind==="initiative")return {status:"ordered",face,total};
 if(kind==="opposed")return {status:total>integer(opponentTotal,"opponent total")?"success":"failure",face,total};
 integer(dc,"DC or AC");
 const natural=kind==="attack"||active(c);
 const success=natural&&face===20?true:natural&&face===1?false:total>=dc;
 return {status:success?"success":"failure",face,total,critical:kind==="attack"&&face===20,minorDmConsequence:kind==="attack"&&active(c)&&face===1};
}
function rollD20(c,input,options){
 if(input.legal!==true)return {status:"not-legal"};
 const s=state(input.rollState??"normal");
 const expression=s==="advantage"?"2d20kh1":s==="disadvantage"?"2d20kl1":"1d20";
 const receipt=typeof options?.rollReceipt==="function"?options.rollReceipt(expression):dice.roll(expression,options);
 if(!receipt||!Number.isSafeInteger(receipt.total)||receipt.total<1||receipt.total>20)throw new Error("Invalid D20 receipt");
 return {...evaluateD20(c,{...input,face:receipt.total}),receipt};
}
function term(t){
 if(!t||![4,6,8,10,12,20,100].includes(t.faces)||!Number.isInteger(t.count)||t.count<1||t.count>100)
  throw new RangeError("Invalid damage dice term");
 return {count:t.count,faces:t.faces};
}
function damagePlan(c,{kind,critical=false,playerControlled=false,base=[],extra=[],criticalOnly=[],modifier=0}){
 if(!["attack","nonattack"].includes(kind))throw new RangeError("Invalid damage kind");
 if(critical&&kind!=="attack")throw new RangeError("Nonattack damage cannot critically hit");
 if(!critical&&criticalOnly.length)throw new RangeError("Critical-only dice require a critical hit");
 integer(modifier,"damage modifier");
 const enhanced=critical&&playerControlled===true&&active(c);
 const terms=[];let fixed=modifier;
 for(const raw of base){
  const t=term(raw);
  if(enhanced)fixed+=t.count*t.faces;
  terms.push({count:t.count*(critical&&!enhanced?2:1),faces:t.faces});
 }
 for(const raw of extra){const t=term(raw);terms.push({count:t.count*(critical?2:1),faces:t.faces})}
 for(const raw of criticalOnly)terms.push(term(raw));
 if(terms.reduce((n,t)=>n+t.count,0)>1000)throw new RangeError("Damage dice limit");
 integer(fixed,"damage fixed total");
 const rolled=terms.map(t=>t.count+"d"+t.faces).join("+");
 const expression=rolled?(rolled+(fixed>0?"+"+fixed:fixed<0?String(fixed):"")):String(fixed);
 return {expression,enhanced,fixed,terms};
}
function rollDamage(c,input,options){const plan=damagePlan(c,input);return {...plan,receipt:dice.roll(plan.expression,options)}}
// EQUIP-003 / COMBAT-001: caller supplies the canonical potion dice and
// establishes inventory, target, range, action and out-of-combat eligibility.
function potionHealing(c,{mode,eligible,currentHp,maxHp,healingDice,modifier=0},options){
 if(!active(c))return {status:"not-applicable"};
 if(eligible!==true)return {status:"not-legal"};
 if(!["bonus","action","out-of-combat"].includes(mode))throw new RangeError("Invalid potion mode");
 integer(currentHp,"current HP");integer(maxHp,"maximum HP");integer(modifier,"healing modifier");
 if(currentHp<0||maxHp<1||currentHp>maxHp||!Array.isArray(healingDice)||!healingDice.length)throw new RangeError("Invalid healing input");
 const terms=healingDice.map(term);
 // EQUIP-003, 2026-12-07: all modes roll normally, including legacy out-of-combat callers.
 const plan=damagePlan(c,{kind:"nonattack",base:terms,modifier});
 const receipt=typeof options?.rollReceipt==="function"?options.rollReceipt(plan.expression):dice.roll(plan.expression,options);
 if((!receipt||!Number.isSafeInteger(receipt.total)||receipt.total<terms.reduce((n,t)=>n+t.count,modifier)||receipt.total>terms.reduce((n,t)=>n+t.count*t.faces,modifier)))throw new Error("Invalid healing dice receipt");
 const rawHealing=receipt.total;
 return {status:"resolved",rawHealing,healing:Math.max(0,Math.min(rawHealing,maxHp-currentHp)),consumePotion:true,maximum:false,receipt};
}
// EQUIP-003 / COMBAT-002: only the cross-list route. The caller must own
// scroll identity, scroll-specific cooldown, inventory and the actual cast.
function crossListScroll(c,input,options){
 if(!active(c))return {status:"not-applicable"};
 if(input.eligible!==true)return {status:"not-legal"};
 if(input.scrollLocked===true)return {status:"cooldown"};
 const level=integer(input.spellLevel,"spell level");
 if(level<0||level>9||typeof input.hasSpellcasting!=="boolean")throw new RangeError("Invalid scroll input");
 const advantage=input.advantage===true, disadvantage=input.disadvantage===true||!input.hasSpellcasting;
 const rollState=advantage===disadvantage?"normal":advantage?"advantage":"disadvantage";
 const result=rollD20(c,{kind:"check",legal:true,dc:10+level,modifier:integer(input.arcanaModifier,"Arcana modifier"),rollState},options);
 const success=result.status==="success",destroyed=result.face===1;
 return {...result,dc:10+level,rollState,consumeScroll:success||destroyed,destroyed,scrollLongRestCooldown:!success&&!destroyed,castAllowed:success};
}
// House forced-push collision. The caller/GM establishes the actual blocked distance,
// legal collision (not fall or chain), save outcome and per-creature round usage.
function pushCollision(c,input={},options){
 if(!active(c))return {status:"not-applicable"};
 if(input.eligible!==true||input.fallAlreadyCounted===true||input.chain===true)return {status:"not-legal"};
 const {obstacle,remainingFeet,pushedUsedThisRound,blockerUsedThisRound,saveSucceeded}=input;
 if(!["wall","creature"].includes(obstacle)||!Number.isFinite(remainingFeet)||remainingFeet<0||remainingFeet>1000000||typeof pushedUsedThisRound!=="boolean"||(obstacle==="creature"&&typeof blockerUsedThisRound!=="boolean"))throw new RangeError("Invalid collision input or round tracking");
 const creature=obstacle==="creature",dc=creature?integer(input.effectDC??13,"collision save DC"):null;
 if(creature&&(dc<0||dc>1000||!(saveSucceeded===undefined||typeof saveSucceeded==="boolean")))throw new RangeError("Invalid collision save");
 const count=Math.min(3,Math.floor(remainingFeet/5));
 const base={stopBeforeBlocker:true,remainingFeet,dc,pushedDamage:0,blockerDamage:0};
 if(!count)return {...base,status:"no-impact"};
 if(creature&&saveSucceeded===undefined)return {...base,status:"needs-save"};
 if(creature&&saveSucceeded)return {...base,status:"saved"};
 const pushed=!pushedUsedThisRound,blocker=creature&&!blockerUsedThisRound;
 if(!pushed&&!blocker)return {...base,status:"round-cap"};
 const expression=damagePlan(c,{kind:"nonattack",base:[{count,faces:6}]}).expression;
 const receipt=typeof options?.rollReceipt==="function"?options.rollReceipt(expression):dice.roll(expression,options);
 if(!receipt||!Number.isSafeInteger(receipt.total)||receipt.total<count||receipt.total>count*6)throw new Error("Invalid collision dice receipt");
 return {...base,status:"resolved",expression,receipt,damageType:"bludgeoning",pushedDamage:pushed?receipt.total:0,blockerDamage:blocker?receipt.total:0};
}

const api=Object.freeze({flankBonus,evaluateD20,rollD20,damagePlan,rollDamage,potionHealing,crossListScroll,pushCollision});
if(node)module.exports=api;else root.HouseRulesCombat5R=api;
})(globalThis);
