"use strict";
const assert=require("node:assert/strict");
const api=require("../assets/google-sheet-sync-5r.js");
const who={accountKey:"qa-owner",characterId:"qa-char"};
const snapshot={name:"=1+1",player:"QA",hp:31,currentHP:23,tempHP:4,ac:{total:19},initiative:-1,speed:35,passive:14,proficiency:3,
 abilities:["str","dex","con","int","wis","cha"].map((key,i)=>({key,score:[18,8,16,10,14,12][i],mod:[4,-1,3,0,2,1][i],save:[7,-1,4,1,5,2][i],proficient:[true,false,false,false,true,false][i]}))};
const plan=api.planCore({snapshot,identity:who,revision:2,mainSheetId:2050592502,dataSheetId:214});
assert.equal(plan.readyForLive,false);
assert.equal(plan.expected.length,34);
assert.equal(plan.requests.length,35);
const req=plan.requests[0].updateCells;
assert.equal(req.rows[0].values[1].userEnteredValue.stringValue,api.VERSION);
assert.equal(req.rows[3].values[1].userEnteredValue.numberValue,2);
assert.deepEqual(plan.requests[1].updateCells.rows[0].values[0].userEnteredValue,{stringValue:"=1+1"});
for(const p of plan.requests)assert.equal(p.updateCells.fields,"userEnteredValue");
const values=Object.fromEntries(plan.expected.map(x=>[x.cell,x.value]));
assert.equal(values.AN27,19);
assert.equal(values.W15,7);assert.equal(values.W17,4);assert.equal(values.AA27,31);
assert.equal(api.verifyCore(plan,values).ok,true);
assert.equal(api.verifyCore(plan,{...values,AN27:18}).ok,false);
const missing={...values};delete missing.W15;assert.equal(api.verifyCore(plan,missing).ok,false);
assert.throws(()=>api.planCore({snapshot:{...snapshot,abilities:snapshot.abilities.slice(1)},identity:who,revision:2,mainSheetId:1,dataSheetId:2}),/Incomplete/);
assert.throws(()=>api.planCore({snapshot:{...snapshot,ac:{total:"19"}},identity:who,revision:2,mainSheetId:1,dataSheetId:2}),/Invalid/);
assert.throws(()=>api.planCore({snapshot,identity:{accountKey:"",characterId:"x"},revision:2,mainSheetId:1,dataSheetId:2}),/identity/);
assert.throws(()=>api.planCore({snapshot,identity:who,revision:2,mainSheetId:1,dataSheetId:1}),/binding/);
const file={id:"qa-sheet",mimeType:"application/vnd.google-apps.spreadsheet",trashed:false,capabilities:{canEdit:true},appProperties:{dnd5rAccount:"qa-owner",dnd5rCharacter:"qa-char",dnd5rRevision:"2"}};
assert.deepEqual(api.selectLinkedFile([file],who,"template"),{id:"qa-sheet",revision:"2"});
assert.equal(api.selectLinkedFile([file],{...who,accountKey:"other"},"template"),null);
assert.equal(api.selectLinkedFile([] ,who,"template"),null);
assert.throws(()=>api.selectLinkedFile([file,{...file,id:"duplicate"}],who,"template"),/Multiple/);
assert.throws(()=>api.selectLinkedFile([file],who,"qa-sheet"),/cannot/);
assert.throws(()=>api.selectLinkedFile([{...file,capabilities:{canEdit:false}}],who,"template"),/cannot/);
assert.throws(()=>api.selectLinkedFile([{...file,trashed:true}],who,"template"),/cannot/);
const skills=["運動","雜技","巧手","隱匿","奧秘","歷史","調查","自然","宗教","動物馴養","洞悉","醫藥","察覺","求生","欺瞞","威嚇","表演","說服"].map((rawName,i)=>({rawName,bonus:i-4,proficient:i<2,expert:i===0,parts:i===2?[{label:"萬事通",amount:1}]:[]}));
const expanded=api.planCore({snapshot:{...snapshot,skills},identity:who,revision:2,mainSheetId:2050592502,dataSheetId:214,includeSkills:true});
assert.equal(expanded.expected.length,70);
assert.equal(expanded.requests.length,71);
const ev=Object.fromEntries(expanded.expected.map(x=>[x.cell,x.value]));
assert.equal(ev.C27,-4);assert.equal(ev.N27,"x2");assert.equal(ev.N28,"●");assert.equal(ev.N29,"½");assert.equal(ev.N30,"");
assert.equal(api.verifyCore(expanded,ev).ok,true);
const original=api.planOriginalCore({snapshot:{...snapshot,skills},identity:who,revision:2,mainSheetId:2050592502,dataSheetId:214});
const ov=Object.fromEntries(original.expected.map(x=>[x.cell,x.value]));
assert.equal(original.contract,api.ORIGINAL_CONTRACT);
assert.equal(original.requests[0].updateCells.rows[0].values[1].userEnteredValue.stringValue,api.ORIGINAL_CONTRACT);
assert.equal(original.expected.length,70);assert.equal(original.requests.length,71);
assert.equal(ov.O7,"QA");assert.equal(ov.AE27,19);assert.equal(ov.Y27,31);assert.equal(ov.V27,23);assert.equal(ov.C49,3);assert.equal(ov.U15,7);assert.equal(ov.N27,"x2");
assert.equal(api.verifyCore(original,ov).ok,true);
assert.equal(api.verifyCore(original,{...ov,AE27:99}).ok,false);
assert(original.requests.every(x=>x.updateCells.fields==="userEnteredValue"));
assert.equal(api.planCore({snapshot,identity:who,revision:2,mainSheetId:2050592502,dataSheetId:214}).contract,api.VERSION);
assert.equal(api.verifyCore(expanded,{...ev,C44:999}).ok,false);
assert.throws(()=>api.skillValues({skills:skills.slice(1)}),/Incomplete/);
assert.throws(()=>api.skillValues({skills:skills.map((s,i)=>i===0?{...s,rawName:"雜技"}:s)}),/identity/);
const next=api.planCore({snapshot:{...snapshot,ac:{total:20},currentHP:10},identity:who,revision:3,mainSheetId:2050592502,dataSheetId:214});
assert.equal(api.selectLinkedFile([file],next.identity,"template").id,"qa-sheet");
assert.equal(next.expected.find(x=>x.cell==="AN27").value,20);
assert.equal(next.expected.find(x=>x.cell==="X27").value,10);
console.log("PASS core preview: 34 canonical cells, typed values, missing/divergent readback, owner/identity, duplicate/template/read-only rejection and same-file next revision; no network writes.");

async function verifyActualCollector(){
 const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url");
 const root=path.resolve(__dirname,"..");
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(process.env.QA_URL||pathToFileURL(path.join(root,"index.html")).href,{waitUntil:"domcontentloaded"});
  if(process.env.QA_SPELL_FIXTURES)await page.waitForFunction(()=>SPELL_META14["火焰箭"]?.time==="動作"&&SPELL_META14["火焰箭"]?.range==="120 呎");
  await page.waitForFunction(()=>typeof renderFinal==="function"&&typeof acInfo==="function");
  await page.waitForFunction(()=>typeof window.CharacterSheetProjection5R?.collect==="function");
  const fixtures=await page.evaluate(()=>{
   const out=[];
   const native=[];
   for(const edition of ["2024","2014"])for(const cls of ["聖武士","法師","戰士","吟遊詩人","邪術師"]){
    resetState();S.ruleset=edition;syncRulesetUI();S.cls=CLASSES.find(c=>c.n===cls);S.level=5;S.classLevels={[cls]:5};S.sub=null;
    S.base={str:16,dex:12,con:14,int:16,wis:10,cha:14};
    S.bg=(edition==="2024"?BACKGROUNDS_2024:BACKGROUNDS_2014)[0];S.sp=(edition==="2024"?SPECIES_2024:SPECIES_2014)[0];
    S.gear.armor="";S.gear.shield=false;
    S.play.hp=null;S.play.hpMax=null;S.play.thp=3;
    document.getElementById("fName").value="QA Sheets "+edition+" "+cls;
    renderFinal();
    S.play.hp=Math.max(1,hpTotal()-4);renderFinal();
    const slots=playStatusSlots(),profiles=playStatusSpellcasting();
    for(const row of slots)S.slotsUsed[row.key]=Math.min(1,row.max);
    const snap=window.CharacterSheetProjection5R.collect();
    const expectedSlots=slots.map(row=>({key:row.key,level:row.level,total:row.max,used:S.slotsUsed[row.key],type:row.key==="pact"?"契約":"法術位"}));
    const detached=window.CharacterSheetProjection5R.collect();
    detached.gear.shield=true;
    if(S.gear.shield!==false)throw Error("projection mutated live gear");
    if(JSON.stringify(snap.spellStore.slots)!==JSON.stringify(expectedSlots)||JSON.stringify(snap.spellStore.profiles)!==JSON.stringify(profiles))throw Error("slot/profile mismatch "+edition+" "+cls);
    const stat=[...document.querySelectorAll("#finalSheet .fs-statrow .stat-box .sv")].map(e=>e.textContent);
    const abs=[...document.querySelectorAll("#finalSheet .fs-abrow .ab-box")].map(e=>({score:e.querySelector(".as-score").textContent.match(/\d+/)?.[0],mod:e.querySelector(".am").textContent,save:e.querySelector(".as-save").textContent.match(/豁免\s*([+-]?\d+)/)?.[1]}));
    const section=[...document.querySelectorAll("#finalSheet .fs-sec")].find(e=>e.querySelector(".st")?.textContent==="技能");
    const skills=[...section.querySelectorAll("li")].map(e=>({bonus:e.querySelector("b").textContent,marker:e.textContent.trim().charAt(0),detail:e.title}));
    out.push({edition,cls,snap,stat,abs,skills});
    if(edition==="2024"&&cls==="聖武士"){
     native.push(snap);
     S.gear.shield=true;S.play.hp=Math.max(1,S.play.hp-7);S.skills.add("運動");S.base.str+=2;
     renderFinal();
     native.push(window.CharacterSheetProjection5R.collect());
    }
   }
   resetState();S.ruleset="2014";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="法師");S.classLevels={"法師":3,"邪術師":3};S.level=6;
   S.sp=SPECIES_2014[0];S.bg=BACKGROUNDS_2014[0];S.base={str:10,dex:12,con:14,int:16,wis:10,cha:16};
   document.getElementById("fName").value="QA Sheets 2014 法師3 邪術師3";
   document.getElementById("fPlayer").value="QA";
   S.slotsUsed={l1:2,l2:1,pact:1};renderFinal();
   const mixedSnapshot=window.CharacterSheetProjection5R.collect(),multiclass=mixedSnapshot.spellStore;
   S.slotsUsed={l1:4,l2:0,pact:2};
   S.play.hp=Math.max(1,hpTotal()-5);renderFinal();
   const mixedAfter=window.CharacterSheetProjection5R.collect(),multiclassAfter=mixedAfter.spellStore;
   // Real collector, same synthetic 2014 character, populated active spell list.
   const wiz=spellStore2014("法師"),war=spellStore2014("邪術師");
   wiz.cantrips=["火焰箭"];wiz.book=["魔法飛彈","護盾術","法師護甲","偵測魔法"];wiz.prepared=["魔法飛彈","護盾術"];
   war.cantrips=["魔能爆"];war.known=["脆弱詛咒","迷蹤步"];
   renderFinal();const spellFixture1=window.CharacterSheetProjection5R.collect();
   wiz.prepared=["法師護甲","偵測魔法"];war.known=["脆弱詛咒"];
   renderFinal();const spellFixture2=window.CharacterSheetProjection5R.collect();
   return {out,native,mixed:[mixedSnapshot,mixedAfter],spellFixtures:[spellFixture1,spellFixture2],multiclass:{slots:multiclass.slots,profiles:multiclass.profiles},multiclassAfter:{slots:multiclassAfter.slots,profiles:multiclassAfter.profiles}};
  });
  if(process.env.QA_SPELL_FIXTURES)fs.writeFileSync(process.env.QA_SPELL_FIXTURES,JSON.stringify(fixtures.spellFixtures));
  if(process.env.QA_PROFILE_FIXTURES)fs.writeFileSync(process.env.QA_PROFILE_FIXTURES,JSON.stringify([...fixtures.out.map(x=>x.snap),...fixtures.mixed]));
  for(const x of fixtures.out){
   const v=Object.fromEntries(api.coreValues(x.snap).map(r=>[r.cell,r.value]));
   const num=s=>Number(String(s).replace(/[^0-9+-]/g,""));
   assert.equal(v.X27,Number(x.stat[0].split("/")[0].trim()));
   assert.equal(v.AA27,Number(x.stat[0].split("/")[1].trim()));
   for(const [cell,i] of [["AN27",1],["AI27",2],["AY18",3],["C47",4],["C46",5]])assert.equal(v[cell],num(x.stat[i]),x.edition+" "+x.cls+" "+cell);
   for(let i=0;i<6;i++){assert.equal(v["G"+(15+i)],num(x.abs[i].score));assert.equal(v["J"+(15+i)],num(x.abs[i].mod));assert.equal(v["W"+(15+i)],num(x.abs[i].save));}
   const sv=Object.fromEntries(api.skillValues(x.snap).map(r=>[r.cell,r.value]));
   assert.equal(x.skills.length,18);
   for(let i=0;i<18;i++){
    const mark=x.skills[i].marker==="❖"?"x2":x.skills[i].marker==="◆"?"●":/萬事通|全能高手|冠軍/.test(x.skills[i].detail)?"½":"";
    assert.equal(sv["C"+(27+i)],num(x.skills[i].bonus));
    assert.equal(sv["N"+(27+i)],mark);
   }
  }
  assert.deepEqual(fixtures.multiclass.slots,[{key:"l1",level:1,total:4,used:2,type:"法術位"},{key:"l2",level:2,total:2,used:1,type:"法術位"},{key:"pact",level:2,total:2,used:1,type:"契約"}]);
  assert.equal(fixtures.multiclass.profiles.length,2);
  const defaultOptions={classes:["聖騎士-Paladin","法師-Wizard","戰士-Fighter","吟遊詩人-Bard","契術師-Warlock"],species:["人類 Human"],backgrounds:["侍僧 Acolyte"]};
  const options=process.env.QA_PROFILE_OPTIONS?JSON.parse(fs.readFileSync(process.env.QA_PROFILE_OPTIONS,"utf8")):defaultOptions;
  for(const x of fixtures.out){
   const p=api.profileValues(x.snap,options),v=Object.fromEntries(p.map(r=>[r.cell,r.value]));
   assert.equal(p.length,15);assert.equal(v.AL20,5);assert.equal(v.AL16,5);assert.equal(v.Y7,"人類 Human");assert.equal(v.AY9,"侍僧 Acolyte");
   assert.equal(v.O8,x.snap.spellStore.profiles[0]?.dc??"");assert.equal(v.V8,x.snap.spellStore.profiles[0]?.attack??"");
   assert.equal(v.AB17,"");assert.equal(v.AL17,"");assert.equal(v.O10,"");assert.equal(v.V12,"");
  }
  const profile=Object.fromEntries(api.profileValues(fixtures.mixed[0],options).map(r=>[r.cell,r.value]));
  assert.equal(profile.AB16,"法師-Wizard");assert.equal(profile.AB17,"契術師-Warlock");assert.equal(profile.AL16,3);assert.equal(profile.AL17,3);assert.equal(profile.O8,14);assert.equal(profile.V10,6);assert.equal(profile.AL20,6);
  assert.throws(()=>api.profileValues({...fixtures.mixed[0],className:"法師 4／邪術師 3"},options),/levels/);
  assert.throws(()=>api.profileValues({...fixtures.mixed[0],species:"Unknown"},options),/Unsupported/);
  assert.throws(()=>api.profileValues(fixtures.mixed[0],{...options,classes:[...options.classes,"法師-duplicate"]}),/ambiguous/);
  assert.throws(()=>api.profileValues({...fixtures.mixed[0],spellStore:{...fixtures.mixed[0].spellStore,profiles:[{name:"戰士",dc:10,attack:2}]}},options),/Unmatched/);
  if(process.env.QA_PROFILE_PLAN){
   const plans=fixtures.mixed.map((snapshot,i)=>api.planV551WithProfile({snapshot,identity:who,revision:i+5,mainSheetId:2050592502,dataSheetId:214,spellSheetId:1651112411,dataRowCount:i===0?104:119,conditionalFormats:[],installedNote:api.SLOT_NOTE,options}));
   assert(plans.every(p=>p.profile.expected.length===15&&p.profile.dataStartRow===104&&p.readyForLive===false));
   assert.equal(plans[0].requests.length,116);assert.equal(plans[1].requests.length,115);
   fs.writeFileSync(process.env.QA_PROFILE_PLAN,JSON.stringify(plans));
  }
  console.log("PASS V5.5.1 class/level/species/background and canonical casting profile: 10 single-class + mixed 2014; unsupported/ambiguous identity rejects");
  const slots=api.slotValues({spellStore:fixtures.multiclass}),after=api.slotValues({spellStore:fixtures.multiclassAfter});
  assert.equal(slots.flatMap(x=>x.cells).length,26);
  assert.equal(slots.find(x=>x.key==="l1").cells.filter(x=>x.used).length,2);
  assert.equal(slots.find(x=>x.key==="pact").cells.filter(x=>x.used).length,1);
  assert.equal(after.find(x=>x.key==="l1").used,4);assert.equal(after.find(x=>x.key==="pact").used,2);
  assert.throws(()=>api.slotValues({spellStore:{slots:[{key:"l1",level:1,total:5,used:0}]}}),/Unrepresentable/);
  assert.throws(()=>api.slotValues({spellStore:{slots:[{key:"l1",level:1,total:4,used:5}]}}),/Unrepresentable/);
  const empty=api.slotValues({spellStore:{slots:[]}});
  assert(empty.every(x=>x.total===0&&x.cells.every(c=>!c.available)));
  if(process.env.QA_SLOT_METADATA){
   const meta=JSON.parse(fs.readFileSync(process.env.QA_SLOT_METADATA,"utf8"));
   const plan=api.planNativeSlots({...meta,snapshot:{spellStore:fixtures.multiclass}});
   assert.equal(plan.requests.filter(r=>r.deleteConditionalFormatRule).length,22);
   assert.equal(plan.slots.filter(c=>c.available).length,8);
   assert.equal(plan.slots.filter(c=>c.used).length,4);
   const kept=meta.conditionalFormats.filter((r,i)=>!plan.requests.some(x=>x.deleteConditionalFormatRule?.index===i));
   const nextMeta={...meta,conditionalFormats:kept,installedNote:api.SLOT_NOTE,dataRowCount:104};
   const next=api.planNativeSlots({...nextMeta,snapshot:{spellStore:fixtures.multiclassAfter}});
   assert.equal(next.requests.filter(r=>r.deleteConditionalFormatRule).length,0);
   assert.equal(next.slots.filter(c=>c.used).length,6);
   assert.throws(()=>api.planNativeSlots({...meta,conditionalFormats:[],snapshot:{spellStore:fixtures.multiclass}}),/not established/);
   const bad=JSON.parse(JSON.stringify(meta));bad.conditionalFormats[0].booleanRule.condition.values[0].userEnteredValue="=TRUE";
   assert.throws(()=>api.planNativeSlots({...bad,snapshot:{spellStore:fixtures.multiclass}}),/Unknown slot/);
   fs.writeFileSync(process.env.QA_SLOT_PLAN,JSON.stringify([plan,next]));console.log("NATIVE_SLOT_PLAN_READY 2");
   if(process.env.QA_COMBINED_PLAN){
    const combined=fixtures.mixed.map((snapshot,i)=>api.planCoreWithSlots({...nextMeta,snapshot,identity:who,revision:i+3,mainSheetId:2050592502}));
    assert(combined.every(x=>x.expected.length===70&&x.spell.dataStartRow===74&&x.spell.slots.length===26&&x.requests.length===100&&x.readyForLive===false));
    assert.equal(combined[0].expected.find(x=>x.cell==="C7").value,"QA Sheets 2014 法師3 邪術師3");
    assert.equal(combined[1].spell.groups.find(x=>x.key==="pact").used,2);
    fs.writeFileSync(process.env.QA_COMBINED_PLAN,JSON.stringify(combined));console.log("NATIVE_COMBINED_PLAN_READY 2");
   }
  }
  console.log("PASS 2014 mixed normal/pact slot identity and independent use");
  console.log("PASS actual browser canonical collector vs rendered sheet: "+fixtures.out.length+" class/edition fixtures × 61 numeric/training comparisons; no OAuth or Google write");
  if(process.argv.includes("--emit-native-fixture")){
   const plans=fixtures.native.map((snap,i)=>api.planCore({snapshot:snap,identity:who,revision:i+1,mainSheetId:2050592502,dataSheetId:214,includeSkills:true}));
   // Exact generated API requests for separately authorized, private connector QA.
   const compact=plans.map(p=>({revision:p.revision,expected:p.expected.map(x=>[x.cell,x.value]),data:p.requests[0].updateCells.rows.map(r=>r.values.map(c=>c.userEnteredValue)),cells:p.requests.slice(1).map(r=>[r.updateCells.start.rowIndex,r.updateCells.start.columnIndex,r.updateCells.rows[0].values[0].userEnteredValue])}));
   fs.writeFileSync(process.env.QA_NATIVE_PLAN,JSON.stringify(compact));
   console.log("NATIVE_FIXTURE_READY "+plans.length);
  }
 }finally{await browser.close();}
}
if(process.argv.includes("--browser"))verifyActualCollector().catch(e=>{console.error(e);process.exitCode=1});
