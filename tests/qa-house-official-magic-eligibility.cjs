// Independent 2024 Basic Rules Crafting Magic Items category tool family and Arcana.
// https://www.dndbeyond.com/sources/dnd/br-2024/magic-items
// Healing exception: https://www.dndbeyond.com/sources/dnd/br-2024/equipment
// This checks execution of existing configured requirements, NOT individual item spell lists.
"use strict";
const assert=require("node:assert/strict"),h=require("../assets/house-rules-p0-5r.js");
const arcana="\u5967\u79d8",tinker="\u4fee\u88dc\u5de5\u5177",herb="\u8349\u85e5\u5de5\u5177",alchemist="\u934a\u91d1\u5de5\u5177",jeweler="\u73e0\u5bf6\u5de5\u5177",wood="\u6728\u96d5\u5de5\u5177",smith="\u9435\u5320\u5de5\u5177",leather="\u76ae\u5320\u5de5\u5177",weaver="\u7e54\u5e03\u5de5\u5177";
const allowed=new Map([
 ["\u85e5\u6c34\u8207\u85e5\u5291",[alchemist,herb]],["\u9b54\u6cd5\u6212\u6307",[jeweler]],["\u9b54\u6cd5\u6b0a\u6756",[wood]],["\u9b54\u6cd5\u9b54\u6756",[wood]],["\u9b54\u6cd5\u6cd5\u6756",[wood]],["\u6b66\u5668",[smith,leather,wood]],["\u8b77\u7532",[smith,leather,weaver]],["\u9632\u5177",[smith,leather,weaver]]
]);
const wondrous=["\u9b54\u6cd5\u98fe\u54c1","\u9b54\u6cd5\u9774","\u9b54\u6cd5\u6597\u7bf7","\u9b54\u6cd5\u624b\u5957","\u9b54\u6cd5\u8b77\u8155","\u9b54\u6cd5\u5bb9\u5668","\u9b54\u6cd5\u5de5\u5177","\u9b54\u6cd5\u8863\u7269","\u9b54\u6cd5\u5947\u7269","\u9b54\u6cd5\u5bf6\u77f3"];
for(const c of wondrous)allowed.set(c,[tinker]); // Existing safe official option; individual mundane-base alternatives are not asserted.
const rs=h.professionRecipes.filter(r=>r.mode==="official"&&r.output?.kind==="magic"&&!r.output.scribe);
// Independent audited SRD 5.2.1 item heading/variant and spell pages. No rule prose.
const sources=require("./fixtures/expected-srd52-configured-prepared-spells.json");
const sourced=new Map(sources.rows.map(r=>[r.recipeId,r]));
assert.equal(sourced.size,49);
assert.equal(sources.spellCount,122);
assert.equal(rs.filter(r=>h.professionPreparedSpellIds(r).length).length,sourced.size);

// Every currently native magic item has an audited SRD heading or explicit family/alias.
// The checked no-fixed-spell cases do not imply every unrelated mechanic is verified.
const coverage=require("./fixtures/expected-srd52-native-magic-spell-coverage.json");
const cover=new Map(coverage.rows.map(r=>[r.recipeId,r]));
assert.equal(cover.size,383);
assert.equal(coverage.headingCount,184);
assert.equal(coverage.noFixedSpellCount,334);
assert.equal(Object.keys(coverage.reviewedNoFixedSpellHeadings).length,20);
assert.equal(rs.length,cover.size);
for(const r of rs){
 const ref=cover.get(r.id);assert(ref,r.id+" new item requires source mapping");
 assert(Number.isSafeInteger(ref.headingPage)&&ref.headingPage>=209&&ref.headingPage<=253,r.id);
 assert.deepEqual([...h.professionPreparedSpellIds(r)].sort(),[...ref.configuredFixedSpells].sort(),r.id+" audited fixed spell set");
}

for(const r of rs.filter(r=>h.professionPreparedSpellIds(r).length)){
 const src=sourced.get(r.id);assert(src,r.id+" requires source review");
 assert.deepEqual([...h.professionPreparedSpellIds(r)].sort(),Object.keys(src.spellPages).sort(),r.id+" exact audited SRD spell set");
 assert(Object.values(src.spellPages).every(p=>p.length&&p.every(n=>Number.isSafeInteger(n)&&n>=209&&n<=253)),r.id+" exact source page");
}

let skillChecks=0,toolChecks=0,spellChecks=0,dailyChecks=0,success=0,healing=0;
for(const r of rs){
 const special=r.id==="srd52.potion-of-healing";
 assert(allowed.has(r.category),r.id+" category requires review");
 assert(r.tools.length&&r.tools.every(t=>allowed.get(r.category).includes(t)),r.id+" category tool family");
 if(special){assert.deepEqual(r.tools,[herb]);assert.deepEqual(r.skills||[],[]);healing++;}
 else {assert.deepEqual(r.skills,[arcana],r.id+" Arcana");if(r.category==="\u85e5\u6c34\u8207\u85e5\u5291")assert.deepEqual(new Set(r.tools),new Set([alchemist,herb]));}
 const prepared=h.professionPreparedSpellIds(r),gear={professionMaterials24:Object.fromEntries(r.ingredients.map(i=>[i.id,i.quantity]))},before=JSON.stringify(gear);
 const tool=r.tools[0],args={ruleset:"2024",profile:null,gear,recipeId:r.id,skillProficiencies:special?[]:[arcana],toolProficiencies:[tool],heldTools:[tool],gmTool:tool,gmVariant:r.output.id,preparedSpellIds:prepared,preparedDaysConfirmed:true,timeConfirmed:false,completedHours:0};
 const check=(overrides,reason)=>assert.equal(h.planProfessionCraft({...args,...overrides}).reason,reason,r.id);
 if(!special){check({skillProficiencies:[]},"skill-required");skillChecks++;}
 for(const t of r.tools){
  check({gmTool:t,toolProficiencies:[t],heldTools:[t]},"time-confirmation-required");
  check({gmTool:t,toolProficiencies:[t],heldTools:[]},"tool-required");
  check({gmTool:t,toolProficiencies:[],heldTools:[t]},"tool-required");
  toolChecks+=3;
 }
 for(const spell of prepared){check({preparedSpellIds:prepared.filter(x=>x!==spell)},"prepared-spell-required");spellChecks++;}
 if(prepared.length){check({timeConfirmed:true,completedHours:r.hours,preparedDaysConfirmed:false},"prepared-days-confirmation-required");dailyChecks++;}
 const result=h.planProfessionCraft({...args,timeConfirmed:true,completedHours:r.hours});
 assert.equal(result.ok,true,r.id+" valid synthetic plan");assert.equal(result.outputId,r.output.id,r.id);assert.equal(JSON.stringify(gear),before,r.id+" input immutable");
 assert.deepEqual(Object.entries(result.gear.professionMaterials24||{}),[],r.id+" consumed exact materials");
 success++;
}
assert.equal(healing,1);assert.equal(skillChecks,rs.length-1);
console.log("PASS",JSON.stringify({recipes:rs.length,skillChecks,toolChecks,spellChecks,dailyChecks,success,healing}));
