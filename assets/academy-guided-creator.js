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
 .academy-step-rules>summary{min-height:44px;cursor:pointer;padding:10px 0}
 .academy-step-rules>.step-hint{padding-inline-start:8px}
 #classDetail[data-guide-compact] .row{word-break:normal}
}
@media print{#academyGuidedCoach,#academyAbilitySuggestion,#academyInlineHint{display:none!important}}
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
const practiceLink=document.createElement("a");practiceLink.id="academyFirstSession";practiceLink.href="./home.html?step=practice.intro";practiceLink.textContent="學習第一次跑團（2024）";
const playButton=coachButton("academyStartPlay","直接進入跑團狀態");
playButton.addEventListener("click",()=>go(11));
saveButton.addEventListener("click",()=>{
 if(!S.cls){saveStatus.textContent="請先選擇職業。";return;}
 saveStatus.textContent=saveCurrent(false)?"已儲存目前角色至本機；不代表已完成全部規則選擇或已雲端備份。":"本機儲存未成功，請保留 JSON 備份。";
});
const finishActions=document.createElement("div");finishActions.className="coach-acts";
finishActions.append(saveButton,playButton);
finish.append(finishTitle,finishNote,missing,finishActions,saveStatus);body.append(finish);
function reviewFinish(){
 finish.hidden=S.step!==7;
 if(finish.hidden){practiceLink.remove();return;}
 // Use existing canonical checks for the stable initial steps. Higher-level
 // choices and spell review are intentionally not called a full legality gate.
 const checks=[
  [0,"職業",!!S.cls&&!!S.classConfirmed&&startingGearReady2014()],
  [1,"背景／物種",!!S.bg&&!!S.sp&&!!S.bgConfirmed&&!!S.spConfirmed&&speciesChoicesReady()&&backgroundChoicesReady14()&&(S.ruleset!=="2024"||!S.sp?.ch?.length||S.speciesChoicesConfirmed)],
  [2,"屬性",!!S.abilitiesConfirmed&&abilitiesReady()],
  [3,"技能",skillsReady()],
  [4,"角色資訊／語言",!!document.getElementById("fName")?.value.trim()&&languageSummary().confirmed],
  ...(S.ruleset==="2024"?[[14,"初始裝備",isStartingGear24Final()]]:[])
 ];
 const incomplete=checks.filter(x=>!x[2]);
 const signature=incomplete.map(x=>x[0]).join(",")+"|"+S.ruleset+"|"+(S.id||"");
 if(finish.dataset.review!==signature){
  finish.dataset.review=signature;saveStatus.textContent="";
  missing.replaceChildren();
  for(const [i,label] of incomplete){const b=coachButton("academyReview"+i,"回到"+label);b.addEventListener("click",()=>go(i));missing.append(b);}
  finishNote.textContent=incomplete.length?"以下基本項目仍待確認，可回到對應步驟；仍可儲存草稿。":"基本項目已核對；請再檢查等級特性、法術與裝備是否符合你的規則版本及 DM 要求。";
 }
 saveButton.disabled=!S.cls;
 if(S.ruleset==="2024"&&!S.dlcId)finishActions.insertBefore(practiceLink,playButton);else practiceLink.remove();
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
   ["#finalSheet .head-info","這張角色卡記錄你已經選好的職業、物種、背景與等級，不必重新填寫。"],
   ["#finalSheet .fs-statrow","HP 是生命值，AC 是護甲等級。先攻用來排戰鬥順序，速度表示每回合能走多遠。點先攻數字即可試擲。"],
   ["#finalSheet .fs-abrow","六項屬性代表你的基本能力。點調整值做屬性檢定；主持人要求抵抗危險時，點對應豁免。"],
   ["#final-jump-skills","想察覺陷阱或悄悄移動？找對應技能並點數字。角色卡會使用已算好的熟練與調整值。"],
   ["#final-jump-class","這裡是你目前等級擁有的職業特性。跑團時遇到適合的時機，再使用對應能力。"],
   ["#finalSheet .spell-sheet","如果角色有法術，可在這裡查看已選法術及施法資訊；不需要另外抄寫法術內容。"],
   ["#final-jump-equipment","核對武器、護甲、道具與金幣。裝備的數值會沿用角色卡原本的計算。"],
   ["#finalJumpNav","用上方章節導覽快速找到角色資料，不用從頭捲到尾。"],
   ["[data-step='7'] .fs-toolbar","確認角色後，可下載角色紙或點原本的「進入跑團狀態」。教學會繼續帶你認識實際操作。"]
  ],
  11:[
   [".ps-run-hud","HP 是還能承受多少傷害。攻擊總值通常達到 AC 就命中。速度是每回合可移動的距離。先看數字，暫時不用扣血。"],
   ["#psStats","先攻決定出手順序。展開進階數值，點先攻。D20 是二十面骰，骰面加上調整值就是結果。"],
   ["#psSkills","想溜過守衛？點你的隱匿數值：d20＋敏捷調整值，有隱匿熟練才加熟練加值；角色卡已算好加值。"],
   [".ps-abilities","主動嘗試時點屬性檢定。遇到危險要抵抗時，依主持人指定點豁免。負數會從骰面扣掉。"],
   ["#psActions","輪到你時通常有一次動作。特性允許時可再用一次附贈動作。反應要等指定時機，用過到自己下回合開始才恢復。"],
   [".ps-run-magic","施法前看法術說明。戲法不用法術位，其他法術通常要用對應或更高環位。同時只能維持一個專注法術。"],
   ["#psRest","短休可花生命骰回血，長休可恢復更多資源。等全隊真的休息再按。結束提示不會替你休息。"]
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
  add("class","#classGrid","你想在隊伍裡做什麼？例如擋在隊友前面，或用法術解難。先點一張職業卡看看。",!confirm&&!S.classConfirmed);
  if(confirm)choice("confirmClass",confirm,"喜歡這個玩法就按確定職業。想換職業，可以回上一步再挑。");
  if(S.ruleset==="2014"&&S.classConfirmed){
   add("kit",".start-gear-builder","選起始裝備或金幣。用裝備包時，逐組核對想帶的物品。");
   if(!ready)choice("gold","#rollStartGold14:enabled","選了起始金錢，請自己按按鈕擲出金額。想改用套裝可回上一步。");
   const weapon=pending(".start-gear-builder");
   if(weapon)choice("weapon"+Array.from(document.querySelectorAll("[data-sg14-weapon]")).indexOf(weapon),weapon,"這個方案還要選具體物品。請從清單選一項。");
  }
  break;
 }
 case 1:{
  for(const [id,label,done] of [["bg","背景",S.bgConfirmed],["sp","物種或種族",S.spConfirmed]]){
   const root="#"+id+"Detail",confirm=find(".confirm-"+id+" button.btn-next:enabled");
   add(id,"#"+id+"Grid",id==="bg"?"背景是冒險前的生活，會帶來技能或工具。點一張背景卡。":"物種或種族會影響移動和天生能力。點一張卡看特性。",!(id==="bg"?S.bg:S.sp));
   if(done)continue;
   const field=pending(root),special=find(root+" [data-confirm-species-choices]:enabled");
   if(field)choice(id+":"+Array.from(document.querySelectorAll(root+" select")).indexOf(field),field,"這是"+label+"帶來的選項。依欄位說明選一項，其他選擇會接著出現。");
   else if(special)choice("speciesChoices",special,"核對剛選的特性，再按這裡確認物種選項。");
   else if(confirm)choice(id+"Confirm",confirm,"確認"+label+"後會鎖定選擇。核對完再按這裡。");
   else{
    const pick=find(root+" [data-originpick]:enabled,"+root+" button.skill-chip:enabled");
    choice(id+"Options",group(pick)||find(root), "依上方數量選滿特性或熟練。熟練代表你受過訓練，相關檢定會加分。");
   }
   break;
  }
  break;
 }
 case 2:{
  add("method","#methodTabs",S.ruleset==="2024"?"六項屬性代表不同能力。第一次玩可用標準陣列，把高分留給職業常用的能力。若 DM 採用房規，可先收起引導、按原本的「啟用本角色房規」，再展開繼續。":"六項屬性代表不同能力。第一次玩可用標準陣列，把高分留給職業常用的能力。");
  add("suggest","#academyAbilitySuggestion","想快速分配可以先看建議。只有你按套用才會改動分數。");
  if(!ready){
   const roll=S.method==="double-ordered"&&houseP0Enabled()?find("#houseRollGroups:enabled"):null;
   const pick=S.method==="double-ordered"&&houseP0Enabled()?find("#houseOrderedArea [data-house-group]:enabled"):null;
   const confirm=find("#confirmAbilities:enabled");
   if(roll)choice("houseRoll",roll,"房規雙組定序：擲出兩組六項屬性。只擲一次，不能重擲，也不先換位置。");
   else if(pick)choice("houseGroup","#houseOrderedArea","現在選擇完整的一組。力量到魅力依序固定，不可混搭兩組或自行交換。");
   else if(confirm)choice("scoresOK",confirm,"檢查六項分數和加值，再按確定。擲骰通常加調整值，例如 8 分是 −1。");
   else if(ABILITIES.every(a=>S.base[a.k]!=null)&&!bonusReady()&&find("#bonusPick"))choice("bonus","#bonusPick","依畫面分配額外加值。加值會影響最後的屬性分數，選好再確認。");
   else choice("scores",S.method==="roll"&&ABILITIES.every(a=>S.base[a.k]==null)&&find("#rollBtn:enabled")||find("#abilityGrid"),S.method==="point"?document.getElementById("methodInfo").textContent+"。調整分數後，點數會同步更新。":"依選定方式分配六項分數，並完成下方加值。每個標準陣列分數只能用一次。");
  }
  break;
 }
 case 3:{
  const ok=find(".confirm-skills button.btn-next:enabled");
  if(!ready)choice(ok?"skillsOK":"skills",ok||find("#skillGrid"),ok?"技能已選齊，按確認即可。":"還有技能沒選齊。熟練的技能會把熟練加值算進角色卡。");
  break;
 }
 case 4:{
  add("name","#fName",ready?"名字、外觀與個性可以稍後補。這一頁沒有待確認的語言。":"取個容易記住的名字。外觀、個性等資料可稍後補。接著選角色會說的語言。");
  const fields=Array.from(document.querySelectorAll("select[data-language]")).filter(usable);
  const left=fields.filter(x=>!x.value).length;
  for(const field of fields){
   const label=field.closest(".row")?.querySelector(".label")?.firstChild?.textContent||"語言";
   add("lang:"+field.dataset.language,field,field.value?label+"已選好。確認前還能改。":label+"還要選。剩 "+left+" 項，從清單挑一種角色會說的語言。",!field.value);
   if(!field.value)break;
  }
  if(!left)choice("languagesOK","#confirmLanguages:enabled","核對語言，再按「確定語言」鎖定選擇。");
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
   const intro=selected?"已選「"+selected.textContent.trim()+"」。可以改選，或繼續。":"這裡必須二選一。先比較效果，再按下方按鈕。";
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
  choice("level:"+key,el,confirm?"核對這項職業選擇，再按確認。":field&&!subclass?"依欄位說明選一項職業能力。選好後會帶你看下一項。":chip?.hasAttribute("data-sub")?"子職業決定往後的專長。先看各自能力，再選一個方向。":"第一次玩可保留 1 級。依這裡的數量選滿職業特性、熟練或工具，出現確認按鈕時再確認。");
  break;
 }
 case 6:{
  if(S.ruleset==="2024"){
   const ci=castInfo();
   if(ci)for(const [key,count,total,label] of [["cant",S.cantrips.size,ci.cant,"戲法不用花法術位"],["book",S.spellbook.size,ci.book?spellbookMax():0,"先把法術記進法術書"],["prep",S.prepared.size,ci.prep,"準備好才能在冒險中使用"]]){
    if(!total||count===total||key==="book"&&count>total)continue;
    const button=find("#spellBody [data-"+key+"]:enabled"+(count>total?".selected":":not(.selected)"));
    if(button){choice(key,group(button),label+"。目前 "+count+" / "+total+"。先看距離和施法時間，再點卡片調整。自訂法術可略過。");break;}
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
    choice("spells14:"+ci.name+key,group(b),ci.name+"的"+({cantrips:"戲法",book:"法術書",prepared:"準備法術",known:"法術"})[key]+"還要調整。看各組數量，點卡片選取或取消。");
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
   const note=title+"裝備要單獨選。比較各方案，再按想領取的按鈕。"+(pick&&!pick.value?"選 A 前先用下拉清單挑"+(key==="class"?"樂器或工具":"賭具")+"。選 B 可直接按。":"");
   const needsField=requestedGearField===field&&pick&&!pick.value;
   add(key+"Gear",button.closest(".play-box")||button.parentElement,note,!needsField);
   if(needsField)choice(key+"Pick",pick,"選 A 之前，先在這裡挑一項。選好再按 A。想改選 B，按上一步看兩個方案。");
   break;
  }
  choice("gearOK","[data-startgear-final]:enabled","核對職業和背景兩份裝備。額外資源依團務需要選用，最後按「最終確認裝備」。");
  choice("originReturn","#startingGearStepBody [data-go]:enabled","起源尚未確認。按這裡回去完成背景與物種。");
  break;
 }
 }
 if(ready)add("advance",gate,S.step===6?"本頁可繼續。有法術清單時可再核對，沒有施法選項就直接前進。自訂法術是選填。":S.step===5?"本級選擇已完成。初次創角可保留 1 級，以後再升級。":"本頁已可繼續。按「前往下一階段」或下方原本的按鈕。");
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
  if(rules.isConnected){rules.before(...Array.from(rules.children).slice(1));rules.remove();title.hidden=false;intro.remove();delete detail.dataset.guideCompact;}
  if(button.isConnected){button.textContent=oldLabel;original.hidden=false;compare.remove();}
  compactClass=null;
 }
 if(!show||compactClass)return;
 const [title,...rows]=detail.querySelectorAll(":scope > .row");
 const original=confirm.parentElement.querySelector("strong");
 if(!title||!rows.length||!original)return;
 const rules=document.createElement("details");rules.id="academyMobileClassRules";
 const summary=document.createElement("summary");summary.textContent="查看職業規則";
 const intro=document.createElement("p");intro.textContent=displayName5R("classes",selected.n)+"｜還沒選定";
 title.hidden=true;detail.dataset.guideCompact="";
 detail.append(intro,rules);rules.append(summary,...rows);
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
function mobileNote(key,note){
 const short={method:"第一次玩可選標準陣列。",suggest:"可套用建議分配，也能自己選。",class:"先點職業卡看看玩法。",confirmClass:"",kit:"選裝備或金幣。",gold:"按一下擲出起始金幣。",bg:"選一張背景卡。背景會給你技能或工具。",sp:"選一張物種卡，看天生能力。",speciesChoices:"核對並確認物種選項。",scoresOK:"確認屬性分數。檢定加的是調整值，不是屬性分數。",bonus:"分配背景加值。",houseRoll:"擲兩組屬性，只擲一次。",houseGroup:"兩組選一組，不能混搭或調換。",scores:"分配六項屬性，再確認。",skills:"選滿技能；有熟練的技能會加熟練加值。",skillsOK:"技能已選齊，請確認。",name:"取個名字。外貌和故事可以之後再填。",languagesOK:"語言已選齊，請確認。",order:"二選一。看卡片比較效果。",strike:"二選一。看卡片比較效果。",cant:"選滿戲法。戲法不消耗法術位。",book:"把法術加進法術書。",prep:"選滿準備法術。",classGear:"選職業裝備或金幣。",bgGear:"選背景裝備或金幣。",gearOK:"兩份都選好了，確認領取。",originReturn:"先回去完成背景與物種。",advance:S.step===7?"可以用自己的角色練擲骰。":"這一步完成了。", "#finalSheet .head-info":"這是你的角色卡。現在可以用它練擲骰。", ".ps-run-hud":"先看生命值、護甲和速度。不用扣血。"};
 if(Object.hasOwn(short,key))return short[key];
 if(key.startsWith("lang:"))return "選一種角色會說的語言。";
 if(key.endsWith("Confirm"))return "核對目前選擇，再確認。";
 if(key.endsWith("Options"))return "依畫面選滿欄位。";
 if(key.startsWith("level:"))return "完成這項職業選擇。新手可先留在 1 級。";
 if(key.startsWith("spells14:"))return "依畫面補完法術選擇。";
 if(key.endsWith("Pick"))return "選一項物品，再領取方案 A。";
 return note.split(/[。！]/,1)[0].replace(/。$/,"")+"。";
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
function paintHint(){
 const creating=mobileGuide.matches&&enabled&&!collapsed&&canUse()&&S.step!==7&&S.step!==11;
 document.body.toggleAttribute("data-guide-mobile-creating",creating);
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
 if(collapsed){clearPointer();mobileClassPreview();foldStepRules(false);document.body.removeAttribute("data-guide-mobile-creating");}else{if(mobileGuide.matches){follow=false;hintIndex=0;currentKey="";}requestAnimationFrame(paintHint);}
 try{sessionStorage.setItem(collapsedKey,String(collapsed));}catch(_){}
}
const help=document.createElement("small");
help.textContent="上一步只回看提示。收起可暫停。結束後保留角色進度，可從「新手引導」重開。";
coachActs.after(help);
toggle.addEventListener("click",()=>{setCollapsed(!collapsed);if(!collapsed)requestAnimationFrame(locateHint);});
setCollapsed(collapsed);
const instructions=[
 "點選職業卡，確認預覽後再按「確定職業」。",
 "選擇背景與物種，完成各自需要的選項後確認。",
 "選擇標準陣列分配六項屬性，背景加值也需要確認。",
 "依職業可選清單，選滿所需技能。",
 "填寫角色資訊，完成必要語言選擇。",
 "升級時查看職業特性與子職業選項；初次創角可先保留 1 級。",
 "施法職業依現有清單選擇法術與戲法。",
 "確認角色資料後，使用原本的儲存與匯出功能。"
];
const titles=["選擇職業","背景與物種","分配屬性","選擇技能","角色資訊","等級與特性","法術","角色卡"];
let updating=false;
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
 const summary=document.createElement("p");
 summary.textContent="建議分配（"+displayName5R("classes",proposal.cls)+"）："+
  ABILITIES.map(a=>a.n+" "+proposal.base[a.k]).join("、")+"。";
 const note=document.createElement("p");
 note.textContent=untouched?"可以套用，再自行調整；背景加值依目前背景提供的三項屬性分配。":
  "已有屬性配置或目前非標準陣列，不會覆寫玩家的數值。";
 const button=document.createElement("button");
 button.type="button";button.textContent="套用建議分配";
 button.disabled=!untouched;button.id="academyApplySuggestedAbilities";
 button.addEventListener("click",()=>{
  if(S.ruleset!=="2024"||S.step!==2||S.abilitiesConfirmed||S.method!=="array"||
     !ABILITIES.every(a=>S.base[a.k]==null))return;
  const fresh=plan();if(!fresh)return;
  S.base={...fresh.base};
  if(!Object.values(S.bonus||{}).some(Boolean)&&fresh.bonus2&&fresh.bonus1){
   S.bonusMode="21";
   S.bonus={b2:fresh.bonus2,b1:fresh.bonus1,c1:"",c2:"",c3:""};
  }
  renderBonus();renderAbilities();renderAbilityConfirm();update();
  autoSave();
 });
 bar.replaceChildren(summary,note,button);
}
function update(){
 if(updating)return;
 updating=true;
 try{
  if(!enabled||!canUse()){guide.hidden=true;practiceLink.remove();clearPointer();mobileClassPreview();foldStepRules(false);document.body.removeAttribute("data-guide-mobile-creating");abilityBar();return;}
  guide.hidden=false;
  if(lastGuideStep!==S.step){lastGuideStep=S.step;hintIndex=0;currentKey="";requestedGearField=null;follow=![2,4,7,11].includes(S.step)||(S.step===4&&Array.from(document.querySelectorAll("[data-language]")).some(el=>el.value));if(!mobileGuide.matches)requestAnimationFrame(locateHint);}
  if(S.step===1)preselectOrigin();
  const step=S.step;
  const count=S.ruleset==="2024"?9:8;
  heading.textContent=step===11?"跑團操作教學":"創角提示 "+(step===14?8:step===7?count:step+1)+" / "+count;
  reviewFinish();
  message.textContent=step===6&&!document.querySelector("#spellBody .spell-grid")?"依此角色可用的選項繼續。":step===11?"跟著提示試擲。只有你按下資源按鈕才會改變紀錄。":step===14?"分別領取職業與背景的初始裝備或金幣方案，再按「最終確認裝備」。":step===0&&selectedName&&sourceClass()===selectedName?"測驗選擇已帶入職業卡；核對預覽後按「確定職業」。":step===2&&S.ruleset==="2014"?"依 2014 規則分配六項屬性，確認種族能力加值與屬性選項。":instructions[step];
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
const panels=[...document.querySelectorAll(".step-panel")];
const observer=new MutationObserver(()=>requestAnimationFrame(update));
for(const panel of panels)observer.observe(panel,{attributes:true,attributeFilter:["class"]});
function onInteraction(event){
 const control=event.target.closest?.(".step-panel button,.step-panel select,.step-panel input,.step-panel .pick-card");
 const step=S.step;
 if(control&&![7,11].includes(step)&&control.id!=="fName")follow=true;
 const pick=control?.matches("[data-classgear=A]")?"#classGearChoice24":control?.matches("[data-bggear=A]")?"#bgGearGame24":null;
 if(pick)requestedGearField=pick;
 const compareClass=step===0&&control?.matches("#classGrid .pick-card")&&!S.classConfirmed;
 if(event.type==="change"&&control?.matches("#classGearChoice24,#bgGearGame24"))requestedGearField=null;
 requestAnimationFrame(()=>{
  update();
  if(!enabled||collapsed||step!==S.step||dialogOpen())return;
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
window.addEventListener("pagehide",()=>{
 try{
  if(enabled&&canUse()&&S.id)sessionStorage.setItem(cursorKey,JSON.stringify({
   id:S.id,edition:S.ruleset,url:location.href,step:S.step,key:currentKey
  }));
  else sessionStorage.removeItem(cursorKey);
 }catch(_){}
});
window.addEventListener("pageshow",event=>{
 if(event.persisted||!enabled||performance.getEntriesByType("navigation")[0]?.type!=="reload")return;
 let cursor;
 try{cursor=JSON.parse(sessionStorage.getItem(cursorKey));sessionStorage.removeItem(cursorKey);}catch(_){return;}
 if(!cursor||!S.id||cursor.id!==S.id||cursor.edition!==S.ruleset||cursor.url!==location.href||
    ![0,1,2,3,4,5,6,7,11,14].includes(cursor.step)||!canUse()||dialogOpen())return;
 // The creator owns navigation after reload; never jump pages from a tutorial cursor.
 if(S.step!==cursor.step)return;
 update();
 if(targets().some(x=>x.key===cursor.key)){currentKey=cursor.key;follow=false;paintHint();}
 requestAnimationFrame(locateHint);
});
update();
})();
