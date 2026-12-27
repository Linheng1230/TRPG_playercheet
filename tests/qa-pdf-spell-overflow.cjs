"use strict";
/*
 * PDF 匯出修復驗證(2026-12-27):
 *  - P1:法術超過前頁 30 欄不再靜默遺失,溢出走「法術附頁」;
 *  - P2:自訂法術(customSpells)併入 PDF 法術列,與官方法術同一套溢出處理;
 *  - P5:武器超過 6 列同理走「武器附頁」;
 *  - P4:瀏覽器列印路徑 @media print 展開長文欄位,14 段身世完整印出;
 *  - 匯出後 __lastPdfAppendix / fitReport 須記錄溢出數量,toast 不再假裝全進前頁。
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const PDFLib = require(path.resolve(__dirname, "../assets/vendor/pdf-lib.min.js"));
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
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ headless: true, ...(process.platform === "win32" ? { channel: "chrome" } : {}) });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    page.on("dialog", async d => { await d.accept(); });
    await page.goto(base + "/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof deserialize === "function" && typeof window.exportOfficialCharacterSheet === "function", { timeout: 30000 });
    await page.waitForTimeout(300);
    if (await page.locator("#firstVisitModal.open").count()) await page.locator("#firstVisitExpert").click();
    if (await page.locator("#rulesetModal.open").count()) await page.locator('[data-ruleset="2024"]').click();

    const fixture = await page.evaluate(() => {
      S.ruleset = "2024"; syncRulesetUI();
      S.cls = CLASSES.find(c => c.n === "牧師");
      S.bg = BACKGROUNDS_2024.find(b => b.n === "侍僧") || BACKGROUNDS_2024[0];
      S.sp = SPECIES_2024.find(x => x.n === "人類") || SPECIES_2024[0];
      S.level = 12; S.classLevels = { "牧師": 12 };
      if (prog() && prog().subs && prog().subs.length) S.sub = 0;
      S.method = "custom";
      ABILITIES.forEach(a => S.base[a.k] = 12);
      S.base.wis = 18; S.base.con = 14;
      S.bonus = { b2: "wis", b1: "con", c1: "", c2: "", c3: "" };
      S.skills = new Set(["洞悉", "醫藥", "宗教"]);
      S.classConfirmed = true; S.bgConfirmed = true; S.spConfirmed = true; S.abilitiesConfirmed = true; S.skillsConfirmed = true;
      const pool = SPELLS.filter(s => s.lv >= 1 && s.lv <= 9);
      const step = Math.max(1, Math.floor(pool.length / 37));
      const names = [];
      for (let i = 0; i < pool.length && names.length < 37; i += step) names.push(pool[i].n);
      S.prepared = new Set(names);
      S.cantrips = new Set(SPELLS.filter(s => s.lv === 0).slice(0, 5).map(s => s.n));
      S.customSpells = [{ n: "星塵箭", lv: 2, note: "自訂測試法術" }, { n: "靜默聖域", lv: 3, note: "" }];
      const weaponNames = WEAPONS.slice(0, 40).map(w => w[1]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 8);
      S.gear.weapons = weaponNames;
      S.bio.story = Array.from({ length: 14 }, (_, i) => "星塵段落" + String(i + 1).padStart(2, "0") + " 這是第" + (i + 1) + "段身世,記錄旅途與誓言,內容獨一無二用於列印完整性核對。").join("\n\n");
      document.getElementById("fName").value = "PDF溢出測試";
      update();
      return {
        spellPairs: names.map(n => ({ n, d: spellDisplayZh2024(n) })),
        cantripPairs: [...S.cantrips].map(n => ({ n, d: spellDisplayZh2024(n) })),
        weaponDisplay: weaponNames.map(n => displayName5R("weapons", n)),
        preparedCount: names.length
      };
    });
    assert.equal(fixture.preparedCount, 37, "fixture must hold 37 prepared spells");
    const totalSpells = fixture.spellPairs.length + fixture.cantripPairs.length + 2; // 37 + 5 + 2 custom = 44 rows before dedupe
    assert(totalSpells > 30, "fixture must overflow the 30-row sheet");

    /* ---------- 正式 PDF 匯出 ---------- */
    const dlPromise = page.waitForEvent("download", { timeout: 120000 });
    await page.evaluate(() => window.exportOfficialCharacterSheet());
    const dl = await dlPromise;
    const pdfPath = await dl.path();
    const pdfBytes = fs.readFileSync(pdfPath);
    console.log("PDF bytes:", pdfBytes.length);
    const appendix = await page.evaluate(() => window.__lastPdfAppendix);
    const fitSpells = await page.evaluate(() => window.__lastPdfFitReport && window.__lastPdfFitReport.spells);
    assert(appendix, "export must record __lastPdfAppendix");
    assert.equal(appendix.spells + 30, fitSpells.total, "listed(30) + appendix must equal total spell rows: " + JSON.stringify({ appendix, fitSpells }));
    assert.equal(appendix.weapons, 2, "8 weapons must overflow exactly 2 into the appendix: " + JSON.stringify(appendix));
    assert(fitSpells.total >= 39, "spell rows must include the 2 custom spells (37 prepared + cantrips + 2 custom, deduped): " + JSON.stringify(fitSpells));

    const doc = await PDFLib.PDFDocument.load(pdfBytes);
    const form = doc.getForm();
    const texts = {};
    for (const f of form.getFields()) {
      const name = f.getName();
      try { texts[name] = f.getText ? (f.getText() || "") : ""; } catch (_) { texts[name] = ""; }
    }
    const mainSpellFields = Object.keys(texts).filter(n => /^spn-/.test(n) && texts[n]);
    assert.equal(mainSpellFields.length, 30, "front page must list exactly 30 spells: got " + mainSpellFields.length);
    const spellAppendixText = Object.keys(texts).filter(n => n.startsWith("5r-appendix-spells-overflow-")).map(n => texts[n]).join("\n");
    assert(spellAppendixText.length > 0, "spell appendix fields must exist");
    assert(spellAppendixText.includes("法術附頁") || spellAppendixText.length > 50, "spell appendix must carry content");
    const weaponAppendixText = Object.keys(texts).filter(n => n.startsWith("5r-appendix-weapons-overflow-")).map(n => texts[n]).join("\n");
    assert(weaponAppendixText.length > 0, "weapon appendix fields must exist");
    for (const w of fixture.weaponDisplay.slice(6)) assert(weaponAppendixText.includes(w), "overflow weapon must appear in the weapon appendix: " + w);
    const corpus = Object.values(texts).join("\n");
    for (const p of [...fixture.spellPairs, ...fixture.cantripPairs])
      assert(corpus.includes(p.d) || corpus.includes(p.n), "spell must be present somewhere in the PDF (front page or appendix): " + p.n + " / " + p.d);
    for (const d of ["星塵箭", "靜默聖域"])
      assert(corpus.includes(d), "custom spell must be present somewhere in the PDF (front page or appendix): " + d);
    assert(corpus.includes("自訂法術") || corpus.includes("星塵箭"), "custom spells must be visibly included");
    const mainCustom = mainSpellFields.some(n => texts[n].includes("星塵箭") || texts[n].includes("靜默聖域"));
    console.log("custom spells on front page:", mainCustom, "| appendix spells:", appendix.spells, "| appendix weapons:", appendix.weapons, "| total spell rows:", fitSpells.total);

    /* ---------- P4:列印路徑 14 段身世完整 ---------- */
    await page.evaluate(() => { go(7); renderFinal(); });
    await page.waitForTimeout(500);
    await page.emulateMedia({ media: "print" });
    const printPdf = await page.pdf({ printBackground: true, format: "A4" });
    const tmpPdf = path.join(os.tmpdir(), "qa-print-overflow.pdf");
    fs.writeFileSync(tmpPdf, printPdf);
    const printText = execFileSync("pdftotext", ["-layout", tmpPdf, "-"], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
    for (let i = 1; i <= 14; i++) {
      const marker = "星塵段落" + String(i).padStart(2, "0");
      assert(printText.includes(marker), "print output must include story paragraph " + marker);
    }
    assert.deepEqual(errors, [], "no page errors: " + errors.join(" | "));
    console.log("PASS qa-pdf-spell-overflow: 30 front-page spells + appendix carries the rest incl. custom spells; weapons overflow appended; print renders all 14 story paragraphs; PDF bytes=" + pdfBytes.length);
  } finally {
    await browser.close();
    await new Promise(r => server.close(r));
  }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; try { server.close(); } catch (_) {} });
