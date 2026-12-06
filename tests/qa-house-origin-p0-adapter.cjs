"use strict";
const assert=require("node:assert/strict");
const h=require("../assets/house-rules-p0-5r.js");
const origin=require("../assets/house-origin-repeat-policy-5r.js");
const a="house-compensation-1",b="house-compensation-2";
function passes(label,v){assert.deepEqual(h.validateCompensationSelections(v,2),v); console.log("PASS "+label)}
function rejects(label,v){assert.throws(()=>h.validateCompensationSelections(v,2));console.log("PASS reject "+label)}
passes("distinct Magic Initiate spell lists are both legitimate", {[a]:"法術新手(牧師)",[b]:"法術新手(法師)"});
passes("Skilled is repeatable when independently granted", {[a]:"多才多藝",[b]:"多才多藝"});
rejects("duplicate Magic Initiate list", {[a]:"法術新手(法師)",[b]:"法術新手(法師)"});
rejects("duplicate nonrepeatable Origin feat", {[a]:"警覺",[b]:"警覺"});
assert.equal(origin.eligible([{source:a,feat:"法術新手(法師)"}],"法術新手(牧師)").ok,true);
console.log("HOUSE ORIGIN P0 ADAPTER CONTRACT PASS");
