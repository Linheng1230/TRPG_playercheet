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
const find=id=>rows.find(x=>x.id===id);
const supported=s=>s?.ruleset==="2024"&&!(s.dlcId==="wow-2026"||s.wowClassId||s.wowSpecializationId||s.wowProvider||s.spChoices?.wowOriginId);
const bodyZh="使用這把魔法武器進行攻擊時，攻擊檢定和傷害擲骰均獲得 +1 加值。";
const items=Object.freeze(rows.map(x=>Object.freeze({id:x.id,name:"+1 "+x.english,source:"SRD52",page:253,type:x.type,rarity:"uncommon",attunement:false,attunementText:"",baseItem:x.slug+"|xphb",baseEquipmentId:"w:"+x.baseName,charges:null,bonusAc:null,bonusWeapon:"+1",bonusSpellAttack:null,bonusSpellSaveDc:null,sections:Object.freeze([Object.freeze({h:"",t:"Attacks made with this magic weapon gain +1 to their attack and damage rolls."})])})));
const zh=Object.freeze(Object.fromEntries(rows.map(x=>[x.id,Object.freeze({nameZh:x.name,bodyZh,attunementTextZh:"不需同調",sectionsZh:Object.freeze([Object.freeze({h:"",t:bodyZh})])})])));
const api=Object.freeze({rows,find,supported,items,zh});
if(typeof module==="object"&&module.exports)module.exports=api;
else{root.SRD52PlusOneWeapons=api;if(Array.isArray(root.ZIZI_5R_MAGIC_ITEMS))root.ZIZI_5R_MAGIC_ITEMS=Object.freeze([...root.ZIZI_5R_MAGIC_ITEMS,...items]);if(root.ZIZI_5R_MAGIC_ITEMS_ZH)root.ZIZI_5R_MAGIC_ITEMS_ZH=Object.freeze({...root.ZIZI_5R_MAGIC_ITEMS_ZH,...zh})}
})(typeof window==="object"?window:globalThis);
