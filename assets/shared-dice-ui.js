(function(root){
"use strict";
const L={title:"擲骰工具",normal:"正常",adv:"優勢",dis:"劣勢"};
let getCharacter=()=>null, diceContext={}, panel, toggle, history, status, mode="normal", key=null, rows=[], revision=0, lastSave=null;
function esc(x){return String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function sync(){const s=getCharacter(), next=s?.id?"dnd5r.shared-dice.v1:"+encodeURIComponent(s.ruleset||"2024")+":"+encodeURIComponent(s.id):null;if(next===key)return;key=next;revision++;rows=[];lastSave=null;try{if(key){const a=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(a))rows=a.filter(x=>x&&typeof x.name==="string"&&typeof x.expr==="string"&&typeof x.detail==="string"&&Number.isFinite(x.total)).slice(0,60);}}catch{}paint();if(status){delete status.dataset.error;status.textContent="";}}
function persist(){if(key)try{localStorage.setItem(key,JSON.stringify(rows));}catch{}}
function paint(){if(!history)return;history.replaceChildren();if(!rows.length){const p=document.createElement("p");p.textContent="尚未擲骰";history.append(p);}for(const r of rows){const row=document.createElement("div"),left=document.createElement("div"),label=document.createElement("strong"),detail=document.createElement("small"),total=document.createElement("b");row.className="sd-result";label.textContent=r.name;detail.textContent=r.expr+"："+r.detail;total.textContent=String(r.total);left.append(label,detail);row.append(left,total);history.append(row);}history.scrollTop=0;}
function open(){mount();sync();panel.hidden=false;toggle.setAttribute("aria-expanded","true");}
function close(){panel.hidden=true;toggle.setAttribute("aria-expanded","false");toggle.focus();}
function roll(expr,name,kind="manual",reveal=true){if(reveal)open();else{mount();sync();}try{expr=String(expr).trim().toLowerCase();const effectiveMode=kind==="d20"?(diceContext.resolveD20Mode?.(String(name),mode)||mode):mode;if(effectiveMode!=="normal"){const single=kind==="manual"?/^(?:1)?d(\d+)(?:\s*[+-]\s*\d+)?$/:kind==="d20"?/^(?:1)?d(20)(?:\s*[+-]\s*\d+)?$/:null;const match=single?.exec(expr);if(match)expr=expr.replace(/^(?:1)?d\d+\b/,"2d"+match[1]+(effectiveMode==="adv"?"kh1":"kl1"));}const r=root.SharedDiceCore.roll(expr);const saved=remember(r,name);if(kind==="d20"&&/^(力量|敏捷|體質|智力|感知|魅力|死亡)豁免$/.test(String(name)))lastSave={receipt:r,name:String(name),role:getCharacter(),key,revision};if(kind==="d20")try{diceContext.afterD20?.(String(name),r);}catch(e){console.warn("D20 post-roll update failed",e);status.textContent=name+"："+r.total+"（擲骰成功，額外資源更新失敗）";}return saved;}catch(e){status.dataset.error="true";status.textContent="無效或超出限制的骰式";return null;}}
// Transactional D20: record one real result only after the owning action has committed.
function rollConfirmedD20(expr,name,commit,options={}){
 if(typeof commit!=="function"||! /^(?:1d20|2d20k[hl]1)[+-]\d+$/.test(String(expr)))return null;
 mount();sync();const owner=key,expectedRevision=revision,role=getCharacter();if(!owner)return null;
 if(options.respectMode===true&&expr.startsWith("1d20")){const effective=diceContext.resolveD20Mode?.(String(name),mode)||mode;if(effective==="adv"||effective==="dis")expr=expr.replace("1d20",effective==="adv"?"2d20kh1":"2d20kl1");}
 try{const r=root.SharedDiceCore.roll(expr);if(!Number.isFinite(r.total)||key!==owner||revision!==expectedRevision||getCharacter()!==role||commit(r)!==true)return null;
  if(options.reveal!==false)open();remember(r,name);try{diceContext.afterD20?.(String(name),r);}catch(e){console.warn("D20 post-roll update failed",e);}return r;
 }catch(_){return null;}
}
// Only the latest native saving-throw receipt may be rerolled. Manual or older
// dice, a changed role/turn, or a consumed receipt never qualify.
// Two real damage-dice candidates committed as one action before either receipt is logged.
function rollConfirmedDamage(expr,name,commit){
 if(typeof commit!=="function"||! /^\d+d(?:4|6|8|10|12|20)(?:\+\d+d(?:4|6|8|10|12|20))*$/.test(String(expr)))return null;
 mount();sync();const owner=key,expectedRevision=revision,role=getCharacter();if(!owner)return null;
 try{const r=root.SharedDiceCore.roll(expr);
  if(!Number.isSafeInteger(r.total)||key!==owner||revision!==expectedRevision||getCharacter()!==role||commit(r)!==true)return null;
  return remember(r,name);
 }catch(_){return null;}
}
function rollConfirmedDamagePair(expr,name,commit){
 if(typeof commit!=="function"||! /^\d+d(?:4|6|8|10|12|20)(?:\+\d+d(?:4|6|8|10|12|20))*$/.test(String(expr)))return null;
 mount();sync();const owner=key,expectedRevision=revision,role=getCharacter();if(!owner)return null;
 try{const a=root.SharedDiceCore.roll(expr),b=root.SharedDiceCore.roll(expr);
  if(!Number.isSafeInteger(a.total)||!Number.isSafeInteger(b.total)||key!==owner||revision!==expectedRevision||getCharacter()!==role||commit(a,b)!==true)return null;
  remember(a,name+"（候選 A）");remember(b,name+"（候選 B）");return {a,b};
 }catch(_){return null;}
}
function clearSaveReceipt(){lastSave=null;}
function rerollLastSave(commit){
 mount();sync();const a=lastSave;
 if(!a||a.role!==getCharacter()||a.key!==key||a.revision!==revision||typeof commit!=="function"||! /^(?:1d20|2d20k[hl]1)[+-]\d+$/.test(a.receipt.expression))return null;
 try{const r=root.SharedDiceCore.roll(a.receipt.expression);if(!Number.isFinite(r.total)||a!==lastSave||commit(a.name,a.receipt,r)!==true)return null;
  open();return remember(r,"命運眷顧："+a.name+"（採用新結果）");
 }catch(_){return null;}
}
function remember(r,name){
 lastSave=null;
 rows.unshift({name:String(name).slice(0,120),expr:r.expression,detail:r.detailMarkdown||r.detail,total:r.total});
 rows=rows.slice(0,60);persist();paint();delete status.dataset.error;status.textContent=name+"："+r.total;return r;
}
// A roll may be physically ready before the DM confirms a hit. Only the
// current role can reveal that result, and a miss never records damage.
function simpleWeaponReady(){
 const s=getCharacter();
 return !!(s?.id&&s.level===1&&s.ruleset==="2024"&&!s.houseP0?.profile&&!s.dlcId&&!s.wowClassId&&!s.wowSpecializationId);
}
function prepareWeapon(name,modifier,damage){
 if(!simpleWeaponReady()||!Number.isInteger(modifier)||!/^([1-9]\d*)d([1-9]\d*)(?:[+-]\d+)?$/.test(damage))return null;
 mount();sync();if(!key)return null;
 const owner=key, expectedRevision=revision, role=getCharacter(), die=mode==="adv"?"2d20kh1":mode==="dis"?"2d20kl1":"1d20", add=modifier>=0?"+"+modifier:String(modifier);
 try{
  const hit=root.SharedDiceCore.roll(die+add);
  const face=hit.total-modifier, critical=face===20;
  const expression=critical?damage.replace(/^(\d+)d/,(_,n)=>2*Number(n)+"d"):damage;
  const potential=face===1?null:root.SharedDiceCore.roll(expression);
  remember(hit,name+"命中");
  let pending=!!potential;
  return {attack:hit.total,face,critical,confirmHit(confirmed){
   sync();if(!pending||key!==owner||revision!==expectedRevision||getCharacter()!==role||!simpleWeaponReady()){pending=false;return null;}
   pending=false;if(!confirmed)return null;
   const amount=Math.max(0,potential.total);
   return remember({...potential,total:amount},name+(critical?"重擊傷害":"傷害")).total;
  }};
 }catch(_){return null;}
}
function button(expr,name,display,kind="manual"){return '<button type="button" class="sd-trigger" data-sd-expr="'+esc(expr)+'" data-sd-label="'+esc(name)+'" data-sd-kind="'+esc(kind)+'" aria-label="'+esc(name+" "+display+" 擲骰")+'">'+esc(display)+'</button>';}
function d20(v,name,display){return typeof v==="number"&&Number.isInteger(v)?button("1d20"+(v>=0?"+":"")+v,name,display,"d20"):esc(display);}
function mount(){if(panel)return;const host=document.createElement("div");host.id="sharedDiceDock";host.innerHTML='<button type="button" class="sd-toggle" aria-expanded="false" aria-controls="sharedDicePanel"><img src="assets/art/watercolor-academy/web/icons/dice.webp" alt="">擲骰</button><section id="sharedDicePanel" hidden aria-label="擲骰工具"><header><strong>擲骰工具</strong><button type="button" data-sd-close>收合</button></header><div class="sd-modes" role="group" aria-label="擲骰模式">'+["dis","normal","adv"].map(x=>'<button type="button" data-sd-mode="'+x+'" aria-pressed="'+(x==="normal")+'">'+L[x]+'</button>').join("")+'</div><div class="sd-quick">'+[4,6,8,10,12,20,100].map(n=>'<button type="button" data-sd-quick="1d'+n+'">D'+n+'</button>').join("")+'</div><header><strong>擲骰紀錄</strong><button type="button" data-sd-clear>清除</button></header><div class="sd-history"></div><p role="status" aria-live="polite"></p><form><input maxlength="256" aria-label="自訂骰式" placeholder="2d6+3" autocomplete="off"><button type="submit">擲骰</button></form><small>不自動消耗資源；手動單顆骰可取高／低；角色卡優劣勢只適用 D20 檢定，多骰及傷害骰不變。</small></section>';document.body.append(host);panel=host.querySelector("section");toggle=host.querySelector(".sd-toggle");history=host.querySelector(".sd-history");status=host.querySelector('[role="status"]');toggle.onclick=()=>panel.hidden?open():close();host.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.hasAttribute("data-sd-close"))close();if(b.dataset.sdMode){mode=b.dataset.sdMode;host.querySelectorAll("[data-sd-mode]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.sdMode===mode)));}if(b.dataset.sdQuick)roll(b.dataset.sdQuick,b.textContent,"manual");if(b.hasAttribute("data-sd-clear")){sync();rows=[];lastSave=null;persist();paint();delete status.dataset.error;status.textContent="";}});host.querySelector("form").onsubmit=e=>{e.preventDefault();roll(host.querySelector("input").value,"自訂擲骰");};host.addEventListener("keydown",e=>{if(e.key==="Escape"&&!panel.hidden){e.preventDefault();close();}});paint();}
document.addEventListener("click",e=>{const b=e.target.closest?.("button[data-sd-expr]");if(b){e.preventDefault();roll(b.dataset.sdExpr,b.dataset.sdLabel,b.dataset.sdKind);}});
root.CreatorDiceUI=Object.freeze({setContext(fn,context={}){getCharacter=fn;diceContext=context;},sync,d20,button,roll,rollConfirmedD20,rollConfirmedDamage,rollConfirmedDamagePair,rerollLastSave,clearSaveReceipt,simpleWeaponReady,prepareWeapon});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})(window);
