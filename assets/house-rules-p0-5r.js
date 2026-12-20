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
// DEC-003 and delegated DEC-004: public-safe projection from private candidate; no recipe data or extra state.
const professionOptions = Object.freeze([
  Object.freeze({id:"gathering",name:"採集"}),
  Object.freeze({id:"alchemy",name:"煉金"}),
  Object.freeze({id:"smithing",name:"鍛造"}),
  Object.freeze({id:"enchanting",name:"附魔"}),
  Object.freeze({id:"crafting",name:"工藝"}),
  Object.freeze({id:"cooking",name:"烹飪"})
]);
const professionToolMap=Object.freeze(Object.fromEntries(Object.entries({"gathering":["草藥工具"],"alchemy":["鍊金工具"],"smithing":["鐵匠工具"],"enchanting":["珠寶工工具"],"crafting":["木工工具"],"cooking":["炊具"]}).map(([id,tools])=>[id,Object.freeze(tools)])));
function professionToolGrants(selection){const c=normalizeProfessionChoices(selection);if(!c.ok)return [];return [...new Set([c.primary,c.secondary].flatMap(id=>professionToolMap[id]||[]))];}
const ids = new Set(professionOptions.map(p=>p.id));
const rarities = Object.freeze(["common","uncommon","rare","veryRare","legendary"]);
const rankNames = Object.freeze(["學徒","熟練工","專家","工匠","大師"]);
function fail(reason){return {ok:false,reason};}
function normalizeProfessionChoices(selection){
  if(selection==null)return {ok:true,primary:null,secondary:null};
  if(typeof selection!=="object"||Array.isArray(selection)||Object.keys(selection).some(k=>!["primary","secondary"].includes(k)))return fail("invalid-selection");
  const {primary=null,secondary=null}=selection;
  if((primary!==null&&!ids.has(primary))||(secondary!==null&&!ids.has(secondary)))return fail("invalid-profession");
  if(secondary!==null&&(primary===null||primary===secondary))return fail("invalid-secondary");
  return {ok:true,primary,secondary};
}


// Project creator categories without rewriting saved profession IDs or receipts.
const craftToolIds=Object.freeze(["smithing","crafting","cooking"]);
const creatorCategory=id=>craftToolIds.includes(id)?"craft":id;
const professionCreatorOptions=Object.freeze([
 ...professionOptions.filter(option=>!craftToolIds.includes(option.id)),
 Object.freeze({id:"craft",name:"製作",tools:Object.freeze(craftToolIds.map(id=>Object.freeze({id,name:professionToolMap[id][0]})))})
]);
function selectProfessionForCreator(prior,slot,category,tool=null){
 const old=normalizeProfessionChoices(prior);
 if(!old.ok)return old;
 if(slot!=="primary"&&slot!=="secondary")return fail("invalid-slot");
 const option=professionCreatorOptions.find(p=>p.id===category);
 if(category!==null&&!option)return fail("invalid-profession");
 if(category==="craft"? !craftToolIds.includes(tool):tool!==null)return fail("invalid-starter-tool");
 const id=category==="craft"?tool:category;
 const next={primary:old.primary,secondary:old.secondary};
 if(old[slot]===id)return {ok:true,...next};
 const other=slot==="primary"?"secondary":"primary";
 if(id!==null&&creatorCategory(id)===creatorCategory(old[other]))return fail("duplicate-profession-category");
 next[slot]=id;
 if(slot==="primary"&&id===null)next.secondary=null;
 return normalizeProfessionChoices(next);
}

function professionGiftToken(slot,id){
 const tool=professionToolMap[id]?.[0];
 return tool?tool+"（"+(slot==="primary"?"主要":"次要")+"生活技能贈送）":"";
}
function reconcileProfessionToolGear(gear,selection){
 const selected=normalizeProfessionChoices(selection);
 if(!selected.ok||!gear||typeof gear!=="object")return gear;
 const prior=gear.professionToolGrant24;
 if(!prior&&!selected.primary)return gear;
 const record={primary:null,secondary:null};
 let raw=typeof gear.items==="string"?gear.items:"";
 const parts=raw.split(/([、,\n])/);
 function removeToken(token){
  const i=parts.findIndex((part,j)=>j%2===0&&part.trim()===token);
  if(i<0)return false;
  if(i+1<parts.length)parts.splice(i,2);
  else if(i>0)parts.splice(i-1,2);
  else parts.splice(i,1);
  return true;
 }
 const added=[];
 for(const slot of ["primary","secondary"]){
  const old=prior?.[slot]??null,wanted=selected[slot];
  if(old==="lost"||(old!==null&&!ids.has(old))){record[slot]="lost";continue}
  if(old===wanted){record[slot]=old;continue}
  if(old!==null&&!removeToken(professionGiftToken(slot,old))){record[slot]="lost";continue}
  record[slot]=wanted;
  if(wanted!==null)added.push(professionGiftToken(slot,wanted));
 }
 raw=parts.join("");
 for(const token of added){if(!raw.split(/[、,\n]/).some(x=>x.trim()===token))raw=[raw,token].filter(Boolean).join("、")}
 return {...gear,items:raw,professionToolGrant24:record};
}
function professionOwnedGiftTools(gear,selection){
 const c=normalizeProfessionChoices(selection);if(!c.ok)return [];
 const items=String(gear?.items??"").split(/[、,\n]/).map(x=>x.trim());
 return ["primary","secondary"].filter(slot=>c[slot]&&gear?.professionToolGrant24?.[slot]===c[slot]&&items.includes(professionGiftToken(slot,c[slot]))).map(slot=>professionToolMap[c[slot]][0]);
}

function projectProfessionRank(totalLevel,proficiencyBonus){
  if(!Number.isInteger(totalLevel)||totalLevel<1||totalLevel>20)return fail("invalid-total-level");
  const expected=2+Math.floor((totalLevel-1)/4);
  if(proficiencyBonus!==expected)return fail("level-pb-mismatch");
  return {ok:true,pb:expected,rank:rankNames[expected-2],primaryCap:rarities[expected-2],secondaryCap:rarities[Math.min(expected-2,1)],status:"DELEGATED_DEC004"};
}
function restoreProfessionSelectionFields(profile){
  if(!profile||typeof profile!=="object"||Array.isArray(profile))throw Error("Invalid profession parent profile");
  if(!Object.hasOwn(profile,"professionChoices"))return {};
  const result=normalizeProfessionChoices(profile.professionChoices);
  if(!result.ok)throw Error("Invalid profession choices: "+result.reason);
  return {professionChoices:{primary:result.primary,secondary:result.secondary}};
}


// 2024 official recipe, separate from the local two-hour campaign trial.
const officialCraftSource="srd52";
const officialCraftRef="https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=103";
const professionOfficialMaterials=Object.freeze([
 Object.freeze({id:"srd52.raw-materials.healing-potion",name:"治療藥水原料（價值 25 GP）",category:"製作原料",rarity:"common",status:"ADOPTED",gpValue:25,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:officialCraftRef})
]);
const professionOfficialRecipes=Object.freeze([
 Object.freeze({id:"srd52.potion-of-healing",name:"治療藥水",profession:"alchemy",rarity:"common",status:"ADOPTED",hours:8,output:Object.freeze({kind:"magic",id:"potion-of-healing|xdmg",name:"治療藥水",quantity:1}),effect:"恢復 2d4＋2 點生命值",tools:Object.freeze(["草藥工具"]),ingredients:Object.freeze([Object.freeze({id:professionOfficialMaterials[0].id,quantity:1})]),sourceRef:officialCraftRef})
]);
// Compendium coverage can expand without granting a craftable runtime output.
const professionOfficialReferenceRecipes=Object.freeze([
 ...professionOfficialRecipes,
 Object.freeze({id:"srd52.antitoxin",name:"解毒劑",hours:40,tools:Object.freeze(["草藥工具"]),materialSummary:"由主持人確認的原料（價值 25 GP）",output:Object.freeze({name:"解毒劑",quantity:1}),effect:"以附贈動作飲用。接下來 1 小時，避免或結束中毒狀態的豁免具有優勢。",sourceRef:officialCraftRef})
]);
const api=Object.freeze({PROFILE,enabled,professionOfficialRecipes,professionOfficialReferenceRecipes,professionOfficialMaterials,professionOptions,professionCreatorOptions,selectProfessionForCreator,professionToolMap,professionToolGrants,professionGiftToken,reconcileProfessionToolGear,professionOwnedGiftTools,normalizeProfessionChoices,projectProfessionRank,restoreProfessionSelectionFields,compensationSlots,compensationSlotIds,compensationOriginFeats,validateCompensationSelections,lifeSlotIds,rollAbilityGroups,chooseAbilityGroup,resolveHpRoll,resolveHpEntry,rollHp});
if(typeof module==="object"&&module.exports)module.exports=api;else root.HouseRulesP0=api;
})(globalThis);
