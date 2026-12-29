"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),html=fs.readFileSync(path.join(root,"index.html"),"utf8");
function cut(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return html.slice(i,j)}
const prog=JSON.parse(vm.runInNewContext(cut("const PROG_2024=","const PHB14_FEATURES")+";JSON.stringify(PROG_2024)"));
const source=cut("const PLAY_CLASS_LIMITED_USE_META_2024=","/* 職業資源(建議值");
const factory=new Function("S","prog","activeCoreSubclass2024","pb","mod","finalScore","frInt","window","spells2024ForMode",source+";return {meta:PLAY_CLASS_LIMITED_USE_META_2024,grants:playStatusClassLimitedUseGrants2024}");
function run(cls,sub,level,flags={}){
 const selected=prog[cls].subs.find(s=>s.n===sub),S={ruleset:"2024",cls:{n:cls},level,classConfirmed:true,subConfirmed:true,play:{res:{},resMax:{}},...flags};
 const a=factory(S,()=>prog[cls],()=>selected,()=>6,x=>Math.floor((x-10)/2),()=>16,()=>3,{},()=>[]);
 const before=JSON.stringify(S.play),keys=a.grants().map(x=>x.k),after=JSON.stringify(S.play);
 return {keys,before,after,meta:a.meta};
}
const metas=run("法師","咒法系",20).meta;
let tested=0;const checked=new Set();
for(const [cls,sub,feature,lv,id] of metas){
 if(!prog[cls]?.subs.some(x=>x.expansion2024&&x.n===sub))continue;
 const key="class-use:2024:"+[cls,sub,id].map(encodeURIComponent).join("|");
 const confirmed=run(cls,sub,lv);
 assert(confirmed.keys.includes(key),cls+"/"+sub+"/"+feature+" confirmed grant missing");
 for(const flags of [{subConfirmed:false},{classConfirmed:false},{classConfirmed:false,subConfirmed:false},{subConfirmed:undefined}]){
   const preview=run(cls,sub,lv,{...flags,play:{res:{[key]:7},resMax:{[key]:9}}});
   assert(!preview.keys.includes(key),cls+"/"+sub+"/"+feature+" preview issued an unconfirmed resource");
   const before=JSON.parse(preview.before),after=JSON.parse(preview.after);
   assert.equal(after.res[key],before.res[key],"preview must not alter retained resource count");
   assert.equal(after.resMax[key],before.resMax[key],"preview must not alter retained resource cap");
 }
 assert(!run(cls,sub,lv-1).keys.includes(key),"resource granted before feature level");
 assert(!run(cls,sub,lv,{ruleset:"2014"}).keys.includes(key),"2014 isolation");
 tested++;checked.add(cls+"/"+sub);
}
assert(tested>=20&&checked.size>=10,"expansion resource coverage regressed");
// Class-only grants keep the existing path while the subclass is previewed.
const core="class-use:2024:"+["法師","",""].map(encodeURIComponent).slice(0,2).join("|")+"|";
assert.deepEqual(run("法師","咒法系",20,{subConfirmed:false}).keys.filter(k=>k.startsWith(core)),run("法師","咒法系",20).keys.filter(k=>k.startsWith(core)));
// The Arcane Archer's displayed DC profile is also a gameplay projection, not a preview grant.
const profileSource=cut("function playStatusSpellcasting()","function playStatusResourceCanonicalRule");
const scionCombatSource=cut("function scionCombatDeity()","function scionSpell()");
const profileFactory=new Function("S","castInfo","castingProfiles2014","finalScore","pb","frInt","spellAttackBonus","spellfireCrown","mod","wowOriginCastProfile5R","activeCoreSubclass2024","scionDeity",scionCombatSource+profileSource+";return playStatusSpellcasting()");
function profile(flags={},level=3,sub="奧術射手",ci=null,deity=null){
 const S={ruleset:"2024",level,cls:{n:ci?.name||"戰士"},classConfirmed:true,subConfirmed:true,...flags};
 return profileFactory(S,()=>ci,()=>[],()=>16,()=>2,()=>3,()=>5,()=>false,x=>Math.floor((x-10)/2),()=>null,()=>({n:sub,expansion2024:true}),()=>deity);
}
assert.deepEqual(profile(),[{name:"奧術射手",dc:13,abilityLabel:"智力",abilityMod:3,attack:5}]);
for(const flags of [{subConfirmed:false},{classConfirmed:false},{subConfirmed:false,classConfirmed:false},{subConfirmed:undefined}])assert.deepEqual(profile(flags),[],"unconfirmed Arcane Archer profile");
assert.deepEqual(profile({},2),[]);
assert.deepEqual(profile({},3,"其他子職業"),[]);
assert.equal(profile({subConfirmed:false},3,"其他子職業",{name:"術士",ability:"魅力"})[0].name,"術士");
for(const deity of ["巴爾","班恩","米爾寇"]){
 assert.deepEqual(profile({},3,"三神後裔",null,deity),[{name:"恐怖信誓",dc:13,abilityLabel:"智力",abilityMod:3,attack:5}]);
 for(const flags of [{subConfirmed:false},{classConfirmed:false},{classConfirmed:false,subConfirmed:false},{subConfirmed:undefined}])assert.deepEqual(profile(flags,3,"三神後裔",null,deity),[],"unconfirmed Scion profile");
}
console.log(JSON.stringify({pass:true,expansionResourceRows:tested,subclassesWithIndependentResources:checked.size}));
