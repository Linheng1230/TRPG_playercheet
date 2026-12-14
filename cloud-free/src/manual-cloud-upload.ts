import {validateCharacterJson,assertCloudSaveModeUpdateAllowed,hasLegacyHouseLifeMarker} from "../convex/lib/characterPayload";
import {readWowCharacterScope} from "../convex/lib/wowCharacterScope";
import {wowPrivateCanonicalPair} from "../convex/lib/wowPrivateManifest";
import {isNativeCloudSyncEligible} from "./creator-cloud-sync";

/** Manual user-initiated upload only. Automated 2014/2024 sync retains its original narrow guard.
 * The Convex server still re-verifies user identity, campaign membership, source pair and CAS.
 */
export function isManualCloudUploadEligible(raw:string):boolean{
  try{
    const parsed=validateCharacterJson(raw);
    if(isNativeCloudSyncEligible(raw))return true;
    if(parsed.ruleset!=="2024")return false;
    const save=JSON.parse(raw) as Record<string,unknown>;
    const scope=readWowCharacterScope(raw);
    if(scope){
      return parsed.saveVersion===10 &&
        !!wowPrivateCanonicalPair(scope.manifestSha,scope.contentBundleSha,scope.sourceSnapshotSha);
    }
    if(save.dlcId!=null)return false;
    if((parsed.saveVersion===9||parsed.saveVersion===10)&&hasLegacyHouseLifeMarker(save))
      return save.houseP0==null&&save.method!=="double-ordered"&&save.houseBoonLifeNoAsi!==true;
    if(parsed.saveVersion===11)
      return save.houseP0==null&&save.method!=="double-ordered";
    if(parsed.saveVersion===12)
      return save.houseP0!=null;
    return false;
  }catch{return false;}
}

/** Never update a Cloud row across modes under one ID, even with a matching CAS revision. */
export function assertManualCloudUpdateCompatible(before:string,after:string):void{
  if(!isManualCloudUploadEligible(before)||!isManualCloudUploadEligible(after))
    throw Error("CLOUD_STORED_MODE_NOT_ELIGIBLE");
  assertCloudSaveModeUpdateAllowed(before,after);
}
