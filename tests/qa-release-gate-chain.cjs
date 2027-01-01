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
    "qa-pstack-verification-contract.cjs", // real project verification inventory/negative guard; not functional PASS
    "qa-creator-source-bundle-gate.cjs", // required and declared creator source integrity
    "qa-profession-review-release.cjs", // exact active GM review portal and source integrity
    "qa-profession-receipt-id.cjs", // new craft receipt identity, legacy compatibility, no GM approval
    "qa-blank-character-sheet.cjs", // 5R/2014 原生空白 PDF、AcroForm 空值及靜態標籤
    "qa-spell-material-5r.js", // DND-MATERIAL：施法材料扣料/商店/背包連動
    "qa-spell-expansion-2024.js", // Bidirectional expansion signature, material and source parity
    "qa-source-verdict-regression.cjs", // Source-dependent child exit 0 is not parity proof
    "qa-campaign-table-5r.js", // DND-TABLE：跑團桌可見性/聊天/戰利品
    "qa-compendium-copy-clarity-2024.cjs", // 5R 怪物與物品的完整豁免結果用語
    "qa-compendium-zh-sections.cjs", // 5RTOOL：圖鑑繁中段落正規化
    "qa-craft-mass-catalog.cjs", // DND-CRAFT：製作配方大量目錄
    "qa-wow-profession-craft-paths.cjs", // WOW-CRAFT：九大生產專業路徑 184 項（2026-12-25 上線 180、2026-12-26 補烹飪 4）
    "qa-srd-plus-one-weapons.cjs",
    "qa-srd-plus23-weapons.cjs",
    "qa-srd-plus-one-armors.cjs",
    "qa-srd-plus23-armors.cjs",
    "qa-srd26-magic-craft.cjs",
    "qa-srd-named-gear-craft.cjs",
    "qa-srd30-magic-craft.cjs",
    "qa-srd19-magic-craft.cjs",
    "qa-srd20-multispell-craft.cjs",
    "qa-srd6-utility-craft.cjs",
    "qa-srd2-utility-repair.cjs",
    "qa-srd2-cantrip-craft.cjs",
    "qa-srd3-ordinary-craft.cjs",
    "qa-srd10-scribe-craft.cjs",
    "qa-srd45-scribe-craft.cjs",
    "qa-srd91-scribe-craft.cjs",
    "qa-srd-m-scribe-craft.cjs",
    "qa-srd-priced-scribe-craft.cjs",
     "qa-phb24-no-m-scribe-craft.cjs",
     "qa-srd-alias-phb-m-scribe-craft.cjs",
    "qa-subclass-expansion-recharge.cjs",
    "qa-expansion-confirmed-resource-grants.cjs", // Preview-only expansion cannot grant play resources
    "qa-vestige-native-unit.cjs", // AU 殘影夥伴原生狀態契約
    "qa-vestige-return-unit.cjs", // AU 殘影復原原子交易
    "qa-vestige-power-unit.cjs", // AU 神聖力量三型資料與資源
    "qa-vestige-avatar-unit.cjs", // AU 生命表象與原生臨時生命值
    "qa-vestige-resistance-unit.cjs", // AU 殘影抗性類型與有效距離條件
    "qa-magical-cunning-unit.cjs", // 2024 秘法迴流契約位及殘影資源交易
    "qa-au-arcana-dispel.cjs",
    "qa-au-mystic-focus.cjs",
    "qa-au-mystic-short-rest.cjs",
    "qa-uncanny-metabolism.cjs",
    "qa-au-rhw-feats.cjs",
    "qa-srd-magic-shield.cjs",
    "qa-feat-expansion-integration.cjs", // DND-FEATS：60 專長整合
    "qa-feat-expansion-catalog-data.mjs", // DND-FEATS：60 專長目錄/待核 0
    "qa-feat-full-rules-completion.js", // DND-FEATS：通用專長完整文字先決+屬性提升 42/42 補齊（2026-12-27）
    "qa-bg-species-expansion-2024.cjs", // DND-CREATOR：既有背景與物種擴充欄位、模式隔離
    // 2026-12-22 擴充：既有純 Node QA 逐支本機實跑全綠後納入（無瀏覽器/伺服器依賴）
    "qa-academy-catalog-2024.js",
    "qa-academy-quiz-dialogue.js",
    "qa-action-terminology-2024.js",
    "qa-core-feat-full-rules-completeness.cjs",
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
    "qa-hp-upgrade-instructions-2024.cjs",
    "qa-house-origin-repeat-policy.cjs",
    "qa-dup-house-convert.cjs", // DND-CREATOR：複製並轉房規版的逐級 HP 換算／資格／存檔驗證
    "qa-magic-trading-c.cjs",
    "qa-mastery-zh-terms.js",
    "qa-new-player-academy-bridge.js",
    "qa-play-action-deck-5r.cjs",
    "qa-pr78-five-p0-source-20261120.js",
    "qa-pr78-five-renderer-condition-20261120.js",
    "qa-rule-copy-clarity-2024.cjs", // canonical 5R text clarity before browser-only name parity
    "qa-rule-semantic-preview.js",
    "qa-search-input-stability.js",
    "qa-search-fuzzy-unit.cjs", // 搜尋容錯批：簡繁 fold 表完整性＋錯一字 tier 4／不跨詞洩漏（2026-12-30）
    "qa-session-effects-2024.js",
    "qa-shared-dice-core.cjs",
    "qa-shared-dice-real-player.cjs",
    "qa-shared-spell-dice.cjs",
    "qa-site-update-notice.cjs",
    "qa-spell-condition-cards.cjs",
    "qa-spell-condition-semantic-20261120.cjs",
    "qa-spell-full-rules-source-2024.js",
    "qa-summon-compendium.js", // verify the actual summoned-creature form and scaling contract before release
    "qa-spell-quick-facts-2024.js",
    "qa-creator-fey-smite.cjs",
    "qa-true-strike-action-hint.cjs",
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
  // 緊急回退（2026-12-22）：browser 組 60→197（71 檔批）與 215（慢支批）
  // 在 CI 部署 #527／#529 皆於本串接步驟失敗、正式站停在 b946ab53，
  // Google 登入修復無法上線。先回退至上次 CI 全綠部署（#523）的 60 支
  // 清單解鎖部署；被移除的 155 支逐支在 CI 環境查明紅燈後再分批納入，
  // 不得整批一次加回。node 組 57 支已通過 #527 早期步驟，維持不變。
  browser: [
    "qa-journey-class-art-layout.cjs", // native 2024 desktop late artwork / error regression
    "qa-house-wow-mode-isolation.cjs", // WOW-DND：模式隔離
    "qa-dup-house-convert-browser.cjs", // DND-CREATOR：複製並轉房規版真實角色庫流程（原檔不變／v12 複製版讀取／HP 不變）
    "qa-vault-table-layout-browser.cjs", // DND-TABLE：跑團桌寬螢幕版面＋戰役入口（2026-12-26）
    "qa-search-upgrade-5r.cjs", // 搜尋精進批：共用分詞比對／別名表／各面 0 結果建議／挑法術搜尋／首頁入口（2026-12-27）
    "qa-search-fuzzy-browser.cjs", // 搜尋容錯批：錯一字＋簡繁互查實測（全域/法術/物品/生物/專長/商店/戰利品/製作/挑法術）（2026-12-30）
    // DND-CRAFT：SRD 配方全矩陣。單寬全段落本機實測約 930-970 秒（每片全目錄
    // render 約 2.4 秒、累計數百次），#435 的雙寬分片仍逾 900 秒特例而於
    // Deploy #554 被 spawnSync ETIMEDOUT 殺掉。故再按段落分片：7 段 x 2 寬共
    // 14 片，每片本機實測 <= 約 260 秒，全段落斷言一片不少（各片結尾另驗
    // pageerror 為空）；無 env 直接跑該支仍是完整矩陣。
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"320",QA_RECIPE_PART:"core"}}, // 目錄身份/速查/治療藥水主流程
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"1440",QA_RECIPE_PART:"core"}},
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"320",QA_RECIPE_PART:"gear"}}, // 獸甲/護甲/17 項普通裝備製作
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"1440",QA_RECIPE_PART:"gear"}},
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"320",QA_RECIPE_PART:"spells"}}, // 需準備法術的藥水/雙法術/多法術法杖
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"1440",QA_RECIPE_PART:"spells"}},
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"320",QA_RECIPE_PART:"magic1"}}, // 戒指/胸針/靴/寶石/油/力量藥水
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"1440",QA_RECIPE_PART:"magic1"}},
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"320",QA_RECIPE_PART:"magic2"}}, // 16 項魔法物品前半
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"1440",QA_RECIPE_PART:"magic2"}},
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"320",QA_RECIPE_PART:"magic3"}}, // 16 項魔法物品後半
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"1440",QA_RECIPE_PART:"magic3"}},
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"320",QA_RECIPE_PART:"modes"}}, // 過期登記回滾/房規可見/WoW 與 2014 隔離
    {file:"qa-srd-recipe-reference.cjs",env:{QA_RECIPE_WIDTH:"1440",QA_RECIPE_PART:"modes"}},
    "qa-srd-plus-one-weapons-browser.cjs",
    "qa-srd-plus23-weapons-browser.cjs",
    "qa-srd-plus-one-armors-browser.cjs",
    "qa-srd-plus23-armors-browser.cjs",
    "qa-srd-named-gear-craft-browser.cjs",
    "qa-srd6-utility-craft-browser.cjs",
    "qa-srd2-utility-repair-browser.cjs",
    "qa-srd2-cantrip-craft-browser.cjs",
    "qa-srd3-ordinary-craft-browser.cjs",
    "qa-profession-receipt-browser.cjs", // native unique craft receipts, persistence, failure rollback and GM read-only display
    "qa-srd10-scribe-craft-browser.cjs",
    "qa-srd45-scribe-craft-browser.cjs",
    "qa-srd91-scribe-craft-browser.cjs",
    // #436 scribe 兩支全檔（6 法術 x 2 寬）在 Deploy #559 於閘門 300 秒逾時被殺
    // （spawnSync ETIMEDOUT），比照配方分片：QA_SCRIBE_PART（core/alias）x
    // QA_SCRIBE_WIDTH（390/1440）拆 4 片，斷言全保留；無 env 直跑仍是完整矩陣。
    {file:"qa-srd-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"core",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"core",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"alias",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"alias",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"supplied-phb",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"supplied-phb",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"gearA",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"gearA",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"gearB",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"gearB",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"core",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"core",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"alias",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"alias",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-phb24-no-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"core",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-phb24-no-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"core",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-phb24-no-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"expansion",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-phb24-no-m-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"expansion",QA_SCRIBE_WIDTH:"1440"}},
    "qa-craft-catalog-visual-semantic-browser.cjs",
    "qa-subclass-expansion-recharge-browser.cjs",
    "qa-creator-fey-smite-browser.cjs",
    "qa-true-strike-action-hint-browser.cjs",
    "qa-au-arcana-dispel-browser.cjs",
    "qa-au-mystic-focus-browser.cjs",
    "qa-au-mystic-short-rest-browser.cjs",
    "qa-uncanny-metabolism-browser.cjs",
    "qa-au-rhw-feats-browser.cjs",
    "qa-au-warlike-familiar-browser.cjs",
    "qa-au-battle-familiar-native.cjs",
    "qa-au-magic-connoisseur-browser.cjs",
    "qa-au-spell-resistant-browser.cjs",
    "qa-srd-magic-shield-browser.cjs",
    "qa-play-bonus-source-20261220.cjs", // DND-CREATOR：加值來源拆解
    "qa-creator-critical-path-20261220.cjs", // DND-CREATOR：創角關鍵路徑
    "qa-play-5r-mobile-quick.cjs", // DND-CREATOR：短手機跑團快速操作
    "qa-feat-expansion-browser.cjs", // DND-FEATS：專長瀏覽器流程
    "qa-frhof-background-native-browser.cjs", // FRHoF：背景已授予技能不得重複選取
    "qa-rthw-phantom-voice-native.cjs", // RHW：原生免費施法、短長休及存讀
    "qa-au-background-native-browser.cjs", // AU 10 背景原生創角/A-B/存讀
    "qa-background-recommendation-browser.cjs", // 46 背景、職業推薦與多維篩選、原生選擇及完整介紹
    "qa-subclass-compare-guide-browser.cjs", // 70 子職業玩法、逐級比較、原生預覽與鎖定不改角色
    "qa-species-preview-guide-browser.cjs", // 10 物種的玩法概要、文化展開與原生唯讀比較
    "qa-feat-preview-guide-browser.cjs", // 起源、通用、史詩恩賜的用途與正確先決條件、唯讀比較
    "qa-rhw-background-native-browser.cjs", // RHW 2 普通起源與戰役限定參考
    "qa-rthw-hollow-revive-native.cjs", // RHW 0HP復起/資源交易
    "qa-frhof-target-feats-native.cjs", // FRHoF 命中/盟友附贈動作
    "qa-frhof-au-hitdice-native.cjs", // FRHoF/AU 原生生命骰傷害
    "qa-au-necromancy-hd-native.cjs", // AU 普通/契約法術位施法收據與生命骰治療
    "qa-rthw-spirits-native.cjs", // RHW 靈體守衛、半掩護與專注
    "qa-compendium-copy-clarity-browser.cjs", // 5R 實際圖鑑怪物／物品完整豁免敘述
    "qa-rule-copy-clarity-browser.cjs", // 5R numbered rules independent, explicit actor and dice
    "qa-rthw-spirits-channel.cjs", // RHW 彼世之靈、共享激勵、回合與休息、靈界連結
    "qa-species-rule-recovery-native.cjs", // 2024 物種正確短休、躲藏條件與使用物件動作
    "qa-core-feat-action-routes-native.cjs", // 5R 核心專長能力正確時機與巧手速用原生記錄
    "qa-frhof-origin-rule-completeness.cjs", // FRHoF 起源法術屬性、固定準備、語言替代、龍之恐怖
    "qa-rthw-undead-form-native.cjs", // RHW 恐懼形態、免疫、臨時生命與回合
    "qa-frhof-zhentarim-native.cjs", // FRHoF 先攻、英雄激勵與擲骰收據
    "qa-frhof-fortune-native.cjs", // FRHoF 命運眷顧真實豁免重擲
    "qa-rthw-shadow-strength-native.cjs", // RHW 墓穴之力、豁免、復起及使用限制
    "qa-rthw-undead-unholy-native.cjs", // RHW 不潔復甦、力竭與短長休
    "qa-frhof-lords-crit-native.cjs", // FRHoF 領主聯盟重擊激勵、每生物回合限制
    "qa-frhof-lords-target-native.cjs", // FRHoF 敵人獨立標記與下次攻擊優勢
    "qa-frhof-zhentarim-oa-native.cjs", // FRHoF 藉機攻擊傷害擲兩組選任一
    "qa-doki-fishy-breath-native.cjs", // 房規魚類突變累計水下呼吸與條件休息
    "qa-doki-lucid-native.cjs", // 房規清明夢者動態 DC 與模式隔離
    "qa-rthw-phantom-inquiry-native.cjs", // RHW 逝者信物靈體詢問
    "qa-rthw-grave-soul-native.cjs", // RHW 生命收割、六環位原生恢復
    "qa-rthw-phantom-ghost-native.cjs", // RHW 幽魂漫步飛行、持續與信物恢復
    "qa-rthw-phantom-wails-native.cjs", // RHW 墓園哀嚎與信物代用
    "qa-au-trans-boost-native.cjs", // AU 強化變化與實際法術位紀錄
    "qa-au-archer-shot-native.cjs", // AU 奧術射擊與實際箭術骰
    "qa-au-enchanter-gaze-native.cjs", // AU 催眠凝視原生動作與目標提示
    "qa-rthw-grave-sentinel-native.cjs", // RHW 死亡守護反應與本人傷害
    "qa-rthw-phantom-capture-native.cjs", // RHW 捕獲信物反應及替換
    "qa-vestige-native-browser.cjs", // AU 殘影夥伴生命值與原生指揮
    "qa-vestige-return-browser.cjs", // AU 殘影復原使用、撤銷與長休
    "qa-vestige-power-browser.cjs", // AU 神聖力量治療／詛咒與原生狀態
    "qa-vestige-avatar-browser.cjs", // AU 生命表象時限、傷害與復原
    "qa-vestige-resistance-browser.cjs", // AU 本人與夥伴抗性、原生傷害與專注
    "qa-magical-cunning-browser.cjs", // 2024 秘法迴流契約位與原生殘影連動
    "qa-rthw-hollow-wrath-native.cjs", // RHW 荒野之怒與遠古之力即時生命交易
    "qa-rthw-hollow-might-native.cjs", // RHW 飢渴之力重傷回血與每回合限制
    "qa-au-conjurer-focus-native.cjs", // AU 專注咒法：確認法術、傷害豁免、存讀與結束條件
    "qa-au-arcana-modify-native.cjs", // AU 魔力改造：引導神力、臨時生命值與首個豁免減值
    "qa-au-conjurer-teleport-native.cjs", // AU 善意傳送：附贈動作、原次數、合法目的地及存讀
    "qa-au-enchanter-reflection-native.cjs",
    "qa-au-necro-buff-native.cjs", // native necromancer bonus action and DM-mediated temporary HP
    "qa-au-necro-thralls-guide.cjs", // dynamic Undead Thralls DM settlement, no creature mutation
    "qa-au-necro-harvest-native.cjs", // fresh damage crossing bloodied, native reaction and heal, DM target // AU 本能魅惑：反應、共用次數、豁免結果與原生恢復
    "qa-au-necro-burst-native.cjs", // Death Burst external DM event, native damage roll and conditional reaction/slot
    "qa-au-trans-master-native.cjs", // Master Transmuter stone holder, magic action and conditional slot
    "qa-import-late-bootstrap-browser.cjs", // 慢速載入首次導覽：實際匯入角色後不攔截角色卡
    "qa-rthw-hollow-exhaustion-native.cjs", // RHW 遠古之力力竭免疫、保留原紀錄
    "qa-rthw-hollow-ominous-native.cjs", // RHW 不祥打擊同次命中傷害加值與防重複
    "qa-rthw-hollow-retaliation-native.cjs", // RHW 潛獵報復原生近戰攻擊與反應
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
    "qa-wild-companion-browser.cjs",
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
    "qa-hp-upgrade-instructions-browser-2024.cjs",
    "qa-language-confirmation.js",
    "qa-languages.js",
    "qa-legacy-import-user-path-20261125.js",
    "qa-load-base-heal.cjs", // DND-CREATOR：舊紀錄 base 缺失載入偵測/正規化/治癒（2026-12-26）
    "qa-sync-attr-integrity-browser.cjs", // DND-SYNC：屬性確認鎖定（確認後全面鎖定/取消鎖定需確認/重載還原）＋角色庫同名雙份提示導向雲端份（2026-12-27）
    "qa-ability-confirm-first-click-browser.cjs", // DND-CREATOR：數字欄 blur 重繪不得吃掉「最終確認屬性值」第一次點擊（簽章守衛、一次點按即確認＋鎖定，2026-12-28）
    "qa-creator-asset-art-browser.cjs", // DND-CREATOR：種族／職業詳情面板素材站官方圖（32 條對應逐項驗 URL＋素材站不可達時圖片自移除降級，2026-12-29）
    "qa-loot-inbox.cjs", // DND-CREATOR：戰利品快速記錄＋事後整理三路分流/變賣/同調上限/舊存檔相容（2026-12-27）
    "qa-legacy-name-alias.cjs", // DND-CREATOR：背景／專長改名舊存檔別名相容（2026-12-26）
    "qa-export-ui-roundtrip.cjs", // DND-CREATOR：真 UI 實建角色備份／分享版 round-trip＋舊可讀層警告逐項點名（2026-12-27）
    "qa-pdf-spell-overflow.cjs", // DND-CREATOR：PDF 名字版（0 講解附頁、法術逾 30 道直接截斷不續頁、自訂法術併入）＋列印長文完整（2026-12-27）
    "qa-magic-item-import-browser.js",
    "qa-mobile-character-preview.js",
    "qa-new-player-academy-critical-uat.js",
    "qa-play-selected-feats.js",
    "qa-play-status-class-features.js",
    "qa-readability-phase-a-browser.cjs",
    "qa-reference-sticky-nav.js",
    "qa-shop-gear-link-browser.cjs",
    "qa-inventory-loot-picker-browser.cjs",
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
    // 2026-12-23 回退後第一小批加回（155 支中 16 支）：env-aware、無下載檔名/
    // 截圖/live 依賴，本機以 CI=1（Chromium）逐支實跑全綠；含 3 支期望落後
    // 修復（spell-schools 443 學派計數、feat-house life 37、subclass parity
    // 選擇器型授予不在固定表）與 1 支 channel 正規化（five-entry）。
    // 其餘 139 支仍待逐支查明分批加回，不得整批加回。
    "qa-paladin-smite-free-resource-20261118.cjs",
    "qa-creator-spell-compact-browser-2024.cjs",
    "qa-bless-holy-symbol-browser.cjs",
    "qa-single-row-main-nav.js",
    "qa-five-entry-navigation.js",
    "qa-native-session-browser.js",
    "qa-feat-house-edition-separation.js",
    "qa-species-free-casts-play-status.js",
    "qa-module-smoke.js",
    "qa-feature-no-overrides.js",
    "qa-spell-schools-2024.js",
    "qa-spell-components-2024.js",
    "qa-spell-bilingual-names.js",
    "qa-subclass-spell-exact-parity.js",
    "qa-feat-reference-import.js",
    "qa-shopping.js",
    "qa-class-grants-2024.js",
    // 2026-12-23 回退後第二小批加回（16 支）：原基底 browser 84→100，
    // 上傳前 main 已前進（#431–#434），擇優合併至新 main 串接清單
    // （browser 107→123），不覆蓋 #431–#434 已納入的 SRD/AU 閘門支。
    // 篩選同第一批（env-aware、無下載檔名/截圖/live 依賴、channel 為
    // win32 條件式）；唯一修復：qa-cantrip-tooltip-compact 的 QA_URL
    // fallback 原寫死區網 IP，改 127.0.0.1:18766（串接器本就注入
    // QA_URL，此為防呆）。其餘閘門外 QA 仍待逐支查明分批加回。
    "qa-2014-matrix.js",
    "qa-ability-hierarchy-buttons.js",
    "qa-ability-modifier-guidance-ui.js",
    "qa-academy-terminology.cjs",
    "qa-canonical-class-name-surfaces.js",
    "qa-cantrip-tooltip-compact.js",
    "qa-cantrip-tooltip-interactions.js",
    "qa-choice-exhaustive.js",
    "qa-choice-preview-before-confirm.js",
    "qa-class-confirm-persistence.js",
    "qa-creature-import.js",
    "qa-d20-rule-readability-20261215.cjs",
    "qa-familiar-categories.js",
    "qa-feat-doublecheck.js",
    "qa-feat-reference-import-2014.js",
    "qa-feature-content-critical.js",
    // 2026-12-24 webview 登入引導（真人玩家 LINE 登入被中斷事件）：自帶暫時
    // 伺服器、不依賴 18766；本機 CI=1 實跑全綠後納入。
    "qa-webview-login-guide-browser.cjs",
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"multi",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"multi",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"physical",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"physical",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"likeness",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"likeness",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"focusA",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"focusA",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"focusB",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"focusB",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"targetA",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"targetA",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"targetB",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"targetB",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"precise",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-srd-priced-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"precise",QA_SCRIBE_WIDTH:"1440"}},
    "qa-play-action-deck-browser-5r.cjs", // actual action grouping and player UI (same standalone server)
    {file:"qa-play-spell-cast-native.cjs",env:{QA_URL:""}}, // actual native slot/material/undo; standalone server as independent CI
    "qa-cloud-source-release.cjs", // locked cloud package typecheck, Convex typecheck and all fixture tests
    "qa-creator-live-sync-browser.cjs", // synthetic native mobile/desktop revision and identity acceptance
    {file:"qa-subclass-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"static-subclass-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-subclass-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"static-subclass-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-subclass-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"static-subclass-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-subclass-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"static-subclass-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-land-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"land-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-land-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"land-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-land-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"land-c",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-land-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"land-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-land-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"land-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-land-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"land-c",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-five-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"five-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-five-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"five-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-five-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"five-c",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-five-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"five-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-five-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"five-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-five-fixed-scribe-craft-browser.cjs",env:{QA_SCRIBE_PART:"five-c",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-ten-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"ten-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-ten-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"ten-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-ten-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"ten-c",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-ten-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"ten-d",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-ten-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"ten-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-ten-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"ten-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-ten-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"ten-c",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-ten-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"ten-d",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-origin-native-craft.cjs",env:{QA_SCRIBE_PART:"origin-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-origin-native-craft.cjs",env:{QA_SCRIBE_PART:"origin-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-origin-native-craft.cjs",env:{QA_SCRIBE_PART:"origin-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-origin-native-craft.cjs",env:{QA_SCRIBE_PART:"origin-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-origin-source-negative.cjs",env:{QA_SCRIBE_PART:"origin-neg",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-origin-source-negative.cjs",env:{QA_SCRIBE_PART:"origin-neg",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-c",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-d",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-e",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-f",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-species-source-negative.cjs",env:{QA_SCRIBE_PART:"species-neg",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-c",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-d",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-e",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-species-native-craft-browser.cjs",env:{QA_SCRIBE_PART:"species-f",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-species-source-negative.cjs",env:{QA_SCRIBE_PART:"species-neg",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-aasimar-native-craft.cjs",env:{QA_SCRIBE_PART:"aasimar-light",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-aasimar-native-craft.cjs",env:{QA_SCRIBE_PART:"aasimar-light",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-general-feat-native-craft.cjs",env:{QA_SCRIBE_PART:"general-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-general-feat-native-craft.cjs",env:{QA_SCRIBE_PART:"general-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-general-feat-source-negative.cjs",env:{QA_SCRIBE_PART:"general-neg",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-general-feat-native-craft.cjs",env:{QA_SCRIBE_PART:"general-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-general-feat-native-craft.cjs",env:{QA_SCRIBE_PART:"general-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-general-feat-source-negative.cjs",env:{QA_SCRIBE_PART:"general-neg",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-warlock-lesson-native-craft.cjs",env:{QA_SCRIBE_PART:"lesson-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-warlock-lesson-native-craft.cjs",env:{QA_SCRIBE_PART:"lesson-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-c",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-d",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-e",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-f",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-warlock-lesson-native-craft.cjs",env:{QA_SCRIBE_PART:"lesson-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-warlock-lesson-native-craft.cjs",env:{QA_SCRIBE_PART:"lesson-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-c",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-d",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-e",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-warlock-lesson-source-negative.cjs",env:{QA_SCRIBE_PART:"lesson-neg-f",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-lore-discoveries-native-craft.cjs",env:{QA_SCRIBE_PART:"lore-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-lore-discoveries-native-craft.cjs",env:{QA_SCRIBE_PART:"lore-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-lore-discoveries-source-negative.cjs",env:{QA_SCRIBE_PART:"lore-neg-a",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-lore-discoveries-source-negative.cjs",env:{QA_SCRIBE_PART:"lore-neg-b",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-lore-discoveries-source-negative.cjs",env:{QA_SCRIBE_PART:"lore-neg-c",QA_SCRIBE_WIDTH:"390"}},
    {file:"qa-lore-discoveries-native-craft.cjs",env:{QA_SCRIBE_PART:"lore-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-lore-discoveries-native-craft.cjs",env:{QA_SCRIBE_PART:"lore-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-lore-discoveries-source-negative.cjs",env:{QA_SCRIBE_PART:"lore-neg-a",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-lore-discoveries-source-negative.cjs",env:{QA_SCRIBE_PART:"lore-neg-b",QA_SCRIBE_WIDTH:"1440"}},
    {file:"qa-lore-discoveries-source-negative.cjs",env:{QA_SCRIBE_PART:"lore-neg-c",QA_SCRIBE_WIDTH:"1440"}},
  ],
};

// Use the most recent measured release profile only to distribute work, never to select coverage.
const releaseDurationProfile = require("./fixtures/release-browser-duration-profile.json");
function browserEntryKey(entry) {
  const file=typeof entry==="string"?entry:entry.file,env=typeof entry==="string"?{}:(entry.env||{});
  if(typeof file!=="string"||!file||!env||typeof env!=="object"||Array.isArray(env))throw new Error("invalid browser shard identity");
  return JSON.stringify([file,Object.entries(env).sort(([a],[b])=>a<b?-1:a>b?1:0)]);
}
function browserShardSeconds(files,profile=releaseDurationProfile) {
  if(profile?.schemaVersion!==1||!Number.isSafeInteger(profile.defaultSeconds)||profile.defaultSeconds<1||profile.defaultSeconds>3600||!Array.isArray(profile.weights))throw new Error("invalid browser shard profile");
  const durations=new Map();
  for(const row of profile.weights){
    const key=browserEntryKey(row);
    if(durations.has(key)||!Number.isSafeInteger(row.seconds)||row.seconds<1||row.seconds>3600)throw new Error("invalid browser shard duration");
    durations.set(key,row.seconds);
  }
  return files.map(entry=>durations.get(browserEntryKey(entry))??profile.defaultSeconds);
}
function balancedBrowserShards(files,total,profile=releaseDurationProfile) {
  if(!Array.isArray(files)||!Number.isSafeInteger(total)||total<1||total>files.length)throw new Error("invalid browser shard bounds");
  const weights=browserShardSeconds(files,profile),bins=Array.from({length:total},()=>[]),seconds=Array(total).fill(0);
  for(const i of files.map((_,i)=>i).sort((a,b)=>weights[b]-weights[a]||a-b)){
    const j=seconds.indexOf(Math.min(...seconds));
    bins[j].push(i);seconds[j]+=weights[i];
  }
  return bins.map(bin=>bin.sort((a,b)=>a-b).map(i=>files[i]));
}
function selectGroup(group, shardIndex, shardTotal) {
  const files = GROUPS[group];
  if (!Array.isArray(files)) throw new Error("unknown gate chain group: " + group);
  if (shardIndex === undefined && shardTotal === undefined) return files;
  if (group !== "browser" || !/^(0|[1-9]\d*)$/.test(String(shardIndex)) ||
      !/^[1-9]\d*$/.test(String(shardTotal))) throw new Error("invalid browser shard");
  const index = Number(shardIndex), total = Number(shardTotal);
  if (!Number.isSafeInteger(index) || !Number.isSafeInteger(total) || index >= total || total > files.length)
    throw new Error("invalid browser shard bounds");
  return balancedBrowserShards(files,total)[index];
}
function selectScribeEntry(file, width, part) {
  const entries=GROUPS.browser.filter(entry => typeof entry === "object" &&
    entry.file === file && entry.env.QA_SCRIBE_WIDTH === width && entry.env.QA_SCRIBE_PART === part);
  if (entries.length !== 1 || !["qa-srd-m-scribe-craft-browser.cjs","qa-srd-priced-scribe-craft-browser.cjs","qa-phb24-no-m-scribe-craft-browser.cjs","qa-subclass-fixed-scribe-craft-browser.cjs","qa-land-fixed-scribe-craft-browser.cjs","qa-five-fixed-scribe-craft-browser.cjs","qa-ten-native-craft-browser.cjs","qa-origin-native-craft.cjs","qa-origin-source-negative.cjs","qa-species-native-craft-browser.cjs","qa-species-source-negative.cjs","qa-aasimar-native-craft.cjs","qa-general-feat-native-craft.cjs","qa-general-feat-source-negative.cjs","qa-warlock-lesson-native-craft.cjs","qa-warlock-lesson-source-negative.cjs","qa-lore-discoveries-native-craft.cjs","qa-lore-discoveries-source-negative.cjs"].includes(file) ||
      !["390","1440"].includes(width) || !(file==="qa-lore-discoveries-native-craft.cjs" ? ["lore-a","lore-b"] : file==="qa-lore-discoveries-source-negative.cjs" ? ["lore-neg-a","lore-neg-b","lore-neg-c"] : file==="qa-warlock-lesson-native-craft.cjs" ? ["lesson-a","lesson-b"] : file==="qa-warlock-lesson-source-negative.cjs" ? ["lesson-neg-a","lesson-neg-b","lesson-neg-c","lesson-neg-d","lesson-neg-e","lesson-neg-f"] : file==="qa-general-feat-native-craft.cjs" ? ["general-a","general-b"] : file==="qa-general-feat-source-negative.cjs" ? ["general-neg"] : file==="qa-aasimar-native-craft.cjs" ? ["aasimar-light"] : file==="qa-species-native-craft-browser.cjs" ? ["species-a","species-b","species-c","species-d","species-e","species-f"] : file==="qa-species-source-negative.cjs" ? ["species-neg"] : file==="qa-origin-native-craft.cjs" ? ["origin-a","origin-b"] : file==="qa-origin-source-negative.cjs" ? ["origin-neg"] : file==="qa-ten-native-craft-browser.cjs" ? ["ten-a","ten-b","ten-c","ten-d"] : file==="qa-five-fixed-scribe-craft-browser.cjs" ? ["five-a","five-b","five-c"] : file==="qa-land-fixed-scribe-craft-browser.cjs" ? ["land-a","land-b","land-c"] : file==="qa-subclass-fixed-scribe-craft-browser.cjs" ? ["static-subclass-a","static-subclass-b"] : file==="qa-phb24-no-m-scribe-craft-browser.cjs"?["core","expansion"]:["core","alias",...(file==="qa-srd-priced-scribe-craft-browser.cjs"?["multi","precise","physical","likeness","focusA","focusB","targetA","targetB"]:["supplied-phb","gearA","gearB"])]).includes(part)) throw new Error("invalid exact scribe shard");
  return entries[0];
}
function assertMatrixResult(env) {
  if (env.GITHUB_ACTIONS !== "true" || !/^[0-9a-f]{40}$/.test(env.GITHUB_SHA || "") ||
      env.QA_RELEASE_MATRIX_RESULT !== "success") throw new Error("release browser matrix did not succeed");
}
function matrixWiringVerdict(pages, matrix) {
  return pages.includes("uses: ./.github/workflows/qa-release-browser-matrix.yml") &&
    pages.includes("needs: release-browser") &&
    pages.includes("needs.release-browser.result == 'success'") &&
    pages.includes("QA_RELEASE_MATRIX_RESULT: ${{ needs.release-browser.result }}") &&
    pages.includes("qa-pages-artifact-race.cjs --matrix-verified") &&
    /^  workflow_call:\s*$/m.test(matrix) &&
    /^  contents: read\s*$/m.test(matrix) &&
    matrix.includes("fail-fast: false") &&
    matrix.split(/\r?\n/).filter(line=>/^\s*shard:/.test(line)).map(line=>line.trim()).join("\n")==="shard: [0, 1, 2, 3]" &&
    matrix.split(/\r?\n/).filter(line=>line.includes("qa-release-gate-chain.cjs browser")).map(line=>line.trim()).join("\n")==='run: node tests/qa-release-gate-chain.cjs browser "${{ matrix.shard }}" 4' &&
    !/^\s*(?:if|continue-on-error):/m.test(matrix);
}
function runGroup(group, shardIndex, shardTotal) {
  const files = selectGroup(group, shardIndex, shardTotal);
  if (shardIndex !== undefined) console.log("[gate-chain:browser] shard " + shardIndex + "/" + shardTotal + " (" + files.length + " entries)");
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
  const failures = [];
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
      // qa-srd-recipe-reference 已按 QA_RECIPE_PART x QA_RECIPE_WIDTH 分片（見 browser 清單
      // 註解），每片本機實測 <= 約 260 秒；900 秒特例保留給 CI 慢機餘裕，斷言與失敗閘門不變。
      timeout: file === "qa-srd-recipe-reference.cjs" ? 900000 : 300000,
    });
    // 跑完全部再彙總失敗：任一失敗仍擋部署（exit 非零），但 CI log
    // 一次列出所有紅燈，不再只看到第一支就中斷、無從判斷其餘狀態。
    if (result.error || result.status !== 0) {
      failures.push(`${label} exit=${result.status}${result.error ? ` (${result.error.message})` : ""}`);
      console.log(`[gate-chain:${group}] FAILED tests/${label} exit=${result.status}`);
    }
  }
  if (failures.length) {
    for (const f of failures) console.log(`::error title=gate-chain ${group}::${f.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A")}`);
    throw new Error(`[gate-chain:${group}] FAILED ${failures.length}/${files.length}: ${failures.join("; ")}`);
  }
  console.log(`[gate-chain:${group}] PASS ${files.length} chained QA`);
}

if (require.main === module) {
  const arg = process.argv[2] || "all";
  try {
    if (arg === "all") {
      if (process.argv.length > 3) throw new Error("all does not accept shard arguments");
      runGroup("node");
      runGroup("browser");
    } else {
      if (process.argv.length > 5) throw new Error("unexpected shard arguments");
      runGroup(arg, process.argv[3], process.argv[4]);
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = { runGroup, GROUPS, selectGroup, assertMatrixResult, matrixWiringVerdict, selectScribeEntry, balancedBrowserShards, browserShardSeconds };
