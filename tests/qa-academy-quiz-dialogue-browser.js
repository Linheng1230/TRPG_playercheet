"use strict";
/* Real-player UI regression for 30's humorous quiz. Keeps 20's option IDs and real Creator separate. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = (process.env.QA_BASE || "http://127.0.0.1:18766/").replace(/\/?$/, "/");
(async () => {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  try {
    for (const width of [320, 390, 480, 1440]) {
      const ctx = await browser.newContext({ viewport: { width, height: width <= 480 ? 640 : 900 } });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(base + "academy.html", { waitUntil: "networkidle" });
      const questions = await page.evaluate(() => ZIZI_CLASS_FIT_5R.questions());
      assert.equal(questions.length, 10);
      const chosen = {}; const artSeen=new Set();
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const heading = page.locator(".academy-panel h3");
        assert.equal(await heading.count(), 1, "one question heading");
        const headingText = await heading.innerText();
        assert.notEqual(headingText, q.prompt, "fun question text must replace flat prompt");
        assert(headingText.length >= 12, "shortest mobile heading is still readable");
        assert((await page.locator(".academy-caption").allTextContents()).some(s => s.includes("原題意：" + q.prompt)));
        const art=page.locator(".academy-question-art");
        await art.evaluate(async img=>{await img.decode();if(!img.naturalWidth)throw Error("question art not decoded")});
        artSeen.add(await art.getAttribute("src"));
        assert((await art.getAttribute("src")).includes("academy-watercolor-art/"),"new art must be used by real quiz");
        if(width<=480){const b=await page.locator(".academy-choice").first().boundingBox();assert(b&&b.y>=0&&b.y+b.height<=640,"first answer must be fully visible before scroll: "+width+" Q"+(i+1)+" "+JSON.stringify(b));}
        assert(await page.locator(".academy-choice-list").evaluate(e=>e.scrollWidth<=e.clientWidth+2),"choice grid overflow");
        const choices = page.locator(".academy-choice-list .academy-choice");
        const hint = page.locator("#academyQuizAnswerHint");
        const next = page.locator(".academy-nav button").last();
        assert.equal(await choices.count(), 4, "exactly four options at Q" + (i + 1));
        assert.equal(await hint.getAttribute("role"), "status");
        assert.equal(await hint.getAttribute("aria-live"), "polite");
        assert.equal(await next.getAttribute("aria-describedby"), "academyQuizAnswerHint");
        assert.match(await hint.innerText(), /請先選一個答案/);
        assert.equal(await next.isDisabled(), true);
        for (let j = 0; j < 4; j++) {
          const option = choices.nth(j);
          assert.match(await option.innerText(), new RegExp("^" + "ABCD"[j] + "．"));
          assert.equal(await option.locator(".academy-quiz-meaning").innerText(), "玩法偏好：" + q.options[j].text);
          assert.equal(await option.locator(".academy-quiz-meaning").isVisible(), true, "meaning visible without hover");
          const box = await option.boundingBox();
          assert(box && box.height >= 44, "touch target height under 44px");
        }
        const pick = i % 4;
        chosen[q.id] = "ABCD"[pick];
        if (i === 0) {
          await choices.nth(pick).focus();
          await choices.nth(pick).press("Enter");
          assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-pressed")), "true", "keyboard focus remains on chosen answer");
        } else await choices.nth(pick).click();
        assert.equal(await choices.nth(pick).getAttribute("aria-pressed"), "true");
        assert.match(await hint.innerText(), new RegExp("已選擇 " + "ABCD"[pick]));
        assert.equal(await next.isEnabled(), true);
        await next.click();
        if (i === 4) {
          await page.reload({ waitUntil: "networkidle" });
          assert.match(await page.locator(".academy-progress").innerText(), /6\s*\/\s*10/);
        }
      }
      assert.equal(artSeen.size,10);
      await page.getByRole("button",{name:"返回測驗，修改答案"}).click();
      assert.match(await page.locator("#academyQuizAnswerHint").innerText(),/已選擇 B.*查看三種職業推薦/);
      assert.equal(await page.locator(".academy-nav button").last().isEnabled(),true);
      await page.locator(".academy-nav button").last().click();
      assert.equal(await page.locator(".academy-rank-art").count(),3);
      await page.locator(".academy-rank-art").evaluateAll(async imgs=>{await Promise.all(imgs.map(i=>i.decode()))});
      const expected = await page.evaluate(answers => ZIZI_CLASS_FIT_5R.evaluate(answers, DND5RAcademyCatalog2024), chosen);
      assert.equal(expected.status, "READY");
      const visibleNames = await page.locator("#academyResult1 h3,#academyResult2 h3,#academyResult3 h3").allTextContents();
      const displayNames=await page.evaluate(refs=>refs.map(ref=>ZIZI_5R_PROJECT_NAME("classes",ref)),expected.recommendations.map(r=>r.classRef));
      assert.deepEqual(visibleNames,displayNames,"UI uses canonical display names while classRef stays unchanged");
      assert.equal(new Set(visibleNames).size, 3);
      const icons=page.locator(".academy-result-card .academy-class-art");
      assert.equal(await icons.count(),3);
      await icons.evaluateAll(async imgs=>{await Promise.all(imgs.map(async img=>{await img.decode();if(!img.naturalWidth)throw Error("class art not decoded")}))});
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert(overflow <= 2, "horizontal overflow " + overflow + " at " + width);
      assert.deepEqual(errors, [], "browser page errors");
      results.push({ width, promptCount: 10, options: 40, resultCount: 3, overflow, pageErrors: 0 });
      await ctx.close();
    }
    console.log("PASS ACADEMY_QUIZ_DIALOGUE_BROWSER " + JSON.stringify(results));
  } finally {
    await browser.close();
  }
})().catch(e => { console.error("FAIL ACADEMY_QUIZ_DIALOGUE_BROWSER", e.stack); process.exit(1); });
