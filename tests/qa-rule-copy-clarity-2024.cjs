"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
let context={window:{}};for(const f of ["assets/data/feature-5r-full-rules.js","assets/data/subclass-expansion-2024.js"])vm.runInNewContext(fs.readFileSync(require("node:path").resolve(__dirname,"..",f),"utf8"),context);
const rules=context.window.ZIZI_5R_FULL_FEATURE_RULES;
const spirits=rules["吟遊詩人|靈魂學院|彼世之靈|3"],archer=rules["戰士|奧術射手|奧術射擊|3"];
assert.equal(spirits.split("\n").filter(x=>/^\d+ [^：]+：/.test(x)).length,12,"each spirit must have its own explicit named entry");
assert.match(spirits,/吟遊詩人的魅力調整值/);
assert.match(spirits,/每次擲出吟遊激勵骰/);
assert.match(spirits,/目標下一個回合結束/);
assert.match(spirits,/吟遊詩人的下一個回合/);
assert.match(spirits,/豁免成功的生物不會因此受到傷害/);
assert.equal(archer.split("\n").filter(x=>/^\d+ [^：]+：/.test(x)).length,8,"each Arcane Shot option must have its own named entry");
assert.match(archer,/8＋你的智力調整值＋你的熟練加值/);
assert.match(archer,/目標下一個回合結束/);
assert(!/[＋+−-]\s*(?:魅力|智力)(?!調整值)|(?<![A-Za-z0-9])[D](?![A-Za-z0-9])|半傷(?!害)/.test(spirits+" "+archer),"unexplained D and incomplete ability modifier");
assert.equal(context.window.ZIZI_5R_SUBCLASS_EXPANSION.rules["吟遊詩人|靈魂學院|彼岸之靈|3"],spirits,"same canonical wording in legacy expansion alias (5R only)");
console.log("PASS explicit actor, dice expressions, timing, 12 spirits and 8 shots");

// Scan each authoritative 5R text source for the high-confidence shorthand defects found in the corpus.
for(const f of ["assets/data/species-5r-full-rules.js","assets/data/feat-5r-full-rules.js","assets/data/active-options-5r-full-rules.js","assets/data/spell-rules-2024.js","assets/data/feature-5r-nested-choice-rules.js"])vm.runInNewContext(fs.readFileSync(require("node:path").resolve(__dirname,"..",f),"utf8"),context);
const shorthand=/(?:[＋+−-]\s*(?:魅力|力量|敏捷|體質|智慧|智力|感知)(?!調整值)|(?:[＝=＋+−-])\s*(?:熟練)(?!加值)|[＋+−-]\s*D(?![A-Za-z0-9])|(?<![A-Za-z0-9])D(?=[＋+−-]|力場|傷害|點|心靈)|半傷(?!害)|(?:\d|[０-９])HP\b|\bHP(?=[＋+−-]))/gu;
let count=0;
for(const [label,dict] of Object.entries({...context.window,SPELLS_2024_FULL_RULES:context.SPELLS_2024_FULL_RULES})){
 if(!["ZIZI_5R_FULL_FEATURE_RULES","ZIZI_5R_SPECIES_RULES","ZIZI_5R_FEAT_RULES","ZIZI_5R_ACTIVE_OPTION_RULES","ZIZI_5R_NESTED_CHOICE_RULES","SPELLS_2024_FULL_RULES"].includes(label))continue;
 for(const [k,v] of Object.entries(dict)){
  const texts=typeof v==="string"?[v]:[v?.text,v?.intro,...(v?.options||[]).map(o=>o.text)].filter(v=>typeof v==="string");
  for(const text of texts){count++;assert.equal(text.match(shorthand),null,label+" "+k+" ambiguous abbreviation");}
 }
}
console.log("PASS high-confidence abbreviation guard",count,"canonical 5R text records");
