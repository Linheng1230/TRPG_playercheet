"use strict";
/*
 * 戰利品快速記錄＋事後整理（2026-12-27）：
 *  - 秒記：名稱／數量／備註直接進 gear.lootInbox，不查目錄、不分類；
 *    角卡裝備區與跑團狀態都有記錄列（UI 實點）。
 *  - 待整理：數量增減、刪除；存檔（serialize／localStorage）帶 lootInbox。
 *  - 整理分流：魔法物品圖鑑對上 -> magicItems（只標示需同調、不自動同調）；
 *    一般裝備對上 -> purchases＋shopLedger(source=loot)；都對不上 -> 自訂物品
 *    （種類 一般／魔法／財物；自訂魔法可同調且計入上限；財物可變賣換金幣）。
 *  - 舊存檔：沒有 lootInbox 欄位照常載入（預設空清單）；有欄位完整還原。
 *  - 目錄計數不變：魔法物品圖鑑數量與資料檔實算一致、本批不增減。
 */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.platform === "win32" ? { channel: "chrome" } : {}) });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    page.on("dialog", async d => { await d.accept(); });
    const url = process.env.QA_BASE ? process.env.QA_BASE + "/index.html" : pathToFileURL(path.join(__dirname, "..", "index.html")).href;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof deserialize === "function" && typeof saveCurrent === "function" && !!window.LootInbox5R && !!window.MagicItemImport5R, { timeout: 30000 });
    await page.waitForTimeout(300);
    if (await page.locator("#firstVisitModal.open").count()) await page.locator("#firstVisitExpert").click();
    if (await page.locator("#rulesetModal.open").count()) await page.locator("#closeRuleset").click();

    /* ---------- 建立一張完成的 2024 角色並存檔 ---------- */
    const built = await page.evaluate(() => {
      resetAll();
      S.ruleset = "2024";
      S.cls = CLASSES.find(c => c.n === "戰士");
      S.bg = BACKGROUNDS.find(b => b.n === "農夫");
      S.sp = SPECIES.find(x => x.n === "矮人");
      S.level = 5; S.classLevels = { "戰士": 5 }; S.method = "custom";
      ABILITIES.forEach(a => S.base[a.k] = 10);
      S.base.str = 16; S.base.con = 15;
      S.bonusMode = "21"; S.bonus = { b2: "con", b1: "str", c1: "", c2: "", c3: "" };
      S.classConfirmed = true; S.bgConfirmed = true; S.spConfirmed = true; S.abilitiesConfirmed = true;
      document.getElementById("fName").value = "戰利品測試";
      if (!saveCurrent(true)) return null;
      return { id: S.id, magicCount: (window.ZIZI_5R_MAGIC_ITEMS || []).length };
    });
    assert(built, "character must save");
    assert(built.magicCount > 0, "magic item catalog must be loaded");

    /* ---------- 秒記（API）＋存檔形狀 ---------- */
    const captured = await page.evaluate(() => {
      const L = window.LootInbox5R;
      const r1 = L.addEntry(S, { name: "防護斗篷", qty: 1, note: "地城三層" });
      const r2 = L.addEntry(S, { name: "長劍", qty: 2 });
      const r3 = L.addEntry(S, { name: "閃亮的圓石", qty: 2, note: "河邊撿的" });
      const bad = L.addEntry(S, { name: "  ", qty: 1 });
      const ser = serialize();
      return { ok: [r1.ok, r2.ok, r3.ok], badOk: bad.ok, entries: L.entries(S), inSave: ser.gear.lootInbox };
    });
    assert.deepEqual(captured.ok, [true, true, true]);
    assert.equal(captured.badOk, false, "blank name must be rejected");
    assert.equal(captured.entries.length, 3);
    assert.deepEqual(captured.inSave.map(x => x.name), ["防護斗篷", "長劍", "閃亮的圓石"], "serialize must carry lootInbox");

    /* ---------- 數量增減／刪除 ---------- */
    const adjusted = await page.evaluate(() => {
      const L = window.LootInbox5R;
      const sword = L.entries(S).find(x => x.name === "長劍");
      L.setQty(S, sword.id, 3);
      const after = L.entries(S).find(x => x.id === sword.id);
      L.removeEntry(S, L.entries(S).find(x => x.name === "閃亮的圓石").id);
      // 圓石改名重記，後面自訂整理要用
      L.addEntry(S, { name: "閃亮的圓石", qty: 2, note: "河邊撿的" });
      return { qty: after.qty, names: L.entries(S).map(x => x.name) };
    });
    assert.equal(adjusted.qty, 3);
    assert.deepEqual(adjusted.names, ["防護斗篷", "長劍", "閃亮的圓石"]);

    /* ---------- 整理：魔法物品（中英名都對得上；不自動同調） ---------- */
    const magic = await page.evaluate(() => {
      const L = window.LootInbox5R, M = window.MagicItemImport5R;
      const cloak = L.entries(S).find(x => x.name === "防護斗篷");
      const sugZh = L.suggestions(S, cloak);
      const sugEn = L.suggestions(S, { name: "Cloak of Protection" });
      const r = L.organizeMagic(S, cloak.id);
      return {
        zhId: sugZh.magic?.item?.id, enId: sugEn.magic?.item?.id, ok: r.ok, message: r.message,
        held: M.rows(S).map(x => x.id), attuned: M.attuned(S), left: L.entries(S).map(x => x.name)
      };
    });
    assert.equal(magic.zhId, "cloak-of-protection|xdmg");
    assert.equal(magic.enId, "cloak-of-protection|xdmg");
    assert.equal(magic.ok, true, magic.message);
    assert(magic.held.includes("cloak-of-protection|xdmg"), "cloak must land in magicItems");
    assert(!magic.attuned.includes("cloak-of-protection|xdmg"), "organize must NOT auto-attune");
    assert(!magic.left.includes("防護斗篷"), "organized entry must leave the inbox");

    /* ---------- 整理：一般裝備（purchases＋loot 來源紀錄） ---------- */
    const gear = await page.evaluate(() => {
      const L = window.LootInbox5R;
      const sword = L.entries(S).find(x => x.name === "長劍");
      const sug = L.suggestions(S, sword);
      const row = sug.gear.find(x => x.id === "w:長劍");
      const r = row ? L.organizeGear(S, sword.id, row.id) : { ok: false, message: "no row" };
      return { hasRow: !!row, ok: r.ok, message: r.message, bought: S.gear.purchases["w:長劍"] || 0, ledger: (S.gear.shopLedger || []).filter(x => x.id === "w:長劍" && x.source === "loot").length, left: L.entries(S).map(x => x.name) };
    });
    assert.equal(gear.hasRow, true, "長劍 must have a mundane suggestion");
    assert.equal(gear.ok, true, gear.message);
    assert.equal(gear.bought, 3, "organized qty must land in purchases");
    assert.equal(gear.ledger, 3, "each organized copy needs a loot ledger row");
    assert(!gear.left.includes("長劍"));

    /* ---------- 整理：自訂財物 -> 變賣換金幣（走正式 UI） ---------- */
    const customTreasure = await page.evaluate(() => {
      const L = window.LootInbox5R, M = window.MagicItemImport5R;
      const stone = L.entries(S).find(x => x.name === "閃亮的圓石");
      const sug = L.suggestions(S, stone);
      const r = L.organizeCustom(S, stone.id, { kind: "treasure", valueGp: 50, notes: stone.note });
      const row = M.customRows(S).find(x => x.name === "閃亮的圓石");
      return { noSug: !sug.magic && sug.gear.length === 0, ok: r.ok, message: r.message, kind: row?.kind, valueGp: row?.valueGp, qty: row?.qty, left: L.entries(S).length };
    });
    assert.equal(customTreasure.noSug, true, "test name must have no catalog match");
    assert.equal(customTreasure.ok, true, customTreasure.message);
    assert.equal(customTreasure.kind, "treasure");
    assert.equal(customTreasure.valueGp, 50);
    assert.equal(customTreasure.left, 0, "inbox must be empty after all organized");

    await page.evaluate(() => { S.gear.gold = { pp: 0, gp: 10, sp: 0, cp: 0 }; go(7); });
    await page.waitForSelector("[data-inv-sell-custom]", { state: "attached", timeout: 15000 });
    await page.evaluate(() => { document.querySelectorAll("details").forEach(d => { if (d.querySelector("[data-inv-sell-custom]")) d.open = true; }); });
    await page.locator("[data-inv-sell-custom]").click();
    await page.waitForTimeout(300);
    const sold = await page.evaluate(() => ({ gp: S.gear.gold.gp, rows: window.MagicItemImport5R.customRows(S).filter(x => x.name === "閃亮的圓石").length }));
    assert.equal(sold.gp, 110, "sell must credit valueGp x qty (10 + 50x2)");
    assert.equal(sold.rows, 0, "sold treasure row must be removed");

    /* ---------- 自訂魔法物品：同調計入上限 ---------- */
    const customMagic = await page.evaluate(() => {
      const L = window.LootInbox5R, M = window.MagicItemImport5R;
      L.addEntry(S, { name: "會唱歌的石頭", qty: 1 });
      const e = L.entries(S).find(x => x.name === "會唱歌的石頭");
      const r = L.organizeCustom(S, e.id, { kind: "magic", rarity: "rare", attunement: true, notes: "DM 原創" });
      const row = M.customRows(S).find(x => x.name === "會唱歌的石頭");
      const on = M.setCustom(S, row.id, { ...row, attuned: true });
      const after = M.customRows(S).find(x => x.id === row.id);
      // 再補三件自訂同調應被上限擋下（上限 3，已用 1）
      const mk = n => { const rr = M.setCustom(S, "", { name: "測試同調" + n, qty: 1, kind: "magic", attunement: true, attuned: true }); return rr; };
      const a = mk(1), b = mk(2), c = mk(3);
      return { ok: r.ok, kind: row?.kind, rarity: row?.rarity, attunement: row?.attunement, attuned: after?.attuned, a: a.ok, b: b.ok, cOk: c.ok, cMsg: c.message };
    });
    assert.equal(customMagic.ok, true);
    assert.equal(customMagic.kind, "magic");
    assert.equal(customMagic.rarity, "rare");
    assert.equal(customMagic.attunement, true);
    assert.equal(customMagic.attuned, true, "custom magic attunement must be recordable");
    assert.deepEqual([customMagic.a, customMagic.b], [true, true]);
    assert.equal(customMagic.cOk, false, "attunement beyond the limit of 3 must be refused");
    assert.match(customMagic.cMsg, /同調/);

    /* ---------- UI：角卡裝備區秒記 ---------- */
    await page.evaluate(() => go(7));
    await page.waitForSelector("#finalSheet [data-loot-inbox]", { timeout: 15000 });
    
    await page.locator("#finalSheet [data-loot-inbox] [data-loot-name]").fill("治療藥水");
    await page.locator("#finalSheet [data-loot-inbox] [data-loot-qty]").fill("2");
    await page.locator("#finalSheet [data-loot-inbox] [data-loot-capture]").click();
    await page.waitForTimeout(300);
    const uiSheet = await page.evaluate(() => ({
      names: window.LootInbox5R.entries(S).map(x => x.name + "x" + x.qty),
      stored: JSON.parse(localStorage.getItem(SK.char(S.id)) || "{}")?.gear?.lootInbox?.map(x => x.name) || []
    }));
    assert(uiSheet.names.includes("治療藥水x2"), "sheet capture must add the entry");
    assert(uiSheet.stored.includes("治療藥水"), "capture must persist through saveCurrent");

    /* ---------- UI：跑團狀態也有記錄列 ---------- */
    await page.evaluate(() => go(11));
    await page.waitForSelector("#playStatusBody #psLoot [data-loot-inbox]", { timeout: 15000 });
    await page.locator("#playStatusBody [data-loot-inbox] [data-loot-name]").fill("銀匕首");
    await page.locator("#playStatusBody [data-loot-inbox] [data-loot-capture]").click();
    await page.waitForTimeout(300);
    const uiPlay = await page.evaluate(() => window.LootInbox5R.entries(S).map(x => x.name));
    assert(uiPlay.includes("銀匕首"), "play-status capture must add the entry");

    /* ---------- 舊存檔相容：無欄位照常載入、有欄位完整還原 ---------- */
    const compat = await page.evaluate(() => {
      const L = window.LootInbox5R;
      if (!saveCurrent(true)) return null;
      const saved = JSON.parse(localStorage.getItem(SK.char(S.id)) || "null");
      const withInbox = JSON.parse(JSON.stringify(saved));
      const without = JSON.parse(JSON.stringify(saved)); delete without.gear.lootInbox;
      const r1 = deserialize(without);
      const emptyOk = r1.ok && Array.isArray(S.gear.lootInbox) && S.gear.lootInbox.length === 0;
      const r2 = deserialize(withInbox);
      const names = L.entries(S).map(x => x.name);
      return { emptyOk, ok2: r2.ok, names, customKept: window.MagicItemImport5R.customRows(S).some(x => x.name === "會唱歌的石頭") };
    });
    assert(compat, "save before compat check");
    assert.equal(compat.emptyOk, true, "legacy save without lootInbox must load with an empty inbox");
    assert.equal(compat.ok2, true);
    assert(compat.names.includes("治療藥水") && compat.names.includes("銀匕首"), "inbox entries must survive a save/load round trip");
    assert.equal(compat.customKept, true, "organized custom items must survive reload");

    const finalCount = await page.evaluate(() => (window.ZIZI_5R_MAGIC_ITEMS || []).length);
    assert.equal(finalCount, built.magicCount, "loot operations must not add or remove catalog items");

    assert.deepEqual(errors, [], "page errors: " + errors.join(" | "));
    console.log("qa-loot-inbox PASS");
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
