"use strict";
/*
 * 匯出回歸(2026-12-27):關閉「程式注入 fixture 與真人 UI 角色是否同結果」未證點。
 *  - 角色全程以真 UI 流程實建(點職業/背景/物種卡、擲骰、指派屬性、選技能、填詳情),
 *    不注入 S 狀態;UI 建的角色備份匯出→新環境匯入→再匯出,canonical 比對須 0 差異,
 *    且匯入不得跳任何警告(確認旗標不得被重置)。
 *  - 分享版 JSON(第三種匯出):去肖像、去商店帳本、去 null;_save 為備份子集,
 *    分享版匯入後再匯出備份,與原備份套用同一正規化後須逐項一致。
 *  - 舊「僅可讀層」檔案:確認框與匯入提示都必須逐項點名會遺失的類別
 *    (含角色肖像、自訂法術),不得只講大類。
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".pdf": "application/pdf", ".otf": "font/otf" };
const server = http.createServer((req, res) => {
  try {
    const file = path.resolve(root, "." + decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname));
    if (!file.startsWith(root + path.sep) || !fs.statSync(file).isFile()) throw Error("404");
    res.setHeader("Content-Type", mime[path.extname(file)] || "application/octet-stream");
    res.setHeader("Cache-Control", "no-store");
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(404); res.end("not found"); }
});
const canon = v => {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])]));
  return v;
};
const canonSave = save => { const c = JSON.parse(JSON.stringify(save)); delete c.id; delete c.ts; return canon(c); };
/* 與 exportShareJSON 相同的正規化:去肖像、去四本商店帳本、去 null(houseP0 整段保留) */
const shareNormalize = save => {
  const ledger = new Set(["shopLedger", "shopOrders", "shopHistory", "shopMounts"]);
  const clean = (value, insideGear) => {
    if (Array.isArray(value)) return value.map(v => clean(v, false));
    if (value && typeof value === "object") {
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        if (insideGear && ledger.has(k)) continue;
        if (k === "houseP0") { out[k] = v; continue; }
        if (v === null) continue;
        out[k] = clean(v, k === "gear");
      }
      return out;
    }
    return value;
  };
  const cloned = JSON.parse(JSON.stringify(save));
  cloned.portrait = "";
  return clean(cloned, false);
};
const nullPaths = (v, p = "", out = []) => {
  if (v === null) { out.push(p); return out; }
  if (Array.isArray(v)) { v.forEach((x, i) => nullPaths(x, p + "[" + i + "]", out)); return out; }
  if (v && typeof v === "object") { if (Object.keys(v).includes("houseP0") && p === "") { const { houseP0, ...rest } = v; nullPaths(rest, p, out); return out; } Object.entries(v).forEach(([k, x]) => nullPaths(x, p ? p + "." + k : k, out)); }
  return out;
};
async function boot(page, base) {
  await page.goto(base + "/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof deserialize === "function" && typeof exportJSON === "function" && typeof exportShareJSON === "function", { timeout: 30000 });
  await page.waitForTimeout(300);
  if (await page.locator("#firstVisitModal.open").count()) await page.locator("#firstVisitExpert").click();
  if (await page.locator("#rulesetModal.open").count()) await page.locator('[data-ruleset="2024"]').click();
}
async function downloadOf(page, fn) {
  /* Playwright 對 blob: 下載的 suggestedFilename 一律回 "download"(既有備份匯出亦然),
     檔名改以 hook downloadBlob 記錄實際傳入的 fname 核對。 */
  await page.evaluate(() => {
    if (!window.__dlHooked) {
      window.__dlHooked = true; window.__dlNames = [];
      const orig = window.downloadBlob;
      window.downloadBlob = (obj, fname) => { window.__dlNames.push(fname); return orig(obj, fname); };
    }
  });
  const p = page.waitForEvent("download", { timeout: 30000 });
  await page.evaluate(fn);
  const d = await p;
  const names = await page.evaluate(() => window.__dlNames || []);
  return { name: names[names.length - 1] || "", text: fs.readFileSync(await d.path(), "utf8") };
}
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ headless: true, ...(process.platform === "win32" ? { channel: "chrome" } : {}) });
  try {
    /* ---------- 1) 真 UI 流程實建角色 ---------- */
    const ctx1 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx1.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    page.on("dialog", async d => { await d.accept(); });
    await boot(page, base);
    await page.locator('[data-class-name="野蠻人"]').click();
    await page.locator(".step-panel.active .class-confirm-controls button.btn-next").click();
    await page.locator("#next0").click();
    await page.locator("#bgGrid .pick-card").filter({ hasText: "士兵" }).first().click();
    if (await page.locator("[data-bg24tool]").count()) await page.locator("[data-bg24tool]").selectOption({ index: 1 });
    await page.locator(".confirm-bg button.btn-next").click();
    await page.locator("#spGrid .pick-card").filter({ hasText: "精靈" }).first().click();
    await page.locator('[data-spch="eSkill"]').selectOption("求生");
    await page.locator('[data-spch="eLine"]').selectOption("卓爾");
    await page.locator('[data-spch="eCast"]').selectOption("wis");
    await page.locator("[data-confirm-species-choices]").click();
    await page.locator(".confirm-sp button.btn-next").click();
    await page.locator("#next1").click();
    await page.locator('#methodTabs [data-m="roll"]').click();
    await page.locator("#rollBtn").click();
    const rolled = await page.evaluate(() => [...S.rolled]);
    assert.equal(rolled.length, 6, "UI dice roll must produce six values");
    for (const [i, key] of ["str", "dex", "con", "int", "wis", "cha"].entries())
      await page.locator('#abilityGrid [data-ab="' + key + '"]').selectOption(String(rolled[i]));
    await page.locator('[data-bk="b2"]').selectOption("str");
    await page.locator('[data-bk="b1"]').selectOption("con");
    await page.locator("#confirmAbilities").click();
    await page.locator("#next2").click();
    const skillBtn = page.locator(".confirm-skills button.btn-next");
    for (let i = 0; i < 12 && !(await skillBtn.isEnabled()); i++) {
      const chip = page.locator("#skillGrid button.skill-chip:not(.fixed):not(.selected):not(:disabled)").first();
      if (!(await chip.count())) break;
      await chip.click();
    }
    assert(await skillBtn.isEnabled(), "skills must be completable through the UI");
    await skillBtn.click();
    await page.locator("#next3").click();
    await page.locator("#fName").fill("UI回歸角色");
    await page.locator('[data-language="base1"]').selectOption("龍語");
    await page.locator('[data-language="base2"]').selectOption("矮人語");
    await page.locator("#confirmLanguages").click();
    await page.waitForTimeout(600);
    const flags = await page.evaluate(() => ({
      cls: !!S.cls, classConfirmed: S.classConfirmed, bgConfirmed: S.bgConfirmed, spConfirmed: S.spConfirmed,
      abilitiesConfirmed: S.abilitiesConfirmed, skillsConfirmed: S.skillsConfirmed, name: document.getElementById("fName").value
    }));
    assert.deepEqual(flags, { cls: true, classConfirmed: true, bgConfirmed: true, spConfirmed: true, abilitiesConfirmed: true, skillsConfirmed: true, name: "UI回歸角色" }, "UI-built character must carry every confirmation flag: " + JSON.stringify(flags));
    assert.deepEqual(errors, [], "no page errors during UI build: " + errors.join(" | "));

    /* ---------- 2) 備份匯出 + 分享版匯出 ---------- */
    const backup1 = JSON.parse((await downloadOf(page, () => exportJSON())).text);
    const shareDl = await downloadOf(page, () => exportShareJSON());
    const share1 = JSON.parse(shareDl.text);
    assert.match(shareDl.name, /分享版\.json$/, "share filename must carry the 分享版 suffix: " + shareDl.name);
    assert(backup1._save && typeof backup1._save === "object", "backup must carry _save");
    assert(share1._save && typeof share1._save === "object", "share file must carry _save subset");
    assert.equal(share1._save.portrait, "", "share _save must drop the portrait");
    for (const k of ["shopLedger", "shopOrders", "shopHistory", "shopMounts"])
      assert(!(k in (share1._save.gear || {})), "share _save.gear must not carry " + k);
    assert.deepEqual(nullPaths(share1._save), [], "share _save must contain no null noise outside houseP0");
    assert(!("已同調魔法物品ID" in share1), "share human layer must use names, not internal attuned IDs");
    assert(Array.isArray(share1.魔法物品) && share1.魔法物品.every(x => typeof x === "string"), "share magic items must be name strings");
    assert.deepEqual(canonSave(share1._save), canonSave(shareNormalize(backup1._save)), "share _save must equal the backup _save under share normalization");
    await ctx1.close();

    /* ---------- 3) 備份匯入(新環境)→ 0 警告、旗標不重置、再匯出 0 差異 ---------- */
    const importAndExport = async (fileObj, label) => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const p = await ctx.newPage();
      const dialogs = [];
      p.on("dialog", async d => { dialogs.push(d.message()); await d.accept(); });
      p.on("pageerror", e => errors.push(label + ": " + String(e)));
      await boot(p, base);
      await p.locator("#fileInput").setInputFiles({ name: label + ".json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(fileObj), "utf8") });
      await p.waitForFunction(() => !!S.cls && document.getElementById("fName").value === "UI回歸角色", { timeout: 30000 });
      await p.waitForTimeout(400);
      const st = await p.evaluate(() => ({
        abilitiesConfirmed: S.abilitiesConfirmed, skillsConfirmed: S.skillsConfirmed,
        bgConfirmed: S.bgConfirmed, spConfirmed: S.spConfirmed, portrait: S.portrait,
        shopLedgerLen: Array.isArray(S.gear.shopLedger) ? S.gear.shopLedger.length : -1
      }));
      const out = JSON.parse((await downloadOf(p, () => exportJSON())).text);
      await ctx.close();
      return { dialogs, st, out };
    };
    const rtBackup = await importAndExport(backup1, "backup-roundtrip");
    assert.deepEqual(rtBackup.dialogs, [], "UI-built backup import must raise NO warning dialog (confirm flags must survive): " + rtBackup.dialogs.join(" || "));
    assert.deepEqual([rtBackup.st.abilitiesConfirmed, rtBackup.st.skillsConfirmed, rtBackup.st.bgConfirmed, rtBackup.st.spConfirmed], [true, true, true, true], "confirmation flags must not reset on import of a UI-built character");
    assert.deepEqual(canonSave(rtBackup.out._save), canonSave(backup1._save), "backup round-trip of a UI-built character must be a fixed point (0 diffs beyond id/ts)");

    /* ---------- 4) 分享版匯入(新環境)→ 再匯出備份,正規化後逐項一致 ---------- */
    const rtShare = await importAndExport(share1, "share-roundtrip");
    assert.deepEqual(rtShare.dialogs, [], "share import must raise NO warning dialog: " + rtShare.dialogs.join(" || "));
    assert.equal(rtShare.st.portrait, "", "share import must leave the portrait blank by design");
    assert.equal(rtShare.st.shopLedgerLen, 0, "share import must leave shop ledgers empty by design");
    assert.deepEqual(canonSave(shareNormalize(rtShare.out._save)), canonSave(shareNormalize(backup1._save)), "share->import->backup must match the original backup under share normalization (only by-design stripped fields may differ)");

    /* ---------- 5) 舊僅可讀層檔案:警告逐項點名 ---------- */
    const legacy = JSON.parse(JSON.stringify(backup1));
    delete legacy._save;
    const ctx5 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p5 = await ctx5.newPage();
    const dialogs5 = [];
    p5.on("dialog", async d => { dialogs5.push(d.message()); await d.accept(); });
    await boot(p5, base);
    await p5.locator("#fileInput").setInputFiles({ name: "legacy-readable.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(legacy), "utf8") });
    await p5.waitForTimeout(1200);
    assert(dialogs5.length >= 1, "legacy readable import must ask for confirmation first");
    assert(dialogs5[0].includes("角色肖像") && dialogs5[0].includes("自訂法術"), "legacy confirm must itemize portrait and custom spells by name: " + dialogs5[0]);
    const warnText = dialogs5.slice(1).join("\n");
    assert(warnText.includes("角色肖像") && warnText.includes("自訂法術") && warnText.includes("魔法物品"), "legacy import warnings must itemize portrait, custom spells and magic items: " + warnText);
    await ctx5.close();

    assert.deepEqual(errors, [], "no page errors: " + errors.join(" | "));
    console.log("PASS qa-export-ui-roundtrip: UI-built backup round-trip fixed point; share round-trip consistent under normalization; legacy warnings itemized");
  } finally {
    await browser.close();
    await new Promise(r => server.close(r));
  }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; try { server.close(); } catch (_) {} });
