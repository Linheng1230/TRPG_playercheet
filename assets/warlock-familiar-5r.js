/* Warlock familiar attachment. Canonical creature statistics come from ZIZI_5R_CREATURES. */
(function(){
"use strict";
const SPECIAL=new Set(["Imp","Pseudodragon","Quasit","Skeleton","Slaad Tadpole","Sphinx of Wonder","Sprite","Venomous Snake"]);
const AU_ELEMENT=["酸蝕","寒冷","火焰","閃電","雷鳴"],AU_OTHER=["黯蝕","毒素","心靈","光耀","雷鳴"];
const TYPES={celestial:"天界生物",fey:"妖精",fiend:"邪魔"};
const UNDEAD_LABEL="不死生物";
const NECRO_FORMS=new Set(["skeleton|xmm","zombie|xmm"]);
const STAT={str:"力量",dex:"敏捷",con:"體質",int:"智力",wis:"感知",cha:"魅力"};
function invocationRule(name){const iv=typeof INVOCATIONS!=="undefined"?INVOCATIONS.find(x=>x.n===name):null;return iv&&typeof activeOptionText5R==="function"?activeOptionText5R("invocations",iv.n,iv.d):"";}
const escape=s=>String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const creatures=()=>window.ZIZI_5R_CREATURES||[];
const byId=id=>creatures().find(x=>x.id===id);
const zh=x=>(window.ZIZI_5R_CREATURES_ZH||{})[x.id]||{};
function eligible(x,chain){return !!x && ((x.type==="beast"&&x.crValue===0&&!x.isSwarm)||chain&&SPECIAL.has(x.name));}
// AU public overview confirms Skeleton/Zombie and replacement of the master's attack.
function necroPermission(s){return typeof S!=="undefined"&&s===S&&s.ruleset==="2024"&&!s.dlcId&&!s.wowClassId&&s.subConfirmed===true&&typeof frSubclass==="function"&&frSubclass("法師","死靈系",3);}
function necroForm(x){return !!x&&NECRO_FORMS.has(x.id)&&x.type==="undead";}
function canChoose(x,s){return eligible(x,permission(s))||(necroPermission(s)&&necroForm(x));}
function isStoredEligible(x,s,stored=normalize(s?.familiar)){return !!stored&&stored.creatureId===x?.id&&(stored.wildCompanion===true?wildCompanionEligible(s)&&stored.necroFamiliar!==true&&stored.spirit==="fey"&&eligible(x,false):stored.necroFamiliar===true?necroPermission(s)&&necroForm(x):stored.spirit==="undead"?necroPermission(s)&&eligible(x,false):eligible(x,permission(s)));}
function candidates(chain,necro=false){return creatures().filter(x=>eligible(x,chain)||(necro&&necroForm(x))).sort((a,b)=>Number(necro&&necroForm(b))-Number(necro&&necroForm(a))+(SPECIAL.has(b.name)?1:0)-(SPECIAL.has(a.name)?1:0)||a.name.localeCompare(b.name));}
function normalize(raw){if(!raw||typeof raw!=="object")return null;
 const id=String(raw.creatureId||"").slice(0,100),x=byId(id);
 if(!x)return null;
 const out={creatureId:id,spirit:TYPES[raw.spirit]?raw.spirit:"fey",notes:String(raw.notes||"").slice(0,400),status:["present","dismissed","gone"].includes(raw.status)?raw.status:"present"};
 if(raw.necroFamiliar===true){if(!necroForm(x)||raw.wildCompanion===true)return null;out.necroFamiliar=true;out.spirit="undead";}
 if(raw.spirit==="undead"&&!out.necroFamiliar&&!raw.wildCompanion){if(!eligible(x,false))return null;out.spirit="undead";}
 if(raw.wildCompanion===true&&!eligible(x,false))return null;
 if(raw.wildCompanion===true){out.wildCompanion=true;out.spirit="fey";}
 const castLevel=Number(raw.auCastLevel),hp=Number(raw.auHp);if(Number.isInteger(castLevel)&&castLevel>=1&&castLevel<=20&&Number.isFinite(x.hp)&&Number.isInteger(hp)&&hp>=0&&hp<=x.hp+2*castLevel){out.auCastLevel=castLevel;out.auHp=hp;if(AU_ELEMENT.includes(raw.auElement))out.auElement=raw.auElement;if(AU_OTHER.includes(raw.auOther))out.auOther=raw.auOther;}return out;
}
function wildCompanionEligible(s){return s?.ruleset==="2024"&&!s.dlcId&&!s.wowClassId&&!(typeof location!=="undefined"&&new URLSearchParams(location.search).get("wow-private")==="1")&&s.cls?.n==="德魯伊"&&Number.isInteger(s.level)&&s.level>=2;}
function wildCompanionCosts(s,slots,wsMax){
 if(!wildCompanionEligible(s)||!s.play?.res||!s.slotsUsed)return [];
 const out=[],add=(id,label,max,used)=>{
  if(Number.isSafeInteger(max)&&max>0&&Number.isSafeInteger(used)&&used>=0&&used<max)out.push({id,label:label+"（剩餘 "+(max-used)+"）",max,used});
 };
 add("ws","荒野變形 1 次",wsMax,s.play.res.ws??0);
 for(const slot of slots||[]){if(s.play?.turn?.spellSlotCast2024||!/^l[1-9]$/.test(slot.key))continue;add(slot.key,slot.label+"法術位 1 個",slot.max,s.slotsUsed[slot.key]??0);}
 return out;
}
function castWildCompanion(s,{creatureId,costKey,confirmed,slots=[],wsMax}={}){
 if(!wildCompanionEligible(s)||s.familiar?.battle||confirmed!==true||!s.play?.turn||s.play.turn.action!==false)return {ok:false};
 const x=byId(creatureId);
 if(!eligible(x,false))return {ok:false};
 const cost=wildCompanionCosts(s,slots,wsMax).find(v=>v.id===costKey);
 if(!cost)return {ok:false};
 // Native resource, action and single familiar record only. No normal spell cast/material state.
 if(cost.id==="ws")s.play.res.ws=cost.used+1;
 else {s.slotsUsed[cost.id]=cost.used+1;s.play.turn.spellSlotCast2024=true;}
 s.play.turn.action=true;
 const priorId=s.familiar?.creatureId;
 s.familiar={creatureId:x.id,spirit:"fey",notes:s.familiar?.notes||"",status:"present",wildCompanion:true};
 // A newly summoned familiar begins at its normal stat block HP; remove only its old HP entry.
 if(s.play.creatureHp){if(priorId)delete s.play.creatureHp["familiar|"+priorId];delete s.play.creatureHp["familiar|"+x.id];}
 return {ok:true};
}
function clearWildCompanionOnLongRest(s){
 if(s?.ruleset!=="2024"||s.dlcId||s.wowClassId||s.familiar?.wildCompanion!==true)return false;
 if(s.play?.creatureHp)delete s.play.creatureHp["familiar|"+s.familiar.creatureId];
 s.familiar=null;return true;
}
function wildCue5R(t){return String(t).split(/(法術位|荒野變形|不能以此特性儀式施放|不能攻擊|無需材料|不需材料|儀式施放)/gu).map((s,i)=>i%2?'<strong class="rule-em rule-em-'+(/法術位|荒野變形/u.test(s)?"resource":"condition")+'">'+s+'</strong>':typeof globalThis.featureSemanticHTML5R==="function"?globalThis.featureSemanticHTML5R(s,false):escape(s)).join("");}
function wildCompanionReference(s){
 if(!wildCompanionEligible(s))return "";
 return '<div class="wf-rule" data-wild-companion-reference><b>荒野夥伴｜尋獲魔寵 Find Familiar</b><p data-wild-companion-cues>'+wildCue5R("魔法動作：消耗任一個法術位或 1 次荒野變形，無需材料。魔寵可選擇尋獲魔寵法術允許的野獸形態，沿用該野獸數值與特性，但生物類型為妖精而非野獸。不能攻擊；完成長休時消失。這不是通常準備的法術，也不能因此免費或儀式施放。")+'</p><button type="button" data-go="11">前往跑團，召喚荒野夥伴</button></div>';
}
function wildCompanionPlayHTML(s,slots,wsMax){
 if(!wildCompanionEligible(s))return "";
 const choices=candidates(false),costs=wildCompanionCosts(s,slots,wsMax),blocked=s.play?.turn?.action!==false||!costs.length||!choices.length;
 return '<details class="ps-ad-card" data-wild-companion data-ps-special-spell="find-familiar" data-ps-spell-level="1" data-ps-spell-slot-ready="'+(costs.length?"1":"0")+'"><summary>荒野夥伴｜尋獲魔寵 Find Familiar</summary><div class="ps-ad-usage"><p data-wild-companion-cues>'+wildCue5R("魔法動作 · 消耗一個法術位或一次荒野變形 · 不需材料 · 可選法術允許的 CR 0 野獸形態，沿用野獸數值與特性；生物類型為妖精而非野獸。不能攻擊，長休消失；不能以此特性儀式施放。")+'</p><p><label>魔寵形態 <select data-wild-companion-creature>'+choices.map(x=>'<option value="'+escape(x.id)+'"'+(s.familiar?.creatureId===x.id?' selected':'')+'>'+escape(zh(x).nameZh||x.name)+' · '+escape(x.name)+'</option>').join("")+'</select></label></p><p><label>消耗資源 <select data-wild-companion-cost>'+costs.map(x=>'<option value="'+escape(x.id)+'">'+escape(x.label)+'</option>').join("")+'</select></label></p><p><label><input type="checkbox" data-wild-companion-confirm> 已確認目前可施法；若耗法術位，本回合尚未耗用其他法術位'+(s.familiar?"，並改用此荒野夥伴（只保留一隻魔寵）":"")+'</label></p><button type="button" data-ps-action="wild-companion-cast" '+(blocked?'disabled':'')+'>召喚荒野夥伴</button> <button type="button" data-ps-action="creature" data-ps-kind="familiar">查看魔寵資料卡</button><p>由 DM 確認施法及放置位置；召喚不會扣除材料。</p></div></details>';
}

function permission(s){return s.ruleset==="2024"&&s.cls?.n==="邪術師"&&typeof validInvocationsSet2024==="function"&&validInvocationsSet2024().has("鎖鏈之契");}
function auFamiliarFeat(s,id){return typeof S!=="undefined"&&s===S&&s.ruleset==="2024"&&typeof expansionOwnedFeats==="function"&&expansionOwnedFeats().some(x=>x.feat.id==="au-2026/"+id);}
function auFamiliarFriend(s){return auFamiliarFeat(s,"familiar-friend");}
function auFamiliarMax(s,stored,x){return auFamiliarFriend(s)&&stored?.auCastLevel&&Number.isFinite(x?.hp)?x.hp+2*stored.auCastLevel:null;}
function hasInvestment(s){return permission(s)&&validInvocationsSet2024().has("鎖鏈大師之資");}
const auPicker=(id,opts,selected)=>'<select id="'+id+'"><option value="">— 選擇傷害抗性 —</option>'+opts.map(o=>'<option value="'+escape(o)+'"'+(o===selected?" selected":"")+'>'+escape(o)+'</option>').join("")+'</select>';
const detail=(label,value)=>'<div class="wf-item"><small>'+escape(label)+'</small><strong>'+escape(value)+'</strong></div>';
function selectedStats(s){
 if(s?.ruleset!=="2024")return "";
 const chain=permission(s),investment=hasInvestment(s),stored=normalize(s.familiar),x=stored&&byId(stored.creatureId);
 if(!x||!isStoredEligible(x,s,stored))return "";
 const z=zh(x),speed=Object.entries(x.speed||{}).map(([k,v])=>(typeof PR_SPEED!=="undefined"?PR_SPEED[k]:k||k)+" "+v+" 呎").join("、");
 let out="";
 const hpMax=auFamiliarMax(s,stored,x);
 out+='<div class="wf-stats">'+detail("護甲等級",z.acZh||x.ac)+detail("生命值",hpMax===null?(z.hpZh||x.hpSpecial||x.hp||"—"):stored.auHp+" / "+hpMax+"（魔寵之友）")+detail("速度",speed||"—")+detail("感官",z.sensesZh||x.senses||"—")+detail("生物類型",stored.spirit==="undead"?UNDEAD_LABEL:stored.wildCompanion?"妖精":TYPES[stored.spirit])+detail("被動察覺",x.passive??"—")+detail("挑戰等級",x.cr)+detail("生物來源",x.source)+'</div>';
 out+='<div class="wf-attributes">'+Object.entries(STAT).map(([k,v])=>detail(v,(x[k]??"—")+(x[k]!=null?"（"+(Math.floor((x[k]-10)/2)>=0?"+":"")+Math.floor((x[k]-10)/2)+"）":""))).join("")+'</div>';
 if(auFamiliarFriend(s)&&stored.auCastLevel){
  if(auFamiliarFeat(s,"elemental-familiar")&&AU_ELEMENT.includes(stored.auElement)){
   const cast=Object.values(s.originFeatChoices||{}).find(o=>o?.feat==="魔寵之友")?.picks?.[0],key={智力:"int",感知:"wis",魅力:"cha"}[cast],score=key?finalScore(key):null,dc=score==null?"待核":8+pb()+Math.floor((score-10)/2);
   out+='<div class="wf-rule"><b>元素魔寵（AU）</b><p>抗性：'+escape(stored.auElement)+'。附贈動作＋魔寵反應（120呎內）；5呎光環敏捷豁免 DC '+escape(dc)+'，失敗2d4 '+escape(stored.auElement)+'，中型或更小倒地；目標及傷害手動判定。</p></div>';
  }
  if(auFamiliarFeat(s,"otherworldly-familiar")&&AU_OTHER.includes(stored.auOther))out+='<div class="wf-rule"><b>異界魔寵（AU）</b><p>抗性：'+escape(stored.auOther)+'。可穿越生物及物體如困難地形；回合末不得留在物體內。</p></div>';
  if(auFamiliarFeat(s,"soothing-familiar"))out+='<div class="wf-rule"><b>療癒魔寵（AU）</b><p>120呎內在場魔寵，周圍5呎盟友的治療骰1或2視為3。由玩家確認距離與結算。</p></div>';
  if(auFamiliarFeat(s,"warlike-familiar"))out+='<div class="wf-rule"><b>戰爭魔寵（AU）</b><p>魔寵5呎內的生物被攻擊檢定命中時，魔寵可消耗反應讓目標對該次攻擊的AC增加主人熟練加值 +'+escape(pb())+'，可能使攻擊落空；反應與命中結果手動結算。戰鬥魔寵法術若召出專屬形態，須查其原始資料卡，不套用普通魔寵數值。</p></div>';
 }
 out+=necroPermission(s)&&!stored.wildCompanion?'<p class="wf-note">死靈系魔寵：沿用形態的原始數值與特性；當你採取攻擊動作時可放棄一次攻擊，令魔寵消耗反應攻擊。實際施法、材料及攻擊結果按規則裁定。</p>':stored.wildCompanion?'<p class="wf-note">荒野夥伴：沿用所選野獸的數值與特性；實際生物類型為妖精而非野獸，不能攻擊，完成長休消失。</p>':'<p class="wf-note">使用原始生物數據，但須套用《尋獲魔寵》及「鎖鏈之契」限制。靈體類型依施法選擇。</p>';
 if(necroPermission(s)&&stored.spirit==="undead"&&frSubclass("法師","死靈系",6)){
  const score=typeof finalScore==="function"?finalScore("int"):NaN;
  const extra=Number.isFinite(score)?Math.max(1,Math.floor((score-10)/2)):null;
  out+='<p class="wf-note">不死僕從：持握自己的法術書，且受你控制的魔寵在 60 呎內以攻擊檢定命中時，額外造成 '+(extra===null?'智力調整值（至少1）':extra)+' 點黯蝕傷害。尋獲魔寵是咒法學派，不增加魔寵生命值。距離、命中與傷害由玩家／DM 確認。</p>';
 }
 const sections=[["特性",z.traitsZh],[stored.wildCompanion?"原生動作（不可攻擊；僅供參考）":"動作（需符合魔寵攻擊例外）",z.actionsZh],["附贈動作",z.bonusZh],["反應",z.reactionsZh]];
 out+=sections.map(([title,rows])=>Array.isArray(rows)&&rows.length?'<details class="wf-rule"><summary>'+title+'</summary>'+rows.map(r=>'<div><b>'+escape(r.h||"")+'</b><p>'+escape(r.t||"")+'</p></div>').join("")+'</details>':"").join("");
 out+='<div class="wf-ruletext"><b>魔寵行動與指令速查</b><p>普通魔寵不能攻擊（特殊例外見上方）；戰鬥中自行擲先攻、在自己的回合行動。可依情況使用協助等非攻擊行動。</p><p>100 呎內可心靈溝通。主人使用附贈動作共享感官，持續到主人下回合開始。傳遞接觸法術須在 100 呎內，魔寵消耗反應。</p>';
 if(chain)out+='<p><b>鎖鏈之契（正式規則）：</b></p><p>'+escape(invocationRule("鎖鏈之契"))+'</p>';
 if(investment)out+='<p><b>鎖鏈大師之資（正式規則）：</b></p><p>'+escape(invocationRule("鎖鏈大師之資"))+'</p>';
 out+='<p>生命值降至 0 會消失，須重新施法；暫時遣返後可用魔法動作召回到 30 呎內。重新施法改變形態，不會得到第二隻魔寵。</p></div>';
 return out;
}
function render(s){
 const wild=wildCompanionEligible(s),necro=necroPermission(s);
 if(s.ruleset!=="2024"||(!s.familiar&&s.cls?.n!=="邪術師"&&!auFamiliarFriend(s)&&!wild&&!necro))return "";
 const chain=permission(s),stored=normalize(s.familiar),x=stored&&byId(stored.creatureId);
 const active=!!(x&&isStoredEligible(x,s,stored));
 const q=String(window.__wfQuery||"").toLowerCase();
 const opts=candidates(chain,necro).filter(c=>!q||(window.SearchMatch5R?SearchMatch5R.matches([c.name,zh(c).nameZh||""],window.__wfQuery||""):(c.name+" "+(zh(c).nameZh||"")).toLowerCase().includes(q)));
 let out='<section class="fs-sec wf-panel" id="warlockFamiliar" aria-label="魔寵"><div class="st">魔寵 · Find Familiar</div>';
 if(wild){out+=wildCompanionReference(s);if(!stored&&!auFamiliarFriend(s))return out+"</section>";}
 if(s.cls?.n==="邪術師"&&!chain)out+='<p class="wf-note">尚未選擇「鎖鏈之契」。一般魔寵仍須具備《尋獲魔寵》法術的施放資格；鎖鏈專屬形態尚未開放。</p>';
 else if(s.cls?.n!=="邪術師"&&!wild)out+='<p class="wf-note">此區為角色已導入的一般魔寵速查。需透過角色實際已取得的《尋獲魔寵》法術或其他規則合法使用；加入資料卡不代表學會法術。</p>';
 if(necro)out+='<p class="wf-note">死靈系（AU）：可選一般野獸形態並指定生物類型為不死生物，也可選骷髏或殭屍形態。請先依尋獲魔寵完成施法，不會自動扣除法術位或材料。</p>';
 if(stored&&!active)out+='<p class="wf-warn">先前儲存的特殊形態目前不符合角色的特性資格，已暫停顯示其可用能力；原紀錄仍保留。</p>';
 if(!stored?.wildCompanion){
 out+='<div class="wf-tools"><label>快速搜尋生物<input id="wfSearch" type="search" value="'+escape(window.__wfQuery||"")+'" placeholder="搜尋中文或英文生物名稱"></label></div>';
 out+='<div class="wf-choices" role="group" aria-label="選擇魔寵形態">'+opts.slice(0,30).map(c=>'<button type="button" class="wf-choice" data-wf-choose="'+escape(c.id)+'" aria-pressed="'+(x?.id===c.id)+'">'+escape(zh(c).nameZh||c.name)+' <small>'+escape(c.name)+'</small>'+(necro&&necroForm(c)?'<em>死靈系</em>':SPECIAL.has(c.name)?'<em>鎖鏈限定</em>':'')+'</button>').join("")+'</div>';
 if(opts.length>30)out+='<p class="wf-note">目前顯示前 30 筆，請輸入名稱縮小結果。</p>';
 }else out+='<p class="wf-note">要更換荒野夥伴形態，請依特性重新施放。</p>';
 if(active){
 const z=zh(x);
 out+='<div class="wf-selected"><h4>'+escape(z.nameZh||x.name)+' <small>'+escape(x.name)+'</small></h4>';
 if(!stored.wildCompanion&&!stored.necroFamiliar)out+='<div class="wf-edit"><label>靈體選擇偏好<div class="wf-picks">'+Object.entries(necro&&eligible(x,false)?{...TYPES,undead:UNDEAD_LABEL}:TYPES).map(([k,v])=>'<button type="button" data-wf-spirit="'+k+'" aria-pressed="'+(stored.spirit===k)+'">'+v+'</button>').join("")+'</div></label></div>';
 out+=selectedStats(s);
 if(auFamiliarFriend(s)&&Number.isFinite(x.hp)){const hpMax=auFamiliarMax(s,stored,x);out+='<div class="wf-edit"><b>魔寵之友（AU）</b><small>先扣免費次數或法術位；實際施法完成後按下更新魔寵生命。升級不會自動重施。</small>'+ (auFamiliarFeat(s,"elemental-familiar")?'<label>本次召喚的元素抗性'+auPicker("wfAuElement",AU_ELEMENT,stored.auElement)+'</label>':"")+(auFamiliarFeat(s,"otherworldly-familiar")?'<label>本次召喚的異界抗性'+auPicker("wfAuOther",AU_OTHER,stored.auOther)+'</label>':"")+'<button type="button" data-wf-au-cast="1">完成尋獲魔寵施法 · 更新生命值</button>'+(hpMax===null?"":'<label>目前生命（上限 '+hpMax+'）<input data-wf-au-hp="1" type="number" min="0" max="'+hpMax+'" value="'+stored.auHp+'"></label>')+'</div>';}
 out+='<div class="wf-edit"><label>紀錄狀態（非自動戰鬥結算）<div class="wf-picks">'+[["present","在場"],["dismissed","暫時遣返"],["gone","已消失"]].map(([k,v])=>'<button type="button" data-wf-status="'+k+'" aria-pressed="'+(stored.status===k)+'">'+v+'</button>').join("")+'</div></label><label>備註<textarea data-wf-edit="notes" rows="2" maxlength="400">'+escape(stored.notes)+'</textarea></label></div>';
 out+='<button type="button" class="wf-remove" data-wf-remove="1">移除魔寵紀錄</button></div>';
 }
 out+='</section>';return out;
}
function onClick(e){
 const root=e.target.closest("#warlockFamiliar");if(!root||typeof S==="undefined")return;
 const btn=e.target.closest("button");if(!btn)return;
 if(btn.dataset.wfChoose){
  if(S.familiar?.wildCompanion||S.familiar?.battle)return;
  const x=byId(btn.dataset.wfChoose);if(!canChoose(x,S))return;
  const necro=necroPermission(S)&&necroForm(x);
  if(necro&&!confirm("確認已依尋獲魔寵合法完成施法？此處只登記魔寵，不會自動扣除材料或法術位。"))return;
  const prior=S.familiar,priorHp=S.play?.creatureHp?JSON.parse(JSON.stringify(S.play.creatureHp)):null;
  S.familiar={creatureId:x.id,spirit:necro?"undead":(TYPES[prior?.spirit]?prior.spirit:"fey"),notes:prior?.notes||"",status:"present",...(necro?{necroFamiliar:true}:{})};
  if(necro){if(S.play?.creatureHp){if(prior?.creatureId)delete S.play.creatureHp["familiar|"+prior.creatureId];delete S.play.creatureHp["familiar|"+x.id];}if(typeof saveCurrent==="function"&&!saveCurrent(true)){S.familiar=prior;if(priorHp)S.play.creatureHp=priorHp;return;}}
  window.__wfQuery="";renderFinal();if(!necro)autoSave();return;
 }
 if(btn.dataset.wfAuCast){const stored=normalize(S.familiar),x=stored&&byId(stored.creatureId);if(!auFamiliarFriend(S)||!x||!Number.isFinite(x.hp)||!isStoredEligible(x,S,stored))return;const element=document.getElementById("wfAuElement"),other=document.getElementById("wfAuOther");if(element&&!AU_ELEMENT.includes(element.value)||other&&!AU_OTHER.includes(other.value)){if(typeof toast==="function")toast("先完成本次召喚的傷害抗性選擇");return;}S.familiar={...stored,auCastLevel:S.level,auHp:x.hp+2*S.level,status:"present"};if(element)S.familiar.auElement=element.value;else delete S.familiar.auElement;if(other)S.familiar.auOther=other.value;else delete S.familiar.auOther;renderFinal();autoSave();return;}
 if(btn.dataset.wfSpirit){
  const stored=normalize(S.familiar),x=stored&&byId(stored.creatureId),next=btn.dataset.wfSpirit;
  if(!stored||stored.wildCompanion||stored.necroFamiliar||!isStoredEligible(x,S,stored)||next===stored.spirit)return;
  if(next==="undead"?!(necroPermission(S)&&eligible(x,false)):!TYPES[next])return;
  if(next==="undead"||stored.spirit==="undead"){
   if(!confirm("確認已依尋獲魔寵合法完成施法並變更生物類型？此處只登記選擇，不會自動扣除法術位或材料。"))return;
   const prior=S.familiar;
   S.familiar={...prior,spirit:next};
   if(typeof saveCurrent==="function"&&!saveCurrent(true)){S.familiar=prior;return;}
   renderFinal();return;
  }
  S.familiar.spirit=next;renderFinal();autoSave();return;
 }
 if(btn.dataset.wfStatus){if(!S.familiar)return;S.familiar.status=btn.dataset.wfStatus;renderFinal();autoSave();return;}
 if(btn.dataset.wfRemove){if(!confirm("移除目前角色的魔寵紀錄？"))return;S.familiar=null;renderFinal();autoSave();}
}
function onInput(e){
 if(!e.target.closest("#warlockFamiliar")||typeof S==="undefined")return;
 if(e.target.id==="wfSearch"){window.__wfQuery=e.target.value;const pos=e.target.selectionStart;renderFinal();let input=document.getElementById("wfSearch");if(input){input.focus();input.setSelectionRange(pos,pos)}return;}
 const key=e.target.dataset.wfEdit;if(!key||!S.familiar)return;
 if(key==="notes"){S.familiar.notes=e.target.value.slice(0,400);autoSave();}
}
document.addEventListener("click",onClick);
document.addEventListener("input",onInput);
document.addEventListener("change",e=>{if(!e.target.matches("#warlockFamiliar [data-wf-au-hp]")||typeof S==="undefined")return;const st=normalize(S.familiar),x=st&&byId(st.creatureId),max=auFamiliarMax(S,st,x);if(max===null||!st)return;const hp=Number(e.target.value);if(!Number.isInteger(hp)||hp<0||hp>max){e.target.value=st.auHp;return;}S.familiar={...st,auHp:hp,...(hp===0?{status:"gone"}:{})};renderFinal();autoSave();});
const css=document.createElement("style");
css.textContent=`.wf-panel{line-height:1.75}.wf-note{font-size:14px;line-height:1.7}.wf-warn{color:#8f2e22;border:1px solid #b45c40;padding:8px}.wf-tools input,.wf-edit textarea{width:100%;min-width:0;box-sizing:border-box;font:inherit;padding:9px;border:1px solid #a58d63;background:#fffdf8;color:#32291e}.wf-tools label,.wf-edit label{display:block;min-width:0;flex:1}.wf-choices,.wf-picks{display:flex;flex-wrap:wrap;gap:7px;margin:9px 0}.wf-choice,.wf-picks button,.wf-remove{font:inherit;font-size:14px;min-height:44px;cursor:pointer;background:#fffdf8;border:1px solid #a58d63;color:#43352b;padding:8px 12px;border-radius:6px;white-space:normal;text-align:left}.wf-choice small{display:block}.wf-choice em{display:block;font-size:12px;color:#9b3c2d}.wf-choice[aria-pressed=true],.wf-picks button[aria-pressed=true]{background:#873a33;color:white}.wf-choice[aria-pressed=true] em{color:white}.wf-selected{margin-top:15px;border-top:1px solid #c5a87c;padding-top:10px}.wf-selected h4{font-size:18px;margin:8px 0}.wf-selected h4 small{font-size:13px;font-weight:400}.wf-edit{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}.wf-stats,.wf-attributes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:10px 0}.wf-item{border:1px solid #d6c5ab;border-radius:5px;padding:7px;min-width:0;overflow-wrap:anywhere}.wf-item small{display:block;color:#6b5544;font-size:12px}.wf-item strong{font-size:15px}.wf-rule{margin:8px 0;border:1px solid #d6c5ab;padding:8px}.wf-rule summary{cursor:pointer;font-weight:700}.wf-rule p,.wf-ruletext p{font-size:15px;line-height:1.8;margin:5px 0 10px}.wf-ruletext{border:1px solid #d6c5ab;padding:10px}.wf-remove{margin-top:8px}@media(max-width:420px){.wf-stats,.wf-attributes{grid-template-columns:repeat(2,minmax(0,1fr))}.wf-choices{max-height:280px;overflow-y:auto}.wf-edit{display:block}}`;
document.head.appendChild(css);
window.WarlockFamiliar={render,selectedStats,normalize,eligible,permission,candidates,isStoredEligible,hasInvestment,wildCompanionEligible,wildCompanionCosts,castWildCompanion,clearWildCompanionOnLongRest,wildCompanionReference,wildCompanionPlayHTML};
})();
