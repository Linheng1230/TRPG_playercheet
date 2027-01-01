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
  // Actual random draw followed by the ordinary Finish control: no silent skip or loss on reload.
  const officialDraft=async()=>{
   await page.evaluate(()=>{resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="遊俠");S.bg=BACKGROUNDS.find(x=>x.n==="隱士");S.sp=SPECIES.find(x=>x.n==="矮人");S.classConfirmed=true;S.bgConfirmed=true;S.spConfirmed=true;S.base={str:10,dex:15,con:14,int:10,wis:15,cha:8};S.level=3;S.classLevels={"遊俠":3};document.getElementById("fName").value="QA 隨機資源";go(14);if(!saveCurrent(true))throw Error("fixture save");});
   await page.locator('[data-classgear="A"]').click();await page.locator('[data-bggear="B"]').click();
   const slot=pane.locator(".sr5-slot");assert.equal(await slot.count(),1);
   await slot.locator("select").first().selectOption("custom");
   await slot.getByRole("button",{name:"隨機抽選此稀有度"}).click();const drawn=await slot.locator("select").last().inputValue();assert(drawn);return drawn;
  };
  const reward=await officialDraft();
  const rewardId=await page.evaluate(()=>S.id);
  // Editing within the same starting-resource bracket cannot discard an actual random draw.
  await page.evaluate(()=>{S.level=4;S.classLevels={[S.cls.n]:4};go(14)});
  assert.equal(await pane.locator(".sr5-slot select").last().inputValue(),reward,"same-budget level edit retains draw");
  await page.evaluate(()=>{S.level=3;S.classLevels={[S.cls.n]:3};go(14)});
  assert.equal(await pane.locator(".sr5-slot select").last().inputValue(),reward,"same-budget downgrade retains draw");
  await page.evaluate(()=>{if(!rollbackStartingGear24("class"))throw Error("class rollback");S.cls=CLASSES.find(x=>x.n==="野蠻人");S.classLevels={[S.cls.n]:3};go(14)});
  await page.locator('[data-classgear="A"]').click();
  assert.equal(await pane.locator(".sr5-slot select").last().inputValue(),reward,"same-budget class edit retains draw");
  await page.evaluate(()=>{if(!rollbackStartingGear24("class"))throw Error("class rollback");S.cls=CLASSES.find(x=>x.n==="遊俠");S.classLevels={[S.cls.n]:3};go(14)});
  await page.locator('[data-classgear="A"]').click();
  assert.equal(await pane.locator(".sr5-slot select").last().inputValue(),reward);
  await page.evaluate(()=>{S.level=1;S.classLevels={[S.cls.n]:1};go(14)});
  assert.equal(await pane.getByRole("button",{name:"重新確認額外資源預算",exact:true}).count(),1,"Lv1 pending draft must have visible recovery action");
  assert.equal(await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).count(),0);
  assert.deepEqual(await page.evaluate(()=>({draft:S.gear.startingResourcesDraft2024.slots[0].id,receipt:S.gear.startingResources2024||null})),{draft:reward,receipt:null});
  await page.evaluate(()=>{S.level=5;S.classLevels={[S.cls.n]:5};go(14)});
  assert.equal(await pane.getByRole("button",{name:"重新確認額外資源預算",exact:true}).count(),1,"changed tier must show explicit reset, not silently erase");
  assert.equal(await page.evaluate(()=>S.gear.startingResourcesDraft2024.slots[0].id),reward);
  await page.evaluate(()=>{S.level=3;S.classLevels={[S.cls.n]:3};go(14)});
  assert.equal(await pane.locator(".sr5-slot select").last().inputValue(),reward,"return to original budget restores draft");

  await page.locator("[data-startgear-final]").click();
  assert.deepEqual(await page.evaluate(()=>({final:isStartingGear24Final(),draft:S.gear.startingResourcesDraft2024.slots[0].id,receipt:S.gear.startingResources2024||null})),{final:false,draft:reward,receipt:null});
  await page.reload({waitUntil:"networkidle"});if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
  await page.evaluate(id=>{loadChar(id);go(14)},rewardId);
  assert.equal(await pane.locator(".sr5-slot select").last().inputValue(),reward);
  await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).click();
  await page.locator("[data-startgear-final]").click();
  assert.equal(await page.evaluate(id=>S.gear.magicItems.find(x=>x.id===id)?.qty,reward),1);
  await page.locator("#stepNav .nav-primary").getByRole("button",{name:"角色卡",exact:true}).click();
  assert(await page.locator("#finalSheet .pr-magic-owned").count()>=1);
  await page.reload({waitUntil:"networkidle"});if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
  await page.evaluate(id=>{loadChar(id);go(14)},rewardId);
  assert.equal(await page.evaluate(id=>S.gear.magicItems.find(x=>x.id===id)?.qty,reward),1);
  assert.deepEqual(await page.evaluate(()=>S.gear.startingResources2024.ids),[reward]);
  // Explicitly declining is possible only with a deliberate confirmation.
  const discarded=await officialDraft();
  const skip=pane.getByRole("button",{name:"放棄本次已抽選資源",exact:true});
  assert(await skip.isVisible());
  page.removeAllListeners("dialog");page.once("dialog",d=>d.dismiss());
  await skip.click();assert.equal(await pane.locator(".sr5-slot select").last().inputValue(),discarded);
  page.on("dialog",d=>d.accept());
  await skip.click();
  assert.deepEqual(await page.evaluate(id=>({skipped:S.gear.startingResources2024?.skipped===true,draft:!!S.gear.startingResourcesDraft2024,qty:S.gear.magicItems.find(x=>x.id===id)?.qty||0}),discarded),{skipped:true,draft:false,qty:0});
  await page.locator("[data-startgear-final]").click();assert(await page.evaluate(()=>isStartingGear24Final()));
  console.log("PASS PENDING_RANDOM_STARTING_GIFT",width,"draw retained, claim once, final + reload, explicit cancel / skip");
  const mismatchReward=await officialDraft();
  await page.evaluate(()=>{S.level=5;S.classLevels={[S.cls.n]:5};go(14)});
  const rebase=pane.getByRole("button",{name:"重新確認額外資源預算",exact:true});assert(await rebase.isVisible());
  page.removeAllListeners("dialog");page.once("dialog",d=>d.dismiss());await rebase.click();
  assert.equal(await page.evaluate(()=>S.gear.startingResourcesDraft2024.slots[0].id),mismatchReward);
  page.on("dialog",d=>d.accept());await rebase.click();
  assert.equal(await pane.locator(".sr5-slot").count(),2);
  assert.deepEqual(await page.evaluate(()=>({level:S.gear.startingResourcesDraft2024.level,ids:S.gear.startingResourcesDraft2024.slots.map(x=>x.id),receipt:S.gear.startingResources2024||null})),{level:5,ids:["",""],receipt:null});
  const lv1Reward=await officialDraft();await page.evaluate(()=>{S.level=1;S.classLevels={[S.cls.n]:1};go(14)});
  assert(await rebase.isVisible());await rebase.click();assert.equal(await pane.count(),0);
  await page.locator("[data-startgear-final]").click();assert(await page.evaluate(()=>isStartingGear24Final()));
  assert.deepEqual(await page.evaluate(id=>({qty:S.gear.magicItems.find(x=>x.id===id)?.qty||0,skipped:S.gear.startingResources2024?.skipped}),lv1Reward),{qty:0,skipped:true});
  console.log("PASS RESOURCE_BUDGET_EDIT",width,"same tier/class kept exact draw; tier mismatch cancel/rebase; Lv1 no invisible blocker or grant");
  if(width===390){
   const blockSave=()=>page.evaluate(()=>{window.qaSavedStorageSet=Storage.prototype.setItem;window.qaBlockedKey=SK.char(S.id);Storage.prototype.setItem=function(k,v){if(k===window.qaBlockedKey)throw new DOMException("QA quota","QuotaExceededError");return window.qaSavedStorageSet.call(this,k,v)}});
   const unblockSave=()=>page.evaluate(()=>{Storage.prototype.setItem=window.qaSavedStorageSet});
   const checkFailure=async id=>{
    const actual=await page.evaluate(id=>({toast:document.getElementById("toast").textContent,receipt:S.gear.startingResources2024||null,draft:S.gear.startingResourcesDraft2024?.slots[0]?.id||null,qty:S.gear.magicItems.find(x=>x.id===id)?.qty||0,persisted:JSON.parse(localStorage.getItem(SK.char(S.id))).gear.startingResourcesDraft2024.slots[0].id}),id);
    assert.match(actual.toast,/保存|儲存|備份/);assert(!actual.receipt);assert.equal(actual.draft,id);assert.equal(actual.qty,0);assert.equal(actual.persisted,id);
   };
   const claimId=await officialDraft();await blockSave();
   await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).click();await checkFailure(claimId);await unblockSave();
   await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).click();
   assert.deepEqual(await page.evaluate(id=>({qty:S.gear.magicItems.find(x=>x.id===id)?.qty,stored:JSON.parse(localStorage.getItem(SK.char(S.id))).gear.startingResources2024?.ids}),claimId),{qty:1,stored:[claimId]});
   const skipId=await officialDraft();await blockSave();
   await pane.getByRole("button",{name:"放棄本次已抽選資源",exact:true}).click();await checkFailure(skipId);await unblockSave();
   await pane.getByRole("button",{name:"放棄本次已抽選資源",exact:true}).click();assert(await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).gear.startingResources2024?.skipped===true));
   const resetId=await officialDraft();await page.evaluate(()=>{S.level=5;S.classLevels={[S.cls.n]:5};go(14)});await blockSave();
   await rebase.click();await checkFailure(resetId);await unblockSave();await rebase.click();
   assert.deepEqual(await page.evaluate(()=>({ids:JSON.parse(localStorage.getItem(SK.char(S.id))).gear.startingResourcesDraft2024.slots.map(x=>x.id),receipt:S.gear.startingResources2024||null})),{ids:["",""],receipt:null});
   console.log("PASS QUOTA_ROLLBACK_RETRY",width,"grant, skip, rebase remain uncommitted on actual storage failure; exact retry persists");
  }
  // Fresh house-mode synthetic creation fixture; use real controls for opt-in,
  // equipment choices, one-time roll, grant, final confirmation and reload.
  await page.evaluate(()=>{
   resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="遊俠");S.bg=BACKGROUNDS.find(x=>x.n==="隱士");S.sp=SPECIES.find(x=>x.n==="矮人");
   S.classConfirmed=true;S.bgConfirmed=true;S.spConfirmed=true;S.classLevels={"遊俠":1};renderMethod();go(2);
  });
  await page.locator("#enableHouseP0").click();
  assert.equal(await page.evaluate(()=>houseP0Enabled()),true);
  await page.evaluate(()=>{
   S.base={str:10,dex:15,con:14,int:10,wis:15,cha:8};S.level=3;go(14);
  });
  await page.locator('[data-classgear="A"]').click();await page.locator('[data-bggear="B"]').click();
  assert.equal(await page.evaluate(()=>S.gear.gold.gp),57);
  assert.match(await pane.innerText(),/房規創角.*額外金幣/);
  assert.equal(await pane.locator(".sr5-slot").count(),1);
  assert.equal(await pane.getByRole("button",{name:"放棄本次已抽選資源",exact:true}).count(),0);
  await page.locator("[data-startgear-final]").click();
  assert.equal(await page.evaluate(()=>isStartingGear24Final()),false,"must not silently skip house grant");
  assert(await page.locator("#nextGear").isDisabled());
  await page.evaluate(()=>{window.crypto.getRandomValues=buf=>{buf.fill(4);return buf}});
  await pane.getByRole("button",{name:"擲 D10（一次）",exact:true}).click();
  assert.equal(await page.evaluate(()=>S.gear.startingResourcesDraft2024.d10),5);
  assert.equal(await pane.getByRole("button",{name:"擲 D10（一次）",exact:true}).count(),0);
  assert.match(await pane.innerText(),/50＋1d10×10 GP = 100 GP/);
  assert.equal(await pane.getByRole("button",{name:"放棄本次已抽選資源",exact:true}).count(),0);
  // A changed draft tier must not provide another random draw.
  await page.evaluate(()=>{S.level=4;go(14);S.level=3;go(14)});
  assert.equal(await page.evaluate(()=>S.gear.startingResourcesDraft2024.d10),5);
  await page.evaluate(()=>{S.level=5;go(14)});assert(await pane.getByRole("button",{name:"重新確認額外資源預算",exact:true}).isVisible());
  await pane.getByRole("button",{name:"重新確認額外資源預算",exact:true}).click();
  assert.equal(await page.evaluate(()=>S.gear.startingResourcesDraft2024.d10),5);assert.equal(await pane.locator(".sr5-slot").count(),2);
  await page.evaluate(()=>{S.level=3;go(14)});await pane.getByRole("button",{name:"重新確認額外資源預算",exact:true}).click();
  assert.equal(await page.evaluate(()=>S.gear.startingResourcesDraft2024.d10),5);
  const draftId=await page.evaluate(()=>{saveCurrent(true);return S.id});
  await page.reload({waitUntil:"networkidle"});
  if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
  await page.evaluate(id=>{loadChar(id);go(14)},draftId);
  assert.equal(await page.evaluate(()=>S.gear.startingResourcesDraft2024.d10),5);
  assert.equal(await pane.getByRole("button",{name:"擲 D10（一次）",exact:true}).count(),0);
  const houseCommon=await page.evaluate(()=>ZIZI_5R_MAGIC_ITEMS.find(x=>x.rarity==="common"&&x.id!==StartingResources5R.potionId).id);
  await pane.locator(".sr5-slot select").last().selectOption(houseCommon);
  await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).click();
  const houseSnap=await page.evaluate(()=>serialize());
  assert.equal(houseSnap.v,12);
  assert.equal(houseSnap.gear.gold.gp,157);
  assert.equal(houseSnap.gear.magicItems.find(x=>x.id===houseCommon).qty,1);
  assert.equal(houseSnap.gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg").qty,1);
  assert.deepEqual(houseSnap.gear.magicAttuned,[]);
  assert.equal(houseSnap.gear.startingResources2024.giftPotionId,"potion-of-healing|xdmg");
  assert.equal(houseSnap.gear.startingResources2024.gp,100);
  await page.locator("[data-startgear-final]").click();
  assert(await page.locator("#nextGear").isEnabled());
  await page.evaluate(()=>saveCurrent(true));
  await page.reload({waitUntil:"networkidle"});
  if(await page.locator("#closeRuleset").isVisible())await page.locator("#closeRuleset").click();
  await page.evaluate(id=>{loadChar(id);go(14)},houseSnap.id);
  assert.equal(await page.evaluate(()=>S.gear.gold.gp),157);
  assert.deepEqual(await page.evaluate(()=>S.gear.startingResources2024),houseSnap.gear.startingResources2024);
  await page.locator("[data-startgear-reopen]").click();
  await page.evaluate(()=>{S.level=5;go(14)});
  assert.equal(await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).count(),0);
  assert.equal(await page.evaluate(()=>S.gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg").qty),1);
  assert.equal(await page.evaluate(()=>S.gear.gold.gp),157);
  assert.deepEqual(errors,[]);
  assert((await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))<=3,"house resource overflow");
  console.log("PASS HOUSE",width,"Lv3 +100 GP (D10=5); one common + gift potion; no reroll, finalized receipt, actual reload and level-up no regrant");
  if(width===390){
   await page.evaluate(()=>{
    resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="遊俠");S.bg=BACKGROUNDS.find(x=>x.n==="隱士");S.sp=SPECIES.find(x=>x.n==="矮人");
    S.classConfirmed=true;S.bgConfirmed=true;S.spConfirmed=true;S.classLevels={"遊俠":1};renderMethod();go(2);
   });
   await page.locator("#enableHouseP0").click();
   await page.evaluate(()=>{S.base={str:10,dex:15,con:14,int:10,wis:15,cha:8};go(14)});
   await page.locator('[data-classgear="A"]').click();await page.locator('[data-bggear="B"]').click();
   assert.equal(await pane.locator(".sr5-slot").count(),0);
   assert.match(await pane.innerText(),/額外金幣：無/);
   await pane.getByRole("button",{name:"DM 已同意，確認領取額外資源"}).click();
   assert.equal(await page.evaluate(()=>S.gear.gold.gp),57);
   assert.deepEqual(await page.evaluate(()=>S.gear.magicItems),[{id:"potion-of-healing|xdmg",qty:1}]);
   await page.locator("[data-startgear-final]").click();
   assert(await page.locator("#nextGear").isEnabled());
   assert.deepEqual(errors,[]);
   console.log("PASS HOUSE Lv1 actual gift potion, no extra gold or item slot");
  }
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
