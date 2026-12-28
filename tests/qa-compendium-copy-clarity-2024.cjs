"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const c={window:{}};for(const f of ['magic-items-5r-zh.js','creatures-5r-zh.js','subclass-expansion-2024.js'])vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"../assets/data",f),"utf8"),c);
for(const key of ["ZIZI_5R_MAGIC_ITEMS_ZH","ZIZI_5R_CREATURES_ZH"]){const records=c.window[key];assert.equal(Object.keys(records).length,key.includes("CREATURES")?520:435);for(const [id,r] of Object.entries(records)){assert(!/半傷(?!害)/u.test(JSON.stringify(r)),id+" half damage abbreviation");}}
assert(!/半傷(?!害)/u.test(c.window.ZIZI_5R_SUBCLASS_EXPANSION.rules["術士|咒火術法|咒火冠冕|18"]));
assert(c.window.ZIZI_5R_CREATURES_ZH["steam-mephit|xmm"].actionsZh.some(x=>x.t.includes("豁免成功：僅受到一半傷害")));
assert(c.window.ZIZI_5R_MAGIC_ITEMS_ZH["rival-coin|xdmg"].bodyZh.includes("僅受一半傷害"));
console.log("PASS 520 creatures, 435 items and expansion rule alias use full half damage wording");

// Only 2024 display data: eliminate confirmed typo and the unclear repeated verb.
const hydra=c.window.ZIZI_5R_CREATURES_ZH["hydra|xmm"];
assert(hydra,"canonical hydra");
assert(hydra.traitsZh.some(r=>r.t.includes("一回合中受到至少25傷害")));
assert(hydra.bodyZh.includes("一回合中受到至少25傷害"));
const beans=c.window.ZIZI_5R_MAGIC_ITEMS_ZH["bag-of-beans|xdmg"];
assert(beans.bodyZh.includes("擲骰隨機決定"));
assert(!/回閤|骰骰子/.test(JSON.stringify({hydra,beans})));
console.log("PASS precise creature and magic item text corrections");

// Actor names come from the displayed creature, not the red-dragon template.
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"../assets/data/creatures-5r.js"),"utf8"),c);
const localized=c.window.ZIZI_5R_CREATURES_ZH, english=c.window.ZIZI_5R_CREATURES;
let dragons=0;
for(const x of english){const r=localized[x.id],p=x.legendary?.find(a=>a.h==="Pounce"&&a.t==="The dragon moves up to half its Speed, and it makes one Rend attack.");if(!p||!r?.nameZh?.endsWith("龍")||!x.id.endsWith("|xmm"))continue;const name=r.nameZh.replace(/^(成年|遠古)/,"");const row=r.legendaryZh.find(a=>a.h==="猛撲");assert(row&&row.t.startsWith(name+"移動至多等於其速度一半的距離"),x.id+" must act under its own name");assert(r.bodyZh.includes(row.t),x.id+" flattened text must match");dragons++;}
assert(dragons>=16,"pounce actor coverage");
const silver=localized["ancient-silver-dragon|xmm"];assert(silver.spellcastingZh.some(a=>a.t.startsWith("銀龍施展以下一道法術")));
assert(silver.bodyZh.includes("銀龍施展以下一道法術"));
for(const id of ["adult-copper-dragon|xmm","ancient-copper-dragon|xmm"]){const r=localized[id];assert(r.legendaryZh.some(a=>a.t.includes("D20 檢定中承受等量減值")));assert(!JSON.stringify(r).includes("檢定檢定"));}
assert(!JSON.stringify(localized["aboleth|xmm"]).includes("生物。。豁免"));
const cloak=c.window.ZIZI_5R_MAGIC_ITEMS_ZH["cloak-of-billowing|xdmg"];assert(cloak.bodyZh.includes("一個附贈動作令它"));assert(!JSON.stringify(cloak).includes("附贈動作動作"));
console.log("PASS own actor and consistent display for",dragons,"dragon Pounce records, Silver Dragon spellcasting and duplicate-word fixes");

// Confirmed 2024 MM distance parity: the origin matters for successful Engulf.
const bronze=localized["adult-bronze-dragon|xmm"];
const thunderclap=bronze.legendaryZh.find(r=>r.h==="鳴雷破");
const cube=localized["gelatinous-cube|xmm"];
const engulf=cube.actionsZh.find(r=>r.h==="吞沒");
const distanceChecks=[
  [thunderclap.t.includes("青銅龍90呎內可見")||thunderclap.t.includes("青銅龍可見且距離青銅龍90呎內"),"Adult Bronze Dragon Thunderclap: 90 ft from dragon"],
  [engulf.t.includes("距離方塊5呎內的一處未佔據空間"),"Gelatinous Cube Engulf: success space within 5 ft of the cube"],
  [bronze.bodyZh.includes(thunderclap.t)&&cube.bodyZh.includes(engulf.t),"Flattened detail matches structured rule"],
];
assert.deepEqual(distanceChecks.filter(([ok])=>!ok).map(([,why])=>why),[]);
console.log("PASS 2024 Bronze Dragon Thunderclap and Gelatinous Cube Engulf origins");
const erinyes=localized["erinyes|xmm"];
assert(erinyes.traitsZh.some(r=>r.h==="魔法繩索"&&r.t.includes("魔繩距離罪魔至少5呎達1小時或更久")));
assert(erinyes.bodyZh.includes("魔繩距離罪魔至少5呎達1小時或更久"));
assert(!JSON.stringify(erinyes).includes("優勢優勢"));
console.log("PASS Erinyes Magic Rope threshold and Magic Resistance wording");

// XDMG source parity: area (square feet), interior dimensions, and ground targets.
const magic=c.window.ZIZI_5R_MAGIC_ITEMS_ZH;
const solvent=magic["universal-solvent|xdmg"], bag=magic["bag-of-holding|xdmg"], whelm=magic["whelm|xdmg"];
const itemChecks=[
  [solvent,"每盎司萬溶劑將立刻溶解它接觸到的至多1平方呎的粘合劑"],
  [bag,"內部約為長2呎、寬2呎、深4呎"],
  [bag,"以傳送門為中心、半徑10呎的球狀區域"],
  [whelm,"你選擇的每名距離撞擊點60呎內且位於地面上的生物"],
  [whelm,"那道法術直到次日黎明前都無法再次透過此武器施展"],
];
assert.deepEqual(itemChecks.filter(([r,phrase])=>!r.bodyZh.includes(phrase)||!r.sectionsZh.some(s=>s.t.includes(phrase))).map(([,phrase])=>phrase),[]);
console.log("PASS XDMG item dimensions, origin and per-spell limits");

// Six 2024 creature defense fields with nested metadata or cross-references.
// Official 2024 Basic Rules and licensed 2024 MM stat blocks; conditions remain explicit.
const conditionalDefenses=[
  ["vampire-familiar|xmm","conditionImmune","Charmed (except from its vampire master)","魅惑（吸血鬼尊長施加的魅惑除外）"],
  ["archmage|xmm","conditionImmune","Charmed (with Mind Blank)","魅惑（心靈屏障生效時）"],
  ["rakshasa|xmm","vulnerable","Piercing damage from weapons wielded by creatures under the effect of Bless","受祝福術影響的生物以武器造成的穿刺傷害"],
  ["half-dragon|xmm","resist","Damage type chosen for the Draconic Origin trait below","龍族起源特性所指定的傷害類型（地城主選擇）"],
  ["juvenile-shadow-dragon|xmm","resist","See Living Shadow","身處微光光照或黑暗時，對力場、心靈及光耀以外的傷害具有抗性（活體幽影）"],
  ["shadow-dragon|xmm","resist","See Living Shadow","身處微光光照或黑暗時，對力場、心靈及光耀以外的傷害具有抗性（活體幽影）"],
];
assert.deepEqual(conditionalDefenses.filter(([id,key,en,zh])=>english.find(x=>x.id===id)[key]!==en||localized[id][key+"Zh"]!==zh).map(([id,key])=>id+" "+key),[]);
console.log("PASS six conditional creature defense fields, English and Traditional Chinese");

// SRD 5.2.1 pp. 278, 282, 295, 305, 317, 352: lists must survive projection.
// Exact outcomes independent of generator configuration, including frequency and qualifiers.
const castingChecks=[
 ["giant-owl|xmm","At Will: Detect Evil and Good, Detect Magic; 1/Day: Clairvoyance","隨意施展：偵測善惡、偵測魔法；每日1次：鷹眼術"],
 ["dryad|xmm","1/Day Each: Entangle, Pass without Trace","每日各1次：糾纏術、行動無蹤"],
 ["cultist-fanatic|xmm","2/Day: Command; 1/Day: Hold Person","每日2次：命令術；每日1次：定身類人"],
 ["druid|xmm","1/Day Each: Animal Messenger, Longstrider, Moonbeam","每日各1次：動物信使、大步奔行、月華之光"],
 ["green-hag|xmm","Ray of Sickness (level 3 version)","致病射線（3環版本）"],
 ["couatl|xmm","and no Concentration or Temporary Hit Points required to maintain the spell","維持法術不需要專注或臨時生命值"],
 ["incubus|xmm","1/Day Each: Dream, Hypnotic Pattern","每日各1次：託夢術、催眠圖紋"],
 ["lamia|xmm","1/Day Each: Geas, Major Image, Scrying","每日各1次：指使術、高等幻象、探知"],
 ["mage|xmm","2/Day Each: Fireball (level 4 version), Invisibility","每日各2次：火球術（4環版本）、隱形術"],
 ["archmage|xmm","1/Day Each: Cone of Cold (level 9 version), Mind Blank (cast before combat), Scrying, Teleport","每日各1次：寒冰錐（9環版本）、心靈屏障（戰鬥前施展）、探知、傳送術"],
 ["rakshasa|xmm","1/Day Each: Fly, Invisibility, Major Image, Plane Shift","每日各1次：飛行術、隱形術、高等幻象、位面轉移"],
];
assert.deepEqual(castingChecks.filter(([id,en,zh])=>!english.find(x=>x.id===id).spellcasting.some(x=>x.h==="Spellcasting"&&x.t.includes(en))||!localized[id].spellcastingZh.some(x=>x.h==="施法"&&x.t.includes(zh))||!localized[id].bodyZh.includes(zh)).map(([id])=>id),[],"SRD spellcasting list omitted or mistranslated");
console.log("PASS eleven SRD spellcasting lists and qualifiers in both projections");

// Independently transcribed 2024 SRD 5.2.1: exact source groups and all spell names.
// The expected data is deliberately independent of the generator facts file.
const srd35Expected = {"night-hag|xmm":[311,["At Will","Detect Magic, Etherealness, Magic Missile (level 4 version)"],["2/Day Each","Phantasmal Killer, Plane Shift (self only)"]],"unicorn|xmm":[334,["At Will","Detect Evil and Good, Druidcraft"],["1/Day Each","Calm Emotions, Dispel Evil and Good, Entangle, Pass without Trace, Word of Recall"]],"oni|xmm":[312,["1/Day Each","Charm Person (level 2 version), Darkness, Gaseous Form, Sleep"]],"spirit-naga|xmm":[329,["At Will","Detect Magic, Mage Hand, Minor Illusion, Water Breathing"],["2/Day Each","Detect Thoughts, Dimension Door, Hold Person (level 3 version), Lightning Bolt (level 4 version)"]],"cloud-giant|xmm":[275,["At Will","Detect Magic, Fog Cloud, Light"],["1/Day Each","Control Weather, Gaseous Form, Telekinesis"]],"glabrezu|xmm":[289,["At Will","Darkness, Detect Magic, Dispel Magic"],["1/Day Each","Confusion, Fly, Power Word Stun"]],"deva|xmm":[279,["At Will","Detect Evil and Good, Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell)"],["1/Day Each","Commune, Raise Dead"]],"guardian-naga|xmm":[296,["At Will","Thaumaturgy"],["1/Day Each","Clairvoyance, Cure Wounds (level 6 version), Flame Strike (level 6 version), Geas, True Seeing"]],"djinni|xmm":[280,["At Will","Detect Evil and Good, Detect Magic"],["2/Day Each","Create Food and Water (can create wine instead of water), Tongues, Wind Walk"],["1/Day Each","Creation, Gaseous Form, Invisibility, Major Image, Plane Shift"]],"efreeti|xmm":[283,["At Will","Detect Magic, Elementalism"],["1/Day Each","Gaseous Form, Invisibility, Major Image, Plane Shift, Tongues, Wall of Fire (level 7 version)"]],"sphinx-of-lore|xmm":[327,["At Will","Detect Magic, Identify, Mage Hand, Minor Illusion, Prestidigitation"],["1/Day Each","Dispel Magic, Legend Lore, Locate Object, Plane Shift, Remove Curse, Tongues"]],"adult-brass-dragon|xmm":[268,["At Will","Detect Magic, Minor Illusion, Scorching Ray, Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell), Speak with Animals"],["1/Day Each","Detect Thoughts, Control Weather"]],"storm-giant|xmm":[330,["At Will","Detect Magic, Light"],["1/Day","Control Weather"]],"adult-black-dragon|xmm":[264,["At Will","Acid Arrow (level 3 version), Detect Magic, Fear"],["1/Day Each","Speak with Dead, Vitriolic Sphere"]],"adult-copper-dragon|xmm":[276,["At Will","Detect Magic, Mind Spike (level 4 version), Minor Illusion, Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell)"],["1/Day Each","Greater Restoration, Major Image"]],"adult-bronze-dragon|xmm":[270,["At Will","Detect Magic, Guiding Bolt (level 2 version), Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell), Speak with Animals, Thaumaturgy"],["1/Day Each","Detect Thoughts, Water Breathing"]],"adult-green-dragon|xmm":[294,["At Will","Detect Magic, Mind Spike (level 3 version)"],["1/Day","Geas"]],"mummy-lord|xmm":[309,["At Will","Dispel Magic, Thaumaturgy"],["1/Day Each","Animate Dead, Harm, Insect Plague (level 7 version)"]],"adult-blue-dragon|xmm":[266,["At Will","Detect Magic, Invisibility, Mage Hand, Shatter"],["1/Day Each","Scrying, Sending"]],"adult-silver-dragon|xmm":[324,["At Will","Detect Magic, Hold Monster, Ice Knife, Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell)"],["1/Day Each","Ice Storm (level 5 version), Zone of Truth"]],"planetar|xmm":[315,["At Will","Detect Evil and Good"],["1/Day Each","Commune, Control Weather, Dispel Evil and Good, Raise Dead"]],"adult-gold-dragon|xmm":[291,["At Will","Detect Magic, Guiding Bolt (level 2 version), Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell)"],["1/Day Each","Flame Strike, Zone of Truth"]],"adult-red-dragon|xmm":[318,["At Will","Command (level 2 version), Detect Magic, Scorching Ray"],["1/Day","Fireball"]],"sphinx-of-valor|xmm":[328,["At Will","Detect Evil and Good, Thaumaturgy"],["1/Day Each","Detect Magic, Dispel Magic, Greater Restoration, Heroes’ Feast, Zone of Truth"]],"ancient-brass-dragon|xmm":[269,["At Will","Detect Magic, Minor Illusion, Scorching Ray (level 3 version), Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell), Speak with Animals"],["1/Day Each","Control Weather, Detect Thoughts"]],"ancient-black-dragon|xmm":[265,["At Will","Acid Arrow (level 4 version), Detect Magic, Fear"],["1/Day Each","Create Undead, Speak with Dead, Vitriolic Sphere (level 5 version)"]],"ancient-copper-dragon|xmm":[277,["At Will","Detect Magic, Mind Spike (level 5 version), Minor Illusion, Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell)"],["1/Day Each","Greater Restoration, Major Image, Project Image"]],"lich|xmm":[304,["At Will","Detect Magic, Detect Thoughts, Dispel Magic, Fireball (level 5 version), Invisibility, Lightning Bolt (level 5 version), Mage Hand, Prestidigitation"],["2/Day Each","Animate Dead, Dimension Door, Plane Shift"],["1/Day Each","Chain Lightning, Finger of Death, Power Word Kill, Scrying"]],"solar|xmm":[326,["At Will","Detect Evil and Good"],["1/Day Each","Commune, Control Weather, Dispel Evil and Good, Resurrection"]],"ancient-bronze-dragon|xmm":[271,["At Will","Detect Magic, Guiding Bolt (level 2 version), Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell), Speak with Animals, Thaumaturgy"],["1/Day Each","Detect Thoughts, Control Water, Scrying, Water Breathing"]],"ancient-green-dragon|xmm":[294,["At Will","Detect Magic, Mind Spike (level 5 version)"],["1/Day Each","Geas, Modify Memory"]],"ancient-blue-dragon|xmm":[267,["At Will","Detect Magic, Invisibility, Mage Hand, Shatter (level 3 version)"],["1/Day Each","Scrying, Sending"]],"ancient-silver-dragon|xmm":[325,["At Will","Detect Magic, Hold Monster, Ice Knife (level 2 version), Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell)"],["1/Day Each","Control Weather, Ice Storm (level 7 version), Teleport, Zone of Truth"]],"ancient-gold-dragon|xmm":[292,["At Will","Detect Magic, Guiding Bolt (level 4 version), Shapechange (Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell)"],["1/Day Each","Flame Strike (level 6 version), Word of Recall, Zone of Truth"]],"ancient-red-dragon|xmm":[319,["At Will","Command (level 2 version), Detect Magic, Scorching Ray (level 3 version)"],["1/Day Each","Fireball (level 6 version), Scrying"]]};
assert.equal(Object.keys(srd35Expected).length,35);
require('../assets/data/spells-phb-2024.js');
const spellNameMap35=new Map(globalThis.SPELLS_2024_TUPLES.map(x=>[x[2].replace(/’/g,"'").toLowerCase(),x[3]]));
spellNameMap35.set('acid arrow','馬友夫強酸箭'); // SRD omits the named caster; canonical PHB ID is melfs-acid-arrow.
const label35={"At Will":"隨意施展","1/Day":"每日1次","2/Day":"每日2次","1/Day Each":"每日各1次","2/Day Each":"每日各2次"};
const qualifier35={"self only":"僅限自身","can create wine instead of water":"可以酒代替水","Beast or Humanoid form only, no Temporary Hit Points gained from the spell, and no Concentration or Temporary Hit Points required to maintain the spell":"僅限野獸或類人生物形態；此法術不提供臨時生命值；維持法術不需要專注或臨時生命值"};
function split35(s){return s.match(/[^,()]+(?:\([^()]*\))?(?:[^,()]*)/g).map(x=>x.trim()).filter(Boolean)}
let srd35Failures=[],groupCount35=0;
for(const [id,[page,...groups]] of Object.entries(srd35Expected)){
  groupCount35+=groups.length;
  const en=groups.map(([label,list])=>label+': '+list).join('; ')+'.';
  const zh=groups.map(([label,list])=>label35[label]+'：'+split35(list).map(s=>{const [_,base,qual]=s.match(/^(.+?)(?: \((.*)\))?$/);const name=spellNameMap35.get(base.toLowerCase().replace(/’/g,"'"));assert(name,id+' '+base);const q=qual&&(qualifier35[qual]||(/^level [2-7] version$/.test(qual)?qual.match(/\d/)[0]+'環版本':null));if(qual)assert(q,qual);return name+(q?'（'+q+'）':'');}).join('、')).join('；')+'。';
  if(!english.find(x=>x.id===id).spellcasting.some(x=>x.h==='Spellcasting'&&x.t.endsWith(en))||!localized[id].spellcastingZh.some(x=>x.h==='施法'&&x.t.endsWith(zh))||!localized[id].bodyZh.includes(zh))srd35Failures.push(id);
}
assert.equal(groupCount35,71);assert.deepEqual(srd35Failures,[],"35 remaining SRD spell lists must match exact source usage, spells and qualifiers");
console.log('PASS 35 additional SRD creatures and 71 spell usage groups in English and Traditional Chinese');

// SRD 5.2.1 p.316: priests' short headers were split into empty sections;
// the Priest also lost its spellcasting save DC. Do not keep the orphan rows.
for(const [id,en,zh] of [
 ["priest-acolyte|xmm","The priest casts one of the following spells, using Wisdom as the spellcasting ability: At Will: Light, Thaumaturgy.","侍祭僧侶施展以下一道法術，使用感知作為施法屬性：隨意施展：光亮術、奇術。"],
 ["priest|xmm","The priest casts one of the following spells, using Wisdom as the spellcasting ability (spell save DC 13): At Will: Light, Thaumaturgy; 1/Day: Spirit Guardians.","祭司施展以下一道法術，使用感知作為施法屬性（法術豁免難度 13）：隨意施展：光亮術、奇術；每日1次：靈體衛士。"],
]){
 const rows=english.find(x=>x.id===id).spellcasting,z=localized[id];assert.equal(rows.length,2,id+' must collapse split header');assert.equal(rows[0].h,'Spellcasting');assert.equal(rows[0].t,en);assert.equal(z.spellcastingZh[0].t,zh);assert(z.bodyZh.includes(zh));assert.equal(rows[1].h.startsWith('Divine Aid'),true);
}
console.log('PASS Priest Acolyte and Priest spell lists, spell save DC13, and preserved Divine Aid');

// 2024 monster Initiative is an explicit stat block field, not Dexterity alone.
// SRD 5.2.1 and current official MM errata / Invisible Stalker entry.
const initiativeExpected={
 "adult-black-dragon|xmm":[12,22,"SRD 5.2.1"],
 "animated-armor|xmm":[2,12,"SRD 5.2.1"],
 "ankheg|xmm":[0,10,"SRD 5.2.1"],
 "galeb-duhr|xmm":[2,12,"MM 勘誤"],
 "performer-legend|xmm":[9,19,"MM 勘誤"],
 "performer-maestro|xmm":[7,17,"MM 勘誤"],
 "violet-fungus|xmm":[-5,5,"MM 勘誤"],
 "invisible-stalker|xmm":[7,17,"MM 現行數值"],
};
const initById=new Map(english.map(x=>[x.id,x]));
assert.deepEqual(Object.entries(initiativeExpected).filter(([id,exp])=>{const i=initById.get(id)?.initiative;return !i||JSON.stringify([i.bonus,i.score,i.source])!==JSON.stringify(exp)}).map(([id])=>id),[],"verified initiative not retained in creature data");
assert.equal(english.filter(x=>x.initiative!=null).length,295,"only 295 source-verified records");
assert.deepEqual(JSON.parse(JSON.stringify(initById.get("invisible-stalker|xmm").initiative.alternate)),{bonus:7,score:22,source:"SRD 5.2.1"});
assert.equal(initById.get("elemental-spirit|xphb").initiative,undefined,"dynamic summon: do not invent initiative");
assert.equal(initById.get("pixie|xmm").initiative,undefined,"unverified monster: do not infer from dexterity");
console.log("PASS 295 verified initiative fields, independent source checks and explicit conflicting score");
