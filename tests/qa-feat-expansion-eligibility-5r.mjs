import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { evaluateExpansionGuard as guard, checkExpansionFeatEligibility as eligible,
  checkExpansionFeatChoices as choices, expansionFeatAsiBonus as asi } from "../assets/feat-expansion-eligibility-5r.mjs";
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
  check(handoff.candidate_count,handoff.candidates.length,"Doki count");
  check(overlay.items.length,34,"official count");
  const full={...ctx,slot:"general",level:20,abilities:Object.fromEntries(["str","dex","con","int","wis","cha"].map(x=>[x,20])),
    traits:{existing_climb_speed:30,existing_swim_speed:30,bipedal:true,can_speak:true,base_size_small:true},
    skillIds:["history","deception","sleight-of-hand","stealth"],
    featureIds:["shield-training","can-cast-tiny-hut"],
    choicePools:{proficient_tool:["flute","lute"],proficient_musical_instrument:["flute","lute"],
      available_language:["elvish"],mental_ability:["int","wis","cha"],
      asi_str_con:["str","con"],asi_dex_wis:["dex","wis"],asi_str_dex_con_int_wis_cha:["str","dex","con","int","wis","cha"]}};
  for (const raw of handoff.candidates) {
    const r={source:raw.source_scope,id:raw.stable_id,category:"general",minLevel:raw.level_minimum_if_dm_adopts,
      purpose:raw.purpose,lifeSlotAllowed:sourceRows.get(raw.stable_id).extra_life_feat_slot_allowed,
      asiBonus:raw.asi_bonus,contentApproved:raw.dm_approved,runtimeReady:false,enabled:raw.enabled,
      guard:raw.source_guard,choices:raw.choices};
    check(eligible(r,full).reason,"not_runtime_ready",r.id);
    check(asi(r,"2024-house"),r.purpose==="life"?0:r.asiBonus,r.id+" ASI projection");
    check(r.purpose==="life"?r.asiBonus===0:true,true,r.id+" raw life ASI");
    const fixture={...r,runtimeReady:true,enabled:true}; // test fixture only, no persisted enable
    check(eligible(fixture,full).ok,true,r.id+" complete facts");
    check(eligible(fixture,{...full,level:r.minLevel-1}).ok,false,r.id+" level");
    check(eligible(fixture,{...full,slot:"life"}).ok,r.lifeSlotAllowed,r.id+" life");
    const selected=Object.fromEntries(r.choices.map(d=>[d.key,full.choicePools[d.kind].slice(0,d.count)]));
    check(choices(fixture,selected,full).ok,true,r.id+" choices");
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
    const r={source:"frhof-2025",id:raw.source_scoped_id,category:raw.source_category,
      minLevel:raw.source_category==="boon"?19:raw.source_category==="general"?4:1,
      purpose:m.classification==="生活"?"life":"combat",lifeSlotAllowed:false,asiBonus:0,contentApproved:m.dm_approved,
      runtimeReady:false,enabled:m.site_enable,guard:convert(raw.source_prereq_ast_private_non_executable),choices:[]};
    const c={...full,slot:r.category,featureIds:allFeatures,originGrantIds:[r.id]};
    check(eligible(r,c).reason,"not_runtime_ready",r.id);
    const fixture={...r,runtimeReady:true,enabled:true};
    check(eligible(fixture,c).ok,true,r.id+" complete facts");
    check(eligible(fixture,{...c,slot:"life"}).ok,false,r.id+" no extra life");
    if(r.minLevel>1) check(eligible(fixture,{...c,level:r.minLevel-1}).ok,false,r.id+" level");
    if(r.category==="origin") check(eligible(fixture,{...c,originGrantIds:[]}).ok,false,r.id+" origin");
    const or=r.guard.all.find(g=>g.any);
    if(or){
      const ids=or.any.map(g=>g.feature);
      for(const id of ids) check(eligible(fixture,{...c,featureIds:[id]}).ok,true,r.id+" OR "+id);
      check(eligible(fixture,{...c,featureIds:[]}).ok,false,r.id+" OR empty");
    }
  }
  privateCounts={doki:handoff.candidates.length,official:overlay.items.length};
}
console.log(JSON.stringify({status:"PASS",passed,privateCounts,liveSite:false}));
