"use strict";
const assert=require("node:assert/strict"),api=require("../assets/house-rules-p0-5r.js");
const rows=require("./fixtures/expected-srd30-magic-craft.json");
assert.equal(rows.length,30);
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),noop=()=>{};
const cx={window:{},document:{addEventListener:noop,getElementById:()=>null,createElement:()=>({}),head:{appendChild:noop}},setTimeout:noop};
vm.createContext(cx);
for(const f of ["assets/data/magic-items-5r.js","assets/data/magic-items-5r-zh.js","assets/data/magic-weapons-plus-one-srd52.js","assets/shop-market-5r.js","assets/magic-item-import-5r.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),cx);
const items=cx.window.ZIZI_5R_MAGIC_ITEMS,zh=cx.window.ZIZI_5R_MAGIC_ITEMS_ZH,market=cx.window.ShopMarket5R;
assert.equal(items.length,567);

for(const [slug,name,english,rarity,hours,gp,sale,page,tool,spell,consumable,attunement] of rows){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);
 assert(r,"missing native SRD magic recipe "+id);
 const item=items.find(x=>x.id===slug+"|xdmg");assert(item,id);
 assert.equal(zh[item.id].nameZh,name,id);assert.equal(item.rarity,rarity,id);assert.equal(Boolean(item.attunement),attunement,id);
 assert.equal(market.quote(item).cp,sale*100,id);

 assert.equal(r.rarity,rarity==="very rare"?"veryRare":rarity,id);assert.equal(r.hours,hours,id);
 assert.equal(r.requiredPreparedSpell,spell||undefined,id);assert.equal(r.output.id,slug+"|xdmg",id);assert.equal(r.output.name,name,id);assert.equal(r.output.quantity,1,id);assert.equal(r.english,english,id);
 assert.deepEqual(r.skills,["奧秘"],id);assert.deepEqual(r.tools,[tool],id);assert(r.sourceRef.endsWith("#page="+page),id);
 const mid=r.ingredients[0].id,mat=api.professionOfficialMaterials.find(x=>x.id===mid);assert.equal(mat.gpValue,gp,id);
 const args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear:{professionMaterials24:{[mid]:1}},recipeId:id,skillProficiencies:["奧秘"],toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours,preparedSpellIds:spell?[spell]:[],preparedDaysConfirmed:true};
 assert.equal(api.planProfessionCraft({...args,skillProficiencies:[]}).reason,"skill-required",id);
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required",id);
 assert.equal(api.planProfessionCraft({...args,gear:{professionMaterials24:{}}}).reason,"materials-required",id);
 if(spell){assert.equal(api.planProfessionCraft({...args,preparedSpellIds:[]}).reason,"prepared-spell-required",id);assert.equal(api.planProfessionCraft({...args,preparedDaysConfirmed:false}).reason,"prepared-days-confirmation-required",id);}
 const start=api.updateProfessionWork(args,"start");assert(start,id);
 if(spell)assert.equal(api.updateProfessionWork({...args,gear:start,loggedHours:hours,preparedDaysConfirmed:false},"hours"),null,id);
 const work=api.updateProfessionWork({...args,gear:start,loggedHours:hours},"hours");assert(work,id);
 const done=api.finishProfessionWork({...args,gear:work});assert(done.ok,id+" "+done.reason);assert.equal(done.outputId,slug+"|xdmg",id);assert.deepEqual(done.gear.professionMaterials24,{},id);
 assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked",id);
 assert.equal(api.professionOfficialReferenceRecipes.filter(x=>x.id===id).length,1,id);
 assert.equal(consumable,false,id);if(slug==="figurine-of-wondrous-power-golden-lions")assert.match(r.effect,/一對/);if(slug==="figurine-of-wondrous-power-ivory-goats")assert.match(r.effect,/一組三/);
}
console.log("PASS 30 source-bound SRD magic crafting entries, native IDs, raw costs, daily spells, no spell where not cast, atomic work and mode isolation");
