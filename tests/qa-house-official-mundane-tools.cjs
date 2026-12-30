"use strict";
const assert=require("node:assert/strict");
const h=require("../assets/house-rules-p0-5r.js");
// Wizards of the Coast, SRD 5.2.1 (CC BY 4.0), pp. 91-94, 103.
// https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=93
// Independent transcription of item/tool relationships, not source prose.
// Barding uses the corresponding ordinary armor tool as a GM-confirmed inference.
// SRD pp. 94, 96, 103: one existing game inventory bundle.
const sling=h.professionRecipes.find(r=>r.id==="srd52.sling-bullets");
assert(sling,"SRD listed sling-bullets recipe is missing");
assert.equal(sling.output.id,"g:投石索彈丸（20 顆）");
assert.equal(sling.output.quantity,1,"one existing 20-unit inventory bundle");
assert.equal(sling.hours,8);
assert.equal(sling.ingredients.length,1);
const slingRaw=h.professionMaterials.find(m=>m.id===sling.ingredients[0].id);
assert.equal(slingRaw.gpValue,.02,"half of 4 CP, no ambiguous denomination rounding");
assert.equal(sling.ingredients[0].quantity,1);
const slingPlan=h.planProfessionCraft({ruleset:"2024",gear:{professionMaterials24:{[slingRaw.id]:1}},recipeId:sling.id,toolProficiencies:sling.tools,heldTools:sling.tools,timeConfirmed:true,completedHours:8});
assert.equal(slingPlan.ok,true);
assert.equal(slingPlan.outputId,sling.output.id);
assert.equal(slingPlan.quantity,1);
assert.deepEqual(slingPlan.gear.professionMaterials24,{});

const refs=[
 ["Alchemist's Supplies",93,"\u934a\u91d1\u5de5\u5177","acid alchemists-fire component-pouch paper perfume"],
 ["Brewer's Supplies",93,"\u91c0\u9152\u5de5\u5177","antitoxin"],
 ["Calligrapher's Supplies",93,"\u66f8\u6cd5\u5de5\u5177","ink"],
 ["Carpenter's Tools",93,"\u6728\u5320\u5de5\u5177","greatclub quarterstaff barrel chest ladder pole portable-ram"],
 ["Cartographer's Tools",93,"\u88fd\u5716\u5de5\u5177","map"],
 ["Cobbler's Tools",93,"\u4fee\u978b\u5de5\u5177","climbers-kit"],
 ["Cook's Utensils",93,"\u708a\u5177","rations"],
 ["Glassblower's Tools",93,"\u73bb\u7483\u5de5\u5177","glass-bottle magnifying-glass spyglass vial"],
 ["Jeweler's Tools",93,"\u73e0\u5bf6\u5de5\u5177","arcane-focus-crystal arcane-focus-orb arcane-focus-rod arcane-focus-staff arcane-focus-wand holy-symbol-amulet holy-symbol-emblem holy-symbol-reliquary"],
 ["Leatherworker's Tools",93,"\u76ae\u5320\u5de5\u5177","whip hide-armor leather-armor studded-leather-armor backpack crossbow-bolt-case map-scroll-case parchment pouch quiver waterskin"],
 ["Mason's Tools",93,"\u77f3\u5320\u5de5\u5177","block-and-tackle"],
 ["Painter's Supplies",93,"\u7e6a\u756b\u5de5\u5177","druidic-focus-mistletoe druidic-focus-yew-wand druidic-focus-staff holy-symbol-amulet holy-symbol-emblem holy-symbol-reliquary"],
 ["Potter's Tools",93,"\u9676\u5320\u5de5\u5177","jug lamp"],
 ["Smith's Tools",94,"\u9435\u5320\u5de5\u5177","dagger light-hammer battleaxe flail glaive greataxe greatsword halberd lance maul shortsword handaxe javelin mace longsword morningstar pike rapier scimitar trident warhammer war-pick chain-shirt scale-mail breastplate half-plate ring-mail chain-mail splint-armor plate-armor ball-bearings bucket caltrops chain crowbar grappling-hook iron-pot iron-spikes sling-bullets"],
 ["Tinker's Tools",94,"\u4fee\u88dc\u5de5\u5177","bell bullseye-lantern flask hooded-lantern hunting-trap lock manacles mirror shovel signal-whistle tinderbox"],
 ["Weaver's Tools",94,"\u7e54\u5e03\u5de5\u5177","padded-armor basket bedroll blanket fine-clothes net robe rope string tent travelers-clothes"],
 ["Woodcarver's Tools",94,"\u6728\u96d5\u5de5\u5177","greatclub quarterstaff heavy-crossbow longbow blowgun light-crossbow shortbow hand-crossbow arcane-focus-crystal arcane-focus-orb arcane-focus-rod arcane-focus-staff arcane-focus-wand druidic-focus-mistletoe druidic-focus-yew-wand druidic-focus-staff ink-pen"],
 ["Disguise Kit",94,"\u6613\u5bb9\u5de5\u5177","costume"],
 ["Herbalism Kit",94,"\u8349\u85e5\u5de5\u5177","antitoxin healers-kit"],
 ["Poisoner's Kit",94,"\u6bd2\u85e5\u5de5\u5177","basic-poison"]
];
const direct=new Map();
for(const [english,page,tool,ids] of refs)for(const slug of ids.split(" ")){
 const entry=direct.get(slug)||new Set();entry.add(tool);direct.set(slug,entry);
}
assert.equal(direct.size,117);
const barding="padded-armor leather-armor studded-leather-armor hide-armor chain-shirt scale-mail breastplate half-plate ring-mail chain-mail splint-armor plate-armor".split(" ");
const expected=new Map(direct);
for(const slug of barding)expected.set("barding-"+slug,direct.get(slug));
const normalized=t=>t==="\u73bb\u7483\u5de5\u5de5\u5177"?"\u73bb\u7483\u5de5\u5177":t;
const rs=h.professionRecipes.filter(r=>r.mode==="official"&&r.output.kind!=="magic");
assert.equal(rs.length,expected.size);
let pairs=0,plans=0;
for(const r of rs){
 const slug=r.id.replace(/^srd52\./,""),tools=expected.get(slug);
 assert(tools,r.id+" needs source evidence");
 assert.deepEqual([...new Set(r.tools.map(normalized))].sort(),[...tools].sort(),r.id+" exact SRD alternative tool list");
 if(slug.startsWith("barding-"))assert(r.output.notes.includes("GM"),r.id+" GM-confirmed tool/fit");
 const gear={professionMaterials24:Object.fromEntries(r.ingredients.map(i=>[i.id,i.quantity]))},before=JSON.stringify(gear);
 for(const t of r.tools){
  const args={ruleset:"2024",profile:null,gear,recipeId:r.id,toolProficiencies:[t],heldTools:[t],timeConfirmed:true,completedHours:r.hours};
  const result=h.planProfessionCraft(args);
  assert.equal(result.ok,true,r.id+" qualified same-tool craft "+t);
  assert.equal(h.planProfessionCraft({...args,toolProficiencies:[]}).reason,"tool-required",r.id+" possession not proficiency");
  assert.equal(h.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required",r.id+" proficiency not possession");
  assert.equal(JSON.stringify(gear),before,r.id+" no input mutation");
  if(r.tools.length>1){
   const other=r.tools.find(x=>x!==t);
   assert.equal(h.planProfessionCraft({...args,heldTools:[other]}).reason,"tool-required",r.id+" not interchangeable different tools");
  }
  pairs++;plans++;
 }
}
console.log("PASS",JSON.stringify({directSRDTools:direct.size,bardingGMInference:barding.length,recipes:rs.length,qualifyingToolPlans:plans,negativeMissingToolChecks:pairs*2}));
