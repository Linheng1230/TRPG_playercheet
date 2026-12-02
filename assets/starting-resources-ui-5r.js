/* Higher-level resources UI. Official tables are linked; authorized local data is never bundled or uploaded. */
(function(){
"use strict";
const R=window.StartingResources5R;
if(!R)return;
const names={arcana:"奧術 Arcana",armaments:"武裝 Armaments",implements:"器具 Implements",relics:"聖物 Relics",common:"普通 Common",uncommon:"非普通 Uncommon",rare:"稀有 Rare","very rare":"極稀有 Very Rare",legendary:"傳說 Legendary"};
const modes={choose:"自由選擇／DM 指定",custom:"網站自訂等稀有度隨機池（非官方表）"};
const catalog=()=>window.ZIZI_5R_MAGIC_ITEMS||[];
const name=x=>{const z=window.ZIZI_5R_MAGIC_ITEMS_ZH?.[x.id]?.nameZh;return z?z+" "+x.name:x.name};
const roll=n=>1+Math.floor(Math.random()*n);
const valid=(n,max)=>Number.isInteger(n)&&n>=1&&n<=max;
function node(tag,text,parent){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(parent)parent.append(n);return n}
function btn(parent,text,fn){const b=node("button",text,parent);b.type="button";b.addEventListener("click",fn);return b}
function select(parent,label,options,value,change){
 const l=node("label",undefined,parent);l.className="sr5-field";node("span",label,l);
 const s=node("select",undefined,l);for(const [id,text] of options){const o=node("option",text,s);o.value=id}
 s.value=String(value??"");s.addEventListener("change",()=>change(s.value));return s;
}
function numeric(parent,label,max,value,change){
 const l=node("label",undefined,parent);l.className="sr5-field";node("span",label,l);
 const n=node("input",undefined,l);n.type="number";n.min=1;n.max=max;n.step=1;n.value=valid(value,max)?value:"";n.inputMode="numeric";n.addEventListener("change",()=>change(n.value===""?null:Number(n.value)));return n;
}
function draft(s,b){
 const old=s.gear.startingResourcesDraft2024;
 if(old?.level===s.level&&old?.className===s.cls.n&&Array.isArray(old.slots)&&old.slots.length===b.slots.length&&old.slots.every(x=>x&&typeof x.id==="string"&&["official","choose","custom"].includes(x.mode))){
  old.slots=old.slots.map(x=>x.mode==="official"?{mode:"choose",id:x.id,theme:null,themeRoll:null,d100:null}:x);
  return old;
 }
 const d={level:s.level,className:s.cls.n,d10:null,slots:b.slots.map(()=>({mode:"choose",theme:null,themeRoll:null,d100:null,id:""}))};
 s.gear.startingResourcesDraft2024=d;return d;
}
function candidates(slot,rarity,items){
 return items.filter(x=>x.rarity===rarity);
}
function receiptText(el,s,r,items){
 if(r.skipped){node("p","本角色已結束創角額外資源選擇；不會因一般升級或重開裝備頁而重新發放。",el);return}
 node("p","已領取（創角 Lv"+r.level+"）：額外 "+r.gp+" GP。",el);
 if(r.level!==s.level)node("p","目前等級與領取時不同；不會自動補發、回收或重擲。請由 DM 裁定。",el);
 const ul=node("ul",undefined,el);
 for(const id of r.ids||[]){const x=items.find(v=>v.id===id);node("li",x?name(x):id,ul)}
}
function render(parent,s,refresh,save,notify){
 if(!parent||s.ruleset!=="2024"||!s.gear||!s.cls)return;
 const items=catalog(),receipt=s.gear.startingResources2024;
 if(!receipt&&s.level===1)return;
 const box=node("section",undefined,parent);box.className="play-box sr5";box.setAttribute("data-starting-resources-2024","");
 node("div","高等級創角 · 額外金幣與魔法物品",box).className="pt";
 if(receipt){receiptText(box,s,receipt,items);return}
 const b=R.budget(s.level),d=draft(s,b);
 node("p","此為 2024 建議起始資源，需 DM 同意；另外領取正常職業與背景裝備。不是一般升級獎勵。",box);
 const change=()=>{save();refresh()};
 const g=node("div",undefined,box);g.className="sr5-line";
 if(b.multiplier){
  numeric(g,"1d10 結果",10,d.d10,v=>{d.d10=v;change()});
  btn(g,"擲 D10",()=>{d.d10=roll(10);change()});
  node("strong",b.base+"＋1d10×"+b.multiplier+" GP"+(valid(d.d10,10)?" = "+R.gold(s.level,d.d10)+" GP":""),g);
 }else node("strong","額外金幣：無",g);
 const slots=node("div",undefined,box);slots.className="sr5-slots";
 b.slots.forEach((rarity,i)=>{
  const slot=d.slots[i],card=node("div",undefined,slots);card.className="sr5-slot";
  node("strong","魔法物品 "+(i+1)+" · "+names[rarity],card);
  select(card,"取得方式",Object.entries(modes),slot.mode,v=>{slot.mode=v;slot.id="";slot.d100=null;change()});
  if(slot.mode==="custom")btn(card,"隨機抽選此稀有度",()=>{const pool=items.filter(x=>x.rarity===rarity);if(pool.length){slot.id=pool[roll(pool.length)-1].id;change()}});
  const allowed=candidates(slot,rarity,items);
  const sorted=[...allowed].sort((a,b)=>name(a).localeCompare(name(b),"zh-Hant"));
  const itemSelect=select(card,"取得物品",[["","— 請選擇 —"],...sorted.map(x=>[x.id,name(x)+(x.attunement?"（需同調）":"")])],allowed.some(x=>x.id===slot.id)?slot.id:"",v=>{slot.id=v;change()});if(slot.mode==="custom")itemSelect.disabled=true;
  const x=allowed.find(x=>x.id===slot.id);if(x)node("p",x.attunement?"需同調；領取不等於已同調或已裝備。":"無同調要求；領取不等於已裝備。",card);
 });
 const validPlan=()=> (!b.multiplier||valid(d.d10,10))&&d.slots.every((slot,i)=>Object.hasOwn(modes,slot.mode)&&candidates(slot,b.slots[i],items).some(x=>x.id===slot.id));
 const apply=btn(box,"DM 已同意，確認領取額外資源",()=>{
  if(!validPlan()||!confirm("確認本次創角額外資源？金幣與物品將加入既有背包；不得於一般升級重複領取。"))return;
  const result=R.grant(s,{d10:d.d10,ids:d.slots.map(x=>x.id),records:d.slots.map(x=>({mode:x.mode,theme:null,themeRoll:null,d100:null,verification:"not-official-table"}))},items,(state,id)=>window.MagicItemImport5R.add(state,id));
  if(!result.ok){notify("無法領取："+result.reason);return}
  delete s.gear.startingResourcesDraft2024;save(true);notify("已加入角色背包；不會自動同調");refresh();
 });
 apply.className="sr5-confirm";apply.disabled=!validPlan();node("p","若 DM 不提供額外資源，直接使用下方原有「最終確認裝備」即可略過。",box);
}
window.StartingResourcesUI5R=Object.freeze({render});
})();
