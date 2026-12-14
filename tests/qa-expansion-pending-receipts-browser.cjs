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
  const imported={...base,asi:{...base.asi,4:{...g,featAb:"dex"}},spChoices:{...base.spChoices,sizeChoice:"中型",hSkill:"奧秘",hFeat:o.feat},originFeatChoices:{...base.originFeatChoices,human:o},boon:b.feat,boonAb:"str",boonChoices:b,boonConfirmed:true};
  deserialize(imported);
  const saved=serialize();
  // Recover a save made by the earlier loader which dropped the main boon ID.
  deserialize({...saved,boon:""});
  const recovered=serialize();
  renderOrigin();renderLevel();
  const pendingPanels={origin:!!document.querySelector("[data-expansion-origin-pending]"),general:!!document.querySelector("[data-expansion-pending]"),boon:!!document.querySelector("[data-expansion-boon-pending]"),originSelector:!!document.querySelector('[data-spch="hFeat"]'),boonSelector:!!document.querySelector("#boonInput")};
  const rows=playStatusSelectedFeats().filter(x=>ids.includes(x.name));
  importFeatFromReference(BOONS[0].id,"boon");
  return {before,after:{feat:featAbilityMap(),boon:boonAbilityMap()},general:recovered.asi["4"],origin:recovered.originFeatChoices.human,originName:recovered.spChoices.hFeat,boon:recovered.boonChoices,boonName:recovered.boon,boonAfterImport:S.boon,boonConfirmed:recovered.boonConfirmed,pendingPanels,rows,notice:expansionUnavailable5R};
 },{ids,o:receipt(ids[0],"origin",1),g:receipt(ids[1],"general",4),b:receipt(ids[2],"boon",19)});
 assert.deepEqual(result.before,result.after,"pending receipts cannot grant ASI");
 assert.equal(result.general.feat,ids[1]);assert.equal(result.origin.feat,ids[0]);assert.equal(result.boon.feat,ids[2]);
 assert.equal(result.originName,ids[0]);assert.equal(result.boonName,ids[2]);assert.equal(result.boonAfterImport,ids[2]);assert.equal(result.boonConfirmed,true);
 assert.deepEqual(result.pendingPanels,{origin:true,general:true,boon:true,originSelector:false,boonSelector:false});
 assert.equal(result.rows.length,3);for(const r of result.rows){assert.equal(r.full,result.notice);assert.equal(r.choices,"");}
 const waiting=page.waitForEvent("download",{timeout:90000});await page.evaluate(()=>exportOfficialCharacterSheet());const dl=await waiting;
 const file=await dl.path(),doc=await PDFLib.PDFDocument.load(fs.readFileSync(file)),form=doc.getForm();
 const featFields=form.getFields().filter(x=>x.getName()==="feat-trat"||x.getName().startsWith("5r-appendix-feat-trat-"));
 const all=featFields.map(x=>x.getText?.()||"").join("\n").replace(/\s+/g,"");
 for(const id of ids)assert.equal(all.split(id).length-1,1,"PDF missing or duplicates "+id);
 assert(all.includes("未套用擴充專長效果"),"PDF must label pending as inactive");
 const fit=await page.evaluate(()=>window.__lastPdfFitReport?.feats);assert(fit&&!fit.overflow,"feat PDF overflow");
 // A stale expansion receipt cannot block or hide a different, ordinary core feat.
 const core=await page.evaluate(()=>{
  const saved=serialize(),human=originFeatOptions().find(x=>x!==S.bg.feat&&!originFeatChoiceSpec2024(x)&&!x.startsWith("法術新手")),boon=BOONS[0].n;
  deserialize({...saved,spChoices:{...saved.spChoices,hFeat:human},boon,boonAb:"str"});
  renderOrigin();renderLevel();
  return {human,boon,actualHuman:S.spChoices.hFeat,actualBoon:S.boon,humanDisplay:canonicalFeatName5R(human),boonDisplay:canonicalFeatName5R(boon),pendingOrigin:unresolvedExpansionHuman5R(),pendingBoon:unresolvedExpansionBoon5R(),coreRows:playStatusSelectedFeats().filter(x=>x.name===human||x.name===boon).map(x=>x.name)};
 });
 assert.equal(core.actualHuman,core.human);assert.equal(core.actualBoon,core.boon);
 assert.equal(core.pendingOrigin,false);assert.equal(core.pendingBoon,false);
 assert(core.coreRows.includes(core.human)&&core.coreRows.includes(core.boon));
 const second=page.waitForEvent("download",{timeout:90000});await page.evaluate(()=>exportOfficialCharacterSheet());
 const coreDoc=await PDFLib.PDFDocument.load(fs.readFileSync(await (await second).path()));
 const coreText=coreDoc.getForm().getFields().filter(x=>x.getName()==="feat-trat"||x.getName().startsWith("5r-appendix-feat-trat-")).map(x=>x.getText?.()||"").join("").replace(/\s+/g,"");
 assert(!coreText.includes(ids[0])&&!coreText.includes(ids[2]),"stale receipt masquerades as current choice");
 assert(coreText.includes(core.humanDisplay)&&coreText.includes(core.boonDisplay),"ordinary core feats missing from PDF");
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({status:"PASS_PENDING_NATIVE_AND_PDF_RECEIPTS",ids,sourceReceiptsRetained:true,originName:result.originName,boonName:result.boonName,boonConfirmed:result.boonConfirmed,readOnlyPanels:result.pendingPanels,playCards:result.rows.length,asiUnchanged:true,pdfFields:featFields.length,overflow:fit.overflow,production:false}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
