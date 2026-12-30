"use strict";
const assert=require("node:assert/strict");
const h=require("../assets/house-rules-p0-5r.js");
const source=require("./fixtures/expected-srd52-native-equipment-prices.json");
// Independent SRD 5.2.1 price facts (CC BY 4.0), with explicit denomination ambiguity.
const rows=h.professionRecipes.filter(r=>r.mode==="official"&&r.output.kind==="equipment");
const eq=new Map(rows.map(r=>[r.id.slice(6),r]));
const mat=new Map(h.professionMaterials.map(m=>[m.id,m]));
assert.equal(source.rows.length,94);
assert.deepEqual([...eq.keys()].sort(),source.rows.map(r=>r.slug).sort());
const units={GP:100,SP:10,CP:1};
let exact=0,sourceRound=0,normalized=0;
function validCosts(r,material,fact){
 const unit=units[fact.sourceUnit];
 if(!unit||fact.sourceValue*unit!==fact.sourcePriceCp)return false;
 const cp=Math.round(material.gpValue*100),half=Math.floor(fact.sourcePriceCp/2),sourceFloor=Math.floor(fact.sourceValue/2)*unit;
 return r.hours===8*Math.ceil(fact.sourcePriceCp/1000)&&cp>0&&(cp===half||cp===sourceFloor);
}
for(const f of source.rows){
 const r=eq.get(f.slug),m=mat.get(r.ingredients[0].id);
 assert.equal(r.output.quantity,1,f.slug);
 assert.equal(r.ingredients.length,1,f.slug);
 assert.equal(r.ingredients[0].quantity,1,f.slug);
 assert(validCosts(r,m,f),f.slug+" independent SRD price/time mismatch");
 assert(!validCosts({...r,hours:r.hours+8},m,f),f.slug+" reject time drift");
 assert(!validCosts(r,{...m,gpValue:0},f),f.slug+" reject free raw materials");
 const cp=Math.round(m.gpValue*100);
 const basis=m.nativeGearPriceBasis;
 assert(basis,f.slug+" missing canonical production price basis");
 assert.equal(basis.purchaseCp,f.sourcePriceCp,f.slug+" original price parity");
 assert.equal(basis.purchaseValue*units[basis.denomination],f.sourcePriceCp);
 assert.equal(basis.materialValue*units[basis.denomination],cp);
 assert.equal(basis.materialCp,cp);
 assert.equal(basis.halfCp,Math.floor(f.sourcePriceCp/2));
 assert(cp>0&&basis.halfCp>=cp);
 if(basis.denomination!==f.sourceUnit){normalized++;assert.equal(basis.materialCp,basis.halfCp);assert.equal(Math.floor(f.sourceValue/2),0);}
 if(cp===Math.floor(f.sourcePriceCp/2))exact++;
 if(cp===Math.floor(f.sourceValue/2)*units[f.sourceUnit])sourceRound++;
}
assert.equal(exact,55);
assert.equal(sourceRound,76);
assert.equal(normalized,18);
assert.equal(exact-normalized,37);
assert.equal(h.professionMaterials.filter(m=>m.nativeGearPriceBasis).length,94);
assert.equal(new Set(h.professionMaterials.filter(m=>m.nativeGearPriceBasis).map(m=>m.id)).size,94);
console.log("PASS "+JSON.stringify({nativeEquipment:rows.length,exactHalfCP:exact,sourceDenominationFloor:sourceRound,roundingAmbiguous:rows.length-exact}));
