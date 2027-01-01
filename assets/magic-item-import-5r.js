(function(){
"use strict";
const armorTypes=new Set(["HA","LA","MA","S"]),kind=x=>["M","R"].includes(x.type)?"weapon":armorTypes.has(x.type)?"armor":"equipment",titles={weapon:"武器",armor:"護甲",equipment:"裝備"};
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
function attunedCopyMap(s){const m=s?.gear?.magicAttunedCopy;return m&&typeof m==="object"&&!Array.isArray(m)?m:{}}
function resolvedAttunedCopy(s,id,qty=owned(s).find(x=>x.id===id)?.qty||0){
 if(!attuned(s).includes(id))return null;
 const m=attunedCopyMap(s);
 if(Object.hasOwn(m,id))return Number.isSafeInteger(m[id])&&m[id]>=0&&m[id]<qty?m[id]:null;
 return qty===1?0:null;
}
function setAttuned(s,id,on){
 if(!s?.gear)return {ok:false,message:"找不到角色"};
 const x=catalog().find(v=>v.id===id),current=attuned(s);
 if(!x?.attunement||!owned(s).some(v=>v.id===id))return {ok:false,message:"只有持有且需要同調的魔法物品才能同調"};
 if(on){
  if(s.ruleset==="2024"&&protectionRules[id]?.staff&&!staffAllowed(s))return {ok:false,message:"需要術士、邪術師或法師身分才能同調此法杖"};
   if(current.includes(id))return {ok:true,message:"此物品已同調"};
  if(current.length+customAttunedCount(s)>=attuneLimit(s))return {ok:false,message:"最多同調 "+attuneLimit(s)+" 件魔法物品，請先解除其他同調"};
  current.push(id);
 }else{
  if(!current.includes(id))return {ok:true,message:"此物品尚未同調"};
  current.splice(current.indexOf(id),1);
   if(s.ruleset==="2024"&&modesFor(id).length){const m=detailMap(s);if(Array.isArray(m[id]))s.gear.magicItemDetails={...m,[id]:m[id].map(d=>d?{...d,effectMode:"",worn:false}:d)}}
 }
 const copy={...attunedCopyMap(s)};
 if(on&&owned(s).find(v=>v.id===id)?.qty>1)copy[id]=null;else delete copy[id];
 // Preserve the old type-level attunement contract; the optional index only identifies its copy.
 s.gear.magicAttuned=current;s.gear.magicAttunedCopy=copy;
 return {ok:true,message:on?"已標記同調；請依規則完成短休與 DM 裁定":"已標記解除同調；請依規則確認解除條件"};
}
const plus=id=>window.SRD52PlusOneWeapons?.find(id),plusArmor=id=>window.SRD52PlusOneWeapons?.armorFind(id),plusShield=id=>window.SRD52PlusOneWeapons?.shieldFind(id),fixedPlus=id=>plus(id)||plusArmor(id)||plusShield(id),allowed=(s,id)=>!fixedPlus(id)||window.SRD52PlusOneWeapons.supported(s);
function rows(s){const items=new Map(catalog().map(x=>[x.id,x]));return owned(s).map(e=>{const x=items.get(e.id);return x&&allowed(s,e.id)?{id:e.id,qty:e.qty,x,group:kind(x)}:null}).filter(Boolean)}
const bagId="bag-of-holding|xdmg",apparatusId="apparatus-of-kwalish|xdmg",cloakId="cloak-of-protection|xdmg";
const miscAcSignature=s=>JSON.stringify([Number(s?.gear?.miscAC)||0,String(s?.gear?.miscLabel||"").trim()]);
const staffClasses=new Set(["術士","邪術師","魔契師","法師"]);
const staffAllowed=s=>staffClasses.has(s?.cls?.n);
const modesFor=id=>id==="staff-of-power|xdmg"?["held","held-intact"]:id==="staff-of-the-magi|xdmg"?["held"]:id==="ioun-stone-protection|xdmg"?["orbit"]:[];
const effectMode=(id,v)=>modesFor(id).includes(v)?v:"";
const protectionRules=Object.freeze({
 [cloakId]:{name:"防護斗篷",ac:1,saves:1,alias:/防護[斗鬥]篷|cloak of protection/i},
 "ring-of-protection|xdmg":{name:"防護戒指",ac:1,saves:1,alias:/防護戒指|ring of protection/i},
 "bracers-of-defense|xdmg":{name:"防禦護腕",ac:2,saves:0,unarmored:true,alias:/防[禦御]護腕|bracers of defense/i},
 "staff-of-power|xdmg":{name:"威力法杖",ac:2,saves:2,spellAttack:2,mode:"held-intact",staff:true,alias:/威力法杖|staff of power/i},
 "staff-of-the-magi|xdmg":{name:"賢者法杖",ac:0,saves:0,spellAttack:2,mode:"held",staff:true,spellSaveAdvantage:true,alias:/賢者法杖|staff of the magi/i},
 "ioun-stone-protection|xdmg":{name:"艾恩石（防護）",ac:1,saves:0,mode:"orbit",alias:/艾恩石.*防護|ioun stone.*protection/i}
});
const miscProtectionDuplicate=(s,id)=>Number(s?.gear?.miscAC)!==0&&!!protectionRules[id]?.alias.test(String(s?.gear?.miscLabel||""));
const text=(v,max)=>String(v??"").trim().slice(0,max);
const numeric=v=>v!==null&&v!==undefined&&String(v).trim()!==""&&Number.isFinite(Number(v));
const weight=v=>numeric(v)&&Number(v)>=0&&Number(v)<=100000?Number(v):null;
function detailMap(s){const m=s?.gear?.magicItemDetails;return m&&typeof m==="object"&&!Array.isArray(m)?m:{}}
function projectCopy(x,id,index,list){
 const raw=Array.isArray(list)?list[index]||{}:{};
 const max=Number.isSafeInteger(x.charges)&&x.charges>0?x.charges:null;
 const current=max!==null&&numeric(raw.charges)&&Number.isInteger(Number(raw.charges))&&Number(raw.charges)>=0&&Number(raw.charges)<=max?Number(raw.charges):null;
 return {index,weightLb:id===bagId?5:id===apparatusId?500:fixedPlus(id)?.weightLb??weight(raw.weightLb),fixedWeight:id===bagId||id===apparatusId||!!fixedPlus(id),container:text(raw.container,80),bagIndex:bagIndex(raw.bagIndex),volumeFt3:volume(raw.volumeFt3),notes:text(raw.notes,500),worn:raw.worn===true,effectMode:effectMode(id,raw.effectMode),miscACReview:typeof raw.miscACReview==="string"?raw.miscACReview:"",charges:current,maxCharges:max,...(scribeRecordFrom(raw,id)?{scribeScroll:scribeRecordFrom(raw,id)}:{})};
}
function copyDetails(s,id,index){
 const entry=owned(s).find(v=>v.id===id),x=catalog().find(v=>v.id===id);
 if(!entry||!x||!Number.isInteger(index)||index<0||index>=entry.qty)return null;
 const m=detailMap(s);return {...projectCopy(x,id,index,Object.hasOwn(m,id)?m[id]:null),attunedCopy:resolvedAttunedCopy(s,id,entry.qty)===index};
}
function copyRecords(s,x,qty){
 const m=detailMap(s),list=Object.hasOwn(m,x.id)?m[x.id]:null;
 const chosen=resolvedAttunedCopy(s,x.id,qty);return Array.from({length:qty},(_,i)=>({...projectCopy(x,x.id,i,list),attunedCopy:chosen===i}));
}
function commitArmorCopy(s,id,index,raw,save,stale){
 const kindLabel=id===apparatusId?"裝置":"護甲";
 if(!s?.gear||!plusArmor(id)&&!plusShield(id)&&id!==apparatusId||typeof save!=="function")return {ok:false,message:"找不到"+kindLabel+"存檔"};
 if(typeof stale==="function"&&stale())return {ok:false,message:"角色已在其他分頁更新，請重新開啟；本次未修改"+kindLabel};
 const before=JSON.parse(JSON.stringify(s.gear));
 const result=setCopyDetails(s,id,index,raw);
 if(!result.ok)return result;
 try{if(save())return result;}catch(e){}
 s.gear=before;return {ok:false,message:kindLabel+"存檔未完成，已恢復原本裝備"};
}
function equippedArmor(s){
 if(!window.SRD52PlusOneWeapons?.supported(s)||!s?.gear?.armor)return null;
 const candidates=rows(s).filter(r=>plusArmor(r.id)).flatMap(r=>copyRecords(s,r.x,r.qty).filter(d=>d.worn).map(d=>({id:r.id,index:d.index,bagIndex:d.bagIndex,baseName:plusArmor(r.id).baseName,name:plusArmor(r.id).name,bonus:plusArmor(r.id).bonus||1})));
 return candidates.length===1&&candidates[0].bagIndex===null&&candidates[0].baseName===s.gear.armor?candidates[0]:null;
}
function shieldSource(s){
 const g=s?.gear;if(!g?.shield)return "";
 if(["shop","grant","magic","manual"].includes(g.shieldSource))return g.shieldSource;
 if(g.shopWorn==="a:盾牌"&&g.purchases?.["a:盾牌"]>0)return "shop";
 const grant=g.classGearGrant24;
 if(grant&&grant.owner===g.classPackage24&&grant.mode===g.classPackage24Mode&&grant.shieldSet&&!grant.shieldBefore&&!String(grant.items||"").split("、").includes("備用護甲：盾牌"))return "grant";
 return "manual";
}
function normalizeShieldSource(s){
 if(!s?.gear||s.ruleset!=="2024")return;const g=s.gear;g.shieldSource=shieldSource(s);
 if(g.shopWorn==="a:盾牌")g.shopWorn="";
 if(g.shieldSource==="shop"&&!(g.purchases?.["a:盾牌"]>0)){g.shield=false;g.shieldSource=""}
}
function equippedShield(s){
 if(!window.SRD52PlusOneWeapons?.supported(s)||!s?.gear?.shield||shieldSource(s)!=="magic")return null;
 const candidates=rows(s).filter(r=>plusShield(r.id)).flatMap(r=>copyRecords(s,r.x,r.qty).filter(d=>d.worn).map(d=>({id:r.id,index:d.index,bagIndex:d.bagIndex,name:plusShield(r.id).name,bonus:plusShield(r.id).bonus})));
 return candidates.length===1&&candidates[0].bagIndex===null?candidates[0]:null;
}
function clearEquippedShield(s){
 if(!s?.gear)return false;const m=detailMap(s),next={...m},wasMagic=shieldSource(s)==="magic";let changed=false;
 for(const [id,list] of Object.entries(m)){if(!plusShield(id)||!Array.isArray(list))continue;next[id]=list.map(d=>{if(!d||d.worn!==true)return d;changed=true;return {...d,worn:false}})}
 if(changed)s.gear.magicItemDetails=next;
 if(wasMagic){s.gear.shield=false;s.gear.shieldSource=""}
 return changed||wasMagic;
}
function reconcileShield(s){if(s?.ruleset==="2024")normalizeShieldSource(s);return equippedShield(s)?false:clearEquippedShield(s)}
function retainGrantedShield(s){
 const g=s?.gear,grant=g?.classGearGrant24;
 if(!g||!grant||grant.owner!==g.classPackage24||grant.mode!==g.classPackage24Mode||!grant.shieldSet||!g.shield||shieldSource(s)!=="grant")return true;
 const split=v=>String(v||"").split("、").filter(Boolean),items=split(g.items),original=split(grant.items);if(original.includes("盾牌")||original.includes("備用護甲：盾牌"))return true;
 let at=items.length;if(original.length){at=items.findIndex((_,i)=>original.every((x,j)=>items[i+j]===x));if(at<0)return false;at+=original.length;}
 items.splice(at,0,"備用護甲：盾牌");g.items=items.join("、");g.classGearGrant24={...grant,items:[...original,"備用護甲：盾牌"].join("、")};return true;
}
function setOrdinaryShield(s,on){
 if(!s?.gear)return false;const g=s.gear;if(s.ruleset!=="2024"){g.shield=!!on;return true}
 normalizeShieldSource(s);
 if(!on){if(!retainGrantedShield(s))return false;clearEquippedShield(s);g.shield=false;g.shieldSource="";reconcileOrdinaryDetails(s);return true}
 if(g.shield)return true;
 const grant=g.classGearGrant24,valid=grant&&grant.owner===g.classPackage24&&grant.mode===g.classPackage24Mode&&grant.shieldSet&&(!grant.shieldBefore||String(grant.items||"").split("、").includes("備用護甲：盾牌"));
 if(valid){
  const marker="備用護甲：盾牌",items=String(g.items||"").split("、").filter(Boolean),original=String(grant.items||"").split("、").filter(Boolean),at=original.indexOf(marker);
  if(at>=0){const pos=items.findIndex((_,i)=>original.every((x,j)=>items[i+j]===x));if(pos<0)return false;
   const d=ordinaryDetails(s)["text:"+(pos+at)+":"+marker];if(d&&!d.invalidated&&bagIndex(d.bagIndex)!==null)return false;
   items.splice(pos+at,1);original.splice(at,1);g.items=items.join("、");g.classGearGrant24={...grant,items:original.join("、")};}
  g.shieldSource="grant";
 }else if(g.purchases?.["a:盾牌"]>0){const d=ordinaryDetails(s)["buy:a:盾牌"];if(d&&!d.invalidated&&bagIndex(d.bagIndex)!==null)return false;g.shieldSource="shop";}
 else g.shieldSource="manual";
 g.shield=true;reconcileOrdinaryDetails(s);return true;
}
function retainGrantedArmor(s,next){
 const g=s?.gear,grant=g?.classGearGrant24;
 if(!g||!grant||grant.owner!==g.classPackage24||grant.mode!==g.classPackage24Mode||!grant.armorSet||g.armor!==grant.armorSet||next===g.armor||equippedArmor(s)||g.shopWorn==="a:"+g.armor)return true;
 const split=v=>String(v||"").split("、").filter(Boolean),items=split(g.items),original=split(grant.items),backup="備用護甲："+g.armor;
 if(items.includes(backup))return true;
 let at=items.length;
 if(original.length){at=items.findIndex((_,i)=>original.every((x,j)=>items[i+j]===x));if(at<0)return false;at+=original.length;}
 items.splice(at,0,backup);g.items=items.join("、");g.classGearGrant24={...grant,items:[...original,backup].join("、")};return true;
}
function clearEquippedArmor(s){
 if(!s?.gear)return false;
 const m=detailMap(s);let changed=false,clearBase=false;const next={...m};
 for(const [id,list] of Object.entries(m)){
  const armor=plusArmor(id);if(!armor||!Array.isArray(list))continue;
  const qty=owned(s).find(x=>x.id===id)?.qty||0;
  next[id]=list.map((d,i)=>{if(!d||d.worn!==true)return d;changed=true;if(i<qty&&s.gear.armor===armor.baseName)clearBase=true;return {...d,worn:false}});
 }
 if(changed)s.gear.magicItemDetails=next;
 if(clearBase)s.gear.armor="";
 return changed;
}
function reconcileArmor(s){
 if(!s?.gear)return false;
 if(equippedArmor(s))return false;
 return clearEquippedArmor(s);
}
function setCopyDetails(s,id,index,raw){
 const prev=copyDetails(s,id,index);if(!prev)return {ok:false,message:"找不到此物品副本"};
 const armor=plusArmor(id),shield=plusShield(id),active=equippedArmor(s),activeShield=equippedShield(s);if((armor||shield)&&!allowed(s,id))return {ok:false,message:"目前模式不支援此護甲"};
 const w=raw.weightLb,charges=raw.charges;
 let mode=s.ruleset==="2024"?effectMode(id,Object.hasOwn(raw,"effectMode")?raw.effectMode:prev.effectMode):prev.effectMode;
 if(!validContainerInput(raw))return {ok:false,message:"請填寫有效容器及非負體積"};
 if(!prev.fixedWeight&&w!=null&&String(w).trim()!==""&&weight(w)===null)return {ok:false,message:"重量須為非負有效磅數"};
 if(prev.maxCharges!==null&&charges!=null&&String(charges).trim()!==""&&(!numeric(charges)||!Number.isInteger(Number(charges))||Number(charges)<0||Number(charges)>prev.maxCharges))return {ok:false,message:"充能必須是 0 至 "+prev.maxCharges+" 的整數"};
 const m=detailMap(s),old=Object.hasOwn(m,id)&&Array.isArray(m[id])?m[id].slice():[];
 const nextBag=bagIndex(Object.hasOwn(raw,"bagIndex")?raw.bagIndex:prev.bagIndex);
 if(id===apparatusId&&nextBag!==null)return {ok:false,message:"大型 500 磅裝置的收納位置由 GM 裁定，不在次元袋容量中自動紀錄"};
 if(s.ruleset==="2024"&&nextBag!==null)mode="";
 if(id==="staff-of-power|xdmg"&&prev.charges>0&&numeric(charges)&&Number(charges)===0&&mode==="held-intact")mode="held";
 old[index]={...old[index],weightLb:prev.fixedWeight?prev.weightLb:weight(w),container:text(raw.container,80),bagIndex:bagIndex(Object.hasOwn(raw,"bagIndex")?raw.bagIndex:prev.bagIndex),volumeFt3:volume(Object.hasOwn(raw,"volumeFt3")?raw.volumeFt3:prev.volumeFt3),notes:text(raw.notes,500),worn:s.ruleset==="2024"&&modesFor(id).length?!!mode:raw.worn===true,...(modesFor(id).length?{effectMode:mode}:{}),miscACReview:protectionRules[id]&&raw.reviewMiscAC===true&&!miscProtectionDuplicate(s,id)?miscAcSignature(s):"",charges:prev.maxCharges!==null&&numeric(charges)?Number(charges):null};
 const selected={...attunedCopyMap(s)};
 if(Object.hasOwn(raw,"attunedCopy")){
  if(raw.attunedCopy===true){if(!attuned(s).includes(id))return {ok:false,message:"先依同調規則標記同調，再確認個別副本"};selected[id]=index}
  else if(prev.attunedCopy)selected[id]=null;
 }
 const candidate={...s,gear:{...s.gear,magicItemDetails:{...m,[id]:old},magicAttunedCopy:selected}};
 if(armor){
  const wasActive=active?.id===id&&active.index===index;
  const wear=old[index].worn&&nextBag===null;
  old[index].worn=wear;
  if(wear){
   if(s.gear.armor&&!wasActive)return {ok:false,message:"請先卸下目前護甲，再穿戴魔法護甲"};
   if(rows(candidate).filter(r=>plusArmor(r.id)).flatMap(r=>copyRecords(candidate,r.x,r.qty).filter(d=>d.worn&&d.bagIndex===null)).length!==1)return {ok:false,message:"同時只能穿戴一件護甲"};
   candidate.gear.armor=armor.baseName;
  }else if(wasActive)candidate.gear.armor="";
 }

 if(shield){
  const wasActive=activeShield?.id===id&&activeShield.index===index,wear=old[index].worn&&nextBag===null;old[index].worn=wear;
  if(wear){
   if(s.gear.shield&&!wasActive)return {ok:false,message:"請先卸下目前盾牌，再持用魔法盾牌"};
   if(rows(candidate).filter(r=>plusShield(r.id)).flatMap(r=>copyRecords(candidate,r.x,r.qty).filter(d=>d.worn)).length!==1)return {ok:false,message:"同時只能持用一面盾牌"};
   candidate.gear.shield=true;candidate.gear.shieldSource="magic";
  }else if(wasActive){candidate.gear.shield=false;candidate.gear.shieldSource=""}
 }
 if(s.ruleset==="2024"&&mode==="orbit"){if(!attuned(candidate).includes(id)||resolvedAttunedCopy(candidate,id)!==index)return {ok:false,message:"請先確認此副本已同調"};const count=rows(candidate).filter(r=>r.id.startsWith("ioun-stone-")).flatMap(r=>copyRecords(candidate,r.x,r.qty)).filter(d=>d.worn&&d.attunedCopy&&d.bagIndex===null).length;if(count>3)return {ok:false,message:"最多三顆艾恩石同時環繞"};}
 const err=validateBag(candidate,old[index].bagIndex);
 if(err)return {ok:false,message:err};
 s.gear.magicItemDetails=candidate.gear.magicItemDetails;s.gear.magicAttunedCopy=selected;if(armor){s.gear.armor=candidate.gear.armor;if(equippedArmor(candidate)?.id===id&&equippedArmor(candidate)?.index===index&&s.gear.shopWorn&&s.gear.shopWorn!=="a:盾牌")s.gear.shopWorn="";}
 if(shield){s.gear.shield=candidate.gear.shield;s.gear.shieldSource=candidate.gear.shieldSource;if(equippedShield(candidate)&&s.gear.shopWorn==="a:盾牌")s.gear.shopWorn="";}
 return {ok:true,message:"已更新此物品的獨立紀錄"};
}
// Explicit bookkeeping only: never roll, refill on rest, or destroy an item automatically.
function adjustCharges(s,id,index,delta){
 const d=copyDetails(s,id,index);
 if(!d||d.maxCharges===null||d.charges===null||!Number.isInteger(delta)||!delta)return {ok:false,message:"請先設定此副本的目前充能"};
 const n=d.charges+delta;if(n<0||n>d.maxCharges)return {ok:false,message:"充能不得低於 0 或超過上限"};
 const m=detailMap(s),list=Array.isArray(m[id])?m[id].slice():[];
 list[index]={...list[index],charges:n,...(id==="staff-of-power|xdmg"&&n===0&&d.effectMode==="held-intact"?{effectMode:"held"}:{})};s.gear.magicItemDetails={...m,[id]:list};
 return {ok:true,message:"充能："+n+" / "+d.maxCharges};
}
function playChargeHTML(s){
 const a=rows(s).filter(r=>Number.isSafeInteger(r.x.charges)&&r.x.charges>0);
 if(!a.length)return "";
 return '<div class="play-box" data-magic-play-charges><div class="pt">魔法物品充能</div><p>各副本獨立記錄。請依物品規則與 DM 判定手動調整；短休、長休不會自動補充。</p>'+a.map(r=>'<details class="pr-magic-owned" data-magic-charge-group="'+esc(r.id)+'"><summary>'+esc(name(r.x))+' ×'+r.qty+'</summary>'+copyRecords(s,r.x,r.qty).map(d=>'<div class="ps-line" data-charge-id="'+esc(r.id)+'" data-charge-copy="'+d.index+'"><span>第 '+(d.index+1)+' 件：'+(d.charges===null?'未知（請先設定）':d.charges+' / '+d.maxCharges)+'</span><button type="button" data-magic-charge-delta="-1"'+(d.charges===null||d.charges===0?' disabled':'')+'>−1</button><button type="button" data-magic-charge-delta="1"'+(d.charges===null||d.charges===d.maxCharges?' disabled':'')+'>＋1</button></div>').join("")+fullRule(r.x)+'</details>').join("")+'<button type="button" data-magic-charge-editor>至角色卡設定個別充能</button></div>';
}
// Verified XDMG numeric protection rules; only explicit wearable/attuned copies apply.
// Conditional spell saving-throw advantage is informational, never a universal modifier.
function protectionModifiers(s){
 const result={active:false,ac:0,saves:0,spellAttack:0,reason:"",source:cloakId,items:[],notes:[],conditionalSaves:[]};
 if(s?.ruleset!=="2024")return result;
 const ids=attuned(s);
 for(const id of ids){
  const rule=protectionRules[id],turning=id==="ring-of-spell-turning|xdmg";
  if(!rule&&!turning)continue;
  const label=rule?.name||"法術反轉戒指",index=resolvedAttunedCopy(s,id);
  if(index===null){result.notes.push(label+"：同調副本尚未確認，不自動套用");continue}
  const d=copyDetails(s,id,index);if(!d?.worn||d.bagIndex!==null)continue;
  if(rule?.staff&&!staffAllowed(s))continue;
  if(rule?.mode&&d.effectMode!==rule.mode)continue;
  if(rule?.mode==="orbit"&&rows(s).filter(r=>r.id.startsWith("ioun-stone-")).flatMap(r=>copyRecords(s,r.x,r.qty)).filter(c=>c.worn&&c.attunedCopy&&c.bagIndex===null).length>3){result.notes.push(label+"：同時環繞的艾恩石超過三顆，請先確認");continue}
  if(turning){result.conditionalSaves.push("法術反轉戒指：僅對法術豁免有優勢；成功抵抗 7 環以下法術時不受其效果，若只指定你且無範圍效果，可用反應反射，施法者以自身法術 DC 豁免。");continue}
  if(rule.unarmored&&(s.gear.armor||s.gear.shield||rows(s).some(r=>r.group==="armor"&&copyRecords(s,r.x,r.qty).some(d=>d.worn)))){result.notes.push(label+"：穿甲或使用盾牌時不提供 AC 加值");continue}
  let ac=rule.ac;const manual=rule.ac?(Number(s.gear.miscAC)||0):0;
  if(manual&&miscProtectionDuplicate(s,id)){ac=0;result.notes.push("其他AC加值已標記"+label+"，不重複加值")}
  else if(manual&&d.miscACReview!==miscAcSignature(s)){ac=0;result.notes.push(label+"：其他AC加值是否重疊尚未確認")}
  if(rule.spellSaveAdvantage)result.conditionalSaves.push(label+"：僅對法術豁免具有優勢，非所有豁免加值。");
  result.items.push({id,name:label,index,ac,saves:rule.saves,spellAttack:rule.spellAttack||0,condition:rule.mode==="orbit"?"環繞且同調":rule.staff?"持用且同調":"穿戴且同調"});result.active=true;result.ac+=ac;result.saves+=rule.saves;result.spellAttack+=rule.spellAttack||0;
 }
 result.reason=result.notes.join("；");return result;
}
const CUSTOM_KINDS=new Set(["magic","gear","treasure"]),CUSTOM_RARITIES=new Set(["common","uncommon","rare","very rare","legendary","artifact"]);
function customAttunedCount(s){return customRows(s).filter(x=>x.kind==="magic"&&x.attuned).length}
function customRows(s){
 const raw=Array.isArray(s?.gear?.customInventory)?s.gear.customInventory:[],seen=new Set();
 return raw.filter(x=>x&&typeof x.id==="string"&&x.id.startsWith("custom:")&&!seen.has(x.id)&&text(x.name,80)&&Number.isSafeInteger(x.qty)&&x.qty>=1&&x.qty<=9999&&(seen.add(x.id),true))
  .map(x=>({id:x.id,name:text(x.name,80),qty:x.qty,weightLb:weight(x.weightLb),container:text(x.container,80),bagIndex:bagIndex(x.bagIndex),volumeFt3:volume(x.volumeFt3),notes:text(x.notes,500),
   ...(CUSTOM_KINDS.has(x.kind)?{kind:x.kind}:{}),
   ...(CUSTOM_RARITIES.has(x.rarity)?{rarity:x.rarity}:{}),
   ...(x.attunement===true?{attunement:true}:{}),
   ...(x.kind==="magic"&&x.attunement===true&&x.attuned===true?{attuned:true}:{}),
   ...(numeric(x.valueGp)&&Number(x.valueGp)>=0&&Number(x.valueGp)<=1000000000?{valueGp:Number(x.valueGp)}:{})}));
}
function setCustom(s,id,raw){
 if(!s?.gear)return {ok:false,message:"找不到角色"};
 const name=text(raw.name,80),qty=Number(raw.qty),w=raw.weightLb;
 if(!validContainerInput(raw))return {ok:false,message:"請填寫有效容器及非負體積"};
 if(!name||!Number.isSafeInteger(qty)||qty<1||qty>9999||w!=null&&String(w).trim()!==""&&weight(w)===null)return {ok:false,message:"請填寫名稱、正整數數量及有效重量（可留空）"};
 const list=customRows(s),at=id?list.findIndex(x=>x.id===id):-1;
 if(id&&at<0)return {ok:false,message:"找不到此自訂物品"};
 if(!id){if(list.length>=500)return {ok:false,message:"自訂物品已達 500 筆"};let n=1;do{id="custom:"+Date.now().toString(36)+":"+n++}while(list.some(x=>x.id===id))}
 const prev=at>=0?list[at]:{};
 const kind=Object.hasOwn(raw,"kind")?(CUSTOM_KINDS.has(raw.kind)?raw.kind:"gear"):(prev.kind||"gear");
 const rarity=Object.hasOwn(raw,"rarity")?(CUSTOM_RARITIES.has(raw.rarity)?raw.rarity:""):(prev.rarity||"");
 const attunement=Object.hasOwn(raw,"attunement")?raw.attunement===true:prev.attunement===true;
 const wantAttuned=Object.hasOwn(raw,"attuned")?raw.attuned===true:prev.attuned===true;
 const attunedFlag=kind==="magic"&&attunement&&wantAttuned;
 if(attunedFlag&&!(prev.kind==="magic"&&prev.attuned)){
  const used=attuned(s).length+customRows(s).filter(x=>x.id!==id&&x.kind==="magic"&&x.attuned).length;
  if(used>=attuneLimit(s))return {ok:false,message:"最多同調 "+attuneLimit(s)+" 件魔法物品，請先解除其他同調"};
 }
 const valueGpRaw=Object.hasOwn(raw,"valueGp")?raw.valueGp:prev.valueGp;
 const valueGp=valueGpRaw!=null&&String(valueGpRaw).trim()!==""&&numeric(valueGpRaw)&&Number(valueGpRaw)>=0&&Number(valueGpRaw)<=1000000000?Number(valueGpRaw):null;
 const row={id,name,qty,weightLb:weight(w),container:text(raw.container,80),bagIndex:bagIndex(Object.hasOwn(raw,"bagIndex")?raw.bagIndex:list[at]?.bagIndex),volumeFt3:volume(Object.hasOwn(raw,"volumeFt3")?raw.volumeFt3:list[at]?.volumeFt3),notes:text(raw.notes,500),
  ...(kind!=="gear"?{kind}:{}),...(rarity?{rarity}:{}),...(attunement?{attunement:true}:{}),...(attunedFlag?{attuned:true}:{}),...(valueGp!==null?{valueGp}:{})};
 if(at<0)list.push(row);else list[at]=row;
 const err=validateBag({...s,gear:{...s.gear,customInventory:list}},row.bagIndex);if(err)return {ok:false,message:err};
 s.gear.customInventory=list;return {ok:true,message:"已儲存自訂物品"};
}
function removeCustom(s,id){
 const list=customRows(s);if(!list.some(x=>x.id===id))return false;
 s.gear.customInventory=list.filter(x=>x.id!==id);return true;
}
function weightSummary(s){
 let knownLb=0,unknownQty=0;
 const byId=new Map(catalog().map(x=>[x.id,x]));
 for(const e of owned(s)){if(!allowed(s,e.id))continue;const x=byId.get(e.id);if(!x){unknownQty+=e.qty;continue}for(const d of copyRecords(s,x,e.qty)){if(d.weightLb==null)unknownQty++;else knownLb+=d.weightLb}}
 for(const e of customRows(s)){if(e.weightLb===null)unknownQty+=e.qty;else knownLb+=e.qty*e.weightLb}
 return {knownLb,unknownQty,complete:unknownQty===0};
}

// Numeric facts: pinned PHB2024 base items SHA 104f2d207280a654dc558f3e034e2a92afd31ba0433d82c4941634259f4d7b4d; additional verified
// public 2024 equipment weights: https://www.dndbeyond.com/sources/dnd/br-2024/equipment/
// Additional numeric facts: 2024 Basic Rules Equipment (adventuring gear, tack), Wizard Spellcasting (spellbook).
const ordinaryWeights=Object.freeze({"奧術法器（權杖）":2,"奧術法器（魔杖）":1,"德魯伊法器（木杖）":4,"德魯伊法器（紫杉魔杖）":1,"聖徽（護符）":1,"聖徽（徽記）":0,"聖徽（聖物匣）":2,"撲克牌組":0,"三龍牌組":0,"木桶":70,"滑輪組":5,"書籍":5,"水桶":2,"弩矢匣":1,"地圖或卷軸筒":1,"箱子":25,"扁瓶":1,"陶壺":4,"放大鏡":0,"長桿":7,"麻袋":0.5,"鐵釘（10 枚）":5,"細繩":0,"小玻璃瓶":0,"吹箭針（50 支）":1,"蕭姆管":1,"維奧爾琴":1,"棍棒":2,"匕首":1,"巨棒":10,"手斧":2,"標槍":2,"輕錘":2,"釘頭錘":4,"木杖":4,"鐮刀":2,"矛":3,"飛鏢":0.25,"輕弩":5,"短弓":2,"投石索":0,"戰斧":4,"連枷":2,"長柄斧":6,"巨斧":7,"巨劍":6,"戟":6,"騎槍":6,"長劍":3,"巨錘":10,"晨星":4,"長槍":18,"刺劍":2,"彎刀":3,"短劍":2,"三叉戟":4,"戰錘":5,"戰鎬":2,"鞭":3,"吹箭筒":1,"手弩":3,"重弩":18,"長弓":2,"火槍":10,"手槍":3,"襯墊甲":8,"皮甲":10,"鑲釘皮甲":13,"獸皮甲":12,"鍊甲衫":20,"鱗甲":45,"胸甲":20,"半身板甲":40,"環甲":40,"鍊甲":55,"板條甲":60,"全身板甲":65,"盾牌":6,"煉金工具":8,"釀酒工具":9,"書法用具":5,"木匠工具":6,"製圖工具":6,"修鞋工具":5,"廚師工具":8,"玻璃工工具":5,"珠寶工具":2,"皮匠工具":5,"石匠工具":8,"繪畫工具":5,"陶匠工具":3,"鐵匠工具":8,"修補工具":10,"織布工具":5,"木雕工具":5,"易容工具":3,"偽造工具":5,"草藥工具":3,"領航工具":2,"毒藥工具":2,"盜賊工具":1,"骰子組合":0,"龍棋組合":0,"風笛":6,"鼓":3,"揚琴":10,"長笛":1,"號角":2,"魯特琴":2,"里拉琴":2,"排簫":2,"蘆笛":1,"提琴":1,"背包":5,"睡袋":7,"毛毯":3,"滾珠袋":2,"鐵蒺藜袋":2,"蠟燭":0,"鐵鍊（10 呎）":10,"攀爬工具":12,"撬棍":5,"火絨盒":1,"火把":1,"治療者工具包":3,"聖水":1,"罩燈":2,"牛眼提燈":2,"油（瓶）":1,"油":1,"麻繩（50 呎）":5,"50 呎麻繩":5,"口糧（1 日）":2,"帳篷":20,"箭（20 支）":1,"弩矢（20 支）":1.5,"投石索彈丸（20 顆）":1.5,"箭":0.05,"弩矢":0.075,"材料包":2,"精美服裝":6,"旅行服裝":4,"竊賊套組":42,"探索套組":55,"地城探索者包":55,"地城探索者套組":55,"藝人套組":58.5,"祭司套組":29,"學者套組":22,"外交官套組":39,"小袋":1,"箭袋":1,"戲服":4,"鏡子":0.5,"香水":0,"手銬":6,"鐵鍋":10,"鐵鏟":5,"油燈":1,"長袍":4,"羊皮紙":0,"祈禱書":5,"知識書籍":5,"歷史書籍":5,"德魯伊法器（槲寄生）":0,"奧術法器（水晶）":1,"奧術法器（法球）":3,"奧術法器（長棍）":4,"法術書":3,"酸液（瓶）":1,"鍊金火":1,"解毒劑":0,"玻璃瓶":2,"籃子":2,"鈴鐺":0,"登山套組":12,"牧師套組":29,"攀鉤":4,"狩獵陷阱":25,"墨水":0,"羽毛筆":0,"梯子":25,"鎖":1,"地圖":0,"網":3,"紙張":0,"普通毒藥":0,"哨子":0,"便攜式攻城槌":35,"望遠鏡":1,"每日飼料":10,"異種鞍座":40,"軍用鞍座":30,"騎乘鞍座":25});
const nonCarriedPurchases=new Set(["mkt:駱駝","mkt:大象","mkt:役馬","mkt:乘用馬","mkt:獒犬","mkt:騾","mkt:矮種馬","mkt:戰馬","mkt:馬車","mkt:手推車","mkt:戰車","mkt:雪橇","mkt:每日馬廄寄養","mkt:貨車"]);
function normalWeightSummary(s){
 if(s?.ruleset!=="2024")return {knownLb:0,unknownQty:0,rows:[],review:[]};
 const g=s.gear||{},entries=[],review=[];
 const add=(name,qty,source,key,canStore=true)=>{if(!name||!Number.isSafeInteger(qty)||qty<1)return;entries.push({name,qty,source,key,canStore:canStore&&!/^(?:次元袋|攜帶式洞穴|便攜洞穴|便利袋)$/.test(name),weightLb:Object.hasOwn(ordinaryWeights,name)?ordinaryWeights[name]:null})};
 const split=v=>String(v||"").split(/[、,\n]/).map(x=>x.trim()).filter(Boolean);
 const parse=t=>{t=t.replace(/^備用護甲[:：]/,"");let m=t.match(/^(.+?)\s*[×x]\s*(\d+)$/u);if(m)return [m[1].trim(),Number(m[2])];m=t.match(/^(\d+)\s*(?:張|個|套|支|瓶|把|件|顆)\s*(.+)$/u);return m?[m[2].trim(),Number(m[1])]:[t,1]};
 const held=Object.create(null);for(const n of Array.isArray(g.weapons)?g.weapons:[])held[n]=(held[n]||0)+1;
 const purchases=g.purchases||{};
 for(const [id,n] of Object.entries(purchases)){
  if(id.startsWith("magic:"))continue; // canonical magicItems owns these.
  if(nonCarriedPurchases.has(id))continue; // vehicles, animals and services are not carried equipment.
  if(Array.isArray(g.shopMounts)&&g.shopMounts.some(x=>x.itemId===id))continue; // mounts aren't carried items.
  const qty=Number(n),name=id.replace(/^(?:w|a|t|g|mkt):/,"");
  if(!Number.isSafeInteger(qty)||qty<1){review.push("購買數量待核對："+id);continue}
  const weapon=window.ShopGearLink5R?.weaponName(s,id)||(id.startsWith("w:")?name:null);
  const linkedWeapon=!!weapon&&((Number(g.shopEquipped?.[id])||0)>0||id.startsWith("w:")&&held[weapon]>0);
  const wornArmor=id.startsWith("a:")&&(name===g.armor&&!equippedArmor(s)||name==="盾牌"&&g.shield&&shieldSource(s)==="shop");
  const acquired=(g.shopLedger||[]).some(r=>r.id===id&&(r.source==="loot"||r.source==="craft"));
  add(name,qty,acquired?"持有":"購買","buy:"+id,!linkedWeapon&&!wornArmor);
  if(weapon&&held[weapon]){
   const linked=Math.max(0,Math.min(qty,held[weapon],Number(g.shopEquipped?.[id])||0));
   held[weapon]-=linked;
   if(!g.shopEquipped&&id.startsWith("w:"))review.push("舊武器購買／配置關聯待核對："+name);
  }
 }
 const items=split(g.items),grant=g.classGearGrant24;
 const grantItems=split(grant?.items);
 // A class package stores repeated weapons as one configured weapon plus a quantity line.
 // Deduplicate only the actual matching grant line, not arbitrary same-name custom text.
 const grantQty=new Map();
 if(grant&&grant.owner===g.classPackage24&&grant.mode===g.classPackage24Mode){
  for(const t of grantItems){const [name,qty]=parse(t);if(qty>1&&(grant.weapons||[]).includes(name))grantQty.set(t,(grantQty.get(t)||0)+1)}
 }
 for(const [index,t] of items.entries()){
  const [name,qty]=parse(t);add(name,qty,"裝備文字","text:"+index+":"+t,!held[name]&&(name!==g.armor||!!equippedArmor(s))&&!(name==="盾牌"&&g.shield&&!equippedShield(s)));
  if(held[name]>0&&!grantQty.get(t))review.push("裝備文字與配置武器同名，請核對數量："+name);
  if(grantQty.get(t)>0&&held[name]>0){held[name]--;grantQty.set(t,grantQty.get(t)-1)}
 }
 for(const [name,qty] of Object.entries(held))add(name,qty,"配置武器","held:"+name,false);
 if(g.armor&&!equippedArmor(s)&&g.shopWorn!=="a:"+g.armor){add(g.armor,1,"目前護甲","worn:armor:"+g.armor,false);if(purchases["a:"+g.armor])review.push("護甲購買／穿戴來源待核對")}
 if(g.shield&&shieldSource(s)!=="magic"&&shieldSource(s)!=="shop"){add("盾牌",1,"目前盾牌","worn:shield",false);if(purchases["a:盾牌"])review.push("盾牌購買／穿戴來源待核對")}
 if(grant?.armorSet&&grant.armorSet!==g.armor&&!items.includes("備用護甲："+grant.armorSet))review.push("起始護甲已更換，確認舊護甲是否仍持有");
 if(grant?.shieldSet&&!g.shield&&!items.includes("備用護甲：盾牌"))review.push("起始盾牌未配置，確認是否仍持有");
 if(grant?.weapons?.some(n=>!(g.weapons||[]).includes(n)&&!items.some(t=>parse(t)[0]===n)))review.push("起始武器已取消配置，確認是否仍持有");
 if(!grant&&g.classPackage24)review.push("舊起始裝備缺少領取來源，數量可能重疊");
 // Living-profession stock is owned by the existing gear record; project it once,
 // without copying it into purchases or custom inventory. Weights are not yet adopted.
 const hp=window.HouseRulesP0,craftHouse=hp?.enabled(s.ruleset,s.houseP0?.profile);
 if(s.ruleset==="2024"&&!s.dlcId&&!s.wowClassId&&hp?.professionGearModeOk?.(g,{ruleset:s.ruleset,profile:craftHouse?s.houseP0.profile:null})){
  for(const m of hp.professionMaterials||[]){if(!craftHouse&&m.mode!=="official")continue;const qty=g.professionMaterials24?.[m.id];if(Number.isSafeInteger(qty)&&qty>0)entries.push({name:m.name,qty,source:m.mode==="official"?"官方製作原料":"採集素材",key:"profession:"+m.id,canStore:false,weightLb:null,professionStock:true})}
 }
 const coins=Object.entries(g.gold||{}).filter(([k])=>["pp","gp","ep","sp","cp"].includes(k));
 const validCoins=coins.every(([,v])=>Number.isSafeInteger(Number(v))&&Number(v)>=0);
 const coinCount=validCoins?coins.reduce((n,[,v])=>n+Number(v),0):0;
 if(!validCoins)review.push("財物數量待核對");
 if(coinCount)entries.push({name:"錢幣",qty:coinCount,source:"財物",key:"coins",canStore:true,weightLb:0.02});
 const metadata=ordinaryDetails(s),used=new Set();
 for(const e of entries){
  const d=!e.professionStock&&Object.hasOwn(metadata,e.key)?metadata[e.key]:null;
  e.canonicalWeight=e.weightLb;
  e.bagIndex=null;e.volumeFt3=null;e.manualWeight=false;
  if(d&&!d.invalidated&&d.qty===e.qty&&d.name===e.name){
   used.add(e.key);
   if(e.weightLb===null&&weight(d.weightLb)!==null){e.weightLb=weight(d.weightLb);e.manualWeight=true}
   if(e.canStore){e.bagIndex=bagIndex(d.bagIndex);e.volumeFt3=volume(d.volumeFt3)}
   else if(bagIndex(d.bagIndex)!==null)review.push("配置中物品不套用原收納："+e.name);
  }else if(d){used.add(e.key);review.push("數量／來源已變更，收納與自訂重量待重新確認："+e.name)}
 }
 if(Object.keys(metadata).some(k=>!used.has(k)))review.push("有已移除或變更的普通裝備紀錄；不套用其重量／收納設定");
 return {knownLb:entries.reduce((n,e)=>n+(e.weightLb===null?0:e.qty*e.weightLb),0),unknownQty:entries.reduce((n,e)=>n+(e.weightLb===null?e.qty:0),0),rows:entries,review};
}
const ordinaryDetails=s=>s?.gear?.ordinaryInventoryDetails&&typeof s.gear.ordinaryInventoryDetails==="object"&&!Array.isArray(s.gear.ordinaryInventoryDetails)?s.gear.ordinaryInventoryDetails:{};
const bagIndex=v=>numeric(v)&&Number.isSafeInteger(Number(v))&&Number(v)>=0?Number(v):null;
const volume=v=>weight(v);
const validContainerInput=raw=>[["bagIndex",bagIndex],["volumeFt3",volume]].every(([k,parse])=>!Object.hasOwn(raw,k)||raw[k]==null||String(raw[k]).trim()===""||parse(raw[k])!==null);
const extraDimensional=new Set([bagId,"portable-hole|xdmg","hewards-handy-haversack|xdmg"]);
function bagSummary(s,normal=normalWeightSummary(s)){
 const count=owned(s).find(x=>x.id===bagId)?.qty||0;
 const bags=Array.from({length:count},(_,index)=>({index,knownLb:0,knownFt3:0,unknownWeightQty:0,unknownVolumeQty:0,contents:[],invalid:false}));
 let orphanQty=0;
 const add=(name,qty,d,invalid=false)=>{
  if(d.bagIndex===null)return;
  const b=bags[d.bagIndex];if(!b){orphanQty+=qty;return}
  b.contents.push({name,qty,weightLb:d.weightLb,volumeFt3:d.volumeFt3});
  if(d.weightLb===null)b.unknownWeightQty+=qty;else b.knownLb+=qty*d.weightLb;
  if(d.volumeFt3===null)b.unknownVolumeQty+=qty;else b.knownFt3+=qty*d.volumeFt3;
  if(invalid)b.invalid=true;
 };
 for(const r of rows(s))for(const d of copyRecords(s,r.x,r.qty))add(name(r.x)+" #"+(d.index+1),1,d,extraDimensional.has(r.id)||r.id===apparatusId||d.worn);
 for(const d of customRows(s))add(d.name,d.qty,d);
 for(const d of normal.rows)add(d.name,d.qty,d);
 for(const b of bags){b.over=b.knownLb>500||b.knownFt3>64;b.verified=!b.over&&!b.invalid&&!b.unknownWeightQty&&!b.unknownVolumeQty}
 return {bags,orphanQty};
}
function validateBag(s,index){
 if(index===null)return null;
 if(s?.ruleset!=="2024")return "只有 2024 次元袋規則支援此容量紀錄";
 const b=bagSummary(s).bags[index];
 if(!b)return "找不到所選次元袋";
 if(b.invalid)return "次元袋不能收納另一個異次元容器或已穿戴／持用的物品";
 if(b.over)return "超過次元袋 500 磅或 64 立方呎容量；未儲存";
 return null;
}
// Once a recorded stack changes, the old bag assignment must not revive if the
// quantity later returns to its original value. Preserve metadata for review.
function reconcileOrdinaryDetails(s){
 if(s?.ruleset!=="2024"||!Object.keys(ordinaryDetails(s)).length)return;
 const rows=normalWeightSummary(s).rows,old=ordinaryDetails(s),next={...old};let changed=false;
 for(const [key,d] of Object.entries(old)){
  if(!d||d.invalidated)continue;
  const e=rows.find(x=>x.key===key);
  if(!e||e.qty!==d.qty||e.name!==d.name||bagIndex(d.bagIndex)!==null&&!e.canStore){next[key]={...d,invalidated:true};changed=true}
 }
 if(changed)s.gear.ordinaryInventoryDetails=next;
}
function setOrdinaryDetails(s,key,raw){
 if(s?.ruleset!=="2024"||!validContainerInput(raw))return {ok:false,message:"容器或體積不正確"};
 const projection=normalWeightSummary(s),e=projection.rows.find(x=>x.key===key);
 if(!e)return {ok:false,message:"裝備來源已變更，請重新開啟明細"};
 if(e.professionStock)return {ok:false,message:"製作素材數量請至製作配方圖鑑管理；重量與收納尚待核定"};
 if(raw.weightLb!=null&&String(raw.weightLb).trim()!==""&&weight(raw.weightLb)===null)return {ok:false,message:"重量必須是非負磅數"};
 const index=bagIndex(raw.bagIndex);
 if(index!==null&&!e.canStore)return {ok:false,message:"配置中的武器、護甲或盾牌不能同時放入次元袋"};
 // Metadata only: quantity and ownership always come from existing gear/purchases.
 const details={...ordinaryDetails(s)};
 const next={name:e.name,qty:e.qty,weightLb:e.canonicalWeight===null?weight(raw.weightLb):null,bagIndex:index,volumeFt3:volume(raw.volumeFt3)};
 if(next.weightLb===null&&index===null&&next.volumeFt3===null)delete details[key];else details[key]=next;
 const candidate={...s,gear:{...s.gear,ordinaryInventoryDetails:details}};
 const err=validateBag(candidate,index);if(err)return {ok:false,message:err};
 s.gear.ordinaryInventoryDetails=details;
 return {ok:true,message:"已儲存普通裝備重量／收納設定"};
}
function carriedSummary(s){
 const magic=weightSummary(s),normal=normalWeightSummary(s),{bags,orphanQty}=bagSummary(s,normal);
 const excludedLb=s?.ruleset==="2024"?bags.filter(b=>b.verified).reduce((n,b)=>n+b.knownLb,0):0;
 const review=[...normal.review];
 if(orphanQty)review.push("找不到收納容器的物品："+orphanQty+" 件");
 if(bags.some(b=>!b.verified))review.push("部分次元袋容量未確認，暫不扣除其內容物重量");
 return {knownLb:Math.round((magic.knownLb+normal.knownLb-excludedLb)*1000)/1000,unknownQty:magic.unknownQty+normal.unknownQty,excludedLb,normal,bags,review,complete:s?.ruleset==="2024"&&!magic.unknownQty&&!normal.unknownQty&&!review.length};
}
const bagLabel=b=>"次元袋 #"+(b.index+1)+"："+Number(b.knownLb.toFixed(3))+"/500 磅，"+Number(b.knownFt3.toFixed(3))+"/64 立方呎"+(b.verified?"（容量已確認）":b.over?"（超過容量）":b.invalid?"（收納條件無效）":"（待確認：重量未知 "+b.unknownWeightQty+" 件、體積未知 "+b.unknownVolumeQty+" 件）");
function ordinaryPlacementText(s,normal=normalWeightSummary(s)){
 return normal.rows.filter(r=>r.manualWeight||r.bagIndex!==null).map(r=>r.name+" ×"+r.qty+(r.manualWeight?"（DM核定："+r.weightLb+" 磅／件）":"")+(r.bagIndex!==null?" → 次元袋 #"+(r.bagIndex+1)+(r.volumeFt3!==null?"，"+r.volumeFt3+" 立方呎／件":"，體積未知"):"")).join("、");
}
function carriedText(s,w=carriedSummary(s)){
 if(s?.ruleset!=="2024")return "";
 const placement=ordinaryPlacementText(s,w.normal);
 return "已知負重概算："+w.knownLb+" 磅"+(w.unknownQty?"；"+w.unknownQty+" 件重量未知":"")+(w.review.length?"；"+w.review.join("、"):"")+(w.bags.length?"；"+w.bags.map(bagLabel).join("；"):"")+(placement?"；"+placement:"");
}
function bagFields(s,d={},id="",bagCount=owned(s).find(x=>x.id===bagId)?.qty||0){
 if(s?.ruleset!=="2024")return "";
 if(id===apparatusId)return '<p>大型 500 磅裝置的實際停放及收納需由 GM 裁定；不自動計入次元袋的減重。<label class="pr-inv-field">清除舊收納紀錄<select data-inv-field="bagIndex"><option value="">不放入</option></select></label></p>';
 const bags=Array.from({length:bagCount},(_,index)=>({index}));
 if(!bags.length&&!Number.isSafeInteger(d.bagIndex))return "";
 if(extraDimensional.has(id))return '<p>禁止將異次元容器放入另一異次元容器；由 DM 處理其特殊效果。</p>';
 return '<label class="pr-inv-field">收納於次元袋（確認可以放入後選擇）<select data-inv-field="bagIndex"><option value="">不放入</option>'+(d.bagIndex!=null&&!bags[d.bagIndex]?'<option selected value="'+d.bagIndex+'">失效容器（請重新選擇）</option>':"")+bags.map(b=>'<option value="'+b.index+'"'+(d.bagIndex===b.index?' selected':'')+'>第 '+(b.index+1)+' 件次元袋</option>').join("")+'</select></label>'+field("單件體積（立方呎，未知留空）","volumeFt3",d.volumeFt3,'type="number" min="0" max="100000" step="any"')+'<p>取出物品需要使用動作；請由 DM 確認尺寸及其他異次元物品限制。未確認容量時不扣除重量。</p>';
}
function detachBag(s,index){
 const m=detailMap(s),next={...m};
 for(const [id,list] of Object.entries(m))if(Array.isArray(list))next[id]=list.map(d=>d&&bagIndex(d.bagIndex)===index?{...d,bagIndex:null}:d);
 s.gear.magicItemDetails=next;
 if(Array.isArray(s.gear.customInventory))s.gear.customInventory=s.gear.customInventory.map(d=>d&&bagIndex(d.bagIndex)===index?{...d,bagIndex:null}:d);
 if(s.gear.ordinaryInventoryDetails)s.gear.ordinaryInventoryDetails=Object.fromEntries(Object.entries(ordinaryDetails(s)).map(([k,d])=>[k,d&&bagIndex(d.bagIndex)===index?{...d,bagIndex:null}:d]));
}

function inventoryReadable(s){const w=weightSummary(s);return {自訂物品:customRows(s),已知重量磅:w.knownLb,重量未知件數:w.unknownQty,範圍:"原有魔法物品與自訂物品重量小計",負重概算:s?.ruleset==="2024"?carriedSummary(s):null}}
function add(s,id){
 if(!s?.cls||!s?.gear)return {ok:false,message:"請先選擇角色職業，再導入魔法物品"};
 const x=catalog().find(v=>v.id===id);if(!x)return {ok:false,message:"查無此魔法物品"};
 if(!allowed(s,id))return {ok:false,message:"此物品僅限 2024 5R 模式"};
 const list=owned(s),entry=list.find(v=>v.id===id);
 if(!entry&&list.length>=1000)return {ok:false,message:"物品種類已達上限 1000，請先整理背包"};
 if(entry){if(entry.qty>=99)return {ok:false,message:"同種物品最多紀錄 99 件"};if(s.ruleset==="2024"&&entry.qty===1&&resolvedAttunedCopy(s,id,1)===0)s.gear.magicAttunedCopy={...attunedCopyMap(s),[id]:0};entry.qty++}else list.push({id,qty:1});
 s.gear.magicItems=list;return {ok:true,message:"已導入"+titles[kind(x)]+"欄："+(zh(x).nameZh||x.name)};
}
function remove(s,id){if(!s?.gear)return false;const list=owned(s),row=list.find(x=>x.id===id);if(!row||scrollRecord(s,id,row.qty-1)?.locked)return false;const chosen=resolvedAttunedCopy(s,id,row.qty),wasAttuned=attuned(s).includes(id),armor=equippedArmor(s),shield=equippedShield(s);if(shield?.id===id&&shield.index===row.qty-1)return false;row.qty--;if(armor?.id===id&&armor.index===row.qty)s.gear.armor="";
 const copy={...attunedCopyMap(s)};
 if(wasAttuned&&chosen===row.qty){s.gear.magicAttuned=attuned(s).filter(x=>x!==id);delete copy[id]}
 else if(row.qty===0)delete copy[id];
 else if(wasAttuned&&chosen===null)copy[id]=null;
 s.gear.magicAttunedCopy=copy;if(id===bagId)detachBag(s,row.qty);s.gear.magicItems=list.filter(x=>x.qty>0);const m=detailMap(s);if(Object.hasOwn(m,id)){const next={...m};if(row.qty===0)delete next[id];else if(Array.isArray(next[id]))next[id]=next[id].slice(0,row.qty);s.gear.magicItemDetails=next}s.gear.magicAttuned=attuned(s);return true}
// EQUIP-003: reviewed canonical IDs and 2024 healing formulas.
const healingPotions=Object.freeze({
 "potion-of-healing|xdmg":{count:2,modifier:2},
 "potion-of-greater-healing|xdmg":{count:4,modifier:4},
 "potion-of-superior-healing|xdmg":{count:8,modifier:8},
 "potion-of-supreme-healing|xdmg":{count:10,modifier:20}
});
function housePotionEnabled(s){return window.HouseRulesP0?.enabled(s?.ruleset,s?.houseP0?.profile)===true}
function potionEnabled(s){return s?.ruleset==="2024"&&!s?.dlcId&&!s?.wowClassId}
function readyPotionCopy(s,id,qty){
 const stored=detailMap(s)[id];
 for(let i=qty-1;i>=0;i--)if(!Array.isArray(stored)||bagIndex(stored[i]?.bagIndex)===null)return i;
 return -1;
}
function playPotionHTML(s){
 if(!potionEnabled(s))return "";
 const house=housePotionEnabled(s);
 if(house&&!window.HouseRulesCombat5R)return "";
 const list=rows(s).filter(r=>Object.hasOwn(healingPotions,r.id));
 if(!list.length)return "";
 const disabled=s.play?.hp<=0;
 return '<details class="play-box" data-house-potions><summary><b>'+(house?"房規治療藥水":"治療藥水")+'（自己使用）</b></summary>'+
 '<p>'+(house?"戰鬥內外皆正常擲骰。可用附贈動作或主要動作喝藥水，每次消耗一瓶。":"以附贈動作喝下治療藥水，恢復 2d4＋2 點生命值；每次消耗一瓶。")+'</p>'+
 (disabled?'<p>目前 0 HP，不能自行喝藥水。</p>':"")+
 list.map(r=>{
  const ready=readyPotionCopy(s,r.id,r.qty)!==-1;
  return '<div class="ps-line"><b>'+esc(name(r.x))+' ×'+r.qty+'</b>'+
   (!ready?'<span>先從次元袋取出一瓶。</span>':"")+'<div class="ps-counter-actions">'+
   (house?[["bonus","附贈動作"],["action","主要動作（房規）"]]:[["bonus","附贈動作喝藥水"]]).map(([mode,label])=>'<button type="button" data-ps-action="house-potion" data-ps-key="'+esc(r.id)+'" data-potion-mode="'+mode+'"'+(!ready||disabled?" disabled":"")+'>'+label+'</button>').join("")+'</div></div>';
 }).join("")+'</details>';
}
function consumeHealingPotion(s,{id,mode,eligible,maxHp},options){
 const spec=healingPotions[id],combat=window.HouseRulesCombat5R,house=housePotionEnabled(s);
 if(!potionEnabled(s)||(house&&!combat)||(!house&&mode!=="bonus")||!Object.hasOwn(healingPotions,id)||eligible!==true||!s?.gear||!s?.play)return {ok:false,message:"此操作不適用或尚未確認合法"};
 if(!Number.isSafeInteger(s.play.hp)||s.play.hp<=0||!Number.isSafeInteger(maxHp)||s.play.hp>maxHp)return {ok:false,message:"目前無法自行使用藥水"};
 const q=owned(s).find(x=>x.id===id)?.qty||0;
 if(!q)return {ok:false,message:"沒有此藥水"};
 const index=readyPotionCopy(s,id,q);
 if(index===-1)return {ok:false,message:"請先從次元袋取出一瓶藥水"};
 try{
  const draft={...s,gear:JSON.parse(JSON.stringify(s.gear)),play:JSON.parse(JSON.stringify(s.play))};
  const key="magic:"+id,bag=draft.gear.purchases||(draft.gear.purchases={});
  const paid=bag[key]??0,ledger=draft.gear.shopLedger||[];
  if(!Number.isSafeInteger(paid)||paid<0||paid>q||!Array.isArray(ledger)||ledger.filter(x=>x?.id===key).length>paid)throw new Error("購買收據與持有數量不一致，請由 DM 整理");
  if(index!==q-1){
   // Healing potions do not attune. Move only this copy to the existing
   // tail-removal position, preserving all other copies in their old order.
   const stored=detailMap(draft)[id].slice(0,q);
   stored.push(...stored.splice(index,1));
   draft.gear.magicItemDetails[id]=stored;
  }
  if(!remove(draft,id))throw new Error("找不到藥水");
  if(paid){
   if(paid===1)delete bag[key];else bag[key]=paid-1;
   const last=ledger.findLastIndex(x=>x?.id===key);
   if(last>=0)ledger.splice(last,1);
   draft.gear.shopLedger=ledger;
  }
  let result;
  if(house){
   result=combat.potionHealing({ruleset:s.ruleset,profile:s.houseP0.profile},{mode,eligible:true,currentHp:s.play.hp,maxHp,healingDice:[{count:spec.count,faces:4}],modifier:spec.modifier},options);
  }else{
   const expression=spec.count+"d4+"+spec.modifier;
   const receipt=typeof options?.rollReceipt==="function"?options.rollReceipt(expression):window.SharedDiceCore?.roll(expression,options);
   if(!receipt||!Number.isSafeInteger(receipt.total)||receipt.total<spec.count+spec.modifier||receipt.total>spec.count*4+spec.modifier)throw new Error("藥水擲骰紀錄不正確");
   result={status:"resolved",rawHealing:receipt.total,healing:Math.max(0,Math.min(receipt.total,maxHp-s.play.hp)),consumePotion:true,receipt};
  }
  if(result.status!=="resolved"||!result.consumePotion)throw new Error("藥水未成功使用");
  draft.play.hp+=result.healing;
  const potionName=name(catalog().find(x=>x.id===id));
  s.gear=draft.gear;s.play=draft.play;
  return {ok:true,...result,name:potionName,retiredPurchase:paid>0};
 }catch(e){return {ok:false,message:e.message||"藥水使用失敗"}}
}
// EQUIP-003/AUDIT-001: cooldown belongs to the physical scroll copy.
function scrollRank(id){
 if(id==="spell-scroll-cantrip|xdmg")return 0;
 const m=/^spell-scroll-level-([1-9])\|xdmg$/.exec(id);
 return m?Number(m[1]):null;
}
function scribeRecordFrom(raw,id){
 const r=raw?.scribeScroll;
 if(!r||r.source!=="srd52-scribe"||typeof r.uid!=="string"||!r.uid||r.uid.length>80||r.rank!==scrollRank(id)||!Number.isSafeInteger(r.casterLevel)||r.casterLevel<1||r.casterLevel>20||!Number.isSafeInteger(r.dc)||r.dc<1||r.dc>40||!Number.isSafeInteger(r.attack)||r.attack< -10||r.attack>40)return null;
 const canonical=window.HouseRulesP0?.professionOfficialRecipes?.find(x=>x.output?.id===id&&x.output?.scribe?.spellId===r.spellId)?.output?.scribe;
 if(!canonical||canonical.rank!==r.rank||canonical.spell!==r.spell)return null;
 return {source:r.source,uid:r.uid,spellId:r.spellId,spell:r.spell,rank:r.rank,casterLevel:r.casterLevel,dc:r.dc,attack:r.attack};
}
function scribeRecord(s,id,index){
 return s?.ruleset==="2024"&&!s?.dlcId&&!s?.wowClassId?scribeRecordFrom(detailMap(s)[id]?.[index],id):null;
}
function addScribedScroll(s,id,metadata){
 if(s?.ruleset!=="2024"||s?.dlcId||s?.wowClassId||!s.gear)return {ok:false,message:"此抄寫功能僅限 5R"};
 const rec={...metadata,source:"srd52-scribe",uid:crypto.randomUUID()};
 if(!scribeRecordFrom({scribeScroll:rec},id))return {ok:false,message:"抄寫法術、環階或施法數值無法核對"};
 const index=owned(s).find(x=>x.id===id)?.qty||0;
 const result=add(s,id);if(!result.ok)return result;
 const map=detailMap(s),list=Array.from({length:index+1},(_,i)=>({...map[id]?.[i]}));
 list[index]={scribeScroll:rec};s.gear.magicItemDetails={...map,[id]:list};
 return {...result,uid:rec.uid,index};
}
function scrollRecord(s,id,index){
 if(scrollRank(id)===null)return null;
 const raw=detailMap(s)[id]?.[index],rec=raw?.houseScroll,scribe=scribeRecord(s,id,index);
 if(raw?.scribeScroll&&!scribe)return {uid:"invalid-scribe",spell:"待核抄寫紀錄",locked:true};
 if(scribe)return {...scribe,scribeSource:true,locked:rec?.uid===scribe.uid&&rec.locked===true};
 return rec&&typeof rec.uid==="string"&&typeof rec.spell==="string"?rec:null;
}
function consumeScribedScroll(s,{id,index,spellId,confirmed}={}){
 const rec=scribeRecord(s,id,index),q=owned(s).find(x=>x.id===id)?.qty||0;
 if(!rec||confirmed!==true||rec.spellId!==spellId||!Number.isSafeInteger(index)||index<0||index>=q||scrollRecord(s,id,index)?.locked||copyDetails(s,id,index)?.bagIndex!=null)return {ok:false,message:"此張卷軸未確認、冷卻或收納中"};
 const key="magic:"+id,paid=s.gear.purchases?.[key]??0;
 if(!Number.isSafeInteger(paid)||paid<0||paid>=q||!Array.isArray(s.gear.shopLedger||[])||(s.gear.shopLedger||[]).filter(x=>x?.id===key).length>paid)return {ok:false,message:"購買卷軸與抄寫副本數量不符，未移除"};
 const draft={...s,gear:JSON.parse(JSON.stringify(s.gear)),play:JSON.parse(JSON.stringify(s.play||{}))};
 const map=detailMap(draft),list=Array.from({length:q},(_,i)=>({...map[id]?.[i]}));list.push(list.splice(index,1)[0]);draft.gear.magicItemDetails={...map,[id]:list};
 if(!remove(draft,id))return {ok:false,message:"無法移除此張卷軸"};
 delete draft.play.undo;s.gear=draft.gear;s.play=draft.play;
 return {ok:true,uid:rec.uid};
}
function scribeSummary(rec){
 return rec?rec.spell+"（"+(rec.rank===0?"戲法":rec.rank+" 環")+"） · 抄寫者 Lv"+rec.casterLevel+" · 豁免 DC "+rec.dc+"／法術攻擊 "+(rec.attack>=0?"+":"")+rec.attack:"";
}
function scribedScrollHTML(s,r){
 if(s.ruleset!=="2024"||s.dlcId||s.wowClassId||scrollRank(r.id)===null)return "";
 const copies=Array.from({length:r.qty},(_,i)=>({i,rec:scribeRecord(s,r.id,i)})).filter(x=>x.rec);
 if(!copies.length)return "";
 return '<div data-scribed-scrolls><p>玩家抄寫的卷軸：本張依抄寫者法術數值（戲法依抄寫者等級），上方通用卷軸表不替代此紀錄。須符合原版職業法術列表、施法時間等條件；超環級須完成原版施法屬性檢定（DC 10＋環階）。本網站不代擲、不自動施法。</p>'+copies.map(({i,rec})=>'<div data-scribed-scroll-copy="'+esc(r.id)+':'+i+'"><b>第 '+(i+1)+' 張：'+esc(scribeSummary(rec))+'</b> <button type="button" data-scribe-consume="'+esc(r.id)+'" data-copy-index="'+i+'">確認已使用此卷軸</button></div>').join("")+'</div>';
}
function playScrollHTML(s){
 if(!housePotionEnabled(s)||!window.HouseRulesCombat5R)return "";
 const list=rows(s).filter(r=>scrollRank(r.id)!==null);
 if(!list.length)return "";
 return '<details class="play-box" data-house-scrolls><summary><b>房規跨列表法術卷軸</b></summary><p>先確認實際卷軸法術、合法施法、職業列表及特殊能力。自己列表與超環級依原規則，不使用此入口。成功耗卷、自然1損毀、普通失敗鎖定該張卷軸。冷卻只能依 DM 核定的長休事件解除；本機尚不支援跨角色移轉。</p>'+
 list.map(r=>'<div class="ps-line"><b>'+esc(name(r.x))+' ×'+r.qty+'</b><span>奧秘 DC '+(10+scrollRank(r.id))+'</span>'+
 Array.from({length:r.qty},(_,i)=>{
  const rec=scrollRecord(s,r.id,i),attrs=' data-ps-key="'+esc(r.id)+'" data-scroll-index="'+i+'"';
  return '<div data-house-scroll-copy="'+esc(r.id)+':'+i+'"><p>第 '+(i+1)+' 張'+(rec?' · '+esc(rec.spell)+' · '+esc(rec.uid.slice(0,8)):"")+(rec?.locked?' · 長休冷卻（不可移除或退款）':"")+'</p>'+
  (rec?.locked?'<button type="button" data-ps-action="house-scroll-unlock"'+attrs+'>DM 確認長休解除</button>':
  '<label>其他優劣勢 <select data-scroll-adv><option value="normal">無</option><option value="advantage">優勢</option><option value="disadvantage">劣勢</option><option value="both">兩者皆有</option></select></label> <button type="button" data-ps-action="house-scroll"'+attrs+(s.play?.hp<=0?' disabled':'')+'>嘗試跨列表施法</button>')+'</div>';
 }).join("")+'</div>').join("")+'</details>';
}
function attemptScroll(s,{id,index,spell,spellId,eligible,hasSpellcasting,arcanaModifier,advantage=false,disadvantage=false},options){
 const rank=scrollRank(id),combat=window.HouseRulesCombat5R;
 if(!housePotionEnabled(s)||!combat||rank===null||eligible!==true||!s?.gear||!s?.play||!(s.play.hp>0))return {ok:false,message:"未確認合法施法或目前無法施法"};
 const q=owned(s).find(x=>x.id===id)?.qty||0;
 if(!Number.isInteger(index)||index<0||index>=q||copyDetails(s,id,index)?.bagIndex!=null)return {ok:false,message:"找不到可取用的卷軸副本"};
 const old=scrollRecord(s,id,index);
 if(old?.locked)return {ok:false,message:"這張卷軸尚在長休冷卻"};
 if(typeof spell!=="string"||!spell.trim()||spell.length>200||old&&(old.spellId?old.spellId!==spellId:old.spell!==spell))return {ok:false,message:"須使用此卷軸已確認的法術"};
 try{
  const draft={...s,gear:JSON.parse(JSON.stringify(s.gear)),play:JSON.parse(JSON.stringify(s.play))};
  const map=detailMap(draft),list=Array.from({length:q},(_,i)=>({...map[id]?.[i]}));
  const key="magic:"+id,bag=draft.gear.purchases||(draft.gear.purchases={});
  const paid=bag[key]??0,ledger=draft.gear.shopLedger||[];
  if(!Number.isSafeInteger(paid)||paid<0||paid>q||old?.scribeSource&&paid>=q||!Array.isArray(ledger)||ledger.filter(x=>x?.id===key).length>paid)throw Error("購買收據與持有數量不一致");
  const rec=old||{uid:crypto.randomUUID(),spell,locked:false};
  const result=combat.crossListScroll({ruleset:s.ruleset,profile:s.houseP0.profile},{spellLevel:rank,eligible:true,hasSpellcasting,arcanaModifier,advantage,disadvantage,scrollLocked:false},options);
  if(result.status!=="success"&&result.status!=="failure")throw Error("卷軸未完成判定");
  list[index]={...list[index],houseScroll:{...rec,locked:result.scrollLongRestCooldown===true}};
  if(result.consumeScroll){
   // Remove exactly the selected scroll. Preserve order and metadata of every other copy.
   if(catalog().find(x=>x.id===id)?.attunement)throw Error("特殊卷軸請另依物品規則");
   const chosen=list.splice(index,1)[0];list.push(chosen);
   draft.gear.magicItemDetails={...map,[id]:list};
   if(!remove(draft,id))throw Error("無法消耗卷軸");
   if(paid&&!old?.scribeSource){
    if(paid===1)delete bag[key];else bag[key]=paid-1;
    const last=ledger.findLastIndex(x=>x?.id===key);if(last>=0)ledger.splice(last,1);
    draft.gear.shopLedger=ledger;
   }
  }else draft.gear.magicItemDetails={...map,[id]:list};
  // An earlier HP-only/inventory undo cannot erase a subsequent dice outcome.
  delete draft.play.undo;
  s.gear=draft.gear;s.play=draft.play;
  return {ok:true,...result,uid:rec.uid,spell};
 }catch(e){return {ok:false,message:e.message||"卷軸判定失敗"}}
}
function unlockScroll(s,{id,index,event,confirmed}){
 if(!housePotionEnabled(s)||confirmed!==true||typeof event!=="string"||!event.trim()||event.length>200)return {ok:false,message:"需由 DM 核定長休事件"};
 const rec=scrollRecord(s,id,index),copy=copyDetails(s,id,index);
 if(!rec?.locked||!copy)return {ok:false,message:"找不到冷卻中的卷軸"};
 const map=detailMap(s),list=map[id].slice();
 list[index]={...list[index],houseScroll:{...rec,locked:false,lastUnlock:event.trim()}};
 s.gear={...s.gear,magicItemDetails:{...map,[id]:list}};
 s.play={...s.play};delete s.play.undo;
 return {ok:true,uid:rec.uid};
}
function actionHTML(s,x){if(!allowed(s,x.id))return "";const q=owned(s).find(e=>e.id===x.id)?.qty||0;return '<button type="button" class="pr-magic-add" data-magic-add="'+esc(x.id)+'">＋ 導入'+titles[kind(x)]+'欄</button><span class="pr-magic-count" data-magic-count="'+esc(x.id)+'">'+(q?"已持有 ×"+q:"尚未持有")+'</span>'}
// Use the existing feature semantic renderer rather than inventing item-specific colors.
function semanticRule(raw){return typeof featureSemanticHTML5R==="function"?featureSemanticHTML5R(String(raw??""),false):esc(raw)}
function fullRule(x){const a=zh(x).sectionsZh||[];return a.length?a.map(v=>'<div class="pr-rule">'+(v.h?'<b>'+esc(v.h)+'</b> ':'')+'<span>'+semanticRule(v.t||"")+'</span>'+(typeof conditionCardsHTML5R==="function"?conditionCardsHTML5R(v.t,{edition:"2024"}):"")+'</div>').join(""):'<p>此項暫無繁中規則說明；請核對 2024 地下城主指南。</p>'}
function field(label,key,value,attrs=""){return '<label class="pr-inv-field">'+label+'<input data-inv-field="'+key+'" value="'+esc(value??"")+'" '+attrs+'></label>'}
const modeLabel=(id,v)=>v==="orbit"?"已完成魔法動作，環繞頭部（最多三顆）":v==="held-intact"?"實際持用，已確認額外魔法能力仍有效":v==="held"?(id==="staff-of-power|xdmg"?"實際持用；額外魔法能力未確認／已喪失":"實際持用"):"未啟動";
 function modeEditor(s,r,d){const modes=s.ruleset==="2024"?modesFor(r.id):[];return modes.length?'<label class="pr-inv-field">依物品規則確認實際狀態<select data-inv-field="effectMode">'+["",...modes].map(v=>'<option value="'+v+'"'+(d.effectMode===v?' selected':'')+'>'+esc(modeLabel(r.id,v))+'</option>').join("")+'</select></label>':'<label class="pr-inv-field"><span><input data-inv-field="worn" type="checkbox"'+(d.worn?' checked':"")+'> 標記穿戴／持用（獨立於同調）</span></label>'}
 function copyEditor(s,r){
 const d=copyDetails(s,r.id,0);
 const options=Array.from({length:r.qty},(_,i)=>'<option value="'+i+'">第 '+(i+1)+' 件</option>').join("");
 return '<details class="pr-inv-copy"><summary>個別穿戴、重量與充能紀錄</summary><div data-magic-copy-editor="'+esc(r.id)+'"><label class="pr-inv-field">選擇副本<select data-magic-copy-choice>'+options+'</select></label>'+field("重量（磅，未知可留空）","weightLb",d.weightLb,'type="number" min="0" max="100000" step="any"'+(d.fixedWeight?' readonly':""))+
 (r.id===apparatusId?'<p>依 5R SRD 5.2.1，裝置固定重 500 磅（大型物件）。</p>':d.fixedWeight&&r.id!==bagId?'<p>依原裝備重量，固定 '+d.weightLb+' 磅。</p>':d.fixedWeight?'<p>次元袋本身固定重 5 磅，容量上限 500 磅且 64 立方呎；容量紀錄請見背包區；移除次元袋會解除其內容物收納標記，不會擅自刪除內容物。</p>':"")+
 field("其他收納位置（備註）","container",d.container,'maxlength="80"')+bagFields(s,d,r.id)+field("備註","notes",d.notes,'maxlength="500"')+modeEditor(s,r,d)+
 (attuned(s).includes(r.id)&&(r.qty>1||resolvedAttunedCopy(s,r.id)===null)?'<label class="pr-inv-field"><span><input data-inv-field="attunedCopy" type="checkbox"'+(d.attunedCopy?' checked':"")+'> 確認此件為已同調副本（同種只能同調一件；切換須符合 DM 裁定）</span></label>':"")+
 (protectionRules[r.id]?'<p>'+esc(protectionRules[r.id].name)+'：穿戴且同調時 '+(protectionRules[r.id].mode?'請明確確認實際持用／環繞，並依規則處理同調及充能。':protectionRules[r.id].unarmored?'未穿甲且未使用盾牌，AC +2。':'AC 與所有豁免 +1。')+'</p>'+(Number(s.gear.miscAC)||0?'<label class="pr-inv-field"><span><input data-inv-field="reviewMiscAC" type="checkbox"'+(d.miscACReview===miscAcSignature(s)&&!miscProtectionDuplicate(s,r.id)?' checked':"")+(miscProtectionDuplicate(s,r.id)?' disabled':"")+'> 我確認其他 AC 加值不包含此物品</span></label>':""):"")+
 (d.maxCharges!==null?field("目前充能（上限 "+d.maxCharges+"；未知可留空）","charges",d.charges,'type="number" min="0" max="'+d.maxCharges+'" step="1"')+'<p>依此物品規則記錄消耗及恢復；不會自動補滿。</p>':"")+'<button type="button" class="pr-magic-attune" data-inv-save-copy>儲存此副本</button></div></details>';
}
const CUSTOM_KIND_LABELS={magic:"自訂魔法物品",gear:"一般物品",treasure:"財物"};
const CUSTOM_RARITY_LABELS={common:"普通",uncommon:"非凡",rare:"稀有","very rare":"非常稀有",legendary:"傳奇",artifact:"神器"};
function customEditor(s,r={}){
 return '<div data-inv-custom="'+esc(r.id||"")+'">'+field("名稱","name",r.name,'maxlength="80"')+field("數量","qty",r.qty??1,'type="number" min="1" max="9999" step="1"')+
 '<label class="pr-inv-field">種類<select data-inv-field="kind">'+Object.entries(CUSTOM_KIND_LABELS).map(([v,l])=>'<option value="'+v+'"'+((r.kind||"gear")===v?" selected":"")+'>'+l+'</option>').join("")+'</select></label>'+
 '<label class="pr-inv-field">稀有度（魔法物品）<select data-inv-field="rarity"><option value="">未定</option>'+Object.entries(CUSTOM_RARITY_LABELS).map(([v,l])=>'<option value="'+v+'"'+(r.rarity===v?" selected":"")+'>'+l+'</option>').join("")+'</select></label>'+
 '<label class="pr-inv-field"><span><input data-inv-field="attunement" type="checkbox"'+(r.attunement?" checked":"")+'> 需要同調（魔法物品）</span></label>'+
 '<label class="pr-inv-field"><span><input data-inv-field="attuned" type="checkbox"'+(r.attuned?" checked":"")+'> 已同調（計入同調上限）</span></label>'+
 field("估值（金幣／件，財物）","valueGp",r.valueGp,'type="number" min="0" max="1000000000" step="1"')+
 field("單件重量（磅，未知可留空）","weightLb",r.weightLb,'type="number" min="0" max="100000" step="any"')+field("其他收納位置（備註）","container",r.container,'maxlength="80"')+bagFields(s,r)+field("備註／DM 自訂效果","notes",r.notes,'maxlength="500"')+
 '<button type="button" class="pr-magic-attune" data-inv-save-custom>'+(r.id?"儲存修改":"新增自訂物品")+'</button>'+(r.id?' <button type="button" class="pr-magic-remove" data-inv-remove-custom>移除</button>':"")+
 (r.id&&r.kind==="treasure"&&Number(r.valueGp)>0?' <button type="button" class="pr-magic-attune" data-inv-sell-custom>變賣（取得 '+(r.valueGp*r.qty)+' 金幣）</button>':"")+'</div>';
}
function ordinaryRowHTML(s,r,bagCount){
 const caption=esc(r.name)+' ×'+r.qty+'：'+(r.weightLb===null?'重量未知':Number((r.qty*r.weightLb).toFixed(3))+' 磅')+'（'+esc(r.source)+(r.manualWeight?'・DM 核定':'')+'）';
 if(r.professionStock)return '<div data-inv-profession-stock="'+esc(r.key)+'">'+caption+'<p>數量由製作配方圖鑑管理；重量及收納待核定。</p></div>';
 const controls=(r.canonicalWeight===null?field("DM 核定單件重量（磅）","weightLb",r.manualWeight?r.weightLb:null,'type="number" min="0" max="100000" step="any"'):"")+(r.canStore?bagFields(s,r,"",bagCount):'<p>配置中的武器／護甲／盾牌須先卸下，才能收納。</p>');
 if(r.canonicalWeight!==null&&(!r.canStore||!bagCount))return '<div>'+caption+'</div>';
 return '<details data-inv-normal="'+esc(r.key)+'"><summary>'+caption+'</summary><div>'+controls+'<button type="button" data-inv-save-normal>儲存重量／收納</button></div></details>';
}
function customHTML(s){
 const rows=customRows(s),summary=weightSummary(s),load=carriedSummary(s);
 return '<section class="pr-inv-custom"><div class="pt">背包／自訂物品</div><p>魔法與自訂物品已知重量：'+Number(summary.knownLb.toFixed(3))+' 磅'+(summary.unknownQty?'；'+summary.unknownQty+' 件重量未知':'')+'。不含其他裝備與財物，不是完整負重。</p><p>一般裝備依現有配置、購買紀錄、裝備文字及已登記採集素材概算；無法辨識的項目不當成零。自訂效果由 DM 判定。</p>'+ (s.ruleset==="2024"?'<div data-inventory-carried><b>'+esc(carriedText(s,load))+'</b>'+load.bags.map(b=>'<details><summary>'+esc(bagLabel(b))+'</summary><p>'+esc(b.contents.map(d=>d.name+" ×"+d.qty).join("、")||"空袋")+'</p></details>').join("")+'<details><summary>一般裝備重量明細</summary>'+load.normal.rows.map(r=>ordinaryRowHTML(s,r,load.bags.length)).join("")+'</details></div>':"")+' '+
 rows.map(r=>'<details><summary>'+esc(r.name)+' ×'+r.qty+(r.weightLb===null?' · 重量未知':' · '+r.weightLb+' 磅／件')+(r.kind==='magic'?' · 自訂魔法物品'+(r.rarity?' · '+CUSTOM_RARITY_LABELS[r.rarity]:'')+(r.attunement?(r.attuned?' · 已同調':' · 需同調（未同調）'):' · 無須同調'):r.kind==='treasure'?' · 財物'+(r.valueGp!=null?' · 估值 '+r.valueGp+' 金幣／件':' · 未填估值'):'')+'</summary>'+customEditor(s,r)+'</details>').join("")+
 '<details><summary>＋ 新增自訂物品</summary>'+customEditor(s)+'</details></section>';
}
function attuneRequirement(x){
 if(!x.attunement)return "無須同調";
 const requirement=String(zh(x).attunementTextZh||x.attunementText||"").trim();
 return !requirement||requirement==="需要同調"?"需要同調":"需要同調："+requirement;
}
const coloredBonus=(label,n,category)=>'<strong class="rule-em rule-em-'+category+'">'+esc(label)+' +'+n+'</strong>';
function protectionStatusHTML(s,r,projection){
 const rule=protectionRules[r.id];if(!rule||s.ruleset!=="2024")return "";
 const chosen=resolvedAttunedCopy(s,r.id,r.qty),index=chosen??(r.qty===1?0:null);
 const d=index===null?null:copyDetails(s,r.id,index),actual=projection.items.find(x=>x.id===r.id);
 const potential=[rule.ac?coloredBonus("護甲等級（AC）",rule.ac,"number"):"",rule.saves?coloredBonus("所有豁免",rule.saves,"check"):"",rule.spellAttack?coloredBonus("法術攻擊",rule.spellAttack,"check"):"",rule.spellSaveAdvantage?"僅對法術豁免具優勢":""].filter(Boolean).join("　");
 const applied=actual?[actual.ac?coloredBonus("護甲等級（AC）",actual.ac,"number"):"",actual.saves?coloredBonus("所有豁免",actual.saves,"check"):"",actual.spellAttack?coloredBonus("法術攻擊",actual.spellAttack,"check"):"",rule.spellSaveAdvantage?"僅對法術豁免具優勢":""].filter(Boolean).join("　"):"";
 const condition=rule.mode==="orbit"?"同調且實際環繞頭部（最多三顆）":rule.staff?"由術士、邪術師或法師同調且實際持用"+(rule.mode==="held-intact"?"，確認額外魔法能力仍有效":""):rule.unarmored?"同調且穿戴、未穿甲且未使用盾牌":"同調且穿戴";
 const status=!attuned(s).includes(r.id)?"尚未同調":chosen===null?"尚未確認同調副本":rule.staff&&!staffAllowed(s)?"職業不符合同調條件":rule.mode&&d?.effectMode!==rule.mode?"尚未確認實際生效條件":!d?.worn?"尚未穿戴／持用":d.bagIndex!==null?"仍在收納容器中":actual?"已套用符合條件的加值":"條件未滿足";
 const notes=projection.notes.filter(t=>t.includes(rule.name));
 return '<div class="pr-magic-effect" data-magic-protection-state="'+(actual?"active":"inactive")+'"><div><b>規則效果：</b>'+potential+'</div><div><b>生效條件：</b>'+esc(condition)+'</div><div><b>目前狀態：</b>'+esc(status)+'</div><div data-magic-applied><b>實際生效：</b>'+(applied||"尚未套用")+'</div>'+notes.map(n=>'<p>'+esc(n)+'</p>').join("")+(rule.mode?'<p>請展開個別紀錄，確認實際持用／環繞狀態。</p>':d?'<button type="button" class="pr-magic-attune" data-magic-quick-wear="'+esc(r.id)+'" data-copy-index="'+index+'"'+(!d.worn&&d.bagIndex!==null?' disabled':"")+'>'+ (d.worn?"卸下／停止持用":"穿戴／持用")+'</button>':"")+'</div>';
}
function render(s,group){
 if(group!=="weapon")return "";
 const all=rows(s),current=attuned(s),limit=attuneLimit(s),protection=protectionModifiers(s);if(s?.ruleset==="2014"&&!all.length&&!customRows(s).length)return "";
 const attunedTotal=current.length+customAttunedCount(s);
 const header='<div class="play-box" data-magic-inventory><div class="pt">魔法物品與同調管理</div><p>同調 '+attunedTotal+' / '+limit+' 件'+(attunedTotal>limit?' · 已超過上限，請先解除同調':'')+'</p><p>請由魔法物品圖鑑導入戰利品，或由商店購買；同調不等於穿戴。</p><button type="button" class="pr-magic-attune" data-magic-open-reference>查詢／新增魔法物品</button>';
 if(!all.length)return header+'<p>尚未持有魔法物品。</p>'+customHTML(s)+'</div>';
 const a=all.slice().sort((a,b)=>Number(current.includes(b.id))-Number(current.includes(a.id))||Number(!!b.x.attunement)-Number(!!a.x.attunement));
 const labels={weapon:"魔法武器",armor:"魔法護甲與盾牌",equipment:"魔法裝備／消耗品"};
 return header+'<p>持有合計 '+a.reduce((n,r)=>n+r.qty,0)+' 件</p>'+Object.keys(labels).map(k=>{const items=a.filter(r=>r.group===k);return items.length?'<div class="pr-magic-box"><div class="pt">'+labels[k]+'</div>'+items.map(r=>{
  const x=r.x,on=current.includes(r.id),copies=copyRecords(s,x,r.qty),worn=copies.filter(d=>d.worn).length,attuneBtn=x.attunement?'<p class="pr-attune-status">同調狀態：<b>'+(on?"已同調":"未同調")+'</b>（'+attunedTotal+'/'+limit+'） <button type="button" class="pr-magic-attune" data-magic-attune="'+esc(r.id)+'">'+(on?"解除同調":"標記同調")+'</button></p>':"",n=[x.bonusWeapon?"武器加值："+x.bonusWeapon:"",x.bonusAc!=null?"護甲加值："+x.bonusAc:"",x.charges!=null?"充能數："+x.charges:""].filter(Boolean).join(" · ");
  return '<details class="pr-magic-owned" data-magic-owned-id="'+esc(r.id)+'"><summary><b>'+esc(name(x))+'</b><span>×'+r.qty+' · '+esc(x.rarity)+" · "+titles[r.group]+(x.attunement?(on?" · 已同調":" · 待同調"):" · 無須同調")+(worn?" · 已穿戴／持用 "+worn+" 件":" · 未穿戴／持用")+'</span></summary><div class="pr-magic-detail"><p>來源：2024 地下城主指南'+(x.page?" 第 "+x.page+" 頁":"")+' · ID：'+esc(x.id)+'</p>'+'<p data-magic-attune-requirement><b>同調需求：</b>'+semanticRule(attuneRequirement(x))+'</p>'+(n?'<p>'+semanticRule(n)+'</p>':"")+protectionStatusHTML(s,r,protection)+fullRule(x)+configuredWeaponLines(s,activeWeaponResolver(s)).filter(w=>w.magicId===x.id).map(w=>'<p>已配置 '+esc(w.name)+'：命中 '+(w.atk>=0?'+':'')+w.atk+' · '+esc(w.dmg)+'；'+esc(w.note)+'</p>').join("")+attuneBtn+scribedScrollHTML(s,r)+copyEditor(s,r)+'<button type="button" class="pr-magic-remove" data-magic-remove="'+esc(x.id)+'">移除最後 1 件</button></div></details>';
 }).join("")+'</div>':""}).join("")+customHTML(s)+'<p class="pr-magic-warning">已驗證的條件效果會依實際穿戴及同調狀態計算；其餘效果仍由 DM 依規則判定。</p></div>';
}
function readable(s){return rows(s).map(({x,qty,group})=>({id:x.id,名稱:name(x),數量:qty,分類:titles[group],稀有度:x.rarity,需要同調:!!x.attunement,已同調:attuned(s).includes(x.id),同調副本:resolvedAttunedCopy(s,x.id,qty),來源:x.source,頁碼:x.page||null,基礎物品:x.baseItem||null,個別紀錄:copyRecords(s,x,qty),配置攻擊:configuredWeaponLines(s,activeWeaponResolver(s)).filter(w=>w.magicId===x.id).map(w=>({副本:w.copyIndex+1,命中:w.atk,傷害:w.dmg,備註:w.note})),規則:(zh(x).sectionsZh||[]).map(v=>(v.h?v.h+"：":"")+(v.t||"")).join("\n")}))}
function equipmentText(s){const magic=["weapon","armor","equipment"].map(g=>{const a=rows(s).filter(r=>r.group===g);return a.length?({weapon:"魔法武器",armor:"魔法護甲",equipment:"魔法物品"}[g]+"："+a.map(r=>(zh(r.x).nameZh||r.x.name)+(r.qty>1?" ×"+r.qty:"")).join("、")):""}).filter(Boolean).join("\n");const copyNotes=rows(s).flatMap(({x,qty})=>copyRecords(s,x,qty).filter(d=>d.worn||d.attunedCopy||d.charges!==null||d.container||d.notes||d.bagIndex!==null||d.scribeScroll).map(d=>(zh(x).nameZh||x.name)+" #"+(d.index+1)+"："+[modesFor(x.id).length?modeLabel(x.id,d.effectMode):d.worn?"已標記穿戴／持用":"",d.attunedCopy?"已同調副本":"",d.charges!==null?"充能 "+d.charges+"/"+d.maxCharges:"",d.bagIndex!==null?"次元袋 #"+(d.bagIndex+1):"",d.container,d.notes,scribeSummary(d.scribeScroll)].filter(Boolean).join("；")));
 const custom=customRows(s).map(r=>r.name+" ×"+r.qty+(r.weightLb==null?"（重量未知）":"（"+r.weightLb+" 磅／件）")+(r.bagIndex!==null?"；次元袋 #"+(r.bagIndex+1):"")+(r.container?"；"+r.container:"")+(r.notes?"；"+r.notes:""));const configured=configuredWeaponLines(s,activeWeaponResolver(s)).map(w=>w.name+"：命中 "+(w.atk>=0?"+":"")+w.atk+"，"+w.dmg);return [magic,s?.ruleset==="2024"&&(owned(s).some(x=>x.id===bagId)||Object.keys(ordinaryDetails(s)).length)?carriedText(s):"",configured.length?"配置魔法武器："+configured.join("、"):"",copyNotes.length?"個別紀錄："+copyNotes.join("、"):"",custom.length?"自訂物品："+custom.join("、"):""].filter(Boolean).join("\n")}
function activeWeaponResolver(s){return typeof S!=="undefined"&&s===S&&typeof weaponLine==="function"?weaponLine:null;}
// Only reviewed fixed-base items with unconditional numeric weapon bonuses are projected.
function configuredWeaponLines(s,resolve){
 if(s?.ruleset!=="2024"||typeof resolve!=="function")return [];
 const verified={"staff-of-power|xdmg":"木杖","staff-of-the-magi|xdmg":"木杖","staff-of-striking|xdmg":"木杖","staff-of-thunder-and-lightning|xdmg":"木杖","dagger-of-venom|xdmg":"匕首","mace-of-smiting|xdmg":"釘頭錘","blackrazor|xdmg":"巨劍","wave|xdmg":"三叉戟","sword-of-answering|xdmg":"長劍"};
 const out=[];
 for(const row of rows(s)){
  const x=row.x,base=verified[x.id]||plus(x.id)?.baseName,bonus=Number(x.bonusWeapon);if(!base||!Number.isInteger(bonus)||bonus<1||bonus>3)continue;
  if(x.attunement&&resolvedAttunedCopy(s,x.id,row.qty)===null)continue;
  const w=resolve(base);if(!w)continue;
  const m=w.w[2].match(/^(\d+d\d+|\d+)\s*(\S+)$/);if(!m)continue;
  for(const d of copyRecords(s,x,row.qty)){
   if(!d.worn||d.bagIndex!==null||x.attunement&&!d.attunedCopy)continue;
   if(protectionRules[x.id]?.staff&&(!staffAllowed(s)||!modesFor(x.id).includes(d.effectMode)))continue;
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
  const qty=row.qty-configured.filter(w=>w.magicId===row.id).length;if(qty>0)out.push({name:name(row.x)+(qty>1?" ×"+qty:""),attack:null,damage:"",type:"",property:"魔法武器",notes:"未配置或特殊效果需核對；"+(plus(row.id)?"5R SRD 5.2.1":"2024 地下城主指南")+(row.x.page?" P."+row.x.page:"")});
 }
 return out;
}
window.MagicItemImport5R=Object.freeze({normalize,rows,add,remove,attuned,attuneLimit,attuneRequirement,setAttuned,resolvedAttunedCopy,copyDetails,setCopyDetails,customRows,setCustom,removeCustom,setOrdinaryDetails,reconcileOrdinaryDetails,weightSummary,normalWeightSummary,bagSummary,carriedSummary,carriedText,ordinaryPlacementText,inventoryReadable,protectionModifiers,adjustCharges,playChargeHTML,playPotionHTML,consumeHealingPotion,playScrollHTML,attemptScroll,unlockScroll,scrollRecord,scrollRank,scribeRecord,addScribedScroll,consumeScribedScroll,actionHTML,render,readable,equipmentText,configuredWeaponLines,weaponRows,equippedArmor,clearEquippedArmor,reconcileArmor,commitArmorCopy,retainGrantedArmor,equippedShield,clearEquippedShield,reconcileShield,retainGrantedShield,shieldSource,normalizeShieldSource,setOrdinaryShield});
function editorValues(el){return Object.fromEntries([...el.querySelectorAll("[data-inv-field]")].map(x=>[x.dataset.invField,x.type==="checkbox"?x.checked:x.value]))}
function fillCopyEditor(el){
 const d=copyDetails(S,el.dataset.magicCopyEditor,Number(el.querySelector("[data-magic-copy-choice]").value));if(!d)return;
 for(const input of el.querySelectorAll("[data-inv-field]")){const value=el.dataset.magicCopyEditor===apparatusId&&input.dataset.invField==="bagIndex"?"":input.dataset.invField==="reviewMiscAC"?d.miscACReview===miscAcSignature(S)&&!miscProtectionDuplicate(S,el.dataset.magicCopyEditor):d[input.dataset.invField];if(input.type==="checkbox")input.checked=value===true;else input.value=value??""}
}
document.addEventListener("change",e=>{const el=e.target.closest?.("[data-magic-copy-choice]")?.closest("[data-magic-copy-editor]");if(el&&document.getElementById("finalSheet")?.contains(el))fillCopyEditor(el)});
document.addEventListener("click",e=>{
 const scrollButton=e.target.closest?.("button[data-scribe-consume]");
 if(scrollButton&&document.getElementById("finalSheet")?.contains(scrollButton)){
  e.preventDefault();e.stopPropagation();
  const id=scrollButton.dataset.scribeConsume,index=Number(scrollButton.dataset.copyIndex),rec=scribeRecord(S,id,index);
  if(!rec||scrollRecord(S,id,index)?.locked||copyDetails(S,id,index)?.bagIndex!=null){toast("此張卷軸未核對、冷卻或仍在收納中");return}
  const spell=spells2024ForMode().find(x=>x.identifier===rec.spellId&&x.lv===rec.rank),ci=castInfo();
  if(!spell||!ci||!spell.cls.includes(ci.code)){toast("此卷軸不在目前職業法術列表，特殊能力請交由 DM 核對");return}
  if(S.play?.hp<=0){toast("目前無法施法");return}
  if(typeof localPlayRevision!=="undefined"&&localPlayRevision?.id===S.id&&playSaveConflict5R(newestPlaySave5R())){warnPlaySaveConflict5R();return}
  if(!confirm("確認已合法完成此張「"+rec.spell+"」卷軸的施法時間與條件？"+(rec.rank>ci.max?"已依原版完成 DC "+(10+rec.rank)+" 的施法屬性檢定（成功或失敗均耗卷）。":"")+ "若中斷施法請取消。本操作只移除此張卷軸，不代擲或套用效果。"))return;
  const prior={gear:S.gear,play:S.play},result=consumeScribedScroll(S,{id,index,spellId:rec.spellId,confirmed:true});
  if(!result.ok){toast(result.message);return}
  if(!saveCurrent(true)){S.gear=prior.gear;S.play=prior.play;toast("未能儲存，原卷軸已恢復");return}
  renderFinal();update();toast("已移除指定卷軸");return;
 }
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
 const quick=e.target.closest?.("button[data-magic-quick-wear]");
 if(quick&&document.getElementById("finalSheet")?.contains(quick)){
  e.preventDefault();e.stopPropagation();
  const id=quick.dataset.magicQuickWear,i=Number(quick.dataset.copyIndex),d=copyDetails(S,id,i);
  if(!d||!protectionRules[id])return;
  if(!d.worn&&d.bagIndex!==null){toast("請先取出收納中的物品");return}
  const raw={...d,worn:!d.worn,reviewMiscAC:d.miscACReview===miscAcSignature(S)};delete raw.attunedCopy;
  const result=setCopyDetails(S,id,i,raw);
  if(result.ok){renderFinal();update();autoSave();const row=[...document.querySelectorAll("[data-magic-owned-id]")].find(x=>x.dataset.magicOwnedId===id);if(row)row.open=true}
  toast(result.ok?(raw.worn?"已穿戴／持用":"已卸下／停止持用"):result.message);return;
 }
 const normal=e.target.closest?.("button[data-inv-save-normal]");
 if(normal&&document.getElementById("finalSheet")?.contains(normal)){
  e.preventDefault();e.stopPropagation();const row=normal.closest("[data-inv-normal]"),key=row.dataset.invNormal;
  const result=setOrdinaryDetails(S,key,editorValues(row));
  if(result.ok){renderFinal();update();autoSave();const next=[...document.querySelectorAll("[data-inv-normal]")].find(x=>x.dataset.invNormal===key);if(next){next.closest("details").open=true;const parent=next.parentElement.closest("details");if(parent)parent.open=true}}
  toast(result.message);return;
 }
 const sell=e.target.closest?.("button[data-inv-sell-custom]");
 if(sell&&document.getElementById("finalSheet")?.contains(sell)){
  e.preventDefault();e.stopPropagation();
  const custom=sell.closest("[data-inv-custom]"),id=custom?.dataset.invCustom||"";
  const row=customRows(S).find(x=>x.id===id);
  if(!row||row.kind!=="treasure"||!(Number(row.valueGp)>0)){if(typeof toast==="function")toast("這項財物還沒有估值");return}
  const total=row.valueGp*row.qty;
  if(!confirm("確定變賣「"+row.name+"」×"+row.qty+"，取得 "+total+" 金幣？"))return;
  const before=JSON.parse(JSON.stringify(S.gear));
  S.gear.gold={...(S.gear.gold||{pp:0,gp:0,sp:0,cp:0}),gp:(Number(S.gear.gold?.gp)||0)+total};
  removeCustom(S,id);
  let saved=false;try{saved=typeof saveCurrent==="function"&&saveCurrent(true)}catch(_){}
  if(!saved){S.gear=before;if(typeof renderFinal==="function")renderFinal();if(typeof toast==="function")toast("存檔未完成，變賣已取消");return}
  if(typeof renderFinal==="function")renderFinal();if(typeof update==="function")update();
  if(typeof toast==="function")toast("已變賣，取得 "+total+" 金幣");return;
 }
 const inv=e.target.closest?.("button[data-inv-save-copy],button[data-inv-save-custom],button[data-inv-remove-custom]");
 if(inv&&document.getElementById("finalSheet")?.contains(inv)){
  e.preventDefault();e.stopPropagation();
  const copy=inv.closest("[data-magic-copy-editor]"),custom=inv.closest("[data-inv-custom]");
  const i=copy?Number(copy.querySelector("[data-magic-copy-choice]").value):null,id=copy?.dataset.magicCopyEditor||custom?.dataset.invCustom||"";
  if(inv.hasAttribute("data-inv-remove-custom")&&!confirm("確定移除此自訂物品？"))return;
  const values=copy?editorValues(copy):null;
  if(copy&&values.attunedCopy===true&&resolvedAttunedCopy(S,id)!==i&&!confirm("確認已依規則完成此副本的同調，或經 DM 裁定切換？"))return;
  const syncCopyCommit=!!copy&&!!(plusArmor(id)||plusShield(id)||id===apparatusId);
  const result=copy?(syncCopyCommit?commitArmorCopy(S,id,i,values,()=>typeof saveCurrent==="function"&&saveCurrent(true),()=>typeof playSaveConflict5R==="function"&&playSaveConflict5R(newestPlaySave5R())):setCopyDetails(S,id,i,values)):inv.hasAttribute("data-inv-remove-custom")?{ok:removeCustom(S,id),message:"已移除自訂物品"}:setCustom(S,id,editorValues(custom));
  if(result.ok){if(typeof renderFinal==="function")renderFinal();if(typeof update==="function")update();if(!syncCopyCommit&&typeof autoSave==="function")autoSave();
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
 if(!isAdd&&!isAttune&&equippedShield(S)?.id===id){if(typeof toast==="function")toast("請先卸下魔法盾牌，再移除物品");return;}
 if(isAttune&&!confirm("同調或解除同調必須符合短休及物品先決條件，並由 DM 裁定。\n確定要變更同調紀錄？"))return;
 const r=isAttune?setAttuned(S,id,!attuned(S).includes(id)):isAdd?add(S,id):{ok:remove(S,id),message:"已移除 1 件魔法物品"};
 if(!r.ok){if(typeof toast==="function")toast(r.message);return}
 if(isAdd)document.querySelectorAll("[data-magic-count]").forEach(el=>{if(el.dataset.magicCount===id){const q=owned(S).find(x=>x.id===id)?.qty||0;el.textContent=q?"已持有 ×"+q:"尚未持有"}});
 else if(S.step===7&&typeof renderFinal==="function")renderFinal();
 if(typeof update==="function")update();
 if(typeof autoSave==="function")autoSave();
 if(typeof toast==="function")toast(r.message);
});
const css=".pr-magic-effect{border:1px solid var(--line-soft);border-radius:5px;padding:9px 12px;margin:8px 0;line-height:1.8;overflow-wrap:anywhere}.pr-magic-effect button{margin-top:6px}.pr-inv-custom{border-top:1px solid var(--line-soft);margin-top:14px;padding-top:10px}.pr-inv-custom details,.pr-inv-copy{margin:8px 0;border:1px solid var(--line-soft);padding:8px;min-width:0}.pr-inv-custom summary,.pr-inv-copy summary{cursor:pointer;overflow-wrap:anywhere}.pr-inv-field{display:block;margin:8px 0;font-size:14px;overflow-wrap:anywhere}.pr-inv-field input:not([type=checkbox]),.pr-inv-field select{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;padding:6px;min-height:40px}.pr-inv-field input[type=checkbox]{margin-right:6px}.pr-magic-card-row{display:flex;gap:8px;align-items:stretch;min-width:0}.pr-magic-card-row>.pr-card{flex:1;min-width:0}.pr-magic-card-row>.pr-magic-action{flex:0 0 138px;display:flex;flex-direction:column;justify-content:center;gap:5px}.pr-magic-add,.pr-magic-remove{border:1px solid #8c3b35;border-radius:4px;background:#914039;color:#fff5e9;padding:8px 10px;min-height:38px;cursor:pointer;font-size:13px;font-weight:700}.pr-magic-count{font-size:12px;color:#6b4c36;text-align:center}.pr-magic-box{min-width:0}.pr-magic-owned{border:1px solid var(--line-soft);margin:8px 0;padding:8px 10px}.pr-magic-owned summary{display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;cursor:pointer;overflow-wrap:anywhere}.pr-magic-owned summary span,.pr-magic-warning{font:12px/1.6 var(--sans);color:var(--muted)}.pr-magic-detail{font:15px/1.75 var(--sans);overflow-wrap:anywhere}.pr-magic-detail .pr-rule{margin:8px 0}.pr-magic-warning{margin-top:8px}.pr-magic-remove{background:#fbefde;color:#82302a}.pr-attune-status{font:14px/1.8 var(--sans);margin:10px 0}.pr-magic-attune{background:#fbefde;color:#82302a;padding:7px 10px;border:1px solid #8c3b35;border-radius:4px;min-height:40px;cursor:pointer}@media(max-width:520px){.pr-magic-card-row{flex-direction:column;gap:0}.pr-magic-card-row>.pr-magic-action{flex:0 0 auto;flex-direction:row;justify-content:space-between;align-items:center;padding:6px 0 10px}.pr-magic-add{min-height:44px}.pr-magic-count{text-align:left}}";
const style=document.createElement("style");style.textContent=css;document.head.appendChild(style);
})();