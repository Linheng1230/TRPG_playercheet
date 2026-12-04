import type { GenericQueryCtx, GenericMutationCtx } from "convex/server";
import type { DataModel, Id } from "../_generated/dataModel";
import { readWowCharacterScope, assertWowProviderBinding } from "./wowCharacterScope";

type Ctx = GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>;

/** Authorization is rechecked at save, share and GM read; never trust browser badges. */
export async function requireWowCharacterAccess(ctx: Ctx, userId: Id<"users">, raw: string,
  expectedCampaignId?: Id<"campaigns">) {
  const scope = readWowCharacterScope(raw);
  if (!scope) return null;
  if (expectedCampaignId !== undefined && String(expectedCampaignId) !== scope.campaignId)
    throw Error("WOW_CHARACTER_WRONG_CAMPAIGN");
  const campaignId = ctx.db.normalizeId("campaigns", scope.campaignId);
  if (!campaignId) throw Error("WOW_CHARACTER_CAMPAIGN_INVALID");
  const campaign = await ctx.db.get(campaignId);
  if (!campaign) throw Error("WOW_CHARACTER_CAMPAIGN_INVALID");
  if (campaign.ownerId !== userId) {
    const membership = await ctx.db.query("memberships").withIndex("by_campaign_user",
      q => q.eq("campaignId", campaignId).eq("userId", userId)).unique();
    if (!membership) throw Error("WOW_CHARACTER_NOT_MEMBER");
  }
  const row = await ctx.db.query("wowRuleManifests").withIndex("by_campaign",
    q => q.eq("campaignId", campaignId)).unique();
  assertWowProviderBinding(scope, row && {...row, campaignId:String(campaignId)});
  return scope;
}
