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
export function checkExpansionFeatChoices(record, selections, context) {
  const e = checkExpansionFeatEligibility(record, context);
  if (!e.ok) return e;
  const defs = record.choices;
  if (!isList(defs) || !object(selections)) return result(false,"invalid_choices");
  const keys = new Set();
  for (const def of defs) {
    if (!object(def) || !isId(def.key) || keys.has(def.key)
        || !Number.isInteger(def.count) || def.count < 1
        || !isId(def.kind)) return result(false,"invalid_choice_schema");
    keys.add(def.key);
    const allowed = context.choicePools?.[def.kind];
    const chosen = selections[def.key];
    if (!isList(chosen) || chosen.length !== def.count || !isList(allowed)
        || new Set(chosen).size !== chosen.length || !chosen.every(id => isId(id) && member(allowed,id)))
      return result(false,"choice_required");
  }
  if (Object.keys(selections).some(k => !keys.has(k))) return result(false,"unexpected_choice");
  return result(true,"ready");
}
