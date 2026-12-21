import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireUserId } from "./lib/authz";
import { characterDisplayName } from "./lib/characterPayload";
import { assertDiceRollConsistent } from "./lib/tableDice";

// Campaign table: chat, visibility-scoped dice and loot assignment.
// Visibility is enforced here, never only in the UI:
//   public = whole campaign, gm = author + campaign owner, secret = author only.
// A secret roll is therefore never sent to another member's client at all.
const visibility = v.union(v.literal("public"), v.literal("gm"), v.literal("secret"));

async function requireCampaignAccess(ctx: any, campaignId: Id<"campaigns">) {
  const uid = await requireUserId(ctx);
  const campaign = await ctx.db.get(campaignId);
  if (!campaign) throw new Error("CAMPAIGN_NOT_FOUND");
  if (campaign.ownerId === uid) return { uid, campaign, isGm: true };
  const member = await ctx.db.query("memberships")
    .withIndex("by_campaign_user", (q: any) => q.eq("campaignId", campaignId).eq("userId", uid)).unique();
  if (!member) throw new Error("NOT_MEMBER");
  return { uid, campaign, isGm: false };
}

/** Display label derived server-side; clients cannot impersonate another member. */
async function memberLabel(ctx: any, campaignId: Id<"campaigns">, userId: Id<"users">, ownerId: Id<"users">) {
  if (userId === ownerId) return "GM";
  const shares = await ctx.db.query("characterShares").withIndex("by_campaign", (q: any) => q.eq("campaignId", campaignId)).collect();
  const share = shares.find((s: any) => s.ownerId === userId);
  if (share) {
    const character = await ctx.db.get(share.characterId);
    if (character && character.ownerId === userId) return characterDisplayName(character.originalJson);
  }
  return "團員";
}

export const members = query({
  args: { campaignId: v.id("campaigns") },
  handler: async (ctx, { campaignId }) => {
    const { campaign } = await requireCampaignAccess(ctx, campaignId);
    const memberships = await ctx.db.query("memberships").withIndex("by_campaign_user", (q: any) => q.eq("campaignId", campaignId)).collect();
    const ids = [campaign.ownerId, ...memberships.map((m: any) => m.userId)];
    const rows = [];
    for (const userId of ids) {
      rows.push({ userId, label: await memberLabel(ctx, campaignId, userId, campaign.ownerId), isGm: userId === campaign.ownerId });
    }
    return rows;
  },
});

export const listMessages = query({
  args: { campaignId: v.id("campaigns") },
  handler: async (ctx, { campaignId }) => {
    const { uid, campaign } = await requireCampaignAccess(ctx, campaignId);
    // Fetch each visibility stream separately: taking the newest 200 rows
    // first and filtering afterwards would let other members' secret/gm
    // messages silently push visible history out of the window.
    const stream = (index: "by_campaign_visibility" | "by_campaign_author", build: (q: any) => any) =>
      ctx.db.query("campaignMessages").withIndex(index, build).order("desc").take(200);
    const streams = await Promise.all([
      stream("by_campaign_visibility", (q: any) => q.eq("campaignId", campaignId).eq("visibility", "public")),
      stream("by_campaign_author", (q: any) => q.eq("campaignId", campaignId).eq("authorId", uid)),
      ...(campaign.ownerId === uid
        ? [stream("by_campaign_visibility", (q: any) => q.eq("campaignId", campaignId).eq("visibility", "gm"))]
        : []),
    ]);
    const byId = new Map<string, any>();
    for (const rows of streams) for (const m of rows) byId.set(String(m._id), m);
    return [...byId.values()]
      // Defense in depth: re-apply the visibility rule even though the
      // streams above are already scoped.
      .filter((m: any) => m.visibility === "public" || m.authorId === uid
        || (m.visibility === "gm" && campaign.ownerId === uid))
      .sort((a: any, b: any) => (a.createdAt - b.createdAt)
        || ((a._creationTime ?? 0) - (b._creationTime ?? 0)))
      .slice(-200)
      .map((m: any) => ({
        id: m._id, kind: m.kind, visibility: m.visibility,
        authorId: m.authorId, authorLabel: m.authorLabel,
        text: m.text ?? "", label: m.label ?? "",
        expr: m.expr ?? "", detail: m.detail ?? "", total: m.total ?? null,
        createdAt: m.createdAt, mine: m.authorId === uid,
      }));
  },
});

export const postMessage = mutation({
  args: { campaignId: v.id("campaigns"), text: v.string(), visibility },
  handler: async (ctx, { campaignId, text, visibility: vis }) => {
    const { uid, campaign } = await requireCampaignAccess(ctx, campaignId);
    const body = text.trim();
    if (!body || body.length > 1000) throw new Error("INVALID_MESSAGE");
    return ctx.db.insert("campaignMessages", {
      campaignId, authorId: uid,
      authorLabel: await memberLabel(ctx, campaignId, uid, campaign.ownerId),
      kind: "chat", visibility: vis, text: body, createdAt: Date.now(),
    });
  },
});

export const postDice = mutation({
  args: {
    campaignId: v.id("campaigns"), visibility,
    label: v.optional(v.string()), expr: v.string(), detail: v.string(), total: v.number(),
  },
  handler: async (ctx, { campaignId, visibility: vis, label, expr, detail, total }) => {
    const { uid, campaign } = await requireCampaignAccess(ctx, campaignId);
    const roll = assertDiceRollConsistent({ expr, detail, total });
    const cleanLabel = (label ?? "").trim().slice(0, 60);
    return ctx.db.insert("campaignMessages", {
      campaignId, authorId: uid,
      authorLabel: await memberLabel(ctx, campaignId, uid, campaign.ownerId),
      kind: "dice", visibility: vis, label: cleanLabel,
      expr: roll.expr, detail: roll.detail, total: roll.total, createdAt: Date.now(),
    });
  },
});

export const listLoot = query({
  args: { campaignId: v.id("campaigns") },
  handler: async (ctx, { campaignId }) => {
    await requireCampaignAccess(ctx, campaignId);
    const rows = await ctx.db.query("campaignLoot").withIndex("by_campaign", (q: any) => q.eq("campaignId", campaignId)).collect();
    return rows.sort((a: any, b: any) => a.createdAt - b.createdAt).map((r: any) => ({
      id: r._id, name: r.name, note: r.note ?? "",
      assigneeId: r.assigneeId ?? null, assigneeLabel: r.assigneeLabel ?? "",
      createdAt: r.createdAt, assignedAt: r.assignedAt ?? null,
    }));
  },
});

export const addLoot = mutation({
  args: { campaignId: v.id("campaigns"), name: v.string(), note: v.optional(v.string()) },
  handler: async (ctx, { campaignId, name, note }) => {
    const { uid, isGm } = await requireCampaignAccess(ctx, campaignId);
    if (!isGm) throw new Error("GM_ONLY");
    const clean = name.trim();
    if (!clean || clean.length > 120) throw new Error("INVALID_LOOT");
    return ctx.db.insert("campaignLoot", {
      campaignId, name: clean, note: (note ?? "").trim().slice(0, 300),
      createdBy: uid, createdAt: Date.now(),
    });
  },
});

export const assignLoot = mutation({
  args: { campaignId: v.id("campaigns"), lootId: v.id("campaignLoot"), assigneeId: v.union(v.id("users"), v.null()) },
  handler: async (ctx, { campaignId, lootId, assigneeId }) => {
    const { campaign, isGm } = await requireCampaignAccess(ctx, campaignId);
    if (!isGm) throw new Error("GM_ONLY");
    const loot = await ctx.db.get(lootId);
    if (!loot || loot.campaignId !== campaignId) throw new Error("LOOT_NOT_FOUND");
    if (assigneeId === null) {
      await ctx.db.patch(lootId, { assigneeId: undefined, assigneeLabel: undefined, assignedAt: undefined });
      return;
    }
    if (assigneeId !== campaign.ownerId) {
      const member = await ctx.db.query("memberships")
        .withIndex("by_campaign_user", (q: any) => q.eq("campaignId", campaignId).eq("userId", assigneeId)).unique();
      if (!member) throw new Error("NOT_MEMBER");
    }
    await ctx.db.patch(lootId, {
      assigneeId,
      assigneeLabel: await memberLabel(ctx, campaignId, assigneeId, campaign.ownerId),
      assignedAt: Date.now(),
    });
  },
});

export const removeLoot = mutation({
  args: { campaignId: v.id("campaigns"), lootId: v.id("campaignLoot") },
  handler: async (ctx, { campaignId, lootId }) => {
    const { isGm } = await requireCampaignAccess(ctx, campaignId);
    if (!isGm) throw new Error("GM_ONLY");
    const loot = await ctx.db.get(lootId);
    if (!loot || loot.campaignId !== campaignId) throw new Error("LOOT_NOT_FOUND");
    await ctx.db.delete(lootId);
  },
});
