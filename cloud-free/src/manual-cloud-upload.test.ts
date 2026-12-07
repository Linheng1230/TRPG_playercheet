import {describe,it,expect} from "vitest";
import {isManualCloudUploadEligible,assertManualCloudUpdateCompatible} from "./manual-cloud-upload";
import {isNativeCloudSyncEligible} from "./creator-cloud-sync";
import {
  WOW_PRIVATE_ORIGIN21_RENOWN_NEUTRAL21_MANIFEST_SHA256 as manifestSha,
  WOW_PRIVATE_ORIGIN21_RENOWN_NEUTRAL21_CONTENT_BUNDLE_SHA256 as contentBundleSha,
  WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256 as sourceSnapshotSha,
} from "../convex/lib/wowPrivateManifest";

const character=(v:number,ruleset:"2014"|"2024"="2024")=>({
  v,ruleset,id:"cManualCloudQa123",level:3,meta:{name:"Synthetic"}});
const core=()=>JSON.stringify(character(10));
const life=()=>JSON.stringify({...character(11),houseBoonLifeNoAsi:true});
const house=(lv=3)=>JSON.stringify({...character(12),level:lv,method:"double-ordered",
  houseP0:{profile:"house-2024-v0.48",hp:{"2":{roll:5}}}});
const wow=(campaignId="qaCampaignABC")=>JSON.stringify({
  ...character(10),dlcId:"wow-2026",wowClassId:"monk",
  wowSpecializationId:"monk.brewmaster",subConfirmed:true,
  wowProvider:{campaignId,manifestSha,contentBundleSha,sourceSnapshotSha,revision:1},
});
describe("explicit manual Cloud upload after authorized backend release",()=>{
  it("preserves existing narrowly scoped auto-sync for original 2014 and 2024",()=>{
    expect(isManualCloudUploadEligible(core())).toBe(true);
    expect(isManualCloudUploadEligible(JSON.stringify(character(9,"2014")))).toBe(true);
    expect(isNativeCloudSyncEligible(core())).toBe(true);
  });
  it("accepts Life v11 and House v12 only for explicit manual upload, never auto-sync",()=>{
    expect(isManualCloudUploadEligible(life())).toBe(true);
    expect(isManualCloudUploadEligible(house())).toBe(true);
    expect(isNativeCloudSyncEligible(life())).toBe(false);
    expect(isNativeCloudSyncEligible(house())).toBe(false);
  });
  it("accepts pinned Level3 WoW only in manual flow; entitlement remains server-owned",()=>{
    expect(isManualCloudUploadEligible(wow())).toBe(true);
    expect(isNativeCloudSyncEligible(wow())).toBe(false);
    expect(isManualCloudUploadEligible(JSON.stringify({...JSON.parse(wow()),wowProvider:{...JSON.parse(wow()).wowProvider,manifestSha:"a".repeat(64)}}))).toBe(false);
    expect(isManualCloudUploadEligible(JSON.stringify({...JSON.parse(wow()),wowProvider:null}))).toBe(false);
  });
  it("rejects future, mixed, malformed, unknown private DLC and incorrect 2014 modes",()=>{
    expect(isManualCloudUploadEligible(JSON.stringify(character(13)))).toBe(false);
    expect(isManualCloudUploadEligible(JSON.stringify(character(11,"2014")))).toBe(false);
    expect(isManualCloudUploadEligible(JSON.stringify({...JSON.parse(house()),dlcId:"wow-2026"}))).toBe(false);
    expect(isManualCloudUploadEligible(JSON.stringify({...character(10),dlcId:"unknown"}))).toBe(false);
    expect(isManualCloudUploadEligible(JSON.stringify({...character(10),method:"double-ordered"}))).toBe(false);
    expect(isManualCloudUploadEligible("{")).toBe(false);
  });
  it("updates the same House or pinned WoW campaign only, never downgrades mode",()=>{
    expect(()=>assertManualCloudUpdateCompatible(house(),house(4))).not.toThrow();
    expect(()=>assertManualCloudUpdateCompatible(wow(),wow())).not.toThrow();
    expect(()=>assertManualCloudUpdateCompatible(core(),house())).toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
    expect(()=>assertManualCloudUpdateCompatible(house(),core())).toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
    expect(()=>assertManualCloudUpdateCompatible(core(),life())).toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
    expect(()=>assertManualCloudUpdateCompatible(life(),house())).toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
    expect(()=>assertManualCloudUpdateCompatible(wow(),wow("qaOtherCampaign"))).toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
  });
});
