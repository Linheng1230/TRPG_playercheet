import { describe, expect, it } from "vitest";
import { detectInAppBrowser } from "./in-app-browser";

describe("in-app browser (webview) UA detection", () => {
  it("detects LINE on iOS and Android", () => {
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari/604.1 Line/13.4.0",
      ),
    ).toEqual({ app: "line", label: "LINE" });
    // Android LINE 也帶 ; wv)，具名 App 要先於泛用 webview 命中。
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A.230901.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/117.0.0.0 Mobile Safari/537.36 Line/13.15.0",
      ),
    ).toEqual({ app: "line", label: "LINE" });
  });

  it("detects Messenger before Facebook (its UA also carries FBAN)", () => {
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/MessengerForiOS;FBAV/455.1.0.42.116;FBBV/559123456]",
      ),
    ).toEqual({ app: "messenger", label: "Messenger" });
  });

  it("detects Facebook on iOS and Android", () => {
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/455.0.0.32.118;FBBV/559123456;FBDV/iPhone15,3;FBMD/iPhone;FBSN/iOS;FBSV/17.4;FBSS/3;FBID/phone;FBLC/zh_TW;FBOP/5]",
      ),
    ).toEqual({ app: "facebook", label: "Facebook" });
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Linux; Android 13; SM-S918B Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/117.0.5938.60 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/433.0.0.24.161;]",
      ),
    ).toEqual({ app: "facebook", label: "Facebook" });
  });

  it("detects Instagram and WeChat", () => {
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A.230901.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/117.0.0.0 Mobile Safari/537.36 Instagram 302.0.0.23.111 Android (33/13; 420dpi; 1080x2400; Google; Pixel 7; panther; pixel; zh_TW; 512345678)",
      ),
    ).toEqual({ app: "instagram", label: "Instagram" });
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A.230901.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/107.0.5304.105 Mobile Safari/537.36 XWEB/1103 MMWEBSDK/20230805 MMWEBID/1234 MicroMessenger/8.0.42.2460(0x28002A36) WeChat/arm64 Weixin NetType/WIFI Language/zh_TW ABI/arm64",
      ),
    ).toEqual({ app: "wechat", label: "WeChat" });
  });

  it("falls back to a generic webview for an unnamed Android WebView", () => {
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A.230901.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/117.0.0.0 Mobile Safari/537.36",
      ),
    ).toEqual({ app: "webview", label: "App" });
  });

  it("returns null for ordinary browsers", () => {
    // 桌面 Chrome
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      ),
    ).toBeNull();
    // Android Chrome（無 wv、無 App 標記）
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.43 Mobile Safari/537.36",
      ),
    ).toBeNull();
    // iPhone Safari
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
      ),
    ).toBeNull();
    // 桌面 Safari
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
      ),
    ).toBeNull();
  });

  it("does not false-positive on lookalike tokens or empty input", () => {
    expect(detectInAppBrowser("")).toBeNull();
    // 「Streamline/」裡的 line 不是獨立標記，不可誤判為 LINE。
    expect(
      detectInAppBrowser(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Streamline/2.0 Chrome/120.0.0.0",
      ),
    ).toBeNull();
  });
});
