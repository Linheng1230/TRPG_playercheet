/* Targeted warlock familiar tests, no browser dependencies. */
const fs=require("fs"),vm=require("vm"),assert=require("assert"),path=require("path");
const root=path.resolve(__dirname,"..");
const doc={events:{},createElement:()=>({textContent:""}),head:{appendChild(){}},addEventListener(type,cb){this.events[type]=cb}};
const ctx={document:doc,window:{},console,confirm:()=>true};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root,"assets/data/creatures-5r.js"),"utf8"),ctx);
vm.runInContext(fs.readFileSync(path.join(root,"assets/data/creatures-5r-zh.js"),"utf8"),ctx);
vm.runInContext(fs.readFileSync(path.join(root,"assets/warlock-familiar-5r.js"),"utf8"),ctx);
const wf=ctx.window.WarlockFamiliar;
const owl=ctx.window.ZIZI_5R_CREATURES.find(x=>x.name==="Owl");
const imp=ctx.window.ZIZI_5R_CREATURES.find(x=>x.name==="Imp");
assert(owl&&imp,"canonical owl and imp exist");
ctx.validInvocationsSet2024=()=>new Set();
const s={ruleset:"2024",cls:{n:"邪術師"},familiar:null};
assert(!wf.permission(s),"warlock without Pact of Chain cannot use specials");
assert(wf.eligible(owl,false),"normal owl is eligible");
assert(!wf.eligible(imp,false),"special imp unavailable without Pact of Chain");
assert(!wf.candidates(false).some(x=>x.name==="Imp"),"no special candidates for Tome");
ctx.validInvocationsSet2024=()=>new Set(["鎖鏈之契"]);
assert(wf.permission(s),"chain invocation unlocks special form");
assert(wf.eligible(imp,true),"imp eligible with chain");
assert(["Imp","Pseudodragon","Quasit","Skeleton","Slaad Tadpole","Sphinx of Wonder","Sprite","Venomous Snake"].every(name=>wf.candidates(true).some(x=>x.name===name)),"all eight special forms available");
assert(!wf.hasInvestment(s),"investment not automatic");
ctx.validInvocationsSet2024=()=>new Set(["鎖鏈之契","鎖鏈大師之資"]);
assert(wf.hasInvestment(s),"investment only when selected");
s.familiar={creatureId:owl.id,spirit:"fey",notes:"偵查",status:"present"};
const save=JSON.parse(JSON.stringify(s.familiar));
assert.deepStrictEqual(JSON.parse(JSON.stringify(wf.normalize(save))),save,"JSON round trip");
assert.strictEqual(wf.normalize({creatureId:"invalid"}),null,"unknown creature rejected");
assert.strictEqual(wf.normalize(null),null,"old save absent familiar valid");
const legacy=wf.normalize({...save,nickname:"小羽"});
assert(!Object.prototype.hasOwnProperty.call(legacy,"nickname"),"legacy nickname must not survive normalization");
assert.deepStrictEqual(JSON.parse(JSON.stringify(legacy)),save,"legacy save retains other familiar fields");
assert(!wf.permission({...s,ruleset:"2014"}),"2014 feature branch isolated");
assert(!wf.permission({...s,cls:{n:"法師"}}),"other class cannot gain chain");
const html=wf.render(s);
assert(html.includes("貓頭鷹")&&html.includes("Owl")&&html.includes("100 呎")&&html.includes("鎖鏈大師之資"),"rendered bilingual species and mechanics");
assert(!html.includes("暱稱")&&!html.includes("data-wf-edit=\"nickname\"")&&!html.includes("小羽"),"nickname not rendered");
assert(!html.includes("data-wf-choose=\"not-present\""),"no nonexistent creature");

const necro={ruleset:"2024",cls:{n:"法師"},level:3,subConfirmed:true,familiar:null};
ctx.S=necro;ctx.frSubclass=(cls,sub,lv)=>ctx.S.cls.n===cls&&ctx.S.level>=lv&&sub==="死靈系";
const zombie=ctx.window.ZIZI_5R_CREATURES.find(x=>x.id==="zombie|xmm"),skeleton=ctx.window.ZIZI_5R_CREATURES.find(x=>x.id==="skeleton|xmm");
assert(zombie&&skeleton);
assert(wf.render(necro).includes('data-wf-choose="zombie|xmm"'),"confirmed Necromancer may choose Zombie");
assert(wf.render(necro).includes('data-wf-choose="skeleton|xmm"'));
assert(!wf.render(necro).includes('data-wf-choose="imp|xmm"'));
assert(wf.isStoredEligible(zombie,necro,{creatureId:zombie.id,necroFamiliar:true,spirit:"undead"}));
const record=wf.normalize({creatureId:zombie.id,necroFamiliar:true,spirit:"fey",status:"present"});
assert.equal(record.spirit,"undead");assert.equal(record.necroFamiliar,true);
assert.equal(wf.normalize({creatureId:owl.id,necroFamiliar:true,spirit:"undead"}),null,"special marker cannot convert arbitrary creatures");
necro.familiar=record;assert.match(wf.selectedStats(necro),/不死生物.*放棄一次攻擊.*反應/s);
for(const state of [{level:2},{subConfirmed:false},{dlcId:"wow"},{ruleset:"2014"}]){
 const v={...necro,...state};ctx.S=v;assert.equal(wf.isStoredEligible(zombie,v,record),false);assert.equal(wf.selectedStats(v),"");
}
ctx.S=necro;assert(!wf.eligible(zombie,true),"Pact of Chain still cannot choose Zombie");
const undeadOwl=wf.normalize({creatureId:owl.id,spirit:"undead",status:"present"});
assert.equal(undeadOwl.spirit,"undead","Necromancer may choose ordinary animal shape with Undead type");
assert(!undeadOwl.necroFamiliar,"normal beast form is not a special skeleton/zombie");
assert.equal(wf.normalize({creatureId:imp.id,spirit:"undead",status:"present"}),null,"non-beast chain forms cannot acquire Undead type");
necro.familiar=undeadOwl;
assert(wf.isStoredEligible(owl,necro,undeadOwl));
assert.match(wf.selectedStats(necro),/不死生物.*放棄一次攻擊.*反應/s);
assert(wf.render(necro).includes('data-wf-spirit="undead"'),"ordinary familiar may change to the fourth type");
for(const state of [{level:2},{subConfirmed:false},{cls:{n:"邪術師"}},{dlcId:"wow"},{wowClassId:"mage"},{ruleset:"2014"}]){
 const v={...necro,...state};ctx.S=v;assert(!wf.isStoredEligible(owl,v,undeadOwl));assert.equal(wf.selectedStats(v),"");
 assert(!wf.render(v).includes('data-wf-spirit="undead"'));
}
ctx.S=necro;necro.familiar={...undeadOwl,spirit:"fey"};
assert.match(wf.selectedStats(necro),/放棄一次攻擊.*反應/s,"Necromancer attack exception applies to every familiar type");
assert.equal(wf.normalize({...undeadOwl,wildCompanion:true}).spirit,"fey","Druid's Wild Companion remains Fey");
const druid={ruleset:"2024",cls:{n:"德魯伊"},level:2,familiar:wf.normalize({...undeadOwl,wildCompanion:true})};
assert.equal(wf.isStoredEligible(owl,druid),true);
for(const override of [{level:1},{cls:{n:"法師"}},{ruleset:"2014"},{dlcId:"wow"},{wowClassId:"mage"}]){
 const v={...druid,...override};assert.equal(wf.isStoredEligible(owl,v),false);assert.equal(wf.selectedStats(v),"");assert.equal(wf.normalize(v.familiar).wildCompanion,true);
}
assert.equal(wf.isStoredEligible(imp,druid,{creatureId:imp.id,spirit:"fey",wildCompanion:true}),false);
assert.equal(wf.isStoredEligible(owl,druid,{creatureId:owl.id,spirit:"undead",wildCompanion:true}),false);
console.log("PASS qa-warlock-familiar: permission, 8 options, investment, owl, legacy, JSON, 2014 isolation, render");
