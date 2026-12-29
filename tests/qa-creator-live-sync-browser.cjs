const {isDeepStrictEqual}=require("node:util");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright"),esbuild=require("../cloud-free/node_modules/esbuild");
const root=path.resolve(__dirname,"..");
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,"fixtures/legacy-wizard.json"),"utf8")).save;
const types={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".webp":"image/webp",".png":"image/png",".woff2":"font/woff2",".svg":"image/svg+xml"};
(async()=>{
 let row=null,writes=0;
 const code=(await esbuild.build({entryPoints:[path.join(root,"cloud-free/src/creator-entry.tsx")],bundle:true,write:false,jsx:"automatic",platform:"browser",format:"iife",loader:{".css":"empty"},plugins:[{name:"isolated-fixture-transport",setup(build){
  for(const [re,n] of [[/^convex\/react$/,"convex"],[/^@convex-dev\/auth\/react$/,"auth"],[/^\.\/cloud-client$/,"client"],[/^\.\/shared-auth-panel$/,"panel"]])
   build.onResolve({filter:re},()=>({path:n,namespace:"qa"}));
  build.onLoad({filter:/.*/,namespace:"qa"},a=>({loader:"js",resolveDir:path.join(root,"cloud-free"),contents:a.path==="convex"?`import {useSyncExternalStore} from "react";import {getFunctionName} from "convex/server";
  let rows=[],last="",listeners=new Set();const subscribe=f=>{listeners.add(f);return()=>listeners.delete(f)};
  const read=async()=>{try{const next=await (await fetch("/qa/poll-list")).json(),sig=JSON.stringify(next);if(sig!==last){last=sig;rows=next;for(const f of listeners)f()}}catch{}};
  setInterval(read,180);void read();
  export const useConvexAuth=()=>({isAuthenticated:true,isLoading:false});
  export const useQuery=(ref,args)=>{const list=useSyncExternalStore(subscribe,()=>rows);return args==="skip"?undefined:getFunctionName(ref)==="users:myIdentity"?"ownerA":list};
  export const useConvex=()=>window.qaClient;`:a.path==="auth"?`export const ConvexAuthProvider=({children})=>children;export const useAuthActions=()=>({signOut:()=>{}})`:a.path==="panel"?`export const AuthPanel=()=>null`:`export const client=window.qaClient,syncEnabled=true;`}));
 }}]})).outputFiles[0].text;
 const bootstrap=`window.qaClient={query:async(ref,args)=>{const r=await fetch(args?.id?"/qa/read":"/qa/list");if(!r.ok)throw Error("FIXTURE_READ_FAILED");return r.json()},mutation:async(ref,args)=>{const r=await fetch("/qa/upload",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(args)});const data=await r.json();if(!r.ok)throw Error(data.error);return data}};`;
 const send=(res,status,body)=>{res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(body))};
 const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,"http://127.0.0.1");
  if(["/qa/list","/qa/poll-list"].includes(u.pathname)){
   const saved=row&&JSON.parse(row.originalJson);
   return send(res,200,row?[{_id:row._id,ownerId:row.ownerId,characterId:row.characterId,revision:row.revision,displayName:saved.meta?.name,updatedAt:row.updatedAt??Date.UTC(2026,11,28,13,44),ruleset:saved.ruleset,summary:{className:saved.cls,level:saved.level}}]:[]);
  }
  if(u.pathname==="/qa/read")return send(res,row?200:404,row||{});
  if(u.pathname==="/qa/upload"){
   const chunks=[];for await(const b of req)chunks.push(b);
   const a=JSON.parse(Buffer.concat(chunks).toString());
   if(a.expectedOwnerId!=="ownerA"||a.expectedRevision!==(row?.revision??null))return send(res,409,{error:"REVISION_CONFLICT"});
   const id=JSON.parse(a.originalJson).id;if(row&&id!==row.characterId)return send(res,409,{error:"IDENTITY_MISMATCH"});
   row={_id:"cloudRow",ownerId:"ownerA",characterId:id,revision:(row?.revision??0)+1,originalJson:a.originalJson,updatedAt:Date.UTC(2026,11,28,13,44)+(row?.revision??0)*60000};writes++;
   return send(res,200,{id:row._id,revision:row.revision});
  }
  if(u.pathname==="/qa/app.js"||u.pathname==="/qa/boot.js"){res.writeHead(200,{"Content-Type":"application/javascript; charset=utf-8"});return res.end(u.pathname.endsWith("app.js")?code:bootstrap)}
  if(u.pathname==="/index.html"){let html=fs.readFileSync(path.join(root,"index.html"),"utf8");if(!u.searchParams.has("qa-seed"))html=html.replace("</body>",'<script src="/qa/boot.js"></script><script src="/qa/app.js"></script></body>');res.writeHead(200,{"Content-Type":types[".html"]});return res.end(html)}
  const file=path.resolve(root,"."+decodeURIComponent(u.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
  res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream"});fs.createReadStream(file).pipe(res);
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port;
 const browser=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
 try{
  const desktop=await browser.newContext({viewport:{width:1440,height:900}}),phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  for(const c of [desktop,phone])await c.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
  const seed=await desktop.newPage();await seed.goto(base+"/index.html?qa-seed=1");
  await seed.waitForFunction(()=>typeof window.serialize==="function");
  const canonical=await seed.evaluate(f=>{
   const r=deserialize({...f,v:10,id:"qa-sync-wizard",meta:{...f.meta,name:"QA Sync Wizard"},play:{...f.play,hp:17}});
   if(!r.ok||!S.cls)throw Error("fixture invalid");
   // This fixture is a fully built character whose abilities were confirmed
   // in the creator; record that confirmation the same way the confirm
   // action persists it. The upload guard (2026-12-27) rightly refuses to
   // sync never-confirmed saves, which is a different scenario than the
   // cross-device sync mechanics exercised here.
   S.bgConfirmed=true;S.spConfirmed=true;S.abilitiesConfirmed=true;
   S.step=7;renderFinal();
   if(!saveCurrent(true))throw Error("fixture save failed");return localStorage.getItem("dnd5r:char:"+S.id)
  },fixture);
  // The real roster must distinguish a local-only blocked record from a guest
  // candidate. The fixture transport has no real accounts or cloud rows here.
  for(const width of [390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
   await ctx.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
   const p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));
   await p.goto(base+"/index.html?view=sheet");
   await p.waitForFunction(()=>typeof openRoster==="function"&&!!window.__dnd5rCloudRosterBridge?.getSnapshot().authenticated);
   const names=["Guest","Oversized","WrongVersion","IdMismatch","Foreign","BadBinding","Orphan","Draft"];
   await p.evaluate(({canonical,names})=>{
    const baseSave=JSON.parse(canonical),ids=names.map(x=>"cQADiag"+x);
    localStorage.setItem("dnd5r:roster",JSON.stringify(ids.map((id,i)=>({id,name:"QA "+names[i],ruleset:"2024",cls:baseSave.cls,level:baseSave.level,ts:1,thumb:""}))));
    for(let i=0;i<ids.length;i++){
     const name=names[i],id=ids[i],save={...baseSave,id,meta:{...baseSave.meta,name:"QA "+name}};
     if(name==="Oversized")save.meta.photo="A".repeat(530000);
     if(name==="WrongVersion")save.v=999;
     if(name==="IdMismatch")save.id="cQADiagDifferent";
     if(["Draft","Guest","Orphan","Foreign"].includes(name))save.abilitiesConfirmed=false;
     localStorage.setItem("dnd5r:char:"+id,JSON.stringify(save));
    }
    localStorage.setItem("dnd5r:convex-sync:cQADiagForeign",JSON.stringify({ownerId:"ownerB",pendingFirst:true}));
    localStorage.setItem("dnd5r:convex-sync:cQADiagBadBinding","{broken");
    localStorage.setItem("dnd5r:convex-sync:cQADiagOrphan",JSON.stringify({ownerId:"ownerA",baseline:{ownerId:"ownerA",revision:1,digest:"a".repeat(64),digestVersion:2}}));
    localStorage.setItem("dnd5r:convex-sync:cQADiagDraft",JSON.stringify({ownerId:"ownerA",pendingFirst:true}));
    for(const id of ["firstVisitModal","rulesetModal"])document.getElementById(id)?.classList.remove("open");
    window.__dnd5rCloudRosterBridge.refresh();
   },{canonical,names});
   await p.waitForFunction(()=>window.__dnd5rCloudRosterBridge.getSnapshot().importBlockedReasons?.length===6);
   await p.evaluate(()=>openRoster());
   const rows=p.locator("#rosterList .roster-row");
   for(const [name,hint] of [["Oversized","512 KB"],["WrongVersion","格式檢查"],["IdMismatch","角色識別"],["Foreign","其他帳號"],["BadBinding","綁定紀錄"],["Orphan","尚未讀到"]]){
    const item=rows.filter({has:p.locator(".rname").getByText("QA "+name,{exact:false})});
    assert.equal(await item.count(),1,name);assert((await item.innerText()).includes("匯入受阻"),name);assert((await item.innerText()).includes(hint),name);assert.equal(await item.locator("[data-import]").count(),0,name);
    assert.equal(await item.locator("[data-exp]").count(),1,name+" backup remains");
   }
   assert.equal(await p.locator("#rosterList [data-import]").count(),1);
   assert.equal(await p.locator('[data-import="cQADiagGuest"]').count(),1);
   for(const name of ["Guest","Orphan","Draft"])assert((await rows.filter({has:p.locator(".rname").getByText("QA "+name,{exact:false})}).innerText()).includes("最終確認屬性值"),name);
   assert(!(await rows.filter({has:p.locator(".rname").getByText("QA Foreign",{exact:false})}).innerText()).includes("最終確認屬性值"),"foreign binding is not offered recovery");
   assert((await rows.filter({has:p.locator(".rname").getByText("QA Draft",{exact:false})}).innerText()).includes("草稿・待確認屬性"));
   assert.equal(writes,0,"diagnostic must not upload any blocked or guest record");
   assert.deepEqual(errors,[]);console.log("PASS blocked import reasons and safe guest/draft "+width);await ctx.close();
  }
  row={_id:"cloudRow",ownerId:"ownerA",characterId:"qa-sync-wizard",revision:1,originalJson:canonical};
  await seed.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await seed.close();
  const a=await desktop.newPage(),b=await phone.newPage(),errors=[];
  for(const p of [a,b])p.on("pageerror",e=>errors.push(e.message));
  async function open(p){
   await p.goto(base+"/index.html?view=sheet");
   // Only for the fixture's fresh guest onboarding; the real creator still runs.
   await p.evaluate(()=>{for(const id of ["firstVisitModal","rulesetModal"])document.getElementById(id)?.classList.remove("open")});
   await p.locator(".site-cloud-sync-trigger").click();
   const d=p.locator(".site-cloud-sync-dialog");
   await d.getByRole("heading",{name:"跨裝置同步"}).waitFor();
   await d.getByText("尚未同步",{exact:true}).waitFor();
   await d.getByRole("button",{name:"\u95dc\u9589\u540c\u6b65\u8996\u7a97"}).click();
   // The merged roster panel is the only character list now: the cloud
   // character is opened from its cloud row inside the roster modal.
   await p.locator("#btnRoster").click();
   await p.locator("#rosterModal [data-cloud-open]").click();
   await p.waitForFunction(()=>serialize().id==="qa-sync-wizard");
   await p.locator(".site-cloud-sync-trigger").click();
   await d.getByText("已同步",{exact:true}).waitFor();
   await d.getByText(/其他裝置會自動收到完整角色更新/).waitFor();
   await d.getByRole("button",{name:"\u95dc\u9589\u540c\u6b65\u8996\u7a97"}).click();
   await p.evaluate(()=>{S.step=7;renderFinal();});
  }
  await open(a);await open(b);
  const hp=async p=>p.evaluate(()=>serialize().play.hp);
  assert.equal(await hp(a),17);assert.equal(await hp(b),17);
  assert.equal(writes,0,"opening the same role must not create or overwrite a cloud row");
  const staleCache=await a.evaluate(()=>({raw:localStorage.getItem("dnd5r:char:qa-sync-wizard"),roster:localStorage.getItem("dnd5r:roster"),binding:localStorage.getItem("dnd5r:convex-sync:qa-sync-wizard")}));
  // Exercise complete native state, not a selected-field sync. The fixture
  // makes normal creator choices directly, then uses the existing render/save.
  await b.evaluate(()=>{
   S.level=11;S.classLevels[S.cls.n]=11;S.base.int=16;
   const old=[...S.prepared][0],replacement=[...S.spellbook].find(x=>!S.prepared.has(x));
   if(!old||!replacement)throw Error("spell fixture unavailable");
   S.prepared.delete(old);S.prepared.add(replacement);
   S.gear.gold.gp=37;S.gear.items="QA mobile inventory";
   S.bio.notes="QA mobile character notes";S.play.notes="QA mobile play notes";
   S.play.hp=12;S.play.thp=3;
   const slot=playStatusSlots().find(x=>x.max>0);
   if(!slot)throw Error("spell slot fixture unavailable");
   S.slotsUsed[slot.key]=1;
   S.step=7;renderFinal();autoSave();
  });
  try{await a.waitForFunction(()=>serialize().play.hp===12,{},{timeout:7000});}catch(e){
   for(const [label,p] of [["desktop",a],["phone",b]])console.log(label,await p.evaluate(()=>({hp:serialize().play.hp,stored:JSON.parse(localStorage.getItem("dnd5r:char:qa-sync-wizard")).play.hp,marker:document.querySelector(".site-cloud-sync-trigger")?.getAttribute("data-sync-status"),notice:document.querySelector(".site-cloud-sync-dialog")?.textContent,baseline:JSON.parse(localStorage.getItem("dnd5r:convex-sync:qa-sync-wizard"))?.baseline?.revision,editor:document.activeElement?.tagName})));
   console.log("backend",row.revision,JSON.parse(row.originalJson).play.hp,"writes",writes,"errors",errors);throw e;
  }
  assert.equal(JSON.parse(row.originalJson).play.hp,12);
  assert.equal(await a.evaluate(()=>JSON.parse(localStorage.getItem("dnd5r:char:qa-sync-wizard")).play.hp),12);
  const withoutTimestamp=save=>{const data=structuredClone(save);delete data.ts;return data};
  async function assertFullCard(p){
   const cloud=withoutTimestamp(JSON.parse(row.originalJson));
   const cache=withoutTimestamp(JSON.parse(await p.evaluate(()=>localStorage.getItem("dnd5r:char:qa-sync-wizard"))));
   const native=withoutTimestamp(await p.evaluate(()=>serialize()));
   assert.deepEqual(cache,cloud,"entire local Save matches cloud (except timestamp)");
   assert.deepEqual(native,cloud,"entire reloaded native Save matches cloud (except timestamp)");
   return Object.keys(cloud).length;
  }
  const fields=await assertFullCard(a);
  assert.equal(await a.evaluate(()=>serialize().level),11);
  assert.equal(await a.evaluate(()=>serialize().base.int),16);
  assert.equal(await a.evaluate(()=>serialize().gear.gold.gp),37);
  assert.equal(await a.evaluate(()=>serialize().play.thp),3);
  assert.equal(await a.evaluate(()=>serialize().bio.notes),"QA mobile character notes");
  assert.deepEqual(await a.evaluate(()=>serialize().prepared),await b.evaluate(()=>serialize().prepared));
  assert.deepEqual(await a.evaluate(()=>serialize().slotsUsed),await b.evaluate(()=>serialize().slotsUsed));
  console.log("PHONE->DESKTOP WHOLE CARD WITHOUT RELOAD PASS, fields="+fields);
  // A third client has the same ID but still has the old inactive cache.
  // Its roster must render the server's level/revision/date rather than
  // dress up its own older level and local timestamp with a cloud badge.
  const oldContext=await browser.newContext({viewport:{width:1440,height:900}});
  await oldContext.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
  for(const dirty of [false,true]){
   const oldPage=await oldContext.newPage();
   await oldPage.goto(base+"/index.html?view=sheet");
   await oldPage.waitForFunction(()=>typeof serialize==="function"&&!!window.__dnd5rCloudRosterBridge?.getSnapshot().authenticated);
   const raw=dirty?JSON.stringify({...JSON.parse(staleCache.raw),bio:{notes:"QA preserve local pending edit"}}):staleCache.raw;
   await oldPage.evaluate(({raw,roster,binding})=>{
    for(const id of ["firstVisitModal","rulesetModal"])document.getElementById(id)?.classList.remove("open");
    localStorage.setItem("dnd5r:char:qa-sync-wizard",raw);
    localStorage.setItem("dnd5r:roster",roster);
    localStorage.setItem("dnd5r:convex-sync:qa-sync-wizard",binding);
    localStorage.removeItem("dnd5r:current");
    sessionStorage.clear();
    resetState();
    openRoster();
   },{...staleCache,raw});
   const target=oldPage.locator('#rosterModal .roster-row').filter({hasText:"QA Sync Wizard"});
   await target.locator('.rname small').filter({hasText:/11 級/}).waitFor();
   const expectedTime=await oldPage.evaluate(t=>{const d=new Date(t);const pad=x=>String(x).padStart(2,"0");return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;},row.updatedAt);
   assert.match(await target.locator('.rname small').innerText(),new RegExp("雲端版本 "+row.revision+" · "+expectedTime));
   assert.equal(await target.locator('[data-load]').count(),0);
   await target.getByRole('button',{name:"開啟雲端版"}).waitFor();
   const beforeWrites=writes;
   await target.getByRole('button',{name:"開啟雲端版"}).click();
   if(dirty){
    await oldPage.locator('#toast').filter({hasText:/開啟未完成|無法開啟/}).waitFor();
    assert.equal(await oldPage.evaluate(()=>localStorage.getItem("dnd5r:char:qa-sync-wizard")),raw,"dirty local bytes must not be replaced");
   }else{
    await oldPage.waitForFunction(()=>serialize().id==="qa-sync-wizard"&&serialize().level===11);
    assert.equal(await oldPage.evaluate(()=>localStorage.getItem("dnd5r:char:qa-sync-wizard")),row.originalJson,"clean inactive cache opens exact cloud bytes");
   }
   assert.equal(writes,beforeWrites,"opening newer cloud version never overwrites cloud");
   await oldPage.evaluate(()=>{localStorage.clear();sessionStorage.clear();});await oldPage.close();
  }
  await oldContext.close();
  // Both current devices see the same server metadata. Current role opens
  // the genuine sync status dialog, not the bridge's same-role no-op.
  for(const p of [a,b]){
   await p.locator('#btnRoster').click();
   const target=p.locator('#rosterModal .roster-row').filter({hasText:"QA Sync Wizard"});
   await target.locator('.rname small').filter({hasText:/11 級/}).waitFor();
   assert.match(await target.locator('.rname small').innerText(),new RegExp("雲端版本 "+row.revision));
   await target.getByRole('button',{name:"查看同步狀態"}).click();
   await p.locator('.site-cloud-sync-dialog[open]').waitFor();
   await p.locator('.site-cloud-sync-dialog').getByRole('button',{name:"關閉同步視窗"}).click();
  }
  console.log("SHARED-ID ROSTER AUTHORITATIVE LEVEL/DATE; CLEAN OPEN, DIRTY PRESERVED, CURRENT STATUS PASS");
  await a.evaluate(()=>{
   S.level=12;S.classLevels[S.cls.n]=12;S.base.wis=12;
   const old=[...S.prepared][0],replacement=[...S.spellbook].find(x=>!S.prepared.has(x));
   S.prepared.delete(old);S.prepared.add(replacement);
   S.gear.gold.gp=52;S.bio.notes="QA desktop character notes";
   S.play.hp=9;S.play.thp=1;S.play.insp=true;
   S.step=7;renderFinal();autoSave();
  });
  await b.waitForFunction(()=>serialize().play.hp===9,{},{timeout:18000});
  assert.equal(JSON.parse(row.originalJson).play.hp,9);
  assert.equal(await assertFullCard(b),fields);
  assert.equal(await b.evaluate(()=>serialize().level),12);
  assert.equal(await b.evaluate(()=>serialize().gear.gold.gp),52);
  assert.equal(await b.evaluate(()=>serialize().play.insp),true);
  assert.equal(await b.evaluate(()=>serialize().bio.notes),"QA desktop character notes");
  console.log("DESKTOP->PHONE WHOLE CARD WITHOUT RELOAD PASS");
  await a.reload();await a.waitForFunction(()=>serialize().id==="qa-sync-wizard"&&document.querySelector("[data-sync-status=active]"),{},{timeout:18000});
  assert.equal(await hp(a),9);await assertFullCard(a);
  console.log("RELOAD RESUMES WITHOUT BINDING PASS");
  // Mobile connection loss must not turn off a previously bound session.
  const offlineRevision=row.revision;
  await phone.setOffline(true);
  await b.evaluate(()=>{S.gear.gold.gp=63;S.play.notes="QA offline note";renderFinal();autoSave()});
  await b.waitForFunction(()=>JSON.parse(localStorage.getItem("dnd5r:char:qa-sync-wizard")).gear.gold.gp===63);
  await b.waitForTimeout(1800);
  assert.equal(row.revision,offlineRevision,"offline edit must stay local");
  await phone.setOffline(false);
  await a.waitForFunction(()=>serialize().gear.gold.gp===63,{},{timeout:10000});
  assert.equal(await assertFullCard(a),fields);
  assert.equal(await a.evaluate(()=>serialize().play.notes),"QA offline note");
  assert.equal(row.revision,offlineRevision+1);
  console.log("OFFLINE MOBILE EDIT RECONNECT WITHOUT REBIND PASS");
  // A transport failure can also occur while navigator.onLine stays true.
  // Abort just the first upload before it reaches the fixture server.
  let lostRequest=0;
  const transient=async route=>{
   if(!lostRequest){lostRequest++;await route.abort("failed");}
   else await route.continue();
  };
  await b.route("**/qa/upload",transient);
  const transientRevision=row.revision;
  await b.evaluate(()=>{S.gear.gold.gp=74;S.play.notes="QA transient network";renderFinal();autoSave()});
  await a.waitForFunction(()=>serialize().gear.gold.gp===74,{},{timeout:15000});
  await b.unroute("**/qa/upload",transient);
  assert.equal(lostRequest,1);
  assert.equal(row.revision,transientRevision+1);
  assert.equal(await assertFullCard(a),fields);
  console.log("TRANSIENT TRANSPORT FAILURE AUTO RETRY PASS");

  // Simulate an unsaved native edit in desktop RAM while a remote revision lands.
  // The actual native pre-commit guard flushes the pending save and rejects overwrite.
  await a.evaluate(()=>{clearTimeout(autoT);autoT=null;S.play.hp=8;});
  const previousRevision=row.revision;
  await b.evaluate(()=>{S.play.hp=7;renderFinal();autoSave()});
  await a.waitForFunction(()=>document.querySelector("[data-sync-status=attention]"),{},{timeout:18000});
  assert.equal(await hp(a),8);
  assert.equal(JSON.parse(row.originalJson).play.hp,7);
  assert.equal(row.revision,previousRevision+1);
  console.log("CONCURRENT UNSAVED EDIT PRESERVED PASS");

  // House P0 (Save v12) characters sync under the 2026-12-24 owner ruling.
  // Build one through the creator's own house-mode state so the bytes are
  // canonical, then prove the panel opens it from the cloud and an edit
  // uploads with the house profile and receipts intact.
  const hseed=await desktop.newPage();
  await hseed.goto(base+"/index.html?qa-seed=1");
  await hseed.waitForFunction(()=>typeof window.serialize==="function");
  const houseRaw=await hseed.evaluate(f=>{
   const r=deserialize({...f,v:10,id:"qa-house-wizard",meta:{...f.meta,name:"QA House Wizard"},play:{...f.play,hp:15}});
   if(!r.ok)throw Error("house fixture invalid");
   // Same confirmed-character premise as the standard seed above: this is
   // the house-mode copy of a fully built, ability-confirmed character.
   S.bgConfirmed=true;S.spConfirmed=true;S.abilitiesConfirmed=true;
   S.houseP0={profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{}};
   S.hpRolls={};S.hpRollsByClass={};
   S.step=7;renderFinal();
   if(!saveCurrent(true))throw Error("house fixture save failed");
   return localStorage.getItem("dnd5r:char:"+S.id);
  },fixture);
  await hseed.close();
  const houseParsed=JSON.parse(houseRaw);
  assert.equal(houseParsed.v,12,"creator must serialize the house character as Save v12");
  assert.match(houseParsed.houseP0.profile,/^house-2024-v[0-9]+\.[0-9]+$/);
  assert.ok(houseParsed.houseP0.hp&&typeof houseParsed.houseP0.hp==="object");
  // Open the house character on a fresh device context where it exists only
  // in the cloud: the merged roster lists it as a cloud-only row, and opening
  // it there is what binds it and reaches the synced state. (Reusing the
  // desktop context would leave the identical local bytes in place, which
  // the merged roster renders as a local row with no open/import action.)
  const houseContext=await browser.newContext({viewport:{width:1440,height:900}});
  await houseContext.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
  row={_id:"cloudRow",ownerId:"ownerA",characterId:"qa-house-wizard",revision:1,originalJson:houseRaw};
  const houseWritesBase=writes;
  const c=await houseContext.newPage();
  c.on("pageerror",e=>errors.push(e.message));
  await c.goto(base+"/index.html?view=sheet");
  await c.evaluate(()=>{for(const id of ["firstVisitModal","rulesetModal"])document.getElementById(id)?.classList.remove("open")});
  await c.locator("#btnRoster").click();
  await c.locator("#rosterModal [data-cloud-open]").click();
  await c.waitForFunction(()=>serialize().id==="qa-house-wizard");
  await c.locator(".site-cloud-sync-trigger").click();
  const hd=c.locator(".site-cloud-sync-dialog");
  await hd.getByRole("heading",{name:"跨裝置同步"}).waitFor();
  await hd.getByText("已同步",{exact:true}).waitFor();
  assert.equal(writes,houseWritesBase,"opening the house role must not create or overwrite a cloud row");
  await c.evaluate(()=>{S.play.hp=6;S.step=7;renderFinal();autoSave();});
  for(let i=0;i<60&&JSON.parse(row.originalJson).play.hp!==6;i++)await new Promise(r=>setTimeout(r,300));
  if(JSON.parse(row.originalJson).play.hp!==6){
   console.log("HOUSE SYNC DIAG",await c.evaluate(()=>({
    storedHp:JSON.parse(localStorage.getItem("dnd5r:char:qa-house-wizard")).play.hp,
    serHp:serialize().play.hp,
    binding:localStorage.getItem("dnd5r:convex-sync:qa-house-wizard"),
    marker:document.querySelector(".site-cloud-sync-trigger")?.getAttribute("data-sync-status"),
    dialog:(document.querySelector(".site-cloud-sync-dialog")?.textContent||"").slice(0,500),
   })),"writes",writes,"houseWritesBase",houseWritesBase);
  }
  const storedHouse=JSON.parse(row.originalJson);
  assert.equal(storedHouse.play.hp,6);
  assert.equal(storedHouse.v,12,"cloud bytes must stay Save v12 after autosave");
  assert.deepEqual(storedHouse.houseP0,houseParsed.houseP0,"house profile must survive the sync round-trip");
  assert.equal(writes,houseWritesBase+1,"exactly one CAS upload for the house edit");
  const houseCache=JSON.parse(await c.evaluate(()=>localStorage.getItem("dnd5r:char:qa-house-wizard")));
  delete houseCache.ts;const storedHouseNoTs={...storedHouse};delete storedHouseNoTs.ts;
  assert.deepEqual(houseCache,storedHouseNoTs,"house local cache matches cloud bytes (except timestamp)");
  console.log("HOUSE V12 OPEN AND AUTOSAVE SYNC PASS");
  // Exercise the existing native profession UI over the same CAS fixture.
  // The transport is isolated, not a real user, GM, or deployed Convex account.
  await hd.getByRole("button",{name:"關閉同步視窗"}).click();
  // House P0 Save v12 is a supported 2024 non-DLC role too. Metadata uses
  // the same server projection and the action must not attempt a new upload.
  await c.locator('#btnRoster').click();
  const houseRoster=c.locator('#rosterModal .roster-row').filter({hasText:"QA House Wizard"});
  await houseRoster.locator('.rname small').filter({hasText:new RegExp("雲端版本 "+row.revision)}).waitFor();
  assert.match(await houseRoster.locator('.rname small').innerText(),new RegExp(storedHouse.level+" 級"));
  const beforeHouseRoster=writes;
  await houseRoster.getByRole('button',{name:"查看同步狀態"}).click();
  await hd.getByText("已同步",{exact:true}).waitFor();
  assert.equal(writes,beforeHouseRoster,"viewing house roster sync status must not upload");
  await hd.getByRole("button",{name:"關閉同步視窗"}).click();
  c.on("dialog",d=>d.accept());
  const housePhoneContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await housePhoneContext.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
  const d=await housePhoneContext.newPage();d.on("pageerror",e=>errors.push(e.message));d.on("dialog",dialog=>dialog.accept());
  await d.goto(base+"/index.html?view=sheet");
  await d.evaluate(()=>{for(const id of ["firstVisitModal","rulesetModal"])document.getElementById(id)?.classList.remove("open")});
  await d.locator("#btnRoster").click();await d.locator("#rosterModal [data-cloud-open]").click();
  await d.waitForFunction(()=>serialize().id==="qa-house-wizard");
  await d.locator(".site-cloud-sync-trigger").click();const dd=d.locator(".site-cloud-sync-dialog");
  await dd.getByText("已同步",{exact:true}).waitFor();await dd.getByRole("button",{name:"關閉同步視窗"}).click();
  // The production sync digest deliberately treats object key order as
  // non-semantic. Poll actual values with deep equality (not JSON.stringify),
  // preserve array order, and wait for BOTH persisted, acknowledged revisions
  // before starting another user action. A CAS row alone is not device sync.
  assert(isDeepStrictEqual({a:1,b:2},{b:2,a:1}));
  assert(!isDeepStrictEqual({a:1},{a:2}));assert(!isDeepStrictEqual([1,2],[2,1]));
  const waitHouse=async(label,key,value)=>{
   const read=(state,key)=>key.split('.').reduce((o,k)=>o?.[k],state);
   for(let i=0;i<75&&!isDeepStrictEqual(read(JSON.parse(row.originalJson),key),value);i++)await new Promise(r=>setTimeout(r,200));
   assert.deepEqual(read(JSON.parse(row.originalJson),key),value,label+" CAS write");
   const snapshot=(p)=>p.evaluate(key=>{const read=(state,key)=>key.split('.').reduce((o,k)=>o?.[k],state);const saved=JSON.parse(localStorage.getItem("dnd5r:char:qa-house-wizard")||"null");const binding=JSON.parse(localStorage.getItem("dnd5r:convex-sync:qa-house-wizard")||"null");const current=serialize();return {id:current.id,value:read(current,key),cached:read(saved,key),owner:binding?.baseline?.ownerId,revision:binding?.baseline?.revision,status:document.querySelector(".site-cloud-sync-trigger")?.dataset.syncStatus,focus:document.activeElement?.tagName,visibility:document.visibilityState};},key);
   const deadline=Date.now()+18000;let observed;
   do{
    const revision=row.revision;
    observed=await Promise.all([snapshot(c),snapshot(d)]);
    if(row.revision===revision&&observed.every(x=>x.id==="qa-house-wizard"&&x.owner==="ownerA"&&x.revision===revision&&x.status==="active"&&isDeepStrictEqual(x.value,value)&&isDeepStrictEqual(x.cached,value))){console.log("HOUSE SYNC CONFIRMED",label,key,revision);return;}
    if(Date.now()<deadline)await new Promise(r=>setTimeout(r,200));
   }while(Date.now()<deadline);
   assert.fail(label+" did not reach both acknowledged revisions: "+JSON.stringify({key,expected:value,revision:row.revision,desktop:observed?.[0],mobile:observed?.[1]}));
  };
  const recipe="kcg107.alchemy.potion.potion-of-healing",potion="potion-of-healing|xdmg";
  const profession=()=>c.locator("#houseProfessionChooser");
  await c.evaluate(()=>go(2));await profession().locator('[data-profession-card="alchemy"] [data-hp-select="primary"]').click();
  await waitHouse("primary profession","houseP0.professionChoices",{primary:"alchemy",secondary:null});
  await profession().locator('[data-profession-card="gathering"] [data-hp-select="secondary"]').click();
  await waitHouse("secondary profession","houseP0.professionChoices",{primary:"alchemy",secondary:"gathering"});
  assert.match(JSON.parse(row.originalJson).gear.items,/鍊金工具.*草藥工具/);
  await d.evaluate(()=>go(2));await d.locator("#hpCatalogOpen5R").click();await d.locator('[data-hpc-view="materials"]').click();
  const inventory={};
  for(const [id,qty] of [["classic-wow.item.2447",2],["classic-wow.item.765",1],["classic-wow.item.3371",1]]){
   for(let i=0;i<qty;i++){
    // Hold only the reactive subscription at the last acknowledged revision.
    // The real direct read API sees the new mobile material. A clean desktop
    // timestamp-only save must not be mistaken for a concurrent edit.
    if(id==="classic-wow.item.765"){
     const stale={_id:row._id,ownerId:row.ownerId,characterId:row.characterId,revision:row.revision,displayName:"QA Sync Wizard"};
     await c.route("**/qa/poll-list",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify([stale])}));
    }
    await d.locator(`[data-hpc-material="${id}"] [data-hpc-add]`).click();inventory[id]=(inventory[id]||0)+1;
    if(id==="classic-wow.item.765"){
     for(let i=0;i<75&&JSON.parse(row.originalJson).gear.professionMaterials24?.[id]!==1;i++)await new Promise(r=>setTimeout(r,200));
     assert.equal(JSON.parse(row.originalJson).gear.professionMaterials24?.[id],1);
     const receivedRevision=row.revision,acknowledgedBefore=receivedRevision-1;
     assert(await c.evaluate(()=>saveCurrent(true)),"execute clean native timestamp-only save");
     try{
      await new Promise(r=>setTimeout(r,4000)); // exceeds the real 1.5s debounce and 1.2s polling cycle
      assert.equal(row.revision,receivedRevision,"clean desktop autosave must not create a CAS revision");
      const desktopStillBound=await c.evaluate(()=>({revision:JSON.parse(localStorage.getItem("dnd5r:convex-sync:qa-house-wizard")).baseline.revision,status:document.querySelector(".site-cloud-sync-trigger").dataset.syncStatus}));
      assert.deepEqual(desktopStillBound,{revision:acknowledgedBefore,status:"active"},"stale subscription + timestamp-only autosave must not pause clean sync");
     }finally{await c.unroute("**/qa/poll-list");}
    }
    await waitHouse("material collection", "gear.professionMaterials24",{...inventory});
   }
  }
  await c.evaluate(()=>go(2));await c.locator("#hpCatalogOpen5R").click();
  const workButton=action=>c.locator(`[data-hpc-work="${action}"][data-hpc-work-id="${recipe}"]`);
  const workState=()=>c.evaluate(()=>serialize().gear.professionWork24);
  await workButton("start").click();await waitHouse("work start","gear.professionWork24",await workState());
  for(let hour=1;hour<=2;hour++){await workButton("hour").click();await waitHouse("work hour "+hour,"gear.professionWork24",await workState());}
  const craft=c.locator(`[data-hpc-craft="${recipe}"]`);assert(await craft.isEnabled());await craft.click();
  await waitHouse("craft consumes stock","gear.professionMaterials24",{});
  const made=JSON.parse(row.originalJson).gear;assert.equal(made.magicItems.find(x=>x.id===potion)?.qty,1);assert.equal(made.professionHistory24.length,1);assert.deepEqual(made.professionWork24,{});
  await waitHouse("crafted native item","gear.magicItems",made.magicItems);await waitHouse("work history","gear.professionHistory24",made.professionHistory24);
  await d.evaluate(()=>{go(11);window.crypto.getRandomValues=buf=>{buf.fill(2);return buf};});
  const potions=d.locator('[data-house-potions]');if(!(await potions.evaluate(e=>e.open)))await potions.locator("summary").click();
  const hpBefore=await d.evaluate(()=>S.play.hp),max=await d.evaluate(()=>hpTotal());
  await potions.locator(`[data-ps-key="${potion}"][data-potion-mode="bonus"]`).click();
  await waitHouse("drinking the crafted potion","play.hp",Math.min(max,hpBefore+8));
  const used=JSON.parse(row.originalJson);assert.equal(used.gear.magicItems.find(x=>x.id===potion)?.qty||0,0);assert.deepEqual(used.gear.professionMaterials24,{});assert.equal(used.gear.professionHistory24.length,1);assert.deepEqual(used.houseP0.professionChoices,{primary:"alchemy",secondary:"gathering"});
  await waitHouse("consumed potion", "gear.magicItems",used.gear.magicItems);
  for(const p of [c,d]){const local=JSON.parse(await p.evaluate(()=>localStorage.getItem("dnd5r:char:qa-house-wizard")));delete local.ts;const cloud={...used};delete cloud.ts;assert.deepEqual(local,cloud,"complete native house save matches CAS fixture after cross-device crafting");}
  console.log("HOUSE PROFESSION TWO-DEVICE ACTUAL COLLECTION CRAFT DRINK SYNC PASS");
  // Independent actual creator entry paths. The fixture backend has a single
  // row by design, so finish the previous scenarios and start clean.
  await Promise.all([desktop.close(),phone.close(),houseContext.close(),housePhoneContext.close()]);
  row=null;
  const firstContext=await browser.newContext({viewport:{width:1440,height:900}});
  const firstPhone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  for(const x of [firstContext,firstPhone])await x.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
  const fresh=await firstContext.newPage();fresh.on("pageerror",e=>errors.push(e.message));
  await fresh.goto(base+"/index.html?view=sheet");
  await fresh.waitForFunction(()=>!!window.__dnd5rCloudRosterBridge?.noteNativeSaved);
  const makeDraft=async p=>p.evaluate(()=>{
   for(const id of ["firstVisitModal","rulesetModal"])document.getElementById(id)?.classList.remove("open");
   newChar();S.ruleset="2024";S.cls=CLASSES.find(c=>c.n==="戰士");S.bg=BACKGROUNDS.find(b=>b.n==="農夫");S.sp=SPECIES.find(x=>x.n==="矮人");
   S.level=1;S.classLevels={"戰士":1};S.method="custom";S.base={str:16,dex:13,con:15,int:10,wis:12,cha:8};S.bonusMode="21";S.bonus={b2:"con",b1:"str",c1:"",c2:"",c3:""};
   S.classConfirmed=true;S.bgConfirmed=true;S.spConfirmed=true;S.speciesChoicesConfirmed=true;S.abilitiesConfirmed=false;
   document.getElementById("fName").value="QA Cloud First";
   if(!saveCurrent(true))throw Error("first native save failed");
   // The fixture seeds confirmed origin/base state directly, as above.
   // newChar() already rendered the empty disabled confirmation bar; go(2)
   // only navigates, so render the native ability controls and update before
   // attempting the real confirmation. Do not force the button or change the
   // actual validation/confirmation state.
   go(2);renderMethod();renderBonus();update();
   if(!abilitiesReady()||document.getElementById("confirmAbilities")?.disabled!==false)throw Error("native draft ability setup not ready");
   return S.id;
  });
  const firstId=await makeDraft(fresh),initialWrites=writes;
  await fresh.waitForFunction(id=>JSON.parse(localStorage.getItem("dnd5r:convex-sync:"+id)||"null")?.pendingFirst===true,firstId);
  await fresh.locator('.site-cloud-sync-trigger').click();
  const firstDialog=fresh.locator('.site-cloud-sync-dialog');
  await firstDialog.getByText("草稿待確認",{exact:true}).waitFor();
  await firstDialog.getByRole("button",{name:"關閉同步視窗"}).click();
  await fresh.evaluate(id=>deleteChar(id),firstId);
  assert(await fresh.evaluate(id=>!!localStorage.getItem("dnd5r:char:"+id),firstId),"claimed draft cannot be erased by the local-only delete path");
  await fresh.waitForTimeout(5300);assert.equal(writes,initialWrites,"draft must not upload before final confirmation");
  // Finish via the real native confirm button while disconnected, then reload
  // once connected: durable owner intent must survive the page change.
  await firstContext.setOffline(true);
  await fresh.locator('#confirmAbilities').click();
  await fresh.waitForFunction(id=>JSON.parse(localStorage.getItem("dnd5r:char:"+id)||"null")?.abilitiesConfirmed===true,firstId);
  assert.equal(writes,initialWrites);
  await firstContext.setOffline(false);await fresh.reload();
  for(let i=0;i<100&&row?.characterId!==firstId;i++)await new Promise(r=>setTimeout(r,200));
  assert.equal(row?.characterId,firstId,"authenticated new role automatically appears in cloud without manual import");
  assert.equal(writes,initialWrites+1);
  await fresh.waitForFunction(id=>JSON.parse(localStorage.getItem("dnd5r:convex-sync:"+id)||"null")?.baseline?.revision===1,firstId);
  const receiver=await firstPhone.newPage();receiver.on("pageerror",e=>errors.push(e.message));
  await receiver.goto(base+"/index.html?view=sheet");await receiver.evaluate(()=>{for(const id of ["firstVisitModal","rulesetModal"])document.getElementById(id)?.classList.remove("open")});
  await receiver.locator('#btnRoster').click();await receiver.locator('#rosterModal [data-cloud-open]').click();
  await receiver.waitForFunction(id=>serialize().id===id,firstId);assert.equal(await receiver.evaluate(()=>serialize().abilitiesConfirmed),true);
  assert.equal(writes,initialWrites+1,"fresh device only reads the automatically saved cloud role");
  await Promise.all([firstContext.close(),firstPhone.close()]);row=null;
  // A guest save that predates login must *not* attach itself to whichever
  // account signs in. Its user explicitly confirms migration in the roster.
  const guestContext=await browser.newContext({viewport:{width:390,height:844}});
  await guestContext.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
  const guest=await guestContext.newPage();guest.on("pageerror",e=>errors.push(e.message));
  await guest.goto(base+"/index.html?qa-seed=1");await guest.waitForFunction(()=>typeof newChar==="function");
  const guestId=await makeDraft(guest);await guest.locator('#confirmAbilities').click();
  await guest.waitForFunction(id=>JSON.parse(localStorage.getItem("dnd5r:char:"+id)||"null")?.abilitiesConfirmed===true,guestId);
  const guestWrites=writes;await guest.goto(base+"/index.html?view=sheet");await guest.waitForFunction(()=>!!window.__dnd5rCloudRosterBridge?.noteNativeSaved);
  await guest.waitForTimeout(5300);assert.equal(writes,guestWrites);assert.equal(await guest.evaluate(id=>localStorage.getItem("dnd5r:convex-sync:"+id),guestId),null);
  await guest.evaluate(()=>{for(const id of ["firstVisitModal","rulesetModal"])document.getElementById(id)?.classList.remove("open")});
  await guest.locator('#btnRoster').click();guest.once('dialog',dialog=>dialog.accept());await guest.locator('#rosterModal [data-import]').click();
  for(let i=0;i<75&&row?.characterId!==guestId;i++)await new Promise(r=>setTimeout(r,200));
  assert.equal(row?.characterId,guestId);assert.equal(writes,guestWrites+1);await guestContext.close();
  console.log("AUTHENTICATED FIRST SAVE/OFFLINE RELOAD/PHONE READ; GUEST EXPLICIT MIGRATION PASS");
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({actualCreator:true,independentBrowserContexts:2,viewport:[1440,390],syntheticTransport:true,completeNativeSaveFields:fields,phoneToDesktop:true,desktopToPhone:true,reload:true,conflictPreserved:true,offlineReconnect:true,transientRetry:true,houseV12Sync:true,houseProfessionCraftSync:true,writes,errors}));
 }finally{await browser.close();server.close()}
})().then(()=>{
 const choice=require("node:child_process").spawnSync(process.execPath,[path.join(root,"cloud-free/tests/qa-profession-review-ui-browser.cjs")],{stdio:"inherit",env:{...process.env,QA_URL:""}});
 if(choice.error||choice.status!==0)throw choice.error||new Error("GM profession review browser gate failed");
}).catch(e=>{console.error(e);process.exitCode=1});
