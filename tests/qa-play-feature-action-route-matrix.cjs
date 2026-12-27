"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:["--no-sandbox"]});
try{const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on("pageerror",e=>errors.push(e.message));
const url=process.env.QA_URL||"http://127.0.0.1:18868/index.html?view=creator";
await p.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof renderPlayStatusTab==="function");
const result=await p.evaluate(()=>{
 const exact={"au-archer-arrow-use":"action","fr-genie-wish":"reaction","rthw-phantom-capture":"reaction","rthw-inquiry-question":"action","rthw-wrath-retaliation":"reaction"};
 const report={classes:0,subclasses:0,cards:0,unique:[],unmapped:[],errors:[]},found=new Set(),unmapped=new Set();
 for(const cls of CLASSES){const prog=PROG_2024[cls.n];if(!prog?.subs?.length)continue;report.classes++;
  for(let sub=0;sub<prog.subs.length;sub++){
   try{
    for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");
    resetAll();S.ruleset="2024";syncRulesetUI();S.cls=cls;S.level=20;S.classLevels={[cls.n]:20};S.classConfirmed=true;S.sub=sub;S.subConfirmed=true;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];
    S.base={str:16,dex:16,con:16,int:16,wis:16,cha:16};go(11);report.subclasses++;
    for(const card of document.querySelectorAll("#psActions [data-ps-feature-route]")){
     const key=card.dataset.psFeatureRoute,group=card.closest("[data-ps-action-group]")?.dataset.psActionGroup,v=NATIVE_FEATURE_ACTION_ROUTES_5R[key],rows=Array.isArray(v[0])?v:[v];
     if(!rows.some(x=>x[0]===group)||exact[key]&&exact[key]!==group)throw Error("wrong group "+key);
     const id=card.querySelector("[data-ps-jump]")?.dataset.psJump,target=document.getElementById(id);
     if(!target||target.dataset.psAction!==key)throw Error("not actual native control "+key);
     found.add(key);report.cards++;
    }
    for(const button of document.querySelectorAll("#psResources button[data-ps-action]")){
     const key=button.dataset.psAction;if(/^(fr-|au-|rthw-|frhof-|expansion-feat-|magical-cunning)/.test(key)&&!NATIVE_FEATURE_ACTION_ROUTES_5R[key])unmapped.add(key);
    }
   }catch(e){report.errors.push([cls.n,prog.subs[sub]?.n,e.message]);}
  }
 }
 report.unique=[...found].sort();report.unmapped=[...unmapped].sort();return report;
});
console.log("EXPANDED_FEATURE_ROUTES",JSON.stringify(result));assert.equal(result.classes,12);assert(result.subclasses>=48);assert(result.unique.length>=25);assert.deepEqual(result.errors,[]);assert.deepEqual(result.unmapped,[],"every exposed native class/subclass feature control has an explicit category");assert.deepEqual(errors,[]);console.log("PASS feature action route matrix");
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
