/* 2024 Creator: one shared, dismissible teaching surface.
 * Quiz recommendations preselect ONLY through the original unconfirmed UI, never bypass locks.
 * Character data lives exclusively in S and its canonical save/export paths.
 */
(function(){
"use strict";
if(typeof S==="undefined"||!document.querySelector("main > .workspace"))return;
const params=new URLSearchParams(location.search);
const bridge=window.DND5RAcademyBridge;
const route=bridge?.getRoute?.();
const quizEntry=params.get("academy")==="1" &&
  params.get("returnURL")==="academy.html" &&
  params.get("returnStep")==="quiz.result" &&
  route?.source==="quiz"&&route.returnStep==="quiz.result"&&
  route.creatorStepId==="creator.class"&&route.suggestion?.kind==="class"&&
  route.suggestion.catalogVersion==="2024"&&S.ruleset==="2024";
const classRef=quizEntry&&CLASSES.some(c=>c.n===route.suggestion.canonicalRef)?route.suggestion.canonicalRef:"";
let recommendation=null;
if(classRef){
 try{
  const progress=bridge.restoreProgress();
  const quiz=window.ZIZI_CLASS_FIT_5R;
  const catalog=window.DND5RAcademyCatalog2024;
  if(progress?.questionSetId==="class-fit-5r-v"+quiz?.version &&
    catalog?.edition==="2024"&&progress.answers){
   const result=quiz.evaluate(progress.answers,catalog);
   if(result?.status==="READY") recommendation=result.recommendations.find(r=>r.classRef===classRef)||null;
  }
 }catch(_){/* The quiz metadata is optional; never affect Creator startup. */}
}
const selectedName=classRef;
const order={
 "野蠻人":["str","con","dex","wis","cha","int"],
 "吟遊詩人":["cha","dex","con","wis","int","str"],
 "牧師":["wis","con","str","dex","cha","int"],
 "德魯伊":["wis","con","dex","int","cha","str"],
 "戰士":["str","con","dex","wis","cha","int"],
 "武僧":["dex","wis","con","str","cha","int"],
 "聖武士":["str","cha","con","wis","dex","int"],
 "遊俠":["dex","wis","con","str","int","cha"],
 "遊蕩者":["dex","con","wis","cha","int","str"],
 "術士":["cha","con","dex","wis","int","str"],
 "邪術師":["cha","con","dex","wis","int","str"],
 "法師":["int","con","dex","wis","cha","str"]
};
const labels={str:"力量",dex:"敏捷",con:"體質",int:"智力",wis:"感知",cha:"魅力"};
const valueList=[15,14,13,12,10,8];
const sourceClass=()=>S.cls?.n||(typeof pendingClassChoice!=="undefined"?pendingClassChoice?.n:null);
const canUse=()=>Number.isInteger(S.step)&&S.step>=0&&(S.step<=7||S.step===14||S.step===11);
function plan(){
 const cls=sourceClass(),keys=order[cls];
 if(!keys||keys.length!==6||new Set(keys).size!==6)return null;
 const base=Object.fromEntries(keys.map((k,i)=>[k,valueList[i]]));
 const allowed=Array.isArray(S.bg?.ab)?S.bg.ab:[];
 const bonus2=keys.find(k=>allowed.includes(k));
 const bonus1=keys.find(k=>allowed.includes(k)&&k!==bonus2);
 return {base,bonus2,bonus1,cls};
}
// Only quiz to a NEW, blank class selection. Existing/draft characters are not overwritten.
function preselectClass(){
 if(!selectedName||S.classConfirmed||S.cls||S.bg||S.sp||S.skillsConfirmed)return;
 if(typeof pendingClassChoice!=="undefined"&&pendingClassChoice)return;
 const card=[...document.querySelectorAll("#classGrid [data-class-name]")]
   .find(e=>e.dataset.className===selectedName);
 if(card&&!card.disabled){
  card.click(); // existing Creator sets pendingClassChoice, not S.cls
  requestAnimationFrame(()=>{
   const selected=document.querySelector("#classGrid [data-class-name].selected");
   if(!selected||selected.dataset.className!==selectedName)return;
   const box=selected.getBoundingClientRect();
   if(box.top<100||box.bottom>window.innerHeight-12)
     selected.scrollIntoView({behavior:"instant",block:"center"});
  });
 }
}
// When arriving at origin, preview both selections via original click handlers.
// The player's own earlier choice always takes precedence.
function preselectOrigin(){
 if(!recommendation||!S.classConfirmed||S.cls?.n!==selectedName||S.skillsConfirmed||S.step!==1)return;
 for(const [kind,ref] of [["bg",recommendation.background?.ref],["sp",recommendation.species?.ref]]){
  if(!ref||(kind==="bg"?(S.bg||S.bgConfirmed):(S.sp||S.spConfirmed)))continue;
  const data=kind==="bg"?BACKGROUNDS:SPECIES;
  const grid=document.getElementById(kind==="bg"?"bgGrid":"spGrid");
  const idx=data.findIndex(x=>x.n===ref);
  const card=idx>=0?grid?.children[idx]:null;
  if(card&&card.matches("button")&&!card.disabled)card.click();
 }
}
function badgeSelected(){
 if(!selectedName||S.ruleset!=="2024"||S.step!==0)return;
 const card=[...document.querySelectorAll("#classGrid [data-class-name]")]
   .find(e=>e.dataset.className===selectedName);
 if(!card||!card.classList.contains("selected")||card.querySelector(".academy-quiz-inline-badge"))return;
 const badge=document.createElement("span");
 badge.className="academy-quiz-inline-badge";
 badge.textContent="適性測驗選擇";
 card.append(badge);
}
const workspace=document.querySelector("main > .workspace");
const mobileGuide=matchMedia("(max-width:700px)");
const style=document.createElement("style");
style.textContent=`
.academy-quiz-inline-badge{display:block;color:#396148;font-size:12.5px;font-weight:700;margin:5px auto 0}
#academyGuidedCoach{position:sticky;top:8px;z-index:30;border:1px solid #a69a7c;border-left:5px solid #466a52;border-radius:10px;background:#fcf8ec;color:#28372d;padding:10px 14px;margin:12px auto;max-width:960px;box-shadow:0 3px 14px #302a1d1c;font-family:"Microsoft JhengHei",system-ui,sans-serif;line-height:1.7;font-size:15.5px}
#academyGuidedCoach .coach-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
#academyGuidedCoach strong{font-size:1.03rem}
#academyGuidedCoach .coach-body{margin-top:7px}
#academyGuidedCoach .coach-body p{margin:0}
#academyGuidedCoach.is-collapsed .coach-body{display:none}
#academyGuidedCoach button{min-height:44px;padding:6px 12px;border:1px solid #446756;border-radius:7px;background:transparent;color:#315245;font:inherit;font-weight:700;cursor:pointer}
#academyFinishReview{margin-top:12px;border-top:1px solid #b7a88a;padding-top:10px}
#academyFinishReview .coach-acts{display:flex;gap:6px;flex-wrap:wrap;margin:7px 0}
#academyFinishReview a:not([hidden]){display:inline-flex;align-items:center;min-height:44px;padding:6px 12px;border-radius:7px;background:#34594a;color:#fff;text-decoration:none;font-weight:700}
#academyGuidedCoach button:focus-visible,#academyAbilitySuggestion button:focus-visible{outline:3px solid #1666a2;outline-offset:3px}
#academyAbilitySuggestion{border:1px solid #b7a88a;border-left:4px solid #52745b;background:#fbf5e7;padding:12px 14px;border-radius:9px;margin:12px 0;font-size:15px;line-height:1.7}
#academyAbilitySuggestion p{margin:0 0 8px}
#academyAbilitySuggestion .ability-suggestion-value{display:inline-block}
#academyAbilitySuggestion .ability-practice-score{color:#24495c}
#academyAbilitySuggestion .ability-practice-mod{color:#315441}
#academyAbilitySuggestion button{min-height:44px;padding:8px 16px;border:1px solid #34594a;border-radius:7px;color:white;background:#34594a;font:inherit;font-weight:700;cursor:pointer}
#academyAbilitySuggestion button:disabled{opacity:.55;cursor:not-allowed}
@media(max-width:600px){#academyGuidedCoach{top:0;padding:8px 11px;font-size:15px}#academyGuidedCoach:not(.is-collapsed){max-height:34vh;overflow:auto}#academyAbilitySuggestion{font-size:15px}}
#academyInlineHint{grid-column:1/-1;margin:8px 0;padding:8px 10px;border-inline-start:3px solid #52745b;background:#fbf5e7;color:#28372d;font-size:15px;line-height:1.5}
#academyMobileClassRules>summary{min-height:44px;display:list-item;padding:10px 0;cursor:pointer}
@media(max-width:700px){
 #academyGuidedCoach .coach-body>p,#academyGuidedCoach .coach-body>small,#academyGuidedCoach .coach-body>.coach-acts{display:none}
 #classGrid .class-confirm-controls:has(#academyCompareClasses) .btn-next{background:#34594a;color:#fff;border-color:#34594a}
 #academyCompareClasses{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:4px 10px;color:#315245;text-decoration:underline}
 .dnd5r-guide-focus{outline-offset:0!important;box-shadow:none!important}
 #journeyShade{box-shadow:0 0 0 100vmax rgba(23,30,25,.23)}
 body[data-guide-mobile-creating] #sharedDiceDock .sd-toggle[aria-expanded="false"]{display:none!important}
 #academyInlineHint:has(+.ps-run-hud){padding-inline-end:94px;white-space:pre-line}
 .academy-step-rules>summary{min-height:44px;cursor:pointer;padding:10px 0}
 .academy-step-rules>.step-hint{padding-inline-start:8px}
 #classDetail[data-guide-compact] .row{word-break:normal}
 body[data-guide-mobile-creating] #spellBody button:is([data-cant],[data-book],[data-prep]):enabled{position:relative}
 body[data-guide-mobile-creating] #spellBody button:is([data-cant],[data-book],[data-prep]):enabled .sn>span:first-child{max-width:calc(100% - 76px)}
 body[data-guide-mobile-creating] #spellBody button:is([data-cant],[data-book],[data-prep]):enabled::after{content:"選取";position:absolute;top:3px;right:4px;min-width:56px;min-height:44px;display:grid;place-items:center;border:1px solid #52745b;border-radius:6px;color:#315441;background:#f4f7f1;font-size:13px;font-weight:700}
 body[data-guide-mobile-creating] #spellBody button:is([data-cant],[data-book],[data-prep]):enabled:is(.selected,.inbook)::after{content:"已選";color:white;background:#34594a}
 body[data-guide-mobile-creating] [data-guide-spells-ready].active>.step-nav:has(#next6:enabled){position:sticky;bottom:env(safe-area-inset-bottom,0px);z-index:8;flex-direction:row;align-items:center;padding:7px 6px;background:var(--panel);box-shadow:0 -2px 8px #302a1d1c}
 body[data-guide-mobile-creating] [data-guide-spells-ready].active>.step-nav:has(#next6:enabled)>button{min-height:44px;width:auto;padding-inline:8px}
 body[data-guide-mobile-creating] [data-guide-spells-ready].active>.step-nav:has(#next6:enabled)>.btn-back{flex:0 0 auto}
}
#academySpellKeyHelp{display:block;margin-top:6px;color:#315441;font:600 13px/1.5 system-ui,sans-serif}
#academyPlaySpellHelp,#academyPlayWeaponHelp{border-inline-start:3px solid #52745b;padding:0 8px;font-size:14px;color:#28372d}
#academyPlaySpellHelp>summary,#academyPlayWeaponHelp>summary{min-height:44px;padding:9px 0;font-weight:700;cursor:pointer}
#academyPlaySpellHelp>p,#academyPlayWeaponHelp>p{margin:4px 0 7px;line-height:1.5}
@media print{#academyGuidedCoach,#academyAbilitySuggestion,#academyInlineHint,#academyPlaySpellHelp,#academyPlayWeaponHelp{display:none!important}}
`;
document.head.append(style);
const guide=document.createElement("aside");
guide.id="academyGuidedCoach";
guide.setAttribute("aria-label","創角逐步教學");
const header=document.createElement("div");header.className="coach-heading";
const heading=document.createElement("strong");heading.id="coachHeading";
const toggle=document.createElement("button");toggle.type="button";toggle.id="academyCoachToggle";
toggle.setAttribute("aria-controls","academyCoachBody");
const body=document.createElement("div");body.id="academyCoachBody";body.className="coach-body";
const message=document.createElement("p");message.id="coachLead";
const info=document.createElement("p");info.id="coachStatus";
info.setAttribute("aria-live","polite");
body.append(message,info);
const coachHint=document.createElement("p");
coachHint.id="academyCoachHint";coachHint.className="coach-hint";
const coachActs=document.createElement("div");coachActs.className="coach-acts";
function coachButton(id,title){const b=document.createElement("button");b.id=id;b.type="button";b.textContent=title;return b;}
const hintPrev=coachButton("academyCoachPrev","上一步");
const hintNext=coachButton("academyCoachNext","下一提示 →");
const hintLocate=coachButton("academyCoachLocate","定位選項");
const hintStop=coachButton("academyCoachStop","結束教學");
coachActs.append(hintLocate,hintPrev,hintNext,hintStop);
body.append(coachHint,coachActs);
const finish=document.createElement("section");finish.id="academyFinishReview";finish.hidden=true;
const finishTitle=document.createElement("strong");finishTitle.textContent="角色卡核對與下一步";
const finishNote=document.createElement("p");
const missing=document.createElement("div");missing.className="coach-acts";
const saveButton=coachButton("academySaveCharacter","儲存目前角色");
const saveStatus=document.createElement("p");saveStatus.setAttribute("role","status");
const practiceLink=document.createElement("a");practiceLink.id="academyFirstSession";
practiceLink.addEventListener("click",event=>{
 if(practiceLink.getAttribute("href")!=="#finalSkillPractice")return;
 const panel=document.getElementById("finalSkillPractice");
 if(!panel||panel.hidden)return;
 event.preventDefault();
 panel.open=true;
 document.getElementById("finalPracticeSkill")?.focus({preventScroll:true});
 panel.scrollIntoView({block:"center",behavior:"instant"});
});
const playButton=coachButton("academyStartPlay","直接進入跑團狀態");
playButton.addEventListener("click",()=>go(11));
saveButton.addEventListener("click",()=>{
 if(!S.cls){saveStatus.textContent="請先選擇職業。";return;}
 saveStatus.textContent=saveCurrent(false)?"已儲存目前角色至本機，未同步雲端。":"本機儲存失敗，請匯出 JSON。";
});
const finishActions=document.createElement("div");finishActions.className="coach-acts";
finishActions.append(saveButton,playButton);
finish.append(finishTitle,finishNote,missing,finishActions,saveStatus);body.append(finish);
function creationReviewChecks(blocked){
 return [
  [0,"職業",!!S.cls&&!!S.classConfirmed&&startingGearReady2014()],
  [1,"背景／物種",!!S.bg&&!!S.sp&&!!S.bgConfirmed&&!!S.spConfirmed&&speciesChoicesReady()&&backgroundChoicesReady14()&&(S.ruleset!=="2024"||!S.sp?.ch?.length||S.speciesChoicesConfirmed)],
  [2,"屬性",!!S.abilitiesConfirmed&&abilitiesReady()],
  [3,"技能",skillsReady()],
  [4,"角色資訊／語言",!!document.getElementById("fName")?.value.trim()&&languageSummary().confirmed],
  ...(blocked?[[blocked.step,blocked.step===5?"專長法術":"法術",false]]:[]),
  ...(S.ruleset==="2024"?[[14,"初始裝備",isStartingGear24Final()]]:[])
 ];
}
function reviewFinish(){
 finish.hidden=S.step!==7;
 if(finish.hidden){practiceLink.remove();return;}
 // Preview and draft saving stay available; beginner practice requires a ready role.
 const blocked=initialSpellBlock2024();
 const incomplete=creationReviewChecks(blocked).filter(x=>!x[2]);
 const signature=incomplete.map(x=>x[0]).join(",")+"|"+S.ruleset+"|"+(S.id||"");
 if(finish.dataset.review!==signature){
  finish.dataset.review=signature;saveStatus.textContent="";
  missing.replaceChildren();
  for(const [i,label] of incomplete){const b=coachButton("academyReview"+i,"回到"+label);b.addEventListener("click",()=>go(i));missing.append(b);}
  finishNote.textContent=incomplete.length?"仍待確認，可先存草稿。":"基本項目已核對。用這張角色卡練一次。";
 }
 saveButton.disabled=!S.cls;
 if(S.ruleset==="2024"&&!S.dlcId&&!blocked){
  const native=document.getElementById("finalSkillPractice");
  const inline=mobileGuide.matches&&!houseP0Enabled()&&!incomplete.length&&native&&!native.hidden&&
   !document.getElementById("next5").disabled&&!document.getElementById("next6").disabled;
  practiceLink.href=inline?"#finalSkillPractice":"./home.html?step=practice.intro";
  practiceLink.textContent=inline?"用這個角色練擲骰":"學習第一次跑團（2024）";
  finishActions.insertBefore(practiceLink,inline?saveButton:playButton);
 }else practiceLink.remove();
 playButton.hidden=!!blocked;
 playButton.disabled=!S.cls;
}
header.append(heading,toggle);guide.append(header,body);workspace.prepend(guide);
const pointer=document.createElement("div");pointer.id="dnd5rGuidePointer";pointer.setAttribute("role","group");pointer.setAttribute("aria-label","操作提示");pointer.hidden=true;document.body.append(pointer);
const shade=document.createElement("div");
shade.id="journeyShade";shade.hidden=true;shade.setAttribute("aria-hidden","true");document.body.append(shade);
const caption=document.createElement("div");
caption.setAttribute("aria-live","polite");
caption.style.whiteSpace=coachHint.style.whiteSpace="pre-line";
const back=coachButton("journeyBack","上一步"),next=coachButton("journeyNext","下一步"),close=coachButton("journeyClose","結束教學");
pointer.append(caption,back,next,close);
pointer.addEventListener("keydown",event=>{
 if(event.key==="ArrowDown"&&activeHighlight){
  const control=activeHighlight.matches("button,select,input")?activeHighlight:activeHighlight.querySelector("button:enabled,select:enabled,input:enabled,summary,a[href]");
  if(control){event.preventDefault();control.focus();}
 }
 if(event.key==="ArrowRight"){event.preventDefault();if(!next.disabled)next.click();}
 if(event.key==="ArrowLeft"){event.preventDefault();back.click();}
});
back.onclick=()=>hintPrev.click();
next.onclick=()=>hintNext.click();
close.onclick=()=>hintStop.click();
const dialogOpen=()=>!!document.querySelector(".modal-bg.open,dialog[open],#sharedDicePanel:not([hidden])");
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"&&!event.defaultPrevented&&(!pointer.hidden||inlineHint.isConnected||!!compactClass)&&!dialogOpen()&&!event.target.matches("select,input,textarea")){
  hintStop.click();document.getElementById("btnNewPlayerGuide")?.focus();
 }
});
const coachTargets={
  7:[
   ["#finalSheet .head-info","先核對角色名稱與等級。"],
   ["#finalSheet .fs-statrow","HP 是生命值，AC 是護甲等級；點先攻可擲出手順序。"],
   ["#finalSheet .fs-abrow","主持人指定檢定或豁免時，點對應的數字。"],
   ["#final-jump-skills","點技能數字擲骰；有熟練才加上該技能的熟練加值。"],
   ["#final-jump-class","展開特性，查看何時能用。"],
   ["#finalSheet .spell-sheet","點法術查施法時間、距離與效果。"],
   ["#final-jump-equipment","核對裝備和金幣。"],
   ["#finalJumpNav","點章節名稱直接跳轉。"],
   ["[data-step='7'] .fs-toolbar","用這個角色練擲骰，或直接進入跑團。"]
  ],
  11:[
   [".ps-run-hud","HP 是生命值，AC 是護甲等級；速度是每回合可移動的距離。"],
   ["#psStats","開啟進階數值，點先攻擲 d20（20 面骰）＋先攻加值。"],
   ["#psSkills","溜過守衛：點隱匿擲 d20＋敏捷調整值；隱匿熟練才加熟練。"],
   [".ps-abilities","嘗試行動用檢定；抵抗危險用豁免。由主持人指定。"],
   ["#psActions","先看動作；特性允許才用附贈動作，反應要等觸發時機。"],
   [".ps-run-magic","戲法不耗法術位；施法前先查環階與專注。"],
   ["#psRest","主持人宣布休息再按；短休可花生命骰回血。"]
  ],
};
let hintIndex=0,lastGuideStep=-1,activeHighlight=null,currentKey="",follow=true,requestedGearField=null;
const visible=el=>!!el?.getClientRects().length&&getComputedStyle(el).visibility!=="hidden";
const find=selector=>Array.from(document.querySelectorAll(selector)).find(visible);
const usable=el=>visible(el)&&!el.matches(":disabled,[aria-disabled=true]");
function stageButton(){
 return find(S.step===7?"[data-step='7'] .fs-to-play":S.step===14?"#nextGear":"#next"+S.step);
}
// Build a fresh path from the native controls after every render. A required
// action ends the available path until the creator accepts the player's input.
function targets(){
 const rows=[];
 function add(key,node,note,wait=false){
  const el=typeof node==="string"?find(node):node;
  if(visible(el)&&!el.matches(":disabled"))rows.push({key,el,note,wait});
 }
 const gate=stageButton(),ready=usable(gate);
 const pending=(root)=>Array.from(document.querySelectorAll(root+" select:enabled")).find(x=>visible(x)&&!x.value);
 function choice(key,el,note){add(key,el,note,true);}
 function group(el){return el?.closest(".skill-grid,.spell-grid,.asi-block,.play-box")||el?.parentElement;}
 if(coachTargets[S.step]){
  for(const [sel,note] of coachTargets[S.step])add(sel,sel,note);
  return rows;
 }
 switch(S.step){
 case 0:{
  const confirm=find("[data-step='0'] .class-confirm-controls button.btn-next:enabled");
  add("class","#classGrid","點職業卡，看近戰、施法或支援怎麼玩。",!confirm&&!S.classConfirmed);
  if(confirm)choice("confirmClass",confirm,"選定前可以繼續比較。");
  if(S.ruleset==="2014"&&S.classConfirmed){
   add("kit",".start-gear-builder","選裝備包或起始金幣。");
   if(!ready)choice("gold","#rollStartGold14:enabled","擲出起始金幣。");
   const weapon=pending(".start-gear-builder");
   if(weapon)choice("weapon"+Array.from(document.querySelectorAll("[data-sg14-weapon]")).indexOf(weapon),weapon,"選一件裝備。");
  }
  break;
 }
 case 1:{
  for(const [id,label,done] of [["bg","背景",S.bgConfirmed],["sp","物種或種族",S.spConfirmed]]){
   const root="#"+id+"Detail",confirm=find(".confirm-"+id+" button.btn-next:enabled");
   add(id,"#"+id+"Grid",id==="bg"?"選冒險前的身分，看看會哪些技能。":"點物種卡，看天生能力。",!(id==="bg"?S.bg:S.sp));
   if(done)continue;
   const field=pending(root),special=find(root+" [data-confirm-species-choices]:enabled");
   if(field)choice(id+":"+Array.from(document.querySelectorAll(root+" select")).indexOf(field),field,"選一項"+label+"選項。");
   else if(special)choice("speciesChoices",special,"確認剛選的物種特性。");
   else if(confirm)choice(id+"Confirm",confirm,"確認後會鎖定"+label+"。");
   else{
    const pick=find(root+" [data-originpick]:enabled,"+root+" button.skill-chip:enabled");
    choice(id+"Options",group(pick)||find(root), "依標示數量選滿。");
   }
   break;
  }
  break;
 }
 case 2:{
  add("method","#methodTabs","第一次玩可用標準陣列；高分留給職業常用屬性。");
  add("suggest","#academyAbilitySuggestion","不確定怎麼分？可套用職業建議。");
  if(!ready){
   const roll=S.method==="double-ordered"&&houseP0Enabled()?find("#houseRollGroups:enabled"):null;
   const pick=S.method==="double-ordered"&&houseP0Enabled()?find("#houseOrderedArea [data-house-group]:enabled"):null;
   const confirm=find("#confirmAbilities:enabled");
   if(roll)choice("houseRoll",roll,"房規：擲兩組屬性，只擲一次。");
   else if(pick)choice("houseGroup","#houseOrderedArea","選一整組；不能混搭或換順序。");
   else if(confirm)choice("scoresOK",confirm,"檢定用調整值，不直接加屬性分數。");
   else if(ABILITIES.every(a=>S.base[a.k]!=null)&&!bonusReady()&&find("#bonusPick"))choice("bonus","#bonusPick","分配背景加值。");
   else choice("scores",S.method==="roll"&&ABILITIES.every(a=>S.base[a.k]==null)&&find("#rollBtn:enabled")||find("#abilityGrid"),S.method==="point"?document.getElementById("methodInfo").textContent+"。調整分數後，點數會同步更新。":"分配六項屬性；標準陣列的每個分數只能用一次。");
  }
  break;
 }
 case 3:{
  const ok=find(".confirm-skills button.btn-next:enabled");
  if(!ready)choice(ok?"skillsOK":"skills",ok||find("#skillGrid"),ok?"技能已選齊。":
   find("#skillGrid .creator-skill-reference")?"看卡片用途，挑你想常用的技能。":"選滿技能；熟練的技能擲骰會加成。");
  break;
 }
 case 4:{
  const compact=!!find("[data-compact-character-details]");
  if(!compact)add("name","#fName",ready?"名字和故事可稍後再填。":"取個名字；故事可以晚點寫。");
  const fields=Array.from(document.querySelectorAll("select[data-language]")).filter(usable);
  const left=fields.filter(x=>!x.value).length;
  for(const field of fields){
   const label=field.closest(".row")?.querySelector(".label")?.firstChild?.textContent||"語言";
   add("lang:"+field.dataset.language,field,field.value?label+"已選，可再改。":compact?"想想旅途中會跟誰交談，再挑語言。":"還要選 "+left+" 種語言。",!field.value);
   if(!field.value)break;
  }
  if(!left)choice("languagesOK","#confirmLanguages:enabled",compact?"選好了，就繼續。":"確認後會鎖定語言。");
  break;
 }
 case 5:{
  const root="#lvlBody ";
  // Reuse the exact options, translated names and descriptions rendered by
  // the creator. Keep answered groups available for review with 上一步.
  for(const key of ["order","strike"]){
   const selector="button[data-"+key+"]:enabled";
   const options=find(root+selector)?.closest(".bonus-mode");
   if(!options)continue;
   const selected=options.querySelector(".active");
   const descriptions=Array.from(options.querySelectorAll(selector),button=>
    button.textContent.trim()+" · "+button.dataset.choiceDescription
   );
   const intro=selected?"已選「"+selected.textContent.trim()+"」。":"比較效果，選一項。";
   add(key,options,[intro,...descriptions].join("\n"),!selected);
   if(!selected)return rows;
  }
  if(ready)break;
  const confirm=find(root+".class-confirm-controls button.btn-next:enabled,"+root+"#subclassConfirm button:enabled");
  const field=Array.from(document.querySelectorAll("#lvlBody select:enabled:not(#multiAdd)")).find(x=>visible(x)&&!x.value);
  const multi=Array.from(document.querySelectorAll(root+"[data-max]:enabled:not(.selected)")).find(visible);
  const subclass=S.subConfirmed?null:find(root+"[data-sub]:enabled");
  const mastery=find(root+"[data-mw]:enabled:not(.selected)");
  const chip=subclass||multi||mastery||find(root+"[data-originpick]:enabled");
  const el=confirm||group(subclass)||field||group(chip)||find(root+"button.btn-next:enabled")||group(find(root+"button.skill-chip:enabled"));
  if(!el)break;
  const key=el.id||chip?.dataset.c24key||chip?.dataset.c14key||Array.from(document.querySelectorAll("#lvlBody *")).indexOf(el);
  choice("level:"+key,el,confirm?"確認選到的職業能力。":field&&!subclass?"選一項職業能力。":chip?.hasAttribute("data-sub")?"比較子職業能力，選一個方向。":chip===mastery&&mastery&&visible(document.getElementById("firstLevelHint"))?"點武器可選取，再點一次可取消。":"維持 1 級，補齊這級的必選能力。");
  break;
 }
 case 6:{
  if(S.ruleset==="2024"){
   const ci=castInfo();
   if(ci)for(const [key,count,total,label] of [["cant",S.cantrips.size,ci.cant,mobileGuide.matches?"戲法不用花法術位；點名稱看規則；按「選取」加入":"戲法不用花法術位"],["book",S.spellbook.size,ci.book?spellbookMax():0,"先選記進法術書的法術"],["prep",S.prepared.size,ci.prep,ci.book?"從法術書選要準備的法術。書裡有「儀式」標記的法術，也能直接讀書施放儀式，不用準備":ci.name==="術士"&&S.level===1&&!S.dlcId&&!S.wowClassId&&!houseP0Enabled()?"選起始準備法術；術士職業升級時可換一項":"選這次冒險要準備的法術"]]){
    if(!total||count===total||key==="book"&&count>total)continue;
    const selected=key==="book"?".inbook":".selected";
    const button=find("#spellBody [data-"+key+"]:enabled"+(count>total?selected:":not("+selected+")"));
    if(button){choice(key,group(button),label+"。目前 "+count+" / "+total+"。");break;}
   }
  }else if(!ready){
   for(const ci of castingProfiles2014()){
    const st=spellStore2014(ci.name);
    let key;
    if(st.cantrips.length!==ci.cant)key="cantrips";
    else if(ci.kind==="book"){
     if(st.book.length<ci.bookMax)key="book";
     else if(st.prepared.length>ci.prep)key="prepared";
    }else if(st.known.length>ci.prep||ci.kind!=="prepared"&&st.known.length!==ci.prep)key="known";
    if(!key)continue;
    const selector='#spellBody button[data-sc="'+CSS.escape(ci.name)+'"][data-sk="'+key+'"]:enabled';
    const b=find(selector+":not(.selected)")||find(selector);
    choice("spells14:"+ci.name+key,group(b),ci.name+"的"+({cantrips:"戲法",book:"法術書",prepared:"準備法術",known:"法術"})[key]+"還沒選齊。");
    break;
   }
  }
  break;
 }
 case 14:{
  for(const [key,attr,field,title] of [["class","classgear","#classGearChoice24","職業"],["bg","bggear","#bgGearGame24","背景"]]){
   const button=find("[data-"+attr+"]:enabled");
   if(!button)continue;
   const pick=find(field+":enabled");
   const note=pick&&!pick.value?"A 要先選"+(key==="class"?"樂器或工具":"賭具")+"；B 直接領金幣。":title+"：選裝備或金幣。";
   const needsField=requestedGearField===field&&pick&&!pick.value;
   add(key+"Gear",button.closest(".play-box")||button.parentElement,note,!needsField);
   if(needsField)choice(key+"Pick",pick,"先選一項物品，再領取 A。");
   break;
  }
  choice("gearOK","[data-startgear-final]:enabled","兩份方案已選齊，確認領取。");
  choice("originReturn","#startingGearStepBody [data-go]:enabled","先完成背景與物種。");
  break;
 }
 }
 if(ready)add("advance",gate,([6,14].includes(S.step)?initialSpellBlock2024()?.note:null)||(S.step===6?"法術已核對，可以繼續。":S.step===5?"第一次玩可以先留在 1 級。":"選擇已完成。"));
 const stop=rows.findIndex(x=>x.wait);
 return stop<0?rows:rows.slice(0,stop+1);
}
const inlineHint=document.createElement("p");
inlineHint.id="academyInlineHint";inlineHint.setAttribute("role","status");
let compactClass=null;
function mobileClassPreview(){
 const detail=document.getElementById("classDetail");
 const confirm=document.querySelector(".step-panel[data-step='0'] .class-confirm-controls button.btn-next:enabled");
 const selected=S.step===0&&!S.classConfirmed&&!S.dlcId?pendingClassChoice:null;
 const show=mobileGuide.matches&&enabled&&!collapsed&&selected&&confirm&&detail&&!detail.hidden;
 if(compactClass&&(!show||compactClass.confirm!==confirm||!compactClass.rules.isConnected)){
  const {rules,title,intro,compare,original,confirm:button,oldLabel}=compactClass;
  if(title&&rules.isConnected){rules.before(...Array.from(rules.children).slice(1));rules.remove();title.hidden=false;intro.remove();delete detail.dataset.guideCompact;}
  if(button.isConnected){button.textContent=oldLabel;original.hidden=false;compare.remove();}
  compactClass=null;
 }
 if(!show||compactClass)return;
 const original=confirm.parentElement.querySelector("strong");
 if(!original)return;
 let rules=detail.querySelector("[data-native-class-rules]"),title=null,intro=null;
 if(!rules){
  const [heading,...rows]=detail.querySelectorAll(":scope > .row");
  if(!heading||!rows.length)return;
  title=heading;rules=document.createElement("details");rules.id="academyMobileClassRules";
  const summary=document.createElement("summary");summary.textContent="查看職業規則";
  intro=document.createElement("p");intro.textContent=displayName5R("classes",selected.n)+"｜還沒選定";
  title.hidden=true;detail.dataset.guideCompact="";
  detail.append(intro,rules);rules.append(summary,...rows);
 }
 const compare=document.createElement("a");compare.id="academyCompareClasses";compare.href="#classGrid";compare.textContent="繼續比較";
 compare.onclick=event=>{
  event.preventDefault();
  const card=document.querySelector("#classGrid .pick-card.selected");
  card?.scrollIntoView({block:"center"});card?.focus({preventScroll:true});
 };
 compactClass={rules,title,intro,compare,original,confirm,oldLabel:confirm.textContent};
 original.hidden=true;confirm.textContent="選擇"+displayName5R("classes",selected.n)+(guidedMobileConfirmContinues()?"，繼續":"");
 confirm.after(compare);
}
// Small screens use the same copy; option descriptions already live on their cards.
function mobileNote(key,note){
 if(key==="confirmClass")return "";
 if(key===".ps-run-hud")return "HP 生命值、AC 護甲等級\n速度：每回合移動距離";
 return note.split("\n",1)[0];
}
let stepRules=null;
function foldStepRules(active){
 const p=active?document.querySelector(".step-panel.active > .step-hint,.step-panel.active > .academy-step-rules > .step-hint"):null;
 if(stepRules?.contains(p))return;
 if(stepRules){stepRules.before(stepRules.lastElementChild);stepRules.remove();stepRules=null;}
 if(!p)return;
 stepRules=document.createElement("details");stepRules.className="academy-step-rules";
 const title=document.createElement("summary");title.textContent="查看這一步的規則";
 p.before(stepRules);stepRules.append(title,p);
}
function paintInline(el,note){
 if(!note){inlineHint.remove();return;}
 if(inlineHint.textContent!==note)inlineHint.textContent=note;
 const anchor=el.closest("#finalSheet,.class-confirm-controls,.step-nav,.row")||(
  el.matches("button,input,select")?el.parentElement:el);
 if(inlineHint.nextElementSibling!==anchor)anchor.before(inlineHint);
}
// Briefly point out a newly available confirmation, never a choice or reading area.
const mobileConfirmKeys=new Set(["skillsOK","languagesOK","scoresOK","gearOK"]);
let mobileFocusTimer=0;
function dismissMobileFocus(){
 if(!mobileFocusTimer)return;
 clearTimeout(mobileFocusTimer);mobileFocusTimer=0;shade.hidden=true;
}
for(const event of ["pointerdown","keydown"])document.addEventListener(event,dismissMobileFocus,true);
function placeShade(r){
 Object.assign(shade.style,{left:(r.left-5)+"px",top:(r.top-5)+"px",width:(r.width+10)+"px",height:(r.height+10)+"px"});
 shade.hidden=false;
}
function clearPointer(){
 dismissMobileFocus();
 inlineHint.remove();
 if(activeHighlight){
  activeHighlight.classList.remove("dnd5r-guide-focus");
  if(activeHighlight.dataset.guideConfirmLabel){
   activeHighlight.textContent=activeHighlight.dataset.guideConfirmLabel;
   delete activeHighlight.dataset.guideConfirmLabel;
  }
 }
 activeHighlight=null;shade.hidden=true;pointer.hidden=true;
}
function pointerSpace(){
 const nav=document.querySelector("#stepNav");
 const top=Math.max(0,nav?.getBoundingClientRect().bottom||0);
 pointer.hidden=false;
 const jump=document.querySelector(".ps-jump-nav");
 const sheetNav=S.step===7?document.getElementById("finalJumpNav"):null;
 return {top:top+(jump?.offsetHeight||0)+(sheetNav?.offsetHeight||0),height:pointer.getBoundingClientRect().height};
}
function positionPointer(){
 shade.hidden=true;
 if(!enabled||collapsed||guide.hidden||!activeHighlight?.isConnected||dialogOpen()){dismissMobileFocus();pointer.hidden=true;return;}
 const r=activeHighlight.getBoundingClientRect();
 if(mobileGuide.matches){
  pointer.hidden=true;
  const top=document.querySelector("#stepNav")?.getBoundingClientRect().bottom||0;
  if(mobileFocusTimer&&mobileConfirmKeys.has(currentKey)&&usable(activeHighlight)&&r.width>=4&&r.left>=0&&r.right<=innerWidth&&r.top>=Math.max(0,top)+6&&r.bottom<=innerHeight-6)placeShade(r);
  return;
 }
 dismissMobileFocus();
 if(r.bottom<0||r.top>innerHeight||r.width<4){pointer.hidden=true;return;}
 const {top,height}=pointerSpace();
 let y=r.top-height-8;
 if(y<top+4&&r.bottom+height+12<innerHeight)y=r.bottom+8;
 // Once the target scrolls under the sticky navigation, keep its controls readable.
 if(y<top+4||y+height>innerHeight){pointer.hidden=true;return;}
 const maxX=innerWidth-pointer.offsetWidth-8;
 pointer.style.left=Math.max(8,Math.min(maxX,r.left+Math.min(r.width*.4,115)))+"px";
 pointer.style.top=y+"px";
 placeShade(r);
}
const playSpellHelp=document.createElement("details");
playSpellHelp.id="academyPlaySpellHelp";
playSpellHelp.innerHTML="<summary>法術是誰擲骰？</summary><p><b>法術攻擊：</b>你擲 d20 加命中加值，對照目標的護甲等級（AC）。</p><p><b>法術豁免：</b>法術指定的生物擲豁免，對照你的法術豁免難度（DC）。</p><p>基礎命中加值＝施法屬性調整值＋熟練加值；基礎 DC 再加 8。</p>";
let playSpellHelpRole=null;
const guidedFirstPlay=()=>enabled&&!collapsed&&mobileGuide.matches&&S.step===11&&S.ruleset==="2024"&&
 S.level===1&&!S.wowClassId&&!S.dlcId&&!houseP0Enabled();
const playWeaponHelp=document.createElement("details");
playWeaponHelp.id="academyPlayWeaponHelp";
playWeaponHelp.innerHTML="<summary>武器的命中加值怎麼算？</summary><p>擲 d20 加命中加值。總值達到目標的護甲等級（AC）就命中；自然 1 必失、自然 20 必中。</p><p data-guide-weapon-example></p><p>基礎傷害通常是武器傷害骰＋同一屬性調整值，不加熟練加值。</p>";
let playWeaponHelpRole=null;
function syncPlayWeaponHelp(){
 const action=guidedFirstPlay()&&find("#psActions .ps-ad-explain");
 const weapon=action&&S.gear?.weapons?.map(weaponLine).find(Boolean);
 if(!weapon){playWeaponHelp.remove();playWeaponHelpRole=null;return;}
 if(playWeaponHelpRole!==S.id){playWeaponHelpRole=S.id;playWeaponHelp.open=false;}
 const ability=weapon.abn+" "+fmt(weapon.ab);
 const training=weapon.prof?"＋熟練 "+fmt(pb()):"（未熟練，不加熟練）";
 const style=weapon.archery?"＋射術 +2":"";
 const example=displayName5R("weapons",weapon.w[1])+"：基礎命中 "+fmt(weapon.atk)+"＝"+ability+training+style+"。";
 const text=playWeaponHelp.querySelector("[data-guide-weapon-example]");
 if(text.textContent!==example)text.textContent=example;
 if(action.nextElementSibling!==playWeaponHelp)action.after(playWeaponHelp);
}
const guidedPlaySpellStats=()=>guidedFirstPlay()&&find("#playStatusBody .ps-run-magic");
document.addEventListener("click",event=>{
 // The native shortcuts scroll; keyboard activation also moves reading focus.
 if(event.detail!==0||!guidedFirstPlay())return;
 const action=event.target.closest?.('#playStatusBody .ps-jump-nav [data-ps-jump="psActions"]');
 const slots=event.target.closest?.('#playStatusBody [data-ps-action-spell] [data-ps-jump="psSlots"]');
 if(!action&&!(slots&&guidedPlaySpellStats()))return;
 const title=document.querySelector(action?"#playStatusBody #psActions > h3":"#playStatusBody #psSlots > h3");
 if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
});
function syncPlaySpellHelp(){
 const stats=guidedPlaySpellStats();
 if(!stats){playSpellHelp.remove();playSpellHelpRole=null;return;}
 if(playSpellHelpRole!==S.id){playSpellHelpRole=S.id;playSpellHelp.open=false;}
 if(stats.nextElementSibling!==playSpellHelp)stats.after(playSpellHelp);
}
function paintHint(){
 syncPlaySpellHelp();
 syncPlayWeaponHelp();
 const creating=mobileGuide.matches&&enabled&&!collapsed&&canUse()&&S.step!==7&&S.step!==11;
 document.body.toggleAttribute("data-guide-mobile-creating",creating);
 if(S.step===6)document.getElementById("spellBody")?.parentElement.toggleAttribute("data-guide-spells-ready",
   creating&&S.level===1&&!S.wowClassId&&guidedMobileConfirmContinues()&&
   !!document.querySelector("#spellBody button:is([data-cant],[data-book],[data-prep])")&&!initialSpellBlock2024());
 syncGuidedSpellNavigation();
 mobileClassPreview();
 foldStepRules(creating);
 if(!enabled||collapsed||guide.hidden){clearPointer();return;}
 const entries=targets();
 const old=currentKey;
 if(!entries.length){
  clearPointer();currentKey="";hintPrev.disabled=hintNext.disabled=true;hintNext.textContent="等待選擇";hintStop.hidden=false;
  coachHint.textContent="請依本頁尚未完成的選項繼續，更新後可按「定位選項」。";
  return;
 }
 const saved=entries.findIndex(x=>x.key===currentKey);
 // Keep the 2014 equipment review visible even when the default kit is valid.
 if(S.step===0&&S.ruleset==="2014"&&entries.some(x=>x.key==="kit")&&entries.at(-1).key==="advance"&&old==="confirmClass"){
  follow=false;hintIndex=entries.findIndex(x=>x.key==="kit");
 }
 hintIndex=follow?entries.length-1:saved>=0?saved:Math.min(hintIndex,entries.length-1);
 const {key,el,note,wait}=entries[hintIndex];
 currentKey=key;
 if(activeHighlight!==el){clearPointer();activeHighlight=el;el.classList.add("dnd5r-guide-focus");}
 const last=hintIndex===entries.length-1;
 const finish=last&&S.step===11;
 const locked=last&&!finish&&!!(wait||!usable(stageButton()));
 const label=!last?"下一步":finish?"完成新手教學":locked?"等待選擇":"前往下一階段";
 coachHint.textContent=note;
 if(caption.textContent!==note)caption.textContent=note;
 hintPrev.disabled=back.disabled=hintIndex===0;
 hintNext.disabled=next.disabled=locked;
 hintNext.textContent=next.textContent=label;
 close.hidden=hintStop.hidden=finish;
 if(mobileGuide.matches){
  const lastConfirm=["scoresOK","skillsOK","languagesOK"].includes(key)||key==="bgConfirm"&&S.spConfirmed||key==="spConfirm"&&S.bgConfirmed;
  if(lastConfirm&&guidedMobileConfirmContinues()&&!el.dataset.guideConfirmLabel){
   el.dataset.guideConfirmLabel=el.textContent;
   el.textContent+="，繼續";
  }
  paintInline(el,mobileNote(key,note));
  if(old!==key){
   dismissMobileFocus();
   if(old&&mobileConfirmKeys.has(key)&&el.matches("button:enabled")&&!dialogOpen()){
    mobileFocusTimer=setTimeout(dismissMobileFocus,1800);
   }
  }
 }else inlineHint.remove();
 positionPointer();
 if(old!==key&&(follow||saved<0)&&(!mobileGuide.matches||key==="confirmClass"))requestAnimationFrame(locateHint);
}
function locateHint(){
 if(!activeHighlight?.isConnected||collapsed||!enabled||dialogOpen())return;
 if(mobileGuide.matches){
  const target=currentKey==="confirmClass"?document.getElementById("classDetail"):inlineHint.isConnected?inlineHint:activeHighlight;
  const sticky=Math.max(0,document.querySelector("#stepNav")?.getBoundingClientRect().bottom||0);
  const y=target.getBoundingClientRect().top;
  if(y<sticky+12||y>innerHeight-130)window.scrollBy({top:y-sticky-12,behavior:"instant"});
  return;
 }
 const {top,height}=pointerSpace();
 // Align the beginning even when the highlighted group is taller than the viewport.
 window.scrollBy({top:activeHighlight.getBoundingClientRect().top-top-height-18,behavior:"instant"});
 positionPointer();
}
function move(delta){
 const entries=targets(),i=entries.findIndex(x=>x.key===currentKey);
 if(i<0){paintHint();return;}
 const target=entries[i+delta];
 if(target){
  currentKey=target.key;follow=false;paintHint();locateHint();
 }else if(delta>0&&!entries[i].wait){
  if(S.step===11){hintStop.click();document.getElementById("btnNewPlayerGuide")?.focus();}
  else if(usable(stageButton()))stageButton().click();
 }
}
hintPrev.addEventListener("click",()=>move(-1));
hintNext.addEventListener("click",()=>move(1));
hintLocate.addEventListener("click",()=>{paintHint();locateHint();});
hintStop.addEventListener("click",()=>document.dispatchEvent(new CustomEvent("dnd5r:guide-control",{detail:{action:"stop"}})));
window.addEventListener("scroll",()=>requestAnimationFrame(positionPointer),{passive:true});
window.addEventListener("resize",()=>requestAnimationFrame(()=>{paintHint();if(!mobileGuide.matches)locateHint();}),{passive:true});
const collapsedKey="dnd5r:creator:coachCollapsed:v1";
const activeKey="dnd5r:creator:guideActive:v1";
let enabled=!!quizEntry;
try{const saved=sessionStorage.getItem(activeKey);if(saved!==null)enabled=saved==="true";}catch(_){}
let collapsed=!quizEntry;
try{const saved=sessionStorage.getItem(collapsedKey);if(saved!==null)collapsed=saved==="true";}catch(_){}
function setCollapsed(value){
 collapsed=!!value;guide.classList.toggle("is-collapsed",collapsed);
 toggle.textContent=collapsed?"展開教學":"收起引導";
 toggle.setAttribute("aria-expanded",String(!collapsed));
 if(collapsed){syncPlaySpellHelp();clearPointer();mobileClassPreview();foldStepRules(false);document.body.removeAttribute("data-guide-mobile-creating");syncGuidedSpellNavigation();}else{if(mobileGuide.matches){follow=false;hintIndex=0;currentKey="";}requestAnimationFrame(paintHint);}
 try{sessionStorage.setItem(collapsedKey,String(collapsed));}catch(_){}
}
// Reuse the native rule card without putting an interactive control inside a button.
const spellKeyHelp=document.createElement("span");
spellKeyHelp.id="academySpellKeyHelp";
spellKeyHelp.textContent="Shift＋Enter 看規則";
spellKeyHelp.setAttribute("aria-hidden","true");
let keyboardSpell=null,keyboardRuleFrom=null;
const spellKeyCard='button:is([data-cant],[data-book],[data-prep]):enabled';
function clearSpellKeyHelp(){
 if(!keyboardSpell)return;
 const prior=(keyboardSpell.getAttribute("aria-describedby")||"").split(/\s+/).filter(id=>id&&id!==spellKeyHelp.id);
 if(prior.length)keyboardSpell.setAttribute("aria-describedby",prior.join(" "));
 else keyboardSpell.removeAttribute("aria-describedby");
 keyboardSpell.removeAttribute("aria-keyshortcuts");
 spellKeyHelp.remove();keyboardSpell=null;
}
function guideKeyboardSpell(card){
 return enabled&&!collapsed&&S.step===6&&S.ruleset==="2024"&&S.level===1&&!S.dlcId&&!S.wowClassId&&!houseP0Enabled()&&
   card?.matches(spellKeyCard)&&card.closest("#spellBody")&&card.querySelector(".sref[data-sref]");
}
document.addEventListener("focusout",event=>{if(event.target===keyboardSpell)clearSpellKeyHelp();});
document.addEventListener("focusin",event=>{
 clearSpellKeyHelp();
 const card=event.target;
 if(!guideKeyboardSpell(card)||!card.matches(":focus-visible"))return;
 keyboardSpell=card;card.append(spellKeyHelp);
 const prior=card.getAttribute("aria-describedby");
 card.setAttribute("aria-describedby",prior?prior+" "+spellKeyHelp.id:spellKeyHelp.id);
 card.setAttribute("aria-keyshortcuts","Shift+Enter");
});
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"&&keyboardRuleFrom&&rulePopoverState.pinnedType==="spell"){
  event.preventDefault();event.stopPropagation();closeAllRulePopovers();
  keyboardRuleFrom.focus({preventScroll:true});keyboardRuleFrom=null;return;
 }
 if(event.key!=="Enter"||!event.shiftKey||event.ctrlKey||event.altKey||event.metaKey||event.repeat||event.isComposing)return;
 const name=guideKeyboardSpell(event.target);
 if(!name||!showSpellTip(name,true))return;
 event.preventDefault();event.stopPropagation();keyboardRuleFrom=event.target;
 document.querySelector("#spellTip [data-rule-popover-close]")?.focus({preventScroll:true});
},true);
document.addEventListener("click",event=>{
 if(!keyboardRuleFrom)return;
 if(event.detail===0&&event.target.closest?.("#spellTip [data-rule-popover-close]")){
  const card=keyboardRuleFrom;
  requestAnimationFrame(()=>card.focus({preventScroll:true}));
 }
 if(!event.target.closest?.("#spellTip")||event.target.closest?.("#spellTip [data-rule-popover-close]"))keyboardRuleFrom=null;
},true);
const help=document.createElement("small");
help.textContent="關閉提示不會刪除角色。";
coachActs.after(help);
toggle.addEventListener("click",()=>{setCollapsed(!collapsed);if(!collapsed)requestAnimationFrame(locateHint);});
setCollapsed(collapsed);
const instructions=[
 "選你想在隊伍裡扮演的職業。",
 "背景與物種，各選一個。",
 "分配屬性，再加上背景加值。",
 "選滿職業技能。",
 "取名字、選語言。",
 "先完成 1 級的職業選擇。",
 "選齊法術與戲法。",
 "你的角色卡。可以練擲骰或進入跑團。"
];
const titles=["選擇職業","背景與物種","分配屬性","選擇技能","角色資訊","等級與特性","法術","角色卡"];
let updating=false;
function suggestedBackgroundBonus(proposal){
 return !Object.values(S.bonus||{}).some(Boolean)&&proposal.bonus2&&proposal.bonus1
  ?{b2:proposal.bonus2,b1:proposal.bonus1,c1:"",c2:"",c3:""}:null;
}
function abilityBar(){
 let bar=document.getElementById("academyAbilitySuggestion");
 if(!enabled||S.step!==2||S.ruleset!=="2024"){
  if(bar)bar.remove();
  return;
 }
 const proposal=plan();
 if(!proposal){
  if(bar)bar.remove();
  return;
 }
 if(!bar){
  bar=document.createElement("section");bar.id="academyAbilitySuggestion";
  bar.setAttribute("aria-label","建議屬性分配");
  document.getElementById("methodTabs")?.after(bar);
 }
 const untouched=S.method==="array"&&!S.abilitiesConfirmed &&
  ABILITIES.every(a=>S.base[a.k]==null);
 const native2024=!S.dlcId&&!S.wowClassId&&!houseP0Enabled();
 const backgroundBonus=untouched&&native2024?suggestedBackgroundBonus(proposal):null;
 const summary=document.createElement("p");
 summary.textContent=(native2024?"建議基礎分數（":"建議分配（")+displayName5R("classes",proposal.cls)+"）：";
 if(native2024){
  ABILITIES.forEach((a,i)=>{
   const value=document.createElement("span");value.className="ability-suggestion-value";
   value.textContent=a.n+" "+proposal.base[a.k]+(i===ABILITIES.length-1?"。":"、");
   summary.append(value);
  });
 }else summary.append(ABILITIES.map(a=>a.n+" "+proposal.base[a.k]).join("、")+"。");
 const note=document.createElement("p");
 note.textContent=!untouched?"保留你目前的分配。":backgroundBonus
  ?`一併套用背景加值：${labels[backgroundBonus.b2]} +2、${labels[backgroundBonus.b1]} +1。仍可調整。`
  :native2024&&Object.values(S.bonus||{}).some(Boolean)?"保留你已選的背景加值。":"套用後還能調整。";
 const button=document.createElement("button");
 button.type="button";button.textContent="套用建議分配";
 button.disabled=!untouched;button.id="academyApplySuggestedAbilities";
 button.addEventListener("click",()=>{
  if(S.ruleset!=="2024"||S.step!==2||S.abilitiesConfirmed||S.method!=="array"||
     !ABILITIES.every(a=>S.base[a.k]==null))return;
  const fresh=plan();if(!fresh)return;
  S.base={...fresh.base};
  const backgroundBonus=suggestedBackgroundBonus(fresh);
  if(backgroundBonus){S.bonusMode="21";S.bonus=backgroundBonus;}
  renderBonus();renderAbilities();renderAbilityConfirm();update();
  autoSave();
 });
 const parts=[summary,note];
 if(native2024&&mobileGuide.matches&&!collapsed){
  const rule=document.createElement("p");rule.className="ability-practice-note";
  rule.textContent="做屬性檢定時，加調整值，不是屬性分數。";
  const key=order[proposal.cls][0],score=finalScore(key);
  if(score!==null&&Number.isFinite(score)){
   const ability=document.createElement("strong"),adjustment=document.createElement("strong");
   ability.className="ability-practice-score";ability.textContent=labels[key]+" "+score;
   adjustment.className="ability-practice-mod";adjustment.textContent=fmt(mod(score));
   rule.append(" ",ability," → "+labels[key]+"檢定用 ",adjustment,"。");
  }
  parts.push(rule);
 }
 bar.replaceChildren(...parts,button);
}
function update(){
 if(updating)return;
 updating=true;
 try{
  const draft=existingDraftTarget();
  if(draft){
   guide.hidden=false;
   guide.classList.add("is-collapsed");
   guide.dataset.draftResume="";
   heading.textContent="角色尚未完成";
   toggle.hidden=true;
   if(resume.parentElement!==header)header.append(resume);
   resume.textContent="繼續："+draft[1];
   resume.hidden=false;
   if(!exposingDraft)requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!exposingDraft||!existingDraftTarget())return;
    const r=resume.getBoundingClientRect();
    const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    if(!hit||!resume.contains(hit)||r.bottom>innerHeight)
     resume.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
   }));
   exposingDraft=true;
   return;
  }
  if(exposingDraft){
   exposingDraft=false;
   delete guide.dataset.draftResume;
   guide.classList.toggle("is-collapsed",collapsed);
   toggle.hidden=false;
   resume.hidden=true;
   header.after(resume);
  }
  if(!enabled||!canUse()){syncPlaySpellHelp();guide.hidden=true;practiceLink.remove();clearPointer();mobileClassPreview();foldStepRules(false);document.body.removeAttribute("data-guide-mobile-creating");syncGuidedSpellNavigation();abilityBar();return;}
  guide.hidden=false;
  const playResume=syncResume();
  if(lastGuideStep!==S.step){lastGuideStep=S.step;hintIndex=0;currentKey="";requestedGearField=null;follow=![2,4,7,11].includes(S.step)||(S.step===4&&Array.from(document.querySelectorAll("[data-language]")).some(el=>el.value));if(!mobileGuide.matches)requestAnimationFrame(locateHint);}
  if(S.step===1)preselectOrigin();
  const step=S.step;
  const count=S.ruleset==="2024"?9:8;
  heading.textContent=playResume?"角色已就緒":step===11?"跑團操作教學":"創角提示 "+(step===14?8:step===7?count:step+1)+" / "+count;
  reviewFinish();
  message.textContent=playResume?"角色和跑團紀錄已載入。":step===6&&initialSpellBlock2024()?"選齊後就能繼續。":step===6&&!document.querySelector("#spellBody .spell-grid")?"沒有必選法術，可以繼續。":step===11?"先試擲一次，不用扣資源。":step===14?"職業和背景各選一份裝備或金幣。":step===0&&selectedName&&sourceClass()===selectedName?"測驗選擇已帶入職業卡，可改選。":step===2&&S.ruleset==="2014"?"分配六項屬性，核對 2014 種族加值。":instructions[step];
  const status=[];
  if(step===1){
   if(S.bg)status.push("背景："+displayName5R("backgrounds",S.bg.n)+(S.bgConfirmed?"（已確認）":"（待確認）"));
   if(S.sp)status.push("物種："+displayName5R("species",S.sp.n)+(S.spConfirmed?"（已確認）":"（待確認）"));
  }
  if(step===2&&S.abilitiesConfirmed)status.push("屬性已確認，不會修改。");
  info.hidden=status.length===0;
  info.textContent=status.join("　｜　");
  abilityBar();
  badgeSelected();
  paintHint();
 }finally{updating=false;}
}
preselectClass();
mobileGuide.addEventListener("change",update);
const panels=[...document.querySelectorAll(".step-panel")];
const observer=new MutationObserver(()=>{
 // Native go() mutates the active step before the next paint. Clear the
 // outgoing review controls in that mutation turn, not a frame later.
 if(S.step!==7){finish.hidden=true;practiceLink.remove();}
 requestAnimationFrame(update);
});
for(const panel of panels)observer.observe(panel,{attributes:true,attributeFilter:["class"]});
function onInteraction(event){
 const control=event.target.closest?.(".step-panel button,.step-panel select,.step-panel input,.step-panel .pick-card");
 const step=S.step;
 const firstPlay=step===7&&mobileGuide.matches&&freshGuidedCharacterId===S.id&&
  practiceLink.isConnected&&practiceLink.getAttribute("href")==="#finalSkillPractice"&&
  (control?.matches(".fs-to-play")||event.target.closest?.("#academyStartPlay"));
 if(control&&![7,11].includes(step)&&control.id!=="fName")follow=true;
 const pick=control?.matches("[data-classgear=A]")?"#classGearChoice24":control?.matches("[data-bggear=A]")?"#bgGearGame24":null;
 if(pick)requestedGearField=pick;
 const compareClass=step===0&&control?.matches("#classGrid .pick-card")&&!S.classConfirmed;
 const spellKey=step===6&&S.ruleset==="2024"&&control?.closest("#spellBody")&&
   event.type==="click"&&event.isTrusted&&event.detail===0&&document.activeElement===control
   ?["cant","book","prep"].find(key=>control.dataset[key]):null;
 const spellName=spellKey?control.dataset[spellKey]:null;
 const spellRole=spellKey?S.id:null;
 // The preview replaces its buttons; keep the keyboard on the same choice.
 const keyboardPreview=compareClass&&event.type==="click"&&event.isTrusted&&event.detail===0&&
     document.activeElement===control?control.dataset.className:null;
 if(event.type==="change"&&control?.matches("#classGearChoice24,#bgGearGame24"))requestedGearField=null;
 requestAnimationFrame(()=>{
  update();
  if(!enabled||collapsed||dialogOpen())return;
  if(step!==S.step){
   if(firstPlay&&S.step===11){
    const shortcut=document.querySelector('#playStatusBody [data-ps-jump="psActions"]');
    const height=window.visualViewport?.height||innerHeight;
    if(shortcut&&shortcut.getBoundingClientRect().bottom>height-8){
     shortcut.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
     shortcut.focus({preventScroll:true});
    }
    return;
   }
   // Only after an explicit final equipment confirmation, reveal the first
   // available player action when the short viewport has pushed it off screen.
   if(step===14&&S.step===7&&mobileGuide.matches&&control?.matches("[data-startgear-finish]")&&
      practiceLink.isConnected&&practiceLink.getAttribute("href")==="#finalSkillPractice"){
    const r=practiceLink.getBoundingClientRect(),height=window.visualViewport?.height||innerHeight;
    if(r.bottom>height-8){
     practiceLink.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
     practiceLink.focus({preventScroll:true});
    }
    return;
   }
   // Native confirmation focuses the new heading without scrolling. On short
   // phones the page header can leave that heading below the visible fold.
   if(mobileGuide.matches&&guidedMobileConfirmContinues()){
    const title=document.querySelector(".step-panel.active > .step-title");
    if(title&&document.activeElement===title){
     const r=title.getBoundingClientRect(),height=window.visualViewport?.height||innerHeight;
     if(r.bottom>height-16){
      const cover=Math.max(guide.offsetHeight,document.getElementById("stepNav")?.offsetHeight||0);
      window.scrollBy({top:Math.max(0,r.top-cover-12),behavior:"instant"});
     }
    }
   }
   return;
  }
  if(spellKey&&S.id===spellRole&&document.activeElement===document.body){
   const card=find('#spellBody button[data-'+spellKey+'="'+CSS.escape(spellName)+'"]:enabled');
   if(card){card.focus({preventScroll:true});return;}
  }
  if(keyboardPreview&&mobileGuide.matches&&(!document.activeElement||document.activeElement===document.body)){
   const card=document.querySelector('#classGrid .pick-card.selected[data-class-name="'+CSS.escape(keyboardPreview)+'"]');
   if(card){card.focus({preventScroll:true});return;}
  }
  if(compareClass&&mobileGuide.matches&&currentKey==="confirmClass")locateHint();
  const field=pick&&find(pick);
  if(field&&!field.value&&activeHighlight===field)field.focus({preventScroll:true});
 });
}
document.addEventListener("click",onInteraction,true);
document.addEventListener("change",onInteraction,true);
const liveGuideObserver=new MutationObserver(()=>requestAnimationFrame(paintHint));
 for(const id of ["playStatusBody","finalSheet","startingGearStepBody","lvlBody","spellBody","classDetail","bgDetail","spDetail","languageChoices"]){
  const panel=document.getElementById(id);
  if(panel)liveGuideObserver.observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:["disabled"]});
 }
// Observe modal state only. The pointer itself changes visibility during measurement.
const modalObserver=new MutationObserver(()=>requestAnimationFrame(positionPointer));
for(const modal of document.querySelectorAll(".modal-bg,dialog,#sharedDiceDock")){
 modalObserver.observe(modal,{subtree:modal.id==="sharedDiceDock",attributes:true,attributeFilter:["open","hidden","aria-expanded","class"]});
}
document.addEventListener("toggle",()=>requestAnimationFrame(positionPointer),true);
new ResizeObserver(positionPointer).observe(workspace);

document.addEventListener("dnd5r:guide-control",event=>{
 const action=event.detail?.action;
 if(action==="start"){
   enabled=true;hintIndex=0;lastGuideStep=-1;currentKey="";setCollapsed(false);
   requestAnimationFrame(locateHint);
 }else if(action==="stop"){
   enabled=false;clearPointer();
 }
 try{sessionStorage.setItem(activeKey,String(enabled));}catch(_){}
 update();
});
// Only the tutorial cursor survives a reload. The native loader owns the role,
// and a fresh link, a different character or another edition always wins.
const cursorKey="dnd5r:creator:guideCursor:v1";
// An incomplete native boot after a load failure cannot attest a new cursor.
const guideCursorWaitsForCreator=()=>enabled&&S.step===0&&S.ruleset==="2024"&&
 S.level===1&&!S.wowClassId&&!S.dlcId&&!houseP0Enabled()&&typeof spellLinkedTextHTML2024!=="function";
// Resume a verified creation step or completed Play session only on explicit click.
const resume=coachButton("academyResumeDraft","繼續創角");
resume.hidden=true;
resume.className="coach-resume";
style.textContent+=' #academyGuidedCoach .coach-resume{margin-top:8px;background:#34594a;color:#fff} #academyGuidedCoach .coach-heading>.coach-resume{margin:0;min-width:44px;min-height:44px} #academyGuidedCoach[data-draft-resume] .coach-heading{justify-content:flex-start} #academyGuidedCoach[data-draft-resume] .coach-resume{order:-1}';
header.after(resume);
let resumeCursor=null, rosterRole="", exposingDraft=false;
const draftRosterRoute=params.get("view")==="sheet"&&params.get("entry")==="roster";
if(draftRosterRoute)document.addEventListener("click",event=>{
 const load=event.target.closest?.("#rosterModal [data-load]:enabled");
 if(load){rosterRole=load.dataset.load;requestAnimationFrame(update);}
},true);
function existingDraftTarget(){
 if(!mobileGuide.matches||dialogOpen()||!S.cls||S.ruleset!=="2024"||S.level!==1||
    S.dlcId||S.wowClassId||houseP0Enabled()||
    !((draftRosterRoute&&S.step===7&&rosterRole===S.id)||(params.get("view")==="play"&&S.step===11)))return null;
 try{if(localStorage.getItem("dnd5r:first-visit:mode:v1")!=="novice")return null;}catch(_){return null;}
 const blocked=initialSpellBlock2024(), checks=creationReviewChecks(blocked);
 if(blocked?.step!==5)checks.splice(5,0,[5,"1 級特性",classChoicesReady2024()]);
 return checks.find(x=>!x[2])||null;
}
const resumeReady=c=>!!c&&enabled&&mobileGuide.matches&&S.step===0&&S.id===c.id&&S.ruleset===c.edition&&
 c.url===location.href&&params.get("view")==="creator"&&S.ruleset==="2024"&&S.level===1&&!S.dlcId&&!S.wowClassId&&!houseP0Enabled()&&
 resumeStageReady(c.step)&&!dialogOpen();
function resumeStageReady(step){
 if(![1,2,3,4,5,6,11,14].includes(step))return false;
 if(!Array.from({length:Math.min(step,4)},(_,i)=>i).every(stepDone))return false;
 if(step<=4)return true;
 if(!document.getElementById("fName")?.value.trim()||!languageSummary().confirmed)return false;
 if(step===5)return true;
 if(!classChoicesReady2024())return false;
 const spellBlock=initialSpellBlock2024();
 if(step===11)return !spellBlock&&isStartingGear24Final();
 return step===6?spellBlock?.step!==5:!spellBlock&&!isStartingGear24Final();
}
function syncResume(){
 const ready=resumeReady(resumeCursor);
 const play=ready&&resumeCursor.step===11;
 resume.hidden=!ready;
 toggle.hidden=play;
 if(play&&resume.parentElement!==header)header.append(resume);
 else if(!play&&resume.parentElement===header)header.after(resume);
 return play;
}
resume.addEventListener("click",()=>{
 const draft=exposingDraft&&existingDraftTarget();
 if(draft){
  freshGuidedCharacterId=S.id;
  go(draft[0]);
  document.dispatchEvent(new CustomEvent("dnd5r:guide-control",{detail:{action:"start"}}));
  return;
 }
 if(!resumeReady(resumeCursor))return;
 const step=resumeCursor.step;resumeCursor=null;syncResume();
 // Preserve the mobile first-level presentation for this explicitly resumed draft.
 if(step!==11)freshGuidedCharacterId=S.id;
 go(step);
 const title=document.querySelector(".step-panel.active > .step-title");
 if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
});

window.addEventListener("pagehide",()=>{
 if(typeof globalThis.ZIZI_5R_PROJECT_NAME!=="function"||guideCursorWaitsForCreator())return;
 try{
  if(enabled&&canUse()&&S.id)sessionStorage.setItem(cursorKey,JSON.stringify(
   resumeReady(resumeCursor)?resumeCursor:{
    id:S.id,edition:S.ruleset,url:location.href,step:S.step,key:currentKey
   }
  ));
  else sessionStorage.removeItem(cursorKey);
 }catch(_){}
});
window.addEventListener("pageshow",event=>{
 if(typeof globalThis.ZIZI_5R_PROJECT_NAME!=="function"||event.persisted||!enabled||performance.getEntriesByType("navigation")[0]?.type!=="reload"||guideCursorWaitsForCreator())return;
 let cursor;
 try{cursor=JSON.parse(sessionStorage.getItem(cursorKey));sessionStorage.removeItem(cursorKey);}catch(_){return;}
 if(!cursor||!S.id||cursor.id!==S.id||cursor.edition!==S.ruleset||cursor.url!==location.href||
    ![0,1,2,3,4,5,6,7,11,14].includes(cursor.step)||!canUse()||dialogOpen())return;
 // The creator owns navigation after reload; never jump pages from a tutorial cursor.
 if(S.step!==cursor.step){
  if(resumeReady(cursor)){
   resumeCursor=cursor;resume.textContent=cursor.step===11?"繼續跑團":"繼續："+(cursor.step===14?"初始裝備":titles[cursor.step]);
   if(cursor.step===11){
    update();
    // The browser can restore the old Play scroll after a reload into creation.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
     if(resumeCursor!==cursor||!resumeReady(cursor))return;
     const r=resume.getBoundingClientRect(),nav=document.getElementById("stepNav")?.getBoundingClientRect().bottom||0;
     if(r.top<nav||r.bottom>(window.visualViewport?.height||innerHeight))resume.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
    }));
   }else syncResume();
  }
  return;
 }
 update();
 if(targets().some(x=>x.key===cursor.key)){currentKey=cursor.key;follow=false;paintHint();}
 requestAnimationFrame(locateHint);
});
update();
})();
