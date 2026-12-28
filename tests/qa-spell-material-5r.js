"use strict";
/* DND-MATERIAL: confirmed cast deducts atomically once; cancel/failure/
   shortage deduct nothing; non-consumed materials are checked only;
   shop materials enter the backpack and cross-check against prepared spells. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, "..");
const M = require(path.join(root, "assets/spell-material-5r.js"));
require(path.join(root, "assets/data/spells-phb-2024.js"));
require(path.join(root, "assets/data/spell-expansion-2024-catalog.js"));
const T = globalThis.SPELLS_2024_TUPLES, by = id => T.find(t => t[0] === id);
const state = (gear = {}) => ({ ruleset: "2024", gear: { gold: { pp: 0, gp: 0, sp: 0, cp: 0 }, purchases: {}, items: "", ...gear } });
const snap = s => JSON.stringify(s.gear);

// Requirement facts: 2024 examples + priced/focus/compound/none kinds.
assert.deepEqual(
  (({ kind, label, costCp, consumed }) => ({ kind, label, costCp, consumed }))(M.requirement(by("chromatic-orb"))),
  { kind: "priced", label: "鑽石", costCp: 5000, consumed: false });
assert.deepEqual(
  (({ kind, costCp, consumed }) => ({ kind, costCp, consumed }))(M.requirement(by("gentle-repose"))),
  { kind: "coins", costCp: 2, consumed: true });
assert.equal(M.requirement(by("identify")).consumed, false);
assert.equal(M.requirement(by("find-familiar")).consumed, true);
assert.equal(M.requirement(by("fireball")).kind, "focus");
assert.equal(M.requirement(by("clone")).kind, "compound");
assert.equal(M.requirement(by("acid-splash")).kind, "none");
assert.equal(by("chromatic-orb")[11], "聲語、姿勢、材料（一顆鑽石、價值至少 50 金幣）");
assert.equal(by("gentle-repose")[11], "聲語、姿勢、材料（2 枚銅幣、會消耗）");

// SRD 5.2.1 p.113: Bless specifically needs a Holy Symbol worth >=5 gp.
// Owning the actual equipment is enough; a generic pouch or focus is not.
{
 const spell=by("bless"), req=M.requirement(spell);
 assert.equal(req.kind,"priced","Bless must not accept a generic focus or pouch");
 assert.equal(req.costCp,500);assert.equal(req.consumed,false);
 assert.match(req.detail,/\u8056\u5fbd.*5.*\u4e0d\u6d88\u8017/);
 assert.match(spell[11],/\u8056\u5fbd.*5 \u91d1\u5e63.*\u4e0d\u6d88\u8017/);
 const pouch=state({purchases:{"g:\u6750\u6599\u5305":1}}),before=snap(pouch);
 assert.equal(M.check(pouch,spell).ok,false);
 assert.equal(M.cast(pouch,spell,{castId:"bless-pouch",confirmed:true,manualConfirmed:true}).ok,false);
 assert.equal(snap(pouch),before);
 for(const gear of [{purchases:{"g:\u8056\u5fbd":1}},{purchases:{"mkt:\u8056\u5fbd\uff08\u8b77\u7b26\uff09":1}},{items:"\u8056\u5fbd"}]){
  const c=state(gear),items=JSON.stringify(c.gear.purchases);
  assert(M.check(c,spell).ok);
  assert(M.cast(c,spell,{castId:"bless-symbol",confirmed:true}).ok);
  assert.equal(JSON.stringify(c.gear.purchases),items);
  assert.equal(c.gear.materialLog[0].deducted,null);
 }
 assert(!M.check(state({items:"\u6c92\u6709\u8056\u5fbd"}),spell).ok);
 assert(!M.catalog(T).some(x=>x.spells.includes(spell[3])),"Holy Symbol remains in the ordinary gear catalog");
 assert.match(M.shopHTML(pouch,[spell],M.catalog(T)),/\u8056\u5fbd.*5 gp|\u8056\u5fbd.*5 \u91d1\u5e63/);
}

// True Strike requires the actual proficient weapon; never convert copper
// value into a coin payment or treat a pouch/focus as the weapon.
{
 const row=by("true-strike"), r=M.requirement(row);
 assert.equal(r.kind,"compound");
 assert.equal(r.manual,true);assert.equal(r.consumed,false);
 assert.match(r.detail,/熟練.*至少 1 銅幣.*不消耗.*不可.*替代/);
 const s=state({items:"材料包",gold:{pp:0,gp:2,sp:0,cp:5}}), before=snap(s);
 assert.equal(M.check(s,row).ok,false);
 assert.equal(M.cast(s,row,{castId:"true-strike-no-weapon",confirmed:true}).ok,false);
 assert.equal(snap(s),before);
 assert(!M.catalog(T).some(x=>x.spells.includes(row[3])));
 assert.equal(M.cast(s,row,{castId:"true-strike-confirmed",confirmed:true,manualConfirmed:true}).ok,true);
 assert.deepEqual(s.gear.gold,{pp:0,gp:2,sp:0,cp:5});
}

// TCE reprint: the actual melee weapon worth at least 1 silver is required.
for(const id of ["booming-blade","green-flame-blade"]){
 const spell=by(id), req=M.requirement(spell);
 assert.equal(spell[14].c[3],.1,id+" exact price signature (GP)");
 assert.equal(req.kind,"compound",id+" weapon cannot be substituted by a component pouch");
 assert.equal(req.manual,true);assert.equal(req.consumed,false);
 assert.match(req.detail,/近戰武器.*1 銀幣.*不消耗.*不可.*替代/);
 const s=state({items:"材料包",gold:{pp:0,gp:2,sp:1,cp:5}}),before=snap(s);
 assert.equal(M.check(s,spell).ok,false);
 assert.equal(M.cast(s,spell,{castId:id+"-pouch",confirmed:true}).ok,false);
 assert.equal(snap(s),before);
 assert.equal(M.cast(s,spell,{castId:id+"-cancel",confirmed:false,manualConfirmed:true}).ok,false);
 assert.equal(snap(s),before);
 assert.equal(M.cast(s,spell,{castId:id+"-actual",confirmed:true,manualConfirmed:true}).ok,true);
 assert.deepEqual(s.gear.gold,{pp:0,gp:2,sp:1,cp:5});assert.equal(s.gear.materialLog.at(-1).deducted,null);
 assert(!M.catalog(T).some(x=>x.spells.includes(spell[3])),id+" no synthetic material stock");
}
// The compact cantrip tooltip must use the same priced, non-consumed material card
// as the sheet. Exercise the actual formatter and canonical tuple in a small VM.
{
 const vm=require("node:vm");
 const compact=fs.readFileSync(path.join(root,"assets/cantrip-tooltip-2024.js"),"utf8");
 const creature=fs.readFileSync(path.join(root,"assets/creature-import-5r.js"),"utf8");
 const renderPrice=creature.slice(creature.indexOf("function materialPriceText("),creature.indexOf("function spellCompendiumHTML("));
 const renderCompact=compact.slice(compact.indexOf("  function compactHTML("),compact.indexOf("  spellTipHTML=function("));
 const spells=T.filter(t=>["booming-blade","green-flame-blade","fire-bolt"].includes(t[0])).map(t=>({identifier:t[0],eng:t[2],n:t[3],lv:t[4],d:"fixture",signature:t[14]}));
 const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const context=vm.createContext({SPELLS:spells,S:{ruleset:"2024"},window:{},ESC:esc,escape:esc,spellMetaDb:()=>({}),normalizeSpellName2024:s=>s,source:{},saveNames:{},materialText:()=>"",original:()=>"",formatSpellRuleHTML:s=>s,spellNameHTML:s=>s.n,displaySpellCastingTime:s=>s,displaySpellComponents2024:s=>s,fact:()=>"",row:()=>""});
 vm.runInContext(renderPrice+"\nwindow.CreatureImport5R={spellMaterialHTML};\n"+renderCompact,context);
 for(const sp of spells){
  const html=context.compactHTML(sp.n);
  if(sp.identifier==="fire-bolt"){assert.doesNotMatch(html,/ci-material-price/);continue}
  assert.match(html,/class="ci-material-price"[^>]*>[^<]*10 CP/);
  assert.match(html,/class="ci-material-consume"[^>]*>施法時不消耗/);
 }
 console.log("PASS compact weapon cantrip uses the actual priced material card; no-cost cantrip unaffected");
}
// Complete 2024 level 1–3 non-substitutable material facts (PHB + AU/Faerûn expansion).
{
  const rows=T.filter(t=>t[4]>=1&&t[4]<=3).map(M.requirement).filter(r=>!["none","focus"].includes(r.kind));
  assert.equal(rows.length,27);assert.equal(rows.filter(r=>r.consumed).length,12); // +5 expansion (Battle Familiar/Dueling Ground/Death Armor/Deryan compound/Laeral)
  assert.equal(rows.filter(r=>r.kind==="unverified").length,0,"every low-level priced material has its verified name");
  for(const [id,re] of [["augury",/占卜.*25 金幣/],["clairvoyance",/角笛.*玻璃眼.*100 金幣/],["conjure-barrage",/近戰或遠程武器.*1 銅幣/]]){
   const r=M.requirement(by(id));assert.equal(r.manual,true);assert.equal(r.consumed,false);assert.match(r.detail,re);
   if(id==="clairvoyance"){assert(M.catalog([by(id)]).some(x=>x.materialKey==="mat:鷹眼術用法器"&&x.valueCp===10000&&/DM 確認.*聆聽.*觀看/.test(x.note)));}else if(id==="augury"){const req=M.requirement(by(id),{scribing:true});assert.deepEqual(req.components.map(x=>[x.key,x.costCp,x.consumed]),[["mat:占卜用品",2500,false]]);assert(M.catalog([by(id)]).some(x=>x.materialKey==="mat:占卜用品"&&x.valueCp===2500&&/DM 確認/.test(x.note)));}else assert(!M.catalog(T).some(x=>x.spells.includes(by(id)[3])),"alternatives or existing weapons are not fabricated shop stock");
  }
  for(const [id,cp,re] of [["summon-beast",20000,/羽毛.*獸毛.*魚尾.*鍍金橡實/],["summon-fey",30000,/鍍金花朵/],["summon-undead",30000,/鍍金頭骨/]]){
    const r=M.requirement(by(id));assert.equal(r.kind,"priced");assert.equal(r.costCp,cp);assert.equal(r.consumed,false);assert.match(r.label,re);
    const s=state({items:"材料包"});assert.equal(M.check(s,by(id)).ok,false,"pouch cannot substitute a priced material");
    const stock=M.catalog(T).find(x=>x.materialKey===r.key);assert.equal(stock.cp,cp);assert(M.addMaterial(s.gear,stock.materialKey,cp));
    for(const castId of ["one","two"])assert.equal(M.cast(s,by(id),{castId,confirmed:true}).ok,true);
    assert.equal(s.gear.materials[r.key][cp],1,"reusable material survives two confirmed casts");
  }
  assert.match(by("magic-mouth")[11],/翡翠粉末.*10 金幣.*會消耗/);
  assert.match(by("conjure-barrage")[13],/揮動.*武器/);
  assert.doesNotMatch(by("conjure-barrage")[13],/以一件武器或彈藥/);
}
// Complete 2024 level 4–5 non-substitutable materials (PHB + expansion).
{
 const rows=T.filter(t=>t[4]===4||t[4]===5).map(M.requirement).filter(r=>!["none","focus"].includes(r.kind));
 assert.equal(rows.length,23); // +3 expansion (Summon Plant/Mooncloak/Songal)
 assert.equal(rows.filter(r=>r.kind==="unverified").length,0,"all 4–5 level priced materials verified");
 for(const [id,cp,label] of [
 ["summon-aberration",40000,"裝有醃漬觸手與眼球的白金鑲嵌小瓶"],
 ["summon-construct",40000,"金屬密碼箱"],
 ["summon-elemental",40000,"裝有空氣、小石子、灰燼與水的鑲金小瓶"],
 ["summon-celestial",50000,"金製聖物匣"]]){
  const t=by(id),r=M.requirement(t);assert.equal(r.kind,"priced");assert.equal(r.costCp,cp);assert.equal(r.consumed,false);assert.equal(r.label,label);assert(t[11].includes(label));
  const s=state({items:"材料包"});assert(!M.check(s,t).ok);assert(!M.cast(s,t,{castId:"missing",confirmed:true}).ok);
  const item=M.catalog(T).find(i=>i.materialKey===r.key&&i.valueCp===cp);assert(item);assert.equal(item.cp,cp);
  assert(M.addMaterial(s.gear,r.key,cp-1));assert(!M.check(s,t).ok);
  assert(M.addMaterial(s.gear,r.key,cp));for(const castId of ["loaded","again"])assert(M.cast(s,t,{castId,confirmed:true}).ok);
  assert.equal(s.gear.materials[r.key][cp],1);assert.equal(s.gear.materials[r.key][cp-1],1);
 }
 for(const [id,component] of [["conjure-volley",/近戰或遠程武器.*1 銅幣/],["steel-wind-strike",/近戰武器.*1 銀幣/],["swift-quiver",/箭袋.*1 金幣/],["scrying",/法器.*1000 金幣.*水晶球.*鏡子.*盛水盆/]]){
  const t=by(id),r=M.requirement(t);assert.equal(r.kind,"compound");assert(r.manual);assert.match(r.detail,component);if(id==="scrying"){assert(M.catalog([t]).some(x=>x.materialKey==="mat:探知專用法器"&&x.valueCp===100000&&/DM 確認/.test(x.note)));}else assert(!M.catalog(T).some(x=>x.spells.includes(t[3])));
  const s=state({items:"材料包"});const before=snap(s);assert(!M.cast(s,t,{castId:"x",confirmed:true}).ok);assert.equal(snap(s),before);
  const yes=M.cast(s,t,{castId:"y",confirmed:true,manualConfirmed:true});assert(yes.ok);assert.equal(yes.deducted,null);
 }
 assert.match(by("divination")[11],/薰香.*25 金幣.*會消耗/);
 assert.match(by("awaken")[11],/瑪瑙.*1000 金幣.*會消耗/);
 assert.match(by("planar-binding")[11],/寶石.*1000 金幣.*會消耗/);
 assert.match(by("conjure-volley")[13],/揮動.*武器.*8d8.*力場/);assert.doesNotMatch(by("conjure-volley")[13],/以一發彈藥/);
 assert.doesNotMatch(by("scrying")[13],/^以水晶球/);
}
// Complete 2024 level 6–9 material names and special timing/target requirements (PHB + expansion).
{
 const rows=T.filter(t=>t[4]>=6).map(M.requirement).filter(r=>!["none","focus"].includes(r.kind));
 assert.equal(rows.length,34); // +5 expansion (Summon Dinosaur/Iron Body/Hindsight/Invulnerability/Effulgent Spheres)assert.equal(rows.filter(r=>r.kind==="unverified").length,0,"all 6–9 level priced materials verified");
 for(const [id,cp,label] of [
 ["circle-of-death",50000,"黑珍珠粉末"],
 ["summon-fiend",60000,"帶血的小瓶"],
 ["tashas-bubbling-cauldron",50000,"鍍金長柄勺"],
 ["mordenkainens-sword",25000,"微型劍"]]){
  const t=by(id),r=M.requirement(t);assert.equal(r.kind,"priced");assert.equal(r.costCp,cp);assert.equal(r.consumed,false);assert.equal(r.label,label);assert(t[11].includes(label));
  const s=state({items:"材料包"});assert(!M.check(s,t).ok);assert(!M.cast(s,t,{castId:"missing",confirmed:true}).ok);
  const item=M.catalog(T).find(i=>i.materialKey===r.key&&i.valueCp===cp);assert(item);assert.equal(item.cp,cp);
  assert(M.addMaterial(s.gear,r.key,cp));for(const castId of ["high-one","high-two"])assert(M.cast(s,t,{castId,confirmed:true}).ok);
  assert.equal(s.gear.materials[r.key][cp],1);
 }
 for(const [id,re] of [
 ["contingency",/鑲寶石.*自身.*1500 金幣.*隨身/],
 ["create-undead",/每具屍體.*黑瑪瑙.*150 金幣.*不消耗/],
 ["drawmijs-instant-summons",/藍寶石.*1000 金幣.*捏碎/],
 ["find-the-path",/占卜工具.*紙牌.*符文.*100 金幣/],
 ["forbiddance",/紅寶石粉末.*1000 金幣.*第 30 次.*消耗/],
 ["magic-jar",/寶石.*水晶.*聖物匣.*500 金幣/],
 ["plane-shift",/分叉金屬棒.*250 金幣.*位面/],
 ["project-image",/自身.*小雕像.*5 金幣/],
 ["imprisonment",/目標.*小雕像.*5000 金幣/]]){
  const t=by(id),r=M.requirement(t);assert.equal(r.kind,"compound");assert(r.manual);assert.match(r.detail,re);if(["contingency","project-image","find-the-path","scrying","magic-jar","plane-shift","imprisonment"].includes(id)){const supply=M.requirement(t,{scribing:true});assert.equal(supply.kind,"multi-priced");assert.equal(supply.components.length,1);assert(M.catalog([t]).some(x=>x.materialKey===supply.components[0].key&&x.valueCp===supply.components[0].costCp));}else assert(!M.catalog(T).some(x=>x.spells.includes(t[3])));
  const s=state({items:"材料包"}),before=snap(s);assert(!M.cast(s,t,{castId:"a",confirmed:true}).ok);assert.equal(snap(s),before);
  assert.equal(M.cast(s,t,{castId:"b",confirmed:true,manualConfirmed:true}).deducted,null);
 }
 assert.equal(T.map(M.requirement).filter(r=>r.kind==="unverified").length,0,"all 447 spell material requirements (PHB 391 + expansion 56) resolved or explicit manual");
}
// Shortage: explicit missing prompt, cast mutates nothing.
{
  const s = state(), before = snap(s);
  const check = M.check(s, by("chromatic-orb"));
  assert.equal(check.ok, false);
  assert.match(M.missingText(check), /缺「鑽石」：需要 價值至少 50 gp/);
  const r = M.cast(s, by("chromatic-orb"), { castId: "c-short", confirmed: true });
  assert.equal(r.ok, false); assert.match(r.message, /材料不足/);
  assert.equal(snap(s), before);
}
// Cancel: nothing deducted, no log entry.
{
  const s = state({ gold: { pp: 0, gp: 1, sp: 0, cp: 0 } }), before = snap(s);
  const r = M.cast(s, by("gentle-repose"), { castId: "c-cancel", confirmed: false });
  assert.equal(r.cancelled, true); assert.equal(snap(s), before);
}
// Consumed coins: exactly 2 cp deducted; retry with same castId is a no-op;
// a new castId deducts again.
{
  const s = state({ gold: { pp: 2, gp: 3, sp: 1, cp: 10 } }); // actual copper pieces
  const r = M.cast(s, by("gentle-repose"), { castId: "c-1", confirmed: true });
  assert.equal(r.ok, true); assert.equal(s.gear.gold.cp, 8);
  const retry = M.cast(s, by("gentle-repose"), { castId: "c-1", confirmed: true });
  assert.equal(retry.duplicate, true); assert.equal(s.gear.gold.cp, 8);
  assert.equal(M.cast(s, by("gentle-repose"), { castId: "c-2", confirmed: true }).ok, true);
  assert.equal(s.gear.gold.cp, 6);
  assert.equal(s.gear.materialLog.length, 2);assert.deepEqual(s.gear.gold,{pp:2,gp:3,sp:1,cp:6});
}
// Failure before commit: atomic, nothing deducted and no log entry.
{
  const s = state({ gold: { pp: 0, gp: 1, sp: 0, cp: 2 } }), before = snap(s);
  const r = M.cast(s, by("gentle-repose"),
    { castId: "c-fail", confirmed: true, failBeforeCommit: () => { throw Error("save failed"); } });
  assert.equal(r.ok, false); assert.equal(snap(s), before);
  // Same castId may be retried after the failure and then deducts once.
  assert.equal(M.cast(s, by("gentle-repose"), { castId: "c-fail", confirmed: true }).ok, true);
  assert.equal(s.gear.gold.gp, 1); assert.equal(s.gear.gold.sp, 0); assert.equal(s.gear.gold.cp, 0);
}
// SRD 5.2.1: Gentle Repose needs two actual copper coins, not equivalent credit.
{
 const s=state({gold:{pp:2,gp:99,sp:5,cp:1}}),before=snap(s);
 assert.equal(M.check(s,by("gentle-repose")).ok,false);
 assert(!M.cast(s,by("gentle-repose"),{castId:"bad-coins",confirmed:true}).ok);assert.equal(snap(s),before);
}
// Verify actual CC SRD material names; quantity/choice-specific or unverified sources remain manual.
{
 assert.equal(M.requirement(by("magic-mouth")).label,"翡翠粉末");
 assert.deepEqual([M.requirement(by("gate")).key,M.requirement(by("gate")).costCp],["mat:鑽石",500000]);
 assert.equal(M.requirement(by("awaken")).label,"瑪瑙");
 assert.equal(M.requirement(by("create-undead")).manual,true);
 // The 2024 PHB now identifies the exact assembled focus; an ambiguous legacy
 // spell-specific stock row is preserved but never silently relabeled or accepted.
 assert.equal(M.requirement(by("summon-beast")).kind,"priced");
 const s=state({materials:{"spell:summon-beast":{20000:1}}}),before=snap(s);
 assert(!M.cast(s,by("summon-beast"),{castId:"legacy-beast",confirmed:true}).ok);assert.equal(snap(s),before);
 assert(!M.cast(s,by("summon-beast"),{castId:"legacy-beast",confirmed:true,manualConfirmed:true}).ok);
 assert.deepEqual(s.gear.materials,{"spell:summon-beast":{20000:1}});
 assert.match(M.requirement(by("mending")).detail,/天然磁石/);
}
// Non-consumed priced material: held check only, stock untouched; a larger
// diamond also satisfies the 50 gp requirement.
{
  const s = state(); M.addMaterial(s.gear, "mat:鑽石", 5000);
  const r = M.cast(s, by("chromatic-orb"), { castId: "c-orb", confirmed: true });
  assert.equal(r.ok, true); assert.equal(r.deducted, null);
  assert.equal(s.gear.materials["mat:鑽石"][5000], 1);
  const s2 = state(); M.addMaterial(s2.gear, "mat:鑽石", 30000);
  assert.equal(M.check(s2, by("chromatic-orb")).ok, true);
  const s3 = state(); M.addMaterial(s3.gear, "mat:鑽石", 2500);
  assert.equal(M.check(s3, by("chromatic-orb")).ok, false);
}
// Consumed priced material: smallest sufficient tier is consumed whole.
{
  const s = state(); M.addMaterial(s.gear, "mat:薰香", 1000); M.addMaterial(s.gear, "mat:薰香", 100000);
  const r = M.cast(s, by("find-familiar"), { castId: "c-fam", confirmed: true });
  assert.equal(r.ok, true); assert.equal(r.deducted.valueCp, 1000);
  assert.deepEqual(s.gear.materials["mat:薰香"], { 100000: 1 });
}
// Ordinary-gear holy water counts and is consumed from purchases.
{
  const s = state({ purchases: { "g:聖水": 1 } });
  const r = M.cast(s, by("protection-from-evil-and-good"), { castId: "c-holy", confirmed: true });
  assert.equal(r.ok, true); assert.equal(s.gear.purchases["g:聖水"], undefined);
}
// Focus materials: pouch/focus required, never deducted.
{
  const s = state();
  assert.equal(M.check(s, by("fireball")).ok, false);
  assert.match(M.missingText(M.check(s, by("fireball"))), /材料包或施法法器/);
  s.gear.purchases["g:材料包"] = 1;
  const r = M.cast(s, by("fireball"), { castId: "c-fire", confirmed: true });
  assert.equal(r.ok, true); assert.equal(r.deducted, null);
  assert.equal(s.gear.purchases["g:材料包"], 1);
}
// A focus substitutes only for spells associated with its permitted class.
// No automatic eligibility for unrelated grants or ambiguous free-text possession.
{
 const spell=by("fireball"), wizard=gear=>({...state(gear),cls:{n:"法師"},classLevels:{法師:5},prepared:new Set(["火球術"])});
 const wrong=wizard({purchases:{"g:聖徽":1}}),before=snap(wrong);
 assert.equal(M.check(wrong,spell).ok,false,"a holy symbol cannot substitute for a wizard spell");
 assert.equal(M.check(wrong,spell).manual,true);
 assert(!M.cast(wrong,spell,{castId:"wrong-focus",confirmed:true}).ok);assert.equal(snap(wrong),before);
 assert(M.check(wizard({purchases:{"g:奧術法器":1}}),spell).ok);
 assert(M.check(wizard({purchases:{"mkt:奧術法器（法球）":1}}),spell).ok,"Purchased official orb is recognized");
 assert(!M.check(wizard({purchases:{"mkt:德魯伊法器（木杖）":1}}),spell).ok,"A druidic focus is not a wizard focus");
 assert(!M.check(wizard({purchases:{"mkt:奧術法器（偽造）":1}}),spell).ok,"Unrecognized variant is not accepted");

 assert(M.check(wizard({purchases:{"g:法術書":1}}),spell).ok);
 assert(M.check(wizard({items:"背包、奧術法器、法術書"}),spell).ok);
 assert(!M.check(wizard({items:"沒有奧術法器"}),spell).ok);
 const grant=wizard({purchases:{"g:奧術法器":1}});grant.prepared=new Set();
 assert.equal(M.check(grant,spell).manual,true);
 const cleric={...state({purchases:{"g:聖徽":1}}),cls:{n:"牧師"},prepared:new Set([by("bless")[3]])};
 assert(M.check(cleric,by("bless")).ok);
 assert(!M.check({...cleric,prepared:new Set(["火球術"])},spell).ok);
 const druid={...state({purchases:{"g:德魯伊法器":1}}),cls:{n:"德魯伊"},cantrips:new Set([by("mending")[3]])};
 assert(M.check(druid,by("mending")).ok);
 const unknown=state({items:"兩顆天然磁石"});
 const r=M.check(unknown,by("mending"));assert.equal(r.ok,false);assert.equal(r.manual,true);
 assert(M.cast(unknown,by("mending"),{castId:"actual-lodestones",confirmed:true,manualConfirmed:true}).ok);
 assert.equal(unknown.gear.items,"兩顆天然磁石");assert.equal(unknown.gear.materialLog[0].deducted,null);
}
// Compound material: manual DM confirmation only, never auto-deducted.
{
  const s = state({ gold: { pp: 0, gp: 9999, sp: 0, cp: 0 } }), before = snap(s);
  const r = M.cast(s, by("clone"), { castId: "c-clone", confirmed: true });
  assert.equal(r.ok, false); assert.equal(r.manual, true); assert.equal(snap(s), before);
  const ok = M.cast(s, by("clone"), { castId: "c-clone", confirmed: true, manualConfirmed: true });
  assert.equal(ok.ok, true); assert.equal(ok.deducted, null);
  assert.equal(s.gear.gold.gp, 9999);
}
// Shop catalog -> backpack -> readiness cross-check.
{
  const catalog = M.catalog(T);
  assert(catalog.length>0);assert(catalog.every(x=>x.materialKey.startsWith("mat:")),"no fabricated spell-specific shop stock");
  const diamond = catalog.find(x => x.materialKey === "mat:鑽石" && x.valueCp === 5000);
  assert.ok(diamond && diamond.cat === "施法材料" && diamond.cp === 5000);
  assert.match(diamond.note, /繁綵球/);
  assert.ok(!catalog.some(x => x.materialKey === "mat:銅幣"), "coins are not sold as stock");
  assert.deepEqual(catalog.filter(x=>x.spells.includes("克隆術")).map(x=>[x.materialKey,x.valueCp]).sort(),[["mat:可密封容器",200000],["mat:鑽石",100000]],"only verified exact scribe stock for Clone");
  assert(catalog.filter(x=>x.spells.includes("克隆術")).some(x=>x.materialKey==="mat:可密封容器"&&/DM 確認/.test(x.note)));
  assert.deepEqual(catalog.filter(x=>x.spells.includes("觸發術")).map(x=>[x.materialKey,x.valueCp]),[["mat:鑲寶石自身小雕像",150000]],"only exact scribe stock; casting stays manual");
  assert.deepEqual(catalog.filter(x=>x.spells.includes("投影術")).map(x=>[x.materialKey,x.valueCp]),[["mat:自身小雕像",500]]);
  const s = state();
  let html = M.shopHTML(s, [by("chromatic-orb"), by("gentle-repose")], catalog);
  assert.match(html, /缺料/); assert.match(html, new RegExp('data-buy="' + diamond.id.replace(/[|]/g, "\\|") + '"'));
  // Simulate the shop purchase landing in the backpack (buyShopItem hook).
  assert.equal(M.addMaterial(s.gear, diamond.materialKey, diamond.valueCp), true);
  assert.equal(M.check(s, by("chromatic-orb")).ok, true);
  html = M.shopHTML(s, [by("chromatic-orb")], catalog);
  assert.match(html, /材料齊備/); assert.match(html, /背包材料：鑽石（50 gp）×1/);
  // Refund path requires the stock to still be held.
  assert.equal(M.removeMaterial(s.gear, diamond.materialKey, diamond.valueCp), true);
  assert.equal(M.removeMaterial(s.gear, diamond.materialKey, diamond.valueCp), false);
}
// An inventory cap must reject the whole addition, never silently truncate it.
{
  const s = state({ materials: { "mat:鑽石": { 5000: 9998 } } });
  assert.equal(M.addMaterial(s.gear, "mat:鑽石", 5000), true);
  const before = snap(s);
  assert.equal(M.addMaterial(s.gear, "mat:鑽石", 5000), false);
  assert.equal(snap(s), before);
  assert.equal(M.addMaterial(s.gear, "mat:鑽石", 5000, 2), false);
  assert.equal(snap(s), before);
}
// Normalize drops corrupt stock/log rows, keeps valid ones (old saves load).
{
  const gear = { materials: { "mat:鑽石": { 5000: 2, bad: 1, 100: 0 }, junk: [1] },
    materialLog: [{ castId: "a", spellId: "x" }, { nope: true }] };
  M.normalize(gear);
  assert.deepEqual(gear.materials, { "mat:鑽石": { 5000: 2 } });
  assert.equal(gear.materialLog.length, 1);
  assert.deepEqual(M.normalize({}).materials, {});
}
// Wiring: shop catalog/buy/refund, deck button, load normalize, script tag.
{
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  for (const needle of ["assets/spell-material-5r.js", "materialCatalog5R()", "addMaterial(materialDraft,item.materialKey",
      "removeMaterial(S.gear,item.materialKey", "shopHTML(S,preparedMaterialSpells5R(),all)",
      "SpellMaterial5R?.normalize(S.gear)", '"施法材料"'])
    assert.ok(html.includes(needle), "index wiring missing: " + needle);
  const adapter = fs.readFileSync(path.join(root, "assets/play-action-deck-adapter-5r.js"), "utf8");
  assert.ok(adapter.includes("data-material-cast") && adapter.includes("materialCastAttempt"));
  const deck = fs.readFileSync(path.join(root, "assets/play-action-deck-5r.js"), "utf8");
  assert.ok(deck.includes("r.materialHtml"));
}
console.log(JSON.stringify({ pass: true, catalog: M.catalog(T).length,
  scenarios: ["shortage", "cancel", "coins-deduct", "retry-idempotent", "atomic-failure",
    "non-consumed-check", "consumed-tier", "gear-holy-water", "focus", "compound-manual",
    "shop-to-backpack", "normalize", "wiring"] }));

// Preserve old generic stock intact, never count it as the newly verified physical component.
for(const [id,oldKey,cp,newKey] of [["summon-construct","mat:上鎖的盒子",40000,"mat:金屬密碼箱"],["summon-celestial","mat:聖物匣",50000,"mat:金製聖物匣"]]){
 const sp=by(id),c=state({materials:{[oldKey]:{[cp]:1}}}),before=snap(c);
 assert.equal(M.requirement(sp).key,newKey);
 assert.equal(M.check(c,sp).ok,false);
 assert(M.check(c,sp).manual,"qualifying old stock needs explicit DM verification");
 assert(!M.cast(c,sp,{castId:"legacy",confirmed:true}).ok);assert.equal(snap(c),before);
 assert(!M.planScribingMaterial(c.gear,sp,true).ok,"generic legacy stock cannot be silently used for inscription");
 assert.match(M.shopHTML(c,[sp],M.catalog(T)),/舊版材料.*DM 確認/);
 assert(M.cast(c,sp,{castId:"legacy",confirmed:true,manualConfirmed:true}).ok);
 assert.deepEqual(c.gear.materials,{[oldKey]:{[cp]:1}});
 assert(M.addMaterial(c.gear,newKey,cp));
 assert(M.check(c,sp).ok);
 assert(M.cast(c,sp,{castId:"exact",confirmed:true}).ok);
 assert.deepEqual(c.gear.materials,{[oldKey]:{[cp]:1},[newKey]:{[cp]:1}});
}
assert.equal(M.requirement(by("holy-aura")).key,"mat:聖物匣");
console.log("PASS precise summon materials preserve and distinguish old stock from exact named materials");
