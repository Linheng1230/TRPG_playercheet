/* 擴充專長整合層（2024）：費倫 Heroes of Faerûn 34 + Doki v9.1 26 + 奧術覺醒 Arcana Unleashed 16 + WoW 魔獸世界 5。
 * WoW 為一般擴充來源（註明來源、可由來源篩選單獨檢視）；無私人授權模式，啟用 WoW 規則時可正常選用。
 * 資料真值在 assets/data/feat-expansion-2024-catalog.js；本檔只做模式過濾、
 * guard 資格判定、房規生活槽驗證與資源投影，不複製規則正文。
 * 模式：費倫／奧術覺醒／WoW 擴充皆可選；Doki 僅房規；WoW 規則單獨啟用時僅 WoW 來源專長授予效果。hold 專長不可選（原因明示）。
 * guard：可判定者（等級、屬性門檻、前置專長、施法特性、熟練）硬擋；
 * 不可判定 trait（攀爬/游泳速度、雙足、體型、能施展特定法術）只提示不硬擋。 */
(function(root){
"use strict";
// Existing AU saved IDs/resource keys remain canonical. The newer duplicate
// summaries can coexist as aliases; never replace established mechanics by English name alone.
const auLegacy=()=>Array.isArray(root.ZIZI_EXPANSION_AU_RHW_FEATS_2024)?root.ZIZI_EXPANSION_AU_RHW_FEATS_2024:[];
const auAlias=id=>typeof id==="string"&&id.startsWith("arcana-unleashed/")?"au-2026/"+id.slice("arcana-unleashed/".length):id;
const catalog=()=>{
 const base=Array.isArray(root.ZIZI_EXPANSION_FEATS_2024)?root.ZIZI_EXPANSION_FEATS_2024:[];
 const extra=auLegacy(),used=new Set();
 const rows=base.map(f=>{
  const prior=f.source==="arcana-unleashed"?extra.find(x=>x.id===auAlias(f.id)&&x.en===f.en):null;
  if(!prior)return f;
  used.add(prior.id);
  // Preserve confirmed previous grant schemas and ledger IDs, with new source UI/purpose
  // and additional disjoint resources. One canonical spell entry, no duplicate database.
  let grants=prior.grants.length?prior.grants:f.grants,resources=[...prior.resources,...f.resources.filter(r=>!prior.resources.some(p=>p.id===r.id))];
  if(prior.id==="au-2026/magic-connoisseur")resources=prior.resources;
  if(prior.id==="au-2026/warlike-familiar"){
   grants=prior.grants.map(g=>g.spell==="exp-au-battle-familiar"?{...g,spell:"battle-familiar"}:g);
   resources=prior.resources;
  }
  return {...f,...prior,purpose:f.purpose,d:f.d,source:"au-2026",sourceLabel:f.sourceLabel,grants,resources,...(prior.id==="au-2026/warlike-familiar"?{requiresNativeSpell:"battle-familiar",hold:!nativeSpellReady({requiresNativeSpell:"battle-familiar"}),holdReason:"須存在正式 AU 戰鬥魔寵法術；專屬生物數值卡尚待核，由玩家／DM 結算"}:{})};
 });
 const seen=new Set(rows.map(f=>f.en));
 return [...rows,...extra.filter(f=>!used.has(f.id)&&!seen.has(f.en))];
};
const OFFICIAL_SOURCES=new Set(["frhof-2025","arcana-unleashed","wow","au-2026","rthw-2026"]);
function nativeSpellReady(feat){
 if(!feat?.requiresNativeSpell)return false;
 // The one authorized canonical AU row, not arbitrary same-name/private rows.
 return (root.SPELLS_2024_TUPLES||[]).some(r=>r[0]===feat.requiresNativeSpell&&r[2]==="Battle Familiar"&&r[3]==="戰鬥魔寵"&&+r[4]===2&&r[5]==="C"&&r[15]==="AU");
}
const isHeld=feat=>!!feat?.hold&&(!feat.requiresNativeSpell||!nativeSpellReady(feat));
const byId=id=>catalog().find(f=>f.id===id||f.id===auAlias(id))||null;
const byName=name=>catalog().find(f=>f.n===String(name||"").split("(")[0].trim())||null;
const isExpansionId=id=>!!byId(id);
const ABILITY_ZH={str:"力量",dex:"敏捷",con:"體質",int:"智力",wis:"感知",cha:"魅力"};
const TRAIT_ZH={
 "climbing-speed":"具攀爬速度","swimming-speed":"具游泳速度","bipedal":"雙足生物",
 "size:small":"小型種族","can-cast:leomunds-tiny-hut":"能施展李歐蒙小屋"
};
const PROF_ZH={"musical-instrument":"至少一種樂器熟練","martial-weapons":"軍用武器熟練","shield-training":"盾牌訓練","skill:deception":"欺瞞熟練","skill:history":"歷史熟練","skill:sleight-of-hand":"巧手熟練"};
function modeAllowed(feat,{ruleset="2024",house=false,wow=false}={}){
 if(!feat||ruleset!=="2024")return false;
 if(isHeld(feat)||feat.presumed)return false;
 if(wow)return feat.source==="wow";
 return OFFICIAL_SOURCES.has(feat.source)||house===true;
}
function modeBlockReason(feat,{ruleset="2024",house=false,wow=false}={}){
 if(!feat)return "未知專長";
 if(ruleset!=="2024")return "擴充專長僅適用 2024（5R）";
 if(wow&&feat.source!=="wow")return "目前單獨啟用 WoW 規則；非 WoW 來源擴充專長不授予效果";
 if(isHeld(feat))return "暫停選取：此專長目前僅供查閱，請與 GM 確認。";
 if(!OFFICIAL_SOURCES.has(feat.source)&&!house)return "第三方（Doki）專長僅限房規模式";
 if(feat.presumed)return "暫停選取：此專長目前僅供查閱。";
 return "";
}
function sourceLabel(feat){
 if(!feat)return "";
 if(feat.source==="frhof-2025")return "官方擴充｜Forgotten Realms: Heroes of Faerûn (2025)";
 if(feat.source==="arcana-unleashed")return "官方擴充｜Arcana Unleashed《奧術覺醒》";
 if(feat.source==="wow")return "擴充｜WoW 魔獸世界";
 if(feat.source==="au-2026"||feat.source==="rthw-2026")return "官方擴充｜"+(feat.sourceLabel||feat.source);
 return "第三方｜Doki《Revised Feats for 5th Edition》v9.1（房規限定）";
}
function playerRuleText(feat,value=feat?.d){
 const text=String(value||"");
 return feat?.id==="third-party/doki-v9.1/leomunds-renovation"?text.replace(/^【hold：GM 地圖幾何待驗】/u,""):text;
}
function pendingCheck(feat){return !!feat&&String(feat.d||"").includes("待核")}
function presumedSelection(feat){return !!feat&&feat.presumed===true}
/* ctx: {level, score(k)->number|null, ownedFeatIds:Set, canCast:boolean,
 *       proficiencies:Set<string>}。回傳 {ok, reasons[], warnings[]}。 */
function evalGuard(node,ctx){
 const out={ok:true,reasons:[],warnings:[]};
 const merge=r=>{if(!r.ok)out.ok=false;out.reasons.push(...r.reasons);out.warnings.push(...r.warnings)};
 if(!node||typeof node!=="object"){out.ok=false;out.reasons.push("資格資料缺失");return out}
 switch(node.type){
  case "all":(node.children||[]).forEach(c=>merge(evalGuard(c,ctx)));break;
  case "any":{
   const rs=(node.children||[]).map(c=>evalGuard(c,ctx));
   if(!rs.some(r=>r.ok)){out.ok=false;out.reasons.push("須符合其一："+rs.flatMap(r=>r.reasons).join("／"))}
   else rs.filter(r=>r.ok).forEach(r=>out.warnings.push(...r.warnings));
   break}
  case "level_at_least":
   if(!(ctx.level>=node.level)){out.ok=false;out.reasons.push("須達 "+node.level+" 級以上")}break;
  case "ability":{
   const v=typeof ctx.score==="function"?ctx.score(node.ability):null;
   if(v==null){out.warnings.push((ABILITY_ZH[node.ability]||node.ability)+" "+node.min+"+（屬性未定，待確認）")}
   else if(v<node.min){out.ok=false;out.reasons.push((ABILITY_ZH[node.ability]||node.ability)+"須達 "+node.min+" 以上（目前 "+v+"）")}
   break}
  case "feature":
   if(node.feature==="spellcasting"||node.feature==="pact-magic"){
    if(!ctx.canCast){out.ok=false;out.reasons.push("尚未具有施法或契約魔法特性")}
   }else out.warnings.push("需特性："+node.feature+"（請自行確認）");
   break;
  case "proficiency":
   if(ctx.proficiencies&&ctx.proficiencies.has(node.proficiency))break;
   if(ctx.proficiencies){out.ok=false;out.reasons.push("尚未具有"+(PROF_ZH[node.proficiency]||node.proficiency))}
   else out.warnings.push("需"+(PROF_ZH[node.proficiency]||node.proficiency)+"（請自行確認）");
   break;
  case "trait":{
   const t=String(node.trait||"");
   if(t.startsWith("feat:")){
    const need=byId(t.slice(5))||({"magic-initiate":{n:"法術新手"}}[t.slice(5)]);
    if(ctx.ownedFeatIds&&[...ctx.ownedFeatIds].some(id=>id===t.slice(5)||(byId(id)?.id||id)===(byId(t.slice(5))?.id||t.slice(5))))break;
    out.ok=false;out.reasons.push("須先取得前置專長「"+(need?need.n:t.slice(5))+"」");
   }else{
    out.warnings.push("前置條件「"+(TRAIT_ZH[t]||t)+"」無法自動判定，請自行確認（不硬擋）");
   }
   break}
  default:out.warnings.push("未知資格節點 "+node.type+"（請自行確認）");
 }
 return out;
}
function eligibility(feat,ctx={}){
 const reasons=[],warnings=[];
 const block=modeBlockReason(feat,ctx);
 if(block)reasons.push(block);
 if(feat){
  if(feat.presumed)warnings.push("此專長目前僅供查閱；既有角色仍可讀取。");
  if(isHeld(feat))warnings.push("此專長目前僅供查閱；既有角色仍可讀取，請與 GM 確認是否更換。");
  const g=evalGuard(feat.guard,{level:ctx.level??1,score:ctx.score,ownedFeatIds:ctx.ownedFeatIds,canCast:ctx.canCast,proficiencies:ctx.proficiencies});
  reasons.push(...g.reasons);warnings.push(...g.warnings);
 }
 return {ok:reasons.length===0,reasons,warnings};
}
/* 房規生活槽：僅 Doki 生活 4 項、零 ASI。未知值保留不清除（不授予效果）。 */
const LIFE_SLOT_LEVELS=Object.freeze([4,8,12,16]);
const lifeSlotId=lv=>"house-life-level-"+lv;
function lifeFeatOptions(){return catalog().filter(f=>f.lifeSlotAllowed&&!f.hold)}
function validateLifeSelections(raw,totalLevel){
 if(raw==null)return {};
 if(typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid life selections");
 const out={},seen=new Set();
 for(const [key,value] of Object.entries(raw)){
  const m=/^house-life-level-(4|8|12|16)$/.exec(key);
  if(!m)throw Error("Invalid life slot: "+key);
  if(typeof value!=="string"||!value)throw Error("Invalid life selection value");
  if(Number(m[1])>totalLevel)throw Error("Life slot above character level: "+key);
  const feat=byId(value);
  if(feat){
   if(!feat.lifeSlotAllowed||feat.hold)throw Error("Feat not allowed in life slot: "+value);
   if(feat.asiBonus!==0)throw Error("Life slot feat must grant no ASI: "+value);
   if(seen.has(value))throw Error("Duplicate life feat: "+value);
   seen.add(value);
  }
  out[key]=value; // 未知 ID 原樣保留，UI 明示未識別且不授予效果
 }
 return out;
}
function lifeSelectionsKnown(raw){
 return Object.entries(raw||{}).map(([slot,id])=>({slot,lv:Number(slot.split("-").pop()),id,feat:byId(id)}))
  .sort((a,b)=>a.lv-b.lv);
}
/* 資源投影：僅次數與回復皆已確認者建計次器；待核者只在小卡明示手動。 */
function resourceCounters(feat){
 if(!feat||!Array.isArray(feat.resources))return [];
 return feat.resources.flatMap(r=>{
  const uses=String(r.uses||"");
  const max=/^\d+$/.test(uses)?Number(uses):uses==="proficiency-bonus"?"pb":uses==="half-proficiency-bonus"?"half-pb":null;
  const rest={"long-rest":"long","short-or-long-rest":"short","short-rest":"short"}[r.recharge]||null;
  if(!max||!rest)return [];
  return [{part:r.id,label:r.name,max,rest}];
 });
}
function manualResourceNotes(feat){
 if(!feat||!Array.isArray(feat.resources))return [];
 const auto=new Set(resourceCounters(feat).map(r=>r.part));
 return feat.resources.filter(r=>!auto.has(r.id))
  .map(r=>r.name+"：次數／回復「"+r.uses+"／"+r.recharge+"」未自動計次，請手動記錄");
}
const api=Object.freeze({catalog,byId,byName,isExpansionId,modeAllowed,modeBlockReason,sourceLabel,
 playerRuleText,pendingCheck,presumedSelection,evalGuard,eligibility,LIFE_SLOT_LEVELS,lifeSlotId,lifeFeatOptions,
 validateLifeSelections,lifeSelectionsKnown,resourceCounters,manualResourceNotes,ABILITY_ZH});
if(typeof module==="object"&&module.exports)module.exports=api;else root.FeatExpansion2024=api;
})(typeof globalThis!=="undefined"?globalThis:this);
