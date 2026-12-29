/* Source bridge: invokes existing character State and canonical spell metadata; no persistence of its own. */
function playStatusQuickenedKnown5R(){
 return S.ruleset==="2024"&&S.classConfirmed===true&&!houseP0DlcBlocked(S)&&S.cls?.n==="術士"&&validMetamagicSet2024().has("加速法術");
}
function playStatusOrdinaryFreeCasts5R(){
 const species=playStatusSpeciesSpellGrants();
 if(S.ruleset!=="2024")return species;
 const feats=playStatusFeatResources().filter(r=>r.freeCastSpell).map(r=>({...r,name:r.freeCastSpell}));
 const classes=[];
 if(S.classConfirmed===true&&!houseP0DlcBlocked(S)){
  const resources=classResources();
  const add=(k,english,note="",meta={})=>{
   const resource=resources.find(r=>r.k===k),spell=SPELLS.find(r=>r.eng===english);
   if(resource&&spell)classes.push({...resource,name:spell.n,label:resource.label+note,...meta});
  };
  const grants=classFeatureGrantedSpells2024({confirmedGameplay:true});
  const selected=(source,name)=>grants.find(g=>g.n===name&&String(g.src).split("／").some(x=>x===source));
  const link=(id,g,note="")=>{if(g){const sp=SPELLS.find(x=>x.n===g.n);if(sp)add(frKey(S.cls.n,"",id),sp.eng,note);}};
  if(S.cls?.n==="邪術師"){
   for(const lv of [6,7,8,9])link("mystic-arcanum-"+lv,grants.find(g=>g.src.split("／").includes("玄奧秘法 · "+lv+"環")));
   const inv=validInvocationsSet2024();
   const invocations=[
    ["暗影護甲","armor-of-shadows","Mage Armor","僅自身"],
    ["邪魔活力","fiendish-vigor","False Life","僅自身，固定12臨時生命值"],
    ["迷霧幻景","misty-visions","Silent Image","原環階"],
    ["千面面具","mask-of-many-faces","Disguise Self","原環階"],
    ["異界跳躍","otherworldly-leap","Jump","僅自身"],
    ["升騰之步","ascendant-step","Levitate","僅自身"],
    ["萬形大師","master-of-myriad-forms","Alter Self","原環階"],
    ["陰影同遊","one-with-shadows","Invisibility","僅在昏暗光線或黑暗中對自身施放"],
    ["冢中低語","whispers-of-the-grave","Speak with Dead","原環階"],
    ["遠域視界","visions-of-distant-realms","Arcane Eye","原環階"]
   ];
   for(const [name,id,eng,note] of invocations)if(inv.has(name)){
    const sp=SPELLS.find(x=>x.eng===eng);
    if(sp)classes.push({k:"invocation-"+id,name:sp.n,label:name+"（不限次；"+note+"）",invocation:name,atWill:true,...(id==="fiendish-vigor"?{fixedTempHP:12}:{})});
   }
   if(inv.has("深海饋贈")){
    const sp=SPELLS.find(x=>x.eng==="Water Breathing"),r=resources.find(x=>x.k==="invocation-gift-of-depths");
    if(sp&&r)classes.push({...r,name:sp.n,invocation:"深海饋贈"});
   }
   if(inv.has("鎖鏈之契")){
    const sp=SPELLS.find(x=>x.eng==="Find Familiar");
    if(sp)classes.push({k:"pact-chain-familiar",name:sp.n,label:"鎖鏈之契（不限次；仍須材料）",atWill:true,route:"chain"});
   }
  }
  if(S.cls?.n==="法師"){
   const st=classChoiceStore2024("法師");
   for(const [i,name] of (st.signatureSpells||[]).entries())if(i<2)link("signature-spell-"+(i+1),selected("招牌法術",normalizeSpellName2024(name)),"（原三環）");
   for(const [lv,name] of [[1,st.spellMastery1],[2,st.spellMastery2]]){
    const g=selected("法術精通",normalizeSpellName2024(name));
    if(g&&g.lv===lv)classes.push({k:"spell-mastery-"+lv,name:g.n,label:"法術精通（原環階，不限次）",atWill:true});
   }
  }
  if(S.cls?.n==="聖武士"){
   const smite=SPELLS.find(x=>x.eng==="Divine Smite"),steed=SPELLS.find(x=>x.eng==="Find Steed");
   link("smite-free",selected("聖武斬",smite?.n),"（須先符合命中觸發）");
   link("steed-free",selected("信實坐騎",steed?.n));
  }
  if(S.subConfirmed===true){
   const sub=activeCoreSubclass2024(S.cls?.n)?.n;
   const addSub=(id,eng,note,meta={})=>add(frKey(S.cls.n,sub,id),eng,note,{subclassSource:sub,...meta});
   if(frSubclass("遊俠","精類浪遊者",11))addSub("fey-reinforcements","Summon Fey","（無需材料；可選不專注、持續1分鐘）",{materialWaiver:true});
   if(frSubclass("遊俠","精類浪遊者",15))addSub("misty-wanderer","Misty Step","（可帶一名5呎內可見自願生物）");
   if(frSubclass("邪術師","至高妖精宗主",3))addSub("steps-of-the-fey","Misty Step","（選擇解鎖的妖精步伐效果）");
   if(frSubclass("法師","幻術師",6)){
    addSub("illusory-creature-beast","Summon Beast","（幻術版本；召喚生物半數HP）");
    addSub("illusory-creature-fey","Summon Fey","（幻術版本；召喚生物半數HP）");
   }
   if(frSubclass("術士","龍族血脈",18))addSub("dragon-companion-free","Summon Dragon","（無需材料；可選不專注、持續1分鐘）",{materialWaiver:true});
  }
  if(S.cls?.n==="遊俠")add("hm","Hunter's Mark");
  if(S.cls?.n==="德魯伊"&&S.subConfirmed===true&&activeCoreSubclass2024("德魯伊")?.n==="星辰結社")add("stars-guiding-bolt","Guiding Bolt","（須持握星圖）");
 }
 return species.concat(feats,classes);
}
function playStatusSpellRows5R(affectedD20=x=>x){
 const api=window.PlayActionDeck5R;
 const edition=S.ruleset;
 const db=edition==="2014"?SPELLS14:SPELLS;
 const byName=new Map(db.map(sp=>[sp.n,sp]));
 const metadata=spellMetaDb();
 const slots=playStatusSlots();
 const profiles=playStatusSpellcasting();
 const profileFor=name=>profiles.find(p=>p.name===name);
 const speciesGrants=playStatusOrdinaryFreeCasts5R();
 const freeSpeciesNames=new Set(speciesGrants.filter(x=>!x.atWill).map(x=>x.name));
 const hasUsableSlot=lv=>lv>0&&slots.some(x=>x.key==="pact"
  ?(Number(String(x.label).match(/\d+/)?.[0])||0)>=lv
  :Number(String(x.key).slice(1))>=lv);
 const picked=[],byId=new Map(),unmapped=new Set();
 const add=(raw,source,profile=null,ritualOnly=false)=>{
  const name=typeof raw==="string"?raw:(raw?.n||raw?.name||"");
  if(!name)return;
  const canonical=edition==="2024"?normalizeSpellName2024(name):spell14Name(name);
  const sp=raw?.wowPrivateId?raw:(byName.get(canonical)||byName.get(name));
  if(!sp){unmapped.add(name);return;}
  const m=sp.meta||metadata[sp.n]||{};
  const sourceText=String(source||"");
  // A granted spell is not automatically eligible to consume ordinary spell slots.
  const slotEntitled=["已準備","已準備／已知","恆定準備"].includes(sourceText)
   ||raw?.mode==="prepared"||/也可用法術位/.test(String(raw?.note||""));
  if(edition==="2024"&&!slotEntitled&&raw?.mode==="feature-cast"&&/僅儀式施放/.test(String(raw?.note||"")))ritualOnly=true;
  const slotAvailable=!ritualOnly&&slotEntitled&&hasUsableSlot(Number(sp.lv)||0);
  const ritualEligible=edition==="2024"&&sp.rit&&(ritualOnly||sourceText==="已準備"||sourceText==="恆定準備"||raw?.mode==="prepared");
  const sourceOnlyIdentify=sp.identifier==="identify"&&!slotEntitled&&sourceText.includes("考古秘法師");
  const id=edition+":"+(sp.identifier||sp.eng||sp.n);
  const existing=byId.get(id);
  if(existing){
   existing.ritualEligible ||= ritualEligible;
   if(ritualOnly)return;
   existing.freeResource ||= freeSpeciesNames.has(sp.n);
   existing.slotAvailable ||= slotAvailable;
    if(profile)existing.rollProfiles.set(profile.name,profile);
   if(sourceText&&!existing.src.split("／").includes(sourceText))existing.src+=(existing.src?"／":"")+sourceText;
   return;
  }
  const row={
   id,n:sp.n,name:spellNameText(sp),lv:sp.lv,
   time:ritualOnly?"儀式（施法時間另加 10 分鐘）":m.time||"",range:m.range||"",con:sp.con,rit:sp.rit,src:sourceText,ritualOnly,
   freeResource:!ritualOnly&&freeSpeciesNames.has(sp.n),slotAvailable,ritualEligible,rollProfiles:new Map(profile?[[profile.name,profile]]:[]),rollSpell:sp,
   // Keep the existing character-sheet glance as the *visible* card header.
   // Rule text comes from the same canonical formatter used by the spell encyclopedia.
   materialHtml:edition==="2024"&&!sourceOnlyIdentify&&!houseP0DlcBlocked(S)&&window.SpellMaterial5R?window.SpellMaterial5R.deckHTML(window.SpellMaterial5R.check(S,{...sp,comp:m.comp||""}),sp.identifier||sp.n):"",
   fullHtml:spellSheetEntry({n:sp.n,lv:sp.lv,d:sp.d,tag:sourceText,con:sp.con,rit:sp.rit},{conditionCards:false}),
   ruleHtml:(sp.wowPrivateId?escFeatureHTML(sp.d||""):formatSpellRuleHTML(sp.d||""))+spellConditionCardsHTML(sp)
  };
  picked.push(row);byId.set(id,row);
 };
 if(edition==="2014"){
  for(const ci of castingProfiles2014()){
   const st=S.spellByClass?.[ci.name]||{};
   (st.cantrips||[]).forEach(n=>add(n,"職業戲法",profileFor(ci.name)));
   (ci.kind==="book"?(st.prepared||[]):(st.known||[])).forEach(n=>add(n,"已準備／已知",profileFor(ci.name)));
   fixedSpells2014(ci.name).forEach(x=>add(x,"恆定準備",profileFor(ci.name)));
   if(ci.name==="邪術師"){
    const cs=S.classChoices14?.["邪術師"]||{};
    [6,7,8,9].forEach(lv=>{if(cs["arcanum"+lv])add(cs["arcanum"+lv],"玄奧秘法")});
   }
  }
  featGrantedSpells().forEach(x=>add(x,x.src||"來源授予"));
 }else{
  if(!mysticCastingPreviewOnly2024())[...S.cantrips].forEach(n=>add(n,"戲法",profiles.length===1?profiles[0]:null));
   (S.styleCantrips2024||[]).forEach(n=>add(n,"戲法"));
  if(!mysticCastingPreviewOnly2024())[...S.prepared].forEach(n=>add(n,"已準備",profiles.length===1?profiles[0]:null));
  grantedSpells2024({confirmedGameplay:true}).forEach(x=>{
   const source=String(x.src||"");
   const coreProfile=source.split("／").some(t=>t.startsWith("玄奧秘法 · ")||t==="招牌法術"||t==="法術精通")?profileFor(S.cls?.n):null;
   add(x,x.src||"特性授予",source.includes("恐怖信誓")?profileFor("恐怖信誓"):coreProfile);
   // Faction origin's ritual duration is a source-specific exception, not a change to the canonical spell.
   if(source.includes("翠綠閒庭雛鳥")&&x.mode==="prepared"&&x.note?.includes("儀式施法持續8小時")){
    const sp=byName.get(x.n),row=byId.get(edition+":"+(sp?.identifier||sp?.eng||sp?.n));
    if(row){const note='<p class="ps-ad-explain">翠綠閒庭雛鳥：'+escFeatureHTML(x.note)+'</p>';row.fullHtml+=note;row.ruleHtml+=note;}
   }

  });
  (S.customSpells||[]).forEach(x=>add(x,"自訂法術"));
  if(edition==="2024"&&S.cls?.n==="法師"&&!houseP0Enabled()&&!houseP0DlcBlocked(S)){
   for(const name of wizardBookNames2024()){
    const sp=byName.get(normalizeSpellName2024(name));
    if(sp?.rit&&sp.lv>0)add(sp,"讀法術書施放儀式：原施法時間另加 10 分鐘，不耗法術位",null,true);
   }
  }
 }
 // Invocation casting rights are explicit; parsing a rule summary must not
 // be the sole source for granting an ordinary spell card.
 for(const grant of speciesGrants.filter(g=>g.invocation)){
  const sp=byName.get(grant.name);
  if(sp)add(sp,"魔能祈喚 · "+grant.invocation,profileFor(S.cls?.n));
 }
 for(const grant of speciesGrants.filter(g=>g.subclassSource)){
  const sp=byName.get(grant.name);
  if(sp)add({...sp,mode:"prepared"},grant.subclassSource+" · "+grant.label,profileFor(S.cls?.n));
 }
 // Pact of the Chain has its own Magic-action source instead of changing
 // the ordinary spell's printed one-hour casting time for every character.
 const chainGrant=speciesGrants.find(g=>g.route==="chain");
 if(chainGrant){
  const sp=byName.get(chainGrant.name);
  if(sp){
   const id=edition+":"+(sp.identifier||sp.eng||sp.n);
   if(!byId.has(id))add(sp,"魔能祈喚 · 鎖鏈之契",profileFor(S.cls?.n));
   const ordinary=byId.get(id);
   if(ordinary){
    const alternate={...ordinary,id:id+":chain",src:"魔能祈喚 · 鎖鏈之契",time:"魔法動作",castModeLabel:"鎖鏈之契：魔法動作；不耗法術位，仍須原法術材料。完成後請至魔寵面板更新形態。",sourceRoute:"chain",ritualOnly:false,ritualEligible:false,rit:false,slotAvailable:false,freeResource:false,rollProfiles:new Map(profileFor(S.cls?.n)?[[S.cls.n,profileFor(S.cls.n)]]:[]),
      fullHtml:spellSheetEntry({n:sp.n,lv:sp.lv,d:sp.d,tag:"魔能祈喚 · 鎖鏈之契",con:sp.con,rit:false},{conditionCards:false,castingTimeOverride:"魔法動作（鎖鏈之契）",hideRitualFlag:true})};
    if(!ordinary.slotAvailable&&!ordinary.ritualEligible)picked.splice(picked.indexOf(ordinary),1);
    picked.push(alternate);
   }
  }
 }
 for(const r of picked){
  // A slot filter is a resource hint, not an assertion that casting is legal.
  r.slotReady=r.slotAvailable&&slots.some(x=>x.level>=Number(r.lv)&&x.max>(S.slotsUsed[x.key]||0));
  if(speciesGrants.some(g=>g.name===r.n&&g.materialWaiver)){
   r.materialWaiver=true;r.materialHtml="";r.castModeLabel="此子職業施放本法術免材料；仍須確認言語、姿勢及效果。";
  }

  if(r.ritualOnly)continue;
  const ps=[...r.rollProfiles.values()],profile=ps.length===1?{...ps[0],attack:affectedD20(ps[0].attack)}:null;
  const ranks=r.slotAvailable?slots.filter(x=>x.max>(S.slotsUsed[x.key]||0)).map(x=>x.level):[];
  r.rollOptions=window.SharedSpellDice5R?.options(edition,r.rollSpell,S.level,ranks,profile)||[];
  if(edition==="2024"&&!houseP0DlcBlocked(S)&&api&&api.classify(r.time)!=="other"){
   const kind=api.classify(r.time);
   // Native spells with a dedicated creature or subclass outcome must use
   // that existing transaction, not spend the same action/slot a second time.
   if(r.rollSpell.identifier==="battle-familiar"&&window.BattleFamiliar5R)r.specialCastDestination="psCreatures";
   if(r.rollSpell.identifier==="spirit-guardians"&&S.classConfirmed===true&&S.subConfirmed===true&&frSubclass("吟遊詩人","靈魂學院",6))r.specialCastDestination="psResources";
   if(r.specialCastDestination)continue;
   r.castChoices=[];
   if(Number(r.lv)===0)r.castChoices.push({id:"cantrip",label:"戲法（不耗法術位）"});
   if(r.slotAvailable)for(const slot of slots.filter(x=>x.level>=Number(r.lv)&&x.max>(S.slotsUsed[x.key]||0)))r.castChoices.push({id:"slot:"+slot.key,label:slot.label+"（剩餘 "+(slot.max-(S.slotsUsed[slot.key]||0))+"）"});
   for(const grant of speciesGrants.filter(x=>x.name===r.n&&(x.route||"")===(r.sourceRoute||""))){
    if(grant.atWill){r.castChoices.push({id:"free:"+grant.k,label:grant.label});continue;}
    const cap=grant.fixedMax?grant.max:(S.play?.resMax?.[grant.k]??grant.max),used=S.play?.res?.[grant.k]??0;
    if(Number.isSafeInteger(cap)&&Number.isSafeInteger(used)&&cap>used&&used>=0)r.castChoices.push({id:"free:"+grant.k,label:grant.label+"（剩餘 "+(cap-used)+"）"});
   }
   r.castUsed=S.play?.turn?.[kind]===true;
  }

 }
 if(S.ruleset==="2024"&&S.classConfirmed===true&&S.subConfirmed===true&&frSubclass("邪術師","至高妖精宗主",6)){
  const base=picked.find(r=>r.rollSpell.identifier==="misty-step"&&!r.ritualOnly);
  if(base?.castChoices?.length){
   picked.push({...base,id:base.id+":misty-escape",time:"反應（受到傷害後）",castModeLabel:"迷霧遁走：受到傷害後以反應施放；與一般迷蹤步共用合法施法來源。",ritualEligible:false,castUsed:S.play?.turn?.reaction===true,
    fullHtml:spellSheetEntry({n:base.n,lv:base.lv,tag:"至高妖精宗主 · 迷霧遁走",con:base.con,rit:false},{conditionCards:false,castingTimeOverride:"反應（受到傷害後）",hideRitualFlag:true})});
  }
 }
 if(playStatusQuickenedKnown5R()){
  const turn=S.play?.turn||{},pool=classResources().find(x=>x.k==="sp"),cap=pool&&(S.play?.resMax?.sp??pool.max),used=S.play?.res?.sp??0;
  const pointReady=Number.isSafeInteger(cap)&&Number.isSafeInteger(used)&&used>=0&&cap-used>=2;
  const capstone=S.level>=20;
  for(const r of [...picked]){
   if(Number(r.lv)>0&&turn.quickenedSpell2024&&api.classify(r.time)!=="reaction")r.castUsed=true;
   if(api.classify(r.time)!=="action"||r.specialCastDestination||!r.castChoices?.length||r.sourceRoute)continue;
   const alternate={...r,id:r.id+":quickened",time:"附贈動作",quickened:true,quickenedFreeEligible:capstone,src:r.src+"／加速法術",ritualEligible:false,ritualOnly:false,rit:false,
    castModeLabel:"加速法術：通常消耗2魔源點。這個回合之前及之後均不得另外施放1環以上法術（含免費施法）。",
    fullHtml:spellSheetEntry({n:r.n,lv:r.lv,tag:r.src+"／加速法術",con:r.con,rit:false},{conditionCards:false,castingTimeOverride:"附贈動作（加速法術）",hideRitualFlag:true}),
    castUsed:!!(turn.bonus||turn.leveledSpellCast2024||turn.spellSlotCast2024||turn.quickenedSpell2024||(!pointReady&&!capstone))};
   picked.push(alternate);
  }
 }
 return {picked,unmapped,edition,slots};
}
function playStatusActionDeckHTML(affectedD20=x=>x){
 const api=window.PlayActionDeck5R;if(!api)return "";
 const {picked,unmapped,edition,slots}=playStatusSpellRows5R(affectedD20);
 const crossbowExpert=edition==="2024"&&hasFeatNamed("弩術專家");
 const weaponSource=(w,extra=0)=>{
  const parts=[(w.abn||"屬性")+"調整值 "+fmt(w.ab)];
  if(w.prof)parts.push("熟練 "+fmt(pb()));else parts.push("未熟練，不加熟練");
  if(w.archery)parts.push("射術 +2");
  if(extra)parts.push("魔法武器 "+fmt(extra));
  const penalty=affectedD20(w.atk+extra)-(w.atk+extra);
  if(penalty)parts.push("力竭 "+fmt(penalty));
  return "命中來源："+parts.join(" · ")+"；傷害只加屬性調整值"+(extra?"與魔法武器加值":"")+"，不加熟練";
 };
 const weapons=(S.gear?.weapons||[]).map(n=>{
  const w=weaponLine(n);if(!w||typeof bladeSong==="function"&&bladeSong()&&/雙手/.test(w.w[3]))return null;
  const d=w.w[2].match(/^(\d+d\d+|\d+)\s*(\S+)$/);
  if(!d)return null;
  return {name:displayName5R("weapons",n),attack:fmt(affectedD20(w.atk)),attackBonus:affectedD20(w.atk),damage:w.dmg,die:d[1],damageType:d[2],ability:w.ab,light:/輕型/.test(w.w[3]),ranged:w.w[0].includes("遠端"),twoHanded:/雙手/.test(w.w[3]),crossbow:/弩/.test(n),nick:/迅捷|Nick/i.test(w.mastery||""),properties:w.w[3],mastery:w.mastery,range:w.ammo||w.thrown||(w.w[0].includes("近戰")?(/長觸及|觸及/.test(w.w[3])?"觸及 10 呎":"觸及 5 呎"):""),vers:w.vers,note:[weaponSource(w),w.monkNote,/裝填/.test(w.w[3])?(crossbowExpert&&/弩/.test(n)?"弩術專家：無視弩的裝填、無須空手裝填、5 呎內射擊不因敵人而劣勢":"裝填：每個動作／附贈動作／反應通常只能發射一發，除非具適用例外"):"",S.gear?.shield&&/雙手/.test(w.w[3])?"目前持盾；使用雙手攻擊前須依規則處理盾牌":"", "基礎計算；其他有條件效果另依規則"].filter(Boolean).join(" · ")};
 }).filter(Boolean);
 for(const w of window.MagicItemImport5R?.configuredWeaponLines(S,weaponLine)||[]){
  if(typeof bladeSong==="function"&&bladeSong()&&/雙手/.test(w.w[3]))continue;
  weapons.push({name:w.name,attack:fmt(affectedD20(w.atk)),attackBonus:affectedD20(w.atk),damage:w.dmg,die:w.die,damageType:w.type,ability:w.ab,fixedDamageBonus:w.bonus,crossbow:/弩/.test(w.w[1]),light:/輕型/.test(w.w[3]),ranged:w.w[0].includes("遠端"),twoHanded:/雙手/.test(w.w[3]),nick:/迅捷|Nick/i.test(w.mastery||""),properties:w.w[3],mastery:w.mastery,range:w.ammo||w.thrown||(/長觸及|觸及/.test(w.w[3])?"觸及 10 呎":"觸及 5 呎"),vers:w.vers,note:[weaponSource(w,w.bonus||0),w.note].join(" · ")});
 }
 const style=edition==="2024"?validClassStyle2024():Object.values(S.classChoices14||{}).map(x=>x.style).join("、");
 for(const w of weapons){
  if(/決鬥/.test(style||"")&&!w.ranged&&!w.twoHanded)w.note+=" · 決鬥：單手持用一把近戰武器且不持其他武器時，傷害 +2";
  if(/巨武器戰鬥/.test(style||"")&&!w.ranged&&(w.twoHanded||w.vers))w.note+=" · 巨武器戰鬥："+(edition==="2024"?"雙手持用符合條件的武器時，武器傷害骰的 1、2 視為 3":"雙手持用符合條件的武器時，傷害骰的 1、2 可重骰一次");
 }
 let attackCount=null;
 if(edition==="2024"&&S.cls){
  const progression=PROG_2024[S.cls.n],sub=S.subConfirmed&&S.sub!=null?progression?.subs?.[S.sub]:null;
  const features=[...Object.entries(progression?.f||{}),...Object.entries(sub?.f||{})].filter(([lv])=>Number(lv)<=S.level).map(([,v])=>String(v));
  attackCount=features.some(v=>v.includes("額外攻擊(共四次)"))?4:features.some(v=>v.includes("額外攻擊(共三次)"))?3:features.some(v=>v.includes("額外攻擊"))?2:1;
 }else if(edition==="2014"&&S.cls){
  const classAttacks=Object.entries(S.classLevels||{}).map(([name,lv])=>{
   const progression=PROG_2014[name],si=name===S.cls.n?S.sub:S.classSubs?.[name],sub=si!=null?progression?.subs?.[si]:null;
   const features=[...Object.entries(progression?.f||{}),...Object.entries(sub?.f||{})].filter(([at])=>+at<=lv).map(([,v])=>String(v));
   return name==="戰士"&&lv>=20?4:name==="戰士"&&lv>=11?3:features.some(v=>v.includes("額外攻擊"))?2:1;
  });
  attackCount=Math.max(1,...classAttacks);
 }
 let unarmed=null;
 if(S.cls&&finalScore("str")!=null){
  const sm=mod(finalScore("str")),dm=finalScore("dex")!=null?mod(finalScore("dex")):null,monkLv=modifierClassLevel("武僧");
  const note=["基礎徒手打擊，熟練；非輕型武器"];
  if(edition==="2024")note.push("也可依規則選擇擒抱或推撞");
  if(monkLv&&!S.gear?.armor&&!S.gear?.shield&&dm!=null){
   const die=edition==="2024"?(monkLv>=17?12:monkLv>=11?10:monkLv>=5?8:6):(monkLv>=17?10:monkLv>=11?8:monkLv>=5?6:4);
   const ab=Math.max(sm,dm);
   note.push("武術選項：未穿甲、不持盾且徒手或只持武僧武器時，命中 "+fmt(ab+pb())+"，1d"+die+(ab?fmt(ab):"")+" 鈍擊");
  }
  if(edition==="2024"&&/徒手戰鬥|Unarmed Fighting/i.test(style||""))note.push("徒手戰鬥風格：1d6"+(sm?fmt(sm):"")+" 鈍擊；未持武器或盾牌時可用 1d8"+(sm?fmt(sm):""));
  unarmed={attack:fmt(affectedD20(sm+pb())),attackBonus:affectedD20(sm+pb()),damage:Math.max(0,1+sm)+" 鈍擊",note:["命中來源：力量調整值 "+fmt(sm)+" · 熟練 "+fmt(pb())+"；傷害不加熟練",...note].join(" · ")};
 }
 const wf=window.WarlockFamiliar,ws=classResources().find(r=>r.k==="ws");
 const specialMain=wf?.wildCompanionEligible?.(S)&&ws?wf.wildCompanionPlayHTML(S,slots,ws.fixedMax?ws.max:(S.play?.resMax?.ws??ws.max)):"";
 let html=api.render(picked,{escape:x=>escFeatureHTML(String(x??"")),weapons,edition,extraMainHTML:specialMain,houseProfile:S.houseP0?.profile??null,attackCount,unarmed,shield:!!S.gear?.shield,dualWielder:edition==="2024"&&hasFeatNamed("雙武器高手"),crossbowExpert,twoWeaponStyle:/雙武器戰鬥|Two-Weapon Fighting/i.test(style||"")});
 if(unmapped.size)html=html.replace("</section>",'<p class="ps-ad-explain">有 '+unmapped.size+' 項角色自訂／非標準法術尚無可核對的施法時間，請至法術表查看；未強行分類。</p></section>');
 return html;
}

/* Presentation only: rehome the SAME controls. No extra character State or counters.
   Keep all spell cards under #psActions so existing rule detail, quick jumps and QA
   continue using the canonical spell projection. */
function capturePlayWorkspaceLocation(){
 const root=document.getElementById("playStatusBody");
 if(!S.id||!root?.querySelector(".ps-unified-workspace"))return;
 root._playReturn={key:[S.id,S.ruleset,S.dlcId||""].join("|"),y:window.scrollY,
  rail:root.querySelector(".ps-unified-rail")?.scrollTop||0,
  skills:!!root.querySelector("#psSkills")?.open,
  groups:[...root.querySelectorAll(".ps-ad-group[open]")].map(el=>el.dataset.psActionGroup),
  spells:[...root.querySelectorAll("[data-ps-action-spell][open]")].map(el=>el.dataset.psActionSpell)};
}
function restorePlayWorkspaceLocation(){
 const root=document.getElementById("playStatusBody"),p=root?._playReturn;
 if(root)delete root._playReturn;
 if(!p||!S.id||p.key!==[S.id,S.ruleset,S.dlcId||""].join("|")||document.body.hasAttribute("data-guide-mobile-creating"))return;
 // A mobile hint may still mark the previous, hidden panel until the coach repaints.
 const mobile=window.matchMedia("(max-width: 699px)").matches;
 if([...document.querySelectorAll(".dnd5r-guide-focus")].some(el=>!mobile||!el.closest(".step-panel:not(.active)")))return;
 // Restoring expanded details changes layout; prevent the browser's automatic
 // scroll anchoring from shifting the explicit saved position during that frame.
 const html=document.documentElement;
 const oldAnchor=html.style.overflowAnchor;
 html.style.overflowAnchor="none";
 const skills=root.querySelector("#psSkills");if(skills)skills.open=p.skills;
 for(const el of root.querySelectorAll(".ps-ad-group"))el.open=p.groups.includes(el.dataset.psActionGroup);
 for(const el of root.querySelectorAll("[data-ps-action-spell]"))el.open=p.spells.includes(el.dataset.psActionSpell);
 const rail=root.querySelector(".ps-unified-rail");if(rail)rail.scrollTop=p.rail;
 window.scrollTo({top:p.y,behavior:"instant"});
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  html.style.overflowAnchor=oldAnchor;
 }));
 return true;
}
/* Exact source-specific feature action routes. Existing specialized controls stay
   in their original owner panel. These links do not consume anything.
   Timing is explicit per control (never regex-search a rule's trigger text). */
const NATIVE_FEATURE_ACTION_ROUTES_5R=Object.freeze({
 "au-trans-master":["action","變化大師","魔法動作；重大轉化仍須完整 10 分鐘"],
 "fr-banneret-recover":["other","團體恢復","使用回氣後觸發，不再消耗附贈動作"],
 "fr-banneret-share":["reaction","分享不屈","盟友豁免失敗時反應"],
 "fr-moon-vitality":["other","月之活力","施法治療後觸發"],
 "fr-moon-free":["other","月之活力（免費）","施法治療後觸發"],
 "fr-moon-blessing":["other","月光祝福","月華之光豁免結果觸發"],
 "fr-winter-rime":["other","獵人之霜","施放獵人印記後觸發"],
 "fr-winter-soul":["action","強韌之魂","魔法動作"],
 "fr-winter-chill":["reaction","凜冬報復","被攻擊命中時反應"],
 "fr-winter-haunt":["other","凍寒幽魂","隨獵人印記施法觸發"],
 "fr-genie-smite":["other","元素懲擊","至聖斬後觸發"],
 "fr-genie-aura":["other","元素光環","回合開始時切換"],
 "fr-genie-rebuke":["reaction","元素報復","被攻擊命中時反應"],
 "fr-genie-noble":["bonus","高貴後裔","附贈動作啟用"],
 "fr-know-mind":["action","心靈魔法","魔法動作"],
 "fr-know-fore":["bonus","神聖預知","附贈動作"],
 "fr-spellfire-burst":["other","魔焰爆發","耗魔源點後觸發"],
 "fr-spellfire-absorb":["other","魔源回復","反制法術結果觸發"],
 "fr-spellfire-crown":["bonus","魔焰之冠","附贈動作"],
 "fr-spellfire-reduce":["other","魔焰之冠減傷","符合受傷觸發條件時"],
 "fr-spellfire-avoid":["other","魔焰之冠豁免","豁免結果觸發"],
 "fr-blade-start":["bonus","劍歌","附贈動作"],
 "fr-blade-defense":["reaction","劍歌防禦","受到傷害時反應"],
 "fr-blade-cantrip":["action","額外攻擊中的戲法","取代攻擊動作中的一次攻擊"],
 "fr-blade-victory":["bonus","勝利之歌","以魔法動作施法後"],
 "fr-scion-blood":["reaction","血裔傳送","受到指定觸發時反應"],
 "au-arcana-modify-self":["other","魔力改造（自己）","施法時觸發，不額外消耗動作"],
 "au-arcana-modify-ally":["other","魔力改造（盟友）","施法時觸發，不額外消耗動作"],
 "au-arcana-modify-penalty":["other","魔力改造（豁免）","施法時觸發，不額外消耗動作"],
 "magical-cunning":["other","魔法狡智","1 分鐘儀式，非一回合動作"],
 "frhof-fairy-strike":["other","妖精騙徒","攻擊命中時觸發"],
 "frhof-purple-encourage":["bonus","紫龍指揮官","附贈動作鼓舞盟友"],
 "cult-terror-action":["action","龍之恐怖","魔法動作；感知豁免與24小時免疫由DM確認"],
 "cult-terror-bonus":["bonus","龍痕：龍之恐怖","攻擊或魔法動作造成傷害後的附贈動作"],
 "frhof-cult-inspire":["other","拜龍教入門者","使生物陷入恐慌時觸發"],
 "archaeomancer-cast":["other","考古秘法師：鑑定術","施法 1 分鐘"],
 "disguise-cast":["other","偽裝大師","施法 1 小時"],
 "rthw-wrath-start":["bonus","荒野之怒","附贈動作；與獵人印記共用資源"],
 "rthw-wails-use":["other","哀嚎之聲","偷襲傷害時觸發"],
 "rthw-ghost-start":["bonus","鬼魅漫步","附贈動作"],
 "rthw-inquiry-augury":["action","靈體詢問","魔法動作；消耗信物"],
 "rthw-sentinel-apply":["reaction","死亡守護","符合命中條件時反應"],
 "rthw-grave-soul-use":["other","生命收割","敵人死亡時觸發"],
 "au-enchanter-gaze":["action","催眠凝視","動作"],
 "au-archer-arrow-use":["action","魔法彈藥","魔法動作；確認射程與表面"],
 "au-archer-shot":["other","奧術箭術","攻擊命中等條件觸發"],
 "au-trans-boost":["other","變形增強","施法後觸發，沿用原法術位"],
 "rthw-unholy-revive":["other","不潔復甦","降至 0 HP 時觸發"],
 "rthw-strength-roll":["other","墓穴之力","降至 0 HP 時觸發"],
 "rthw-dread-start":["bonus","恐懼形態","附贈動作"],
 "boon-fate-use":["other","時來運轉","D20檢定成敗時2d4調整；不另耗動作"],
 "boon-fate-reset":["other","時來運轉：先攻恢復","新戰鬥先攻後恢復，不需動作"],
 "thief-fast-hands":["bonus","巧手速用","附贈動作：巧手、使用物件、或使用要求魔法動作的魔法物品"],
 "rthw-spirit-power":["other","彼世之力","法術位施法造成傷害或治療時；每回合一次，不另耗動作"],
 "rthw-spirit-channel-random":["bonus","彼世之靈：授予激勵＋隨機引導","同一次附贈動作及吟遊激勵"],
 "rthw-spirit-channel-controlled":["bonus","彼世之靈：控制引導","附贈動作；消耗一次吟遊激勵"],
 "rthw-spirit-select":["other","靈界連結選定靈魂","已擲結果選擇，不新增動作"],
 "rthw-spirit-release":["action","彼世之靈：釋放靈魂","魔法動作；不再扣激勵"],
 "rthw-spirits-cast":["action","靈魂學院：靈體守衛","魔法動作"],
 "rthw-hollow-revive":["other","空洞守衛復起","降至 0 HP 時觸發"],
 "rthw-umbral-new":["bonus","幽影形態","與天生魔源同一次附贈動作"],
 "rthw-umbral-recorded":["other","幽影形態補登","原附贈動作已記錄"],
 "au-necro-buff":["bonus","不死強化","附贈動作"],
 "au-necro-burst":[["other","屍爆（受控不死生物）","可見受控不死生物剛降至0 HP；不另耗動作或法術位"],["reaction","屍爆（非受控不死生物）","可見非受控不死生物剛降至0 HP；反應＋5環以上法術位"]],
 "au-enchanter-reflection":["reaction","本能魅惑","反應"],
 "au-enchanter-recorded":["other","恢復本能魅惑","剛施放惑控法術；不重扣原法術位"],
 "au-conjurer-teleport":["bonus","善意傳送","附贈動作"],
 "expansion-feat-hitdice":["other","生命骰強化","法術傷害觸發；非額外動作"],
 "au-necro-hd":["other","死靈專家","死靈法術施法後觸發"],
 "au-necro-harvest":["reaction","收割亡靈","符合生命值觸發條件時反應"],
 "au-arcana-new":["other","免費解除魔法（原施法未扣位）","原施法的動作另依其施法時間"],
 "au-arcana-recorded":["other","免費解除魔法（原施法已扣位）","原法術位已記錄，不再次扣位或動作"],
 "au-arcana-reset":["other","恢復法術破除效果","使用引導神力恢復次數"],
 "au-archer-arrow-reset":["other","恢復魔法彈藥","耗回氣恢復；不使用動作"],
 "au-mystic-focus":["other","神秘專注","無需動作；法術位轉換專注點"],
 "au-recharge":["other","專屬特性次數恢復","依原控制確認資源、時機及條件"],
 "fr-blade-end":["other","結束劍歌","狀態管理"],
 "fr-blade-int":["other","切換劍歌智力加值","已啟用形態內的設定"],
 "fr-blade-recover":["other","恢復劍歌","確認奧術恢復"],
 "fr-genie-noble-end":["other","結束高貴後裔","狀態管理"],
 "fr-genie-noble-recover":["other","恢復高貴後裔","耗法術位恢復次數，非再施法"],
 "fr-genie-wish":["reaction","微小祈願","D20 檢定失敗時反應"],
 "fr-know-recover":["other","恢復神聖預知","耗法術位恢復次數"],
 "fr-spellfire-recover":["other","恢復魔焰之冠","耗魔源點恢復次數"],
 "fr-winter-haunt-end":["other","結束凍寒幽魂","狀態管理"],
 "fr-winter-haunt-recover":["other","恢復凍寒幽魂","耗法術位恢復次數"],
 "rthw-dread-end":["other","結束恐懼形態","狀態管理"],
 "rthw-ghost-end":["other","幽魂漫步時間到期","狀態管理"],
 "rthw-ghost-recharge":["other","恢復幽魂漫步","摧毀信物恢復次數"],
 "rthw-grave-soul-recharge":["other","恢復生命收割","耗法術位恢復次數"],
 "rthw-hollow-might":["other","飢渴之力","命中等條件觸發，非額外動作"],
 "rthw-inquiry-question":["action","向已知靈魂詢問","魔法動作；摧毀信物"],
 "rthw-ominous-record":["other","不祥之力","符合命中條件時觸發"],
 "rthw-phantom-capture":["reaction","捕獲逝者信物","看見30呎內生物死亡時反應"],
 "rthw-strength-record":["other","墓穴之力豁免紀錄","降至0 HP 的觸發結果"],
 "rthw-umbral-reset":["other","恢復幽影形態","耗魔源點恢復次數"],
 "rthw-wrath-end":["other","結束荒野之怒","狀態管理"],
 "rthw-wrath-retaliation":["reaction","荒野之怒報復","符合條件時反應藉機攻擊"]
});
// Qualified, explicitly sourced PHB 2024 action timings, not keyword inference.
// These are references to the existing feat rules, not a second set of mechanics.
const CORE_FEAT_ACTION_ROUTES_5R=Object.freeze({
 "alert":[["other","先攻互換","先攻擲完立即與自願且未失能盟友互換，不額外耗動作"]],
 "crafter":[["other","快速製作","完成長休時依原工具、熟練及物品表製作；不是戰鬥動作"]],
 "musician":[["other","鼓舞之歌","完成短休或長休時可給予至多熟練加值名盟友英雄激勵"]],
 "savage-attacker":[["other","武器傷害擲兩組","武器命中每回合一次，依規則選擇武器傷害骰組"]],
 "crusher":[["other","鈍擊命中效果","合法命中目標每回合一次移動5呎；鈍擊重擊效果依規則"]],
 "piercer":[["other","穿刺傷害擲骰","每回合一次重擲一枚傷害骰；穿刺重擊追加一骰"]],
 "slasher":[["other","揮砍命中效果","命中減速每回合一次；重擊攻擊劣勢依規則"]],
 "sentinel":[["reaction","守護者藉機攻擊","5呎內生物撤離或命中你以外的目標後；命中速度歸零"]],
 "inspiring-leader":[["other","激勵演出","短休或長休完成時，為合法目標提供臨時生命值"]],
 "mounted-combatant":[["other","我身作盾","騎乘且未失能時將命中坐騎的攻擊轉為命中自己，不另耗反應"]],
 "unarmed-fighting":[["other","擒抱傷害","自己的回合開始可對被你擒抱的生物造成1d4鈍擊傷害"]],
 "boon-of-combat-prowess":[["other","無雙鎖定","攻擊失手可改為命中；自己的下回合開始前用一次"]],
 "boon-of-fortitude":[["other","額外恢復生命","恢復生命值時可加體質調整值；自己的下回合開始前用一次"]],
 "boon-of-irresistible-offense":[["other","無阻打擊","攻擊檢定自然20時依提升的屬性值追加傷害"]],
 "boon-of-spell-recall":[["other","免費施法判定","消耗1至4環法術位施法時擲d4；同環階則該法術位不消耗"]],
 "healer":[["action","戰地醫師","使用物件動作；5呎內目標、醫療包1次使用及目標生命骰由DM確認"]],
 "tavern-brawler":[["other","推離","自己的回合命中攻擊動作中的徒手打擊；每回合一次，不另耗動作"]],
 "charger":[["other","衝鋒攻擊","攻擊前直線移動至少10呎並命中；傷害或推離，不另耗動作"]],
 "chef":[["bonus","享用零嘴","持有已製成且未過期零嘴的生物可用附贈動作吃掉；確認物品和臨時HP"]],
 "defensive-duelist":[["reaction","防禦式決鬥","持靈巧武器而被近戰攻擊命中時，以反應提高AC"]],
 "dual-wielder":[["bonus","強化雙持","自己回合用輕型武器攻擊後，以另一把合法近戰武器追加攻擊"]],
 "durable":[["bonus","高速恢復","消耗並擲一枚自己的生命骰，恢復骰值生命值"]],
 "grappler":[["other","連擒帶打","攻擊動作徒手打擊命中時結合傷害及擒抱；每回合一次"]],
 "great-weapon-master":[["other","重武器掌握","自己的攻擊動作重型武器命中後追加熟練加值傷害"],["bonus","追加攻擊","近戰武器重擊或使生物降至0HP後，立即以同一武器攻擊"]],
 "keen-mind":[["bonus","快速研究","附贈動作執行研究"]],
 "observant":[["bonus","快速搜尋","附贈動作執行搜尋"]],
 "poisoner":[["bonus","塗上毒藥","對武器或彈藥塗用一劑已製成毒藥，另核對物品"]],
 "polearm-master":[["bonus","武器另一端","合法長柄武器執行攻擊動作後，立即附贈動作攻擊"],["reaction","觸及範圍攻擊","生物進入所持合法長柄武器觸及範圍時反應攻擊"]],
 "shield-master":[["other","盾擊","攻擊動作近戰武器命中5呎內生物後；每回合一次"],["reaction","盾牌防護","持盾時，若你通過一次敏捷豁免原本仍受一半傷害，可以使用反應使自己不受此次傷害"]],
 "telekinetic":[["bonus","念力推撞","30呎內可見目標，依規則進行力量豁免"]],
 "war-caster":[["reaction","反應施法","生物離開觸及並引發藉機攻擊時，改施正常動作且僅以該生物為目標的法術；依法術來源扣位"]],
 "interception":[["reaction","攔截","符合持械或持盾及近距離盟友被命中條件時減傷"]],
 "protection":[["reaction","守護","持盾、符合攻擊對象及距離時施加劣勢"]],
 "boon-of-dimensional-travel":[["other","閃爍步","攻擊動作或魔法動作後立即傳送，不另耗動作"]],
 "boon-of-energy-resistance":[["reaction","傷害導流","承受指定型別傷害時，依規則向60呎內目標傳導"]],
 "boon-of-recovery":[["other","背水一戰","生命值將降至0時依規則觸發；長休一次"],["bonus","重獲生機","消耗治療池中的d10，原資源計數器與本人HP須依實際結果結算"]],
 "boon-of-speed":[["bonus","逃脫大師","附贈動作撤離，解除自身受擒狀態"]],
 "boon-of-the-night-spirit":[["bonus","融身入影","微光或黑暗中獲隱形，執行動作／附贈動作／反應後結束"]],
 "lucky":[["other","幸運點","合法D20檢定時依規則使用，不額外消耗動作"]],
 "mage-slayer":[["other","審慎護心","指定心智豁免失敗時依規則改為成功；不額外耗反應"]]
});
function coreFeatActionOwned5R(f,id){
 if(f.blocked||!f.full||!id)return false;
 if(f.originKey==="background")return S.bgConfirmed===true&&featId5R(S.bg?.feat)===id;
 if(f.originKey==="human")return S.spConfirmed===true&&S.speciesChoicesConfirmed===true&&featId5R(S.spChoices?.hFeat)===id;
 if(f.source.includes("升級專長"))return asiEntries().some(({className,lv,v})=>v?.t==="feat"&&featId5R(v.feat)===id&&featIsConfirmed(className,lv));
 if(f.source.includes("史詩恩賜"))return S.level>=19&&S.boonConfirmed===true&&featId5R(S.boon)===id;
 if(f.source.includes("戰鬥風格"))return S.classConfirmed===true&&(featId5R(validClassStyle2024())===id||S.subConfirmed===true&&frSubclass("戰士","冠軍",7)&&featId5R(classChoiceStore2024("戰士").championStyle)===id);
 if(f.source.includes("魔能祈喚"))return S.classConfirmed===true&&validLessonInvocationSelections2024().some(x=>featId5R(x.feat)===id);
 return false;
}
function playStatusCoreFeatActionRows5R(){
 if(S.ruleset!=="2024"||houseP0DlcBlocked(S))return [];
 const seen=new Set(),rows=[];
 for(const f of playStatusSelectedFeats()){
  const id=featId5R(f.name),routes=CORE_FEAT_ACTION_ROUTES_5R[id];if(!routes||!coreFeatActionOwned5R(f,id)||seen.has(id))continue;
  seen.add(id);for(const [group,label,note] of routes)rows.push({id,group,label,note,shown:f.shown,rule:f.full});
 }return rows;
}

function playStatusSpeciesActionRows5R(){
 if(S.ruleset!=="2024"||houseP0DlcBlocked(S)||S.spConfirmed!==true)return [];
 const table={
  "矮人|石知覺":["bonus","附贈動作"],
  "阿斯莫|治癒之手":["action","魔法動作；治療目標及骰值由 DM 確認"],
  "阿斯莫|天界啟示(3級起)":["bonus","附贈動作；現場選擇形態並記錄持續時間"],
  "龍裔|吐息武器":["attack","取代攻擊動作的一次攻擊，不消耗額外主要動作"],
  "龍裔|龍族飛翔(5級起)":["bonus","附贈動作；飛行與持續時間由 DM 裁定"],
  "歌利亞|巨大形態(5級起)":["bonus","附贈動作；確認空間及持續時間"],
  "獸人|腎上腺衝刺":["bonus","附贈動作疾行；同時獲得熟練加值臨時生命值"],
  "獸人|不屈堅韌":["reference","生命值降至0且不立即死亡時觸發；非動作，須由 DM 當下裁定"]
 };
 const giants={
  "雲巨人的躍遷":["bonus","附贈動作；確認可見未佔據空間"],
  "火巨人的灼燒":["trigger","攻擊命中且造成傷害時觸發"],
  "霜巨人的寒意":["trigger","攻擊命中且造成傷害時觸發"],
  "山丘巨人的傾覆":["trigger","攻擊命中指定體型且造成傷害時觸發"],
  "石巨人的堅韌":["reaction","受到傷害時反應"],
  "風暴巨人的雷霆":["reaction","受到60呎內生物傷害時反應"]
 };
 const resources=playStatusSpeciesResources();
 return playStatusSpeciesFeatures().flatMap(f=>{
  let route=table[S.sp.n+"|"+f.name];
  if(f.name==="巨人血統"&&S.sp.n==="歌利亞")route=giants[S.spChoices?.giant];
  if(S.sp.n==="龍裔"&&!["黑龍","藍龍","黃銅龍","青銅龍","紅銅龍","金龍","綠龍","紅龍","銀龍","白龍"].includes(S.spChoices?.dAnc))return [];
  if(!route)return [];
  const resource=resources.find(r=>r.k===f.key);
  if(!resource)return [];
  const kind=route[0],group=kind==="attack"?"action":(["trigger","reference"].includes(kind)?"other":kind);
  const cap=S.play?.resMax?.[resource.k]??resource.max,used=S.play?.res?.[resource.k]??0;
  return [{...f,kind,group,note:route[1],resource,cap,used}];
 });
}
function projectPlayFeatureActions5R(root,action){
 if(S.ruleset!=="2024"||houseP0DlcBlocked(S)||!action)return;
 const append=(group,card)=>{
  const target=action.querySelector('[data-ps-action-group="'+group+'"]');if(!target)return;
  let list=target.querySelector(":scope > .ps-ad-list");if(!list){target.querySelector(".ps-ad-empty")?.remove();list=document.createElement("div");list.className="ps-ad-list";target.append(list);}
  list.append(card);const count=target.querySelector(".ps-ad-group-title span");if(count)count.textContent="（"+list.querySelectorAll(":scope > .ps-ad-card").length+"）";
 };
 for(const [key,value] of Object.entries(NATIVE_FEATURE_ACTION_ROUTES_5R)){
  const routes=Array.isArray(value[0])?value:[value];
  const controls=[...root.querySelectorAll('button[data-ps-action="'+key+'"]')].filter(b=>!action.contains(b));
  for(let i=0;i<controls.length;i++){
   const control=controls[i],panel=control.closest(".ps-counter-help")||control.closest(".ps-section")||control;
   const id=control.id||("ps-native-feature-"+key+"-"+i);control.id=id;control.classList.add("ps-jump-target");
   for(const [group,label,note] of routes){
   const card=document.createElement("details");card.className="ps-ad-card";card.dataset.psFeatureRoute=key;card.dataset.psFeatureKey=key+":"+i+":"+group;
   const detail=key==="expansion-feat-hitdice"?(panel.textContent||"").trim().slice(0,180):"";
   card.innerHTML='<summary><div class="ps-ad-preview"><strong>'+escFeatureHTML(label)+'</strong><p>'+escFeatureHTML(note)+'</p></div><span class="ps-ad-cue"><span class="ps-ad-open-text">展開特性</span><span class="ps-ad-close-text">收起特性</span></span></summary><div class="ps-ad-full"><div class="ps-ad-rule"><p>'+escFeatureHTML(detail||"使用既有原生特性控制，不重複扣除動作、法術位或資源。")+'</p></div><div class="ps-ad-usage"><button type="button" data-ps-jump="'+escFeatureHTML(id)+'">前往專屬特性</button><small>'+(control.disabled?"目前條件未滿足或次數已用完":"請依原控制確認觸發條件")+'</small></div></div>';
   append(group,card);
   }
  }
 }
 for(const r of playStatusCoreFeatActionRows5R()){
  const card=document.createElement("details");card.className="ps-ad-card";card.dataset.psCoreFeatAction=r.id;card.dataset.psFeatureKey="corefeat:"+r.id+":"+r.group+":"+r.label;
  card.innerHTML='<summary><div class="ps-ad-preview"><strong>'+escFeatureHTML(r.shown+" · "+r.label)+'</strong><p>'+escFeatureHTML(r.note)+'</p><small>規則速查・需確認觸發</small></div><span class="ps-ad-cue"><span class="ps-ad-open-text">展開專長</span><span class="ps-ad-close-text">收起專長</span></span></summary><div class="ps-ad-full"><div class="ps-ad-rule">'+featureInlineHTML(r.rule)+'</div><button type="button" data-ps-jump="psSelectedFeats">前往原專長</button><small>此卡只分類與提示，並非自動處理武器、法術位、物品、生命值或額外動作；依原操作及 DM 裁決。</small></div>';
  append(r.group,card);
 }
 for(const r of playStatusSpeciesActionRows5R()){
  const card=document.createElement("details");card.className="ps-ad-card";card.dataset.psSpeciesAction=r.name;card.dataset.psFeatureKey=r.key;
  const unavailable=!Number.isSafeInteger(r.cap)||!Number.isSafeInteger(r.used)||r.used<0||r.used>=r.cap||(["action","bonus","reaction"].includes(r.kind)&&S.play?.turn?.[r.kind]);
  const use=r.kind==="reference"?'<p>依觸發條件向 DM 確認，至原資源及 HP 面板補登。</p><button type="button" data-ps-jump="psResources">前往原特性資源</button>':'<label><input type="checkbox" data-ps-species-confirm> DM 已確認本次行動／觸發合法。其餘效果依規則裁定。</label><button type="button" data-ps-species-use '+(unavailable?"disabled":"")+'>記錄本次使用</button>';
  card.innerHTML='<summary><div class="ps-ad-preview"><strong>'+escFeatureHTML(r.shown+(r.selectedName?" · "+r.selectedName:""))+'</strong><p>'+escFeatureHTML(r.note)+'</p><small>剩餘 '+Math.max(0,r.cap-r.used)+'／'+r.cap+'</small></div><span class="ps-ad-cue"><span class="ps-ad-open-text">展開特性</span><span class="ps-ad-close-text">收起特性</span></span></summary><div class="ps-ad-full"><div class="ps-ad-rule"><p>'+escFeatureHTML(r.selectedRule||r.full)+'</p></div><div class="ps-ad-usage">'+use+'<small>使用上方紀錄後，不要再手動扣原計數器；未自動套用的效果交由 DM。</small></div></div>';
  append(r.group,card);
 }
}
document.addEventListener("click",e=>{
 const button=e.target.closest?.("button[data-ps-species-use]");if(!button||!button.closest("#psActions")||!S.id)return;
 const card=button.closest("[data-ps-species-action]");if(!card||!card.querySelector("[data-ps-species-confirm]")?.checked)return;
 const r=playStatusSpeciesActionRows5R().find(x=>x.name===card.dataset.psSpeciesAction&&x.key===card.dataset.psFeatureKey),turn=S.play?.turn;
 if(!r||r.kind==="reference"||card.closest("[data-ps-action-group]")?.dataset.psActionGroup!==r.group||!turn||!Number.isSafeInteger(r.cap)||!Number.isSafeInteger(r.used)||r.used<0||r.used>=r.cap)return;
 if(S.play.hp===0||Number(S.play.exhaustion2024)>=6||["incapacitated","paralyzed","petrified","stunned","unconscious"].some(k=>S.play.conditions2024?.[k]))return;
 const spends=["action","bonus","reaction"].includes(r.kind);if(spends&&turn[r.kind])return;
 if(localPlayRevision?.id===S.id&&playSaveConflict5R(newestPlaySave5R())){warnPlaySaveConflict5R();return;}
 const undo=window.PlayStatusUndo5R,max=hpTotal(),before=undo?.snapshot(S),previous=JSON.parse(JSON.stringify(S.play));if(!before||!Number.isFinite(max))return;
 try{
  S.play.res[r.resource.k]=r.used+1;
  if(spends)turn[r.kind]=true;
  if(S.sp.n==="獸人"&&r.name==="腎上腺衝刺")S.play.thp=Math.max(S.play.thp||0,pb());
  if(!undo.record(S,"使用物種特性："+r.name,before,max)||!saveCurrent(true))throw Error("存檔失敗，未消耗特性或動作");
 }catch(error){S.play=previous;toast(error.message);renderPlayStatusTab();return;}
 renderPlayStatusTab();toast("已記錄 "+r.shown+"；未自動套用的效果依 DM 裁定");
});
function arrangePlayActionWorkspace(root){
 const nav=root?.querySelector(".ps-jump-nav");
 const action=root?.querySelector("#psActions"),slots=root?.querySelector("#psSlots"),resources=root?.querySelector("#psResources");
 if(!nav||!action||!slots||!resources||root.querySelector(".ps-unified-workspace"))return;
 projectPlayFeatureActions5R(root,action);
 const make=(tag,cls)=>{const node=document.createElement(tag);node.className=cls;return node};
 // Shared watercolor catalog: new semantic art, not duplicated character state.
 // Decorative images retain accessible text labels.
 const art={"all":"navigation-compass","actions":"action-banner-swords","checks":"skill-rune-magnifier","resources":"class-resource-token","creatures":"companion-paw-shield","status":"concentration-focus-crystal","property":"inventory-crest-pack","notes":"journal-quill-open","equipment":"equipment-breastplate","items":"inventory-pack","loot":"loot-open-chest","magic-loot":"attunement-amethyst-ring","action":"action-crossed-swords","bonus":"bonus-winged-boot","reaction":"reaction-blue-shield","other":"duration-hourglass","clear":"freedom-broken-chains","expand":"journal-open","back":"navigation-leaf-compass","dice":"dice-gold-ruby","date":"session-calendar-camp","story":"story-sealed-letter","npc":"npc-cameo","quest":"quest-signpost-tags","clue":"clue-footprint-lens","todo":"todo-checklist","write":"writing-ink-quill","hp":"health-heart","heal":"healing-herbs","death-save":"death-save-hourglass","inspiration":"heroic-inspiration","short-rest":"short-rest-camp","long-rest":"long-rest-tent","slots":"spell-slots-crystals","features":"feature-crest-scroll","spell":"spellbook-open-glow","condition":"condition-shackles","concentration":"concentration-crystal-ring","initiative":"initiative-hourglass","mount":"mount-saddle","gold":"currency-coins","alchemy":"alchemy-retort","crafting":"crafting-smith-anvil","gathering":"gathering-rope-hook","enchanting":"enchanting-wand","cooking":"cooking-cauldron","tools":"tools-leather-kit","travel":"travel-waypoint","chat":"sending-winged-message","party":"party-objectives","filter-all":"feature-crest-scroll"};
 const decorate=(node,key)=>{
  const img=make("img","ps-ui-icon");
  img.src="assets/art/watercolor-academy/web/icons/play-20261216/"+(art[key]||art.other)+".webp";
  img.alt="";img.setAttribute("aria-hidden","true");img.decoding="async";
  node.classList.add("ps-icon-label");node.prepend(img);
 };
 const layout=make("div","ps-unified-workspace");
 const main=make("div","ps-unified-main");
 const rail=make("aside","ps-unified-rail");
 rail.setAttribute("aria-label","角色狀態、法術位與資源");
 // The action column remains a SINGLE #psActions section. Split only its
 // presentation into ordinary actions versus bonus actions/reactions/checks.
 const columns=make("div","ps-action-columns");
 const primary=make("div","ps-action-primary");
 const secondary=make("div","ps-action-secondary");
 for(const group of [...action.querySelectorAll(":scope > .ps-ad-group")]){
  (["bonus","reaction"].includes(group.dataset.psActionGroup)?secondary:primary).append(group);
 }
 columns.append(primary,secondary);
 // Filtering is a view preference only. The original action cards and handlers
 // remain in the same DOM and no character/resource State is copied.
 const groups=[...columns.querySelectorAll(".ps-ad-group")];
 const viewCharacter=String(S.id||"")+"|"+String(S.ruleset||"")+"|"+String(S.dlcId||"");
 // Only presentation preferences, scoped to this character and browser.
 const preferenceKey=S.id?"dnd5r:play-action-preferences:"+viewCharacter:null;
 let prefs={favorites:[],recent:[]};
 try{const saved=preferenceKey&&JSON.parse(localStorage.getItem(preferenceKey)||"null");
  if(saved){for(const k of ["favorites","recent"])if(Array.isArray(saved[k]))prefs[k]=saved[k].filter(x=>typeof x==="string").slice(0,100)}
 }catch(_){}
 const savePrefs=()=>{if(preferenceKey)try{localStorage.setItem(preferenceKey,JSON.stringify(prefs))}catch(_){}};
 if(root.dataset.psActionViewCharacter!==viewCharacter){
  root.dataset.psActionViewCharacter=viewCharacter;
  root.dataset.psActionView="all";
  root.dataset.psActionQuery="";
  root.dataset.psSpellLevel="all";
  root.dataset.psSpellTag="all";
  root.dataset.psSkillQuery="";
  root.dataset.psSkillView="all";
  root.dataset.psResourceView="all";
  root.dataset.psResourceQuery="";
  root.dataset.psFeatureQuery="";
  root.dataset.psFeatureView="all";
 }
 const spellFilters=make("div","ps-spell-filters");
 const level=make("select","");
 level.setAttribute("aria-label","法術環階");
 const tag=make("select","");
 tag.setAttribute("aria-label","法術條件");
 const options=(el,rows)=>{for(const [v,t] of rows){const o=make("option","");o.value=v;o.textContent=t;el.append(o)}};
 options(level,[["all","全部行動／環階"],["spells","所有法術"],["0","戲法"],...Array.from({length:9},(_,i)=>[String(i+1),(i+1)+" 環"])]);
 options(tag,[["all","所有條件"],["con","專注法術"],["rit","儀式法術"],["slot","有剩餘法術位／戲法"]]);
 level.value=root.dataset.psSpellLevel||"all";tag.value=root.dataset.psSpellTag||"all";
 const reset=make("button","ps-spell-reset");reset.type="button";reset.textContent="重設篩選";
 spellFilters.append(level,tag,reset);
 const filters=make("div","ps-action-filter");
 filters.setAttribute("role","group");
 filters.setAttribute("aria-label","行動類型篩選");
 const labels={all:"全部",favorites:"收藏",recent:"最近點選",action:"主要動作",bonus:"附贈動作",reaction:"反應",other:"其他"};
 const keys=["all","favorites","recent",...groups.map(group=>group.dataset.psActionGroup)];
 const filterButtons=[];
 const searchBar=make("div","ps-action-searchbar");
 const search=make("input","ps-action-search");
 search.type="search";
 search.placeholder="搜尋武器、法術、效果…";
 search.setAttribute("aria-label","搜尋目前角色的行動及法術");
 search.title="桌面快捷鍵：/ 聚焦搜尋，Esc 清空";
 search.setAttribute("aria-keyshortcuts","/");
 const clear=make("button","ps-action-clear");
 clear.type="button";
 clear.textContent="清除";
 decorate(clear,"clear");
 const noteShortcut=make("button","ps-action-note-shortcut");
 noteShortcut.type="button";
 noteShortcut.textContent="寫筆記";
 noteShortcut.dataset.psJump="psRunNotes";
 noteShortcut.setAttribute("aria-controls","psRunNotes");
 decorate(noteShortcut,"write");
 searchBar.append(search,clear,noteShortcut);
 // Only route to consumable controls that the canonical item renderer supplied.
 // Do not infer ownership, edition eligibility, accessibility or consumption.
 const consumables=make("div","ps-consumable-shortcuts");
 if(!root.querySelector("[data-ps-skill-help]")){
  for(const [selector,id,label,icon] of [
   ["#psLife [data-house-potions]","psQuickPotions","治療藥水","heal"],
   ["#psLife [data-house-scrolls]","psQuickScrolls","法術卷軸","spell"]
  ]){
   const target=root.querySelector(selector);
   if(!target)continue;
   target.id=id;target.classList.add("ps-jump-target");
   const button=make("button","ps-consumable-jump");button.type="button";
   button.dataset.psJump=id;button.setAttribute("aria-controls",id);
   button.textContent=label;decorate(button,icon);consumables.append(button);
  }
  if(consumables.childElementCount){
   consumables.setAttribute("role","group");consumables.setAttribute("aria-label","消耗品快捷入口");
  }
 }
 const result=make("p","ps-action-results");
 result.setAttribute("role","status");
 result.setAttribute("aria-live","polite");
 result.hidden=true;
 const normalize=value=>String(value||"").normalize("NFKC").toLocaleLowerCase().trim();
 const catalog=groups.map(group=>({
  group,cards:[...group.querySelectorAll(".ps-ad-list > .ps-ad-card")].map(card=>({
   card,text:normalize((card.querySelector(".ps-ad-preview")?.textContent||card.querySelector("summary")?.textContent||"")+" "+(card.dataset.psActionSpell||"")+" "+(card.dataset.psActionWeapon||"")),
   id:card.dataset.psActionSpell?"spell:"+card.dataset.psActionSpell:card.dataset.psWeaponKey?"weapon:"+card.dataset.psWeaponKey:card.hasAttribute("data-ps-action-unarmed")?"unarmed":card.dataset.psFeatureKey?"feature:"+card.dataset.psFeatureKey:null
  }))
 }));
 // A reminder, not a cast or a state transition. Read the same concentration
 // record used by the native status panel; no change to slots or pending saves.
 const concentration=root.querySelector('.session-effects[aria-label="專注管理"]');
 const activeConcentration=concentration&&typeof S.play?.concentration2024==="string"?S.play.concentration2024.trim():"";
 if(activeConcentration&&!root.querySelector("[data-ps-skill-help]")){
  for(const {cards} of catalog)for(const {card} of cards){
   if(card.dataset.psSpellCon!=="1")continue;
   const notice=make("p","ps-concentration-reminder");
   notice.textContent="目前專注："+activeConcentration+"。若重新施放需專注的法術，原專注將結束；查看卡片不會變更專注。";
   card.querySelector(".ps-ad-preview")?.append(notice);
  }
 }
 const select=(key,openSelected=false)=>{
  if(!keys.includes(key))key="all";
  root.dataset.psActionView=key;
  root.dataset.psActionQuery=search.value;
  root.dataset.psSpellLevel=level.value;
  root.dataset.psSpellTag=tag.value;
  const terms=normalize(search.value).split(/\s+/).filter(Boolean);
  const active=terms.length>0||level.value!=="all"||tag.value!=="all"||key==="favorites"||key==="recent";
  let matches=0;
  for(const {group,cards} of catalog){
   const category=["all","favorites","recent"].includes(key)||group.dataset.psActionGroup===key;
   let groupMatches=0;
   for(const {card,text,id} of cards){
    const spell=card.hasAttribute("data-ps-action-spell")||card.hasAttribute("data-ps-special-spell");
    const rank=card.dataset.psSpellLevel;
    const levelMatch=level.value==="all"||(spell&&(level.value==="spells"||rank===level.value));
    const tagMatch=tag.value==="all"||(spell&&(tag.value==="con"?card.dataset.psSpellCon==="1":tag.value==="rit"?card.dataset.psSpellRit==="1":rank==="0"||card.dataset.psSpellSlotReady==="1"));
    const chosen=key==="favorites"?prefs.favorites.includes(id):key==="recent"?prefs.recent.includes(id):true;
    card.hidden=!chosen||!levelMatch||!tagMatch||!terms.every(term=>text.includes(term));
    if(!card.hidden)groupMatches++;
   }
   group.hidden=!category||(active&&groupMatches===0);
   if(!group.hidden){
    matches+=groupMatches;
    if(active||(openSelected&&key!=="all"))group.open=true;
   }
  }
  for(const col of [primary,secondary])col.hidden=![...col.children].some(group=>!group.hidden);
  columns.classList.toggle("ps-action-filtered",key!=="all"||active);
  result.hidden=!active;
  result.textContent=matches?"找到 "+matches+" 項行動":"找不到符合的行動，請調整分類或關鍵字。";
  clear.disabled=search.value.length===0;
  for(const button of filterButtons)button.setAttribute("aria-pressed",String(button.dataset.psFilter===key));
 };
 for(const {cards} of catalog)for(const {card,id} of cards){
  if(!id)continue;
  const pin=make("button","ps-action-pin");pin.type="button";
  const update=()=>{const on=prefs.favorites.includes(id);pin.setAttribute("aria-pressed",String(on));pin.textContent=on?"★ 已收藏":"☆ 收藏"};
  update();
  pin.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();
   prefs.favorites=prefs.favorites.includes(id)?prefs.favorites.filter(x=>x!==id):[id,...prefs.favorites].slice(0,100);
   savePrefs();update();select(root.dataset.psActionView||"all");
  });
  // Place outside summary to avoid nested interactive controls toggling details.
  const bar=make("div","ps-action-pinbar");bar.append(pin);
  if(card.tagName==="DETAILS"){const body=card.querySelector(".ps-ad-full");body?.prepend(bar)}else card.append(bar);
  card.addEventListener("click",event=>{
   const roll=event.target.closest(".sd-trigger:not(:disabled)");
   if(!roll)return;
   prefs.recent=[id,...prefs.recent.filter(x=>x!==id)].slice(0,12);savePrefs();
  },true);
 }
 search.addEventListener("input",()=>select(root.dataset.psActionView||"all"));
 for(const el of [level,tag])el.addEventListener("change",()=>select(root.dataset.psActionView||"all",true));
 reset.addEventListener("click",()=>{search.value="";level.value="all";tag.value="all";select("all",true)});
 clear.addEventListener("click",()=>{search.value="";select(root.dataset.psActionView||"all");search.focus()});
 for(const key of keys){
  const button=make("button","ps-action-filter-button");
  button.type="button";
  button.dataset.psFilter=key;
  const group=groups.find(g=>g.dataset.psActionGroup===key);
  button.textContent=labels[key]+(group?" "+group.querySelector("summary > span")?.textContent.replace(/[^0-9]/g,""):"");
  button.addEventListener("click",()=>select(key,true));
  decorate(button,key==="all"?"filter-all":key==="favorites"?"inspiration":key==="recent"?"initiative":key);
  filterButtons.push(button);
  filters.append(button);
 }
 search.value=root.dataset.psActionQuery||"";
 action.append(searchBar);
 if(consumables.childElementCount)action.append(consumables);
 action.append(filters,spellFilters,result,columns);
 select(root.dataset.psActionView||"all",true);
 const death=root.querySelector("#psDeath");
 const ability=[...root.querySelectorAll(".ps-section")].find(s=>
  s.querySelector(":scope > h3")?.textContent?.includes("屬性調整值／豁免"));
 const advanced=root.querySelector(".ps-secondary-stats");
 const quick=make("div","ps-main-quick");
 quick.setAttribute("aria-label","死亡豁免與屬性速查");
 if(death)quick.append(death);
 if(ability)quick.append(ability);
 if(advanced)quick.append(advanced);
 if(!secondary.childElementCount){
  secondary.remove();
  columns.classList.add("ps-action-columns-single");
 }
 const hud=root.querySelector(".ps-run-hud");
 const turnTracker=root.querySelector(".ps-turn-tracker");
 const life=root.querySelector("#psLife");
 if(hud)rail.append(hud);
 if(turnTracker)rail.append(turnTracker);
 rail.append(slots);
 if(life)rail.append(life);

 // Keep the rail limited to controls used repeatedly during combat. Rehome
 // every remaining rendered panel into the main column so a tall resource
 // list can never hold the right side open as an empty grid cell.
 const conditions=root.querySelector(".session-current");
 const rest=root.querySelector("#psRest");
 const undo=root.querySelector(".ps-undo-row");
 const heroNode=root.querySelector(".ps-hero");
 const support=make("div","ps-unified-support");
 support.setAttribute("aria-label","跑團詳細資訊與筆記");
 if(quick.childElementCount)support.append(quick);
 support.append(resources);
 for(const node of [...root.children]){
  if(node===heroNode||node===nav||node===action||node===conditions||node===rest||node===undo)continue;
  support.append(node);
 }
 // Property management belongs outside the adventure journal. Route to the
 // existing character sheet fields and import workflow; never invent a loot
 // ledger, inventory copy, or a second writer for character gear.
 // The first-level guide retains its original compact skill list. For
 // experienced play, extend the existing per-character preferences, using
 // stable canonical skill keys, never translated labels or dice formulas.
 const skillPanel=support.querySelector("#psSkills");
 const skillRows=skillPanel?[...skillPanel.querySelectorAll(":scope > [data-ps-skill-key]")]:[];
 if(skillRows.length&&!skillPanel.querySelector("[data-ps-skill-help]")){
  const toolbar=make("div","ps-skill-tools");
  const input=make("input","ps-skill-search");
  input.type="search";input.placeholder="搜尋技能…";input.setAttribute("aria-label","搜尋技能");input.maxLength=100;
  input.value=root.dataset.psSkillQuery||"";
  const all=make("button","ps-skill-view"),favorites=make("button","ps-skill-view");
  all.type=favorites.type="button";all.textContent="全部技能";favorites.textContent="收藏";
  all.dataset.psSkillView="all";favorites.dataset.psSkillView="favorites";
  const result=make("span","ps-skill-result");result.setAttribute("role","status");
  const rows=skillRows.map(row=>{
   const id="skill:"+row.dataset.psSkillKey;
   const name=row.querySelector(":scope > span")?.textContent||row.dataset.psSkillKey;
   const button=make("button","ps-skill-pin");button.type="button";
   button.setAttribute("aria-label","收藏 "+name);
   const update=()=>{
    const on=prefs.favorites.includes(id);
    button.textContent=on?"★":"☆";button.setAttribute("aria-pressed",String(on));
   };
   button.addEventListener("click",()=>{
    prefs.favorites=prefs.favorites.includes(id)?prefs.favorites.filter(x=>x!==id):[id,...prefs.favorites].slice(0,100);
    savePrefs();apply();
   });
   row.append(button);
   return {row,id,update,text:normalize(name+" "+row.dataset.psSkillKey)};
  });
  const apply=()=>{
   const view=root.dataset.psSkillView==="favorites"?"favorites":"all";
   const terms=normalize(input.value).split(/\s+/).filter(Boolean);
   root.dataset.psSkillQuery=input.value;
   all.setAttribute("aria-pressed",String(view==="all"));
   favorites.setAttribute("aria-pressed",String(view==="favorites"));
   let shown=0;
   for(const {row,id,text,update} of rows){
    update();row.hidden=!(view==="all"||prefs.favorites.includes(id))||!terms.every(term=>text.includes(term));
    if(!row.hidden)shown++;
   }
   result.textContent=shown?"顯示 "+shown+" / "+rows.length+" 項技能":view==="favorites"&&!terms.length?"尚未收藏技能，切換全部技能後按星號。":"找不到符合的技能。";
  };
  for(const button of [all,favorites])button.addEventListener("click",()=>{root.dataset.psSkillView=button.dataset.psSkillView;apply();});
  input.addEventListener("input",apply);
  toolbar.append(input,all,favorites,result);
  skillPanel.querySelector(":scope > summary").after(toolbar);
  apply();
 }
 // Keep the canonical resource entries, counters and delegated handlers.
 // Only built-in resources have stable IDs; custom counters and item charges
 // remain available without filtering or introducing index-based favorites.
 const resourceRows=[...resources.querySelectorAll(":scope > [data-ps-resource]")];
 if(resourceRows.length&&!support.querySelector("[data-ps-skill-help]")){
  const toolbar=make("div","ps-resource-tools");
  const input=make("input","ps-resource-search");
  input.type="search";input.placeholder="搜尋內建資源…";input.setAttribute("aria-label","搜尋內建資源");input.maxLength=100;
  input.value=root.dataset.psResourceQuery||"";
  const all=make("button","ps-resource-view"),available=make("button","ps-resource-view"),favorites=make("button","ps-resource-view");
  all.type=available.type=favorites.type="button";all.textContent="全部資源";available.textContent="可用";favorites.textContent="收藏";
  all.dataset.psResourceView="all";available.dataset.psResourceView="available";favorites.dataset.psResourceView="favorites";
  const result=make("span","ps-resource-result");result.setAttribute("role","status");
  const rows=resourceRows.map(row=>{
   const id="resource:"+row.dataset.psResource;
   const name=row.querySelector(".ps-counter-name")?.textContent||row.dataset.psResource;
   const pin=make("button","ps-resource-pin");pin.type="button";pin.setAttribute("aria-label","收藏 "+name);
   const update=()=>{
    const on=prefs.favorites.includes(id);pin.textContent=on?"★":"☆";pin.setAttribute("aria-pressed",String(on));
   };
   pin.addEventListener("click",()=>{
    prefs.favorites=prefs.favorites.includes(id)?prefs.favorites.filter(x=>x!==id):[id,...prefs.favorites].slice(0,100);
    savePrefs();apply();
   });
   row.querySelector(".ps-counter-actions")?.append(pin);
   return {row,id,update,text:normalize(name+" "+row.dataset.psResource)};
  });
  const apply=()=>{
   const view=["available","favorites"].includes(root.dataset.psResourceView)?root.dataset.psResourceView:"all";
   const terms=normalize(input.value).split(/\s+/).filter(Boolean);
   root.dataset.psResourceQuery=input.value;
   all.setAttribute("aria-pressed",String(view==="all"));available.setAttribute("aria-pressed",String(view==="available"));favorites.setAttribute("aria-pressed",String(view==="favorites"));
   let shown=0;
   for(const {row,id,text,update} of rows){
    update();const usable=!!row.querySelector('[data-ps-action="res"][data-ps-delta="1"]:not(:disabled)');row.hidden=(view==="favorites"&&!prefs.favorites.includes(id))||(view==="available"&&!usable)||!terms.every(term=>text.includes(term));
    if(!row.hidden)shown++;
   }
   result.textContent="顯示 "+shown+" / "+rows.length+" 項內建資源"+(shown?view==="available"?"；只顯示目前仍可消耗":"":view==="available"?"；目前沒有可用資源":"；未找到符合的資源")+"。自訂計數器、物品與特性不受此篩選影響。";
  };
  for(const button of [all,available,favorites])button.addEventListener("click",()=>{root.dataset.psResourceView=button.dataset.psResourceView;apply();});
  input.addEventListener("input",apply);
  toolbar.append(input,all,available,favorites,result);
  resources.querySelector(":scope > h3")?.after(toolbar);apply();
 }
 // Canonical class/subclass feature identity comes from the existing
 // upstream progression, not a translated display label. Keep native rule cards.
 const featurePanel=resources.querySelector("#psFeatures");
 if(featurePanel&&!support.querySelector("[data-ps-skill-help]")){
  const toolbar=make("div","ps-resource-tools ps-feature-tools");
  const input=make("input","ps-feature-search");
  input.type="search";input.placeholder="搜尋職業特性或規則文字…";input.setAttribute("aria-label","搜尋職業特性");input.maxLength=100;
  input.value=root.dataset.psFeatureQuery||"";
  const all=make("button","ps-resource-view"),favorites=make("button","ps-resource-view");
  all.type=favorites.type="button";all.textContent="全部特性";favorites.textContent="收藏";
  all.dataset.psFeatureView="all";favorites.dataset.psFeatureView="favorites";
  const result=make("span","ps-resource-result");result.setAttribute("role","status");
  const groups=[...featurePanel.querySelectorAll(".ps-feature-group")].map(group=>({
   group,items:[...group.querySelectorAll(".ps-feature-item")].map(item=>{
    const chip=item.querySelector(".ps-feature-chip");
    const text=normalize((group.querySelector(".ps-feature-group-title")?.textContent||"")+" "+item.textContent+" "+(chip?.dataset.tip||""));
    const id=item.dataset.psFeatureKey?"feature:"+item.dataset.psFeatureKey:null;
    let update=()=>{};
    if(id){
     const pin=make("button","ps-feature-pin");pin.type="button";pin.setAttribute("aria-label","收藏 "+(chip?.textContent||"職業特性"));
     update=()=>{const on=prefs.favorites.includes(id);pin.textContent=on?"★":"☆";pin.setAttribute("aria-pressed",String(on));};
     pin.addEventListener("click",()=>{
      prefs.favorites=prefs.favorites.includes(id)?prefs.favorites.filter(x=>x!==id):[id,...prefs.favorites].slice(0,100);
      savePrefs();apply();
     });
     item.append(pin);
    }
    return {item,text,id,update};
   })
  }));
  const apply=()=>{
   root.dataset.psFeatureQuery=input.value;
   const view=root.dataset.psFeatureView==="favorites"?"favorites":"all";
   const terms=normalize(input.value).split(/\s+/).filter(Boolean);
   all.setAttribute("aria-pressed",String(view==="all"));favorites.setAttribute("aria-pressed",String(view==="favorites"));
   let shown=0,total=0;
   for(const {group,items} of groups){
    let count=0;
    for(const {item,text,id,update} of items){
     update();item.hidden=(view==="favorites"&&!prefs.favorites.includes(id))||!terms.every(term=>text.includes(term));total++;
     if(!item.hidden){count++;shown++;}
    }
    group.hidden=count===0;
   }
   result.textContent="顯示 "+shown+" / "+total+" 項特性"+(shown?"":view==="favorites"&&!terms.length?"；尚未收藏特性":"；找不到符合的特性");
  };
  for(const button of [all,favorites])button.addEventListener("click",()=>{root.dataset.psFeatureView=button.dataset.psFeatureView;apply();});
  input.addEventListener("input",apply);toolbar.append(input,all,favorites,result);
  featurePanel.querySelector(":scope > summary")?.after(toolbar);apply();
 }
 const property=make("section","ps-section ps-property-section ps-jump-target");
 property.id="psProperty";
 const propertyHeading=make("h3","");
 propertyHeading.textContent="裝備、物品與戰利品";
 property.append(propertyHeading);
 const propertyGrid=make("div","ps-property-grid");
 const openProperty=(kind)=>{
  go(7);
  const sheet=document.getElementById("finalSheet");
  if(kind==="equipment"){
   document.querySelector('#finalJumpNav [data-sheet-jump="equipment"]')?.click();
   return;
  }
  if(kind==="magic-loot"){
   const importer=sheet?.querySelector("[data-magic-open-reference]");
   if(importer){importer.click();return;}
  }
  const target=sheet?.querySelector('[data-bio="gearItems"]')?.closest(".play-box");
  if(target){
   const navHeight=document.querySelector("nav.steps")?.getBoundingClientRect().height||0;
   const indexHeight=document.getElementById("finalJumpNav")?.getBoundingClientRect().height||0;
   window.scrollTo({top:Math.max(0,Math.round(window.scrollY+target.getBoundingClientRect().top-navHeight-indexHeight-12)),behavior:"instant"});
  }
 };
 for(const [kind,title,description,label] of [
  ["equipment","裝備","武器、護甲、穿戴與同調","管理裝備"],
  ["items","物品","已持有物品、金錢與背包","管理物品"],
  ["loot","戰利品","已取得的獎勵可登記入庫；團隊戰利品在雲端戰役的跑團桌由 GM 分配，領到後再登記入庫。","登記已取得戰利品"]
 ]){
  const card=make("div","ps-property-card");
  const heading=make("h4","");heading.textContent=title;decorate(heading,kind);
  const detail=make("p","");detail.textContent=description;
  const button=make("button","");button.type="button";button.dataset.psProperty=kind;button.textContent=label;
  decorate(button,kind);
  button.addEventListener("click",()=>openProperty(kind));
  card.append(heading,detail,button);
  if(kind==="loot"&&S.ruleset==="2024"&&window.MagicItemImport5R){
   const magic=make("button","");magic.type="button";magic.dataset.psProperty="magic-loot";magic.textContent="新增魔法物品";
   decorate(magic,"magic-loot");
   magic.addEventListener("click",()=>openProperty("magic-loot"));card.append(magic);
  }
  propertyGrid.append(card);
 }
 property.append(propertyGrid);
 support.append(property);
 const notes=support.querySelector("#psNotes")?.closest(".ps-section");
 if(notes){
  notes.id=notes.id||"psRunNotes";
  notes.classList.add("ps-notes-section","ps-jump-target");
  const editor=notes.querySelector("#psNotes");
  editor.placeholder="記錄 NPC、任務、線索、劇情與下次待辦…";
  editor.setAttribute("aria-label","跑團筆記");
  const noteTools=make("div","ps-note-tools");
  const expand=make("button","ps-note-expand");
  expand.type="button";
  expand.textContent="放大筆記";
  expand.setAttribute("aria-controls","psNotes");
  expand.setAttribute("aria-expanded","false");
  expand.addEventListener("click",()=>{
   const expanded=notes.classList.toggle("ps-notes-expanded");
   expand.setAttribute("aria-expanded",String(expanded));
   expand.textContent=expanded?"還原高度":"放大筆記";
   decorate(expand,"expand");
  });
  decorate(expand,"expand");
  const back=make("button","ps-note-back");
  back.type="button";
  back.textContent="返回行動";
  back.dataset.psJump="psActions";
  back.setAttribute("aria-controls","psActions");
  decorate(back,"back");
  const diceShortcut=make("button","ps-note-dice");
  diceShortcut.type="button";diceShortcut.textContent="擲骰";
  diceShortcut.setAttribute("aria-controls","sharedDicePanel");
  decorate(diceShortcut,"dice");
  diceShortcut.addEventListener("click",()=>document.querySelector('#sharedDiceDock .sd-toggle[aria-expanded="false"]')?.click());
  noteTools.append(expand,back,diceShortcut);
  notes.insertBefore(noteTools,editor);
  const headings=make("div","ps-note-headings");
  headings.setAttribute("role","group");
  headings.setAttribute("aria-label","在同一份筆記插入標題");
  for(const label of ["場次日期","劇情紀錄","NPC","任務","線索","待辦"]){
   const button=make("button","ps-note-heading");
   button.type="button";button.textContent=label;button.dataset.psNoteHeading=label;
   button.addEventListener("click",()=>{
    const at=editor.selectionEnd??editor.value.length;
    const before=editor.value.slice(0,at);
    const title=label==="場次日期"?label+" "+new Intl.DateTimeFormat("sv-SE").format(new Date()):label;
    const insertion=(before&&!before.endsWith("\n")?"\n":"")+"\n## "+title+"\n";
    editor.setRangeText(insertion,at,at,"end");
    editor.dispatchEvent(new Event("input",{bubbles:true}));
    editor.focus({preventScroll:true});
   });
   decorate(button,({"場次日期":"date","劇情紀錄":"story","NPC":"npc","任務":"quest","線索":"clue","待辦":"todo"})[label]);
   headings.append(button);
  }
  notes.insertBefore(headings,editor);
  // Search the original note editor; never copy or rewrite saved notes.
  const findBar=make("div","ps-note-find");
  findBar.setAttribute("role","group");
  findBar.setAttribute("aria-label","筆記全文搜尋");
  const query=make("input","ps-note-find-input");
  query.type="search";query.placeholder="搜尋 NPC、任務、關鍵字…";
  query.setAttribute("aria-label","搜尋跑團筆記");
  query.setAttribute("aria-controls","psNotes");
  query.maxLength=200;
  const previous=make("button","ps-note-find-prev"),next=make("button","ps-note-find-next");
  previous.type=next.type="button";previous.textContent="上一筆";next.textContent="下一筆";
  const count=make("span","ps-note-find-count");count.setAttribute("role","status");
  let matches=[],matchIndex=-1;
  const updateFind=()=>{
   const text=query.value.trim();
   // Literal Unicode search, including regex punctuation. Match indices are
   // UTF-16 offsets from the actual editor, not a normalized copy.
   const slash=String.fromCharCode(92),special=".*+?^${}()|[]"+slash;
   const pattern=Array.from(text,ch=>special.includes(ch)?slash+ch:ch).join("");
   matches=text?[...editor.value.matchAll(new RegExp(pattern,"giu"))]:[];
   matchIndex=-1;
   previous.disabled=next.disabled=!matches.length;
   count.textContent=text?(matches.length?"共 "+matches.length+" 筆":"找不到符合的文字"):"搜尋不會修改筆記";
  };
  const jumpFind=direction=>{
   if(!matches.length)return;
   matchIndex=matchIndex<0?(direction>0?0:matches.length-1):(matchIndex+direction+matches.length)%matches.length;
   const match=matches[matchIndex];
   editor.focus({preventScroll:true});
   editor.setSelectionRange(match.index,match.index+match[0].length);
   count.textContent=(matchIndex+1)+" / "+matches.length+" 筆";
  };
  query.addEventListener("input",updateFind);
  editor.addEventListener("input",updateFind);
  previous.addEventListener("click",()=>jumpFind(-1));
  next.addEventListener("click",()=>jumpFind(1));
  query.addEventListener("keydown",event=>{
   if(event.key==="Enter"){event.preventDefault();jumpFind(event.shiftKey?-1:1);}
  });
  findBar.append(query,previous,next,count);
  notes.insertBefore(findBar,editor);
  updateFind();
  support.append(notes);
 }
 main.append(action);
 if(support.childElementCount)main.append(support);
 layout.append(rail,main);
 // Optional task-focused workspace, inspired by mobile character sheets.
 // Reuse the existing panels and delegated handlers; no duplicate form or save data.
 const viewBar=make("div","ps-workspace-views ps-jump-target");
 viewBar.id="psWorkspaceViews";
 viewBar.setAttribute("role","group");
 viewBar.setAttribute("aria-label","跑團工作區切換");
 const viewLabel=make("span","ps-workspace-label");
 viewLabel.textContent="工作區";
 viewBar.append(viewLabel);
 const panels=[{node:action,key:"actions"},...[...support.children].map(node=>({
  node,key:node===quick||node.id==="psSkills"?"checks":
   node.id==="psCreatures"?"creatures":
   node===property?"property":
   node.classList.contains("ps-notes-section")?"notes":
   node.matches(".session-effects,.session-projection")?"status":"resources"
 }))];
 const names={all:"全部",actions:"行動／法術",checks:"技能／豁免",resources:"資源／特性",creatures:"生物／夥伴",status:"狀態／專注",property:"裝備／物品",notes:"跑團筆記"};
 const views=["all",...Object.keys(names).filter(key=>key!=="all"&&panels.some(p=>p.key===key))];
 const buttons=[];
 // Keep the scroll offset only on the existing presentation root and only
 // for the same character. The selected chip is revealed without scrolling
 // the document or its independently scrolling desktop combat rail.
 const rememberViewScroll=()=>{
  if(viewBar.isConnected&&viewBar.clientWidth&&root.dataset.psWorkspaceCharacter===viewCharacter)
   root.dataset.psWorkspaceScroll=String(viewBar.scrollLeft);
 };
 const revealSelectedView=()=>{
  const selected=buttons.find(button=>button.getAttribute("aria-pressed")==="true");
  if(!selected||!viewBar.clientWidth)return;
  const outer=viewBar.getBoundingClientRect(),inner=selected.getBoundingClientRect();
  if(inner.left<outer.left+3)viewBar.scrollLeft+=inner.left-outer.left-3;
  else if(inner.right>outer.right-3)viewBar.scrollLeft+=inner.right-outer.right+3;
  rememberViewScroll();
 };
 viewBar.addEventListener("scroll",rememberViewScroll,{passive:true});
 const showView=(key,scroll=false)=>{
  if(!views.includes(key))key="all";
  root.dataset.psWorkspaceView=key;
  for(const {node,key:kind} of panels)node.hidden=key!=="all"&&key!==kind;
  support.hidden=key==="actions";
  for(const button of buttons)button.setAttribute("aria-pressed",String(button.dataset.psWorkspaceView===key));
  if(key==="checks"&&scroll&&support.querySelector("#psSkills"))support.querySelector("#psSkills").open=true;
  if(scroll)revealSelectedView();
  if(scroll&&key!=="all"){
   const first=panels.find(p=>p.key===key)?.node;
   first?.scrollIntoView({block:"start",behavior:"instant"});
  }
 };
 for(const key of views){
  const button=make("button","ps-workspace-view-button");
  button.type="button";button.dataset.psWorkspaceView=key;
  button.textContent=names[key];
  decorate(button,key);
  button.addEventListener("click",()=>showView(key,true));
  buttons.push(button);viewBar.append(button);
 }
 if(root.dataset.psWorkspaceCharacter!==viewCharacter){
  root.dataset.psWorkspaceCharacter=viewCharacter;
  root.dataset.psWorkspaceView="all";
  root.dataset.psWorkspaceScroll="0";
 }
 // One sticky navigation surface: ordinary play shows the illustrated
 // workspace. The old exact jumps remain available only in the active coach
 // or when the enhanced workspace cannot mount.
 nav.append(viewBar);
 nav.insertAdjacentElement("afterend",layout);
 const previousScroll=Number(root.dataset.psWorkspaceScroll);
 if(Number.isFinite(previousScroll)&&previousScroll>0)viewBar.scrollLeft=previousScroll;
 showView(root.dataset.psWorkspaceView||"all");
  // Desktop-only search shortcut. Rebind on render so the listener always
  // targets the current action search without accumulating duplicate handlers.
  if(root._psKeyboardSearchHandler)document.removeEventListener("keydown",root._psKeyboardSearchHandler);
  root._psKeyboardSearchHandler=event=>{
   if(event.defaultPrevented||event.isComposing||event.keyCode===229||event.ctrlKey||event.metaKey||event.altKey||document.querySelector("dialog[open],.modal-bg.open,.modal.open,[role=dialog][aria-modal=true]:not([hidden]):not([aria-hidden=true])")||matchMedia("(max-width: 699px)").matches||!root.isConnected||root.offsetParent===null)return;
   const active=document.activeElement,editing=(active?.isContentEditable||active?.matches?.("input,textarea,select"));
   if(event.key==="/"&&!editing){
    event.preventDefault();showView("actions",true);search.focus({preventScroll:true});search.select();
   }else if(event.key==="Escape"&&active===search&&search.value){
    event.preventDefault();search.value="";select(root.dataset.psActionView||"all");
   }
  };
  document.addEventListener("keydown",root._psKeyboardSearchHandler);
 // Every existing quick jump remains usable while a focused view is selected.
 // Reveal its original destination before the existing jump handler runs.
 const revealJump=event=>{
  const jump=event.target.closest("button[data-ps-jump]");
  if(!jump)return;
  const target=document.getElementById(jump.dataset.psJump);
  if(!target)return;
  if(target===viewBar){showView("all");revealSelectedView();return;}
  const owner=panels.find(p=>p.node===target||p.node.contains(target));
  if(owner&&owner.node.hidden){showView(owner.key);revealSelectedView();}
 };
 nav.addEventListener("click",revealJump,true);
 layout.addEventListener("click",revealJump,true);
 // A sticky, independently scrolling rail must scroll its own viewport.
 // Native scrollIntoView otherwise also scrolls the document and can hide
 // the target behind the two sticky navigation bars.
 const jumpRail=event=>{
  const jump=event.target.closest("button[data-ps-jump]");
  if(!jump||getComputedStyle(rail).position!=="sticky")return;
  const target=document.getElementById(jump.dataset.psJump);
  if(!target||!rail.contains(target))return;
  event.stopPropagation();
  if(target.tagName==="DETAILS")target.open=true;
  for(let parent=target.parentElement;parent&&parent!==rail;parent=parent.parentElement){
   if(parent.tagName==="DETAILS")parent.open=true;
  }
  const desired=parseFloat(getComputedStyle(rail).top);
  const railTop=rail.getBoundingClientRect().top;
  if(Number.isFinite(desired)&&(railTop<desired-1||railTop>desired+10)){
   window.scrollTo({top:Math.max(0,window.scrollY+layout.getBoundingClientRect().top-desired),behavior:"instant"});
  }
  rail.scrollTo({top:Math.max(0,rail.scrollTop+target.getBoundingClientRect().top-rail.getBoundingClientRect().top-8),behavior:"instant"});
 };
 nav.addEventListener("click",jumpRail);
 layout.addEventListener("click",jumpRail);
 // The guided creator scrolls the document, but this desktop rail has its own
 // scroll viewport. Keep the original guide as the owner of highlight/pointer
 // state and only reveal its focused target inside this rail.
 const revealGuidedRailTarget=()=>{
  if(getComputedStyle(rail).position!=="sticky")return;
  const target=rail.querySelector(".dnd5r-guide-focus");
  if(!target)return;
  // Guide targets need room for both the highlighted card and the floating
  // pointer. Centering the target lets the browser scroll the rail and the
  // document together; aligning only to the rail top can strand a tall caster
  // HUD under sticky navigation with no room above or below for the pointer.
  target.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
  requestAnimationFrame(()=>document.documentElement.dispatchEvent(new Event("scroll",{bubbles:true})));
 };
 const guideRailObserver=new MutationObserver(()=>requestAnimationFrame(revealGuidedRailTarget));
 guideRailObserver.observe(rail,{subtree:true,attributes:true,attributeFilter:["class"]});
 rail.addEventListener("scroll",()=>requestAnimationFrame(()=>document.documentElement.dispatchEvent(new Event("scroll",{bubbles:true}))),{passive:true});
 // The main renderer deliberately moves these three controls after arranging
 // the workspace. Rehome them after that move without cloning or rebinding.
 queueMicrotask(()=>{
  if(!root.isConnected||root.querySelector(".ps-unified-workspace")!==layout)return;
  const conditions=root.querySelector(".session-current");
  // Active conditions belong directly under the HUD so they stay on the
  // first mobile screen; the turn tracker (266-320px tall on phones) must
  // not push them below the fold.
  if(conditions){
   const hudNode=rail.querySelector(".ps-run-hud");
   if(hudNode)hudNode.insertAdjacentElement("afterend",conditions);
   else if(slots.parentNode===rail)rail.insertBefore(conditions,slots);
   else rail.prepend(conditions);
  }
  for(const selector of ["#psRest",".ps-undo-row"]){
   const item=root.querySelector(selector);
   if(item)rail.append(item);
  }
 });
 const hero=root.querySelector(".ps-hero");
 if(hero&&!hero.querySelector(".ps-desktop-tools")){
  const toolbar=make("div","ps-desktop-tools");
  toolbar.setAttribute("role","group");
  toolbar.setAttribute("aria-label","角色卡與匯出捷徑");
  for(const [label,run] of [
   ["完整角色卡",()=>go(7)],
   ["匯出 JSON",()=>exportJSON()],
   ["下載 PDF",()=>exportOfficialCharacterSheet()]
  ]){
   const button=document.createElement("button");
   button.type="button";button.textContent=label;
   button.addEventListener("click",run);
   toolbar.append(button);
  }
  hero.append(toolbar);
 }
}

/* DND-MATERIAL cast button: confirm first, deduct only on a confirmed cast.
   One castId per attempt; a failed save restores the prior gear and the same
   castId is reused on retry so the engine can never deduct twice. */
let materialCastAttempt=null;
document.addEventListener("click",e=>{
 const b=e.target.closest?.("button[data-material-cast]");
 if(!b||!window.SpellMaterial5R||S.ruleset!=="2024"||houseP0DlcBlocked(S))return;
 if(localPlayRevision?.id===S.id&&playSaveConflict5R(newestPlaySave5R())){warnPlaySaveConflict5R();return;}
 const sp=SPELLS.find(x=>x.identifier===b.dataset.materialCast);
 if(!sp)return;
 const spell={...sp,comp:SPELL_META[sp.n]?.comp||""};
 const api=window.SpellMaterial5R,result=api.check(S,spell),req=result.req;
 if(req.kind==="none")return;
 if(!result.ok&&!result.manual){toast("材料不足，未施法也未扣除。"+api.missingText(result));return}
 const longer=b.closest("[data-ps-action-group]")?.dataset.psActionGroup==="other";
 const summary="確認施放「"+sp.n+"」？"+(longer?"\n已完整花費該模式所需時間；至少1分鐘的施法期間每回合均以魔法動作並維持專注，未完成不扣材料。":"")+"\n施法材料："+req.detail+"\n"+
  (result.manual?"請依原規則確認實際材料或適用法器及持用條件；系統不自動扣除。":
   req.kind==="multi-priced"?"施放成功後只扣除標明消耗的材料，保留其餘材料。":req.consumed?"施放成功後將扣除上述材料。":"此材料不消耗，只檢查持有，不會扣除。")+
  "\n此為手動材料補登，若已使用整合施法請取消。法術位及動作不在此處扣除。";
 if(!confirm(summary))return;
 if(!materialCastAttempt||materialCastAttempt.spellId!==sp.identifier||materialCastAttempt.characterId!==S.id)
  materialCastAttempt={characterId:S.id,spellId:sp.identifier,castId:"cast-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10)};
 const undo=window.PlayStatusUndo5R,before=undo?.snapshot(S,true),previous=S.gear,previousUndo=S.play?.undo;
 const cast=api.cast(S,spell,{castId:materialCastAttempt.castId,confirmed:true,manualConfirmed:result.manual===true});
 if(!cast.ok){toast(cast.message);return}
 if(before&&undo&&!cast.duplicate)undo.record(S,"施放"+sp.n+"（材料）",before,hpTotal());
 if(!saveCurrent(true)){S.gear=previous;if(S.play){if(previousUndo===undefined)delete S.play.undo;else S.play.undo=previousUndo;}toast("無法保存本次施法，材料未扣除；請重試（同一施法識別，不會重複扣除）");return}
 materialCastAttempt=null;
 renderPlayStatusTab();toast(cast.message);
});

/* One confirmed ordinary 2024 cast records its actual action, eligible resource,
   and material in the original state. Specialized casting features retain their
   own entry points. No simulated target or automatic spell outcome. */
document.addEventListener("click",e=>{
 const button=e.target.closest?.("button[data-ps-cast-record]");
 if(!button||!button.closest("#psActions")||S.ruleset!=="2024"||houseP0DlcBlocked(S))return;
 if(localPlayRevision?.id===S.id&&playSaveConflict5R(newestPlaySave5R())){warnPlaySaveConflict5R();return;}
 const card=button.closest("[data-ps-action-spell]"),controls=button.closest("[data-ps-cast-controls]");
 if(!card||!controls||!controls.querySelector("[data-ps-cast-confirm]")?.checked)return;
 const row=playStatusSpellRows5R().picked.find(x=>x.id===card.dataset.psActionSpell);
 const kind=window.PlayActionDeck5R?.classify(row?.time),turn=S.play?.turn;
 if(!row||!["action","bonus","reaction"].includes(kind)||card.closest("[data-ps-action-group]")?.dataset.psActionGroup!==kind||!turn||turn[kind]){toast("此動作已使用或施法來源已變更");return;}
 if(!S.id){toast("請先儲存角色");return;}
 if(S.play.hp===0||Number(S.play.exhaustion2024)>=6||["incapacitated","paralyzed","petrified","stunned","unconscious"].some(k=>S.play.conditions2024?.[k])){toast("目前狀態不能施法");return;}
 const source=controls.querySelector("[data-ps-cast-source]")?.value,choice=row.castChoices?.find(x=>x.id===source);
 if(!choice){toast("請選擇合法施法來源");return;}
 const own=kind==="reaction"?controls.querySelector("[data-ps-cast-turn]")?.value==="own":true;
 if(kind==="reaction"&&!["own","other"].includes(controls.querySelector("[data-ps-cast-turn]")?.value))return;
 const spendSlot=source.startsWith("slot:");
 const quickened=row.quickened===true;
 if(own&&Number(row.lv)>0&&turn.quickenedSpell2024){toast("這個回合已使用加速法術，不能再施放1環以上法術");return;}
 let metaCost=0;
 if(quickened){
  if(!playStatusQuickenedKnown5R()||turn.leveledSpellCast2024||turn.spellSlotCast2024||turn.quickenedSpell2024){toast("這個回合已施放1環以上法術或使用加速法術");return;}
  const free=row.quickenedFreeEligible===true&&controls.querySelector("[data-ps-quickened-free]")?.checked===true;
  metaCost=free?0:2;
  const pool=classResources().find(x=>x.k==="sp"),cap=pool&&(S.play.resMax?.sp??pool.max),used=S.play.res?.sp??0;
  if(!Number.isSafeInteger(cap)||!Number.isSafeInteger(used)||used<0||cap-used<metaCost){toast("魔源點不足");return;}
 }
 if(spendSlot&&own&&turn.spellSlotCast2024){toast("自己的這個回合已消耗過法術位");return;}
 const slot=spendSlot?playStatusSlots().find(x=>x.key===source.slice(5)&&x.level>=Number(row.lv)):null;
 const grant=source.startsWith("free:")?playStatusOrdinaryFreeCasts5R().find(x=>"free:"+x.k===source&&x.name===row.n&&(x.route||"")===(row.sourceRoute||"")):null;
 if(spendSlot&&(!slot||!Number.isSafeInteger(S.slotsUsed[slot.key]??0)||(S.slotsUsed[slot.key]??0)<0||(S.slotsUsed[slot.key]??0)>=slot.max)||source.startsWith("free:")&&!grant||source==="cantrip"&&Number(row.lv)!==0)return;
 if(grant&&!grant.atWill){const cap=grant.fixedMax?grant.max:(S.play.resMax?.[grant.k]??grant.max),used=S.play.res?.[grant.k]??0;if(!Number.isSafeInteger(cap)||!Number.isSafeInteger(used)||used<0||used>=cap)return;}
 const materials=window.SpellMaterial5R,spell={...row.rollSpell,comp:SPELL_META[row.n]?.comp||""};
 if(!materials){toast("施法材料檢查尚未載入");return;}
 const check=grant?.freeCastNoComponents||row.materialWaiver?null:materials.check(S,spell);
 if(check&&!check.ok&&!check.manual){toast("材料不足，未消耗動作或法術位。"+materials.missingText(check));return;}
 const undo=window.PlayStatusUndo5R,before=undo?.snapshot(S,true),maxHP=hpTotal(),prior={gear:S.gear,play:JSON.parse(JSON.stringify(S.play)),slotsUsed:{...S.slotsUsed}};
 if(!before||!Number.isFinite(maxHP))return;
 try{
  if(check&&check.req.kind!=="none"){
   const cast=materials.cast(S,spell,{castId:"run-cast-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2),confirmed:true,manualConfirmed:check.manual===true});
   if(!cast.ok||cast.duplicate)throw Error(cast.message);
  }
  turn[kind]=true;
  if(own&&Number(row.lv)>0&&playStatusQuickenedKnown5R())turn.leveledSpellCast2024=true;
  if(quickened){turn.quickenedSpell2024=true;if(metaCost)S.play.res.sp=(S.play.res.sp||0)+metaCost;}
  if(slot){S.slotsUsed[slot.key]=(S.slotsUsed[slot.key]||0)+1;if(own)turn.spellSlotCast2024=true;}
  if(typeof spiritsPowerReceipt2024==="function")spiritsPowerReceipt2024(row.rollSpell,slot,own);
  if(grant&&!grant.atWill)S.play.res[grant.k]=(S.play.res[grant.k]||0)+1;
  if(Number.isInteger(grant?.fixedTempHP))S.play.thp=Math.max(Number(S.play.thp)||0,grant.fixedTempHP);

  if(!undo.record(S,"施放"+row.n,before,maxHP))throw Error("無法建立施法紀錄");
  if(slot&&!quickened)S.play.undo.castReceipt2024={spellId:row.rollSpell.identifier,slotKey:slot.key,kind,own,materialLogged:!!check&&check.req.kind!=="none"};
  if(!saveCurrent(true))throw Error("儲存失敗，未消耗動作、法術位或材料");
 }catch(error){S.gear=prior.gear;S.play=prior.play;S.slotsUsed=prior.slotsUsed;toast(error.message);renderPlayStatusTab();return;}
 renderPlayStatusTab();toast("已記錄「"+row.n+"」"+(kind==="action"?"魔法動作":kind==="bonus"?"附贈動作":"反應")+"及對應資源；不要再重扣");
});
