# QA 可攜性整理 — 2026-12-21

## 背景

49 支 QA 測試曾寫死原施工機的 Windows 路徑（`D:/Tools/zizi-ai-runtime/...`），
在其他機器（Linux / CI / 新 clone）上會直接 ENOENT，或在 repo 內產生 `D:` 垃圾目錄。
本批全數改為可攜預設，行為不變、斷言不放寬。

## 規則

- **輸出（截圖／報告）**：預設寫入 repo 內 `tmp/qa-artifacts/...`（`tmp/` 已 gitignore）。
  原本已有 env 覆寫者（`QA_OUT_DIR`、`QA_SCREENSHOT_DIR`、`QA_PDF_DIR` 等）保留不變。
- **5RTools 快照輸入**（9 支：`qa-5rtools-*`、`qa-class-starting-gear-2024`、
  `qa-full-character-matrix`、`qa-spell-progression-exhaustive`）：
  統一讀 `FIVERTOOLS_ROOT`，預設 `tmp/5rtools-2024`。
  - 快照不存在且未設 env → 明確印 `SKIP ...` 並以 0 結束（不假裝通過內容斷言）。
  - 有設 `FIVERTOOLS_ROOT` 但路徑不存在 → 直接 FAIL，避免打錯路徑被誤判通過。
  - `qa-class-starting-gear-2024` 原本就有 `existsSync` 分段守衛，維持原行為：
    無快照時仍跑其餘斷言，只跳過 canonical 對照段。
- **私人 fixture**（`qa-identity-fields`、`qa-gm-native-readonly`）：
  改讀 `QA_IDENTITY_FIXTURE` / `QA_GM_NATIVE_SAVE`（及 `QA_GM_NATIVE_ROOT`，預設 repo 根目錄）；
  未提供時明確 SKIP。`qa-gm-native-readonly` 不再引用私人 repo 的 playwright，改用本 repo 依賴。

## 同批修正：qa-5rtools-name-parity 期望落後

- 專長：PHB canonical 75 項必須全數存在（missing 為空）；extra 52 項必須與擴充目錄
  `ZIZI_EXPANSION_FEATS_2024` 的非起源項逐項相等，擴充目錄總數 60、起源項 8 另行斷言。
- 武器掌握：4 項站方顯示名（順劈／擦傷／擊倒／擾敵）與 canonical 快照譯名
  （橫掃／擦掠／失衡／侵擾）不同，沿用 `qa-5r-zh-name-parity` 已定版的對照，不改產品顯示名。
- 技能：期望改由 canonical 資料衍生（舊寫死清單含已淘汰的「遊說」，現行顯示為「說服」）。
