/* Ephemeral first-session exercise. Calls the shared 5etools core; no parser,
 * RNG, character projection, save, history, cloud or combat transaction here.
 * Numbers are fixed instructional examples, not the player's actual character.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.AcademyPracticeDice5R=api;
})(globalThis,function(){
 "use strict";
 const samples=Object.freeze({
  normal:{expression:"1d20+3",faces:20,count:1,modifier:3,dc:13},
  advantage:{expression:"2d20kh1+3",faces:20,count:2,modifier:3,dc:13},
  disadvantage:{expression:"2d20kl1+3",faces:20,count:2,modifier:3,dc:13},
  attack:{expression:"1d20+5",faces:20,count:1,modifier:5,dc:14},
  damage:{expression:"1d8+3",faces:8,count:1,modifier:3},
  critical:{expression:"2d8+3",faces:8,count:2,modifier:3}
 });
 function evaluate(core,mode){
  const sample=samples[mode];
  if(!Object.hasOwn(samples,mode)||typeof core?.roll!=="function")throw Error("PRACTICE_DICE_UNAVAILABLE");
  const roll=core.roll(sample.expression);
  if(!Array.isArray(roll.rolls)||roll.rolls.length!==sample.count||!Number.isSafeInteger(roll.total)||
     roll.rolls.some(r=>r.faces!==sample.faces||!Number.isInteger(r.result)||r.result<1||r.result>sample.faces))throw Error("PRACTICE_DICE_RESULT_INVALID");
  const dice=roll.rolls.map(r=>r.result);
  const kept=mode==="advantage"?Math.max(...dice):mode==="disadvantage"?Math.min(...dice):dice.reduce((a,b)=>a+b,0);
  if(roll.total!==kept+sample.modifier)throw Error("PRACTICE_DICE_RESULT_INVALID");
  const critical=mode==="attack"&&kept===20;
  const hit=mode==="attack"?critical||(kept!==1&&roll.total>=sample.dc):null;
  return {mode,expression:sample.expression,dice,kept,modifier:sample.modifier,total:roll.total,target:sample.dc??null,
   success:sample.dc!==undefined&&mode!=="attack"?roll.total>=sample.dc:null,hit,critical};
 }
 function mount(container,core){
  const d=container.ownerDocument;
  const make=(tag,text,cls)=>{const e=d.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
  const box=make("section",undefined,"academy-practice-dice");
  box.id="academyDicePractice";
  box.append(make("h3","實際擲骰練習"),make("p","下方使用示範數值，不是你的角色。練習不扣血、不消耗法術位、不記錄正式骰盤歷史。"));
  container.append(box);
  if(typeof core?.roll!=="function"){
   box.append(make("p","共用擲骰核心尚未載入，仍可繼續下方情境教學。"));return;
  }
  const button=(id,label,fn)=>{const b=make("button",label,"academy-button secondary");b.type="button";b.id=id;b.addEventListener("click",fn);return b};
  const status=(id,initial)=>{const p=make("p",initial,"academy-dice-result");p.id=id;p.setAttribute("role","status");p.setAttribute("aria-live","polite");return p};
  function present(el,result,suffix){
   // DOM attributes allow precise browser verification; no saved history.
   el.dataset.result=JSON.stringify(result);
   el.textContent=result.expression+"：擲出 "+result.dice.join("、")+"；"+(result.dice.length>1&&["advantage","disadvantage"].includes(result.mode)?"取 "+result.kept+"；":"")+"總和 "+result.total+"。"+suffix;
  }
  function attempt(mode,el,after){
   try{const result=evaluate(core,mode);after(result);}
   catch{delete el.dataset.result;el.textContent="這次擲骰未完成，請再試一次。";return null;}
  }
  const check=make("div",undefined,"academy-dice-card"),checkResult=status("academyDiceCheckResult","請選擇一種擲骰方式。");
  check.append(make("h4","1｜檢定：示範加值 +3，DC 13"),make("p","DM 說這次檢定需要達到 13。普通擲一顆，優勢取兩顆中較高的，劣勢取較低的。"));
  const checkButtons=make("div",undefined,"academy-dice-buttons");
  for(const [mode,label] of [["normal","普通檢定"],["advantage","優勢"],["disadvantage","劣勢"]]){
   checkButtons.append(button("academyDice-"+mode,label,()=>attempt(mode,checkResult,r=>present(checkResult,r,r.success?"達到 DC 13：成功。":"未達 DC 13：失敗。"))));
  }
  check.append(checkButtons,checkResult);
  const combat=make("div",undefined,"academy-dice-card"),hitResult=status("academyDiceAttackResult","先擲命中，再依結果處理傷害。"),damageResult=status("academyDiceDamageResult","尚未進行傷害擲骰。");
  let hit=null;
  const damage=button("academyDiceDamage","擲傷害",()=>{if(!hit?.hit)return;attempt(hit.critical?"critical":"damage",damageResult,r=>present(damageResult,r,"這只是示範傷害，沒有實際受傷。"));});
  damage.disabled=true;
  const attack=button("academyDiceAttack","擲攻擊命中",()=>{
   hit=null;damage.disabled=true;delete damageResult.dataset.result;damageResult.textContent="尚未進行傷害擲骰。";
   attempt("attack",hitResult,r=>{hit=r;damage.disabled=!r.hit;present(hitResult,r,r.critical?"自然 20：重擊，接著擲雙倍武器傷害骰。":r.kept===1?"自然 1：失手。":r.hit?"達到 AC 14：命中。":"未達 AC 14：失手。");});
  });
  combat.append(make("h4","2｜攻擊：示範命中 +5，目標 AC 14"),make("p","命中後才擲傷害。本例武器傷害為 1d8+3；重擊只增加骰數，不加倍固定 +3。"));
  const buttons=make("div",undefined,"academy-dice-buttons");buttons.append(attack,damage);
  combat.append(buttons,hitResult,damageResult);
  box.append(check,combat);
 }
 return Object.freeze({evaluate,mount});
});
