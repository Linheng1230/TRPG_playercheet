"use strict";
/* Expansion spells: AU 33 + Faerûn 19 + SCAG 4 appended to the pinned PHB 391.
   Verifies counts, tuple/signature shape, source labels, creator glance,
   quick facts, dice merge, material requirements, and WoW isolation. */
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, "..");
const load = (f) => require(path.join(root, f));

load("assets/data/spells-phb-2024.js");
load("assets/data/spell-rules-2024.js");
assert.equal(globalThis.SPELLS_2024_TUPLES.length, 391, "pinned PHB tuples stay 391");
assert.equal(Object.keys(globalThis.SPELLS_2024_FULL_RULES).length, 391, "pinned PHB rules stay 391");
load("assets/data/spell-expansion-2024-catalog.js");
load("assets/spell-quick-facts-2024.js");
load("assets/creator-spell-preview-2024.js");
load("assets/creator-spell-glance-2024.js");
load("assets/data/shared-spell-dice-5r.js");
load("assets/spell-expansion-dice-2024.js");
const diceApi = load("assets/shared-spell-dice-5r.js");
const material = load("assets/spell-material-5r.js");

const T = globalThis.SPELLS_2024_TUPLES;
const R = globalThis.SPELLS_2024_FULL_RULES;
const X = globalThis.SPELL_EXPANSION_2024;
assert.equal(T.length, 447, "runtime tuples 391+56");
assert.equal(Object.keys(R).length, 447, "runtime rules 391+56");
assert.deepEqual({ ...X.counts }, { AU: 33, FRHOF: 19, SCAG: 4, total: 56 });

// Spell rule text must identify actual native/verified reference stat data.
assert.match(R["battle-familiar"],/跑團狀態.*生物/);
assert.doesNotMatch(R["battle-familiar"],/尚未收錄/);
for(const [id,parts] of [["summon-plant",["50＋10×（環階−5）","11＋環階","火焰易傷","1d10＋3＋環階","1d4＋環階","3d4","撤離"]],["summon-dinosaur",["60＋10×（環階−6）","11＋環階","2d10＋5＋環階","1d10＋5＋環階","20 呎","束縛","力量與體質豁免"]]]){
 for(const part of parts)assert.ok(R[id].includes(part),id+" missing "+part);
 assert.match(R[id],/使用者指定資料.*官方原文待核/);
 assert.doesNotMatch(R[id],/數據表尚未收錄/);
}
for(const id of ["battle-familiar","summon-plant","summon-dinosaur"]){
 const clean=globalThis.playerSpellRuleText2024(id,R[id]);
 assert(!/官方(?:英文)?原文待核|使用者指定資料/.test(clean),id+" editorial source note leaked");
 assert(R[id].includes("待核"),id+" raw provenance must remain");
 if(id!=="battle-familiar")assert(clean.includes("由 DM 結算"),id+" manual creature adjudication must remain");
}
assert.equal(globalThis.playerSpellRuleText2024("unverified-other", "尚未收錄，原文待核。"),"尚未收錄，原文待核。");
const expansion = T.filter((r) => r[15]);
assert.equal(expansion.length, 56);
assert.equal(expansion.filter((r) => r[15] === "AU").length, 33);
assert.equal(expansion.filter((r) => r[15] === "FRHOF").length, 19);
assert.equal(expansion.filter((r) => r[15] === "SCAG").length, 4);
for (const key of [0, 2, 3]) {
  const values = T.map((r) => r[key]);
  assert.equal(new Set(values).size, 447, "unique tuple field " + key);
}

const SCHOOLS = new Set("ACDEVINT");
const CLASSES = new Set("ABCDRPSKW");
const glance = globalThis.ZIZI_CREATOR_SPELL_GLANCE_2024;
const quick = globalThis.ZIZI_5R_SPELL_QUICK_FACTS_2024;
// Bidirectional material guard: a stated GP/SP/CP price must also exist in
// the structured signature, not only the reverse check in the main loop.
function assertExpansionPrice(row) {
  const comp=row[11],cost=row[14].c[3], explicit=[...comp.matchAll(/價值至少\s*(\d+(?:\.\d+)?)\s*(金幣|銀幣|銅幣)/gu)];
  assert.ok(explicit.length<=1,row[0]+" multiple prices need explicit component policy");
  if(explicit.length) {
    const [,amount,denomination]=explicit[0], expected=Number(amount)*({金幣:1,銀幣:.1,銅幣:.01})[denomination];
    assert.equal(cost,expected,row[0]+" explicit price must match signature");
    assert.notEqual(material.requirement(row).kind,"focus",row[0]+" price cannot use generic focus");
  } else assert.equal(cost,null,row[0]+" signature price needs explicit material text");
  assert.equal(!!row[14].c[4],comp.includes("會消耗"),row[0]+" consumption signature vs text");
}
for(const row of expansion)assertExpansionPrice(row);
for(const id of ["booming-blade","green-flame-blade","battle-familiar"]){
  const stale=structuredClone(expansion.find(row=>row[0]===id));
  stale[14].c[3]=null;
  assert.throws(()=>assertExpansionPrice(stale),/explicit price must match signature/,id+" old missing price mutation must fail");
}
for(const row of T){
  if(material.requirement(row).kind==="focus")
    assert.doesNotMatch(row[11],/價值至少|會消耗|不可用.*替代/,row[0]+" explicit material constraint cannot project as focus");
}
let diceSpells = 0, priced = 0, consumed = 0;
for (const row of expansion) {
  const [id, fvtt, en, zh, lv, school, con, rit, cls, time, range, comp, dur, short, sig, src] = row;
  assert.equal(fvtt, "", id + " must not fabricate an FVTT id");
  assert.ok(X.sourceLabels[src], id + " source label");
  assert.equal(X.sourceById[id], src, id + " sourceById");
  assert.ok(lv >= 0 && lv <= 9, id + " level");
  assert.ok(SCHOOLS.has(school), id + " school");
  assert.ok(cls.length && [...cls].every((c) => CLASSES.has(c)), id + " classes " + cls);
  assert.equal(new Set(cls).size, cls.length, id + " duplicate class code");
  assert.ok(short.length >= 8 && short.length <= 80, id + " short length " + short.length);
  assert.ok(R[id] && R[id].length >= 10, id + " full rule text");
  assert.ok(!/[A-Za-z]{4,}/.test(R[id].replace(/D20|DC|GP/g, "")), id + " full text leaks English prose");
  // signature shape mirrors build-5r-spell-data.js spellSignature()
  assert.ok(Array.isArray(sig.t) && sig.t.length >= 1, id + " sig.t");
  for (const [n, unit, condHash] of sig.t) {
    assert.ok(Number.isInteger(n) && n >= 1, id + " sig.t amount");
    assert.ok(["action", "bonus", "reaction", "minute", "hour"].includes(unit), id + " sig.t unit");
    assert.ok(condHash === "" || /^[0-9a-f]{16}$/.test(condHash), id + " condition hash");
    if (unit === "reaction") assert.ok(condHash, id + " reaction needs trigger hash");
  }
  assert.equal(sig.r[0], "point", id + " sig.r kind");
  assert.ok(["feet", "self", "touch"].includes(sig.r[1]), id + " sig.r unit");
  if (sig.r[1] === "feet") assert.equal(range, sig.r[2] + " 呎", id + " range text vs signature");
  if (sig.r[1] === "self") assert.equal(range, "自身", id + " self range text");
  if (sig.r[1] === "touch") assert.equal(range, "觸碰", id + " touch range text");
  const [v, s, m, cost, cons, matHash] = sig.c;
  assert.equal(comp.includes("聲語"), v, id + " verbal vs comp text");
  assert.equal(comp.includes("姿勢"), s, id + " somatic vs comp text");
  assert.equal(comp.includes("材料"), m, id + " material vs comp text");
  if (m) assert.ok(/^[0-9a-f]{16}$/.test(matHash), id + " material hash");
  else assert.equal(matHash, "", id + " no material hash without material");
  if (cost != null) {
    priced++;
    assert.ok(comp.includes(cost===0.1?"價值至少 1 銀幣":"價值至少 " + cost + " 金幣"), id + " priced comp text");
    assert.equal(comp.includes("會消耗"), cons, id + " consumed comp text");
  }
  if (cons) consumed++;
  const [dType, dCon, dAmount, dUnit] = sig.d;
  assert.equal(!!con, dCon, id + " concentration flag vs signature");
  if (dType === "instant") assert.equal(dur, "即效", id + " instant duration text");
  if (dType === "timed") {
    const unitZh = { minute: "分鐘", hour: "小時", round: "輪" }[dUnit];
    assert.equal(dur, (dCon ? "專注，最長 " : "") + dAmount + " " + unitZh, id + " duration text vs signature");
  }
  if (rit) assert.ok(["動作", "10 分鐘"].includes(time), id + " ritual casting time");
  // creator glance + quick facts must render for every expansion spell
  const sp = { identifier: id, n: zh, eng: en, lv, d: R[id], con: !!con, rit: !!rit };
  const g = glance.render(sp, 10, { time, range, dur });
  assert.ok(g.text.length > 0 && g.text.length <= 113, id + " glance length " + g.text.length + ": " + g.text);
  assert.ok(!/[,;:]/.test(g.text), id + " glance punctuation: " + g.text);
  const q = quick(sp, 10);
  assert.ok(q.damage || q.heal || q.effect || q.save || q.attack, id + " quick facts empty");
  // material requirement must resolve (priced / focus / compound / none)
  const req = material.requirement({ identifier: id, n: zh, cls, rit: !!rit, comp, signature: sig });
  assert.notEqual(req.kind, "unverified", id + " material unresolved: " + JSON.stringify(req));
  if (["booming-blade","green-flame-blade"].includes(id)) {
    assert.equal(cost,0.1,id+" exact price");assert.equal(req.kind,"compound");assert(req.manual&&!req.consumed);
  } else if (cost != null && id !== "deryans-helpful-homunculi") {
    assert.equal(req.kind, "priced", id + " priced material kind");
    assert.equal(req.costCp, cost * 100, id + " priced material cost");
    assert.equal(req.consumed, cons, id + " priced material consumed");
  }
  // dice entries merge and produce options at the spell's own level
  const dice = globalThis.SharedSpellDiceData5R["2024"][en];
  if (dice) {
    diceSpells++;
    assert.equal(dice.level, lv, id + " dice level");
    const opts = diceApi.options("2024", sp, 10, [lv, Math.min(9, lv + 1)], { abilityMod: 3, attack: 7 });
    assert.ok(opts.length >= dice.parts.length, id + " dice options");
    for (const o of opts) assert.ok(/^\d+d\d+([+-]\d+)?$/.test(o.expression), id + " dice expression " + o.expression);
  }
}
assert.ok(diceSpells >= 30, "expansion dice coverage " + diceSpells);
assert.ok(priced >= 12 && consumed >= 4, "priced/consumed coverage " + priced + "/" + consumed);

// Spot-check verified numbers that public sources commonly garble.
const byId = Object.fromEntries(expansion.map((r) => [r[0], r]));
const diceOf = (en) => globalThis.SharedSpellDiceData5R["2024"][en];
assert.equal(diceOf("Backlash").parts[0].up, "1d6");
assert.equal(diceOf("Cacophonic Shield").parts[0].up, "1d6");
assert.equal(diceOf("Laeral's Silver Lance").parts[0].up, "1d10");
assert.equal(diceOf("Spellfire Storm").parts[0].up, "1d10");
assert.equal(diceOf("Conjure Constructs").parts[0].up, "1d6");
assert.ok(!diceOf("Death Armor").parts[0].up, "Death Armor has no upcast");
assert.equal(byId["vision-of-elapsing-eons"][6], 0, "Vision is not concentration");
assert.equal(byId["vision-of-elapsing-eons"][12], "1 分鐘");
assert.equal(byId["fractured-awareness"][6], 1);
assert.equal(byId["entrancing-mirrors"][6], 1);
assert.equal(byId["hindsight"][12], "專注，最長 1 小時");
assert.ok(R["alustriels-mooncloak"].includes("解放"), "Mooncloak Liberation option present");
for (const id of ["battle-familiar", "summon-plant", "summon-dinosaur"])
  assert.ok(R[id].includes("待核"), id + " summon stat block marked pending");
for (const id of ["doomtide", "spellfire-storm", "songals-elemental-suffusion", "dirge"])
  assert.ok(R[id].includes("環法施法"), id + " circle casting documented");
// Artificer appears in AU class lists and is preserved, not dropped.
assert.ok(expansion.some((r) => r[8].includes("A")), "Artificer class code preserved");

// SCAG cantrips ship the TCE reprint facts under the SCAG source tag.
for (const id of ["booming-blade", "green-flame-blade", "lightning-lure", "sword-burst"]) {
  assert.equal(byId[id][15], "SCAG", id + " source tag");
  assert.equal(byId[id][8], "AKSW", id + " TCE class list");
  assert.equal(byId[id][4], 0, id + " cantrip level");
}
assert.equal(byId["booming-blade"][12], "1 輪", "Booming Blade TCE duration");
assert.ok(R["booming-blade"].includes("自願移動 5 呎以上"), "Booming Blade TCE move trigger");
assert.ok(R["green-flame-blade"].includes("不同生物"), "Green-Flame Blade TCE distinct second target");
assert.equal(diceOf("Lightning Lure").parts[0].scale["17"], "4d8");
assert.equal(diceOf("Sword Burst").parts[0].scale["17"], "4d6");
assert.ok(!diceOf("Booming Blade") && !diceOf("Green-Flame Blade"), "weapon-attack cantrips carry no dice entry (PHB policy)");

// Index wiring: catalog loads after PHB rules, before quick-facts/preview/glance.
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const at = (needle) => { const i = index.indexOf(needle); assert.ok(i >= 0, "index missing " + needle); return i; };
assert.ok(at("spells-phb-2024.js") < at("spell-expansion-2024-catalog.js"));
assert.ok(at("spell-rules-2024.js") < at("spell-expansion-2024-catalog.js"));
assert.ok(at("spell-expansion-2024-catalog.js") < at("spell-quick-facts-2024.js"));
assert.ok(at("spell-expansion-2024-catalog.js") < at("creator-spell-preview-2024.js"));
assert.ok(at("spell-expansion-2024-catalog.js") < at("creator-spell-glance-2024.js"));
assert.ok(at("data/shared-spell-dice-5r.js") < at("spell-expansion-dice-2024.js"));
assert.ok(index.includes('data-sf-group="src" data-sf-value="AU"'), "source filter AU chip");
assert.ok(index.includes('data-sf-group="src" data-sf-value="FRHOF"'), "source filter Faerûn chip");
assert.ok(index.includes('data-sf-group="src" data-sf-value="SCAG"'), "source filter SCAG chip");
assert.ok(index.includes('data-sf-group="cls" data-sf-value="A"'), "Artificer filter chip");

// WoW spells are not fabricated into the expansion catalog; the WoW entry
// carries no pending-authorization placeholder (private authorization mode deleted).
const catalogText = fs.readFileSync(path.join(root, "assets/data/spell-expansion-2024-catalog.js"), "utf8");
assert.ok(!/WoW|魔獸/.test(catalogText), "expansion catalog must not contain WoW content");
const wowEntry = fs.readFileSync(path.join(root, "assets/wow-dlc-entry.js"), "utf8");
assert.ok(!wowEntry.includes("pending-authorization"), "no WoW pending-authorization placeholder");
assert.ok(!wowEntry.includes("待授權"), "no WoW authorization-waiting copy");

console.log("SPELL_EXPANSION_2024_PASS", JSON.stringify({
  phb: 391, au: 33, faerun: 19, scag: 4, total: T.length, diceSpells, priced, consumed,
}));
