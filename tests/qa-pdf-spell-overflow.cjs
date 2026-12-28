"use strict";
/*
 * PDF 名字版驗證(2026-12-27 使用者裁決,推翻同日稍早的附頁作法):
 *  - PDF 不產生任何講解附頁:無 5r-appendix-* 欄位、全文無「附頁」字樣與續頁標記;
 *  - 特性只列名稱、專長只列名稱、物種特性只列名稱(欄位文字結構斷言);
 *  - 法術超過前頁 30 欄:直接截斷(2026-12-27 15:24 定案,不要名稱續頁):
 *    只填前 30 道、總頁數維持範本 2 頁、零額外頁;被截斷的法術名稱不得
 *    出現在 PDF 任何欄位;
 *  - 自訂法術併入法術列(P2 保留),其備註文字不得出現;
 *  - 武器超過 6 列:不加頁,溢出武器名稱出現在裝備欄;
 *  - P4:瀏覽器列印路徑 @media print 展開長文欄位,14 段身世完整印出(不變)。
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
      const pair = n => { const sp = SPELLS.find(s => s.n === n); return { n, d: spellDisplayZh2024(n), lv: sp ? sp.lv : 0, shown: (sp && sp.displayName) || n }; };
      const allNames = new Set();
      SPELLS.forEach(s => { allNames.add(s.n); if (s.displayName) allNames.add(s.displayName); allNames.add(spellDisplayZh2024(s.n)); });
      return {
        spellPairs: names.map(pair),
        cantripPairs: [...S.cantrips].map(pair),
        customPairs: S.customSpells.map(c => ({ n: c.n, d: c.n, lv: c.lv, shown: c.n })),
        allSpellNames: [...allNames],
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
    const nameList = await page.evaluate(() => window.__lastPdfNameList);
    const fitSpells = await page.evaluate(() => window.__lastPdfFitReport && window.__lastPdfFitReport.spells);
    const fitReport = await page.evaluate(() => window.__lastPdfFitReport);
    assert(nameList, "export must record __lastPdfNameList");
    assert.equal(nameList.spells, 0, "spells must not produce a name list: " + JSON.stringify(nameList));
    assert.equal(nameList.spellPages, 0, "spells must not produce extra pages");
    assert.equal(nameList.truncated + 30, fitSpells.total, "listed(30) + truncated must equal total spell rows: " + JSON.stringify({ nameList, fitSpells }));
    assert.equal(fitSpells.listed, 30, "front page must list exactly 30 spells: " + JSON.stringify(fitSpells));
    assert.equal(fitSpells.truncated, fitSpells.total - 30, "overflow spells must be counted as truncated");
    assert.equal(fitSpells.nameList, 0, "no spell name list may be produced");
    assert.equal(fitSpells.nameListPages, 0, "no spell name-list pages may be produced");
    assert.equal(fitSpells.appendix, 0, "spells must not use an appendix: " + JSON.stringify(fitSpells));
    assert.equal(fitSpells.appendixPages, 0, "spells must not produce appendix pages");
    assert.equal(nameList.weapons, 2, "8 weapons must overflow exactly 2 by count: " + JSON.stringify(nameList));
    assert.equal(nameList.weaponPages, 0, "weapons must not produce any extra page");
    assert(fitSpells.total >= 39, "spell rows must include the 2 custom spells (37 prepared + cantrips + 2 custom, deduped): " + JSON.stringify(fitSpells));
    for (const [k, v] of Object.entries(fitReport)) assert.equal(v.appendixPages, 0, "fitReport." + k + " must not produce appendix pages");

    const doc = await PDFLib.PDFDocument.load(pdfBytes);
    const form = doc.getForm();
    const texts = {};
    for (const f of form.getFields()) {
      const name = f.getName();
      try { texts[name] = f.getText ? (f.getText() || "") : ""; } catch (_) { texts[name] = ""; }
    }
    const corpus = Object.values(texts).join("\n");
    // 無任何附頁:欄位名前綴與文字內容雙重斷言
    assert(!Object.keys(texts).some(n => n.startsWith("5r-appendix-")), "no 5r-appendix-* fields may exist");
    assert(!corpus.includes("附頁"), "no field text may mention 附頁");
    assert(!corpus.includes("完整內容請見"), "no continuation marker text may remain");
    assert(!corpus.includes("未列入前頁"), "no appendix heading text may remain");

    const mainSpellFields = Object.keys(texts).filter(n => /^spn-/.test(n) && texts[n]);
    assert.equal(mainSpellFields.length, 30, "front page must list exactly 30 spells: got " + mainSpellFields.length);
    // 法術截斷:不得產生任何法術名稱續頁欄位,自訂法術備註不得出現
    assert(!Object.keys(texts).some(n => n.startsWith("5r-namelist-spells-names-")), "spell overflow must not produce name-list fields");
    assert(!corpus.includes("自訂測試法術"), "custom spell notes must not be printed");
    assert(!Object.keys(texts).some(n => n.startsWith("5r-namelist-weapons")), "weapons must not produce a name-list page");
    assert.equal(doc.getPageCount(), 2, "PDF must stay at the 2 template pages, zero extra pages: got " + doc.getPageCount());
    // 前 30 道在表內;被截斷的法術名稱不得出現在 PDF 任何其他欄位
    const tableNames = new Set(mainSpellFields.map(n => texts[n]));
    assert.equal(tableNames.size, 30, "front page must list 30 distinct spells");
    const allPairs = [...fixture.spellPairs, ...fixture.cantripPairs, ...fixture.customPairs];
    const expectedNames = new Set(fixture.allSpellNames);
    for (const p of allPairs) { expectedNames.add(p.shown); expectedNames.add(p.d); expectedNames.add(p.n); }
    for (const t of tableNames) assert(expectedNames.has(t), "table spell must come from the character's spell rows: " + t);
    const corpusLines = new Set(corpus.split("\n").map(s => s.trim()).filter(Boolean));
    for (const p of allPairs) {
      const inCorpus = corpusLines.has(p.shown) || corpusLines.has(p.d) || corpusLines.has(p.n);
      if (inCorpus) assert(tableNames.has(p.shown) || tableNames.has(p.d) || tableNames.has(p.n), "spell name may only appear in the 30-row table, nowhere else: " + p.n);
    }
    // 溢出武器:名稱出現在裝備欄,不另開頁
    for (const w of fixture.weaponDisplay.slice(6)) assert((texts["Equip"] || "").includes(w), "overflow weapon name must appear in the equipment field: " + w);
    // 特性只列名稱:class-a 欄位每行僅為標題/「N級 名稱」/「• 選擇摘要」
    const classText = [texts["class-a-1"] || "", texts["class-a-2"] || ""].join("\n");
    const classLines = classText.split("\n").filter(Boolean);
    assert(classLines.length >= 5, "class feature name lines must exist: " + classLines.length);
    for (const line of classLines) assert(/^(【|• |\d+級 )/.test(line), "feature field line must be a heading, a level+name line or a choice summary, not explanation text: " + line);
    // 專長只列名稱:每行「【來源】專長名」,無冒號後講解
    const featLines = (texts["feat-trat"] || "").split("\n").filter(Boolean);
    assert(featLines.length >= 1, "feat name lines must exist");
    for (const line of featLines) assert(/^【[^】]+】[^：]+$/.test(line), "feat field line must be label + feat name only: " + line);
    // 物種特性只列名稱:不得出現「名稱:長講解」型行
    const speciesText = texts["speice-trat"] || "";
    assert(speciesText.includes("【物種："), "species heading must exist");
    for (const line of speciesText.split("\n").filter(Boolean)) assert(!/：.{25,}/.test(line), "species trait line must not carry a long explanation: " + line);
    console.log("truncated spells:", nameList.truncated, "| pages:", doc.getPageCount(), "| feature lines:", classLines.length, "| feat lines:", featLines.length);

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
    console.log("PASS qa-pdf-spell-overflow: names-only PDF (0 appendix, 0 extra pages), 30 front-page spells + overflow truncated and absent elsewhere; overflow weapons named in equipment; print renders all 14 story paragraphs; PDF bytes=" + pdfBytes.length);
  } finally {
    await browser.close();
    await new Promise(r => server.close(r));
  }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; try { server.close(); } catch (_) {} });
