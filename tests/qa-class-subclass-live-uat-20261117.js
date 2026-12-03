"use strict";
const assert=require("node:assert/strict");
const crypto=require("node:crypto"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
const SITE=(process.env.QA_LIVE_SITE||"https://linheng1230.github.io/TRPG_playercheet/").replace(/\/?$/,"/");
const QA_SHA=process.env.QA_EXPECTED_SHA||"";
const sum=buf=>crypto.createHash("sha256").update(buf).digest("hex");
(async()=>{
 // Release parity uses the exact reviewed artifact produced by prepare-pages-site.cjs.
 // PR CI probes current production only; it never claims release byte parity.
 const probeOnly=process.env.QA_SKIP_PARITY==="1";
 let local;
 if(!probeOnly){
  assert(/^[0-9a-f]{40}$/.test(QA_SHA),"Published build requires an exact 40-character commit SHA");
  const artifact=process.env.QA_PAGES_ARTIFACT;
  assert(artifact,"QA_PAGES_ARTIFACT must point to the reviewed Pages artifact directory");
  const manifest=JSON.parse(fs.readFileSync(path.join(artifact,"site-version.json"),"utf8"));
  assert.equal(manifest.sha,QA_SHA,"Reviewed artifact commit mismatch");
  local=fs.readFileSync(path.join(artifact,"index.html"));
  assert(local.toString("utf8").includes('name="dnd5r-build-version" content="'+QA_SHA+'"'),"Reviewed artifact HTML build SHA mismatch");
 }
 const response=await fetch(SITE+"index.html?live-class-qa="+encodeURIComponent(QA_SHA),{cache:"no-store"});
 assert.equal(response.status,200,"Production Pages must be reachable");
 const live=Buffer.from(await response.arrayBuffer());
 if(!probeOnly)assert.equal(sum(live),sum(local),"Published index.html differs from the reviewed repository version; wait for deployment, do not claim Live PASS");
 const browser=await chromium.launch({headless:true,...(process.env.CI?{}:{channel:"chrome"})});
 const routes=[
  {cls:"遊俠",sub:"獵人",level:3,key:"hunterPrey"},
  {cls:"遊俠",sub:"獵人",level:7,key:"hunterDefense"},
  {cls:"野蠻人",sub:"野心之道",level:6,key:"wildAspect"},
  {cls:"法師",sub:"預言師",level:10,key:"thirdEye"}
 ];
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(SITE+"?qa="+encodeURIComponent(QA_SHA),{waitUntil:"networkidle"});
   const firstVisit=page.locator("#firstVisitModal.open");
   if(await firstVisit.isVisible()){
    await firstVisit.locator("#firstVisitExpert").click();
    await firstVisit.waitFor({state:"hidden"});
    await page.locator("#rulesetModal.open").waitFor({state:"visible"});
   }
   if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
   if(!probeOnly){
    // Three verified truncation regressions: quotes inside unescaped HTML attributes
    // must not terminate the canonical tooltip before the end of its rule text.
    for(const item of [{cls:"吟遊詩人",level:20,key:"造物之言"},
                       {cls:"德魯伊",level:2,key:"荒野變身"},
                       {cls:"邪術師",level:1,key:"魔能祈喚"}]){
     const probe=await page.evaluate(({cls,level,key})=>{
      S.ruleset="2024";S.cls=CLASSES.find(c=>c.n===cls);S.level=level;S.sub=null;
      const el=document.createElement("div");
      el.innerHTML=featSpan(key,{cls,sub:"",lv:level});
      return {text:el.querySelector("[data-tip]")?.getAttribute("data-tip")||"",
              full:window.ZIZI_5R_FULL_FEATURE_RULES?.[cls+"||"+key+"|"+level]||""};
     },item);
     assert(probe.full.length>70,item.key+" canonical rule unavailable");
     assert.equal(probe.text,probe.full,item.key+" live tooltip HTML attribute truncated");
    }
   }
   for(const item of routes){
    const data=await page.evaluate(({cls,sub,level,key})=>{
     S.ruleset="2024";S.cls=CLASSES.find(c=>c.n===cls);S.level=level;
     S.sub=PROG_2024[cls].subs.findIndex(x=>x.n===sub);S.subConfirmed=true;
     S.base={str:12,dex:14,con:14,int:12,wis:16,cha:18};
     S.classChoices2024={};S.invocations=new Set();pendingSubclass=null;
     go(5);
     const select=document.querySelector('select[data-c24key="'+key+'"]');
     const details=select?.parentElement?.querySelector(".class-choice-variant-preview");
     const options=[...details?.querySelectorAll(".choice-menu-option")||[]];
     const ruleKey={hunterPrey:"獵手的殺技",hunterDefense:"防禦戰術",wildAspect:"荒野形貌",thirdEye:"天眼通"}[key];
     const ruleLevel={hunterPrey:3,hunterDefense:7,wildAspect:6,thirdEye:10}[key];
     const spec=exclusiveChoiceSpec5R(cls,sub,ruleKey,ruleLevel);
     // Compare to the SAME canonical content renderer used by the view: its
     // semantic section labels intentionally restructure punctuation, not effects.
     const expected=spec?.options?.map(o=>{
      const node=document.createElement("div");
      node.innerHTML=featureInlineHTML(selectedExclusiveRule5R(spec,o));
      return node.textContent.trim();
     })||[];
     return {found:!!select,details:!!details,options:options.map(x=>x.textContent.trim()),
             source:expected,
             before:JSON.stringify({sub:S.sub,choices:S.classChoices2024,confirmed:S.subConfirmed}),
             overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
    },item);
    assert(data.found&&data.details,item.key+" not visible on live Pages "+width);
    const clean=s=>String(s||"").replace(/\s+/g,"");
    assert(data.options.length>=2&&data.source.length===data.options.length,item.key+" canonical option count mismatch "+width);
    assert(data.options.every((txt,i)=>data.source[i]&&clean(txt).includes(clean(data.source[i]))),
           item.key+" rendered option mechanics differ from canonical source renderer "+width);
    const currentDetail=page.locator('select[data-c24key="'+item.key+'"]').locator("xpath=..").locator(".class-choice-variant-preview");
    await currentDetail.locator("summary").click();
    assert(await currentDetail.evaluate(el=>el.open),"Current ability details must open by touch/click");
    const after=await page.evaluate(()=>JSON.stringify({sub:S.sub,choices:S.classChoices2024,confirmed:S.subConfirmed}));
    assert.equal(after,data.before,item.key+" preview changed selection");
    assert(data.overflow<=2,item.key+" horizontal overflow "+data.overflow+" at "+width);
    if(!process.env.CI){
     const dir=path.resolve(__dirname,"../tmp/qa-class-live");
     fs.mkdirSync(dir,{recursive:true});
     await page.screenshot({path:path.join(dir,item.key+"-"+width+".png")});
    }else{
     const dir=path.resolve(__dirname,"../tmp/qa-class-live");
     fs.mkdirSync(dir,{recursive:true});
     await page.screenshot({path:path.join(dir,item.key+"-"+width+".png")});
    }
    console.log("PUBLISHED_PREVIEW_PASS",JSON.stringify({width,key:item.key,options:data.options.length,overflow:data.overflow}));
   }
   assert.deepEqual(errors,[],"Live browser errors");
   await page.close();
  }
 }finally{await browser.close();}
 if(probeOnly)console.log("PRODUCTION_PREVIEW_PROBE_PASS",JSON.stringify({site:SITE}));
 else console.log("PUBLISHED_SHA256_PARITY_PASS",JSON.stringify({site:SITE,expected:sum(local),sha:QA_SHA}));
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
