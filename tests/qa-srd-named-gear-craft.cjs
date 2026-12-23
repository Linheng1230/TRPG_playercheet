"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),api=require("../assets/house-rules-p0-5r.js");
const cases=[
["dagger-of-venom","淬毒匕首","Dagger of Venom","rare",400,2000,"匕首","鐵匠工具",2,216,1,false],
["mace-of-smiting","打擊之錘","Mace of Smiting","rare",400,2000,"釘頭錘","鐵匠工具",5,229,1,false],
["staff-of-striking","強襲法杖","Staff of Striking","veryRare",1000,20000,"木杖","木雕工具",.2,246,3,true],
["staff-of-thunder-and-lightning","雷霆法杖","Staff of Thunder and Lightning","veryRare",1000,20000,"木杖","木雕工具",.2,247,2,true]];
const noop=()=>{},cx={window:{},document:{addEventListener:noop,getElementById:()=>null,createElement:()=>({}),head:{appendChild:noop}},setTimeout:noop};
vm.createContext(cx);const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");const prices=html.match(/const SHOP_WEAPON_PRICE=\{[^}]+\};/);assert(prices);vm.runInContext(prices[0],cx);for(const f of ["assets/data/magic-items-5r.js","assets/data/magic-items-5r-zh.js","assets/data/magic-weapons-plus-one-srd52.js","assets/shop-market-5r.js","assets/magic-item-import-5r.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),cx);
const imp=cx.window.MagicItemImport5R,market=cx.window.ShopMarket5R,items=cx.window.ZIZI_5R_MAGIC_ITEMS;
for(const [slug,name,english,rarity,hours,raw,base,tool,baseGp,page,bonus,attuned] of cases){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(r=>r.id===id),rawId="srd52.raw-materials."+slug,paid="srd52.paid-base."+slug;
 assert(r,"missing official named gear recipe "+id);assert.equal(r.name,name);assert.equal(r.english,english);assert.equal(r.rarity,rarity);assert.equal(r.hours,hours);assert.equal(r.output.id,slug+"|xdmg");assert.equal(r.output.quantity,1);assert.deepEqual(r.tools,[tool]);assert.deepEqual(r.skills,["奧秘"]);assert(r.sourceRef.endsWith("#page="+page));assert.deepEqual(r.ingredients,[{id:rawId,quantity:1},{id:paid,quantity:1}]);
 assert.equal(api.professionOfficialMaterials.find(m=>m.id===rawId).gpValue,raw);assert.equal(api.professionOfficialMaterials.find(m=>m.id===paid).gpValue,baseGp);
 const gear={weapons:[base],gold:{gp:500},purchases:{["w:"+base]:1},professionMaterials24:{[rawId]:1,[paid]:1}},args={ruleset:"2024",profile:null,selection:null,totalLevel:1,proficiencyBonus:2,gear,recipeId:id,skillProficiencies:["奧秘"],toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours,dmApproved:true};
 assert.equal(api.planProfessionCraft({...args,gear:{...gear,professionMaterials24:{[rawId]:1}}}).reason,"materials-required");
 assert.equal(api.planProfessionCraft({...args,skillProficiencies:[]}).reason,"skill-required");assert.equal(api.planProfessionCraft({...args,completedHours:hours-1}).reason,"time-confirmation-required");
 const done=api.planProfessionCraft(args);assert(done.ok,id);assert.deepEqual(done.gear.professionMaterials24,{});assert.deepEqual(done.gear.weapons,gear.weapons);assert.deepEqual(done.gear.gold,gear.gold);assert.deepEqual(done.gear.purchases,gear.purchases);assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked");
 const item=items.find(x=>x.id===slug+"|xdmg");assert.equal(Boolean(item.attunement),attuned);assert.equal(item.bonusWeapon,"+"+bonus);assert.equal(market.quote(item).cp,raw*200+Math.round(baseGp*100));
 const s={ruleset:"2024",cls:{n:"戰士"},gear:{weapons:[],magicItems:[]}};assert(imp.add(s,item.id).ok);assert(imp.setCopyDetails(s,item.id,0,{worn:true}).ok);
 const resolver=n=>{assert.equal(n,base);return {w:["簡易近戰",n,"1d6 鈍擊","多用(1d8)"],atk:5,ab:3,prof:true,vers:"1d8+3 鈍擊(雙手)",mastery:"推擊"}};
 if(attuned){assert.equal(imp.configuredWeaponLines(s,resolver).length,0);assert(imp.setAttuned(s,item.id,true).ok);}
 const lines=imp.configuredWeaponLines(s,resolver);assert.equal(lines.length,1,id);assert.equal(lines[0].atk,5+bonus,id);assert.equal(lines[0].dmg,"1d6+"+(3+bonus)+" 鈍擊",id);
 assert.match(lines[0].note,/特殊效果另依物品原規則/);
}
assert.equal(items.length,567);
console.log("PASS four native named magic gear recipes, full paid base and crafting gates, attunement and attack bonus");
