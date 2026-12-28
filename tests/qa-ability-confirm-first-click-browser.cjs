"use strict";
/*
 * 屬性數字欄 blur 重繪吃掉「最終確認屬性值」第一次點擊（2026-12-28 修復）：
 * 數字欄（自訂屬性 input[data-abn]）的 change 在 blur 時觸發
 * apply(true) -> renderAbilities() + update()；update() 內的
 * renderAbilityConfirm() 原本無條件 innerHTML 重建確認條，把使用者
 * 正在點的 #confirmAbilities 節點在 mousedown/mouseup 之間換掉，
 * click 事件落到共同祖先、第一次點擊被吃掉（必須點第二次）。
 * 修復：renderAbilityConfirm() 以（已確認|未確認）x（已填妥|未填妥）
 * 簽章守衛，內容未變就不重建節點。
 * 本 QA 走真人路徑：鍵盤改數字欄的值 -> 不離開欄位、直接點最終確認，
 * 斷言「只點一次」即確認生效並鎖定；並覆蓋解鎖後再編輯再確認、
 * 超限值 clamp 後直接確認、清空欄位時按鈕正確停用。
 */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const url = process.env.QA_BASE ? process.env.QA_BASE.replace(/\/?$/, "/") + "index.html"
  : pathToFileURL(path.join(__dirname, "..", "index.html")).href;

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", e => errors.push(String(e)));
    await p.goto(url, { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => typeof deserialize === "function" && typeof loadChar === "function" && typeof go === "function", { timeout: 30000 });
    await p.waitForTimeout(300);
    if (await p.locator("#firstVisitModal.open").count()) await p.locator("#firstVisitExpert").click();
    if (await p.locator("#rulesetModal.open").count()) await p.locator("#closeRuleset").click();

    // 值齊全但尚未確認屬性的角色（自訂屬性 = 數字欄路徑）。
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
      document.getElementById("fName").value = "屬性一次確認測試";
      if (!saveCurrent(true)) return null;
      return S.id;
    });
    assert(charId, "seed character must save");
    await p.evaluate(id => loadChar(id), charId);
    await p.evaluate(() => go(2));
    await p.waitForSelector("#confirmAbilities", { timeout: 15000 });
    assert.equal(await p.evaluate(() => S.abilitiesConfirmed), false, "seed must start unconfirmed");
    assert(await p.locator("#confirmAbilities").isEnabled(), "confirm button must be enabled once abilities are complete");

    /* ---- 情境 1：改數字欄後直接點最終確認，只點一次即生效＋鎖定 ---- */
    const strInput = p.locator('#abilityGrid input[data-abn="str"]');
    await strInput.click();
    await strInput.press("Control+a");
    await strInput.pressSequentially("17", { delay: 30 });
    await p.waitForFunction(() => S.base.str === 17, { timeout: 10000 });
    // 不 blur、不按 Tab：欄位仍聚焦且 change 未觸發，直接點確認鈕。
    await p.locator("#confirmAbilities").click();
    await p.waitForFunction(() => S.abilitiesConfirmed === true, { timeout: 10000 })
      .catch(() => assert.fail("first click on 最終確認屬性值 after editing a number input must confirm immediately (click was eaten)"));
    assert.equal(await p.evaluate(() => serialize().abilitiesConfirmed), true, "serialized Save must carry abilitiesConfirmed after one click");
    assert(await p.locator('#abilityGrid input[data-abn="str"]').isDisabled(), "inputs must lock right after the single click");
    console.log("PASS scenario 1: edit number input then one direct click confirms and locks");

    /* ---- 情境 2：解鎖 -> 改另一欄（超限值 clamp）-> 直接點一次再確認 ---- */
    const unlockBtn = p.locator('#abilityConfirmBar [data-creator-unlock="abilities"]');
    assert(await unlockBtn.count(), "unlock action must be offered while locked");
    p.once("dialog", d => d.accept());
    await unlockBtn.click();
    await p.waitForFunction(() => S.abilitiesConfirmed === false, { timeout: 10000 });
    await p.waitForSelector("#confirmAbilities", { timeout: 10000 });
    const chaInput = p.locator('#abilityGrid input[data-abn="cha"]');
    await chaInput.click();
    await chaInput.press("Control+a");
    await chaInput.pressSequentially("25", { delay: 30 });
    await p.waitForFunction(() => S.base.cha === 20, { timeout: 10000 }); // 25 clamp 為 20
    await p.locator("#confirmAbilities").click();
    await p.waitForFunction(() => S.abilitiesConfirmed === true, { timeout: 10000 })
      .catch(() => assert.fail("re-confirm after unlock+edit must also take effect on the first click"));
    assert(await p.locator('#abilityGrid input[data-abn="cha"]').isDisabled(), "inputs must lock again after re-confirmation");
    console.log("PASS scenario 2: unlock, edit (clamped), one direct click re-confirms and locks");

    /* ---- 情境 3：清空一欄 -> 未填妥，按鈕停用（簽章變化仍正確重建） ---- */
    p.once("dialog", d => d.accept());
    await p.locator('#abilityConfirmBar [data-creator-unlock="abilities"]').click();
    await p.waitForFunction(() => S.abilitiesConfirmed === false, { timeout: 10000 });
    await p.waitForSelector("#confirmAbilities", { timeout: 10000 });
    const wisInput = p.locator('#abilityGrid input[data-abn="wis"]');
    await wisInput.click();
    await wisInput.press("Control+a");
    await wisInput.press("Backspace");
    await p.waitForFunction(() => S.base.wis === null, { timeout: 10000 });
    assert(await p.locator("#confirmAbilities").isDisabled(), "confirm button must disable while a value is missing");
    await wisInput.pressSequentially("12", { delay: 30 });
    await p.waitForFunction(() => S.base.wis === 12, { timeout: 10000 });
    assert(await p.locator("#confirmAbilities").isEnabled(), "confirm button must re-enable once values are complete again");
    await p.locator("#confirmAbilities").click();
    await p.waitForFunction(() => S.abilitiesConfirmed === true, { timeout: 10000 })
      .catch(() => assert.fail("confirm after refilling the cleared input must take effect on the first click"));
    console.log("PASS scenario 3: cleared input disables the button, refill re-enables, one click confirms");

    assert.deepEqual(errors, [], "ability first-click flow must not raise page errors");
    await ctx.close();
    console.log("PASS ability confirm first click: blur re-render no longer eats the click on 最終確認屬性值");
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
