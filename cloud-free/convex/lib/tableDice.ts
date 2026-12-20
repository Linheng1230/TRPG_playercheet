// Shared campaign-table dice contract. The roller device generates faces with
// crypto randomness; the server re-validates expression, faces and total so a
// stored roll can never claim a total its own faces do not produce.
export type DiceRoll = { expr: string; detail: string; total: number };

const EXPR = /^(\d{1,2})d(\d{1,3})(kh1|kl1)?([+-]\d{1,3})?$/;

export function parseDiceExpr(raw: string): { count: number; faces: number; keep: "kh1" | "kl1" | null; modifier: number; expr: string } {
  const expr = String(raw ?? "").trim().toLowerCase().replace(/\s+/g, "");
  const m = EXPR.exec(expr);
  if (!m) throw new Error("INVALID_DICE_EXPR");
  const count = Number(m[1]), faces = Number(m[2]);
  const keep = (m[3] as "kh1" | "kl1" | undefined) ?? null;
  const modifier = m[4] ? Number(m[4]) : 0;
  if (count < 1 || count > 20 || faces < 2 || faces > 100 || Math.abs(modifier) > 100)
    throw new Error("INVALID_DICE_EXPR");
  if (keep && count !== 2) throw new Error("INVALID_DICE_EXPR");
  return { count, faces, keep, modifier, expr };
}

export function rollDiceExpr(raw: string, randomFace: (faces: number) => number): DiceRoll {
  const { count, faces, keep, modifier, expr } = parseDiceExpr(raw);
  const rolls = Array.from({ length: count }, () => randomFace(faces));
  const kept = keep === "kh1" ? Math.max(...rolls) : keep === "kl1" ? Math.min(...rolls) : rolls.reduce((a, b) => a + b, 0);
  const total = kept + modifier;
  const detail = rolls.join(", ") + (keep ? (keep === "kh1" ? " 取高" : " 取低") : "")
    + (modifier ? (modifier > 0 ? ` +${modifier}` : ` ${modifier}`) : "");
  return { expr, detail, total };
}

/** Server-side consistency check for a client-generated roll. */
export function assertDiceRollConsistent(roll: DiceRoll): DiceRoll {
  const { count, faces, keep, modifier, expr } = parseDiceExpr(roll.expr);
  const facePart = String(roll.detail ?? "").split(/取[高低]|[+-]/)[0];
  const rolls = facePart.split(",").map((x) => Number(x.trim()));
  if (rolls.length !== count || rolls.some((r) => !Number.isInteger(r) || r < 1 || r > faces))
    throw new Error("INVALID_DICE_ROLL");
  const kept = keep === "kh1" ? Math.max(...rolls) : keep === "kl1" ? Math.min(...rolls) : rolls.reduce((a, b) => a + b, 0);
  if (roll.total !== kept + modifier) throw new Error("INVALID_DICE_ROLL");
  // Rebuild the canonical detail so stored text always matches stored faces.
  const detail = rolls.join(", ") + (keep ? (keep === "kh1" ? " 取高" : " 取低") : "")
    + (modifier ? (modifier > 0 ? ` +${modifier}` : ` ${modifier}`) : "");
  return { expr, detail, total: roll.total };
}
