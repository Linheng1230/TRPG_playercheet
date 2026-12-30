"use strict";
/* 複製並轉房規版：真實瀏覽器流程（角色庫按鈕 -> 新存檔 -> 讀取複製版）。
 * 斷言：原角色存檔字串逐字不變、複製版為合法 v12 房規存檔（HP 收據逐級
 * 等值、總生命值 30 不變、屬性確認狀態保留）、複製版列的轉換按鈕停用、
 * 2014 列的轉換按鈕停用、全程無 pageerror。 */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const types = { ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = http.createServer((req, res) => { try { let f = path.resolve(root, decodeURIComponent(new URL(req.url, "http://localhost").pathname).replace(/^\/+/, "")); if (fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!f.startsWith(root + path.sep) || !fs.statSync(f).isFile()) throw Error("invalid path"); res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" }); fs.createReadStream(f).pipe(res); } catch { res.writeHead(404); res.end(); } });

const ORIG_ID = "qaHouseOrig1", LEGACY_ID = "qaLegacy14";
function origSave() {
  return {
    v: 10, ruleset: "2024", id: ORIG_ID, ts: 1700000000000, cls: "戰士", classConfirmed: true,
    bg: "士兵", sp: "人類", bgConfirmed: true, spConfirmed: true, abilitiesConfirmed: true,
    sub: null, subConfirmed: false, method: "array",
    base: { str: 15, dex: 13, con: 14, int: 10, wis: 12, cha: 8 }, rolled: [],
    bonusMode: "21", bonus: { b2: "str", b1: "con", c1: "", c2: "", c3: "" },
    bgChoice2024: { tool: "骰子組" },
    skills: ["察覺", "求生"], skillsConfirmed: true, level: 3, classLevels: {}, classSubs: {}, spellByClass: {}, asiByClass: {},
    hpMode: "roll", hpRolls: { 2: 10, 3: 4 }, hpRollsByClass: {},
    asi: {}, featConfirmed: {}, boon: "", boonConfirmed: false,
    spChoices: { sizeChoice: "中型", hSkill: "宗教", hFeat: "警覺" }, speciesChoicesConfirmed: true, originFeatChoices: {}, featSpells: {},
    gear: { armor: "", unarmored: "auto", shield: false, weapons: [], magicItems: [], magicAttuned: [], items: "", gold: { pp: 0, gp: 15, sp: 0, cp: 0 } },
    cantrips: [], spellbook: [], prepared: [], slotsUsed: {}, play: null,
    meta: { name: "房規測試員", player: "", align: "", faith: "", gender: "", age: "" },
  };
}
function legacySave() {
  const s = origSave();
  return Object.assign(s, { v: 10, ruleset: "2014", id: LEGACY_ID, cls: "戰士", level: 2, hpMode: "avg", hpRolls: {}, meta: { name: "舊版測試員" } });
}
const rosterOf = (save) => ({ id: save.id, name: save.meta.name, ruleset: save.ruleset, dlcId: "", cls: save.cls, sub: null, level: save.level, ts: save.ts, thumb: "" });

(async () => {
  let browser;
  try {
    const external = process.env.QA_BASE;
    if (!external) await new Promise(r => server.listen(0, "127.0.0.1", r));
    const base = (external || "http://127.0.0.1:" + server.address().port + "/").replace(/\/?$/, "/");
    browser = await chromium.launch({ headless: true });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const errors = [], dialogs = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("dialog", d => { dialogs.push(d.message()); return d.dismiss(); });

    await page.goto(base + "index.html", { waitUntil: "domcontentloaded" });
    const origRaw = JSON.stringify(origSave());
    const seedSaves = [origSave(), legacySave()];
    await page.evaluate(([saves, roster]) => {
      for (const s of saves) localStorage.setItem("dnd5r:char:" + s.id, JSON.stringify(s));
      localStorage.setItem("dnd5r:roster", JSON.stringify(roster));
    }, [seedSaves, seedSaves.map(rosterOf)]);

    await page.goto(base + "index.html?view=sheet&entry=roster", { waitUntil: "networkidle" });
    if (await page.locator("#firstVisitModal.open").count()) await page.locator("#firstVisitExpert").click();
    await page.locator("#rosterModal.open").waitFor({ state: "visible", timeout: 15000 });

    const origBtn = page.locator(`[data-dup-house="${ORIG_ID}"]`);
    assert.equal(await origBtn.count(), 1, "convert button exists on the 2024 row");
    assert(await origBtn.isEnabled(), "convert button enabled for a plain 2024 character");
    const legacyBtn = page.locator(`[data-dup-house="${LEGACY_ID}"]`);
    assert.equal(await legacyBtn.count(), 1, "convert button exists on the 2014 row");
    assert(await legacyBtn.isDisabled(), "convert button disabled for a 2014 character");

    await origBtn.click();
    const copyRow = page.locator(".roster-row", { hasText: "房規測試員 (房規副本)" });
    await copyRow.waitFor({ state: "visible", timeout: 10000 });

    const after = await page.evaluate((origId) => {
      const roster = JSON.parse(localStorage.getItem("dnd5r:roster") || "[]");
      const copyEntry = roster.find(e => (e.name || "").includes("房規副本"));
      return {
        origRaw: localStorage.getItem("dnd5r:char:" + origId),
        copyRaw: copyEntry ? localStorage.getItem("dnd5r:char:" + copyEntry.id) : null,
        copyId: copyEntry ? copyEntry.id : null,
      };
    }, ORIG_ID);
    assert.equal(after.origRaw, origRaw, "original save bytes unchanged");
    assert(after.copyId && after.copyId !== ORIG_ID, "copy got a new id");
    const copy = JSON.parse(after.copyRaw);
    assert.equal(copy.v, 12, "copy is a v12 save");
    assert.equal(copy.houseP0.profile, "house-2024-v0.48", "house profile set");
    assert.deepEqual(copy.hpRolls, {}, "legacy hpRolls cleared");
    assert.deepEqual(copy.houseP0.hp[2], { cls: "戰士", faces: 10, mode: "roll", roll: { first: [9], extra: null } }, "lv2 receipt preserves die 10");
    assert.deepEqual(copy.houseP0.hp[3], { cls: "戰士", faces: 10, mode: "roll", roll: { first: [3], extra: [3] } }, "lv3 receipt preserves die 4");
    assert.equal(copy.abilitiesConfirmed, true, "ability confirmation carried over");
    assert.equal(copy.meta.name, "房規測試員 (房規副本)");

    const copyBtn = copyRow.locator("[data-dup-house]");
    assert(await copyBtn.isDisabled(), "convert button disabled on the house copy row");

    await copyRow.locator("[data-load]").click();
    await page.waitForFunction(id => { try { return typeof S !== "undefined" && !!S && S.id === id; } catch (_) { return false; } }, after.copyId, { timeout: 15000 });
    const loaded = await page.evaluate(() => ({
      enabled: typeof houseP0Enabled === "function" ? houseP0Enabled() : null,
      hp: typeof hpTotal === "function" ? hpTotal() : null,
      confirmed: S.abilitiesConfirmed === true,
      note: document.querySelector("#houseP0ModeNote")?.textContent || "",
    }));
    assert.equal(loaded.enabled, true, "loaded copy is house-enabled");
    assert.equal(loaded.hp, 30, "loaded copy HP total identical to the original (30)");
    assert.equal(loaded.confirmed, true, "abilities stay confirmed after load");
    assert(loaded.note.includes("已啟用"), "house banner shows enabled state");
    assert.deepEqual(dialogs.filter(d => d.includes("房規存檔")), [], "no house-save rejection dialog");
    assert.deepEqual(errors, [], "no page errors");
    console.log("PASS dup-house convert browser: roster button, original untouched, v12 copy loads house-enabled with identical HP");
    await ctx.close();
  } finally {
    if (browser) await browser.close();
    if (server.listening) await new Promise(r => server.close(r));
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
