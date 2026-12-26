"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),api=require("../assets/house-rules-p0-5r.js");
const desc=require("../assets/data/magic-weapons-plus-one-srd52.js");
const tiers=[[1,"uncommon",80,200,400],[2,"rare",400,2000,4000],[3,"veryRare",1000,20000,40000]],tools=["鐵匠工具","皮匠工具","織布工具"];
const noop=()=>{},cx={window:{},document:{addEventListener:noop,getElementById:()=>null,createElement:()=>({}),head:{appendChild:noop}},setTimeout:noop};
vm.createContext(cx);for(const f of ["assets/data/magic-items-5r.js","assets/data/magic-items-5r-zh.js","assets/data/magic-weapons-plus-one-srd52.js","assets/shop-market-5r.js","assets/magic-item-import-5r.js","assets/shop-gear-link-5r.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),cx);
const imp=cx.window.MagicItemImport5R,market=cx.window.ShopMarket5R,shop=cx.window.ShopGearLink5R,items=cx.window.ZIZI_5R_MAGIC_ITEMS;
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8"),start=html.indexOf("function acInfo(){"),end=html.indexOf("/* 武器計算 */",start);assert(start>=0&&end>start);
const calc=new Function("S","window","ARMORS","SHIELD","finalScore","mod","armorProf","hasFeatNamed","fmt","resolveUnarmored","validClassStyle2024","bladeSong","frInt","wowOriginInfo5R","ABN","hollowWrathRounds2024",html.slice(start,end)+";return acInfo();");
const ac=(s,trained=true,monk=false)=>calc(s,cx.window,[{n:"鍊甲",cat:"重甲",ac:16}],{ac:2},a=>a==="dex"?14:16,n=>Math.floor((n-10)/2),()=>({"重甲":true,"盾牌":trained}),()=>false,n=>String(n),()=>({base:10,label:"無甲",noShield:monk}),()=>"",()=>false,()=>0,()=>null,{},()=>0).total;
for(const [bonus,rarity,hours,raw,sale] of tiers){
 const slug="shield-plus-"+bonus,id="srd52."+slug,itemId=slug+"|srd52",rawId="srd52.raw-materials."+slug,paid="srd52.paid-base."+slug;
 const r=api.professionOfficialRecipes.find(r=>r.id===id);assert(r,"missing shield recipe "+id);
 assert.equal(r.rarity,rarity);assert.equal(r.hours,hours);assert.equal(r.requiresGMTool,true);assert.deepEqual(r.tools,tools);assert.deepEqual(r.skills,["奧秘"]);assert.deepEqual(r.ingredients,[{id:rawId,quantity:1},{id:paid,quantity:1}]);assert.equal(r.output.id,itemId);
 assert.equal(api.professionOfficialMaterials.find(m=>m.id===rawId).gpValue,raw);assert.equal(api.professionOfficialMaterials.find(m=>m.id===paid).gpValue,10);
 const gear={armor:"鍊甲",shield:false,gold:{gp:400},purchases:{"a:盾牌":1},professionMaterials24:{[rawId]:1,[paid]:1}},args={ruleset:"2024",profile:null,selection:null,totalLevel:1,proficiencyBonus:2,gear,recipeId:id,skillProficiencies:["奧秘"],toolProficiencies:["皮匠工具"],heldTools:["皮匠工具"],completedHours:hours,timeConfirmed:true};
 assert.equal(api.planProfessionCraft(args).reason,"gm-tool-required");assert.equal(api.planProfessionCraft({...args,gmTool:"鐵匠工具"}).reason,"tool-required");
 const result=api.planProfessionCraft({...args,gmTool:"皮匠工具"});assert(result.ok);assert.deepEqual(result.gear.professionMaterials24,{});assert.deepEqual(result.gear.purchases,gear.purchases);assert.equal(result.gear.armor,"鍊甲");
 const item=items.find(x=>x.id===itemId);assert(item);assert.equal(item.bonusAc,"+"+bonus);assert.equal(market.quote(item).cp,(sale+10)*100);assert.equal(item.attunement,false);
 const s={ruleset:"2024",cls:{n:"戰士"},gear:{armor:"鍊甲",shield:false,weapons:[],magicItems:[],purchases:{"a:盾牌":1}}};assert(imp.add(s,itemId).ok);assert.equal(ac(s),16);
 assert(imp.setCopyDetails(s,itemId,0,{worn:true,weightLb:999}).ok);assert.equal(s.gear.armor,"鍊甲");assert.equal(s.gear.shield,true);assert.equal(imp.copyDetails(s,itemId,0).weightLb,6);assert.equal(imp.equippedShield(s).bonus,bonus);assert.equal(ac(s),18+bonus);assert.equal(ac(s,false),16);
 const monk={...s,gear:{...s.gear,armor:""}};assert.equal(ac(monk,true,true),12);
 assert.equal(shop.equip(s,"a:盾牌"),false); // no two held shields
 assert(imp.setCopyDetails(s,itemId,0,{worn:false}).ok);assert.equal(s.gear.shield,false);assert.equal(ac(s),16);assert(shop.equip(s,"a:盾牌"));assert.equal(ac(s),18);assert.equal(imp.setCopyDetails(s,itemId,0,{worn:true}).ok,false);
 assert(shop.unequip(s,"a:盾牌"));assert(imp.setCopyDetails(s,itemId,0,{worn:true}).ok);assert.equal(imp.remove(s,itemId),false);assert(imp.setCopyDetails(s,itemId,0,{worn:false}).ok);assert(imp.remove(s,itemId));assert.equal(s.gear.shield,false);assert.equal(s.gear.armor,"鍊甲");assert.equal(s.gear.purchases["a:盾牌"],1);
}
// Real ownership, one held copy, stale save and starting-grant checks.
const sid="shield-plus-1|srd52",s={ruleset:"2024",cls:{n:"戰士"},gear:{armor:"鍊甲",shield:false,weapons:[],magicItems:[],purchases:{"a:盾牌":1}}};
assert(imp.add(s,sid).ok);assert(imp.add(s,sid).ok);const initial=JSON.stringify(s.gear);
assert.equal(imp.commitArmorCopy(s,sid,0,{worn:true},()=>false,()=>false).ok,false);assert.equal(JSON.stringify(s.gear),initial);
assert.equal(imp.commitArmorCopy(s,sid,0,{worn:true},()=>true,()=>true).ok,false);assert.equal(JSON.stringify(s.gear),initial);
assert(imp.commitArmorCopy(s,sid,0,{worn:true},()=>true,()=>false).ok);assert.equal(ac(s),19);
assert.equal(imp.setCopyDetails(s,sid,1,{worn:true}).ok,false);assert.equal(ac(s),19);
assert.equal(imp.weightSummary(s).knownLb,12);const ordinary=imp.normalWeightSummary(s).rows.filter(x=>x.name==="盾牌");assert.equal(ordinary.reduce((n,x)=>n+x.qty,0),1);
const forged=JSON.parse(JSON.stringify(s));forged.gear.magicItemDetails[sid][1]={worn:true};assert.equal(imp.equippedShield(forged),null);imp.reconcileShield(forged);assert.equal(forged.gear.shield,false);
const unsupported={...s,dlcId:"wow-2026"};assert.equal(imp.equippedShield(unsupported),null);assert.equal(imp.weightSummary(unsupported).knownLb,0);
assert(imp.setCopyDetails(s,sid,0,{worn:false}).ok);s.gear.shield=true;s.gear.classPackage24="戰士";s.gear.classPackage24Mode="A";s.gear.items="背包";s.gear.classGearGrant24={owner:"戰士",mode:"A",shieldSet:true,shieldBefore:false,items:"背包"};
assert(imp.retainGrantedShield(s));assert(imp.retainGrantedShield(s));assert.equal(s.gear.items,"背包、備用護甲：盾牌");assert.equal(s.gear.classGearGrant24.items,"背包、備用護甲：盾牌");
// Ordinary provenance: grant removal/re-equip never duplicates a shield, shop slots are separate.
const g=s.gear;assert(imp.setOrdinaryShield(s,false));assert(imp.setOrdinaryShield(s,true));
assert.equal(g.items,"背包");assert.equal(g.classGearGrant24.items,"背包");assert.equal(imp.normalWeightSummary(s).rows.filter(r=>r.name==="盾牌").reduce((n,r)=>n+r.qty,0),2); // one grant + one separately purchased
// Failed equipping a shield stowed in an extradimensional bag must not duplicate the grant.
g.ordinaryInventoryDetails={"buy:a:盾牌":{bagIndex:0}};
const heldBefore={items:g.items,grantItems:g.classGearGrant24.items,shield:g.shield,source:g.shieldSource};
assert.equal(shop.equip(s,"a:盾牌"),false);assert.deepEqual({items:g.items,grantItems:g.classGearGrant24.items,shield:g.shield,source:g.shieldSource},heldBefore);
delete g.ordinaryInventoryDetails;
assert(shop.equip(s,"a:盾牌"));assert.equal(g.shieldSource,"shop");assert(g.items.includes("備用護甲：盾牌"));
g.purchases["a:鍊甲"]=1;assert(shop.equip(s,"a:鍊甲"));assert.equal(g.shopWorn,"a:鍊甲");assert.equal(g.shieldSource,"shop");assert.equal(imp.normalWeightSummary(s).rows.filter(r=>r.name==="盾牌").reduce((n,r)=>n+r.qty,0),2);
delete g.purchases["a:盾牌"];shop.onRefund(s,{id:"a:盾牌",n:"盾牌"});assert.equal(g.shield,false);assert.equal(g.armor,"鍊甲");assert(imp.setOrdinaryShield(s,true));assert.equal(g.shieldSource,"grant");assert.equal(imp.normalWeightSummary(s).rows.filter(r=>r.name==="盾牌").reduce((n,r)=>n+r.qty,0),1);
const old={ruleset:"2014",gear:{shield:true,magicItemDetails:{[sid]:[{worn:true}]},magicItems:[]}};imp.reconcileShield(old);assert.equal(old.gear.shield,true);
const legacyShop={ruleset:"2024",gear:{shield:true,shopWorn:"a:盾牌",purchases:{"a:盾牌":1},magicItems:[],magicItemDetails:{[sid]:[{worn:"false"}]}}};shop.sync(legacyShop);imp.reconcileShield(legacyShop);assert.equal(legacyShop.gear.shield,true);assert.equal(legacyShop.gear.shieldSource,"shop");assert.equal(legacyShop.gear.shopWorn,"");
console.log("PASS three source-bound magic shields, explicit GM tool choice, native held AC, ordinary shield separation");
