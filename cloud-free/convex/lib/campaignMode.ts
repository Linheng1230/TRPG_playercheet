import {cloudModeIdentity} from "./characterPayload";

export type CampaignMode="2014"|"2024"|"house"|"wow";

/** Existing campaigns have no mode. Preserve their existing behavior until
 * an explicit migration is designed; never infer it from a member's save. */
export function assertCampaignCharacterMode(mode:CampaignMode|undefined,campaignId:string,raw:string):void {
  if(mode===undefined)return;
  const identity=cloudModeIdentity(raw);
  const compatible=mode==="2014"?identity==="2014:core":
    mode==="2024"?identity==="2024:core":
    mode==="house"?(identity==="2024:house-v12"||identity==="2024:life-v11"||identity==="2024:legacy-house"):
    mode==="wow"?identity==="2024:wow-2026:"+campaignId:false;
  if(!compatible)throw Error("CAMPAIGN_RULES_MODE_MISMATCH");
}
