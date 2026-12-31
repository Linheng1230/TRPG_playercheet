/* House rule policy adapter — Issue #232. The PROFILE is a stable save ID,
 * No character state, automatic grants, or second dice engine.
 * The creator must explicitly opt in and persist the roll receipts. */
(function(root){
"use strict";
const PROFILE="house-2024-v0.48";
const plusOne=typeof module==="object"&&module.exports?require("./data/magic-weapons-plus-one-srd52.js"):root.SRD52PlusOneWeapons;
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


// Craft catalog: the 2024 official recipe and the local house trial recipe
// coexist under distinct IDs and modes. Official crafting is available to any
// 2024 character; the trial stays house-profile only and needs DM confirmation.
const officialCraftSource="srd52";
const officialCraftRef="https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=103";
// SRD 5.2.1 pp.92–94,100,103: barding is a mount-sized armor variant.
// Use the corresponding armor tool; for the specific fitting the GM confirms the tool and materials.
const officialBarding52=Object.freeze([
 ["padded-armor","襯墊甲","Padded Armor","crafting","織布工具",5,8,"輕甲，AC 11＋敏捷",true],
 ["leather-armor","皮甲","Leather Armor","crafting","皮匠工具",10,10,"輕甲，AC 11＋敏捷"],
 ["studded-leather-armor","鑲釘皮甲","Studded Leather Armor","crafting","皮匠工具",45,13,"輕甲，AC 12＋敏捷"],
 ["hide-armor","獸皮甲","Hide Armor","crafting","皮匠工具",10,12,"中甲，AC 12＋敏捷（最多＋2）"],
 ["chain-shirt","鍊甲衫","Chain Shirt","smithing","鐵匠工具",50,20,"中甲，AC 13＋敏捷（最多＋2）"],
 ["scale-mail","鱗甲","Scale Mail","smithing","鐵匠工具",50,45,"中甲，AC 14＋敏捷（最多＋2）",true],
 ["breastplate","胸甲","Breastplate","smithing","鐵匠工具",400,20,"中甲，AC 14＋敏捷（最多＋2）"],
 ["half-plate","半身板甲","Half Plate Armor","smithing","鐵匠工具",750,40,"中甲，AC 15＋敏捷（最多＋2）",true],
 ["ring-mail","環甲","Ring Mail","smithing","鐵匠工具",30,40,"重甲，AC 14",true],
 ["chain-mail","鍊甲","Chain Mail","smithing","鐵匠工具",75,55,"重甲，AC 16",true,13],
 ["splint-armor","板條甲","Splint Armor","smithing","鐵匠工具",200,60,"重甲，AC 17",true,15],
 ["plate-armor","全身板甲","Plate Armor","smithing","鐵匠工具",1500,65,"重甲，AC 18",true,15]
].map(([slug,name,en,profession,tool,price,weight,armor,stealth,str])=>["barding-"+slug,"獸甲（"+name+"）","Barding ("+en+")",profession,tool,weight*2,
 "坐騎專用；"+armor+"；售價 "+price*4+" GP，重量 "+weight*2+" 磅。"+(stealth?"隱匿檢定劣勢。":"")+(str?"力量低於 "+str+" 時速度減 10 呎。":"")+"工具及合身由 GM 確認；未受該類護甲訓練時，涉及力量或敏捷的 D20 檢定具劣勢，且不能施法。成品登記至背包，不自動裝備或增加玩家 AC。德魯伊獸形穿戴由 GM 裁定。",price*4,"GP"]));
const officialEquipmentCraftRef52=slug=>slug.startsWith("barding-")?officialCraftRef.replace("#page=103","#page=100"):officialCraftRef;
// SRD equipment: exact same reference IDs promoted to existing native craft.
const officialUtilityGear52=Object.freeze([
 ["backpack","背包","Backpack","crafting","皮匠工具",5,"可裝載最多30磅且體積不超過1立方呎；也可當馬鞍袋。容量由玩家／GM判定。"],
 ["barrel","木桶","Barrel","crafting","木匠工具",70,"可盛40加侖液體或4立方呎乾貨；容量由玩家／GM判定。"],
 ["iron-pot","鐵鍋","Iron Pot","smithing","鐵匠工具",10,"可盛1加侖內容物；容量由玩家／GM判定。"],
 ["glass-bottle","玻璃瓶","Glass Bottle","crafting","玻璃工具",2,"最多容納1.5品脫；容量由玩家／GM判定。"],
 ["crowbar","撬棍","Crowbar","smithing","鐵匠工具",5,"適合利用槓桿的力量檢定具優勢；由GM判定。"],
 ["grappling-hook","攀爬鉤","Grappling Hook","smithing","鐵匠工具",4,"使用動作向50呎內可鉤住處投擲，敏捷（雜技）DC13；成功且接有繩索才能攀爬，由GM判定。"],
 ["manacles","鐐銬","Manacles","crafting","修補工具",6,"使用動作束縛5呎內已受擒抱、失能或束縛的小型或中型生物：敏捷（巧手）DC13；攻擊劣勢、固定時束縛。逃脫DC20巧手、破壞DC25運動、開鎖DC15巧手（盜賊工具）；附鑰匙，由GM判定。"],
 ["shovel","鏟子","Shovel","crafting","修補工具",5,"在土壤等材料工作1小時可挖出各邊5呎的坑；由GM判定。"],
 ["travelers-clothes","旅行服","Traveler’s Clothes","crafting","織布工具",4,"適合各種環境旅行的耐穿衣物。"],
 ["tent","帳篷","Tent","crafting","織布工具",20,"最多供兩名小型或中型生物睡眠；由GM判定。"],
 ["ink","墨水","Ink","crafting","書法工具",0,"一瓶1盎司，可書寫約500頁；用量由GM判定。",10],
 ["lock","鎖","Lock","crafting","修補工具",1,"附鑰匙；遊戲內無鑰匙開鎖須用盜賊工具及敏捷（巧手）DC15，由GM判定。",10],
 ["bullseye-lantern","聚光提燈","Bullseye Lantern","crafting","修補工具",2,"使用油作燃料：60呎錐形明亮光照及額外60呎微光。一瓶油累計燃燒6小時，由GM判定。",10],
 ["magnifying-glass","放大鏡","Magnifying Glass","crafting","玻璃工具",0,"鑑定或檢視細微物品的檢定具優勢；其他用途由GM判定。",100],
 ["spyglass","望遠鏡","Spyglass","crafting","玻璃工具",1,"觀察的物體放大至兩倍；不自動增添察覺加值。",1000],
 ["paper","紙","Paper","crafting","鍊金工具",0,"一張約可手寫250字；由GM裁定。",2,"SP"],
 ["portable-ram","便攜式攻城槌","Portable Ram","crafting","木匠工具",35,"遊戲內破門的力量檢定有專屬加值，可由另一名角色協助；由GM裁定，不自動改變角色數值。",4,"GP"],
 ["waterskin","水袋","Waterskin","crafting","皮匠工具",5,"容量4品脫；資料列重量為裝滿時5磅。製作不會登記水量，實際負重可由玩家調整。",2,"SP"],
 ["flask","扁瓶","Flask","crafting","修補工具",1,"容量1品脫；由GM裁定。",2,"CP"],
 ["basket","籃子","Basket","crafting","織布工具",2,"容量40磅且不超過2立方呎；由GM裁定。",4,"SP"],
 ["ink-pen","墨水筆","Ink Pen","crafting","木雕工具",0,"配合墨水書寫或繪畫。",2,"CP"],
 ["jug","陶壺","Jug","crafting","陶匠工具",4,"容量1加侖；由GM裁定。",2,"CP"],
 ...officialBarding52
]);
// SRD pp.206–207,235–236: direct effects, or explicit daily preparation for spell-casting items.
const nativePotionId52=slug=>/^(elixir-of-|oil-of-|philter-of-)/.test(slug)?slug:"potion-of-"+slug;
const nativePotions52=Object.freeze([
 ["climbing","攀爬藥水","Climbing","common",20,25,"飲用後1小時攀爬速度等於速度，攀爬力量（運動）檢定具優勢；由GM裁定。"],
 ["animal-friendship","化獸為友藥水","Animal Friendship","uncommon",40,100,"飲用後可施放 3 環版本的化獸為友（豁免 DC 13）；依原法術處理。","animal-friendship"],
 ["growth","成長藥水","Growth","uncommon",40,100,"飲用後獲得變巨效果10分鐘，無需專注；由GM裁定。"],
 ["water-breathing","水下呼吸藥水","Water Breathing","uncommon",40,100,"飲用後24小時可在水下呼吸；由GM裁定。"],
 ["clairvoyance","鷹眼術藥水","Clairvoyance","rare",200,1000,"飲用後獲得鷹眼術效果，依原法術持續時間，無需專注；由GM裁定。"],
 ["diminution","縮小藥水","Diminution","rare",200,1000,"飲用後獲得縮小效果1d4小時，無需專注；由GM裁定。"],
 ["gaseous-form","氣化形體藥水","Gaseous Form","rare",200,1000,"飲用後獲得氣化形體效果1小時，無需專注；可用附贈動作提前結束。"],
 ["heroism","英勇藥水","Heroism","rare",200,1000,"飲用後獲得10點臨時生命值及祝福術效果，均持續1小時，無需專注；由GM裁定。"],
 ["invisibility","隱形藥水","Invisibility","rare",200,1000,"飲用後隱形1小時，進行攻擊擲骰、造成傷害或施法即提前結束。"],
 ["invulnerability","堅不可摧藥水","Invulnerability","rare",200,1000,"飲用後1分鐘內對所有傷害具抗性；由GM裁定。"],
 ["mind-reading","讀心藥水","Mind Reading","rare",200,1000,"飲用後獲得偵測思想效果10分鐘（豁免DC 13），無需專注；由GM裁定。"],
 ["flying","飛行藥水","Flying","veryRare",500,10000,"飲用後1小時獲得等同速度的飛行速度，可懸浮；效果結束時若仍在空中且無其他支撐則墜落。"],
 ["longevity","延壽藥水","Longevity","veryRare",500,10000,"飲用後生理年齡減少1d6+6年，最低13歲；之後每次飲用累積10%機率反而增加1d6+6年，由GM記錄裁定。"],
 ["speed","加速藥水","Speed","veryRare",500,10000,"飲用後獲得加速術效果1分鐘，無需專注，結束時無通常的倦怠效果。"],
 ["vitality","活力藥水","Vitality","veryRare",500,10000,"飲用後移除全部力竭及中毒狀態，24小時內花費生命骰恢復的生命值取最大；由GM裁定。"],
 // SRD 5.2.1 pp.220,233–236: direct-effect consumables, fixed variant chosen by GM.
 ["acid-resistance","強酸抗性藥水","Acid Resistance","uncommon",40,100,"飲用後對強酸傷害具抗性1小時；GM確認抗性種類。"] /* p.236 */,
 ["cold-resistance","寒冷抗性藥水","Cold Resistance","uncommon",40,100,"飲用後對寒冷傷害具抗性1小時；GM確認抗性種類。"] /* p.236 */,
 ["fire-resistance","火焰抗性藥水","Fire Resistance","uncommon",40,100,"飲用後對火焰傷害具抗性1小時；GM確認抗性種類。"] /* p.236 */,
 ["force-resistance","力場抗性藥水","Force Resistance","uncommon",40,100,"飲用後對力場傷害具抗性1小時；GM確認抗性種類。"] /* p.236 */,
 ["lightning-resistance","閃電抗性藥水","Lightning Resistance","uncommon",40,100,"飲用後對閃電傷害具抗性1小時；GM確認抗性種類。"] /* p.236 */,
 ["necrotic-resistance","暗蝕抗性藥水","Necrotic Resistance","uncommon",40,100,"飲用後對暗蝕傷害具抗性1小時；GM確認抗性種類。"] /* p.236 */,
 ["poison-resistance","毒素抗性藥水","Poison Resistance","uncommon",40,100,"飲用後對毒素傷害具抗性1小時；GM確認抗性種類。"] /* p.236 */,
 ["psychic-resistance","心靈抗性藥水","Psychic Resistance","uncommon",40,100,"飲用後對心靈傷害具抗性1小時；GM確認抗性種類。"] /* p.236 */,
 ["radiant-resistance","光耀抗性藥水","Radiant Resistance","uncommon",40,100,"飲用後對光耀傷害具抗性1小時；GM確認抗性種類。"] /* p.236 */,
 ["thunder-resistance","雷鳴抗性藥水","Thunder Resistance","uncommon",40,100,"飲用後對雷鳴傷害具抗性1小時；GM確認抗性種類。"] /* p.236 */,
 ["hill-giant-strength","山丘巨人之力藥水","Hill Giant Strength","uncommon",40,100,"飲用後力量變為21，持續1小時；原力量等於或高於此值則無效果。"] /* p.235 */,
 ["frost-giant-strength","霜巨人之力藥水","Frost Giant Strength","rare",200,1000,"飲用後力量變為23，持續1小時；原力量等於或高於此值則無效果。"] /* p.235 */,
 ["stone-giant-strength","石巨人之力藥水","Stone Giant Strength","rare",200,1000,"飲用後力量變為23，持續1小時；原力量等於或高於此值則無效果。"] /* p.235 */,
 ["fire-giant-strength","火巨人之力藥水","Fire Giant Strength","rare",200,1000,"飲用後力量變為25，持續1小時；原力量等於或高於此值則無效果。"] /* p.235 */,
 ["cloud-giant-strength","雲巨人之力藥水","Cloud Giant Strength","veryRare",500,10000,"飲用後力量變為27，持續1小時；原力量等於或高於此值則無效果。"] /* p.235 */,
 ["storm-giant-strength","風暴巨人之力藥水","Storm Giant Strength","legendary",1000,50000,"飲用後力量變為29，持續1小時；原力量等於或高於此值則無效果。"] /* p.235 */,
 ["greater-healing","高等治療藥水","Greater Healing","uncommon",40,100,"飲用後恢復4d4＋4點生命值。"] /* p.236 */,
 ["superior-healing","強效治療藥水","Superior Healing","rare",200,1000,"飲用後恢復8d4＋8點生命值。"] /* p.236 */,
 ["supreme-healing","極效治療藥水","Supreme Healing","veryRare",500,10000,"飲用後恢復10d4＋20點生命值。"] /* p.236 */,
 ["poison","劇毒藥水","Poison","uncommon",40,100,"飲下後4d6毒素傷害，體質豁免DC13失敗則中毒1小時；鑑定術可辨明真相，由GM裁定。"] /* p.236 */,
 ["elixir-of-health","健康靈藥","Elixir of Health","rare",200,1000,"飲用後解除魔法疫病、目盲、耳聾、麻痺與中毒；由GM裁定。"] /* p.220 */,
 ["oil-of-etherealness","以太化之油","Oil of Etherealness","rare",200,1000,"塗抹10分鐘後獲得以太化術效果1小時；一瓶適用中型或更小生物，體型每增一級多用一瓶。"] /* p.233 */,
 ["oil-of-sharpness","銳鋒之油","Oil of Sharpness","veryRare",500,10000,"塗抹1分鐘，將一件造成揮砍或穿刺的非魔法近戰武器或20件非魔法彈藥轉為＋3武器／彈藥；由GM裁定。"] /* p.233 */,
 ["oil-of-slipperiness","滑溜之油","Oil of Slipperiness","uncommon",40,100,"塗抹10分鐘後獲得行動自如術效果8小時；一瓶適用中型或更小生物，體型每增一級多用一瓶；或以魔法動作灑在10呎方形地面，產生油膩術效果8小時。"] /* p.233 */,
 ["philter-of-love","迷情媚藥","Philter of Love","uncommon",40,100,"飲下後10分鐘內初次看到的生物使飲用者受魅惑1小時；由GM裁定。"] /* p.234 */
]);
const potionCraftRef52=officialCraftRef.replace("#page=103","#page=207");
// SRD 5.2.1 pp.207,238–239: nonconsumable fixed rings; spell-casting rings require daily preparation.
const nativeRings52=Object.freeze([
 ["mind-shielding","心靈護盾戒指","Mind Shielding","uncommon",80,200],
 ["swimming","善泳戒指","Swimming","uncommon",80,200],
 ["warmth","溫暖戒指","Warmth","uncommon",80,200],
 ["jumping","跳躍戒指","Jumping","uncommon",80,200,"jump"],
 ["water-walking","水上行走戒指","Water Walking","uncommon",80,200,"water-walk"],
 ["evasion","反射閃避戒指","Evasion","rare",400,2000],
 ["feather-falling","羽落戒指","Feather Falling","rare",400,2000],
 ["free-action","自由行動戒指","Free Action","rare",400,2000],
 ["protection","防護戒指","Protection","rare",400,2000],
 ["the-ram","公羊戒指","the Ram","rare",400,2000],
 ["x-ray-vision","X射線戒指","X-Ray Vision","rare",400,2000],
 ["regeneration","再生戒指","Regeneration","veryRare",1000,20000],
 ["invisibility","隱身戒指","Invisibility","legendary",2000,100000],
 ["spell-turning","法術反轉戒指","Spell Turning","legendary",2000,100000],
 // SRD 5.2.1 p.238: each resistance variant is selected by the GM.
 ["acid-resistance","強酸抗性戒指","Acid Resistance","rare",400,2000],
 ["cold-resistance","寒冷抗性戒指","Cold Resistance","rare",400,2000],
 ["fire-resistance","火焰抗性戒指","Fire Resistance","rare",400,2000],
 ["force-resistance","力場抗性戒指","Force Resistance","rare",400,2000],
 ["lightning-resistance","閃電抗性戒指","Lightning Resistance","rare",400,2000],
 ["necrotic-resistance","暗蝕抗性戒指","Necrotic Resistance","rare",400,2000],
 ["poison-resistance","毒素抗性戒指","Poison Resistance","rare",400,2000],
 ["psychic-resistance","心靈抗性戒指","Psychic Resistance","rare",400,2000],
 ["radiant-resistance","光耀抗性戒指","Radiant Resistance","rare",400,2000],
 ["thunder-resistance","雷鳴抗性戒指","Thunder Resistance","rare",400,2000]
]);
const nativeResistanceRingGem52=Object.freeze({"acid-resistance":"珍珠","cold-resistance":"碧璽","fire-resistance":"石榴石","force-resistance":"藍寶石","lightning-resistance":"黃水晶","necrotic-resistance":"煤玉","poison-resistance":"紫水晶","psychic-resistance":"玉石","radiant-resistance":"黃玉","thunder-resistance":"尖晶石"});
// SRD 5.2.1 pp.207,209,213–216,224,232,234,253: fixed Wondrous Items, using Tinker’s Tools.
const nativeWondrous52=Object.freeze([
 ["amulet-of-proof-against-detection-and-location","反偵護符","Amulet of Proof against Detection and Location","uncommon",80,200],
 ["brooch-of-shielding","護盾胸針","Brooch of Shielding","uncommon",80,200],
 ["necklace-of-adaptation","適應項鍊","Necklace of Adaptation","uncommon",80,200],
 ["periapt-of-health","保健護符","Periapt of Health","uncommon",80,200],
 ["periapt-of-wound-closure","癒合護符","Periapt of Wound Closure","uncommon",80,200],
 ["amulet-of-health","健康護符","Amulet of Health","rare",400,2000],
 ["periapt-of-proof-against-poison","闢毒護符","Periapt of Proof against Poison","rare",400,2000],
 ["boots-of-elvenkind","精靈之靴","Boots of Elvenkind","uncommon",80,200,"魔法靴"],
 ["boots-of-striding-and-springing","跑跳之靴","Boots of Striding and Springing","uncommon",80,200,"魔法靴"],
 ["boots-of-the-winterlands","雪地之靴","Boots of the Winterlands","uncommon",80,200,"魔法靴"],
 ["winged-boots","飛翼之靴","Winged Boots","uncommon",80,200,"魔法靴"],
 ["boots-of-speed","速度之靴","Boots of Speed","rare",400,2000,"魔法靴"],
 ["cloak-of-elvenkind","精靈斗篷","Cloak of Elvenkind","uncommon",80,200,"魔法斗篷"],
 ["cloak-of-protection","防護斗篷","Cloak of Protection","uncommon",80,200,"魔法斗篷"],
 ["cloak-of-the-manta-ray","蝠鱝斗篷","Cloak of the Manta Ray","uncommon",80,200,"魔法斗篷"],
 ["cloak-of-displacement","移位斗篷","Cloak of Displacement","rare",400,2000,"魔法斗篷"],
 ["gloves-of-missile-snaring","闢矢奪箭手套","Gloves of Missile Snaring","uncommon",80,200,"魔法手套"],
 ["gloves-of-swimming-and-climbing","攀泳手套","Gloves of Swimming and Climbing","uncommon",80,200,"魔法手套"],
 ["gloves-of-thievery","竊賊手套","Gloves of Thievery","uncommon",80,200,"魔法手套"],
 // SRD 5.2.1 magic items A–Z; no spell-casting prerequisite for these fixed items.
 ["belt-of-dwarvenkind","矮人腰帶","Belt of Dwarvenkind","rare",400,2000,"魔法飾品"],
 ["bracers-of-defense","防禦護腕","Bracers of Defense","rare",400,2000,"魔法護腕"],
 ["bag-of-holding","次元袋","Bag of Holding","uncommon",80,200,"魔法容器"],
 ["decanter-of-endless-water","無盡水瓶","Decanter of Endless Water","uncommon",80,200,"魔法容器"],
 ["eversmoking-bottle","無盡煙壺","Eversmoking Bottle","uncommon",80,200,"魔法容器"],
 ["eyes-of-minute-seeing","微視鏡片","Eyes of Minute Seeing","uncommon",80,200,"魔法飾品"],
 ["eyes-of-the-eagle","鷹眼鏡片","Eyes of the Eagle","uncommon",80,200,"魔法飾品"],
 ["gauntlets-of-ogre-power","食人魔力量護手","Gauntlets of Ogre Power","uncommon",80,200,"魔法手套"],
 ["goggles-of-night","夜視鏡","Goggles of Night","uncommon",80,200,"魔法飾品"],
 ["headband-of-intellect","智力頭帶","Headband of Intellect","uncommon",80,200,"魔法飾品"],
 ["rope-of-climbing","攀爬繩","Rope of Climbing","uncommon",80,200,"魔法工具"],
 // SRD 5.2.1 pp.212–253: fixed reusable wondrous items; item pages noted on each row.
 ["bag-of-devouring","吞噬袋","Bag of Devouring","veryRare",1000,20000,"魔法容器"] /* p.212 */,
 ["bracers-of-archery","射手護腕","Bracers of Archery","uncommon",80,200,"魔法護腕"] /* p.214 */,
 ["broom-of-flying","飛天掃帚","Broom of Flying","uncommon",80,200,"魔法工具"] /* p.214 */,
 ["cloak-of-invisibility","隱形斗篷","Cloak of Invisibility","legendary",2000,100000,"魔法斗篷"] /* p.215 */,
 ["dimensional-shackles","次元鐐銬","Dimensional Shackles","rare",400,2000,"魔法工具"] /* p.218 */,
 ["folding-boat","摺疊船","Folding Boat","rare",400,2000,"魔法工具"] /* p.223 */,
 ["gem-of-brightness","光彩奪目寶石","Gem of Brightness","uncommon",80,200,"魔法飾品"] /* p.223 */,
 ["lantern-of-revealing","顯像提燈","Lantern of Revealing","uncommon",80,200,"魔法工具"] /* p.228 */,
 ["mantle-of-spell-resistance","法術抗性斗篷","Mantle of Spell Resistance","rare",400,2000,"魔法斗篷"] /* p.229 */,
 ["mirror-of-life-trapping","攝心鏡","Mirror of Life Trapping","veryRare",1000,20000,"魔法工具"] /* p.230 */,
 ["pearl-of-power","法力再生珍珠","Pearl of Power","uncommon",80,200,"魔法飾品"] /* p.234 */,
 ["pipes-of-haunting","顫慄樂笙","Pipes of Haunting","uncommon",80,200,"魔法工具"] /* p.234 */,
 ["pipes-of-the-sewers","喚鼠樂笙","Pipes of the Sewers","uncommon",80,200,"魔法工具"] /* p.234 */,
 ["portable-hole","次元洞","Portable Hole","rare",400,2000,"魔法容器"] /* p.234 */,
 ["robe-of-eyes","百眼法袍","Robe of Eyes","rare",400,2000,"魔法衣物"] /* p.240 */,
 ["robe-of-scintillating-colors","虹光法袍","Robe of Scintillating Colors","veryRare",1000,20000,"魔法衣物"] /* p.240 */,
 ["rope-of-entanglement","糾纏繩","Rope of Entanglement","rare",400,2000,"魔法工具"] /* p.242 */,
 ["slippers-of-spider-climbing","蛛行便鞋","Slippers of Spider Climbing","uncommon",80,200,"魔法靴"] /* p.244 */,
 ["stone-of-good-luck","吉運之石","Stone of Good Luck (Luckstone)","uncommon",80,200,"魔法飾品"] /* p.248 */,
 ["wings-of-flying","飛翼斗篷","Wings of Flying","rare",400,2000,"魔法斗篷"] /* p.253 */,
 ["talisman-of-the-sphere","法球護符","Talisman of the Sphere","legendary",2000,100000,"魔法飾品"] /* p.249 */,
 ["gem-of-seeing","真視寶石","Gem of Seeing","rare",400,2000,"魔法飾品"] /* p.223 */
]);
// SRD pp.206–207 and item pages: exact Rod/Wand IDs and selected Wondrous Item variants.
const nativeMagicTools52=Object.freeze([
 ["immovable-rod","不動權杖","Immovable Rod","uncommon",80,200,"魔法權杖","木雕工具",227],
 ["rod-of-rulership","統御權杖","Rod of Rulership","rare",400,2000,"魔法權杖","木雕工具",242],
 ["rod-of-security","庇護權杖","Rod of Security","veryRare",1000,20000,"魔法權杖","木雕工具",242],
 ["rod-of-absorption","吸收權杖","Rod of Absorption","veryRare",1000,20000,"魔法權杖","木雕工具",241],
 ["wand-of-secrets","探秘魔杖","Wand of Secrets","uncommon",80,200,"魔法魔杖","木雕工具",251],
 ["wand-of-enemy-detection","搜敵魔杖","Wand of Enemy Detection","rare",400,2000,"魔法魔杖","木雕工具",250],
 ["wand-of-paralysis","麻痺魔杖","Wand of Paralysis","rare",400,2000,"魔法魔杖","木雕工具",251],
 ["1-wand-of-the-war-mage","+1 戰法師魔杖","+1 Wand of the War Mage","uncommon",80,200,"魔法魔杖","木雕工具",251],
 ["2-wand-of-the-war-mage","+2 戰法師魔杖","+2 Wand of the War Mage","rare",400,2000,"魔法魔杖","木雕工具",251],
 ["3-wand-of-the-war-mage","+3 戰法師魔杖","+3 Wand of the War Mage","veryRare",1000,20000,"魔法魔杖","木雕工具",251],
 ["wand-of-magic-detection","搜魔魔杖","Wand of Magic Detection","uncommon",80,200,"魔法魔杖","木雕工具",251,"detect-magic"],
 ["wand-of-magic-missiles","魔法飛彈魔杖","Wand of Magic Missiles","uncommon",80,200,"魔法魔杖","木雕工具",251,"magic-missile"],
 ["wand-of-web","蛛網魔杖","Wand of Web","uncommon",80,200,"魔法魔杖","木雕工具",251,"web"],
 ["wand-of-fireballs","火球魔杖","Wand of Fireballs","rare",400,2000,"魔法魔杖","木雕工具",250,"fireball"],
 ["wand-of-lightning-bolts","閃電束魔杖","Wand of Lightning Bolts","rare",400,2000,"魔法魔杖","木雕工具",251,"lightning-bolt"],
 ["wand-of-polymorph","變形魔杖","Wand of Polymorph","veryRare",1000,20000,"魔法魔杖","木雕工具",251,"polymorph"],
 ["bag-of-tricks-gray","魔術袋，灰色","Bag of Tricks, Gray","uncommon",80,200,"魔法容器","修補工具",212],
 ["bag-of-tricks-rust","魔術袋，鐵鏽色","Bag of Tricks, Rust","uncommon",80,200,"魔法容器","修補工具",212],
 ["bag-of-tricks-tan","魔術袋，棕褐色","Bag of Tricks, Tan","uncommon",80,200,"魔法容器","修補工具",212],
 ["carpet-of-flying-3-ft-5-ft","飛毯（3呎×5呎）","Carpet of Flying, 3 ft. × 5 ft.","veryRare",1000,20000,"魔法奇物","修補工具",215],
 ["carpet-of-flying-4-ft-6-ft","飛天魔毯，4呎x6呎","Carpet of Flying, 4 ft. × 6 ft.","veryRare",1000,20000,"魔法奇物","修補工具",215],
 ["carpet-of-flying-5-ft-7-ft","飛天魔毯，5呎x7呎","Carpet of Flying, 5 ft. × 7 ft.","veryRare",1000,20000,"魔法奇物","修補工具",215],
 ["carpet-of-flying-6-ft-9-ft","飛天魔毯，6呎x9呎","Carpet of Flying, 6 ft. × 9 ft.","veryRare",1000,20000,"魔法奇物","修補工具",215],
 ["horseshoes-of-speed","加速馬蹄鐵","Horseshoes of Speed","rare",400,2000,"魔法奇物","修補工具",227],
 ["horseshoes-of-a-zephyr","西風馬蹄鐵","Horseshoes of a Zephyr","veryRare",1000,20000,"魔法奇物","修補工具",226],
 ["boots-of-levitation","浮空之靴","Boots of Levitation","rare",400,2000,"魔法奇物","修補工具",213,"levitate"],
 ["cape-of-the-mountebank","江湖騙子披風","Cape of the Mountebank","rare",400,2000,"魔法奇物","修補工具",215,"dimension-door"],
 ["cloak-of-arachnida","節肢斗篷","Cloak of Arachnida","veryRare",1000,20000,"魔法奇物","修補工具",215,"web"],
 ["cloak-of-the-bat","蝙蝠斗篷","Cloak of the Bat","rare",400,2000,"魔法奇物","修補工具",216,"polymorph"],
 ["eyes-of-charming","魅惑鏡片","Eyes of Charming","uncommon",80,200,"魔法奇物","修補工具",221,"charm-person"],
 ["hat-of-disguise","易容帽","Hat of Disguise","uncommon",80,200,"魔法奇物","修補工具",224,"disguise-self"],
 ["helm-of-comprehending-languages","通曉語言頭盔","Helm of Comprehending Languages","uncommon",80,200,"魔法奇物","修補工具",226,"comprehend-languages"],
 ["helm-of-teleportation","傳送頭盔","Helm of Teleportation","rare",400,2000,"魔法奇物","修補工具",226,"teleport"],
 ["medallion-of-thoughts","讀心勳章","Medallion of Thoughts","uncommon",80,200,"魔法奇物","修補工具",230,"detect-thoughts"],
 ["sending-stones","短訊石","Sending Stones","uncommon",80,200,"魔法奇物","修補工具",243,"sending"],
 ["wind-fan","造風之扇","Wind Fan","uncommon",80,200,"魔法奇物","修補工具",253,"gust-of-wind"],
 ["crystal-ball","水晶球","Crystal Ball","veryRare",1000,20000,"魔法奇物","修補工具",216,"scrying"],
 ["crystal-ball-of-true-seeing","真知水晶球","Crystal Ball of True Seeing","legendary",2000,100000,"魔法奇物","修補工具",216,"scrying"],
 ["ring-of-telekinesis","心靈遙控戒指","Ring of Telekinesis","veryRare",1000,20000,"魔法戒指","珠寶工具",239,"telekinesis"],
 ["circlet-of-blasting","爆裂頭飾","Circlet of Blasting","uncommon",80,200,"魔法奇物","修補工具",215,"scorching-ray"],
 ["bowl-of-commanding-water-elementals","命令水元素水缽","Bowl of Commanding Water Elementals","rare",400,2000,"魔法奇物","修補工具",214],
 ["brazier-of-commanding-fire-elementals","命令火元素火盆","Brazier of Commanding Fire Elementals","rare",400,2000,"魔法奇物","修補工具",214],
 ["censer-of-controlling-air-elementals","命令氣元素香爐","Censer of Controlling Air Elementals","rare",400,2000,"魔法奇物","修補工具",215],
 ["stone-of-controlling-earth-elementals","命令土元素石核","Stone of Controlling Earth Elementals","rare",400,2000,"魔法奇物","修補工具",248],
 ["elemental-gem-blue-sapphire","元素寶石，藍寶石","Elemental Gem, Blue Sapphire","uncommon",40,100,"魔法寶石","修補工具",220],
 ["elemental-gem-emerald","元素寶石，翡翠","Elemental Gem, Emerald","uncommon",40,100,"魔法寶石","修補工具",220],
 ["elemental-gem-red-corundum","元素寶石，紅剛玉","Elemental Gem, Red Corundum","uncommon",40,100,"魔法寶石","修補工具",220],
 ["elemental-gem-yellow-diamond","元素寶石，黃鑽石","Elemental Gem, Yellow Diamond","uncommon",40,100,"魔法寶石","修補工具",220],
 ["dust-of-disappearance","無蹤粉","Dust of Disappearance","uncommon",40,100,"魔法奇物","修補工具",219],
 ["dust-of-sneezing-and-choking","噴嚏粉","Dust of Sneezing and Choking","uncommon",40,100,"魔法奇物","修補工具",219],
 ["bead-of-force","力場珠","Bead of Force","rare",200,1000,"魔法奇物","修補工具",212],
 ["belt-of-hill-giant-strength","山丘巨人力量腰帶","Belt of Hill Giant Strength","rare",400,2000,"魔法奇物","修補工具",213],
 ["belt-of-frost-giant-strength","霜巨人力量腰帶","Belt of Frost Giant Strength","veryRare",1000,20000,"魔法奇物","修補工具",213],
 ["belt-of-stone-giant-strength","石巨人力量腰帶","Belt of Stone Giant Strength","veryRare",1000,20000,"魔法奇物","修補工具",213],
 ["belt-of-fire-giant-strength","火巨人力量腰帶","Belt of Fire Giant Strength","veryRare",1000,20000,"魔法奇物","修補工具",213],
 ["belt-of-cloud-giant-strength","雲巨人之力腰帶","Belt of Cloud Giant Strength","legendary",2000,100000,"魔法奇物","修補工具",213],
 ["belt-of-storm-giant-strength","風暴巨人力量腰帶","Belt of Storm Giant Strength","legendary",2000,100000,"魔法奇物","修補工具",213],
 ["figurine-of-wondrous-power-bronze-griffon","異能塑像，青銅獅鷲","Figurine of Wondrous Power, Bronze Griffon","rare",400,2000,"魔法奇物","修補工具",222],
 ["figurine-of-wondrous-power-ebony-fly","異能塑像，黑檀蒼蠅","Figurine of Wondrous Power, Ebony Fly","rare",400,2000,"魔法奇物","修補工具",222],
 ["figurine-of-wondrous-power-golden-lions","異能塑像，黃金獅子","Figurine of Wondrous Power, Golden Lions","rare",400,2000,"魔法奇物","修補工具",222],
 ["figurine-of-wondrous-power-ivory-goats","異能塑像，象牙山羊","Figurine of Wondrous Power, Ivory Goats","rare",400,2000,"魔法奇物","修補工具",222],
 ["figurine-of-wondrous-power-marble-elephant","異能塑像，大理石象","Figurine of Wondrous Power, Marble Elephant","rare",400,2000,"魔法奇物","修補工具",222],
 ["figurine-of-wondrous-power-obsidian-steed","異能塑像，黑曜石駒","Figurine of Wondrous Power, Obsidian Steed","veryRare",1000,20000,"魔法奇物","修補工具",222],
 ["figurine-of-wondrous-power-onyx-dog","異能塑像，瑪瑙狗狗","Figurine of Wondrous Power, Onyx Dog","rare",400,2000,"魔法奇物","修補工具",222],
 ["figurine-of-wondrous-power-serpentine-owl","異能塑像，蛇紋石鴞","Figurine of Wondrous Power, Serpentine Owl","rare",400,2000,"魔法奇物","修補工具",222],
 ["figurine-of-wondrous-power-silver-raven","異能塑像, 白銀渡鴉","Figurine of Wondrous Power, Silver Raven","uncommon",80,200,"魔法奇物","修補工具",222,"animal-messenger"],
 ["ioun-stone-agility","艾恩石, 機敏","Ioun Stone, Agility","veryRare",1000,20000,"魔法奇物","修補工具",227],
 ["ioun-stone-awareness","艾恩石, 警覺","Ioun Stone, Awareness","rare",400,2000,"魔法奇物","修補工具",227],
 ["ioun-stone-fortitude","艾恩石, 堅韌","Ioun Stone, Fortitude","veryRare",1000,20000,"魔法奇物","修補工具",227],
 ["ioun-stone-insight","艾恩石, 洞悉","Ioun Stone, Insight","veryRare",1000,20000,"魔法奇物","修補工具",227],
 ["ioun-stone-intellect","艾恩石, 才智","Ioun Stone, Intellect","veryRare",1000,20000,"魔法奇物","修補工具",227],
 ["ioun-stone-leadership","艾恩石, 統御","Ioun Stone, Leadership","veryRare",1000,20000,"魔法奇物","修補工具",227],
 ["ioun-stone-mastery","艾恩石, 精通","Ioun Stone, Mastery","legendary",2000,100000,"魔法奇物","修補工具",228],
 ["ioun-stone-protection","艾恩石, 防護","Ioun Stone, Protection","rare",400,2000,"魔法奇物","修補工具",228],
 ["ioun-stone-regeneration","艾恩石, 再生","Ioun Stone, Regeneration","legendary",2000,100000,"魔法奇物","修補工具",228],
 ["ioun-stone-strength","艾恩石, 力量","Ioun Stone, Strength","veryRare",1000,20000,"魔法奇物","修補工具",228],
 ["ioun-stone-sustenance","艾恩石, 維生","Ioun Stone, Sustenance","rare",400,2000,"魔法奇物","修補工具",228],
 ["iron-flask","收妖瓶","Iron Flask","legendary",2000,100000,"魔法奇物","修補工具",228],
 ["robe-of-the-archmagi","大法師法袍","Robe of the Archmagi","legendary",2000,100000,"魔法奇物","修補工具",240],
 ["sphere-of-annihilation","湮滅法球","Sphere of Annihilation","legendary",2000,100000,"魔法奇物","修補工具",244],
 ["well-of-many-worlds","諸界之井","Well of Many Worlds","legendary",2000,100000,"魔法奇物","修補工具",253],
 ["bead-of-nourishment","營養珠","Bead of Nourishment","common",20,25,"魔法奇物","修補工具",213],
 ["quaal-s-feather-token-anchor","夸爾羽符，錨","Quaal's Feather Token, Anchor","uncommon",40,100,"魔法奇物","修補工具",221],
 ["quaal-s-feather-token-fan","夸爾羽符，扇","Quaal's Feather Token, Fan","uncommon",40,100,"魔法奇物","修補工具",221],
 ["quaal-s-feather-token-tree","夸爾羽符，樹","Quaal's Feather Token, Tree","uncommon",40,100,"魔法奇物","修補工具",221],
 ["quaal-s-feather-token-bird","夸爾羽符，鳥","Quaal's Feather Token, Bird","rare",200,1000,"魔法奇物","修補工具",221],
 ["quaal-s-feather-token-swan-boat","夸爾羽符，天鵝船","Quaal's Feather Token, Swan Boat","rare",200,1000,"魔法奇物","修補工具",221],
 ["quaal-s-feather-token-whip","夸爾羽符，鞭","Quaal's Feather Token, Whip","rare",200,1000,"魔法奇物","修補工具",221],
 ["manual-of-bodily-health","強身手冊","Manual of Bodily Health","veryRare",1000,20000,"魔法奇物","修補工具",229],
 ["manual-of-gainful-exercise","健體手冊","Manual of Gainful Exercise","veryRare",1000,20000,"魔法奇物","修補工具",229],
 ["manual-of-quickness-of-action","靈巧手冊","Manual of Quickness of Action","veryRare",1000,20000,"魔法奇物","修補工具",230],
 ["tome-of-clear-thought","靜思卷冊","Tome of Clear Thought","veryRare",1000,20000,"魔法奇物","修補工具",249],
 ["tome-of-leadership-and-influence","統御卷冊","Tome of Leadership and Influence","veryRare",1000,20000,"魔法奇物","修補工具",249],
 ["tome-of-understanding","通曉卷冊","Tome of Understanding","veryRare",1000,20000,"魔法奇物","修補工具",250],
 ["ring-of-djinni-summoning","召喚氣巨靈戒指","Ring of Djinni Summoning","legendary",2000,100000,"魔法戒指","珠寶工具",237],
 ["amulet-of-the-planes","位面護符","Amulet of the Planes","veryRare",1000,20000,"魔法奇物","修補工具",209,"plane-shift"],
 ["robe-of-stars","星辰法袍","Robe of Stars","veryRare",1000,20000,"魔法奇物","修補工具",240,"magic-missile"],
 ["iron-bands-of-bilarro","比拉羅的鐵索","Iron Bands of Bilarro","rare",400,2000,"魔法奇物","修補工具",228],
 ["heward-s-handy-haversack","霍華德便利袋","Heward's Handy Haversack","rare",400,2000,"魔法奇物","修補工具",224],
 ["quiver-of-ehlonna","艾羅娜的箭袋","Quiver of Ehlonna","uncommon",80,200,"魔法奇物","修補工具",219]
]);
const utilityMaterialId52=slug=>"srd52.raw-materials."+slug;
// Fixed-base named gear, SRD 5.2.1 pp. 216, 229, 246–248. Special effects remain manual.
// SRD 5.2.1 pp.216, 226, 237–250: fixed item spell lists; all must be prepared on each crafting day.
const nativeMultiSpell52=Object.freeze([
 ["crystal-ball-of-mind-reading","讀心水晶球","Crystal Ball of Mind Reading","legendary",2000,100000,"魔法奇物","修補工具",216,["scrying","detect-thoughts"],null],
 ["crystal-ball-of-telepathy","心靈感應水晶球","Crystal Ball of Telepathy","legendary",2000,100000,"魔法奇物","修補工具",216,["scrying","suggestion"],null],
 ["cube-of-force","力場魔方","Cube of Force","rare",400,2000,"魔法奇物","修補工具",216,["mage-armor","shield","leomunds-tiny-hut","mordenkainens-private-sanctum","otilukes-resilient-sphere","wall-of-force"],null],
 ["cubic-gate","異界之門魔方","Cubic Gate","legendary",2000,100000,"魔法奇物","修補工具",216,["gate","plane-shift"],null],
 ["helm-of-telepathy","心靈感應頭盔","Helm of Telepathy","uncommon",80,200,"魔法奇物","修補工具",226,["detect-thoughts","suggestion"],null],
 ["ring-of-elemental-command-air","命令元素戒指（氣）","Ring of Elemental Command (Air)","legendary",2000,100000,"魔法戒指","珠寶工具",237,["chain-lightning","feather-fall","gust-of-wind","wind-wall"],null],
 ["ring-of-elemental-command-earth","命令元素戒指（土）","Ring of Elemental Command (Earth)","legendary",2000,100000,"魔法戒指","珠寶工具",237,["earthquake","stone-shape","stoneskin","wall-of-stone"],null],
 ["ring-of-elemental-command-fire","命令元素戒指（火）","Ring of Elemental Command (Fire)","legendary",2000,100000,"魔法戒指","珠寶工具",237,["burning-hands","fireball","fire-storm","wall-of-fire"],null],
 ["ring-of-elemental-command-water","命令元素戒指（水）","Ring of Elemental Command (Water)","legendary",2000,100000,"魔法戒指","珠寶工具",237,["create-or-destroy-water","ice-storm","tsunami","wall-of-ice","water-walk"],null],
 ["rod-of-alertness","警示權杖","Rod of Alertness","veryRare",1000,20000,"魔法權杖","木雕工具",241,["detect-evil-and-good","detect-magic","detect-poison-and-disease","see-invisibility"],null],
 ["rod-of-resurrection","復生權杖","Rod of Resurrection","legendary",2000,100000,"魔法權杖","木雕工具",242,["heal","resurrection"],null],
 ["staff-of-charming","魅惑法杖","Staff of Charming","rare",400,2000,"魔法法杖","木雕工具",245,["charm-person","command","comprehend-languages"],0.2],
 ["staff-of-healing","治癒法杖","Staff of Healing","rare",400,2000,"魔法法杖","木雕工具",245,["cure-wounds","lesser-restoration","mass-cure-wounds"],0.2],
 ["staff-of-fire","火焰法杖","Staff of Fire","veryRare",1000,20000,"魔法法杖","木雕工具",245,["burning-hands","fireball","wall-of-fire"],0.2],
 ["staff-of-frost","冰霜法杖","Staff of Frost","veryRare",1000,20000,"魔法法杖","木雕工具",245,["cone-of-cold","fog-cloud","ice-storm","wall-of-ice"],0.2],
 ["staff-of-power","威力法杖","Staff of Power","veryRare",1000,20000,"魔法法杖","木雕工具",245,["cone-of-cold","fireball","globe-of-invulnerability","hold-monster","levitate","lightning-bolt","magic-missile","ray-of-enfeeblement","wall-of-force"],0.2],
 ["staff-of-swarming-insects","蟲群法杖","Staff of Swarming Insects","rare",400,2000,"魔法法杖","木雕工具",246,["giant-insect","insect-plague"],0.2],
 ["staff-of-the-woodlands","叢林法杖","Staff of the Woodlands","rare",400,2000,"魔法法杖","木雕工具",247,["animal-friendship","awaken","barkskin","locate-animals-or-plants","pass-without-trace","speak-with-animals","speak-with-plants","wall-of-thorns"],0.2],
 ["wand-of-binding","定身魔杖","Wand of Binding","rare",400,2000,"魔法魔杖","木雕工具",250,["hold-monster","hold-person"],null],
 ["wand-of-fear","恐懼魔杖","Wand of Fear","rare",400,2000,"魔法魔杖","木雕工具",250,["command","fear"],null],
 ["ring-of-shooting-stars","流星戒指","Ring of Shooting Stars","veryRare",1000,20000,"魔法戒指","珠寶工具",238,["dancing-lights","light","faerie-fire"],null],
 ["staff-of-the-magi","賢者法杖","Staff of the Magi","legendary",2000,100000,"魔法法杖","木雕工具",246,["arcane-lock","conjure-elemental","detect-magic","dispel-magic","enlarge-reduce","fireball","flaming-sphere","ice-storm","invisibility","knock","light","lightning-bolt","mage-hand","passwall","plane-shift","protection-from-evil-and-good","telekinesis","wall-of-fire","web"],0.2],
]);
// SRD 5.2.1 pp.226–227,247: craft-only fixed variants, paid bases separate; no activation or generated creature.
const nativeCraftOnly52=Object.freeze([
 ["daern-s-instant-fortress","迪恩的摺疊要塞","Daern's Instant Fortress","rare",400,2000,"魔法奇物","修補工具",227,null,null],
 ["horn-of-valhalla-silver","瓦爾哈拉號角，白銀","Horn of Valhalla, Silver","rare",400,2000,"魔法奇物","修補工具",226,3,"號角"],
 ["horn-of-valhalla-brass","瓦爾哈拉號角，黃銅","Horn of Valhalla, Brass","rare",400,2000,"魔法奇物","修補工具",226,3,"號角"],
 ["horn-of-valhalla-bronze","瓦爾哈拉號角，青銅","Horn of Valhalla, Bronze","veryRare",1000,20000,"魔法奇物","修補工具",226,3,"號角"],
 ["horn-of-valhalla-iron","瓦爾哈拉號角，黑鐵","Horn of Valhalla, Iron","legendary",2000,100000,"魔法奇物","修補工具",226,3,"號角"],
 ["staff-of-the-python","巨蟒法杖","Staff of the Python","uncommon",80,200,"魔法法杖","木雕工具",247,0.2,"木杖"],
 ["apparatus-of-kwalish","誇力許裝置","Apparatus of Kwalish","legendary",2000,100000,"魔法奇物","修補工具",210,null,null],
 ["horn-of-blasting","音爆號角","Horn of Blasting","rare",400,2000,"魔法奇物","修補工具",226,3,"號角"],
]);
const nativeNamedGear52=Object.freeze([
 ["dagger-of-venom","淬毒匕首","Dagger of Venom","rare",400,2000,"匕首","鐵匠工具",2,216,1,false],
 ["mace-of-smiting","打擊之錘","Mace of Smiting","rare",400,2000,"釘頭錘","鐵匠工具",5,229,1,false],
 ["staff-of-striking","強襲法杖","Staff of Striking","veryRare",1000,20000,"木杖","木雕工具",.2,246,3,true],
 ["staff-of-thunder-and-lightning","雷霆法杖","Staff of Thunder and Lightning","veryRare",1000,20000,"木杖","木雕工具",.2,247,2,true]
]);

// SRD 5.2.1 pp.92–94,103; native armor ids remain the existing shop/equip keys.
const nativeArmor52=Object.freeze([
 ["padded-armor","襯墊甲","Padded Armor","襯墊甲","織布工具",5],
 ["studded-leather-armor","鑲釘皮甲","Studded Leather Armor","鑲釘皮甲","皮匠工具",45],
 ["chain-mail","鍊甲","Chain Mail","鍊甲","鐵匠工具",75],
 ["leather-armor","皮甲","Leather Armor","皮甲","皮匠工具",10],
 ["hide-armor","獸皮甲","Hide Armor","獸皮甲","皮匠工具",10],
 ["chain-shirt","鍊甲衫","Chain Shirt","鍊甲衫","鐵匠工具",50],
 ["scale-mail","鱗甲","Scale Mail","鱗甲","鐵匠工具",50],
 ["breastplate","胸甲","Breastplate","胸甲","鐵匠工具",400],
 ["half-plate","半身板甲","Half Plate Armor","半身板甲","鐵匠工具",750],
 ["ring-mail","環甲","Ring Mail","環甲","鐵匠工具",30],
 ["splint-armor","板條甲","Splint Armor","板條甲","鐵匠工具",200],
 ["plate-armor","全身板甲","Plate Armor","全身板甲","鐵匠工具",1500]
]);
// SRD 5.2.1 game equipment references: preserve existing canonical weapon IDs.
const nativeWeapon52=Object.freeze([
 ["dagger","匕首","Dagger",["鐵匠工具"],2,"GP"],
 ["light-hammer","輕錘","Light Hammer",["鐵匠工具"],2,"GP"],
 ["battleaxe","戰斧","Battleaxe",["鐵匠工具"],10,"GP"],
 ["flail","連枷","Flail",["鐵匠工具"],10,"GP"],
 ["glaive","長柄斧","Glaive",["鐵匠工具"],20,"GP"],
 ["greataxe","巨斧","Greataxe",["鐵匠工具"],30,"GP"],
 ["greatsword","巨劍","Greatsword",["鐵匠工具"],50,"GP"],
 ["halberd","戟","Halberd",["鐵匠工具"],20,"GP"],
 ["lance","騎槍","Lance",["鐵匠工具"],10,"GP"],
 ["maul","巨錘","Maul",["鐵匠工具"],10,"GP"],
 ["shortsword","短劍","Shortsword",["鐵匠工具"],10,"GP"],
 ["heavy-crossbow","重弩","Heavy Crossbow",["木雕工具"],50,"GP"],
 ["longbow","長弓","Longbow",["木雕工具"],50,"GP"],
 ["blowgun","吹箭筒","Blowgun",["木雕工具"],10,"GP"],
 ["whip","鞭","Whip",["皮匠工具"],2,"GP"],
 ["greatclub","巨棒","Greatclub",["木匠工具","木雕工具"],2,"SP"],
 ["quarterstaff","木杖","Quarterstaff",["木匠工具","木雕工具"],2,"SP"],
 ["handaxe","手斧","Handaxe",["鐵匠工具"],5,"GP"],
 ["javelin","標槍","Javelin",["鐵匠工具"],5,"SP"],
 ["mace","釘頭錘","Mace",["鐵匠工具"],5,"GP"],
 ["light-crossbow","輕弩","Light Crossbow",["木雕工具"],25,"GP"],
 ["shortbow","短弓","Shortbow",["木雕工具"],25,"GP"],
 ["longsword","長劍","Longsword",["鐵匠工具"],15,"GP"],
 ["morningstar","晨星","Morningstar",["鐵匠工具"],15,"GP"],
 ["pike","長槍","Pike",["鐵匠工具"],5,"GP"],
 ["rapier","刺劍","Rapier",["鐵匠工具"],25,"GP"],
 ["scimitar","彎刀","Scimitar",["鐵匠工具"],25,"GP"],
 ["trident","三叉戟","Trident",["鐵匠工具"],5,"GP"],
 ["warhammer","戰錘","Warhammer",["鐵匠工具"],15,"GP"],
 ["war-pick","戰鎬","War Pick",["鐵匠工具"],5,"GP"],
 ["hand-crossbow","手弩","Hand Crossbow",["木雕工具"],75,"GP"]
]);
// Existing ordinary shop IDs; no second inventory record for the same item.
// SRD 5.2.1 equipment/tool tables and PHB 2024 Crafting Equipment.
const nativeShopGear52=Object.freeze([
 // SRD 5.2.1 pp. 94, 96, 103: exact bundle, tool, purchase cost and crafting rule.
 ["sling-bullets","投石索彈丸（20 顆）","Sling Bullets","g:投石索彈丸（20 顆）","鐵匠工具",4,"CP","smithing","成品使用既有背包物品；20 顆為一組。"],
 ["chest","箱子","Chest","mkt:箱子","木匠工具",5,"GP","crafting","可容納最多12立方呎物品；使用時由 GM 裁定。"],
 ["fine-clothes","精美服裝","Fine Clothes","g:精美服裝","織布工具",15,"GP","crafting","適合需要正式服飾的場合。"],
 ["costume","戲服","Costume","mkt:戲服","易容工具",5,"GP","crafting","假扮特定人物或類型的檢定具優勢；由 GM 裁定。"],
 ["hooded-lantern","罩燈","Hooded Lantern","g:罩燈","修補工具",5,"GP","crafting","燃料另備，照明依裝備規則。"],
 ["mirror","鏡子","Mirror","mkt:鏡子","修補工具",5,"GP","crafting","手持鏡子可整理儀容、查看轉角或利用反光傳遞訊號。",true],
 ["bucket","水桶","Bucket","mkt:水桶","鐵匠工具",5,"CP","smithing","容器；由 GM 裁定容量與使用。"],
 ["lamp","油燈","Lamp","mkt:油燈","陶匠工具",5,"SP","crafting","燃料另備，照明依裝備規則。"],
 ["blanket","毛毯","Blanket","g:毛毯","織布工具",5,"SP","crafting","裹著毛毯時，對抗極寒的豁免具優勢。",true],
 ["pouch","小袋","Pouch","mkt:小袋","皮匠工具",5,"SP","crafting","最多容納 6 磅且體積不超過 1/5 立方呎。",true],
 ["component-pouch","材料包","Component Pouch","g:材料包","鍊金工具",25,"GP","alchemy","提供無標價且不消耗的施法材料；有標價或會消耗的材料另行確認。"],
 ["healers-kit","治療者工具包","Healer’s Kit","g:治療者工具包","草藥工具",5,"GP","alchemy","共 10 次；用物品動作消耗一次，可讓 0 HP 的昏迷生物穩定，無須感知（醫療）檢定。",true],
 ["rations","口糧（1 日）","Rations","g:口糧（1 日）","炊具",5,"SP","cooking","一日路糧，成品入包；不自動消耗。"],
 ["ball-bearings","滾珠袋","Ball Bearings","g:滾珠袋","鐵匠工具",10,"SP","smithing","散布後形成易滑區域；由 GM 依裝備規則判定。"],
 ["caltrops","鐵蒺藜袋","Caltrops","g:鐵蒺藜袋","鐵匠工具",10,"SP","smithing","散布後阻礙通行；由 GM 判定範圍與效果。"],
 ["chain","鐵鍊（10 呎）","Chain","g:鐵鍊（10 呎）","鐵匠工具",5,"GP","smithing","束縛或固定物品，依裝備規則與 GM 裁定。"],
 ["climbers-kit","攀爬工具","Climber’s Kit","g:攀爬工具","修鞋工具",25,"GP","crafting","用物品動作固定自身；距固定點最大移動及墜落距離均為 25 呎。以附贈動作解除。",true],
 ["bedroll","睡袋","Bedroll","g:睡袋","織布工具",10,"SP","crafting","容納一名小型或中型生物；在睡袋裡對抗極寒的豁免自動成功。",true],
 ["bell","鈴鐺","Bell","mkt:鈴鐺","修補工具",10,"SP","crafting","以使用物品動作搖響，最遠 60 呎可聽見。",true],
 ["rope","麻繩（50 呎）","Rope","g:麻繩（50 呎）","織布工具",10,"SP","crafting","50 呎繩索；綁縛與攀爬依原裝備規則。"],
 ["hunting-trap","狩獵陷阱","Hunting Trap","mkt:狩獵陷阱","修補工具",5,"GP","crafting","架設與觸發依原裝備規則，由 GM 裁定。"],
 ["crossbow-bolt-case","弩矢匣","Crossbow Bolt Case","mkt:弩矢匣","皮匠工具",10,"SP","crafting","最多收納 20 支弩矢；不附弩矢。",true],
 ["map-scroll-case","地圖或卷軸筒","Map or Scroll Case","mkt:地圖或卷軸筒","皮匠工具",10,"SP","crafting","可收納最多 10 張紙或 5 張羊皮紙；不附紙張。",true],
 ["quiver","箭袋","Quiver","mkt:箭袋","皮匠工具",10,"SP","crafting","最多收納 20 支箭；不附箭。",true],
 ["robe","長袍","Robe","mkt:長袍","織布工具",10,"SP","crafting","一般服飾，不提供護甲 AC。"],
 ["block-and-tackle","滑輪組","Block and Tackle","mkt:滑輪組","石匠工具",10,"SP","crafting","使用滑輪組可吊起平時舉重上限的 4 倍重量。",true],
 ["iron-spikes","鐵釘（10 枚）","Iron Spikes","mkt:鐵釘（10 枚）","鐵匠工具",10,"SP","smithing","十枚為一組；作為冒險裝備使用。"],
 ["vial","小玻璃瓶","Vial","mkt:小玻璃瓶","玻璃工工具",10,"SP","crafting","小型玻璃容器，不附贈任何藥劑。"],
 ["parchment","羊皮紙","Parchment","mkt:羊皮紙","皮匠工具",10,"CP","crafting","每張可手寫約 250 字；不附墨水。",true],
 ["signal-whistle","哨子","Signal Whistle","mkt:哨子","修補工具",5,"CP","crafting","以使用物品動作吹響，最遠 600 呎可聽見。",true],
 ["tinderbox","火絨盒","Tinderbox","g:火絨盒","修補工具",5,"SP","crafting","遊戲內生火道具，依裝備規則使用。"],
 ["map","地圖","Map","mkt:地圖","製圖工具",10,"SP","crafting","參照準確地圖，在該地區辨認方向的感知（求生）檢定 +5。",true],
 ["net","網","Net","mkt:網","織布工具",10,"SP","crafting","遊戲內網具，依原裝備規則及 GM 裁定。"],
 ["ladder","梯子","Ladder","mkt:梯子","木匠工具",10,"CP","crafting","高 10 呎；上下移動須攀爬，不會自動授予攀爬速度。",true],
 ["pole","長桿","Pole","mkt:長桿","木匠工具",5,"CP","crafting","長 10 呎，可觸及 10 呎外物品；跳高或跳遠所需的力量（運動）檢定可藉長桿取得優勢。",true],
 ["string","細繩","String","mkt:細繩","織布工具",10,"CP","crafting","一般探索用細繩，不具額外魔法效果。"],
 // Nonmagical focus forms; staff variants retain the same native equipment ID and can enter the existing Quarterstaff weapon row.
 ["arcane-focus-crystal","奧術法器（水晶）","Arcane Focus (Crystal)","mkt:奧術法器（水晶）",["珠寶工具","木雕工具"],10,"GP","crafting","術士、邪術師、法師可在符合原法術及持用條件時作為施法法器；有標價或消耗材料仍須另外確認。"],
 ["arcane-focus-orb","奧術法器（法球）","Arcane Focus (Orb)","mkt:奧術法器（法球）",["珠寶工具","木雕工具"],20,"GP","crafting","術士、邪術師、法師可在符合原法術及持用條件時作為施法法器；有標價或消耗材料仍須另外確認。"],
 ["arcane-focus-rod","奧術法器（權杖）","Arcane Focus (Rod)","mkt:奧術法器（權杖）",["珠寶工具","木雕工具"],10,"GP","crafting","術士、邪術師、法師可在符合原法術及持用條件時作為施法法器；有標價或消耗材料仍須另外確認。"],
 ["arcane-focus-wand","奧術法器（魔杖）","Arcane Focus (Wand)","mkt:奧術法器（魔杖）",["珠寶工具","木雕工具"],10,"GP","crafting","術士、邪術師、法師可在符合原法術及持用條件時作為施法法器；有標價或消耗材料仍須另外確認。"],
 ["druidic-focus-mistletoe","德魯伊法器（槲寄生）","Druidic Focus (Sprig of Mistletoe)","mkt:德魯伊法器（槲寄生）",["繪畫工具","木雕工具"],10,"SP","crafting","德魯伊、遊俠可在符合原法術及持用條件時作為施法法器；有標價或消耗材料仍須另外確認。"],
 ["druidic-focus-yew-wand","德魯伊法器（紫杉魔杖）","Druidic Focus (Yew Wand)","mkt:德魯伊法器（紫杉魔杖）",["繪畫工具","木雕工具"],10,"GP","crafting","德魯伊、遊俠可在符合原法術及持用條件時作為施法法器；有標價或消耗材料仍須另外確認。"],
 ["holy-symbol-amulet","聖徽（護符）","Holy Symbol (Amulet)","mkt:聖徽（護符）",["珠寶工具","繪畫工具"],5,"GP","crafting","牧師、聖武士可在符合原法術及持用條件時作為施法法器；有標價或消耗材料仍須另外確認。"],
 ["holy-symbol-emblem","聖徽（徽記）","Holy Symbol (Emblem)","mkt:聖徽（徽記）",["珠寶工具","繪畫工具"],5,"GP","crafting","牧師、聖武士可在符合原法術及持用條件時作為施法法器；有標價或消耗材料仍須另外確認。"],
 ["holy-symbol-reliquary","聖徽（聖物匣）","Holy Symbol (Reliquary)","mkt:聖徽（聖物匣）",["珠寶工具","繪畫工具"],5,"GP","crafting","牧師、聖武士可在符合原法術及持用條件時作為施法法器；有標價或消耗材料仍須另外確認。"],
 ["arcane-focus-staff","奧術法器（長棍）","Arcane Focus (Staff)","mkt:奧術法器（長棍）",["珠寶工具","木雕工具"],5,"GP","crafting","術士、邪術師、法師可作施法法器，亦是木杖武器。依原施法持用條件；有標價或消耗材料另備。"],
 ["druidic-focus-staff","德魯伊法器（木杖）","Druidic Focus (Wooden Staff)","mkt:德魯伊法器（木杖）",["繪畫工具","木雕工具"],5,"GP","crafting","德魯伊、遊俠可作施法法器，亦是木杖武器。依原施法持用條件；有標價或消耗材料另備。"],
 ["perfume","香水","Perfume","mkt:香水","鍊金工具",5,"GP","alchemy","一瓶 4 盎司。塗抹自身後 1 小時內，影響 5 呎內冷漠類人生物的魅力（說服）檢定具優勢；由 GM 裁定。",true],
 // SRD 5.2.1 pp.93–95,99,103: named nonmagical marketplace equipment, abstract raw cost and tool only.
 ["alchemists-fire","鍊金火","Alchemist’s Fire","mkt:鍊金火","鍊金工具",50,"GP","alchemy","執行攻擊動作時，可用一次攻擊投擲至多 20 呎內可見的生物或物件。目標敏捷豁免（DC 8＋你的敏捷調整值＋熟練加值）失敗：立即受 1d4 火焰傷害並燃燒；每次回合開始再受 1d4 火焰傷害。可用動作倒地翻滾滅火，或浸水、澆熄、隔絕空氣；由 GM 裁定。"],
 ["acid","酸液（瓶）","Acid","mkt:酸液（瓶）","鍊金工具",25,"GP","alchemy","非魔法冒險用品；成品登記一瓶，遊戲內使用及效果由 GM 依原規則處理。"],
 ["basic-poison","普通毒藥","Basic Poison","mkt:普通毒藥","毒藥工具",100,"GP","alchemy","非魔法冒險用品；成品登記一瓶，遊戲內使用及效果由 GM 依原規則處理。"]
]);
const coinToGp52=Object.freeze({GP:1,SP:10,CP:100});
const nativeGearPriceBasis52=(price,coin)=>{
 const cpPerCoin=100/coinToGp52[coin];
 return Object.freeze({purchaseValue:price,denomination:coin,materialValue:Math.floor(price/2),purchaseCp:price*cpPerCoin,materialCp:Math.floor(price/2)*cpPerCoin,halfCp:Math.floor(price*cpPerCoin/2)});
};
// SRD 5.2.1 p103 scribing fees; these exact named spells have no Material component.
// The ten generic tier references remain lookup-only for unsupported spells.
// 31 PHB 2024 no-M facts corroborated against non-legacy D&D Beyond spell index; rank/time/fee use the existing SRD scribing table. No spell prose is duplicated.
const scribePhbNoMaterial24=Object.freeze([["blade-ward","劍刃防護","Blade Ward",0,8,15,"common","https://www.dndbeyond.com/spells?filter-class=2190885&filter-concentration=&filter-level=0&filter-material=&filter-partnered-content=f&filter-ritual=&filter-search=&filter-somatic=&filter-verbal="],["mind-sliver","心靈之楔","Mind Sliver",0,8,15,"common","https://www.dndbeyond.com/spells?filter-class=0&filter-class=6&filter-concentration=&filter-damage-type=57&filter-material=&filter-ritual=&filter-search=&filter-somatic=&filter-sub-class=&filter-verbal=&sort=level"],["thunderclap","鳴雷破","Thunderclap",0,8,15,"common","https://www.dndbeyond.com/spells/school/evocation"],["toll-the-dead","亡者喪鐘","Toll the Dead",0,8,15,"common","https://www.dndbeyond.com/spells/school/necromancy?msockid=3bcc92f364116c723e4a846e65e96d65"],["vicious-mockery","惡言相加","Vicious Mockery",0,8,15,"common","https://www.dndbeyond.com/spells?filter-class=0&filter-level=0&filter-search=&page=4"],["arms-of-hadar","哈達之臂","Arms of Hadar",1,8,25,"common","https://www.dndbeyond.com/spells?page=3"],["compelled-duel","強令對決","Compelled Duel",1,8,25,"common","https://www.dndbeyond.com/spells?filter-class=0&page=8"],["hail-of-thorns","荊棘之雨","Hail of Thorns",1,8,25,"common","https://www.dndbeyond.com/spells?page=49&sort=-spell-duration"],["thunderous-smite","雷鳴斬","Thunderous Smite",1,8,25,"common","https://www.dndbeyond.com/spells?filter-class=4&filter-search=&page=6"],["wrathful-smite","激憤斬","Wrathful Smite",1,8,25,"common","https://www.dndbeyond.com/spells?filter-class=4&filter-search=&page=6"],["arcane-vigor","復甦秘法","Arcane Vigor",2,24,100,"uncommon","https://www.dndbeyond.com/spells?msockid=15aabfd58d776b6110f7a92d8cb06a3d&page=3"],["beast-sense","野獸感官","Beast Sense",2,24,100,"uncommon","https://www.dndbeyond.com/spells?filter-class=0&filter-ritual=t&filter-search="],["crown-of-madness","瘋狂冠冕","Crown of Madness",2,24,100,"uncommon","https://www.dndbeyond.com/spells?filter-class=6&filter-search=&page=5"],["magic-weapon","魔化武器","Magic Weapon",2,24,100,"uncommon","https://www.dndbeyond.com/spells/class/4-paladin"],["shining-smite","閃耀斬","Shining Smite",2,24,100,"uncommon","https://www.dndbeyond.com/spells?filter-source=1&filter-source=148&page=28"],["aura-of-vitality","活力靈光","Aura of Vitality",3,40,150,"uncommon","https://www.dndbeyond.com/spells?filter-class=0&filter-concentration=1&filter-search=&page=2"],["blinding-smite","致盲斬","Blinding Smite",3,40,150,"uncommon","https://www.dndbeyond.com/spells?page=5"],["crusaders-mantle","十字軍披風","Crusader's Mantle",3,40,150,"uncommon","https://www.dndbeyond.com/spells?page=12"],["elemental-weapon","元素武器","Elemental Weapon",3,40,150,"uncommon","https://www.dndbeyond.com/spells?filter-class=0&filter-concentration=1&filter-search=&page=7"],["lightning-arrow","閃電箭矢","Lightning Arrow",3,40,150,"uncommon","https://www.dndbeyond.com/spells?page=4&sort=casting-time"],["aura-of-purity","淨化靈光","Aura of Purity",4,80,1000,"rare","https://www.dndbeyond.com/spells?filter-somatic=f"],["fount-of-moonlight","月光湧泉","Fount of Moonlight",4,80,1000,"rare","https://www.dndbeyond.com/spells/school/evocation"],["grasping-vine","擒抱藤","Grasping Vine",4,80,1000,"rare","https://www.dndbeyond.com/spells/school/conjuration"],["staggering-smite","驚懼斬","Staggering Smite",4,80,1000,"rare","https://www.dndbeyond.com/spells?page=44"],["banishing-smite","放逐斬","Banishing Smite",5,200,1500,"rare","https://www.dndbeyond.com/spells?page=4"],["circle-of-power","原力法陣","Circle of Power",5,200,1500,"rare","https://www.dndbeyond.com/spells/class/8-wizard"],["destructive-wave","湮滅波","Destructive Wave",5,200,1500,"rare","https://www.dndbeyond.com/spells?filter-somatic=f&page=2"],["synaptic-static","突觸靜止","Synaptic Static",5,200,1500,"rare","https://www.dndbeyond.com/spells?filter-class=7&filter-search=&page=12"],["arcane-gate","秘法門","Arcane Gate",6,320,10000,"veryRare","https://www.dndbeyond.com/spells?filter-class=7&filter-search="],["ottos-irresistible-dance","奧圖迷舞","Otto's Irresistible Dance",6,320,10000,"veryRare","https://www.dndbeyond.com/spells/class/1-bard"],["power-word-fortify","律令鞏固","Power Word Fortify",7,400,12500,"veryRare","https://www.dndbeyond.com/spells?filter-class=0&filter-concentration=&filter-material=&filter-partnered-content=f&filter-ritual=&filter-search=power+word&filter-somatic=&filter-sub-class=&filter-verbal="]]);
// SRD 5.2.1 renamed spell equivalents and one official PHB 2024 component, preserving native spell identity.
// PHB source identity via public D&D Beyond index; unpriced component facts separately checked against user-designated dnd5r-2 individual spell reference and matching canonical PHB tuple. No rule prose imported. Cordon of Arrows and unverified Telepathy remain excluded.
const scribeAliasMaterial24=Object.freeze([["cordon-of-arrows","警戒箭陣","Cordon of Arrows",2,24,100,"uncommon","https://roll20.net/compendium/dnd5e/Spells:Cordon%20of%20Arrows?expansion=32231&iframe=true","一條裝飾編繩"],["telepathy","心靈感應","Telepathy",8,480,15000,"veryRare","https://roll20.net/compendium/dnd5e/Spells:Telepathy?expansion=32231&iframe=true","一對相連的銀戒"],["tashas-hideous-laughter","塔莎狂笑術","Tasha's Hideous Laughter",1,8,25,"common",140,"一塊果餡塔與一根羽毛",null,"Hideous Laughter"],["tensers-floating-disk","譚森浮碟術","Tenser's Floating Disk",1,8,25,"common",133,"一滴汞",null,"Floating Disk"],["melfs-acid-arrow","馬友夫強酸箭","Melf's Acid Arrow",2,24,100,"uncommon",107,"大黃葉粉末",null,"Acid Arrow"],["nystuls-magic-aura","涅斯圖魔法靈光","Nystul's Magic Aura",2,24,100,"uncommon",111,"一小片方形絲綢",null,"Arcanist’s Magic Aura"],["leomunds-tiny-hut","李歐蒙小屋","Leomund's Tiny Hut",3,40,150,"uncommon",169,"一顆水晶珠",null,"Tiny Hut"],["evards-black-tentacles","艾伐黑觸手","Evard's Black Tentacles",4,80,1000,"rare",113,"一條觸手",null,"Black Tentacles"],["mordenkainens-faithful-hound","魔鄧肯忠犬","Mordenkainen's Faithful Hound",4,80,1000,"rare",129,"一個銀哨",null,"Faithful Hound"],["mordenkainens-private-sanctum","魔鄧肯私人密室","Mordenkainen's Private Sanctum",4,80,1000,"rare",156,"一張薄鉛片",null,"Private Sanctum"],["otilukes-resilient-sphere","歐提路克彈力法球","Otiluke's Resilient Sphere",4,80,1000,"rare",158,"一顆玻璃球",null,"Resilient Sphere"],["bigbys-hand","畢格比之手","Bigby's Hand",5,200,1500,"rare",110,"一個蛋殼與一隻手套",null,"Arcane Hand"],["rarys-telepathic-bond","拉瑞心靈聯結","Rary's Telepathic Bond",5,200,1500,"rare",168,"兩顆蛋",null,"Telepathic Bond"],["otilukes-freezing-sphere","歐提路克冰封法球","Otiluke's Freezing Sphere",6,320,10000,"veryRare",134,"一顆微型水晶球",null,"Freezing Sphere"],["antipathy-sympathy","嫌惡術/關懷術","Antipathy/Sympathy",8,480,15000,"veryRare",109,"醋與蜂蜜的混合物",null,"Antipathy/Sympathy"],["dragons-breath","龍息術","Dragon's Breath",2,24,100,"uncommon","https://www.dndbeyond.com/spells/2619150-dragons-breath","一根辣椒",null,null],["heroes-feast","英雄宴","Heroes' Feast",6,320,10000,"veryRare",140,"鑲寶石的碗，價值至少 1000 GP（會消耗）",{"kind":"priced","key":"mat:鑲寶石的碗","costCp":100000,"consumed":true},"Heroes’ Feast"],["mordenkainens-magnificent-mansion","魔鄧肯豪宅術","Mordenkainen's Magnificent Mansion",7,400,12500,"veryRare",147,"微型門，價值至少 15 GP（不消耗）",{"kind":"priced","key":"mat:微型門","costCp":1500,"consumed":false},"Magnificent Mansion"],["mordenkainens-sword","魔鄧肯之劍","Mordenkainen's Sword",7,400,12500,"veryRare",110,"微型劍，價值至少 250 GP（不消耗）",{"kind":"priced","key":"mat:微型劍","costCp":25000,"consumed":false},"Arcane Sword"],["friends","交友術","Friends",0,8,15,"common","https://www.dndbeyond.com/spells/2618924-friends","化妝品",null,null],["thorn-whip","荊棘之鞭","Thorn Whip",0,8,15,"common","https://www.dndbeyond.com/spells/2619176-thorn-whip","帶刺植物莖",null,null],["word-of-radiance","光耀禱詞","Word of Radiance",0,8,15,"common","https://www.dndbeyond.com/spells?filter-class=0&filter-level=0&filter-search=&page=4","太陽圖案標誌",null,null],["armor-of-agathys","黯冰獄鎧","Armor of Agathys",1,8,25,"common","https://www.dndbeyond.com/spells/2618870-armor-of-agathys","藍色玻璃碎片",null,null],["witch-bolt","巫術箭","Witch Bolt",1,8,25,"common","https://www.dndbeyond.com/spells?filter-class=3&filter-class=8&filter-level=1&filter-search=&page=6","遭雷擊的樹枝",null,null],["cloud-of-daggers","匕首之雲","Cloud of Daggers",2,24,100,"uncommon","https://www.dndbeyond.com/spells/2618974-cloud-of-daggers","玻璃碎片",null,null],["feign-death","假死術","Feign Death",3,40,150,"uncommon","https://www.dndbeyond.com/spells/2618873-feign-death","墓地泥土",null,null],["hunger-of-hadar","哈達之慾","Hunger of Hadar",3,40,150,"uncommon","https://www.dndbeyond.com/spells/2619162-hunger-of-hadar","醃漬觸手",null,null],["jailarzs-storm-of-radiance","賈拉茲光輝風暴","Jallarzi's Storm of Radiance",5,200,1500,"rare","https://www.dndbeyond.com/spells/2618836-jallarzis-storm-of-radiance","磷粉",null,null],["yolandes-regal-presence","悠蘭德王者威儀","Yolande's Regal Presence",5,200,1500,"rare","https://www.dndbeyond.com/spells/2618842-yolandes-regal-presence","微型皇冠",null,null],["summon-beast","野獸召喚術","Summon Beast",2,24,100,"uncommon","https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2","裝有羽毛、獸毛與魚尾的鍍金橡實（價值至少 200 GP，不消耗）",{"kind":"priced","key":"mat:裝有羽毛、獸毛與魚尾的鍍金橡實","costCp":20000,"consumed":false},null],["summon-fey","妖精召喚術","Summon Fey",3,40,150,"uncommon","https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2","鍍金花朵（價值至少 300 GP，不消耗）",{"kind":"priced","key":"mat:鍍金花朵","costCp":30000,"consumed":false},null],["summon-undead","亡靈召喚術","Summon Undead",3,40,150,"uncommon","https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2","鍍金頭骨（價值至少 300 GP，不消耗）",{"kind":"priced","key":"mat:鍍金頭骨","costCp":30000,"consumed":false},null],["summon-aberration","異怪召喚術","Summon Aberration",4,80,1000,"rare","https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2","裝有醃漬觸手與眼球的白金鑲嵌小瓶（價值至少 400 GP，不消耗）",{"kind":"priced","key":"mat:裝有醃漬觸手與眼球的白金鑲嵌小瓶","costCp":40000,"consumed":false},null],["summon-elemental","元素召喚術","Summon Elemental",4,80,1000,"rare","https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2","裝有空氣、小石子、灰燼與水的鑲金小瓶（價值至少 400 GP，不消耗）",{"kind":"priced","key":"mat:裝有空氣、小石子、灰燼與水的鑲金小瓶","costCp":40000,"consumed":false},null],["summon-fiend","邪魔召喚術","Summon Fiend",6,320,10000,"veryRare","https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2","帶血的小瓶（價值至少 600 GP，不消耗）",{"kind":"priced","key":"mat:帶血的小瓶","costCp":60000,"consumed":false},null],["tashas-bubbling-cauldron","塔莎泡泡坩堝","Tasha's Bubbling Cauldron",6,320,10000,"veryRare","https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2","鍍金長柄勺（價值至少 500 GP，不消耗）",{"kind":"priced","key":"mat:鍍金長柄勺","costCp":50000,"consumed":false},null],["summon-construct","構裝召喚術","Summon Construct",4,80,1000,"rare","https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2","金屬密碼箱（至少 400 GP，不消耗）",{"kind":"priced","key":"mat:金屬密碼箱","costCp":40000,"consumed":false},"Summon Construct"],["summon-celestial","天界召喚術","Summon Celestial",5,200,1500,"rare","https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2","金製聖物匣（至少 500 GP，不消耗）",{"kind":"priced","key":"mat:金製聖物匣","costCp":50000,"consumed":false},"Summon Celestial"]]);
const scribeNoMaterial52=Object.freeze([["fire-bolt","火焰箭","Fire Bolt",0,8,15,"common",132],["magic-missile","魔法飛彈","Magic Missile",1,8,25,"common",146],["misty-step","迷蹤步","Misty Step",2,24,100,"uncommon",150],["counterspell","法術反制","Counterspell",3,40,150,"uncommon",120],["dimension-door","任意門","Dimension Door",4,80,1000,"rare",123],["telekinesis","心靈遙控","Telekinesis",5,200,1500,"rare",167],["heal","醫療術","Heal",6,320,10000,"veryRare",139],["teleport","傳送術","Teleport",7,400,12500,"veryRare",168],["power-word-stun","律令震懾","Power Word Stun",8,480,15000,"veryRare",154],["power-word-kill","律令死亡","Power Word Kill",9,960,50000,"legendary",154],["acid-splash","酸液飛濺","Acid Splash",0,8,15,"common",107],["chill-touch","顫慄之觸","Chill Touch",0,8,15,"common",115],["druidcraft","德魯伊伎倆","Druidcraft",0,8,15,"common",126],["eldritch-blast","魔能爆","Eldritch Blast",0,8,15,"common",127],["elementalism","四象法門","Elementalism",0,8,15,"common",127],["guidance","神導術","Guidance",0,8,15,"common",138],["mage-hand","法師之手","Mage Hand",0,8,15,"common",145],["poison-spray","毒氣噴湧","Poison Spray",0,8,15,"common",153],["prestidigitation","魔法伎倆","Prestidigitation",0,8,15,"common",154],["produce-flame","燃火術","Produce Flame",0,8,15,"common",156],["ray-of-frost","冷凍射線","Ray of Frost",0,8,15,"common",157],["resistance","抵抗術","Resistance",0,8,15,"common",158],["sacred-flame","聖火術","Sacred Flame",0,8,15,"common",159],["shocking-grasp","電爪","Shocking Grasp",0,8,15,"common",162],["sorcerous-burst","術法爆發","Sorcerous Burst",0,8,15,"common",163],["spare-the-dying","維生術","Spare the Dying",0,8,15,"common",163],["starry-wisp","點點星芒","Starry Wisp",0,8,15,"common",165],["thaumaturgy","奇術","Thaumaturgy",0,8,15,"common",169],["burning-hands","燃燒之手","Burning Hands",1,8,25,"common",114],["charm-person","魅惑類人","Charm Person",1,8,25,"common",115],["command","命令術","Command",1,8,25,"common",116],["cure-wounds","療傷術","Cure Wounds",1,8,25,"common",121],["detect-evil-and-good","偵測善惡","Detect Evil and Good",1,8,25,"common",123],["detect-magic","偵測魔法","Detect Magic",1,8,25,"common",123],["disguise-self","易容術","Disguise Self",1,8,25,"common",124],["dissonant-whispers","不諧低語","Dissonant Whispers",1,8,25,"common",124],["divine-favor","神恩","Divine Favor",1,8,25,"common",125],["divine-smite","至聖斬","Divine Smite",1,8,25,"common",125],["ensnaring-strike","捕獲打擊","Ensnaring Strike",1,8,25,"common",128],["entangle","糾纏術","Entangle",1,8,25,"common",128],["expeditious-retreat","腳底抹油","Expeditious Retreat",1,8,25,"common",129],["faerie-fire","妖火","Faerie Fire",1,8,25,"common",129],["fog-cloud","雲霧術","Fog Cloud",1,8,25,"common",133],["guiding-bolt","曳光彈","Guiding Bolt",1,8,25,"common",138],["healing-word","治癒真言","Healing Word",1,8,25,"common",139],["hellish-rebuke","煉獄叱喝","Hellish Rebuke",1,8,25,"common",140],["heroism","英雄氣概","Heroism",1,8,25,"common",140],["hunters-mark","獵人印記","Hunter's Mark",1,8,25,"common",141],["inflict-wounds","致傷術","Inflict Wounds",1,8,25,"common",143],["purify-food-and-drink","淨化飲食","Purify Food and Drink",1,8,25,"common",157],["ray-of-sickness","致病射線","Ray of Sickness",1,8,25,"common",158],["searing-smite","熾焰斬","Searing Smite",1,8,25,"common",160],["shield","護盾術","Shield",1,8,25,"common",161],["speak-with-animals","動物交談","Speak with Animals",1,8,25,"common",164],["thunderwave","雷鳴波","Thunderwave",1,8,25,"common",169],["alter-self","變身術","Alter Self",2,24,100,"uncommon",107],["blindness-deafness","目盲術/耳聾術","Blindness/Deafness",2,24,100,"uncommon",113],["blur","朦朧術","Blur",2,24,100,"uncommon",114],["calm-emotions","安定心神","Calm Emotions",2,24,100,"uncommon",114],["enthrall","注目術","Enthrall",2,24,100,"uncommon",128],["find-steed","尋獲坐騎","Find Steed",2,24,100,"uncommon",130],["find-traps","尋找陷阱","Find Traps",2,24,100,"uncommon",131],["knock","敲擊術","Knock",2,24,100,"uncommon",143],["lesser-restoration","次等復原術","Lesser Restoration",2,24,100,"uncommon",144],["mind-spike","心靈尖刺","Mind Spike",2,24,100,"uncommon",149],["mirror-image","鏡影術","Mirror Image",2,24,100,"uncommon",150],["prayer-of-healing","治療禱言","Prayer of Healing",2,24,100,"uncommon",154],["protection-from-poison","防護毒素","Protection from Poison",2,24,100,"uncommon",157],["ray-of-enfeeblement","衰弱射線","Ray of Enfeeblement",2,24,100,"uncommon",157],["scorching-ray","灼熱射線","Scorching Ray",2,24,100,"uncommon",159],["silence","沉默術","Silence",2,24,100,"uncommon",162],["spiritual-weapon","靈體武器","Spiritual Weapon",2,24,100,"uncommon",165],["zone-of-truth","誠實之域","Zone of Truth",2,24,100,"uncommon",175],["beacon-of-hope","希望信標","Beacon of Hope",3,40,150,"uncommon",112],["bestow-curse","降咒","Bestow Curse",3,40,150,"uncommon",112],["blink","閃現術","Blink",3,40,150,"uncommon",113],["call-lightning","召雷術","Call Lightning",3,40,150,"uncommon",114],["conjure-animals","咒喚獸群","Conjure Animals",3,40,150,"uncommon",117],["create-food-and-water","造糧術","Create Food and Water",3,40,150,"uncommon",120],["daylight","晝明術","Daylight",3,40,150,"uncommon",122],["dispel-magic","解除魔法","Dispel Magic",3,40,150,"uncommon",124],["mass-healing-word","群體治癒真言","Mass Healing Word",3,40,150,"uncommon",148],["meld-into-stone","融身入石","Meld Into Stone",3,40,150,"uncommon",148],["phantom-steed","魅影駒","Phantom Steed",3,40,150,"uncommon",152],["plant-growth","植物滋長","Plant Growth",3,40,150,"uncommon",153],["protection-from-energy","防護能量","Protection from Energy",3,40,150,"uncommon",157],["remove-curse","移除詛咒","Remove Curse",3,40,150,"uncommon",158],["speak-with-plants","植物交談","Speak with Plants",3,40,150,"uncommon",164],["vampiric-touch","吸血鬼之觸","Vampiric Touch",3,40,150,"uncommon",171],["aura-of-life","生命靈光","Aura of Life",4,80,1000,"rare",111],["blight","枯萎術","Blight",4,80,1000,"rare",113],["charm-monster","魅惑怪物","Charm Monster",4,80,1000,"rare",114],["compulsion","強迫術","Compulsion",4,80,1000,"rare",117],["conjure-minor-elementals","咒喚微元素群","Conjure Minor Elementals",4,80,1000,"rare",118],["conjure-woodland-beings","咒喚林地衛士","Conjure Woodland Beings",4,80,1000,"rare",118],["death-ward","防死結界","Death Ward",4,80,1000,"rare",122],["dominate-beast","支配野獸","Dominate Beast",4,80,1000,"rare",125],["fabricate","鬼斧神工","Fabricate",4,80,1000,"rare",129],["giant-insect","巨蟲術","Giant Insect",4,80,1000,"rare",135],["greater-invisibility","高等隱形術","Greater Invisibility",4,80,1000,"rare",137],["guardian-of-faith","信仰守衛","Guardian of Faith",4,80,1000,"rare",137],["phantasmal-killer","魅影殺手","Phantasmal Killer",4,80,1000,"rare",152],["animate-objects","活化物件","Animate Objects",5,200,1500,"rare",108],["antilife-shell","防活物護罩","Antilife Shell",5,200,1500,"rare",109],["cloudkill","死雲術","Cloudkill",5,200,1500,"rare",116],["commune-with-nature","問道自然","Commune with Nature",5,200,1500,"rare",116],["conjure-elemental","咒喚元素","Conjure Elemental",5,200,1500,"rare",118],["contact-other-plane","異界探知","Contact Other Plane",5,200,1500,"rare",119],["contagion","疫病術","Contagion",5,200,1500,"rare",119],["dominate-person","支配類人","Dominate Person",5,200,1500,"rare",126],["geas","指使術","Geas",5,200,1500,"rare",135],["mass-cure-wounds","群體療傷術","Mass Cure Wounds",5,200,1500,"rare",147],["mislead","假象術","Mislead",5,200,1500,"rare",150],["modify-memory","篡改記憶","Modify Memory",5,200,1500,"rare",150],["seeming","偽裝術","Seeming",5,200,1500,"rare",160],["tree-stride","樹躍術","Tree Stride",5,200,1500,"rare",170],["blade-barrier","劍刃護壁","Blade Barrier",6,320,10000,"veryRare",113],["conjure-fey","咒喚妖精","Conjure Fey",6,320,10000,"veryRare",118],["eyebite","攝心目光","Eyebite",6,320,10000,"veryRare",129],["harm","重傷術","Harm",6,320,10000,"veryRare",139],["planar-ally","異界誓盟","Planar Ally",6,320,10000,"veryRare",152],["transport-via-plants","木遁術","Transport via Plants",6,320,10000,"veryRare",170],["word-of-recall","回返真言","Word of Recall",6,320,10000,"veryRare",175],["conjure-celestial","咒喚聖光","Conjure Celestial",7,400,12500,"veryRare",118],["divine-word","聖言術","Divine Word",7,400,12500,"veryRare",125],["etherealness","以太化","Etherealness",7,400,12500,"veryRare",128],["finger-of-death","死亡一指","Finger of Death",7,400,12500,"veryRare",131],["fire-storm","火焰風暴","Fire Storm",7,400,12500,"veryRare",132],["mirage-arcane","海市蜃樓","Mirage Arcane",7,400,12500,"veryRare",149],["prismatic-spray","虹光噴射","Prismatic Spray",7,400,12500,"veryRare",154],["animal-shapes","動物形態","Animal Shapes",8,480,15000,"veryRare",108],["demiplane","半位面","Demiplane",8,480,15000,"veryRare",122],["dominate-monster","支配怪物","Dominate Monster",8,480,15000,"veryRare",125],["glibness","花言巧語","Glibness",8,480,15000,"veryRare",136],["incendiary-cloud","焚雲術","Incendiary Cloud",8,480,15000,"veryRare",142],["maze","迷宮術","Maze",8,480,15000,"veryRare",148],["mind-blank","心靈屏障","Mind Blank",8,480,15000,"veryRare",149],["tsunami","海嘯術","Tsunami",8,480,15000,"veryRare",171],["mass-heal","群體醫療術","Mass Heal",9,960,50000,"legendary",147],["meteor-swarm","流星爆","Meteor Swarm",9,960,50000,"legendary",149],["power-word-heal","律令醫療","Power Word Heal",9,960,50000,"legendary",154],["prismatic-wall","虹光法牆","Prismatic Wall",9,960,50000,"legendary",155],["storm-of-vengeance","復仇風暴","Storm of Vengeance",9,960,50000,"legendary",165],["time-stop","時間停止","Time Stop",9,960,50000,"legendary",169],["weird","怪影殺手","Weird",9,960,50000,"legendary",174],["wish","祈願術","Wish",9,960,50000,"legendary",175]]);
// SRD 5.2.1 exact V/S/M headers; no price or explicit consumption, actual listed component confirmed separately.
const scribeProvidedMaterial52=Object.freeze([["dancing-lights","舞光術","Dancing Lights",0,8,15,"common",121,"少量磷"],["light","光亮術","Light",0,8,15,"common",144,"一隻螢火蟲或發磷光的苔蘚"],["mending","修復術","Mending",0,8,15,"common",148,"兩顆天然磁石"],["message","傳訊術","Message",0,8,15,"common",148,"一段銅線"],["minor-illusion","次級幻象","Minor Illusion",0,8,15,"common",149,"少量羊毛"],["shillelagh","橡棍術","Shillelagh",0,8,15,"common",162,"槲寄生"],["animal-friendship","化獸為友","Animal Friendship",1,8,25,"common",107,"一小口食物"],["bane","災禍術","Bane",1,8,25,"common",112,"一滴血"],["color-spray","七彩噴射","Color Spray",1,8,25,"common",116,"一撮彩色砂"],["comprehend-languages","通曉語言","Comprehend Languages",1,8,25,"common",117,"一撮煤灰與鹽"],["create-or-destroy-water","造水術/枯水術","Create or Destroy Water",1,8,25,"common",121,"水與砂的混合物"],["detect-poison-and-disease","偵測毒性和疾病","Detect Poison and Disease",1,8,25,"common",123,"一片紫杉葉"],["false-life","虛假生命","False Life",1,8,25,"common",129,"一滴酒精"],["feather-fall","羽落術","Feather Fall",1,8,25,"common",130,"一根小羽毛或少量絨羽"],["goodberry","神莓術","Goodberry",1,8,25,"common",137,"一枝槲寄生"],["grease","油膩術","Grease",1,8,25,"common",137,"少量豬皮或奶油"],["hex","脆弱詛咒","Hex",1,8,25,"common",140,"一顆石化的蠑螈眼睛"],["ice-knife","冰刃","Ice Knife",1,8,25,"common",141,"一滴水或一塊冰"],["jump","跳躍術","Jump",1,8,25,"common",143,"一條蚱蜢後腿"],["longstrider","大步奔行","Longstrider",1,8,25,"common",145,"一撮泥土"],["mage-armor","法師護甲","Mage Armor",1,8,25,"common",145,"一片經鞣製的皮革"],["sanctuary","庇護術","Sanctuary",1,8,25,"common",159,"一片鏡面碎玻璃"],["shield-of-faith","虔誠護盾","Shield of Faith",1,8,25,"common",162,"一卷祈禱文"],["silent-image","無聲幻影","Silent Image",1,8,25,"common",162,"少量羊毛"],["sleep","睡眠術","Sleep",1,8,25,"common",163,"一撮砂或玫瑰花瓣"],["unseen-servant","隱形僕役","Unseen Servant",1,8,25,"common",171,"少量細繩與木材"],["alarm","警報術","Alarm",1,8,25,"common",107,"一個鈴鐺與銀線"],["aid","援助術","Aid",2,24,100,"uncommon",107,"一條白布"],["animal-messenger","動物信使","Animal Messenger",2,24,100,"uncommon",108,"一小口食物"],["barkskin","樹膚術","Barkskin",2,24,100,"uncommon",112,"一把樹皮"],["darkness","黑暗術","Darkness",2,24,100,"uncommon",122,"蝙蝠毛與一塊煤"],["darkvision","黑暗視覺","Darkvision",2,24,100,"uncommon",122,"一根乾胡蘿蔔"],["detect-thoughts","偵測思想","Detect Thoughts",2,24,100,"uncommon",123,"一枚銅幣（不消耗）"],["enhance-ability","強化屬性","Enhance Ability",2,24,100,"uncommon",127,"獸毛或一根羽毛"],["enlarge-reduce","變巨術/縮小術","Enlarge/Reduce",2,24,100,"uncommon",127,"一撮鐵粉"],["flame-blade","火焰刀","Flame Blade",2,24,100,"uncommon",132,"一片漆樹葉（sumac）"],["flaming-sphere","熾焰法球","Flaming Sphere",2,24,100,"uncommon",132,"一顆蠟球"],["gust-of-wind","造風術","Gust of Wind",2,24,100,"uncommon",138,"一顆豆科植物種子"],["heat-metal","灼熱金屬","Heat Metal",2,24,100,"uncommon",139,"一塊鐵與火焰"],["hold-person","定身類人","Hold Person",2,24,100,"uncommon",141,"一段筆直的鐵"],["invisibility","隱形術","Invisibility",2,24,100,"uncommon",143,"置於阿拉伯膠中的一根睫毛"],["levitate","浮空術","Levitate",2,24,100,"uncommon",144,"一個金屬彈簧"],["locate-animals-or-plants","動植物定位術","Locate Animals or Plants",2,24,100,"uncommon",144,"尋血獵犬的毛"],["locate-object","物件定位術","Locate Object",2,24,100,"uncommon",145,"一根分叉的小樹枝"],["moonbeam","月華之光","Moonbeam",2,24,100,"uncommon",150,"一片月籽植物（moonseed）的葉子"],["pass-without-trace","行動無蹤","Pass without Trace",2,24,100,"uncommon",151,"燃燒槲寄生後的灰燼"],["phantasmal-force","魅影之力","Phantasmal Force",2,24,100,"uncommon",151,"少量羊毛"],["rope-trick","魔繩術","Rope Trick",2,24,100,"uncommon",159,"一段繩索"],["see-invisibility","識破隱形","See Invisibility",2,24,100,"uncommon",160,"一撮滑石粉"],["shatter","粉碎音波","Shatter",2,24,100,"uncommon",161,"一片雲母"],["spider-climb","蛛行術","Spider Climb",2,24,100,"uncommon",164,"一滴瀝青與一隻蜘蛛"],["spike-growth","荊棘叢生","Spike Growth",2,24,100,"uncommon",164,"七根刺"],["suggestion","暗示術","Suggestion",2,24,100,"uncommon",166,"一滴蜂蜜"],["web","蛛網術","Web",2,24,100,"uncommon",174,"少量蜘蛛網"],["animate-dead","活化死屍","Animate Dead",3,40,150,"uncommon",108,"一滴血、一塊肉與一撮骨粉"],["fear","恐懼術","Fear",3,40,150,"uncommon",130,"一根白色羽毛"],["fireball","火球術","Fireball",3,40,150,"uncommon",131,"一球蝙蝠糞與硫磺"],["fly","飛行術","Fly",3,40,150,"uncommon",133,"一根羽毛"],["gaseous-form","氣化形體","Gaseous Form",3,40,150,"uncommon",134,"少量紗布"],["haste","加速術","Haste",3,40,150,"uncommon",139,"少量甘草根刨屑"],["hypnotic-pattern","催眠圖紋","Hypnotic Pattern",3,40,150,"uncommon",141,"一撮彩紙碎屑"],["lightning-bolt","閃電束","Lightning Bolt",3,40,150,"uncommon",144,"少量獸毛與一根水晶棒"],["major-image","高等幻象","Major Image",3,40,150,"uncommon",147,"少量羊毛"],["sending","短訊術","Sending",3,40,150,"uncommon",161,"一段銅線"],["sleet-storm","雪雨暴","Sleet Storm",3,40,150,"uncommon",163,"一把微型雨傘"],["slow","緩慢術","Slow",3,40,150,"uncommon",163,"一滴糖蜜"],["speak-with-dead","死者交談","Speak with Dead",3,40,150,"uncommon",164,"燃燒的薰香"],["spirit-guardians","靈體衛士","Spirit Guardians",3,40,150,"uncommon",164,"一卷祈禱文"],["stinking-cloud","臭雲術","Stinking Cloud",3,40,150,"uncommon",165,"一顆臭雞蛋"],["tongues","巧言術","Tongues",3,40,150,"uncommon",169,"一座微型階梯神塔"],["water-breathing","水下呼吸","Water Breathing",3,40,150,"uncommon",173,"一小段蘆葦"],["water-walk","水上行走","Water Walk",3,40,150,"uncommon",173,"一片軟木"],["wind-wall","風牆術","Wind Wall",3,40,150,"uncommon",174,"一把扇子與一根羽毛"],["arcane-eye","秘法眼","Arcane Eye",4,80,1000,"rare",110,"少量蝙蝠毛"],["banishment","放逐術","Banishment",4,80,1000,"rare",112,"一個五芒星符"],["confusion","困惑術","Confusion",4,80,1000,"rare",117,"三個堅果殼"],["control-water","操控水體","Control Water",4,80,1000,"rare",119,"水與灰塵的混合物"],["fire-shield","火焰護盾","Fire Shield",4,80,1000,"rare",132,"少量磷或一隻螢火蟲"],["freedom-of-movement","行動自如","Freedom of Movement",4,80,1000,"rare",134,"一條皮帶"],["hallucinatory-terrain","幻景","Hallucinatory Terrain",4,80,1000,"rare",139,"一顆蘑菇"],["ice-storm","冰風暴","Ice Storm",4,80,1000,"rare",141,"一隻連指手套"],["locate-creature","生物定位術","Locate Creature",4,80,1000,"rare",145,"尋血獵犬的毛"],["polymorph","變形術","Polymorph",4,80,1000,"rare",153,"一個毛毛蟲的繭"],["stone-shape","塑石術","Stone Shape",4,80,1000,"rare",165,"柔軟黏土"],["vitriolic-sphere","濃酸球","Vitriolic Sphere",4,80,1000,"rare",172,"一滴膽汁"],["wall-of-fire","火牆術","Wall of Fire",4,80,1000,"rare",172,"一塊木炭"],["commune","通神術","Commune",5,200,1500,"rare",116,"薰香"],["cone-of-cold","寒冰錐","Cone of Cold",5,200,1500,"rare",117,"一個小型水晶或玻璃錐"],["creation","造物術","Creation",5,200,1500,"rare",121,"一把畫筆"],["dispel-evil-and-good","驅逐善惡","Dispel Evil and Good",5,200,1500,"rare",124,"銀粉與鐵粉"],["dream","託夢術","Dream",5,200,1500,"rare",126,"一把砂"],["flame-strike","焰擊術","Flame Strike",5,200,1500,"rare",132,"一撮硫磺"],["hold-monster","定身怪物","Hold Monster",5,200,1500,"rare",140,"一段筆直的鐵"],["insect-plague","疫病蟲群","Insect Plague",5,200,1500,"rare",143,"一隻蝗蟲"],["passwall","穿牆術","Passwall",5,200,1500,"rare",151,"一撮芝麻"],["wall-of-force","力場牆","Wall of Force",5,200,1500,"rare",172,"一片玻璃碎片"],["wall-of-stone","石牆術","Wall of Stone",5,200,1500,"rare",173,"一塊立方體花崗岩"],["chain-lightning","連鎖閃電","Chain Lightning",6,320,10000,"veryRare",114,"三根銀針"],["disintegrate","解離術","Disintegrate",6,320,10000,"veryRare",124,"一顆天然磁石與灰塵"],["flesh-to-stone","石化術","Flesh to Stone",6,320,10000,"veryRare",133,"一根蛇雞獸（cockatrice）羽毛"],["globe-of-invulnerability","法術無效結界","Globe of Invulnerability",6,320,10000,"veryRare",136,"一顆玻璃珠"],["mass-suggestion","群體暗示術","Mass Suggestion",6,320,10000,"veryRare",148,"一條蛇的舌頭"],["move-earth","地動術","Move Earth",6,320,10000,"veryRare",151,"一把微型鏟子"],["sunbeam","陽炎射線","Sunbeam",6,320,10000,"veryRare",166,"一個放大鏡"],["wall-of-ice","冰牆術","Wall of Ice",6,320,10000,"veryRare",172,"一片石英"],["wall-of-thorns","棘牆術","Wall of Thorns",6,320,10000,"veryRare",173,"一把荊刺"],["wind-walk","御風而行","Wind Walk",6,320,10000,"veryRare",174,"一支蠟燭"],["delayed-blast-fireball","延遲爆裂火球","Delayed Blast Fireball",7,400,12500,"veryRare",122,"一球蝙蝠糞與硫磺"],["regenerate","再生術","Regenerate",7,400,12500,"veryRare",158,"一個祈禱輪"],["reverse-gravity","反轉重力","Reverse Gravity",7,400,12500,"veryRare",159,"一顆天然磁石與鐵屑"],["antimagic-field","反魔法場","Antimagic Field",8,480,15000,"veryRare",109,"鐵屑"],["befuddlement","摧心術","Befuddlement",8,480,15000,"veryRare",112,"一個沒有鑰匙的鑰匙圈"],["control-weather","操控天氣","Control Weather",8,480,15000,"veryRare",120,"燃燒的薰香"],["earthquake","地震術","Earthquake",8,480,15000,"veryRare",127,"一塊裂開的岩石"],["sunburst","陽炎爆","Sunburst",8,480,15000,"veryRare",167,"一塊日光石"],["foresight","預見術","Foresight",9,960,50000,"legendary",134,"一根蜂鳥羽毛"],["true-polymorph","完全變形術","True Polymorph",9,960,50000,"legendary",170,"一滴汞、一團阿拉伯膠與一縷煙"]]);
// SRD priced single or coin materials, reconciled with the existing spell-material engine.
const scribePricedMaterial52=Object.freeze([["clairvoyance","鷹眼術","Clairvoyance",3,40,150,"uncommon",115,"鷹眼術用法器至少 100 GP（不消耗）；DM 確認實際法器為鑲寶石角笛（聆聽）或玻璃眼（觀看），不可互代選定用途",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:鷹眼術用法器","costCp":10000,"quantity":1,"consumed":false})])})],["plane-shift","位面轉移","Plane Shift",7,400,12500,"veryRare",153,"位面調諧分叉金屬棒至少 250 GP（不消耗）；DM 確認實際分叉金屬棒已調諧至指定存在位面",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:位面調諧分叉金屬棒","costCp":25000,"quantity":1,"consumed":false})])})],["imprisonment","禁錮術","Imprisonment",9,960,50000,"legendary",142,"禁錮對象小雕像至少 5000 GP（不消耗）；DM 確認小雕像符合指定目標外貌，不自動指定目標",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:禁錮對象小雕像","costCp":500000,"quantity":1,"consumed":false})])})],["augury","卜筮術","Augury",2,24,100,"uncommon",111,"占卜用品至少 25 GP（不消耗）；DM 確認為有特殊記號的木籤、骨片、紙牌或其他合格占卜物",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:占卜用品","costCp":2500,"quantity":1,"consumed":false})])})],["find-the-path","尋路術","Find the Path",6,320,10000,"veryRare",131,"占卜用品至少 100 GP（不消耗）；DM 確認為一組合格占卜工具（如紙牌或符文）",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:占卜用品","costCp":10000,"quantity":1,"consumed":false})])})],["scrying","探知","Scrying",5,200,1500,"rare",160,"探知專用法器至少 1000 GP（不消耗）；DM 確認為合格探知專用法器（如水晶球、鏡子或盛水盆），並非自動取得魔法物品",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:探知專用法器","costCp":100000,"quantity":1,"consumed":false})])})],["magic-jar","魔魂壺","Magic Jar",6,320,10000,"veryRare",146,"魔魂壺用容器至少 500 GP（不消耗）；DM 確認實際容器為合格寶石、水晶或聖物匣",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:魔魂壺用容器","costCp":50000,"quantity":1,"consumed":false})])})],["contingency","觸發術","Contingency",6,320,10000,"veryRare",119,"鑲寶石自身小雕像至少 1500 GP（不消耗）；DM 確認小雕像為本人外貌，施法後須隨身攜帶以維持法術",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:鑲寶石自身小雕像","costCp":150000,"quantity":1,"consumed":false})])})],["project-image","投影術","Project Image",7,400,12500,"veryRare",156,"自身小雕像至少 5 GP（不消耗）；DM 確認小雕像為本人外貌",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:自身小雕像","costCp":500,"quantity":1,"consumed":false})])})],["leomunds-secret-chest","李歐蒙秘藏箱","Leomund's Secret Chest",4,80,1000,"rare",160,"稀有材質寶箱至少 5000 GP、同材質微型寶箱複製品至少 50 GP，兩者不消耗；DM 確認寶箱為 3 × 2 × 2 呎，微型複製品與寶箱同材質",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:稀有材質寶箱","costCp":500000,"quantity":1,"consumed":false}),Object.freeze({"key":"mat:同材質微型寶箱複製品","costCp":5000,"quantity":1,"consumed":false})])})],["clone","克隆術","Clone",8,480,15000,"veryRare",115,"鑽石至少 1000 GP（消耗）、可密封容器至少 2000 GP（不消耗）；DM 確認容器可密封且足以容納該生物",Object.freeze({"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:鑽石","costCp":100000,"quantity":1,"consumed":true}),Object.freeze({"key":"mat:可密封容器","costCp":200000,"quantity":1,"consumed":false})])})],["warding-bond","守護之鏈","Warding Bond",2,24,100,"uncommon",173,"兩枚白金戒指（每枚至少 50 GP，不消耗）；施法者與目標各戴一枚，抄寫時備妥即可",{"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:白金戒指","costCp":5000,"quantity":2,"consumed":false})])}],["legend-lore","通曉傳奇","Legend Lore",5,200,1500,"rare",144,"薰香（至少 250 GP，消耗）×1；象牙片（每條至少 50 GP，不消耗）×4",{"kind":"multi-priced","components":Object.freeze([Object.freeze({"key":"mat:薰香","costCp":25000,"quantity":1,"consumed":true}),Object.freeze({"key":"mat:象牙片","costCp":5000,"quantity":4,"consumed":false})])}],["bless","祝福術","Bless",1,8,25,"common",113,"聖徽（價值至少 5 金幣）（不消耗）；請在冒險用品選購聖徽",{"kind":"priced","key":"mat:聖徽","costCp":500,"consumed":false}],["chromatic-orb","繁綵球","Chromatic Orb",1,8,25,"common",115,"一顆鑽石、價值至少 50 金幣（不消耗）",{"kind":"priced","key":"mat:鑽石","costCp":5000,"consumed":false}],["find-familiar","尋獲魔寵","Find Familiar",1,8,25,"common",130,"燃燒的薰香、價值至少 10 gp（會消耗）",{"kind":"priced","key":"mat:薰香","costCp":1000,"consumed":true}],["identify","鑑定術","Identify",1,8,25,"common",142,"珍珠、價值至少 100 gp（不消耗）",{"kind":"priced","key":"mat:珍珠","costCp":10000,"consumed":false}],["illusory-script","迷幻手稿","Illusory Script",1,8,25,"common",142,"墨水、價值至少 10 gp（會消耗）",{"kind":"priced","key":"mat:墨水","costCp":1000,"consumed":true}],["protection-from-evil-and-good","防護善惡","Protection from Evil and Good",1,8,25,"common",157,"一瓶聖水、價值至少 25 gp（會消耗）",{"kind":"priced","key":"mat:聖水","costCp":2500,"consumed":true}],["arcane-lock","秘法鎖","Arcane Lock",2,24,100,"uncommon",110,"金粉、價值至少 25 gp（會消耗）",{"kind":"priced","key":"mat:金粉","costCp":2500,"consumed":true}],["continual-flame","不滅明焰","Continual Flame",2,24,100,"uncommon",119,"紅寶石粉末、價值至少 50 gp（會消耗）",{"kind":"priced","key":"mat:紅寶石粉末","costCp":5000,"consumed":true}],["gentle-repose","遺體防腐","Gentle Repose",2,24,100,"uncommon",135,"2 枚銅幣（會消耗）",{"kind":"coins","key":"mat:銅幣","costCp":2,"consumed":true}],["magic-mouth","魔嘴術","Magic Mouth",2,24,100,"uncommon",146,"翡翠粉末、價值至少 10 gp（會消耗）",{"kind":"priced","key":"mat:翡翠粉末","costCp":1000,"consumed":true}],["glyph-of-warding","守衛刻紋","Glyph of Warding",3,40,150,"uncommon",136,"鑽石粉末、價值至少 200 gp（會消耗）",{"kind":"priced","key":"mat:鑽石粉末","costCp":20000,"consumed":true}],["magic-circle","防護法陣","Magic Circle",3,40,150,"uncommon",145,"鹽與銀粉、價值至少 100 gp（會消耗）",{"kind":"priced","key":"mat:鹽與銀粉","costCp":10000,"consumed":true}],["nondetection","迴避偵測","Nondetection",3,40,150,"uncommon",151,"一撮鑽石粉末、價值至少 25 gp（會消耗）",{"kind":"priced","key":"mat:鑽石粉末","costCp":2500,"consumed":true}],["revivify","回生術","Revivify",3,40,150,"uncommon",159,"一顆鑽石、價值至少 300 gp（會消耗）",{"kind":"priced","key":"mat:鑽石","costCp":30000,"consumed":true}],["divination","預言術","Divination",4,80,1000,"rare",125,"薰香、價值至少 25 gp（會消耗）",{"kind":"priced","key":"mat:薰香","costCp":2500,"consumed":true}],["stoneskin","石膚術","Stoneskin",4,80,1000,"rare",165,"鑽石粉末、價值至少 100 gp（會消耗）",{"kind":"priced","key":"mat:鑽石粉末","costCp":10000,"consumed":true}],["awaken","啟蒙術","Awaken",5,200,1500,"rare",111,"瑪瑙、價值至少 1000 gp（會消耗）",{"kind":"priced","key":"mat:瑪瑙","costCp":100000,"consumed":true}],["greater-restoration","高等復原術","Greater Restoration",5,200,1500,"rare",137,"鑽石粉末、價值至少 100 gp（會消耗）",{"kind":"priced","key":"mat:鑽石粉末","costCp":10000,"consumed":true}],["hallow","聖居","Hallow",5,200,1500,"rare",138,"薰香、價值至少 1000 gp（會消耗）",{"kind":"priced","key":"mat:薰香","costCp":100000,"consumed":true}],["planar-binding","異界誓縛","Planar Binding",5,200,1500,"rare",152,"寶石、價值至少 1000 gp（會消耗）",{"kind":"priced","key":"mat:寶石","costCp":100000,"consumed":true}],["raise-dead","死者復活","Raise Dead",5,200,1500,"rare",157,"一顆鑽石、價值至少 500 gp（會消耗）",{"kind":"priced","key":"mat:鑽石","costCp":50000,"consumed":true}],["reincarnate","轉生術","Reincarnate",5,200,1500,"rare",158,"珍稀油料、價值至少 1000 gp（會消耗）",{"kind":"priced","key":"mat:珍稀油料","costCp":100000,"consumed":true}],["summon-dragon","龍類召喚術","Summon Dragon",5,200,1500,"rare",166,"刻有龍圖樣的物品、價值至少 500 gp（不消耗）",{"kind":"priced","key":"mat:刻有龍圖樣的物品","costCp":50000,"consumed":false}],["teleportation-circle","傳送法陣","Teleportation Circle",5,200,1500,"rare",168,"珍稀墨水、價值至少 50 gp（會消耗）",{"kind":"priced","key":"mat:珍稀墨水","costCp":5000,"consumed":true}],["circle-of-death","死亡法陣","Circle of Death",6,320,10000,"veryRare",115,"黑珍珠粉末、價值至少 500 gp（不消耗）",{"kind":"priced","key":"mat:黑珍珠粉末","costCp":50000,"consumed":false}],["guards-and-wards","銅牆鐵壁","Guards and Wards",6,320,10000,"veryRare",137,"銀棒、價值至少 10 gp（不消耗）",{"kind":"priced","key":"mat:銀棒","costCp":1000,"consumed":false}],["programmed-illusion","預置幻象","Programmed Illusion",6,320,10000,"veryRare",156,"翡翠粉末、價值至少 25 gp（不消耗）",{"kind":"priced","key":"mat:翡翠粉末","costCp":2500,"consumed":false}],["true-seeing","真知術","True Seeing",6,320,10000,"veryRare",171,"蘑菇粉末、價值至少 25 gp（會消耗）",{"kind":"priced","key":"mat:蘑菇粉末","costCp":2500,"consumed":true}],["forcecage","力場監牢","Forcecage",7,400,12500,"veryRare",134,"紅寶石粉末、價值至少 1500 gp（會消耗）",{"kind":"priced","key":"mat:紅寶石粉末","costCp":150000,"consumed":true}],["resurrection","復生術","Resurrection",7,400,12500,"veryRare",158,"一顆鑽石、價值至少 1000 gp（會消耗）",{"kind":"priced","key":"mat:鑽石","costCp":100000,"consumed":true}],["sequester","隔離術","Sequester",7,400,12500,"veryRare",161,"寶石粉末、價值至少 5000 gp（會消耗）",{"kind":"priced","key":"mat:寶石粉末","costCp":500000,"consumed":true}],["simulacrum","擬像術","Simulacrum",7,400,12500,"veryRare",162,"紅寶石粉末、價值至少 1500 gp（會消耗）",{"kind":"priced","key":"mat:紅寶石粉末","costCp":150000,"consumed":true}],["symbol","徽記術","Symbol",7,400,12500,"veryRare",167,"鑽石粉末、價值至少 1000 gp（會消耗）",{"kind":"priced","key":"mat:鑽石粉末","costCp":100000,"consumed":true}],["holy-aura","聖潔靈光","Holy Aura",8,480,15000,"veryRare",141,"聖物匣、價值至少 1000 gp（不消耗）",{"kind":"priced","key":"mat:聖物匣","costCp":100000,"consumed":false}],["gate","異界之門","Gate",9,960,50000,"legendary",135,"鑽石、價值至少 5000 gp（不消耗）",{"kind":"priced","key":"mat:鑽石","costCp":500000,"consumed":false}],["shapechange","形體變化","Shapechange",9,960,50000,"legendary",161,"翡翠頭環、價值至少 1500 gp（不消耗）",{"kind":"priced","key":"mat:翡翠頭環","costCp":150000,"consumed":false}],["true-resurrection","完全復生術","True Resurrection",9,960,50000,"legendary",170,"鑽石、價值至少 25000 gp（會消耗）",{"kind":"priced","key":"mat:鑽石","costCp":2500000,"consumed":true}]]);
const scrollCraft52=Object.freeze([[1,15,"common"],[1,25,"common"],[3,100,"uncommon"],[5,150,"uncommon"],[10,1000,"rare"],[25,1500,"rare"],[40,10000,"veryRare"],[50,12500,"veryRare"],[60,15000,"veryRare"],[120,50000,"legendary"]].map(([days,cost,rarity],level)=>Object.freeze({level,days,cost,rarity})));
const professionOfficialMaterials=Object.freeze([
 Object.freeze({id:"srd52.raw-materials.healing-potion",name:"治療藥水原料（價值 25 GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:25,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:officialCraftRef}),
 Object.freeze({id:"srd52.raw-materials.antitoxin",name:"解毒劑原料（價值 25 GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:25,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:officialCraftRef}),
 ...scrollCraft52.map(({level,cost,rarity})=>Object.freeze({id:"srd52.raw-materials.spell-scroll-"+level,name:(level===0?"戲法":level+" 環")+"法術卷軸抄寫材料（價值 "+cost+" GP）",category:"製作原料",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:cost,acquisition:"由主持人確認此環階的卷軸抄寫費用已另行支付、尚未登記或使用；每個材料單位只供一張卷軸。網站不自動扣金幣。法術另需的材料依原規則確認。",sourceRef:officialCraftRef})),
 ...officialUtilityGear52.map(([slug,name,,,,,,price=2,coin="GP"])=>Object.freeze({id:utilityMaterialId52(slug),name:name+"原料（價值 "+price/2+" "+coin+"）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:price/({GP:2,SP:20,CP:200}[coin]),acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:officialCraftRef})),
 ...nativeShopGear52.map(([slug,name,,,,price,coin])=>Object.freeze({id:utilityMaterialId52(slug),name:name+"原料（價值 "+Math.floor(price/2)+" "+coin+"）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:Math.floor(price/2)/coinToGp52[coin],nativeGearPriceBasis:nativeGearPriceBasis52(price,coin),acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:officialCraftRef})),
 ...nativeArmor52.map(([slug,name,,,,price])=>Object.freeze({id:utilityMaterialId52(slug),name:name+"原料（價值 "+Math.floor(price/2)+" GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:Math.floor(price/2),nativeGearPriceBasis:nativeGearPriceBasis52(price,"GP"),acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:officialCraftRef})),
 ...nativeWeapon52.map(([slug,name,,,price,coin])=>Object.freeze({id:utilityMaterialId52(slug),name:name+"原料（價值 "+Math.floor(price/2)+" "+coin+"）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:Math.floor(price/2)/coinToGp52[coin],nativeGearPriceBasis:nativeGearPriceBasis52(price,coin),acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:officialCraftRef})),
 ...nativePotions52.map(([slug,name,,rarity,,cost])=>Object.freeze({id:utilityMaterialId52(nativePotionId52(slug)),name:name+"原料（價值 "+cost+" GP）",category:"製作原料",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:cost,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52})),
 ...nativeRings52.map(([slug,name,,rarity,,cost])=>Object.freeze({id:utilityMaterialId52("ring-of-"+slug),name:name+"原料（價值 "+cost+" GP）",category:"製作原料",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:cost,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。"+(nativeResistanceRingGem52[slug]?"對應寶石："+nativeResistanceRingGem52[slug]+"，由 GM 確認類型；原料總價已包含，不額外扣款。":""),sourceRef:nativeResistanceRingGem52[slug]?officialCraftRef.replace("#page=103","#page=238"):potionCraftRef52})),
 ...nativeWondrous52.map(([slug,name,,rarity,,cost])=>Object.freeze({id:utilityMaterialId52(slug),name:name+"原料（價值 "+cost+" GP）",category:"製作原料",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:cost,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52})),
 ...nativeMagicTools52.map(([slug,name,,rarity,,cost,,,,])=>Object.freeze({id:utilityMaterialId52(slug),name:name+"原料（價值 "+cost+" GP）",category:"製作原料",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:cost,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52})),
 ...nativeMultiSpell52.flatMap(([slug,name,,rarity,,cost,,,,,baseGp])=>[
 Object.freeze({id:utilityMaterialId52(slug),name:name+"原料（價值 "+cost+" GP）",category:"製作原料",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:cost,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52}),
 ...(baseGp===null?[]:[Object.freeze({id:"srd52.paid-base."+slug,name:"木杖（普通基底，購買參考價 "+baseGp+" GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:baseGp,acquisition:"由主持人確認基底已在本次製作外全價購買或依普通物品規則另行製作並專供本配方；不會自動扣金幣，也不轉換背包內武器。不可重複登記。",sourceRef:potionCraftRef52})])
 ]),
 ...nativeCraftOnly52.flatMap(([slug,name,,rarity,,cost,,,,baseGp,baseName])=>[
 Object.freeze({id:utilityMaterialId52(slug),name:name+"原料（價值 "+cost+" GP）",category:"製作原料",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:cost,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52}),
 ...(baseGp===null?[]:[Object.freeze({id:"srd52.paid-base."+slug,name:baseName+"（普通基底，購買參考價 "+baseGp+" GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:baseGp,acquisition:"由主持人確認基底已在本次製作外全價購買或依普通物品規則另行製作並專供本配方；不會自動扣金幣，也不轉換背包內"+(baseName==="號角"?"樂器":"武器")+"。不可重複登記。",sourceRef:potionCraftRef52})])
 ]),
 ...nativeNamedGear52.flatMap(([slug,name,,rarity,,cost,base,,baseGp])=>[
 Object.freeze({id:utilityMaterialId52(slug),name:name+"原料（價值 "+cost+" GP）",category:"製作原料",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:cost,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52}),
 Object.freeze({id:"srd52.paid-base."+slug,name:base+"（普通基底，購買參考價 "+baseGp+" GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:baseGp,acquisition:"由主持人確認基底已在本次製作外全價購買或依普通物品規則另行製作並專供本配方；不會自動扣金幣，也不轉換背包內武器。不可重複登記。",sourceRef:potionCraftRef52})
 ]),
 ...(plusOne?.rows?.length?[Object.freeze({id:"srd52.raw-materials.weapon-plus-1",name:"魔法武器 +1 原料（價值 200 GP）",category:"製作原料",rarity:"uncommon",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:200,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52})]:[]),
 ...(plusOne?.rows||[]).map(x=>Object.freeze({id:x.paidId,name:x.baseName+"（普通基底，購買參考價 "+x.baseCp/100+" GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:x.baseCp/100,acquisition:"由主持人確認基底已在本次製作外全價購買或依普通物品規則另行製作並專供本配方；不會自動扣金幣，也不轉換背包內武器。不可重複登記同一件武器。",sourceRef:potionCraftRef52})) ,...(plusOne?.armorRows?.length?[Object.freeze({id:"srd52.raw-materials.armor-plus-1",name:"魔法護甲 +1 原料（價值 2000 GP）",category:"製作原料",rarity:"rare",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:2000,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52})]:[]),
 ...(plusOne?.armorRows||[]).map(x=>Object.freeze({id:x.paidId,name:x.baseName+"（普通基底，購買參考價 "+x.baseCp/100+" GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:x.baseCp/100,acquisition:"由主持人確認基底已在本次製作外全價購買或依普通物品規則另行製作並專供本配方；不會自動扣金幣，也不轉換背包內護甲。不可重複登記同一件護甲。",sourceRef:potionCraftRef52})) ,...(plusOne?.weaponTiers||[]).map(x=>Object.freeze({id:"srd52.raw-materials.weapon-plus-"+x.bonus,name:"魔法武器 +"+x.bonus+" 原料（價值 "+x.rawGp+" GP）",category:"製作原料",rarity:x.rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:x.rawGp,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52})),
 ...(plusOne?.highRows||[]).map(x=>Object.freeze({id:x.paidId,name:x.baseName+"（+"+x.bonus+" 配方用普通基底，購買參考價 "+x.baseCp/100+" GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:x.baseCp/100,acquisition:"由主持人確認基底已在本次製作外全價購買或依普通物品規則另行製作並專供本配方；不會自動扣金幣，也不轉換背包內武器。不可重複登記同一件武器。",sourceRef:potionCraftRef52})) ,...(plusOne?.armorTiers||[]).map(x=>Object.freeze({id:"srd52.raw-materials.armor-plus-"+x.bonus,name:"魔法護甲 +"+x.bonus+" 原料（價值 "+x.rawGp+" GP）",category:"製作原料",rarity:x.rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:x.rawGp,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52})),
 ...(plusOne?.highArmorRows||[]).map(x=>Object.freeze({id:x.paidId,name:x.baseName+"（+"+x.bonus+" 配方用普通基底，購買參考價 "+x.baseCp/100+" GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:x.baseCp/100,acquisition:"由主持人確認基底已在本次製作外全價購買或依普通物品規則另行製作並專供本配方；不會自動扣金幣，也不轉換背包內護甲。不可重複登記同一件護甲。",sourceRef:potionCraftRef52})),
 ...(plusOne?.shieldRows||[]).flatMap(x=>[
 Object.freeze({id:x.rawId,name:x.name+" 原料（價值 "+x.rawGp+" GP）",category:"製作原料",rarity:x.rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:x.rawGp,acquisition:"由主持人確認原料來源與價值；不會自動扣金幣。",sourceRef:potionCraftRef52}),
 Object.freeze({id:x.paidId,name:"盾牌（+"+x.bonus+" 配方用普通基底，購買參考價 10 GP）",category:"製作原料",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",gpValue:10,acquisition:"由主持人確認基底盾牌另行全價購買或依普通物品規則另行製作並專供本配方；不可重複登記，不會自動扣金幣或轉換背包內盾牌。",sourceRef:potionCraftRef52})
 ])
]);
// Public D&D Beyond spell index verified for non-Legacy AU and Faerûn ranks and absence of M.
// Scribing uses the same official 2024 fee, quality and saved copy as the core spells.
const scribeExpansionNoMaterial24=Object.freeze([["disruptive-tune","擾亂旋律","Disruptive Tune",2,"https://www.dndbeyond.com/spells/class/8-wizard","AU"],["inflict-doubt","疑心術","Inflict Doubt",3,"https://www.dndbeyond.com/spells/class/8-wizard","AU"],["distorted-distance","距離扭曲","Distorted Distance",4,"https://www.dndbeyond.com/spells/class/8-wizard","AU"],["festering-blast","腐爛爆發","Festering Blast",4,"https://www.dndbeyond.com/spells/class/8-wizard","AU"],["zone-of-amicability","友善領域","Zone of Amicability",4,"https://www.dndbeyond.com/spells/class/1-bard","AU"],["enervation","汲能術","Enervation",5,"https://www.dndbeyond.com/spells/class/8-wizard","AU"],["mordenkainens-lucubration","魔鄧肯冥思術","Mordenkainen's Lucubration",5,"https://www.dndbeyond.com/spells?page=34","AU"],["aura-of-evasion","閃避靈光","Aura of Evasion",7,"https://www.dndbeyond.com/spells?page=3","AU"],["fractured-awareness","破碎神識","Fractured Awareness",7,"https://www.dndbeyond.com/spells?filter-class=7&filter-search=&page=6","AU"],["power-word-pain","律令痛苦","Power Word Pain",7,"https://www.dndbeyond.com/spells?filter-class=0&filter-concentration=&filter-material=&filter-partnered-content=f&filter-ritual=&filter-search=power+word&filter-somatic=&filter-sub-class=&filter-verbal=","AU"],["reweave-fate","改寫命運","Reweave Fate",7,"https://www.dndbeyond.com/spells?filter-verbal=f&page=3","AU"],["transfix","定身魅影","Transfix",7,"https://www.dndbeyond.com/spells?page=46","AU"],["illusory-dragon","幻影龍","Illusory Dragon",8,"https://www.dndbeyond.com/spells?filter-school=8&page=2","AU"],["moment-of-prescience","剎時預知","Moment of Prescience",8,"https://www.dndbeyond.com/spells?page=33","AU"],["vision-of-elapsing-eons","亘古一瞥","Vision of Elapsing Eons",9,"https://www.dndbeyond.com/spells/class/7-warlock","AU"],["wail-of-the-banshee","女妖之嚎","Wail of the Banshee",9,"https://www.dndbeyond.com/spells?filter-class=0&filter-class=6&filter-damage-type=57&filter-search=&page=2&sort=level","AU"],["spellfire-flare","魔火閃焰","Spellfire Flare",1,"https://www.dndbeyond.com/spells/class/8-wizard","FRHOF"],["elminsters-elusion","伊爾明斯特的迴避術","Elminster's Elusion",2,"https://www.dndbeyond.com/spells/class/8-wizard","FRHOF"],["cacophonic-shield","喧囂護盾","Cacophonic Shield",3,"https://www.dndbeyond.com/spells/class/8-wizard","FRHOF"],["backlash","反衝術","Backlash",4,"https://www.dndbeyond.com/spells/class/8-wizard","FRHOF"],["spellfire-storm","魔火風暴","Spellfire Storm",4,"https://www.dndbeyond.com/spells/class/8-wizard","FRHOF"],["dirge","悲慟挽歌","Dirge",6,"https://www.dndbeyond.com/spells/class/1-bard","FRHOF"],["simbuls-synostodweomer","欣布的法愈秘術","Simbul's Synostodweomer",7,"https://www.dndbeyond.com/spells?filter-class=0&filter-search=&page=42","FRHOF"],["holy-star-of-mystra","密斯特拉聖星","Holy Star of Mystra",8,"https://www.dndbeyond.com/spells?page=7&sort=range","FRHOF"],["blade-of-disaster","災厄之刃","Blade of Disaster",9,"https://www.dndbeyond.com/spells?page=5","FRHOF"],["lightning-lure","閃電誘引","Lightning Lure",0,"https://www.dndbeyond.com/spells/school/evocation","SCAG"],["sword-burst","劍刃爆發","Sword Burst",0,"https://www.dndbeyond.com/spells/school/conjuration","SCAG"]].map(([slug,name,english,rank,sourceRef,book])=>{
 const {days,cost,rarity}=scrollCraft52.find(x=>x.level===rank);
 return Object.freeze([slug,name,english,rank,days*8,cost,rarity,sourceRef,null,null,null,null,book]);
}));
const scribeActualGear24=Object.freeze([["true-strike","克敵機先","True Strike",0,8,15,"common",171,"DM 確認實際備妥一把你具有熟練資格的武器，價值至少 1 CP，不可用法器或材料包替代；實物持有由 DM 確認，非自動背包核對",null,null,{"kind":"held-gear","gearType":"weapon","costCp":1,"proficient":true,"consumed":false}],["conjure-barrage","箭如雨下","Conjure Barrage",3,40,150,"uncommon","https://roll20.net/compendium/dnd5e/Spells%3AConjure%20Barrage?expansion=32231&from_listings=true","DM 確認實際備妥一件近戰或遠程武器，價值至少 1 CP，不可用法器或材料包替代；實物持有由 DM 確認，非自動背包核對",null,null,{"kind":"held-gear","gearType":"weapon","costCp":1,"proficient":false,"consumed":false}],["conjure-volley","萬箭齊發","Conjure Volley",5,200,1500,"rare","https://roll20.net/compendium/dnd5e/Spells%3AConjure%20Volley?expansion=32231&iframe=true","DM 確認實際備妥一件近戰或遠程武器，價值至少 1 CP，不可用法器或材料包替代；實物持有由 DM 確認，非自動背包核對",null,null,{"kind":"held-gear","gearType":"weapon","costCp":1,"proficient":false,"consumed":false}],["steel-wind-strike","鋼風斬","Steel Wind Strike",5,200,1500,"rare","https://roll20.net/compendium/dnd5e/Spells%3ASteel%20Wind%20Strike?expansion=32231&from_listings=true","DM 確認實際備妥一件近戰武器，價值至少 1 SP，不可用法器或材料包替代；實物持有由 DM 確認，非自動背包核對",null,null,{"kind":"held-gear","gearType":"melee-weapon","costCp":10,"proficient":false,"consumed":false}],["swift-quiver","迅捷箭袋","Swift Quiver",5,200,1500,"rare","https://roll20.net/compendium/dnd5e/Spells%3ASwift%20Quiver?expansion=32231&from_listings=true","DM 確認實際備妥一個箭袋，價值至少 1 GP，不可用法器或材料包替代；實物持有由 DM 確認，非自動背包核對",null,null,{"kind":"held-gear","gearType":"quiver","costCp":100,"proficient":false,"consumed":false}]]);
const professionOfficialRecipes=Object.freeze([
 Object.freeze({id:"srd52.potion-of-healing",name:"治療藥水",english:"Potion of Healing",category:"藥水與藥劑",profession:"alchemy",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:8,output:Object.freeze({kind:"magic",id:"potion-of-healing|xdmg",name:"治療藥水",quantity:1}),effect:"以附贈動作飲用，恢復 2d4＋2 點生命值",tools:Object.freeze(["草藥工具"]),ingredients:Object.freeze([Object.freeze({id:"srd52.raw-materials.healing-potion",quantity:1})]),sourceRef:officialCraftRef}),
 Object.freeze({id:"srd52.antitoxin",name:"解毒劑",english:"Antitoxin",category:"藥水與藥劑",profession:"alchemy",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:40,output:Object.freeze({kind:"custom",name:"解毒劑",quantity:1,weightLb:0,notes:"以附贈動作飲用；接下來 1 小時，避免或結束中毒狀態的豁免具有優勢。"}),effect:"以附贈動作飲用；接下來 1 小時，避免或結束中毒狀態的豁免具有優勢",tools:Object.freeze(["草藥工具","釀酒工具"]),ingredients:Object.freeze([Object.freeze({id:"srd52.raw-materials.antitoxin",quantity:1})]),sourceRef:officialCraftRef}),
 ...[...scribeNoMaterial52,...scribeProvidedMaterial52,...scribePricedMaterial52,...scribePhbNoMaterial24,...scribeAliasMaterial24,...scribeActualGear24,...scribeExpansionNoMaterial24].map(([slug,name,english,rank,hours,cost,rarity,page,material,priced,sourceAlias,gearMaterial,book])=>Object.freeze({id:(book==="AU"?"au24.scribe.":book==="FRHOF"?"frhof24.scribe.":book==="SCAG"?"scag24.scribe.":typeof page==="string"?"phb24.scribe.":"srd52.scribe.")+slug,name:name+"卷軸",english:"Spell Scroll: "+english,category:"法術卷軸",profession:"enchanting",rarity,status:"ADOPTED",mode:"official",sourceLabel:book==="AU"?"5R 官方擴充（Arcana Unleashed）":book==="FRHOF"?"5R 官方擴充（費倫 Heroes of Faerûn）":book==="SCAG"?"5R 官方擴充（劍灣冒險者指南 Sword Coast Adventurer's Guide）":typeof page==="string"?"5R 官方（PHB 2024）":"5R 官方（SRD 5.2.1）",hours,skills:Object.freeze(["奧秘"]),tools:Object.freeze(["書法工具"]),requiredPreparedSpell:slug,...(material?{scribeSuppliedMaterials:material}:{}),...(priced?{scribePricedMaterial:Object.freeze(priced)}:{}),...(gearMaterial?{scribeGearMaterial:Object.freeze(gearMaterial)}:{}),output:Object.freeze({kind:"magic",id:rank===0?"spell-scroll-cantrip|xdmg":"spell-scroll-level-"+rank+"|xdmg",name:name+"卷軸",quantity:1,scribe:Object.freeze({spellId:slug,spell:name,rank})}),effect:(priced?"須實際備妥："+material+"；"+(priced.kind==="multi-priced"?"完成時只扣除明列消耗的成分及抄寫費用收據，其餘保留。":priced.consumed?"完成時原子扣除消耗成分與抄寫費用收據。":"成分只確認持有，完成時不扣除。"):material?"須實際備妥："+material+"（不消耗，完成時手動確認）；":"僅此指定無材料成分法術；")+"每天須實際已習得戲法或準備環階法術。熟練奧秘或書法工具即可；另行支付抄寫費用 "+cost+" GP。成品記錄抄寫者的法術 DC、攻擊加值與等級，不消耗法術位或自動施法。"+(typeof page==="string"?"法術來源："+(book==="AU"?"Arcana Unleashed":book==="FRHOF"?"費倫 Heroes of Faerûn":book==="SCAG"?"劍灣冒險者指南 Sword Coast Adventurer's Guide":"PHB 2024")+" 官方法術索引（非逐條原文）；抄寫規則 SRD 5.2.1 p.103。":"法術原文 SRD p."+page+(sourceAlias?"（SRD 名稱："+sourceAlias+"）":"")+"。"),ingredients:Object.freeze([Object.freeze({id:"srd52.raw-materials.spell-scroll-"+rank,quantity:1})]),sourceRef:typeof page==="string"?page:officialCraftRef})),
 ...officialUtilityGear52.map(([slug,name,english,profession,tool,weightLb,effect,price=2,coin="GP"])=>Object.freeze({id:"srd52."+slug,name,english,category:slug.startsWith("barding-")?"防具":"冒險用品",profession,rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:8*Math.ceil(price/({GP:10,SP:100,CP:1000}[coin])),output:Object.freeze({kind:"custom",name,quantity:1,weightLb,notes:effect}),effect,tools:Object.freeze([tool]),ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52(slug),quantity:1})]),sourceRef:officialEquipmentCraftRef52(slug)})),
 ...nativeShopGear52.map(([slug,name,english,itemId,tool,price,coin,profession,effect,showUseInShop])=>Object.freeze({id:"srd52."+slug,name,english,category:"冒險用品",profession,rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:8*Math.ceil(price/coinToGp52[coin]/10),output:Object.freeze({kind:"equipment",id:itemId,name,quantity:1}),effect,...(showUseInShop?{showUseInShop:true}:{}),tools:Object.freeze([tool].flat()),ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52(slug),quantity:1})]),sourceRef:officialCraftRef})),
 ...nativeArmor52.map(([slug,name,english,canonical,tool,price])=>Object.freeze({id:"srd52."+slug,name,english,category:"防具",profession:"smithing",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:8*Math.ceil(price/10),output:Object.freeze({kind:"equipment",id:"a:"+canonical,name,quantity:1}),effect:"成品加入原有裝備欄；穿戴後依角色原護甲計算規則更新 AC。",tools:Object.freeze([tool]),ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52(slug),quantity:1})]),sourceRef:officialCraftRef})),
 ...nativeWeapon52.map(([slug,name,english,tools,price,coin])=>Object.freeze({id:"srd52."+slug,name,english,category:"武器",profession:tools.includes("鐵匠工具")?"smithing":"crafting",rarity:"common",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:8*Math.ceil(price/(coin==="SP"?100:10)),output:Object.freeze({kind:"equipment",id:"w:"+name,name,quantity:1}),effect:"成品加入原有裝備欄；裝備後沿用角色原本的武器數值及擲骰規則。",tools:Object.freeze(tools),ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52(slug),quantity:1})]),sourceRef:officialCraftRef})),
 ...nativePotions52.map(([slug,name,english,rarity,hours,cost,effect,requiredPreparedSpell])=>Object.freeze({id:"srd52."+nativePotionId52(slug),name,english:nativePotionId52(slug)===slug?english:"Potion of "+english,category:"藥水與藥劑",profession:"alchemy",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours,skills:Object.freeze(["奧秘"]),output:Object.freeze({kind:"magic",id:nativePotionId52(slug)+"|xdmg",name,quantity:1}),effect,...(requiredPreparedSpell?{requiredPreparedSpell}:{}),tools:Object.freeze(["鍊金工具","草藥工具"]),ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52(nativePotionId52(slug)),quantity:1})]),sourceRef:potionCraftRef52})),
 ...nativeRings52.map(([slug,name,english,rarity,hours,cost,requiredPreparedSpell])=>Object.freeze({id:"srd52.ring-of-"+slug,name,english:"Ring of "+english,category:"魔法戒指",profession:"enchanting",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours,skills:Object.freeze(["奧秘"]),output:Object.freeze({kind:"magic",id:"ring-of-"+slug+"|xdmg",name,quantity:1}),effect:"成品加入既有魔法物品欄；依圖鑑原規則及同調要求使用。"+(nativeResistanceRingGem52[slug]?"對應寶石："+nativeResistanceRingGem52[slug]+"；由 GM 確認成品抗性種類。":"")+(requiredPreparedSpell?"每個製作日須準備此戒指可施放的法術。":""),...(requiredPreparedSpell?{requiredPreparedSpell}:{}),tools:Object.freeze(["珠寶工具"]),ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52("ring-of-"+slug),quantity:1})]),sourceRef:potionCraftRef52})),
 ...nativeWondrous52.map(([slug,name,english,rarity,hours,cost,category="魔法飾品"])=>Object.freeze({id:"srd52."+slug,name,english,category,profession:"enchanting",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours,skills:Object.freeze(["奧秘"]),output:Object.freeze({kind:"magic",id:slug+"|xdmg",name,quantity:1}),effect:"成品加入既有魔法物品欄；依圖鑑原規則及同調要求使用。",tools:Object.freeze(["修補工具"]),ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52(slug),quantity:1})]),sourceRef:potionCraftRef52})),
 ...nativeMagicTools52.map(([slug,name,english,rarity,hours,cost,category,tool,page,requiredPreparedSpell])=>Object.freeze({id:"srd52."+slug,name,english,category,profession:"enchanting",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours,skills:Object.freeze(["奧秘"]),output:Object.freeze({kind:"magic",id:slug+"|xdmg",name,quantity:1}),effect:"成品加入既有魔法物品欄；依圖鑑原規則及同調要求使用。"+(requiredPreparedSpell?"每個製作日須準備此物品可施放的法術。":"")+(slug.startsWith("bag-of-tricks-")||slug.startsWith("carpet-of-flying-")?"由 GM 確認成品類型。":"")+(slug==="sending-stones"?"一組兩顆短訊石。":slug.startsWith("elemental-gem-")?"一次性消耗品；由 GM 確認寶石類型及召喚效果。":["dust-of-disappearance","dust-of-sneezing-and-choking","bead-of-force"].includes(slug)?"一次性消耗品，成品為一份。":["bowl-of-commanding-water-elementals","brazier-of-commanding-fire-elementals","censer-of-controlling-air-elementals","stone-of-controlling-earth-elementals"].includes(slug)?"使用魔法動作召喚元素，並非施放法術；由 GM 管理召喚效果。":slug==="figurine-of-wondrous-power-golden-lions"?"成品為一對金獅雕像，依圖鑑及 GM 裁定使用。":slug==="figurine-of-wondrous-power-ivory-goats"?"成品為一組三隻象牙山羊雕像，依圖鑑及 GM 裁定使用。":slug.startsWith("figurine-of-wondrous-power-")?"雕像轉化與回復時限依圖鑑及 GM 裁定。":slug.startsWith("ioun-stone-")?"佩戴、同調及環繞生效依圖鑑；未接入的效果由 GM 裁定。":slug.startsWith("belt-of-")?"力量變為指定值，並非額外相加；依圖鑑及 GM 裁定。":slug==="robe-of-the-archmagi"?"需術士、邪術師或法師同調；效果依圖鑑及 GM 裁定。":slug==="iron-flask"?"製成新空瓶，並不憑空獲得受困生物。":slug==="bead-of-nourishment"||slug.startsWith("quaal-s-feather-token-")?"一次性消耗品，成品為一份；依原物品規則使用。":/^(manual|tome)-/.test(slug)?"完成研讀後依原規則調整屬性；魔力於 100 年後恢復，GM 記錄。":slug==="ring-of-djinni-summoning"?"直接以魔法動作召喚指定氣巨靈，並非施放法術；由 GM 確認身份與使用條件。":""),...(requiredPreparedSpell?{requiredPreparedSpell}:{}),tools:Object.freeze([tool]),ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52(slug),quantity:1})]),sourceRef:potionCraftRef52.replace("#page=207","#page="+page)})),
 ...nativeMultiSpell52.map(([slug,name,english,rarity,hours,cost,category,tool,page,spells,baseGp])=>Object.freeze({id:"srd52."+slug,name,english,category,profession:"enchanting",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours,skills:Object.freeze(["奧秘"]),tools:Object.freeze([tool]),requiredPreparedSpells:Object.freeze(spells),output:Object.freeze({kind:"magic",id:slug+"|xdmg",name,quantity:1}),effect:"成品加入既有魔法物品欄；"+(["ring-of-shooting-stars","staff-of-the-magi"].includes(slug)?"每個製作日均須已習得指定戲法並準備全部指定環階法術。":"每個製作日均須準備下列全部法術。")+"使用、充能、同調及特殊效果依圖鑑原規則及 GM 裁定。"+(baseGp===null?"":"原料與普通木杖基底分開登記；後者可購買或依普通物品規則另行製作。"),ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52(slug),quantity:1}),...(baseGp===null?[]:[Object.freeze({id:"srd52.paid-base."+slug,quantity:1})])]),sourceRef:potionCraftRef52.replace("#page=207","#page="+page)})),
 ...nativeCraftOnly52.map(([slug,name,english,rarity,hours,cost,category,tool,page,baseGp,baseName])=>Object.freeze({id:"srd52."+slug,name,english,category,profession:"enchanting",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours,skills:Object.freeze(["奧秘"]),tools:Object.freeze([tool]),output:Object.freeze({kind:"magic",id:slug+"|xdmg",name,quantity:1}),effect:"成品加入既有魔法物品欄；同調、形態及特殊效果依圖鑑原規則及 GM 裁定。"+(baseGp===null?"":("原料與普通"+baseName+"基底分開登記；後者可購買或依普通物品規則另行製作。"))+(slug.startsWith("horn-of-valhalla-")?"由 GM 選定或擲出號角材質後，確認本次指定成品；依原規則使用，不自動召喚。":slug==="staff-of-the-python"?"變形及恢復條件由 GM 裁定，不自動生成生物。":slug==="apparatus-of-kwalish"?"SRD 名稱 Apparatus of the Crab，沿用圖鑑 Apparatus of Kwalish 原別名。固定重 500 磅，操控與停放由 GM 裁定，不自動生成載具或容器。":slug==="horn-of-blasting"?"吹響、傷害及爆炸結果均依原規則由 GM 處理，不自動執行。":"SRD 名稱 Instant Fortress，沿用圖鑑 Daern’s Instant Fortress 原別名。展開、收回、損傷及修復不自動執行。"),...(slug.startsWith("horn-of-valhalla-")?{requiresGMVariant:true}:{}),ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52(slug),quantity:1}),...(baseGp===null?[]:[Object.freeze({id:"srd52.paid-base."+slug,quantity:1})])]),sourceRef:potionCraftRef52.replace("#page=207","#page="+page)})),
 ...nativeNamedGear52.map(([slug,name,english,rarity,hours,cost,base,tool,baseGp,page,bonus,attunement])=>Object.freeze({id:"srd52."+slug,name,english,category:"武器",profession:"enchanting",rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours,skills:Object.freeze(["奧秘"]),tools:Object.freeze([tool]),output:Object.freeze({kind:"magic",id:slug+"|xdmg",name,quantity:1}),effect:"持用"+(attunement?"並同調":"")+"後，攻擊檢定與傷害擲骰各 +"+bonus+"。特殊條件、充能與其他效果依圖鑑及 GM 裁定；原料與普通基底分開登記；後者可購買或依普通物品規則另行製作。",ingredients:Object.freeze([Object.freeze({id:utilityMaterialId52(slug),quantity:1}),Object.freeze({id:"srd52.paid-base."+slug,quantity:1})]),sourceRef:potionCraftRef52.replace("#page=207","#page="+page)})),
 ...(plusOne?.rows||[]).map(x=>Object.freeze({id:x.recipeId,name:x.name,english:"+1 "+x.english,category:"武器",profession:"enchanting",rarity:"uncommon",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:80,skills:Object.freeze(["奧秘"]),tools:Object.freeze([x.tool]),output:Object.freeze({kind:"magic",id:x.id,name:x.name,quantity:1}),effect:"攻擊檢定與傷害擲骰各 +1，不需同調。基底武器可全價購買或依普通物品規則另行製作，再登記為本配方專用材料，不轉換既有背包武器。",ingredients:Object.freeze([Object.freeze({id:"srd52.raw-materials.weapon-plus-1",quantity:1}),Object.freeze({id:x.paidId,quantity:1})]),sourceRef:potionCraftRef52})) ,...(plusOne?.armorRows||[]).map(x=>Object.freeze({id:x.recipeId,name:x.name,english:"+1 "+x.english,category:"護甲",profession:"enchanting",rarity:"rare",status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:400,skills:Object.freeze(["奧秘"]),tools:Object.freeze([x.tool]),output:Object.freeze({kind:"magic",id:x.id,name:x.name,quantity:1}),effect:"穿著時 AC +1，不需同調。基底護甲可全價購買或依普通物品規則另行製作，再登記為本配方專用材料，不轉換既有背包護甲。",ingredients:Object.freeze([Object.freeze({id:"srd52.raw-materials.armor-plus-1",quantity:1}),Object.freeze({id:x.paidId,quantity:1})]),sourceRef:potionCraftRef52.replace("#page=207","#page=210")})) ,...(plusOne?.highRows||[]).map(x=>Object.freeze({id:x.recipeId,name:x.name,english:"+"+x.bonus+" "+x.english,category:"武器",profession:"enchanting",rarity:x.rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:x.hours,skills:Object.freeze(["奧秘"]),tools:Object.freeze([x.tool]),output:Object.freeze({kind:"magic",id:x.id,name:x.name,quantity:1}),effect:"攻擊檢定與傷害擲骰各 +"+x.bonus+"，不需同調。基底武器可全價購買或依普通物品規則另行製作，再登記為本配方專用材料，不轉換既有背包武器。",ingredients:Object.freeze([Object.freeze({id:"srd52.raw-materials.weapon-plus-"+x.bonus,quantity:1}),Object.freeze({id:x.paidId,quantity:1})]),sourceRef:potionCraftRef52})) ,...(plusOne?.highArmorRows||[]).map(x=>Object.freeze({id:x.recipeId,name:x.name,english:"+"+x.bonus+" "+x.english,category:"護甲",profession:"enchanting",rarity:x.rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:x.hours,skills:Object.freeze(["奧秘"]),tools:Object.freeze([x.tool]),output:Object.freeze({kind:"magic",id:x.id,name:x.name,quantity:1}),effect:"穿著時 AC +"+x.bonus+"，不需同調。基底護甲可全價購買或依普通物品規則另行製作，再登記為本配方專用材料，不轉換既有背包護甲。",ingredients:Object.freeze([Object.freeze({id:"srd52.raw-materials.armor-plus-"+x.bonus,quantity:1}),Object.freeze({id:x.paidId,quantity:1})]),sourceRef:potionCraftRef52.replace("#page=207","#page=210")})),
 ...(plusOne?.shieldRows||[]).map(x=>Object.freeze({id:x.recipeId,name:x.name,english:"Shield +"+x.bonus,category:"防具",profession:"enchanting",rarity:x.rarity,status:"ADOPTED",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",hours:x.hours,skills:Object.freeze(["奧秘"]),tools:x.tools,requiresGMTool:true,output:Object.freeze({kind:"magic",id:x.id,name:x.name,quantity:1}),effect:"持用後盾牌額外提供 AC +"+x.bonus+"；仍需盾牌訓練。官方未指定盾牌的單一製作工具，請由 DM 依基底選擇適用工具。",ingredients:Object.freeze([Object.freeze({id:x.rawId,quantity:1}),Object.freeze({id:x.paidId,quantity:1})]),sourceRef:potionCraftRef52.replace("#page=207","#page=243")})),
]);
// Compendium coverage can expand without granting a craftable runtime output.
 // SRD 5.2.1 pp. 91–95: even listed prices only; avoid ambiguous precision for rounded odd amounts.
 const recipeTools52={al:"鍊金工具",ca:"木匠工具",gl:"玻璃匠工具",le:"皮匠工具",sm:"鐵匠工具",ti:"修補匠工具",we:"織工工具",wo:"木雕工具",sc:"書法工具",je:"珠寶匠工具",po:"陶匠工具"};
 const recipeRows52=[
 ["防具","le",[
  ["leather-armor","皮甲","Leather Armor",10],["hide-armor","獸皮甲","Hide Armor",10]
 ]],
 ["防具","sm",[
  ["chain-shirt","鏈甲衫","Chain Shirt",50],["scale-mail","鱗甲","Scale Mail",50],["breastplate","胸甲","Breastplate",400],["half-plate","半身板甲","Half Plate Armor",750],["ring-mail","環甲","Ring Mail",30],["splint-armor","條板甲","Splint Armor",200],["plate-armor","板甲","Plate Armor",1500]
 ]],
 ["武器","sm",[
  ["dagger","匕首","Dagger",2],["light-hammer","輕錘","Light Hammer",2],["battleaxe","戰斧","Battleaxe",10],["flail","連枷","Flail",10],["glaive","長柄刀","Glaive",20],["greataxe","巨斧","Greataxe",30],["greatsword","巨劍","Greatsword",50],["halberd","戟","Halberd",20],["lance","騎槍","Lance",10],["maul","巨鎚","Maul",10],["shortsword","短劍","Shortsword",10]
 ]],
 ["武器","wo",[
  ["heavy-crossbow","重弩","Heavy Crossbow",50],["longbow","長弓","Longbow",50],["blowgun","吹箭筒","Blowgun",10]
 ]],
 ["武器","le",[["whip","長鞭","Whip",2]]],
 ["武器",["ca","wo"],[["greatclub","巨棒","Greatclub",2,"SP"],["quarterstaff","木杖","Quarterstaff",2,"SP"]]],
 ["冒險用品","al",[["alchemists-fire","鍊金火","Alchemist’s Fire",50],["paper","紙","Paper",2,"SP"]]],
 ["冒險用品","ca",[["portable-ram","便攜式攻城槌","Portable Ram",4]]],
 ["冒險用品","le",[["waterskin","水袋","Waterskin",2,"SP"]]],
 ["冒險用品","ti",[["flask","扁瓶","Flask",2,"CP"]]],
 ["冒險用品","we",[["basket","籃子","Basket",4,"SP"]]],
 ["冒險用品","wo",[["ink-pen","墨水筆","Ink Pen",2,"CP"]]],
 ["冒險用品","po",[["jug","陶壺","Jug",2,"CP"]]]
 ];
 const srdGearRecipes52=recipeRows52.flatMap(([category,tool,rows])=>rows.filter(([slug])=>![...nativeArmor52,...nativeWeapon52,...officialUtilityGear52,...nativeShopGear52].some(r=>r[0]===slug)).map(([slug,name,english,price,coin="GP"])=>{
  const gp=price/({GP:1,SP:10,CP:100}[coin]);
  return Object.freeze({id:"srd52."+slug,name,english,category,mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",referenceOnly:true,tools:Object.freeze([tool].flat().map(key=>recipeTools52[key])),hours:8*Math.ceil(gp/10),materialSummary:"原料價值 "+(price/2)+" "+coin,output:Object.freeze({name,quantity:1}),sourceRef:officialCraftRef});
 }));
const professionOfficialGearRecipes=srdGearRecipes52;
// Spell identity is required for executable crafting. Preserve tier IDs as read-only references and legacy save records.
const srdScrollRecipes52=Object.freeze(scrollCraft52.map(({level,days,cost,rarity})=>{
 const name=(level===0?"戲法":level+" 環")+"法術卷軸";
 return Object.freeze({id:"srd52.spell-scroll-"+level,name,english:"Spell Scroll "+(level===0?"Cantrip":"Level "+level),category:"法術卷軸",mode:"official",rarity,sourceLabel:"5R 官方（SRD 5.2.1）",referenceOnly:true,tools:Object.freeze(["奧秘","書法工具"]),requirement:"熟練奧秘或書法工具（擇一）",hours:days*8,materialSummary:"抄寫費用 "+cost+" GP",output:Object.freeze({name,quantity:1}),effect:"須先指定法術；戲法須實際習得，環階法術每天須準備。法術材料依原規則另備，消耗材料在完成時消耗。任意自選卷軸暫不登記製作。",sourceRef:officialCraftRef});
}));
// Four variable/conditional spell materials cannot be assigned a fixed scroll ingredient quantity.
// Source facts only; do not create a craftable item, counterfeit material, or infer consumption.
const conditionalScrollReference52=Object.freeze([
 ["create-undead","喚起亡靈","Create Undead",6,121,"每具屍體需一顆價值至少 150 GP 的黑瑪瑙，不消耗","抄寫時要備妥法術材料，但實際屍體數量尚未確定；卷軸材料數量須由 DM 裁定。"],
 ["astral-projection","星界投影","Astral Projection",9,111,"每名目標需價值至少 1000 GP 的紅鋯石及 100 GP 的銀條，兩者皆消耗","目標包含施法者、總數最多九名；抄寫時要備妥並於完成時消耗法術所需材料，但卷軸目標數及材料數量須由 DM 裁定。"],
 ["drawmijs-instant-summons","卓姆吉瞬間召喚","Drawmij’s Instant Summons",6,143,"價值至少 1000 GP 的藍寶石，啟動召回時才捏碎","法術本身使用一顆獨立的藍寶石作為之後召回的媒介；卷軸完成時如何處理這顆寶石、如何供後續召回使用，須由 DM 裁定。"],
 ["forbiddance","禁制術","Forbiddance",6,133,"價值至少 1000 GP 的紅寶石粉末，同地點連續每日施放的第 30 次才消耗","原法術一般施放不消耗粉末，依持久化條件才消耗；卷軸抄寫時是否及何時消耗該材料須由 DM 裁定。"]
].map(([slug,spell,english,level,page,materials,note])=>{
 const {days,cost,rarity}=scrollCraft52.find(t=>t.level===level),name=spell+"卷軸";
 return Object.freeze({id:"srd52.scribe-reference."+slug,name,english:english+" Scroll",category:"法術卷軸",mode:"official",rarity,sourceLabel:"5R 官方（SRD 5.2.1）",referenceOnly:true,tools:Object.freeze(["奧秘","書法工具"]),requirement:"熟練奧秘或書法工具（擇一）；每天準備該法術",hours:days*8,materialSummary:"抄寫費用 "+cost+" GP（不含法術材料）；原法術："+materials,output:Object.freeze({name,quantity:1}),effect:"僅供查閱，不開放自動登記、扣料或入庫。"+note+"（SRD p.103、SRD p."+page+"）",sourceRef:officialCraftRef});
}));
// SRD pp.206–207: these consumables use half the rarity-table time and material cost.
const srdPotionRecipes52=[
 [5,50,[["climbing","攀爬藥水","Climbing"]]],
 [10,200,[["animal-friendship","化獸為友藥水","Animal Friendship","製作期間每天準備「化獸為友」；這瓶藥水讓飲用者施放該法術。"],["growth","成長藥水","Growth"],["water-breathing","水下呼吸藥水","Water Breathing"]]],
 [50,2000,[["clairvoyance","鷹眼術藥水","Clairvoyance"],["diminution","縮小藥水","Diminution"],["gaseous-form","氣化形體藥水","Gaseous Form"],["heroism","英勇藥水","Heroism"],["invisibility","隱形藥水","Invisibility"],["invulnerability","堅不可摧藥水","Invulnerability"],["mind-reading","讀心藥水","Mind Reading"]]],
 [125,20000,[["flying","飛行藥水","Flying"],["longevity","延壽藥水","Longevity"],["speed","加速藥水","Speed"],["vitality","活力藥水","Vitality"]]]
].flatMap(([days,cost,rows])=>rows.filter(([slug])=>!nativePotions52.some(p=>p[0]===slug)).map(([slug,name,english,condition])=>Object.freeze({
 id:"srd52.potion-of-"+slug,name,english:"Potion of "+english,category:"藥水與藥劑",mode:"official",sourceLabel:"5R 官方（SRD 5.2.1）",referenceOnly:true,
 tools:Object.freeze(["奧秘","鍊金工具","草藥工具"]),requirement:"熟練奧秘，並使用且熟練鍊金工具或草藥工具",
 hours:days*4,materialSummary:"原料價值 "+cost/2+" GP",output:Object.freeze({name,quantity:1}),
 effect:condition||"",sourceRef:officialCraftRef.replace("#page=103","#page=207")
})));
const professionOfficialReferenceRecipes=Object.freeze([...professionOfficialRecipes,...professionOfficialGearRecipes,...srdScrollRecipes52,...conditionalScrollReference52,...srdPotionRecipes52]);

/* WoW crossover production professions (2026-12-25): craft paths onto the
 * existing official 5R magic items. Source label follows the expansion
 * catalog convention. Item rarity always follows the official item data;
 * the two rows whose book tier disagrees with the official rarity carry a
 * note and keep both values untouched. Cooking rows were held on
 * 2026-12-25 (single secondary source); on 2026-12-26 the book's own
 * Chapter 3 text (two independent full-text renderings) confirmed the
 * Cooking Apprentice list verbatim, so the four named items are listed.
 * The eight remaining book entries stay unlisted: four are book-original
 * items (Philosopher's Stone, Goblin Jumper Cables, Experimental Goblin
 * Jetpack, Figurine of Wondrous Power (Jeweled Panther)) and four are
 * the book's powered vehicles (Goblin Trike, Flying Machine, Mechano-Hog,
 * Mekgineer's Chopper) — none is an official 5R magic item. */
const wowProfessionSourceLabel="WoW 魔獸世界（擴充）";
const wowProfessions=Object.freeze([
 Object.freeze({id:"alchemy",name:"鍊金術",en:"Alchemy",tools:Object.freeze(["鍊金工具","草藥工具"])}),
 Object.freeze({id:"blacksmithing",name:"鍛造",en:"Blacksmithing",tools:Object.freeze(["石匠工具","鐵匠工具"])}),
 Object.freeze({id:"cooking",name:"烹飪",en:"Cooking",tools:Object.freeze(["釀酒工具","炊具"])}),
 Object.freeze({id:"enchanting",name:"附魔",en:"Enchanting",tools:Object.freeze(["木匠工具","陶匠工具","木雕工具"])}),
 Object.freeze({id:"engineering",name:"工程學",en:"Engineering",tools:Object.freeze(["修補匠工具"])}),
 Object.freeze({id:"inscription",name:"銘文",en:"Inscription",tools:Object.freeze(["書法工具","製圖工具","繪畫工具"])}),
 Object.freeze({id:"jewelcrafting",name:"珠寶加工",en:"Jewelcrafting",tools:Object.freeze(["玻璃匠工具","珠寶匠工具"])}),
 Object.freeze({id:"leatherworking",name:"製皮",en:"Leatherworking",tools:Object.freeze(["鞋匠工具","皮匠工具"])}),
 Object.freeze({id:"tailoring",name:"裁縫",en:"Tailoring",tools:Object.freeze(["織工工具"])}),
]);
const wowProfessionTiers=Object.freeze({2:Object.freeze({name:"學徒",en:"Apprentice",rarity:"common"}),3:Object.freeze({name:"熟練",en:"Journeyman",rarity:"uncommon"}),4:Object.freeze({name:"專家",en:"Expert",rarity:"rare"}),5:Object.freeze({name:"工匠",en:"Artisan",rarity:"very rare"}),6:Object.freeze({name:"大師",en:"Master",rarity:"legendary"})});
const wowProfessionPaths=Object.freeze([
 Object.freeze({item:"perfume-of-bewitching|xdmg",profession:"alchemy",bonus:2}),
 Object.freeze({item:"alchemy-jug|xdmg",profession:"alchemy",bonus:3}),
 Object.freeze({item:"dust-of-disappearance|xdmg",profession:"alchemy",bonus:3}),
 Object.freeze({item:"dust-of-dryness|xdmg",profession:"alchemy",bonus:3}),
 Object.freeze({item:"keoghtom-s-ointment|xdmg",profession:"alchemy",bonus:3}),
 Object.freeze({item:"sovereign-glue|xdmg",profession:"alchemy",bonus:6}),
 Object.freeze({item:"universal-solvent|xdmg",profession:"alchemy",bonus:6}),
 Object.freeze({item:"dark-shard-amulet|xdmg",profession:"blacksmithing",bonus:2}),
 Object.freeze({item:"dread-helm|xdmg",profession:"blacksmithing",bonus:2}),
 Object.freeze({item:"figurine-of-wondrous-power-silver-raven|xdmg",profession:"blacksmithing",bonus:3}),
 Object.freeze({item:"gauntlets-of-ogre-power|xdmg",profession:"blacksmithing",bonus:3}),
 Object.freeze({item:"helm-of-comprehending-languages|xdmg",profession:"blacksmithing",bonus:3}),
 Object.freeze({item:"helm-of-telepathy|xdmg",profession:"blacksmithing",bonus:3}),
 Object.freeze({item:"sending-stones|xdmg",profession:"blacksmithing",bonus:3}),
 Object.freeze({item:"stone-of-good-luck|xdmg",profession:"blacksmithing",bonus:3}),
 Object.freeze({item:"belt-of-hill-giant-strength|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"bracers-of-defense|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"brazier-of-commanding-fire-elementals|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"dimensional-shackles|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"figurine-of-wondrous-power-bronze-griffon|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"figurine-of-wondrous-power-golden-lions|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"figurine-of-wondrous-power-marble-elephant|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"helm-of-teleportation|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"horseshoes-of-speed|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"iron-bands-of-bilarro|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"stone-of-controlling-earth-elementals|xdmg",profession:"blacksmithing",bonus:4}),
 Object.freeze({item:"belt-of-fire-giant-strength|xdmg",profession:"blacksmithing",bonus:5}),
 Object.freeze({item:"belt-of-frost-giant-strength|xdmg",profession:"blacksmithing",bonus:5}),
 Object.freeze({item:"belt-of-stone-giant-strength|xdmg",profession:"blacksmithing",bonus:5}),
 Object.freeze({item:"helm-of-brilliance|xdmg",profession:"blacksmithing",bonus:5}),
 Object.freeze({item:"horseshoes-of-a-zephyr|xdmg",profession:"blacksmithing",bonus:5}),
 Object.freeze({item:"belt-of-cloud-giant-strength|xdmg",profession:"blacksmithing",bonus:6}),
 Object.freeze({item:"belt-of-storm-giant-strength|xdmg",profession:"blacksmithing",bonus:6}),
 Object.freeze({item:"iron-flask|xdmg",profession:"blacksmithing",bonus:6}),
 Object.freeze({item:"bead-of-nourishment|xdmg",profession:"cooking",bonus:2}),
 Object.freeze({item:"bead-of-refreshment|xdmg",profession:"cooking",bonus:2}),
 Object.freeze({item:"heward-s-handy-spice-pouch|xdmg",profession:"cooking",bonus:2}),
 Object.freeze({item:"tankard-of-sobriety|xdmg",profession:"cooking",bonus:2}),
 Object.freeze({item:"charlatan-s-die|xdmg",profession:"enchanting",bonus:2}),
 Object.freeze({item:"pot-of-awakening|xdmg",profession:"enchanting",bonus:2}),
 Object.freeze({item:"broom-of-flying|xdmg",profession:"enchanting",bonus:3}),
 Object.freeze({item:"decanter-of-endless-water|xdmg",profession:"enchanting",bonus:3}),
 Object.freeze({item:"pipes-of-haunting|xdmg",profession:"enchanting",bonus:3}),
 Object.freeze({item:"pipes-of-the-sewers|xdmg",profession:"enchanting",bonus:3}),
 Object.freeze({item:"bowl-of-commanding-water-elementals|xdmg",profession:"enchanting",bonus:4}),
 Object.freeze({item:"figurine-of-wondrous-power-ebony-fly|xdmg",profession:"enchanting",bonus:4}),
 Object.freeze({item:"clockwork-amulet|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"ear-horn-of-hearing|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"ersatz-eye|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"horn-of-silent-alarm|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"instrument-of-illusions|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"instrument-of-scribing|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"lock-of-trickery|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"mystery-key|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"orb-of-direction|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"orb-of-time|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"pipe-of-smoke-monsters|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"pole-of-angling|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"pole-of-collapsing|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"prosthetic-limb|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"rival-coin|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"veteran-s-cane|xdmg",profession:"engineering",bonus:2}),
 Object.freeze({item:"baba-yaga-s-dancing-broom|xdmg",profession:"engineering",bonus:3}),
 Object.freeze({item:"driftglobe|xdmg",profession:"engineering",bonus:3}),
 Object.freeze({item:"eversmoking-bottle|xdmg",profession:"engineering",bonus:3}),
 Object.freeze({item:"goggles-of-night|xdmg",profession:"engineering",bonus:3}),
 Object.freeze({item:"lantern-of-revealing|xdmg",profession:"engineering",bonus:3}),
 Object.freeze({item:"wind-fan|xdmg",profession:"engineering",bonus:3}),
 Object.freeze({item:"chime-of-opening|xdmg",profession:"engineering",bonus:4}),
 Object.freeze({item:"cube-of-summoning|xdmg",profession:"engineering",bonus:4}),
 Object.freeze({item:"daern-s-instant-fortress|xdmg",profession:"engineering",bonus:4}),
 Object.freeze({item:"horn-of-blasting|xdmg",profession:"engineering",bonus:4}),
 Object.freeze({item:"horn-of-valhalla-brass|xdmg",profession:"engineering",bonus:4}),
 Object.freeze({item:"horn-of-valhalla-silver|xdmg",profession:"engineering",bonus:4}),
 Object.freeze({item:"portable-hole|xdmg",profession:"engineering",bonus:4}),
 Object.freeze({item:"cauldron-of-rebirth|xdmg",profession:"engineering",bonus:5}),
 Object.freeze({item:"horn-of-valhalla-bronze|xdmg",profession:"engineering",bonus:5}),
 Object.freeze({item:"apparatus-of-kwalish|xdmg",profession:"engineering",bonus:6}),
 Object.freeze({item:"cubic-gate|xdmg",profession:"engineering",bonus:6}),
 Object.freeze({item:"horn-of-valhalla-iron|xdmg",profession:"engineering",bonus:6}),
 Object.freeze({item:"sphere-of-annihilation|xdmg",profession:"engineering",bonus:6}),
 Object.freeze({item:"talisman-of-the-sphere|xdmg",profession:"engineering",bonus:6}),
 Object.freeze({item:"well-of-many-worlds|xdmg",profession:"engineering",bonus:6}),
 Object.freeze({item:"enduring-spellbook|xdmg",profession:"inscription",bonus:2}),
 Object.freeze({item:"deck-of-illusions|xdmg",profession:"inscription",bonus:3}),
 Object.freeze({item:"manual-of-bodily-health|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"manual-of-gainful-exercise|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"manual-of-quickness-of-action|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"nolzur-s-marvelous-pigments|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"spirit-board|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"tome-of-clear-thought|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"tome-of-leadership-and-influence|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"tome-of-understanding|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"manual-of-clay-golems|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"manual-of-flesh-golems|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"manual-of-iron-golems|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"manual-of-stone-golems|xdmg",profession:"inscription",bonus:5}),
 Object.freeze({item:"tome-of-the-stilled-tongue|xdmg",profession:"inscription",bonus:6}),
 Object.freeze({item:"ruby-of-the-war-mage|xdmg",profession:"jewelcrafting",bonus:2}),
 Object.freeze({item:"amulet-of-proof-against-detection-and-location|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"brooch-of-shielding|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"circlet-of-blasting|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"eyes-of-charming|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"eyes-of-minute-seeing|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"gem-of-brightness|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"headband-of-intellect|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"medallion-of-thoughts|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"necklace-of-adaptation|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"pearl-of-power|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"periapt-of-health|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"periapt-of-wound-closure|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"elemental-gem-blue-sapphire|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"elemental-gem-emerald|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"elemental-gem-red-corundum|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"elemental-gem-yellow-diamond|xdmg",profession:"jewelcrafting",bonus:3}),
 Object.freeze({item:"amulet-of-health|xdmg",profession:"jewelcrafting",bonus:4}),
 Object.freeze({item:"bead-of-force|xdmg",profession:"jewelcrafting",bonus:4}),
 Object.freeze({item:"censer-of-controlling-air-elementals|xdmg",profession:"jewelcrafting",bonus:4}),
 Object.freeze({item:"cube-of-force|xdmg",profession:"jewelcrafting",bonus:4}),
 Object.freeze({item:"gem-of-seeing|xdmg",profession:"jewelcrafting",bonus:4}),
 Object.freeze({item:"necklace-of-fireballs|xdmg",profession:"jewelcrafting",bonus:4}),
 Object.freeze({item:"necklace-of-prayer-beads|xdmg",profession:"jewelcrafting",bonus:4}),
 Object.freeze({item:"periapt-of-proof-against-poison|xdmg",profession:"jewelcrafting",bonus:4}),
 Object.freeze({item:"amulet-of-the-planes|xdmg",profession:"jewelcrafting",bonus:5}),
 Object.freeze({item:"mirror-of-life-trapping|xdmg",profession:"jewelcrafting",bonus:5}),
 Object.freeze({item:"crystal-ball-of-telepathy|xdmg",profession:"jewelcrafting",bonus:5,note:"WoW 原書列於工匠級（+5，對應極珍稀）；官方稀有度為傳奇，物品稀有度以官方為準，僅製作階級依原書。"}),
 Object.freeze({item:"crystal-ball-of-mind-reading|xdmg",profession:"jewelcrafting",bonus:6}),
 Object.freeze({item:"crystal-ball-of-true-seeing|xdmg",profession:"jewelcrafting",bonus:6}),
 Object.freeze({item:"scarab-of-protection|xdmg",profession:"jewelcrafting",bonus:6}),
 Object.freeze({item:"boots-of-false-tracks|xdmg",profession:"leatherworking",bonus:2}),
 Object.freeze({item:"boots-of-elvenkind|xdmg",profession:"leatherworking",bonus:3}),
 Object.freeze({item:"boots-of-striding-and-springing|xdmg",profession:"leatherworking",bonus:3}),
 Object.freeze({item:"boots-of-the-winterlands|xdmg",profession:"leatherworking",bonus:3}),
 Object.freeze({item:"bracers-of-archery|xdmg",profession:"leatherworking",bonus:3}),
 Object.freeze({item:"quiver-of-ehlonna|xdmg",profession:"leatherworking",bonus:3}),
 Object.freeze({item:"saddle-of-the-cavalier|xdmg",profession:"leatherworking",bonus:3}),
 Object.freeze({item:"winged-boots|xdmg",profession:"leatherworking",bonus:3}),
 Object.freeze({item:"heward-s-handy-haversack|xdmg",profession:"leatherworking",bonus:3,note:"WoW 原書列於熟練級（+3，對應非凡）；官方稀有度為珍稀，物品稀有度以官方為準，僅製作階級依原書。"}),
 Object.freeze({item:"boots-of-levitation|xdmg",profession:"leatherworking",bonus:4}),
 Object.freeze({item:"boots-of-speed|xdmg",profession:"leatherworking",bonus:4}),
 Object.freeze({item:"cloak-of-billowing|xdmg",profession:"tailoring",bonus:2}),
 Object.freeze({item:"cloak-of-many-fashions|xdmg",profession:"tailoring",bonus:2}),
 Object.freeze({item:"clothes-of-mending|xdmg",profession:"tailoring",bonus:2}),
 Object.freeze({item:"hat-of-vermin|xdmg",profession:"tailoring",bonus:2}),
 Object.freeze({item:"hat-of-wizardry|xdmg",profession:"tailoring",bonus:2}),
 Object.freeze({item:"rope-of-mending|xdmg",profession:"tailoring",bonus:2}),
 Object.freeze({item:"talking-doll|xdmg",profession:"tailoring",bonus:2}),
 Object.freeze({item:"bag-of-holding|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"cap-of-water-breathing|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"cloak-of-elvenkind|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"cloak-of-protection|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"cloak-of-the-manta-ray|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"gloves-of-missile-snaring|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"gloves-of-swimming-and-climbing|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"gloves-of-thievery|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"hat-of-disguise|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"nature-s-mantle|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"robe-of-useful-items|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"rope-of-climbing|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"slippers-of-spider-climbing|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"1-wraps-of-unarmed-power|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"bag-of-tricks-gray|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"bag-of-tricks-rust|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"bag-of-tricks-tan|xdmg",profession:"tailoring",bonus:3}),
 Object.freeze({item:"bag-of-beans|xdmg",profession:"tailoring",bonus:4}),
 Object.freeze({item:"cape-of-the-mountebank|xdmg",profession:"tailoring",bonus:4}),
 Object.freeze({item:"cloak-of-displacement|xdmg",profession:"tailoring",bonus:4}),
 Object.freeze({item:"cloak-of-the-bat|xdmg",profession:"tailoring",bonus:4}),
 Object.freeze({item:"mantle-of-spell-resistance|xdmg",profession:"tailoring",bonus:4}),
 Object.freeze({item:"robe-of-eyes|xdmg",profession:"tailoring",bonus:4}),
 Object.freeze({item:"rope-of-entanglement|xdmg",profession:"tailoring",bonus:4}),
 Object.freeze({item:"wings-of-flying|xdmg",profession:"tailoring",bonus:4}),
 Object.freeze({item:"2-wraps-of-unarmed-power|xdmg",profession:"tailoring",bonus:4}),
 Object.freeze({item:"cloak-of-arachnida|xdmg",profession:"tailoring",bonus:5}),
 Object.freeze({item:"hat-of-many-spells|xdmg",profession:"tailoring",bonus:5}),
 Object.freeze({item:"robe-of-scintillating-colors|xdmg",profession:"tailoring",bonus:5}),
 Object.freeze({item:"robe-of-stars|xdmg",profession:"tailoring",bonus:5}),
 Object.freeze({item:"3-wraps-of-unarmed-power|xdmg",profession:"tailoring",bonus:5}),
 Object.freeze({item:"carpet-of-flying-3-ft-5-ft|xdmg",profession:"tailoring",bonus:5}),
 Object.freeze({item:"carpet-of-flying-4-ft-6-ft|xdmg",profession:"tailoring",bonus:5}),
 Object.freeze({item:"carpet-of-flying-5-ft-7-ft|xdmg",profession:"tailoring",bonus:5}),
 Object.freeze({item:"carpet-of-flying-6-ft-9-ft|xdmg",profession:"tailoring",bonus:5}),
 Object.freeze({item:"cloak-of-invisibility|xdmg",profession:"tailoring",bonus:6}),
 Object.freeze({item:"robe-of-the-archmagi|xdmg",profession:"tailoring",bonus:6}),
]);
const wowProfessionCategories=Object.freeze([
 Object.freeze({profession:"alchemy",bonus:2,label:"普通藥水類"}),
 Object.freeze({profession:"alchemy",bonus:3,label:"非凡藥水類"}),
 Object.freeze({profession:"alchemy",bonus:4,label:"珍稀藥水類"}),
 Object.freeze({profession:"alchemy",bonus:5,label:"極珍稀藥水類"}),
 Object.freeze({profession:"alchemy",bonus:6,label:"傳奇藥水類"}),
 Object.freeze({profession:"blacksmithing",bonus:2,label:"普通魔法彈藥、防具與武器（金屬與石材類別）"}),
 Object.freeze({profession:"blacksmithing",bonus:3,label:"非凡魔法彈藥、防具與武器（金屬與石材類別）"}),
 Object.freeze({profession:"blacksmithing",bonus:4,label:"珍稀魔法彈藥、防具與武器（金屬與石材類別）"}),
 Object.freeze({profession:"blacksmithing",bonus:5,label:"極珍稀魔法彈藥、防具與武器（金屬與石材類別）"}),
 Object.freeze({profession:"blacksmithing",bonus:6,label:"傳奇魔法彈藥、防具與武器（金屬與石材類別）"}),
 Object.freeze({profession:"enchanting",bonus:2,label:"普通魔法彈藥（木製類別）"}),
 Object.freeze({profession:"enchanting",bonus:2,label:"普通魔杖類"}),
 Object.freeze({profession:"enchanting",bonus:3,label:"非凡魔法彈藥與武器"}),
 Object.freeze({profession:"enchanting",bonus:3,label:"非凡法器與魔杖類"}),
 Object.freeze({profession:"enchanting",bonus:3,label:"非凡附魔防具／法杖／武器"}),
 Object.freeze({profession:"enchanting",bonus:4,label:"珍稀魔法彈藥與武器"}),
 Object.freeze({profession:"enchanting",bonus:4,label:"珍稀法器與魔杖類"}),
 Object.freeze({profession:"enchanting",bonus:4,label:"珍稀附魔防具／法杖／武器"}),
 Object.freeze({profession:"enchanting",bonus:5,label:"極珍稀魔法彈藥與武器"}),
 Object.freeze({profession:"enchanting",bonus:5,label:"極珍稀法器與魔杖類"}),
 Object.freeze({profession:"enchanting",bonus:5,label:"極珍稀附魔防具／法杖／武器"}),
 Object.freeze({profession:"enchanting",bonus:6,label:"傳奇魔法彈藥與武器"}),
 Object.freeze({profession:"enchanting",bonus:6,label:"傳奇法器與魔杖類"}),
 Object.freeze({profession:"enchanting",bonus:6,label:"傳奇附魔防具／法杖／武器"}),
 Object.freeze({profession:"engineering",bonus:3,label:"非凡魔法火槍與手槍"}),
 Object.freeze({profession:"engineering",bonus:4,label:"珍稀魔法火槍與手槍"}),
 Object.freeze({profession:"engineering",bonus:5,label:"極珍稀魔法火槍與手槍"}),
 Object.freeze({profession:"engineering",bonus:6,label:"傳奇魔法火槍與手槍"}),
 Object.freeze({profession:"inscription",bonus:2,label:"普通卷軸與法杖類"}),
 Object.freeze({profession:"inscription",bonus:3,label:"非凡卷軸與法杖類"}),
 Object.freeze({profession:"inscription",bonus:4,label:"珍稀卷軸與法杖類"}),
 Object.freeze({profession:"inscription",bonus:5,label:"極珍稀卷軸與法杖類"}),
 Object.freeze({profession:"inscription",bonus:6,label:"傳奇卷軸與法杖類"}),
 Object.freeze({profession:"jewelcrafting",bonus:3,label:"非凡魔法戒指類"}),
 Object.freeze({profession:"jewelcrafting",bonus:3,label:"非凡夸爾羽符類"}),
 Object.freeze({profession:"jewelcrafting",bonus:4,label:"珍稀魔法戒指類"}),
 Object.freeze({profession:"jewelcrafting",bonus:4,label:"珍稀夸爾羽符類"}),
 Object.freeze({profession:"jewelcrafting",bonus:4,label:"珍稀神奇雕像類"}),
 Object.freeze({profession:"jewelcrafting",bonus:4,label:"珍稀艾恩石類"}),
 Object.freeze({profession:"jewelcrafting",bonus:5,label:"極珍稀魔法戒指類"}),
 Object.freeze({profession:"jewelcrafting",bonus:5,label:"極珍稀神奇雕像類"}),
 Object.freeze({profession:"jewelcrafting",bonus:5,label:"極珍稀艾恩石類"}),
 Object.freeze({profession:"jewelcrafting",bonus:6,label:"傳奇魔法戒指類"}),
 Object.freeze({profession:"jewelcrafting",bonus:6,label:"傳奇艾恩石類"}),
 Object.freeze({profession:"leatherworking",bonus:2,label:"普通魔法皮製防具與武器"}),
 Object.freeze({profession:"leatherworking",bonus:3,label:"非凡魔法皮製防具與武器"}),
 Object.freeze({profession:"leatherworking",bonus:4,label:"珍稀魔法皮製防具與武器"}),
 Object.freeze({profession:"leatherworking",bonus:5,label:"極珍稀魔法皮製防具與武器"}),
 Object.freeze({profession:"leatherworking",bonus:6,label:"傳奇魔法皮製防具與武器"}),
 Object.freeze({profession:"tailoring",bonus:2,label:"普通魔法襯墊護甲"}),
 Object.freeze({profession:"tailoring",bonus:3,label:"非凡魔法襯墊護甲"}),
 Object.freeze({profession:"tailoring",bonus:4,label:"珍稀魔法襯墊護甲"}),
 Object.freeze({profession:"tailoring",bonus:5,label:"極珍稀魔法襯墊護甲"}),
 Object.freeze({profession:"tailoring",bonus:6,label:"傳奇魔法襯墊護甲"}),
]);
const wowProfessionMundaneRecipes=Object.freeze({
 alchemy:Object.freeze(["srd52.acid","srd52.alchemists-fire","srd52.component-pouch","srd52.paper","srd52.perfume"]),
 blacksmithing:Object.freeze(["srd52.ball-bearings","srd52.block-and-tackle","srd52.bucket","srd52.caltrops","srd52.chain","srd52.crowbar","srd52.grappling-hook","srd52.iron-pot","srd52.iron-spikes"]),
 enchanting:Object.freeze(["srd52.barrel","srd52.chest","srd52.ink-pen","srd52.jug","srd52.ladder","srd52.lamp","srd52.pole","srd52.portable-ram"]),
 engineering:Object.freeze(["srd52.bell","srd52.bullseye-lantern","srd52.flask","srd52.hooded-lantern","srd52.hunting-trap","srd52.lock","srd52.manacles","srd52.mirror","srd52.shovel","srd52.signal-whistle","srd52.tinderbox"]),
 inscription:Object.freeze(["srd52.ink","srd52.map"]),
 jewelcrafting:Object.freeze(["srd52.glass-bottle","srd52.magnifying-glass","srd52.spyglass","srd52.vial"]),
 leatherworking:Object.freeze(["srd52.whip","srd52.hide-armor","srd52.leather-armor","srd52.studded-leather-armor","srd52.backpack","srd52.climbers-kit","srd52.crossbow-bolt-case","srd52.map-scroll-case","srd52.parchment","srd52.pouch","srd52.quiver","srd52.waterskin"]),
 tailoring:Object.freeze(["srd52.padded-armor","srd52.basket","srd52.bedroll","srd52.blanket","srd52.fine-clothes","srd52.net","srd52.robe","srd52.rope","srd52.string","srd52.tent","srd52.travelers-clothes"]),
});
function wowProfessionPathFor(itemId){if(!itemId)return null;return wowProfessionPaths.find(p=>p.item===itemId)||null}
function wowProfessionPathText(itemId){const p=wowProfessionPathFor(itemId);if(!p)return "";const prof=wowProfessions.find(x=>x.id===p.profession),tier=wowProfessionTiers[p.bonus];if(!prof||!tier)return "";return "WoW 專業製作路徑："+prof.name+"・"+tier.name+"級（熟練加值 +"+p.bonus+"）｜來源："+wowProfessionSourceLabel+(p.note?"｜"+p.note:"")}

/* Local collection records are part of the existing character gear, never a
 * second storage key. Inputs are restricted to the reviewed catalog subset. */
const professionTrialMaterials=Object.freeze([
 Object.freeze({id:"classic-wow.item.2447",name:"寧神花",category:"草藥",rarity:"common",status:"GM_OPT_IN_TRIAL_ONLY",mode:"trial",sourceLabel:"房規試玩（DM 核准）",acquisition:"由 DM 確認取得"}),
 Object.freeze({id:"classic-wow.item.765",name:"銀葉草",category:"草藥",rarity:"common",status:"GM_OPT_IN_TRIAL_ONLY",mode:"trial",sourceLabel:"房規試玩（DM 核准）",acquisition:"由 DM 確認取得"}),
 Object.freeze({id:"classic-wow.item.3371",name:"空玻璃瓶",category:"加工材料",rarity:null,status:"GM_OPT_IN_TRIAL_ONLY",mode:"trial",sourceLabel:"房規試玩（DM 核准）",acquisition:"由 DM 確認合格空瓶"})
]);
const professionTrialRecipes=Object.freeze([
 Object.freeze({id:"kcg107.alchemy.potion.potion-of-healing",name:"治療藥水",profession:"alchemy",rarity:"common",status:"GM_OPT_IN_TRIAL_ONLY",mode:"trial",sourceLabel:"房規試玩（DM 核准）",hours:2,output:Object.freeze({kind:"magic",id:"potion-of-healing|xdmg",name:"治療藥水",quantity:1}),effect:"恢復 2d4＋2 點生命值",tools:Object.freeze(["鍊金工具","草藥工具"]),ingredients:Object.freeze([Object.freeze({id:"classic-wow.item.2447",quantity:2}),Object.freeze({id:"classic-wow.item.765",quantity:1}),Object.freeze({id:"classic-wow.item.3371",quantity:1})])})
]);
// Canonical catalog: every craft helper below resolves against these lists,
// never against a single mode's subset.

/* House recipe catalog (mass expansion 2026-12-20): original house recipes
 * under DM approval. Magic outputs reuse existing catalog IDs; mundane and
 * food outputs enter the custom inventory. Effects are concise summaries;
 * house-only effects are marked 房規 in the text. */
const houseMat=(id,name,category,rarity,region,monster)=>Object.freeze({id:"house.mat."+id,name,category,rarity,status:"GM_OPT_IN_TRIAL_ONLY",mode:"trial",sourceLabel:"房規（DM 核准）",acquisition:"取得方式、數量與檢定由 DM 裁定。",region,...(monster?{monster}:{})});
const professionHouseMaterials=Object.freeze([
 houseMat("moonmoss","月光苔","草藥","common","幽暗森林、潮濕林地、沼澤林緣"),houseMat("marigold","金盞花","草藥","common","草地、村落藥圃"),houseMat("wormwood","苦艾葉","草藥","common","山坡、乾燥草地"),houseMat("wildberry","野莓","草藥","common","森林邊緣、灌木叢"),houseMat("mint","薄荷葉","草藥","common","河岸、藥圃"),
 houseMat("emberpepper","赤焰椒","草藥","uncommon","火山丘陵、溫暖地區"),houseMat("frostgrass","霜結草","草藥","uncommon","雪地、高山"),houseMat("starflower","星輝花","草藥","uncommon","偏遠高地、星光林間"),houseMat("shadowshroom","影霧菇","草藥","uncommon","陰暗洞穴、幽暗地域"),houseMat("dragonorchid","龍息蘭","草藥","uncommon","龍巢周圍、魔力濃郁山谷"),
 houseMat("phoenixgrass","鳳凰羽草","草藥","rare","火山遺跡、元素火域"),houseMat("dreamlotus","夢境蓮","草藥","rare","夢境魔力池沼、妖精荒野"),houseMat("bloodginseng","血玉參","草藥","rare","古老森林、受魔力侵染土壤"),
 houseMat("copper-ore","銅礦石","礦石","common","丘陵礦脈、銅礦場"),houseMat("iron-ore","鐵礦石","礦石","common","山脈、鐵礦場"),houseMat("coal","煤炭","礦石","common","礦坑、沉積岩層"),houseMat("quartz","石英晶簇","礦石","common","洞穴、石英礦脈、岩漠露頭"),
 houseMat("silver-ore","銀礦石","礦石","uncommon","深山銀礦脈"),houseMat("obsidian","黑曜石","礦石","uncommon","火山、熔岩冷卻區"),houseMat("mithral-ore","秘銀礦石","礦石","uncommon","深層礦坑、秘銀礦脈"),
 houseMat("adamantine-ore","精金礦石","礦石","rare","深層礦坑、稀有礦脈"),houseMat("stargold","星辰金","礦石","rare","隕石坑、魔法遺跡"),houseMat("dragoncrystal","龍晶","礦石","rare","龍巢晶簇、魔力晶洞"),
 houseMat("sulfur","硫磺粉","鍊金試劑","common","火山地熱區、鍊金材料商"),houseMat("saltcrystal","鹽晶","鍊金試劑","common","鹽礦、鹽湖、海岸鹽田、鹽漠、材料商"),houseMat("resin","樹脂","鍊金試劑","common","松林、木材加工坊"),houseMat("wax","蠟塊","鍊金試劑","common","蜂場、蠟燭工坊"),houseMat("charcoal","炭粉","鍊金試劑","common","林地營火、木炭工坊"),houseMat("oil","油脂","鍊金試劑","common","榨油工坊、食品商"),
 houseMat("arcanecrystal","奧術水晶","附魔素材","uncommon","魔法遺跡、晶洞、材料商"),houseMat("arcanedust","奧術塵","附魔素材","uncommon","附魔工坊、魔法遺跡","魔法造物（如魔像、石化鐵牛、稻草人）失效後經 DM 確認可保存的附魔殘質"),houseMat("quicksilver","水銀滴","鍊金試劑","uncommon","礦區、鍊金材料商"),houseMat("moonsilver-thread","月銀絲","附魔素材","uncommon","附魔工坊、精靈商人"),
 houseMat("magic-essence","魔法精華","附魔素材","rare","魔法遺跡、附魔工坊","魔法生物遺留精華（如元素生物）"),houseMat("fire-core","元素火核","附魔素材","rare","火山、元素火域","火元素、火矮人等實際留存的火魔力殘質（DM 核准，不保證核心）"),houseMat("ice-core","元素冰核","附魔素材","rare","冰洞、元素寒冷地帶","冰元素型生物（如冰魔蝠）"),houseMat("storm-core","元素雷核","附魔素材","rare","風暴高地、元素氣域","氣元素"),houseMat("runestone","符文石","附魔素材","rare","古代遺跡、符文工坊"),
 houseMat("hardwood","硬木原木","木材皮革","common","森林、伐木場","活化樹、樹人自然脫落或贈與木料；枯樹怪安全失活且經 DM 核准的合格木材；樹精自願提供森林已有的安全脫落木材"),houseMat("thick-hide","厚皮革","木材皮革","common","獵場、製革工坊","熊、野豬等；駱駝、騾子、矮種馬、馱用馬、乘用馬、戰馬須為自然個體合法來源且經 DM 確認符合厚皮品質；礁鯊、尋獵鯊、巨鯊、鬣狗、巨獾、巨鼬僅限合法已有皮料且由 DM 核准製革品質"),houseMat("flax-thread","麻線","木材皮革","common","亞麻農地、紡織工坊"),houseMat("cloth","布料","木材皮革","common","村鎮布商、紡織工坊"),
 houseMat("ironwood","鐵木","木材皮革","uncommon","古老硬木林、稀有木材商"),houseMat("elven-silk","精靈絲線","木材皮革","uncommon","精靈聚落、特殊紡織工坊"),houseMat("beast-hide","魔獸皮革","木材皮革","uncommon","荒野、魔獸棲地","梟熊等有適合皮革的魔獸"),
 houseMat("worldtree-branch","世界樹枝","木材皮革","rare","古老神木林、妖精荒野（自然掉落枝條）"),houseMat("starwood","星辰木","木材皮革","rare","受星光魔力影響的古老林地"),
 houseMat("game-meat","野味肉","食材","common","森林獵場、草原、肉商","鹿、野豬等可食用野獸"),houseMat("river-fish","河魚","食材","common","河流、湖泊、魚市","只有淡水棲息、確認可食用且未腐壞的食人魚等魚類（DM 核准）"),houseMat("flour","穀粉","食材","common","農村磨坊、穀物商"),houseMat("honey","蜂蜜","食材","common","蜂場、林地蜂巢"),houseMat("spices","香料包","食材","common","香料市場、農場"),houseMat("mushroom","蘑菇","食材","common","林地、洞穴、濕地、農場"),houseMat("nuts","堅果","食材","common","森林、果園"),houseMat("cheese","起司","食材","common","牧場、乳品商"),
 houseMat("spirit-fruit","靈果","食材","uncommon","妖精荒野、魔法果園"),houseMat("snow-trout","雪山鱒","食材","uncommon","雪山溪流、冷水湖"),houseMat("truffle","松露","食材","uncommon","林地樹根、菇類商"),
 houseMat("golden-honey","黃金蜂蜜","食材","rare","魔法花田、特殊蜂場"),houseMat("starfruit","星輝果","食材","rare","魔力果園、妖精荒野"),
 // 怪物及地區素材擴充：可用性、品質與取得方式由 DM 裁定。
 houseMat("spider-silk","巨蛛絲","木材皮革","uncommon","森林、洞穴、蜘蛛巢穴","巨蜘蛛、巨狼蛛、相位蜘蛛、伊特怪、蛛化卓爾巢穴中可保存的自然蛛網"),
 houseMat("venom-gland","毒腺素材","魔物素材","uncommon","毒蛇棲地、沼澤、森林、沙漠、洞穴","毒蛇、巨毒蛇、巨蜈蚣、巨蠍、飛龍、巨狼蛛、巨蜘蛛、巨蟾、美杜莎、偽龍、恐座狼、普通蜘蛛（由 DM 確認可兼容的安全毒性樣本）"),
 houseMat("acid-residue","酸蝕殘質","鍊金試劑","uncommon","洞穴、沼澤、腐蝕性泥怪棲地","灰泥怪、凝膠方塊、赭果凍、黑布丁、掘地蟲、巨蟾（可保存胃酸殘質）、呋嚕自願提供且確認安全可保存的酸蝕殘質"),
 houseMat("chitin","魔物甲殼","魔物素材","uncommon","洞穴、荒野、沙漠、海岸","掘地蟲、巨蟹、巨火甲蟲、巨蠍、鯊蜥"),
 houseMat("water-essence","元素水精華","附魔素材","rare","水元素位面、河流、湖泊、海洋","水元素、水詭留下的魔法精華"),
 houseMat("coastal-kelp","潮汐海藻","草藥","common","海岸潮間帶、海洋淺灘、漁村市場"),
 houseMat("desert-crystal","乾燥砂晶","礦石","uncommon","沙漠、鹽漠、岩漠露頭"),
 houseMat("earth-essence","元素土精華","附魔素材","rare","土元素位面、山脈、礦坑、魔力遺跡","土元素、石鼎獸、石人留下的魔法精華"),
 houseMat("giant-feather","巨禽羽毛","魔物素材","uncommon","森林、草原、山脈、高地巢穴","巨鷹、巨禿鷲、鵬鳥自然脫落的羽毛；天馬、羽蛇、隱秘斯芬克斯、曉諭斯芬克斯、勇氣斯芬克斯、鳥妖僅限自願贈與的合格自然脫落羽毛，DM 核准"),
 houseMat("black-dragon-scale","黑龍鱗片","魔物素材","veryRare","龍巢、龍類棲地","黑龍自然脫落、贈與或由 DM 裁定取得的鱗片"),
 houseMat("blue-dragon-scale","藍龍鱗片","魔物素材","veryRare","龍巢、龍類棲地","藍龍自然脫落、贈與或由 DM 裁定取得的鱗片"),
 houseMat("brass-dragon-scale","黃銅龍鱗片","魔物素材","veryRare","龍巢、龍類棲地","黃銅龍自然脫落、贈與或由 DM 裁定取得的鱗片"),
 houseMat("bronze-dragon-scale","青銅龍鱗片","魔物素材","veryRare","龍巢、龍類棲地","青銅龍自然脫落、贈與或由 DM 裁定取得的鱗片"),
 houseMat("copper-dragon-scale","赤銅龍鱗片","魔物素材","veryRare","龍巢、龍類棲地","赤銅龍自然脫落、贈與或由 DM 裁定取得的鱗片"),
 houseMat("gold-dragon-scale","金龍鱗片","魔物素材","veryRare","龍巢、龍類棲地","金龍自然脫落、贈與或由 DM 裁定取得的鱗片"),
 houseMat("green-dragon-scale","綠龍鱗片","魔物素材","veryRare","龍巢、龍類棲地","綠龍自然脫落、贈與或由 DM 裁定取得的鱗片"),
 houseMat("red-dragon-scale","紅龍鱗片","魔物素材","veryRare","龍巢、龍類棲地","紅龍自然脫落、贈與或由 DM 裁定取得的鱗片"),
 houseMat("silver-dragon-scale","銀龍鱗片","魔物素材","veryRare","龍巢、龍類棲地","銀龍自然脫落、贈與或由 DM 裁定取得的鱗片"),
 houseMat("white-dragon-scale","白龍鱗片","魔物素材","veryRare","龍巢、龍類棲地","白龍自然脫落、贈與或由 DM 裁定取得的鱗片"),
 houseMat("spectral-essence","幽魂殘響","附魔素材","rare","幽靈出沒的遺跡、墓穴、以太位面","幽魂、幽影等留下的可保存魔法殘響（非必然）"),
 houseMat("mimic-adhesive","擬身怪黏質","鍊金試劑","rare","洞穴、廢棄倉庫、地城遺跡","擬身怪物件形態留下的黏質"),
 houseMat("fungal-spore","異菌孢粉","鍊金試劑","uncommon","幽暗地域洞穴、濕地、古老森林","尖叫菌、紫腐菌周圍的自然孢粉；蕈人自願提供或同意採集的非活性樣本（非食材）"),
 houseMat("remorhaz-heat","百足魔獸熱精華","附魔素材","rare","冰洞、高山、寒冷荒野","百足魔獸、青年百足魔獸留下的熱能殘響"),
 // Room-rule proposals grounded in SRD/XMM traits, not fixed monster drops.
 // https://www.dndbeyond.com/sources/dnd/br-2024/creature-stat-blocks
 // https://www.dndbeyond.com/monsters/5195146-nothic
 houseMat("troll-regeneration","巨魔再生組織","魔物素材","veryRare","荒野、沼澤、洞穴","巨魔或巨魔斷肢：先確認真正死亡，若仍有可保存且合格的樣本才由 DM 核准"),
 houseMat("cloaker-membrane","斗篷怪幻膜","魔物素材","rare","洞穴、幽暗地域","斗篷怪：已安全遺留的可加工薄膜或交易所得，幻象本身不是素材"),
 houseMat("nothic-eye-residue","諾斯怪眼部殘質","附魔素材","rare","洞穴、魔法遺跡","諾斯怪：僅 DM 核准的可保存眼部魔力殘質或合法交換所得")
]);
const houseRecipe=(id,name,profession,rarity,hours,tools,ingredients,effect,output)=>Object.freeze({id:"house.recipe."+id,name,profession,rarity,status:"GM_OPT_IN_TRIAL_ONLY",mode:"trial",sourceLabel:"房規（DM 核准）",hours,effect,tools:Object.freeze(tools),ingredients:Object.freeze(ingredients.map(([mid,quantity])=>Object.freeze({id:mid.startsWith("classic-")?mid:"house.mat."+mid,quantity}))),output:Object.freeze(output.startsWith("custom:")?{kind:"custom",name:output.slice(7),quantity:1,notes:effect}:{kind:"magic",id:output,name,quantity:1})});
const ALC=["鍊金工具","草藥工具"],SMI=["鐵匠工具"],ENC=["珠寶工工具"],CRA=["木工工具"],COO=["炊具"];
const professionHouseRecipes=Object.freeze([
 // 煉金
 houseRecipe("potion-climbing","攀爬藥水","alchemy","common",8,ALC,[["moonmoss",2],["resin",1],["classic-wow.item.3371",1]],"飲用後 1 小時攀爬速度等於步行速度","potion-of-climbing|xdmg"),
 houseRecipe("potion-comprehension","理解藥水","alchemy","common",8,ALC,[["mint",2],["saltcrystal",1],["classic-wow.item.3371",1]],"飲用後獲得通曉語言效果，持續 1 小時。","potion-of-comprehension|xdmg"),
 houseRecipe("styptic-powder","止血粉","alchemy","common",4,ALC,[["marigold",2],["charcoal",1]],"房規：以附贈動作撒在自己或相鄰生物傷口，恢復 1d4 點生命值；每包一次","custom:止血粉"),
 houseRecipe("focus-tonic","提神藥劑","alchemy","common",4,ALC,[["mint",1],["wildberry",2],["classic-wow.item.3371",1]],"房規：飲用後 1 小時，感知（察覺）檢定具有優勢；效果結束後力竭不增加","custom:提神藥劑"),
 houseRecipe("purify-drops","淨水藥劑","alchemy","common",4,ALC,[["saltcrystal",2],["charcoal",1],["classic-wow.item.3371",1]],"房規：倒入一加侖水中，淨化一般病菌與沉澱（魔法毒素與疾病不解除）","custom:淨水藥劑"),
 houseRecipe("smoke-bomb","煙霧彈","alchemy","common",4,ALC,[["charcoal",2],["sulfur",1],["cloth",1]],"房規：以動作投擲至 30 呎內一點，產生 10 呎半徑煙霧，持續 1 分鐘或強風吹散","custom:煙霧彈"),
 houseRecipe("potion-greater-healing","強效治療藥水","alchemy","uncommon",24,ALC,[["classic-wow.item.2447",4],["classic-wow.item.765",2],["marigold",2],["classic-wow.item.3371",1]],"以附贈動作飲用，恢復 4d4＋4 點生命值","potion-of-greater-healing|xdmg"),
 houseRecipe("potion-fire-breath","火息藥水","alchemy","uncommon",24,ALC,[["emberpepper",3],["sulfur",2],["classic-wow.item.3371",1]],"飲用後 1 小時內以附贈動作向 30 呎內一名目標噴火，敏捷豁免 DC13，失敗受 4d6 火焰傷害、成功減半；最多三次。","potion-of-fire-breath|xdmg"),
 houseRecipe("potion-growth","成長藥水","alchemy","uncommon",24,ALC,[["starflower",2],["resin",2],["classic-wow.item.3371",1]],"飲用後獲得變巨／縮小術的變巨效果，持續 10 分鐘，不需專注。","potion-of-growth|xdmg"),
 houseRecipe("potion-water-breathing","水下呼吸藥水","alchemy","uncommon",24,ALC,[["moonmoss",3],["saltcrystal",2],["classic-wow.item.3371",1]],"飲用後可在水下呼吸 24 小時。","potion-of-water-breathing|xdmg"),
 houseRecipe("potion-fire-resistance","抗火藥水","alchemy","uncommon",24,ALC,[["frostgrass",3],["emberpepper",1],["classic-wow.item.3371",1]],"飲用後 1 小時具有火焰傷害抗性","potion-of-fire-resistance|xdmg"),
 houseRecipe("potion-cold-resistance","抗寒藥水","alchemy","uncommon",24,ALC,[["emberpepper",3],["frostgrass",1],["classic-wow.item.3371",1]],"飲用後 1 小時具有寒冷傷害抗性","potion-of-cold-resistance|xdmg"),
 houseRecipe("potion-lightning-resistance","抗電藥水","alchemy","uncommon",24,ALC,[["quartz",3],["quicksilver",1],["classic-wow.item.3371",1]],"飲用後 1 小時具有閃電傷害抗性","potion-of-lightning-resistance|xdmg"),
 houseRecipe("potion-poison-resistance","抗毒藥水","alchemy","uncommon",24,ALC,[["wormwood",3],["marigold",2],["classic-wow.item.3371",1]],"飲用後 1 小時具有毒素傷害抗性","potion-of-poison-resistance|xdmg"),
 houseRecipe("potion-animal-friendship","動物友誼藥水","alchemy","uncommon",24,ALC,[["wildberry",4],["honey",1],["classic-wow.item.3371",1]],"飲用後可施放 3 環版本的化獸為友（豁免 DC 13）；依原法術處理","potion-of-animal-friendship|xdmg"),
 houseRecipe("philter-of-love","愛情靈藥","alchemy","uncommon",40,ALC,[["starflower",2],["honey",2],["classic-wow.item.3371",1]],"飲用者 1 小時內魅惑於飲用後第一眼看到的生物（若該生物屬於其可能受吸引的物種與性別）","philter-of-love|xdmg"),
 houseRecipe("oil-of-slipperiness","滑溜油","alchemy","uncommon",24,ALC,[["oil",3],["shadowshroom",2],["classic-wow.item.3371",1]],"塗抹需 10 分鐘；8 小時內等同對自己施放行動自如，或塗在 10 呎見方地面形成油膩術效果 8 小時","oil-of-slipperiness|xdmg"),
 houseRecipe("dust-of-disappearance","消失之塵","alchemy","uncommon",40,ALC,[["shadowshroom",3],["arcanedust",2]],"以動作撒出，自己與 10 呎內生物隱形 2d4 分鐘（攻擊或施法結束）","dust-of-disappearance|xdmg"),
 houseRecipe("potion-superior-healing","卓越治療藥水","alchemy","rare",80,ALC,[["bloodginseng",2],["classic-wow.item.2447",6],["starflower",3],["classic-wow.item.3371",1]],"以附贈動作飲用，恢復 8d4＋8 點生命值","potion-of-superior-healing|xdmg"),
 houseRecipe("elixir-of-health","健康靈藥","alchemy","rare",80,ALC,[["phoenixgrass",2],["marigold",4],["classic-wow.item.3371",1]],"飲用後治癒一種疾病，並移除目盲、耳聾、麻痺或中毒狀態","elixir-of-health|xdmg"),
 houseRecipe("potion-invisibility","隱形藥水","alchemy","rare",80,ALC,[["shadowshroom",4],["moonmoss",3],["classic-wow.item.3371",1]],"飲用後隱形 1 小時（攻擊或施法結束）","potion-of-invisibility|xdmg"),
 houseRecipe("potion-heroism","英雄氣概藥水","alchemy","rare",80,ALC,[["dragonorchid",3],["bloodginseng",1],["classic-wow.item.3371",1]],"飲用後 1 小時獲得 10 點臨時生命值，且不畏懼","potion-of-heroism|xdmg"),
 houseRecipe("potion-gaseous-form","氣化形態藥水","alchemy","rare",80,ALC,[["shadowshroom",3],["starflower",3],["classic-wow.item.3371",1]],"飲用後 1 小時等同氣化形態法術效果（無需專注）","potion-of-gaseous-form|xdmg"),
 houseRecipe("potion-clairvoyance","千里眼藥水","alchemy","rare",80,ALC,[["dreamlotus",2],["quartz",3],["classic-wow.item.3371",1]],"飲用後等同千里眼法術效果（無需專注）","potion-of-clairvoyance|xdmg"),
 houseRecipe("potion-mind-reading","讀心藥水","alchemy","rare",80,ALC,[["dreamlotus",3],["shadowshroom",2],["classic-wow.item.3371",1]],"飲用後等同偵測思想法術效果（豁免 DC 13，無需專注）","potion-of-mind-reading|xdmg"),
 houseRecipe("potion-hill-giant","丘陵巨人力量藥水","alchemy","uncommon",40,ALC,[["dragonorchid",2],["bloodginseng",1],["classic-wow.item.3371",1]],"飲用後 1 小時力量變為 21（原本更高則不變）","potion-of-hill-giant-strength|xdmg"),
 houseRecipe("potion-supreme-healing","至尊治療藥水","alchemy","veryRare",240,ALC,[["phoenixgrass",4],["bloodginseng",3],["starflower",4],["classic-wow.item.3371",1]],"以附贈動作飲用，恢復 10d4＋20 點生命值","potion-of-supreme-healing|xdmg"),
 houseRecipe("potion-flying","飛行藥水","alchemy","veryRare",240,ALC,[["starflower",5],["storm-core",1],["classic-wow.item.3371",1]],"飲用後 1 小時獲得等於步行速度的飛行速度並可懸停","potion-of-flying|xdmg"),
 houseRecipe("potion-speed","速度藥水","alchemy","veryRare",240,ALC,[["storm-core",1],["emberpepper",4],["classic-wow.item.3371",1]],"飲用後 1 分鐘等同加速術效果（無需專注）","potion-of-speed|xdmg"),
 houseRecipe("oil-of-sharpness","鋒利油","alchemy","veryRare",240,ALC,[["adamantine-ore",2],["oil",3],["classic-wow.item.3371",1]],"塗抹一把武器或 5 發彈藥需 1 分鐘；1 小時內該武器或彈藥攻擊與傷害具有 +3 加值","oil-of-sharpness|xdmg"),
 // 鍛造
 houseRecipe("iron-nails","鐵釘組","smithing","common",4,SMI,[["iron-ore",2],["coal",1]],"房規：一組 50 支鐵釘，可用於修繕與簡易固定","custom:鐵釘組"),
 houseRecipe("horseshoes","馬蹄鐵","smithing","common",8,SMI,[["iron-ore",4],["coal",2]],"房規：一套四只馬蹄鐵，須由熟練者為坐騎釘上","custom:馬蹄鐵"),
 houseRecipe("iron-pot","鐵鍋","smithing","common",8,SMI,[["iron-ore",3],["coal",2]],"房規：堅固鐵鍋，可供炊具使用","custom:鐵鍋"),
 houseRecipe("chain","鐵鍊（10 呎）","smithing","common",8,SMI,[["iron-ore",4],["coal",1]],"房規：10 呎鐵鍊，可束縛或固定物品（力量 DC 由 DM 裁定）","custom:鐵鍊（10 呎）"),
 houseRecipe("hunting-trap","狩獵陷阱","smithing","common",8,SMI,[["iron-ore",3],["hardwood",1]],"房規：設置後生物踩中須通過敏捷豁免（DC 由 DM 裁定），失敗受 1d4 穿刺傷害且速度變為 0，直到脫困","custom:狩獵陷阱"),
 houseRecipe("shield-mundane","盾牌","smithing","common",16,SMI,[["iron-ore",3],["hardwood",2],["coal",2]],"房規：普通盾牌，裝備時 AC +2（與其他盾牌不疊加）","custom:盾牌"),
 houseRecipe("longsword-mundane","長劍","smithing","common",16,SMI,[["iron-ore",4],["coal",2],["thick-hide",1]],"房規：普通長劍，1d8 揮砍（多用 1d10）","custom:長劍"),
 houseRecipe("shield-of-expression","表情盾","smithing","common",24,SMI,[["iron-ore",3],["hardwood",2],["arcanedust",1]],"盾面表情可依持用者意願改變","shield-of-expression|xdmg"),
 houseRecipe("silvered-weapon","鍍銀武器","smithing","uncommon",40,SMI,[["silver-ore",4],["iron-ore",2],["coal",2]],"房規：為一把普通武器鍍銀；對具有銀弱點的生物視為銀製武器","custom:鍍銀武器"),
 houseRecipe("mithral-mail","秘銀鍊甲衫","smithing","uncommon",80,SMI,[["mithral-ore",6],["coal",3]],"房規：秘銀鍊甲衫，AC 13＋敏捷調整值（上限 2），不造成潛行劣勢","custom:秘銀鍊甲衫"),
 houseRecipe("sentinel-shield","哨兵盾","smithing","uncommon",80,SMI,[["iron-ore",4],["hardwood",2],["arcanecrystal",1]],"持用時感知（察覺）檢定與先攻擲骰具有優勢","sentinel-shield|xdmg"),
 houseRecipe("arrow-catching-shield","抗箭盾","smithing","rare",120,SMI,[["mithral-ore",4],["hardwood",3],["storm-core",1]],"持用時對遠程攻擊 AC +2；反應可使 5 呎內盟友成為遠程攻擊目標改為攻擊你","arrow-catching-shield|xdmg"),
 houseRecipe("animated-shield","活化盾","smithing","veryRare",240,SMI,[["adamantine-ore",3],["magic-essence",2],["storm-core",1]],"以附贈動作命令盾牌漂浮護衛 1 分鐘，期間 AC +2 且雙手自由","animated-shield|xdmg"),
 houseRecipe("adamantine-plate","精金全身板甲","smithing","veryRare",320,SMI,[["adamantine-ore",8],["coal",6],["thick-hide",2]],"房規：精金全身板甲 AC 18；穿戴時重擊對你視為普通命中","custom:精金全身板甲"),
 // 附魔
 houseRecipe("cloak-billowing","漂浮斗篷","enchanting","common",16,ENC,[["cloth",3],["arcanedust",1]],"以附贈動作使斗篷在身後戲劇性飄揚","cloak-of-billowing|xdmg"),
 houseRecipe("cloak-fashions","多變斗篷","enchanting","common",16,ENC,[["cloth",3],["elven-silk",1]],"以附贈動作改變斗篷樣式與顏色（重量不變）","cloak-of-many-fashions|xdmg"),
 houseRecipe("clockwork-amulet","發條護符","enchanting","common",24,ENC,[["copper-ore",2],["quartz",1],["arcanedust",1]],"攻擊擲骰前可啟動，使該次攻擊擲骰結果視為 10；每日一次","clockwork-amulet|xdmg"),
 houseRecipe("dark-shard-amulet","黑暗碎片護符","enchanting","common",24,ENC,[["obsidian",1],["silver-ore",1],["arcanedust",1]],"邪術師可將其作為施法法器；同調後可嘗試施放未知的邪術師戲法（奧秘 DC 10）","dark-shard-amulet|xdmg"),
 houseRecipe("hat-wizardry","法師帽","enchanting","common",24,ENC,[["cloth",2],["starflower",1],["arcanedust",1]],"法師同調後可嘗試施放未準備的法師戲法（奧秘 DC 10）","hat-of-wizardry|xdmg"),
 houseRecipe("ruby-war-mage","戰法師紅寶石","enchanting","common",24,ENC,[["quartz",2],["arcanecrystal",1]],"附在武器上後，該武器可作為施法法器","ruby-of-the-war-mage|xdmg"),
 houseRecipe("staff-birdcalls","鳥鳴法杖","enchanting","common",16,ENC,[["hardwood",2],["starflower",1]],"持用時可模仿鳥鳴聲","staff-of-birdcalls|xdmg"),
 houseRecipe("staff-flowers","花卉法杖","enchanting","common",16,ENC,[["hardwood",2],["marigold",2]],"持用時可使杖上開出花朵","staff-of-flowers|xdmg"),
 houseRecipe("cloak-protection","防護斗篷","enchanting","uncommon",80,ENC,[["elven-silk",3],["moonsilver-thread",2],["arcanecrystal",1]],"同調穿戴時 AC 與豁免各 +1","cloak-of-protection|xdmg"),
 houseRecipe("brooch-shielding","防護胸針","enchanting","uncommon",80,ENC,[["silver-ore",3],["arcanecrystal",1]],"同調穿戴時免疫魔法飛彈，力場傷害抗性","brooch-of-shielding|xdmg"),
 houseRecipe("circlet-blasting","爆裂頭環","enchanting","uncommon",80,ENC,[["copper-ore",3],["fire-core",1]],"每日一次以動作施放灼熱射線（攻擊加值 +5）","circlet-of-blasting|xdmg"),
 houseRecipe("goggles-night","夜視鏡","enchanting","uncommon",80,ENC,[["obsidian",2],["silver-ore",2],["arcanedust",2]],"穿戴時黑暗視覺 60 呎（已有黑暗視覺則增加 60 呎）","goggles-of-night|xdmg"),
 houseRecipe("driftglobe","漂浮光球","enchanting","uncommon",80,ENC,[["quartz",3],["arcanecrystal",1]],"以動作啟動光亮術或晝明術效果，漂浮跟隨","driftglobe|xdmg"),
 houseRecipe("lantern-revealing","顯現提燈","enchanting","uncommon",80,ENC,[["iron-ore",2],["quartz",2],["arcanecrystal",1]],"點亮 6 小時，30 呎內隱形生物與物體可見","lantern-of-revealing|xdmg"),
 houseRecipe("stone-good-luck","幸運石","enchanting","uncommon",80,ENC,[["quartz",2],["starflower",2],["arcanecrystal",1]],"同調攜帶時能力檢定與豁免各 +1","stone-of-good-luck|xdmg"),
 houseRecipe("pearl-power","力量珍珠","enchanting","uncommon",80,ENC,[["quartz",2],["magic-essence",1]],"同調施法者每日一次以動作回復一個 3 環以下法術位","pearl-of-power|xdmg"),
 houseRecipe("periapt-health","健康護符","enchanting","uncommon",80,ENC,[["silver-ore",2],["marigold",3],["arcanecrystal",1]],"同調穿戴時免疫疾病","periapt-of-health|xdmg"),
 houseRecipe("periapt-wound","傷口閉合護符","enchanting","uncommon",80,ENC,[["silver-ore",2],["bloodginseng",1],["arcanecrystal",1]],"同調穿戴時瀕死自動穩定，生命骰回復加倍","periapt-of-wound-closure|xdmg"),
 houseRecipe("ring-protection","防護戒指","enchanting","rare",160,ENC,[["stargold",2],["magic-essence",2],["runestone",1]],"同調穿戴時 AC 與豁免各 +1","ring-of-protection|xdmg"),
 houseRecipe("amulet-health","健康護符（體質）","enchanting","rare",160,ENC,[["stargold",2],["bloodginseng",2],["magic-essence",1]],"同調穿戴時體質變為 19（原本更高則不變）","amulet-of-health|xdmg"),
 houseRecipe("ioun-protection","艾恩石（防護）","enchanting","rare",160,ENC,[["dragoncrystal",1],["magic-essence",2]],"同調環繞時 AC +1","ioun-stone-protection|xdmg"),
 houseRecipe("ioun-awareness","艾恩石（覺察）","enchanting","rare",160,ENC,[["dragoncrystal",1],["dreamlotus",2]],"同調環繞時不能被突襲（失去意識時除外）","ioun-stone-awareness|xdmg"),
 houseRecipe("ioun-agility","艾恩石（敏捷）","enchanting","veryRare",320,ENC,[["dragoncrystal",2],["storm-core",1],["magic-essence",2]],"同調環繞時敏捷 +2（上限 20）","ioun-stone-agility|xdmg"),
 houseRecipe("ioun-intellect","艾恩石（智力）","enchanting","veryRare",320,ENC,[["dragoncrystal",2],["dreamlotus",2],["magic-essence",2]],"同調環繞時智力 +2（上限 20）","ioun-stone-intellect|xdmg"),
 houseRecipe("cloak-invisibility","隱形斗篷","enchanting","legendary",640,ENC,[["elven-silk",6],["shadowshroom",6],["magic-essence",4],["dragoncrystal",1]],"同調穿戴時以動作拉起兜帽隱形（每日上限 2 小時，可分段）","cloak-of-invisibility|xdmg"),
 // 工藝
 houseRecipe("rope-mending","修復繩","crafting","common",16,CRA,[["flax-thread",4],["resin",1],["arcanedust",1]],"以動作命令繩索修復自身斷裂處","rope-of-mending|xdmg"),
 houseRecipe("wooden-shield","木盾","crafting","common",8,CRA,[["hardwood",3],["thick-hide",1]],"房規：普通木盾，裝備時 AC +2（與其他盾牌不疊加）","custom:木盾"),
 houseRecipe("arrows","箭矢（20 支）","crafting","common",8,CRA,[["hardwood",2],["iron-ore",1]],"房規：20 支普通箭矢","custom:箭矢（20 支）"),
 houseRecipe("bolts","弩矢（20 支）","crafting","common",8,CRA,[["hardwood",2],["iron-ore",1]],"房規：20 支普通弩矢","custom:弩矢（20 支）"),
 houseRecipe("quarterstaff","木杖","crafting","common",8,CRA,[["hardwood",2]],"房規：普通木杖，1d6 鈍擊（多用 1d8）","custom:木杖"),
 houseRecipe("fishing-rod","釣竿","crafting","common",8,CRA,[["hardwood",1],["flax-thread",2]],"房規：釣魚工具，漁獲由 DM 裁定","custom:釣竿"),
 houseRecipe("climbing-kit","攀爬工具組","crafting","common",16,CRA,[["iron-ore",2],["flax-thread",4],["thick-hide",1]],"房規：攀爬時可固定自身，避免墜落超過 25 呎","custom:攀爬工具組"),
 houseRecipe("boots-false-tracks","假足跡靴","crafting","common",24,CRA,[["thick-hide",3],["cloth",1],["arcanedust",1]],"穿戴時可使足跡看起來像其他生物留下","boots-of-false-tracks|xdmg"),
 houseRecipe("rope-climbing","攀爬繩","crafting","uncommon",40,CRA,[["flax-thread",6],["arcanecrystal",1]],"以動作命令 60 呎繩索自行移動、打結與固定","rope-of-climbing|xdmg"),
 houseRecipe("boots-elvenkind","精靈靴","crafting","uncommon",80,CRA,[["elven-silk",3],["beast-hide",2]],"同調穿戴時潛行檢定具有優勢","boots-of-elvenkind|xdmg"),
 houseRecipe("boots-winterlands","冬地靴","crafting","uncommon",80,CRA,[["beast-hide",3],["frostgrass",3]],"同調穿戴時寒冷傷害抗性，冰雪地形不視為困難地形","boots-of-the-winterlands|xdmg"),
 houseRecipe("gloves-swim-climb","游泳攀爬手套","crafting","uncommon",80,CRA,[["beast-hide",2],["moonmoss",3]],"同調穿戴時游泳與攀爬速度等於步行速度，攀爬檢定具有優勢","gloves-of-swimming-and-climbing|xdmg"),
 houseRecipe("gloves-thievery","盜賊手套","crafting","uncommon",80,CRA,[["elven-silk",2],["shadowshroom",2]],"同調穿戴時敏捷（巧手）與開鎖檢定 +5","gloves-of-thievery|xdmg"),
 houseRecipe("bag-holding","次元袋","crafting","uncommon",120,CRA,[["beast-hide",4],["elven-silk",3],["arcanecrystal",2]],"內部空間可容納 500 磅、64 立方呎，袋重 15 磅","bag-of-holding|xdmg"),
 houseRecipe("boots-speed","速度靴","crafting","rare",160,CRA,[["beast-hide",3],["storm-core",1],["elven-silk",2]],"同調穿戴時以附贈動作啟動，10 分鐘內步行速度加倍且藉機攻擊對你具有劣勢","boots-of-speed|xdmg"),
 houseRecipe("boots-levitation","懸浮靴","crafting","rare",160,CRA,[["beast-hide",3],["starflower",3],["magic-essence",1]],"同調穿戴時可隨意對自己施放漂浮術","boots-of-levitation|xdmg"),
 houseRecipe("cloak-bat","蝙蝠斗篷","crafting","rare",160,CRA,[["beast-hide",4],["shadowshroom",3],["magic-essence",1]],"同調穿戴時黑暗中優勢潛行；雙手握斗篷邊緣可飛行 40 呎","cloak-of-the-bat|xdmg"),
 // 烹飪
 houseRecipe("game-stew","野味燉肉","cooking","common",4,COO,[["game-meat",2],["spices",1],["mushroom",1]],"房規：食用後恢復 1d4 點生命值；每份一次，製作當日食用","custom:野味燉肉"),
 houseRecipe("grilled-fish","烤河魚","cooking","common",4,COO,[["river-fish",2],["saltcrystal",1]],"房規：食用後 1 小時游泳檢定具有優勢","custom:烤河魚"),
 houseRecipe("honey-bread","蜂蜜麵包","cooking","common",4,COO,[["flour",2],["honey",1]],"房規：食用後獲得 1d4 點臨時生命值（不疊加）","custom:蜂蜜麵包"),
 houseRecipe("berry-pie","野莓派","cooking","common",4,COO,[["wildberry",3],["flour",1],["honey",1]],"房規：食用後 1 小時魅力檢定具有優勢","custom:野莓派"),
 houseRecipe("mushroom-soup","蘑菇湯","cooking","common",4,COO,[["mushroom",3],["spices",1]],"房規：食用後 1 小時感知（察覺）檢定具有優勢","custom:蘑菇湯"),
 houseRecipe("nut-bar","堅果能量棒","cooking","common",4,COO,[["nuts",2],["honey",1]],"房規：食用後 1 小時力量（運動）檢定具有優勢","custom:堅果能量棒"),
 houseRecipe("spiced-skewers","香料烤肉串","cooking","common",4,COO,[["game-meat",1],["spices",1],["emberpepper",1]],"房規：食用後 1 小時寒冷傷害抗性","custom:香料烤肉串"),
 houseRecipe("cheese-bake","起司焗穀物","cooking","common",4,COO,[["cheese",1],["flour",2]],"房規：食用後獲得 1d6 點臨時生命值（不疊加）","custom:起司焗穀物"),
 houseRecipe("spirit-salad","靈果沙拉","cooking","uncommon",8,COO,[["spirit-fruit",2],["wildberry",2],["honey",1]],"房規：食用後恢復 2d4 點生命值，並移除一級力竭以外的疲勞感（不移除力竭等級）","custom:靈果沙拉"),
 houseRecipe("truffle-risotto","松露燉飯","cooking","uncommon",8,COO,[["truffle",1],["flour",2],["cheese",1]],"房規：食用後 8 小時智力檢定具有優勢","custom:松露燉飯"),
 houseRecipe("snow-trout-dish","雪山鱒排","cooking","uncommon",8,COO,[["snow-trout",2],["frostgrass",1],["saltcrystal",1]],"房規：食用後 8 小時寒冷傷害抗性，冰雪地形移動不受困難地形影響","custom:雪山鱒排"),
 houseRecipe("golden-mead","黃金蜂蜜酒","cooking","uncommon",24,COO,[["golden-honey",1],["honey",2],["classic-wow.item.3371",1]],"房規：飲用後 1 小時不畏懼，魅力檢定具有優勢；體質豁免 DC 10 失敗則中毒 1 小時","custom:黃金蜂蜜酒"),
 houseRecipe("bead-nourishment","滋養珠","cooking","common",16,COO,[["flour",2],["honey",1],["arcanedust",1]],"食用後提供一整天所需營養","bead-of-nourishment|xdmg"),
 houseRecipe("bead-refreshment","清爽珠","cooking","common",16,COO,[["wildberry",2],["mint",1],["arcanedust",1]],"食用後提供一整天所需水分","bead-of-refreshment|xdmg"),
 houseRecipe("starfruit-tart","星輝果塔","cooking","rare",24,COO,[["starfruit",2],["flour",2],["golden-honey",1]],"房規：食用後 8 小時法術豁免具有優勢","custom:星輝果塔"),
 houseRecipe("phoenix-tea","鳳凰羽草茶","cooking","rare",24,COO,[["phoenixgrass",1],["honey",1],["mint",1]],"房規：飲用後恢復 4d4＋4 點生命值，並移除中毒狀態","custom:鳳凰羽草茶"),
 houseRecipe("dragon-hotpot","龍息蘭辣鍋","cooking","rare",24,COO,[["dragonorchid",2],["game-meat",3],["emberpepper",2]],"房規：食用後 8 小時火焰傷害抗性，力量檢定具有優勢","custom:龍息蘭辣鍋"),
 // 地區及怪物素材配方：房規材料與工時，成品沿用既有 5R 道具規則。
 houseRecipe("spider-slippers","蛛行便鞋","crafting","uncommon",80,CRA,[["spider-silk", 3], ["beast-hide", 1], ["arcanecrystal", 1]],"獲得攀爬速度，可徒手沿垂直表面及天花板移動，限制見成品規則。","slippers-of-spider-climbing|xdmg"),
 houseRecipe("web-wand","蛛網魔杖","enchanting","uncommon",80,ENC,[["spider-silk", 4], ["hardwood", 1], ["arcanecrystal", 1]],"使用魔杖充能施放蛛網術。","wand-of-web|xdmg"),
 houseRecipe("venom-periapt","闢毒護符","enchanting","rare",160,ENC,[["venom-gland", 3], ["silver-ore", 2], ["magic-essence", 1]],"佩戴時免疫中毒狀態及毒素傷害。","periapt-of-proof-against-poison|xdmg"),
 houseRecipe("acid-resistance-potion","強酸抗性藥水","alchemy","uncommon",24,ALC,[["acid-residue", 2], ["saltcrystal", 1], ["classic-wow.item.3371", 1]],"飲用後 1 小時具有強酸傷害抗性。","potion-of-acid-resistance|xdmg"),
 houseRecipe("striding-boots","跑跳之靴","crafting","uncommon",80,CRA,[["chitin", 3], ["thick-hide", 2], ["arcanecrystal", 1]],"提供移動速度與跳躍效益，詳見成品規則。","boots-of-striding-and-springing|xdmg"),
 houseRecipe("water-breathing-cap","水下呼吸帽","crafting","uncommon",80,CRA,[["water-essence", 1], ["cloth", 2], ["coastal-kelp", 2]],"在水下創造供呼吸的空氣泡。","cap-of-water-breathing|xdmg"),
 houseRecipe("manta-cloak","蝠鱝斗篷","crafting","uncommon",80,CRA,[["water-essence", 1], ["elven-silk", 3], ["coastal-kelp", 3]],"水下呼吸，游泳速度 60 呎。","cloak-of-the-manta-ray|xdmg"),
 houseRecipe("deep-candle","淵海蠟燭","crafting","common",16,CRA,[["coastal-kelp", 2], ["wax", 2], ["arcanedust", 1]],"浸入水中仍能燃燒發光。","candle-of-the-deep|xdmg"),
 houseRecipe("swimming-ring","善泳戒指","enchanting","uncommon",80,ENC,[["water-essence", 1], ["silver-ore", 2], ["coastal-kelp", 1]],"佩戴時游泳速度 40 呎。","ring-of-swimming|xdmg"),
 houseRecipe("dryness-dust","乾燥粉","alchemy","uncommon",24,ALC,[["desert-crystal", 3], ["saltcrystal", 2]],"粉末能將指定範圍的水封成彈珠，詳細限制見成品。","dust-of-dryness|xdmg"),
 houseRecipe("brightness-gem","光彩奪目寶石","enchanting","uncommon",80,ENC,[["earth-essence", 1], ["quartz", 3], ["arcanecrystal", 1]],"消耗寶石充能產生光亮或目盲效果。","gem-of-brightness|xdmg"),
 houseRecipe("feather-fan","夸爾羽符，扇","enchanting","uncommon",80,ENC,[["giant-feather", 2], ["starwood", 1], ["arcanecrystal", 1]],"在船上使用時召出能推動船隻的魔法扇。","quaal-s-feather-token-fan|xdmg"),
 houseRecipe("black-dragon-scale-mail","黑龍鱗甲","smithing","veryRare",320,SMI,[["black-dragon-scale", 4], ["mithral-ore", 3], ["magic-essence", 2]],"依相符龍種獲得龍鱗甲的防護效果；同調與限制見成品規則。","black-dragon-scale-mail|xdmg"),
 houseRecipe("blue-dragon-scale-mail","藍龍鱗甲","smithing","veryRare",320,SMI,[["blue-dragon-scale", 4], ["mithral-ore", 3], ["magic-essence", 2]],"依相符龍種獲得龍鱗甲的防護效果；同調與限制見成品規則。","blue-dragon-scale-mail|xdmg"),
 houseRecipe("brass-dragon-scale-mail","黃銅龍鱗甲","smithing","veryRare",320,SMI,[["brass-dragon-scale", 4], ["mithral-ore", 3], ["magic-essence", 2]],"依相符龍種獲得龍鱗甲的防護效果；同調與限制見成品規則。","brass-dragon-scale-mail|xdmg"),
 houseRecipe("bronze-dragon-scale-mail","青銅龍鱗甲","smithing","veryRare",320,SMI,[["bronze-dragon-scale", 4], ["mithral-ore", 3], ["magic-essence", 2]],"依相符龍種獲得龍鱗甲的防護效果；同調與限制見成品規則。","bronze-dragon-scale-mail|xdmg"),
 houseRecipe("copper-dragon-scale-mail","赤銅龍鱗甲","smithing","veryRare",320,SMI,[["copper-dragon-scale", 4], ["mithral-ore", 3], ["magic-essence", 2]],"依相符龍種獲得龍鱗甲的防護效果；同調與限制見成品規則。","copper-dragon-scale-mail|xdmg"),
 houseRecipe("gold-dragon-scale-mail","金龍鱗甲","smithing","veryRare",320,SMI,[["gold-dragon-scale", 4], ["mithral-ore", 3], ["magic-essence", 2]],"依相符龍種獲得龍鱗甲的防護效果；同調與限制見成品規則。","gold-dragon-scale-mail|xdmg"),
 houseRecipe("green-dragon-scale-mail","綠龍鱗甲","smithing","veryRare",320,SMI,[["green-dragon-scale", 4], ["mithral-ore", 3], ["magic-essence", 2]],"依相符龍種獲得龍鱗甲的防護效果；同調與限制見成品規則。","green-dragon-scale-mail|xdmg"),
 houseRecipe("red-dragon-scale-mail","紅龍鱗甲","smithing","veryRare",320,SMI,[["red-dragon-scale", 4], ["mithral-ore", 3], ["magic-essence", 2]],"依相符龍種獲得龍鱗甲的防護效果；同調與限制見成品規則。","red-dragon-scale-mail|xdmg"),
 houseRecipe("silver-dragon-scale-mail","銀龍鱗甲","smithing","veryRare",320,SMI,[["silver-dragon-scale", 4], ["mithral-ore", 3], ["magic-essence", 2]],"依相符龍種獲得龍鱗甲的防護效果；同調與限制見成品規則。","silver-dragon-scale-mail|xdmg"),
 houseRecipe("white-dragon-scale-mail","白龍鱗甲","smithing","veryRare",320,SMI,[["white-dragon-scale", 4], ["mithral-ore", 3], ["magic-essence", 2]],"依相符龍種獲得龍鱗甲的防護效果；同調與限制見成品規則。","white-dragon-scale-mail|xdmg"),
 houseRecipe("spectral-oil","以太化之油","alchemy","rare",160,ALC,[["spectral-essence",2],["oil",2],["classic-wow.item.3371",1]],"塗抹後暫時獲得以太化效果；使用耗時、體型和持續時間見成品。","oil-of-etherealness|xdmg"),
 houseRecipe("mimic-entangling-rope","糾纏繩","crafting","rare",160,CRA,[["mimic-adhesive",3],["flax-thread",4],["magic-essence",1]],"使用命令讓魔法繩束縛目標，豁免、距離與解除條件見成品。","rope-of-entanglement|xdmg"),
 houseRecipe("sneezing-dust","噴嚏粉","alchemy","uncommon",40,ALC,[["fungal-spore",3],["arcanedust",1]],"使附近生物受到魔法噴嚏效果，豁免及解除條件見成品。","dust-of-sneezing-and-choking|xdmg"),
 houseRecipe("remorhaz-fire-ring","火焰抗性戒指","enchanting","rare",160,ENC,[["remorhaz-heat",2],["silver-ore",2],["magic-essence",1]],"佩戴時具有火焰傷害抗性。","ring-of-fire-resistance|xdmg"),
 houseRecipe("cold-resistance-ring","寒冷抗性戒指","enchanting","rare",160,ENC,[["ice-core",2],["silver-ore",2],["magic-essence",1]],"佩戴時具有寒冷傷害抗性，無須同調。","ring-of-cold-resistance|xdmg"),
 houseRecipe("ironwood-python-staff","巨蟒法杖","crafting","uncommon",40,CRA,[["ironwood",3],["beast-hide",1],["arcanecrystal",1]],"將法杖化為巨型蟒蛇；同調、控制、變回與破壞條件見成品。","staff-of-the-python|xdmg"),
 houseRecipe("worldtree-woodlands-staff","叢林法杖","crafting","rare",160,CRA,[["worldtree-branch",2],["starwood",2],["magic-essence",2]],"德魯伊用魔法木杖，攻擊及傷害+2；充能、施法、樹形及同調限制見成品。","staff-of-the-woodlands|xdmg"),
 houseRecipe("troll-regeneration-ring","再生戒指","enchanting","veryRare",320,ENC,[["troll-regeneration",3],["stargold",2],["magic-essence",2]],"至少有1點生命值時，每10分鐘回復1d6生命值；斷肢再生與同調條件見成品規則。","ring-of-regeneration|xdmg"),
 houseRecipe("cloaker-displacement-cloak","移位斗篷","crafting","rare",160,CRA,[["cloaker-membrane",2],["elven-silk",3],["magic-essence",1]],"同調後穿戴，幻象令攻擊者具有劣勢；失效期間與其他條件見成品。","cloak-of-displacement|xdmg"),
 houseRecipe("nothic-seeing-gem","真視寶石","enchanting","rare",160,ENC,[["nothic-eye-residue",1],["dragoncrystal",2],["magic-essence",2]],"同調後消耗充能獲得真視能力；作用距離、時間、使用與充能條件見成品。","gem-of-seeing|xdmg")
]);

const professionMaterials=Object.freeze([...professionOfficialMaterials,...professionTrialMaterials,...professionHouseMaterials]);
const professionRecipes=Object.freeze([...professionOfficialRecipes,...professionTrialRecipes,...professionHouseRecipes]);
const canonicalMaterial=id=>professionMaterials.find(m=>m.id===id);
const canonicalRecipe=id=>professionRecipes.find(r=>r.id===id);
const savedRecipe=id=>canonicalRecipe(id)||srdScrollRecipes52.find(r=>r.id===id);
// Receipt IDs identify separate local completions; they are not GM approvals. Older receipts remain unchanged.
const validProfessionReceiptId=id=>typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id);
function createProfessionReceiptId(randomSource=root.crypto){
 try{
  if(typeof randomSource?.randomUUID==="function"){const id=randomSource.randomUUID();if(validProfessionReceiptId(id))return id;}
  if(typeof randomSource?.getRandomValues!=="function")return null;
  const bytes=new Uint8Array(16);randomSource.getRandomValues(bytes);bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const h=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join("-");
 }catch{return null;}
}
function validateProfessionGear(gear){
 const stock=gear?.professionMaterials24,tracked=gear?.professionTracked24,work=gear?.professionWork24,history=gear?.professionHistory24;
 if(work!==undefined&&(!work||typeof work!=="object"||Array.isArray(work)||Object.entries(work).some(([id,n])=>!savedRecipe(id)||!Number.isSafeInteger(n)||n<0||n>savedRecipe(id).hours)))return false;
 if(history!==undefined){
  if(!Array.isArray(history)||history.length>50||history.some(h=>!h||Object.keys(h).some(k=>!["recipeId","hours","quantity","receiptId"].includes(k))||!savedRecipe(h.recipeId)||h.hours!==savedRecipe(h.recipeId).hours||h.quantity!==1||(Object.hasOwn(h,"receiptId")&&!validProfessionReceiptId(h.receiptId))))return false;
  const ids=history.filter(h=>Object.hasOwn(h,"receiptId")).map(h=>h.receiptId);if(new Set(ids).size!==ids.length)return false;
 }
 if(stock!==undefined&&(stock===null||typeof stock!=="object"||Array.isArray(stock)||Object.entries(stock).some(([id,n])=>!canonicalMaterial(id)||!Number.isSafeInteger(n)||n<1||n>9999)))return false;
 if(tracked!==undefined&&(!Array.isArray(tracked)||new Set(tracked).size!==tracked.length||tracked.some(id=>!savedRecipe(id))))return false;
 return true;
}
// Mode isolation for saved gear: a non-house 2024 character may only carry
// official craft state; trial state requires the house profile.
function professionGearModeOk(gear,{ruleset,profile}={}){
 if(!validateProfessionGear(gear))return false;
 if(gear?.professionMaterials24===undefined&&gear?.professionTracked24===undefined&&gear?.professionWork24===undefined&&gear?.professionHistory24===undefined)return profile==null||enabled(ruleset,profile);
 if(enabled(ruleset,profile))return true;
 if(ruleset!=="2024"||profile!=null)return false;
 const officialMaterial=id=>canonicalMaterial(id)?.mode==="official";
 const officialRecipe=id=>savedRecipe(id)?.mode==="official";
 return Object.keys(gear?.professionMaterials24||{}).every(officialMaterial)
  &&(gear?.professionTracked24||[]).every(officialRecipe)
  &&Object.keys(gear?.professionWork24||{}).every(officialRecipe)
  &&(gear?.professionHistory24||[]).every(h=>officialRecipe(h.recipeId));
}
function adjustProfessionMaterial(gear,id,delta){
 if(!gear||!validateProfessionGear(gear)||!canonicalMaterial(id)||!Number.isSafeInteger(delta)||delta===0)return null;
 const stock={...(gear.professionMaterials24||{})},n=(stock[id]||0)+delta;
 if(!Number.isSafeInteger(n)||n<0||n>9999)return null;
 if(n===0)delete stock[id];else stock[id]=n;
 return {...gear,professionMaterials24:stock};
}
function setProfessionRecipeTracking(gear,id,track,visibleRecipes){
 if(!gear||!validateProfessionGear(gear)||typeof track!=="boolean"||!Array.isArray(visibleRecipes)||((!visibleRecipes.some(r=>r.id===id)||!canonicalRecipe(id))&&!(track===false&&savedRecipe(id)?.referenceOnly===true&&gear.professionTracked24?.includes(id))))return null;
 const set=new Set(gear.professionTracked24||[]);
 if(track)set.add(id);else set.delete(id);
 return {...gear,professionTracked24:[...set]};
}
function professionRecipeMissing(gear,recipe){
 if(!validateProfessionGear(gear)||!recipe||!Array.isArray(recipe.ingredients))return [];
 const stock=gear?.professionMaterials24||{};
 return recipe.ingredients.map(i=>({id:i.id,quantity:Math.max(0,i.quantity-(stock[i.id]||0))})).filter(i=>i.quantity>0);
}


/* Read-only shopping/gathering projection. Sum the demand before subtracting
 * inventory; only the same authorized visible recipe projection is eligible. */
// Read-only procurement projection of the existing tracked recipe needs.
// Values are canonical raw-material quotas or separately acquired base items,
// never a vendor price, an automatic payment, a drop table or a conversion.
function projectProfessionAcquisitionChecklist(gear,visibleRecipes){
 const needs=projectProfessionGatheringNeeds(gear,visibleRecipes);
 const summary={officialValueCp:0,officialPaidBaseCp:0,houseMissingUnits:0,unpricedMissingUnits:0};
 if(!needs.ok)return {...needs,summary};
 const rows=needs.rows.map(row=>{
  const m=canonicalMaterial(row.id);
  const kind=m?.mode==="official"&&row.id.startsWith("srd52.raw-materials.")?"official-value":
   m?.mode==="official"&&row.id.startsWith("srd52.paid-base.")?"official-paid-base":
   m?.mode==="trial"?"house-gm":"unpriced";
  let missingCp=null;
  if(kind==="official-value"||kind==="official-paid-base"){
   const rawCp=typeof m.gpValue==="number"?m.gpValue*100:NaN,cp=Math.round(rawCp);
   if(Number.isSafeInteger(cp)&&cp>=0&&Math.abs(rawCp-cp)<1e-7&&Number.isSafeInteger(cp*row.missing)){
    missingCp=cp*row.missing;
    const field=kind==="official-value"?"officialValueCp":"officialPaidBaseCp";
    if(Number.isSafeInteger(summary[field]+missingCp))summary[field]+=missingCp;
    else{missingCp=null;summary.unpricedMissingUnits+=row.missing}
   }else summary.unpricedMissingUnits+=row.missing;
  }else if(kind==="house-gm")summary.houseMissingUnits+=row.missing;
  else summary.unpricedMissingUnits+=row.missing;
  return {...row,kind,missingCp,sourceLabel:m?.sourceLabel||null,sourceRef:m?.sourceRef||null,acquisition:m?.acquisition||null,region:m?.region||null,monster:m?.monster||null};
 });
 return {...needs,rows,summary};
}
// Read-only hints for the existing Cloud GM manual processing v2 allowlist.
// These are ordinary-material candidates, not automatic recipes, ratios or DCs.
const professionProcessingCandidatePairs=Object.freeze([
 Object.freeze({id:"flax-cloth",inputId:"house.mat.flax-thread",outputId:"house.mat.cloth"}),
 Object.freeze({id:"wood-charcoal",inputId:"house.mat.hardwood",outputId:"house.mat.charcoal"}),
]);
function projectProfessionProcessingHints({ruleset,profile,gear,visibleMaterials}={}){
 if(!enabled(ruleset,profile)||!gear||!validateProfessionGear(gear)||!Array.isArray(visibleMaterials))return [];
 const visible=new Set(visibleMaterials.filter(m=>m?.mode==="trial").map(m=>m.id)),stock=gear.professionMaterials24||{};
 return professionProcessingCandidatePairs.flatMap(pair=>{
  const input=canonicalMaterial(pair.inputId),output=canonicalMaterial(pair.outputId);
  if(!input||!output||input.mode!=="trial"||output.mode!=="trial"||!visible.has(input.id)||!visible.has(output.id))return [];
  return [{...pair,inputName:input.name,outputName:output.name,inputRegion:input.region,inputHeld:stock[input.id]||0}];
 });
}
function projectProfessionGatheringNeeds(gear,visibleRecipes){
 if(!gear||!validateProfessionGear(gear)||!Array.isArray(visibleRecipes))return {ok:false,recipeCount:0,rows:[]};
 const tracked=new Set(gear.professionTracked24||[]),seen=new Set(),totals=new Map();
 for(const r of visibleRecipes){
  if(!r||!tracked.has(r.id)||seen.has(r.id))continue;
  const canonical=canonicalRecipe(r.id);
  if(!canonical)continue;
  seen.add(r.id);
  for(const i of canonical.ingredients){
   const row=totals.get(i.id)||{id:i.id,required:0,recipeCount:0,contributors:[]};
   row.required+=i.quantity;row.recipeCount++;row.contributors.push({recipeId:canonical.id,quantity:i.quantity});totals.set(i.id,row);
  }
 }
 return {ok:true,recipeCount:seen.size,rows:[...totals.values()].map(r=>{const held=gear.professionMaterials24?.[r.id]||0;return {...r,held,missing:Math.max(0,r.required-held)}})};
}

/* Catalog visibility: house trial recipes derive from the selected profession
 * and rank; official recipes are visible to every 2024 character (house or
 * not) regardless of profession choice. No new saved knowledge state. */
function projectProfessionRecipeCatalog({ruleset,profile,selection,totalLevel,proficiencyBonus,recipes,materials,referenceOnly=false}={}){
 const empty=()=>({ok:false,recipes:[],materials:[],professionTiers:[]});
 const house=enabled(ruleset,profile);
 if(ruleset!=="2024"||(!house&&profile!=null))return empty();
 if(!Array.isArray(recipes)||!Array.isArray(materials))return empty();
 const c=house?normalizeProfessionChoices(selection):{ok:true,primary:null,secondary:null};
 const r=house?projectProfessionRank(totalLevel,proficiencyBonus):{ok:true,primaryCap:null,secondaryCap:null};
 if(!c.ok||!r.ok)return empty();
 const allowed=x=>x?.status==="ADOPTED"||x?.status==="GM_OPT_IN_TRIAL_ONLY";
 const capFor=id=>c.primary===id?r.primaryCap:c.secondary===id?r.secondaryCap:null;
 const tierOf=x=>x==="common"?"initial":x==="uncommon"?"intermediate":rarities.includes(x)?"advanced":null;
 const professionTiers=professionOptions.filter(p=>p.id!=="gathering").map(p=>{
  const cap=capFor(p.id),i=rarities.indexOf(cap);
  return {id:p.id,name:p.name,selected:i>=0,initial:i>=0,intermediate:i>=1,advanced:i>=2,cap};
 });
 const visibleMaterial=x=>allowed(x)&&(house||x.mode==="official");
 const validMats=new Map(materials.filter(x=>visibleMaterial(x)&&typeof x.id==="string"&&typeof x.name==="string").map(x=>[x.id,x]));
 const visible=recipes.filter(x=>{
  if(!allowed(x)||x.profession==="gathering"||typeof x.id!=="string"||typeof x.name!=="string"||!rarities.includes(x.rarity))return false;
  if(!Array.isArray(x.ingredients)||x.ingredients.length===0||new Set(x.ingredients.map(m=>m?.id)).size!==x.ingredients.length)return false;
  if(!x.ingredients.every(m=>m&&validMats.has(m.id)&&Number.isSafeInteger(m.quantity)&&m.quantity>0&&m.quantity<=9999))return false;
  if(x.mode==="official")return true;
  if(x.mode==="trial"&&!house)return false;
  if(referenceOnly===true&&house)return true; // display-only; craft plan never passes this flag
  return !!capFor(x.profession)&&rarities.indexOf(x.rarity)<=rarities.indexOf(capFor(x.profession));
 }).map(x=>({id:x.id,name:x.name,english:x.english||null,profession:x.profession,rarity:x.rarity,tier:tierOf(x.rarity),status:x.status,mode:x.mode||null,sourceLabel:x.sourceLabel||null,sourceRef:x.sourceRef||null,hours:x.hours,effect:x.effect,tools:Array.isArray(x.tools)?[...x.tools]:[],skills:Array.isArray(x.skills)?[...x.skills]:[],...(x.requiredPreparedSpell?{requiredPreparedSpell:x.requiredPreparedSpell}:{}),...(x.scribeSuppliedMaterials?{scribeSuppliedMaterials:x.scribeSuppliedMaterials}:{}),...(x.scribePricedMaterial?{scribePricedMaterial:{...x.scribePricedMaterial}}:{}),...(x.scribeGearMaterial?{scribeGearMaterial:{...x.scribeGearMaterial}}:{}),...(x.requiredPreparedSpells?{requiredPreparedSpells:[...x.requiredPreparedSpells]}:{}),...(x.requiresGMTool?{requiresGMTool:true}:{}),...(x.requiresGMVariant?{requiresGMVariant:true}:{}),...(x.skillOrTool?{skillOrTool:{...x.skillOrTool}}:{}),...(x.requiresPreparedSpellChoice?{requiresPreparedSpellChoice:true,spellLevel:x.spellLevel}:{}),output:x.output?{...x.output}:null,ingredients:x.ingredients.map(m=>({id:m.id,quantity:m.quantity,name:validMats.get(m.id).name}))}));
 // Build the reverse links in recipe order once; every projected ingredient is valid and unique.
 const recipeIdsByMaterial=new Map();
 for(const recipe of visible)for(const ingredient of recipe.ingredients){
  const ids=recipeIdsByMaterial.get(ingredient.id);
  if(ids)ids.push(recipe.id);else recipeIdsByMaterial.set(ingredient.id,[recipe.id]);
 }
 const projected=[...validMats.values()].map(m=>({id:m.id,name:m.name,category:m.category||null,rarity:rarities.includes(m.rarity)?m.rarity:null,mode:m.mode||null,sourceLabel:m.sourceLabel||null,sourceRef:m.sourceRef||null,gpValue:m.gpValue??null,...(m.mode==="official"&&m.nativeGearPriceBasis?{nativeGearPriceBasis:{...m.nativeGearPriceBasis}}:{}),acquisition:m.acquisition||null,region:m.region||null,monster:m.monster||null,recipeIds:recipeIdsByMaterial.get(m.id)||[]}));
 return {ok:true,recipes:visible,materials:projected,professionTiers};
}


/* GM preparation view: derived from the same public house materials, recipe IDs
 * and existing creature catalog. These are optional setting suggestions, not
 * official drops, automated loot, or a new character/permission state. */
const GM_REGION_RULES=Object.freeze([
 ["forest","森林／林地",/森林|林地|松林|林間|神木林|硬木林|樹根|灌木叢|果園|蜂巢/],
 ["grass","草原／丘陵",/草地|草原|丘陵|山坡|灌木叢/],
 ["water","河流／湖沼",/河岸|河流|湖泊|鹽湖|溪流|冷水湖|池沼/],
 ["swamp","沼澤／濕地",/沼澤|濕地|池沼/],
 ["coast","海岸／海洋周邊",/海岸|海洋/],
 ["desert","沙漠／乾旱地帶",/鹽漠|岩漠|乾燥草地/],
 ["wild","荒野／獵場",/(?:^|、)荒野|魔獸棲地|獵場/],
 ["mountain","山脈／礦區",/山脈|山坡|礦|高山|深山|高地|隕石坑|沉積岩/],
 ["cave","洞穴／幽暗地域",/洞穴|冰洞|晶洞|礦坑|幽暗地域/],
 ["cold","冰雪／寒冷",/雪地|高山|雪山|冰洞|冷水湖|寒冷/],
 ["fire","火山／地熱",/火山|熔岩|地熱|元素火域/],
 ["ruin","遺跡／魔力地帶",/遺跡|魔力|魔法|星光|符文|晶洞|隕石坑/],
 ["planes","妖精荒野／元素位面",/妖精荒野|元素火域|元素氣域|元素寒冷地帶|元素位面|以太位面|夢境/],
 ["settlement","城鎮／商店／工坊",/村|聚落|商|工坊|市場|魚市|藥圃|磨坊|工廠/],
 ["farm","農田／牧場／蜂場",/農|藥圃|蜂場|牧場|花田|果園/],
 ["dragon","龍巢／龍類棲地",/龍巢/]
]);
// Named campaign waypoints are terrain shortcuts, not official flora/loot tables.
const GM_REALMS_OVERVIEW="https://www.dndbeyond.com/resources/2037-the-forgotten-realms";
const GM_REALMS_TOUR="https://www.dndbeyond.com/posts/1485-take-a-tour-of-these-popular-locations-in-the";
const GM_REALMS_GAZETTEER="https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of";
const GM_ICESPIRE_INDEX="https://www.dndbeyond.com/sources/dnd/doip";
const GM_TROLLCLAWS_GEOGRAPHY="https://www.dndbeyond.com/posts/532-encounter-of-the-week-trollclaw-terrors";
const GM_NORTH_SETTLEMENTS="https://www.dndbeyond.com/posts/783-heroic-chronicle-sword-coast-and-the-north";
const GM_NORTH_TRADE="https://www.dndbeyond.com/posts/518-where-will-you-base-your-acquisitions-incorporated";
const GM_ICEFROST_INDEX="https://www.dndbeyond.com/sources/dnd/idrotf";
const GM_THAY_GEOGRAPHY="https://www.dndbeyond.com/posts/2225-welcome-to-thay-a-travelers-guide-to-the-red";
// Public official geography indices/overview only; associated material suggestions remain house rules.
const GM_MISTY_GEOGRAPHY="https://www.dndbeyond.com/posts/520-encounter-of-the-week-misty-marauders";
const GM_DAGGERFORD_GEOGRAPHY="https://www.dndbeyond.com/posts/517-encounter-of-the-week-danger-in-daggerford";
const GM_SAVAGE_FRONTIER_INDEX="https://www.dndbeyond.com/sources/dnd/skt";
const GM_PHANDALIN_GEOGRAPHY="https://www.dndbeyond.com/posts/1515-visit-phandalin-d-ds-most-popular-starter-town";
const GM_PHANDELVER_INDEX="https://www.dndbeyond.com/sources/dnd/pbtso";
const GM_LOCATION_TEMPLATES=Object.freeze([
 ["place-misty-forest","迷霧森林","Misty Forest",["forest"],GM_MISTY_GEOGRAPHY],
 ["place-delimbiyr","德林比爾河","Delimbiyr River",["water"]],
 ["place-lizard-marsh","蜥蜴沼澤","Lizard Marsh",["swamp"],GM_SAVAGE_FRONTIER_INDEX],
 ["place-daggerford","匕首灘","Daggerford",["settlement"],GM_DAGGERFORD_GEOGRAPHY],
 ["place-julkoun","朱爾坤","Julkoun",["settlement","farm"],GM_SAVAGE_FRONTIER_INDEX],
 ["place-phandalin","凡達林","Phandalin",["settlement"],GM_PHANDALIN_GEOGRAPHY],
 ["place-sword-coast","劍灣","Sword Coast",["coast"],GM_PHANDALIN_GEOGRAPHY],
 ["place-firehammer-hold","火錘堡","Firehammer Hold",["mountain","cave"]],
 ["place-wave-echo-cave","波浪回音洞","Wave Echo Cave",["mountain","cave"],GM_PHANDELVER_INDEX],
 ["place-laughing-hollow","笑谷","Laughing Hollow",["forest","grass"]],
 ["place-qunlin","群林鎮","",["settlement"]],
 ["place-north-hills","北方丘陵","",["grass"]],
 // Phandelver waypoints: names from public WotC adventure indexes and overview.
 // https://www.dndbeyond.com/sources/dnd/lmop
 // https://www.dndbeyond.com/sources/dnd/pbtso
 // https://www.dndbeyond.com/posts/1558-guide-running-the-1st-chapter-of-phandelver-and
 // Chinese descriptions are quick navigation labels, not a new official translation.
 ["place-neverwinter","無冬城","Neverwinter",["settlement","coast"],GM_PHANDALIN_GEOGRAPHY],
 ["place-neverwinter-wood","無冬森林","Neverwinter Wood",["forest"],GM_SAVAGE_FRONTIER_INDEX],
 ["place-triboar-trail","三野豬小徑","Triboar Trail",["grass","forest"],GM_SAVAGE_FRONTIER_INDEX],
 ["place-sword-mountains","劍山山脈","Sword Mountains",["mountain","cold"],GM_PHANDALIN_GEOGRAPHY],
 ["place-cragmaw-hideout","哥布林藏身洞穴","Cragmaw Hideout",["cave","forest"],GM_PHANDELVER_INDEX],
 ["place-redbrand-hideout","紅標幫藏身處","Redbrand Hideout",["cave"],GM_PHANDELVER_INDEX],
 ["place-cragmaw-castle","哥布林古堡","Cragmaw Castle",["forest","ruin"],GM_PHANDELVER_INDEX],
 ["place-thundertree","雷樹鎮遺跡","Thundertree",["forest","ruin"],GM_PHANDELVER_INDEX],
 ["place-old-owl-well","老梟井","Old Owl Well",["grass","ruin"],GM_PHANDELVER_INDEX],
 ["place-conyberry","康尼莓村遺跡","Conyberry",["grass","ruin"],GM_PHANDELVER_INDEX],
 ["place-agatha-lair","阿加莎的住所","Agatha's Lair",["forest"],GM_PHANDELVER_INDEX],
 ["place-wyvern-tor","雙足飛龍岩","Wyvern Tor",["grass","mountain"],GM_PHANDELVER_INDEX],
 // Official geography names only; material projections remain GM house suggestions.
 ["place-waterdeep","深水城","Waterdeep",["settlement","coast"],GM_REALMS_TOUR],
 ["place-baldurs-gate","博德之門","Baldur's Gate",["settlement","coast","water"],GM_REALMS_GAZETTEER],
 ["place-candlekeep","燭堡","Candlekeep",["settlement","coast"],GM_REALMS_TOUR],
 ["place-mount-hotenow","霍特諾山","Mount Hotenow",["mountain","fire"],GM_REALMS_TOUR],
 ["place-icewind-dale","冰風谷","Icewind Dale",["cold","mountain","water","settlement"],GM_REALMS_GAZETTEER],
 ["place-ten-towns","十鎮","Ten-Towns",["settlement","cold","water"],GM_REALMS_GAZETTEER],
 ["place-sea-moving-ice","移動冰海","Sea of Moving Ice",["cold","coast"],GM_REALMS_GAZETTEER],
 ["place-calimshan","卡林珊","Calimshan",["desert","coast","settlement"],GM_REALMS_GAZETTEER],
 ["place-calimport","卡林港","Calimport",["settlement"],GM_REALMS_GAZETTEER],
 ["place-dalelands","谷地","Dalelands",["grass","forest","farm","ruin","settlement"],GM_REALMS_GAZETTEER],
 ["place-cormanthor","科曼索森林","Cormanthor",["forest","ruin"],GM_REALMS_GAZETTEER],
 ["place-myth-drannor","密斯卓諾","Myth Drannor",["ruin","forest"],GM_REALMS_GAZETTEER],
 ["place-chult","楚爾特","Chult",["forest","coast","ruin","wild"],GM_REALMS_OVERVIEW],
 ["place-port-nyanzaru","尼安薩魯港","Port Nyanzaru",["settlement","coast"],GM_REALMS_OVERVIEW],
 ["place-moonshae","月影群島","Moonshae Isles",["coast","forest","settlement","ruin"],GM_REALMS_GAZETTEER],
 ["place-underdark","幽暗地域","Underdark",["cave"],GM_REALMS_OVERVIEW],
 ["place-menzoberranzan","魔索布萊城","Menzoberranzan",["cave","settlement"],GM_REALMS_OVERVIEW],
 ["place-stormwreck-isle","風暴沉船島","Stormwreck Isle",["coast","ruin"],GM_REALMS_TOUR],
 // Official public adventure-index place names; Chinese labels and terrain shortcuts
 // are editorial GM suggestions, not official translations, drops, or adventure text.
 ["place-axeholm","斧堡","Axeholm",["mountain","cave","ruin"],GM_ICESPIRE_INDEX],
 ["place-butterskull-ranch","奶油顱骨牧場","Butterskull Ranch",["farm","grass"],GM_ICESPIRE_INDEX],
 ["place-circle-of-thunder","雷鳴石環","Circle of Thunder",["forest","ruin"],GM_ICESPIRE_INDEX],
 ["place-dragon-barrow","龍之墓丘","Dragon Barrow",["grass","ruin"],GM_ICESPIRE_INDEX],
 ["place-dwarven-excavation","矮人挖掘場","Dwarven Excavation",["mountain","ruin"],GM_ICESPIRE_INDEX],
 ["place-falcons-hunting-lodge","獵鷹狩獵小屋","Falcon's Hunting Lodge",["forest","wild"],GM_ICESPIRE_INDEX],
 ["place-gnomengarde","侏儒堡","Gnomengarde",["cave","settlement"],GM_ICESPIRE_INDEX],
 ["place-icespire-hold","冰尖峰堡","Icespire Hold",["mountain","cold","ruin"],GM_ICESPIRE_INDEX],
 ["place-loggers-camp","伐木工營地","Loggers' Camp",["forest","water"],GM_ICESPIRE_INDEX],
 ["place-mountains-toe-gold-mine","山趾金礦","Mountain's Toe Gold Mine",["mountain","cave"],GM_ICESPIRE_INDEX],
 ["place-shrine-of-savras","薩夫拉斯神殿","Shrine of Savras",["grass","ruin"],GM_ICESPIRE_INDEX],
 ["place-tower-of-storms","風暴之塔","Tower of Storms",["coast","ruin"],GM_ICESPIRE_INDEX],
 ["place-umbrage-hill","陰影丘","Umbrage Hill",["grass","settlement"],GM_ICESPIRE_INDEX],
 ["place-woodland-manse","林地宅邸","Woodland Manse",["forest","ruin"],GM_ICESPIRE_INDEX],
 ["place-high-moor","高沼地","High Moor",["swamp","grass"],GM_TROLLCLAWS_GEOGRAPHY],
 ["place-secomber","瑟康柏","Secomber",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-trollclaws","巨魔爪丘陵","Trollclaws",["grass","mountain","water"],GM_TROLLCLAWS_GEOGRAPHY],
 ["place-winding-water","蜿蜒河","Winding Water",["water"],GM_TROLLCLAWS_GEOGRAPHY],
 ["place-dragonspear-castle","龍矛堡","Castle Dragonspear",["ruin"],GM_TROLLCLAWS_GEOGRAPHY],
 ["place-boareskyr-bridge","波阿雷斯克橋","Boareskyr Bridge",["water","settlement"],GM_TROLLCLAWS_GEOGRAPHY],
 ["place-goldenfields","金色原野","Goldenfields",["farm","settlement"],GM_NORTH_TRADE],
 ["place-red-larch","紅落葉松鎮","Red Larch",["settlement"],GM_NORTH_TRADE],
 ["place-triboar","三野豬鎮","Triboar",["settlement"],GM_NORTH_TRADE],
 ["place-bryn-shander","布林山德","Bryn Shander",["settlement","cold"],GM_NORTH_TRADE],
 // Public northern geography names and settlement types; terrain suggestions are house guidance.
 ["place-amphail","安菲爾","Amphail",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-longsaddle","長鞍鎮","Longsaddle",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-mirabar","米拉巴","Mirabar",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-silverymoon","銀月城","Silverymoon",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-yartar","雅塔","Yartar",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-citadel-adbar","艾德巴堡","Citadel Adbar",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-citadel-felbarr","費爾巴堡","Citadel Felbarr",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-gauntlgrym","岡特格林","Gauntlgrym",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-ironmaster","鐵主鎮","Ironmaster",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-mithral-hall","秘銀廳","Mithral Hall",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-sundabar","桑達巴","Sundabar",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-thornhold","荊棘堡","Thornhold",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-mintarn","明塔恩","Mintarn",["coast","settlement"],GM_NORTH_SETTLEMENTS],
 ["place-northlander-isles","北地人群島","Northlander Isles",["coast","settlement"],GM_NORTH_SETTLEMENTS],
 ["place-orlumbor","奧倫博爾","Orlumbor",["coast","settlement"],GM_NORTH_SETTLEMENTS],
 ["place-southern-isles","南方群島","Southern Isles",["coast","settlement"],GM_NORTH_SETTLEMENTS],
 ["place-evermeet","永聚島","Evermeet",["coast","settlement"],GM_NORTH_SETTLEMENTS],
 ["place-darkhold","暗堡","Darkhold",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-elturel","艾爾托瑞爾","Elturel",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-evereska","艾維瑞斯卡","Evereska",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-hartsvale","哈茨谷","Hartsvale",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-helms-hold","海姆堡","Helm's Hold",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-hardbuckler","哈德巴克勒","Hardbuckler",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-luskan","路斯坎","Luskan",["settlement"],GM_NORTH_SETTLEMENTS],
 ["place-trielta-hills","崔爾塔丘陵","Trielta Hills",["grass"],GM_NORTH_SETTLEMENTS],
 ["place-uthgardt-lands","烏斯伽部族領地","Uthgardt Lands",["wild"],GM_NORTH_SETTLEMENTS],
 ["place-gracklstugh","格拉克斯圖格","Gracklstugh",["cave","settlement"],GM_NORTH_SETTLEMENTS],
 ["place-mantol-derith","曼托爾德瑞斯","Mantol-Derith",["cave","settlement"],GM_NORTH_SETTLEMENTS],
 ["place-blingdenstone","布靈登石城","Blingdenstone",["cave","settlement"],GM_NORTH_SETTLEMENTS],
 ["place-greenest","綠鎮","Greenest",["settlement"],GM_NORTH_SETTLEMENTS],
 // Public place names only; terrain shortcuts remain DM-adjudicated house suggestions.
 ["place-bremen","布萊門","Bremen",["settlement","cold"],GM_ICEFROST_INDEX],
 ["place-caer-dineval","迪內瓦堡","Caer-Dineval",["settlement","cold"],GM_ICEFROST_INDEX],
 ["place-caer-konig","柯尼格堡","Caer-Konig",["settlement","cold"],GM_ICEFROST_INDEX],
 ["place-dougans-hole","道根洞鎮","Dougan's Hole",["settlement","cold"],GM_ICEFROST_INDEX],
 ["place-easthaven","東港鎮","Easthaven",["settlement","cold"],GM_ICEFROST_INDEX],
 ["place-good-mead","蜜酒鎮","Good Mead",["settlement","cold"],GM_ICEFROST_INDEX],
 ["place-lonelywood","孤木鎮","Lonelywood",["settlement","cold"],GM_ICEFROST_INDEX],
 ["place-targos","塔戈斯","Targos",["settlement","cold"],GM_ICEFROST_INDEX],
 ["place-termalaine","特馬蘭","Termalaine",["settlement","cold"],GM_ICEFROST_INDEX],
 ["place-high-hall","博德之門高廳","High Hall",["settlement"],GM_REALMS_GAZETTEER],
 ["place-wyrms-crossing","龍橋","Wyrm's Crossing",["settlement"],GM_REALMS_GAZETTEER],
 ["place-wyrms-rock","飛龍岩堡","Wyrm's Rock",["settlement"],GM_REALMS_GAZETTEER],
 ["place-basilisk-gate","蛇怪門","Basilisk Gate",["settlement"],GM_REALMS_GAZETTEER],
 ["place-black-dragon-gate","黑龍門","Black Dragon Gate",["settlement"],GM_REALMS_GAZETTEER],
 ["place-dusthawk-hill","塵鷹丘","Dusthawk Hill",["grass"],GM_REALMS_GAZETTEER],
 ["place-riverveins","河脈洞窟","Riverveins",["coast","cave"],GM_REALMS_GAZETTEER],
 ["place-calim-desert","卡林沙漠","Calim Desert",["desert"],GM_REALMS_GAZETTEER],
 ["place-memnon","梅姆農","Memnon",["settlement","coast"],GM_REALMS_GAZETTEER],
 ["place-burin-bir","布林比爾","Burin Bir",["settlement"],GM_REALMS_GAZETTEER],
 ["place-gozva-ka","戈茲瓦卡","Gozva Ka",["settlement","desert"],GM_REALMS_GAZETTEER],
 ["place-miziltep","米茲爾特普","Miziltep",["settlement"],GM_REALMS_GAZETTEER],
 ["place-lake-sember","森伯湖","Lake Sember",["water"],GM_REALMS_GAZETTEER],
 ["place-shadowdale","影谷","Shadowdale",["settlement"],GM_REALMS_GAZETTEER],
 ["place-archendale","拱谷","Archendale",["settlement"],GM_REALMS_GAZETTEER],
 ["place-semberholme","森伯霍姆","Semberholme",["forest","settlement"],GM_REALMS_GAZETTEER],
 ["place-tangled-trees","盤根林","Tangled Trees",["forest","settlement"],GM_REALMS_GAZETTEER],
 ["place-reghed-glacier","雷格德冰河","Reghed Glacier",["cold"],GM_REALMS_GAZETTEER],
 ["place-kelvins-cairn","凱爾文山","Kelvin's Cairn",["mountain","cold","cave"],GM_REALMS_GAZETTEER],
 ["place-spine-of-the-world","世界之脊","Spine of the World",["mountain","cold"],GM_REALMS_GAZETTEER],
 ["place-caer-allisyn","艾莉辛島","Caer Allisyn",["coast","ruin"],GM_REALMS_GAZETTEER],
 ["place-alaron","阿拉隆島","Alaron",["coast","settlement"],GM_REALMS_GAZETTEER],
 ["place-kressilac","克雷西拉克","Kressilac",["coast"],GM_REALMS_GAZETTEER],
 ["place-moray","莫雷島","Moray",["coast","wild"],GM_REALMS_GAZETTEER],
 ["place-maelstrom","巨漩渦","Maelstrom",["coast"],GM_REALMS_GAZETTEER],
 ["place-gwynneth","格溫尼斯島","Gwynneth",["coast"],GM_REALMS_GAZETTEER],
 ["place-omans-isle","奧曼島","Oman's Isle",["coast"],GM_REALMS_GAZETTEER],
 // Thay geographic names from the official public 2026 overview.
 // Chinese labels and terrain-to-material mappings are editorial house suggestions, not official loot.
 ["place-thay","塞爾","Thay",["desert","farm","mountain","settlement"],GM_THAY_GEOGRAPHY],
 ["place-lower-thay","下塞爾","Lower Thay",["farm"],GM_THAY_GEOGRAPHY],
 ["place-thayan-plateau","塞爾高原","Thayan Plateau",["grass","settlement"],GM_THAY_GEOGRAPHY],
 ["place-thaymount","塞爾山","Thaymount",["mountain"],GM_THAY_GEOGRAPHY],
 ["place-alaor","阿拉奧群島","The Alaor",["coast","settlement"],GM_THAY_GEOGRAPHY],
 ["place-ala-city","阿拉城","Ala City",["coast","settlement"],GM_THAY_GEOGRAPHY],
 ["place-alaor-major","大阿拉奧島","Alaor Major",["coast"],GM_THAY_GEOGRAPHY],
 ["place-delhumide","德爾胡米德","Delhumide",["farm","ruin"],GM_THAY_GEOGRAPHY],
 ["place-eltabbar","艾爾塔巴","Eltabbar",["settlement"],GM_THAY_GEOGRAPHY],
 ["place-gauros","高羅斯","Gauros",["mountain"],GM_THAY_GEOGRAPHY],
 ["place-fort-gar","加爾堡","Fort Gar",["settlement"],GM_THAY_GEOGRAPHY],
 ["place-lapendrar","拉彭德拉","Lapendrar",["farm","settlement"],GM_THAY_GEOGRAPHY],
 ["place-escalant","艾斯卡蘭特","Escalant",["settlement"],GM_THAY_GEOGRAPHY],
 ["place-amruthar","阿姆魯薩爾","Amruthar",["settlement"],GM_THAY_GEOGRAPHY],
 ["place-priador","普里亞多","Priador",["settlement"],GM_THAY_GEOGRAPHY],
 ["place-bezantur","貝贊圖爾","Bezantur",["settlement"],GM_THAY_GEOGRAPHY],
 ["place-pyarados","皮亞拉多斯","Pyarados",["mountain","cave","settlement"],GM_THAY_GEOGRAPHY],
 ["place-sunrise-mountains","日出山脈","Sunrise Mountains",["mountain","cave"],GM_THAY_GEOGRAPHY],
 ["place-surthay","蘇爾塞爾","Surthay",["swamp"],GM_THAY_GEOGRAPHY],
 ["place-surmarsh","蘇爾沼澤","Surmarsh",["swamp"],GM_THAY_GEOGRAPHY],
 ["place-szul","蘇爾","Szul",["settlement"],GM_THAY_GEOGRAPHY],
 ["place-thay-citadel","塞爾山要塞","The Citadel",["settlement","mountain"],GM_THAY_GEOGRAPHY],
 ["place-thazalhar","薩扎爾哈爾","Thazalhar",["settlement"],GM_THAY_GEOGRAPHY],
 ["place-thazalhar-station","薩扎爾哈爾驛站","Thazalhar Station",["settlement"],GM_THAY_GEOGRAPHY],
 ["place-tyraturos","泰拉圖羅斯","Tyraturos",["settlement"],GM_THAY_GEOGRAPHY],
 ["place-high-road-thay","塞爾高路","High Road",["settlement"],GM_THAY_GEOGRAPHY]
]);
// Exact XMM death/return traits: do not infer from type or revival alone.
// Optional preparation actions, not a rule-mandated proficiency, DC, or fixed result.
const GM_MATERIAL_HINTS=Object.freeze({
 "草藥":"自然辨識、求生尋找；確認適合生長的環境。",
 "礦石":"調查礦脈或露頭；由合適工具或工坊採集。",
 "鍊金試劑":"找材料商或已存在的殘留物；由 DM 確認可用性。",
 "附魔素材":"奧秘辨識魔力；確認可保存的遺留物或交易來源。",
 "木材皮革":"尋找自然脫落或可利用的完整原料；依工坊處理。",
 "食材":"求生尋找食材，或向商店購入；先確認可食用性。",
 "魔物素材":"核對怪物來源，只登記 DM 核准的實際素材。"
});
// Only exact, checked Gear entries are recoverable candidates (not attack names).
// https://www.dndbeyond.com/sources/dnd/br-2024/how-to-use-a-monster
// https://www.dndbeyond.com/sources/dnd/br-2024/creature-stat-blocks
// Complete 45 Gear entries from the CC-BY-4.0 SRD 5.2.1, source PDF page.
 // https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf
const GM_GEAR_SRD="https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf";
// Additional public 2024 Basic Rules stat blocks, not part of the SRD. Names,
// AC/HP and presence of the Gear field cross-checked against exact XMM IDs.
const GM_GEAR_PUBLIC="https://www.dndbeyond.com/sources/dnd/br-2024/creature-stat-blocks";
const GM_PUBLIC_GEAR_CHECKS=Object.freeze({
 "bullywug-bog-sage":["材料包","BullywugBogSage"],"bullywug-warrior":[null,"BullywugWarrior"],
 "carrion-crawler":[null,"CarrionCrawler"],"nothic":[null,"Nothic"],"slaad-tadpole":[null,"SlaadTadpole"]
});

const GM_EQUIPMENT_HINTS=Object.freeze({
 "assassin":["輕弩、短劍、鑲釘皮甲",260],"bandit":["皮甲、輕弩、彎刀",261],"bandit-captain":["手槍、彎刀、鑲釘皮甲",262],"berserker":["巨斧、獸皮甲",263],
 "bugbear-stalker":["鍊甲衫、標槍 ×6、晨星",271],"bugbear-warrior":["獸皮甲、輕錘 ×3",272],"centaur-trooper":["胸甲、長弓、長槍",272],"commoner":["棍棒",275],
 "cultist":["皮甲、鐮刀",278],"cultist-fanatic":["聖徽、皮甲",278],"druid":["鑲釘皮甲",282],"ettin":["戰斧、晨星",284],"gladiator":["盾牌、矛 ×3、鑲釘皮甲",289],
 "goblin-minion":["匕首 ×3",290],"goblin-warrior":["皮甲、彎刀、盾牌、短弓",290],"goblin-boss":["鍊甲衫、彎刀、盾牌、短弓",290],
 "guard":["鍊甲衫、盾牌、矛",296],"guard-captain":["胸甲、標槍 ×6、長劍、盾牌",296],"hobgoblin-warrior":["半身板甲、長弓、長劍、盾牌",298],"hobgoblin-captain":["巨劍、半身板甲、長弓",299],
 "knight":["巨劍、重弩、全身板甲",302],"kobold-warrior":["匕首 ×3",302],"lich":["材料包",304],"mage":["魔杖",305],"archmage":["魔杖",305],"noble":["胸甲、刺劍",312],"ogre":["巨棒、標槍 ×3",312],
 "pirate":["匕首 ×6、皮甲",314],"pirate-captain":["手槍、刺劍",314],"priest-acolyte":["鍊甲衫、聖徽、釘頭錘",316],"priest":["鍊甲衫、聖徽、釘頭錘",316],
 "scout":["皮甲、長弓、短劍",322],"skeleton":["短弓、短劍",325],"spy":["手弩、短劍、盜賊工具",329],"tough":["重弩、皮甲、釘頭錘",332],"tough-boss":["鍊甲、重弩、戰錘",332],
 "vampire-familiar":["匕首 ×10",334],"warrior-infantry":["鍊甲衫、矛",336],"warrior-veteran":["巨劍、重弩、板條甲",337],
 "werebear":["手斧 ×4",337],"wereboar":["標槍 ×6",338],"wererat":["手弩",338],"weretiger":["長弓",339],"werewolf":["長弓",339],"wight":["鑲釘皮甲",341]
});
const GM_NONRETRIEVABLE_GEAR=Object.freeze({"merrow":["魚叉",308],"fire-giant":["火焰劍、投擲鎚",285]});
// 285 SRD 5.2.1 stat blocks without Gear, exact canonical name + AC + HP checked.
// This is an absence in the source, NOT a denial of DM-adjudicated loot or house materials.
const GM_SRD_NO_GEAR=Object.freeze({
 "aboleth":258,"air-elemental":258,"animated-armor":259,"animated-flying-sword":259,"animated-rug-of-smothering":259,"ankheg":259,
 "awakened-shrub":260,"awakened-tree":260,"axe-beak":260,"azer-sentinel":261,"balor":261,"barbed-devil":262,
 "basilisk":262,"bearded-devil":262,"behir":263,"black-dragon-wyrmling":263,"young-black-dragon":264,"adult-black-dragon":264,
 "ancient-black-dragon":265,"black-pudding":265,"blink-dog":266,"blue-dragon-wyrmling":266,"young-blue-dragon":266,"adult-blue-dragon":266,
 "ancient-blue-dragon":267,"bone-devil":267,"brass-dragon-wyrmling":268,"young-brass-dragon":268,"adult-brass-dragon":268,"ancient-brass-dragon":269,
 "bronze-dragon-wyrmling":269,"young-bronze-dragon":270,"adult-bronze-dragon":270,"ancient-bronze-dragon":271,"bulette":272,"chain-devil":272,
 "chimera":273,"chuul":273,"clay-golem":274,"cloaker":274,"cloud-giant":275,"cockatrice":275,
 "copper-dragon-wyrmling":275,"young-copper-dragon":276,"adult-copper-dragon":276,"ancient-copper-dragon":277,"couatl":277,"swarm-of-crawling-claws":278,
 "darkmantle":278,"death-dog":279,"deva":279,"djinni":280,"doppelganger":280,"dragon-turtle":281,
 "dretch":281,"drider":281,"dryad":282,"earth-elemental":282,"efreeti":283,"erinyes":283,
 "ettercap":284,"fire-elemental":284,"fire-giant":285,"flesh-golem":285,"frost-giant":285,"shrieker-fungus":286,
 "violet-fungus":286,"gargoyle":286,"gelatinous-cube":286,"ghast":287,"ghost":287,"ghoul":288,
 "gibbering-mouther":288,"glabrezu":289,"gnoll-warrior":289,"gold-dragon-wyrmling":290,"young-gold-dragon":291,"adult-gold-dragon":291,
 "ancient-gold-dragon":292,"gorgon":292,"gray-ooze":293,"green-dragon-wyrmling":293,"young-green-dragon":293,"adult-green-dragon":294,
 "ancient-green-dragon":294,"green-hag":295,"grick":295,"griffon":295,"grimlock":296,"guardian-naga":296,
 "half-dragon":297,"harpy":297,"hell-hound":297,"hezrou":298,"hill-giant":298,"hippogriff":298,
 "homunculus":299,"horned-devil":299,"hydra":300,"ice-devil":300,"imp":300,"incubus":301,
 "invisible-stalker":301,"iron-golem":302,"kraken":303,"lamia":303,"lemure":304,"magmin":305,
 "manticore":306,"marilith":306,"medusa":306,"dust-mephit":307,"ice-mephit":307,"magma-mephit":307,
 "steam-mephit":308,"merfolk-skirmisher":308,"merrow":308,"mimic":308,"minotaur-of-baphomet":309,"mummy":309,
 "mummy-lord":309,"nalfeshnee":310,"night-hag":311,"nightmare":311,"ochre-jelly":312,"oni":312,
 "otyugh":313,"owlbear":313,"pegasus":313,"phase-spider":313,"pit-fiend":314,"planetar":315,
 "pseudodragon":316,"purple-worm":316,"quasit":317,"rakshasa":317,"red-dragon-wyrmling":318,"young-red-dragon":318,
 "adult-red-dragon":318,"ancient-red-dragon":319,"remorhaz":319,"roc":320,"roper":320,"rust-monster":320,
 "sahuagin-warrior":321,"salamander":321,"satyr":321,"sea-hag":322,"shadow":322,"shambling-mound":323,
 "shield-guardian":323,"silver-dragon-wyrmling":324,"young-silver-dragon":324,"adult-silver-dragon":324,"ancient-silver-dragon":325,"warhorse-skeleton":326,
 "minotaur-skeleton":326,"solar":326,"specter":327,"sphinx-of-wonder":327,"sphinx-of-lore":327,"sphinx-of-valor":328,
 "spirit-naga":329,"sprite":329,"stirge":329,"stone-giant":330,"stone-golem":330,"storm-giant":330,
 "succubus":331,"tarrasque":331,"treant":333,"troll":333,"troll-limb":333,"unicorn":334,
 "vampire-spawn":334,"vampire":335,"vrock":336,"water-elemental":337,"white-dragon-wyrmling":339,"young-white-dragon":340,
 "adult-white-dragon":340,"ancient-white-dragon":341,"will-o-wisp":341,"winter-wolf":342,"worg":342,"wraith":342,
 "wyvern":343,"xorn":343,"zombie":343,"ogre-zombie":344,"allosaurus":344,"ankylosaurus":344,
 "ape":344,"archelon":344,"baboon":345,"badger":345,"bat":345,"black-bear":345,
 "blood-hawk":345,"boar":346,"brown-bear":346,"camel":346,"cat":346,"constrictor-snake":346,
 "crab":347,"crocodile":347,"deer":347,"dire-wolf":347,"draft-horse":347,"eagle":348,
 "elephant":348,"elk":348,"flying-snake":348,"frog":348,"giant-ape":349,"giant-badger":349,
 "giant-bat":349,"giant-boar":349,"giant-centipede":349,"giant-constrictor-snake":350,"giant-crab":350,"giant-crocodile":350,
 "giant-eagle":350,"giant-elk":351,"giant-fire-beetle":351,"giant-frog":351,"giant-goat":351,"giant-hyena":352,
 "giant-lizard":352,"giant-octopus":352,"giant-owl":352,"giant-rat":353,"giant-scorpion":353,"giant-seahorse":353,
 "giant-shark":353,"giant-spider":353,"giant-toad":354,"giant-venomous-snake":354,"giant-vulture":354,"giant-wasp":354,
 "giant-weasel":355,"giant-wolf-spider":355,"goat":355,"hawk":355,"hippopotamus":355,"hunter-shark":356,
 "hyena":356,"jackal":356,"killer-whale":356,"lion":356,"lizard":357,"mammoth":357,
 "mastiff":357,"mule":357,"octopus":357,"owl":358,"panther":358,"piranha":358,
 "plesiosaurus":358,"polar-bear":359,"pony":359,"pteranodon":359,"rat":359,"raven":359,
 "reef-shark":360,"rhinoceros":360,"riding-horse":360,"saber-toothed-tiger":360,"scorpion":360,"seahorse":361,
 "spider":361,"swarm-of-bats":361,"swarm-of-insects":361,"swarm-of-piranhas":362,"swarm-of-rats":362,"swarm-of-ravens":362,
 "swarm-of-venomous-snakes":362,"tiger":363,"triceratops":363,"tyrannosaurus-rex":363,"venomous-snake":363,"vulture":363,
 "warhorse":364,"weasel":364,"wolf":364
});
// DMG item forms use existing creature stat blocks but revert instead of leaving remains.
const GM_FIGURINE_FORMS=Object.freeze({
 "giant-fly|xdmg":["figurine-of-wondrous-power-ebony-fly|xdmg","黑檀蒼蠅"],
 "griffon|xmm":["figurine-of-wondrous-power-bronze-griffon|xdmg","青銅獅鷲"],
 "lion|xmm":["figurine-of-wondrous-power-golden-lions|xdmg","黃金獅子"],
 "giant-goat|xmm":["figurine-of-wondrous-power-ivory-goats|xdmg","象牙山羊"],
 "riding-horse|xmm":["figurine-of-wondrous-power-ivory-goats|xdmg","象牙山羊（旅行形態沿用騎乘馬數值）"],
 "elephant|xmm":["figurine-of-wondrous-power-marble-elephant|xdmg","大理石象"],
 "mastiff|xmm":["figurine-of-wondrous-power-onyx-dog|xdmg","瑪瑙狗狗"],
 "giant-owl|xmm":["figurine-of-wondrous-power-serpentine-owl|xdmg","蛇紋石鴞"],
 "raven|xmm":["figurine-of-wondrous-power-silver-raven|xdmg","白銀渡鴉"],
 "nightmare|xmm":["figurine-of-wondrous-power-obsidian-steed|xdmg","黑曜石駒"]
});
// Encounter-specific aftermath; revival alone never proves that a corpse disappears.
const GM_AFTERMATH_CONTEXT=Object.freeze({
 // Remaining XMM records: document a specific reason, never invent a corpse drop,
 // upgrade an attack into equipment, or presume a creature's off-plane remains.
 "crawling-claw|xmm":"蠕行之爪是活化的不死肢體，暗蝕攻擊不是可保存的幽魂殘響；無固定素材。",
 "larva|xmm":"幼蟲魔的啃咬造成暗蝕傷害，不等於可採集的毒腺或幽魂殘響；無固定素材。",
 "manes|xmm":"原魔的爪擊不是特殊材料品質證明；原生位面與實際殘留仍待 DM 裁定，不提供固定素材。",
 "slaad-tadpole|xmm":"史拉蟾蝌蚪的魔法抗性和啃咬不是毒腺或抗魔材料；不把魔寵形態作採集點，無固定素材。",
 "dretch|xmm":"怯魔的惡臭雲是有時限的生物效果，不是可裝瓶的現成毒藥；無固定素材。",
 "zombie|xmm":"喪屍的不死堅韌不是巨魔再生組織；腐壞遺骸不視為一般食材或可用皮革。",
 "jackalwere|xmm":"化形胡狼的睡眠凝視是能力，變形亦不保證取得天然皮料；無固定素材。",
 "warhorse-skeleton|xmm":"骷髏戰馬的蹄擊不是天然馬皮或野味來源；無固定素材。",
 "ghoul|xmm":"食屍鬼的暗蝕啃咬與麻痺爪擊是攻擊效果，不是現成毒藥或食材；無固定素材。",
 "imp|xmm":"小惡魔的毒刺造成毒素傷害，但魔寵、變形或邪魔攻擊不證明有可保持的毒腺；無固定素材。",
 "lacedon-ghoul|xmm":"食屍水鬼的寒冷咬擊不等於元素冰核；其不死遺骸不是河魚食材，無固定素材。",
 "manes-vaporspawn|xmm":"原魔汽化體的致病蒸氣及暗蝕爪擊不是可裝瓶的毒藥或幽魂殘響；無固定素材。",
 "quasit|xmm":"夸塞魔的中毒、恐懼及變形效果不等於可採集毒腺；召喚魔寵不採集，無固定素材。",
 "ghast|xmm":"妖鬼的惡臭、暗蝕啃咬及麻痺爪擊不是可保存的藥劑或附魔；無固定素材。",
 "merrow|xmm":"邁羅人魚的啃咬使目標中毒，不等於可保存的毒腺；魚叉攻擊也不證明可回收成品，無固定素材。",
 "minotaur-skeleton|xmm":"骷髏牛頭人的角擊和骨骼不是活體厚皮革或肉料；無固定素材。",
 "spined-devil|xmm":"棘魔帶火焰的尾刺與魔叉攻擊不等於火元素核心或可回收的魔法武器；無固定素材。",
 "bearded-devil|xmm":"須魔的髭刺使目標中毒，特殊長柄攻擊亦不等於可回收毒藥或魔法裝備；無固定素材。",
 "doppelganger|xmm":"變形怪的駭人面貌、讀心和變形能力不是可回收的幻膜或可永久變形的物品；無固定素材。",
 "minotaur-of-baphomet|xmm":"巴弗滅的牛頭人帶暗蝕的深淵長柄武器攻擊與角擊，不等於魔法武器或核准皮料；無固定素材。",
 "mummy|xmm":"木乃伊的腐朽拳與恐怖凝視不等於可使用的詛咒材料；腐朽布料未證實符合原配方。",
 "bone-naga|xmm":"骸骨納迦的暗蝕咬擊、凝視及施法是能力，不是毒腺或可保存的現成法術；無固定素材。",
 "incubus|xmm":"夢魔的心靈接觸、詛咒與魅魔形態是超自然能力，不等於可回收魔法精華；無固定素材。",
 "lamia|xmm":"拉迷亞的心靈爪擊與腐化接觸不是可保存的詛咒藥劑，也不證明有合格魔獸皮革；無固定素材。",
 "succubus|xmm":"魅魔的魅惑、汲取之吻及夢魔形態是能力，不是可採集的永久魅惑精華；無固定素材。",
 "beholder-zombie|xmm":"眼魔喪屍的不死堅韌與眼射線不等於可採集且保留魔力的眼球或毒藥；無固定素材。",
 "cambion|xmm":"坎比翁的火焰射線不是實體元素火核；不把施法與爪擊當成材料，無固定素材。",
 "red-slaad|xmm":"史拉紅蟾的注入爪擊涉及活體寄生危險；再生不是巨魔專屬組織，無固定安全素材。",
 "vampire-spawn|xmm":"初生吸血鬼的啃咬與吸血是攻擊效果；不把被害者血液、陽光傷害或不死遺骸當成固定材料。",
 "ghast-gravecaller|xmm":"妖鬼墳語者的惡臭與恐怖暗蝕是能力，不等於安全鍊金殘質或可使用的法術卷軸；無固定素材。",
 "blue-slaad|xmm":"史拉藍蟾變異爪擊造成毒素傷害，其變異效果不是現成毒藥；再生也不等於巨魔組織，無固定素材。",
 "oni|xmm":"惡鬼再生、夢魘射線和變形不等於巨魔再生組織、夢境蓮或合格皮料；無固定素材。",
 "green-slaad|xmm":"史拉綠蟾的混沌杖造成力場傷害，攻擊不等於可回收成品；再生不是巨魔組織，無固定素材。",
 "vampire-nightbringer|xmm":"吸血夜魘的寒冷暗影打擊不是元素冰核，吸血也不保證可保存的特種血液；無固定素材。",
 "fire-giant|xmm":"火巨人的火焰劍及投錘是特殊攻擊，不等於可回收魔法武器或元素火核；無固定素材。",
 "gray-slaad|xmm":"史拉灰蟾的暗蝕混沌爪與再生不是幽魂殘響或巨魔再生組織；無固定素材。",
 "death-slaad|xmm":"史拉亡蟾的暗蝕混沌刃、施法與再生不等於可回收的魔法物品或巨魔組織；無固定素材。",
 "death-knight-aspirant|xmm":"死亡騎士志從的恐懼刃、地獄火球與不死軍令是怪物能力，不等於可回收武器或元素火核；無固定素材。",
 "death-tyrant|xmm":"亡眼暴君的多種眼射線與不死能力不是可回收的眼球附魔、毒藥或石化材料；無固定素材。",
 "raven|xmm":"自然渡鴉屬微型鳥類，不等於巨禽羽毛所需的尺寸及材質；無固定素材，魔寵不採集。",
 "mastiff|xmm":"自然獒犬為家養夥伴時不視為採集點，普通啃咬也不證明厚皮革材質等級；無固定素材。",

 // XMM identity-specific notes: an attack or magical power does not establish a material.
 "flumph|xmm":"呋嚕的觸手造成酸蝕傷害，臭液另有氣味效果；不是同一種已證實的材料。僅自願提供且經確認的安全酸蝕殘質可作房規建議。",
 "awakened-shrub|xmm":"啟蒙灌木有語言與心智，小型枝葉不是現有硬木原木配方所需品質；不把有意識的植株當成固定採集物。",
 "frog|xmm":"微型青蛙可兩棲跳躍，不是河魚，沒有指定毒性素材或固定食材產量；魔寵不能採集。",
 "twig-blight|xmm":"枯枝怪為小型植物，細枝不是已證實合格的硬木原木；未解除腐化與活動危險前不採集，無固定素材。",
 "needle-blight|xmm":"枯針怪的針刺是攻擊，不等於可製作的巨蛛絲或木料；無固定素材，DM 依實際失活殘質裁定。",
 "vine-blight|xmm":"枯藤怪可纏繞及施展糾纏術；藤蔓不是硬木原木，亦不直接保留法術效果，無固定素材。",
 "grimlock|xmm":"幽邃盲族具有盲視，骨棒造成心靈傷害；能力不是可採集的感知或心靈材料，無固定素材。",
 "darkmantle|xmm":"暗幕魔獸的魔法黑暗依賴專注，不等於可保存的影霧菇或遮蔽附魔；無固定素材。",
 "piercer|xmm":"石錐怪的掉落攻擊與攀爬不是礦石或石英晶簇；未證實其外質符合既有材料品質。",
 "gibbering-mouther|xmm":"囈語之口的致盲唾沫造成光耀傷害，不是酸蝕殘質或毒藥；無固定素材。",
 "grick|xmm":"穴居攫怪的喙與觸手攻擊不是毒腺、巨蛛絲或魔物甲殼；尚無符合現有配方的固定素材。",
 "grick-ancient|xmm":"遠古穴居攫怪的巨大觸手與喙不等於已證實的特殊材料品質；尚無固定素材。",
 "otyugh|xmm":"食腐獸咬擊引起中毒狀態，不等於存在可安全保存的毒腺或可用毒藥；無固定素材。",
 "intellect-devourer|xmm":"噬腦怪的智力感應與奪取身體是生物能力，不是可保存的感知附魔或奧術精華；也不採集宿主。",
 "mind-flayer|xmm":"奪心魔的觸手與心靈震爆是心靈攻擊，不等於能回收施法或奪心能力的材料；無固定素材。",
 "mind-flayer-arcanist|xmm":"奪心魔奧術師的遠近觸手傷害、傳送及施法不是可回收的法術物品；無固定素材。",
 "beholder|xmm":"眼魔的各種魔法射線不是可直接採集並繼承效果的眼球、毒藥或石化藥劑；無固定素材。",
 "spectator|xmm":"觀察者眼魔的混亂、麻痺、恐懼與創傷射線不是可保存的附魔成品；無固定素材。",
 "half-dragon|xmm":"半龍的龍族血統和吐息種類不等於特定真龍的鱗片品質，不視為十色龍鱗來源。",
 "dragon-turtle|xmm":"龍龜的蒸汽吐息造成火焰傷害；吐息不是元素火核，龜殼亦不等同十色真龍鱗片或魔物幾丁質甲殼。",
 "kraken|xmm":"克拉肯有閃電攻擊與巨型觸手，但閃電能力不是可回收的元素雷核；觸手不等同巨蛛絲，無固定素材。",
 "tarrasque|xmm":"泰拉斯奎的反射甲殼具有特殊防護；並不等於現有魔物幾丁質甲殼，也不視為魔法反射裝備成品，無固定素材。",

 // Ordinary fauna: anatomy/action names never prove the required material quality.
 "baboon|xmm":"小型狒狒的啃咬及協同攻擊不是皮料品質的依據；無固定素材，魔寵不可採集。",
 "badger|xmm":"微型獾的毛皮不等於既有厚皮革配方需要的品質；無固定素材。",
 "bat|xmm":"蝙蝠是微型飛行野獸，膜翼與啃咬不是巨禽羽毛或毒性材料。",
 "cat|xmm":"貓的跳躍及爪擊不是可回收素材；家養或魔寵個體不視為採集點。",
 "eagle|xmm":"普通鷹是小型野獸，不等於巨鷹，不保證羽毛符合巨禽羽毛；無固定素材。",
 "hawk|xmm":"微型隼的察覺與爪擊不是巨禽羽毛的品質依據。",
 "jackal|xmm":"小型胡狼的啃咬與隱匿不是特殊皮料，厚皮革品質未證實。",
 "lizard|xmm":"微型蜥蜴的攀爬能力不是蛛絲或真龍鱗片來源；不套巨蜥掉落。",
 "owl|xmm":"微型貓頭鷹的飛越特性不能證明巨禽羽毛品質，不視為巨鴞來源。",
 "rat|xmm":"普通老鼠的敏捷及啃咬不是毒性樣本或食材來源；無固定素材。",
 "vulture|xmm":"普通禿鷲不等於巨禿鷲，實際羽毛尺寸未證實，無固定素材。",
 "weasel|xmm":"微型鼬的毛皮不等於厚皮革品質，無固定素材。",
 "blood-hawk|xmm":"小型血鷹的協同喙啄不是吸血試劑，也不保證有巨羽；無固定素材。",
 "giant-rat|xmm":"巨鼠雖名為巨，數值仍是小型野獸；普通啃咬不等於可保存毒性或足量皮革、食材。",
 "giant-bat|xmm":"大型巨蝙蝠的膜翼不是羽毛或斗篷怪幻膜，不自動推定有厚皮革品質。",
 "ape|xmm":"猿的拳擊及投石不是巨魔再生組織或礦石；無固定素材。",
 "giant-ape|xmm":"巨猿的投岩與跳躍不是可保存的成品效果，投擲石不證明存在礦石。",
 "pteranodon|xmm":"翼龍是中型野獸而非魔法龍類；飛越能力不是羽毛或皮膜原料，無固定龍鱗。",
 "stirge|xmm":"蚊蝠以刺喙附著並造成特殊傷害，這不是自身毒藥或血液原料；受害者的血也不是固定採集素材。",

 // Intelligent Fey and Celestials: stat-block effects are not harvestable items.
 "blink-dog|xmm":"瞬移與語言能力不等於可保存的素材；不採集召喚魔寵或變形個體，無固定來源。",
 "worg|xmm":"座狼是能交流的智慧生物，咬擊的特殊效果不等於可收集的材料；不視為一般野獸皮革固定掉落。",
 "pixie|xmm":"皮克精的妖精粉塵攻擊不等於可保存的奧術塵或現成毒藥，無固定來源。",
 "pixie-wonderbringer|xmm":"皮克妙妙精的魔法粉塵可產生特殊效果，不等於可採集的奧術塵或毒藥，無固定來源。",
 "sprite|xmm":"魔法弓、心靈探視和隱形並不是現成素材；魔寵形態不能反覆採集。",
 "satyr|xmm":"半羊人的嘲諷與蹄擊不是可保存素材，尚無適用配方。",
 "satyr-revelmaster|xmm":"歌聲產生的魅惑或恐慌不是可回收的魔法材料，無固定來源。",
 "centaur-warden|xmm":"森林杖攻擊中的毒素及陽光射線不是現成毒藥或可自動入庫的法杖。",
 "sea-hag|xmm":"惡形、死亡凝視與幻象不是實體製作材料，無固定來源。",
 "green-hag|xmm":"擬聲與帶毒利爪不等於現成毒藥，無固定採集素材。",
 "giant-elk|xmm":"巨赤鹿是天界生物而非普通野獸；光耀猛撞不是鹿肉或龍角的固定來源。",
 "unicorn|xmm":"獨角獸的光耀攻擊和祝福並不是保證取得角或療癒試劑的依據；無固定來源。",
 "sphinx-of-wonder|xmm":"奇蹟斯芬克斯體型微小，可作魔寵；不是現成巨禽羽毛來源，無固定素材。",
 "animal-lord|xmm":"召出的動物靈體會消失，不能反覆採集；獸主的外形不是其他野獸固定掉落的依據。",
 "empyrean|xmm":"神聖武器與神力射線是攻擊特性，不是固定掉落的武器或精華。",
 "empyrean-iota|xmm":"至高天微塵可穿越物體，不是可以直接收集的粉末或附魔材料。",
 "faerie-dragon-youth|xmm":"妖精龍青年體的歡愉吐息與隱形不等於可保存的材料，不依顏色假定龍鱗；無固定來源。",
 "faerie-dragon-adult|xmm":"妖精龍成體的吐息與隱形不同於真龍，不視為特定龍色鱗片來源；無固定素材。",

 // Aquatic beast identities: no fixed drop or material grade derives from attacks.
 "crab|xmm":"蟹的鉗擊不代表具備現有魔物甲殼配方所需的材質等級；無固定取得，DM 裁定。",
 "octopus|xmm":"章魚的觸手不是巨蛛絲，尚無適用的軟體或墨汁配方；DM 裁定。",
 "giant-octopus|xmm":"巨章魚的觸手不等同巨蛛絲；尚無適用的軟體或墨汁配方，DM 裁定。",
 "giant-squid|xmm":"巨烏賊的觸手不等同巨蛛絲；尚無適用的軟體或墨汁配方，DM 裁定。",
 "seahorse|xmm":"海馬的水中呼吸不證明牠是河魚食材；無固定素材，DM 裁定。",
 "giant-seahorse|xmm":"巨海馬的水中呼吸不證明牠是河魚食材；無固定素材，DM 裁定。",
 "giant-frog|xmm":"巨蛙的吞嚥與跳躍不等於巨蟾的毒素或胃酸效果；無固定素材，DM 裁定。",
 "plesiosaurus|xmm":"蛇頸龍是野獸，不憑名稱列為魔法龍鱗來源；無固定皮革品質，DM 裁定。",
 "killer-whale|xmm":"虎鯨是海洋哺乳動物，不列河魚食材，也不假定產出油料；無固定素材，DM 裁定。",
 "archelon|xmm":"帝龜的龜殼不等同現有魔物幾丁質甲殼原料；尚無適用的龜殼配方，DM 裁定。",

 "medusa|xmm":"蛇髮攻擊造成毒素傷害，毒素射線是遠距攻擊；其攻擊效果不是可直接使用的毒藥，也未指定可採集的毒腺。",
 "pseudodragon|xmm":"尾刺可能造成毒素傷害及中毒；其毒刺能力不是可直接使用的毒藥。僅自然個體自願提供的合格樣本，不採召喚魔寵。",
 "dire-worg|xmm":"啃咬可能造成毒素傷害、中毒及阻止回復生命值；此攻擊不是可直接使用的毒藥，且無固定毒腺掉落。",
 "azer-sentinel|xmm":"火焰光環與發光特性本身不是可保存的元素火核；攻擊效果與所持武器不可自動繼承。",
 "azer-pyromancer|xmm":"火焰光環與烈焰攻擊本身不是可保存的元素火核；只有實際留存且合格的魔力殘質才可能登記。",
 "homunculus|xmm":"人工生命體與主人具有心靈連結；不能把魔寵或法術創造的個體當作可重複採集來源，故不反覆刷取材料。",
 "juvenile-shadow-dragon|xmm":"幽影龍的陰影特性和吐息不等於可採集的固定材料；不從龍色推定可製作的特定龍鱗片。",
 "shadow-dragon|xmm":"幽影龍的陰影特性和吐息不等於可採集的固定材料；不從龍色推定可製作的特定龍鱗片。",

 "wight|xmm":"屍妖的死靈劍、死靈弓不列於裝備欄，擊敗後不可使用；只有裝備欄中的一般鑲釘皮甲可依實況回收。",
 // 2024/2025 public stat blocks: distinguish monster traits from persistent harvests.
 // https://www.dndbeyond.com/sources/dnd/br-2024/creature-stat-blocks
 // https://www.dndbeyond.com/monsters/5194975-drider
 "giant-toad|xmm":"巨蟾的啃咬含毒素傷害，吞嚥造成胃酸傷害；官方未指定可採量或保存方式，故不保證存在可用樣本。",
 "drider|xmm":"蛛化卓爾能施展蛛網術；法術蛛網在失效後並不是可入庫的蛛絲。僅自然巢穴中已存在的實際蛛網可由 DM 裁定。",
 "giant-fire-beetle|xmm":"巨火甲蟲具有發光特性；2024/2025 數值沒有明訂死亡後繼續發光，不保證能取得發光器官或永久光源。",
 "rust-monster|xmm":"鏽蝕怪的觸角造成金屬裝備鏽蝕，不是酸蝕傷害；不可把已斷下的觸角當成可反覆使用的腐蝕道具或固定酸蝕原料。",
 "roper|xmm":"石繩怪受損的觸手可在下回合開始再生；不反覆採集觸手來增加固定素材。實際可保存殘餘由 DM 裁定。",
 "hydra|xmm":"多頭蛇頭部死亡時可能再生更多頭，火焰傷害可阻止本次再生；不反覆採集頭部刷出固定材料。真正死亡後的皮革仍由 DM 確認。",

 "troll|xmm":"巨魔只有在回合開始為 0 HP 且沒有再生時才真正死亡；酸蝕或火焰可暫停下回合再生。可活動的巨魔斷肢是另一個生物，不是已入庫素材。",
 "troll-limb|xmm":"巨魔斷肢同樣會再生，須確認真正死亡；若 24 小時內未被摧毀，可能變成新巨魔，否則枯萎。並非可反覆採集的固定素材。",
 "cloaker|xmm":"斗篷怪能施展鏡影術，幻象會提前於明亮光照下結束；幻象並不是可保存的實體皮膜。",
 "nothic|xmm":"諾斯怪具有真視與特殊凝視能力；眼部殘留是否仍具有可加工魔力完全由 DM 裁定。",
 "treant|xmm":"樹人是有智慧的生物；可收集自然掉落或由其贈與的木材。暫時被活化的樹不當作可重複採集來源。",
 "lemure|xmm":"在九層地獄死亡後 1d10 日復生；由受祝福術影響的生物擊殺，或以聖水灑在遺骸上，才阻止此特性。不要將仍待處理的遺骸視為固定素材。",
 "flameskull|xmm":"被摧毀後 1 小時可復原；聖水或對遺骸使用驅散善惡術可阻止。先確認已真正處理遺骸。",
 "revenant|xmm":"死亡後 24 小時會附身同位面的另一具類人生物屍體；對原屍體使用驅散善惡術可阻止復生。",
 "graveyard-revenant|xmm":"死亡後 24 小時會附身同位面的另一批屍體；對遺骸使用驅散善惡術可阻止復生。",
 "haunting-revenant|xmm":"死亡後 24 小時會附身同位面的另一個巨型物件或建築；對遺留物使用驅散善惡術可阻止復生。",
 "spirit-naga|xmm":"死亡後 1d6 日復生，只有祈願術可阻止此特性；不等於身體一定消失或留下固定原料。",
 "guardian-naga|xmm":"死亡後 1d6 日復生，對遺骸使用驅散善惡術可阻止；沒有固定採集素材。",
 "aboleth|xmm":"被摧毀後 5d10 日會在遙遠界域或 DM 指定地點取得新身體；不假定原身體可加工成固定素材。",
 "mummy-lord|xmm":"心臟完整時，被摧毀後 24 小時於巢穴復生；這顆心是遭遇的重要物件，不是既定製作原料。",
 "death-knight|xmm":"在贖罪前被摧毀會於 1d10 日後在重要地點取得新身體；沒有固定採集素材。",
 "demilich|xmm":"被摧毀後 1d10 日重組；對遺骸使用祈願術可阻止。不要視為可反覆取得的固定素材。",
 "vampire|xmm":"在棲所之外到 0 HP 時可能變成霧，須在 2 小時內回棲所；先判定是否真正被摧毀。",
 "vampire-umbral-lord|xmm":"在棲所之外到 0 HP 時可能傳送回棲所；流水或陽光可阻止此逃脫。先判定是否真正被摧毀。",
 "arch-hag|xmm":"只有在 DM 指定的憎惡之物 30 呎內到 0 HP 才死亡；否則回到 1 HP 並逃往半位面，並非留下屍體。",
 "blob-of-annihilation|xmm":"0 HP 時本體內爆消失，周圍留下黏液；尚無對應製作配方，此黏液非固定可用素材。",
 "flaming-skeleton|xmm":"死亡時爆炸；不保證留有可加工的骨骼或附魔殘質。",
 "gas-spore-fungus|xmm":"死亡時爆裂並散播危險孢子；上列房規建議只指 DM 判定安全且可保存的自然散落孢粉。" ,
 // Existing XMM identities/traits; only DM-adjudicated inert residue or consent,
 // not an official material drop or replica of a monster's ability.
 "myconid-sprout|xmm":"蕈人幼體可散播心靈聯繫孢子，不能因此把孢子當成固定素材或永久心靈感應道具。",
 "myconid-adult|xmm":"蕈人成體的孢子可造成震懾或短暫心靈聯繫；不把生效中的孢子當成固定素材或食材。",
 "myconid-sovereign|xmm":"蕈人王的孢子可使屍體成為孢子僕從；不採集活性孢子作為固定材料，不能複製震懾、心靈聯繫或活化效果。",
 "myconid-spore-servant|xmm":"孢子僕從是由蕈人王活化的屍體，遭摧毀後不能再以同法活化；不反覆採集，也不保證有可保存的孢粉。",
 "flesh-golem|xmm":"血肉魔像吸收閃電並以此恢復生命值；吸收特性不是元素雷核，不把活化的血肉或特殊攻擊當作材料。",
 "gorgon|xmm":"石化鐵牛是魔法構裝體；石化吐息不是可直接回收的石化藥劑或製作原料。",
 "scarecrow|xmm":"稻草人的恐懼與麻痺能力不是可剝取的附魔效果，僅可在 DM 核准下處理失效的構裝殘質。",
 "tree-blight|xmm":"枯樹怪的樹枝和根鬚用於攻擊；僅在腐化與活性危險已解除後，確認實際木材品質才可加工作為硬木。",
 "piranha|xmm":"食人魚是水生野獸；官方數值未指定可食用性、魚肉產量或固定掉落，由 DM 依實際生態與狀況裁定。",
 "gulthias-blight|xmm":"甘提亞斯枯殖巨樹長休後散播的種子可能於 24 小時後變為枯殖怪；活種不是可直接入庫的普通植物原料。",
 "night-hag|xmm":"夜鬼婆的靈魂袋是能力所需的特殊物件，0 HP 會化為塵土並釋放其中靈魂；不是現有可製作原料或保證可用的普通戰利品。",
 "dracolich|xmm":"龍巫妖的靈魂寶石是復生關鍵：寶石與本體同位面時，龍巫妖被摧毀後可在 1d20 日後復生；寶石被摧毀會化塵，不是普通寶石製作原料。"
});
const GM_DEATH_BURST_IDS=Object.freeze(["mud-mephit","smoke-mephit","steam-mephit","dust-mephit","ice-mephit","magma-mephit","magmin"]);
const GM_OFF_PLANE_REMAINS=Object.freeze([
 ["無底深淵","溶解",["shadow-demon","barlgura","chasme","vrock","hezrou","glabrezu","yochlol","nalfeshnee","marilith","goristro"]],
 ["九層地獄","消失",["ice-devil","barbed-devil","chain-devil","bone-devil","horned-devil","erinyes","pit-fiend"]],
 ["九層地獄","化成液態殘質",["rakshasa"]],
 ["Gehenna（原生位面）","溶解",["mezzoloth","nycaloth","arcanaloth","ultroloth"]],
 ["天堂山（Mount Celestia）","消失",["deva","planetar","solar"]],
 ["元素土位面","化為泥土",["dao"]],
 ["元素氣位面","化為霧氣",["djinni"]],
 ["元素火位面","化為灰燼",["efreeti"]],
 ["元素水位面","化為鹽水",["marid"]]
]);
const GM_MODRON_IDS=Object.freeze(["modron-monodrone","modron-duodrone","modron-tridrone","modron-quadrone","modron-pentadrone"]);
const GM_HARVEST_SUGGESTIONS=Object.freeze([
 ["acid-residue","residue",["flumph"],"僅自然個體自願提供、確實留存且經確認安全可保存的酸蝕殘質，符合原煉金品質並由 DM 核准，不保證取得或數量；不是將觸手或臭液直接入庫，也不採召喚或變形。"],
 ["thick-hide","harvest",["hyena","giant-badger","giant-weasel"],"僅自然個體合法留存或交易所得的現有皮料；製革後實際符合品質且經 DM 核准，不保證取得或數量。毛量與體型並不證明厚皮品質；不要求傷害生物，不採召喚、魔寵或變形。"],
 ["giant-feather","lair",["harpy"],"僅鳥妖自願贈與或允許拾取自然脫落的羽毛；必須實際符合巨禽羽毛尺寸與材質且經 DM 核准，不保證取得或數量。魅惑歌聲不是附魔成品，召喚或變形不能刷取。"],
 ["venom-gland","harvest",["spider"],"僅自然個體確實留下、安全可保存的毒性樣本且符合既有配方，經 DM 核准，不保證腺體存在、足量或掉落；不是現成毒藥。小蜘蛛網不等於巨蛛絲，不採召喚、魔寵或變形。"],

 // Voluntary gifts only. A supernatural flight/action never proves a physical sample.
 ["giant-feather","lair",["pegasus","couatl","sphinx-of-secrets","sphinx-of-lore","sphinx-of-valor"],"限自然個體自願贈與或允許拾取自然脫落的羽毛；必須實際存在且符合尺寸及品質，經 DM 核准，不保證取得或數量。召喚、魔寵與變形個體不能刷取素材，不要求傷害生物。"],
 ["hardwood","lair",["dryad"],"樹精自願提供森林中原本已有、安全脫落的木料，確認可加工後由 DM 核准，不保證取得或數量。不是剝取樹精自身或攻擊效果生成的藤蔓，不損害活樹。"],

 // Conditional fictional leather grade, not an official monster drop.
 ["thick-hide","harvest",["reef-shark","hunter-shark","giant-shark"],"僅自然個體已有皮料或合法交易所得；必須經製革確認符合厚皮品質並由 DM 核准，不保證取得或數量。召喚、變形個體不得刷取材料，不要求捕殺。"],

 // Natural domesticated animals: prior trade/real remains only, never magical forms.
 ["thick-hide","harvest",["camel","mule","pony","draft-horse","riding-horse","warhorse"],"僅自然個體已有的皮料或合法交易所得；須經製革處理、確認符合厚皮品質並由 DM 核准，不保證取得或數量。召喚、變形或道具形態不能刷取材料，也不要求擊殺坐騎。"],

 ["venom-gland","harvest",["medusa","pseudodragon","dire-worg"],"毒素傷害不等於實體毒腺；僅自然個體留下或自願提供、能安全保存並符合既有配方的毒性樣本經 DM 核准才登記，不保證掉落，也非現成毒藥。"],
 ["fire-core","residue",["azer-sentinel","azer-pyromancer"],"火焰行動本身不產生素材；僅地點實際留存且可安全保存的火魔力殘質經 DM 核准才登記，不保證核心或屍體掉落。"],

 ["fungal-spore","lair",["myconid-sprout","myconid-adult","myconid-sovereign"],"蕈人同意後可取得自然散落或自願提供的非活性、可安全保存的孢粉；非食材，須由 DM 核准；不繼承任何生物特性。"],
 ["arcanedust","residue",["flesh-golem","gorgon","scarecrow"],"僅在構裝體確實失效、魔法殘質可安全保存且經 DM 核准時取得；不保證掉落或保留怪物攻擊效果。"],
 ["hardwood","harvest",["tree-blight"],"確認枯樹怪已失活且腐化危險解除，木材能安全加工並經 DM 核准才登記；不承諾取得硬木或特殊魔法。"],
 ["river-fish","harvest",["piranha"],"只有該魚實際棲息於淡水、可食用且未腐壞，並經 DM 核准時才可作河魚食材；不保證有固定數量。"],

 ["venom-gland","harvest",["giant-toad"],"僅 DM 確認毒性樣本可保存且適用既有配方時採集；不保證巨蟾具有可拆卸的毒腺，也不是可直接塗抹的毒藥。"],
 ["acid-residue","residue",["giant-toad"],"確認殘留胃酸實際可保存且適用煉金配方，數量由 DM 裁定，不固定掉落。"],
 ["spider-silk","lair",["drider"],"只尋找巢穴中原有的天然、實體蛛網；蛛網術的暫時法術效果不會變成永久材料。"],

 ["troll-regeneration","harvest",["troll","troll-limb"],"先確認真正死亡及樣本可保存，由 DM 核准；酸火毀損、枯萎或仍在再生者不保證有素材。"],
 ["cloaker-membrane","harvest",["cloaker"],"只有實際留下可加工薄膜且 DM 核准才取得；鏡影術的幻象不是素材。"],
 ["nothic-eye-residue","residue",["nothic"],"僅 DM 核准且能保存的殘餘魔力或交換所得；不保證眼部能保留真視能力，不要求傷害活體。"],
 ["hardwood","lair",["awakened-tree","treant"],"可尋找自然脫落或由生物贈與且能加工的木料，不需擊殺；暫時活化的樹及數量由 DM 裁定。"],
 ["thick-hide","harvest",["black-bear","brown-bear","polar-bear","boar","giant-boar","wolf","dire-wolf","crocodile","giant-crocodile","rhinoceros","elephant","hippopotamus","mammoth","giant-lizard","ankylosaurus","triceratops","saber-toothed-tiger","giant-hyena","panther","lion","tiger","allosaurus","tyrannosaurus-rex","giant-constrictor-snake","constrictor-snake"],"皮毛或皮革經處理後是否符合厚皮品質，由 DM 判定。"],
 ["game-meat","harvest",["deer","elk","boar","giant-boar","goat","giant-goat"],"僅限可食用、未腐壞的野味；數量及取得方式由 DM 判定。"],
 ["beast-hide","harvest",["owlbear","primeval-owlbear","displacer-beast","basilisk","chimera","griffon","hippogriff","bulette","bulette-pup","manticore","behir","hydra","winter-wolf","yeti","abominable-yeti","death-dog","cockatrice","cockatrice-regent","axe-beak","giant-axe-beak"],"可加工的皮毛或皮革只是房規候選，非每次擊敗必有。"],
 ["fire-core","residue",["fire-elemental","magma-mephit","magmin","salamander-fire-snake","salamander","salamander-inferno-master"],"若元素消散前留下可保存的火之精華，DM 可裁定取得；並非固定核心。"],
 ["ice-core","residue",["ice-mephit"],"若留下可保存的寒冷精華，由 DM 裁定。"],
 ["storm-core","residue",["air-elemental"],"若留下可保存的風暴精華，由 DM 裁定。"],
 ["magic-essence","residue",["air-elemental","earth-elemental","fire-elemental","water-elemental","mud-mephit","smoke-mephit","steam-mephit","dust-mephit","ice-mephit","magma-mephit","magmin","gargoyle","water-weird","xorn","galeb-duhr","invisible-stalker","elemental-cataclysm"],"只有真的留下可收集魔法精華時才登記；召喚物不產生素材。"],
 ["spider-silk", "lair", ["giant-spider", "giant-wolf-spider", "phase-spider", "ettercap"], "尋找留下的可保存蛛網；不需擊殺生物，品質與數量由 DM 裁定。"],
 ["venom-gland", "harvest", ["venomous-snake", "giant-venomous-snake", "giant-centipede", "giant-scorpion", "wyvern", "giant-wolf-spider", "giant-spider", "flying-snake", "scorpion", "giant-wasp", "purple-worm", "carrion-crawler", "chuul", "grell"], "僅在 DM 確認能取得完好魔物素材時登記，不等同可直接使用的毒藥。"],
 ["acid-residue", "residue", ["gray-ooze", "psychic-gray-ooze", "gelatinous-cube", "ochre-jelly", "black-pudding", "ankheg"], "僅在異常生物留下可保存酸蝕殘質時登記；沒有固定掉落。"],
 ["chitin", "harvest", ["ankheg", "giant-crab", "giant-fire-beetle", "giant-scorpion", "bulette", "bulette-pup", "hook-horror", "umber-hulk", "giant-wasp", "young-remorhaz", "remorhaz", "chuul"], "可加工的甲殼是候選，DM 判定品質。"],
 ["water-essence", "residue", ["water-elemental", "water-weird"], "若元素消散前留下可保存水精華，DM 可裁定收集；召喚物不產生素材。"],
 ["earth-essence", "residue", ["earth-elemental", "xorn", "galeb-duhr"], "僅限真正遺留的元素土精華，非固定掉落。"],
 ["giant-feather", "lair", ["giant-eagle", "giant-vulture", "roc", "peryton", "giant-owl"], "可尋找自然脫落或生物贈與的羽毛，不要求擊殺。"],
 ["spectral-essence", "residue", ["ghost", "specter", "wraith", "shadow", "banshee", "poltergeist", "will-o-wisp"], "只有確實留下可保存魔力殘響時才登記，非無形生物的固定屍體掉落。"],
 ["mimic-adhesive", "residue", ["mimic"], "擬身怪曾經使用過的物件形態若殘留可保存黏質，DM 可裁定取得。"],
 ["fungal-spore", "lair", ["shrieker-fungus", "violet-fungus", "violet-fungus-necrohulk", "gas-spore-fungus"], "可尋找自然散落且可保存的魔法孢粉；不是料理用蘑菇。"],
 ["remorhaz-heat", "residue", ["young-remorhaz", "remorhaz"], "只有確實留下可保存的熱能殘響才登記，不保證擊敗就取得。"],
 ["storm-core","residue",["shambling-mound"],"若蔓生怪留下能保存的雷電魔力殘響，DM 可裁定取得；不假定每株都有核心。"],
 ["fire-core","residue",["brazen-gorgon","hell-hound","nightmare"],"僅在魔法火焰實際留下可保存的火之精華時，由 DM 裁定；並非固定屍體素材。"],
 ["arcanedust","residue",["animated-broom","animated-flying-sword","animated-armor","animated-rug-of-smothering","helmed-horror","shield-guardian","clay-golem","stone-golem","iron-golem","colossus"],"既有魔法造物失效後若留下可回收的附魔殘渣，DM 可裁定取得。"]
]);
function projectProfessionGMReference({ruleset,profile,selection,totalLevel,proficiencyBonus,creatures,creatureZh}={}){
 const empty=()=>({ok:false,recipes:[],materials:[],regionGroups:[],locationTemplates:[],creatures:[]});
 if(!enabled(ruleset,profile)||!Array.isArray(creatures))return empty();
 const view=projectProfessionRecipeCatalog({ruleset,profile,selection,totalLevel,proficiencyBonus,recipes:professionRecipes,materials:professionMaterials,referenceOnly:true});
 if(!view.ok)return empty();
 const materials=new Map(view.materials.map(m=>[m.id,m]));
 const sourceMats=view.materials.filter(m=>m.mode==="trial"&&m.region);
 const assigned=new Set();
 const regionGroups=GM_REGION_RULES.map(([id,name,pattern])=>({id,name,materialIds:sourceMats.filter(m=>pattern.test(m.region)).map(m=>{assigned.add(m.id);return m.id})})).filter(g=>g.materialIds.length);
 const other=sourceMats.filter(m=>!assigned.has(m.id));if(other.length)regionGroups.push({id:"other",name:"其他地區／由 DM 裁定",materialIds:other.map(m=>m.id)});
 const groupById=new Map(regionGroups.map(g=>[g.id,g]));
 const locationTemplates=GM_LOCATION_TEMPLATES.map(([id,name,english,terrainIds,geographySource])=>({id,name,english,terrainIds,geographySource:geographySource||null,terrainNames:terrainIds.map(k=>groupById.get(k)?.name).filter(Boolean),materialIds:[...new Set(terrainIds.flatMap(k=>groupById.get(k)?.materialIds||[]))]}));
 const add=(out,slug,kind,note)=>{const id="house.mat."+slug;if(materials.has(id)&&!out.some(x=>x.materialId===id&&x.kind===kind))out.push({materialId:id,kind,note})};
 const rows=creatures.filter(c=>c&&typeof c.id==="string"&&typeof c.name==="string").map(c=>{
  const id=c.id,base=id.split("|")[0],candidates=[];
  const itemForm=Object.hasOwn(GM_FIGURINE_FORMS,id)?GM_FIGURINE_FORMS[id]:null;
  const itemOnly=id==="giant-fly|xdmg";
  const contextNote=itemForm?"異能塑像（"+itemForm[1]+"）：若是此道具變出的生物，0 HP 或持續時間結束會還原為塑像，不視為採集來源。"+(itemOnly?"這筆 DMG 數值用於道具形態。":"自然存在的同種生物仍按下方房規建議及 DM 裁定。")+(id==="giant-goat|xmm"?"恐懼山羊的羊角形成的武器也在還原時消失。":"")+(Object.hasOwn(GM_AFTERMATH_CONTEXT,id)?GM_AFTERMATH_CONTEXT[id]:""):id==="balor|xmm"?"死亡時爆炸；若在無底深淵之外死亡，會在深淵復生。不預設可回收的固定屍體素材。":Object.hasOwn(GM_AFTERMATH_CONTEXT,id)?GM_AFTERMATH_CONTEXT[id]:c.source==="XMM"&&GM_DEATH_BURST_IDS.includes(base)?"死亡時爆炸；只有確實留下可保存的殘質，DM 才能依下方房規建議裁定。":"";
  const ephemeral=itemOnly||!!c.summonedBySpell||!!c.summonedByClass||c.isSwarm===true||!Number.isFinite(c.crValue);
  if(!ephemeral){
   for(const [slug,kind,ids,note] of GM_HARVEST_SUGGESTIONS)if(c.source==="XMM"&&ids.includes(base))add(candidates,slug,kind,note);
   // True dragon lairs are habitat suggestions; never a guaranteed corpse drop,
   // and living kobolds/faerie dragons are not matched by the same type alone.
   if(c.source==="XMM"&&c.type==="dragon"&&/^(?:(?:ancient|adult|young)-(?:brass|copper|bronze|silver|gold|black|white|blue|green|red)-dragon|(?:brass|copper|bronze|silver|gold|black|white|blue|green|red)-dragon-wyrmling)$/.test(base)){
    add(candidates,"dragoncrystal","lair","巢穴周圍若形成龍晶才採集，不是從龍的屍體固定取得。");
    add(candidates,"dragonorchid","lair","只在適合植株生長的龍巢周圍尋找，由 DM 裁定。");
    const color=base.match(/(?:^|-)(brass|copper|bronze|silver|gold|black|white|blue|green|red)-dragon(?:-|$)/)?.[1];
    if(color)add(candidates,color+"-dragon-scale","harvest","自然脫落、龍親自贈與或 DM 裁定取得的完整鱗片；依龍種與品質判定，不保證每次取得。");
   }
  }
  const equipment=c.type==="humanoid"||/^(?:goblin|hobgoblin|bugbear|kobold|gnoll|sahuagin|githyanki|githzerai|merfolk|aarakocra|lizardfolk|kuo-toa|thri-kreen|bullywug|quaggoth|kenku|troglodyte|yuan-ti|winged-kobold|ogrillon-ogre|cyclops|fomorian|ogre|ettin|hill-giant|stone-giant|frost-giant|cloud-giant|fire-giant|storm-giant)(?:-|$)/.test(base);
  const restoration=c.source==="XMM"?GM_OFF_PLANE_REMAINS.find(x=>x[2].includes(base)):null;
  const modron=c.source==="XMM"&&GM_MODRON_IDS.includes(base);
  const gearRow=c.source==="XMM"&&Object.hasOwn(GM_EQUIPMENT_HINTS,base)?GM_EQUIPMENT_HINTS[base]:null;
  const nonGearRow=c.source==="XMM"&&Object.hasOwn(GM_NONRETRIEVABLE_GEAR,base)?GM_NONRETRIEVABLE_GEAR[base]:null;
  const publicGearRow=c.source==="XMM"&&Object.hasOwn(GM_PUBLIC_GEAR_CHECKS,base)?GM_PUBLIC_GEAR_CHECKS[base]:null;
  const weapon=gearRow?.[0]||publicGearRow?.[0]||null,nonretrievable=nonGearRow?.[0]||null;
  const noGearPage=c.source==="XMM"&&Object.hasOwn(GM_SRD_NO_GEAR,base)?GM_SRD_NO_GEAR[base]:null;
  const gearSourcePage=gearRow?.[1]||nonGearRow?.[1]||noGearPage||null,gearSourceUrl=gearSourcePage?GM_GEAR_SRD+"#page="+gearSourcePage:publicGearRow?GM_GEAR_PUBLIC+"#"+publicGearRow[1]:null;
  const gearSourceLabel=gearSourcePage?"SRD 5.2.1 p."+gearSourcePage:publicGearRow?"5R 公開原文":null;
  // Explicit spell/class and DMG manifestation templates are not independent
  // salvage targets. This is a loot-context classification, not a Gear audit.
  const nonIndependentGear=(c.source==="XPHB"&&ephemeral&&!!(c.summonedBySpell||c.summonedByClass))||
   (c.source==="XDMG"&&(itemOnly||id==="avatar-of-death|xdmg"));
  const gearStatus=weapon?"verified":(nonretrievable||noGearPage||publicGearRow)?"none":nonIndependentGear?"not-applicable":"pending";
  const weaponNote=weapon?"官方裝備欄："+weapon+(/^were(?:rat|wolf|boar|tiger|bear)$/.test(base)?"（人形或混合形態）":"")+"；依現場狀況回收，不保證完好或掉落；玩家使用一般裝備規則，不繼承怪物特殊效果。":nonretrievable?nonretrievable+"未列於裝備欄；依官方規則，這些特殊攻擊的物件在怪物被擊敗後無法使用。其他戰利品由 DM 裁定。":noGearPage?"官方 SRD 未列裝備欄；這不代表沒有其他戰利品，現場物件依 DM 裁定。":publicGearRow?"官方公開原文未列裝備欄；其他戰利品依 DM 裁定。":equipment?"官方裝備欄尚未核對；確認實際可回收裝備或其他戰利品，由 DM 裁定。不得以攻擊欄判定可取得裝備。":"";
  const sourceNote=itemOnly?"特殊道具形態：不提供固定採集素材。":restoration?"在"+restoration[0]+"以外死去時身體會"+restoration[1]+"並在原生位面復生，費倫不提供固定屍體素材；原生位面仍由 DM 裁定。":modron?"死亡時身體化為塵土，穿戴與攜帶物仍留下；實際可回收裝備由 DM 裁定，不把塵土設定為固定素材。":weaponNote;
  const sourceStatus=ephemeral||restoration?"no-harvest":candidates.length?"suggested":(!nonretrievable&&(equipment||modron||weapon))?"equipment":"unconfigured";
  const sourceReviewed=sourceStatus==="unconfigured"&&(Object.hasOwn(GM_AFTERMATH_CONTEXT,id)||id==="balor|xmm");
  const typeLabel=c.type==="{\'choose\': [\'celestial\', \'fiend\']}"?"天界生物／邪魔（依個體而定）":"";
  return {id,name:c.name,nameZh:creatureZh?.[id]?.nameZh||c.name,type:c.type,typeLabel,source:c.source,ephemeral,candidates,sourceStatus,sourceReviewed,sourceNote,gearStatus,gearSourcePage,gearSourceUrl,gearSourceLabel,contextNote,sourceItemId:itemForm?.[0]||null};
 });
 return {ok:true,recipes:view.recipes,materials:view.materials.map(m=>m.mode==="trial"?{...m,gmHint:GM_MATERIAL_HINTS[m.category]||"依實際環境確認可用來源，DM 核准後登記。"}:m),regionGroups,locationTemplates,creatures:rows};
}

/* Craft execution plan. Trial: GM confirmation plus completed hours.
 * Official: the player confirms the completed work hours only. Materials are
 * deducted atomically in the returned gear; the caller adds the output to
 * gear.magicItems and must discard this plan if that cannot be stored. */
function professionPreparedSpellIds(recipe){
 return [...new Set([...(recipe?.requiredPreparedSpell?[recipe.requiredPreparedSpell]:[]),...(recipe?.requiredPreparedSpells||[])])];
}
function planProfessionCraft({ruleset,profile,selection,totalLevel,proficiencyBonus,gear,recipeId,skillProficiencies,toolProficiencies,heldTools,gmConfirmed,timeConfirmed,completedHours,preparedSpellIds,preparedDaysConfirmed,gmTool,gmVariant,scribeStats,scribeMaterialConfirmed}={}){
 const fail=reason=>({ok:false,reason});
 if(!validateProfessionGear(gear)||!gear)return fail("invalid-gear");
 const catalog=projectProfessionRecipeCatalog({ruleset,profile,selection,totalLevel,proficiencyBonus,recipes:professionRecipes,materials:professionMaterials});
 const recipe=catalog.recipes.find(r=>r.id===recipeId);
 if(!recipe)return fail("recipe-locked");
 const output=canonicalRecipe(recipe.id)?.output;
 if(!output||!["magic","custom","equipment"].includes(output.kind)||(["magic","equipment"].includes(output.kind)&&typeof output.id!=="string")||(output.kind==="custom"&&typeof output.name!=="string")||output.quantity!==1)return fail("output-not-supported");
 if(output.scribe){
  const qualified=Array.isArray(skillProficiencies)&&skillProficiencies.includes("奧秘")||Array.isArray(toolProficiencies)&&toolProficiencies.includes("書法工具");
  if(!qualified)return fail("scribe-proficiency-required");
  if(!scribeStats||scribeStats.spellId!==output.scribe.spellId||scribeStats.casterLevel!==totalLevel||!Number.isSafeInteger(totalLevel)||totalLevel<1||totalLevel>20||!Number.isSafeInteger(scribeStats.dc)||scribeStats.dc<1||scribeStats.dc>40||!Number.isSafeInteger(scribeStats.attack)||scribeStats.attack< -10||scribeStats.attack>40)return fail("scribe-profile-required");
 }else if(recipe.skills.length&&(!Array.isArray(skillProficiencies)||!recipe.skills.every(x=>skillProficiencies.includes(x))))return fail("skill-required");
 if(recipe.requiresGMTool&&!recipe.tools.includes(gmTool))return fail("gm-tool-required");
 if(recipe.requiresGMVariant&&gmVariant!==output.id)return fail("gm-variant-required");
 if(!output.scribe){
 if(recipe.skillOrTool){const sot=recipe.skillOrTool;if(!(Array.isArray(skillProficiencies)&&skillProficiencies.includes(sot.skill))&&!(Array.isArray(toolProficiencies)&&Array.isArray(heldTools)&&toolProficiencies.includes(sot.tool)&&heldTools.includes(sot.tool)))return fail("skill-or-tool-required");}
 else if(!Array.isArray(toolProficiencies)||!Array.isArray(heldTools)||!recipe.tools.some(t=>toolProficiencies.includes(t)&&heldTools.includes(t)))return fail("tool-required");
 }
 if(recipe.requiresGMTool&&(!toolProficiencies.includes(gmTool)||!heldTools.includes(gmTool)))return fail("tool-required");
 if(professionRecipeMissing(gear,recipe).length)return fail("materials-required");
 const gearMaterial=recipe.scribeGearMaterial;
 if(gearMaterial){
  const engine=root.SpellMaterial5R,spell=(root.SPELLS_2024_TUPLES||[]).find(t=>t[0]===output.scribe?.spellId);
  if(!engine?.matchesManualScribingGear?.(spell&&engine.requirement(spell,{scribing:true}),gearMaterial))return fail("scribe-material-source-required");
 }
 const priced=recipe.scribePricedMaterial;
 let materialSpell=null;
 if(priced){
  const engine=root.SpellMaterial5R;materialSpell=(root.SPELLS_2024_TUPLES||[]).find(t=>t[0]===output.scribe?.spellId);
  const req=materialSpell&&engine?.requirement(materialSpell,{scribing:true});
  if(!engine?.planScribingMaterial||!engine.matchesScribingRequirement?.(req,priced))return fail("scribe-material-source-required");
  if(!engine.check({gear},materialSpell,{scribing:true}).ok)return fail("scribe-component-required");
 }
 const requiredSpells=professionPreparedSpellIds(recipe);
 if(requiredSpells.length&&(!Array.isArray(preparedSpellIds)||!requiredSpells.every(id=>preparedSpellIds.includes(id))))return fail("prepared-spell-required");
 const confirmed=recipe.mode==="trial"?gmConfirmed===true:timeConfirmed===true;
 if(!confirmed||!Number.isFinite(completedHours)||completedHours<recipe.hours)return fail(recipe.mode==="trial"?"gm-time-confirmation-required":"time-confirmation-required");
 if((requiredSpells.length||recipe.requiresPreparedSpellChoice)&&preparedDaysConfirmed!==true)return fail("prepared-days-confirmation-required");
 if(recipe.scribeSuppliedMaterials&&scribeMaterialConfirmed!==true)return fail("scribe-material-confirmation-required");
 let next=gear;
 for(const input of recipe.ingredients){next=adjustProfessionMaterial(next,input.id,-input.quantity);if(!next)return fail("materials-required")}
 if(priced){const supplied=root.SpellMaterial5R.planScribingMaterial(next,materialSpell,scribeMaterialConfirmed);if(!supplied.ok)return fail(supplied.reason||"scribe-component-required");next=supplied.gear;}
 return {ok:true,gear:next,outputId:output.id||null,quantity:output.quantity,output:{...output,...(output.scribe?{scribe:{...output.scribe,casterLevel:scribeStats.casterLevel,dc:scribeStats.dc,attack:scribeStats.attack}}:{})},mode:recipe.mode};
}
function planProfessionTrialCraft(args){
 if(canonicalRecipe(args?.recipeId)?.mode!=="trial")return {ok:false,reason:"recipe-locked"};
 return planProfessionCraft(args);
}


/* Progress and receipts live in the same character gear. Work does not reserve
 * materials; final execution rechecks the current inventory and eligibility. */
function updateProfessionWork(args,action){
 const {gear,recipeId}=args||{};
 if(!gear||!validateProfessionGear(gear))return null;
 const jobs={...(gear.professionWork24||{})},old=jobs[recipeId];
 if(action==="cancel"){if(old===undefined)return null;delete jobs[recipeId];return {...gear,professionWork24:jobs}}
 const recipe=canonicalRecipe(recipeId);
 if(!recipe)return null;
 const plan=planProfessionCraft({...args,gmConfirmed:false,timeConfirmed:false,completedHours:0});
 if(!["gm-time-confirmation-required","time-confirmation-required"].includes(plan.reason))return null;
 if(action==="start"){if(old!==undefined)return null;jobs[recipeId]=0}
 else if(action==="hour"||action==="hours"){const n=action==="hour"?1:args.loggedHours;if(old===undefined||!Number.isSafeInteger(n)||n<1||n>recipe.hours-old|| (professionPreparedSpellIds(recipe).length||recipe.requiresPreparedSpellChoice)&&args.preparedDaysConfirmed!==true)return null;jobs[recipeId]=old+n}
 else return null;
 return {...gear,professionWork24:jobs};
}
function finishProfessionWork(args){
 const {gear,recipeId}=args||{},recipe=canonicalRecipe(recipeId);
 if(!recipe||!validateProfessionGear(gear)||gear?.professionWork24?.[recipeId]!==recipe.hours)return {ok:false,reason:"work-incomplete"};
 const receiptId=args.receiptId;
 if(receiptId!==undefined&&!validProfessionReceiptId(receiptId))return {ok:false,reason:"invalid-receipt-id"};
 if(receiptId!==undefined&&(gear.professionHistory24||[]).some(h=>h.receiptId===receiptId))return {ok:false,reason:"duplicate-receipt-id"};
 const plan=planProfessionCraft({...args,completedHours:recipe.hours});
 if(!plan.ok)return plan;
 const jobs={...gear.professionWork24};delete jobs[recipeId];
 const history=[...(gear.professionHistory24||[]),{recipeId,hours:recipe.hours,quantity:plan.quantity,...(receiptId===undefined?{}:{receiptId})}].slice(-50);
 return {...plan,gear:{...plan.gear,professionWork24:jobs,professionHistory24:history}};
}

const api=Object.freeze({PROFILE,enabled,professionOptions,professionCreatorOptions,selectProfessionForCreator,projectProfessionRecipeCatalog,projectProfessionGMReference,professionMaterials,professionRecipes,professionOfficialMaterials,professionOfficialRecipes,professionTrialMaterials,professionTrialRecipes,professionHouseMaterials,professionHouseRecipes,professionOfficialReferenceRecipes,professionOfficialGearRecipes,wowProfessionSourceLabel,wowProfessions,wowProfessionTiers,wowProfessionPaths,wowProfessionCategories,wowProfessionMundaneRecipes,wowProfessionPathFor,wowProfessionPathText,validateProfessionGear,createProfessionReceiptId,professionGearModeOk,adjustProfessionMaterial,setProfessionRecipeTracking,professionRecipeMissing,projectProfessionGatheringNeeds,projectProfessionAcquisitionChecklist,projectProfessionProcessingHints,professionPreparedSpellIds,planProfessionCraft,planProfessionTrialCraft,updateProfessionWork,finishProfessionWork,professionToolMap,professionToolGrants,professionGiftToken,reconcileProfessionToolGear,professionOwnedGiftTools,normalizeProfessionChoices,projectProfessionRank,restoreProfessionSelectionFields,compensationSlots,compensationSlotIds,compensationOriginFeats,validateCompensationSelections,lifeSlotIds,rollAbilityGroups,chooseAbilityGroup,resolveHpRoll,resolveHpEntry,rollHp});
if(typeof module==="object"&&module.exports)module.exports=api;else root.HouseRulesP0=api;
})(globalThis);
