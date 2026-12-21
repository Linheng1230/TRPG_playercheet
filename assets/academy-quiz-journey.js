/* 新手創角導覽：沿用 20 測驗與 30 Bridge，不維護第二套角色 State。 */
(function(){
"use strict";
const quiz=window.ZIZI_CLASS_FIT_5R;
const catalog=window.DND5RAcademyCatalog2024;
const bridge=window.DND5RAcademyBridge;
const displayName=window.ZIZI_5R_PROJECT_NAME;
// 30 presentation-only humour: source quiz's A/B/C/D IDs and scoring remain untouched.
const DIALOGUE = Object.freeze([
  {
    "q": "Q1",
    "prompt": "敵人衝過來了！第一句你想喊什麼？",
    "lines": [
      "你們先退後！這裡我來扛！",
      "他露出破綻了！先解決最危險的那個！",
      "等等，我先想辦法讓敵人動不了！",
      "你們放心上，我負責讓大家撐得住！"
    ]
  },
  {
    "q": "Q2",
    "prompt": "輪到你了！哪種回合讓你最有成就感？",
    "lines": [
      "花招就免了，我每回合都要穩穩出手！",
      "我先繞到側面，等他露出空隙！",
      "讓我看一下戰況……這個法術剛剛好！",
      "武器先上，魔法留著補關鍵的一手！"
    ]
  },
  {
    "q": "Q3",
    "prompt": "對你來說，魔法最好是什麼存在？",
    "lines": [
      "魔法？不了，我靠練出來的真本事！",
      "平常靠武器，危急時才秀一下魔法！",
      "我想常常施法，也想保留一點近戰本事。",
      "拜託，讓我把整場戰鬥變成魔法秀！"
    ]
  },
  {
    "q": "Q4",
    "prompt": "隊友快被打倒了！你會怎麼做？",
    "lines": [
      "衝我來！別碰我的隊友！",
      "敢動他？我先去處理最危險的敵人！",
      "先別讓他出手！我試著控住場面！",
      "撐住！我先治療、掩護，幫你撤退！"
    ]
  },
  {
    "q": "Q5",
    "prompt": "冒險不是只有打架，你想負責什麼？",
    "lines": [
      "讓我跟酒館老闆談，搞不好還能殺價！",
      "鎖和陷阱？先讓我偷偷研究一下。",
      "腳印還很新，我帶大家找到方向！",
      "這古老符文……我好像在書裡看過！"
    ]
  },
  {
    "q": "Q6",
    "prompt": "如果有人問你的力量從哪來，你怎麼回答？",
    "lines": [
      "我每天苦練，可不是靠運氣變強的！",
      "我的力量來自信念、自然，或我立下的誓約！",
      "這力量本來就在我體內，現在才學會駕馭！",
      "我研究過奧祕……也可能跟神祕存在談了條件。"
    ]
  },
  {
    "q": "Q7",
    "prompt": "自己的招牌能力，你喜歡怎麼安排？",
    "lines": [
      "不用算一堆資源，我就愛可靠又常用的招式！",
      "我的大招次數不多，要留給最關鍵的一刻！",
      "法術位有限，現在該花幾環才划算？",
      "先準備好不同法術，遇到什麼就挑哪招！"
    ]
  },
  {
    "q": "Q8",
    "prompt": "最理想的戰鬥回合，對你來說像什麼？",
    "lines": [
      "簡單可靠就好，我想一眼知道自己能做什麼！",
      "讓我找好位置，抓準時機再出手！",
      "等等，我先把接下來三步都想好。",
      "照劇本太無聊了，我想試試出人意料的招式！"
    ]
  },
  {
    "q": "Q9",
    "prompt": "升到 3 級後，你最想往哪個方向發展？",
    "lines": [
      "我要練成一出手就很有存在感的武藝高手！",
      "可以有野獸夥伴、變身，或操控大自然嗎？",
      "我想成為大家遇到危機時會想到的守護者！",
      "幻術、異能、神祕魔法？聽起來太棒了！"
    ]
  },
  {
    "q": "Q10",
    "prompt": "冒險開始前，你過著哪種生活比較有趣？",
    "lines": [
      "我曾是軍人或守衛，訓練可是很扎實的！",
      "圖書館就是我第二個家，筆記比行李還多！",
      "比起城市，我更熟荒野裡的路。",
      "走南闖北混過生活，表演或街頭求生都難不倒我。"
    ]
  }
]);
const main=document.getElementById("academyContent");
const homeMount=document.getElementById("academyHome");
const modeRoot=homeMount||document.body;
const notice=document.getElementById("academyNotice");
// Decorative only: question art is independent of the selected answer and scoring.
const QUESTION_ART=Object.freeze(["sword","d20","spellbook","shield","compass","constellation","potion","boot","paw","backpack"]);
const CLASS_ART=Object.freeze(["barbarian","bard","cleric","druid","fighter","monk","paladin","ranger","rogue","sorcerer","warlock","wizard"]);
function paintedIcon(key,cls){
 const img=document.createElement("img");
 img.className=cls;img.src=cls==="academy-class-art"?"./assets/watercolor-icons-alpha/"+key+".png":"./assets/academy-watercolor-art/"+key+".webp";
 img.alt="";img.setAttribute("aria-hidden","true");img.draggable=false;
 img.decoding="async";return img;
}

const start=document.getElementById("academyQuiz");
const ready=!!(quiz&&catalog&&bridge&&catalog.edition==="2024"&&typeof quiz.evaluate==="function"&&typeof displayName==="function");
if(!main||!notice||!start)return;
const questions=ready?quiz.questions():[];
const questionSetId=ready?"class-fit-5r-v"+quiz.version:"";
const state={q:0,answers:{}};
const make=(tag,cls,content)=>{
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(content!==undefined)node.textContent=String(content);
 return node;
};
const btn=(label,click,cls="academy-button")=>{
 const node=make("button",cls,label);
 node.type="button";
 node.addEventListener("click",click);
 return node;
};
function heading(title,detail) {
 main.replaceChildren();
 const h=make("h2","",title);h.id="academyContentTitle";h.tabIndex=-1;
 main.append(h);
 if(detail)main.append(make("p","academy-caption",detail));
}
function save() {
 const id=state.q>=questions.length?"quiz.result":"quiz.q"+String(state.q+1).padStart(2,"0");
 const result=bridge.saveProgress({v:1,curriculumVersion:"academy-quiz-guide-20261120",activeSource:"quiz",
  academyStepId:id,completedStepIds:[],questionSetId,answers:{...state.answers},updatedAt:Date.now()});
 if(!result.persisted)notice.textContent="目前無法儲存測驗進度，關閉頁面後可能要重新填答。";
}
function focusHeading() {
 const h=document.getElementById("academyContentTitle");
 h?.focus({preventScroll:true});
 window.scrollTo({top:0,behavior:"instant"});
}
function openCreator(ref) {
 const result=bridge.openCreator({v:1,source:"quiz",academyStepId:"quiz.result",
  creatorStepId:"creator.class",returnURL:"./academy.html",returnStep:"quiz.result",
  mode:"suggest",suggestion:{kind:"class",canonicalRef:ref,catalogVersion:"2024"}});
 if(!result.ok)notice.textContent="無法安全開啟創角器（"+result.reason+"）。你的測驗答案仍保留，可再試一次。";
}
function paragraph(parent,title,value) {
 const p=make("p");p.append(make("strong","",title+"："),document.createTextNode(String(value||"自行決定")));
 parent.append(p);
}
function renderResults() {
 const result=quiz.evaluate(state.answers,catalog);
 if(result.status!=="READY") {
  state.q=0;
  heading("職業適性測驗","請先完成測驗，才能顯示具體的推薦。");
  main.append(make("p","academy-warning",result.message||"測驗答案不完整。"));
  main.append(btn("從第一題開始",()=>{save();render(true);}));
  return;
 }
 heading("這三種職業玩法可能適合你","請選一種你最有興趣的玩法。推薦只是方向，不是幫你決定職業。");
 const cards=make("div","academy-grid academy-result-grid");
 for(const r of result.recommendations) {
  const card=make("article","academy-card academy-result-card");
  card.id="academyResult"+r.rank;
  card.append(make("p","rank","推薦 "+r.rank+"｜"+r.label));
  card.querySelector(".rank").prepend(paintedIcon("medal","academy-rank-art"));
  const titleRow=make("div","academy-result-heading");
  if(CLASS_ART.includes(r.classId))titleRow.append(paintedIcon(r.classId,"academy-class-art"));
  const classLabel=displayName("classes",r.classRef);
  titleRow.append(make("h3","",classLabel));card.append(titleRow);
  card.append(make("p","academy-result-role",r.role+"｜新手上手："+r.difficulty));
  card.append(make("p","",r.reasonText));
  paragraph(card,"實際回合",r.actualTurn);
  paragraph(card,"需要留意",r.tradeoff);
  const action=btn("用「"+classLabel+"」進入創角器",()=>openCreator(r.classRef));
  action.dataset.action="academy-start-class";
  card.append(action);
  const extra=make("details","academy-result-details");
  extra.append(make("summary","","背景、物種與未來子職業建議"));
  paragraph(extra,"背景方向",displayName("backgrounds",r.background?.ref)+" — "+(r.background?.why||"由你選擇").replace(r.background?.originFeat||"\u0000",displayName("feats",r.background?.originFeat)));
  paragraph(extra,"物種方向",displayName("species",r.species?.ref)+" — "+(r.species?.why||"由你選擇"));
  paragraph(extra,"3 級子職業參考",displayName("subclasses",r.subclass?.ref)||"升級時再選");
  extra.append(make("p","academy-caption","這些都不是自動套用；請在正式創角器逐步確認。"));
  card.append(extra);
  cards.append(card);
 }
 main.append(cards);
 main.append(btn("返回測驗，修改答案",()=>{state.q=questions.length-1;save();render(true);},"academy-button secondary"));
}
function renderQuestion() {
 const q=questions[state.q];
 if(!q){heading("無法取得題目","請重新進入測驗。");return;}
 heading("找出自己喜歡的職業玩法","沒有標準答案，選擇你真正想玩的冒險風格。");
 main.append(make("p","academy-progress","第 "+(state.q+1)+" / "+questions.length+" 題"));
 const progress=make("div","academy-meter");
 const fill=make("span");fill.style.width=(100*(state.q+1)/questions.length)+"%";
 progress.setAttribute("aria-hidden","true");progress.append(fill);main.append(progress);
 const panel=make("article","academy-panel");
 const tone=DIALOGUE[state.q]?.q===q.id&&q.options.length===4?DIALOGUE[state.q]:null;
 const questionHead=make("div","academy-question-heading");
 questionHead.append(paintedIcon(QUESTION_ART[state.q]||"rulebook","academy-question-art"));
 const questionCopy=make("div","academy-question-copy");
 questionCopy.append(make("h3","",tone?.prompt||q.prompt));
 questionHead.append(questionCopy);panel.append(questionHead);
 if(tone)panel.append(make("p","academy-caption","原題意："+q.prompt+"。趣味台詞只是角色想法，不代表職業一定能做到。"));
 const choices=make("div","academy-choice-list");
 const nextLabel=state.q===questions.length-1?"查看三種職業推薦":"下一題";
 const answerHint=make("p","academy-caption academy-quiz-answer-status");
 answerHint.id="academyQuizAnswerHint";
 answerHint.setAttribute("role","status");
 answerHint.setAttribute("aria-live","polite");
 const updateAnswerHint=()=>{
  const selected=q.options.findIndex(opt=>opt.id===state.answers[q.id]);
  answerHint.textContent=selected<0
   ?"請先選一個答案，才能按「"+nextLabel+"」繼續；沒有標準答案。"
   :"已選擇 "+String.fromCharCode(65+selected)+"，可以按「"+nextLabel+"」繼續；想修改也能改選。";
 };
 updateAnswerHint();
 const next=btn(nextLabel+" →",()=>{
  state.q=Math.min(questions.length,state.q+1);save();render(true);
 });
 next.disabled=!state.answers[q.id];
 next.setAttribute("aria-describedby",answerHint.id);
 q.options.forEach((opt,i)=>{
  const choice=btn(String.fromCharCode(65+i)+"．"+(tone?.lines[i]||opt.text),()=>{
   state.answers[q.id]=opt.id;
   choices.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===choice)));
   next.disabled=false;updateAnswerHint();save();
  },"academy-choice");
  choice.setAttribute("aria-pressed",String(state.answers[q.id]===opt.id));
  if(tone)choice.append(make("span","academy-quiz-meaning","玩法偏好："+opt.text));
  choices.append(choice);
 });
 panel.append(choices,answerHint);
 const nav=make("div","academy-nav");
 const back=btn("← 上一題",()=>{state.q=Math.max(0,state.q-1);save();render(true);},"academy-button secondary");
 back.disabled=state.q===0;
 nav.append(back,next);panel.append(nav);main.append(panel);
}

/* Read-only teaching exercise, never saves progress or changes role state. */
function renderBeginnerDiceTrial(){
  const lesson=make("section","academy-first-dice");
  lesson.id="academyFirstDiceLesson";
  lesson.setAttribute("aria-label","第一次擲二十面骰教學");
  lesson.append(make("p","academy-d20-overline","小試身手｜不用角色卡也能玩"),
    make("h3","","你的第一顆 d20：試著溜過橋！"),
    make("p","academy-first-dice-intro","橋上有個哥布林攔路：「過橋？先交 100 枚金幣！」你決定趁牠在數錢的時候溜過去。"));
  const chat=make("div","academy-first-dialogue");
  for(const [type,who,words] of [
    ["player","玩家（你）","「我趁牠分心，偷偷溜過去！」"],
    ["dm","DM（主持人）","「做一次敏捷（隱匿）檢定，難度是 12。」"]
  ]){
    const line=make("div","academy-dialogue-line academy-dialogue-"+type);
    line.append(make("strong","",who),make("p","",words));chat.append(line);
  }
  lesson.append(chat);
  const explain=make("div","academy-d20-explain");
  explain.append(paintedIcon("d20","academy-d20-painted"),
    make("p","","d20 是二十面骰。做能力檢定時，擲 d20、加屬性調整值；有對應熟練才加熟練加值。"));
  lesson.append(explain);
  const formula=make("div","academy-d20-math");
  const blue=make("div","academy-d20-number academy-d20-number-roll");
  const face=make("strong","academy-d20-number-value","？");face.id="academyD20Rolled";
  blue.append(make("span","academy-d20-number-label","骰點"),face);
  const green=make("div","academy-d20-number academy-d20-number-bonus");
  green.append(make("span","academy-d20-number-label","敏捷調整值"),make("strong","academy-d20-number-value","+2"));
  const sum=make("div","academy-d20-number academy-d20-number-total");
  const total=make("strong","academy-d20-number-value","？");total.id="academyD20Total";
  sum.append(make("span","academy-d20-number-label","總數"),total);
  formula.append(blue,make("span","academy-d20-operator","+"),green,make("span","academy-d20-operator","＝"),sum);
  lesson.append(formula,make("p","academy-d20-target","難度（DC）是 12，達到就成功。這裡只加敏捷調整值 +2，假設沒有隱匿熟練。"));
  const result=make("p","academy-d20-result","還沒擲骰。點一下，看看今天哥布林有沒有發現你！");
  result.id="academyD20Feedback";result.setAttribute("role","status");result.setAttribute("aria-live","polite");
  const roll=btn("🎲 擲一顆 d20，看看能不能溜過去",()=>{
    let value;
    try{
      const outcome=window.SharedDiceCore?.roll("1d20");
      value=outcome?.rolls?.[0]?.result;
      if(!Number.isInteger(value)||value<1||value>20||outcome.total!==value){
        throw new Error("Invalid shared dice result");
      }
    }catch(_error){
      face.textContent="？";total.textContent="？";
      result.className="academy-d20-result academy-warning";
      result.dataset.outcome="error";
      result.textContent="擲骰暫時無法使用，請重新整理頁面再試一次。";
      roll.textContent="🎲 重試擲骰";
      return;
    }
    const score=value+2,success=score>=12;
    face.textContent=String(value);total.textContent=String(score);
    result.className="academy-d20-result "+(success?"academy-d20-win":"academy-d20-lose");
    result.dataset.outcome=success?"success":"failure";
    result.textContent=success
      ?"成功！擲出 "+value+"，加 2 得 "+score+"。哥布林還在數錢，你已經溜過橋啦！"
      :"沒成功，但故事還沒結束！擲出 "+value+"，加 2 得 "+score+"，還沒達到 12。哥布林發現你了，你接下來想怎麼辦？";
    roll.textContent="🎲 再試一次 d20";
  });
  roll.id="academyRollD20";roll.classList.add("academy-d20-roll-button");
  lesson.append(roll,result,make("p","academy-d20-hint","主持人決定何時擲骰。一般能力檢定擲出 20 不自動成功；攻擊通常比護甲等級（AC），自然 20 在攻擊擲骰時則會命中並重擊。d6、d8 是六面、八面骰。"));
  return lesson;
}

function renderWelcome(){
 const title=document.getElementById("academyTitle");
 if(title){const art=title.querySelector("img");title.replaceChildren(...(art?[art]:[]),document.createTextNode("新手學院"));}
 const content=window.ZIZI_NEW_PLAYER_ACADEMY_2024;
 const lessons=content?.ruleset==="2024"?content.lessons:null;
 const welcome=lessons?.find(x=>x.id==="lesson.welcome");
 const checks=lessons?.find(x=>x.id==="lesson.checks");
 heading("歡迎來玩 D&D！連 d20 都不懂也沒關係","你只要說「我想做什麼」。其他的，我們邊玩邊學就好。");
 const jump=make("a","academy-button academy-d20-jump","🎲 我想先試擲 d20");
 jump.id="academyRollJump";jump.href="#academyFirstDiceLesson";
 main.append(jump);
 if(welcome&&checks){
  const cards=make("div","academy-foundations-grid");
  const intro=[
   ["rulebook","D&D 是什麼？大家一起玩故事","D&D 是一種 TRPG（桌上角色扮演遊戲）。不用背台詞、不用會演戲，只要說你想讓角色做什麼。","DM（主持人）說：門後有腳步聲。你可以說：我先偷聽看看！"],
   ["d20","d20 是什麼？一顆 20 面骰！","d20 可以擲出 1 到 20。主持人覺得這件事可能失敗時，才會請你擲骰；不是每說一句話就要擲。","擲到 11，加上角色的 +2，總數是 13。難度 DC 12 就達標。"]
  ];
  for(const [art,title,summary,example] of intro){
   const card=make("article","academy-foundations-card");
   card.append(paintedIcon(art,"academy-foundations-art"),make("h3","",title),make("p","",summary));
   paragraph(card,"舉例",example);cards.append(card);
  }
  main.append(cards);
 }
 main.append(renderBeginnerDiceTrial());
 const choice=make("section","academy-foundations-editions");
 choice.append(make("h3","","第 2 步｜選擇這次冒險使用的規則"),make("p","academy-caption","請依主持人指定的版本。如果沒有指定，可先從 2024（5R）開始。"));
 const existing=Object.keys(state.answers).length;
 const primary=make("a","academy-button academy-foundations-primary",existing===questions.length?"查看已完成的職業推薦":existing?"繼續職業適性測驗（已回答 "+existing+" / "+questions.length+" 題）":"開始 2024 職業適性測驗（10 題）");
 primary.id="academyContinueQuiz";primary.href=(homeMount?"./home.html":"./academy.html")+"?step=quiz.intro";
 const secondary=make("a","academy-button secondary","使用 2014 或其他規則／直接創角");
 secondary.id="academyChooseRules";secondary.href="./index.html?view=creator";
 const rememberNovice=()=>{try{localStorage.setItem("dnd5r:first-visit:mode:v1","novice")}catch(_){}};
 primary.addEventListener("click",rememberNovice);secondary.addEventListener("click",rememberNovice);
 if(homeMount){
  secondary.textContent="建立我的第一個角色";
  secondary.href+="&guide=start";
  secondary.classList.replace("secondary","academy-foundations-primary");
  primary.classList.replace("academy-foundations-primary","secondary");
  if(!existing)primary.textContent="不知道玩什麼？選做職業測驗（10 題）";
  choice.append(secondary,primary);
 }else choice.append(primary,secondary,make("p","academy-caption","2024 測驗提供玩法建議，不會替你鎖定職業。2014 暫不提供適性測驗，請在原創角器選擇版本並開啟步驟引導。"));
 main.append(choice);
}
/* Read-only first-session lesson. Reuses the original topic and scenario data.
 * Practice progress is page-local, not a second persisted curriculum or role.
 * Opening, answering or restarting this lesson never calls bridge.saveProgress.
 */
const practice=window.ZIZI_FIRST_SESSION_TUTORIAL_5R;
const practiceState={scenario:0,step:0,choice:null,started:false,done:false};
function practiceLink(label,href,cls="academy-button secondary"){
 const link=make("a",cls,label);link.href=href;return link;
}
function renderPractice(){
 const title=document.getElementById("academyTitle");
 if(title){const art=title.querySelector("img");title.replaceChildren(...(art?[art]:[]),document.createTextNode("第一次跑團"));}
 heading("第一次跑團｜2024 規則","從讀懂角色卡，到探索、社交與戰鬥。");
 if(!practice||practice.meta?.edition!=="2024"||!practice.scenarios?.length){
  main.append(make("p","academy-warning","教學資料未載入，請重新整理或返回角色卡。"),practiceLink("回角色卡","./index.html?view=sheet"));return;
 }
 main.append(make("p","academy-practice-notice","你可以先用示範數值實際擲骰，再練習情境選擇題。情境題不擲骰，由 DM 裁定結果。練習不改角色資料、不消耗資源，也不影響測驗進度。"));
 if(practiceState.done){
  const result=make("article","academy-panel academy-practice-result");
  result.append(make("h3","","三種情境已練習完畢"),make("p","","你已練習描述行動、和 NPC 互動與戰鬥選擇。真正的成功與失敗仍由 DM 依規則裁定。"),practiceLink("回角色卡，查看自己的數值","./index.html?view=sheet","academy-button"),practiceLink("進入正式跑團工具","./index.html?view=play"),btn("重新練習",()=>{Object.assign(practiceState,{scenario:0,step:0,choice:null,started:false,done:false});render(true);},"academy-button secondary"));
  main.append(result);return;
 }
 if(!practiceState.started){
  const card=make("article","academy-panel");
  card.append(make("h3","","先認識角色卡上的重要資訊"),make("p","",practice.meta.description));
  const topics=make("div","academy-foundations-grid");
  for(const topic of practice.topics){
   const d=make("details","academy-foundations-card");
   d.append(make("summary","",topic.title),make("p","",topic.summary),make("p","academy-example",topic.example),make("p","",topic.nextAction));
   paragraph(d,"角色卡位置",topic.sheetFields.join("、"));topics.append(d);
  }
  card.append(topics);
  window.AcademyPracticeDice5R?.mount(card,window.SharedDiceCore);
  card.append(btn("開始探索、社交、戰鬥情境",()=>{practiceState.started=true;render(true);}));
  card.append(practiceLink("先回角色卡","./index.html?view=sheet"));
  main.append(card);return;
 }
 const scenario=practice.scenarios[practiceState.scenario],step=scenario.steps[practiceState.step];
 const panel=make("article","academy-panel");
 panel.append(make("p","academy-progress","情境 "+(practiceState.scenario+1)+" / "+practice.scenarios.length+"｜題目 "+(practiceState.step+1)+" / "+scenario.steps.length),make("h3","",scenario.title+"｜"+step.title),make("p","",scenario.intro),make("p","",step.prompt));
 const choices=make("div","academy-choice-list");
 const next=btn("下一步 →",()=>{
  if(practiceState.choice===null)return;
  if(practiceState.step+1<scenario.steps.length)practiceState.step++;
  else if(practiceState.scenario+1<practice.scenarios.length){practiceState.scenario++;practiceState.step=0;}
  else practiceState.done=true;
  practiceState.choice=null;render(true);
 });
 next.id="academyPracticeNext";next.disabled=practiceState.choice===null;
 const practiceHint=make("p","academy-caption academy-practice-next-hint",
  practiceState.choice===null
   ?"請先選擇一個行動，再閱讀主持人的回饋；接著就能按「下一步」。"
   :"已選擇一個行動，請先閱讀下方回饋，再按「下一步」繼續。");
 practiceHint.id="academyPracticeNextHint";
 practiceHint.setAttribute("role","status");
 practiceHint.setAttribute("aria-live","polite");
 next.setAttribute("aria-describedby",practiceHint.id);
 for(const choice of step.choices){
  const b=btn(choice.label,()=>{practiceState.choice=choice.id;render(false);document.getElementById("academyPracticeFeedback")?.focus();},"academy-choice");
  b.setAttribute("aria-pressed",String(practiceState.choice===choice.id));choices.append(b);
 }
 panel.append(choices,practiceHint);
 if(practiceState.choice!==null){
  const f=practice.getFeedback(scenario.id,step.id,practiceState.choice);
  if(f){const feedback=make("section","academy-foundations-card");feedback.id="academyPracticeFeedback";feedback.tabIndex=-1;feedback.setAttribute("role","status");feedback.append(make("h3","",f.title),make("p","",f.body));paragraph(feedback,"角色卡位置",f.sheetFields.join("、"));panel.append(feedback);}
 }
 const actions=make("div","academy-nav");
 const back=btn("← 上一步",()=>{
  if(practiceState.step>0)practiceState.step--;
  else if(practiceState.scenario>0){practiceState.scenario--;practiceState.step=practice.scenarios[practiceState.scenario].steps.length-1;}
  else practiceState.started=false;
  practiceState.choice=null;render(true);
 },"academy-button secondary");
 actions.append(back,next,practiceLink("結束練習，回角色卡","./index.html?view=sheet"));
 panel.append(actions);main.append(panel);
}
function render(focus=false){
 const practiceRoute=new URLSearchParams(location.search).get("step")==="practice.intro";
 modeRoot.classList.toggle("academy-practice-active",practiceRoute);
 if(practiceRoute){
  modeRoot.classList.remove("academy-show-results","academy-quiz-active","academy-foundations-active");
  renderPractice();if(focus)focusHeading();return;
 }
 const welcome=new URLSearchParams(location.search).get("step")==="lesson.welcome";
 modeRoot.classList.toggle("academy-foundations-active",welcome);
 if(welcome&&ready){
  modeRoot.classList.remove("academy-show-results","academy-quiz-active");
  renderWelcome();if(focus)focusHeading();return;
 }
 modeRoot.classList.toggle("academy-show-results",ready&&state.q>=questions.length);
 modeRoot.classList.toggle("academy-quiz-active",ready&&state.q<questions.length);
 if(!ready){heading("測驗暫時無法載入","職業資料或安全導覽器未就緒。");main.append(btn("直接進入原創角器",()=>window.location.assign("./index.html?view=creator")));return;}
 if(state.q>=questions.length)renderResults();else renderQuestion();
 if(focus)focusHeading();
}
if(!ready){render();return;}
bridge.configure({
 getRuleset:()=> "2024",getCreatorStep:()=>0,hasCharacter:()=>false,
 isValidSuggestion:(kind,ref,edition)=>edition==="2024"&&kind==="class"&&catalog.classes.some(c=>c.n===ref),
 acceptQuestionSetId:id=>id===questionSetId,
 navigateCreator:(_step,view,route)=>{
  const query=new URLSearchParams({view,academy:"1",returnURL:"academy.html",returnStep:route.returnStep});
  if(homeMount)query.set("academyHost","home");
  location.assign("./index.html?"+query);return true;
 },
 navigateAcademy:()=>false
});
const restored=bridge.restoreProgress();
if(restored?.questionSetId===questionSetId&&restored.activeSource==="quiz"){
 state.answers={...restored.answers};
 if(restored.academyStepId==="quiz.result")state.q=questions.length;
 else if(/^quiz\.q(0[1-9]|10)$/.test(restored.academyStepId))state.q=Number(restored.academyStepId.slice(-2))-1;
}
const requested=new URLSearchParams(location.search).get("step");
if(requested==="quiz.result"&&Object.keys(state.answers).length===questions.length)state.q=questions.length;
start.addEventListener("click",()=>{state.q=0;state.answers={};notice.textContent="";save();render(true);});
render();
})();
