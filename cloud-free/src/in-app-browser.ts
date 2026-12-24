/**
 * App 內建瀏覽器（webview）偵測。
 *
 * 從 LINE／Facebook／Instagram 等 App 內點連結進站時，頁面會開在該 App 的
 * 內建瀏覽器裡；Google 登入是整頁跳轉流程，跳去 Google 後常被 webview
 * 中斷而回不來（2026-12-24 真人玩家實報：按完 Google 本人確認後畫面跳掉、
 * 後端從未收到 callback）。這裡只做 UA 特徵判定，供登入面板顯示
 * 「改用 Chrome 開啟」引導；不改變任何登入行為。
 *
 * 判定順序有意義：Messenger 的 UA 同時帶 FBAN，必須先於 Facebook 命中；
 * LINE／FB 等 App 在 Android webview 裡也會帶「; wv)」標記，具名 App
 * 必須先於泛用 webview 命中，文案才能講出是哪個 App。
 */
export type InAppBrowserApp =
  | "line"
  | "messenger"
  | "facebook"
  | "instagram"
  | "wechat"
  | "webview";

export interface InAppBrowserMatch {
  app: InAppBrowserApp;
  /** 文案裡帶入的 App 名稱；泛用 webview 時為「App」。 */
  label: string;
}

const RULES: ReadonlyArray<{
  app: InAppBrowserApp;
  label: string;
  pattern: RegExp;
}> = [
  // LINE 進站 UA 以「 Line/<版本>」結尾附加（iOS／Android 皆然）。
  { app: "line", label: "LINE", pattern: /\bLine\//i },
  // Messenger iOS 帶 FBAN/MessengerForiOS；另有獨立 Messenger/ 版本標記。
  // 注意 \b：WeChat 的 MicroMessenger/ 也含 Messenger 字樣，不可誤判。
  { app: "messenger", label: "Messenger", pattern: /FBAN\/Messenger|\bMessenger\//i },
  // Facebook App 帶 FBAN／FBAV／FB_IAB 任一標記。
  { app: "facebook", label: "Facebook", pattern: /FBAN|FBAV|FB_IAB/i },
  // Instagram App 直接在 UA 寫出 Instagram 與版本。
  { app: "instagram", label: "Instagram", pattern: /Instagram/i },
  // WeChat 內建瀏覽器帶 MicroMessenger 標記。
  { app: "wechat", label: "WeChat", pattern: /MicroMessenger/i },
  // Android WebView 的泛用標記「; wv)」：不知是哪個 App，但確定是內建瀏覽器。
  { app: "webview", label: "App", pattern: /;\s*wv\)/i },
];

export function detectInAppBrowser(userAgent: string): InAppBrowserMatch | null {
  if (!userAgent) return null;
  for (const rule of RULES) {
    if (rule.pattern.test(userAgent)) return { app: rule.app, label: rule.label };
  }
  return null;
}

/** 讀目前頁面的 UA 做判定；無 navigator（測試／SSR）時回傳 null。 */
export function currentInAppBrowser(): InAppBrowserMatch | null {
  if (typeof navigator === "undefined" || !navigator.userAgent) return null;
  return detectInAppBrowser(navigator.userAgent);
}
