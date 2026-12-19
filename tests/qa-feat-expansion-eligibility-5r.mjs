import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { evaluateExpansionGuard as guard, checkExpansionFeatEligibility as eligible,
  checkExpansionFeatChoices as choices, expansionFeatAsiBonus as asi,
  activeExpansionFeatChoices as activeChoices, projectExpansionFeatSelection as project,
  encodeExpansionFeatSlot as encodeSlot, restoreExpansionFeatSlot as restoreSlot,
  projectExpansionSourceCandidate as sourceCandidate } from "../assets/feat-expansion-eligibility-5r.mjs";
let passed = 0;
const check = (actual, expected, label) => { assert.equal(actual,expected,label); passed++; };
const base = {source:"doki-v9.1",id:"third-party/doki-v9.1/test",category:"general",minLevel:4,
  purpose:"life",lifeSlotAllowed:true,asiBonus:0,contentApproved:true,runtimeReady:true,enabled:true,
  guard:{all:[{ability:"str",minimum:10},{trait:"existing_climb_speed",positive:true}]},choices:[]};
const ctx = {mode:"2024-house",slot:"life",level:4,slotAvailable:true,providerAuthorized:true,
  enabledSources:["doki-v9.1","frhof-2025"],ownedIds:[],originGrantIds:[],
  abilities:{str:10,dex:10,con:10,int:10,wis:10,cha:10},traits:{existing_climb_speed:30},
  skillIds:["history","deception"],toolIds:["flute","lute"],proficientToolKinds:{musical_instrument:["flute","lute"]},
  featureIds:[],choicePools:{proficient_tool:["flute","lute"],available_language:["elvish"]}};
check(eligible(base,ctx).ok,true,"valid");
check(eligible({...base,id:[base.id]},ctx).reason,"invalid_source_id","array ID rejected");
check(asi({...base,asiBonus:1},"2024-house"),0,"House life ASI removed even in ordinary slot");
check(asi({...base,asiBonus:1},"2024"),1,"original ASI preserved");
check(asi({...base,purpose:"combat",asiBonus:1},"2024-house"),1,"combat ASI preserved");
check(asi({...base,asiBonus:"1"},"2024-house"),null,"invalid ASI");
for (const [c,why] of [
  [{mode:"2014"},"wrong_mode"],[{mode:"wow"},"wrong_mode"],[{mode:"2024"},"wrong_mode"],
  [{providerAuthorized:false},"source_unavailable"],[{enabledSources:[]},"source_unavailable"],
  [{slotAvailable:false},"no_existing_slot"],[{level:3},"level_required"],[{level:"4"},"invalid_acquisition"],
  [{slot:"origin"},"wrong_slot"],[{ownedIds:[base.id]},"already_owned"],
  [{ownedIds:undefined},"ownership_context_required"],[{abilities:{str:9}},"prerequisite_required"],
  [{traits:{existing_climb_speed:0}},"prerequisite_required"],[{traits:{}},"prerequisite_required"]
]) check(eligible(base,{...ctx,...c}).reason,why,why);
for (const [r,why] of [
  [{enabled:false},"not_runtime_ready"],[{runtimeReady:false},"not_runtime_ready"],
  [{contentApproved:false},"not_runtime_ready"],[{source:"unknown"},"invalid_source_id"],
  [{id:"test"},"invalid_source_id"],[{asiBonus:1},"life_slot_denied"],[{purpose:"combat"},"life_slot_denied"],
  [{lifeSlotAllowed:false},"life_slot_denied"],[{guard:{any:[]}},"unsupported_guard"],
  [{guard:{all:[{unknown:true}]}},"unsupported_guard"],
  [{guard:{any:[{ability:"str",minimum:1},{unknown:true}]}},"unsupported_guard"]
]) check(eligible({...base,...r},ctx).reason,why,why);
check(guard({any:[{ability:"str",minimum:11},{ability:"dex",minimum:10}]},ctx),true,"OR");
check(guard({all:[{ability:"str",minimum:11},{ability:"dex",minimum:10}]},ctx),false,"AND");
check(guard({proficiency:"skill",id:"history"},ctx),true,"skill");
check(guard({proficiency:"tool_kind",id:"musical_instrument",minimum:2},ctx),true,"instrument count");
check(guard({proficiency:"tool_kind",id:"musical_instrument",minimum:2},{...ctx,toolIds:["flute"]}),false,"no unowned tool");
const two={...base,choices:[{key:"tools",kind:"proficient_tool",count:2}]};
check(choices(two,{tools:["flute","lute"]},ctx).ok,true,"choices");
check(choices(two,{tools:["flute","flute"]},ctx).ok,false,"duplicate");
check(choices(two,{tools:["flute","drum"]},ctx).ok,false,"unavailable");
check(choices(two,{},ctx).ok,false,"missing");
check(choices(two,{tools:["flute","lute"],extra:["drum"]},ctx).ok,false,"extra");
const origin={...base,source:"frhof-2025",id:"frhof-2025/test-origin",category:"origin",minLevel:1,
  lifeSlotAllowed:false,guard:{all:[]}};
check(eligible(origin,{...ctx,mode:"2024",level:1,slot:"origin",originGrantIds:[origin.id]}).ok,true,"origin grant");
check(eligible(origin,{...ctx,mode:"2024",level:1,slot:"origin"}).reason,"origin_grant_required","no free origin");
const boon={...origin,id:"frhof-2025/test-boon",category:"boon",minLevel:19};
check(eligible(boon,{...ctx,level:18,slot:"boon"}).reason,"level_required","boon Lv19");
check(eligible(boon,{...ctx,level:19,slot:"boon"}).ok,true,"boon correct");
// Synthetic records: public tests contain no licensed source effects.
const sample={...origin,category:"general",minLevel:4,purpose:"life",asiBonus:1,asiCap:20,asiAbilities:["int","wis"],
  choices:[{key:"ability_increase",kind:"ability_score",count:1,allowedIds:["int","wis"]},
    {key:"replacement",kind:"available_language",count:1,whenKnown:{kind:"language",id:"sample-language"}}],
  grants:[{kind:"language",id:"sample-language",whenMissing:{kind:"language",id:"sample-language"}},
    {kind:"language",idChoice:"replacement",whenKnown:{kind:"language",id:"sample-language"}},
    {kind:"cantrip",id:"sample-cantrip",abilityChoice:"ability_increase"}]};
const sampleCtx={...ctx,slot:"general",languageIds:[],choicePools:{...ctx.choicePools,ability_score:["str","int","wis"]}};
const syntheticRow={source_scope:"doki-v9.1",stable_id:base.id,level_minimum_if_dm_adopts:4,
  purpose:"combat",slot_policy:"EXISTING_NORMAL_GENERAL_ONLY",asi_bonus:1,asi_choices:["str","con"],
  source_guard:{all:[]},dm_approved:true,runtime_ready:true,enabled:true,publication_approved:false,
  review_ready_5r_2024:{ready_for_human_review:true},choices:[{key:"ability_increase",kind:"ability_score",count:1}],
  grants:[],resources:[],eventHooks:[],draft_zh_title:"Sample",house_variant_zh:"Sample effect",source_english_sha256:"a".repeat(64)};
const syntheticProjected=sourceCandidate(syntheticRow);
check(syntheticProjected.ok,true,"candidate projection");
check(syntheticProjected.record.enabled,false,"source approval not publication");
check(syntheticProjected.display.description,"Sample effect","single canonical display");
const released=sourceCandidate({...syntheticRow,publication_approved:true}).record;
const widePool={...ctx,slot:"general",choicePools:{...ctx.choicePools,ability_score:["str","dex","con","int","wis","cha"]}};
check(activeChoices(released,widePool).choices[0].allowedIds.join(","),"str,con","ASI option source bound");
check(choices(released,{ability_increase:["dex"]},widePool).ok,false,"out of source ASI blocked");
check(sourceCandidate({...syntheticRow,publication_approved:true,review_ready_5r_2024:{ready_for_human_review:false}}).record.enabled,false,"held content cannot enable");

check(project(sample,{ability_increase:["wis"]},sampleCtx).asi,null,"house Faerun general strips ASI");
const houseLifeBoon={...sample,id:"frhof-2025/test-life-boon",category:"boon",minLevel:19,asiCap:30,grants:[]};
const lifeBoonCtx={...sampleCtx,level:19,slot:"boon"};
check(activeChoices(houseLifeBoon,lifeBoonCtx).choices.length,0,"house boon hides score-only choice");
check(project(houseLifeBoon,{},lifeBoonCtx).asi,null,"house boon strips ASI");
check(project(houseLifeBoon,{ability_increase:["wis"]},lifeBoonCtx).ok,false,"obsolete score choice is not selectable");
check(project(houseLifeBoon,{ability_increase:["wis"]},{...lifeBoonCtx,mode:"2024"}).asi.delta,1,"official boon retains ASI");
check(project({...sample,purpose:"combat"},{ability_increase:["wis"]},sampleCtx).asi.delta,1,"house combat still gets ASI");

check(project(sample,{ability_increase:["wis"]},sampleCtx).grants[1].ability,"wis","retained choice");
check(project(sample,{ability_increase:["wis"]},{...sampleCtx,mode:"2024"}).asi.delta,1,"original ASI");
check(project(sample,{ability_increase:["str"]},sampleCtx).ok,false,"limited ability choices");
check(project(sample,{ability_increase:["wis"]},{...sampleCtx,languageIds:undefined}).ok,false,"conditional context required");
check(project(sample,{ability_increase:["wis"]},{...sampleCtx,languageIds:["sample-language"]}).ok,false,"replacement required");
check(project(sample,{ability_increase:["wis"],replacement:["elvish"]},{...sampleCtx,languageIds:["sample-language"]}).grants[0].id,"elvish","replacement grant");
const multi={...two,grants:[{kind:"tool_expertise",idChoice:"tools"}]};
check(project(multi,{tools:["flute","lute"]},ctx).grants.length,2,"multiple selected grants");
check(project(multi,{tools:["flute","flute"]},ctx).ok,false,"no duplicate grants");
const fixed={...origin,category:"boon",minLevel:19,purpose:"combat",asiBonus:1,asiCap:30,asiAbilities:["cha"],grants:[]};
check(project(fixed,{}, {...ctx,level:19,slot:"boon",abilities:{cha:30}}).asi.delta,0,"cap 30");
check(project(fixed,{}, {...ctx,level:19,slot:"boon",abilities:{cha:29}}).asi.delta,1,"fixed ASI");
check(project({...multi,enabled:false},{tools:["flute","lute"]},ctx).ok,false,"disabled cannot project");
const resourceSample={...base,grants:[],resources:[
  {key:"fixed",max:1,recharge:"long_rest"},
  {key:"pb",maxFormula:"proficiency_bonus",recharge:"short_or_long_rest"},
  {key:"half",maxFormula:"floor(proficiency_bonus/2)",recharge:"long_rest"}]};
const resourceContext={...ctx,proficiencyBonus:5};
check(project(resourceSample,{},resourceContext).resources.map(x=>x.max).join(","),"1,5,2","resource max derivation");
check(project(resourceSample,{},ctx).ok,false,"resource context required");
check(project({...resourceSample,resources:[{key:"bad",maxFormula:"unsafe",recharge:"long_rest"}]}, {},resourceContext).ok,false,"unknown resource formula");
check(project({...resourceSample,resources:[{key:"fixed",max:1,recharge:"long_rest"},{key:"fixed",max:1,recharge:"long_rest"}]}, {},resourceContext).ok,false,"duplicate resource key");
// JSON round trip uses the original slot identity, not a second character store.
const revision="a".repeat(64);
const acq={...sampleCtx,providerRevision:revision};
const selectedSave={ability_increase:["wis"]};
const encoded=encodeSlot(sample,selectedSave,acq);
check(encoded.ok,true,"encode existing ASI slot");
check(encoded.slotValue.t,"feat","existing slot type");
check(encoded.slotValue.feat,sample.id,"source scoped stored identity");
check(encoded.slotValue.expansion.knownAtAcquisition["language:sample-language"],false,"original branch");
check(Object.hasOwn(encoded.slotValue.expansion,"grants"),false,"no derived grant storage");
const stored=JSON.parse(JSON.stringify(encoded.slotValue));
selectedSave.ability_increase[0]="int";
check(stored.expansion.choices.ability_increase[0],"wis","choice detached from caller");
// Public synthetic regression: source-specific one-of-three options use the existing slot receipt.
const scopedOption={...base,purpose:"combat",lifeSlotAllowed:false,
  choices:[{key:"scope",kind:"feat_option",count:1,allowedIds:["option-a","option-b","option-c"]}],
  grants:[{kind:"scoped_check_advantage",idChoice:"scope"}],eventHooks:["sample:chosen_scope"]};
const optionPrior={...ctx,slot:"general",providerRevision:revision,choicePools:{...ctx.choicePools,feat_option:["option-a","option-b","option-c","outside"]}};
check(choices(scopedOption,{},optionPrior).ok,false,"scoped option required");
check(choices(scopedOption,{scope:["option-a","option-b"]},optionPrior).ok,false,"scoped option cannot stack");
check(choices(scopedOption,{scope:["outside"]},optionPrior).ok,false,"provider allowlist bounds scope");
for(const id of scopedOption.choices[0].allowedIds) {
  const e=encodeSlot(scopedOption,{scope:[id]},optionPrior);
  check(e.ok,true,"scoped option encoded");
  const load=restoreSlot(JSON.parse(JSON.stringify(e.slotValue)),scopedOption,{...optionPrior,level:8,acquisitionContext:optionPrior});
  check(load.ok,true,"scoped option reloaded");
  check(load.projection.grants.length,1,"only one scoped grant");
  check(load.projection.grants[0].id,id,"selected scope persists");
}
const current={...acq,level:6,languageIds:["sample-language"],acquisitionContext:acq,proficiencyBonus:3};
const restored=restoreSlot(stored,sample,current);
check(restored.ok,true,"restore JSON with acquired language now present");
check(restored.projection.grants[0].id,"sample-language","branch preserved on reload");
check(restored.projection.grants[1].ability,"wis","selection preserved");
check(restored.projection.asi,null,"house life-purpose has no ASI after reload");
check(restoreSlot(stored,undefined,current).preserveSlot,true,"missing provider keeps raw slot");
check(restoreSlot(stored,sample,{...current,providerAuthorized:false}).reason,"source_unavailable","denied provider");
check(restoreSlot(stored,sample,{...current,providerRevision:"b".repeat(64)}).reason,"source_revision_mismatch","revision pin");
check(restoreSlot(stored,{...sample,id:"frhof-2025/other"},current).reason,"source_identity_mismatch","record identity");
check(restoreSlot(stored,sample,{...current,mode:"2024"}).reason,"slot_mode_mismatch","mode cannot silently change");
check(restoreSlot(stored,sample,{...current,slot:"life"}).reason,"slot_mode_mismatch","slot cannot silently change");
check(restoreSlot(stored,sample,{...current,level:3}).reason,"acquired_level_required","level rollback");
check(restoreSlot(stored,sample,{...current,acquisitionContext:undefined}).reason,"acquisition_context_required","prior facts needed");
check(restoreSlot(stored,sample,{...current,acquisitionContext:{...acq,ownedIds:[sample.id]}}).reason,"already_owned","duplicate cannot validate itself");
const badBranch=JSON.parse(JSON.stringify(stored));badBranch.expansion.knownAtAcquisition["language:sample-language"]=true;
check(restoreSlot(badBranch,sample,current).reason,"acquisition_fact_mismatch","edited branch blocked");
const badChoice=JSON.parse(JSON.stringify(stored));badChoice.expansion.choices.ability_increase=["str"];
check(restoreSlot(badChoice,sample,current).ok,false,"edited source choice blocked");
const derivedInjection=JSON.parse(JSON.stringify(stored));derivedInjection.expansion.grants=[];
check(restoreSlot(derivedInjection,sample,current).reason,"invalid_expansion_slot","derived injection blocked");
const growing={...resourceSample,grants:[{kind:"spell",id:"sample-spell",minLevel:5,ability:"wis"}]};
const growPrior={...resourceContext,providerRevision:revision,level:4,proficiencyBonus:2};
const growSave=encodeSlot(growing,{},growPrior);
check(growSave.projection.grants.length,0,"no future grant at acquisition");
const growCurrent={...growPrior,level:6,proficiencyBonus:3,acquisitionContext:growPrior};
const growRestored=restoreSlot(growSave.slotValue,growing,growCurrent);
check(growRestored.projection.grants[0].id,"sample-spell","later level unlock");
check(growRestored.projection.resources.find(x=>x.key==="pb").max,3,"later PB max derives");
const acquisitionOnly={...growing,guard:{ability:"str",minimum:13}};
const qualifyingPrior={...growPrior,abilities:{...growPrior.abilities,str:13}};
const qualifiedSave=encodeSlot(acquisitionOnly,{},qualifyingPrior);
check(qualifiedSave.ok,true,"prerequisite met at acquisition");
const loweredCurrent={...growCurrent,abilities:{...growCurrent.abilities,str:12},acquisitionContext:qualifyingPrior};
const restoredAfterChange=restoreSlot(qualifiedSave.slotValue,acquisitionOnly,loweredCurrent);
check(restoredAfterChange.ok,true,"current score does not re-run historical acquisition");
check(restoredAfterChange.projection.resources.find(x=>x.key==="pb").max,3,"current PB still determines resource maximum");
check(restoreSlot(qualifiedSave.slotValue,acquisitionOnly,{...loweredCurrent,acquisitionContext:{...qualifyingPrior,abilities:{...qualifyingPrior.abilities,str:12}}}).reason,"prerequisite_required","invalid acquisition still denied");
check(restoreSlot(qualifiedSave.slotValue,acquisitionOnly,{...loweredCurrent,enabledSources:[]}).reason,"source_unavailable","current revocation still denies restore");

let privateCounts=null;
if (process.argv[2]) {
  const dir=process.argv[2];
  const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n),"utf8").replace(/^\uFEFF/,""));
  const handoff=read("site-owner-doki2-source-scoped-handoff-20261205.private.json");
  const triage=read("doki98-source-prereq-2024-triage-20261205.private.json");
  const matrix=read("faerun-dm-compatibility-decision-matrix-20261205.private.json");
  const overlay=read("faerun34-v058-source-prereq-overlay-20261206.private.json");
  const sourceRows=new Map(triage.candidates.map(r=>[r.stable_id,r]));
  const officialRows=new Map(matrix.proposals.map(r=>[r.id,r]));
  const officialTexts=new Map(read("faerun-zh-source-compared-20261205.private.json").items.map(r=>[r.id,r]));
  const privateRevision=n=>createHash("sha256").update(fs.readFileSync(path.join(dir,n))).digest("hex");
  const dokiRevision=privateRevision("site-owner-doki2-source-scoped-handoff-20261205.private.json");
  const officialRevision=privateRevision("faerun-dm-compatibility-decision-matrix-20261205.private.json");
  let roundTrips=0;
  const checkRoundTrip=(r,context,rev)=>{
    const prior={...context,level:r.minLevel,providerRevision:rev,proficiencyBonus:Math.min(6,2+Math.floor((r.minLevel-1)/4))};
    const active=activeChoices(r,prior);
    check(active.ok,true,r.id+" acquisition choices");
    const selected=Object.fromEntries(active.choices.map(d=>[d.key,d.allowedIds.slice(0,d.count)]));
    const encoded=encodeSlot(r,selected,prior);
    check(encoded.ok,true,r.id+" encode original slot");
    const loaded=JSON.parse(JSON.stringify(encoded.slotValue));
    const current={...context,providerRevision:rev,acquisitionContext:prior};
    const restored=restoreSlot(loaded,r,current);
    check(restored.ok,true,r.id+" round trip");
    const direct=project(r,selected,current);
    check(direct.ok,true,r.id+" direct projection");
    assert.deepEqual(restored.projection,direct);passed++;
    check(restoreSlot(loaded,undefined,current).preserveSlot,true,r.id+" missing provider preserves");
    roundTrips++;
  };
  check(handoff.candidate_count,handoff.candidates.length,"Doki count");
  check(overlay.items.length,34,"official count");
  const full={...ctx,slot:"general",level:20,abilities:Object.fromEntries(["str","dex","con","int","wis","cha"].map(x=>[x,20])),
    traits:{existing_climb_speed:30,existing_swim_speed:30,bipedal:true,can_speak:true,base_size_small:true},
    skillIds:["history","deception","sleight-of-hand","stealth"],
    featureIds:["shield-training","can-cast-tiny-hut"],
    choicePools:{proficient_tool:["flute","lute"],proficient_musical_instrument:["flute","lute"],
      available_language:["elvish"],mental_ability:["int","wis","cha"],
      ability_score:["str","dex","con","int","wis","cha"],available_musical_instrument:["flute","lute"],
      available_skill:["insight","performance","persuasion"],available_wizard_cantrip:["fire-bolt"],
      damage_type:["acid","cold","fire","lightning","poison","force"],
      asi_str_con:["str","con"],asi_dex_wis:["dex","wis"],asi_str_dex_con_int_wis_cha:["str","dex","con","int","wis","cha"],
      feat_option:[...new Set(handoff.candidates.flatMap(r=>r.choices.filter(d=>d.kind==="feat_option").flatMap(d=>d.allowedIds??[])))]},
    languageIds:[],spellIds:[],proficiencyBonus:6};
  for (const raw of handoff.candidates) {
    const normalized=sourceCandidate(raw);
    check(normalized.ok,true,raw.stable_id+" canonical source projection");
    const r=normalized.record;
    check(r.lifeSlotAllowed,sourceRows.get(raw.stable_id).extra_life_feat_slot_allowed,r.id+" source slot agreement");
    check(normalized.display.description,raw.house_variant_zh,r.id+" same source sheet/export text");
    check(sourceCandidate({...raw,enabled:true,runtime_ready:true}).record.enabled,false,r.id+" no publication bypass");
    check(r.enabled,false,r.id+" source disabled");
    check(eligible(r,full).reason,"not_runtime_ready",r.id);
    check(asi(r,"2024-house"),r.purpose==="life"?0:r.asiBonus,r.id+" ASI projection");
    check(r.purpose==="life"?r.asiBonus===0:true,true,r.id+" raw life ASI");
    const fixture={...r,runtimeReady:true,enabled:true}; // test fixture only, no persisted enable
    check(eligible(fixture,full).ok,true,r.id+" complete facts");
    check(eligible(fixture,{...full,level:r.minLevel-1}).ok,false,r.id+" level");
    check(eligible(fixture,{...full,slot:"life"}).ok,r.lifeSlotAllowed,r.id+" life");
    const selected=Object.fromEntries(r.choices.map(d=>[d.key,full.choicePools[d.kind].filter(id=>!d.allowedIds||d.allowedIds.includes(id)).slice(0,d.count)]));
    check(choices(fixture,selected,full).ok,true,r.id+" choices");
    const projection=project(fixture,selected,full);
    if(r.asiBonus>0){
      const wide={...full,choicePools:{...full.choicePools, [r.choices.find(d=>d.key==="ability_increase").kind]:["str","dex","con","int","wis","cha"]}};
      const actual=activeChoices(fixture,wide).choices.find(d=>d.key==="ability_increase").allowedIds;
      assert.deepEqual(actual,[...new Set(["str","dex","con","int","wis","cha"].filter(x=>r.asiAbilities.includes(x)))]);passed++;
    }
    check(projection.ok,true,r.id+" projected static grants");
    check(projection.asi?.delta??0,0,r.id+" cap20");
    check(projection.grants.every(g=>g.sourceFeatId===r.id),true,r.id+" grant source");
    check(projection.resources.every(g=>g.sourceFeatId===r.id && Number.isInteger(g.max)),true,r.id+" resource definitions");
    check(projection.eventHooks.length>0,true,r.id+" event handoff");
    checkRoundTrip(fixture,full,dokiRevision);
    for (const d of r.choices.filter(x=>x.kind==="feat_option")) {
      const prior={...full,level:r.minLevel,providerRevision:dokiRevision};
      const active=activeChoices(fixture,prior);
      check(active.choices.find(x=>x.key===d.key).count,1,r.id+" single source option");
      check(choices(fixture,{},prior).ok,false,r.id+" missing option rejected");
      check(choices(fixture,{[d.key]:d.allowedIds.slice(0,2)},prior).ok,false,r.id+" multiple options rejected");
      check(choices(fixture,{[d.key]:["invalid-option"]},prior).ok,false,r.id+" invalid option rejected");
      for(const id of d.allowedIds) {
        const encoded=encodeSlot(fixture,{[d.key]:[id]},prior);
        check(encoded.ok,true,r.id+" option encode");
        const restored=restoreSlot(JSON.parse(JSON.stringify(encoded.slotValue)),fixture,{...full,providerRevision:dokiRevision,acquisitionContext:prior});
        check(restored.ok,true,r.id+" option reload");
        const grants=restored.projection.grants.filter(g=>g.kind==="scoped_check_advantage");
        check(grants.length,1,r.id+" exactly one scoped grant");
        check(grants[0].id,id,r.id+" persisted selected grant");
      }
    }
  }
  const featByName=new Map(overlay.items.map(x=>[x.name,x.source_scoped_id]));
  const features={"Martial Weapon Proficiency":"martial-weapon-proficiency",
    "Spellcasting feature":"spellcasting","Pact Magic feature":"pact-magic"};
  const convert=g=>{
    if (g.and) return {all:g.and.map(convert)};
    if (g.any) return {any:g.any.map(convert)};
    if (g.level_at_least) return {level_at_least:g.level_at_least};
    if (g.source_feat_or_feature) {
      const id=featByName.get(g.source_feat_or_feature) ?? features[g.source_feat_or_feature];
      assert.ok(id,"unmapped source prerequisite");
      return {feature:id};
    }
    throw Error("unsupported source guard");
  };
  const allFeatures=[...featByName.values(),...Object.values(features)];
  for(const raw of overlay.items){
    const m=officialRows.get(raw.source_scoped_id);
    const normalized=sourceCandidate(m,officialTexts.get(m.id));
    check(normalized.ok,true,m.id+" canonical source projection");
    const r=normalized.record;
    check(normalized.display.description,officialTexts.get(m.id).rules_zh_tw,m.id+" same source sheet/export text");
    check(sourceCandidate(m,{...officialTexts.get(m.id),source_sha256:"0".repeat(64)}).ok,false,m.id+" source text mismatch");
    check(sourceCandidate({...m,provider_candidate:{...m.provider_candidate,enabled:true,runtimeReady:true}},officialTexts.get(m.id)).record.enabled,false,m.id+" no publication bypass");
    check(r.id,raw.source_scoped_id,"source ID");
    assert.deepEqual(r.guard,convert(raw.source_prereq_ast_private_non_executable));
    passed++;
    check(r.asiBonus,r.category==="origin"?0:1,r.id+" source ASI");
    check(r.eventHooks.length>0,true,r.id+" event contract exists");
    check(r.enabled,false,r.id+" persisted disabled");
    const c={...full,slot:r.category,featureIds:allFeatures,originGrantIds:[r.id]};
    check(eligible(r,c).reason,"not_runtime_ready",r.id);
    const fixture={...r,runtimeReady:true,enabled:true};
    check(eligible(fixture,c).ok,true,r.id+" complete facts");
    check(eligible(fixture,{...c,slot:"life"}).ok,false,r.id+" no extra life");
    if(r.minLevel>1) check(eligible(fixture,{...c,level:r.minLevel-1}).ok,false,r.id+" level");
    if(r.category==="origin") check(eligible(fixture,{...c,originGrantIds:[]}).ok,false,r.id+" origin");
    const ac=activeChoices(fixture,c);
    check(ac.ok,true,r.id+" active choices");
    const selected=Object.fromEntries(ac.choices.map(d=>[d.key,d.allowedIds.slice(0,d.count)]));
    check(choices(fixture,selected,c).ok,true,r.id+" valid choices");
    const proj=project(fixture,selected,c);
    check(proj.ok,true,r.id+" static projection");
    check(proj.asi?.delta??0,r.category==="boon"&&r.purpose!=="life"?1:0,r.id+" house official capped ASI");
    check(proj.grants.every(g=>g.sourceFeatId===r.id),true,r.id+" grant source");
    check(proj.resources.every(g=>g.sourceFeatId===r.id && Number.isInteger(g.max)),true,r.id+" resource definitions");
    if(ac.choices.length){
      check(choices(fixture,{},c).ok,false,r.id+" missing choices");
    }
    if(r.purpose==="life"&&r.category!=="origin") {
      const belowCap={...c,abilities:Object.fromEntries(Object.keys(c.abilities).map(k=>[k,r.asiCap-1]))};
      check(project(fixture,selected,belowCap).asi,null,r.id+" house life-purpose removes ASI");
      check(asi(r,"2024-house"),0,r.id+" house policy");
    }
    const orig={...c,mode:"2024"};
    const origChoices=activeChoices(fixture,orig);
    const origSelected=Object.fromEntries(origChoices.choices.map(d=>[d.key,d.allowedIds.slice(0,d.count)]));
    const origProjection=project(fixture,origSelected,orig);
    check(origProjection.ok,true,r.id+" original projection");
    check(origProjection.asi?.delta??0,r.category==="boon"?1:0,r.id+" original cap");
    checkRoundTrip(fixture,c,officialRevision);
    const or=r.guard.all.find(g=>g.any);
    if(or){
      const ids=or.any.map(g=>g.feature);
      for(const id of ids) check(eligible(fixture,{...c,featureIds:[id]}).ok,true,r.id+" OR "+id);
      check(eligible(fixture,{...c,featureIds:[]}).ok,false,r.id+" OR empty");
    }
  }
  privateCounts={doki:handoff.candidates.length,official:overlay.items.length,roundTrips};
}
console.log(JSON.stringify({status:"PASS",passed,privateCounts,liveSite:false}));
