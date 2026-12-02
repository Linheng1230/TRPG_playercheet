const assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const base=process.env.QA_URL||pathToFileURL(path.resolve(__dirname,"../index.html")).href;
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 try{
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  await page.goto(base,{waitUntil:"networkidle"});if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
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
  assert.equal(await pane.locator("input[type=file]").count(),0);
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
  assert(await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).isEnabled());
  assert((await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))<=3,"overflow");
  if(process.env.QA_SCREENSHOT_DIR)await pane.screenshot({path:path.join(process.env.QA_SCREENSHOT_DIR,"starting-resources-"+width+".png")});
  await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).click();
  const snap=await page.evaluate(()=>serialize());
  assert.equal(snap.gear.gold.gp,682);assert.equal(snap.gear.magicItems.find(x=>x.id===staff).qty,1);assert.equal(snap.gear.magicItems.find(x=>x.id===common).qty,1);
  assert.deepEqual(snap.gear.magicAttuned,[]);assert.equal(snap.gear.startingResources2024.records[1].verification,"not-official-table");
  assert.equal(await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).count(),0);
  await page.locator("[data-startgear-final]").click();await page.locator("#nextGear").click();
  assert.equal(await page.locator("#finalSheet .pr-magic-owned").count(),2);
  await page.evaluate(()=>{saveCurrent(true)});await page.reload({waitUntil:"networkidle"});
  if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
  // read saved snapshot and load the actual existing serializer path
  await page.evaluate(id=>{loadChar(id);go(14)},snap.id);
  assert.equal(await page.evaluate(()=>S.gear.gold.gp),682);
  await page.locator("[data-startgear-reopen]").click();
  assert.equal(await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).count(),0);
  assert.equal(await page.evaluate(()=>S.gear.magicItems.find(x=>x.id==="staff-of-the-python|xdmg").qty),1);
  assert.deepEqual(errors,[]);
  console.log("PASS",width,"gold +625; canonical staff/common; actual gear buttons; DM choice/custom pool, no external table links; final sheet; persisted reload; no second grant; no overflow");
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
