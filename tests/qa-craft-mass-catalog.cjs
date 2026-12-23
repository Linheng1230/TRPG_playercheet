"use strict";
const assert=require("node:assert/strict");
const api=require("../assets/house-rules-p0-5r.js");
// Exact PHB 2024 adventuring gear: ordinary shop identity, tool, time,
 // and half the listed coin price rounded down. No duplicate inventory item.
const reviewedNotes=[["perfume",/1 小時.*5 呎.*冷漠.*說服.*優勢/],["mirror",/轉角.*反光/],["parchment",/250/],["ladder",/10 呎.*攀爬/],["pole",/10 呎.*跳.*運動.*優勢/]];
for(const [slug,pattern] of reviewedNotes){
 const r=api.professionOfficialRecipes.find(x=>x.id==="srd52."+slug);
 assert(r,"Missing reviewed recipe "+slug);assert.equal(r.showUseInShop,true);assert.match(r.effect,pattern);
}
const nativeGearRows=[
 ["perfume","mkt:香水","鍊金工具",5,2,8],
 ["chest","mkt:箱子","木匠工具",5,2,8],
 ["fine-clothes","g:精美服裝","織布工具",15,7,16],
 ["costume","mkt:戲服","易容工具",5,2,8],
 ["hooded-lantern","g:罩燈","修補工具",5,2,8],
 ["mirror","mkt:鏡子","修補工具",5,2,8],
 ["bucket","mkt:水桶","鐵匠工具",.05,.02,8],
 ["lamp","mkt:油燈","陶匠工具",.5,.2,8],
 ["blanket","g:毛毯","織布工具",.5,.2,8],
 ["pouch","mkt:小袋","皮匠工具",.5,.2,8],
 ["component-pouch","g:材料包","鍊金工具",25,12,24],
 ["healers-kit","g:治療者工具包","草藥工具",5,2,8],
 ["rations","g:口糧（1 日）","炊具",.5,.2,8],
 ["ball-bearings","g:滾珠袋","鐵匠工具",1,.5,8],
 ["caltrops","g:鐵蒺藜袋","鐵匠工具",1,.5,8],
 ["chain","g:鐵鍊（10 呎）","鐵匠工具",5,2,8],
 ["climbers-kit","g:攀爬工具","修鞋工具",25,12,24],
 ["bedroll","g:睡袋","織布工具",1,.5,8],
 ["bell","mkt:鈴鐺","修補工具",1,.5,8],
 ["rope","g:麻繩（50 呎）","織布工具",1,.5,8],
 ["hunting-trap","mkt:狩獵陷阱","修補工具",5,2,8],
 ["crossbow-bolt-case","mkt:弩矢匣","皮匠工具",1,.5,8],
 ["map-scroll-case","mkt:地圖或卷軸筒","皮匠工具",1,.5,8],
 ["quiver","mkt:箭袋","皮匠工具",1,.5,8],
 ["robe","mkt:長袍","織布工具",1,.5,8],
 ["block-and-tackle","mkt:滑輪組","石匠工具",1,.5,8],
 ["iron-spikes","mkt:鐵釘（10 枚）","鐵匠工具",1,.5,8],
 ["vial","mkt:小玻璃瓶","玻璃工工具",1,.5,8],
 ["parchment","mkt:羊皮紙","皮匠工具",.1,.05,8],
 ["signal-whistle","mkt:哨子","修補工具",.05,.02,8],
 ["tinderbox","g:火絨盒","修補工具",.5,.2,8],
 ["map","mkt:地圖","製圖工具",1,.5,8],
 ["net","mkt:網","織布工具",1,.5,8],
 ["ladder","mkt:梯子","木匠工具",.1,.05,8],
 ["pole","mkt:長桿","木匠工具",.05,.02,8],
 ["string","mkt:細繩","織布工具",.1,.05,8]
];
for(const [slug,itemId,tool,price,raw,hours] of nativeGearRows){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);
 assert(r,"Missing approved ordinary recipe "+id);
 const material=api.professionOfficialMaterials.find(x=>x.id===r.ingredients[0].id);
 assert.equal(material.gpValue,raw,id);assert.equal(r.hours,hours,id);assert.deepEqual(r.tools,[tool],id);
 assert.equal(r.output.kind,"equipment",id);assert.equal(r.output.id,itemId,id);
 const args={ruleset:"2024",profile:null,gear:{professionMaterials24:{[material.id]:1}},recipeId:id,toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:r.hours,totalLevel:1,proficiencyBonus:2};
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required",id);
 assert.equal(api.planProfessionCraft({...args,completedHours:hours-1}).reason,"time-confirmation-required",id);
 const done=api.planProfessionCraft(args);assert(done.ok,id);assert.equal(done.outputId,itemId);assert.deepEqual(done.gear.professionMaterials24,{});
 assert.equal(api.professionOfficialReferenceRecipes.filter(x=>x.id===id).length,1);
}

// Official gear use notes are shared by recipe and shop; only reviewed entries.
const useNoteCases=[["map","mkt:地圖",/準確地圖.*求生.*\+5/],["bedroll","g:睡袋",/極寒.*自動成功/],["blanket","g:毛毯",/極寒.*優勢/],["block-and-tackle","mkt:滑輪組",/4 倍/],["bell","mkt:鈴鐺",/60 呎/],["signal-whistle","mkt:哨子",/600 呎/],["healers-kit","g:治療者工具包",/10 次.*穩定.*無須.*醫療/],["quiver","mkt:箭袋",/20 支/],["crossbow-bolt-case","mkt:弩矢匣",/20 支/],["map-scroll-case","mkt:地圖或卷軸筒",/10 張紙.*5 張羊皮紙/],["climbers-kit","g:攀爬工具",/25 呎.*附贈動作/],["pouch","mkt:小袋",/6 磅.*1\/5 立方呎/]];
for(const [slug,id,pattern] of useNoteCases){
 const r=api.professionOfficialRecipes.find(r=>r.id==="srd52."+slug);
 assert(r,slug);assert.equal(r.output.id,id);assert.match(r.effect,pattern,slug);assert.equal(r.showUseInShop,true,slug);
}
// 2024 fantasy-game equipment rows: canonical shop ID, official costs and proficiency, no extra equipment record.
const extraFantasyRows=[["handaxe","手斧","Handaxe","鐵匠工具",5,"GP",2],["javelin","標槍","Javelin","鐵匠工具",5,"SP",2],["mace","釘頭錘","Mace","鐵匠工具",5,"GP",4],["light-crossbow","輕弩","Light Crossbow","木雕工具",25,"GP",5],["shortbow","短弓","Shortbow","木雕工具",25,"GP",2],["longsword","長劍","Longsword","鐵匠工具",15,"GP",3],["morningstar","晨星","Morningstar","鐵匠工具",15,"GP",4],["pike","長槍","Pike","鐵匠工具",5,"GP",18],["rapier","刺劍","Rapier","鐵匠工具",25,"GP",2],["scimitar","彎刀","Scimitar","鐵匠工具",25,"GP",3],["trident","三叉戟","Trident","鐵匠工具",5,"GP",4],["warhammer","戰錘","Warhammer","鐵匠工具",15,"GP",5],["war-pick","戰鎬","War Pick","鐵匠工具",5,"GP",2],["hand-crossbow","手弩","Hand Crossbow","木雕工具",75,"GP",3]];
for(const [slug,name,english,tool,price,coin] of extraFantasyRows){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);
 assert(r,"Missing official game equipment recipe "+id);
 assert.equal(r.output.kind,"equipment",id);assert.equal(r.output.id,"w:"+name,id);
 assert.deepEqual(r.tools,[tool],id);
 const material=api.professionOfficialMaterials.find(x=>x.id===r.ingredients[0].id);
 const unit=coin==="SP"?10:1,hours=8*Math.ceil(price/unit/10);
 assert.equal(r.hours,hours,id);assert.equal(material.gpValue,Math.floor(price/2)/unit,id);
 const args={ruleset:"2024",profile:null,gear:{professionMaterials24:{[material.id]:1}},recipeId:id,toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours,totalLevel:1,proficiencyBonus:2};
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required",id);
 const done=api.planProfessionCraft(args);assert(done.ok,id);assert.equal(done.outputId,"w:"+name,id);assert.deepEqual(done.gear.professionMaterials24,{});
 assert.equal(api.professionOfficialReferenceRecipes.filter(x=>x.id===id).length,1);
}
// 2024 focus variants use exact merchant identity, alternate tool qualification
// and prescribed materials, not generic focus or a magic-item duplicate.
const focusRows=[["arcane-focus-crystal","奧術法器（水晶）","Arcane Focus (Crystal)",["珠寶工具","木雕工具"],10,"GP",1],["arcane-focus-orb","奧術法器（法球）","Arcane Focus (Orb)",["珠寶工具","木雕工具"],20,"GP",3],["arcane-focus-rod","奧術法器（權杖）","Arcane Focus (Rod)",["珠寶工具","木雕工具"],10,"GP",2],["arcane-focus-wand","奧術法器（魔杖）","Arcane Focus (Wand)",["珠寶工具","木雕工具"],10,"GP",1],["druidic-focus-mistletoe","德魯伊法器（槲寄生）","Druidic Focus (Sprig of Mistletoe)",["繪畫工具","木雕工具"],10,"SP",0],["druidic-focus-yew-wand","德魯伊法器（紫杉魔杖）","Druidic Focus (Yew Wand)",["繪畫工具","木雕工具"],10,"GP",1],["holy-symbol-amulet","聖徽（護符）","Holy Symbol (Amulet)",["珠寶工具","繪畫工具"],5,"GP",1],["holy-symbol-emblem","聖徽（徽記）","Holy Symbol (Emblem)",["珠寶工具","繪畫工具"],5,"GP",0],["holy-symbol-reliquary","聖徽（聖物匣）","Holy Symbol (Reliquary)",["珠寶工具","繪畫工具"],5,"GP",2],["arcane-focus-staff","奧術法器（長棍）","Arcane Focus (Staff)",["珠寶工具","木雕工具"],5,"GP",4],["druidic-focus-staff","德魯伊法器（木杖）","Druidic Focus (Wooden Staff)",["繪畫工具","木雕工具"],5,"GP",4]];
for(const [slug,name,english,tools,price,coin] of focusRows){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);
 assert(r,"Missing official focus recipe "+id);
 const material=api.professionOfficialMaterials.find(x=>x.id===r.ingredients[0].id),hours=8*Math.ceil(price/(coin==="SP"?100:10));
 assert.equal(r.output.id,"mkt:"+name,id);assert.equal(r.output.kind,"equipment",id);
 assert.deepEqual(r.tools,tools,id);assert.equal(r.hours,hours,id);assert.equal(material.gpValue,Math.floor(price/2)/(coin==="SP"?10:1),id);
 for(const tool of tools){
  const args={ruleset:"2024",profile:null,gear:{professionMaterials24:{[material.id]:1}},recipeId:id,toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours,totalLevel:1,proficiencyBonus:2};
  assert.equal(api.planProfessionCraft({...args,heldTools:tools.filter(t=>t!==tool)}).reason,"tool-required",id);
  const result=api.planProfessionCraft(args);assert(result.ok,id);assert.equal(result.outputId,"mkt:"+name,id);assert.deepEqual(result.gear.professionMaterials24,{});
 }
 assert.equal(api.professionOfficialReferenceRecipes.filter(x=>x.id===id).length,1);
}

// Fill the remaining three standard wearable armor recipes, using round down on the listed GP value.
for(const [slug,name,tool,gp,hours] of [["padded-armor","襯墊甲","織布工具",5,8],["studded-leather-armor","鑲釘皮甲","皮匠工具",45,40],["chain-mail","鍊甲","鐵匠工具",75,64]]){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);
 assert(r,"Missing official wearable armor recipe "+id);
 assert.equal(r.output.kind,"equipment");assert.equal(r.output.id,"a:"+name);
 assert.deepEqual(r.tools,[tool]);assert.equal(r.hours,hours);
 const material=api.professionMaterials.find(x=>x.id===r.ingredients[0].id);
 assert.equal(material.gpValue,Math.floor(gp/2));
 const args={ruleset:"2024",gear:{professionMaterials24:{[material.id]:1}},recipeId:id,toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:r.hours,totalLevel:1,proficiencyBonus:2};
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
 assert.equal(api.planProfessionCraft({...args,completedHours:hours-1}).reason,"time-confirmation-required");
 const done=api.planProfessionCraft(args);assert(done.ok);assert.equal(done.outputId,"a:"+name);assert.deepEqual(done.gear.professionMaterials24,{});
 assert.equal(api.professionOfficialReferenceRecipes.filter(x=>x.id===id).length,1);
}
// SRD 5.2.1 pp.92–94,100,103: barding uses 4× cost and 2× ordinary armor weight.
// A crafted barding is a custom inventory item; it cannot equip as humanoid armor.
const bardingRows=[
 ["padded-armor","襯墊甲","織布工具",20,16],["leather-armor","皮甲","皮匠工具",40,20],
 ["studded-leather-armor","鑲釘皮甲","皮匠工具",180,26],["hide-armor","獸皮甲","皮匠工具",40,24],
 ["chain-shirt","鍊甲衫","鐵匠工具",200,40],["scale-mail","鱗甲","鐵匠工具",200,90],
 ["breastplate","胸甲","鐵匠工具",1600,40],["half-plate","半身板甲","鐵匠工具",3000,80],
 ["ring-mail","環甲","鐵匠工具",120,80],["chain-mail","鍊甲","鐵匠工具",300,110],
 ["splint-armor","板條甲","鐵匠工具",800,120],["plate-armor","全身板甲","鐵匠工具",6000,130]
];
for(const [slug,armor,tool,price,weight] of bardingRows){
 const id="srd52.barding-"+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);
 assert(r,"Missing official barding recipe "+id);
 assert.equal(r.name,"獸甲（"+armor+"）");assert.equal(r.category,"防具");
 assert.equal(r.output.kind,"custom");assert.equal(r.output.weightLb,weight);assert.equal(r.output.quantity,1);
 assert.equal(r.hours,8*Math.ceil(price/10));assert.deepEqual(r.tools,[tool]);
 assert.match(r.effect,new RegExp("售價 "+price+" GP"));assert.match(r.effect,/不自動裝備/);
 assert.equal(api.professionOfficialReferenceRecipes.filter(x=>x.id===id).length,1);
 const mat=api.professionMaterials.find(x=>x.id===r.ingredients[0].id);
 assert.equal(mat.gpValue,price/2);assert.equal(r.ingredients[0].quantity,1);
 const args={ruleset:"2024",profile:null,gear:{professionMaterials24:{[mat.id]:1}},recipeId:id,toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:r.hours,totalLevel:1,proficiencyBonus:2};
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
 assert.equal(api.planProfessionCraft({...args,completedHours:r.hours-1}).reason,"time-confirmation-required");
 const job=api.updateProfessionWork(args,"start");assert(job);
 const completed=api.updateProfessionWork({...args,gear:job,loggedHours:r.hours},"hours");assert(completed);
 const done=api.finishProfessionWork({...args,gear:completed});assert(done.ok);
 assert.equal(done.output.kind,"custom");assert.equal(done.output.weightLb,weight);
 assert.deepEqual(done.gear.professionMaterials24,{});
 assert.deepEqual(done.gear.professionHistory24,[{recipeId:id,hours:r.hours,quantity:1}]);
 assert(!api.projectProfessionRecipeCatalog({ruleset:"2014",profile:null,recipes:api.professionRecipes,materials:api.professionMaterials}).ok);
}

assert(api.professionRecipes.length>=100,"mass recipes: "+api.professionRecipes.length);
assert(api.professionMaterials.length>=60,"mass materials: "+api.professionMaterials.length);
const byProf={},byRarity={},byMode={};
for(const r of api.professionRecipes){byProf[r.profession]=(byProf[r.profession]||0)+1;byRarity[r.rarity]=(byRarity[r.rarity]||0)+1;byMode[r.mode]=(byMode[r.mode]||0)+1}
for(const p of ["alchemy","smithing","enchanting","crafting","cooking"])assert(byProf[p]>=10,p+" recipes "+byProf[p]);
for(const r of ["common","uncommon","rare","veryRare"])assert(byRarity[r]>=3,r+" recipes "+byRarity[r]);

// Fixed SRD ring recipes use existing magic-item IDs, Arcana and Jeweler's Tools.
// Daily preparation is required only for rings that cast a spell.
const ringRows=[
 ["mind-shielding","uncommon",80,200],["swimming","uncommon",80,200],["warmth","uncommon",80,200],
 ["jumping","uncommon",80,200,"jump"],["water-walking","uncommon",80,200,"water-walk"],
 ["evasion","rare",400,2000],["feather-falling","rare",400,2000],["free-action","rare",400,2000],
 ["protection","rare",400,2000],["the-ram","rare",400,2000],["x-ray-vision","rare",400,2000],
 ["regeneration","veryRare",1000,20000],["invisibility","legendary",2000,100000],["spell-turning","legendary",2000,100000],
 ["acid-resistance","rare",400,2000],
 ["cold-resistance","rare",400,2000],
 ["fire-resistance","rare",400,2000],
 ["force-resistance","rare",400,2000],
 ["lightning-resistance","rare",400,2000],
 ["necrotic-resistance","rare",400,2000],
 ["poison-resistance","rare",400,2000],
 ["psychic-resistance","rare",400,2000],
 ["radiant-resistance","rare",400,2000],
 ["thunder-resistance","rare",400,2000]
];
global.window={};require("../assets/data/magic-items-5r-zh.js");
const ringNames=global.window.ZIZI_5R_MAGIC_ITEMS_ZH;
for(const [slug,rarity,hours,gp,spell] of ringRows){
 const recipeId="srd52.ring-of-"+slug, r=api.professionOfficialRecipes.find(x=>x.id===recipeId);
 assert(r,"Missing native SRD ring: "+recipeId);
 assert.equal(r.rarity,rarity);assert.equal(r.hours,hours);assert.equal(r.requiredPreparedSpell,spell);
 assert.deepEqual(r.skills,["奧秘"]);assert.deepEqual(r.tools,["珠寶工具"]);
 const outputId="ring-of-"+slug+"|xdmg";assert.equal(r.output.id,outputId);
 assert.equal(r.output.name,ringNames[outputId].nameZh);
 const mid=r.ingredients[0].id,mat=api.professionOfficialMaterials.find(x=>x.id===mid);assert.equal(mat.gpValue,gp);
 const args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear:{professionMaterials24:{[mid]:1}},recipeId,skillProficiencies:["奧秘"],toolProficiencies:["珠寶工具"],heldTools:["珠寶工具"],preparedSpellIds:spell?[spell]:[],preparedDaysConfirmed:true,timeConfirmed:true,completedHours:hours};
 assert.equal(api.planProfessionCraft({...args,skillProficiencies:[]}).reason,"skill-required");
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
 assert.equal(api.planProfessionCraft({...args,gear:{professionMaterials24:{}}}).reason,"materials-required");
 assert.equal(api.planProfessionCraft({...args,completedHours:hours-1}).reason,"time-confirmation-required");
 if(spell){assert.equal(api.planProfessionCraft({...args,preparedSpellIds:[]}).reason,"prepared-spell-required");assert.equal(api.planProfessionCraft({...args,preparedDaysConfirmed:false}).reason,"prepared-days-confirmation-required");}
 const start=api.updateProfessionWork(args,"start");assert(start,recipeId);
 const work=api.updateProfessionWork({...args,gear:start,loggedHours:hours},"hours");assert(work,recipeId);
 const finish=api.finishProfessionWork({...args,gear:work});assert(finish.ok,recipeId+" "+finish.reason);
 assert.equal(finish.outputId,outputId);assert.equal(finish.quantity,1);assert.deepEqual(finish.gear.professionMaterials24,{});
 assert.equal(api.finishProfessionWork({...args,gear:finish.gear}).reason,"work-incomplete");
 assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked");
}

// Wondrous jewelry (SRD 5.2.1) retains native item identity and tinker tool rules.
const jewelRows=[
 ["amulet-of-proof-against-detection-and-location","uncommon",80,200],
 ["brooch-of-shielding","uncommon",80,200],
 ["necklace-of-adaptation","uncommon",80,200],
 ["periapt-of-health","uncommon",80,200],
 ["periapt-of-wound-closure","uncommon",80,200],
 ["amulet-of-health","rare",400,2000],
 ["periapt-of-proof-against-poison","rare",400,2000],
 ["boots-of-elvenkind","uncommon",80,200],
 ["boots-of-striding-and-springing","uncommon",80,200],
 ["boots-of-the-winterlands","uncommon",80,200],
 ["winged-boots","uncommon",80,200],
 ["boots-of-speed","rare",400,2000],
 ["cloak-of-elvenkind","uncommon",80,200],
 ["cloak-of-protection","uncommon",80,200],
 ["cloak-of-the-manta-ray","uncommon",80,200],
 ["cloak-of-displacement","rare",400,2000],
 ["gloves-of-missile-snaring","uncommon",80,200],
 ["gloves-of-swimming-and-climbing","uncommon",80,200],
 ["gloves-of-thievery","uncommon",80,200],
 ["belt-of-dwarvenkind","rare",400,2000],
 ["bracers-of-defense","rare",400,2000],
 ["bag-of-holding","uncommon",80,200],
 ["decanter-of-endless-water","uncommon",80,200],
 ["eversmoking-bottle","uncommon",80,200],
 ["eyes-of-minute-seeing","uncommon",80,200],
 ["eyes-of-the-eagle","uncommon",80,200],
 ["gauntlets-of-ogre-power","uncommon",80,200],
 ["goggles-of-night","uncommon",80,200],
 ["headband-of-intellect","uncommon",80,200],
 ["rope-of-climbing","uncommon",80,200],
 ["bag-of-devouring","veryRare",1000,20000],
 ["bracers-of-archery","uncommon",80,200],
 ["broom-of-flying","uncommon",80,200],
 ["cloak-of-invisibility","legendary",2000,100000],
 ["dimensional-shackles","rare",400,2000],
 ["folding-boat","rare",400,2000],
 ["gem-of-brightness","uncommon",80,200],
 ["lantern-of-revealing","uncommon",80,200],
 ["mantle-of-spell-resistance","rare",400,2000],
 ["mirror-of-life-trapping","veryRare",1000,20000],
 ["pearl-of-power","uncommon",80,200],
 ["pipes-of-haunting","uncommon",80,200],
 ["pipes-of-the-sewers","uncommon",80,200],
 ["portable-hole","rare",400,2000],
 ["robe-of-eyes","rare",400,2000],
 ["robe-of-scintillating-colors","veryRare",1000,20000],
 ["rope-of-entanglement","rare",400,2000],
 ["slippers-of-spider-climbing","uncommon",80,200],
 ["stone-of-good-luck","uncommon",80,200],
 ["wings-of-flying","rare",400,2000],
 ["talisman-of-the-sphere","legendary",2000,100000],
 ["gem-of-seeing","rare",400,2000]
];
for(const [slug,rarity,hours,gp] of jewelRows){
 const recipeId="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===recipeId);
 assert(r,"Missing native SRD wondrous item: "+recipeId);
 assert.equal(r.rarity,rarity);assert.equal(r.hours,hours);assert.equal(r.requiredPreparedSpell,undefined);
 assert.deepEqual(r.skills,["奧秘"]);assert.deepEqual(r.tools,["修補工具"]);
 const outputId=slug+"|xdmg";assert.equal(r.output.id,outputId);assert.equal(r.output.name,ringNames[outputId].nameZh);
 const mid=r.ingredients[0].id,mat=api.professionOfficialMaterials.find(x=>x.id===mid);assert.equal(mat.gpValue,gp);
 const args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear:{professionMaterials24:{[mid]:1}},recipeId,skillProficiencies:["奧秘"],toolProficiencies:["修補工具"],heldTools:["修補工具"],timeConfirmed:true,completedHours:hours};
 assert.equal(api.planProfessionCraft({...args,skillProficiencies:[]}).reason,"skill-required");
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
 assert.equal(api.planProfessionCraft({...args,gear:{professionMaterials24:{}}}).reason,"materials-required");
 const plan=api.planProfessionCraft(args);assert(plan.ok,recipeId+" "+plan.reason);assert.equal(plan.outputId,outputId);assert.deepEqual(plan.gear.professionMaterials24,{});
 assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked");
}

// SRD pp.233–236: fixed consumables and GM-selected variants, no prepared spell required.
const potionsNextRows=[["potion-of-acid-resistance","uncommon",40,100],["potion-of-cold-resistance","uncommon",40,100],["potion-of-fire-resistance","uncommon",40,100],["potion-of-force-resistance","uncommon",40,100],["potion-of-lightning-resistance","uncommon",40,100],["potion-of-necrotic-resistance","uncommon",40,100],["potion-of-poison-resistance","uncommon",40,100],["potion-of-psychic-resistance","uncommon",40,100],["potion-of-radiant-resistance","uncommon",40,100],["potion-of-thunder-resistance","uncommon",40,100],["potion-of-hill-giant-strength","uncommon",40,100],["potion-of-frost-giant-strength","rare",200,1000],["potion-of-stone-giant-strength","rare",200,1000],["potion-of-fire-giant-strength","rare",200,1000],["potion-of-cloud-giant-strength","veryRare",500,10000],["potion-of-storm-giant-strength","legendary",1000,50000],["potion-of-greater-healing","uncommon",40,100],["potion-of-superior-healing","rare",200,1000],["potion-of-supreme-healing","veryRare",500,10000],["potion-of-poison","uncommon",40,100],["elixir-of-health","rare",200,1000],["oil-of-etherealness","rare",200,1000],["oil-of-sharpness","veryRare",500,10000],["oil-of-slipperiness","uncommon",40,100],["philter-of-love","uncommon",40,100]];
for(const [slug,rarity,hours,gp] of potionsNextRows){
 const recipeId="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===recipeId);
 assert(r,"Missing native SRD consumable "+recipeId);
 assert.equal(r.rarity,rarity);assert.equal(r.hours,hours);assert.equal(r.requiredPreparedSpell,undefined);
 assert.deepEqual(r.skills,["奧秘"]);assert.deepEqual(r.tools,["鍊金工具","草藥工具"]);
 const outputId=slug+"|xdmg";assert.equal(r.output.id,outputId);assert.equal(r.output.name,ringNames[outputId].nameZh);
 const mid=r.ingredients[0].id,mat=api.professionOfficialMaterials.find(x=>x.id===mid);assert.equal(mat.gpValue,gp);
 for(const tool of r.tools){
  const args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear:{professionMaterials24:{[mid]:1}},recipeId,skillProficiencies:["奧秘"],toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours};
  assert.equal(api.planProfessionCraft({...args,skillProficiencies:[]}).reason,"skill-required");
  assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
  assert.equal(api.planProfessionCraft({...args,gear:{professionMaterials24:{}}}).reason,"materials-required");
  assert.equal(api.planProfessionCraft({...args,completedHours:hours-1}).reason,"time-confirmation-required");
  const start=api.updateProfessionWork(args,"start");assert(start,recipeId);
  const work=api.updateProfessionWork({...args,gear:start,loggedHours:hours},"hours");assert(work,recipeId);
  const done=api.finishProfessionWork({...args,gear:work});assert(done.ok,recipeId);assert.equal(done.outputId,outputId);
  assert.deepEqual(done.gear.professionMaterials24,{});assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked");
 }
}
// SRD 5.2.1 pp.206–207: rods/wands require Woodcarver's Tools; wondrous variants require Tinker's Tools.
const nextMagicRows=[
 ["immovable-rod","uncommon",80,200,"木雕工具",227],["rod-of-rulership","rare",400,2000,"木雕工具",242],["rod-of-security","veryRare",1000,20000,"木雕工具",242],["rod-of-absorption","veryRare",1000,20000,"木雕工具",241],
 ["wand-of-secrets","uncommon",80,200,"木雕工具",251],["wand-of-enemy-detection","rare",400,2000,"木雕工具",250],["wand-of-paralysis","rare",400,2000,"木雕工具",251],["1-wand-of-the-war-mage","uncommon",80,200,"木雕工具",251],["2-wand-of-the-war-mage","rare",400,2000,"木雕工具",251],["3-wand-of-the-war-mage","veryRare",1000,20000,"木雕工具",251],
 ["wand-of-magic-detection","uncommon",80,200,"木雕工具",251,"detect-magic"],["wand-of-magic-missiles","uncommon",80,200,"木雕工具",251,"magic-missile"],["wand-of-web","uncommon",80,200,"木雕工具",251,"web"],["wand-of-fireballs","rare",400,2000,"木雕工具",250,"fireball"],["wand-of-lightning-bolts","rare",400,2000,"木雕工具",251,"lightning-bolt"],["wand-of-polymorph","veryRare",1000,20000,"木雕工具",251,"polymorph"],
 ...["gray","rust","tan"].map(c=>["bag-of-tricks-"+c,"uncommon",80,200,"修補工具",212]),
 ...["3-ft-5-ft","4-ft-6-ft","5-ft-7-ft","6-ft-9-ft"].map(d=>["carpet-of-flying-"+d,"veryRare",1000,20000,"修補工具",215]),
 ["horseshoes-of-speed","rare",400,2000,"修補工具",227],["horseshoes-of-a-zephyr","veryRare",1000,20000,"修補工具",226]
];
for(const [slug,rarity,hours,gp,tool,page,requiredPreparedSpell] of nextMagicRows){
 const recipeId="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===recipeId);
 assert(r,"Missing native SRD magic item: "+recipeId);assert.equal(r.rarity,rarity);assert.equal(r.hours,hours);assert.equal(r.requiredPreparedSpell,requiredPreparedSpell);
 assert.deepEqual(r.skills,["奧秘"]);assert.deepEqual(r.tools,[tool]);assert(r.sourceRef.endsWith("#page="+page));
 const outputId=slug+"|xdmg";assert.equal(r.output.id,outputId);assert.equal(r.output.name,ringNames[outputId].nameZh);
 const mid=r.ingredients[0].id,mat=api.professionOfficialMaterials.find(x=>x.id===mid);assert.equal(mat.gpValue,gp);
 const args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear:{professionMaterials24:{[mid]:1}},recipeId,skillProficiencies:["奧秘"],toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours,preparedSpellIds:requiredPreparedSpell?[requiredPreparedSpell]:[],preparedDaysConfirmed:true};
 assert.equal(api.planProfessionCraft({...args,skillProficiencies:[]}).reason,"skill-required");
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
 assert.equal(api.planProfessionCraft({...args,gear:{professionMaterials24:{}}}).reason,"materials-required");
 if(requiredPreparedSpell){assert.equal(api.planProfessionCraft({...args,preparedSpellIds:[]}).reason,"prepared-spell-required");assert.equal(api.planProfessionCraft({...args,preparedDaysConfirmed:false}).reason,"prepared-days-confirmation-required");}
 const start=api.updateProfessionWork(args,"start");assert(start,recipeId);if(requiredPreparedSpell)assert.equal(api.updateProfessionWork({...args,gear:start,loggedHours:hours,preparedDaysConfirmed:false},"hours"),null);
 const work=api.updateProfessionWork({...args,gear:start,loggedHours:hours},"hours");assert(work,recipeId);
 const done=api.finishProfessionWork({...args,gear:work});assert(done.ok,recipeId+" "+done.reason);assert.equal(done.outputId,outputId);assert.deepEqual(done.gear.professionMaterials24,{});
 assert.equal(api.planProfessionCraft({...args,ruleset:"2014"}).reason,"recipe-locked");
}
assert.equal(byMode.official,842);
// Integrated with #402: 852 official recipes, 842 native and 10 reference-only
assert.equal(api.professionOfficialGearRecipes.length,0);
assert.equal(api.professionOfficialReferenceRecipes.length,852,"842 craftable + 10 reference rows, antitoxin once");
const added=api.professionOfficialReferenceRecipes.filter(r=>r.referenceOnly&&r.category==="法術卷軸");
assert.equal(added.length,10);
assert.equal(api.professionOfficialReferenceRecipes.filter(r=>r.category==="法術卷軸").length,341);
for(const [i,[hours,price]] of [[8,15],[8,25],[24,100],[40,150],[80,1000],[200,1500],[320,10000],[400,12500],[480,15000],[960,50000]].entries()){
 const row=added.find(x=>x.id==="srd52.spell-scroll-"+i);
 assert.equal(row.hours,hours);assert(row.referenceOnly);assert.deepEqual(row.tools,["奧秘","書法工具"]);assert(!api.professionRecipes.some(r=>r.id===row.id));
 const material="srd52.raw-materials.spell-scroll-"+i;
 assert.equal(api.professionOfficialMaterials.find(m=>m.id===material).gpValue,price);
 const gear={professionMaterials24:{[material]:1},professionTracked24:[row.id],professionWork24:{[row.id]:hours},professionHistory24:[{recipeId:row.id,hours,quantity:1}]};
 const args={ruleset:"2024",profile:null,gear,recipeId:row.id,timeConfirmed:true,completedHours:hours,preparedDaysConfirmed:true,skillProficiencies:["奧秘"],preparedSpellIds:["fire-bolt"]};
 assert(api.validateProfessionGear(gear));assert(api.professionGearModeOk(gear,{ruleset:"2024",profile:null}));assert(!api.professionGearModeOk(gear,{ruleset:"2014",profile:null}));
 assert.equal(api.planProfessionCraft(args).reason,"recipe-locked");assert.equal(api.finishProfessionWork(args).ok,false);assert.equal(api.updateProfessionWork(args,"hour"),null);
 assert.deepEqual(api.updateProfessionWork(args,"cancel"),{...gear,professionWork24:{}});
 assert.deepEqual(api.setProfessionRecipeTracking(gear,row.id,false,[]),{...gear,professionTracked24:[]});
}
// Spell-casting potion is only craftable with the prepared spell and affirmative
// confirmation for every logged crafting day. A spell book alone is insufficient.
const fireRecipe=api.professionOfficialRecipes.find(r=>r.id==="srd52.alchemists-fire");assert.equal(fireRecipe.hours,40);assert.match(fireRecipe.effect,/攻擊動作.*一次攻擊.*立即受 1d4 火焰傷害/);assert(!fireRecipe.effect.includes("附贈動作"));
const animalRecipe=api.professionOfficialRecipes.find(r=>r.id==="srd52.potion-of-animal-friendship");
assert(animalRecipe,"Animal Friendship requires a real executable recipe");
assert.equal(animalRecipe.hours,40);assert.equal(animalRecipe.requiredPreparedSpell,"animal-friendship");
assert.equal(animalRecipe.output.id,"potion-of-animal-friendship|xdmg");assert.match(animalRecipe.effect,/3 環/);
const animalRaw=api.professionOfficialMaterials.find(r=>r.id===animalRecipe.ingredients[0].id);
assert.equal(animalRaw.gpValue,100);
const animalArgs={ruleset:"2024",profile:null,totalLevel:3,proficiencyBonus:2,gear:{professionMaterials24:{[animalRaw.id]:1}},recipeId:animalRecipe.id,skillProficiencies:["奧秘"],toolProficiencies:["草藥工具"],heldTools:["草藥工具"],preparedSpellIds:[]};
assert.equal(api.planProfessionCraft(animalArgs).reason,"prepared-spell-required");
assert.equal(api.updateProfessionWork(animalArgs,"start"),null);
const knownSpell={...animalArgs,preparedSpellIds:["animal-friendship"]};
assert.equal(api.planProfessionCraft({...knownSpell,timeConfirmed:true,completedHours:40}).reason,"prepared-days-confirmation-required");
let nag=api.updateProfessionWork(knownSpell,"start");assert(nag);
assert.equal(api.updateProfessionWork({...knownSpell,gear:nag,loggedHours:40},"hours"),null);
nag=api.updateProfessionWork({...knownSpell,gear:nag,loggedHours:16,preparedDaysConfirmed:true},"hours");assert.equal(nag.professionWork24[animalRecipe.id],16);
assert.equal(api.updateProfessionWork({...animalArgs,gear:nag,loggedHours:24,preparedDaysConfirmed:true},"hours"),null);
nag=api.updateProfessionWork({...knownSpell,gear:nag,loggedHours:24,preparedDaysConfirmed:true},"hours");assert.equal(nag.professionWork24[animalRecipe.id],40);
assert.equal(api.finishProfessionWork({...knownSpell,gear:nag,timeConfirmed:true}).reason,"prepared-days-confirmation-required");
assert.equal(api.finishProfessionWork({...animalArgs,gear:nag,timeConfirmed:true,preparedDaysConfirmed:true}).reason,"prepared-spell-required");
const animalFinished=api.finishProfessionWork({...knownSpell,gear:nag,timeConfirmed:true,preparedDaysConfirmed:true});
assert(animalFinished.ok);assert.equal(animalFinished.outputId,"potion-of-animal-friendship|xdmg");
assert.deepEqual(animalFinished.gear.professionMaterials24,{});assert.deepEqual(animalFinished.gear.professionWork24,{});
assert.equal(api.professionOfficialReferenceRecipes.filter(r=>r.id===animalRecipe.id).length,1);
const potions=api.professionOfficialReferenceRecipes.filter(r=>r.referenceOnly&&r.category==="藥水與藥劑");
assert.equal(potions.length,0);
assert(potions.every(r=>r.mode==="official"&&r.sourceLabel.includes("官方")&&!api.professionRecipes.some(x=>x.id===r.id)));
assert.deepEqual(api.professionOfficialRecipes.map(r=>r.id).sort(),["phb24.scribe.arcane-gate","phb24.scribe.arcane-vigor","phb24.scribe.arms-of-hadar","phb24.scribe.aura-of-purity","phb24.scribe.aura-of-vitality","phb24.scribe.banishing-smite","phb24.scribe.beast-sense","phb24.scribe.blade-ward","phb24.scribe.blinding-smite","phb24.scribe.circle-of-power","phb24.scribe.compelled-duel","phb24.scribe.crown-of-madness","phb24.scribe.crusaders-mantle","phb24.scribe.destructive-wave","phb24.scribe.elemental-weapon","phb24.scribe.fount-of-moonlight","phb24.scribe.grasping-vine","phb24.scribe.hail-of-thorns","phb24.scribe.lightning-arrow","phb24.scribe.magic-weapon","phb24.scribe.mind-sliver","phb24.scribe.ottos-irresistible-dance","phb24.scribe.power-word-fortify","phb24.scribe.shining-smite","phb24.scribe.staggering-smite","phb24.scribe.synaptic-static","phb24.scribe.thunderclap","phb24.scribe.thunderous-smite","phb24.scribe.toll-the-dead","phb24.scribe.vicious-mockery","phb24.scribe.wrathful-smite","srd52.1-wand-of-the-war-mage","srd52.2-wand-of-the-war-mage","srd52.3-wand-of-the-war-mage","srd52.acid","srd52.alchemists-fire","srd52.amulet-of-health","srd52.amulet-of-proof-against-detection-and-location","srd52.amulet-of-the-planes","srd52.antitoxin","srd52.apparatus-of-kwalish","srd52.arcane-focus-crystal","srd52.arcane-focus-orb","srd52.arcane-focus-rod","srd52.arcane-focus-staff","srd52.arcane-focus-wand","srd52.armor-plus-1-breastplate","srd52.armor-plus-1-chain-mail","srd52.armor-plus-1-chain-shirt","srd52.armor-plus-1-half-plate","srd52.armor-plus-1-hide-armor","srd52.armor-plus-1-leather-armor","srd52.armor-plus-1-padded-armor","srd52.armor-plus-1-plate-armor","srd52.armor-plus-1-ring-mail","srd52.armor-plus-1-scale-mail","srd52.armor-plus-1-splint-armor","srd52.armor-plus-1-studded-leather-armor","srd52.armor-plus-2-breastplate","srd52.armor-plus-2-chain-mail","srd52.armor-plus-2-chain-shirt","srd52.armor-plus-2-half-plate","srd52.armor-plus-2-hide-armor","srd52.armor-plus-2-leather-armor","srd52.armor-plus-2-padded-armor","srd52.armor-plus-2-plate-armor","srd52.armor-plus-2-ring-mail","srd52.armor-plus-2-scale-mail","srd52.armor-plus-2-splint-armor","srd52.armor-plus-2-studded-leather-armor","srd52.armor-plus-3-breastplate","srd52.armor-plus-3-chain-mail","srd52.armor-plus-3-chain-shirt","srd52.armor-plus-3-half-plate","srd52.armor-plus-3-hide-armor","srd52.armor-plus-3-leather-armor","srd52.armor-plus-3-padded-armor","srd52.armor-plus-3-plate-armor","srd52.armor-plus-3-ring-mail","srd52.armor-plus-3-scale-mail","srd52.armor-plus-3-splint-armor","srd52.armor-plus-3-studded-leather-armor","srd52.backpack","srd52.bag-of-devouring","srd52.bag-of-holding","srd52.bag-of-tricks-gray","srd52.bag-of-tricks-rust","srd52.bag-of-tricks-tan","srd52.ball-bearings","srd52.barding-breastplate","srd52.barding-chain-mail","srd52.barding-chain-shirt","srd52.barding-half-plate","srd52.barding-hide-armor","srd52.barding-leather-armor","srd52.barding-padded-armor","srd52.barding-plate-armor","srd52.barding-ring-mail","srd52.barding-scale-mail","srd52.barding-splint-armor","srd52.barding-studded-leather-armor","srd52.barrel","srd52.basic-poison","srd52.basket","srd52.battleaxe","srd52.bead-of-force","srd52.bead-of-nourishment","srd52.bedroll","srd52.bell","srd52.belt-of-cloud-giant-strength","srd52.belt-of-dwarvenkind","srd52.belt-of-fire-giant-strength","srd52.belt-of-frost-giant-strength","srd52.belt-of-hill-giant-strength","srd52.belt-of-stone-giant-strength","srd52.belt-of-storm-giant-strength","srd52.blanket","srd52.block-and-tackle","srd52.blowgun","srd52.boots-of-elvenkind","srd52.boots-of-levitation","srd52.boots-of-speed","srd52.boots-of-striding-and-springing","srd52.boots-of-the-winterlands","srd52.bowl-of-commanding-water-elementals","srd52.bracers-of-archery","srd52.bracers-of-defense","srd52.brazier-of-commanding-fire-elementals","srd52.breastplate","srd52.brooch-of-shielding","srd52.broom-of-flying","srd52.bucket","srd52.bullseye-lantern","srd52.caltrops","srd52.cape-of-the-mountebank","srd52.carpet-of-flying-3-ft-5-ft","srd52.carpet-of-flying-4-ft-6-ft","srd52.carpet-of-flying-5-ft-7-ft","srd52.carpet-of-flying-6-ft-9-ft","srd52.censer-of-controlling-air-elementals","srd52.chain","srd52.chain-mail","srd52.chain-shirt","srd52.chest","srd52.circlet-of-blasting","srd52.climbers-kit","srd52.cloak-of-arachnida","srd52.cloak-of-displacement","srd52.cloak-of-elvenkind","srd52.cloak-of-invisibility","srd52.cloak-of-protection","srd52.cloak-of-the-bat","srd52.cloak-of-the-manta-ray","srd52.component-pouch","srd52.costume","srd52.crossbow-bolt-case","srd52.crowbar","srd52.crystal-ball","srd52.crystal-ball-of-mind-reading","srd52.crystal-ball-of-telepathy","srd52.crystal-ball-of-true-seeing","srd52.cube-of-force","srd52.cubic-gate","srd52.daern-s-instant-fortress","srd52.dagger","srd52.dagger-of-venom","srd52.decanter-of-endless-water","srd52.dimensional-shackles","srd52.druidic-focus-mistletoe","srd52.druidic-focus-staff","srd52.druidic-focus-yew-wand","srd52.dust-of-disappearance","srd52.dust-of-sneezing-and-choking","srd52.elemental-gem-blue-sapphire","srd52.elemental-gem-emerald","srd52.elemental-gem-red-corundum","srd52.elemental-gem-yellow-diamond","srd52.elixir-of-health","srd52.eversmoking-bottle","srd52.eyes-of-charming","srd52.eyes-of-minute-seeing","srd52.eyes-of-the-eagle","srd52.figurine-of-wondrous-power-bronze-griffon","srd52.figurine-of-wondrous-power-ebony-fly","srd52.figurine-of-wondrous-power-golden-lions","srd52.figurine-of-wondrous-power-ivory-goats","srd52.figurine-of-wondrous-power-marble-elephant","srd52.figurine-of-wondrous-power-obsidian-steed","srd52.figurine-of-wondrous-power-onyx-dog","srd52.figurine-of-wondrous-power-serpentine-owl","srd52.figurine-of-wondrous-power-silver-raven","srd52.fine-clothes","srd52.flail","srd52.flask","srd52.folding-boat","srd52.gauntlets-of-ogre-power","srd52.gem-of-brightness","srd52.gem-of-seeing","srd52.glaive","srd52.glass-bottle","srd52.gloves-of-missile-snaring","srd52.gloves-of-swimming-and-climbing","srd52.gloves-of-thievery","srd52.goggles-of-night","srd52.grappling-hook","srd52.greataxe","srd52.greatclub","srd52.greatsword","srd52.halberd","srd52.half-plate","srd52.hand-crossbow","srd52.handaxe","srd52.hat-of-disguise","srd52.headband-of-intellect","srd52.healers-kit","srd52.heavy-crossbow","srd52.helm-of-comprehending-languages","srd52.helm-of-telepathy","srd52.helm-of-teleportation","srd52.heward-s-handy-haversack","srd52.hide-armor","srd52.holy-symbol-amulet","srd52.holy-symbol-emblem","srd52.holy-symbol-reliquary","srd52.hooded-lantern","srd52.horn-of-blasting","srd52.horn-of-valhalla-brass","srd52.horn-of-valhalla-bronze","srd52.horn-of-valhalla-iron","srd52.horn-of-valhalla-silver","srd52.horseshoes-of-a-zephyr","srd52.horseshoes-of-speed","srd52.hunting-trap","srd52.immovable-rod","srd52.ink","srd52.ink-pen","srd52.ioun-stone-agility","srd52.ioun-stone-awareness","srd52.ioun-stone-fortitude","srd52.ioun-stone-insight","srd52.ioun-stone-intellect","srd52.ioun-stone-leadership","srd52.ioun-stone-mastery","srd52.ioun-stone-protection","srd52.ioun-stone-regeneration","srd52.ioun-stone-strength","srd52.ioun-stone-sustenance","srd52.iron-bands-of-bilarro","srd52.iron-flask","srd52.iron-pot","srd52.iron-spikes","srd52.javelin","srd52.jug","srd52.ladder","srd52.lamp","srd52.lance","srd52.lantern-of-revealing","srd52.leather-armor","srd52.light-crossbow","srd52.light-hammer","srd52.lock","srd52.longbow","srd52.longsword","srd52.mace","srd52.mace-of-smiting","srd52.magnifying-glass","srd52.manacles","srd52.mantle-of-spell-resistance","srd52.manual-of-bodily-health","srd52.manual-of-gainful-exercise","srd52.manual-of-quickness-of-action","srd52.map","srd52.map-scroll-case","srd52.maul","srd52.medallion-of-thoughts","srd52.mirror","srd52.mirror-of-life-trapping","srd52.morningstar","srd52.necklace-of-adaptation","srd52.net","srd52.oil-of-etherealness","srd52.oil-of-sharpness","srd52.oil-of-slipperiness","srd52.padded-armor","srd52.paper","srd52.parchment","srd52.pearl-of-power","srd52.perfume","srd52.periapt-of-health","srd52.periapt-of-proof-against-poison","srd52.periapt-of-wound-closure","srd52.philter-of-love","srd52.pike","srd52.pipes-of-haunting","srd52.pipes-of-the-sewers","srd52.plate-armor","srd52.pole","srd52.portable-hole","srd52.portable-ram","srd52.potion-of-acid-resistance","srd52.potion-of-animal-friendship","srd52.potion-of-clairvoyance","srd52.potion-of-climbing","srd52.potion-of-cloud-giant-strength","srd52.potion-of-cold-resistance","srd52.potion-of-diminution","srd52.potion-of-fire-giant-strength","srd52.potion-of-fire-resistance","srd52.potion-of-flying","srd52.potion-of-force-resistance","srd52.potion-of-frost-giant-strength","srd52.potion-of-gaseous-form","srd52.potion-of-greater-healing","srd52.potion-of-growth","srd52.potion-of-healing","srd52.potion-of-heroism","srd52.potion-of-hill-giant-strength","srd52.potion-of-invisibility","srd52.potion-of-invulnerability","srd52.potion-of-lightning-resistance","srd52.potion-of-longevity","srd52.potion-of-mind-reading","srd52.potion-of-necrotic-resistance","srd52.potion-of-poison","srd52.potion-of-poison-resistance","srd52.potion-of-psychic-resistance","srd52.potion-of-radiant-resistance","srd52.potion-of-speed","srd52.potion-of-stone-giant-strength","srd52.potion-of-storm-giant-strength","srd52.potion-of-superior-healing","srd52.potion-of-supreme-healing","srd52.potion-of-thunder-resistance","srd52.potion-of-vitality","srd52.potion-of-water-breathing","srd52.pouch","srd52.quaal-s-feather-token-anchor","srd52.quaal-s-feather-token-bird","srd52.quaal-s-feather-token-fan","srd52.quaal-s-feather-token-swan-boat","srd52.quaal-s-feather-token-tree","srd52.quaal-s-feather-token-whip","srd52.quarterstaff","srd52.quiver","srd52.quiver-of-ehlonna","srd52.rapier","srd52.rations","srd52.ring-mail","srd52.ring-of-acid-resistance","srd52.ring-of-cold-resistance","srd52.ring-of-djinni-summoning","srd52.ring-of-elemental-command-air","srd52.ring-of-elemental-command-earth","srd52.ring-of-elemental-command-fire","srd52.ring-of-elemental-command-water","srd52.ring-of-evasion","srd52.ring-of-feather-falling","srd52.ring-of-fire-resistance","srd52.ring-of-force-resistance","srd52.ring-of-free-action","srd52.ring-of-invisibility","srd52.ring-of-jumping","srd52.ring-of-lightning-resistance","srd52.ring-of-mind-shielding","srd52.ring-of-necrotic-resistance","srd52.ring-of-poison-resistance","srd52.ring-of-protection","srd52.ring-of-psychic-resistance","srd52.ring-of-radiant-resistance","srd52.ring-of-regeneration","srd52.ring-of-shooting-stars","srd52.ring-of-spell-turning","srd52.ring-of-swimming","srd52.ring-of-telekinesis","srd52.ring-of-the-ram","srd52.ring-of-thunder-resistance","srd52.ring-of-warmth","srd52.ring-of-water-walking","srd52.ring-of-x-ray-vision","srd52.robe","srd52.robe-of-eyes","srd52.robe-of-scintillating-colors","srd52.robe-of-stars","srd52.robe-of-the-archmagi","srd52.rod-of-absorption","srd52.rod-of-alertness","srd52.rod-of-resurrection","srd52.rod-of-rulership","srd52.rod-of-security","srd52.rope","srd52.rope-of-climbing","srd52.rope-of-entanglement","srd52.scale-mail","srd52.scimitar","srd52.scribe.acid-splash","srd52.scribe.aid","srd52.scribe.alarm","srd52.scribe.alter-self","srd52.scribe.animal-friendship","srd52.scribe.animal-messenger","srd52.scribe.animal-shapes","srd52.scribe.animate-dead","srd52.scribe.animate-objects","srd52.scribe.antilife-shell","srd52.scribe.antimagic-field","srd52.scribe.arcane-eye","srd52.scribe.arcane-lock","srd52.scribe.aura-of-life","srd52.scribe.awaken","srd52.scribe.bane","srd52.scribe.banishment","srd52.scribe.barkskin","srd52.scribe.beacon-of-hope","srd52.scribe.befuddlement","srd52.scribe.bestow-curse","srd52.scribe.blade-barrier","srd52.scribe.bless","srd52.scribe.blight","srd52.scribe.blindness-deafness","srd52.scribe.blink","srd52.scribe.blur","srd52.scribe.burning-hands","srd52.scribe.call-lightning","srd52.scribe.calm-emotions","srd52.scribe.chain-lightning","srd52.scribe.charm-monster","srd52.scribe.charm-person","srd52.scribe.chill-touch","srd52.scribe.chromatic-orb","srd52.scribe.circle-of-death","srd52.scribe.cloudkill","srd52.scribe.color-spray","srd52.scribe.command","srd52.scribe.commune","srd52.scribe.commune-with-nature","srd52.scribe.comprehend-languages","srd52.scribe.compulsion","srd52.scribe.cone-of-cold","srd52.scribe.confusion","srd52.scribe.conjure-animals","srd52.scribe.conjure-celestial","srd52.scribe.conjure-elemental","srd52.scribe.conjure-fey","srd52.scribe.conjure-minor-elementals","srd52.scribe.conjure-woodland-beings","srd52.scribe.contact-other-plane","srd52.scribe.contagion","srd52.scribe.continual-flame","srd52.scribe.control-water","srd52.scribe.control-weather","srd52.scribe.counterspell","srd52.scribe.create-food-and-water","srd52.scribe.create-or-destroy-water","srd52.scribe.creation","srd52.scribe.cure-wounds","srd52.scribe.dancing-lights","srd52.scribe.darkness","srd52.scribe.darkvision","srd52.scribe.daylight","srd52.scribe.death-ward","srd52.scribe.delayed-blast-fireball","srd52.scribe.demiplane","srd52.scribe.detect-evil-and-good","srd52.scribe.detect-magic","srd52.scribe.detect-poison-and-disease","srd52.scribe.detect-thoughts","srd52.scribe.dimension-door","srd52.scribe.disguise-self","srd52.scribe.disintegrate","srd52.scribe.dispel-evil-and-good","srd52.scribe.dispel-magic","srd52.scribe.dissonant-whispers","srd52.scribe.divination","srd52.scribe.divine-favor","srd52.scribe.divine-smite","srd52.scribe.divine-word","srd52.scribe.dominate-beast","srd52.scribe.dominate-monster","srd52.scribe.dominate-person","srd52.scribe.dream","srd52.scribe.druidcraft","srd52.scribe.earthquake","srd52.scribe.eldritch-blast","srd52.scribe.elementalism","srd52.scribe.enhance-ability","srd52.scribe.enlarge-reduce","srd52.scribe.ensnaring-strike","srd52.scribe.entangle","srd52.scribe.enthrall","srd52.scribe.etherealness","srd52.scribe.expeditious-retreat","srd52.scribe.eyebite","srd52.scribe.fabricate","srd52.scribe.faerie-fire","srd52.scribe.false-life","srd52.scribe.fear","srd52.scribe.feather-fall","srd52.scribe.find-familiar","srd52.scribe.find-steed","srd52.scribe.find-traps","srd52.scribe.finger-of-death","srd52.scribe.fire-bolt","srd52.scribe.fire-shield","srd52.scribe.fire-storm","srd52.scribe.fireball","srd52.scribe.flame-blade","srd52.scribe.flame-strike","srd52.scribe.flaming-sphere","srd52.scribe.flesh-to-stone","srd52.scribe.fly","srd52.scribe.fog-cloud","srd52.scribe.forcecage","srd52.scribe.foresight","srd52.scribe.freedom-of-movement","srd52.scribe.gaseous-form","srd52.scribe.gate","srd52.scribe.geas","srd52.scribe.gentle-repose","srd52.scribe.giant-insect","srd52.scribe.glibness","srd52.scribe.globe-of-invulnerability","srd52.scribe.glyph-of-warding","srd52.scribe.goodberry","srd52.scribe.grease","srd52.scribe.greater-invisibility","srd52.scribe.greater-restoration","srd52.scribe.guardian-of-faith","srd52.scribe.guards-and-wards","srd52.scribe.guidance","srd52.scribe.guiding-bolt","srd52.scribe.gust-of-wind","srd52.scribe.hallow","srd52.scribe.hallucinatory-terrain","srd52.scribe.harm","srd52.scribe.haste","srd52.scribe.heal","srd52.scribe.healing-word","srd52.scribe.heat-metal","srd52.scribe.hellish-rebuke","srd52.scribe.heroism","srd52.scribe.hex","srd52.scribe.hold-monster","srd52.scribe.hold-person","srd52.scribe.holy-aura","srd52.scribe.hunters-mark","srd52.scribe.hypnotic-pattern","srd52.scribe.ice-knife","srd52.scribe.ice-storm","srd52.scribe.identify","srd52.scribe.illusory-script","srd52.scribe.incendiary-cloud","srd52.scribe.inflict-wounds","srd52.scribe.insect-plague","srd52.scribe.invisibility","srd52.scribe.jump","srd52.scribe.knock","srd52.scribe.lesser-restoration","srd52.scribe.levitate","srd52.scribe.light","srd52.scribe.lightning-bolt","srd52.scribe.locate-animals-or-plants","srd52.scribe.locate-creature","srd52.scribe.locate-object","srd52.scribe.longstrider","srd52.scribe.mage-armor","srd52.scribe.mage-hand","srd52.scribe.magic-circle","srd52.scribe.magic-missile","srd52.scribe.magic-mouth","srd52.scribe.major-image","srd52.scribe.mass-cure-wounds","srd52.scribe.mass-heal","srd52.scribe.mass-healing-word","srd52.scribe.mass-suggestion","srd52.scribe.maze","srd52.scribe.meld-into-stone","srd52.scribe.mending","srd52.scribe.message","srd52.scribe.meteor-swarm","srd52.scribe.mind-blank","srd52.scribe.mind-spike","srd52.scribe.minor-illusion","srd52.scribe.mirage-arcane","srd52.scribe.mirror-image","srd52.scribe.mislead","srd52.scribe.misty-step","srd52.scribe.modify-memory","srd52.scribe.moonbeam","srd52.scribe.move-earth","srd52.scribe.nondetection","srd52.scribe.pass-without-trace","srd52.scribe.passwall","srd52.scribe.phantasmal-force","srd52.scribe.phantasmal-killer","srd52.scribe.phantom-steed","srd52.scribe.planar-ally","srd52.scribe.planar-binding","srd52.scribe.plant-growth","srd52.scribe.poison-spray","srd52.scribe.polymorph","srd52.scribe.power-word-heal","srd52.scribe.power-word-kill","srd52.scribe.power-word-stun","srd52.scribe.prayer-of-healing","srd52.scribe.prestidigitation","srd52.scribe.prismatic-spray","srd52.scribe.prismatic-wall","srd52.scribe.produce-flame","srd52.scribe.programmed-illusion","srd52.scribe.protection-from-energy","srd52.scribe.protection-from-evil-and-good","srd52.scribe.protection-from-poison","srd52.scribe.purify-food-and-drink","srd52.scribe.raise-dead","srd52.scribe.ray-of-enfeeblement","srd52.scribe.ray-of-frost","srd52.scribe.ray-of-sickness","srd52.scribe.regenerate","srd52.scribe.reincarnate","srd52.scribe.remove-curse","srd52.scribe.resistance","srd52.scribe.resurrection","srd52.scribe.reverse-gravity","srd52.scribe.revivify","srd52.scribe.rope-trick","srd52.scribe.sacred-flame","srd52.scribe.sanctuary","srd52.scribe.scorching-ray","srd52.scribe.searing-smite","srd52.scribe.see-invisibility","srd52.scribe.seeming","srd52.scribe.sending","srd52.scribe.sequester","srd52.scribe.shapechange","srd52.scribe.shatter","srd52.scribe.shield","srd52.scribe.shield-of-faith","srd52.scribe.shillelagh","srd52.scribe.shocking-grasp","srd52.scribe.silence","srd52.scribe.silent-image","srd52.scribe.simulacrum","srd52.scribe.sleep","srd52.scribe.sleet-storm","srd52.scribe.slow","srd52.scribe.sorcerous-burst","srd52.scribe.spare-the-dying","srd52.scribe.speak-with-animals","srd52.scribe.speak-with-dead","srd52.scribe.speak-with-plants","srd52.scribe.spider-climb","srd52.scribe.spike-growth","srd52.scribe.spirit-guardians","srd52.scribe.spiritual-weapon","srd52.scribe.starry-wisp","srd52.scribe.stinking-cloud","srd52.scribe.stone-shape","srd52.scribe.stoneskin","srd52.scribe.storm-of-vengeance","srd52.scribe.suggestion","srd52.scribe.summon-dragon","srd52.scribe.sunbeam","srd52.scribe.sunburst","srd52.scribe.symbol","srd52.scribe.telekinesis","srd52.scribe.teleport","srd52.scribe.teleportation-circle","srd52.scribe.thaumaturgy","srd52.scribe.thunderwave","srd52.scribe.time-stop","srd52.scribe.tongues","srd52.scribe.transport-via-plants","srd52.scribe.tree-stride","srd52.scribe.true-polymorph","srd52.scribe.true-resurrection","srd52.scribe.true-seeing","srd52.scribe.tsunami","srd52.scribe.unseen-servant","srd52.scribe.vampiric-touch","srd52.scribe.vitriolic-sphere","srd52.scribe.wall-of-fire","srd52.scribe.wall-of-force","srd52.scribe.wall-of-ice","srd52.scribe.wall-of-stone","srd52.scribe.wall-of-thorns","srd52.scribe.water-breathing","srd52.scribe.water-walk","srd52.scribe.web","srd52.scribe.weird","srd52.scribe.wind-walk","srd52.scribe.wind-wall","srd52.scribe.wish","srd52.scribe.word-of-recall","srd52.scribe.zone-of-truth","srd52.sending-stones","srd52.shield-plus-1","srd52.shield-plus-2","srd52.shield-plus-3","srd52.shortbow","srd52.shortsword","srd52.shovel","srd52.signal-whistle","srd52.slippers-of-spider-climbing","srd52.sphere-of-annihilation","srd52.splint-armor","srd52.spyglass","srd52.staff-of-charming","srd52.staff-of-fire","srd52.staff-of-frost","srd52.staff-of-healing","srd52.staff-of-power","srd52.staff-of-striking","srd52.staff-of-swarming-insects","srd52.staff-of-the-magi","srd52.staff-of-the-python","srd52.staff-of-the-woodlands","srd52.staff-of-thunder-and-lightning","srd52.stone-of-controlling-earth-elementals","srd52.stone-of-good-luck","srd52.string","srd52.studded-leather-armor","srd52.talisman-of-the-sphere","srd52.tent","srd52.tinderbox","srd52.tome-of-clear-thought","srd52.tome-of-leadership-and-influence","srd52.tome-of-understanding","srd52.travelers-clothes","srd52.trident","srd52.vial","srd52.wand-of-binding","srd52.wand-of-enemy-detection","srd52.wand-of-fear","srd52.wand-of-fireballs","srd52.wand-of-lightning-bolts","srd52.wand-of-magic-detection","srd52.wand-of-magic-missiles","srd52.wand-of-paralysis","srd52.wand-of-polymorph","srd52.wand-of-secrets","srd52.wand-of-web","srd52.war-pick","srd52.warhammer","srd52.waterskin","srd52.weapon-plus-1-battleaxe","srd52.weapon-plus-1-blowgun","srd52.weapon-plus-1-dagger","srd52.weapon-plus-1-flail","srd52.weapon-plus-1-glaive","srd52.weapon-plus-1-greataxe","srd52.weapon-plus-1-greatclub","srd52.weapon-plus-1-greatsword","srd52.weapon-plus-1-halberd","srd52.weapon-plus-1-hand-crossbow","srd52.weapon-plus-1-handaxe","srd52.weapon-plus-1-heavy-crossbow","srd52.weapon-plus-1-javelin","srd52.weapon-plus-1-lance","srd52.weapon-plus-1-light-crossbow","srd52.weapon-plus-1-light-hammer","srd52.weapon-plus-1-longbow","srd52.weapon-plus-1-longsword","srd52.weapon-plus-1-mace","srd52.weapon-plus-1-maul","srd52.weapon-plus-1-morningstar","srd52.weapon-plus-1-pike","srd52.weapon-plus-1-quarterstaff","srd52.weapon-plus-1-rapier","srd52.weapon-plus-1-scimitar","srd52.weapon-plus-1-shortbow","srd52.weapon-plus-1-shortsword","srd52.weapon-plus-1-trident","srd52.weapon-plus-1-war-pick","srd52.weapon-plus-1-warhammer","srd52.weapon-plus-1-whip","srd52.weapon-plus-2-battleaxe","srd52.weapon-plus-2-blowgun","srd52.weapon-plus-2-dagger","srd52.weapon-plus-2-flail","srd52.weapon-plus-2-glaive","srd52.weapon-plus-2-greataxe","srd52.weapon-plus-2-greatclub","srd52.weapon-plus-2-greatsword","srd52.weapon-plus-2-halberd","srd52.weapon-plus-2-hand-crossbow","srd52.weapon-plus-2-handaxe","srd52.weapon-plus-2-heavy-crossbow","srd52.weapon-plus-2-javelin","srd52.weapon-plus-2-lance","srd52.weapon-plus-2-light-crossbow","srd52.weapon-plus-2-light-hammer","srd52.weapon-plus-2-longbow","srd52.weapon-plus-2-longsword","srd52.weapon-plus-2-mace","srd52.weapon-plus-2-maul","srd52.weapon-plus-2-morningstar","srd52.weapon-plus-2-pike","srd52.weapon-plus-2-quarterstaff","srd52.weapon-plus-2-rapier","srd52.weapon-plus-2-scimitar","srd52.weapon-plus-2-shortbow","srd52.weapon-plus-2-shortsword","srd52.weapon-plus-2-trident","srd52.weapon-plus-2-war-pick","srd52.weapon-plus-2-warhammer","srd52.weapon-plus-2-whip","srd52.weapon-plus-3-battleaxe","srd52.weapon-plus-3-blowgun","srd52.weapon-plus-3-dagger","srd52.weapon-plus-3-flail","srd52.weapon-plus-3-glaive","srd52.weapon-plus-3-greataxe","srd52.weapon-plus-3-greatclub","srd52.weapon-plus-3-greatsword","srd52.weapon-plus-3-halberd","srd52.weapon-plus-3-hand-crossbow","srd52.weapon-plus-3-handaxe","srd52.weapon-plus-3-heavy-crossbow","srd52.weapon-plus-3-javelin","srd52.weapon-plus-3-lance","srd52.weapon-plus-3-light-crossbow","srd52.weapon-plus-3-light-hammer","srd52.weapon-plus-3-longbow","srd52.weapon-plus-3-longsword","srd52.weapon-plus-3-mace","srd52.weapon-plus-3-maul","srd52.weapon-plus-3-morningstar","srd52.weapon-plus-3-pike","srd52.weapon-plus-3-quarterstaff","srd52.weapon-plus-3-rapier","srd52.weapon-plus-3-scimitar","srd52.weapon-plus-3-shortbow","srd52.weapon-plus-3-shortsword","srd52.weapon-plus-3-trident","srd52.weapon-plus-3-war-pick","srd52.weapon-plus-3-warhammer","srd52.weapon-plus-3-whip","srd52.well-of-many-worlds","srd52.whip","srd52.wind-fan","srd52.winged-boots","srd52.wings-of-flying"]);
assert.equal(api.professionOfficialReferenceRecipes.filter(r=>r.referenceOnly).length,10);
assert.equal(new Set([...api.professionRecipes,...api.professionOfficialReferenceRecipes.filter(r=>r.referenceOnly)].map(r=>r.id)).size,956,"956 distinct recipes");
assert(api.professionOfficialGearRecipes.every(r=>r.referenceOnly&&r.mode==="official"&&/官方/.test(r.sourceLabel)&&!api.professionRecipes.some(x=>x.id===r.id)),"gear reference-only, not craftable/tracked");
assert.deepEqual(api.professionOfficialRecipes.find(r=>r.id==="srd52.antitoxin").tools,["草藥工具","釀酒工具"]);
const plate=api.professionOfficialRecipes.find(r=>r.id==="srd52.plate-armor");
assert.equal(plate.hours,1200);assert.equal(api.professionMaterials.find(m=>m.id===plate.ingredients[0].id).gpValue,750);
const mids=new Set(api.professionMaterials.map(m=>m.id));
assert.equal(mids.size,api.professionMaterials.length,"unique material ids");
assert.equal(new Set(api.professionRecipes.map(r=>r.id)).size,api.professionRecipes.length,"unique recipe ids");
for(const r of api.professionRecipes){
  assert(r.ingredients.length>=1&&r.hours>=1&&r.effect&&r.tools.length,r.id);
  for(const i of r.ingredients)assert(mids.has(i.id),r.id+" missing "+i.id);
  if(r.mode==="trial")assert.match(r.sourceLabel,/房規/,r.id);
  if(r.mode==="official")assert.match(r.sourceLabel,/官方/,r.id);
}
// House catalog projection: primary alchemy at PB2 sees common alchemy + official
const house=api.projectProfessionRecipeCatalog({ruleset:"2024",profile:api.PROFILE,selection:{primary:"alchemy",secondary:"cooking"},totalLevel:1,proficiencyBonus:2,recipes:api.professionRecipes,materials:api.professionMaterials});
assert(house.ok&&house.recipes.length>=15,"house visible "+house.recipes.length);
assert(house.recipes.every(r=>r.mode==="official"||["alchemy","cooking"].includes(r.profession)));
assert(house.materials.length>=60);
// General 2024 sees official only
const general=api.projectProfessionRecipeCatalog({ruleset:"2024",profile:null,selection:null,totalLevel:1,proficiencyBonus:2,recipes:api.professionRecipes,materials:api.professionMaterials});
assert.deepEqual(general.recipes.map(r=>r.id).sort(),["phb24.scribe.arcane-gate","phb24.scribe.arcane-vigor","phb24.scribe.arms-of-hadar","phb24.scribe.aura-of-purity","phb24.scribe.aura-of-vitality","phb24.scribe.banishing-smite","phb24.scribe.beast-sense","phb24.scribe.blade-ward","phb24.scribe.blinding-smite","phb24.scribe.circle-of-power","phb24.scribe.compelled-duel","phb24.scribe.crown-of-madness","phb24.scribe.crusaders-mantle","phb24.scribe.destructive-wave","phb24.scribe.elemental-weapon","phb24.scribe.fount-of-moonlight","phb24.scribe.grasping-vine","phb24.scribe.hail-of-thorns","phb24.scribe.lightning-arrow","phb24.scribe.magic-weapon","phb24.scribe.mind-sliver","phb24.scribe.ottos-irresistible-dance","phb24.scribe.power-word-fortify","phb24.scribe.shining-smite","phb24.scribe.staggering-smite","phb24.scribe.synaptic-static","phb24.scribe.thunderclap","phb24.scribe.thunderous-smite","phb24.scribe.toll-the-dead","phb24.scribe.vicious-mockery","phb24.scribe.wrathful-smite","srd52.1-wand-of-the-war-mage","srd52.2-wand-of-the-war-mage","srd52.3-wand-of-the-war-mage","srd52.acid","srd52.alchemists-fire","srd52.amulet-of-health","srd52.amulet-of-proof-against-detection-and-location","srd52.amulet-of-the-planes","srd52.antitoxin","srd52.apparatus-of-kwalish","srd52.arcane-focus-crystal","srd52.arcane-focus-orb","srd52.arcane-focus-rod","srd52.arcane-focus-staff","srd52.arcane-focus-wand","srd52.armor-plus-1-breastplate","srd52.armor-plus-1-chain-mail","srd52.armor-plus-1-chain-shirt","srd52.armor-plus-1-half-plate","srd52.armor-plus-1-hide-armor","srd52.armor-plus-1-leather-armor","srd52.armor-plus-1-padded-armor","srd52.armor-plus-1-plate-armor","srd52.armor-plus-1-ring-mail","srd52.armor-plus-1-scale-mail","srd52.armor-plus-1-splint-armor","srd52.armor-plus-1-studded-leather-armor","srd52.armor-plus-2-breastplate","srd52.armor-plus-2-chain-mail","srd52.armor-plus-2-chain-shirt","srd52.armor-plus-2-half-plate","srd52.armor-plus-2-hide-armor","srd52.armor-plus-2-leather-armor","srd52.armor-plus-2-padded-armor","srd52.armor-plus-2-plate-armor","srd52.armor-plus-2-ring-mail","srd52.armor-plus-2-scale-mail","srd52.armor-plus-2-splint-armor","srd52.armor-plus-2-studded-leather-armor","srd52.armor-plus-3-breastplate","srd52.armor-plus-3-chain-mail","srd52.armor-plus-3-chain-shirt","srd52.armor-plus-3-half-plate","srd52.armor-plus-3-hide-armor","srd52.armor-plus-3-leather-armor","srd52.armor-plus-3-padded-armor","srd52.armor-plus-3-plate-armor","srd52.armor-plus-3-ring-mail","srd52.armor-plus-3-scale-mail","srd52.armor-plus-3-splint-armor","srd52.armor-plus-3-studded-leather-armor","srd52.backpack","srd52.bag-of-devouring","srd52.bag-of-holding","srd52.bag-of-tricks-gray","srd52.bag-of-tricks-rust","srd52.bag-of-tricks-tan","srd52.ball-bearings","srd52.barding-breastplate","srd52.barding-chain-mail","srd52.barding-chain-shirt","srd52.barding-half-plate","srd52.barding-hide-armor","srd52.barding-leather-armor","srd52.barding-padded-armor","srd52.barding-plate-armor","srd52.barding-ring-mail","srd52.barding-scale-mail","srd52.barding-splint-armor","srd52.barding-studded-leather-armor","srd52.barrel","srd52.basic-poison","srd52.basket","srd52.battleaxe","srd52.bead-of-force","srd52.bead-of-nourishment","srd52.bedroll","srd52.bell","srd52.belt-of-cloud-giant-strength","srd52.belt-of-dwarvenkind","srd52.belt-of-fire-giant-strength","srd52.belt-of-frost-giant-strength","srd52.belt-of-hill-giant-strength","srd52.belt-of-stone-giant-strength","srd52.belt-of-storm-giant-strength","srd52.blanket","srd52.block-and-tackle","srd52.blowgun","srd52.boots-of-elvenkind","srd52.boots-of-levitation","srd52.boots-of-speed","srd52.boots-of-striding-and-springing","srd52.boots-of-the-winterlands","srd52.bowl-of-commanding-water-elementals","srd52.bracers-of-archery","srd52.bracers-of-defense","srd52.brazier-of-commanding-fire-elementals","srd52.breastplate","srd52.brooch-of-shielding","srd52.broom-of-flying","srd52.bucket","srd52.bullseye-lantern","srd52.caltrops","srd52.cape-of-the-mountebank","srd52.carpet-of-flying-3-ft-5-ft","srd52.carpet-of-flying-4-ft-6-ft","srd52.carpet-of-flying-5-ft-7-ft","srd52.carpet-of-flying-6-ft-9-ft","srd52.censer-of-controlling-air-elementals","srd52.chain","srd52.chain-mail","srd52.chain-shirt","srd52.chest","srd52.circlet-of-blasting","srd52.climbers-kit","srd52.cloak-of-arachnida","srd52.cloak-of-displacement","srd52.cloak-of-elvenkind","srd52.cloak-of-invisibility","srd52.cloak-of-protection","srd52.cloak-of-the-bat","srd52.cloak-of-the-manta-ray","srd52.component-pouch","srd52.costume","srd52.crossbow-bolt-case","srd52.crowbar","srd52.crystal-ball","srd52.crystal-ball-of-mind-reading","srd52.crystal-ball-of-telepathy","srd52.crystal-ball-of-true-seeing","srd52.cube-of-force","srd52.cubic-gate","srd52.daern-s-instant-fortress","srd52.dagger","srd52.dagger-of-venom","srd52.decanter-of-endless-water","srd52.dimensional-shackles","srd52.druidic-focus-mistletoe","srd52.druidic-focus-staff","srd52.druidic-focus-yew-wand","srd52.dust-of-disappearance","srd52.dust-of-sneezing-and-choking","srd52.elemental-gem-blue-sapphire","srd52.elemental-gem-emerald","srd52.elemental-gem-red-corundum","srd52.elemental-gem-yellow-diamond","srd52.elixir-of-health","srd52.eversmoking-bottle","srd52.eyes-of-charming","srd52.eyes-of-minute-seeing","srd52.eyes-of-the-eagle","srd52.figurine-of-wondrous-power-bronze-griffon","srd52.figurine-of-wondrous-power-ebony-fly","srd52.figurine-of-wondrous-power-golden-lions","srd52.figurine-of-wondrous-power-ivory-goats","srd52.figurine-of-wondrous-power-marble-elephant","srd52.figurine-of-wondrous-power-obsidian-steed","srd52.figurine-of-wondrous-power-onyx-dog","srd52.figurine-of-wondrous-power-serpentine-owl","srd52.figurine-of-wondrous-power-silver-raven","srd52.fine-clothes","srd52.flail","srd52.flask","srd52.folding-boat","srd52.gauntlets-of-ogre-power","srd52.gem-of-brightness","srd52.gem-of-seeing","srd52.glaive","srd52.glass-bottle","srd52.gloves-of-missile-snaring","srd52.gloves-of-swimming-and-climbing","srd52.gloves-of-thievery","srd52.goggles-of-night","srd52.grappling-hook","srd52.greataxe","srd52.greatclub","srd52.greatsword","srd52.halberd","srd52.half-plate","srd52.hand-crossbow","srd52.handaxe","srd52.hat-of-disguise","srd52.headband-of-intellect","srd52.healers-kit","srd52.heavy-crossbow","srd52.helm-of-comprehending-languages","srd52.helm-of-telepathy","srd52.helm-of-teleportation","srd52.heward-s-handy-haversack","srd52.hide-armor","srd52.holy-symbol-amulet","srd52.holy-symbol-emblem","srd52.holy-symbol-reliquary","srd52.hooded-lantern","srd52.horn-of-blasting","srd52.horn-of-valhalla-brass","srd52.horn-of-valhalla-bronze","srd52.horn-of-valhalla-iron","srd52.horn-of-valhalla-silver","srd52.horseshoes-of-a-zephyr","srd52.horseshoes-of-speed","srd52.hunting-trap","srd52.immovable-rod","srd52.ink","srd52.ink-pen","srd52.ioun-stone-agility","srd52.ioun-stone-awareness","srd52.ioun-stone-fortitude","srd52.ioun-stone-insight","srd52.ioun-stone-intellect","srd52.ioun-stone-leadership","srd52.ioun-stone-mastery","srd52.ioun-stone-protection","srd52.ioun-stone-regeneration","srd52.ioun-stone-strength","srd52.ioun-stone-sustenance","srd52.iron-bands-of-bilarro","srd52.iron-flask","srd52.iron-pot","srd52.iron-spikes","srd52.javelin","srd52.jug","srd52.ladder","srd52.lamp","srd52.lance","srd52.lantern-of-revealing","srd52.leather-armor","srd52.light-crossbow","srd52.light-hammer","srd52.lock","srd52.longbow","srd52.longsword","srd52.mace","srd52.mace-of-smiting","srd52.magnifying-glass","srd52.manacles","srd52.mantle-of-spell-resistance","srd52.manual-of-bodily-health","srd52.manual-of-gainful-exercise","srd52.manual-of-quickness-of-action","srd52.map","srd52.map-scroll-case","srd52.maul","srd52.medallion-of-thoughts","srd52.mirror","srd52.mirror-of-life-trapping","srd52.morningstar","srd52.necklace-of-adaptation","srd52.net","srd52.oil-of-etherealness","srd52.oil-of-sharpness","srd52.oil-of-slipperiness","srd52.padded-armor","srd52.paper","srd52.parchment","srd52.pearl-of-power","srd52.perfume","srd52.periapt-of-health","srd52.periapt-of-proof-against-poison","srd52.periapt-of-wound-closure","srd52.philter-of-love","srd52.pike","srd52.pipes-of-haunting","srd52.pipes-of-the-sewers","srd52.plate-armor","srd52.pole","srd52.portable-hole","srd52.portable-ram","srd52.potion-of-acid-resistance","srd52.potion-of-animal-friendship","srd52.potion-of-clairvoyance","srd52.potion-of-climbing","srd52.potion-of-cloud-giant-strength","srd52.potion-of-cold-resistance","srd52.potion-of-diminution","srd52.potion-of-fire-giant-strength","srd52.potion-of-fire-resistance","srd52.potion-of-flying","srd52.potion-of-force-resistance","srd52.potion-of-frost-giant-strength","srd52.potion-of-gaseous-form","srd52.potion-of-greater-healing","srd52.potion-of-growth","srd52.potion-of-healing","srd52.potion-of-heroism","srd52.potion-of-hill-giant-strength","srd52.potion-of-invisibility","srd52.potion-of-invulnerability","srd52.potion-of-lightning-resistance","srd52.potion-of-longevity","srd52.potion-of-mind-reading","srd52.potion-of-necrotic-resistance","srd52.potion-of-poison","srd52.potion-of-poison-resistance","srd52.potion-of-psychic-resistance","srd52.potion-of-radiant-resistance","srd52.potion-of-speed","srd52.potion-of-stone-giant-strength","srd52.potion-of-storm-giant-strength","srd52.potion-of-superior-healing","srd52.potion-of-supreme-healing","srd52.potion-of-thunder-resistance","srd52.potion-of-vitality","srd52.potion-of-water-breathing","srd52.pouch","srd52.quaal-s-feather-token-anchor","srd52.quaal-s-feather-token-bird","srd52.quaal-s-feather-token-fan","srd52.quaal-s-feather-token-swan-boat","srd52.quaal-s-feather-token-tree","srd52.quaal-s-feather-token-whip","srd52.quarterstaff","srd52.quiver","srd52.quiver-of-ehlonna","srd52.rapier","srd52.rations","srd52.ring-mail","srd52.ring-of-acid-resistance","srd52.ring-of-cold-resistance","srd52.ring-of-djinni-summoning","srd52.ring-of-elemental-command-air","srd52.ring-of-elemental-command-earth","srd52.ring-of-elemental-command-fire","srd52.ring-of-elemental-command-water","srd52.ring-of-evasion","srd52.ring-of-feather-falling","srd52.ring-of-fire-resistance","srd52.ring-of-force-resistance","srd52.ring-of-free-action","srd52.ring-of-invisibility","srd52.ring-of-jumping","srd52.ring-of-lightning-resistance","srd52.ring-of-mind-shielding","srd52.ring-of-necrotic-resistance","srd52.ring-of-poison-resistance","srd52.ring-of-protection","srd52.ring-of-psychic-resistance","srd52.ring-of-radiant-resistance","srd52.ring-of-regeneration","srd52.ring-of-shooting-stars","srd52.ring-of-spell-turning","srd52.ring-of-swimming","srd52.ring-of-telekinesis","srd52.ring-of-the-ram","srd52.ring-of-thunder-resistance","srd52.ring-of-warmth","srd52.ring-of-water-walking","srd52.ring-of-x-ray-vision","srd52.robe","srd52.robe-of-eyes","srd52.robe-of-scintillating-colors","srd52.robe-of-stars","srd52.robe-of-the-archmagi","srd52.rod-of-absorption","srd52.rod-of-alertness","srd52.rod-of-resurrection","srd52.rod-of-rulership","srd52.rod-of-security","srd52.rope","srd52.rope-of-climbing","srd52.rope-of-entanglement","srd52.scale-mail","srd52.scimitar","srd52.scribe.acid-splash","srd52.scribe.aid","srd52.scribe.alarm","srd52.scribe.alter-self","srd52.scribe.animal-friendship","srd52.scribe.animal-messenger","srd52.scribe.animal-shapes","srd52.scribe.animate-dead","srd52.scribe.animate-objects","srd52.scribe.antilife-shell","srd52.scribe.antimagic-field","srd52.scribe.arcane-eye","srd52.scribe.arcane-lock","srd52.scribe.aura-of-life","srd52.scribe.awaken","srd52.scribe.bane","srd52.scribe.banishment","srd52.scribe.barkskin","srd52.scribe.beacon-of-hope","srd52.scribe.befuddlement","srd52.scribe.bestow-curse","srd52.scribe.blade-barrier","srd52.scribe.bless","srd52.scribe.blight","srd52.scribe.blindness-deafness","srd52.scribe.blink","srd52.scribe.blur","srd52.scribe.burning-hands","srd52.scribe.call-lightning","srd52.scribe.calm-emotions","srd52.scribe.chain-lightning","srd52.scribe.charm-monster","srd52.scribe.charm-person","srd52.scribe.chill-touch","srd52.scribe.chromatic-orb","srd52.scribe.circle-of-death","srd52.scribe.cloudkill","srd52.scribe.color-spray","srd52.scribe.command","srd52.scribe.commune","srd52.scribe.commune-with-nature","srd52.scribe.comprehend-languages","srd52.scribe.compulsion","srd52.scribe.cone-of-cold","srd52.scribe.confusion","srd52.scribe.conjure-animals","srd52.scribe.conjure-celestial","srd52.scribe.conjure-elemental","srd52.scribe.conjure-fey","srd52.scribe.conjure-minor-elementals","srd52.scribe.conjure-woodland-beings","srd52.scribe.contact-other-plane","srd52.scribe.contagion","srd52.scribe.continual-flame","srd52.scribe.control-water","srd52.scribe.control-weather","srd52.scribe.counterspell","srd52.scribe.create-food-and-water","srd52.scribe.create-or-destroy-water","srd52.scribe.creation","srd52.scribe.cure-wounds","srd52.scribe.dancing-lights","srd52.scribe.darkness","srd52.scribe.darkvision","srd52.scribe.daylight","srd52.scribe.death-ward","srd52.scribe.delayed-blast-fireball","srd52.scribe.demiplane","srd52.scribe.detect-evil-and-good","srd52.scribe.detect-magic","srd52.scribe.detect-poison-and-disease","srd52.scribe.detect-thoughts","srd52.scribe.dimension-door","srd52.scribe.disguise-self","srd52.scribe.disintegrate","srd52.scribe.dispel-evil-and-good","srd52.scribe.dispel-magic","srd52.scribe.dissonant-whispers","srd52.scribe.divination","srd52.scribe.divine-favor","srd52.scribe.divine-smite","srd52.scribe.divine-word","srd52.scribe.dominate-beast","srd52.scribe.dominate-monster","srd52.scribe.dominate-person","srd52.scribe.dream","srd52.scribe.druidcraft","srd52.scribe.earthquake","srd52.scribe.eldritch-blast","srd52.scribe.elementalism","srd52.scribe.enhance-ability","srd52.scribe.enlarge-reduce","srd52.scribe.ensnaring-strike","srd52.scribe.entangle","srd52.scribe.enthrall","srd52.scribe.etherealness","srd52.scribe.expeditious-retreat","srd52.scribe.eyebite","srd52.scribe.fabricate","srd52.scribe.faerie-fire","srd52.scribe.false-life","srd52.scribe.fear","srd52.scribe.feather-fall","srd52.scribe.find-familiar","srd52.scribe.find-steed","srd52.scribe.find-traps","srd52.scribe.finger-of-death","srd52.scribe.fire-bolt","srd52.scribe.fire-shield","srd52.scribe.fire-storm","srd52.scribe.fireball","srd52.scribe.flame-blade","srd52.scribe.flame-strike","srd52.scribe.flaming-sphere","srd52.scribe.flesh-to-stone","srd52.scribe.fly","srd52.scribe.fog-cloud","srd52.scribe.forcecage","srd52.scribe.foresight","srd52.scribe.freedom-of-movement","srd52.scribe.gaseous-form","srd52.scribe.gate","srd52.scribe.geas","srd52.scribe.gentle-repose","srd52.scribe.giant-insect","srd52.scribe.glibness","srd52.scribe.globe-of-invulnerability","srd52.scribe.glyph-of-warding","srd52.scribe.goodberry","srd52.scribe.grease","srd52.scribe.greater-invisibility","srd52.scribe.greater-restoration","srd52.scribe.guardian-of-faith","srd52.scribe.guards-and-wards","srd52.scribe.guidance","srd52.scribe.guiding-bolt","srd52.scribe.gust-of-wind","srd52.scribe.hallow","srd52.scribe.hallucinatory-terrain","srd52.scribe.harm","srd52.scribe.haste","srd52.scribe.heal","srd52.scribe.healing-word","srd52.scribe.heat-metal","srd52.scribe.hellish-rebuke","srd52.scribe.heroism","srd52.scribe.hex","srd52.scribe.hold-monster","srd52.scribe.hold-person","srd52.scribe.holy-aura","srd52.scribe.hunters-mark","srd52.scribe.hypnotic-pattern","srd52.scribe.ice-knife","srd52.scribe.ice-storm","srd52.scribe.identify","srd52.scribe.illusory-script","srd52.scribe.incendiary-cloud","srd52.scribe.inflict-wounds","srd52.scribe.insect-plague","srd52.scribe.invisibility","srd52.scribe.jump","srd52.scribe.knock","srd52.scribe.lesser-restoration","srd52.scribe.levitate","srd52.scribe.light","srd52.scribe.lightning-bolt","srd52.scribe.locate-animals-or-plants","srd52.scribe.locate-creature","srd52.scribe.locate-object","srd52.scribe.longstrider","srd52.scribe.mage-armor","srd52.scribe.mage-hand","srd52.scribe.magic-circle","srd52.scribe.magic-missile","srd52.scribe.magic-mouth","srd52.scribe.major-image","srd52.scribe.mass-cure-wounds","srd52.scribe.mass-heal","srd52.scribe.mass-healing-word","srd52.scribe.mass-suggestion","srd52.scribe.maze","srd52.scribe.meld-into-stone","srd52.scribe.mending","srd52.scribe.message","srd52.scribe.meteor-swarm","srd52.scribe.mind-blank","srd52.scribe.mind-spike","srd52.scribe.minor-illusion","srd52.scribe.mirage-arcane","srd52.scribe.mirror-image","srd52.scribe.mislead","srd52.scribe.misty-step","srd52.scribe.modify-memory","srd52.scribe.moonbeam","srd52.scribe.move-earth","srd52.scribe.nondetection","srd52.scribe.pass-without-trace","srd52.scribe.passwall","srd52.scribe.phantasmal-force","srd52.scribe.phantasmal-killer","srd52.scribe.phantom-steed","srd52.scribe.planar-ally","srd52.scribe.planar-binding","srd52.scribe.plant-growth","srd52.scribe.poison-spray","srd52.scribe.polymorph","srd52.scribe.power-word-heal","srd52.scribe.power-word-kill","srd52.scribe.power-word-stun","srd52.scribe.prayer-of-healing","srd52.scribe.prestidigitation","srd52.scribe.prismatic-spray","srd52.scribe.prismatic-wall","srd52.scribe.produce-flame","srd52.scribe.programmed-illusion","srd52.scribe.protection-from-energy","srd52.scribe.protection-from-evil-and-good","srd52.scribe.protection-from-poison","srd52.scribe.purify-food-and-drink","srd52.scribe.raise-dead","srd52.scribe.ray-of-enfeeblement","srd52.scribe.ray-of-frost","srd52.scribe.ray-of-sickness","srd52.scribe.regenerate","srd52.scribe.reincarnate","srd52.scribe.remove-curse","srd52.scribe.resistance","srd52.scribe.resurrection","srd52.scribe.reverse-gravity","srd52.scribe.revivify","srd52.scribe.rope-trick","srd52.scribe.sacred-flame","srd52.scribe.sanctuary","srd52.scribe.scorching-ray","srd52.scribe.searing-smite","srd52.scribe.see-invisibility","srd52.scribe.seeming","srd52.scribe.sending","srd52.scribe.sequester","srd52.scribe.shapechange","srd52.scribe.shatter","srd52.scribe.shield","srd52.scribe.shield-of-faith","srd52.scribe.shillelagh","srd52.scribe.shocking-grasp","srd52.scribe.silence","srd52.scribe.silent-image","srd52.scribe.simulacrum","srd52.scribe.sleep","srd52.scribe.sleet-storm","srd52.scribe.slow","srd52.scribe.sorcerous-burst","srd52.scribe.spare-the-dying","srd52.scribe.speak-with-animals","srd52.scribe.speak-with-dead","srd52.scribe.speak-with-plants","srd52.scribe.spider-climb","srd52.scribe.spike-growth","srd52.scribe.spirit-guardians","srd52.scribe.spiritual-weapon","srd52.scribe.starry-wisp","srd52.scribe.stinking-cloud","srd52.scribe.stone-shape","srd52.scribe.stoneskin","srd52.scribe.storm-of-vengeance","srd52.scribe.suggestion","srd52.scribe.summon-dragon","srd52.scribe.sunbeam","srd52.scribe.sunburst","srd52.scribe.symbol","srd52.scribe.telekinesis","srd52.scribe.teleport","srd52.scribe.teleportation-circle","srd52.scribe.thaumaturgy","srd52.scribe.thunderwave","srd52.scribe.time-stop","srd52.scribe.tongues","srd52.scribe.transport-via-plants","srd52.scribe.tree-stride","srd52.scribe.true-polymorph","srd52.scribe.true-resurrection","srd52.scribe.true-seeing","srd52.scribe.tsunami","srd52.scribe.unseen-servant","srd52.scribe.vampiric-touch","srd52.scribe.vitriolic-sphere","srd52.scribe.wall-of-fire","srd52.scribe.wall-of-force","srd52.scribe.wall-of-ice","srd52.scribe.wall-of-stone","srd52.scribe.wall-of-thorns","srd52.scribe.water-breathing","srd52.scribe.water-walk","srd52.scribe.web","srd52.scribe.weird","srd52.scribe.wind-walk","srd52.scribe.wind-wall","srd52.scribe.wish","srd52.scribe.word-of-recall","srd52.scribe.zone-of-truth","srd52.sending-stones","srd52.shield-plus-1","srd52.shield-plus-2","srd52.shield-plus-3","srd52.shortbow","srd52.shortsword","srd52.shovel","srd52.signal-whistle","srd52.slippers-of-spider-climbing","srd52.sphere-of-annihilation","srd52.splint-armor","srd52.spyglass","srd52.staff-of-charming","srd52.staff-of-fire","srd52.staff-of-frost","srd52.staff-of-healing","srd52.staff-of-power","srd52.staff-of-striking","srd52.staff-of-swarming-insects","srd52.staff-of-the-magi","srd52.staff-of-the-python","srd52.staff-of-the-woodlands","srd52.staff-of-thunder-and-lightning","srd52.stone-of-controlling-earth-elementals","srd52.stone-of-good-luck","srd52.string","srd52.studded-leather-armor","srd52.talisman-of-the-sphere","srd52.tent","srd52.tinderbox","srd52.tome-of-clear-thought","srd52.tome-of-leadership-and-influence","srd52.tome-of-understanding","srd52.travelers-clothes","srd52.trident","srd52.vial","srd52.wand-of-binding","srd52.wand-of-enemy-detection","srd52.wand-of-fear","srd52.wand-of-fireballs","srd52.wand-of-lightning-bolts","srd52.wand-of-magic-detection","srd52.wand-of-magic-missiles","srd52.wand-of-paralysis","srd52.wand-of-polymorph","srd52.wand-of-secrets","srd52.wand-of-web","srd52.war-pick","srd52.warhammer","srd52.waterskin","srd52.weapon-plus-1-battleaxe","srd52.weapon-plus-1-blowgun","srd52.weapon-plus-1-dagger","srd52.weapon-plus-1-flail","srd52.weapon-plus-1-glaive","srd52.weapon-plus-1-greataxe","srd52.weapon-plus-1-greatclub","srd52.weapon-plus-1-greatsword","srd52.weapon-plus-1-halberd","srd52.weapon-plus-1-hand-crossbow","srd52.weapon-plus-1-handaxe","srd52.weapon-plus-1-heavy-crossbow","srd52.weapon-plus-1-javelin","srd52.weapon-plus-1-lance","srd52.weapon-plus-1-light-crossbow","srd52.weapon-plus-1-light-hammer","srd52.weapon-plus-1-longbow","srd52.weapon-plus-1-longsword","srd52.weapon-plus-1-mace","srd52.weapon-plus-1-maul","srd52.weapon-plus-1-morningstar","srd52.weapon-plus-1-pike","srd52.weapon-plus-1-quarterstaff","srd52.weapon-plus-1-rapier","srd52.weapon-plus-1-scimitar","srd52.weapon-plus-1-shortbow","srd52.weapon-plus-1-shortsword","srd52.weapon-plus-1-trident","srd52.weapon-plus-1-war-pick","srd52.weapon-plus-1-warhammer","srd52.weapon-plus-1-whip","srd52.weapon-plus-2-battleaxe","srd52.weapon-plus-2-blowgun","srd52.weapon-plus-2-dagger","srd52.weapon-plus-2-flail","srd52.weapon-plus-2-glaive","srd52.weapon-plus-2-greataxe","srd52.weapon-plus-2-greatclub","srd52.weapon-plus-2-greatsword","srd52.weapon-plus-2-halberd","srd52.weapon-plus-2-hand-crossbow","srd52.weapon-plus-2-handaxe","srd52.weapon-plus-2-heavy-crossbow","srd52.weapon-plus-2-javelin","srd52.weapon-plus-2-lance","srd52.weapon-plus-2-light-crossbow","srd52.weapon-plus-2-light-hammer","srd52.weapon-plus-2-longbow","srd52.weapon-plus-2-longsword","srd52.weapon-plus-2-mace","srd52.weapon-plus-2-maul","srd52.weapon-plus-2-morningstar","srd52.weapon-plus-2-pike","srd52.weapon-plus-2-quarterstaff","srd52.weapon-plus-2-rapier","srd52.weapon-plus-2-scimitar","srd52.weapon-plus-2-shortbow","srd52.weapon-plus-2-shortsword","srd52.weapon-plus-2-trident","srd52.weapon-plus-2-war-pick","srd52.weapon-plus-2-warhammer","srd52.weapon-plus-2-whip","srd52.weapon-plus-3-battleaxe","srd52.weapon-plus-3-blowgun","srd52.weapon-plus-3-dagger","srd52.weapon-plus-3-flail","srd52.weapon-plus-3-glaive","srd52.weapon-plus-3-greataxe","srd52.weapon-plus-3-greatclub","srd52.weapon-plus-3-greatsword","srd52.weapon-plus-3-halberd","srd52.weapon-plus-3-hand-crossbow","srd52.weapon-plus-3-handaxe","srd52.weapon-plus-3-heavy-crossbow","srd52.weapon-plus-3-javelin","srd52.weapon-plus-3-lance","srd52.weapon-plus-3-light-crossbow","srd52.weapon-plus-3-light-hammer","srd52.weapon-plus-3-longbow","srd52.weapon-plus-3-longsword","srd52.weapon-plus-3-mace","srd52.weapon-plus-3-maul","srd52.weapon-plus-3-morningstar","srd52.weapon-plus-3-pike","srd52.weapon-plus-3-quarterstaff","srd52.weapon-plus-3-rapier","srd52.weapon-plus-3-scimitar","srd52.weapon-plus-3-shortbow","srd52.weapon-plus-3-shortsword","srd52.weapon-plus-3-trident","srd52.weapon-plus-3-war-pick","srd52.weapon-plus-3-warhammer","srd52.weapon-plus-3-whip","srd52.well-of-many-worlds","srd52.whip","srd52.wind-fan","srd52.winged-boots","srd52.wings-of-flying"]);
assert.equal(general.materials.length,548);
assert.equal(general.recipes.find(r=>r.id==="srd52.iron-pot").english,"Iron Pot");
// Custom-output craft plan (cooking) deducts atomically
const stew=api.professionRecipes.find(r=>r.id==="house.recipe.game-stew");
const gear={professionMaterials24:Object.fromEntries(stew.ingredients.map(i=>[i.id,i.quantity]))};
const plan=api.planProfessionCraft({ruleset:"2024",profile:api.PROFILE,selection:{primary:"cooking",secondary:"alchemy"},totalLevel:1,proficiencyBonus:2,gear,recipeId:stew.id,toolProficiencies:["炊具"],heldTools:["炊具"],gmConfirmed:true,completedHours:stew.hours});
assert(plan.ok,JSON.stringify(plan));assert.equal(plan.output.kind,"custom");assert.deepEqual(plan.gear.professionMaterials24,{});
// Original material identities are stable; new rows must never reorder or bind them by position.
assert.deepEqual(api.professionOfficialRecipes.slice(0,2).map(r=>[r.id,r.ingredients[0].id]),[["srd52.potion-of-healing","srd52.raw-materials.healing-potion"],["srd52.antitoxin","srd52.raw-materials.antitoxin"]]);
assert.deepEqual(api.professionOfficialMaterials.slice(0,2).map(m=>m.id),["srd52.raw-materials.healing-potion","srd52.raw-materials.antitoxin"]);
// Official antitoxin custom output for general character
const anti=api.professionRecipes.find(r=>r.id==="srd52.antitoxin");
const plan2=api.planProfessionCraft({ruleset:"2024",profile:null,selection:null,totalLevel:1,proficiencyBonus:2,gear:{professionMaterials24:{"srd52.raw-materials.antitoxin":1}},recipeId:anti.id,toolProficiencies:["草藥工具"],heldTools:["草藥工具"],timeConfirmed:true,completedHours:40});
assert(plan2.ok&&plan2.output.name==="解毒劑",JSON.stringify(plan2));
// Promote three already indexed SRD equipment recipes; one canonical ID each.
for(const [slug,tool,weight] of [["backpack","皮匠工具",5],["barrel","木匠工具",70],["iron-pot","鐵匠工具",10],["glass-bottle","玻璃工具",2],["crowbar","鐵匠工具",5],["grappling-hook","鐵匠工具",4],["manacles","修補工具",6],["shovel","修補工具",5],["travelers-clothes","織布工具",4],["tent","織布工具",20]]){
 const id="srd52."+slug,r=api.professionRecipes.find(x=>x.id===id);
 assert(r&&!r.referenceOnly,id);assert.equal(r.hours,8);assert.deepEqual(r.tools,[tool]);
 assert.equal(r.output.weightLb,weight);assert.equal(r.output.kind,"custom");
 const mid=r.ingredients[0].id;
 assert.equal(api.professionMaterials.find(x=>x.id===mid).gpValue,1);
 assert.equal(api.professionOfficialReferenceRecipes.filter(x=>x.id===id).length,1);
 const args={ruleset:"2024",profile:null,selection:null,totalLevel:1,proficiencyBonus:2,gear:{professionMaterials24:{[mid]:1}},recipeId:id,toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:8};
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
 assert.equal(api.planProfessionCraft({...args,completedHours:7}).reason,"time-confirmation-required");
 const done=api.planProfessionCraft(args);assert(done.ok);assert.equal(done.output.weightLb,weight);assert.deepEqual(done.gear.professionMaterials24,{});
}
// SRD pp.95–103: variable price, hours, weight. Multi-hour logging preserves exact work and material guards.
for(const [slug,tool,weight,gp,hours] of [["ink","書法工具",0,5,8],["lock","修補工具",1,5,8],["bullseye-lantern","修補工具",2,5,8],["magnifying-glass","玻璃工具",0,50,80],["spyglass","玻璃工具",1,500,800]]){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);
 assert(r&&r.hours===hours,id);assert.deepEqual(r.tools,[tool]);assert.equal(r.output.weightLb,weight);
 const mid=r.ingredients[0].id,m=api.professionMaterials.find(x=>x.id===mid);
 assert.equal(m.gpValue,gp);assert(m.name.includes(String(gp)+" GP"));
 assert.equal(api.professionOfficialReferenceRecipes.filter(x=>x.id===id).length,1);
 const args={ruleset:"2024",profile:null,selection:null,totalLevel:1,proficiencyBonus:2,gear:{professionMaterials24:{[mid]:1}},recipeId:id,toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours};
 assert.equal(api.planProfessionCraft({...args,completedHours:hours-1}).reason,"time-confirmation-required");
 const job=api.updateProfessionWork(args,"start");assert.equal(job.professionWork24[id],0);
 const work={...args,gear:job};
 for(const invalid of [0,-1,1.5,hours+1,"8",NaN])assert.equal(api.updateProfessionWork({...work,loggedHours:invalid},"hours"),null);
 assert.equal(api.updateProfessionWork({...work,heldTools:[],loggedHours:hours},"hours"),null);
 const partial=api.updateProfessionWork({...work,loggedHours:hours-1},"hours");assert(partial);assert.equal(partial.professionWork24[id],hours-1);assert.equal(partial.professionMaterials24[mid],1);
 assert.equal(api.updateProfessionWork({...work,gear:partial,loggedHours:2},"hours"),null);
 assert.equal(api.finishProfessionWork({...work,gear:partial}).reason,"work-incomplete");
 const full=api.updateProfessionWork({...work,gear:partial,loggedHours:1},"hours");assert.equal(full.professionWork24[id],hours);
 const done=api.finishProfessionWork({...work,gear:full});assert(done.ok);assert.deepEqual(done.gear.professionMaterials24,{});assert.deepEqual(done.gear.professionHistory24,[{recipeId:id,hours,quantity:1}]);
}
// SRD 206–207,235–236: these grant effects, not casting a spell.
for(const [slug,hours,gp,rarity] of [["climbing",20,25,"common"],["growth",40,100,"uncommon"],["water-breathing",40,100,"uncommon"],["clairvoyance",200,1000,"rare"],["diminution",200,1000,"rare"],["gaseous-form",200,1000,"rare"],["heroism",200,1000,"rare"],["invisibility",200,1000,"rare"],["invulnerability",200,1000,"rare"],["mind-reading",200,1000,"rare"],["flying",500,10000,"veryRare"],["longevity",500,10000,"veryRare"],["speed",500,10000,"veryRare"],["vitality",500,10000,"veryRare"]]){
 const id="srd52.potion-of-"+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);
 assert(r);assert.equal(r.hours,hours);assert.equal(r.rarity,rarity);assert.deepEqual(r.skills,["奧秘"]);assert.equal(r.output.id,"potion-of-"+slug+"|xdmg");assert.equal(r.output.kind,"magic");
 const mid=r.ingredients[0].id;assert.equal(api.professionMaterials.find(x=>x.id===mid).gpValue,gp);
 const args={ruleset:"2024",profile:null,selection:null,totalLevel:1,proficiencyBonus:2,gear:{professionMaterials24:{[mid]:1}},recipeId:id,skillProficiencies:["奧秘"],toolProficiencies:["草藥工具"],heldTools:["草藥工具"],timeConfirmed:true,completedHours:hours};
 assert.equal(api.planProfessionCraft({...args,skillProficiencies:[]}).reason,"skill-required");
 assert.equal(api.updateProfessionWork({...args,skillProficiencies:[]},"start"),null);
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
 assert.equal(api.planProfessionCraft({...args,completedHours:hours-1}).reason,"time-confirmation-required");
 const done=api.planProfessionCraft(args);assert(done.ok);assert.equal(done.outputId,r.output.id);assert.deepEqual(done.gear.professionMaterials24,{});
 const houseArgs={...args,profile:api.PROFILE,selection:{primary:"cooking",secondary:"gathering"}};assert(api.planProfessionCraft(houseArgs).ok,"official magic item has no house rank prerequisite");
}
// SRD pp.92–94,103: normal armor uses native equip ids, no fake shop payment.
for(const [slug,canonical,tool,gp] of [["leather-armor","皮甲","皮匠工具",10],["hide-armor","獸皮甲","皮匠工具",10],["chain-shirt","鍊甲衫","鐵匠工具",50],["scale-mail","鱗甲","鐵匠工具",50],["breastplate","胸甲","鐵匠工具",400],["half-plate","半身板甲","鐵匠工具",750],["ring-mail","環甲","鐵匠工具",30],["splint-armor","板條甲","鐵匠工具",200],["plate-armor","全身板甲","鐵匠工具",1500]]){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id),material=api.professionMaterials.find(x=>x.id===r.ingredients[0].id);
 assert.equal(r.output.kind,"equipment");assert.equal(r.output.id,"a:"+canonical);assert.deepEqual(r.tools,[tool]);assert.equal(r.hours,Math.ceil(gp/10)*8);assert.equal(material.gpValue,gp/2);
 const args={ruleset:"2024",gear:{professionMaterials24:{[material.id]:1}},recipeId:id,toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:r.hours,totalLevel:1,proficiencyBonus:2};
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
 const done=api.planProfessionCraft(args);assert(done.ok);assert.equal(done.outputId,"a:"+canonical);assert.deepEqual(done.gear.professionMaterials24,{});
}
for(const [slug,name,english,tools,price,coin] of [["dagger", "匕首", "Dagger", ["鐵匠工具"], 2, "GP"], ["light-hammer", "輕錘", "Light Hammer", ["鐵匠工具"], 2, "GP"], ["battleaxe", "戰斧", "Battleaxe", ["鐵匠工具"], 10, "GP"], ["flail", "連枷", "Flail", ["鐵匠工具"], 10, "GP"], ["glaive", "長柄斧", "Glaive", ["鐵匠工具"], 20, "GP"], ["greataxe", "巨斧", "Greataxe", ["鐵匠工具"], 30, "GP"], ["greatsword", "巨劍", "Greatsword", ["鐵匠工具"], 50, "GP"], ["halberd", "戟", "Halberd", ["鐵匠工具"], 20, "GP"], ["lance", "騎槍", "Lance", ["鐵匠工具"], 10, "GP"], ["maul", "巨錘", "Maul", ["鐵匠工具"], 10, "GP"], ["shortsword", "短劍", "Shortsword", ["鐵匠工具"], 10, "GP"], ["heavy-crossbow", "重弩", "Heavy Crossbow", ["木雕工具"], 50, "GP"], ["longbow", "長弓", "Longbow", ["木雕工具"], 50, "GP"], ["blowgun", "吹箭筒", "Blowgun", ["木雕工具"], 10, "GP"], ["whip", "鞭", "Whip", ["皮匠工具"], 2, "GP"], ["greatclub", "巨棒", "Greatclub", ["木匠工具", "木雕工具"], 2, "SP"], ["quarterstaff", "木杖", "Quarterstaff", ["木匠工具", "木雕工具"], 2, "SP"]]){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id),m=api.professionMaterials.find(x=>x.id===r.ingredients[0].id);
 assert.equal(r.output.id,"w:"+name);assert.equal(r.output.kind,"equipment");assert.deepEqual(r.tools,tools);assert.equal(r.hours,Math.ceil(price/(coin==="SP"?100:10))*8);assert.equal(m.gpValue,price/(coin==="SP"?20:2));assert(m.name.includes(price/2+" "+coin));
 for(const tool of tools){
  const args={ruleset:"2024",gear:{professionMaterials24:{[m.id]:1}},recipeId:id,toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:r.hours,totalLevel:1,proficiencyBonus:2};
  assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
  assert.equal(api.planProfessionCraft({...args,completedHours:r.hours-1}).reason,"time-confirmation-required");
  const done=api.planProfessionCraft(args);assert(done.ok);assert.equal(done.outputId,"w:"+name);assert.deepEqual(done.gear.professionMaterials24,{});
 }
}
for(const [slug,name,english,profession,tool,weight,effect,price,coin] of [["paper", "紙", "Paper", "crafting", "鍊金工具", 0, "一張約可手寫250字；由GM裁定。", 2, "SP"], ["portable-ram", "便攜式攻城槌", "Portable Ram", "crafting", "木匠工具", 35, "遊戲內破門的力量檢定有專屬加值，可由另一名角色協助；由GM裁定，不自動改變角色數值。", 4, "GP"], ["waterskin", "水袋", "Waterskin", "crafting", "皮匠工具", 5, "容量4品脫；資料列重量為裝滿時5磅。製作不會登記水量，實際負重可由玩家調整。", 2, "SP"], ["flask", "扁瓶", "Flask", "crafting", "修補工具", 1, "容量1品脫；由GM裁定。", 2, "CP"], ["basket", "籃子", "Basket", "crafting", "織布工具", 2, "容量40磅且不超過2立方呎；由GM裁定。", 4, "SP"], ["ink-pen", "墨水筆", "Ink Pen", "crafting", "木雕工具", 0, "配合墨水書寫或繪畫。", 2, "CP"], ["jug", "陶壺", "Jug", "crafting", "陶匠工具", 4, "容量1加侖；由GM裁定。", 2, "CP"]]){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id),m=api.professionMaterials.find(x=>x.id===r.ingredients[0].id);
 assert.equal(r.output.name,name);assert.equal(r.output.kind,"custom");assert.equal(r.output.weightLb,weight);assert.deepEqual(r.tools,[tool]);assert.equal(r.hours,8);assert.equal(m.gpValue,price/({GP:2,SP:20,CP:200}[coin]));assert(m.name.includes(price/2+" "+coin));
 const args={ruleset:"2024",gear:{professionMaterials24:{[m.id]:1}},recipeId:id,toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:8,totalLevel:1,proficiencyBonus:2};
 assert.equal(api.planProfessionCraft({...args,heldTools:[]}).reason,"tool-required");
 assert.equal(api.planProfessionCraft({...args,completedHours:7}).reason,"time-confirmation-required");
 const done=api.planProfessionCraft(args);assert(done.ok);assert.deepEqual(done.gear.professionMaterials24,{});
}
console.log("PASS craft mass catalog",api.professionRecipes.length,"recipes",api.professionMaterials.length,"materials",byProf,byRarity,byMode);
