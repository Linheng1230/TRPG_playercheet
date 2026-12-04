const assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const base=process.env.QA_URL||pathToFileURL(path.resolve(__dirname,"../index.html")).href;
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 try{
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  await page.goto(base,{waitUntil:"networkidle"});if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();
  if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
  await page.evaluate(()=>{
   resetAll();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="遊俠");S.bg=BACKGROUNDS.find(x=>x.n==="隱士");S.sp=SPECIES.find(x=>x.n==="矮人");S.classConfirmed=true;S.bgConfirmed=true;S.spConfirmed=true;
   S.base={str:10,dex:15,con:14,int:10,wis:15,cha:8};S.level=5;S.gear={armor:"",unarmored:"auto",shield:false,weapons:[],magicItems:[],magicAttuned:[],miscAC:0,miscLabel:"",items:"",gold:{pp:0,gp:0,sp:0,cp:0},purchases:{}};renderFinal();go(14);
  });
  await page.locator('[data-classgear="A"]').click();await page.locator('[data-bggear="B"]').click();
  const pane=page.locator("[data-starting-resources-2024]");assert.equal(await pane.count(),1);
  assert.equal(await page.evaluate(()=>S.gear.gold.gp),57);
  const g=pane.locator("input[type=number]").first();await g.fill("5");await g.press("Tab");
  const common=await page.evaluate(()=>ZIZI_5R_MAGIC_ITEMS.find(x=>x.rarity==="common").id);
  const staff="staff-of-the-python|xdmg",slots=pane.locator(".sr5-slot"),c=slots.nth(0),u=slots.nth(1);
  for(const slot of [c,u]){
   assert.deepEqual(await slot.locator("select").first().locator("option").evaluateAll(es=>es.map(e=>e.value)),["choose","custom"]);
   assert.equal(await slot.locator("select").first().inputValue(),"choose");
   assert.equal(await slot.locator("a,input[type=number]").count(),0);
  }
  assert.equal(await pane.locator("input[type=file]").count(),1);
  assert.equal(await pane.locator("a").count(),0);
  // Synthetic fixture only: incomplete tables must not enable the local mode.
  await pane.locator("summary").click();
  const importTable=async rows=>{
   await pane.locator("input[type=file]").setInputFiles({name:"qa-local-table.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({tables:{"arcana:uncommon":rows}}))});
  };
  await importTable([{min:1,max:99,id:staff}]);
  await page.waitForTimeout(150);
  assert.deepEqual(await u.locator("select").first().locator("option").evaluateAll(es=>es.map(e=>e.value)),["choose","custom"]);
  const other=await page.evaluate(staff=>ZIZI_5R_MAGIC_ITEMS.find(x=>x.rarity==="uncommon"&&x.id!==staff).id,staff);
  await importTable([{min:1,max:50,id:staff},{min:51,max:100,ids:[staff,other]}]);
  await u.locator("select").first().locator('option[value="official"]').waitFor({state:"attached"});
  assert.deepEqual(await c.locator("select").first().locator("option").evaluateAll(es=>es.map(e=>e.value)),["choose","custom"]);
  assert.equal(await u.locator("select").first().inputValue(),"choose");
  await u.locator("select").first().selectOption("official");
  assert.equal(await u.locator("select").nth(1).inputValue(),"arcana");
  assert.equal(await u.locator("select").nth(1).locator("option").count(),1);
  assert.equal(await u.locator("a").count(),0);
  const d100=u.locator("input[type=number]");
  await d100.fill("1");await d100.press("Tab");
  assert.equal(await u.locator("select").last().inputValue(),staff);
  await d100.fill("100");await d100.press("Tab");
  assert.equal(await u.locator("select").last().inputValue(),"");
  assert.deepEqual((await u.locator("select").last().locator("option").evaluateAll(es=>es.map(e=>e.value).filter(Boolean))).sort(),[staff,other].sort());
  await u.locator("select").last().selectOption(staff);
  await u.locator("select").first().selectOption("choose");

  await c.locator("select").first().selectOption("custom");
  await c.locator("button").click();
  const drawn=await c.locator("select").last().inputValue();
  assert(await page.evaluate(id=>ZIZI_5R_MAGIC_ITEMS.some(x=>x.id===id&&x.rarity==="common"),drawn));
  await c.locator("select").first().selectOption("choose");
  await c.locator("select").last().selectOption(common);
  await u.locator("select").last().selectOption(staff);
  // Pre-existing unclaimed official draft is migrated without losing selected item or gold.
  await page.evaluate(()=>{const d=S.gear.startingResourcesDraft2024;d.slots[1]={...d.slots[1],mode:"official",theme:"relics",d100:88};go(14)});
  assert.equal(await u.locator("select").first().inputValue(),"choose");
  assert.equal(await u.locator("select").last().inputValue(),staff);
  assert.equal(await page.evaluate(()=>S.gear.startingResourcesDraft2024.slots[1].d100),null);
  // Actual local-table grant preserves selected variant and provenance.
  await u.locator("select").first().selectOption("official");
  await u.locator("input[type=number]").fill("100");await u.locator("input[type=number]").press("Tab");
  await u.locator("select").last().selectOption(staff);
  assert(await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).isEnabled());
  assert((await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))<=3,"overflow");
  if(process.env.QA_SCREENSHOT_DIR)await pane.screenshot({path:path.join(process.env.QA_SCREENSHOT_DIR,"starting-resources-"+width+".png")});
  await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).click();
  const snap=await page.evaluate(()=>serialize());
  assert.equal(snap.gear.gold.gp,682);assert.equal(snap.gear.magicItems.find(x=>x.id===staff).qty,1);assert.equal(snap.gear.magicItems.find(x=>x.id===common).qty,1);
  assert.deepEqual(snap.gear.magicAttuned,[]);assert.deepEqual(snap.gear.startingResources2024.records[1],{mode:"official",theme:"arcana",themeRoll:null,d100:100,verification:"local-table"});
  assert.equal(await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).count(),0);
  await page.locator("[data-startgear-final]").click();await page.locator("#nextGear").click();
  assert.equal(await page.locator("#finalSheet .pr-magic-owned").count(),2);
  await page.evaluate(()=>{saveCurrent(true)});await page.reload({waitUntil:"networkidle"});
  if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
  // read saved snapshot and load the actual existing serializer path
  await page.evaluate(id=>{loadChar(id);go(14)},snap.id);
  assert.equal(await page.evaluate(()=>S.gear.gold.gp),682);
  assert.deepEqual(await page.evaluate(()=>S.gear.startingResources2024),snap.gear.startingResources2024);
  await page.locator("[data-startgear-reopen]").click();
  assert.equal(await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).count(),0);
  assert.equal(await page.evaluate(()=>S.gear.magicItems.find(x=>x.id==="staff-of-the-python|xdmg").qty),1);
  assert.deepEqual(errors,[]);
  console.log("PASS",width,"gold +625; canonical staff/common; actual gear buttons; local table unique/multi variant, fail-closed missing table, exact local receipt, DM/custom choice, no external links; final sheet; persisted reload; no second grant; no overflow");
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
