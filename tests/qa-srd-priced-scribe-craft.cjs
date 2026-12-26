const assert=require("node:assert/strict"),api=require("../assets/house-rules-p0-5r.js"),M=require("../assets/spell-material-5r.js");
require("../assets/data/spells-phb-2024.js");
const by=id=>globalThis.SPELLS_2024_TUPLES.find(t=>t[0]===id);
const req=M.requirement(by("find-familiar"));
const gear={gold:{gp:100,cp:3},purchases:{},materials:{[req.key]:{[req.costCp]:2}},materialLog:[]};
const original=JSON.stringify(gear);
// A scribing material plan must reuse existing stock without fabricating a spell cast.
assert.equal(typeof M.planScribingMaterial,"function","shared pure scribing material plan is missing");
const no=M.planScribingMaterial(gear,by("find-familiar"),false);assert.equal(no.ok,false);assert.equal(JSON.stringify(gear),original);
const yes=M.planScribingMaterial(gear,by("find-familiar"),true);assert(yes.ok);assert.equal(yes.gear.materials[req.key][req.costCp],1);assert.deepEqual(yes.gear.materialLog,[]);assert.equal(JSON.stringify(gear),original);
const reusable=M.requirement(by("identify")),reusableGear={...gear,materials:{[reusable.key]:{[reusable.costCp]:1}}};
const pearl=M.planScribingMaterial(reusableGear,by("identify"),true);assert(pearl.ok);assert.equal(pearl.gear.materials[reusable.key][reusable.costCp],1);
const coin=M.planScribingMaterial(gear,by("gentle-repose"),true);assert(coin.ok);assert.equal(coin.gear.gold.cp,1);assert.equal(gear.gold.cp,3);
assert(!M.planScribingMaterial(gear,by("true-strike"),true).ok);
const row=api.professionOfficialRecipes.find(r=>r.id==="srd52.scribe.find-familiar");
assert(row,"native priced spell scroll recipe missing");
const fee=row.ingredients[0].id;
const params={ruleset:"2024",profile:null,totalLevel:3,proficiencyBonus:2,gear:{...gear,professionMaterials24:{[fee]:1}},recipeId:row.id,skillProficiencies:["\u5967\u79d8"],toolProficiencies:[],heldTools:[],preparedSpellIds:["find-familiar"],preparedDaysConfirmed:true,scribeStats:{spellId:"find-familiar",casterLevel:3,dc:13,attack:5},timeConfirmed:true,completedHours:row.hours};
const work=api.updateProfessionWork(api.updateProfessionWork(params,"start")?{...params,gear:api.updateProfessionWork(params,"start"),loggedHours:row.hours}:params,"hours");assert(work);
assert.equal(api.finishProfessionWork({...params,gear:work}).reason,"scribe-material-confirmation-required");
const after=api.finishProfessionWork({...params,gear:work,scribeMaterialConfirmed:true});assert(after.ok);assert.equal(after.gear.materials[req.key][req.costCp],1);assert.deepEqual(after.gear.professionMaterials24,{});assert.deepEqual(after.gear.materialLog,[]);
assert.equal(work.materials[req.key][req.costCp],2);assert.equal(work.professionMaterials24[fee],1);
console.log("PASS source-priced scribing material plan and atomic exact fee/component consumption");

const rows=[["bless",1,113,500,false,"priced","mat:聖徽"],["chromatic-orb",1,115,5000,false,"priced","mat:鑽石"],["find-familiar",1,130,1000,true,"priced","mat:薰香"],["identify",1,142,10000,false,"priced","mat:珍珠"],["illusory-script",1,142,1000,true,"priced","mat:墨水"],["protection-from-evil-and-good",1,157,2500,true,"priced","mat:聖水"],["arcane-lock",2,110,2500,true,"priced","mat:金粉"],["continual-flame",2,119,5000,true,"priced","mat:紅寶石粉末"],["gentle-repose",2,135,2,true,"coins","mat:銅幣"],["magic-mouth",2,146,1000,true,"priced","mat:翡翠粉末"],["glyph-of-warding",3,136,20000,true,"priced","mat:鑽石粉末"],["magic-circle",3,145,10000,true,"priced","mat:鹽與銀粉"],["nondetection",3,151,2500,true,"priced","mat:鑽石粉末"],["revivify",3,159,30000,true,"priced","mat:鑽石"],["divination",4,125,2500,true,"priced","mat:薰香"],["stoneskin",4,165,10000,true,"priced","mat:鑽石粉末"],["awaken",5,111,100000,true,"priced","mat:瑪瑙"],["greater-restoration",5,137,10000,true,"priced","mat:鑽石粉末"],["hallow",5,138,100000,true,"priced","mat:薰香"],["planar-binding",5,152,100000,true,"priced","mat:寶石"],["raise-dead",5,157,50000,true,"priced","mat:鑽石"],["reincarnate",5,158,100000,true,"priced","mat:珍稀油料"],["summon-dragon",5,166,50000,false,"priced","mat:刻有龍圖樣的物品"],["teleportation-circle",5,168,5000,true,"priced","mat:珍稀墨水"],["circle-of-death",6,115,50000,false,"priced","mat:黑珍珠粉末"],["guards-and-wards",6,137,1000,false,"priced","mat:銀棒"],["programmed-illusion",6,156,2500,false,"priced","mat:翡翠粉末"],["true-seeing",6,171,2500,true,"priced","mat:蘑菇粉末"],["forcecage",7,134,150000,true,"priced","mat:紅寶石粉末"],["resurrection",7,158,100000,true,"priced","mat:鑽石"],["sequester",7,161,500000,true,"priced","mat:寶石粉末"],["simulacrum",7,162,150000,true,"priced","mat:紅寶石粉末"],["symbol",7,167,100000,true,"priced","mat:鑽石粉末"],["holy-aura",8,141,100000,false,"priced","mat:聖物匣"],["gate",9,135,500000,false,"priced","mat:鑽石"],["shapechange",9,161,150000,false,"priced","mat:翡翠頭環"],["true-resurrection",9,170,2500000,true,"priced","mat:鑽石"],["heroes-feast",6,140,100000,true,"priced","mat:鑲寶石的碗"],["mordenkainens-magnificent-mansion",7,147,1500,false,"priced","mat:微型門"],["mordenkainens-sword",7,110,25000,false,"priced","mat:微型劍"]];
rows.push(...[["summon-beast",2,"https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2",20000,false,"priced","mat:裝有羽毛、獸毛與魚尾的鍍金橡實"],["summon-fey",3,"https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2",30000,false,"priced","mat:鍍金花朵"],["summon-undead",3,"https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2",30000,false,"priced","mat:鍍金頭骨"],["summon-aberration",4,"https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2",40000,false,"priced","mat:裝有醃漬觸手與眼球的白金鑲嵌小瓶"],["summon-elemental",4,"https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2",40000,false,"priced","mat:裝有空氣、小石子、灰燼與水的鑲金小瓶"],["summon-fiend",6,"https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2",60000,false,"priced","mat:帶血的小瓶"],["tashas-bubbling-cauldron",6,"https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2",50000,false,"priced","mat:鍍金長柄勺"]]);
rows.push(...[["summon-construct",4,"https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2",40000,false,"priced","mat:金屬密碼箱"],["summon-celestial",5,"https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024?page=2",50000,false,"priced","mat:金製聖物匣"]]);
assert.equal(rows.length,49);assert.equal(new Set(rows.map(x=>x[0])).size,49);
for(const [slug,rank,page,cp,consumed,kind,key] of rows){
 const sp=by(slug),r=api.professionOfficialRecipes.find(x=>x.id===(typeof page==="string"?"phb24.scribe.":"srd52.scribe.")+slug);
 assert(r,slug);assert.deepEqual(r.scribePricedMaterial,{kind,key,costCp:cp,consumed});
 assert.equal(r.output.scribe.rank,rank);assert.equal(r.output.scribe.spellId,slug);if(typeof page==="string"){assert.equal(r.sourceRef,page);assert.match(r.sourceLabel,/PHB 2024/);}else assert(r.effect.includes("SRD p."+page));
 assert.deepEqual([M.requirement(sp).kind,M.requirement(sp).key,M.requirement(sp).costCp,M.requirement(sp).consumed],[kind,key,cp,consumed]);
 const fee=r.ingredients[0].id;assert.equal(fee,"srd52.raw-materials.spell-scroll-"+rank);assert.equal(r.ingredients.length,1);
 const gear={professionMaterials24:{[fee]:1},materials:kind==="priced"?{[key]:{[cp]:2}}:{},gold:{cp:kind==="coins"?cp*2:7,gp:99},purchases:{"qa-ordinary":1},materialLog:[{castId:"previous",spellId:"qa",deducted:null}]};
 const args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear,recipeId:r.id,skillProficiencies:["\u5967\u79d8"],toolProficiencies:[],heldTools:[],preparedSpellIds:[slug],preparedDaysConfirmed:true,scribeStats:{spellId:slug,casterLevel:20,dc:19,attack:11},timeConfirmed:true,completedHours:r.hours};
 const noStock={...gear,materials:{},gold:{cp:0,gp:99}};assert.equal(api.planProfessionCraft({...args,gear:noStock}).reason,"scribe-component-required");
 const start=api.updateProfessionWork(args,"start");assert(start,slug);
 const work=api.updateProfessionWork({...args,gear:start,loggedHours:r.hours},"hours");assert(work,slug);
 const before=JSON.stringify(work);assert.equal(api.finishProfessionWork({...args,gear:work}).reason,"scribe-material-confirmation-required");assert.equal(JSON.stringify(work),before);
 const after=api.finishProfessionWork({...args,gear:work,scribeMaterialConfirmed:true});assert(after.ok,slug);assert.deepEqual(after.gear.professionMaterials24,{});
 if(kind==="coins")assert.equal(after.gear.gold.cp,consumed?cp:cp*2);else assert.equal(after.gear.materials[key][cp],consumed?1:2);
 assert.deepEqual(after.gear.materialLog,work.materialLog);assert.deepEqual(after.gear.purchases,work.purchases);assert.equal(JSON.stringify(work),before);
 assert.equal(after.output.scribe.spellId,slug);
}
assert.equal(rows.filter(r=>r[4]).length,28);
console.log("PASS 49 exact SRD/PHB priced or coin component scrolls, no stock block, atomic fee and 28 consumption paths, 21 reusable, no spell-cast log");

// Legend Lore requires independent value and count checks for each material.
// Four strips cannot be replaced by one more valuable strip or by coin.
{
 const sp=by("legend-lore"), expected={kind:"multi-priced",components:[{key:"mat:薰香",costCp:25000,quantity:1,consumed:true},{key:"mat:象牙片",costCp:5000,quantity:4,consumed:false}]};
 const recipe=api.professionOfficialRecipes.find(x=>x.id==="srd52.scribe.legend-lore");
 assert(recipe,"Legend Lore native multi-component scroll missing");
 const req=M.requirement(sp);assert.equal(req.kind,"multi-priced");
 assert(M.matchesScribingRequirement(req,expected));
 const drift=JSON.parse(JSON.stringify(sp));drift[14].c[5]="drift";assert(M.requirement(drift).manual);assert(!M.matchesScribingRequirement(M.requirement(drift),expected));
 assert.deepEqual(recipe.scribePricedMaterial,expected);
 assert(!M.matchesScribingRequirement(req,{...expected,components:[{...expected.components[0],consumed:false},expected.components[1]]}));
 const fee=recipe.ingredients[0].id,gear={materials:{"mat:薰香":{25000:1,30000:1},"mat:象牙片":{4999:5,5000:2,6000:2}},gold:{gp:2000,cp:0},purchases:{},materialLog:[],professionMaterials24:{[fee]:1}};
 const args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear,recipeId:recipe.id,skillProficiencies:["奧秘"],toolProficiencies:[],heldTools:[],preparedSpellIds:["legend-lore"],timeConfirmed:true,preparedDaysConfirmed:true,scribeStats:{spellId:"legend-lore",casterLevel:20,dc:19,attack:11}};
 assert.equal(recipe.hours,200); assert.equal(recipe.output.scribe.rank,5);
 const short=JSON.parse(JSON.stringify(gear));short.materials["mat:象牙片"]={20000:1};
 assert(!M.check({gear:short},sp).ok,"single 200 GP strip cannot replace four");assert.equal(api.planProfessionCraft({...args,gear:short}).reason,"scribe-component-required");
 const before=JSON.stringify(gear);assert(!M.planScribingMaterial(gear,sp,false).ok);assert.equal(JSON.stringify(gear),before);
 const start=api.updateProfessionWork(args,"start");assert(start);const work=api.updateProfessionWork({...args,gear:start,loggedHours:recipe.hours},"hours");assert(work);
 assert(!api.finishProfessionWork({...args,gear:work,scribeMaterialConfirmed:false}).ok);const saved=JSON.stringify(work);
 const after=api.finishProfessionWork({...args,gear:work,scribeMaterialConfirmed:true});assert(after.ok);assert.deepEqual(after.gear.professionMaterials24,{});assert.deepEqual(after.gear.materials["mat:薰香"],{30000:1});assert.deepEqual(after.gear.materials["mat:象牙片"],gear.materials["mat:象牙片"]);assert.deepEqual(after.gear.materialLog,[]);assert.equal(JSON.stringify(work),saved);
 const shop=M.catalog([sp]);assert.equal(shop.length,2);assert(shop.some(x=>x.materialKey==="mat:象牙片"&&x.valueCp===5000));assert(shop.some(x=>x.materialKey==="mat:薰香"&&x.valueCp===25000));
 const s={gear:JSON.parse(before)};const cast=M.cast(s,sp,{confirmed:true,castId:"legend-lore"});assert(cast.ok);assert.deepEqual(s.gear.materials["mat:薰香"],{30000:1});assert.deepEqual(s.gear.materials["mat:象牙片"],gear.materials["mat:象牙片"]);assert(M.cast(s,sp,{confirmed:true,castId:"legend-lore"}).duplicate);assert.equal(s.gear.materials["mat:薰香"][30000],1);
 assert.equal(M.requirement(by("true-strike")).manual,true);
 console.log("PASS Legend Lore: two independently priced components, four eligible strips, only incense consumed and no duplicate cast");
}

// Warding Bond supplies are held for inscription; actual spell still needs a
// distinct willing wearer and caster, so backpack count alone never auto-casts.
{
 const sp=by("warding-bond"), key="mat:白金戒指", expected={kind:"multi-priced",components:[{key,costCp:5000,quantity:2,consumed:false}]};
 const recipe=api.professionOfficialRecipes.find(x=>x.id==="srd52.scribe.warding-bond");
 assert(recipe,"Warding Bond native scribing supply recipe missing");
 assert.deepEqual(recipe.scribePricedMaterial,expected);
 assert.equal(recipe.hours,24);assert.equal(recipe.output.scribe.rank,2);
 const gear={materials:{[key]:{4999:3,5000:1,6000:1}},gold:{gp:100,cp:0},purchases:{},materialLog:[],professionMaterials24:{[recipe.ingredients[0].id]:1}};
 const before=JSON.stringify(gear);
 const one={...gear,materials:{[key]:{10000:1,4999:3}}};
 assert(!M.planScribingMaterial(one,sp,true).ok,"one higher-priced ring cannot replace two individually qualifying rings");
 assert(!M.planScribingMaterial(gear,sp,false).ok);
 const result=M.planScribingMaterial(gear,sp,true);
 assert(result.ok);assert.deepEqual(result.gear.materials,gear.materials); assert.deepEqual(result.gear.materialLog,[]);assert.equal(JSON.stringify(gear),before);
 const drift=JSON.parse(JSON.stringify(sp));drift[14].c[5]="drift";assert(!M.planScribingMaterial(gear,drift,true).ok);
 const args={ruleset:"2024",profile:null,totalLevel:5,proficiencyBonus:3,gear,recipeId:recipe.id,skillProficiencies:["奧秘"],toolProficiencies:[],heldTools:[],preparedSpellIds:["warding-bond"],timeConfirmed:true,preparedDaysConfirmed:true,scribeStats:{spellId:"warding-bond",casterLevel:5,dc:14,attack:6}};
 assert.equal(api.planProfessionCraft({...args,gear:one}).reason,"scribe-component-required");
 const start=api.updateProfessionWork(args,"start");assert(start);const work=api.updateProfessionWork({...args,gear:start,loggedHours:recipe.hours},"hours");assert(work);
 assert.equal(api.finishProfessionWork({...args,gear:work}).reason,"scribe-material-confirmation-required");
 const completed=api.finishProfessionWork({...args,gear:work,scribeMaterialConfirmed:true});assert(completed.ok);
 assert.deepEqual(completed.gear.professionMaterials24,{});assert.deepEqual(completed.gear.materials,gear.materials);assert.deepEqual(completed.gear.materialLog,[]);
 assert(M.requirement(sp).manual);const state={gear:JSON.parse(before)};assert(!M.cast(state,sp,{confirmed:true,castId:"wb"}).ok);assert.equal(JSON.stringify(state.gear),before);
 const shop=M.catalog([sp]);assert(shop.some(x=>x.materialKey===key&&x.valueCp===5000&&/配戴|佩戴|戴/.test(x.note)));
 const shopUI=M.shopHTML({gear:one},[sp],shop);assert.match(shopUI,/抄寫材料/);assert.match(shopUI,/DM 確認/);assert(shopUI.includes("data-buy="),"missing second ring should offer purchase without automatic cast");
 console.log("PASS Warding Bond scribe-only stock gate; distinct rings individually valued, both retained, actual cast remains manual");
}

// SRD 5.2.1 pp.160,115: physical dimensions/matching material or creature fit remain GM-confirmed.
for(const [slug,rank,page,hours,componentRows,condition] of [
 ["leomunds-secret-chest",4,160,80,[["稀有材質寶箱",500000,false],["同材質微型寶箱複製品",5000,false]],/3.*2.*2.*同材質/],
 ["clone",8,115,480,[["鑽石",100000,true],["可密封容器",200000,false]],/容納.*生物/],
 ["contingency",6,119,320,[["鑲寶石自身小雕像",150000,false]],/DM.*本人.*隨身/],
 ["project-image",7,156,400,[["自身小雕像",500,false]],/DM.*本人/],
 ["augury",2,111,24,[["占卜用品",2500,false]],/DM.*記號.*占卜/],
 ["find-the-path",6,131,320,[["占卜用品",10000,false]],/DM.*一組.*占卜工具/],
 ["scrying",5,160,200,[["探知專用法器",100000,false]],/DM.*水晶球.*鏡子.*水盆/],
 ["magic-jar",6,146,320,[["魔魂壺用容器",50000,false]],/DM.*寶石.*水晶.*聖物匣/],
 ["clairvoyance",3,115,40,[["鷹眼術用法器",10000,false]],/DM.*角笛.*聆聽.*玻璃眼.*觀看/],
 ["plane-shift",7,153,400,[["位面調諧分叉金屬棒",25000,false]],/DM.*位面/],
 ["imprisonment",9,142,960,[["禁錮對象小雕像",500000,false]],/DM.*目標.*外貌/]
]){
 const sp=by(slug), expected={kind:"multi-priced",components:componentRows.map(([label,costCp,consumed])=>({key:"mat:"+label,costCp,quantity:1,consumed}))};
 assert(M.requirement(sp).manual,slug+": actual cast stays manual");
 const recipe=api.professionOfficialRecipes.find(x=>x.id==="srd52.scribe."+slug);
 assert(recipe,slug+": native recipe missing");
 assert.equal(recipe.hours,hours);assert.match(recipe.effect,new RegExp("p\\."+page));
 assert(M.matchesScribingRequirement(M.requirement(sp,{scribing:true}),expected),slug+": exact independent components");
 assert.match(recipe.scribeSuppliedMaterials,condition);assert.match(recipe.scribeSuppliedMaterials,/DM/);
 const gear={gold:{gp:1},materials:Object.fromEntries(expected.components.map(c=>[c.key,{[c.costCp]:1}])),materialLog:[],professionMaterials24:{[recipe.ingredients[0].id]:1}};
 const before=JSON.stringify(gear), short=JSON.parse(before);delete short.materials[expected.components.at(-1).key];
 assert(!M.planScribingMaterial(short,sp,true).ok);assert(!M.planScribingMaterial(gear,sp,false).ok);
 const planned=M.planScribingMaterial(gear,sp,true);assert(planned.ok);
 for(const c of expected.components)assert.equal(planned.gear.materials[c.key]?.[c.costCp]||0,c.consumed?0:1);
 assert.equal(JSON.stringify(gear),before);assert.deepEqual(planned.gear.materialLog,[]);
 const drift=JSON.parse(JSON.stringify(sp));drift[14].c[5]="wrong";assert(M.requirement(drift,{scribing:true}).manual);
 const castState={gear:JSON.parse(before)};assert(!M.cast(castState,sp,{confirmed:true,castId:slug}).ok);assert.equal(JSON.stringify(castState.gear),before);const manualCast=M.cast(castState,sp,{confirmed:true,manualConfirmed:true,castId:slug});assert(manualCast.ok);assert.deepEqual(castState.gear.materials,gear.materials);assert.equal(manualCast.deducted,null);
 const ui=M.shopHTML({gear:short},[sp],M.catalog([sp]));assert.match(ui,/DM 確認/);assert.match(ui,/抄寫材料/);assert.match(ui,/data-buy=/);
}

console.log("PASS Secret Chest and Clone: independent stock, physical DM confirmation, scribe-only automatic deduction, actual cast remains manual");

// Shared divinatory supplies: exact value floors plus explicit DM confirmation of actual type.
{const low={"mat:占卜用品":{2500:1}},high={"mat:占卜用品":{10000:1}};
assert(M.planScribingMaterial({materials:low},by("augury"),true).ok);
assert(!M.planScribingMaterial({materials:low},by("find-the-path"),true).ok);
assert(!M.planScribingMaterial({materials:high},by("find-the-path"),false).ok);
assert.deepEqual(M.planScribingMaterial({materials:high},by("find-the-path"),true).gear.materials,high);
assert.deepEqual(M.planScribingMaterial({materials:high},by("augury"),true).gear.materials,high);}

// Actual weapons/quiver are not abstract material stock. Source-checked manual
// confirmation at completion never buys, fabricates, converts or consumes gear.
for(const [slug,rank,hours,kind,cp,proficient] of [
 ["true-strike",0,8,"weapon",1,true],
 ["conjure-barrage",3,40,"weapon",1,false],
 ["conjure-volley",5,200,"weapon",1,false],
 ["steel-wind-strike",5,200,"melee-weapon",10,false],
 ["swift-quiver",5,200,"quiver",100,false]
]){
 const spell=by(slug),id=(slug==="true-strike"?"srd52":"phb24")+".scribe."+slug;
 const recipe=api.professionOfficialRecipes.find(x=>x.id===id);
 assert(recipe,slug+": native actual gear scroll missing");
 const expected={kind:"held-gear",gearType:kind,costCp:cp,proficient,consumed:false};
 assert.deepEqual(recipe.scribeGearMaterial,expected);
 assert(M.requirement(spell).manual);
 assert(M.matchesManualScribingGear(M.requirement(spell,{scribing:true}),expected));
 const drift=JSON.parse(JSON.stringify(spell));drift[14].c[5]="invalid";
 assert(!M.matchesManualScribingGear(M.requirement(drift,{scribing:true}),expected));
 assert(!M.matchesManualScribingGear(M.requirement(spell,{scribing:true}),{...expected,costCp:0}));
 assert(!M.planScribingMaterial({materials:{}},spell,true).ok);
 assert.match(recipe.scribeSuppliedMaterials,/DM.*實際/);
 const fee=recipe.ingredients[0].id;
 assert.equal(recipe.hours,hours);assert.equal(recipe.output.scribe.rank,rank);
 const gear={professionMaterials24:{[fee]:1},materials:{"mat:不相干":{100:1}},weapons:["匕首"],purchases:{"g:箭袋":1},gold:{gp:100,cp:3},materialLog:[]};
 const args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear,recipeId:id,skillProficiencies:["奧秘"],toolProficiencies:[],heldTools:[],preparedSpellIds:[slug],preparedDaysConfirmed:true,scribeStats:{spellId:slug,casterLevel:20,dc:19,attack:11},timeConfirmed:true,completedHours:hours};
 const start=api.updateProfessionWork(args,"start");assert(start,slug);
 const work=api.updateProfessionWork({...args,gear:start,loggedHours:hours},"hours");assert(work);
 const before=JSON.stringify(work);
 assert.equal(api.finishProfessionWork({...args,gear:work}).reason,"scribe-material-confirmation-required");
 assert.equal(JSON.stringify(work),before);
 const after=api.finishProfessionWork({...args,gear:work,scribeMaterialConfirmed:true});
 assert(after.ok,slug);assert.deepEqual(after.gear.professionMaterials24,{});
 for(const key of ["weapons","purchases","materials","gold","materialLog"])assert.deepEqual(after.gear[key],work[key]);
 assert.equal(after.output.scribe.spellId,slug);
}
console.log("PASS five source-verified actual gear scrolls: held gear and proficiency confirmed manually; no stock or cast mutation");
