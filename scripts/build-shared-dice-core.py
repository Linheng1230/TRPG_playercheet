from pathlib import Path
import argparse, hashlib
PIN = "71fc2b41d9077ebb611b362b4dbce268d332dd432b83a08e268551e3efce6a40"
parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
parser.add_argument("license", type=Path)
parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1]/"assets"/"shared-dice-core.js")
args = parser.parse_args()
raw = args.source.read_bytes()
assert hashlib.sha256(raw).hexdigest() == PIN, "Unexpected upstream source; review before updating pin"
source = raw.decode("utf-8-sig").replace("\r\n", "\n")
start = source.index("Renderer.dice.util = class {")
end = source.index('if (!globalThis.IS_VTT && typeof window !== "undefined")', start)
core = source[start:end]
def replace(old, new, count=1):
    global core
    assert core.count(old) == count, (old, core.count(old))
    core = core.replace(old, new)
replace("view.last()", "view[view.length - 1]")
replace(".sum()", ".reduce((a, b) => a + b, 0)", 3)
replace('["html", "text", "md"].mergeMap(', 'mergeMap(["html", "text", "md"], ')
replace("toExplodeNext.partition(", "partition(toExplodeNext, ")
replace("const rolls = Array.from({length: num},", "checkDice(num, faces);\n\t\t\tconst rolls = Array.from({length: num},")
license_text = args.license.read_text(encoding="utf-8-sig").replace("\r\n", "\n")
prefix = """/* Generated from 5etools native render-dice.js; SHA256: """ + PIN + """
 * Rebuild: python scripts/build-shared-dice-core.py <render-dice.js> <LICENSE-UPSTREAM.md>
 *
""" + license_text + """
 */
(function (root) {
"use strict";
const Renderer = {dice: {}};
const Parser = {_decimalSeparator: "."};
const SortUtil = {ascSortProp: (p, a, b) => a[p] < b[p] ? -1 : a[p] > b[p] ? 1 : 0};
const mergeMap = (items, fn) => Object.assign({}, ...items.map(fn));
const partition = (items, fn) => { const yes = [], no = []; for (const item of items) (fn(item) ? yes : no).push(item); return [yes,no]; };
const JqueryUtil = {doToast: () => { throw new RangeError("Roll expansion limit"); }};
let active = null;
function checkDice(num, faces) {
  if (!Number.isSafeInteger(num) || num < 0 || num > 1000 ||
      !Number.isSafeInteger(faces) || faces < 1 || faces > 1000000)
    throw new RangeError("Dice count or faces out of bounds");
}
function secureInt(faces) {
  if (!root.crypto || !root.crypto.getRandomValues) throw new Error("Secure random unavailable");
  const buf = new Uint32Array(1);
  const limit = 4294967296 - (4294967296 % faces);
  do { root.crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return (buf[0] % faces) + 1;
}
const RollerUtil = {randomise: faces => {
  if (!active) throw new Error("Roll outside evaluation");
  if (!Number.isSafeInteger(faces) || faces < 1 || faces > 4294967296 || ++active.count > 2000) throw new RangeError("Roll limit");
  const result = active.rng(faces);
  if (!Number.isSafeInteger(result) || result < 1 || result > faces) throw new RangeError("Invalid RNG result");
  active.rolls.push({faces, result});
  return result;
}};
const Math = Object.create(root.Math);
Object.defineProperty(Math, "random", {value: () => (RollerUtil.randomise(4294967296)-1)/4294967296});
function installCore(Renderer, Parser, SortUtil, JqueryUtil, RollerUtil, Math) {
"""
suffix = """
}
installCore(Renderer, Parser, SortUtil, JqueryUtil, RollerUtil, Math);
// Native 5etools UI retains its own existing metadata, macros and renderer. The same AST implementation is installed, without a second parser.
function installNative(target, deps) {
  if (!target?.dice || !deps?.Parser || !deps?.RollerUtil || !deps?.SortUtil || !deps?.JqueryUtil) throw new TypeError("Missing native dice dependencies");
  installCore(target, deps.Parser, deps.SortUtil, deps.JqueryUtil, deps.RollerUtil, root.Math);
  return target.dice.lang;
}
function roll(expression, options = {}) {
  if (typeof expression !== "string" || !expression.trim() || expression.length > 256) throw new RangeError("Invalid dice expression length");
  if (active) throw new Error("Reentrant roll");
  const input = expression.trim().toLowerCase();
  const state = {rng: options.rng || secureInt, count: 0, rolls: []};
  if (typeof state.rng !== "function") throw new TypeError("Invalid RNG");
  active = state;
  try {
    const parsed = Renderer.dice.lang.getTree3(input, false);
    const meta = {};
    const total = parsed.tree.evl(meta);
    if (!Number.isFinite(total) || Math.abs(total) > 1e12) throw new RangeError("Invalid roll total");
    return {expression: input, total, detail: (meta.text || []).join(""), detailMarkdown: (meta.md || []).join(""), rolls: state.rolls};
  } finally { active = null; }
}
const api = Object.freeze({version: "native-2.28.1-" + "71fc2b41", sourceSha256: """ + repr(PIN) + """, roll, installNative});
if (typeof module === "object" && module.exports) module.exports = api;
else root.SharedDiceCore = api;
})(globalThis);
"""
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(prefix + core + suffix, encoding="utf-8", newline="\n")
print("Generated",args.output,hashlib.sha256(args.output.read_bytes()).hexdigest())
