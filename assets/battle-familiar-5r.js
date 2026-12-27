/* AU candidate: a temporary projection on the existing single S.familiar record.
   Reference: https://sites.google.com/view/dnd5r-2/法術規則/法術表語姿材/au-奧術覺醒/戰鬥魔寵-battle-familiar ; exact English source pending.
   Never substitutes a second creature, slot engine, or combat state. */
(function(){
"use strict";
const base=window.WarlockFamiliar;if(!base)return;
const FORM={brute:"蠻勇",flyer:"掠空",stalker:"潛獵"},TYPES={celestial:"天界",fey:"妖精",fiend:"邪魔"};
const esc=s=>String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const valid=s=>s?.ruleset==="2024"&&!s.wowClassId&&!s.dlcId&&!s.spChoices?.wowOriginId;
const copy=x=>JSON.parse(JSON.stringify(x));
function stats(b){
 const lv=b.level,br=b.form==="brute",fly=b.form==="flyer";
 return {ac:11+lv+(br?2:0),hp:(br?30:20)+5*(lv-2),speed:40,swim:30,fly:fly?30:0,attack:b.attack,attacks:Math.floor(lv/2),damage:"1d8+"+(3+lv),checkBonus:Math.floor(lv/2)};
}
function normalizeBattle(b){
 if(!b||!FORM[b.form]||!Number.isInteger(b.level)||b.level<2||b.level>9||!Number.isInteger(b.attack)||Math.abs(b.attack)>50)return null;
 if(b.rounds!=null&&(!Number.isInteger(b.rounds)||b.rounds<1||b.rounds>600))return null;
 const rec={form:b.form,level:b.level,attack:b.attack,hp:0,rounds:b.rounds??null};
 rec.hp=Math.max(0,Math.min(stats(rec).hp,Math.trunc(Number(b.hp)||0)));
 return rec.hp?rec:null;
}
function normalize(raw){
 if(!raw)return null;
 const battle=normalizeBattle(raw.battle),ordinary=baseNormalize(raw);
 if(ordinary)return battle?{...ordinary,battle}:ordinary;
 if(!battle||raw.creatureId)return null;
 return {creatureId:null,spirit:TYPES[raw.spirit]?raw.spirit:"fey",status:"present",notes:"",battle};
}
const baseNormalize=base.normalize,baseRender=base.render,baseSelectedStats=base.selectedStats;
function profiles(s){
 if(!valid(s)||typeof spellDb!=="function"||!spellDb().some(sp=>sp.identifier==="battle-familiar"&&sp.eng==="Battle Familiar"&&sp.n==="戰鬥魔寵"&&sp.lv===2&&sp.school==="C"&&sp.expansion==="AU"))return [];
 const n="戰鬥魔寵",out=[],ci=typeof castInfo==="function"?castInfo():null,known=s.prepared?.has?.(n)||false;
 const grant=(typeof grantedSpells2024==="function"?grantedSpells2024():[]).find(g=>g.n===n);
 const feat=grant&&typeof expansionOwnedFeats==="function"&&expansionOwnedFeats().some(x=>x.feat.id==="au-2026/warlike-familiar");
 const fromClass=ci&&spellDb().some(sp=>sp.n===n&&sp.cls.includes(ci.code))&&(known||grant&&!feat);
 const push=(id,label,ability,max)=>{const key=({"智力":"int","感知":"wis","魅力":"cha",int:"int",wis:"wis",cha:"cha"})[ability],score=key&&finalScore(key);if(score!=null&&max>=2)out.push({id,label,max,attack:spellAttackBonus(score)})};
 if(fromClass&&ci)push("class",ci.ability+"施法",ci.ability,ci.max);
 if(feat){
   const choice=typeof effectiveOriginFeatChoices==="function"?effectiveOriginFeatChoices().find(x=>x.feat==="魔寵之友")?.picks:null;
   const note=String(grant.note||""),m=note.match(/施法屬性[：:]\s*(智力|感知|魅力)/);
   const ability=m?.[1]||Object.values(choice||{}).find(v=>["智力","感知","魅力","int","wis","cha"].includes(v));
   push("feat","戰爭魔寵專長",ability,Math.max(2,ci?.max||2));
 }
 return out;
}
function spell(s){
 if(!valid(s))return null;
 const sp=spellDb().find(x=>x.identifier==="battle-familiar"&&x.eng==="Battle Familiar"&&x.lv===2&&x.expansion==="AU");
 if(!sp)return null;const row={...sp,comp:SPELL_META[sp.n]?.comp||""},req=window.SpellMaterial5R?.requirement(row);
 return req?.kind==="priced"&&req.costCp===2500&&req.key==="mat:鑽石"&&!req.consumed?row:null;
}
function costs(s){
 if(!valid(s)||s!==S||!spell(s)||s.play?.turn?.quickenedSpell2024)return [];
 const out=[];
 const free=typeof playStatusFeatResources==="function"?playStatusFeatResources().find(r=>r.k.split("|").map(decodeURIComponent).includes("au-2026/warlike-familiar")&&r.k.split("|").map(decodeURIComponent).includes("exp-au-battle-familiar")):null;
 for(const profile of profiles(s)){
   if(profile.id==="feat"&&free&&(s.play?.res?.[free.k]??0)===0)out.push({id:"feat|free",profile,level:2,freeKey:free.k,label:"戰爭魔寵：免費二環（長休恢復）"});
   for(const slot of playStatusSlots()){
    if(s.play?.turn?.spellSlotCast2024||slot.level<2||slot.level>profile.max)continue;
    const used=s.slotsUsed[slot.key]??0;
    if(Number.isSafeInteger(used)&&used>=0&&used<slot.max)out.push({id:profile.id+"|"+slot.key,profile,level:slot.level,slotKey:slot.key,label:profile.label+" · "+slot.label+"（剩餘 "+(slot.max-used)+"）"});
   }
 }
 return out;
}
function blocked(s){
 return !valid(s)||!s.play?.turn||s.play.turn.action!==false||s.play.hp===0||Number(s.play.exhaustion2024)>=6||["incapacitated","paralyzed","petrified","stunned","unconscious"].some(id=>s.play.conditions2024?.[id])||!!s.familiar?.battle||!!(s.familiar?.creatureId&&(s.familiar.status!=="present"||s.familiar.auHp===0||s.play.creatureHp?.["familiar|"+s.familiar.creatureId]?.current===0));
}
function atomic(s,label,fn,save=()=>saveCurrent(true),inventory=false){
 if(s!==S||!valid(s)||!window.PlayStatusUndo5R||!houseP0CanRoll())return false;
 const undo=window.PlayStatusUndo5R,max=syncPlayHP(),before=undo.snapshot(s,inventory),prior={familiar:s.familiar,play:s.play,slots:s.slotsUsed,gear:s.gear};
 s.familiar=s.familiar?copy(s.familiar):null;s.play=copy(s.play);s.slotsUsed={...s.slotsUsed};
 try{if(!fn())throw Error("未完成");s.familiar=normalize(s.familiar);if(!undo.record(s,label,before,max)||!save())throw Error("未保存");return true}
 catch(_){s.familiar=prior.familiar;s.play=prior.play;s.slotsUsed=prior.slots;s.gear=prior.gear;return false}
}
function commit(s,{costId,form,spirit,confirmed}={},save){
 if(confirmed!==true||blocked(s)||!FORM[form]||!s.familiar?.creatureId&&!TYPES[spirit])return false;
 const cost=costs(s).find(x=>x.id===costId),row=spell(s),api=window.SpellMaterial5R;
 if(!cost||!row||!api.check(s,row).ok)return false;
 return atomic(s,"戰鬥魔寵：施法",()=>{
   const result=api.cast(s,row,{castId:"battle-familiar-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2),confirmed:true});
   if(!result.ok||result.deducted||result.duplicate)return false;
   if(cost.freeKey)s.play.res[cost.freeKey]=1;else {s.slotsUsed[cost.slotKey]=(s.slotsUsed[cost.slotKey]??0)+1;s.play.turn.spellSlotCast2024=true;}
   // Preserve normal creature identity and current HP; temporary projection only.
   const battle={form,level:cost.level,attack:cost.profile.attack,rounds:600};battle.hp=stats(battle).hp;
   s.familiar=s.familiar?.creatureId?{...s.familiar,battle}:{creatureId:null,spirit,notes:"",status:"present",battle};
   s.play.turn.action=true;if(typeof playStatusQuickenedKnown5R==="function"&&playStatusQuickenedKnown5R())s.play.turn.leveledSpellCast2024=true;
   return true;
 },save,true);
}
function end(s){if(!valid(s)||!s.familiar?.battle)return false;if(s.familiar.creatureId){s.familiar={...s.familiar};delete s.familiar.battle;}else s.familiar=null;return true}
function tick(s){
 if(!valid(s)||!s.familiar?.battle||!Number.isInteger(s.familiar.battle.rounds))return;
 const rounds=s.familiar.battle.rounds-1;if(rounds<=0)end(s);else s.familiar={...s.familiar,battle:{...s.familiar.battle,rounds}};
}
function endCommit(s,save){return atomic(s,"戰鬥魔寵：結束",()=>end(s),save)}
function hpCommit(s,n,save){
 if(!s.familiar?.battle||!Number.isInteger(n)||n<0||n>stats(s.familiar.battle).hp)return false;
 return atomic(s,"戰鬥魔寵：生命值",()=>{if(!n)return end(s);s.familiar.battle.hp=n;return true},save)
}
function card(s){
 const b=s.familiar?.battle;if(!b)return "";
 const x=stats(b),enhance=!!s.familiar.creatureId,intercept=typeof expansionOwnedFeats==="function"&&expansionOwnedFeats().some(r=>r.feat.id==="au-2026/warlike-familiar");
 return '<div class="wf-selected" data-bf-card><h4>戰鬥魔寵 · '+FORM[b.form]+'（AU 候選）</h4><p>使用 '+b.level+' 環；'+(enhance?"強化現有魔寵，保留本體生命值":"獨立召喚，普通生命值")+'。自行擲先攻，最長1小時、無專注；'+(b.rounds===null?"舊紀錄未計時，請由 DM 確認期限":'剩餘 '+b.rounds+' 回合（新回合扣除）')+'。施法者死亡、時間期滿或魔寵消失時終止。</p><p>AC '+x.ac+' · '+(enhance?'臨時生命值':'生命值')+' '+b.hp+'/'+x.hp+' · 中型／'+esc(TYPES[s.familiar.spirit]||s.familiar.spirit)+' · 速度40呎、游泳30呎'+(x.fly?'、飛行30呎（懸浮）':'')+'</p><p>力量16／敏捷16／體質12／智力8／感知13／魅力10；基本豁免 +3／+3／+1／−1／+1／+0；檢定與豁免額外 +'+x.checkBonus+'；黑暗視覺60呎、被動察覺11；魅惑、恐慌免疫。</p><p>撕裂：'+(x.attack>=0?"+":"")+x.attack+' 命中，5呎，'+x.damage+' 力場；每動作可攻擊 '+x.attacks+' 次。'+(b.form==="flyer"?"飛離敵人觸及不引發藉機攻擊。":b.form==="stalker"?"可替換一次攻擊，移動半速不引發藉機攻擊，然後躲藏。":"")+'</p>'+(intercept?'<p>攔截攻擊：魔寵5呎內目標被命中，魔寵可用反應使該次攻擊 AC +'+pb()+'，由 DM 結算，不改他人角卡。</p>':'')+'<label>'+ (enhance?"剩餘臨時生命值":"目前生命值")+' <input data-bf-hp type="number" min="0" max="'+x.hp+'" value="'+b.hp+'"></label><button type="button" class="wf-remove" data-bf-end>結束戰鬥魔寵</button><p class="wf-note">數值來自指定繁中參考，正式英文原文待核；時間跳轉及目標效果由 DM 裁定。</p></div>';
}
base.normalize=normalize;
base.selectedStats=s=>valid(s)&&s.familiar?.battle?card(s):baseSelectedStats(s);
function playHTML(s){
 if(!valid(s))return "";
 const list=profiles(s),active=s.familiar?.battle;if(!active&&!list.length)return "";
 if(active)return '<div class="psc-card" data-bf-native>'+card(s)+'</div>';
 const choices=costs(s),row=spell(s),ready=row&&window.SpellMaterial5R.check(s,row).ok;
 const independent=!s.familiar?.creatureId;
 const note=independent?"召喚一隻魔寵。":"現有魔寵保留原生命值與身分，僅獲臨時生命值及戰鬥形態。";
 return '<div class="psc-card" data-bf-native><h4>戰鬥魔寵（AU候選）</h4>'+(s.play?.turn?'':'<p>請先開啟跑團狀態，初始化動作與法術位紀錄。</p>')+'<p>'+note+' 1 動作、10 呎、1 小時、不需專注。25GP以上鑽石必須持有、不消耗。</p><p>'+(ready?"材料齊備":"缺少符合價值的鑽石")+'</p><label>施法來源及環階 <select data-bf-cost>'+choices.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.label)+'</option>').join("")+'</select></label><label>形態 <select data-bf-form>'+Object.entries(FORM).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("")+'</select></label>'+(independent?'<label>靈體 <select data-bf-spirit>'+Object.entries(TYPES).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("")+'</select></label>':'')+'<label><input type="checkbox" data-bf-confirm>確認合法施法、空間、聲語、姿勢及材料；若耗法術位，確認目前回合尚未耗用其他法術位</label><button type="button" class="wf-remove" data-bf-start '+(!ready||!choices.length||blocked(s)?"disabled":"")+'>施展戰鬥魔寵</button></div>';
}
base.render=s=>{
 if(!valid(s))return baseRender(s);
 if(s.familiar?.battle)return '<section class="fs-sec wf-panel" id="warlockFamiliar"><div class="st">魔寵</div>'+card(s)+'</section>';
 const normal=baseRender(s),add=playHTML(s);if(!add)return normal;
 return normal?normal.replace(/<\/section>\s*$/,add+'</section>'):'<section class="fs-sec wf-panel" id="warlockFamiliar"><div class="st">魔寵</div>'+add+'</section>';
};
function refresh(){renderFinal();renderPlayStatusTab()}
document.addEventListener("click",e=>{
 const root=e.target.closest("[data-bf-native],[data-bf-card]"),b=e.target.closest("button");
 if(!root||!b||typeof S==="undefined"||!valid(S))return;
 if(b.hasAttribute("data-bf-end")){if(!endCommit(S))toast("結束未保存，保留原魔寵");refresh();return}
 if(!b.hasAttribute("data-bf-start"))return;
 const get=k=>root.querySelector("[data-bf-"+k+"]")?.value;
 if(!commit(S,{costId:get("cost"),form:get("form"),spirit:get("spirit"),confirmed:root.querySelector("[data-bf-confirm]")?.checked===true}))toast("未施法：請確認動作、資源、材料及施法條件");
 refresh();
});
document.addEventListener("change",e=>{
 if(!e.target.matches("[data-bf-hp]")||!valid(S)||!S.familiar?.battle)return;
 if(!hpCommit(S,Number(e.target.value)))toast("生命紀錄未修改或未保存");
 refresh();
});
window.BattleFamiliar5R={stats,normalizeBattle,profiles,spell,costs,commit,end,tick,playHTML,hpCommit,endCommit};
})();
