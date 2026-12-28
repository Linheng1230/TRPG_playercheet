import { describe, expect, it } from "vitest";
import {
  forceOverwriteCloudFromLocal, resumeNativeCloudSave, saveAbilitiesReadyForUpload,
  syncNativeSave, type CloudApi, type CloudRecord,
} from "./creator-cloud-sync";
import {
  characterStorageKey, importCloudSaveToLocal, readLocalRaw, type RosterStorage,
} from "./local-roster";

/* Upload guard (2026-12-27 incident): a Save with a class but without finally
 * confirmed abilities must never be silently uploaded. These fixtures use the
 * real serialized Save shape (cls/base/abilitiesConfirmed). */
const id = "cAttrGuardQA";
const owner = "ownerA";
const fullBase = { str: 15, dex: 13, con: 14, int: 10, wis: 12, cha: 8 };
const save = (over: Record<string, unknown> = {}) => JSON.stringify({
  v: 10, ruleset: "2024", id, level: 5, ts: 1,
  meta: { name: "屬性守衛測試" }, cls: "德魯伊",
  base: { ...fullBase }, abilitiesConfirmed: true, ...over,
});
const unconfirmed = () => save({ abilitiesConfirmed: false, level: 6 });
const flagMissing = () => { const s = JSON.parse(save()) as Record<string, unknown>; delete s.abilitiesConfirmed; return JSON.stringify(s); };
const valueMissing = () => save({ base: { ...fullBase, wis: null } });
const noClassDraft = () => JSON.stringify({ v: 10, ruleset: "2024", id, level: 1, ts: 1, meta: { name: "未選職業草稿" }, play: { hp: 5 } });

function storage(seed?: string): RosterStorage {
  const m = new Map<string, string>();
  const s: RosterStorage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
    removeItem: (k: string) => { m.delete(k); },
  };
  if (seed) importCloudSaveToLocal(s, seed);
  return s;
}
function backend(seedRow?: CloudRecord) {
  let row: CloudRecord | null = seedRow ?? null;
  const api: CloudApi = {
    list: async () => row ? [{ _id: row._id, characterId: row.characterId, revision: row.revision }] : [],
    read: async () => { if (!row) throw Error("MISSING"); return { ...row }; },
    upload: async (args) => {
      if (args.expectedOwnerId !== owner) throw Error("ACCOUNT_CHANGED");
      if ((row?.revision ?? null) !== args.expectedRevision) throw Error("REVISION_CONFLICT");
      row = { _id: "cloudRow", ownerId: owner, characterId: id, originalJson: args.originalJson, revision: (row?.revision ?? 0) + 1 };
      return { id: row._id, revision: row.revision };
    },
    remove: async (_id: string, expectedRevision: number) => {
      if (!row || row._id !== _id || row.revision !== expectedRevision) throw Error("REVISION_CONFLICT");
      row = null;
    },
  };
  return { api, get row() { return row; } };
}
const current = () => true;

describe("saveAbilitiesReadyForUpload predicate", () => {
  it("accepts a class Save with all six values and the confirmation flag", () => {
    expect(saveAbilitiesReadyForUpload(save())).toBe(true);
  });
  it("rejects an unconfirmed flag, a missing flag, a missing value and a missing base block", () => {
    expect(saveAbilitiesReadyForUpload(unconfirmed())).toBe(false);
    expect(saveAbilitiesReadyForUpload(flagMissing())).toBe(false);
    expect(saveAbilitiesReadyForUpload(valueMissing())).toBe(false);
    expect(saveAbilitiesReadyForUpload(save({ base: null }))).toBe(false);
    expect(saveAbilitiesReadyForUpload("not json")).toBe(false);
  });
  it("keeps class-less drafts uploadable (no ability block exists to confirm)", () => {
    expect(saveAbilitiesReadyForUpload(noClassDraft())).toBe(true);
  });
});

describe("upload guard on the native sync path", () => {
  it("uploads a confirmed Save and later confirmed updates normally", async () => {
    const a = storage(save()), server = backend();
    expect((await syncNativeSave(a, server.api, owner, id, current)).revision).toBe(1);
    a.setItem(characterStorageKey(id), save({ level: 6 }));
    expect((await syncNativeSave(a, server.api, owner, id, current)).revision).toBe(2);
    expect(server.row?.originalJson).toBe(save({ level: 6 }));
  });
  it("blocks a first upload whose abilities were never confirmed; cloud stays empty, local bytes untouched", async () => {
    const a = storage(unconfirmed()), server = backend();
    await expect(syncNativeSave(a, server.api, owner, id, current)).rejects.toThrow("ABILITIES_NOT_CONFIRMED");
    expect(server.row).toBeNull();
    expect(readLocalRaw(a, id)).toBe(unconfirmed());
  });
  it("blocks an update that would replace a good cloud copy with an unconfirmed Save", async () => {
    const a = storage(save()), server = backend();
    await syncNativeSave(a, server.api, owner, id, current);
    a.setItem(characterStorageKey(id), unconfirmed());
    await expect(syncNativeSave(a, server.api, owner, id, current)).rejects.toThrow("ABILITIES_NOT_CONFIRMED");
    expect(server.row?.revision).toBe(1);
    expect(server.row?.originalJson).toBe(save());
  });
  it("blocks a Save with a missing ability value even when the flag claims confirmed", async () => {
    const a = storage(valueMissing()), server = backend();
    await expect(syncNativeSave(a, server.api, owner, id, current)).rejects.toThrow("ABILITIES_NOT_CONFIRMED");
    expect(server.row).toBeNull();
  });
  it("still uploads class-less drafts, matching the pre-guard fixture behavior", async () => {
    const a = storage(noClassDraft()), server = backend();
    expect((await syncNativeSave(a, server.api, owner, id, current)).revision).toBe(1);
  });
  it("does not block a clean no-op sync of a copy already stored before the guard existed", async () => {
    const pre: CloudRecord = { _id: "cloudRow", ownerId: owner, characterId: id, originalJson: unconfirmed(), revision: 1 };
    const a = storage(unconfirmed()), server = backend(pre);
    const record = await syncNativeSave(a, server.api, owner, id, current);
    expect(record.revision).toBe(1);
    expect(server.row?.originalJson).toBe(unconfirmed());
  });
  it("resume without a binding routes through the guarded upload", async () => {
    const a = storage(unconfirmed()), server = backend();
    await expect(resumeNativeCloudSave(a, server.api, owner, id, current)).rejects.toThrow("ABILITIES_NOT_CONFIRMED");
    expect(server.row).toBeNull();
  });
  it("blocks even the deliberate force-overwrite path for an unconfirmed Save", async () => {
    const a = storage(save()), server = backend();
    await syncNativeSave(a, server.api, owner, id, current);
    a.setItem(characterStorageKey(id), unconfirmed());
    await expect(forceOverwriteCloudFromLocal(a, server.api, owner, id, current)).rejects.toThrow("ABILITIES_NOT_CONFIRMED");
    expect(server.row?.originalJson).toBe(save());
  });
});
