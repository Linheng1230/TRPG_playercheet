"use strict";
/* 選法術來源篩選（2026-12-23 使用者需求）：比照專長來源篩選，
   2024 本體與各擴充（AU／費倫…）分開篩選檢視；已選法術不受篩選隱藏（仍可取消）。 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".png": "image/png", ".woff2": "font/woff2", ".pdf": "application/pdf" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "") || "index.html";
  const file = path.resolve(root, rel);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": mime[path.extname(file).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
});
const listen = () => new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve("http://127.0.0.1:" + server.address().port + "/index.html")));
(async () => {
  const url = await listen();
  const browser = await chromium.launch({ headless: true, ...(process.platform === "win32" ? { channel: "chrome" } : {}) });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(url, { waitUntil: "networkidle" });
    await page.locator("#firstVisitModal.open, #rulesetModal.open").first().waitFor({ state: "visible", timeout: 5000 });
    if (await page.locator("#firstVisitModal.open").count()) await page.locator("#firstVisitExpert").click();
    await page.locator("#rulesetModal.open").waitFor({ state: "visible", timeout: 5000 });
    await page.locator("#closeRuleset").click();
    await page.locator("#rulesetModal.open").waitFor({ state: "hidden" });
    const setup = await page.evaluate(() => {
      S.ruleset = "2024"; syncRulesetUI();
      S.cls = CLASSES.find(x => x.n === "法師"); S.level = 9; S.classLevels = { 法師: 9 }; S.sub = null;
      S.base = { str: 8, dex: 14, con: 14, int: 16, wis: 13, cha: 10 };
      const auSpell = SPELLS.find(x => x.expansion === "AU" && x.cls.includes("W") && x.lv >= 1 && x.lv <= 5);
      const coreCantrip = SPELLS.find(x => x.lv === 0 && !x.expansion && x.cls.includes("W"));
      S.cantrips = new Set([coreCantrip.n]);
      go(6);
      return { auName: auSpell?.n, auLv: auSpell?.lv, coreCantrip: coreCantrip.n,
        sources: [...document.querySelectorAll("[data-spell-src]")].map(b => b.dataset.spellSrc) };
    });
    assert(setup.auName, "法師應有 AU 擴充法術可篩選");
    assert(setup.sources.includes("all") && setup.sources.includes("core") && setup.sources.includes("AU"),
      `篩選列應含 全部／本體／AU：${JSON.stringify(setup.sources)}`);
    const countChips = () => page.locator("[data-book], [data-cant]").count();
    const allCount = await countChips();
    // 切到 AU：可見的法術書法術應全部為 AU（或已選），且總數小於全部
    await page.locator('[data-spell-src="AU"]').click();
    const auVisible = await page.evaluate(() => [...document.querySelectorAll("[data-book]")].map(el => el.dataset.book));
    assert(auVisible.length > 0, "AU 篩選下應有法術書法術");
    const auCheck = await page.evaluate(names => names.map(n => {
      const sp = SPELLS.find(x => x.n === n);
      return { n, exp: sp?.expansion || "", selected: S.spellbook.has(n) || (typeof freeBook !== "undefined" && freeBook.has(n)) };
    }), auVisible);
    assert(auCheck.every(x => x.exp === "AU" || x.selected), `AU 篩選混入非 AU 未選法術：${JSON.stringify(auCheck.filter(x => x.exp !== "AU" && !x.selected))}`);
    assert(auVisible.includes(setup.auName), `AU 法術 ${setup.auName} 應在篩選後可見`);
    // 已選的本體戲法在 AU 篩選下仍可見（可取消）
    const cantVisible = await page.evaluate(() => [...document.querySelectorAll("[data-cant]")].map(el => el.dataset.cant));
    assert(cantVisible.includes(setup.coreCantrip), "已選本體戲法不得被篩選隱藏");
    // 切回本體：AU 未選法術不應出現
    await page.locator('[data-spell-src="core"]').click();
    const coreVisible = await page.evaluate(() => [...document.querySelectorAll("[data-book]")].map(el => el.dataset.book));
    const coreCheck = await page.evaluate(names => names.map(n => ({ n, exp: SPELLS.find(x => x.n === n)?.expansion || "", selected: S.spellbook.has(n) })), coreVisible);
    assert(coreCheck.every(x => x.exp === "" || x.selected), `本體篩選混入擴充未選法術：${JSON.stringify(coreCheck.filter(x => x.exp && !x.selected))}`);
    // 切回全部：數量恢復
    await page.locator('[data-spell-src="all"]').click();
    assert.equal(await countChips(), allCount, "切回全部來源後數量應恢復");
    assert.deepEqual(errors, [], "No page errors");
    console.log(JSON.stringify({ pass: true, scope: "spell-source-filter", au: setup.auName, allChips: allCount }));
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(e => { console.error(e.stack || e); server.close(); process.exitCode = 1; });
