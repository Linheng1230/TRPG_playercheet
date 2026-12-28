/* Expansion cantrip tooltip metadata (SCAG): merge structural facts for the
   four SCAG cantrips into CANTRIP_TOOLTIP_META_2024 after the pinned PHB2024
   projection loads and before cantrip-tooltip-2024.js reads it. The pinned
   file is generated from the PHB snapshot and stays untouched; expansion
   entries only fill English names that are not already present.
   Material/save/range facts follow the TCE reprint (the text the catalog
   ships): both blade cantrips need a melee weapon worth at least 1 SP,
   Lightning Lure forces a Strength save, Sword Burst a Dexterity save, and
   all four are Self range. */
(function () {
  "use strict";
  var base = globalThis.CANTRIP_TOOLTIP_META_2024;
  if (!base) return;
  var extra = {
    "booming blade": { material: "一把近戰武器，價值至少 1 銀幣", save: [], range: { type: "point", distance: { type: "self" } } },
    "green-flame blade": { material: "一把近戰武器，價值至少 1 銀幣", save: [], range: { type: "point", distance: { type: "self" } } },
    "lightning lure": { material: null, save: ["strength"], range: { type: "point", distance: { type: "self" } } },
    "sword burst": { material: null, save: ["dexterity"], range: { type: "point", distance: { type: "self" } } },
  };
  var merged = {};
  for (var key of Object.keys(base)) merged[key] = base[key];
  for (var name of Object.keys(extra)) {
    if (!merged[name]) merged[name] = extra[name];
  }
  globalThis.CANTRIP_TOOLTIP_META_2024 = Object.freeze(merged);
})();
