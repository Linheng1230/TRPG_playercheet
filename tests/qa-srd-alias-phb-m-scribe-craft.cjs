"use strict";
const assert=require("node:assert/strict"),api=require("../assets/house-rules-p0-5r.js"),M=require("../assets/spell-material-5r.js");
require("../assets/data/spells-phb-2024.js");
const rows=[["tashas-hideous-laughter",1,140,"一塊果餡塔與一根羽毛","Hideous Laughter"],["tensers-floating-disk",1,133,"一滴汞","Floating Disk"],["melfs-acid-arrow",2,107,"大黃葉粉末","Acid Arrow"],["nystuls-magic-aura",2,111,"一小片方形絲綢","Arcanist’s Magic Aura"],["leomunds-tiny-hut",3,169,"一顆水晶珠","Tiny Hut"],["evards-black-tentacles",4,113,"一條觸手","Black Tentacles"],["mordenkainens-faithful-hound",4,129,"一個銀哨","Faithful Hound"],["mordenkainens-private-sanctum",4,156,"一張薄鉛片","Private Sanctum"],["otilukes-resilient-sphere",4,158,"一顆玻璃球","Resilient Sphere"],["bigbys-hand",5,110,"一個蛋殼與一隻手套","Arcane Hand"],["rarys-telepathic-bond",5,168,"兩顆蛋","Telepathic Bond"],["otilukes-freezing-sphere",6,134,"一顆微型水晶球","Freezing Sphere"],["antipathy-sympathy",8,109,"醋與蜂蜜的混合物","Antipathy/Sympathy"],["dragons-breath",2,"https://www.dndbeyond.com/spells/2619150-dragons-breath","一根辣椒","Dragon's Breath"]];
const terms=[[8,15,"common"],[8,25,"common"],[24,100,"uncommon"],[40,150,"uncommon"],[80,1000,"rare"],[200,1500,"rare"],[320,10000,"veryRare"],[400,12500,"veryRare"],[480,15000,"veryRare"],[960,50000,"legendary"]];
rows.push(...[["friends",0,"https://www.dndbeyond.com/spells/2618924-friends","化妝品",null],["thorn-whip",0,"https://www.dndbeyond.com/spells/2619176-thorn-whip","帶刺植物莖",null],["word-of-radiance",0,"https://www.dndbeyond.com/spells?filter-class=0&filter-level=0&filter-search=&page=4","太陽圖案標誌",null],["armor-of-agathys",1,"https://www.dndbeyond.com/spells/2618870-armor-of-agathys","藍色玻璃碎片",null],["witch-bolt",1,"https://www.dndbeyond.com/spells?filter-class=3&filter-class=8&filter-level=1&filter-search=&page=6","遭雷擊的樹枝",null],["cloud-of-daggers",2,"https://www.dndbeyond.com/spells/2618974-cloud-of-daggers","玻璃碎片",null],["feign-death",3,"https://www.dndbeyond.com/spells/2618873-feign-death","墓地泥土",null],["hunger-of-hadar",3,"https://www.dndbeyond.com/spells/2619162-hunger-of-hadar","醃漬觸手",null],["jailarzs-storm-of-radiance",5,"https://www.dndbeyond.com/spells/2618836-jallarzis-storm-of-radiance","磷粉",null],["yolandes-regal-presence",5,"https://www.dndbeyond.com/spells/2618842-yolandes-regal-presence","微型皇冠",null]]);
assert.equal(rows.length,24);
for(const [slug,rank,page,label,sourceName] of rows){
 const prefix=typeof page==="number"?"srd52":"phb24";
 const matching=api.professionOfficialRecipes.filter(x=>x.output?.scribe?.spellId===slug);
 assert.equal(matching.length,1,"missing or duplicate source-verified spell: "+slug);
 const r=matching[0],[hours,fee,rarity]=terms[rank],tuple=SPELLS_2024_TUPLES.find(x=>x[0]===slug);
 assert.equal(r.id,prefix+".scribe."+slug);assert.equal(r.output.scribe.rank,rank);assert.equal(r.output.scribe.spell,tuple[3]);assert.equal(r.scribeSuppliedMaterials,label);assert.equal(r.hours,hours);assert.equal(r.rarity,rarity);
 assert.equal(M.requirement(tuple).kind,"focus");assert.equal(M.requirement(tuple).consumed,false);
 if(typeof page==="number"){assert.match(r.sourceLabel,/SRD 5.2.1/);assert(r.effect.includes("SRD p."+page));}else{assert.equal(r.sourceRef,page);assert.match(r.sourceLabel,/PHB 2024/);}
 const m=api.professionOfficialMaterials.find(x=>x.id===r.ingredients[0].id);assert.equal(m.gpValue,fee);assert.equal(r.ingredients.length,1);
 const args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear:{professionMaterials24:{[m.id]:1},materials:{"qa-reusable":{100:1}},purchases:{"qa-ordinary":1}},recipeId:r.id,skillProficiencies:["奧秘"],toolProficiencies:[],heldTools:[],preparedSpellIds:[slug],preparedDaysConfirmed:true,scribeStats:{spellId:slug,casterLevel:20,dc:19,attack:11},timeConfirmed:true,completedHours:hours};
 const start=api.updateProfessionWork(args,"start");assert(start,slug);
 const work=api.updateProfessionWork({...args,gear:start,loggedHours:hours},"hours");assert(work,slug);
 const before=JSON.stringify(work);assert.equal(api.finishProfessionWork({...args,gear:work}).reason,"scribe-material-confirmation-required");assert.equal(JSON.stringify(work),before);
 assert.equal(api.finishProfessionWork({...args,gear:work,scribeMaterialConfirmed:true,preparedSpellIds:[]}).reason,"prepared-spell-required");
 const done=api.finishProfessionWork({...args,gear:JSON.parse(before),scribeMaterialConfirmed:true});assert(done.ok,slug);assert.deepEqual(done.gear.professionMaterials24,{});assert.deepEqual(done.gear.materials,work.materials);assert.deepEqual(done.gear.purchases,work.purchases);assert.equal(done.output.scribe.spellId,slug);
}
console.log("PASS 24 exact alias and PHB source material scrolls, actual confirmation, no extra deduction, native stable identity");
