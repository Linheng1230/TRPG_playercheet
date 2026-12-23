"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),api=require("../assets/house-rules-p0-5r.js");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
function extract(name,end){
 const i=html.indexOf("function "+name+"("),j=html.indexOf(end,i);
 assert(i>=0&&j>i,name);return html.slice(i,j)
}
const hp=extract("hpTotal","\n/* ============ 步驟條"),feat=extract("featId5R","\n\nconst SKILLS");
const canonical={};new Function("globalThis",fs.readFileSync(path.join(__dirname,"..","assets/data/canonical-5r-zh-names.js"),"utf8"))(canonical);
const run=new Function("S","originFeats","finalScore","mod","houseP0Enabled","window","wowPrivateProvider5R","NAMES5R","ORIGIN_FEAT_IDENTIFIER_2024","ensureClassLevels","CLASSES",feat+"\n"+hp+"\nreturn hpTotal()");
const base={ruleset:"2024",cls:{hd:10,n:"戰士"},sp:{n:"人類"},spChoices:{},level:4,hpMode:"roll",hpRolls:{2:3,3:1,4:10}};
const calc=(s,feats,score,house=false)=>run(s,()=>feats,()=>score,n=>Math.floor((n-10)/2),()=>house,{HouseRulesP0:api},()=>null,canonical.ZIZI_5R_CANONICAL_NAMES,{"堅韌":"tough"},()=>{},[s.cls]);
assert.equal(calc({...base,level:1},[],14),12,"level 1 maximum die plus Con");
assert.equal(calc(base,[],14),32,"raw 3/1/10 + Con, no extra +1");
assert.equal(calc(base,["健壯"],14),40,"canonical Tough +2×4");
assert.equal(calc(base,["堅韌"],14),40,"legacy stored Tough");
assert.equal(calc(base,["堅韌","健壯"],14),40,"duplicate aliases do not double count");
assert.equal(calc({...base,level:3,hpMode:"avg",sp:{n:"矮人"}},["健壯"],6),25,"fixed d10=6, Con -2, dwarf +3 and Tough +6");
assert.equal(calc({...base,hpRolls:{2:1,3:2,4:3},sp:{n:"矮人"}},[],1),12,"minimum one per upgrade, dwarf separate");
assert.equal(calc({...base,hpMode:"avg"},[],16)-calc({...base,hpMode:"avg"},[],14),4,"current Con increase reapplies to all attained levels");
const house={...base,level:5,houseP0:{hp:{2:{mode:"roll",roll:{first:[1,3],extra:[1,5]}},3:{mode:"fixed"},4:{mode:"roll",roll:{first:[9],extra:null}},5:{mode:"roll",roll:{first:[1,2],extra:null}}}}};
assert.deepEqual(Object.entries(house.houseP0.hp).map(([lv,r])=>api.resolveHpEntry(10,+lv,r)),[6,6,10,3]);
assert.equal(calc(house,["健壯"],14,true),55,"house max+1/standard fixed/no duplicate");
assert.equal(calc({...base,ruleset:"2014",classLevels:{"戰士":4},hpRollsByClass:{"戰士":{2:3,3:1,4:10}}},["堅韌"],14),40,"2014 preserved prior branch");
assert.match(html,/只填骰面的原始數字.*不要加 1 或體質/);assert.match(html,/填入重擲 1 後的原始骰面/);assert.match(html,/固定值不另加 1/);
assert.match(html,/data-hplv="\$\{lv\}".*aria-describedby="hp-roll-instruction-5r"/);
console.log("PASS actual hpTotal and HouseRules receipts, stable Tough aliases, raw/fixed/Con/dwarf/minimum, 2014 preservation");
