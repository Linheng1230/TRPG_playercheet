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
const browser=await chromium.launch({headless:true,channel:process.env.QA_CHROME_CHANNEL||undefined});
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
 assert.equal(await page.locator('tr[data-house-feat-id]').count(),130);
 assert.equal(await page.locator('[data-house-thirdparty] [data-feat-import]').count(),0,"unapproved source not selectable");
 assert.equal(await page.locator('tr[data-gfeat-id] [data-feat-import]').count(),42,"official feats importable inside house");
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
 assert.equal(await page.locator('tr[data-gfeat-id]').count(),65);
 // Actual house-side import and effect calculation.
 const baseline=await page.evaluate(()=>finalScore("int"));
 await page.locator('[data-gfeat-id="observant"] [data-feat-import]').click();
 assert.equal(await page.evaluate(()=>S.step),5);
 assert.equal(await page.evaluate(()=>S.asi[4]?.houseFeatMode), "house-2024-life-no-ability-increase");
 assert.equal(await page.locator('[data-house-life-no-asi="1"]').count(),1);
 await page.locator('[data-asilv="4"] select[data-role="featAb"]').selectOption("int");
 const house=await page.evaluate(()=>({
  delta:finalScore("int")-15,map:featAbilityMap().int,variant:isHouseLifeFeatChoice5R(S.asi[4]),
  stored:serialize().asi[4].houseFeatMode,
  choice:S.asi[4].featAb
 }));
 assert.deepEqual(house,{delta:0,map:0,variant:true,stored:"house-2024-life-no-ability-increase",choice:"int"});
 assert.equal(await page.evaluate(()=>serialize().v),11,"house life saves must prevent old v10 clients from silently adding +1");
 if(width===1440){
  await page.evaluate(()=>{S.sp=SPECIES_2024.find(x=>x.n==="人類");S.bg=BACKGROUNDS_2024.find(x=>x.n==="賢者");update()});
  const housePdf=await readFeatPdf(page);
  assert(housePdf.includes("房規生活專長"),"PDF house feat projection must describe no ASI");
  assert(!housePdf.includes("智力或感知+1"),"PDF must not keep old +1 benefit");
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
 assert.equal(await page.evaluate(()=>featAbilityMap().int),1,"official +1 must still work");
 assert.equal(await page.evaluate(()=>finalScore("int")-15),1);
 assert.equal(await page.evaluate(()=>serialize().v),10,"untouched official selections must preserve legacy v10 file contract");
 if(width===1440){
  const officialPdf=await readFeatPdf(page);
  assert(officialPdf.includes("智力或感知+1"),"official PDF feat must preserve +1");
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
 assert.deepEqual(errors,[],"no browser JS errors");
 assert((await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=2,"no mobile horizontal overflow");
 console.log("PASS",width,"life no ASI / official ASI unchanged / combat ASI / boon no ASI / multiselect / 130 third-party blocked / roundtrip");
 await page.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
