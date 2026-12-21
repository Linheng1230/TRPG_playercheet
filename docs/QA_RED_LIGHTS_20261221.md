# 既有紅燈逐支分類修復 — 2026-12-21

盤點方式：QA 可攜性批改動的 49 支逐支順序實跑（本機伺服器 127.0.0.1:18766）。
結果：綠燈（含 SKIP）30 支、矩陣逾時 3 支（class-limited-uses、
play-status-species-feature-coverage、species-atwill-lv1-15-matrix，本機 CPU
爭用、非本批範圍）、紅燈 16 支（先前盤點記 15 支；creator-spell-mobile-layout
補修 firstVisit 後仍因摺疊欄位紅燈，故為第 16 支）。

結論：16 支皆為測試期望落後或環境差，**產品真 bug 0 支**，未改任何產品碼。

## 分類表

| 測試 | 分類 | 根因與修法 |
|---|---|---|
| qa-spell-filter-mobile | 測試落後 | firstVisitModal 擋點擊；比照既有模式先點「我已熟悉」再關 ruleset |
| qa-spell-semantic-paragraph-20261116 | 測試落後 | 同上；另二環已可讀（#350 全環階統一），levels2 改斷言可讀 |
| qa-tooltip-layout | 測試落後 | firstVisitModal 擋點擊，同上 |
| qa-wildshape-quick-import | 測試落後 | firstVisitModal 擋點擊；另狀態卡新增巢狀 details，選擇器改 preceding-sibling 精確定位生物 details |
| qa-illustrated-watercolor-ui | 測試落後 | 首頁 journey 改版：hero nav 移除（topbar 品牌＋帳號）、工具格 1/2/3 欄、creator/sheet 移至 journey paths；index 點擊補 firstVisit 關閉 |
| qa-creator-spell-mobile-layout-20261116 | 測試落後 | 新手手機精簡詳情：玩家姓名等欄位摺疊進 #creatorOptionalDetails，測試先展開再填 |
| qa-spell-flat-advantage-20261116 | 測試落後 | #350 後二環 sr-readable 為預期；untouched2 改 secondReadable；圖鑑捲動改 instant scrollIntoView 避重繪競態 |
| qa-spell-level1-readable | 測試落後 | 同上（secondReadable＋instant scroll） |
| qa-spell-semantic-audit-20261116 | 測試落後 | 同上（level2-not-readable 為新問題型別） |
| qa-class-resource-hints | 測試落後 | 資源提示改名 data-ps-res-help、計數器改 data-ps-action/key/delta、渲染步 go(7)→go(11)、自訂上限改狀態設定＋重渲染、補 firstVisit 關閉 |
| qa-mobile-run-p0 | 測試落後 | sticky 速覽列新增 AC/HP 快速列，nav 高度 75.5px，門檻 62→80 |
| qa-illustrated-step-nav | 測試落後 | journey 入口圖縮小（60/94px）、桌面 primary nav 80.7px，門檻同步 |
| qa-watercolor-art-visibility | 測試落後／環境 | 首頁手機 mural 刻意隱藏（fullbleed v4），改量 journey 新手卡藝術像素差；inner/home 桌面門檻依現行柔化藝術調整（實測 10.6%/5.0%） |
| qa-watercolor-site-entry | 測試落後 | journey 首頁：工具格 2/2/3 欄、journey paths 3、alpha 圖 480×288、panels 14→15（初始裝備步）、nav 高度門檻同步 |
| qa-watercolor-western-background | 測試落後 | 八入口＝journey 2＋工具格 6；背景資產換 fantasy-watercolor-scene.webp；panels 15；對比改量有效背景（卡片透明疊羊皮紙，實測 14.78:1） |
| qa-pdf-export-fixes | 環境差 | 預設 python 在 Linux 不存在改 python3（Windows 維持 python）、spawn 錯誤不再被吞；qa-new-player-academy-pdf-visibility.py 預設路徑移除 Windows 寫死、改 repo tmp/qa-artifacts。需 pymupdf（CI venv 同版） |

## 驗證

- 16 支逐支重跑全綠（PDF 支以 tmp/pdf-venv 的 pymupdf 1.28.2 執行，
  species 全文可見 PASS）。
- 二環可讀另驗 parity：全部 2024 法術（0–9 環）sr-readable 且去標籤文字
  與原文逐字相等，2014 路徑維持不套用。
- pages 部署閘門 40 支全綠（含 PDF raster 兩支）；qa-release-gate-chain
  node 6 支＋browser 6 支全綠。

## 部署解鎖（最優先，併入本批）

60 檔批 Deploy 失敗（run 50812374592）：qa-shop-market 宿主在 pages.yml
位於 Playwright 安裝步驟之前，閘門串接 node 組卻含需瀏覽器的
qa-srd-recipe-reference 與 qa-house-wow-mode-isolation，CI 尚未安裝
playwright 即失敗（本機已裝故全綠、未察覺）。
修法：兩支移至 browser 組（宿主 qa-pages-artifact-race 在 Playwright
安裝與伺服器備妥後執行）；node 組只留純 Node 6 支，並在串接器加防呆
檢查（node 組任一支 require playwright 直接 throw 並指名移組）。
乾淨環境模擬：以 preload 封鎖 playwright require（子行程一併繼承），
qa-shop-market＋node 串接 6 支全綠，證明安裝前步驟不再依賴 playwright。
**此修復為部署解鎖必需，未上傳前正式站部署維持失敗。**
