"use strict";
/* 子職業擴充 QA：費倫 8 + AU 8 + Ravenloft 6（奇械師排除），PHB2024 48 分層。
 * 純 Node、無瀏覽器需求；未納入部署閘門串接（閘門擴充小批原則，待 CI 實跑驗證後再議）。 */
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
function pick(name,next){
  const start=html.indexOf("const "+name+"=");
  const end=html.indexOf(next,start);
  assert(start>=0&&end>start,"canonical source boundary changed: "+name);
  const context={};
  vm.runInNewContext(html.slice(start,end)+"\n;this.value="+name+";",context,{timeout:3000});
  return JSON.parse(JSON.stringify(context.value));
}
const prog=pick("PROG_2024","const PHB14_FEATURES");
global.window=globalThis;
require(path.join(root,"assets/data/subclass-expansion-2024.js"));
require(path.join(root,"assets/data/subclass-spells-5r.js"));
require(path.join(root,"assets/data/spells-phb-2024.js"));
require(path.join(root,"assets/data/feature-5r-full-rules.js"));
require(path.join(root,"assets/feature-resolver-5r.js"));
const expansion=globalThis.ZIZI_5R_SUBCLASS_EXPANSION;
const spellTables=globalThis.ZIZI_5R_SUBCLASS_SPELLS_ENG;
const spellEngs=new Set(globalThis.SPELLS_2024_TUPLES.map(x=>String(x[2]).toLowerCase()));

const all=Object.entries(prog).flatMap(([cls,p])=>p.subs.map(s=>({cls,...s})));
assert.equal(all.length,70,"total subclasses 70");
assert.equal(all.filter(s=>!s.src).length,48,"PHB2024 subclasses stay 48");
for(const [src,count] of [["faerun",8],["arcana",8],["ravenloft",6]])
  assert.equal(all.filter(s=>s.src===src).length,count,src+" subclasses "+count);
const perClass=Object.fromEntries(Object.entries(prog).map(([cls,p])=>[cls,p.subs.length]));
assert.deepEqual(perClass,{野蠻人:4,吟遊詩人:6,牧師:7,德魯伊:4,戰士:6,武僧:5,聖武士:5,遊俠:6,遊蕩者:6,術士:6,邪術師:6,法師:9},"per-class subclass counts");
// PHB four stay first per class so saved S.sub indices keep meaning.
for(const [cls,p] of Object.entries(prog))
  assert(p.subs.slice(0,4).every(s=>!s.src),cls+" PHB four must stay first");

let features=0;
for(const sub of all.filter(s=>s.src)){
  const meta=expansion.names[sub.cls+"|"+sub.n];
  assert(meta,sub.cls+"/"+sub.n+" missing expansion name meta");
  assert.equal(meta.src,sub.src,sub.n+" src mismatch");
  assert.equal(meta.en,sub.en,sub.n+" en mismatch");
  assert(sub.d&&sub.d.trim(),sub.n+" missing intro");
  const levels=Object.keys(sub.f).map(Number).sort((a,b)=>a-b);
  assert.equal(levels[0],3,sub.n+" subclass features start at 3");
  for(const [lv,raw] of Object.entries(sub.f)){
    for(const token of String(raw).split("、").map(x=>x.trim()).filter(Boolean)){
      features++;
      const key=[sub.cls,sub.n,token,lv].join("|");
      assert(expansion.featureNames[key]?.en,key+" missing feature EN name");
      assert(expansion.rules[key]?.trim(),key+" missing rule text");
      assert.equal(globalThis.resolveFeatureRule2024(sub.cls,sub.n,token,+lv),expansion.rules[key],key+" resolver must return expansion rule");
    }
  }
}
assert.equal(features,119,"expansion feature count");
assert.equal(Object.keys(expansion.rules).length,119,"expansion rule count");
assert.equal(Object.keys(expansion.names).length,22,"expansion name count");

// Fixed-prepared spell tables: same subclass-spells data, every referenced
// spell body must exist in the current spell library (no 待接 references).
const expansionTables=["月亮學院","知識領域","巨靈之誓","極境行者","魔焰術法","奧秘領域","死靈師","變化師","靈魂學院","墳墓領域","空洞守望者","幽影術法","不死宗主"];
let spellRefs=0;
for(const name of expansionTables){
  const table=spellTables[name];
  assert(table,name+" missing fixed-prepared spell table");
  for(const [lv,names] of Object.entries(table)){
    assert(+lv>=3&&+lv<=20,name+" table level "+lv);
    for(const en of names){spellRefs++;assert(spellEngs.has(en.toLowerCase()),name+" references missing spell body: "+en);}
  }
  const triggers=expansion.spellFeatures[name];
  assert(triggers?.length,name+" missing spell-preview trigger feature");
  const sub=all.find(s=>s.n===name);
  const tokens=Object.values(sub.f).flatMap(raw=>String(raw).split("、").map(x=>x.trim()));
  for(const t of triggers)assert(tokens.includes(t),name+" spell trigger not a feature: "+t);
}
// Vestige Patron chooses a Cleric domain table; no single fixed table may be
// fabricated for it (choice UI pending, rule text points at domain tables).
assert(!spellTables["殘影宗主"],"Vestige Patron must not fake a single domain table");
assert(!expansion.spellFeatures["殘影宗主"],"Vestige Patron spell preview pending choice UI");

// Mystic Arts third casting wired (sorcerer list / Wisdom), not faked in text only.
assert(html.includes('const THIRD_SUBS=["魔能騎士","奧術騙徒","神秘武者"]'),"THIRD_SUBS must include 神秘武者");
assert(html.includes('code:mystic?"S":"W"')&&html.includes('ability:mystic?"感知":"智力"'),"castInfo must use sorcerer list + Wisdom for 神秘武者");
const metrics=fs.readFileSync(path.join(root,"assets/class-resource-metrics-5r.js"),"utf8");
assert(metrics.includes('cls==="武僧"&&sub==="神秘武者"'),"resource metrics must include 神秘武者 third casting");
// Expansion data loaded before the inline creator script.
assert(html.indexOf("subclass-expansion-2024.js")<html.indexOf("const PROG_2024"),"expansion data must load before creator inline script");

console.log("PASS qa-subclass-expansion-2024: 70 subclasses (48 PHB2024 + 費倫8 + AU8 + Ravenloft6), "+features+" expansion features with rules, "+expansionTables.length+" fixed-prepared tables / "+spellRefs+" spell refs all in library, Vestige domain choice pending (no fake table)");
