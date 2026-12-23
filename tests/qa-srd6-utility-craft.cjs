"use strict";
const assert=require("node:assert/strict"),api=require("../assets/house-rules-p0-5r.js"),rows=require("./fixtures/expected-srd6-utility-craft.json");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),noop=()=>{},root=path.resolve(__dirname,"..");
const cx={window:{},document:{addEventListener:noop,getElementById:()=>null,createElement:()=>({}),head:{appendChild:noop}},setTimeout:noop};
vm.createContext(cx);
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");for(const key of ["SHOP_WEAPON_PRICE","ARMORS","SHIELD","SHOP_GEAR","SHOP_TOOLS"]){const m=html.match(new RegExp("const "+key+"=([\\s\\S]*?);"));assert(m,key);vm.runInContext("const "+key+"="+m[1]+";",cx)}
for(const f of ["assets/data/magic-items-5r.js","assets/data/magic-items-5r-zh.js","assets/data/magic-weapons-plus-one-srd52.js","assets/tool-reference-5r.js","assets/shop-market-5r.js","assets/magic-item-import-5r.js"])vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),cx);
const dialogExpression=html.split("\n").find(line=>line.includes("else if(b.dataset.hpcAdd||b.dataset.hpcRemove)")).split("const msg=")[1].split(";if(staleGuard()")[0];
const paidDialog=new Function("m","return "+dialogExpression);
assert.equal(rows.length,6);
for(const [slug,name,english,rarity,hours,rawGp,category,tool,page,baseGp,baseName,attunement] of rows){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);assert(r,"Missing craft-only "+id);
 assert.deepEqual(api.professionPreparedSpellIds(r),[],id);assert.equal(r.hours,hours,id);assert.equal(r.rarity,rarity,id);assert.deepEqual(r.tools,[tool],id);
 assert.deepEqual(r.skills,["奧秘"],id);assert.equal(r.category,category,id);assert.equal(r.name,name,id);assert.equal(r.english,english,id);assert(r.sourceRef.endsWith("#page="+page),id);
 assert.equal(r.output.id,slug+"|xdmg",id);assert.equal(r.output.quantity,1,id);
 const item=cx.window.ZIZI_5R_MAGIC_ITEMS.find(x=>x.id===r.output.id);assert(item,id);assert.equal(item.charges,null,id);assert.equal(Boolean(item.attunement),attunement,id);
 assert.equal(cx.window.ShopMarket5R.quote(item).cp,(rawGp*2+(baseGp??0))*100,id);
 const raw=api.professionOfficialMaterials.find(m=>m.id===r.ingredients[0].id);assert.equal(raw.gpValue,rawGp,id);
 const base=baseGp===null?null:api.professionOfficialMaterials.find(m=>m.id===r.ingredients[1].id);assert.equal(r.ingredients.length,base?2:1,id);
 if(base){assert.equal(base.gpValue,baseGp,id);assert.match(base.name,new RegExp(baseName));assert.match(paidDialog(base),baseName==="號角"?/基底樂器另行全價購得.*非背包內樂器/:/基底武器另行全價購得.*非背包內武器/);}
 const variant=slug.startsWith("horn-of-valhalla-"),material=Object.fromEntries(r.ingredients.map(x=>[x.id,1])),args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear:{professionMaterials24:material},recipeId:id,skillProficiencies:["奧秘"],toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours,preparedSpellIds:[],preparedDaysConfirmed:false,gmVariant:variant?r.output.id:undefined};
 if(variant){
  assert.equal(r.requiresGMVariant,true,id);
  assert.equal(api.planProfessionCraft({...args,gmVariant:undefined}).reason,"gm-variant-required",id);
  assert.equal(api.planProfessionCraft({...args,gmVariant:true}).reason,"gm-variant-required",id);
  assert.equal(api.planProfessionCraft({...args,gmVariant:slug==="horn-of-valhalla-silver"?"horn-of-valhalla-iron|xdmg":"horn-of-valhalla-silver|xdmg"}).reason,"gm-variant-required",id);
  assert.equal(api.updateProfessionWork({...args,gmVariant:undefined},"start"),null,id);
 }
 if(base)assert.equal(api.planProfessionCraft({...args,gear:{professionMaterials24:{[raw.id]:1}}}).reason,"materials-required",id);
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required",id);
 const start=api.updateProfessionWork(args,"start");assert(start,id);
 const work=api.updateProfessionWork({...args,gear:start,loggedHours:hours},"hours");assert(work,id);
 if(variant){
  assert.equal(api.updateProfessionWork({...args,gear:start,loggedHours:hours,gmVariant:undefined},"hours"),null,id);
  assert.equal(api.finishProfessionWork({...args,gear:JSON.parse(JSON.stringify(work)),gmVariant:undefined}).reason,"gm-variant-required",id);
  assert.deepEqual(work.professionMaterials24,material,id);
 }
 const done=api.finishProfessionWork({...args,gear:JSON.parse(JSON.stringify(work))});assert(done.ok,id);assert.equal(done.outputId,r.output.id,id);assert.deepEqual(done.gear.professionMaterials24,{},id);
 assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked",id);
 assert.equal(api.professionOfficialReferenceRecipes.filter(x=>x.id===id).length,1,id);
}
const fortress=api.professionOfficialRecipes.find(x=>x.id==="srd52.daern-s-instant-fortress");assert.match(fortress.effect,/SRD.*Instant Fortress/);assert.match(fortress.effect,/Daern/);
for(const slug of ["apparatus-of-kwalish","horn-of-blasting","ring-of-shooting-stars","staff-of-the-magi"])assert(!api.professionOfficialRecipes.some(x=>x.id==="srd52."+slug),slug+" must remain held");
console.log("PASS 6 exact craft-only utilities, separate paid instruments and weapon, no activation/charges, atomic crafting and mode isolation");
