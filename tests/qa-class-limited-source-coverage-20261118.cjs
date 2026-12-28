"use strict";
// Source-of-truth reverse coverage: a successful counter test must not conceal
// finite-use features that were never added to the tracker projection.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.SOURCE_ROOT||process.cwd();
const raw=fs.readFileSync(path.join(root,"assets/data/feature-5r-full-rules.js"),"utf8");
const prefix="window.ZIZI_5R_FULL_FEATURE_RULES=Object.freeze(";
assert(raw.startsWith(prefix),"Canonical full rules header changed");
const rules=JSON.parse(raw.slice(prefix.length).trim().replace(/;\s*$/,"").replace(/\)\s*$/,""));
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const match=html.match(/const PLAY_CLASS_LIMITED_USE_META_2024=Object\.freeze\(\[\s*([\s\S]*?)\n\]\);/);
assert(match,"Missing class limited-use projection metadata");
const meta=match[1].split("\n").map(v=>v.trim()).filter(v=>v.startsWith("[")).map(v=>JSON.parse(v.replace(/,\s*$/,"")));
// Player resource labels are not provenance. Keep source rule audit records and execution metadata separate.
const expMeta=meta.filter(m=>/^(?:au|rthw)-/.test(m[4]));
assert(expMeta.length>=24,"all expansion resource counters remain represented");
assert(expMeta.every(m=>!/待核|候選|審查/.test(m[7])), "internal review label on player resource counter");
const classes=new Set(["野蠻人","吟遊詩人","牧師","德魯伊","戰士","武僧","聖武士","遊俠","遊蕩者","術士","邪術師","法師"]);
const alreadyTracked=new Set([
 "野蠻人||狂暴","吟遊詩人||吟遊激勵","吟遊詩人||激勵之泉","牧師||引導神力","德魯伊||荒野變身","戰士||回氣","戰士||動作如潮","戰士||不屈","武僧||武僧的專注",
 "聖武士||聖療","聖武士||引導神力","術士||天生魔源","術士||魔源之泉",
 "遊俠||宿敵獵殺","法師||奧術恢復",
 "德魯伊|星辰結社|星圖","德魯伊|星辰結社|宇宙徵兆"
]);
const noSeparateCounter=Object.freeze({
 "德魯伊||荒野夥伴|2":"使用既有法術位或荒野變形次數；長休只結束魔寵，不建立獨立次數",
 "野蠻人||不滅之怒|11":"無次數限制；豁免 DC 在同一短休間遞增",
 "牧師|光明領域|強化護衛閃光|6":"改善既有護衛閃光並使原資源改為短休恢復；非額外次數",
 "法師||法術精通|18":"可不限次數以最低環階施放，禁止虛構每日次數",
 "牧師|詭術領域|詭術師祝福|3":"持續到長休或再次使用，並非使用一次後不能重用",
 "吟遊詩人|靈魂學院|彼世之靈|3":"隨機及控制引導均使用已有吟遊激勵，不新增次數；休息結束靈魂",
 "遊蕩者|鬼魅|亡者低語|3":"休息後更換一項技能或工具熟練；由既有選擇欄取代，不設消耗次數"
});
const key4=m=>m[0]+"|"+m[1]+"|"+m[2]+"|"+m[3];
const metadataSource=new Map();
for(const m of meta){
 assert(m.length===9,"Malformed class use metadata "+JSON.stringify(m));
 assert(classes.has(m[0]),"Unknown class "+m[0]);
 const k=key4(m);
 const rule=rules[k];
 assert(typeof rule==="string" && rule.length>30,"Missing canonical 5RTools source "+k);
 assert(["one","wis","cha","con","pb2","superiority","level-plus-one","zealot-healing-dice","int","int-zero","dex","phantom-trinkets"].includes(m[5]),"Unrecognized quantity "+k);
 assert(["short","short-one","long","long-floor-two"].includes(m[6]),"Unrecognized recovery "+k);
 const prev=metadataSource.get(k)||[];
 assert(!prev.some(x=>x[4]===m[4]),"Duplicate tracker stable ID "+k+" "+m[4]);
 metadataSource.set(k,[...prev,m]);
}
// Source-bound independent resource contracts for corrected 2024 Barbarian features.
const verifiedResourceContracts=[
 ["野蠻人","狂熱者之道","眾神戰士",3,"warrior-of-the-gods","zealot-healing-dice","long"],
 ["野蠻人","狂熱者之道","狂熱威儀",10,"zealous-presence","one","long"],
 ["野蠻人","狂熱者之道","超越死亡之怒",14,"rage-of-the-gods","one","long"],
 // Expansion contracts independently audited against their reference rules.
 ["戰士","奧術射手","奧術射擊",3,"au-archer-shot","int","short"],
 ["法師","咒法系","善意傳送",3,"au-conjurer-transpose","int","long"],
 ["法師","惑控系","催眠凝視",3,"au-enchanter-gaze","int","long"],
 ["法師","惑控系","分裂惑控",6,"au-enchanter-split","int-zero","long"],
 ["法師","變化系","強化變化",6,"au-trans-boost","int","long"],
 ["法師","劍詠者","劍歌",3,"bladesong","int","long"],
 ["遊蕩者","三神後裔","嗜血渴望",3,"bloodthirst","int","long"],
 ["遊蕩者","鬼魅","墓園哀嚎",3,"rthw-phantom-wails","dex","long"],
 ["遊蕩者","鬼魅","逝者信物",9,"rthw-phantom-soul-trinkets","phantom-trinkets","long-floor-two"]
];
for(const m of verifiedResourceContracts){
 const k=key4(m), rows=metadataSource.get(k)||[];
 assert.deepEqual(rows.map(r=>r.slice(0,7)),[m],"Independent rule resource contract: "+k);
}
for(const k of ["野蠻人|世界樹之道|重擊之根|10","野蠻人|狂熱者之道|狂熱專注|6","野蠻人|世界樹之道|沿樹旅行|14"]){
 assert(!metadataSource.has(k),"Do not invent a rest-based limit for a passive or per-Rage feature: "+k);
}
const wildCompanionKey="德魯伊||荒野夥伴|2";
assert.match(rules[wildCompanionKey],/消耗一個法術位或一次荒野變形使用次數/);
assert.match(rules[wildCompanionKey],/完成長休時消失/);
assert(!metadataSource.has(wildCompanionKey),"Wild Companion must use existing slots or Wild Shape, not an independent counter");
const spiritKey="吟遊詩人|靈魂學院|彼世之靈|3";
assert.match(rules[spiritKey],/消耗一次吟遊激勵使用次數/);
assert.match(rules[spiritKey],/此引導不額外消耗吟遊激勵/);
assert.match(rules[spiritKey],/完成短休或長休/);
assert(!metadataSource.has(spiritKey),"Spirit channel must spend existing Bardic Inspiration, never a second counter");
assert.match(html,/S\.play\.res\.bi=a\.used\+1;S\.play\.turn\.bonus=true/);
const whispersKey="遊蕩者|鬼魅|亡者低語|3";
assert.match(rules[whispersKey],/完成短休或長休後/);
assert.match(rules[whispersKey],/更換選擇時，遊蕩者失去之前透過亡者低語獲得的熟練/);
assert(!metadataSource.has(whispersKey),"Whispers is a replaceable proficiency, not an independent resource");
assert.match(html,/sel\("phantomWhisper","亡者低語 · 休息後更換熟練（可不選）",phantomWhisperOptions2024\(\)\)/);
assert.match(html,/ALL_SKILLS\.includes\(cs\.phantomWhisper\).*skills\.add\(cs\.phantomWhisper\)/);
const candidates=[];
const unresolved=[];
for(const [k,rule] of Object.entries(rules)){
 const p=k.split("|");
 if(p.length!==4||!classes.has(p[0]))continue;
 const rest=/短休|長休/.test(rule);
 const freeSpell=/(?:不消耗|無需消耗|無需)(?:一個)?(?:法術位|魔契法術位)/.test(rule);
 const independent= /一經使用|使用此特性|使用次數|免費/.test(rule);
 // Dice pools are independent resources even when a rule never uses the wording "使用次數".
 const dicePool=/(?:骰池|治療池|骰子池)/.test(rule)&&/(?:重獲|恢復)/.test(rule)&&/消耗/.test(rule);
 const candidate=rest&&(freeSpell||independent||dicePool);
 if(!candidate)continue;
 candidates.push(k);
 const b=p.slice(0,3).join("|");
 if(metadataSource.has(k)||alreadyTracked.has(b)||Object.hasOwn(noSeparateCounter,k))continue;
 unresolved.push(k);
}
assert.equal(unresolved.length,0,"Unreviewed granted limited-use features in 5RTools canonical: "+JSON.stringify(unresolved));
assert(candidates.length>=80,"Canonical scan unexpectedly empty or damaged");
assert(meta.length>=69,"Incomplete known finite-use tracker coverage");
const summary={pass:true,classes:classes.size,canonicalTotal:Object.keys(rules).length,reviewCandidates:candidates.length,distinctSourceFeatures:metadataSource.size,trackers:meta.length,borrowedOrExisting:[...alreadyTracked].length,explicitNonIndependent:Object.keys(noSeparateCounter).length,unresolved:unresolved.length};
console.log("PASS class limited-use source-to-counter coverage",JSON.stringify(summary));
