"use strict";
/*
 * Webview 登入引導 QA（2026-12-24 真人玩家 LINE 登入被中斷事件）：
 * 以 esbuild 打包真正的 shared-auth-panel（只 stub 掉 auth hooks 與
 * cloud-client），用 Playwright 以多種 UA 實跑，斷言：
 *  - LINE／WeChat 等 App 內建瀏覽器：登入面板上方出現引導橫幅（含 App 名、
 *    具體步驟、複製網址按鈕且真的寫入剪貼簿）
 *  - 一般 Chrome：不顯示橫幅，Google 登入按鈕照常
 *  - 登入未完成（flowError）時：webview 環境顯示專屬步驟文案；
 *    一般環境維持原文案、不得出現 webview 步驟
 * 本支自帶暫時伺服器（隨機埠），不依賴閘門的 18766 伺服器。
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require("playwright");
const esbuild = require("../cloud-free/node_modules/esbuild");
const root = path.resolve(__dirname, "..");
const appDir = path.join(root, "cloud-free");

const UA = {
  lineIos:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari/604.1 Line/13.4.0",
  wechatAndroid:
    "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A.230901.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/107.0.5304.105 Mobile Safari/537.36 MicroMessenger/8.0.42.2460(0x28002A36) WeChat/arm64 Weixin NetType/WIFI Language/zh_TW ABI/arm64",
  chromeDesktop:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

async function buildBundle() {
  const stubs = {
    server: `export const anyApi={auth:{}};`,
    usernamePassword: `
      export const useSignInWithUsernamePassword=()=>({signIn:async()=>({status:"complete"}),pending:false});
      export const useSignUpWithUsernamePassword=()=>({signUp:async()=>({status:"complete"}),pending:false});`,
    google: `
      export const useSignInWithGoogle=()=>({signIn:async()=>({status:"error"})});
      export const useOauth=()=>({flowError:window.__qaFlowError?new Error("QA_FLOW_ERROR"):null});`,
    client: `export const syncEnabled=true;export const client=null;export const connected=true;`,
  };
  const result = await esbuild.build({
    stdin: {
      contents: `
        import {createRoot} from "react-dom/client";
        import {AuthPanel} from "./src/shared-auth-panel";
        createRoot(document.getElementById("root")).render(<AuthPanel redirectTo={()=>"./"}/>);`,
      resolveDir: appDir,
      loader: "tsx",
      sourcefile: "qa-webview-entry.tsx",
    },
    bundle: true,
    write: false,
    jsx: "automatic",
    platform: "browser",
    format: "iife",
    loader: { ".css": "empty" },
    plugins: [
      {
        name: "qa-stubs",
        setup(build) {
          const byName = {
            server: stubs.server,
            usernamePassword: stubs.usernamePassword,
            google: stubs.google,
            client: stubs.client,
          };
          for (const [filter, name] of [
            [/^convex\/server$/, "server"],
            [/^@convex-dev\/auth\/methods\/username-password\/react$/, "usernamePassword"],
            [/^@convex-dev\/auth\/methods\/google\/react$/, "google"],
            [/^\.\/cloud-client$/, "client"],
          ]) {
            build.onResolve({ filter }, () => ({ path: name, namespace: "qa" }));
          }
          build.onLoad({ filter: /.*/, namespace: "qa" }, (a) => ({
            loader: "js",
            contents: byName[a.path],
          }));
        },
      },
    ],
  });
  return result.outputFiles[0].text;
}

(async () => {
  const code = await buildBundle();
  const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>QA webview guide</title></head>
<body><div id="root"></div>
<script>window.__qaFlowError=new URLSearchParams(location.search).has("flow");</script>
<script src="/app.js"></script></body></html>`;
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://127.0.0.1");
    if (u.pathname === "/app.js") {
      res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8" });
      return res.end(code);
    }
    if (u.pathname === "/" || u.pathname === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(html);
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  try {
    async function openPage(ua, query) {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        userAgent: ua,
      });
      await ctx.addInitScript(() => {
        window.__copiedUrls = [];
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: (t) => {
              window.__copiedUrls.push(t);
              return Promise.resolve();
            },
          },
        });
      });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(base + "/" + (query || ""));
      await page.locator(".journey-google-button").waitFor({ state: "visible" });
      return { ctx, page };
    }

    // 1) LINE 內建瀏覽器：橫幅出現、文案正確、複製按鈕真的複製本站網址
    {
      const { ctx, page } = await openPage(UA.lineIos);
      const guide = page.locator(".journey-webview-guide");
      await guide.waitFor({ state: "visible" });
      assert.equal(await guide.getAttribute("data-in-app-browser"), "line");
      const text = await guide.innerText();
      assert.match(text, /LINE/);
      assert.match(text, /內建的瀏覽器/);
      assert.match(text, /用 Chrome\s*開啟/);
      assert.match(text, /不是你的帳號有問題/);
      await page.locator(".journey-webview-copy").click();
      await page.waitForFunction(() => window.__copiedUrls.length === 1);
      const copied = await page.evaluate(() => window.__copiedUrls[0]);
      assert.equal(copied, page.url());
      await page.locator(".journey-webview-copy", { hasText: "已複製本站網址" }).waitFor();
      await ctx.close();
    }

    // 2) WeChat 內建瀏覽器：橫幅出現且不得誤判為 Messenger
    {
      const { ctx, page } = await openPage(UA.wechatAndroid);
      const guide = page.locator(".journey-webview-guide");
      await guide.waitFor({ state: "visible" });
      assert.equal(await guide.getAttribute("data-in-app-browser"), "wechat");
      assert.match(await guide.innerText(), /WeChat/);
      await ctx.close();
    }

    // 3) 一般 Chrome：不顯示橫幅，Google 按鈕照常
    {
      const { ctx, page } = await openPage(UA.chromeDesktop);
      assert.equal(await page.locator(".journey-webview-guide").count(), 0);
      assert.match(await page.locator(".journey-google-button").innerText(), /使用 Google 登入並同步角色/);
      await ctx.close();
    }

    // 4) LINE + 登入未完成：alert 換成 webview 專屬步驟文案
    {
      const { ctx, page } = await openPage(UA.lineIos, "?flow=1");
      const alert = page.locator(".journey-google-option [role='alert']");
      await alert.waitFor({ state: "visible" });
      const text = await alert.innerText();
      assert.match(text, /Google 登入未完成/);
      assert.match(text, /內建的瀏覽器/);
      assert.match(text, /用 Chrome 開啟/);
      await ctx.close();
    }

    // 5) 一般 Chrome + 登入未完成：維持原文案，不得混入 webview 步驟
    {
      const { ctx, page } = await openPage(UA.chromeDesktop, "?flow=1");
      const alert = page.locator(".journey-google-option [role='alert']");
      await alert.waitFor({ state: "visible" });
      const text = await alert.innerText();
      assert.match(text, /可以重試/);
      assert.doesNotMatch(text, /內建的瀏覽器/);
      assert.equal(await page.locator(".journey-webview-guide").count(), 0);
      await ctx.close();
    }

    assert.deepEqual(errors, [], "pageerror 不應出現：" + errors.join(" | "));
    console.log("QA_WEBVIEW_LOGIN_GUIDE_PASS");
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
