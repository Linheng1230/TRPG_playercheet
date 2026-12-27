'use strict';
const assert=require('node:assert/strict'),a=require('../assets/house-rules-p0-5r.js');
const r=a.professionOfficialRecipes.find(x=>x.id==='srd52.potion-of-healing');assert(r);
const args={ruleset:'2024',profile:null,totalLevel:5,proficiencyBonus:3,recipeId:r.id,toolProficiencies:r.tools,heldTools:r.tools,timeConfirmed:true,completedHours:r.hours};
const legacy={recipeId:r.id,hours:r.hours,quantity:1};
let gear={professionHistory24:[legacy],professionMaterials24:Object.fromEntries(r.ingredients.map(i=>[i.id,2*i.quantity]))};
assert(a.validateProfessionGear(gear));
function work(g){const start=a.updateProfessionWork({...args,gear:g},'start');assert(start);const next=a.updateProfessionWork({...args,gear:start,loggedHours:r.hours},'hours');assert(next);return next;}
const id1='8f44835d-8731-4bbb-9ac0-28c0c2d9f83a',id2='19541ed6-6ae0-4db6-9fa8-93bc769c1908';
let w=work(gear),before=JSON.stringify(w);
const first=a.finishProfessionWork({...args,gear:w,receiptId:id1});assert(first.ok);assert.equal(JSON.stringify(w),before);assert.deepEqual(first.gear.professionHistory24,[legacy,{...legacy,receiptId:id1}]);
assert(a.validateProfessionGear(first.gear));assert(a.professionGearModeOk(first.gear,{ruleset:'2024',profile:null}));
w=work(JSON.parse(JSON.stringify(first.gear)));before=JSON.stringify(w);
assert.equal(a.finishProfessionWork({...args,gear:w,receiptId:id1}).reason,'duplicate-receipt-id');assert.equal(JSON.stringify(w),before);
assert.equal(a.finishProfessionWork({...args,gear:w,receiptId:'invalid'}).reason,'invalid-receipt-id');assert.equal(JSON.stringify(w),before);
const second=a.finishProfessionWork({...args,gear:w,receiptId:id2});assert(second.ok);assert.deepEqual(second.gear.professionMaterials24,{});assert.deepEqual(second.gear.professionHistory24,[legacy,{...legacy,receiptId:id1},{...legacy,receiptId:id2}]);assert(a.validateProfessionGear(second.gear));assert.deepEqual(JSON.parse(JSON.stringify(second.gear)).professionHistory24,second.gear.professionHistory24);
assert(!a.validateProfessionGear({...gear,professionHistory24:[{...legacy,receiptId:id1},{...legacy,receiptId:id1}]}));assert(!a.validateProfessionGear({...gear,professionHistory24:[{...legacy,receiptId:'invalid'}]}));assert(!a.validateProfessionGear({...gear,professionHistory24:[{...legacy,receiptId:id2,gmApproved:true}]}));
const idGenerated=a.createProfessionReceiptId({getRandomValues(b){b.fill(0);return b}});assert.equal(idGenerated,'00000000-0000-4000-8000-000000000000');assert.equal(a.createProfessionReceiptId({}),null);assert.equal(a.createProfessionReceiptId({getRandomValues(){throw Error('blocked')}}),null);assert.notEqual(a.createProfessionReceiptId(),a.createProfessionReceiptId());
console.log('PASS receipt identity: legacy unmodified, two unique completions, reject duplicate/invalid/forged approval, no mutation');
