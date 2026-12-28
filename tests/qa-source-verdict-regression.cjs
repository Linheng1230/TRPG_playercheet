"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {sourceVerdict,THIRD_CASTER_IDENTITIES,CORE_SPELL_COUNT,selectCoreClass,validateCoreSpellSet}=require("./qa-source-verdict.cjs");
const root=path.resolve(__dirname,"..");
const matrix="qa-full-character-matrix.js",weapons="qa-5rtools-weapons.js";
for(const test of [matrix,weapons]) {
 const skipped=`SKIP ${test}: 5RTools snapshot not present (set FIVERTOOLS_ROOT to run)`;
 assert.deepEqual(sourceVerdict(test,0,skipped),{pass:false,status:"SOURCE_UNAVAILABLE",output:skipped});
 for(const bad of ["", "PASS", "{}",skipped+"\n{}", "SKIP unrelated"])assert.throws(()=>sourceVerdict(test,0,bad),/proof/);
 assert.throws(()=>sourceVerdict(test,1,skipped,"failure"),/failed/);
}
const proof={cases:1500,baseCases:240,subCases:1260,runtime:{classes:12,subclasses:70},coverage:{classes:12,subclasses:70},failureCount:0,spellClassParity:{source:391,runtime:447,bad:0}};
assert.equal(sourceVerdict(matrix,0,JSON.stringify(proof)).pass,true);
for(const bad of [{...proof,cases:0},{...proof,subCases:864},{...proof,coverage:{classes:12,subclasses:48}},{...proof,failureCount:1},{...proof,spellClassParity:{source:0,runtime:447,bad:0}},{...proof,spellClassParity:{source:391,runtime:447,bad:1}}])assert.throws(()=>sourceVerdict(matrix,0,JSON.stringify(bad)),/incomplete/);
assert.equal(sourceVerdict(weapons,0,JSON.stringify({weapons:"38/38 PASS",mastery:"8/8 PASS"})).pass,true);
assert.throws(()=>sourceVerdict(weapons,0,JSON.stringify({weapons:"38/38 PASS"})),/incomplete/);
const source=fs.readFileSync(path.join(root,"tests/qa-mobile-gear-spell-hints.js"),"utf8");
assert.ok(source.includes("sourceVerdict(test,code,out,err)"));assert.ok(source.includes("pass:complete,mobilePass:true,sourceComplete:complete"));assert.ok(!source.includes("code===0?resolve({pass:true"));
assert.deepEqual(THIRD_CASTER_IDENTITIES,{戰士:["魔能騎士"],遊蕩者:["奧術騙徒"],武僧:["神秘武者","秘術武者"]});
const matrixSource=fs.readFileSync(path.join(root,"tests/qa-full-character-matrix.js"),"utf8");
assert.ok(matrixSource.includes("thirdCasterIdentities[className]"),"matrix must classify third casters by class and reviewed expansion identity");
assert.ok(matrixSource.includes("thirdCasterIdentities:THIRD_CASTER_IDENTITIES"));
// A legacy/wrong class or partial snapshot must never be accepted as PHB2024.
const core={source:"PHB2024",ENG_name:"Wizard"};
assert.equal(selectCoreClass({class:[{source:"PHB",ENG_name:"Wizard"},core]},"Wizard"),core);
for(const bad of [{class:[]},{class:[{source:"PHB",ENG_name:"Wizard"}]},{class:[{source:"PHB2024",ENG_name:"Druid"}]},{class:[core,{...core}]}])assert.throws(()=>selectCoreClass(bad,"Wizard"),/identity/);
const fake=Array.from({length:CORE_SPELL_COUNT},(_,i)=>({source:"PHB2024",ENG_name:`synthetic-${i}`}));
assert.equal(validateCoreSpellSet({spell:fake}),fake);
for(const bad of [[],fake.slice(0,-1),[...fake.slice(0,-1),fake[0]],[...fake.slice(0,-1),{source:"PHB",ENG_name:"synthetic-last"}]])assert.throws(()=>validateCoreSpellSet({spell:bad}),/PHB2024 spell/);
assert.throws(()=>sourceVerdict(matrix,0,JSON.stringify({...proof,spellClassParity:{source:1,runtime:447,bad:0}})),/incomplete/);
assert.ok(matrixSource.includes("selectCoreClass(d,eng)"));
assert.ok(matrixSource.indexOf("const srcCoreSpells=validateCoreSpellSet")<matrixSource.indexOf("chromium.launch"));
console.log("PASS explicit source proof, skipped-source and invalid-output regressions");
