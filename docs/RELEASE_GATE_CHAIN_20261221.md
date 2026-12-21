# 部署閘門串接（pages.yml 替代守護）

## 背景

GitHub App 無 Workflows 權限，含 `.github/workflows/pages.yml` 的批次上傳會回 403。
2026-12-20/21 各批新增的 QA 因此無法直接加進 pages.yml 步驟，只能本機跑，
部署閘門實際不會執行它們。

## 方案（擇優合併、不共存兩套）

清單只維護在 `tests/qa-release-gate-chain.cjs`，由既有閘門已執行的測試串接呼叫：

| 組別 | 掛載點（既有閘門步驟） | 內容 |
|---|---|---|
| node | `tests/qa-shop-market.js` 結尾（閘門早期純 Node 步驟） | 材料、跑團桌、圖鑑段落、製作目錄、專長整合/目錄（6 支） |
| browser | `tests/qa-pages-artifact-race.cjs` 結尾（Prepare artifact 之前，Playwright 與 127.0.0.1:18766 伺服器已備妥） | WoW 模式隔離、SRD 配方端到端、加值來源、創角關鍵路徑、短手機快速操作、專長瀏覽器流程（6 支） |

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
