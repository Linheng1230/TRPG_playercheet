"use strict";
/*
 * 通用專長完整文字補齊驗證(2026-12-27):
 * feat-5r-full-rules.js 的 kind=general 專長(扣「屬性值提升」本身,共 42 項)
 * 完整規則文字必須全數包含:
 *  - 等級需求:「等級需求:4級」或主線 #502/#503 定版格式「先決條件:角色等級4級以上」
 *  - 「屬性值提升:」段,且其涵蓋屬性與創角清單 GFEATS_2024 的 ab 欄位一致
 *    (強健身心/技藝專家為自選任意屬性,ab=六項全集,僅驗段落存在)
 *  - 清單有先決(p 非「—」)者,文字須含「{p}。」(可位於先決條件子句內)
 *    (盾牌大師為站內既有寫法「熟練項需求:盾牌受訓」,視為已寫)
 *  - 屬性值提升段須符合房規生活專長剝除 regex /屬性值提升:[^。]{1,90}。/,
 *    確保 houseLifeFeatRuleText5R 仍能正確剝除。
 * 資料來源對照:GFEATS_2024(index.html)的 p/d/ab,已逐項與 2024 原文核對。
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");

const window = {};
eval(fs.readFileSync(path.join(root, "assets/data/feat-5r-full-rules.js"), "utf8"));
const rules = window.ZIZI_5R_FEAT_RULES;
assert(rules, "ZIZI_5R_FEAT_RULES must load");

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const start = html.indexOf("const GFEATS_2024=");
const end = html.indexOf("\n];", start);
assert(start >= 0 && end > start, "GFEATS_2024 must be found in index.html");
const GFEATS = eval(html.slice(start + "const GFEATS_2024=".length, end + 2));
const byId = new Map(GFEATS.map(f => [f.id, f]));

const AB_ZH = { str: "力量", dex: "敏捷", con: "體質", int: "智力", wis: "感知", cha: "魅力" };
const general = Object.entries(rules).filter(([, v]) => v.kind === "general");
assert.equal(general.length, 43, "general feats must be 43 incl. ability-score-improvement, got " + general.length);

let checked = 0, withPrereq = 0;
for (const [id, entry] of general) {
  if (id === "ability-score-improvement") {
    assert(entry.text.includes("提升2"), "ability-score-improvement keeps its own text");
    continue;
  }
  checked++;
  const list = byId.get(id);
  assert(list, id + ": must exist in GFEATS_2024");
  assert(/等級需求：4級|角色等級4級以上/.test(entry.text), id + " (" + entry.name + "): 缺等級需求");
  const asi = entry.text.match(/屬性值提升：[^。]{1,90}。/);
  assert(asi, id + " (" + entry.name + "): 缺屬性值提升段或段落格式不符合房規剝除 regex");
  // 屬性涵蓋驗證:自選任意屬性型(強健身心/技藝專家)的 ab 為六項全集,不逐項比對
  const isFreeChoice = (list.ab || []).length >= 6;
  if (!isFreeChoice) {
    const segAbs = Object.entries(AB_ZH).filter(([, zh]) => asi[0].includes(zh)).map(([k]) => k);
    assert.deepEqual(segAbs, list.ab, id + " (" + entry.name + "): 屬性值提升段屬性 " + segAbs + " 與清單 ab " + list.ab + " 不一致");
  }
  if (list.p && list.p !== "—") {
    withPrereq++;
    const written = entry.text.includes(list.p + "。") ||
      (id === "shield-master" && entry.text.includes("熟練項需求：盾牌受訓")) ||
      // 主線 #502/#503 定版:施法先決照 2024 原文寫「具有施法或契約魔法特性」,涵蓋清單的「具有施法特性」
      (list.p === "具有施法特性" && entry.text.includes("具有施法或契約魔法特性"));
    assert(written, id + " (" + entry.name + "): 缺先決條件「" + list.p + "」");
  }
}
assert.equal(checked, 42, "must check 42 general feats, got " + checked);
assert.equal(withPrereq, 25, "25 general feats carry an extra prerequisite, got " + withPrereq);
console.log("PASS qa-feat-full-rules-completion: 42/42 general feats carry level requirement + ability increase; 25/25 prerequisites written");
