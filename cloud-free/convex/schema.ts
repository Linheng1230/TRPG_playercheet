import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    role: v.union(v.literal("user"), v.literal("admin")),
    createdAt: v.number(),
  }),
  characters: defineTable({
    ownerId: v.id("users"),
    characterId: v.string(),
    originalJson: v.string(),
    saveVersion: v.union(v.literal(9), v.literal(10)),
    ruleset: v.union(v.literal("2014"), v.literal("2024")),
    revision: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_owner_character", ["ownerId", "characterId"]),
  // Separate private link/operation ledger; no tokens or character copies.
  googleSheetLinks: defineTable({
    ownerId: v.id("users"),
    characterDocId: v.id("characters"),
    spreadsheetId: v.string(),
    templateId: v.string(),
    lastVerifiedRevision: v.number(),
    pending: v.optional(v.object({
      operationId: v.string(),
      revision: v.number(),
      phase: v.union(v.literal("reserved"), v.literal("dispatched"), v.literal("uncertain")),
      startedAt: v.number(),
    })),
  }).index("by_character", ["characterDocId"]).index("by_file", ["spreadsheetId"]),
  campaigns: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    createdAt: v.number(),
  }).index("by_owner", ["ownerId"]),
  memberships: defineTable({
    campaignId: v.id("campaigns"),
    userId: v.id("users"),
    joinedAt: v.number(),
  })
    .index("by_campaign_user", ["campaignId", "userId"])
    .index("by_user", ["userId"]),
  characterShares: defineTable({
    campaignId: v.id("campaigns"),
    characterId: v.id("characters"),
    ownerId: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_campaign", ["campaignId"])
    .index("by_character_campaign", ["characterId", "campaignId"]),
  inviteJoinAttempts: defineTable({
    userId: v.id("users"),
    windowStartedAt: v.number(),
    attempts: v.number(),
  }).index("by_user", ["userId"]),
  campaignInvites: defineTable({
    campaignId: v.id("campaigns"),
    codeHash: v.string(),
    createdBy: v.id("users"),
    createdAt: v.number(),
    expiresAt: v.number(),
    revokedAt: v.optional(v.number()),
    usedAt: v.optional(v.number()),
  })
    .index("by_hash", ["codeHash"])
    .index("by_campaign", ["campaignId"]),
});
