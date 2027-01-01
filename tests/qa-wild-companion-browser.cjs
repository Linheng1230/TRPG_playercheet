"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".webp":"image/webp"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM}:{})});
try{for(const width of [390,1440]){
 const ctx=await b.newContext({viewport:{width,height:900}}),p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());await p.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof renderPlayStatusTab==="function"&&!!window.WarlockFamiliar);
 const fixture=async (house=false,level=2)=>p.evaluate(({house,level})=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="德魯伊");S.classConfirmed=true;S.level=level;S.classLevels={"德魯伊":level};S.sp=SPECIES.find(x=>x.n==="人類");S.bg=BACKGROUNDS.find(x=>x.n==="農夫");S.method="array";for(const a of ABILITIES)S.base[a.k]=a.k==="wis"?16:a.k==="con"?14:10;S.play={hp:null,res:{ws:0},resMax:{},turn:{action:false,bonus:false,reaction:false,move:0}};S.slotsUsed={};S.familiar=null;document.querySelector("#fName").value="QA 荒野夥伴";if(house)S.houseP0={profile:HouseRulesP0.PROFILE,groups:null,choice:null,hp:{}};go(11);if(!saveCurrent(true))throw Error("fixture save");return {gear:JSON.stringify(S.gear),owl:ZIZI_5R_CREATURES.find(x=>x.name==="Owl"&&x.source==="XMM").id}}, {house,level});
 let f=await fixture(false);
 const deck=p.locator("[data-wild-companion]");
 assert.equal(await deck.count(),1);
 assert.equal(await deck.evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"action","Wild Companion overrides Find Familiar to a Magic action and must be in the primary group");
 assert.equal(await p.evaluate(()=>{const a=classFeatureGrantedSpells2024();return a.filter(x=>x.n===SPELLS.find(x=>x.eng==="Speak with Animals").n&&x.mode==="prepared").length}),1);
 assert.equal(await p.evaluate(()=>classFeatureGrantedSpells2024().some(x=>x.n===SPELLS.find(x=>x.eng==="Find Familiar").n)),false);
 await deck.locator("summary").click();
 for(const kind of ["action","resource","condition"]){const cue=deck.locator("[data-wild-companion-cues] .rule-em-"+kind).first();assert(await cue.isVisible(),kind+" visible cue");assert(await cue.evaluate(e=>parseFloat(getComputedStyle(e).fontWeight)>=600&&getComputedStyle(e).color!==getComputedStyle(e.parentElement).color),kind+" visual hierarchy");}
 await deck.locator("[data-wild-companion-creature]").selectOption(f.owl);
 await deck.locator("[data-wild-companion-cost]").selectOption("ws");
 await deck.locator("[data-wild-companion-confirm]").check();
 await deck.locator('[data-ps-action="wild-companion-cast"]').click();
 assert.deepEqual(await p.evaluate(()=>({familiar:S.familiar,ws:S.play.res.ws,slots:S.slotsUsed,action:S.play.turn.action,gear:JSON.stringify(S.gear)})),{familiar:{creatureId:f.owl,spirit:"fey",notes:"",status:"present",wildCompanion:true},ws:1,slots:{},action:true,gear:f.gear});
 const card=p.locator('.psc-card[data-psc-kind="familiar"]');assert.equal(await card.count(),1);
 assert.equal(await card.locator(".wf-attributes .wf-item").count(),6);
 assert.match(await card.innerText(),/妖精/);assert.match(await card.innerText(),/黑暗視覺.*120/);assert.match(await card.innerText(),/不能攻擊/);
 assert.match(await card.locator(".wf-stats").innerText(),/護甲等級\s+11/);assert.match(await card.locator(".wf-stats").innerText(),/生命值\s+1/);assert.match(await card.locator(".wf-stats").innerText(),/60 呎/);assert.match(await card.textContent(),/飛掠/);
 assert.equal(await card.locator(".ci-material").count(),0);
 assert(await deck.locator('[data-ps-action="wild-companion-cast"]').isDisabled());
 await card.locator('[data-ps-action="creature"]').click();
 assert.equal(await p.locator("#warlockFamiliar .wf-attributes .wf-item").count(),6);assert.equal(await p.locator("#warlockFamiliar [data-wf-spirit]").count(),0);
 await p.evaluate(()=>{const id=S.id;loadChar(id);go(11)});
 assert.equal(await p.evaluate(()=>S.familiar.wildCompanion&&S.familiar.spirit==="fey"),true);
 await p.locator('#playStatusBody [data-ps-action="rest-short"]').click();await p.locator("#psRestDialog [data-rest-submit]").click();await p.waitForFunction(()=>document.querySelector("#psRestDialog")?.textContent?.includes("短休完成"));await p.locator("#psRestDialog [data-rest-close]").click();assert.equal(await p.evaluate(()=>S.familiar?.wildCompanion),true);
 await p.locator('#playStatusBody [data-ps-action="rest-long"]').click();await p.waitForFunction(()=>document.querySelector("#psRestDialog")?.textContent?.includes("長休完成"));await p.locator("#psRestDialog [data-rest-close]").click();assert.equal(await p.evaluate(()=>S.familiar),null);await p.locator('#playStatusBody [data-ps-action="undo"]').click();assert.equal(await p.evaluate(()=>S.familiar?.wildCompanion),true);
 // Actual level edit must suspend the historical Wild Companion without deleting it.
 await p.locator("#stepNav .nav-primary").getByRole("button",{name:"角色創建",exact:true}).click();
 await p.locator("#stepNav .nav-secondary button").filter({hasText:/升級|1 級特性/}).click();
 await p.locator("#lvDown").click();assert.equal(await p.evaluate(()=>S.level),1);
 await p.locator("#stepNav .nav-primary").getByRole("button",{name:"跑團狀態",exact:true}).click();
 const suspended=async()=>{
  assert.equal(await p.evaluate(()=>S.familiar?.wildCompanion),true);
  assert.equal(await p.evaluate(()=>WarlockFamiliar.isStoredEligible(ZIZI_5R_CREATURES.find(x=>x.id===S.familiar.creatureId),S)),false);
  assert.equal(await card.locator(".wf-stats,.psc-hp-controls").count(),0);
  assert.match(await card.locator(".psc-note").innerText(),/歷史紀錄（資格暫停）/);
  assert.equal(await p.evaluate(()=>PlayStatusCreatures5R.adjust(S,"familiar",S.familiar.creatureId,"","damage",1)),false);
  assert.equal(await deck.count(),0);
 };
 await suspended();
 await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof S!=="undefined"&&S.cls);
 if(!await p.locator("#playStatusBody").isVisible())await p.locator("#stepNav .nav-primary").getByRole("button",{name:"跑團狀態",exact:true}).click();
 await suspended();
 // Old cached validator erroneously says "valid": current projection and HP gate still reject.
 await p.evaluate(()=>{window.qaOldValidator=WarlockFamiliar.isStoredEligible;WarlockFamiliar.isStoredEligible=()=>true;renderPlayStatusTab()});
 try{
  assert.equal(await card.locator(".wf-stats,.psc-hp-controls").count(),0);
  assert.match(await card.locator(".psc-note").innerText(),/歷史紀錄（資格暫停）/);
  assert.equal(await p.evaluate(()=>PlayStatusCreatures5R.adjust(S,"familiar",S.familiar.creatureId,"","damage",1)),false);
 }finally{await p.evaluate(()=>{WarlockFamiliar.isStoredEligible=window.qaOldValidator;delete window.qaOldValidator;renderPlayStatusTab()})}
 f=await fixture(true);await deck.locator("summary").click();await deck.locator("[data-wild-companion-creature]").selectOption(f.owl);await deck.locator("[data-wild-companion-cost]").selectOption("l1");await deck.locator("[data-wild-companion-confirm]").check();await deck.locator('[data-ps-action="wild-companion-cast"]').click();assert.deepEqual(await p.evaluate(()=>({ws:S.play.res.ws,slot:S.slotsUsed.l1,marker:S.familiar?.wildCompanion,gear:JSON.stringify(S.gear)})),{ws:0,slot:1,marker:true,gear:f.gear});await p.locator('#playStatusBody [data-ps-action="undo"]').click();assert.equal(await p.evaluate(()=>S.familiar),null);assert.equal(await p.evaluate(()=>S.slotsUsed.l1??0),0);
 await fixture(false);await p.evaluate(id=>{S.familiar={creatureId:id,spirit:"celestial",status:"present",notes:"ordinary"};renderPlayStatusTab()},f.owl);
 await p.locator('#playStatusBody [data-ps-action="rest-long"]').click();await p.waitForFunction(()=>document.querySelector("#psRestDialog")?.textContent?.includes("長休完成"));await p.locator("#psRestDialog [data-rest-close]").click();assert.deepEqual(await p.evaluate(()=>S.familiar),{creatureId:f.owl,spirit:"celestial",status:"present",notes:"ordinary"});
 await fixture(false);await deck.locator("summary").click();await deck.locator("[data-wild-companion-creature]").selectOption(f.owl);await deck.locator("[data-wild-companion-confirm]").check();await p.evaluate(()=>{window.qaOriginalSave=window.saveCurrent;window.saveCurrent=()=>false});try{await deck.locator('[data-ps-action="wild-companion-cast"]').click();assert.deepEqual(await p.evaluate(()=>({fam:S.familiar,ws:S.play.res.ws,turn:S.play.turn.action})),{fam:null,ws:0,turn:false})}finally{await p.evaluate(()=>{window.saveCurrent=window.qaOriginalSave;delete window.qaOriginalSave})}
 await fixture(false,1);assert.equal(await deck.count(),0);
 await p.evaluate(()=>{S.level=2;S.ruleset="2014";syncRulesetUI();go(11)});assert.equal(await deck.count(),0);
 await fixture(false);await p.evaluate(()=>{const u=new URL(location.href);u.searchParams.set("wow-private","1");history.replaceState(null,"",u);renderPlayStatusTab()});assert.equal(await deck.count(),0);

 assert.deepEqual(errors,[]);await ctx.close();console.log("PASS",width,"native Wild Companion, exact resource, stats, no materials/ordinary prep, reload, long rest and undo, house, level 1 isolation");
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
