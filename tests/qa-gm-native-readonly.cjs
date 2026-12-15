const assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),http=require("http"),crypto=require("crypto");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const publicRoot=process.env.QA_PACKAGE?path.resolve(process.env.QA_PACKAGE):root;
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,"fixtures/legacy-wizard.json"),"utf8")).save;
// Real React host + real link component, with synthetic local fixture data only.
const esbuild=require("../cloud-free/node_modules/esbuild");
const hostCode=esbuild.buildSync({
 stdin:{resolveDir:path.join(root,"cloud-free"),sourcefile:"gm-native-host-qa.tsx",loader:"tsx",contents:
  'import React from "react";import {createRoot} from "react-dom/client";import {DmNativeSheet,DmRosterLink,dmTabParams} from "./src/dm-native-sheet";import {DmTeamOverview} from "./src/dm-team-overview";'+
  'const fixture='+JSON.stringify(fixture)+';const root=createRoot(document.getElementById("host"));'+
  'const params=dmTabParams(location.search);let rev=1;let rows=["a","b","c","d"].map(x=>({id:"qa-native-"+x,characterId:"qa-native-"+x,displayName:"Host "+x.toUpperCase(),ruleset:"2024",revision:1}));const saveFor=row=>({...fixture,v:10,id:row.characterId,meta:{...fixture.meta,name:row.displayName},play:{...fixture.play,hp:row.revision===1?17:12}});'+
  'function render(){if(!params){root.render(<><DmRosterLink campaignId="campaign-qa" characterId="qa-native-a"/><DmRosterLink campaignId="campaign-qa" characterId="qa-native-b"/></>);return;}'+
  'if(!params.characterId){root.render(<DmTeamOverview campaignId={params.campaignId} rows={rows} renderCard={(row,compact)=><DmNativeSheet key={row.id+":"+row.revision+":"+compact} raw={JSON.stringify(saveFor(row))} compact={compact}/>}/>);return;}const save={...fixture,v:10,id:params.characterId,meta:{...fixture.meta,name:params.characterId.endsWith("a")?"Host Alpha":"Host Beta"},play:{...fixture.play,hp:rev===1?17:12}};'+
  'root.render(<DmNativeSheet key={rev} raw={JSON.stringify(save)}/>);}render();'+
  'window.qaUpdate=()=>{rev++;rows=rows.map(row=>row.id.endsWith("a")?{...row,revision:rev}:row);render()};window.qaRevoke=()=>{if(params&&!params.characterId){rows=rows.filter(row=>!row.id.endsWith("a"));render();}else root.render(<p id="revoked">revoked</p>);};'
 },
 bundle:true,write:false,jsx:"automatic",platform:"browser",format:"iife",logLevel:"silent"
}).outputFiles[0].text;
const contentTypes={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".webp":"image/webp",".png":"image/png",".woff2":"font/woff2",".svg":"image/svg+xml"};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,"http://127.0.0.1").pathname;
 if(pathname==="/cloud-vault/"||pathname==="/cloud-vault/index.html"){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});return res.end("<!doctype html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'><link rel='stylesheet' href='/cloud-free/src/style.css'></head><body><main id='host' class='dm-native-tab'></main><script src='/qa-host.js'></script></body></html>");}
 if(pathname==="/cloud-free/src/style.css"){res.writeHead(200,{"Content-Type":"text/css; charset=utf-8"});return res.end(fs.readFileSync(path.join(root,"cloud-free/src/style.css")));}
 if(pathname==="/qa-host.js"){res.writeHead(200,{"Content-Type":"application/javascript; charset=utf-8"});return res.end(hostCode);}
 if(pathname==="/gm-test.html"){res.writeHead(200,{"Content-Type":"text/html"});return res.end("<!doctype html><html><body><main id='host'></main></body></html>");}
 const file=path.resolve(publicRoot,"."+decodeURIComponent(pathname));
 if(!file.startsWith(publicRoot+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{"Content-Type":contentTypes[path.extname(file)]||"application/octet-stream","Access-Control-Allow-Origin":"*"});
 fs.createReadStream(file).pipe(res);
});
async function show(page,save){
 const nonce=crypto.randomBytes(16).toString("hex");
 await page.evaluate(({raw,nonce})=>{
   window.result=null;
   const f=document.createElement("iframe");
   f.id="sheet";f.sandbox="allow-scripts";f.style.cssText="width:100%;height:800px;border:0";
   window.addEventListener("message",e=>{
    if(e.source!==f.contentWindow||e.origin!=="null"||e.data?.nonce!==nonce)return;
    if(e.data.type==="gm-native-ready")f.contentWindow.postMessage({type:"gm-native-snapshot",nonce,raw},"*");
    else if(e.data.type==="gm-native-rendered"||e.data.type==="gm-native-failed")window.result=e.data.type;
   });
   f.src="/index.html?view=sheet&gm-native="+nonce;
   document.querySelector("#host").replaceChildren(f);
 },{raw:JSON.stringify(save),nonce});
 await page.waitForFunction(()=>!!window.result,{timeout:25000});
 return page.evaluate(()=>window.result);
}
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+server.address().port;
 const b=await chromium.launch({headless:true});
 try{
  const c=await b.newContext({viewport:{width:1440,height:900}});
  const p=await c.newPage(),q=await c.newPage();
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await Promise.all([p.goto(base+"/gm-test.html"),q.goto(base+"/gm-test.html")]);
  await p.evaluate(()=>localStorage.setItem("dnd5r:current","gm-own-character"));
  const a={...fixture,v:10,id:"qa-native-a",meta:{...fixture.meta,name:"GM QA Alpha"},play:{...fixture.play,hp:17}};
  const z={...fixture,v:10,id:"qa-native-b",meta:{...fixture.meta,name:"GM QA Beta"},play:{...fixture.play,hp:22}};
  const first=await show(p,a);
  console.log("A RESULT",first,"PAGEERROR",errors.slice(0,8));
  assert.equal(first,"gm-native-rendered");
  assert.equal(await show(q,z),"gm-native-rendered");
  // If the optional global search consumer is installed by the main page,
  // native GM frames must not initialize its hidden catalog or navigation.
  const searchState=await p.frameLocator("#sheet").locator("html").evaluate(el=>({
   installed:!!el.ownerDocument.defaultView.GlobalSearch5R,
   mount:!!el.ownerDocument.getElementById("globalSearch5RMount")
  }));
  assert.deepEqual(searchState,{installed:false,mount:false});
  console.log("GM search mount/hidden index disabled PASS");

  const af=p.frameLocator("#sheet"),zf=q.frameLocator("#sheet");
  assert.match(await af.locator("#finalSheet .fs-name").textContent(),/GM QA Alpha/);
  assert.match(await zf.locator("#finalSheet .fs-name").textContent(),/GM QA Beta/);
  assert.equal(await af.locator("#finalSheet .fs-abrow .ab-box").count(),6);
  assert.equal(await af.locator("#finalSheet .fs-statrow .stat-box").count(),8);
  const cards=af.locator("#finalSheet .ss-entry");
  assert(await cards.count()>0,"native spell rows");
  const spell=af.locator("#finalSheet .ss-entry .sref[data-sref]").first();
  assert(await spell.isVisible());
  await spell.click();
  assert(await af.locator("#spellTip").isVisible(),"existing native spell tooltip opens");
  const tip=await af.locator("#spellTip").innerText();
  assert(tip.length>40,"effect text present");
  assert(await af.locator("#finalSheet textarea").first().evaluate(e=>e.readOnly));
  assert(await af.locator("#shieldChk").isDisabled());
  const stored=await p.evaluate(()=>({keys:Object.keys(localStorage).filter(k=>k.startsWith("dnd5r:")),current:localStorage.getItem("dnd5r:current")}));
  assert.deepEqual(stored,{keys:["dnd5r:current"],current:"gm-own-character"});
  assert.equal(await af.locator("html").evaluate(()=>{try{localStorage.setItem("qa","bad");return true}catch{return false}}),false);
  await p.screenshot({path:path.join(root,"..","gm-native-alpha-1440.png")});
  await q.setViewportSize({width:390,height:844});
  assert(await zf.locator("#finalSheet").isVisible());
  await q.screenshot({path:path.join(root,"..","gm-native-beta-390.png")});
  assert.equal(await show(p,{...a,meta:{...a.meta,name:"<img src=x onerror=alert(1)>"} }),"gm-native-failed");
  assert.equal(await p.frameLocator("#sheet").locator("#finalSheet").innerText(),"");
  // Exercise the actual React link and native host: two independent browser tabs.
  const roster=await c.newPage();await roster.goto(base+"/cloud-vault/");
  const links=roster.locator("a[target=_blank]");assert.equal(await links.count(),2);
  const aTabPromise=c.waitForEvent("page");await links.nth(0).click();const aTab=await aTabPromise;
  const bTabPromise=c.waitForEvent("page");await links.nth(1).click();const bTab=await bTabPromise;
  await Promise.all([aTab.waitForLoadState("domcontentloaded"),bTab.waitForLoadState("domcontentloaded")]);
  const hostFrame=tab=>tab.frameLocator("iframe");
  await hostFrame(aTab).locator("#finalSheet .fs-name").waitFor({state:"visible",timeout:25000});
  await hostFrame(bTab).locator("#finalSheet .fs-name").waitFor({state:"visible",timeout:25000});
  assert.match(await hostFrame(aTab).locator("#finalSheet .fs-name").textContent(),/Host Alpha/);
  assert.match(await hostFrame(bTab).locator("#finalSheet .fs-name").textContent(),/Host Beta/);
  assert.equal(await aTab.evaluate(()=>window.opener),null);
  const firstUrl=await aTab.locator("iframe").getAttribute("src");
  await aTab.evaluate(()=>window.qaUpdate());
  await aTab.waitForFunction(old=>document.querySelector("iframe")?.getAttribute("src")!==old,firstUrl);
  await hostFrame(aTab).locator("#finalSheet .fs-name").waitFor({state:"visible",timeout:25000});
  const hp=await hostFrame(aTab).locator("#finalSheet .fs-statrow .stat-box .sv").first().innerText();
  assert.match(hp,/12\s*\//);
  await aTab.evaluate(()=>window.qaRevoke());
  await aTab.locator("#revoked").waitFor();
  assert.equal(await aTab.locator("iframe").count(),0);
  assert.match(await hostFrame(bTab).locator("#finalSheet .fs-name").textContent(),/Host Beta/);
  console.log("REAL COMPONENT LINK/HOST: independent tabs, fresh revision, removed frame PASS");
  const overview=await c.newPage();await overview.goto(base+"/cloud-vault/?dmCampaign=campaign-qa");
  const grid=overview.locator(".dm-team-grid"),team=overview.locator(".dm-team-card");
  await team.nth(3).waitFor();assert.equal(await team.count(),4);assert.equal(await overview.locator(".dm-team-toolbar h1").innerText(),"\u5168\u5718\u89d2\u8272\u7e3d\u89bd");assert.equal(await overview.locator(".dm-team-toolbar button").innerText(),"\u4e00\u9375\u958b\u555f\u6240\u6709\u89d2\u8272\u5361");
  for(let i=0;i<4;i++){
   const f=team.nth(i).frameLocator("iframe");
   await f.locator("#finalSheet .fs-name").waitFor({state:"visible",timeout:25000});
   assert.equal(await f.locator("#finalSheet .fs-statrow .stat-box").count(),8);
   assert.equal(await f.locator("#finalSheet .fs-abrow .ab-box").count(),6);
   assert.equal(await f.locator("#finalSheet .spell-sheet").isVisible(),false);
   assert.match(await f.locator("#finalSheet .fs-statrow .stat-box .sv").first().innerText(),/17\s*\//);
  }
  assert.equal(await grid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),3);
  await overview.screenshot({path:path.join(root,"..","gm-team-overview-1440.png")});
  const otherSrc=await team.nth(1).locator("iframe").getAttribute("src");
  await team.first().locator(".dm-team-actions button").click();
  const full=team.first().frameLocator("iframe");
  await full.locator("#finalSheet .ss-entry").first().waitFor({state:"visible",timeout:25000});
  await full.locator("#finalSheet .ss-entry .sref").first().click();
  assert(await full.locator("#spellTip").isVisible());
  await team.first().locator(".dm-team-actions button").click();
  await team.first().frameLocator("iframe").locator("#finalSheet .fs-name").waitFor({state:"visible",timeout:25000});
  assert.equal(await team.nth(1).locator("iframe").getAttribute("src"),otherSrc);
  await overview.evaluate(()=>window.qaUpdate());
  await team.first().frameLocator("iframe").locator("#finalSheet .fs-name").waitFor({state:"visible",timeout:25000});
  assert.match(await team.first().frameLocator("iframe").locator("#finalSheet .fs-statrow .stat-box .sv").first().innerText(),/12\s*\//);
  assert.equal(await team.nth(1).locator("iframe").getAttribute("src"),otherSrc);
  await overview.setViewportSize({width:390,height:844});
  assert.equal(await grid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),1);
  console.log("MOBILE WIDTH",await overview.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll("*")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>[e.tagName,e.className,Math.round(e.getBoundingClientRect().right)])})));
  assert(await overview.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await overview.screenshot({path:path.join(root,"..","gm-team-overview-390.png")});
  const prior=new Set(c.pages());
  await overview.locator(".dm-team-toolbar button").click();
  await overview.locator(".dm-team-overview > [role=status]").waitFor();
  const opened=c.pages().filter(tab=>!prior.has(tab));
  assert.equal(opened.length,4);
  for(const tab of opened){await tab.waitForLoadState("domcontentloaded");assert.match(tab.url(),/dmCharacter=qa-native-[abcd]/);assert.equal(await tab.evaluate(()=>window.opener),null);await tab.close();}
  await overview.evaluate(()=>{window.open=()=>null;});
  await overview.locator(".dm-team-toolbar button").click();
  assert.match(await overview.locator(".dm-team-overview > [role=status]").innerText(),/0.*4/);
  await overview.evaluate(()=>window.qaRevoke());
  await team.nth(3).waitFor({state:"detached"});
  assert.equal(await team.count(),3);
  assert.equal(await team.first().locator("iframe").getAttribute("src"),otherSrc);
  console.log("TEAM OVERVIEW: 4 native cards, desktop/mobile, expand spells, revision, revoke, real bulk tabs, popup blocker PASS");
  // Build valid mode-specific saves through the original serializer, compare the
  // actual player's native render to the isolated GM render, not reimplemented math.
  const source=await c.newPage(),modeHost=await c.newPage();
  await source.goto(base+"/index.html?qa=gm-native-mode-parity");
  // On the combined search branch the actual normal creator still initializes
  // the same search catalog; do not disable it outside the GM frame.
  if(await source.locator("#globalSearch5RMount").count()){
   await source.waitForFunction(()=>window.GlobalSearch5R?.count()>0);
   assert.equal(await source.locator("#globalSearch5RInput").count(),1);
   console.log("Normal creator global search remains installed PASS");
  }

  await modeHost.goto(base+"/gm-test.html");
  for(const mode of ["2014","house"]){
   const expected=await source.evaluate(async mode=>{
    resetState();S.ruleset=mode==="2014"?"2014":"2024";syncRulesetUI();
    S.cls=CLASSES.find(c=>c.n==="\u6cd5\u5e2b");S.classConfirmed=true;S.level=1;S.classLevels={[S.cls.n]:1};
    S.bg=BACKGROUNDS[0];S.sp=SPECIES[0];S.method="array";
    for(const [i,a] of ABILITIES.entries())S.base[a.k]=[8,14,13,15,12,10][i];
    S.id="qa-mode-"+mode;document.getElementById("fName").value="Mode "+mode;
    S.gear.items="QA backpack";
    if(mode==="2014"){
     await loadSpellMeta14();
     const st=spellStore2014(S.cls.n);
     st.cantrips=SPELLS14.filter(x=>x.lv===0).slice(0,3).map(x=>x.n);
     st.book=SPELLS14.filter(x=>x.lv===1).slice(0,6).map(x=>x.n);st.prepared=st.book.slice(0,2);
    }else{
     S.houseP0={profile:HouseRulesP0.PROFILE,groups:null,choice:null,hp:{},compensation:{},professionChoices:{primary:"alchemy"}};
     S.cantrips=new Set(SPELLS.filter(x=>x.lv===0).slice(0,3).map(x=>x.n));
     S.prepared=new Set(SPELLS.filter(x=>x.lv===1).slice(0,2).map(x=>x.n));S.spellbook=new Set(S.prepared);
    }
    const save=serialize();
    const restored=deserialize(save);if(!restored.ok)throw Error(JSON.stringify(restored));
    if(mode==="house"&&!houseP0Enabled())throw Error("HOUSE_NOT_RESTORED");
    S.step=7;renderFinal();
    const pick=sel=>[...document.querySelectorAll("#finalSheet "+sel)].map(x=>x.textContent.trim());
    return {save,stats:pick(".fs-statrow .sv"),abilities:pick(".fs-abrow .as-score"),saves:pick(".fs-abrow .as-save"),spells:pick(".ss-entry-name"),house:pick("[data-house-profession-sheet]")};
   },mode);
   assert.equal(expected.save.ruleset,mode==="2014"?"2014":"2024");
   assert(expected.spells.length>0,"mode fixture must include spells");
   assert.equal(await show(modeHost,expected.save),"gm-native-rendered",mode);
   const f=modeHost.frameLocator("#sheet");
   const pick=async sel=>await f.locator("#finalSheet "+sel).evaluateAll(nodes=>nodes.map(x=>x.textContent.trim()));
   for(const [sel,key] of [[".fs-statrow .sv","stats"],[".fs-abrow .as-score","abilities"],[".fs-abrow .as-save","saves"],[".ss-entry-name","spells"],["[data-house-profession-sheet]","house"]]){
    assert.deepEqual(await pick(sel),expected[key],mode+" "+key);
   }
   await f.locator(".ss-entry .sref").first().click();assert(await f.locator("#spellTip").isVisible());
   console.log("NATIVE MODE PARITY",mode,"save v"+expected.save.v,"stats",expected.stats.length,"spells",expected.spells.length,"house rows",expected.house.length);
  }
  // Refuse private mode identities even if no DLC ID is included.
  assert.equal(await show(modeHost,{...a,spChoices:{wowOriginId:"private-fixture"}}),"gm-native-failed");
  // The current main added missing-name recovery for normal creator drafts.
  // A GM sandbox must fail closed, not reload or restore a local draft.
  await modeHost.route("**/assets/data/name-migrations-5r.js*",route=>route.abort());
  assert.equal(await show(modeHost,a),"gm-native-failed");
  const unavailable=modeHost.frameLocator("#sheet");
  assert.equal(await unavailable.locator("html").getAttribute("data-gm-native-ready"),null);
  assert.equal(await unavailable.locator("#finalSheet").innerText(),"");
  assert.equal(await unavailable.locator("#creator-rules-unavailable").count(),0);
  await modeHost.unroute("**/assets/data/name-migrations-5r.js*");
  console.log("GM missing rule names: fail closed without creator retry UI PASS");
  await modeHost.close();await source.close();


  console.log(JSON.stringify({nativeSpellCards:await zf.locator("#finalSheet .ss-entry").count(),spellTooltipChars:tip.length,independentTabs:true,localStoreUnchanged:true,maliciousMarkupRejected:true,errors:errors.slice(0,10)}));
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
