// Preserve the existing D&D 5R Save JSON verbatim. The canonical serializer uses { v, ruleset, id }.
export const MAX_CHARACTER_BYTES = 512 * 1024;

/** Read-only metadata projection for older cloud records with no name column. */
export function characterDisplayName(originalJson: string): string {
  try {
    const value = JSON.parse(originalJson) as {meta?: {name?: unknown};cls?: unknown};
    const options = [value.meta?.name, value.cls];
    for (const option of options) {
      if (typeof option !== "string") continue;
      const label = option.replace(/<[^>]*>/g, "").replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 80);
      if (label) return label;
    }
  } catch { /* existing metadata must remain readable if a legacy save is malformed */ }
  return "未命名冒險者";
}

export type NativeSaveVersion = 9 | 10 | 11 | 12;

export type ValidatedCharacter = {
  characterId: string;
  saveVersion: NativeSaveVersion;
  ruleset: "2014" | "2024";
};

export function validateCharacterJson(originalJson: string): ValidatedCharacter {
  if (typeof originalJson !== "string" || !originalJson.trim()) throw new Error("INVALID_JSON");
  const bytes = new TextEncoder().encode(originalJson).byteLength;
  if (bytes > MAX_CHARACTER_BYTES) throw new Error("CHARACTER_TOO_LARGE");
  let value: unknown;
  try { value = JSON.parse(originalJson); } catch { throw new Error("INVALID_JSON"); }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("INVALID_SAVE");
  const save = value as Record<string, unknown>;
  if (save.v !== 9 && save.v !== 10 && save.v !== 11 && save.v !== 12) throw new Error("UNSUPPORTED_SAVE_VERSION");
  if (save.ruleset !== "2014" && save.ruleset !== "2024") throw new Error("UNSUPPORTED_RULESET");
  if (typeof save.id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/.test(save.id)) throw new Error("INVALID_CHARACTER_ID");
  // v11 reserves the 2024-only Life Feat, v12 carries opt-in House P0.
  // Cloud stores opaque native JSON; it must never downgrade or reinterpret rule effects.
  if ((save.v === 11 || save.v === 12) && save.ruleset !== "2024") throw new Error("UNSUPPORTED_SAVE_RULESET");
  if (save.houseP0 != null && save.v !== 12) throw new Error("HOUSE_PROFILE_VERSION_MISMATCH");
  if (save.v === 12) {
    // The actual Creator rejects House P0 on WoW identities. Cloud must fail
    // closed too, even for hand-edited JSON; v9-v11 opaque saves stay readable.
    const choices = save.spChoices;
    const wowOrigin = choices != null && typeof choices === "object" && !Array.isArray(choices) &&
      Boolean((choices as Record<string, unknown>).wowOriginId);
    if (save.dlcId === "wow-2026" || Boolean(save.wowClassId) ||
        Boolean(save.wowSpecializationId) || Boolean(save.wowProvider) || wowOrigin)
      throw new Error("HOUSE_WOW_MODE_CONFLICT");
    const house = save.houseP0;
    if (!house || typeof house !== "object" || Array.isArray(house)) throw new Error("INVALID_HOUSE_PROFILE");
    const profile = house as Record<string, unknown>;
    if (typeof profile.profile !== "string" || !/^house-2024-v[0-9]+\.[0-9]+$/.test(profile.profile) ||
        !profile.hp || typeof profile.hp !== "object" || Array.isArray(profile.hp)) throw new Error("INVALID_HOUSE_PROFILE");
  }

  return { characterId: save.id, saveVersion: save.v, ruleset: save.ruleset };
}


/** Identity of a Cloud Save's rules mode. A different mode must use a new
 * character ID/copy, never mutate a stored character in place. */
export function hasLegacyHouseLifeMarker(save:Record<string,unknown>):boolean{
  const asi=save.asi&&typeof save.asi==="object"&&!Array.isArray(save.asi)?save.asi as Record<string,unknown>:{};
  return Object.values(asi).some(v=>!!v&&typeof v==="object"&&!Array.isArray(v)&&
    (v as Record<string,unknown>).houseFeatMode==="house-2024-life-no-ability-increase");
}
export function cloudModeIdentity(originalJson:string):string{
  const parsed=validateCharacterJson(originalJson);
  const save=JSON.parse(originalJson) as Record<string,unknown>;
  if(save.dlcId==="wow-2026"){
    const p=save.wowProvider&&typeof save.wowProvider==="object"&&!Array.isArray(save.wowProvider)
      ?save.wowProvider as Record<string,unknown>:{};
    return parsed.ruleset+":wow-2026:"+String(p.campaignId??"unbound");
  }
  const choices=save.spChoices&&typeof save.spChoices==="object"&&!Array.isArray(save.spChoices)
    ?save.spChoices as Record<string,unknown>:{};
  if(save.dlcId!=null||save.wowClassId!=null||save.wowSpecializationId!=null||
     save.wowProvider!=null||choices.wowOriginId!=null)
    return parsed.ruleset+":unknown-private-mode";
  if(parsed.saveVersion===12)return "2024:house-v12";
  if(parsed.saveVersion===11)return "2024:life-v11";
  // Conservatively treat a legacy save with an ASI House Life marker as House
  // even when its version was not upgraded; never silently classify it as official.
  if(parsed.ruleset==="2024"&&hasLegacyHouseLifeMarker(save))
    return "2024:legacy-house";
  if(save.method==="double-ordered"||save.houseBoonLifeNoAsi===true)
    return parsed.ruleset+":legacy-house";
  return parsed.ruleset+":core";
}
function legacyLifeNormalizationOnly(before:string,after:string):boolean{
  const old=JSON.parse(before) as Record<string,unknown>,next=JSON.parse(after) as Record<string,unknown>;
  if((old.v!==9&&old.v!==10)||next.v!==11||old.ruleset!=="2024"||!hasLegacyHouseLifeMarker(old)||
     old.method==="double-ordered"||old.houseBoonLifeNoAsi===true)return false;
  // Only a canonical version/timestamp refresh and the creator's empty
  // purchase-map normalization are permitted; arbitrary changes still require a copy.
  const normalize=(save:Record<string,unknown>)=>{
    delete save.v;delete save.ts;
    const gear=save.gear;
    if(gear&&typeof gear==="object"&&!Array.isArray(gear)){
      const g=gear as Record<string,unknown>,p=g.purchases;
      if(p&&typeof p==="object"&&!Array.isArray(p)&&Object.keys(p).length===0)delete g.purchases;
    }
    return JSON.stringify(save);
  };
  return normalize(old)===normalize(next);
}
export function assertCloudSaveModeUpdateAllowed(before:string,after:string):void{
  const oldMode=cloudModeIdentity(before),newMode=cloudModeIdentity(after);
  if(oldMode!==newMode&&!(oldMode==="2024:legacy-house"&&newMode==="2024:life-v11"&&legacyLifeNormalizationOnly(before,after)))
    throw Error("CLOUD_MODE_CHANGE_REQUIRES_COPY");
}
