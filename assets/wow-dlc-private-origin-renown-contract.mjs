/**
 * Public-safe structural gate for user-owned private WoW species/renown metadata.
 * This exports no premium rule prose, tables, prices or executable effects.
 * Source pins are not permission to distribute or automatically activate content.
 */
export const WOW_PRIVATE_ORIGIN_RENOWN_VERSION = 1;
export const WOW_PRIVATE_ORIGIN_SOURCE_SHA256 = "f59480c29d2402107e376856f06e908a692c329026bbc6db6d87bf8aff767234";
export const WOW_PRIVATE_ORIGIN_SNAPSHOT_SHA256 = "bf56d84d4887cb9ff97aac82e604be1691c4ad3a927eec7e78dfe142b6218360";
export const WOW_PRIVATE_RENOWN_GENERAL_SHA256 = "a8885f48759595f829b630c47866726d99e743915e5ac039463446b888a1ee61";

const parents = Object.freeze({
  darnassus:"alliance",exodar:"alliance",gilneas:"alliance",
  gnomeregan:"alliance",ironforge:"alliance",obsidian:"alliance",
  stormwind:"alliance",tushui:"alliance",bilgewater:"horde",
  darktalons:"horde",darkspear:"horde",huojin:"horde",
  orgrimmar:"horde",silvermoon:"horde",thunderbluff:"horde",
  undercity:"horde",steamwheedle:null,valdrakken:null,
  earthenring:null,cenarion:null,kirintor:null
});
const speciesIds = new Set([
  "dracthyr","draenei","dwarf","earthen","elf","forsaken","gnome",
  "goblin","haranir","human","orc","pandaren","tauren","troll",
  "vulpera","worgen","gnome:mechagnome",
  "elf:wowsptBloodElf00","elf:wowsptNightElf00",
  "elf:wowsptVoidElf000","elf:wowsptNightborne"
]);
const SHA = /^[a-f0-9]{64}$/;
const REF = /^[A-Za-z0-9_-]{8,32}(?:\/[A-Za-z0-9_-]{8,32})?$/;
const ID = /^[A-Za-z0-9_-]{8,32}$/;
const manifestKeys = new Set([
  "schemaVersion","dlcId","originSourceSha","originSnapshotSha",
  "generalRenownSourceSha","speciesCount","organizationCount",
  "specificReferenceCount","protectedCount","species","organizations"
]);
const speciesKeys = new Set([
  "id","sourceRef","sourceSha","sourcePageRef","sourcePageSha",
  "sourceKind","traitPins","referenceOnly","autoGrant"
]);
const traitKeys = new Set(["id","sha"]);
const orgKeys = new Set([
  "id","parentFactionId","specificSourceStatus",
  "specificSourceContractSha","referenceOnly","autoRewards","autoDiscount"
]);
const bannedKeys = new Set([
  "name","displayName","description","body","html","content","rules",
  "ruleText","translation","translationBody","sourceBody","script",
  "effects","effectChanges","activities","perks","rewards",
  "price","marketPrice","discountPercent","inventory","stats",
  "attributes","grant","spells","spellEffects","sourceProse"
]);
function record(x, allowed) {
  return !!x && typeof x === "object" && !Array.isArray(x) &&
    Object.keys(x).every(k => allowed.has(k));
}
function forbidden(x) {
  if (!x || typeof x !== "object") return false;
  return Object.entries(x).some(([k,v]) => bannedKeys.has(k) || forbidden(v));
}
function validSpecies(x) {
  if (!record(x,speciesKeys) || Object.keys(x).length !== speciesKeys.size ||
      !speciesIds.has(x.id) || !REF.test(x.sourceRef||"") ||
      !REF.test(x.sourcePageRef||"") ||
      !SHA.test(x.sourceSha||"") || !SHA.test(x.sourcePageSha||"") ||
      !["native","core-bridge"].includes(x.sourceKind) ||
      x.sourceKind !== (x.sourceRef.includes("/")?"core-bridge":"native") ||
      x.referenceOnly !== true || x.autoGrant !== false ||
      !Array.isArray(x.traitPins) || x.traitPins.length > 12 ||
      (x.sourceKind === "native" && x.traitPins.length === 0)) return false;
  const seen = new Set();
  for (const t of x.traitPins) {
    if (!record(t,traitKeys) || Object.keys(t).length !== traitKeys.size ||
        !ID.test(t.id||"") || !SHA.test(t.sha||"") || seen.has(t.id)) return false;
    seen.add(t.id);
  }
  return true;
}
function validOrganization(x) {
  if (!record(x,orgKeys) || Object.keys(x).length !== orgKeys.size ||
      !Object.hasOwn(parents,x.id) || x.parentFactionId !== parents[x.id] ||
      x.referenceOnly !== true || x.autoRewards !== false ||
      x.autoDiscount !== false) return false;
  const protectedPage = x.id === "gnomeregan";
  return protectedPage ?
    x.specificSourceStatus === "PROTECTED_HOLD" && x.specificSourceContractSha === null :
    x.specificSourceStatus === "PRIVATE_SOURCE_REFERENCE" &&
      SHA.test(x.specificSourceContractSha||"");
}
/**
 * Structural validation ONLY. A valid result never authorizes imports,
 * purchases, rule execution, creature grants or public publication.
 */
export function inspectWowPrivateOriginRenownManifest(m) {
  const blockers=[];
  if (!record(m,manifestKeys) || Object.keys(m).length !== manifestKeys.size || forbidden(m))
    return {ok:false,importable:false,playable:false,blockers:["INVALID_OR_PROSE_BEARING_METADATA"]};
  if (m.schemaVersion !== WOW_PRIVATE_ORIGIN_RENOWN_VERSION || m.dlcId !== "wow-2026") blockers.push("VERSION_OR_DLC");
  if (m.originSourceSha !== WOW_PRIVATE_ORIGIN_SOURCE_SHA256 ||
      m.originSnapshotSha !== WOW_PRIVATE_ORIGIN_SNAPSHOT_SHA256 ||
      m.generalRenownSourceSha !== WOW_PRIVATE_RENOWN_GENERAL_SHA256) blockers.push("SOURCE_PIN");
  if (m.speciesCount !== 21 || !Array.isArray(m.species) || m.species.length !== 21) blockers.push("SPECIES_COUNT");
  if (m.organizationCount !== 21 || !Array.isArray(m.organizations) ||
      m.organizations.length !== 21) blockers.push("ORGANIZATION_COUNT");
  if (m.specificReferenceCount !== 20 || m.protectedCount !== 1) blockers.push("PROTECTED_SOURCE_BOUNDARY");
  const seenSpecies=new Set();
  if (Array.isArray(m.species)) for(const x of m.species){
    if (!validSpecies(x)){blockers.push("INVALID_SPECIES_SOURCE_METADATA");continue;}
    if (seenSpecies.has(x.id)) blockers.push("DUPLICATE_SPECIES");
    seenSpecies.add(x.id);
  }
  if (seenSpecies.size !== speciesIds.size) blockers.push("INCOMPLETE_SPECIES_IDS");
  const seenOrgs=new Set();
  if (Array.isArray(m.organizations)) for(const x of m.organizations){
    if (!validOrganization(x)){blockers.push("INVALID_ORGANIZATION_SOURCE_METADATA");continue;}
    if (seenOrgs.has(x.id)) blockers.push("DUPLICATE_ORGANIZATION");
    seenOrgs.add(x.id);
  }
  if (seenOrgs.size !== Object.keys(parents).length) blockers.push("INCOMPLETE_ORGANIZATION_IDS");
  return {ok:blockers.length===0,importable:false,playable:false,
    scope:"PRIVATE_ORIGIN_RENOWN_METADATA_ONLY_NO_RUNTIME_AUTHORITY",
    counts:{species:seenSpecies.size,organizations:seenOrgs.size,specificReferences:20,protected:1},blockers};
}
