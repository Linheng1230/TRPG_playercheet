/**
 * WoW DLC P0: public metadata / compatibility policy only.
 * This module MUST NOT embed, cache, or fetch licensed rulebook prose.
 * Full WoW mechanics require a verified privately authorized data provider.
 */
export const WOW_DLC_ID = "wow-2026";
export const WOW_DLC_RELEASE = Object.freeze({
  eventDate: "2026-12-19",
  playerCount: 4,
  level: 2,
  publicRulebookEnabled: false,
  licensedProviderStatus: "BLOCKED",
});
export const ORIGINS = Object.freeze(["wow", "dnd5r"]);
export const GM_APPROVAL = Object.freeze({
  APPROVED: "approved",
  PENDING: "pending",
  REJECTED: "rejected",
});
const NORMALIZED_ID = /^[a-z0-9][a-z0-9._:-]{1,127}$/;
export function validateSourceChoice(choice, context = {}) {
  if (!choice || typeof choice !== "object") return { ok: false, reason: "INVALID_CHOICE" };
  if (!ORIGINS.includes(choice.origin)) return { ok: false, reason: "UNKNOWN_ORIGIN" };
  if (typeof choice.id !== "string" || !NORMALIZED_ID.test(choice.id))
    return { ok: false, reason: "INVALID_STABLE_ID" };
  // Both WoW and 5R choices must exist in the trusted rules catalogue.
  // Client-supplied "special" and "gmApproval" flags are never authoritative.
  if (!(context.catalogue instanceof Map) || !context.catalogue.has(choice.id))
    return { ok: false, reason: "CATALOGUE_REQUIRED" };
  const record = context.catalogue.get(choice.id);
  if (!record || record.origin !== choice.origin)
    return { ok: false, reason: "CATALOGUE_SOURCE_MISMATCH" };
  if (record.requiresGmApproval === true) {
    // Authenticated backend must supply this scope; UI/JSON cannot approve itself.
    const validScope = [context.campaignId, context.characterId]
      .every(id => typeof id === "string" && NORMALIZED_ID.test(id));
    const approvalKey = validScope
      ? JSON.stringify([context.campaignId, context.characterId, choice.id]) : "";
    if (!validScope || !(context.gmApprovals instanceof Map) ||
        context.gmApprovals.get(approvalKey) !== true)
      return { ok: false, reason: "GM_APPROVAL_REQUIRED" };
  }
  return { ok: true, reason: "OK" };
}
/**
 * Never combine two species mechanical source records.
 * A WoW narrative equivalent of a 5R species does not grant both traits.
 */
export function validateSpeciesSelection(species, context = {}) {
  if (!Array.isArray(species) || species.length !== 1)
    return { ok: false, reason: "ONE_SPECIES_ONLY" };
  return validateSourceChoice(species[0], context);
}
export function validateCharacterDlc(character, context = {}) {
  if (!character || typeof character !== "object") return { ok: false, reason: "INVALID_CHARACTER" };
  // D&D 5R 2024 remains the core calculation engine. WoW is a distinct
  // add-on identity, never a third value in the legacy ruleset field.
  if (character.ruleset !== "2024") return { ok: false, reason: "CORE_RULESET_MISMATCH" };
  if (character.dlcId !== WOW_DLC_ID) return { ok: false, reason: "DLC_MISMATCH" };
  if (character.level !== 2) return { ok: false, reason: "LEVEL_2_REQUIRED" };
  const speciesResult = validateSpeciesSelection(character.species, context);
  if (!speciesResult.ok) return speciesResult;
  if (!Array.isArray(character.traits))
    return { ok: false, reason: "SPECIES_TRAIT_SOURCE_MISMATCH" };
  const selected = character.species[0];
  const record = context.catalogue.get(selected.id);
  if (!Array.isArray(record.allowedTraitIds) || !Array.isArray(record.requiredTraitIds))
    return { ok: false, reason: "TRAIT_CATALOGUE_REQUIRED" };
  const allowed = new Set(record.allowedTraitIds);
  const selectedIds = new Set();
  for (const trait of character.traits) {
    if (!trait || typeof trait.id !== "string" || !NORMALIZED_ID.test(trait.id) ||
        trait.sourceOrigin !== selected.origin || trait.sourceSpeciesId !== selected.id)
      return { ok: false, reason: "SPECIES_TRAIT_SOURCE_MISMATCH" };
    if (!allowed.has(trait.id)) return { ok: false, reason: "UNKNOWN_SPECIES_TRAIT" };
    if (selectedIds.has(trait.id)) return { ok: false, reason: "DUPLICATE_SPECIES_TRAIT" };
    selectedIds.add(trait.id);
  }
  if (record.requiredTraitIds.some(id => !selectedIds.has(id)))
    return { ok: false, reason: "MISSING_REQUIRED_SPECIES_TRAIT" };
  // This validates ONLY species source and traits. It does not certify a
  // playable Lv2 WoW character, class progression, equipment, spells or
  // authenticated entitlement. Prevent a partial PASS being mistaken for DONE.
  return { ok: true, reason: "OK", scope: "SPECIES_TRAITS_ONLY", playable: false };
}
/**
 * Public Pages may ship metadata only. P0 licensed player text release requires
 * private authorization/entitlement + full QA + owner lease + end-to-end UAT.
 */
export function canReleaseLicensedContent(gates = {}) {
  const required = ["entitlement", "privateDelivery", "translationSemanticQA",
    "mechanicsParity", "ownerLease", "integrationQA", "liveUAT", "readback"];
  return { ok: required.every(k => gates[k] === true),
    missing: required.filter(k => gates[k] !== true) };
}

/**
 * Fail-closed release preflight for privately maintained Lv1–2 WoW translations.
 * Only stable IDs, SHA-256, and independent QA verdicts belong in these inputs.
 * The authoritative source inventory and QA results are produced off public Pages;
 * client-provided reports are never trusted as proof of entitlement or approval.
 */
export const WOW_P0_SLOTS = Object.freeze([
  "creator", "species", "class1", "class2", "background",
  "feat", "spell", "equipment",
]);
// Ordinary 2024 classes choose subclasses at level 3: full subclass
// translations are P1 for this level-2 one-shot. Early-start hero-class
// exceptions are independently gated by validateWowClassAtLevel.
const REQUIRED_NONEMPTY_SLOTS = new Set(WOW_P0_SLOTS.filter(x => x !== "class2"));
const ITEM_SOURCE_ID = /^Compendium\.dnd-world-warcraft\.(?:origins|classes|feats|spells|items)\.Item\.[A-Za-z0-9_-]{8,32}$/;
const SHA_256 = /^[a-f0-9]{64}$/;
// Journal text does not carry the SpellList/Subclass native payload. A source
// manifest must independently enumerate these typed pages and their Item IDs.
const NATIVE_PAGE_ID = /^wow[A-Za-z0-9]{8,24}\/[A-Za-z0-9]{16}$/;
const NATIVE_PAGE_TYPES = new Set(["spells", "subclass"]);
export function auditP0Translations({ inventory, approvals, itemApprovals, nativePageApprovals } = {}) {
  const blockers = [];
  if (!inventory || !SHA_256.test(inventory.sourceSha || "") ||
      !Array.isArray(inventory.entries) || !Array.isArray(approvals) ||
      !Array.isArray(inventory.itemDependencies) || !Array.isArray(itemApprovals) ||
      !Array.isArray(inventory.nativePageDependencies) ||
      !Array.isArray(nativePageApprovals)) {
    return { ok: false, checked: 0, checkedItems: 0, checkedNativePages: 0,
      blockers: ["INVALID_TRUSTED_INPUT"] };
  }
  const expected = new Map();
  const approved = new Map();
  for (const entry of inventory.entries) {
    if (!entry || !WOW_P0_SLOTS.includes(entry.slot) ||
        typeof entry.id !== "string" || !NORMALIZED_ID.test(entry.id) ||
        !SHA_256.test(entry.sourceSha || "")) {
      blockers.push("INVALID_SOURCE_ENTRY");
      continue;
    }
    const key = entry.slot + ":" + entry.id;
    if (expected.has(key)) blockers.push("DUPLICATE_SOURCE:" + key);
    else expected.set(key, entry);
  }
  for (const slot of REQUIRED_NONEMPTY_SLOTS) {
    if (![...expected.values()].some(entry => entry.slot === slot))
      blockers.push("MISSING_REQUIRED_SLOT:" + slot);
  }
  for (const row of approvals) {
    if (!row || !WOW_P0_SLOTS.includes(row.slot) ||
        typeof row.id !== "string" || !NORMALIZED_ID.test(row.id)) {
      blockers.push("INVALID_QA_ENTRY");
      continue;
    }
    const key = row.slot + ":" + row.id;
    if (approved.has(key)) blockers.push("DUPLICATE_QA:" + key);
    else approved.set(key, row);
    if (!expected.has(key)) blockers.push("UNEXPECTED_QA:" + key);
  }
  for (const [key, source] of expected) {
    const row = approved.get(key);
    if (!row) {
      blockers.push("MISSING_QA:" + key);
      continue;
    }
    if (row.sourceSha !== source.sourceSha ||
        row.locale !== "zh-TW" || row.semantic !== "PASS" ||
        row.mechanics !== "PASS" || row.visibleText !== "PASS" ||
        !SHA_256.test(row.translationSha || "")) {
      blockers.push("QA_NOT_APPROVED:" + key);
    }
  }
  // Native Item rules are surfaced by Journal @UUID and @Embed references.
  // A complete page list cannot certify that those Item mechanics were translated.
  const nativeExpected = new Map();
  const nativeApproved = new Map();
  if (inventory.itemDependencies.length === 0)
    blockers.push("MISSING_REQUIRED_ITEMS");
  for (const item of inventory.itemDependencies) {
    if (!item || typeof item.id !== "string" || !ITEM_SOURCE_ID.test(item.id) ||
        !SHA_256.test(item.sourceSha || "") ||
        !Array.isArray(item.referencedBy) || item.referencedBy.length === 0 ||
        item.referencedBy.some(key => typeof key !== "string" || !expected.has(key))) {
      blockers.push("INVALID_SOURCE_ITEM");
      continue;
    }
    if (nativeExpected.has(item.id)) blockers.push("DUPLICATE_SOURCE_ITEM:" + item.id);
    else nativeExpected.set(item.id, item);
  }
  for (const row of itemApprovals) {
    if (!row || typeof row.id !== "string" || !ITEM_SOURCE_ID.test(row.id)) {
      blockers.push("INVALID_ITEM_QA");
      continue;
    }
    if (nativeApproved.has(row.id)) blockers.push("DUPLICATE_ITEM_QA:" + row.id);
    else nativeApproved.set(row.id, row);
    if (!nativeExpected.has(row.id)) blockers.push("UNEXPECTED_ITEM_QA:" + row.id);
  }
  for (const [id, item] of nativeExpected) {
    const qa = nativeApproved.get(id);
    if (!qa) {
      blockers.push("MISSING_ITEM_QA:" + id);
      continue;
    }
    if (qa.sourceSha !== item.sourceSha || qa.locale !== "zh-TW" ||
        qa.semantic !== "PASS" || qa.mechanics !== "PASS" ||
        qa.visibleText !== "PASS" || !SHA_256.test(qa.translationSha || "")) {
      blockers.push("ITEM_QA_NOT_APPROVED:" + id);
    }
  }
  // Typed JournalEntryPages must be certified as native documents, not
  // inferred from translated Journal text. SpellList UUIDs must resolve to
  // native Item entries that also have separate approved source semantics.
  const nativePages = new Map();
  const approvedPages = new Map();
  // A level-2 martial build can legitimately have zero native SpellList or
  // subclass pages. Require a source-bound *coverage receipt*, not an
  // artificial nonempty list. Omitted required pages fail closed.
  const coverage = inventory.nativePageCoverage;
  if (!coverage || coverage.sourceSha !== inventory.sourceSha ||
      coverage.level !== 2 || coverage.reviewed !== "PASS" ||
      !Array.isArray(coverage.requiredPageIds) ||
      new Set(coverage.requiredPageIds).size !== coverage.requiredPageIds.length ||
      coverage.requiredPageIds.some(id => !NATIVE_PAGE_ID.test(id)))
    blockers.push("NATIVE_PAGE_SCOPE_UNCERTIFIED");
  for (const page of inventory.nativePageDependencies) {
    if (!page || typeof page.id !== "string" || !NATIVE_PAGE_ID.test(page.id) ||
        !NATIVE_PAGE_TYPES.has(page.type) || !SHA_256.test(page.sourceSha || "") ||
        !Array.isArray(page.referencedItemIds) ||
        (page.type === "spells" && page.referencedItemIds.length === 0) ||
        new Set(page.referencedItemIds).size !== page.referencedItemIds.length ||
        page.referencedItemIds.some(id => !ITEM_SOURCE_ID.test(id))) {
      blockers.push("INVALID_SOURCE_NATIVE_PAGE");
      continue;
    }
    if (nativePages.has(page.id)) blockers.push("DUPLICATE_SOURCE_NATIVE_PAGE:" + page.id);
    else nativePages.set(page.id, page);
    for (const id of page.referencedItemIds) {
      if (!nativeExpected.has(id))
        blockers.push("NATIVE_PAGE_ITEM_NOT_IN_INVENTORY:" + page.id + ":" + id);
    }
  }
  if (coverage && Array.isArray(coverage.requiredPageIds)) {
    const declared = new Set(coverage.requiredPageIds);
    for (const id of declared) {
      if (!nativePages.has(id)) blockers.push("MISSING_REQUIRED_NATIVE_PAGE:" + id);
    }
    for (const id of nativePages.keys()) {
      if (!declared.has(id)) blockers.push("UNEXPECTED_P0_NATIVE_PAGE:" + id);
    }
  }
  // Native mapping and GM rendering/UUID clicks need separate real runtime
  // receipts; synthetic CI-only PASS fixtures cannot authorize release.
  for (const row of nativePageApprovals) {
    if (!row || typeof row.id !== "string" || !NATIVE_PAGE_ID.test(row.id)) {
      blockers.push("INVALID_NATIVE_PAGE_QA");
      continue;
    }
    if (approvedPages.has(row.id)) blockers.push("DUPLICATE_NATIVE_PAGE_QA:" + row.id);
    else approvedPages.set(row.id, row);
    if (!nativePages.has(row.id)) blockers.push("UNEXPECTED_NATIVE_PAGE_QA:" + row.id);
  }
  for (const [id, page] of nativePages) {
    const qa = approvedPages.get(id);
    if (!qa) {
      blockers.push("MISSING_NATIVE_PAGE_QA:" + id);
      continue;
    }
    if (qa.type !== page.type || qa.sourceSha !== page.sourceSha ||
        qa.locale !== "zh-TW" || !SHA_256.test(qa.translationSha || "") ||
        ["semantic", "mechanics", "visibleText", "nativeMapping",
          "liveRendering", "linkNavigation"].some(x => qa[x] !== "PASS"))
      blockers.push("NATIVE_PAGE_QA_NOT_APPROVED:" + id);
  }
  return { ok: blockers.length === 0, checked: expected.size,
    checkedItems: nativeExpected.size, checkedNativePages: nativePages.size, blockers };
}

/**
 * Optional metadata bridge for the existing v10 2024 creator Save shape.
 * Does not imply licensed mechanics are installed, and must not be interpreted
 * as an authenticated GM approval or entitlement token.
 */
export function attachDlcSaveMetadata(save, choice, context = {}) {
  if (!save || save.ruleset !== "2024" ||
      typeof save.id !== "string" || !NORMALIZED_ID.test(save.id))
    return { ok: false, reason: "INCOMPATIBLE_CORE_SAVE" };
  if (context.characterId !== save.id)
    return { ok: false, reason: "CHARACTER_SCOPE_MISMATCH" };
  const selection = validateSourceChoice(choice, context);
  if (!selection.ok) return selection;
  const next = { ...save, dlcId: WOW_DLC_ID,
    dlcSpeciesSource: { origin: choice.origin, id: choice.id } };
  return { ok: true, save: next };
}
/**
 * Called again after JSON import/cloud load using a NEW trusted GM context.
 * Never read a client-serialized GM approval as proof of authorization.
 */
export function readDlcSaveMetadata(save, context = {}) {
  if (!save || save.dlcId !== WOW_DLC_ID) return { ok: false, reason: "NOT_WOW_DLC_SAVE" };
  if (save.ruleset !== "2024") return { ok: false, reason: "INCOMPATIBLE_CORE_SAVE" };
  if (context.characterId !== save.id)
    return { ok: false, reason: "CHARACTER_SCOPE_MISMATCH" };
  const choice = save.dlcSpeciesSource;
  const verdict = validateSourceChoice(choice, context);
  if (!verdict.ok) return verdict;
  return { ok: true, dlcId: WOW_DLC_ID, species: { origin: choice.origin, id: choice.id } };
}

/**
 * Source-bound WoW class presentation adapters (metadata, not class features).
 * Class mechanics remain those of canonical 2024 PHB counterparts until the
 * authorized WoW feature provider and proper subclass overlays pass P0 QA.
 */
export const WOW_BASE_CLASS_IDS = Object.freeze({
  "death-knight": "paladin", "demon-hunter": "ranger", druid: "druid",
  evoker: "sorcerer", hunter: "ranger", mage: "wizard", monk: "monk",
  paladin: "paladin", priest: "cleric", rogue: "rogue",
  shaman: "barbarian", warlock: "warlock", warrior: "fighter",
});
export const WOW_HERO_CLASSES = Object.freeze(["death-knight", "demon-hunter", "evoker"]);
/**
 * Public proper-name metadata projected from the currently installed private
 * WoW overlay v0.1.22.  Names and stable Journal IDs only: NO licensed rules,
 * playable options, traits, subclass data, entitlement, or player approval.
 * This list shows source chapters, not every selectable origin variant.
 */
export const WOW_PUBLIC_SPECIES = Object.freeze([
  { id: "dracthyr", zh: "龍希爾", en: "Dracthyr", journalId: "wowDracthyr00000" },
  { id: "draenei", zh: "德萊尼", en: "Draenei", journalId: "wowDraenei000000" },
  { id: "dwarf", zh: "矮人", en: "Dwarf", journalId: "wowDwarf00000000" },
  { id: "earthen", zh: "土靈", en: "Earthen", journalId: "wowEarthen000000" },
  { id: "elf", zh: "精靈", en: "Elf", journalId: "wowElf0000000000" },
  { id: "forsaken", zh: "被遺忘者", en: "Forsaken", journalId: "wowForsaken00000" },
  { id: "gnome", zh: "地精", en: "Gnome", journalId: "wowGnome00000000" },
  { id: "goblin", zh: "哥布林", en: "Goblin", journalId: "wowGoblin0000000" },
  { id: "haranir", zh: "哈拉尼爾", en: "Haranir", journalId: "wowHaranir000000" },
  { id: "human", zh: "人類", en: "Human", journalId: "wowHuman00000000" },
  { id: "orc", zh: "獸人", en: "Orc", journalId: "wowOrc0000000000" },
  { id: "pandaren", zh: "熊貓人", en: "Pandaren", journalId: "wowPandaren00000" },
  { id: "tauren", zh: "牛頭人", en: "Tauren", journalId: "wowTauren0000000" },
  { id: "troll", zh: "食人妖", en: "Troll", journalId: "wowTroll00000000" },
  { id: "vulpera", zh: "狐狸人", en: "Vulpera", journalId: "wowVulpera000000" },
  { id: "worgen", zh: "狼人", en: "Worgen", journalId: "wowWorgen0000000" },
].map(x=>Object.freeze(x)));
export const WOW_PUBLIC_CLASSES = Object.freeze([
  { id: "death-knight", zh: "死亡騎士", en: "Death Knight", journalId: "wowDeathKnight00", coreClassId: WOW_BASE_CLASS_IDS["death-knight"] },
  { id: "demon-hunter", zh: "惡魔獵人", en: "Demon Hunter", journalId: "wowDemonHunter00", coreClassId: WOW_BASE_CLASS_IDS["demon-hunter"] },
  { id: "druid", zh: "德魯伊", en: "Druid", journalId: "wowDruid00000000", coreClassId: WOW_BASE_CLASS_IDS["druid"] },
  { id: "evoker", zh: "喚能師", en: "Evoker", journalId: "wowEvoker0000000", coreClassId: WOW_BASE_CLASS_IDS["evoker"] },
  { id: "hunter", zh: "獵人", en: "Hunter", journalId: "wowHunter0000000", coreClassId: WOW_BASE_CLASS_IDS["hunter"] },
  { id: "mage", zh: "法師", en: "Mage", journalId: "wowMage000000000", coreClassId: WOW_BASE_CLASS_IDS["mage"] },
  { id: "monk", zh: "武僧", en: "Monk", journalId: "wowMonk000000000", coreClassId: WOW_BASE_CLASS_IDS["monk"] },
  { id: "paladin", zh: "聖騎士", en: "Paladin", journalId: "wowPaladin000000", coreClassId: WOW_BASE_CLASS_IDS["paladin"] },
  { id: "priest", zh: "牧師", en: "Priest", journalId: "wowPriest0000000", coreClassId: WOW_BASE_CLASS_IDS["priest"] },
  { id: "rogue", zh: "盜賊", en: "Rogue", journalId: "wowRogue00000000", coreClassId: WOW_BASE_CLASS_IDS["rogue"] },
  { id: "shaman", zh: "薩滿", en: "Shaman", journalId: "wowShaman0000000", coreClassId: WOW_BASE_CLASS_IDS["shaman"] },
  { id: "warlock", zh: "術士", en: "Warlock", journalId: "wowWarlock000000", coreClassId: WOW_BASE_CLASS_IDS["warlock"] },
  { id: "warrior", zh: "戰士", en: "Warrior", journalId: "wowWarrior000000", coreClassId: WOW_BASE_CLASS_IDS["warrior"] },
].map(x=>Object.freeze(x)));

// Public catalogue names only; not playable rules.
export const WOW_PUBLIC_SPECIALIZATIONS = Object.freeze([
  {
    "id": "death-knight.blood",
    "classId": "death-knight",
    "zh": "血魄",
    "en": "Blood"
  },
  {
    "id": "death-knight.frost",
    "classId": "death-knight",
    "zh": "冰霜",
    "en": "Frost"
  },
  {
    "id": "death-knight.unholy",
    "classId": "death-knight",
    "zh": "穢邪",
    "en": "Unholy"
  },
  {
    "id": "demon-hunter.devourer",
    "classId": "demon-hunter",
    "zh": "吞噬",
    "en": "Devourer"
  },
  {
    "id": "demon-hunter.havoc",
    "classId": "demon-hunter",
    "zh": "災虐",
    "en": "Havoc"
  },
  {
    "id": "demon-hunter.vengeance",
    "classId": "demon-hunter",
    "zh": "復仇",
    "en": "Vengeance"
  },
  {
    "id": "druid.balance",
    "classId": "druid",
    "zh": "平衡",
    "en": "Balance"
  },
  {
    "id": "druid.feral",
    "classId": "druid",
    "zh": "野性",
    "en": "Feral"
  },
  {
    "id": "druid.guardian",
    "classId": "druid",
    "zh": "守護",
    "en": "Guardian"
  },
  {
    "id": "druid.restoration",
    "classId": "druid",
    "zh": "恢復",
    "en": "Restoration"
  },
  {
    "id": "evoker.augmentation",
    "classId": "evoker",
    "zh": "強化",
    "en": "Augmentation"
  },
  {
    "id": "evoker.devastation",
    "classId": "evoker",
    "zh": "破滅",
    "en": "Devastation"
  },
  {
    "id": "evoker.preservation",
    "classId": "evoker",
    "zh": "保存",
    "en": "Preservation"
  },
  {
    "id": "hunter.beast-mastery",
    "classId": "hunter",
    "zh": "獸王",
    "en": "Beast Mastery"
  },
  {
    "id": "hunter.marksmanship",
    "classId": "hunter",
    "zh": "射擊",
    "en": "Marksmanship"
  },
  {
    "id": "hunter.survival",
    "classId": "hunter",
    "zh": "生存",
    "en": "Survival"
  },
  {
    "id": "mage.arcane",
    "classId": "mage",
    "zh": "秘法",
    "en": "Arcane"
  },
  {
    "id": "mage.fire",
    "classId": "mage",
    "zh": "火焰",
    "en": "Fire"
  },
  {
    "id": "mage.frost",
    "classId": "mage",
    "zh": "冰霜",
    "en": "Frost"
  },
  {
    "id": "monk.brewmaster",
    "classId": "monk",
    "zh": "酒仙",
    "en": "Brewmaster"
  },
  {
    "id": "monk.mistweaver",
    "classId": "monk",
    "zh": "織霧",
    "en": "Mistweaver"
  },
  {
    "id": "monk.windwalker",
    "classId": "monk",
    "zh": "御風",
    "en": "Windwalker"
  },
  {
    "id": "paladin.holy",
    "classId": "paladin",
    "zh": "神聖",
    "en": "Holy"
  },
  {
    "id": "paladin.protection",
    "classId": "paladin",
    "zh": "防護",
    "en": "Protection"
  },
  {
    "id": "paladin.retribution",
    "classId": "paladin",
    "zh": "懲戒",
    "en": "Retribution"
  },
  {
    "id": "priest.discipline",
    "classId": "priest",
    "zh": "戒律",
    "en": "Discipline"
  },
  {
    "id": "priest.holy",
    "classId": "priest",
    "zh": "神聖",
    "en": "Holy"
  },
  {
    "id": "priest.shadow",
    "classId": "priest",
    "zh": "暗影",
    "en": "Shadow"
  },
  {
    "id": "rogue.assassination",
    "classId": "rogue",
    "zh": "刺殺",
    "en": "Assassination"
  },
  {
    "id": "rogue.outlaw",
    "classId": "rogue",
    "zh": "暴徒",
    "en": "Outlaw"
  },
  {
    "id": "rogue.subtlety",
    "classId": "rogue",
    "zh": "敏銳",
    "en": "Subtlety"
  },
  {
    "id": "shaman.elemental",
    "classId": "shaman",
    "zh": "元素",
    "en": "Elemental"
  },
  {
    "id": "shaman.enhancement",
    "classId": "shaman",
    "zh": "增強",
    "en": "Enhancement"
  },
  {
    "id": "shaman.restoration",
    "classId": "shaman",
    "zh": "恢復",
    "en": "Restoration"
  },
  {
    "id": "warlock.affliction",
    "classId": "warlock",
    "zh": "痛苦",
    "en": "Affliction"
  },
  {
    "id": "warlock.demonology",
    "classId": "warlock",
    "zh": "惡魔學識",
    "en": "Demonology"
  },
  {
    "id": "warlock.destruction",
    "classId": "warlock",
    "zh": "毀滅",
    "en": "Destruction"
  },
  {
    "id": "warrior.arms",
    "classId": "warrior",
    "zh": "武器",
    "en": "Arms"
  },
  {
    "id": "warrior.fury",
    "classId": "warrior",
    "zh": "狂怒",
    "en": "Fury"
  },
  {
    "id": "warrior.protection",
    "classId": "warrior",
    "zh": "防護",
    "en": "Protection"
  }
].map(Object.freeze));
export const WOW_PUBLIC_ORIGIN_BRANCHES = Object.freeze([
  {
    "id": "gnome:mechagnome",
    "zh": "機械地精"
  },
  {
    "id": "elf:wowsptBloodElf00",
    "zh": "血精靈"
  },
  {
    "id": "elf:wowsptNightElf00",
    "zh": "夜精靈"
  },
  {
    "id": "elf:wowsptVoidElf000",
    "zh": "虛無精靈"
  },
  {
    "id": "elf:wowsptNightborne",
    "zh": "夜裔"
  }
].map(Object.freeze));

export function validateWowClassAtLevel(choice, context = {}) {
  if (!choice || typeof choice !== "object") return { ok: false, reason: "INVALID_CLASS_CHOICE" };
  const expected = WOW_BASE_CLASS_IDS[choice.wowClassId];
  if (!expected || !Object.hasOwn(WOW_BASE_CLASS_IDS, choice.wowClassId))
    return { ok: false, reason: "UNKNOWN_WOW_CLASS" };
  if (choice.coreClassId !== expected) return { ok: false, reason: "CORE_CLASS_MISMATCH" };
  if (!Number.isInteger(choice.level) || choice.level < 1 || choice.level > 20)
    return { ok: false, reason: "INVALID_CLASS_LEVEL" };
  if (choice.level >= 3 || !WOW_HERO_CLASSES.includes(choice.wowClassId))
    return { ok: true, reason: "OK" };
  // The official hero-class guidance permits GM early-start exceptions for
  // Death Knight and Demon Hunter. Evoker is not part of that same exception.
  if (choice.wowClassId === "evoker")
    return { ok: false, reason: "EVOKER_MIN_LEVEL_3" };
  const scope = [context.campaignId, context.characterId, choice.wowClassId];
  if (!scope.every(x => typeof x === "string" && NORMALIZED_ID.test(x)))
    return { ok: false, reason: "GM_HERO_WAIVER_REQUIRED" };
  const key = JSON.stringify(scope);
  if (!(context.gmHeroWaivers instanceof Map) || context.gmHeroWaivers.get(key) !== true)
    return { ok: false, reason: "GM_HERO_WAIVER_REQUIRED" };
  if (!(context.heroSubclassLocks instanceof Set) || !context.heroSubclassLocks.has(key))
    return { ok: false, reason: "HERO_SUBCLASS_LOCK_REQUIRED" };
  return { ok: true, reason: "OK_GM_EARLY_START" };
}

/**
 * Private-source equipment readiness only. The 35 official magic item
 * candidates in Owner v178 have ZERO approved Level 1-2 auto-grants.
 * Never infer grants from rarity, JSON labels, or untrusted GM flags.
 * Does not authorize paid content delivery or a playable character.
 */
export function validateWowStartingEquipment(selection, context = {}) {
  if (!selection || selection.level !== 2 ||
      !Array.isArray(selection.itemIds) || selection.itemIds.length === 0 ||
      selection.itemIds.some(id => typeof id !== "string" || !ITEM_SOURCE_ID.test(id)) ||
      new Set(selection.itemIds).size !== selection.itemIds.length)
    return { ok: false, reason: "INVALID_STARTING_EQUIPMENT", playable: false };
  if (!(context.itemCatalogue instanceof Map))
    return { ok: false, reason: "PRIVATE_ITEM_CATALOGUE_REQUIRED", playable: false };
  if (!NORMALIZED_ID.test(context.characterId || "") ||
      !NORMALIZED_ID.test(context.campaignId || "") ||
      selection.characterId !== context.characterId ||
      selection.campaignId !== context.campaignId)
    return { ok: false, reason: "ITEM_GRANT_SCOPE_MISMATCH", playable: false };
  for (const id of selection.itemIds) {
    const record = context.itemCatalogue.get(id);
    if (!record)
      return { ok: false, reason: "UNKNOWN_ITEM_SOURCE", itemId: id, playable: false };
    if (!SHA_256.test(record.sourceSha || "") ||
        !SHA_256.test(record.translationSha || "") ||
        record.locale !== "zh-TW" || record.blockedSourceCorrection === true ||
        ["semantic", "mechanics", "nativeMapping", "liveUAT"].some(k => record[k] !== "PASS"))
      return { ok: false, reason: "ITEM_RELEASE_NOT_CERTIFIED", itemId: id, playable: false };
    if (record.level1to2AutoGrant !== true) {
      const key = JSON.stringify([context.campaignId, context.characterId, id]);
      if (!(context.gmItemGrants instanceof Set) || !context.gmItemGrants.has(key))
        return { ok: false, reason: "GM_ITEM_GRANT_REQUIRED", itemId: id, playable: false };
    }
  }
  return { ok: true, reason: "OK", scope: "EQUIPMENT_ONLY", playable: false };
}

/**
 * Trusted private-provider metadata preflight for one low-level WoW option.
 * The authoritative item catalogue, lineage, GM approvals and native receipts
 * must be supplied by a server-owned provider, NEVER by a browser Save.
 * One spell's numeric spellLevel is NOT its character-level entitlement.
 * A positive result is only an OPTION-level verdict, not licensed delivery.
 */
const WOW_LV2_HUMAN_ORIGIN_FEATS = Object.freeze([
  "wowftArathiHerit", "wowftChildSea000", "wowftWillSurvive",
]);
export function validateWowLevel2Option(choice, context = {}) {
  const deny = (reason) => ({ ok: false, reason, playable: false });
  if (!choice || choice.characterLevel !== 2 ||
      !["classes", "spells", "origins", "feats"].includes(choice.pack) ||
      !/^[A-Za-z0-9_-]{16}$/.test(choice.id || ""))
    return deny("INVALID_LEVEL2_OPTION");
  if (!(context.trustedItems instanceof Map))
    return deny("PRIVATE_SOURCE_CATALOGUE_REQUIRED");
  const item = context.trustedItems.get(choice.pack + ":" + choice.id);
  if (!item || item.pack !== choice.pack || item.id !== choice.id)
    return deny("UNVERIFIED_SOURCE_ITEM");
  if (!SHA_256.test(item.sourceRecordSHA || "") ||
      !SHA_256.test(item.translationSHA || "") ||
      item.sourceLevelProof !== "PASS")
    return deny("SOURCE_AND_TRANSLATION_PROOF_REQUIRED");
  // V7 certified three human WoW campaign Origin Feat source IDs at Lv1.
  // Eight other candidate Feats are Level-4 general feats or otherwise
  // not source-certified for Lv2, regardless of user-controlled level labels.
  if (choice.pack === "feats") {
    if (!WOW_LV2_HUMAN_ORIGIN_FEATS.includes(choice.id))
      return deny("FEAT_NOT_CERTIFIED_FOR_LEVEL2");
    if (item.sourceFeatType !== "origin" ||
        item.minimumCharacterLevel !== 1 ||
        item.requiresHuman !== true ||
        item.requiresWowCampaign !== true ||
        item.autoGrant !== false)
      return deny("ORIGIN_FEAT_SOURCE_SCOPE_INVALID");
    if (context.trustedSpeciesId !== "human" ||
        context.trustedCampaignKind !== "wow")
      return deny("HUMAN_WOW_CAMPAIGN_REQUIRED");
    if (!NORMALIZED_ID.test(context.campaignId || "") ||
        !NORMALIZED_ID.test(context.characterId || "") ||
        !(context.trustedFeatSelections instanceof Set))
      return deny("ORIGIN_FEAT_SELECTION_SOURCE_REQUIRED");
    const selected = WOW_LV2_HUMAN_ORIGIN_FEATS.filter(id =>
      context.trustedFeatSelections.has(JSON.stringify([
        context.campaignId, context.characterId, id,
      ])));
    if (selected.length !== 1 || selected[0] !== choice.id)
      return deny("EXACTLY_ONE_ORIGIN_FEAT_SELECTION_REQUIRED");
  }  // Exact native Item identities have known Book Lv1 recommendation versus
  // Subclass prerequisite conflicts. Native Babele mechanics PASS alone is
  // never a Level-2 spell entitlement.
  if (choice.pack === "spells" &&
      ["wowsplFrostNova0", "wowsplShadowWord",
       "wowsplFreeziTrap", "wowsplLivingFlam"].includes(choice.id))
    return deny("SOURCE_PREREQUISITE_CONFLICT");
  // Two further low-ring candidates have an unresolved subclass requirement.
  // A low spell level and positive native test cannot establish availability.
  if (choice.pack === "spells" &&
      ["wowsplAzureStrik", "wowsplEbonMight0"].includes(choice.id))
    return deny("SUBCLASS_SOURCE_ADJUDICATION_PENDING");
  // These two exact native IDs carry mandatory lineage source constraints.
  // Missing or stale provider metadata must not silently erase them.
  if (choice.pack === "spells" && choice.id === "wowsplEntropEmbr")
    return deny("LINEAGE_LEVEL_PREREQUISITE");
  if (choice.pack === "spells" && choice.id === "wowsplArcanePuls" &&
      (item.requiredLineage !== "nightborne" || item.lineageMinimumLevel !== 1))
    return deny("SOURCE_LINEAGE_POLICY_INCOMPLETE");
  if (item.sourcePrerequisiteConflict === true ||
      item.access === "SOURCE_PREREQUISITE_CONFLICT_NO_AUTO_UNLOCK")
    return deny("SOURCE_PREREQUISITE_CONFLICT");
  // The trusted metadata producer must encode all source access constraints,
  // not merely classify a low spell-level as an automatic character option.
  if (item.access === "NIGHTBORNE_LINEAGE_LEVEL1" &&
      (item.requiredLineage !== "nightborne" || item.lineageMinimumLevel !== 1))
    return deny("SOURCE_LINEAGE_POLICY_INCOMPLETE");
  if (item.access === "VOID_ELF_LINEAGE_LEVEL3_EXCLUDE_AT_LEVEL2" &&
      (item.requiredLineage !== "void-elf" || item.lineageMinimumLevel !== 3))
    return deny("SOURCE_LINEAGE_POLICY_INCOMPLETE");
  if (["EVOKER_SUBCLASS_LEVEL3_DEFAULT_EXCLUDE_AT_LEVEL2",
       "HUNTER_SUBCLASS_LEVEL3_DEFAULT_EXCLUDE_AT_LEVEL2"].includes(item.access) &&
      item.minimumCharacterLevel < 3)
    return deny("SOURCE_SUBCLASS_LEVEL_POLICY_INCOMPLETE");
  if (item.access === "HERO_CLASS_DM_PERMISSION_REQUIRED" &&
      (item.requiresDmPermission !== true ||
       !["death-knight", "demon-hunter"].includes(item.requiredClassId)))
    return deny("SOURCE_HERO_POLICY_INCOMPLETE");
  if (item.sourceLevelBasis === "BOOK_RECOMMENDED_LEVEL1_NOT_ITEM_PREREQUISITE" &&
      item.sourcePrerequisiteVerified !== true)
    return deny("BOOK_RECOMMENDATION_NOT_ENTITLEMENT");
  if (!Number.isInteger(item.minimumCharacterLevel) ||
      item.minimumCharacterLevel < 1 || item.minimumCharacterLevel > 20 ||
      item.minimumCharacterLevel > choice.characterLevel)
    return deny("CHARACTER_LEVEL_PREREQUISITE");
  if (item.requiredLineage) {
    if (!["nightborne", "void-elf"].includes(item.requiredLineage) ||
        choice.lineageId !== item.requiredLineage)
      return deny("LINEAGE_PREREQUISITE");
    if (!Number.isInteger(item.lineageMinimumLevel) ||
        choice.characterLevel < item.lineageMinimumLevel)
      return deny("LINEAGE_LEVEL_PREREQUISITE");
    // A lineage asserted in the imported choice is not a trusted selection.
    const lineageKey = JSON.stringify([context.campaignId, context.characterId]);
    if (!NORMALIZED_ID.test(context.campaignId || "") ||
        !NORMALIZED_ID.test(context.characterId || "") ||
        !(context.trustedLineageSelections instanceof Map) ||
        context.trustedLineageSelections.get(lineageKey) !== item.requiredLineage)
      return deny("LINEAGE_SELECTION_NOT_VERIFIED");
  }
  if (item.requiredClassId) {
    if (!Object.hasOwn(WOW_BASE_CLASS_IDS, item.requiredClassId) ||
        choice.classId !== item.requiredClassId)
      return deny("CLASS_PREREQUISITE");
  }
  if (item.requiresSubclass) {
    const key = JSON.stringify([context.campaignId, context.characterId,
      item.requiredClassId, item.requiredSubclassId]);
    if (!NORMALIZED_ID.test(context.campaignId || "") ||
        !NORMALIZED_ID.test(context.characterId || "") ||
        !NORMALIZED_ID.test(item.requiredSubclassId || "") ||
        !(context.trustedSubclassChoices instanceof Set) ||
        !context.trustedSubclassChoices.has(key))
      return deny("SUBCLASS_PREREQUISITE_NOT_VERIFIED");
  }
  if (item.requiresDmPermission) {
    if (!["death-knight", "demon-hunter"].includes(item.requiredClassId) ||
        !NORMALIZED_ID.test(context.campaignId || "") ||
        !NORMALIZED_ID.test(context.characterId || ""))
      return deny("DM_HERO_PERMISSION_REQUIRED");
    const key = JSON.stringify([context.campaignId, context.characterId,
      item.requiredClassId]);
    if (!(context.gmHeroWaivers instanceof Map) ||
        context.gmHeroWaivers.get(key) !== true ||
        !(context.heroSubclassLocks instanceof Set) ||
        !context.heroSubclassLocks.has(key))
      return deny("DM_HERO_PERMISSION_REQUIRED");
  }
  if (item.srdSameIdCandidate === true && item.semanticEquivalentToSrd !== "PASS")
    return deny("SRD_SAME_ID_NOT_EQUIVALENT");
  if (item.eligibilityCertified !== true || item.liveMapped !== true ||
      item.semantic !== "PASS" || item.mechanics !== "PASS" ||
      item.nativeMapping !== "PASS" || item.gmUAT !== "PASS")
    return deny("SOURCE_NATIVE_SEMANTIC_GATE_PENDING");
  if (choice.pack === "feats")
    return { ok: true, reason: "SOURCE_CERTIFIED_FEAT_SELECTION_ONLY",
      scope: "LEVEL2_ORIGIN_FEAT_SELECTION_ONLY",
      grantable: false, playable: false };  if (item.autoGrant !== true)
    return deny("OPTION_NOT_AUTO_GRANTED");
  return { ok: true, reason: "SOURCE_CERTIFIED_OPTION_ONLY",
    scope: "LEVEL2_OPTION_ONLY", playable: false };
}

/**
 * Audit a private Integrator's raw-vs-hydrated native provenance receipt.
 * Accept metadata only, never copyrighted Item text. This is NOT an
 * entitlement, translation-semantic, GM Live-UAT or playable-content gate.
 */
export function auditWowNativeSourceProvenance({ sourceRows, nativeRows } = {}) {
  const blockers = [];
  if (!Array.isArray(sourceRows) || !Array.isArray(nativeRows) ||
      sourceRows.length === 0 || nativeRows.length === 0)
    return { ok: false, checked: 0, blockers: ["INVALID_NATIVE_PROVENANCE_INPUT"] };
  const base = new Map(),seen=new Set();
  for (const row of sourceRows) {
    const key = row?.pack + ":" + row?.id;
    if (!["classes", "spells"].includes(row?.pack) ||
        !/^[A-Za-z0-9_-]{16}$/.test(row?.id||"") ||
        !SHA_256.test(row.sourceRecordSHA||"") ||
        !SHA_256.test(row.sourceBodySHA||"") ||
        !SHA_256.test(row.translationSHA||""))
      blockers.push("INVALID_TRIAGE_SOURCE");
    else if (base.has(key)) blockers.push("DUPLICATE_TRIAGE_SOURCE:"+key);
    else base.set(key,row);
  }
  for (const row of nativeRows) {
    const key=row?.pack+":"+row?.id;
    if (!["classes", "spells"].includes(row?.pack) ||
        !/^[A-Za-z0-9_-]{16}$/.test(row?.id||"") ||
        !SHA_256.test(row.sourceRecordSHA||"") ||
        !SHA_256.test(row.hydratedNativeSourceSHA||"") ||
        !SHA_256.test(row.sourceBodySHA||"") ||
        !SHA_256.test(row.translationSHA||"") ||
        !Array.isArray(row.effectRecords) ||
        row.effectRecords.some(e=>!/^[A-Za-z0-9_-]{16}$/.test(e?.id||"") ||
          !SHA_256.test(e?.sourceSHA||"")) ||
        new Set(row.effectRecords.map(e=>e.id)).size!==row.effectRecords.length) {
      blockers.push("INVALID_NATIVE_SOURCE_ROW");
      continue;
    }
    if (seen.has(key)) blockers.push("DUPLICATE_NATIVE_SOURCE:"+key);
    seen.add(key);
    const original=base.get(key);
    if (!original) blockers.push("UNEXPECTED_NATIVE_SOURCE:"+key);
    else if (original.sourceRecordSHA!==row.sourceRecordSHA ||
             original.sourceBodySHA!==row.sourceBodySHA ||
             original.translationSHA!==row.translationSHA)
      blockers.push("NATIVE_RAW_PROVENANCE_MISMATCH:"+key);
    // It is an error to silently copy an Effect-hydrated SHA into the raw
    // Item's SHA, even if a prior native QA had used that hash.
    if (row.effectRecords.length===0 &&
        row.hydratedNativeSourceSHA!==row.sourceRecordSHA)
      blockers.push("HYDRATED_WITHOUT_EFFECTS:"+key);
    if (row.effectRecords.length>0 &&
        row.hydratedNativeSourceSHA===row.sourceRecordSHA)
      blockers.push("HYDRATED_EFFECTS_NOT_DISTINCT:"+key);
    if (row.independentSemantic!=="PENDING" || row.gmUAT!=="NOT_VERIFIED")
      blockers.push("UNAUTHORIZED_SEMANTIC_OR_GM_PROMOTION:"+key);
  }
  for(const key of base.keys())if(!seen.has(key))blockers.push("MISSING_NATIVE_SOURCE:"+key);
  return {ok:blockers.length===0,checked:seen.size,blockers,
    scope:"SOURCE_PROVENANCE_ONLY",semantic:"PENDING",gmUAT:"NOT_VERIFIED",
    playable:false};
}

/**
 * Source-bound conditional renown eligibility for private WoW Lv2 creation.
 * A Book Journal Page by itself cannot grant faction renown. The caller must
 * be a trusted authenticated provider; this pure predicate never applies
 * mutations to a character or exports licensed book text.
 */
export function inspectWowConditionalRenown(choice, context = {}) {
  const deny=reason=>({ok:false,reason,grantable:false,playable:false});
  if (!choice || choice.level!==2 ||
      !["class","species-transfer"].includes(choice.kind) ||
      !NATIVE_PAGE_ID.test(choice.sourcePageId||""))
    return deny("INVALID_RENOWN_SOURCE_CHOICE");
  if (!(context.trustedRenownPages instanceof Map))
    return deny("PRIVATE_RENOWN_PAGE_CATALOGUE_REQUIRED");
  const row=context.trustedRenownPages.get(choice.sourcePageId);
  if (!row || row.id!==choice.sourcePageId || row.kind!==choice.kind)
    return deny("RENOWN_SOURCE_NOT_PINNED");
  if (!SHA_256.test(row.sourceSha||"") || !SHA_256.test(row.translationSha||""))
    return deny("RENOWN_SOURCE_SHA_MISSING");
  if (row.kind==="class") {
    if (row.sourceClassId!==choice.classId)
      return deny("RENOWN_CLASS_CONDITION_NOT_MET");
    if (row.requiredShamanRules===true && context.gmApprovedShamanRule!==true)
      return deny("RENOWN_SHAMAN_CLASS_RULE_NOT_PROVEN");
    if (!Number.isInteger(row.delta) || row.delta<=0)
      return deny("RENOWN_DELTA_NOT_CERTIFIED");
  } else {
    if (choice.speciesSourceStartingRenown!==true ||
        choice.otherSubFactionRenownActuallyAcquired!==true)
      return deny("RENOWN_SPECIES_TRANSFER_PREREQUISITE");
    if (!Number.isInteger(row.delta) || row.delta<0)
      return deny("RENOWN_TRANSFER_DELTA_NOT_CERTIFIED");
  }
  // Published private translation and native GM runtime are independent of
  // source structure/static Babele parity. Do not treat editorial V9 as Live.
  if (row.semantic!=="PASS" || row.nativeRuntime!=="PASS" ||
      row.liveSHAReconciled!==true || row.authorizedProvider!==true)
    return deny("PRIVATE_RENOWN_RELEASE_GATE_PENDING");
  return {ok:true,reason:"CONDITIONAL_RENOWN_SOURCE_ELIGIBLE_ONLY",
    grantable:false,playable:false,scope:"RENOWN_ELIGIBILITY_ONLY"};
}

/**
 * Source-scoped Elf lineage selection at Lv2. The four exact official Item
 * identities are metadata, not public licensed traits or grantable effects.
 * Private provider / GM provenance cannot be inferred from client Save.
 */
export const WOW_ELF_LINEAGE_IDS=Object.freeze([
  "wowsptBloodElf00","wowsptNightElf00",
  "wowsptNightborne","wowsptVoidElf000"
]);
export function inspectWowElfLineageLevel2(choice,context={}) {
  const deny=reason=>({ok:false,reason,playable:false});
  if (!choice||choice.level!==2||
      choice.originPageId!=="wowElf0000000000/Vre1pgtt7JtdX96D"||
      !Array.isArray(choice.selectedLineageIds)||
      choice.selectedLineageIds.length!==1)
    return deny("EXACTLY_ONE_LV2_ELF_LINEAGE_REQUIRED");
  const id=choice.selectedLineageIds[0];
  if (!WOW_ELF_LINEAGE_IDS.includes(id))
    return deny("UNRECOGNIZED_ELF_LINEAGE_ITEM");
  if (!(context.trustedLineages instanceof Map))
    return deny("PRIVATE_LINEAGE_SOURCE_REQUIRED");
  const row=context.trustedLineages.get(id);
  if (!row||row.id!==id||!SHA_256.test(row.sourceRecordSHA||"")||
      !SHA_256.test(row.translationSHA||""))
    return deny("LINEAGE_SOURCE_PROVENANCE_MISSING");
  if (row.level1!==true||row.level3AtLv2!==false||
      row.level5AtLv2!==false)
    return deny("HIGH_LEVEL_LINEAGE_FEATURE_AT_LV2");
  if (row.native!=="PASS"||row.semantic!=="PASS"||
      row.gmUAT!=="PASS"||row.liveMapped!==true||
      context.authorizedProvider!==true)
    return deny("LINEAGE_SOURCE_GM_RELEASE_HOLD");
  return {ok:true,reason:"CERTIFIED_LINEAGE_SELECTION_ONLY",
    scope:"ELF_LINEAGE_SELECTION_ONLY",playable:false};
}
