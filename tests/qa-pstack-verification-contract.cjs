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
for(const file of ['tests/qa-play-action-deck-browser-5r.cjs','tests/qa-play-spell-cast-native.cjs']){
  assert.equal(r.testInventory.find(x=>x.test===file)?.chain,'browser',file+' must run before every release, not only a path-filtered PR workflow');
  assert.ok(r.areas.find(a=>a.id==='spells').tests.some(t=>t.test===file),file+' must be mapped to spell verification');
}
assert.equal(r.testInventory.find(x=>x.test==='tests/qa-spell-expansion-2024.js')?.chain,'node','bidirectional expansion price/source parity is a release gate');
assert.equal(r.testInventory.find(x=>x.test==='tests/qa-creator-live-sync-browser.cjs')?.chain,'browser','cross-device native creator cloud sync must guard every release');
assert.equal(r.testInventory.find(x=>x.test==='tests/qa-cloud-source-release.cjs')?.chain,'browser','cloud typecheck and package unit tests must guard every release after locked dependency install');
const cloud=r.cloudPackageCoverage;
assert.ok(cloud?.releaseReference&&cloud.includeVerified&&cloud.script==="vitest run"&&cloud.files.length>0&&cloud.status==="PACKAGE_REFERENCE_NOT_EXECUTION","cloud package coverage must be honestly classified");
for(const test of r.areas.find(a=>a.id==="cloud").tests.filter(t=>t.test.endsWith(".test.ts")))
  assert.ok(cloud.files.includes(test.test),"mapped cloud test is not in the real package include: "+test.test);
for(const file of ['qa-subclass-expansion-2024.js','qa-feat-expansion-catalog-data.mjs']){
  assert.ok(r.indirectGateCoverage?.some(x=>x.test==='tests/'+file&&x.caller==='tests/qa-5r-zh-name-parity.js'&&x.chain==='browser'&&x.kind==='execFileSync'&&x.status==='CALLSITE_REFERENCE_NOT_EXECUTION'),file+' must retain its explicit actual browser gate caller without duplicate scheduling');
}
assert.equal(r.missingPolicyTestReferences.length,0);
assert.equal(r.testInventory.length,r.scriptCount);
assert.ok(r.areas.every(a=>a.human_or_external),'each area must retain its human/external acceptance boundary');
assert.ok(Array.isArray(r.policyReferenceCoverage),'policy references require coverage evidence, not just existence');
const matrix=r.policyReferenceCoverage.find(x=>x.test==='tests/qa-full-character-matrix.js');
assert.ok(matrix && matrix.sourceConditional && matrix.directGate===false && matrix.status==='SOURCE_CONDITIONAL_NOT_VERIFIED','full matrix cannot count as verified without the pinned source');
assert.ok(matrix.possibleIndirectCallers.includes('tests/qa-mobile-gear-spell-hints.js'),'retain indirect caller evidence without treating it as executed');
assert.ok(!r.policyReferenceCoverage.some(x=>x.status==='PASS'),'inventory cannot award pass');
const stabilityMap = [
  ['creator', ['assets/starting-resources-5r.js','assets/starting-resources-ui-5r.js'], ['tests/qa-starting-resources-5r.js','tests/qa-starting-resources-browser.js','tests/qa-journey-novice-ui.cjs']],
  ['combat', ['assets/play-status-creatures-5r.js','assets/warlock-familiar-5r.js'], ['tests/qa-play-status-creature-projection.js','tests/qa-warlock-familiar.js','tests/qa-wild-companion-browser.cjs']],
  ['sheet', [], ['tests/qa-pdf-skill-parity.cjs','tests/qa-pdf-skill-raster.py']],
  ['release', ['tests/fixtures/release-browser-duration-profile.json'], []]
];
for (const [id,sources,tests] of stabilityMap) {
  const area=r.areas.find(a=>a.id===id);
  assert.ok(area, id+' verification area missing');
  for(const source of sources) assert.ok(area.sources.includes(source),id+' missing source mapping: '+source);
  for(const test of tests) assert.ok(area.tests.some(t=>t.test===test),id+' missing test mapping: '+test);
}
console.log('PASS reusable Pstack inventory is wired into the existing gate, negative cases rejected, no false functional PASS');
