"use strict";
/*
 * 2026-12-26 背景／起源專長改名的舊存檔相容（別名只在讀檔時轉換）：
 *  - 背景舊名 5 條、專長舊名 3 條（LEGACY_BG/FEAT_NAME_ALIASES_2026），
 *    deserialize 查找前先轉成新名，舊名存檔載入後完整無缺，
 *    不跳「背景『舊名』已不存在」、不掉背景整包。
 *  - 專長名載體：spChoices.hFeat（人類起源專長）、asi 專長欄位、
 *    featConfirmed、originFeatChoices、房規 compensation 都要轉。
 *  - 別名只做讀檔轉換：重新存檔後只寫新名；不存在的名字仍照常警告，
 *    別名不得放寬成任意名稱都接受。
 */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const BG_ALIASES = {
  "瓊達森自由傭兵": "瓊達斯掠劫者",
  "穆霍蘭德盜墓者": "穆爾霍蘭德盜墓者",
  "翡翠結社照護者": "翠綠閒庭照護者",
  "鐵手套騎士": "鐵腕教團騎士",
  "迷鎖守護者": "秘鎖守護者",
};
const FEAT_ALIASES = {
  "翡翠結社雛鳥": "翠綠閒庭雛鳥",
  "鐵手套新手": "鐵腕教團新手",
  "迷鎖觸碰者": "秘鎖觸碰者",
};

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
    await page.waitForFunction(() => typeof deserialize === "function" && typeof applyLegacyNameAliases2024 === "function", { timeout: 30000 });
    await page.waitForTimeout(300);
    if (await page.locator("#firstVisitModal.open").count()) await page.locator("#firstVisitExpert").click();
    if (await page.locator("#rulesetModal.open").count()) await page.locator("#closeRuleset").click();

    /* ---------- 用網站自己的寫入路徑產出一筆新名存檔 ---------- */
    const healthy = await page.evaluate(() => {
      resetAll();
      S.ruleset = "2024";
      S.cls = CLASSES.find(c => c.n === "戰士");
      S.bg = BACKGROUNDS.find(b => b.n === "翠綠閒庭照護者");
      S.sp = SPECIES.find(x => x.n === "人類");
      S.level = 5; S.classLevels = { "戰士": 5 }; S.method = "custom";
      ABILITIES.forEach(a => S.base[a.k] = 10);
      S.base.str = 16; S.base.dex = 13; S.base.con = 15; S.base.int = 10; S.base.wis = 12; S.base.cha = 8;
      S.bonusMode = "21"; S.bonus = { b2: "con", b1: "str", c1: "", c2: "", c3: "" };
      S.classConfirmed = true; S.bgConfirmed = true; S.spConfirmed = true; S.abilitiesConfirmed = true;
      document.getElementById("fName").value = "別名相容測試";
      if (!saveCurrent(true)) return null;
      return JSON.parse(localStorage.getItem(SK.char(S.id)) || "null");
    });
    assert(healthy && healthy.bg === "翠綠閒庭照護者", "app-built save must carry the new background name");

    /* ---------- Part A：背景舊名 5 條 ---------- */
    const bgResults = await page.evaluate(({ stored, aliases }) => {
      const clone = o => JSON.parse(JSON.stringify(o));
      const out = {};
      for (const [oldName, newName] of Object.entries(aliases)) {
        const sv = clone(stored); sv.bg = oldName;
        resetAll(); const r = deserialize(sv);
        out[oldName] = {
          ok: r.ok, bg: S.bg ? S.bg.n : null, feat: S.bg ? S.bg.feat : null,
          missingWarn: r.warn.some(w => w.includes("已不存在")),
          warn: r.warn,
        };
      }
      return out;
    }, { stored: healthy, aliases: BG_ALIASES });
    for (const [oldName, newName] of Object.entries(BG_ALIASES)) {
      const r = bgResults[oldName];
      assert.equal(r.ok, true, `old bg ${oldName} must load`);
      assert.equal(r.bg, newName, `old bg ${oldName} must resolve to ${newName}`);
      assert.equal(r.missingWarn, false, `old bg ${oldName} must not warn 已不存在: ${JSON.stringify(r.warn)}`);
    }
    // 兩個組織背景的起源專長要跟著新背景解析到新專長名
    assert.equal(bgResults["翡翠結社照護者"].feat, "翠綠閒庭雛鳥");
    assert.equal(bgResults["鐵手套騎士"].feat, "鐵腕教團新手");
    // 秘鎖守護者的起源專長欄本來就是「匠人」（秘鎖觸碰者為獨立專長，於 Part B 驗別名）
    assert.equal(bgResults["迷鎖守護者"].feat, "匠人");

    /* ---------- Part B：專長舊名載體 ---------- */
    const featResults = await page.evaluate(({ stored, aliases }) => {
      const clone = o => JSON.parse(JSON.stringify(o));
      const out = {};
      for (const [oldName, newName] of Object.entries(aliases)) {
        // 載體 1：人類起源專長 spChoices.hFeat
        let sv = clone(stored); sv.spChoices = { ...(sv.spChoices || {}), hFeat: oldName };
        // Alias compatibility is a positive case only with a distinct legal origin feat.
        if (BACKGROUNDS_2024.find(b => b.n === sv.bg)?.feat === newName) {
          sv.bg = BACKGROUNDS_2024.find(b => b.n === "\u8fb2\u592b" && b.feat !== newName).n;
        }
        resetAll(); let r = deserialize(sv);
        const viaHFeat = { value: S.spChoices.hFeat, missingWarn: r.warn.some(w => w.includes(oldName) && w.includes("已不存在")) };
        // 載體 2：asi 專長欄位（featAb 取該專長合法的第一個屬性，避免無關警告干擾）
        sv = clone(stored);
        const def = GFEATS.find(f => f.n === newName);
        sv.asi = { "4": { t: "feat", feat: oldName, ...(def && def.ab && def.ab.length ? { featAb: def.ab[0] } : {}) } };
        sv.classLevels = { "戰士": 5 };
        resetAll(); r = deserialize(sv);
        const asiVals = Object.values(S.asi || {}).map(v => v && v.feat).filter(Boolean);
        const viaAsi = { values: asiVals, missingWarn: r.warn.some(w => w.includes(oldName) && w.includes("已不存在")) };
        out[oldName] = { viaHFeat, viaAsi };
      }
      return out;
    }, { stored: healthy, aliases: FEAT_ALIASES });
    for (const [oldName, newName] of Object.entries(FEAT_ALIASES)) {
      const r = featResults[oldName];
      assert.equal(r.viaHFeat.value, newName, `hFeat ${oldName} must alias to ${newName}`);
      assert.equal(r.viaHFeat.missingWarn, false, `hFeat ${oldName} must not warn 已不存在`);
      assert(r.viaAsi.values.includes(newName), `asi feat ${oldName} must alias to ${newName}, got ${JSON.stringify(r.viaAsi.values)}`);
      assert.equal(r.viaAsi.missingWarn, false, `asi feat ${oldName} must not warn 已不存在`);
    }

    // Legacy spelling still resolves before the nonrepeatable origin-duplication check.
    const legacyDuplicate = await page.evaluate(stored => {
      const sv = JSON.parse(JSON.stringify(stored));
      sv.spChoices = { ...(sv.spChoices || {}), hFeat: "\u7fe1\u7fe0\u7d50\u793e\u96db\u9ce5" };
      resetAll(); const r = deserialize(sv);
      return { ok: r.ok, bg: S.bg?.n, hFeat: S.spChoices.hFeat ?? null, warned: r.warn.some(w => w.includes("\u8207\u80cc\u666f\u91cd\u8907")) };
    }, healthy);
    assert.deepEqual(legacyDuplicate, { ok: true, bg: "\u7fe0\u7da0\u9592\u5ead\u7167\u8b77\u8005", hFeat: null, warned: true }, "legacy alias cannot bypass duplicate origin validation");

    /* ---------- Part C：治癒回寫只寫新名 ---------- */
    const resaved = await page.evaluate(stored => {
      const sv = JSON.parse(JSON.stringify(stored));
      sv.bg = "翡翠結社照護者";
      sv.spChoices = { ...(sv.spChoices || {}), hFeat: "鐵手套新手" };
      resetAll(); const r = deserialize(sv);
      if (!r.ok) return { ok: false };
      if (!saveCurrent(true)) return { ok: false };
      return { ok: true, raw: localStorage.getItem(SK.char(S.id)) || "" };
    }, healthy);
    assert.equal(resaved.ok, true, "old-name save must load and re-save");
    assert(resaved.raw.includes("翠綠閒庭照護者"), "re-saved record must carry the new bg name");
    assert(resaved.raw.includes("鐵腕教團新手"), "re-saved record must carry the new feat name");
    for (const oldName of [...Object.keys(BG_ALIASES), ...Object.keys(FEAT_ALIASES)])
      assert(!resaved.raw.includes(oldName), `re-saved record must not write back old name ${oldName}`);

    /* ---------- Part D：負對照——不存在的名字仍要警告 ---------- */
    const bogus = await page.evaluate(stored => {
      const sv = JSON.parse(JSON.stringify(stored));
      sv.bg = "不存在的背景甲乙丙";
      resetAll(); const r = deserialize(sv);
      return { bg: S.bg, missingWarn: r.warn.some(w => w.includes("已不存在")) };
    }, healthy);
    assert.equal(bogus.bg, null, "unknown bg must still resolve to null");
    assert.equal(bogus.missingWarn, true, "unknown bg must still warn 已不存在");

    assert.deepEqual(errors, [], "no page errors");
    console.log("qa-legacy-name-alias: PASS (bg 5 + feat 3 aliases, resave writes new names only, unknown names still rejected)");
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
