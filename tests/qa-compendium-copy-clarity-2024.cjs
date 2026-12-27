"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const c={window:{}};for(const f of ['magic-items-5r-zh.js','creatures-5r-zh.js','subclass-expansion-2024.js'])vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"../assets/data",f),"utf8"),c);
for(const key of ["ZIZI_5R_MAGIC_ITEMS_ZH","ZIZI_5R_CREATURES_ZH"]){const records=c.window[key];assert.equal(Object.keys(records).length,key.includes("CREATURES")?520:435);for(const [id,r] of Object.entries(records)){assert(!/半傷(?!害)/u.test(JSON.stringify(r)),id+" half damage abbreviation");}}
assert(!/半傷(?!害)/u.test(c.window.ZIZI_5R_SUBCLASS_EXPANSION.rules["術士|咒火術法|咒火冠冕|18"]));
assert(c.window.ZIZI_5R_CREATURES_ZH["steam-mephit|xmm"].actionsZh.some(x=>x.t.includes("豁免成功：僅受到一半傷害")));
assert(c.window.ZIZI_5R_MAGIC_ITEMS_ZH["rival-coin|xdmg"].bodyZh.includes("僅受一半傷害"));
console.log("PASS 520 creatures, 435 items and expansion rule alias use full half damage wording");

// Only 2024 display data: eliminate confirmed typo and the unclear repeated verb.
const hydra=c.window.ZIZI_5R_CREATURES_ZH["hydra|xmm"];
assert(hydra,"canonical hydra");
assert(hydra.traitsZh.some(r=>r.t.includes("一回合中受到至少25傷害")));
assert(hydra.bodyZh.includes("一回合中受到至少25傷害"));
const beans=c.window.ZIZI_5R_MAGIC_ITEMS_ZH["bag-of-beans|xdmg"];
assert(beans.bodyZh.includes("擲骰隨機決定"));
assert(!/回閤|骰骰子/.test(JSON.stringify({hydra,beans})));
console.log("PASS precise creature and magic item text corrections");
