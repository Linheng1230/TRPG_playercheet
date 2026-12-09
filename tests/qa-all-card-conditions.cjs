"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const path=require("node:path"),root=path.resolve(__dirname,"..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const source=read("index.html"),context=vm.createContext({
 S:{ruleset:"2024"},escFeatureHTML:s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),
 spellConditionRefs14:new Map()
});
context.window=context;
const run=s=>vm.runInContext(s,context);
run(source.slice(source.indexOf("let featureSemanticRe5R="),source.indexOf("function featureTipHTML(")));
run(source.slice(source.indexOf("const COMBAT_CONDITIONS_5R="),source.indexOf("let combatConditionFilter5R=")));
for(const f of ["feature-5r-full-rules","feat-5r-full-rules","species-5r-full-rules","magic-items-5r-zh","creatures-5r-zh"])
 run(read("assets/data/"+f+".js"));
const ids=html=>Array.from(html.matchAll(/data-rule-condition="([^"]+)"/g),m=>m[1]);
const card=(raw,opts)=>{context.raw=raw; context.opts=opts; return run("conditionCardsHTML5R(raw,opts)");};
const unique=(html)=>assert.equal(new Set(ids(html)).size,ids(html).length);
const check=(raw,expected,opts)=>{const html=card(raw,opts);assert.deepEqual(ids(html),expected);unique(html);};
check(context.ZIZI_5R_FULL_FEATURE_RULES["武僧||震懾打擊|5"],["stunned"]);
check(context.ZIZI_5R_FEAT_RULES.poisoner.text,["poisoned"]);
check(context.ZIZI_5R_SPECIES_RULES["矮人|矮人韌性"],["poisoned"]);
const fear=card(context.ZIZI_5R_SPECIES_RULES["半身人|勇氣"]);
assert.match(fear,/<summary class="rule-em rule-em-condition"[^>]*>恐慌<\/summary>/);
assert.match(fear,/<strong class="rule-em rule-em-check">檢定<\/strong><strong class="rule-em rule-em-disadvantage">劣勢<\/strong>/);
const paragraphs=[...fear.matchAll(/<p>(.*?)<\/p>/g)].map(m=>m[1].replace(/<[^>]+>/g,""));
assert.equal(paragraphs.length,2);
assert.deepEqual(paragraphs,Array.from(run('COMBAT_CONDITIONS_5R.find(row=>row[1]==="Frightened").slice(2,4)')));
check(context.ZIZI_5R_CREATURES_ZH["giant-frog|xmm"].actionsZh[1].t,["prone","blinded","restrained","grappled"]);
assert(context.ZIZI_5R_MAGIC_ITEMS_ZH["wand-of-paralysis|xdmg"].sectionsZh.some(x=>ids(card(x.t)).includes("paralyzed")));
check("不省人事、麻痹、失明、失聰、力竭、受擒。",["blinded","grappled","unconscious","deafened","exhaustion","paralyzed"]);
check("目標在一分鐘內保持隱形。",["invisible"]);
check("grappled / invisible",["grappled","invisible"],{conditionList:true});
for(const falsePositive of ["毒素傷害和火焰傷害","施展高等隱形術","看見隱形感應器","創造隱形的牆","<span title='中毒'>5 點毒素傷害</span>"])
 check(falsePositive,[]);
context.S.ruleset="2014";
const legacy=card("免疫中毒和力竭。");
assert.match(legacy,/basic-rules-2014\/appendix-a-conditions#Poisoned/);
assert.doesNotMatch(legacy,/<p>|br-2024/);
const modernCatalog=card("目標陷入麻痺。",{edition:"2024"});
assert.match(modernCatalog,/br-2024\/rules-glossary#ParalyzedCondition/);
assert.equal(context.S.ruleset,"2014");
const data=[
 ...Object.values(context.ZIZI_5R_FULL_FEATURE_RULES),...Object.values(context.ZIZI_5R_FEAT_RULES).map(x=>x.text),
 ...Object.values(context.ZIZI_5R_SPECIES_RULES),
 ...Object.values(context.ZIZI_5R_MAGIC_ITEMS_ZH).flatMap(x=>(x.sectionsZh||[]).map(y=>y.t)),
 ...Object.values(context.ZIZI_5R_CREATURES_ZH).flatMap(x=>Object.values(x).filter(Array.isArray).flat().map(y=>y.t).filter(Boolean))
];
for(const raw of data)unique(card(raw));
console.log("ALL_CARD_CONDITIONS_PASS",JSON.stringify({sourceSections:data.length,sectionsWithCards:data.filter(raw=>!!card(raw)).length}));
