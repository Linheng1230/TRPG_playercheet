/* Navigation metadata only; canonical feat rules unchanged. */
window.ZIZI_FEAT_PURPOSE_5R=Object.freeze({"crafter":"life","healer":"mixed","lucky":"mixed","magic-initiate":"mixed","musician":"mixed","skilled":"mixed","actor":"mixed","athlete":"mixed","chef":"mixed","fey-touched":"mixed","inspiring-leader":"mixed","keen-mind":"mixed","observant":"mixed","poisoner":"mixed","ritual-caster":"mixed","shadow-touched":"mixed","skill-expert":"mixed","skulker":"mixed","speedy":"mixed","telekinetic":"mixed","telepathic":"mixed","ability-score-improvement":"growth","boon-of-combat-prowess":"other","boon-of-dimensional-travel":"other","boon-of-energy-resistance":"other","boon-of-fate":"other","boon-of-fortitude":"other","boon-of-irresistible-offense":"other","boon-of-recovery":"other","boon-of-skill":"other","boon-of-speed":"other","boon-of-spell-recall":"other","boon-of-truesight":"other","boon-of-the-night-spirit":"other","alert":"combat","savage-attacker":"combat","tavern-brawler":"combat","tough":"combat","charger":"combat","crossbow-expert":"combat","crusher":"combat","defensive-duelist":"combat","dual-wielder":"combat","durable":"combat","elemental-adept":"combat","grappler":"combat","great-weapon-master":"combat","heavily-armored":"combat","heavy-armor-master":"combat","lightly-armored":"combat","mage-slayer":"combat","martial-weapon-training":"combat","medium-armor-master":"combat","moderately-armored":"combat","mounted-combatant":"combat","piercer":"combat","polearm-master":"combat","resilient":"combat","sentinel":"combat","sharpshooter":"combat","shield-master":"combat","slasher":"combat","spell-sniper":"combat","war-caster":"combat","weapon-master":"combat","archery":"combat","blind-fighting":"combat","defense":"combat","dueling":"combat","great-weapon-fighting":"combat","interception":"combat","protection":"combat","thrown-weapon-fighting":"combat","two-weapon-fighting":"combat","unarmed-fighting":"combat"});

function featPurpose5R(id){return window.ZIZI_FEAT_PURPOSE_5R[id]||"other";}
/* Multi-tag navigation only. Each feat retains its canonical 2024 eligibility and storage. */
const FEAT_NAV_TAGS_5R=Object.freeze({"combat":["healer","lucky","inspiring-leader","poisoner","skulker","speedy","telekinetic"],"life":["healer","musician","skilled","chef","poisoner","skill-expert"],"magic":["magic-initiate","fey-touched","ritual-caster","shadow-touched","telekinetic","telepathic","elemental-adept","war-caster","spell-sniper","mage-slayer","boon-of-spell-recall","boon-of-dimensional-travel","boon-of-energy-resistance"],"exploration":["lucky","skilled","athlete","keen-mind","observant","ritual-caster","shadow-touched","skill-expert","skulker","speedy","crafter","alert","boon-of-speed","boon-of-skill","boon-of-truesight"],"social":["actor","musician","skilled","inspiring-leader","skill-expert","telepathic","lucky","boon-of-fate","boon-of-skill"]});
const FEAT_NAV_PRIMARY_5R=Object.freeze({"healer":"life","lucky":"combat","magic-initiate":"magic","musician":"social","skilled":"exploration","actor":"social","athlete":"exploration","chef":"life","fey-touched":"magic","inspiring-leader":"social","keen-mind":"exploration","observant":"exploration","poisoner":"combat","ritual-caster":"magic","shadow-touched":"magic","skill-expert":"exploration","skulker":"exploration","speedy":"exploration","telekinetic":"magic","telepathic":"social"});
function featPurposeMatches5R(id,filter){
 if(filter==="all")return true;
 const base=featPurpose5R(id);
 return base===filter||(base==="combat"&&filter==="combat")||
  (FEAT_NAV_TAGS_5R[filter]?.includes(id)??false);
}
function featPrimaryGroup5R(id){
 const base=featPurpose5R(id);
 if(FEAT_NAV_PRIMARY_5R[id])return FEAT_NAV_PRIMARY_5R[id];
 if(base==="combat"&&FEAT_NAV_TAGS_5R.magic.includes(id))return "magic";
 return base;
}
function featPurposeLabel5R(id){return {"combat":"\u6230\u9b25","life":"\u751f\u6d3b","magic":"\u9b54\u6cd5","exploration":"\u63a2\u7d22","social":"\u793e\u4ea4","growth":"\u6210\u9577","other":"\u5176\u4ed6"}[featPrimaryGroup5R(id)]||"Other";}
function featPurposeOptionGroups5R(feats,renderOptions){
 return [["combat","\u6230\u9b25"],["magic","\u9b54\u6cd5"],["life","\u751f\u6d3b"],["exploration","\u63a2\u7d22"],["social","\u793e\u4ea4"],["growth","\u5c6c\u6027\u6210\u9577"],["other","\u5176\u4ed6"]]
 .map(([key,label])=>{
  const rows=feats.filter(x=>featPrimaryGroup5R(x.id)===key);
  return rows.length?'<optgroup label="'+label+'">'+renderOptions(rows)+'</optgroup>':"";
 }).join("");
}
