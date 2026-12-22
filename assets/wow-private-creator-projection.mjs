import * as Rune from "./wow-rune-runtime.mjs?v=ae7bfb45f30b11b0";
const CATEGORY_KEYS = Object.freeze([
  "grantItemIds","overrideItemIds","spellTableItemIds",
  "spellIds","resourceItemIds","choiceItemIds",
]);

function unique(values){return [...new Set(values)];}
function confirmedSpec(state){return state?.subConfirmed===true&&Number(state.level)>=3?state.wowSpecializationId:null;}
function safe(value){return String(value??"").replace(/[&<>"']/g,ch=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;",
}[ch]));}
// Display-only expansion of a same-record Activity in the authorized provider.
// Unknown or foreign embeds remain visible; no activity is executed.
function activityDisplayText(value){
  return String(value??"").replace(/<\/(?:p|div|li|h[1-6])\s*>|<br\s*\/?>/gi,"\n")
    .replace(/<[^>]*>/g,"").replace(/&nbsp;|&#160;/gi," ")
    .replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
    .replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").trim();
}
export function wowPrivateRuleText(record){
  const raw=String(record?.description||"").trim();
  if(!raw.includes("@Embed["))return raw;
  const fields=record?.translationFields,acts=record?.mechanics?.activities;
  const replaced=raw.replace(/@Embed\[(Compendium\.dnd-world-warcraft\.(classes|spells)\.Item\.([A-Za-z0-9_-]+)\.Activity\.([A-Za-z0-9_-]+))(?:\s[^\]]*)?\]/g,(marker,uuid,pack,id,aid)=>{
    if(record.id!==id||record.pack!==pack||!acts||!Object.hasOwn(acts,aid)||acts[aid]?._id!==aid||!fields)return marker;
    const nameKey="activityName_"+aid,descKey="activityDescription_"+aid;
    if(!Object.hasOwn(fields,nameKey)||!Object.hasOwn(fields,descKey)||typeof fields[nameKey]!=="string"||typeof fields[descKey]!=="string"||!fields[nameKey].trim()||!fields[descKey].trim())return marker;
    const conditionKey="activityCondition_"+aid;
    const hasCondition=typeof acts[aid]?.activation?.condition==="string"&&acts[aid].activation.condition.trim();
    if(hasCondition&&(!Object.hasOwn(fields,conditionKey)||typeof fields[conditionKey]!=="string"||!fields[conditionKey].trim()))return marker;
    const condition=hasCondition?"\n【觸發條件】"+activityDisplayText(fields[conditionKey]):"";
    return "\n"+activityDisplayText(fields[nameKey])+condition+"\n"+activityDisplayText(fields[descKey])+"\n";
  });
  return activityDisplayText(replaced);
}
function body(record){
  const raw=wowPrivateRuleText(record)+(typeof record.consumerClarification==="string"?"\n【規則釐清】"+record.consumerClarification:"");
  if(!raw)return "私人來源未提供可顯示正文。";
  const renderer=globalThis.ZIZI_SUBCLASS_READABILITY_5R?.render;
  if(typeof renderer==="function"){
    const rendered=renderer(raw);
    if(rendered)return rendered;
  }
  return safe(raw);
}
export function selectWowPrivateRows(manifest,state){
  if(!manifest||!state?.wowClassId||state.ruleset!=="2024")return [];
  const max=Math.min(3,Math.max(1,Number(state.level)||1));
  const source=(manifest.progressionRows||[])
    .filter(row=>row.classId===state.wowClassId&&row.level<=max);
  const out=[];
  for(let level=1;level<=max;level++){
    const rows=source.filter(row=>row.level===level);
    if(!rows.length)continue;
    const spec=confirmedSpec(state);
    const exact=spec?rows.find(row=>row.specializationId===spec):null;
    if(exact){out.push(exact);continue;}
    const common={classId:state.wowClassId,specializationId:null,level,
      eligibility:"BASE_LEVEL_OK",subclassAvailable:false,coreProgressionInherited:true};
    for(const key of CATEGORY_KEYS){
      const pools=rows.map(row=>new Set(Array.isArray(row[key])?row[key]:[]));
      common[key]=pools.length
        ?[...pools[0]].filter(id=>pools.every(pool=>pool.has(id))):[];
    }
    out.push(common);
  }
  return out;
}
export function buildWowPrivateProjection(provider,state){
  const rows=selectWowPrivateRows(provider?.manifest,state);
  if(!provider?.contentBundle?.records||!rows.length)return null;
  const records=provider.contentBundle.records,tableIds=new Set();
  rows.forEach(row=>(row.spellTableItemIds||[]).forEach(id=>tableIds.add(id)));
  const collect=key=>unique(rows.flatMap(row=>Array.isArray(row[key])?row[key]:[]))
    .filter(id=>records[id]).map(id=>records[id]);
  return {
    rows,
    grants:collect("grantItemIds").filter(record=>!tableIds.has(record.id)),
    overrides:collect("overrideItemIds"),
    spells:state.wowClassId==="death-knight"&&Rune.wowRuneCompositePair(provider)?unique([...collect("spellIds").filter(r=>!["wowsplVampirBloo","wowsplChainsIce0","wowsplScourgStri","wowsplDeathGrip0"].includes(r.id)),...Rune.runePreparedRecords(provider,state)]):collect("spellIds"),
    resources:collect("resourceItemIds"),
    choices:collect("choiceItemIds"),
  };
}
function arithmeticValue(expression){
  const tokens=String(expression).match(/\d+(?:\.\d+)?|[()+\-*/]/g)||[];
  if(tokens.join("")!==String(expression).replace(/\s+/g,""))return NaN;
  let i=0;
  const primary=()=>{
    const token=tokens[i++];
    if(token==="("){const value=add();if(tokens[i++]!==")")throw new Error("PAREN");return value;}
    const value=Number(token);if(!Number.isFinite(value))throw new Error("NUMBER");return value;
  };
  const unary=()=>{
    if(tokens[i]==="+"){i++;return unary();}
    if(tokens[i]==="-"){i++;return -unary();}
    return primary();
  };
  const mul=()=>{let value=unary();while(tokens[i]==="*"||tokens[i]==="/"){const op=tokens[i++],right=unary();value=op==="*"?value*right:value/right;}return value;};
  const add=()=>{let value=mul();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++],right=mul();value=op==="+"?value+right:value-right;}return value;};
  try{const value=add();return i===tokens.length&&Number.isFinite(value)?value:NaN;}catch{return NaN;}
}
export function resolveWowPrivateResourceMax(raw,context={}){
  if(typeof raw==="number")return Number.isFinite(raw)?raw:NaN;
  if(typeof raw!=="string"||!raw.trim())return NaN;
  let expression=raw.trim();
  const values={
    "@prof":context.proficiency,
    "@attributes.prof":context.proficiency,
    "@details.level":context.level,
    "@level":context.level,
  };
  for(const key of ["str","dex","con","int","wis","cha"])
    values["@abilities."+key+".mod"]=context.abilities?.[key];
  for(const [token,value] of Object.entries(values)){
    if(expression.includes(token)){
      if(typeof value!=="number"||!Number.isFinite(value))return NaN;
      expression=expression.split(token).join(String(value));
    }
  }
  if(expression.includes("@"))return NaN;
  return arithmeticValue(expression);
}
// Source-bound adapter: private mechanics and grant IDs are read from the authorized bundle.
function confirmedDhRow(provider,state){
 if(provider?.ok!==true||state?.ruleset!=="2024"||state.wowClassId!=="demon-hunter"||
    state.classConfirmed!==true||state.subConfirmed!==true||!Number.isSafeInteger(state.level)||state.level<3||state.level>20)return null;
 const rows=provider.manifest?.progressionRows?.filter(r=>r.classId===state.wowClassId&&r.specializationId===state.wowSpecializationId&&r.level===3);
 return rows?.length===1?rows[0]:null;
}
function verifiedNativeRecord(provider,id,pack){
 if(typeof id!=="string"||!/^[a-zA-Z0-9_-]{1,64}$/.test(id))return null;
 const r=provider?.contentBundle?.records?.[id],p=provider?.manifest?.records?.[id];
 return r&&p&&r.id===id&&r.pack===pack&&p.pack===pack&&/^[a-f0-9]{64}$/.test(r.sourceSha)&&/^[a-f0-9]{64}$/.test(r.translationSha)&&r.sourceSha===p.sourceSha&&r.translationSha===p.translationSha?r:null;
}

/** Derived facts only. Do not run Foundry paths as arbitrary website mutations. */
export function wowNativeEffectFacts(provider,state){
  if(provider?.ok!==true||state?.ruleset!=="2024"||state.classConfirmed!==true)return [];
  const p=buildWowPrivateProjection(provider,state);if(!p)return [];
  const records=new Map([...p.grants,...p.overrides,...p.spells,...p.resources].map(r=>[r.id,r]));
  const facts=[];
  for(const [id,r] of records){
    const proof=provider.manifest.records[id];
    if(!verifiedNativeRecord(provider,id,r.pack)||proof?.semantic!=="PASS"||proof?.mechanics!=="PASS"||proof?.nativeMapping!=="PASS")continue;
    const es=r.nativeEffects;if(!Array.isArray(es))continue;
    const seen=new Set();
    for(const e of es){
      if(!e||typeof e._id!=="string"||!/^[A-Za-z0-9]{16}$/.test(e._id)||seen.has(e._id))continue;
      seen.add(e._id);
      if(e.system?.origin?.item!=="Compendium.dnd-world-warcraft."+r.pack+".Item."+id&&!(id==="wowclcShadowform"&&e._id==="Gemt5d1rTz1gQvG7"&&e.type==="enchantment"&&e.disabled===true&&e.transfer===false&&e.system?.origin?.item===null))continue;
      const c=e.system?.changes;
      const passive=e.type==="base"&&e.transfer===true&&e.disabled===false&&e.system.conditions==="{}"&&e.duration?.value===null&&e.duration?.expiry===null&&e.duration?.expired===false&&Array.isArray(c)&&c.length===1&&c[0]?.phase==="initial"&&c[0]?.conditions==="{}";
      const base={recordId:id,effectId:e._id,label:e.name||r.name||id};
      if(id==="wowpdnDeathCoil0"&&e._id==="zZYjYeQG1dkJtbkj"&&passive&&c[0].key==="system.details.type.value"&&c[0].type==="override"&&c[0].value==="undead")
        facts.push({...base,mode:"DERIVED",kind:"creatureType",value:"undead",display:"生物類型：不死生物"});
      else if(id==="wowrngSpectrSigh"&&e._id==="0Vh4ShfqwKEW30zW"&&passive&&c[0].key==="system.attributes.senses.ranges.blindsight"&&c[0].type==="upgrade"&&c[0].value===10)
        facts.push({...base,mode:"DERIVED",kind:"blindsight",value:10,display:"盲視：至少 10 呎"});
      else if(id==="wowrgeRakishAuda")
        facts.push({...base,mode:"HOLD",display:"先攻效果保留 HOLD，未自動套用"});
      else facts.push({...base,mode:"PENDING",display:"原生效果已綁定；觸發、目標與持續時間尚待驗收"});
    }
  }
  return facts;
}
function appendWowManualInitiative(root,details,provider,state,bridge,row){
  // Only calculate a single already-rolled initiative total. No actor mutation,
  // dice roll, turn ordering, resource recovery or persistent initiative bonus.
  if(row.recordId!=="wowrgeRakishAuda"||row.effectId!=="W88ifQi9jV0l2IP3"||state?.level<3)return;
  const r=verifiedNativeRecord(provider,row.recordId,"classes"),fx=r?.nativeEffects?.find(x=>x._id===row.effectId),changes=fx?.system?.changes;
  if(fx?.type!=="base"||fx.transfer!==true||fx.disabled!==false||fx.duration?.expiry!==null||
    !Array.isArray(changes)||changes.length!==1||changes[0].key!=="system.attributes.init.roll.bonus"||
    changes[0].type!=="add"||changes[0].value!=="@abilities.cha.mod")return;
  const current=()=>bridge.isCurrentProvider?.()===true&&bridge.getState?.()===state&&details.isConnected;
  const cha=()=>bridge.resourceContext?.()?.abilities?.cha;
  if(!Number.isSafeInteger(cha()))return;
  const section=root.createElement("div");section.dataset.wowInitiativeHelper="1";
  const hint=root.createElement("p");hint.textContent="只計算本次先攻。輸入尚未加入瀟灑膽識的先攻擲骰總值。";section.append(hint);
  const label=root.createElement("label");label.textContent="原先攻總值 ";
  const input=root.createElement("input");input.type="number";input.step="1";input.inputMode="numeric";input.dataset.wowInitiativeBase="1";label.append(input);section.append(label);
  const result=root.createElement("output");result.dataset.wowInitiativeResult="1";result.setAttribute("aria-live","polite");
  function base(){return input.value.trim()!==""&&Number.isSafeInteger(input.valueAsNumber)?input.valueAsNumber:null;}
  function recalc(chosen){
    delete result.dataset.total;delete result.dataset.choice;
    if(!current()){result.textContent="角色或授權已變更，請重新確認。";return;}
    const b=base(),mod=cha();if(b===null||!Number.isSafeInteger(mod)){result.textContent="請輸入有效的先攻總值。";return;}
    const total=b+(chosen===true?mod:0);if(!Number.isSafeInteger(total)){result.textContent="數值無效。";return;}
    result.textContent=chosen===null?"尚未選擇｜原值 "+b: "本次先攻 "+total+"｜"+(chosen?"加入魅力調整值 "+(mod>=0?"+":"")+mod:"不加入魅力調整值");
    result.dataset.total=String(total);result.dataset.choice=chosen===null?"pending":String(chosen);
  }
  input.addEventListener("input",()=>recalc(null));
  for(const [choice,text] of [[true,"本次加入魅力調整值"],[false,"本次不加入"]]){
    const button=root.createElement("button");button.type="button";button.textContent=text;button.dataset.wowInitiativeChoice=String(choice);button.addEventListener("click",()=>recalc(choice));section.append(button);
  }
  section.append(result);details.append(section);
}


/** Manual, single-event adjudication. No encounter clock, target mutation,
 * resource consumption, or persistent effect state is inferred from these inputs. */
const CONDITIONAL_RESOLUTION={
 DXRLgtmqXBGrfwMT:{record:"wowbrbSpiritProt",fields:[["rage","觸發時狂暴有效"],["hit","武器或徒手打擊命中並選擇干擾"],["active","仍在效果期限內"],["excluded","本次攻擊目標為你或具同能力的野蠻人"]]},
 o2opyffX33okhIMX:{record:"wowbrbSpiritProt",fields:[["rage","觸發時狂暴有效"],["hit","武器命中並造成傷害，選擇阻礙"],["mastery","正在使用不同的武器精通屬性"]]},
 RWosyNQfzazbrwZj:{record:"wowpdnRunicPower",fields:[["trigger","已確認符文打擊、穢邪符文及引導神力消耗"],["active","詛咒仍有效且尚未用於豁免"],["saving","本次為該目標的豁免"],["roll","原豁免擲骰總值",-100,100],["die","實際 d6 結果（未擲骰填 0）",0,6]]},
 eoh5CVvrecXjwzcr:{record:"wowpdnBeaconLigh",fields:[["active","選定盟友的效果仍有效"],["heal","本次以法術或聖療術實際治療"],["other","治療的是另一個生物"],["amount","本次實際恢復生命值",0,100000]]},
 "7s57BddUi4c6HoCi":{record:"wowclcAtonement0",fields:[["active","此生物仍受有效祝福"],["damage","本次使用法術位的法術對生物造成傷害"],["slot","本次傷害法術環階",1,9]]},
 Gemt5d1rTz1gQvG7:{record:"wowclcShadowform",fields:[["active","已進入形態且尚未失效"],["dark","位於微光或黑暗"],["spell","本次使用法術位造成心靈或黯蝕傷害"],["chosen","選擇增加本次法術的一次傷害擲骰"],["die","實際 d6 結果（未選擇時填 0）",0,6]]},
 WBd5rSakuCfjn3n6:{record:"wowsplVampirBloo",fields:[["active","此法術仍有效"],["heal","本次是獨立、實際恢復生命值事件"],["slot","原始施法環階",1,9],["roll","本次額外治療骰總和（未擲骰填 0）",0,54]]},
 Dt6T3GdXWDNY2b4C:{record:"wowsplChainsIce0",fields:[["failed","初次敏捷豁免失敗"],["active","仍在目標效果期限內"],["speed","套用本效果前的速度（呎）",0,10000]]},
 ImYZqjtCtYAmoe1V:{record:"wowsplScourgStri",fields:[["hit","已確認近戰武器或徒手打擊命中後施法"],["failed","初次體質豁免失敗"],["active","法術仍有效"],["repeat","已在目標回合結束成功重擲豁免"]]},
 "6vqPoLY9Ez4kBsSA":{record:"wowsplInfernStri",fields:[["failed","落地爆發的敏捷豁免失敗"],["active","仍在施法者效果期限內"],["caster","本次攻擊目標是施法者"]]},
 t9AYiB8773HaQK9H:{record:"wowsplEbonMight0",fields:[["active","此生物為已選定且仍受強化的生物"],["hit","本次攻擊擲骰命中"],["die","實際額外 d4 結果（未擲骰填 0）",0,4]]},
 fd7Uc3F18fBPGK9Q:{record:"wowsplAzureStrik",fields:[["hit","遠程法術攻擊命中這個目標"],["active","仍在目標效果期限內"],["speed","套用本效果前的速度（呎）",0,10000]]},
 niuqEz9rRJawSvqr:{record:"wowsplShadowWord",fields:[["failed","初次感知豁免失敗"],["active","詛咒仍在法術期限內"],["repeat","已成功重擲豁免"],["start","現在是受詛咒目標的回合開始"],["die","本次持續傷害 d10 結果（未擲骰填 0）",0,10]]}
};
const noResolution=()=>({applies:false,message:"本次不套用效果"});
export function wowResolveDeclaredEffect(provider,state,effectId,values){
 const config=CONDITIONAL_RESOLUTION[effectId],policy=provider?.contentBundle?.manualEffectPolicy;
 if(!config||provider?.ok!==true||!Rune.wowRuneCompositePair(provider)||policy?.manifestSha!=="7ed0a70f5ec816e2b8a41c64a1c76d61f608db36fdf706cd60eeb4a44e50a1cc"||
 policy?.releaseAllowed!==false||policy.rows?.[effectId]?.automatic!==false||policy.rows[effectId].recordId!==config.record||
 !wowNativeEffectFacts(provider,state).some(f=>f.effectId===effectId&&f.recordId===config.record))return null;
 const rec=verifiedNativeRecord(provider,config.record,policy.rows[effectId].pack);
 if(!rec||rec.sourceSha!==policy.rows[effectId].sourceSha||rec.translationSha!==policy.rows[effectId].translationSha||!rec.nativeEffects?.some(e=>e._id===effectId))return null;
 if(!values||typeof values!=="object"||Object.keys(values).length!==config.fields.length)return null;
 for(const [key,,min,max] of config.fields){const v=values[key];if(min===undefined?typeof v!=="boolean":!Number.isSafeInteger(v)||v<min||v>max)return null;}
 const v=values,yes=(message,value)=>({applies:true,message,...(value===undefined?{}:{value})});
 switch(effectId){
 case "DXRLgtmqXBGrfwMT":return v.rage&&v.hit&&v.active&&!v.excluded?yes("本次攻擊具有劣勢"):noResolution();
 case "o2opyffX33okhIMX":return v.rage&&v.hit&&v.mastery?yes("可額外使用緩速精通；依既有精通規則裁決，不自動疊加"):noResolution();
 case "RWosyNQfzazbrwZj":{if(!v.trigger||!v.active||!v.saving||Rune.runeInscription(provider,state)?.rune!=="unholy")return noResolution();const r=Rune.runeCurse(provider,state,{confirmed:true,runeStrike:true,channelDivinitySpent:true,active:true,nextSave:true,total:v.roll,d6:v.die});return r?yes("本次豁免總值 "+r.total+"；結算後解除詛咒",r.total):null;}
 case "eoh5CVvrecXjwzcr":return v.active&&v.heal&&v.other&&v.amount>0?yes("選定盟友額外恢復 "+Math.floor(v.amount/2)+" 點生命值",Math.floor(v.amount/2)):noResolution();
 case "7s57BddUi4c6HoCi":return v.active&&v.damage?yes("每位仍受祝福者恢復 "+v.slot+" 點生命值",v.slot):noResolution();
 case "Gemt5d1rTz1gQvG7":if(!v.active)return noResolution();if(v.chosen&&v.spell&&v.die===0)return null;return {applies:v.dark||v.spell&&v.chosen,message:(v.dark?"可使用附贈動作躲藏。":"本次無躲藏特例。")+(v.spell&&v.chosen?" 本次一次傷害擲骰額外 +"+v.die+"。":" 本次不增加傷害。"),value:v.spell&&v.chosen?v.die:0};
 case "WBd5rSakuCfjn3n6":if(v.active&&v.heal&&(v.roll<v.slot||v.roll>v.slot*6))return null;return v.active?yes("生命值上限 +10；"+(v.heal?"本次額外恢復 "+v.roll+" 點生命值":"本次無額外治療"),v.heal?v.roll:0):noResolution();
 case "Dt6T3GdXWDNY2b4C":return v.failed&&v.active?yes("本效果使輸入速度變為 "+Math.floor(v.speed/2)+" 呎；其他來源由 GM 裁決",Math.floor(v.speed/2)):noResolution();
 case "ImYZqjtCtYAmoe1V":return v.hit&&v.failed&&v.active&&!v.repeat?yes("目標仍中毒；目標回合結束重擲體質豁免"):noResolution();
 case "6vqPoLY9Ez4kBsSA":return v.failed&&v.active&&!v.caster?yes("本次攻擊具有劣勢"):noResolution();
 case "t9AYiB8773HaQK9H":if(v.active&&v.hit&&v.die===0)return null;return v.active&&v.hit?yes("本次命中額外 "+v.die+" 點力場傷害",v.die):noResolution();
 case "fd7Uc3F18fBPGK9Q":return v.hit&&v.active?yes("本效果使輸入速度變為 "+Math.max(0,v.speed-10)+" 呎；其他來源由 GM 裁決",Math.max(0,v.speed-10)):noResolution();
 case "niuqEz9rRJawSvqr":if(v.failed&&v.active&&!v.repeat&&v.start&&v.die===0)return null;return v.failed&&v.active&&!v.repeat?(v.start?yes("本次回合開始造成 "+v.die+" 點心靈傷害",v.die):yes("詛咒仍有效；本次不是回合開始，不結算持續傷害",0)):noResolution();
 default:return null;
 }
}
function appendDeclaredEffectResolver(root,details,provider,state,bridge,row){
 const cfg=CONDITIONAL_RESOLUTION[row.effectId];if(!cfg)return;
 const panel=root.createElement("section");panel.dataset.wowDeclaredEffect=row.effectId;
 const note=root.createElement("p");note.textContent="單次人工裁決：依 GM 已確認的事件填寫，不消耗資源、不替任何角色改數值或追蹤回合。";panel.append(note);
 const inputs={};
 for(const [key,title,min,max] of cfg.fields){
 const label=root.createElement("label");label.textContent=title+" ";
 const el=root.createElement(min===undefined?"select":"input");el.dataset.declaredField=key;
 if(min===undefined){for(const [v,t] of [["","未確認"],["yes","是"],["no","否"]]){const o=root.createElement("option");o.value=v;o.textContent=t;el.append(o);}}
 else{el.type="number";el.step="1";el.min=String(min);el.max=String(max);}
 inputs[key]=el;label.append(el);panel.append(label);
 }
 const out=root.createElement("output");out.dataset.declaredResult="1";out.setAttribute("aria-live","polite");
 const clear=()=>{out.textContent="";delete out.dataset.applies;delete out.dataset.value;};
 for(const el of Object.values(inputs))el.addEventListener("input",clear);
 const btn=root.createElement("button");btn.type="button";btn.textContent="確認本次裁決";btn.dataset.declaredApply="1";
 btn.addEventListener("click",()=>{clear();if(bridge.isCurrentProvider?.()!==true||bridge.getState?.()!==state||!details.isConnected){out.textContent="角色或授權已變更";return;}
 const v=Object.fromEntries(cfg.fields.map(([k,,min])=>[k,min===undefined?(inputs[k].value==="yes"?true:inputs[k].value==="no"?false:null):inputs[k].valueAsNumber]));
 const r=wowResolveDeclaredEffect(provider,state,row.effectId,v);if(!r){out.textContent="請確認所有條件及有效數值";return;}
 out.textContent=r.message;out.dataset.applies=String(r.applies);if(r.value!==undefined)out.dataset.value=String(r.value);
 });
 panel.append(btn,out);details.append(panel);
}

export function renderWowNativeEffectFacts(root,provider,state,selector,id,passiveOnly=false,bridge={}){
  const host=root?.querySelector?.(selector);if(!host)return;
  host.querySelector("#"+id)?.remove();
  const rows=wowNativeEffectFacts(provider,state).filter(x=>!passiveOnly||x.mode==="DERIVED");
  if(!rows.length)return;
  const node=root.createElement("section");node.id=id;node.className="ps-feature-library";
  const heading=root.createElement("div");heading.className="ps-feature-group-title";heading.textContent="WoW 原生效果";node.append(heading);
  for(const row of rows){
    const item=root.createElement("div");item.dataset.wowEffectId=row.effectId;item.dataset.wowEffectMode=row.mode;
    item.textContent=row.label+"｜"+row.display;
    // The aid is embedded in the exact hash-validated private bundle, never an independent sidecar.
    const policy=provider?.contentBundle?.manualEffectPolicy, manual=policy?.rows?.[row.effectId];
    const rec=provider?.contentBundle?.records?.[row.recordId], proof=provider?.manifest?.records?.[row.recordId];
    if(row.mode!=="DERIVED"&&Rune.wowRuneCompositePair(provider)&&policy?.scope==="PRIVATE_MANUAL_EFFECT_REVIEW_CANDIDATE"&&
      policy.manifestSha==="7ed0a70f5ec816e2b8a41c64a1c76d61f608db36fdf706cd60eeb4a44e50a1cc"&&policy.releaseAllowed===false&&manual?.automatic===false&&manual.recordId===row.recordId&&
      manual.pack===rec?.pack&&manual.sourceSha===rec?.sourceSha&&manual.translationSha===rec?.translationSha&&
      proof?.sourceSha===manual.sourceSha&&proof?.translationSha===manual.translationSha&&
      ["trigger","resolution","expiry","negative"].every(k=>typeof manual[k]==="string"&&manual[k].trim())){
      const details=root.createElement("details");details.dataset.wowEffectManual=row.effectId;
      const summary=root.createElement("summary");summary.textContent="規則裁決提示｜不自動執行";details.append(summary);
      for(const [key,title] of [["trigger","觸發"],["resolution","處理"],["expiry","解除"],["negative","不得套用"]]){
        const p=root.createElement("p");p.textContent=title+"："+manual[key];details.append(p);
      }
      appendWowManualInitiative(root,details,provider,state,bridge,row);
      appendDeclaredEffectResolver(root,details,provider,state,bridge,row);
      item.append(details);
    }
    node.append(item);
  }
  host.append(node);
}


/** Self movement only. GM/player declares the trigger and ends their turn.
 * No invented encounter clock, automatic initiative, target damage or extra action. */
const MOVEMENT_SELF={
 "demon-hunter.havoc":{record:"wowsplFelRush000",pack:"spells",effect:"01AbQQdBiHEHxCJq",activity:"qPtFV76RiM1Rqwjj",change:"system.attributes.movement.speeds.walk",amount:30,cost:"slot"},
 "monk.brewmaster":{record:"wowmnkDrunkeTech",pack:"classes",effect:"pUNElObXZsCxFNdS",activity:"QcKrOvOHp2tHYsp7",change:"system.attributes.movement.bonus",amount:10,cost:"ki"}
};
const MOVEMENT_STATE_KEY="wowMovementEffect2024";
export function wowSelfMovementBinding(provider,state){
 if(provider?.ok!==true||state?.ruleset!=="2024"||state.classConfirmed!==true||state.subConfirmed!==true||!Number.isSafeInteger(state.level)||state.level<3||state.level>20)return null;
 const b=MOVEMENT_SELF[state.wowSpecializationId];if(!b||!state.wowSpecializationId.startsWith(state.wowClassId+"."))return null;
 if(!wowNativeEffectFacts(provider,state).some(x=>x.recordId===b.record&&x.effectId===b.effect))return null;
 const r=verifiedNativeRecord(provider,b.record,b.pack),e=r?.nativeEffects?.find(x=>x._id===b.effect),a=r?.mechanics?.activities?.[b.activity],c=e?.system?.changes;
 if(!r||!e||e.disabled!==false||e.transfer!==false||e.type!=="base"||e.system.conditions!=="{}"||e.duration?.value!==null||e.duration?.expiry!==null||e.duration?.expired!==false||!Array.isArray(c)||c.length!==1||c[0].phase!=="initial"||c[0].conditions!=="{}"||c[0].key!==b.change||c[0].type!=="add"||c[0].value!==b.amount||a?._id!==b.activity||!a.effects?.some(x=>x._id===b.effect))return null;
 if(b.cost==="slot"&&(a.activation?.type!=="action"||a.consumption?.spellSlot!==true||!wowPreparedGrants(provider,state).some(g=>g.wowPrivateId===b.record&&g.lv===1)))return null;
 if(b.cost==="ki"&&(a.activation?.type!=="special"||a.target?.affects?.type!=="self"||a.duration?.expiry!=="turnEnd"))return null;
 return {...b,label:r.name||e.name};
}
function movementIdentity(provider,state,b){
 return {characterId:state.id,specializationId:state.wowSpecializationId,recordId:b.record,effectId:b.effect,campaignId:provider.campaignId,revision:provider.revision,manifestSha:provider.manifestSha,contentBundleSha:provider.contentBundleSha,sourceSnapshotSha:provider.sourceSnapshotSha};
}
function felManualBinding(provider,state){
 if(!Rune.wowRuneCompositePair(provider))return null;
 const b=wowSelfMovementBinding(provider,state);if(b?.record!=="wowsplFelRush000")return null;
 const r=verifiedNativeRecord(provider,b.record,"spells"),a=r?.mechanics?.activities?.oPlrQVDYbmCa6WVq,d=a?.damage?.parts;
 if(a?.type!=="save"||a.activation?.type!=="special"||a.range?.value!=="5"||a.range?.units!=="ft"||a.target?.affects?.type!=="creatureOrObject"||a.consumption?.spellSlot!==false||a.damage?.onSave!=="half"||JSON.stringify(a.save?.ability)!=='["dex"]'||d?.length!==1||d[0].number!==2||d[0].denomination!==6||JSON.stringify(d[0].types)!=='["fire"]'||d[0].scaling?.number!==1)return null;
 return b;
}
function validFelCast(x){
 return !!x&&Object.keys(x).length===2&&Number.isSafeInteger(x.slot)&&x.slot>=1&&x.slot<=9&&Array.isArray(x.targets)&&x.targets.length<=128&&new Set(x.targets.map(y=>y?.id)).size===x.targets.length&&x.targets.every(y=>y&&typeof y==="object"&&Object.keys(y).length===3&&typeof y.id==="string"&&/^[a-z0-9:_-]{1,80}$/.test(y.id)&&typeof y.saved==="boolean"&&Number.isSafeInteger(y.damage)&&y.damage>=0&&y.damage<=(x.slot+1)*6);
}
export function wowFelRushManualState(provider,state){
 if(!felManualBinding(provider,state)||!wowActiveMovementBonus(provider,state))return null;
 const x=state?.play?.[MOVEMENT_STATE_KEY]?.felCast;
 return validFelCast(x)?{slot:x.slot,dice:x.slot+1,targets:x.targets.map(y=>({...y}))}:null;
}
export function wowRecordFelRushTarget(provider,state,input){
 const x=wowFelRushManualState(provider,state);
 if(!x||input?.sameTurn!==true||input?.approached!==true||!["creature","object"].includes(input.kind)||input.kind==="object"&&input.wornOrCarried!==false||
 !Number.isFinite(input.distance)||input.distance<0||input.distance>5||typeof input.saved!=="boolean"||
 typeof input.id!=="string"||!/^[a-z0-9:_-]{1,80}$/.test(input.id)||x.targets.some(t=>t.id===input.id)||x.targets.length>=128||
 !Number.isSafeInteger(input.roll)||input.roll<x.dice||input.roll>x.dice*6)return null;
 const outcome={id:input.id,saved:input.saved,damage:input.saved?Math.floor(input.roll/2):input.roll};
 const active=state.play[MOVEMENT_STATE_KEY];state.play[MOVEMENT_STATE_KEY]={...active,felCast:{slot:x.slot,targets:[...x.targets,outcome]}};
 return {...outcome,dice:x.dice,type:"fire"};
}
function appendFelRushManual(root,node,provider,state,bridge,current){
 const x=wowFelRushManualState(provider,state);if(!x)return;
 const heading=root.createElement("p");heading.textContent="本回合移動不引發藉機攻擊（由 GM 確認）；若已換回合或時間不確定，請先解除。";node.append(heading);
 const panel=root.createElement("section");panel.dataset.wowFelTarget="1";node.append(panel);
 const info=root.createElement("p");info.textContent="人工目標結算：已用 "+x.slot+" 環｜"+x.dice+"d6 火焰｜敏捷豁免成功減半。只記錄本次結果，不替其他角色扣血。";panel.append(info);
 const control=(name,label,type,opts)=>{const l=root.createElement("label");l.textContent=label+" ";const e=root.createElement(type==="select"?"select":"input");e.dataset.felField=name;if(type==="select"){for(const [v,t] of opts){const o=root.createElement("option");o.value=v;o.textContent=t;e.append(o);}}else e.type=type;l.append(e);panel.append(l);return e;};
 const id=control("id","GM 指定唯一目標 ID","text");id.maxLength=80;
 const kind=control("kind","目標種類","select",[["","請選擇"],["creature","生物"],["object","未被穿戴或攜帶的物件"],["worn","穿戴或攜帶的物件"]]);
 const distance=control("distance","接近後距離（呎）","number");distance.min="0";distance.step="any";
 const turn=control("turn","確認仍為施法當回合","checkbox"),approach=control("approach","確認是本次移動接近目標","checkbox");
 const save=control("save","GM 確認敏捷豁免","select",[["","請選擇"],["fail","失敗"],["success","成功"]]);
 const roll=control("roll","實際傷害骰總和","number");roll.min=String(x.dice);roll.max=String(x.dice*6);roll.step="1";
 const result=root.createElement("output");result.dataset.felResult="1";result.setAttribute("aria-live","polite");panel.append(result);
 const apply=root.createElement("button");apply.type="button";apply.textContent="確認並記錄目標結算";apply.dataset.felApply="1";panel.append(apply);
 apply.addEventListener("click",()=>{if(!current())return;const before=bridge.snapshotResource?.();
 const r=wowRecordFelRushTarget(provider,state,{id:id.value.trim().toLowerCase(),kind:kind.value,wornOrCarried:kind.value==="object"?false:true,distance:distance.value===""?NaN:distance.valueAsNumber,sameTurn:turn.checked,approached:approach.checked,saved:save.value==="success"?true:save.value==="fail"?false:null,roll:roll.valueAsNumber});
 if(!r){result.textContent="不符合條件、輸入無效或該目標本回合已結算。";return;}
 bridge.recordResource?.(before,"WoW 魔化衝刺目標結算");bridge.save?.();bridge.renderPlay?.();});
 const history=root.createElement("ul");history.dataset.felHistory="1";for(const t of x.targets){const li=root.createElement("li");li.textContent=t.id+"｜"+t.damage+" 點火焰傷害（"+(t.saved?"豁免成功":"豁免失敗")+"）";history.append(li);}panel.append(history);
}

export function wowActiveMovementBonus(provider,state){
 const b=wowSelfMovementBinding(provider,state),active=state?.play?.[MOVEMENT_STATE_KEY];if(!b||!active||typeof state.id!=="string"||!state.id)return null;
 const expected=movementIdentity(provider,state,b);const fel=Rune.wowRuneCompositePair(provider)&&b.record==="wowsplFelRush000";if(Object.keys(active).length!==Object.keys(expected).length+(fel?1:0)||Object.entries(expected).some(([k,v])=>v===undefined||active[k]!==v)||fel&&!validFelCast(active.felCast))return null;
 return {label:b.label,amount:b.amount,effectId:b.effect};
}
export function wowMovementCostOptions(provider,state,slots=[],resources=[]){
 const b=wowSelfMovementBinding(provider,state);if(!b||wowActiveMovementBonus(provider,state)||typeof state.id!=="string"||!state.id||!state.play||!state.slotsUsed)return [];
 if(b.cost==="slot")return slots.filter(r=>/^l[1-9]$/.test(r.key)&&Number.isSafeInteger(r.max)&&r.max>0&&Number.isSafeInteger(state.slotsUsed[r.key]??0)&&(state.slotsUsed[r.key]??0)>=0&&(state.slotsUsed[r.key]??0)<r.max).map(r=>({key:r.key,label:r.label}));
 const r=resources.find(x=>x.k==="ki"),max=state.play.resMax?.ki??r?.max,used=state.play.res?.ki??0;
 return r&&Number.isSafeInteger(max)&&max>0&&Number.isSafeInteger(used)&&used>=0&&used<max?[{key:"ki",label:"專注點"}]:[];
}
export function wowApplySelfMovement(provider,state,key,slots=[],resources=[],confirm=false){
 const b=wowSelfMovementBinding(provider,state);if(confirm!==true||!b||!wowMovementCostOptions(provider,state,slots,resources).some(x=>x.key===key))return false;
 const identity=movementIdentity(provider,state,b);if(Object.values(identity).some(x=>x===undefined||x===null||x===""))return false;
 if(b.cost==="slot")state.slotsUsed[key]=(state.slotsUsed[key]??0)+1;
 else {state.play.res=state.play.res||{};state.play.res.ki=(state.play.res.ki??0)+1;}
 if(Rune.wowRuneCompositePair(provider)&&b.record==="wowsplFelRush000")identity.felCast={slot:Number(key.slice(1)),targets:[]};
 state.play[MOVEMENT_STATE_KEY]=identity;return true;
}
export function wowClearSelfMovement(state){if(!state?.play||!Object.hasOwn(state.play,MOVEMENT_STATE_KEY)||state.play[MOVEMENT_STATE_KEY]==null)return false;state.play[MOVEMENT_STATE_KEY]=null;return true}
function renderWowSelfMovement(root,provider,state,bridge){
 const host=root?.querySelector?.("#playStatusBody");if(!host)return;
 host.querySelector("#wowSelfMovement")?.remove();const b=wowSelfMovementBinding(provider,state);if(!b)return;
 const active=wowActiveMovementBonus(provider,state),options=wowMovementCostOptions(provider,state,bridge.slots?.()||[],bridge.classResources?.()||[]);
 const node=root.createElement("section");node.id="wowSelfMovement";node.className="ps-feature-library";
 const label=root.createElement("div");label.className="ps-feature-group-title";label.textContent=b.label+"｜本回合自身速度";node.append(label);
 const note=root.createElement("p");note.textContent=active?"速度加值 "+b.amount+" 呎已套用；回合結束請按下方按鈕。":"依實際遊戲觸發確認後扣除一次資源；不自動擲先攻或替其他目標結算。";node.append(note);
 const button=(txt,fn)=>{const el=root.createElement("button");el.type="button";el.textContent=txt;el.addEventListener("click",fn);node.append(el);return el;};
 const current=()=>bridge.isCurrentProvider?.()!==false&&bridge.getState?.()===state&&host.querySelector("#wowSelfMovement")===node;
 if(active&&b.record==="wowsplFelRush000"){appendFelRushManual(root,node,provider,state,bridge,current);}
 if(active){const x=button("結束本回合效果",()=>{if(!current())return;const before=bridge.snapshotResource?.();if(!wowClearSelfMovement(state))return;bridge.recordResource?.(before,"回合效果結束");bridge.save?.();bridge.renderPlay?.();});x.dataset.wowMovementEnd="1";}
 else for(const opt of options){const x=button((b.cost==="slot"?"施放並消耗 ":"堅忍防禦並消耗 ")+opt.label,()=>{if(!current()||!root.defaultView?.confirm?.(b.cost==="slot"?"確認本回合符合施法條件，尚未使用法術位施法？":"確認你正在使用堅忍防禦，並消耗 1 點專注點？"))return;const before=bridge.snapshotResource?.();if(!wowApplySelfMovement(provider,state,opt.key,bridge.slots?.()||[],bridge.classResources?.()||[],true))return;bridge.recordResource?.(before,"WoW 自身速度效果");bridge.save?.();bridge.renderPlay?.();});x.dataset.wowMovementStart=opt.key;}
 host.append(node);
}

export function wowRuneStrikeBinding(provider,state){
 if(provider?.ok!==true||state?.ruleset!=="2024"||state.wowClassId!=="death-knight"||state.classConfirmed!==true||!Number.isSafeInteger(state.level)||state.level<3||state.level>20)return null;
 const row=selectWowPrivateRows(provider.manifest,state).find(r=>r.level===2);
 if(!row?.overrideItemIds?.includes("wowpdnRunicSmite")||!row.spellIds?.includes("wowsplRuneStrike"))return null;
 const parent=verifiedNativeRecord(provider,"wowpdnRunicSmite","classes"),spell=verifiedNativeRecord(provider,"wowsplRuneStrike","spells");
 if(!parent||!spell||spell.mechanics?.level!==1||spell.mechanics?.method!=="spell")return null;
 const a=Object.values(parent.mechanics?.advancement||{}).filter(a=>a.type==="ItemGrant"&&a.level===2);
 const c=a[0]?.configuration,u=c?.spell?.uses;
 if(a.length!==1||c.optional!==false||c.items?.length!==1||c.items[0].uuid!=="Compendium.dnd-world-warcraft.spells.Item.wowsplRuneStrike"||c.items[0].optional!==false||c.spell.prepared!==2||c.spell.method!=="spell"||u?.max!=="1"||u.per!=="lr"||u.requireSlot!==false)return null;
 return {parent,spell};
}
export function wowVoidWarriorStyle(provider,state){
 if(provider?.ok!==true||state?.ruleset!=="2024"||state.wowClassId!=="demon-hunter"||state.classConfirmed!==true||!Number.isSafeInteger(state.level)||state.level<3||state.level>20)return null;
 const row=selectWowPrivateRows(provider.manifest,state).find(r=>r.level===2);
 if(!row?.choiceItemIds?.includes("wowrgrFightingSt")||!row.choiceItemIds.includes("wowrngVoidWarrio"))return null;
 const parent=verifiedNativeRecord(provider,"wowrgrFightingSt","classes"),record=verifiedNativeRecord(provider,"wowrngVoidWarrio","classes");
 if(!parent||!record)return null;
 const a=Object.values(parent.mechanics?.advancement||{}).find(a=>a.type==="ItemChoice"&&a.configuration?.choices?.["2"]?.count===1);
 const b=Object.values(record.mechanics?.advancement||{}).find(a=>a.type==="ItemChoice"&&a.configuration?.choices?.["2"]?.count===2);
 const c=b?.configuration;
 if(a?.configuration?.pool?.filter(x=>x.uuid==="Compendium.dnd-world-warcraft.classes.Item.wowrngVoidWarrio").length!==1||!c||c.restriction?.level!=="0"||JSON.stringify(c.restriction.list)!=='["class:warlock"]'||c.spell?.prepared!==2||c.spell?.method!=="spell")return null;
 return {n:"wow:wowrngVoidWarrio",label:record.name,d:privateSpellPlainText(record.description),code:"K",count:2,ability:"感知"};
}
// Native UUIDs -> pinned canonical PHB identifiers, source records verified separately.
const EVOKER_CORE_BINDINGS=Object.freeze({"phbsplChromaticO":{"identifier":"chromatic-orb","itemId":"D8Lt2QCRoMnTJys7","level":1},"phbsplDragonsBre":{"identifier":"dragons-breath","itemId":"iPzx4yMEBKqh7cIT","level":2},"phbsplScorchingR":{"identifier":"scorching-ray","itemId":"eRWWPXSkH8M3q1Mh","level":2}});
const EVOKER_SPEC_TABLES=Object.freeze({"evoker.augmentation":"wowsrcAugmentSpe","evoker.devastation":"wowsrcDevastaSpe","evoker.preservation":"wowsrcPreservSpe"});
const EVOKER_TABLE_SOURCE_SHA=Object.freeze({"wowsrcEvokerSpel":"0d19fc192b29417d5b51828b0b94b1ebd28349ee02a47441b24e278b160b635a","wowsrcAugmentSpe":"61f97991bfc323fc2105b75fff307ed98a292890b45f38e9f9ac9edb7ca2602b","wowsrcDevastaSpe":"bf304c5e67947a2fb21f4e9f7854e58f39e99177d1dd59f1f3f1c0e770370479","wowsrcPreservSpe":"c4c41122f218d743494697fb8f776894762e92a5f0cb52e0e3002c8db2d8ebbd"});
export function wowEvokerGrantBinding(provider,state){
 if(provider?.ok!==true||state?.ruleset!=="2024"||state.wowClassId!=="evoker"||state.classConfirmed!==true||!Number.isSafeInteger(state.level)||state.level<3||state.level>20||state.subConfirmed!==true)return null;
 const spec=confirmedSpec(state),tableId=EVOKER_SPEC_TABLES[spec];if(!tableId)return null;
 const row=selectWowPrivateRows(provider.manifest,state).find(r=>r.level===3&&r.specializationId===spec);
 const parentId="wowsrcEvokerSpel";
 if(!row?.overrideItemIds?.includes(parentId)||!Array.isArray(row.spellTableItemIds)||row.spellTableItemIds.length!==2||!row.spellTableItemIds.includes(parentId)||!row.spellTableItemIds.includes(tableId))return null;
 const verify=(id,pack)=>{const rec=verifiedNativeRecord(provider,id,pack),proof=provider.manifest.records?.[id];return rec&&proof&&["semantic","mechanics","nativeMapping"].every(k=>proof[k]==="PASS")&&(!EVOKER_TABLE_SOURCE_SHA[id]||rec.sourceSha===EVOKER_TABLE_SOURCE_SHA[id])?rec:null};
 const parent=verify(parentId,"classes"),table=verify(tableId,"classes");if(!parent||!table)return null;
 const choices=Object.values(parent.mechanics?.advancement||{}).filter(a=>a.type==="ItemChoice"&&a.configuration?.choices?.["3"]?.count===1);
 const cfg=choices[0]?.configuration,cp="Compendium.dnd-world-warcraft.classes.Item.";
 if(choices.length!==1||cfg.allowDrops!==false||cfg.choices["3"].replacement!==false||cfg.pool?.length!==3||Object.values(EVOKER_SPEC_TABLES).some(id=>cfg.pool.filter(x=>x.uuid===cp+id).length!==1))return null;
 const grants=Object.values(table.mechanics?.advancement||{}).filter(a=>a.type==="ItemGrant"&&a.level===3);
 const g=grants[0]?.configuration;
 if(grants.length!==1||g.optional!==false||g.spell?.prepared!==2||g.spell?.method!=="spell"||g.spell?.uses?.max!==""||g.spell?.uses?.per!==""||g.spell?.uses?.requireSlot!==false||g.items?.length!==4||g.items.some(x=>x.optional!==false||typeof x.uuid!=="string")||new Set(g.items.map(x=>x.uuid)).size!==4)return null;
 const core=[],privateRecords=[],privateIds=[],pfx="Compendium.dnd-world-warcraft.spells.Item.",phb="Compendium.dnd-players-handbook.spells.Item.";
 for(const item of g.items){
  if(item.uuid.startsWith(phb)){const id=item.uuid.slice(phb.length),binding=EVOKER_CORE_BINDINGS[id];if(!binding)return null;core.push({...binding,nativeReference:id});}
  else if(item.uuid.startsWith(pfx)){const id=item.uuid.slice(pfx.length),rec=verify(id,"spells");if(!rec||!Number.isInteger(rec.mechanics?.level)||rec.mechanics.level<1||rec.mechanics.level>2||rec.mechanics.method!=="spell")return null;privateIds.push(id);privateRecords.push(rec);}
  else return null;
 }
 if(!Array.isArray(row.spellIds)||row.spellIds.length!==privateIds.length||row.spellIds.some(id=>!privateIds.includes(id))||!core.some(x=>x.identifier==="chromatic-orb")||!core.some(x=>x.identifier==="dragons-breath")||(spec==="evoker.devastation")!==core.some(x=>x.identifier==="scorching-ray"))return null;
 return {parent,table,core,privateRecords};
}
const PRIEST_PINS={
wowclcShadowSpel:["bfd153eaa7cd5c1318b0c0c88231aec047ca4f02e6f2d3a7212e4598f341ce8f","c970d4489c83909d5bf3768ad578055201b5b6128de18ac55799785baa7d025d"],
wowclcDiscipSpel:["068c126542b3b0bbe07f7d3599c5ca649ab90add5483543f8d55fb121408d203","f7da3894c366b7099495a12519890614e973562752cbde3a168a26268a6cbb24"],
wowsplShadowWord:["d1c11cdba801cf601521da0a49e97b568d85d3eda037c806c4079eeb10f5d019","126baa1aef5517fd873fc4b0f94892620e889c0e60704aefd7d697af4384ebed"]};
const PRIEST_TABLE={
"priest.shadow":{table:"wowclcShadowSpel",core:["phbsplCrownofMad","phbsplDissonantW","phbsplMindSpike0"],native:["wowsplShadowWord"]},
"priest.discipline":{table:"wowclcDiscipSpel",core:["phbsplArcaneVigo","phbsplGuidingBol","phbsplMagicWeapo","phbsplShieldofFa"],native:[]}};
const PRIEST_CORE={
phbsplCrownofMad:["crown-of-madness","zl8WNV0AvfHufAQ8",2],phbsplDissonantW:["dissonant-whispers","7TnlLsQaf6xyCLkw",1],phbsplMindSpike0:["mind-spike","uFn9eFz1txjgEdl7",2],
phbsplArcaneVigo:["arcane-vigor","5LnZkOFhvz5LEov2",2],phbsplGuidingBol:["guiding-bolt","oDSWFRiXQkUXQ1jf",1],phbsplMagicWeapo:["magic-weapon","1IYqSOm6cn4O6hZA",2],phbsplShieldofFa:["shield-of-faith","G7VWmOcNHsjoBboe",1]};
export function wowPriestGrantBinding(provider,state){
 if(provider?.ok!==true||state?.ruleset!=="2024"||state.wowClassId!=="priest"||state.classConfirmed!==true||state.subConfirmed!==true||!Number.isSafeInteger(state.level)||state.level<3||state.level>20)return null;
 const spec=confirmedSpec(state),cfg=PRIEST_TABLE[spec];if(!cfg)return null;
 const row=selectWowPrivateRows(provider.manifest,state).find(r=>r.level===3&&r.specializationId===spec);
 if(!row?.grantItemIds?.includes(cfg.table)||row.spellTableItemIds?.length!==1||row.spellTableItemIds[0]!==cfg.table||!Array.isArray(row.spellIds)||row.spellIds.length!==cfg.native.length||cfg.native.some(id=>!row.spellIds.includes(id)))return null;
 const verify=(id,pack)=>{const r=verifiedNativeRecord(provider,id,pack),p=provider.manifest.records?.[id],pin=PRIEST_PINS[id];return r&&pin&&r.sourceSha===pin[0]&&r.translationSha===pin[1]&&["semantic","mechanics","nativeMapping"].every(k=>p[k]==="PASS")?r:null;};
 const table=verify(cfg.table,"classes");if(!table)return null;
 const rows=Object.values(table.mechanics?.advancement||{}).filter(a=>a.type==="ItemGrant"&&a.level===3),grant=rows[0],g=grant?.configuration;
 if(rows.length!==1||grant._id!=="MFJrYbkyavjm7NkA"||g?.optional!==false||g.spell?.method!=="spell"||g.spell?.prepared!==2||g.spell?.uses?.max!==""||g.spell?.uses?.per!==""||g.spell?.uses?.requireSlot!==false||!Array.isArray(g.items)||g.items.length!==4||g.items.some(x=>x.optional!==false||typeof x.uuid!=="string")||new Set(g.items.map(x=>x.uuid)).size!==4)return null;
 const expected=[...cfg.core.map(id=>"Compendium.dnd-players-handbook.spells.Item."+id),...cfg.native.map(id=>"Compendium.dnd-world-warcraft.spells.Item."+id)];
 if(expected.some(uuid=>!g.items.some(x=>x.uuid===uuid)))return null;
 const core=cfg.core.map(id=>{const [identifier,itemId,level]=PRIEST_CORE[id];return {identifier,itemId,level,nativeReference:id}}),privateRecords=cfg.native.map(id=>verify(id,"spells"));
 if(privateRecords.some(r=>!r||r.mechanics?.identifier!=="shadow-word-pain"||r.mechanics?.level!==1||r.mechanics?.method!=="spell"))return null;
 return {parent:table,table,core,privateRecords};
}

export function wowPreparedGrants(provider,state){
 const dh=wowDhPreparedGrants(provider,state),rune=wowRuneStrikeBinding(provider,state);
 const evoker=wowEvokerGrantBinding(provider,state),priest=wowPriestGrantBinding(provider,state);return [...dh,...(rune?[privatePreparedSpellGrant(rune.spell,2)]:[]),...(evoker?evoker.privateRecords.map(r=>({...privatePreparedSpellGrant(r,3),src:evoker.parent.name})):[]),...(priest?priest.privateRecords.map(r=>({...privatePreparedSpellGrant(r,3),src:"WoW 擴充 · "+priest.table.name})):[]),...Rune.runePreparedRecords(provider,state).map(r=>privatePreparedSpellGrant(r,3))];
}
function resolveNativeResourceMax(record,state,context){
 let expr=record.mechanics?.uses?.max;
 if(typeof expr!=="string")return resolveWowPrivateResourceMax(expr,context);
 let valid=true;
 expr=expr.replace(/@scale\.([a-z0-9_-]+)\.([a-z0-9_-]+)/gi,(_,owner,field)=>{
  if(record.mechanics?.identifier!==owner){valid=false;return "0"}
  const scales=Object.values(record.mechanics?.advancement||{}).filter(a=>a.type==="ScaleValue"&&a.configuration?.identifier===field&&a.configuration?.type==="number");
  if(scales.length!==1){valid=false;return "0"}
  const entries=Object.entries(scales[0].configuration.scale||{}).map(([level,v])=>[Number(level),v?.value]);
  if(!entries.length||entries.some(([level,v])=>!Number.isSafeInteger(level)||level<1||level>20||!Number.isSafeInteger(v))){valid=false;return "0"}
  const eligible=entries.filter(([level])=>level<=state.level).sort((a,b)=>b[0]-a[0]);
  if(!eligible.length){valid=false;return "0"}
  return String(eligible[0][1]);
 });
 if(!valid)return NaN;
 const args=expr.match(/^\s*max\(\s*([^,()]+)\s*,\s*([^,()]+)\s*\)\s*$/);
 if(args)return Math.max(resolveWowPrivateResourceMax(args[1],context),resolveWowPrivateResourceMax(args[2],context));
 return resolveWowPrivateResourceMax(expr,context);
}
function nativeDhResource(provider,state,record,context){
 const row=confirmedDhRow(provider,state);
 if(!row||!row.resourceItemIds?.includes(record.id)||verifiedNativeRecord(provider,record.id,"classes")!==record)return null;
 const max=resolveNativeResourceMax(record,state,{...context,level:state.level});
 if(!Number.isSafeInteger(max)||max<1||max>9999)return null;
 const recovery=record.mechanics?.uses?.recovery;
 const rest=Array.isArray(recovery)&&recovery.some(r=>r.period==="lr"&&r.type==="recoverAll")?"long":"manual";
 // Only explicit full-rest recovery is automated. Other native timing needs separate semantic approval.
 const reactions=Object.values(record.mechanics?.activities||{}).filter(a=>a.activation?.type==="reaction"&&typeof a.activation.condition==="string"&&a.activation.condition.trim()&&a.consumption?.targets?.length===1&&a.consumption.targets[0]?.type==="itemUses"&&String(a.consumption.targets[0]?.value)==="-1");
 return {key:"wow:"+record.id,label:record.name||record.sourceName||record.id,max,rest,record,formula:record.mechanics?.uses?.max,nativeDh:true,conditionalReaction:reactions.length===1,reactionCondition:reactions.length===1?reactions[0].activation.condition:null};
}
const TOTEM_RECORD="wowbrbTotem00000",TOTEM_RESOURCE="wow:"+TOTEM_RECORD,TOTEM_STATE="wowTotem2024";
const TOTEM_PINS=Object.freeze([{"kind":"earth","id":"LgbJdaGYrv7IZo4v","effect":"woweffEarthbind0","side":"enemy","sourceSHA":"6747e4bd8d57890d403ecfc90c61fb6cb5aa359469bac98d4753cac4489ffcd5"},{"kind":"primal","id":"fJ3vmKxDZYbTG92p","effect":"woweffPrimalKnow","side":"ally","sourceSHA":"527282d353f5c9dabf7b5220edf52a6c51d0fff54b9cbd29f41f8843dd9d7d2d"},{"kind":"tremor","id":"TwcTt28lmWEfrHWL","effect":"woweffTremor0000","side":"ally","sourceSHA":"aa09fd6e53b23341f42f4115a5a4c5a1e76bf35fd89d7110171ca960f348abef"},{"kind":"wind","id":"cOLNVLDRwolPBv7x","effect":"woweffWindRush00","side":"ally","sourceSHA":"9977d2ca034090c821a1f23ab61330c417c559abdefc7a4211212652d9a787f0"}]);
export function wowTotemBinding(provider,state){
 if(provider?.ok!==true||state?.ruleset!=="2024"||state.wowClassId!=="shaman"||state.classConfirmed!==true||state.subConfirmed!==true||!["shaman.elemental","shaman.enhancement","shaman.restoration"].includes(state.wowSpecializationId)||!Number.isSafeInteger(state.level)||state.level<3||state.level>20)return null;
 const row=selectWowPrivateRows(provider.manifest,state).find(x=>x.level===3&&x.specializationId===state.wowSpecializationId),p=provider.manifest.records?.[TOTEM_RECORD],r=verifiedNativeRecord(provider,TOTEM_RECORD,"classes");
 if(!r||!row?.overrideItemIds?.includes(TOTEM_RECORD)||!row.resourceItemIds?.includes(TOTEM_RECORD)||r.sourceSha!=="c3f5dac465c21cbc32d021a4d3e6aac7b924031507f65a08577995efd839e8b0"||r.translationSha!=="4798eef76cc633e83d580c44f1e1f58c7e24a2f25ad9d0439cd1a4aec61b9ace"||["semantic","mechanics","nativeMapping"].some(k=>p[k]!=="PASS"))return null;
 const m=r.mechanics,aa=m?.activities,plant=aa?.UQHePWsDJEVsLudH,recover=aa?.["0Ew0ti1BlR7LZxUu"],use=m?.uses;
 if(use?.max!=="1"||use.recovery?.length!==1||use.recovery[0].period!=="lr"||use.recovery[0].type!=="recoverAll"||plant?.activation?.type!=="bonus"||plant?.duration?.units!=="minute"||plant.duration.value!=="1"||plant?.range?.units!=="ft"||plant.range.value!=="10"||plant.profiles?.length!==1||plant.profiles[0].uuid!=="Compendium.dnd-world-warcraft.actors.Actor.wowconTotem00000"||plant.consumption?.targets?.length!==0)return null;
 const cost=recover?.consumption?.targets;if(recover?.activation?.type!==""||cost?.length!==2||cost[0].type!=="itemUses"||cost[0].value!=="-1"||cost[0].target!==""||cost[1].type!=="itemUses"||cost[1].value!=="1"||cost[1].target!=="feat:rage")return null;
 const options=[];
 for(const pin of TOTEM_PINS){const x=aa?.[pin.id],c=x?.consumption?.targets;
  if(x?._id!==pin.id||x.activation?.type!=="special"||x.activation.condition!=="At the end of your turn while the totem is placed"||x.duration?.units!=="round"||x.duration.expiry!=="sourceEnd"||x.duration.value!=="1"||x.target?.template?.units!=="ft"||x.target.template.type!=="radius"||x.target.template.size!=="30"||x.target.affects?.type!==pin.side||x.effects?.length!==1||x.effects[0].uuid!=="Compendium.dnd-world-warcraft.effects.ActiveEffect."+pin.effect||!Array.isArray(c)||c.length!==(pin.kind==="primal"?1:0)||pin.kind==="primal"&&(c[0].type!=="itemUses"||c[0].value!=="1"||c[0].target!==""))return null;
  const label=r.translationFields?.["activityName_"+pin.id],description=r.translationFields?.["activityDescription_"+pin.id];if(typeof label!=="string"||!label||typeof description!=="string"||!description)return null;
  options.push({...pin,label,description});
 }
 return {record:r,options};
}
function totemIdentity(provider,state){return {characterId:state.id,campaignId:provider.campaignId,revision:provider.revision,manifestSha:provider.manifestSha,contentBundleSha:provider.contentBundleSha,sourceSnapshotSha:provider.sourceSnapshotSha,specializationId:state.wowSpecializationId}}
export function wowTotemState(provider,state){
 const b=wowTotemBinding(provider,state);if(!b||!state?.play)return null;
 const identity=totemIdentity(provider,state);if(Object.values(identity).some(x=>x==null||x===""))return null;
 const raw=state.play[TOTEM_STATE],used=state.play.res?.[TOTEM_RESOURCE]??0,max=state.play.resMax?.[TOTEM_RESOURCE]??1;
 if(!Number.isSafeInteger(used)||used<0||used>1||max!==1)return null;
 if(raw==null)return {identity,active:null,pulse:null,used,b};
 const same=Object.keys(identity).every(k=>raw.identity?.[k]===identity[k])&&Object.keys(raw.identity||{}).length===Object.keys(identity).length;
 const validKind=k=>b.options.some(x=>x.kind===k);
 if(!same||Object.keys(raw).length!==3||raw.active!==null&&(!raw.active||Object.keys(raw.active).length!==2||!validKind(raw.active.kind)||!Number.isSafeInteger(raw.active.rounds)||raw.active.rounds<1||raw.active.rounds>10)||raw.pulse!==null&&(!raw.pulse||Object.keys(raw.pulse).length!==1||!validKind(raw.pulse.kind)))return null;
 return {identity,active:raw.active,pulse:raw.pulse,used,b};
}
export function wowTotemAction(provider,state,action,kind,resources=[],confirmed=false){
 const q=wowTotemState(provider,state);if(!q||confirmed!==true||!state.play.res||!state.play.resMax)return false;
 let {active,pulse,used}=q;
 if(action==="plant"){
  if(!q.b.options.some(x=>x.kind===kind)||kind==="primal"&&used!==0)return false;
  if(kind==="primal")used=1;active={kind,rounds:10};
 }else if(action==="destroy"){if(!active)return false;active=null;}
 else if(action==="turnEnd"){if(!active&&!pulse)return false;pulse=active?{kind:active.kind}:null;active=active&&active.rounds>1?{kind:active.kind,rounds:active.rounds-1}:null;}
 else if(action==="recover"){
  const rage=resources.find(x=>x.k==="rage"),max=state.play.resMax.rage??rage?.max,u=state.play.res.rage??0;
  if(used!==1||!rage||!Number.isSafeInteger(max)||max<1||!Number.isSafeInteger(u)||u<0||u>=max)return false;
  state.play.res.rage=u+1;used=0;
 }else return false;
 state.play.res[TOTEM_RESOURCE]=used;state.play.resMax[TOTEM_RESOURCE]=1;
 state.play[TOTEM_STATE]={identity:q.identity,active,pulse};return true;
}
export function wowTotemRestResource(provider,state){
 const q=wowTotemState(provider,state);return q?[{k:TOTEM_RESOURCE,label:q.b.options.find(x=>x.kind==="primal").label,max:1,fixedMax:true,rest:"long"}]:[];
}
export function wowTotemClear(state){if(state?.play?.[TOTEM_STATE]!=null){state.play[TOTEM_STATE]=null;return true}return false}
function renderWowTotem(root,provider,state,bridge){
 const host=root?.querySelector?.("#playStatusBody");if(!host)return;host.querySelector("#wowTotemRuntime")?.remove();const q=wowTotemState(provider,state);if(!q)return;
 const node=root.createElement("section");node.id="wowTotemRuntime";node.className="ps-feature-library";
 const add=(tag,label)=>{const e=root.createElement(tag);e.textContent=label;node.append(e);return e};
 add("h3",q.b.record.name);add("p","小型物件｜AC 10｜HP 1｜距離 10 呎｜發散 30 呎");
 add("p",q.active?q.b.options.find(x=>x.kind===q.active.kind).label+"｜剩餘 "+q.active.rounds+" 輪（由玩家依實際回合推進）":"目前無圖騰");
 add("p","原初知識圖騰剩餘 "+(1-q.used)+"／1");
 const note=add("p","脈衝由 GM 確認戰場範圍與目標；本機不替其他角色修改速度、技能或狀態。");
 if(q.pulse){const opt=q.b.options.find(x=>x.kind===q.pulse.kind);add("p","最近脈衝："+opt.label+"｜"+privateSpellPlainText(opt.description));}
 const current=()=>bridge.isCurrentProvider?.()!==false&&bridge.getState?.()===state&&host.querySelector("#wowTotemRuntime")===node;
 const button=(label,action,kind,disabled,question)=>{const x=add("button",label);x.type="button";x.dataset.wowTotemAction=action;x.dataset.wowTotemKind=kind||"";x.disabled=disabled;
 x.addEventListener("click",()=>{if(!current()||!root.defaultView?.confirm?.(question))return;const before=bridge.snapshotResource?.();if(!wowTotemAction(provider,state,action,kind,bridge.classResources?.()||[],true))return;bridge.recordResource?.(before,label);bridge.save?.();bridge.renderPlay?.();});};
 for(const opt of q.b.options)button(opt.label,"plant",opt.kind,opt.kind==="primal"&&q.used===1,"確認使用附贈動作，於 10 呎內可見且未占據的地面設置？原圖騰將消失。");
 button("圖騰消失／被摧毀","destroy",null,!q.active,"確認圖騰已結束或 HP 降為 0？");
 button("自身回合結束：推進脈衝","turnEnd",null,!q.active&&!q.pulse,"確認自己的回合實際結束？若圖騰仍在場，GM 判定本次脈衝目標。");
 const rage=(bridge.classResources?.()||[]).find(r=>r.k==="rage"),max=state.play.resMax?.rage??rage?.max,used=state.play.res?.rage??0;
 button("消耗一次狂暴恢復原初知識圖騰","recover",null,q.used!==1||!rage||!Number.isSafeInteger(max)||!Number.isSafeInteger(used)||used>=max,"確認消耗一次狂暴使用次數（無須動作）？");
 host.append(node);
}
export function numericWowPrivateResources(provider,state,context={}){
 const projection=buildWowPrivateProjection(provider,state);
 if(!projection)return [];
 const rows=projection.resources.filter(record=>record.id!==TOTEM_RECORD).map(record=>{
  if(state?.wowClassId==="demon-hunter")return nativeDhResource(provider,state,record,context);
  const uses=record?.mechanics?.uses,maxRaw=uses?.max;
  const max=resolveWowPrivateResourceMax(maxRaw,context);
  if(!Number.isFinite(max)||max<=0)return null;
  const recoveryRaw=JSON.stringify(uses?.recovery||record?.mechanics?.recovery||"").toLowerCase();
  const rest=/sr|short/.test(recoveryRaw)?"short":/lr|long|day/.test(recoveryRaw)?"long":"manual";
  return {key:"wow:"+record.id,label:record.name||record.sourceName||record.id,max:Math.max(1,Math.floor(max)),rest,record,formula:typeof maxRaw==="string"?maxRaw:null};
 }).filter(Boolean);
 const rune=wowRuneStrikeBinding(provider,state);
 if(rune)rows.push({key:"wow:wowsplRuneStrike:free",label:rune.spell.name+"（免法術位）",max:1,rest:"long",record:rune.parent,nativeFreeSpell:true});
 return rows;
}
function privateSpellPlainText(raw){
 return String(raw||"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
}
export function wowDhPreparedGrants(provider,state){
 const row=confirmedDhRow(provider,state),ids=row?.spellIds,tables=row?.spellTableItemIds;
 if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||!Array.isArray(tables)||!tables.length)return [];
 const tableRecords=tables.map(id=>verifiedNativeRecord(provider,id,"classes"));if(tableRecords.some(r=>!r))return [];
 const prefix="Compendium.dnd-world-warcraft.spells.Item.",granted=[];
 for(const table of tableRecords)for(const a of Object.values(table.mechanics?.advancement||{})){
  if(a.type!=="ItemGrant"||a.level!==row.level||a.configuration?.spell?.prepared!==2)continue;
  const cfg=a.configuration;
  if(cfg.optional!==false||cfg.spell?.method!=="spell"||!Array.isArray(cfg.items)||cfg.items.some(i=>i.optional!==false||typeof i.uuid!=="string"||!i.uuid.startsWith(prefix)))return [];
  granted.push(...cfg.items.map(i=>i.uuid.slice(prefix.length)));
 }
 if(new Set(granted).size!==granted.length||granted.length!==ids.length||ids.some(id=>!granted.includes(id)))return [];
 const spells=ids.map(id=>verifiedNativeRecord(provider,id,"spells"));
 if(spells.some(r=>!r||!Number.isInteger(r.mechanics?.level)||r.mechanics.level<0||r.mechanics.level>9||r.mechanics.method!=="spell"||typeof r.name!=="string"||!r.name.trim()))return [];
 return spells.map(r=>privatePreparedSpellGrant(r,row.level));
}
function wowOriginPrivateSpellGrants(provider,state){
 if(provider?.ok!==true||state?.ruleset!=="2024"||!state.wowClassId||!Number.isSafeInteger(state.level)||state.level<1||state.level>20)return [];
 const o=provider.manifest?.originContract?.rows?.find(r=>r.id===state.spChoices?.wowOriginId),d=provider.contentBundle?.originCatalogue?.rows?.[o?.id],q=o?.branchRestriction,ability=state.spChoices?.eCast;
 if(o?.nativeAdapter!=="elf-private-v1"||!q||state.sp!==d||state.spChoices.eLine!==q.value||!["int","wis","cha"].includes(ability))return [];
 const rows=provider.contentBundle.originCatalogue.grants.filter(g=>g.species==="elf"&&g.branch===q.branch&&g.characterLevel<=state.level&&g.binding.kind==="WOW_PRIVATE_SPELL"&&g.binding.providerIntegration==="SOURCE_BOUND_CANDIDATE");
 return rows.map(g=>{const r=provider.contentBundle.originCatalogue.privateSpellRecords?.[g.binding.itemId];if(!r||r.sourceRecordSHA!==g.binding.sourceRecordSHA||r.translationBodySHA!==g.binding.translationBodySHA||r.mechanics.level!==g.rank)return null;const x=privatePreparedSpellGrant(r,g.characterLevel),ab={int:"智力",wis:"感知",cha:"魅力"}[ability],note=(g.freeLongRest?"每長休免費一次；也可用法術位；":"")+"施法屬性："+ab;return {...x,src:"WoW 物種 · "+d.wowDisplayName,note,originNote:note,ability,wowOriginGrantKey:g.grantKey,wowOriginFree:g.freeLongRest,d:(r.displayMeta?.trigger?r.displayMeta.trigger+" ":"")+x.d,meta:{...x.meta,range:r.displayMeta?.range||x.meta.range,dur:r.displayMeta?.dur||x.meta.dur}}}).filter(Boolean);
}
function privatePreparedSpellGrant(r,at){
  const m=r.mechanics;
  const school={evo:"塑能",nec:"死靈",trs:"變化",abj:"防護",con:"咒法",div:"預言",enc:"惑控",ill:"幻術"}[m.school]||"";
  const time={action:"動作",bonus:"附贈動作",reaction:"反應"}[m.activation?.type]||"";
  const range=m.range?.units==="self"?"自身":m.range?.units==="ft"&&/^\d+$/.test(String(m.range.value))?m.range.value+" 呎":"";
  const dur=m.duration?.units==="inst"?"即效":"";
  const props=Array.isArray(m.properties)?m.properties:[];
  const comp=[props.includes("vocal")?"聲（V）":"",props.includes("somatic")?"勢（S）":"",props.includes("material")?"材（M）":""].filter(Boolean).join("、");
  return {n:"wow:"+r.id,wowPrivateId:r.id,displayName:r.name,lv:m.level,mode:"prepared",src:"WoW 擴充",at,countsAgainstPreparation:false,d:privateSpellPlainText(r.description),con:props.includes("concentration"),rit:props.includes("ritual"),meta:{school,time,range,dur,comp,identifier:m.identifier,fvttItemId:r.id}};
}
export function wowDhRestResources(provider,state,context={}){
 return numericWowPrivateResources(provider,state,context).filter(r=>(r.nativeDh||r.nativeFreeSpell)&&r.rest==="long"&&state.play?.resMax?.[r.key]===r.max&&Number.isSafeInteger(state.play?.res?.[r.key])&&state.play.res[r.key]>=0&&state.play.res[r.key]<=r.max).map(r=>({k:r.key,label:r.label,max:r.max,rest:"long"}));
}

function classLabel(meta,state){
  const row=meta?.classes?.find(x=>x.id===state?.wowClassId);
  return row?row.zh+" · "+row.en:(state?.wowClassId||"WoW");
}
function specLabel(meta,state){
  const row=meta?.specializations?.find(x=>x.id===state?.wowSpecializationId);
  return row?row.zh+" · "+row.en:"";
}
function cards(records,kind){
  return (records||[]).map(record=>
    '<details class="subclass-preview-tier wow-private-record" data-wow-private-kind="'+safe(kind)+
    '" data-wow-private-record="'+safe(record.id)+'"><summary><b>'+
    safe(record.name||record.sourceName||record.id)+'</b></summary>'+
    '<div class="subclass-preview-items"><div class="subclass-feature-row">'+
    '<div class="subclass-feature-body">'+body(record)+'</div></div></div></details>'
  ).join("");
}
export function renderWowHeroClassStarts(root,provider,meta,state,bridge={}){
  const grid=root?.querySelector?.("#classGrid");if(!grid)return;
  root.querySelector("#wowHeroStartControls")?.remove();
  if(state?.ruleset!=="2024"||state?.classConfirmed)return;
  const rows=(provider?.manifest?.classes||[]).filter(row=>Number(row.minLevel)>1);
  if(!rows.length)return;
  const box=root.createElement("section");box.id="wowHeroStartControls";
  box.className="pb-info";box.setAttribute("aria-label","WoW 英雄職業起始等級");
  box.innerHTML='<b>英雄職業起始</b><div class="actions">'+rows.map(row=>{
    const cls=meta?.classes?.find(x=>x.id===row.id),label=cls?cls.zh+" · "+cls.en:row.id;
    return '<button type="button" data-wow-hero-start="'+safe(row.id)+'">'+
      safe(label)+'｜以 Lv'+Number(row.minLevel)+' 起始</button>';
  }).join("")+'</div><small>不降低官方最低等級；死亡騎士／惡魔獵人的 Lv1–2 GM waiver 仍走獨立授權 Gate。</small>';
  box.addEventListener("click",event=>{
    const button=event.target.closest?.("[data-wow-hero-start]");if(!button)return;
    const row=rows.find(x=>x.id===button.dataset.wowHeroStart);if(!row)return;
    const card=grid.querySelector('[data-wow-class-id="'+CSS.escape(row.id)+'"]');
    const current=bridge.getState?.();if(!card||typeof card._commitClass!=="function"||!current)return;
    const cls=meta?.classes?.find(x=>x.id===row.id),label=cls?cls.zh+" · "+cls.en:row.id;
    const win=root.defaultView;
    if(win?.confirm&&!win.confirm("確定以 "+label+" Lv"+row.minLevel+" 建立角色？\n\n這會遵守官方最低起始等級，不會解鎖 Lv1–2。"))return;
    card._commitClass();
    const next=bridge.getState?.();if(!next?.cls)return;
    next.wowClassId=row.id;next.wowSpecializationId=null;
    next.level=Math.max(Number(row.minLevel)||3,Number(next.level)||1);
    next.classLevels={[next.cls.n]:next.level};
    next.classConfirmed=true;next.sub=null;next.subConfirmed=false;
    bridge.renderClasses?.();bridge.renderLevel?.();bridge.update?.();bridge.save?.();
  });
  grid.after(box);
}

export function renderWowPrivateProgression(root,provider,meta,state){
  const host=root?.querySelector?.("#lvlBody");if(!host)return;
  host.querySelector("#wowPrivateProjection")?.remove();
  const x=buildWowPrivateProjection(provider,state);if(!x)return;
  const groups=[
    ["能力",x.grants],["WoW 覆寫",x.overrides],
    ["職業資源",x.resources],["職業選項",x.choices],
  ].filter(([,list])=>list.length);
  if(!groups.length)return;
  const node=root.createElement("section");node.id="wowPrivateProjection";
  node.className="subclass-preview";node.setAttribute("aria-label","WoW 私人職業進程");
  const scope=confirmedSpec(state)?specLabel(meta,state):
    "尚未選專精 · 僅顯示所有專精共同內容";
  node.innerHTML='<div class="subclass-preview-heading">'+safe(classLabel(meta,state))+
    ' · Lv1–'+Math.min(3,Number(state.level)||1)+' 私人規則投影</div>'+
    '<p class="subclass-preview-help">'+safe(scope)+
    '。核心 2024 HP、熟練、法術位與通用機制仍由原 Creator 引擎計算。</p>'+
    groups.map(([label,list])=>'<details class="subclass-preview-tier" open>'+
      '<summary><b>'+label+'</b>　'+list.length+' 筆</summary>'+
      '<div class="subclass-preview-items">'+cards(list,label)+'</div></details>').join("");
  const ctl=host.querySelector(".lvl-ctl");
  if(ctl?.nextSibling)host.insertBefore(node,ctl.nextSibling);else host.prepend(node);
}
export function renderWowPrivateSpells(root,provider,state){
  const host=root?.querySelector?.("#spellBody");if(!host)return;
  host.querySelector("#wowPrivateSpellProjection")?.remove();
  const x=buildWowPrivateProjection(provider,state);if(!x?.spells?.length)return;
  const canonicalIds=new Set(wowPreparedGrants(provider,state).map(g=>g.wowPrivateId));
  const spells=x.spells.filter(r=>!canonicalIds.has(r.id));if(!spells.length)return;
  const node=root.createElement("section");node.id="wowPrivateSpellProjection";
  node.className="subclass-preview";node.setAttribute("aria-label","WoW 私人法術");
  node.innerHTML='<div class="subclass-preview-heading">WoW 官方職業／專精法術映射</div>'+
    '<p class="subclass-preview-help">依目前 Lv1–'+Math.min(3,Number(state.level)||1)+
    ' progression 顯示私人來源法術；不會錯寫成 PHB 核心法術或擅自改變準備數量。</p>'+
    '<div class="spell-grid">'+spells.map(record=>
      '<div class="spell-chip inbook granted-spell-chip" data-wow-private-spell="'+safe(record.id)+'">'+
      '<span class="sn"><span style="color:var(--leaf)">❧ '+
      safe(record.name||record.sourceName||record.id)+'</span>'+
      '<span class="tags">WoW 私人來源</span></span>'+
      '<span class="sd">'+body(record)+'</span></div>').join("")+'</div>';
  host.prepend(node);
}
export function renderWowPrivateRunResources(root,provider,state,bridge={}){
  const host=root?.querySelector?.("#playStatusBody");if(!host)return;
  host.querySelector("#wowPrivateRunResources")?.remove();
  const rows=numericWowPrivateResources(provider,state,bridge.resourceContext?.()||{});if(!rows.length)return;
  state.play=state.play||{};state.play.res=state.play.res||{};state.play.resMax=state.play.resMax||{};
  const node=root.createElement("section");node.id="wowPrivateRunResources";
  node.className="ps-feature-library";node.setAttribute("aria-label","WoW 私人職業資源");
  node.innerHTML='<div class="ps-feature-group-title">WoW 私人職業資源</div>'+
    rows.map(row=>{
      state.play.resMax[row.key]=row.max;
      const previous=state.play.res[row.key];
      const invalid=previous!==undefined&&(!Number.isSafeInteger(previous)||previous<0);
      const used=invalid?row.max:Math.min(row.max,previous??0);
      if(!invalid)state.play.res[row.key]=used;
      return '<div class="ps-resource-entry" data-wow-private-resource="'+safe(row.key)+'">'+
        '<div class="ps-counter"><div><div class="ps-counter-name">'+safe(row.label)+
        '</div><div class="ps-counter-info">已使用 '+used+' / '+row.max+'</div></div>'+
        '<div class="ps-count">剩餘 '+(row.max-used)+'</div>'+
        '<div class="ps-counter-help ps-resource-hint"><div><b>效果：</b>'+
        body(row.record)+'</div><div><b>恢復：</b>'+
        safe(row.rest==="short"?"依來源短休／長休恢復":row.rest==="long"?"依來源長休恢復":"依來源規則手動恢復")+
        '</div></div><div class="ps-counter-actions">'+
        '<button type="button" data-wow-res-delta="1" data-wow-res-key="'+safe(row.key)+
        '" '+(invalid||used>=row.max?"disabled":"")+'>消耗 −1</button>'+
        '<button type="button" data-wow-res-delta="-1" data-wow-res-key="'+safe(row.key)+
        '" '+(invalid||used<=0||row.nativeFreeSpell||(row.nativeDh&&!row.conditionalReaction)?"disabled":"")+'>'+(row.conditionalReaction?'條件反應恢復 ＋1':'恢復 ＋1')+'</button></div></div></div>';
    }).join("");
  const renderedPlay=state.play,renderedRes=state.play.res;
  node.addEventListener("click",event=>{
    const button=event.target.closest?.("[data-wow-res-delta]");
    if(!button||button.disabled||host.querySelector("#wowPrivateRunResources")!==node)return;
    if(bridge.isCurrentProvider?.()===false||typeof bridge.getState==="function"&&bridge.getState()!==state)return;
    if(state.play!==renderedPlay||state.play.res!==renderedRes)return;
    const {wowResKey:key,wowResDelta:delta}=button.dataset;
    if(delta!=="1"&&delta!=="-1")return;
    const displayed=rows.find(x=>x.key===key);if(!displayed)return;
    const row=numericWowPrivateResources(provider,state,bridge.resourceContext?.()||{}).find(x=>x.key===key);
    if(!row||row.max!==displayed.max||!Number.isSafeInteger(row.max))return;
    const used=state.play.res[key];if(!Number.isSafeInteger(used)||used<0||used>row.max)return;
    const next=used+(delta==="1"?1:-1);if(next<0||next>row.max)return;
    if(row.nativeFreeSpell&&(delta==="-1"||!root.defaultView?.confirm?.("確認已符合符文打擊的施法觸發條件，並使用本次免法術位施法？")))return;
    if(row.nativeDh&&delta==="-1"&&(!row.conditionalReaction||!root.defaultView?.confirm?.("確認符合來源觸發條件，且本次使用反應？\n"+row.reactionCondition)))return;
    const before=bridge.snapshotResource?.();
    state.play.res[key]=next;state.play.resMax[key]=row.max;
    bridge.recordResource?.(before,delta==="1"?"職業資源消耗":"職業資源恢復");
    bridge.save?.();bridge.renderPlay?.();
  });
  host.append(node);
}
export function renderWowPrivateIdentity(root,meta,state,bridge={}){
  const host=root?.querySelector?.("#finalSheet .fs-id");if(!host)return;
  host.querySelector(".wow-private-identity")?.remove();
  if(!state?.wowClassId)return;
  const span=root.createElement("span");span.className="wow-private-identity";
  span.textContent=" · WoW "+classLabel(meta,state)+(confirmedSpec(state)?" / "+specLabel(meta,state):"");
  const origin=bridge.originContext?.();if(origin)span.textContent+=" · WoW "+origin.name+(origin.pendingChoice?"｜待選出身":origin.organization?"｜"+origin.organization+" 起始聲望 "+origin.startingRenown:"｜無指定起始聲望");
  host.append(span);
}
const VAMP_KEY="wowVampiricBlood2024";
function vampBinding(provider,state){
 if(provider?.ok!==true||!Rune.wowRuneCompositePair(provider)||state?.ruleset!=="2024"||!["death-knight.blood","death-knight.frost","death-knight.unholy"].includes(state.wowSpecializationId)||state.wowClassId!=="death-knight"||state.classConfirmed!==true||state.subConfirmed!==true||!state.id||!Number.isSafeInteger(state.level)||state.level<3||state.level>20)return null;
 if(!Rune.runeBinding(provider,state))return null;
 const r=verifiedNativeRecord(provider,"wowsplVampirBloo","spells"),m=r?.mechanics,e=r?.nativeEffects?.find(x=>x._id==="WBd5rSakuCfjn3n6"),c=e?.system?.changes,a=m?.activities?.["25oc8fAS6ElQWykj"],h=m?.activities?.DBS2tItgwa48wZd7;
 if(!r||m.level!==1||m.activation?.type!=="action"||m.duration?.units!=="minute"||m.duration?.value!=="1"||e?.type!=="base"||e.transfer!==false||e.disabled!==false||e.duration?.value!==1||e.duration?.units!=="minutes"||e.duration?.expired!==false||e.system?.conditions!=="{}"||c?.length!==1||c[0].key!=="system.attributes.hp.tempmax"||c[0].type!=="add"||c[0].value!==10||c[0].phase!=="initial"||c[0].conditions!=="{}"||a?.type!=="utility"||a.consumption?.spellSlot!==true||!a.effects?.some(x=>x._id===e._id)||h?.type!=="heal"||h.consumption?.spellSlot!==false||h.healing?.number!==1||h.healing?.denomination!==6||h.healing?.scaling?.number!==1)return null;
 return {name:r.name,recordId:r.id,effectId:e._id};
}
function vampIdentity(provider,state,b){
 return {characterId:state.id,specializationId:state.wowSpecializationId,recordId:b.recordId,effectId:b.effectId,campaignId:provider.campaignId,revision:provider.revision,manifestSha:provider.manifestSha,bundleSha:provider.contentBundleSha};
}
export function wowVampiricBloodState(provider,state){
 const b=vampBinding(provider,state),x=state?.play?.[VAMP_KEY];if(!b||!x)return null;
 const expected=vampIdentity(provider,state,b);if(Object.keys(x).length!==Object.keys(expected).length+1||Object.entries(expected).some(([k,v])=>v===undefined||x[k]!==v)||!Number.isSafeInteger(x.slot)||x.slot<1||x.slot>9)return null;
 return {amount:10,slot:x.slot,label:b.name};
}
export function wowStartVampiricBlood(provider,state,key,slots,confirmed){
 const b=vampBinding(provider,state),pl=state?.play;if(!b||!pl||confirmed!==true||Rune.runeInscription(provider,state)?.rune!=="blood"||wowVampiricBloodState(provider,state)||pl[VAMP_KEY]!=null||!/^l[1-9]$/.test(key))return false;
 const row=slots.find(x=>x.key===key),spent=state.slotsUsed?.[key]??0;
 if(!row||!Number.isSafeInteger(row.max)||row.max<1||!Number.isSafeInteger(spent)||spent<0||spent>=row.max||!Number.isSafeInteger(pl.hpMax)||pl.hpMax<1||!Number.isSafeInteger(pl.hp)||pl.hp<0||pl.hp>pl.hpMax||!Number.isSafeInteger(pl.hpMax+10))return false;
 const identity=vampIdentity(provider,state,b);if(Object.values(identity).some(v=>v===undefined))return false;
 state.slotsUsed=state.slotsUsed||{};state.slotsUsed[key]=spent+1;pl[VAMP_KEY]={...identity,slot:Number(key.slice(1))};
 // Set the current calculated max before core sync, never heal or grant temporary HP on cast.
 pl.hpMax+=10;return true;
}
export function wowClearVampiricBlood(state){
 if(!state?.play||state.play[VAMP_KEY]==null)return false;
 state.play[VAMP_KEY]=null;return true;
}
export function wowVampiricHealing(provider,state,amount,roll,maxHP){
 const x=wowVampiricBloodState(provider,state),hp=state?.play?.hp;
 if(!x||!Number.isSafeInteger(hp)||!Number.isSafeInteger(maxHP)||hp<0||hp>=maxHP||!Number.isSafeInteger(amount)||amount<1||!Number.isSafeInteger(roll)||roll<x.slot||roll>x.slot*6)return null;
 return Math.min(maxHP,hp+amount+roll);
}
function renderVampiricBlood(root,provider,state,bridge){
 const host=root?.querySelector?.("#playStatusBody");if(!host)return;
 host.querySelector("#wowVampiricBlood")?.remove();const b=vampBinding(provider,state);if(!b)return;
 const active=wowVampiricBloodState(provider,state);if(!active&&state.play?.[VAMP_KEY]==null&&Rune.runeInscription(provider,state)?.rune!=="blood")return;const node=root.createElement("section");node.id="wowVampiricBlood";node.className="ps-feature-library";
 const title=root.createElement("div");title.className="ps-feature-group-title";title.textContent=b.name;node.append(title);
 const note=root.createElement("p");note.textContent=active?"生命值上限 +10；原施法 "+active.slot+" 環。每次實際治療會要求輸入額外 "+active.slot+"d6 的骰值。持續 1 分鐘；由 GM 確認期限，已到期或時間不確定請先解除。":"僅在 GM 確認近戰武器已合法刻印鮮血符文、血族之裔確實準備時施放。施放只增加上限，不恢復生命值、不給予暫時 HP。";node.append(note);
 const current=()=>bridge.isCurrentProvider?.()===true&&bridge.getState?.()===state&&node.isConnected;
 function button(text,attr,value,fn){const x=root.createElement("button");x.type="button";x.textContent=text;x.dataset[attr]=value;x.addEventListener("click",fn);node.append(x);}
 function done(before,label){bridge.recordResource?.(before,label);bridge.save?.();bridge.update?.();bridge.renderPlay?.();}
 if(active||state.play?.[VAMP_KEY]!=null){button("解除血族之裔（到期或時間不確定）","wowVampEnd","1",()=>{if(!current())return;const before=bridge.snapshotResource?.();if(wowClearVampiricBlood(state))done(before,"血族之裔解除");});}
 else for(const row of bridge.slots?.()||[]){if(!/^l[1-9]$/.test(row.key)||!Number.isSafeInteger(row.max)||Number(state.slotsUsed?.[row.key]||0)>=row.max)continue;
 button("施放並消耗 "+row.label,"wowVampStart",row.key,()=>{if(!current()||!root.defaultView?.confirm?.("GM 確認武器已合法刻印鮮血符文、血族之裔確實準備，且本次合法施放並開始一分鐘效果？"))return;const before=bridge.snapshotResource?.();if(wowStartVampiricBlood(provider,state,row.key,bridge.slots?.()||[],true))done(before,"血族之裔施放");});}
 host.append(node);
}


function renderRuneControls(root,provider,state,bridge){
 const host=root?.querySelector?.("#playStatusBody");if(!host)return;
 host.querySelector("#wowRuneControls")?.remove();const binding=Rune.runeBinding(provider,state),x=Rune.runeState(provider,state);if(!binding||!x)return;
 const node=root.createElement("section");node.id="wowRuneControls";node.className="ps-feature-library";
 const add=(tag,t)=>{const el=root.createElement(tag);el.textContent=t;node.append(el);return el};
 add("h4","符文鍛造");
 const i=Rune.runeInscription(provider,state),labels={blood:"鮮血符文",frost:"冰霜符文",unholy:"邪穢符文"};
 add("p",(x.choice?"已選："+labels[x.choice]:"尚未選擇符文")+"；"+(i?"已刻印："+i.weapon:x.inscribed?"武器欄已變更，須重新辨識原武器":"尚未刻印")+"。");
 add("p","符文與專精分開選擇。完成長休後可刻印或轉移；升級時可替換。必須由 GM 確認實際持有的武器，同名多把不自動判定。");
 const current=()=>bridge.isCurrentProvider?.()===true&&bridge.getState?.()===state&&node.isConnected;
 const cha=()=>bridge.resourceContext?.()?.abilities?.cha;
 const commit=(label,fn)=>{if(!current())return;const before=bridge.snapshotResource?.();if(!fn()){bridge.notify?.("符文條件不足或武器不明確");return;}bridge.recordResource?.(before,label);bridge.save?.();bridge.update?.();bridge.renderSpells?.();bridge.renderPlay?.();};
 const btn=(text,key,fn)=>{const b=add("button",text);b.type="button";b.dataset.wowRuneAction=key;b.addEventListener("click",fn);return b;};
 if(x.choiceLevel<state.level){for(const key of Object.keys(labels).filter(k=>k!==x.choice))btn("選擇 "+labels[key],"choose-"+key,()=>{if(!current()||!root.defaultView.confirm(x.inscribed?"確認本次升級替換原武器刻印，並持有原武器？":"確認本次取得或升級選擇？"))return;commit("符文選擇",()=>Rune.chooseRune(provider,state,key,{confirmed:true,heldSameWeapon:!!x.inscribed,cha:cha()}));});}
 if(x.choice&&x.restOpportunity){
 const sel=add("select","");sel.dataset.wowRuneWeapon="1";for(const w of bridge.runeWeapons?.()||[]){const op=root.createElement("option");op.value=w;op.textContent=w;sel.append(op);}
 btn("刻印／轉移至選定武器","inscribe",()=>{if(!current()||!sel.value||!root.defaultView.confirm("GM 確認本次長休、目前持有選定的近戰武器，並刻印或轉移？"))return;commit("符文刻印",()=>Rune.inscribeRune(provider,state,sel.value,{confirmed:true,held:true,melee:(bridge.runeWeapons?.()||[]).includes(sel.value),cha:cha()}));});
 }
 if(x.inscribed&&!i)btn("重新辨識原武器（不轉移）","reidentify",()=>{if(!current()||!root.defaultView.confirm("GM 確認這是原本刻印的同一把武器，而非同名替代品？"))return;commit("符文武器重新辨識",()=>Rune.reidentifyRune(provider,state,{confirmedSameWeapon:true,melee:(bridge.runeWeapons?.()||[]).includes(x.inscribed.weapon)}));});
 for(const f of Rune.runeEffectFacts(provider,state)){const line=add("p",f.name+"｜"+(f.mode==="WEAPON_MARKER"?"刻印武器標記":f.mode==="MANUAL_CURSE"?"沿用符能的詛咒裁決，不重複扣除":"依持用及傷害來源裁決"));line.dataset.wowRuneEffect=f.id;}
 if(i?.rune==="blood")btn("擊倒敵人：結算暫時 HP","blood-kill",()=>{if(!current()||!root.defaultView.confirm("GM 確認正在持用刻印武器，且本次使敵人降至 0 HP？"))return;commit("鮮血符文",()=>Rune.runeBloodKill(provider,state,{confirmed:true,held:true,enemy:true,reducedToZero:true,cha:cha()}));});
 if(i?.rune==="frost"||i?.rune==="unholy"){
 const form=root.createElement("div");form.dataset.wowRuneDamage="1";node.append(form);const fields={};
 const select=(key,label,opts)=>{const l=root.createElement("label");l.textContent=label+" ";const s=root.createElement("select");s.dataset.runeField=key;for(const [v,t] of opts){const o=root.createElement("option");o.value=v;o.textContent=t;s.append(o);}l.append(s);form.append(l);fields[key]=s};
 select("source","傷害來源",[["","未確認"],["weapon","武器攻擊"],["paladinSpell","聖騎士法術"],["paladinFeature","聖騎士特性"],["other","其他"]]);
 select("damageType","傷害類型",[["","未確認"],["cold","寒冷"],["necrotic","壞死"],["other","其他"]]);
 const yesNo=[["","未確認"],["yes","是"],["no","否"]];
 select("held","持用刻印武器",yesNo);select("hit","命中",yesNo);
 if(i.rune==="frost"){select("lightExtraAttack","輕型屬性額外攻擊",yesNo);select("d4","額外 d4",[["0","未擲"],...Array.from({length:4},(_,j)=>[String(j+1),String(j+1)])]);}
 else{select("firstHitThisTurn","本回合首次命中",yesNo);select("inscribedWeapon","以該刻印武器命中",yesNo);select("heavy","刻印武器具有重型屬性",yesNo);}
 const out=add("output","");out.dataset.wowRuneResult="1";const calculate=btn("確認單次傷害裁決","damage",()=>{if(!current())return;const v=Object.fromEntries(Object.entries(fields).map(([k,e])=>[k,e.value]));if(Object.entries(v).some(([k,x])=>k!=="d4"&&x==="")){out.textContent="請確認條件";return;}
 const e={confirmed:true,source:v.source,damageType:v.damageType,held:v.held==="yes",hit:v.hit==="yes",lightExtraAttack:v.lightExtraAttack==="yes",d4:Number(v.d4),firstHitThisTurn:v.firstHitThisTurn==="yes",inscribedWeapon:v.inscribedWeapon==="yes",heavy:v.heavy==="yes",cha:cha()};
 const r=Rune.runeDamage(provider,state,e);out.textContent=r?(r.ignoreResistance?"忽略相應傷害抗性。":"不忽略抗性。")+(r.extra?" 額外 "+r.extra.amount+" 點"+(r.extra.type==="cold"?"寒冷":"壞死")+"傷害。":" 無額外傷害。"):"條件不足；不套用。";});
 for(const e of Object.values(fields))e.addEventListener("change",()=>{out.textContent=""});
 }
 host.append(node);
}

export function installWowPrivateCreatorProjection({root=document,provider,meta,bridge={}}={}){
  if(!root||!provider?.ok||!meta)return {ok:false,reason:"PRIVATE_PROVIDER_REQUIRED"};
  const state=()=>bridge.isCurrentProvider?.()===false?null:bridge.getState?.();
  const clear=()=>root.querySelectorAll?.('#wowHeroStartControls,#wowPrivateProjection,#wowPrivateSpellProjection,#wowPrivateRunResources,#wowPrivateRunEffects,#wowSelfMovement,#wowTotemRuntime,#wowVampiricBlood,#wowRuneControls,#wowPrivateSheetEffects,.wow-private-identity,[data-wow-private-spell],[data-sheet-spell^="wow:"]').forEach(n=>n.remove());
  const withState=fn=>{const s=state();if(s)fn(s);else clear()};
  const api={
    runeLongRest:p=>p===provider&&bridge.isCurrentProvider?.()===true?Rune.runeLongRest(provider,state(),bridge.resourceContext?.()?.abilities?.cha):false,
    vampiricBlood:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowVampiricBloodState(provider,state()):null,
    vampiricHealing:(p,amount,roll,maxHP)=>p===provider&&bridge.isCurrentProvider?.()!==false?wowVampiricHealing(provider,state(),amount,roll,maxHP):null,
    clearVampiricBlood:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowClearVampiricBlood(state()):false,
    movementBonus:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowActiveMovementBonus(provider,state()):null,
    clearMovement:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowClearSelfMovement(state()):false,
    effectFacts:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowNativeEffectFacts(provider,state()):[],
    originPrivateGrants:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowOriginPrivateSpellGrants(provider,state()):[],
    priestBinding:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowPriestGrantBinding(provider,state()):null,
    fixedGrants:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowPreparedGrants(provider,state()):[],
    evokerBinding:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowEvokerGrantBinding(provider,state()):null,
    styleOption:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowVoidWarriorStyle(provider,state()):null,
    restResources:p=>p===provider&&bridge.isCurrentProvider?.()!==false?[...wowDhRestResources(provider,state(),bridge.resourceContext?.()||{}),...wowTotemRestResource(provider,state())]:[],
    clearTotem:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowTotemClear(state()):false,
    totemState:p=>p===provider&&bridge.isCurrentProvider?.()!==false?wowTotemState(provider,state()):null,
    matchesProvider:p=>p===provider,clear,
    renderClasses:()=>withState(s=>renderWowHeroClassStarts(root,provider,meta,s,bridge)),
    renderLevel:()=>withState(s=>renderWowPrivateProgression(root,provider,meta,s)),
    renderSpells:()=>withState(s=>renderWowPrivateSpells(root,provider,s)),
    renderPlay:()=>withState(s=>{renderWowPrivateRunResources(root,provider,s,bridge);renderWowNativeEffectFacts(root,provider,s,"#playStatusBody","wowPrivateRunEffects",false,bridge);renderWowSelfMovement(root,provider,s,bridge);renderVampiricBlood(root,provider,s,bridge);renderRuneControls(root,provider,s,bridge);renderWowTotem(root,provider,s,bridge);}),
    renderFinal:()=>withState(s=>{renderWowPrivateIdentity(root,meta,s,bridge);renderWowNativeEffectFacts(root,provider,s,"#finalSheet .fs-id","wowPrivateSheetEffects",true);}),
    renderAll(){this.renderClasses();this.renderLevel();this.renderSpells();this.renderPlay();this.renderFinal();},
  };
  api.renderAll();
  return {ok:true,...api};
}
