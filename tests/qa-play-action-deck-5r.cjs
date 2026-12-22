"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const mod=require("../assets/play-action-deck-5r.js");
const root=path.resolve(__dirname,"..");
const samples=[
  ["動作","action"],["1 動作","action"],["魔法動作","action"],["Action","action"],["1 Action","action"],
  ["附贈動作","bonus"],["1 附贈動作","bonus"],["Bonus Action","bonus"],["1 Bonus Action","bonus"],
  ["反應（當你被命中時）","reaction"],["1 反應","reaction"],["Reaction","reaction"],
  ["1分鐘","other"],["10 分鐘","other"],["1 小時","other"],["特殊","other"],["—","other"],["","other"]
];
for(const [time,want] of samples)assert.equal(mod.classify(time),want,JSON.stringify(time));
const rows=[
{id:"cure-wounds",n:"治療傷勢",lv:1,time:"動作",range:"觸及",fullHtml:"<article>CANON</article>"},
{id:"healing-word",n:"療癒真言",lv:1,time:"附贈動作"},
{id:"shield",n:"護盾術",lv:1,time:"反應",slotAvailable:true,freeResource:true},
{id:"alarm",n:"警報術",lv:1,time:"1分鐘"},
{id:"shield",n:"護盾術",lv:1,time:"反應"}
];
const groups=mod.group(rows);
assert.deepEqual(mod.ORDER.map(k=>groups[k].length),[1,1,1,1],"groups and duplicate protection");
const esc=x=>String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const html=mod.render(rows,{escape:esc});
assert(html.includes('data-ps-action-group="action"')&&html.includes('data-ps-action-group="bonus"')&&html.includes('data-ps-action-group="reaction"'));
assert(html.includes("CANON")&&html.includes("點開查看完整規則"));
assert(html.includes('data-ps-jump="psSlots"')&&html.includes('data-ps-jump="psResources"'),"only links to canonical counters");
assert(html.includes('data-ps-action-group="other"')&&html.includes("ps-ad-group-title"),"nested folding without persistent state");
assert(!html.includes('onclick='),"read-only action deck");
const canonicalPreview=mod.render([{id:"2024:elementalism",n:"四象法門",name:"四象法門 Elementalism",lv:0,time:"動作",range:"30 呎",
 fullHtml:'<article class="ss-entry"><span class="sref" data-sref="四象法門">四象法門</span><div class="ss-entry-field"><span class="ss-k">學派</span><span class="ss-v">變化</span></div></article>',
 ruleHtml:'<div class="sr-readable"><p>召氣與召火的完整規則</p></div>'}],{escape:esc});
assert(canonicalPreview.includes('class="ps-ad-preview"')&&canonicalPreview.includes('class="ss-entry"'),"canonical meta is the default visible preview");
assert(!canonicalPreview.includes('class="sref" data-sref='),"popup must not capture card clicks");
assert(canonicalPreview.includes('class="ps-ad-rule"')&&canonicalPreview.includes("召氣與召火"),"click target owns canonical rule body");
assert.equal((canonicalPreview.match(/class="ss-entry"/g)||[]).length,1,"expanded card must not repeat the metadata");
assert.equal(rows.length,5,"input not modified");
const index=fs.readFileSync(path.join(root,"index.html"),"utf8");
const adapter=fs.readFileSync(path.join(root,"assets/play-action-deck-adapter-5r.js"),"utf8");
assert(index.includes("playStatusActionDeckHTML(affectedD20)")&&index.includes("buildPlayStatusJumpNav(root)"),"action deck must use live section navigation");
assert(index.includes('psActions:compact?"行動":"行動速查"')&&index.includes("data-ps-jump"),"action deck anchor must remain reachable");
assert(index.includes("actionDeckHTML")&&index.includes("play-action-deck-adapter-5r.js"));
assert(adapter.includes("spellMetaDb()")&&adapter.includes("grantedSpells2024()"));
assert(adapter.includes("st.prepared")&&adapter.includes("st.known"));
const a={name:"短劍",light:true,die:"1d6",damageType:"穿刺",ability:3,attackBonus:5,attack:"+5",damage:"1d6+3 穿刺"};
const b={...a,name:"匕首",die:"1d4",nick:true};
assert.equal(mod.weaponGroups([a]).bonus.length,0);
assert.equal(mod.weaponGroups([a,b]).action.length,3);
assert.equal(mod.weaponGroups([a,b]).bonus.length,1);
assert.equal(mod.weaponGroups([a,b]).bonus[0].damage,"1d6 穿刺");
assert.equal(mod.weaponGroups([a,b],{twoWeaponStyle:true}).bonus[0].damage,"1d6+3 穿刺");
assert.equal(mod.weaponGroups([{...a,ability:-1},b]).bonus[0].damage,"1d6-1 穿刺");
assert.equal(mod.weaponGroups([a,b],{edition:"2014"}).bonus.length,2);
assert(mod.render(rows,{escape:esc,weapons:[a,b]}).includes('data-ps-action-weapon="weapon:0"'));
const weaponCue="先報命中總值，DM 確認後再報基礎傷害。";
assert(!mod.render(rows,{escape:esc,weapons:[a,b]}).includes(weaponCue),"no linked dice UI must not advertise a combined action");
global.window={
 CreatorDiceUI:{simpleWeaponReady:()=>true,d20:()=>'<button data-manual-hit></button>',button:()=>'<button data-manual-die></button>'},
 HouseRulesP0:{enabled:(edition,profile)=>edition==="2024"&&profile==="house"}
};
try {
 const weaponDeck=mod.render(rows,{escape:esc,weapons:[a,b]});
 assert.equal(weaponDeck.split(weaponCue).length-1,1,"clarify weapon dice order once");
 assert.equal((weaponDeck.match(/data-basic-weapon-roll/g)||[]).length,2,"only the two regular attacks get the combined primary action");
 assert.equal((weaponDeck.match(/分開擲骰/g)||[]).length,2,"individual dice remain available");
 assert(weaponDeck.includes("施放後在原有計數器記錄消耗，這裡不另存使用次數。"),"spell counters remain manual");
 for(const context of [{edition:"2014",weapons:[a,b]},{houseProfile:"house",weapons:[a,b]},{weapons:[]}]){
  const alternate=mod.render(rows,{escape:esc,...context});
  assert(!alternate.includes(weaponCue)&&!alternate.includes("data-basic-weapon-roll"),"edition, house, and spell-only views do not get the combined action");
 }
} finally { delete global.window; }
const heavy={...a,name:"巨劍",light:false,twoHanded:true};
const rapier={...a,name:"刺劍",light:false,twoHanded:false};
assert(mod.weaponGroups([a,rapier],{dualWielder:true}).bonus.some(r=>r.mode==="dual"&&r.name==="刺劍"));
assert(!mod.weaponGroups([a,heavy],{dualWielder:true}).bonus.some(r=>r.mode==="dual"));
assert(!mod.weaponGroups([a,rapier],{edition:"2014",dualWielder:true}).bonus.some(r=>r.mode==="dual"));
assert.equal(mod.weaponGroups([a,b],{dualWielder:true}).bonus.filter(r=>r.mode==="dual").length,2);
assert.equal(mod.weaponGroups([a,{...a,name:"同名另一把短劍"}]).bonus.length,2);
const handbow={...a,name:"手弩",ranged:true,crossbow:true,die:"1d6"};
assert.equal(mod.weaponGroups([a,handbow],{crossbowExpert:true}).bonus.find(r=>r.name==="手弩").damage,"1d6+3 穿刺");
assert.equal(mod.weaponGroups([a,handbow],{}).bonus.find(r=>r.name==="手弩").damage,"1d6 穿刺");
assert(!mod.weaponGroups([a,handbow],{edition:"2014",crossbowExpert:true}).bonus.some(r=>r.name==="手弩"));
console.log("PASS action deck module: 18 casting-time formats, 4 groups, dedupe, full-rule projection, State adapter, source wiring");
