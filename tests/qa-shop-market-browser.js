"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const URL=process.env.QA_URL||"http://127.0.0.1:18766/index.html";
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:width===1440?900:844},hasTouch:width===390,isMobile:width===390});
   page.setDefaultTimeout(15000);const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(URL,{waitUntil:"networkidle"});
   await require("./enter-expert-creator.cjs")(page);
   await page.evaluate(()=>{S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="戰士");S.level=2;S.classLevels={戰士:2};S.gear.gold={pp:0,gp:1000,sp:0,cp:0};go(10)});
   // Capped material stock must never consume money or create a fake receipt.
   const material = await page.evaluate(()=>{
    const x=shopCatalog().find(x=>x.materialKey&&x.valueCp===5000&&x.n.includes("鑽石"));
    if(!x)throw Error("missing diamond");
    S.gear.materials={[x.materialKey]:{[x.valueCp]:9999}};
    Object.assign(shopFilter,{q:"鑽石",cat:"施法材料",tier:"metropolis",showAll:true});
    renderShop();
    return {id:x.id,key:x.materialKey,cp:x.valueCp};
   });
   const materialBuy=page.locator('[data-buy="'+material.id+'"]');
   await materialBuy.waitFor({state:"visible"});
   const full=await page.evaluate(()=>JSON.stringify(S.gear));
   await materialBuy.click();
   assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),full,"full material stock cannot debit money or add receipt");
   const initialMoney=await page.evaluate(({key,cp})=>{S.gear.materials[key][cp]=9998;return moneyCp()},material);
   const beforeFailedSave=await page.evaluate(()=>JSON.stringify(S.gear));
   await page.evaluate(id=>{const old=saveCurrent;try{saveCurrent=()=>false;buyShopItem(id)}finally{saveCurrent=old}},material.id);
   assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),beforeFailedSave,"failed material save rolls back payment and inventory");
   await materialBuy.click();
   assert.deepEqual(await page.evaluate(({id,key,cp})=>[moneyCp(),S.gear.materials[key][cp],S.gear.purchases[id],S.gear.shopLedger.at(-1).cp],material),[initialMoney-material.cp,9999,1,material.cp]);
   await page.locator('[data-refund="'+material.id+'"]').click();
   assert.equal(await page.evaluate(()=>moneyCp()),initialMoney);
   const customShop=await page.evaluate(({id,key,cp})=>{
    const sh=ShopStores5R.create({town:"QA",name:"QA 材料商人",tier:"town"});
    if(!sh.ok||!ShopStores5R.setItem(sh.id,id,2,50,shopCatalog()).ok)throw Error("material shop setup");
    S.gear.materials[key][cp]=9999;
    renderShop();return sh.id;
   },material);
   const inventory=()=>page.evaluate(({id})=>ShopStores5R.selected().items[id].stock,material);
   const customBefore=await page.evaluate(()=>JSON.stringify(S.gear));
   await materialBuy.click();
   assert.equal(await inventory(),2,"full material bag cannot remove shop stock");
   assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),customBefore);
   await page.evaluate(({key,cp})=>{S.gear.materials[key][cp]=9998},material);
   const customFailed=await page.evaluate(()=>JSON.stringify(S.gear));
   await page.evaluate(id=>{const old=saveCurrent;try{saveCurrent=()=>false;buyShopItem(id)}finally{saveCurrent=old}},material.id);
   assert.equal(await inventory(),2,"failed material save restores custom stock");
   assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),customFailed);
   await materialBuy.click();
   assert.equal(await inventory(),1);
   assert.equal(await page.evaluate(()=>moneyCp()),initialMoney-material.cp);
   await page.locator('[data-refund="'+material.id+'"]').click();
   assert.equal(await inventory(),2);
   assert.equal(await page.evaluate(()=>moneyCp()),initialMoney);
   await page.evaluate(id=>{if(!ShopStores5R.erase(id))throw Error("test cleanup")},customShop);
   console.log("PASS",width,"full material cap, failed saves, correct payment and custom stock conservation");
   await page.evaluate(({key})=>{delete S.gear.materials[key];Object.assign(shopFilter,{q:"",cat:"全部",tier:"town",showAll:false});renderShop()},material);
   // The reviewed 2024 use note is identical in the recipe and actual shop UI.
   const useRows=await page.evaluate(()=>{
    const rows=HouseRulesP0.professionOfficialRecipes.filter(r=>r.showUseInShop);
    return rows.map(r=>({id:r.output.id,recipe:r.effect,shop:shopCatalog().find(x=>x.id===r.output.id)?.note}));
   });
   assert.equal(useRows.length,17);assert(useRows.every(r=>r.recipe===r.shop));
   await page.locator('[data-shop-tier="metropolis"]').click();
   await page.locator('[data-shop-cat="冒險用品"]').click();
   for(const [q,id,pattern] of [["地圖","mkt:地圖",/求生.*\+5/],["睡袋","g:睡袋",/極寒.*自動成功/],["毛毯","g:毛毯",/極寒.*優勢/],["滑輪組","mkt:滑輪組",/4 倍/],["香水","mkt:香水",/1 小時.*5 呎.*冷漠.*說服.*優勢/],["梯子","mkt:梯子",/10 呎.*攀爬/]]){
    await page.locator("#shopQ").fill(q);
    const row=page.locator('[data-buy="'+id+'"]').locator("xpath=ancestor::div[contains(@class,'shop-item')]");
    await row.waitFor({state:"visible"});assert.match(await row.locator(".sm").innerText(),pattern);
   }
   assert.equal(await page.evaluate(()=>{const old=S.ruleset;S.ruleset="2014";try{return shopCatalog().find(x=>x.id==="g:睡袋").note}finally{S.ruleset=old}}),"一般裝備");
   await page.locator("#shopQ").fill("外交官套組");
   const pack=page.locator('[data-buy="mkt:外交官套組"]');
   const packRow=pack.locator("xpath=ancestor::div[contains(@class,'shop-item')]");
   await pack.waitFor({state:"visible"});
   assert.match(await packRow.locator(".sm").innerText(),/墨水筆×5.*油×4.*羊皮紙×5.*整組入包/);
   const packBefore=await page.evaluate(()=>({money:moneyCp(),stock:JSON.stringify(S.gear.purchases)}));
   await pack.click();
   assert.deepEqual(await page.evaluate(()=>({money:moneyCp(),qty:S.gear.purchases["mkt:外交官套組"],receipt:S.gear.shopLedger.at(-1)?.cp,weight:MagicItemImport5R.normalWeightSummary(S).rows.find(r=>r.key==="buy:mkt:外交官套組")?.weightLb})),{money:packBefore.money-3900,qty:1,receipt:3900,weight:39});
   await page.locator('[data-refund="mkt:外交官套組"]').click();
   assert.equal(await page.evaluate(()=>moneyCp()),packBefore.money);
   assert.equal(await page.evaluate(()=>S.gear.purchases["mkt:外交官套組"]||0),0);
   await page.locator("#shopQ").fill("書籍");
   assert.match(await page.locator('[data-buy="mkt:書籍"]').locator("xpath=ancestor::div[contains(@class,'shop-item')]").locator(".sm").innerText(),/\+5.*奧秘.*歷史.*自然.*宗教/);
   await page.locator("#shopQ").fill("");
   assert.equal(await page.locator("[data-shop-tier]").count(),5);
   await page.locator('[data-shop-tier="village"]').click();
   await page.locator('[data-shop-cat="坐騎與交通"]').click();
   assert.equal(await page.locator('[data-buy="mkt:戰馬"]').count(),0);
   await page.locator('[data-shop-tier="metropolis"]').click();
   await page.locator('[data-buy="mkt:戰馬"]').click();
   let state=await page.evaluate(()=>({gold:moneyCp()/100,qty:S.gear.purchases["mkt:戰馬"]||0}));
   assert.deepEqual(state,{gold:600,qty:1});
   await page.locator('[data-shop-cat="魔法物品"]').click();
   await page.locator('#shopQ').fill("Potion of Healing");await page.waitForTimeout(250);
   const detail=page.locator('[data-market-detail="Potion of Healing"]');
   assert(await detail.count()>=1);
   const quote=await page.evaluate(()=>window.ShopMarket5R.magic().find(x=>x.en==="Potion of Healing")?.cp);
   assert.equal(quote,5000);
   page.once("dialog",d=>d.accept());
   await page.locator('[data-buy="magic:potion-of-healing|xdmg"]').click();
   state=await page.evaluate(()=>({gold:moneyCp()/100,magic:S.gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg")?.qty||0}));
   assert.deepEqual(state,{gold:550,magic:1});
   await page.locator('[data-refund="magic:potion-of-healing|xdmg"]').click();
   state=await page.evaluate(()=>({gold:moneyCp()/100,magic:S.gear.magicItems.find(x=>x.id==="potion-of-healing|xdmg")?.qty||0}));
   assert.deepEqual(state,{gold:600,magic:0});
   await detail.scrollIntoViewIfNeeded();
   const browseBefore=await page.evaluate(()=>({step:S.step,filter:JSON.stringify(shopFilter),gear:JSON.stringify(S.gear),ref:JSON.stringify(itemRefState),scroll:scrollY}));
   if(width===390)await detail.tap();else await detail.click();
   assert.equal(await page.evaluate(()=>S.step),10,"Reading magic-item rules must not navigate away");
   assert(await page.locator("#featureTip").isVisible(),"Rules popover not displayed");
   assert.match(await page.locator("#featureTip").innerText(),/Potion of Healing/);
   assert.match(await page.locator("#featureTip").innerText(),/50 gp/);
   assert.match(await page.locator("#featureTip").innerText(),/2d4/);
   assert.match(await page.locator("#featureTip").innerText(),/地下城主指南/);
   assert.equal(await detail.getAttribute("aria-expanded"),"true");
   const box=await page.locator("#featureTip").boundingBox();assert(box.x>=0&&box.x+box.width<=width+1);
   assert(await page.evaluate(()=>featureTip.scrollWidth<=featureTip.clientWidth+1));
   assert.deepEqual(await page.evaluate(()=>({step:S.step,filter:JSON.stringify(shopFilter),gear:JSON.stringify(S.gear),ref:JSON.stringify(itemRefState),scroll:scrollY})),browseBefore,"Viewing rules must preserve shop state and position");
   await page.locator("#featureTip [data-rule-popover-close]").click();
   assert(!(await page.locator("#featureTip").isVisible()));assert.equal(await detail.getAttribute("aria-expanded"),"false");
   await detail.focus();await detail.press("Enter");assert(await page.locator("#featureTip").isVisible());await page.keyboard.press("Escape");assert(!(await page.locator("#featureTip").isVisible()));
   assert.equal(await page.evaluate(()=>S.step),10);
   // A specific official item offers the same exact recipe link in the shop and encyclopedia.
   const recipeState=await page.evaluate(()=>JSON.stringify({gear:S.gear,play:S.play,slots:S.slotsUsed}));
   if(width===390)await detail.tap();else await detail.click();
   const shopRecipe=page.locator('#featureTip [data-item-craft-recipe="srd52.potion-of-healing"]');
   assert.equal(await shopRecipe.count(),1,"shop item has exact official recipe");
   if(width===390)await shopRecipe.tap();else await shopRecipe.click();
   const potionRecipe=page.locator('[data-hpc-recipe="srd52.potion-of-healing"]');assert(await potionRecipe.isVisible());
   assert(!(await page.locator("#featureTip").isVisible()));assert.equal(await page.evaluate(()=>JSON.stringify({gear:S.gear,play:S.play,slots:S.slotsUsed})),recipeState);
   await page.evaluate(()=>{itemRefState.q="Potion of Healing";refTab="item";go(13)});
   const itemDetail=page.locator('[data-pr-price="potion-of-healing|xdmg"]').locator('xpath=ancestor::details');await itemDetail.locator("summary").click();
   const refRecipe=itemDetail.locator('[data-item-craft-recipe="srd52.potion-of-healing"]');assert.equal(await refRecipe.count(),1,"encyclopedia item has exact official recipe");await refRecipe.click();assert(await potionRecipe.isVisible());
   assert.equal(await page.evaluate(()=>JSON.stringify({gear:S.gear,play:S.play,slots:S.slotsUsed})),recipeState);
   assert(!await page.evaluate(()=>prMagicItemPopoverHTML("spell-scroll-level-1|xdmg").includes("data-item-craft-recipe")),"generic scroll must not imply a particular spell recipe");
   await page.evaluate(()=>go(10));
   // Every current magic item is resolved by canonical ID, not English name or search.
   const cards=await page.evaluate(()=>{const all=ZIZI_5R_MAGIC_ITEMS;return {count:all.length,missing:all.filter(x=>!prMagicItemPopoverHTML(x.id).includes(prMagicItemRulesHTML(x))).map(x=>x.id)}});
   assert.deepEqual(cards,{count:567,missing:[]});
   const itemLinks=await page.evaluate(()=>{const recipes=HouseRulesP0.professionOfficialRecipes.filter(r=>r.output?.kind==="magic"&&!r.output?.scribe),items=ZIZI_5R_MAGIC_ITEMS;const byId=new Map(recipes.map(r=>[r.output.id,r.id]));return {count:recipes.length,missing:items.filter(x=>{const html=prMagicItemRulesHTML(x),id=byId.get(x.id);return id?!html.includes('data-item-craft-recipe="'+id+'"'):html.includes("data-item-craft-recipe")}).map(x=>x.id)}});assert.deepEqual(itemLinks,{count:383,missing:[]},"magic item links must exactly match known named recipe identities");
   await page.locator("#shopQ").fill("Bead of Nourishment");
   const bead=page.locator('[data-market-detail="Bead of Nourishment"]');
   await bead.click();assert.match(await page.locator("#featureTip").innerText(),/Bead of Nourishment/);
   await page.locator("#featureTip [data-rule-popover-close]").click();
   const longItem=await page.evaluate(()=>ZIZI_5R_MAGIC_ITEMS.filter(x=>ShopMarket5R.magic().some(y=>y.magicId===x.id)).sort((a,b)=>prMagicItemRulesHTML(b).length-prMagicItemRulesHTML(a).length)[0]);
   await page.evaluate(name=>{shopFilter.showAll=true;shopFilter.q=name;renderShop()},longItem.name);
   const longDetail=page.locator('[data-market-item-id="'+longItem.id+'"]');
   await longDetail.click();assert((await page.locator("#featureTip").innerText()).includes(longItem.name));
   assert(await page.evaluate(()=>featureTip.scrollHeight>featureTip.clientHeight));
   await page.locator("#featureTip").evaluate(el=>el.scrollTop=el.scrollHeight);
   assert(await page.locator("#featureTip").evaluate(el=>el.scrollTop>0));
   await page.keyboard.press("Escape");assert(!(await page.locator("#featureTip").isVisible()));
   // Independent reverse direction remains available from the actual encyclopedia.
   await page.evaluate(()=>{itemRefState.q="Potion of Healing";refTab="item";go(13)});
   await page.locator('[data-market-shop="Potion of Healing"]').first().click();
   assert(await page.locator('[data-shop-cat="魔法物品"].active').count()===1,"Encyclopedia purchase shortcut remains available");
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
   assert(overflow<=2,"Unexpected horizontal overflow "+overflow);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({pass:true,width,purchasedWarhorse:true,magicRefund:true,crossNavigation:true,overflow}));
   // Every current magic reference card uses the shared shop quote (567/567).
   await page.evaluate(()=>go(13));await page.locator('[data-r="item"]').click();
   await page.locator("#itemRefQ").fill("");
   await page.waitForFunction(()=>document.querySelectorAll("[data-pr-price]").length===567);
   const parity=await page.evaluate(()=>{const m=new Map(ShopMarket5R.magic().map(x=>[x.magicId,x.priceLabel]));const rows=[...document.querySelectorAll("[data-pr-price]")];return {count:rows.length,wrong:rows.filter(n=>n.textContent!=="參考價 "+m.get(n.dataset.prPrice)).map(n=>n.dataset.prPrice)};});
   assert.deepEqual(parity,{count:567,wrong:[]});
   for(const [name,id,expected] of [["Spell Scroll (Level 1)","spell-scroll-level-1|xdmg","50 gp"],["Shield of Expression","shield-of-expression|xdmg","110 gp"],["Dust of Disappearance","dust-of-disappearance|xdmg","200 gp"],["Armor of Invulnerability","armor-of-invulnerability|xdmg","201,500 gp"]]){
    await page.locator("#itemRefQ").fill(name);
    const price=page.locator('[data-pr-price="'+id+'"]');await price.waitFor({state:"visible"});
    assert.equal(await price.innerText(),"參考價 "+expected);
    await price.locator("xpath=ancestor::div[contains(@class,'pr-magic-card-row')]").locator("[data-market-shop]").click();
    await page.locator('[data-shop-tier="special"]').click();
    const item=page.locator('[data-buy="magic:'+id+'"]').locator("..");
    await item.waitFor({state:"visible"});assert.equal(await item.locator(".shop-market-price").innerText(),expected);
    await page.evaluate(()=>go(13));await page.locator('[data-r="item"]').click();
   }
   await page.evaluate(()=>go(8));await page.locator('[data-r="weapon"]').click();
   assert.match(await page.locator("#refBody").innerText(),/價格/);
   assert.match(await page.locator("#refBody tr").filter({hasText:"匕首"}).first().innerText(),/2 gp/);
   const armorPrice=await page.evaluate(()=>{const rows=[...document.querySelectorAll("[data-pr-armor-price]")];const shop=new Map(shopCatalog().filter(x=>x.cat==="護甲").map(x=>[x.id,priceText(x.cp)]));return {count:rows.length,issues:rows.filter(x=>x.textContent!==shop.get(x.dataset.prArmorPrice)).map(x=>x.dataset.prArmorPrice)};});
   assert.deepEqual(armorPrice,{count:13,issues:[]});

   await page.evaluate(()=>go(13));await page.locator('[data-r="creature"]').click();await page.locator('button[data-pr-filter="mode"][data-pr-value="mountStandard"]').click();await page.locator("#creatureRefQ").fill("Warhorse");
   assert.match(await page.locator(".creature-card").filter({has:page.locator(".pr-name").getByText("Warhorse",{exact:false})}).innerText(),/參考價 400 gp/);
   await page.evaluate(()=>go(10));await page.locator('[data-shop-tier="metropolis"]').click();await page.locator('[data-shop-cat="魔法物品"]').click();await page.locator("#shopQ").fill("Spell Scroll (Level 1)");
   const scrollBuy=page.locator('[data-buy="magic:spell-scroll-level-1|xdmg"]');await scrollBuy.waitFor({state:"visible"});
   const moneyBefore=await page.evaluate(()=>moneyCp());page.once("dialog",d=>d.accept());await scrollBuy.click();
   assert.equal(await page.evaluate(()=>moneyCp()),moneyBefore-5000);
   assert.equal(await page.evaluate(()=>S.gear.shopLedger.findLast(x=>x.id==="magic:spell-scroll-level-1|xdmg").cp),5000);
   await page.locator('[data-refund="magic:spell-scroll-level-1|xdmg"]').click();assert.equal(await page.evaluate(()=>moneyCp()),moneyBefore);
   const unknown=await page.evaluate(()=>{const item=shopCatalog().find(x=>x.id==="magic:shield-of-expression|xdmg");return shopPaidTotal(item.id,1,item);});
   assert.equal(unknown,null,"no inferred historical magic price");
   assert.deepEqual(await page.evaluate(()=>({shop:shopCatalog().find(x=>x.id==="t:木匠工具").cp,ref:window.ZIZI_5R_TOOL_REFERENCE.tools.find(t=>t.zh==="木匠工具").price})),{shop:800,ref:"8 GP"},"2024 carpenter shop matches official tool reference");
   const oldCarpenter=await page.evaluate(()=>{const i=shopCatalog().find(x=>x.id==="t:木匠工具");const old=S.gear.shopLedger;S.gear.shopLedger=[...old,{id:i.id,cp:1500}];const recorded=shopPaidTotal(i.id,1,i);S.gear.shopLedger=old;const unknown=shopPaidTotal(i.id,1,i);S.ruleset="2014";const legacy=shopCatalog().find(x=>x.id===i.id).cp;S.ruleset="2024";return {recorded,unknown,legacy}});assert.deepEqual(oldCarpenter,{recorded:1500,unknown:null,legacy:1500});
   await page.evaluate(()=>go(10));await page.locator('[data-shop-cat="工具"]').click();await page.locator("#shopQ").fill("木匠工具");
   const carpenter=page.locator('[data-buy="t:木匠工具"]');await carpenter.waitFor({state:"visible"});await page.locator("#shopQ").fill("木工工具");await carpenter.waitFor({state:"visible"});const cash=await page.evaluate(()=>moneyCp());await carpenter.click();assert.equal(await page.evaluate(()=>moneyCp()),cash-800);await page.locator('[data-refund="t:木匠工具"]').click();assert.equal(await page.evaluate(()=>moneyCp()),cash);

   assert.equal(await page.evaluate(()=>shopCatalog().find(x=>x.id==="mkt:雪橇").cp),2000);
   assert.equal(await page.evaluate(()=>shopCatalog().find(x=>x.id==="t:魯特琴").cp),3500);
   assert.equal(await page.evaluate(()=>shopCatalog().find(x=>x.id==="t:一種樂器").cp),null);
   assert.deepEqual(errors,[]);
   // Focus forms explain how hands are used, and a regular 2 SP quarterstaff is not a focus.
   const checkGearNote=async(id,q,cat,price,re)=>{
    await page.locator('[data-shop-cat="'+cat+'"]').click();await page.locator("#shopQ").fill(q);
    const b=page.locator('[data-buy="'+id+'"]'), row=b.locator("xpath=ancestor::div[contains(@class,'shop-item')]");
    await b.waitFor({state:"visible"});assert.match(await row.locator(".sm").innerText(),re);
    assert.equal(await b.locator("xpath=..").locator(".shop-market-price").innerText(),price);
   };
   const beforeFocus=await page.evaluate(()=>JSON.stringify(S.gear));
   await checkGearNote("w:木杖","木杖","武器","2 sp",/普通木杖.*不自動成為法器/);
   await checkGearNote("mkt:奧術法器（長棍）","奧術法器","冒險用品","5 gp",/手持.*木杖.*1d6.*1d8/);
   await checkGearNote("mkt:德魯伊法器（木杖）","德魯伊法器","冒險用品","5 gp",/手持.*木杖.*1d6.*1d8/);
   await checkGearNote("mkt:聖徽（護符）","聖徽","冒險用品","5 gp",/佩戴或手持/);
   await checkGearNote("mkt:聖徽（徽記）","聖徽","冒險用品","5 gp",/衣料或盾牌/);
   await checkGearNote("mkt:聖徽（聖物匣）","聖徽","冒險用品","5 gp",/施法時須手持/);
   assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),beforeFocus);
   await page.locator("#shopQ").fill("");
   // Three verified assembled summoning foci, not a generic gem or priced weapon.
   const summoning = await page.evaluate(()=>["summon-beast","summon-fey","summon-undead"].map(id=>{
    const sp=SPELLS.find(x=>x.identifier===id),rec=SpellMaterial5R.requirement({...sp,comp:SPELL_META[sp.n]?.comp||""});
    return {id,cp:rec.costCp,materialKey:rec.key,shopId:shopCatalog().find(x=>x.materialKey===rec.key)?.id};
   }));
   assert.deepEqual(summoning.map(x=>x.cp),[20000,30000,30000]);
   const summonBefore=await page.evaluate(()=>moneyCp());
   await page.locator('[data-shop-cat="施法材料"]').click();await page.locator("#shopQ").fill("鍍金");
   for(const x of summoning){
    const buy=page.locator('[data-buy="'+x.shopId+'"]');await buy.waitFor({state:"visible"});
    assert.equal(await buy.locator("xpath=..").locator(".shop-market-price").innerText(),(x.cp/100)+" gp");
    await buy.click();
    assert.equal(await page.evaluate(({materialKey,cp})=>S.gear.materials[materialKey][cp],x),1);
    const ready=await page.evaluate(({id})=>{const sp=SPELLS.find(x=>x.identifier===id);return SpellMaterial5R.check(S,{...sp,comp:SPELL_META[sp.n]?.comp||""}).ok},x);
    assert.equal(ready,true);
    await page.locator('[data-refund="'+x.shopId+'"]').click();
   }
   assert.equal(await page.evaluate(()=>moneyCp()),summonBefore);
   await page.locator("#shopQ").fill("");
   // Level 4–9 reusable assembled or named components (exact price tier).
   const highSummons=await page.evaluate(()=>["summon-aberration","summon-construct","summon-elemental","summon-celestial","circle-of-death","summon-fiend","tashas-bubbling-cauldron","mordenkainens-sword"].map(id=>{
    const sp=SPELLS.find(x=>x.identifier===id),rec=SpellMaterial5R.requirement({...sp,comp:SPELL_META[sp.n]?.comp||""});
    const item=shopCatalog().find(x=>x.materialKey===rec.key&&x.valueCp===rec.costCp);
    return {id,cp:rec.costCp,materialKey:rec.key,label:rec.label,shopId:item?.id};
   }));
   assert.deepEqual(highSummons.map(x=>x.cp),[40000,40000,40000,50000,50000,60000,50000,25000]);
   const highBefore=await page.evaluate(()=>moneyCp());
   for(const x of highSummons){
    await page.locator('[data-shop-cat="施法材料"]').click();await page.locator("#shopQ").fill(x.label);
    const buy=page.locator('[data-buy="'+x.shopId+'"]');await buy.waitFor({state:"visible"});
    assert.equal(await buy.locator("xpath=..").locator(".shop-market-price").innerText(),(x.cp/100)+" gp");
    await buy.click();assert.equal(await page.evaluate(({materialKey,cp})=>S.gear.materials[materialKey][cp],x),1);
    const ready=await page.evaluate(({id})=>{const sp=SPELLS.find(z=>z.identifier===id);return SpellMaterial5R.check(S,{...sp,comp:SPELL_META[sp.n]?.comp||""}).ok},x);
    assert(ready);await page.locator('[data-refund="'+x.shopId+'"]').click();
   }
   assert.equal(await page.evaluate(()=>moneyCp()),highBefore);
   await page.locator("#shopQ").fill("");
   // Current global search is the ordinary item lookup: show the same reference values
   // before navigation and never modify the character merely by looking at a price.
   const search=page.locator("#globalSearch5RInput");
   const startSearch=await page.evaluate(()=>JSON.stringify(S.gear));
   for(const [q,id,expected] of [["Cloak of Protection","cloak-of-protection|xdmg","400 gp"],["Warhorse","warhorse|xmm","400 gp"],["Lute","Lute","35 GP"],["長劍","w:長劍","15 gp"],["木桶","mkt:木桶","2 gp"]]){
    await search.fill(q);
    const i=await page.evaluate(({q,id})=>GlobalSearch5R.results(q).findIndex(x=>x.id===id),{q,id});
    assert(i>=0,q);const result=page.locator('[data-gs-index="'+i+'"]');
    assert((await result.locator(".gs5r-meta").innerText()).includes(expected),q);
   }
   assert.equal(await page.evaluate(()=>JSON.stringify(S.gear)),startSearch);
   const barrelIndex=await page.evaluate(()=>GlobalSearch5R.results("木桶").findIndex(x=>x.id==="mkt:木桶"));
   await page.locator('[data-gs-index="'+barrelIndex+'"]').click();
   const barrelBuy=page.locator('[data-buy="mkt:木桶"]');
   await barrelBuy.waitFor({state:"visible"});
   const barrelGold=await page.evaluate(()=>moneyCp());await barrelBuy.click();
   assert.equal(await page.evaluate(()=>moneyCp()),barrelGold-200);
   const weight=await page.evaluate(()=>MagicItemImport5R.normalWeightSummary(S).rows.find(r=>r.key==="buy:mkt:木桶"));
   assert.equal(weight.weightLb,70);
   await page.locator('[data-refund="mkt:木桶"]').click();
   assert.equal(await page.evaluate(()=>moneyCp()),barrelGold);
   assert.deepEqual(errors,[]);
   console.log("PASS",width,"five global price previews and native barrel purchase/weight/refund");
   // Actual specific forms, exact purchase, current character's focus readiness,
   // refund, and no accidental generic purchase at the cheapest price.
   await page.evaluate(()=>{S.cls=CLASSES.find(c=>c.n==="法師");S.classLevels={法師:5};S.level=5;S.prepared=new Set(["火球術"]);Object.assign(shopFilter,{q:"奧術法器",cat:"冒險用品",showAll:true});renderShop()});
   const generic=page.locator('[data-buy="g:奧術法器"]'),orb=page.locator('[data-buy="mkt:奧術法器（法球）"]');
   assert(await generic.isDisabled());
   assert.match(await generic.locator("xpath=..").locator(".shop-market-price").innerText(),/5–20 gp/);
   assert.equal(await orb.locator("xpath=..").locator(".shop-market-price").innerText(),"20 gp");
   const beforeOrb=await page.evaluate(()=>moneyCp());await page.evaluate(()=>buyShopItem("g:奧術法器"));
   assert.equal(await page.evaluate(()=>moneyCp()),beforeOrb);
   await orb.click();
   const orbState=await page.evaluate(()=>{const sp=SPELLS.find(s=>s.identifier==="fireball");return {gold:moneyCp(),weight:MagicItemImport5R.normalWeightSummary(S).rows.find(r=>r.key==="buy:mkt:奧術法器（法球）")?.weightLb,ok:SpellMaterial5R.check(S,{...sp,comp:SPELL_META[sp.n]?.comp||""}).ok}});
   assert.deepEqual(orbState,{gold:beforeOrb-2000,weight:3,ok:true});
   await page.locator('[data-refund="mkt:奧術法器（法球）"]').click();
   assert.equal(await page.evaluate(()=>moneyCp()),beforeOrb);
   assert.deepEqual(await page.evaluate(()=>shopCatalog().filter(x=>["t:撲克牌組","t:三龍牌組"].includes(x.id)).map(x=>[x.id,x.cp])),[["t:撲克牌組",50],["t:三龍牌組",100]]);
   await page.evaluate(()=>{S.cls=CLASSES.find(c=>c.n==="戰士");S.classLevels={戰士:2};S.level=2;S.prepared=new Set();renderShop()});
   console.log("PASS",width,"focus forms and exact payment, weight, spell prerequisite, refund, and card-set prices");

   console.log("PASS",width,"567 reference prices, scroll purchase/refund, specific items, weapon and mount");
   await page.evaluate(()=>{resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="戰士");S.level=1;S.classLevels={戰士:1};renderMethod();go(2)});
   await page.locator("#enableHouseP0").click();
   await page.evaluate(()=>{S.gear.gold={pp:0,gp:100000,sp:0,cp:0};go(10)});
   await page.locator('[data-shop-tier="special"]').click();
   await page.locator('[data-shop-cat="魔法物品"]').click();
   await page.locator("#shopQ").fill("Belt of Hill Giant Strength");
   const itemId="magic:belt-of-hill-giant-strength|xdmg";
   const target=page.locator('[data-buy="'+itemId+'"]');
   await target.waitFor({state:"visible"});
   assert(await target.isDisabled());
   assert.match(await target.locator("..").innerText(),/不可指定購買或訂貨/);
   assert.equal(await page.locator('[data-shop-order="'+itemId+'"]').count(),0);
   const guard=await page.evaluate(id=>{const old=moneyCp();buyShopItem(id);return [old,moneyCp(),S.gear.magicItems.length,Object.keys(S.gear.purchases).length]},itemId);
   assert.deepEqual(guard,[10000000,10000000,0,0]);
   assert.equal(await page.evaluate(()=>MagicItemImport5R.add(S,"belt-of-hill-giant-strength|xdmg").ok),true,"DM award import is not a direct purchase");
   await page.locator("#shopQ").fill("Potion of Hill Giant Strength");
   const temporary=page.locator('[data-buy="magic:potion-of-hill-giant-strength|xdmg"]');
   await temporary.waitFor({state:"visible"});
   assert(await temporary.isDisabled(),"temporary potion is not unlimited generic stock");
   const stock=await page.evaluate(()=>{
    const catalog=shopCatalog(),shop=ShopStores5R.create({town:"QA",name:"QA 魔法商人",tier:"special"});
    for(const [id,qty,gp] of [["magic:belt-of-hill-giant-strength|xdmg",1,4000],["magic:potion-of-hill-giant-strength|xdmg",1,100],["magic:potion-of-healing|xdmg",1,50]]){
     if(!ShopStores5R.setItem(shop.id,id,qty,gp,catalog).ok)throw Error("stock setup");
    }
    shopFilter.q="";go(10);return shop.id;
   });
   let event="QA-遇商人-1";page.on("dialog",d=>d.type()==="prompt"?d.accept(event):d.accept());
   const start=page.locator("[data-house-draw-start]");
   await page.evaluate(()=>{window.crypto.getRandomValues=buf=>{buf.fill(0);return buf}});
   await start.click();
   if(await page.locator("#sharedDicePanel").isVisible()){
    await page.locator("#sharedDicePanel [data-sd-close]").click();
    assert.equal(await page.locator("#sharedDicePanel").isVisible(),false);
   }
   assert.deepEqual(await page.evaluate(()=>[ShopMarket5R.currentDraw(S,ShopStores5R.selected()).itemId,ShopMarket5R.currentDraw(S,ShopStores5R.selected()).status]),[itemId,"offered"]);
   assert.equal(await start.count(),0);
   const saved=await page.evaluate(()=>{if(!saveCurrent(true))throw Error("draw save failed");return S.id});
   await page.reload({waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0);
   await page.evaluate(id=>{document.getElementById("rulesetModal")?.classList.remove("open");loadChar(id);go(10)},saved);
   assert.match(await page.locator("[data-house-merchant]").innerText(),/待決定/);
   assert.equal(await page.locator("[data-house-draw-start]").count(),0);
   await page.locator("[data-house-draw-buy]").click();
   assert.deepEqual(await page.evaluate(id=>[moneyCp(),S.gear.magicItems.find(x=>x.id===id.replace("magic:","")).qty,ShopMarket5R.currentDraw(S,ShopStores5R.selected()).status,ShopStores5R.selected().items[id].stock],itemId),[9600000,2,"purchased",0]);
   assert.equal(await page.locator("[data-house-draw-buy]").count(),0);
   await start.click();
   assert.equal(await page.evaluate(()=>S.gear.houseMerchantDraws.length),1,"same encounter cannot redraw");
   event="QA-遇商人-2";
   await start.click();
   if(await page.locator("#sharedDicePanel").isVisible()){
    await page.locator("#sharedDicePanel [data-sd-close]").click();
    assert.equal(await page.locator("#sharedDicePanel").isVisible(),false);
   }
   assert.equal(await page.evaluate(()=>ShopMarket5R.currentDraw(S,ShopStores5R.selected()).itemId),"magic:potion-of-hill-giant-strength|xdmg");
   await page.locator("[data-house-draw-decline]").click();
   assert.equal(await page.evaluate(()=>ShopMarket5R.currentDraw(S,ShopStores5R.selected()).status),"declined");
   await start.click();
   assert.equal(await page.evaluate(()=>S.gear.houseMerchantDraws.length),2);
   assert.equal(await page.locator("[data-house-draw-buy]").count(),0);
   await page.locator("#shopQ").fill("Potion of Healing");
   const basic=page.locator('[data-buy="magic:potion-of-healing|xdmg"]');
   await basic.waitFor({state:"visible"});assert(await basic.isEnabled());await basic.click();
   assert(await basic.isDisabled(),"finite basic stock must sell out");
   assert.equal(await page.evaluate(()=>S.gear.houseMerchantDraws.length),2);
   // Purchased belt plus DM-awarded belt: actual half-price sale retires paid receipt first.
   const sell=page.locator('[data-house-sell="'+itemId+'"]');
   assert(await sell.isEnabled());
   const beforeSale=await page.evaluate(()=>moneyCp());
   await sell.click();
   assert.deepEqual(await page.evaluate(id=>[moneyCp(),S.gear.magicItems.find(x=>x.id===id.slice(6)).qty,S.gear.purchases[id]||0,S.gear.shopLedger.filter(x=>x.id===id).length,ShopStores5R.selected().items[id].stock,S.gear.shopHistory.at(-1).type],itemId),[beforeSale+200000,1,0,0,1,"sell"]);
   assert.equal(await page.locator('[data-refund="'+itemId+'"]').count(),0);
   assert.equal(await page.evaluate(()=>S.gear.houseMerchantDraws[0].status),"purchased");
   const saleSaved=await page.evaluate(()=>{if(!saveCurrent(true))throw Error("sale save");return S.id});
   await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof go==="function"&&!!window.HouseRulesP0);
   await page.evaluate(id=>{document.getElementById("rulesetModal")?.classList.remove("open");loadChar(id);go(10)},saleSaved);
   assert.equal(await page.evaluate(()=>moneyCp()),beforeSale+200000);
   assert.equal(await page.evaluate(()=>S.gear.shopHistory.at(-1).type),"sell");
   assert(await sell.isEnabled());
   await sell.click();
   assert.equal(await page.evaluate(()=>moneyCp()),beforeSale+400000);
   assert.equal(await sell.count(),0);
   assert.equal(await page.evaluate(id=>ShopTrading5R.sellMagic(S,shopCatalog().find(x=>x.id===id),ShopStores5R.selected(),true).ok,itemId),false);
   assert((await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))<=2);
   console.log(JSON.stringify({pass:true,width,merchantDrawPersisted:true,onePurchase:true,declineNoRedraw:true,basicFiniteStock:true}));
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({pass:true,width,houseDirectSettingBlocked:true,actualCheckoutGuard:true,awardImport:true,temporaryPotion:true}));
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exit(1)});
