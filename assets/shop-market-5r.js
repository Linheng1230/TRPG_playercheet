/* Market suggestions for D&D 2024. Inventory and prices ultimately belong to the DM. */
(function(){
"use strict";
const tiers={village:1,town:2,city:3,metropolis:4,special:5};
const names={village:"村莊",town:"城鎮",city:"城市",metropolis:"大城市",special:"特殊市場（DM）"};
const rarity={common:"普通",uncommon:"非普通",rare:"稀有","very rare":"極珍稀",legendary:"傳說",artifact:"神器"};
const gp={common:100,uncommon:400,rare:4000,"very rare":40000,legendary:200000};
const minMagic={common:2,uncommon:3,rare:3,"very rare":5,legendary:5,artifact:99};
const focusNote=use=>use+"；僅替代無標價且不消耗的材料。";
const heldFocusNote=focusNote("施法時須手持");
const staffFocusNote=focusNote("施法時須手持，亦是木杖（單手 1d6／雙手 1d8）");
const extra=[
 ["酸液（瓶）",2500,"冒險用品",2],["鍊金火",5000,"冒險用品",3],["解毒劑",5000,"冒險用品",3],
 ["玻璃瓶",200,"冒險用品",1],["籃子",40,"冒險用品",1],["鈴鐺",100,"冒險用品",1],
 ["登山套組",2500,"冒險用品",2],["外交官套組",3900,"冒險用品",3,"內含：箱子、精美服裝、墨水、墨水筆×5、油燈、卷軸筒×2、油×4、紙×5、羊皮紙×5、香水、火絨盒。以整組入包，未拆成個別物品。"],
 ["地城探索者套組",1200,"冒險用品",2,"內含：背包、鐵蒺藜袋、撬棍、油×2、口糧10日、麻繩、火絨盒、火把×10、水袋。以整組入包，未拆成個別物品。"],["藝人套組",4000,"冒險用品",3,"內含：背包、睡袋、鈴鐺、牛眼提燈、戲服×3、鏡子、油×8、口糧9日、火絨盒、水袋。以整組入包，未拆成個別物品。"],
 ["探索套組",1000,"冒險用品",2,"內含：背包、睡袋、油×2、口糧10日、麻繩、火絨盒、火把×10、水袋。以整組入包，未拆成個別物品。"],["學者套組",4000,"冒險用品",3,"內含：背包、書籍、墨水、墨水筆、油燈、油×10、羊皮紙×10、火絨盒。以整組入包，未拆成個別物品。"],
 ["牧師套組",3300,"冒險用品",3,"內含：背包、毛毯、聖水、油燈、口糧7日、長袍、火絨盒。以整組入包，未拆成個別物品。"],["攀鉤",200,"冒險用品",1],["狩獵陷阱",500,"冒險用品",2],
 ["墨水",1000,"冒險用品",2],["羽毛筆",2,"冒險用品",1],["梯子",10,"冒險用品",1],
 ["鎖",1000,"冒險用品",2],["地圖",100,"冒險用品",2],["鏡子",500,"冒險用品",2],
 ["網",100,"冒險用品",2],["紙張",20,"冒險用品",2],["羊皮紙",10,"冒險用品",2],
 ["香水",500,"冒險用品",3],["普通毒藥",10000,"冒險用品",3],["哨子",5,"冒險用品",1],
 ["鐵鍋",200,"冒險用品",1],["便攜式攻城槌",400,"冒險用品",3],
 ["鐵鏟",200,"冒險用品",1],["望遠鏡",100000,"冒險用品",4],
 // PHB 2024 equipment table: previously absent goods; list price in CP.
 ["木桶",200,"冒險用品",1],
 ["滑輪組",100,"冒險用品",1],
 ["書籍",2500,"冒險用品",2,"參照主題正確的非虛構書籍，相關智力檢定 +5（奧秘、歷史、自然或宗教）；由 GM 裁定。"],
 ["水桶",5,"冒險用品",1],
 ["竊賊套組",1600,"冒險用品",2,"內含：背包、滾珠袋、鈴鐺、蠟燭×10、撬棍、罩燈、油×7、口糧5日、麻繩、火絨盒、水袋。以整組入包，未拆成個別物品。"],
 ["弩矢匣",100,"冒險用品",1],
 ["地圖或卷軸筒",100,"冒險用品",1],
 ["箱子",500,"冒險用品",1],
 ["戲服",500,"冒險用品",1],
 ["扁瓶",2,"冒險用品",1],
 ["陶壺",2,"冒險用品",1],
 ["油燈",50,"冒險用品",1],
 ["放大鏡",10000,"冒險用品",3],
 ["手銬",200,"冒險用品",1],
 ["長桿",5,"冒險用品",1],
 ["小袋",50,"冒險用品",1],
 ["箭袋",100,"冒險用品",1],
 ["長袍",100,"冒險用品",1],
 ["麻袋",1,"冒險用品",1,"收納上限 30 磅，體積不超過 1 立方呎。"],
 ["鐵釘（10 枚）",100,"冒險用品",1],
 ["細繩",10,"冒險用品",1],
 ["小玻璃瓶",100,"冒險用品",1],
 ["吹箭針（50 支）",100,"冒險用品",1],
 // PHB 2024 lists prices by focus form (not every form at the minimum).
 ["奧術法器（水晶）",1000,"冒險用品",2,heldFocusNote],["奧術法器（法球）",2000,"冒險用品",2,heldFocusNote],
 ["奧術法器（權杖）",1000,"冒險用品",2,heldFocusNote],["奧術法器（長棍）",500,"冒險用品",2,staffFocusNote],["奧術法器（魔杖）",1000,"冒險用品",2,heldFocusNote],
 ["德魯伊法器（槲寄生）",100,"冒險用品",1,heldFocusNote],["德魯伊法器（木杖）",500,"冒險用品",2,staffFocusNote],["德魯伊法器（紫杉魔杖）",1000,"冒險用品",2,heldFocusNote],
 ["聖徽（護符）",500,"冒險用品",2,focusNote("佩戴或手持")],["聖徽（徽記）",500,"冒險用品",2,focusNote("置於衣料或盾牌，不必另外手持")],["聖徽（聖物匣）",500,"冒險用品",2,heldFocusNote],
 ["駱駝",5000,"坐騎與交通",3],["大象",20000,"坐騎與交通",4],
 ["役馬",5000,"坐騎與交通",2],["乘用馬",7500,"坐騎與交通",2],
 ["獒犬",2500,"坐騎與交通",2],["騾",800,"坐騎與交通",2],
 ["矮種馬",3000,"坐騎與交通",2],["戰馬",40000,"坐騎與交通",4],
 ["馬車",10000,"坐騎與交通",3],["手推車",1500,"坐騎與交通",2],
 ["戰車",25000,"坐騎與交通",4],["每日飼料",5,"坐騎與交通",1],
 ["異種鞍座",6000,"坐騎與交通",4],["軍用鞍座",2000,"坐騎與交通",3],
 ["騎乘鞍座",1000,"坐騎與交通",2],["雪橇",2000,"坐騎與交通",2],
 ["每日馬廄寄養",50,"坐騎與交通",2],["貨車",3500,"坐騎與交通",3]
];
const extraGear=()=>extra.map(([n,cp,cat,minTier,note])=>({id:"mkt:"+n,n,cp,cat,minTier,marketKind:"regular",note:note||"2024 裝備參考價"}));
// DMG 2024 magic item values; PHB equipment tables remain the single source
// of ordinary base prices. Spell-scroll inscription values are fixed by level.
const scrollCosts=[15,25,100,150,1000,1500,10000,12500,15000,50000];
const weaponBases={"battleaxe":"戰斧","greatsword":"巨劍","longsword":"長劍","mace":"釘頭錘","trident":"三叉戟","warhammer":"戰錘","dagger":"匕首","javelin":"標槍","club":"棍棒","quarterstaff":"木杖","scimitar":"彎刀","greatclub":"巨棒"};
const armorBases={"plate armor":"全身板甲","studded leather armor":"鑲釘皮甲","scale mail":"鱗甲"};
const fixedEquipmentBases={"candle-of-the-deep":"candle","enduring-spellbook":"spellbook","lock-of-trickery":"lock","rope-of-climbing":"rope","rope-of-mending":"rope"};
const ordinaryCost=(name)=>typeof SHOP_GEAR!=="undefined"?SHOP_GEAR.find(row=>row[0]===name)?.[1]:null;
function basePrice(key){
 if(weaponBases[key])return typeof SHOP_WEAPON_PRICE!=="undefined"?SHOP_WEAPON_PRICE[weaponBases[key]]:null;
 if(armorBases[key])return typeof ARMORS!=="undefined"?ARMORS.find(a=>a.n===armorBases[key])?.gp*100:null;
 if(key==="shield")return typeof SHIELD!=="undefined"?SHIELD.gp*100:null;
 if(key==="spellbook")return ordinaryCost("法術書");
 if(key==="candle")return ordinaryCost("蠟燭");
 if(key==="rope")return ordinaryCost("麻繩（50 呎）");
 if(key==="lock")return extra.find(x=>x[0]==="鎖")?.[1];
 const tool=window.ZIZI_5R_TOOL_REFERENCE?.tools?.find(t=>t.en.toLowerCase()===key);
 const m=tool?.price.match(/^([0-9]+) (GP|SP|CP)$/);
 if(m)return +m[1]*({GP:100,SP:10,CP:1}[m[2]]);
 return null;
}
// Permanently spent magic, not merely rechargeable charges. Named rules
// reviewed in the existing 2024 item descriptions; ordinary scrolls handled separately.
const finiteMagic=new Set([
 "bead-of-nourishment","bead-of-refreshment","mystery-key","perfume-of-bewitching","pot-of-awakening","candle-of-the-deep",
 "bag-of-beans","bead-of-force","chime-of-opening","necklace-of-fireballs","deck-of-illusions","dust-of-disappearance","dust-of-dryness","dust-of-sneezing-and-choking","gem-of-brightness",
 "elemental-gem-blue-sapphire","elemental-gem-emerald","elemental-gem-red-corundum","elemental-gem-yellow-diamond",
 "quaal-s-feather-token-anchor","quaal-s-feather-token-bird","quaal-s-feather-token-fan","quaal-s-feather-token-swan-boat","quaal-s-feather-token-tree","quaal-s-feather-token-whip",
 "candle-of-invocation","manual-of-clay-golems","manual-of-flesh-golems","manual-of-iron-golems","manual-of-stone-golems","nolzur-s-marvelous-pigments",
 "efreeti-bottle","rod-of-absorption","helm-of-brilliance","ring-of-three-wishes","scarab-of-protection","talisman-of-pure-good","talisman-of-ultimate-evil","ioun-stone-absorption","ioun-stone-greater-absorption"
]);
function formatCp(cp){
 if(!Number.isSafeInteger(cp)||cp<0)return "DM 核價";
 if(cp===0)return "0 cp";
 const g=Math.floor(cp/100),sp=Math.floor(cp%100/10),c=cp%10;
 return [g?g.toLocaleString("en-US")+" gp":"",sp?sp+" sp":"",c?c+" cp":""].filter(Boolean).join(" ");
}
function quote(x){
 if(x.rarity==="artifact")return {cp:null,label:"無價神器",reason:"神器沒有固定官方售價"};
 const base=gp[x.rarity];
 if(!base)return {cp:null,label:"DM 核價",reason:"無固定稀有度價"};
 const id=String(x.id||"").split("|")[0];
 const scroll=id.match(/^spell-scroll-(cantrip|level-([1-9]))$/);
 if(scroll){const cp=scrollCosts[scroll[1]==="cantrip"?0:Number(scroll[2])]*200;return {cp,label:formatCp(cp),reason:"抄寫費用 ×2（法術特殊材料另由 DM 核價）"}}
 if(x.type==="SC"&&!/^scroll-of-/.test(id))return {cp:null,label:"依法術卷軸等級核價",reason:"卷軸種類尚未確認"};
 const consumable=x.type==="P"||x.type==="SC"||finiteMagic.has(id);
 const value=base*(consumable?50:100);
 const key=x.baseItem?String(x.baseItem).split("|")[0].toLowerCase():fixedEquipmentBases[id]||(/^staff-of-|^enspelled-staff-/.test(id)?"quarterstaff":"");
 const reason="稀有度參考價"+(consumable?" · 消耗品半價":"");
 if(key){
  const extra=(window.SRD52PlusOneWeapons?.find(x.id)||window.SRD52PlusOneWeapons?.armorFind(x.id)||window.SRD52PlusOneWeapons?.shieldFind(x.id))?.baseCp??basePrice(key);
  if(!Number.isSafeInteger(extra)||extra<0)return {cp:null,label:formatCp(value)+"＋基底裝備價",reason:"基底物品價需由 DM 確認"};
  const cp=value+extra;return {cp,label:formatCp(cp),reason:reason+" · 含基底裝備 "+formatCp(extra)};
 }
 if(x.type==="INS"||["instrument-of-illusions","instrument-of-scribing"].includes(id))return {cp:null,label:formatCp(value)+"＋所選樂器價",reason:"樂器種類／基底價需由 DM 確認"};
 return {cp:value,label:formatCp(value),reason};
}
function magic(s){
 return (window.ZIZI_5R_MAGIC_ITEMS||[]).filter(x=>!s||!(window.SRD52PlusOneWeapons?.find(x.id)||window.SRD52PlusOneWeapons?.armorFind(x.id))||window.SRD52PlusOneWeapons.supported(s)).map(x=>{
  const z=window.ZIZI_5R_MAGIC_ITEMS_ZH?.[x.id]||{},p=quote(x);
  return {id:"magic:"+x.id,magicId:x.id,en:x.name,n:(z.nameZh||x.name)+"｜"+x.name,
   cp:p.cp,priceLabel:p.label,cat:"魔法物品",marketKind:"magic",minimum:minMagic[x.rarity]??99,
   note:(rarity[x.rarity]||x.rarity)+" · "+(x.attunement?"需要同調":"不需同調")+" · "+p.reason};
 });
}
function availability(x,tier){
 const rank=tiers[tier]||tiers.town;
 if(x.marketKind==="magic")return {available:rank>=x.minimum,priced:Number.isFinite(x.cp),reason:x.minimum>=99?"神器無法購買":rank<x.minimum?"此聚落通常無法購得":"須經 DM 核准"};
 const min=x.minTier||(x.cat==="武器"?(["火槍","手槍"].includes(x.n)?4:1):x.cat==="護甲"?(x.cp>=20000?3:1):x.cat==="工具"?(x.cp>=3000?2:1):x.cp>=5000?2:1);
 return {available:rank>=min,priced:Number.isFinite(x.cp),reason:rank<min?"建議無現貨":"可詢問 DM"};
}
// EQUIP-001/002: reviewed permanent ability-setting items, not ordinary
// stat bonuses or temporary potions. Direct checkout only; awarded/imported
// loot stays available. Random merchant entitlements are a separate feature.
const directSetIds=new Set([
 "amulet-of-health|xdmg","gauntlets-of-ogre-power|xdmg","headband-of-intellect|xdmg",
 ...["hill","stone","frost","fire","cloud","storm"].map(t=>"belt-of-"+t+"-giant-strength|xdmg")
]);
const houseActive=s=>window.HouseRulesP0?.enabled(s?.ruleset,s?.houseP0?.profile)===true;
const basicSupply=new Set(["potion-of-healing|xdmg","spell-scroll-cantrip|xdmg","spell-scroll-level-1|xdmg"]);
const isBasic=x=>x?.marketKind==="magic"&&basicSupply.has(x.magicId);
function validDraws(s){
 const rows=s?.gear?.houseMerchantDraws;
 if(rows==null)return true;
 if(!Array.isArray(rows)||rows.length>2000)return false;
 const seen=new Set(),offered=new Set();
 for(const x of rows){
  if(!x||typeof x.shopId!=="string"||!x.shopId||x.shopId.length>90||typeof x.encounter!=="string"||!x.encounter.trim()||x.encounter.length>120||typeof x.itemId!=="string"||!Number.isSafeInteger(x.cp)||x.cp<0||x.cp>999999999||!Array.isArray(x.pool)||x.pool.length<1||x.pool.length>435||new Set(x.pool).size!==x.pool.length||x.pool.some(id=>typeof id!=="string"||!id.startsWith("magic:")||id.length>240)||!Number.isSafeInteger(x.face)||x.face<1||x.face>x.pool.length||x.itemId!==x.pool[x.face-1]||!["offered","purchased","declined"].includes(x.status))return false;
  const key=JSON.stringify([x.shopId,x.encounter]);
  if(seen.has(key)||offered.has(x.shopId))return false;
  seen.add(key);if(x.status==="offered")offered.add(x.shopId);
 }
 return true;
}
const entries=s=>Array.isArray(s?.gear?.houseMerchantDraws)?s.gear.houseMerchantDraws:[];
const currentDraw=(s,shop)=>shop&&validDraws(s)?entries(s).findLast(x=>x.shopId===shop.id):null;
const e=x=>String(x??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function drawPool(catalog,shop){
 if(!shop?.id||!window.ShopStores5R)return [];
 return catalog.filter(x=>x.marketKind==="magic"&&!isBasic(x)&&x.minimum<99&&window.ShopStores5R.offer(x,shop)?.available).sort((a,b)=>a.id.localeCompare(b.id));
}
function draw(s,shop,catalog,encounter,confirmed,roll){
 if(!houseActive(s)||!s.gear||!shop?.id||confirmed!==true||typeof encounter!=="string"||!encounter.trim()||encounter.length>120)return {ok:false,message:"請由 DM 確認店鋪與本次遭遇"};
 if(!validDraws(s))return {ok:false,message:"抽選紀錄異常，請由 DM 核對原始存檔，不得重抽"};
 encounter=encounter.trim();
 const old=entries(s);
 if(old.length>=2000||old.some(x=>x.shopId===shop.id&&x.encounter===encounter)||currentDraw(s,shop)?.status==="offered")return {ok:false,message:"本次遭遇已抽選，或上一筆資格尚未結清"};
 const pool=drawPool(catalog,shop);
 if(!pool.length)return {ok:false,message:"沒有已核價且有庫存的抽選商品"};
 let result;
 try{
  // Use the existing dice engine even for a one-entry pool.
  const receipt=roll("1d"+pool.length);
  if(!receipt||!Number.isInteger(receipt.total)||receipt.total<1||receipt.total>pool.length)throw Error("無效抽選結果");
  const item=pool[receipt.total-1],quote=window.ShopStores5R.offer(item,shop);
  result={shopId:shop.id,encounter,itemId:item.id,cp:quote.cp,pool:pool.map(x=>x.id),face:receipt.total,status:"offered"};
 }catch(err){return {ok:false,message:err.message||"抽選未完成"}}
 s.gear={...s.gear,houseMerchantDraws:[...old,result]};
 return {ok:true,result};
}
function closeDraw(s,shop,status,itemId=null){
 const rec=currentDraw(s,shop);
 if(!houseActive(s)||!rec||rec.status!=="offered"||!["purchased","declined"].includes(status)||status==="purchased"&&itemId!==rec.itemId)return false;
 s.gear.houseMerchantDraws=entries(s).map(x=>x===rec?{...x,status}:x);
 return true;
}
function housePurchaseRestriction(s,item,shop=null){
 if(!houseActive(s)||item?.marketKind!=="magic")return "";
 if(!validDraws(s))return "抽選紀錄異常，請由 DM 核對原始存檔";
 const offer=shop&&window.ShopStores5R?.offer(item,shop);
 if(isBasic(item))return offer?.available?"":"房規：基本補給須有 DM 設定的有限庫存及售價。";
 const rec=currentDraw(s,shop);
 if(rec?.status==="offered"&&rec.itemId===item.id&&offer?.available&&offer.cp===rec.cp)return "";
 return directSetIds.has(item.magicId)?"房規：此物品不可指定購買或訂貨；可由 DM 核准冒險獎勵或魔法商人隨機抽選取得。":"房規：請先取得本次魔法商人的抽選購買資格。";
}
function drawHTML(s,catalog,shop){
 if(!houseActive(s))return "";
 if(!validDraws(s))return '<section class="shop-trading"><h3>房規魔法商人</h3><p>抽選紀錄異常，暫停抽選及魔法物品購買；保留原始紀錄供 DM 核對。</p></section>';
 if(!shop)return '<section class="shop-trading"><h3>房規魔法商人</h3><p>請先選擇 DM 設定的店鋪與庫存；通用市場不提供無限魔法物品。</p></section>';
 const rec=currentDraw(s,shop),item=rec&&catalog.find(x=>x.id===rec.itemId);
 return '<section class="shop-trading" data-house-merchant><h3>房規魔法商人 · 抽1取1</h3><p>每次 DM 核定的商人遭遇，每位角色只抽一件購買資格。不是免費贈品，也不保留跨角色庫存。已抽結果不隨重載、搜尋或拒買改變。</p>'+
 (rec?'<p>遭遇：'+e(rec.encounter)+'｜'+e(item?.n||rec.itemId)+'｜'+(rec.cp/100).toLocaleString("zh-TW")+' GP｜'+({offered:"待決定",purchased:"已購買",declined:"已放棄"}[rec.status]||"待核對")+'</p>':"")+
 (rec?.status==="offered"?'<button type="button" data-house-draw-buy>購買抽中商品</button> <button type="button" data-house-draw-decline>放棄本次資格</button>':'<button type="button" data-house-draw-start>DM 確認本次遭遇並抽選</button>')+
 '<p>現有可抽商品 '+drawPool(catalog,shop).length+' 種；基本補給依店鋪實際庫存購買。新遭遇需 DM 另行確認，不提供自動刷新。</p></section>';
}
window.ShopMarket5R=Object.freeze({tiers,names,rarity,extraGear,magic,quote,formatCp,availability,housePurchaseRestriction,houseActive,isBasic,validDraws,currentDraw,drawPool,draw,closeDraw,drawHTML});
const style=document.createElement("style");
style.textContent=".shop-settlement{padding:10px 12px;border:1px solid var(--line-soft);margin:10px 0;background:rgba(255,255,255,.13)}.shop-settlement h3{font-size:14px;margin:0 0 8px}.shop-settlement .settlement-buttons{display:flex;flex-wrap:wrap;gap:6px}.shop-settlement button{border:1px solid var(--line);background:var(--panel);color:var(--text);padding:7px 12px;min-height:40px;border-radius:4px}.shop-settlement button.active{background:var(--red);color:#fff}.shop-settlement label,.shop-settlement p,.shop-result-count{font:12px/1.65 var(--sans);color:var(--muted)}.shop-market-price{font-weight:700;margin:5px 0}.shop-market-detail{min-height:38px;margin-top:6px}@media(max-width:520px){.shop-settlement .settlement-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.shop-settlement button{min-height:44px}}";
document.head.appendChild(style);
})();