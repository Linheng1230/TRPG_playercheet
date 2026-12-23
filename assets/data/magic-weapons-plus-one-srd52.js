// SRD 5.2.1 pp. 91, 207, 253: weapon +1, separate paid base and crafting materials.
// Only reviewed bases supported by the native weapon calculator are projected.
(function(root){
"use strict";
const rows=Object.freeze([
 ["longsword","長劍","Longsword",1500,"鐵匠工具","M",3],
 ["dagger","匕首","Dagger",200,"鐵匠工具","M",1],
 ["rapier","刺劍","Rapier",2500,"鐵匠工具","M",2],
 ["greatsword","巨劍","Greatsword",5000,"鐵匠工具","M",6],
 ["quarterstaff","木杖","Quarterstaff",20,"木雕工具","M",4],
 ["longbow","長弓","Longbow",5000,"木雕工具","R",2],
 ["hand-crossbow","手弩","Hand Crossbow",7500,"木雕工具","R",3],
 ["whip","鞭","Whip",200,"皮匠工具","M",3],
 ["light-hammer","輕錘","Light Hammer",200,"鐵匠工具","M",2],
 ["battleaxe","戰斧","Battleaxe",1000,"鐵匠工具","M",4],
 ["flail","連枷","Flail",1000,"鐵匠工具","M",2],
 ["glaive","長柄斧","Glaive",2000,"鐵匠工具","M",6],
 ["greataxe","巨斧","Greataxe",3000,"鐵匠工具","M",7],
 ["halberd","戟","Halberd",2000,"鐵匠工具","M",6],
 ["lance","騎槍","Lance",1000,"鐵匠工具","M",6],
 ["maul","巨錘","Maul",1000,"鐵匠工具","M",10],
 ["shortsword","短劍","Shortsword",1000,"鐵匠工具","M",2],
 ["heavy-crossbow","重弩","Heavy Crossbow",5000,"木雕工具","R",18],
 ["blowgun","吹箭筒","Blowgun",1000,"木雕工具","R",1],
 ["greatclub","巨棒","Greatclub",20,"木雕工具","M",10],
 ["handaxe","手斧","Handaxe",500,"鐵匠工具","M",2],
 ["javelin","標槍","Javelin",50,"鐵匠工具","M",2],
 ["mace","釘頭錘","Mace",500,"鐵匠工具","M",4],
 ["light-crossbow","輕弩","Light Crossbow",2500,"木雕工具","R",5],
 ["shortbow","短弓","Shortbow",2500,"木雕工具","R",2],
 ["morningstar","晨星","Morningstar",1500,"鐵匠工具","M",4],
 ["pike","長槍","Pike",500,"鐵匠工具","M",18],
 ["scimitar","彎刀","Scimitar",2500,"鐵匠工具","M",3],
 ["trident","三叉戟","Trident",500,"鐵匠工具","M",4],
 ["warhammer","戰錘","Warhammer",1500,"鐵匠工具","M",5],
 ["war-pick","戰鎬","War Pick",500,"鐵匠工具","M",2]
].map(([slug,baseName,english,baseCp,tool,type,weightLb])=>Object.freeze({slug,baseName,english,baseCp,tool,type,weightLb,id:"weapon-plus-1-"+slug+"|srd52",recipeId:"srd52.weapon-plus-1-"+slug,paidId:"srd52.paid-base.weapon-plus-1-"+slug,name:baseName+" +1"})));
const find=id=>rows.find(x=>x.id===id)||highRows.find(x=>x.id===id);
const supported=s=>s?.ruleset==="2024"&&!(s.dlcId==="wow-2026"||s.wowClassId||s.wowSpecializationId||s.wowProvider||s.spChoices?.wowOriginId);
const bodyZh="使用這把魔法武器進行攻擊時，攻擊檢定和傷害擲骰均獲得 +1 加值。";
const items=Object.freeze(rows.map(x=>Object.freeze({id:x.id,name:"+1 "+x.english,source:"SRD52",page:253,type:x.type,rarity:"uncommon",attunement:false,attunementText:"",baseItem:x.slug+"|xphb",baseEquipmentId:"w:"+x.baseName,charges:null,bonusAc:null,bonusWeapon:"+1",bonusSpellAttack:null,bonusSpellSaveDc:null,sections:Object.freeze([Object.freeze({h:"",t:"Attacks made with this magic weapon gain +1 to their attack and damage rolls."})])})));
const zh=Object.freeze(Object.fromEntries(rows.map(x=>[x.id,Object.freeze({nameZh:x.name,bodyZh,attunementTextZh:"不需同調",sectionsZh:Object.freeze([Object.freeze({h:"",t:bodyZh})])})])));
// SRD 5.2.1 pp. 91–94, 207, 210: +1 body armor only, no shield tool assumption.
const armorRows=Object.freeze([
 ["padded-armor","襯墊甲","Padded Armor",500,"織布工具","LA",8],
 ["leather-armor","皮甲","Leather Armor",1000,"皮匠工具","LA",10],
 ["studded-leather-armor","鑲釘皮甲","Studded Leather Armor",4500,"皮匠工具","LA",13],
 ["hide-armor","獸皮甲","Hide Armor",1000,"皮匠工具","MA",12],
 ["chain-shirt","鍊甲衫","Chain Shirt",5000,"鐵匠工具","MA",20],
 ["scale-mail","鱗甲","Scale Mail",5000,"鐵匠工具","MA",45],
 ["breastplate","胸甲","Breastplate",40000,"鐵匠工具","MA",20],
 ["half-plate","半身板甲","Half Plate Armor",75000,"鐵匠工具","MA",40],
 ["ring-mail","環甲","Ring Mail",3000,"鐵匠工具","HA",40],
 ["chain-mail","鍊甲","Chain Mail",7500,"鐵匠工具","HA",55],
 ["splint-armor","板條甲","Splint Armor",20000,"鐵匠工具","HA",60],
 ["plate-armor","全身板甲","Plate Armor",150000,"鐵匠工具","HA",65]
].map(([slug,baseName,english,baseCp,tool,type,weightLb])=>Object.freeze({slug,baseName,english,baseCp,tool,type,weightLb,id:"armor-plus-1-"+slug+"|srd52",recipeId:"srd52.armor-plus-1-"+slug,paidId:"srd52.paid-base.armor-plus-1-"+slug,name:baseName+" +1"})));
const armorFind=id=>armorRows.find(x=>x.id===id)||highArmorRows.find(x=>x.id===id);
const armorBodyZh="穿著這件魔法護甲時，你的護甲等級（AC）獲得 +1 加值。";
const armorItems=Object.freeze(armorRows.map(x=>Object.freeze({id:x.id,name:"+1 "+x.english,source:"SRD52",page:210,type:x.type,rarity:"rare",attunement:false,attunementText:"",baseItem:x.slug+"|xphb",baseEquipmentId:"a:"+x.baseName,charges:null,bonusAc:"+1",bonusWeapon:null,bonusSpellAttack:null,bonusSpellSaveDc:null,sections:Object.freeze([Object.freeze({h:"",t:"While wearing this magic armor, you gain a +1 bonus to Armor Class."})])})));
const armorZh=Object.freeze(Object.fromEntries(armorRows.map(x=>[x.id,Object.freeze({nameZh:x.name,bodyZh:armorBodyZh,attunementTextZh:"不需同調",sectionsZh:Object.freeze([Object.freeze({h:"",t:armorBodyZh})])})])));
// SRD 5.2.1 pp. 205–207, 253. Tier-specific paid base IDs preserve +1 saves.
const weaponTiers=Object.freeze([Object.freeze({bonus:2,rarity:"rare",hours:400,rawGp:2000,saleGp:4000}),Object.freeze({bonus:3,rarity:"veryRare",hours:1000,rawGp:20000,saleGp:40000})]);
const highRows=Object.freeze(weaponTiers.flatMap(t=>rows.map(x=>Object.freeze({...x,...t,id:"weapon-plus-"+t.bonus+"-"+x.slug+"|srd52",recipeId:"srd52.weapon-plus-"+t.bonus+"-"+x.slug,paidId:"srd52.paid-base.weapon-plus-"+t.bonus+"-"+x.slug,name:x.baseName+" +"+t.bonus}))));
const highItems=Object.freeze(highRows.map(x=>Object.freeze({id:x.id,name:"+"+x.bonus+" "+x.english,source:"SRD52",page:253,type:x.type,rarity:x.rarity==="veryRare"?"very rare":x.rarity,attunement:false,attunementText:"",baseItem:x.slug+"|xphb",baseEquipmentId:"w:"+x.baseName,charges:null,bonusAc:null,bonusWeapon:"+"+x.bonus,bonusSpellAttack:null,bonusSpellSaveDc:null,sections:Object.freeze([Object.freeze({h:"",t:"Attacks made with this magic weapon gain +"+x.bonus+" to their attack and damage rolls."})])})));
const highZh=Object.freeze(Object.fromEntries(highRows.map(x=>{const bodyZh="使用這把魔法武器進行攻擊時，攻擊檢定和傷害擲骰均獲得 +"+x.bonus+" 加值。";return [x.id,Object.freeze({nameZh:x.name,bodyZh,attunementTextZh:"不需同調",sectionsZh:Object.freeze([Object.freeze({h:"",t:bodyZh})])})]})));
// SRD 5.2.1 pp. 205–207, 210. Body armor only; shield tool choice is separate.
const armorTiers=Object.freeze([Object.freeze({bonus:2,rarity:"veryRare",hours:1000,rawGp:20000,saleGp:40000}),Object.freeze({bonus:3,rarity:"legendary",hours:2000,rawGp:100000,saleGp:200000})]);
const highArmorRows=Object.freeze(armorTiers.flatMap(t=>armorRows.map(x=>Object.freeze({...x,...t,id:"armor-plus-"+t.bonus+"-"+x.slug+"|srd52",recipeId:"srd52.armor-plus-"+t.bonus+"-"+x.slug,paidId:"srd52.paid-base.armor-plus-"+t.bonus+"-"+x.slug,name:x.baseName+" +"+t.bonus}))));
const highArmorItems=Object.freeze(highArmorRows.map(x=>Object.freeze({id:x.id,name:"+"+x.bonus+" "+x.english,source:"SRD52",page:210,type:x.type,rarity:x.rarity==="veryRare"?"very rare":x.rarity,attunement:false,attunementText:"",baseItem:x.slug+"|xphb",baseEquipmentId:"a:"+x.baseName,charges:null,bonusAc:"+"+x.bonus,bonusWeapon:null,bonusSpellAttack:null,bonusSpellSaveDc:null,sections:Object.freeze([Object.freeze({h:"",t:"While wearing this magic armor, you gain a +"+x.bonus+" bonus to Armor Class."})])})));
const highArmorZh=Object.freeze(Object.fromEntries(highArmorRows.map(x=>{const bodyZh="穿著這件魔法護甲時，你的護甲等級（AC）獲得 +"+x.bonus+" 加值。";return [x.id,Object.freeze({nameZh:x.name,bodyZh,attunementTextZh:"不需同調",sectionsZh:Object.freeze([Object.freeze({h:"",t:bodyZh})])})]})));
const api=Object.freeze({rows,find,supported,items,zh,armorRows,armorFind,armorItems,armorZh,weaponTiers,highRows,highItems,highZh,armorTiers,highArmorRows,highArmorItems,highArmorZh});
if(typeof module==="object"&&module.exports)module.exports=api;
else{root.SRD52PlusOneWeapons=api;if(Array.isArray(root.ZIZI_5R_MAGIC_ITEMS))root.ZIZI_5R_MAGIC_ITEMS=Object.freeze([...root.ZIZI_5R_MAGIC_ITEMS,...items,...armorItems,...highItems,...highArmorItems]);if(root.ZIZI_5R_MAGIC_ITEMS_ZH)root.ZIZI_5R_MAGIC_ITEMS_ZH=Object.freeze({...root.ZIZI_5R_MAGIC_ITEMS_ZH,...zh,...armorZh,...highZh,...highArmorZh})}
})(typeof window==="object"?window:globalThis);
