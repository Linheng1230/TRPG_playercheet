"use strict";
const assert=require('node:assert/strict');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const runner=path.join(root,'.agents/skills/verify-trpg-creator/scripts/audit.cjs');
execFileSync(process.execPath,[runner,'self-test'],{cwd:root,stdio:'inherit'});
const r=JSON.parse(execFileSync(process.execPath,[runner,'inventory'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}));
assert.equal(r.inventoryStatus,'INVENTORY_ONLY_NOT_FUNCTIONAL_PASS');
// The inventory subprocess reads the actual chain. Avoid importing the
// enclosing release runner from its own child; that creates a cycle in the
// runner's transitive Node-before-Playwright dependency check.
assert.equal(r.testInventory.find(x=>x.test==='tests/qa-pstack-verification-contract.cjs')?.chain,'node','Pstack verification must be connected to the existing release node gate');
for(const group of ['node','browser']){
  const distinct=r.testInventory.filter(x=>x.chain===group).length;
  assert.equal(r.releaseChain[group+'Distinct'],distinct);
  assert.ok(r.releaseChain[group+'Entries']>=distinct);
}
assert.equal(r.missingPolicyTestReferences.length,0);
assert.equal(r.testInventory.length,r.scriptCount);
assert.ok(r.areas.every(a=>a.human_or_external),'each area must retain its human/external acceptance boundary');
assert.ok(Array.isArray(r.policyReferenceCoverage),'policy references require coverage evidence, not just existence');
const matrix=r.policyReferenceCoverage.find(x=>x.test==='tests/qa-full-character-matrix.js');
assert.ok(matrix && matrix.sourceConditional && matrix.directGate===false && matrix.status==='SOURCE_CONDITIONAL_NOT_VERIFIED','full matrix cannot count as verified without the pinned source');
assert.ok(matrix.possibleIndirectCallers.includes('tests/qa-mobile-gear-spell-hints.js'),'retain indirect caller evidence without treating it as executed');
assert.ok(!r.policyReferenceCoverage.some(x=>x.status==='PASS'),'inventory cannot award pass');
console.log('PASS reusable Pstack inventory is wired into the existing gate, negative cases rejected, no false functional PASS');
