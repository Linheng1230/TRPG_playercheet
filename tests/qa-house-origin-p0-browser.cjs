"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
  const file=path.resolve(root,"."+pathname);
  if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error("404");
  res.setHeader("Content-Type",types[path.extname(file)]||"application/octet-stream");
  fs.createReadStream(file).pipe(res);
 }catch(_){res.writeHead(404);res.end("not found")}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const targetURL=process.env.QA_URL||"http://127.0.0.1:"+server.address().port+"/index.html";
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(targetURL,{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>typeof window.HouseOriginRepeatPolicy5R==="object"&&typeof window.HouseRulesP0==="object");
   const actual=await page.evaluate(()=>{
    resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="戰士");S.level=1;S.classLevels={"戰士":1};
    S.bg=BACKGROUNDS.find(x=>x.feat==="警覺")||null;
    S.spChoices.hFeat="";S.method="double-ordered";
    const row={dice:[2,2,2,2],value:6},group=Array.from({length:6},()=>({...row,dice:row.dice.slice()}));
    S.houseP0={profile:HouseRulesP0.PROFILE,groups:[group,group],choice:0,hp:{},compensation:{"house-compensation-1":"法術新手(牧師)"}};
    for(const k of ["str","dex","con","int","wis","cha"])S.base[k]=6;
    const magic=houseCompensationOptions(),p0=HouseRulesP0.validateCompensationSelections;
    const m={magic,magicAllowed:magic.includes("法術新手(法師)"),sameListBlocked:!magic.includes("法術新手(牧師)")};
    S.houseP0.compensation={"house-compensation-1":"多才多藝"};
    const skilled=houseCompensationOptions();
    return {...m,skilledAllowed:skilled.includes("多才多藝"),skilled,slotCount:houseP0Entitlement().compensation};
   });
   assert.equal(actual.slotCount,2,"two legal compensation slots");
   assert(actual.magicAllowed,"different Magic Initiate spell list must remain selectable: "+JSON.stringify(actual));
   assert(actual.sameListBlocked,"same Magic Initiate spell list must be excluded");
   assert(actual.skilledAllowed,"Skilled must be repeatable: "+JSON.stringify(actual));
   const endToEnd=await page.evaluate(()=>{
     const first="house-compensation-1",second="house-compensation-2";
     S.houseP0.compensation={[first]:"法術新手(牧師)",[second]:"法術新手(法師)"};
     S.featSpells=S.featSpells||{};
     for(const [slot,feat] of Object.entries(S.houseP0.compensation)){
       const def=featSpellDef(feat),st={};
       for(const pk of def.picks){
         const opts=typeof pk.opts==="function"?pk.opts(st):pk.opts;
         st[pk.k]=pk.k==="ab"?"智力":opts.find(x=>pk.k!=="c2"||x!==st.c1);
       }
       S.featSpells["oghouse"+slot]=st;
     }
     const fullMagicRows=houseCompensationRows().length;
     const magicGrantedSpells=featGrantedSpells().length;
     const magicSaved=JSON.parse(JSON.stringify(serialize()));
     const magicValid=!!validateHouseP0Save(magicSaved);
     const magicReload=deserialize(magicSaved).ok;
     S.houseP0.compensation={[first]:"多才多藝",[second]:"多才多藝"};
     const all=ALL_SKILLS.slice(0,6);
     S.originFeatChoices={[first]:{feat:"多才多藝",picks:all.slice(0,3)},[second]:{feat:"多才多藝",picks:all.slice(3,6)}};
     const active=houseCompensationRows().length;
     const skilledSaved=JSON.parse(JSON.stringify(serialize()));
     const skilledValid=!!validateHouseP0Save(skilledSaved);
     const skilledReload=deserialize(skilledSaved).ok;
     const roundtripPicks=all.every((name,i)=>{
       const v=S.originFeatChoices[i<3?first:second];
       return v?.picks?.includes(name);
     });
     let duplicateRejected=false;
     const invalid=JSON.parse(JSON.stringify(skilledSaved));
     invalid.houseP0.compensation[second]="警覺";
     try{validateHouseP0Save(invalid)}catch{duplicateRejected=true}
     return {magicValid,magicReload,fullMagicRows,magicGrantedSpells,skilledValid,skilledReload,active,roundtripPicks,duplicateRejected};
   });
   assert(endToEnd.magicGrantedSpells>=2,JSON.stringify(endToEnd));
   assert.deepEqual({...endToEnd,magicGrantedSpells:2},{magicValid:true,magicReload:true,fullMagicRows:2,magicGrantedSpells:2,skilledValid:true,skilledReload:true,active:2,roundtripPicks:true,duplicateRejected:true},"house Origin grants must retain two independent receipts");
   assert.equal(errors.length,0,JSON.stringify(errors));
   console.log("PASS origin repeated-list and Skilled options "+width+"px");
   await page.close();
  }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
