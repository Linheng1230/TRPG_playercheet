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
console.log(JSON.stringify({pass:true,expansionResourceRows:tested,subclassesWithIndependentResources:checked.size}));
