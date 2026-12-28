"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,".."),window={addEventListener(){}};
const document={head:{appendChild(){}},createElement(){return {textContent:""}},addEventListener(){},readyState:"loading"};
const S={ruleset:"2024",cls:{n:"德魯伊"},level:9,creatureLibrary:{summons:[],wildShape:[],mounts:[]},play:{}};
const sandbox={window,document,S,MutationObserver:class{},URLSearchParams,escFeatureHTML:s=>String(s),playStatusSpellcasting:()=>[{name:"德魯伊",attack:7,dc:15,abilityMod:4}],go(){},autoSave(){},toast(){},console};
const context=vm.createContext(sandbox);
for(const f of ["assets/data/creatures-5r.js","assets/data/creatures-5r-zh.js","assets/data/player-reference-5r-meta.js","assets/data/player-reference-zh-meta.js","assets/player-reference-5r.js","assets/creature-import-5r.js","assets/play-status-creatures-5r.js"])vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),context,{filename:f});
const api=window.CreatureImport5R,play=window.PlayStatusCreatures5R,meta=window.ZIZI_5R_PLAYER_REFERENCE_META.summonMaterials;
const cases={
 "aberrant-spirit":[4,11,10,{Beholderkin:40,"Mind Flayer":40,Slaad:40}],
 "animated-object":[5,null,0,{Medium:10,Large:20,Huge:40}],
 "bestial-spirit":[2,11,5,{Air:20,Land:30,Water:30}],
 "celestial-spirit":[5,11,10,{Avenger:40,Defender:40}],
 "construct-spirit":[4,13,15,{Clay:40,Metal:40,Stone:40}],
 "draconic-spirit":[5,14,10,{Acid:50,Cold:50,Fire:50,Lightning:50,Poison:50}],
 "elemental-spirit":[4,11,10,{Air:50,Earth:50,Fire:50,Water:50}],
 "fey-spirit":[3,12,10,{Fuming:30,Mirthful:30,Tricksy:30}],
 "fiendish-spirit":[6,12,15,{Demon:50,Devil:40,Yugoloth:60}],
 "giant-insect":[4,11,10,{Centipede:30,Spider:30,Wasp:30}],
 "otherworldly-steed":[2,10,10,{Celestial:25,Fey:25,Fiend:25}],
 "undead-spirit":[3,11,10,{Ghostly:30,Putrid:30,Skeletal:20}],
};
// Source: 2024 PHB p325, licensed Roll20 Elemental Spirit stat block.
// Conditional damage resistance must not vanish in the projections.
const elemental=window.ZIZI_5R_CREATURES.find(x=>x.id==="elemental-spirit|xphb");
const ez=window.ZIZI_5R_CREATURES_ZH[elemental.id];
assert.equal(elemental.resist,"Lightning and Thunder (Air only); Piercing and Slashing (Earth only); Acid (Water only)");
assert.equal(elemental.immune,"Poison; Fire (Fire only)");
assert.equal(ez.resistZh,"閃電、雷鳴（僅氣）；穿刺、揮砍（僅土）；強酸（僅水）");
assert.equal(ez.immuneZh,"毒素；火焰（僅火）");
const count=Object.keys(cases).length;let combos=0;
for(const [key,[min,acBase,growth,forms]] of Object.entries(cases)){
 const id=key+"|xphb",x=window.ZIZI_5R_CREATURES.find(x=>x.id===id),spell=x.summonedBySpell.split("|")[0];
 const profile=api.summonProfile(x,spell);
 assert.equal(profile.min,min,key);
 assert.deepEqual(Object.keys(profile.forms),Object.keys(forms),key);
 assert.equal(api.add("summon",id,spell),true);
 const raw=S.creatureLibrary.summons.find(r=>r.creatureId===id);
 assert.equal(api.summonStats(x,S,spell),null,"legacy unspecific source stays manual");
 assert.equal(api.configureSummon(S,id,spell,"bogus",min),false);
 assert.equal(api.configureSummon(S,id,spell,Object.keys(forms)[0],min-1),false);
 assert.equal(api.configureSummon(S,id,spell,Object.keys(forms)[0],10),false);
 for(const [form,base] of Object.entries(forms))for(let slot=min;slot<=9;slot++){
   assert.equal(api.configureSummon(S,id,spell,form,slot),true,[key,form,slot].join("/"));
   const m=api.summonStats(x,S,spell);
   assert.equal(m.hp,base+growth*(slot-min),key);
   assert.equal(m.ac,(acBase===null?15:acBase+slot)+(form==="Defender"?2:0),key);
   assert.equal(m.attackCount,["animated-object","otherworldly-steed"].includes(key)?1:Math.floor(slot/2),key);
   const hp=play.hpStatus(S,"summon",x,null,spell);assert.equal(hp.max,m.hp,key);
   const record=api.normalize(S.creatureLibrary).summons.find(r=>r.creatureId===id);
   assert.equal(record.form,form);assert.equal(record.slot,slot);
   assert.equal(play.adjust(S,"summon",id,spell,"max",999),false,"resolved maximum cannot be overwritten");
   const html=api.stat(x,S,spell);
   assert.match(html,/data-ci-form/);assert.match(html,/data-ci-slot/);
   assert.match(html,/攻擊數值/);
   if(key==="bestial-spirit"){assert.equal(!!m.speed.fly,form==="Air");assert.equal(!!m.speed.climb,form==="Land");assert.equal(!!m.speed.swim,form==="Water");assert(html.includes("1d8+"+(slot+4)+" 穿刺"));}
   if(key==="elemental-spirit"){
    const expected={Air:["閃電、雷鳴","毒素"],Earth:["穿刺、揮砍","毒素"],Fire:["無","毒素、火焰"],Water:["強酸","毒素"]}[form];
    const defenses=html.match(/<div class="ci-defense">([\s\S]*?)<\/div>/)?.[1]||"";
    assert(defenses.includes("傷害抗性："+expected[0]),form+": selected resistance");
    assert(defenses.includes("傷害免疫："+expected[1]),form+": selected immunity");
    assert(defenses.includes("狀態免疫：力竭、麻痺、石化、中毒"),form+": selected condition immunities");
    for(const [other,data] of Object.entries({Air:["閃電","雷鳴"],Earth:["穿刺","揮砍"],Fire:["火焰"],Water:["強酸"]}))
      if(other!==form)for(const type of data)assert(!defenses.includes(type),form+": other form "+type+" leaked");
   }
   if(key==="otherworldly-steed")assert.equal(!!m.speed.fly,slot>=4);
   combos++;
 }
 assert.equal(raw.spell,spell);
}
assert.equal(S.creatureLibrary.summons.length,count);
assert.equal(Object.keys(meta).length,18);
for(const [spell,cost] of Object.entries({"Summon Beast":200,"Summon Fey":300,"Summon Undead":300,"Summon Aberration":400,"Summon Construct":400,"Summon Elemental":400,"Summon Celestial":500,"Summon Dragon":500,"Summon Fiend":600})){
 assert.equal(meta[spell].costGP,cost);assert.equal(meta[spell].consume,false);assert(api.materialHTML(spell).includes(cost+" GP"));
}
assert.equal(meta["Find Familiar"].consume,true);assert.equal(meta["Awaken"].consume,true);assert.equal(meta["Find Steed"].hasMaterial,false);
assert.equal(meta["Create Undead"].costGP,150);
assert.match(api.materialHTML("Summon Beast"),/鍍金橡實.*200 GP.*不消耗/);
assert.match(api.materialHTML("Create Undead"),/每顆至少 150 GP/);
assert.match(api.materialHTML("Animate Dead"),/規則未指定金額/);
assert.doesNotMatch(api.materialHTML("Find Steed"),/GP|CP/);
const spellData=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root,"assets/data/spells-phb-2024.js"),"utf8"),spellData);
const priced=spellData.SPELLS_2024_TUPLES.filter(r=>r[14].c[3]!=null);
assert.equal(priced.length,67);
for(const r of priced){
 const c=r[14].c,html=api.spellMaterialHTML({eng:r[2],signature:r[14]});
 const price=c[3]<1?Math.round(c[3]*100)+" CP":c[3]+" GP";
 assert(html.includes(price),r[2]+": price");
 assert(html.includes(c[4]?"依規則消耗":"不消耗"),r[2]+": consumption");
 if(meta[r[2]])assert.equal(c[3],meta[r[2]].costGP,r[2]+": canonical sources match");
}
assert.equal(api.spellMaterialHTML({eng:"Fire Bolt",signature:{c:[true,true,false,null,false]}}),"");

for(const id of ["ghoul|xmm","ghast|xmm","wight|xmm","mummy|xmm"])assert(api.summonSpellNames(window.ZIZI_5R_CREATURES.find(x=>x.id===id)).includes("Create Undead"));
const best=window.ZIZI_5R_CREATURES.find(x=>x.id==="bestial-spirit|xphb"),id=best.id,spell="Summon Beast";
assert(api.configureSummon(S,id,spell,"Land",2));
assert(play.adjust(S,"summon",id,spell,"reset",0));
assert(play.adjust(S,"summon",id,spell,"damage",7));
assert.equal(play.hpStatus(S,"summon",best,null,spell).current,23);
assert(api.configureSummon(S,id,spell,"Air",2));
assert.equal(play.hpStatus(S,"summon",best,null,spell).current,20);
assert(api.configureSummon(S,id,spell,"Land",4));
assert.equal(play.hpStatus(S,"summon",best,null,spell).current,20,"reconfigure must not silently heal");
const restored=JSON.parse(JSON.stringify(S));restored.creatureLibrary=api.normalize(restored.creatureLibrary);
assert.equal(play.hpStatus(restored,"summon",best,null,spell).max,40);
assert.equal(play.hpStatus(restored,"summon",best,null,spell).current,20);
assert.match(api.render(restored),/200 GP/);assert.match(play.render(restored),/20 \/ 40/);
assert.match(play.render(restored),/1d8\+8 穿刺/);
assert.match(play.render(restored),/移除召喚紀錄/);
const old=api.normalize({summons:[{creatureId:id,spell,form:"injected",slot:10},{creatureId:id,spell,form:"Land",slot:3}]});
assert.equal(old.summons.length,1);assert.equal(old.summons[0].form,undefined);
assert(api.remove("summon",id,spell)===undefined);
assert(!S.creatureLibrary.summons.find(r=>r.creatureId===id));assert(!S.play.creatureHp["summon|"+id+"|"+spell]);
assert.equal(api.add("summon",id,spell),true);
assert.equal(api.summonStats(best,S,spell),null,"removed then reimported is unconfigured");
vm.runInContext('creatureRefState.mode=new Set(["summon"]);creatureRefState.q="Create Undead";',context);
const html=vm.runInContext('renderCreatureRef()',context);
assert.equal((html.match(/data-ci-spell="Create Undead"/g)||[]).length,4);
assert.equal((html.match(/class="pr-quick-wrap"/g)||[]).length,4);
console.log("PASS summon compendium: "+count+" templates, "+combos+" form/slot combinations, 18 material records, save/reload, independent HP, remove/reimport, source search");
