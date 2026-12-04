import assert from "node:assert/strict";
import {inspectWowPrivateEquipmentManifest as inspect,WOW_ITEM_SOURCE_SHA256 as source,WOW_ITEM_TRANSLATION_SHA256 as translation} from "../assets/wow-dlc-private-equipment-contract.mjs";
const hash="1".repeat(64);
const items=Array.from({length:35},(_,i)=>{const id="wowItem"+String(i).padStart(10,"0");const kind=i<11?"weapon":i<23?"equipment":"consumable";return {
 id,uuid:"Compendium.dnd-world-warcraft.items.Item."+id,kind,sourceItemSha:hash,
 translationDescriptionSha:hash,nativeMetadataSha:hash,requiresAttunement:i<14,
 baseItemId:kind==="weapon"?"longsword":null,fixedMagicBonus:kind==="weapon"?3:null,
 websitePriceGp:null,referenceOnly:true,autoGrant:false,autoEffects:false,marketPurchasable:false
};});
const m={schemaVersion:1,dlcId:"wow-2026",pack:"dnd-world-warcraft.items",sourceSnapshotSha:source,
 translationSnapshotSha:translation,count:35,items};
let checks=0;
function good(x){const a=inspect(x);assert.equal(a.ok,true);assert.equal(a.importable,false);assert.equal(a.playable,false);checks++;}
function bad(x){const a=inspect(x);assert.equal(a.ok,false);assert.equal(a.importable,false);assert.equal(a.playable,false);checks++;}
const change=(f)=>{const x=structuredClone(m);f(x);return x;};
good(m);
bad(change(x=>x.items[0].name="Synthetic unauthorized name"));
bad(change(x=>x.items[0].description="paid"));
bad(change(x=>x.items[0].effectChanges=[]));
bad(change(x=>x.items[0].sourceItemSha="invalid"));
bad(change(x=>x.items[0].websitePriceGp=0));
bad(change(x=>x.items[0].referenceOnly=false));
bad(change(x=>x.items[0].autoGrant=true));
bad(change(x=>x.items[0].autoEffects=true));
bad(change(x=>x.items[0].marketPurchasable=true));
bad(change(x=>x.items[0].uuid=x.items[1].uuid));
bad(change(x=>x.items[0].id=x.items[1].id));
bad(change(x=>x.items[0].fixedMagicBonus=4));
bad(change(x=>x.items[0].baseItemId=null));
bad(change(x=>x.items[0].requiresAttunement="yes"));
bad(change(x=>x.sourceSnapshotSha="0".repeat(64)));
bad(change(x=>x.translationSnapshotSha="0".repeat(64)));
bad(change(x=>x.items=x.items.slice(1)));
bad(change(x=>x.items[0].kind="renown"));
bad(change(x=>x.items[0].prose={foo:"private"}));
bad(change(x=>x.items[0].rules={foo:"private"}));
bad(change(x=>x.pack="dnd-players-handbook.items"));
bad(change(x=>x.schemaVersion=2));
bad(change(x=>x.items[0].nativeMetadataSha="0"));
bad(change(x=>x.items[0].fixedMagicBonus=1.5));
bad(change(x=>x.items[0].baseItemId="long sword"));
bad(change(x=>{x.items[0].sourceItemSha="0".repeat(64);x.items[0].autoEffects=true;}));
good(structuredClone(m));
console.log("WOW_PRIVATE_EQUIPMENT_METADATA_CONTRACT_PASS",checks);
