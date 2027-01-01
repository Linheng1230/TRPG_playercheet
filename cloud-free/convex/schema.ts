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
    saveVersion: v.union(v.literal(9), v.literal(10), v.literal(11), v.literal(12)),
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
  // GM post-completion review of an identified player declaration at an exact
  // shared character revision. Does not grant/modify inventory or approve work in advance.
  professionReviews: defineTable({
    campaignId:v.id("campaigns"), shareId:v.id("characterShares"), characterId:v.id("characters"),
    ownerId:v.id("users"), reviewerId:v.id("users"), reviewedRevision:v.number(), receiptId:v.string(),
    recipeId:v.string(), hours:v.number(), quantity:v.literal(1), decision:v.union(v.literal("reviewed"),v.literal("needs_changes")),
    note:v.string(), reviewedAt:v.number(),
  }).index("by_share_revision",["shareId","reviewedRevision"])
    .index("by_share_receipt_revision",["shareId","receiptId","reviewedRevision"]),
  // Explicit player opt-in, exact-revision GM decision and owner-only claim.
  // Not a fixed or official recipe; the GM approves user-proposed quantities.
  professionProcessing: defineTable({
    campaignId:v.id("campaigns"),shareId:v.id("characterShares"),characterId:v.id("characters"),ownerId:v.id("users"),
    requestId:v.string(),revision:v.number(),inputQty:v.number(),outputQty:v.number(),
    inputId:v.union(v.literal("house.mat.flax-thread"),v.literal("house.mat.hardwood")),outputId:v.union(v.literal("house.mat.cloth"),v.literal("house.mat.charcoal")),
    status:v.union(v.literal("pending"),v.literal("approved"),v.literal("applied"),v.literal("reversed"),v.literal("rejected"),v.literal("withdrawn")),
    createdAt:v.number(),reviewerId:v.optional(v.id("users")),reviewedAt:v.optional(v.number()),
    appliedRevision:v.optional(v.number()),reversedRevision:v.optional(v.number()),closedAt:v.optional(v.number()),closedBy:v.optional(v.id("users")),
  }).index("by_share_request",["shareId","requestId"]).index("by_share",["shareId"]).index("by_share_status",["shareId","status"]),
  inviteJoinAttempts: defineTable({
    userId: v.id("users"),
    windowStartedAt: v.number(),
    attempts: v.number(),
  }).index("by_user", ["userId"]),
  wowRuleManifests: defineTable({
    campaignId: v.id("campaigns"),
    manifestJson: v.string(),
    contentBundleJson: v.string(),
    manifestSha: v.string(),
    contentBundleSha: v.string(),
    sourceSnapshotSha: v.string(),
    revision: v.number(),
    updatedAt: v.number(),
  }).index("by_campaign", ["campaignId"]),
  wowRenownSettings: defineTable({
    campaignId:v.id("campaigns"),manifestSha:v.string(),contentBundleSha:v.string(),enabled:v.boolean(),revision:v.number(),updatedAt:v.number(),updatedBy:v.id("users"),
  }).index("by_campaign",["campaignId"]),
  wowRenownAccounts: defineTable({
    campaignId:v.id("campaigns"),subjectKey:v.string(),manifestSha:v.string(),contentBundleSha:v.string(),originKey:v.string(),
    entries:v.array(v.object({organizationId:v.string(),score:v.number(),reached:v.array(v.number())})),revision:v.number(),updatedAt:v.number(),
  }).index("by_subject",["campaignId","subjectKey"]),
  wowRenownEvents: defineTable({
    campaignId:v.id("campaigns"),subjectKey:v.string(),manifestSha:v.string(),contentBundleSha:v.string(),eventId:v.string(),fingerprint:v.string(),revision:v.number(),
    organizationId:v.string(),operation:v.union(v.literal("baseline"),v.literal("adjust")),from:v.union(v.number(),v.null()),to:v.number(),reason:v.string(),
    firstThresholds:v.array(v.number()),settingsRevision:v.number(),automationEnabled:v.boolean(),transfer:v.union(v.null(),v.object({organizationId:v.string(),from:v.number(),to:v.number(),bonus:v.number(),thresholds:v.array(v.number())})),
    actorId:v.id("users"),createdAt:v.number(),
  }).index("by_subject",["campaignId","subjectKey"]).index("by_event",["campaignId","eventId"]),
  campaignMessages: defineTable({
    campaignId: v.id("campaigns"),
    authorId: v.id("users"),
    authorLabel: v.string(),
    kind: v.union(v.literal("chat"), v.literal("dice")),
    // public: whole campaign; gm: author + owner; secret: author only.
    visibility: v.union(v.literal("public"), v.literal("gm"), v.literal("secret")),
    text: v.optional(v.string()),
    label: v.optional(v.string()),
    expr: v.optional(v.string()),
    detail: v.optional(v.string()),
    total: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_campaign", ["campaignId"])
    // Visibility-scoped streams so other members' secret/gm rows can never
    // consume the visible-history window (see table.listMessages).
    .index("by_campaign_visibility", ["campaignId", "visibility"])
    .index("by_campaign_author", ["campaignId", "authorId"]),
  campaignLoot: defineTable({
    campaignId: v.id("campaigns"),
    name: v.string(),
    note: v.optional(v.string()),
    assigneeId: v.optional(v.id("users")),
    assigneeLabel: v.optional(v.string()),
    createdBy: v.id("users"),
    createdAt: v.number(),
    assignedAt: v.optional(v.number()),
  }).index("by_campaign", ["campaignId"]),
  campaignInvites: defineTable({
    campaignId: v.id("campaigns"),
    codeHash: v.string(),
    createdBy: v.id("users"),
    createdAt: v.number(),
    expiresAt: v.number(),
    revokedAt: v.optional(v.number()),
    // Legacy one-use marker retained for schema/backward compatibility only.
    // Current join logic deliberately ignores it; invites are reusable until expiry/revocation.
    usedAt: v.optional(v.number()),
  })
    .index("by_hash", ["codeHash"])
    .index("by_campaign", ["campaignId"]),
});
