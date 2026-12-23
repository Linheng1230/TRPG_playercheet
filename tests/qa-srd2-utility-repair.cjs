"use strict";
const assert=require("node:assert/strict"),api=require("../assets/house-rules-p0-5r.js");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),noop=()=>{},root=path.resolve(__dirname,"..");
const cx={window:{},document:{addEventListener:noop,getElementById:()=>null,createElement:()=>({}),head:{appendChild:noop}},setTimeout:noop};
vm.createContext(cx);
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");for(const key of ["SHOP_WEAPON_PRICE","ARMORS","SHIELD","SHOP_GEAR","SHOP_TOOLS"]){const m=html.match(new RegExp("const "+key+"=([\\s\\S]*?);"));assert(m,key);vm.runInContext("const "+key+"="+m[1]+";",cx)}
for(const f of ["assets/data/magic-items-5r.js","assets/data/magic-items-5r-zh.js","assets/data/magic-weapons-plus-one-srd52.js","assets/tool-reference-5r.js","assets/shop-market-5r.js","assets/magic-item-import-5r.js"])vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),cx);
const imp=cx.window.MagicItemImport5R,app="apparatus-of-kwalish|xdmg",horn="horn-of-blasting|xdmg",bag="bag-of-holding|xdmg";
const s={ruleset:"2024",cls:{n:"戰士"},gear:{magicItems:[]}};
assert(imp.add(s,app).ok);assert(imp.add(s,bag).ok);
assert.equal(imp.copyDetails(s,app,0).weightLb,500,"official weight fixed before user input");
assert.equal(imp.copyDetails(s,app,0).fixedWeight,true);
assert.equal(imp.weightSummary(s).knownLb,505);
assert(imp.setCopyDetails(s,app,0,{weightLb:"1",notes:"地面"}).ok);
assert.equal(imp.copyDetails(s,app,0).weightLb,500,"cannot override official weight");
assert.equal(imp.setCopyDetails(s,app,0,{weightLb:"1",bagIndex:0,volumeFt3:1}).ok,false,"no automatic bag placement");
s.gear.magicItemDetails[app][0].bagIndex=0;s.gear.magicItemDetails[app][0].volumeFt3=1;
assert.equal(imp.bagSummary(s).bags[0].invalid,true,"legacy bag placement cannot exclude apparatus weight");
assert.equal(imp.carriedSummary(s).excludedLb,0);
const reload=JSON.parse(JSON.stringify(s));
assert.equal(imp.copyDetails(reload,app,0).weightLb,500);
assert(imp.setCopyDetails(reload,app,0,{bagIndex:null}).ok,"legacy placement can clear");
assert.equal(imp.carriedSummary(reload).excludedLb,0);
// First copy has no placement, second carries a stale orphan. Rendered editor must
// always expose one empty selector; changing copy in the UI does not rebuild it.
const multi={ruleset:"2024",cls:{n:"戰士"},gear:{magicItems:[{id:app,qty:2}],magicItemDetails:{[app]:[{}, {bagIndex:7,volumeFt3:1}]} }};
assert.equal(imp.copyDetails(multi,app,0).bagIndex,null);
assert.equal(imp.copyDetails(multi,app,1).bagIndex,7);assert.equal(imp.bagSummary(multi).orphanQty,1);
const multiHTML=imp.render(multi,"weapon"),select=multiHTML.match(/<select data-inv-field="bagIndex">([\s\S]*?)<\/select>/);
assert(select,"fixed empty selector available when first copy clean/no bags");
assert.equal(select[1],'<option value="">不放入</option>');
const legacySnapshot=JSON.stringify(multi.gear);
let writes=0,persisted;
assert.equal(imp.commitArmorCopy(multi,app,1,{bagIndex:""},()=>{writes++;return true},()=>true).ok,false);
assert.equal(writes,0);assert.equal(JSON.stringify(multi.gear),legacySnapshot);
assert.equal(imp.commitArmorCopy(multi,app,1,{bagIndex:""},()=>{writes++;return false},()=>false).ok,false);
assert.equal(writes,1);assert.equal(JSON.stringify(multi.gear),legacySnapshot);
assert(imp.commitArmorCopy(multi,app,1,{bagIndex:""},()=>{writes++;persisted=JSON.stringify(multi.gear);return true},()=>false).ok,"explicit save must commit before success");
assert.equal(writes,2);assert.equal(JSON.parse(persisted).magicItemDetails[app][1].bagIndex,null);assert.equal(imp.copyDetails(multi,app,1).bagIndex,null);assert.equal(imp.bagSummary(multi).orphanQty,0);assert.equal(imp.weightSummary(multi).knownLb,1000);
const en=cx.window.ZIZI_5R_MAGIC_ITEMS.find(x=>x.id===horn),zh=cx.window.ZIZI_5R_MAGIC_ITEMS_ZH[horn];
assert.equal(en.baseItem,"horn|xphb");assert.match(en.sections[0].t,/20 percent chance/);
for(const rule of [zh.sectionsZh[0].t,zh.bodyZh]){
 assert.match(rule,/未穿戴或攜帶/);assert.match(rule,/10d8.*雷鳴傷害/);assert.match(rule,/20%/);assert.match(rule,/10d6.*力場傷害/);assert.doesNotMatch(rule,/火焰傷害|劣勢|命令語|5d6/);
}
assert.equal(zh.sectionsZh[0].t,zh.bodyZh);
for(const [slug,id,rare,hours,cost,page,base] of [["apparatus-of-kwalish",app,"legendary",2000,100000,210,null],["horn-of-blasting",horn,"rare",400,2000,226,3]]){
 const r=api.professionOfficialRecipes.find(x=>x.id==="srd52."+slug);assert(r,slug);
 assert.equal(r.output.id,id);assert.equal(r.output.quantity,1);assert.equal(r.rarity,rare);assert.equal(r.hours,hours);assert.deepEqual(r.tools,["修補工具"]);assert.deepEqual(r.skills,["奧秘"]);assert.deepEqual(api.professionPreparedSpellIds(r),[]);assert(r.sourceRef.endsWith("#page="+page));
 const raw=api.professionOfficialMaterials.find(m=>m.id===r.ingredients[0].id);assert.equal(raw.gpValue,cost);
 assert.equal(r.ingredients.length,base===null?1:2);if(base!==null){const paid=api.professionOfficialMaterials.find(m=>m.id===r.ingredients[1].id);assert.equal(paid.gpValue,base);const dialogExpression=html.split("\n").find(line=>line.includes("else if(b.dataset.hpcAdd||b.dataset.hpcRemove)")).split("const msg=")[1].split(";if(staleGuard()")[0];assert.match(new Function("m","return "+dialogExpression)(paid),/基底樂器另行全價購得.*非背包內樂器/);}
 const native=cx.window.ZIZI_5R_MAGIC_ITEMS.find(x=>x.id===id);assert.equal(cx.window.ShopMarket5R.quote(native).cp,(cost*2+(base??0))*100);
 const material=Object.fromEntries(r.ingredients.map(x=>[x.id,1])),args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear:{professionMaterials24:material},recipeId:r.id,skillProficiencies:["奧秘"],toolProficiencies:["修補工具"],heldTools:["修補工具"],timeConfirmed:true,completedHours:hours};
 if(base)assert.equal(api.planProfessionCraft({...args,gear:{professionMaterials24:{[raw.id]:1}}}).reason,"materials-required");
 const start=api.updateProfessionWork(args,"start");assert(start,id);const work=api.updateProfessionWork({...args,gear:start,loggedHours:hours},"hours");assert(work,id);
 const done=api.finishProfessionWork({...args,gear:JSON.parse(JSON.stringify(work))});assert(done.ok,id);assert.equal(done.outputId,id);assert.deepEqual(done.gear.professionMaterials24,{});
 assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked");
}
console.log("PASS native Apparatus fixed 500lb, legacy bag metadata fail-closed, corrected Horn, and two exact craft-only native recipes");
