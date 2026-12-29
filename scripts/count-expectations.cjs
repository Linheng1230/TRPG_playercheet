#!/usr/bin/env node
/*
 * count-expectations.cjs — 目錄／索引計數變更助手（取代「改計數先 grep 全 repo」的人工文字規則）。
 *
 * 用法：node scripts/count-expectations.cjs <舊值> [新值] [--root <dir>] [--scope tests|repo]
 *   列出 tests/（預設）或全 repo 內仍以獨立數字引用 <舊值> 的每一行（file:line），
 *   讓改計數的人一趟同步所有測試期望，不再漏掉閘門外步驟（Deploy #558 根源）。
 *   給 [新值] 時一併統計新值目前命中數，方便對照改前／改後。
 * 這是助手不是閘門：永遠 exit 0，只列清單；要不要改由人判斷（同數字可能有無關用途）。
 */
"use strict";
const fs = require("fs");
const path = require("path");

const argv = process.argv.slice(2);
const positional = argv.filter((a) => !a.startsWith("--"));
function opt(name, fallback) {
  const i = argv.indexOf("--" + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
}
const OLD = positional[0];
const NEW = positional[1] || null;
if (!OLD || !/^\d+$/.test(OLD)) {
  console.error("usage: node scripts/count-expectations.cjs <oldValue> [newValue] [--root <dir>] [--scope tests|repo]");
  process.exit(2);
}
const ROOT = path.resolve(opt("root", path.join(__dirname, "..")));
const SCOPE = opt("scope", "tests");
const EXTS = new Set([".js", ".cjs", ".mjs", ".json", ".py", ".md", ".txt", ".yml", ".yaml", ".html"]);
const SKIP = new Set(["node_modules", ".git", "vendor", "cloud-vault"]);

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) { if (!SKIP.has(ent.name)) walk(p, out); }
    else if (EXTS.has(path.extname(ent.name))) out.push(p);
  }
  return out;
}
const reFor = (v) => new RegExp(`(?<![0-9a-fA-F])${v}(?![0-9a-fA-F])`, "g");

function scan(value) {
  const re = reFor(value);
  const base = SCOPE === "repo" ? ROOT : path.join(ROOT, "tests");
  const files = walk(base, []);
  const hits = [];
  for (const file of files) {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, idx) => {
      const m = line.match(re);
      if (m) hits.push({ file: path.relative(ROOT, file).split(path.sep).join("/"), line: idx + 1, count: m.length, text: line.trim().slice(0, 140) });
    });
  }
  return hits;
}

const oldHits = scan(OLD);
const byFile = {};
for (const h of oldHits) (byFile[h.file] = byFile[h.file] || []).push(h);
console.log(`[count-expectations] scope=${SCOPE} old=${OLD}: ${oldHits.length} line(s) in ${Object.keys(byFile).length} file(s)`);
for (const [file, hs] of Object.entries(byFile).sort()) {
  console.log(`\n${file} (${hs.length})`);
  for (const h of hs) console.log(`  :${h.line}  ${h.text}`);
}
if (NEW) {
  const newHits = scan(NEW);
  console.log(`\n[count-expectations] new=${NEW}: ${newHits.length} line(s) already referencing the new value`);
}
