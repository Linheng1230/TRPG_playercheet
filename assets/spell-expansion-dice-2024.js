/* Expansion spell dice (AU / Faerûn / SCAG): merge the catalog's dice table into
   SharedSpellDiceData5R after the pinned PHB dice data loads. The pinned
   data file is generated from PHB sources and stays untouched; expansion
   entries only fill English names that are not already present. Only
   damage/heal dice are represented — temporary HP and damage-reduction
   amounts stay in the spell text (same policy as Armor of Agathys). */
(function () {
  "use strict";
  var data = globalThis.SharedSpellDiceData5R;
  var dice = globalThis.SPELL_EXPANSION_2024?.dice;
  if (!data || !dice) return;
  var table = data["2024"] || (data["2024"] = {});
  for (var en of Object.keys(dice)) {
    if (!table[en]) table[en] = dice[en];
  }
})();
