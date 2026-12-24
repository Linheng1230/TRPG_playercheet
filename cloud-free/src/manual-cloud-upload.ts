import {assertCloudSaveModeUpdateAllowed} from "../convex/lib/characterPayload";
import {isNativeCloudSyncEligible} from "./creator-cloud-sync";

/** Manual user-initiated upload. Since the 2026-12-24 owner ruling, manual
 * upload and automated sync share one eligibility policy: every Save the
 * canonical contract accepts (v9–v12 — core, Life, House P0 and WoW alike)
 * may be stored. WoW campaign membership and provider binding are still
 * verified before the mutation (see uploadChecked in main.tsx) and again
 * server-side on every upload; this gate no longer duplicates them. */
export function isManualCloudUploadEligible(raw:string):boolean{
  return isNativeCloudSyncEligible(raw);
}

/** Never update a Cloud row across modes under one ID, even with a matching CAS revision. */
export function assertManualCloudUpdateCompatible(before:string,after:string):void{
  if(!isManualCloudUploadEligible(before)||!isManualCloudUploadEligible(after))
    throw Error("CLOUD_STORED_MODE_NOT_ELIGIBLE");
  assertCloudSaveModeUpdateAllowed(before,after);
}
