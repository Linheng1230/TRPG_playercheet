"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright"),fs=require("node:fs");
const PDFLib=require("../assets/vendor/pdf-lib.min.js");
async function readFeatPdf(page){
 const request=page.waitForEvent("download",{timeout:90000});
 await page.evaluate(async()=>{await exportOfficialCharacterSheet()});
 const download=await request;
 const doc=await PDFLib.PDFDocument.load(fs.readFileSync(await download.path()));
 const fields=doc.getForm().getFields();
 const featFields=fields.filter(x=>x.getName()==="feat-trat"||/^5r-appendix-feat-trat-[1-9]\d*$/.test(x.getName()));
 assert(featFields.length,"PDF must include feat-trat form field");
 return featFields.map(f=>f.getText()||"").join("\n").replace(/\s/g,"");
}
const URL=process.env.QA_URL||"http://127.0.0.1:18777/index.html";
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,channel:process.env.QA_CHROME_CHANNEL||undefined});
try{
for(const width of [1440,390,320]){
 const page=await browser.newPage({viewport:{width,height:920},acceptDownloads:true}),errors=[];
 page.setDefaultTimeout(11000);page.on("pageerror",e=>errors.push(e.message));
 page.on("dialog",d=>d.accept());
 await page.goto(URL,{waitUntil:"networkidle",timeout:30000});
 if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
 if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
 await page.evaluate(()=>{
  S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="法師");
  S.level=4;S.classLevels={"法師":4};S.asi={};S.base={str:10,dex:14,con:13,int:15,wis:12,cha:15};S.sub=0;
  gfeatRefFilter.edition="official";gfeatRefFilter.abilities.clear();go(5);
 });
 await page.locator('[data-feat-browse="4"]').click();
 assert.equal(await page.locator('[data-gfeat-edition="official"].active').count(),1);
 const original=await page.locator('[data-gfeat-id="observant"] td:nth-child(4)').innerText();
 assert(original.includes("智力或感知+1"),"official reference must preserve original bonus");
 await page.locator('[data-gfeat-edition="house"]').click();
 assert.equal(await page.locator('tr[data-house-feat-id]').count(),104); // 130-26 approved Doki moved to main catalog
 assert.equal(await page.locator('[data-house-thirdparty] [data-feat-import]').count(),0,"unapproved source not selectable");
 // All prior official imports plus five public WoW general IDs; no unapproved or origin/boon imports.
 const expectedImports={
       phb:"actor athlete charger chef crossbow-expert crusher defensive-duelist dual-wielder durable elemental-adept fey-touched grappler great-weapon-master heavily-armored heavy-armor-master inspiring-leader keen-mind lightly-armored mage-slayer martial-weapon-training medium-armor-master moderately-armored mounted-combatant observant piercer poisoner polearm-master resilient ritual-caster sentinel shadow-touched sharpshooter shield-master skill-expert skulker slasher speedy spell-sniper telekinetic telepathic war-caster weapon-master".split(" "),
       frhof:"cold-caster dragonscarred enclave-magic fairy-trickster genie-magic harper-teamwork lordly-resolve mythal-touched orders-resilience purple-dragon-commandant spellfire-adept street-justice zhentarim-tactics".split(" ").map(x=>"frhof-2025/"+x),
       au:"abjuration-adept conjuration-adept divination-adept enchantment-adept evocation-adept illusion-adept necromancy-adept transmutation-adept elemental-familiar otherworldly-familiar soothing-familiar warlike-familiar magic-connoisseur spell-resistant spell-subterfuge".split(" ").map(x=>"au-2026/"+x),
       wow:"fingers-of-frost fists-of-fury hot-streak elusive-brawler clearcasting".split(" ").map(x=>"wow/"+x)
      };
      const imports=await page.locator('tr[data-gfeat-id] [data-feat-import]').evaluateAll(buttons=>buttons.map(b=>{
       const row=b.closest("tr");return {id:b.dataset.featImport,rowId:row.dataset.gfeatId,source:row.dataset.featSourceKey||"phb",category:row.dataset.featCategory};
      }));
      assert.equal(imports.length,75,"42 PHB + 13 FRHoF + 15 AU + 5 distinct public WoW general feat imports");
      assert(imports.every(x=>x.id===x.rowId&&x.category==="general"&&Object.hasOwn(expectedImports,x.source)),"no mismatched rows, origin/boon or third-party imports");
      for(const [source,ids] of Object.entries(expectedImports)){
       assert.deepEqual(imports.filter(x=>x.source===source).map(x=>x.id).sort(),ids.sort(),"exact official import identities for "+source);
      }
 const altered=await page.locator('[data-gfeat-id="observant"] td:nth-child(4)').innerText();
 assert(!altered.includes("智力或感知+1"),"house life feat must not promise +1");
 assert(altered.includes("察覺"),"house life feat must retain actual non-ASI benefits");
 const speed=await page.locator('[data-gfeat-id="speedy"] td:nth-child(4)').innerText();
 assert(speed.includes("速度+10呎"),"speed bonus is not ability score and must be retained");
 const num=await page.evaluate(()=>({
  core:Object.keys(window.ZIZI_FEAT_PURPOSE_5R).length,
  life:Object.values(window.ZIZI_FEAT_PURPOSE_5R).filter(x=>x==="life").length,
  changed:featReferenceRows5R().filter(f=>featPurpose5R(f.id)==="life").every(f=>!/^.{1,35}\+1(?:\([^)]*\))?[；;]/.test(houseLifeFeatEffectText5R(f.d)))
 }));
 assert.deepEqual(num,{core:75,life:23,changed:true});
 // OR multi-select, toggle-one-off and All reset.
 await page.locator('[data-gf-ability="str"]').click();
 await page.locator('[data-gf-ability="dex"]').click();
 const multi=await page.evaluate(()=>({
  choices:[...gfeatRefFilter.abilities],
  found:[...document.querySelectorAll("tr[data-gfeat-id]")].map(r=>r.dataset.gfeatId),
  expected:featReferenceRows5R().filter(f=>["str","dex"].some(x=>gfeatAbilities5R(f).includes(x))).map(f=>f.id)
 }));
 assert.deepEqual(multi.choices,["str","dex"]);
 assert.deepEqual(multi.found,multi.expected,"filter must include either selected attribute");
 assert.equal(await page.locator('[data-gf-ability="str"][aria-pressed="true"]').count(),1);
 assert.equal(await page.locator('[data-gf-ability="dex"][aria-pressed="true"]').count(),1);
 await page.locator('[data-gf-ability="str"]').click();
 assert.deepEqual(await page.evaluate(()=>[...gfeatRefFilter.abilities]),["dex"]);
 await page.locator('[data-gf-ability="all"]').click();
 assert.equal(await page.locator('tr[data-gfeat-id]').count(),157); // PHB 65 + expansion 81（含WoW5）
 // Actual house-side import and effect calculation.
 const baseline=await page.evaluate(()=>finalScore("int"));
 await page.locator('[data-gfeat-id="observant"] [data-feat-import]').click();
 assert.equal(await page.evaluate(()=>S.step),5);
 assert.equal(await page.evaluate(()=>S.asi[4]?.houseFeatMode), "house-2024-life-no-ability-increase");
 assert.equal(await page.locator('[data-house-life-no-asi="1"]').count(),1);
 assert.equal(await page.locator('[data-asilv="4"] select[data-role="featAb"]').count(),0,"without an effect tied to the choice, no ability control is rendered");
 await page.locator('[data-asilv="4"] select[data-role="featUpgrade"]').selectOption("察覺");
 const house=await page.evaluate(()=>({
  delta:finalScore("int")-15,map:featAbilityMap().int,variant:isHouseLifeFeatChoice5R(S.asi[4]),
  stored:serialize().asi[4].houseFeatMode,
  choice:S.asi[4].featAb
 }));
 assert.deepEqual(house,{delta:0,map:0,variant:true,stored:"house-2024-life-no-ability-increase",choice:undefined});
 assert.equal(await page.evaluate(()=>serialize().v),11,"house life saves must prevent old v10 clients from silently adding +1");
 if(width===1440){
  await page.evaluate(()=>{S.sp=SPECIES_2024.find(x=>x.n==="人類");S.bg=BACKGROUNDS_2024.find(x=>x.n==="賢者");update()});
  const housePdf=await readFeatPdf(page);
  assert(housePdf.includes("房規生活專長"),"PDF house feat projection must describe no ASI");
  assert(!/智力或感知(?:\+1|提升1)|屬性值提升：/.test(housePdf),"House PDF must not grant an ability increase in either old or explicit wording");
  assert(housePdf.includes("敏銳觀察")&&housePdf.includes("快速搜尋"),"house PDF must preserve ALL other full canon feat mechanics");
 }
 const rule=await page.evaluate(()=>playStatusSelectedFeats().find(x=>x.name===S.asi[4].feat)?.full||"");
 assert(rule.includes("【2024 房規生活專長】"),"owned feat description must reflect house effect");
 const snapshot=await page.evaluate(()=>JSON.parse(JSON.stringify(serialize())));
 await page.evaluate(v=>{deserialize(v);renderLevel()},snapshot);
 assert.equal(await page.evaluate(()=>featAbilityMap().int),0,"house life bonus cannot reappear after load");
 assert.equal(await page.evaluate(()=>isHouseLifeFeatChoice5R(S.asi[4])),true);
 // Re-import same feat from official tab: source choice, not reference UI state, controls the effect.
 await page.locator('[data-feat-browse="4"]').click();
 await page.locator('[data-gfeat-edition="official"]').click();
 await page.locator('[data-gfeat-id="observant"] [data-feat-import]').click();
 assert.equal(await page.evaluate(()=>!!S.asi[4].houseFeatMode),false);
 await page.locator('[data-asilv="4"] select[data-role="featAb"]').selectOption("int");
 assert.equal(await page.evaluate(()=>featAbilityMap().int),1,"official +1 must still work");
 assert.equal(await page.evaluate(()=>finalScore("int")-15),1);
 assert.equal(await page.evaluate(()=>serialize().v),10,"untouched official selections must preserve legacy v10 file contract");
 if(width===1440){
  const officialPdf=await readFeatPdf(page);
  assert(officialPdf.includes("屬性值提升：智力或感知提升1（上限20）"),"official PDF must state the +1 ability increase and cap explicitly");
  assert(!officialPdf.includes("房規生活專長"),"official PDF cannot be contaminated by house view");
  assert(officialPdf.includes("敏銳觀察")&&officialPdf.includes("快速搜尋"),"official PDF must retain full canonical feat rule text");
 }
 // Official combat feats imported from house retain their full official bonus.
 await page.evaluate(()=>{S.asi={};S.featConfirmed={};go(12);refTab="gfeat";gfeatRefFilter.edition="house";gfeatRefFilter.abilities.clear();renderRef()});
 await page.locator('[data-gfeat-id="war-caster"] [data-feat-import]').click();
 assert.equal(await page.evaluate(()=>S.asi[4]?.houseFeatMode),undefined);
 await page.locator('[data-asilv="4"] select[data-role="featAb"]').selectOption("int");
 assert.equal(await page.evaluate(()=>featAbilityMap().int),1,"house combat feat keeps official ability increase");
 assert.equal(await page.evaluate(()=>serialize().v),10,"combat house selections use the unchanged official schema");
 // A one-ability life feat must also survive the normal one-click creator confirmation gate.
 await page.evaluate(()=>{S.asi={};S.featConfirmed={};go(12);refTab="gfeat";gfeatRefFilter.edition="house";gfeatRefFilter.abilities.clear();renderRef()});
 await page.locator('[data-gfeat-id="actor"] [data-feat-import]').click();
 assert.equal(await page.evaluate(()=>featAbilityMap().cha),0);
 await page.locator('[data-confirm-feat="4"]').click();
 assert.equal(await page.evaluate(()=>featIsConfirmed("法師",4)),true,"house life feat must use existing creator confirmation");
 const confirmed=await page.evaluate(()=>JSON.parse(JSON.stringify(serialize())));
 assert.equal(confirmed.v,11);
 await page.evaluate(v=>{deserialize(v);renderLevel()},confirmed);
 assert.equal(await page.evaluate(()=>featIsConfirmed("法師",4)),true);
 assert.equal(await page.evaluate(()=>featAbilityMap().cha),0);
 // Four life-classified epic boons are also covered without altering global source mechanics.
 await page.evaluate(()=>{S.level=19;S.classLevels={"法師":19};S.asi={};S.featConfirmed={};S.boon="";S.boonAb="";S.boonConfirmed=false;S.houseBoonLifeNoAsi=false;go(12);refTab="gfeat";gfeatRefFilter.edition="house";gfeatRefFilter.abilities.clear();renderRef()});
 await page.locator('[data-gfeat-id="boon-of-skill"] [data-feat-import]').click();
 assert.equal(await page.evaluate(()=>isHouseLifeBoonChoice5R()),true);
 await page.evaluate(()=>{S.boonAb="str";update()});
 assert.equal(await page.evaluate(()=>boonAbilityMap().str),0);
 const savedBoon=await page.evaluate(()=>JSON.parse(JSON.stringify(serialize())));
 assert.equal(savedBoon.houseBoonLifeNoAsi,true);
 assert.equal(savedBoon.v,11);
 if(width===1440){
  const boonPdf=await readFeatPdf(page);
  assert(boonPdf.includes("【19級史詩恩賜】"),"2024 epic boon must be exported to PDF");
  assert(boonPdf.includes("房規生活專長"),"PDF must label adopted house boon effect");
  assert(!boonPdf.includes("屬性值提升："),"PDF house boon must not include original +1");
 }
 const boonRules=await page.evaluate(()=>playStatusSelectedFeats().find(x=>x.name===S.boon)?.full||"");
 assert(!boonRules.includes("屬性值提升："),"house boon rule text must remove the original ability score benefit");
 await page.evaluate(v=>{deserialize(v);renderLevel()},savedBoon);
 assert.equal(await page.evaluate(()=>isHouseLifeBoonChoice5R()),true);
 assert.equal(await page.evaluate(()=>boonAbilityMap().str),0);
 await page.evaluate(()=>{go(12);refTab="gfeat";gfeatRefFilter.edition="official";renderRef()});
 await page.locator('[data-gfeat-id="boon-of-skill"] [data-feat-import]').click();
 assert.equal(await page.evaluate(()=>isHouseLifeBoonChoice5R()),false);
 assert.equal(await page.evaluate(()=>boonAbilityMap().str),1);
 assert.equal(await page.evaluate(()=>serialize().v),10,"official epic boon retains v10 save compatibility");
 // Actual 2024 House profile, not the optional reference edition. Start at the ruleset selector.
 await page.evaluate(()=>{resetState();chooseHouseRules5R();S.cls=CLASSES.find(x=>x.n==="邪術師");S.classConfirmed=true;S.level=4;S.classLevels={"邪術師":4};S.base={str:10,dex:14,con:13,int:15,wis:12,cha:15};S.asi={};go(5)});
 const slot=page.locator('.asi-block[data-asilv="4"]');
 await slot.locator('[data-role="t"]').selectOption("feat");
 await slot.locator('[data-role="feat"]').selectOption(await page.evaluate(()=>GFEATS.find(x=>x.id==="keen-mind").n));
 assert.doesNotMatch(await slot.innerText(),/智力\s*\+1|已計入最終屬性|屬性上限 20/);
 await slot.locator('[data-role="featUpgrade"]').selectOption("奧秘");
 await slot.locator('[data-confirm-feat]').click();
 const direct=await page.evaluate(()=>({profile:houseP0Enabled(),bonus:featAbilityMap().int,score:finalScore("int"),later:featPrerequisiteScore2024("int",8),skill:allSkills().has("奧秘"),confirmed:featIsConfirmed("邪術師",4),v:serialize().v}));
 assert.deepEqual(direct,{profile:true,bonus:0,score:15,later:15,skill:true,confirmed:true,v:12});
 const v12=await page.evaluate(()=>serialize());
 delete v12.asi[4].houseFeatMode;
 await page.evaluate(o=>{if(!deserialize(o).ok)throw Error("legacy house role did not open");go(5)},v12);
 assert.equal(await page.evaluate(()=>featAbilityMap().int),0,"legacy house role remains correction-safe without import marker");
 assert.equal(await page.evaluate(()=>featIsConfirmed("邪術師",4)),true,"existing lock and skill survive legacy load");
 await page.evaluate(()=>{S.asi={};S.featConfirmed={};renderLevel()});
 await slot.locator('[data-role="t"]').selectOption("feat");
 await slot.locator('[data-role="feat"]').selectOption(await page.evaluate(()=>GFEATS.find(x=>x.id==="telepathic").n));
 await slot.locator('[data-role="featAb"]').selectOption("wis");
 assert.match(await slot.innerText(),/施法屬性/);
 assert.doesNotMatch(await slot.innerText(),/[智力感知魅力]\s*\+1/);
 const effects=await page.evaluate(()=>{
  const f=GFEATS.find(x=>x.id==="telepathic");
  const life=GFEATS_2024.filter(x=>featPurpose5R(x.id)==="life"),boons=BOONS.filter(x=>featPurpose5R(x.id)==="life");
  return {effect:featGrantedSpells().find(x=>x.n==="偵測思想")?.note,
   full:houseLifeFeatRuleText5R(featRuleText(f.n)),bonus:featAbilityMap().wis,choices:life.filter(f=>featNeedsAbilityChoice2024(f,{t:"feat",feat:f.n})).map(x=>x.id).sort(),
   unexpected:life.filter(f=>{const e=houseLifeFeatEffectText5R(f.d);return (/^[^；;]{1,35}\+1(?:[；;]|\()/).test(e)&&!e.startsWith("速度+10")}).map(x=>x.id),
   boonUnexpected:boons.filter(f=>/屬性\+1/.test(houseLifeFeatEffectText5R(f.d))).map(x=>x.id)};
 });
 assert.equal(effects.effect,"施法屬性：感知");assert.match(effects.full,/本專長選定的屬性/);
 assert.doesNotMatch(effects.full,/(?:本|此)專長提升的?屬性|屬性值提升：/);
 assert.equal(effects.bonus,0);assert.deepEqual(effects.unexpected,[]);assert.deepEqual(effects.boonUnexpected,[]);
 // Existing expanded Faerûn choices retain their effect in House without raising a score.
 const expanded=await page.evaluate(()=>{
  S.level=19;S.classLevels={"邪術師":19};S.asi={4:{t:"feat",feat:"結社魔法",featAb:"wis"}};
  S.boon="溝通恩惠";S.boonAb="cha";
  const current=()=>({general:featAbilityMap().wis,boon:boonAbilityMap().cha,
   card:playStatusSelectedFeats().filter(x=>["結社魔法","溝通恩惠"].includes(x.name)).map(x=>x.full),
   picks:S.asi[4]?.featAb,lang:languageSummary().text});
  return current();
 });
 assert.equal(expanded.general,0,"House Enclave Magic must not raise Wisdom");
 assert.equal(expanded.boon,0,"House Boon of Communication must not raise Charisma");
 assert.equal(expanded.picks,"wis");
 assert.equal(expanded.card.length,2);
 assert(expanded.card.every(x=>!x.includes("+1")&&x.includes("不提供屬性加值")));
 assert.match(expanded.lang,/理解任何語言/);
 assert.deepEqual(effects.choices,["frhof-2025/enclave-magic","inspiring-leader","poisoner","ritual-caster","shadow-touched","telepathic"]); // + Faerun life general with casting-ability choice
 await page.evaluate(()=>{S.boon="";S.boonAb="";S.asi={};});
 await page.evaluate(()=>{S.level=19;S.classLevels={"邪術師":19};renderLevel()});
 await page.locator("#boonInput").selectOption(await page.evaluate(()=>BOONS.find(x=>x.id==="boon-of-skill").n));
 assert.equal(await page.locator("#boonAbSel").count(),0);
 assert.equal(await page.locator("#boonSkillSel").count(),1);
 assert.equal(await page.evaluate(()=>boonAbilityMap().str),0,"direct house life boon cannot add ability scores");
 // Doki DM rulings from #230: permanent scoped choice and corrected swim bonus.
 const artisanOptions=['treasure-perception','treasure-investigation','value-history'];
 for(const key of artisanOptions){
  await page.evaluate(()=>{
   for(const id of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(id)?.classList.remove('open');
   resetState();chooseHouseRules5R();S.cls=CLASSES.find(x=>x.n==='戰士');S.classConfirmed=true;S.level=8;S.classLevels={'戰士':8};S.method='array';S.bg=BACKGROUNDS.find(x=>x.n==='士兵');S.sp=SPECIES_2024.find(x=>x.n==='人類');S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};
   S.base={str:16,dex:14,con:13,int:12,wis:12,cha:10};S.asi={4:{t:'feat',feat:'廢墟鑑賞家'},6:{t:'feat',feat:'水行者'}};S.featConfirmed={'戰士|4':'廢墟鑑賞家'};go(5);
  });
  const slot=page.locator('.asi-block[data-asilv="4"]').first(),picker=slot.locator('[data-role="featArtisanScope"]'),confirm=slot.locator('[data-confirm-feat]');
  assert.equal(await picker.count(),1,'the accepted Doki feat has a fixed-choice selector');
  assert(await picker.isEnabled(),'old missing choice must be completable');
  assert.equal(await picker.locator('option').count(),4);
  assert.equal(await page.evaluate(()=>featExtraReady2024(S.asi[4])),false);
  await confirm.click();assert.equal(await page.evaluate(()=>featIsConfirmed('戰士',4)),false);
  const before=await page.evaluate(()=>[...allSkills()].sort());
  await picker.selectOption(key);
  assert.equal(await page.evaluate(()=>featExtraReady2024(S.asi[4])),true);assert.equal(await page.evaluate(()=>featIsConfirmed('戰士',4)),false);
  await confirm.click();
  assert(await picker.isDisabled(),'acquisition choice must be locked by confirmation');
  const read=await page.evaluate(()=>{
   const v=serialize(); const restored=deserialize(JSON.parse(JSON.stringify(v)));go(5);
   const rows=playStatusSelectedFeats(),a=rows.find(x=>x.name==='廢墟鑑賞家'),w=rows.find(x=>x.name==='水行者');
   return {ok:restored.ok,scope:S.asi[4]?.featArtisanScope,conf:featIsConfirmed('戰士',4),label:artisanScopeChoice5R(S.asi[4]).label,skills:[...allSkills()].sort(),a,w};
  });
  assert.equal(read.ok,true);assert.equal(read.scope,key);assert.equal(read.conf,true);assert.deepEqual(read.skills,before);assert.match(read.a.full,/固定選擇一項/);assert.match(read.a.full,/等級一半（向上取整）/);assert.ok(read.a.choices.includes(read.label));assert.match(read.w.choices,/游泳速度 \+10 呎/);assert.doesNotMatch(read.w.choices,/\+20 呎/);
  assert(await picker.isDisabled(),'readback retains lock');
  const isolation=await page.evaluate(()=>{const v=S.asi[4],xp=expansionFeatOf(v.feat);S.houseP0=null;const official={options:artisanScopeOptions5R(v).length,allowed:window.FeatExpansion2024.modeAllowed(xp,{ruleset:'2024',house:false})};S.ruleset='2014';return {official,legacy:artisanScopeOptions5R(v).length}});
  assert.deepEqual(isolation,{official:{options:0,allowed:false},legacy:0});
  console.log('PASS fixed Doki choice',width,key);
 }
 // Reviewed Riot Control narrowed ASI: old locked choices are retained in
 // the imported data but confer no invalid bonus or automatic confirmation.
 const oldRiot=await page.evaluate(()=>{
  resetState();chooseHouseRules5R();S.cls=CLASSES.find(x=>x.n==="戰士");S.classConfirmed=true;S.level=8;S.classLevels={"戰士":8};
  S.bg=BACKGROUNDS.find(x=>x.n==="士兵");S.sp=SPECIES_2024.find(x=>x.n==="人類");S.base={str:15,dex:14,con:14,int:10,wis:12,cha:13};
  const f=GFEATS.find(x=>x.id==="third-party/doki-v9.1/riot-control");
  S.asi={4:{t:"feat",feat:f.n,featAb:"int"}};S.featConfirmed={"戰士|4":f.n};
  const raw=JSON.parse(JSON.stringify(serialize())),r=deserialize(raw);go(5);
  return {ok:r.ok,warn:r.warn,preserved:serialize().asi[4].featAb,bonus:featAbilityMap().int,threshold:featPrerequisiteScore2024("int",8),confirmed:featIsConfirmed("戰士",4),summary:featChoiceSummary2024(S.asi[4])};
 });
 assert.equal(oldRiot.ok,true);assert.equal(oldRiot.preserved,"int");assert.equal(oldRiot.bonus,0);assert.equal(oldRiot.threshold,10);assert.equal(oldRiot.confirmed,false);assert.match(oldRiot.summary,/未計入加值/);assert(oldRiot.warn.some(x=>x.includes("原選擇不符")));
 const riotSlot=page.locator('[data-asilv="4"]').first(),riotChoice=riotSlot.locator('[data-role="featAb"]');
 assert.deepEqual(await riotChoice.locator("option").evaluateAll(els=>els.map(e=>e.value)),["","str","con"]);
 assert(await riotChoice.isEnabled());await riotSlot.locator('[data-confirm-feat="4"]').click();assert.equal(await page.evaluate(()=>featIsConfirmed("戰士",4)),false);
 await riotChoice.selectOption("str");assert.equal(await page.evaluate(()=>featIsConfirmed("戰士",4)),false,"correcting an obsolete choice must not re-lock automatically");
 await riotSlot.locator('[data-confirm-feat="4"]').click();
 assert.deepEqual(await page.evaluate(()=>{const raw=JSON.parse(JSON.stringify(serialize()));const r=deserialize(raw);return {ok:r.ok,choice:S.asi[4].featAb,bonus:featAbilityMap().str,int:featAbilityMap().int,confirmed:featIsConfirmed("戰士",4)};}),{ok:true,choice:"str",bonus:1,int:0,confirmed:true});
 assert.deepEqual(errors,[],"no browser JS errors");
 assert((await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=2,"no mobile horizontal overflow");
 console.log("PASS",width,"life no ASI / official ASI unchanged / combat ASI / boon no ASI / multiselect / 104 third-party blocked / roundtrip");
 await page.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
