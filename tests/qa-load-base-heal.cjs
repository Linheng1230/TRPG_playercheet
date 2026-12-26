"use strict";
/*
 * 舊角色紀錄載入治癒（2026-12-26）：base 六大基礎屬性沒存好的舊紀錄，
 * 過去載入時被 deserialize 靜默填空，hpTotal() 回 null，跑團狀態頁誤判
 * 「尚未建立可使用的角色」。本 QA 守護修法：
 *  - 載入正規化：數字字串轉數字；無效值（空字串、非數字、NaN）一律歸 null，
 *    不讓 NaN／0 混進計算；base 非物件（含陣列形）視為缺失。
 *  - 偵測：已有職業但任一基礎屬性為空 -> baseIncomplete + 白話警告，
 *    跑團狀態頁改顯示「屬性資料不完整」專屬狀態（與「真的沒有角色」分開）。
 *  - 三條開啟路徑（角色庫 loadChar、開機自動恢復、雲端開啟）都經 deserialize。
 *    雲端開啟在 cloud-free/src/local-roster.ts 的 importCloudSaveToLocal 只把
 *    雲端 JSON 原樣寫入 localStorage，創角器之後一律經 loadChar／開機恢復
 *    走 deserialize，因此本檔以「原樣字串寫入 + loadChar」等價模擬該路徑。
 *  - 治癒：玩家在屬性步驟重新輸入並確認後，自動存檔把紀錄回寫成健康格式，
 *    跑團狀態恢復正常；健康紀錄不得被誤報。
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
    const dialogs = [];
    page.on("dialog", async d => { dialogs.push(d.message()); await d.accept(); });
    const url = process.env.QA_BASE ? process.env.QA_BASE + "/index.html" : pathToFileURL(path.join(__dirname, "..", "index.html")).href;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof deserialize === "function" && typeof loadChar === "function", { timeout: 30000 });
    await page.waitForTimeout(300);
    if (await page.locator("#firstVisitModal.open").count()) await page.locator("#firstVisitExpert").click();
    if (await page.locator("#rulesetModal.open").count()) await page.locator("#closeRuleset").click();

    /* ---------- 先用網站自己的寫入路徑產出一筆完成的角色存檔 ---------- */
    const healthy = await page.evaluate(() => {
      resetAll();
      S.ruleset = "2024";
      S.cls = CLASSES.find(c => c.n === "戰士");
      S.bg = BACKGROUNDS.find(b => b.n === "農夫");
      S.sp = SPECIES.find(x => x.n === "矮人");
      S.level = 5; S.classLevels = { "戰士": 5 }; S.method = "custom";
      ABILITIES.forEach(a => S.base[a.k] = 10);
      S.base.str = 16; S.base.dex = 13; S.base.con = 15; S.base.int = 10; S.base.wis = 12; S.base.cha = 8;
      S.bonusMode = "21"; S.bonus = { b2: "con", b1: "str", c1: "", c2: "", c3: "" };
      S.classConfirmed = true; S.bgConfirmed = true; S.spConfirmed = true; S.abilitiesConfirmed = true;
      document.getElementById("fName").value = "載入治癒測試";
      if (!saveCurrent(true)) return null;
      return JSON.parse(localStorage.getItem(SK.char(S.id)) || "null");
    });
    assert(healthy && healthy.base && ABILITIES_HEALTHY(healthy), "app-built healthy save must carry a complete base");
    function ABILITIES_HEALTHY(sv) { return ["str", "dex", "con", "int", "wis", "cha"].every(k => typeof sv.base[k] === "number" && Number.isFinite(sv.base[k])); }

    /* ---------- Part 1：deserialize 形狀矩陣 ---------- */
    const matrix = await page.evaluate(stored => {
      const clone = o => JSON.parse(JSON.stringify(o));
      const run = mutate => {
        const sv = clone(stored); mutate(sv);
        resetAll(); const r = deserialize(sv);
        return {
          ok: r.ok, incomplete: r.baseIncomplete,
          warned: r.warn.some(w => w.includes("屬性資料不完整")),
          base: { ...S.base }, hp: hpTotal(),
          anyNaN: Object.values(S.base).some(v => typeof v === "number" && Number.isNaN(v)),
        };
      };
      return {
        strings: run(sv => Object.keys(sv.base).forEach(k => sv.base[k] = String(sv.base[k]))),
        missing: run(sv => { delete sv.base; }),
        partialNull: run(sv => { sv.v = 11; sv.base.con = null; }),
        junk: run(sv => { sv.base.wis = "—"; sv.base.cha = ""; sv.base.dex = "abc"; }),
        arrayForm: run(sv => { sv.base = [16, 13, 15, 10, 12, 8]; }),
        healthy: run(() => {}),
      };
    }, healthy);
    // 數字字串：可自動救，靜默轉正、不警告、HP 算得出。
    assert.equal(matrix.strings.incomplete, false, "numeric-string base must normalize silently");
    assert(ABILITIES_HEALTHY({ base: matrix.strings.base }), "numeric-string base must become numbers");
    assert.equal(typeof matrix.strings.hp, "number");
    assert.equal(matrix.strings.warned, false);
    // 缺失／部分 null／壞值／陣列形：偵測命中 + 警告，不編造數值。
    for (const key of ["missing", "partialNull", "junk", "arrayForm"]) {
      assert.equal(matrix[key].incomplete, true, key + " must be flagged incomplete");
      assert.equal(matrix[key].warned, true, key + " must carry the plain-language warning");
      assert.equal(matrix[key].anyNaN, false, key + " must not leak NaN into S.base");
    }
    assert.equal(matrix.missing.base.con, null);
    assert.equal(matrix.partialNull.base.con, null);
    assert.equal(matrix.partialNull.base.str, 16, "present values must survive normalization");
    assert.equal(matrix.junk.base.wis, null, "junk string must become null, not NaN");
    assert.equal(matrix.junk.base.cha, null, "empty string must become null, not 0");
    assert.equal(matrix.arrayForm.base.str, null, "array-form base is treated as missing, never guessed by position");
    // 健康紀錄：不誤報。
    assert.equal(matrix.healthy.incomplete, false, "healthy save must not be flagged");
    assert.equal(matrix.healthy.warned, false);
    assert.equal(typeof matrix.healthy.hp, "number");

    /* ---------- Part 2：跑團狀態頁分流 ---------- */
    const playStates = await page.evaluate(stored => {
      const clone = o => JSON.parse(JSON.stringify(o));
      const text = () => document.querySelector("#playStatusBody").innerText;
      const broken = clone(stored); broken.base.con = null;
      resetAll(); deserialize(broken); go(11);
      const incompleteText = text();
      resetAll(); deserialize(clone(stored)); go(11);
      const healthyText = text();
      resetAll(); go(11);
      const emptyText = text();
      return { incompleteText, healthyText, emptyText };
    }, healthy);
    assert.match(playStates.incompleteText, /這位角色的屬性資料不完整/, "incomplete character must get the dedicated play-status state");
    assert.match(playStates.incompleteText, /前往屬性步驟/);
    assert.doesNotMatch(playStates.incompleteText, /尚未建立可使用的角色/, "incomplete character must not be told to re-do the roster open");
    assert.doesNotMatch(playStates.healthyText, /屬性資料不完整|尚未建立可使用的角色/, "healthy character must render play stats");
    assert.match(playStates.emptyText, /尚未建立可使用的角色/, "genuinely no character keeps the original empty state");

    /* ---------- Part 3：三條開啟路徑 ---------- */
    const brokenId = "qahealbroken01";
    const broken = JSON.parse(JSON.stringify(healthy));
    broken.v = 11; broken.id = brokenId; broken.base.con = null; broken.base.wis = "—";
    await page.evaluate(b => {
      localStorage.setItem(SK.char(b.id), JSON.stringify(b));
      setRoster([rosterEntry(b)]);
    }, broken);

    // 路徑 1：角色庫開啟（loadChar）-> 警告跳出、狀態正確。
    dialogs.length = 0;
    await page.evaluate(id => loadChar(id), brokenId);
    await page.waitForTimeout(600);
    assert(dialogs.some(m => m.includes("屬性資料不完整")), "roster open must surface the incomplete warning, got: " + JSON.stringify(dialogs));
    let state = await page.evaluate(() => { go(11); return { id: S.id, text: document.querySelector("#playStatusBody").innerText }; });
    assert.equal(state.id, brokenId);
    assert.match(state.text, /這位角色的屬性資料不完整/);

    // 路徑 2：開機自動恢復（SK.cur 指向壞紀錄後重載頁面）。
    await page.evaluate(id => localStorage.setItem(SK.cur, id), brokenId);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(id => typeof S !== "undefined" && S.id === id && !!S.cls, brokenId, { timeout: 30000 });
    state = await page.evaluate(() => { go(11); return document.querySelector("#playStatusBody").innerText; });
    assert.match(state, /這位角色的屬性資料不完整/, "boot-restored broken record must land in the incomplete state");

    // 路徑 3：雲端開啟（importCloudSaveToLocal 原樣寫入 + loadChar）。
    const cloudId = "qahealcloud001";
    const cloudRaw = JSON.stringify({ ...broken, id: cloudId });
    await page.evaluate(({ id, raw }) => {
      localStorage.setItem(SK.char(id), raw); // verbatim, exactly as the cloud import writes it
      const row = { id, name: "載入治癒測試", ruleset: "2024", cls: "戰士", sub: null, level: 5, ts: Date.now(), thumb: "" };
      setRoster([row, ...getRoster().filter(x => x.id !== id)]);
    }, { id: cloudId, raw: cloudRaw });
    dialogs.length = 0;
    await page.evaluate(id => loadChar(id), cloudId);
    await page.waitForTimeout(600);
    assert(dialogs.some(m => m.includes("屬性資料不完整")), "cloud-opened broken record must surface the incomplete warning");
    state = await page.evaluate(() => { go(11); return document.querySelector("#playStatusBody").innerText; });
    assert.match(state, /這位角色的屬性資料不完整/);

    /* ---------- Part 4：治癒（照玩家真的操作：屬性步驟重填 + 最終確認 + 自動存檔） ---------- */
    await page.evaluate(() => go(2));
    await page.waitForTimeout(250);
    const vals = { str: "16", dex: "13", con: "15", int: "10", wis: "12", cha: "8" };
    for (const k of Object.keys(vals)) {
      const inp = page.locator(`input[data-abn="${k}"]`);
      assert.equal(await inp.count(), 1, "ability input must exist for " + k);
      await inp.fill(vals[k]);
      await inp.dispatchEvent("change");
    }
    await page.waitForTimeout(200);
    assert.equal(await page.locator("#confirmAbilities").isDisabled(), false, "confirm must unlock once abilities are re-entered");
    await page.locator("#confirmAbilities").click();
    await page.waitForTimeout(1600); // autosave debounce is 900ms
    const healed = await page.evaluate(id => {
      const stored = JSON.parse(localStorage.getItem(SK.char(id)) || "null");
      resetAll(); const r = deserialize(JSON.parse(JSON.stringify(stored)));
      go(11);
      return { stored, incomplete: r.baseIncomplete, text: document.querySelector("#playStatusBody").innerText };
    }, cloudId);
    assert(healed.stored && ABILITIES_HEALTHY(healed.stored), "autosave must write the healed record back with a complete base");
    assert.equal(healed.incomplete, false, "healed record must no longer be flagged");
    assert.doesNotMatch(healed.text, /屬性資料不完整|尚未建立可使用的角色/, "play status must render after healing");

    assert.deepEqual(errors, [], "page errors: " + errors.join(" | "));
    console.log("qa-load-base-heal: PASS (shape matrix, play-status split, 3 open paths, UI heal)");
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
