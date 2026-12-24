import { useState } from "react";
import { currentInAppBrowser } from "./in-app-browser";

/**
 * App 內建瀏覽器專用引導橫幅：只在 webview 環境顯示，一般瀏覽器回傳 null。
 * Google 登入在 webview 裡常被中斷，先請玩家改用 Chrome／Safari 開啟本站，
 * 並給一鍵複製網址。只做引導，不攔截、也不改變登入流程本身。
 */
export function InAppBrowserGuide() {
  const match = currentInAppBrowser();
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  if (!match) return null;
  const copyUrl = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw Error("CLIPBOARD_UNAVAILABLE");
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  };
  return (
    <section
      className="journey-webview-guide"
      data-in-app-browser={match.app}
      aria-label="改用瀏覽器開啟的提醒"
    >
      <strong>先換一個瀏覽器開啟，Google 登入比較不會卡住</strong>
      <p>
        你現在是從 {match.label}{" "}
        內建的瀏覽器開啟本站。這種瀏覽器常會讓 Google
        登入中途跳掉、沒反應——不是你的帳號有問題。
      </p>
      <p>
        請點畫面角落的「⋯」選單，選「以其他應用程式開啟」或「用 Chrome
        開啟」，再回來登入。也可以先複製本站網址，貼到 Chrome 或 Safari 開啟：
      </p>
      <button type="button" className="journey-webview-copy" onClick={() => void copyUrl()}>
        {copied ? "已複製本站網址" : "複製本站網址"}
      </button>
      {copyFailed && (
        <p className="journey-webview-copy-failed">
          這個瀏覽器不讓自動複製，請改點畫面角落的「⋯」選單，用「以其他應用程式開啟」直接換到
          Chrome 或 Safari 開啟本站。
        </p>
      )}
    </section>
  );
}
