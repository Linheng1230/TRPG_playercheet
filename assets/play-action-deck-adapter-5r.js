/* Source bridge: invokes existing character State and canonical spell metadata; no persistence of its own. */
function playStatusActionDeckHTML(affectedD20=x=>x){
 const api=window.PlayActionDeck5R;
 if(!api)return "";
 const edition=S.ruleset;
 const db=edition==="2014"?SPELLS14:SPELLS;
 const byName=new Map(db.map(sp=>[sp.n,sp]));
 const metadata=spellMetaDb();
 const slots=playStatusSlots();
 const profiles=playStatusSpellcasting();
 const profileFor=name=>profiles.find(p=>p.name===name);
 const freeSpeciesNames=new Set(playStatusSpeciesSpellGrants().map(x=>x.name));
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
  const slotAvailable=slotEntitled&&hasUsableSlot(Number(sp.lv)||0);
  const id=edition+":"+(sp.identifier||sp.eng||sp.n);
  const existing=byId.get(id);
  if(existing){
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
   freeResource:freeSpeciesNames.has(sp.n),slotAvailable,rollProfiles:new Map(profile?[[profile.name,profile]]:[]),rollSpell:sp,
   // Keep the existing character-sheet glance as the *visible* card header.
   // Rule text comes from the same canonical formatter used by the spell encyclopedia.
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
  [...S.cantrips].forEach(n=>add(n,"戲法",profiles.length===1?profiles[0]:null));
   (S.styleCantrips2024||[]).forEach(n=>add(n,"戲法"));
  [...S.prepared].forEach(n=>add(n,"已準備",profiles.length===1?profiles[0]:null));
  grantedSpells2024().forEach(x=>add(x,x.src||"特性授予"));
  (S.customSpells||[]).forEach(x=>add(x,"自訂法術"));
  if(edition==="2024"&&S.cls?.n==="法師"&&!houseP0Enabled()&&!houseP0DlcBlocked(S)){
   for(const name of wizardBookNames2024()){
    const sp=byName.get(normalizeSpellName2024(name));
    if(sp?.rit&&sp.lv>0)add(sp,"讀法術書施放儀式：原施法時間另加 10 分鐘，不耗法術位",null,true);
   }
  }
 }
 for(const r of picked){
  if(r.ritualOnly)continue;
  const ps=[...r.rollProfiles.values()],profile=ps.length===1?{...ps[0],attack:affectedD20(ps[0].attack)}:null;
  const ranks=r.slotAvailable?slots.filter(x=>x.max>(S.slotsUsed[x.key]||0)).map(x=>x.level):[];
  r.rollOptions=window.SharedSpellDice5R?.options(edition,r.rollSpell,S.level,ranks,profile)||[];
 }
 const crossbowExpert=edition==="2024"&&hasFeatNamed("弩術專家");
 const weapons=(S.gear?.weapons||[]).map(n=>{
  const w=weaponLine(n);if(!w)return null;
  const d=w.w[2].match(/^(\d+d\d+|\d+)\s*(\S+)$/);
  if(!d)return null;
  return {name:displayName5R("weapons",n),attack:fmt(affectedD20(w.atk)),attackBonus:affectedD20(w.atk),damage:w.dmg,die:d[1],damageType:d[2],ability:w.ab,light:/輕型/.test(w.w[3]),ranged:w.w[0].includes("遠端"),twoHanded:/雙手/.test(w.w[3]),crossbow:/弩/.test(n),nick:/迅捷|Nick/i.test(w.mastery||""),properties:w.w[3],mastery:w.mastery,range:w.ammo||w.thrown||(w.w[0].includes("近戰")?(/長觸及|觸及/.test(w.w[3])?"觸及 10 呎":"觸及 5 呎"):""),vers:w.vers,note:[w.monkNote,w.archery?"射術：命中 +2":"",w.prof?"熟練":"未熟練",/裝填/.test(w.w[3])?(crossbowExpert&&/弩/.test(n)?"弩術專家：無視弩的裝填、無須空手裝填、5 呎內射擊不因敵人而劣勢":"裝填：每個動作／附贈動作／反應通常只能發射一發，除非具適用例外"):"",S.gear?.shield&&/雙手/.test(w.w[3])?"目前持盾；使用雙手攻擊前須依規則處理盾牌":"", "基礎計算；其他有條件效果另依規則"].filter(Boolean).join(" · ")};
 }).filter(Boolean);
 for(const w of window.MagicItemImport5R?.configuredWeaponLines(S,weaponLine)||[]){
  weapons.push({name:w.name,attack:fmt(affectedD20(w.atk)),attackBonus:affectedD20(w.atk),damage:w.dmg,die:w.die,damageType:w.type,ability:w.ab,fixedDamageBonus:w.bonus,light:/輕型/.test(w.w[3]),ranged:w.w[0].includes("遠端"),twoHanded:/雙手/.test(w.w[3]),nick:/迅捷|Nick/i.test(w.mastery||""),properties:w.w[3],mastery:w.mastery,range:w.ammo||w.thrown||(/長觸及|觸及/.test(w.w[3])?"觸及 10 呎":"觸及 5 呎"),vers:w.vers,note:[w.note,w.prof?"熟練":"未熟練"].join(" · ")});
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
  unarmed={attack:fmt(affectedD20(sm+pb())),attackBonus:affectedD20(sm+pb()),damage:Math.max(0,1+sm)+" 鈍擊",note:note.join(" · ")};
 }
 let html=api.render(picked,{escape:x=>escFeatureHTML(String(x??"")),weapons,edition,houseProfile:S.houseP0?.profile??null,attackCount,unarmed,shield:!!S.gear?.shield,dualWielder:edition==="2024"&&hasFeatNamed("雙武器高手"),crossbowExpert,twoWeaponStyle:/雙武器戰鬥|Two-Weapon Fighting/i.test(style||"")});
 if(unmapped.size)html=html.replace("</section>",'<p class="ps-ad-explain">有 '+unmapped.size+' 項角色自訂／非標準法術尚無可核對的施法時間，請至法術表查看；未強行分類。</p></section>');
 return html;
}

/* Presentation only: rehome the SAME controls. No extra character State or counters.
   Keep all spell cards under #psActions so existing rule detail, quick jumps and QA
   continue using the canonical spell projection. */
function arrangePlayActionWorkspace(root){
 const nav=root?.querySelector(".ps-jump-nav");
 const action=root?.querySelector("#psActions"),slots=root?.querySelector("#psSlots"),resources=root?.querySelector("#psResources");
 if(!nav||!action||!slots||!resources||root.querySelector(".ps-unified-workspace"))return;
 const make=(tag,cls)=>{const node=document.createElement(tag);node.className=cls;return node};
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
 columns.append(primary,secondary);action.append(columns);
 const death=root.querySelector("#psDeath");
 const ability=[...root.querySelectorAll(".ps-section")].find(s=>
  s.querySelector(":scope > h3")?.textContent?.includes("屬性調整值／豁免"));
 const advanced=root.querySelector(".ps-secondary-stats");
 if(death)secondary.append(death);
 if(ability)secondary.append(ability);
 if(advanced)secondary.append(advanced);
 const hud=root.querySelector(".ps-run-hud");
 const life=root.querySelector("#psLife");
 if(hud)rail.append(hud);
 rail.append(slots,resources);
 if(life)rail.append(life);
 main.append(action);layout.append(rail,main);
 nav.insertAdjacentElement("afterend",layout);
 // The main renderer deliberately moves these three controls after arranging
 // the workspace. Rehome them after that move without cloning or rebinding.
 queueMicrotask(()=>{
  if(!root.isConnected||root.querySelector(".ps-unified-workspace")!==layout)return;
  const conditions=root.querySelector(".session-current");
  if(conditions){if(slots.parentNode===rail)rail.insertBefore(conditions,slots);else rail.prepend(conditions);}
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
