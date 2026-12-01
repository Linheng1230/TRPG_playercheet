(function(){
"use strict";
const armorTypes=new Set(["HA","LA","MA","S"]),kind=x=>x.type==="M"?"weapon":armorTypes.has(x.type)?"armor":"equipment",titles={weapon:"武器",armor:"護甲",equipment:"裝備"};
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const catalog=()=>window.ZIZI_5R_MAGIC_ITEMS||[],zh=x=>window.ZIZI_5R_MAGIC_ITEMS_ZH?.[x.id]||{},name=x=>(zh(x).nameZh||x.name)+"｜"+x.name;
function normalize(list){
 const map=new Map();if(!Array.isArray(list))return [];
 list.slice(0,1000).forEach(v=>{if(typeof v?.id!=="string"||!v.id.trim())return;const n=Number(v.qty);if(!Number.isFinite(n))return;const qty=Math.max(0,Math.min(99,Math.trunc(n)));if(qty)map.set(v.id,Math.min(99,(map.get(v.id)||0)+qty))});
 return [...map].map(([id,qty])=>({id,qty}));
}
const owned=s=>normalize(s?.gear?.magicItems);
function attuneLimit(s){
 if(s?.ruleset==="2024"&&s.cls?.n==="遊蕩者"&&Number(s.level)>=13&&typeof PROG_2024!=="undefined"&&PROG_2024[s.cls.n]?.subs?.[s.sub]?.n==="盜賊")return 4;
 return 3;
}
function attuned(s){
 const raw=Array.isArray(s?.gear?.magicAttuned)?s.gear.magicAttuned:[];
 const valid=new Set(owned(s).map(v=>v.id));
 const needed=new Set(catalog().filter(x=>!!x.attunement).map(x=>x.id));
 const clean=[...new Set(raw.filter(id=>typeof id==="string"&&valid.has(id)&&needed.has(id)))];
 return clean;
}
function setAttuned(s,id,on){
 if(!s?.gear)return {ok:false,message:"找不到角色"};
 const x=catalog().find(v=>v.id===id),current=attuned(s);
 if(!x?.attunement||!owned(s).some(v=>v.id===id))return {ok:false,message:"只有持有且需要同調的魔法物品才能同調"};
 if(on){
  if(current.includes(id))return {ok:true,message:"此物品已同調"};
  if(current.length>=attuneLimit(s))return {ok:false,message:"最多同調 "+attuneLimit(s)+" 件魔法物品，請先解除其他同調"};
  current.push(id);
 }else{
  if(!current.includes(id))return {ok:true,message:"此物品尚未同調"};
  current.splice(current.indexOf(id),1);
 }
 s.gear.magicAttuned=current;
 return {ok:true,message:on?"已標記同調；請依規則完成短休與 DM 裁定":"已標記解除同調；請依規則確認解除條件"};
}
function rows(s){const items=new Map(catalog().map(x=>[x.id,x]));return owned(s).map(e=>{const x=items.get(e.id);return x?{id:e.id,qty:e.qty,x,group:kind(x)}:null}).filter(Boolean)}
const bagId="bag-of-holding|xdmg",cloakId="cloak-of-protection|xdmg";
const miscAcSignature=s=>JSON.stringify([Number(s?.gear?.miscAC)||0,String(s?.gear?.miscLabel||"").trim()]);
const miscCloakDuplicate=s=>Number(s?.gear?.miscAC)!==0&&/防護[斗鬥]篷|cloak of protection/i.test(String(s?.gear?.miscLabel||""));
const text=(v,max)=>String(v??"").trim().slice(0,max);
const numeric=v=>v!==null&&v!==undefined&&String(v).trim()!==""&&Number.isFinite(Number(v));
const weight=v=>numeric(v)&&Number(v)>=0&&Number(v)<=100000?Number(v):null;
function detailMap(s){const m=s?.gear?.magicItemDetails;return m&&typeof m==="object"&&!Array.isArray(m)?m:{}}
function projectCopy(x,id,index,list){
 const raw=Array.isArray(list)?list[index]||{}:{};
 const max=Number.isSafeInteger(x.charges)&&x.charges>0?x.charges:null;
 const current=max!==null&&numeric(raw.charges)&&Number.isInteger(Number(raw.charges))&&Number(raw.charges)>=0&&Number(raw.charges)<=max?Number(raw.charges):null;
 return {index,weightLb:id===bagId?5:weight(raw.weightLb),fixedWeight:id===bagId,container:text(raw.container,80),notes:text(raw.notes,500),worn:raw.worn===true,miscACReview:typeof raw.miscACReview==="string"?raw.miscACReview:"",charges:current,maxCharges:max};
}
function copyDetails(s,id,index){
 const entry=owned(s).find(v=>v.id===id),x=catalog().find(v=>v.id===id);
 if(!entry||!x||!Number.isInteger(index)||index<0||index>=entry.qty)return null;
 const m=detailMap(s);return projectCopy(x,id,index,Object.hasOwn(m,id)?m[id]:null);
}
function copyRecords(s,x,qty){
 const m=detailMap(s),list=Object.hasOwn(m,x.id)?m[x.id]:null;
 return Array.from({length:qty},(_,i)=>projectCopy(x,x.id,i,list));
}
function setCopyDetails(s,id,index,raw){
 const prev=copyDetails(s,id,index);if(!prev)return {ok:false,message:"找不到此物品副本"};
 const w=raw.weightLb,charges=raw.charges;
 if(!prev.fixedWeight&&w!=null&&String(w).trim()!==""&&weight(w)===null)return {ok:false,message:"重量須為非負有效磅數"};
 if(prev.maxCharges!==null&&charges!=null&&String(charges).trim()!==""&&(!numeric(charges)||!Number.isInteger(Number(charges))||Number(charges)<0||Number(charges)>prev.maxCharges))return {ok:false,message:"充能必須是 0 至 "+prev.maxCharges+" 的整數"};
 const m=detailMap(s),old=Object.hasOwn(m,id)&&Array.isArray(m[id])?m[id].slice():[];
 old[index]={...old[index],weightLb:prev.fixedWeight?5:weight(w),container:text(raw.container,80),notes:text(raw.notes,500),worn:raw.worn===true,miscACReview:id===cloakId&&raw.reviewMiscAC===true&&!miscCloakDuplicate(s)?miscAcSignature(s):"",charges:prev.maxCharges!==null&&numeric(charges)?Number(charges):null};
 s.gear.magicItemDetails={...m,[id]:old};
 return {ok:true,message:"已更新此物品的獨立紀錄"};
}
// Explicit bookkeeping only: never roll, refill on rest, or destroy an item automatically.
function adjustCharges(s,id,index,delta){
 const d=copyDetails(s,id,index);
 if(!d||d.maxCharges===null||d.charges===null||!Number.isInteger(delta)||!delta)return {ok:false,message:"請先設定此副本的目前充能"};
 const n=d.charges+delta;if(n<0||n>d.maxCharges)return {ok:false,message:"充能不得低於 0 或超過上限"};
 const m=detailMap(s),list=Array.isArray(m[id])?m[id].slice():[];
 list[index]={...list[index],charges:n};s.gear.magicItemDetails={...m,[id]:list};
 return {ok:true,message:"充能："+n+" / "+d.maxCharges};
}
function playChargeHTML(s){
 const a=rows(s).filter(r=>Number.isSafeInteger(r.x.charges)&&r.x.charges>0);
 if(!a.length)return "";
 return '<div class="play-box" data-magic-play-charges><div class="pt">魔法物品充能</div><p>各副本獨立記錄。請依物品規則與 DM 判定手動調整；短休、長休不會自動補充。</p>'+a.map(r=>'<details class="pr-magic-owned" data-magic-charge-group="'+esc(r.id)+'"><summary>'+esc(name(r.x))+' ×'+r.qty+'</summary>'+copyRecords(s,r.x,r.qty).map(d=>'<div class="ps-line" data-charge-id="'+esc(r.id)+'" data-charge-copy="'+d.index+'"><span>第 '+(d.index+1)+' 件：'+(d.charges===null?'未知（請先設定）':d.charges+' / '+d.maxCharges)+'</span><button type="button" data-magic-charge-delta="-1"'+(d.charges===null||d.charges===0?' disabled':'')+'>−1</button><button type="button" data-magic-charge-delta="1"'+(d.charges===null||d.charges===d.maxCharges?' disabled':'')+'>＋1</button></div>').join("")+fullRule(r.x)+'</details>').join("")+'<button type="button" data-magic-charge-editor>至角色卡設定個別充能</button></div>';
}
// Verified XDMG Cloak of Protection: +1 AC and saves while worn, attunement required.
function protectionModifiers(s){
 const none={active:false,ac:0,saves:0,reason:"",source:cloakId};
 if(s?.ruleset!=="2024"||!attuned(s).includes(cloakId))return none;
 const entry=owned(s).find(x=>x.id===cloakId);
 if(entry?.qty!==1)return {...none,reason:"同名斗篷有多件，尚未確認同一副本的穿戴與同調；不自動加值"};
 const d=copyDetails(s,cloakId,0);
 if(!d?.worn)return none;
 const manual=Number(s.gear.miscAC)||0;
 if(manual&&miscCloakDuplicate(s))return {active:true,ac:0,saves:1,reason:"其他AC加值已標記防護斗篷，不重複加值",source:cloakId};
 if(manual&&d.miscACReview!==miscAcSignature(s))return {active:true,ac:0,saves:1,reason:"其他AC加值未確認是否包含防護斗篷；請檢查個別紀錄，避免重複計算",source:cloakId};
 return {active:true,ac:1,saves:1,reason:"穿戴且同調：AC、所有豁免+1",source:cloakId};
}
function customRows(s){
 const raw=Array.isArray(s?.gear?.customInventory)?s.gear.customInventory:[],seen=new Set();
 return raw.filter(x=>x&&typeof x.id==="string"&&x.id.startsWith("custom:")&&!seen.has(x.id)&&text(x.name,80)&&Number.isSafeInteger(x.qty)&&x.qty>=1&&x.qty<=9999&&(seen.add(x.id),true))
  .map(x=>({id:x.id,name:text(x.name,80),qty:x.qty,weightLb:weight(x.weightLb),container:text(x.container,80),notes:text(x.notes,500)}));
}
function setCustom(s,id,raw){
 if(!s?.gear)return {ok:false,message:"找不到角色"};
 const name=text(raw.name,80),qty=Number(raw.qty),w=raw.weightLb;
 if(!name||!Number.isSafeInteger(qty)||qty<1||qty>9999||w!=null&&String(w).trim()!==""&&weight(w)===null)return {ok:false,message:"請填寫名稱、正整數數量及有效重量（可留空）"};
 const list=customRows(s),at=id?list.findIndex(x=>x.id===id):-1;
 if(id&&at<0)return {ok:false,message:"找不到此自訂物品"};
 if(!id){if(list.length>=500)return {ok:false,message:"自訂物品已達 500 筆"};let n=1;do{id="custom:"+Date.now().toString(36)+":"+n++}while(list.some(x=>x.id===id))}
 const row={id,name,qty,weightLb:weight(w),container:text(raw.container,80),notes:text(raw.notes,500)};
 if(at<0)list.push(row);else list[at]=row;
 s.gear.customInventory=list;return {ok:true,message:"已儲存自訂物品"};
}
function removeCustom(s,id){
 const list=customRows(s);if(!list.some(x=>x.id===id))return false;
 s.gear.customInventory=list.filter(x=>x.id!==id);return true;
}
function weightSummary(s){
 let knownLb=0,unknownQty=0;
 const byId=new Map(catalog().map(x=>[x.id,x]));
 for(const e of owned(s)){const x=byId.get(e.id);if(!x){unknownQty+=e.qty;continue}for(const d of copyRecords(s,x,e.qty)){if(d.weightLb==null)unknownQty++;else knownLb+=d.weightLb}}
 for(const e of customRows(s)){if(e.weightLb===null)unknownQty+=e.qty;else knownLb+=e.qty*e.weightLb}
 return {knownLb,unknownQty,complete:unknownQty===0};
}
function inventoryReadable(s){const w=weightSummary(s);return {自訂物品:customRows(s),已知重量磅:w.knownLb,重量未知件數:w.unknownQty,範圍:"魔法物品與自訂物品；不代表完整負重，不套用容器效果"}}
function add(s,id){
 if(!s?.cls||!s?.gear)return {ok:false,message:"請先選擇角色職業，再導入魔法物品"};
 const x=catalog().find(v=>v.id===id);if(!x)return {ok:false,message:"查無此魔法物品"};
 const list=owned(s),entry=list.find(v=>v.id===id);
 if(entry){if(entry.qty>=99)return {ok:false,message:"同種物品最多紀錄 99 件"};entry.qty++}else list.push({id,qty:1});
 s.gear.magicItems=list;return {ok:true,message:"已導入"+titles[kind(x)]+"欄："+(zh(x).nameZh||x.name)};
}
function remove(s,id){if(!s?.gear)return false;const list=owned(s),row=list.find(x=>x.id===id);if(!row)return false;row.qty--;s.gear.magicItems=list.filter(x=>x.qty>0);const m=detailMap(s);if(Object.hasOwn(m,id)){const next={...m};if(row.qty===0)delete next[id];else if(Array.isArray(next[id]))next[id]=next[id].slice(0,row.qty);s.gear.magicItemDetails=next}s.gear.magicAttuned=attuned(s);return true}
function actionHTML(s,x){const q=owned(s).find(e=>e.id===x.id)?.qty||0;return '<button type="button" class="pr-magic-add" data-magic-add="'+esc(x.id)+'">＋ 導入'+titles[kind(x)]+'欄</button><span class="pr-magic-count" data-magic-count="'+esc(x.id)+'">'+(q?"已持有 ×"+q:"尚未持有")+'</span>'}
function fullRule(x){const a=zh(x).sectionsZh||[];return a.length?a.map(v=>'<div class="pr-rule">'+(v.h?'<b>'+esc(v.h)+'</b> ':'')+'<span>'+esc(v.t||"")+'</span></div>').join(""):'<p>此項暫無繁中規則說明；請核對 2024 地下城主指南。</p>'}
function field(label,key,value,attrs=""){return '<label class="pr-inv-field">'+label+'<input data-inv-field="'+key+'" value="'+esc(value??"")+'" '+attrs+'></label>'}
function copyEditor(s,r){
 const m=detailMap(s),d=projectCopy(r.x,r.id,0,Object.hasOwn(m,r.id)?m[r.id]:null);
 const options=Array.from({length:r.qty},(_,i)=>'<option value="'+i+'">第 '+(i+1)+' 件</option>').join("");
 return '<details class="pr-inv-copy"><summary>個別穿戴、重量與充能紀錄</summary><div data-magic-copy-editor="'+esc(r.id)+'"><label class="pr-inv-field">選擇副本<select data-magic-copy-choice>'+options+'</select></label>'+field("重量（磅，未知可留空）","weightLb",d.weightLb,'type="number" min="0" max="100000" step="any"'+(d.fixedWeight?' readonly':""))+
 (d.fixedWeight?'<p>次元袋本身固定重 5 磅，容量上限 500 磅且 64 立方呎；下列容器標記不會自動計算內容物、容量或負重。</p>':"")+
 field("收納位置／容器標記","container",d.container,'maxlength="80"')+field("備註","notes",d.notes,'maxlength="500"')+'<label class="pr-inv-field"><span><input data-inv-field="worn" type="checkbox"'+(d.worn?' checked':"")+'> 標記穿戴／持用（獨立於同調）</span></label>'+
 (r.id===cloakId?'<p>防護斗篷：穿戴且同調時 AC 與所有豁免 +1。</p>'+(Number(s.gear.miscAC)||0?'<label class="pr-inv-field"><span><input data-inv-field="reviewMiscAC" type="checkbox"'+(d.miscACReview===miscAcSignature(s)&&!miscCloakDuplicate(s)?' checked':"")+(miscCloakDuplicate(s)?' disabled':"")+'> 我確認其他 AC 加值不包含這件防護斗篷</span></label>':""):"")+
 (d.maxCharges!==null?field("目前充能（上限 "+d.maxCharges+"；未知可留空）","charges",d.charges,'type="number" min="0" max="'+d.maxCharges+'" step="1"')+'<p>依此物品規則記錄消耗及恢復；不會自動補滿。</p>':"")+'<button type="button" class="pr-magic-attune" data-inv-save-copy>儲存此副本</button></div></details>';
}
function customEditor(r={}){
 return '<div data-inv-custom="'+esc(r.id||"")+'">'+field("名稱","name",r.name,'maxlength="80"')+field("數量","qty",r.qty??1,'type="number" min="1" max="9999" step="1"')+
 field("單件重量（磅，未知可留空）","weightLb",r.weightLb,'type="number" min="0" max="100000" step="any"')+field("收納位置／容器標記","container",r.container,'maxlength="80"')+field("備註／DM 自訂效果","notes",r.notes,'maxlength="500"')+
 '<button type="button" class="pr-magic-attune" data-inv-save-custom>'+(r.id?"儲存修改":"新增自訂物品")+'</button>'+(r.id?' <button type="button" class="pr-magic-remove" data-inv-remove-custom>移除</button>':"")+'</div>';
}
function customHTML(s){
 const rows=customRows(s),summary=weightSummary(s);
 return '<section class="pr-inv-custom"><div class="pt">背包／自訂物品</div><p>魔法與自訂物品已知重量：'+Number(summary.knownLb.toFixed(3))+' 磅'+(summary.unknownQty?'；'+summary.unknownQty+' 件重量未知':'')+'。不含其他裝備與財物，不是完整負重。</p><p>容器欄目前僅作收納標記，自訂效果由 DM 判定，不會自動加入戰鬥數值。</p>'+
 rows.map(r=>'<details><summary>'+esc(r.name)+' ×'+r.qty+(r.weightLb===null?' · 重量未知':' · '+r.weightLb+' 磅／件')+'</summary>'+customEditor(r)+'</details>').join("")+
 '<details><summary>＋ 新增自訂物品</summary>'+customEditor()+'</details></section>';
}
function render(s,group){
 if(group!=="weapon")return "";
 const all=rows(s),current=attuned(s),limit=attuneLimit(s);if(s?.ruleset==="2014"&&!all.length&&!customRows(s).length)return "";
 const header='<div class="play-box" data-magic-inventory><div class="pt">魔法物品與同調管理</div><p>同調 '+current.length+' / '+limit+' 件'+(current.length>limit?' · 已超過上限，請先解除同調':'')+'</p><p>請由魔法物品圖鑑導入戰利品，或由商店購買；同調不等於穿戴。</p><button type="button" class="pr-magic-attune" data-magic-open-reference>查詢／新增魔法物品</button>';
 if(!all.length)return header+'<p>尚未持有魔法物品。</p>'+customHTML(s)+'</div>';
 const a=all.slice().sort((a,b)=>Number(current.includes(b.id))-Number(current.includes(a.id))||Number(!!b.x.attunement)-Number(!!a.x.attunement));
 const labels={weapon:"魔法武器",armor:"魔法護甲與盾牌",equipment:"魔法裝備／消耗品"};
 return header+'<p>持有合計 '+a.reduce((n,r)=>n+r.qty,0)+' 件</p>'+Object.keys(labels).map(k=>{const items=a.filter(r=>r.group===k);return items.length?'<div class="pr-magic-box"><div class="pt">'+labels[k]+'</div>'+items.map(r=>{
  const x=r.x,on=current.includes(r.id),attuneBtn=x.attunement?'<p class="pr-attune-status">同調狀態：<b>'+(on?"已同調":"未同調")+'</b>（'+current.length+'/'+limit+'） <button type="button" class="pr-magic-attune" data-magic-attune="'+esc(r.id)+'">'+(on?"解除同調":"標記同調")+'</button></p>':"",n=[x.bonusWeapon?"武器加值："+x.bonusWeapon:"",x.bonusAc!=null?"護甲加值："+x.bonusAc:"",x.charges!=null?"充能數："+x.charges:""].filter(Boolean).join(" · ");
  return '<details class="pr-magic-owned" data-magic-owned-id="'+esc(r.id)+'"><summary><b>'+esc(name(x))+'</b><span>×'+r.qty+' · '+esc(x.rarity)+" · "+titles[r.group]+(x.attunement?(on?" · 已同調":" · 待同調"):" · 無須同調")+'</span></summary><div class="pr-magic-detail"><p>來源：2024 地下城主指南'+(x.page?" 第 "+x.page+" 頁":"")+' · ID：'+esc(x.id)+'</p>'+(n?'<p>'+esc(n)+'</p>':"")+fullRule(x)+configuredWeaponLines(s,activeWeaponResolver(s)).filter(w=>w.magicId===x.id).map(w=>'<p>已配置 '+esc(w.name)+'：命中 '+(w.atk>=0?'+':'')+w.atk+' · '+esc(w.dmg)+'；'+esc(w.note)+'</p>').join("")+attuneBtn+copyEditor(s,r)+'<button type="button" class="pr-magic-remove" data-magic-remove="'+esc(x.id)+'">移除最後 1 件</button></div></details>';
 }).join("")+'</div>':""}).join("")+customHTML(s)+'<p class="pr-magic-warning">魔法加值、同調及充能依原規則判定；不自動覆寫普通武器或護甲數值。</p></div>';
}
function readable(s){return rows(s).map(({x,qty,group})=>({id:x.id,名稱:name(x),數量:qty,分類:titles[group],稀有度:x.rarity,需要同調:!!x.attunement,已同調:attuned(s).includes(x.id),來源:x.source,頁碼:x.page||null,基礎物品:x.baseItem||null,個別紀錄:copyRecords(s,x,qty),配置攻擊:configuredWeaponLines(s,activeWeaponResolver(s)).filter(w=>w.magicId===x.id).map(w=>({副本:w.copyIndex+1,命中:w.atk,傷害:w.dmg,備註:w.note})),規則:(zh(x).sectionsZh||[]).map(v=>(v.h?v.h+"：":"")+(v.t||"")).join("\n")}))}
function equipmentText(s){const magic=["weapon","armor","equipment"].map(g=>{const a=rows(s).filter(r=>r.group===g);return a.length?({weapon:"魔法武器",armor:"魔法護甲",equipment:"魔法物品"}[g]+"："+a.map(r=>(zh(r.x).nameZh||r.x.name)+(r.qty>1?" ×"+r.qty:"")).join("、")):""}).filter(Boolean).join("\n");const copyNotes=rows(s).flatMap(({x,qty})=>copyRecords(s,x,qty).filter(d=>d.worn||d.charges!==null||d.container||d.notes).map(d=>(zh(x).nameZh||x.name)+" #"+(d.index+1)+"："+[d.worn?"已標記穿戴／持用":"",d.charges!==null?"充能 "+d.charges+"/"+d.maxCharges:"",d.container,d.notes].filter(Boolean).join("；")));
 const custom=customRows(s).map(r=>r.name+" ×"+r.qty+(r.weightLb==null?"（重量未知）":"（"+r.weightLb+" 磅／件）")+(r.container?"；"+r.container:"")+(r.notes?"；"+r.notes:""));const configured=configuredWeaponLines(s,activeWeaponResolver(s)).map(w=>w.name+"：命中 "+(w.atk>=0?"+":"")+w.atk+"，"+w.dmg);return [magic,configured.length?"配置魔法武器："+configured.join("、"):"",copyNotes.length?"個別紀錄："+copyNotes.join("、"):"",custom.length?"自訂物品："+custom.join("、"):""].filter(Boolean).join("\n")}
function activeWeaponResolver(s){return typeof S!=="undefined"&&s===S&&typeof weaponLine==="function"?weaponLine:null;}
// Only reviewed fixed-base items with unconditional numeric weapon bonuses are projected.
function configuredWeaponLines(s,resolve){
 if(s?.ruleset!=="2024"||typeof resolve!=="function")return [];
 const verified={"dagger-of-venom|xdmg":"匕首","mace-of-smiting|xdmg":"釘頭錘","blackrazor|xdmg":"巨劍","wave|xdmg":"三叉戟","sword-of-answering|xdmg":"長劍"};
 const out=[];
 for(const row of rows(s)){
  const x=row.x,base=verified[x.id],bonus=Number(x.bonusWeapon);if(!base||!Number.isInteger(bonus)||bonus<1||bonus>3)continue;
  if(x.attunement&&(row.qty!==1||!attuned(s).includes(x.id)))continue;
  const w=resolve(base);if(!w)continue;
  const m=w.w[2].match(/^(\d+d\d+|\d+)\s*(\S+)$/);if(!m)continue;
  for(const d of copyRecords(s,x,row.qty)){
   if(!d.worn)continue;
   const signed=n=>n>0?"+"+n:n<0?String(n):"";
   const dmg=m[1]+signed(w.ab+bonus)+" "+m[2],vers=w.vers?.match(/^(\d+d\d+)/)?.[1];
   out.push({...w,atk:w.atk+bonus,dmg,die:m[1],type:m[2],vers:vers?vers+signed(w.ab+bonus)+" "+m[2]+"(雙手)":null,magicId:x.id,copyIndex:d.index,bonus,name:name(x)+(row.qty>1?" #"+(d.index+1):""),note:"魔法武器固定 +"+bonus+"；目標、啟動及其他特殊效果另依物品原規則"});
  }
 }
 return out;
}
function weaponRows(s){
 const configured=configuredWeaponLines(s,activeWeaponResolver(s));
 const out=configured.map(w=>({name:w.name,attack:w.atk,damage:w.dmg,type:w.type,property:w.w[3],proficient:w.prof,notes:w.note}));
 for(const row of rows(s).filter(r=>r.group==="weapon")){
  const qty=row.qty-configured.filter(w=>w.magicId===row.id).length;if(qty>0)out.push({name:name(row.x)+(qty>1?" ×"+qty:""),attack:null,damage:"",type:"",property:"魔法武器",notes:"未配置或特殊效果需核對；2024 地下城主指南"+(row.x.page?" P."+row.x.page:"")});
 }
 return out;
}
window.MagicItemImport5R=Object.freeze({normalize,rows,add,remove,attuned,attuneLimit,setAttuned,copyDetails,setCopyDetails,customRows,setCustom,removeCustom,weightSummary,inventoryReadable,protectionModifiers,adjustCharges,playChargeHTML,actionHTML,render,readable,equipmentText,configuredWeaponLines,weaponRows});
function editorValues(el){return Object.fromEntries([...el.querySelectorAll("[data-inv-field]")].map(x=>[x.dataset.invField,x.type==="checkbox"?x.checked:x.value]))}
function fillCopyEditor(el){
 const d=copyDetails(S,el.dataset.magicCopyEditor,Number(el.querySelector("[data-magic-copy-choice]").value));if(!d)return;
 for(const input of el.querySelectorAll("[data-inv-field]")){const value=input.dataset.invField==="reviewMiscAC"?d.miscACReview===miscAcSignature(S)&&!miscCloakDuplicate(S):d[input.dataset.invField];if(input.type==="checkbox")input.checked=value===true;else input.value=value??""}
}
document.addEventListener("change",e=>{const el=e.target.closest?.("[data-magic-copy-choice]")?.closest("[data-magic-copy-editor]");if(el&&document.getElementById("finalSheet")?.contains(el))fillCopyEditor(el)});
document.addEventListener("click",e=>{
 const play=e.target.closest?.("button[data-magic-charge-delta],button[data-magic-charge-editor]");
 if(play&&document.getElementById("psResources")?.contains(play)){
  e.preventDefault();if(play.hasAttribute("data-magic-charge-editor")){go(7);return;}
  const row=play.closest("[data-charge-id]"),id=row.dataset.chargeId,index=Number(row.dataset.chargeCopy),delta=Number(play.dataset.magicChargeDelta);
  const result=adjustCharges(S,id,index,delta);
  if(result.ok){
   const d=copyDetails(S,id,index);row.querySelector("span").textContent="第 "+(index+1)+" 件："+d.charges+" / "+d.maxCharges;
   row.querySelector('[data-magic-charge-delta="-1"]').disabled=d.charges===0;
   row.querySelector('[data-magic-charge-delta="1"]').disabled=d.charges===d.maxCharges;
   autoSave();
  }
  toast(result.message);return;
 }
 const inv=e.target.closest?.("button[data-inv-save-copy],button[data-inv-save-custom],button[data-inv-remove-custom]");
 if(inv&&document.getElementById("finalSheet")?.contains(inv)){
  e.preventDefault();e.stopPropagation();
  const copy=inv.closest("[data-magic-copy-editor]"),custom=inv.closest("[data-inv-custom]");
  const i=copy?Number(copy.querySelector("[data-magic-copy-choice]").value):null,id=copy?.dataset.magicCopyEditor||custom?.dataset.invCustom||"";
  if(inv.hasAttribute("data-inv-remove-custom")&&!confirm("確定移除此自訂物品？"))return;
  const result=copy?setCopyDetails(S,id,i,editorValues(copy)):inv.hasAttribute("data-inv-remove-custom")?{ok:removeCustom(S,id),message:"已移除自訂物品"}:setCustom(S,id,editorValues(custom));
  if(result.ok){if(typeof renderFinal==="function")renderFinal();if(typeof update==="function")update();if(typeof autoSave==="function")autoSave();
   if(copy){const next=[...document.querySelectorAll("[data-magic-copy-editor]")].find(x=>x.dataset.magicCopyEditor===id);if(next){next.closest(".pr-inv-copy").open=true;next.closest(".pr-magic-owned").open=true;next.querySelector("[data-magic-copy-choice]").value=String(i);fillCopyEditor(next)}}
  }
  if(typeof toast==="function")toast(result.message);return;
 }

 const open=e.target.closest?.("button[data-magic-open-reference]");
 if(open&&document.getElementById("finalSheet")?.contains(open)){
  e.preventDefault();if(typeof go==="function"){if(typeof itemRefState!=="undefined")Object.assign(itemRefState,{q:"",rarity:"all",attune:"all"});refTab="item";go(13)}return;
 }
 const b=e.target.closest?.("button[data-magic-add],button[data-magic-remove],button[data-magic-attune]");if(!b)return;
 const isAdd=b.hasAttribute("data-magic-add"),isAttune=b.hasAttribute("data-magic-attune");
 if(isAdd&&!document.getElementById("refBody")?.contains(b))return;
 if(!isAdd&&!document.getElementById("finalSheet")?.contains(b))return;
 e.preventDefault();e.stopPropagation();
 const id=isAdd?b.dataset.magicAdd:isAttune?b.dataset.magicAttune:b.dataset.magicRemove;
 if(isAttune&&!confirm("同調或解除同調必須符合短休及物品先決條件，並由 DM 裁定。\n確定要變更同調紀錄？"))return;
 const r=isAttune?setAttuned(S,id,!attuned(S).includes(id)):isAdd?add(S,id):{ok:remove(S,id),message:"已移除 1 件魔法物品"};
 if(!r.ok){if(typeof toast==="function")toast(r.message);return}
 if(isAdd)document.querySelectorAll("[data-magic-count]").forEach(el=>{if(el.dataset.magicCount===id){const q=owned(S).find(x=>x.id===id)?.qty||0;el.textContent=q?"已持有 ×"+q:"尚未持有"}});
 else if(S.step===7&&typeof renderFinal==="function")renderFinal();
 if(typeof update==="function")update();
 if(typeof autoSave==="function")autoSave();
 if(typeof toast==="function")toast(r.message);
});
const css=".pr-inv-custom{border-top:1px solid var(--line-soft);margin-top:14px;padding-top:10px}.pr-inv-custom details,.pr-inv-copy{margin:8px 0;border:1px solid var(--line-soft);padding:8px;min-width:0}.pr-inv-custom summary,.pr-inv-copy summary{cursor:pointer;overflow-wrap:anywhere}.pr-inv-field{display:block;margin:8px 0;font-size:14px;overflow-wrap:anywhere}.pr-inv-field input:not([type=checkbox]),.pr-inv-field select{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;padding:6px;min-height:40px}.pr-inv-field input[type=checkbox]{margin-right:6px}.pr-magic-card-row{display:flex;gap:8px;align-items:stretch;min-width:0}.pr-magic-card-row>.pr-card{flex:1;min-width:0}.pr-magic-card-row>.pr-magic-action{flex:0 0 138px;display:flex;flex-direction:column;justify-content:center;gap:5px}.pr-magic-add,.pr-magic-remove{border:1px solid #8c3b35;border-radius:4px;background:#914039;color:#fff5e9;padding:8px 10px;min-height:38px;cursor:pointer;font-size:13px;font-weight:700}.pr-magic-count{font-size:12px;color:#6b4c36;text-align:center}.pr-magic-box{min-width:0}.pr-magic-owned{border:1px solid var(--line-soft);margin:8px 0;padding:8px 10px}.pr-magic-owned summary{display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;cursor:pointer;overflow-wrap:anywhere}.pr-magic-owned summary span,.pr-magic-warning{font:12px/1.6 var(--sans);color:var(--muted)}.pr-magic-detail{font:15px/1.75 var(--sans);overflow-wrap:anywhere}.pr-magic-detail .pr-rule{margin:8px 0}.pr-magic-warning{margin-top:8px}.pr-magic-remove{background:#fbefde;color:#82302a}.pr-attune-status{font:14px/1.8 var(--sans);margin:10px 0}.pr-magic-attune{background:#fbefde;color:#82302a;padding:7px 10px;border:1px solid #8c3b35;border-radius:4px;min-height:40px;cursor:pointer}@media(max-width:520px){.pr-magic-card-row{flex-direction:column;gap:0}.pr-magic-card-row>.pr-magic-action{flex:0 0 auto;flex-direction:row;justify-content:space-between;align-items:center;padding:6px 0 10px}.pr-magic-add{min-height:44px}.pr-magic-count{text-align:left}}";
const style=document.createElement("style");style.textContent=css;document.head.appendChild(style);
})();