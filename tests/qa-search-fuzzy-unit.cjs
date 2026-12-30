"use strict";
/* Search fuzzy batch (2026-12-30), pure-Node unit surface: loads the
 * generated fold table and the shared matcher in a vm and pins the
 * three query classes (correct / one-typo / simplified) plus the
 * no-flood and no-cross-term guards. No browser or server needed. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "assets/search-fold-5r.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(root, "assets/search-match-5r.js"), "utf8"), ctx);
const SM = ctx.window.SearchMatch5R;
const FOLD = ctx.window.SearchFold5R;

assert(SM, "SearchMatch5R loaded");
assert(FOLD && typeof FOLD.trad === "string" && typeof FOLD.simp === "string", "SearchFold5R loaded");
assert.equal([...FOLD.trad].length, [...FOLD.simp].length, "fold table: trad/simp parallel length");
assert([...FOLD.trad].length >= 500, "fold table: covers the site corpus (>=500 pairs)");
assert.equal(new Set([...FOLD.trad]).size, [...FOLD.trad].length, "fold table: trad keys unique");

// Correct queries keep the legacy tiers exactly.
assert.equal(SM.score(["火球術", "Fireball"], "火球術"), 0);
assert.equal(SM.score(["火球術"], "火球"), 1);
assert.equal(SM.score(["火球術"], "球術"), 2);
assert.equal(SM.score(["療傷術", "治療傷勢"], "治療 傷勢"), 0);
assert.equal(SM.score(["火球術", "Fireball", "爆炸造成火焰傷害"], "火球 傷害"), 3);

// One-typo tolerance lands on the fuzzy tier, behind every exact tier.
assert.equal(SM.score(["火球術"], "火求術"), 4, "substituted char");
assert.equal(SM.score(["火球術"], "火球木"), 4, "extra char at end of a longer name");
assert.equal(SM.matches(["魔法飛彈"], "魔法飛彈彈"), true, "extra char");
assert.equal(SM.matches(["魔法飛彈"], "魔法飛單"), true, "substituted char");
assert.equal(SM.matches(["Fireball"], "firebalx"), true, "english typo");
assert.equal(SM.score(["火球術"], "火術"), -1, "queries shorter than 3 chars stay exact-only");
assert.equal(SM.score(["火球術"], "不存在的法術xyz"), -1, "nonsense stays unmatched");
assert.equal(SM.matches(["火球術"], "不存在的法術xyz"), false);
assert.equal(SM.score(["火球術", "Fireball"], "火球 傷害"), -1, "no fuzzy leak across token-AND terms");

// Simplified input folds onto the traditional entries; display data is
// never rewritten (folding happens on copies inside the matcher only).
assert.equal(SM.fold("火球術"), "火球术");
assert.equal(SM.matches(["療傷術"], "疗伤术"), true);
assert.equal(SM.score(["療傷術", "治療傷勢"], "治疗伤势"), 0);
assert.equal(SM.matches(["防護斗篷", "Cloak of Protection"], "防护斗篷"), true);
assert.equal(SM.matches(["火球術"], "火球术"), true);
assert.equal(SM.matches(["干涉"], "乾涉"), true, "variant traditional glyphs fold together");

// Fuzzy hits always sort behind exact hits, stably.
const rows = [{ n: "f1", s: 4 }, { n: "e1", s: 1 }, { n: "f2", s: 4 }, { n: "e0", s: 0 }, { n: "t3", s: 3 }];
assert.equal(SM.orderFuzzyLast(rows, (r) => r.s).map((r) => r.n).join(","), "e1,e0,t3,f1,f2");

console.log(JSON.stringify({ pass: true, surface: "search-fuzzy-unit", foldPairs: [...FOLD.trad].length }));
