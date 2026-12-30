/* 2024 purchase-to-character adapter. Canonical mount stats remain in XMM. */
(function(){
"use strict";
const mountNames={"mkt:駱駝":"Camel","mkt:大象":"Elephant","mkt:役馬":"Draft Horse","mkt:乘用馬":"Riding Horse","mkt:獒犬":"Mastiff","mkt:騾":"Mule","mkt:矮種馬":"Pony","mkt:戰馬":"Warhorse"};
// Specific nonmagical 2024 focus staves double as a Quarterstaff.
const focusStaves=new Set(["mkt:奧術法器（長棍）","mkt:德魯伊法器（木杖）"]);
const weaponName=(s,id)=>typeof id==="string"?(id.startsWith("w:")?id.slice(2):s?.ruleset==="2024"&&focusStaves.has(id)?"木杖":null):null;
const saddles=["mkt:騎乘鞍座","mkt:軍用鞍座","mkt:異種鞍座"];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const qty=(s,id)=>Math.max(0,Math.min(500,Math.trunc(Number(s?.gear?.purchases?.[id])||0)));
// This adapter also runs without the optional magic inventory module. The
// stored shop ownership marker is sufficient to remove a purchased shield;
// never infer that a manual, granted or magic shield is a shop copy.
const heldShieldSource=s=>window.MagicItemImport5R?.shieldSource(s)??(s?.gear?.shield?(s.gear.shieldSource|| (s.gear.shopWorn==="a:盾牌"?"shop":"manual")):"");
const getCreature=id=>(window.ZIZI_5R_CREATURES||[]).find(x=>x.source==="XMM"&&x.name===mountNames[id])||null;
const getName=x=>((window.ZIZI_5R_CREATURES_ZH||{})[x.id]?.nameZh||x.name)+"｜"+x.name;
function sync(s){
 if(!s?.gear)return [];
 const g=s.gear;
 g.purchases=g.purchases&&typeof g.purchases==="object"?g.purchases:{};
 if(!g.shopEquipped||typeof g.shopEquipped!=="object"||Array.isArray(g.shopEquipped)){
  g.shopEquipped={};
  // Legacy saves auto-added purchased weapons to the weapon panel.
  for(const [id,n] of Object.entries(g.purchases)){
   if(!id.startsWith("w:"))continue;
   g.shopEquipped[id]=Math.min(qty(s,id),(g.weapons||[]).filter(x=>x===id.slice(2)).length);
  }
 }
 const raw=Array.isArray(g.shopMounts)?g.shopMounts:[],newRows=[],used=new Set();
 for(const itemId of Object.keys(mountNames)){
  const c=getCreature(itemId),n=qty(s,itemId);if(!c)continue;
  const rows=raw.filter(x=>x&&x.itemId===itemId&&x.creatureId===c.id&&typeof x.id==="string"&&x.id.length<100).sort((a,b)=>Number(!!b.riding)-Number(!!a.riding));
  for(const x of rows){
   if(newRows.filter(r=>r.itemId===itemId).length>=n||used.has(x.id))continue;
   used.add(x.id);
   newRows.push({id:x.id,itemId,creatureId:c.id,nickname:String(x.nickname||"").slice(0,60),riding:!!x.riding,saddle:saddles.includes(x.saddle)?x.saddle:""});
  }
  for(let counter=1;newRows.filter(r=>r.itemId===itemId).length<n;counter++){
   const id="pm:"+c.id+":"+counter;if(used.has(id))continue;used.add(id);
   newRows.push({id,itemId,creatureId:c.id,nickname:"",riding:false,saddle:""});
  }
 }
 let riding=false;
 for(const r of newRows)if(r.riding){if(riding)r.riding=false;else riding=true}
 for(const saddle of saddles){let assigned=0;for(const r of newRows)if(r.saddle===saddle&&assigned++>=qty(s,saddle))r.saddle=""}
 g.shopMounts=newRows;
 const available=Object.create(null);
 for(const n of g.weapons||[])available[n]=(available[n]||0)+1;
 for(const [id,n] of Object.entries(g.shopEquipped)){
  const name=weaponName(s,id),actual=name?Math.min(qty(s,id),Math.max(0,Math.trunc(Number(n)||0)),available[name]||0):0;
  if(!actual)delete g.shopEquipped[id];else {g.shopEquipped[id]=actual;available[name]-=actual;}
 }
 window.MagicItemImport5R?.normalizeShieldSource(s);if(g.shopWorn&&!qty(s,g.shopWorn))g.shopWorn="";
 return newRows;
}
function onPurchase(s){if(s?.ruleset==="2024")sync(s)}
function onRefund(s,item){
 if(s?.ruleset!=="2024")return;
 const g=s.gear,id=item?.id||"",owned=qty(s,id);
 const weapon=weaponName(s,id);
 if(weapon){
  const prev=Number(g.shopEquipped?.[id]||0);
  for(let i=owned;i<prev;i++){const at=(g.weapons||[]).lastIndexOf(weapon);if(at>=0)g.weapons.splice(at,1)}
  if(g.shopEquipped)g.shopEquipped[id]=Math.min(owned,prev);
 }
 if(id==="a:盾牌"&&owned===0&&(g.shieldSource==="shop"||g.shopWorn===id)){g.shield=false;g.shieldSource="";if(g.shopWorn===id)g.shopWorn="";}
 if(g.shopWorn===id&&owned===0){
  if(id==="a:盾牌"&&!window.MagicItemImport5R?.equippedShield(s))g.shield=false;
  else if(g.armor===item.n&&!window.MagicItemImport5R?.equippedArmor(s))g.armor="";
  g.shopWorn="";
 }
 sync(s);
}
function ride(s,id){
 const rows=sync(s),r=rows.find(x=>x.id===id);if(!r)return false;
 const turnOn=!r.riding;if(turnOn)rows.forEach(x=>x.riding=false);r.riding=turnOn;return true;
}
function rename(s,id,name){const r=sync(s).find(x=>x.id===id);if(!r)return false;r.nickname=String(name||"").trim().slice(0,60);return true}
function saddle(s,id,value){
 const rows=sync(s),row=rows.find(x=>x.id===id);
 if(!row||!(value===""||saddles.includes(value)))return false;
 if(value&&rows.filter(x=>x.id!==id&&x.saddle===value).length>=qty(s,value))return false;
 row.saddle=value;return true;
}
function equip(s,id){
 if(!s?.gear||qty(s,id)<1)return false;
 const g=s.gear;sync(s);
 const weapon=weaponName(s,id);
 if(weapon){
  const count=Number(g.shopEquipped[id]||0);if(count>=qty(s,id))return false;
  g.weapons.push(weapon);g.shopEquipped[id]=count+1;return true;
 }
 if(id==="a:盾牌"){const magic=window.MagicItemImport5R;const d=g.ordinaryInventoryDetails?.["buy:a:盾牌"];if(d&&!d.invalidated&&d.bagIndex!==null&&d.bagIndex!==undefined)return false;const held=heldShieldSource(s);if(magic?.equippedShield(s)||g.shield&&(held==="manual"||held==="magic"||held==="grant"&&!magic)||magic?.retainGrantedShield(s)===false)return false;g.shield=true;g.shieldSource="shop";if(g.shopWorn===id)g.shopWorn="";magic?.reconcileOrdinaryDetails(s);return true}
 if(id.startsWith("a:")){if(window.MagicItemImport5R?.retainGrantedArmor(s,id.slice(2))===false)return false;window.MagicItemImport5R?.clearEquippedArmor(s);g.armor=id.slice(2);g.unarmored="auto";g.shopWorn=id;return true}
 return false;
}
function unequip(s,id){
 if(!s?.gear)return false;
 const g=s.gear;sync(s);
 const weapon=weaponName(s,id);
 if(weapon){
  if(!g.shopEquipped[id])return false;
  const pos=g.weapons.lastIndexOf(weapon);if(pos<0)return false;
  g.weapons.splice(pos,1);g.shopEquipped[id]--;return true;
 }
 if(id==="a:盾牌"&&g.shield&&heldShieldSource(s)==="shop"){g.shield=false;g.shieldSource="";if(g.shopWorn===id)g.shopWorn="";return true}
 if(id.startsWith("a:")&&g.armor===id.slice(2)&&!window.MagicItemImport5R?.equippedArmor(s)){g.armor="";g.shopWorn="";return true}
 return false;
}
function renderGear(s){
 if(s?.ruleset!=="2024")return "";
 sync(s);
 const goods=Object.entries(s.gear.purchases).filter(([id,n])=>qty(s,id)&&(weaponName(s,id)||id.startsWith("a:")));
 if(!goods.length)return "";
 const known=new Map((typeof shopCatalog==="function"?shopCatalog():[]).map(x=>[x.id,x]));
 return '<div class="play-box sgl-owned"><div class="pt">持有武器與護甲</div><p class="sgl-info">商品進入持有清單後，可自行加入武器欄或穿戴護甲；不會因取得而立即改變 AC。</p>'+goods.map(([id,n])=>{
  const item=known.get(id),weapon=weaponName(s,id),isWeapon=!!weapon,gear=s.gear,number=qty(s,id),equipped=isWeapon?Number(gear.shopEquipped?.[id]||0):id==="a:盾牌"?!!gear.shield&&heldShieldSource(s)==="shop":gear.armor===id.slice(2)&&!window.MagicItemImport5R?.equippedArmor(s);
  let detail=item?.note||"2024 裝備表";const rawArmor=typeof ARMORS!=="undefined"&&ARMORS.find(a=>a.n===id.slice(2));
  if(rawArmor)detail="護甲 "+rawArmor.cat+" · AC "+rawArmor.ac+(rawArmor.str?" · 力量 "+rawArmor.str:"")+(rawArmor.stealth?" · 隱匿劣勢":"");
  const rawWeapon=typeof WEAPONS!=="undefined"&&WEAPONS.find(w=>w[1]===weapon);
  if(rawWeapon)detail=rawWeapon[0]+" · "+rawWeapon[2]+" · "+rawWeapon[3]+" · "+(rawWeapon[4]||"");
  const name=focusStaves.has(id)?id.slice(4)+"（亦為木杖）":typeof displayName5R==="function"?displayName5R(isWeapon?"weapons":"armors",item?.n||id.slice(2)):id.slice(2);
  return '<div class="sgl-row"><div><b>'+esc(name)+'</b><small>持有 '+number+' · '+esc(detail)+'</small></div><div class="sgl-actions"><span>'+(isWeapon?"武器欄 "+equipped+" / "+number:equipped?"目前已裝備":"目前未裝備")+'</span><button data-sgl-equip="'+esc(id)+'"'+(isWeapon&&equipped>=number?" disabled":"")+'>'+(isWeapon?"加入武器欄":id==="a:盾牌"?"持盾":"穿戴")+'</button><button data-sgl-unequip="'+esc(id)+'"'+(!equipped?" disabled":"")+'>'+(isWeapon?"移出武器欄":"卸下")+'</button></div></div>';
 }).join("")+'</div>';
}
function renderMounts(s,compact=false){
 if(s?.ruleset!=="2024")return "";
 const rows=sync(s);if(!rows.length)return "";
 return '<section class="'+(compact?"sgl-play":"play-box sgl-mounts")+'"><h4>已購坐騎（'+rows.length+' 匹）</h4><p class="sgl-info">每匹獨立記錄，資料來自 XMM。購買不等於已騎乘；是否可騎乘及坐騎行動依 2024 規則與 DM 判定。</p>'+rows.map(r=>{
  const x=getCreature(r.itemId);if(!x)return "";
  const z=window.ZIZI_5R_CREATURES_ZH?.[x.id]||{},size=(x.sizeCodes||[]).join("/"),speed=Object.entries(x.speed||{}).map(([k,v])=>({walk:"步行",fly:"飛行",swim:"游泳"}[k]||k)+" "+v+" 呎").join("、");
  const choices='<option value="">不配置鞍座</option>'+saddles.filter(id=>qty(s,id)||r.saddle===id).map(id=>'<option value="'+esc(id)+'"'+(r.saddle===id?" selected":"")+'>'+esc(id.slice(4))+'</option>').join("");
  return '<details class="sgl-card" data-sgl-mount="'+esc(r.id)+'" data-psc-kind="ownedMount" data-psc-id="'+esc(r.id)+'"><summary><b>'+esc((r.nickname?r.nickname+" · ":"")+getName(x))+'</b><small>'+(r.riding?"騎乘中":"未騎乘")+(r.saddle?" · "+esc(r.saddle.slice(4)):"")+'</small></summary><div class="sgl-body"><p>來源：XMM｜'+esc(x.id)+'｜體型：'+esc(size)+'｜'+esc((size==="M"?"中型坐騎一般適合小型以下騎乘者。":"須符合騎乘者體型、坐騎意願與受訓條件。"))+'</p><div class="sgl-stats"><span>AC <b>'+esc(x.ac)+'</b></span><span>HP <b>'+esc(x.hp)+'</b></span><span>'+esc(speed)+'</span></div>'+(compact?(window.PlayStatusCreatures5R?.mountHpControls(s,r,x)||""):"")+'<p>上／下坐騎消耗一半速度；受控坐騎依規則僅能衝刺、撤離、防禦。本卡不直接修改角色速度或戰鬥數值。</p>'+(window.CreatureImport5R?.stat?.(x,s)||"")+'<div class="sgl-controls"><label>暱稱<input maxlength="60" data-sgl-name="'+esc(r.id)+'" value="'+esc(r.nickname)+'" placeholder="未命名"></label><label>鞍座<select data-sgl-saddle="'+esc(r.id)+'">'+choices+'</select></label><button type="button" data-sgl-ride="'+esc(r.id)+'">'+(r.riding?"結束騎乘標記":"標記騎乘中")+'</button></div></div></details>';
 }).join("")+'</section>';
}
function exportMounts(s){
 return sync(s).map(r=>{const x=getCreature(r.itemId);return x?{id:r.id,itemId:r.itemId,creatureId:x.id,name:getName(x),nickname:r.nickname,riding:r.riding,saddle:r.saddle,ac:x.ac,hp:x.hp,speed:Object.entries(x.speed||{}).map(([k,v])=>k+" "+v+" ft").join("、"),source:"XMM",traits:window.ZIZI_5R_CREATURES_ZH?.[x.id]?.traitsZh||[],actions:window.ZIZI_5R_CREATURES_ZH?.[x.id]?.actionsZh||[]}:null}).filter(Boolean);
}
function lootEnabled(s){return s?.ruleset==="2024"&&!s.dlcId&&!s.wowClassId&&!(typeof location!=="undefined"&&new URLSearchParams(location.search).get("wow-private")==="1")&&!!s.cls&&!!s.gear}
function lootCatalog(s,shopRows,proficiencyBonus){
 const h=window.HouseRulesP0;
 if(!lootEnabled(s)||!h?.projectProfessionRecipeCatalog)return shopRows||[];
 const house=h.enabled(s.ruleset,s.houseP0?.profile),profile=house?s.houseP0.profile:null;
 const data=h.projectProfessionRecipeCatalog({ruleset:s.ruleset,profile,selection:house?s.houseP0.professionChoices:null,totalLevel:s.level,proficiencyBonus,recipes:h.professionRecipes,materials:h.professionMaterials});
 if(!data?.ok)return shopRows||[];
 return [...(shopRows||[]),...data.materials.map(m=>({id:"profession:"+m.id,n:m.name,cat:"製作素材 · "+(m.category||"其他"),en:m.english||"",professionMaterial:m.id,professionMode:m.mode,sourceLabel:m.sourceLabel,paidBase:m.id.startsWith("srd52.paid-base.")}))];
}
function currentLootCatalog(s){return lootCatalog(s,typeof shopCatalog==="function"?shopCatalog():[],typeof pb==="function"?pb():null)}
const lootCategories=new Set(["武器","護甲","工具","冒險用品","坐騎與交通","魔法物品","施法材料"]);
function lootRows(s,catalog){
 if(!lootEnabled(s)||!Array.isArray(catalog))return [];
 const ids=new Set(),out=[];
 for(const x of catalog){
  if(!x||typeof x.id!=="string"||ids.has(x.id)||x.variantOnly||x.id==="t:一種樂器"||x.id==="mkt:每日馬廄寄養"||(!lootCategories.has(x.cat)&&!x.materialKey&&x.marketKind!=="magic"&&!x.professionMaterial))continue;
  if(x.marketKind==="magic"&&!x.magicId)continue;
  ids.add(x.id);
  const category={工具:"tools",武器:"weapons",護甲:"armors"}[x.cat];
  const name=category&&typeof displayName5R==="function"?displayName5R(category,x.n):x.n;
  out.push({...x,lootName:name||x.n});
 }
 return out;
}
const lootNorm=value=>String(value??"").normalize("NFKC").trim().toLocaleLowerCase("zh-TW");
function lootMatches(s,catalog,query){
 const q=lootNorm(query);if(!q)return [];
 /* Shared token matcher + shared alias table (assets/search-match-5r.js):
  * multi-word queries and spaceless English behave like every other
  * surface; the former per-item hard-coded alias now lives in that table. */
 if(window.SearchMatch5R)return SearchMatch5R.orderFuzzyLast(lootRows(s,catalog).filter(x=>SearchMatch5R.matches([x.n,x.lootName,x.en,x.cat,x.sourceLabel],query)),x=>SearchMatch5R.score([x.n,x.lootName,x.en,x.cat,x.sourceLabel],query));
 return lootRows(s,catalog).filter(x=>[x.n,x.lootName,x.en,x.cat,x.sourceLabel].some(v=>lootNorm(v).includes(q)));
}
function acquireLoot(s,id,quantity,catalog,{confirmedProfession=false}={}){
 if(!lootEnabled(s)||!Number.isSafeInteger(quantity)||quantity<1||quantity>500)return {ok:false,message:"請確認角色與數量（1–500）"};
 const item=lootRows(s,catalog).find(x=>x.id===id);if(!item)return {ok:false,message:"找不到可登記的圖鑑物品"};
 // One draft of the existing gear. Never alter gold, merchant offers/stock/orders,
 // equipped state, or ordinary free text when acquiring a recognized item.
 const draft={...s,gear:JSON.parse(JSON.stringify(s.gear))};let g=draft.gear;
 if(item.professionMaterial){
  const api=window.HouseRulesP0,house=api?.enabled(s.ruleset,s.houseP0?.profile)===true;
  if(item.paidBase||!confirmedProfession||(!house&&item.professionMode!=="official"))return {ok:false,message:"請依素材來源確認後登記"};
  const next=api?.adjustProfessionMaterial(g,item.professionMaterial,quantity);
  if(!next||!api.professionGearModeOk(next,{ruleset:s.ruleset,profile:house?s.houseP0.profile:null}))return {ok:false,message:"目前模式不能登記此素材或數量超限"};
  g=next;
 }else if(item.marketKind==="magic"){
  for(let n=0;n<quantity;n++){
   const r=window.MagicItemImport5R?.add(draft,item.magicId);
   if(!r?.ok)return {ok:false,message:r?.message||"無法導入魔法物品"};
  }
 }else if(item.materialKey){
  if(!window.SpellMaterial5R?.addMaterial(g,item.materialKey,item.valueCp,quantity))return {ok:false,message:"無法加入材料"};
 }else{
  const bag=g.purchases||(g.purchases={}),ledger=Array.isArray(g.shopLedger)?g.shopLedger:[];
  if(typeof bag!=="object"||Array.isArray(bag))return {ok:false,message:"持有清單需先整理"};
  const held=bag[id]??0,protectedCount=ledger.filter(r=>r?.source==="craft"||r?.source==="loot"||r?.source==="feat").length;
  if(!Number.isSafeInteger(held)||held<0||held+quantity>500||protectedCount+quantity>5000||typeof trimShopLedger5R!=="function")return {ok:false,message:"持有數量或取得紀錄達上限"};
  sync(draft);g.purchases[id]=held+quantity;
  g.shopLedger=trimShopLedger5R([...ledger,...Array.from({length:quantity},()=>({id,cp:0,shopId:null,source:"loot"}))]);
  sync(draft);
 }
 return {ok:true,gear:g,message:"已登記 "+item.lootName+" ×"+quantity+"（未扣金幣）"};
}
function lootResults(s,catalog,query){
 if(!lootNorm(query))return '<small>輸入名稱查找圖鑑物品。</small>';
 const rows=lootMatches(s,catalog,query);
 if(!rows.length)return '<small>沒有相符圖鑑物品。</small><button type="button" data-loot-custom>新增自訂物品</button>';
 return '<div role="status">'+rows.length+' 項相符</div>'+rows.map(x=>'<button type="button" data-loot-add="'+esc(x.id)+'"><b>'+esc(x.lootName)+'</b><small>'+esc(x.cat)+(x.paidBase?' · 前往素材登記':x.professionMaterial?' · DM確認':'')+'</small></button>').join("");
}
function lootPicker(s){
 if(!lootEnabled(s))return "";
 return '<div class="sgl-loot" data-loot-picker><label>搜尋圖鑑物品<input type="search" data-loot-query placeholder="例如：草藥師工具" autocomplete="off" maxlength="100"></label><label>數量<input type="number" data-loot-qty value="1" min="1" max="500" step="1" inputmode="numeric"></label><div data-loot-results class="sgl-loot-results" aria-live="polite"><small>輸入名稱查找圖鑑物品。</small></div><small>點擊物品直接登記持有，不扣金幣、不自動穿戴或取得熟練。找不到的物品仍可自由備註。</small></div>';
}

function refresh(skipSave=false){
 if(typeof S==="undefined")return;
 if(S.step===7&&typeof renderFinal==="function")renderFinal();
 if(typeof renderPlayStatusTab==="function"&&document.getElementById("playStatusBody")?.offsetParent)renderPlayStatusTab();
 if(typeof update==="function")update();
 if(!skipSave&&typeof autoSave==="function")autoSave();
}
document.addEventListener("click",e=>{
 const b=e.target.closest?.("[data-sgl-equip],[data-sgl-unequip],[data-sgl-ride]");if(!b||typeof S==="undefined")return;
 e.preventDefault();
 const swapping=!!window.MagicItemImport5R?.equippedArmor(S)&&b.hasAttribute("data-sgl-equip")&&b.dataset.sglEquip.startsWith("a:")&&b.dataset.sglEquip!=="a:盾牌"||b.dataset.sglEquip==="a:盾牌"||b.dataset.sglUnequip==="a:盾牌";
 if(swapping&&typeof playSaveConflict5R==="function"&&playSaveConflict5R(newestPlaySave5R())){if(typeof warnPlaySaveConflict5R==="function")warnPlaySaveConflict5R();return}
 const before=swapping?JSON.parse(JSON.stringify(S.gear)):null;
 const ok=b.hasAttribute("data-sgl-equip")?equip(S,b.dataset.sglEquip):b.hasAttribute("data-sgl-unequip")?unequip(S,b.dataset.sglUnequip):ride(S,b.dataset.sglRide);
 if(ok&&swapping){if(typeof saveCurrent!=="function"||!saveCurrent(true)){S.gear=before;refresh(true);if(typeof toast==="function")toast("裝備存檔未完成，已恢復原本裝備");return}refresh(true)}
 else if(ok)refresh();else if(typeof toast==="function")toast("無法執行，請確認持有量與裝備狀態");
});
document.addEventListener("change",e=>{
 const b=e.target;if(typeof S==="undefined")return;
 const ok=b.matches?.("[data-sgl-name]")?rename(S,b.dataset.sglName,b.value):b.matches?.("[data-sgl-saddle]")?saddle(S,b.dataset.sglSaddle,b.value):null;
 if(ok===null)return;if(ok)refresh();else{if(typeof toast==="function")toast("鞍座持有數量不足");refresh()}
});
document.addEventListener("input",e=>{
 if(!e.target.matches?.("[data-loot-query]")||typeof S==="undefined"||typeof shopCatalog!=="function")return;
 const panel=e.target.closest("[data-loot-picker]"),results=panel?.querySelector("[data-loot-results]");
 if(results)results.innerHTML=lootResults(S,currentLootCatalog(S),e.target.value);
});
document.addEventListener("click",e=>{
 const custom=e.target.closest?.("[data-loot-custom]");
 if(custom){const box=custom.closest("[data-loot-picker]");if(!box||typeof S==="undefined"||!lootEnabled(S))return;
  const editor=document.getElementById("finalSheet")?.querySelector('.pr-inv-custom [data-inv-custom=""]');
  if(!editor)return;
  const details=editor.closest("details"),name=editor.querySelector('[data-inv-field="name"]'),qty=editor.querySelector('[data-inv-field="qty"]');
  if(!details||!name||!qty)return;
  details.open=true;name.value=(box.querySelector("[data-loot-query]")?.value||"").trim().slice(0,80);
  const n=Number(box.querySelector("[data-loot-qty]")?.value);if(Number.isSafeInteger(n)&&n>=1&&n<=500)qty.value=String(n);
  editor.scrollIntoView({block:"center"});name.focus({preventScroll:true});return;
 }
 const b=e.target.closest?.("[data-loot-add]"),panel=b?.closest("[data-loot-picker]");
 if(!panel||typeof S==="undefined"||!lootEnabled(S)||typeof shopCatalog!=="function")return;
 e.preventDefault();
 if(typeof localPlayRevision!=="undefined"&&localPlayRevision?.id===S.id&&typeof playSaveConflict5R==="function"&&typeof newestPlaySave5R==="function"&&playSaveConflict5R(newestPlaySave5R())){if(typeof warnPlaySaveConflict5R==="function")warnPlaySaveConflict5R();return;}
 const query=panel.querySelector("[data-loot-query]")?.value||"",raw=panel.querySelector("[data-loot-qty]")?.value||"";
 if(typeof houseP0Enabled==="function"&&houseP0Enabled()&&typeof houseP0CanRoll==="function"&&!houseP0CanRoll())return;
 const catalog=currentLootCatalog(S),item=lootRows(S,catalog).find(x=>x.id===b.dataset.lootAdd);
 if(item?.paidBase){
  if(typeof openCraftCatalog5R!=="function"||typeof craftCatalogPending5R==="undefined")return;
  craftCatalogPending5R={view:"materials",q:item.n,source:item.professionMode==="trial"?"trial":"official"};openCraftCatalog5R();return;
 }
 const n=Number(raw);
 if(!Number.isSafeInteger(n)||n<1||n>500){if(typeof toast==="function")toast("請輸入有效數量（1–500）");return;}
 const confirmedProfession=!!item?.professionMaterial&&confirm("確認 DM 已核可素材來源與價值，登記取得 "+item.n+" ×"+n+"？不扣金幣。");
 if(item?.professionMaterial&&!confirmedProfession)return;
 const result=acquireLoot(S,b.dataset.lootAdd,n,catalog,{confirmedProfession});
 if(!result.ok){if(typeof toast==="function")toast(result.message);return;}
 const prior=S.gear,priorUndo=S.play?.undo;
 S.gear=result.gear;if(S.play)delete S.play.undo;
 let saved=false;try{saved=typeof saveCurrent==="function"&&saveCurrent(true)}catch(_){}
 if(!saved){
  S.gear=prior;if(S.play&&priorUndo!==undefined)S.play.undo=priorUndo;
  if(typeof toast==="function")toast("存檔未完成，未登記物品");return;
 }
 if(typeof renderShop==="function")renderShop();
 refresh(true);
 const next=document.querySelector("[data-loot-picker]"),field=next?.querySelector("[data-loot-query]");
 if(field){field.value=query;next.querySelector("[data-loot-qty]").value=raw;next.querySelector("[data-loot-results]").innerHTML=lootResults(S,currentLootCatalog(S),query);field.focus({preventScroll:true});}
 if(typeof toast==="function")toast(result.message);
});

const st=document.createElement("style");
st.textContent=".sgl-owned,.sgl-mounts,.sgl-play{min-width:0}.sgl-info,.sgl-row small{font:14px/1.7 'PingFang TC','Noto Sans CJK TC','Microsoft JhengHei',sans-serif;color:#413329}.sgl-row{display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:1px solid var(--line-soft);padding:11px 0}.sgl-row>div:first-child{flex:1;min-width:0}.sgl-row small{display:block}.sgl-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.sgl-owned button,.sgl-controls button{padding:8px 12px;min-height:40px;border-radius:4px;border:1px solid var(--line);background:var(--red);color:#fff;cursor:pointer}.sgl-owned button:disabled{opacity:.45;cursor:default}.sgl-card{border:1px solid var(--line-soft);padding:10px 12px;margin:10px 0;min-width:0}.sgl-card summary{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;cursor:pointer}.sgl-card summary small{font-size:13px}.sgl-body{font:15.5px/1.8 'PingFang TC','Noto Sans CJK TC','Microsoft JhengHei',sans-serif;max-width:74ch;overflow-wrap:anywhere}.sgl-stats{display:flex;gap:8px;flex-wrap:wrap}.sgl-stats span{border:1px solid var(--line-soft);padding:4px 8px}.sgl-controls{display:flex;flex-wrap:wrap;gap:8px;align-items:end}.sgl-controls label{flex:1 1 160px;font-size:14px}.sgl-controls input,.sgl-controls select{display:block;width:100%;max-width:100%;min-height:42px;box-sizing:border-box;padding:7px;font:15px/1.5 'PingFang TC','Microsoft JhengHei',sans-serif}.sgl-play{margin-top:15px}.sgl-play h4,.sgl-mounts h4{font-size:16px}@media(max-width:520px){.sgl-row{display:block}.sgl-actions{margin-top:8px}.sgl-owned button,.sgl-controls button{min-height:44px}.sgl-card summary{display:block}.sgl-card summary small{display:block}}";
st.textContent+=".sgl-loot{display:grid;grid-template-columns:minmax(0,1fr) 90px;gap:7px;margin:10px 0;min-width:0}.sgl-loot label{min-width:0;font:14px/1.5 var(--sans)}.sgl-loot input{display:block;width:100%;min-height:44px;box-sizing:border-box}.sgl-loot-results,.sgl-loot>small{grid-column:1/-1;min-width:0}.sgl-loot-results{max-height:16rem;overflow-y:auto;display:grid;gap:4px}.sgl-loot-results button{min-height:44px;width:100%;display:flex;text-align:left;justify-content:space-between;align-items:center;gap:6px;overflow-wrap:anywhere}.sgl-loot-results button b{min-width:0}.sgl-loot-results button small{flex-shrink:0}@media(max-width:360px){.sgl-loot{grid-template-columns:minmax(0,1fr) 66px}.sgl-loot-results button{flex-wrap:wrap}}";
document.head.appendChild(st);
window.ShopGearLink5R=Object.freeze({mountNames,getCreature,weaponName,sync,onPurchase,onRefund,ride,rename,saddle,equip,unequip,renderGear,renderMounts,exportMounts,lootCatalog,lootRows,lootMatches,acquireLoot,lootPicker,lootResults});
})();