/* Play Status projection of the creature IDs already stored on the character sheet. */
(function(){
"use strict";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const data=()=>window.ZIZI_5R_CREATURES||[];
const find=id=>data().find(x=>x.id===id);
const zh=x=>(window.ZIZI_5R_CREATURES_ZH||{})[x.id]||{};
const signed=n=>(n>=0?"+":"")+n;
// Mixed cached versions can still expose the original eligible/permission API.
// Only the current validator can authorize a Necromancer-specific familiar.
function familiarValid(x,s){
 if(!x||s?.ruleset!=="2024"||s.familiar?.creatureId!==x.id)return false;
 const deck=window.WarlockFamiliar;
 if(typeof deck?.isStoredEligible==="function")return !!deck.isStoredEligible(x,s);
 if(s.familiar.necroFamiliar===true||s.familiar.spirit==="undead")return false;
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
 if(kind==="familiar"&&(s.familiar?.necroFamiliar===true||s.familiar?.spirit==="undead")&&!familiarValid(x,s))return false;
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
 else if(kind==="familiar")note=(extra.status||"在場")+(extra.valid===false?"；目前不符合此魔寵形態資格。":"；魔寵行動與限制沿用角色卡。");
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
  content.push(group("魔寵／使魔",fam?[card("familiar",fam,s,{status:status[s.familiar.status]||"在場",valid})]:[]));
  content.push(group("坐騎",mounts.map(x=>card("mount",x,s))));
  content.push(window.ShopGearLink5R?.renderMounts(s,true)||"");
  content.push(group("召喚生物參考",summons.map(({x,spell})=>card("summon",x,s,{spell}))));
  content.push(shadowBeastHTML(s));
 }else content.push('<p class="psc-note">目前的生物導入紀錄採用 2024 資料來源；不會自動把 2024 野獸能力套用到 2014 角色。</p>');
 const count=wild.length+mounts.length+summons.length+(fam?1:0)+(companion?1:0)+(window.ShopGearLink5R?.exportMounts(s)?.length||0);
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

window.PlayStatusCreatures5R={render,adjust,hpStatus,mountHpControls,shadowBeastEligible,shadowBeastStats,shadowBeastState};
})();