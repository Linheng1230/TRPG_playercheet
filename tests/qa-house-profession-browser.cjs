
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const h=require("../assets/house-rules-p0-5r.js");
const root=path.resolve(__dirname,"..");

assert(h.professionHouseMaterials.every(m=>m.region&&m.acquisition.includes("DM")),"all 86 house materials must have a DM-adjudicated source suggestion");
assert(h.professionHouseMaterials.filter(m=>m.monster).length>=5,"monster material suggestions exist without guaranteed drops");
assert(h.professionOfficialMaterials.every(m=>!m.region&&!m.monster),"no invented official sources");
assert(h.professionHouseMaterials.find(m=>m.id==="house.mat.moonmoss")?.region.includes("森林"));
assert(h.professionHouseMaterials.find(m=>m.id==="house.mat.fire-core")?.monster.includes("火元素"));
const opts=h.professionOptions.map(x=>x.id);
assert.deepEqual(opts,["gathering","alchemy","smithing","enchanting","crafting","cooking"]);
// Six internal IDs are retained for old saves and tool-specific recipes;
// four creator categories are the product contract, not six new professions.
assert.deepEqual(h.professionCreatorOptions.map(x=>[x.id,x.name]),[["gathering","採集"],["alchemy","煉金"],["enchanting","附魔"],["craft","製作"]]);
const craftTools=h.professionCreatorOptions.find(x=>x.id==="craft").tools;
assert.deepEqual(craftTools.map(x=>[x.id,x.name]),[["smithing","鐵匠工具"],["crafting","木工工具"],["cooking","炊具"]]);
assert.equal(h.selectProfessionForCreator(null,"primary","craft").ok,false,"an explicit tool is required");
for(const {id,name} of craftTools){
 const result=h.selectProfessionForCreator(null,"primary","craft",id);
 assert.deepEqual(result,{ok:true,primary:id,secondary:null});
 assert.deepEqual(h.professionToolGrants({primary:result.primary}),[name]);
 const pair=h.selectProfessionForCreator({primary:id},"secondary","gathering");
 assert.deepEqual(pair,{ok:true,primary:id,secondary:"gathering"});
 for(const other of craftTools)assert.equal(h.selectProfessionForCreator({primary:id},"secondary","craft",other.id).reason,"duplicate-profession-category");
}
const legacyPair={primary:"smithing",secondary:"cooking"};
assert.deepEqual(h.restoreProfessionSelectionFields({professionChoices:legacyPair}),{professionChoices:legacyPair});
assert.deepEqual(h.professionToolGrants(legacyPair),["鐵匠工具","炊具"]);
assert.deepEqual(h.selectProfessionForCreator(legacyPair,"primary","craft","smithing"),{ok:true,...legacyPair});

for(const id of opts)assert.equal(h.professionToolGrants({primary:id}).length,1);
assert.deepEqual(h.professionToolGrants(null),[]);
assert.deepEqual(h.professionToolGrants({primary:"alchemy",secondary:"gathering"}),["鍊金工具","草藥工具"]);
assert.deepEqual(h.professionToolGrants({primary:"bad"}),[]);
const select={primary:"alchemy",secondary:"gathering"},base={items:"背包、草藥工具",gold:{gp:20},purchases:{"t:草藥工具":1}};
const initial=h.reconcileProfessionToolGear(base,select);assert.equal(initial.items,"背包、草藥工具、鍊金工具（主要生活技能贈送）、草藥工具（次要生活技能贈送）");assert.deepEqual(initial.gold,base.gold);assert.deepEqual(initial.purchases,base.purchases);
assert.deepEqual(h.reconcileProfessionToolGear(initial,select),initial);
assert.deepEqual(h.professionOwnedGiftTools(initial,select),["鍊金工具","草藥工具"]);
const change=h.reconcileProfessionToolGear(initial,{primary:"smithing",secondary:"gathering"});assert(!change.items.includes("鍊金工具"));assert(change.items.includes("鐵匠工具（主要生活技能贈送）"));assert(change.items.includes("草藥工具、"));
const clear=h.reconcileProfessionToolGear(change,null);assert.equal(clear.items,base.items);assert.deepEqual(h.reconcileProfessionToolGear(clear,select),initial);
const lost={...initial,items:initial.items.replace("、鍊金工具（主要生活技能贈送）","")};const switched=h.reconcileProfessionToolGear(lost,{primary:"smithing",secondary:"gathering"});assert(!switched.items.includes("鐵匠工具"));assert.equal(switched.professionToolGrant24.primary,"lost");assert(!h.reconcileProfessionToolGear(switched,select).items.includes("鍊金工具"));
for(let n=1;n<=20;n++){const pb=2+Math.floor((n-1)/4),r=h.projectProfessionRank(n,pb);assert(r.ok);assert.equal(r.primaryCap,["common","uncommon","rare","veryRare","legendary"][pb-2]);assert.equal(r.secondaryCap,pb===2?"common":"uncommon");}
assert.deepEqual(h.restoreProfessionSelectionFields({}),{});
for(const invalid of [{primary:"alchemy",secondary:"alchemy"},{secondary:"gathering"},{primary:"mining"},{primary:"alchemy",freeTool:true}])assert.throws(()=>h.restoreProfessionSelectionFields({professionChoices:invalid}));


const knowledgeMaterials=[{id:"m",name:"可見素材",status:"ADOPTED"}];
const knowledgeRecipes=["common","uncommon","rare","veryRare","legendary"].map((rarity,i)=>({id:"secret-"+i,name:"QA密方"+i,profession:"alchemy",rarity,status:"ADOPTED",ingredients:[{id:"m",quantity:1}]})).concat([{id:"candidate",name:"QA候選密方",profession:"alchemy",rarity:"common",status:"REFERENCE_ONLY",ingredients:[{id:"m",quantity:1}]}]);
for(let n=1;n<=20;n++){
 for(const slot of ["primary","secondary","none"]){
  const selection=slot==="primary"?{primary:"alchemy"}:slot==="secondary"?{primary:"gathering",secondary:"alchemy"}:null;
  const p=h.projectProfessionRecipeCatalog({ruleset:"2024",profile:h.PROFILE,selection,totalLevel:n,proficiencyBonus:2+Math.floor((n-1)/4),materials:knowledgeMaterials,recipes:knowledgeRecipes});
  assert(p.ok);const count=slot==="none"?0:slot==="primary"?1+Math.floor((n-1)/4):Math.min(2,1+Math.floor((n-1)/4));
  assert.deepEqual(p.recipes.map(x=>x.id),knowledgeRecipes.slice(0,count).map(x=>x.id));
  assert.deepEqual(p.materials[0].recipeIds,p.recipes.map(x=>x.id));
  for(const r of knowledgeRecipes.slice(count))assert(!JSON.stringify(p).includes(r.name)&&!JSON.stringify(p).includes(r.id),"locked recipe data leaked");
 }
}
assert(!h.projectProfessionRecipeCatalog({ruleset:"2014",profile:h.PROFILE,recipes:knowledgeRecipes,materials:knowledgeMaterials}).ok);
console.log("PASS recipe knowledge rank projection 60 cases, reverse index and locked identifiers excluded");
const m1=h.professionTrialMaterials[0].id,r1=h.professionTrialRecipes[0].id;
assert.equal(h.adjustProfessionMaterial({},m1,-1),null);assert.equal(h.adjustProfessionMaterial({},"fake",1),null);assert.equal(h.adjustProfessionMaterial({},m1,1.5),null);assert.equal(h.adjustProfessionMaterial({},m1,10000),null);
const local=h.adjustProfessionMaterial({items:"原裝備",gold:{gp:5}},m1,2);assert.equal(local.professionMaterials24[m1],2);assert.equal(local.items,"原裝備");assert.equal(local.gold.gp,5);assert.equal(h.adjustProfessionMaterial(local,m1,-3),null);assert.deepEqual(h.adjustProfessionMaterial(local,m1,-2).professionMaterials24,{});assert(!h.validateProfessionGear({professionMaterials24:{fake:1}}));assert(!h.validateProfessionGear({professionMaterials24:{[m1]:-1}}));assert(!h.validateProfessionGear({professionTracked24:[r1,r1]}));assert.equal(h.setProfessionRecipeTracking(local,r1,true,[]),null);assert.equal(h.professionRecipeMissing(local,h.professionTrialRecipes[0]).length,2);

const needGear=h.setProfessionRecipeTracking(local,r1,true,h.professionTrialRecipes);
const snapshot=JSON.stringify(needGear);
const needRows=h.projectProfessionGatheringNeeds(needGear,[h.professionTrialRecipes[0],h.professionTrialRecipes[0],{id:"unknown"}]);
assert.equal(needRows.recipeCount,1);assert.equal(needRows.rows.length,3);assert.deepEqual(needRows.rows[0],{id:m1,required:2,recipeCount:1,contributors:[{recipeId:h.professionTrialRecipes[0].id,quantity:2}],held:2,missing:0});
assert.equal(h.projectProfessionGatheringNeeds(needGear,[]).rows.length,0,"locked tracked recipe must not leak into needs");
assert.equal(h.projectProfessionGatheringNeeds({professionMaterials24:{[m1]:-1}},h.professionTrialRecipes).ok,false);
assert.equal(JSON.stringify(needGear),snapshot,"needs must be read only");
const fullStock={professionMaterials24:Object.fromEntries(h.professionTrialRecipes[0].ingredients.map(i=>[i.id,i.quantity]))};
const eligibility={ruleset:"2024",profile:h.PROFILE,selection:select,totalLevel:1,proficiencyBonus:2,gear:fullStock,recipeId:r1,toolProficiencies:["鍊金工具"],heldTools:[],gmConfirmed:false,completedHours:0};
assert.equal(h.planProfessionTrialCraft(eligibility).reason,"tool-required");
assert.equal(h.planProfessionTrialCraft({...eligibility,heldTools:["草藥工具"]}).reason,"tool-required","must hold the same tool that is proficient");
assert.equal(h.planProfessionTrialCraft({...eligibility,heldTools:["鍊金工具"]}).reason,"gm-time-confirmation-required");
console.log("PASS needs deduplication, locked exclusion, read-only and same-tool eligibility");
// Official 2024 craft: general character, 8 hours, atomic deduction, mode isolation.
const oMat=h.professionOfficialMaterials[0].id,oRecipe=h.professionOfficialRecipes[0].id;
assert.notEqual(oRecipe,r1);assert.equal(h.professionOfficialRecipes[0].hours,8);assert.equal(h.professionOfficialRecipes[0].mode,"official");
const generalCatalog=h.projectProfessionRecipeCatalog({ruleset:"2024",profile:null,recipes:h.professionRecipes,materials:h.professionMaterials});
assert.equal(h.professionOfficialRecipes.length,926);
assert.deepEqual(generalCatalog.recipes.map(x=>x.id),h.professionOfficialRecipes.map(x=>x.id));
assert.equal(generalCatalog.materials.length,549);assert.equal(h.professionOfficialReferenceRecipes.length,940);
assert(generalCatalog.recipes.every(x=>x.mode==="official"));assert(generalCatalog.recipes.some(x=>x.id===oRecipe)&&generalCatalog.recipes.some(x=>x.id==="srd52.antitoxin"));
const houseCatalog=h.projectProfessionRecipeCatalog({ruleset:"2024",profile:h.PROFILE,selection:select,totalLevel:1,proficiencyBonus:2,recipes:h.professionRecipes,materials:h.professionMaterials});
assert(houseCatalog.recipes.length>=9&&houseCatalog.recipes.some(x=>x.id===r1));assert(houseCatalog.materials.length>=60);
assert.equal(h.projectProfessionRecipeCatalog({ruleset:"2014",profile:null,recipes:h.professionRecipes,materials:h.professionMaterials}).ok,false);
// GM reference is deliberately read-only, never used by planProfessionCraft.
const parseFrozen=(name,open,close)=>{const s=fs.readFileSync(path.join(__dirname,'../assets/data/'+name),'utf8');return JSON.parse(s.slice(s.indexOf(open,s.indexOf('Object.freeze(')),s.lastIndexOf(close)+1))};
const creatureRows=parseFrozen('creatures-5r.js','[',']'),creatureZh=parseFrozen('creatures-5r-zh.js','{','}');
assert.equal(typeof h.projectProfessionGMReference,'function','GM needs a complete separate read-only projection of existing data');
const gm=h.projectProfessionGMReference({ruleset:'2024',profile:h.PROFILE,selection:select,totalLevel:1,proficiencyBonus:2,creatures:creatureRows,creatureZh});
assert(gm.ok);
const finalMaterialLinks=[
 ["ice-core","cold-resistance-ring","ring-of-cold-resistance|xdmg","enchanting"],
 ["ironwood","ironwood-python-staff","staff-of-the-python|xdmg","crafting"],
 ["worldtree-branch","worldtree-woodlands-staff","staff-of-the-woodlands|xdmg","crafting"]
];
for(const [mat,id,out,prof] of finalMaterialLinks){
 const r=h.professionHouseRecipes.find(x=>x.id==="house.recipe."+id);
 assert(r,"unlinked material has no actual recipe: "+mat);
 assert.equal(r.output.id,out);assert.equal(r.profession,prof);
 assert(r.ingredients.some(x=>x.id==="house.mat."+mat));
 assert(gm.materials.find(x=>x.id==="house.mat."+mat).recipeIds.includes(r.id));
 const args={ruleset:"2024",profile:h.PROFILE,selection:{primary:prof},totalLevel:9,proficiencyBonus:4,gear:{professionMaterials24:Object.fromEntries(r.ingredients.map(x=>[x.id,x.quantity]))},recipeId:r.id,toolProficiencies:r.tools,heldTools:r.tools,gmConfirmed:true,completedHours:r.hours};
 const plan=h.planProfessionCraft(args);assert(plan.ok,JSON.stringify(plan));
 assert.equal(plan.output.id,out);assert.deepEqual(plan.gear.professionMaterials24,{});
 assert.equal(h.planProfessionCraft({...args,profile:null}).reason,"recipe-locked");
}
assert(h.professionHouseMaterials.every(m=>gm.materials.find(x=>x.id===m.id)?.recipeIds.length),"each existing room-rule material links to craftable recipe");
const newMonsterRecipes=[
 ["troll","troll-regeneration","troll-regeneration-ring","ring-of-regeneration|xdmg","enchanting",13],
 ["troll-limb","troll-regeneration","troll-regeneration-ring","ring-of-regeneration|xdmg","enchanting",13],
 ["cloaker","cloaker-membrane","cloaker-displacement-cloak","cloak-of-displacement|xdmg","crafting",9],
 ["nothic","nothic-eye-residue","nothic-seeing-gem","gem-of-seeing|xdmg","enchanting",9]
];
for(const [monster,mat,id,out,prof,lv] of newMonsterRecipes){
 const m=gm.materials.find(x=>x.id==="house.mat."+mat),r=h.professionHouseRecipes.find(x=>x.id==="house.recipe."+id);
 assert(m&&r,"missing explicit monster material and actual recipe: "+monster);
 assert.equal(r.output.id,out);assert.equal(r.profession,prof);assert(r.ingredients.some(x=>x.id===m.id));assert(m.recipeIds.includes(r.id));
 const c=gm.creatures.find(x=>x.id===monster+"|xmm");
 assert(c.candidates.some(x=>x.materialId===m.id&&/DM/.test(x.note)));
 assert.equal(c.sourceStatus,"suggested");
 const args={ruleset:"2024",profile:h.PROFILE,selection:{primary:prof},totalLevel:lv,proficiencyBonus:lv===13?5:4,gear:{professionMaterials24:Object.fromEntries(r.ingredients.map(x=>[x.id,x.quantity]))},recipeId:r.id,toolProficiencies:r.tools,heldTools:r.tools,gmConfirmed:true,completedHours:r.hours};
 assert.equal(h.planProfessionCraft({...args,totalLevel:1,proficiencyBonus:2}).reason,"recipe-locked");assert.equal(h.planProfessionCraft({...args,profile:null}).reason,"recipe-locked");
 const plan=h.planProfessionCraft(args);assert(plan.ok,JSON.stringify(plan));assert.equal(plan.output.id,out);assert.deepEqual(plan.gear.professionMaterials24,{});
}
assert.equal(h.professionHouseMaterials.length,86);
assert.equal(gm.recipes.length,1062);assert.equal(gm.recipes.filter(x=>x.mode==='official').length,926);assert.equal(gm.recipes.filter(x=>x.mode==='trial').length,136);
assert.equal(gm.materials.length,638);assert.equal(gm.creatures.length,520);
assert.deepEqual([...new Set(gm.regionGroups.flatMap(x=>x.materialIds))].sort(),h.professionHouseMaterials.map(x=>x.id).sort());
const gmon=id=>gm.creatures.find(x=>x.id===id),gmat=id=>gm.materials.find(x=>x.id===id);
assert.match(gmon("troll|xmm").contextNote,/0 HP.*再生/);
assert.match(gmon("troll-limb|xmm").contextNote,/24 小時.*枯萎/);
for(const id of ["awakened-tree","treant"]){const c=gmon(id+"|xmm");assert(c.candidates.some(x=>x.materialId==="house.mat.hardwood"&&x.kind==="lair"&&/不需擊殺/.test(x.note)));}
assert(gmon('owlbear|xmm').candidates.some(x=>x.materialId==='house.mat.beast-hide'));
assert(gmon('fire-elemental|xmm').candidates.some(x=>x.materialId==='house.mat.fire-core'));
assert.equal(gmon('kobold-warrior|xmm').candidates.length,0,'no indiscriminate dragon-type harvest');
assert.equal(gmon('merfolk-skirmisher|xmm').candidates.length,0,'no indiscriminate elemental-type harvest');
assert.equal(gmon('elemental-spirit|xphb').candidates.length,0,'no summoned creature material farming');
assert(gmon('adult-red-dragon|xmm').candidates.some(x=>x.materialId==='house.mat.dragoncrystal'&&x.kind==='lair'));
assert(gmon('giant-spider|xmm').candidates.some(x=>x.materialId==='house.mat.spider-silk'&&x.kind==='lair'));
assert(gmon('giant-venomous-snake|xmm').candidates.some(x=>x.materialId==='house.mat.venom-gland'));
assert(gmon('gelatinous-cube|xmm').candidates.some(x=>x.materialId==='house.mat.acid-residue'));
assert(gmon('water-elemental|xmm').candidates.some(x=>x.materialId==='house.mat.water-essence'));
for(const id of ["flying-snake","giant-wasp","purple-worm"])assert(gmon(id+"|xmm").candidates.some(x=>x.materialId==="house.mat.venom-gland"));
assert(gmon("remorhaz|xmm").candidates.some(x=>x.materialId==="house.mat.remorhaz-heat"));
assert(gmon("mimic|xmm").candidates.some(x=>x.materialId==="house.mat.mimic-adhesive"));
assert(gmon("ghost|xmm").candidates.some(x=>x.materialId==="house.mat.spectral-essence"&&x.kind==="residue"));
assert(gmon("shrieker-fungus|xmm").candidates.some(x=>x.materialId==="house.mat.fungal-spore"&&x.kind==="lair"));
assert(gmon("goblin-warrior|xmm").sourceStatus==="equipment","goblin equipment/treasure is not corpse crafting material");
assert(gmon("commoner|xmm").sourceStatus==="equipment");
assert(gmon("elemental-spirit|xphb").sourceStatus==="no-harvest");
assert(gmon("giant-spider|xmm").sourceStatus==="suggested");
assert(gm.creatures.every(x=>["suggested","equipment","no-harvest","unconfigured"].includes(x.sourceStatus)));
// Source-bound non-guaranteed harvest suggestions: exact modern creature IDs.
// Biological/crafted context never copies a creature action onto the item.
for(const id of ["myconid-sprout","myconid-adult","myconid-sovereign"]){
 const c=gmon(id+"|xmm"),m=c.candidates.find(x=>x.materialId==="house.mat.fungal-spore"&&x.kind==="lair");
 assert(m,id+" safe fungal-spore source");assert.match(m.note,/同意.*非活性.*非食材/);
 assert.match(c.contextNote,/孢子.*不.*固定/);
}
assert(gmat("house.mat.fungal-spore").recipeIds.includes("house.recipe.sneezing-dust"));
assert.match(gmat("house.mat.fungal-spore").monster,/蕈人/);
for(const id of ["flesh-golem","gorgon","scarecrow"]){
 const c=gmon(id+"|xmm"),m=c.candidates.find(x=>x.materialId==="house.mat.arcanedust"&&x.kind==="residue");
 assert(m,id+" inert arcane residue source");assert.match(m.note,/失效.*DM.*不保證/);
}
assert.match(gmat("house.mat.arcanedust").monster,/石化鐵牛/);
assert(gmat("house.mat.arcanedust").recipeIds.includes("house.recipe.clockwork-amulet"));
assert(gmon("tree-blight|xmm").candidates.some(x=>x.materialId==="house.mat.hardwood"&&x.kind==="harvest"&&/腐化.*DM/.test(x.note)));
assert(gmon("piranha|xmm").candidates.some(x=>x.materialId==="house.mat.river-fish"&&x.kind==="harvest"&&/淡水.*可食用.*DM/.test(x.note)));
assert(gmat("house.mat.river-fish").recipeIds.includes("house.recipe.grilled-fish"));
for(const [id,pattern] of [["myconid-spore-servant",/屍體.*不反覆/],["gulthias-blight",/種子.*24 小時.*不是.*原料/],["night-hag",/靈魂袋.*塵土.*不是/],["dracolich",/靈魂寶石.*1d20.*不是/]]) {
 const c=gmon(id+"|xmm");assert.equal(c.candidates.length,0,id+" no fake material");assert.match(c.contextNote,pattern);
}
assert.match(gmon("flesh-golem|xmm").contextNote,/閃電.*不是.*雷核/);
assert.match(gmon("gorgon|xmm").contextNote,/石化吐息.*不是/);
assert.match(gmon("scarecrow|xmm").contextNote,/恐懼.*麻痺.*不是/);
// Toxic effects do not prove a recoverable gland: only compatible, safe game-world samples.
for(const id of ["medusa","pseudodragon","dire-worg"]){
 const c=gmon(id+"|xmm");assert(c.candidates.some(x=>x.materialId==="house.mat.venom-gland"&&x.kind==="harvest"&&/DM.*不保證/.test(x.note)),id+" conditional toxic sample");
 assert.match(c.contextNote,/不是.*毒藥/);
}
assert.match(gmat("house.mat.venom-gland").monster,/偽龍.*恐座狼/);
assert(gmat("house.mat.venom-gland").recipeIds.includes("house.recipe.venom-periapt"));
for(const id of ["azer-sentinel","azer-pyromancer"]){
 const c=gmon(id+"|xmm");assert(c.candidates.some(x=>x.materialId==="house.mat.fire-core"&&x.kind==="residue"&&/殘質.*DM.*不保證/.test(x.note)),id+" conditional fire residue");
 assert.match(c.contextNote,/火焰光環.*不是.*火核/);
}
assert.match(gmat("house.mat.fire-core").monster,/火矮人/);
for(const [id,pattern] of [["homunculus",/魔寵.*不反覆/],["shadow-dragon",/不從.*龍色.*鱗片/],["juvenile-shadow-dragon",/不從.*龍色.*鱗片/],["balor",/爆炸.*復生.*不預設/]]){
 const c=gmon(id+"|xmm");assert.equal(c.candidates.length,0,id+" no fixed material");assert.match(c.contextNote,pattern);
}
// Source-specific leather recovery: lawful actual hide from naturally existing animals only.
for(const id of ["camel","mule","pony","draft-horse","riding-horse","warhorse"]){
 const c=gmon(id+"|xmm");
 assert(c.candidates.some(x=>x.materialId==="house.mat.thick-hide"&&x.kind==="harvest"&&/自然個體.*合法.*製革.*DM.*不保證/.test(x.note)),id+" conditional leather source");
 assert.equal(c.sourceStatus,"suggested");
}
assert.match(gmon("riding-horse|xmm").contextNote,/塑像.*還原.*不視為採集來源/);
assert.equal(gmon("warhorse-skeleton|xmm").candidates.length,0,"undead is not a leather source");
assert.match(gmat("house.mat.thick-hide").monster,/駱駝.*騾子.*矮種馬.*馱用馬.*乘用馬.*戰馬/);
assert(gmat("house.mat.thick-hide").recipeIds.includes("house.recipe.boots-false-tracks"));
const hideRecipe=h.professionHouseRecipes.find(r=>r.id==="house.recipe.boots-false-tracks");
assert(hideRecipe.ingredients.some(i=>i.id==="house.mat.thick-hide"));
const hidePlan=h.planProfessionCraft({ruleset:"2024",profile:h.PROFILE,selection:{primary:"crafting",secondary:"gathering"},totalLevel:1,proficiencyBonus:2,gear:{professionMaterials24:Object.fromEntries(hideRecipe.ingredients.map(x=>[x.id,x.quantity]))},recipeId:hideRecipe.id,toolProficiencies:hideRecipe.tools,heldTools:hideRecipe.tools,gmConfirmed:true,completedHours:hideRecipe.hours});
assert(hidePlan.ok,JSON.stringify(hidePlan));assert.equal(hidePlan.output.id,"boots-of-false-tracks|xdmg");assert.deepEqual(hidePlan.gear.professionMaterials24,{});
for(const id of ["reef-shark","hunter-shark","giant-shark"]){
 const c=gmon(id+"|xmm");
 assert(c.candidates.some(x=>x.materialId==="house.mat.thick-hide"&&x.kind==="harvest"&&/自然個體.*合法.*製革.*DM.*不保證/.test(x.note)),id+" conditional aquatic leather source");
 assert(!c.candidates.some(x=>x.materialId==="house.mat.river-fish"),id+" not a freshwater food drop");
 assert.equal(c.sourceStatus,"suggested");
}
for(const id of ["crab","octopus","giant-octopus","giant-squid","seahorse","giant-seahorse","giant-frog","plesiosaurus","killer-whale","archelon"]){
 const c=gmon(id+"|xmm");
 assert(c,id+" canonical identity");
 assert.equal(c.sourceStatus,"unconfigured");
 assert.equal(c.candidates.length,0,id+" no inferred material");
 assert.match(c.contextNote,/無固定|無適用|尚無/);
}
assert.match(gmat("house.mat.thick-hide").monster,/礁鯊.*尋獵鯊.*巨鯊/);
for(const id of ["pegasus","couatl","sphinx-of-secrets","sphinx-of-lore","sphinx-of-valor"]){
 const c=gmon(id+"|xmm");
 assert(c.candidates.some(x=>x.materialId==="house.mat.giant-feather"&&x.kind==="lair"&&/自願.*自然脫落.*實際.*DM.*不保證/.test(x.note)),id+" voluntary feather source");
 assert.equal(c.sourceStatus,"suggested");
}
assert(gmon("dryad|xmm").candidates.some(x=>x.materialId==="house.mat.hardwood"&&x.kind==="lair"&&/自願.*森林.*脫落.*DM.*不保證/.test(x.note)));
for(const id of ["blink-dog","worg","pixie","pixie-wonderbringer","sprite","satyr","satyr-revelmaster","centaur-warden","sea-hag","green-hag","giant-elk","unicorn","sphinx-of-wonder","animal-lord","empyrean","empyrean-iota","faerie-dragon-youth","faerie-dragon-adult"]){
 const c=gmon(id+"|xmm");assert(c,id);
 assert.equal(c.sourceStatus,"unconfigured");assert.equal(c.candidates.length,0);
 assert.match(c.contextNote,/不是|不等於|無固定|尚無|不視為|不是/);
}
assert.match(gmat("house.mat.giant-feather").monster,/天馬.*羽蛇.*隱秘斯芬克斯.*曉諭斯芬克斯.*勇氣斯芬克斯/);
assert.match(gmat("house.mat.hardwood").monster,/樹精/);
for(const [recipeId,outId] of [["house.recipe.feather-fan","quaal-s-feather-token-fan|xdmg"],["house.recipe.staff-birdcalls","staff-of-birdcalls|xdmg"]]){
 const r=h.professionHouseRecipes.find(r=>r.id===recipeId);
 const plan=h.planProfessionCraft({ruleset:"2024",profile:h.PROFILE,selection:{primary:"enchanting",secondary:"gathering"},totalLevel:5,proficiencyBonus:3,gear:{professionMaterials24:Object.fromEntries(r.ingredients.map(x=>[x.id,x.quantity]))},recipeId:r.id,toolProficiencies:r.tools,heldTools:r.tools,gmConfirmed:true,completedHours:r.hours});
 assert(plan.ok,JSON.stringify(plan));assert.equal(plan.output.id,outId);assert.deepEqual(plan.gear.professionMaterials24,{});
}
for(const id of ["hyena","giant-badger","giant-weasel"]){
 const c=gmon(id+"|xmm");assert(c.candidates.some(x=>x.materialId==="house.mat.thick-hide"&&x.kind==="harvest"&&/自然個體.*合法.*製革.*DM.*不保證/.test(x.note)),id+" conditional processed hide");assert.equal(c.sourceStatus,"suggested");
}
assert(gmon("harpy|xmm").candidates.some(x=>x.materialId==="house.mat.giant-feather"&&x.kind==="lair"&&/自願.*自然脫落.*實際.*DM.*不保證/.test(x.note)));
const spider=gmon("spider|xmm");assert(spider.candidates.some(x=>x.materialId==="house.mat.venom-gland"&&x.kind==="harvest"&&/自然.*安全.*DM.*不保證/.test(x.note)));assert(!spider.candidates.some(x=>x.materialId==="house.mat.spider-silk"));
for(const id of ["baboon","badger","bat","cat","eagle","hawk","jackal","lizard","owl","rat","vulture","weasel","blood-hawk","giant-rat","giant-bat","ape","giant-ape","pteranodon","stirge"]){
 const c=gmon(id+"|xmm");assert(c,id);assert.equal(c.sourceStatus,"unconfigured");assert.equal(c.candidates.length,0);assert.match(c.contextNote,/不是|不等於|無固定|尚無|不視為|未證實/);
}
assert.match(gmat("house.mat.thick-hide").monster,/鬣狗.*巨獾.*巨鼬/);
assert.match(gmat("house.mat.giant-feather").monster,/鳥妖/);
assert.match(gmat("house.mat.venom-gland").monster,/普通蜘蛛/);
assert(gmat("house.mat.venom-gland").recipeIds.includes("house.recipe.venom-periapt"));
const flumph=gmon("flumph|xmm");assert(flumph.candidates.some(x=>x.materialId==="house.mat.acid-residue"&&x.kind==="residue"&&/自願.*安全.*DM.*不保證/.test(x.note)),"Flumph voluntary safe acidic residue is a conditional source, never a fixed drop");
assert.match(flumph.contextNote,/酸蝕.*臭液.*不是/);assert.equal(flumph.sourceStatus,"suggested");
for(const id of ["awakened-shrub","frog","twig-blight","needle-blight","vine-blight","grimlock","darkmantle","piercer","gibbering-mouther","grick","grick-ancient","otyugh","intellect-devourer","mind-flayer","mind-flayer-arcanist","beholder","spectator","half-dragon","dragon-turtle","kraken","tarrasque"]){
 const c=gmon(id+"|xmm");assert(c,id);assert.equal(c.sourceStatus,"unconfigured");assert.equal(c.candidates.length,0);assert.match(c.contextNote,/不是|不等於|無固定|尚無|不視為|未證實/);
}
assert.match(gmat("house.mat.acid-residue").monster,/呋嚕/);assert(gmat("house.mat.acid-residue").recipeIds.includes("house.recipe.acid-resistance-potion"));
assert.deepEqual(Object.fromEntries(["suggested","equipment","no-harvest","unconfigured"].map(k=>[k,gm.creatures.filter(x=>x.sourceStatus===k).length])),{"suggested":210,"equipment":118,"no-harvest":57,"unconfigured":135});
// Explicit source guidance is not an automatic drop, and equipment remains a separate status.
const reviewedNoFixed=gm.creatures.filter(x=>x.sourceStatus==="unconfigured"&&x.sourceReviewed===true);
assert.equal(reviewedNoFixed.length,135,"all remaining 135 creatures need explicit reviewed no-fixed-material guidance");
assert(reviewedNoFixed.every(x=>x.candidates.length===0&&x.contextNote));
assert.equal(gm.creatures.filter(x=>x.sourceStatus==="unconfigured"&&x.sourceReviewed!==true).length,0);
assert.equal(gmon("larva|xmm").gearStatus,"pending","material review cannot invent official equipment verification");
assert.match(gmon("raven|xmm").contextNote,/異能塑像.*自然渡鴉/);assert.match(gmon("mastiff|xmm").contextNote,/異能塑像.*自然獒犬/);

for(const [id,slug,kind] of [
 ["carrion-crawler","venom-gland","harvest"],["chuul","chitin","harvest"],["chuul","venom-gland","harvest"],["grell","venom-gland","harvest"],
 ["violet-fungus-necrohulk","fungal-spore","lair"],["gas-spore-fungus","fungal-spore","lair"],["shambling-mound","storm-core","residue"],
 ["peryton","giant-feather","lair"],["giant-owl","giant-feather","lair"],["brazen-gorgon","fire-core","residue"],["hell-hound","fire-core","residue"],["nightmare","fire-core","residue"]
])assert(gmon(id+"|xmm").candidates.some(x=>x.materialId==="house.mat."+slug&&x.kind===kind),id+" source");
for(const id of ["winged-kobold","ogrillon-ogre","cyclops-sentry","cyclops-oracle","fomorian"])assert.equal(gmon(id+"|xmm").sourceStatus,"equipment");
for(const id of ["ice-devil","shadow-demon"]){const c=gmon(id+"|xmm");assert.equal(c.sourceStatus,"no-harvest");assert.match(c.sourceNote,/位面|深淵|地獄/);assert.equal(c.candidates.length,0);}
const offPlaneSources=[
 [["barlgura","chasme","vrock","hezrou","glabrezu","yochlol","nalfeshnee","marilith","goristro"],/無底深淵/],
 [["barbed-devil","chain-devil","bone-devil","horned-devil","erinyes","pit-fiend","rakshasa"],/九層地獄/],
 [["mezzoloth","nycaloth","arcanaloth","ultroloth"],/Gehenna/],
 [["deva","planetar","solar"],/Mount Celestia/],
 [["dao"],/元素土位面/],[["djinni"],/元素氣位面/],[["efreeti"],/元素火位面/],[["marid"],/元素水位面/]
];
for(const [ids,place] of offPlaneSources)for(const id of ids){const c=gmon(id+"|xmm");assert.equal(c.sourceStatus,"no-harvest",id);assert.match(c.sourceNote,place);assert.match(c.sourceNote,/以外.*不提供固定屍體素材/);assert.equal(c.candidates.length,0);}
for(const name of ["monodrone","duodrone","tridrone","quadrone","pentadrone"]){const c=gmon("modron-"+name+"|xmm");assert.equal(c.sourceStatus,"equipment");assert.match(c.sourceNote,/塵土.*穿戴.*攜帶/);}
for(const id of ["lemure","spirit-naga","guardian-naga","revenant","mummy-lord","demilich"])assert.equal(gmon(id+"|xmm").sourceStatus,"unconfigured",id+" restoration alone does not prove lost body");
for(const id of ["empyrean","empyrean-iota"])assert.equal(gmon(id+"|xmm").typeLabel,"天界生物／邪魔（依個體而定）");
// Named setting presets derive only the already-existing house terrain material IDs.
const locations=gm.locationTemplates;
const gmCombinedForestMountainCount=new Set(gm.regionGroups.filter(g=>["forest","mountain"].includes(g.id)).flatMap(g=>g.materialIds)).size;
const phandelverLocations=[
 ["place-neverwinter","Neverwinter",["settlement","coast"]],
 ["place-neverwinter-wood","Neverwinter Wood",["forest"]],
 ["place-triboar-trail","Triboar Trail",["grass","forest"]],
 ["place-sword-mountains","Sword Mountains",["mountain","cold"]],
 ["place-cragmaw-hideout","Cragmaw Hideout",["cave","forest"]],
 ["place-redbrand-hideout","Redbrand Hideout",["cave"]],
 ["place-cragmaw-castle","Cragmaw Castle",["forest","ruin"]],
 ["place-thundertree","Thundertree",["forest","ruin"]],
 ["place-old-owl-well","Old Owl Well",["grass","ruin"]],
 ["place-conyberry","Conyberry",["grass","ruin"]],
 ["place-agatha-lair","Agatha's Lair",["forest"]],
 ["place-wyvern-tor","Wyvern Tor",["grass","mountain"]]
];
for(const [id,en,terrain] of phandelverLocations){
 const l=locations.find(x=>x.id===id);assert(l,"Missing campaign waypoint "+en);
 assert.equal(l.english,en);assert.deepEqual(l.terrainIds,terrain);
 assert(l.name&&l.name!==en,"Chinese location descriptor required");
}
const realmsLocations=[
 ["place-waterdeep","Waterdeep",["settlement","coast"]],
 ["place-baldurs-gate","Baldur's Gate",["settlement","coast","water"]],
 ["place-candlekeep","Candlekeep",["settlement","coast"]],
 ["place-mount-hotenow","Mount Hotenow",["mountain","fire"]],
 ["place-icewind-dale","Icewind Dale",["cold","mountain","water","settlement"]],
 ["place-ten-towns","Ten-Towns",["settlement","cold","water"]],
 ["place-sea-moving-ice","Sea of Moving Ice",["cold","coast"]],
 ["place-calimshan","Calimshan",["desert","coast","settlement"]],
 ["place-calimport","Calimport",["settlement"]],
 ["place-dalelands","Dalelands",["grass","forest","farm","ruin","settlement"]],
 ["place-cormanthor","Cormanthor",["forest","ruin"]],
 ["place-myth-drannor","Myth Drannor",["ruin","forest"]],
 ["place-chult","Chult",["forest","coast","ruin","wild"]],
 ["place-port-nyanzaru","Port Nyanzaru",["settlement","coast"]],
 ["place-moonshae","Moonshae Isles",["coast","forest","settlement","ruin"]],
 ["place-underdark","Underdark",["cave"]],
 ["place-menzoberranzan","Menzoberranzan",["cave","settlement"]],
 ["place-stormwreck-isle","Stormwreck Isle",["coast","ruin"]]
];
for(const [id,en,terrain] of realmsLocations){
 const l=locations.find(x=>x.id===id);assert(l,"Missing Faerûn waypoint "+en);
 assert.equal(l.english,en);assert.deepEqual(l.terrainIds,terrain);
 assert(l.name&&l.name!==en);assert.match(l.geographySource,/^https:\/\/www\.dndbeyond\.com\/(?:posts|resources)\//);
}
const swordCoastExtension=[
 ["place-axeholm","Axeholm",["mountain","cave","ruin"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-butterskull-ranch","Butterskull Ranch",["farm","grass"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-circle-of-thunder","Circle of Thunder",["forest","ruin"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-dragon-barrow","Dragon Barrow",["grass","ruin"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-dwarven-excavation","Dwarven Excavation",["mountain","ruin"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-falcons-hunting-lodge","Falcon's Hunting Lodge",["forest","wild"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-gnomengarde","Gnomengarde",["cave","settlement"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-icespire-hold","Icespire Hold",["mountain","cold","ruin"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-loggers-camp","Loggers' Camp",["forest","water"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-mountains-toe-gold-mine","Mountain's Toe Gold Mine",["mountain","cave"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-shrine-of-savras","Shrine of Savras",["grass","ruin"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-tower-of-storms","Tower of Storms",["coast","ruin"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-umbrage-hill","Umbrage Hill",["grass","settlement"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-woodland-manse","Woodland Manse",["forest","ruin"],"https://www.dndbeyond.com/sources/dnd/doip"],
 ["place-high-moor","High Moor",["swamp","grass"],"https://www.dndbeyond.com/posts/532-encounter-of-the-week-trollclaw-terrors"],
 ["place-secomber","Secomber",["settlement"],"https://www.dndbeyond.com/posts/783-heroic-chronicle-sword-coast-and-the-north"],
 ["place-trollclaws","Trollclaws",["grass","mountain","water"],"https://www.dndbeyond.com/posts/532-encounter-of-the-week-trollclaw-terrors"],
 ["place-winding-water","Winding Water",["water"],"https://www.dndbeyond.com/posts/532-encounter-of-the-week-trollclaw-terrors"],
 ["place-dragonspear-castle","Castle Dragonspear",["ruin"],"https://www.dndbeyond.com/posts/532-encounter-of-the-week-trollclaw-terrors"],
 ["place-boareskyr-bridge","Boareskyr Bridge",["water","settlement"],"https://www.dndbeyond.com/posts/532-encounter-of-the-week-trollclaw-terrors"],
 ["place-goldenfields","Goldenfields",["farm","settlement"],"https://www.dndbeyond.com/posts/518-where-will-you-base-your-acquisitions-incorporated"],
 ["place-red-larch","Red Larch",["settlement"],"https://www.dndbeyond.com/posts/518-where-will-you-base-your-acquisitions-incorporated"],
 ["place-triboar","Triboar",["settlement"],"https://www.dndbeyond.com/posts/518-where-will-you-base-your-acquisitions-incorporated"],
 ["place-bryn-shander","Bryn Shander",["settlement","cold"],"https://www.dndbeyond.com/posts/518-where-will-you-base-your-acquisitions-incorporated"]
];
for(const [id,en,terrain,source] of swordCoastExtension){
 const l=locations.find(x=>x.id===id);assert(l,"Missing Sword Coast waypoint "+en);
 assert.equal(l.english,en);assert.deepEqual(l.terrainIds,terrain);assert.equal(l.geographySource,source);assert(l.name&&l.name!==en);
}
const northSettlementExtension=[
 ["place-amphail","Amphail",["settlement"]],
 ["place-longsaddle","Longsaddle",["settlement"]],
 ["place-mirabar","Mirabar",["settlement"]],
 ["place-silverymoon","Silverymoon",["settlement"]],
 ["place-yartar","Yartar",["settlement"]],
 ["place-citadel-adbar","Citadel Adbar",["settlement"]],
 ["place-citadel-felbarr","Citadel Felbarr",["settlement"]],
 ["place-gauntlgrym","Gauntlgrym",["settlement"]],
 ["place-ironmaster","Ironmaster",["settlement"]],
 ["place-mithral-hall","Mithral Hall",["settlement"]],
 ["place-sundabar","Sundabar",["settlement"]],
 ["place-thornhold","Thornhold",["settlement"]],
 ["place-mintarn","Mintarn",["coast","settlement"]],
 ["place-northlander-isles","Northlander Isles",["coast","settlement"]],
 ["place-orlumbor","Orlumbor",["coast","settlement"]],
 ["place-southern-isles","Southern Isles",["coast","settlement"]],
 ["place-evermeet","Evermeet",["coast","settlement"]],
 ["place-darkhold","Darkhold",["settlement"]],
 ["place-elturel","Elturel",["settlement"]],
 ["place-evereska","Evereska",["settlement"]],
 ["place-hartsvale","Hartsvale",["settlement"]],
 ["place-helms-hold","Helm's Hold",["settlement"]],
 ["place-hardbuckler","Hardbuckler",["settlement"]],
 ["place-luskan","Luskan",["settlement"]],
 ["place-trielta-hills","Trielta Hills",["grass"]],
 ["place-uthgardt-lands","Uthgardt Lands",["wild"]],
 ["place-gracklstugh","Gracklstugh",["cave","settlement"]],
 ["place-mantol-derith","Mantol-Derith",["cave","settlement"]],
 ["place-blingdenstone","Blingdenstone",["cave","settlement"]],
 ["place-greenest","Greenest",["settlement"]]
];
for(const [id,en,terrain] of northSettlementExtension){
 const l=locations.find(x=>x.id===id);assert(l,"Missing northern settlement waypoint "+en);
 assert.equal(l.english,en);assert.deepEqual(l.terrainIds,terrain);assert.equal(l.geographySource,"https://www.dndbeyond.com/posts/783-heroic-chronicle-sword-coast-and-the-north");assert(l.name&&l.name!==en);
}
const realmsRegionalExtension=[
 ["place-bremen","Bremen",["settlement","cold"],"https://www.dndbeyond.com/sources/dnd/idrotf"],
 ["place-caer-dineval","Caer-Dineval",["settlement","cold"],"https://www.dndbeyond.com/sources/dnd/idrotf"],
 ["place-caer-konig","Caer-Konig",["settlement","cold"],"https://www.dndbeyond.com/sources/dnd/idrotf"],
 ["place-dougans-hole","Dougan's Hole",["settlement","cold"],"https://www.dndbeyond.com/sources/dnd/idrotf"],
 ["place-easthaven","Easthaven",["settlement","cold"],"https://www.dndbeyond.com/sources/dnd/idrotf"],
 ["place-good-mead","Good Mead",["settlement","cold"],"https://www.dndbeyond.com/sources/dnd/idrotf"],
 ["place-lonelywood","Lonelywood",["settlement","cold"],"https://www.dndbeyond.com/sources/dnd/idrotf"],
 ["place-targos","Targos",["settlement","cold"],"https://www.dndbeyond.com/sources/dnd/idrotf"],
 ["place-termalaine","Termalaine",["settlement","cold"],"https://www.dndbeyond.com/sources/dnd/idrotf"],
 ["place-high-hall","High Hall",["settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-wyrms-crossing","Wyrm's Crossing",["settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-wyrms-rock","Wyrm's Rock",["settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-basilisk-gate","Basilisk Gate",["settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-black-dragon-gate","Black Dragon Gate",["settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-dusthawk-hill","Dusthawk Hill",["grass"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-riverveins","Riverveins",["coast","cave"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-calim-desert","Calim Desert",["desert"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-memnon","Memnon",["settlement","coast"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-burin-bir","Burin Bir",["settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-gozva-ka","Gozva Ka",["settlement","desert"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-miziltep","Miziltep",["settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-lake-sember","Lake Sember",["water"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-shadowdale","Shadowdale",["settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-archendale","Archendale",["settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-semberholme","Semberholme",["forest","settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-tangled-trees","Tangled Trees",["forest","settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-reghed-glacier","Reghed Glacier",["cold"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-kelvins-cairn","Kelvin's Cairn",["mountain","cold","cave"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-spine-of-the-world","Spine of the World",["mountain","cold"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-caer-allisyn","Caer Allisyn",["coast","ruin"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-alaron","Alaron",["coast","settlement"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-kressilac","Kressilac",["coast"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-moray","Moray",["coast","wild"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-maelstrom","Maelstrom",["coast"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-gwynneth","Gwynneth",["coast"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"],
 ["place-omans-isle","Oman's Isle",["coast"],"https://www.dndbeyond.com/posts/2079-from-icewind-dale-to-calimport-a-sandbox-of"]
];
for(const [id,en,terrain,source] of realmsRegionalExtension){
 const l=locations.find(x=>x.id===id);assert(l,"Missing regional waypoint "+en);
 assert.equal(l.english,en);assert.deepEqual(l.terrainIds,terrain);assert.equal(l.geographySource,source);assert(l.name&&l.name!==en);
}
assert.equal(new Set(locations.map(l=>l.id)).size,locations.length);
const thayGeographySource="https://www.dndbeyond.com/posts/2225-welcome-to-thay-a-travelers-guide-to-the-red";
const thayWaypoints=[
 ["place-thay","Thay",["desert","farm","mountain","settlement"]],
 ["place-lower-thay","Lower Thay",["farm"]],
 ["place-thayan-plateau","Thayan Plateau",["grass","settlement"]],
 ["place-thaymount","Thaymount",["mountain"]],
 ["place-alaor","The Alaor",["coast","settlement"]],
 ["place-ala-city","Ala City",["coast","settlement"]],
 ["place-alaor-major","Alaor Major",["coast"]],
 ["place-delhumide","Delhumide",["farm","ruin"]],
 ["place-eltabbar","Eltabbar",["settlement"]],
 ["place-gauros","Gauros",["mountain"]],
 ["place-fort-gar","Fort Gar",["settlement"]],
 ["place-lapendrar","Lapendrar",["farm","settlement"]],
 ["place-escalant","Escalant",["settlement"]],
 ["place-amruthar","Amruthar",["settlement"]],
 ["place-priador","Priador",["settlement"]],
 ["place-bezantur","Bezantur",["settlement"]],
 ["place-pyarados","Pyarados",["mountain","cave","settlement"]],
 ["place-sunrise-mountains","Sunrise Mountains",["mountain","cave"]],
 ["place-surthay","Surthay",["swamp"]],
 ["place-surmarsh","Surmarsh",["swamp"]],
 ["place-szul","Szul",["settlement"]],
 ["place-thay-citadel","The Citadel",["settlement","mountain"]],
 ["place-thazalhar","Thazalhar",["settlement"]],
 ["place-thazalhar-station","Thazalhar Station",["settlement"]],
 ["place-tyraturos","Tyraturos",["settlement"]],
 ["place-high-road-thay","High Road",["settlement"]]
];
for(const [id,en,terrain] of thayWaypoints){
 const l=locations.find(x=>x.id===id);assert(l,"Missing Thay waypoint "+en);
 assert.equal(l.english,en);assert.deepEqual(l.terrainIds,terrain);assert.equal(l.geographySource,thayGeographySource);assert(l.name&&l.name!==en);
}
assert.equal(locations.length,158);
for(const l of locations){assert(l.terrainIds.length>0&&l.materialIds.length>0);assert.deepEqual([...new Set(l.materialIds)].sort(),[...new Set(l.terrainIds.flatMap(id=>gm.regionGroups.find(g=>g.id===id).materialIds))].sort());assert(l.materialIds.every(id=>gmat(id).mode==="trial"));}
assert(locations.find(l=>l.id==="place-misty-forest").materialIds.includes("house.mat.moonmoss"));
assert(locations.find(l=>l.id==="place-sword-coast").materialIds.includes("house.mat.saltcrystal"));
assert(locations.find(l=>l.id==="place-wave-echo-cave").materialIds.includes("house.mat.iron-ore"));
assert(locations.find(l=>l.id==="place-firehammer-hold").materialIds.includes("house.mat.coal"));
assert(gm.materials.filter(m=>m.mode==="trial").every(m=>typeof m.gmHint==="string"&&m.gmHint.length>5));
assert(gm.materials.filter(m=>m.mode==="official").every(m=>!m.gmHint));
assert.match(gmat("house.mat.moonmoss").gmHint,/自然.*求生/);
assert.match(gmat("house.mat.iron-ore").gmHint,/礦脈/);
assert.match(gmat("house.mat.venom-gland").gmHint,/DM.*核准/);
for(const [id,weapon] of [["skeleton","短劍"],["centaur-trooper","長弓"],["wererat","手弩"],["werewolf","長弓"],["wereboar","標槍"],["weretiger","長弓"],["werebear","手斧"]]){const c=gmon(id+"|xmm");assert.equal(c.sourceStatus,"equipment");assert.match(c.sourceNote,new RegExp(weapon));assert.match(c.sourceNote,/不保證|不等於/);}
assert.match(gmon("werewolf|xmm").sourceNote,/人形或混合形態/);
for(const [monster,material,kind,recipe] of [
 ["giant-toad","venom-gland","harvest","venom-periapt"],
 ["giant-toad","acid-residue","residue","acid-resistance-potion"],
 ["drider","spider-silk","lair","web-wand"]
]){
 const c=gmon(monster+"|xmm"),m=gmat("house.mat."+material);assert(c.candidates.some(x=>x.materialId===m.id&&x.kind===kind),monster+" lacks actual linked material "+material);assert(m.recipeIds.includes("house.recipe."+recipe));assert(m.monster.includes(monster==="giant-toad"?"巨蟾":"蛛化卓爾"));
}
assert.match(gmon("giant-toad|xmm").contextNote,/毒素.*胃酸.*不保證/);
assert.match(gmon("drider|xmm").contextNote,/蛛網術.*失效.*不是/);
for(const [id,pattern] of [["giant-fire-beetle",/發光.*死亡後.*不保證/],["rust-monster",/鏽蝕.*不是酸蝕.*不可/],["roper",/觸手.*再生.*不反覆/],["hydra",/頭部.*再生.*不反覆/]]){
 assert.match(gmon(id+"|xmm").contextNote,pattern,id+" lacks harvest limit");
}
assert.equal(gmon("rust-monster|xmm").candidates.length,0);assert.equal(gmon("roper|xmm").candidates.length,0);

const verifiedGear=[["goblin-minion",/匕首.*3/],["goblin-warrior",/皮甲.*彎刀.*盾牌.*短弓/],["goblin-boss",/鍊.*彎刀.*盾牌.*短弓/],["hobgoblin-warrior",/半身.*長弓.*長劍.*盾牌/],["hobgoblin-captain",/巨劍.*半身.*長弓/],["bugbear-warrior",/獸皮甲.*輕錘.*3/],["bugbear-stalker",/鍊.*標槍.*6.*晨星/],["centaur-trooper",/胸甲.*長弓.*長槍/],["skeleton",/短弓.*短劍/],["wereboar",/標槍.*6/],["werebear",/手斧.*4/],["bandit",/皮甲.*輕弩.*彎刀/],["bandit-captain",/手槍.*彎刀.*鑲釘皮甲/],["guard",/鍊.*盾牌.*矛/],["guard-captain",/胸甲.*標槍.*6.*長劍.*盾牌/],["scout",/皮甲.*長弓.*短劍/]];
for(const [id,pattern] of verifiedGear){
 const c=gmon(id+"|xmm");assert.equal(c.gearStatus,"verified",id+" exact official Gear field is missing");
 assert.match(c.sourceNote,pattern,id);assert.match(c.sourceNote,/官方裝備欄.*不保證.*特殊/);
}
for(const [id,pattern] of [["merrow",/魚叉/],["fire-giant",/火焰劍.*投擲鎚/]]){
 const c=gmon(id+"|xmm");assert.equal(c.gearStatus,"none");assert.equal(c.sourceStatus,"unconfigured");assert.match(c.sourceNote,pattern);assert.match(c.sourceNote,/未列於裝備欄.*無法使用/);
}
const srdGear=[
 ["assassin",260,/輕弩.*短劍.*鑲釘皮甲/],["berserker",263,/巨斧.*獸皮甲/],["commoner",275,/棍棒/],["cultist",278,/皮甲.*鐮刀/],["cultist-fanatic",278,/聖徽.*皮甲/],["druid",282,/鑲釘皮甲/],["ettin",284,/戰斧.*晨星/],["gladiator",289,/盾牌.*矛.*3.*鑲釘皮甲/],["knight",302,/巨劍.*重弩.*全身板甲/],["kobold-warrior",302,/匕首.*3/],["lich",304,/材料包/],["mage",305,/魔杖/],["archmage",305,/魔杖/],["noble",312,/胸甲.*刺劍/],["ogre",312,/巨棒.*標槍.*3/],["pirate",314,/匕首.*6.*皮甲/],["pirate-captain",314,/手槍.*刺劍/],["priest-acolyte",316,/鍊甲衫.*聖徽.*釘頭錘/],["priest",316,/鍊甲衫.*聖徽.*釘頭錘/],["spy",329,/手弩.*短劍.*盜賊工具/],["tough",332,/重弩.*皮甲.*釘頭錘/],["tough-boss",332,/鍊甲.*重弩.*戰錘/],["vampire-familiar",334,/匕首.*10/],["warrior-infantry",336,/鍊甲衫.*矛/],["warrior-veteran",337,/巨劍.*重弩.*板條甲/],["wight",341,/鑲釘皮甲/]];
for(const [id,page,pattern] of srdGear){
 const c=gmon(id+"|xmm");assert.equal(c.gearStatus,"verified",id+" missing actual SRD Gear");
 assert.match(c.sourceNote,pattern,id);assert.equal(c.gearSourcePage,page);assert.equal(c.gearSourceUrl,"https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page="+page);
}
assert.equal(gm.creatures.filter(c=>c.gearStatus==="verified").length,46,"45 SRD Gear fields plus one additional public Basic Rules Gear field");
assert.equal(gmon("goblin-warrior|xmm").gearSourcePage,290);
assert.equal(gmon("merrow|xmm").gearSourcePage,308);assert.equal(gmon("fire-giant|xmm").gearSourcePage,285);
assert.equal(gm.creatures.filter(c=>c.gearStatus==="none").length,289,"285 SRD plus four additional public Basic Rules stat blocks without Gear");
assert.equal(gm.creatures.filter(c=>c.gearStatus==="pending").length,168,"only actual unresolved XMM Gear records remain pending");
const nonLootGear=gm.creatures.filter(c=>c.gearStatus==="not-applicable");
assert.equal(nonLootGear.length,17,"non-independent spell/class/DMG forms are not ordinary equipment loot sources");
assert.deepEqual(nonLootGear.map(c=>c.id).sort(),creatureRows.filter(c=>["XDMG","XPHB"].includes(c.source)).map(c=>c.id).sort());
for(const c of nonLootGear){assert(c.ephemeral);assert.equal(c.gearSourceUrl,null);assert.equal(c.sourceStatus,"no-harvest");assert.equal(c.candidates.length,0);}

assert.equal(gmon("worg|xmm").gearStatus,"none");assert(gmon("worg|xmm").gearSourcePage>0);
assert.equal(gmon("will-o-wisp|xmm").gearStatus,"none");assert.equal(gmon("will-o-wisp|xmm").gearSourcePage,341);
const publicGear=[["bullywug-bog-sage","BullywugBogSage","verified",/材料包/],["bullywug-warrior","BullywugWarrior","none",/公開原文未列裝備欄/],["carrion-crawler","CarrionCrawler","none",null],["nothic","Nothic","none",null],["slaad-tadpole","SlaadTadpole","none",null]];
for(const [id,anchor,status,pattern] of publicGear){const c=gmon(id+"|xmm");assert.equal(c.gearStatus,status);assert.equal(c.gearSourcePage,null);assert.equal(c.gearSourceLabel,"5R 公開原文");assert.equal(c.gearSourceUrl,"https://www.dndbeyond.com/sources/dnd/br-2024/creature-stat-blocks#"+anchor);if(pattern)assert.match(c.sourceNote,pattern);}
assert.equal(gmon("beholder|xmm").gearStatus,"pending");assert.equal(gmon("beholder|xmm").gearSourceUrl,null);
assert.equal(gmon("giant-fly|xdmg").gearStatus,"not-applicable");
assert.equal(gmon("giant-toad|xmm").gearStatus,"none");assert.equal(gmon("giant-toad|xmm").candidates.length,2,"official gear absence does not remove house material options");
assert.equal(gmon("roper|xmm").gearStatus,"none");assert.match(gmon("roper|xmm").contextNote,/觸手.*再生/);
assert.match(gmon("worg|xmm").sourceNote,/SRD.*未列裝備欄/);



// Item-origin forms are distinct from naturally occurring creatures.
const ebonyFly=gmon("giant-fly|xdmg");
assert.equal(ebonyFly.sourceStatus,"no-harvest","the XDMG item-form stat block does not leave fixed remains");
assert.equal(ebonyFly.candidates.length,0);
assert.match(ebonyFly.contextNote,/黑檀.*0.*還原/);
for(const id of ["griffon","lion","giant-goat","riding-horse","elephant","mastiff","giant-owl","raven","nightmare"]){
 const c=gmon(id+"|xmm");assert.match(c.contextNote,/塑像.*0.*還原.*自然/);
}
assert.match(gmon("giant-goat|xmm").contextNote,/號角|羊角/);
assert.match(gmon("giant-goat|xmm").contextNote,/武器.*消失/);
assert.equal(gmon("griffon|xmm").sourceStatus,"suggested");
assert(gmon("griffon|xmm").candidates.some(x=>x.materialId==="house.mat.beast-hide"));
assert(!gmon("owlbear|xmm").contextNote,"unrelated creatures must not inherit item restrictions");
assert.match(gmon("balor|xmm").contextNote,/爆炸.*無底深淵.*復生/);
const recoveryContext=[
 ["lemure",/九層地獄.*1d10.*聖水/],
 ["flameskull",/1 小時.*聖水/],
 ["revenant",/24 小時.*另一具.*屍體/],
 ["graveyard-revenant",/24 小時.*另一批.*屍體/],
 ["haunting-revenant",/24 小時.*另一.*物件或建築/],
 ["spirit-naga",/1d6.*祈願/],
 ["guardian-naga",/1d6.*遺骸/],
 ["aboleth",/5d10.*新身體/],
 ["mummy-lord",/心臟.*24 小時/],
 ["death-knight",/贖罪.*1d10/],
 ["demilich",/1d10.*祈願/],
 ["vampire",/霧.*2 小時/],
 ["vampire-umbral-lord",/棲所.*流水.*陽光/],
 ["arch-hag",/30 呎.*1 HP/],
 ["blob-of-annihilation",/消失.*黏液.*非固定/],
 ["flaming-skeleton",/爆炸.*不保證/]
];
for(const [id,pattern] of recoveryContext){
 const c=gmon(id+"|xmm");assert.match(c.contextNote,pattern,id+" exact encounter source context");
 assert.equal(c.sourceStatus,"unconfigured",id+" no fabricated fixed drop");
 assert.equal(c.candidates.length,0);
}
for(const id of ["mud-mephit","smoke-mephit","steam-mephit","dust-mephit","ice-mephit","magma-mephit","magmin","gas-spore-fungus"]){
 const c=gmon(id+"|xmm");assert.match(c.contextNote,/爆炸|爆裂/);assert.equal(c.sourceStatus,"suggested");assert(c.candidates.length);
}


assert.equal(gmon("wight|xmm").sourceStatus,"equipment","only the explicit armor is recoverable");assert.equal(gmon("wight|xmm").candidates.length,0);assert.match(gmon("wight|xmm").contextNote,/死靈劍.*死靈弓.*不列於裝備欄/);

assert(gmat("house.mat.spectral-essence").recipeIds.includes("house.recipe.spectral-oil"));
assert(gmat("house.mat.fungal-spore").recipeIds.includes("house.recipe.sneezing-dust"));

assert(gmat('house.mat.spider-silk').recipeIds.some(id=>id.endsWith('spider-slippers')));
assert(gmat('house.mat.spider-silk').recipeIds.some(id=>id.endsWith('web-wand')));
assert(gmat('house.mat.coastal-kelp').recipeIds.some(id=>id.endsWith('deep-candle')));
assert(gm.regionGroups.find(x=>x.id==='coast').materialIds.includes('house.mat.coastal-kelp'));
assert(gm.regionGroups.find(x=>x.id==='desert').materialIds.includes('house.mat.desert-crystal'));
global.window={}; require('../assets/data/magic-items-5r.js');
const magicOutput=global.window.ZIZI_5R_MAGIC_ITEMS;
for(const row of gm.creatures.filter(c=>c.sourceItemId)){
 const source=magicOutput.find(x=>x.id===row.sourceItemId);
 assert(source&&source.sections.some(x=>/reverts to a figurine early.*0 Hit Points/.test(x.t)),row.id+" has an actual canonical item-source property");
}
assert.equal(gm.creatures.filter(c=>c.sourceItemId).length,10);

for(const color of ['black','blue','brass','bronze','copper','gold','green','red','silver','white']){
 const mat='house.mat.'+color+'-dragon-scale', recipe='house.recipe.'+color+'-dragon-scale-mail';
 const c=gmon('adult-'+color+'-dragon|xmm').candidates;
 assert(c.some(x=>x.materialId===mat&&x.kind==='harvest'),color+' specific scale');
 assert.equal(c.filter(x=>x.materialId.endsWith('-dragon-scale')).length,1,'only matching color');
 const r=h.professionHouseRecipes.find(x=>x.id===recipe);
 assert.equal(r.output.id,color+'-dragon-scale-mail|xdmg');
 assert(r.ingredients.some(x=>x.id===mat));
 assert(gmat(mat).recipeIds.includes(recipe));assert.equal(r.rarity,'veryRare');
}
const newRecipes=h.professionHouseRecipes.slice(-32);
for(const r of newRecipes){const item=magicOutput.find(x=>x.id===r.output.id);assert(item,r.id+' native item');assert.equal(r.rarity,item.rarity.replace('very rare','veryRare'));assert(r.ingredients.every(x=>h.professionMaterials.some(m=>m.id===x.id)));}
const craftNew=h.professionHouseRecipes.find(x=>x.id==='house.recipe.spider-slippers');
const craftArgs={ruleset:'2024',profile:h.PROFILE,selection:{primary:'crafting'},totalLevel:5,proficiencyBonus:3,gear:{professionMaterials24:Object.fromEntries(craftNew.ingredients.map(x=>[x.id,x.quantity]))},recipeId:craftNew.id,toolProficiencies:craftNew.tools,heldTools:craftNew.tools,gmConfirmed:true,completedHours:craftNew.hours};
assert.equal(h.planProfessionCraft({...craftArgs,totalLevel:1,proficiencyBonus:2}).reason,'recipe-locked');
assert.equal(h.planProfessionCraft({...craftArgs,profile:null}).reason,'recipe-locked');
assert.equal(h.planProfessionCraft({...craftArgs,gmConfirmed:false}).reason,'gm-time-confirmation-required');
const newPlan=h.planProfessionCraft(craftArgs);assert(newPlan.ok);assert.equal(newPlan.output.id,'slippers-of-spider-climbing|xdmg');assert.deepEqual(newPlan.gear.professionMaterials24,{});

assert(gmat('house.mat.moonmoss').recipeIds.some(id=>id.endsWith('potion-invisibility')));
assert(!houseCatalog.recipes.some(x=>x.id.endsWith('potion-invisibility')),'player lock unchanged at level1');
const locked=gm.recipes.find(x=>x.mode==='trial'&&x.id.endsWith('potion-invisibility'));assert.equal(h.planProfessionCraft({...eligibility,referenceOnly:true,recipeId:locked.id}).reason,'recipe-locked');
assert.equal(h.projectProfessionGMReference({ruleset:'2024',profile:null,creatures:creatureRows,creatureZh}).ok,false,'no house DM data in official mode');
assert.equal(h.projectProfessionGMReference({ruleset:'2014',profile:h.PROFILE,creatures:creatureRows,creatureZh}).ok,false);
console.log('PASS GM 520 creature search, complete existing recipe backlinks, proposed sources and lock isolation');

const oGear={professionMaterials24:{[oMat]:1}};
const oArgs={ruleset:"2024",profile:null,gear:oGear,recipeId:oRecipe,toolProficiencies:["草藥工具"],heldTools:["草藥工具"],timeConfirmed:false,completedHours:0};
assert.equal(h.planProfessionCraft({...oArgs,heldTools:[]}).reason,"tool-required");
assert.equal(h.planProfessionCraft({...oArgs,toolProficiencies:[]}).reason,"tool-required");
assert.equal(h.planProfessionCraft({...oArgs,gear:{}}).reason,"materials-required");
assert.equal(h.planProfessionCraft(oArgs).reason,"time-confirmation-required");
assert.equal(h.planProfessionCraft({...oArgs,gmConfirmed:true,completedHours:8}).reason,"time-confirmation-required","official needs time confirmation, not DM confirmation");
assert.equal(h.planProfessionTrialCraft({...oArgs,profile:h.PROFILE,selection:select,totalLevel:1,proficiencyBonus:2}).reason,"recipe-locked","trial planner rejects official recipe");
let work=h.updateProfessionWork(oArgs,"start");assert.equal(work.professionWork24[oRecipe],0);
for(let i=0;i<8;i++)work=h.updateProfessionWork({...oArgs,gear:work},"hour");
assert.equal(work.professionWork24[oRecipe],8);assert.equal(h.updateProfessionWork({...oArgs,gear:work},"hour"),null);
const cancelled=h.updateProfessionWork({...oArgs,gear:work},"cancel");assert.deepEqual(cancelled.professionWork24,{});assert.equal(cancelled.professionMaterials24[oMat],1,"cancel keeps materials");
assert.equal(h.finishProfessionWork({...oArgs,gear:work}).reason,"time-confirmation-required");
const done=h.finishProfessionWork({...oArgs,gear:work,timeConfirmed:true});
assert(done.ok);assert.equal(done.outputId,"potion-of-healing|xdmg");assert.deepEqual(done.gear.professionMaterials24,{});assert.deepEqual(done.gear.professionWork24,{});assert.deepEqual(done.gear.professionHistory24,[{recipeId:oRecipe,hours:8,quantity:1}]);
assert.equal(oGear.professionMaterials24[oMat],1,"plan does not mutate input gear");
assert(h.professionGearModeOk(done.gear,{ruleset:"2024",profile:null}));
assert(!h.professionGearModeOk({professionMaterials24:{[m1]:1}},{ruleset:"2024",profile:null}),"trial stock rejected for general character");
assert(!h.professionGearModeOk({professionTracked24:[r1]},{ruleset:"2024",profile:null}));
assert(h.professionGearModeOk({professionMaterials24:{[m1]:1}},{ruleset:"2024",profile:h.PROFILE}));
assert(!h.professionGearModeOk(oGear,{ruleset:"2014",profile:null}));
const trackedOfficial=h.setProfessionRecipeTracking({},oRecipe,true,generalCatalog.recipes);assert.deepEqual(trackedOfficial.professionTracked24,[oRecipe]);
assert.equal(h.projectProfessionGatheringNeeds(trackedOfficial,generalCatalog.recipes).rows[0].missing,1);
console.log("PASS official 8-hour craft, atomic deduction, history and mode isolation");
// Check the painted source, not just the shape of its containing box.
async function verifyProfessionArt(card){
 const m=await card.locator(".hp-card-art5r").evaluate(img=>{
  const b=img.getBoundingClientRect(),s=getComputedStyle(img),c=img.closest("article").getBoundingClientRect();
  return {w:b.width,h:b.height,sourceW:img.naturalWidth,sourceH:img.naturalHeight,fit:s.objectFit,centerOffset:Math.abs((b.left+b.right-c.left-c.right)/2)};
 });
 assert(m.sourceW>0&&m.sourceH>0&&m.w>0&&m.h>0,"illustration must decode and be visible");
 assert.equal(m.fit,"contain","illustration must not crop source");
 assert(Math.abs(m.w/m.h-m.sourceW/m.sourceH)<0.025,"illustration frame must follow actual source aspect");
 assert(m.centerOffset<=2,"illustration must be centered");
}
async function verifyProfessionCopy(card){
 assert.doesNotMatch(await card.innerText(),/隔離試玩|試玩已驗證|配方規劃中|規劃中|待接入|CI PASS|TARGETED PASS|LIVE-UAT|DEBUG/,"internal release text leaked into player UI");
}

const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".pdf":"application/pdf",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{try{const file=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error("404");res.setHeader("Content-Type",types[path.extname(file)]||"application/octet-stream");fs.createReadStream(file).pipe(res);}catch(_){res.writeHead(404);res.end("not found")}});
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const url="http://127.0.0.1:"+server.address().port+"/index.html";
 const browser=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
 try{
 for(const width of (process.env.QA_WIDTH?[Number(process.env.QA_WIDTH)]:[320,390,1440])){
  const context=await browser.newContext({viewport:{width,height:900},acceptDownloads:true,reducedMotion:"reduce"});
  await context.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));let cancelNext=false;page.on("dialog",d=>{if(cancelNext){cancelNext=false;return d.dismiss()}return d.accept()});page.setDefaultTimeout(20000);
  await page.goto(url,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0?.professionOptions);
  if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
  await page.evaluate(()=>{
   document.getElementById("rulesetModal")?.classList.remove("open");document.getElementById("rosterModal")?.classList.remove("open");
   resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="戰士");S.classConfirmed=true;S.classLevels={"戰士":1};S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS[0];
   for(const a of ABILITIES)S.base[a.k]=12;go(2);update();
  });
  assert.equal(await page.locator("#houseProfessionChooser").isVisible(),false);
  await page.locator("#enableHouseP0").click();
  await page.locator("#houseProfessionChooser").waitFor({state:"visible"});
  await page.locator("#hpCatalogOpen5R").click();
  assert.equal(await page.locator("[data-hpc-recipe]").count(),233,"initial-tier official recipes visible before profession choice");assert.equal(await page.locator("[data-official-craft-recipe]").count(),233);assert.equal(await page.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"]').count(),0,"trial locked before profession choice");
  await page.locator('[data-hpc-view="materials"]').click();assert(await page.locator("[data-hpc-material]").count()>=60,"mass material catalog");await page.locator("#hpcMaterialTier5R").selectOption("initial");assert(await page.locator("[data-hpc-material]").count()>=20);await page.locator("#hpcMaterialTier5R").selectOption("advanced");assert(await page.locator("[data-hpc-material]").count()>=5);await page.locator("#hpcMaterialTier5R").selectOption("unknown");assert.equal(await page.locator("[data-hpc-material]").count(),1);await page.locator("#hpcMaterialTier5R").selectOption("all");assert(await page.locator("[data-hpc-recipe-link]").count()>=2,"official recipes linked before unlock");assert.match(await page.locator("#houseProfessionCatalog5R").innerText(),/治療藥水原料（價值 25 GP）/);
  // Existing material catalog shows original art only for exact named house materials.
  const namedArtIds=h.professionHouseMaterials.map(m=>m.id.slice("house.mat.".length));
  assert.equal(namedArtIds.length,86,"all current named house materials");
  const materialArt=page.locator("[data-hpc-material] .hpc-material-art5r");
  assert.equal(await materialArt.count(),namedArtIds.length,"all named house materials must render dedicated watercolor illustrations");
  for(const slug of namedArtIds){
   const card=page.locator('[data-hpc-material="house.mat.'+slug+'"]'),img=card.locator(".hpc-material-art5r");
   assert.equal(await img.count(),1);await img.scrollIntoViewIfNeeded();
   // A lazy image must first complete an actual browser load; older Chromium can reject decode()
   // before the lazy-loading observer begins the request after scrolling.
   await page.waitForFunction(id=>{const e=document.querySelector('[data-hpc-material="house.mat.'+id+'"] .hpc-material-art5r');return e?.complete&&e.naturalWidth>0},slug,{timeout:15000});
   await img.evaluate(e=>e.decode());
   const v=await img.evaluate(e=>{const r=e.getBoundingClientRect(),c=e.closest("article").getBoundingClientRect();return {n:e.naturalWidth,h:e.naturalHeight,url:e.getAttribute("src"),inside:r.left>=c.left&&r.right<=c.right,fit:getComputedStyle(e).objectFit}});
   assert.equal(v.n,256);assert.equal(v.h,256);assert.match(v.url,new RegExp("/"+slug+"[.]webp$"));assert(v.inside);assert.equal(v.fit,"contain");
  }
  assert.equal(await page.locator('[data-hpc-material^="srd52."] .hpc-material-art5r').count(),0,"official abstract materials must not get a fabricated specimen");
  await page.evaluate(()=>go(2));
  assert.equal(await page.locator("#houseProfessionPrimary option").count(),7);
  assert.deepEqual(await page.locator("[data-profession-card] h4").allTextContents(),["採集","煉金","附魔","製作"]);
  const scope=page.locator("[data-profession-web-scope]");
  assert.equal(await scope.count(),1);
  assert.match(await scope.innerText(),/網站記錄專業和工具.*採集與製作由 DM 裁定/);
  assert(await scope.evaluate(e=>Boolean(e.compareDocumentPosition(document.querySelector("#houseProfessionPrimary"))&Node.DOCUMENT_POSITION_FOLLOWING)),"availability must be readable before choosing");

  assert.equal(await page.locator("[data-profession-card] img").evaluateAll(imgs=>new Set(imgs.map(i=>i.src)).size),8);
  for(const card of await page.locator("[data-profession-card]").all()){
   const visible=await card.innerText();
   assert.match(visible,/例如/);assert.match(visible,/工具與資格/);
   assert.doesNotMatch(visible,/代表用途|贈送工具與熟練|其他資格|隔離試玩|尚未開放|規劃中|待接入/);
   for(const selector of [".hp-icon5r",".hp-card-art5r"]){const img=card.locator(selector);await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());assert(await img.evaluate(e=>e.naturalWidth>0));}
   await verifyProfessionArt(card);
   await verifyProfessionCopy(card);
   await card.getByText("工具與資格",{exact:true}).click();
   assert.match(await card.innerText(),/贈送工具與熟練/);
   await verifyProfessionCopy(card);
   await card.getByText("工具與資格",{exact:true}).click();
  }
  const grid=page.locator("#houseProfessionChooser .hp-grid5r");
  const columns=await grid.evaluate(e=>getComputedStyle(e).gridTemplateColumns.trim().split(/\s+/).length);
  assert(columns>=1&&columns<=3,"profession grid must not squeeze four public cards into one row");
  if(width<=390)assert.equal(columns,1);
  if(width===1440){
   const first=page.locator("[data-profession-card]").first();
   const art=first.locator(".hp-card-art5r");
   const priorStyle=await art.getAttribute("style");
   try{
    await art.evaluate(e=>{e.style.objectFit="cover";e.style.aspectRatio="16 / 10";});
    await assert.rejects(()=>verifyProfessionArt(first),/must not crop source/);
   }finally{await art.evaluate((e,old)=>{if(old===null)e.removeAttribute("style");else e.setAttribute("style",old);},priorStyle);}
   await verifyProfessionArt(first);
   await first.evaluate(e=>{const p=document.createElement("p");p.dataset.qaSentinel="";p.textContent="隔離試玩已驗證";e.append(p)});
   try{await assert.rejects(()=>verifyProfessionCopy(first),/internal release text leaked/);}
   finally{await first.locator("[data-qa-sentinel]").evaluate(e=>e.remove());}
   await verifyProfessionCopy(first);
   console.log("PASS negative visual mutations: crop and internal release copy");
  }
  if(process.env.QA_VISUAL_SCREENSHOT_DIR){
   fs.mkdirSync(process.env.QA_VISUAL_SCREENSHOT_DIR,{recursive:true});
   await page.locator("#houseProfessionChooser").screenshot({path:path.join(process.env.QA_VISUAL_SCREENSHOT_DIR,"professions-"+width+".png"),timeout:30000});
  }
  assert(await page.locator("[data-profession-card]").first().locator(".hp-desc5r").evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=15));
  assert(await page.locator("#houseProfessionChooser").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert(await page.locator("#houseProfessionSecondary").isDisabled());
  const pick=(id,slot)=>page.locator('[data-profession-card="'+id+'"] [data-hp-select="'+slot+'"]');
  assert.equal(await page.locator("[data-hp-select]").count(),8);
  assert.equal(await page.locator("[data-hp-select=secondary]:disabled").count(),4);
  assert.match(await page.locator('[data-profession-card="alchemy"] [data-hp-gift]').innerText(),/鍊金工具/);
  assert.match(await page.locator("[data-hp-next-rank]").innerText(),/Lv5 熟練工.*還差 4 級/);
  for(const btn of await page.locator("[data-hp-select]").all()){const r=await btn.boundingBox();assert(r&&r.height>=44&&r.width>=44,"touch target");}
  const beforeGear=await page.evaluate(()=>({items:S.gear.items,cp:moneyCp(),purchases:JSON.stringify(S.gear.purchases)}));
  const before=await page.evaluate(()=>({tools:proficiencySummary14().tools,abilities:ABILITIES.map(a=>finalScore(a.k)),slots:houseP0Entitlement().life}));
  await page.locator('[data-profession-card="alchemy"] summary').click();
  await pick("alchemy","primary").focus();await pick("alchemy","primary").press("Enter");
  assert.equal(await page.locator("#houseProfessionPrimary").inputValue(),"alchemy");
  assert(await page.locator('[data-profession-card="alchemy"] details').evaluate(e=>e.open),"details stay open");
  assert(await page.evaluate(()=>document.activeElement.closest("[data-profession-card]")?.dataset.professionCard==="alchemy"),"focus stays in selected card");
  assert(await pick("alchemy","secondary").isDisabled());
  await page.locator('[data-profession-card="alchemy"] summary').click();
  assert(await page.locator('#houseProfessionSecondary option[value="alchemy"]').evaluate(e=>e.disabled));
  await pick("gathering","secondary").click();
  assert.equal(await page.locator("#houseProfessionSecondary").inputValue(),"gathering");
  assert(await pick("gathering","primary").isDisabled());
  assert.equal(await page.locator('[data-profession-card="alchemy"]').getAttribute("data-role"),"primary");
  assert.equal(await page.locator('[data-profession-card="gathering"]').getAttribute("data-role"),"secondary");
  const artRows=await page.locator('[data-profession-card]').evaluateAll(cards=>{const rows=new Map();for(const c of cards){const b=c.getBoundingClientRect(),a=c.querySelector('.hp-card-art5r').getBoundingClientRect(),key=Math.round(b.top);const row=rows.get(key)||[];row.push(a.top-b.top);rows.set(key,row);}return [...rows.values()];});
  for(const row of artRows)assert.ok(Math.max(...row)-Math.min(...row)<=1,`selection badges shift art within a row: ${row}`);
  const catalogBefore=await page.evaluate(()=>JSON.stringify({house:S.houseP0,gear:S.gear}));
  await page.locator("#hpCatalogOpen5R").click();
  const cat=page.locator("#houseProfessionCatalog5R");
  assert(await cat.isVisible());
  // Official crafting qualifications are independent of house profession rank.
  await cat.locator('[data-hpc-tier="intermediate"]').click();
  assert.deepEqual(await cat.locator('[data-hpc-recipe][data-official-craft-recipe]').evaluateAll(rows=>rows.map(r=>r.dataset.hpcRecipe).sort()),["au24.scribe.disruptive-tune","au24.scribe.inflict-doubt","frhof24.scribe.cacophonic-shield","frhof24.scribe.elminsters-elusion","phb24.scribe.arcane-vigor","phb24.scribe.aura-of-vitality","phb24.scribe.beast-sense","phb24.scribe.blinding-smite","phb24.scribe.cloud-of-daggers","phb24.scribe.conjure-barrage","phb24.scribe.cordon-of-arrows","phb24.scribe.crown-of-madness","phb24.scribe.crusaders-mantle","phb24.scribe.dragons-breath","phb24.scribe.elemental-weapon","phb24.scribe.feign-death","phb24.scribe.hunger-of-hadar","phb24.scribe.lightning-arrow","phb24.scribe.magic-weapon","phb24.scribe.shining-smite","phb24.scribe.summon-beast","phb24.scribe.summon-fey","phb24.scribe.summon-undead","srd52.1-wand-of-the-war-mage","srd52.amulet-of-proof-against-detection-and-location","srd52.bag-of-holding","srd52.bag-of-tricks-gray","srd52.bag-of-tricks-rust","srd52.bag-of-tricks-tan","srd52.boots-of-elvenkind","srd52.boots-of-striding-and-springing","srd52.boots-of-the-winterlands","srd52.bracers-of-archery","srd52.brooch-of-shielding","srd52.broom-of-flying","srd52.circlet-of-blasting","srd52.cloak-of-elvenkind","srd52.cloak-of-protection","srd52.cloak-of-the-manta-ray","srd52.decanter-of-endless-water","srd52.dust-of-disappearance","srd52.dust-of-sneezing-and-choking","srd52.elemental-gem-blue-sapphire","srd52.elemental-gem-emerald","srd52.elemental-gem-red-corundum","srd52.elemental-gem-yellow-diamond","srd52.eversmoking-bottle","srd52.eyes-of-charming","srd52.eyes-of-minute-seeing","srd52.eyes-of-the-eagle","srd52.figurine-of-wondrous-power-silver-raven","srd52.gauntlets-of-ogre-power","srd52.gem-of-brightness","srd52.gloves-of-missile-snaring","srd52.gloves-of-swimming-and-climbing","srd52.gloves-of-thievery","srd52.goggles-of-night","srd52.hat-of-disguise","srd52.headband-of-intellect","srd52.helm-of-comprehending-languages","srd52.helm-of-telepathy","srd52.immovable-rod","srd52.lantern-of-revealing","srd52.medallion-of-thoughts","srd52.necklace-of-adaptation","srd52.oil-of-slipperiness","srd52.pearl-of-power","srd52.periapt-of-health","srd52.periapt-of-wound-closure","srd52.philter-of-love","srd52.pipes-of-haunting","srd52.pipes-of-the-sewers","srd52.potion-of-acid-resistance","srd52.potion-of-animal-friendship","srd52.potion-of-cold-resistance","srd52.potion-of-fire-resistance","srd52.potion-of-force-resistance","srd52.potion-of-greater-healing","srd52.potion-of-growth","srd52.potion-of-hill-giant-strength","srd52.potion-of-lightning-resistance","srd52.potion-of-necrotic-resistance","srd52.potion-of-poison","srd52.potion-of-poison-resistance","srd52.potion-of-psychic-resistance","srd52.potion-of-radiant-resistance","srd52.potion-of-thunder-resistance","srd52.potion-of-water-breathing","srd52.quaal-s-feather-token-anchor","srd52.quaal-s-feather-token-fan","srd52.quaal-s-feather-token-tree","srd52.quiver-of-ehlonna","srd52.ring-of-jumping","srd52.ring-of-mind-shielding","srd52.ring-of-swimming","srd52.ring-of-warmth","srd52.ring-of-water-walking","srd52.rope-of-climbing","srd52.scribe.aid","srd52.scribe.alter-self","srd52.scribe.animal-messenger","srd52.scribe.animate-dead","srd52.scribe.arcane-lock","srd52.scribe.augury","srd52.scribe.barkskin","srd52.scribe.beacon-of-hope","srd52.scribe.bestow-curse","srd52.scribe.blindness-deafness","srd52.scribe.blink","srd52.scribe.blur","srd52.scribe.call-lightning","srd52.scribe.calm-emotions","srd52.scribe.clairvoyance","srd52.scribe.conjure-animals","srd52.scribe.continual-flame","srd52.scribe.counterspell","srd52.scribe.create-food-and-water","srd52.scribe.darkness","srd52.scribe.darkvision","srd52.scribe.daylight","srd52.scribe.detect-thoughts","srd52.scribe.dispel-magic","srd52.scribe.enhance-ability","srd52.scribe.enlarge-reduce","srd52.scribe.enthrall","srd52.scribe.fear","srd52.scribe.find-steed","srd52.scribe.find-traps","srd52.scribe.fireball","srd52.scribe.flame-blade","srd52.scribe.flaming-sphere","srd52.scribe.fly","srd52.scribe.gaseous-form","srd52.scribe.gentle-repose","srd52.scribe.glyph-of-warding","srd52.scribe.gust-of-wind","srd52.scribe.haste","srd52.scribe.heat-metal","srd52.scribe.hold-person","srd52.scribe.hypnotic-pattern","srd52.scribe.invisibility","srd52.scribe.knock","srd52.scribe.leomunds-tiny-hut","srd52.scribe.lesser-restoration","srd52.scribe.levitate","srd52.scribe.lightning-bolt","srd52.scribe.locate-animals-or-plants","srd52.scribe.locate-object","srd52.scribe.magic-circle","srd52.scribe.magic-mouth","srd52.scribe.major-image","srd52.scribe.mass-healing-word","srd52.scribe.meld-into-stone","srd52.scribe.melfs-acid-arrow","srd52.scribe.mind-spike","srd52.scribe.mirror-image","srd52.scribe.misty-step","srd52.scribe.moonbeam","srd52.scribe.nondetection","srd52.scribe.nystuls-magic-aura","srd52.scribe.pass-without-trace","srd52.scribe.phantasmal-force","srd52.scribe.phantom-steed","srd52.scribe.plant-growth","srd52.scribe.prayer-of-healing","srd52.scribe.protection-from-energy","srd52.scribe.protection-from-poison","srd52.scribe.ray-of-enfeeblement","srd52.scribe.remove-curse","srd52.scribe.revivify","srd52.scribe.rope-trick","srd52.scribe.scorching-ray","srd52.scribe.see-invisibility","srd52.scribe.sending","srd52.scribe.shatter","srd52.scribe.silence","srd52.scribe.sleet-storm","srd52.scribe.slow","srd52.scribe.speak-with-dead","srd52.scribe.speak-with-plants","srd52.scribe.spider-climb","srd52.scribe.spike-growth","srd52.scribe.spirit-guardians","srd52.scribe.spiritual-weapon","srd52.scribe.stinking-cloud","srd52.scribe.suggestion","srd52.scribe.tongues","srd52.scribe.vampiric-touch","srd52.scribe.warding-bond","srd52.scribe.water-breathing","srd52.scribe.water-walk","srd52.scribe.web","srd52.scribe.wind-wall","srd52.scribe.zone-of-truth","srd52.sending-stones","srd52.shield-plus-1","srd52.slippers-of-spider-climbing","srd52.staff-of-the-python","srd52.stone-of-good-luck","srd52.wand-of-magic-detection","srd52.wand-of-magic-missiles","srd52.wand-of-secrets","srd52.wand-of-web","srd52.weapon-plus-1-battleaxe","srd52.weapon-plus-1-blowgun","srd52.weapon-plus-1-dagger","srd52.weapon-plus-1-flail","srd52.weapon-plus-1-glaive","srd52.weapon-plus-1-greataxe","srd52.weapon-plus-1-greatclub","srd52.weapon-plus-1-greatsword","srd52.weapon-plus-1-halberd","srd52.weapon-plus-1-hand-crossbow","srd52.weapon-plus-1-handaxe","srd52.weapon-plus-1-heavy-crossbow","srd52.weapon-plus-1-javelin","srd52.weapon-plus-1-lance","srd52.weapon-plus-1-light-crossbow","srd52.weapon-plus-1-light-hammer","srd52.weapon-plus-1-longbow","srd52.weapon-plus-1-longsword","srd52.weapon-plus-1-mace","srd52.weapon-plus-1-maul","srd52.weapon-plus-1-morningstar","srd52.weapon-plus-1-pike","srd52.weapon-plus-1-quarterstaff","srd52.weapon-plus-1-rapier","srd52.weapon-plus-1-scimitar","srd52.weapon-plus-1-shortbow","srd52.weapon-plus-1-shortsword","srd52.weapon-plus-1-trident","srd52.weapon-plus-1-war-pick","srd52.weapon-plus-1-warhammer","srd52.weapon-plus-1-whip","srd52.wind-fan","srd52.winged-boots"]);
  assert.equal(await cat.locator('[data-hpc-recipe]:not([data-official-craft-recipe])').count(),0);
  await cat.locator('[data-hpc-tier="advanced"]').click();
  assert.equal(await cat.locator('[data-hpc-recipe][data-official-craft-recipe]').count(),457);
  for(const id of ["srd52.scribe.leomunds-secret-chest","srd52.scribe.clone","srd52.scribe.contingency","srd52.scribe.project-image","srd52.scribe.find-the-path","srd52.scribe.scrying","srd52.scribe.magic-jar","srd52.scribe.plane-shift","srd52.scribe.imprisonment","phb24.scribe.telepathy","phb24.scribe.conjure-volley","phb24.scribe.steel-wind-strike","phb24.scribe.swift-quiver"])assert.equal(await cat.locator('[data-hpc-recipe="'+id+'"][data-official-craft-recipe]').count(),1);
  assert.equal(await cat.locator('[data-hpc-recipe="srd52.scribe.legend-lore"][data-official-craft-recipe]').count(),1);
  assert.equal(await cat.locator('[data-hpc-recipe]:not([data-official-craft-recipe])').count(),0);
  await cat.locator("#hpcSource5R").selectOption("trial");
  assert(await cat.locator('[data-hpc-tier="intermediate"]').isDisabled());
  assert(await cat.locator('[data-hpc-tier="advanced"]').isDisabled());
  assert.equal(await cat.locator('[data-hpc-recipe][data-official-craft-recipe]').count(),0);
  assert.equal(await cat.locator('[data-hpc-recipe]').count(),7);
  await cat.locator("#hpcSource5R").selectOption("all");
  await cat.locator('[data-hpc-tier="initial"]').click();
  assert(await cat.locator("[data-hpc-recipe]").count()>=9,"official and house coexist");assert.match(await cat.innerText(),/5R 官方/);assert.match(await cat.innerText(),/房規/);
  await cat.getByText("素材替代提示",{exact:true}).click();assert.match(await cat.innerText(),/至少須有兩種不同名稱/);
  if(process.env.QA_VISUAL_SCREENSHOT_DIR){fs.mkdirSync(process.env.QA_VISUAL_SCREENSHOT_DIR,{recursive:true});await cat.locator("[data-hpc-recipe]").scrollIntoViewIfNeeded();await page.screenshot({path:path.join(process.env.QA_VISUAL_SCREENSHOT_DIR,"catalog-viewport-"+width+".png")});}
  await cat.locator('[data-hpc-material-link="classic-wow.item.2447"]').click();
  assert.equal(await cat.locator("[data-hpc-material]").count(),1);
  assert.match(await cat.innerText(),/寧神花/);
  await cat.locator("[data-hpc-return]").click();assert(await cat.locator("[data-hpc-recipe]").count()>=9);assert(!(await cat.locator("[data-hpc-return]").isVisible()));
  const returnedIngredient=cat.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"] [data-hpc-material-link="classic-wow.item.2447"]');
  assert.equal(await returnedIngredient.evaluate(e=>document.activeElement===e),true,"return from material must focus original ingredient, not the first recipe");
  await page.waitForFunction(()=>{const e=document.activeElement,r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;},{},{timeout:5000});
  assert.equal(await page.evaluate(()=>JSON.stringify({house:S.houseP0,gear:S.gear})),catalogBefore);

  await cat.locator('[data-hpc-material-link="classic-wow.item.2447"]').click();
  await cat.locator("[data-hpc-recipe-link]").click();
  assert.deepEqual(await cat.locator("[data-hpc-recipe]").evaluateAll(els=>els.map(e=>e.dataset.hpcRecipe)),["kcg107.alchemy.potion.potion-of-healing"],"exact reverse link stays on the selected room-rule recipe");
  await cat.locator("#hpcSource5R").selectOption("all");await cat.locator("#hpcSearch5R").fill("治療藥水");
  assert(await cat.locator("[data-hpc-recipe]").count()>=2,"ordinary name search still shows both modes, labelled");
  await cat.locator('[data-hpc-view="region"]').click();
  assert.equal(await cat.locator("[data-hpc-material]").count(),86);
  await cat.locator("#hpcSearch5R").fill("月光苔");
  assert.equal(await cat.locator("[data-hpc-material]").count(),1);
  assert.match(await cat.locator('[data-hpc-material="house.mat.moonmoss"]').innerText(),/森林/);
  assert.equal(await cat.locator('[data-hpc-material="house.mat.moonmoss"] .hpc-material-art5r').count(),1);
  assert.match(await cat.locator('[data-hpc-material="house.mat.moonmoss"]').innerText(),/房規.*DM/);
  await cat.locator("#hpcSource5R").selectOption("official");
  assert.equal(await cat.locator("[data-hpc-material]").count(),0);
  assert.match(await cat.innerText(),/官方.*未指定/);
  await cat.locator("#hpcSource5R").selectOption("all");
  await cat.locator('[data-hpc-view="monster"]').click();
  assert(await cat.locator("[data-hpc-material]").count()>=5);
  await cat.locator("#hpcSearch5R").fill("元素火核");
  const fire=cat.locator('[data-hpc-material="house.mat.fire-core"]');
  assert.match(await fire.innerText(),/火元素/);
  assert.match(await fire.innerText(),/火山/);
  assert.equal(await page.evaluate(()=>JSON.stringify({house:S.houseP0,gear:S.gear})),catalogBefore);
  // A level-one player still cannot see or execute locked recipes. GM preparation
  // is an explicit read-only view of the existing public rule catalog, not a permission bypass.
  await cat.locator('[data-hpc-view="gm"]').click();
  const gm=cat.locator('[data-hpc-gm-reference]');
  assert.equal(await gm.count(),1);
  assert.match(await gm.innerText(),/520.*怪物|怪物.*520/);
  await cat.locator('#hpcSearch5R').fill('月光苔');
  const gmMoss=gm.locator('[data-hpc-gm-material="house.mat.moonmoss"]');
  assert.equal(await gmMoss.count(),1);
  assert.equal(await gmMoss.locator(".hpc-material-art5r").count(),1);
  assert.match(await gmMoss.innerText(),/森林/);assert.match(await gmMoss.innerText(),/攀爬藥水/);
  assert.match(await gmMoss.innerText(),/隱形藥水/);
  const gmLayout=await gm.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
  assert(gmLayout.scroll<=gmLayout.width+2,'GM material effect cards must stay within the mobile/desktop view');
  await gm.locator('[data-hpc-gm-region]').selectOption('coast');await cat.locator('#hpcSearch5R').fill('鹽晶');
  assert.match(await gm.locator('[data-hpc-gm-material="house.mat.saltcrystal"]').innerText(),/海岸鹽田/);
  await cat.locator('#hpcSearch5R').fill('');
  assert.equal(await gm.locator('[data-hpc-gm-region] option[value="custom"]').count(),1,"arbitrary scene needs a terrain combination");
  await gm.locator('[data-hpc-gm-region]').selectOption('custom');
  assert.equal(await gm.locator('[data-hpc-gm-terrain]').count(),16);
  assert.match(await gm.getByRole('status').innerText(),/符合 0 項/);
  await gm.locator('[data-hpc-gm-terrain="forest"]').click();
  await gm.locator('[data-hpc-gm-terrain="mountain"]').click();
  assert.equal(await gm.locator('[data-hpc-gm-terrain="forest"]').getAttribute("aria-pressed"),"true");
  assert.equal(await gm.locator('[data-hpc-gm-terrain="mountain"]').getAttribute("aria-pressed"),"true");
  assert.match(await gm.locator('[data-hpc-gm-custom-note]').innerText(),/森林.*山脈.*房規/);
  const combinedCount=gmCombinedForestMountainCount;
  assert.equal(await gm.getByRole('status').innerText(),'符合 '+combinedCount+' 項');
  await cat.locator('#hpcSearch5R').fill('月光苔');
  assert.equal(await gm.locator('[data-hpc-gm-material="house.mat.moonmoss"]').count(),1);
  await cat.locator('#hpcSearch5R').fill('鐵礦石');
  assert.equal(await gm.locator('[data-hpc-gm-material="house.mat.iron-ore"]').count(),1);
  await gm.locator('[data-hpc-gm-terrain="mountain"]').click();
  assert.equal(await gm.locator('[data-hpc-gm-material="house.mat.iron-ore"]').count(),0);
  await cat.locator('#hpcSearch5R').fill('');
  await gm.locator('[data-hpc-gm-terrain="forest"]').click();
  assert.match(await gm.getByRole('status').innerText(),/符合 0 項/);
  const terrainLayout=await gm.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
  assert(terrainLayout.scroll<=terrainLayout.width+2,'custom terrain filters must not overflow');
  assert.equal(await page.evaluate(()=>JSON.stringify({house:S.houseP0,gear:S.gear})),catalogBefore);
  await gm.locator('[data-hpc-gm-region]').selectOption('place-calimshan');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/Calimshan.*沙漠.*海岸.*房規/);
  assert.match(await gm.locator('[data-hpc-gm-geography-source]').getAttribute('href'),/^https:\/\/www\.dndbeyond\.com\/posts\/2079/);
  await cat.locator('#hpcSearch5R').fill('鹽晶');
  assert.equal(await gm.locator('[data-hpc-gm-material="house.mat.saltcrystal"]').count(),1);
  await cat.locator('#hpcSearch5R').fill('');
  await gm.locator('[data-hpc-gm-region]').selectOption('');
  await cat.locator('#hpcSearch5R').fill('Underdark');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/Underdark.*洞穴.*房規/);
  assert(await gm.locator('[data-hpc-gm-geography-source]').count());
  await cat.locator('#hpcSearch5R').fill('');
  await gm.locator('[data-hpc-gm-region]').selectOption('place-mountains-toe-gold-mine');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/Mountain's Toe Gold Mine.*礦區.*洞穴.*房規/);
  assert.equal(await gm.locator('[data-hpc-gm-geography-source]').getAttribute('href'),'https://www.dndbeyond.com/sources/dnd/doip');
  assert.equal(await gm.getByRole('status').innerText(),'符合 '+locations.find(l=>l.id==='place-mountains-toe-gold-mine').materialIds.length+' 項');
  await gm.locator('[data-hpc-gm-region]').selectOption('place-blingdenstone');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/Blingdenstone.*洞穴.*城鎮.*房規/);
  assert.equal(await gm.locator('[data-hpc-gm-geography-source]').getAttribute('href'),'https://www.dndbeyond.com/posts/783-heroic-chronicle-sword-coast-and-the-north');
  assert.equal(await gm.getByRole('status').innerText(),'符合 '+locations.find(l=>l.id==='place-blingdenstone').materialIds.length+' 項');
  await gm.locator('[data-hpc-gm-region]').selectOption('place-bremen');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/Bremen.*城鎮.*寒冷.*房規/);
  assert.equal(await gm.locator('[data-hpc-gm-geography-source]').getAttribute('href'),'https://www.dndbeyond.com/sources/dnd/idrotf');
  assert.equal(await gm.getByRole('status').innerText(),'符合 '+locations.find(l=>l.id==='place-bremen').materialIds.length+' 項');
  await gm.locator('[data-hpc-gm-region]').selectOption('place-sunrise-mountains');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/Sunrise Mountains.*礦區.*洞穴.*房規/);
  assert.equal(await gm.locator('[data-hpc-gm-geography-source]').getAttribute('href'),thayGeographySource);
  assert.equal(await gm.getByRole('status').innerText(),'符合 '+locations.find(l=>l.id==='place-sunrise-mountains').materialIds.length+' 項');
  await cat.locator('#hpcSearch5R').fill('鐵礦');
  assert(await gm.locator('[data-hpc-gm-material="house.mat.iron-ore"]').count());
  await cat.locator('#hpcSearch5R').fill('');
  await gm.locator('[data-hpc-gm-region]').selectOption('place-surmarsh');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/Surmarsh.*沼澤.*房規/);
  assert.equal(await gm.getByRole('status').innerText(),'符合 '+locations.find(l=>l.id==='place-surmarsh').materialIds.length+' 項');
  await gm.locator('[data-hpc-gm-region]').selectOption('place-misty-forest');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/迷霧森林.*森林.*房規/);
  await cat.locator('#hpcSearch5R').fill('月光苔');
  assert.match(await gm.locator('[data-hpc-gm-material="house.mat.moonmoss"]').innerText(),/森林/);
  assert.match(await gm.locator('[data-hpc-gm-material="house.mat.moonmoss"] [data-hpc-gm-acquisition]').innerText(),/自然.*求生/);
  await gm.locator('[data-hpc-gm-region]').selectOption('place-wave-echo-cave');
  await cat.locator('#hpcSearch5R').fill('鐵礦石');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/波浪回音洞.*房規/);
  assert.match(await gm.locator('[data-hpc-gm-material="house.mat.iron-ore"] [data-hpc-gm-acquisition]').innerText(),/礦脈/);
  await gm.locator('[data-hpc-gm-region]').selectOption('place-cragmaw-hideout');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/Cragmaw Hideout.*洞穴.*房規/);
  await cat.locator('#hpcSearch5R').fill('巨蛛絲');
  assert.equal(await gm.locator('[data-hpc-gm-material="house.mat.spider-silk"]').count(),1);
  await gm.locator('[data-hpc-gm-region]').selectOption('');
  await cat.locator('#hpcSearch5R').fill('Thundertree');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/Thundertree.*森林.*遺跡.*房規/);
  assert(await gm.locator('[data-hpc-gm-material="house.mat.moonmoss"]').count());
  await cat.locator('#hpcSearch5R').fill('Old Owl Well');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/Old Owl Well.*遺跡.*房規/);
  for(const [id,name,output] of [["ice-core","元素冰核","寒冷抗性戒指"],["ironwood","鐵木","巨蟒法杖"],["worldtree-branch","世界樹枝","叢林法杖"]]){
   await cat.locator('#hpcSearch5R').fill(name);
   const row=gm.locator('[data-hpc-gm-material="house.mat.'+id+'"]');
   assert.equal(await row.count(),1);assert.match(await row.innerText(),new RegExp(output));
   await row.locator("[data-hpc-gm-recipe-ref] > summary").click();
   assert.match(await row.innerText(),/成品效果（5R 原規則）/);
   assert.match(await row.innerText(),/房規.*DM/);
  }
  await cat.locator('#hpcSearch5R').fill('劍灣');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/劍灣.*海岸.*房規/);
  await gm.locator('[data-hpc-gm-kind="monster"]').click();
  // One existing filter distinguishes official Gear coverage from house harvest status.
  await cat.locator('#hpcSearch5R').fill('');
  const gearFilter=gm.locator('[data-hpc-gm-monster-status]');
  for(const [value,count] of [['gear-verified',46],['gear-none',289],['gear-pending',168],['gear-not-applicable',17]]){
   await gearFilter.selectOption(value);assert.match(await gm.getByRole('status').innerText(),new RegExp('符合 '+count+' 項'));
  }
  await gearFilter.selectOption('gear-verified');
  await cat.locator('#hpcSearch5R').fill('Goblin Warrior');
  assert.equal(await gm.locator('[data-hpc-gm-monster="goblin-warrior|xmm"]').count(),1);
  await gearFilter.selectOption('gear-none');
  assert.equal(await gm.locator('[data-hpc-gm-monster="goblin-warrior|xmm"]').count(),0);
  await cat.locator('#hpcSearch5R').fill('Giant Toad');
  assert.equal(await gm.locator('[data-hpc-gm-monster="giant-toad|xmm"] [data-hpc-gm-material="house.mat.venom-gland"]').count(),1);
  await gearFilter.selectOption('gear-pending');
  await cat.locator('#hpcSearch5R').fill('');
  const pendingGearIds=new Set();
  for(let pi=0;pi<Math.ceil(168/24);pi++){
   const cards=gm.locator('[data-hpc-gm-monster]');
   for(const card of await cards.all()){
    pendingGearIds.add(await card.getAttribute('data-hpc-gm-monster'));
    assert.equal(await card.locator('[data-hpc-gm-gear-pending]').count(),1,'every unresolved Gear card must explicitly disclose its uncertainty');
    assert.match(await card.locator('[data-hpc-gm-gear-pending]').innerText(),/官方裝備欄：待核.*不代表沒有裝備/);
    assert.equal(await card.locator('[data-hpc-gm-gear-source]').count(),0,'unverified Gear must not show a fabricated source');
   }
   if(pi<Math.ceil(168/24)-1)await gm.locator('[data-hpc-gm-page="1"]').click();
  }
  assert.equal(pendingGearIds.size,168,'every unresolved record is visible in the paginated native view');
  await cat.locator('#hpcSearch5R').fill('Beholder');
  assert.equal(await gm.locator('[data-hpc-gm-monster="beholder|xmm"]').count(),1);
  await cat.locator('#hpcSearch5R').fill('Bestial Spirit');
  assert.equal(await gm.locator('[data-hpc-gm-monster="bestial-spirit|xphb"]').count(),0);
  await gearFilter.selectOption('gear-not-applicable');
  const spirit=gm.locator('[data-hpc-gm-monster="bestial-spirit|xphb"]');
  assert.equal(await spirit.count(),1);
  assert.match(await spirit.locator('[data-hpc-gm-gear-context]').innerText(),/不是獨立戰利品來源.*非官方裝備欄核對/);
  assert.equal(await spirit.locator('[data-hpc-gm-gear-source]').count(),0);
  assert.equal(await spirit.locator('[data-hpc-gm-gear-pending]').count(),0);
  await gearFilter.selectOption('');
  await cat.locator('#hpcSearch5R').fill('');

  await cat.locator('#hpcSearch5R').fill('Myconid Adult');
  const myconid=gm.locator('[data-hpc-gm-monster="myconid-adult|xmm"]');
  assert.match(await myconid.innerText(),/同意.*非活性/s);assert.equal(await myconid.locator('[data-hpc-gm-material="house.mat.fungal-spore"]').count(),1);
  const sporeRecipe=myconid.locator('[data-hpc-gm-recipe-ref="house.recipe.sneezing-dust"]');
  await sporeRecipe.locator('summary').click();assert.match(await sporeRecipe.innerText(),/成品效果（5R 原規則）/);
  await cat.locator('#hpcSearch5R').fill('Piranha');
  const piranha=gm.locator('[data-hpc-gm-monster="piranha|xmm"]');
  assert.match(await piranha.innerText(),/淡水.*可食用/s);assert.equal(await piranha.locator('[data-hpc-gm-material="house.mat.river-fish"]').count(),1);
  assert.equal(await piranha.locator('[data-hpc-gm-recipe-ref="house.recipe.grilled-fish"]').count(),1);
  await cat.locator('#hpcSearch5R').fill('Medusa');
  const medusa=gm.locator('[data-hpc-gm-monster="medusa|xmm"]');
  assert.match(await medusa.locator('[data-hpc-gm-context]').innerText(),/不是可直接使用的毒藥/);
  assert.equal(await medusa.locator('[data-hpc-gm-material="house.mat.venom-gland"]').count(),1);
  assert.equal(await medusa.locator('[data-hpc-gm-recipe-ref="house.recipe.venom-periapt"]').count(),1);
  await cat.locator('#hpcSearch5R').fill('Azer Sentinel');
  const azer=gm.locator('[data-hpc-gm-monster="azer-sentinel|xmm"]');
  assert.match(await azer.innerText(),/殘質.*DM.*不保證/s);
  assert.equal(await azer.locator('[data-hpc-gm-material="house.mat.fire-core"]').count(),1);
  assert.equal(await azer.locator('[data-hpc-gm-recipe-ref="house.recipe.circlet-blasting"]').count(),1);
  await cat.locator('#hpcSearch5R').fill('Riding Horse');
  const ridingHorse=gm.locator('[data-hpc-gm-monster="riding-horse|xmm"]');
  assert.match(await ridingHorse.locator('[data-hpc-gm-context]').innerText(),/塑像.*還原.*不視為採集來源/s);
  assert.match(await ridingHorse.innerText(),/自然個體.*合法.*製革.*DM.*不保證/s);
  assert.equal(await ridingHorse.locator('[data-hpc-gm-material="house.mat.thick-hide"]').count(),1);
  const hideBoots=ridingHorse.locator('[data-hpc-gm-recipe-ref="house.recipe.boots-false-tracks"]');
  await hideBoots.locator('summary').click();assert.match(await hideBoots.innerText(),/成品效果（5R 原規則）/);
  await cat.locator('#hpcSearch5R').fill('Camel');
  const camel=gm.locator('[data-hpc-gm-monster="camel|xmm"]');
  assert.equal(await camel.locator('[data-hpc-gm-material="house.mat.thick-hide"]').count(),1);
  assert.equal(await camel.locator('[data-hpc-gm-recipe-ref="house.recipe.boots-false-tracks"]').count(),1);
  await cat.locator('#hpcSearch5R').fill('Reef Shark');
  const reefShark=gm.locator('[data-hpc-gm-monster="reef-shark|xmm"]');
  assert.match(await reefShark.innerText(),/自然個體.*合法.*製革.*DM.*不保證/s);
  assert.equal(await reefShark.locator('[data-hpc-gm-material="house.mat.thick-hide"]').count(),1);
  assert.equal(await reefShark.locator('[data-hpc-gm-material="house.mat.river-fish"]').count(),0);
  const sharkBoots=reefShark.locator('[data-hpc-gm-recipe-ref="house.recipe.boots-false-tracks"]');
  await sharkBoots.locator('summary').click();assert.match(await sharkBoots.innerText(),/成品效果（5R 原規則）/);
  for(const [query,id] of [['Giant Frog','giant-frog'],['Archelon','archelon'],['Giant Octopus','giant-octopus']]){
   await cat.locator('#hpcSearch5R').fill(query);
   const card=gm.locator('[data-hpc-gm-monster="'+id+'|xmm"]');
   assert.match(await card.locator('[data-hpc-gm-context]').innerText(),/無固定|無適用|尚無/);
   assert.equal(await card.locator('[data-hpc-gm-material]').count(),0);
  }
  for(const [q,id] of [['Pegasus','pegasus'],['Sphinx of Lore','sphinx-of-lore']]){
   await cat.locator('#hpcSearch5R').fill(q);
   const card=gm.locator('[data-hpc-gm-monster="'+id+'|xmm"]');
   assert.match(await card.innerText(),/自願.*自然脫落.*實際.*DM.*不保證/s);
   assert.equal(await card.locator('[data-hpc-gm-material="house.mat.giant-feather"]').count(),1);
   const fan=card.locator('[data-hpc-gm-recipe-ref="house.recipe.feather-fan"]');await fan.locator('summary').click();assert.match(await fan.innerText(),/成品效果（5R 原規則）/);
  }
  await cat.locator('#hpcSearch5R').fill('Dryad');
  const dryad=gm.locator('[data-hpc-gm-monster="dryad|xmm"]');assert.match(await dryad.innerText(),/自願.*森林.*脫落.*DM.*不保證/s);
  assert.equal(await dryad.locator('[data-hpc-gm-material="house.mat.hardwood"]').count(),1);
  const staff=dryad.locator('[data-hpc-gm-recipe-ref="house.recipe.staff-birdcalls"]');await staff.locator('summary').click();assert.match(await staff.innerText(),/成品效果（5R 原規則）/);
  for(const [q,id] of [['Sprite','sprite'],['Pixie','pixie'],['Animal Lord','animal-lord'],['Faerie Dragon Adult','faerie-dragon-adult']]){
   await cat.locator('#hpcSearch5R').fill(q);
   const card=gm.locator('[data-hpc-gm-monster="'+id+'|xmm"]');
   assert.match(await card.locator('[data-hpc-gm-context]').innerText(),/不是|不等於|無固定|尚無|不視為/);
   assert.equal(await card.locator('[data-hpc-gm-material]').count(),0);
  }
  for(const [q,id,mat,recipe] of [['Giant Badger','giant-badger','thick-hide','boots-false-tracks'],['Harpy','harpy','giant-feather','feather-fan'],['Spider','spider','venom-gland','venom-periapt'],['Flumph','flumph','acid-residue','acid-resistance-potion']]){
   await cat.locator('#hpcSearch5R').fill(q);
   const card=gm.locator('[data-hpc-gm-monster="'+id+'|xmm"]');
   assert.equal(await card.locator('[data-hpc-gm-material="house.mat.'+mat+'"]').count(),1);
   assert.match(await card.innerText(),/DM.*不保證/s);
   const rec=card.locator('[data-hpc-gm-recipe-ref="house.recipe.'+recipe+'"]');await rec.locator('summary').click();assert.match(await rec.innerText(),/成品效果（5R 原規則）/);
  }
  for(const [q,id] of [['Giant Rat','giant-rat'],['Pteranodon','pteranodon'],['Stirge','stirge'],['Gibbering Mouther','gibbering-mouther'],['Beholder','beholder'],['Tarrasque','tarrasque']]){
   await cat.locator('#hpcSearch5R').fill(q);const card=gm.locator('[data-hpc-gm-monster="'+id+'|xmm"]');assert.match(await card.locator('[data-hpc-gm-context]').innerText(),/不是|不等於|無固定|尚無|不視為|未證實/);assert.equal(await card.locator('[data-hpc-gm-material]').count(),0);
  }
  await cat.locator('#hpcSearch5R').fill('Night Hag');
  const nightHag=gm.locator('[data-hpc-gm-monster="night-hag|xmm"]');
  assert.match(await nightHag.locator('[data-hpc-gm-context]').innerText(),/靈魂袋.*塵土.*不是/);
  assert.equal(await nightHag.locator('[data-hpc-gm-material]').count(),0);
  await cat.locator('#hpcSearch5R').fill('冰魔');
  assert.match(await gm.locator('[data-hpc-gm-monster="ice-devil|xmm"]').innerText(),/九層地獄.*消失/);
  await cat.locator('#hpcSearch5R').fill('Modron Monodrone');
  assert.match(await gm.locator('[data-hpc-gm-monster="modron-monodrone|xmm"]').innerText(),/塵土.*穿戴.*攜帶/);
  await cat.locator('#hpcSearch5R').fill('Dao');
  assert.match(await gm.locator('[data-hpc-gm-monster="dao|xmm"]').innerText(),/元素土位面.*不提供固定屍體素材/);
  await cat.locator('#hpcSearch5R').fill('Giant Fly');
  assert.match(await gm.locator('[data-hpc-gm-monster="giant-fly|xdmg"] [data-hpc-gm-context]').innerText(),/塑像.*0.*還原/);
  await cat.locator('#hpcSearch5R').fill('Griffon');
  const griffon=gm.locator('[data-hpc-gm-monster="griffon|xmm"]');
  assert.match(await griffon.locator('[data-hpc-gm-context]').innerText(),/塑像.*自然/);
  assert.match(await griffon.innerText(),/魔獸皮革/);
  await cat.locator('#hpcSearch5R').fill('Flameskull');
  assert.match(await gm.locator('[data-hpc-gm-monster="flameskull|xmm"] [data-hpc-gm-context]').innerText(),/1 小時.*聖水/);
  await cat.locator('#hpcSearch5R').fill('Blob of Annihilation');
  const blob=gm.locator('[data-hpc-gm-monster="blob-of-annihilation|xmm"]');
  assert.match(await blob.locator('[data-hpc-gm-context]').innerText(),/消失.*黏液.*非固定/);
  assert.equal(await blob.locator('[data-hpc-gm-material]').count(),0);
  await cat.locator('#hpcSearch5R').fill('Skeleton');
  assert.match(await gm.locator('[data-hpc-gm-monster="skeleton|xmm"]').innerText(),/短弓.*短劍.*不保證/);
  await cat.locator('#hpcSearch5R').fill('Hobgoblin Warrior');
  const hob=gm.locator('[data-hpc-gm-monster="hobgoblin-warrior|xmm"]');
  assert.match(await hob.innerText(),/官方裝備欄.*半身板甲.*長弓.*長劍.*盾牌.*不繼承怪物特殊效果/);
  assert.equal(await hob.locator('[data-hpc-gm-gear-source]').getAttribute('href'),'https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=298');
  await cat.locator('#hpcSearch5R').fill('Wight');
  const wight=gm.locator('[data-hpc-gm-monster="wight|xmm"]');
  assert.match(await wight.innerText(),/死靈劍.*死靈弓.*不列於裝備欄/);
  assert.match(await wight.innerText(),/官方裝備欄.*鑲釘皮甲/);
  assert.equal(await wight.locator('[data-hpc-gm-gear-source]').getAttribute('href'),'https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=341');
  await cat.locator('#hpcSearch5R').fill('Lich');
  const lich=gm.locator('[data-hpc-gm-monster="lich|xmm"]');
  assert.match(await lich.innerText(),/官方裝備欄.*材料包/);
  assert.equal(await lich.locator('[data-hpc-gm-gear-source]').getAttribute('href'),'https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=304');

  await cat.locator('#hpcSearch5R').fill('Merrow');
  assert.match(await gm.locator('[data-hpc-gm-monster="merrow|xmm"]').innerText(),/魚叉未列於裝備欄.*無法使用/);
  await cat.locator('#hpcSearch5R').fill('Fire Giant');
  assert.match(await gm.locator('[data-hpc-gm-monster="fire-giant|xmm"]').innerText(),/火焰劍.*未列於裝備欄.*無法使用/);
  await cat.locator('#hpcSearch5R').fill('半身板甲');
  assert(await gm.locator('[data-hpc-gm-monster="hobgoblin-warrior|xmm"]').count() || await gm.locator('[data-hpc-gm-monster="hobgoblin-captain|xmm"]').count(),"verified Gear searchable by equipment name");
  await cat.locator('#hpcSearch5R').fill('Giant Toad');
  const toad=gm.locator('[data-hpc-gm-monster="giant-toad|xmm"]');
  assert.match(await gm.locator('[data-hpc-gm-gear-summary]').innerText(),/46 有裝備.*289 未列.*168 待核.*17 非獨立戰利品/);
  assert.match(await toad.locator('[data-hpc-gm-gear-source]').innerText(),/未列裝備/);

  assert.match(await toad.innerText(),/毒素.*胃酸.*不保證/);
  assert.equal(await toad.locator('[data-hpc-gm-material="house.mat.venom-gland"]').count(),1);
  assert.equal(await toad.locator('[data-hpc-gm-material="house.mat.acid-residue"]').count(),1);
  await cat.locator('#hpcSearch5R').fill('Drider');
  const drider=gm.locator('[data-hpc-gm-monster="drider|xmm"]');
  assert.match(await drider.innerText(),/蛛網術.*失效.*不是/);
  assert.equal(await drider.locator('[data-hpc-gm-material="house.mat.spider-silk"]').count(),1);
  await cat.locator('#hpcSearch5R').fill('Rust Monster');
  const rust=gm.locator('[data-hpc-gm-monster="rust-monster|xmm"]');
  assert.match(await rust.innerText(),/鏽蝕.*不是酸蝕.*不可/);
  assert.equal(await rust.locator('[data-hpc-gm-material]').count(),0);
  await cat.locator('#hpcSearch5R').fill('Worg');
  const worg=gm.locator('[data-hpc-gm-monster="worg|xmm"]');
  assert.match(await worg.innerText(),/SRD 未列裝備欄/);
  assert.equal(await worg.locator('[data-hpc-gm-gear-source]').count(),1);
  await cat.locator('#hpcSearch5R').fill('Nothic');
  assert.equal(await gm.locator('[data-hpc-gm-monster="nothic|xmm"] [data-hpc-gm-gear-source]').getAttribute('href'),'https://www.dndbeyond.com/sources/dnd/br-2024/creature-stat-blocks#Nothic');
  assert.match(await gm.locator('[data-hpc-gm-monster="nothic|xmm"] [data-hpc-gm-gear-source]').innerText(),/5R 公開原文.*未列裝備/);
  await cat.locator('#hpcSearch5R').fill('Beholder');
  assert.equal(await gm.locator('[data-hpc-gm-monster="beholder|xmm"] [data-hpc-gm-gear-source]').count(),0);
  await cat.locator('#hpcSearch5R').fill('梟熊');
  const owl=gm.locator('[data-hpc-gm-monster="owlbear|xmm"]');
  assert.match(await owl.locator('[data-hpc-gm-material="house.mat.beast-hide"] img.hpc-material-art5r').getAttribute("src"),/beast-hide[.]webp$/);
  assert.match(await owl.innerText(),/魔獸皮革/);assert.match(await owl.innerText(),/冬地靴/);const owlBoots=owl.locator('[data-hpc-gm-recipe-ref="house.recipe.boots-winterlands"]');assert.equal(await owlBoots.evaluate(e=>e.open),false,"linked recipes start collapsed");await owlBoots.locator("summary").click();assert.match(await owlBoots.innerText(),/寒冷傷害(?:的)?抗性/);
  await cat.locator('#hpcSearch5R').fill('火元素');
  const gmFire=gm.locator('[data-hpc-gm-monster="fire-elemental|xmm"]');
  assert.match(await gmFire.locator('[data-hpc-gm-material="house.mat.fire-core"] img.hpc-material-art5r').getAttribute("src"),/fire-core[.]webp$/);
  assert.match(await gmFire.innerText(),/元素火核/);assert.match(await gmFire.innerText(),/爆裂頭環/);const circlet=gmFire.locator('[data-hpc-gm-recipe-ref="house.recipe.circlet-blasting"]');await circlet.locator("summary").click();assert.match(await circlet.innerText(),/灼熱射線/);
  await cat.locator('#hpcSearch5R').fill('Goblin Warrior');
  assert.match(await gm.locator('[data-hpc-gm-monster="goblin-warrior|xmm"]').innerText(),/裝備|戰利品/);
  await cat.locator('#hpcSearch5R').fill('');
  await gm.locator('[data-hpc-gm-monster-status]').selectOption('reviewed-no-fixed');
  assert.match(await gm.locator('[role="status"]').innerText(),/符合 135 項/);
  assert.match(await gm.locator('[data-hpc-gm-source-review-summary]').innerText(),/已核對但無固定素材 135.*素材待核 0/);
  await cat.locator('#hpcSearch5R').fill('Raven');
  const reviewedRaven=gm.locator('[data-hpc-gm-monster="raven|xmm"]');assert.match(await reviewedRaven.innerText(),/已核對，無固定素材/);assert.match(await reviewedRaven.locator('[data-hpc-gm-context]').innerText(),/異能塑像.*自然渡鴉/);
  await cat.locator('#hpcSearch5R').fill('Larva');const reviewedLarva=gm.locator('[data-hpc-gm-monster="larva|xmm"]');assert.match(await reviewedLarva.innerText(),/已核對，無固定素材/);assert.equal(await reviewedLarva.locator('[data-hpc-gm-gear-source]').count(),0);
  await cat.locator('#hpcSearch5R').fill('');await gm.locator('[data-hpc-gm-monster-status]').selectOption('unconfigured');assert.match(await gm.locator('[role="status"]').innerText(),/符合 0 項/);
  await cat.locator('#hpcSearch5R').fill('Goblin Warrior');
  await gm.locator('[data-hpc-gm-monster-status]').selectOption('equipment');
  assert.equal(await gm.locator('[data-hpc-gm-monster="goblin-warrior|xmm"]').count(),1);
  await gm.locator('[data-hpc-gm-monster-status]').selectOption('suggested');
  assert.equal(await gm.locator('[data-hpc-gm-monster="goblin-warrior|xmm"]').count(),0);
  await gm.locator('[data-hpc-gm-monster-status]').selectOption('');

  for(const [query,id,recipe,material,output,rule] of [
   ['Troll','troll','troll-regeneration-ring','巨魔再生組織','再生戒指',/10\s*分鐘.*1d6/],
   ['Cloaker','cloaker','cloaker-displacement-cloak','斗篷怪幻膜','移位斗篷',/攻擊.*劣勢/],
   ['Nothic','nothic','nothic-seeing-gem','諾斯怪眼部殘質','真視寶石',/120\s*呎.*真實視覺/]
  ]){
   await cat.locator('#hpcSearch5R').fill(query);
   const monster=gm.locator('[data-hpc-gm-monster="'+id+'|xmm"]');assert.equal(await monster.count(),1);
   assert.match(await monster.innerText(),new RegExp(material));
   const craft=monster.locator('[data-hpc-gm-recipe-ref="house.recipe.'+recipe+'"]');
   assert.match(await craft.innerText(),new RegExp(output));await craft.locator('summary').click();
   assert.match(await craft.innerText(),/房規.*DM/);assert.match(await craft.innerText(),/需要同調/);
   assert.match(await craft.innerText(),rule);
  }
  await cat.locator('#hpcSearch5R').fill('Giant Spider');
  const gmSpider=gm.locator('[data-hpc-gm-monster="giant-spider|xmm"]');
  assert.match(await gmSpider.innerText(),/巨蛛絲/);assert.match(await gmSpider.innerText(),/蛛行便鞋/);
  assert.match(await gmSpider.innerText(),/蛛網魔杖/);const spiderBoots=gmSpider.locator('[data-hpc-gm-recipe-ref="house.recipe.spider-slippers"]');assert.equal(await spiderBoots.evaluate(e=>e.open),false);await spiderBoots.locator("summary").click();assert.match(await spiderBoots.innerText(),/攀爬速度/);await spiderBoots.locator("summary").click();assert.equal(await spiderBoots.evaluate(e=>e.open),false);
  const webWand=gmSpider.locator('[data-hpc-gm-recipe-ref="house.recipe.web-wand"]');
  await webWand.locator("summary").click();
  assert.match(await webWand.innerText(),/需要同調.*施法者/,"GM must see spellcaster attunement prerequisite");
  const productLink=webWand.locator('[data-market-item-id="wand-of-web|xdmg"]');
  assert.equal(await productLink.count(),1);
  const gmBefore=await page.evaluate(()=>({step:S.step,gear:JSON.stringify(S.gear)}));
  await productLink.click();assert(await page.locator('#featureTip').isVisible());
  assert.match(await page.locator('#featureTip').innerText(),/蛛網魔杖|Wand of Web/);
  await page.keyboard.press('Escape');
  assert.deepEqual(await page.evaluate(()=>({step:S.step,gear:JSON.stringify(S.gear)})),gmBefore);
  await cat.locator('#hpcSearch5R').fill('Adult Red Dragon');
  const red=gm.locator('[data-hpc-gm-monster="adult-red-dragon|xmm"]');
  assert.match(await red.locator('[data-hpc-gm-material="house.mat.red-dragon-scale"] img.hpc-material-art5r').getAttribute("src"),/red-dragon-scale[.]webp$/);
  assert.match(await red.innerText(),/紅龍鱗片/);assert.match(await red.innerText(),/紅龍鱗甲/);
  assert.doesNotMatch(await red.innerText(),/藍龍鱗片/);
  const redMail=red.locator('[data-hpc-gm-recipe-ref="house.recipe.red-dragon-scale-mail"]');await redMail.locator("summary").click();assert.match(await redMail.innerText(),/火焰傷害/);

  await gm.locator('[data-hpc-gm-kind="recipe"]').click();
  await gm.locator('[data-hpc-gm-profession]').selectOption('enchanting');
  await cat.locator('#hpcSearch5R').fill('防護戒指');
  const rings=gm.locator('[data-hpc-gm-recipe]').filter({hasText:'防護戒指'});
  assert(await rings.count()>=1);assert.match(await rings.first().innerText(),/AC|護甲等級/);
  assert.match(await gm.locator('[data-hpc-gm-recipe="house.recipe.ring-protection"]').innerText(),/需要同調/);
  await cat.locator('#hpcSearch5R').fill('火焰抗性戒指');
  assert.match(await gm.locator('[data-hpc-gm-recipe="house.recipe.remorhaz-fire-ring"]').innerText(),/無須同調/);
  await cat.locator('#hpcSearch5R').fill('寒冷抗性戒指');
  assert.match(await gm.locator('[data-hpc-gm-recipe="house.recipe.cold-resistance-ring"]').innerText(),/無須同調/);
  await cat.locator('#hpcSearch5R').fill('火焰箭卷軸');
  const fireScroll=gm.locator('[data-hpc-gm-recipe="srd52.scribe.fire-bolt"]');
  assert.match(await fireScroll.innerText(),/火焰傷害/,'GM sees canonical spell effect as well as scribing requirements');
  await gm.locator('[data-hpc-gm-profession]').selectOption('alchemy');
  await gm.locator('[data-hpc-gm-source]').selectOption('trial');
  await cat.locator('#hpcSearch5R').fill('水下呼吸藥水');
  const water=gm.locator('[data-hpc-gm-recipe]').filter({hasText:'水下呼吸藥水'});
  assert.equal(await water.count(),1);assert.match(await water.innerText(),/24\s*小時/);assert.doesNotMatch(await water.innerText(),/1\s*小時內/);
  await cat.locator('#hpcSearch5R').fill('1 小時能在水下呼吸');
  assert.equal(await gm.locator('[data-hpc-gm-recipe="house.recipe.potion-water-breathing"]').count(),0,"legacy summary must not index an incorrect duration");
  await cat.locator('#hpcSearch5R').fill('24小時內，你可以在水下呼吸');
  assert.equal(await gm.locator('[data-hpc-gm-recipe="house.recipe.potion-water-breathing"]').count(),1);

  await gm.locator('[data-hpc-gm-profession]').selectOption('enchanting');await gm.locator('[data-hpc-gm-source]').selectOption('all');
  await cat.locator('#hpcSearch5R').fill('護甲等級和豁免');
  assert(await gm.locator('[data-hpc-gm-recipe]').filter({hasText:'防護戒指'}).count()>=1,'effect search includes native magic item canonical rules');
  await gm.locator('[data-hpc-gm-kind="material"]').click();
  await gm.locator('[data-hpc-gm-source]').selectOption('trial');
  await cat.locator('#hpcSearch5R').fill('月光苔');
  const reverseMoss=gm.locator('[data-hpc-gm-material="house.mat.moonmoss"]');
  assert.equal(await reverseMoss.locator('[data-hpc-gm-source-place="place-misty-forest"]').count(),1,'material cards show matching named places');
  assert.match(await reverseMoss.locator('[data-hpc-gm-places]').innerText(),/房規.*非官方固定分布/);
  assert.equal(await reverseMoss.locator('[data-hpc-gm-source-place]').count(),locations.filter(l=>l.materialIds.includes('house.mat.moonmoss')).length);
  await reverseMoss.locator('[data-hpc-gm-source-place="place-misty-forest"]').click();
  assert.equal(await gm.locator('[data-hpc-gm-region]').inputValue(),'place-misty-forest');
  assert.match(await gm.locator('[data-hpc-gm-location-note]').innerText(),/迷霧森林.*房規/);
  assert.equal(await cat.locator('#hpcSearch5R').inputValue(),'');
  assert.equal(await gm.locator('[data-hpc-gm-return]').count(),1,'source place must provide a return to the original material');
  assert.match(await gm.locator('[data-hpc-gm-return]').innerText(),/返回.*素材/);
  await gm.locator('[data-hpc-gm-return]').click();
  assert.equal(await cat.locator('#hpcSearch5R').inputValue(),'月光苔');
  assert.equal(await gm.locator('[data-hpc-gm-source]').inputValue(),'trial');
  assert.equal(await reverseMoss.locator('[data-hpc-gm-source-place="place-misty-forest"]').evaluate(e=>e===document.activeElement),true,'returns focus to exact place link');
  await cat.locator('#hpcSearch5R').fill('Misty Forest');
  assert.equal(await gm.getByRole('status').innerText(),'符合 '+locations.find(l=>l.id==='place-misty-forest').materialIds.length+' 項');
  await cat.locator('#hpcSearch5R').fill('迷霧森林');
  assert.equal(await gm.getByRole('status').innerText(),'符合 '+locations.find(l=>l.id==='place-misty-forest').materialIds.length+' 項');
  await gm.locator('[data-hpc-gm-source]').selectOption('official');
  await cat.locator('#hpcSearch5R').fill('Misty Forest');
  assert.match(await gm.getByRole('status').innerText(),/符合 0 項/);
  await cat.locator('#hpcSearch5R').fill('防護戒指原料');
  assert.equal(await gm.locator('[data-hpc-gm-source-place]').count(),0,'official abstract materials must not get invented places');
  assert.match(await gm.locator('[data-hpc-gm-material]').first().innerText(),/官方未指定固定地區或怪物/);
  assert.equal(await gm.locator('[data-hpc-gm-source-monster]').count(),0,'official abstract raw materials never invent creature sources');
  await gm.locator('[data-hpc-gm-source]').selectOption('trial');
  await cat.locator('#hpcSearch5R').fill('Giant Toad');
  assert.equal(await gm.locator('[data-hpc-gm-material="house.mat.venom-gland"]').count(),1,'reverse search uses actual linked bilingual monster names');
  assert.equal(await gm.locator('[data-hpc-gm-material="house.mat.acid-residue"]').count(),1);
  await cat.locator('#hpcSearch5R').fill('巨蛛絲');
  const silkReverse=gm.locator('[data-hpc-gm-material="house.mat.spider-silk"]');
  assert.equal(await silkReverse.count(),1);
  assert.match(await silkReverse.innerText(),/房規.*DM/);
  assert.equal(await silkReverse.locator('[data-hpc-gm-source-monster="drider|xmm"]').count(),1);
  assert.equal(await silkReverse.locator('[data-hpc-gm-source-monster="giant-spider|xmm"]').count(),1);
  assert.match(await silkReverse.locator('[data-hpc-gm-source-monster="drider|xmm"]').innerText(),/巢穴/);
  await silkReverse.locator('[data-hpc-gm-source-monster="drider|xmm"]').click();
  assert.equal(await gm.locator('[data-hpc-gm-monster]').count(),1);
  assert.equal(await gm.locator('[data-hpc-gm-monster="drider|xmm"]').count(),1);
  assert.match(await gm.locator('[data-hpc-gm-monster="drider|xmm"]').innerText(),/自然巢穴|天然/);
  await gm.locator('[data-hpc-gm-return]').click();
  assert.equal(await cat.locator('#hpcSearch5R').inputValue(),'巨蛛絲');
  assert.equal(await silkReverse.locator('[data-hpc-gm-source-monster="drider|xmm"]').evaluate(e=>e===document.activeElement),true,'returns focus to exact creature link');
  await gm.locator('[data-hpc-gm-kind="material"]').click();
  await gm.locator('[data-hpc-gm-kind="monster"]').click();
  assert(await gm.locator('[data-hpc-gm-monster]').count()>1,'tab switch removes exact creature focus');
  await gm.locator('[data-hpc-gm-kind="material"]').click();
  await gm.locator('[data-hpc-gm-source]').selectOption('official');
  await cat.locator('#hpcSearch5R').fill('防護戒指原料');

  assert.equal(await gm.locator('[data-hpc-craft],[data-hpc-add],[data-hpc-track],[data-hpc-work]').count(),0,'GM reference never exposes player mutation controls');
  assert.equal(await page.evaluate(()=>JSON.stringify({house:S.houseP0,gear:S.gear})),catalogBefore);

  // GM ingredient drill-down stays read-only and restores the exact search.
  await gm.locator('[data-hpc-gm-kind="recipe"]').click();
  await gm.locator('[data-hpc-gm-profession]').selectOption('enchanting');
  await gm.locator('[data-hpc-gm-source]').selectOption('trial');
  await cat.locator('#hpcSearch5R').fill('蛛網魔杖');
  const wandRecipe=gm.locator('[data-hpc-gm-recipe="house.recipe.web-wand"]');
  const silkLink=wandRecipe.locator('[data-hpc-gm-ingredient="house.mat.spider-silk"]');
  assert.equal(await silkLink.count(),1,'GM ingredients must be clickable');
  assert.match(await silkLink.innerText(),/巨蛛絲.*×4/);
  assert(await silkLink.evaluate(e=>e.getBoundingClientRect().height>=44),'GM ingredient link touch target');
  await silkLink.click();
  const exactSilk=gm.locator('[data-hpc-gm-material="house.mat.spider-silk"]');
  assert.equal(await gm.locator('[data-hpc-gm-material]').count(),1,'exact ingredient focus');
  assert.match(await exactSilk.innerText(),/地區／商店建議/);
  assert.equal(await exactSilk.locator('[data-hpc-gm-source-monster="giant-spider|xmm"]').count(),1);
  assert.equal(await exactSilk.locator('[data-hpc-gm-source-monster="drider|xmm"]').count(),1);
  assert.equal(await exactSilk.locator('[data-hpc-gm-recipe-ref="house.recipe.web-wand"]').count(),1);
  await exactSilk.locator('[data-hpc-gm-source-monster="giant-spider|xmm"]').click();
  assert.equal(await gm.locator('[data-hpc-gm-monster="giant-spider|xmm"]').count(),1);
  await gm.locator('[data-hpc-gm-return]').click();
  assert.equal(await exactSilk.count(),1);
  assert.equal(await cat.locator('#hpcSearch5R').inputValue(),'巨蛛絲');
  assert.match(await gm.locator('[data-hpc-gm-return]').innerText(),/返回.*配方/);
  await gm.locator('[data-hpc-gm-return]').click();
  assert.equal(await cat.locator('#hpcSearch5R').inputValue(),'蛛網魔杖');
  assert.equal(await gm.locator('[data-hpc-gm-profession]').inputValue(),'enchanting');
  assert.equal(await gm.locator('[data-hpc-gm-source]').inputValue(),'trial');
  assert.equal(await wandRecipe.count(),1);
  assert.equal(await silkLink.evaluate(e=>e===document.activeElement),true,'return focuses original ingredient');
  await gm.locator('[data-hpc-gm-profession]').selectOption('');
  await gm.locator('[data-hpc-gm-source]').selectOption('official');
  await cat.locator('#hpcSearch5R').fill('火焰箭卷軸');
  await gm.locator('[data-hpc-gm-recipe="srd52.scribe.fire-bolt"] [data-hpc-gm-ingredient="srd52.raw-materials.spell-scroll-0"]').click();
  assert.equal(await gm.locator('[data-hpc-gm-material]').count(),1);
  assert.match(await gm.locator('[data-hpc-gm-material="srd52.raw-materials.spell-scroll-0"]').innerText(),/官方未指定固定地區或怪物/);
  assert.equal(await gm.locator('[data-hpc-gm-source-monster]').count(),0);
  await cat.locator('#hpcSearch5R').fill('巨蛛絲');
  assert.equal(await gm.locator('[data-hpc-gm-return]').count(),0,'manual search releases drill-down');
  assert.equal(await gm.locator('[data-hpc-gm-material="srd52.raw-materials.spell-scroll-0"]').count(),0);
  assert.equal(await page.evaluate(()=>JSON.stringify({house:S.houseP0,gear:S.gear})),catalogBefore);

  // Native creature encyclopedia deep link is a read-only route into the same reference.
  await page.getByRole("button",{name:"生物圖鑑",exact:true}).click();
  await page.locator("#creatureRefQ").fill("Giant Spider");
  await page.waitForFunction(()=>document.querySelectorAll("details.creature-card").length<20&&document.querySelector("details.creature-card [data-gm-creature-material=\"giant-spider|xmm\"]"),{},{timeout:15000});
  const sourceLink=page.locator('[data-gm-creature-material="giant-spider|xmm"]');
  const creatureCard=sourceLink.locator("xpath=ancestor::details[1]");
  await creatureCard.locator(":scope > summary").click();
  assert(await sourceLink.evaluate(e=>e.getBoundingClientRect().height>=44),"source link meets mobile touch target");
  await sourceLink.click();
  const sourceResult=page.locator('[data-hpc-gm-reference]');
  assert.equal(await sourceResult.locator('[data-hpc-gm-monster]').count(),1);
  assert.equal(await sourceResult.locator('[data-hpc-gm-monster="giant-spider|xmm"]').count(),1);
  assert.match(await sourceResult.innerText(),/巨蛛絲/);
  assert.equal(await page.locator("#hpcSearch5R").inputValue(),"Giant Spider");
  const nestedRecipe=sourceResult.locator('[data-hpc-gm-recipe-ref="house.recipe.web-wand"]');
  const recipeList=nestedRecipe.locator('xpath=ancestor::details[1]');
  if(!await recipeList.evaluate(e=>e.open))await recipeList.locator(':scope > summary').click();
  await nestedRecipe.locator(':scope > summary').click();
  const nestedSilk=nestedRecipe.locator('[data-hpc-gm-ingredient="house.mat.spider-silk"]');
  await nestedSilk.click();
  assert.equal(await sourceResult.locator('[data-hpc-gm-material="house.mat.spider-silk"]').count(),1);
  await sourceResult.locator('[data-hpc-gm-return]').click();
  assert.equal(await sourceResult.locator('[data-hpc-gm-monster="giant-spider|xmm"]').count(),1);
  assert.equal(await nestedRecipe.evaluate(e=>e.open),true,'return reopens monster recipe details');
  assert.equal(await nestedSilk.evaluate(e=>e===document.activeElement),true);

  // A creature-origin drill-down must return to the exact open card and focus
  // without requiring a second search or changing character/loot state.
  const backToCreature=sourceResult.locator('[data-hpc-gm-return-creature]');
  assert.equal(await backToCreature.count(),1,'creature gathering drill-down must offer a direct return to the origin card');
  await backToCreature.click();
  assert.equal(await page.locator("#creatureRefQ").inputValue(),"Giant Spider");
  assert.equal(await creatureCard.evaluate(e=>e.open),true,'original creature details remain open');
  assert.equal(await sourceLink.evaluate(e=>e===document.activeElement),true,'return focuses the original source link');
  await page.waitForFunction(()=>{const e=document.querySelector('[data-gm-creature-material="giant-spider|xmm"]');if(!e)return false;const r=e.getBoundingClientRect();return document.activeElement===e&&r.top>=0&&r.bottom<=innerHeight;},{},{timeout:5000});
  assert.equal(await page.evaluate(()=>JSON.stringify({house:S.houseP0,gear:S.gear})),catalogBefore);
  await sourceLink.click();
  assert.equal(await sourceResult.locator('[data-hpc-gm-monster="giant-spider|xmm"]').count(),1);
  await page.locator("#hpcSearch5R").fill("Goblin Warrior");
  assert.equal(await sourceResult.locator('[data-hpc-gm-monster="goblin-warrior|xmm"]').count(),1);
  await page.getByRole("button",{name:"生物圖鑑",exact:true}).click();
  assert.equal(await page.locator("#creatureRefQ").inputValue(),"Giant Spider");
  await page.getByRole("button",{name:"製作配方",exact:true}).click();
  await cat.locator('[data-hpc-view="recipes"]').click();await cat.locator("#hpcReadyOnly5R").check();assert.equal(await cat.locator("[data-hpc-recipe]").count(),0);assert.match(await cat.innerText(),/目前沒有材料與工具齊全/);await cat.locator("#hpcReadyOnly5R").uncheck();
  await cat.locator('[data-hpc-track="kcg107.alchemy.potion.potion-of-healing"]').click();await cat.locator('[data-hpc-view="tracked"]').click();assert.equal(await cat.locator("[data-hpc-recipe]").count(),1);const firstNeed=cat.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"] [data-hpc-material-link="classic-wow.item.2447"]').locator("..");assert.match(await firstNeed.innerText(),/需要 2\s+持有 0\s+缺 2/);assert.equal(await firstNeed.locator('[data-hpc-stock-state="short"]').count(),1);
  const tabs=await cat.locator("[data-hpc-view]").evaluateAll(bs=>bs.map(b=>{const r=b.getBoundingClientRect(),t=document.createRange();t.selectNodeContents(b);const tr=t.getBoundingClientRect();return {w:r.width,h:r.height,lines:t.getClientRects().length,textWidth:tr.width,client:b.clientWidth,scroll:b.scrollWidth}}));
  assert.equal(tabs.length,10);
  for(const t of tabs){assert(t.h>=44&&t.w>=44&&t.h<=60,"catalog tab touch target");assert(t.lines===1&&t.textWidth<=t.client&&t.scroll<=t.client+1,"catalog label must stay horizontal and fit")}
  await cat.locator('[data-hpc-view="needs"]').click();assert.equal(await cat.locator("[data-hpc-need]").count(),3);assert.match(await cat.locator('[data-hpc-need="classic-wow.item.2447"]').innerText(),/總需求 2／持有 0／缺少 2/);
  if(process.env.QA_VISUAL_SCREENSHOT_DIR){fs.mkdirSync(process.env.QA_VISUAL_SCREENSHOT_DIR,{recursive:true});await cat.locator("[data-hpc-need]").first().scrollIntoViewIfNeeded();await page.screenshot({path:path.join(process.env.QA_VISUAL_SCREENSHOT_DIR,"needs-"+width+".png")});}
  await cat.locator('[data-hpc-need="classic-wow.item.2447"] [data-hpc-material-link="classic-wow.item.2447"]').click();assert.equal(await cat.locator("[data-hpc-material]").count(),1);await cat.locator("[data-hpc-return]").click();assert.equal(await cat.locator("[data-hpc-need]").count(),3);
  const lastNeed=cat.locator("[data-hpc-need]").last().locator("[data-hpc-material-link]");
  const lastNeedId=await lastNeed.getAttribute("data-hpc-material-link");
  await lastNeed.click();await cat.locator("[data-hpc-return]").click();
  assert.equal(await cat.locator('[data-hpc-need] [data-hpc-material-link="'+lastNeedId+'"]').evaluate(e=>e===document.activeElement),true,"return restores the exact tracked material need");

  await cat.locator('[data-hpc-view="tracked"]').click();
  await cat.locator('[data-hpc-material-link="classic-wow.item.2447"]').click();await cat.locator("input[type=number]").fill("2");await cat.locator("[data-hpc-add]").click();assert.equal(await cat.locator("[data-hpc-stock]").innerText(),"2");await cat.locator('[data-hpc-view="bag"]').click();assert.equal(await cat.locator("[data-hpc-material]").count(),1);await cat.locator("[data-hpc-recipe-link]").click();const stockedNeed=cat.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"] [data-hpc-material-link="classic-wow.item.2447"]').locator("..");assert.match(await stockedNeed.innerText(),/需要 2\s+持有 2\s+齊全/);assert.equal(await stockedNeed.locator('[data-hpc-stock-state="enough"]').count(),1);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).gear.professionMaterials24["classic-wow.item.2447"]),2);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).gear.professionTracked24.length),1);
  await page.evaluate(()=>go(2));
  const selection={primary:"alchemy",secondary:"gathering"};
  assert.deepEqual(await page.evaluate(()=>serialize().houseP0.professionChoices),selection);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).houseP0.professionChoices),selection);
  const giftAfter=await page.evaluate(()=>({items:S.gear.items,cp:moneyCp(),purchases:JSON.stringify(S.gear.purchases),saved:JSON.parse(localStorage.getItem(SK.char(S.id))).gear.items}));
  assert.match(giftAfter.items,/鍊金工具（主要生活技能贈送）/);assert.match(giftAfter.items,/草藥工具（次要生活技能贈送）/);assert.equal(giftAfter.saved,giftAfter.items);assert.equal(giftAfter.cp,beforeGear.cp);assert.equal(giftAfter.purchases,beforeGear.purchases);
  const after=await page.evaluate(()=>({tools:proficiencySummary14().tools,abilities:ABILITIES.map(a=>finalScore(a.k)),slots:houseP0Entitlement().life,grants:window.HouseRulesP0.professionToolGrants(S.houseP0.professionChoices).map(t=>displayName5R("tools",t))}));
  assert.deepEqual(after.abilities,before.abilities);assert.deepEqual(after.slots,before.slots);
  const actual=after.tools.split("、");assert.equal(new Set(actual).size,actual.length);for(const tool of after.grants)assert(actual.includes(tool));
  assert.match(await page.locator("#houseProfessionRank").innerText(),/學徒[\s\S]*普通/);
  // Prior v12 saves already containing profession choices but no gift receipt.
  const migration=await page.evaluate(()=>{const current=serialize(),legacy=JSON.parse(JSON.stringify(current));legacy.gear.items="舊角色背包、草藥工具";delete legacy.gear.professionToolGrant24;const ok=deserialize(legacy).ok;const once=serialize();const twiceOk=deserialize(once).ok;const twice=serialize();deserialize(current);return {ok,twiceOk,once:once.gear,twice:twice.gear}});
  assert(migration.ok&&migration.twiceOk);assert.equal(migration.once.items,"舊角色背包、草藥工具、鍊金工具（主要生活技能贈送）、草藥工具（次要生活技能贈送）");assert.equal(migration.twice.items,migration.once.items);assert.deepEqual(migration.twice.professionToolGrant24,migration.once.professionToolGrant24);
  const id=await page.evaluate(()=>S.id);
  await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0?.professionOptions);
  await page.evaluate(()=>{document.getElementById("rulesetModal")?.classList.remove("open");document.getElementById("firstVisitModal")?.classList.remove("open")});
  if(!(await page.locator("#rosterModal").isVisible()))await page.locator("#btnRoster").click();
  await page.locator('[data-load="'+id+'"]').click();
  await page.evaluate(()=>go(2));
  assert.equal(await page.locator("#houseProfessionPrimary").inputValue(),"alchemy");
  assert.equal(await page.locator("#houseProfessionSecondary").inputValue(),"gathering");
  assert.equal(await page.evaluate(()=>proficiencySummary14().tools),after.tools);
  assert.equal(await page.evaluate(()=>S.gear.items),giftAfter.items);
  assert.deepEqual(await page.evaluate(()=>houseProfessionView5R().giftTools),["鍊金工具","草藥工具"]);
  // Actual role changes must remove only derived grants; no new persistent tools.
  assert(await pick("craft","primary").isDisabled(),"require an explicit starter tool");
  await page.locator("[data-craft-tool]").selectOption("smithing");
  await pick("craft","primary").click();
  const switched=await page.evaluate(()=>proficiencySummary14().tools.split("、"));
  assert(switched.includes("鐵匠工具"));assert(switched.includes("草藥工具"));
  const alchemyName=await page.evaluate(()=>displayName5R("tools","煉金工具"));
  if(!before.tools.split("、").includes(alchemyName))assert(!switched.includes(alchemyName));
  await page.locator("#houseProfessionPrimary").focus();await page.locator("#houseProfessionPrimary").selectOption("");
  assert.equal(await page.evaluate(()=>document.activeElement.id),"houseProfessionPrimary");
  assert.equal(await page.evaluate(()=>proficiencySummary14().tools),before.tools);
  assert.equal(await page.evaluate(()=>S.gear.items),beforeGear.items);
  await page.locator("#houseProfessionPrimary").selectOption("alchemy");
  await page.locator("#houseProfessionSecondary").selectOption("gathering");
  await page.evaluate(()=>go(5));
  assert.match(await page.locator("[data-house-profession-level]").innerText(),/學徒/);
  for(let i=0;i<4;i++)await page.locator("#lvUp").click();
  assert.equal(await page.evaluate(()=>S.level),5);
  assert.match(await page.locator("[data-house-profession-level]").innerText(),/熟練工.*非普通/);
  await page.evaluate(()=>go(2));assert.match(await page.locator("[data-hp-next-rank]").innerText(),/Lv9 專家.*還差 4 級/);
  await page.locator("#hpCatalogOpen5R").click();
  await page.locator("#hpcSource5R").selectOption("trial");
  assert(!(await page.locator('[data-hpc-tier="intermediate"]').isDisabled()));
  assert(await page.locator('[data-hpc-tier="advanced"]').isDisabled());
  await page.locator('[data-hpc-tier="intermediate"]').click();
  assert(await page.locator("[data-hpc-recipe]").count()>=1,"intermediate house recipes exist");
  assert.equal(await page.locator('[data-hpc-recipe][data-official-craft-recipe]').count(),0);
  await page.locator("#hpcSource5R").selectOption("all");
  await page.evaluate(()=>go(7));
  assert.match(await page.locator("[data-house-profession-sheet]").innerText(),/主要：煉金.*次要：採集/);
  await page.evaluate(()=>go(11));
  assert.match(await page.locator("#psHouseProfessions").innerText(),/熟練工.*煉金.*採集/);
  await page.locator("#psHouseProfessionCatalog5R").click();assert(await page.locator("#houseProfessionCatalog5R").isVisible());await page.evaluate(()=>go(11));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"profession UI horizontal overflow "+width);
  const jsonPromise=page.waitForEvent("download");await page.evaluate(()=>exportJSON());const json=JSON.parse(fs.readFileSync(await (await jsonPromise).path(),"utf8"));
  assert.equal(json._save.gear.professionMaterials24["classic-wow.item.2447"],2);assert.equal(json._save.gear.professionTracked24.length,1);
  assert.deepEqual(json._save.houseP0.professionChoices,selection);assert.equal(json.生活技能.rank,"熟練工");assert.deepEqual(json.生活技能.giftTools,["鍊金工具","草藥工具"]);assert.equal(json._save.gear.items,giftAfter.items);for(const tool of after.grants)assert(json.工具熟練.split("、").includes(tool));
  assert.equal(await page.evaluate(()=>{const s=serialize();s.houseP0.professionChoices={primary:"alchemy",secondary:"alchemy"};return deserialize(s).ok}),false);
  assert.equal(await page.evaluate(()=>{const s=serialize();s.gear.professionMaterials24={"classic-wow.item.2447":-1};return deserialize(s).ok}),false);
  if(width===390){
    await page.evaluate(()=>{if(!saveCurrent(true))throw Error("save failed")});
    const other=await context.newPage();other.on("dialog",d=>d.accept());
    await other.goto(url,{waitUntil:"domcontentloaded"});await other.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0?.professionOptions);
    await other.evaluate(()=>{document.getElementById("rulesetModal")?.classList.remove("open");document.getElementById("firstVisitModal")?.classList.remove("open")});
    if(!(await other.locator("#rosterModal").isVisible()))await other.locator("#btnRoster").click();
    await other.locator('[data-load="'+id+'"]').click();await other.evaluate(()=>go(2));
    await page.evaluate(()=>go(2));await page.locator("#hpCatalogOpen5R").click();await page.locator('[data-hpc-view="materials"]').click();await page.locator('[data-hpc-material="classic-wow.item.2447"] [data-hpc-add]').click();
    assert.equal(await page.locator('[data-hpc-stock="classic-wow.item.2447"]').innerText(),"3");
    await other.locator("#hpCatalogOpen5R").click();await other.locator('[data-hpc-view="materials"]').click();await other.locator('[data-hpc-material="classic-wow.item.2447"] [data-hpc-add]').click();
    assert.equal(await other.locator('[data-hpc-stock="classic-wow.item.2447"]').innerText(),"2","stale material update rolled back");
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).gear.professionMaterials24["classic-wow.item.2447"]),3);
    await page.locator('[data-hpc-material="classic-wow.item.2447"] [data-hpc-remove]').click();assert.equal(await page.locator('[data-hpc-stock="classic-wow.item.2447"]').innerText(),"2");
    await other.evaluate(()=>go(2));
    await page.evaluate(()=>go(2));await page.locator("#houseProfessionPrimary").selectOption("smithing");
    await other.locator('[data-craft-tool]').selectOption("cooking");
    await other.locator('[data-profession-card="craft"] [data-hp-select="primary"]').click();
    assert.equal(await other.locator("#houseProfessionPrimary").inputValue(),"alchemy","stale tab selection rolled back");
    assert.equal(await other.evaluate(()=>S.gear.items),giftAfter.items);
    assert.match(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).gear.items),/鐵匠工具（主要生活技能贈送）/);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).houseP0.professionChoices.primary),"smithing");
    await other.close();
    await page.locator("#houseProfessionPrimary").selectOption("alchemy");
    await page.evaluate(()=>go(7));
    if(!process.env.QA_SKIP_PDF){
      const downloadPromise=page.waitForEvent("download",{timeout:90000});await page.evaluate(async()=>await exportOfficialCharacterSheet());const dl=await downloadPromise;
      const PDFLib=require("../assets/vendor/pdf-lib.min.js"),doc=await PDFLib.PDFDocument.load(fs.readFileSync(await dl.path()));
      const text=["class-a-1","class-a-2"].map(n=>doc.getForm().getTextField(n).getText()||"").join("\n");
      assert.match(text,/生活技能/);assert.match(text,/煉金/);assert.match(text,/採集/);assert.match(text,/草藥\s*工具/);const equipmentFields=doc.getForm().getFields().filter(f=>typeof f.getText==="function").map(f=>f.getText()||"").join("\n").replace(/\s/g,"");assert.match(equipmentFields,/鍊金工具（主要生活技能贈送）/);console.log("PASS actual PDF profession fields");
    }
  }
  // Finish the approved trial using the actual existing backpack importer.
  await page.evaluate(()=>go(2));await page.locator("#hpCatalogOpen5R").click();
  assert(await page.locator('[data-hpc-craft="kcg107.alchemy.potion.potion-of-healing"]').isDisabled(),"missing ingredients block craft");
  const magicBefore=await page.evaluate(()=>({qty:S.gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg")?.qty||0,money:moneyCp(),purchases:JSON.stringify(S.gear.purchases),ledger:JSON.stringify(S.gear.shopLedger)}));
  await page.locator('[data-hpc-view="materials"]').click();
  await page.locator('[data-hpc-material="classic-wow.item.765"] [data-hpc-add]').click();
  await page.locator('[data-hpc-material="classic-wow.item.3371"] [data-hpc-add]').click();
  const expectedStock=[["classic-wow.item.2447",2],["classic-wow.item.765",1],["classic-wow.item.3371",1]];
  const inventoryProjection=await page.evaluate(()=>{const normal=MagicItemImport5R.normalWeightSummary(S),p=normal.rows.filter(r=>r.professionStock);return {rows:p.map(r=>[r.key.slice("profession:".length),r.qty]),unknown:p.every(r=>r.weightLb===null&&r.canStore===false),totalUnknown:normal.unknownQty,readable:MagicItemImport5R.inventoryReadable(S).負重概算.normal.rows.filter(r=>r.professionStock).length}});
  assert.deepEqual(inventoryProjection.rows,expectedStock);assert(inventoryProjection.unknown);assert(inventoryProjection.totalUnknown>=4);assert.equal(inventoryProjection.readable,3);
  assert.equal(await page.evaluate(()=>MagicItemImport5R.setOrdinaryDetails(S,"profession:classic-wow.item.2447",{weightLb:0,bagIndex:null}).ok),false);
  await page.evaluate(()=>go(7));
  await page.locator('[data-inventory-carried] summary').filter({hasText:"一般裝備重量明細"}).click();
  assert.equal(await page.locator("[data-inv-profession-stock]:visible").count(),3);
  assert.match(await page.locator('[data-inv-profession-stock="profession:classic-wow.item.2447"]').innerText(),/寧神花 ×2.*重量未知/);
  await page.evaluate(()=>go(2));await page.locator("#hpCatalogOpen5R").click();
  await page.locator("#hpcReadyOnly5R").check();assert.equal(await page.locator("[data-hpc-recipe]").count(),1);await page.locator("#hpcReadyOnly5R").uncheck();
  await page.locator('[data-hpc-view="needs"]').click();assert.equal(await page.locator("[data-hpc-need]").count(),3);assert.match(await page.locator('[data-hpc-need="classic-wow.item.2447"]').innerText(),/總需求 2／持有 2／缺少 0/);await page.locator('[data-hpc-view="recipes"]').click();
  assert(await page.locator('[data-hpc-craft="kcg107.alchemy.potion.potion-of-healing"]').isDisabled(),"work not complete");
  await page.locator('[data-hpc-work="start"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').click();
  assert.match(await page.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"] [data-hpc-hours]').innerText(),/0 \/ 2/);
  await page.locator('[data-hpc-work="cancel"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').click();assert.match(await page.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"] [data-hpc-hours]').innerText(),/0 \/ 2/);assert.equal(await page.evaluate(()=>Object.hasOwn(S.gear.professionWork24||{},"kcg107.alchemy.potion.potion-of-healing")),false);assert(await page.locator('[data-hpc-work="start"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').isEnabled());assert.equal(await page.locator('[data-hpc-work="cancel"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').count(),0);await page.locator('[data-hpc-work="start"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').click();
  await page.locator('[data-hpc-work="hour"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').click();
  assert.match(await page.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"] [data-hpc-hours]').innerText(),/1 \/ 2/);
  await page.locator('[data-hpc-work="cancel"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').click();
  assert.match(await page.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"] [data-hpc-hours]').innerText(),/0 \/ 2/);assert.equal(await page.evaluate(()=>Object.hasOwn(S.gear.professionWork24||{},"kcg107.alchemy.potion.potion-of-healing")),false);assert(await page.locator('[data-hpc-work="start"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').isEnabled());assert.equal(await page.locator('[data-hpc-work="cancel"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').count(),0);
  assert.equal(await page.evaluate(()=>S.gear.professionMaterials24["classic-wow.item.2447"]),2);
  await page.locator('[data-hpc-work="start"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').click();
  await page.locator('[data-hpc-work="hour"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').click();
  await page.evaluate(()=>loadChar(S.id));await page.evaluate(()=>go(2));await page.locator("#hpCatalogOpen5R").click();
  assert.match(await page.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"] [data-hpc-hours]').innerText(),/1 \/ 2/);
  await page.locator('[data-hpc-work="hour"][data-hpc-work-id="kcg107.alchemy.potion.potion-of-healing"]').click();
  assert(!(await page.locator('[data-hpc-craft="kcg107.alchemy.potion.potion-of-healing"]').isDisabled()),"complete stock, tool and work enable trial");
  if(width===390){
   const priorMagic=await page.evaluate(()=>{const previous=JSON.parse(JSON.stringify(S.gear.magicItems));S.gear.magicItems=[...previous.filter(x=>x.id!=="potion-of-healing|xdmg"),{id:"potion-of-healing|xdmg",qty:99}];if(!saveCurrent(true))throw Error("capacity fixture");return previous});
   const beforeFull=await page.evaluate(()=>JSON.stringify(S.gear));await page.locator('[data-hpc-craft="kcg107.alchemy.potion.potion-of-healing"]').click();assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),beforeFull,"full inventory must preserve inputs and work");
   await page.evaluate(previous=>{S.gear.magicItems=previous;if(!saveCurrent(true))throw Error("capacity fixture restore")},priorMagic);
  }
  const beforeCancel=await page.evaluate(()=>JSON.stringify(S.gear));
  cancelNext=true;await page.locator('[data-hpc-craft="kcg107.alchemy.potion.potion-of-healing"]').click();
  assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),beforeCancel,"cancel must preserve all gear");
  let staleCraft=null;
  if(width===390){
   staleCraft=await context.newPage();staleCraft.on("dialog",d=>d.accept());
   await staleCraft.goto(url,{waitUntil:"domcontentloaded"});await staleCraft.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0?.professionOptions);
   await staleCraft.evaluate(()=>{document.getElementById("rulesetModal")?.classList.remove("open");document.getElementById("firstVisitModal")?.classList.remove("open")});
   if(!(await staleCraft.locator("#rosterModal").isVisible()))await staleCraft.locator("#btnRoster").click();
   await staleCraft.locator('[data-load="'+id+'"]').click();await staleCraft.evaluate(()=>go(2));await staleCraft.locator("#hpCatalogOpen5R").click();
   assert(!(await staleCraft.locator('[data-hpc-craft="kcg107.alchemy.potion.potion-of-healing"]').isDisabled()));
  }
  if(process.env.QA_VISUAL_SCREENSHOT_DIR){fs.mkdirSync(process.env.QA_VISUAL_SCREENSHOT_DIR,{recursive:true});await page.locator('[data-hpc-craft="kcg107.alchemy.potion.potion-of-healing"]').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(process.env.QA_VISUAL_SCREENSHOT_DIR,"craft-ready-"+width+".png")});}
  await page.locator('[data-hpc-craft="kcg107.alchemy.potion.potion-of-healing"]').click();
  const crafted=await page.evaluate(()=>{const g=JSON.parse(localStorage.getItem(SK.char(S.id))).gear;return {qty:g.magicItems.find(x=>x.id==="potion-of-healing|xdmg")?.qty||0,stock:g.professionMaterials24,money:moneyCp(),purchases:JSON.stringify(g.purchases),ledger:JSON.stringify(g.shopLedger)}});
  assert.equal(crafted.qty,magicBefore.qty+1);assert.deepEqual(crafted.stock,{});assert.equal(crafted.money,magicBefore.money);assert.equal(crafted.purchases,magicBefore.purchases);assert.equal(crafted.ledger,magicBefore.ledger);
  assert(await page.locator('[data-hpc-craft="kcg107.alchemy.potion.potion-of-healing"]').isDisabled(),"cannot craft twice without inputs");
  await page.locator('[data-hpc-view="work"]').click();assert.equal(await page.locator("[data-hpc-history]").count(),1);assert.match(await page.locator("[data-hpc-history]").innerText(),/治療藥水.*2 小時/);
  assert.equal(await page.evaluate(()=>Object.keys(S.gear.professionWork24).length),0);
  if(staleCraft){
   const staleBefore=await staleCraft.evaluate(()=>JSON.stringify(S.gear));
   await staleCraft.locator('[data-hpc-craft="kcg107.alchemy.potion.potion-of-healing"]').click();
   assert.equal(await staleCraft.evaluate(()=>JSON.stringify(S.gear)),staleBefore,"stale craft must roll back materials and output");
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg").qty),crafted.qty);
   await staleCraft.close();
  }
  await page.evaluate(()=>loadChar(S.id));await page.evaluate(()=>go(11));
  assert.equal(await page.evaluate(()=>S.gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg")?.qty),crafted.qty);
  assert(await page.locator('[data-house-potions] [data-ps-key="potion-of-healing|xdmg"]').count()>0,"crafted potion can use existing potion UI");
  assert.equal(await page.evaluate(()=>MagicItemImport5R.normalWeightSummary(S).rows.filter(r=>r.professionStock).length),0);
  await page.evaluate(()=>{S.play.hp=1;if(!saveCurrent(true))throw Error("test HP save");go(11);window.crypto.getRandomValues=buf=>{buf.fill(2);return buf}});
  const potion=page.locator("[data-house-potions]"),beforeUse=await page.evaluate(()=>({hp:S.play.hp,max:hpTotal(),qty:S.gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg")?.qty||0,money:moneyCp()}));
  if(!(await potion.evaluate(e=>e.open)))await potion.locator("summary").click();
  await potion.locator('[data-ps-key="potion-of-healing|xdmg"][data-potion-mode="bonus"]').click();
  const used=await page.evaluate(()=>{const saved=JSON.parse(localStorage.getItem(SK.char(S.id)));return {hp:S.play.hp,savedHp:saved.play.hp,qty:saved.gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg")?.qty||0,stock:saved.gear.professionMaterials24,history:saved.gear.professionHistory24.length,money:moneyCp()}});
  assert.equal(used.hp,Math.min(beforeUse.max,beforeUse.hp+8));assert.equal(used.savedHp,used.hp);assert.equal(used.qty,beforeUse.qty-1);assert.deepEqual(used.stock,{});assert.equal(used.history,1);assert.equal(used.money,beforeUse.money);
  await page.evaluate(()=>loadChar(S.id));await page.evaluate(()=>go(11));
  assert.equal(await page.evaluate(()=>S.play.hp),used.hp);
  assert.equal(await page.evaluate(()=>S.gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg")?.qty||0),used.qty);
  assert.equal(await page.evaluate(()=>S.gear.professionHistory24.length),1);
  console.log("PASS actual collection -> carried inventory -> craft -> drink -> persisted HP and consumed potion");
  await page.evaluate(()=>{resetState();S.ruleset="2024";syncRulesetUI();go(2);update()});
  assert(!(await page.locator("#houseProfessionChooser").isVisible()));
  assert.equal(await page.evaluate(()=>Object.hasOwn(serialize(),"houseP0")),false);
  await page.evaluate(()=>go(13));await page.getByRole("button",{name:"製作配方",exact:true}).click();assert.equal(await page.locator("[data-official-craft-recipe]").count(),233,"general 2024 sees initial-tier official recipes");assert.equal(await page.locator('[data-hpc-recipe="kcg107.alchemy.potion.potion-of-healing"]').count(),0,"trial hidden for general 2024");assert.doesNotMatch(await page.locator("#houseProfessionCatalog5R").innerText(),/寧神花/);
  await page.getByRole("button",{name:"生物圖鑑",exact:true}).click();await page.locator("#creatureRefQ").fill("Giant Spider");
  assert.equal(await page.locator("[data-gm-creature-material]").count(),0,"official creature encyclopedia must not show house GM link");
  assert.deepEqual(errors,[],"page JS errors");
  await context.close();console.log("PASS "+width+"px actual selects, local roster reload, rank, final/play, JSON, mode isolation"+(width===390?", stale-tab guard":""));
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
