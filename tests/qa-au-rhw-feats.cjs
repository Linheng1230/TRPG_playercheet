const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const context=vm.createContext({console});context.window=context;
for(const p of ['assets/data/feat-expansion-2024-catalog.js','assets/data/feat-expansion-au-rhw-2024.js','assets/feat-expansion-2024.js','assets/feat-purpose-5r.js','assets/house-origin-repeat-policy-5r.js'])if(fs.existsSync(path.join(root,p)))vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context,{filename:p});
const A=context.FeatExpansion2024, core=context.ZIZI_EXPANSION_FEATS_2024,cat=A.catalog();
assert.equal(core.length,81);assert.equal(cat.length,92);assert.equal(new Set(cat.map(f=>f.id)).size,92);
for(const [source,n] of [['frhof-2025',34],['doki-v9.1',26],['arcana-unleashed',0],['wow',5],['au-2026',25],['rthw-2026',2]])assert.equal(cat.filter(f=>f.source===source).length,n);
const official=cat.filter(f=>["frhof-2025","au-2026","rthw-2026"].includes(f.source));
assert.equal(official.length,61);
for(const f of official)assert(!/原文待核|擴充候選|已逐項核對|使用者指定|審核中/.test(A.playerRuleText(f)),f.id+" leaks review note");
assert.equal(cat.filter(f=>f.source==='au-2026'&&f.category==='origin').length,10);
assert.equal(cat.filter(f=>f.source==='au-2026'&&f.category==='general').length,15);
assert.equal(A.byId('arcana-unleashed/warlike-familiar').id,'au-2026/warlike-familiar');
assert.equal(A.byId('au-2026/warlike-familiar').resources[0].id,'exp-au-battle-familiar');
assert.equal(A.modeAllowed(A.byId('au-2026/warlike-familiar')),false,'without actual AU tuple, Warlike stays held');
for(const f of cat.filter(f=>f.source==='au-2026'||f.source==='rthw-2026')){
 assert.match(A.sourceLabel(f),/官方擴充/);assert.match(vm.runInContext('featSourceLabel5R',context)(f),/官方擴充/);
 assert.equal(vm.runInContext('featPurpose5R',context)(f.id),f.purpose);
 assert.equal(A.modeAllowed(f,{ruleset:'2014'}),false); assert.equal(A.modeAllowed(f,{wow:true}),false);
 assert.equal(A.modeAllowed(f,{ruleset:'2024'}),!f.hold);
 assert.equal(A.modeAllowed(f,{ruleset:'2024',house:true}),!f.hold);
 if(f.hold){assert.ok(f.holdReason); assert.match(A.modeBlockReason(f),/暫停選取/)}
}
const artist=A.byId('au-2026/arcane-artist'), portal=A.byId('au-2026/portal-jumper');
assert.ok(A.modeAllowed(artist)); assert.equal(artist.grants[0].spell,'minor-illusion');assert.equal(A.resourceCounters(artist)[0].max,1);
assert.equal(A.resourceCounters(portal)[0].max,'pb');
assert.equal(context.HouseOriginRepeatPolicy5R.identity(artist.n).ok,true);
assert.equal(context.HouseOriginRepeatPolicy5R.eligible([artist.n],artist.n).ok,false);
assert.equal(A.modeAllowed(A.byId('third-party/doki-v9.1/fisherman')),false);
assert.equal(A.modeAllowed(A.byId('frhof-2025/cold-caster')),true);
assert.equal(cat.filter(f=>f.source==='wow').length,5);assert.equal(cat.some(f=>/firearms-mastery|natural-explorer/i.test(f.id)),false);
console.log('PASS union 92 feats (81 + 9 AU origin + 2 RHW, deduped), mode gates');
