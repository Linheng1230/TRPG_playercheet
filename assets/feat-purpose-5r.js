/* PHB2024 feat NAVIGATION ONLY: the two user-facing buckets are Life / Combat.
   Life includes every feat with the existing Life, Exploration OR Social navigation tag.
   If a feat also affects combat, keep the combat secondary tag; this is not an extra feat slot.
   Source of rule truth remains ZIZI_5R_FEAT_RULES. No free feat slots, prereq changes or new third-party options.
   The official Acquisition Type (Origin/General/Fighting Style/Epic Boon) remains independent. */
window.ZIZI_FEAT_PURPOSE_5R=Object.freeze({"alert":"life","crafter":"life","healer":"life","lucky":"life","magic-initiate":"combat","musician":"life","savage-attacker":"combat","skilled":"life","tavern-brawler":"combat","tough":"combat","ability-score-improvement":"combat","actor":"life","athlete":"life","charger":"combat","chef":"life","crossbow-expert":"combat","crusher":"combat","defensive-duelist":"combat","dual-wielder":"combat","durable":"combat","elemental-adept":"combat","fey-touched":"combat","grappler":"combat","great-weapon-master":"combat","heavily-armored":"combat","heavy-armor-master":"combat","inspiring-leader":"life","keen-mind":"life","lightly-armored":"combat","mage-slayer":"combat","martial-weapon-training":"combat","medium-armor-master":"combat","moderately-armored":"combat","mounted-combatant":"combat","observant":"life","piercer":"combat","poisoner":"life","polearm-master":"combat","resilient":"combat","ritual-caster":"life","sentinel":"combat","shadow-touched":"life","sharpshooter":"combat","shield-master":"combat","skill-expert":"life","skulker":"life","slasher":"combat","speedy":"life","spell-sniper":"combat","telekinetic":"combat","telepathic":"life","war-caster":"combat","weapon-master":"combat","archery":"combat","blind-fighting":"combat","defense":"combat","dueling":"combat","great-weapon-fighting":"combat","interception":"combat","protection":"combat","thrown-weapon-fighting":"combat","two-weapon-fighting":"combat","unarmed-fighting":"combat","boon-of-combat-prowess":"combat","boon-of-dimensional-travel":"combat","boon-of-energy-resistance":"combat","boon-of-fate":"life","boon-of-fortitude":"combat","boon-of-irresistible-offense":"combat","boon-of-recovery":"combat","boon-of-skill":"life","boon-of-speed":"life","boon-of-spell-recall":"combat","boon-of-truesight":"life","boon-of-the-night-spirit":"combat"});
const FEAT_NAV_TAGS_5R=Object.freeze({"combat":["healer","lucky","inspiring-leader","poisoner","skulker","speedy","telekinetic"],"life":["healer","musician","skilled","chef","poisoner","skill-expert"],"magic":["magic-initiate","fey-touched","ritual-caster","shadow-touched","telekinetic","telepathic","elemental-adept","war-caster","spell-sniper","mage-slayer","boon-of-spell-recall","boon-of-dimensional-travel","boon-of-energy-resistance"],"exploration":["lucky","skilled","athlete","keen-mind","observant","ritual-caster","shadow-touched","skill-expert","skulker","speedy","crafter","alert","boon-of-speed","boon-of-skill","boon-of-truesight"],"social":["actor","musician","skilled","inspiring-leader","skill-expert","telepathic","lucky","boon-of-fate","boon-of-skill"]});
const FEAT_HYBRID_COMBAT_5R=Object.freeze(["healer","musician","chef","inspiring-leader","athlete","ritual-caster","telepathic"]);
function expansionFeatById5R(id){return (window.FeatExpansion2024?.catalog()||window.ZIZI_EXPANSION_FEATS_2024||[]).find(f=>f.id===id)||null;}
function featPurpose5R(id){return window.ZIZI_FEAT_PURPOSE_5R[id]||expansionFeatById5R(id)?.purpose||"unknown";}
function featPurposeMatches5R(id,filter){return filter==="all"||featPurpose5R(id)===filter;}
function featPrimaryGroup5R(id){return featPurpose5R(id);}
function featPurposeLabel5R(id){return featPurpose5R(id)==="life"?"生活專長":featPurpose5R(id)==="combat"?"戰鬥專長":"未分類（不可匯入）";}
function featSecondaryLabels5R(id){
 const labels={magic:"魔法",exploration:"探索",social:"社交"};
 return Object.entries(labels).filter(([tag])=>FEAT_NAV_TAGS_5R[tag]?.includes(id)).map(([,label])=>label);
}
/* Every approved third-party entry MUST provide a book/edition/source URL.
   Do not classify an unknown or Doki-only feat as official from a shared English name. */
function featSourceLabel5R(feat){
 const src=feat?.source_provenance;
 if(src?.source_type==="third_party"){
  if(!src.work_title||!src.version||!/^https:\/\//.test(src.source_url||""))return "第三方｜來源不完整（不可匯入）";
  return "第三方｜"+src.work_title+" "+src.version;
 }
 if(src?.source_type==="official"&&src.work_title)return "官方｜"+src.work_title+(src.version?" "+src.version:"");
 if(feat?.id&&Object.prototype.hasOwnProperty.call(window.ZIZI_FEAT_PURPOSE_5R,feat.id))
  return "官方｜《玩家手冊》2024（PHB 2024）";
 const expansion=expansionFeatById5R(feat?.id);
 if(expansion){
  if(expansion.source==="frhof-2025")return "官方擴充｜Forgotten Realms: Heroes of Faerûn (2025)";
  if(expansion.source==="arcana-unleashed")return "官方擴充｜Arcana Unleashed《奧術覺醒》";
  if(expansion.source==="wow")return "擴充｜WoW 魔獸世界";
  if(expansion.source==="au-2026"||expansion.source==="rthw-2026")return "官方擴充｜"+(expansion.sourceLabel||expansion.source);
  return "第三方｜Doki《Revised Feats for 5th Edition》v9.1（房規限定）";
 }
 return "來源未確認（不可匯入）";
}
function featPurposeOptionGroups5R(feats,renderOptions){
 return [["life","生活專長"],["combat","戰鬥專長"]].map(([key,label])=>{
  const rows=feats.filter(x=>featPrimaryGroup5R(x.id)===key);
  return rows.length?'<optgroup label="'+label+'">'+renderOptions(rows)+'</optgroup>':"";
 }).join("");
}
