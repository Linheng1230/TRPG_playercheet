"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{try{const file=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error("404");res.setHeader("Content-Type",types[path.extname(file)]||"application/octet-stream");fs.createReadStream(file).pipe(res)}catch(e){res.writeHead(404);res.end("not found")}});
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const browser=await chromium.launch({headless:true});
 try{for(const width of [320,390,1440]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto("http://127.0.0.1:"+server.address().port+"/index.html",{waitUntil:"domcontentloaded"});
 const actual=await page.evaluate(()=>{
  resetState();S.ruleset="2024";syncRulesetUI();
  S.cls=CLASSES.find(x=>x.n==="戰士");S.classConfirmed=true;S.classLevels={"戰士":1};S.level=1;
  S.method="array";go(2);renderMethod();
  const official=houseP0CanEnable();
  S.dlcId="wow-2026";S.wowClassId="monk";renderMethod();
  const canEnable=houseP0CanEnable(),shown=!document.getElementById("houseP0Mode").hidden;
  S.dlcId=null;S.wowClassId=null;
  S.houseP0={profile:HouseRulesP0.PROFILE,groups:null,choice:null,hp:{},compensation:{}};
  const saved=JSON.parse(JSON.stringify(serialize()));
  let validOfficial=false,acceptsMixed=false;try{validateHouseP0Save(saved);validOfficial=true}catch{}
  saved.dlcId="wow-2026";saved.wowClassId="monk";
  try{validateHouseP0Save(saved);acceptsMixed=true}catch{}
  const wowLegacy={...saved,v:10,method:"array",houseP0:undefined};
  let acceptsWowWithoutHouse=false;try{acceptsWowWithoutHouse=validateHouseP0Save(wowLegacy)===null}catch{}
  const originMixed={...saved,dlcId:undefined,wowClassId:undefined,spChoices:{wowOriginId:"elf:wowsptBloodElf00"}};
  let acceptsOriginMixed=false;try{validateHouseP0Save(originMixed);acceptsOriginMixed=true}catch{}
  S.houseP0=null;S.wowClassId=null;S.dlcId=null;S.ruleset="2014";syncRulesetUI();renderMethod();
  const legacyCanEnable=houseP0CanEnable(),legacyShown=!document.getElementById("houseP0Mode").hidden;
  return {official,canEnable,shown,validOfficial,acceptsMixed,acceptsOriginMixed,acceptsWowWithoutHouse,legacyCanEnable,legacyShown,saveVersion:saved.v,profile:saved.houseP0?.profile};
 });
 assert.equal(actual.official,true,"official 2024 opt-in must remain available: "+JSON.stringify(actual));
 assert.equal(actual.validOfficial,true,"ordinary House v12 must remain valid: "+JSON.stringify(actual));
 assert.equal(actual.canEnable,false,"WoW character must NOT see House opt-in as available: "+JSON.stringify(actual));
 assert.equal(actual.shown,false,"WoW mode must not show 5R House selector: "+JSON.stringify(actual));
 assert.equal(actual.acceptsMixed,false,"WoW+House v12 mixed save must fail closed: "+JSON.stringify(actual));
 assert.equal(actual.acceptsOriginMixed,false,"WoW Origin + House v12 mixed save must fail closed: "+JSON.stringify(actual));
 assert.equal(actual.acceptsWowWithoutHouse,true,"WoW v10 without House profile must remain readable: "+JSON.stringify(actual));
 assert.equal(actual.legacyCanEnable,false,"2014 character cannot opt into 2024 House: "+JSON.stringify(actual));
 assert.equal(actual.legacyShown,false,"2014 character must not show House selector: "+JSON.stringify(actual));
 assert.deepEqual(errors,[]);
 console.log("PASS "+width+" 2014/2024/WoW House opt-in and save mode isolation");
 await page.close();
 }}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
