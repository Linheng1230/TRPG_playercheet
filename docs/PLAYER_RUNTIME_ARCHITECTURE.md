# D&D 一體化冒險者平台：共同產品架構

> 本節為 2026-12-11 跨施工線共同目標與介面契約。下方 2026-11-04 計畫保留為歷史背景；其中建議另建 Supabase、階段與期限均不代表現行架構或部署狀態。實際版本、權限、Owner、租約及驗收以正式來源、最新 Issue／PR 與執行結果為準。

## 產品目標與入口

既有創角網站是玩家與 GM 的共同入口，使用既有帳號、視覺系統與共用元件；5Rtool 維持獨立進階查閱，同時提供共享規則來源、索引與搜尋能力。玩家應能從新手引導、創角與雲端存取，進入戰役、規則查詢、聊天、角色卡擲骰、冒險、戰利品、生活技能與升級。GM 在同站依伺服器授權管理戰役、已分享角色、事件及工具。既有網址、書籤及舊角色存檔須相容。

資訊架構涵蓋首頁、新手引導、我的角色、我的戰役、規則百科、生活技能、跑團工具、GM 工作台、全站搜尋及帳號／雲端管理；手機導覽依使用情境分層，不要求十項平鋪。

## 單一資料與共享契約

- 沿用現有 canonical 角色 schema、計算、serialize／deserialize、角色卡及 Convex 雲端角色庫；創角、升級、跑團、HP／法術位／資源、裝備、生活技能、GM 讀取、JSON／PDF 均使用同一角色資料。離線快取不得成為第二份權威角色。
- 雲端同步須具明確儲存狀態、跨裝置讀回、版本與衝突保護、斷線重連及舊存檔相容；未確認乾淨本機資料不得以雲端靜默覆蓋。真實 Brave／Chrome 個案應先確認同一角色的雲端 revision，不能由合成測試宣稱真人驗收。
- 沿用 Convex、現有身份與戰役成員／分享權限；不新增第二套後端、登入或角色資料庫。GM 預設只讀已授權角色，撤銷或離團後應失去存取。完整 GM 角色卡與法術卡重用玩家端元件，操作修改須有伺服器授權及紀錄。
- 規則資料使用既有 5Rtool／創角站來源契約、穩定 ID、來源、版本與適用模式；共同術語依既有核准來源及正式規則／勘誤。搜尋支援繁中、簡中、英文及既有別名，以分片、按需載入與快取控制成本；受限資料不進未授權公開索引。禁止整站 iframe 或手工複製另一套規則庫。
- 保護 2014、2024、2024 房規與 WoW DLC 模式隔離；戰役及角色的相容性由既有規則與授權判定，查詢其他版本不得靜默改變角色規則。WoW 私人 Provider、內容授權和既有 Owner 持續沿用。
- 搜尋入口在新手引導附近，支援 Ctrl+K，並在角色卡、跑團、戰役及 GM 工作台可用；選擇結果應在目前上下文展開既有規則／法術／物品／怪物卡，完整查閱和篩選另可進百科。不得以切離目前跑團頁的目標跳轉冒充原地展開。結果含穩定規則 ID、來源、版本和模式；覆蓋範圍與未支援類別須如實標示。
- 擲骰沿用兩站既有共用核心及角色實際數值；戰役中的公開骰應自動進入該戰役事件流，戰役外維持本機。正式戰役骰須由伺服器產生或以可信機制驗證；若階段候選僅上報客戶端結果，必須明示限制，不能宣稱已達正式可信骰要求。私人骰、GM 暗骰及洞悉房規必須在伺服器端限制可見者，禁止先傳給未授權玩家再隱藏；洞悉房規只在適用房規或明確啟用的戰役中生效。
- 聊天沿用 Convex 戰役成員與角色分享授權，事件應有穩定 ID、戰役、發送者、適用角色、類型、伺服器時間及可見範圍；需支援分頁、即時更新、冪等、速率限制和斷線重連，禁止傳送完整私人角色 JSON。

## 接收與發布順序

1. 保留已發布的新手旅程和既有玩家功能，優先確認原生存檔、雲端 revision、跨瀏覽器同步與衝突保護。
2. Cloud 原 Owner 整合角色分享、GM 可讀卡與撤銷；先完成隔離環境及伺服器權限、回復與雙身分驗證，再依現有 backend-first 發布門檻處理。先前正式 Convex 安全拒絕、#96 的 G4/G5 與 #243 的發布保留仍有效，不得從其他路徑繞過。
3. 共用搜尋可平行處理，但不得搶共用入口租約；團務即時事件依角色分享及伺服器授權完成後接入。房規、WoW、生活技能與配方依既有來源、核准狀態與 Owner 合法接收，不啟用尚未採用的規則或受限內容。
4. 每條施工線在原 Issue／PR 提供其可修改範圍、來源、共用元件、資料契約、候選 SHA、接收者、驗收證據及未完成項；已通知、已接收與尚未接收分開記錄。此文件不是第二份狀態總帳，也不代表任何 Owner 已接收。

## 工作台與生活技能的交付邊界

桌面工作台提供可收合的隊伍／角色／聊天三欄；手機以角色、隊伍、聊天、規則、背包等分頁或抽屜操作。GM 應能查看全團與單個原生角色卡、個別或一鍵開啟分頁，並如實處理彈窗阻擋。兩者共用現有美術、可讀性與繁中術語，320／390／1440px 以實際操作驗收。

生活技能沿用已核准的採集、煉金、附魔與製作分類及既有單一背包；以治療藥水為第一條完整案例，驗證採集、材料入庫、配方資格與必要 GM 核准、冪等扣料、成品入庫與使用。未採用配方保持關閉；Foundry 備團與進階地圖不構成網站基本多人功能的前置條件。

涉及角色、規則或 UI 的變更必須依 PROJECT_RULES 的 Change Propagation Gate 驗證相關創角、角色卡、存檔／升級、JSON／PDF、既有模式及其他消費端；正式完成須包含實際發布版本與真人操作路徑，不以 mock、單一瀏覽器或 PR／CI 成功替代。各線既有 Release Gate、Failure Gate、租約與資料安全要求持續適用。

---

# 5R Player Runtime — Implementation Plan (2026-11-04)

## Goal and reference
One character built once, then usable from any signed-in phone/desktop for live play, leveling, resource tracking, resting, lookup, and PDF/JSON export.
Feature reference (read-only): DND 5R 萬象無常 v1.4.1, Google Sheets id 1L5XYBK2l945F5n8N45B6xgtZSbKpAMZpsyF_Tl-mim4. Reference tabs: 角色卡, 角色速查表, 法術, 裝備物品, 背景故事, 跑團紀錄卡, 角卡數據, 加值設定.
This spreadsheet has custom/homebrew mechanics; do NOT treat them as official PHB2024 rules.

## Verified existing implementation
- Static GitHub Pages entry: index.html; existing localStorage roster/getRoster/saveCurrent/autoSave/loadChar.
- serialize()/deserialize() already cover character choices and S.play (hp, hpMax, thp, hd, death saves, inspiration, res, resMax, custom, notes) and S.slotsUsed.
- Existing PDF and JSON exports and spells/skills lookup must remain functional.
- Current local worktree contains unrelated uncommitted player-reference zh edits; protect them.
- PROJECT_RULES.md 7.14 currently prohibits runtime resource operations: user explicitly supersedes this product boundary, but canonical rules and validation constraints remain.

## Stage 0 — 11/14 體驗團前必須完成：獨立本機角色 Runtime
Stage 0 的目標不是帳號系統，也不是跨裝置同步；目標是讓每位玩家可以直接用自己的手機，可靠地建立、開啟、保存並在實際跑團中操作角色。

### Scope（11/14 前必做）
- 每位玩家使用自己瀏覽器的 `localStorage` roster；不需登入、不需雲端、不需 GM 帳號。
- 手機可完成：開啟既有角色、查看角色核心數值、法術、能力與裝備，以及回到角色清單切換角色。
- 跑團狀態必須可手動修改並保存：HP、HP Max、THP、Hit Dice、死亡豁免、靈感、法術位、明確的職業／特性資源與玩家筆記。
- 所有 Stage 0 runtime state 必須走既有 `serialize()/deserialize()` 契約，不建立第二套角色資料模型。
- 重新整理頁面、關閉後重開瀏覽器，角色與 runtime state 不得遺失。
- JSON 匯出／匯入是 Stage 0 唯一正式備份、救援與跨裝置轉移方式；匯入後必須保留相同角色選擇、法術與 `S.play` / `S.slotsUsed` 狀態。
- PDF 匯出與現有創角、升級、法術／技能／規則查詢不可因 Runtime 功能而退化。
- 正式 GitHub Pages 必須可從玩家手機直接連線；至少以兩個彼此獨立的瀏覽器 profile 驗證角色資料互不污染。
- 11/14 前不做自動戰鬥結算、自動擲骰、自動扣資源、自動套狀態；Stage 0 只提供玩家明確操作的狀態追蹤。
- 短休／長休若尚未有 canonical recovery metadata，先不做自動恢復；寧可手動調整，也不得猜哪些資源應恢復。

### Explicitly deferred（11/14 後）
- 登入／登出。
- Supabase、Postgres 或其他雲端資料庫。
- 手機與桌機自動同步。
- GM 共用讀寫權限。
- 即時訂閱、多人同步、衝突合併。
- 自動短休／長休恢復引擎。
- Inventory transaction / campaign shared state / audit event stream。

刪除瀏覽器資料仍可能清除角色，因此體驗團前必須要求每位正式角色至少完成一次 JSON 備份。現有專案授權聲明維持原狀，不因 Stage 0 擴充推定額外商用或開源權利。

## Recommended architecture (later, only for automatic cross-device sync)
Keep existing 5R builder/canonical rule engine and static hosting. Add a thin sync adapter and managed auth/storage backend rather than a second character engine.
Preferred first implementation: Supabase Auth + Postgres JSONB character_snapshot with RLS. Use current serializer as payload contract with schema_version, revision, updated_at, and owner_user_id. No service-role secret in client.
Tables: characters(id uuid, owner_user_id uuid, snapshot jsonb, schema_version int, revision bigint, updated_at timestamptz); optional character_access(character_id, user_id, role) for GM; character_events for audit/log later. Enable RLS and least privilege.
Keep localStorage as offline cache/draft only; cloud is authority for signed-in character. Migration: existing local character -> explicit one-time cloud import preserving source backup.
Revision-based compare-and-swap: save only against expected revision; on conflict show review/reload (never silent last-write-wins). Offline queued commands must be deduplicated and replayed with conflict checks.

## Modules and user flows
Stage 0: local roster → open/create/import character → mobile play state → auto/manual local save → reload/read-back → JSON backup/recovery → PDF/JSON export.
P0（11/14 後）: login/logout, list own cloud characters, resume/create/import, cross-device persistence, tenant isolation.
P1（11/14 後）: enhanced mobile play view with Overview/Combat/Spells/Inventory/Journal, audit trail and richer explicit resource controls.
P2（11/14 後）: canonical 2024 short-rest/long-rest engine with recovery annotations and tests; spell preparation/learn/replace eligibility; lawful mastery swap timing.
P3（11/14 後）: GM shared read permission, optional write permission, near-real-time subscription, campaign notes, inventory transactions and other enhancements.
Use canonical English IDs for saved rules choices; display Traditional Chinese + English names and searchable aliases, including Animal Handling (動物馴養/馴獸) as one skill, not duplicate skills.

## Stage 0 acceptance gates — 11/14 Release Gate
1. **Local persistence**: 建立或匯入一隻正式角色，修改 HP、THP、死亡豁免、靈感、法術位、至少一種 class/feature resource 與 notes；reload 後全部 read-back 相同。
2. **Independent players**: 兩個獨立 browser profile 各保存不同角色；互相不得看到或覆蓋對方 roster。
3. **JSON recovery**: 將正式角色匯出 JSON，在另一個乾淨 browser profile 匯入；角色 stable identity、choices、spells、`S.play`、`S.slotsUsed` 必須一致。
4. **Creator round-trip**: Creator → Final Sheet / Play state → Save → Reload → Level up → Save → JSON export/import → PDF，不得遺失已選物種、背景、職業、子職業、技能、專長、武器掌握、法術與 runtime state。
5. **Runtime isolation**: 手動修改跑團狀態不得反向改壞 canonical 角色規則資料；HP／資源 state 與角色建構資料需保持清楚分離。
6. **No unsafe automation**: Stage 0 不得自動消耗或恢復未具 canonical metadata 的資源；任何休息／資源調整若無可靠規則支援，維持玩家手動操作。
7. **Mobile usability**: 390x844 實際 browser render 無整頁水平 overflow；核心角色數值、HP、法術位、資源控制、法術／能力查詢按鈕可正常操作，正文不得低於專案 readability gate。
8. **Desktop regression**: 1440x900 創角、角色頁、法術／能力查詢、PDF／JSON 匯出仍正常。
9. **Data safety UX**: 角色頁或 roster 必須清楚提供 JSON 匯出入口；體驗團使用的正式角色都需至少產生一份可重新匯入的 JSON 備份。
10. **Regression**: 跑相關 targeted tests、full character matrix（涉及 progression 時）、save migration fixtures、player-reference UI，以及 `git diff --check`；任何必要 Gate FAIL 不得 Release。
11. **Live deployment**: merge/deploy 後必須確認 source → main → GitHub Pages parity，重新從正式 URL fresh-load；不得以 local PASS 代替線上驗證。
12. **Fresh-client UAT**: 至少一台實際手機與一個獨立桌面／瀏覽器 profile 從正式網站完成「開角色 → 改 runtime state → reload → JSON 備份」完整路徑後，Stage 0 才能標 DONE。

## Later cloud/runtime acceptance gates
跨裝置登入同步、tenant isolation、revision conflict、GM visibility、自動 rest recovery 等 Gate 保留給 P0–P3；不阻擋 11/14 Stage 0 Release。

## Boundaries
No modification to reference Google Sheet. No login credentials/secrets committed. No purchase or cloud activation without user permission. No production migration until backup, schema migration, and rollback tested.
