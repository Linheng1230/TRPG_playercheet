"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const repoRoot = path.resolve(__dirname, "..");
const snapshotRoot = path.resolve(
  process.argv[2] ||
    process.env.FIVERTOOLS_ROOT ||
    "D:/Tools/zizi-ai-runtime/trpg-playercheet-qa/5rtools-2024"
);
const qaRoot = path.dirname(snapshotRoot);
const sourcePath = path.join(snapshotRoot, "data__spells__spells-phb2024.json");
const alignmentPath = path.join(qaRoot, "spell-alignment-final.json");
const indexPath = path.join(repoRoot, "index.html");
const outputPath = path.join(repoRoot, "assets", "data", "spells-phb-2024.js");
const canonicalNamesPath = path.join(repoRoot, "assets", "data", "canonical-5r-zh-names.js");
const canonicalRulesPath = path.join(repoRoot, "assets", "data", "spell-rules-2024.js");

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function compactHash(value) {
  return sha256(JSON.stringify(value ?? null)).slice(0, 16);
}

function slugifyEnglish(value) {
  return String(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Verify against the official 2024 class lists, not legacy / 5RTools school tags.
// https://www.dndbeyond.com/sources/dnd/br-2024/character-classes
const officialSchoolCorrections2024 = {
  "aura-of-vitality": ["V", "A"],
  "glibness": ["T", "E"],
  "mass-cure-wounds": ["V", "A"],
  "planar-binding": ["C", "A"],
  "stoneskin": ["A", "T"],
  "wind-wall": ["E", "V"],
};

const identifierExceptions = {
  "Branding Smite": "shining-smite",
  "Lightning Arrows": "lightning-arrow",
  "Jailarzi's Storm of Radiance": "jailarzs-storm-of-radiance",
  AntipathySympathy: "antipathy-sympathy",
};

const classCodes = {
  Bard: "B",
  Cleric: "C",
  Druid: "D",
  Paladin: "P",
  Ranger: "R",
  Sorcerer: "S",
  Warlock: "K",
  Wizard: "W",
};
const classOrder = "BCDRPSKW";
const canonicalCantripNames = Object.freeze({"Acid Splash":"酸液飛濺","Blade Ward":"劍刃防護","Chill Touch":"顫栗之觸","Dancing Lights":"舞光術","Druidcraft":"德魯伊伎倆","Eldritch Blast":"魔能爆","Elementalism":"四象法門","Fire Bolt":"火焰箭","Friends":"交友術","Guidance":"神導術","Light":"光亮術","Mage Hand":"法師之手","Mending":"修復術","Message":"傳訊術","Mind Sliver":"心靈之楔","Minor Illusion":"次級幻影","Poison Spray":"毒氣噴濺","Prestidigitation":"魔法伎倆","Produce Flame":"燃火術","Ray of Frost":"凍寒射線","Resistance":"抵抗術","Sacred Flame":"聖火術","Shillelagh":"橡棍術","Shocking Grasp":"電爪","Sorcerous Burst":"術法爆發","Spare the Dying":"維生術","Starry Wisp":"點點星芒","Thaumaturgy":"奇術","Thorn Whip":"荊棘之鞭","Thunderclap":"鳴雷破","Toll the Dead":"亡者喪鐘","True Strike":"克敵先擊","Vicious Mockery":"惡言相加","Word of Radiance":"光耀禱詞"});

const unitLabels = {
  action: "動作",
  bonus: "附贈動作",
  reaction: "反應",
  minute: "分鐘",
  hour: "小時",
  round: "輪",
  day: "天",
};

function formatTime(time) {
  return (time || [])
    .map((entry) => {
      const unit = unitLabels[entry.unit] || entry.unit || "—";
      const amount = entry.number || 1;
      const base = amount === 1 && ["action", "bonus", "reaction"].includes(entry.unit)
        ? unit
        : `${amount} ${unit}`;
      return entry.condition ? `${base}（符合觸發條件時）` : base;
    })
    .join("／") || "—";
}

function formatRange(range) {
  if (!range) return "—";
  if (range.type === "special") return "特殊";
  const distance = range.distance || {};
  const fixed = {
    self: "自身",
    touch: "觸碰",
    sight: "視線",
    unlimited: "無限",
    plane: "同位面",
    special: "特殊",
  };
  if (fixed[distance.type]) return fixed[distance.type];
  const units = { feet: "呎", mile: "哩", miles: "哩" };
  return distance.amount == null
    ? "—"
    : `${distance.amount} ${units[distance.type] || distance.type || ""}`.trim();
}

function formatCost(cost) {
  if (cost == null) return "";
  if (cost < 1) return `${Math.round(cost * 100)} 銅幣`;
  return `${Number.isInteger(cost) ? cost : String(cost)} 金幣`;
}

// Concise Traditional Chinese material names checked against the SRD 5.2.1.
// https://www.dndbeyond.com/srd — names below are localized, not imported prose.
const verifiedMaterialLabels = Object.freeze({
  // PHB 2024 licensed Roll20 compendium: source facts only, no rules prose.
  "cordon-of-arrows": "一條裝飾編繩",
  "telepathy": "一對相連的銀戒",
  // PHB 2024 official material names (Mouth and summon foci).
  "magic-mouth": "翡翠粉末",
  "summon-beast": "裝有羽毛、獸毛與魚尾的鍍金橡實",
  "summon-fey": "鍍金花朵",
  "summon-undead": "鍍金頭骨",
  // PHB 2024 levels 4–5 verified spell entries; single named or assembled materials.
  "divination": "薰香",
  "awaken": "瑪瑙",
  "planar-binding": "寶石",
  "summon-aberration": "裝有醃漬觸手與眼球的白金鑲嵌小瓶",
  "summon-construct": "金屬密碼箱",
  "summon-elemental": "裝有空氣、小石子、灰燼與水的鑲金小瓶",
  "summon-celestial": "金製聖物匣",
  // PHB 2024 levels 6–9, verified names.
  "circle-of-death": "黑珍珠粉末",
  "summon-fiend": "帶血的小瓶",
  "tashas-bubbling-cauldron": "鍍金長柄勺",
  "mordenkainens-sword": "微型劍",

  "forcecage": "紅寶石粉末",
  "glyph-of-warding": "鑽石粉末",
  "hallow": "薰香",
  "heroes-feast": "鑲寶石的碗",
  "magic-circle": "鹽與銀粉",
  "nondetection": "一撮鑽石粉末",
  "stoneskin": "鑽石粉末",
  "teleportation-circle": "珍稀墨水",
  "true-seeing": "蘑菇粉末",
  "revivify": "一顆鑽石",
  "raise-dead": "一顆鑽石",
  "resurrection": "一顆鑽石",
  "true-resurrection": "鑽石",
  "reincarnate": "珍稀油料",
  "greater-restoration": "鑽石粉末",
  "identify": "珍珠",
  "illusory-script": "墨水",
  "protection-from-evil-and-good": "一瓶聖水",
  "arcane-lock": "金粉",
  "continual-flame": "紅寶石粉末",
  "find-familiar": "燃燒的薰香",
  "summon-dragon": "刻有龍圖樣的物品",
});

// SRD 5.2.1: compound material descriptions cannot be faithfully reduced to one
// combined price and one consumed flag. Override presentation only, not signature.c.
const verifiedCompoundMaterials = Object.freeze({
  // PHB 2024 alternatives and weapon requirements, kept manual in the character engine.
  "augury": "刻有記號的占卜木籤、骨片、紙牌或其他占卜物，價值至少 25 金幣，不消耗",
  "clairvoyance": "聆聽用鑲寶石角笛或觀察用玻璃眼，價值至少 100 金幣，不消耗",
  "true-strike": "一把你具有熟練資格的武器，價值至少 1 銅幣，不消耗，不可用法器或材料包替代",
  "conjure-barrage": "一件近戰或遠程武器，價值至少 1 銅幣，不消耗",
  "conjure-volley": "一件近戰或遠程武器，價值至少 1 銅幣，不消耗",
  "steel-wind-strike": "一件近戰武器，價值至少 1 銀幣，不消耗",
  "swift-quiver": "箭袋，價值至少 1 金幣，不消耗",
  "scrying": "探知專用法器，價值至少 1000 金幣，例如水晶球、鏡子或盛水盆，不消耗",
  // Target-linked, multiple-quantity, alternative or conditional-consumption materials remain DM confirmed.
  "contingency": "鑲寶石的自身小雕像，價值至少 1500 金幣，不消耗；須隨身攜帶以維持法術",
  "create-undead": "每具屍體各一顆黑瑪瑙，每顆至少 150 金幣，不消耗",
  "drawmijs-instant-summons": "藍寶石，價值至少 1000 金幣；施法當下不消耗，啟動召回時捏碎",
  "find-the-path": "一組占卜工具，例如紙牌或符文，價值至少 100 金幣，不消耗",
  "forbiddance": "紅寶石粉末，價值至少 1000 金幣；同地點連續每日施法，第 30 次使法術永久至被解除，該次才消耗",
  "magic-jar": "寶石、水晶或聖物匣任一，價值至少 500 金幣，不消耗；需指定實際容器",
  "plane-shift": "分叉金屬棒，價值至少 250 金幣，已連結目標存在位面，不消耗",
  "project-image": "自身的小雕像，價值至少 5 金幣，不消耗",
  "imprisonment": "目標的小雕像，價值至少 5000 金幣，不消耗",

  "warding-bond": "兩枚白金戒指，各至少 50 金幣，不消耗；施法者與目標各戴一枚",
  "leomunds-secret-chest": "3 × 2 × 2 呎的稀有材質寶箱至少 5000 金幣，同材質微型複製品至少 50 金幣，兩者不消耗",
  "legend-lore": "薰香至少 250 金幣，會消耗；另需四條象牙片，各至少 50 金幣，不消耗",
  "clone": "鑽石至少 1000 金幣，會消耗；另需至少 2000 金幣、可容納該生物的可密封容器，不消耗",
  // Source tuples carry no cost for these two; presentation mirrors the
  // 2024 facts used by assets/spell-material-5r.js OVERRIDES.
  "bless": "聖徽、價值至少 5 金幣、不消耗", // SRD 5.2.1 p.113; runtime equipment check in SpellMaterial5R.
  "chromatic-orb": "一顆鑽石、價值至少 50 金幣",
  "gentle-repose": "2 枚銅幣、會消耗",
  "astral-projection": "每名目標各需一顆至少 1000 金幣的紅鋯石與一條至少 100 金幣的銀條，兩者皆消耗",
});

function formatComponents(components, identifier) {
  if (!components) return "—";
  const out = [];
  if (components.v) out.push("聲語");
  if (components.s) out.push("姿勢");
  if (components.m) {
    if (Object.hasOwn(verifiedCompoundMaterials, identifier)) {
      out.push(`材料（${verifiedCompoundMaterials[identifier]}）`);
      return out.join("、");
    }
    const material = typeof components.m === "object" ? components.m : null;
    const facts = [];
    if (Object.hasOwn(verifiedMaterialLabels, identifier)) facts.push(verifiedMaterialLabels[identifier]);
    if (material?.cost != null) facts.push(`價值至少 ${formatCost(material.cost)}`);
    if (material?.consume) facts.push("會消耗");
    out.push(`材料${facts.length ? `（${facts.join("、")}）` : ""}`);
  }
  return out.join("、") || "—";
}

function formatDuration(duration) {
  const entry = duration?.[0];
  if (!entry) return "—";
  if (entry.type === "instant") return "即效";
  if (entry.type === "special") {
    // PHB 2024: some source entries encode explicit ending conditions as "special".
    const labels = { dispel: "解除", trigger: "觸發" };
    const ends = entry.ends || [];
    if (ends.length && ends.every((end) => Object.hasOwn(labels, end))) {
      return `直到${ends.map((end) => labels[end]).join("或")}`;
    }
    return "特殊";
  }
  if (entry.type === "permanent") {
    const labels = { dispel: "解除", trigger: "觸發" };
    const ends = entry.ends || [];
    // SRD 5.2.1: an explicit ending condition is not an unqualified permanent effect.
    if (ends.length && ends.every((end) => Object.hasOwn(labels, end))) {
      return `直到${ends.map((end) => labels[end]).join("或")}`;
    }
    return `永久${ends.length ? `（直到${ends.join("或")}）` : ""}`;
  }
  if (entry.type === "timed") {
    const timed = entry.duration || {};
    const unit = unitLabels[timed.type] || timed.type || "";
    const prefix = entry.concentration ? "專注，最長 " : timed.upTo ? "最長 " : "";
    return `${prefix}${timed.amount || 1} ${unit}`.trim();
  }
  return String(entry.type || "—");
}

function spellSignature(spell) {
  const material = spell.components?.m;
  const duration = spell.duration?.[0] || {};
  return {
    t: (spell.time || []).map((entry) => [
      entry.number || 1,
      entry.unit || "",
      entry.condition ? compactHash(entry.condition) : "",
    ]),
    r: [
      spell.range?.type || "",
      spell.range?.distance?.type || "",
      spell.range?.distance?.amount ?? null,
    ],
    c: [
      !!spell.components?.v,
      !!spell.components?.s,
      !!material,
      typeof material === "object" ? material.cost ?? null : null,
      typeof material === "object" ? !!material.consume : false,
      material ? compactHash(typeof material === "object" ? material.text || "" : String(material)) : "",
    ],
    d: [
      duration.type || "",
      !!duration.concentration,
      duration.duration?.amount ?? null,
      duration.duration?.type || "",
      !!duration.duration?.upTo,
      [...(duration.ends || [])].sort(),
    ],
  };
}

function extractCurrentSpellSummaries(html) {
  const prefix = "const SPELL_RAW=";
  const start = html.indexOf(prefix);
  const end = html.indexOf("/* ============ 法術後設資料", start);
  if (start < 0 || end < 0) throw new Error("Could not locate SPELL_RAW in index.html");
  const literal = html.slice(start + prefix.length, end).trim().replace(/;$/, "");
  const raw = vm.runInNewContext(`(${literal})`, Object.create(null), { timeout: 1000 });
  const summaries = new Map();
  Object.entries(raw).forEach(([, rows]) => {
    rows.forEach((row) => {
      const [name, , , summary] = row.split("|");
      summaries.set(name, summary || "");
    });
  });
  return summaries;
}

const missingSummaries = {
  "hail-of-thorns": "遠端武器命中後引爆棘刺；目標及其 5 呎內生物進行敏捷豁免，承受 1d10 穿刺傷害，成功減半。",
  "beast-sense": "觸碰一隻自願野獸；專注期間可透過牠的感官感知，並使用牠的特殊感官。",
  "cordon-of-arrows": "須另有至多四枚非魔法箭矢或弩矢；其他生物於任一回合首次進入距彈藥 30 呎內或在此結束回合時觸發一枚，敏捷豁免失敗受 2d4 穿刺傷害；該彈藥隨後摧毀。施法時可指定不受影響的生物。",
  "melfs-acid-arrow": "遠端法術攻擊；命中造成 4d4 酸蝕傷害，並在目標下回合結束再受 2d4；未命中只受一半初始傷害。",
  "nystuls-magic-aura": "觸碰自願生物或未被攜帶的物件，改變偵測魔法所得的生物類型或魔法靈光資訊，持續 24 小時。",
  "crusaders-mantle": "專注維持 30 呎靈光；其中你與盟友的武器或徒手命中額外造成 1d4 光耀傷害。",
  "leomunds-tiny-hut": "形成固定的 10 呎半徑防護區域，阻擋施法時區域外的生物與物件，並隔絕三環以下法術穿越。",
  "lightning-arrow": "遠端武器攻擊化為閃電；命中造成 4d8、失手造成一半，目標 10 呎內生物另受 2d8 閃電傷害（敏捷豁免減半）。",
  "leomunds-secret-chest": "將特製箱子藏入以太位面，藉微縮模型召回或送回；60 日後開始有逐日失效風險。",
  "vitriolic-sphere": "20 呎半徑強酸爆發；敏捷豁免失敗先受 10d4，下一回合結束再受 5d4；成功只受一半初始傷害。",
  "summon-celestial": "召喚復仇或守護型天界靈魄；牠在你的回合後行動並服從指令，資料隨施法環階提升。",
  "arcane-gate": "創造兩個相連的單向傳送門；進入其中一門會從另一門離開，並可用附贈動作調整朝向。",
  "otilukes-freezing-sphere": "60 呎半徑寒冰爆發，體質豁免失敗受 10d6 寒冷傷害；也可保留成一分鐘內可投擲或發射的冰球。",
};

const sourceText = fs.readFileSync(sourcePath, "utf8").replace(/^\uFEFF/, "");
const source = JSON.parse(sourceText);
const canonicalContext = { globalThis: {} };
vm.runInNewContext(fs.readFileSync(canonicalNamesPath, "utf8"), canonicalContext, { timeout: 1000 });
const canonicalNames = canonicalContext.globalThis.ZIZI_5R_CANONICAL_NAMES;
if (!canonicalNames?.spells || Object.keys(canonicalNames.spells).length !== 391) {
  throw new Error("Canonical 5R spell-name projection is missing or incomplete. Run scripts/build-5r-canonical-names.py first.");
}
const alignment = readJson(alignmentPath);
const alignmentRows = [...alignment.pairs, ...alignment.missing];
const byIdentifier = new Map(alignmentRows.map((row) => [row.identifier, row]));
const summaries = extractCurrentSpellSummaries(fs.readFileSync(indexPath, "utf8"));
// Source-of-truth guard: an older summary can survive indefinitely because we
// normally prefer row[13] from the previous generated file. The pinned complete
// 2024 rules, not those historical short summaries, decide mechanical values.
const canonicalRulesContext = { globalThis: {} };
vm.runInNewContext(fs.readFileSync(canonicalRulesPath, "utf8"), canonicalRulesContext, { timeout: 1000 });
const canonicalRules = canonicalRulesContext.globalThis.SPELLS_2024_FULL_RULES;
if (!canonicalRules || Object.keys(canonicalRules).length !== 391) {
  throw new Error("Pinned 2024 canonical rules are missing; cannot emit spell summaries");
}
const checked = (identifier, pattern) => {
  const rule = canonicalRules[identifier] || "";
  const match = rule.match(pattern);
  if (!match) throw new Error("Canonical source changed; editorial review needed for " + identifier);
  return match;
};
// Only verified historical mismatches belong here. Never use remembered 2014
// quantities to construct a 2024 spell summary.
const canonicalCorrections = new Map([
  ["conjure-fey", () => {
    checked("conjure-fey", /近戰法術攻擊/);
    checked("conjure-fey", /3d12.*施法屬性調整值.*心靈傷害/);
    checked("conjure-fey", /恐慌狀態/);
    return "精魂顯現時，對其5呎內生物進行近戰法術攻擊；命中造成3d12＋施法屬性調整值的心靈傷害並使目標恐慌；後續回合可用附贈動作傳送精魂並再次攻擊";
  }],
  ["banishing-smite", () => {
    checked("banishing-smite", /5d10力場傷害/);
    checked("banishing-smite", /生命值削減到50點或更低.*魅力豁免/);
    return "近戰武器或徒手攻擊命中後，額外造成5d10力場傷害；傷後生命值50或以下才進行魅力豁免，失敗暫被放逐";
  }],
  ["conjure-barrage", () => {
    checked("conjure-barrage", /揮舞作為施法材料的武器/);
    checked("conjure-barrage", /5d8點力場傷害/);
    return "揮動施法用武器，召出相似靈體武器或適用彈藥；60 呎錐形區域內所選生物敏捷豁免，失敗受 5d8 力場傷害，成功減半";
  }],
  ["conjure-volley", () => {
    checked("conjure-volley", /揮舞作為施法材料的武器/);
    checked("conjure-volley", /8d8力場傷害/);
    return "揮動施法用武器，召出相似靈體武器或適用彈藥；半徑 40、高 20 呎柱形區域內所選可見生物敏捷豁免，失敗受 8d8 力場傷害，成功減半";
  }],
  ["scrying", () => {
    checked("scrying", /同一存在位面/);
    checked("scrying", /以前見過的地點/);
    return "使用專用探知法器，在同一位面遠程觀察生物或曾見地點";
  }],
  ["giant-insect", () => {
    checked("giant-insect", /召喚一隻巨化的蜈蚣、蜘蛛或黃蜂/);
    return "召喚巨化蜈蚣、蜘蛛或黃蜂（施法時選一種）；不需要現成的昆蟲";
  }],
  ["true-polymorph", () => {
    checked("true-polymorph", /不同的生物或一個非魔法物件/);
    checked("true-polymorph", /持續時間會延長為直至被解除/);
    return "使生物變成另一種生物或非魔法物件，或使非魔法物件變成生物。專注滿 1 小時後，效果持續到被解除。";
  }],
    ["conjure-elemental", () => {
      const initial = checked("conjure-elemental", /失敗則目標受到(\d+d\d+)對應精魂型別的傷害/)[1];
      const repeat = checked("conjure-elemental", /重新豁免，失敗則目標受到(\d+d\d+)對應精魂型別的傷害/)[1];
      const scaling = checked("conjure-elemental", /法術的傷害就增加(\d+d\d+)/)[1];
      return "召喚虛幻元素精魂；敏捷豁免失敗受 "+initial+" 傷害並束縛，回合開始再豁免，失敗受 "+repeat+"；每升一環增加 "+scaling;
    }],
  ["darkvision", () => {
    const feet = checked("darkvision", /擁有(\d+)呎黑暗視覺/)[1];
    return "觸碰一名自願生物，使其獲得 " + feet + " 呎黑暗視覺";
  }],
  ["befuddlement", () => {
    const dice = checked("befuddlement", /豁免失敗，目標受到(\d+d\d+)心靈傷害/)[1];
    checked("befuddlement", /無法施展法術也無法執行魔法動作/);
    return "目標進行智力豁免；失敗時受到 " + dice + " 點心靈傷害，且無法施法或執行魔法動作";
  }],
  ["prayer-of-healing", () => {
    const dice = checked("prayer-of-healing", /恢復(\d+d\d+)點生命值/)[1];
    checked("prayer-of-healing", /至多五名生物獲得等同於一次短休的增益/);
    return "至多五名生物各恢復 " + dice + " 點生命值，並獲得短休增益";
  }],
  ["aura-of-vitality", () => {
    const feet = checked("aura-of-vitality", /形成(\d+)呎半徑的光環/)[1];
    const dice = checked("aura-of-vitality", /每個回合開始.*?回覆(\d+d\d+)點生命值/)[1];
    return "創造 " + feet + " 呎半徑靈光；施法時及每回合開始，使靈光內一名生物恢復 " + dice + " 點生命值";
  }],
  ["ray-of-enfeeblement", () => {
    const dice = checked("ray-of-enfeeblement", /所有的傷害擲骰獲得(\d+d\d+)的減值/)[1];
    checked("ray-of-enfeeblement", /使用力量屬性的D20檢定上具有劣勢/);
    checked("ray-of-enfeeblement", /豁免成功，則目標直到你的下個回合開始在下一次攻擊擲骰上具有劣勢/);
    return "目標進行體質豁免；失敗時力量屬性的 D20 檢定具有劣勢，傷害擲骰減去 " + dice + "；成功時下一次攻擊擲骰具有劣勢";
  }],
]);

const previousContext = { globalThis: {} };
if (fs.existsSync(outputPath)) vm.runInNewContext(fs.readFileSync(outputPath, "utf8"), previousContext, { timeout: 1000 });
const previousSummariesById = new Map((previousContext.globalThis.SPELLS_2024_TUPLES || []).map((row) => [row[0], row[13] || ""]));
const legacyNames = {};
const canonicalDisplayNames = new Set(Object.values(canonicalNames.spells));

const tuples = source.spell.map((spell) => {
  const identifier = identifierExceptions[spell.ENG_name] || slugifyEnglish(spell.ENG_name);
  const aligned = byIdentifier.get(identifier);
  if (!aligned) throw new Error(`No FVTT alignment for ${spell.ENG_name} (${identifier})`);
  const displayName = canonicalNames.spells[spell.ENG_name] || aligned.site || aligned.name;
  for (const legacyName of [aligned.site, aligned.name]) {
    if (!legacyName || legacyName === displayName || canonicalDisplayNames.has(legacyName)) continue;
    const existing = legacyNames[legacyName];
    if (existing && existing !== displayName) throw new Error(`Legacy spell-name collision: ${legacyName} -> ${existing} / ${displayName}`);
    legacyNames[legacyName] = displayName;
  }
  const corrected = canonicalCorrections.get(identifier);
  const summary = (corrected ? corrected() : "") || previousSummariesById.get(identifier) || summaries.get(displayName) || summaries.get(aligned.site) || summaries.get(aligned.name) || missingSummaries[identifier];
  if (!summary) throw new Error(`No independent Traditional Chinese summary for ${identifier}`);
  // The PHB 2024 base class lists also include Warlock for Illusory Script
  // and Bard, Druid, Warlock, and Wizard (besides Cleric) for Planar Binding.
  const classes = identifier === "illusory-script" ? "BKW"
    : identifier === "planar-binding" ? "BCDKW"
    : [...new Set((spell.classes?.fromClassList || []).map((entry) => classCodes[entry.name]).filter(Boolean))]
      .sort((a, b) => classOrder.indexOf(a) - classOrder.indexOf(b))
      .join("");
  // PHB 2024 p.298 lists Message as 1 round.
  // https://www.dndbeyond.com/spells/2619034-message
  let officialFacts = spell;
  if (identifier === "message") {
    officialFacts = {...spell, duration: [{type: "timed", duration: {type: "round", amount: 1}}]};
  }
  // PHB 2024 / SRD 5.2.1: Summon Dragon is 60 feet, unlike most summon spells.
  // https://www.dndbeyond.com/spells/2618843-summon-dragon
  if (identifier === "summon-dragon") {
    officialFacts = {...spell, range: {type: "point", distance: {type: "feet", amount: 60}}};
  }
  // PHB 2024: Darkness is V/M and Illusory Script is S/M.
  // https://www.dndbeyond.com/sources/dnd/br-2024/spell-descriptions
  if (identifier === "darkness" || identifier === "illusory-script") {
    officialFacts = {...officialFacts, components: {
      ...officialFacts.components,
      ...(identifier === "darkness" ? {s: false} : {v: false}),
    }};
  }
  const duration = officialFacts.duration?.[0];
  const concentration = !!duration?.concentration;
  const ritual = !!spell.meta?.ritual;
  // PHB 2024 official errata p.275: Flaming Sphere is Evocation, not Conjuration.
  // https://www.dndbeyond.com/sources/dnd/sae/players-handbook
  let school = spell.school;
  if (identifier === "flaming-sphere") {
    if (!["C", "V"].includes(school)) throw new Error("Unexpected Flaming Sphere upstream school");
    school = "V";
  }
  const correction = Object.hasOwn(officialSchoolCorrections2024, identifier)
    ? officialSchoolCorrections2024[identifier] : null;
  if (correction) {
    if (!correction.includes(school)) throw new Error("Unexpected PHB 2024 school for " + identifier);
    school = correction[1];
  }
  return [
    identifier,
    aligned.id || "",
    spell.ENG_name,
    displayName,
    spell.level,
    school,
    concentration ? 1 : 0,
    ritual ? 1 : 0,
    classes,
    formatTime(spell.time),
    formatRange(officialFacts.range),
    formatComponents(officialFacts.components, identifier),
    formatDuration(officialFacts.duration),
    summary,
    spellSignature(officialFacts),
  ];
});

const identifiers = new Set(tuples.map((row) => row[0]));
if (tuples.length !== 391 || identifiers.size !== 391) {
  throw new Error(`Expected 391 unique PHB2024 spells; got ${tuples.length}/${identifiers.size}`);
}

const stat = fs.statSync(sourcePath);
const metadata = {
  authority: "5RTools PHB2024",
  source: "5rtools-2024/data__spells__spells-phb2024.json",
  snapshotMtime: stat.mtime.toISOString(),
  sha256: sha256(sourceText),
  count: tuples.length,
};
const output = [
  "/* Generated by scripts/build-5r-spell-data.js. Structured facts only; no 5RTools prose is vendored. */",
  "/* Two localized material names adapted from System Reference Document 5.2.1 by Wizards of the Coast LLC (https://www.dndbeyond.com/srd), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). */",
  `globalThis.SPELLS_2024_SOURCE=${JSON.stringify(metadata)};`,
  `globalThis.SPELLS_2024_LEGACY_NAMES=${JSON.stringify(legacyNames)};`,
  "globalThis.SPELLS_2024_TUPLES=[",
  tuples.map((row) => ` ${JSON.stringify(row)}`).join(",\n"),
  "];",
  "",
].join("\n");

fs.writeFileSync(outputPath, output, "utf8");
console.log(JSON.stringify({ outputPath, count: tuples.length, unique: identifiers.size, metadata }));
