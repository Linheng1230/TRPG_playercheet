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

// Actor names come from the displayed creature, not the red-dragon template.
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"../assets/data/creatures-5r.js"),"utf8"),c);
const localized=c.window.ZIZI_5R_CREATURES_ZH, english=c.window.ZIZI_5R_CREATURES;
let dragons=0;
for(const x of english){const r=localized[x.id],p=x.legendary?.find(a=>a.h==="Pounce"&&a.t==="The dragon moves up to half its Speed, and it makes one Rend attack.");if(!p||!r?.nameZh?.endsWith("龍")||!x.id.endsWith("|xmm"))continue;const name=r.nameZh.replace(/^(成年|遠古)/,"");const row=r.legendaryZh.find(a=>a.h==="猛撲");assert(row&&row.t.startsWith(name+"移動至多等於其速度一半的距離"),x.id+" must act under its own name");assert(r.bodyZh.includes(row.t),x.id+" flattened text must match");dragons++;}
assert(dragons>=16,"pounce actor coverage");
const silver=localized["ancient-silver-dragon|xmm"];assert(silver.spellcastingZh.some(a=>a.t.startsWith("銀龍施展以下一道法術")));
assert(silver.bodyZh.includes("銀龍施展以下一道法術"));
for(const id of ["adult-copper-dragon|xmm","ancient-copper-dragon|xmm"]){const r=localized[id];assert(r.legendaryZh.some(a=>a.t.includes("D20 檢定中承受等量減值")));assert(!JSON.stringify(r).includes("檢定檢定"));}
assert(!JSON.stringify(localized["aboleth|xmm"]).includes("生物。。豁免"));
const cloak=c.window.ZIZI_5R_MAGIC_ITEMS_ZH["cloak-of-billowing|xdmg"];assert(cloak.bodyZh.includes("一個附贈動作令它"));assert(!JSON.stringify(cloak).includes("附贈動作動作"));
console.log("PASS own actor and consistent display for",dragons,"dragon Pounce records, Silver Dragon spellcasting and duplicate-word fixes");
