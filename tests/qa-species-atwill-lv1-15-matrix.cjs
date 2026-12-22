"use strict";
// Cross-ruleset browser matrix for species innate *limited* cast resources.
// Character profiles are generated from the site's existing canonical species and
// class data; no mirror rules table or production character data is modified.
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
const URL=process.env.QA_URL||"http://127.0.0.1:19992/index.html";
const OUT=process.env.QA_MATRIX_OUT||"tmp/qa-artifacts/species-atwill-lv1-15-20261117";
const levels=Array.from({length:15},(_,i)=>i+1);
const boundaries=[1,2,3,4,5,8,9,12,13,15];
const profiles=[
 {id:"24-drow-druid",ruleset:"2024",cls:"德魯伊",species:"精靈",eLine:"卓爾",kind:"two",cantrips:1,expected:["妖火","黑暗術"]},
 {id:"24-high-elf-wizard",ruleset:"2024",cls:"法師",species:"精靈",eLine:"高等精靈",kind:"two",cantrips:1,expected:["偵測魔法","迷蹤步"]},
 {id:"24-wood-elf-ranger",ruleset:"2024",cls:"遊俠",species:"精靈",eLine:"木精靈",kind:"two",cantrips:1,expected:["大步奔行","行動無蹤"]},
 {id:"24-forest-gnome-cleric",ruleset:"2024",cls:"牧師",species:"侏儒",gLine:"森林侏儒",kind:"pb",cantrips:1,expected:["動物交談"]},
 {id:"24-rock-gnome-bard",ruleset:"2024",cls:"吟遊詩人",species:"侏儒",gLine:"岩石侏儒",kind:"none",cantrips:2,expected:[]},
 {id:"24-infernal-tiefling-warlock",ruleset:"2024",cls:"邪術師",species:"提夫林",fLine:"九獄",kind:"two",cantrips:2,expected:["煉獄叱喝","黑暗術"]},
 {id:"24-abyssal-tiefling-sorcerer",ruleset:"2024",cls:"術士",species:"提夫林",fLine:"深淵",kind:"two",cantrips:2},
 {id:"24-chthonic-tiefling-paladin",ruleset:"2024",cls:"聖武士",species:"提夫林",fLine:"冥界",kind:"two",cantrips:2},
 {id:"24-aasimar-wizard",ruleset:"2024",cls:"法師",species:"阿斯莫",kind:"none",cantrips:1,expected:[]},
 {id:"24-human-druid",ruleset:"2024",cls:"德魯伊",species:"人類",kind:"none",cantrips:0,expected:[]},
 {id:"14-drow-cleric",ruleset:"2014",cls:"牧師",species:"精靈",subrace:"卓爾",kind:"two",cantrips:1,expected:["妖火術","黑暗術"]},
 {id:"14-tiefling-wizard",ruleset:"2014",cls:"法師",species:"提夫林",kind:"two",cantrips:1},
 {id:"14-forest-gnome-warlock",ruleset:"2014",cls:"邪術師",species:"侏儒",subrace:"森林侏儒",kind:"none",cantrips:1,expected:[]}
];
const wanted=p=>p.kind==="pb"?1:p.kind==="two"?Number(p.level>=3)+Number(p.level>=5):0;
const pb=lv=>Math.floor((lv-1)/4)+2;
function setup(p){
 resetAll();S.ruleset=p.ruleset;syncRulesetUI();
 S.cls=CLASSES.find(x=>x.n===p.cls);if(!S.cls)throw Error("Unknown class "+p.cls);
 S.sp=(p.ruleset==="2014"?SPECIES_2014:SPECIES_2024).find(x=>x.n===p.species);
 if(!S.sp)throw Error("Unknown species "+p.species);
 S.spChoices={};for(const key of ["eLine","gLine","fLine","subrace"])if(p[key])S.spChoices[key]=p[key];
 if(p.eLine)S.spChoices.eCast="wis";if(p.gLine)S.spChoices.gCast="wis";if(p.fLine)S.spChoices.fCast="cha";
 S.level=p.level;S.classLevels={[p.cls]:p.level};S.sub=null;
 S.base={str:12,dex:14,con:14,int:10,wis:18,cha:16};
 S.play={hp:null,hpMax:null,thp:0,hd:null,ds:{s:0,f:0},insp:false,res:{},resMax:{},custom:[],notes:"QA_"+p.id+"_"+p.level};
 S.slotsUsed={l1:1,l2:0};
 const name="QA_"+p.id+"_Lv"+p.level;document.getElementById("fName").value=name;
 renderFinal();go(11); /* go(11) renders play-status; second render was duplication */
 const grants=playStatusSpeciesSpellGrants().map(g=>({n:g.name,max:g.max,k:g.k}));
 const cantripCount=featGrantedSpells({keepDistinctSources:true}).filter(x=>x.lv===0).length;
 // Batch the read-only DOM checks that used to be per-combo locator round-trips
 // (at-will count, heading count, per-grant card count/innerText/buttons,
 // overflow, slot usage, modal state) into this one evaluate. Node still
 // asserts every value separately under the profile/level/width label.
 const resourcesEl=document.querySelector("#psResources");
 const cards=[...document.querySelectorAll("#psResources [data-ps-resource]")];
 const grantCards=grants.map(g=>{
  const matches=cards.filter(el=>el.dataset.psResource===g.k);
  return {count:matches.length,
   text:matches.length===1?matches[0].innerText:"",
   buttons:matches.length===1?matches[0].querySelectorAll('button[data-ps-action="res"]').length:0};
 });
 // Equivalent of locator("#psResources").getByText(heading).count(): count the
 // innermost elements whose normalized text contains the heading.
 const headingNeedle="物種／種族免費施法";
 const normText=s=>s.replace(/\s+/g," ").trim().toLowerCase();
 const headingCount=resourcesEl&&normText(resourcesEl.textContent).includes(headingNeedle)?[...resourcesEl.querySelectorAll("*")].filter(el=>
  !["SCRIPT","STYLE","NOSCRIPT"].includes(el.tagName)&&
  normText(el.textContent).includes(headingNeedle)&&
  ![...el.children].some(child=>normText(child.textContent).includes(headingNeedle))
 ).length:0;
 return {grants,cantripCount,grantCards,headingCount,
  atWillCount:document.querySelectorAll("#psResources .ps-species-unlimited").length,
  overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
  slotL1:S.slotsUsed.l1||0,
  modal:{firstVisitOpen:!!document.querySelector("#firstVisitModal.open"),
   rulesetOpen:!!document.querySelector("#rulesetModal.open")},
  // Full-character serialize() only for combos whose sample file is written.
  ...(p.saveSample?{serialized:serialize()}:{})};
}
// Dismiss boot/overlay modals through their real buttons, only when open,
// then wait for them to disappear. No-op (and no waiting) when none is open.
async function dismissOpenModals(page,modal){
 if(!modal.firstVisitOpen&&!modal.rulesetOpen)return;
 if(modal.firstVisitOpen)await page.locator("#firstVisitExpert").click();
 if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();
 await page.waitForFunction(()=>!document.querySelector("#firstVisitModal.open,#rulesetModal.open"));
}
// Boot opens the first-visit/ruleset modal asynchronously (DOMContentLoaded
// handler), so keep a guard for its appearance: wait conditionally until it
// shows (bounded by the former fixed sleep, so worst case is no slower than
// before), then dismiss it. Returns as soon as the modal appears.
async function dismissBootModals(page,appearTimeoutMs){
 await page.waitForFunction(()=>document.querySelector("#firstVisitModal.open,#rulesetModal.open"),null,{timeout:appearTimeoutMs}).catch(()=>{});
 await dismissOpenModals(page,await page.evaluate(()=>({firstVisitOpen:!!document.querySelector("#firstVisitModal.open"),rulesetOpen:!!document.querySelector("#rulesetModal.open")})));
}
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 const result={source:URL,profiles:profiles.map(x=>x.id),date:new Date().toISOString(),checked:[],samples:[],status:"RUNNING"};
 try{
  for(const width of [320,390,480,1440]){
   const page=await browser.newPage({viewport:{width,height:width===1440?900:850}});
   page.setDefaultTimeout(11000);
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   page.on("dialog",d=>d.accept());
   await page.goto(URL+"?qa-atwill="+width+"-"+Date.now(),{waitUntil:"domcontentloaded",timeout:45000});
   // These runtime functions are loaded by defer scripts after DOMContentLoaded; wait for actual dependencies.
   await page.waitForFunction(()=>typeof isStartingGear24Final==="function"&&typeof spellLinkedTextHTML2024==="function",null,{timeout:20000});
   await dismissBootModals(page,350); // Former fixed 350ms sleep, now appearance-conditional.
   // Optional sharding: QA_SHARD="i/n" partitions combos by global index.
   // No QA_SHARD = full matrix exactly as before.
   const shard=(()=>{const m=/^(\d+)\/(\d+)$/.exec(process.env.QA_SHARD||"");return m?{i:+m[1],n:+m[2]}:null})();
   let comboIndex=0;
   for(const template of profiles){
    const chunkLevels=([320,480].includes(width)?boundaries:levels)
      .filter(()=>!shard||(comboIndex++%shard.n)===shard.i);
    // Batch one evaluate per profile chunk (per-combo CDP round trips cost
    // ~30%); Node still asserts every value under its profile/level label.
    // Click combos re-run setup individually below to restore page state.
    const chunk=chunkLevels.length?await page.evaluate(([src,cfgs])=>{
      const setupFn=eval("("+src+")");
      return cfgs.map(cfg=>{try{return setupFn(cfg)}catch(e){return{__error:String(e&&e.stack||e)}}});
    },[setup.toString(),chunkLevels.map(level=>({...template,level,saveSample:width===390&&[1,3,5,9,13,15].includes(level)}))]):[];
    for(const [chunkPos,level] of chunkLevels.entries()){
     const saveSample=width===390&&[1,3,5,9,13,15].includes(level);
     const p={...template,level,saveSample},label=p.id+" LV"+level+" "+width+"px";
     let state=chunk[chunkPos];
     assert(!state.__error,label+" setup error "+state.__error);
     // Boot guard already dismissed the async modal and resetAll schedules
     // no reopen. If a modal is nevertheless open, dismiss it and re-run
     // this combo individually (batch state was measured under the overlay
     // and the page has since moved to the chunk's last combo).
     if(state.modal.firstVisitOpen||state.modal.rulesetOpen){
      await dismissOpenModals(page,state.modal);
      state=await page.evaluate(setup,p);
     }
     const overflow=state.overflow;
     const expected=wanted(p);
     assert.equal(state.grants.length,expected,label+" limited count "+JSON.stringify(state.grants));
     assert(state.grants.every(x=>x.max>0),label+" species resources must all be finite");
     assert.equal(state.atWillCount,0,label+" at-will card present");
     assert.equal(state.headingCount,expected?1:0,label+" heading without limited grants");
     assert(state.cantripCount>=p.cantrips,label+" original cantrips were deleted");
     if(p.expected)for(const [i,name] of p.expected.entries()){
      if(p.kind==="two" && level<(i===0?3:5))continue;
      assert(state.grants.some(g=>g.n===name),label+" expected innate spell "+name+" not present "+JSON.stringify(state.grants));
     }
     for(const [i,grant] of state.grants.entries()){
      assert(grant.k.startsWith("species-cast:"),label+" bad namespaced key");
      assert.equal(grant.max,p.kind==="pb"?pb(level):1,label+" proficiency scaling");
      const card=state.grantCards[i];
      assert.equal(card.count,1,label+" missing counter "+grant.n);
      assert(card.text.includes("已使用 0 / "+grant.max),label+" counter maximum incorrect");
      assert.equal(card.buttons,2,label+" action buttons missing");
     }
     assert(overflow<=2,label+" horizontal overflow="+overflow);
     if(saveSample){
      const sample=path.join(OUT,p.id+"-lv"+level+".json");
      fs.writeFileSync(sample,JSON.stringify(state.serialized,null,2),"utf8");
      result.samples.push({id:p.id,level,file:path.basename(sample)});
     }
     // UI consume/undo, slot isolation, short/long rest and serializer round-trip
     // at proficiency and spell unlock boundaries for distinct class/lineage combinations.
     if(expected>0&&[3,5,9,13,15].includes(level)&&width!==320){
      // Batching left the page on the chunk's last combo; restore this
      // combo's exact state before the real-click sequence.
      const fresh=await page.evaluate(setup,p);
      if(fresh.modal.firstVisitOpen||fresh.modal.rulesetOpen)await dismissOpenModals(page,fresh.modal);
      const g=fresh.grants[0],card=page.locator('#psResources [data-ps-resource="'+g.k+'"]');
      const beforeSlot=fresh.slotL1;
      await card.locator('button[data-ps-action="res"][data-ps-delta="1"]').click();
      const spent=await page.evaluate(k=>({text:document.querySelector('#psResources [data-ps-resource="'+k+'"]')?.innerText||"",slotL1:S.slotsUsed.l1||0}),g.k);
      assert(spent.text.includes("已使用 1 / "+g.max),label+" spend failed");
      assert.equal(spent.slotL1,beforeSlot,label+" spell slot altered");
      await page.locator('#playStatusBody [data-ps-action="undo"]').click();
      assert((await card.innerText()).includes("已使用 0 / "+g.max),label+" undo failed");
      await card.locator('button[data-ps-action="res"][data-ps-delta="1"]').click();
      const saved=await page.evaluate(()=>serialize());
      assert.equal(saved.play.res[g.k],1,label+" save lost usage");
      const restore=await page.evaluate(obj=>{const o=deserialize(obj);renderFinal();go(11); /* go(11) renders play-status; second render was duplication */return {ok:o.ok,used:S.play.res,modal:{firstVisitOpen:!!document.querySelector("#firstVisitModal.open"),rulesetOpen:!!document.querySelector("#rulesetModal.open")}}},saved);
      assert(restore.ok&&restore.used[g.k]===1,label+" JSON round-trip failed");
      await dismissOpenModals(page,restore.modal);
      await page.locator('#playStatusBody [data-ps-action="rest-short"]').click();
      await page.locator('#psRestDialog [data-rest-submit]').click();
      assert((await card.innerText()).includes("已使用 1 / "+g.max),label+" short rest restored incorrectly");
      await page.locator('#psRestDialog [data-rest-close]').click();
      await page.locator('#playStatusBody [data-ps-action="rest-long"]').click();
      assert((await card.innerText()).includes("已使用 0 / "+g.max),label+" long rest failed");
      await page.locator('#psRestDialog [data-rest-close]').click();
     }
     result.checked.push({profile:p.id,edition:p.ruleset,cls:p.cls,species:p.species,level,width,finite:state.grants.map(x=>({name:x.n,max:x.max})),atWillResources:0,canonicalCantrips:state.cantripCount,overflow,pass:true});
    }
   }
   assert.deepEqual(errors,[],"runtime errors at "+width+"px");
   if(process.env.QA_MATRIX_SCREEN){
    const screenshot=path.join(OUT,"resource-list-"+width+"px.png");
    await page.screenshot({path:screenshot,fullPage:false});
    result["screenshot"+width]=screenshot;
   }
   await page.close();
   console.log("PASS viewport",width,"cases",result.checked.filter(x=>x.width===width).length);
  }
  result.status="PASS";
  console.log("PASS SPECIES AT-WILL LV1-LV15 MATRIX",JSON.stringify({cases:result.checked.length,profiles:profiles.length,widths:[320,390,480,1440],samples:result.samples.length}));
 }catch(e){result.status="FAIL";result.error=String(e.stack||e);console.error(result.error);process.exitCode=1}
 finally{result.completed=new Date().toISOString();fs.writeFileSync(path.join(OUT,"report.json"),JSON.stringify(result,null,2),"utf8");await browser.close()}
})();