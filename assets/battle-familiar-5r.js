/* AU candidate: a temporary projection on the existing single S.familiar record.
   Reference: https://sites.google.com/view/dnd5r-2/法術規則/法術表語姿材/au-奧術覺醒/戰鬥魔寵-battle-familiar ; exact English source pending.
   Never substitutes a second creature, slot engine, or combat state. */
(function(){
"use strict";
const base=window.WarlockFamiliar;if(!base)return;
const FORM={brute:"蠻勇",flyer:"掠空",stalker:"潛獵"},TYPES={celestial:"天界",fey:"妖精",fiend:"邪魔"};
const esc=s=>String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const valid=s=>s?.ruleset==="2024"&&!s.wowClassId&&!s.dlcId;
function stats(b){
 const lv=b.level,br=b.form==="brute",fly=b.form==="flyer";
 return {ac:11+lv+(br?2:0),hp:(br?30:20)+5*(lv-2),speed:40,swim:30,fly:fly?30:0,attack:b.attack,attacks:Math.floor(lv/2),damage:"1d8+"+(3+lv),checkBonus:Math.floor(lv/2)};
}
function normalizeBattle(b){
 if(!b||!FORM[b.form]||!Number.isInteger(b.level)||b.level<2||b.level>9||!Number.isInteger(b.attack)||Math.abs(b.attack)>50)return null;
 const rec={form:b.form,level:b.level,attack:b.attack,hp:0};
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
 const fromClass=known||grant&&!feat&&ci&&spellDb().some(sp=>sp.n===n&&sp.cls.includes(ci.code));
 const push=(id,label,ability,max)=>{const key=({"智力":"int","感知":"wis","魅力":"cha",int:"int",wis:"wis",cha:"cha"})[ability],score=key&&finalScore(key);if(score!=null&&max>=2)out.push({id,label,max,attack:spellAttackBonus(score)})};
 if(fromClass&&ci)push("class",ci.ability+"施法",ci.ability,ci.max);
 if(feat){
   const choice=typeof effectiveOriginFeatChoices==="function"?effectiveOriginFeatChoices().find(x=>x.feat==="魔寵之友")?.picks:null;
   const note=String(grant.note||""),m=note.match(/施法屬性[：:]\s*(智力|感知|魅力)/);
   const ability=m?.[1]||Object.values(choice||{}).find(v=>["智力","感知","魅力","int","wis","cha"].includes(v));
   push("feat","好戰魔寵專長",ability,Math.max(2,ci?.max||2));
 }
 return out;
}
function card(s){
 const b=s.familiar?.battle;if(!b)return "";
 const x=stats(b),enhance=!!s.familiar.creatureId;
 return '<div class="wf-selected" data-bf-card><h4>戰鬥魔寵 · '+FORM[b.form]+'（AU 候選）</h4><p>使用 '+b.level+' 環；'+(enhance?"強化現有魔寵，保留本體生命值":"獨立召喚，普通生命值")+'。自行擲先攻，最長1小時；請在法術結束、施法者死亡或魔寵消失時終止。</p><p>AC '+x.ac+' · '+(enhance?'臨時生命值':'生命值')+' '+b.hp+'/'+x.hp+' · 速度40呎、游泳30呎'+(x.fly?'、飛行30呎（懸浮）':'')+'</p><p>力量16／敏捷16／體質12／智力8／感知13／魅力10；檢定與豁免額外 +'+x.checkBonus+'；黑暗視覺60呎、被動察覺11；魅惑、恐慌免疫。</p><p>撕裂：'+(x.attack>=0?"+":"")+x.attack+' 命中，5呎，'+x.damage+' 力場；每動作可攻擊 '+x.attacks+' 次。'+(b.form==="flyer"?"飛離敵人觸及不引發藉機攻擊。":b.form==="stalker"?"可替換一次攻擊，移動半速不引發藉機攻擊，然後躲藏。":"")+'</p><label>'+ (enhance?"剩餘臨時生命值":"目前生命值")+' <input data-bf-hp type="number" min="0" max="'+x.hp+'" value="'+b.hp+'"></label><button type="button" class="wf-remove" data-bf-end>結束戰鬥魔寵</button><p class="wf-note">數值來自指定繁中參考，正式英文原文待核；使用法術位、材料、時間及戰鬥效果依原介面／DM結算。</p></div>';
}
base.normalize=normalize;
base.selectedStats=s=>valid(s)&&s.familiar?.battle?card(s):baseSelectedStats(s);
base.render=s=>{
 const list=profiles(s),active=valid(s)&&s.familiar?.battle;
 if(!valid(s))return baseRender(s);
 if(active)return '<section class="fs-sec wf-panel" id="warlockFamiliar" aria-label="戰鬥魔寵"><div class="st">魔寵</div>'+card(s)+'</section>';
 const normal=baseRender(s);
 if(!list.length)return normal;
 const add='<div class="wf-selected"><h4>戰鬥魔寵（AU）</h4><p>請先完成合法施法、法術位或專長使用及材料確認，再記錄效果；不會再次扣除使用次數。'+(s.familiar?.creatureId?'強化現有魔寵，不建立第二隻。':'召喚單一魔寵。')+'</p><label>施法來源 <select data-bf-profile>'+list.map(p=>'<option value="'+p.id+'">'+esc(p.label)+'</option>').join("")+'</select></label><label>環階 <select data-bf-level>'+Array.from({length:Math.max(...list.map(x=>x.max))-1},(_,i)=>'<option value="'+(i+2)+'">'+(i+2)+'</option>').join("")+'</select></label><label>形態 <select data-bf-form>'+Object.entries(FORM).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("")+'</select></label>'+(!s.familiar?.creatureId?'<label>靈體 <select data-bf-spirit>'+Object.entries(TYPES).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("")+'</select></label>':'')+'<button class="wf-remove" type="button" data-bf-start>記錄已施放的戰鬥魔寵</button></div>';
 return normal?normal.replace(/<\/section>\s*$/,add+'</section>'):'<section class="fs-sec wf-panel" id="warlockFamiliar"><div class="st">魔寵</div>'+add+'</section>';
};
function end(s){if(s.familiar?.creatureId)delete s.familiar.battle;else s.familiar=null;}
document.addEventListener("click",e=>{
 const root=e.target.closest("#warlockFamiliar"),b=e.target.closest("button");if(!root||!b||typeof S==="undefined"||!valid(S))return;
 if(b.hasAttribute("data-bf-end")){end(S);renderFinal();autoSave();return;}
 if(!b.hasAttribute("data-bf-start")||S.familiar?.battle)return;
 const get=k=>root.querySelector("[data-bf-"+k+"]")?.value,list=profiles(S),p=list.find(x=>x.id===get("profile")),level=Number(get("level")),form=get("form");
 if(!p||!FORM[form]||!Number.isInteger(level)||level<2||level>p.max)return;
 const battle={form,level,attack:p.attack};battle.hp=stats(battle).hp;
 S.familiar=S.familiar?.creatureId?{...S.familiar,battle}:{creatureId:null,spirit:get("spirit")||"fey",notes:"",status:"present",battle};
 renderFinal();autoSave();
});
document.addEventListener("change",e=>{
 if(!e.target.matches("#warlockFamiliar [data-bf-hp]")||!valid(S)||!S.familiar?.battle)return;
 const b=S.familiar.battle,n=Number(e.target.value);if(!Number.isFinite(n))return;
 b.hp=Math.max(0,Math.min(stats(b).hp,Math.trunc(n)));if(b.hp===0)end(S);renderFinal();autoSave();
});
window.BattleFamiliar5R={stats,normalizeBattle,profiles};
})();
