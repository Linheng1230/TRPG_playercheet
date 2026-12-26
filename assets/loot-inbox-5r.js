/* 戰利品快速記錄＋事後整理（2026-12-27）。
 * 設計：跑團當下只記名稱／數量／備註，不查目錄、不分類；
 * 記下的條目存在 gear.lootInbox（附加欄位，舊存檔沒有此欄位照常載入）。
 * 整理時才分流，全部沿用既有持有結構，不另建第二套物品系統：
 *  - 魔法物品圖鑑對上 -> MagicItemImport5R.add（同調只標示、不自動同調）
 *  - 一般裝備目錄對上 -> ShopGearLink5R.acquireLoot（purchases／材料／魔法物品既有路徑）
 *  - 都對不上 -> MagicItemImport5R.setCustom 自訂物品（種類：一般／魔法／財物）
 * 財物自訂物品可在背包區「變賣」，依估值換金幣入帳（處理在 magic-item-import 模組）。
 */
(function(){
"use strict";
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const text=(v,max)=>String(v??"").trim().slice(0,max);
const norm=v=>String(v??"").normalize("NFKC").trim().toLocaleLowerCase("zh-TW");
const RARITY_ZH={"common":"普通","uncommon":"非凡","rare":"稀有","very rare":"非常稀有","legendary":"傳奇","artifact":"神器"};

function normalize(raw){
 if(!Array.isArray(raw))return [];
 const seen=new Set(),out=[];
 for(const v of raw){
  if(!v||typeof v!=="object")continue;
  const name=text(v.name,80);if(!name)continue;
  const qty=Number(v.qty);if(!Number.isSafeInteger(qty)||qty<1||qty>500)continue;
  let id=typeof v.id==="string"&&v.id.startsWith("loot:")&&v.id.length<=60?v.id:"";
  if(!id||seen.has(id))id="loot:restored:"+out.length+":"+name.length;
  if(seen.has(id))continue;seen.add(id);
  out.push({id,name,qty,note:text(v.note,200)});
  if(out.length>=200)break;
 }
 return out;
}
const entries=s=>normalize(s?.gear?.lootInbox);
function store(s,list){if(s?.gear)s.gear.lootInbox=list}
function addEntry(s,raw){
 if(!s?.gear)return {ok:false,message:"找不到角色"};
 const name=text(raw?.name,80),qty=Number(raw?.qty??1);
 if(!name)return {ok:false,message:"請先輸入物品名稱"};
 if(!Number.isSafeInteger(qty)||qty<1||qty>500)return {ok:false,message:"數量請輸入 1–500"};
 const list=entries(s);
 if(list.length>=200)return {ok:false,message:"待整理戰利品已達 200 項，請先整理"};
 let n=1,id;do{id="loot:"+Date.now().toString(36)+":"+n++}while(list.some(x=>x.id===id));
 list.push({id,name,qty,note:text(raw?.note,200)});
 store(s,list);
 return {ok:true,message:"已記下："+name+" ×"+qty};
}
function setQty(s,id,qty){
 const list=entries(s),row=list.find(x=>x.id===id);
 if(!row)return {ok:false,message:"找不到這項戰利品"};
 if(!Number.isSafeInteger(qty)||qty<1||qty>500)return {ok:false,message:"數量請輸入 1–500"};
 row.qty=qty;store(s,list);return {ok:true,message:"數量已更新"};
}
function removeEntry(s,id){
 const list=entries(s);
 if(!list.some(x=>x.id===id))return {ok:false,message:"找不到這項戰利品"};
 store(s,list.filter(x=>x.id!==id));return {ok:true,message:"已刪除"};
}
/* ---- 整理建議：先比對既有目錄，玩家確認才套用 ---- */
function magicSuggestion(s,entry){
 const cat=window.ZIZI_5R_MAGIC_ITEMS||[],zhMap=window.ZIZI_5R_MAGIC_ITEMS_ZH||{};
 const q=norm(entry?.name);if(!q)return null;
 let best=null,bestScore=0;
 for(const x of cat){
  const names=[zhMap[x.id]?.nameZh,x.name].filter(Boolean);
  let score=0;
  for(const n of names){const v=norm(n);if(v===q)score=3;else if(v.startsWith(q)||q.startsWith(v))score=Math.max(score,2);else if(v.includes(q)||q.includes(v))score=Math.max(score,1)}
  if(score>bestScore){bestScore=score;best=x;if(score===3)break}
 }
 return bestScore?{item:best,nameZh:zhMap[best.id]?.nameZh||best.name}:null;
}
function gearCatalog(s){
 if(typeof shopCatalog!=="function"||!window.ShopGearLink5R?.lootCatalog)return null;
 try{return window.ShopGearLink5R.lootCatalog(s,shopCatalog(),typeof pb==="function"?pb():null)}catch(_){return null}
}
function gearSuggestions(s,entry){
 const api=window.ShopGearLink5R;if(!api?.lootMatches)return [];
 const catalog=gearCatalog(s);if(!catalog)return [];
 let rows=[];
 try{rows=api.lootMatches(s,catalog,entry?.name)||[]}catch(_){return []}
 const q=norm(entry?.name);
 return rows
  .filter(x=>!x.professionMaterial&&!x.paidBase&&x.marketKind!=="magic")
  .sort((a,b)=>Number(norm(b.lootName)===q)-Number(norm(a.lootName)===q))
  .slice(0,3);
}
function suggestions(s,entry){return {magic:magicSuggestion(s,entry),gear:gearSuggestions(s,entry)}}
/* ---- 整理動作（直接改 S；存檔與失敗還原由 commit 包裝） ---- */
function organizeMagic(s,entryId){
 const list=entries(s),entry=list.find(x=>x.id===entryId);
 if(!entry)return {ok:false,message:"找不到這項戰利品"};
 const sug=magicSuggestion(s,entry);
 if(!sug)return {ok:false,message:"圖鑑裡找不到對應的魔法物品"};
 const api=window.MagicItemImport5R;if(!api?.add)return {ok:false,message:"魔法物品功能尚未載入"};
 let applied=0,lastMessage="";
 for(let i=0;i<entry.qty;i++){const r=api.add(s,sug.item.id);if(r?.ok)applied++;else{lastMessage=r?.message||"";break}}
 if(!applied)return {ok:false,message:lastMessage||"無法套用此魔法物品"};
 if(applied<entry.qty){entry.qty-=applied;store(s,list);return {ok:true,message:"已套用 "+applied+" 件，其餘 "+entry.qty+" 件留在待整理"}}
 store(s,list.filter(x=>x.id!==entryId));
 return {ok:true,message:"已整理為魔法物品："+sug.nameZh+(sug.item.attunement?"（需要同調，尚未同調）":"")};
}
function organizeGear(s,entryId,rowId){
 const list=entries(s),entry=list.find(x=>x.id===entryId);
 if(!entry)return {ok:false,message:"找不到這項戰利品"};
 const api=window.ShopGearLink5R;if(!api?.acquireLoot)return {ok:false,message:"裝備目錄功能尚未載入"};
 const catalog=gearCatalog(s);if(!catalog)return {ok:false,message:"裝備目錄尚未載入"};
 const row=gearSuggestions(s,entry).find(x=>x.id===rowId);
 if(!row)return {ok:false,message:"建議已變更，請重新整理"};
 const result=api.acquireLoot(s,rowId,entry.qty,catalog);
 if(!result?.ok)return {ok:false,message:result?.message||"無法套用此裝備"};
 s.gear=result.gear;
 const after=entries(s).filter(x=>x.id!==entryId);store(s,after);
 return {ok:true,message:"已整理為一般裝備："+row.lootName+" ×"+entry.qty};
}
function organizeCustom(s,entryId,fields){
 const list=entries(s),entry=list.find(x=>x.id===entryId);
 if(!entry)return {ok:false,message:"找不到這項戰利品"};
 const api=window.MagicItemImport5R;if(!api?.setCustom)return {ok:false,message:"自訂物品功能尚未載入"};
 const result=api.setCustom(s,"",{
  name:fields?.name||entry.name,
  qty:entry.qty,
  weightLb:fields?.weightLb??"",
  container:"",
  notes:fields?.notes??entry.note,
  kind:fields?.kind||"gear",
  rarity:fields?.rarity||"",
  attunement:fields?.attunement===true,
  valueGp:fields?.valueGp??""
 });
 if(!result?.ok)return result;
 store(s,entries(s).filter(x=>x.id!==entryId));
 return {ok:true,message:"已整理為自訂物品："+(fields?.name||entry.name)};
}
/* ---- 畫面 ---- */
function captureHTML(){
 return '<div class="loot-capture">'
 +'<label>名稱<input type="text" data-loot-name maxlength="80" placeholder="撿到的東西，先記下來" autocomplete="off"></label>'
 +'<label>數量<input type="number" data-loot-qty value="1" min="1" max="500" step="1" inputmode="numeric"></label>'
 +'<label>備註<input type="text" data-loot-note maxlength="200" placeholder="可留空" autocomplete="off"></label>'
 +'<button type="button" data-loot-capture>記下</button></div>';
}
function suggestionHTML(s,entry){
 const sug=suggestions(s,entry);let h="";
 if(sug.magic){
  const x=sug.magic.item;
  h+='<div class="loot-sug"><span>看起來是魔法物品：<b>'+esc(sug.magic.nameZh)+'｜'+esc(x.name)+'</b>（'+esc(RARITY_ZH[x.rarity]||x.rarity||"")+(x.attunement?" · 需要同調":"")+'）</span><button type="button" data-loot-org-magic>套用魔法物品</button></div>';
 }
 for(const row of sug.gear){
  h+='<div class="loot-sug"><span>看起來是一般裝備：<b>'+esc(row.lootName)+'</b>（'+esc(row.cat||"")+'）</span><button type="button" data-loot-org-gear="'+esc(row.id)+'">套用一般裝備</button></div>';
 }
 if(!sug.magic&&!sug.gear.length)h+='<div class="loot-sug"><span>圖鑑裡找不到對應物品，可以用下面的自訂整理。</span></div>';
 return h;
}
function customFormHTML(entry){
 return '<details class="loot-custom"><summary>自訂整理</summary><div data-loot-custom-form>'
 +'<label>名稱<input type="text" data-loot-cf="name" maxlength="80" value="'+esc(entry.name)+'"></label>'
 +'<label>種類<select data-loot-cf="kind"><option value="gear">一般物品</option><option value="magic">魔法物品</option><option value="treasure">財物</option></select></label>'
 +'<label>稀有度（魔法物品）<select data-loot-cf="rarity"><option value="">未定</option>'+Object.entries(RARITY_ZH).map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join("")+'</select></label>'
 +'<label class="loot-check"><input type="checkbox" data-loot-cf="attunement"> 需要同調（魔法物品）</label>'
 +'<label>單件重量（磅，可留空）<input type="number" data-loot-cf="weightLb" min="0" max="100000" step="any"></label>'
 +'<label>估值（金幣／件，財物）<input type="number" data-loot-cf="valueGp" min="0" max="1000000000" step="1"></label>'
 +'<label>效果／備註<input type="text" data-loot-cf="notes" maxlength="500" value="'+esc(entry.note||"")+'"></label>'
 +'<button type="button" data-loot-org-custom>完成整理</button></div></details>';
}
function inboxHTML(s){
 const list=entries(s);
 if(!list.length)return '<p class="loot-empty">還沒有待整理的戰利品。打到的東西先記下來，休息時再慢慢整理。</p>';
 return '<div class="loot-list"><p class="loot-count">待整理 '+list.length+' 項</p>'+list.map(entry=>
  '<div class="loot-row" data-loot-row="'+esc(entry.id)+'"><div class="loot-row-main"><b>'+esc(entry.name)+'</b> ×'+entry.qty+(entry.note?' <small>'+esc(entry.note)+'</small>':"")
  +'</div><div class="loot-row-actions"><button type="button" data-loot-dec aria-label="減少數量">−</button><button type="button" data-loot-inc aria-label="增加數量">＋</button><button type="button" data-loot-del>刪除</button></div>'
  +suggestionHTML(s,entry)+customFormHTML(entry)+'</div>').join("")+'</div>';
}
function sheetHTML(s){
 if(!s?.cls||!s?.gear)return "";
 return '<div class="play-box" data-loot-box><div class="pt">戰利品快速記錄</div><p>先記下來就好，不用查圖鑑；之後在這裡逐項整理成正式物品。</p><div data-loot-inbox>'+captureHTML()+inboxHTML(s)+'</div></div>';
}
function playHTML(s){
 if(!s?.cls||!s?.gear)return "";
 return '<section class="ps-section" id="psLoot"><h3>戰利品</h3><div data-loot-inbox>'+captureHTML()+inboxHTML(s)+'</div></section>';
}
/* ---- 存檔包裝：失敗就還原，不留半套狀態 ---- */
function refreshViews(){
 if(typeof S==="undefined")return;
 if(S.step===7&&typeof renderFinal==="function")renderFinal();
 if(typeof renderPlayStatusTab==="function"&&document.getElementById("playStatusBody")?.offsetParent)renderPlayStatusTab();
 if(typeof update==="function")update();
}
function commit(mutate,{refocus=false}={}){
 if(typeof S==="undefined"||!S?.gear)return;
 if(typeof localPlayRevision!=="undefined"&&localPlayRevision?.id===S.id&&typeof playSaveConflict5R==="function"&&typeof newestPlaySave5R==="function"&&playSaveConflict5R(newestPlaySave5R())){if(typeof warnPlaySaveConflict5R==="function")warnPlaySaveConflict5R();return}
 const before=JSON.stringify(S.gear);
 const result=mutate();
 if(result&&result.ok===false){if(typeof toast==="function")toast(result.message);return}
 let saved=false;try{saved=typeof saveCurrent==="function"&&saveCurrent(true)}catch(_){}
 if(!saved){try{S.gear=JSON.parse(before)}catch(_){}refreshViews();if(typeof toast==="function")toast("存檔未完成，已恢復原本狀態");return}
 const inPlay=!!document.querySelector("#playStatusBody [data-loot-inbox]");
 refreshViews();
 if(result?.message&&typeof toast==="function")toast(result.message);
 if(refocus){const field=document.querySelector((inPlay?"#playStatusBody ":"#finalSheet ")+"[data-loot-name]");if(field)field.focus({preventScroll:true})}
}
document.addEventListener("click",e=>{
 const box=e.target.closest?.("[data-loot-inbox]");if(!box||typeof S==="undefined")return;
 const capture=e.target.closest?.("[data-loot-capture]");
 if(capture){
  e.preventDefault();
  const name=box.querySelector("[data-loot-name]")?.value||"",qty=Number(box.querySelector("[data-loot-qty]")?.value||"1"),note=box.querySelector("[data-loot-note]")?.value||"";
  commit(()=>addEntry(S,{name,qty,note}),{refocus:true});return;
 }
 const row=e.target.closest?.("[data-loot-row]");if(!row)return;
 const id=row.dataset.lootRow;
 if(e.target.closest?.("[data-loot-inc]")){e.preventDefault();const cur=entries(S).find(x=>x.id===id);if(cur)commit(()=>setQty(S,id,cur.qty+1));return}
 if(e.target.closest?.("[data-loot-dec]")){e.preventDefault();const cur=entries(S).find(x=>x.id===id);if(cur&&cur.qty>1)commit(()=>setQty(S,id,cur.qty-1));return}
 if(e.target.closest?.("[data-loot-del]")){e.preventDefault();commit(()=>removeEntry(S,id));return}
 if(e.target.closest?.("[data-loot-org-magic]")){e.preventDefault();commit(()=>organizeMagic(S,id));return}
 const gearBtn=e.target.closest?.("[data-loot-org-gear]");
 if(gearBtn){e.preventDefault();commit(()=>organizeGear(S,id,gearBtn.dataset.lootOrgGear));return}
 if(e.target.closest?.("[data-loot-org-custom]")){
  e.preventDefault();
  const form=row.querySelector("[data-loot-custom-form]");if(!form)return;
  const get=k=>form.querySelector('[data-loot-cf="'+k+'"]');
  commit(()=>organizeCustom(S,id,{name:get("name")?.value||"",kind:get("kind")?.value||"gear",rarity:get("rarity")?.value||"",attunement:get("attunement")?.checked===true,weightLb:get("weightLb")?.value??"",valueGp:get("valueGp")?.value??"",notes:get("notes")?.value??""}));
  return;
 }
});
document.addEventListener("keydown",e=>{
 if(e.key!=="Enter")return;
 const box=e.target.closest?.("[data-loot-inbox]");if(!box)return;
 if(!e.target.matches?.("[data-loot-name],[data-loot-qty],[data-loot-note]"))return;
 e.preventDefault();box.querySelector("[data-loot-capture]")?.click();
});
const css=".loot-capture{display:grid;grid-template-columns:minmax(0,1fr) 76px minmax(0,1fr) auto;gap:7px;align-items:end;margin:8px 0;min-width:0}.loot-capture label{font-size:13px;min-width:0}.loot-capture input{display:block;width:100%;min-width:0;box-sizing:border-box;min-height:42px;padding:6px}.loot-capture button{min-height:42px;padding:8px 14px;cursor:pointer}.loot-count{font-weight:700;margin:10px 0 4px}.loot-empty{color:var(--muted);font-size:14px}.loot-row{border-top:1px solid var(--line-soft);padding:9px 0;min-width:0}.loot-row-main{overflow-wrap:anywhere}.loot-row-main small{color:var(--muted)}.loot-row-actions{display:flex;gap:6px;margin:6px 0}.loot-row-actions button{min-height:38px;padding:5px 12px;cursor:pointer}.loot-sug{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;border:1px solid var(--line-soft);border-radius:5px;padding:7px 9px;margin:6px 0;font-size:14px}.loot-sug button{min-height:38px;padding:5px 10px;cursor:pointer}.loot-custom{margin:6px 0}.loot-custom summary{cursor:pointer;font-size:14px}.loot-custom [data-loot-custom-form]{display:grid;gap:7px;margin-top:7px}.loot-custom label{font-size:13px;display:block}.loot-custom input:not([type=checkbox]),.loot-custom select{display:block;width:100%;min-width:0;box-sizing:border-box;min-height:40px;padding:6px}.loot-custom .loot-check{display:flex;align-items:center;gap:6px;font-size:14px}.loot-custom button{min-height:40px;padding:6px 12px;cursor:pointer;justify-self:start}@media(max-width:560px){.loot-capture{grid-template-columns:minmax(0,1fr) 66px}.loot-capture button{grid-column:1/-1}}";
const style=document.createElement("style");style.textContent=css;document.head.appendChild(style);
window.LootInbox5R=Object.freeze({normalize,entries,addEntry,setQty,removeEntry,suggestions,organizeMagic,organizeGear,organizeCustom,sheetHTML,playHTML});
})();
