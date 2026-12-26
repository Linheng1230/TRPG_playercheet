"use strict";
const assert=require("node:assert/strict"),api=require("../assets/house-rules-p0-5r.js"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,".."),cx={window:{},document:{addEventListener(){},getElementById(){return null},createElement(){return {}},head:{appendChild(){}}}};vm.createContext(cx);
vm.runInContext(fs.readFileSync(path.join(root,"assets/shop-market-5r.js"),"utf8"),cx);
const catalog=cx.window.ShopMarket5R.extraGear();
for(const f of ["assets/data/canonical-5r-zh-names.js","assets/data/name-migrations-5r.js"])vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),cx);
const poisonTool=cx.ZIZI_5R_CANONICAL_NAMES.items["Poisoner\'s Kit"].zh;assert.equal(poisonTool,"毒藥工具");assert.equal(cx.ZIZI_5R_PROJECT_NAME("tools",poisonTool),poisonTool);assert.deepEqual(api.professionOfficialRecipes.find(x=>x.id==="srd52.basic-poison").tools,[poisonTool]);
for(const [slug,name,price,tool,hours,raw] of [
 ["alchemists-fire","鍊金火",50,"鍊金工具",40,25],
 ["acid","酸液（瓶）",25,"鍊金工具",24,12],
 ["basic-poison","普通毒藥",100,"毒藥工具",80,50]
]){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);assert(r,id);
 assert.deepEqual(r.tools,[tool]);assert.equal(r.hours,hours);assert.equal(r.rarity,"common");assert.equal(r.output.kind,"equipment");assert.equal(r.output.id,"mkt:"+name);assert.equal(r.output.quantity,1);assert.equal(r.skills?.length||0,0);assert.deepEqual(api.professionPreparedSpellIds(r),[]);
 const market=catalog.find(x=>x.id===r.output.id);assert(market,id);assert.equal(market.cp,price*100);
 const m=api.professionOfficialMaterials.find(x=>x.id===r.ingredients[0].id);assert.equal(m.gpValue,raw);assert.equal(raw,Math.floor(price/2));assert.equal(hours,8*Math.ceil(price/10));assert.equal(api.professionOfficialReferenceRecipes.filter(x=>x.id===id).length,1);
 const args={ruleset:"2024",profile:null,totalLevel:1,proficiencyBonus:2,gear:{professionMaterials24:{[m.id]:1}},recipeId:id,skillProficiencies:[],toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours};
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");assert.equal(api.planProfessionCraft({...args,toolProficiencies:[]}).reason,"tool-required");
 assert.equal(api.planProfessionCraft({...args,gear:{professionMaterials24:{}}}).reason,"materials-required");assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked");
 const start=api.updateProfessionWork(args,"start");assert(start);const w=api.updateProfessionWork({...args,gear:start,loggedHours:hours},"hours");assert(w);
 const done=api.finishProfessionWork({...args,gear:JSON.parse(JSON.stringify(w))});assert(done.ok);assert.equal(done.outputId,r.output.id);assert.deepEqual(done.gear.professionMaterials24,{});assert.deepEqual(done.gear.professionHistory24,[{recipeId:id,hours,quantity:1}]);
}
assert.equal(api.professionOfficialGearRecipes.length,0);
const referenceOnly=api.professionOfficialReferenceRecipes.filter(x=>x.referenceOnly&&/^srd52\.spell-scroll-[0-9]$/.test(x.id));assert.equal(referenceOnly.length,10);assert(referenceOnly.every(x=>x.id.startsWith("srd52.spell-scroll-")));
console.log("PASS exact three ordinary output IDs and material/time formulas, no Arcana gate, atomic work, mode isolation, no duplicate reference");
