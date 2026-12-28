"use strict";
// Core PHB2024 is pinned independently of expansion runtime totals.
const CORE_SPELL_COUNT=391;
function selectCoreClass(data,eng) {
  const matches=Array.isArray(data?.class)?data.class.filter(x=>x?.source==="PHB2024"&&x.ENG_name===eng):[];
  if(matches.length!==1)throw Error(`PHB2024 source class identity missing or ambiguous: ${eng}`);
  return matches[0];
}
function validateCoreSpellSet(data) {
  const list=data?.spell;
  if(!Array.isArray(list)||list.length!==CORE_SPELL_COUNT)throw Error("incomplete pinned PHB2024 spell source");
  const ids=new Set();
  for(const spell of list) {
    if(spell?.source!=="PHB2024"||typeof spell.ENG_name!=="string"||!spell.ENG_name.trim()||ids.has(spell.ENG_name))throw Error("invalid or duplicate PHB2024 spell identity");
    ids.add(spell.ENG_name);
  }
  return list;
}
// Source-dependent child QA must not equate exit zero with source parity.
function sourceVerdict(test,code,stdout,stderr="") {
  if(code!==0)throw Error(`${test} failed: ${stderr.slice(-1600)} ${stdout.slice(-1200)}`);
  const text=stdout.trim();
  if(text===`SKIP ${test}: 5RTools snapshot not present (set FIVERTOOLS_ROOT to run)`)
    return {pass:false,status:"SOURCE_UNAVAILABLE",output:text};
  let result;try{result=JSON.parse(text)}catch{throw Error(`${test}: no valid source verification proof`)}
  const valid=test==="qa-full-character-matrix.js" ?
    result.runtime?.classes===12&&Number.isInteger(result.runtime?.subclasses)&&result.runtime.subclasses>=48&&result.baseCases===12*20&&result.subCases===result.runtime.subclasses*18&&result.cases===result.baseCases+result.subCases&&result.coverage?.classes===12&&result.coverage?.subclasses===result.runtime.subclasses&&result.failureCount===0&&result.spellClassParity?.source===CORE_SPELL_COUNT&&result.spellClassParity?.runtime>=result.spellClassParity?.source&&result.spellClassParity?.bad===0 :
    test==="qa-5rtools-weapons.js" ? result.weapons==="38/38 PASS"&&result.mastery==="8/8 PASS" : false;
  if(!valid)throw Error(`${test}: incomplete source verification proof`);
  return {pass:true,status:"VERIFIED",output:text.slice(-450)};
}
// Independent expected identity for the three currently supported 2024 third casters.
const THIRD_CASTER_IDENTITIES=Object.freeze({戰士:["魔能騎士"],遊蕩者:["奧術騙徒"],武僧:["神秘武者","秘術武者"]});
module.exports={sourceVerdict,THIRD_CASTER_IDENTITIES,CORE_SPELL_COUNT,selectCoreClass,validateCoreSpellSet};
