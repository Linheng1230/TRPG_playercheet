/**
 * Public-safe schema for metadata from the user's private, licensed WoW
 * item source. No names, rule prose or executable effects are shipped here.
 * This is a verifier, NOT a license check or playable provider.
 */
export const WOW_ITEM_CONTRACT_VERSION=1;
export const WOW_ITEM_SOURCE_SHA256="e1812d011554b108325a5694283ed24c89e8fa263636443ae447940da10877b9";
export const WOW_ITEM_TRANSLATION_SHA256="cf312da27cca706aadd8e282aa01e02e1e5e3fb1ee20fb478153968fe4408fc8";
const ID=/^[A-Za-z0-9_-]{8,32}$/;
const SHA=/^[a-f0-9]{64}$/;
const types=new Set(["weapon","equipment","consumable"]);
const itemKeys=new Set(["id","uuid","kind","sourceItemSha","translationDescriptionSha","nativeMetadataSha","requiresAttunement","baseItemId","fixedMagicBonus","websitePriceGp","referenceOnly","autoGrant","autoEffects","marketPurchasable"]);
const manifestKeys=new Set(["schemaVersion","dlcId","pack","sourceSnapshotSha","translationSnapshotSha","count","items"]);
const forbiddenKeys=new Set(["name","description","body","html","content","rules","ruleText","translationBody","sourceBody","effectChanges","script","effects","activities","price","marketPrice","unlicensedContent"]);
function forbidden(value){
 if(!value||typeof value!=="object")return false;
 for(const [key,v] of Object.entries(value)){
  if(forbiddenKeys.has(key)||forbidden(v))return true;
 }
 return false;
}
function keysOnly(v,set){return !!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).every(k=>set.has(k));}
function validRow(r){
 if(!keysOnly(r,itemKeys)||Object.keys(r).length!==itemKeys.size)return false;
 if(!ID.test(r.id||"")||r.uuid!=="Compendium.dnd-world-warcraft.items.Item."+r.id||
    !types.has(r.kind)||![r.sourceItemSha,r.translationDescriptionSha,r.nativeMetadataSha].every(s=>SHA.test(s||"")))return false;
 if(typeof r.requiresAttunement!=="boolean"||!(r.baseItemId===null||typeof r.baseItemId==="string"&&/^[a-z][a-z0-9-]{1,30}$/.test(r.baseItemId)))return false;
 if(r.kind==="weapon"&&!r.baseItemId)return false;
 if(!(r.fixedMagicBonus===null||(Number.isInteger(r.fixedMagicBonus)&&r.fixedMagicBonus>=0&&r.fixedMagicBonus<=3)))return false;
 return r.websitePriceGp===null&&r.referenceOnly===true&&r.autoGrant===false&&r.autoEffects===false&&r.marketPurchasable===false;
}
/**
 * Structural validation only; client metadata can NEVER authorize premium
 * distribution, grant, auto-effect application, attunement, or pricing.
 */
export function inspectWowPrivateEquipmentManifest(m){
 const blockers=[];
 if(!keysOnly(m,manifestKeys)||Object.keys(m).length!==manifestKeys.size||forbidden(m))
  return {ok:false,importable:false,playable:false,blockers:["INVALID_OR_PROSE_BEARING_METADATA"]};
 if(m.schemaVersion!==WOW_ITEM_CONTRACT_VERSION)blockers.push("VERSION");
 if(m.dlcId!=="wow-2026"||m.pack!=="dnd-world-warcraft.items")blockers.push("SOURCE_PACK");
 if(m.sourceSnapshotSha!==WOW_ITEM_SOURCE_SHA256)blockers.push("SOURCE_PIN");
 if(m.translationSnapshotSha!==WOW_ITEM_TRANSLATION_SHA256)blockers.push("TRANSLATION_PIN");
 if(m.count!==35||!Array.isArray(m.items)||m.items.length!==35)blockers.push("COUNT_35");
 const ids=new Set(),counts={weapon:0,equipment:0,consumable:0};
 if(Array.isArray(m.items)){
  for(const row of m.items){
   if(!validRow(row)){blockers.push("INVALID_ITEM_METADATA");continue;}
   if(ids.has(row.id))blockers.push("DUPLICATE_ITEM_ID");
   ids.add(row.id);counts[row.kind]++;
  }
 }
 if(counts.weapon!==11||counts.equipment!==12||counts.consumable!==12)blockers.push("KIND_COUNTS");
 return {ok:blockers.length===0,importable:false,playable:false,
  scope:"PRIVATE_METADATA_ONLY_NO_ENTITLEMENT_AUTHORITY",counts,blockers};
}
