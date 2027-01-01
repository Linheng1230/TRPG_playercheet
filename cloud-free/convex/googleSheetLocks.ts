import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireUserId } from "./lib/authz";

// Only trusted backend actions may call these operations. No public unlock,
// lease expiration, reset or client-declared verification. No Google token storage.
const id = (s: string) => /^[A-Za-z0-9_-]{1,128}$/.test(s);
const revision = (n: number) => Number.isSafeInteger(n) && n >= 1;
// Stable, bounded, opaque keys for the Google appProperties/hidden sheet.
// Never expose raw auth session identifiers or accept client-provided identity.
async function identityFor(ownerId: Id<"users">, characterDocId: Id<"characters">) {
  const digest = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,"0")).join("");
  return {accountKey:await digest("dnd5r-account-v1:"+ownerId),characterId:await digest("dnd5r-character-v1:"+characterDocId)};
}
const operationArgs = {
  characterDocId: v.id("characters"),
  spreadsheetId: v.string(),
  operationId: v.string(),
  expectedRevision: v.number(),
};
type Operation = { characterDocId: Id<"characters">; spreadsheetId: string; operationId: string; expectedRevision: number };
async function character(ctx: QueryCtx | MutationCtx, characterDocId: Id<"characters">) {
  const ownerId = await requireUserId(ctx);
  const c = await ctx.db.get(characterDocId);
  if (!c || c.ownerId !== ownerId) throw Error("FORBIDDEN");
  return { ownerId, c };
}
async function held(ctx: QueryCtx | MutationCtx, args: Operation) {
  const { ownerId, c } = await character(ctx, args.characterDocId);
  const l = await ctx.db.query("googleSheetLinks").withIndex("by_character", q => q.eq("characterDocId", args.characterDocId)).unique();
  if (!l || l.ownerId !== ownerId || l.spreadsheetId !== args.spreadsheetId ||
      l.pending?.operationId !== args.operationId || l.pending.revision !== args.expectedRevision)
    throw Error("SHEET_LOCK_LOST");
  return { l, c, ownerId };
}

export const getSource = internalQuery({
  args: {characterDocId: v.id("characters"), expectedRevision: v.number(), originalJson: v.string()},
  handler: async (ctx, args) => {
    const {ownerId,c}=await character(ctx,args.characterDocId);
    if (!revision(args.expectedRevision) || c.revision !== args.expectedRevision || c.originalJson !== args.originalJson) throw Error("REVISION_CONFLICT");
    return {identity:await identityFor(ownerId,c._id),revision:c.revision};
  },
});

// Caller must have actually verified Google file owner + appProperties + hidden
// schema/identity before acquiring a NEW binding. This module alone does not
// grant Google access or provision a file. Creating copies is a separate gate.
export const begin = internalMutation({
  args: { ...operationArgs, templateId: v.string(), originalJson: v.string() },
  handler: async (ctx, args) => {
    if (!id(args.spreadsheetId) || !id(args.templateId) || args.spreadsheetId === args.templateId ||
        !/^[A-Za-z0-9_-]{16,128}$/.test(args.operationId) || !revision(args.expectedRevision))
      throw Error("INVALID_SHEET_OPERATION");
    const { ownerId, c } = await character(ctx, args.characterDocId);
    if (c.revision !== args.expectedRevision || c.originalJson !== args.originalJson) throw Error("REVISION_CONFLICT");
    const l = await ctx.db.query("googleSheetLinks").withIndex("by_character", q => q.eq("characterDocId", args.characterDocId)).unique();
    const sameFile = await ctx.db.query("googleSheetLinks").withIndex("by_file", q => q.eq("spreadsheetId", args.spreadsheetId)).unique();
    if (sameFile && sameFile.characterDocId !== args.characterDocId) throw Error("SHEET_ALREADY_BOUND");
    if (l && (l.ownerId !== ownerId || l.spreadsheetId !== args.spreadsheetId || l.templateId !== args.templateId)) throw Error("SHEET_BINDING_CONFLICT");
    // Even same operation ID cannot re-enter and dispatch twice.
    if (l?.pending) throw Error(l.pending.phase === "uncertain" ? "SHEET_OUTCOME_UNCERTAIN" : "SHEET_SYNC_BUSY");
    if (l && args.expectedRevision < l.lastVerifiedRevision) throw Error("STALE_REVISION");
    const pending = { operationId: args.operationId, revision: args.expectedRevision, phase: "reserved" as const, startedAt: Date.now() };
    if (l) await ctx.db.patch(l._id, { pending });
    else await ctx.db.insert("googleSheetLinks", { ownerId, characterDocId: c._id, spreadsheetId: args.spreadsheetId, templateId: args.templateId, lastVerifiedRevision: 0, pending });
    return { identity: await identityFor(ownerId,c._id), fileId: args.spreadsheetId, revision: c.revision };
  },
});
export const assertHeld = internalQuery({
  args: operationArgs,
  handler: async (ctx, args) => {
    const { l, c } = await held(ctx, args);
    if (l.pending!.phase === "uncertain") throw Error("SHEET_OUTCOME_UNCERTAIN");
    return { currentRevision: c.revision, phase: l.pending!.phase };
  },
});
// Last transactional check immediately before the only external dispatch.
// A concurrent cloud save may still occur after this check. The persistent lock
// prevents a newer external write until this operation has been verified.
export const markDispatched = internalMutation({
  args: operationArgs,
  handler: async (ctx, args) => {
    const { l, c } = await held(ctx, args);
    if (l.pending!.phase !== "reserved") throw Error("SHEET_ALREADY_DISPATCHED");
    if (c.revision !== args.expectedRevision) throw Error("REVISION_CONFLICT");
    await ctx.db.patch(l._id, { pending: { ...l.pending!, phase: "dispatched" } });
  },
});
export const finish = internalMutation({
  args: { ...operationArgs, outcome: v.union(v.literal("verified"), v.literal("not_sent"), v.literal("uncertain")) },
  handler: async (ctx, args) => {
    const { l, c } = await held(ctx, args);
    if (args.outcome === "not_sent" && l.pending!.phase !== "reserved") throw Error("SHEET_OUTCOME_UNCERTAIN");
    if (l.pending!.phase === "uncertain") throw Error("SHEET_OUTCOME_UNCERTAIN");
    if (args.outcome === "uncertain") {
      await ctx.db.patch(l._id, { pending: { ...l.pending!, phase: "uncertain" } });
      return { pending: true, verifiedRevision: l.lastVerifiedRevision, currentRevision: c.revision };
    }
    const lastVerifiedRevision = args.outcome === "verified" ? Math.max(l.lastVerifiedRevision, args.expectedRevision) : l.lastVerifiedRevision;
    await ctx.db.patch(l._id, { pending: undefined, lastVerifiedRevision });
    return { pending: false, verifiedRevision: lastVerifiedRevision, currentRevision: c.revision };
  },
});
