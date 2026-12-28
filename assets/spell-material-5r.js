/* DND-MATERIAL: spell material / shop / backpack linkage (2024).
   One material stock lives on the character save (gear.materials); casting
   deducts only after an explicit confirmed cast, atomically, and a retried
   castId never deducts twice. Cancelled, failed or under-supplied casts
   mutate nothing. Non-consumed priced materials are checked, never removed.
   Compound materials that cannot be reduced to one price/flag (see
   scripts/build-5r-spell-data.js verifiedCompoundMaterials) require manual
   DM confirmation and are never auto-deducted. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SpellMaterial5R = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Source tuples carry no cost for these two; facts are the 2024 rules as
  // confirmed for this batch (Chromatic Orb diamond >= 50 gp, not consumed;
  // Gentle Repose 2 copper coins, consumed). Presentation text is mirrored
  // in scripts/build-5r-spell-data.js verifiedCompoundMaterials.
  const OVERRIDES = Object.freeze({
    // SRD 5.2.1 p.113: actual Holy Symbol, not a generic material substitution.
    "bless": { label: "聖徽", costCp: 500, consumed: false, ordinaryGear: true, detail: "聖徽（價值至少 5 金幣）（不消耗）；請在冒險用品選購聖徽" },
    "chromatic-orb": { label: "鑽石", costCp: 5000, consumed: false, detail: "一顆鑽石、價值至少 50 金幣（不消耗）" },
    "gentle-repose": { label: "銅幣", costCp: 2, consumed: true, coins: true, detail: "2 枚銅幣（會消耗）" }
  });
  const COMPOUND = new Set(["warding-bond", "leomunds-secret-chest", "clone", "astral-projection", "augury", "clairvoyance", "conjure-barrage", "true-strike", "conjure-volley", "steel-wind-strike", "swift-quiver", "scrying", "contingency", "create-undead", "drawmijs-instant-summons", "find-the-path", "forbiddance", "magic-jar", "plane-shift", "project-image", "imprisonment",
    // Expansion (Faerûn): priced gemstone dust plus a proficient tool set
    // cannot be reduced to one stock item; manual DM confirmation.
    "deryans-helpful-homunculi"]);
  // Independently priced stock components. Only fully source-verified, fixed requirements.
  // Legend Lore: one qualifying incense supply consumed, four qualifying ivory strips retained.
  const MULTI_SIGNATURES=Object.freeze({"legend-lore":"f5803ee9dc2569c4"});
  const MULTI_PRICED=Object.freeze({
    "legend-lore":Object.freeze([
      Object.freeze({label:"薰香",key:"mat:薰香",costCp:25000,quantity:1,consumed:true}),
      Object.freeze({label:"象牙片",key:"mat:象牙片",costCp:5000,quantity:4,consumed:false})
    ])
  });
  // SRD 5.2.1 named, single-material facts checked against the spell entry.
  // Alternatives, target-specific, and unresolved items stay manual.
  const VERIFIED_LABELS=Object.freeze({
    "magic-mouth":"翡翠粉末","divination":"薰香","awaken":"瑪瑙","planar-binding":"寶石",
    "guards-and-wards":"銀棒","holy-aura":"聖物匣","gate":"鑽石",
    "mordenkainens-magnificent-mansion":"微型門","sequester":"寶石粉末",
    "simulacrum":"紅寶石粉末","symbol":"鑽石粉末","shapechange":"翡翠頭環",
    "programmed-illusion":"翡翠粉末"
  });
  // SRD 5.2.1 pp.105–106: pouch is universal for eligible materials;
// a focus needs a feature that authorizes it for this spell's source.
const CLASS_FOCUS = Object.freeze({
 "法師":["W","奧術法器","法術書"],"術士":["S","奧術法器"],"邪術師":["K","奧術法器"],
 "牧師":["C","聖徽"],"聖武士":["P","聖徽"],"德魯伊":["D","德魯伊法器"],"遊俠":["R","德魯伊法器"],
 "吟遊詩人":["B","一種樂器","風笛","鼓","揚琴","長笛","魯特琴","里拉琴","號角","排笛","蘆笛","提琴","排簫","蕭姆管","維奧爾琴"]
});
  const LOG_CAP = 200;

  const coinText = cp => cp >= 100 && cp % 100 === 0 ? (cp / 100) + " gp" : cp >= 10 && cp % 10 === 0 ? (cp / 10) + " sp" : cp + " cp";
  const family = label => String(label || "").replace(/^(一顆|一瓶|一撮|燃燒的)/, "").trim();
  // Accept a SPELLS object {identifier,n,signature:{c},comp} or a raw tuple.
  function spellFacts(spell) {
    if (Array.isArray(spell)) return { id: spell[0], name: spell[3], classes:spell[8]||"", ritual:!!spell[7], comp: spell[11] || "", c: spell[14]?.c || [] };
    return { id: spell?.identifier || spell?.id || "", name: spell?.n || spell?.name || "", classes:spell?.cls||"", ritual:!!spell?.rit, comp: spell?.comp || "", c: spell?.signature?.c || [] };
  }
  function labelFromComp(comp) {
    const m = String(comp || "").match(/材料（([^）]*)）/);
    if (!m) return null;
    const parts = m[1].split("、").filter(p => p && !p.startsWith("價值") && p !== "會消耗");
    return parts.join("、") || null;
  }
  function requirement(spell,{scribing=false}={}) {
    const { id, name, comp, c } = spellFacts(spell);
    if (!c[2]) return { kind: "none", spellId: id, name, consumed: false, detail: "無材料成分" };
    // PHB 2024: Cordon uses actual ammunition as spell targets, not as formal M component.
    if(id==="cordon-of-arrows"&&!scribing)return {kind:"compound",spellId:id,name,consumed:false,manual:true,detail:"裝飾編繩無標價、不消耗，可用合適法器或材料包替代；另須實際非魔法箭矢或弩矢作為效果目標，DM 確認並於觸發時處理彈藥"};
    if (OVERRIDES[id]) {
      const o = OVERRIDES[id];
      return { kind: o.coins ? "coins" : "priced", spellId: id, name, label: o.label, key: "mat:" + family(o.label),
        costCp: o.costCp, consumed: o.consumed, detail: o.detail, ...(o.ordinaryGear ? { ordinaryGear: true } : {}) };
    }
    if (MULTI_PRICED[id]) {
      const components=MULTI_PRICED[id];
      // Match canonical signature; refuse automation on drift.
      if(c[5]!==MULTI_SIGNATURES[id]||new Set(components.map(x=>x.key)).size!==components.length||c[3]!==components.reduce((n,x)=>n+x.costCp*x.quantity,0)/100||!!c[4]!==components.some(x=>x.consumed))
        return {kind:"compound",spellId:id,name,manual:true,consumed:false,detail:labelFromComp(comp)||comp};
      return {kind:"multi-priced",spellId:id,name,components,consumed:components.some(x=>x.consumed),detail:components.map(x=>x.label+"（每份至少 "+coinText(x.costCp)+"）×"+x.quantity+(x.consumed?"，消耗":"，不消耗")).join("；")};
    }
    // SRD 5.2.1 p.173: for scribing only, two separate individually priced rings.
    // Ordinary casting still requires caster and target each wearing one, and remains manual.
    if (id==="warding-bond"&&scribing&&c[5]==="3a62306d125b6557"&&c[3]===100&&!c[4]) {
      return {kind:"multi-priced",spellId:id,name,components:[{label:"白金戒指",key:"mat:白金戒指",costCp:5000,quantity:2,consumed:false}],consumed:false,detail:"白金戒指（每枚至少 50 gp）×2，不消耗；施法者與目標各戴一枚"};
    }
    // SRD 5.2.1 pp.160,115: price and stock are verifiable; dimensions,
    // matching material and suitability for the target remain GM-confirmed.
    const physicalScribe = {
      "clairvoyance":{signature:"a233aecaf8dd856f",cost:100,consumed:false,parts:[["鷹眼術用法器",10000,false]],condition:"DM 確認實際法器為鑲寶石角笛（聆聽）或玻璃眼（觀看），不可互代選定用途"},
      "plane-shift":{signature:"30d7b6aa1777108a",cost:250,consumed:false,parts:[["位面調諧分叉金屬棒",25000,false]],condition:"DM 確認實際分叉金屬棒已調諧至指定存在位面"},
      "imprisonment":{signature:"a9f9c72107e49ec6",cost:5000,consumed:false,parts:[["禁錮對象小雕像",500000,false]],condition:"DM 確認小雕像符合指定目標外貌，不自動指定目標"},
      "augury":{signature:"2e5a0381a06fdc5f",cost:25,consumed:false,parts:[["占卜用品",2500,false]],condition:"DM 確認為有特殊記號的木籤、骨片、紙牌或其他合格占卜物"},
      "find-the-path":{signature:"29d52e29a2efdb5a",cost:100,consumed:false,parts:[["占卜用品",10000,false]],condition:"DM 確認為一組合格占卜工具（如紙牌或符文）"},
      "scrying":{signature:"df84508967c934ce",cost:1000,consumed:false,parts:[["探知專用法器",100000,false]],condition:"DM 確認為合格探知專用法器（如水晶球、鏡子或盛水盆），並非自動取得魔法物品"},
      "magic-jar":{signature:"3cc1270d2af11374",cost:500,consumed:false,parts:[["魔魂壺用容器",50000,false]],condition:"DM 確認實際容器為合格寶石、水晶或聖物匣"},
      "contingency":{signature:"b99571650be9392c",cost:1500,consumed:false,parts:[["鑲寶石自身小雕像",150000,false]],condition:"DM 確認小雕像為本人外貌；施法後須隨身攜帶以維持法術"},
      "project-image":{signature:"5fe7ca334c06f093",cost:5,consumed:false,parts:[["自身小雕像",500,false]],condition:"DM 確認小雕像為本人外貌"},
      "leomunds-secret-chest":{signature:"a9295619a6a9cc1e",cost:5050,consumed:false,parts:[["稀有材質寶箱",500000,false],["同材質微型寶箱複製品",5000,false]],condition:"DM 確認寶箱為 3 × 2 × 2 呎、微型複製品與寶箱同材質"},
      "clone":{signature:"19bde0f5e5254e00",cost:3000,consumed:true,parts:[["鑽石",100000,true],["可密封容器",200000,false]],condition:"DM 確認容器可密封且足以容納該生物"}
    }[id];
    if(scribing&&physicalScribe&&c[5]===physicalScribe.signature&&c[3]===physicalScribe.cost&&!!c[4]===physicalScribe.consumed){
      const components=physicalScribe.parts.map(([label,costCp,consumed])=>({label,key:"mat:"+label,costCp,quantity:1,consumed}));
      return {kind:"multi-priced",spellId:id,name,components,physicalCondition:physicalScribe.condition,consumed:physicalScribe.consumed,detail:components.map(x=>x.label+"（至少 "+coinText(x.costCp)+"）"+(x.consumed?"，消耗":"，不消耗")).join("；")+"；"+physicalScribe.condition};
    }
    // Source-checked actual gear, not a synthetic material stock item. The
    // scribe must confirm the specific physical gear and any proficiency.
    // No inventory conversion, consumption or automatic casting is inferred.
    const gearScribe={
      "true-strike":["36c817d3bffdfd9e",null,"weapon",1,true],
      "conjure-barrage":["ec0705eaf805e7f5",0.01,"weapon",1,false],
      "conjure-volley":["ec0705eaf805e7f5",0.01,"weapon",1,false],
      "steel-wind-strike":["7449c99497d14cfa",0.1,"melee-weapon",10,false],
      "swift-quiver":["d75dd8497c0c8a87",1,"quiver",100,false]
    }[id];
    if(scribing&&gearScribe&&c[5]===gearScribe[0]&&c[3]===gearScribe[1]&&!c[4]){
      const [, ,gearType,costCp,proficient]=gearScribe;
      return {kind:"held-gear",spellId:id,name,gearType,costCp,proficient,consumed:false,manual:true,detail:labelFromComp(comp)+"；DM 確認實際持有及條件，不自動購入或扣除"};
    }
    // SCAG/TCE weapon cantrips require the actual weapon; its value is not a
    // coin payment or a generic priced stock item. DM confirms possession.
    if (id==="booming-blade"||id==="green-flame-blade") {
      return {kind:"compound",spellId:id,name,manual:true,consumed:false,detail:"一把近戰武器（價值至少 1 銀幣，不消耗）；不可用法器或材料包替代，DM 確認實際持用"};
    }
    if (COMPOUND.has(id)) return { kind: "compound", spellId: id, name, consumed: false, manual: true,
      detail: (comp.match(/材料（([^）]*)）/) || [])[1] || comp };
    const costGp = c[3];
    if (costGp == null && c[4]) return {kind:"unverified",spellId:id,name,consumed:true,manual:true,detail:labelFromComp(comp)||"消耗型無標價材料，請依原規則手動確認"};
    if (costGp == null) return { kind: "focus", spellId: id, name, consumed: false,
      detail: id==="mending"?"兩顆天然磁石（無標價，不消耗）；可用合適的法器或材料包替代":"無標價材料：以材料包或適用施法法器替代" };
    const label = VERIFIED_LABELS[id] || labelFromComp(comp);
    const costCp = Math.round(costGp * 100);
    if (!label) return {kind:"unverified",spellId:id,name,costCp,consumed:!!c[4],manual:true,
      detail:"原料至少 "+coinText(costCp)+"；名稱或特殊條件待核，請確認原規則，勿自動扣除"};
    return { kind: "priced", spellId: id, name, label,
      key: label ? "mat:" + family(label) : "spell:" + id,
      costCp, consumed: !!c[4],
      detail: (label ? label + "、" : "") + "價值至少 " + coinText(costCp) + (c[4] ? "（會消耗）" : "（不消耗）") };
  }

  function normalize(gear) {
    if (!gear || typeof gear !== "object") return gear;
    const stock = {};
    if (gear.materials && typeof gear.materials === "object" && !Array.isArray(gear.materials)) {
      for (const [k, v] of Object.entries(gear.materials)) {
        if (typeof k !== "string" || k.length > 120 || !v || typeof v !== "object" || Array.isArray(v)) continue;
        const tiers = {};
        for (const [valueCp, qty] of Object.entries(v)) {
          const value = Number(valueCp), n = Number(qty);
          if (Number.isSafeInteger(value) && value > 0 && value <= 999999999 &&
              Number.isSafeInteger(n) && n > 0 && n <= 9999) tiers[value] = n;
        }
        if (Object.keys(tiers).length) stock[k] = tiers;
      }
    }
    gear.materials = stock;
    gear.materialLog = (Array.isArray(gear.materialLog) ? gear.materialLog : [])
      .filter(x => x && typeof x.castId === "string" && x.castId && typeof x.spellId === "string")
      .slice(-LOG_CAP);
    return gear;
  }
  const stockOf = gear => (gear && typeof gear.materials === "object" && gear.materials) || {};
  function addMaterial(gear, key, valueCp, qty = 1) {
    if (!gear || typeof key !== "string" || key.length > 120 || !Number.isSafeInteger(valueCp) || valueCp <= 0 || valueCp > 999999999 ||
        !Number.isSafeInteger(qty) || qty <= 0 || qty > 9999) return false;
    const held = stockOf(gear)[key]?.[valueCp];
    if(Number.isSafeInteger(held) && held > 0 && held <= 9999 && held + qty > 9999) return false;
    normalize(gear);
    const tiers = gear.materials[key] || (gear.materials[key] = {});
    tiers[valueCp] = (tiers[valueCp] || 0) + qty;
    return true;
  }
  function removeMaterial(gear, key, valueCp, qty = 1) {
    const tiers = stockOf(gear)[key];
    if (!tiers || !(tiers[valueCp] >= qty)) return false;
    tiers[valueCp] -= qty;
    if (!tiers[valueCp]) delete tiers[valueCp];
    if (!Object.keys(tiers).length) delete gear.materials[key];
    return true;
  }
  // Smallest held tier that satisfies the requirement (exact value first).
  function findStock(gear, req) {
    const tiers = stockOf(gear)[req.key] || {};
    const values = Object.keys(tiers).map(Number).filter(v => v >= req.costCp && tiers[v] > 0).sort((a, b) => a - b);
    return values.length ? { valueCp: values[0], qty: tiers[values[0]] } : null;
  }
  // Allocate individual eligible items across tiers; never sum monetary value as a substitute for count.
  function componentStock(gear, component) {
    const tiers=stockOf(gear)[component.key]||{};
    const eligible=Object.entries(tiers).map(([v,n])=>[Number(v),n]).filter(([v,n])=>Number.isSafeInteger(v)&&v>=component.costCp&&v<=999999999&&Number.isSafeInteger(n)&&n>0&&n<=9999).sort((a,b)=>a[0]-b[0]);
    let left=component.quantity;const allocation=[];
    for(const [valueCp,n] of eligible){const qty=Math.min(left,n);if(qty){allocation.push({valueCp,qty});left-=qty;}if(!left)break;}
    return {component,allocation,qty:component.quantity-left,ok:left===0};
  }
  function matchesManualScribingGear(req,expected){
    return !!req&&!!expected&&req.kind==="held-gear"&&expected.kind===req.kind&&req.manual===true&&req.consumed===false&&expected.consumed===false&&req.gearType===expected.gearType&&req.costCp===expected.costCp&&req.proficient===expected.proficient;
  }
  function matchesScribingRequirement(req, expected) {
    if(!req||!expected||req.manual||req.kind!==expected.kind)return false;
    if(req.kind==="multi-priced"){
      if(!Array.isArray(expected.components)||req.components.length!==expected.components.length)return false;
      return req.components.every((x,i)=>{const y=expected.components[i];return !!y&&x.key===y.key&&x.costCp===y.costCp&&x.quantity===y.quantity&&x.consumed===y.consumed;});
    }
    return ["priced","coins"].includes(req.kind)&&req.key===expected.key&&req.costCp===expected.costCp&&req.consumed===expected.consumed;
  }
  const copperPieces = gear => Number.isSafeInteger(gear?.gold?.cp)&&gear.gold.cp>=0?gear.gold.cp:0;
  const FOCUS_FORMS=Object.freeze({
    "奧術法器":["水晶","法球","權杖","長棍","魔杖"],
    "德魯伊法器":["槲寄生","木杖","紫杉魔杖"],
    "聖徽":["護符","徽記","聖物匣"]
  });
  function heldFocus(gear,label) {
    const key=label==="一種樂器"||CLASS_FOCUS["吟遊詩人"].slice(1).includes(label)?"t:":"g:";
    if (Number.isSafeInteger(gear?.purchases?.[key+label])&&gear.purchases[key+label]>0) return true;
    const forms=(FOCUS_FORMS[label]||[]).map(form=>label+"（"+form+"）");
    if(forms.some(n=>Number.isSafeInteger(gear?.purchases?.["mkt:"+n])&&gear.purchases["mkt:"+n]>0))return true;
    // Do not infer possession from arbitrary notes, negation or an equip wish.
    return String(gear?.items||"").split(/[、，,；;\n]/).some(x=>x.trim()===label||forms.includes(x.trim()));
  }
  function usableFocus(state,spell) {
    const gear=state?.gear||{};
    if (heldFocus(gear,"材料包"))return "材料包";
    const minstrel=typeof window!=="undefined"?window.MinstrelFocus5R?.(state):null;
    if(Array.isArray(minstrel)){const instrument=minstrel.find(label=>CLASS_FOCUS["吟遊詩人"].slice(1).includes(label)&&heldFocus(gear,label));if(instrument)return instrument+"（吟遊樂師）";}
    const cls=state?.cls?.n,rule=CLASS_FOCUS[cls],fact=spellFacts(spell);
    const classCount=Object.values(state?.classLevels||{}).filter(n=>Number(n)>0).length;
    const contains=(list,name)=>list instanceof Set?list.has(name):Array.isArray(list)&&list.includes(name);
    // Only an explicitly selected spell of a single class proves provenance.
    // Granted spells, subclasses with exceptional foci and ambiguous multiclass
    // sources remain a DM check, rather than guessing from a list alone.
    if(!rule||classCount>1||!String(fact.classes).includes(rule[0]))return null;
    if(!contains(state.prepared,fact.name)&&!contains(state.cantrips,fact.name)&&
       !(cls==="法師"&&fact.ritual&&contains(state.spellbook,fact.name)))return null;
    return rule.slice(1).find(label=>heldFocus(gear,label))||(cls==="法師"&&typeof window!=="undefined"&&window.BladesingerFocus5R?.(state)?window.BladesingerFocus5R(state)+"（戰歌訓練）":null);
  }
  const reqLabel = req => req.label || (req.name + "材料");

  function check(state, spell, options) {
    const req = requirement(spell,options), gear = state?.gear || {};
    if (req.kind === "none") return { req, ok: true, missing: [], heldText: "不需材料" };
    if (req.manual) return { req, ok: false, manual: true, missing: [],
      heldText: "請依原規則由 DM 確認持有並手動處理，不自動扣除" };
    if (req.kind === "focus") {
      const focus=usableFocus(state,spell);
      if(focus)return {req,ok:true,heldText:"背包持有"+focus+"（施法時仍須符合持用條件）",missing:[]};
      return {req,ok:false,manual:true,heldText:"未確認合適施法法器／材料包；可由 DM 確認實際材料或此法術來源允許的法器",
        missing:[{label:"材料包或施法法器",needText:"適用的替代品或實際材料",haveText:"未確認"}]};

    }
    if(req.kind==="multi-priced"){
      const held=req.components.map(x=>componentStock(gear,x)),ok=held.every(x=>x.ok);
      return {req,ok,held,heldText:held.map(x=>x.component.label+" "+x.qty+"/"+x.component.quantity).join("、"),
        missing:held.filter(x=>!x.ok).map(x=>({key:x.component.key,costCp:x.component.costCp,label:x.component.label,needText:"每份至少 "+coinText(x.component.costCp)+" ×"+x.component.quantity,haveText:String(x.qty)}))};
    }
    if (req.kind === "coins") {
      const have = copperPieces(gear), ok = have >= req.costCp;
      return { req, ok, heldText: "持有銅幣 " + have + " 枚",
        missing: ok ? [] : [{ label: req.label, needText: req.costCp+" 枚銅幣", haveText: have+" 枚銅幣" }] };
    }
    const held = findStock(gear, req);
    // Holy water / ink bought as ordinary gear also count as material stock.
    const gearHeld = !held && req.ordinaryGear && heldFocus(gear,req.label)
      ? { valueCp: req.costCp, qty: 1, ordinaryGear: true }
      : !held && req.key === "mat:聖水" && (gear.purchases?.["g:聖水"] || 0) > 0 && req.costCp <= 2500
      ? { valueCp: 2500, qty: gear.purchases["g:聖水"], fromGear: "g:聖水" }
      : !held && req.key === "mat:墨水" && (gear.purchases?.["mkt:墨水"] || 0) > 0 && req.costCp <= 1000
      ? { valueCp: 1000, qty: gear.purchases["mkt:墨水"], fromGear: "mkt:墨水" } : null;
    const found = held || gearHeld;
    // Previously the named component was too generic. Preserve saved inventory;
    // a qualifying old entry can only be used for casting after specific DM
    // confirmation of the physical item, never silently relabelled or used to scribe.
    const legacyKey = req.spellId === "summon-construct" && req.key === "mat:金屬密碼箱" ? "mat:上鎖的盒子" :
      req.spellId === "summon-celestial" && req.key === "mat:金製聖物匣" ? "mat:聖物匣" : null;
    const legacy = !found && legacyKey && !req.consumed && findStock(gear,{...req,key:legacyKey});
    if(legacy){
      const detail = req.detail + "；舊版材料仍保留，請由 DM 確認實物確實符合新名稱。製卷須登記正確材料，不會自動轉換舊庫存。";
      return {req:{...req,detail},ok:false,manual:!options?.scribing,heldText:"舊版材料 "+legacyKey.slice(4)+" ×"+legacy.qty+"；須由 DM 確認",
        missing:[{label:reqLabel(req),needText:"價值至少 "+coinText(req.costCp)+" ×1",haveText:"舊版材料須核對，不自動替代"}]};
    }
    return { req, ok: !!found, held: found,
      heldText: found ? "持有 " + reqLabel(req) + "（" + coinText(found.valueCp) + "）×" + found.qty : "背包沒有符合的材料",
      missing: found ? [] : [{ label: reqLabel(req), needText: "價值至少 " + coinText(req.costCp) + " ×1", haveText: "0" }] };
  }
  const missingText = result => result.missing.map(m => "缺「" + m.label + "」：需要 " + m.needText + "，目前 " + m.haveText).join("；");

  function deductConfirmedMaterial(draft, spell, req, options) {
    let deducted = null;
    if(req.kind==="multi-priced"){
      const result=check({gear:draft},spell,options);if(!result.ok)throw Error("材料不足");
      const items=[];
      for(const x of result.held){if(!x.component.consumed)continue;for(const lot of x.allocation){
        if(!removeMaterial(draft,x.component.key,lot.valueCp,lot.qty))throw Error("材料不足");
        items.push({kind:"material",label:x.component.label,key:x.component.key,valueCp:lot.valueCp,qty:lot.qty});
      }}
      if(items.length)deducted={kind:"materials",label:items.map(x=>x.label+"（"+coinText(x.valueCp)+"）×"+x.qty).join("、"),items};
    } else if (req.kind === "coins" && req.consumed) {
      if (copperPieces(draft) < req.costCp) throw Error("銅幣不足");
      draft.gold.cp -= req.costCp;
      deducted = { kind: "coins", label: req.label, cp: req.costCp };
    } else if (req.kind === "priced" && req.consumed) {
      const held = check({ gear: draft }, spell, options).held;
      if (!held) throw Error("材料不足");
      if (held.fromGear) {
        draft.purchases[held.fromGear]--;
        if (!draft.purchases[held.fromGear]) delete draft.purchases[held.fromGear];
      } else if (!removeMaterial(draft, req.key, held.valueCp)) throw Error("材料不足");
      deducted = { kind: "material", label: reqLabel(req), key: req.key, valueCp: held.valueCp };
    }
    return deducted;
  }

  // A confirmed scribing supply plan never records a spell cast or consumes a slot.
  // Only source-verified priced, coin and fixed multi-component cases use this atomic path.
  function planScribingMaterial(gear, spell, confirmed) {
    if (!gear || confirmed !== true) return {ok:false,reason:"scribe-material-confirmation-required"};
    const result=check({gear},spell,{scribing:true}),req=result.req;
    if (!["priced","coins","multi-priced"].includes(req.kind)||req.manual||!result.ok) return {ok:false,reason:"scribe-component-required"};
    const draft=JSON.parse(JSON.stringify(gear));normalize(draft);
    try {const deducted=deductConfirmedMaterial(draft,spell,req,{scribing:true});return {ok:true,gear:draft,deducted};}
    catch (_) {return {ok:false,reason:"scribe-component-required"};}
  }

  /* Atomic confirmed cast. opts: {castId, confirmed, failBeforeCommit}.
     Only a confirmed, fully supplied cast mutates state, exactly once per
     castId. The deduction and its log entry commit together or not at all. */
  function cast(state, spell, opts = {}) {
    const { castId, confirmed } = opts;
    if (!state?.gear) return { ok: false, message: "找不到角色背包" };
    if (typeof castId !== "string" || !castId) return { ok: false, message: "缺少施法識別，未扣除任何材料" };
    const prior = (Array.isArray(state.gear.materialLog) ? state.gear.materialLog : [])
      .find(x => x && x.castId === castId);
    if (prior) return { ok: true, duplicate: true, deducted: prior.deducted || null,
      message: "本次施法已記錄，未重複扣除" };
    if (confirmed !== true) return { ok: false, cancelled: true, message: "已取消施法，未扣除任何材料" };
    const result = check(state, spell), req = result.req;
    if (result.manual && opts.manualConfirmed !== true)
      return { ok: false, manual: true, req, message: "材料須由 DM 確認持有（" + req.detail + "），未自動扣除" };
    if (!result.ok && !result.manual)
      return { ok: false, req, missing: result.missing, message: "材料不足，未施法也未扣除。" + missingText(result) };
    const draft = JSON.parse(JSON.stringify(state.gear));
    normalize(draft);
    let deducted = null;
    try {
      deducted=deductConfirmedMaterial(draft,spell,req);
      draft.materialLog = [...draft.materialLog,
        { castId, spellId: req.spellId, name: req.name, at: new Date().toISOString(), deducted }].slice(-LOG_CAP);
      if (typeof opts.failBeforeCommit === "function") opts.failBeforeCommit();
    } catch (e) {
      return { ok: false, req, message: "施法未完成，未扣除任何材料（" + (e.message || e) + "）" };
    }
    state.gear = draft;
    return { ok: true, req, deducted,
      message: result.manual ? "已登記施放「"+req.name+"」；材料由 DM 確認及處理，未自動扣除" : deducted ? "已施放「" + req.name + "」，扣除 " + deducted.label +
          (deducted.kind === "materials" ? "" : deducted.kind === "coins" ? " " + coinText(deducted.cp) : "（" + coinText(deducted.valueCp) + "）×1")
        : "已施放「" + req.name + "」，材料不消耗，未扣除" };
  }

  /* Shop catalog derived from priced requirements; unnamed materials stay
     spell-specific instead of inventing a name. Coins and unverified/manual compound
     materials are not sold as stock. */
  function catalog(spells) {
    const byId = new Map();
    for (const spell of spells || []) {
      const original = requirement(spell,{scribing:true});
      const parts=original.kind==="multi-priced"?original.components.map(x=>({...x,kind:"priced",name:original.name})): [original];
      for(const req of parts){
      if (req.kind !== "priced" || !req.label || req.ordinaryGear) continue;
      const id = "mat:" + req.key + "|" + req.costCp;
      const row = byId.get(id) || { id, n: "施法材料：" + reqLabel(req) + "（至少 " + coinText(req.costCp) + "）",
        cat: "施法材料", cp: req.costCp, materialKey: req.key, valueCp: req.costCp,
        marketKind: "material", spells: [], consumedAny: false, physicalConditions: [] };
      row.spells.push(req.name);
      if(original.physicalCondition&&!row.physicalConditions.includes(original.physicalCondition))row.physicalConditions.push(original.physicalCondition);
      row.consumedAny ||= req.consumed;
      byId.set(id, row);
      }
    }
    return [...byId.values()].map(row => ({ ...row,
      note: "供 " + row.spells.join("、") + " 使用" + (row.physicalConditions.length ? " · 抄寫備料候選；"+row.physicalConditions.join("；") : row.materialKey==="mat:白金戒指" ? " · 抄寫須備兩枚；施法者與目標各配戴一枚，DM 確認" : row.consumedAny ? " · 施放時會消耗" : " · 不消耗，只需持有") }))
      .sort((a, b) => a.cp - b.cp || a.n.localeCompare(b.n, "zh-Hant"));
  }
  function readiness(state, spells) {
    return (spells || []).map(spell => ({ spell, ...check(state, spell) }))
      .filter(r => r.req.kind !== "none");
  }
  function stockRows(gear, spells) {
    const names = new Map((spells || []).map(sp => { const f = spellFacts(sp); return [f.id, f.name]; }));
    return Object.entries(stockOf(gear)).flatMap(([key, tiers]) =>
      Object.entries(tiers).map(([valueCp, qty]) => ({
        key, valueCp: Number(valueCp), qty,
        label: key.startsWith("mat:") ? key.slice(4) : (names.get(key.slice(6)) || key.slice(6)) + "材料"
      }))).sort((a, b) => a.label.localeCompare(b.label, "zh-Hant") || a.valueCp - b.valueCp);
  }
  /* Shop/backpack cross-check: what prepared spells need, what is missing,
     and a one-click buy for purchasable gaps (existing data-buy handler). */
  function shopHTML(state, spells, catalogRows) {
    const rows = readiness(state, spells), stock = stockRows(state?.gear, spells);
    if (!rows.length && !stock.length) return "";
    const buyFor = r => (catalogRows || []).find(x => x.materialKey === r.req.key && x.valueCp >= r.req.costCp);
    const line = r => {
      const supply=r.req.manual&&["warding-bond","leomunds-secret-chest","clone","contingency","project-image","augury","find-the-path","scrying","magic-jar","clairvoyance","plane-shift","imprisonment"].includes(r.req.spellId)?check(state,r.spell,{scribing:true}):null;
      const purchaseCheck=supply?.req.kind==="multi-priced"?supply:r;
      const buys = !purchaseCheck.ok&&purchaseCheck.req.kind==="multi-priced"?purchaseCheck.missing.map(m=>buyFor({req:m})).filter(Boolean):!purchaseCheck.ok&&purchaseCheck.req.kind==="priced"?[buyFor(purchaseCheck)].filter(Boolean):[];
      const supplyText=supply?.req.kind==="multi-priced"?" · 抄寫材料："+(supply.ok?supply.heldText:missingText(supply)):"";
      const status = r.manual ? "DM 確認" : r.ok ? "材料齊備" : "缺料";
      return '<div class="shop-trading-row"><span><b>' + esc(r.req.name) + "</b> · " + esc(r.req.detail) +
        " · " + status + (r.ok || r.manual ? "（" + esc(r.heldText) + "）" : "：" + esc(missingText(r))) + esc(supplyText) + "</span>" +
        buys.map(buy=>'<button type="button" data-buy="' + esc(buy.id) + '">購買 ' + esc(buy.n) + "（" + coinText(buy.cp) + "）</button>").join("") + "</div>";
    };
    return '<section class="shop-trading" data-spell-materials><h3>施法材料對照</h3>' +
      "<p>依目前已準備／已知的法術檢查背包材料。消耗型施放成功後才扣除；未消耗型只檢查持有。已核實的複合材料分別檢查數量及價值；其他複合或待核材料由 DM 確認，不自動扣除。</p>" +
      (stock.length ? "<p>背包材料：" + stock.map(s => esc(s.label) + "（" + coinText(s.valueCp) + "）×" + s.qty).join("、") + "</p>" : "<p>背包尚無施法材料庫存。</p>") +
      (rows.length ? '<div class="shop-trading-list">' + rows.map(line).join("") + "</div>" : "") + "</section>";
  }
  /* Action-deck line + cast button for one spell row. */
  function deckHTML(result, spellId) {
    if (!result || result.req.kind === "none") return "";
    const r = result;
    const status = r.manual ? r.heldText
      : r.ok ? "材料齊備（" + r.heldText + "）" : "缺料：" + missingText(r);
    return '<div class="ps-ad-usage" data-spell-material><p>施法材料：' + esc(r.req.detail) + " · " + esc(status) + "</p>" +
      '<button type="button" data-material-cast="' + esc(spellId) + '">確認施放並處理材料</button>' +
      "<p>確認施放成功後才扣除消耗型材料；取消或材料不足不扣。法術位仍在原有計數器記錄。</p></div>";
  }
  return Object.freeze({ OVERRIDES, COMPOUND, requirement, check, cast, planScribingMaterial, matchesScribingRequirement, matchesManualScribingGear, catalog, readiness,
    addMaterial, removeMaterial, findStock, stockRows, normalize, shopHTML, deckHTML, missingText, coinText });
});
