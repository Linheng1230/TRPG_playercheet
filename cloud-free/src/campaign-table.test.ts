import { describe, it, expect, vi, beforeEach } from "vitest";
let currentUser = "gm";
vi.mock("@convex-dev/auth/server", () => ({ getAuthUserId: vi.fn(async () => currentUser) }));
import { listMessages, postMessage, postDice, listLoot, addLoot, assignLoot, members } from "../convex/table";
import { assertDiceRollConsistent, rollDiceExpr } from "../convex/lib/tableDice";

function makeCtx() {
  const tables: Record<string, any[]> = {
    users: [{ _id: "gm", role: "admin" }, { _id: "p1", role: "user" }, { _id: "p2", role: "user" }, { _id: "outsider", role: "user" }],
    campaigns: [{ _id: "camp", ownerId: "gm", name: "測試團" }],
    memberships: [
      { _id: "m1", campaignId: "camp", userId: "p1" },
      { _id: "m2", campaignId: "camp", userId: "p2" },
    ],
    characterShares: [{ _id: "s1", campaignId: "camp", characterId: "char1", ownerId: "p1" }],
    characters: [{ _id: "char1", ownerId: "p1", originalJson: JSON.stringify({ v: 10, id: "c1", ruleset: "2024", meta: { name: "阿衡" } }) }],
    campaignMessages: [],
    campaignLoot: [],
  };
  let seq = 0;
  const db = {
    get: async (id: string) => Object.values(tables).flat().find((r) => r._id === id) ?? null,
    insert: async (table: string, doc: any) => {
      const _id = `${table}_${++seq}`;
      tables[table].push({ _id, _creationTime: seq, ...doc });
      return _id;
    },
    patch: async (id: string, fields: any) => {
      const row = Object.values(tables).flat().find((r) => r._id === id);
      for (const [k, v] of Object.entries(fields)) v === undefined ? delete row[k] : (row[k] = v);
    },
    delete: async (id: string) => {
      for (const rows of Object.values(tables)) {
        const i = rows.findIndex((r) => r._id === id);
        if (i >= 0) rows.splice(i, 1);
      }
    },
    query: (table: string) => ({
      withIndex: (_name: string, build: (q: any) => any) => {
        const filters: [string, unknown][] = [];
        const q = { eq: (field: string, value: unknown) => { filters.push([field, value]); return q; } };
        build(q);
        const rows = () => tables[table].filter((r) => filters.every(([f, v]) => r[f] === v));
        return {
          collect: async () => rows(),
          unique: async () => rows()[0] ?? null,
          order: () => ({ take: async (n: number) => rows().slice(-n).reverse() }),
        };
      },
    }),
  };
  return { ctx: { db } as any, tables };
}
const as = (user: string) => { currentUser = user; };
beforeEach(() => as("gm"));

describe("campaign table visibility", () => {
  it("public/gm/secret dice never mix across viewers", async () => {
    const { ctx } = makeCtx();
    as("p1");
    await (postDice as any)._handler(ctx, { campaignId: "camp", visibility: "public", expr: "1d20+5", detail: "12 +5", total: 17 });
    await (postDice as any)._handler(ctx, { campaignId: "camp", visibility: "gm", expr: "1d20", detail: "3", total: 3 });
    await (postDice as any)._handler(ctx, { campaignId: "camp", visibility: "secret", expr: "1d20", detail: "20", total: 20 });
    as("gm");
    await (postDice as any)._handler(ctx, { campaignId: "camp", visibility: "secret", label: "暗骰", expr: "1d20", detail: "7", total: 7 });

    as("p2");
    const p2View = await (listMessages as any)._handler(ctx, { campaignId: "camp" });
    expect(p2View.map((m: any) => m.visibility)).toEqual(["public"]);
    as("gm");
    const gmView = await (listMessages as any)._handler(ctx, { campaignId: "camp" });
    expect(gmView.map((m: any) => m.total)).toEqual([17, 3, 7]); // p1 secret 20 absent
    as("p1");
    const p1View = await (listMessages as any)._handler(ctx, { campaignId: "camp" });
    expect(p1View.map((m: any) => m.total)).toEqual([17, 3, 20]); // GM secret 7 absent
    expect(p1View[0].authorLabel).toBe("阿衡");
  });
  it("other members' secret flood cannot push visible history out of the window", async () => {
    const { ctx, tables } = makeCtx();
    as("p1");
    for (let i = 0; i < 5; i++)
      await (postMessage as any)._handler(ctx, { campaignId: "camp", text: `公開${i}`, visibility: "public" });
    // Seed 250 secret rows from p2 directly (newer than every public row).
    for (let i = 0; i < 250; i++)
      tables.campaignMessages.push({ _id: `secret_${i}`, _creationTime: 1000 + i, campaignId: "camp",
        authorId: "p2", authorLabel: "團員", kind: "chat", visibility: "secret",
        text: `秘密${i}`, createdAt: Date.now() + 1000 + i });
    as("p1");
    const view = await (listMessages as any)._handler(ctx, { campaignId: "camp" });
    expect(view.map((m: any) => m.text)).toEqual(["公開0", "公開1", "公開2", "公開3", "公開4"]);
    as("gm");
    const gmView = await (listMessages as any)._handler(ctx, { campaignId: "camp" });
    expect(gmView).toHaveLength(5); // p2 secret rows never reach GM either
    as("p2");
    const ownView = await (listMessages as any)._handler(ctx, { campaignId: "camp" });
    expect(ownView).toHaveLength(200); // capped at newest 200 visible rows
    expect(ownView.at(-1).text).toBe("秘密249");
  });
  it("non-members cannot read or post", async () => {
    const { ctx } = makeCtx();
    as("outsider");
    await expect((listMessages as any)._handler(ctx, { campaignId: "camp" })).rejects.toThrow("NOT_MEMBER");
    await expect((postMessage as any)._handler(ctx, { campaignId: "camp", text: "hi", visibility: "public" })).rejects.toThrow("NOT_MEMBER");
    await expect((listLoot as any)._handler(ctx, { campaignId: "camp" })).rejects.toThrow("NOT_MEMBER");
  });
  it("rejects dice whose total does not match faces", async () => {
    const { ctx, tables } = makeCtx();
    as("p1");
    await expect((postDice as any)._handler(ctx, { campaignId: "camp", visibility: "public", expr: "1d20", detail: "2", total: 20 }))
      .rejects.toThrow("INVALID_DICE_ROLL");
    expect(tables.campaignMessages).toEqual([]);
  });
});

describe("campaign loot assignment", () => {
  it("only GM adds/assigns; assignee must be a member; unassign works", async () => {
    const { ctx } = makeCtx();
    as("p1");
    await expect((addLoot as any)._handler(ctx, { campaignId: "camp", name: "治療藥水" })).rejects.toThrow("GM_ONLY");
    as("gm");
    const lootId = await (addLoot as any)._handler(ctx, { campaignId: "camp", name: "治療藥水", note: "  2d4+2  " });
    await expect((assignLoot as any)._handler(ctx, { campaignId: "camp", lootId, assigneeId: "outsider" })).rejects.toThrow("NOT_MEMBER");
    await (assignLoot as any)._handler(ctx, { campaignId: "camp", lootId, assigneeId: "p1" });
    as("p2");
    const view = await (listLoot as any)._handler(ctx, { campaignId: "camp" });
    expect(view).toMatchObject([{ name: "治療藥水", note: "2d4+2", assigneeId: "p1", assigneeLabel: "阿衡" }]);
    as("gm");
    await (assignLoot as any)._handler(ctx, { campaignId: "camp", lootId, assigneeId: null });
    expect((await (listLoot as any)._handler(ctx, { campaignId: "camp" }))[0].assigneeId).toBeNull();
  });
  it("members lists GM plus members with server-derived labels", async () => {
    const { ctx } = makeCtx();
    as("p2");
    expect(await (members as any)._handler(ctx, { campaignId: "camp" })).toEqual([
      { userId: "gm", label: "GM", isGm: true },
      { userId: "p1", label: "阿衡", isGm: false },
      { userId: "p2", label: "團員", isGm: false },
    ]);
  });
});

describe("dice contract", () => {
  it("rolls and validates advantage/keep-low/modifier", () => {
    const faces = [4, 18];
    const roll = rollDiceExpr("2d20kh1+3", () => faces.shift()!);
    expect(roll).toEqual({ expr: "2d20kh1+3", detail: "4, 18 取高 +3", total: 21 });
    expect(assertDiceRollConsistent(roll)).toEqual(roll);
    expect(() => assertDiceRollConsistent({ expr: "2d20kl1", detail: "4, 18 取低", total: 18 })).toThrow("INVALID_DICE_ROLL");
    expect(() => rollDiceExpr("1d1", () => 1)).toThrow("INVALID_DICE_EXPR");
    expect(() => rollDiceExpr("99d20", () => 1)).toThrow("INVALID_DICE_EXPR");
  });
});
