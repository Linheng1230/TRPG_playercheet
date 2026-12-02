"use strict";
const assert=require("node:assert/strict");
const api=require("../assets/google-sheet-sync-5r.js");
const who={accountKey:"qa-owner",characterId:"qa-char"};
const snapshot={name:"=1+1",player:"QA",hp:31,currentHP:23,tempHP:4,ac:{total:19},initiative:-1,speed:35,passive:14,proficiency:3,
 abilities:["str","dex","con","int","wis","cha"].map((key,i)=>({key,score:[18,8,16,10,14,12][i],mod:[4,-1,3,0,2,1][i],save:[7,-1,4,1,5,2][i],proficient:[true,false,false,false,true,false][i]}))};
const plan=api.planCore({snapshot,identity:who,revision:2,mainSheetId:2050592502,dataSheetId:214});
assert.equal(plan.readyForLive,false);
assert.equal(plan.expected.length,34);
assert.equal(plan.requests.length,35);
const req=plan.requests[0].updateCells;
assert.equal(req.rows[0].values[1].userEnteredValue.stringValue,api.VERSION);
assert.equal(req.rows[3].values[1].userEnteredValue.numberValue,2);
assert.deepEqual(plan.requests[1].updateCells.rows[0].values[0].userEnteredValue,{stringValue:"=1+1"});
for(const p of plan.requests)assert.equal(p.updateCells.fields,"userEnteredValue");
const values=Object.fromEntries(plan.expected.map(x=>[x.cell,x.value]));
assert.equal(values.AN27,19);
assert.equal(values.W15,7);assert.equal(values.W17,4);assert.equal(values.AA27,31);
assert.equal(api.verifyCore(plan,values).ok,true);
assert.equal(api.verifyCore(plan,{...values,AN27:18}).ok,false);
const missing={...values};delete missing.W15;assert.equal(api.verifyCore(plan,missing).ok,false);
assert.throws(()=>api.planCore({snapshot:{...snapshot,abilities:snapshot.abilities.slice(1)},identity:who,revision:2,mainSheetId:1,dataSheetId:2}),/Incomplete/);
assert.throws(()=>api.planCore({snapshot:{...snapshot,ac:{total:"19"}},identity:who,revision:2,mainSheetId:1,dataSheetId:2}),/Invalid/);
assert.throws(()=>api.planCore({snapshot,identity:{accountKey:"",characterId:"x"},revision:2,mainSheetId:1,dataSheetId:2}),/identity/);
assert.throws(()=>api.planCore({snapshot,identity:who,revision:2,mainSheetId:1,dataSheetId:1}),/binding/);
const file={id:"qa-sheet",mimeType:"application/vnd.google-apps.spreadsheet",trashed:false,capabilities:{canEdit:true},appProperties:{dnd5rAccount:"qa-owner",dnd5rCharacter:"qa-char",dnd5rRevision:"2"}};
assert.deepEqual(api.selectLinkedFile([file],who,"template"),{id:"qa-sheet",revision:"2"});
assert.equal(api.selectLinkedFile([file],{...who,accountKey:"other"},"template"),null);
assert.equal(api.selectLinkedFile([] ,who,"template"),null);
assert.throws(()=>api.selectLinkedFile([file,{...file,id:"duplicate"}],who,"template"),/Multiple/);
assert.throws(()=>api.selectLinkedFile([file],who,"qa-sheet"),/cannot/);
assert.throws(()=>api.selectLinkedFile([{...file,capabilities:{canEdit:false}}],who,"template"),/cannot/);
assert.throws(()=>api.selectLinkedFile([{...file,trashed:true}],who,"template"),/cannot/);
const next=api.planCore({snapshot:{...snapshot,ac:{total:20},currentHP:10},identity:who,revision:3,mainSheetId:2050592502,dataSheetId:214});
assert.equal(api.selectLinkedFile([file],next.identity,"template").id,"qa-sheet");
assert.equal(next.expected.find(x=>x.cell==="AN27").value,20);
assert.equal(next.expected.find(x=>x.cell==="X27").value,10);
console.log("PASS core preview: 34 canonical cells, typed values, missing/divergent readback, owner/identity, duplicate/template/read-only rejection and same-file next revision; no network writes.");

async function verifyActualCollector(){
 const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url");
 const root=path.resolve(__dirname,"..");
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(pathToFileURL(path.join(root,"index.html")).href,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof renderFinal==="function"&&typeof acInfo==="function");
  const original=fs.readFileSync(path.join(root,"assets/character-sheet-xlsx-export.js"),"utf8");
  const marker="window.__exactWorkbookMapQA=mapCharacter;";
  assert(original.includes(marker),"existing collector hook changed; recheck source");
  // Test-only injection: reuse the exact original collector, no independent rule maths.
  await page.evaluate(src=>{const el=document.createElement("script");el.textContent=src;document.head.append(el);el.remove()},original.replace(marker,marker+"window.__qaGoogleCollector=ensureExportData;"));
  const fixtures=await page.evaluate(()=>{
   const out=[];
   for(const edition of ["2024","2014"])for(const cls of ["聖武士","法師","戰士"]){
    resetState();S.ruleset=edition;syncRulesetUI();S.cls=CLASSES.find(c=>c.n===cls);S.level=5;S.classLevels={[cls]:5};S.sub=null;
    S.base={str:16,dex:12,con:14,int:16,wis:10,cha:14};
    S.bg=(edition==="2024"?BACKGROUNDS_2024:BACKGROUNDS_2014)[0];S.sp=(edition==="2024"?SPECIES_2024:SPECIES_2014)[0];
    S.gear.armor="";S.gear.shield=false;
    S.play.hp=null;S.play.hpMax=null;S.play.thp=3;
    document.getElementById("fName").value="QA Sheets "+edition+" "+cls;
    renderFinal();
    S.play.hp=Math.max(1,hpTotal()-4);renderFinal();
    const d=window.__qaGoogleCollector();
    const snap=JSON.parse(JSON.stringify(d));
    const stat=[...document.querySelectorAll("#finalSheet .fs-statrow .stat-box .sv")].map(e=>e.textContent);
    const abs=[...document.querySelectorAll("#finalSheet .fs-abrow .ab-box")].map(e=>({score:e.querySelector(".as-score").textContent.match(/\d+/)?.[0],mod:e.querySelector(".am").textContent,save:e.querySelector(".as-save").textContent.match(/豁免\s*([+-]?\d+)/)?.[1]}));
    out.push({edition,cls,snap,stat,abs});
   }
   return out;
  });
  for(const x of fixtures){
   const v=Object.fromEntries(api.coreValues(x.snap).map(r=>[r.cell,r.value]));
   const num=s=>Number(String(s).replace(/[^0-9+-]/g,""));
   assert.equal(v.X27,Number(x.stat[0].split("/")[0].trim()));
   assert.equal(v.AA27,Number(x.stat[0].split("/")[1].trim()));
   for(const [cell,i] of [["AN27",1],["AI27",2],["AY18",3],["C47",4],["C46",5]])assert.equal(v[cell],num(x.stat[i]),x.edition+" "+x.cls+" "+cell);
   for(let i=0;i<6;i++){assert.equal(v["G"+(15+i)],num(x.abs[i].score));assert.equal(v["J"+(15+i)],num(x.abs[i].mod));assert.equal(v["W"+(15+i)],num(x.abs[i].save));}
  }
  console.log("PASS actual browser canonical collector vs rendered sheet: "+fixtures.length+" class/edition fixtures × 25 numeric comparisons; no OAuth or Google write");
 }finally{await browser.close();}
}
if(process.argv.includes("--browser"))verifyActualCollector().catch(e=>{console.error(e);process.exitCode=1});
