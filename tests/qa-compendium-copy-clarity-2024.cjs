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

// Confirmed 2024 MM distance parity: the origin matters for successful Engulf.
const bronze=localized["adult-bronze-dragon|xmm"];
const thunderclap=bronze.legendaryZh.find(r=>r.h==="鳴雷破");
const cube=localized["gelatinous-cube|xmm"];
const engulf=cube.actionsZh.find(r=>r.h==="吞沒");
const distanceChecks=[
  [thunderclap.t.includes("青銅龍90呎內可見")||thunderclap.t.includes("青銅龍可見且距離青銅龍90呎內"),"Adult Bronze Dragon Thunderclap: 90 ft from dragon"],
  [engulf.t.includes("距離方塊5呎內的一處未佔據空間"),"Gelatinous Cube Engulf: success space within 5 ft of the cube"],
  [bronze.bodyZh.includes(thunderclap.t)&&cube.bodyZh.includes(engulf.t),"Flattened detail matches structured rule"],
];
assert.deepEqual(distanceChecks.filter(([ok])=>!ok).map(([,why])=>why),[]);
console.log("PASS 2024 Bronze Dragon Thunderclap and Gelatinous Cube Engulf origins");
const erinyes=localized["erinyes|xmm"];
assert(erinyes.traitsZh.some(r=>r.h==="魔法繩索"&&r.t.includes("魔繩距離罪魔至少5呎達1小時或更久")));
assert(erinyes.bodyZh.includes("魔繩距離罪魔至少5呎達1小時或更久"));
assert(!JSON.stringify(erinyes).includes("優勢優勢"));
console.log("PASS Erinyes Magic Rope threshold and Magic Resistance wording");

// XDMG source parity: area (square feet), interior dimensions, and ground targets.
const magic=c.window.ZIZI_5R_MAGIC_ITEMS_ZH;
const solvent=magic["universal-solvent|xdmg"], bag=magic["bag-of-holding|xdmg"], whelm=magic["whelm|xdmg"];
const itemChecks=[
  [solvent,"每盎司萬溶劑將立刻溶解它接觸到的至多1平方呎的粘合劑"],
  [bag,"內部約為長2呎、寬2呎、深4呎"],
  [bag,"以傳送門為中心、半徑10呎的球狀區域"],
  [whelm,"你選擇的每名距離撞擊點60呎內且位於地面上的生物"],
  [whelm,"那道法術直到次日黎明前都無法再次透過此武器施展"],
];
assert.deepEqual(itemChecks.filter(([r,phrase])=>!r.bodyZh.includes(phrase)||!r.sectionsZh.some(s=>s.t.includes(phrase))).map(([,phrase])=>phrase),[]);
console.log("PASS XDMG item dimensions, origin and per-spell limits");

// Six 2024 creature defense fields with nested metadata or cross-references.
// Official 2024 Basic Rules and licensed 2024 MM stat blocks; conditions remain explicit.
const conditionalDefenses=[
  ["vampire-familiar|xmm","conditionImmune","Charmed (except from its vampire master)","魅惑（吸血鬼尊長施加的魅惑除外）"],
  ["archmage|xmm","conditionImmune","Charmed (with Mind Blank)","魅惑（心靈屏障生效時）"],
  ["rakshasa|xmm","vulnerable","Piercing damage from weapons wielded by creatures under the effect of Bless","受祝福術影響的生物以武器造成的穿刺傷害"],
  ["half-dragon|xmm","resist","Damage type chosen for the Draconic Origin trait below","龍族起源特性所指定的傷害類型（地城主選擇）"],
  ["juvenile-shadow-dragon|xmm","resist","See Living Shadow","身處微光光照或黑暗時，對力場、心靈及光耀以外的傷害具有抗性（活體幽影）"],
  ["shadow-dragon|xmm","resist","See Living Shadow","身處微光光照或黑暗時，對力場、心靈及光耀以外的傷害具有抗性（活體幽影）"],
];
assert.deepEqual(conditionalDefenses.filter(([id,key,en,zh])=>english.find(x=>x.id===id)[key]!==en||localized[id][key+"Zh"]!==zh).map(([id,key])=>id+" "+key),[]);
console.log("PASS six conditional creature defense fields, English and Traditional Chinese");
