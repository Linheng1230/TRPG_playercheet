"use strict";
const assert=require("node:assert/strict"),api=require("../assets/house-rules-p0-5r.js"),fs=require("node:fs"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8"),start=html.indexOf("const preparedForCraft=id=>"),end=html.indexOf("const craftSpellLabel=",start);assert(start>=0&&end>start);
const expression=html.slice(start,end).trim().replace(/^const preparedForCraft=/,"").replace(/;$/,"");
const spells=[
 {identifier:"dancing-lights",n:"舞光術",lv:0,cls:"BSW"},
 {identifier:"light",n:"光亮術",lv:0,cls:"BCSW"},
 {identifier:"mage-hand",n:"法師之手",lv:0,cls:"BSKW"},
 {identifier:"faerie-fire",n:"妖火",lv:1,cls:"BD"},
 {identifier:"detect-magic",n:"偵測魔法",lv:1,cls:"BDW"},
 {identifier:"guidance",n:"神導術",lv:0,cls:"CD"}
];
const S={ruleset:"2024",level:4,cantrips:new Set(),prepared:new Set(),gear:{magicItems:[{id:"ring-of-shooting-stars|xdmg",qty:1}]}};
let ci={code:"B",cant:3,max:2},grants=[],featGrants=[];
const preparedForCraft=new Function("S","spells2024ForMode","castInfo","normalizeSpellName2024","grantedSpells2024","spellGrantFeats","featId5R","houseCompensationChoiceReady","classFeatureGrantedSpells2024","warlockTomeCantrips2024","fightingStyleCantripSpec2024","spellsFor","return "+expression)(S,()=>spells,()=>ci,n=>n,()=>grants,()=>featGrants,x=>x,()=>false,()=>grants,()=>[],()=>null,(code,lv)=>spells.filter(s=>s.lv===lv&&s.cls.includes(code)));
assert.equal(preparedForCraft("dancing-lights"),false,"mere class list/magic item cannot qualify");
S.cantrips=new Set(["舞光術","光亮術"]);
assert.equal(preparedForCraft("dancing-lights"),true,"legally selected cantrip is available");
assert.equal(preparedForCraft("light"),true);assert.equal(preparedForCraft("mage-hand"),false);
S.cantrips.add("神導術");assert.equal(preparedForCraft("light"),false,"wrong class in raw cantrip selection fails closed");
S.cantrips=new Set(["舞光術","光亮術","法師之手"]);ci={code:"B",cant:2,max:2};assert.equal(preparedForCraft("light"),false,"over-cap raw selection fails closed");
S.cantrips=new Set(["舞光術","光亮術"]);S.prepared.add("妖火");assert.equal(preparedForCraft("faerie-fire"),true);assert.equal(preparedForCraft("detect-magic"),false);
S.cantrips=new Set();grants=[{n:"法師之手",lv:0,mode:"feature-cast"}];assert.equal(preparedForCraft("mage-hand"),false,"mere temporary feature cast is not known");grants=[{n:"法師之手",lv:0,mode:"learned"}];assert.equal(preparedForCraft("mage-hand"),true,"existing explicitly learned grant");grants=[];
S.sp={n:"精靈"};S.spChoices={eLine:"卓爾"};S.spConfirmed=false;
assert.equal(preparedForCraft("dancing-lights"),false);S.spConfirmed=true;assert.equal(preparedForCraft("dancing-lights"),true);S.spChoices={eLine:"高等精靈",highElfCantrip:"光亮術"};assert.equal(preparedForCraft("light"),true);S.spChoices.highElfCantrip="神導術";assert.equal(preparedForCraft("guidance"),false);S.spConfirmed=false;
featGrants=[{key:"ogbg",def:{base:"magic-initiate",picks:[{k:"c1",opts:["舞光術","光亮術"]},{k:"c2",opts:["舞光術","光亮術"]},{k:"spell",opts:["妖火"]}]}}];
S.featSpells={ogbg:{c1:"舞光術",c2:"光亮術",spell:"妖火"}};S.bgConfirmed=false;assert.equal(preparedForCraft("light"),false);
S.bgConfirmed=true;assert.equal(preparedForCraft("light"),true);S.featSpells.ogbg.c1="光亮術";assert.equal(preparedForCraft("light"),false,"duplicate origin cantrip rejected");
S.featSpells.ogbg.c1="舞光術";delete S.featSpells.ogbg.spell;assert.equal(preparedForCraft("light"),false,"incomplete origin selection rejected");featGrants=[];
const rows=[
 ["ring-of-shooting-stars","veryRare",1000,20000,"珠寶工具",238,["dancing-lights","light","faerie-fire"],null],
 ["staff-of-the-magi","legendary",2000,100000,"木雕工具",246,["arcane-lock","conjure-elemental","detect-magic","dispel-magic","enlarge-reduce","fireball","flaming-sphere","ice-storm","invisibility","knock","light","lightning-bolt","mage-hand","passwall","plane-shift","protection-from-evil-and-good","telekinesis","wall-of-fire","web"],0.2]
];
for(const [slug,rarity,hours,rawGp,tool,page,known,baseGp] of rows){
 const id="srd52."+slug,r=api.professionOfficialRecipes.find(x=>x.id===id);assert(r,slug);
 assert.equal(r.rarity,rarity);assert.equal(r.hours,hours);assert.deepEqual(r.tools,[tool]);assert.deepEqual(r.skills,["奧秘"]);assert.deepEqual(r.requiredPreparedSpells,known);assert(r.sourceRef.endsWith("#page="+page));assert.equal(r.output.id,slug+"|xdmg");
 const raw=api.professionOfficialMaterials.find(m=>m.id===r.ingredients[0].id);assert.equal(raw.gpValue,rawGp);
 if(baseGp!==null)assert.equal(api.professionOfficialMaterials.find(m=>m.id===r.ingredients[1].id).gpValue,baseGp);else assert.equal(r.ingredients.length,1);
 const args={ruleset:"2024",profile:null,totalLevel:20,proficiencyBonus:6,gear:{professionMaterials24:Object.fromEntries(r.ingredients.map(i=>[i.id,1]))},recipeId:id,skillProficiencies:["奧秘"],toolProficiencies:[tool],heldTools:[tool],timeConfirmed:true,completedHours:hours,preparedSpellIds:known,preparedDaysConfirmed:true};
 for(const missing of ["light",slug==="ring-of-shooting-stars"?"dancing-lights":"mage-hand"]){const incomplete=known.filter(x=>x!==missing);assert.equal(api.planProfessionCraft({...args,preparedSpellIds:incomplete}).reason,"prepared-spell-required");assert.equal(api.updateProfessionWork({...args,preparedSpellIds:incomplete},"start"),null);}
 const start=api.updateProfessionWork(args,"start");assert(start);const first=api.updateProfessionWork({...args,gear:start,loggedHours:8},"hours");assert(first);
 const reload=JSON.parse(JSON.stringify(first));assert.equal(api.updateProfessionWork({...args,gear:reload,loggedHours:hours-8,preparedSpellIds:known.filter(x=>x!=="light")},"hours"),null);
 const work=api.updateProfessionWork({...args,gear:reload,loggedHours:hours-8},"hours");assert(work);assert.equal(api.finishProfessionWork({...args,gear:work,preparedSpellIds:known.filter(x=>x!=="light")}).reason,"prepared-spell-required");
 assert.equal(api.finishProfessionWork({...args,gear:work,preparedDaysConfirmed:false}).reason,"prepared-days-confirmation-required");
 const done=api.finishProfessionWork({...args,gear:work});assert(done.ok);assert.equal(done.outputId,r.output.id);assert.deepEqual(done.gear.professionMaterials24,{});
}
console.log("PASS known level0 gate, exact 2 native recipes, per-day all-of including cantrip rechecks and paid staff base");
