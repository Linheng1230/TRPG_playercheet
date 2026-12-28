import { describe, expect, it } from "vitest";
import {
  boundOwner, firstCloudSaveStatus, reserveFirstCloudSave, clearVerifiedLocalCopies, createAutosaveDebounceGate,
  deleteCloudCharacter, drainPendingSyncQueue, forceOverwriteCloudFromLocal, forceReplaceLocalWithCloud,
  importLocalCharactersToCloud, listPendingSyncCharacters, readNativeCloudSave,
  syncNativeSave, type CloudApi, type CloudRecord,
} from "./creator-cloud-sync";
import {
  characterStorageKey, importCloudSaveToLocal, readLocalCharacters, readLocalRaw,
  ROSTER_KEY, type RosterStorage,
} from "./local-roster";
import { LEGACY_CURRENT_CHARACTER_KEY } from "./vault-actions";

const rawFor = (id: string, hp = 21, ts = 1) =>
  JSON.stringify({ v: 10, ruleset: "2024", id, meta: { name: "合成角色" + id }, play: { hp }, ts });

function storage(): RosterStorage {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
    removeItem: (k: string) => { m.delete(k); },
  };
}
function seed(s: RosterStorage, ...raws: string[]) {
  for (const raw of raws) importCloudSaveToLocal(s, raw);
}

/** Multi-character in-memory Convex stand-in enforcing the real CAS contract. */
function backendMulti() {
  const rows = new Map<string, CloudRecord>();
  let seq = 0;
  const api: CloudApi = {
    list: async () => [...rows.values()].map(r => ({ _id: r._id, characterId: r.characterId, revision: r.revision })),
    read: async (id) => { const r = rows.get(id); if (!r) throw Error("MISSING"); return { ...r }; },
    upload: async (args) => {
      if (args.expectedOwnerId !== "ownerA") throw Error("ACCOUNT_CHANGED");
      const cid = JSON.parse(args.originalJson).id as string;
      const existing = [...rows.values()].find(r => r.characterId === cid);
      if (!existing) {
        if (args.expectedRevision !== null) throw Error("REVISION_CONFLICT");
        const row: CloudRecord = { _id: "row" + (++seq), ownerId: "ownerA", characterId: cid, originalJson: args.originalJson, revision: 1 };
        rows.set(row._id, row);
        return { id: row._id, revision: 1 };
      }
      if (args.expectedRevision !== existing.revision) throw Error("REVISION_CONFLICT");
      const next = { ...existing, originalJson: args.originalJson, revision: existing.revision + 1 };
      rows.set(existing._id, next);
      return { id: existing._id, revision: next.revision };
    },
    remove: async (id, expectedRevision) => {
      const r = rows.get(id);
      if (!r) throw Error("MISSING");
      if (r.revision !== expectedRevision) throw Error("REVISION_CONFLICT");
      rows.delete(id);
    },
  };
  return { api, rows };
}
const current = () => true;

describe("autosave debounce gate merges rapid edits (Batch B step 2)", () => {
  it("only allows an upload after the bytes are stable for the full delay", () => {
    const gate = createAutosaveDebounceGate(1500);
    let uploads = 0;
    const tick = (raw: string, now: number) => { if (gate.observe("cA", raw, now)) uploads++; };
    tick("v1", 0); tick("v2", 400); tick("v3", 800); tick("v3", 1600); tick("v3", 2299);
    expect(uploads).toBe(0);
    tick("v3", 2300);
    expect(uploads).toBe(1);
    // A new edit restarts the stability window.
    tick("v4", 2400); tick("v4", 3899);
    expect(uploads).toBe(1);
    tick("v4", 3900);
    expect(uploads).toBe(2);
  });
});

describe("dual-device stale revision must conflict, never silently overwrite", () => {
  it("device B with a clean but stale baseline is stopped by CAS", async () => {
    const a = storage(), b = storage(), server = backendMulti();
    seed(a, rawFor("cDual", 20));
    await syncNativeSave(a, server.api, "ownerA", "cDual", current);
    await readNativeCloudSave(b, server.api, "ownerA", "row1", current);
    // A advances the cloud to revision 2.
    a.setItem(characterStorageKey("cDual"), rawFor("cDual", 18, 2));
    await syncNativeSave(a, server.api, "ownerA", "cDual", current);
    // B never edited locally, but its baseline is stale: sync must refuse.
    await expect(syncNativeSave(b, server.api, "ownerA", "cDual", current)).rejects.toThrow("REVISION_CONFLICT");
    expect(readLocalRaw(b, "cDual")).toBe(rawFor("cDual", 20));
    expect([...server.rows.values()][0].originalJson).toBe(rawFor("cDual", 18, 2));
  });
  it("deliberate overwrite uses the current cloud revision and verifies readback", async () => {
    const a = storage(), b = storage(), server = backendMulti();
    seed(a, rawFor("cDual", 20));
    await syncNativeSave(a, server.api, "ownerA", "cDual", current);
    await readNativeCloudSave(b, server.api, "ownerA", "row1", current);
    a.setItem(characterStorageKey("cDual"), rawFor("cDual", 18, 2));
    await syncNativeSave(a, server.api, "ownerA", "cDual", current);
    b.setItem(characterStorageKey("cDual"), rawFor("cDual", 7, 3));
    const saved = await forceOverwriteCloudFromLocal(b, server.api, "ownerA", "cDual", current);
    expect(saved.revision).toBe(3);
    expect([...server.rows.values()][0].originalJson).toBe(rawFor("cDual", 7, 3));
    expect(boundOwner(b, "cDual")).toBe("ownerA");
  });
  it("deliberate replace swaps dirty local bytes for the cloud record and rebinds", async () => {
    const a = storage(), b = storage(), server = backendMulti();
    seed(a, rawFor("cDual", 20));
    await syncNativeSave(a, server.api, "ownerA", "cDual", current);
    await readNativeCloudSave(b, server.api, "ownerA", "row1", current);
    a.setItem(characterStorageKey("cDual"), rawFor("cDual", 18, 2));
    await syncNativeSave(a, server.api, "ownerA", "cDual", current);
    b.setItem(characterStorageKey("cDual"), rawFor("cDual", 7, 3)); // dirty local edit
    const record = await forceReplaceLocalWithCloud(b, server.api, "ownerA", "row1", current);
    expect(record.revision).toBe(2);
    expect(readLocalRaw(b, "cDual")).toBe(rawFor("cDual", 18, 2));
    // Baseline now matches the cloud, so the character is no longer pending.
    expect(await listPendingSyncCharacters(b, "ownerA")).toEqual([]);
  });
});

describe("offline queue detection and replay (Batch B step 3)", () => {
  it("detects pending edits by digest and drains them on reconnect", async () => {
    const s = storage(), server = backendMulti();
    seed(s, rawFor("cOff", 20));
    await syncNativeSave(s, server.api, "ownerA", "cOff", current);
    expect(await listPendingSyncCharacters(s, "ownerA")).toEqual([]);
    // Offline edit: local bytes diverge from the acknowledged baseline.
    s.setItem(characterStorageKey("cOff"), rawFor("cOff", 12, 2));
    expect(await listPendingSyncCharacters(s, "ownerA")).toEqual(["cOff"]);
    const results = await drainPendingSyncQueue(s, server.api, "ownerA", current);
    expect(results).toEqual([{ id: "cOff", status: "synced", revision: 2 }]);
    expect(await listPendingSyncCharacters(s, "ownerA")).toEqual([]);
  });
  it("a conflict during replay keeps the local bytes queued and reports it", async () => {
    const a = storage(), b = storage(), server = backendMulti();
    seed(a, rawFor("cOff", 20));
    await syncNativeSave(a, server.api, "ownerA", "cOff", current);
    await readNativeCloudSave(b, server.api, "ownerA", "row1", current);
    // Both devices edit offline; A reconnects first and wins the revision.
    a.setItem(characterStorageKey("cOff"), rawFor("cOff", 15, 2));
    b.setItem(characterStorageKey("cOff"), rawFor("cOff", 9, 2));
    await syncNativeSave(a, server.api, "ownerA", "cOff", current);
    const results = await drainPendingSyncQueue(b, server.api, "ownerA", current);
    expect(results[0].status).toBe("conflict");
    expect(readLocalRaw(b, "cOff")).toBe(rawFor("cOff", 9, 2)); // retained, not dropped
    expect(await listPendingSyncCharacters(b, "ownerA")).toEqual(["cOff"]); // still queued
  });
  it("unbound or foreign-owned characters are never queued", async () => {
    const s = storage(), server = backendMulti();
    seed(s, rawFor("cOff", 20), rawFor("cFree", 30));
    await syncNativeSave(s, server.api, "ownerA", "cOff", current);
    s.setItem(characterStorageKey("cOff"), rawFor("cOff", 12, 2));
    s.setItem(characterStorageKey("cFree"), rawFor("cFree", 28, 2));
    expect(await listPendingSyncCharacters(s, "ownerA")).toEqual(["cOff"]);
    expect(await listPendingSyncCharacters(s, "ownerB")).toEqual([]);
  });
});

describe("one-time import and verified local clear (Batch B step 4)", () => {
  it("imports every character with readback verification, then clears local copies", async () => {
    const s = storage(), server = backendMulti();
    seed(s, rawFor("cImpA", 20), rawFor("cImpB", 30));
    const { results, allOk } = await importLocalCharactersToCloud(
      s, server.api, "ownerA", ["cImpA", "cImpB"], current);
    expect(allOk).toBe(true);
    expect(results.map(r => r.status)).toEqual(["imported", "imported"]);
    expect(server.rows.size).toBe(2);
    expect(boundOwner(s, "cImpA")).toBe("ownerA");
    clearVerifiedLocalCopies(s, ["cImpA", "cImpB"]);
    expect(s.getItem(characterStorageKey("cImpA"))).toBeNull();
    expect(s.getItem(characterStorageKey("cImpB"))).toBeNull();
    expect(boundOwner(s, "cImpA")).toBeNull();
    expect(readLocalCharacters(s)).toEqual([]);
    // Cloud remains the source of truth and can be re-opened on this device.
    await readNativeCloudSave(s, server.api, "ownerA", "row1", current);
    expect(readLocalRaw(s, "cImpA")).toBe(rawFor("cImpA", 20));
  });
  it("imports a House v12 character with readback verification and clears it like any other", async () => {
    const s = storage(), server = backendMulti();
    const houseRaw = JSON.stringify({
      ...JSON.parse(rawFor("cImpHouse", 10)), v: 12,
      houseP0: { profile: "house-2024-v0.48", hp: { "2": { roll: 5, accepted: 5 } }, compensation: {} },
    });
    seed(s, houseRaw);
    const { results, allOk } = await importLocalCharactersToCloud(
      s, server.api, "ownerA", ["cImpHouse"], current);
    expect(allOk).toBe(true);
    expect(results[0].status).toBe("imported");
    expect([...server.rows.values()][0].originalJson).toBe(houseRaw);
    expect(JSON.parse([...server.rows.values()][0].originalJson).houseP0.hp).toEqual({ "2": { roll: 5, accepted: 5 } });
    clearVerifiedLocalCopies(s, ["cImpHouse"]);
    expect(s.getItem(characterStorageKey("cImpHouse"))).toBeNull();
    await readNativeCloudSave(s, server.api, "ownerA", "row1", current);
    expect(readLocalRaw(s, "cImpHouse")).toBe(houseRaw);
  });
  it("a failed character blocks the clear and is reported, others stay imported", async () => {
    const s = storage(), server = backendMulti();
    const badRaw = JSON.stringify({ ...JSON.parse(rawFor("cImpH", 10)), v: 13 });
    seed(s, rawFor("cImpA", 20));
    // Seed the unsupported save directly; the roster adapter would refuse it.
    s.setItem(characterStorageKey("cImpH"), badRaw);
    const roster = JSON.parse(s.getItem(ROSTER_KEY)!);
    roster.push({ id: "cImpH", name: "不支援存檔", ruleset: "2024", cls: null, sub: null, level: 1, ts: 1, thumb: "" });
    s.setItem(ROSTER_KEY, JSON.stringify(roster));
    const { results, allOk } = await importLocalCharactersToCloud(
      s, server.api, "ownerA", ["cImpA", "cImpH"], current);
    expect(allOk).toBe(false);
    expect(results[0].status).toBe("imported");
    expect(results[1].status).toBe("failed");
    expect(results[1].error).toContain("UNSUPPORTED_SAVE_VERSION");
    // No clear happened: the failed save is untouched, the imported one is bound.
    expect(s.getItem(characterStorageKey("cImpH"))).toBe(badRaw);
    expect(boundOwner(s, "cImpA")).toBe("ownerA");
  });
  it("clearing is all-or-nothing when roster persistence fails once", async () => {
    const base = storage(), server = backendMulti();
    seed(base, rawFor("cImpA", 20));
    await importLocalCharactersToCloud(base, server.api, "ownerA", ["cImpA"], current);
    let failedOnce = false;
    const flaky: RosterStorage = {
      getItem: base.getItem,
      removeItem: base.removeItem,
      setItem: (k, v) => {
        if (k === ROSTER_KEY && !failedOnce) { failedOnce = true; throw Error("QUOTA"); }
        base.setItem(k, v);
      },
    };
    expect(() => clearVerifiedLocalCopies(flaky, ["cImpA"])).toThrow("QUOTA");
    expect(base.getItem(characterStorageKey("cImpA"))).toBe(rawFor("cImpA", 20));
    expect(boundOwner(base, "cImpA")).toBe("ownerA");
    expect(JSON.parse(base.getItem(ROSTER_KEY)!).map((r: any) => r.id)).toEqual(["cImpA"]);
  });
  it("re-importing an identical cloud character is a no-op success", async () => {
    const s = storage(), server = backendMulti();
    seed(s, rawFor("cImpA", 20));
    await importLocalCharactersToCloud(s, server.api, "ownerA", ["cImpA"], current);
    const again = await importLocalCharactersToCloud(s, server.api, "ownerA", ["cImpA"], current);
    expect(again.allOk).toBe(true);
    expect(again.results[0].status).toBe("already-synced");
    expect([...server.rows.values()][0].revision).toBe(1);
  });
});

describe("unified delete removes cloud row and local cache together (merged library)", () => {
  it("deletes the cloud row, local payload, binding and roster entry; nothing can sync back", async () => {
    const s = storage(), server = backendMulti();
    seed(s, rawFor("cDelA", 20), rawFor("cDelB", 22));
    await importLocalCharactersToCloud(s, server.api, "ownerA", ["cDelA", "cDelB"], current);
    s.setItem(LEGACY_CURRENT_CHARACTER_KEY, "cDelA");
    const rowA = [...server.rows.values()].find(r => r.characterId === "cDelA")!;
    await deleteCloudCharacter(s, server.api, "ownerA", rowA._id, "cDelA", current);
    // Cloud row gone; the other character is untouched on both sides.
    expect([...server.rows.values()].map(r => r.characterId)).toEqual(["cDelB"]);
    expect(s.getItem(characterStorageKey("cDelA"))).toBeNull();
    expect(s.getItem("dnd5r:convex-sync:cDelA")).toBeNull();
    expect(boundOwner(s, "cDelA")).toBeNull();
    expect(JSON.parse(s.getItem(ROSTER_KEY)!).map((r: any) => r.id)).toEqual(["cDelB"]);
    expect(s.getItem(LEGACY_CURRENT_CHARACTER_KEY)).toBeNull();
    // No pending queue entry and no binding remain, so no later tick can
    // re-upload the deleted character from this device.
    expect(await listPendingSyncCharacters(s, "ownerA")).toEqual([]);
    expect(readLocalCharacters(s).map(c => c.id)).toEqual(["cDelB"]);
  });
  it("a stale record id refuses to delete anything", async () => {
    const s = storage(), server = backendMulti();
    seed(s, rawFor("cDelA", 20));
    await importLocalCharactersToCloud(s, server.api, "ownerA", ["cDelA"], current);
    await expect(deleteCloudCharacter(s, server.api, "ownerA", "rowMissing", "cDelA", current))
      .rejects.toThrow("CLOUD_RECORD_NOT_FOUND");
    expect([...server.rows.values()].length).toBe(1);
    expect(s.getItem(characterStorageKey("cDelA"))).not.toBeNull();
    expect(boundOwner(s, "cDelA")).toBe("ownerA");
  });
  it("deleting a character bound to another account is refused before any cloud call", async () => {
    const s = storage(), server = backendMulti();
    seed(s, rawFor("cDelA", 20));
    await importLocalCharactersToCloud(s, server.api, "ownerA", ["cDelA"], current);
    const rowA = [...server.rows.values()][0];
    await expect(deleteCloudCharacter(s, server.api, "ownerB", rowA._id, "cDelA", current))
      .rejects.toThrow("LOCAL_ACCOUNT_MISMATCH");
    expect([...server.rows.values()].length).toBe(1);
    expect(s.getItem(characterStorageKey("cDelA"))).not.toBeNull();
  });
});


describe("cloud-first native roles (verified owner, no guest takeover)",()=>{
 const role=(id:string,confirmed:boolean,over:Record<string,unknown>={})=>JSON.stringify({v:10,ruleset:"2024",id,meta:{name:id},cls:"戰士",level:1,base:{str:15,dex:13,con:14,int:10,wis:12,cha:8},abilitiesConfirmed:confirmed,...over});
 it("new authenticated draft waits for confirmation, survives restart/offline, and is acknowledged only after readback",async()=>{
  const s=storage(),server=backendMulti();const id="cFirst";
  seed(s,role(id,false));expect(reserveFirstCloudSave(s,id,"ownerA",current)).toBe(true);
  expect(firstCloudSaveStatus(s,id,"ownerA")).toBe("draft");
  expect(await listPendingSyncCharacters(s,"ownerA",true)).toEqual([]);
  s.setItem(characterStorageKey(id),role(id,true));expect(firstCloudSaveStatus(s,id,"ownerA")).toBe("ready");
  expect(await listPendingSyncCharacters(s,"ownerB",true)).toEqual([]);
  const offline={...server.api,list:async()=>{throw TypeError("Failed to fetch")}};
  expect((await drainPendingSyncQueue(s,offline,"ownerA",current,undefined,true))[0].status).toBe("failed");
  expect(readLocalRaw(s,id)).toBe(role(id,true));expect(firstCloudSaveStatus(s,id,"ownerA")).toBe("ready");
  const result=await drainPendingSyncQueue(s,server.api,"ownerA",current,undefined,true);
  expect(result[0]).toMatchObject({id,status:"synced",revision:1});expect(firstCloudSaveStatus(s,id,"ownerA")).toBeNull();
  expect(JSON.parse(s.getItem("dnd5r:convex-sync:"+id)!).baseline.revision).toBe(1);
  const phone=storage();await readNativeCloudSave(phone,server.api,"ownerA","row1",current);expect(readLocalRaw(phone,id)).toBe(role(id,true));
 });
 it("a lost first-upload readback keeps recovery data even if the role is later unlocked to a draft",async()=>{
  const s=storage(),server=backendMulti(),id="cLostRead";seed(s,role(id,false));reserveFirstCloudSave(s,id,"ownerA",current);
  expect(JSON.parse(s.getItem("dnd5r:convex-sync:"+id)!).firstUploadAttempted).toBeUndefined();
  s.setItem(characterStorageKey(id),role(id,true));
  const lost={...server.api,read:async()=>{throw TypeError("Failed to fetch")}};
  expect((await drainPendingSyncQueue(s,lost,"ownerA",current,undefined,true))[0].status).toBe("failed");
  expect(server.rows.size).toBe(1);s.setItem(characterStorageKey(id),role(id,false));
  expect(firstCloudSaveStatus(s,id,"ownerA")).toBe("draft");expect(JSON.parse(s.getItem("dnd5r:convex-sync:"+id)!).firstUploadAttempted).toBe(true);
 });
 it("does not claim existing guest roles, another account, or old rule modes; explicit migration can reserve one role",async()=>{
  const s=storage(),server=backendMulti();seed(s,role("cGuest",true),role("cOld",true,{ruleset:"2014"}));
  expect(await listPendingSyncCharacters(s,"ownerA",true)).toEqual([]);
  expect(reserveFirstCloudSave(s,"cOld","ownerA",current)).toBe(false);
  expect(()=>reserveFirstCloudSave(s,"cGuest","ownerA",()=>false)).toThrow("ACCOUNT_CHANGED");
  expect(reserveFirstCloudSave(s,"cGuest","ownerA",current)).toBe(true);
  expect(()=>reserveFirstCloudSave(s,"cGuest","ownerB",current)).toThrow("LOCAL_ACCOUNT_MISMATCH");
  expect(await drainPendingSyncQueue(s,server.api,"ownerB",current,undefined,true)).toEqual([]);
  expect((await drainPendingSyncQueue(s,server.api,"ownerA",current,undefined,true))[0].status).toBe("synced");
 });
 it("a remote ID collision rejects first save with different bytes and preserves both",async()=>{
  const a=storage(),b=storage(),server=backendMulti(),id="cCollision";
  const old=role(id,true),local=role(id,true,{level:5});seed(a,old);await syncNativeSave(a,server.api,"ownerA",id,current);
  seed(b,local);reserveFirstCloudSave(b,id,"ownerA",current);
  expect((await drainPendingSyncQueue(b,server.api,"ownerA",current,undefined,true))[0].status).toBe("conflict");
  expect(readLocalRaw(b,id)).toBe(local);expect(server.rows.get("row1")?.originalJson).toBe(old);expect(firstCloudSaveStatus(b,id,"ownerA")).toBe("ready");
 });
});
