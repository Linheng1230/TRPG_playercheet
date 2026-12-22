# 部署閘門串接（pages.yml 替代守護）

## 背景

GitHub App 無 Workflows 權限，含 `.github/workflows/pages.yml` 的批次上傳會回 403。
2026-12-20/21 各批新增的 QA 因此無法直接加進 pages.yml 步驟，只能本機跑，
部署閘門實際不會執行它們。

## 方案（擇優合併、不共存兩套）

清單只維護在 `tests/qa-release-gate-chain.cjs`，由既有閘門已執行的測試串接呼叫：

| 組別 | 掛載點（既有閘門步驟） | 內容 |
|---|---|---|
| node | `tests/qa-shop-market.js` 結尾（閘門早期純 Node 步驟） | 材料、跑團桌、圖鑑段落、製作目錄、專長整合/目錄，及 2026-12-22 納入的既有純 Node QA（共 57 支） |
| browser | `tests/qa-pages-artifact-race.cjs` 結尾（Prepare artifact 之前，Playwright 與 127.0.0.1:18766 伺服器已備妥） | WoW 模式隔離、SRD 配方端到端、加值來源、創角關鍵路徑、短手機快速操作、專長瀏覽器流程、手機首屏、新手學院真實流程與 HTTP 回歸（共 9 支） |

任一串接 QA 非零退出即 throw，宿主測試失敗、部署被擋。無略過開關。

## 新增 QA 流程

1. 先在本機以閘門相同環境跑綠（browser 組需先起 18766 伺服器）。
2. 加進 `tests/qa-release-gate-chain.cjs` 對應組清單，附工作線註記。
3. 改任何圖鑑/目錄計數時，先 grep 全部測試期望值同步更新（2026-12-21 計數過期擋部署教訓）。

## 本機執行

```sh
node tests/qa-release-gate-chain.cjs node
python3 -m http.server 18766 --bind 127.0.0.1 &
node tests/qa-release-gate-chain.cjs browser
```

## 退場條件

取得 Workflows 權限後，把清單搬進 pages.yml 正式步驟，並在同一批移除兩個掛載點，
不留兩套平行守護。

## 2026-12-22 擴充盤點

未進閘門的 QA 共 288 支；其中純 Node（不 require playwright）57 支逐支本機實跑：
49 支直接全綠、2 支紅燈分類修復後全綠（qa-search-input-stability 覆蓋落後：
製作配方圖鑑搜尋框 hpcSearch5R 未納入；qa-weapon-name-display-2024 期望落後：
PDF 攻擊列改先映射 displayName5R 再寫入），共 51 支納入 node 組。
browser 組新增 qa-new-player-academy-browser（canonical 入口；
qa-academy-guided-creator-browser 為同流程相容別名，不重複納入）與
qa-academy-guided-http-regressions。

未納入並分類：qa-xlsx-character-export 本機 headless shell 遺失下載檔名
（環境差，CI 全版 Chromium 才能驗，未本機跑綠不進閘門）；
qa-pages-artifact-portable 需傳入輸出目錄參數，串接器不帶參數；
qa-new-player-academy-intake 為盤點工具非斷言測試（exit 2）。
其餘 231 支需瀏覽器且未逐支驗證，維持本機手動執行，後續批次再擴充。

串接器硬化：子行程固定 cwd 為 repo 根目錄；node 組 playwright 防呆
連同相對路徑 require 的本機檔案遞迴檢查（間接依賴同樣會擋部署）。

## 2026-12-22 擴充二（browser 組 9→60）

閘門外 235 支中，env-aware（QA_BASE/QA_URL）browser QA 共 184 支；
其中 98 支寫死 `channel:"chrome"`——CI 只 `playwright install chromium`、
未裝 Google Chrome，直接納入會擋部署。本批把 98 支正規化為既有 40 支
已用的條件式 `process.platform==="win32"?{channel:"chrome"}:{}`（Windows
本機維持 Chrome、CI 用 Chromium），另 2 支 `QA_BROWSER_CHANNEL||"chrome"`
改為 env 優先、win32 才預設 Chrome；100 檔逐檔 `node --check` 通過，
斷言未改。

逐支本機實跑驗證 100 支（plain Chromium 58＋條件式 27＋正規化抽樣 15）：
綠 63 支，其中 51 支（本機並行負載下 ≤50 秒、整組重跑再驗證）納入 browser 組；
11 支綠但慢（>50 秒）暫不納入，避免部署時間膨脹；紅燈/timeout 30 支
不納入、不改產品行為遷就；5RTools 快照 SKIP 綠不納入（CI 無快照、
納入無守護價值）。閘門外剩 184 支，含正規化後尚未逐支驗證 83 支、
非 env-aware browser QA 47 支，後續批次再擴充。
整組串接重跑（第二次驗證）時 qa-shop-stores-browser 下載檔名斷言
（download.suggestedFilename）本機 headless shell 下失敗，與
qa-xlsx-character-export 同類環境差，已剔除不納入；browser 組定版 60 支。
