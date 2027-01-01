/* Play Status projection of the creature IDs already stored on the character sheet. */
(function(){
"use strict";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const data=()=>window.ZIZI_5R_CREATURES||[];
const find=id=>data().find(x=>x.id===id);
const zh=x=>(window.ZIZI_5R_CREATURES_ZH||{})[x.id]||{};
const signed=n=>(n>=0?"+":"")+n;
// Mixed cached versions can still expose the original eligible/permission API.
// Only the current validator can authorize a source-specific familiar.
function familiarValid(x,s){
 if(!x||s?.ruleset!=="2024"||s.familiar?.creatureId!==x.id)return false;
 const deck=window.WarlockFamiliar;
 if(s.familiar.wildCompanion===true&&(typeof deck?.wildCompanionEligible!=="function"||!deck.wildCompanionEligible(s)))return false;
 if(typeof deck?.isStoredEligible==="function")return !!deck.isStoredEligible(x,s);
 if(s.familiar.wildCompanion===true||s.familiar.necroFamiliar===true||s.familiar.spirit==="undead")return false;
 return typeof deck?.eligible==="function"&&!!deck.eligible(x,typeof deck.permission==="function"?deck.permission(s):false);
}

const SHADOW_BEAST_ID="bestial-spirit|xphb",SHADOW_BEAST_SPELL="Summon Beast";
function shadowBeastEligible(s){
 return !!(s?.ruleset==="2024"&&!s.dlcId&&!s.wowClassId&&s.classConfirmed===true&&s.subConfirmed===true&&s.cls?.n==="術士"&&Number(s.classLevels?.["術士"]??s.level)>=6&&typeof PROG_2024!=="undefined"&&PROG_2024["術士"]?.subs?.[s.sub]?.n==="幽影術法");
}
function shadowBeastStats(s,form){
 const x=find(SHADOW_BEAST_ID);return x&&shadowBeastEligible(s)?window.CreatureImport5R?.summonStatsForChoice?.(x,s,SHADOW_BEAST_SPELL,{form,slot:2})||null:null;
}
function shadowBeastState(s){
 const r=s?.play?.shadowBeast2024,stats=r&&shadowBeastStats(s,r.form);
 return stats&&typeof r.concentrating==="boolean"&&Number.isSafeInteger(r.rounds)&&r.rounds>=1&&r.rounds<=(r.concentrating?600:10)&&Number.isSafeInteger(r.currentHP)&&r.currentHP>=1&&r.currentHP<=stats.hp&&(!r.concentrating||s.play.concentration2024===window.DND5RSessionEffects?.SHADOW_BEAST_CONCENTRATION)?{record:r,stats,x:find(SHADOW_BEAST_ID)}:null;
}
// AU Vestige Companion: derived candidate stat block, one existing session record.
// Source: publisher AU subclass preview + user-supplied zh-Hant Vestige Patron reference.
// Exact English final rules remain pending. DM confirms geometry and creature actions.
const VESTIGE_TYPES={"天界":"光耀","邪魔":"火焰","不死":"黯蝕"};
function vestigeState(s){
 if(s?.ruleset!=="2024"||s.dlcId||s.wowClassId||!s.classConfirmed||!s.subConfirmed||s.cls?.n!=="邪術師"||typeof S==="undefined"||s!==S||typeof PROG_2024==="undefined"||PROG_2024["邪術師"]?.subs?.[s.sub]?.n!=="殘影宗主")return null;
 const lv=Number(s.classLevels?.["邪術師"]??s.level),type0=s.classChoices2024?.["邪術師"]?.auVestigeType,score=finalScore("cha");
 if(!Number.isSafeInteger(lv)||lv<3||lv>20||!Object.hasOwn(VESTIGE_TYPES,type0)||score==null)return null;
 const max=4+4*lv,raw=s.play?.vestigeCompanion2024;
 const ok=raw&&Object.hasOwn(VESTIGE_TYPES,raw.type)&&["present","dismissed","gone"].includes(raw.status)&&Number.isSafeInteger(raw.hp)&&raw.hp>=0&&(raw.status==="gone"?raw.hp===0:raw.hp>0);
 if(raw&&!ok)return null;
 const type=ok?raw.type:type0,status=ok?raw.status:"present",hp=ok?Math.min(max,raw.hp):max,cha=mod(score);
 return {type,status,hp,max,lv,ac:13+cha,attack:spellAttackBonus(score),damage:3+cha,damageType:VESTIGE_TYPES[type],pb:pb()};
}
const VESTIGE_AVATAR_SOURCE={"天界":["celestial-spirit|xphb","Summon Celestial"],"邪魔":["fiendish-spirit|xphb","Summon Fiend"],"不死":["undead-spirit|xphb","Summon Undead"]};
function vestigeAvatarProfile(s){
 const v=vestigeState(s),src=v&&VESTIGE_AVATAR_SOURCE[v.type],x=src&&find(src[0]),spell=src?.[1];
 if(!v||v.lv<14||!x)return null;
 const profile=window.CreatureImport5R?.summonProfile?.(x,spell),slot=Math.min(9,Math.floor(v.lv/2));
 return profile?{v,x,spell,slot,forms:profile.forms}:null;
}
function vestigeAvatarDerived(s,form){
 const p=vestigeAvatarProfile(s);
 if(!p||!Object.hasOwn(p.forms,form))return null;
 const stats=window.CreatureImport5R?.summonStatsForChoice?.(p.x,s,p.spell,{form,slot:p.slot});
 return stats&&Number.isSafeInteger(stats.hp)&&stats.hp>0?{...p,stats}:null;
}
function vestigeAvatarState(s){
 const r=s.play?.vestigeAvatar2024,a=r&&vestigeAvatarDerived(s,r.form);
 return a&&a.v.status!=="gone"&&r.type===a.v.type&&r.slot===a.slot&&Number.isSafeInteger(r.thp)&&r.thp>0&&r.thp<=a.stats.hp&&Number.isSafeInteger(r.rounds)&&r.rounds>0&&r.rounds<=600?{...a,record:r}:null;
}
function vestigeAvatarReady(s){
 const p=vestigeAvatarProfile(s),pl=s.play,t=pl?.turn,key=frKey("邪術師","殘影宗主","au-vestige-avatar");
 return !!p&&p.v.status==="present"&&!!pl?.res&&!!t&&!pl.vestigeAvatar2024&&(pl.res[key]??0)===0&&t.action!==true&&pl.hp!==0&&!(Number(pl.exhaustion2024)>=6)&&!["incapacitated","paralyzed","petrified","stunned","unconscious"].some(k=>pl.conditions2024?.[k]);
}
function vestigeAvatarMutate(s,form,confirmed){
 if(confirmed!==true||!vestigeAvatarReady(s))return false;
 const a=vestigeAvatarDerived(s,form);if(!a)return false;
 s.play.vestigeAvatar2024={type:a.v.type,form,slot:a.slot,thp:a.stats.hp,rounds:600};s.play.res[frKey("邪術師","殘影宗主","au-vestige-avatar")]=1;s.play.turn.action=true;return true;
}
function vestigeAvatarTick(s){const a=vestigeAvatarState(s);if(a&&!--a.record.rounds)s.play.vestigeAvatar2024=null;}
function vestigeAvatarExpire(s,confirmed){if(confirmed!==true||!vestigeAvatarState(s))return false;s.play.vestigeAvatar2024=null;return true;}
function vestigeReturnReady(s){
 const v=vestigeState(s),pl=s.play,t=pl?.turn,key=frKey("邪術師","殘影宗主","au-vestige-recover");
 if(!v||v.lv<10||v.status!=="present"||!t||!pl.res||!s.slotsUsed||pl.hp===0||Number(pl.exhaustion2024)>=6||["incapacitated","paralyzed","petrified","stunned","unconscious"].some(k=>pl.conditions2024?.[k])||t.reaction===true)return false;
 const slot=playStatusSlots().find(x=>x.key==="pact"),spent=s.slotsUsed.pact??0,used=pl.res[key]??0;
 return !!slot&&Number.isSafeInteger(slot.max)&&Number.isSafeInteger(spent)&&spent>=0&&spent<slot.max&&used===0;
}
function vestigeMutate(s,op,n,confirmed){
 const v=vestigeState(s),pl=s.play,t=pl?.turn;if(!v||!t||confirmed!==true)return false;
 const stopped=pl.hp===0||Number(pl.exhaustion2024)>=6||["incapacitated","paralyzed","petrified","stunned","unconscious"].some(k=>pl.conditions2024?.[k]);
 const r={type:v.type,status:v.status,hp:v.hp},avatar=vestigeAvatarState(s);if(pl.vestigeAvatar2024&&!avatar)return false;
 if(op==="return-damage"){
  // This operation represents the current fatal hit, not a later revival.
  if(!vestigeReturnReady(s)||!Number.isSafeInteger(n)||n<v.hp+(avatar?.record.thp??0)||n>9999)return false;
  r.hp=v.max;r.status="present";if(avatar)pl.vestigeAvatar2024=null;s.slotsUsed.pact=(s.slotsUsed.pact??0)+1;pl.res[frKey("邪術師","殘影宗主","au-vestige-recover")]=1;t.reaction=true;
 }else if(["damage","heal","set"].includes(op)){
  if(v.status!=="present"||!Number.isSafeInteger(n)||n<0||n>9999||op!=="set"&&n===0)return false;
  let effective=n;
  if(op==="damage"&&avatar){const taken=Math.min(avatar.record.thp,n);avatar.record.thp-=taken;effective=n-taken;if(!avatar.record.thp)pl.vestigeAvatar2024=null;}
  r.hp=op==="damage"?Math.max(0,v.hp-effective):op==="heal"?Math.min(v.max,v.hp+n):Math.min(v.max,n);
  if(r.hp===0){r.status="gone";pl.vestigeAvatar2024=null;}
 }else if(op==="ritual"){
  if(stopped||v.status!=="gone")return false;r.hp=v.max;r.status="present";
 }else if(op==="dismiss"||op==="recall"){
  if(stopped||t.action===true||v.status!==(op==="dismiss"?"present":"dismissed"))return false;
  r.status=op==="dismiss"?"dismissed":"present";t.action=true;
 }else if(op==="command"||op==="sacrifice"){
  if(stopped||v.status!=="present"||t.vestigeCommand2024===true)return false;
  if(op==="command"){if(t.bonus===true)return false;t.bonus=true;}else if(t.action!==true||avatar)return false;
  t.vestigeCommand2024=true;
 }else if(op==="death"){
  if(pl.hp!==0||v.status==="gone")return false;r.status="gone";r.hp=0;pl.vestigeAvatar2024=null;
 }else return false;
 s.play.vestigeCompanion2024=r;return true;
}
// Divine Power is the companion's own Bonus Action, not the owner's tracker.
const VESTIGE_HEAL_CONDITIONS={blinded:"目盲",deafened:"耳聾",poisoned:"中毒"};
function vestigePowerReady(s){
 const v=vestigeState(s),pl=s.play,key=frKey("邪術師","殘影宗主","au-vestige-power");
 return !!v&&v.status==="present"&&!!pl?.res&&(pl.res[key]??0)===0;
}
function vestigeCurseState(s){
 const r=s.play?.vestigeCurse2024;
 return vestigeState(s)&&r&&typeof r.target==="string"&&r.target.trim()&&r.target.length<=80&&Number.isSafeInteger(r.rounds)&&r.rounds>0&&r.rounds<=10?r:null;
}
function vestigeCurseTick(s){const r=vestigeCurseState(s);if(r&&!--r.rounds)s.play.vestigeCurse2024=null;}
function vestigePowerMutate(s,target,condition,confirmed,maxHP,roll){
 if(!vestigePowerReady(s)||confirmed!==true)return false;
 const v=vestigeState(s),pl=s.play,key=frKey("邪術師","殘影宗主","au-vestige-power");let msg;
 if(v.type==="天界"){
  if(!["master","external"].includes(target)||typeof roll!=="function"||condition!==""&&!Object.hasOwn(VESTIGE_HEAL_CONDITIONS,condition))return false;
  if(target==="master"){
   if(!Number.isSafeInteger(maxHP)||maxHP<1||!Number.isSafeInteger(pl.hp)||pl.hp<0||pl.hp>maxHP||pl.ds?.f>=3)return false;
   const active=Object.keys(VESTIGE_HEAL_CONDITIONS).filter(k=>pl.conditions2024?.[k]);
   if(condition?!active.includes(condition):active.length>0)return false;
  }
  const result=roll("2d8"),raw=result?.total;if(!Number.isSafeInteger(raw)||raw<2||raw>16)return false;
  const amount=Math.max(0,raw+v.damage-3),label=VESTIGE_HEAL_CONDITIONS[condition];
  if(target==="master"){
   const prior=pl.hp;pl.hp=Math.min(maxHP,pl.hp+amount);if(prior===0&&pl.hp>0&&pl.ds)pl.ds={s:0,f:0};if(condition)delete pl.conditions2024[condition];
   msg="治療之觸：2d8="+raw+"，治療 "+(pl.hp-prior)+" HP"+(label?"，解除"+label:"");
  }else msg="治療之觸：2d8="+raw+"，治療量 "+amount+" HP"+(label?"，解除"+label:"")+"（DM結算其他目標）";
 }else if(v.type==="邪魔"){
  if(target!=="swap"||condition!=="")return false;msg="邪魔互換：本人與夥伴交換位置（DM移動棋子）";
 }else{
  if(typeof target!=="string"||!target.trim()||target.trim().length>80||condition!==""||vestigeCurseState(s))return false;
  pl.vestigeCurse2024={target:target.trim(),rounds:10};msg="詛咒祈喚：目標攻擊本人或夥伴具劣勢，10回合（DM判定）";
 }
 pl.res[key]=1;return msg;
}
// The Lv6 resistance is conditional, never a permanent owner modifier.
function vestigeResistedAmount(s,target,type,n,confirmed,near){
 const v=vestigeState(s);
 if(!v||v.status!=="present"||s.play?.vestigeAvatar2024||confirmed!==true||type!==v.damageType||!Number.isSafeInteger(n)||n<1||n>9999)return null;
 if(target!=="companion"&&(target!=="owner"||v.lv<6||near!==true))return null;
 return Math.floor(n/2);
}
function vestigeResistanceHTML(s,v){
 if(v.status!=="present")return "";
 if(s.play?.vestigeAvatar2024)return '<p class="psc-note">生命表象期間請依目前精魂形態的抗性由DM結算；不自動套用原殘影傷害類型。</p>';
 return '<div class="psc-note" data-vestige-resistance><strong>殘影抗性 · '+esc(v.damageType)+'</strong><label>本次單一對應類型傷害<input type="number" data-vestige-resistance-amount min="1" max="9999" value="1"></label><label><input type="checkbox" data-vestige-resistance-confirm>DM 確認本次是'+esc(v.damageType)+'傷害，且未先套用抗性。</label><button type="button" data-ps-action="au-vestige-companion-resistance" data-ps-damage-type="'+esc(v.damageType)+'">夥伴抗性：減半受傷</button>'+(v.lv>=10?'<label><input type="checkbox" data-vestige-resistance-fatal>抗性結算後仍將使夥伴降至0HP，且DM確認本次立即反應與傳送位置。</label><button type="button" data-ps-action="au-vestige-companion-resistance-return" data-ps-damage-type="'+esc(v.damageType)+'" '+(vestigeReturnReady(s)?"":"disabled")+'>夥伴抗性＋神力歸還</button>':'')+(v.lv>=6?'<label><input type="checkbox" data-vestige-resistance-near>DM 確認此刻本人距夥伴30呎內。</label><button type="button" data-ps-action="au-vestige-owner-resistance" data-ps-damage-type="'+esc(v.damageType)+'">本人抗性：減半受傷</button>':'')+'<p>減半向下取整，不重複套用抗性。主人僅在30呎內享有，按次確認而非永久抗性。</p></div>';
}
function vestigePowerHTML(s,v){
 const disabled=!vestigePowerReady(s),status=disabled?"用完或未在場":"可用",conditionOptions='<option value="">無需解除</option>'+Object.entries(VESTIGE_HEAL_CONDITIONS).map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join("");
 const href=v.type==="天界"?'<label>觸碰目標<select data-vestige-power-target><option value="">選擇</option><option value="master">本人（活著）</option><option value="external">其他生物（不是夥伴）</option></select></label><label>解除狀態<select data-vestige-power-condition>'+conditionOptions+'</select></label><p>2d8'+signed(v.damage-3)+'HP；只能解除目盲、耳聾或中毒其中一項。其他角色由DM結算。</p>':v.type==="邪魔"?'<p>本人與夥伴距離60呎內，互相傳送至對方位置。</p>':'<label>可見目標名稱（距夥伴30呎內）<input data-vestige-power-target maxlength="80"></label><p>持續1分鐘；目標對本人及夥伴的攻擊具有劣勢。</p>';
 const curse=vestigeCurseState(s);
 return '<div class="psc-note" data-vestige-power><strong>神聖力量／神力恩賜 · '+status+'</strong>'+href+'<label><input type="checkbox" data-vestige-power-confirm>DM 確認夥伴本回合附贈動作可用、目標／距離及狀態合法。</label><button type="button" data-ps-action="au-vestige-power" '+(disabled?'disabled':'')+'>使用'+({天界:"治療之觸",邪魔:"邪魔互換",不死:"詛咒祈喚"}[v.type])+'</button>'+(curse?'<p data-vestige-curse>受詛咒：'+esc(curse.target)+' · 剩餘 '+curse.rounds+' 回合；對本人及夥伴攻擊劣勢（DM結算）。</p>':"")+'<p>長休恢復'+(v.lv>=6?'；短休及完成秘法迴流儀式皆恢復。30呎內共享'+v.damageType+'抗性可在下方按次DM確認。':'')+'；不消耗主人的附贈動作。</p></div>';
}
function vestigeLongRestChoice(s){const v=vestigeState(s);return v?{label:"長休：重新顯現殘影（可略過；DM確認5呎內空間）",current:"不更換",options:["不更換",...Object.keys(VESTIGE_TYPES)]}:null;}
function vestigeLongRestApply(s,choice){
 const v=vestigeState(s);if(!v||!Object.hasOwn(VESTIGE_TYPES,choice))return false;
 // Re-forming an existing companion does not promise a heal; preserve its current HP.
 s.play.vestigeCompanion2024={type:choice,status:"present",hp:v.status==="gone"?v.max:v.hp};return true;
}
function vestigeAvatarHTML(s,v,a){
 if(v.lv<14)return "";
 const p=vestigeAvatarProfile(s);
 if(!p)return '<div class="psc-note">生命表象：精魂來源未載入，暫不啟用。</div>';
 if(a)return '<div class="psc-note" data-vestige-avatar><strong>生命表象 · '+esc(p.forms[a.record.form])+' · '+a.slot+'環</strong><p>精魂 AC '+a.stats.ac+' · <b data-vestige-avatar-thp>臨時HP '+a.record.thp+' / '+a.stats.hp+'</b> · 剩餘 '+a.record.rounds+' 回合（最多1小時）。原殘影HP、生命骰及神聖力量不變。</p><details><summary>目前精魂數據及動作</summary><p>下方為精魂模板；模板生命值只用於計算本形態臨時HP，不是目前生命值。</p>'+window.CreatureImport5R.stat(a.x,s,a.spell,{form:a.record.form,slot:a.slot})+'</details><label><input type="checkbox" data-vestige-avatar-confirm>DM 確認本次變形已滿1小時。</label><button type="button" data-ps-action="au-vestige-avatar-expire">時間到期：結束變形</button></div>';
 return '<div class="psc-note" data-vestige-avatar><strong>生命表象／殘影化身</strong><label>精魂形態<select data-vestige-avatar-form><option value="">選擇形態</option>'+Object.entries(p.forms).map(([k,n])=>'<option value="'+esc(k)+'">'+esc(n)+'</option>').join("")+'</select></label><p>以 '+p.slot+' 環精魂數據替代原數據，模板HP轉為臨時HP。1小時或臨時HP耗盡即結束；不施法、不扣法術位、不需要專注。長休恢復一次。</p><label><input type="checkbox" data-vestige-avatar-confirm>DM 確認夥伴在90呎內且本次魔法動作合法。</label><button type="button" data-ps-action="au-vestige-avatar-start" '+(vestigeAvatarReady(s)?'':'disabled')+'>魔法動作：生命表象</button></div>';
}
function vestigeHTML(s){
 const v=vestigeState(s);if(!v)return "";
 const button=(op,label,disabled=false)=>'<button type="button" data-ps-action="au-vestige-companion" data-vestige-op="'+op+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 const a=vestigeAvatarState(s),t=s.play?.turn||{},status={present:"在場",dismissed:"已遣返",gone:"已消失"}[v.status],present=v.status==="present",stopped=s.play?.hp===0||Number(s.play?.exhaustion2024)>=6||["incapacitated","paralyzed","petrified","stunned","unconscious"].some(k=>s.play?.conditions2024?.[k]);
 return '<div class="psc-group" data-au-vestige><h4>殘影夥伴 · AU</h4><p>'+esc(v.type)+' · '+status+' · AC '+(a?a.stats.ac:v.ac)+' · <strong data-vestige-hp>'+v.hp+' / '+v.max+'</strong> HP · 生命骰 '+v.lv+'d6</p>'+(a?'<p>目前使用精魂數據；原HP、生命骰與神聖力量保留。</p>':'<p>速度5呎／飛行30呎（懸停）；先攻+2；被動察覺12；抗性：'+v.damageType+'；魅惑、恐慌、倒地免疫。</p><p>力量1／敏捷14／體質10／智力15／感知15／魅力16；屬性檢定及豁免額外加熟練 '+signed(v.pb)+'。使用主人所知語言。</p><p>殘影打擊：'+signed(v.attack)+' 命中，觸及5呎或射程60呎；1d6'+signed(v.damage)+' '+v.damageType+'傷害。未下令只迴避；可自主移動及反應，主人失能時自主行動。</p>')+'<label><input type="checkbox" data-vestige-confirm>DM 已確認本次傷害／治療、合法動作、空間及時間；犧牲攻擊已由本次攻擊動作扣除一次。遣返或死亡時物品留原地。</label>'+
 (present?'<div class="psc-hp-controls"><label>HP 變動量／設定值 <input data-vestige-amount type="number" value="1" min="0" max="9999"></label>'+button("damage","受傷")+button("heal","治療")+button("set","設定目前HP")+'</div>'+button("dismiss","魔法動作：遣返",stopped||t.action)+button("command","附贈動作：指揮",stopped||t.bonus||t.vestigeCommand2024)+button("sacrifice","攻擊動作：犧牲一次攻擊指揮打擊",stopped||!t.action||t.vestigeCommand2024||!!a):v.status==="dismissed"?button("recall","魔法動作：30呎內召回",stopped||t.action):button("ritual","完成1分鐘儀式：5呎內復起",stopped))+
 (v.lv>=10&&present?'<div class="psc-note"><strong>神力歸還</strong><p>本次傷害若將夥伴降至0 HP，可立即耗反應、1個契約位及本特性一次，恢復至上限。長休恢復一次；夥伴傳送至你可見且距離夥伴原處30呎內的空位，由DM確認。</p><label><input type="checkbox" data-vestige-return-confirm>確認這是尚未結算的致命傷害；現在使用反應及神力歸還，並確認傳送位置。</label>'+button("return-damage","結算致命傷害＋神力歸還",!vestigeReturnReady(s))+'</div>':"")+
 (v.status!=="gone"?button("death","確認主人死亡：殘影消失",s.play?.hp!==0):"")+
 vestigePowerHTML(s,v)+vestigeResistanceHTML(s,v)+vestigeAvatarHTML(s,v,a)+(stopped&&present?'<small>主人失能時，夥伴動作由 DM 自主裁定，不扣主人附贈動作。</small>':"")+'<p class="psc-note">長休可選重新顯現類型；外觀由玩家決定。精魂位置及目標由DM判定。移動、目標與攻擊命中由 DM 判定。</p></div>';
}

function baseHP(kind,x,s,m,spell=""){
 if(kind==="shadowBeast")return shadowBeastState(s)?.stats.hp??null;
 if(kind==="companion"&&m?.ready)return m.hp;
 if(kind==="summon"){const derived=window.CreatureImport5R?.summonStats?.(x,s,spell);if(derived)return derived.hp;}
 const hp=Number(x.hp);
 return Number.isInteger(hp)&&hp>0?hp:null;
}
function hpKey(kind,id,spell=""){return kind+"|"+id+(kind==="summon"?"|"+spell:"");}
function hpStatus(s,kind,x,m,spell=""){
 const key=hpKey(kind,x.id,spell),record=kind==="shadowBeast"?{current:shadowBeastState(s)?.record.currentHP}:s?.play?.creatureHp?.[key];
 const derived=baseHP(kind,x,s,m,spell),manual=Number(record?.max);
 const max=derived??(Number.isInteger(manual)&&manual>=1&&manual<=9999?manual:null);
 const value=record&&Number(record.current);
 const current=max==null?null:(Number.isInteger(value)&&value>=0?Math.min(max,value):max);
 return {key,max,current};
}
function adjust(s,kind,id,spell,action,amount){
 if(kind==="shadowBeast"){
  const a=shadowBeastState(s),n=Number(amount);
  if(!a||id!==SHADOW_BEAST_ID||spell!==SHADOW_BEAST_SPELL||!["damage","heal","set"].includes(action)||!Number.isSafeInteger(n)||n<0||n>9999||action!=="set"&&n===0)return false;
  const hp=hpStatus(s,kind,a.x,null,spell),next=action==="damage"?Math.max(0,hp.current-n):action==="heal"?Math.min(hp.max,hp.current+n):Math.min(hp.max,n);
  if(next===0)window.DND5RSessionEffects?.endShadowBeast(s.play);else a.record.currentHP=next;
  return true;
 }

 if(kind==="familiar"&&s.familiar?.battle)return false;
 if(kind==="wildShape"&&s?.ruleset==="2024"&&!s.dlcId&&!s.wowClassId)return false;
 if(!["wildShape","companion","familiar","mount","summon","ownedMount"].includes(kind))return false;
 const owned=kind==="ownedMount"?window.ShopGearLink5R?.exportMounts(s).find(r=>r.id===id):null;
 const x=owned?{...find(owned.creatureId),id:owned.id}:find(id);
 if(!x||!s?.cls)return false;
 const exists=kind==="ownedMount"?!!owned:
 kind==="companion"?window.CreatureImport5R?.selectedCompanion(s)?.id===id:
 kind==="familiar"?s.familiar?.creatureId===id:
 kind==="wildShape"?(s.creatureLibrary?.wildShape||[]).includes(id):
 kind==="mount"?(s.creatureLibrary?.mounts||[]).includes(id):
 (s.creatureLibrary?.summons||[]).some(v=>v.creatureId===id&&v.spell===spell);
 if(!exists)return false;
 if(kind==="familiar"&&(s.familiar?.wildCompanion===true||s.familiar?.necroFamiliar===true||s.familiar?.spirit==="undead")&&!familiarValid(x,s))return false;
 const m=kind==="companion"?window.CreatureImport5R?.primalCompanionStats5R(x,s):null;
 const hp=hpStatus(s,kind,x,m,spell);
 const n=Number(amount);
 if(action==="max"){
  if(baseHP(kind,x,s,m,spell)!=null||!Number.isInteger(n)||n<1||n>9999)return false;
  s.play=s.play||{};s.play.creatureHp=s.play.creatureHp||{};
  s.play.creatureHp[hp.key]={max:n,current:n};
  return true;
 }
 if(hp.max==null)return false;
 if(action!=="reset"&&(!Number.isInteger(n)||n<0||n>9999))return false;
 const next=action==="damage"?Math.max(0,hp.current-n):
 action==="heal"?Math.min(hp.max,hp.current+n):
 action==="set"?Math.min(hp.max,n):
 action==="reset"?hp.max:null;
 if(next===null)return false;
 s.play=s.play||{};
 s.play.creatureHp=s.play.creatureHp||{};
 s.play.creatureHp[hp.key]={...(hp.max!==baseHP(kind,x,s,m,spell)?{max:hp.max}:{}),current:next};
 return true;
}
function hpControls(kind,x,s,m,spell=""){
 const hp=hpStatus(s,kind,x,m,spell),key=esc(hp.key);
 if(hp.max===null)return '<div class="psc-hp"><p class="psc-hp-note">生命值由施法等條件決定。先設定此個體的最大 HP。</p><div class="psc-hp-controls"><label>最大 HP <input type="number" data-psc-max min="1" max="9999" inputmode="numeric" aria-label="最大生命值"></label><button type="button" data-ps-action="creatureHp" data-psc-op="max">設定最大 HP</button></div></div>';
 return '<div class="psc-hp" data-psc-hp-key="'+key+'"><div class="psc-hp-label">目前生命值 <strong aria-live="polite">'+hp.current+' / '+hp.max+'</strong></div>'+
 '<div class="psc-hp-controls"><label>變動量 <input type="number" data-psc-amount min="1" max="9999" value="1" inputmode="numeric" aria-label="生命值變動量"></label>'+
 '<button type="button" data-ps-action="creatureHp" data-psc-op="damage">受傷</button>'+
 '<button type="button" data-ps-action="creatureHp" data-psc-op="heal">治療</button>'+
 '<label>目前 HP <input type="number" data-psc-current min="0" max="'+hp.max+'" value="'+hp.current+'" inputmode="numeric" aria-label="設定目前生命值"></label>'+
 '<button type="button" data-ps-action="creatureHp" data-psc-op="set">設定</button>'+
 (kind==="shadowBeast"?"":'<button type="button" data-ps-action="creatureHp" data-psc-op="reset">回滿</button>')+(baseHP(kind,x,s,m,spell)===null?'<label>最大 HP <input type="number" data-psc-max min="1" max="9999" value="'+hp.max+'" inputmode="numeric"></label><button type="button" data-ps-action="creatureHp" data-psc-op="max" title="重新設定最大 HP 並回滿">重設最大 HP</button>':"")+'</div></div>';
}
function card(kind,x,s,extra={}){
 const z=zh(x),m=kind==="companion"?window.CreatureImport5R?.primalCompanionStats5R(x,s):null;
 const ready=!!m?.ready;
 const detail=kind==="familiar"
  ?(extra.valid===false?"":window.WarlockFamiliar?.selectedStats?.(s)||"")
  :(window.CreatureImport5R?.stat?.(x,s,extra.spell||"")||"");
 let note="";
 if(kind==="wildShape")note=window.CreatureImport5R?.wildEligible(s,x)?"已記錄的荒野變形形態；原始 HP 為野獸資料，不取代玩家 HP。":"此形態目前不符合荒野變形資格，僅保留速查。";
 else if(kind==="companion")note=ready?"依遊俠 "+m.level+" 級、熟練 "+signed(m.proficiency)+"、感知 "+signed(m.wisdom)+" 即時計算。":"請先完成遊俠等級與感知數值，以便計算原初夥伴。";
 else if(kind==="familiar")note=(extra.valid===false&&s.familiar?.wildCompanion===true?"歷史紀錄（資格暫停）":extra.status||"在場")+(extra.valid===false?"；目前不符合此魔寵形態資格。":"；魔寵行動與限制沿用角色卡。");
 else if(kind==="mount")note="坐騎是否可騎乘、是否受訓與指揮方式由 DM 裁定。";
 else if(kind==="summon")note="召喚法術："+(extra.spell||"")+"；是否可召喚及指揮依正式法術規則。";
 return '<article class="psc-card" data-psc-kind="'+esc(kind)+'" data-psc-id="'+esc(x.id)+'" data-psc-spell="'+esc(extra.spell||"")+'">'+
  '<div class="psc-head"><div><h4>'+esc(z.nameZh||x.name)+'</h4><small>'+esc(x.name)+' · '+esc(x.source||"")+(x.page?" · p."+esc(x.page):"")+'</small></div>'+
  '<button type="button" data-ps-action="creature" data-ps-kind="'+esc(kind)+'" data-ps-id="'+esc(x.id)+'">角色卡詳情</button>'+(kind==="summon"?'<button type="button" class="ci-remove" data-ci-remove="summon" data-ci-id="'+esc(x.id)+'" data-ci-spell="'+esc(extra.spell||"")+'">移除召喚紀錄</button>':"")+'</div>'+
  (kind==="familiar"&&s.familiar?.wildCompanion!==true?window.CreatureImport5R?.materialHTML?.("Find Familiar")||"":"")+'<div class="psc-shared-stats">'+(kind==="wildShape"?window.CreatureImport5R?.wildShapeReference?.(x,s)||"":"")+detail+'</div>'+((kind==="familiar"&&extra.valid===false)||(kind==="wildShape"&&s.ruleset==="2024"&&!s.dlcId&&!s.wowClassId)?"":hpControls(kind,x,s,m,extra.spell||""))+'<p class="psc-note">'+esc(note)+'</p></article>';
}
function shadowBeastHTML(s){
 if(!shadowBeastEligible(s))return "";
 const a=shadowBeastState(s),r=s.play?.res||{},max=s.play?.resMax?.sp??Number(s.classLevels?.["術士"]??s.level),left=max-(r.sp??0),form=a?.record.form||"Land";
 const options=[["Air","天空"],["Land","大地"],["Water","海洋"]].map(([id,label])=>'<option value="'+id+'"'+(id===form?' selected':'')+'>'+label+'</option>').join("");
 const blocked=!!s.play?.turn?.bonus||!Number.isSafeInteger(left)||left<3||s.play?.hp===0||Number(s.play?.exhaustion2024)>=6||["incapacitated","paralyzed","petrified","stunned","unconscious"].some(id=>s.play?.conditions2024?.[id]);
 return '<div class="psc-group" data-shadow-beast-feature><h4>凶兆之獸 · 野獸召喚術</h4><p class="psc-note">附贈動作、3 魔源點，以二環施放；不扣法術位、材料或準備名額。</p><label>野獸形態 <select data-rthw-beast-form>'+options+'</select></label><label><input type="checkbox" data-rthw-beast-no-conc>改為無專注、1分鐘</label><label><input type="checkbox" data-rthw-beast-confirm>DM 已確認聲語、姿勢、90呎內可見空間；若選專注，確認可替換原專注。</label><button type="button" data-ps-action="rthw-beast-cast" '+(blocked?'disabled':'')+'>消耗3魔源點召喚</button><small>再次施展先前召喚立即結束。其他來源施展同一法術時，請 DM 結束舊召喚；收藏速查不代表已施法。</small>'+
 (a?'<article class="psc-card" data-psc-kind="shadowBeast" data-psc-id="'+SHADOW_BEAST_ID+'" data-psc-spell="'+SHADOW_BEAST_SPELL+'"><h4>凶兆之獸（在場）</h4><p>剩餘 '+a.record.rounds+' 回合（手動新回合計時） · '+(a.record.concentrating?"維持專注":"無專注")+'</p>'+window.CreatureImport5R.stat(a.x,s,SHADOW_BEAST_SPELL,{form:a.record.form,slot:2})+hpControls("shadowBeast",a.x,s,null,SHADOW_BEAST_SPELL)+'<p class="psc-note">野獸5呎內的敵人對你的法術豁免有劣勢，由 DM 確認位置。此紀錄獨立於其他召喚收藏。</p><button type="button" data-ps-action="rthw-beast-end">結束召喚</button></article>':'<p class="psc-note">目前無凶兆之獸在場。</p>')+'</div>';
}
function mountHpControls(s,r,x){return hpControls("ownedMount",{...x,id:r.id},s,null);}
function group(title,items){return items.length?'<div class="psc-group"><h4>'+esc(title)+' <small>（'+items.length+'）</small></h4>'+items.join("")+'</div>':""}
function render(s){
 if(!s?.cls)return "";
 const v=s.creatureLibrary||{},fam=s.familiar&&find(s.familiar.creatureId);
 const wild=(Array.isArray(v.wildShape)?v.wildShape:[]).map(find).filter(Boolean);
 const mounts=(Array.isArray(v.mounts)?v.mounts:[]).map(find).filter(Boolean);
 const summons=(Array.isArray(v.summons)?v.summons:[]).map(r=>({x:find(r?.creatureId),spell:r?.spell})).filter(t=>t.x);
 const companion=window.CreatureImport5R?.selectedCompanion(s);
 const isDruid=s.ruleset==="2024"&&s.cls.n==="德魯伊";
 const isRanger=s.ruleset==="2024"&&s.cls.n==="遊俠"&&s.level>=3;
 const valid=familiarValid(fam,s);
 const status={present:"在場",dismissed:"暫時遣返",gone:"已消失"};
 const content=[];
 if(s.ruleset==="2024"){
  content.push(group("荒野變形",wild.map(x=>card("wildShape",x,s))));
  if(isDruid&&!wild.length)content.push('<p class="psc-note">荒野變形：尚未導入已知形態。</p>');
  content.push(group("獸王原初夥伴",companion?[card("companion",companion,s)]:[]));
  if(isRanger&&!companion)content.push('<p class="psc-note">獸王夥伴：尚未選定形態。</p>');
  if(!s.familiar?.battle)content.push(group("魔寵／使魔",fam?[card("familiar",fam,s,{status:status[s.familiar.status]||"在場",valid})]:[]));
  content.push(window.BattleFamiliar5R?.playHTML?.(s)||"");
  content.push(group("坐騎",mounts.map(x=>card("mount",x,s))));
  content.push(window.ShopGearLink5R?.renderMounts(s,true)||"");
  content.push(group("召喚生物參考",summons.map(({x,spell})=>card("summon",x,s,{spell}))));
  content.push(shadowBeastHTML(s));
  content.push(vestigeHTML(s));
 }else content.push('<p class="psc-note">目前的生物導入紀錄採用 2024 資料來源；不會自動把 2024 野獸能力套用到 2014 角色。</p>');
 const count=wild.length+mounts.length+summons.length+(fam||s.familiar?.battle?1:0)+(companion?1:0)+(window.ShopGearLink5R?.exportMounts(s)?.length||0);
 return '<section class="ps-section psc-section" id="psCreatures"><h3>生物／夥伴／坐騎 <small>已記錄 '+count+' 筆</small></h3>'+
 '<p class="psc-intro">直接沿用角色卡的生物數值、計算來源與完整規則；目前 HP 另存於角色的跑團紀錄。</p>'+
 content.join("")+'<button type="button" data-ps-action="creatureImport">前往工具速查新增生物</button>'+(s.ruleset==="2024"?'<button type="button" class="ci-btn" data-ci-open="summon">召喚生物圖鑑</button>':"")+'</section>';
}
const css=document.createElement("style");
css.textContent=[
'.psc-section h3 small{font-size:12px;font-weight:400}',
'.psc-intro,.psc-note{font:14px/1.7 "PingFang TC","Microsoft JhengHei",sans-serif;color:#46372c;margin:7px 0 10px}',
'.psc-group{margin:12px 0 18px}.psc-group>h4{font-size:16px;color:#6d3328;margin:7px 0 10px}.psc-group>h4 small{font-size:12px}',
'.psc-card{border:1px solid #cbb48f;background:#fffdf6;border-radius:9px;padding:11px;margin:9px 0;min-width:0}',
'.psc-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}',
'.psc-head h4{font-size:16px;margin:0;color:#332720}.psc-head small{font-size:12px;color:#695643;line-height:1.5}',
'.psc-head button{min-height:40px;font-size:13px}',
'.psc-shared-stats{min-width:0;overflow-wrap:anywhere;margin:9px 0}',
'.psc-hp{border:1px solid #c9b18b;background:#fbf2e4;border-radius:7px;padding:10px;margin:8px 0}',
'.psc-hp-label{display:flex;gap:8px;align-items:center;justify-content:space-between;font-size:14px;font-weight:700}',
'.psc-hp-label strong{font-size:19px;color:#703126;font-variant-numeric:tabular-nums}',
'.psc-hp-controls{display:flex;gap:7px;flex-wrap:wrap;align-items:end;margin-top:7px}',
'.psc-hp-controls label{display:grid;gap:3px;font-size:12px}',
'.psc-hp-controls input{width:82px;min-height:39px;padding:5px;border:1px solid #b8a184;background:#fffdf7;border-radius:5px;color:#372b24;font:16px sans-serif}',
'.psc-hp-controls button{min-height:40px;padding:5px 10px}',
'.psc-hp-note{font-size:13px;color:#654b32}',
'@media(max-width:400px){.psc-head button{width:100%}}'
].join('');
document.head.appendChild(css);
/* 跑團狀態：以現有畫面標題產生捷徑，不保存任何第二份遊戲狀態。 */
const jumpStyle=document.createElement("style");
jumpStyle.textContent=[
 '.ps-root .ps-jump-nav{position:sticky;top:var(--ps-jump-top,0px);z-index:90;box-sizing:border-box;width:100%;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);align-items:center;gap:7px;margin:0 0 12px;padding:7px;background:#f0e4ce;border:1px solid #bda382;border-radius:9px;box-shadow:0 3px 12px rgba(44,29,17,.16)}',
 '.ps-root .ps-jump-scroll{display:flex;min-width:0;gap:7px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;-webkit-overflow-scrolling:touch;touch-action:pan-x;scroll-padding-inline:5px}',
 '.ps-root .ps-jump-nav button{flex:0 0 auto;white-space:nowrap;min-height:44px;padding:9px 12px;border:1px solid #a58966;border-radius:7px;background:#fffaf0;color:#503020;font-size:14px;font-weight:700;scroll-snap-align:start}',
 '.ps-root .ps-jump-nav button[aria-current="location"]{background:#71352c;color:#fff8e9;border-color:#71352c}',
 '.ps-root .ps-jump-nav button:focus-visible{outline:3px solid #b46729;outline-offset:1px}',
 '@media(max-width:620px){.ps-root .ps-jump-nav{margin-bottom:10px;padding:6px;gap:5px}.ps-root .ps-jump-nav button{padding:8px 11px}}',
 '@media print{.ps-root .ps-jump-nav{display:none!important}}'
].join("");
document.head.appendChild(jumpStyle);
function initPlayStatusJumpNav(){
 const root=document.getElementById("playStatusBody");
 if(!root)return;
 let activeNav=null,activeItems=[],scrollTick=false;
 const fixedHeight=()=>document.querySelector("nav.steps")?.getBoundingClientRect().height||0;
 const reducedMotion=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 const align=()=>{
  const nav=root.querySelector(":scope > .ps-jump-nav");
  if(nav)nav.style.setProperty("--ps-jump-top",Math.ceil(fixedHeight())+"px");
 };
 const refreshCurrent=()=>{
  if(!activeNav?.isConnected||!root.closest(".step-panel.active"))return;
  const limit=fixedHeight()+activeNav.getBoundingClientRect().height+20;
  let selected=0;
  activeItems.forEach((item,i)=>{
   if(item.target.isConnected&&item.target.getBoundingClientRect().top<=limit)selected=i;
  });
  activeNav.querySelectorAll(".ps-jump-scroll button").forEach((button,i)=>{
   if(i===selected)button.setAttribute("aria-current","location");
   else button.removeAttribute("aria-current");
  });
 };
 const updateOnScroll=()=>{
  if(scrollTick)return;
  scrollTick=true;
  window.requestAnimationFrame(()=>{scrollTick=false;refreshCurrent()});
 };
 const mount=()=>{
  if(root.querySelector(":scope > .ps-jump-nav")){align();return}
  const stats=root.querySelector(":scope > .ps-stats");
  if(!stats){activeNav=null;activeItems=[];return}
  const items=[{label:"總覽",target:stats}];
  const add=(label,target)=>{if(target)items.push({label,target})};
  for(const section of root.querySelectorAll(":scope > .ps-section")){
   const heading=section.querySelector(":scope > h3");
   if(!heading)continue;
   const name=(heading.firstChild?.textContent||heading.textContent||"").trim();
   if(/屬性調整值/.test(name)){add("屬性調整值",section);continue}
   if(/生命值.*生命骰/.test(name)){add("生命值／生命骰",section);continue}
   if(/死亡豁免/.test(name)){add("死亡豁免／英雄激勵",section);continue}
   add(name.replace(/英雄靈感/g,"英雄激勵"),section);
  }
  if(items.length<2)return;
  const nav=document.createElement("nav"),scroll=document.createElement("div");
  nav.className="ps-jump-nav";
  nav.setAttribute("aria-label","跑團狀態區塊快捷導覽");
  scroll.className="ps-jump-scroll";
  for(const item of items){
   const btn=document.createElement("button");
   btn.type="button";btn.textContent=item.label;
   btn.setAttribute("aria-label","前往"+item.label);
   btn.addEventListener("click",()=>{
    align();
    const top=Math.max(0,window.scrollY+item.target.getBoundingClientRect().top-fixedHeight()-nav.getBoundingClientRect().height-12);
    for(const old of scroll.querySelectorAll('button[aria-current]'))old.removeAttribute("aria-current");
    btn.setAttribute("aria-current","location");
    window.scrollTo({top,behavior:reducedMotion()?"auto":"smooth"});
   });
   scroll.appendChild(btn);
  }
  nav.append(scroll);
  root.insertBefore(nav,stats);
  activeNav=nav;activeItems=items;
  align();
  refreshCurrent();
 };
 new MutationObserver(mount).observe(root,{childList:true});
 window.addEventListener("resize",()=>{align();updateOnScroll()},{passive:true});
 window.addEventListener("scroll",updateOnScroll,{passive:true});
 mount();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initPlayStatusJumpNav,{once:true});
else initPlayStatusJumpNav();

window.PlayStatusCreatures5R={render,adjust,hpStatus,mountHpControls,shadowBeastEligible,shadowBeastStats,shadowBeastState,vestigeState,vestigeMutate,vestigeReturnReady,vestigeResistedAmount,vestigePowerReady,vestigePowerMutate,vestigeCurseState,vestigeCurseTick,vestigeAvatarState,vestigeAvatarReady,vestigeAvatarMutate,vestigeAvatarTick,vestigeAvatarExpire,vestigeLongRestChoice,vestigeLongRestApply};
})();