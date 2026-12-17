import {describe,it,expect} from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("GM canonical roster stats contract",()=>{
  it("derives AC, DC and passive perception in the creator bridge, not Convex",()=>{
    const asset=fs.readFileSync(path.resolve(__dirname,"../../assets/gm-native-readonly-5r.js"),"utf8");
    const campaigns=fs.readFileSync(path.resolve(__dirname,"../convex/campaigns.ts"),"utf8");
    expect(asset).toContain("window.acInfo");
    expect(asset).toContain("window.passivePerceptionTotal");
    expect(asset).toContain("法術豁免 DC");
    expect(asset).toContain("spellSaveDc");
    expect(campaigns).not.toMatch(/spellSaveDc\s*:/);
    expect(campaigns).not.toMatch(/passivePerception\s*:/);
    expect(campaigns).not.toMatch(/\bac\s*:/);
  });
});
