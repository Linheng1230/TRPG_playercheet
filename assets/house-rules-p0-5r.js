/* House rule policy adapter — Issue #232. The PROFILE is a stable save ID,
 * No character state, automatic grants, or second dice engine.
 * The creator must explicitly opt in and persist the roll receipts. */
(function(root){
"use strict";
const PROFILE="house-2024-v0.48";
const dice=typeof module==="object"&&module.exports?require("./shared-dice-core.js"):root.SharedDiceCore;
const origin=typeof module==="object"&&module.exports?require("./house-origin-repeat-policy-5r.js"):root.HouseOriginRepeatPolicy5R;
const level=n=>{if(!Number.isInteger(n)||n<1||n>20)throw new RangeError("Invalid character level");return n;};
const hitDie=n=>{if(![6,8,10,12].includes(n))throw new RangeError("Invalid hit die");return n;};
const enabled=(ruleset,profile)=>ruleset==="2024"&&profile===PROFILE;
function abilityValues(values){
 if(!Array.isArray(values)||values.length!==6||values.some(v=>!Number.isInteger(v)||v<3||v>18))throw new RangeError("Invalid base ability scores");
 return values.slice();
}
function compensationSlots(ruleset,profile,method,values){
 if(!enabled(ruleset,profile)||method!=="double-ordered")return 0;
 const a=abilityValues(values);
 return 1+Number(a.reduce((sum,v)=>sum+v,0)<72||Math.max(...a)<14);
}
// ATTR-001 explicitly permits official Origin feats, plus individually
// approved General feats. Phase 1 supports the six Origin feats with no
// subchoice UI; this is implementation coverage, NOT a new life whitelist.
const compensationOriginFeats=Object.freeze(["警覺","匠人","治療者","幸運","法術新手(牧師)","法術新手(德魯伊)","法術新手(法師)","樂師","蠻力攻擊者","多才多藝","酒館鬥士","堅韌"]);
function compensationSlotIds(count){
 if(!Number.isInteger(count)||count<0||count>2)throw RangeError("Invalid compensation entitlement");
 return Array.from({length:count},(_,i)=>"house-compensation-"+(i+1));
}
function validateCompensationSelections(raw,count){
 if(raw==null)return {};
 const slots=compensationSlotIds(count);
 if(typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid compensation selections");
 const entries=Object.entries(raw);
 if(entries.some(([k,v])=>!slots.includes(k)||!compensationOriginFeats.includes(v)))throw Error("Invalid compensation feat or duplicate");
 const repeat=origin?.validateAll(entries.map(([source,feat])=>({source,feat})));
 if(!repeat?.ok)throw Error("Invalid compensation feat or duplicate");
 return Object.fromEntries(entries);
}
function lifeSlotIds(ruleset,profile,totalLevel){
 return enabled(ruleset,profile)?[4,8,12,16].filter(n=>n<=level(totalLevel)).map(n=>"house-life-level-"+n):[];
}
function getRoll(expression,options){
 if(!dice||typeof dice.roll!=="function")throw new Error("Shared dice core required");
 return dice.roll(expression,options);
}
function rollAbilityGroups(options){
 return Array.from({length:2},()=>Array.from({length:6},()=>{
  const result=getRoll("4d6kh3",options);
  return {dice:result.rolls.map(r=>r.result),value:result.total};
 }));
}
function chooseAbilityGroup(groups,index){
 if(!Array.isArray(groups)||groups.length!==2||![0,1].includes(index))throw new RangeError("Select one complete group");
 const validated=groups.map(group=>{
  if(!Array.isArray(group)||group.length!==6)throw new RangeError("Invalid group");
  return group.map(row=>{
   if(!Array.isArray(row?.dice)||row.dice.length!==4||row.dice.some(n=>!Number.isInteger(n)||n<1||n>6))throw new RangeError("Invalid roll receipt");
   const total=row.dice.slice().sort((a,b)=>b-a).slice(0,3).reduce((a,b)=>a+b,0);
   if(total!==row.value)throw new RangeError("Roll receipt mismatch");
   return total;
  });
 });
 return validated[index];
}
function acceptedRoll(faces,sequence){
 if(!Array.isArray(sequence)||!sequence.length||sequence.length>2000||sequence.some((v,i)=>!Number.isInteger(v)||v<1||v>faces||(i<sequence.length-1?v!==1:v===1)))throw new RangeError("Invalid reroll receipt");
 return sequence[sequence.length-1];
}
function resolveHpRoll(faces,totalLevel,receipt){
 hitDie(faces);level(totalLevel);
 if(totalLevel===1)throw new RangeError("Level 1 has no upgrade roll");
 const first=acceptedRoll(faces,receipt?.first);
 const needsExtra=totalLevel<=4&&first<Math.floor(faces/2)+1;
 if(!needsExtra&&receipt?.extra!=null)throw new RangeError("Unexpected extra roll");
 const extra=needsExtra?acceptedRoll(faces,receipt?.extra):null;
 return Math.max(first,extra??first)+1;
}
function resolveHpEntry(faces,totalLevel,entry){
 hitDie(faces);level(totalLevel);
 if(totalLevel===1||!entry||typeof entry!=="object"||Array.isArray(entry))throw new RangeError("Invalid upgrade choice");
 if(entry.mode==="fixed"){
  if(entry.roll!=null)throw new RangeError("Fixed choice cannot contain a roll");
  return Math.floor(faces/2)+1;
 }
 if(entry.mode!==undefined&&entry.mode!=="roll")throw new RangeError("Invalid upgrade mode");
 return resolveHpRoll(faces,totalLevel,entry.roll);
}
function rollHp(faces,totalLevel,options){
 hitDie(faces);level(totalLevel);
 if(totalLevel===1)throw new RangeError("Level 1 has no upgrade roll");
 const draw=()=>{
  const rolls=[];
  do{
   if(rolls.length>=2000)throw new RangeError("Reroll limit");
   rolls.push(getRoll("1d"+faces,options).total);
  }while(rolls[rolls.length-1]===1);
  return rolls;
 };
 const first=draw();
 const extra=totalLevel<=4&&first[first.length-1]<Math.floor(faces/2)+1?draw():null;
 const receipt={first,extra};
 return {receipt,die:resolveHpRoll(faces,totalLevel,receipt)};
}
const api=Object.freeze({PROFILE,enabled,compensationSlots,compensationSlotIds,compensationOriginFeats,validateCompensationSelections,lifeSlotIds,rollAbilityGroups,chooseAbilityGroup,resolveHpRoll,resolveHpEntry,rollHp});
if(typeof module==="object"&&module.exports)module.exports=api;else root.HouseRulesP0=api;
})(globalThis);
