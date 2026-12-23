"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),src=p=>fs.readFileSync(path.join(root,p),"utf8");
const html=src("index.html"),marketSource=src("assets/shop-market-5r.js");
const cx={window:{},document:{createElement(){return {textContent:""}},head:{appendChild(){}},addEventListener(){}}};
vm.createContext(cx);vm.runInContext(src("assets/data/magic-items-5r.js"),cx);for(const key of ["SHOP_WEAPON_PRICE","ARMORS","SHIELD","SHOP_GEAR","SHOP_TOOLS"]){
 const m=html.match(new RegExp("const "+key+"=([\\s\\S]*?);"));assert(m,key);vm.runInContext("const "+key+"="+m[1]+";",cx);
}
vm.runInContext(src("assets/tool-reference-5r.js"),cx);vm.runInContext(marketSource,cx);
const m=cx.window.ShopMarket5R,all=cx.window.ZIZI_5R_MAGIC_ITEMS;
assert.equal(all.length,435);assert.equal(new Set(all.map(x=>x.id)).size,435);
assert.equal(Object.keys(m.names).length,5);
assert.equal(m.quote({rarity:"common",type:"wondrous"}).cp,10000);
assert.equal(m.quote({rarity:"common",type:"P"}).cp,5000);
assert.equal(m.quote({rarity:"uncommon",type:"M"}).cp,40000);
assert.equal(m.quote({rarity:"rare",type:"M"}).cp,400000);
assert.equal(m.quote({rarity:"artifact",type:"wondrous"}).cp,null);
assert.equal(m.quote({rarity:"uncommon",type:"SC"}).cp,null);
assert.equal(m.quote({rarity:"uncommon",type:"M",baseItem:"battleaxe|xphb"}).cp,41000);
const byId=id=>all.find(x=>x.id===id+"|xdmg");
for(const [level,cost] of [30,50,200,300,2000,3000,20000,25000,30000,100000].entries())
 assert.equal(m.quote(byId(level?"spell-scroll-level-"+level:"spell-scroll-cantrip")).cp,cost*100,"Spell scroll level "+level);
for(const [id,cp] of [["shield-of-expression",11000],["armor-of-invulnerability",20150000],["sentinel-shield",41000],["horn-of-silent-alarm",10300],["instrument-of-the-bards-doss-lute",43500],["scroll-of-protection-beasts",200000],["scroll-of-titan-summoning-kraken",10000000],["bead-of-nourishment",5000],["candle-of-the-deep",5001],["efreeti-bottle",2000000],["rod-of-absorption",2000000],["helm-of-brilliance",2000000],["dust-of-disappearance",20000],["necklace-of-fireballs",200000],["ring-of-three-wishes",10000000],["wand-of-magic-missiles",40000],["enduring-spellbook",15000],["staff-of-adornment",10020]])
 assert.equal(m.quote(byId(id)).cp,cp,id);
assert.equal(m.quote(byId("instrument-of-illusions")).cp,null,"unselected musical instrument");
assert.equal(m.quote({rarity:"uncommon",type:"M",baseItem:"unknown|xphb"}).cp,null);
assert.equal(m.quote(byId("blackrazor")).cp,null);
assert.equal(m.extraGear().find(x=>x.n==="戰馬").cp,40000);
assert.equal(m.extraGear().find(x=>x.n==="騾").cp,800);
assert.equal(m.extraGear().find(x=>x.n==="雪橇").cp,2000);
// PHB 2024 bundles are a single shop ID; contents are for preview, not independently granted.
const bundles=[
 ["外交官套組",3900,["箱子","精美服裝","墨水","墨水筆×5","油燈","卷軸筒×2","油×4","紙×5","羊皮紙×5","香水","火絨盒"]],
 ["地城探索者套組",1200,["背包","鐵蒺藜袋","撬棍","油×2","口糧10日","麻繩","火絨盒","火把×10","水袋"]],
 ["藝人套組",4000,["背包","睡袋","鈴鐺","牛眼提燈","戲服×3","鏡子","油×8","口糧9日","火絨盒","水袋"]],
 ["探索套組",1000,["背包","睡袋","油×2","口糧10日","麻繩","火絨盒","火把×10","水袋"]],
 ["學者套組",4000,["背包","書籍","墨水","墨水筆","油燈","油×10","羊皮紙×10","火絨盒"]],
 ["牧師套組",3300,["背包","毛毯","聖水","油燈","口糧7日","長袍","火絨盒"]],
 ["竊賊套組",1600,["背包","滾珠袋","鈴鐺","蠟燭×10","撬棍","罩燈","油×7","口糧5日","麻繩","火絨盒","水袋"]]
];
for(const [name,cp,items] of bundles){
 const row=m.extraGear().find(x=>x.n===name);
 assert.equal(row.cp,cp);assert.equal(row.id,"mkt:"+name);
 assert.equal(row.note,"內含："+items.join("、")+"。以整組入包，未拆成個別物品。");
}
assert.match(m.extraGear().find(x=>x.n==="書籍").note,/正確.*\+5.*奧秘.*歷史.*自然.*宗教/);
assert.match(m.extraGear().find(x=>x.n==="麻袋").note,/30 磅.*1 立方呎/);

// Official equipment table: previously omitted ordinary adventuring goods.
for(const [name,cp] of [["木桶",200],["滑輪組",100],["書籍",2500],["水桶",5],["竊賊套組",1600],["弩矢匣",100],["地圖或卷軸筒",100],["箱子",500],["戲服",500],["扁瓶",2],["陶壺",2],["油燈",50],["放大鏡",10000],["手銬",200],["長桿",5],["小袋",50],["箭袋",100],["長袍",100],["麻袋",1],["鐵釘（10 枚）",100],["細繩",10],["小玻璃瓶",100],["吹箭針（50 支）",100]]){
 assert.equal(m.extraGear().find(x=>x.n===name)?.cp,cp,name+" missing or wrong SRD price");
}

assert.equal(m.extraGear().find(x=>x.n==="鍊金火").cp,5000);
// 2024 focus variants are distinct items, not a single cheapest generic price.
for(const [name,cp] of [["奧術法器（水晶）",1000],["奧術法器（法球）",2000],["奧術法器（權杖）",1000],["奧術法器（長棍）",500],["奧術法器（魔杖）",1000],["德魯伊法器（槲寄生）",100],["德魯伊法器（木杖）",500],["德魯伊法器（紫杉魔杖）",1000],["聖徽（護符）",500],["聖徽（徽記）",500],["聖徽（聖物匣）",500]]){
 const row=m.extraGear().find(x=>x.n===name);assert.equal(row?.cp,cp,name+" exact 2024 price");
}

const focusNotes=m.extraGear().filter(x=>/^(奧術法器|德魯伊法器|聖徽)（/.test(x.n));
assert.equal(focusNotes.length,11);
for(const row of focusNotes){
 assert.match(row.note,/無標價且不消耗/);
 if(row.n==="聖徽（護符）")assert.match(row.note,/佩戴或手持/);
 else if(row.n==="聖徽（徽記）")assert.match(row.note,/衣料或盾牌/);
 else assert.match(row.note,/施法時須手持/);
}
for(const id of ["奧術法器（長棍）","德魯伊法器（木杖）"])assert.match(focusNotes.find(x=>x.n===id).note,/木杖.*1d6.*1d8/);
const magic=m.magic();
assert.equal(magic.length,435);
for(const item of magic){const source=all.find(x=>x.id===item.magicId),p=m.quote(source);assert.equal(item.cp,p.cp);assert.equal(item.priceLabel,p.label);assert(p.label,"No missing reference price "+item.magicId);}
assert(src("assets/player-reference-5r.js").includes("data-pr-price"),"compendium must show shared price");
assert.equal(new Set(magic.map(x=>x.id)).size,435);
const potion=magic.find(x=>x.en==="Potion of Healing");
assert(potion);assert.equal(potion.cp,5000);
assert.equal(m.availability(potion,"village").available,false);
assert.equal(m.availability(potion,"town").available,true);
const rare=magic.find(x=>x.minimum===3);assert(rare);
assert.equal(m.availability(rare,"town").available,false);
assert.equal(m.availability(rare,"city").available,true);
assert(magic.some(x=>x.minimum===99&&!m.availability(x,"special").available));
assert(html.includes("window.ShopMarket5R?.magic(S)")&&html.includes("data-shop-tier")&&html.includes("data-market-detail"));
assert(/MagicItemImport5R\?\.add\(S,(?:it|item)\.magicId\)/.test(html)&&/MagicItemImport5R\?\.remove\(S,(?:it|item)\.magicId\)/.test(html),"Magic item purchase and refund must use shared inventory");
assert(/!Number\.isSafeInteger\(cp\)|!Number\.isFinite\((?:it|item)\.cp\)/.test(html),"Shop must block incomplete or invalid prices before charging");
assert(html.includes('purchasedText("坐騎與交通")'));
assert(src("assets/player-reference-5r.js").includes("data-market-shop"));
const js=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(x=>!/\bsrc\s*=/.test(x[1])).map(x=>x[2]);
for(const script of js)if(script.trim())new Function(script);
const H=require("../assets/house-rules-p0-5r.js");cx.window.HouseRulesP0=H;
const house={ruleset:"2024",houseP0:{profile:H.PROFILE},gear:{}};
const blocked=magic.filter(x=>m.housePurchaseRestriction(house,x).includes("不可指定購買"));
assert.equal(blocked.length,9);
for(const x of magic){assert.equal(m.housePurchaseRestriction({ruleset:"2024"},x),"");assert.equal(m.housePurchaseRestriction({...house,ruleset:"2014"},x),"");assert(m.housePurchaseRestriction(house,x),"generic market cannot sell unlimited magic items")}
const belt=blocked.find(x=>x.en==="Belt of Hill Giant Strength"),temporary=magic.find(x=>x.en==="Potion of Hill Giant Strength");
const stock={};for(const x of [belt,temporary,potion])stock[x.id]={stock:1,cp:x.cp};
const shop={id:"qa-shop",items:stock};
cx.window.ShopStores5R={offer(x,shop){const v=shop.items[x.id];return v?{available:v.stock>0&&Number.isFinite(v.cp),cp:v.cp}:{available:false}}};
assert.equal(m.housePurchaseRestriction(house,potion,shop),"");
assert.equal(m.housePurchaseRestriction(house,m.extraGear()[0]),"");
assert.deepEqual(Array.from(m.drawPool(magic,shop),x=>x.id),[belt.id,temporary.id].sort((a,b)=>a.localeCompare(b)));
let rolls=0;const roll=expr=>{rolls++;assert.equal(expr,"1d2");return {total:1}};
assert.equal(m.draw(house,shop,magic,"encounter-1",false,roll).ok,false);
assert.equal(m.draw(house,shop,magic,"encounter-1",true,roll).ok,true);assert.equal(rolls,1);
const rec=m.currentDraw(house,shop);assert.equal(rec.itemId,belt.id);assert.equal(rec.status,"offered");
assert.equal(m.housePurchaseRestriction(house,belt,shop),"");
assert(m.housePurchaseRestriction(house,temporary,shop));
assert.equal(m.draw(house,shop,magic,"encounter-2",true,roll).ok,false);
stock[belt.id].cp+=1;assert(m.housePurchaseRestriction(house,belt,shop));stock[belt.id].cp-=1;
assert.equal(m.closeDraw(house,shop,"purchased",temporary.id),false);
assert(m.closeDraw(house,shop,"purchased",belt.id));
assert(m.housePurchaseRestriction(house,belt,shop));
assert.equal(m.draw(house,shop,magic,"encounter-1",true,roll).ok,false);
assert.equal(rolls,1);
assert.equal(m.draw(house,shop,magic,"encounter-2",true,()=>({total:2})).ok,true);
assert.equal(m.currentDraw(house,shop).itemId,temporary.id);assert.equal(m.housePurchaseRestriction(house,temporary,shop),"");
assert(m.closeDraw(house,shop,"declined"));
assert.equal(m.draw(house,shop,magic,"encounter-2",true,roll).ok,false);
assert(m.validDraws(house));
for(const malformed of [[null], [{...rec,face:99}], [{...rec}, {...rec}], [{...rec,itemId:"magic:other"}], "bad"]){
 const bad={...house,gear:{houseMerchantDraws:malformed}};
 assert.equal(m.validDraws(bad),false);assert.equal(m.currentDraw(bad,shop),null);
 assert(m.housePurchaseRestriction(bad,potion,shop));
 assert.equal(m.draw(bad,shop,magic,"bad",true,()=>{throw Error("must not roll")}).ok,false);
 assert(m.drawHTML(bad,magic,shop).includes("紀錄異常"));
}
console.log("PASS malformed merchant save fails closed without clearing history");
console.log("PASS house merchant: nine ability-setting IDs, all magic gated, basic stock, two distinct draw outcomes, price drift, purchase/decline and no repeated encounter");
console.log("PASS settlement shop: 5 tiers; 435 magic items; prices and DM gates; mount/equipment; save-friendly import and refund; JS syntax");

// 部署閘門串接（node 組）：新 QA 無法直接進 pages.yml（無 Workflows 權限），
// 由本既有閘門測試串接執行，清單見 tests/qa-release-gate-chain.cjs。
require("./qa-release-gate-chain.cjs").runGroup("node");
