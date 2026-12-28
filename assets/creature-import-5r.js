/* Creature reference -> character sheet. Stats stay in pinned ZIZI_5R_CREATURES and zh projection. */
(function(){
"use strict";
const TYPES={str:"力量",dex:"敏捷",con:"體質",int:"智力",wis:"感知",cha:"魅力"};
const SPEED={walk:"步行",fly:"飛行",swim:"游泳",climb:"攀爬",burrow:"挖掘"};
const ESC=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const creatures=()=>window.ZIZI_5R_CREATURES||[];
const byId=id=>creatures().find(x=>x.id===id);
const zh=x=>(window.ZIZI_5R_CREATURES_ZH||{})[x.id]||{};
const label=x=>((zh(x).nameZh||x.name)+"｜"+x.name);
const lib=s=>s.creatureLibrary||(s.creatureLibrary={wildShape:[],summons:[],mounts:[]});
const druidLevel=s=>s.ruleset==="2024"&&s.cls?.n==="德魯伊"?(+s.level||0):0;
const rangerLevel=s=>s.ruleset==="2024"&&s.cls?.n==="遊俠"?(+s.level||0):0;
function subclass(s){const p=typeof PROG_2024!=="undefined"?PROG_2024[s.cls?.n]:null;return s.sub!=null?(p?.subs?.[s.sub]?.n||""):"";}
const moon=s=>druidLevel(s)>=3&&subclass(s)==="月亮結社";
function wildLimit(s){const l=druidLevel(s);return l<2?0:l>=8?8:l>=4?6:4;}
function wildEligible(s,x){const l=druidLevel(s);return !!x&&l>=2&&(moon(s)?x.wildMoonMin!=null&&x.wildMoonMin<=l:x.wildBaseMin!=null&&x.wildBaseMin<=l);}
function companionEligible(s,x){return rangerLevel(s)>=3&&subclass(s)==="獸王"&&!!x&&x.source==="XPHB"&&!!x.summonedByClass&&String(x.summonedByClass).startsWith("Ranger");}
function familiarEligible(s,x){
 if(s.ruleset!=="2024"||!s.cls||!x)return false;
 return typeof prFamiliarKind==="function"&&(prFamiliarKind(x)==="normal"||(prFamiliarKind(x)==="chain"&&!!window.WarlockFamiliar?.permission(s)));
}
function summonSpellNames(x){
 const a=[x.summonedBySpell].concat(x.spellRefs||[]).map(s=>String(s||"").split("|")[0].trim()).filter(s=>s&&s!=="Find Familiar");
 return [...new Set(a)];
}

function materialPriceText(cost){
 const n=Number(cost);
 if(cost==null||!Number.isFinite(n)||n<=0)return "規則未指定金額";
 return n<1?Math.round(n*100)+" CP":n+" GP";
}
function materialCostLine(cost,consume,perUnit=false){
 return '<div class="ci-material-cost"><strong class="ci-material-price">'+ESC((Number(cost)>0?(perUnit?"每顆至少 ":"至少 "):"")+materialPriceText(cost))+'</strong><span class="ci-material-consume">'+(consume?"依規則消耗":"施法時不消耗")+'</span></div>';
}
function materialHTML(spell){
 const m=window.ZIZI_5R_PLAYER_REFERENCE_META?.summonMaterials?.[spell];
 if(!m)return "";
 const label=window.ZIZI_5R_PLAYER_REFERENCE_ZH_META?.summonMaterialLabels?.[spell];
 if(!m.hasMaterial)return '<div class="ci-material"><b>施法材料</b> 無材料成分</div>';
 const text=label||"材料名稱尚未完成繁中核對";
 return '<div class="ci-material"><b>施法材料</b> '+ESC(text)+materialCostLine(m.costGP,m.consume,spell==="Create Undead")+'</div>';
}
function spellMaterialHTML(sp){
 if(!sp||typeof S==="undefined"||S.ruleset!=="2024")return "";
 if(window.ZIZI_5R_PLAYER_REFERENCE_META?.summonMaterials?.[sp.eng])return materialHTML(sp.eng);
 // The pinned canonical spell signature stores material cost in GP, including fractional GP.
 const c=sp.signature?.c;
 if(!Array.isArray(c)||!c[2]||(!c[4]&&c[3]==null))return "";
 return '<div class="ci-material"><b>施法材料金額</b>'+materialCostLine(c[3],c[4])+'</div>';
}
function spellCompendiumHTML(sp){
 const material=spellMaterialHTML(sp),spell=sp?.eng;
 if(!spell||typeof S==="undefined"||S.ruleset!=="2024"||!window.ZIZI_5R_PLAYER_REFERENCE_META?.summonMaterials?.[spell])return material;
 return material+'<button type="button" class="ci-btn ci-spell-compendium" data-ci-open="spell" data-ci-spell="'+ESC(spell)+'">查看召喚生物圖鑑／匯入</button>';
}
function materialForCreature(x){
 const names=summonSpellNames(x);
 if((x.spellRefs||[]).includes("Find Familiar")||(typeof prFamiliarKind==="function"&&["normal","chain"].includes(prFamiliarKind(x))))names.push("Find Familiar");
 return [...new Set(names)].map(spell=>'<div class="ci-material-row"><small>'+ESC(typeof prSpellZh==="function"?prSpellZh(spell):spell)+'</small>'+materialHTML(spell)+'</div>').join("");
}

// Stable form keys select conditional parts of the pinned XPHB creature entry.
// This is a calculation adapter, never a separate creature or spell database.
const SUMMON_FORMS=Object.freeze({
 "aberrant-spirit|xphb":{Beholderkin:"類眼魔","Mind Flayer":"奪心魔",Slaad:"史拉蟾"},
 "animated-object|xphb":{Medium:"中型或更小",Large:"大型",Huge:"巨型"},
 "bestial-spirit|xphb":{Air:"天空",Land:"大地",Water:"海洋"},
 "celestial-spirit|xphb":{Avenger:"復仇聖靈",Defender:"守護聖靈"},
 "construct-spirit|xphb":{Clay:"黏土",Metal:"金屬",Stone:"岩石"},
 "draconic-spirit|xphb":{Acid:"強酸",Cold:"寒冷",Fire:"火焰",Lightning:"閃電",Poison:"毒素"},
 "elemental-spirit|xphb":{Air:"氣",Earth:"土",Fire:"火",Water:"水"},
 "fey-spirit|xphb":{Fuming:"憤怒",Mirthful:"歡欣",Tricksy:"詭詐"},
 "fiendish-spirit|xphb":{Demon:"惡魔",Devil:"魔鬼",Yugoloth:"尤格羅斯魔"},
 "giant-insect|xphb":{Centipede:"蜈蚣",Spider:"蜘蛛",Wasp:"黃蜂"},
 "otherworldly-steed|xphb":{Celestial:"天族",Fey:"妖精",Fiend:"邪魔"},
 "undead-spirit|xphb":{Ghostly:"幽體",Putrid:"腐屍",Skeletal:"骷髏"}
});
function summonProfile(x,spell){
 const forms=SUMMON_FORMS[x?.id],source=String(x?.summonedBySpell||"").split("|")[0];
 if(!forms||source!==spell)return null;
 const min=window.ZIZI_5R_PLAYER_REFERENCE_META?.summonMaterials?.[spell]?.level;
 return Number.isInteger(min)&&min>=1&&min<=9?{forms,min}:null;
}
function validSummonChoice(x,spell,r){
 const p=summonProfile(x,spell),form=r?.form,slot=r?.slot;
 return p&&typeof form==="string"&&Object.hasOwn(p.forms,form)&&Number.isInteger(slot)&&slot>=p.min&&slot<=9?{form,slot}:null;
}
function summonRecord(s,x,spell){return (s?.creatureLibrary?.summons||[]).find(r=>r.creatureId===x.id&&r.spell===spell);}
const onlyFor=(heading,form)=>{
 const m=String(heading||"").match(/\(([^;)]+) Only(?:;[^)]*)?\)/i);
 return !m||m[1].split(/,\s*|\s+and\s+|\s+or\s+/i).includes(form);
};
function sourceCasting(s){
 if(typeof S==="undefined"||s!==S||typeof playStatusSpellcasting!=="function")return null;
 const list=playStatusSpellcasting();
 return list.length===1?list[0]:null;
}
function summonStats(x,s,spell){return summonStatsForChoice(x,s,spell,summonRecord(s,x,spell));}
function summonStatsForChoice(x,s,spell,choice){
 const r=validSummonChoice(x,spell,choice);
 if(!r)return null;
 const {form,slot}=r,id=x.id;
 const acText=String(x.ac||""),hpText=String(x.hpSpecial||"");
 let ac=null,hp=null;
 const commonAc=acText.match(/^(\d+) \+ the spell's level$/);
 if(commonAc)ac=+commonAc[1]+slot;
 else if(id==="celestial-spirit|xphb"&&acText==="11 + the spell's level + 2 (Defender only)")ac=11+slot+(form==="Defender"?2:0);
 else if(id==="otherworldly-steed|xphb"&&acText==="10 + 1 per spell level")ac=10+slot;
 else if(id==="animated-object|xphb"&&acText==="15")ac=15;
 const commonHp=hpText.match(/^(\d+) \+ (\d+) for each spell level above (\d+)$/);
 if(commonHp)hp=+commonHp[1]+(+commonHp[2])*(slot-(+commonHp[3]));
 else if(id==="bestial-spirit|xphb"&&hpText==="20 (Air only) or 30 (Land and Water only) + 5 for each spell level above 2")hp=(form==="Air"?20:30)+5*(slot-2);
 else if(id==="fiendish-spirit|xphb"&&hpText==="50 (Demon only) or 40 (Devil only) or 60 (Yugoloth only) + 15 for each spell level above 6")hp=({Demon:50,Devil:40,Yugoloth:60}[form])+15*(slot-6);
 else if(id==="undead-spirit|xphb"&&hpText==="30 (Ghostly and Putrid only) or 20 (Skeletal only) + 10 for each spell level above 3")hp=(form==="Skeletal"?20:30)+10*(slot-3);
 else if(id==="otherworldly-steed|xphb"&&hpText.startsWith("5 + 10 per spell level ("))hp=5+10*slot;
 else if(id==="animated-object|xphb"&&hpText==="10 (Medium or smaller), 20 (Large), 40 (Huge)")hp={Medium:10,Large:20,Huge:40}[form];
 if(!Number.isInteger(ac)||!Number.isInteger(hp)||hp<1)return null;
 const speed={...x.speed};
 const restrict={
 "aberrant-spirit|xphb":{fly:"Beholderkin"},
 "bestial-spirit|xphb":{climb:"Land",fly:"Air",swim:"Water"},
 "elemental-spirit|xphb":{burrow:"Earth",fly:"Air",swim:"Water"},
 "fiendish-spirit|xphb":{climb:"Demon",fly:"Devil"},
 "giant-insect|xphb":{fly:"Wasp"},
 "undead-spirit|xphb":{fly:"Ghostly"}
 };
 for(const [key,f] of Object.entries(restrict[id]||{}))if(form!==f)delete speed[key];
 if(id==="otherworldly-steed|xphb"&&slot<4)delete speed.fly;
 const attackCount=x.actions?.some(a=>a.h==="Multiattack"&&a.t.includes("half")&&a.t.includes("round down"))?Math.floor(slot/2):1;
 const actions=(x.actions||[]).filter(a=>onlyFor(a.h,form));
 const caster=sourceCasting(s);
 return {form,slot,ac,hp,speed,attackCount,actions,caster};
}
function summonConfigHTML(x,s,spell){
 const p=summonProfile(x,spell);
 if(!p)return "";
 const r=summonRecord(s,x,spell),v=validSummonChoice(x,spell,r);
 const title=x.id==="draconic-spirit|xphb"?"吐息傷害類型（共享抗性另依原文選擇）":"召喚形態";
 const options=Object.entries(p.forms).map(([f,n])=>'<option value="'+ESC(f)+'"'+(v?.form===f?' selected':'')+'>'+ESC(n)+'</option>').join("");
 const levels=Array.from({length:10-p.min},(_,i)=>p.min+i).map(n=>'<option value="'+n+'"'+(v?.slot===n?' selected':'')+'>'+n+' 環</option>').join("");
 return '<div class="ci-summon-config"><label>'+ESC(title)+' <select data-ci-form aria-label="召喚形態">'+options+'</select></label><label>施法環階 <select data-ci-slot aria-label="施法環階">'+levels+'</select></label><button type="button" class="ci-btn" data-ci-config="1" data-ci-id="'+ESC(x.id)+'" data-ci-spell="'+ESC(spell)+'">套用召喚數值</button><small>速查設定不消耗法術位，不代表已合法施法；既有目前 HP 不會自動回滿。'+(v?'':'尚未套用，以下仍是原始模板。')+'</small></div>';
}
function configureSummon(s,id,spell,form,slot){
 const x=byId(id),record=x&&summonRecord(s,x,spell),v=x&&validSummonChoice(x,spell,{form,slot});
 if(!record||!v||s.ruleset!=="2024")return false;
 const probe={...s,creatureLibrary:{...s.creatureLibrary,summons:s.creatureLibrary.summons.map(r=>r===record?{...r,...v}:r)}};
 if(!summonStats(x,probe,spell))return false;
 Object.assign(record,v);
 const hp=summonStats(x,s,spell).hp;
 const hpKey="summon|"+id+"|"+spell;
 const old=s.play?.creatureHp?.[hpKey];
 if(old){const current=Number(old.current);s.play.creatureHp[hpKey]={current:Number.isInteger(current)&&current>=0?Math.min(current,hp):hp};}
 return true;
}
function summonResolvedActions(x,s,m){
 const z=zh(x),rows=[];
 for(const a of m.actions){
  if(a.h==="Multiattack")continue;
  const i=x.actions.indexOf(a);
  const localized=z.actionsZh?.[i];
  if(!localized)continue;
  let damage="";
  const match=a.t.match(/Hit: (\d+d\d+) \+ (\d+) \+ summonSpellLevel ([A-Za-z]+)/);
  const noBase=a.t.match(/Hit: (\d+d\d+) \+ summonSpellLevel /);
  const types={Piercing:"穿刺",Slashing:"揮砍",Bludgeoning:"鈍擊",Psychic:"心靈",Necrotic:"死靈",Radiant:"光耀",Force:"力場",Fire:"火焰",Cold:"寒冷",Lightning:"閃電"};
  if(match){
   let type=match[3];
   if(x.id==="elemental-spirit|xphb")type={Air:"Lightning",Earth:"Bludgeoning",Fire:"Fire",Water:"Cold"}[m.form];
   damage=match[1]+"+"+(+match[2]+m.slot)+" "+(types[type]||type);
   if(a.t.includes("plus 1d4 Poison damage"))damage+=" + 1d4 毒素";
  }else if(noBase&&x.id==="otherworldly-steed|xphb")damage=noBase[1]+"+"+m.slot+" "+({Celestial:"光耀",Fey:"心靈",Fiend:"死靈"}[m.form]);
  else if(x.id==="animated-object|xphb"&&a.h==="Slam"){
   const count=m.form==="Medium"?m.slot-4:m.slot-3;
   const die={Medium:4,Large:6,Huge:12}[m.form];
   const mod=m.form==="Medium"?"":m.caster?((m.caster.abilityMod>=0?"+":"")+m.caster.abilityMod):"+施法屬性調整值";
   damage=count+"d"+die+"+3"+mod+" 力場";
  }
  if(a.h==="Breath Weapon")damage="2d6 "+(types[m.form]||({Acid:"強酸",Poison:"毒素"}[m.form]))+"（共享抗性另依原文選擇）";
  const attack=a.t.includes("spell attack modifier")?(m.caster?(m.caster.attack>=0?"+":"")+m.caster.attack:"同召喚者法術攻擊加值"):"";
  const save=a.t.includes("spell save DC")?(m.caster?"DC "+m.caster.dc:"同召喚者法術豁免 DC"):"";
  if(damage||attack||save){
   const dice=window.CreatorDiceUI,name=(zh(x).nameZh||x.name)+" · "+localized.h,buttons=[];
   if(attack&&m.caster&&Number.isInteger(m.caster.attack))buttons.push(dice?.d20?.(m.caster.attack,name+" 命中","擲命中 "+attack)||"");
   const expr=damage.match(/^(\d+d\d+(?:[+-]\d+)*)\s/);
   if(expr&&!damage.includes("施法屬性調整值"))buttons.push(dice?.button?.(expr[1],name+" 傷害","擲傷害 "+expr[1],"damage")||"");
   if(a.t.includes("plus 1d4 Poison damage"))buttons.push(dice?.button?.("1d4",name+" 毒素傷害","擲毒素 1d4","damage")||"");
   rows.push('<div class="ci-rule"><b>'+ESC(localized.h)+'</b><p>'+ESC([attack&&"命中 "+attack,save,damage&&"傷害 "+damage].filter(Boolean).join(" · "))+'</p>'+(buttons.some(Boolean)?'<div class="ci-summon-dice">'+buttons.join("")+'</div>':"")+'</div>');
  }
 }
 const extra=x.id==="draconic-spirit|xphb"?"；另使用吐息武器":"";
 return '<div class="ci-summon-attacks"><b>攻擊數值</b><p>每次多重攻擊／一般攻擊：'+m.attackCount+' 次'+ESC(extra)+'。'+(m.caster?'預覽目前 '+ESC(m.caster.name)+' 施法數值；其他施法來源以實際法術為準。':'法術命中與 DC 未能唯一確認，依施法來源計算。')+'</p>'+rows.join("")+'</div>';
}
function normalize(raw){
 const v=raw&&typeof raw==="object"?raw:{},uniq=(items,max,pred)=>{
  const seen=new Set();
  return (Array.isArray(items)?items:[]).slice(0,70).map(String).filter(id=>{
   const x=byId(id);if(!x||seen.has(id)||!pred(x)||seen.size>=max)return false;seen.add(id);return true;
  });
 };
 const wildShape=uniq(v.wildShape,12,x=>x.isBeast&&!x.isSwarm);
 const mounts=uniq(v.mounts,12,x=>typeof prMountKind==="function"&&!!prMountKind(x));
 const seen=new Set(),summons=[];
 for(const r of (Array.isArray(v.summons)?v.summons:[]).slice(0,60)){
  if(!r||typeof r!=="object")continue;
  const x=byId(String(r.creatureId||"")),spell=String(r.spell||"").slice(0,90);
  const key=x?.id+"|"+spell;
  if(!x||!summonSpellNames(x).includes(spell)||seen.has(key)||summons.length>=16)continue;
  const choice=validSummonChoice(x,spell,r);summons.push({creatureId:x.id,spell,...(choice||{})});seen.add(key);
 }
 return {wildShape,summons,mounts};
}
function selectedCompanion(s){
 const text=s.classChoices2024?.["遊俠"]?.primalBeast||"";
 return creatures().find(x=>x.source==="XPHB"&&x.summonedByClass&&(zh(x).nameZh===text));
}
function wildShapeBlockReason(s,x){
 const level=druidLevel(s),isMoon=moon(s);
 if(!x.isBeast||x.isSwarm)return "荒野變形僅限非群集野獸";
 const required=isMoon?x.wildMoonMin:x.wildBaseMin;
 if(wildEligible(s,x))return "";
 if(level<2)return "需德魯伊 2 級";
 if(x.hasFly&&level<8&&required!=null&&required<=8)return "有飛行速度，需德魯伊 8 級";
 if(required!=null&&level<required){
  if(x.hasFly&&level<8)return "飛行需 8 級；CR "+x.cr+" 需"+(isMoon?"月亮結社 ":"德魯伊 ")+required+" 級";
  if(isMoon)return "CR "+x.cr+"，月亮結社需 "+required+" 級";
  return "CR "+x.cr+"：一般需 "+required+" 級"+(x.wildMoonMin!=null&&x.wildMoonMin<required?"／月亮結社 "+x.wildMoonMin+" 級":"");
 }
 if(!isMoon&&x.wildBaseMin==null&&x.wildMoonMin!=null)return (x.hasFly?"具飛行速度；":"")+"CR "+x.cr+"，僅月亮結社 "+x.wildMoonMin+" 級以上";
 if(level<2)return "需德魯伊 2 級";
 return "此形態超出目前變形資格";
}
function info(kind,x,s,spell){
 if(!s.cls)return "請先在角色建立區選擇職業";
 if(s.ruleset!=="2024")return "此導入流程目前僅適用 2024 規則";
 if(kind==="familiar"&&!familiarEligible(s,x))return "特殊魔寵需要契術師的鎖鏈魔契";
 if(kind==="wildShape"&&!wildEligible(s,x))return wildShapeBlockReason(s,x);
 if(kind==="companion"&&!companionEligible(s,x))return "需要 2024 獸王遊俠 3 級及對應原初夥伴";
 if(kind==="summon"&&!summonSpellNames(x).includes(spell))return "此生物沒有對應的召喚法術參照";
 if(kind==="mount"&&!(typeof prMountKind==="function"&&prMountKind(x)))return "此生物不在坐騎清單";
 return "";
}
function imported(kind,x,s,spell){
 const v=lib(s);
 if(kind==="familiar")return s.familiar?.creatureId===x.id;
 if(kind==="wildShape")return v.wildShape.includes(x.id);
 if(kind==="companion")return selectedCompanion(s)?.id===x.id;
 if(kind==="summon")return v.summons.some(t=>t.creatureId===x.id&&t.spell===spell);
 if(kind==="mount")return v.mounts.includes(x.id);
 return false;
}
function add(kind,id,spell){
 if(typeof S==="undefined"||!S.cls){alert("請先建立角色並選擇職業。");return false;}
 const x=byId(id),s=S;if(!x)return false;
 const reason=info(kind,x,s,spell);if(reason){alert(reason);return false;}
 const v=lib(s);
 if(imported(kind,x,s,spell)){go(7);return true;}
 if(kind==="familiar"){
  if(s.familiar?.battle){alert("請先結束目前戰鬥魔寵，再記錄新形態。");return false;}
  if(s.familiar?.creatureId&&s.familiar.creatureId!==x.id&&!confirm("確定以新魔寵形態替換角色卡上的舊魔寵紀錄？"))return false;
  const record={creatureId:x.id,nickname:"",spirit:s.familiar?.spirit||"fey",notes:s.familiar?.notes||"",status:"present"};
  if(record.spirit==="undead"&&!window.WarlockFamiliar?.isStoredEligible?.(x,s,record))record.spirit="fey";
  s.familiar=record;
 }else if(kind==="wildShape"){
  if(v.wildShape.length>=wildLimit(s)){alert("已達這個德魯伊等級可記錄的荒野變形已知形態數量，請先移除一項。");return false;}
  v.wildShape.push(x.id);
 }else if(kind==="companion"){
  const previous=selectedCompanion(s);
  if(previous&&previous.id!==x.id&&!confirm("確定更換目前的原初夥伴資料卡？"))return false;
  if(typeof classChoiceStore2024!=="function")return false;
  classChoiceStore2024("遊俠").primalBeast=zh(x).nameZh;
 }else if(kind==="summon"){
  if(v.summons.length>=16){alert("召喚生物速查最多保留 16 筆，請先移除一筆。");return false;}
  v.summons.push({creatureId:x.id,spell});
 }else if(kind==="mount"){
  if(v.mounts.length>=12){alert("坐騎參考最多保留 12 筆，請先移除一筆。");return false;}
  v.mounts.push(x.id);
 }else return false;
 if(typeof autoSave==="function")autoSave();
 if(typeof go==="function")go(7);
 if(typeof toast==="function")toast("已導入："+(zh(x).nameZh||x.name));
 return true;
}
function remove(kind,id,spell){
 if(typeof S==="undefined")return;
 const v=lib(S);
 if(kind==="wildShape")v.wildShape=v.wildShape.filter(x=>x!==id);
 else if(kind==="summon"){v.summons=v.summons.filter(x=>!(x.creatureId===id&&x.spell===spell));if(S.play?.creatureHp)delete S.play.creatureHp["summon|"+id+"|"+spell];}
 else if(kind==="mount")v.mounts=v.mounts.filter(x=>x!==id);
 else if(kind==="companion"){if(selectedCompanion(S)?.id===id&&S.classChoices2024?.["遊俠"])S.classChoices2024["遊俠"].primalBeast="";}
 else return;
 if(typeof autoSave==="function")autoSave();
 if(typeof renderFinal==="function")renderFinal();
 if(kind==="summon"&&typeof renderPlayStatusTab==="function")renderPlayStatusTab();
}
function button(kind,x,s,spell,title){
 const used=imported(kind,x,s,spell);
 const reason=info(kind,x,s,spell);
 return '<button type="button" class="ci-btn" data-ci-import="'+ESC(kind)+'" data-ci-id="'+ESC(x.id)+'"'+(spell?' data-ci-spell="'+ESC(spell)+'"':'')+(reason?' disabled title="'+ESC(reason)+'"':'')+'>'+ESC(used?"已導入："+title:"導入："+title)+'</button>';
}
function buttons(s,x){
 if(!s||!s.cls||s.ruleset!=="2024")return "";
 const a=[],f=typeof prFamiliarKind==="function"?prFamiliarKind(x):"";
 if(f==="normal"||f==="chain")a.push(button("familiar",x,s,"","魔寵"));
 if(x.wildBaseMin!=null||x.wildMoonMin!=null)a.push(button("wildShape",x,s,"","荒野變形"));
 if(x.summonedByClass)a.push(button("companion",x,s,"","原初夥伴"));
 for(const spell of summonSpellNames(x))a.push(button("summon",x,s,spell,"召喚參考 "+(typeof prSpellZh==="function"?prSpellZh(spell):spell)));
 if(typeof prMountKind==="function"&&prMountKind(x))a.push(button("mount",x,s,"","坐騎參考"));
 return a.length?'<div class="ci-ref-actions"><div class="ci-ref-title">快速導入目前角色卡</div><div class="ci-buttons">'+a.join("")+'</div><small>導入僅建立速查紀錄，不會授予新法術、職業特性或控制怪物；坐騎仍須 DM 裁定。</small></div>':"";
}
function quickAction(s,x){
 if(x.wildBaseMin==null&&x.wildMoonMin==null)return "";
 const ids=s?.creatureLibrary?.wildShape||[],used=ids.includes(x.id);
 let reason="";
 if(!s?.cls)reason="請先建立或讀取德魯伊角色";
 else if(s.ruleset!=="2024")reason="目前僅支援 2024 德魯伊";
 else if(s.cls.n!=="德魯伊")reason="目前角色不是德魯伊";
 else if(!wildEligible(s,x))reason=wildShapeBlockReason(s,x);
 else if(!used&&ids.length>=wildLimit(s))reason="已達目前等級的已知形態上限";
 const shown=used?"已導入 · 查看角色卡":"導入荒野變形";
 return '<div class="ci-quick-action"><button type="button" class="ci-btn ci-quick-btn" data-ci-import="wildShape" data-ci-id="'+ESC(x.id)+'"'+(reason?' disabled title="'+ESC(reason)+'"':'')+'>'+shown+'</button>'+(reason?'<span class="ci-quick-reason">'+ESC(reason)+'</span>':'')+'</div>';
}
function blockRows(name,rows){
 return Array.isArray(rows)&&rows.length?'<details class="ci-rules"><summary>'+ESC(name)+'（'+rows.length+'）</summary>'+rows.map(r=>'<div class="ci-rule"><b>'+ESC(r.h||"")+'</b><p>'+ESC(r.t||"")+'</p>'+(typeof conditionCardsHTML5R==="function"?conditionCardsHTML5R(r.t,{edition:"2024"}):"")+'</div>').join("")+'</details>':"";
}
function primalCompanionStats5R(x,s){
 if(!companionEligible(s,x))return null;
 const lv=rangerLevel(s);
 const wisScore=typeof S!=="undefined"&&s===S&&typeof finalScore==="function"?finalScore("wis"):null;
 if(wisScore==null||!Number.isFinite(wisScore))return {ready:false,level:lv};
 const wisdom=Math.floor((wisScore-10)/2);
 const proficiency=typeof S!=="undefined"&&s===S&&typeof pb==="function"?pb():2+Math.floor((lv-1)/4);
 const ac=String(x.ac||"").match(/^(\d+) plus your Wisdom modifier$/i);
 const hp=String(x.hpSpecial||"").match(/^(\d+) plus (four|five) times your Ranger level/i);
 const attack=String(x.actions?.find(a=>a.h==="Beast's Strike")?.t||"").match(/Hit:\s*(\d+d\d+)\s*\+\s*(\d+) plus your Wisdom modifier/i);
 if(!ac||!hp||!attack)return {ready:false,level:lv,sourceUnparsed:true};
 const hpPer=hp[2]==="four"?4:5;
 return {ready:true,level:lv,wisScore,wisdom,proficiency,ac:+ac[1]+wisdom,acBase:+ac[1],hp:+hp[1]+hpPer*lv,hpBase:+hp[1],hpPer,hit:proficiency+wisdom,dc:8+proficiency+wisdom,damageDie:attack[1],damageBase:+attack[2],damageFlat:+attack[2]+wisdom};
}
function primalCompanionCard5R(x,s){
 const m=primalCompanionStats5R(x,s);if(!m)return "";
 const z=zh(x),signed=n=>(n>=0?"+":"")+n;
 if(!m.ready)return `<div class="ci-warning">${m.sourceUnparsed?"原始夥伴規則公式無法辨識，請核對來源；未套入推測數字。":"請先完成角色的感知屬性值，夥伴的護甲與攻擊才可正確計算。"}</div>`;
 const speeds=Object.entries(x.speed||{}).map(([k,v])=>(SPEED[k]||k)+" "+v+" 呎").join("、");
 const source=text=>'<details class="ci-calc"><summary>計算來源</summary><div class="ci-calc-body">'+ESC(text)+'</div></details>';
 const attrs=Object.entries(TYPES).map(([k,title])=>{const value=Number(x[k]),base=Math.floor((value-10)/2),total=base+m.proficiency;
  return `<div class="ci-ability-stat">${title} <b>${value} (${signed(base)})</b><div class="ci-check"><span>檢定／豁免</span><strong>${signed(total)}</strong></div>${source(title+"調整值 "+signed(base)+" + 熟練 "+signed(m.proficiency))}</div>`;
 }).join("");
 const hitSource=`熟練 ${signed(m.proficiency)} + 感知 ${signed(m.wisdom)}`;
 const acSource=`${m.acBase} + 感知 ${signed(m.wisdom)}`;
 const hpSource=`${m.hpBase} + ${m.hpPer} × 遊俠 ${m.level} 級`;
 const dmgSource=`${m.damageDie} + ${m.damageBase}（固定傷害加值） + 感知 ${signed(m.wisdom)}`;
 const type=x.name==="Beast of the Land"?"鈍擊／穿刺／揮砍傷害":x.name==="Beast of the Sea"?"鈍擊／穿刺傷害":"揮砍傷害";
 const unlocked=Object.entries((typeof PROG_2024!=="undefined"?PROG_2024["遊俠"]?.subs?.find(sub=>sub.n==="獸王")?.f:null)||{}).filter(([level])=>+level>3&&+level<=m.level).map(([level,raw])=>{const detail=window.resolveFeatureRule2024?.("遊俠","獸王",raw,+level)||"";return `<details class="ci-rules"><summary>獸王 ${level} 級：${ESC(raw)}</summary><p>${ESC(detail||"請查閱子職業特性說明")}</p></details>`}).join("");
 const rider=x.name==="Beast of the Land"?"直線移動至少 20 呎後命中：另造成 1d6 同類傷害；大型或更小目標倒地。":x.name==="Beast of the Sea"?`命中後擒抱；逃脫 DC ${m.dc}（8 + 熟練 ${signed(m.proficiency)} + 感知 ${signed(m.wisdom)}）。`:"飛行離開敵人觸及時不引發藉機攻擊。";
 return `<div class="ci-companion-actual" data-primal-derived="1"><div class="ci-stat-grid"><div class="ci-metric">護甲等級 <b>${m.ac}</b>${source(acSource)}</div><div class="ci-metric">生命值 <b>${m.hp}</b>${source(hpSource)}</div><div class="ci-metric">速度 <b>${ESC(speeds)}</b></div><div class="ci-metric">熟練加值 <b>${signed(m.proficiency)}</b>${source("繼承遊俠角色")}</div><div class="ci-metric">野獸打擊命中加值 <b>${signed(m.hit)}</b>${source(hitSource)}</div><div class="ci-metric">傷害 <b>${m.damageDie} ${signed(m.damageFlat)}</b><div class="ci-damage-type">${ESC(type)} · 固定傷害加值 ${signed(m.damageBase)}</div>${source(dmgSource)}</div><div class="ci-metric">法術豁免 DC <b>${m.dc}</b>${source("8 + 熟練 "+signed(m.proficiency)+" + 感知 "+signed(m.wisdom))}</div><div class="ci-metric">被動察覺 <b>${Number(x.passive||0)+m.proficiency}</b>${source("原始 "+x.passive+" + 原初聯結 "+m.proficiency)}</div></div>
 <div class="ci-abilities">${attrs}</div><div class="ci-note">${ESC(rider)}</div>
 <p class="ci-note">原初聯結：六項屬性檢定與豁免均加入遊俠熟練加值；數字隨角色等級、感知及熟練加值自動更新。</p>
 ${blockRows("原始特性",z.traitsZh)}${unlocked}
 <details class="ci-rules"><summary>原始資料來源：2024 玩家手冊｜${ESC(label(x))}（XPHB ${ESC(x.page)} 頁）</summary><div class="ci-rule"><b>護甲</b><p>${ESC(z.acZh||"尚無繁中規則資料，請查閱原始來源。")}</p><b>生命值</b><p>${ESC(z.hpZh||"尚無繁中規則資料，請查閱原始來源。")}</p><b>野獸打擊</b><p>${ESC(z.actionsZh?.[0]?.t||"尚無繁中規則資料，請查閱原始來源。")}</p></div></details></div>`;
}
function creatureDefenseHTML(x,z,m){
 let resist=z.resistZh||"",immune=z.immuneZh||"";
 if(m&&x.id==="elemental-spirit|xphb"){
  const chosen=SUMMON_FORMS[x.id][m.form];
  const selected=text=>text.split("；").map(x=>x.trim()).filter(Boolean).flatMap(text=>{
   const match=text.match(/^(.*?)（僅([氣土火水])）$/);
   return !match?[text]:match[2]===chosen?[match[1]]:[];
  }).join("、");
  resist=selected(resist)||"無";immune=selected(immune)||"無";
 }
 const rows=[["傷害易傷",z.vulnerableZh],["傷害抗性",resist],["傷害免疫",immune],["狀態免疫",z.conditionImmuneZh]];
 return rows.some(([,value])=>value)?'<div class="ci-defense">'+rows.filter(([,value])=>value).map(([name,value])=>'<p>'+ESC(name+"："+value)+'</p>').join("")+'</div>':"";
}
function stat(x,s,spell="",choice=null){
 if(companionEligible(s,x))return primalCompanionCard5R(x,s);
 const m=spell?(choice?summonStatsForChoice(x,s,spell,choice):summonStats(x,s,spell)):null;
 const z=zh(x),speeds=Object.entries(m?.speed||x.speed||{}).map(([k,val])=>(SPEED[k]||k)+" "+val+" 呎"+(x.id==="elemental-spirit|xphb"&&m?.form==="Air"&&k==="fly"?"（懸浮）":"")).join("、");
 let ac=m?.ac??(z.acZh||x.ac||"—"),hp=m?.hp??(z.hpZh||x.hpSpecial||x.hp||"—");
 if(x.summonedByClass&&s.ruleset==="2024"&&s.cls?.n==="遊俠"&&typeof finalScore==="function"){
  const wis=finalScore("wis");
  if(wis!=null&&/13 plus your Wisdom modifier/.test(x.ac))ac+="（目前 "+(13+Math.floor((wis-10)/2))+"）";
  const m=String(x.hpSpecial||"").match(/^(\d+) plus (four|five) times your Ranger level/);
  if(m)hp+="（目前 "+(+m[1]+(m[2]==="four"?4:5)*rangerLevel(s))+"）";
 }
 const main='<div class="ci-stat-grid"><span>護甲等級 <b>'+ESC(ac)+'</b></span><span>生命值 <b>'+ESC(hp)+'</b></span><span>速度 <b>'+ESC(spell&&summonProfile(x,spell)&&!m?"依形態與環階（尚未設定）":speeds||"—")+'</b></span><span>CR <b>'+ESC(x.cr??"—")+'</b></span><span>被動察覺 <b>'+ESC(x.passive??"—")+'</b></span></div>';
 const abilities='<div class="ci-abilities">'+Object.entries(TYPES).map(([k,title])=>'<span>'+title+' <b>'+ESC(x[k]??"—")+'</b></span>').join("")+'</div>';
 return (spell&&!choice?materialHTML(spell)+summonConfigHTML(x,s,spell):"")+main+creatureDefenseHTML(x,z,m)+(m?summonResolvedActions(x,s,m):"")+abilities+(spell&&m?'<p class="ci-note">下方保留完整來源規則（含其他形態），只套用本次所選形態。</p>':"")+blockRows("特性",z.traitsZh)+blockRows("施法",z.spellcastingZh)+blockRows("動作",z.actionsZh)+blockRows("附贈動作",z.bonusZh)+blockRows("反應",z.reactionsZh)+blockRows("傳奇動作",z.legendaryZh);
}
// The known-form card is a preview, never a second character HP pool.
function wildShapeReference(x,s){
 if(s?.ruleset!=="2024"||s.dlcId||s.wowClassId||!wildEligible(s,x))return "";
 if(Object.entries(s.classLevels||{}).some(([name,level])=>name!=="德魯伊"&&Number(level)>0))
  return '<p class="ci-note">多職角色請依實際德魯伊等級、結社與保留裝備裁定；使用角色原有 HP 與臨時 HP。</p>';
 const level=druidLevel(s),isMoon=moon(s),base=/^\d+$/.test(String(x.ac))?Number(x.ac):null;
 const wis=typeof S!=="undefined"&&s===S&&typeof finalScore==="function"?finalScore("wis"):null;
 const w=wis!=null&&Number.isFinite(wis)?Math.floor((wis-10)/2):null;
 const ac=base==null||(isMoon&&w==null)?null:isMoon?Math.max(base,13+w):base;
 const source=ac==null?"依野獸資料及有效結社規則核對":isMoon?"（野獸 "+base+" 與 13＋感知 "+(w>=0?"+":"")+w+" 取高）":"（野獸原始護甲）";
 return '<div class="ci-note" data-ci-wild-reference="1"><b>獸形 AC：'+ESC(ac==null?"待核":ac)+'</b> '+ESC(source)+'；未含仍可穿戴的裝備／法術加值。<br><b>變形時獲得臨時 HP：'+(level*(isMoon?3:1))+'</b>；原有角色 HP 不變。以角色的 HP／臨時 HP 控制受傷，不另開野獸 HP。'+(isMoon?"<br>月亮結社只可施放結社賦予的法術（18 級野獸施法另依其規則）。":level>=18?"<br>野獸施法：不可施放需標價或消耗材料的法術。":"<br>不能施放新法術，但既有專注法術得以維持。")+'<br><small>以下為原始野獸資料，並非角色的目前 AC／HP。</small></div>';
}
function card(kind,x,s,spell){
 const title=label(x),ok=kind==="wildShape"?wildEligible(s,x):kind==="companion"?companionEligible(s,x):true;
 const warning=!ok?'<div class="ci-warning">目前角色不符合此形態使用條件，保留舊紀錄供查閱。</div>':"";
 const dis=kind==="companion"?"":'<button type="button" class="ci-remove" data-ci-remove="'+kind+'" data-ci-id="'+ESC(x.id)+'"'+(spell?' data-ci-spell="'+ESC(spell)+'"':'')+'>移除速查</button>';
 return '<details class="ci-card" data-ci-kind="'+ESC(kind)+'" data-ci-id="'+ESC(x.id)+'" data-ci-spell="'+ESC(spell||"")+'"><summary>'+ESC(title)+(spell?' <small>· '+ESC(typeof prSpellZh==="function"?prSpellZh(spell):spell)+'</small>':"")+'</summary>'+warning+(kind==="wildShape"?wildShapeReference(x,s):"")+stat(x,s,spell)+dis+'</details>';
}
function render(s){
 if(!s?.cls||s.ruleset!=="2024")return "";
 const v=lib(s),isDruid=!!druidLevel(s),isRanger=!!rangerLevel(s)&&subclass(s)==="獸王",comp=selectedCompanion(s);
 let h='<section class="fs-sec ci-panel" id="ciSheet"><div class="st">生物與變形速查 · 已導入角色卡</div>';
 h+='<p class="ci-note">這裡儲存生物來源 ID 與已選召喚形態、環階；規則數值從 2024/2025 原始生物資料讀取，重新讀檔後保留。導入不會增加施法能力、資源或自動判定合法性。</p>';
 h+='<div class="ci-buttons"><button type="button" class="ci-btn" data-ci-open="1">前往「工具速查 → 生物」選擇並導入</button><button type="button" class="ci-btn" data-ci-open="summon">召喚生物圖鑑</button></div>';
 if(isDruid||v.wildShape.length){
  h+='<h4>荒野變形 · '+v.wildShape.length+' / '+(isDruid?wildLimit(s):"—")+' 種已知形態</h4>';
  h+='<p class="ci-note">變形時依德魯伊特性決定可用 CR、飛行速度與臨時生命值；生物原始生命值不直接取代角色生命值。</p>';
  h+=v.wildShape.length?v.wildShape.map(id=>byId(id)).filter(Boolean).map(x=>card("wildShape",x,s)).join(""):'<p class="ci-note">尚未導入形態。可從速查按「導入：荒野變形」。</p>';
 }
 if(isRanger||comp){
  h+='<h4>獸王原初夥伴</h4><p class="ci-note">沿用升級畫面既有的「原初夥伴」選項，長休更換依職業規則。護甲及生命值隨角色屬性、遊俠等級變動。</p>';
  h+=comp?card("companion",comp,s):'<p class="ci-note">尚未選擇，請到生物分類「獸王夥伴」導入。</p>';
 }
 if(v.summons.length){
  h+='<h4>法術召喚參考（'+v.summons.length+'）</h4><p class="ci-note">這些只是已收藏的生物資料卡；是否能召喚及如何指揮仍由已準備法術、法術位及法術原文決定。</p>';
  h+=v.summons.map(r=>{const x=byId(r.creatureId);return x?card("summon",x,s,r.spell):""}).join("");
 }
 if(v.mounts.length){
  h+='<h4>坐騎參考（'+v.mounts.length+'）</h4><p class="ci-note">標準坐騎仍須符合體型、意願與受訓條件；特殊候選須由 DM 判定。</p>';
  h+=v.mounts.map(id=>byId(id)).filter(Boolean).map(x=>card("mount",x,s)).join("");
 }
 h+='</section>';return h;
}
document.addEventListener("click",function(e){
 const a=e.target.closest?.("button[data-ci-import],button[data-ci-remove],button[data-ci-open],button[data-ci-config]");
 if(!a)return;
 if(a.dataset.ciConfig){
  const panel=a.closest(".ci-summon-config"),form=panel?.querySelector("[data-ci-form]")?.value,slot=Number(panel?.querySelector("[data-ci-slot]")?.value),id=a.dataset.ciId,spell=a.dataset.ciSpell;
  if(!configureSummon(S,id,spell,form,slot)){if(typeof toast==="function")toast("無法辨識此召喚數值，請核對規則來源");return;}
  const isPlay=!!a.closest(".psc-card");
  if(typeof autoSave==="function")autoSave();
  if(isPlay&&typeof renderPlayStatusTab==="function")renderPlayStatusTab();else if(typeof renderFinal==="function"){renderFinal();[...document.querySelectorAll("#ciSheet .ci-card")].find(c=>c.dataset.ciId===id&&c.dataset.ciSpell===spell)?.setAttribute("open","");}
  if(typeof toast==="function")toast("已套用召喚數值");return;
 }
 if(a.dataset.ciImport){add(a.dataset.ciImport,a.dataset.ciId,a.dataset.ciSpell||"");return;}
 if(a.dataset.ciRemove){remove(a.dataset.ciRemove,a.dataset.ciId,a.dataset.ciSpell||"");return;}
 if(a.dataset.ciOpen){
  if(typeof closeAllRulePopovers==="function")closeAllRulePopovers();
  if(typeof go==="function"){
   go(8);
   if(typeof refTab!=="undefined"){
    refTab="creature";
    if(typeof creatureRefState!=="undefined"){
     creatureRefState.source.clear();
     if(["summon","spell"].includes(a.dataset.ciOpen)){const spell=a.dataset.ciOpen==="spell"?a.dataset.ciSpell:"";creatureRefState.q=spell==="Find Familiar"?"":spell||"";creatureRefState.cr="all";creatureRefState.size.clear();creatureRefState.type.clear();creatureRefState.mode=new Set([spell==="Find Familiar"?"familiar":"summon"]);}
     else if(druidLevel(S)){creatureRefState.mode=new Set(["wildshape"]);creatureRefState.druidLevel=druidLevel(S);creatureRefState.moon=moon(S);}
     else if(rangerLevel(S)&&subclass(S)==="獸王")creatureRefState.mode=new Set(["companion"]);
     else if(S.cls?.n==="邪術師")creatureRefState.mode=new Set(["familiar"]);
     else creatureRefState.mode=new Set(["player"]);
    }
    document.querySelectorAll("#refTabs button").forEach(x=>x.classList.toggle("active",x.dataset.r==="creature"));
    renderRef();
   }
  }
 }
});
const st=document.createElement("style");
st.textContent='.ci-quick-action{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:9px 12px;border-top:1px solid #c8af86;background:#fffaf0}.ci-quick-btn{font-weight:700!important;min-height:42px!important;border-width:2px!important}.ci-quick-reason{font:13px/1.6 sans-serif;color:#6b4637}.ci-panel{line-height:1.7}.ci-note{font:14px/1.75 "PingFang TC","Microsoft JhengHei",sans-serif;color:#43352d;margin:8px 0}.ci-panel h4{margin:13px 0 5px;font-size:16px}.ci-buttons{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0}.ci-btn{border:1px solid #9f8159;background:#fffaf0;color:#4c392b;border-radius:5px;padding:8px 11px;font:inherit;font-size:13.5px;min-height:38px;cursor:pointer}.ci-btn:hover{border-color:#963c35}.ci-btn:disabled{opacity:.55;cursor:not-allowed}.ci-ref-actions{border-top:1px solid #d7c7aa;margin-top:14px;padding-top:10px}.ci-ref-title{font-size:14px;font-weight:700}.ci-ref-actions small{display:block;font-size:12px;line-height:1.7}.ci-card{border:1px solid #c8af86;background:#fffdf7;padding:9px 12px;margin:9px 0;min-width:0}.ci-card summary{font-size:15px;cursor:pointer;font-weight:700;overflow-wrap:anywhere}.ci-card summary small{font-weight:400}.ci-stat-grid,.ci-abilities{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:10px 0}.ci-stat-grid>span,.ci-abilities>span{padding:6px 8px;border:1px solid #d1c4ae;min-width:0;overflow-wrap:anywhere;font-size:13.5px}.ci-stat-grid>span>b,.ci-abilities>span>b{display:block;font-size:14px}.ci-rules{border-top:1px solid #d3c1a4;margin-top:8px;padding:7px 0}.ci-rules summary{font-size:14px}.ci-rule{margin:8px 0;line-height:1.75;font-size:15px;font-family:"PingFang TC","Microsoft JhengHei",sans-serif}.ci-rule p{margin:3px 0 8px}.ci-warning{color:#a22c21;font-size:13px}.ci-remove{border:1px solid #a45f58;background:#fff;color:#943b32;padding:8px;min-height:36px;margin:9px 0;font:inherit;cursor:pointer}@media(max-width:480px){.ci-stat-grid,.ci-abilities{grid-template-columns:repeat(2,minmax(0,1fr))}.ci-panel{min-width:0}.ci-buttons>*{flex:1 1 180px}}';
st.textContent+=".ci-companion-actual{margin:7px 0 12px;overflow-wrap:anywhere}.ci-companion-actual .ci-stat-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.ci-metric,.ci-ability-stat{padding:10px 12px;border:1px solid #d1c4ae;min-width:0;font-size:15px;line-height:1.45;align-self:start}.ci-metric>b{display:block;font-size:24px;color:#6d2d23;line-height:1.25;margin:4px 0;font-variant-numeric:tabular-nums}.ci-metric:nth-child(3)>b{font-size:18px}.ci-ability-stat>b{display:block;font-size:17px;margin:3px 0}.ci-check{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 8px;border-top:1px solid #ded1ba;padding-top:5px;margin-top:5px}.ci-check>span{font-size:14px;font-weight:700}.ci-check>strong{font-size:27px;line-height:1.2;color:#6d2d23;font-variant-numeric:tabular-nums}.ci-calc{margin-top:5px}.ci-calc>summary{font-size:13px;line-height:1.5;min-height:28px;color:#715740;font-weight:500;cursor:pointer}.ci-calc-body,.ci-damage-type{font-size:14px;line-height:1.6;color:#594b3b}.ci-companion-actual .ci-abilities{grid-template-columns:repeat(3,minmax(0,1fr))}@media(min-width:1200px){.ci-companion-actual .ci-abilities{grid-template-columns:repeat(6,minmax(0,1fr))}}@media(max-width:720px){.ci-companion-actual .ci-stat-grid,.ci-companion-actual .ci-abilities{grid-template-columns:repeat(2,minmax(0,1fr))}.ci-metric,.ci-ability-stat{padding:8px}.ci-metric>b{font-size:22px}.ci-check>strong{font-size:25px}}";
st.textContent+=".ci-material{font-size:14px;line-height:1.65;color:#4c392b;background:#f4ebd7;border-left:3px solid #9f8159;padding:7px 10px;margin:6px 0;overflow-wrap:anywhere}.ci-material b{color:#75452a;margin-right:6px}.ci-material-row small{font-weight:700;color:#715740}.ci-material-cost{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin-top:3px}.ci-material-price{font-size:16px;color:#75452a;font-weight:800;font-variant-numeric:tabular-nums}.ci-material-consume{font-size:14px;color:#4c392b}";
st.textContent+=".ci-summon-config{display:flex;flex-wrap:wrap;align-items:end;gap:8px;padding:10px;border:1px solid #c8af86;background:#fffaf0;margin:8px 0}.ci-summon-config label{display:grid;gap:4px;min-width:0;flex:1 1 110px;font-size:14px;font-weight:700}.ci-summon-config select{width:100%;min-height:42px;font:inherit;color:#4c392b;background:#fffdf7;border:1px solid #9f8159}.ci-summon-config small{flex-basis:100%;line-height:1.6}.ci-summon-attacks{border-left:3px solid #a76138;background:#fbf2e1;padding:8px 10px;margin:8px 0}.ci-summon-attacks p{margin:4px 0}";
st.textContent+=".ci-spell-compendium{display:block;width:100%;margin:8px 0;font-weight:700}";
st.textContent+=".ci-summon-dice{display:flex;flex-wrap:wrap;gap:8px}.ci-summon-dice button{min-height:42px}";
document.head.appendChild(st);
window.CreatureImport5R={wildShapeReference,primalCompanionStats5R,normalize,buttons,quickAction,stat,render,add,remove,wildLimit,wildEligible,companionEligible,summonSpellNames,selectedCompanion,materialHTML,materialForCreature,spellMaterialHTML,spellCompendiumHTML,summonProfile,summonStats,summonStatsForChoice,configureSummon};
})();