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
    // 2026-12-22 擴充：既有純 Node QA 逐支本機實跑全綠後納入（無瀏覽器/伺服器依賴）
    "qa-academy-catalog-2024.js",
    "qa-academy-quiz-dialogue.js",
    "qa-action-terminology-2024.js",
    "qa-background-json-import-2024.js",
    "qa-background-language-json-import-2024.js",
    "qa-class-fit-quiz-5r.js",
    "qa-class-starting-gear-2024.js",
    "qa-condition-terms-2024.js",
    "qa-creator-spell-compact-color-2024.js",
    "qa-creator-spell-semantic-2024.js",
    "qa-damage-term-canonical.js",
    "qa-feat-ability-json-import-2024.js",
    "qa-first-session-tutorial-5r.js",
    "qa-font-magic-table-parity.js",
    "qa-house-origin-p0-adapter.cjs",
    "qa-house-origin-repeat-policy.cjs",
    "qa-magic-trading-c.cjs",
    "qa-mastery-zh-terms.js",
    "qa-new-player-academy-bridge.js",
    "qa-play-action-deck-5r.cjs",
    "qa-pr78-five-p0-source-20261120.js",
    "qa-pr78-five-renderer-condition-20261120.js",
    "qa-rule-semantic-preview.js",
    "qa-search-input-stability.js",
    "qa-session-effects-2024.js",
    "qa-shared-dice-core.cjs",
    "qa-shared-dice-real-player.cjs",
    "qa-shared-spell-dice.cjs",
    "qa-site-update-notice.cjs",
    "qa-spell-condition-cards.cjs",
    "qa-spell-condition-semantic-20261120.cjs",
    "qa-spell-full-rules-source-2024.js",
    "qa-spell-quick-facts-2024.js",
    "qa-starting-resources-5r.js",
    "qa-status-watercolor-icons-20261120.cjs",
    "qa-tool-reference-5r.js",
    "qa-warlock-familiar.js",
    "qa-weapon-name-display-2024.js",
    "qa-wow-dlc-entry.mjs",
    "qa-wow-dlc-hero-classes.mjs",
    "qa-wow-dlc-legacy-core.mjs",
    "qa-wow-dlc-p0-inventory.mjs",
    "qa-wow-dlc-policy.mjs",
    "qa-wow-dlc-private-equipment-contract.mjs",
    "qa-wow-dlc-private-origin-renown-contract.mjs",
    "qa-wow-dlc-private-provider-contract.mjs",
    "qa-wow-dlc-private-provider-session.mjs",
    "qa-wow-dlc-private-specialization-matrix.mjs",
    "qa-wow-dlc-quarantine.mjs",
    "qa-wow-dlc-save-meta.mjs",
    "qa-wow-private-projection.mjs",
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
    "qa-new-player-academy-browser.js", // 新手學院：quiz→創角真實流程（canonical 入口）
    "qa-academy-guided-http-regressions.js", // 新手學院：存檔遷移/2014 矩陣/模組冒煙子行程
    // 2026-12-22 擴充二：既有 browser QA 逐支本機實跑全綠（18766 伺服器、Playwright Chromium）後納入
    "qa-2014-pdf.js",
    "qa-5r-visible-name-surface.js",
    "qa-5r-zh-name-parity.js",
    "qa-5r-zh-ui.js",
    "qa-5rtools-name-parity.js",
    "qa-academy-first-d20.cjs",
    "qa-academy-first-session-browser.cjs",
    "qa-academy-inline-ability-matrix.js",
    "qa-academy-practice-dice.cjs",
    "qa-academy-quiz-dialogue-browser.js",
    "qa-always-prepared-grants-20261125.cjs",
    "qa-approved-spell-names.js",
    "qa-armor-terms-2024.js",
    "qa-background-language-import-browser.js",
    "qa-class-resource-progression-5r.js",
    "qa-class-starting-gear-ui-2024.js",
    "qa-creator-initial-gear-live-browser.js",
    "qa-creator-levelup-continuity.js",
    "qa-creator-unlock-2014.cjs",
    "qa-creator-unlock-dependencies.cjs",
    "qa-creator-unlock-language-2014.cjs",
    "qa-creator-unlock-resource-coupling.cjs",
    "qa-creator-ux-responsive-preview.js",
    "qa-damage-character-spells.cjs",
    "qa-feat-ability-import-browser-2024.js",
    "qa-feat-identity-75.js",
    "qa-feat-mechanics-targeted.js",
    "qa-house-academy-p0-integration.cjs",
    "qa-house-origin-p0-browser.cjs",
    "qa-house-play-ui-polish.cjs",
    "qa-language-confirmation.js",
    "qa-languages.js",
    "qa-legacy-import-user-path-20261125.js",
    "qa-magic-item-import-browser.js",
    "qa-mobile-character-preview.js",
    "qa-new-player-academy-critical-uat.js",
    "qa-play-selected-feats.js",
    "qa-play-status-class-features.js",
    "qa-readability-phase-a-browser.cjs",
    "qa-reference-sticky-nav.js",
    "qa-shop-gear-link-browser.cjs",
    "qa-shop-market-browser.js",
    "qa-spell-condition-browser-20261120.cjs",
    "qa-spell-condition-cards-browser.cjs",
    "qa-spell-condition-full-391-20261120.cjs",
    "qa-spell-outcome-all-391.cjs",
    "qa-spell-picker-conditions.cjs",
    "qa-star-chart-play-status.js",
    "qa-starting-resources-browser.js",
    "qa-wow-private-creator-browser.cjs",
    "qa-wow-private-xlsx.cjs",
    // 2026-12-22 擴充三：閘門外 184 支全數實跑，綠燈（並行負載 ≤50 秒）與紅燈分類修復後全綠者納入
    "qa-2014-matrix.js",
    "qa-2024-export-and-spell-ui.js",
    "qa-2024-skill-display-roundtrip.js",
    "qa-ability-exclusive-choice-reference.js",
    "qa-ability-hierarchy-buttons.js",
    "qa-ability-modifier-guidance-ui.js",
    "qa-ability-ref.js",
    "qa-academy-terminology.cjs",
    "qa-canonical-class-name-surfaces.js",
    "qa-cantrip-rule-readable.js",
    "qa-cantrip-tooltip-compact.js",
    "qa-cantrip-tooltip-interactions.js",
    "qa-choice-exhaustive.js",
    "qa-choice-preview-before-confirm.js",
    "qa-class-check-modifier-matrix.js",
    "qa-class-check-modifier-source-inventory.js",
    "qa-class-confirm-persistence.js",
    "qa-class-grants-2024.js",
    "qa-class-order-skill-bonus.js",
    "qa-class-resource-hints.js",
    "qa-class-skill-lists-2014-2024.js",
    "qa-combat-actions-conditions.js",
    "qa-creator-live-sync-browser.cjs",
    "qa-creator-skill-ability-groups.js",
    "qa-creator-spell-compact-browser-2024.cjs",
    "qa-creator-spell-preview-2024.js",
    "qa-creator-spell-quality-391-20261117.js",
    "qa-creature-import.js",
    "qa-d20-rule-readability-20261215.cjs",
    "qa-dossier-watercolor-unification.js",
    "qa-exclusive-class-choice-cards.js",
    "qa-familiar-categories.js",
    "qa-feat-doublecheck.js",
    "qa-feat-house-edition-separation.js",
    "qa-feat-purpose-navigation.js",
    "qa-feat-reference-import-2014.js",
    "qa-feat-reference-import.js",
    "qa-feature-content-critical.js",
    "qa-feature-full-rules.js",
    "qa-feature-no-overrides.js",
    "qa-feature-resource-counters.js",
    "qa-feature-tooltip-readability.js",
    "qa-feet-unit-surfaces.js",
    "qa-final-sheet-jump-nav.js",
    "qa-five-entry-navigation.js",
    "qa-font-magic-card-browser.js",
    "qa-general-feat-reference.js",
    "qa-google-sheet-sync-5r.cjs",
    "qa-granted-spell-cards.js",
    "qa-house-rules-combat.cjs",
    "qa-house-rules-p0.cjs",
    "qa-illustrated-step-nav.js",
    "qa-illustrated-watercolor-ui.js",
    "qa-import-export-audit-20261125.js",
    "qa-journey-spotlight.cjs",
    "qa-levelup-spell-cards.js",
    "qa-mobile-gear-spell-hints.js",
    "qa-mobile-rule-popovers.js",
    "qa-modal-overlay-stacking.js",
    "qa-module-smoke.js",
    "qa-mount-filter.js",
    "qa-mount-tiers.js",
    "qa-native-session-browser.js",
    "qa-new-player-academy-quiz-corpus.js",
    "qa-new-player-academy-roundtrip-uat.js",
    "qa-one-line-spells-2024.js",
    "qa-origin-ability-double-confirm.js",
    "qa-origin-lock-persistence.js",
    "qa-paladin-smite-free-resource-20261118.cjs",
    "qa-paladin-smite-style-cards-20261118.js",
    "qa-paladin-smite-style-visual-20261118.js",
    "qa-pdf-export-fixes.js",
    "qa-play-status-creature-projection.js",
    "qa-play-status-rest-browser.js",
    "qa-play-status-sticky-jump.js",
    "qa-play-status-top-tab.js",
    "qa-player-reference-data.js",
    "qa-player-reference-ui.js",
    "qa-player-reference-zh.js",
    "qa-popover-reading-hierarchy.js",
    "qa-pr78-five-browser-20261120.cjs",
    "qa-primal-companion-fixed-damage.js",
    "qa-proper-name-bilingual-no-repeat.js",
    "qa-reference-contrast.js",
    "qa-roster-bootstrap-ready.cjs",
    "qa-rule-semantic-browser.js",
    "qa-ruleset-class-filter-2014-2024.js",
    "qa-save-migration-fixtures.js",
    "qa-search-input-browser.js",
    "qa-session-conditions-v2.cjs",
    "qa-session-effects-browser.js",
    "qa-shared-dice-browser.cjs",
    "qa-shared-spell-dice-browser.cjs",
    "qa-shopping.js",
    "qa-single-row-main-nav.js",
    "qa-site-update-notice-browser.cjs",
    "qa-species-choice-branch-cards.js",
    "qa-species-free-casts-play-status.js",
    "qa-species-lore-2024.js",
    "qa-species-skill-gate-2024-2014.js",
    "qa-spell-bilingual-names.js",
    "qa-spell-components-2024.js",
    "qa-spell-elementalism-emphasis-20261116.js",
    "qa-spell-filter-and-rules.js",
    "qa-spell-filter-mobile.js",
    "qa-spell-flat-advantage-20261116.js",
    "qa-spell-level1-readable.js",
    "qa-spell-multi-option-leads-20261116.js",
    "qa-spell-quick-sheet-browser.js",
    "qa-spell-readability.js",
    "qa-spell-schools-2024.js",
    "qa-spell-semantic-audit-20261116.js",
    "qa-spell-semantic-paragraph-20261116.js",
    "qa-spell-sheet-attack-label.js",
    "qa-spell-tooltip-readability.js",
    "qa-stage0-runtime.js",
    "qa-status-watercolor-browser-20261120.cjs",
    "qa-subclass-confirm-lock.js",
    "qa-subclass-preview-companion.js",
    "qa-subclass-spell-exact-parity.js",
    "qa-tool-reference-browser.js",
    "qa-tool-terms-2024.js",
    "qa-tooltip-layout.js",
    "qa-unified-popover-interactions.js",
    "qa-unified-popover-selection.js",
    "qa-warlock-familiar-browser.js",
    "qa-watercolor-alpha20-browser.js",
    "qa-watercolor-art-visibility.js",
    "qa-watercolor-inner-icons.js",
    "qa-watercolor-portrait-redesign-20261125.cjs",
    "qa-watercolor-site-entry.js",
    "qa-watercolor-visual-system.js",
    "qa-watercolor-western-background.js",
    "qa-weapon-properties.js",
    "qa-wildshape-quick-import.js",
    "qa-wildshape-reasons.js",
    "qa-wow-oneclick-browser.cjs",
    // 2026-12-22 擴充四：PDF 匯出提速（字寬快取＋字型子集＋模板/字型位元組快取，
    // 單次匯出 12.5 秒→1.4 秒）後，原 download canceled/慢/不穩 3 支串行實跑
    // 全綠且 ≤50 秒納入（exclusive 21 秒、species 14 秒、house-feat 46 秒）
    "qa-exclusive-class-choice-pdf.js",
    "qa-species-choice-branch-pdf.js",
    "qa-house-feat-ability-multiselect-import.js",
    // 2026-12-22 擴充五：下載檔名環境差根因是 headless shell 對含中文
    // a.download 檔名 suggestedFilename 回字面 "download"（CI 同為 shell）；
    // 改 DOM capture 精確檔名斷言（比原 includes/endsWith 更嚴）＋suggested
    // 哨兵條件＋shop 內容驗證，串行全綠（shop 28 秒、xlsx 29 秒）納入。
    // qa-xlsx-character-export 為 exact-template 別名，不重複納入。
    "qa-shop-stores-browser.cjs",
    "qa-xlsx-exact-template.js",
    // 2026-12-22 擴充六：使用者裁決納入慢支 ≤50 秒 13 支（串行量測合計
    // 約 358 秒、部署約 +6 分鐘，知情裁決）。量測：wow-private-pdf 8、
    // global-nav/play-action-deck-browser/species-watercolor-cards 各 23、
    // wow-private-creator-matrix 24、academy-inline-creator 25、
    // creator-skill-state-sync/creator-unlock 各 28、one-time-ability-roll 31、
    // creator-spell-mobile 32、final-spell-sheet-metadata 33、
    // damage-semantic-colors/journey-legacy-guide 各 40 秒。
    "qa-wow-private-pdf.cjs",
    "qa-global-nav-roundtrip.js",
    "qa-play-action-deck-browser-5r.cjs",
    "qa-species-watercolor-cards.js",
    "qa-wow-private-creator-matrix.cjs",
    "qa-academy-inline-creator-browser.js",
    "qa-creator-skill-state-sync.cjs",
    "qa-creator-unlock.cjs",
    "qa-one-time-ability-roll.js",
    "qa-creator-spell-mobile-layout-20261116.js",
    "qa-final-spell-sheet-metadata.js",
    "qa-damage-semantic-colors.cjs",
    "qa-journey-legacy-guide.cjs",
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
    // 連同相對路徑 require 的本機檔案一起檢查（間接依賴同樣會炸）。
    const seen = new Set();
    const checkFile = (abs, via) => {
      if (seen.has(abs)) return;
      seen.add(abs);
      const src = fs.readFileSync(abs, "utf8");
      if (/require\(["']playwright["']\)/.test(src)) {
        throw new Error(`[gate-chain:node] ${via} requires playwright (via ${path.basename(abs)}); move it to the browser group`);
      }
      for (const m of src.matchAll(/require\(["'](\.[^"']+)["']\)/g)) {
        const base = path.resolve(path.dirname(abs), m[1]);
        for (const cand of [base, `${base}.js`, `${base}.cjs`, `${base}.mjs`]) {
          if (fs.existsSync(cand) && fs.statSync(cand).isFile()) { checkFile(cand, via); break; }
        }
      }
    };
    for (const entry of files) {
      const file = typeof entry === "string" ? entry : entry.file;
      checkFile(path.join(__dirname, file), file);
    }
  }
  for (const entry of files) {
    // Entries are plain filenames, or {file, env} for sharded matrix QA
    // (e.g. {file:"qa-class-limited-uses-20261118.cjs",env:{QA_SHARD:"0/4"}}):
    // each shard is a separate entry under the same 300s per-entry timeout,
    // and the shards together cover the full matrix.
    const file = typeof entry === "string" ? entry : entry.file;
    const entryEnv = typeof entry === "string" ? env : {...env, ...entry.env};
    const label = typeof entry === "string" ? file : `${file} ${JSON.stringify(entry.env)}`;
    console.log(`[gate-chain:${group}] node tests/${label}`);
    const result = spawnSync(process.execPath, [path.join(__dirname, file)], {
      stdio: "inherit",
      env: entryEnv,
      // 多數 QA 以 repo 根目錄相對路徑讀檔；固定 cwd 避免呼叫端目錄影響。
      cwd: path.resolve(__dirname, ".."),
      timeout: 300000,
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error(`[gate-chain:${group}] FAILED tests/${label} exit=${result.status}`);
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
