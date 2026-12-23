"use strict";
const assert=require("node:assert/strict"),api=require("../assets/house-rules-p0-5r.js"),rows=require("./fixtures/expected-srd20-multispell-craft.json");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),noop=()=>{};
const cx={window:{},document:{addEventListener:noop,getElementById:()=>null,createElement:()=>({}),head:{appendChild:noop}},setTimeout:noop};
vm.createContext(cx);
for(const f of ["assets/data/magic-items-5r.js","assets/data/magic-items-5r-zh.js","assets/data/magic-weapons-plus-one-srd52.js","assets/shop-market-5r.js","assets/magic-item-import-5r.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),cx);
assert.equal(rows.length,20);
for(const [slug,name,english,rarity,hours,rawGp,category,tool,page,spells,baseGp,charges,attunement] of rows){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);
 assert(r,"Missing multi-spell recipe "+id);
 assert.deepEqual(r.requiredPreparedSpells,spells,id);assert.equal(r.requiredPreparedSpell,undefined,id);
 assert.equal(r.hours,hours,id);assert.equal(r.rarity,rarity,id);assert.deepEqual(r.tools,[tool],id);
 assert.equal(r.name,name,id);assert.equal(r.english,english,id);assert.equal(r.category,category,id);assert.deepEqual(r.skills,["奧秘"],id);
 assert(r.sourceRef.endsWith("#page="+page),id);
 assert.equal(r.output.id,slug+"|xdmg",id);assert.equal(r.output.quantity,1,id);
 const item=cx.window.ZIZI_5R_MAGIC_ITEMS.find(x=>x.id===r.output.id);assert(item,id);
 assert.equal(item.charges,charges,id);assert.equal(Boolean(item.attunement),attunement,id);
 const raw=api.professionOfficialMaterials.find(m=>m.id===r.ingredients[0].id);assert.equal(raw.gpValue,rawGp,id);
 const base=baseGp==null?null:api.professionOfficialMaterials.find(m=>m.id===r.ingredients[1].id);
 assert.equal(r.ingredients.length,base?2:1,id);if(base)assert.equal(base.gpValue,baseGp,id);
 const material=Object.fromEntries(r.ingredients.map(x=>[x.id,1])), args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear:{professionMaterials24:material},recipeId:id,skillProficiencies:["奧秘"],toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours,preparedSpellIds:spells,preparedDaysConfirmed:true};
 assert.equal(api.planProfessionCraft({...args,preparedSpellIds:spells.slice(1)}).reason,"prepared-spell-required",id);
 assert.equal(api.planProfessionCraft({...args,preparedSpellIds:[spells[0],spells[0]]}).reason,"prepared-spell-required",id);
 assert.equal(api.planProfessionCraft({...args,preparedDaysConfirmed:false}).reason,"prepared-days-confirmation-required",id);
 assert.equal(api.updateProfessionWork({...args,preparedSpellIds:spells.slice(1)},"start"),null,id);
 if(base)assert.equal(api.planProfessionCraft({...args,gear:{professionMaterials24:{[raw.id]:1}}}).reason,"materials-required",id);
 const start=api.updateProfessionWork(args,"start");assert(start,id);
 const first=api.updateProfessionWork({...args,gear:start,loggedHours:8},"hours");assert(first,id);
 const reloaded=JSON.parse(JSON.stringify(first));assert.equal(reloaded.professionWork24[id],8,id);
 assert.equal(api.updateProfessionWork({...args,gear:reloaded,loggedHours:hours-8,preparedSpellIds:spells.slice(0,-1)},"hours"),null,id);
 assert.equal(api.updateProfessionWork({...args,gear:reloaded,loggedHours:hours-8,preparedDaysConfirmed:false},"hours"),null,id);
 const work=api.updateProfessionWork({...args,gear:reloaded,loggedHours:hours-8},"hours");assert(work,id);
 assert.equal(api.finishProfessionWork({...args,gear:work,preparedSpellIds:spells.slice(1)}).reason,"prepared-spell-required",id);
 assert.equal(api.finishProfessionWork({...args,gear:work,preparedDaysConfirmed:false}).reason,"prepared-days-confirmation-required",id);
 const done=api.finishProfessionWork({...args,gear:work});assert(done.ok,id+":"+done.reason);assert.equal(done.outputId,r.output.id,id);assert.deepEqual(done.gear.professionMaterials24,{},id);
 assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked",id);
 const reference=api.professionOfficialReferenceRecipes.filter(x=>x.id===id);assert.equal(reference.length,1,id);
}
// Evaluate the actual production paid-base dialog expression for all seven staff IDs.
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const dialogExpression=html.split("\n").find(line=>line.includes("else if(b.dataset.hpcAdd||b.dataset.hpcRemove)")).split("const msg=")[1].split(";if(staleGuard()")[0];
const paidDialog=new Function("m","return "+dialogExpression);
const staffRows=rows.filter(x=>x[10]!==null);assert.equal(staffRows.length,7);
for(const [slug] of staffRows){
 const paid=api.professionOfficialMaterials.find(m=>m.id==="srd52.paid-base."+slug);
 assert.match(paidDialog(paid),/基底武器另行全價購得並專供此配方（非背包內武器，不重複登記或扣款）/,slug);
}
assert.match(paidDialog(api.professionOfficialMaterials.find(m=>m.id==="srd52.raw-materials.staff-of-charming")),/核可原料來源與價值/);
console.log("PASS 20 multi-spell native crafting rows, no partial daily spell sets, save/reload, paid staff base and atomic finish");
