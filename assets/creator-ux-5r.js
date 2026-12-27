/* Stage B: one physical detail panel per choice, reflowed in place on narrow screens.
   No duplicate rules, data copy, save format, or new confirmation state. */
(function(){
"use strict";
const MOBILE="(max-width:700px)";
const media=window.matchMedia(MOBILE);
const specs={
 class:{grid:"classGrid",preview:"classDetail",bar:'.step-panel[data-step="0"] .class-confirm-controls'},
 bg:{grid:"bgGrid",preview:"bgDetail",bar:".confirm-bg"},
 sp:{grid:"spGrid",preview:"spDetail",bar:".confirm-sp"},
 subclass:{grid:"subGrid",preview:"subclassPreview",bar:"#subclassConfirm,#subclassConfirmed"}
};
function resolve(kind){
 const spec=specs[kind];if(!spec)return null;
 const grid=document.getElementById(spec.grid),preview=document.getElementById(spec.preview);
 if(!grid||!preview)return null;
 const bar=document.querySelector(spec.bar);
 return {grid,preview,bar};
}
/* Read-only comparison: no character state mutation, no duplicated rule dataset. */
const comparisons=new Map();
const boundCards=new WeakMap();
const escapeText=value=>escFeatureHTML(String(value??""));
const row=(label,value)=>'<div class="row"><span class="label">'+escapeText(label)+'</span> '+value+'</div>';
const textRow=(label,value)=>row(label,escapeText(value));
function locked(kind){
 return kind==="class"?!!S.classConfirmed:kind==="bg"?!!(S.bg&&(S.bgConfirmed||S.skillsConfirmed)):kind==="sp"?!!(S.sp&&(S.spConfirmed||S.skillsConfirmed)):!!(S.subConfirmed&&S.sub!=null);
}
function sourceFor(kind,card){
 if(kind==="class")return CLASSES.find(x=>x.n===card.dataset.className);
 if(kind==="subclass")return prog()?.subs?.[Number(card.dataset.sub??card.dataset.subPreview)];
 const cards=[...card.closest(".card-grid").querySelectorAll(".pick-card")];
 return (kind==="bg"?BACKGROUNDS:SPECIES)[cards.indexOf(card)];
}
function previewHTML(kind,item,card){
 if(kind==="class"){
  return row("職業",'<b>'+escapeText(bilingualProperTitle5R("classes",item.n))+'</b>')+
   textRow("生命骰","d"+item.hd+"（一級生命值 = "+item.hd+" + 體質調整值）")+
   textRow("主要屬性",item.pri)+textRow("豁免熟練",item.saves.map(k=>ABN[k]).join("、"))+
   textRow("護甲訓練",item.armor)+textRow("武器熟練",item.weapon)+
   row("技能",escapeText(classSkillSummaryText5R(item)))+(item.caster?textRow("施法屬性",item.caster):"");
 }
 if(kind==="bg"){
  const old=BG14_DETAILS[item.n];
  const guide=S.ruleset==="2024"&&typeof backgroundGuideDetailHTML2024==="function"?backgroundGuideDetailHTML2024(item):"";
  return row("背景",'<b>'+escapeText(bilingualProperTitle5R("backgrounds",item.n))+'</b>')+guide+
   (S.ruleset==="2014"?textRow("背景特性",item.feature)+textRow("工具／語言",item.tool)+textRow("初始裝備",old?.gear||"")+
    (old?.choices||[]).map(c=>textRow(c.l,c.o.join("、"))).join(""):
    textRow("屬性提升方向",item.ab.map(k=>ABN[k]).join("、"))+row("起源專長",'<b>'+escapeText(bilingualProperTitle5R("feats",item.feat))+'</b><div>'+featureInlineHTML(featDesc(item.feat))+'</div>')+
    textRow("工具熟練",displayName5R("tools",item.tool))+
    (BG_TOOL_CHOICES_2024[item.n]?textRow("工具選項",BG_TOOL_CHOICES_2024[item.n]().map(x=>displayName5R("tools",x)).join("、")):""))+
   textRow("技能熟練",item.sk.map(x=>displayName5R("skills",x)).join("、"));
 }
 if(kind==="sp"){
  const old=S.ruleset==="2014";
  const intro=!old&&globalThis.ZIZI_5R_SPECIES_LORE_2024?.species?.[item.n];
  const traits=item.traits.map(t=>{
   if(old)return '<li><b>'+escapeText(t)+'</b>'+ (RACE_TRAIT_DESC14[t]?"："+featureSemanticHTML5R(RACE_TRAIT_DESC14[t],false):"")+'</li>';
   const m=String(t).match(/^([^:：]+)[:：](.*)$/);
   const name=m?m[1].trim():String(t).trim(),detail=m?m[2].trim():"";
   const full=window.ZIZI_5R_SPECIES_RULES?.[item.n+"|"+name]||detail||name;
   return '<li class="trait-entry"><div class="trait-name">'+escapeText(speciesTraitDisplayName5R(name))+'</div>'+featureInlineHTML(full)+'</li>';
  }).join("");
  const choices=(item.ch||[]).map(c=>{
   const options=c.t==="opt"?(SP_OPTS[c.opts]||[]):c.t==="subrace"?(c.opts||[]).map(n=>({n,d:(SUBRACE14[n]?.traits||[]).join("、")})):null;
   return '<div class="row"><b>'+escapeText(c.label)+(c.minLv?'（'+c.minLv+' 級）':'')+'</b>'+
    (options?options.map(o=>'<div><b>'+escapeText(o.n)+'</b> '+featureInlineHTML(o.d||"")+'</div>').join(""):Array.isArray(c.opts||c.pool)?'<div>'+escapeText((c.opts||c.pool).join("、"))+'</div>':"")+'</div>';
  }).join("");
  return row("物種",'<b>'+escapeText(bilingualProperTitle5R("species",item.n))+'</b>')+
   (typeof speciesGuideHTML2024==="function"?speciesGuideHTML2024(item):"")+(typeof speciesLoreHTML5R==="function"?speciesLoreHTML5R(item,intro):(intro?'<p>'+escapeText(intro)+'</p>':""))+textRow("體型",item.size)+textRow("速度",item.speed+" 呎")+
   (old?textRow("種族屬性",Object.entries(item.ab||{}).map(([k,v])=>ABN[k]+" +"+v).join("、")||"依亞種／選項"):"")+
   '<ul class="trait-list">'+traits+'</ul>'+choices;
 }
 return subclassPreview5R(prog(),Number(card.dataset.sub??card.dataset.subPreview)).replace(' id="subclassPreview"','').replace('選擇前可先閱讀各等級特性；展開等級查看完整效果，尚未確認不會鎖定。','唯讀比較：展開等級查看完整效果，不會改變正式子職業。');
}
function clearComparison(kind){
 const c=comparisons.get(kind);if(!c)return;
 comparisons.delete(kind);
 c.wrapper.before(c.preview);
 c.wrapper.remove();
 c.card.classList.remove("creator-comparing");
 c.card.removeAttribute("data-comparing");
 c.card.setAttribute("aria-expanded","false");
 const o=resolve(kind);
 if(o)o.grid.querySelectorAll(".creator-comparing").forEach(el=>{el.classList.remove("creator-comparing");el.removeAttribute("data-comparing")});
}
function showComparison(kind,card){
 const o=resolve(kind);
 if(!o||!locked(kind)||!card.isConnected)return;
 if(comparisons.get(kind)?.card===card){clearComparison(kind);return}
 clearComparison(kind);
 const item=sourceFor(kind,card);
 if(!item)return;
 const committed=kind==="class"?S.cls?.n:kind==="bg"?S.bg?.n:kind==="sp"?S.sp?.n:prog()?.subs?.[S.sub]?.n;
 if(!committed||committed===item.n)return;
 const wrapper=document.createElement("div");
 wrapper.className="creator-comparison-layout";
 wrapper.dataset.creatorComparison=kind;
 const left=document.createElement("section"),right=document.createElement("section");
 left.className="creator-comparison-locked";
 right.className="creator-comparison-alternative detail-box";
 right.id="creator-comparison-"+kind;
 const heading=document.createElement("div");
 heading.className="creator-comparison-heading";
 heading.textContent="正式選擇｜已鎖定";
 left.append(heading);
 const top=document.createElement("div");
 top.className="creator-comparison-top";
 const label=document.createElement("strong");label.textContent="唯讀預覽｜不變更角色";
 const close=document.createElement("button");close.type="button";close.className="creator-comparison-close";close.textContent="關閉預覽";
 close.onclick=()=>{clearComparison(kind);card.focus({preventScroll:true})};
 top.append(label,close);right.append(top);
 const body=document.createElement("div");body.innerHTML=previewHTML(kind,item,card);right.append(body);
 o.preview.before(wrapper);left.append(o.preview);wrapper.append(left,right);
 card.classList.add("creator-comparing");card.dataset.comparing="true";card.setAttribute("aria-expanded","true");
 comparisons.set(kind,{wrapper,preview:o.preview,card});
}
function bindComparison(kind,o){
 const isLocked=locked(kind);
 const chosen=o.grid.querySelector(".pick-card.selected");
 const cards=[...o.grid.querySelectorAll(".pick-card")];
 if(kind==="subclass")cards.push(...document.querySelectorAll('#lvlBody [data-sub-preview]'));
 for(const card of cards){
  if(!boundCards.has(card))boundCards.set(card,{click:card.onclick,disabled:card.disabled,aria:card.getAttribute("aria-disabled")});
  const original=boundCards.get(card);
  const item=isLocked?sourceFor(kind,card):null;
  const committed=kind==="class"?S.cls?.n:kind==="bg"?S.bg?.n:kind==="sp"?S.sp?.n:prog()?.subs?.[S.sub]?.n;
  if(isLocked&&item&&item.n!==committed){
   card.disabled=false;card.removeAttribute("aria-disabled");card.classList.add("creator-preview-only");
   card.setAttribute("aria-controls","creator-comparison-"+kind);
   card.setAttribute("aria-expanded","false");
   card.title="唯讀預覽｜不會更換正式選擇";
   card.onclick=e=>{e.preventDefault();if(locked(kind))showComparison(kind,card)};
  }else if(isLocked&&item&&item.n===committed){
   card.classList.add("creator-formal-locked");
   card.onclick=e=>{e.preventDefault();clearComparison(kind)};
  }else{
   card.onclick=original.click;card.disabled=original.disabled;
   if(original.aria===null)card.removeAttribute("aria-disabled");else card.setAttribute("aria-disabled",original.aria);
   card.classList.remove("creator-preview-only","creator-formal-locked");
  }
 }
}
function addFeatComparisons(){
 const host=document.getElementById("lvlBody");if(!host)return;
 host.querySelectorAll('select[data-role="feat"]:disabled,#boonInput:disabled').forEach(sel=>{
  if(!sel.value||sel.parentElement.querySelector(".creator-feat-compare"))return;
  const box=document.createElement("section");box.className="creator-feat-compare";
  const label=document.createElement("label");label.textContent="唯讀比較其他"+(sel.id==="boonInput"?"史詩恩賜":"專長")+"（不更換已鎖定項目）";
  const list=document.createElement("select");list.setAttribute("aria-label",label.textContent);
  list.add(new Option("— 選擇預覽 —",""));
  [...sel.options].filter(x=>x.value&&x.value!==sel.value).forEach(x=>list.add(new Option(x.textContent,x.value)));
  const results=document.createElement("div");results.hidden=true;
  list.onchange=()=>{
   results.replaceChildren();results.hidden=!list.value;if(!list.value)return;
   const data=sel.id==="boonInput"?BOONS:[...GFEATS,...FSTYLES];
   const panel=document.createElement("div");panel.className="creator-comparison-layout";
   for(const [name,formal] of [[sel.value,true],[list.value,false]]){
    const f=data.find(x=>x.n===name);if(!f)continue;
    const section=document.createElement("section");section.className=formal?"creator-comparison-locked":"creator-comparison-alternative detail-box";
    section.innerHTML='<div class="creator-comparison-heading">'+(formal?"正式選擇｜已鎖定":"唯讀預覽")+'</div><b>'+escapeText(canonicalFeatName5R(f))+'</b>'+
     (typeof featGuideHTML5R==="function"?featGuideHTML5R(name,f,{category:sel.id==="boonInput"?"boon":FSTYLES.includes(f)?"style":"general",level:Number(sel.closest("[data-asilv]")?.dataset.asilv)}):"")+
     (f.p?textRow("先決條件",f.p):"")+featureInlineHTML(featDesc(name)||f.d||"");
    panel.append(section);
   }
   results.append(panel);
  };
  label.append(list);box.append(label,results);sel.after(box);
 });
}
function normalOrder(o){
 if(!o)return;
 const {grid,preview,bar}=o;
 if(bar)grid.after(preview,bar);
 else grid.after(preview);
 grid.classList.remove("creator-preview-inline");
 preview.classList.remove("creator-preview-inline-panel");
 if(bar)bar.classList.remove("creator-preview-inline-confirm");
}
function beforeRender(kind){
 clearComparison(kind);
 const o=resolve(kind);
 if(o&&o.grid.contains(o.preview))normalOrder(o);
 else if(o&&o.bar&&o.grid.contains(o.bar))normalOrder(o);
}
function place(kind){
 const prior=comparisons.get(kind)?.card;
 clearComparison(kind);
 const o=resolve(kind);if(!o)return;
 const {grid,preview,bar}=o;
 const chosen=grid.querySelector(".pick-card.selected");
 const correctSubclass=kind!=="subclass"||preview.dataset.subclassViewIndex===chosen?.dataset.sub;
 const inline=media.matches&&chosen&&!preview.hidden&&correctSubclass;
 if(inline){
  if(bar)chosen.after(preview,bar);
  else chosen.after(preview);
  grid.classList.add("creator-preview-inline");
  preview.classList.add("creator-preview-inline-panel");
  if(bar)bar.classList.add("creator-preview-inline-confirm");
 }else normalOrder(o);
 preview.setAttribute("aria-live","polite");
 grid.querySelectorAll(".pick-card").forEach(button=>{
  const on=button.classList.contains("selected");
  button.setAttribute("aria-pressed",String(on));
  button.setAttribute("aria-controls",preview.id);
  if(on)button.setAttribute("aria-expanded",String(!preview.hidden));
  else button.removeAttribute("aria-expanded");
 });
 bindComparison(kind,o);
 if(prior?.isConnected&&locked(kind))showComparison(kind,prior);
}
/* Keep editing context when the existing level renderer replaces its DOM.
   This is a transient UI snapshot, never added to S or serialized JSON. */
let levelSnapshot=null;
function elementSelector(el,host){
 if(!el||!host.contains(el))return "";
 if(el.id)return "#"+CSS.escape(el.id);
 if(el.tagName==="SUMMARY"){
  const summaries=[...host.querySelectorAll("#subclassPreview .subclass-preview-tier summary")];
  const index=summaries.indexOf(el);
  return index>=0?"#subclassPreview .subclass-preview-tier:nth-of-type("+(index+1)+") > summary":"";
 }
 const attrs=[...el.attributes].filter(attr=>attr.name.startsWith("data-"));
 return attrs.length?el.tagName.toLowerCase()+attrs.map(attr=>"["+attr.name+"="+JSON.stringify(attr.value)+"]").join(""):"";
}
function beforeLevelRender(){
 clearComparison("subclass");
 const host=document.getElementById("lvlBody");
 if(!host){levelSnapshot=null;return}
 const focused=host.contains(document.activeElement)?document.activeElement:null;
 const tiers=[...host.querySelectorAll("#subclassPreview .subclass-preview-tier")];
 const selected=host.querySelector("#subGrid .pick-card.selected");
 levelSnapshot={
  selector:elementSelector(focused,host),
  selection:focused&&typeof focused.selectionStart==="number"?[focused.selectionStart,focused.selectionEnd]:null,
  subclass:selected?.getAttribute("data-sub")??null,
  open:tiers.map((node,i)=>node.open?i:-1).filter(i=>i>=0),
  hadPreview:tiers.length>0
 };
}
function afterLevelRender(){
 addFeatComparisons();
 const snapshot=levelSnapshot;levelSnapshot=null;
 const host=document.getElementById("lvlBody");
 if(!snapshot||!host)return;
 const selected=host.querySelector("#subGrid .pick-card.selected");
 const subclass=selected?.getAttribute("data-sub")??null;
 if(snapshot.hadPreview&&subclass!==null&&subclass===snapshot.subclass){
  host.querySelectorAll("#subclassPreview .subclass-preview-tier").forEach((tier,i)=>{
   tier.open=snapshot.open.includes(i);
  });
 }
 if(!snapshot.selector)return;
 let target;
 try{target=host.querySelector(snapshot.selector)}catch(e){return}
 if(!target||target.disabled||typeof target.focus!=="function")return;
 target.focus({preventScroll:true});
 if(snapshot.selection&&typeof target.setSelectionRange==="function"){
  try{target.setSelectionRange(...snapshot.selection)}catch(e){}
 }
}
function layout(){["class","bg","sp","subclass"].forEach(place)}
function afterRender(kind){if(kind==="origin"){place("bg");place("sp")}else place(kind)}
if(media.addEventListener)media.addEventListener("change",layout);
else window.addEventListener("resize",layout,{passive:true});
const style=document.createElement("style");
style.textContent=`

.creator-comparison-layout{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;grid-column:1/-1;width:100%;min-width:0;margin:12px 0;align-items:start}
.creator-comparison-layout>section{min-width:0;overflow-wrap:anywhere;padding:12px;border:1px solid var(--line);background:#fff9ed}
.creator-comparison-layout .creator-comparison-locked{border-left:4px solid #587663}
.creator-comparison-layout .creator-comparison-alternative{border-left:4px solid #b08a44}
.creator-comparison-layout .creator-comparison-locked>#classDetail,.creator-comparison-layout .creator-comparison-locked>#bgDetail,.creator-comparison-layout .creator-comparison-locked>#spDetail,.creator-comparison-layout .creator-comparison-locked>#subclassPreview{margin:0!important;min-width:0;max-width:100%}
.creator-comparison-heading,.creator-comparison-top{font-weight:700;color:#47634e;margin-bottom:10px;font-size:15px}
.creator-comparison-top{display:flex;align-items:center;justify-content:space-between;gap:8px;color:#795924;flex-wrap:wrap}
.creator-comparison-close{min-height:36px;font-size:13px;padding:5px 10px}
.pick-card.creator-formal-locked{outline:2px solid #587663;outline-offset:-2px}
.pick-card.creator-preview-only{cursor:pointer;opacity:1}
.pick-card.creator-comparing,.creator-comparing{outline:2px solid #b08a44;outline-offset:-2px}
.pick-card.creator-comparing:after{content:"唯讀預覽";display:block;font-size:12px;color:#795924;font-weight:700}
.creator-feat-compare{margin:10px 0}.creator-feat-compare label{display:block;color:#795924;font-size:14px;font-weight:600}.creator-feat-compare select{display:block;max-width:100%;margin:6px 0}
@media(max-width:700px){.creator-comparison-layout{grid-template-columns:minmax(0,1fr)}.creator-comparison-close{min-height:44px}}
@media print{.creator-comparison-alternative,.creator-feat-compare{display:none!important}}

/* Selectable content is primary text, not tiny muted metadata. */
.step-panel[data-step="0"] .pick-card .desc,
.step-panel[data-step="1"] .pick-card .desc,
#subGrid .pick-card .desc {
 font:400 15px/1.7 "PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",system-ui,sans-serif;
 color:var(--text);
 overflow-wrap:anywhere;
}
.step-panel[data-step="0"] .pick-card,
.step-panel[data-step="1"] .pick-card,
#subGrid .pick-card {min-height:92px;}
.step-panel[data-step="0"] .pick-card:focus-visible,
.step-panel[data-step="1"] .pick-card:focus-visible,
#subGrid .pick-card:focus-visible {outline:3px solid #a3342a;outline-offset:-3px;z-index:1;}
.step-panel[data-step="0"] .detail-box,
.step-panel[data-step="1"] .detail-box {
 font:400 15.5px/1.8 "PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",system-ui,sans-serif;
 color:var(--text);
 max-width:100%;
}
.step-panel[data-step="0"] .detail-box .trait-rules,
.step-panel[data-step="1"] .detail-box .trait-rules {font-size:15px;line-height:1.8;}
.step-panel[data-step="0"] .detail-box .trait-val,
.step-panel[data-step="1"] .detail-box .trait-val {font-size:15px;line-height:1.8;}
.step-panel[data-step="0"] .class-confirm-controls,
.step-panel[data-step="1"] .confirm-bg,
.step-panel[data-step="1"] .confirm-sp,
#subclassConfirm {max-width:100%;min-width:0;}
.creator-preview-inline-panel,
.creator-preview-inline-confirm {
 grid-column:1/-1;
 width:100%;
 min-width:0;
 margin:0!important;
}
.card-grid.creator-preview-inline .creator-preview-inline-panel {
 border:2px solid var(--gold);
 border-left-width:4px;
 box-shadow:inset 0 0 0 1px rgba(163,52,42,.07);
 background:#fff9ed;
 padding:14px;
}
.card-grid.creator-preview-inline .creator-preview-inline-confirm {
 border:1px solid var(--line);
 background:#f3e4cd;
 padding:12px;
}
@media(max-width:700px){
 .step-panel[data-step="0"] .pick-card .desc,
 .step-panel[data-step="1"] .pick-card .desc,
 #subGrid .pick-card .desc {font-size:15px;line-height:1.7;}
 .card-grid.creator-preview-inline .creator-preview-inline-confirm button {
  width:100%;min-height:44px;
 }
 .step-panel[data-step="0"] .detail-box,
 .step-panel[data-step="1"] .detail-box {font-size:15px;line-height:1.8;}
 .step-panel[data-step="0"] .detail-box .row,
 .step-panel[data-step="1"] .detail-box .row {margin:9px 0;}
 .step-panel[data-step="0"] .class-confirm-controls,
 .step-panel[data-step="1"] .class-confirm-controls {gap:10px;}
}
/* Readable, accessible controls across creator steps 2–6 and level-up. */
.step-panel[data-step="2"] .method-tabs button,
.step-panel[data-step="2"] .bonus-mode button,
.step-panel[data-step="5"] .bonus-mode button {min-height:44px;font-size:15px;line-height:1.45;}
.step-panel[data-step="3"] .skill-chip {
 min-height:48px;
 font:600 15px/1.55 "PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",system-ui,sans-serif;
 overflow-wrap:anywhere;
}
.step-panel[data-step="3"] .skill-chip .ab {
 font:400 13px/1.5 "PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",system-ui,sans-serif;
}
.step-panel[data-step="3"] .skill-chip:focus-visible {outline:3px solid #a3342a;outline-offset:-3px;z-index:1;}
.step-panel[data-step="4"] .form-grid input,
.step-panel[data-step="4"] .form-grid select,
.step-panel[data-step="4"] .form-grid textarea {min-height:44px;font-size:16px;line-height:1.5;}
.step-panel[data-step="2"] .step-hint,
.step-panel[data-step="5"] .step-hint {
 font:400 15.5px/1.8 "PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",system-ui,sans-serif;
 color:var(--text);
 max-width:75ch;
}
#lvlBody .lvl-ctl button {width:44px;height:44px;min-width:44px;min-height:44px;}
#lvlBody .lvl-ctl .lvcap {font-size:14px;line-height:1.65;}
#lvlBody .asi-block select,
#lvlBody .asi-block input[type="text"] {min-height:44px;font-size:15px;}
#lvlBody .asi-block {font-size:15.5px;line-height:1.75;overflow-wrap:anywhere;}
@media(max-width:620px){
 #methodTabs {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;gap:1px;}
 #methodTabs button {width:100%;min-height:48px;padding:9px 8px;white-space:normal;}
 #bonusMode {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;}
 #bonusMode button {min-height:48px;padding:10px 5px;}
 #lvlBody .bonus-mode {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;}
 #lvlBody .bonus-mode button {min-width:0;min-height:48px;white-space:normal;padding:9px 5px;}
 #lvlBody .lvl-ctl {flex-wrap:wrap;gap:9px;}
 #lvlBody .lvl-ctl .lvcap {flex:1 0 100%;margin-top:2px;}
}
@media print {
 .creator-preview-inline-panel,.creator-preview-inline-confirm {break-inside:avoid;}
}
`;
document.head.appendChild(style);
window.CreatorUX5R={beforeRender,afterRender,layout,beforeLevelRender,afterLevelRender};
})();