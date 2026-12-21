"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const PDFLib=require(path.resolve(__dirname,"../assets/vendor/pdf-lib.min.js"));
const root=path.resolve(__dirname,"..");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2",".pdf":"application/pdf"};
const server=http.createServer((req,res)=>{
 try{const file=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error("404");res.setHeader("Content-Type",mime[path.extname(file)]||"application/octet-stream");res.setHeader("Cache-Control","no-store");fs.createReadStream(file).pipe(res)}catch(e){res.writeHead(404);res.end("not found")}
});
async function setup(page,edition){
 await page.goto("http://127.0.0.1:"+server.address().port+"/index.html?view=creator&qa=skill-state-sync",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>typeof renderSkills==="function"&&typeof S!=="undefined");
 await page.evaluate(edition=>{
  S.ruleset=edition;syncRulesetUI();
  S.cls=CLASSES.find(x=>x.n==="德魯伊");S.level=1;S.classLevels={德魯伊:1};S.sub=null;
  S.bg=(edition==="2024"?BACKGROUNDS_2024:BACKGROUNDS_2014).find(x=>x.n==="隱士");
  S.sp=(edition==="2024"?SPECIES_2024:SPECIES_2014).find(x=>x.n==="矮人");S.spChoices={};
  if(!S.cls||!S.bg||!S.sp)throw Error("Missing fixture");
  S.method="custom";S.base={str:10,dex:12,con:14,int:12,wis:20,cha:10};
  S.bonus={b1:"",b2:"",c1:"",c2:"",c3:""};S.skills=new Set();S.expertise=new Set();S.asi={};S.asiByClass={};S.originFeatChoices={};S.primalOrder=edition==="2024"?"魔法師":"";
  S.classConfirmed=true;S.spConfirmed=false;S.bgConfirmed=false;S.skillsConfirmed=false;pendingSkills=null;
  if(edition==="2014"){S.spChoices.subrace="山地矮人";S.bgChoices14={lang1:"龍語"};}
  else{S.base.wis=18;S.base.con=13;S.bonus={b2:"wis",b1:"con",c1:"",c2:"",c3:""};}
  document.querySelector("#fName").value="QA skill state "+edition;
  renderSkills();update();
  go(3);
  for(const id of ["rulesetModal","firstVisitModal","rosterModal"]){const m=document.getElementById(id);if(m){m.classList.remove("open");m.style.display="none"}}
 },edition);
}
async function values(page){
 return page.evaluate(()=>{
  renderFinal();
  const sec=[...document.querySelectorAll("#finalSheet .fs-sec")].find(x=>x.querySelector(".st")?.textContent==="技能");
  const names=["奧秘","察覺","自然"];
  const result=Object.fromEntries(names.map(n=>{
   const info=skillCheckDetails(SKILLS.find(s=>s.n===n)),li=[...sec.querySelectorAll("li")].find(x=>x.textContent.includes(n));
   return [n,{trained:info.trained,total:info.total,marker:li.textContent.trim()[0],value:li.querySelector("b").textContent.trim()}]
  }));
  return {result,selected:[...S.skills],confirmed:S.skillsConfirmed,saved:serialize().skills};
 });
}
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 try{
  for(const edition of ["2024","2014"]){
   const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
   await setup(page,edition);
   const skill=n=>page.locator('#skillGrid button[data-skill="'+n+'"]');
   const confirm=page.locator(".confirm-skills button");
   assert(await skill("醫藥").isDisabled(),"background skill cannot be selected twice");
   const plain=await values(page);
   const arc=edition==="2024"?6:1,nat=arc;
   assert.equal(plain.result["奧秘"].total,arc);
   await skill("奧秘").click();await skill("察覺").click();
   assert(await confirm.isEnabled(),"complete existing origins must be recoverable without re-selection");
   assert.equal(await confirm.innerText(),"確認背景、種族與技能");
   assert((await page.locator(".confirm-skills").innerText()).includes("背景：隱士"));
   assert.deepEqual(await page.evaluate(()=>[S.bgConfirmed,S.spConfirmed,S.skillsConfirmed]),[false,false,false]);
   // A genuine missing origin choice is not the same as a missing lock flag.
   const original=await page.evaluate(edition=>{
     const snapshot={sp:S.sp.n,spChoices:{...S.spChoices},bgChoices14:{...S.bgChoices14}};
     if(edition==="2024"){S.sp=SPECIES_2024.find(x=>x.n==="精靈");S.spChoices={eSkill:"求生",eLine:"卓爾"};}
     else S.bgChoices14={};
     renderSkills();return snapshot;
   },edition);
   assert(await confirm.isDisabled(),"incomplete origin cannot be locked");
   assert(await page.locator("#next3").isDisabled());
   await page.locator(".confirm-skills a").click();
   assert.equal(await page.locator(".step-panel.active").getAttribute("data-step"),"1","direct link goes to actual origin step");
   assert.deepEqual(await page.evaluate(()=>[...S.skills]),["奧秘","察覺"]);
   assert.deepEqual(await page.evaluate(()=>[S.bgConfirmed,S.spConfirmed,S.skillsConfirmed]),[false,false,false]);
   await page.evaluate(o=>{S.sp=SPECIES.find(x=>x.n===o.sp);S.spChoices=o.spChoices;S.bgChoices14=o.bgChoices14;go(3)},original);
   assert(await confirm.isEnabled(),"restoring complete selections restores confirmation");
   const selected=await values(page);
   assert.deepEqual(selected.selected,["奧秘","察覺"]);assert.deepEqual(selected.saved,selected.selected);assert.equal(selected.confirmed,false);
   assert.deepEqual(selected.result["奧秘"],{trained:true,total:arc+2,marker:"◆",value:"+"+(arc+2)});
   assert.deepEqual(selected.result["察覺"],{trained:true,total:7,marker:"◆",value:"+7"});
   assert.deepEqual(selected.result["自然"],{trained:false,total:nat,marker:"◇",value:"+"+nat});
   await skill("自然").click();assert.equal(await skill("自然").getAttribute("aria-pressed"),"false","no third skill");
   await skill("奧秘").click();assert.equal((await values(page)).result["奧秘"].total,arc);
   await skill("奧秘").click();
   await page.waitForTimeout(1300);
   const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))||"null"));
   assert(stored,"autosave written");assert.deepEqual(stored.skills.slice().sort(),["奧秘","察覺"].sort());assert.equal(stored.skillsConfirmed,false);
   await page.evaluate(o=>{const r=deserialize(o);if(!r.ok)throw Error(JSON.stringify(r));renderSkills();update()},stored);
   const restored=await values(page);assert.equal(restored.result["奧秘"].total,arc+2);assert.equal(restored.result["察覺"].total,7);assert.equal(restored.confirmed,false);
   assert.deepEqual(await page.evaluate(()=>[S.bgConfirmed,S.spConfirmed,S.skillsConfirmed]),[false,false,false],"reload must not silently relock explicit false flags");
   const prior=await page.evaluate(()=>{const o=serialize();return {bg:o.bg,sp:o.sp,spChoices:o.spChoices,bgChoices14:o.bgChoices14,base:o.base,bonus:o.bonus,level:o.level,id:o.id}});
   assert(await confirm.isEnabled(),"valid saved origins allow explicit combined confirmation");
   await confirm.click();
   assert.deepEqual(await page.evaluate(()=>[S.bgConfirmed,S.spConfirmed,S.skillsConfirmed]),[true,true,true]);
   assert(await page.locator("#next3").isEnabled(),"next step unblocked");
   assert.deepEqual(await page.evaluate(()=>{const o=serialize();return {bg:o.bg,sp:o.sp,spChoices:o.spChoices,bgChoices14:o.bgChoices14,base:o.base,bonus:o.bonus,level:o.level,id:o.id}}),prior);
   await page.waitForTimeout(1300);
   await page.reload({waitUntil:"networkidle"});
   if(await page.locator("#rulesetModal.open").isVisible())await page.locator("#closeRuleset").click();
   await page.evaluate(()=>go(3));
   assert.deepEqual(await page.evaluate(()=>[S.bgConfirmed,S.spConfirmed,S.skillsConfirmed]),[true,true,true],"combined confirmation survives actual reload");
   assert(await page.locator("#next3").isEnabled());
   const locked=await values(page);assert.equal(locked.confirmed,true);assert.equal(locked.result["奧秘"].total,arc+2);assert.equal(locked.result["察覺"].total,7);
   assert(await skill("奧秘").isDisabled());assert(await skill("察覺").isDisabled());
   await page.locator("#stepNav .nav-primary").getByText("角色卡",{exact:true}).click();
   const source=page.locator('#finalSheet summary[aria-label="奧秘加值來源"]');
   assert(await source.locator("..").evaluate(el=>el.open),"skill source resident by default");
   const breakdown=await source.locator("..").innerText();assert(breakdown.includes("智力 +1")&&breakdown.includes("熟練 +2"));
   if(edition==="2024")assert(breakdown.includes("原初職能：術師 +5"));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3));
   const j=page.waitForEvent("download",{timeout:30000});await page.evaluate(()=>exportJSON());const jd=await j;
   const exported=JSON.parse(fs.readFileSync(await jd.path(),"utf8"));assert(exported.技能熟練.includes("奧秘")&&exported.技能熟練.includes("察覺"));assert.deepEqual(exported._save.skills.slice().sort(),["奧秘","察覺"].sort());
   const p=page.waitForEvent("download",{timeout:90000});await page.evaluate(()=>window.exportOfficialCharacterSheet());const pd=await p;
   const form=(await PDFLib.PDFDocument.load(fs.readFileSync(await pd.path()))).getForm();
   const fields=edition==="2024"?[["int-arc","int-arc-c"],["wis-per","wis-per-c"]]:[["Insight","Check Box 29"],["Performance","Check Box 35"]];
   assert.deepEqual(fields.map(([n,b])=>[form.getTextField(n).getText(),form.getCheckBox(b).isChecked()]),[["+"+(arc+2),true],["+7",true]]);
   assert.deepEqual(errors,[]);
   console.log("PASS",edition,JSON.stringify({selected:selected.result,restored:restored.result,locked:locked.confirmed}));
   await page.close();
  }
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;try{server.close()}catch(_){}});
