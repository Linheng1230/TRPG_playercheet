/* 2026 expansion identity/source metadata and original short mechanical summaries.
   AU names checked against D&D Beyond public feat index; eight enabled Origin
   cards checked against official faction preview and requested zh-Hant reference.
   Other entries intentionally reference-only pending full-source/coupling check.
   No WoW private payload, copied source prose, or changes to the 60 prior entries. */
(function(root){
"use strict";
const au="au-2026",rhw="rthw-2026",casting=["int","wis","cha"],all=["str","dex","con","int","wis","cha"];
const originURL="https://sites.google.com/view/dnd5r-2/專長/一級起源專長";
const generalURL="https://sites.google.com/view/dnd5r-2/專長/四級通用專長";
const officialIndex="https://www.dndbeyond.com/feats";
const overview="https://www.dndbeyond.com/posts/2206-choose-your-magical-faction-with-9-of-the-new";
const res=(id,name,uses=1)=>({id,name,uses:String(uses),recharge:"long-rest"});
const spell=spell=>({kind:"spell",spell,cantrip:true,abilityChoice:true});
function row({id,n,en,d,purpose="combat",source=au,category="origin",ab=[],guard=[],grants=[],resources=[],holdReason="",originChoice="",sourceStatus="",requiresNativeSpell=""}){
 const minLevel=category==="origin"?1:4;
 return {id:source+"/"+id,n,en,source,category,purpose,lifeSlotAllowed:false,minLevel,
 p:[minLevel+" 級+",...guard.map(g=>g.note||"需具有施法或契約魔法")].join("，"),guard:{type:"all",children:[{type:"level_at_least",level:minLevel},...guard]},ab,asiBonus:ab.length?1:0,d,grants,resources,sourceLabel:source===au?"Arcana Unleashed (2026)":"Ravenloft: The Horrors Within (2026)",sourceUrl:officialIndex,referenceUrl:category==="origin"?originURL:generalURL,verificationUrl:source===au&&!holdReason&&!sourceStatus?overview:officialIndex,sourceStatus:sourceStatus||(holdReason?"reference-only":"public-overview-and-reference"),...(originChoice?{originChoice}:{}),...(requiresNativeSpell?{requiresNativeSpell}:{}),...(holdReason?{hold:true,holdReason}:{})};
}
const sourceHold="完整正式規則與角色引擎選擇／授予未驗收；僅供查閱";
const caster={type:"feature",feature:"spellcasting",note:"施法或契約魔法特性"};
const familiar={type:"trait",trait:"feat:au-2026/familiar-friend",note:"魔寵之友"};
const origin=[
 row({id:"arcane-artist",n:"奧術藝術家",en:"Arcane Artist",purpose:"life",originChoice:"casting",grants:[spell("minor-illusion")],resources:[res("inspiring-magic","激勵魔法")],d:"習得次級幻象，施法屬性智力／感知／魅力擇一。你施放幻術後可使30呎內能看見你的一名盟友獲得英雄激勵，每長休1次；盟友與觸發由玩家和DM確認。"}),
 row({id:"arcane-eloquence",n:"奧術雄辯家",en:"Arcane Eloquence",purpose:"life",originChoice:"casting",grants:[spell("vicious-mockery")],d:"習得惡毒嘲笑，施法屬性智力／感知／魅力擇一。魅力（欺瞞、威嚇、說服）檢定可額外擲1d4加到結果；相關檢定由玩家選擇加骰。"}),
 row({id:"arcane-infiltrator",n:"奧術滲透者",en:"Arcane Infiltrator",purpose:"combat",originChoice:"casting",grants:[spell("friends")],resources:[res("cunning-diversion","狡詐轉移","proficiency-bonus")],d:"習得交友術，施法屬性智力／感知／魅力擇一。可用附贈動作迴避，每長休次數等於熟練加值。"}),
 row({id:"arcane-omens",n:"奧術預兆",en:"Arcane Omens",originChoice:"casting",grants:[spell("guidance")],resources:[res("helpful-premonition","預知能力","proficiency-bonus")],d:"習得神導術，施法屬性智力／感知／魅力擇一。你或30呎內可見生物豁免失敗時，用反應為該次豁免加1d4；每長休次數等於熟練加值。"}),
 row({id:"arcane-overload",n:"奧術超載",en:"Arcane Overload",originChoice:"casting",grants:[spell("fire-bolt")],resources:[res("power-surge","能量湧動")],d:"習得火焰箭，施法屬性智力／感知／魅力擇一。塑能法術造成傷害時可讓其中一次傷害擲骰總值增加你的熟練加值，每長休1次。"}),
 row({id:"arcane-safeguard",n:"奧法庇護",en:"Arcane Safeguard",originChoice:"casting",grants:[{...spell("resistance"),bonusActionCasts:true}],resources:[res("bonus-resistance","附贈動作抵抗術","proficiency-bonus")],d:"習得抵抗術，施法屬性智力／感知／魅力擇一；可用附贈動作施展該戲法，每長休次數等於熟練加值。協助盟友作屬性檢定時，該盟友另獲等同你熟練加值的臨時生命值。"}),
 row({id:"arcane-undertaker",n:"奧術送葬者",en:"Arcane Undertaker",purpose:"life",originChoice:"casting-necromancy",grants:[{kind:"spell",spell:"origin-choice-necromancy",cantrip:true,abilityChoice:true}],resources:[res("understanding-of-death","死亡理解")],d:"選牧師或法師死靈戲法一個；施法屬性智力／感知／魅力擇一。歷史或醫療檢定加1d4；以協助使0 HP生物穩定後可獲英雄激勵，每長休1次。"}),
 row({id:"familiar-friend",n:"魔寵之友",en:"Familiar Friend",purpose:"life",sourceStatus:"public-index-and-user-reference",originChoice:"casting",grants:[{kind:"spell",spell:"find-familiar",abilityChoice:true,alwaysPrepared:true,freeCasts:1,noMaterialFree:true}],resources:[res("find-familiar","尋獲魔寵免費施法"),res("helpful-friend","得力朋友","proficiency-bonus")],d:"固定準備尋獲魔寵，施法屬性智力／感知／魅力擇一；每長休1次不消耗法術位和材料，亦可耗環位施展。完成召喚時，魔寵生命值上限及目前生命各增加當時角色等級×2。魔寵在5呎內時，你可讓一次自己熟練技能的檢定取得優勢，每長休次數等於熟練加值。距離與判定由玩家記錄。"}),
 row({id:"portal-jumper",n:"傳送門躍遷者",en:"Portal Jumper",purpose:"life",originChoice:"portal-resistance",grants:[{kind:"choice",of:"origin-resistance",options:["黯蝕","心靈","光耀"]}],resources:[res("portal-step","傳送步","proficiency-bonus")],d:"選黯蝕、心靈、光耀之一獲抗性。每回合至多1次，消耗15呎移動力即可傳送至15呎內可見且未被占據處；每長休次數等於熟練加值。"}),
 row({id:"transmuted-anatomy",n:"變形者解剖學",en:"Transmuted Anatomy",purpose:"life",grants:[{kind:"speed",walkingFlatFeet:5}],resources:[res("resilient-anatomy","體質豁免補強","proficiency-bonus")],d:"速度增加5呎；抗拒強制變形的豁免具優勢。體質豁免失敗時可用反應加1d4，每長休次數等於熟練加值。"}),
 row({id:"survivor",n:"生存者",en:"Survivor",source:rhw,sourceStatus:"public-index-and-user-reference",resources:[res("steel-yourself","鋼鐵心志")],d:"先攻檢定的d20為9或以下時可以重擲，必須使用新結果。為避免或解除魅惑／恐慌而豁免失敗，可用反應加上熟練加值，每長休1次。先攻與觸發條件手動確認。"}),
 row({id:"sharp-eye",n:"銳眼",en:"Sharp Eye",source:rhw,purpose:"life",sourceStatus:"public-index-and-user-reference",resources:[res("sharp-eye","銳眼檢定","proficiency-bonus")],d:"執行搜索或研究動作所涉及的屬性檢定可選擇優勢；每長休次數等於熟練加值，檢定失敗不消耗。成功才手動扣除次數。"})
];
const adeptSpells=(ids)=>ids.split(" ").map((spell,i)=>({kind:"spell",spell,minSlot:i+1,alwaysPrepared:true}));
const adeptSpellLabel=id=>{const display={"lesser-restoration":"次級復原術","conjure-elemental":"召喚元素生物","chromatic-orb":"繁彩球","enthrall":"迷惑術","hold-person":"類人定身術"}[id];if(display)return display;const tuple=(root.SPELLS_2024_TUPLES||[]).find(t=>t[0]===id);return tuple?(root.ZIZI_5R_CANONICAL_NAMES?.spells?.[tuple[2]]||tuple[3]):id};
const adept=(id,n,en,spells,d,resources=[],evidence={})=>({...row({
 id,n,en,category:"general",ab:casting,guard:[caster],grants:adeptSpells(spells),resources,
 sourceStatus:"public-index-and-user-reference",
 d:"智力、感知或魅力+1（最高20）；擁有相應環階法術位起，固定準備（以法術位階作解鎖門檻，非改變法術環級）： "+spells.split(" ").map((id,i)=>(i+1)+"環位 "+adeptSpellLabel(id)+(id==="hold-person"?"（本法術仍為2環）":"")).join("、")+"。"+d
}),...evidence});
const generals=[
 adept("abjuration-adept","防護專家","Abjuration Adept","shield lesser-restoration protection-from-energy banishment mass-cure-wounds","消耗法術位施展防護法術時，你或30呎內可見的一名生物取得該法術位環級×2點臨時生命值。由玩家選擇目標並結算。"),
 adept("conjuration-adept","咒法專家","Conjuration Adept","entangle misty-step conjure-animals dimension-door conjure-elemental","維持咒法系法術專注的體質豁免，加上本專長提升的屬性調整值；確認專注法術學派後手動加值。"),
 adept("divination-adept","預言專家","Divination Adept","detect-evil-and-good mind-spike clairvoyance divination scrying","以反應讓60呎內可見生物的一次D20檢定得到優勢或劣勢。長休或消耗法術位施展預言法術可恢復使用；符合後手動恢復。",[res("prescient-intervention","先見干預")]),
 adept("enchantment-adept","惑控專家","Enchantment Adept","dissonant-whispers enthrall hold-person dominate-beast modify-memory","消耗法術位施展惑控法術時免用普通施法成分，但標價或消耗的材料仍依規則提供。",[],{sourceStatus:"official-support-and-user-reference",verificationUrl:"https://www.dndbeyond.com/forums/d-d-beyond-general/release-issues-support/243751-arcana-unleashed-issues-support-thread?page=6#c129"}),
 adept("evocation-adept","塑能專家","Evocation Adept","chromatic-orb shatter fireball vitriolic-sphere wall-of-force","每回合最多1次，塑能法術造成傷害時消耗至多2顆生命骰，將其擲骰總和加入該法術的一次傷害擲骰。請在原生命骰計數扣除。"),
 adept("illusion-adept","幻術專家","Illusion Adept","silent-image phantasmal-force major-image hallucinatory-terrain seeming","消耗法術位施放幻術時免用普通施法成分，但有價格或消耗的材料仍須依規則提供；辨識你的幻術的智力（調查）檢定具劣勢。"),
 adept("necromancy-adept","死靈專家","Necromancy Adept","inflict-wounds ray-of-enfeeblement vampiric-touch blight raise-dead","消耗法術位施展死靈法術時可消耗至多2顆生命骰恢復自己生命值，回復量為生命骰總和加法術位環級。玩家在原生命骰計數中扣除。"),
 adept("transmutation-adept","變化專家","Transmutation Adept","jump spider-climb slow polymorph animate-objects","自己回合消耗法術位施展變化法術後，速度增加法術位環級×5呎，至該回合結束；暫時移動量由玩家記錄。"),
 row({id:"elemental-familiar",n:"元素魔寵",en:"Elemental Familiar",category:"general",ab:all,guard:[familiar],sourceStatus:"public-index-and-user-reference",d:"任選一項屬性+1（最高20）。召喚魔寵時選酸蝕、寒冷、火焰、閃電、雷鳴之一；至下次召喚前魔寵獲該抗性。你以附贈動作命令120呎內的魔寵消耗反應，令魔寵周圍5呎內所有生物作敏捷豁免（DC=8+尋獲魔寵施法屬性調整值+熟練加值）；失敗受2d4所選型態傷害，中型或更小者倒地。目標與效果手動結算。"}),
 row({id:"otherworldly-familiar",n:"異界魔寵",en:"Otherworldly Familiar",category:"general",purpose:"life",ab:all,guard:[familiar],sourceStatus:"public-index-and-user-reference",d:"任選一項屬性+1 (最高20)；召喚時賦予魔寵黯蝕、毒素、心靈、光耀或雷鳴抗性，至下次召喚前維持。它可將生物或物體所在空間視為困難地形穿越；若回合結束仍在物體內，回到上一處未被佔據空間。"}),
 row({id:"soothing-familiar",n:"療癒魔寵",en:"Soothing Familiar",category:"general",purpose:"life",ab:all,guard:[familiar],sourceStatus:"public-index-and-user-reference",d:"任選一項屬性+1 (最高20)；你的魔寵位於120呎內時，周圍5呎的盟友治療擲骰中每顆1或2均視為3；目標位置與治療量手動結算。"}),
 row({id:"warlike-familiar",n:"戰爭魔寵",en:"Warlike Familiar",category:"general",ab:all,guard:[familiar],requiresNativeSpell:"exp-au-battle-familiar",sourceStatus:"public-index-and-user-reference",grants:[{kind:"spell",spell:"exp-au-battle-familiar",alwaysPrepared:true,freeCasts:1,abilityFromOrigin:"au-2026/familiar-friend"}],resources:[res("exp-au-battle-familiar","戰鬥魔寵免費施展")],d:"任選一項屬性+1（最高20）。固定準備戰鬥魔寵，每長休一次不消耗環位，施法屬性沿用魔寵之友。魔寵5呎內生物被攻擊命中時，魔寵可消耗反應令該次攻擊的目標AC增加你的熟練加值，可能使攻擊未命中。",holdReason:"Battle Familiar ID 已對齊跨線 exp-au-battle-familiar；須存在實際 AU 原生法術資料才可選取；專屬戰鬥生物數值卡與目標由玩家／DM 結算"}),
 row({id:"magic-connoisseur",n:"魔法行家",en:"Magic Connoisseur",category:"general",ab:casting,guard:[{type:"trait",trait:"feat:magic-initiate",note:"魔法學徒"}],sourceStatus:"public-index-and-user-reference",grants:[{kind:"spell",spell:"magic-connoisseur-1",alwaysPrepared:true,freeCasts:1},{kind:"spell",spell:"magic-connoisseur-2",alwaysPrepared:true,freeCasts:1}],resources:[res("magic-connoisseur-1","一環免費施展"),res("magic-connoisseur-2","二環免費施展")],d:"智力、感知或魅力+1（上限20）。選已取得的一個魔法學徒來源，自該清單選一環、二環法術各一道，固定準備；施法屬性沿用該魔法學徒。每道各每長休1次不耗法術位，也可用相應法術位。每升級可替換其中一道為原清單同環法術。"}),
 row({id:"spell-resistant",n:"法術抗性",en:"Spell Resistant",category:"general",ab:["dex","con"],sourceStatus:"public-index-and-user-reference",grants:[{kind:"choice",of:"spell-resistant-resistance",options:["黯蝕","心靈","光耀","雷鳴"]}],resources:[res("magic-resistant","魔法抵抗","proficiency-bonus")],d:"敏捷或體質+1（最高20）。取得時選黯蝕、心靈、光耀或雷鳴傷害抗性；對法術或魔法效果的豁免失敗時，可加擲1d6，每長休次數等於熟練加值。傷害及豁免結果由玩家／DM 結算。"}),
 row({id:"spell-subterfuge",n:"法術詭計",en:"Spell Subterfuge",category:"general",ab:casting,guard:[caster],purpose:"life",sourceStatus:"public-index-and-user-reference",resources:[res("shrouding-spells","隱蔽法術","ability-modifier")],d:"智力、感知或魅力+1；消耗環位施展施法時間為動作的法術後，可用附贈動作同時疾跑與躲藏；每長休次數等於本專長提升的屬性調整值。因躲藏動作而隱形時，帶聲語成分施法或法術攻擊後若回合結束仍在四分之三或全掩護後，不因此解除隱形。由玩家確認觸發及掩護。"})
];
root.ZIZI_EXPANSION_AU_RHW_FEATS_2024=Object.freeze([...origin,...generals]);
})(typeof globalThis!=="undefined"?globalThis:this);
