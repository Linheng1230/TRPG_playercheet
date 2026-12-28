"use strict";
/*
 * 同步與屬性完整性修復批（2026-12-27 實機事故）：
 *  A. 屬性確認鎖定：按下「最終確認屬性值」後，六項基礎屬性與背景加值
 *     全面鎖定（欄位 disabled＋確認條明示已鎖定）；只能經「取消鎖定」
 *     （原生確認框，取消不生效、接受才解鎖）修改，改完再確認才回鎖定；
 *     重新載入後鎖定狀態還原。
 *  B. 角色庫雙份提示：本機角色與雲端角色同名＋同職業＋同等級＋同規則版
 *     但 ID 不同時，本機列出現白話提示與「開啟雲端版」按鈕（點擊走既有
 *     bridge.openCloud），且該列不顯示「匯入雲端」（避免把舊份再上傳）；
 *     無對應雲端份的本機角色維持原行為。不得自動刪除或合併任何存檔。
 */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const url = process.env.QA_BASE ? process.env.QA_BASE.replace(/\/?$/, "/") + "index.html"
  : pathToFileURL(path.join(__dirname, "..", "index.html")).href;

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.platform === "win32" ? { channel: "chrome" } : {}) });
  try {
    /* ---------------- A. 屬性確認鎖定 ---------------- */
    const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctxA.newPage();
    const errors = [];
    p.on("pageerror", e => errors.push(String(e)));
    await p.goto(url, { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => typeof deserialize === "function" && typeof loadChar === "function" && typeof go === "function", { timeout: 30000 });
    await p.waitForTimeout(300);
    if (await p.locator("#firstVisitModal.open").count()) await p.locator("#firstVisitExpert").click();
    if (await p.locator("#rulesetModal.open").count()) await p.locator("#closeRuleset").click();

    // 用網站自己的狀態路徑產出「值齊全但尚未確認屬性」的角色存檔。
    const charId = await p.evaluate(() => {
      resetAll();
      S.ruleset = "2024";
      S.cls = CLASSES.find(c => c.n === "戰士");
      S.bg = BACKGROUNDS.find(b => b.n === "農夫");
      S.sp = SPECIES.find(x => x.n === "矮人");
      S.level = 5; S.classLevels = { "戰士": 5 }; S.method = "custom";
      S.base = { str: 16, dex: 13, con: 15, int: 10, wis: 12, cha: 8 };
      S.bonusMode = "21"; S.bonus = { b2: "con", b1: "str", c1: "", c2: "", c3: "" };
      S.classConfirmed = true; S.bgConfirmed = true; S.spConfirmed = true; S.speciesChoicesConfirmed = true;
      S.abilitiesConfirmed = false;
      document.getElementById("fName").value = "屬性鎖定測試";
      if (!saveCurrent(true)) return null;
      return S.id;
    });
    assert(charId, "seed character must save");
    await p.evaluate(id => loadChar(id), charId);
    await p.evaluate(() => go(2));
    await p.waitForSelector("#confirmAbilities", { timeout: 15000 });
    assert.equal(await p.evaluate(() => S.abilitiesConfirmed), false, "seed must start unconfirmed");
    assert(await p.locator("#confirmAbilities").isEnabled(), "confirm button must be enabled once abilities are complete");
    assert(await p.locator('#abilityGrid input[data-abn="str"]').isEnabled(), "inputs start editable before confirmation");

    // 按下最終確認 -> 全面鎖定。
    await p.locator("#confirmAbilities").click();
    await p.waitForFunction(() => S.abilitiesConfirmed === true, { timeout: 10000 });
    const locked = await p.evaluate(() => ({
      flag: S.abilitiesConfirmed,
      serialized: serialize().abilitiesConfirmed,
      gridDisabled: [...document.querySelectorAll('#abilityGrid select[data-ab], #abilityGrid input[data-abn]')].every(el => el.disabled),
      gridCount: document.querySelectorAll('#abilityGrid select[data-ab], #abilityGrid input[data-abn]').length,
      bonusDisabled: [...document.querySelectorAll("[data-bk]")].every(el => el.disabled),
      methodDisabled: [...document.querySelectorAll("#methodTabs button")].every(el => el.disabled),
      barText: document.getElementById("abilityConfirmBar")?.textContent || "",
      unlockVisible: !!document.querySelector('#abilityConfirmBar [data-creator-unlock="abilities"]'),
    }));
    assert.equal(locked.serialized, true, "serialized Save must carry abilitiesConfirmed");
    assert(locked.gridCount >= 6 && locked.gridDisabled, "all six ability inputs must be disabled after confirmation");
    assert(locked.bonusDisabled, "background bonus selects must be disabled after confirmation");
    assert(locked.methodDisabled, "ability method tabs must be disabled after confirmation");
    assert(locked.barText.includes("已最終確認") && locked.barText.includes("鎖定") && locked.barText.includes("取消鎖定"),
      "confirm bar must state the lock in plain words: " + locked.barText);
    assert(locked.unlockVisible, "an explicit unlock action must be offered in the confirm bar");

    // 取消鎖定：對話框按取消 -> 維持鎖定。
    const unlockBtn = p.locator('#abilityConfirmBar [data-creator-unlock="abilities"]');
    p.once("dialog", d => d.dismiss());
    await unlockBtn.click();
    await p.waitForTimeout(200);
    assert.equal(await p.evaluate(() => S.abilitiesConfirmed), true, "dismissing the unlock dialog must keep the lock");
    assert(await p.locator('#abilityGrid input[data-abn="str"]').isDisabled(), "inputs stay disabled after cancelled unlock");

    // 取消鎖定：對話框接受 -> 可編輯；改值；再確認 -> 回鎖定。
    p.once("dialog", d => d.accept());
    await unlockBtn.click();
    await p.waitForFunction(() => S.abilitiesConfirmed === false, { timeout: 10000 });
    await p.waitForSelector("#confirmAbilities", { timeout: 10000 });
    assert(await p.locator('#abilityGrid input[data-abn="str"]').isEnabled(), "inputs must be editable after unlock");
    await p.locator('#abilityGrid input[data-abn="str"]').fill("17");
    await p.waitForFunction(() => S.base.str === 17, { timeout: 10000 });
    // Blur first: leaving the number input fires its change handler, which
    // re-renders the confirm bar; clicking before that settles would land on
    // the pre-render button node and lose the click.
    await p.locator('#abilityGrid input[data-abn="str"]').press("Tab");
    await p.waitForTimeout(300);
    await p.locator("#confirmAbilities").click();
    await p.waitForFunction(() => S.abilitiesConfirmed === true, { timeout: 10000 });
    assert(await p.locator('#abilityGrid input[data-abn="str"]').isDisabled(), "inputs must lock again after re-confirmation");

    // 重新載入後鎖定狀態還原（deserialize 路徑）。
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => typeof loadChar === "function", { timeout: 30000 });
    await p.waitForTimeout(300);
    await p.evaluate(id => { loadChar(id); go(2); }, charId);
    await p.waitForFunction(() => S.abilitiesConfirmed === true, { timeout: 10000 });
    assert(await p.locator('#abilityGrid input[data-abn="str"]').isDisabled(), "lock must survive a reload");
    assert.deepEqual(errors, [], "ability lock flow must not raise page errors");
    await ctxA.close();
    console.log("PASS A ability confirm lock: confirm locks all inputs, unlock is explicit, re-confirm and reload keep the lock");

    /* ---------------- B. 角色庫雙份提示 ---------------- */
    const ctxB = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const q = await ctxB.newPage();
    const errorsB = [];
    q.on("pageerror", e => errorsB.push(String(e)));
    await q.goto(url, { waitUntil: "domcontentloaded" });
    await q.waitForFunction(() => typeof renderRoster === "function" && typeof openRoster === "function", { timeout: 30000 });
    await q.waitForTimeout(300);
    if (await q.locator("#firstVisitModal.open").count()) await q.locator("#firstVisitExpert").click();
    if (await q.locator("#rulesetModal.open").count()) await q.locator("#closeRuleset").click();

    await q.evaluate(() => {
      const now = Date.now();
      const mkSave = (id, name, cls, level) => JSON.stringify({
        v: 10, ruleset: "2024", id, level, ts: now, meta: { name }, cls,
        base: { str: 15, dex: 13, con: 14, int: 10, wis: 12, cha: 8 }, abilitiesConfirmed: true,
      });
      localStorage.setItem("dnd5r:char:cLocalTwinQA", mkSave("cLocalTwinQA", "雙份測試員", "德魯伊", 5));
      localStorage.setItem("dnd5r:char:cLocalSoloQA", mkSave("cLocalSoloQA", "單獨測試員", "戰士", 3));
      localStorage.setItem("dnd5r:roster", JSON.stringify([
        { id: "cLocalTwinQA", name: "雙份測試員", ruleset: "2024", dlcId: "", cls: "德魯伊", sub: null, level: 5, ts: now, thumb: "" },
        { id: "cLocalSoloQA", name: "單獨測試員", ruleset: "2024", dlcId: "", cls: "戰士", sub: null, level: 3, ts: now, thumb: "" },
      ]));
      window.__qaCloudOpened = [];
      window.__dnd5rCloudRosterBridge = {
        version: 1,
        getSnapshot: () => ({
          authenticated: true, busy: false,
          rows: [
            { recordId: "recTwin", characterId: "cCloudTwinQA", revision: 3, displayName: "雙份測試員", updatedAt: now, cls: "德魯伊", level: 5, ruleset: "2024" },
            { recordId: "recOther", characterId: "cCloudOtherQA", revision: 1, displayName: "雲端路人", updatedAt: now, cls: "法師", level: 2, ruleset: "2024" },
          ],
          importCandidateIds: ["cLocalTwinQA", "cLocalSoloQA"],
        }),
        refresh: () => {},
        openCloud: async rec => { window.__qaCloudOpened.push(rec); return { ok: true }; },
        importOne: async () => ({ ok: false, message: "不應被呼叫" }),
        downloadCloud: async () => ({ ok: true }),
        deleteCloud: async () => ({ ok: true }),
      };
      openRoster();
    });
    await q.waitForSelector(".roster-row", { timeout: 15000 });
    const rows = await q.evaluate(() => [...document.querySelectorAll(".roster-row")].map(r => ({
      text: r.textContent || "",
      dupHint: r.querySelector(".dup-hint")?.textContent || "",
      dupTag: !!r.querySelector(".dup-tag"),
      cloudOpen: r.querySelector("[data-cloud-open]")?.getAttribute("data-cloud-open") || null,
      cloudOpenLabel: r.querySelector("[data-cloud-open]")?.textContent || "",
      hasImport: !!r.querySelector("[data-import]"),
    })));
    const twin = rows.find(r => r.text.includes("雙份測試員") && r.text.includes("僅本機"));
    assert(twin, "local twin row must render: " + JSON.stringify(rows));
    assert(twin.dupHint.includes("雲端上也有一位相同名稱、職業與等級的角色") && twin.dupHint.includes("開啟雲端那份"),
      "twin row must carry the plain-language duplicate hint: " + twin.dupHint);
    assert(twin.dupTag, "twin row must carry the duplicate tag");
    assert.equal(twin.cloudOpen, "recTwin", "twin row must offer opening the matching cloud record");
    assert(twin.cloudOpenLabel.includes("開啟雲端版"), "cloud-open action must be labelled in plain words");
    assert.equal(twin.hasImport, false, "twin row must not offer uploading the stale local copy");
    const solo = rows.find(r => r.text.includes("單獨測試員"));
    assert(solo && !solo.dupHint && solo.hasImport, "a local character without a cloud twin keeps the normal import action");
    const cloudOnly = rows.find(r => r.text.includes("雲端路人"));
    assert(cloudOnly && cloudOnly.cloudOpen === "recOther", "unrelated cloud-only rows keep rendering as before");

    await q.locator('button[data-cloud-open="recTwin"]:has-text("開啟雲端版")').click();
    await q.waitForFunction(() => window.__qaCloudOpened.length === 1, { timeout: 10000 });
    assert.deepEqual(await q.evaluate(() => window.__qaCloudOpened), ["recTwin"], "the button must open the cloud twin through the bridge");
    assert.deepEqual(errorsB, [], "roster duplicate flow must not raise page errors");
    await ctxB.close();
    console.log("PASS B roster duplicate hint: same name/class/level/ruleset under another ID is flagged and opens the cloud copy");
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
