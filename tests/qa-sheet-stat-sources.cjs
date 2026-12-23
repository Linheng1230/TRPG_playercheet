"use strict";
/* 角色卡八數值加值來源（2026-12-23 使用者需求）：
   生命值／護甲等級／先攻／速度／熟練加值／被動察覺／法術豁免 DC／法術攻擊命中
   全部比照屬性「加值來源」輕量逐項列；AC 舊厚重明細面板（.ac-detail／#acChk）移除。
   拆解數字必須與既有計算函式（hpTotal／acInfo／initiativeDetails／passivePerceptionTotal）一致。 */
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
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: width === 1440 ? 900 : 844 } });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(url, { waitUntil: "networkidle" });
      await page.locator("#firstVisitModal.open, #rulesetModal.open").first().waitFor({ state: "visible", timeout: 5000 });
      if (await page.locator("#firstVisitModal.open").count()) await page.locator("#firstVisitExpert").click();
      await page.locator("#rulesetModal.open").waitFor({ state: "visible", timeout: 5000 });
      await page.locator("#closeRuleset").click();
      await page.locator("#rulesetModal.open").waitFor({ state: "hidden" });
      const data = await page.evaluate(() => {
        S.ruleset = "2024"; syncRulesetUI();
        S.cls = CLASSES.find(x => x.n === "法師"); S.level = 5; S.classLevels = { 法師: 5 }; S.sub = null;
        S.sp = SPECIES_2024.find(x => x.n === "矮人");
        S.bg = BACKGROUNDS_2024.find(x => x.n === "商人");
        S.base = { str: 8, dex: 14, con: 14, int: 16, wis: 13, cha: 10 };
        S.skills = new Set(["察覺"]);
        S.gear.armor = "鍊甲衫"; S.gear.shield = true;
        const can = SPELLS.find(x => x.lv === 0 && x.cls.includes("W"));
        const lvl = SPELLS.find(x => x.lv === 1 && x.cls.includes("W"));
        S.cantrips = new Set([can.n]); S.prepared = new Set([lvl.n]); S.spellbook = new Set([lvl.n]);
        go(7);
        const boxes = [...document.querySelectorAll("#finalSheet .fs-statrow .stat-box")];
        const grab = label => {
          const box = boxes.find(b => b.querySelector(".sl")?.textContent.includes(label));
          if (!box) return null;
          const rows = [...box.querySelectorAll(".stat-breakdown .sbr")].map(r => r.textContent.replace(/\s+/g, " ").trim());
          return { value: box.querySelector(".sv")?.textContent.replace(/\s+/g, " ").trim(), rows, hasSource: !!box.querySelector("details.stat-source") };
        };
        return {
          hp: grab("生命值"), ac: grab("護甲等級"), init: grab("先攻"), spd: grab("速度"),
          pb: grab("熟練加值"), perc: grab("被動察覺"), dc: grab("法術豁免"), atk: grab("法術攻擊"),
          acDetailPanels: document.querySelectorAll("#finalSheet .ac-detail").length,
          acChk: document.querySelectorAll("#acChk").length,
          hpTotal: hpTotal(), acTotal: acInfo().total, initTotal: initiativeDetails()?.total,
          percTotal: passivePerceptionTotal(), overflow: document.documentElement.scrollWidth > innerWidth + 2,
        };
      });
      for (const [key, label] of [["hp", "生命值"], ["ac", "護甲等級"], ["init", "先攻"], ["spd", "速度"], ["pb", "熟練加值"], ["perc", "被動察覺"], ["dc", "法術豁免 DC"], ["atk", "法術攻擊命中"]]) {
        assert(data[key], `缺 ${label} 欄`);
        assert(data[key].hasSource, `${label} 缺加值來源列`);
        assert(data[key].rows.length >= 2, `${label} 來源列太少：${JSON.stringify(data[key].rows)}`);
      }
      assert.equal(data.acDetailPanels, 0, "舊 AC 厚重明細面板應移除");
      assert.equal(data.acChk, 0, "舊 #acChk 勾選應移除");
      // AC：中甲鍊甲衫 13 + 敏捷上限 +2 + 盾牌 +2 = 17，合計列須等於 acInfo
      assert(data.ac.rows.some(r => r.includes("鍊甲衫")), JSON.stringify(data.ac.rows));
      assert(data.ac.rows.some(r => r.includes("敏捷調整值")), JSON.stringify(data.ac.rows));
      assert(data.ac.rows.some(r => r.includes("盾牌")), JSON.stringify(data.ac.rows));
      assert(data.ac.rows[data.ac.rows.length - 1].includes(String(data.acTotal)), `AC 合計列應為 ${data.acTotal}：${JSON.stringify(data.ac.rows)}`);
      // HP：合計列等於 hpTotal，且含生命骰與體質來源
      assert(data.hp.rows.some(r => r.includes("生命骰")), JSON.stringify(data.hp.rows));
      assert(data.hp.rows.some(r => r.includes("體質調整值")), JSON.stringify(data.hp.rows));
      assert(data.hp.rows[data.hp.rows.length - 1].includes(String(data.hpTotal)), `HP 合計列應為 ${data.hpTotal}`);
      // 先攻／被動察覺合計一致
      assert(data.init.rows[data.init.rows.length - 1].includes("+" + data.initTotal) || data.init.rows[data.init.rows.length - 1].includes(String(data.initTotal)), JSON.stringify(data.init.rows));
      assert(data.perc.rows[0].includes("基礎") && data.perc.rows[0].includes("10"), JSON.stringify(data.perc.rows));
      assert(data.perc.rows[data.perc.rows.length - 1].includes(String(data.percTotal)), JSON.stringify(data.perc.rows));
      // 熟練加值須寫出來源（等級）
      assert(data.pb.rows.some(r => r.includes("等級 5")), JSON.stringify(data.pb.rows));
      // 法術 DC = 8 + 熟練 +3 + 智力 +3 = 14；攻擊 = +6
      assert(data.dc.rows.some(r => r.startsWith("基礎")), JSON.stringify(data.dc.rows));
      assert(data.dc.rows[data.dc.rows.length - 1].includes("14"), JSON.stringify(data.dc.rows));
      assert(data.atk.rows[data.atk.rows.length - 1].includes("+6"), JSON.stringify(data.atk.rows));
      const disclosures=page.locator("#finalSheet .fs-statrow details.stat-source");
      assert.equal(await disclosures.count(),8,"all eight source disclosures remain accessible");
      for(let i=0;i<8;i++){
        const detail=disclosures.nth(i),summary=detail.locator("summary"),rows=detail.locator(".stat-breakdown");
        assert.equal(await detail.getAttribute("open"),null,"source should not crowd the initial card");
        await summary.click();
        assert(await detail.evaluate(el=>el.open),"source expands on actual click");
        assert(await rows.isVisible(),"all breakdown rows are accessible");
        await summary.click();
        assert.equal(await detail.getAttribute("open"),null,"source closes again");
      }
      assert.equal(data.overflow, false, "不得橫向溢出");
      assert.deepEqual(errors, [], "No page errors");
      await page.close();
    }
    console.log(JSON.stringify({ pass: true, scope: "final-sheet-stat-sources", widths: [1440, 390] }));
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(e => { console.error(e.stack || e); server.close(); process.exitCode = 1; });
