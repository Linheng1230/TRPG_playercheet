"use strict";
const assert=require("node:assert/strict");
const h=require("../assets/house-rules-p0-5r.js");
const ids=["srd52.scribe.fire-bolt","srd52.scribe.acid-splash","srd52.staff-of-charming","house.recipe.rope-mending"];
const recipes=ids.map(id=>h.professionRecipes.find(r=>r.id===id));
assert(recipes.every(Boolean));
const scroll="srd52.raw-materials.spell-scroll-0",raw="srd52.raw-materials.staff-of-charming",base="srd52.paid-base.staff-of-charming",flax="house.mat.flax-thread";
const gear={professionMaterials24:{[scroll]:1,[flax]:2},professionTracked24:ids};
const before=JSON.stringify(gear);
const plan=h.projectProfessionAcquisitionChecklist(gear,[...recipes,recipes[0],{id:"unknown"}]);
assert.equal(plan.ok,true);assert.equal(plan.recipeCount,4);assert.equal(JSON.stringify(gear),before);
const by=new Map(plan.rows.map(x=>[x.id,x]));
assert.deepEqual([by.get(scroll).required,by.get(scroll).held,by.get(scroll).missing,by.get(scroll).kind,by.get(scroll).missingCp],[2,1,1,"official-value",1500]);
assert.deepEqual(by.get(scroll).contributors,[{recipeId:"srd52.scribe.fire-bolt",quantity:1},{recipeId:"srd52.scribe.acid-splash",quantity:1}],"canonical deduped tracked recipe IDs; each requirement unchanged");
assert.deepEqual(by.get(flax).contributors,[{recipeId:"house.recipe.rope-mending",quantity:4}],"house contributor preserves exact quantity");
assert.equal(by.get(raw).missingCp,200000);
assert.equal(by.get(base).kind,"official-paid-base");assert.equal(by.get(base).missingCp,20);
assert.equal(by.get(flax).kind,"house-gm");assert.equal(by.get(flax).missingCp,null);assert.equal(by.get(flax).missing,2);
assert.equal(by.get(flax).region,h.professionMaterials.find(m=>m.id===flax).region);
assert.equal(by.get(base).acquisition,h.professionMaterials.find(m=>m.id===base).acquisition);
assert.deepEqual(plan.summary,{officialValueCp:201500,officialPaidBaseCp:20,houseMissingUnits:4,unpricedMissingUnits:0});
const scoped=h.projectProfessionAcquisitionChecklist(gear,[recipes[0]]);
assert.equal(scoped.recipeCount,1);assert.equal(scoped.rows.length,1);assert.equal(scoped.rows[0].missing,0);assert.deepEqual(scoped.rows[0].contributors,[{recipeId:"srd52.scribe.fire-bolt",quantity:1}],"excluded recipe IDs do not leak");assert.equal(scoped.summary.officialValueCp,0);
assert.deepEqual(h.projectProfessionAcquisitionChecklist(gear,[]).rows,[],"locked/unavailable records must not be projected");
assert.equal(h.projectProfessionAcquisitionChecklist({professionMaterials24:{[flax]:-1}},recipes).ok,false);
// Independent 2024 Basic Rules: Scribing Spell Scrolls, Spell Scroll Costs.
const days=[1,1,3,5,10,25,40,50,60,120],cost=[15,25,100,150,1000,1500,10000,12500,15000,50000];
const officialScrolls=h.professionRecipes.filter(r=>r.mode==="official"&&r.output?.scribe),levels=new Set();
for(const r of officialScrolls){
 const rank=r.output.scribe.rank,m=h.professionMaterials.find(m=>m.id==="srd52.raw-materials.spell-scroll-"+rank);
 levels.add(rank);
 assert.equal(r.hours,days[rank]*8,r.id+" official scribing hours");
 assert.equal(m?.gpValue,cost[rank],r.id+" official scribing cost");
 assert.deepEqual(r.ingredients,[{id:"srd52.raw-materials.spell-scroll-"+rank,quantity:1}],r.id+" exact rank payment receipt");
 assert.equal(r.requiredPreparedSpell,r.output.scribe.spellId,r.id+" exact known/prepared spell");
 assert(r.sourceRef&&r.sourceLabel,r.id+" source is required");
}
assert.deepEqual([...levels].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8,9]);
for(const id of ["scag24.scribe.lightning-lure","scag24.scribe.sword-burst"]){
 const r=officialScrolls.find(r=>r.id===id);
 assert.match(r.effect,/\u528d\u7063\u5192\u96aa\u8005\u6307\u5357/,id+" source text must match the actual expansion");
 assert.doesNotMatch(r.effect,/PHB 2024/,id+" must not pretend the spell is from the 2024 PHB");
}
console.log("PASS",officialScrolls.length,"official scrolls checked against independent 2024 time/cost table, materials and source labels");
// Official 2024 equipment lists Antitoxin under both Brewer's Supplies and Herbalism Kit.
const anti=h.professionRecipes.find(r=>r.id==="srd52.antitoxin");
const herb="\u8349\u85e5\u5de5\u5177",brew="\u91c0\u9152\u5de5\u5177";
assert.deepEqual(anti.tools,[herb,brew]);
const antiArgs={ruleset:"2024",profile:null,gear:{professionMaterials24:{"srd52.raw-materials.antitoxin":1}},recipeId:anti.id,completedHours:0,timeConfirmed:false};
for(const tool of [herb,brew]){
 assert.equal(h.planProfessionCraft({...antiArgs,toolProficiencies:[tool],heldTools:[tool]}).reason,"time-confirmation-required","either official tool suffices");
}
assert.equal(h.planProfessionCraft({...antiArgs,toolProficiencies:[herb],heldTools:[brew]}).reason,"tool-required","proficiency and possession must match");
// 2024 Basic Rules Equipment: Adventuring Gear, Armor, Barding, Crafting Equipment.
// https://www.dndbeyond.com/sources/dnd/br-2024/equipment
// Independently transcribed numeric official price (CP) and weight (lb), not generated from the recipes.
const customGear={antitoxin:[5000,0],backpack:[200,5],barrel:[200,70],"iron-pot":[200,10],"glass-bottle":[200,2],crowbar:[200,5],"grappling-hook":[200,4],manacles:[200,6],shovel:[200,5],"travelers-clothes":[200,4],tent:[200,20],ink:[1000,0],lock:[1000,1],"bullseye-lantern":[1000,2],"magnifying-glass":[10000,0],spyglass:[100000,1],paper:[20,0],"portable-ram":[400,35],waterskin:[20,5],flask:[2,1],basket:[40,2],"ink-pen":[2,0],jug:[2,4]};
const armorBase={"padded-armor":[5,8],"leather-armor":[10,10],"studded-leather-armor":[45,13],"hide-armor":[10,12],"chain-shirt":[50,20],"scale-mail":[50,45],breastplate:[400,20],"half-plate":[750,40],"ring-mail":[30,40],"chain-mail":[75,55],"splint-armor":[200,60],"plate-armor":[1500,65]};
for(const [id,[gp,lb]] of Object.entries(armorBase))customGear["barding-"+id]=[gp*400,lb*2];
for(const [id,[priceCp,lb]] of Object.entries(customGear)){
 const r=h.professionRecipes.find(r=>r.id==="srd52."+id);
 assert(r?.mode==="official"&&r.output.kind==="custom",id+" exact executable custom output");
 assert.equal(r.output.weightLb,lb,id+" official weight (waterskin full per existing rule note)");
 assert.equal(r.hours,8*Math.ceil(priceCp/1000),id+" official work time");
 assert.equal(r.ingredients.length,1);assert.equal(r.ingredients[0].quantity,1);
 const mat=h.professionMaterials.find(m=>m.id===r.ingredients[0].id);
 assert.equal(Math.round(mat.gpValue*100),Math.floor(priceCp/2),id+" official material value");
}
console.log("PASS",Object.keys(customGear).length,"official custom outputs: independent price, hours, material value, weight; 12 barding x4 cost/x2 weight");
// 2024 Basic Rules Magic Items, Crafting Magic Items: rarity table.
const rarityTimeCost={common:[40,50],uncommon:[80,200],rare:[400,2000],veryRare:[1000,20000],legendary:[2000,100000]};
const singleUseIds=new Set(["elemental-gem-blue-sapphire","elemental-gem-emerald","elemental-gem-red-corundum","elemental-gem-yellow-diamond","dust-of-disappearance","dust-of-sneezing-and-choking","bead-of-force","bead-of-nourishment","quaal-s-feather-token-anchor","quaal-s-feather-token-fan","quaal-s-feather-token-tree","quaal-s-feather-token-bird","quaal-s-feather-token-swan-boat","quaal-s-feather-token-whip"].map(id=>"srd52."+id));
const magicRecipes=h.professionRecipes.filter(r=>r.mode==="official"&&r.output?.kind==="magic"&&!r.output?.scribe);
let fullMagic=0,halfMagic=0,healingMagic=0;
for(const r of magicRecipes){
 const [baseHours,baseGp]=rarityTimeCost[r.rarity],raw=r.ingredients.filter(i=>i.id.startsWith("srd52.raw-materials."));
 assert.equal(raw.length,1,r.id+" one raw value receipt");
 const mat=h.professionMaterials.find(m=>m.id===raw[0].id);
 const special=r.id==="srd52.potion-of-healing",consumable=r.category==="\u85e5\u6c34\u8207\u85e5\u5291"||singleUseIds.has(r.id);
 const hours=special?8:baseHours/(consumable?2:1),gp=special?25:baseGp/(consumable?2:1);
 assert.equal(r.hours,hours,r.id+" official hours");assert.equal(mat.gpValue*raw[0].quantity,gp,r.id+" official raw value only (separate paid base excluded)");
 if(special)healingMagic++;else if(consumable)halfMagic++;else fullMagic++;
}
console.log("PASS",magicRecipes.length,"official magic items: full",fullMagic,"consumable half",halfMagic,"special healing",healingMagic);
console.log("PASS source-aware acquisition checklist: shared quotas once, paid base separated, house no fabricated GP, locked rows excluded, read-only");

// Basic Rules 2024 equipment price tables; DMG Crafting Magic Items requires
// the separate base item (purchase at full cost OR manufacture it separately).
// Values below check those full purchase values, not actual shop availability,
// automatic conversion of carried gear, or each item's individual eligibility.
const baseWeaponGP={longsword:15,dagger:2,rapier:25,greatsword:50,quarterstaff:.2,longbow:50,"hand-crossbow":75,whip:2,"light-hammer":2,battleaxe:10,flail:10,glaive:20,greataxe:30,halberd:20,lance:10,maul:10,shortsword:10,"heavy-crossbow":50,blowgun:10,greatclub:.2,handaxe:5,javelin:.5,mace:5,"light-crossbow":25,shortbow:25,morningstar:15,pike:5,scimitar:25,trident:5,warhammer:15,"war-pick":5};
const baseArmorGP=Object.fromEntries(Object.entries(armorBase).map(([id,[gp]])=>[id,gp]));
const exactOtherGP={"staff-of-charming":.2,"staff-of-healing":.2,"staff-of-fire":.2,"staff-of-frost":.2,"staff-of-power":.2,"staff-of-swarming-insects":.2,"staff-of-the-woodlands":.2,"staff-of-the-magi":.2,"staff-of-the-python":.2,"staff-of-striking":.2,"staff-of-thunder-and-lightning":.2,"horn-of-valhalla-silver":3,"horn-of-valhalla-brass":3,"horn-of-valhalla-bronze":3,"horn-of-valhalla-iron":3,"horn-of-blasting":3,"dagger-of-venom":2,"mace-of-smiting":5};
const expectedBase=new Map(Object.entries(exactOtherGP));
for(let n=1;n<=3;n++){
 for(const [id,price] of Object.entries(baseWeaponGP))expectedBase.set(`weapon-plus-${n}-${id}`,price);
 for(const [id,price] of Object.entries(baseArmorGP))expectedBase.set(`armor-plus-${n}-${id}`,price);
 expectedBase.set(`shield-plus-${n}`,10);
}
const paidBases=h.professionMaterials.filter(m=>m.id.startsWith("srd52.paid-base."));
assert.equal(paidBases.length,150);assert.equal(expectedBase.size,150);
for(const m of paidBases){
 const id=m.id.slice("srd52.paid-base.".length);
 assert(expectedBase.has(id),id);assert.equal(m.gpValue,expectedBase.get(id),id+" independent purchase value");
 assert.match(m.name,/\u666e\u901a\u57fa\u5e95.*\u8cfc\u8cb7\u53c3\u8003\u50f9/,id+" neutral mundane base and purchase reference price");
 assert.match(m.acquisition,/\u5168\u50f9\u8cfc\u8cb7.*\u53e6\u884c\u88fd\u4f5c/,id+" official alternative acquisition method");
 assert.match(m.acquisition,/\u4e0d\u53ef\u91cd\u8907\u767b\u8a18/,id+" prevent duplicate manual receipt");
 const owning=h.professionRecipes.filter(r=>r.ingredients.some(i=>i.id===m.id));
 assert.equal(owning.length,1,id+" exactly one owning recipe");assert.equal(owning[0].id,"srd52."+id);assert.equal(owning[0].mode,"official");
 assert.deepEqual(owning[0].ingredients.filter(i=>i.id.startsWith("srd52.paid-base.")),[{id:m.id,quantity:1}]);
}
console.log("PASS 150/150 paid-base values and unique owning recipe, quantity one");
