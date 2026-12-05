/* Character-owned combat spell projection: no new rules DB, no state mutation. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.PlayActionDeck5R=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const ORDER=["action","bonus","reaction","other"];
  const LABELS={action:"主要動作／魔法動作",bonus:"附贈動作",reaction:"反應",other:"較長／特殊施法時間"};
  function classify(time){
    const t=String(time||"").trim().replace(/\s+/g," ");
    if(!t||t==="—"||t==="-")return "other";
    if(/(?:^|\b)reaction\b|反應/i.test(t))return "reaction";
    if(/bonus\s*action|附贈動作/i.test(t))return "bonus";
    if(/^(?:1\s*|一個?\s*)?(?:魔法)?動作(?:$|[\s（(；,])|^(?:1\s*)?action(?:$|[\s(])/i.test(t))return "action";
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
      const slot=classify(row.time);
      out[slot].push(row);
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
function render(rows,{escape=String,weapons=[],edition="2024",twoWeaponStyle=false,attackCount=null,shield=false,unarmed=null,dualWielder=false,crossbowExpert=false,houseProfile=null}={}){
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
    const weapon=r=>'<article class="ps-ad-card" data-ps-action-weapon="'+escape(r.id)+'"><div class="ps-ad-preview"><strong>'+escape(r.name)+'</strong><small> · '+(r.mode==="nick"?"迅捷（輕型額外攻擊）":r.mode==="light"?"輕型額外攻擊":r.mode==="dual"?"雙持客額外攻擊":"攻擊動作")+'</small><p>命中 '+rollHit(r)+' · 每次命中 '+rollDamage(r)+'</p><p>'+escape([r.properties,r.mastery?"精通："+r.mastery:"",r.range,r.mode==="attack"?r.vers:"",r.note].filter(Boolean).join(" · "))+'</p>'+(r.mode==="attack"?"":'<p>須先在自己回合以攻擊動作使用另一把輕型武器攻擊；各來源額外攻擊至多一次，符合持握條件時使用。'+(r.mode==="nick"?"使用攻擊動作內的額外攻擊，不再消耗附贈動作。":"")+'</p>')+'</div></article>';
    const shell=(r)=>{
      const label=(Number(r.lv)||0)===0?"戲法":String(r.lv)+" 環";
      const badge=[label,r.time||"時間待核對",r.range||"",r.src||""].filter(Boolean).map(escape).join(" · ");
      // The existing .ss-entry already contains the canonical quick facts, including
      // school, effect, time, range, duration, components, flags and bilingual title.
      // Remove just its popup trigger: the whole card summary now owns the click.
      const preview=String(r.fullHtml||"").replace(/class="sref" data-sref="[^"]*"/g,'class="ps-ad-static-name"')
        ||'<div class="ps-ad-fallback"><strong>'+escape(r.name||r.n)+'</strong><small>'+badge+'</small></div>';
      // Use original play-status counters; never create a second spell-use state.
      const shortcuts=[];
      if(r.freeResource)shortcuts.push('<button type="button" data-ps-jump="psResources">前往免費施法次數</button>');
      if(r.slotAvailable)shortcuts.push('<button type="button" data-ps-jump="psSlots">前往法術位計數器</button>');
      const rollOptions=dice&&r.rollOptions?.length?'<div class="ps-ad-usage" data-spell-dice><p>\u4f9d\u898f\u5247\u64f2\u9ab0\uff0c\u4e0d\u81ea\u52d5\u5957\u7528\u689d\u4ef6\u3001\u6d88\u8017\u8cc7\u6e90\u6216\u589e\u6e1b HP\u3002</p>'+r.rollOptions.map(x=>dice.button(x.expression,r.name+" "+x.label,x.label+" "+x.expression,x.kind==="d20"?"d20":"damage")).join(" ")+'</div>':"";
      const usage=shortcuts.length?'<div class="ps-ad-usage"><p>施放後在原有計數器記錄消耗，這裡不另存使用次數。</p>'+shortcuts.join("")+'</div>':"";
      // Metadata appears once in the closed summary; opening reveals only the
      // existing canonical full rule and links back to the original resource counters.
      const rule=r.ruleHtml||'<p class="ps-ad-empty-rule">本法術尚無完整正文，請至法術圖鑑查看。</p>';
      return '<details class="ps-ad-card" data-ps-action-spell="'+escape(r.id||r.n)+'"><summary><div class="ps-ad-preview">'+preview+'</div><span class="ps-ad-cue"><span class="ps-ad-open-text">展開規則全文</span><span class="ps-ad-close-text">收起規則全文</span></span></summary><div class="ps-ad-full"><div class="ps-ad-rule">'+rule+'</div>'+rollOptions+usage+'</div></details>';
    };
    return '<section id="psActions" class="ps-section ps-action-deck ps-jump-target" aria-label="武器、行動與反應速查">'+
       '<h3>行動／附贈動作／反應</h3>'+
       '<p class="ps-ad-explain">依目前角色配置的武器及已準備、習得或特性授予的法術整理；點開查看完整規則。僅供速查，不會自動消耗資源。</p>'+(attackCount?'<p class="ps-ad-explain">通常攻擊動作可攻擊 '+escape(attackCount)+' 次（不計條件式額外攻擊）。</p>':'')+(dualWielder?'<p class="ps-ad-explain">雙持客：獨立於輕型詞條的附贈動作選項；仍須遵守每回合僅一個附贈動作，迅捷可保留該附贈動作。</p>':"")+(wg.bonus.length||wg.action.some(r=>r.mode==="nick")?'<p class="ps-ad-explain">輕型額外攻擊的卡片是互斥選項；同一回合只能取得一次此額外攻擊，迅捷不另外再給一次輕型附贈動作攻擊。</p>':'')+
       ORDER.map(key=>'<details class="ps-ad-group" data-ps-action-group="'+key+'"'+(key==="other"?"":" open")+'><summary class="ps-ad-group-title"><strong>'+LABELS[key]+'</strong><span>（'+(groups[key].length+wg[key].length+(key==="action"&&unarmed?1:0))+'）</span></summary>'+
          (groups[key].length||wg[key].length||(key==="action"&&unarmed)?'<div class="ps-ad-list">'+wg[key].map(weapon).join("")+(key==="action"?unarmedCard:"")+groups[key].map(shell).join("")+'</div>':'<p class="ps-ad-empty">目前沒有此類武器攻擊或法術</p>')+'</details>').join("")+
       '</section>';
  }
  return Object.freeze({ORDER,LABELS,classify,group,weaponGroups,render});
});
