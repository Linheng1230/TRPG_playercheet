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

// Additional source-reviewed expansion rules: explicit subject, separate choices and readable slot table.
const byKey=k=>rules[k].split(/（(?:AU|RTHW)：/)[0];
const fury=byKey("遊俠|空洞守衛|荒野之怒|3");
assert.match(fury,/消耗一次宿敵獵殺使用次數/);
assert.match(fury,/以遊俠為中心.{0,10}10 呎/);
assert.match(fury,/遊俠的下一個回合開始/);
const rot=byKey("遊俠|空洞守衛|腐朽與暴虐|11");
assert.match(rot,/削弱（Sap）|削弱（Sap\)/); // The full raw rule contains the second language in parentheses.
assert.match(rot,/減速（Slow）/);
const grave=byKey("牧師|墳墓領域|歸墓之途|3");
assert.match(grave,/消耗一次引導神力使用次數/);
assert.match(grave,/攻擊檢定及豁免檢定具有劣勢/);
const reaper=byKey("牧師|墳墓領域|生命收割|17");
assert.match(reaper,/恢復等於牧師等級的兩倍的生命值/);
assert.match(reaper,/完成短休或長休/);
const arrow=byKey("戰士|奧術射手|奧術箭矢|7");
assert.equal(arrow.split("\n").filter(x=>/^(暗影|開鎖|藤蔓)：/.test(x)).length,3);
assert.match(arrow,/消耗一次回氣使用次數/);
assert.match(arrow,/不會恢復生命值/);
const stone=byKey("法師|變化系|精進變化石|10");
assert.match(stone,/消耗法術位施展變化學派法術/);
assert.match(stone,/以法師自己為目標/);
const monk=byKey("武僧|神秘武者|神秘施法|3");
assert.match(monk,/感知是你的施法屬性/);
assert.equal(monk.split("\n").filter(x=>/^\d+(?:–\d+)? 級：/.test(x)).length,7);
assert.match(monk,/19–20 級：4 個一環、3 個二環、3 個三環、1 個四環/);
console.log("PASS 7 expansion rule subjects, effects and complete slot rows");
