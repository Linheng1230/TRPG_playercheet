# 跑團桌 Convex 後端部署檢查清單（2026-12-21）

狀態：**後端尚未部署**。前端（cloud-vault bundle）已含跑團桌 UI；後端函式未部署時，
`TableBoundary` 顯示「跑團桌尚未啟用」，角色分享與 DM 團員角色不受影響。
本文件是部署前準備，不代表已部署、已上線或已真人驗收。

## 部署前（本機，零正式寫入）

- [x] `cd cloud-free && npm ci && npm test` 全綠（含 campaign-table 可見性矩陣、
      秘密訊息洪流不吃公開歷史視窗回歸、戰利品 GM-only）。
      （2026-12-22 本機驗證：18 檔 172 測全綠。）
- [ ] `npm run typecheck` 全綠（2026-12-22 本機驗證通過）；`npx convex codegen`
      需 `CONVEX_DEPLOYMENT` 設定（使用者登入）才能跑，尚未驗證
      `convex/_generated` 無未提交差異。
- [ ] schema 變更僅為新增索引 `by_campaign_visibility`、`by_campaign_author`
      （additive，不改既有欄位、不需資料遷移）；確認無刪除/改名欄位混入同一批。
- [ ] 確認 Convex 專案仍為 Free 方案；達用量上限只停止服務，**不得自動升級/付費**。
- [ ] 確認部署目標是正式 deployment（非 staging `scintillating-hornet-218`），
      且前端 bundle 的 `VITE_CONVEX_URL` 與目標一致；staging URL 不得出現在正式 bundle。
- [ ] 部署順序：**先後端、後前端**。前端先行時使用者只會看到「尚未啟用」降級畫面，
      不會崩潰，但仍應避免；後端先行對舊前端無影響（新增函式/索引）。

## 部署後煙霧測試（合成帳號，不用真實玩家資料）

以 GM、團員 A、團員 B、非團員四個合成帳號逐項驗證，結果記錄證據再宣稱啟用：

| 情境 | GM | 團員 A（作者） | 團員 B | 非團員 |
| --- | --- | --- | --- | --- |
| 公開聊天/骰 | 可見 | 可見 | 可見 | 不可讀（NOT_MEMBER） |
| 私密（gm）骰 | 可見 | 可見 | 不可見 | 不可讀 |
| 秘密（secret）骰 | 不可見 | 可見 | 不可見 | 不可讀 |
| 新增/分配/移除戰利品 | 可操作 | GM_ONLY | GM_ONLY | NOT_MEMBER |
| 分配給非團員 | NOT_MEMBER 拒絕 | — | — | — |

- [ ] 骰面與總和不一致的 `postDice` 被伺服器拒絕（INVALID_DICE_ROLL）。
- [ ] 團員 B 連發 250 則秘密訊息後，團員 A 仍看得到先前的公開歷史
      （視窗為「最近 200 則可見訊息」，不是最近 200 則全部訊息）。
- [ ] 離線時前端顯示離線提示、草稿保留、送出停用；恢復連線後可正常送出。
- [ ] 手機寬度（320/390px）底部導覽與骰子抽屜可操作、無水平溢出。
- [ ] 撤銷分享/退團後，該團員立即失去跑團桌讀取權。

## 回滾

- 後端：Convex 部署可回退至前一版函式；新增索引保留無害，不需刪除。
- 前端：cloud-vault bundle 保留舊 hash 資產，HTML 指回舊 bundle 即可；
  後端未部署/回退時前端自動降級為「跑團桌尚未啟用」，不影響角色庫與分享。
- 回滾不刪除已寫入的 `campaignMessages` / `campaignLoot` 資料。

## 驗收分級（不得混稱）

- 本機：vitest + `tests/qa-campaign-table-5r.js` + pages 部署閘門可本機跑部分。
- CI：GitHub Actions 對上傳 commit 的實際結果。
- 正式站：部署後以合成帳號在正式站跑完上表煙霧測試。
- 真人：GM + 至少一位真實團員實際跑團使用後才算真人驗收。
