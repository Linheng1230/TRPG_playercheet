"use strict";
const assert=require("node:assert/strict");
const api=require("../assets/house-rules-p0-5r.js");
assert(api.professionRecipes.length>=100,"mass recipes: "+api.professionRecipes.length);
assert(api.professionMaterials.length>=60,"mass materials: "+api.professionMaterials.length);
const byProf={},byRarity={},byMode={};
for(const r of api.professionRecipes){byProf[r.profession]=(byProf[r.profession]||0)+1;byRarity[r.rarity]=(byRarity[r.rarity]||0)+1;byMode[r.mode]=(byMode[r.mode]||0)+1}
for(const p of ["alchemy","smithing","enchanting","crafting","cooking"])assert(byProf[p]>=10,p+" recipes "+byProf[p]);
for(const r of ["common","uncommon","rare","veryRare"])assert(byRarity[r]>=3,r+" recipes "+byRarity[r]);
assert.equal(byMode.official,2);
// Integrated with #402: 45 reference-only official gear recipes on top of 106 craftable
assert.equal(api.professionOfficialGearRecipes.length,45);
assert.equal(api.professionOfficialReferenceRecipes.length,47,"2 craftable + 45 gear, antitoxin once");
assert.equal(new Set([...api.professionRecipes,...api.professionOfficialGearRecipes].map(r=>r.id)).size,151,"151 distinct recipes");
assert(api.professionOfficialGearRecipes.every(r=>r.referenceOnly&&r.mode==="official"&&/官方/.test(r.sourceLabel)&&!api.professionRecipes.some(x=>x.id===r.id)),"gear reference-only, not craftable/tracked");
assert.deepEqual(api.professionOfficialRecipes.find(r=>r.id==="srd52.antitoxin").tools,["草藥工具","釀酒工具"]);
const plate=api.professionOfficialGearRecipes.find(r=>r.id==="srd52.plate-armor");
assert.equal(plate.hours,1200);assert.equal(plate.materialSummary,"原料價值 750 GP");
const mids=new Set(api.professionMaterials.map(m=>m.id));
assert.equal(mids.size,api.professionMaterials.length,"unique material ids");
assert.equal(new Set(api.professionRecipes.map(r=>r.id)).size,api.professionRecipes.length,"unique recipe ids");
for(const r of api.professionRecipes){
  assert(r.ingredients.length>=1&&r.hours>=1&&r.effect&&r.tools.length,r.id);
  for(const i of r.ingredients)assert(mids.has(i.id),r.id+" missing "+i.id);
  if(r.mode==="trial")assert.match(r.sourceLabel,/房規/,r.id);
  if(r.mode==="official")assert.match(r.sourceLabel,/官方/,r.id);
}
// House catalog projection: primary alchemy at PB2 sees common alchemy + official
const house=api.projectProfessionRecipeCatalog({ruleset:"2024",profile:api.PROFILE,selection:{primary:"alchemy",secondary:"cooking"},totalLevel:1,proficiencyBonus:2,recipes:api.professionRecipes,materials:api.professionMaterials});
assert(house.ok&&house.recipes.length>=15,"house visible "+house.recipes.length);
assert(house.recipes.every(r=>r.mode==="official"||["alchemy","cooking"].includes(r.profession)));
assert(house.materials.length>=60);
// General 2024 sees official only
const general=api.projectProfessionRecipeCatalog({ruleset:"2024",profile:null,selection:null,totalLevel:1,proficiencyBonus:2,recipes:api.professionRecipes,materials:api.professionMaterials});
assert.deepEqual(general.recipes.map(r=>r.id).sort(),["srd52.antitoxin","srd52.potion-of-healing"]);
assert.equal(general.materials.length,2);
// Custom-output craft plan (cooking) deducts atomically
const stew=api.professionRecipes.find(r=>r.id==="house.recipe.game-stew");
const gear={professionMaterials24:Object.fromEntries(stew.ingredients.map(i=>[i.id,i.quantity]))};
const plan=api.planProfessionCraft({ruleset:"2024",profile:api.PROFILE,selection:{primary:"cooking",secondary:"alchemy"},totalLevel:1,proficiencyBonus:2,gear,recipeId:stew.id,toolProficiencies:["炊具"],heldTools:["炊具"],gmConfirmed:true,completedHours:stew.hours});
assert(plan.ok,JSON.stringify(plan));assert.equal(plan.output.kind,"custom");assert.deepEqual(plan.gear.professionMaterials24,{});
// Official antitoxin custom output for general character
const anti=api.professionRecipes.find(r=>r.id==="srd52.antitoxin");
const plan2=api.planProfessionCraft({ruleset:"2024",profile:null,selection:null,totalLevel:1,proficiencyBonus:2,gear:{professionMaterials24:{"srd52.raw-materials.antitoxin":1}},recipeId:anti.id,toolProficiencies:["草藥工具"],heldTools:["草藥工具"],timeConfirmed:true,completedHours:40});
assert(plan2.ok&&plan2.output.name==="解毒劑",JSON.stringify(plan2));
console.log("PASS craft mass catalog",api.professionRecipes.length,"recipes",api.professionMaterials.length,"materials",byProf,byRarity,byMode);
