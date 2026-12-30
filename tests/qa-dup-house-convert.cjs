"use strict";
/* 複製並轉房規版：純轉換函式（convertToHouseSave5R／houseConvertHpReceipts5R）
 * 與房規存檔驗證（validateHouseP0Save）、實際 hpTotal 的一致性。
 * 斷言重點：原角色逐項不變、複製版逐級 HP 增益不變（總生命值不變）、
 * 無等值收據的等級（原骰面 1／2）只標 pending 不改值、資格不符回 null、
 * 轉換結果通過載入器同款房規驗證、屬性確認狀態原樣保留（同步守衛等價）。 */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const api = require("../assets/house-rules-p0-5r.js");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
function extract(name, end) {
  const i = html.indexOf("function " + name + "("), j = html.indexOf(end, i);
  assert(i >= 0 && j > i, name); return html.slice(i, j);
}
const CLASSES = [{ n: "戰士", hd: 10 }, { n: "法師", hd: 6 }, { n: "牧師", hd: 8 }, { n: "盜賊", hd: 8 }];
const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"].map(k => ({ k }));

const convertSrc =
  extract("houseP0DlcBlocked", "\nfunction houseP0Enabled") + "\n" +
  extract("houseConvertHpReceipts5R", "\nfunction convertToHouseSave5R(") + "\n" +
  extract("convertToHouseSave5R", "\nfunction dupHouseChar(");
const convert = new Function("window", "CLASSES", "SAVE_VERSION",
  convertSrc + "\nreturn convertToHouseSave5R")({ HouseRulesP0: api }, CLASSES, 12);

const validate = new Function("window", "CLASSES", "BACKGROUNDS", "ABILITIES", "SAVE_VERSION", "originFeatChoiceSpec2024", "houseOriginEligible", "featSpellDef",
  extract("houseP0DlcBlocked", "\nfunction houseP0Enabled") + "\n" +
  extract("validateHouseP0Save", "\n/* 容錯讀取") + "\nreturn validateHouseP0Save")(
  {
    HouseRulesP0: api,
    // Converted saves never carry lifeSelections; the real validator only
    // normalizes that field here. The browser QA covers the live loader path.
    FeatExpansion2024: { validateLifeSelections: raw => raw == null ? {} : (() => { throw Error("unexpected lifeSelections in fixture"); })() },
  },
  CLASSES, [], ABILITIES, 12,
  () => null, () => true, () => null);

/* ---- hpTotal（比照 qa-hp-upgrade-instructions-2024 的抽函式方式） ---- */
const canonical = {}; new Function("globalThis", fs.readFileSync(path.join(__dirname, "..", "assets/data/canonical-5r-zh-names.js"), "utf8"))(canonical);
const feat = extract("featId5R", "\n\nconst SKILLS"), hp = extract("hpTotal", "\n/* ============ 步驟條");
const runHp = new Function("S", "originFeats", "finalScore", "mod", "houseP0Enabled", "window", "wowPrivateProvider5R", "NAMES5R", "ORIGIN_FEAT_IDENTIFIER_2024", "ensureClassLevels", "CLASSES",
  feat + "\n" + hp + "\nreturn hpTotal()");
const hpOf = (save, house) => runHp(
  { ruleset: "2024", cls: CLASSES.find(c => c.n === save.cls) || null, sp: { n: save.sp || "人類" }, spChoices: save.spChoices || {}, level: save.level, hpMode: save.hpMode, hpRolls: save.hpRolls || {}, hpRollsByClass: {}, houseP0: save.houseP0 || null },
  () => [], () => save.__con, n => Math.floor((n - 10) / 2), () => house, { HouseRulesP0: api }, () => null,
  canonical.ZIZI_5R_CANONICAL_NAMES, { "堅韌": "tough" }, () => {}, CLASSES);

function baseSave(over) {
  return Object.assign({
    v: 10, ruleset: "2024", id: "orig1", ts: 1700000000000, cls: "戰士", classConfirmed: true,
    bg: "士兵", sp: "人類", bgConfirmed: true, spConfirmed: true, abilitiesConfirmed: true,
    method: "array", base: { str: 16, dex: 12, con: 14, int: 10, wis: 11, cha: 8 }, rolled: [],
    level: 3, hpMode: "roll", hpRolls: { 2: 10, 3: 4 }, hpRollsByClass: {},
    asi: {}, skills: [], gear: { armor: "", weapons: [], magicItems: [], items: "", gold: { pp: 0, gp: 15, sp: 0, cp: 0 } },
    spChoices: {}, originFeatChoices: {}, featSpells: {}, meta: { name: "房規測試員" }, __con: 14,
  }, over);
}

/* 1) roll 制：逐級增益與總生命值完全不變，原檔逐項不變 */
{
  const orig = baseSave();
  const snapshot = JSON.stringify(orig);
  const out = convert(orig);
  assert(out, "conversion succeeds");
  assert.deepEqual(out.pending, [], "no pending levels");
  assert.equal(JSON.stringify(orig), snapshot, "original save object untouched");
  assert.equal(out.save.v, 12, "house save version");
  assert.equal(out.save.houseP0.profile, api.PROFILE);
  assert.deepEqual([out.save.houseP0.groups, out.save.houseP0.choice], [null, null]);
  assert.deepEqual(out.save.hpRolls, {}, "legacy hpRolls cleared");
  assert.deepEqual(out.save.hpRollsByClass, {}, "legacy hpRollsByClass cleared");
  assert.equal(out.save.abilitiesConfirmed, true, "ability confirmation carried over");
  assert.equal(out.save.id, "orig1", "helper does not assign the new id (caller does)");
  assert.equal(out.save.meta.name, "房規測試員", "helper does not rename (caller does)");
  // lv2 die 10 -> face 9 (no extra: face >= avg 6); lv3 die 4 -> face 3 + extra [3] (lv<=4, face < avg)
  assert.deepEqual(out.save.houseP0.hp[2], { cls: "戰士", faces: 10, mode: "roll", roll: { first: [9], extra: null } });
  assert.deepEqual(out.save.houseP0.hp[3], { cls: "戰士", faces: 10, mode: "roll", roll: { first: [3], extra: [3] } });
  assert.equal(api.resolveHpEntry(10, 2, out.save.houseP0.hp[2]), 10);
  assert.equal(api.resolveHpEntry(10, 3, out.save.houseP0.hp[3]), 4);
  assert.equal(hpOf(orig, false), 30, "original HP 12+12+6");
  assert.equal(hpOf(out.save, true), 30, "converted HP identical");
  validate(out.save);
}

/* 2) avg 制：全部固定收據，總生命值不變 */
{
  const orig = baseSave({ cls: "法師", level: 5, hpMode: "avg", hpRolls: {}, __con: 14 });
  const out = convert(orig);
  assert.deepEqual(out.pending, []);
  assert(Object.values(out.save.houseP0.hp).every(r => r.mode === "fixed" && r.cls === "法師" && r.faces === 6), "all fixed receipts");
  assert.equal(hpOf(orig, false), 32);
  assert.equal(hpOf(out.save, true), 32, "avg conversion keeps HP");
  validate(out.save);
}

/* 3) 原骰面 1／2：無等值收據 -> pending 留空、不改值，其餘級照常 */
{
  const orig = baseSave({ level: 4, hpRolls: { 2: 2, 3: 1, 4: 7 } });
  const out = convert(orig);
  assert.deepEqual(out.pending, [2, 3], "only the unrepresentable levels pend");
  assert.equal(out.save.houseP0.hp[2], undefined);
  assert.equal(out.save.houseP0.hp[3], undefined);
  assert.equal(api.resolveHpEntry(10, 4, out.save.houseP0.hp[4]), 7, "representable level still converts exactly");
  validate(out.save); // pending (missing) receipts are a legal house save
  assert.equal(hpOf(orig, false), 12 + 4 + 3 + 9, "original HP with raw 2/1/7");
}

/* 4) roll 制缺骰紀錄的等級 -> 視同固定值 */
{
  const orig = baseSave({ level: 3, hpRolls: { 2: 9 } });
  const out = convert(orig);
  assert.deepEqual(out.pending, []);
  assert.equal(out.save.houseP0.hp[3].mode, "fixed", "missing roll falls back to fixed value, as hpTotal does");
  assert.equal(hpOf(out.save, true), hpOf(orig, false), "HP identical");
  validate(out.save);
}

/* 5) 1 級角色：無收據、無 pending */
{
  const out = convert(baseSave({ level: 1, hpRolls: {} }));
  assert.deepEqual(out.pending, []);
  assert.deepEqual(out.save.houseP0.hp, {});
  validate(out.save);
}

/* 6) 資格不符 -> null（不動原檔） */
{
  const cases = [
    ["2014", baseSave({ ruleset: "2014" })],
    ["already house", baseSave({ v: 12, houseP0: { profile: api.PROFILE, groups: null, choice: null, hp: {} } })],
    ["dlcId", baseSave({ dlcId: "wow-2026" })],
    ["wowClassId", baseSave({ wowClassId: "wow-death-knight" })],
    ["wow origin", baseSave({ spChoices: { wowOriginId: "x" } })],
    ["null", null],
  ];
  for (const [label, fixture] of cases) {
    const snap = fixture ? JSON.stringify(fixture) : null;
    assert.equal(convert(fixture), null, label + " rejected");
    if (fixture) assert.equal(JSON.stringify(fixture), snap, label + " untouched");
  }
}

/* 7) 未確認屬性的草稿：轉換後仍未確認（同步守衛行為與原角色一致，不放行也不額外擋） */
{
  const out = convert(baseSave({ abilitiesConfirmed: false }));
  assert.equal(out.save.abilitiesConfirmed, false, "draft stays a draft; the upload guard treats it exactly like the original");
  validate(out.save);
}

console.log("PASS dup-house convert: per-level HP gains preserved, originals untouched, pending only for raw 1/2, eligibility fail-closed, converted saves pass house validation");
