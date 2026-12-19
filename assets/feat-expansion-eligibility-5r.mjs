/**
 * Pure eligibility adapter for source-scoped expansion feat records.
 * No catalog, character store, provider credentials, or rules prose here.
 * Caller MUST supply trusted provider records and canonical character/slot facts.
 * This is not an authorization boundary; provider authentication remains external.
 */
const MODES = new Set(["2024", "2024-house"]);
const ABILITIES = new Set(["str", "dex", "con", "int", "wis", "cha"]);
const CATEGORIES = new Set(["origin", "general", "boon"]);
const SOURCES = Object.freeze({
  "frhof-2025": /^frhof-2025\/[a-z0-9-]+$/,
  "doki-v9.1": /^third-party\/doki-v9\.1\/[a-z0-9-]+$/
});
const own = (o,k) => Object.prototype.hasOwnProperty.call(o ?? {},k);
const isList = x => Array.isArray(x);
const member = (xs, x) => isList(xs) && xs.includes(x);
const isId = x => typeof x === "string" && /^[a-z0-9][a-z0-9._/-]*$/.test(x);
const object = x => x !== null && typeof x === "object" && !Array.isArray(x);
const only = (x, keys) => Object.keys(x).every(k => keys.includes(k));
const result = (ok, reason) => ({ok, reason});

function validGuard(g, depth = 0) {
  if (!object(g) || depth > 12) return false;
  if (own(g,"all") || own(g,"any")) {
    const k = own(g,"all") ? "all" : "any";
    return only(g,[k]) && isList(g[k]) && (k === "all" || g[k].length > 0)
      && g[k].every(x => validGuard(x, depth + 1));
  }
  if (own(g,"ability")) return only(g,["ability","minimum"]) && ABILITIES.has(g.ability)
    && Number.isInteger(g.minimum) && g.minimum >= 1 && g.minimum <= 30;
  if (own(g,"level_at_least")) return only(g,["level_at_least"])
    && Number.isInteger(g.level_at_least) && g.level_at_least >= 1 && g.level_at_least <= 20;
  if (own(g,"trait")) return only(g,["trait","positive"]) && isId(g.trait) && g.positive === true;
  if (own(g,"feature")) return only(g,["feature"]) && isId(g.feature);
  if (own(g,"proficiency")) {
    if (!isId(g.id)) return false;
    if (g.proficiency === "skill" || g.proficiency === "tool")
      return only(g,["proficiency","id"]);
    if (g.proficiency === "tool_kind") return only(g,["proficiency","id","minimum"])
      && Number.isInteger(g.minimum) && g.minimum >= 1;
  }
  return false;
}
function evalGuard(g,c) {
  if (own(g,"all")) return g.all.every(x => evalGuard(x,c));
  if (own(g,"any")) return g.any.some(x => evalGuard(x,c));
  if (own(g,"ability")) return Number.isFinite(c.abilities?.[g.ability]) && c.abilities[g.ability] >= g.minimum;
  if (own(g,"level_at_least")) return Number.isInteger(c.level) && c.level >= g.level_at_least;
  if (own(g,"trait")) {
    const v = c.traits?.[g.trait];
    return v === true || (Number.isFinite(v) && v > 0);
  }
  if (own(g,"feature")) return member(c.featureIds,g.feature);
  if (g.proficiency === "skill") return member(c.skillIds,g.id);
  if (g.proficiency === "tool") return member(c.toolIds,g.id);
  const list = c.proficientToolKinds?.[g.id];
  return isList(list) && new Set(list.filter(id => member(c.toolIds,id))).size >= g.minimum;
}
export function evaluateExpansionGuard(guard, context) {
  return object(context) && validGuard(guard) && evalGuard(guard,context);
}
export function checkExpansionFeatEligibility(record, context) {
  if (!object(record) || !object(context)) return result(false,"missing_context");
  const source = record.source;
  if (!own(SOURCES,source) || typeof record.id !== "string" || !SOURCES[source].test(record.id))
    return result(false,"invalid_source_id");
  if (!MODES.has(context.mode) || (source === "doki-v9.1" && context.mode !== "2024-house"))
    return result(false,"wrong_mode");
  if (context.providerAuthorized !== true || !member(context.enabledSources,source))
    return result(false,"source_unavailable");
  if (record.contentApproved !== true || record.runtimeReady !== true || record.enabled !== true)
    return result(false,"not_runtime_ready");
  if (!CATEGORIES.has(record.category) || !Number.isInteger(context.level) || context.level < 1
      || context.level > 20 || !Number.isInteger(record.minLevel) || record.minLevel < 1
      || record.minLevel > 20) return result(false,"invalid_acquisition");
  if (expansionFeatAsiBonus(record,context.mode) === null) return result(false,"invalid_purpose_or_asi");
  const minimum = Math.max(record.minLevel,record.category === "boon" ? 19 : record.category === "general" ? 4 : 1);
  if (context.level < minimum) return result(false,"level_required");
  if (context.slot === "life") {
    if (context.mode !== "2024-house" || record.category !== "general" || record.lifeSlotAllowed !== true
        || record.purpose !== "life" || record.asiBonus !== 0)
      return result(false,"life_slot_denied");
  } else if (context.slot !== record.category) return result(false,"wrong_slot");
  if (context.slotAvailable !== true) return result(false,"no_existing_slot");
  if (record.category === "origin" && !member(context.originGrantIds,record.id))
    return result(false,"origin_grant_required");
  if (!isList(context.ownedIds)) return result(false,"ownership_context_required");
  if (member(context.ownedIds,record.id)) return result(false,"already_owned");
  if (!validGuard(record.guard)) return result(false,"unsupported_guard");
  if (!evaluateExpansionGuard(record.guard,context)) return result(false,"prerequisite_required");
  return result(true,"eligible");
}
// House life feats never increase ability scores, regardless of book or slot.
export function expansionFeatAsiBonus(record, mode) {
  if (!object(record) || !MODES.has(mode) || !["life","combat"].includes(record.purpose)
      || !Number.isInteger(record.asiBonus) || record.asiBonus < 0 || record.asiBonus > 2) return null;
  return mode === "2024-house" && record.purpose === "life" ? 0 : record.asiBonus;
}
// Project existing canonical owner rows into the shared runtime contract. This is
// not an auth boundary: callers must obtain source rows and revision from a trusted
// server provider. A reviewed candidate is not a publication entitlement.
export function projectExpansionSourceCandidate(row, sourceText = null) {
  if (!object(row)) return result(false,"invalid_source_record");
  let record, display, published;
  if (row.source_scope === "doki-v9.1") {
    if (!["EXISTING_HOUSE_LIFE_SLOT_OR_NORMAL_GENERAL","EXISTING_NORMAL_GENERAL_ONLY"].includes(row.slot_policy))
      return result(false,"invalid_slot_policy");
    record={source:row.source_scope,id:row.stable_id,category:"general",minLevel:row.level_minimum_if_dm_adopts,
      purpose:row.purpose,lifeSlotAllowed:row.slot_policy==="EXISTING_HOUSE_LIFE_SLOT_OR_NORMAL_GENERAL",
      asiBonus:row.asi_bonus,asiAbilities:row.asi_choices??[],asiCap:20,guard:row.source_guard,
      contentApproved:row.dm_approved===true,runtimeReady:row.runtime_ready===true,enabled:row.enabled===true,
      choices:row.choices,grants:row.grants,resources:row.resources,eventHooks:row.eventHooks};
    display={name:row.draft_zh_title,description:row.house_variant_zh,sourceSha:row.source_english_sha256};
    published=row.publication_approved===true && row.review_ready_5r_2024?.ready_for_human_review===true;
  } else if (row.provider_candidate?.source === "frhof-2025") {
    const r=row.provider_candidate, ref=r.sourceTextRef;
    if (row.id!==r.id || r.lifeSlotAllowed!==false || !object(ref) || ref.id!==r.id ||
        !object(sourceText) || sourceText.id!==r.id || sourceText.source_sha256!==ref.sha256)
      return result(false,"source_text_identity_mismatch");
    record={...r,contentApproved:r.contentApproved===true&&row.dm_approved===true};
    display={name:sourceText.name_zh_tw,description:sourceText.rules_zh_tw,sourceSha:sourceText.source_sha256};
    published=row.publishing_approved===true && row.site_enable===true;
  } else return result(false,"invalid_source_id");
  if (!own(SOURCES,record.source) || typeof record.id!=="string" || !SOURCES[record.source].test(record.id) ||
      !CATEGORIES.has(record.category) || !validGuard(record.guard) || !isList(record.choices) ||
      !isList(record.grants) || !isList(record.resources) || !isList(record.eventHooks) ||
      !isList(record.asiAbilities) || !record.asiAbilities.every(a=>ABILITIES.has(a)) ||
      expansionFeatAsiBonus(record,"2024-house")===null || !Number.isInteger(record.minLevel) ||
      record.minLevel<1 || record.minLevel>20 || typeof display.name!=="string" || !display.name.trim() ||
      typeof display.description!=="string" || !display.description.trim() || !/^[a-f0-9]{64}$/.test(display.sourceSha??""))
    return result(false,"invalid_source_contract");
  // Never elevate a candidate to an authorized runtime record based on content approval.
  const released=published && record.contentApproved && record.runtimeReady===true && record.enabled===true;
  record={...record,runtimeReady:released,enabled:released};
  return {...result(true,"projected_source_candidate"),record,display};
}

// Conditions use PRE-selection canonical facts, never the grants of the candidate itself.
function knownFact(spec, context, historical = null) {
  if (!object(spec) || !only(spec,["kind","id"]) || !isId(spec.id)
      || !["language","spell","tool"].includes(spec.kind)) return null;
  const key = spec.kind + ":" + spec.id;
  if (historical !== null)
    return own(historical,key) && typeof historical[key] === "boolean" ? historical[key] : null;
  const ids = spec.kind === "language" ? context.languageIds
    : spec.kind === "spell" ? context.spellIds
    : context.toolIds;
  return isList(ids) ? member(ids,spec.id) : null;
}
function conditionalActive(def, context, historical = null) {
  if (own(def,"whenKnown") && own(def,"whenMissing")) return null;
  if (own(def,"whenKnown") || own(def,"whenMissing")) {
    const known = knownFact(def.whenKnown ?? def.whenMissing,context,historical);
    if (known === null) return null;
    return own(def,"whenKnown") ? known : !known;
  }
  return true;
}
export function activeExpansionFeatChoices(record, context) {
  return activeChoicesFor(record,context,null);
}
function activeChoicesFor(record, context, historical) {
  const e = checkExpansionFeatEligibility(record,context);
  if (!e.ok) return e;
  if (!isList(record.choices)) return result(false,"invalid_choices");
  const seen = new Set(), active = [];
  for (const def of record.choices) {
    if (!object(def) || !isId(def.key) || seen.has(def.key)
        || !Number.isInteger(def.count) || def.count < 1 || !isId(def.kind)
        || (own(def,"allowedIds") && (!isList(def.allowedIds) || !def.allowedIds.length || !def.allowedIds.every(isId))))
      return result(false,"invalid_choice_schema");
    seen.add(def.key);
    const applies = conditionalActive(def,context,historical);
    if (applies === null) return result(false,"choice_context_required");
    if (!applies) continue;
    if (context.mode === "2024-house" && record.purpose === "life") {
      // A legacy score choice can also determine a granted spell's casting ability.
      const usedByGrant = isList(record.grants) && record.grants.some(g=>g?.abilityChoice===def.key || g?.idChoice===def.key);
      if (!usedByGrant && (def.key === "ability_increase" || def.skipWhenHouseLifeNoAsi === true)) continue;
    }
    const pool = context.choicePools?.[def.kind];
    if (!isList(pool) || !pool.every(isId)) return result(false,"choice_context_required");
    const allowed = [...new Set(pool.filter(id => (!own(def,"allowedIds") || member(def.allowedIds,id))
      && (def.key !== "ability_increase" || member(record.asiAbilities,id))))];
    active.push({...def,allowedIds:allowed});
  }
  return {...result(true,"ready"),choices:active};
}
export function checkExpansionFeatChoices(record, selections, context) {
  return choicesFor(record,selections,context,null);
}
function choicesFor(record, selections, context, historical) {
  const a = activeChoicesFor(record,context,historical);
  if (!a.ok) return a;
  if (!object(selections)) return result(false,"invalid_choices");
  const keys = new Set();
  for (const def of a.choices) {
    keys.add(def.key);
    const chosen = own(selections,def.key) ? selections[def.key] : undefined;
    if (!isList(chosen) || chosen.length !== def.count
        || new Set(chosen).size !== chosen.length || !chosen.every(id => isId(id) && member(def.allowedIds,id)))
      return result(false,"choice_required");
  }
  if (Object.keys(selections).some(k => !keys.has(k))) return result(false,"unexpected_choice");
  return result(true,"ready");
}
// Returns a derived proposal for the existing character reducer, not a second store.
// Caller must apply source-labelled grants once, deduplicate them with canonical grants,
// and implement all event hooks before marking a production provider record ready.
export function projectExpansionFeatSelection(record, selections, context) {
  return projectSelection(record,selections,context,null);
}
function projectSelection(record, selections, context, historical, qualificationContext = context) {
  const e = choicesFor(record,selections,qualificationContext,historical);
  if (!e.ok) return e;
  const bonus = expansionFeatAsiBonus(record,context.mode);
  const a = record.asiAbilities ?? [];
  if (!isList(a) || !a.every(x => ABILITIES.has(x)) || new Set(a).size !== a.length)
    return result(false,"invalid_asi_schema");
  const chosenAbility = a.length === 1 ? a[0] : selections.ability_increase?.[0] ?? null;
  if (chosenAbility !== null && !member(a,chosenAbility)) return result(false,"invalid_asi_choice");
  let asi = null;
  if (bonus > 0) {
    const cap = record.asiCap;
    const score = context.abilities?.[chosenAbility];
    if (!chosenAbility || ![20,30].includes(cap) || (record.category !== "boon" && cap !== 20)
        || !Number.isInteger(score) || score < 1 || score > 30)
      return result(false,"asi_context_required");
    asi = {ability:chosenAbility,delta:Math.max(0,Math.min(bonus,cap-score)),cap};
  }
  if (!isList(record.grants)) return result(false,"invalid_grants");
  const grants = [];
  for (const def of record.grants) {
    if (!object(def) || !isId(def.kind)) return result(false,"invalid_grant_schema");
    const applies = conditionalActive(def,context,historical);
    if (applies === null) return result(false,"grant_context_required");
    if (!applies) continue;
    if (own(def,"minLevel")) {
      if (!Number.isInteger(def.minLevel) || def.minLevel < 1 || def.minLevel > 20)
        return result(false,"invalid_grant_schema");
      if (context.level < def.minLevel) continue;
    }
    const grant = {...def};
    let chosenIds = null;
    if (own(def,"idChoice")) {
      chosenIds = selections[def.idChoice];
      if (!isList(chosenIds) || !chosenIds.length || !chosenIds.every(isId) || own(def,"id"))
        return result(false,"grant_choice_required");
    }
    if (own(def,"abilityChoice")) {
      const ability = def.abilityChoice === "ability_increase" ? chosenAbility : selections[def.abilityChoice]?.[0];
      if (!ABILITIES.has(ability) || own(def,"ability")) return result(false,"grant_ability_required");
      grant.ability = ability;
    }
    if (own(grant,"id") && !isId(grant.id)) return result(false,"invalid_grant_schema");
    if (own(grant,"ability") && !ABILITIES.has(grant.ability)) return result(false,"invalid_grant_schema");
    for (const key of ["whenKnown","whenMissing","idChoice","abilityChoice"]) delete grant[key];
    if (chosenIds) {
      for (const id of chosenIds) grants.push({...grant,id,sourceFeatId:record.id});
    } else grants.push({...grant,sourceFeatId:record.id});
  }
  const resources = [], resourceKeys = new Set();
  if (!isList(record.resources ?? [])) return result(false,"invalid_resources");
  for (const def of record.resources ?? []) {
    if (!object(def) || !isId(def.key) || resourceKeys.has(def.key) || !isId(def.recharge)
        || (own(def,"max") === own(def,"maxFormula"))) return result(false,"invalid_resource_schema");
    resourceKeys.add(def.key);
    let max = def.max;
    if (own(def,"maxFormula")) {
      const pb = context.proficiencyBonus;
      if (!Number.isInteger(pb) || pb < 2 || pb > 6) return result(false,"resource_context_required");
      if (def.maxFormula === "proficiency_bonus") max = pb;
      else if (def.maxFormula === "floor(proficiency_bonus/2)") max = Math.floor(pb/2);
      else return result(false,"invalid_resource_formula");
    }
    if (!Number.isInteger(max) || max < 0) return result(false,"invalid_resource_max");
    // Definition only; the existing resource engine owns current usage, reset and transactions.
    resources.push({...def,max,sourceFeatId:record.id});
  }
  const eventHooks = record.eventHooks ?? [];
  if (!isList(eventHooks) || !eventHooks.every(x=>typeof x==="string" && x.length>0))
    return result(false,"invalid_event_hooks");
  return {...result(true,"projected"),sourceFeatId:record.id,asi,grants,resources,eventHooks:[...eventHooks]};
}

// A compact choice payload for the EXISTING asi/origin/boon slot. Never store derived
// bonuses, spell text, resources, or permission claims in the payload.
const REVISION = /^[a-f0-9]{64}$/;
function conditionSpecs(record) {
  if (!isList(record.choices) || !isList(record.grants)) return null;
  const out = new Map();
  for (const def of [...record.choices,...record.grants]) {
    if (!object(def)) return null;
    if (own(def,"whenKnown") && own(def,"whenMissing")) return null;
    const spec = def.whenKnown ?? def.whenMissing;
    if (spec === undefined) continue;
    if (!object(spec) || !only(spec,["kind","id"]) || !isId(spec.id)
        || !["language","spell","tool"].includes(spec.kind)) return null;
    out.set(spec.kind+":"+spec.id,spec);
  }
  return out;
}
function validSavedChoices(x) {
  return object(x) && Object.entries(x).every(([k,v])=>isId(k)&&isList(v)&&v.length>0
      &&v.every(isId)&&new Set(v).size===v.length);
}
export function encodeExpansionFeatSlot(record, selections, context) {
  if (!object(context) || typeof context.providerRevision !== "string" || !REVISION.test(context.providerRevision))
    return result(false,"provider_revision_required");
  const projection = projectExpansionFeatSelection(record,selections,context);
  if (!projection.ok) return projection;
  const specs = conditionSpecs(record);
  if (!specs || !validSavedChoices(selections)) return result(false,"invalid_slot_choices");
  const known = Object.create(null);
  for (const [key,spec] of specs) {
    const value = knownFact(spec,context);
    if (value === null) return result(false,"choice_context_required");
    known[key] = value;
  }
  const slotValue = {t:"feat",feat:record.id,expansion:{
    v:1,revision:context.providerRevision,mode:context.mode,slot:context.slot,
    acquiredLevel:context.level,choices:Object.fromEntries(Object.entries(selections).map(([k,v])=>[k,[...v]])),
    knownAtAcquisition:{...known}
  }};
  return {...result(true,"encoded"),slotValue,projection};
}
// Restore receives a VERIFIED provider row and facts derived without this slot's own
// contribution (ownedIds, scores, pools, etc). It never authenticates a provider or
// makes a missing source selectable. Caller keeps raw existing save on any failure.
export function restoreExpansionFeatSlot(slotValue, record, context) {
  const fail = reason => ({...result(false,reason),preserveSlot:true});
  if (!object(slotValue) || slotValue.t!=="feat" || !isId(slotValue.feat)
      || !object(slotValue.expansion)) return fail("invalid_expansion_slot");
  const saved=slotValue.expansion;
  if (!only(saved,["v","revision","mode","slot","acquiredLevel","choices","knownAtAcquisition"])
      || saved.v!==1 || typeof saved.revision!=="string" || !REVISION.test(saved.revision)
      || !MODES.has(saved.mode) || !["origin","general","life","boon"].includes(saved.slot)
      || !Number.isInteger(saved.acquiredLevel) || saved.acquiredLevel<1 || saved.acquiredLevel>20
      || !validSavedChoices(saved.choices) || !object(saved.knownAtAcquisition))
    return fail("invalid_expansion_slot");
  if (!object(record) || !object(context) || context.providerAuthorized!==true)
    return fail("source_unavailable");
  if (record.id!==slotValue.feat) return fail("source_identity_mismatch");
  if (context.providerRevision!==saved.revision) return fail("source_revision_mismatch");
  if (context.mode!==saved.mode || context.slot!==saved.slot) return fail("slot_mode_mismatch");
  if (!Number.isInteger(context.level) || context.level<saved.acquiredLevel)
    return fail("acquired_level_required");
  // Owner passes the historical slot acquisition facts separately from the current
  // level-dependent grants. The same slot cannot validate itself.
  const prior=context.acquisitionContext;
  if (!object(prior) || prior.level!==saved.acquiredLevel || prior.mode!==context.mode || prior.slot!==context.slot
      || prior.providerRevision!==context.providerRevision)
    return fail("acquisition_context_required");
  const e=checkExpansionFeatEligibility(record,prior);
  if (!e.ok) return fail(e.reason);
  const specs=conditionSpecs(record);
  if (!specs || Object.keys(saved.knownAtAcquisition).length!==specs.size
      || [...specs].some(([k])=>!own(saved.knownAtAcquisition,k)||typeof saved.knownAtAcquisition[k]!=="boolean"))
    return fail("invalid_acquisition_facts");
  // Reject edited branch flags when acquisition facts are available. A consumer
  // must reconstruct these from the original slot/order, not from saved grants.
  for (const [k,spec] of specs) {
    const actual=knownFact(spec,prior);
    if (actual===null || actual!==saved.knownAtAcquisition[k]) return fail("acquisition_fact_mismatch");
  }
  // Current source access must still be valid, but eligibility and choice pools
  // describe acquisition. Current level/PB/scores only project present effects.
  const qualification={...prior,providerAuthorized:context.providerAuthorized,enabledSources:context.enabledSources};
  const replay={...qualification,level:context.level,abilities:context.abilities,proficiencyBonus:context.proficiencyBonus};
  const projection=projectSelection(record,saved.choices,replay,saved.knownAtAcquisition,qualification);
  return projection.ok ? {...result(true,"restored"),projection} : fail(projection.reason);
}
