"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),html=read("index.html");
const api=require("../assets/house-rules-p0-5r.js");
const expected=[["longsword","長劍","Longsword",1500,"鐵匠工具","M",3],["dagger","匕首","Dagger",200,"鐵匠工具","M",1],["rapier","刺劍","Rapier",2500,"鐵匠工具","M",2],["greatsword","巨劍","Greatsword",5000,"鐵匠工具","M",6],["quarterstaff","木杖","Quarterstaff",20,"木雕工具","M",4],["longbow","長弓","Longbow",5000,"木雕工具","R",2],["hand-crossbow","手弩","Hand Crossbow",7500,"木雕工具","R",3],["whip","鞭","Whip",200,"皮匠工具","M",3],["light-hammer","輕錘","Light Hammer",200,"鐵匠工具","M",2],["battleaxe","戰斧","Battleaxe",1000,"鐵匠工具","M",4],["flail","連枷","Flail",1000,"鐵匠工具","M",2],["glaive","長柄斧","Glaive",2000,"鐵匠工具","M",6],["greataxe","巨斧","Greataxe",3000,"鐵匠工具","M",7],["halberd","戟","Halberd",2000,"鐵匠工具","M",6],["lance","騎槍","Lance",1000,"鐵匠工具","M",6],["maul","巨錘","Maul",1000,"鐵匠工具","M",10],["shortsword","短劍","Shortsword",1000,"鐵匠工具","M",2],["heavy-crossbow","重弩","Heavy Crossbow",5000,"木雕工具","R",18],["blowgun","吹箭筒","Blowgun",1000,"木雕工具","R",1],["greatclub","巨棒","Greatclub",20,"木雕工具","M",10],["handaxe","手斧","Handaxe",500,"鐵匠工具","M",2],["javelin","標槍","Javelin",50,"鐵匠工具","M",2],["mace","釘頭錘","Mace",500,"鐵匠工具","M",4],["light-crossbow","輕弩","Light Crossbow",2500,"木雕工具","R",5],["shortbow","短弓","Shortbow",2500,"木雕工具","R",2],["morningstar","晨星","Morningstar",1500,"鐵匠工具","M",4],["pike","長槍","Pike",500,"鐵匠工具","M",18],["scimitar","彎刀","Scimitar",2500,"鐵匠工具","M",3],["trident","三叉戟","Trident",500,"鐵匠工具","M",4],["warhammer","戰錘","Warhammer",1500,"鐵匠工具","M",5],["war-pick","戰鎬","War Pick",500,"鐵匠工具","M",2]];
const rawId="srd52.raw-materials.weapon-plus-1";
for(const [slug,base,,cp,tool] of expected){
 const id="srd52.weapon-plus-1-"+slug,r=api.professionOfficialRecipes.find(x=>x.id===id),paid="srd52.paid-base.weapon-plus-1-"+slug;
 assert(r,"missing native recipe "+id);
 assert.equal(r.hours,80);assert.equal(r.rarity,"uncommon");assert.deepEqual(r.skills,["奧秘"]);assert.deepEqual(r.tools,[tool]);assert.deepEqual(r.ingredients,[{id:rawId,quantity:1},{id:paid,quantity:1}]);
 assert.equal(r.output.id,"weapon-plus-1-"+slug+"|srd52");assert.equal(r.output.kind,"magic");
 const mat=api.professionOfficialMaterials.find(x=>x.id===paid);assert.equal(mat.gpValue,cp/100);assert.equal(mat.name,base+"（普通基底，購買參考價 "+cp/100+" GP）");assert.match(mat.acquisition,/由主持人確認基底已在本次製作外全價購買或依普通物品規則另行製作並專供本配方/);assert.match(mat.acquisition,/不會自動扣金幣，也不轉換背包內武器/);assert.match(mat.acquisition,/不可重複登記同一件武器/);
 const rawMat=api.professionOfficialMaterials.find(x=>x.id===rawId);assert.equal(rawMat.gpValue,200);
 const gear={weapons:[base],gold:{gp:500},purchases:{["w:"+base]:1},professionMaterials24:{[rawId]:1,[paid]:1}};
 const args={ruleset:"2024",profile:null,selection:null,totalLevel:1,proficiencyBonus:2,gear,recipeId:id,skillProficiencies:["奧秘"],toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:80};
 assert.equal(api.planProfessionCraft({...args,gear:{...gear,professionMaterials24:{[rawId]:1}}}).reason,"materials-required");
 assert.equal(api.planProfessionCraft({...args,skillProficiencies:[]}).reason,"skill-required");
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
 assert.equal(api.planProfessionCraft({...args,completedHours:79}).reason,"time-confirmation-required");
 const acquiredGear={...gear,purchases:{}};const acquired=api.planProfessionCraft({...args,gear:acquiredGear});assert(acquired.ok,"separately manufactured/GM-confirmed base must not require a shop purchase");assert.deepEqual(acquired.gear.professionMaterials24,{});assert.deepEqual(acquired.gear.purchases,{});assert.deepEqual(acquired.gear.gold,gear.gold);
 const result=api.planProfessionCraft(args);assert(result.ok,JSON.stringify(result));
 assert.deepEqual(result.gear.professionMaterials24,{});assert.deepEqual(result.gear.gold,gear.gold);assert.deepEqual(result.gear.purchases,gear.purchases);assert.deepEqual(result.gear.weapons,gear.weapons);
 assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked");
}
const noop=()=>{},cx={window:{},document:{addEventListener:noop,getElementById:()=>null,createElement:()=>({}),head:{appendChild:noop}},setTimeout:noop};vm.createContext(cx);
for(const f of ["assets/data/magic-items-5r.js","assets/data/magic-items-5r-zh.js"])vm.runInContext(read(f),cx);
const original=JSON.stringify(cx.window.ZIZI_5R_MAGIC_ITEMS),originalZh=JSON.stringify(cx.window.ZIZI_5R_MAGIC_ITEMS_ZH);
for(const f of ["assets/data/magic-weapons-plus-one-srd52.js","assets/shop-market-5r.js","assets/magic-item-import-5r.js"])vm.runInContext(read(f),cx);
const items=cx.window.ZIZI_5R_MAGIC_ITEMS,imp=cx.window.MagicItemImport5R,market=cx.window.ShopMarket5R;
assert.equal(items.length,567);assert.equal(JSON.stringify(items.slice(0,435)),original);
const originalNames=Object.fromEntries(Object.keys(JSON.parse(originalZh)).map(k=>[k,cx.window.ZIZI_5R_MAGIC_ITEMS_ZH[k]]));assert.equal(JSON.stringify(originalNames),originalZh);
for(const [slug,base,en,cp,tool,type,lb] of expected){
 const id="weapon-plus-1-"+slug+"|srd52",item=items.find(x=>x.id===id);assert(item);assert.equal(item.source,"SRD52");assert.equal(item.page,253);assert.equal(item.type,type);assert.equal(item.attunement,false);assert.equal(item.bonusWeapon,"+1");assert.equal(item.baseEquipmentId,"w:"+base);
 assert.equal(market.quote(item).cp,40000+cp);
 const s={ruleset:"2024",cls:{n:"戰士"},gear:{weapons:[],magicItems:[]}};
 assert(imp.add(s,id).ok);assert.equal(imp.copyDetails(s,id,0).weightLb,lb);
 assert(imp.setCopyDetails(s,id,0,{weightLb:999,worn:true}).ok);
 assert.equal(imp.copyDetails(s,id,0).weightLb,lb);
 const resolve=n=>{assert.equal(n,base);return {w:[type==="M"?"軍用近戰":"軍用遠端",base,"1d8 揮砍","多用(1d10)"],atk:5,ab:3,prof:true,vers:"1d10+3 揮砍(雙手)",mastery:"削弱"}};
 const line=imp.configuredWeaponLines(s,resolve)[0];assert.equal(line.atk,6);assert.equal(line.dmg,"1d8+4 揮砍");assert.equal(line.vers,"1d10+4 揮砍(雙手)");assert.equal(line.bonus,1);assert.equal(s.gear.weapons.length,0);
 for(const mode of [{ruleset:"2014"},{ruleset:"2024",dlcId:"wow-2026"}]){
  assert.equal(imp.configuredWeaponLines({...s,...mode},resolve).length,0);
  assert.equal(imp.add({...s,...mode,gear:{magicItems:[]}},id).ok,false);
 }
 const loaded=JSON.parse(JSON.stringify(s));assert.equal(imp.configuredWeaponLines(loaded,resolve)[0].atk,6);
 assert(imp.setCopyDetails(s,id,0,{worn:false}).ok);assert.equal(imp.configuredWeaponLines(s,resolve).length,0);
}
console.log("PASS 31 SRD52 weapon recipes, source, separately paid base, immutable raw catalogue, inventory and weapon bonus, exact prices and isolation");
