const {chromium}=require("playwright");
const assert=require("assert");
require("./qa-subclass-source-corrections.cjs");
const subclassFixture=require("./fixtures/expected-expansion-subclass-sources-2024.json");
// Reuse the exact adopted source identities and HOLD checks, not just counts.
require("node:child_process").execFileSync(process.execPath,[require("node:path").join(__dirname,"qa-feat-expansion-catalog-data.mjs")],{stdio:"inherit"});
const sameSet=(a,b)=>{const aa=[...new Set(a)].sort(),bb=[...new Set(b)].sort();return JSON.stringify(aa)===JSON.stringify(bb)?null:{have:aa,want:bb}};
(async()=>{
 let b;try{
  b=await chromium.launch({headless:true,...(process.env.CI?{channel:"chrome"}:{})});
  const p=await b.newPage({viewport:{width:1440,height:900}});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await p.goto((process.env.QA_URL||"http://127.0.0.1:18766/index.html")+"?zh-name-parity=1",{waitUntil:"networkidle"});
  if(await p.locator("#closeRuleset").isVisible())await p.locator("#closeRuleset").click();
  const out=await p.evaluate(()=>{
   const c=globalThis.ZIZI_5R_CANONICAL_NAMES||{},m=globalThis.ZIZI_5R_NAME_MIGRATIONS||{};
   const vals=o=>Object.values(o||{});
   const byType=t=>Object.entries(c.optionalFeatures||{}).filter(([,v])=>(v.featureType||[]).includes(t)).map(([,v])=>v.zh);
   // Canonical snapshot is PHB2024 only (75); expansion feats (Faerun/Doki, 60)
   // merge into the same pools at runtime and are counted separately below.
   const featObjs=[...Object.entries(ORIGIN_FEAT_IDENTIFIER_2024||{}).map(([n,id])=>({n,id})),...(GFEATS_2024||[]).filter(x=>!x.expansion),...(FSTYLES||[]),...(BOONS||[]).filter(x=>!x.expansion)];
   const expansionMerged=[...(GFEATS_2024||[]),...(BOONS||[])].filter(x=>x.expansion).length;
   const rows=globalThis.FeatExpansion2024?.catalog()||[];
   const expansionCatalog=rows.length;
   const expansionIds=rows.map(f=>f.id);
   const expansionPools={
    general:[GFEATS_2024.filter(f=>f.expansion).map(f=>f.id),rows.filter(f=>f.category==="general").map(f=>f.id)],
    boon:[BOONS.filter(f=>f.expansion).map(f=>f.id),rows.filter(f=>f.category==="boon").map(f=>f.id)]
   };
   const expansionSources={au:rows.filter(f=>f.source==="au-2026").length,rhw:rows.filter(f=>f.source==="rthw-2026").length,official:rows.filter(f=>f.source==="frhof-2025").length,doki:rows.filter(f=>f.source==="doki-v9.1").length};
   const missingOrigins=rows.filter(f=>f.category==="origin"&&!(f.n in FEATS)).map(f=>f.id);
   const featIds=[...new Set(featObjs.map(x=>x.id).filter(Boolean))];
   const items=Object.entries(c.items||{}).map(([en,v])=>({en,...v}));
   const itemZh=types=>items.filter(x=>types.includes(x.type)).map(x=>x.zh);
   const localFeatureKeys=Object.keys(globalThis.ZIZI_5R_FULL_FEATURE_RULES||{}),mappedFeatureKeys=Object.keys(globalThis.ZIZI_5R_FEATURE_NAMES||{});
   return {
    source:c.source,
    spellCount:CORE_SPELLS_2024_RUNTIME.length,spellMismatch:CORE_SPELLS_2024_RUNTIME.filter(x=>c.spells?.[x.eng]!==x.n).map(x=>({en:x.eng,have:x.n,want:c.spells?.[x.eng]})),
    species:[SPECIES_2024.map(x=>displayName5R("species",x.n)),vals(c.races)],
    backgrounds:[BACKGROUNDS_2024.map(x=>displayName5R("backgrounds",x.n)),vals(c.backgrounds)],
    skills:[SKILLS.map(x=>displayName5R("skills",x.n)),vals(c.skills)],
    classes:[CLASSES.map(x=>displayName5R("classes",x.n)),vals(c.classes)],
    subclasses:[Object.values(PROG_2024).flatMap(x=>(x.subs||[]).filter(s=>!s.expansion2024).map(s=>displayName5R("subclasses",s.n))),vals(c.subclasses)],
    reviewedSubclasses:Object.entries(PROG_2024).flatMap(([className,x])=>x.subs.filter(s=>s.expansion2024).map(s=>({className,name:s.n,source:s.source,status:s.sourceStatus,en:s.en??null,id:s.id??null}))),
    featIdsCount:featIds.length,featExpectedCount:Object.keys(c.feats||{}).length,expansionMerged,expansionCatalog,expansionIds,expansionPools,expansionSources,missingOrigins,
    featMismatch:featObjs.filter(x=>x.id&&c.feats?.[x.id]?.zh&&canonicalFeatName5R(x)!==c.feats[x.id].zh).map(x=>({id:x.id,have:canonicalFeatName5R(x),want:c.feats[x.id].zh})),
    metamagic:[METAMAGIC.map(x=>canonicalActiveName5R(x.n)),byType("MM")],
    invocations:[INVOCATIONS.map(x=>canonicalActiveName5R(x.n)),byType("EI")],
    maneuvers:[MANEUVERS_2024.map(x=>displayName5R("maneuvers",x)),byType("MV:B")],
    masteries:[Object.keys(MASTERY).map(x=>displayName5R("masteries",x)),byType("MP").map(x=>({"橫掃":"順劈","擦掠":"擦傷","失衡":"擊倒","侵擾":"擾敵"}[x]||x))],
    weapons:[WEAPONS.map(x=>displayName5R("weapons",x[1])),itemZh(["M","R"])],
    armors:[ARMORS.map(x=>displayName5R("armors",x.n)),itemZh(["LA","MA","HA"])],
    shield:[displayName5R("armors","盾牌"),items.find(x=>x.en==="Shield")?.zh||""],
    tools:[[...new Set([...ARTISAN_TOOLS_2014,...INSTRUMENTS_2014,...GAMING_2014,"盜賊工具","易容工具","偽造工具","草藥工具","領航工具","毒藥工具"].map(x=>displayName5R("tools",x)))],itemZh(["AT","T","GS","INS"])],
    featureCoverage:{local:localFeatureKeys.length,mapped:mappedFeatureKeys.length,
     keys:localFeatureKeys.sort(),mappedKeys:mappedFeatureKeys.sort(),
     names:Object.fromEntries(mappedFeatureKeys.map(k=>[k,globalThis.ZIZI_5R_FEATURE_NAMES[k]])),
     emptyBodies:localFeatureKeys.filter(k=>!String(globalThis.ZIZI_5R_FULL_FEATURE_RULES[k]||"").trim()),
     missing:localFeatureKeys.filter(k=>!globalThis.ZIZI_5R_FEATURE_NAMES?.[k]),
     extra:mappedFeatureKeys.filter(k=>!globalThis.ZIZI_5R_FULL_FEATURE_RULES?.[k]),
     blank:mappedFeatureKeys.filter(k=>!String(globalThis.ZIZI_5R_FEATURE_NAMES?.[k]?.zh||"").trim())},
    migrationCounts:Object.fromEntries(Object.entries(m).map(([k,v])=>[k,Object.keys(v||{}).length]))
   };
  });
  const mismatches={};
  for(const k of ["species","backgrounds","skills","classes","subclasses","metamagic","invocations","maneuvers","masteries","weapons","armors","tools"]){const d=sameSet(out[k][0],out[k][1]);if(d)mismatches[k]=d}
  assert.equal(new Set(out.expansionIds).size,87,"unique adopted expansion IDs");
  assert.deepEqual(out.expansionSources,{au:25,rhw:2,official:34,doki:26});
  assert.deepEqual(out.missingOrigins,[]);
  for(const [key,[actual,want]] of Object.entries(out.expansionPools)){
   assert.equal(actual.length,key==="general"?54:13);
   assert.equal(new Set(actual).size,actual.length);
   assert.equal(sameSet(actual,want),null,"exact runtime pool identity "+key);
  }
  assert.equal(out.subclasses[0].length,48);
  assert.deepEqual(out.reviewedSubclasses,subclassFixture.subclasses);
  const fc=out.featureCoverage,core=subclassFixture.coreKeys,ext=subclassFixture.expansionKeys,extMapped=Object.keys(subclassFixture.expansionNames);
  assert.equal(core.length,396);assert.equal(ext.length,119);assert.equal(extMapped.length,31);
  assert.deepEqual(fc.keys,[...core,...ext].sort(),"full exact 396 core +119 expansion rule key sets");
  assert.deepEqual(fc.mappedKeys,[...core,...extMapped].sort(),"all and only known name mappings");
  assert.deepEqual(Object.fromEntries(extMapped.map(k=>[k,fc.names[k]])),subclassFixture.expansionNames,"reviewed pre-existing expansion names; no inferred English labels");
  assert.deepEqual(fc.missing,ext.filter(k=>!extMapped.includes(k)),"unmapped expansion candidates explicitly tracked");
  assert.deepEqual(fc.emptyBodies,[],"every reviewed feature body nonempty");
  assert.deepEqual(fc.extra,[]);assert.deepEqual(fc.blank,[]);
  const pass=!errors.length&&out.source==="5RTools PHB2024 fixed snapshot"&&out.spellCount===391&&!out.spellMismatch.length&&out.featIdsCount===out.featExpectedCount&&out.expansionMerged===67&&out.expansionCatalog===87&&!out.featMismatch.length&&!Object.keys(mismatches).length&&out.shield[0]===out.shield[1]&&out.featureCoverage.local===515&&out.featureCoverage.mapped===427&&!out.featureCoverage.emptyBodies.length&&!out.featureCoverage.extra.length&&!out.featureCoverage.blank.length;
  console.log(JSON.stringify({errors,out,mismatches,pass},null,2));
  assert(pass,"5R Traditional Chinese name parity failed");
 }finally{if(b)await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
