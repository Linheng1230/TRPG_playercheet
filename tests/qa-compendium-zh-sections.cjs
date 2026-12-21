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

// SRD 5.2.1 pp. 306–307, 310: keep standard mummy and mummy lord's distinct curse.
const mummy=CZ["mummy|xmm"], lord=CZ["mummy-lord|xmm"], medusa=CZ["medusa|xmm"];
assert.match(mummy.actionsZh.find(e=>e.h==="腐朽拳擊").t,/生命值上限無法在完成長休時恢復正常/);
assert.match(lord.actionsZh.find(e=>e.h==="腐朽拳擊").t,/無法從完成長休獲得任何益處/);
assert.match(lord.traitsZh.find(e=>e.h==="亡者再生").t,/微型物件/);
assert.match(lord.reactionsZh.find(e=>e.h==="沙旋風").t,/目的地5呎內.*木乃伊可見.*每名生物/);
assert.equal(medusa.bonusZh[0].h,"石化凝視（充能 5–6）");
assert.match(medusa.actionsZh[0].t,/蛇髮/);
assert.ok(medusa.actionsZh.some(e=>e.h==="蛇髮"&&e.t.includes("4d6")));
// SRD 5.2.1 pp. 259, 262, 287, 353: explicit target/recharge/cross-reference.
assert.match(CZ["ankheg|xmm"].actionsZh[0].t,/受擒於這隻掘地蟲/);
assert.equal(CZ["basilisk|xmm"].bonusZh[0].h,"石化凝視（充能 4–6）");
const web=CZ["giant-spider|xmm"].actionsZh[1];
assert.equal(web.h,"蛛網（充能 5–6）");assert.match(web.t,/60呎內巨蜘蛛可見的一名生物/);
assert.match(web.t,/易傷火焰傷害；免疫毒素和心靈傷害/);
assert.equal(CZ["gelatinous-cube|xmm"].traitsZh[0].h,"泥怪方塊");
assert.match(CZ["gelatinous-cube|xmm"].actionsZh[1].t,/見泥怪方塊特質/);
// SRD 5.2.1 pp. 288–289: ghoul exclusion, ghost names, mouther recharge.
const ghoulClaw=CZ["ghoul|xmm"].actionsZh.find(e=>e.h==="爪擊");
assert.match(ghoulClaw.t,/既不是亡靈生物也不是精靈/);
assert.doesNotMatch(ghoulClaw.t,/非亡靈生物或非精靈/);
assert.match(ghoulClaw.t,/難度 10.*麻痺.*下個回合結束/);
const ghost=CZ["ghost|xmm"];
assert.match(ghost.actionsZh[0].t,/枯萎觸擊/);
assert.equal(ghost.actionsZh.find(e=>e.h==="附身（充能 6）")?.h,"附身（充能 6）");
assert.doesNotMatch(ghost.spellcastingZh[0].t,/以太化以太化/);
assert.equal(CZ["gibbering-mouther|xmm"].traitsZh.find(e=>e.h==="1-4").t,"目標在當前回合什麼都不做。");
const spittle=CZ["gibbering-mouther|xmm"].actionsZh[1];
assert.equal(spittle.h,"致盲唾沫（充能 5–6）");
assert.match(spittle.t,/難度 10.*7（2d6）.*目盲.*下個回合結束/);
// SRD 5.2.1 pp.271–272,290,299: source-specific grappling and any combination.
const warrior=CZ["bugbear-warrior|xmm"],stalker=CZ["bugbear-stalker|xmm"];
assert.match(warrior.actionsZh[0].t,/10 呎.*2d6 \+ 2.*中型.*擒抱狀態（逃脫 DC 12）/);
assert.match(warrior.actionsZh[1].t,/這隻熊地精擒抱.*優勢.*3d4 \+ 2/);
assert.match(stalker.actionsZh[2].t,/這隻熊地精擒抱.*優勢.*2d8 \+ 3/);
assert.match(stalker.bonusZh[0].t,/難度 13.*10 呎.*中型.*擒抱狀態（逃脫 DC 13）/);
assert.match(CZ["goblin-boss|xmm"].actionsZh[0].t,/彎刀或短弓.*兩次攻擊.*任意組合/);
assert.match(CZ["hobgoblin-captain|xmm"].actionsZh[0].t,/巨劍或長弓.*兩次攻擊.*任意組合/);
for(const c of [warrior,stalker,CZ["goblin-boss|xmm"],CZ["hobgoblin-captain|xmm"]])assert.match(c.bodyZh,/擒抱|任意組合/);
console.log(JSON.stringify({ pass: true, creatures: C.length, magicItems: M.length,
  spells: SPELLS_2024_TUPLES.length, creatureRows, magicRows }));
