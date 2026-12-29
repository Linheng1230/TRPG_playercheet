#!/usr/bin/env node
/*
 * lint-source-rules.cjs — 把原本只寫在 AGENTS.md／MEMORY 的兩條文字鐵則變成機器檢查：
 *
 *   check "channel"（#618 根源）：tests/ 內不得新增「寫死 channel:"chrome"」或
 *     「CI 條件倒置成 CI 時反而指定 chrome」的 Playwright 啟動方式。
 *     CI 只裝 Playwright 內附 Chromium（釘版見 pages.yml），寫死 chrome 在 CI 模式會誤殺。
 *     既有 legacy 檔列 ALLOWLIST（檔案＋次數必須完全吻合，多一處或少一處都 fail，
 *     迫使修掉 legacy 時同步更新清單）。
 *     放行型態：win32 條件、process.env.CI 正極性（CI 時不指定 channel）、
 *     QA_BROWSER_CHANNEL／QA_CHROME_CHANNEL 環境變數驅動。
 *
 *   check "subset"（Deploy #528 根源）：站台原始碼（assets/ 非 vendor、repo 根目錄 *.js）
 *     不得出現 subset:true 的字型子集設定；PDF 匯出必須全嵌入（subset:false）。
 *     另做正向斷言：assets/character-sheet-export.js 的 embedFont 必須帶 subset:false，
 *     防止設定被默默拿掉。
 *
 * 用法：node scripts/lint-source-rules.cjs [--check channel|subset|all] [--root <dir>]
 * 結束碼：0 全過；1 有違規（逐條列出 file:line）。
 */
"use strict";
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
function opt(name, fallback) {
  const i = args.indexOf("--" + name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}
const ROOT = path.resolve(opt("root", path.join(__dirname, "..")));
const CHECK = opt("check", "all");

function walk(dir, exts, skipDirs, out) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (!skipDirs.has(ent.name)) walk(p, exts, skipDirs, out);
    } else if (exts.has(path.extname(ent.name))) out.push(p);
  }
  return out;
}
function rel(p) { return path.relative(ROOT, p).split(path.sep).join("/"); }

/* ---------------- channel ---------------- */
// 既有 legacy：無條件寫死 channel:"chrome" 的檔案（2026-12-29 盤點，值＝該檔寫死次數）。
const CHANNEL_ALLOWLIST = {
  "tests/qa-2024-feature-pdf-coupling.js": 1,
  "tests/qa-2024-pdf-layout.js": 1,
  "tests/qa-creator-spell-glance-browser-20261119.js": 1,
  "tests/qa-gm-native-readonly.cjs": 1,
  "tests/qa-spell-summary-parity-browser-20261119.js": 1,
};
const RE_HARDCODED = /channel\s*:\s*['"]chrome['"]/;
const RE_GUARDED = /(win32|process\.env\.CI|QA_BROWSER_CHANNEL|QA_CHROME_CHANNEL)/;
const RE_INVERTED = [
  /process\.env\.CI\s*\?\s*\{[^}]*channel\s*:/, // CI ? {channel:...} : {}
  /process\.env\.CI\s*\?\s*['"]chrome['"]/, //     CI ? 'chrome' : ''
  /process\.env\.CI\s*\?\s*channel/, //          CI ? channel : undefined
];

function checkChannel() {
  const failures = [];
  const files = walk(path.join(ROOT, "tests"), new Set([".js", ".cjs", ".mjs"]), new Set(["node_modules"]), []);
  const hardcodedCounts = {};
  for (const file of files) {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
      for (const re of RE_INVERTED) {
        if (re.test(line)) {
          failures.push(`channel: ${rel(file)}:${idx + 1} CI 條件倒置（CI 時反而指定 chrome）：${trimmed.slice(0, 120)}`);
          return;
        }
      }
      if (RE_HARDCODED.test(line) && !RE_GUARDED.test(line)) {
        const r = rel(file);
        hardcodedCounts[r] = (hardcodedCounts[r] || 0) + 1;
      }
    });
  }
  for (const [file, count] of Object.entries(hardcodedCounts)) {
    const allowed = CHANNEL_ALLOWLIST[file] || 0;
    if (count > allowed) {
      failures.push(`channel: ${file} 有 ${count} 處無條件寫死 channel:"chrome"，allowlist 只准 ${allowed} 處。` +
        `新 QA 一律用 Playwright Chromium 預設啟動（不指定 channel），或比照既有正極性寫法（win32 條件／CI 時不指定／環境變數驅動）。`);
    }
  }
  for (const [file, allowed] of Object.entries(CHANNEL_ALLOWLIST)) {
    const count = hardcodedCounts[file] || 0;
    if (count !== allowed) {
      failures.push(`channel: allowlist 過期：${file} 預期 ${allowed} 處寫死、實際 ${count} 處。legacy 已修掉就把清單同步改掉。`);
    }
  }
  return failures;
}

/* ---------------- subset ---------------- */
function checkSubset() {
  const failures = [];
  const skip = new Set(["node_modules", ".git", "vendor"]);
  const files = [
    ...walk(path.join(ROOT, "assets"), new Set([".js", ".cjs", ".mjs"]), skip, []),
    ...fs.readdirSync(ROOT).filter((f) => f.endsWith(".js")).map((f) => path.join(ROOT, f)),
  ];
  const RE_SUBSET_TRUE = [/subset\s*:\s*true\b/, /subset\s*=\s*true\b/];
  for (const file of files) {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("/*")) return;
      for (const re of RE_SUBSET_TRUE) {
        if (re.test(line)) {
          failures.push(`subset: ${rel(file)}:${idx + 1} 出現 subset:true。PDF 字型必須全嵌入（subset:false），子集字型會被 CI 的 MuPDF/PDFium 點陣檢查判壞（Deploy #528）。`);
        }
      }
    });
  }
  const exporter = path.join(ROOT, "assets", "character-sheet-export.js");
  if (fs.existsSync(exporter)) {
    const src = fs.readFileSync(exporter, "utf8");
    if (!/embedFont\([^)]*subset\s*:\s*false/.test(src)) {
      failures.push("subset: assets/character-sheet-export.js 的 embedFont 找不到 subset:false 正向設定，PDF 字型全嵌入鐵則可能已被默默移除。");
    }
  }
  return failures;
}

/* ---------------- main ---------------- */
const checks = { channel: checkChannel, subset: checkSubset };
const toRun = CHECK === "all" ? Object.keys(checks) : [CHECK];
let allFailures = [];
for (const name of toRun) {
  if (!checks[name]) { console.error(`unknown check: ${name}`); process.exit(2); }
  const f = checks[name]();
  allFailures = allFailures.concat(f);
  console.log(`[lint-source-rules] ${name}: ${f.length ? "FAIL" : "PASS"}`);
}
for (const f of allFailures) console.log("  ✗ " + f);
if (allFailures.length) { console.log(`[lint-source-rules] FAILED ${allFailures.length} item(s)`); process.exit(1); }
console.log("[lint-source-rules] PASS");
