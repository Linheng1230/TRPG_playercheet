import assert from "node:assert/strict";
import { buildWowPrivateProjection, numericWowPrivateResources, resolveWowPrivateResourceMax, selectWowPrivateRows, wowPrivateRuleText, wowEvokerGrantBinding, wowPreparedGrants }
 from "../assets/wow-private-creator-projection.mjs";

const records={
 common:{id:"common",name:"共同能力",description:"共同",mechanics:{}},
 specA:{id:"specA",name:"A能力",description:"A",mechanics:{}},
 overrideA:{id:"overrideA",name:"A覆寫",description:"O",mechanics:{}},
 spellA:{id:"spellA",name:"A法術",description:"S",mechanics:{}},
 resA:{id:"resA",name:"A資源",description:"R",mechanics:{uses:{max:2,recovery:[{period:"lr"}]}}},
 resFormula:{id:"resFormula",name:"公式資源",description:"RF",mechanics:{uses:{max:"@prof"}}},
 choiceA:{id:"choiceA",name:"A選項",description:"C",mechanics:{}},
 table:{id:"table",name:"表",description:"T",mechanics:{}},
};
const row=(spec,level,extra={})=>({classId:"monk",specializationId:spec,level,
 eligibility:"BASE_LEVEL_OK",subclassAvailable:level===3,coreProgressionInherited:true,
 grantItemIds:level===1?["common"]:[],overrideItemIds:[],spellTableItemIds:[],
 spellIds:[],resourceItemIds:[],choiceItemIds:[],...extra});
const manifest={progressionRows:[
 row("monk.a",1),row("monk.b",1),row("monk.c",1),
 row("monk.a",2),row("monk.b",2),row("monk.c",2),
 row("monk.a",3,{grantItemIds:["specA","table"],overrideItemIds:["overrideA"],
  spellTableItemIds:["table"],spellIds:["spellA"],resourceItemIds:["resA","resFormula"],choiceItemIds:["choiceA"]}),
 row("monk.b",3),row("monk.c",3),
]};
const provider={manifest,contentBundle:{records}};
const commonState={ruleset:"2024",wowClassId:"monk",wowSpecializationId:null,level:3};
const commonRows=selectWowPrivateRows(manifest,commonState);
assert.equal(commonRows.length,3);
assert.deepEqual(commonRows[0].grantItemIds,["common"]);
assert.deepEqual(commonRows[2].grantItemIds,[]);
const commonProjection=buildWowPrivateProjection(provider,commonState);
assert.deepEqual(commonProjection.grants.map(x=>x.id),["common"]);
assert.deepEqual(commonProjection.spells,[]);
const exactState={...commonState,wowSpecializationId:"monk.a",subConfirmed:true};
for(const state of [{...exactState,subConfirmed:false},{...exactState,subConfirmed:undefined},{...exactState,level:2}]){
 const locked=buildWowPrivateProjection(provider,state);
 assert.deepEqual(locked.grants.map(x=>x.id),["common"]);
 for(const key of ["overrides","spells","resources","choices"])assert.deepEqual(locked[key],[],key+" not granted before confirmation");
}
const exact=buildWowPrivateProjection(provider,exactState);
assert.deepEqual(exact.grants.map(x=>x.id).sort(),["common","specA"]);
assert.deepEqual(exact.overrides.map(x=>x.id),["overrideA"]);
assert.deepEqual(exact.spells.map(x=>x.id),["spellA"]);
assert.deepEqual(exact.choices.map(x=>x.id),["choiceA"]);
assert.deepEqual(exact.resources.map(x=>x.id),["resA","resFormula"]);
const counters=numericWowPrivateResources(provider,exactState);
assert.equal(counters.length,1);
assert.equal(counters[0].key,"wow:resA");
assert.equal(counters[0].max,2);
assert.equal(counters[0].rest,"long");
assert.equal(resolveWowPrivateResourceMax("@prof + @abilities.wis.mod",{proficiency:2,abilities:{wis:4}}),6);
assert.equal(resolveWowPrivateResourceMax("(@details.level * 2) + 1",{level:3}),7);
assert.equal(Number.isNaN(resolveWowPrivateResourceMax("@scale.monk.focus",{level:3})),true);
for(const invalid of [null,undefined,"",false,"2",NaN])assert.equal(Number.isNaN(resolveWowPrivateResourceMax("@prof + 2",{proficiency:invalid})),true);
assert.equal(resolveWowPrivateResourceMax("@abilities.wis.mod + 2",{abilities:{wis:0}}),2);
console.log("PASS WoW private projection: common rows fail closed; exact spec projects ability/override/spell/resource/choice");

const marker="@Embed[Compendium.dnd-world-warcraft.classes.Item.A.Activity.B caption=false]";
const activityRecord={id:"A",pack:"classes",description:"<p>"+marker+"</p>",mechanics:{activities:{B:{_id:"B",activation:{condition:"trigger"}}}},translationFields:{activityName_B:"Example",activityDescription_B:"<p>Text &amp; more.</p>",activityCondition_B:"Condition"}};
const original=JSON.stringify(activityRecord);
assert.match(wowPrivateRuleText(activityRecord),/Example[\s\S]*Condition[\s\S]*Text & more/);
assert.equal(JSON.stringify(activityRecord),original);
for(const change of [x=>x.id="foreign",x=>x.pack="spells",x=>delete x.mechanics.activities.B,x=>x.mechanics.activities.B._id="foreign",x=>delete x.translationFields.activityDescription_B,x=>x.translationFields.activityDescription_B="",x=>delete x.translationFields.activityCondition_B]){
  const copy=structuredClone(activityRecord);change(copy);assert.ok(wowPrivateRuleText(copy).includes(marker));
}
assert.equal(wowPrivateRuleText({description:"Unchanged non-embed"}),"Unchanged non-embed");
console.log("PASS private Activity display: same-record translation only, no mutation, 7 reject cases");

// Synthetic records: identity/mechanic guards only, no licensed prose.
const ePins={"wowsrcEvokerSpel":"0d19fc192b29417d5b51828b0b94b1ebd28349ee02a47441b24e278b160b635a","wowsrcAugmentSpe":"61f97991bfc323fc2105b75fff307ed98a292890b45f38e9f9ac9edb7ca2602b","wowsrcDevastaSpe":"bf304c5e67947a2fb21f4e9f7854e58f39e99177d1dd59f1f3f1c0e770370479","wowsrcPreservSpe":"c4c41122f218d743494697fb8f776894762e92a5f0cb52e0e3002c8db2d8ebbd"};
const eSpecs={"evoker.augmentation":["wowsrcAugmentSpe","wowsplEbonMight0","wowsplEruption00"],"evoker.devastation":["wowsrcDevastaSpe","wowsplAzureStrik"],"evoker.preservation":["wowsrcPreservSpe","wowsplDreamBreat","wowsplLivingFlam"]};
function evokerFixture(){
 const p={ok:true,manifest:{records:{},progressionRows:[]},contentBundle:{records:{}}},add=(id,pack,mechanics)=>{
  const proof={pack,sourceSha:ePins[id]||"a".repeat(64),translationSha:"b".repeat(64),semantic:"PASS",mechanics:"PASS",nativeMapping:"PASS"};
  p.manifest.records[id]=proof;p.contentBundle.records[id]={id,pack,sourceSha:proof.sourceSha,translationSha:proof.translationSha,name:"QA "+id,description:"Synthetic test",mechanics};
 },phb="Compendium.dnd-players-handbook.spells.Item.",wow="Compendium.dnd-world-warcraft.spells.Item.";
 add("wowsrcEvokerSpel","classes",{advancement:{a:{type:"ItemChoice",configuration:{allowDrops:false,choices:{"3":{count:1,replacement:false}},pool:Object.values(eSpecs).map(x=>({uuid:"Compendium.dnd-world-warcraft.classes.Item."+x[0]}))}}}});
 for(const [spec,[table,...ids]] of Object.entries(eSpecs)){
  ids.forEach((id,i)=>add(id,"spells",{level:i+1,method:"spell"}));
  const items=[phb+"phbsplChromaticO",phb+"phbsplDragonsBre",...ids.map(id=>wow+id),...(spec==="evoker.devastation"?[phb+"phbsplScorchingR"]:[])];
  add(table,"classes",{advancement:{a:{type:"ItemGrant",level:3,configuration:{optional:false,items:items.map(uuid=>({uuid,optional:false})),spell:{method:"spell",prepared:2,uses:{max:"",per:"",requireSlot:false}}}}}});
  p.manifest.progressionRows.push({classId:"evoker",specializationId:spec,level:3,overrideItemIds:["wowsrcEvokerSpel"],spellTableItemIds:["wowsrcEvokerSpel",table],spellIds:ids});
 }
 return p;
}
for(const [spec,[table,...ids]] of Object.entries(eSpecs)){
 const state={ruleset:"2024",wowClassId:"evoker",wowSpecializationId:spec,level:3,classConfirmed:true,subConfirmed:true};
 const b=wowEvokerGrantBinding(evokerFixture(),state);assert.equal(b.core.length+ b.privateRecords.length,4);assert.deepEqual(wowPreparedGrants(evokerFixture(),state).map(x=>x.wowPrivateId),ids);
 for(const change of [p=>p.ok=false,p=>p.manifest.records[table].sourceSha="c".repeat(64),p=>p.manifest.records[table].nativeMapping="PENDING",p=>p.contentBundle.records[table].mechanics.advancement.a.configuration.items[0].uuid="wrong",p=>p.contentBundle.records[table].mechanics.advancement.a.configuration.items[1].uuid=p.contentBundle.records[table].mechanics.advancement.a.configuration.items[0].uuid,p=>p.contentBundle.records[table].mechanics.advancement.a.configuration.spell.prepared=1,p=>p.manifest.progressionRows.find(r=>r.specializationId===spec).spellIds=[]]){
  const p=evokerFixture();change(p);assert.equal(wowEvokerGrantBinding(p,state),null);
 }
 for(const bad of [{level:2},{subConfirmed:false},{classConfirmed:false},{wowSpecializationId:"wrong"},{wowClassId:"sorcerer"},{ruleset:"2014"}])assert.equal(wowEvokerGrantBinding(evokerFixture(),{...state,...bad}),null);
}
console.log("PASS Evoker source-bound synthetic positive and negative gates, three spec tables");
