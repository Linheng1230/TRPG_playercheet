#!/usr/bin/env node
/*
 * run-all-gates.cjs — 一鍵在本機以 CI 模式跑完所有能擋部署的檢查（取代「組車必跑清單」文字規則）。
 *
 * 範圍（自動枚舉，不手抄清單）：
 *   1. 閘門鏈 node 組：tests/qa-release-gate-chain.cjs node（＋矩陣接線檢查 qa-release-gate-shards.cjs）
 *   2. pages.yml 的 deploy job 全部可本機執行步驟（Checkout 之後～「Prepare sanitized Pages artifact」為止），
 *      依 workflow 原順序，含全部 "Block deployment on …" 步驟。
 *   3. --browser 時加跑閘門鏈 browser shards（qa-release-gate-chain.cjs browser <i> 4）。
 *
 * 本機 CI 同等條件：CI=true、QA_BASE=http://127.0.0.1:18766、Playwright 1.58.2 內附 Chromium。
 * 本機適配（與 CI 的差異，逐項印出）：字型步驟只做 fc-match 檢查不 sudo apt；
 * $RUNNER_TEMP 換成本機暫存目錄；QA_RELEASE_MATRIX_RESULT 以 'success' 代入（矩陣 job 不在本腳本範圍）；
 * GITHUB_ACTIONS 以 'true'、GITHUB_SHA 以本機 HEAD 代入（handoff guard 的矩陣收據檢查需要）。
 * 任一步驟非零結束即停並指出是哪一步（--continue 可改成跑完再彙總）。
 *
 * 用法：
 *   node scripts/run-all-gates.cjs [--dry-run] [--only <步驟名子字串>] [--skip-chain]
 *                                  [--browser [shard 數]] [--continue] [--keep-server]
 */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const argv = process.argv.slice(2);
const DRY = argv.includes("--dry-run");
const CONTINUE = argv.includes("--continue");
const SKIP_CHAIN = argv.includes("--skip-chain");
const KEEP_SERVER = argv.includes("--keep-server");
const onlyIdx = argv.indexOf("--only");
const ONLY = onlyIdx >= 0 ? (argv[onlyIdx + 1] || "").toLowerCase() : null;
const browserIdx = argv.indexOf("--browser");
const BROWSER_SHARDS = browserIdx >= 0 ? (parseInt(argv[browserIdx + 1], 10) || 4) : 0;

const RUNNER_TEMP = fs.mkdtempSync(path.join(os.tmpdir(), "trpg-runner-temp-"));
const PORT = 18766;

/* ---------- parse pages.yml deploy steps ---------- */
function parseDeploySteps() {
  const yml = fs.readFileSync(path.join(ROOT, ".github/workflows/pages.yml"), "utf8").split(/\r?\n/);
  const steps = [];
  let inDeploy = false, inSteps = false, cur = null;
  const flush = () => { if (cur) steps.push(cur); cur = null; };
  for (let i = 0; i < yml.length; i++) {
    const line = yml[i];
    if (/^  deploy:/.test(line)) { inDeploy = true; continue; }
    if (inDeploy && /^  [a-z-]+:/.test(line) && !/^  deploy:/.test(line)) break; // next job
    if (!inDeploy) continue;
    if (/^    steps:/.test(line)) { inSteps = true; continue; }
    if (!inSteps) continue;
    const nameM = line.match(/^      - name: (.+)$/);
    const usesM = line.match(/^      - uses:/);
    if (nameM || usesM) {
      flush();
      cur = { name: nameM ? nameM[1].trim() : "(uses)", env: {}, run: null };
      if (usesM) { cur.uses = true; }
      continue;
    }
    if (!cur) continue;
    const envM = line.match(/^          ([A-Za-z_][A-Za-z0-9_]*): (.*)$/);
    if (/^        env:/.test(line)) { cur.inEnv = true; continue; }
    if (cur.inEnv && envM) {
      cur.env[envM[1]] = envM[2].trim().replace(/^'(.*)'$/, "$1").replace(/^"(.*)"$/, "$1");
      continue;
    }
    if (/^        \S/.test(line)) cur.inEnv = false;
    const runBlockM = line.match(/^        run: \|$/);
    const runLineM = line.match(/^        run: (.+)$/);
    if (runBlockM) {
      const buf = [];
      let j = i + 1;
      for (; j < yml.length; j++) {
        const l = yml[j];
        if (l.trim() === "") { buf.push(""); continue; }
        const indent = l.match(/^ */)[0].length;
        if (indent < 10) break;
        buf.push(l.slice(10));
      }
      cur.run = buf.join("\n");
      i = j - 1;
      continue;
    }
    if (runLineM) { cur.run = runLineM[1].trim(); continue; }
  }
  flush();
  // 只取 Checkout 之後～「Prepare sanitized Pages artifact」為止的可執行步驟
  const out = [];
  for (const s of steps) {
    if (s.name === "Prepare sanitized Pages artifact") { if (s.run) out.push(s); break; }
    if (s.run) out.push(s);
  }
  return out;
}

function subst(cmd) {
  return cmd
    .replaceAll("${{ runner.temp }}", RUNNER_TEMP)
    .replaceAll("$RUNNER_TEMP", RUNNER_TEMP)
    .replaceAll("${{ needs.release-browser.result }}", "success");
}
function substEnv(env) {
  const out = {};
  for (const [k, v] of Object.entries(env)) out[k] = subst(String(v));
  return out;
}

/* ---------- helpers ---------- */
function runShell(label, cmd, extraEnv) {
  const started = Date.now();
  console.log(`\n=== ${label} ===`);
  // 與 GitHub Actions 的 run: 預設 shell 對齊（bash -eo pipefail）：
  // 區塊內任一指令失敗即讓整個步驟失敗，不能被最後一支的成功蓋掉。
  const headSha = (spawnSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).stdout || "").trim();
  const r = spawnSync("bash", ["--noprofile", "--norc", "-eo", "pipefail", "-c", cmd], {
    cwd: ROOT,
    env: { ...process.env, CI: "true", GITHUB_ACTIONS: "true", ...( /^[0-9a-f]{40}$/.test(headSha) ? { GITHUB_SHA: headSha } : {}), ...extraEnv },
    stdio: "inherit",
    timeout: 0,
  });
  const secs = ((Date.now() - started) / 1000).toFixed(1);
  const ok = r.status === 0;
  console.log(`=== ${label}: ${ok ? "PASS" : "FAIL"} (${secs}s, exit=${r.status}) ===`);
  return ok;
}

function httpUp() {
  return new Promise((resolve) => {
    const req = require("http").get(`http://127.0.0.1:${PORT}/index.html`, (res) => { res.resume(); resolve(res.statusCode < 500); });
    req.on("error", () => resolve(false));
    req.setTimeout(1500, () => { req.destroy(); resolve(false); });
  });
}

async function ensureServer() {
  if (await httpUp()) { console.log("[prep] http.server already up on " + PORT); return null; }
  console.log("[prep] starting python3 -m http.server " + PORT);
  const child = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore", detached: false });
  for (let i = 0; i < 20; i++) { if (await httpUp()) return child; await new Promise((r) => setTimeout(r, 500)); }
  throw new Error("local http.server did not come up on port " + PORT);
}

function ensurePlaywright() {
  if (!fs.existsSync(path.join(ROOT, "node_modules", "playwright"))) {
    console.log("[prep] installing playwright@1.58.2 (no-save)");
    const r = spawnSync("npm", ["install", "--no-save", "--no-package-lock", "--no-audit", "--no-fund", "playwright@1.58.2"], { cwd: ROOT, stdio: "inherit" });
    if (r.status !== 0) throw new Error("playwright install failed");
  }
  const r = spawnSync("npx", ["playwright", "install", "chromium"], { cwd: ROOT, stdio: "inherit" });
  if (r.status !== 0) throw new Error("playwright chromium install failed");
  const chk = spawnSync("node", ["-e", "require('playwright').chromium.launch({headless:true}).then(b=>b.close())"], { cwd: ROOT, stdio: "inherit" });
  if (chk.status !== 0) throw new Error("playwright chromium launch check failed");
  console.log("[prep] playwright chromium OK");
}

function ensurePdfVenv() {
  const venvPy = path.join(RUNNER_TEMP, "pdf-skill-venv", "bin", "python");
  if (fs.existsSync(venvPy)) return;
  console.log("[prep] creating PDF raster venv at " + RUNNER_TEMP + "/pdf-skill-venv");
  let r = spawnSync("python3", ["-m", "venv", path.join(RUNNER_TEMP, "pdf-skill-venv")], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("venv creation failed");
  r = spawnSync(venvPy, ["-m", "pip", "install", "--disable-pip-version-check", "pymupdf==1.28.2", "pypdfium2==5.15.2", "pillow==13.0.0"], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("pdf venv pip install failed");
}

/* ---------- main ---------- */
(async () => {
  const steps = parseDeploySteps();
  const blockSteps = steps.filter((s) => s.name.startsWith("Block deployment on"));
  console.log(`[run-all-gates] enumerated ${steps.length} deploy steps from pages.yml (${blockSteps.length} Block steps)`);
  for (const s of steps) console.log(`  - ${s.name}`);
  const selected = ONLY ? steps.filter((s) => s.name.toLowerCase().includes(ONLY)) : steps;
  const wantChain = !SKIP_CHAIN && (!ONLY || "gate chain".includes(ONLY) || "chain".includes(ONLY));
  if (ONLY && !selected.length && !wantChain) { console.error(`[run-all-gates] --only "${ONLY}" matched no step`); process.exit(2); }
  console.log(`[run-all-gates] plan: gate-chain node=${wantChain}, deploy steps=${selected.length}, browser shards=${BROWSER_SHARDS}`);
  if (DRY) { console.log("[run-all-gates] dry-run only, nothing executed"); return; }

  const results = [];
  let server = null;
  try {
    ensurePlaywright();
    if (wantChain && fs.existsSync(path.join(ROOT, "cloud-free", "package.json")) && !fs.existsSync(path.join(ROOT, "cloud-free", "node_modules"))) {
      console.log("[prep] installing locked cloud-free dependencies (npm ci --prefix cloud-free)");
      const r = spawnSync("npm", ["ci", "--prefix", "cloud-free", "--include=dev", "--no-audit", "--no-fund"], { cwd: ROOT, stdio: "inherit" });
      if (r.status !== 0) throw new Error("cloud-free npm ci failed");
    }
    server = await ensureServer();
    if (selected.some((s) => (s.run || "").includes("pdf-skill-venv"))) ensurePdfVenv();
    const fonts = spawnSync("bash", ["-lc", "fc-match -f '%{family}\\n' 'Noto Sans CJK TC:lang=zh-tw' | head -1 | grep -F 'Noto Sans CJK TC'"], { encoding: "utf8" });
    console.log(fonts.status === 0 ? "[prep] Noto Sans CJK TC font present" : "[prep] WARNING: Noto Sans CJK TC font missing locally (CI installs fonts-noto-cjk); browser text checks may differ");

    const jobs = [];
    if (wantChain) {
      jobs.push({ label: "gate chain wiring (qa-release-gate-shards.cjs)", cmd: "node tests/qa-release-gate-shards.cjs", env: {} });
      jobs.push({ label: "gate chain node group (qa-release-gate-chain.cjs node)", cmd: "node tests/qa-release-gate-chain.cjs node", env: {} });
    }
    for (const s of selected) {
      if (/^Install and verify Traditional Chinese browser fonts/.test(s.name)) continue; // adapted above
      if (/^Prepare 2024 translation browser gate/.test(s.name)) continue; // adapted in prep
      if (/^Prepare PDF raster verifier/.test(s.name)) continue; // adapted in prep
      jobs.push({ label: s.name, cmd: subst(s.run), env: substEnv(s.env) });
    }
    if (BROWSER_SHARDS > 0) {
      for (let i = 0; i < BROWSER_SHARDS; i++) {
        jobs.push({ label: `gate chain browser shard ${i}/${BROWSER_SHARDS}`, cmd: `node tests/qa-release-gate-chain.cjs browser ${i} ${BROWSER_SHARDS}`, env: {} });
      }
    }
    for (const job of jobs) {
      const ok = runShell(job.label, job.cmd, job.env);
      results.push({ label: job.label, ok });
      if (!ok && !CONTINUE) break;
    }
  } finally {
    if (server && !KEEP_SERVER) { try { server.kill("SIGTERM"); } catch {} }
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n[run-all-gates] ${results.length - failed.length}/${results.length} jobs PASS`);
  if (failed.length) { for (const f of failed) console.log(`[run-all-gates] FAILED: ${f.label}`); process.exit(1); }
  console.log("[run-all-gates] PASS");
})().catch((e) => { console.error("[run-all-gates] ERROR: " + e.message); process.exit(1); });
