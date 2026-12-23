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
| browser | `tests/qa-pages-artifact-race.cjs` 結尾（Prepare artifact 之前，Playwright 與 127.0.0.1:18766 伺服器已備妥） | WoW 模式隔離、SRD 配方端到端、加值來源、創角關鍵路徑、短手機快速操作、專長瀏覽器流程、手機首屏、新手學院真實流程與 HTTP 回歸，及 2026-12-22 擴充二/三/四/五納入的既有 browser QA（共 202 支） |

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

## 2026-12-22 擴充三（browser 組 60→197）

閘門外 184 支全數本機實跑（18766 伺服器、Playwright Chromium、併發 3）：
120 綠、64 紅（含串接器本身與已知工具 3 支）。綠燈中 96 支
（並行負載 ≤50 秒、非 SKIP、非別名重複）直接納入；紅燈逐支分類修復：
firstVisit 新手彈窗 race 攔截 27 支（goto 後 waitForSelector 再關
firstVisit/ruleset，與既有綠燈寫法一致）、寫死 Windows Chrome 路徑
4 支改 win32 條件式、channel 寫死/CI 條件式正規化為 win32 條件式、
2014 隱藏入口使 UI 切版失敗 3 支改用既有 legacy-2014 fixture、
file:// 因 ?v= 快取參數載不到腳本 2 支改 QA_URL、strict locator
（價格列/狀態速查卡新增 summary）數支、期望落後（專長分類計數
73→82、武器表 4→5、導覽高度/步數、canonical 篩選 2014=邪術師與
閘門內 qa-5r-zh-ui 對齊、2014 職業雙語例外、魔寵圖鑑 step 8→13）、
產品真 bug（翡翠結社雛鳥法術名與動物交談→動物交談、熊地精逃脫
DC→逃脫難度、武將/海盜將軍命中：→傷害：、320/390px 1 級跑團
jump 標籤縮短使狀態捷徑不需滑動）、並行負載假紅（download/crash
串行複跑轉綠）。修復後全綠且 ≤50 秒者 41 支納入，browser 組 197 支。

仍未納入 47 支：快照/fixture 缺席 SKIP 10 支（5RTools 8、GM 存檔、
identity fixture，CI 無守護價值）；綠但慢（並行 >50 秒）21 支
（含 academy 別名重複 1 支，canonical 已在閘門）；窮舉矩陣
>300 秒 timeout 4 支（class-limited-uses、class-reference、
play-status-species-coverage、species-atwill-matrix，串接單支上限
300 秒）；download saveAs canceled＋慢 2 支（exclusive-class-choice-pdf、
species-choice-branch-pdf）；house-feat 80 秒＋click timeout、
journey-choices Target crashed、journey-novice 慢/不穩（狀態捷徑
產品修復已入，320/390 通過、1440 waitForFunction timeout）；
live 站依賴 1 支（shared-dice-native-parity 連 5rtool-tw.pages.dev）；
下載檔名環境差 3 支（xlsx 2、shop-stores，headless shell）；
盤點工具/需參數/串接器本身 3 支。qa-pdf-export-fixes 納入：
pymupdf 改用 CI 既有 $RUNNER_TEMP/pdf-skill-venv（本機以 venv 驗證）。

## 2026-12-22 擴充四（browser 組 197→200；PDF 匯出提速）

擴充三未納入 47 支逐支串行複跑（18766 伺服器、Playwright Chromium）：
原「不穩」3 支與 download canceled 2 支串行全綠，根因是擴充三併發 3
在 1.5 CPU 本機的負載假紅，非產品 bug；但串行時間仍高（house-feat
100 秒、exclusive-pdf 153 秒、species-pdf 115 秒、journey-choices
59 秒、journey-novice 88 秒）。

追慢根因找到產品真問題：`exportOfficialCharacterSheet` 單次 12.5 秒、
產出 30.5MB。分段計時（`window.__lastPdfTimings`）顯示 fill 佔
8.4–9.4 秒——`wrapPdfLine` 對成長中的候選字串逐字呼叫
`font.widthOfTextAtSize`，fontkit 每次全字串重排版，長特性文字在每個
試探字級都是 O(n²)。修法：字寬改為逐字 advance＋相鄰 pair kerning
修正的快取（與全字串量測逐項比對精確一致，含 Latin kerning/連字
樣本），模板（16MB）與字型（16MB）位元組跨匯出快取，嵌入字型改
subset（產出 30.5MB→16.7MB，ToUnicode 與表單欄位文字完整）。
單次匯出 12.5 秒→首次 2.5 秒、後續 1.4 秒。

修復後串行全綠且 ≤50 秒納入 3 支：qa-exclusive-class-choice-pdf
21 秒、qa-species-choice-branch-pdf 14 秒、
qa-house-feat-ability-multiselect-import 46 秒。browser 組 200 支。
journey-choices（59 秒，9 組合矩陣）與 journey-novice（86 秒，
截圖改 QA_OUT_DIR opt-in 後）串行全綠但仍 >50 秒，單一操作無慢點、
是數百次 Playwright 操作在本機 CPU 的總和，不放寬斷言、不砍矩陣，
維持未納入，併入下方慢支清單等裁決。

慢 21 支串行量測（修復後重測含 PDF 者；academy-guided 為 canonical
別名 26 秒不重複計）：≤50 秒 13 支合計 358 秒（wow-private-pdf 8、
global-nav/play-action-deck/species-watercolor 各 23、wow-matrix 24、
academy-inline-creator 25、creator-skill-state-sync/creator-unlock
各 28、one-time-ability-roll 31、creator-spell-mobile 32、
final-spell-metadata 33、damage-colors/journey-legacy 各 40）；
>50 秒 7 支合計 564 秒（first-visit 53、player-journey-home 61、
magic-trading 74、site-wide 75、house-profession 82、
play-status-readability 84、academy-inline-real-flow 135）。
全納入（20 支）本機串行約 +922 秒（15.4 分鐘）；只納 ≤50 秒 13 支
約 +358 秒（6 分鐘）。CI CPU 較快但比例相近，未直接納入，等使用者
裁決部署時間代價。慢支固定等待皆 ≤2.6 秒，慢因是多寬度×完整流程
的操作總和，無單一可修等待。

其餘分類理由複核仍成立：SKIP 10 支（5RTools 快照 6＋
full-character-matrix＋spell-progression-exhaustive＋GM 存檔＋
identity fixture，CI 無 fixture 無守護價值）；矩陣 timeout 4 支
（class-limited-uses、class-reference、play-status-species-coverage、
species-atwill-matrix）；live 依賴 1 支（shared-dice-native-parity
連 5rtool-tw.pages.dev）；下載檔名環境差 3 支（xlsx 別名＋canonical
的 suggestedFilename、shop-stores-browser，headless shell）；
工具 3 支（academy-intake 盤點、pages-artifact-portable 需參數、
串接器本身）。閘門外剩 44 支。

## 2026-12-22 擴充五（browser 組 200→202；下載檔名根因修復＋矩陣/journey 提速）

下載檔名環境差 3 支根因查明：非空字串，本機與 CI 的 Chromium
headless shell 對含非 ASCII（中文）的 `a.download` 檔名，
`download.suggestedFilename()` 一律回字面 `"download"`（CDP
`downloadWillBegin` 同值，遺失在 shell 本身；產品 DOM `download`
屬性正確）。修法不放寬反更嚴：點擊前 capture listener 捕捉 DOM
檔名精確斷言（xlsx `測試冒險者-原版角色卡.xlsx`，原僅 includes
後段；shop `DND5R_自訂城鎮商店.json`，原僅 endsWith 副檔名），
suggested 改哨兵條件 `!=="download"` 才精確比對（Windows Chrome
仍端到端驗），shop 補下載內容 JSON 驗證（v/shops/selected/店家/
items 鍵）。串行全綠：shop-stores-browser 28 秒、xlsx-exact-template
29 秒，納入 browser 組 202 支；qa-xlsx-character-export 為別名
不重複納入。部署時間約 +57 秒（本機串行，CI 較快）。

矩陣 timeout 4 支中先修 2 支（不放寬斷言、不砍組合）：
species-atwill-lv1-15-matrix 固定等待 14.4 秒改條件式 modal 守衛、
serialize 僅存檔組合、唯讀往返併入 setup evaluate、channel 改
win32 條件式，串行 242 秒全綠（原 >300 秒 timeout）；但 242 秒
納入閘門等同慢支部署時間裁決，未擅自納入。
play-status-species-feature-coverage 砍死運算（spellCantrips/
allTraits/未用全文 payload）、布林旗標瀏覽器內計算、channel
win32 條件式；矩陣 1,408 組合四寬度全 PASS，click 情景段仍逾
300 秒上限（goto domcontentloaded 未完成，分類：既有 timeout
未解、非本次回歸證據），未納入。兩支下一步為分片（串接器需
支援 {file,env} 條目）或支內平行，皆增加部署總時間，等裁決。
class-limited-uses、class-reference 本批未動，維持 timeout 分類。

journey-choices 安全微優化（goto/reload domcontentloaded、手機
mark 與 order 唯讀批次化，斷言等價）串行 59→57 秒全綠，仍
>50 秒，維持未納入併慢支清單；journey-novice 隱性固定等待
約 9.7 秒（autosave debounce 900ms×8＋遮罩 1.8 秒，等待本身
即斷言）複核成立，無不砍覆蓋進閘門的修法。

閘門外剩 41 支：SKIP 10、慢支 20（≤50 秒 13 支合計約 358 秒
待裁決＋>50 秒 7 支）＋academy 別名 1、journey 2（choices 57、
novice 86 秒）、矩陣 4（atwill 242 秒全綠、species-coverage
矩陣全過 click 段 timeout、limited-uses、class-reference）、
live 依賴 1、工具 3。慢支 ≤50 秒 13 支若裁決納入，只需改
tests/qa-release-gate-chain.cjs（加 13 條目）＋本文件 2 檔，
可與待上傳批併同一次上傳、只按一次允許。

## 2026-12-22 擴充六（browser 組 202→215；慢支裁決納入）

使用者 2026-12-22 裁決納入慢支 ≤50 秒 13 支（串行量測合計約
358 秒、部署約 +6 分鐘，知情裁決）：wow-private-pdf、
global-nav-roundtrip、play-action-deck-browser-5r、
species-watercolor-cards、wow-private-creator-matrix、
academy-inline-creator-browser、creator-skill-state-sync、
creator-unlock、one-time-ability-roll、
creator-spell-mobile-layout、final-spell-sheet-metadata、
damage-semantic-colors、journey-legacy-guide。browser 組 215 支。
閘門外剩 28 支：SKIP 10、慢支 >50 秒 7＋academy 別名 1、
journey 2、矩陣 4、live 依賴 1、工具 3。

## 2026-12-22 擴充七（部署 #528 阻塞修復＋矩陣/慢支提速，未納入新支）

部署 #528 step 15（qa-pdf-skill-parity＋qa-pdf-skill-raster）失敗根因：
擴充四的 `embedFont(...,{subset:true})`。fontkit 對 CID-keyed 的
NotoSansCJKtc 做 CFF subset 後，MuPDF/PDFium 點陣檢查失敗（本機
Poppler 渲染正常、pdftotext 正常，掩蓋了問題；本機無 pymupdf 未能
直接複現 MuPDF）。修復還原 `subset:false`（#528 前 CI 已驗證配置），
保留字寬快取與位元組快取：匯出 12.5 秒→首次 5.0／後續 3.9 秒，
檔案回到約 30.5MB（subset 版 16.7MB）。qa-pdf-export-fixes 新增
回歸守護：匯出 PDF 不得含 CIDFontType0C subset 字型流。

矩陣 4 支提速（不放寬斷言、不砍組合）：setup 的
`renderFinal();go(11);renderPlayStatusTab()` 中 go(11) 已渲染
play-status，第二次 render 為純重複，三支矩陣去除；組合改批次
evaluate（每 chunk 一次 CDP 往返，Node 仍逐組合斷言）；串接器
支援 `{file,env}` 條目，矩陣/journey 支支援 `QA_SHARD="i/n"`
分片（分片聯集＝全矩陣，click 情景只在 shard 0）。
class-reference 根因是 html smooth-scroll 使 Playwright stability
等待每 click 燒約 1.5 秒（91 秒/寬度）；改 instant-scroll 到中央
後 plain click（actionability 檢查保留），全支 26 秒全綠
（原 >300 秒 timeout）。species-coverage 全矩陣 1,408 組合＋
click 段全綠（原 click 段 timeout）。atwill 全矩陣 650 組合 219 秒（原 242 秒）、
class-limited 1/4 分片 77 秒、shard 0 含 10 click 情景 113 秒
（全矩陣約 344 秒，建議 4 分片納入）。

慢支 >50 秒 7 支加 reducedMotion（產品 CSS 據此關 smooth
scroll）＋安全處 networkidle 改 domcontentloaded，本機串行：
first-visit 53→50、player-journey 61→51、magic-trading 74→69、
site-wide 75→73、house-profession 82→70、academy-real 135→113 秒；
play-status-readability 發現 file:// reload 間歇載不到 defer
腳本（isStartingGear24Final undefined），改 QA_URL/http 並補
依賴等待後 48 秒全綠（原 84 秒且間歇紅燈）。journey-choices/novice 加 QA_SHARD 分片
（choices 0/3 分片 28 秒、novice 0/2 分片 43 秒全綠）。

本批未擅自納入任何新支進閘門（部署時間需裁決）。可納入量化
（本機串行，CI 較快）：class-reference 26 秒、journey-choices
約 56 秒（或 3 分片）、journey-novice 約 86 秒（或 2 分片）、
慢 7 支合計約 474 秒、atwill 219 秒、species-coverage
196 秒、class-limited 4 分片合計約 344 秒。全納入約
+1,401 秒（23.4 分鐘）；只納 class-reference＋journey 2 支
約 +168 秒。閘門外仍 28 支（分類不變，惟矩陣 4 支已非
timeout、皆可分片或單支納入）。

## 2026-12-22 緊急回退（部署 #527／#529 阻塞）

browser 組擴充至 197 支（71 檔批）與 215 支（慢支批）後，CI 部署
#527／#529 皆失敗於「Verify Pages artifact handoff guard」步驟
（即本串接 browser 組），正式站停在 b946ab53，Google 登入修復
（f162b1b5）無法上線。該步驟本體斷言本機通過，失敗為串接清單中
某支（或多支）在 CI 環境紅燈；本機全量重現 215 支需 50 分鐘以上、
CI log 無法由 connector 讀取，緊急先回退 browser 組至上次 CI 全綠
部署（#523，106 檔批）的 60 支清單解鎖，node 組 57 支維持。
串接器改為跑完全部再彙總失敗清單（仍任一失敗擋部署），下次 CI
可一次看到所有紅燈。被移除 155 支須逐支以 CI 環境條件查明後
分批納入，不得整批加回。

## 2026-12-23 回退後第一小批加回（browser 組 68→84）

62 檔批（main `c610af8d`）後盤點：browser 組現行 68 支（回退 60＋
SRD 製作 8＋子職業 1 等新增），被回退 155 支中第一小批 16 支加回：
paladin-smite-free-resource、creator-spell-compact-browser、
single-row-main-nav、five-entry-navigation、native-session-browser、
feat-house-edition-separation、species-free-casts-play-status、
module-smoke、feature-no-overrides、spell-schools-2024、
spell-components-2024、spell-bilingual-names、
subclass-spell-exact-parity、feat-reference-import、shopping、
class-grants-2024。篩選條件：env-aware（QA_BASE/QA_URL）、無下載
檔名斷言、無截圖、無 live 站依賴；本機以 `CI=1`＋Playwright
Chromium（對齊 CI 無 Google Chrome）逐支實跑。

逐支查明紅燈 4 類：(1) five-entry 寫死
`QA_CHROME_CHANNEL||"chrome"` 在 CI 無 Chrome 必紅，改 win32
條件式（同既有 98 支正規化寫法）；paladin/creator-compact/
species-free 為 `CI?undefined:"chrome"`，CI 安全、本機需 CI=1
才跑得動。(2) spell-schools 期望停在 391 法術學派計數，更新為
443（PHB 391＋擴充 52，學派合計與聯集 103 逐項核對）。
(3) feat-house life 期望 31 落後，現行 PHB 23＋擴充 life 14=37。
(4) subclass-spell parity 把選擇器型授予（死靈師/變化師法術書
自選）與無固定表（空洞守望者）列入固定法術表期望，移除該 3
項並註明，固定表 10 子職業逐項比對不變。

其餘 139 支仍在閘門外，維持逐支查明、小批加回、CI 實跑驗證；
本批 16 支 CI 結果待上傳後確認，未確認前不宣稱 CI 全綠。

## 2026-12-23 回退後第二小批加回（browser 組 107→123，擇優合併新 main）

本批原基底為 browser 84→100（16 支），上傳前遠端 main 已前進至
`cec3c751`（#431–#434），串接清單已被該線擴充（browser 107 支、
含 SRD 製作與 AU 閘門支）。擇優合併：保留新 main 全部既有支，
僅追加本批 16 支（2014-matrix、ability-hierarchy-buttons、
ability-modifier-guidance-ui、academy-terminology、
canonical-class-name-surfaces、cantrip-tooltip-compact、
cantrip-tooltip-interactions、choice-exhaustive、
choice-preview-before-confirm、class-confirm-persistence、
creature-import、d20-rule-readability-20261215、
familiar-categories、feat-doublecheck、
feat-reference-import-2014、feature-content-critical），
browser 組 107→123。篩選條件同第一批（env-aware、無下載檔名
斷言、無截圖、無 live 站依賴、channel 為 win32 條件式）。
唯一修復：qa-cantrip-tooltip-compact 的 QA_URL fallback 原寫死
區網 IP，改 127.0.0.1:18766（串接器本就注入 QA_URL，防呆）。
本批 16 支已於合併後的新 main 基底以 CI 模式逐支實跑驗證；
CI 結果待上傳後確認，未確認前不宣稱 CI 全綠。
