/* Higher-level resources UI. Only explicitly loaded local tables can enable D100; no external links, no bundled table data. */
(function(){
"use strict";
const R=window.StartingResources5R;
if(!R)return;
const names={arcana:"奧術 Arcana",armaments:"武裝 Armaments",implements:"器具 Implements",relics:"聖物 Relics",common:"普通 Common",uncommon:"非普通 Uncommon",rare:"稀有 Rare","very rare":"極稀有 Very Rare",legendary:"傳說 Legendary"};
const modes={official:"本機 D100 表（已載入）",choose:"自由選擇／DM 指定",custom:"網站自訂等稀有度隨機池（非官方表）"};
const localTables=new Map();
const loadedThemes=rarity=>R.themes.filter(t=>localTables.has(t+":"+rarity));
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
function compatibleDraft(s,b,old){
 const profile=R.isHouse(s)?s.houseP0.profile:null;
 const previous=(old?.houseProfile??null)===profile&&valid(old?.level,20)?R.budget(old.level,s):null;
 return !!(previous&&previous.base===b.base&&previous.multiplier===b.multiplier&&previous.slots.length===b.slots.length&&previous.slots.every((rarity,i)=>rarity===b.slots[i])&&Array.isArray(old.slots)&&old.slots.length===b.slots.length&&old.slots.every(x=>x&&Object.hasOwn(modes,x.mode)&&typeof x.id==="string"));
}
function freshDraft(s,b,old){
 const house=R.isHouse(s),profile=house?s.houseP0.profile:null;
 const d={level:s.level,className:s.cls.n,d10:house&&(old?.houseProfile??null)===profile&&valid(old?.d10,10)?old.d10:null,...(house?{houseProfile:profile}:{}),slots:b.slots.map(()=>({mode:"choose",theme:null,themeRoll:null,d100:null,id:""}))};
 s.gear.startingResourcesDraft2024=d;return d;
}
function draft(s,b){
 const old=s.gear.startingResourcesDraft2024;
 // Class recommendations are only defaults for a new selection. A compatible resource
 // budget must not discard an existing roll or a player's explicit choice.
 if(compatibleDraft(s,b,old)){
  old.level=s.level;old.className=s.cls.n;
  old.slots.forEach((x,i)=>{
   if(x.mode==="official"&&!localTables.has(x.theme+":"+b.slots[i])){
    // A saved unclaimed draft never grants using an absent or unverifiable table.
    x.mode="choose";x.theme=null;x.themeRoll=null;x.d100=null;
   }
  });
  return old;
 }
 return freshDraft(s,b,old);
}
function candidates(slot,rarity,items){
 const pool=items.filter(x=>x.rarity===rarity);
 if(slot.mode!=="official")return pool;
 if(!valid(slot.d100,100))return [];
 const faces=localTables.get(slot.theme+":"+rarity);
 if(!faces)return [];
 const row=R.lookup(faces,slot.d100);const ids=Array.isArray(row)?row:[row];
 return pool.filter(x=>ids.includes(x.id));
}
function receiptText(el,s,r,items){
 if(r.skipped){node("p","本角色已結束創角額外資源選擇；不會因一般升級或重開裝備頁而重新發放。",el);return}
 node("p","已領取（創角 Lv"+r.level+"）：額外 "+r.gp+" GP。",el);
 if(r.giftPotionId===R.potionId)node("p","另已領取普通治療藥水 ×1（不占魔法物品名額）。",el);
 if(r.level!==s.level)node("p","目前等級與領取時不同；不會自動補發、回收或重擲。請由 DM 裁定。",el);
 const ul=node("ul",undefined,el);
 for(const id of r.ids||[]){const x=items.find(v=>v.id===id);node("li",x?name(x):id,ul)}
}
function render(parent,s,refresh,save,notify){
 if(!parent||s.ruleset!=="2024"||!s.gear||!s.cls)return;
 const items=catalog(),receipt=s.gear.startingResources2024;
 const house=R.isHouse(s),pending=R.pendingDraft(s);
 if(!receipt&&s.level===1&&!house&&!pending)return;
 const box=node("section",undefined,parent);box.className="play-box sr5";box.setAttribute("data-starting-resources-2024","");
 node("div",house?"房規創角 · 額外金幣與補給":"高等級創角 · 額外金幣與魔法物品",box).className="pt";
 if(receipt){receiptText(box,s,receipt,items);return}
 const b=R.budget(s.level,s),old=s.gear.startingResourcesDraft2024;
 const commitGear=(previous,success)=>{
  if(save(true)!==true){s.gear=previous;refresh(true);notify("本次變更未能保存；原抽選已保留，請先匯出 JSON 備份或重試。");return false}
  refresh();if(success)notify(success);return true;
 };
 if(pending&&!compatibleDraft(s,b,old)){
  node("p","目前的創角等級或規則已改變額外資源預算。之前的抽選結果仍已保留；返回原預算可繼續領取，或明確重新確認目前預算。",box);
  if(valid(old?.level,20))node("p","原創角等級：Lv"+old.level,box);
  if(valid(old?.d10,10))node("p","原 D10 結果："+old.d10,box);
  const ids=Array.isArray(old?.slots)?old.slots.filter(x=>x&&typeof x.id==="string"&&x.id).map(x=>x.id):[];
  if(ids.length){const ul=node("ul",undefined,box);for(const id of ids){const item=items.find(x=>x.id===id);node("li",item?name(item):id,ul)}}
  const reset=btn(box,"重新確認額外資源預算",()=>{
   if(s.gear.startingResources2024||s.gear.startingResourcesDraft2024!==old||!confirm("確定按目前的預算重新設定？舊抽選物品不會加入背包；相同房規的已鎖定 D10 仍保留。"))return;
   const previous=JSON.parse(JSON.stringify(s.gear));freshDraft(s,b,old);commitGear(previous,"已重新確認額外資源預算");
  });reset.className="sr5-skip";
  return;
 }
 const d=draft(s,b);
 node("p",house?"房規額外金幣按直接創角等級計算；另贈普通治療藥水一瓶，新手與老手皆有。Lv2–4 的常見物品名額獨立，不會因日後升級或重訓重領。需 DM 確認。":"此為 2024 建議起始資源，需 DM 同意；另外領取正常職業與背景裝備。不是一般升級獎勵。",box);
 const change=()=>{const saved=save(true)===true;refresh();if(!saved)notify("抽選結果尚未保存；請先匯出 JSON 備份或重試。");};
 const g=node("div",undefined,box);g.className="sr5-line";
 if(b.multiplier){
  if(house){
   if(valid(d.d10,10))node("span","D10 結果："+d.d10+"（已鎖定）",g);
   else btn(g,"擲 D10（一次）",()=>{
    if(valid(d.d10,10))return;
    try{d.d10=window.SharedDiceCore.roll("1d10").total;change()}catch(_){notify("擲骰未完成，未領取資源")}
   });
  }else{
   numeric(g,"1d10 結果",10,d.d10,v=>{d.d10=v;change()});
   btn(g,"擲 D10",()=>{d.d10=roll(10);change()});
  }
  node("strong",b.base+"＋1d10×"+b.multiplier+" GP"+(valid(d.d10,10)?" = "+R.gold(s.level,d.d10,s)+" GP":""),g);
 }else node("strong","額外金幣：無",g);
 const importBox=node("details",undefined,box);if(!b.slots.length)importBox.hidden=true;node("summary","匯入已獲授權的本機 D100 表（選用）",importBox);
 node("p","只匯入你有權使用的完整 D100 表。載入成功後才開放對應主題與稀有度；網站僅驗證骰值覆蓋、物品 ID 與稀有度，不代表官方認證。JSON 僅於本頁記憶體載入，不上傳、不寫入角色檔。",importBox);
 node("p",'格式：{"tables":{"arcana:uncommon":[{"min":1,"max":100,"id":"合法物品 ID"}]}}。可用 ids 陣列表示須由 DM 選擇的變體；每張表必須完整覆蓋 1–100。',importBox);
 const f=node("input",undefined,importBox);f.type="file";f.accept=".json,application/json";f.setAttribute("aria-label","匯入本機擲骰表");
 f.addEventListener("change",async()=>{try{
  const file=f.files?.[0];if(!file)return;if(file.size>2*1024*1024)throw new Error("檔案過大");
  const data=JSON.parse(await file.text()),next=new Map();
  if(!data.tables||typeof data.tables!=="object"||Array.isArray(data.tables))throw new Error("缺少 tables");
  for(const [key,rows] of Object.entries(data.tables)){
   const [theme,rarity,...rest]=key.split(":");
   if(rest.length||!R.themes.includes(theme)||!R.rarities.includes(rarity))throw new Error("不支援的主題或稀有度");
   next.set(key,R.compileTable(rows,rarity,items));
  }
  if(!next.size)throw new Error("沒有表格");
  for(const [k,v] of next)localTables.set(k,v);
  d.slots.forEach((slot,i)=>{if(slot.mode==="official"&&localTables.has(slot.theme+":"+b.slots[i])&&valid(slot.d100,100)){const allowed=candidates(slot,b.slots[i],items);slot.id=allowed.length===1?allowed[0].id:allowed.some(x=>x.id===slot.id)?slot.id:""}});
  notify("已載入 "+next.size+" 張本機表；未修改官方資料");change();
 }catch(e){notify("匯入失敗："+e.message)}});
 node("p","目前載入 "+localTables.size+" 張本機表。",importBox);
 const slots=node("div",undefined,box);slots.className="sr5-slots";
 b.slots.forEach((rarity,i)=>{
  const slot=d.slots[i],card=node("div",undefined,slots);card.className="sr5-slot";
  node("strong","魔法物品 "+(i+1)+" · "+names[rarity],card);
  const available=loadedThemes(rarity);
  const options=Object.entries(modes).filter(([id])=>id!=="official"||available.length);
  select(card,"取得方式",options,slot.mode,v=>{
   if(v==="official"&&!available.length)return;
   slot.mode=v;slot.id="";slot.d100=null;slot.themeRoll=null;
   slot.theme=v==="official"?(available.includes(R.recommended(s.cls.n))?R.recommended(s.cls.n):available[0]):null;
   change();
  });
  if(slot.mode==="official"){
   select(card,"主題（已載入）",available.map(t=>[t,names[t]]),slot.theme,v=>{slot.theme=v;slot.themeRoll=null;slot.id="";slot.d100=null;change()});
   if(available.length===R.themes.length){
    const line=node("div",undefined,card);line.className="sr5-line";
    btn(line,"隨機主題 D4",()=>{slot.themeRoll=roll(4);slot.theme=R.theme(slot.themeRoll);slot.id="";slot.d100=null;change()});
    if(slot.themeRoll)node("span","D4："+slot.themeRoll,line);
   }
   const diceLine=node("div",undefined,card);diceLine.className="sr5-line";
   const setRoll=v=>{slot.d100=v;slot.id="";const allowed=candidates(slot,rarity,items);if(localTables.has(slot.theme+":"+rarity)&&allowed.length===1)slot.id=allowed[0].id;change()};
   numeric(diceLine,"D100 結果（100 = 00）",100,slot.d100,setRoll);btn(diceLine,"擲 D100",()=>setRoll(roll(100)));
   node("p","使用已載入的本機表查詢；如有多個變體，請由 DM 選擇其中一項。",card);
  }
  if(slot.mode==="custom")btn(card,"隨機抽選此稀有度",()=>{const pool=items.filter(x=>x.rarity===rarity);if(pool.length){slot.id=pool[roll(pool.length)-1].id;change()}});
  const allowed=candidates(slot,rarity,items);
  const sorted=[...allowed].sort((a,b)=>name(a).localeCompare(name(b),"zh-Hant"));
  const itemSelect=select(card,"取得物品",[["","— 請選擇 —"],...sorted.map(x=>[x.id,name(x)+(x.attunement?"（需同調）":"")])],allowed.some(x=>x.id===slot.id)?slot.id:"",v=>{slot.id=v;change()});if(slot.mode==="custom")itemSelect.disabled=true;
  const x=allowed.find(x=>x.id===slot.id);if(x)node("p",x.attunement?"需同調；領取不等於已同調或已裝備。":"無同調要求；領取不等於已裝備。",card);
 });
 const validPlan=()=> (!b.multiplier||valid(d.d10,10))&&d.slots.every((slot,i)=>["official","choose","custom"].includes(slot.mode)&&candidates(slot,b.slots[i],items).some(x=>x.id===slot.id));
 const apply=btn(box,"DM 已同意，確認領取額外資源",()=>{
  if(!validPlan()||!confirm("確認本次創角額外資源？金幣與物品將加入既有背包；不得於一般升級重複領取。"))return;
  const previous=s.gear;
  const result=R.grant(s,{d10:d.d10,ids:d.slots.map(x=>x.id),records:d.slots.map((x,i)=>({mode:x.mode,theme:x.mode==="official"?x.theme:null,themeRoll:x.mode==="official"?x.themeRoll:null,d100:x.mode==="official"?x.d100:null,verification:x.mode==="official"?"local-table":"not-official-table"}))},items,(state,id)=>window.MagicItemImport5R.add(state,id));
  if(!result.ok){notify("無法領取："+result.reason);return}
  delete s.gear.startingResourcesDraft2024;commitGear(previous,"已加入角色背包；不會自動同調");
 });
 if(!house&&R.pendingDraft(s)){
  const skip=btn(box,"放棄本次已抽選資源",()=>{
   if(s.gear.startingResources2024||!R.pendingDraft(s)||!confirm("確定不領取本次已抽選的魔法物品與額外金幣？此操作不會發放物品。"))return;
   const previous=JSON.parse(JSON.stringify(s.gear));s.gear.startingResources2024={version:1,level:s.level,skipped:true};
   delete s.gear.startingResourcesDraft2024;commitGear(previous,"已明確略過本次額外資源");
  });
  skip.className="sr5-skip";
 }
 apply.className="sr5-confirm";apply.disabled=!validPlan();node("p",house?"請先確認房規補給，再完成初始裝備。特殊戰役補助由 DM 另行裁定。":"若已擲骰或選好物品，請先確認領取；若不領取，請明確放棄。沒有選擇任何額外資源時，可直接完成。",box);
}
window.StartingResourcesUI5R=Object.freeze({render});
})();
