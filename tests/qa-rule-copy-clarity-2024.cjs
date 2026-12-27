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

// Phantom and Arcana Domain: explicit choices, actors and effects, including runtime aliases.
const phantomKeys=[["亡者低語",3,"亡者低語"],["墓園哀嚎",3,"墓穴哀嚎"],["逝者信物",9,"亡者信物"],["死亡之聲",9,"死亡之聲"],["幽魂漫步",13,"幽靈步"],["死亡之友",17,"死亡之友"]];
for(const [name,level,alias] of phantomKeys)assert.equal(context.window.ZIZI_5R_SUBCLASS_EXPANSION.rules["遊蕩者|幻影|"+alias+"|"+level],rules["遊蕩者|鬼魅|"+name+"|"+level],name+" alias must expose same complete wording");
const tokens=byKey("遊蕩者|鬼魅|逝者信物|9");
assert.equal(tokens.split("\n").filter(x=>/^(死亡喪鐘|生命精華|靈魂詢問|取得信物)：/.test(x)).length,4);
assert.match(tokens,/不消耗法術位及任何施法成分/);
assert.match(byKey("遊蕩者|鬼魅|墓園哀嚎|3"),/擲出.*偷襲傷害骰數量的一半（向上取整）/);
assert.match(byKey("遊蕩者|鬼魅|死亡之聲|9"),/不消耗法術位及任何施法成分/);
const ghost=byKey("遊蕩者|鬼魅|幽魂漫步|13");
assert.match(ghost,/遊蕩者自己的回合結束時/);
assert.equal(ghost.split("\n").filter(x=>/^(飛行|朦朧形體|虛體移動)：/.test(x)).length,3);
const modify=byKey("牧師|奧秘領域|奧秘引導|3");
assert.equal(modify.split("\n").filter(x=>/^(強化法術|頑固法術)：/.test(x)).length,2);
assert.match(modify,/2d8 \+ 牧師等級/);
assert.match(modify,/從該生物的第一次豁免結果減去擲出的數值/);
for(const [name,lv,alias] of [["奧秘引導",3,"魔力改造"],["法術破除",6,"驅散回復"],["奧秘精通",17,"魔法精通"]])assert.equal(context.window.ZIZI_5R_SUBCLASS_EXPANSION.rules["牧師|奧秘領域|"+alias+"|"+lv],rules["牧師|奧秘領域|"+name+"|"+lv],name+" alias must match canonical");
console.log("PASS Phantom and Arcana Domain explicit effect labels and aliases");

// Resource abbreviations should be explicit on newborn player rule cards;
// retain standard AC/HP tokens after their full name for stat block parsers.
const beast=rules["遊俠|獸王|原初夥伴|3"];
assert.equal((beast.match(/護甲等級 AC 13\+/g)||[]).length,3);
assert.equal((beast.match(/生命值 HP [45]\+/g)||[]).length,3);
assert.equal((beast.match(/熟練加值等於遊俠的熟練加值/g)||[]).length,3);
assert.match(rules["野蠻人||不滅之怒|11"],/體質豁免檢定（初始難度為10）/);
assert.match(rules["德魯伊||德魯伊語|1"],/難度為15的智力（調查）檢定/);
const partner=rules["邪術師|殘影宗主|殘影夥伴|3"];
assert.match(partner,/護甲等級：13＋邪術師的魅力調整值/);
assert.match(partner,/生命值上限：4＋邪術師等級×4/);
assert.match(rules["遊俠|極境行者|獵人之霜|3"],/臨時生命值等於1d10＋遊俠等級/);
assert.match(rules["遊俠|極境行者|堅韌魂意|7"],/被選中的每名生物各自恢復等於1d10＋遊俠等級的生命值/);
assert.match(rules["戰士|旗手|團體恢復|3"],/每名被選中的盟友恢復等於1d4＋戰士等級的生命值/);
assert.match(context.window.ZIZI_5R_SPECIES_RULES["侏儒|侏儒血統"],/護甲等級為5、生命值為1/);
console.log("PASS explicit armor class, hit points and proficiency descriptions in eight feature/species rules");

for(const [k,v] of Object.entries(rules))assert(!/回閤/.test(v),k+" malformed turn word");

// Repeated tokens and compressed target names must not obscure a player rule.
assert(rules["吟遊詩人|魅音學院|激勵斗篷|3"].includes("詩人激勵骰擲出結果的兩倍"));
assert(!rules["武僧|四象之道|四象神通|17"].includes("造成的的"));
assert(rules["邪術師|不死宗主|靈魂投射|14"].includes("穿過生物和物件"));
assert(!rules["吟遊詩人||施法|1"].includes("人心的的"));

// Both 5R names must resolve to the same reviewed RTHW wording, never legacy text.
const rthwPairs=[
 ["遊俠|空洞守衛|飢渴之力|7","遊俠|空洞守望者|饑渴之力|7",["遊俠的體質豁免","遊俠恢復1d10＋遊俠的感知調整值"]],
 ["遊俠|空洞守衛|腐朽與暴虐|11","遊俠|空洞守望者|腐朽與暴力|11",["荒野之怒啟用期間","額外套用削弱（Sap）或減速（Slow）"]],
 ["邪術師|不死宗主|恐懼形態|3","邪術師|亡靈宗主|恐怖形態|3",["該目標對契術師陷入恐慌狀態","契術師的下一個回合結束"]],
 ["邪術師|不死宗主|靈魂投射|14","邪術師|亡靈宗主|至高恐懼|14",["鈍擊、穿刺、揮砍傷害","契術師自己的回合結束","1d10點力場傷害"]],
 ["術士|幽影術法|幽影形態|18","術士|暗影術法|幽影形態|18",["術士自己的回合結束","只恢復使用次數"]]
];
for(const [stored,alias,phrases] of rthwPairs){
 const text=rules[stored];assert.equal(context.window.ZIZI_5R_SUBCLASS_EXPANSION.rules[alias],text,alias+" describes a different rule");
 phrases.forEach(p=>assert(text.includes(p),stored+" missing "+p));assert(text.includes("完整官方原文待核"),"candidate status must remain clear");
}

vm.runInNewContext(fs.readFileSync(require("node:path").resolve(__dirname,"../assets/data/maneuvers-5r.js"),"utf8"),context);
const maneuvers=context.window.ZIZI_5R_MANEUVERS;
assert(maneuvers["突刺攻擊"].includes("本回合中直線移動至少5呎"));
assert(maneuvers["格擋"].includes("卓越骰的擲骰結果＋你的力量或敏捷調整值"));
for(const k of ["戰士|靈能武士|防護力場|3","戰士|靈能武士|靈能打擊|3"])assert(rules[k].includes("擲靈能骰的結果加你的智力調整值"),k);
assert(!/回閤|骰骰值|骰骰出的/.test(JSON.stringify({maneuvers,rules})));
console.log("PASS precise Battle Master and Psi Warrior dice wording");
