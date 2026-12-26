"use strict";
/*
 * 戰役與跑團桌版面／入口 QA（2026-12-26 使用者實測回報）：
 *  - 缺陷 1：cloud-vault 跑團桌在電腦寬螢幕被 1020px 容器擠成窄欄，
 *    中欄角卡「六大能力」被壓成直條。改版後容器 max-width 1600px、
 *    三欄重配（中欄 min 460px）、<=1320px 改兩欄、<=900px 能力格改 3 欄。
 *  - 缺陷 2：「戰役與跑團桌」入口只藏在登入後帳號對話框；創角頁 header
 *    與首頁（topbar + 冒險工具卡片）新增直達入口（名稱與目的地斷言）。
 * 瀏覽器部分以「出貨 CSS（cloud-vault/assets 內含 dm-table-layout 的
 * stylesheet）+ 與 main.tsx／dm-character-sheet.tsx 同構的 DOM」實測
 * computed 版面，不需 Convex 登入；本支自帶暫時伺服器（隨機埠）。
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

/* ---------- static: source + shipped bundle + entries ---------- */
const css = read("cloud-free/src/style.css");
assert(css.includes("main{max-width:1600px"), "vault main container must widen to 1600px");
assert(css.includes("minmax(250px,320px) minmax(460px,1fr) minmax(300px,380px)"),
  "dm-table-layout columns must guarantee the sheet column >=460px");
assert(css.includes("@media(max-width:1320px)"), "two-column fallback must start at 1320px");
assert(css.includes("@media(max-width:900px){.dm-ability-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}"),
  "ability grid must drop to 3 columns at <=900px");

const bundleCss = fs.readdirSync(path.join(root, "cloud-vault", "assets"))
  .filter((f) => f.endsWith(".css"))
  .map((f) => ({ file: f, text: read(path.join("cloud-vault", "assets", f)) }));
const shipped = bundleCss.find((x) => x.text.includes(".dm-table-layout"));
assert(shipped, "shipped cloud-vault CSS with dm-table-layout not found (rebuild cloud-vault)");
assert(shipped.text.includes("max-width:1600px"), "shipped CSS still caps main at the old width (rebuild cloud-vault)");
assert(shipped.text.includes("minmax(250px,320px)"), "shipped CSS missing the new table columns (rebuild cloud-vault)");

/* Player-facing copy ruling (2026-12-26): no internal info in the UI.
 * Active build outputs (manifest files minus retained historical assets)
 * must not carry backend names, revision numbers, quota/byte figures or
 * mechanism explanations; the near-full warning is one plain sentence. */
{
  const manifest = JSON.parse(read("cloud-vault/build-manifest.json"));
  assert(manifest.creatorSync === true, "rebuilt vault lost creatorSync:true (google-p0 build flag missing?)");
  const names = (list) => (list || []).map((a) => (typeof a === "string" ? a : a.path || a.file || a.name || ""));
  const retained = new Set(names(manifest.retainedAssets));
  const activeFiles = names(manifest.files).filter((rel) => !retained.has(rel));
  const activeJs = activeFiles.filter((rel) => rel.endsWith(".js")).map((rel) => read(path.join("cloud-vault", rel))).join("\n");
  for (const banned of ["雲端用量（此帳號）", "Convex Free 資料庫上限", "角色清單只有一份", "雲端修訂", "僅供 GM 查看", "不會自動升級付費方案", "更新時間待新版後端", "免費 Convex 專案"])
    assert(!activeJs.includes(banned), `internal copy still in active bundle: ${banned}`);
  assert(activeJs.includes("雲端空間快滿了"), "plain-language near-full storage warning missing from active bundle");
  assert(activeJs.includes("已同步至最新版本"), "plain DM sync status missing from active bundle");
  const entryCss = activeFiles.filter((rel) => /creator-entry-.*\.css$/.test(rel));
  assert(entryCss.length === 1 && !read(path.join("cloud-vault", entryCss[0])).includes(".sync-usage"), "orphan .sync-usage style survived in creator CSS");
  assert(!read("index.html").includes("v12 獨立房規存檔"), "creator mode label still exposes the internal save version");
}

const creator = read("index.html");
assert(creator.includes('<a class="hdr-nav-link" href="./cloud-vault/">戰役與跑團桌</a>'),
  "creator header must carry a direct 戰役與跑團桌 entry next to 角色庫");
const home = read("home.html");
assert(home.includes('<a class="wcs-home-toplink" href="./cloud-vault/">戰役與跑團桌</a>'),
  "home topbar must carry a direct 戰役與跑團桌 entry");
assert(home.includes('data-route="campaigns"') && home.includes('<span class="wcs-entry-title">戰役與跑團桌</span>'),
  "home tool grid must carry the 戰役與跑團桌 card");

/* ---------- harness mirroring main.tsx + dm-character-sheet.tsx ---------- */
const rosterRow = (name, cls, lv, hp, ac, dc, pp, rev, when) => `
  <div class="item dm-roster-row"><span><strong>${name}</strong>・${cls} Lv${lv}・HP ${hp}<br/>AC ${ac}・DC ${dc}・被動察覺 ${pp}<br/><small>2024・最後更新 ${when}</small></span>
  <div class="actions"><button type="button">查看同步角色卡</button><button type="button">新分頁</button></div></div>`;
const stat = (label, value) => `<div class="dm-stat"><span>${label}</span><strong>${value}</strong></div>`;
const ability = (label, value) => `<div class="dm-ability"><span>${label}</span><strong>${value}</strong><small>基本值</small></div>`;
const harness = `<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="./cloud-vault/assets/${shipped.file}"></head><body>
<header class="topbar"><span class="eyebrow">D&D 5R｜雲端卷宗</span></header>
<main>
 <section class="panel"><h2>戰役</h2>
  <div class="inner-panel" id="dm-campaign-panel">
   <div class="dm-roster-head"><div><h4>DM 團員角色（雲端同步・唯讀）</h4>
   <p>直接讀取玩家主動分享到這個戰役的最新雲端角色卡。玩家更新雲端存檔後，角色卡會依修訂版號重新讀取；分享撤銷即停止顯示。不會複製或改寫 GM 的角色資料。</p></div></div>
   <div class="dm-table-layout">
    <section class="dm-table-team" id="dm-table-team" aria-label="團隊">
      ${rosterRow("伊格尼爾", "野蠻人", 3, "38/38", 17, "—", 15, 2, "12/24 14:38")}
      ${rosterRow("絲迪雅", "法師", 2, "14/14", 11, 15, 15, 1, "12/24 14:49")}
      ${rosterRow("緹娜雅", "邪術師", 4, "25/25", 12, 14, 14, 1, "12/24 16:07")}
    </section>
    <section class="dm-table-sheet" id="dm-table-sheet" aria-label="角色卡">
      <p class="hint" role="status">已同步至最新版本；玩家更新後會自動重新讀取。</p>
      <article class="dm-sheet" aria-label="DM 唯讀角色卡：絲迪雅">
        <div class="dm-sheet-head"><div>
          <p class="dm-sheet-eyebrow">DM 唯讀角色卡 · 2024 規則</p>
          <h4 class="dm-sheet-name">絲迪雅</h4>
          <p class="dm-sheet-subtitle">法師 2 級</p>
          <p class="dm-sheet-meta">精靈 · 賢者 · 混沌善良</p>
          <p class="dm-sheet-meta">玩家：繪琉</p>
        </div></div>
        <div class="dm-stat-grid">${stat("當前 HP", 14)}${stat("最大 HP", 14)}${stat("臨時 HP", 0)}${stat("等級", 2)}</div>
        <section class="dm-sheet-section"><h5>六大能力</h5>
          <p class="dm-sheet-muted">以下是玩家存檔的基本能力值。背景、專長等調整後的最終值與 AC 請以玩家原角色卡為準，避免錯算。</p>
          <div class="dm-ability-grid">${ability("力量", 9)}${ability("敏捷", 12)}${ability("體質", 12)}${ability("智力", 18)}${ability("感知", 16)}${ability("魅力", 13)}</div>
        </section>
        <section class="dm-sheet-section"><h5>熟練技能與專精</h5><ul class="dm-chip-list"><li>調查</li><li>醫藥</li></ul></section>
      </article>
    </section>
    <section class="dm-table-side" id="dm-table-chat" aria-label="聊天、骰子與戰利品">
      <div class="campaign-table">
        <section class="campaign-table-chat"><h5>聊天與擲骰</h5>
          <div class="campaign-table-log">
            <article class="campaign-table-msg"><header><strong>GM</strong><span class="vis-badge">公開</span><time>12/24 14:35</time></header><p>1d4（4）＝ <strong>4</strong></p></article>
            <article class="campaign-table-msg"><header><strong>GM</strong><span class="vis-badge">公開</span><time>12/24 14:35</time></header><p>1d12（5）＝ <strong>5</strong></p></article>
          </div>
          <div class="campaign-table-vis"><button type="button" class="vis-on">公開</button><button type="button">私密</button><button type="button">秘密</button><small>全團都看得到；聊天與擲骰共用這個範圍，每則都會標示，不會混在一起。</small></div>
          <form class="campaign-table-send"><input placeholder="輸入訊息…"/><button type="submit">送出</button></form>
          <button type="button" class="campaign-table-dice-toggle">擲骰</button>
        </section>
        <section class="campaign-table-loot"><h5>團隊戰利品</h5>
          <p class="empty">尚未登記戰利品。在下方新增後分配給團員。</p>
          <form class="campaign-table-send"><input placeholder="新增戰利品名稱"/><input placeholder="備註（可空）"/><button type="submit">新增</button></form>
          <p class="hint">分配只記錄歸屬，不會自動改寫角色背包；領到的玩家請自行登記入庫。</p>
        </section>
      </div>
    </section>
   </div>
   <nav class="dm-table-mobile-nav" aria-label="跑團桌導覽">
     <button type="button">團隊</button><button type="button">角色卡</button><button type="button">聊天／骰子</button>
   </nav>
  </div>
 </section>
</main></body></html>`;

const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || "/").split("?")[0]);
  if (url === "/__qa_vault_layout.html") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(harness); return; }
  const file = path.resolve(root, "." + url);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end("nf"); return; }
  res.writeHead(200, { "Content-Type": (MIME[path.extname(file)] || "application/octet-stream") + "; charset=utf-8", "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(res);
});

async function measure(page, width, height) {
  await page.setViewportSize({ width, height });
  await page.goto(base + "/__qa_vault_layout.html", { waitUntil: "networkidle" });
  return page.evaluate(() => {
    const rect = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { w: r.width, x: r.x, y: r.y }; };
    const ability = document.querySelector(".dm-ability").getBoundingClientRect();
    return {
      main: rect("main").w,
      team: rect(".dm-table-team"), sheet: rect(".dm-table-sheet"), side: rect(".dm-table-side"),
      abilityW: ability.width,
      abilityCols: getComputedStyle(document.querySelector(".dm-ability-grid")).gridTemplateColumns.split(" ").filter(Boolean).length,
      navDisplay: getComputedStyle(document.querySelector(".dm-table-mobile-nav")).display,
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
}

let base;
server.listen(0, "127.0.0.1", async () => {
  base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));

    const wide = await measure(page, 2560, 1440);
    assert(Math.abs(wide.main - 1600) <= 1, `2560: main must expand to 1600px, got ${wide.main}`);
    assert(Math.abs(wide.team.y - wide.sheet.y) <= 2 && Math.abs(wide.sheet.y - wide.side.y) <= 2,
      "2560: three columns must share one row");
    assert(wide.sheet.w >= 700, `2560: sheet column must be >=700px, got ${wide.sheet.w}`);
    assert(wide.abilityW >= 60, `2560: ability cell must be >=60px, got ${wide.abilityW}`);
    assert.equal(wide.abilityCols, 6, "2560: ability grid stays 6 columns");
    assert.equal(wide.navDisplay, "none", "2560: mobile nav hidden");
    assert(wide.overflow <= 0, `2560: horizontal overflow ${wide.overflow}`);

    const desk = await measure(page, 1440, 900);
    assert(Math.abs(desk.main - 1440) <= 1, `1440: main must use the full viewport width, got ${desk.main}`);
    assert(Math.abs(desk.team.y - desk.sheet.y) <= 2 && Math.abs(desk.sheet.y - desk.side.y) <= 2,
      "1440: three columns must share one row");
    assert(desk.sheet.w >= 560, `1440: sheet column must be >=560px, got ${desk.sheet.w}`);
    assert(desk.abilityW >= 60, `1440: ability cell must be >=60px, got ${desk.abilityW}`);
    assert(desk.overflow <= 0, `1440: horizontal overflow ${desk.overflow}`);

    const mob = await measure(page, 390, 844);
    assert(Math.abs(mob.team.w - mob.sheet.w) <= 2 && Math.abs(mob.sheet.w - mob.side.w) <= 2,
      "390: layout must stack into one column");
    assert(mob.sheet.y > mob.team.y && mob.side.y > mob.sheet.y, "390: sections must stack vertically");
    assert.equal(mob.abilityCols, 3, "390: ability grid must be 3 columns");
    assert(mob.abilityW >= 60, `390: ability cell must be >=60px, got ${mob.abilityW}`);
    assert.equal(mob.navDisplay, "flex", "390: mobile bottom nav must show");
    assert(mob.overflow <= 0, `390: horizontal overflow ${mob.overflow}`);

    assert.deepEqual(errors, [], "page errors: " + errors.join(" | "));
    console.log(`PASS qa-vault-table-layout-browser: 2560 main=${wide.main} sheet=${Math.round(wide.sheet.w)} ability=${Math.round(wide.abilityW)} | 1440 main=${desk.main} sheet=${Math.round(desk.sheet.w)} ability=${Math.round(desk.abilityW)} | 390 stacked ability=${Math.round(mob.abilityW)} nav=${mob.navDisplay}`);
  } catch (e) {
    console.error("FAIL qa-vault-table-layout-browser:", e.message);
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
