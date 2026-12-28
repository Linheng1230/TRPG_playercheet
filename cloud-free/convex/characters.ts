import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUserId } from "./lib/authz";
import { characterDisplayName, characterPersistedRosterSummary, validateCharacterJson, assertCloudSaveModeUpdateAllowed } from "./lib/characterPayload";
import { readWowCharacterScope } from "./lib/wowCharacterScope";
import { requireWowCharacterAccess } from "./lib/wowCharacterAccess";

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    const rows = await ctx.db
      .query("characters")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .collect();
    // Newest first so clients can rely on updatedAt ordering for display and
    // conflict prompts. Summary only: never return originalJson here.
    // `summary` is additive (older clients ignore it): class/level let the
    // merged roster spot a same-person duplicate stored under another ID.
    rows.sort((a, b) => b.updatedAt - a.updatedAt);
    return rows.map(({ originalJson, ...metadata }) => {
      let summary: { className: string; level: number } | null = null;
      try {
        const s = characterPersistedRosterSummary(originalJson);
        summary = { className: s.className, level: s.level };
      } catch { /* a malformed legacy row must not break the whole list */ }
      return { ...metadata, displayName: characterDisplayName(originalJson), summary };
    });
  },
});

/** Read-only per-account usage for client-side Free-plan throttling warnings.
 * Storage is the sum of this account's stored character payload bytes; no
 * writes, no plan changes, no billing side effects. */
export const myUsage = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    const rows = await ctx.db
      .query("characters")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .collect();
    let totalBytes = 0;
    let latestUpdatedAt = 0;
    for (const row of rows) {
      totalBytes += new TextEncoder().encode(row.originalJson).length;
      if (row.updatedAt > latestUpdatedAt) latestUpdatedAt = row.updatedAt;
    }
    return { characterCount: rows.length, totalBytes, latestUpdatedAt };
  },
});

export const getMineForDownload = query({
  args: { id: v.id("characters") },
  handler: async (ctx, { id }) => {
    const ownerId = await requireUserId(ctx);
    const character = await ctx.db.get(id);
    if (!character || character.ownerId !== ownerId) throw new Error("FORBIDDEN");
    return character;
  },
});

export const upload = mutation({
  args: {
    originalJson: v.string(),
    expectedRevision: v.union(v.number(), v.null()),
    // Additive guard for autosave clients. Old manual clients remain compatible.
    expectedOwnerId: v.optional(v.id("users")),
  },
  handler: async (ctx, { originalJson, expectedRevision, expectedOwnerId }) => {
    const ownerId = await requireUserId(ctx);
    if (expectedOwnerId !== undefined && expectedOwnerId !== ownerId)
      throw new Error("ACCOUNT_CHANGED");
    const parsed = validateCharacterJson(originalJson);
    const wowScope = await requireWowCharacterAccess(ctx, ownerId, originalJson);
    const existing = await ctx.db
      .query("characters")
      .withIndex("by_owner_character", (q) =>
        q.eq("ownerId", ownerId).eq("characterId", parsed.characterId),
      )
      .unique();
    const now = Date.now();
    if (!existing) {
      if (expectedRevision !== null) throw new Error("REVISION_CONFLICT");
      const id = await ctx.db.insert("characters", {
        ownerId,
        originalJson,
        ...parsed,
        revision: 1,
        updatedAt: now,
      });
      return { id, revision: 1 };
    }
    if (expectedRevision !== existing.revision) throw new Error("REVISION_CONFLICT");
    const oldScope = readWowCharacterScope(existing.originalJson);
    if (oldScope && (!wowScope || oldScope.campaignId !== wowScope.campaignId)) throw new Error("WOW_CHARACTER_SCOPE_CHANGE_REQUIRES_MIGRATION");
    // Preserve the original WoW error contract, then block all other mode downgrades.
    assertCloudSaveModeUpdateAllowed(existing.originalJson,originalJson);
    const revision = existing.revision + 1;
    await ctx.db.patch(existing._id, {
      originalJson,
      saveVersion: parsed.saveVersion,
      ruleset: parsed.ruleset,
      revision,
      updatedAt: now,
    });
    return { id: existing._id, revision };
  },
});

export const remove = mutation({
  args: { id: v.id("characters"), expectedRevision: v.number() },
  handler: async (ctx, { id, expectedRevision }) => {
    const ownerId = await requireUserId(ctx);
    const character = await ctx.db.get(id);
    if (!character || character.ownerId !== ownerId) throw new Error("FORBIDDEN");
    if (character.revision !== expectedRevision) throw new Error("REVISION_CONFLICT");
    const shares = await ctx.db
      .query("characterShares")
      .filter((q) => q.eq(q.field("characterId"), id))
      .collect();
    for (const share of shares) await ctx.db.delete(share._id);
    await ctx.db.delete(id);
  },
});
