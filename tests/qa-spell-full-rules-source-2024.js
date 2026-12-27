"use strict";
/* Narrow 2024 full-rule source gate. Tests the actual generated canonical text,
 * plus pure producer functions with a synthetic table fixture. No local D: access,
 * no second spell-rules catalog, and no claim of upstream snapshot regeneration.
 */
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs"),crypto=require("node:crypto");
const {spawnSync}=require("node:child_process");
require("../assets/data/spell-rules-2024.js");
const rules=globalThis.SPELLS_2024_FULL_RULES;
const normalizedCanonical=fs.readFileSync(path.resolve(__dirname,"../assets/data/spell-rules-2024.js"),"utf8").replace(/\r\n/g,"\n");
const canonicalSha256=crypto.createHash("sha256").update(normalizedCanonical,"utf8").digest("hex");
// CI has no Windows 5RTools snapshot. Pin the exact output bytes instead of
// falsely claiming to rebuild from unavailable source; the AST producer
// fixture below remains hermetic, while local pre-release runs --check.
assert.equal(canonicalSha256,"2181ea108243840116f51ab8b847bc6e994199f16640ee6a1a3768f563a4ab59","Canonical 2024 rule projection SHA drift");
require("../assets/data/spells-phb-2024.js");
assert.equal(globalThis.SPELLS_2024_SOURCE.sha256,"9a45afaea0ad571011fb80b7af80c17a2aa1d321d39c4cb96dbf2d73f43ad0ea","PHB2024 source snapshot identity drift");
assert.equal(Object.keys(rules).length,391,"PHB2024 canonical full-rule count");
// New-player geometry: 5R cube/cone/emanation vs chosen point, and timing.
const geometryClarity={
 "thunderwave":["邊長15呎","3×3格","立方體的一個面","包含友軍","2d8","推離10呎","不被推離"],
 "arms-of-hadar":["從你所佔空間向四周延伸10呎","包含友軍","2d6","其下一回合開始前"],
 "burning-hands":["選定方向","長15呎的錐形","最遠端寬15呎","包含友軍","3d6"],
 "color-spray":["長15呎的錐形","最遠端寬15呎","包含友軍","你下一回合結束"],
 "create-or-destroy-water":["邊長30呎","6×6格"],
 "entangle":["邊長20呎","4×4格","只在施法當下","除你之外","困難地形"],
 "faerie-fire":["邊長20呎","4×4格","包含友軍"],
 "fog-cloud":["半徑20呎","直徑40呎"],
 "grease":["邊長10呎","2×2格","進入該區域","結束其回合"],
 "hail-of-thorns":["原本被命中的目標","以該目標為基準","包含友軍"],
 "ice-knife":["無論命中或未命中","原目標5呎內","包含友軍","豁免成功則不受寒冷傷害"],
 "purify-food-and-drink":["半徑5呎","直徑10呎"],
 "silent-image":["長、寬、高均不超過15呎"],
 "sleep":["半徑5呎","直徑10呎","只影響你選擇的生物"],
 "thunderous-smite":["額外受到2d6","豁免失敗才","推離10呎"],
 "alarm":["邊長不大於20呎","4×4格"]
};
for(const [id, cues] of Object.entries(geometryClarity))
 for(const cue of cues) assert(rules[id].includes(cue),id+" geometry/timing clarity missing: "+cue);
const featureScope={window:{}};
require("node:vm").runInNewContext(fs.readFileSync(path.resolve(__dirname,"../assets/data/feature-5r-full-rules.js"),"utf8"),featureScope);
const sea=featureScope.window.ZIZI_5R_FULL_FEATURE_RULES["德魯伊|海洋結社|怒海之潮|3"];
for(const cue of ["首次啟動","立即","不需額外附贈動作","後續回合","不需再消耗荒野變形","豁免失敗","最少1顆","豁免成功則不受傷，也不被推離"])
 assert(sea.includes(cue),"Circle of Sea timing missing: "+cue);
const land=featureScope.window.ZIZI_5R_FULL_FEATURE_RULES["德魯伊|大地結社|大地援助|3"];
for(const cue of ["60呎內的一點","以該點為中心","半徑10呎","直徑20呎","你選擇的生物","一名生物恢復","2d6","3d6","4d6"])
 assert(land.includes(cue),"Land's Aid clarity missing: "+cue);
// Source location must be explicit per shape, not a generic mistranslation.
// 魔源點 is a Sorcerer resource label and is deliberately preserved.
for(const [id,text] of Object.entries(rules))assert(!/(?<!魔)源點/u.test(text),id+" unexplained origin term");
for(const [id,text] of Object.entries(featureScope.window.ZIZI_5R_FULL_FEATURE_RULES))assert(!/(?<!魔)源點/u.test(text),id+" unexplained origin term");
for(const [file,globalName] of [["magic-items-5r-zh.js","ZIZI_5R_MAGIC_ITEMS_ZH"],["creatures-5r-zh.js","ZIZI_5R_CREATURES_ZH"]]){
 const scope={window:{}};require("node:vm").runInNewContext(fs.readFileSync(path.resolve(__dirname,"../assets/data",file),"utf8"),scope);
 for(const [id,row] of Object.entries(scope.window[globalName]))assert(!/(?<!魔)源點/u.test(JSON.stringify(row)),id+" unexplained origin term");
}


for(const cue of [
  "吉兆（好結果）","凶兆（壞結果）",
  "吉凶參半（好壞兼有）","無吉無凶（既不好也不壞）"
]) assert(rules.augury.includes(cue),"Augury omens table row omitted: "+cue);
assert(rules.augury.includes("30分鐘")&&rules.augury.includes("25%"),"Augury mechanics drift");
assert(rules["locate-animals-or-plants"].includes("5哩範圍內存在"),"Locate spell lacks official five-mile condition");
assert(!rules["locate-animals-or-plants"].includes("5裡記憶體在"),"Broken 5RTools token reintroduced");
assert(rules["animal-messenger"].includes("25個詞"),"Animal Messenger message limit must be 25 words");
assert(!rules["animal-messenger"].includes("二十五個單次"),"Broken message unit reintroduced");
assert(rules["animal-messenger"].includes("魅力豁免"),"Animal Messenger target saving throw changed");

assert(rules["summon-beast"].includes("傷害\uff1a1d8+4+\u6cd5\u8853\u74b0\u968e\u7684\u7a7f\u523a\u50b7\u5bb3"),"Summon Beast damage type/label drift");
assert(!rules["summon-beast"].includes("\u547d\u4e2d\uff1a1d8+4"),"Damage dice mislabeled as attack roll");
assert(rules["summon-beast"].includes("\u7121\u9700\u6d88\u8017\u4f60\u7684\u52d5\u4f5c\u6216\u9644\u8d08\u52d5\u4f5c"),"Command must not consume player action");

assert(rules["summon-beast"].includes("\u667a\u529b 4\uff08-3\uff09"),"2024 Bestial Spirit Intelligence drift");
for (const cue of ["\u908a\u95775\u544e", "4d4\u9ede\u63ee\u780d\u50b7\u5bb3", "\u751f\u7269\u9032\u5165\u8a72\u5340\u57df", "\u5728\u8a72\u5340\u57df\u5167\u7d50\u675f\u5176\u56de\u5408", "\u79fb\u5165\u751f\u7269\u6240\u5360\u64da\u7684\u7a7a\u9593", "\u6bcf\u56de\u5408\u6700\u591a\u53d7\u5230\u4e00\u6b21", "\u9b54\u6cd5\u52d5\u4f5c", "\u50b3\u9001\u81f3\u591a30\u544e", "\u589e\u52a02d4"]) assert(rules["cloud-of-daggers"].includes(cue), "Cloud of Daggers mechanic missing: "+cue);
for (const bad of ["\u4e00\u56de\u95a4", "\u79fb\u52d5\u5230\u4e00\u540d\u751f\u7269\u5340\u57df\u5167"]) assert(!rules["cloud-of-daggers"].includes(bad), "Cloud of Daggers broken wording: "+bad);
// 2024 spell display must explain the stat-block abbreviations while preserving
// exact numeric tokens used by the compact preview and derived summon cards.
const summonStatIds=["find-steed","summon-beast","giant-insect","summon-aberration","summon-construct","summon-elemental","animate-objects","summon-celestial","summon-dragon","summon-fiend"];
for(const id of summonStatIds){
 assert.match(rules[id],/護甲等級 AC +\d+/,id+" missing explicit armor label");
 assert.match(rules[id],/生命值 HP +\d+/,id+" missing explicit hit point label");
}
for(const id of [...summonStatIds,"summon-fey","summon-undead"])assert.match(rules[id],/熟練加值等(?:於|同於)你的熟練加值/,id+" missing explicit proficiency scaling");
for(const id of ["hex","hunters-mark"])assert(rules[id].includes("生命值降至0"),id+" unclear zero hit point trigger");
assert(rules["dispel-magic"].includes("檢定難度 DC 10+目標法術環階"));
assert(rules["contact-other-plane"].includes("難度 DC15 的智力豁免"));
assert(rules.earthquake.includes("難度 DC20 的力量（運動）檢定"));
assert(rules.maze.includes("難度 DC20 的智力（調查）檢定"));
// Taiwan localization: preserve the actual imperial distances and repair the
// upstream token corruption without deleting timing or object conditions.
for(const [id,cue] of Object.entries({
 "alarm":"不超過 1 哩","find-steed":"心靈感應1哩（僅對你生效）","phantom-steed":"每小時可行進13哩",
 "commune-with-nature":"3哩內","mirage-arcane":"邊長至多1哩的方形區域","sequester":"目標周圍1哩範圍內",
 "shatter":"法術範圍內未被任何生物穿戴或攜帶的非魔法物件","command":"目標在自己的下一回合必須依照命令行動","find-familiar":"依照你的命令行動","speak-with-plants":"依照你的簡單命令行動"
}))assert(rules[id].includes(cue),id+" missing corrected phrase "+cue);
for(const [id,v] of Object.entries(rules))assert(!/(?:\d+|[一二三四五六七八九十]+)\s*裡|回閤|記憶體在|命令列事/.test(v),id+" corrupted unit or turn wording");
const summonDamageLabels={"summon-beast":1,"find-steed":1,"summon-fey":1,"summon-undead":3,"giant-insect":2,"summon-aberration":3,"summon-construct":1,"summon-elemental":1,"animate-objects":1,"summon-celestial":2,"summon-dragon":1,"summon-fiend":3};
for(const [id,count] of Object.entries(summonDamageLabels)){
 assert.equal((rules[id].match(/\u50b7\u5bb3\uff1a\s*\d+d\d+/g)||[]).length,count,"Damage dice labels: "+id);
 assert(!/\u547d\u4e2d\uff1a\s*\d+d\d+/.test(rules[id]),"Ambiguous damage dice label: "+id);
}
assert(!rules["summon-undead"].includes("\u6050\u614c}"),"Broken condition marker");

assert(rules["summon-celestial"].includes("\u653b\u64ca\u76ee\u6a1910\u544e\u5167"),"Radiant Mace target-relative distance drift");
assert(rules["animate-objects"].includes("1d4+3\uff08\u4e2d\u578b\u6216\u66f4\u5c0f\uff09"),"Animated Object size label");
// 2024 Animate Objects uses Medium or smaller, not only Medium/Small.
assert(rules["animate-objects"].includes("中型或更小的目標計為一個物件"));
assert(rules["animate-objects"].includes("每個活化物件在戰鬥中與你共用先攻值"));
assert(rules["animate-objects"].includes("2d6+3+你的施法屬性調整值"));
assert(!rules["glyph-of-warding"].includes("已準備的的"));
assert(rules["glyph-of-warding"].includes("感知（察覺）檢定")); // 2024, not 2014 Investigation.
assert(!rules["summon-fey"].includes("魅惑}"));
// Official PHB errata p.240 and p.315 (2026-12-02).
assert(rules["animal-shapes"].includes("你可見的自願生物"));
assert(rules["animal-shapes"].includes("首次變形的野獸形態"));
assert(rules["animal-shapes"].includes("剩餘的這些臨時生命值消失"));
assert(rules["animal-shapes"].includes("該目標使用附贈動作結束自身的變形"));
assert(rules["shapechange"].includes("挑戰等級不得高於你的等級或挑戰等級"));
assert(rules["shapechange"].includes("生命值、生命骰、各項熟練"));
assert(!rules["animal-shapes"].includes("目標失去所有臨時生命值時結束"));
assert(!rules["shapechange"].includes("@b"));
assert(!rules["shapechange"].includes("熟練}"));
const producerPython=String.raw`
import ast
import pathlib
import sys
file=pathlib.Path(sys.argv[1])
tree=ast.parse(file.read_text(encoding="utf-8"))
wanted={"flat","table_row_count","repair_verified_source_typos","apply_verified_post66_repair","expand_readable_save_outcome","expand_readable_stat_labels","repair_verified_readability_typos","clean"}
nodes=[node for node in tree.body if isinstance(node,ast.Assign) and any(isinstance(target,ast.Name) and target.id=="VERIFIED_POST66_REPAIRS" for target in node.targets)]
nodes+=[node for node in tree.body if isinstance(node,ast.FunctionDef) and node.name in wanted]
assert {node.name for node in nodes if isinstance(node,ast.FunctionDef)}==wanted, "Source builder functions missing"
import re,html,types
scope={"re":re,"html":html,"cc":types.SimpleNamespace(convert=lambda value:value)}
exec(compile(ast.Module(body=nodes,type_ignores=[]),str(file),"exec"),scope)
flat=scope["flat"]
count=scope["table_row_count"]
repair=scope["repair_verified_source_typos"]
post66=scope["apply_verified_post66_repair"]
clean=scope["clean"]
expand=scope["expand_readable_save_outcome"]
for n in ("summon-dragon","summon-fiend","prismatic-spray","prismatic-wall"):
 assert expand(n,"成功：半傷。")== "成功：受到一半傷害。"
 assert expand(n,expand(n,"成功：半傷。")) == expand(n,"成功：半傷。")
assert expand("guidance","半傷") == "半傷"
stats=scope["expand_readable_stat_labels"]
raw_stats="AC 11+法術環階 HP 20+每環10點 PB等於你的熟練加值"
fixed_stats="護甲等級 AC 11+法術環階 生命值 HP 20+每環10點 熟練加值等於你的熟練加值"
assert stats("summon-beast",raw_stats)==fixed_stats
assert stats("summon-beast",fixed_stats)==fixed_stats
assert stats("guidance",raw_stats)==raw_stats
assert stats("hex","若HP降至0")=="若生命值降至0"
localize=scope["repair_verified_readability_typos"]
assert localize("find-steed","心靈感應1裡")=="心靈感應1哩"
assert localize("find-steed","心靈感應1哩")=="心靈感應1哩"
assert localize("hex","某一回閤中")=="某一回合中"
assert localize("sequester","目標周圍 1 裡範圍內或目標周圍1裡範圍內")=="目標周圍1哩範圍內或目標周圍1哩範圍內"
assert localize('animate-objects','中型或小型目標計為一個物件 你以該法術活化的每名生物都是你的盟友（對你的其它盟友亦是如此）。它在戰鬥中使用你的先攻，並在你的回合結束後立即進行其回合。 如果你不發令，它將執行迴避動作且只會為躲避危險而移動。 2d6+3+你的施法調整值（大型）或2d12+3+你的施法調整值（巨型）')=='中型或更小的目標計為一個物件 每個活化物件都是你及你的其他盟友的盟友。每個活化物件在戰鬥中與你共用先攻值，並在你的回合結束後立即進行自己的回合。 若你未對某個活化物件下達指令，該活化物件執行迴避動作，且只會為躲避危險而移動。 2d6+3+你的施法屬性調整值（大型）或2d12+3+你的施法屬性調整值（巨型）'
assert localize('animate-objects','中型或更小的目標計為一個物件 每個活化物件都是你及你的其他盟友的盟友。每個活化物件在戰鬥中與你共用先攻值，並在你的回合結束後立即進行自己的回合。 若你未對某個活化物件下達指令，該活化物件執行迴避動作，且只會為躲避危險而移動。 2d6+3+你的施法屬性調整值（大型）或2d12+3+你的施法屬性調整值（巨型）')=='中型或更小的目標計為一個物件 每個活化物件都是你及你的其他盟友的盟友。每個活化物件在戰鬥中與你共用先攻值，並在你的回合結束後立即進行自己的回合。 若你未對某個活化物件下達指令，該活化物件執行迴避動作，且只會為躲避危險而移動。 2d6+3+你的施法屬性調整值（大型）或2d12+3+你的施法屬性調整值（巨型）'
assert localize('glyph-of-warding','已準備的的三環 設定為隻影響異怪')=='已準備的三環 設定為只影響異怪'
assert localize('glyph-of-warding','已準備的三環 設定為只影響異怪')=='已準備的三環 設定為只影響異怪'
assert localize('summon-fey','免疫：魅惑}')=='免疫：魅惑'
assert localize('summon-fey','免疫：魅惑')=='免疫：魅惑'
try: localize("find-steed","unknown source")
except ValueError: pass
else: raise AssertionError("Must reject unexpected source drift")


fixture=[{"entries":[{"type":"table","rows":[
 ["吉兆","好結果"],
 {"row":["凶兆","壞結果"]},
 ["吉凶參半","好壞兼有"],
 ["無吉無凶","既不好也不壞"]
]}]}]
rendered=" ".join(flat(fixture))
assert count(fixture)==4, "Table count gate failed"
assert flat(fixture,False)==[], "Scoped table flatten must not silently change 9 unrelated spell descriptions"
for item in ("吉兆：好結果","凶兆：壞結果","吉凶參半：好壞兼有","無吉無凶：既不好也不壞"):
 assert item in rendered, "Table row collapsed: "+item
source1="如果5裡記憶體在該類生物或植物"
fixed1="如果5哩範圍內存在該類生物或植物"
assert repair("locate-animals-or-plants",source1)==fixed1
assert repair("locate-animals-or-plants",fixed1)==fixed1
source2="一段不超過二十五個單次的資訊" + " 50\u88e1 25\u88e1"
fixed2="一則不超過25個詞的訊息" + " 50\u54e9 25\u54e9"
assert repair("animal-messenger",source2)==fixed2
assert repair("animal-messenger",fixed2)==fixed2
for spell,changes in scope["VERIFIED_POST66_REPAIRS"].items():
 original=" ".join(before for before,after in changes)
 corrected=post66(spell,original)
 for previous,replacement in changes:
  assert replacement in corrected,spell+" verified source correction missing"
  assert post66(spell,corrected)==corrected,spell+" corrected source should be stable"
  try: post66(spell,"unexpected upstream wording")
  except ValueError: pass
  else: raise AssertionError(spell+" must fail closed on source drift")
assert clean("5\u5c3a")=="5\u544e", "Taiwan feet normalization drift"
assert clean("\u5c3a\u5bf8")=="\u5c3a\u5bf8", "Ordinary size must not become feet"
for name in ("augury","locate-animals-or-plants","animal-messenger"):
 try: repair(name,"different upstream wording")
 except ValueError: pass
 else: raise AssertionError(name+" failed to block unreviewed upstream drift")
assert repair("guidance","unchanged")=="unchanged"
print("PHB2024_PRODUCER_TABLE_AND_SOURCE_DRIFT_PASS")
`;
const builder=path.resolve(__dirname,"../scripts/build-5r-spell-rules.py");
const runners=process.platform==="win32"?["py","python"]:["python3","python"];
let output;
for(const runner of runners){
 const result=spawnSync(runner,["-c",producerPython,builder],{encoding:"utf8",maxBuffer:1024*1024});
 if(result.error?.code==="ENOENT")continue;
 if(result.error)throw result.error;
 assert.equal(result.status,0,runner+" generator QA failed:\n"+result.stderr+"\n"+result.stdout);
 output=result.stdout.trim();
 break;
}
assert(output,"Python 3 unavailable: producer QA could not be run");
assert(output.includes("PHB2024_PRODUCER_TABLE_AND_SOURCE_DRIFT_PASS"));
console.log("PHB2024_CANONICAL_PIN_AND_PRODUCER_UNIT_PASS",JSON.stringify({
 canonicalRuleCount:391,changedRules:["augury","locate-animals-or-plants","animal-messenger"],
 tableRows:4,sourceDriftFailClosed:true,sourceSnapshotRebuilt:false,canonicalSha256,producerCheck:output
}));
