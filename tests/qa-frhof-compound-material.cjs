const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),material=require("../assets/spell-material-5r.js"),raw=fs.readFileSync(path.join(__dirname,"../assets/data/spell-expansions-2024-candidate.js"),"utf8"),rows=JSON.parse(raw.match(/const EXPANSION_ROWS_2024=(.*);/)[1]);
const lookup=id=>({tuple:rows.find(x=>x[0].endsWith(id))});
const hom=lookup("deryans-helpful-homunculi").tuple;
const req=material.requirement(hom);
assert.equal(req.kind,"compound","Deryan must be manual compound material, never a combined auto-deducted tool bundle");
assert(req.manual);assert(req.detail.includes("不消耗工具"));
const state={gear:{materials:{sample:{10000:1}},materialLog:[]}};
const before=JSON.stringify(state.gear.materials);
assert(!material.cast(state,hom,{castId:"a",confirmed:true}).ok);
assert.equal(JSON.stringify(state.gear.materials),before);
assert(material.cast(state,hom,{castId:"b",confirmed:true,manualConfirmed:true}).ok);
assert.equal(JSON.stringify(state.gear.materials),before);
for(const [key,label,cost,consume] of [["death-armor","縞瑪瑙",5000,true],["laerals-silver-lance","銀別針",25000,false],["alustriels-mooncloak","月長石",5000,false],["songals-elemental-suffusion","珍珠",10000,false],["elminsters-effulgent-spheres","蛋白石",100000,false]]){
 const r=material.requirement(lookup(key).tuple);assert.equal(r.label,label);assert.equal(r.costCp,cost);assert.equal(r.consumed,consume);
}
console.log("FRHoF materials: 1 manual compound no deduction; 5 clean priced labels and prices PASS");
