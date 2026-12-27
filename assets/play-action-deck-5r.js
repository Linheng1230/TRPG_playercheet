/* Character-owned combat spell projection: no new rules DB, no state mutation. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.PlayActionDeck5R=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const ORDER=["action","bonus","reaction","other"];
  const LABELS={action:"主要動作／魔法動作",bonus:"附贈動作",reaction:"反應",other:"其他／較長時間／觸發"};
  function classify(time){
    const t=String(time||"").trim().replace(/\s+/g," ");
    if(!t||t==="—"||t==="-")return "other";
    // Classify only the casting-time prefix, never words in the trigger.
    if(/^(?:1\s*|一個?\s*)?(?:反應|reaction)(?:$|[\s（(；,／])/i.test(t))return "reaction";
    if(/^(?:1\s*|一個?\s*)?(?:附贈動作|bonus\s*action)(?:$|[\s（(；,／])/i.test(t))return "bonus";
    if(/^(?:1\s*|一個?\s*)?(?:魔法動作|動作|action)(?:$|[\s（(；,／])/i.test(t))return "action";
    return "other";
  }
  function group(rows){
    const out={action:[],bonus:[],reaction:[],other:[]};
    const seen=new Set();
    for(const row of rows||[]){
      if(!row||!row.n)continue;
      const key=String(row.id||row.n).trim().toLowerCase();
      if(seen.has(key))continue;
      seen.add(key);
      const slot=classify(row.time),base={...row,castMode:row.ritualOnly?"ritual":"normal"};
      const mixed=slot==="action"&&/／\s*8\s*小時/.test(String(row.time||""));
      if(mixed)base.castModeLabel="魔法動作 · 植物蔓生";
      if(row.ritualOnly)base.castModeLabel="儀式 · 不耗法術位";
      if(slot==="other"&&!row.ritualOnly&&row.ritualEligible)base.castModeLabel="通常施法；若選儀式則另加 10 分鐘、不耗法術位";
      out[slot].push(base);
      if(mixed)out.other.push({...row,id:(row.id||row.n)+":long",castMode:"long",castModeLabel:"8 小時 · 豐收",rollOptions:[]});
      if(slot!=="other"&&row.ritualEligible&&!row.ritualOnly)out.other.push({...row,id:(row.id||row.n)+":ritual",castMode:"ritual",castModeLabel:"儀式 · 原施法時間另加 10 分鐘，不耗法術位",ritualOnly:true,freeResource:false,slotAvailable:false,slotReady:false,rollOptions:[]});

    }
    for(const k of ORDER)out[k].sort((a,b)=>(Number(a.lv)||0)-(Number(b.lv)||0)||String(a.n).localeCompare(String(b.n),"zh-Hant"));
    return out;
  }
  function weaponGroups(rows,{edition="2024",twoWeaponStyle=false,shield=false,dualWielder=false,crossbowExpert=false}={}){
 const action=[],bonus=[];
 const light=r=>r.light===true;
 for(const [i,r] of (rows||[]).entries()){
  if(!r?.name)continue;
  action.push({...r,id:"weapon:"+i,mode:"attack",damageBonus:(r.ability||0)+(r.fixedDamageBonus||0)});
  const otherLight=(rows||[]).some((x,j)=>j!==i&&light(x)&&(edition!=="2014"||!x.ranged));
  const modExtra=twoWeaponStyle?r.ability:Math.min(0,r.ability||0);
  const damageWith=mod=>{const n=mod+(r.fixedDamageBonus||0);return r.die+(n>0?"+"+n:n<0?String(n):"")+" "+r.damageType;};
  const extraDmg=damageWith(modExtra),crossbowLight=edition==="2024"&&crossbowExpert&&r.crossbow===true&&light(r);
  if(edition==="2024"&&dualWielder&&!r.ranged&&!r.twoHanded&&otherLight){
   bonus.push({...r,id:"weapon:"+i+":dual",damage:extraDmg,damageBonus:modExtra+(r.fixedDamageBonus||0),mode:"dual",note:[r.note,"必須保留附贈動作；不得與同回合另一個附贈動作攻擊並用",shield?"目前持盾，須符合實際持握與換武器時機":""].filter(Boolean).join(" · ")});
  }
  if(!light(r)||(edition==="2014"&&r.ranged)||!otherLight)continue;
  const extra={...r,id:"weapon:"+i+":extra",damage:crossbowLight?damageWith(r.ability||0):extraDmg,damageBonus:(crossbowLight?(r.ability||0):modExtra)+(r.fixedDamageBonus||0),mode:"light",note:[r.note,edition==="2014"&&shield?"目前持盾；須先解除盾牌並符合雙手各持武器的條件":"",edition==="2024"&&shield?"目前持盾；須符合實際持用與換武器時機":""] .filter(Boolean).join(" · ")};
  if(edition==="2024"&&r.nick)action.push({...extra,mode:"nick"});
  else bonus.push(extra);
 }
 return {action,bonus,reaction:[],other:[]};
}
  // One optional contextual judgement in the existing action deck. Rolls
  // use the original dock exactly once; no separate history or game state.
  function houseJudgeHTML(){
    return '<details class="ps-ad-card" data-house-judge><summary>房規判定｜AC／DC、自然20／1、夾擊</summary>'+
      '<div class="ps-ad-usage"><p>一般攻擊、能力檢定及豁免可輸入本次實際加值與 AC／DC。先由 DM 確認可以嘗試；死亡豁免、先攻、繳械對抗與特殊替換骰面另依規則。</p>'+
      '<form data-house-d20><p><label>判定類型 <select name="kind"><option value="melee">近戰攻擊</option><option value="attack">其他攻擊</option><option value="check">能力檢定</option><option value="save">豁免檢定</option></select></label></p>'+
      '<p><label>本次加值 <input name="modifier" type="number" step="1" min="-1000" max="1000" value="0" required></label> <label>AC／DC <input name="dc" type="number" step="1" min="0" max="1000" placeholder="例如 15" required></label></p>'+
      '<p><label>最終優劣勢 <select name="rollState"><option value="normal">正常（含優劣相消）</option><option value="advantage">優勢</option><option value="disadvantage">劣勢</option></select></label></p>'+
      '<p><label><input type="checkbox" name="flank"> 已符合夾擊且本次為近戰攻擊（+2，不與優勢同時生效）</label></p>'+
      '<p><label><input type="checkbox" name="legal" required> 已確認本次目標合法、可嘗試</label></p>'+
      '<button type="submit">擲骰並判定</button><p role="status" data-house-outcome aria-live="polite"></p></form></div></details>';
  }
  const collisionCue5R=t=>typeof globalThis.featureSemanticHTML5R==="function"?globalThis.featureSemanticHTML5R(t,false):String(t).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
  function houseCollisionHTML(){
    return '<details class="ps-ad-card" data-house-collision><summary>房規｜推擠碰撞</summary>'+
      '<div class="ps-ad-usage"><p data-house-collision-cues>'+collisionCue5R("被強制推離時若撞上硬牆或其他生物，停在障礙前最後一個空位。未走完的每 5 呎造成 1d6 鈍擊傷害，最多 3d6。硬牆：被推者直接受傷；生物：阻擋者敏捷豁免（原效果 DC；無 DC 時 13），失敗雙方共用一次傷害擲骰，成功皆不受傷。")+'</p>'+
      '<p data-house-collision-cues>'+collisionCue5R("每名生物每輪最多受一次碰撞傷害，由 DM 記錄；不觸發連鎖推擠、額外倒地或重擊，同段墜落不重複計傷。本工具不自動量地圖或修改 HP。")+'</p>'+
      '<form data-house-push-collision><p><label>未走完距離（呎） <input name="remaining" type="number" min="0" max="1000000" step="any" required></label></p>'+
      '<p><label>障礙 <select name="obstacle"><option value="wall">硬牆</option><option value="creature">另一名生物</option></select></label></p>'+
      '<p><label>原效果 DC <input name="dc" type="number" min="0" max="1000" step="1" placeholder="無則 13"></label> <label>阻擋者敏捷豁免 <select name="save"><option value="">未判定</option><option value="success">成功</option><option value="failure">失敗</option></select></label></p>'+
      '<p><label><input name="pushedUsed" type="checkbox"> 被推者本輪已受碰撞傷害</label><br><label><input name="blockerUsed" type="checkbox"> 阻擋者本輪已受碰撞傷害</label></p>'+
      '<p><label><input name="confirmed" type="checkbox" required> DM 已確認距離、障礙與本輪資格（非連鎖／墜落）</label></p>'+
      '<button type="submit">判定碰撞傷害</button><p role="status" data-house-collision-result aria-live="polite"></p></form></div></details>';
  }

  if(typeof window!=="undefined"&&typeof document!=="undefined"){
    const weaponRolls=new WeakMap();
    document.addEventListener("click",e=>{
      const b=e.target.closest?.("button[data-basic-weapon-roll],button[data-basic-weapon-verdict]");
      const card=b?.closest("[data-basic-weapon]");
      if(!card)return;
      const result=card.querySelector("[data-basic-weapon-result]"), choices=card.querySelector("[data-basic-weapon-choices]");
      const damageLabel=amount=>amount+" 點"+card.dataset.damageType+"傷害（基礎）";
      if(b.hasAttribute("data-basic-weapon-roll")){
        if(weaponRolls.has(card))return;
        const {name,modifier,damage}=card.dataset;
        const roll=window.CreatorDiceUI?.prepareWeapon(name,Number(modifier),damage);
        weaponRolls.delete(card);
        choices.hidden=true;
        if(!roll){result.textContent="無法擲骰，請用分開擲骰。";return;}
        if(roll.face===1){result.textContent="自然 1｜未命中";return;}
        if(roll.critical){result.textContent="自然 20｜重擊｜"+damageLabel(roll.confirmHit(true));return;}
        result.textContent="命中總值 "+roll.attack+"，請 DM 確認。";
        weaponRolls.set(card,roll);
        b.setAttribute("aria-disabled","true");
        choices.hidden=false;
        return;
      }
      const roll=weaponRolls.get(card);
      if(!roll)return;
      weaponRolls.delete(card);
      choices.hidden=true;
      const hit=b.dataset.basicWeaponVerdict==="hit", amount=roll.confirmHit(hit);
      result.textContent=!hit?"未命中":amount===null?"已切換角色，請重新擲骰。":"命中｜"+damageLabel(amount);
      const restart=card.querySelector("[data-basic-weapon-roll]");
      restart.removeAttribute("aria-disabled");
      restart.focus({preventScroll:true});
    });
    document.addEventListener("change",e=>{
      const form=e.target.closest?.("form[data-house-d20]");
      if(!form||e.target.name!=="kind")return;
      const flank=form.elements.namedItem("flank");
      flank.disabled=e.target.value!=="melee";
      if(flank.disabled)flank.checked=false;
    });
    document.addEventListener("submit",e=>{
      const form=e.target;
      if(!form.matches?.("form[data-house-push-collision]"))return;
      e.preventDefault();
      const combat=window.HouseRulesCombat5R,dice=window.CreatorDiceUI,house=window.HouseRulesP0;
      const output=form.querySelector("[data-house-collision-result]");
      if(!combat?.pushCollision||!dice||!house||!form.checkValidity())return;
      const f=form.elements, obstacle=f.namedItem("obstacle").value;
      const confirmed=f.namedItem("confirmed");
      if(!confirmed.checked)return;
      const rawDC=f.namedItem("dc").value,save=f.namedItem("save").value;
      confirmed.checked=false;
      try{
        const r=combat.pushCollision({ruleset:"2024",profile:house.PROFILE},{
          eligible:true,obstacle,remainingFeet:Number(f.namedItem("remaining").value),
          effectDC:rawDC===""?null:Number(rawDC),
          saveSucceeded:save===""?undefined:save==="success",
          pushedUsedThisRound:f.namedItem("pushedUsed").checked,
          blockerUsedThisRound:f.namedItem("blockerUsed").checked
        },{rollReceipt:expression=>dice.roll(expression,"房規推擠碰撞","damage")});
        const end="；被推者停在障礙前最後一個空位。";
        const resultText=r.status==="needs-save"?"先由阻擋者進行敏捷豁免 DC "+r.dc+"，再確認結果"+end:
          r.status==="saved"?"豁免成功，雙方無碰撞傷害"+end:
          r.status==="no-impact"?"剩餘不足 5 呎，無碰撞傷害"+end:
          r.status==="round-cap"?"符合碰撞的生物本輪已受過傷害，無須再擲"+end:
          r.status==="resolved"?"被推者 "+r.pushedDamage+" 點"+(obstacle==="creature"?"／阻擋者 "+r.blockerDamage+" 點":"")+"（同一擲骰，鈍擊傷害；依各自抗性／免疫處理）"+end:"未完成判定。";
        output.innerHTML=collisionCue5R(resultText);
      }catch(_){output.textContent="未完成判定，請確認距離與豁免結果。"}
    });

    document.addEventListener("submit",e=>{
      const form=e.target;
      if(!form.matches?.("form[data-house-d20]"))return;
      e.preventDefault();
      const combat=window.HouseRulesCombat5R,dice=window.CreatorDiceUI,house=window.HouseRulesP0;
      const output=form.querySelector("[data-house-outcome]");
      if(!combat||!dice||!house||!form.checkValidity())return;
      const fields=form.elements,kind=fields.namedItem("kind").value;
      const melee=kind==="melee",type=melee?"attack":kind;
      const base=Number(fields.namedItem("modifier").value),dc=Number(fields.namedItem("dc").value);
      const rollState=fields.namedItem("rollState").value,legal=fields.namedItem("legal").checked;
      if(!legal||!["attack","check","save"].includes(type)||!Number.isInteger(base)||!Number.isInteger(dc))return;
      const ctx={ruleset:"2024",profile:house.PROFILE};
      const flank=combat.flankBonus(ctx,{qualified:fields.namedItem("flank").checked,melee,rollState});
      const mod=base+flank,expression=(rollState==="advantage"?"2d20kh1":rollState==="disadvantage"?"2d20kl1":"1d20")+(mod>=0?"+":"")+mod;
      const label=(type==="attack"?"攻擊":type==="check"?"能力檢定":"豁免")+" 房規判定"+(flank?"（夾擊 +2）":"");
      const receipt=dice.roll(expression,label,"house-context");
      if(!receipt){output.textContent="擲骰未完成，未套用結果。";return}
      const result=combat.evaluateD20(ctx,{kind:type,face:receipt.total-mod,modifier:mod,dc,legal});
      const outcome=result.critical?"重擊命中":result.status==="success"?(type==="attack"?"命中":"成功"):(type==="attack"?"未命中":"失敗");
      output.textContent="自然 "+result.face+"｜總值 "+result.total+"｜"+(type==="attack"?"AC ":"DC ")+dc+"｜"+outcome+
        (flank?"（夾擊 +2）":"")+(result.minorDmConsequence?"；DM 可裁定輕微情境後果。":"");
    });
  }
function render(rows,{escape=String,weapons=[],edition="2024",twoWeaponStyle=false,attackCount=null,shield=false,unarmed=null,dualWielder=false,crossbowExpert=false,houseProfile=null,extraMainHTML=""}={}){
    const dice=typeof window!=="undefined"?window.CreatorDiceUI:null;
    const houseContext={ruleset:edition,profile:houseProfile};
    const houseActive=typeof window!=="undefined"&&window.HouseRulesP0?.enabled(edition,houseProfile)===true;
    const combat=houseActive?window.HouseRulesCombat5R:null;
    const rollHit=r=>dice?dice.d20(r.attackBonus,r.name||"\u5f92\u624b\u6253\u64ca",r.attack):escape(r.attack);
    const rollDamage=r=>{
      if(!dice||typeof r.die!=="string"||!/^\d+d\d+$/.test(r.die)||!Number.isInteger(r.damageBonus))return escape(r.damage);
      const add=r.damageBonus>0?"+"+r.damageBonus:r.damageBonus<0?String(r.damageBonus):"";
      const name=r.name+"\u50b7\u5bb3";
      const normal=dice.button(r.die+add,name,r.damage,"damage");
      if(houseActive){
        if(!combat)return normal+' · <small>房規重擊尚未載入</small>';
        const parts=r.die.match(/^(\d+)d(\d+)$/);
        try{
          const plan=combat.damagePlan(houseContext,{kind:"attack",critical:true,playerControlled:true,
            base:[{count:Number(parts[1]),faces:Number(parts[2])}],modifier:r.damageBonus});
          return normal+" · "+dice.button(plan.expression,name+" 房規重擊（基礎骰）","房規重擊（基礎骰）","damage")+
            '<small> · 確認重擊後使用；偷襲等額外傷害骰依來源另擲。</small>';
        }catch(_){return normal+' · <small>此武器重擊請依規則手動擲骰</small>'}
      }
      return normal+" \u00b7 "+dice.button(r.die.replace(/^(\d+)d/,(_,n)=>(Number(n)*2)+"d")+add,name+" \u91cd\u64ca","\u91cd\u64ca","damage");
    };
    const groups=group(rows),wg=weaponGroups(weapons,{edition,twoWeaponStyle,shield,dualWielder,crossbowExpert});
    const unarmedCard=unarmed?'<article class="ps-ad-card" data-ps-action-unarmed><div class="ps-ad-preview"><strong>徒手打擊</strong><small> · 攻擊動作</small><p>命中 '+rollHit(unarmed)+' · 每次命中 '+escape(unarmed.damage)+'</p><p>觸及 5 呎 · '+escape(unarmed.note)+'</p></div></article>':"";
    const simpleWeapon=r=>edition==="2024"&&!houseActive&&r.mode==="attack"&&r.fixedDamageBonus==null&&
      /^\d+d\d+$/.test(r.die)&&Number.isInteger(r.attackBonus)&&Number.isInteger(r.damageBonus)&&r.damageType&&dice?.simpleWeaponReady?.();
    const weaponButtons=r=>{
      const individual='<p>命中 '+rollHit(r)+' · 每次命中 '+rollDamage(r)+'</p>';
      if(!simpleWeapon(r))return individual;
      const add=r.damageBonus>0?"+"+r.damageBonus:r.damageBonus<0?String(r.damageBonus):"";
      return '<div data-basic-weapon data-name="'+escape(r.name)+'" data-modifier="'+r.attackBonus+'" data-damage="'+escape(r.die+add)+'" data-damage-type="'+escape(r.damageType)+'">'+
        '<button type="button" class="ps-primary" data-basic-weapon-roll>擲命中與傷害</button>'+
        '<p data-basic-weapon-result role="status"></p><div data-basic-weapon-choices hidden>'+
        '<button type="button" data-basic-weapon-verdict="hit">命中</button> <button type="button" data-basic-weapon-verdict="miss">未命中</button></div>'+
        '<details><summary>分開擲骰</summary>'+individual+'</details></div>';
    };
    const weapon=r=>'<article class="ps-ad-card" data-ps-action-weapon="'+escape(r.id)+'" data-ps-weapon-key="'+escape(r.name+":"+r.mode)+'"><div class="ps-ad-preview"><strong>'+escape(r.name)+'</strong><small> · '+(r.mode==="nick"?"迅捷（輕型額外攻擊）":r.mode==="light"?"輕型額外攻擊":r.mode==="dual"?"雙持客額外攻擊":"攻擊動作")+'</small>'+weaponButtons(r)+'<p>'+escape([r.properties,r.mastery?"精通："+r.mastery:"",r.range,r.mode==="attack"?r.vers:"",r.note].filter(Boolean).join(" · "))+'</p>'+(r.mode==="attack"?"":'<p>須先在自己回合以攻擊動作使用另一把輕型武器攻擊；各來源額外攻擊至多一次，符合持握條件時使用。'+(r.mode==="nick"?"使用攻擊動作內的額外攻擊，不再消耗附贈動作。":"")+'</p>')+'</div></article>';
    const spellRollButton=(r,x)=>{
      const normal=dice.button(x.expression,r.name+" "+x.label,x.label+" "+x.expression,x.kind==="d20"?"d20":"damage");
      if(!combat||x.attackDamage!==true||x.kind!=="damage")return normal;
      const m=String(x.expression).match(/^(\d+)d(\d+)([+-]\d+)?$/);
      if(!m)return normal;
      try{
        const plan=combat.damagePlan(houseContext,{kind:"attack",critical:true,playerControlled:true,base:[{count:Number(m[1]),faces:Number(m[2])}],modifier:Number(m[3]||0)});
        return normal+" "+dice.button(plan.expression,r.name+" "+x.label+" 房規重擊（基礎骰）",x.label+" 房規重擊 "+plan.expression,"damage");
      }catch(_){return normal}
    };
    const shell=(r,key)=>{
      const label=(Number(r.lv)||0)===0?"戲法":String(r.lv)+" 環";
      const badge=[label,r.time||"時間待核對",r.range||"",r.src||""].filter(Boolean).map(escape).join(" · ");
      // The existing .ss-entry already contains the canonical quick facts, including
      // school, effect, time, range, duration, components, flags and bilingual title.
      // Remove just its popup trigger: the whole card summary now owns the click.
      const preview=String(r.fullHtml||"").replace(/class="sref" data-sref="[^"]*"/g,'class="ps-ad-static-name"')
        ||'<div class="ps-ad-fallback"><strong>'+escape(r.name||r.n)+'</strong><small>'+badge+'</small></div>';
      // Use original play-status counters; never create a second spell-use state.
      const shortcuts=[];
      if(!r.specialCastDestination&&r.freeResource)shortcuts.push('<button type="button" data-ps-jump="psResources">前往免費施法次數</button>');
      if(!r.specialCastDestination&&r.slotAvailable)shortcuts.push('<button type="button" data-ps-jump="psSlots">前往法術位計數器</button>');
      const rollOptions=dice&&r.rollOptions?.length?'<div class="ps-ad-usage" data-spell-dice><p>\u4f9d\u898f\u5247\u64f2\u9ab0\uff0c\u4e0d\u81ea\u52d5\u5957\u7528\u689d\u4ef6\u3001\u6d88\u8017\u8cc7\u6e90\u6216\u589e\u6e1b HP\u3002</p>'+r.rollOptions.map(x=>spellRollButton(r,x)).join(" ")+(combat&&r.rollOptions.some(x=>x.attackDamage===true)?'<p>僅確認該次攻擊重擊後使用；多道射線／多個目標分別判定，額外骰與特殊法術效果另依原規則。</p>':"")+'</div>':"";
      const material=r.specialCastDestination?"":r.materialHtml||"";
      const special=r.specialCastDestination?'<div class="ps-ad-usage"><p>這個法術有專屬施法流程，從原控制完成資源及效果，請勿另扣法術位。</p><button type="button" data-ps-jump="'+escape(r.specialCastDestination)+'">前往專屬施法</button></div>':"";
      const routeNote=r.castModeLabel?'<p class="ps-ad-explain" data-ps-cast-route>'+escape(r.castModeLabel)+'</p>':"";
      const longNote=key==="other"?'<p class="ps-ad-explain">長時間施法：若施法時間至少 1 分鐘，施法期間每個回合都需魔法動作並維持專注；不是一次主要動作就完成。</p>':"";
      const casting=key!=="other"&&Array.isArray(r.castChoices)&&r.castChoices.length?'<div class="ps-ad-usage" data-ps-cast-controls><p>確認後一起記錄'+(key==="action"?"魔法動作（主要動作）":LABELS[key])+'、施法來源及材料；不另扣原計數器。專注、目標與效果仍依規則確認。</p><label>施法來源 <select data-ps-cast-source><option value="">選擇</option>'+r.castChoices.map(x=>'<option value="'+escape(x.id)+'">'+escape(x.label)+'</option>').join("")+'</select></label>'+(r.quickened?'<p>確認本回合尚未施放任何1環以上法術（包含尚未登記或免費施放）。</p>':"")+(r.quickenedFreeEligible?'<label><input type="checkbox" data-ps-quickened-free> DM 確認奧術神化：天生魔源正在生效，且本回合尚未使用任何超魔；本次免費。</label>':"")+(key==="reaction"?'<label>目前是哪個回合 <select data-ps-cast-turn><option value="">選擇</option><option value="own">我的回合</option><option value="other">其他生物的回合</option></select></label>':"")+'<label><input type="checkbox" data-ps-cast-confirm> 確認施法與觸發條件、材料及持用合法；若耗法術位，本次所在回合尚未耗其他法術位。</label><button type="button" data-ps-cast-record '+(r.castUsed?"disabled":"")+'>'+(r.castUsed?"此動作已使用":"確認施法並記錄")+'</button></div>':"";
      const usage=shortcuts.length?'<div class="ps-ad-usage"><p>'+(casting?"手動補登：僅在未使用上方整合施法時操作，避免重複扣除。":"施放後在原有計數器記錄消耗，這裡不另存使用次數。")+'</p>'+shortcuts.join("")+'</div>':"";
      // Metadata appears once in the closed summary; opening reveals only the
      // existing canonical full rule and links back to the original resource counters.
      const rule=r.ruleHtml||'<p class="ps-ad-empty-rule">本法術尚無完整正文，請至法術圖鑑查看。</p>';
      return '<details class="ps-ad-card" data-ps-action-spell="'+escape(r.id||r.n)+'" data-ps-cast-mode="'+escape(r.castMode||"normal")+'" data-ps-spell-level="'+escape(Number(r.lv)||0)+'" data-ps-spell-con="'+(r.con?"1":"0")+'" data-ps-spell-rit="'+(r.rit?"1":"0")+'" data-ps-spell-slot-ready="'+(r.slotReady?"1":"0")+'"><summary><div class="ps-ad-preview">'+preview+routeNote+'</div><span class="ps-ad-cue"><span class="ps-ad-open-text">展開規則全文</span><span class="ps-ad-close-text">收起規則全文</span></span></summary><div class="ps-ad-full"><div class="ps-ad-rule">'+rule+'</div>'+longNote+special+casting+rollOptions+(casting?material.replace('確認施放並處理材料','僅手動補登材料'):material)+usage+'</div></details>';
    };
    const quickGuide=wg.action.some(simpleWeapon)
      ?"先報命中總值，DM 確認後再報基礎傷害。"
      :"依目前角色配置的武器、法術與特性整理；點開查看完整規則。只有確認使用時才記錄資源；專屬特性連到原控制。";
    return '<section id="psActions" class="ps-section ps-action-deck ps-jump-target" aria-label="武器、行動與反應速查">'+
       '<h3>行動／附贈動作／反應</h3>'+
       '<p class="ps-ad-explain">'+quickGuide+'</p>'+(attackCount?'<p class="ps-ad-explain">通常攻擊動作可攻擊 '+escape(attackCount)+' 次（不計條件式額外攻擊）。</p>':'')+(dualWielder?'<p class="ps-ad-explain">雙持客：獨立於輕型詞條的附贈動作選項；仍須遵守每回合僅一個附贈動作，迅捷可保留該附贈動作。</p>':"")+(wg.bonus.length||wg.action.some(r=>r.mode==="nick")?'<p class="ps-ad-explain">輕型額外攻擊的卡片是互斥選項；同一回合只能取得一次此額外攻擊，迅捷不另外再給一次輕型附贈動作攻擊。</p>':'')+
       (combat&&dice?houseJudgeHTML()+(combat.pushCollision?houseCollisionHTML():""):"")+
       ORDER.map(key=>'<details class="ps-ad-group" data-ps-action-group="'+key+'"'+(key==="other"?"":" open")+'><summary class="ps-ad-group-title"><strong>'+LABELS[key]+'</strong><span>（'+(groups[key].length+wg[key].length+(key==="action"&&unarmed?1:0)+(key==="action"&&extraMainHTML?1:0))+'）</span></summary>'+
          (groups[key].length||wg[key].length||(key==="action"&&(unarmed||extraMainHTML))?'<div class="ps-ad-list">'+wg[key].map(weapon).join("")+(key==="action"?unarmedCard:"")+groups[key].map(r=>shell(r,key)).join("")+(key==="action"?extraMainHTML:"")+'</div>':'<p class="ps-ad-empty">目前沒有此類武器攻擊或法術</p>')+'</details>').join("")+
       '</section>';
  }
  return Object.freeze({ORDER,LABELS,classify,group,weaponGroups,render});
});
