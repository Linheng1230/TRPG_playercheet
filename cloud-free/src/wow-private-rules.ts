export const WOW_PRIVATE_RULE_STAGE_KEY = "zizi.wow.private-rules.v1";
import { validateWowOriginCatalogue, wowPrivateCanonicalPair, sha256Text, WOW_PRIVATE_LV1_3_MANIFEST_SHA256, WOW_PRIVATE_LV1_3_CONTENT_BUNDLE_SHA256, WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256 } from "../convex/lib/wowPrivateManifest";
export { WOW_PRIVATE_LV1_3_MANIFEST_SHA256, WOW_PRIVATE_LV1_3_CONTENT_BUNDLE_SHA256, WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256 };

export type WowPrivateRuleProviderRow = {
  manifestJson: string;
  contentBundleJson: string;
  manifestSha: string;
  contentBundleSha: string;
  sourceSnapshotSha: string;
  revision: number;
  updatedAt: number;
};

function parse(raw:string, code:string) {
  try { return JSON.parse(raw); } catch { throw new Error(code); }
}
function verifyPair(manifest:any,bundle:any,pair:NonNullable<ReturnType<typeof wowPrivateCanonicalPair>>) {
  if (manifest?.schemaVersion !== 1 || manifest?.dlcId !== "wow-2026" ||
      manifest?.sourceSnapshotSha !== WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256 ||
      !Array.isArray(manifest?.classes) || manifest.classes.length !== 13 ||
      !Array.isArray(manifest?.specializations) || manifest.specializations.length !== 40 ||
      !Array.isArray(manifest?.progressionRows) || manifest.progressionRows.length !== 120 ||
      !manifest?.records || Object.keys(manifest.records).length !== pair.recordCount)
    throw new Error("WOW_PRIVATE_RULE_CONTRACT_MISMATCH");
  if (bundle?.schemaVersion !== 1 || bundle?.dlcId !== "wow-2026" ||
      bundle?.scope !== "P0_PRIVATE_LV1_3_CONTENT" ||
      bundle?.manifestSha !== pair.manifestSha ||
      bundle?.sourceSnapshotSha !== WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256 ||
      bundle?.recordCount !== pair.recordCount || !bundle?.records ||
      Object.keys(bundle.records).length !== pair.recordCount)
    throw new Error("WOW_PRIVATE_CONTENT_CONTRACT_MISMATCH");
  for(const [id,proof] of Object.entries(manifest.records as Record<string,any>)){
    const row=bundle.records[id];
    if(!row || row.id!==id || row.pack!==proof.pack ||
       row.sourceSha!==proof.sourceSha || row.translationSha!==proof.translationSha ||
       typeof row.name!=="string" || !row.name.trim() ||
       typeof row.description!=="string" || !row.description.trim())
      throw new Error("WOW_PRIVATE_CONTENT_RECORD_MISMATCH");
  }
}

export async function verifyWowPrivateRuleProvider(row: WowPrivateRuleProviderRow) {
  const pair=wowPrivateCanonicalPair(row?.manifestSha,row?.contentBundleSha,row?.sourceSnapshotSha);
  if (!row || !pair || typeof row.manifestJson !== "string" ||
      typeof row.contentBundleJson !== "string" ||
      row.sourceSnapshotSha !== WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256 ||
      !Number.isInteger(row.revision) || row.revision < 1)
    throw new Error("WOW_PRIVATE_RULE_SOURCE_MISMATCH");
  const [manifestSha,contentBundleSha]=await Promise.all([
    sha256Text(row.manifestJson),sha256Text(row.contentBundleJson),
  ]);
  if (manifestSha !== pair.manifestSha)
    throw new Error("WOW_PRIVATE_RULE_MANIFEST_MISMATCH");
  if (contentBundleSha !== pair.contentBundleSha)
    throw new Error("WOW_PRIVATE_RULE_CONTENT_MISMATCH");
  const manifest=parse(row.manifestJson,"WOW_PRIVATE_RULE_INVALID_JSON");
  const contentBundle=parse(row.contentBundleJson,"WOW_PRIVATE_CONTENT_INVALID_JSON");
  verifyPair(manifest,contentBundle,pair);
  if(!validateWowOriginCatalogue(manifest,contentBundle,pair.originCount??0,pair.originCoreCount??2,pair.originNativeCount??0,pair.originRenownReference??false))throw new Error("ORIGIN_CATALOGUE_CONTRACT_MISMATCH");
  return { manifest, contentBundle, manifestSha, contentBundleSha };
}

export async function stageWowPrivateRulesForCreator(
  storage: Storage,
  campaignId: string,
  row: WowPrivateRuleProviderRow,
) {
  if (!storage || !campaignId) throw new Error("WOW_PRIVATE_RULE_STAGE_INVALID");
  const { manifestSha,contentBundleSha } = await verifyWowPrivateRuleProvider(row);
  storage.setItem(WOW_PRIVATE_RULE_STAGE_KEY, JSON.stringify({
    v: 1,
    campaignId,
    manifestJson: row.manifestJson,
    contentBundleJson: row.contentBundleJson,
    manifestSha,
    contentBundleSha,
    sourceSnapshotSha: row.sourceSnapshotSha,
    revision: row.revision,
    stagedAt: Date.now(),
  }));
  return { manifestSha, contentBundleSha, revision: row.revision };
}
