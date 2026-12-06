/** Source-bound private rune adapter. No Foundry arbitrary path execution.
 * Weapon names are not instance identifiers. An ambiguous/changed roster is HOLD
 * until a GM explicitly re-identifies the same weapon; no silent transfer.
 */
export function wowRuneCompositePair(p){return p?.ok===true&&((p.manifestSha===MANIFEST&&p.contentBundleSha===BUNDLE)||(p.manifestSha==="60888faf3ff3a61d165d4cf24d06a4d0c1b2a707cc927003e2a3585f458a6800"&&p.contentBundleSha==="dd1c5c1077fdfcb2ced55b91cf463cca13b7821ba5a88a900185312d23e789db"));}
const KEY="wowRuneforging2024", BUNDLE="c4efd34806854335ee67704858a99a4acabb16a48ea02c919f4230c0df6526f4", MANIFEST="7ed0a70f5ec816e2b8a41c64a1c76d61f608db36fdf706cd60eeb4a44e50a1cc";
const R={
 blood:{id:"wowpdnBloodRune0",spell:"wowsplVampirBloo",activity:"sUNVCHKaQ94BNlRW",effects:["E0nE8riNFi1f6WnC"],source:"16ac5f072c005dfb754399ba845b4d76b4872739dd651c6ef3151865c88e745e",translation:"5aa7d0cc6db56e09d87bb6a36714d07166fecec7a7b18632b6747eb9f82f7b98"},
 frost:{id:"wowpdnFrostRune0",spell:"wowsplChainsIce0",activity:"7oyJncBI4PNMaATP",effects:["M9RpWHGYNGG4ZViA","9JanX6cbIjUflbDU"],source:"369aae537b1097e4140db564ffbb4e74aef5aa76c9c3f85dbb473201f5942002",translation:"88ed5393616ee5077fb8755bf80992d53671bc09ac48410943927c5abeb3e8a3"},
 unholy:{id:"wowpdnUnholyRune",spell:"wowsplScourgStri",activity:"2xxUD3d3XVBTYPrM",effects:["1fdYNXvWrWnU95oh","uYsyuJHKNPg1Uf7O","Xc39klnvKrYqP9OY"],source:"e34e8994acc69225fe7df1fa4afe7192fe496a052645cbe9ab2677f529b7c8c3",translation:"a379405e8756eff70ee199aa8e7006efbedaee90c6bfe07a18f9b9369c1a61e3"}
};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const owned=(p,id,pack)=>{const r=p?.contentBundle?.records?.[id],q=p?.manifest?.records?.[id];return r?.id===id&&r.pack===pack&&q?.pack===pack&&r.sourceSha===q.sourceSha&&r.translationSha===q.translationSha&&q.semantic==="PASS"&&q.mechanics==="PASS"&&q.nativeMapping==="PASS"?r:null;};
export function runeBinding(p,s){
 if(!wowRuneCompositePair(p)||!s?.id||s.ruleset!=="2024"||s.wowClassId!=="death-knight"||!["death-knight.blood","death-knight.frost","death-knight.unholy"].includes(s.wowSpecializationId)||s.classConfirmed!==true||s.subConfirmed!==true||!integer(s.level,3,20)||!s.play)return null;
 const dep=p.contentBundle?.runeDependency,par=owned(p,"wowpdnRuneforgin","classes"),table=owned(p,"wowpdnSpellsOath","classes"),choice=par?.mechanics?.advancement?.["1dQxDNM5YTY0GSwn"],all=table?.mechanics?.advancement?.hrfs3770IWP7OkZy;
 if(dep?.schemaVersion!==1||dep.releaseAllowed!==false||dep.qualificationSHA!=="a9bbca3ede64769431fedb4465ab5f6c3bb2a6d1197fe826099bdce6ff8a663f"||dep.sourcePayloadSHA!=="6fe1620abe4eed80e9701d8b1ec9904c50b827d3d6a5cf5caf0a8e09eac67348"||Object.keys(dep.records||{}).length!==3||Object.keys(dep.rows||{}).length!==3||choice?.type!=="ItemChoice"||choice.configuration?.choices?.["3"]?.count!==1||choice.configuration.choices["3"].replacement!==false||!same(choice.configuration.pool.map(x=>x.uuid),Object.values(R).map(x=>"Compendium.dnd-world-warcraft.classes.Item."+x.id))||all?.type!=="ItemGrant"||all.level!==3||all.configuration?.spell?.prepared!==2||!same(all.configuration.items.map(x=>x.uuid),["Compendium.dnd-world-warcraft.spells.Item.wowsplDeathGrip0"])||!owned(p,"wowsplDeathGrip0","spells"))return null;
 for(let n=4;n<=20;n++)if(choice.configuration.choices[String(n)]?.replacement!==true)return null;
 for(const [key,x] of Object.entries(R)){
 const r=dep.records[x.id],q=dep.rows[x.id],g=r?.mechanics?.advancement?.hrfs3770IWP7OkZy,a=r?.mechanics?.activities?.[x.activity],e=r?.nativeEffects;
 if(!r||r.id!==x.id||r.pack!=="classes"||r.sourceSha!==x.source||r.translationSha!==x.translation||q?.sourceSha!==x.source||q?.translationSha!==x.translation||q?.spellId!==x.spell||!same(q.effectIds,x.effects)||!same(r.effects,x.effects)||!same(e?.map(y=>y._id),x.effects)||g?.type!=="ItemGrant"||g.level!==3||g.configuration?.spell?.prepared!==2||!same(g.configuration.items.map(y=>y.uuid),["Compendium.dnd-world-warcraft.spells.Item."+x.spell])||!owned(p,x.spell,"spells")||a?.type!=="enchant"||a.activation?.type!=="longRest"||a.restrictions?.type!=="weapon"||!same(a.restrictions.categories,["simpleM","martialM"])||a.effects?.[0]?._id!==x.effects[0]||e[0].type!=="enchantment"||e[0].disabled!==true||e[0].transfer!==false)return null;
 const changes=e[0].system?.changes||[];if(!changes.some(y=>y.key==="name"&&y.type==="override")||!changes.some(y=>y.key==="system.description.value"&&y.type==="override"))return null;
 if(key==="blood"){const h=r.mechanics.activities.GywJM2bbPgq2a5Cz;if(h?.healing?.custom?.formula!=="@abilities.cha.mod + @classes.paladin.levels"||h.healing.types?.[0]!=="temphp"||h.consumption?.spellSlot!==false)return null;}
 if(key!=="blood"){const type=key==="frost"?"cold":"necrotic",bonus=key==="frost"?"1d4[cold]":"max(1, @abilities.cha.mod)[necrotic]",mastery=e.at(-1);if(!changes.some(y=>y.type==="dnd5e.bonus"&&y.value===bonus)||!changes.some(y=>y.type==="dnd5e.damage.ignore.resistance"&&y.value===type)||mastery.transfer!==true||mastery.disabled!==false||!mastery.system.changes.some(y=>y.type==="dnd5e.damage.ignore.resistance"&&y.value===type))return null;}
 if(key==="unholy"&&!e[1].system.changes.some(y=>y.key==="save"&&y.value==="-1d6"))return null;
 }
 return {records:dep.records,all:owned(p,"wowsplDeathGrip0","spells"),identity:{characterId:s.id,campaignId:p.campaignId,revision:p.revision,manifestSha:p.manifestSha,bundleSha:p.contentBundleSha}};
}
function roster(s){const a=s?.gear?.weapons;return Array.isArray(a)&&a.every(x=>typeof x==="string"&&x.length>0&&x.length<=100)?JSON.stringify(a):null;}
function uniqueWeapon(s,name){return typeof name==="string"&&Array.isArray(s?.gear?.weapons)&&s.gear.weapons.filter(x=>x===name).length===1;}
export function runeState(p,s){
 const b=runeBinding(p,s);if(!b)return null;const x=s.play[KEY];if(x==null)return {choice:null,choiceLevel:0,inscribed:null,restOpportunity:false};
 if(!x.identity||!same(x.identity,b.identity)||!Object.hasOwn(R,x.choice)&&x.choice!==null||!integer(x.choiceLevel,0,s.level)||typeof x.restOpportunity!=="boolean"||x.choice===null&&x.choiceLevel!==0||x.choice!==null&&x.choiceLevel<3)return null;
 const i=x.inscribed;if(i!==null&&(!i||!Object.hasOwn(R,i.rune)||typeof i.weapon!=="string"||typeof i.roster!=="string"||i.rune!==x.choice))return null;
 return x;
}
function saveState(p,s,x){s.play[KEY]={...x,identity:runeBinding(p,s).identity};}
export function runeInscription(p,s){const x=runeState(p,s),i=x?.inscribed;return i&&i.roster===roster(s)&&uniqueWeapon(s,i.weapon)?{...i,name:runeBinding(p,s).records[R[i.rune].id].name}:null;}
function bloodTHP(s,cha){if(!integer(cha,-10,10)||!integer(s.level,3,20))return false;const old=s.play.thp??0;if(!integer(old,0,100000))return false;s.play.thp=Math.max(old,Math.max(0,cha+s.level));return true;}
export function chooseRune(p,s,key,{confirmed=false,heldSameWeapon=false,cha=null}={}){
 const x=runeState(p,s);if(!x||confirmed!==true||!Object.hasOwn(R,key)||x.choice===key||x.choiceLevel===s.level)return false;
 const current=runeInscription(p,s);
 if(x.inscribed&&(!current||heldSameWeapon!==true))return false; // level-up replacement only on same, identified weapon
 if(current&&key==="blood"&&!bloodTHP(s,cha))return false;
 saveState(p,s,{...x,choice:key,choiceLevel:s.level,inscribed:current?{rune:key,weapon:current.weapon,roster:current.roster}:null});
 return true;
}
export function runeLongRest(p,s,cha){
 const x=runeState(p,s);if(!x)return false;
 if(runeInscription(p,s)?.rune==="blood"&&!bloodTHP(s,cha))return false;
 saveState(p,s,{...x,restOpportunity:true});return true;
}
export function inscribeRune(p,s,weapon,{confirmed=false,melee=false,held=false,cha=null}={}){
 const x=runeState(p,s);if(!x||!x.choice||!x.restOpportunity||confirmed!==true||melee!==true||held!==true||!uniqueWeapon(s,weapon)||!roster(s))return false;
 if(x.choice==="blood"&&!bloodTHP(s,cha))return false;
 saveState(p,s,{...x,restOpportunity:false,inscribed:{rune:x.choice,weapon,roster:roster(s)}});return true;
}
export function reidentifyRune(p,s,{confirmedSameWeapon=false,melee=false}={}){
 const x=runeState(p,s);if(!x?.inscribed||confirmedSameWeapon!==true||melee!==true||!uniqueWeapon(s,x.inscribed.weapon)||runeInscription(p,s))return false;
 saveState(p,s,{...x,inscribed:{...x.inscribed,roster:roster(s)}});return true;
}
export function runePreparedRecords(p,s){
 const b=runeBinding(p,s);if(!b)return [];
 const i=runeInscription(p,s);return i?[b.all,owned(p,R[i.rune].spell,"spells")]:[b.all];
}
export function runeEffectFacts(p,s){const i=runeInscription(p,s);if(!i)return [];const b=runeBinding(p,s),r=b.records[R[i.rune].id];return r.nativeEffects.map(e=>({id:e._id,name:e.name,weapon:i.weapon,mode:e.type==="enchantment"?"WEAPON_MARKER":e._id==="uYsyuJHKNPg1Uf7O"?"MANUAL_CURSE":"MANUAL_DAMAGE_CONTEXT"}));}
export function runeBloodKill(p,s,{confirmed=false,held=false,enemy=false,reducedToZero=false,cha=null}={}){
 return runeInscription(p,s)?.rune==="blood"&&confirmed===true&&held===true&&enemy===true&&reducedToZero===true&&bloodTHP(s,cha);
}
/** One declared event. Actual target, wielding, damage source and turn remain GM-owned.
 * Curse is an existing Runic Power resolution, never a second independent modifier.
 */
export function runeDamage(p,s,e){
 const i=runeInscription(p,s);if(!i||!e||e.confirmed!==true||e.held!==true||!["weapon","paladinSpell","paladinFeature","other"].includes(e.source)||!["cold","necrotic","other"].includes(e.damageType))return null;
 const active=i.rune==="frost"||i.rune==="unholy",type=i.rune==="frost"?"cold":"necrotic",ignoreResistance=active&&e.source!=="other"&&e.damageType===type;
 let extra=null;
 if(i.rune==="frost"&&e.source==="weapon"&&e.hit===true&&e.lightExtraAttack===true){if(!integer(e.d4,1,4))return null;extra={type:"cold",amount:e.d4};}
 if(i.rune==="unholy"&&e.source==="weapon"&&e.hit===true&&e.firstHitThisTurn===true&&e.inscribedWeapon===true&&e.heavy===true){if(!integer(e.cha,-10,10))return null;extra={type:"necrotic",amount:Math.max(1,e.cha)};}
 return {ignoreResistance,extra,manual:true};
}
export function runeCurse(p,s,e){
 if(runeInscription(p,s)?.rune!=="unholy"||e?.confirmed!==true||e.runeStrike!==true||e.channelDivinitySpent!==true||e.active!==true||e.nextSave!==true||!integer(e.total,-100,100)||!integer(e.d6,1,6))return null;
 return {total:e.total-e.d6,clear:true,sharedEffect:"RWosyNQfzazbrwZj",manual:true};
}
export const runeStateKey=KEY;
