"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const url=process.env.QA_URL||"http://127.0.0.1:19761/index.html";
(async()=>{const b=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});try{
 for(const edition of ["2024","2014"])for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:900}}),errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForTimeout(400);
 if(await p.locator("#firstVisitModal.open").count())await p.locator("#firstVisitExpert").click();
 await p.evaluate(ed=>{document.querySelector("#rulesetModal")?.classList.remove("open");resetState();S.ruleset=ed;syncRulesetUI();go(0);renderClasses()},edition);
 await p.locator('[data-class-name="戰士"]').click();
 await p.locator('[data-step="0"] .class-confirm-controls .btn-next').click();
 assert.equal(await p.evaluate(()=>S.cls.n),"戰士");
 const snapshot=()=>p.evaluate(()=>{const o=serialize();delete o.ts;return JSON.stringify(o)});
 async function compare(kind,selector,expected){
  // Drain the existing 900 ms autosave from committing the preceding choice.
  // Retain a real stored baseline and observe beyond the debounce interval
  // so a preview-triggered save cannot pass merely because it is delayed.
  await p.waitForTimeout(1100);
  const persisted=()=>p.evaluate(()=>localStorage.getItem("dnd5r:char:"+S.id));
  const beforeSaved=await persisted();
  assert(beforeSaved,kind+" persisted baseline must exist");
  const before=await snapshot();
  await p.locator(selector).click();
  const wrap=p.locator('[data-creator-comparison="'+kind+'"]');
  assert.equal(await wrap.count(),1,kind+" compare");
  assert((await wrap.locator(".creator-comparison-alternative").innerText()).includes(expected),expected);
  assert.equal(await wrap.locator(".creator-comparison-locked").count(),1);
  assert.equal(await snapshot(),before,kind+" save data unchanged");
  assert.equal(await persisted(),beforeSaved,kind+" persisted data unchanged immediately");
  await p.waitForTimeout(1100);
  assert.equal(await snapshot(),before,kind+" save data unchanged after debounce");
  assert.equal(await persisted(),beforeSaved,kind+" persisted data unchanged after debounce");
  const boxes=await wrap.locator(":scope > section").evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width}}));
  if(width===390)assert(boxes[1].y>boxes[0].y);else assert(boxes[1].x>boxes[0].x);
  assert((await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=2,"overflow "+kind);
  return wrap;
 }
 await compare("class",'[data-class-name="法師"]',"法師");
 const w=await compare("class",'[data-class-name="德魯伊"]',"德魯伊");
 assert((await w.locator(".creator-comparison-locked").innerText()).includes("戰士"));
 const beforeResize=await snapshot();
 const opposite=width===390?1440:390;
 await p.setViewportSize({width:opposite,height:900});
 await p.waitForFunction(()=>{const sections=[...document.querySelectorAll('[data-creator-comparison="class"] > section')];if(sections.length!==2)return false;const [a,b]=sections.map(e=>e.getBoundingClientRect());return innerWidth<=700?b.y>a.y:b.x>a.x});
 assert.equal(await snapshot(),beforeResize,"responsive resize preserves committed character");
 assert((await w.locator(".creator-comparison-alternative").innerText()).includes("德魯伊"),"resize preserves comparison target");
 await p.setViewportSize({width,height:900});
 await p.waitForFunction(()=>{const sections=[...document.querySelectorAll('[data-creator-comparison="class"] > section')];if(sections.length!==2)return false;const [a,b]=sections.map(e=>e.getBoundingClientRect());return innerWidth<=700?b.y>a.y:b.x>a.x});
 await w.locator(".creator-comparison-close").click();
 assert.equal(await w.count(),0);
 await p.evaluate(()=>{go(1);renderOrigin()});
 const bg=p.locator("#bgGrid .pick-card");await bg.filter({hasText:"侍僧"}).first().click();
 if(edition==="2014")await p.evaluate(()=>{S.bgConfirmed=true;renderOrigin()});else await p.locator(".confirm-bg .btn-next").click();
 const bgAlt=bg.filter({hasText:"士兵"}).first();
 assert(await bgAlt.isEnabled());
 const bgCompare=await compare("bg",'#bgGrid .pick-card.creator-preview-only:has-text("士兵")',"士兵");
 if(edition==="2024"){assert.match(await bgCompare.locator(".creator-comparison-locked").innerText(),/角色前史.*角色扮演靈感/s);assert.match(await bgCompare.locator(".creator-comparison-alternative").innerText(),/角色前史.*角色扮演靈感/s);}
 const sp=p.locator("#spGrid .pick-card");await sp.filter({hasText:"矮人"}).first().click();
 await p.evaluate(()=>{S.spConfirmed=true;renderOrigin()});
 await compare("sp",'#spGrid .pick-card.creator-preview-only:has-text("半身人")',"半身人");
 await p.evaluate(()=>{S.level=3;S.classLevels={"戰士":3};S.sub=null;S.subConfirmed=false;go(5);renderLevel()});
 await p.locator("#subGrid [data-sub]").first().click();
 await p.locator("#confirmSubclass").click();
 const alt=p.locator('#subGrid [data-sub="1"]');const name=await alt.locator(".name").innerText();
 const sub=await compare("subclass",'#subGrid [data-sub="1"]',name);
 assert.equal(await p.locator("#subclassPreview").count(),1);
 assert.equal(await p.evaluate(()=>S.sub),0);
 if(edition==="2024"){
  await compare("subclass",'#lvlBody [data-sub-preview="2"]',await p.locator('#subGrid [data-sub="2"] .name').innerText());
  assert.equal(await p.locator("#subclassPreview").count(),1);
 }
 if(edition==="2024"){
  await p.evaluate(()=>{S.level=19;S.classLevels={"戰士":19};S.asi={4:{t:"feat",feat:"演員"}};S.featConfirmed={"戰士|4":"演員"};S.boon="戰鬥威能恩賜";S.boonConfirmed=true;renderLevel()});
  for(const box of await p.locator(".creator-feat-compare").all()){
   const before=await snapshot();await box.locator("select").selectOption({index:1});
   assert.equal(await box.locator(".creator-comparison-layout > section").count(),2);
   assert.equal(await snapshot(),before,"feat/boon comparison saves unchanged");
  }
  assert((await p.locator(".creator-feat-compare").count())>=2);
 }
 await p.evaluate(()=>{go(0);renderClasses();saveCurrent(true)});
 await compare("class",'[data-class-name="法師"]',"法師");
 await p.reload({waitUntil:"domcontentloaded"});
 await p.waitForTimeout(350);
 assert.equal(await p.evaluate(()=>S.cls.n),"戰士");
 assert.equal(await p.evaluate(()=>S.classConfirmed),true);
 assert.equal(await p.locator('[data-creator-comparison="class"]').count(),0,"preview is never persisted");
 await p.evaluate(()=>{go(0);renderClasses()});
 await compare("class",'[data-class-name="法師"]',"法師");
 p.once("dialog",d=>d.accept());await p.locator('[data-step="0"] [data-creator-unlock]').click();
 assert.equal(await p.evaluate(()=>S.classConfirmed),false);
 assert.equal(await p.locator('[data-creator-comparison="class"]').count(),0);
 assert.deepEqual(errors,[]);
 console.log("PASS",edition,width,"class/bg/species/subclass, comparison state isolation, responsive, unlock");
 await p.close();
 }
 }finally{await b.close()}})().catch(e=>{console.error(e.stack);process.exitCode=1});
