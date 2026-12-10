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
// Mirrors the existing House profile-wide life ASI policy; does not mutate ability scores.
export function expansionFeatAsiBonus(record, mode) {
  if (!object(record) || !MODES.has(mode) || !["life","combat"].includes(record.purpose)
      || !Number.isInteger(record.asiBonus) || record.asiBonus < 0 || record.asiBonus > 2) return null;
  return mode === "2024-house" && record.purpose === "life" ? 0 : record.asiBonus;
}
// Conditions use PRE-selection canonical facts, never the grants of the candidate itself.
function knownFact(spec, context) {
  if (!object(spec) || !only(spec,["kind","id"]) || !isId(spec.id)) return null;
  const ids = spec.kind === "language" ? context.languageIds
    : spec.kind === "spell" ? context.spellIds
    : spec.kind === "tool" ? context.toolIds : null;
  return isList(ids) ? member(ids,spec.id) : null;
}
function conditionalActive(def, context) {
  if (own(def,"whenKnown") && own(def,"whenMissing")) return null;
  if (own(def,"whenKnown") || own(def,"whenMissing")) {
    const known = knownFact(def.whenKnown ?? def.whenMissing,context);
    if (known === null) return null;
    return own(def,"whenKnown") ? known : !known;
  }
  return true;
}
export function activeExpansionFeatChoices(record, context) {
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
    const applies = conditionalActive(def,context);
    if (applies === null) return result(false,"choice_context_required");
    if (!applies || (def.skipWhenHouseLifeNoAsi === true && context.mode === "2024-house"
        && record.purpose === "life" && expansionFeatAsiBonus(record,context.mode) === 0)) continue;
    const pool = context.choicePools?.[def.kind];
    if (!isList(pool) || !pool.every(isId)) return result(false,"choice_context_required");
    const allowed = [...new Set(pool.filter(id => !own(def,"allowedIds") || member(def.allowedIds,id)))];
    active.push({...def,allowedIds:allowed});
  }
  return {...result(true,"ready"),choices:active};
}
export function checkExpansionFeatChoices(record, selections, context) {
  const a = activeExpansionFeatChoices(record,context);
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
  const e = checkExpansionFeatChoices(record,selections,context);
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
    const applies = conditionalActive(def,context);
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
