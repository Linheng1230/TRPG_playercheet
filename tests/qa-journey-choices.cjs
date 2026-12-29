const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.QA_BROWSER});
 // Optional sharding: QA_SHARD="i/n" partitions the 9 width/profession combos.
 const shard=(()=>{const m=/^(\d+)\/(\d+)$/.exec(process.env.QA_SHARD||"");return m?{i:+m[1],n:+m[2]}:null})();
 let comboIndex=0;
 try{for(const width of [320,390,1440])for(const profession of ["吟遊詩人","牧師","德魯伊"]){
 if(shard&&(comboIndex++%shard.n)!==shard.i)continue;
 const mobile=width<700;
 const p=await browser.newPage({viewport:{width,height:844},reducedMotion:"reduce"});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());p.setDefaultTimeout(15000);
 const l=s=>p.locator(s).first(),click=s=>l(s).click(),pick=(s,v)=>l(s).selectOption(v||{index:1});
 const shot=async name=>{
  if(!process.env.QA_GUIDE_OUT)return;
  require("node:fs").mkdirSync(process.env.QA_GUIDE_OUT,{recursive:true});
  await p.screenshot({path:require("node:path").join(process.env.QA_GUIDE_OUT,name+"-"+width+".png")});
 };
 async function mark(selector,label="等待選擇"){
  console.log(width,selector,label);
  if(mobile){
   const checkShade=!["#confirmAbilities",".confirm-skills button.btn-next","#confirmLanguages","[data-startgear-final]"].includes(selector);
   // One round trip: wait in-page until the target is visible (same condition
   // locator.waitFor() used), then snapshot pointer/shade hidden state in the
   // same frame; Node asserts each item, so nothing is waited-into passing.
   const state=await p.evaluate(({selector,checkShade})=>new Promise((resolve,reject)=>{
    const visible=el=>{
     if(!el)return false;
     const style=getComputedStyle(el);
     if(style.display==="none"||style.visibility==="hidden"||style.visibility==="collapse")return false;
     const rect=el.getBoundingClientRect();
     return rect.width>0&&rect.height>0;
    };
    const deadline=Date.now()+15000;
    const check=()=>{
     try{
      if(visible(document.querySelector(selector))){
       resolve({pointerHidden:!visible(document.querySelector("#dnd5rGuidePointer")),shadeHidden:checkShade?!visible(document.querySelector("#journeyShade")):null});
      }else if(Date.now()>=deadline)reject(new Error("mark timeout waiting for visible "+selector));
      else requestAnimationFrame(check);
     }catch(e){reject(e)}
    };
    check();
   }),{selector,checkShade});
   assert(state.pointerHidden,selector+" guide pointer stays hidden on mobile");
   if(checkShade)assert(state.shadeHidden,"reading and selecting are never dimmed: "+selector);
   return;
  }
  try{await p.waitForFunction(({selector,label})=>{
   const el=document.querySelector(selector),tip=document.querySelector("#dnd5rGuidePointer"),next=document.querySelector("#journeyNext");
   if(!el?.closest(".dnd5r-guide-focus")||tip.hidden||next.innerText!==label||next.disabled!==(label==="等待選擇"))return false;
   const a=el.getBoundingClientRect(),b=tip.getBoundingClientRect();
   const hit=document.elementFromPoint(a.left+a.width/2,a.top+a.height/2);
   return el.contains(hit)&&b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight&&(a.bottom<=b.top||a.top>=b.bottom);
  },{selector,label});}catch(error){
   const layout=await p.evaluate(selector=>{const el=document.querySelector(selector),tip=document.querySelector("#dnd5rGuidePointer"),next=document.querySelector("#journeyNext");const a=el?.getBoundingClientRect(),b=tip?.getBoundingClientRect();const hit=a&&document.elementFromPoint(a.left+a.width/2,a.top+a.height/2);return {step:S.step,scrollY,innerHeight,innerWidth,focus:!!el?.closest(".dnd5r-guide-focus"),tipHidden:tip?.hidden,nextLabel:next?.innerText,nextDisabled:next?.disabled,target:a?.toJSON(),pointer:b?.toJSON(),hit:hit?.outerHTML.slice(0,180),targetContainsHit:el?.contains(hit),fonts:document.fonts.status};},selector);
   console.error("JOURNEY_CHOICE_LAYOUT",JSON.stringify({selector,label,layout}));throw error;
  }
 }
 async function advance(sel){await mark(sel,"前往下一階段");await click(mobile?sel:"#journeyNext")}
 try{
 await p.goto((process.env.QA_BASE||"http://127.0.0.1:18766/")+"index.html?view=creator",{waitUntil:"domcontentloaded"});
 await click("#firstVisitBeginner");await click('#rulesetModal.open [data-ruleset="2024"]');await click("#firstVisitStartGuide");
 await click('#classGrid [data-class-name="'+profession+'"]');await mark(".class-confirm-controls button.btn-next");await click(".class-confirm-controls button.btn-next");if(!mobile)await advance("#next0");else await p.waitForFunction(()=>S.step===1);
 await click("#bgGuide [data-bg-view=all]");
 await p.locator("#bgGrid .pick-card").filter({hasText:"工匠"}).first().click();
 await mark("[data-bg24tool]");await pick("[data-bg24tool]");await mark("#bgDetail [data-originpick]");for(let i=0;i<3&&!await l(".confirm-bg button.btn-next").isEnabled();i++)await p.locator("#bgDetail [data-originpick]").nth(i).click();await mark(".confirm-bg button.btn-next");await click(".confirm-bg button.btn-next");
 await p.locator("#spGrid .pick-card").filter({hasText:"精靈"}).first().click();
 await pick('[data-spch="eSkill"]',"求生");await pick('[data-spch="eLine"]',"卓爾");await pick('[data-spch="eCast"]',"wis");await click("[data-confirm-species-choices]");await click(".confirm-sp button.btn-next");if(!mobile)await advance("#next1");else await p.waitForFunction(()=>S.step===2);
 if(!mobile)await click("#journeyNext");await mark("#academyApplySuggestedAbilities","下一步");await click("#academyApplySuggestedAbilities");await mark("#confirmAbilities");await click("#confirmAbilities");if(!mobile)await advance("#next2");else await p.waitForFunction(()=>S.step===3);
 for(let i=0;i<6&&!await l(".confirm-skills button.btn-next").isEnabled();i++)await click("#skillGrid button.skill-chip:not(.fixed):not(.selected):enabled");
 await mark(".confirm-skills button.btn-next");await click(".confirm-skills button.btn-next");if(!mobile)await advance("#next3");else await p.waitForFunction(()=>S.step===4);await l("#fName").fill("吟遊教學");
 await mark("#fName","下一步");if(!mobile)await click("#journeyNext");
 await mark('[data-language="base1"]');await pick('[data-language="base1"]',"龍語");
 await mark('[data-language="base2"]');
 if(width===390&&profession==="吟遊詩人"){
  await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof S!=="undefined"&&S.cls);
  // Reload restores the saved role, not creator routing; use real page buttons.
  await p.waitForFunction(()=>S.step===0);
  for(const id of ["#next0","#next1","#next2","#next3"])await click(id);
  await p.waitForFunction(()=>S.step===4);
  await mark('[data-language="base2"]');
  assert.equal(await l('[data-language="base1"]').inputValue(),"龍語");
 }
 if(!mobile){await click("#journeyBack");await mark('[data-language="base1"]',"下一步");await click("#journeyNext");}
 await pick('[data-language="base2"]',"矮人語");
 await mark("#confirmLanguages");await shot("languages");await click("#confirmLanguages");if(!mobile)await advance("#next4");else await p.waitForFunction(()=>S.step===5);
 if(profession!=="吟遊詩人"){
  // Use both actual buttons across the matrix. The guide must never choose one.
  const order="#lvlBody [data-order]";
  await mark(order);
  await mark(order+":last-child");
  const orderState=await p.evaluate(order=>({
   active:document.querySelectorAll(order+".active").length,
   descriptions:[...document.querySelectorAll(order)].map(el=>el.getAttribute("data-choice-description")),
   pointer:document.querySelector("#dnd5rGuidePointer")?.innerText??""
  }),order);
  assert.equal(orderState.active,0);
  for(const description of orderState.descriptions){
   assert(description&&(mobile||orderState.pointer.includes(description)),"order choice description in guide pointer: "+description);
  }
  await shot("order-"+profession);
  await click(width===390?order+":last-child":order);
  await mark("#next5","前往下一階段");
  assert.equal(await p.locator(order+".active").count(),1);
  if(!mobile){await click("#journeyBack");await mark(order,"下一步");await click("#journeyNext");await mark("#next5","前往下一階段");}
  if(width===320){
   for(let level=2;level<=7;level++)await click("#lvUp");
   await mark("#lvlBody [data-strike]");
   await mark("#lvlBody [data-strike]:last-child");
   await click("#lvlBody [data-strike]");
   await mark("#lvlBody [data-sub]");
   assert.equal(await l("#next5").isDisabled(),true,"other native level choices remain required");
  }else{
   await advance("#next5");
   await mark("#spellBody [data-cant]:enabled:not(.selected)");
  }
  assert.deepEqual(errors,[]);console.log("ORDER_PASS",profession,width);
  continue;
 }
 for(let i=0;i<3;i++){await mark("[data-c24key=classInstruments]:not(.selected)");await click("[data-c24key=classInstruments]:not(.selected)")}
 await advance("#next5");
 for(const [attr,count] of [["cant",2],["prep",4]])for(let i=0;i<count;i++){
  const s="button[data-"+attr+"]:enabled:not(.selected)";
  await mark(s);await l(s).click({position:{x:5,y:5}});
 }
 await advance("#next6");
 await mark("[data-classgear=A]");await mark("[data-classgear=B]");
 await p.setViewportSize({width,height:760});await mark("[data-classgear=A]");
 await shot("class-gear");if(width!==390){await click("[data-classgear=A]");await mark("#classGearChoice24");assert.equal(await l("#classGearChoice24").inputValue(),"");await pick("#classGearChoice24");}
 await click(width===390?"[data-classgear=B]":"[data-classgear=A]");
 await mark("[data-bggear=A]");await mark("[data-bggear=B]");await shot("background-gear");
 await click(width===1440?"[data-bggear=B]":"[data-bggear=A]");
 await mark("[data-startgear-final]");
 const direct=await l("[data-startgear-finish]").isVisible();
 await click("[data-startgear-final]");
 assert.equal(await p.evaluate(()=>S.step),direct?7:14,"readable action matches its result");
 if(!direct)await advance("#nextGear");
 await p.waitForFunction(()=>S.step===7);
 const snapshot=()=>p.evaluate(()=>JSON.stringify([S.cls.n,S.bg.n,languageSummary().text,S.gear,S.cantrips.size,S.prepared.size]));
 const before=await snapshot();
 assert(await p.evaluate(()=>S.cls.n==="吟遊詩人"&&S.bg.n==="工匠"&&languageSummary().confirmed&&isStartingGear24Final()));
 if(mobile){await click("#btnNewPlayerGuide");await click("#firstVisitCloseGuide");}else await click("#journeyClose");assert.deepEqual(JSON.parse(await snapshot()),JSON.parse(before));
 await click("#btnNewPlayerGuide");await click("#firstVisitStartGuide");await l(mobile?"#academyInlineHint":"#journeyNext").waitFor();
 await click("#academyCoachToggle");assert(!await l("#dnd5rGuidePointer").isVisible());
 await click("#academyCoachToggle");await l(mobile?"#academyInlineHint":"#journeyNext").waitFor();
 await p.keyboard.press("Escape");await l("#academyGuidedCoach").waitFor({state:"hidden"});
 await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>S.cls&&S.bg);
 assert.deepEqual(JSON.parse(await snapshot()),JSON.parse(before));assert(!await l("#academyGuidedCoach").isVisible());
 assert.deepEqual(errors,[]);console.log("BARD_PASS",width);
 }catch(e){console.log(await p.evaluate(()=>[window.S?.step,document.querySelector("#academyCoachHint")?.innerText,document.querySelector(".dnd5r-guide-focus")?.outerHTML.slice(0,120)]),errors);throw e}finally{await p.close()}
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
