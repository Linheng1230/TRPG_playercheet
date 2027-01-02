const {chromium}=require('playwright'),assert=require('node:assert/strict');
const feat="\u5967\u8853\u9001\u846c\u8005",fid="au-2026/arcane-undertaker";
const readGrant=async p=>p.evaluate(({feat,fid})=>({raw:featGrantedSpells({keepDistinctSources:true}).filter(x=>x.src.includes(feat)),game:grantedSpells2024({confirmedGameplay:true}).filter(x=>x.src.includes(feat)),owned:expansionOwnedFeats().filter(x=>x.feat.id===fid).length,resource:playStatusFeatResources().filter(x=>x.label.includes(feat))}),{feat,fid});
async function testUndertaker(p,width,kind){
 await p.evaluate(kind=>{resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="\u6230\u58eb");S.classConfirmed=true;S.level=1;S.classLevels={"\u6230\u58eb":1};S.base={str:15,dex:12,con:14,int:10,wis:13,cha:8};S.bonus={b2:"str",b1:"con",c1:"",c2:"",c3:""};S.skillsConfirmed=false;S.speciesChoicesConfirmed=false;S.spChoices={};if(kind==="human"){S.bg=BACKGROUNDS.find(b=>b.n==="\u58eb\u5175");S.bgConfirmed=true;S.sp=null;S.spConfirmed=false}else{S.sp=SPECIES.find(x=>x.n==="\u77ee\u4eba");S.spConfirmed=true;S.bg=null;S.bgConfirmed=false}go(1);renderOrigin()},kind);
 if(kind==="human"){await p.locator("#spGrid .pick-card").filter({hasText:"\u4eba\u985e"}).first().click();await p.locator('[data-spch="sizeChoice"]').selectOption("\u4e2d\u578b");await p.locator('[data-spch="hSkill"]').selectOption("\u5bdf\u89ba");await p.locator('[data-spch="hFeat"]').selectOption(feat);}
 else{const bg=await p.evaluate(()=>BACKGROUNDS_2024.find(x=>x.id==="au-2026/covenant-of-the-grave-recruit").n);await p.locator("#bgGrid .pick-card").filter({hasText:bg}).first().click();assert.equal(await p.evaluate(()=>S.bg.feat),feat);}
 const spec=await p.evaluate(feat=>originFeatChoiceSpec2024(feat),feat);
 assert.equal(spec.groups.length,2);assert.deepEqual(spec.groups[0],["\u667a\u529b","\u611f\u77e5","\u9b45\u529b"]);assert.ok(spec.groups[1].length>=1);
 const a=spec.groups[0][0],b=spec.groups[0][kind==="human"?2:1],spell=spec.groups[1][kind==="human"?0:spec.groups[1].length-1];
 const pick=value=>p.locator('[data-originpick="'+kind+'"][data-value="'+value+'"]');
 assert.equal((await readGrant(p)).raw.length,0);
 await pick(a).click();assert.equal(await pick(b).isEnabled(),false);assert.equal((await readGrant(p)).raw.length,0);
 await pick(a).click();assert.equal(await pick(b).isEnabled(),true);await pick(b).click();await pick(spell).click();
 if(kind==="human"){await p.locator("[data-confirm-species-choices]").click();await p.locator(".confirm-sp button.btn-next").click()}else{assert.equal(await p.evaluate(()=>backgroundChoicesReady14()),true);await p.locator(".confirm-bg button.btn-next").click()}
 const got=await readGrant(p);
 assert.equal(got.owned,1);assert.equal(got.raw.length,1,"legal confirmed origin must grant the chosen spell");assert.equal(got.raw[0].n,spell);assert.equal(got.raw[0].lv,0);assert.ok(got.raw[0].note.includes(b));assert.equal(got.game.length,1);assert.equal(got.game[0].n,spell);assert.equal(got.game[0].mode,"feature");assert.ok(got.game[0].note.includes(b));assert.equal(got.resource.length,1);assert.equal(got.resource[0].max,1);assert.equal(got.resource[0].rest,"long");
 await p.evaluate(()=>{go(6);renderSpells()});const card=p.locator('#spellBody [data-fixed-spell="'+spell+'"]');assert.equal(await card.count(),1);assert.equal(await card.isVisible(),true);assert.ok((await card.innerText()).includes(feat));
 const saved=await p.evaluate(()=>JSON.parse(JSON.stringify(serialize())));const restored=await p.evaluate(s=>{const r=deserialize(s);go(6);renderSpells();return r.ok},saved);assert.equal(restored,true);assert.equal(await card.count(),1);assert.equal((await readGrant(p)).raw[0].n,spell);
 await p.evaluate(()=>{go(11);renderPlayStatusTab()});
 const play=await p.evaluate(spell=>{const id="2024:"+SPELLS.find(x=>x.n===spell).identifier;const row=playStatusSpellRows5R().picked.find(x=>x.id===id);return {choices:row?.castChoices?.map(x=>x.label),slots:playStatusSlots().length}},spell);
 assert.deepEqual(play.choices,["\u6232\u6cd5\uff08\u4e0d\u8017\u6cd5\u8853\u4f4d\uff09"]);assert.equal(play.slots,0);
 const denied=await p.evaluate(({kind,feat,fid,a,b,spell})=>{const check=()=>({grants:featGrantedSpells({keepDistinctSources:true}).filter(x=>x.src.includes(feat)).length,owned:expansionOwnedFeats().filter(x=>x.feat.id===fid).length});const original=S.originFeatChoices[kind].picks.slice(),out=[];for(const bad of [[a,b],[b,"QA-UNKNOWN"],[spell],[b,spell,spell]]){S.originFeatChoices[kind].picks=bad;out.push(check())}S.originFeatChoices[kind].picks=original;if(kind==="human"){const prev=S.spChoices.hFeat;S.spChoices.hFeat="";out.push(check());S.spChoices.hFeat=prev}else{const prev=S.bg;S.bg=null;out.push(check());S.bg=prev}return out},{kind,feat,fid,a,b,spell});assert.deepEqual(denied,Array.from({length:5},()=>({grants:0,owned:0})));
 const recoverySaved=await p.evaluate(()=>{const pool=classSkillPool(S.cls).filter(n=>!skillPriorGrantSources().has(n));S.skills=new Set(pool.slice(0,S.cls.skc));S.skillsConfirmed=true;return JSON.parse(JSON.stringify(serialize()))});
 const variants=[["all-unknown",["QA-UNKNOWN-ABILITY","QA-UNKNOWN-SPELL"],[]],["partial-unknown",[b,"QA-UNKNOWN"],[b]],["extra-unknown",[b,spell,"QA-UNKNOWN"],[b,spell]],["two-abilities",[a,b],[a,b]],["duplicate",[b,b],[b,b]]];
 for(const [label,picks,retained] of variants){
  const altered=JSON.parse(JSON.stringify(recoverySaved));altered.originFeatChoices[kind].picks=picks;
  const before=await p.evaluate(({altered,kind})=>{const r=deserialize(altered);go(1);renderOrigin();return {ok:r.ok,confirmed:kind==="background"?S.bgConfirmed:S.spConfirmed,skillsConfirmed:S.skillsConfirmed,speciesChoicesConfirmed:S.speciesChoicesConfirmed,picks:S.originFeatChoices[kind].picks,ready:kind==="background"?backgroundChoicesReady14():speciesChoicesReady(),enabled:[...document.querySelectorAll('[data-originpick="'+kind+'"]')].filter(x=>!x.disabled).length}},{altered,kind});
  console.log("RECOVERY_VARIANT",width,kind,label,JSON.stringify(before));
  assert.equal(before.ok,true);assert.equal(before.confirmed,false);assert.equal(before.skillsConfirmed,false);assert.deepEqual(before.picks,retained);assert.ok(before.enabled>0);if(kind==="human")assert.equal(before.speciesChoicesConfirmed,false,label+" must re-confirm previous invalid choices");
  if(label==="all-unknown")await pick(b).click();
  if(label==="two-abilities")await pick(a).click();
  if(label==="duplicate")await pick(b).click();
  if(label!=="extra-unknown")await pick(spell).click();
  if(kind==="human"){await p.locator("[data-confirm-species-choices]").click({timeout:5000});await p.locator(".confirm-sp button.btn-next").click({timeout:5000})}else{await p.locator(".confirm-bg button.btn-next").click({timeout:5000})}
  const after=await p.evaluate(({kind,saved})=>({confirmed:kind==="background"?S.bgConfirmed:S.spConfirmed,picks:S.originFeatChoices[kind].picks,id:S.id===saved.id,owned:expansionOwnedFeats().filter(x=>x.feat.id==="au-2026/arcane-undertaker").length}),{kind,saved:recoverySaved});
  assert.equal(after.confirmed,true);assert.deepEqual(after.picks,[b,spell]);assert.equal(after.id,true);assert.equal(after.owned,1);
 }
 const legacy=JSON.parse(JSON.stringify(recoverySaved));legacy.originFeatChoices[kind].picks=["QA-UNKNOWN-ABILITY","QA-UNKNOWN-SPELL"];delete legacy[kind==="background"?"bgConfirmed":"spConfirmed"];const legacyState=await p.evaluate(({legacy,kind})=>{const r=deserialize(legacy);go(1);renderOrigin();return {ok:r.ok,confirmed:kind==="background"?S.bgConfirmed:S.spConfirmed,skillsConfirmed:S.skillsConfirmed,ready:kind==="background"?backgroundChoicesReady14():speciesChoicesReady()}},{legacy,kind});
 assert.deepEqual(legacyState,{ok:true,confirmed:false,skillsConfirmed:false,ready:false});console.log("RECOVERY_VARIANTS_PASS",width,kind);
 console.log("UNDERTAKER_PASS",width,kind,spell,b);
}
async function testOrphanSources(page,width){const findings=[];
const res=await page.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="\u6230\u58eb");S.classConfirmed=true;S.level=1;S.classLevels={[S.cls.n]:1};S.sp=SPECIES_2024.find(x=>x.n==="\u534a\u8eab\u4eba");S.spConfirmed=true;S.speciesChoicesConfirmed=true;S.bg=BACKGROUNDS_2024.find(x=>x.n==="\u58eb\u5175");S.bgConfirmed=true;S.base={str:15,dex:12,con:14,int:10,wis:13,cha:8};S.bonus={b2:"str",b1:"con",c1:"",c2:"",c3:""};const feat=Object.keys(FEATS).find(x=>featId5R(x)==="skilled");const spec=originFeatChoiceSpec2024(feat),base=skillPriorGrantSources(),eligible=classSkillPool(S.cls).filter(x=>!base.has(x)&&spec.opts.includes(x));const skill=eligible[0];const picks=[skill,...spec.opts.filter(x=>x!==skill&&!base.has(x)).slice(0,2)];if(!skill||picks.length!==3||!originFeatPicksReady2024(spec,picks))throw Error("fixture choices not valid");S.skills=new Set(eligible.slice(0,S.cls.skc));S.skillsConfirmed=true;const saved=JSON.parse(JSON.stringify(serialize()));
const read=(raw)=>{const r=deserialize(JSON.parse(JSON.stringify(raw)));go(3);renderSkills();return {ok:r.ok,id:S.id,species:S.sp.n,actualFeat:originFeats(),granted:skillPriorGrantSources().get(skill)||null,skillSelected:S.skills.has(skill),skillsConfirmed:S.skillsConfirmed,legal:classSkillSelectionValid(),tools:proficiencySummary14().tools,choice:effectiveOriginFeatChoices().filter(x=>x.feat===feat).length}};
const good=read(saved), cases={};for(const key of ["human","warlockLessons","qa-obsolete-origin"]){const bad=JSON.parse(JSON.stringify(saved));bad.originFeatChoices[key]={feat,picks};cases[key]=read(bad)}
return {skill,feat,picks,good,cases}});
assert.equal(res.good.ok,true);assert.equal(res.good.granted,null);assert.equal(res.good.skillSelected,true);assert.equal(res.good.legal,true);for(const [key,x] of Object.entries(res.cases)){assert.equal(x.ok,true);assert.deepEqual(x.actualFeat,res.good.actualFeat);if(x.granted!==null||x.choice!==0||!x.legal)findings.push([width,key,x.granted,x.choice,x.legal,x.skillsConfirmed]);}assert.deepEqual(findings,[],"orphan source must not grant proficiency or displace class skill");console.log("ORPHAN_SOURCE_PASS",width);
}
async function testWarlockOriginSources(page,width){
const res=await page.evaluate(()=>{
for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");
resetState();S.ruleset="2024";syncRulesetUI();
const cls="\u90aa\u8853\u5e2b",lesson="\u5148\u6c11\u6559\u8aa8";
S.cls=CLASSES.find(x=>x.n===cls);S.classConfirmed=true;S.level=2;S.classLevels={[cls]:2};S.sp=SPECIES_2024.find(x=>x.n==="\u534a\u8eab\u4eba");S.spConfirmed=true;S.speciesChoicesConfirmed=true;S.bg=BACKGROUNDS_2024.find(x=>x.n==="\u58eb\u5175");S.bgConfirmed=true;S.base={str:10,dex:14,con:14,int:16,wis:13,cha:18};
const feat=id=>Object.keys(FEATS).find(x=>featId5R(x)===id),skilled=feat("skilled"),crafter=feat("crafter"),musician=feat("musician");
const spec=originFeatChoiceSpec2024(skilled);const skill=classSkillPool(S.cls).find(x=>spec.opts.includes(x)&&!skillPriorGrantSources().has(x));
const tools=originFeatChoiceSpec2024(crafter).opts;const sp=[skill,...tools.filter(x=>spec.opts.includes(x)).slice(-2)],cp=tools.slice(0,3);
if(!originFeatPicksReady2024(spec,sp)||!originFeatPicksReady2024(originFeatChoiceSpec2024(crafter),cp))throw Error("invalid fixture");
const filler=INVOCATIONS.find(x=>x.lv<=2&&!x.req&&x.n.includes("\u5fc3\u9748")&&x.n!==lesson)||INVOCATIONS.find(x=>x.lv<=2&&!x.req&&x.n!==lesson&&x.d?.includes("\u5c08\u6ce8"));
const st=classChoiceStore2024(cls);st.lessonsFeat=skilled;st.invocationRepeats=[{id:"r1",n:lesson,feat:crafter}];S.invocations=new Set([lesson,filler.n]);S.originFeatChoices.warlockLessons={feat:skilled,picks:sp};S.originFeatChoices["warlockLessons:r1"]={feat:crafter,picks:cp};
if(!selectedInvocationsLegal2024())throw Error("fixture invocation invalid");
const saved=JSON.parse(JSON.stringify(serialize()));
const read=raw=>{const r=deserialize(JSON.parse(JSON.stringify(raw)));go(11);renderPlayStatusTab();return {ok:r.ok,id:S.id,level:S.level,legal:validLessonInvocationSelections2024().map(x=>x.key),effective:effectiveOriginFeatChoices().map(x=>x.feat),skill:skillPriorGrantSources().get(skill)||null,tools:proficiencySummary14().tools,canonicalTools:[...sp.slice(1),...cp].map(x=>displayName5R("tools",x))}};
const good=read(saved),cases={};
for(const label of ["removed","below","mismatched","repeat-removed","unknown-key"]){const bad=JSON.parse(JSON.stringify(saved));if(label==="removed")bad.invocations=bad.invocations.filter(x=>x!==lesson);else if(label==="below"){bad.level=1;bad.classLevels={[cls]:1}}else if(label==="mismatched")bad.classChoices2024[cls].lessonsFeat=musician;else if(label==="repeat-removed")bad.classChoices2024[cls].invocationRepeats=[];else bad.originFeatChoices["warlockLessons:NOT-OWNED"]={feat:musician,picks:originFeatChoiceSpec2024(musician).opts.slice(0,3)};cases[label]=read(bad)}
return {skill,skilled,crafter,musician,sp,cp,good,cases};
});
assert.equal(res.good.ok,true);assert.deepEqual(res.good.legal,["warlockLessons","warlockLessons:r1"]);assert.deepEqual(res.good.effective,[res.skilled,res.crafter]);assert.ok(res.good.skill);for(const x of res.good.canonicalTools)assert.ok(res.good.tools.includes(x),x);
for(const key of ["removed","below"]){const x=res.cases[key];assert.equal(x.ok,true);assert.deepEqual(x.effective,[]);assert.equal(x.skill,null);for(const tool of res.good.canonicalTools)assert.ok(!x.tools.includes(tool),tool)}
assert.deepEqual(res.cases.mismatched.effective,[res.crafter]);assert.equal(res.cases.mismatched.skill,null);assert.deepEqual(res.cases["repeat-removed"].effective,[res.skilled]);assert.ok(res.cases["repeat-removed"].skill);assert.deepEqual(res.cases["unknown-key"].effective,[res.skilled,res.crafter]);console.log("WARLOCK_SOURCE_PASS",width);
}
async function testWarlockGroupedOriginChoices(page,width){
const failures=[];
const res=await page.evaluate(()=>{
for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");
resetState();S.ruleset="2024";syncRulesetUI();
const cls="\u90aa\u8853\u5e2b",lesson="\u5148\u6c11\u6559\u8aa8";
S.cls=CLASSES.find(x=>x.n===cls);S.classConfirmed=true;S.level=2;S.classLevels={[cls]:2};S.sp=SPECIES_2024.find(x=>x.n==="\u534a\u8eab\u4eba");S.spConfirmed=true;S.speciesChoicesConfirmed=true;S.bg=BACKGROUNDS_2024.find(x=>x.n==="\u58eb\u5175");S.bgConfirmed=true;S.base={str:10,dex:14,con:14,int:16,wis:13,cha:18};
const feat=id=>Object.keys(FEATS).find(x=>featId5R(x)===id),skilled=feat("skilled"),crafter=feat("crafter"),musician=feat("musician");

const au=feat("au-2026/arcane-undertaker"),spec=originFeatChoiceSpec2024(au);
if(!spec?.groups||!originFeatOptions().includes(au))throw Error("grouped feat unavailable");
const cp=originFeatChoiceSpec2024(crafter).opts.slice(0,3);
const filler=INVOCATIONS.find(x=>x.lv<=2&&!x.req&&x.n.includes("\u5fc3\u9748")&&x.n!==lesson)||INVOCATIONS.find(x=>x.lv<=2&&!x.req&&x.n!==lesson&&x.d?.includes("\u5c08\u6ce8"));
const results=[];
for(const position of ["first","repeat"]){
 const key=position==="first"?"warlockLessons":"warlockLessons:r1";
 const other=position==="first"?"warlockLessons:r1":"warlockLessons";
 const st=classChoiceStore2024(cls);st.lessonsFeat=position==="first"?au:crafter;st.invocationRepeats=[{id:"r1",n:lesson,feat:position==="repeat"?au:crafter}];S.invocations=new Set([lesson,filler.n]);S.originFeatChoices[other]={feat:crafter,picks:cp};
 const good=[spec.groups[0][0],spec.groups[1][0]];
 const read=()=>({picks:S.originFeatChoices[key]?.picks,canonical:originFeatPicksReady2024(spec,S.originFeatChoices[key]?.picks),legal:validLessonInvocationSelections2024().map(x=>x.key),ready:invocationRepeatChoicesReady2024(),selected: selectedInvocationsLegal2024(),owned:originFeats().includes(au),raw:featGrantedSpells({keepDistinctSources:true}).filter(x=>x.src.includes(au)).map(x=>x.n),game:grantedSpells2024({confirmedGameplay:true}).filter(x=>x.src.includes(au)).map(x=>x.n),expansion:expansionOwnedFeats().filter(x=>x.feat.id==="au-2026/arcane-undertaker").length});
 for(const [label,picks] of [["good",good],["double-ability",spec.groups[0].slice(0,2)],["double-spell",spec.groups[1].slice(0,2)]]){
  S.originFeatChoices[key]={feat:au,picks};const direct=read(),saved=JSON.parse(JSON.stringify(serialize()));const loaded=deserialize(saved);go(11);renderPlayStatusTab();const imported={ok:loaded.ok,...read()};
  results.push({position,key,label,direct,imported,saved,expectedSpell:good[1],remove:picks[1],add:label==='double-ability'?good[1]:good[0]});
 }
}
return results;

});

for(const x of res){
 const record=(cond,tag)=>{if(!cond)failures.push([width,x.position,x.label,tag].join("/"))};
 record(x.imported.ok,"import");
 const grant=(v)=>v.expansion===1&&v.raw.length===1&&v.raw[0]===x.expectedSpell&&v.game.length===1&&v.game[0]===x.expectedSpell;
 if(x.label==="good"){record(x.direct.canonical&&x.direct.ready&&x.direct.legal.includes(x.key)&&x.imported.canonical&&x.imported.ready&&x.imported.owned&&grant(x.direct)&&grant(x.imported),"valid control");continue}
 for(const [stage,v] of [["direct",x.direct],["imported",x.imported]])record(!v.canonical&&!v.ready&&!v.selected&&!v.owned&&!v.legal.includes(x.key)&&v.raw.length===0&&v.game.length===0&&v.expansion===0,stage+" invalid group blocked");
 await page.evaluate(raw=>{deserialize(raw);go(5)},x.saved);
 const btn=(value)=>page.locator('[data-originpick='+JSON.stringify(x.key)+'][data-value='+JSON.stringify(value)+']');
 await btn(x.remove).click({timeout:5000});
 await btn(x.add).click({timeout:5000});
 const fixed=await page.evaluate(key=>{const x=S.originFeatChoices[key],spec=originFeatChoiceSpec2024(x.feat),copy=JSON.parse(JSON.stringify(serialize()));const result=deserialize(copy);return {ok:result.ok,ready:originFeatPicksReady2024(spec,S.originFeatChoices[key].picks),legal:selectedInvocationsLegal2024(),owned:originFeats().includes(x.feat),raw:featGrantedSpells({keepDistinctSources:true}).filter(g=>g.src.includes(x.feat)).map(g=>g.n),game:grantedSpells2024({confirmedGameplay:true}).filter(g=>g.src.includes(x.feat)).map(g=>g.n),expansion:expansionOwnedFeats().filter(g=>g.feat.id==="au-2026/arcane-undertaker").length}},x.key);
 record(fixed.ok&&fixed.ready&&fixed.legal&&fixed.owned&&grant(fixed),"click repair and reload");
 console.log("GROUP_RECOVERY",width,x.position,x.label,JSON.stringify(fixed));
}
assert.deepEqual(failures,[],"invalid grouped origin options must not be confirmed or granted");
console.log("WARLOCK_GROUP_SELECTION_PASS",width);
}
async function testHumanDuplicateOrigin(page,width){
const failures=[];
const fixture=await page.evaluate(()=>{
 for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");
 resetState();S.ruleset="2024";syncRulesetUI();
 const cls="\u6230\u58eb",tough=Object.keys(FEATS).find(x=>featId5R(x)==="tough"),target=BACKGROUNDS_2024.find(b=>b.feat===tough);
 if(!target||!tough)throw Error("fixture invalid");
 S.cls=CLASSES.find(c=>c.n===cls);S.classConfirmed=true;S.classLevels={[cls]:1};S.level=1;S.bg=BACKGROUNDS_2024.find(x=>x.n==="\u58eb\u5175");S.bgConfirmed=false;S.sp=null;S.spConfirmed=false;S.speciesChoicesConfirmed=false;S.base={str:15,dex:12,con:14,int:10,wis:13,cha:8};go(1);renderOrigin();
 return {tough,bg:target.n};
});
await page.locator("#spGrid .pick-card").filter({hasText:"\u4eba\u985e"}).first().click();
await page.locator('[data-spch="sizeChoice"]').selectOption("\u4e2d\u578b");
await page.locator('[data-spch="hSkill"]').selectOption("\u5bdf\u89ba");
await page.locator('[data-spch="hFeat"]').selectOption(fixture.tough);
const before=await page.evaluate(()=>({feat:S.spChoices.hFeat,ready:speciesChoicesReady(),bgConfirmed:S.bgConfirmed,spConfirmed:S.spConfirmed,choicesConfirmed:S.speciesChoicesConfirmed}));
await page.locator("[data-confirm-species-choices]").click();
await page.locator(".confirm-sp button.btn-next").click();
const open=await page.evaluate(()=>({feat:S.spChoices.hFeat,ready:speciesChoicesReady(),bgConfirmed:S.bgConfirmed,spConfirmed:S.spConfirmed,choicesConfirmed:S.speciesChoicesConfirmed}));
await page.evaluate(()=>{go(1);renderOrigin()});assert.ok(before.ready&&open.spConfirmed&&open.choicesConfirmed,"Human feat must initially be confirmed");
await page.locator("#bgGrid [data-bg-name="+JSON.stringify(fixture.bg)+"]").click({timeout:6000});

await page.evaluate(()=>{window.qaOriginDuplicateCheck=()=>({id:S.id,bg:S.bg.n,feat:S.spChoices.hFeat||"",ready:speciesChoicesReady(),spConfirmed:S.spConfirmed,choicesConfirmed:S.speciesChoicesConfirmed,origin:originFeats(),select:document.querySelector('[data-spch="hFeat"]')?.value,enabled:!document.querySelector('[data-spch="hFeat"]')?.disabled,skill:S.spChoices.hSkill,size:S.spChoices.sizeChoice,selected:playStatusSelectedFeats().map(x=>({name:x.name,source:x.source}))});});
const after=await page.evaluate(()=>({state:window.qaOriginDuplicateCheck(),saved:serialize()}));

const record=(cond,label)=>{if(!cond)failures.push([width,label].join("/"))};
const noDuplicate=v=>v.origin.filter(n=>n===fixture.tough).length===1&&v.selected.filter(x=>x.name===fixture.tough).length===1&&!v.ready&&!v.spConfirmed&&!v.choicesConfirmed&&v.enabled&&v.select===""&&v.skill==="\u5bdf\u89ba"&&v.size==="\u4e2d\u578b";
record(noDuplicate(after.state),"switch invalidates exactly human conflict");
const corrupt=JSON.parse(JSON.stringify(after.saved));corrupt.spChoices.hFeat=fixture.tough;corrupt.spConfirmed=true;corrupt.speciesChoicesConfirmed=true;
const imported=await page.evaluate(saved=>{const r=deserialize(saved);go(1);renderOrigin();return {ok:r.ok,...window.qaOriginDuplicateCheck()}},corrupt);
record(imported.ok&&noDuplicate(imported)&&imported.id===after.state.id,"duplicate import unlocks");
if(imported.enabled&&!imported.spConfirmed){
 const replacement=await page.evaluate(()=>Object.keys(FEATS).find(x=>featId5R(x)==="alert"));
 await page.locator('[data-spch="hFeat"]').selectOption(replacement);
 await page.locator("[data-confirm-species-choices]").click();
 await page.locator(".confirm-sp button.btn-next").click();
 const restored=await page.evaluate(()=>{const saved=serialize(),r=deserialize(saved);go(1);renderOrigin();return {ok:r.ok,...window.qaOriginDuplicateCheck()}});
 record(restored.ok&&restored.spConfirmed&&restored.choicesConfirmed&&restored.ready&&restored.origin.includes(replacement)&&restored.origin.filter(n=>n===fixture.tough).length===1&&restored.id===after.state.id,"distinct repair and reload");
}
else record(false,"invalid choice repair must be available");
const controls=await page.evaluate(saved=>{
 const r=[];
 const lookup=id=>Object.keys(FEATS).find(x=>featId5R(x)===id);
 const miBg=BACKGROUNDS_2024.find(b=>b.feat.startsWith("\u6cd5\u8853\u65b0\u624b(")),skilled=lookup("skilled"),skBg=BACKGROUNDS_2024.find(b=>b.feat===skilled),all=originFeatChoiceSpec2024(skilled).opts;
 for(const kind of ["same-mi","different-mi","repeat-skilled"]){
  const v=JSON.parse(JSON.stringify(saved));v.bg=kind==="repeat-skilled"?skBg.n:miBg.n;v.spConfirmed=true;v.speciesChoicesConfirmed=true;v.originFeatChoices={};
  if(kind==="repeat-skilled"){v.spChoices.hFeat=skilled;v.originFeatChoices.background={feat:skilled,picks:all.slice(0,3)};v.originFeatChoices.human={feat:skilled,picks:all.slice(3,6)}}
  else v.spChoices.hFeat=kind==="same-mi"?miBg.feat:originFeatOptions().find(x=>x.startsWith("\u6cd5\u8853\u65b0\u624b(")&&x!==miBg.feat);
  const r0=deserialize(v);go(1);renderOrigin();const st=window.qaOriginDuplicateCheck(),opt=[...document.querySelectorAll('[data-spch="hFeat"] option')].map(x=>x.value);
  r.push({kind,ok:r0.ok,state:st,expected:v.spChoices.hFeat,option:opt.includes(v.spChoices.hFeat),effective:effectiveOriginFeatChoices().map(x=>x.feat),picks:effectiveOriginFeatChoices().flatMap(x=>x.picks||[])});
 }
 return r;
},corrupt);
for(const x of controls){const ok=x.kind==="same-mi"?x.ok&&!x.state.spConfirmed&&!x.state.ready&&!x.option&&x.state.origin.filter(n=>n===x.expected).length===1:x.kind==="different-mi"?x.ok&&x.state.spConfirmed&&x.state.ready&&x.option&&x.state.origin.includes(x.expected):x.ok&&x.state.spConfirmed&&x.state.ready&&x.option&&x.effective.filter(n=>n===x.expected).length===2&&new Set(x.picks).size===6;record(ok,x.kind)}
await page.evaluate(()=>{delete window.qaOriginDuplicateCheck});
assert.deepEqual(failures,[],"duplicate native Human origin sources must recover without losing other choices");
console.log("HUMAN_ORIGIN_DUPLICATE_RECOVERY_PASS",width);

}
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
 try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(process.env.QA_URL||'http://127.0.0.1:18769/index.html',{waitUntil:'networkidle'});
  if(await page.locator('#firstVisitModal.open').count())await page.locator('#firstVisitExpert').click();
  if(await page.locator('#closeRuleset').isVisible())await page.locator('#closeRuleset').click();
  const ref=await page.evaluate(()=>{
   S.ruleset='2024';syncRulesetUI();go(12);refTab='gfeat';Object.assign(gfeatRefFilter,{q:'',category:'all',purpose:'all',source:'all',edition:'official'});gfeatRefFilter.abilities.clear();renderRef();
   return {battleLoaded:SPELLS.some(sp=>sp.identifier==="battle-familiar"&&sp.lv===2&&sp.expansion==="AU"),total:document.querySelectorAll('tr[data-gfeat-id]').length,au:document.querySelectorAll('tr[data-feat-source-key="au"]').length,rhw:document.querySelectorAll('tr[data-feat-source-key="rthw"]').length,hold:document.querySelectorAll('tr[data-feat-source-key="au"] [data-expansion-hold]').length,source:document.querySelector('[data-feat-source="au-2026/arcane-artist"]').innerText,overflow:document.body.scrollWidth-innerWidth}
  });
  assert.equal(ref.battleLoaded,true);assert.equal(ref.total,157);assert.equal(ref.au,27);assert.equal(ref.rhw,0);assert.equal(ref.hold,0);assert.match(ref.source,/Arcana Unleashed/);assert.ok(ref.overflow<=2,JSON.stringify(ref));
  await page.locator('[data-gf-source="au"]').click();assert.equal(await page.locator('tr[data-gfeat-id]').count(),27);
  assert.equal(await page.locator('[data-gfeat-id="au-2026/warlike-familiar"] [data-feat-import]').count(),1);
  await page.evaluate(()=>{S.ruleset='2024';S.cls=CLASSES.find(c=>c.n==='戰士');S.level=1;S.classLevels={'戰士':1};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.bgConfirmed=true;S.sp=null;S.spConfirmed=false;S.skillsConfirmed=false;S.speciesChoicesConfirmed=false;S.spChoices={};S.base={str:15,dex:12,con:14,int:10,wis:13,cha:8};S.bonus={b2:'str',b1:'con',c1:'',c2:'',c3:''};go(1);renderOrigin();});
  await page.locator('#spGrid .pick-card').filter({hasText:'人類'}).first().click();
  await page.locator('[data-spch="sizeChoice"]').selectOption('中型');
  await page.locator('[data-spch="hSkill"]').selectOption('察覺');
  const opt=page.locator('[data-spch="hFeat"]');assert.equal(await opt.locator('option[value="奧術藝術家"]').count(),1);
  assert.match(await opt.locator('option[value="奧術藝術家"]').innerText(),/AU/);
  assert.equal(await opt.locator('option[value="奧術送葬者"]').count(),1);
  await opt.selectOption('奧術藝術家');
  assert.equal(await page.locator('[data-confirm-species-choices]').isEnabled(),false);
  await page.locator('[data-originpick="human"][data-value="感知"]').click();
  await page.locator('[data-confirm-species-choices]').click();
  await page.locator('.confirm-sp button.btn-next').click();
  const result=await page.evaluate(()=>{
   const grants=featGrantedSpells({keepDistinctSources:true}),r=playStatusFeatResources(),saved=serialize(),restored=deserialize(JSON.parse(JSON.stringify(saved)));
   return {grant:grants.find(g=>g.src.includes('奧術藝術家')),resource:r.find(x=>x.label.includes('激勵魔法')),choices:S.originFeatChoices.human,restored:restored.ok,tool:proficiencySummary14().tools,feat:playStatusSelectedFeats().find(x=>x.name==='奧術藝術家')};
  });
  assert.ok(result.grant,JSON.stringify(result));assert.match(result.grant.note,/施法屬性：感知/);assert.equal(result.resource.max,1);assert.equal(result.resource.rest,'long');assert.equal(result.restored,true);assert.deepEqual(result.choices.picks,['感知']);assert.doesNotMatch(result.tool,/感知/);assert.ok(result.feat);
  const speed=await page.evaluate(()=>{S.spChoices.hFeat='變形者解剖學';delete S.originFeatChoices.human;return speedInfo().total});
  assert.equal(speed,35);
  // RHW Sharp Eye: real Human origin selection must preserve the special success-only consumption hint.
  await page.evaluate(()=>{S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='戰士');S.level=5;S.classLevels={'戰士':5};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.bgConfirmed=true;S.sp=null;S.spConfirmed=false;S.skillsConfirmed=false;S.speciesChoicesConfirmed=false;S.spChoices={};S.originFeatChoices={};go(1);renderOrigin()});
  await page.locator('#spGrid .pick-card').filter({hasText:'人類'}).first().click();await page.locator('[data-spch="sizeChoice"]').selectOption('中型');await page.locator('[data-spch="hSkill"]').selectOption('察覺');
  assert.match(await page.locator('[data-spch="hFeat"] option[value="銳眼"]').innerText(),/RHW/);await page.locator('[data-spch="hFeat"]').selectOption('銳眼');await page.locator('[data-confirm-species-choices]').click();await page.locator('.confirm-sp button.btn-next').click();
  const sharp=await page.evaluate(()=>{const first=playStatusFeatResources().find(x=>x.label.includes('銳眼'));const restored=deserialize(JSON.parse(JSON.stringify(serialize()))).ok;const name=S.spChoices.hFeat;go(11);renderPlayStatusTab();return {first,restored,name}});
  assert.equal(sharp.restored,true);assert.equal(sharp.name,'銳眼');assert.equal(sharp.first.max,3);assert.equal(sharp.first.rest,'long');assert.match(sharp.first.rule,/檢定失敗不消耗/);
  const sharpCard=page.locator('[data-ps-resource='+JSON.stringify(sharp.first.k)+']'),sharpHint=page.locator('[data-ps-res-help='+JSON.stringify(sharp.first.k)+']');assert.equal(await sharpCard.count(),1);assert.equal(await sharpHint.count(),1);
  const visible=await sharpHint.innerText();assert.match(visible,/搜索或研究/);assert.match(visible,/檢定失敗不消耗/);assert.match(visible,/成功才扣除/);assert.doesNotMatch(visible,/每次使用請手動扣除/);
  const survivor=await page.evaluate(()=>{S.spChoices.hFeat='生存者';renderPlayStatusTab();return playStatusFeatResources().find(x=>x.label.includes('鋼鐵心志'))});
  assert.equal(survivor.max,1);assert.equal(survivor.rest,'long');assert.doesNotMatch(survivor.effect,/成功才扣除/);
  console.log('SHARP_EYE_HINT_REGRESSION_PASS',width);
  await testUndertaker(page,width,'human');await testUndertaker(page,width,'background');
  await testOrphanSources(page,width);await testWarlockOriginSources(page,width);await testWarlockGroupedOriginChoices(page,width);await testHumanDuplicateOrigin(page,width);
  const blocked=await page.evaluate(()=>{S.ruleset='2014';return originFeatOptions().includes('奧術藝術家')});assert.equal(blocked,false);
  assert.deepEqual(errors,[]);console.log('PASS',width,JSON.stringify({ref,grant:result.grant.n,resource:result.resource.max,speed}));
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
