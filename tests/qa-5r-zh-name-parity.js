const {chromium}=require("playwright");
const assert=require("assert");
require("./qa-subclass-source-corrections.cjs");
require("./qa-rule-copy-clarity-2024.cjs");
const subclassFixture=require("./fixtures/expected-expansion-subclass-sources-2024.json");
// Reuse the exact adopted source identities and HOLD checks, not just counts.
require("node:child_process").execFileSync(process.execPath,[require("node:path").join(__dirname,"qa-feat-expansion-catalog-data.mjs")],{stdio:"inherit"});
require("node:child_process").execFileSync(process.execPath,[require("node:path").join(__dirname,"qa-subclass-expansion-2024.js")],{stdio:"inherit"});
const sameSet=(a,b)=>{const aa=[...new Set(a)].sort(),bb=[...new Set(b)].sort();return JSON.stringify(aa)===JSON.stringify(bb)?null:{have:aa,want:bb}};
(async()=>{
 let b;try{
  b=await chromium.launch({headless:true});
  const p=await b.newPage({viewport:{width:1440,height:900}});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await p.goto((process.env.QA_URL||"http://127.0.0.1:18766/index.html")+"?zh-name-parity=1",{waitUntil:"networkidle"});
  if(await p.locator("#closeRuleset").isVisible())await p.locator("#closeRuleset").click();
  const out=await p.evaluate(()=>{
   const c=globalThis.ZIZI_5R_CANONICAL_NAMES||{},m=globalThis.ZIZI_5R_NAME_MIGRATIONS||{};
   const vals=o=>Object.values(o||{});
   const byType=t=>Object.entries(c.optionalFeatures||{}).filter(([,v])=>(v.featureType||[]).includes(t)).map(([,v])=>v.zh);
   // Canonical snapshot is PHB2024 only (75); expansion feats (Faerun/Doki/AU/WoW/RHW, 92)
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
   const expansionSources={official:rows.filter(f=>f.source==="frhof-2025").length,au:rows.filter(f=>f.source==="arcana-unleashed").length,doki:rows.filter(f=>f.source==="doki-v9.1").length,wow:rows.filter(f=>f.source==="wow").length,au2026:rows.filter(f=>f.source==="au-2026").length,rthw:rows.filter(f=>f.source==="rthw-2026").length};
   const missingOrigins=rows.filter(f=>f.category==="origin"&&!(f.n in FEATS)).map(f=>f.id);
   const featIds=[...new Set(featObjs.map(x=>x.id).filter(Boolean))];
   const items=Object.entries(c.items||{}).map(([en,v])=>({en,...v}));
   const itemZh=types=>items.filter(x=>types.includes(x.type)).map(x=>x.zh);
   const localFeatureKeys=Object.keys(globalThis.ZIZI_5R_FULL_FEATURE_RULES||{}),mappedFeatureKeys=Object.keys(globalThis.ZIZI_5R_FEATURE_NAMES||{});
   return {
    source:c.source,
    spellCount:SPELLS.filter(x=>!x.expansion).length,spellExpansion:{au:SPELLS.filter(x=>x.expansion==="AU").length,faerun:SPELLS.filter(x=>x.expansion==="FRHOF").length,scag:SPELLS.filter(x=>x.expansion==="SCAG").length,total:SPELLS.length},spellMismatch:SPELLS.filter(x=>!x.expansion&&c.spells?.[x.eng]!==x.n).map(x=>({en:x.eng,have:x.n,want:c.spells?.[x.eng]})),
    species:[SPECIES_2024.filter(x=>!x.expansion2024).map(x=>displayName5R("species",x.n)),vals(c.races)],
    backgrounds:[BACKGROUNDS_2024.filter(x=>!x.expansion2024).map(x=>displayName5R("backgrounds",x.n)),vals(c.backgrounds)],
    skills:[SKILLS.map(x=>displayName5R("skills",x.n)),vals(c.skills)],
    classes:[CLASSES.map(x=>displayName5R("classes",x.n)),vals(c.classes)],
    // Canonical snapshot is PHB2024 only (48); expansion subclasses (費倫8/AU8/RTHW6, 22)
    // carry source labels and are counted separately below, same layering as expansion feats.
    subclasses:[Object.values(PROG_2024).flatMap(x=>(x.subs||[]).filter(s=>!s.expansion2024&&!s.src).map(s=>displayName5R("subclasses",s.n))),vals(c.subclasses)],
    subclassExpansion:Object.entries(PROG_2024).flatMap(([cls,x])=>(x.subs||[]).filter(s=>s.expansion2024||s.src).map(s=>cls+"|"+s.n+"|"+(s.source||({faerun:"frhof-2025",arcana:"au-2026",ravenloft:"RTHW"})[s.src]))),
    reviewedSubclasses:Object.entries(PROG_2024).flatMap(([className,x])=>x.subs.filter(s=>s.expansion2024||s.src).map(s=>({className,name:s.n,source:s.source||({faerun:"frhof-2025",arcana:"au-2026",ravenloft:"RTHW"})[s.src],status:s.sourceStatus,en:s.en??null,id:s.id??null}))),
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
  assert.equal(out.subclassExpansion.length,22,"expansion subclasses (費倫8+AU8+RTHW6) must be 22");
  assert.equal(out.subclassExpansion.filter(x=>x.endsWith("|frhof-2025")).length,8,"Faerun subclasses must be 8");
  assert.equal(out.subclassExpansion.filter(x=>x.endsWith("|au-2026")).length,8,"Arcana Unleashed subclasses must be 8");
  assert.equal(out.subclassExpansion.filter(x=>x.endsWith("|RTHW")).length,6,"RTHW subclasses must be 6 (Artificer excluded)");
  assert.equal(new Set(out.expansionIds).size,92,"unique adopted expansion IDs");
  // AU has 25 unique runtime identities; the 16 newer duplicate source IDs remain aliases, not extra rows.
  assert.deepEqual(out.expansionSources,{official:34,au:0,doki:26,wow:5,au2026:25,rthw:2});
  assert.deepEqual(out.missingOrigins,[]);
  for(const [key,[actual,want]] of Object.entries(out.expansionPools)){
   assert.equal(actual.length,key==="general"?59:13);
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
  // Union truth: spells 391 core + AU33 + Faerun19 + SCAG4 = 447; expansion feats 92 (merged pools 72).
  const pass=!errors.length&&out.source==="5RTools PHB2024 fixed snapshot"&&out.spellCount===391&&out.spellExpansion.au===33&&out.spellExpansion.faerun===19&&out.spellExpansion.scag===4&&out.spellExpansion.total===447&&!out.spellMismatch.length&&out.featIdsCount===out.featExpectedCount&&out.expansionMerged===72&&out.expansionCatalog===92&&!out.featMismatch.length&&!Object.keys(mismatches).length&&out.shield[0]===out.shield[1]&&out.featureCoverage.local===515&&out.featureCoverage.mapped===427&&!out.featureCoverage.emptyBodies.length&&!out.featureCoverage.extra.length&&!out.featureCoverage.blank.length;
  console.log(JSON.stringify({errors,out,mismatches,pass},null,2));
  assert(pass,"5R Traditional Chinese name parity failed");
 }finally{if(b)await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
