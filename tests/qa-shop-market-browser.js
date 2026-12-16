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
   await detail.click();
   assert(await page.locator('#refBody .item-card').count()>=1,"Detail link must open magic item ref");
   assert(await page.locator('[data-market-shop="Potion of Healing"]').count()>=1,"Magic item ref must offer return to shop");
   await page.locator('[data-market-shop="Potion of Healing"]').first().click();
   assert(await page.locator('[data-shop-cat="魔法物品"].active').count()===1,"Return must select magic shop");
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
   assert(overflow<=2,"Unexpected horizontal overflow "+overflow);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({pass:true,width,purchasedWarhorse:true,magicRefund:true,crossNavigation:true,overflow}));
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
