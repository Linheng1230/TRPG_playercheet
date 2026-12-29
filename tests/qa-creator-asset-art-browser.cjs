"use strict";
/* Creator asset-host art （種族詳情／職業詳情面板引用 5Rtool 素材站官方圖）:
 * - 12 職業詳情圖 URL 逐一對照對應表
 * - 2024 種族 10 種、2014 種族 10 條詳情圖 URL 逐一對照對應表
 * - 素材站請求以 route 攔截回假圖／中止，測試不依賴真實外網
 * - 中止時圖片節點必須自行移除、卡片與詳情照常可用（優雅降級）
 */
const assert = require("node:assert/strict");
const path = require("node:path"), fs = require("node:fs"), http = require("node:http");
const { chromium } = require("playwright");
const { enableArchivedCreatorFixture } = require("./support/legacy-2014-fixture.cjs");
const ROOT = path.resolve(__dirname, "..");
const BASE = "https://5rtool-tw-assets.pages.dev/img/";
const TINY_WEBP = Buffer.from("UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=", "base64");
const CLASS_ART = {
  "野蠻人": "classes/XPHB/Barbarian.webp", "吟遊詩人": "classes/XPHB/Bard.webp",
  "牧師": "classes/XPHB/Cleric.webp", "德魯伊": "classes/XPHB/Druid.webp",
  "戰士": "classes/XPHB/Fighter.webp", "武僧": "classes/XPHB/Monk.webp",
  "聖武士": "classes/XPHB/Paladin.webp", "遊俠": "classes/XPHB/Ranger.webp",
  "遊蕩者": "classes/XPHB/Rogue.webp", "術士": "classes/XPHB/Sorcerer.webp",
  "邪術師": "classes/XPHB/Warlock.webp", "法師": "classes/XPHB/Wizard.webp"
};
const SPECIES_ART_2024 = {
  "人類": "races/XPHB/Human.webp", "精靈": "races/XPHB/Elf.webp", "矮人": "races/XPHB/Dwarf.webp",
  "半身人": "races/XPHB/Halfling.webp", "阿斯莫": "races/XPHB/Aasimar.webp", "龍裔": "races/XPHB/Dragonborn.webp",
  "侏儒": "races/XPHB/Gnome.webp", "歌利亞": "races/XPHB/Goliath.webp", "獸人": "races/XPHB/Orc.webp",
  "提夫林": "races/XPHB/Tiefling.webp"
};
const SPECIES_ART_2014 = {
  "人類": "races/PHB/Human.webp", "人類（變體）": "races/PHB/Human.webp", "精靈": "races/PHB/Elf.webp",
  "矮人": "races/PHB/Dwarf.webp", "半身人": "races/PHB/Halfling.webp", "龍裔": "races/PHB/Dragonborn.webp",
  "侏儒": "races/PHB/Gnome.webp", "半精靈": "races/PHB/Half-Elf.webp", "半獸人": "races/PHB/Half-Orc.webp",
  "提夫林": "races/PHB/Tiefling.webp"
};
const mime = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".webp": "image/webp", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const file = path.resolve(ROOT, decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/+/, "") || "index.html");
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(res);
});
async function enterCreator(page, base) {
  await page.goto(base + "/index.html?view=creator", { waitUntil: "networkidle" });
  await page.waitForSelector("#firstVisitModal.open,#rulesetModal.open", { timeout: 10000 }).catch(() => {});
  if (await page.locator("#firstVisitModal.open").count()) await page.locator("#firstVisitExpert").click();
  if (await page.locator("#rulesetModal.open").count()) await page.locator("#closeRuleset").click();
  const modal = page.locator("#rulesetModal");
  if (await modal.evaluate(e => e.classList.contains("open"))) await modal.locator('[data-ruleset="2024"]').click();
  await page.locator("#classGrid .pick-card").first().waitFor({ timeout: 15000 });
}
async function checkClasses(page) {
  assert.equal(await page.locator("#classGrid button[data-class-name]").count(), 12, "12 class cards");
  for (const [name, rel] of Object.entries(CLASS_ART)) {
    await page.locator('#classGrid button[data-class-name="' + name + '"]').click();
    const src = await page.locator("#classDetail img.class-detail-art").getAttribute("src");
    assert.equal(src, BASE + rel, "class detail art " + name);
    const decoded = await page.locator("#classDetail img.class-detail-art").evaluate(img => img.complete && img.naturalWidth > 0);
    assert.equal(decoded, true, "class detail art decoded " + name);
  }
}
async function checkSpecies(page, expected) {
  await page.locator("#stepNav .nav-secondary button").nth(1).click();
  await page.locator("#spGrid .pick-card").first().waitFor({ timeout: 15000 });
  const names = await page.locator("#spGrid .pick-card .name").allInnerTexts();
  assert.equal(names.length, Object.keys(expected).length, "species card count");
  for (let i = 0; i < names.length; i++) {
    const zh = names[i].split(/\s+/)[0];
    await page.locator("#spGrid .pick-card").nth(i).click();
    const src = await page.locator("#spDetail img.species-asset-art").getAttribute("src");
    assert.equal(src, BASE + expected[zh], "species detail art " + zh);
  }
}
(async () => {
  let browser;
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const base = "http://127.0.0.1:" + server.address().port;
  try {
    browser = await chromium.launch({ headless: true });
    // Phase A: asset host fulfilled — every detail art URL must match the mapping.
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: width >= 1440 ? 900 : 844 } });
      await enableArchivedCreatorFixture(context);
      await context.route("https://5rtool-tw-assets.pages.dev/**", route =>
        route.fulfill({ status: 200, contentType: "image/webp", body: TINY_WEBP }));
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("dialog", d => d.accept());
      await enterCreator(page, base);
      await checkClasses(page);
      await checkSpecies(page, SPECIES_ART_2024);
      await page.locator("#btnRuleset").click();
      await page.locator('#rulesetModal [data-ruleset="2014"]').click();
      await checkSpecies(page, SPECIES_ART_2014);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 2, "horizontal overflow " + overflow + " at " + width);
      assert.deepEqual(errors, [], "page errors at " + width + ": " + errors.join("|"));
      await context.close();
      console.log("PASS ASSET ART mapping + render at width", width);
    }
    // Phase B: asset host unreachable — images remove themselves, UI stays usable.
    {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await enableArchivedCreatorFixture(context);
      await context.route("https://5rtool-tw-assets.pages.dev/**", route => route.abort());
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("dialog", d => d.accept());
      await enterCreator(page, base);
      await page.locator('#classGrid button[data-class-name="法師"]').click();
      await page.waitForFunction(() => !document.querySelector("#classDetail img.class-detail-art"), null, { timeout: 10000 });
      assert.equal(await page.locator("#classDetail .row").first().isVisible(), true, "class detail content survives art failure");
      await page.locator("#stepNav .nav-secondary button").nth(1).click();
      await page.locator("#spGrid .pick-card").first().waitFor({ timeout: 15000 });
      await page.locator("#spGrid .pick-card").nth(0).click();
      await page.waitForFunction(() => !document.querySelector("#spDetail img.species-asset-art"), null, { timeout: 10000 });
      assert.match(await page.locator("#spDetail").innerText(), /才智百變|物種|特性/, "species detail content survives art failure");
      assert.deepEqual(errors, [], "page errors in degradation phase: " + errors.join("|"));
      await context.close();
      console.log("PASS ASSET ART graceful degradation when asset host is unreachable");
    }
    console.log("PASS CREATOR ASSET ART ALL");
  } finally { await browser?.close(); await new Promise(r => server.close(r)); }
})().catch(e => { console.error("FAIL CREATOR ASSET ART", e.stack || e); process.exitCode = 1; });
