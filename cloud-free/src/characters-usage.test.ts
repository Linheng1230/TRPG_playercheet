import { describe, expect, it, vi } from "vitest";
import { listMine, myUsage } from "../convex/characters";
import { getAuthUserId } from "@convex-dev/auth/server";
vi.mock("@convex-dev/auth/server", () => ({ getAuthUserId: vi.fn(async () => "ownerA") }));

const raw = (id: string, hp = 21) =>
  JSON.stringify({ v: 10, ruleset: "2024", id, meta: { name: "合成角色" + id }, play: { hp }, ts: 1 });

function row(id: string, revision: number, updatedAt: number, hp = 21) {
  return {
    _id: "row-" + id, _creationTime: updatedAt, ownerId: "ownerA", characterId: id,
    originalJson: raw(id, hp), saveVersion: 10, ruleset: "2024", revision, updatedAt,
  };
}

function ctxWith(rows: ReturnType<typeof row>[]) {
  return {
    db: {
      get: vi.fn(async (id: string) => (id === "ownerA" ? { role: "user" } : null)),
      query: vi.fn(() => ({ withIndex: () => ({ collect: async () => [...rows] }) })),
    },
  };
}

describe("characters.listMine summary contract (Batch B step 1)", () => {
  it("strips payloads, keeps revision/updatedAt and sorts newest first", async () => {
    const rows = [row("cA", 1, 100), row("cB", 3, 300), row("cC", 2, 200)];
    const result = await (listMine as any)._handler(ctxWith(rows), {});
    expect(result.map((r: any) => r.characterId)).toEqual(["cB", "cC", "cA"]);
    for (const r of result) {
      expect(r).not.toHaveProperty("originalJson");
      expect(Number.isInteger(r.revision)).toBe(true);
      expect(typeof r.updatedAt).toBe("number");
      expect(typeof r.displayName).toBe("string");
    }
  });
  it("returns an empty list for an account without characters", async () => {
    expect(await (listMine as any)._handler(ctxWith([]), {})).toEqual([]);
  });
});

describe("characters.myUsage read-only account usage (Batch B step 1)", () => {
  it("reports character count, stored payload bytes and latest update", async () => {
    const rows = [row("cA", 1, 100), row("cB", 2, 500)];
    const usage = await (myUsage as any)._handler(ctxWith(rows), {});
    const expectedBytes = rows.reduce(
      (sum, r) => sum + new TextEncoder().encode(r.originalJson).length, 0);
    expect(usage).toEqual({ characterCount: 2, totalBytes: expectedBytes, latestUpdatedAt: 500 });
  });
  it("reports zeros for an empty account", async () => {
    expect(await (myUsage as any)._handler(ctxWith([]), {}))
      .toEqual({ characterCount: 0, totalBytes: 0, latestUpdatedAt: 0 });
  });
  it("rejects unauthenticated calls", async () => {
    vi.mocked(getAuthUserId).mockResolvedValueOnce(null as any);
    await expect((myUsage as any)._handler(ctxWith([]), {})).rejects.toThrow("UNAUTHENTICATED");
  });
});
