"use strict";
/*
 * Release-gate chain（部署閘門串接）
 *
 * 背景：GitHub App 無 Workflows 權限，含 .github/workflows/pages.yml 的上傳
 * 會回 403，因此新 QA 無法直接加進 pages.yml 步驟。替代守護：由既有閘門
 * 已執行的測試串接呼叫本檔清單，CI 部署閘門實際會跑到它們，任一失敗即
 * 擋下部署（子行程非零退出 -> 本檔 throw -> 宿主測試失敗）。
 *
 * 掛載點（擇優合併、不共存兩套；清單只維護在這裡）：
 *  - node 組：tests/qa-shop-market.js 結尾（閘門早期、純 Node 步驟）
 *  - browser 組：tests/qa-pages-artifact-race.cjs 結尾（閘門已備妥
 *    Playwright 與 127.0.0.1:18766 伺服器、且在 Prepare artifact 之前）
 *
 * 新增 QA 時：先在本機以相同環境跑綠，再加進對應組清單。
 * 若日後取得 Workflows 權限把清單搬進 pages.yml，應同時移除掛載點，
 * 不留兩套平行守護。
 *
 * 本機手動執行：node tests/qa-release-gate-chain.cjs [node|browser|all]
 * browser 組需要先起伺服器（預設 http://127.0.0.1:18766，可用 QA_BASE 覆寫）。
 */
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const GROUPS = {
  // 純 Node、無瀏覽器/伺服器需求（2026-12-20/21 各批新增 QA）
  // 注意：宿主 qa-shop-market 在 pages.yml 位於 Playwright 安裝步驟之前，
  // 本組任何一支 require("playwright") 都會讓 CI 部署在安裝前就失敗
  // （2026-12-21 run 50812374592）。需瀏覽器者一律放 browser 組。
  node: [
    "qa-spell-material-5r.js", // DND-MATERIAL：施法材料扣料/商店/背包連動
    "qa-campaign-table-5r.js", // DND-TABLE：跑團桌可見性/聊天/戰利品
    "qa-compendium-zh-sections.cjs", // 5RTOOL：圖鑑繁中段落正規化
    "qa-craft-mass-catalog.cjs", // DND-CRAFT：製作配方大量目錄
    "qa-feat-expansion-integration.cjs", // DND-FEATS：60 專長整合
    "qa-feat-expansion-catalog-data.mjs", // DND-FEATS：60 專長目錄/待核 0
  ],
  // 需要 Playwright + 本機伺服器（QA_BASE/QA_URL 由本檔統一注入）
  browser: [
    "qa-house-wow-mode-isolation.cjs", // WOW-DND：模式隔離
    "qa-srd-recipe-reference.cjs", // DND-CRAFT：SRD 配方端到端
    "qa-play-bonus-source-20261220.cjs", // DND-CREATOR：加值來源拆解
    "qa-creator-critical-path-20261220.cjs", // DND-CREATOR：創角關鍵路徑
    "qa-play-5r-mobile-quick.cjs", // DND-CREATOR：短手機跑團快速操作
    "qa-feat-expansion-browser.cjs", // DND-FEATS：專長瀏覽器流程
    "qa-mobile-run-p0.cjs", // 跑團手機首屏：HUD/狀態列可見、sticky、44px 觸控
  ],
};

function runGroup(group) {
  const files = GROUPS[group];
  if (!files) throw new Error(`unknown gate chain group: ${group}`);
  const base = (process.env.QA_BASE || "http://127.0.0.1:18766").replace(/\/$/, "");
  const env = {
    ...process.env,
    QA_BASE: `${base}/`,
    QA_URL: `${base}/index.html`,
  };
  if (group === "node") {
    // 宿主在 Playwright 安裝前執行：node 組混入瀏覽器依賴會擋下部署。
    for (const file of files) {
      const src = fs.readFileSync(path.join(__dirname, file), "utf8");
      if (/require\(["']playwright["']\)/.test(src)) {
        throw new Error(`[gate-chain:node] ${file} requires playwright; move it to the browser group`);
      }
    }
  }
  for (const file of files) {
    console.log(`[gate-chain:${group}] node tests/${file}`);
    const result = spawnSync(process.execPath, [path.join(__dirname, file)], {
      stdio: "inherit",
      env,
      timeout: 300000,
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error(`[gate-chain:${group}] FAILED tests/${file} exit=${result.status}`);
    }
  }
  console.log(`[gate-chain:${group}] PASS ${files.length} chained QA`);
}

if (require.main === module) {
  const arg = process.argv[2] || "all";
  try {
    if (arg === "all") {
      runGroup("node");
      runGroup("browser");
    } else {
      runGroup(arg);
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = { runGroup, GROUPS };
