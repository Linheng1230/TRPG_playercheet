const assert=require("node:assert/strict"),R=require("../assets/starting-resources-5r.js");
for(let lv=1;lv<=20;lv++){const b=R.budget(lv);assert.equal(b.slots.length,lv===1?0:lv<=4?1:lv<=10?2:lv<=16?6:10);assert.equal(R.gold(lv,1),b.base+b.multiplier);assert.equal(R.gold(lv,10),b.base+b.multiplier*10)}
assert.equal(R.recommended("Ranger"),"armaments");assert.equal(R.recommended("遊俠"),"armaments");assert.equal(R.theme(4),"relics");
assert.throws(()=>R.budget(21));assert.throws(()=>R.gold(5,0));assert.throws(()=>R.theme(5));
const items=[{id:"c",rarity:"common"},{id:"staff-of-the-python|xdmg",rarity:"uncommon"}];
const faces=R.compileTable([{min:1,max:100,id:items[1].id}],"uncommon",items);for(let i=1;i<=100;i++)assert.equal(R.lookup(faces,i),items[1].id);
assert.deepEqual(R.lookup(R.compileTable([{min:1,max:100,ids:[items[1].id,"alt"]}],"uncommon",[...items,{id:"alt",rarity:"uncommon"}]),100),[items[1].id,"alt"]);
assert.throws(()=>R.compileTable([{min:1,max:99,id:items[1].id}],"uncommon",items));assert.throws(()=>R.compileTable([{min:1,max:100,id:"c"}],"uncommon",items));assert.throws(()=>R.compileTable([{min:1,max:100,id:items[1].id},{min:100,max:100,id:items[1].id}],"uncommon",items));
const s={ruleset:"2024",level:5,cls:{n:"Ranger"},gear:{gold:{gp:12,pp:1,sp:3,cp:2},magicItems:[]}};
const add=(d,id)=>{d.gear.magicItems.push({id,qty:1});return {ok:true}};
const p={d10:5,ids:items.map(x=>x.id)};
assert.equal(R.grant(s,p,items,add).ok,true);assert.equal(s.gear.gold.gp,637);assert.equal(s.gear.gold.pp,1);assert.equal(s.gear.magicItems.length,2);assert.equal(R.grant(JSON.parse(JSON.stringify(s)),p,items,add).ok,false);assert.equal(R.grant(s,p,items,add).ok,false);
const bad={ruleset:"2024",level:5,cls:{},gear:{gold:{gp:0},magicItems:[]}};const old=JSON.stringify(bad);assert.equal(R.grant(bad,p,items,()=>({ok:false})).ok,false);assert.equal(JSON.stringify(bad),old);assert.equal(R.grant({...bad,ruleset:"2014"},p,items,add).ok,false);
const profile=require("../assets/house-rules-p0-5r.js").PROFILE;
const house={ruleset:"2024",houseP0:{profile}};
const potion={id:R.potionId,rarity:"common"};
const houseItems=[...items,potion];
for(let lv=1;lv<=20;lv++){
 const [base,mult]=lv===1?[0,0]:lv<=4?[50,10]:lv<=9?[500,25]:lv<=16?[5000,250]:[20000,250];
 const b=R.budget(lv,house);assert.equal(b.base,base);assert.equal(b.multiplier,mult);
 assert.equal(R.gold(lv,1,house),base+mult);assert.equal(R.gold(lv,10,house),base+10*mult);
 assert.deepEqual(b.slots,R.budget(lv).slots);
}
const fresh=(level)=>({...house,level,cls:{n:"戰士"},gear:{gold:{gp:12,pp:1,sp:0,cp:0},magicItems:[],startingResourcesDraft2024:{houseProfile:profile,d10:5}}});
const one=fresh(1);assert(R.grant(one,{ids:[]},houseItems,add).ok);assert.equal(one.gear.gold.gp,12);assert.equal(one.gear.startingResources2024.giftPotionId,R.potionId);assert.deepEqual(one.gear.magicItems,[{id:R.potionId,qty:1}]);
const low=fresh(3);assert.equal(R.grant(low,{d10:10,ids:["c"]},houseItems,add).ok,false);assert(R.grant(low,{d10:5,ids:["c"]},houseItems,add).ok);assert.equal(low.gear.gold.gp,112);assert.deepEqual(low.gear.magicItems.map(x=>x.id),["c",R.potionId]);low.level=5;assert.equal(R.grant(low,p,houseItems,add).ok,false);
const rollback=fresh(3),copy=JSON.stringify(rollback);assert.equal(R.grant(rollback,{d10:5,ids:["c"]},houseItems,(d,id)=>id===R.potionId?{ok:false}:add(d,id)).ok,false);assert.equal(JSON.stringify(rollback),copy);
assert.equal(R.grant(fresh(3),{d10:5,ids:["c"]},items,add).ok,false);
assert.equal(R.gold(3,5,{...house,ruleset:"2014"}),0);
console.log("PASS house starting grant: Lv1 potion, all tier boundaries, canonical potion, once-only locked D10, official slots unchanged, atomic rollback");
console.log("PASS: level bands 1–20, dice bounds, theme, complete D100 coverage, atomic grant and reload duplicate prevention");
