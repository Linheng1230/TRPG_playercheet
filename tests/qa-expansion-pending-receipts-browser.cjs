"use strict";
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const PDFLib=require("../assets/vendor/pdf-lib.min.js");
const root=path.resolve(__dirname,"..");
const mime={".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".html":"text/html",".json":"application/json",".pdf":"application/pdf",".otf":"font/otf",".png":"image/png",".svg":"image/svg"};
const server=http.createServer((req,res)=>{
 const p=path.resolve(root,decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/+/, "")||"index.html");
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404).end();return}
 res.setHeader("Content-Type",mime[path.extname(p)]||"application/octet-stream");fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
 const browser=await chromium.launch({headless:true,...(process.env.QA_BROWSER_CHANNEL?{channel:process.env.QA_BROWSER_CHANNEL}:{})});
 try{
 const ctx=await browser.newContext({acceptDownloads:true,viewport:{width:1440,height:900}});
 const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));page.on("dialog",d=>d.accept().catch(()=>{}));
 await page.goto("http://127.0.0.1:"+server.address().port+"/index.html?view=creator",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>typeof exportOfficialCharacterSheet==="function"&&typeof deserialize==="function");
 const ids=["frhof-2025/qa-pending-origin","frhof-2025/qa-pending-general","frhof-2025/qa-pending-boon"];
 const receipt=(feat,slot,level)=>({t:"feat",feat,expansion:{v:1,revision:"a".repeat(64),mode:"2024",slot,acquiredLevel:level,choices:{},knownAtAcquisition:{}}});
 const result=await page.evaluate(({ids,o,g,b})=>{
  document.querySelector("#rulesetModal")?.classList.remove("open");
  resetAll();S.ruleset="2024";syncRulesetUI();
  S.cls=CLASSES[0];S.level=19;S.classLevels={[S.cls.n]:19};
  S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024.find(x=>!originFeatChoiceSpec2024(x.feat));
  S.base={str:13,dex:12,con:14,int:13,wis:17,cha:11};
  document.getElementById("fName").value="QA pending receipts";
  const base=serialize(),before={feat:featAbilityMap(),boon:boonAbilityMap()};
  const imported={...base,asi:{...base.asi,4:g},originFeatChoices:{...base.originFeatChoices,background:o},boon:b.feat,boonChoices:b};
  deserialize(imported);
  const saved=serialize();
  return {before,after:{feat:featAbilityMap(),boon:boonAbilityMap()},general:saved.asi["4"],origin:saved.originFeatChoices.background,boon:saved.boonChoices,boonName:saved.boon};
 },{ids,o:receipt(ids[0],"origin",1),g:receipt(ids[1],"general",4),b:receipt(ids[2],"boon",19)});
 assert.deepEqual(result.before,result.after,"pending receipts cannot grant ASI");
 assert.equal(result.general.feat,ids[1]);assert.equal(result.origin.feat,ids[0]);assert.equal(result.boon.feat,ids[2]);
 const waiting=page.waitForEvent("download",{timeout:90000});await page.evaluate(()=>exportOfficialCharacterSheet());const dl=await waiting;
 const file=await dl.path(),doc=await PDFLib.PDFDocument.load(fs.readFileSync(file)),form=doc.getForm();
 const featFields=form.getFields().filter(x=>x.getName()==="feat-trat"||x.getName().startsWith("5r-appendix-feat-trat-"));
 const all=featFields.map(x=>x.getText?.()||"").join("\n").replace(/\s+/g,"");
 for(const id of ids)assert(all.includes(id),"PDF missing preserved source ID "+id+" fields="+featFields.map(x=>x.getName()).join(","));
 assert(all.includes("未套用擴充專長效果"),"PDF must label pending as inactive");
 const fit=await page.evaluate(()=>window.__lastPdfFitReport?.feats);assert(fit&&!fit.overflow,"feat PDF overflow");
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({status:"PASS_PENDING_PDF_RECEIPTS",ids,sourceReceiptsRetained:true,boonName:result.boonName,asiUnchanged:true,pdfFields:featFields.length,overflow:fit.overflow,production:false}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
