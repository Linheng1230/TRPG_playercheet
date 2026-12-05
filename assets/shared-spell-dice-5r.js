(function(root){
"use strict";
const labels={initial:"初次傷害",followup:"後續傷害",normal:"生命值全滿",wounded:"已受傷",perRay:"每道射線",perDart:"每枚飛彈"};
function scaledDice(base,extra,steps){
 const m=base.match(/^(\d+)d(\d+)([+-]\d+)?$/), n=extra?.match(/^(\d+)d(\d+)$/);
 if(!m||!n||steps<=0)return base;
 if(m[2]===n[2])return (Number(m[1])+Number(n[1])*steps)+"d"+m[2]+(m[3]||"");
 return base+"+"+(Number(n[1])*steps)+"d"+n[2];
}
function options(edition,spell,level,slotLevels,profile){
 const key=edition==="2024"?spell.eng:spell.n, data=root.SharedSpellDiceData5R?.[edition]?.[key];
 if(!data||data.level!==Number(spell.lv))return [];
 const results=[];
 for(const part of data.parts){
  if(part.ability&&!Number.isInteger(profile?.abilityMod))continue;
  let base=part.base;
  if(part.scale){const tier=Object.keys(part.scale).map(Number).filter(x=>x<=level).sort((a,b)=>b-a)[0];base=part.scale[tier]||base;}
  const ranks=part.up?[data.level,...slotLevels.filter(x=>x>data.level&&x<=9)]:[data.level];
  for(const rank of [...new Set(ranks)]){
   let expression=part.up?scaledDice(base,part.up,rank-data.level):base;
   if(part.ability){const n=profile.abilityMod;expression+=(n>=0?"+":"")+n;}
   const label=(part.kind==="heal"?"治療骰":labels[part.label]||"傷害骰")+(rank?" · "+rank+"環":"");
    // Direct-hit metadata only. Complex/rule-specific projections require
    // further source review before adding an automated critical control.
    const special=["Sorcerous Burst","Spiritual Weapon","Grasping Vine"].includes(key);
    const attackDamage=edition==="2024"&&data.attack===true&&part.kind==="damage"&&!special&&
      (part.label==="initial"||part.label==="perRay"||(data.parts.length===1&&!part.label));
    results.push({expression,label,kind:part.kind,rank,...(attackDamage?{attackDamage:true}:{})});
  }
 }
 if(data.attack&&Number.isInteger(profile?.attack))results.unshift({expression:"1d20"+(profile.attack>=0?"+":"")+profile.attack,label:"法術命中",kind:"d20",rank:data.level});
 return results;
}
const api={options,scaledDice};
if(typeof module==="object"&&module.exports)module.exports=api;else root.SharedSpellDice5R=api;
})(globalThis);
