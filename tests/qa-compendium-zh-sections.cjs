"use strict";
/* 圖鑑繁中段落完整性：怪物 520／魔法物品 435／法術 391。
   鎖定「標題列必有內文」不變量——過去 127 組怪物＋多組魔法物品的
   標題與內文被拆成兩列（內文塞進粗體標題、狀態卡與語意著色掃不到），
   且怪物中英列數不一致會讓召喚動作索引配對錯位。 */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, "..");
global.window = global;
for (const f of ["assets/data/creatures-5r.js", "assets/data/creatures-5r-zh.js",
                 "assets/data/magic-items-5r.js", "assets/data/magic-items-5r-zh.js",
                 "assets/data/spells-phb-2024.js"])
  eval(fs.readFileSync(path.join(root, f), "utf8"));

const C = ZIZI_5R_CREATURES, CZ = ZIZI_5R_CREATURES_ZH;
const M = ZIZI_5R_MAGIC_ITEMS, MZ = ZIZI_5R_MAGIC_ITEMS_ZH;
assert.equal(C.length, 520, "creature count");
assert.equal(M.length, 435, "magic item count");
assert.equal(SPELLS_2024_TUPLES.length, 391, "spell count");
assert.equal(Object.keys(CZ).length, 520, "creature zh coverage");
assert.equal(Object.keys(MZ).length, 435, "magic zh coverage");

// 每筆都有繁中名稱；無孤兒鍵、無重複 id
for (const c of C) assert.ok(CZ[c.id]?.nameZh, "creature zh name " + c.id);
for (const m of M) assert.ok(MZ[m.id]?.nameZh, "magic zh name " + m.id);
assert.equal(new Set(C.map(c => c.id)).size, C.length, "creature dup ids");
assert.equal(new Set(M.map(m => m.id)).size, M.length, "magic dup ids");

// 核心不變量：有標題的列必有內文（段落列 h="" 除外）
let creatureRows = 0, magicRows = 0;
for (const [id, z] of Object.entries(CZ))
  for (const k of ["traitsZh", "spellcastingZh", "actionsZh", "bonusZh", "reactionsZh", "legendaryZh"])
    for (const e of z[k] || []) { creatureRows++; assert.ok(!e.h || e.t, `heading-only ${id} ${k} ${e.h}`); }
for (const [id, z] of Object.entries(MZ))
  for (const e of z.sectionsZh || []) { magicRows++; assert.ok(!e.h || e.t, `heading-only ${id} ${e.h}`); }

// 怪物中英列數對齊（召喚動作以索引配對）；英文原稿把引言另列標題的
// 6 筆（priest 系施法、vampire 系弱點、elemental-cataclysm）中文已併入
// 前一列，列數比英文少 1 屬預期，其餘必須相等。
const mergedLeadIn = new Set(["priest-acolyte|xmm", "priest|xmm", "vampire-spawn|xmm",
  "vampire|xmm", "vampire-umbral-lord|xmm", "elemental-cataclysm|xmm"]);
for (const c of C)
  for (const [en, zh] of [["traits", "traitsZh"], ["actions", "actionsZh"], ["bonus", "bonusZh"],
                          ["reactions", "reactionsZh"], ["legendary", "legendaryZh"], ["spellcasting", "spellcastingZh"]]) {
    const diff = (c[en]?.length || 0) - (CZ[c.id][zh]?.length || 0);
    assert.ok(diff === 0 || (diff === 1 && mergedLeadIn.has(c.id)),
      `section alignment ${c.id} ${en} diff=${diff}`);
  }

// 代表性併列結果與內容修正
assert.deepEqual(CZ["giant-owl|xmm"].spellcastingZh,
  [{ h: "施法", t: "巨貓頭鷹施展以下一道法術，無需法術成分並使用感知作為施法屬性" }]);
assert.ok(MZ["ring-of-elemental-command-fire|xdmg"].sectionsZh[0].t.includes("連線著火元素位面"),
  "fire ring intro plane");
assert.ok(!MZ["ring-of-elemental-command-fire|xdmg"].sectionsZh[0].t.includes("氣元素位面"));

console.log(JSON.stringify({ pass: true, creatures: C.length, magicItems: M.length,
  spells: SPELLS_2024_TUPLES.length, creatureRows, magicRows }));
