# Google Sheets 單向角色卡同步（B 方案）

狀態：候選、未啟用；從既有 XLSX 匯出及 Issue #188 跨頁資料整合延伸。網站及雲端角色庫仍為唯一正式角色來源，不建立另一套規則計算。

## 操作與資料權限

- 建立：玩家選擇已確認可複製、無角色個資且授權範圍適當的 V5.5.1 原生 Google Sheets 母版，透過本人 OAuth 與 Drive 檔案選取授權，複製至玩家自己的 Drive。保留原作者署名、31 個工作表、原生格式、驗證、核取方塊及非網站管理的公式。不得把玩家現有角色卡用作全體母版或修改它。
- 連結：以網站已驗證 owner + 原有角色 stable ID 識別一份試算表；使用 Drive appProperties / 私人連結紀錄（不進 GM share 或可攜 Save），跨裝置查回同一檔案。只有實際已授權完整搜尋成功且無連結才可以建立；不以顯示名稱作 key。不因暫時網路或權限錯誤建立副本；多筆、刪除、權限失效時提示並停止更新。
- 更新：玩家在網站儲存角色後，若該角色已開啟同步且目前 session 有有效授權，使用已提交的 revision 更新同一 spreadsheetId；初版亦提供手動更新。僅同步網站管理的欄位；保留獨立筆記、原有格式及未管理工作表。Google 不寫回網站。若玩家編輯受管理欄位，須清楚說明下次同步覆蓋。
- Token：使用 Google Identity Services 最小 drive.file 權限及明確使用者操作；既有 Google 登入與 Drive 授權不可混同。新增 API 權限需 Google Cloud 設定驗證。不得使用其他人的 token、儲存 token 至 Save/localStorage/公開檔、擴大成全 Drive 存取。Token 到期後停止寫入、保留網站存檔、顯示待同步及重新授權按鈕；本階段不建置背景 refresh token 服務。
- 安全：所有請求必須來自當前 owner 的 canonical snapshot；API 以明確型別寫入玩家文字（不當作公式）。正式 transport 尚須處理多裝置 revision/CAS、每角色單一寫入、錯誤重試與 copy 結果不明時的 readback。不得自動分享連結、變更母版或覆蓋 GM 已分享的資料。實際 Google file identity、owner、revision 及必要儲存格 readback 一致才能標記同步完成。

## 正式資料契約

既有 assets/character-sheet-xlsx-export.js 的 ensureExportData / spellData 是現有匯出 collector；候選已提供 CharacterSheetProjection5R.collect()，XLSX 與 Google Sheets 測試共同讀取同一份 detached snapshot，非另一套規則。法術位統一使用 playStatusSlots() 的 key/level/max 與原有 slotsUsed[key]，施法資料使用 playStatusSpellcasting()。Issue #188 的完整生物實例、條件式裝備等其他缺口仍待處理。角色卡與跑團基礎數值 vs 明確標示的臨時效果應保有不同語意。

原 V5.5.1 角色參考未修改；已建立私人母版候選、清除個人儲存格並確認保留 31 張原始工作表，未公開分享。另建獨立私人 QA 副本，新增一張隱藏同步資料表。浮動立繪／Token 尚未完整確認，使用者已於 2026-12-03 明確確認取得 V5.5.1 母版使用權；母版授權不再是本工程的禁止項目或待確認發布關卡。保留原作者署名，依已取得授權範圍使用；不因此自動變更私人檔案分享權限。Google OAuth 候選 PR #165 尚未合併，本階段未接 production OAuth；實際 Sheets 寫入僅由已授權的私人測試連接器操作，不是網站登入或正式同步。

## 已查核的核心欄位

角色卡工作表：
- C7 / P7：角色名稱 / 玩家名稱。
- G15:G20 / J15:J20 / Q15:Q20 / W15:W20：六屬性、調整值、熟練勾選及豁免。
- X27 / AA27 / AB25：目前 HP / 上限 / 暫時 HP。
- AN27：AC；AI27：先攻（AF27 既有公式指向 AI27）；AY18：速度；C46：被動察覺；C47：熟練加值。

參考母版某些公式自行以裝備欄名稱判斷防護斗篷等效果，不能保證與網站已同調副本、條件式加值或其他擴充規則一致。候選 planCore 將網站衍生值寫入固定的「網站同步資料」工作表，已核准的衍生欄位以單純公式參照該值；保留其他公式、格式與資料驗證。任何新增／替換公式均須明確欄位所有權與依賴驗證；不得宣稱原公式全數不變。

現有候選 assets/google-sheet-sync-5r.js 產生 34 欄核心預覽；includeSkills=true 時增加 18 技能加值及 18 熟練標記，共 70 欄。以 canonical rawName 對應 V5.5.1 技能列，不另算技能。API-shaped 更新計畫、同檔身份解析及讀回比對不發送 API、不存 token、不在 index.html 載入。明確 previewOnly=true、readyForLive=false；不是可發布完整角色卡。

## 後續候選：原生法術位同步（不包含在 PR189 底層發布）
- V5.5.1 原生 26 個法術位格：G7:J7、G8:I11、L7:M8、L9:L10、J13:M13。以既有 collector spellStore.slots 的 key/level/total/used 為唯一真值；普通環位與 pact 分開。版面容量不足、重複 key、超用、無法辨識的條件格式或原有筆記時拒絕產生更新，不默默遺漏。
- 管理區內有可用法術位才保留 BOOLEAN 核取方塊；勾選明示已消耗。未有的法術位取消驗證與數值，保留其他格式並用原版深色遮罩。H13 顯示網站契約魔法環位。只移除精確覆蓋 slot 格的 22 個原有 D12/D13 等級條件格式，保留其他 2 條條件格式。管理標記 F6 note；第二次不再移除格式。專用 QA 資料列自 core plan 末端（目前 rowIndex 74）開始，依需求擴張隱藏表而不覆蓋先前欄位。
- 私人 QA 原生試算表，從實際 2014 法師3／邪術師3 collector 取得兩次消耗值：l1 2/4→4/4、l2 1/2→0/2、pact(二環) 1/2→2/2。每輪 26 格（8 有效、18 不存在）、30 項隱藏 level/total/used、H13、F6 與私人筆記讀回 PASS；其他 2 條 CF 保留。Google API metadata 已驗顏色及 BOOLEAN；未驗最終人眼畫面，不是公開站同步。此為局部法術表測試，同一 QA 檔的主角色卡仍為前次 2024 角色，不能宣稱已完整同步此兼職角色。
- 已新增 planCoreWithSlots，同一 canonical snapshot / identity / revision 的一個原子 batch，core 與 slot data 不重疊；同一私人 QA 檔 revision3/4 實際各送出 100 個 request，主卡70、簡卡40、法術位26、隱藏 slot data 30 項共166/166 每輪讀回一致，私人筆記保留。兩輪同為合成 2014 法師3／邪術師3。正式 transport 仍須驗證角色、資料表與 CF/notes 的 precondition，確保多人／跨裝置鎖及實際 Google OAuth。原有 D12/D13 與施法 DC 等尚需完成正式映射；不得將局部 slot PASS 當作全法術表 PASS。
- 此候選獨立於 PR189 exact 9b259f2 發布，不阻塞已驗收底層整合。

## 同檔更新 transport 候選（未接正式 OAuth）
- assets/google-sheet-transport-5r.js 使用固定 Google Drive v3 / Sheets v4 API origin，僅接受記憶體中的明確授權 access token，不做登入、保存 token、檔案複製、分享、背景重試或載入正式網站。
- 已存在的同一檔案才可更新：驗證 Drive id、ownedByMe、canEdit、mimeType、trashed、appProperties owner/character 與既有隱藏表 A1:B4 綁定；拒絕母版、錯 owner、舊 revision、缺少權限或不符版型。隱藏表 revision 作已寫入版本，不另寫一份 appProperties revision。
- withExclusiveWrite 由既有雲端角色庫 owner 提供經驗證的角色 snapshot/revision 及真正跨裝置的排他鎖，assertCurrent 應在整段更新中驗證鎖與 revision。現階段僅為待整合的介面契約，沒有假稱已具備 CAS；Google batchUpdate 原子性不等同跨裝置 CAS。不能使用測試 callback 當正式 coordinator。
- 相同 revision 僅讀回，不重寫；網路結果不明確也不盲目重送，必須確認原檔主卡、簡卡、法術位核取方塊、隱藏資料與 revision 皆一致。回傳 previewOnly=true、readyForLive=false。沒有 Google 授權或正式實際 API 驗收。
- node tests/qa-google-sheet-transport-5r.cjs：錯 owner、錯隱藏綁定、舊 revision、鎖失效、母版、自動重複寫入、模擬寫入成功但回應遺失、未提交、讀回差異、OAuth 401 與固定端點驗證。測試為 mock，不冒充實際 Google API。
- Google 官方規格：https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/batchUpdate 、https://developers.google.com/workspace/drive/api/reference/rest/v3/files 、https://developers.google.com/workspace/sheets/api/scopes 。

## 最新裁決：V5.5.1 原有乾淨母版唯一主線（2026-12-03）
- 使用者再次明確確認 V5.5.1（31 原有工作表）才是指定乾淨母版。保留原生完整母版與既有私人 QA 副本，禁止重新設計、降版或另建同義母版。V4.8.5 14 頁成果僅作舊版相容；v0.1/v0.2 原型均擱置。原有母版仍私人、未改動，浮動立繪/Token 與乾淨資料驗收待完成。使用者已確認取得 V5.5.1 母版使用權，解除原母版授權阻擋；依本文件操作與資料權限進行正式整合。
- planV551WithProfile 以同一既有 collector、同一 revision / atomic batch 增加 15 個主卡/法術表欄位（含原有 AL20 SUM 的結果讀回），另有15個隱藏資料鍵值。以實際母版選單值精確對應，聖武士/邪術師等只做名稱 alias；2014 既有 classSummary 嚴格解析且驗總等級、最多三職，2024 單職；不支援的規則版、錯配施法 profile、缺少/歧義選項、超出容量直接拒絕。此為既有 collector 的暫時展示欄映射，尚待共享 owner 提供穩定 class entries（該 collector 正有其他 owner lease，未修改）。
- 同一既有私人 V5.5.1 QA 檔 revision5/6 實際寫入116/115 requests，70主卡+40簡卡+26 slot 格+30 slot metadata+15 profile+15 profile metadata=196/196 每輪零差異。2014 合成法師3/邪術師3（總6），DC14/命中+6 各自讀回，第三職空白、人類/侍僧下拉保留、HP41→36，私人筆記未覆寫。實際瀏覽器10組單職與兼職 profile 及610項舊 core 比對 PASS。僅欄位映射、未驗證整份 2014/2024 特性正文或子職業/血脈；未接 transport 新 profile 讀回、正式 OAuth 或跨裝置鎖，不啟用玩家端。
- 仍需補子職業、血脈、角色設定、專長及完整職業特性、裝備、法術清單、職業資源、召喚物/立繪。未有合法選單身份時不自行改資料庫或開啟來源選項。

## 歷史裁決（已由上方 V5.5.1 取代）：V4.8.5 乾淨 5R 母版（2026-12-03）
- 停止重新設計 C 的獨立角卡版型，v0.1/v0.2 僅保留為未採用原型，不列為發布前置。以使用者原有、已改造 5R 的 v4.8.5 原生 Google 乾淨母版為主，14 張原有工作表（包含 5R創角設定、5R職業進程、5R戰鬥資源、5R完整特性規則）；既有 XLSX 8 張工作表的 mapCharacter 作欄位語意對照，不取代原生 14 頁母版。保留原作者署名、版面、非受管理區公式與下拉、手動團務紀錄；不公開分發未獲授權母版。
- planOriginalCore 沿用 planCore 的 canonical 數值與 typed batch，只映射原母版的 70 個核心／技能位置；獨立 schema dnd5r-v485-5r-core-v1 防止套錯 V5.5.1 版型。資料與角色綁定存於隱藏同步頁，不另算規則。私人 QA 完整複製14頁後新增隱藏資料頁；第一輪原生讀回主卡70/70、角色簡卡47/47，核取方塊及下拉仍在。來源母版未寫入。
- 既有 5R創角設定及戰鬥資源有獨立規則公式；後續必須接網站 canonical 職業、物種、法術位、資源及所有角色資料，不能以核心70欄的 PASS 宣稱完整相容。新 schema 的 transport、OAuth、權限與真實 UI 仍待；B 保留其他已驗證合法母版相容。

## B / C 雙母版發布路線（歷史決策；C 獨立重畫已被上述裁決取代）
- B：玩家自行提供有權使用的乾淨母版，以已知 schema 的明確 adapter 運作；首個支援候選 V5.5.1。未驗證版型、其他未獲授權母版、含私人角色資料時停止，不猜儲存格、不提供第三方母版下載、不修改來源母版。
- C：獨立原創「冒險者卷宗」v0.1，9 張原生工作表，contract=dnd5r-owned-v1。未複製第三方版型、規則庫、圖片、私人資料；角色總覽、屬性與技能、法術資源為網站同步管理區，其餘職業/特性、裝備、法術清單、生物預留未同步，冒險筆記僅玩家手動維護。同步契約記錄 schema、account、character、revision。母版保持空白未綁定、私人存取；不將 ID 寫入公開 repo。
- assets/google-sheet-owned-template-5r.js：以既有 coreValues/skillValues/slotValues 對應獨立版型，不另算規則，明確拒絕錯誤 schema、權限確認缺失、錯 owner/角色及舊 revision。兩種模板共用同一 canonical projection，選擇器只接受已註冊的 schema，不宣稱任意試算表可直接同步。
- 原創版 70 核心欄位＋30 法術資源欄位＋1 revision；私人 QA 副本兩次真實 Google API 寫入 101/101 每輪一致，HP23→18、AC19→21、pact消耗1→2，公式開頭的玩家文字原樣保存，私人筆記未覆寫。原生母版9頁、配色、欄位及空白綁定讀回；Google 視覺驗收尚待。此為合成 snapshot 的 connector 實測，非網站 OAuth 或跨裝置鎖正式驗收。
- 後續整合新 adapter 與既有 transport、雲端鎖、Google Picker/OAuth、完整角色欄位及公開 UI。母版的法術環位是展示網站結果，不以公式獨立計算。B 的其他第三方母版使用權由玩家確認；指定 V5.5.1 已由使用者確認取得使用權。C 為已擱置歷史原型。

## V5.5.1 法術表與同檔 transport 整合
- 2014 施法 metadata 缺失是 file:// 測試阻擋 fetch，不是已確認的正式站資料錯誤；使用隔離 HTTP 並等待既有 SPELL_META14 載入，六道法術的時間、射程、構材與持續時間正常。未更動共用資料庫或其他 owner 的 exporter。
- 既有法術表十個環級區段、72 列、14 個欄位由 canonical active rows 同步（1008 格），另20個標題；使用實際 503 筆母版名稱索引及各環篩選，僅作身份／選單映射，不使用母版自己的法術機制查表。保留版型、格式、名稱及來源下拉；僅管理欄位的值／原 lookup 公式改用網站資料。C40 缺失 BOOLEAN 一次性修復。標題「已選用」涵蓋已準備、已知、授予法術，不等同資源尚可施放；「構材說明」保存原 canonical 構材文字，不假定都有成本。
- 來源無對應選單時使用母版已有「其他」，保留完整來源 origins 於效果欄。未知、歧義、欄位缺失、不完整規則 metadata、超容量拒絕寫入，不靜默丟失。法術書（未準備的習得法術）尚未同步。
- 同一私人 V5.5.1 QA 檔 revision7/8，原生 atomic batch 276/275 requests；兩次各1028/1028法術欄與標題讀回。第二次6→5道法術，原迷蹤步名稱清空且核取取消；私人筆記未覆寫。完整 transport verifier 以實際 rev8 Google 資料驗證1224個欄位及216項驗證規則，舊有196項均保留。2024聖武士固定授予至聖斬與尋獲坐騎，以既有真實 collector fixture 與 native 名稱索引做本機映射 PASS（非原生2024寫入）。Google native 格式 metadata 檢查，尚無此輪實際畫面驗收。
- transport 已改用 planV551ActiveSpells、原生選單與欄位 preflight；包含 profile/active spell readback、版型錯誤及法術資料不一致的 mock regressions。仍未接正式 Google OAuth、真實 cloud exclusive coordinator 或公開操作入口。保留 previewOnly/readyForLive=false；原31頁母版未寫入，無公開模板發佈。

## P0｜Google 登入與跨裝置同步發布（2026-12-03）
- 使用者要求先發布並驗證原 Google 登入與同步防護；原 V5.5.1 31頁主線及已取得使用權維持，其他映射暫緩。原 Google 身分登入沿用 PR165 與同一 Convex 帳密/角色庫，不另建帳號系統或資料庫。Google 檔案授權與身分登入為兩件事。
- 原 PR165 舊版 492591a 24/24 CI；接上 main f8fc873 後候選 cb5f3fa，64/64 本機測試、前後端 typecheck、241檔 portable package PASS；推送原分支並等待該 exact HEAD 新 CI。正式 Google callback 實測 HTTP404，尚無 Google 登入 LIVE。既有 production OAuth 設定依先前使用者確認，不讀取或輸出 Client Secret。仍需實際核對正式環境設定、獨立安全 release clearance、backend-first release、Google 同帳號/兩裝置真人驗收；不得重試或繞過 PR84 的歷史平台拒絕。PR165 與本同步 PR 分開發布。
- 試算表 GIS 授權候選 assets/google-sheet-oauth-5r.js：最小 drive.file、Token 僅暫存記憶體、取消/拒絕/逾期/帳號切換、遲到 callback 防護，無公開入口、無實際 Google consent。Server-side OAuth 若採 code model 須完成正式 code exchange、CSRF/redirect 與 session 綁定驗收，不能將 browser token mock 視為完成。
- cloud-free 新增 googleSheetLinks 獨立 table 與 internal-only reservation/dispatched/uncertain 交易鎖。每角色單一 file；每 file 只屬一角色；以伺服器驗證的 owner + docId 雜湊作穩定 identity，原角色 revision 與原文同時檢查。Google API dispatch 前使用交易 mutation，已送出或結果不明不得靠 TTL／客戶端自行清鎖。Google 寫入中若角色又存新版本，保留 pending until verified，回傳 syncPending 而不宣稱最新版本已同步。
- googleSheetCoordinator 為未註冊公開 endpoint 的可信伺服器 helper；沿用既有 transport，先查 owner/hidden identity，再鎖定、送出、完整讀回、釋放。Snapshot 必須由可信 canonical collector 對同一 originalJson 生成並驗證；未完成公開入口/可信 snapshot 與 token 接線、首份檔案建立/綁定、安全的不確定狀態復原流程、真實雙裝置 UAT，不得啟用。
- 最新本機68/68（含10組 Convex transaction + coordinator tests；convex-test 使用真實 handler、合成 auth 與 Google mock）、前後端 TypeScript、GIS、原 core/active spell/transport regression PASS；沒有實際 production backend mutation、Google token 或玩家資料。原 rev8 1224/216 實際 Google 證據仍有效但不可替代 OAuth 與跨裝置驗收。保留 previewOnly=true/readyForLive=false；不公開私人母版 ID。

## 完整 Release Gate

- 乾淨原生 V5.5.1 母版：驗證所有 31 張工作表、隱藏資料與公式／圖像／筆記、隱私、複製可用性、實際 Google OAuth scope。不得把任何個人工作表 ID 或角色內容嵌入公開網站。
- 延伸共用 projection：2014／2024 職業、等級、物種、背景、專長、技能、職業選擇、語言工具、武器、物品、裝備同調、法術、法術位／免費次數、生命骰／資源、所有獨立生物實例、背景、立繪、跑團狀態。現有版型只容納部分職業／武器／生物時，擴充清楚列出資料或明確阻擋；不得只取第一筆。WoW 規則依既有合法私人 provider，不公開付費內容。
- 使用 Google Sheets 原生公式有效值讀回，而不是只看 HTTP 成功。主卡、簡卡與關聯 tab 數值、選項、核取方塊、原生格式要符合網站。
- 使用兩個隔離測試帳號走實際建立、修改、同步、角色切換、同 URL、重登、跨裝置、授權拒絕／到期、斷線、同時儲存、重複／錯 owner／錯母版、權限隔離。使用真實瀏覽器與試算表讀回，禁止以 mock PASS 取代 Live-UAT。
- 不修改既有玩家角色卡或上傳私人資料至公開 repo；保留 JSON/PDF/XLSX 離線備援。依 PR #165 / #186 / #187 及 Issue #188 owner 協調順序整合。

## 本機驗證

`node tests/qa-google-sheet-sync-5r.cjs`：純函式、型別、缺欄／差異拒絕、跨 owner、重複檔案、母版與唯讀保護、同檔下一 revision。
`node tests/qa-google-sheet-sync-5r.cjs --browser`：直接使用實際 CharacterSheetProjection5R.collect()，比對網站實際角色卡的 10 組 2014/2024 聖武士、法師、戰士、吟遊詩人、邪術師情境，610 個核心數值／技能／熟練標記；普通／契約法術位及 2014 法師3／邪術師3 的混合 slots 獨立使用 PASS，snapshot 不改動 live State。2014 矩陣 2607 組 PASS；既有 XLSX 2014/2024 × 390/1440 原母版實際下載、3027 個核取方塊、版型、快取與法術欄回歸 PASS。新舊 collector 產出的兩輪 native QA 計畫 SHA-256 完全相同。此測試本身未執行 Google 真實寫入。

2026-12-02 私人原生 Sheets INTEGRATION：由相同 browser collector 產生兩個合成角色 revision、實際以 Google Sheets batchUpdate 寫入同一份私人 QA 副本（與母版 ID 不同）。每輪 70 主卡有效值 + 40 簡卡原生公式有效值一致。第一次 P7 空白因縮減回傳未包含欄位，另行精確 P7 readback 確認空白；第二次以精確 P7 讀回，70/70 與 40/40 PASS。HP 40→33、AC 11→13、力量 16→18、運動 +3→+7、熟練空白→●，同一檔案、revision 2；QA 私人筆記保持不變，原生 BOOLEAN 與 ONE_OF_LIST 驗證保留。母版未寫入同步資料；QA 副本和私人網址只留本機 ledger，不提交公開 GitHub。這是原生 API 整合驗證，不是網站 OAuth、跨裝置寫入鎖或真人網站同步 UAT。

官方 API 參考：
- https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- https://developers.google.com/identity/oauth2/web/guides/use-token-model
- https://developers.google.com/workspace/drive/api/reference/rest/v3/files/copy
- https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/batchUpdate
