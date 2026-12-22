// AUTO-GENERATED public-safe script. Source: assets/wow-dlc-entry.mjs
// Run node scripts/build-wow-dlc-entry.mjs to regenerate; NEVER add paid prose.
(()=>{
"use strict";
const WOW_DLC_ID = "wow-2026";
const WOW_DLC_RELEASE = Object.freeze({"eventDate":"2026-12-19","playerCount":4,"level":2,"publicRulebookEnabled":false,"licensedProviderStatus":"BLOCKED"});
const WOW_PUBLIC_SPECIES = Object.freeze([{"id":"dracthyr","zh":"龍希爾","en":"Dracthyr","journalId":"wowDracthyr00000"},{"id":"draenei","zh":"德萊尼","en":"Draenei","journalId":"wowDraenei000000"},{"id":"dwarf","zh":"矮人","en":"Dwarf","journalId":"wowDwarf00000000"},{"id":"earthen","zh":"土靈","en":"Earthen","journalId":"wowEarthen000000"},{"id":"elf","zh":"精靈","en":"Elf","journalId":"wowElf0000000000"},{"id":"forsaken","zh":"被遺忘者","en":"Forsaken","journalId":"wowForsaken00000"},{"id":"gnome","zh":"地精","en":"Gnome","journalId":"wowGnome00000000"},{"id":"goblin","zh":"哥布林","en":"Goblin","journalId":"wowGoblin0000000"},{"id":"haranir","zh":"哈拉尼爾","en":"Haranir","journalId":"wowHaranir000000"},{"id":"human","zh":"人類","en":"Human","journalId":"wowHuman00000000"},{"id":"orc","zh":"獸人","en":"Orc","journalId":"wowOrc0000000000"},{"id":"pandaren","zh":"熊貓人","en":"Pandaren","journalId":"wowPandaren00000"},{"id":"tauren","zh":"牛頭人","en":"Tauren","journalId":"wowTauren0000000"},{"id":"troll","zh":"食人妖","en":"Troll","journalId":"wowTroll00000000"},{"id":"vulpera","zh":"狐狸人","en":"Vulpera","journalId":"wowVulpera000000"},{"id":"worgen","zh":"狼人","en":"Worgen","journalId":"wowWorgen0000000"}]);
const WOW_PUBLIC_CLASSES = Object.freeze([{"id":"death-knight","zh":"死亡騎士","en":"Death Knight","journalId":"wowDeathKnight00","coreClassId":"paladin"},{"id":"demon-hunter","zh":"惡魔獵人","en":"Demon Hunter","journalId":"wowDemonHunter00","coreClassId":"ranger"},{"id":"druid","zh":"德魯伊","en":"Druid","journalId":"wowDruid00000000","coreClassId":"druid"},{"id":"evoker","zh":"喚能師","en":"Evoker","journalId":"wowEvoker0000000","coreClassId":"sorcerer"},{"id":"hunter","zh":"獵人","en":"Hunter","journalId":"wowHunter0000000","coreClassId":"ranger"},{"id":"mage","zh":"法師","en":"Mage","journalId":"wowMage000000000","coreClassId":"wizard"},{"id":"monk","zh":"武僧","en":"Monk","journalId":"wowMonk000000000","coreClassId":"monk"},{"id":"paladin","zh":"聖騎士","en":"Paladin","journalId":"wowPaladin000000","coreClassId":"paladin"},{"id":"priest","zh":"牧師","en":"Priest","journalId":"wowPriest0000000","coreClassId":"cleric"},{"id":"rogue","zh":"盜賊","en":"Rogue","journalId":"wowRogue00000000","coreClassId":"rogue"},{"id":"shaman","zh":"薩滿","en":"Shaman","journalId":"wowShaman0000000","coreClassId":"barbarian"},{"id":"warlock","zh":"術士","en":"Warlock","journalId":"wowWarlock000000","coreClassId":"warlock"},{"id":"warrior","zh":"戰士","en":"Warrior","journalId":"wowWarrior000000","coreClassId":"fighter"}]);
const WOW_PUBLIC_SPECIALIZATIONS = Object.freeze([{"id":"death-knight.blood","classId":"death-knight","zh":"血魄","en":"Blood","coreSubclassName":null,"sourceKind":"wow"},{"id":"death-knight.frost","classId":"death-knight","zh":"冰霜","en":"Frost","coreSubclassName":null,"sourceKind":"wow"},{"id":"death-knight.unholy","classId":"death-knight","zh":"穢邪","en":"Unholy","coreSubclassName":null,"sourceKind":"wow"},{"id":"demon-hunter.devourer","classId":"demon-hunter","zh":"吞噬","en":"Devourer","coreSubclassName":null,"sourceKind":"wow"},{"id":"demon-hunter.havoc","classId":"demon-hunter","zh":"災虐","en":"Havoc","coreSubclassName":null,"sourceKind":"wow"},{"id":"demon-hunter.vengeance","classId":"demon-hunter","zh":"復仇","en":"Vengeance","coreSubclassName":null,"sourceKind":"wow"},{"id":"druid.balance","classId":"druid","zh":"平衡","en":"Balance","coreSubclassName":"Circle of the Stars","sourceKind":"core"},{"id":"druid.feral","classId":"druid","zh":"野性","en":"Feral","coreSubclassName":"Circle of the Moon","sourceKind":"core"},{"id":"druid.guardian","classId":"druid","zh":"守護","en":"Guardian","coreSubclassName":"Circle of the Moon","sourceKind":"core"},{"id":"druid.restoration","classId":"druid","zh":"恢復","en":"Restoration","coreSubclassName":"Circle of the Land","sourceKind":"core"},{"id":"evoker.augmentation","classId":"evoker","zh":"強化","en":"Augmentation","coreSubclassName":"Draconic Sorcery","sourceKind":"core"},{"id":"evoker.devastation","classId":"evoker","zh":"破滅","en":"Devastation","coreSubclassName":"Draconic Sorcery","sourceKind":"core"},{"id":"evoker.preservation","classId":"evoker","zh":"保存","en":"Preservation","coreSubclassName":"Draconic Sorcery","sourceKind":"core"},{"id":"hunter.beast-mastery","classId":"hunter","zh":"獸王","en":"Beast Mastery","coreSubclassName":"Beast Master","sourceKind":"core"},{"id":"hunter.marksmanship","classId":"hunter","zh":"射擊","en":"Marksmanship","coreSubclassName":"Hunter","sourceKind":"core"},{"id":"hunter.survival","classId":"hunter","zh":"生存","en":"Survival","coreSubclassName":"Beast Master","sourceKind":"core"},{"id":"mage.arcane","classId":"mage","zh":"秘法","en":"Arcane","coreSubclassName":"Evoker","sourceKind":"core"},{"id":"mage.fire","classId":"mage","zh":"火焰","en":"Fire","coreSubclassName":"Evoker","sourceKind":"core"},{"id":"mage.frost","classId":"mage","zh":"冰霜","en":"Frost","coreSubclassName":"Evoker","sourceKind":"core"},{"id":"monk.brewmaster","classId":"monk","zh":"酒仙","en":"Brewmaster","coreSubclassName":null,"sourceKind":"wow"},{"id":"monk.mistweaver","classId":"monk","zh":"織霧","en":"Mistweaver","coreSubclassName":"Warrior of Mercy","sourceKind":"core"},{"id":"monk.windwalker","classId":"monk","zh":"御風","en":"Windwalker","coreSubclassName":"Warrior of the Open Hand","sourceKind":"core"},{"id":"paladin.holy","classId":"paladin","zh":"神聖","en":"Holy","coreSubclassName":null,"sourceKind":"wow"},{"id":"paladin.protection","classId":"paladin","zh":"防護","en":"Protection","coreSubclassName":"Oath of Devotion","sourceKind":"core"},{"id":"paladin.retribution","classId":"paladin","zh":"懲戒","en":"Retribution","coreSubclassName":"Oath of Vengeance","sourceKind":"core"},{"id":"priest.discipline","classId":"priest","zh":"戒律","en":"Discipline","coreSubclassName":null,"sourceKind":"wow"},{"id":"priest.holy","classId":"priest","zh":"神聖","en":"Holy","coreSubclassName":"Life Domain","sourceKind":"core"},{"id":"priest.shadow","classId":"priest","zh":"暗影","en":"Shadow","coreSubclassName":null,"sourceKind":"wow"},{"id":"rogue.assassination","classId":"rogue","zh":"刺殺","en":"Assassination","coreSubclassName":"Assassin","sourceKind":"core"},{"id":"rogue.outlaw","classId":"rogue","zh":"暴徒","en":"Outlaw","coreSubclassName":null,"sourceKind":"wow"},{"id":"rogue.subtlety","classId":"rogue","zh":"敏銳","en":"Subtlety","coreSubclassName":"Soulknife","sourceKind":"core"},{"id":"shaman.elemental","classId":"shaman","zh":"元素","en":"Elemental","coreSubclassName":null,"sourceKind":"wow"},{"id":"shaman.enhancement","classId":"shaman","zh":"增強","en":"Enhancement","coreSubclassName":null,"sourceKind":"wow"},{"id":"shaman.restoration","classId":"shaman","zh":"恢復","en":"Restoration","coreSubclassName":"Path of the World Tree","sourceKind":"core"},{"id":"warlock.affliction","classId":"warlock","zh":"痛苦","en":"Affliction","coreSubclassName":"Great Old One Patron","sourceKind":"core"},{"id":"warlock.demonology","classId":"warlock","zh":"惡魔學識","en":"Demonology","coreSubclassName":"Fiend Patron","sourceKind":"core"},{"id":"warlock.destruction","classId":"warlock","zh":"毀滅","en":"Destruction","coreSubclassName":"Fiend Patron","sourceKind":"core"},{"id":"warrior.arms","classId":"warrior","zh":"武器","en":"Arms","coreSubclassName":"Battle Master","sourceKind":"core"},{"id":"warrior.fury","classId":"warrior","zh":"狂怒","en":"Fury","coreSubclassName":"Champion","sourceKind":"core"},{"id":"warrior.protection","classId":"warrior","zh":"防護","en":"Protection","coreSubclassName":"Battle Master","sourceKind":"core"}]);
const WOW_PUBLIC_ORIGIN_BRANCHES = Object.freeze([{"id":"gnome:mechagnome","zh":"機械地精"},{"id":"elf:wowsptBloodElf00","zh":"血精靈"},{"id":"elf:wowsptNightElf00","zh":"夜精靈"},{"id":"elf:wowsptVoidElf000","zh":"虛無精靈"},{"id":"elf:wowsptNightborne","zh":"夜裔"}]);
const WOW_PUBLIC_SPELLS = Object.freeze([{"id":"wowsplWrath00000","zh":"憤怒","en":"Wrath","level":0},{"id":"wowsplMoonfire00","zh":"月火術","en":"Moonfire","level":1},{"id":"wowsplFeralProwl","zh":"野性潛行","en":"Feral Prowl","level":2},{"id":"wowsplRoarUrsoc0","zh":"厄索克之吼","en":"Roar of Ursoc","level":2},{"id":"wowsplRegrowth00","zh":"癒合","en":"Regrowth","level":3},{"id":"wowsplStarfall00","zh":"星殞","en":"Starfall","level":4},{"id":"wowsplInnervate0","zh":"啟動","en":"Innervate","level":5},{"id":"wowsplTranquilit","zh":"寧靜","en":"Tranquility","level":6},{"id":"wowsplTreeLife00","zh":"生命之樹","en":"Tree of Life","level":8},{"id":"wowsplFreeziTrap","zh":"冰凍陷阱","en":"Freezing Trap","level":1},{"id":"wowsplSerpenStin","zh":"毒蛇釘刺","en":"Serpent Sting","level":3},{"id":"wowsplExplosTrap","zh":"爆炸陷阱","en":"Explosive Trap","level":5},{"id":"wowsplFrostNova0","zh":"冰霜新星","en":"Frost Nova","level":1},{"id":"wowsplFlurry0000","zh":"冰雪紛飛","en":"Flurry","level":3},{"id":"wowsplCombustion","zh":"燃灼","en":"Combustion","level":6},{"id":"wowsplMassPolymo","zh":"群體變形術","en":"Mass Polymorph","level":9},{"id":"wowsplConsecrati","zh":"奉獻","en":"Consecration","level":2},{"id":"wowsplGuidedPray","zh":"指引禱言","en":"Guided Prayer","level":3},{"id":"wowsplDivineShie","zh":"聖盾術","en":"Divine Shield","level":4},{"id":"wowsplShadowWord","zh":"暗言術：痛","en":"Shadow Word: Pain","level":1},{"id":"wowsplPrayerMend","zh":"癒合禱言","en":"Prayer of Mending","level":3},{"id":"wowsplHolyNova00","zh":"神聖新星","en":"Holy Nova","level":4},{"id":"wowsplPsychiHorr","zh":"心靈恐慌","en":"Psychic Horror","level":4},{"id":"wowsplVoidErupti","zh":"虛無爆發","en":"Void Eruption","level":5},{"id":"wowsplApotheosis","zh":"神化","en":"Apotheosis","level":9},{"id":"wowsplCurseAgony","zh":"痛苦詛咒","en":"Curse of Agony","level":2},{"id":"wowsplHandGuldan","zh":"古爾丹之手","en":"Hand of Gul’dan","level":3},{"id":"wowsplRainFire00","zh":"火焰之雨","en":"Rain of Fire","level":3},{"id":"wowsplArcanePuls","zh":"奧術脈衝","en":"Arcane Pulse","level":0},{"id":"wowsplEntropEmbr","zh":"熵之擁抱","en":"Entropic Embrace","level":1}]);
/**
 * Public-safe WoW DLC entry in the existing 2014/2024 chooser.
 * No paid text or entitlement claims. Reuse the existing 2024 creator and verified private provider.
 * The private file picker only stages a session-local provider; it never grants Cloud campaign membership.
 */
// Browser metadata is generated from the policy source.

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

function installWowDlcEntry(root = document) {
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

})();
