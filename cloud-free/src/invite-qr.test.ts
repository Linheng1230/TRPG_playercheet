import {createHash} from "node:crypto";
import {describe,expect,it} from "vitest";
import {INVITE_QR_SIZE,makeInviteQrMatrix} from "./invite-qr";

describe("campaign invite QR",()=>{
  it("matches the canonical version-5/L/mask-0 reference matrix",()=>{
    const value="https://linheng1230.github.io/TRPG_playercheet/cloud-vault/?invite=ABCDE";
    const matrix=makeInviteQrMatrix(value);
    expect(matrix).toHaveLength(INVITE_QR_SIZE);
    expect(matrix.every(row=>row.length===INVITE_QR_SIZE)).toBe(true);
    const text=matrix.map(row=>row.map(x=>x?"1":"0").join("")).join("\n");
    expect(createHash("sha256").update(text).digest("hex")).toBe("a18ad1919aa0c06957d2743d703c187eae5def061f860720a4c4cb570a7e7d1e");
  });
  it("rejects values too large for the fixed local QR profile",()=>{
    expect(()=>makeInviteQrMatrix("x".repeat(107))).toThrow("INVITE_QR_VALUE_TOO_LONG");
  });
});
