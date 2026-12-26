const reviewedSubclassFixture=require("./fixtures/expected-expansion-subclass-sources-2024.json");
const {chromium}=require("playwright"),assert=require("assert");
(async()=>{
 const b=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})}),p=await b.newPage();
 const errs=[];p.on("pageerror",e=>errs.push(String(e)));
 await p.goto(process.env.QA_URL||"http://127.0.0.1:18766/index.html",{waitUntil:"networkidle"});
 const out=await p.evaluate(()=>{
  const canon=globalThis.ZIZI_5R_CANONICAL_NAMES;
  const eq=(a,b)=>({missing:b.filter(x=>!a.includes(x)),extra:a.filter(x=>!b.includes(x))});
  const classes=CLASSES.map(x=>displayName5R("classes",x.n)).sort();
  const backgrounds=BACKGROUNDS_2024.filter(x=>!x.expansion2024).map(x=>displayName5R("backgrounds",x.n)).sort();
  const species=SPECIES_2024.filter(x=>!x.expansion2024).map(x=>displayName5R("species",x.n)).sort();
  const bgExpansion=BACKGROUNDS_2024.filter(x=>x.expansion2024).map(x=>x.n).sort();
  const spExpansion=SPECIES_2024.filter(x=>x.expansion2024).map(x=>x.n).sort();
  const subclasses=Object.values(PROG_2024).flatMap(x=>(x.subs||[]).filter(s=>!s.expansion2024&&!s.src).map(s=>displayName5R("subclasses",s.n))).sort();
  const subclassExpansion=Object.values(PROG_2024).flatMap(x=>(x.subs||[]).filter(s=>s.expansion2024||s.src).map(s=>displayName5R("subclasses",s.n))).sort();
  const reviewedSubclasses=Object.entries(PROG_2024).flatMap(([className,x])=>x.subs.filter(s=>s.expansion2024||s.src).map(s=>({className,name:s.n,source:s.source||({faerun:"frhof-2025",arcana:"au-2026",ravenloft:"RTHW"})[s.src],status:s.sourceStatus,en:s.en??null,id:s.id??null})));
  const feats=[...Object.keys(ORIGIN_FEAT_IDENTIFIER_2024).map(n=>canonicalFeatName5R(n)),...GFEATS_2024.map(canonicalFeatName5R),...FSTYLES.map(canonicalFeatName5R),...BOONS.map(canonicalFeatName5R)].sort();
  const active=[...METAMAGIC.map(x=>canonicalActiveName5R(x.n)),...INVOCATIONS.map(x=>canonicalActiveName5R(x.n))].sort();
  const maneuvers=Object.keys(globalThis.ZIZI_5R_MANEUVERS||{}).map(n=>displayName5R("maneuvers",n)).sort();
  const masteries=Object.keys(MASTERY).map(n=>displayName5R("masteries",n)).sort();
  const weapons=WEAPONS.map(x=>displayName5R("weapons",x[1])).sort();
  const skills=SKILLS.map(x=>displayName5R("skills",x.n)).sort();
  const featWant=Object.values(canon.feats).map(x=>x.zh).sort();
  // The original 60-row catalog is immutable. New source packs are integrated
  // by the shared catalog API, not by mutating the prior snapshot.
  const originalExpansion=globalThis.ZIZI_EXPANSION_FEATS_2024||[];
  const expansionCat=globalThis.FeatExpansion2024.catalog();
  const expansion=expansionCat.map(x=>x.n).sort();
  const expansionOrigin=expansionCat.filter(x=>x.category==="origin").map(x=>x.n).sort();
  const nativeOriginExtra=Object.keys(FEATS).filter(n=>!Object.hasOwn(ORIGIN_FEAT_IDENTIFIER_2024,n)).sort();
  const nativeGenerals=GFEATS_2024.filter(x=>expansionCat.some(f=>f.id===x.id)).map(x=>[x.id,canonicalFeatName5R(x)]).sort((a,b)=>a[0].localeCompare(b[0]));
  const nativeBoons=BOONS.filter(x=>expansionCat.some(f=>f.id===x.id)).map(x=>[x.id,canonicalFeatName5R(x)]).sort((a,b)=>a[0].localeCompare(b[0]));
  const opt=Object.entries(canon.optionalFeatures);
  const activeWant=opt.filter(([,x])=>(x.featureType||[]).some(t=>t==="MM"||t==="EI")).map(([,x])=>x.zh).sort();
  const maneuverWant=opt.filter(([,x])=>(x.featureType||[]).includes("MV:B")).map(([,x])=>x.zh).sort();
  /* Site display convention for 4 masteries differs from canonical snapshot zh; same mapping as qa-5r-zh-name-parity. */
  const masteryWant=opt.filter(([,x])=>(x.featureType||[]).includes("MP")).map(([,x])=>({"橫掃":"順劈","擦掠":"擦傷","失衡":"擊倒","侵擾":"擾敵"}[x.zh]||x.zh)).sort();
  const weaponWant=Object.values(canon.items).filter(x=>["M","R"].includes(x.type)).map(x=>x.zh).sort();
  const skillWant=Object.values(canon.skills).sort();
  return {
   subclassExpansionNames:subclassExpansion,
   counts:{classes:classes.length,backgrounds:backgrounds.length,species:species.length,subclasses:subclasses.length,subclassExpansion:subclassExpansion.length,feats:feats.length,expansion:expansion.length,active:active.length,maneuvers:maneuvers.length,masteries:masteries.length,weapons:weapons.length,skills:skills.length},
   reviewedSubclasses,bgExpansion,spExpansion,expansionExtra:expansion.filter(x=>!featWant.includes(x)&&!expansionOrigin.includes(x)),expansionOrigin,nativeOriginExtra,
   originalExpansion:originalExpansion.map(f=>[f.id,f.n,f.category,f.source]),combinedExpansion:expansionCat.map(f=>[f.id,f.n,f.category,f.source]),
   baseResolved:originalExpansion.map(f=>{const r=globalThis.FeatExpansion2024.byId(f.id);return r?[r.id,r.n,r.category,r.source]:null}),
   stableAU:globalThis.ZIZI_EXPANSION_AU_RHW_FEATS_2024.filter(f=>f.source==="au-2026").map(f=>{const r=globalThis.FeatExpansion2024.byId(f.id);return {expected:f.id,actual:r?.id,name:r?.n,expectedName:f.n,resources:(r?.resources||[]).map(x=>x.id),priorResources:(f.resources||[]).map(x=>x.id)}}),
   nativeGenerals,nativeBoons,
   diff:{
    classes:eq(classes,Object.values(canon.classes).sort()),
    backgrounds:eq(backgrounds,Object.values(canon.backgrounds).sort()),
    species:eq(species,Object.values(canon.races).sort()),
    subclasses:eq(subclasses,Object.values(canon.subclasses).sort()),
    feats:eq(feats,featWant),active:eq(active,activeWant),maneuvers:eq(maneuvers,maneuverWant),masteries:eq(masteries,masteryWant),weapons:eq(weapons,weaponWant),skills:eq(skills,skillWant)
   }
  };
 });
 assert.deepEqual(errs,[]);
 assert.equal(out.counts.subclasses,48,"exact 48 PHB core subclasses");
 assert.deepEqual(out.bgExpansion,["瓊達斯掠劫者","死魔法區居民","拜龍教徒","翠綠閒庭照護者","焰拳傭兵","巨靈觸碰者","豎琴手","冰釣者","鐵腕教團騎士","領主聯盟封臣","月井朝聖者","穆爾霍蘭德盜墓者","秘鎖守護者","紫龍侍從","萊瑟曼流浪者","影主流亡者","咒火入門者","散塔林傭兵"].sort(),"expansion backgrounds (FRHoF 18) must be 18");
 assert.deepEqual(out.spExpansion,[].sort(),"expansion species must be 0 (EFotA held per user ruling 2026-12-24)");
 assert.equal(out.counts.subclassExpansion,22,"expansion subclasses (費倫8+AU8+RTHW6) must be 22; 70 total");
 assert.equal(out.reviewedSubclasses.length,22,"22 reviewed expansion subclass candidates");
 assert.deepEqual(out.reviewedSubclasses,reviewedSubclassFixture.subclasses,"exact source-specific subclass identities");
 assert(out.reviewedSubclasses.every(x=>typeof x.id==="string"&&x.id.includes("/")&&typeof x.en==="string"&&x.en.length>0),"all 22 expansion identities are stable");
 assert.equal(new Set(out.reviewedSubclasses.map(x=>x.id)).size,22,"expansion identity collision");
 for(const [k,d] of Object.entries(out.diff)){
  if(k==="feats"){
   assert.deepEqual(d.missing,[],"feats canonical name missing");
   assert.deepEqual(d.extra,out.expansionExtra,"feats extra must exactly match all source catalog names (non-PHB, non-origin)");
   // Union truth: 92 expansion feats (87 reviewed + 5 WoW); merged general/boon pools 72.
   assert.equal(out.counts.feats,147,"75 PHB names + 72 expansion general/boon names");
   assert.equal(out.counts.expansion,92,"60 original + 27 reviewed AU/RTHW + 5 WoW expansions");
   assert.equal(out.expansionOrigin.length,20,"8 prior + 12 additional expansion origin feats");
   assert.deepEqual(out.nativeOriginExtra,out.expansionOrigin,"origin cards match all approved source identities");
   const original=out.originalExpansion,combined=out.combinedExpansion;
   // Base catalog file holds 81 rows (60 frhof/doki + 16 arcana-unleashed + 5 wow);
   // the AU/RHW pack adds 11 more at runtime after en-dedupe, for 92 total.
   assert.equal(original.length,81);
   assert.equal(original.filter(x=>x[3]==="frhof-2025").length,34);
   assert.equal(original.filter(x=>x[3]==="doki-v9.1").length,26);
   assert.equal(original.filter(x=>x[3]==="arcana-unleashed").length,16);
   assert.equal(original.filter(x=>x[3]==="wow").length,5);
   const core60=original.filter(x=>x[3]==="frhof-2025"||x[3]==="doki-v9.1");
   assert.equal(core60.length,60);
   assert.equal(core60.filter(x=>x[2]==="origin").length,8);
   assert.equal(new Set(combined.map(x=>x[0])).size,92,"duplicate expansion identity");
   // Exact aliases must resolve through the production catalog API, not just an assertion-side string rewrite.
   const normRow=x=>[x[0].replace(/^arcana-unleashed\//,"au-2026/"),x[1],x[2],x[3]==="arcana-unleashed"?"au-2026":x[3]];
   const canonicalBase=original.map(normRow);
   assert.deepEqual(out.baseResolved,canonicalBase,"all base 81 source IDs resolve to the exact canonical identity, name, category and source");
   assert.deepEqual(combined.filter(x=>canonicalBase.some(f=>f[0]===x[0])),canonicalBase,"base 81 rows preserved in native catalog with no identity duplication");
   assert.equal(out.stableAU.length,25,"25 previously reviewed AU identities");
   assert(out.stableAU.every(x=>x.actual===x.expected&&x.name===x.expectedName&&x.priorResources.every(id=>x.resources.includes(id))),"stable AU identities, names and previous resource ledger parts");
   const extra=combined.filter(x=>!core60.some(f=>f[0]===x[0])).map(normRow);
   const reviewed=[
    ["au-2026/arcane-artist","奧術藝術家","origin"],["au-2026/arcane-eloquence","奧術雄辯家","origin"],["au-2026/arcane-infiltrator","奧術滲透者","origin"],["au-2026/arcane-omens","奧術預兆","origin"],["au-2026/arcane-overload","奧術超載","origin"],["au-2026/arcane-safeguard","奧法庇護","origin"],["au-2026/arcane-undertaker","奧術送葬者","origin"],["au-2026/familiar-friend","魔寵之友","origin"],["au-2026/portal-jumper","傳送門躍遷者","origin"],["au-2026/transmuted-anatomy","變形者解剖學","origin"],
    ["rthw-2026/survivor","生存者","origin"],["rthw-2026/sharp-eye","銳眼","origin"],
    ["au-2026/abjuration-adept","防護專家","general"],["au-2026/conjuration-adept","咒法專家","general"],["au-2026/divination-adept","預言專家","general"],["au-2026/enchantment-adept","惑控專家","general"],["au-2026/evocation-adept","塑能專家","general"],["au-2026/illusion-adept","幻術專家","general"],["au-2026/necromancy-adept","死靈專家","general"],["au-2026/transmutation-adept","變化專家","general"],
    ["au-2026/elemental-familiar","元素魔寵","general"],["au-2026/otherworldly-familiar","異界魔寵","general"],["au-2026/soothing-familiar","療癒魔寵","general"],["au-2026/warlike-familiar","戰爭魔寵","general"],["au-2026/magic-connoisseur","魔法行家","general"],["au-2026/spell-resistant","法術抗性","general"],["au-2026/spell-subterfuge","法術詭計","general"],
    ["wow/fingers-of-frost","冰霜之指","general"],["wow/fists-of-fury","怒火連拳","general"],["wow/hot-streak","焦炎之痕","general"],["wow/elusive-brawler","飄渺絕學","general"],["wow/clearcasting","清晰施法","general"],
   ];
   const byId=(a,b)=>a[0].localeCompare(b[0]);
   assert.deepEqual(extra.slice().sort(byId),reviewed.map(x=>[...x,x[0].split("/")[0]]).sort(byId),"exact approved AU/RTHW/WoW identities, translations, categories and source tags");
   assert.deepEqual(out.nativeGenerals,combined.filter(f=>f[2]==="general").map(f=>f.slice(0,2)).sort(byId),"native general feat records");
   assert.deepEqual(out.nativeBoons,combined.filter(f=>f[2]==="boon").map(f=>f.slice(0,2)).sort(byId),"native epic boon records");
  }
  else assert.deepEqual(d,{missing:[],extra:[]},k+" canonical name mismatch");
 }
 console.log(JSON.stringify({pass:true,...out},null,2));await b.close();
})().catch(e=>{console.error(e.stack||e);process.exit(1)});