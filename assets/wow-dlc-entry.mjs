/**
 * Public-safe WoW DLC entry in the existing 2014/2024 chooser.
 * No paid text or entitlement claims. Reuse the existing 2024 creator and verified private provider.
 * The private file picker only stages a session-local provider; it never grants Cloud campaign membership.
 */
import { WOW_DLC_RELEASE, WOW_DLC_ID, WOW_PUBLIC_SPECIES, WOW_PUBLIC_CLASSES, WOW_PUBLIC_SPECIALIZATIONS, WOW_PUBLIC_ORIGIN_BRANCHES, WOW_PUBLIC_SPELLS } from "./wow-dlc-policy.mjs";

const P0 = Object.freeze([
  "創角步驟、物種與特性",
  "官方 13 職業／40 專精 Lv1–3 與資源",
  "背景／起源、屬性、熟練與技能",
  "Lv1–3 法術、升級與子職選擇",
  "初始裝備、存檔、JSON 與角色卡",
]);

function createText(tag, message, root = document) {
  const el = root.createElement(tag);
  el.textContent = message;
  return el;
}

let wowPrivateProjectionPromise = null;
async function installPrivateCreatorProjection(root, provider) {
  const win = root?.defaultView;
  if (!win || !provider?.ok || !win.WowDlcPublicMetadata) return null;
  if (win.WowPrivateCreatorProjection) {
    if(win.WowPrivateCreatorProjection.matchesProvider?.(provider)){
      win.WowPrivateCreatorProjection.renderAll?.();return win.WowPrivateCreatorProjection;
    }
    win.WowPrivateCreatorProjection.clear?.();
    delete win.WowPrivateCreatorProjection;
  }
  if (wowPrivateProjectionPromise) return wowPrivateProjectionPromise;
  wowPrivateProjectionPromise = (async () => {
    const url = new URL("assets/wow-private-creator-projection.mjs?v=20261223-wow30-recovery", win.location.href).href;
    const mod = await import(url);
    const bridge = {
      isCurrentProvider: () => win.WowPrivateRulesProvider===provider,
      snapshotResource: () => {try{return win.PlayStatusUndo5R?.snapshot(S)}catch{return null}},
      recordResource: (before,label) => {try{if(before)win.PlayStatusUndo5R?.record(S,label,before,syncPlayHP())}catch{}},
      getState: () => {
        try { return typeof S !== "undefined" ? S : null; } catch { return null; }
      },
      save: () => {
        try { if (typeof saveCurrent === "function") saveCurrent(true); } catch {}
      },
      renderClasses: () => {
        try { if (typeof renderClasses === "function") renderClasses(); } catch {}
      },
      renderLevel: () => {
        try { if (typeof renderLevel === "function") renderLevel(); } catch {}
      },
      renderPlay: () => {
        try { if (typeof renderPlayStatusTab === "function") renderPlayStatusTab(); } catch {}
      },
      update: () => {
        try { if (typeof update === "function") update(); } catch {}
      },
      slots: () => {try{return playStatusSlots()}catch{return []}},
      classResources: () => {try{return classResources()}catch{return []}},
      originContext: () => {try{return typeof wowOriginInfo5R==="function"?wowOriginInfo5R():null}catch{return null}},
      runeWeapons:()=>{try{return [...new Set(S.gear.weapons||[])].filter(n=>S.gear.weapons.filter(x=>x===n).length===1&&WEAPONS.some(w=>w[1]===n&&w[0].includes("近戰")))}catch{return []}},
      renderSpells:()=>{try{renderSpells()}catch{}},
      notify:m=>{try{toast(m)}catch{}},
      resourceContext: () => {
        try {
          const abilities={};
          for(const key of ["str","dex","con","int","wis","cha"]){
            const score=typeof finalScore==="function"?finalScore(key):null;
            abilities[key]=score==null?null:(typeof mod==="function"?mod(score):Math.floor((score-10)/2));
          }
          return {
            proficiency:typeof pb==="function"?pb():null,
            level:typeof S!=="undefined"?Number(S.level)||null:null,
            abilities,
          };
        } catch { return {}; }
      },
    };
    const api = mod.installWowPrivateCreatorProjection({
      root, provider, meta: win.WowDlcPublicMetadata, bridge,
    });
    if (!api?.ok) return api;
    Object.defineProperty(win, "WowPrivateCreatorProjection", {
      value: api, configurable: true, enumerable: false,
    });
    const hooks = [
      ["renderClasses", "renderClasses"],
      ["renderLevel", "renderLevel"],
      ["renderSpells", "renderSpells"],
      ["renderPlayStatusTab", "renderPlay"],
      ["renderFinal", "renderFinal"],
    ];
    let wrapped = 0;
    for (const [name, after] of hooks) {
      const original = win[name];
      if (typeof original !== "function" || original.__wowPrivateProjectionWrapped) continue;
      const wrapper = function (...args) {
        const result = original.apply(this, args);
        queueMicrotask(() => win.WowPrivateCreatorProjection?.[after]?.());
        return result;
      };
      Object.defineProperty(wrapper, "__wowPrivateProjectionWrapped", { value: true });
      win[name] = wrapper;
      wrapped++;
    }
    // Some creator functions may be global lexical bindings instead of window properties.
    // In that case, user interactions still refresh the projection without mutating core state.
    if (wrapped < hooks.length && !win.__wowPrivateRefreshBound) {
      win.__wowPrivateRefreshBound=true;
      const refresh = () => queueMicrotask(() => win.WowPrivateCreatorProjection?.renderAll?.());
      root.addEventListener?.("click", refresh, true);
      root.addEventListener?.("change", refresh, true);
    }
    // Boot may have refused the save before the authenticated provider arrived.
    // Restore only the existing selected, authorized save when no draft/class is active.
    try {
      if(typeof S!=="undefined"&&!S.cls&&typeof storageAvailable==="function"&&storageAvailable()){
        const id=win.localStorage.getItem(SK.cur);
        const saved=id&&JSON.parse(win.localStorage.getItem(SK.char(id))||"null");
        if(saved?.id===id&&saved.dlcId==="wow-2026"&&wowRestoreIdentity5R(saved).ok&&deserialize(saved).ok)refreshAll();
      }
    } catch {}
    api.renderAll?.();
    // Close only after the private projection has installed on the 2024 creator.
    if (bridge.getState()?.ruleset === "2024") root.getElementById("rulesetModal")?.classList.remove("open");
    return api;
  })().finally(() => { wowPrivateProjectionPromise = null; });
  return wowPrivateProjectionPromise;
}

async function consumePrivateProvider(root) {
  const win = root.defaultView;
  if (!win || new URLSearchParams(win.location.search).get("wow-private") !== "1") return null;
  try {
    const url = new URL("assets/wow-dlc-private-provider-session.mjs?v=926894b33733c803", win.location.href).href;
    const mod = await import(url);
    const result = await mod.consumeStagedWowPrivateRules({ storage: win.sessionStorage });
    if (result?.ok) {
      Object.defineProperty(win, "WowPrivateRulesProvider", {
        value: Object.freeze(result), configurable: true, enumerable: false,
      });
    }
    return result;
  } catch {
    return { ok:false, reason:"PRIVATE_RULE_PROVIDER_UNAVAILABLE" };
  }
}

export function installWowDlcEntry(root = document) {
  const host = root.querySelector(".ruleset-chooser");
  const win = root.defaultView;
  if (win && !win.WowDlcPublicMetadata)
    Object.defineProperty(win, "WowDlcPublicMetadata", {
      value:Object.freeze({classes:WOW_PUBLIC_CLASSES,specializations:WOW_PUBLIC_SPECIALIZATIONS,species:WOW_PUBLIC_SPECIES,branches:WOW_PUBLIC_ORIGIN_BRANCHES,spells:WOW_PUBLIC_SPELLS}),
      configurable:true, enumerable:false,
    });
  if (win && !win.__wowPrivateProviderReadyListener) {
    Object.defineProperty(win, "__wowPrivateProviderReadyListener", { value: true, configurable: true });
    win.addEventListener("wow-private-provider-ready", () => {
      const provider = win.WowPrivateRulesProvider;
      if (provider?.ok) {
        void installPrivateCreatorProjection(root, provider).then(() => {
          if (typeof syncRulesetUI === "function") syncRulesetUI();
          refreshWowModeAccess();
        }).catch(() => refreshWowModeAccess());
      } else {
        win.WowPrivateCreatorProjection?.clear?.();
        try{if(S?.play?.wowVampiricBlood2024){S.play.wowVampiricBlood2024=null;syncPlayHP();update();renderPlayStatusTab();}}catch{}
        refreshWowModeAccess();
        try{if(S?.step===9&&typeof renderSpellRefList==="function")renderSpellRefList()}catch{}
      }
    });
  }
  win?.GlobalSearch5R?.rebuild?.();
  if (!host) return { ok: false, reason: "CHOOSER_NOT_FOUND" };
  if (root.getElementById("wowDlcEntry"))
    return { ok: true, alreadyInstalled: true };

  const entry = createText("button", "", root);
  entry.type = "button";
  entry.id = "wowDlcEntry";
  entry.className = "ruleset-card";
  entry.setAttribute("aria-pressed", "false");
  entry.setAttribute("aria-label", "切換到魔獸世界 DLC 創角模式");
  entry.appendChild(createText("b", "魔獸世界 DLC · 2024", root));
  entry.appendChild(createText("span", "點一下直接切換；13 職業／40 專精／Lv1～3 由 GM 授權戰役提供正式能力。", root));

  const dlg = root.createElement("dialog");
  dlg.id = "wowDlcReadiness";
  dlg.setAttribute("aria-label", "魔獸世界 DLC 開放狀態");
  dlg.style.cssText = "box-sizing:border-box;max-width:min(92vw,620px);max-height:85vh;overflow:auto;padding:clamp(14px,3vw,24px);color:#f2e8cf;background:#30291f;border:1px solid #b89a5d;border-radius:12px;line-height:1.7";
  const heading = createText("h3", "魔獸世界 DLC｜開始創角", root);
  heading.style.cssText = "font-size:1.15rem;line-height:1.4;margin:0 0 12px";
  dlg.appendChild(heading);
  dlg.appendChild(createText("p", "模式隔離：WoW DLC 與 D&D 5R（2024）分開計算、不共享權限；公開頁只列名稱，正式能力由 GM 授權戰役載入。", root));
  dlg.appendChild(createText("p", "混搭方式：WoW 官方物種優先，亦可申請 D&D 5R 物種；特殊物種須由 GM 核准。同一角色不可疊加兩套物種特性。", root));
  dlg.appendChild(createText("p", "已提供 WoW Lv1～3 原生創角入口。私人規則不會公開；請由 GM 戰役載入授權 Provider，或從這台電腦選擇私人規則檔案。", root));
  const privateStatus = createText("p", "", root);
  privateStatus.hidden = true;
  privateStatus.id = "wowPrivateProviderStatus";
  privateStatus.setAttribute("role", "status");
  dlg.appendChild(privateStatus);
  const list = root.createElement("ul");
  for (const title of P0)
    list.appendChild(createText("li", title, root));
  dlg.appendChild(list);
  // Names are permitted, public-safe metadata from source chapter titles.
  // Do not treat any listed chapter as a currently playable option.
  const catalogDetails = {};
  const addNames = (title, entries, key) => {
    const detail = root.createElement("details");
    detail.setAttribute("data-wow-catalog", key); catalogDetails[key] = detail;
    detail.style.cssText = "margin:10px 0;padding:8px 10px;border:1px solid #786443;border-radius:8px";
    detail.appendChild(createText("summary", title + "（僅名稱預覽）", root));
    detail.appendChild(createText("p", entries.map(x => x.zh + " " + x.en).join("、"), root));
    dlg.appendChild(detail);
  };
  addNames("WoW 物種來源章節 16 類", WOW_PUBLIC_SPECIES, "species");
  addNames("WoW 職業來源章節 13 類", WOW_PUBLIC_CLASSES, "classes");
  addNames("WoW 擴充法術 30 道",WOW_PUBLIC_SPELLS,"spells");
  const detail=root.createElement("details");
  detail.setAttribute("data-wow-catalog","specializations"); catalogDetails.specializations=detail;
  detail.style.cssText="margin:10px 0;padding:8px 10px;border:1px solid #786443;border-radius:8px";
  detail.appendChild(createText("summary","40 個專精（僅名稱預覽）",root));
  detail.appendChild(createText("p","專精於 Lv3 才正式選擇；Lv1–2 不會提前給予專精能力。",root));
  for(const cls of WOW_PUBLIC_CLASSES){
    const p=createText("p","",root);
    p.appendChild(createText("b",cls.zh+" "+cls.en+"：",root));
    p.appendChild(createText("span",WOW_PUBLIC_SPECIALIZATIONS.filter(x=>x.classId===cls.id).map(x=>x.zh+" "+x.en).join("、"),root));
    detail.appendChild(p);
  }
  dlg.appendChild(detail);
  const branch=root.createElement("details");
  branch.setAttribute("data-wow-catalog","branches"); catalogDetails.branches=branch;
  branch.style.cssText=detail.style.cssText;
  branch.appendChild(createText("summary","5 個物種分支（僅名稱預覽）",root));
  branch.appendChild(createText("p",WOW_PUBLIC_ORIGIN_BRANCHES.map(x=>x.zh).join("、"),root));
  dlg.appendChild(branch);
  dlg.appendChild(createText("p", "完整 WoW 規則及能力說明僅在已驗證私人資料載入後顯示；無授權時不會偽裝成可以創角。", root));
  dlg.appendChild(createText("p", "公開清單只顯示名稱；正式角色能力、法術與專精會從已驗證的私人資料讀入。", root));
  dlg.appendChild(createText("p", "現有 D&D 5E（2014）和 D&D 5R（2024）角色建立流程不受此 DLC 預告影響。", root));
  const close = createText("button", "返回規則選擇", root);
  close.type = "button";
  close.style.cssText = "padding:10px 16px;cursor:pointer;margin-top:8px;background:#b89a5d;color:#20190f;border:1px solid #efd49b;border-radius:6px;font-weight:700";
  close.addEventListener("click", () => dlg.close());
  dlg.appendChild(close);

  // Selection happens in the native creator. Never make the preview/file modal
  // the default path: entitled players use the existing authenticated Cloud Vault.
  const inlineAccess = root.createElement("section");
  inlineAccess.id = "wowDlcInlineAccess";
  inlineAccess.hidden = true;
  inlineAccess.setAttribute("role", "status");
  inlineAccess.appendChild(createText("h3", "已切換至魔獸世界 DLC", root));
  inlineAccess.appendChild(createText("p",
    "此規則模式已選取。13 職業與 40 專精的正式能力需讀取 GM 已授權的私人規則，未授權前不會顯示成普通 2024 職業，也不會改寫你的其他角色。", root));
  const authorizedLink = root.createElement("a");
  authorizedLink.href = "./cloud-vault/?wow-creator=1#wow-campaign-setup";
  authorizedLink.textContent = "檢查 WoW 戰役授權並繼續";
  authorizedLink.className = "wow-dlc-authorized-link";
  inlineAccess.appendChild(authorizedLink);
  inlineAccess.appendChild(createText("p",
    "若所屬戰役已安裝私人規則，系統會驗證後帶你繼續創角；若戰役尚未安裝，下一頁會清楚標示由 GM 一次完成授權設定，不會出現不存在的創角按鈕。", root));
  const authStatus = createText("p",
    "授權狀態：尚未載入私人規則（等待 GM 戰役授權）。等待期間可先查公開名稱目錄：13 職業／40 專精／16 物種章節／5 分支僅名稱預覽，不含正式效果；專精於 Lv3 才正式選擇，Lv1–2 不提前給予。可用上方全域搜尋查詢這些名稱。", root);
  authStatus.id = "wowDlcAuthStatus";
  inlineAccess.appendChild(authStatus);
  const catalogButton = createText("button", "瀏覽公開名稱目錄（僅名稱預覽）", root);
  catalogButton.type = "button";
  catalogButton.id = "wowDlcCatalogButton";
  catalogButton.addEventListener("click", () => openWowCatalog());
  inlineAccess.appendChild(catalogButton);
  const advanced = root.createElement("details");
  const advancedSummary = createText("summary", "離線單機備援（進階選項）", root);
  advanced.appendChild(advancedSummary);
  const offline = createText("button", "開啟離線私人檔案匯入", root);
  offline.type = "button";
  offline.addEventListener("click", () => {
    if (typeof dlg.showModal === "function") dlg.showModal();
  });
  advanced.appendChild(offline);
  inlineAccess.appendChild(advanced);
  root.querySelector(".step-panel[data-step=\"0\"]")?.appendChild(inlineAccess);
  const inlineStyle = root.createElement("style");
  inlineStyle.textContent = `
    #wowDlcInlineAccess[hidden]{display:none!important}
    #wowDlcInlineAccess{max-width:850px;margin:18px 0;padding:20px 22px;
      border:2px solid #9e784d;border-radius:10px;background:#f6f0e2;
      color:#49392a;box-shadow:0 5px 22px #3c2e2117;line-height:1.75}
    #wowDlcInlineAccess h3{margin:0 0 10px;color:#604624}
    #wowDlcInlineAccess p{margin:10px 0}
    #wowDlcInlineAccess .wow-dlc-authorized-link{display:inline-block;min-height:44px;
      padding:10px 18px;background:#806139;color:white;border-radius:7px;
      font-weight:700;text-decoration:none}
    #wowDlcInlineAccess .wow-dlc-authorized-link:focus-visible{
      outline:3px solid #266d6c;outline-offset:3px}
    #wowDlcInlineAccess details{margin-top:14px;font-size:.9rem}
    #wowDlcInlineAccess summary{cursor:pointer;min-height:30px}
    #wowDlcInlineAccess details button{padding:9px 13px;min-height:40px}
    body.wow-private-awaiting #classGrid,
    body.wow-private-awaiting #classDetail,
    body.wow-private-awaiting .step-panel[data-step="0"] .class-confirm-controls,
    body.wow-private-awaiting .step-panel[data-step="0"] .step-nav,
    body.wow-private-awaiting #stepNav{display:none!important}
    @media(max-width:390px){#wowDlcInlineAccess{padding:14px 15px}}
  `;
  root.head?.appendChild(inlineStyle);
  function refreshWowModeAccess() {
    if (!win?.location) return;
    const selected = new URLSearchParams(win.location.search).get("wow-private") === "1" &&
      (typeof S === "undefined" || S.ruleset === "2024");
    const waiting = selected && !(win.WowPrivateRulesProvider?.ok === true &&
      win.WowPrivateCreatorProjection?.ok === true);
    inlineAccess.hidden = !waiting;
    root.body?.classList?.toggle("wow-private-awaiting", waiting);
    entry.classList?.toggle("selected", selected);
    entry.setAttribute("aria-pressed", String(selected));
  }
  function openWowCatalog(section) {
    const target = catalogDetails[section] || null;
    for (const [key, el] of Object.entries(catalogDetails)) el.open = el === target;
    if (typeof dlg.showModal === "function" && !dlg.open) dlg.showModal();
    else dlg.open = true;
    target?.scrollIntoView?.({ block: "start" });
    return true;
  }
  if (win && !win.WowDlcEntry) Object.defineProperty(win, "WowDlcEntry", {
    value: Object.freeze({refresh:refreshWowModeAccess, openCatalog:openWowCatalog}), configurable:true,
  });

  // The third rules mode activates the existing 2024 WoW creator state, not a new rules engine.
  function beginWowCreation(){
    // Match the House Rules chooser: select the mode immediately, without a
    // second preview dialog or requiring client-side file upload.
    if (!win?.location || typeof S === "undefined") return false;
    const alreadySelected = new URLSearchParams(win.location.search).get("wow-private") === "1" &&
      S.ruleset === "2024";
    const ready = win.WowPrivateRulesProvider?.ok === true;
    if (alreadySelected && (!S.cls || (ready && S.wowClassId))) {
      root.getElementById("rulesetModal")?.classList.remove("open");
      refreshWowModeAccess();
      if (!S.cls && typeof go === "function") go(0);
      return true;
    }
    if (S.cls && !win.confirm("切換至魔獸世界 DLC？目前角色會先保留存檔。")) return true;
    try {
      if (S.cls && typeof saveCurrent === "function" && !saveCurrent(true)) return true;
      const url = new URL(win.location.href);
      url.searchParams.set("wow-private", "1");
      win.history.replaceState(win.history.state, "", url.href);
      S.ruleset = "2024";
      resetState();
      syncRulesetUI();
      refreshAll();
      go(0);
      if (dlg.open) dlg.close();
      root.getElementById("rulesetModal")?.classList.remove("open");
      refreshWowModeAccess();
      if (typeof toast === "function") toast(ready ?
        "已切換至 WoW DLC，開始創角" : "已切換至 WoW DLC，請選擇 GM 已授權的戰役");
      return true;
    } catch {
      refreshWowModeAccess();
      return false;
    }
  }
  entry.addEventListener("click", () => { beginWowCreation(); });
  const access=root.createElement("section");
  access.id="wowDlcPrivateAccess";
  access.style.cssText="margin:16px 0;padding:12px;border:1px solid #9d8454;border-radius:9px;display:grid;gap:10px";
  access.appendChild(createText("strong","選擇 WoW 私人規則來源",root));
  const cloud=root.createElement("a");
  cloud.href="./cloud-vault/";
  cloud.textContent="從雲端角色庫選擇 GM 已授權的戰役";
  cloud.style.cssText="color:#f4d79d;text-decoration:underline;font-weight:700";
  access.appendChild(cloud);
  access.appendChild(createText("p","或使用這台電腦的私人規則 JSON：僅在本機創角、保存並匯出 JSON／PDF；不會上傳私人檔案，雲端仍需 GM 戰役授權。重新開啟頁面時須再選擇檔案。",root));
  const mfLabel=createText("label","私人規則清單 manifest.private.json",root);
  const mf=root.createElement("input");mf.id="wowPrivateManifestFile";mf.type="file";mf.accept=".json,application/json";
  mfLabel.appendChild(mf);access.appendChild(mfLabel);
  const cbLabel=createText("label","私人規則內容 bundle.private.json",root);
  const cb=root.createElement("input");cb.id="wowPrivateBundleFile";cb.type="file";cb.accept=".json,application/json";
  cbLabel.appendChild(cb);access.appendChild(cbLabel);
  const localButton=createText("button","載入私人規則並開始 WoW 創角",root);
  localButton.type="button";localButton.id="wowPrivateLoadLocal";
  localButton.style.cssText="padding:10px 14px;cursor:pointer;background:#b89a5d;color:#20190f;border:1px solid #efd49b;border-radius:6px;font-weight:700";
  access.appendChild(localButton);
  const loadStatus=createText("p","",root);
  loadStatus.id="wowPrivateLoadStatus";loadStatus.setAttribute("role","status");access.appendChild(loadStatus);
  localButton.addEventListener("click",async()=>{
    if(!win||!mf.files?.[0]||!cb.files?.[0]){
      loadStatus.textContent="請先選擇 manifest.private.json 和 bundle.private.json 兩個檔案。";return;
    }
    if(typeof S!=="undefined"&&S.cls&&
       !win.confirm("載入後會建立新的 WoW 角色，目前角色將先儲存。確定繼續？"))return;
    if(mf.files[0].size>2_000_000||cb.files[0].size>2_000_000){
      loadStatus.textContent="私人規則檔案超過單檔 2MB 上限。";return;
    }
    localButton.disabled=true;loadStatus.textContent="正在驗證來源 SHA256…";
    try{
      const [manifestJson,contentBundleJson]=await Promise.all([mf.files[0].text(),cb.files[0].text()]);
      const sha=async raw=>{
        const b=await win.crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw));
        return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
      };
      const [manifestSha,contentBundleSha]=await Promise.all([sha(manifestJson),sha(contentBundleJson)]);
      const contract=await import(new URL("assets/wow-dlc-private-provider-contract.mjs?v=f05f6abd6317359a",win.location.href).href);
      const sourceSnapshotSha=contract.WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256;
      if(!contract.wowPrivateCanonicalPair(manifestSha,contentBundleSha,sourceSnapshotSha))
        throw Error("PRIVATE_RULE_SOURCE_MISMATCH");
      const staged=await import(new URL("assets/wow-dlc-private-provider-session.mjs?v=926894b33733c803",win.location.href).href);
      // Use the pre-existing private session consumer. This offline-only scope is
      // deliberately not a Production campaign and cannot grant server entitlement.
      win.sessionStorage.setItem(staged.WOW_PRIVATE_RULE_STAGE_KEY,JSON.stringify({
        v:1,campaignId:"local-private-only",revision:1,manifestJson,contentBundleJson,
        manifestSha,contentBundleSha,sourceSnapshotSha,stagedAt:Date.now(),
      }));
      if(typeof S!=="undefined"&&S.cls&&typeof saveCurrent==="function"&&!saveCurrent(true)){
        win.sessionStorage.removeItem(staged.WOW_PRIVATE_RULE_STAGE_KEY);
        throw Error("LOCAL_CHARACTER_SAVE_FAILED");
      }
      loadStatus.textContent="來源驗證成功，正在進入 WoW 創角…";
      const url=new URL(win.location.href);url.searchParams.set("wow-private","1");
      win.location.assign(url.href);
    }catch{
      loadStatus.textContent="驗證失敗：請選擇同一個已核准版本的兩份私人規則檔案。原角色未更動。";
      localButton.disabled=false;
    }
  });
  dlg.appendChild(access);
  root.body.appendChild(dlg);
  host.appendChild(entry);
  refreshWowModeAccess();
  void consumePrivateProvider(root).then(result => {
    if (!result) return;
    privateStatus.hidden = false;
    if (result.ok) {
      const title = entry.querySelector?.("b");
      const subtitle = entry.querySelector?.("span");
      if (title) title.textContent = "魔獸世界 DLC · 開始創角";
      if (subtitle) subtitle.textContent = "Lv1～3 私人規則已驗證，直接使用本團 WoW 創角。";
      privateStatus.textContent = "已驗證 "+Object.keys(result.contentBundle.records).length+" 筆私人能力資料。";
      win?.dispatchEvent(new Event("wow-private-provider-ready"));
      void installPrivateCreatorProjection(root, result).then(() => {
        if (typeof syncRulesetUI === "function") syncRulesetUI();
        refreshWowModeAccess();
      }).catch(() => {
        // Do not expose core 2024 choices as playable WoW if projection fails.
        refreshWowModeAccess();
      });
    } else {
      privateStatus.textContent = "尚未取得 GM 授權的私人規則。請先到雲端角色庫選擇戰役。";
      refreshWowModeAccess();
    }
  });
  return { ok: true, dlcId: WOW_DLC_ID, modeSelectable: true, privateProviderRequired: true, publicRulebookReleaseBlocked: !WOW_DLC_RELEASE.publicRulebookEnabled };
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", () => installWowDlcEntry(document), { once: true });
  else installWowDlcEntry(document);
}
