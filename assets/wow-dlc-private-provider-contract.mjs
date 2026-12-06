/**
 * Public-safe schema/validator for the privately delivered WoW Lv1-3 mapping.
 * Never put licensed descriptions, rule prose, HTML, or source bodies here.
 */
import { WOW_DLC_ID, WOW_BASE_CLASS_IDS } from "./wow-dlc-policy.mjs";
import { inspectWowPrivateEquipmentManifest, WOW_ITEM_SOURCE_SHA256, WOW_ITEM_TRANSLATION_SHA256 }
  from "./wow-dlc-private-equipment-contract.mjs";

export const WOW_PRIVATE_PROGRESSION_SCHEMA_VERSION = 1;
export const WOW_PRIVATE_LV1_3_MANIFEST_SHA256 = "6850fd0075308e0c9363854f590198935f70c4df0d6150f34d82b4e9288259f1";
export const WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256 = "bf56d84d4887cb9ff97aac82e604be1691c4ad3a927eec7e78dfe142b6218360";
export const WOW_PRIVATE_LV1_3_CONTENT_BUNDLE_SHA256 = "68b829d2d636626083328d60ce40c354da31bb32d8f19fe4b95665fa1cb262e8";
export const WOW_PRIVATE_LV1_3_QUALIFIED49_MANIFEST_SHA256 = "6d92c8272309c556ae6c8b396f8fda347d7e34a18e9a8af32fcb4def14e3891c";
export const WOW_PRIVATE_LV1_3_QUALIFIED49_CONTENT_BUNDLE_SHA256 = "24fe86e6484ab59f1e23f1932ed4415c71c26ddbfa22f110faf65bcc77b06a52";
export const WOW_PRIVATE_ORIGIN21_MANIFEST_SHA256 = "47704208900dedd505788462f9695613ee39142289bb94de5c7f64ad112a4641";
export const WOW_PRIVATE_ORIGIN21_CONTENT_BUNDLE_SHA256 = "0f127e2b8363344261d0038c63b6261381eaa8de09ce6313979c4a83254daf1f";
export const WOW_PRIVATE_ORIGIN21_CORE5_MANIFEST_SHA256 = "c2e4e90b6f61d80e933eae8f8698a68fcb75949bceee3a635f5a0b4e251fc8ab";
export const WOW_PRIVATE_ORIGIN21_CORE5_CONTENT_BUNDLE_SHA256 = "9a533264ffbfd699b2b4188afdb513742308ad6a4c2cbd97a0930a2296b401b7";
export const WOW_PRIVATE_ORIGIN21_NATIVE6_MANIFEST_SHA256 = "ff363fe9c87cc69d10e402c3d6c5eed78b978958510e265b62acb0b613b54950";
export const WOW_PRIVATE_ORIGIN21_NATIVE6_CONTENT_BUNDLE_SHA256 = "0da333f1ff10700b24f11caf6c18bc81d24898a6d23e6f3236412cea017b4e38";
export const WOW_PRIVATE_ORIGIN21_NATIVE7_MANIFEST_SHA256 = "5abe232b1bc90a48a7432e7a5ddd2dd7b004cd5ef2056ae26fc1edcd179e609d";
export const WOW_PRIVATE_ORIGIN21_NATIVE7_CONTENT_BUNDLE_SHA256 = "e0aab00aaf82e2f871ccb296e046bc286359c8397cdc6db4110e021d0dbaf8fd";
export const WOW_PRIVATE_ORIGIN21_NATIVE8_MANIFEST_SHA256 = "f3d982f60ce28acb3c88e25385d7a311b83c19ee015c48461034644e8762e24b";
export const WOW_PRIVATE_ORIGIN21_NATIVE8_CONTENT_BUNDLE_SHA256 = "284c62f6cdcb390f2b0d2b42b8d7bb73ae6d8cd5571d962d78d968847ad7eafa";
export const WOW_PRIVATE_ORIGIN21_NATIVE10_MANIFEST_SHA256 = "82465100bb1d6c20afa7b108ffa9fbfcc6b4a806b1ea66b809e36f3f5d220d31";
export const WOW_PRIVATE_ORIGIN21_NATIVE10_CONTENT_BUNDLE_SHA256 = "97e017e36c207a0a3631656870a17966dabd93123519f995358da1d5524ea10c";
export const WOW_PRIVATE_ORIGIN21_NATIVE12_MANIFEST_SHA256 = "9816688dfafaf58b8d060bde0759d930fcafe79e4f3e1dc7bd0c797f5d351476";
export const WOW_PRIVATE_ORIGIN21_NATIVE12_CONTENT_BUNDLE_SHA256 = "34b681723eab0d682c3ca1bfde929a84688e898ec40cd5256aa47d6519a589a6";
export const WOW_PRIVATE_ORIGIN21_NATIVE15_MANIFEST_SHA256 = "8c0b32f91d3b27d17c702b4a8005aeffe21300271173e1f6ac28de8be25b3398";
export const WOW_PRIVATE_ORIGIN21_NATIVE15_CONTENT_BUNDLE_SHA256 = "19f8f322fd33990b308d6e2d93ecbd788c983b941273e30b0a2d7683cd69f2e3";
export const WOW_PRIVATE_ORIGIN21_NATIVE21_MANIFEST_SHA256 = "7fc6fed4b61f1a3a2e58599657830e43bb13de9b24079b642d01662cbd2a355b";
export const WOW_PRIVATE_ORIGIN21_NATIVE21_CONTENT_BUNDLE_SHA256 = "762e5adcdf1ba54163eb5338bcbb13f11ab1edb503c19bca8b8689a520b9e9dc";
export const WOW_PRIVATE_ORIGIN21_RENOWN_MANIFEST_SHA256 = "7ed0a70f5ec816e2b8a41c64a1c76d61f608db36fdf706cd60eeb4a44e50a1cc";
export const WOW_PRIVATE_ORIGIN21_RENOWN_CONTENT_BUNDLE_SHA256 = "04be9e67ab335125b0532e13399e0cd5f5df47230adabd2c6fade2c4e76b7bcc";
export const WOW_PRIVATE_ORIGIN21_RENOWN_NEUTRAL21_MANIFEST_SHA256 = "60888faf3ff3a61d165d4cf24d06a4d0c1b2a707cc927003e2a3585f458a6800";
export const WOW_PRIVATE_ORIGIN21_RENOWN_NEUTRAL21_CONTENT_BUNDLE_SHA256 = "e51a2d2a35b87948bc8784b7323b3d398f410e0e2e316206aaf923082a521d83";
// Exact immutable pairs only. No mixed versions or automatic save migration.
export function wowPrivateCanonicalPair(manifestSha, contentBundleSha, sourceSnapshotSha = WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256) {
  if(sourceSnapshotSha !== WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256) return null;
  if(manifestSha===WOW_PRIVATE_LV1_3_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_LV1_3_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:47};
  if(manifestSha===WOW_PRIVATE_LV1_3_QUALIFIED49_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_LV1_3_QUALIFIED49_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_CORE5_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_CORE5_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_NATIVE6_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_NATIVE6_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:1};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_NATIVE7_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_NATIVE7_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:2};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_NATIVE8_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_NATIVE8_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:3};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_NATIVE10_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_NATIVE10_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:5};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_NATIVE12_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_NATIVE12_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:7};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_NATIVE15_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_NATIVE15_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:10};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_NATIVE21_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_NATIVE21_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:16};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_RENOWN_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_RENOWN_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:16,originRenownReference:true};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_RENOWN_NEUTRAL21_MANIFEST_SHA256 && contentBundleSha===WOW_PRIVATE_ORIGIN21_RENOWN_NEUTRAL21_CONTENT_BUNDLE_SHA256)
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:16,originRenownReference:"neutral-ledger"};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_RENOWN_MANIFEST_SHA256 && contentBundleSha==="c4efd34806854335ee67704858a99a4acabb16a48ea02c919f4230c0df6526f4")
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:16,originRenownReference:true};
  if(manifestSha===WOW_PRIVATE_ORIGIN21_RENOWN_NEUTRAL21_MANIFEST_SHA256 && contentBundleSha==="dd1c5c1077fdfcb2ced55b91cf463cca13b7821ba5a88a900185312d23e789db")
    return {manifestSha,contentBundleSha,sourceSnapshotSha,recordCount:49,originCount:21,originCoreCount:5,originNativeCount:16,originRenownReference:"neutral-ledger"};
  return null;
}

export const WOW_PRIVATE_LV1_3_LEVELS = Object.freeze([1, 2, 3]);
const SHA_256 = /^[a-f0-9]{64}$/;
const STABLE_ID = /^[A-Za-z0-9_-]{8,32}$/;
const SPEC_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)$/;
const ELIGIBILITY = new Set(["BASE_LEVEL_OK", "GM_EARLY_START_ONLY", "LOCKED"]);
const QA = new Set(["PASS", "PENDING", "NOT_VERIFIED", "FAIL"]);
const PACK = new Set(["classes", "spells"]);
const PROSE_KEYS = new Set([
  "description", "text", "html", "content", "body", "sourceBody",
  "translationBody", "ruleText", "prose",
]);

function hasForbiddenProse(value) {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some(hasForbiddenProse);
  for (const [key, child] of Object.entries(value)) {
    if (PROSE_KEYS.has(key)) return true;
    if (hasForbiddenProse(child)) return true;
  }
  return false;
}
function exactLevels(levels) {
  return Array.isArray(levels) &&
    levels.length === WOW_PRIVATE_LV1_3_LEVELS.length &&
    levels.every((v, i) => v === WOW_PRIVATE_LV1_3_LEVELS[i]);
}
function uniqueStableIds(value) {
  return Array.isArray(value) &&
    new Set(value).size === value.length &&
    value.every(id => typeof id === "string" && STABLE_ID.test(id));
}
function recordRefs(row) {
  return [
    ...row.grantItemIds, ...row.overrideItemIds, ...row.spellTableItemIds,
    ...row.spellIds, ...row.resourceItemIds, ...row.choiceItemIds,
  ];
}
function validRecord(row) {
  return row && typeof row === "object" &&
    PACK.has(row.pack) && SHA_256.test(row.sourceSha || "") &&
    SHA_256.test(row.translationSha || "") &&
    QA.has(row.semantic) && QA.has(row.mechanics) &&
    QA.has(row.nativeMapping) && QA.has(row.liveUAT);
}

export function validateWowPrivateProgressionManifest(manifest, context = {}) {
  const blockers = [];
  if (!manifest || typeof manifest !== "object" || hasForbiddenProse(manifest))
    return { ok: false, playable: false, blockers: ["INVALID_OR_PROSE_BEARING_MANIFEST"] };
  if (manifest.schemaVersion !== WOW_PRIVATE_PROGRESSION_SCHEMA_VERSION)
    blockers.push("SCHEMA_VERSION_MISMATCH");
  if (manifest.dlcId !== WOW_DLC_ID) blockers.push("DLC_ID_MISMATCH");
  if (!SHA_256.test(manifest.sourceSnapshotSha || "")) blockers.push("SOURCE_SNAPSHOT_SHA_REQUIRED");
  if (!exactLevels(manifest.levels)) blockers.push("LEVEL_SCOPE_MUST_BE_1_2_3");
  if (context.entitlement !== true) blockers.push("ENTITLEMENT_REQUIRED");
  if (context.privateDelivery !== true) blockers.push("PRIVATE_DELIVERY_REQUIRED");
  if (context.sourceSnapshotSha !== manifest.sourceSnapshotSha)
    blockers.push("SOURCE_SNAPSHOT_CONTEXT_MISMATCH");

  const classes = Array.isArray(manifest.classes) ? manifest.classes : [];
  const specs = Array.isArray(manifest.specializations) ? manifest.specializations : [];
  const rows = Array.isArray(manifest.progressionRows) ? manifest.progressionRows : [];
  const records = manifest.records && typeof manifest.records === "object" &&
    !Array.isArray(manifest.records) ? manifest.records : {};

  if (classes.length !== 13) blockers.push("CLASS_COUNT_13_REQUIRED");
  if (specs.length !== 40) blockers.push("SPECIALIZATION_COUNT_40_REQUIRED");
  if (rows.length !== 120) blockers.push("PROGRESSION_ROW_COUNT_120_REQUIRED");

  const classIds = new Set();
  for (const row of classes) {
    if (!row || typeof row.id !== "string" || !Object.hasOwn(WOW_BASE_CLASS_IDS, row.id) ||
        row.coreClassId !== WOW_BASE_CLASS_IDS[row.id] ||
        !Number.isInteger(row.minLevel) || row.minLevel < 1 || row.minLevel > 3 ||
        classIds.has(row.id)) {
      blockers.push("INVALID_CLASS_ROW");
      continue;
    }
    classIds.add(row.id);
  }

  const specIds = new Set();
  const specClass = new Map();
  for (const row of specs) {
    if (!row || typeof row.id !== "string" || !SPEC_ID.test(row.id) ||
        !classIds.has(row.classId) || specIds.has(row.id) ||
        (row.sourceKind !== "core" && row.sourceKind !== "wow") ||
        typeof row.sourceId !== "string" || row.sourceId.length < 1 ||
        row.sourceId.length > 80) {
      blockers.push("INVALID_SPECIALIZATION_ROW");
      continue;
    }
    specIds.add(row.id);
    specClass.set(row.id, row.classId);
  }
  for (const classId of classIds) {
    const count = specs.filter(x => x?.classId === classId).length;
    if (count < 3 || count > 4) blockers.push("INVALID_SPECIALIZATION_DISTRIBUTION:" + classId);
  }

  const rowKeys = new Set();
  const referenced = new Set();
  for (const row of rows) {
    if (!row || !specIds.has(row.specializationId) ||
        row.classId !== specClass.get(row.specializationId) ||
        !WOW_PRIVATE_LV1_3_LEVELS.includes(row.level) ||
        !ELIGIBILITY.has(row.eligibility) ||
        typeof row.subclassAvailable !== "boolean" ||
        !uniqueStableIds(row.grantItemIds) || !uniqueStableIds(row.overrideItemIds) ||
        !uniqueStableIds(row.spellTableItemIds) || !uniqueStableIds(row.spellIds) || !uniqueStableIds(row.resourceItemIds) ||
        !uniqueStableIds(row.choiceItemIds)) {
      blockers.push("INVALID_PROGRESSION_ROW");
      continue;
    }
    const key = row.specializationId + ":" + row.level;
    if (rowKeys.has(key)) blockers.push("DUPLICATE_PROGRESSION_ROW:" + key);
    rowKeys.add(key);
    for (const id of recordRefs(row)) referenced.add(id);
  }
  for (const specId of specIds)
    for (const level of WOW_PRIVATE_LV1_3_LEVELS)
      if (!rowKeys.has(specId + ":" + level))
        blockers.push("MISSING_PROGRESSION_ROW:" + specId + ":" + level);

  for (const id of referenced) {
    if (!validRecord(records[id])) blockers.push("MISSING_OR_INVALID_SOURCE_RECORD:" + id);
  }
  for (const [id, record] of Object.entries(records)) {
    if (!STABLE_ID.test(id) || !validRecord(record)) blockers.push("INVALID_RECORD:" + id);
  }

  return {
    ok: blockers.length === 0,
    playable: false,
    scope: "PRIVATE_LV1_3_MAPPING_ONLY",
    counts: { classes: classIds.size, specializations: specIds.size,
      progressionRows: rowKeys.size, referencedRecords: referenced.size },
    blockers,
  };
}

// Exact source identity/mode pins (metadata only; no licensed rule text).
export const WOW_AUTHORITATIVE_OVERRIDE_PINS=Object.freeze([{"classId":"death-knight","level":1,"oldFeature":"Lay on Hands","nativeId":"wowpdnDeathCoil0","mode":"REPLACE","sourceRecordSHA":"e5199ef57885f11bb1093aa99a04404c8c16daa2543fe80c50b2f337a5104348"},{"classId":"death-knight","level":2,"oldFeature":"Paladin's Smite","nativeId":"wowpdnRunicSmite","mode":"REPLACE","sourceRecordSHA":"603d9778656611903e781c8fdcc0f9e2d9fa4b0cd305d1d8c93bd93393130387"},{"classId":"death-knight","level":5,"oldFeature":"Faithful Steed","nativeId":"wowpdnFaithfStee","mode":"AUGMENT_NOT_REPLACE","sourceRecordSHA":"6f31a557e6b1f7beb3e8f3de70a620ddd8cee4559ff74afda77680b535365c79"},{"classId":"death-knight","level":11,"oldFeature":"Radiant Strikes","nativeId":"wowpdnRunicStrik","mode":"REPLACE","sourceRecordSHA":"98e2558538584105672108548d8e549c01db2afeb290f39da031bff70bccaad7"},{"classId":"death-knight","level":14,"oldFeature":"Restoring Touch","nativeId":"wowpdnImprovDeat","mode":"REPLACE","sourceRecordSHA":"028cefc424307ba68e202534964faad19627a4791b7bbdfed52d37caf892f040"},{"classId":"demon-hunter","level":1,"oldFeature":"Spellcasting","nativeId":"wowrgrSpellcasti","mode":"MODIFY_FOCUS_ONLY","sourceRecordSHA":"a0e3d74822ddbe441c495fe910c273d370cc1a1c4c01b36cbfcd337f0abf2abb"},{"classId":"demon-hunter","level":2,"oldFeature":"Deft Explorer","nativeId":"wowrgrDeftExplor","mode":"MODIFY_LANGUAGE_OPTIONS","sourceRecordSHA":"0449a92e9d1424d472f8c0076406423c41c7c3c230476cea80a039f89e4a34fe"},{"classId":"demon-hunter","level":2,"oldFeature":"Fighting Style","nativeId":"wowrgrFightingSt","mode":"ADD_VOID_WARRIOR_OPTION_NOT_AUTOGRANT","sourceRecordSHA":"474c5b44e1d121bc1f1701317f1c5da263b423cc3536a3b559d2622426f24a4b"},{"classId":"demon-hunter","level":18,"oldFeature":"Feral Senses","nativeId":"wowrngImprovSpec","mode":"REPLACE","sourceRecordSHA":"fb37de5061e4feffe04ff46e16c894a8997b140dd149c911a7a08616e5ed84f7"},{"classId":"hunter","level":6,"oldFeature":"Roving","nativeId":"wowrngPetSpecial","mode":"BEAST_MASTERY_ONLY_REPLACE","sourceRecordSHA":"18453b94cc5c81c5bb0159998282ed14b125dfbe25d62dede1fd75a176a65caa"},{"classId":"shaman","level":3,"oldFeature":"Primal Knowledge","nativeId":"wowbrbTotem00000","mode":"OFFICIAL_BARBarian_ONLY_REPLACE","sourceRecordSHA":"a35ac255c8f52ab2daa81b7b53043083403da67acb034b7d78c7ca9e2f5e7167"},{"classId":"evoker","level":3,"oldFeature":"Draconic Spells","nativeId":"wowsrcEvokerSpel","mode":"REPLACE_SUBCLASS_FEATURE","sourceRecordSHA":"c2e55b7562e7de6fedcdae0e1a12825932f6464c01a43f153ab542e247ea3742"}].map(Object.freeze));
export function validateAuthoritativeOverrideSemantics(rows){
 if(!Array.isArray(rows)||rows.length!==WOW_AUTHORITATIVE_OVERRIDE_PINS.length)return false;
 const ids=new Set();
 for(const row of rows){
  const pin=WOW_AUTHORITATIVE_OVERRIDE_PINS.find(x=>x.nativeId===row?.nativeId);
  if(!pin||ids.has(pin.nativeId)||Object.keys(pin).some(k=>row[k]!==pin[k])||row.runtime!=="PASS"||row.liveUAT!=="PASS"||!/^[a-f0-9]{64}$/.test(row.runtimeEvidenceSHA||"")||!/^[a-f0-9]{64}$/.test(row.liveEvidenceSHA||"")||row.runtimeEvidenceSHA===row.liveEvidenceSHA)return false;
  ids.add(pin.nativeId);
 }
 return true;
}
export function auditWowPrivateProgressionRelease(manifest, context = {}) {
  const structural = validateWowPrivateProgressionManifest(manifest, context);
  if (!structural.ok) return structural;
  const referenced = new Set(manifest.progressionRows.flatMap(recordRefs));
  const blockers = [];
  for (const id of referenced) {
    const row = manifest.records[id];
    for (const field of ["semantic", "mechanics", "nativeMapping", "liveUAT"])
      if (row[field] !== "PASS") blockers.push("QA_NOT_PASS:" + id + ":" + field);
  }
  if(!validateAuthoritativeOverrideSemantics(context.overrideSemantics))
    blockers.push("RELEASE_GATE_MISSING:authoritativeOverrideSemantics12");
  if(manifest.originContract){
    const origin=manifest.originContract;
    if(origin.mechanicsRelease!==true)blockers.push("ORIGIN_MECHANICS_RELEASE_HOLD");
    if(origin.globalRankRulesQualified!==true)blockers.push("ORIGIN_GLOBAL_RENOWN_RELEASE_HOLD");
    for(const row of origin.rows||[])if(row.runtime!=="PASS"||row.save!=="PASS")blockers.push("ORIGIN_RUNTIME_NOT_PASS:"+row.id);
  }
  for (const gate of ["integrationQA", "saveRoundtrip", "jsonRoundtrip",
    "pdfUAT", "cloudUAT", "fvttUAT", "liveUAT", "readback"])
    if (context[gate] !== true) blockers.push("RELEASE_GATE_MISSING:" + gate);
  return { ...structural, ok: blockers.length === 0, playable: blockers.length === 0,
    scope: blockers.length ? structural.scope : "PRIVATE_LV1_3_RELEASE_READY", blockers };
}


// The whole pair is hash-pinned before consumption; this checks its consumer shape.
export function validateWowOriginCatalogue(manifest,bundle,expectedCount=0,expectedCoreCount=2,expectedNativeCount=0,expectedRenown=false){
 const c=manifest?.originContract,b=bundle?.originCatalogue;
 if(expectedCount===0)return c===undefined&&b===undefined;
 if(expectedCount!==21||c?.schemaVersion!==1||b?.schemaVersion!==1||c.originCount!==21||c.mechanicsRelease!==false||c.globalRankRulesQualified!==false||!Array.isArray(c.rows)||c.rows.length!==21||!b.rows||Object.keys(b.rows).length!==21)return false;
 if(expectedRenown){const q=c.renownReference,r=b.renownReference;if(expectedNativeCount!==16||q?.scope!=="REFERENCE_ONLY"||q?.releaseAllowed!==false||q?.sourceReceiptSHA!=="074b3780d0315608190d1ac7cbb168adc21b8220c528cfb704456704c307b551"||q?.referenceSHA!=="e5a277073a70d69d52f846a6e52cac4fa374bffe945077cd9b805debbeea5be6"||r?.sourceReceiptSHA!==q.sourceReceiptSHA||r?.schemaVersion!==1||r?.scope!==q.scope||r?.releaseAllowed!==false||!Array.isArray(r.organizations)||r.organizations.length!==16||new Set(r.organizations.map(o=>o.id)).size!==16||!r.organizations.every(o=>c.organizations?.[o.id]?.[0]===o.parentFactionId&&["horde","alliance"].includes(o.parentFactionId))||JSON.stringify(r.bands?.map(v=>[v.min,v.id,v.discountPercent,v.rarities]))!==JSON.stringify([[3,"friendly",0,[]],[10,"honored",10,["common","uncommon"]],[25,"revered",15,["common","uncommon","rare"]],[50,"exalted",25,["common","uncommon","rare","very-rare"]]])||JSON.stringify(r.transferThresholds?.map(v=>[v.min,v.bonus]))!==JSON.stringify([[3,1],[10,2],[25,3],[50,5]])||r.requiresSpeciesStartingSubfaction!==true||r.firstTimePerOtherSubfaction!==true||r.automationSettingRequired!==true||r.partyAndCharacterSeparate!==true||r.rankBelow3!==null||r.minScore!==null||r.maxScore!==null||r.roundingPolicy!==null||r.merchantInventoryQualification!=="NOT_VERIFIED"||r.specificPerksQualification!=="NOT_VERIFIED")return false;}else if(c.renownReference!==undefined||b.renownReference!==undefined)return false;
 if(expectedRenown==="neutral-ledger"){
  const n=c.neutralRenownReference,z=b.neutralRenownReference,meta={"scope":"NEUTRAL_LEDGER_REFERENCE_ONLY","releaseAllowed":false,"sourceReceiptSHA":"dea130cf3cdd15bc4a8115714ea63fc5a58872da3d7efb45e422d2d7fa0f096e","labelReceiptSHA":"f4670c54921ccfd170a6fd3a5196f32b98bae6cdde11105147dc8f6d147719ff","baseReferenceSHA":"e5a277073a70d69d52f846a6e52cac4fa374bffe945077cd9b805debbeea5be6","referenceSHA":"2614bdaba397e3fadcb4de1a7ac99d4d0ca63011a05c204610edf983ff812604"},exact=[["steamwheedle","96a51814c7a9dcd49dbc3b71d3ff0453f65e7aa3cce5ea307201f067403e4dbc",[["wowSteamwheedleC/P63nYuE0HWuJCu0u","c7ec5ac4890c2ea99b81f06858ea9c4961ac4e4299560f921190795f8161d0f7","c05a92bb519cabab5b414b4dfea6477a8d9243fb25329fbe4964b08e90242cca","3e21c95085fb50e2003b872a5bc6864b6a278a3c076f084b494d4d5608ae2acf"],["wowSteamwheedleC/CL7i4h3JxVio7ydH","c9f6299ac02d7fc6618bbfffb98a0bada739398e83f33612439b5820106fad59","41f60c8fea745aa3a0799c20135bd5353d9729394800cccf6eb38e204e4f02e7","bb30a2a18cc935b58b7ec29d992f132ea982df0f967ed6437a69625d1a6dbc5b"]]],["valdrakken","eaf89536dc70fb0493500175b9d55f9e3bb623c08c9cec8129733b3f29bbd6ea",[["wowValdrakkenAcc/YJ4uuVHvevGruV89","3a71b57f7ba34df3a8ed3ef703d1a64884cc906261d79250d0ce46821dfa47b2","05133537bc501f6fad37fa7712f79cc231c51a864fe70e5c5191b87c36cab45b","19163561ea8a00642abe6e67d4fc1ad22db69c8b9b3e7125c006817cc9088813"],["wowValdrakkenAcc/pbYmAAD8HO7PqEAE","63eaa0b06822cf6bee602d4b384caccd71fbecb6297e474b7427ba3ed799f849","5fef5f470a6132e1a45e56f22366a9b510001e8126c0b670c1996543841ed014","adc22a8aa77c7bcacb8f588241da986b2d2d48358b7fa435003ef623898021de"]]],["earthenring","665e1cc8575d77a4c228be82f53de290b2ab0fb6e9cf8ca894e503afa5e961aa",[["wowEarthenRing00/mxNWSdxCAnICrKur","724a3303b8640dea70f9e049bbab6976ce0b03671a8dfaee2d90fc6adb12d2d2","c4e30ce6f0dd8012342c0ba8a57130cd3ffabc9fe7d17375aa3b4c9cb4c25f01","5878078cf36d56538f3f6be9a1a3bf6388e2882dc894b0049247d2da68ad804b"],["wowEarthenRing00/mdyZkHyoS6HyUz8s","1b687098dda3856ebdc5d504691c55332a4c244e8a64061f8dc7d4b1afc06632","8e65547b5f0c1c9c04f014ef2fa3e895542b9c47b5d45eb3a687fa0fb8a4fd83","696db83798fc7628d4e3dc0ba3b96af41be7ff5b43c3c78fe1994b9b2d0471fe"]]],["cenarion","b72b8a976770ed66905040f2a9783a10b55774c8cc463de8a4de8f3409660514",[["wowCenarionCircl/WV9JlDe7NajB3Q4V","d7115b74bfd8d79587d3895506d7692fc2871d577da99c27dc7464c4a1230c69","89d2588213e9d90a63bcec323055242c9b2af2a5c505845c8bd78f94e02d1d93","5878078cf36d56538f3f6be9a1a3bf6388e2882dc894b0049247d2da68ad804b"],["wowCenarionCircl/KW3kYVviMd3TOQn5","e421216820d2af5c4024fa82010a38b28ceeb9cd424e39a11a184ac359388cc5","457b0d2d0cbd9fd1298eedff0d17030a88ecaa4bbf9720f55b6aec211b1b3726","8d3813132426bb97d1a5ed4119bc3834cd9f52f6b5ba4e981a1ec623b57bbfb5"]]],["kirintor","1e978bdcb28d730c859fa4cd6a739dd8458d79934490a28a48bd45a830d6af89",[["wowKirinTor00000/m5YByJqmLRLUgX9C","a0c5e719f1a0fc4f9320b647cfaafe3168ecadd728ca219fadd96f1b630f7bd1","a1d94f730b485041a345c7f779311699714414f6932c697eadf685480fc9ba68","6d7445f966ab9649b26afae701f84cf92bacf9d27253714136e7a0b09343c5f9"],["wowKirinTor00000/mOlIdccTtHd641ph","da4f96557a4218e0cbbc4fc924fff89bd8209daa4f833c3a0f0bfde86da8cf4d","377a6af3c338a0df65da1839ff43f44b0ba67626950627052ba0a79474709bbf","652ba6ee773861da8c9293167aab27fc7e607b740528e079f864173802d326af"]]]];
  if(!n||Object.keys(n).length!==Object.keys(meta).length||Object.keys(meta).some(k=>n[k]!==meta[k])||!z||z.schemaVersion!==1||z.scope!==n.scope||z.releaseAllowed!==false||z.sourceReceiptSHA!==n.sourceReceiptSHA||z.labelReceiptSHA!==n.labelReceiptSHA||z.baseReferenceSHA!==n.baseReferenceSHA||!Array.isArray(z.organizations)||z.organizations.length!==5||JSON.stringify(z.organizations.map((o)=>[o.id,o.journalId]))!==JSON.stringify([["steamwheedle","wowSteamwheedleC"],["valdrakken","wowValdrakkenAcc"],["earthenring","wowEarthenRing00"],["cenarion","wowCenarionCircl"],["kirintor","wowKirinTor00000"]])||JSON.stringify(z.organizations.map((o)=>[o.id,o.journalSHA,o.pages?.map((p)=>[p.pageId,p.sourceSHA,p.translationSHA,p.candidateFileSHA])]))!==JSON.stringify(exact)||!z.organizations.every((o)=>o.parentFactionId===null&&o.transferEligible===false&&o.specificPerksQualification==="NOT_VERIFIED"&&o.merchantInventoryQualification==="NOT_VERIFIED"&&JSON.stringify(o.rankThresholds)==="[3,10,25,50]"&&typeof b.organizationLabels?.[o.id]==="string"&&!!b.organizationLabels[o.id]&&!b.renownReference.organizations.some((p)=>p.id===o.id)))return false;
 }else if(c.neutralRenownReference!==undefined||b.neutralRenownReference!==undefined)return false;
 const ids=new Set(),qualified=new Set(),native=new Set();
 if(![2,5].includes(expectedCoreCount)||![0,1,2,3,5,7,10,16].includes(expectedNativeCount)||(expectedNativeCount&&expectedCoreCount!==5))return false;
 for(const r of c.rows){
  if(!r||typeof r.id!=="string"||ids.has(r.id)||!/^[a-z][A-Za-z0-9:-]*$/.test(r.id))return false;ids.add(r.id);
  const x=b.rows[r.id],sel=r.selection;
  if(!x||x.wowNativeSource?.id!==r.rootId||x.wowNativeSource?.rawSHA!==r.rootSHA||x.wowPreviewOnly!==true||x.wowNativeSource.candidateOnly!==true||!["fixed","choice","lineage"].includes(sel?.mode)||!Array.isArray(sel.options)||!sel.options.length||new Set(sel.options.map(v=>v.id)).size!==sel.options.length)return false;
  if(r.runtime==="CORE_EQUIVALENT_CANDIDATE"||r.runtime==="CORE_RESTRICTED_CANDIDATE"){
   if(r.save!=="LOCAL_QA"||r.coreSpeciesName!==x.n)return false;
   qualified.add(r.id);
   if(["dwarf","orc"].includes(r.id)){if(r.runtime!=="CORE_EQUIVALENT_CANDIDATE"||r.coreRestriction||sel.mode!=="fixed"||sel.options.length!==1)return false;}
   else if(expectedCoreCount===5&&r.id==="human"){if(r.runtime!=="CORE_EQUIVALENT_CANDIDATE"||r.coreRestriction||sel.mode!=="choice"||sel.options.length!==2||!sel.options.some(v=>v.id==="other"&&v.organizationId==="stormwind"&&v.parentFactionId==="alliance"&&v.startingRenown===3)||!sel.options.some(v=>v.id==="arathi"&&v.organizationId===null))return false;}
   else if(expectedCoreCount===5&&["elf","gnome"].includes(r.id)){const q=r.coreRestriction,expected=r.id==="elf"?["eLine","WOW_HIGH_ELF_LOCAL","ELF","高等精靈"]:["gLine","WOW_ROCK_GNOME_LOCAL","GNOME","岩石侏儒"];if(r.runtime!=="CORE_RESTRICTED_CANDIDATE"||sel.mode!=="fixed"||sel.options.length!==1||JSON.stringify([q?.key,q?.optionKey,q?.coreOptionKey,q?.value])!==JSON.stringify(expected)||b.options?.[q.optionKey]?.length!==1||b.options[q.optionKey][0].n!==q.value)return false;}
   else return false;
  }else if(r.runtime==="NATIVE_ADAPTER_CANDIDATE"){
   if(r.save!=="LOCAL_QA"||r.coreSpeciesName!==x.n||r.coreRestriction)return false;
   if(r.id==="pandaren"){if(expectedNativeCount<1||r.nativeAdapter!=="pandaren-v1"||r.save!=="LOCAL_QA"||r.coreSpeciesName!==x.n||r.coreRestriction||sel.mode!=="choice"||sel.options.length!==2||!sel.options.some(v=>v.id==="huojin"&&v.organizationId==="huojin"&&v.parentFactionId==="horde")||!sel.options.some(v=>v.id==="tushui"&&v.organizationId==="tushui"&&v.parentFactionId==="alliance"))return false;}
   else if(r.id==="haranir"){if(expectedNativeCount<2||r.nativeAdapter!=="haranir-v1"||sel.mode!=="fixed"||sel.options.length!==1||sel.options[0].organizationId!==null||x.ch?.length!==1||x.ch[0].k!=="wowOriginCast"||JSON.stringify(x.ch[0].opts)!==JSON.stringify(["int","wis","cha"]))return false;}else if(r.id==="draenei"){const ids=["wowsptDraenei000","wowsptKrokul0000","wowsptLightforge","wowsptMarari0000"];if(expectedNativeCount<3||r.nativeAdapter!=="draenei-v1"||sel.mode!=="lineage"||sel.options.length!==4||!ids.every(id=>sel.options.some(v=>v.id===id))||x.ch?.length!==2||x.ch[0].k!=="wowLineage"||JSON.stringify(x.ch[0].opts)!==JSON.stringify(ids)||x.ch[1].k!=="wowOriginCast"||JSON.stringify(x.ch[1].opts)!==JSON.stringify(["int","wis","cha"])||JSON.stringify(ids.map(id=>x.wowLineageResistance?.[id]))!==JSON.stringify(["黯蝕","毒素","光耀","火焰"]))return false;}else if(["elf:wowsptNightborne","elf:wowsptVoidElf000"].includes(r.id)){const q=r.branchRestriction,expected=r.id.endsWith("Nightborne")?["eLine","WOW_ELF_LOCAL_3","夜裔","wowsptNightborne"]:["eLine","WOW_ELF_LOCAL_2","虛無精靈","wowsptVoidElf000"];if(expectedNativeCount<5||r.nativeAdapter!=="elf-private-v1"||sel.mode!=="fixed"||sel.options.length!==1||JSON.stringify([q?.key,q?.optionKey,q?.value,q?.branch])!==JSON.stringify(expected)||b.options?.[q.optionKey]?.length!==1||b.options[q.optionKey][0].n!==q.value||!x.ch?.some(c=>c.k==="eLine"&&c.opts===q.optionKey))return false;}else if(["elf:wowsptBloodElf00","elf:wowsptNightElf00"].includes(r.id)){const q=r.branchRestriction,blood=r.id.endsWith("BloodElf00"),expected=blood?["eLine","WOW_ELF_LOCAL_0","血精靈","wowsptBloodElf00"]:["eLine","WOW_ELF_LOCAL_1","夜精靈","wowsptNightElf00"];if(expectedNativeCount<7||r.nativeAdapter!=="elf-private-v1"||sel.mode!=="fixed"||sel.options.length!==1||JSON.stringify([q?.key,q?.optionKey,q?.value,q?.branch])!==JSON.stringify(expected)||b.options?.[q.optionKey]?.length!==1||b.options[q.optionKey][0].n!==q.value||!x.ch?.some(c=>c.k==="eLine"&&c.opts===q.optionKey))return false;const picks=r.bloodCantripChoices;if(blood){if(!Array.isArray(picks)||picks.length!==20||new Set(picks.map(p=>p.name)).size!==20||!picks.some(p=>p.id==="prestidigitation"&&p.name==="魔法伎倆")||picks.some(p=>typeof p.id!=="string"||typeof p.itemId!=="string"||typeof p.name!=="string"||!/^[a-f0-9]{64}$/.test(p.tupleSHA)))return false;}else if(picks!==undefined)return false;}else if(["goblin","earthen","forsaken"].includes(r.id)){if(expectedNativeCount<10||r.nativeAdapter!==r.id+"-v1"||x.speed!==30)return false;if(r.id==="goblin"&&(x.size!=="小型"||x.ch?.length!==0||sel.mode!=="choice"||JSON.stringify(sel.options.map(v=>v.id))!==JSON.stringify(["bilgewater","steamwheedle","blackwater","venture"])))return false;if(r.id==="earthen"&&(x.size!=="中型"||x.ch?.length!==0||sel.mode!=="fixed"||sel.options[0]?.organizationId!==null))return false;if(r.id==="forsaken"&&(x.size!=="中型或小型"||x.ch?.length!==1||x.ch[0]?.k!=="sizeChoice"||JSON.stringify(x.ch[0]?.opts)!==JSON.stringify(["中型","小型"])||sel.mode!=="fixed"||sel.options[0]?.organizationId!=="undercity"))return false;}else if(["dracthyr","tauren","troll","vulpera","worgen","gnome:mechagnome"].includes(r.id)){if(expectedNativeCount!==16||r.nativeAdapter!==r.id.split(":").pop()+"-v1"||x.speed!==30)return false;const size=["vulpera","gnome:mechagnome"].includes(r.id)?"小型":"中型";if(x.size!==size)return false;const keys=r.id==="tauren"?["wowLineage","wowHighmountainAbility","wowMulgoreAbility"]:r.id==="troll"?["wowLineage"]:r.id==="gnome:mechagnome"?["wowTool1","wowTool2"]:[];if(JSON.stringify((x.ch||[]).map(c=>c.k))!==JSON.stringify(keys))return false;if(keys.length&&JSON.stringify(r.choiceContract)!==JSON.stringify(x.ch.map(({k,opts,when})=>({k,opts,...(when?{when}:{})}))))return false;if(r.id==="dracthyr"&&sel.mode!=="choice"||r.id==="troll"&&sel.mode!=="lineage"||!["dracthyr","troll"].includes(r.id)&&sel.mode!=="fixed")return false;}else return false;
   native.add(r.id);
  }else if(r.runtime!=="PENDING"||r.save!=="BLOCKED"||r.coreRestriction||r.nativeAdapter)return false;
  for(const v of sel.options){
   if(v.organizationId===null){if(v.parentFactionId!==null||v.startingRenown!==null)return false;continue}
   if(!Object.hasOwn(c.organizations||{},v.organizationId)||c.organizations[v.organizationId][0]!==v.parentFactionId||v.startingRenown!==3)return false;
  }
 }
 if(expectedNativeCount>=2){
  const gc=c.grantContract,gr=b.grants;
  if(gc?.schemaVersion!==1||gc.sourceReceiptSHA!=="83e2572214877420c05dc0bd7e73a3ea19619817f104f6bf272591d30dde8eda"||gc.coreSnapshotSHA!=="9a45afaea0ad571011fb80b7af80c17a2aa1d321d39c4cb96dbf2d73f43ad0ea"||gc.count!==27||gc.coreCount!==25||gc.privatePendingCount!==(expectedNativeCount>=5?0:2)||(expectedNativeCount>=5&&gc.privateCandidateCount!==2)||!Array.isArray(gr)||gr.length!==27||new Set(gr.map(g=>g.grantKey)).size!==27)return false;
  for(const g of gr){const o=c.rows.find(r=>r.id===(g.species==="elf"?"elf:"+g.branch:g.species));
   if(!o?.traitPins.some(t=>t.id===g.traitId&&t.sha===g.traitSourceSHA)||![1,3,5].includes(g.characterLevel)||g.rank!== (g.characterLevel===1?0:g.characterLevel===3?1:2)||g.freeLongRest!==(g.rank?1:0)||g.slotCasting!==(g.rank>0)||g.prepared!==2||JSON.stringify(g.abilities)!==JSON.stringify(["int","wis","cha"]))return false;
   if(g.binding?.kind==="PHB2024_WEBSITE"){if(g.binding.websiteBinding!=="PASS"||typeof g.binding.identifier!=="string"||typeof g.binding.coreItemId!=="string"||!/^[a-f0-9]{64}$/.test(g.binding.coreTupleSHA))return false;}
   else if(g.binding?.kind!=="WOW_PRIVATE_SPELL")return false;
   else if(expectedNativeCount>=5){const r=b.privateSpellRecords?.[g.binding.itemId];if(g.binding.providerIntegration!=="SOURCE_BOUND_CANDIDATE"||!r||r.id!==g.binding.itemId||r.pack!=="spells"||r.sourceRecordSHA!==g.binding.sourceRecordSHA||r.translationBodySHA!==g.binding.translationBodySHA||r.mechanics?.level!==g.rank||r.mechanics?.method!=="spell"||typeof r.name!=="string"||typeof r.description!=="string"||r.execution!=="PENDING_GM_ADJUDICATION")return false;}else if(g.binding.providerIntegration!=="PENDING")return false;
  }
  if(expectedNativeCount>=5?Object.keys(b.privateSpellRecords||{}).length!==2:b.privateSpellRecords!==undefined)return false;
  if(gr.filter(g=>g.binding.kind==="PHB2024_WEBSITE").length!==25||gr.filter(g=>g.species==="haranir"&&g.branch==="").length!==4)return false;
 }else if(c.grantContract!==undefined||b.grants!==undefined)return false;
 return native.size===expectedNativeCount&&qualified.size===expectedCoreCount&&["dwarf","orc",...(expectedCoreCount===5?["human","elf","gnome"]:[])].every(k=>qualified.has(k))&&Object.keys(b.rows).every(k=>ids.has(k));
}

// A thin, non-playable read-only bridge to the ONE original Item35 contract.
// The canonical equipment validator owns the row schema, 11/12/12 type balance,
// max +3 bonus and weapon base-item requirements. Never duplicate those gates.
export const WOW_PRIVATE_ITEM35_SOURCE_MANIFEST_SHA256 = "7e99fd507cb42c6f2db2390a115b4c75c280abd45bfaeb101a1a062a837de31b";
export function validateWowPrivateItemReferenceManifest(manifest, context = {}) {
  const canonical = inspectWowPrivateEquipmentManifest(manifest);
  const blockers = [...canonical.blockers];
  if (context.mode !== "WOW_OFFICIAL") blockers.push("WOW_OFFICIAL_MODE_REQUIRED");
  if (context.entitlement !== true || context.privateDelivery !== true)
    blockers.push("PRIVATE_DELIVERY_REQUIRED");
  // Only the separately authorized server may claim verified* after hashing the
  // actual raw source bytes and authenticating access. Client context has no
  // authority to grant, sell, equip, attune or run Effects regardless of flags.
  if (context.verifiedManifestSha256 !== WOW_PRIVATE_ITEM35_SOURCE_MANIFEST_SHA256 ||
      context.verifiedSourceSha256 !== WOW_ITEM_SOURCE_SHA256 ||
      context.verifiedTranslationSha256 !== WOW_ITEM_TRANSLATION_SHA256)
    blockers.push("VERIFIED_PRIVATE_PAIR_REQUIRED");
  return { ok: blockers.length === 0, playable: false, importable: false,
    referenceOnly: true, sourceReferenceCount: canonical.ok ? 35 : 0, blockers };
}
