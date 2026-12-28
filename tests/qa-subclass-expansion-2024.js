"use strict";
/* Canonical 2024 expansion coverage. Test the actual creator projection and
 * exact reviewed identities, not the retired src/name aliases in the fallback.
 * Candidate reference rules remain candidate, not licensed official text. */
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const fixture=require("./fixtures/expected-expansion-subclass-sources-2024.json");
function extract(start,next,context={}){
  const a=html.indexOf(start),b=html.indexOf(next,a+start.length);
  assert(a>=0&&b>a,"canonical source boundary changed: "+start);
  vm.runInNewContext(html.slice(a,b),context,{timeout:3000});
  return context;
}
const a=html.indexOf("const PROG_2024="),b=html.indexOf("const PHB14_FEATURES",a);
const prog=vm.runInNewContext(html.slice(a,b)+";JSON.stringify(PROG_2024)");
const projection=JSON.parse(prog);
global.window=globalThis;
require(path.join(root,"assets/data/subclass-expansion-2024.js"));
require(path.join(root,"assets/data/subclass-spells-5r.js"));
require(path.join(root,"assets/data/spells-phb-2024.js"));
require(path.join(root,"assets/data/spell-expansion-2024-catalog.js"));
require(path.join(root,"assets/data/feature-5r-full-rules.js"));
require(path.join(root,"assets/feature-resolver-5r.js"));
const expansion=globalThis.ZIZI_5R_SUBCLASS_EXPANSION;
const full=globalThis.ZIZI_5R_FULL_FEATURE_RULES;
const spellTables=globalThis.ZIZI_5R_SUBCLASS_SPELLS_ENG;
const spellEngs=new Set(globalThis.SPELLS_2024_TUPLES.map(x=>String(x[2]).toLowerCase()));
const all=Object.entries(projection).flatMap(([cls,p])=>p.subs.map(s=>({cls,...s})));
const core=all.filter(s=>!s.expansion2024&&!s.src);
const ext=all.filter(s=>s.expansion2024||s.src);
assert.equal(all.length,70);
assert.equal(core.length,48);
assert.equal(ext.length,22);
assert.deepEqual(ext.map(s=>({className:s.cls,name:s.n,source:s.source,status:s.sourceStatus,en:s.en,id:s.id})),fixture.subclasses);
assert.equal(new Set(ext.map(s=>s.id)).size,22);
assert.deepEqual(Object.fromEntries(Object.entries(projection).map(([cls,p])=>[cls,p.subs.length])),{野蠻人:4,吟遊詩人:6,牧師:7,德魯伊:4,戰士:6,武僧:5,聖武士:5,遊俠:6,遊蕩者:6,術士:6,邪術師:6,法師:9});
for(const [cls,p] of Object.entries(projection))assert(p.subs.slice(0,4).every(s=>!s.expansion2024&&!s.src),cls+" original four must stay first");
const featureKeys=[];
for(const sub of ext){
  assert(sub.d&&sub.d.trim(),sub.n+" missing intro");
  assert.equal(Math.min(...Object.keys(sub.f).map(Number)),3);
  for(const [lv,raw] of Object.entries(sub.f))for(const token of String(raw).split("、").map(x=>x.trim()).filter(Boolean)){
    const key=[sub.cls,sub.n,token,lv].join("|");
    featureKeys.push(key);
    assert(full[key]?.trim(),key+" exact primary body missing");
    assert.equal(globalThis.resolveFeatureRuleSource2024(sub.cls,sub.n,token,+lv),full[key],key+" exact source rule must resolve");
    const clean=globalThis.resolveFeatureRule2024(sub.cls,sub.n,token,+lv);
    const expected=full[key].replace(/\s*（(?:AU：指定繁中參考規則已逐項核對；正式原文待核。|RTHW：指定繁中參考規則已逐項核對；完整官方原文待核，目標與非自動效果由DM確認。)）\s*$/u,"");
    assert.equal(clean,expected,key+" only editorial provenance may be removed");
    assert(!/指定繁中參考規則已逐項核對|完整官方原文待核|正式原文待核/.test(clean),key+" review annotation leaked to player");
    if(sub.sourceStatus==="candidate")assert.match(full[key],/待核/,key+" must retain candidate source qualification");
  }
}
assert.equal(featureKeys.length,119);
assert.equal(globalThis.playerFeatureRuleText2024("尚未確認的額外效果，請由 DM 裁定。"),"尚未確認的額外效果，請由 DM 裁定。");
assert.equal(globalThis.playerFeatureRuleText2024("例：原文待核（非審核後綴）"),"例：原文待核（非審核後綴）");
assert.equal(ext.filter(s=>s.sourceStatus==="candidate").length,14);
assert(ext.filter(s=>s.sourceStatus==="candidate").every(s=>!/擴充候選|原文待核|已整合可核實項/.test(s.d)),"player-facing subclasses must contain play-style introductions");
assert.equal(new Set(featureKeys).size,119);
assert.deepEqual(featureKeys.slice().sort(),fixture.expansionKeys.slice().sort());
assert.equal(Object.keys(expansion.names).length,22,"legacy aliases retained for old display records");
assert.equal(Object.keys(expansion.rules).length,119,"legacy fallback records retained");

// The creator preview's actual anchor must refer to an actual feature and table.
const anchorContext=extract("function expansionSubclassSpellAnchor5R(","// Independent display guide",{});
const expectedTables=["月亮學院","知識領域","巨靈之誓","極境行者","魔焰術法","奧秘領域","死靈系","變化系","靈魂學院","墳墓領域","空洞守衛","幽影術法","不死宗主"];
const actualTables=ext.filter(s=>spellTables[s.n]).map(s=>s.n).sort();
assert.deepEqual(actualTables,expectedTables.slice().sort());
let spellRefs=0;
for(const name of expectedTables){
  const sub=ext.find(s=>s.n===name),table=spellTables[name];
  assert(sub&&table,name+" missing actual spell table");
  const matches=Object.entries(sub.f).flatMap(([lv,raw])=>raw.split("、").filter(k=>anchorContext.expansionSubclassSpellAnchor5R(name,k,+lv)));
  assert.equal(matches.length,1,name+" must have exactly one existing preview anchor");
  for(const [lv,names] of Object.entries(table)){
    assert(+lv>=3&&+lv<=20,name+" invalid grant level "+lv);
    assert(names.length&&new Set(names).size===names.length,name+" empty/duplicate spell grant");
    for(const en of names){spellRefs++;assert(spellEngs.has(en.toLowerCase()),name+" references missing spell: "+en);}
  }
}

assert.equal(spellRefs,93,"93 reviewed fixed-table grants");

// Use the existing domain-selection path rather than a fabricated fixed Vestige table.
const domains=["生命領域","光明領域","詭術領域","戰爭領域"];
assert(!spellTables["殘影宗主"]&&!spellTables["遺跡宗主"]);
for(const domain of domains)assert(spellTables[domain],domain+" missing domain table");
assert(html.includes('subN==="殘影宗主"')&&html.includes('table=SUB_SPELLS[S.classChoices2024["邪術師"].auVestigeDomain]'));
assert(html.includes('sel("auVestigeDomain"')&&html.includes('st.auVestigeDomain'));
assert(html.includes('const THIRD_SUBS=["魔能騎士","奧術騙徒","神秘武者","秘術武者"]'));
assert(html.includes('const mystic=sub==="神秘武者"||sub==="秘術武者"'));
assert(html.includes('code:mystic?"S":"W"')&&html.includes('ability:mystic?"感知":"智力"'));
const metrics=fs.readFileSync(path.join(root,"assets/class-resource-metrics-5r.js"),"utf8");
assert(metrics.includes('cls==="武僧"&&sub==="神秘武者"'));
assert(html.indexOf("subclass-expansion-2024.js")<a);
console.log("PASS qa-subclass-expansion-2024: 70 subclasses, 119 exact primary rules, 13 real preview anchors, "+spellRefs+" spell refs, Vestige domain selection");
