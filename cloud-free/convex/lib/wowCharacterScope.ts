import {
  WOW_PRIVATE_LV1_3_MANIFEST_SHA256,
  WOW_PRIVATE_LV1_3_CONTENT_BUNDLE_SHA256,
  WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256,
  validateWowPrivateManifestJson,
  wowPrivateCanonicalPair,
} from "./wowPrivateManifest";
import { validateCharacterJson } from "./characterPayload";

export type WowCharacterScope = {
  campaignId: string;
  manifestSha: string;
  contentBundleSha: string;
  sourceSnapshotSha: string;
  revision: number;
  classId: string;
  specializationId: string | null;
  level: number;
  originId?: string;
  speciesName?: string;
  originChoice?:string;
  originConfirmed?:boolean;
  originSelections?:Record<string,string>;
};

const stable = (x: unknown): x is string =>
  typeof x === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(x);
const sha = (x: unknown): x is string => typeof x === "string" && /^[a-f0-9]{64}$/.test(x);

export function readWowCharacterScope(raw: string): WowCharacterScope | null {
  validateCharacterJson(raw);
  const s = JSON.parse(raw);
  const originId=s.spChoices?.wowOriginId,originChoice=s.spChoices?.wowOriginFactionId;
  if(s.spChoices?.wowOriginCast!==undefined&&!["int","wis","cha"].includes(s.spChoices.wowOriginCast))throw Error("WOW_ORIGIN_CAST_INVALID");
  if(originChoice!==undefined&&(originId===undefined||!stable(originChoice)))throw Error("WOW_ORIGIN_IDENTITY_INVALID");
  if(originId!==undefined&&(!stable(originId)||typeof s.sp!=="string"||!s.sp))throw Error("WOW_ORIGIN_IDENTITY_INVALID");
  if (s.dlcId !== "wow-2026") {
    if (s.wowClassId || s.wowSpecializationId || s.wowProvider || originId!==undefined)
      throw Error("WOW_CHARACTER_SCOPE_MISSING");
    return null;
  }
  const p = s.wowProvider;
  if (s.ruleset !== "2024" || !p || !stable(p.campaignId) ||
      !sha(p.manifestSha) || !sha(p.contentBundleSha) || !sha(p.sourceSnapshotSha) ||
      !Number.isSafeInteger(p.revision) || p.revision < 1 ||
      !stable(s.wowClassId) || !Number.isSafeInteger(s.level) || s.level < 1 || s.level > 20 ||
      (s.wowSpecializationId != null && (!stable(s.wowSpecializationId) || s.level < 3 || s.subConfirmed !== true)))
    throw Error("WOW_CHARACTER_SCOPE_INVALID");
  return { campaignId:p.campaignId, manifestSha:p.manifestSha, contentBundleSha:p.contentBundleSha,
    sourceSnapshotSha:p.sourceSnapshotSha, revision:p.revision, classId:s.wowClassId,
    specializationId:s.wowSpecializationId ?? null, level:s.level, ...(originId===undefined?{}:{originId,speciesName:s.sp,...(originChoice===undefined?{}:{originChoice}),originConfirmed:s.spConfirmed===true||s.speciesChoicesConfirmed===true,originSelections:Object.fromEntries(["eLine","gLine","eCast","wowOriginCast","wowLineage","wowBloodCantrip","sizeChoice","wowHighmountainAbility","wowMulgoreAbility","wowTool1","wowTool2"].filter(k=>typeof s.spChoices?.[k]==="string").map(k=>[k,s.spChoices[k]]))}) };
}

export function assertWowProviderBinding(scope: WowCharacterScope, row: {
  campaignId: string; manifestSha: string; contentBundleSha: string;
  sourceSnapshotSha: string; revision: number; manifestJson: string;
} | null | undefined): void {
  const pair=wowPrivateCanonicalPair(row?.manifestSha,row?.contentBundleSha,row?.sourceSnapshotSha);
  if (!row || !pair || row.campaignId !== scope.campaignId ||
      row.manifestSha !== scope.manifestSha || row.contentBundleSha !== scope.contentBundleSha ||
      row.sourceSnapshotSha !== scope.sourceSnapshotSha || row.revision !== scope.revision)
    throw Error("WOW_CHARACTER_PROVIDER_MISMATCH");
  // This record was hash-validated when written through wowRules.upsertForCampaign.
  const { manifest } = validateWowPrivateManifestJson(row.manifestJson,pair.recordCount);
  if(scope.originId!==undefined){
    const r=manifest.originContract?.rows?.find((x:any)=>x.id===scope.originId);
    if(pair.originCount!==21||!["CORE_EQUIVALENT_CANDIDATE","CORE_RESTRICTED_CANDIDATE","NATIVE_ADAPTER_CANDIDATE"].includes(r?.runtime)||r.save!=="LOCAL_QA"||r.coreSpeciesName!==scope.speciesName)throw Error("WOW_ORIGIN_IDENTITY_INVALID");
    if(["haranir-v1","draenei-v1"].includes(r.nativeAdapter)&&(scope.originConfirmed||scope.originSelections?.wowOriginCast!==undefined)&&!["int","wis","cha"].includes(scope.originSelections?.wowOriginCast??""))throw Error("WOW_ORIGIN_CAST_INVALID");
    if(r.id==="elf:wowsptBloodElf00"&&!r.bloodCantripChoices?.some((x:any)=>x.name===scope.originSelections?.wowBloodCantrip))throw Error("WOW_ORIGIN_CANTRIP_INVALID");
    if(r.id==="forsaken"&&(scope.originConfirmed||scope.originSelections?.sizeChoice!==undefined)&&!["中型","小型"].includes(scope.originSelections?.sizeChoice??""))throw Error("WOW_ORIGIN_SIZE_INVALID");
    {const c=scope.originSelections||{},confirmed=scope.originConfirmed;if(r.choiceContract){for(const q of r.choiceContract){const active=!q.when||Object.entries(q.when).every(([k,v])=>c[k]===v);if(active&&(confirmed||c[q.k]!==undefined)&&!q.opts.includes(c[q.k]))throw Error("WOW_ORIGIN_CHOICES_INVALID");if(!active&&c[q.k]!==undefined)throw Error("WOW_ORIGIN_CHOICES_INVALID");}if(r.id==="gnome:mechagnome"&&c.wowTool1&&c.wowTool1===c.wowTool2)throw Error("WOW_ORIGIN_CHOICES_INVALID");}}
    if(r.branchRestriction&&scope.originSelections?.[r.branchRestriction.key]!==r.branchRestriction.value)throw Error("WOW_ORIGIN_LINEAGE_INVALID");
    if(r.nativeAdapter==="elf-private-v1"&&(scope.originConfirmed||scope.originSelections?.eCast!==undefined)&&!["int","wis","cha"].includes(scope.originSelections?.eCast??""))throw Error("WOW_ORIGIN_CAST_INVALID");
    if(r.coreRestriction&&scope.originSelections?.[r.coreRestriction.key]!==r.coreRestriction.value)throw Error("WOW_ORIGIN_LINEAGE_INVALID");
    if(r.selection.mode==="lineage"){if(scope.originChoice!==undefined|| (scope.originSelections?.wowLineage===undefined?scope.originConfirmed:!r.selection.options.some((v:any)=>v.id===scope.originSelections?.wowLineage)))throw Error("WOW_ORIGIN_LINEAGE_INVALID");}
    else if(r.selection.mode==="fixed"?scope.originChoice!==undefined:scope.originChoice===undefined?scope.originConfirmed:!r.selection.options.some((v:any)=>v.id===scope.originChoice))throw Error("WOW_ORIGIN_FACTION_INVALID");
  }
  const cls = manifest.classes.find((c: any) => c.id === scope.classId);
  if (!cls || !Number.isSafeInteger(cls.minLevel) || scope.level < cls.minLevel)
    throw Error("WOW_CHARACTER_CLASS_LEVEL_INVALID");
  if (scope.specializationId !== null &&
      !manifest.specializations.some((s: any) => s.id === scope.specializationId && s.classId === scope.classId))
    throw Error("WOW_CHARACTER_SPECIALIZATION_INVALID");
}
