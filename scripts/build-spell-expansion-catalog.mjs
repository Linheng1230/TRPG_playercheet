/**
 * Generates assets/data/spell-expansion-2024-catalog.js.
 *
 * Expansion spells (Arcana Unleashed 33 + Forgotten Realms: Heroes of
 * Faerûn 19 + Sword Coast Adventurer's Guide 4) use the exact PHB2024
 * tuple/signature shape so every existing
 * consumer (creator cards, glance, quick facts, compendium, global search,
 * material engine, dice) works unchanged. The pinned PHB files stay at 391;
 * this catalog appends 56 rows at runtime and tags each with its source.
 *
 * The four SCAG cantrips use the current Tasha's Cauldron of Everything
 * reprint text (Self range, weapon worth 1+ SP, Booming Blade triggers on
 * willingly moving 5+ feet, Green-Flame Blade's second target must be a
 * different creature); the source tag stays SCAG per the site owner's
 * ruling to ship them as the SCAG expansion. Class lists follow the TCE
 * spell table (Artificer, Sorcerer, Warlock, Wizard for all four).
 *
 * Effect text below is this site's own concise Traditional Chinese summary,
 * cross-checked 2026-12-23 against public spell listings (dnd2024.wikidot,
 * Dungeon Mister, DungeonLib, 5e Spellbook, D&D Beyond previews). Numbers
 * that could not be verified are marked 待核 in the text instead of guessed.
 * Battle Familiar has a native creature panel; Plant and Dinosaur Spirit use
 * factual reference summaries from the user-designated source, not automation.
 *
 * Class code "A" = Artificer （奇械師）: present in AU class lists, shown in
 * the compendium/filter, but the creator has no Artificer class yet.
 * fvttItemId is "" — no FVTT alignment exists for expansion spells; do not
 * fabricate one.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const hash16 = (text) =>
  text ? createHash("sha256").update(JSON.stringify(text)).digest("hex").slice(0, 16) : "";

// sig helpers mirroring scripts/build-5r-spell-data.js spellSignature()
const T = {
  action: [[1, "action", ""]],
  bonus: [[1, "bonus", ""]],
  reaction: (cond) => [[1, "reaction", hash16(cond)]],
  minutes: (n) => [[n, "minute", ""]],
};
const R = {
  feet: (n) => ["point", "feet", n],
  self: ["point", "self", null],
  touch: ["point", "touch", null],
};
const C = {
  vs: [true, true, false, null, false, ""],
  v: [true, false, false, null, false, ""],
  s: [false, true, false, null, false, ""],
  vm: (mat) => [true, false, true, null, false, hash16(mat)],
  vsm: (mat) => [true, true, true, null, false, hash16(mat)],
  sm: (mat, gp = null) => [false, true, true, gp, false, hash16(mat)],
  priced: (mat, gp, consumed) => [true, true, true, gp, !!consumed, hash16(mat)],
};
const D = {
  instant: ["instant", false, null, "", false, []],
  timed: (n, unit) => ["timed", false, n, unit, false, []],
  conc: (n, unit) => ["timed", true, n, unit, false, []],
  round: (n) => ["timed", false, n, "round", false, []],
};

// [src, id, en, zh, lv, school, con, rit, cls, time, range, comp, dur, short, full, sig, dice?]
const SPELLS = [
// ---- Arcana Unleashed (AU) ----
["AU","battle-familiar","Battle Familiar","戰鬥魔寵",2,"C",0,0,"DKW","動作","10 呎","聲語、姿勢、材料（鑽石、價值至少 25 金幣）","1 小時",
 "召喚或強化魔寵為戰鬥型態（蠻力／飛行／潛行三型擇一）",
 "你在射程內召喚一隻精魂，化為戰鬥魔寵的型態，型態擇一：蠻力型、飛行型或潛行型。魔寵是你的盟友，擲自己的先攻並在自己的回合行動；法術結束、魔寵生命值降至 0 或你死亡時，魔寵消失。你同時只能擁有一隻魔寵。 若你已有尋獲魔寵召喚的魔寵，可改為強化牠：牠能進行攻擊，數據改用戰鬥魔寵的數據，但保留原生物類型、陣營、生命值、生命骰與尋獲魔寵賦予的特性，並獲得等同戰鬥魔寵生命值的臨時生命值；臨時生命值耗盡時法術提早結束。 施法及數值：前往跑團狀態的生物面板，選擇型態、環階並以原生流程召喚，數值會依環階調整；已存在的魔寵不會被重複建立。數值依使用者指定資料整理，官方英文原文待核。 升環施法：戰鬥魔寵的數據依所用環階提升。",
 {t:T.action,r:R.feet(10),c:C.priced("a diamond worth 25+ GP",25,false),d:D.timed(1,"hour")}],
["AU","disruptive-tune","Disruptive Tune","擾亂旋律",2,"A",1,0,"BSW","動作","120 呎","聲語、姿勢","專注，最長 1 分鐘",
 "20 呎半徑球體內生物體質豁免，失敗失去專注且維持專注的體質豁免具有劣勢",
 "你選定射程內一點，20 呎半徑球體內的每個生物必須進行體質豁免。豁免失敗者失去專注，且在法術持續期間，為維持專注而作的體質豁免具有劣勢。",
 {t:T.action,r:R.feet(120),c:C.vs,d:D.conc(1,"minute")}],
["AU","dueling-ground","Dueling Ground","決鬥場域",2,"A",0,1,"ABCDRPSKW","10 分鐘","觸碰","聲語、姿勢、材料（絲質旗幟、價值至少 100 金幣）","1 小時",
 "指定兩名自願生物在 15 呎半徑場域內決鬥，倒地者穩定並被傳送出場",
 "你觸碰地面一點，以該點為中心形成 15 呎半徑的球體場域，並指定場域內兩名自願生物為決鬥者。非決鬥者進入場域時法術提早結束。決鬥者在場域內生命值降至 0 時，改為傷勢穩定並傳送到場域外最近的未佔據空間；若效果會不造成傷害直接使其死亡，改為生命值降至 0、昏迷且傷勢穩定，並同樣傳送出場。 升環施法：使用的法術位每比二環高一環，可再指定一名自願生物。",
 {t:T.minutes(10),r:R.touch,c:C.priced("a silk flag worth 100+ GP",100,false),d:D.timed(1,"hour")}],
["AU","uncertain-footing","Uncertain Footing","錯步術",2,"I",1,0,"ABKW","動作","120 呎","聲語、姿勢、材料","專注，最長 1 分鐘",
 "至多三名生物智力豁免，失敗速度減半且不能疾走",
 "你扭曲至多三名射程內生物的空間感知，目標必須進行智力豁免。豁免失敗者速度減半，且不能採取疾走動作；目標在每個回合結束時可重複豁免，成功則結束自身所受效果。",
 {t:T.action,r:R.feet(120),c:C.vsm("a distorted lens"),d:D.conc(1,"minute")}],
["AU","wither-and-bloom","Wither and Bloom","枯榮術",2,"N",0,0,"DSW","動作","60 呎","聲語、姿勢、材料","即效",
 "10 呎半徑球體體質豁免，失敗受 3d6 黯蝕傷害；一名生物可用生命骰回復生命",
 "你選定射程內一點，10 呎半徑球體內你選定的每個生物必須進行體質豁免，失敗受到 3d6 點黯蝕傷害，成功傷害減半；區域內非魔法、非生物的植物枯萎。接著，區域內一名你選定的生物可擲一顆未消耗的生命骰，回復等同擲骰結果加你的施法屬性調整值的生命值，該生命骰隨之消耗。 升環施法：使用的法術位每比二環高一環，傷害增加 1d6，且可擲的生命骰多一顆（施法屬性調整值只加一次）。",
 {t:T.action,r:R.feet(60),c:C.vsm("a withered vine loop"),d:D.instant},
 {level:2,attack:false,parts:[{base:"3d6",kind:"damage",up:"1d6"}]}],
["AU","catnap","Catnap","小憩術",3,"E",0,0,"ABSW","動作","30 呎","姿勢、材料","10 分鐘",
 "至多三名自願生物昏睡 10 分鐘，睡滿獲得短休增益",
 "至多三名射程內自願生物陷入昏迷。目標受到傷害，或另一生物以動作將其搖醒時，效果對該目標結束。睡滿全程的目標獲得短休的增益；受此法術增益過的生物，長休前不能再次受益。 升環施法：使用的法術位每比三環高一環，可再指定一名自願生物。",
 {t:T.action,r:R.feet(30),c:C.sm("a pinch of sand"),d:D.timed(10,"minute")}],
["AU","inflict-doubt","Inflict Doubt","疑心術",3,"E",1,0,"BSKW","動作","120 呎","聲語、姿勢","專注，最長 1 分鐘",
 "目標感知豁免，失敗時 D20 檢定具有劣勢",
 "一名射程內生物必須進行感知豁免。豁免失敗者心生疑慮，在法術持續期間 D20 檢定具有劣勢；目標在每個回合結束時可重複豁免，成功則結束自身所受效果。",
 {t:T.action,r:R.feet(120),c:C.vs,d:D.conc(1,"minute")}],
["AU","distorted-distance","Distorted Distance","距離扭曲",4,"I",1,0,"ABKW","動作","120 呎","聲語、姿勢","專注，最長 10 分鐘",
 "60 呎半徑球體內生物或受 2d10 心靈傷害並視球體為困難地形，或速度 +20 呎",
 "你扭曲射程內一點周圍 60 呎半徑球體的距離感。施法時，對球體內每名你能看見的生物，你分別選擇一種效果：眩暈延展——目標進行智力豁免，失敗受到 2d10 點心靈傷害，且直到其回合結束，球體對它視為困難地形；空間縮短——目標速度增加 20 呎，直到其下一個回合結束。法術持續期間，生物進入球體或在其中結束回合時，你可對它施加所選效果；每名生物每回合至多受影響一次。",
 {t:T.action,r:R.feet(120),c:C.vs,d:D.conc(10,"minute")},
 {level:4,attack:false,parts:[{base:"2d10",kind:"damage"}]}],
["AU","festering-blast","Festering Blast","腐爛爆發",4,"N",0,0,"DSKW","動作","60 呎","聲語、姿勢","1 分鐘",
 "60 呎長線體質豁免，失敗受 4d10 黯蝕傷害並中毒，每回合開始再受 2d10 毒素傷害",
 "你射出一道腐敗能量，形成 60 呎長、10 呎寬的線形區域。區域內每個生物必須進行體質豁免，失敗受到 4d10 點黯蝕傷害並中毒，持續至法術結束。中毒的生物在每個回合開始時受到 2d10 點毒素傷害，並可在回合結束時重複豁免，成功則結束自身所受效果。 升環施法：使用的法術位每比四環高一環，初始傷害增加 1d10。",
 {t:T.action,r:R.feet(60),c:C.vs,d:D.timed(1,"minute")},
 {level:4,attack:false,parts:[{base:"4d10",kind:"damage",up:"1d10"}]}],
["AU","zone-of-amicability","Zone of Amicability","友善領域",4,"E",0,0,"BK","動作","自身","聲語、姿勢","10 分鐘",
 "60 呎散發內，你影響生物的屬性檢定擲出 9 以下視為 10",
 "你散發友善氣場，形成 60 呎散發。法術持續期間，當你進行屬性檢定以影響散發內的生物時，d20 擲出 9 或以下視為 10。",
 {t:T.action,r:R.self,c:C.vs,d:D.timed(10,"minute")}],
["AU","enervation","Enervation","汲能術",5,"N",1,0,"SKW","動作","60 呎","聲語、姿勢","專注，最長 1 分鐘",
 "目標敏捷豁免，失敗受 6d8 黯蝕傷害，之後每回合可以附贈動作再汲取 2d8 黯蝕傷害",
 "你從一名射程內生物身上抽取生命能量，目標必須進行敏捷豁免。豁免失敗者受到 6d8 點黯蝕傷害；之後你的每個回合，你可以附贈動作自動再造成 2d8 點黯蝕傷害。豁免成功者只受一半初始傷害，法術隨即結束。目標離開射程或獲得全身掩護時法術結束。你回復等同所造成黯蝕傷害一半的生命值。 升環施法：使用的法術位每比五環高一環，初始傷害增加 1d8。",
 {t:T.action,r:R.feet(60),c:C.vs,d:D.conc(1,"minute")},
 {level:5,attack:false,parts:[{base:"6d8",kind:"damage",label:"initial",up:"1d8"},{base:"2d8",kind:"damage",label:"followup"}]}],
["AU","grave-ground","Grave Ground","墓地領域",5,"N",1,0,"CKW","動作","120 呎","聲語、姿勢、材料","專注，最長 1 分鐘",
 "至多四格相連 10 呎方格，敵人力量豁免失敗受 6d6 黯蝕傷害且傷害擲骰減 1d6",
 "你在射程內選定至多四格相連的 10 呎方格，骸骨之手從地面伸出；區域對敵人視為困難地形。敵人在骸骨出現時位於區域內、進入區域或在其中結束回合時，必須進行力量豁免（每回合至多一次）。豁免失敗者受到 6d6 點黯蝕傷害，且直到其下一個回合結束，所有傷害擲骰減去 1d6。 升環施法：使用的法術位每比五環高一環，傷害增加 1d6。",
 {t:T.action,r:R.feet(120),c:C.vsm("a handful of grave dirt"),d:D.conc(1,"minute")},
 {level:5,attack:false,parts:[{base:"6d6",kind:"damage",up:"1d6"}]}],
["AU","mordenkainens-lucubration","Mordenkainen's Lucubration","魔鄧肯冥思術",5,"D",0,0,"W","動作","自身","聲語、姿勢","即效",
 "回復至多兩個已消耗的二環或更低法術位",
 "你回想先前施展的法術，回復至多兩個已消耗的二環或更低法術位。 升環施法：以六環或七環法術位施展時，可回復的法術位上限提高為三環；以八環或更高法術位施展時，上限提高為四環。",
 {t:T.action,r:R.self,c:C.vs,d:D.instant}],
["AU","negative-energy-flood","Negative Energy Flood","負能量洪流",5,"N",0,0,"KW","動作","60 呎","聲語、材料","即效",
 "非不死生物體質豁免，失敗受 3d10+25 黯蝕傷害；不死生物改獲 3d10 臨時生命值",
 "你以負能量淹沒一名射程內生物。非不死生物必須進行體質豁免，失敗受到 3d10+25 點黯蝕傷害，成功傷害減半；因此死亡的類人生物在你的下一個回合開始時化為殭屍，服從你的口頭命令 24 小時，之後依其本性行動。不死生物則改為獲得 3d10 點臨時生命值。 升環施法：使用的法術位每比五環高一環，傷害增加 1d10。",
 {t:T.action,r:R.feet(60),c:C.vm("a broken bone and a square of black silk"),d:D.instant},
 {level:5,attack:false,parts:[{base:"3d10+25",kind:"damage",up:"1d10"}]}],
["AU","spirit-lantern","Spirit Lantern","魂靈提燈",5,"N",0,0,"ACKW","動作","自身","聲語、姿勢、材料","10 分鐘",
 "提燈以 60 呎微光收集敵人魂魄碎片，消耗碎片造成 4d8＋施法屬性調整值黯蝕傷害、修復不死生物或守護盟友",
 "一盞黑色提燈懸浮在你身邊，散發 60 呎半徑的微光。敵人在微光中死亡時，提燈收集一枚魂魄碎片，上限等同你的施法屬性調整值；法術結束時碎片消散。你可以附贈動作消耗一枚碎片，選擇一種效果：汲取生命——60 呎內一名生物進行體質豁免，失敗受到 4d8＋你的施法屬性調整值點黯蝕傷害，成功減半；修復不死——60 呎內一名不死生物回復 4d8＋你的施法屬性調整值點生命值；守護盟友——直到你的下一個回合開始，攻擊 60 呎內一名生物的攻擊擲骰具有劣勢。",
 {t:T.action,r:R.self,c:C.vsm("a black lantern"),d:D.timed(10,"minute")},
 {level:5,attack:false,parts:[{base:"4d8",kind:"damage",ability:true}]}],
["AU","summon-plant","Summon Plant","召喚植物",5,"C",1,0,"DR","動作","90 呎","聲語、姿勢、材料（藥草、價值至少 500 金幣）","專注，最長 1 小時",
 "召喚植物精魂（真菌／樹木／藤蔓三型擇一）為盟友",
 "在90呎內可見且無生物佔據的位置召喚大型植物精魂，選真菌、巨樹或藤蔓型。精魂友善，與你共用先攻並緊接你的回合行動；口頭指揮不耗動作，未指揮則迴避並遠離危險。生命值歸零或法術結束即消失。 數值（環階即本次法術位環階）：AC 11＋環階（巨樹另＋2）；HP 50＋10×（環階−5）；步行40呎，藤蔓另有攀爬40呎。力量17、敏捷13、體質14、智力10、感知13、魅力10；六項豁免依序＋3、＋1、＋2、＋0、＋1、＋0；被動察覺11，理解施法者語言，熟練加值等於施法者。 巨樹火焰易傷，且對物件及建築的傷害加倍；真菌、藤蔓揮砍易傷。 多重攻擊次數＝環階÷2（向下取整），所有攻擊命中加值等於你的法術攻擊加值。 巨樹、藤蔓猛擊：近戰5呎，1d10＋3＋環階鈍擊。 真菌孢子：近戰5呎或遠程30呎，1d4＋環階毒素，目標中毒至其下回合結束；已中毒的目標額外受3d4毒素。 藤蔓可用附贈動作疾跑或撤離。 來源：使用者指定資料，數值為規則參考；官方原文待核，尚未連動專屬生物面板，由DM結算。",
 {t:T.action,r:R.feet(90),c:C.priced("herbs worth 500+ GP",500,false),d:D.conc(1,"hour")}],
["AU","waves-of-exhaustion","Waves of Exhaustion","力竭波",5,"N",1,0,"SKW","附贈動作","自身","聲語、姿勢、材料","專注，最長 1 分鐘",
 "以魔法動作放出 60 呎錐形，體質豁免失敗增加 1 級力竭（至多 4 級）",
 "法術持續期間，你可以魔法動作放出一波力竭能量，形成 60 呎錐形區域。區域內每個生物必須進行體質豁免，失敗增加 1 級力竭；此法術不能使力竭超過 4 級。法術結束時，由此法術造成的力竭一併移除。",
 {t:T.bonus,r:R.self,c:C.vsm("dried meat"),d:D.conc(1,"minute")}],
["AU","summon-dinosaur","Summon Dinosaur","召喚恐龍",6,"C",1,0,"D","動作","90 呎","聲語、姿勢、材料（拋光鱗片、價值至少 600 金幣）","專注，最長 1 小時",
 "召喚恐龍精魂（甲龍／三角龍／暴龍三型擇一）為盟友",
 "在90呎內可見的空位召喚巨型恐龍精魂，選甲龍、三角龍或暴龍。牠是盟友，共用你的先攻並於你回合後行動；口頭命令不耗動作，未下令則迴避且避險。生命值歸零或法術終止時消失。 數值（環階＝使用的法術位環階）：AC 11＋環階，甲龍額外＋2；HP 60＋10×（環階−6）；速度40呎；力量21、敏捷11、體質15、智力4、感知12、魅力9。六項基礎豁免＋5、＋0、＋2、−3、＋1、−1；力量與體質豁免另加環階÷2（向下取整）。被動察覺11，理解施法者語言，熟練加值等同施法者；甲龍對物件及建築造成雙倍傷害。 多重攻擊數＝環階÷2（向下取整），攻擊加值為你的法術攻擊加值。 暴龍咬擊：近戰10呎，2d10＋5＋環階穿刺；大型或以下目標被擒抱並束縛，逃脫DC為你的法術豁免DC。 三角龍撞擊：近戰5呎，1d10＋5＋環階穿刺；若命中前朝巨型或以下目標直線移動至少20 呎，額外1d10穿刺並使其倒地。 全型態猛擊：近戰10呎，1d10＋5＋環階鈍擊。 來源：使用者指定資料，數值為規則參考；官方原文待核，尚未連動專屬生物面板，由DM結算。",
 {t:T.action,r:R.feet(90),c:C.priced("a polished scale worth 600+ GP",600,false),d:D.conc(1,"hour")}],
["AU","aura-of-evasion","Aura of Evasion","閃避靈光",7,"A",1,0,"SKW","動作","自身","聲語、姿勢","專注，最長 1 分鐘",
 "30 呎散發內你與盟友敏捷豁免具有優勢，豁免減半傷害改為成功全免、失敗減半",
 "你形成 30 呎散發的靈光。法術持續期間，靈光內的你與盟友敏捷豁免具有優勢；若效果允許敏捷豁免使傷害減半，豁免成功改為不受傷害，失敗改為只受一半傷害。失能的生物不能獲得此增益。",
 {t:T.action,r:R.self,c:C.vs,d:D.conc(1,"minute")}],
["AU","fractured-awareness","Fractured Awareness","破碎神識",7,"D",1,0,"BSKW","動作","120 呎","聲語、姿勢","專注，最長 1 分鐘",
 "目標智力豁免，失敗受 12d10 心靈傷害且 D20 檢定具有劣勢",
 "你讓一名射程內生物看見無數未來的幻象，目標必須進行智力豁免。豁免失敗者受到 12d10 點心靈傷害，且在法術持續期間 D20 檢定具有劣勢；豁免成功者只受一半傷害，法術隨即結束。受影響的目標在每個回合結束時可重複豁免，成功則結束自身所受效果。",
 {t:T.action,r:R.feet(120),c:C.vs,d:D.conc(1,"minute")},
 {level:7,attack:false,parts:[{base:"12d10",kind:"damage"}]}],
["AU","power-word-pain","Power Word Pain","律令痛苦",7,"E",0,0,"BSKW","動作","60 呎","聲語","1 分鐘",
 "目標受 6d8 力場傷害；生命值 100 或以下者另被魅惑，速度至多 10 呎且 D20 檢定具有劣勢",
 "你說出痛苦之言，一名射程內生物受到 6d8 點力場傷害。若目標生命值為 100 或以下，它另在法術持續期間被魅惑：速度至多 10 呎，D20 檢定具有劣勢（體質豁免除外）；它嘗試施法時必須先通過體質豁免，否則法術消散、所用動作／附贈動作／反應浪費，但法術位不消耗。被魅惑的目標在每個回合結束時進行體質豁免，成功則結束自身所受效果。",
 {t:T.action,r:R.feet(60),c:C.v,d:D.timed(1,"minute")},
 {level:7,attack:false,parts:[{base:"6d8",kind:"damage"}]}],
["AU","reweave-fate","Reweave Fate","改寫命運",7,"D",0,0,"BCKW","反應（符合觸發條件時）","60 呎","姿勢","即效",
 "反應使 60 呎內 D20 檢定失敗的生物以優勢重擲，成功另獲 6d10 臨時生命值",
 "當你能看見的 60 呎內生物 D20 檢定失敗時，你可以反應施展此法術。該生物以優勢重擲該檢定，必須採用新結果；若檢定成功，該生物另獲得 6d10 點臨時生命值。",
 {t:T.reaction("which you take when a creature you can see within 60 feet of you fails a D20 Test"),r:R.feet(60),c:C.s,d:D.instant}],
["AU","transfix","Transfix","定身魅影",7,"E",1,0,"BKW","動作","自身","聲語、姿勢","專注，最長 1 分鐘",
 "60 呎內生物魅力豁免，失敗被魅惑且失能並朝你移動，回合結束在你 5 呎內受 4d8 心靈傷害",
 "你的容貌變得超凡而迷人。60 呎內一名你能看見的生物必須進行魅力豁免，失敗則在法術持續期間被魅惑。被魅惑期間目標失能；若距離你超過 5 呎，它在自己回合沿最直接路線朝你移動，試圖進入你 5 呎內，移動時不避開藉機攻擊；若回合結束時位於你 5 呎內，受到 4d8 點心靈傷害。目標即將移入造成傷害的地形前可重複豁免，成功則結束自身所受效果。之後你的回合，你可以魔法動作改選另一名生物為目標；已成功通過此法術豁免的生物不能再被選為目標。 升環施法：使用的法術位每比七環高一環，傷害增加 1d8。",
 {t:T.action,r:R.self,c:C.vs,d:D.conc(1,"minute")},
 {level:7,attack:false,parts:[{base:"4d8",kind:"damage",up:"1d8"}]}],
["AU","entrancing-mirrors","Entrancing Mirrors","迷魂魔鏡",8,"I",1,0,"BSKW","動作","90 呎","聲語、姿勢、材料","專注，最長 1 分鐘",
 "至多三名生物智力豁免，失敗受 7d6 心靈傷害並震懾，成功傷害減半",
 "你創造數十面幻影魔鏡，迷惑至多三名射程內你選定的生物，目標必須進行智力豁免。豁免失敗者受到 7d6 點心靈傷害並震懾，震懾期間速度減半；豁免成功者只受一半傷害。震懾的目標在每個回合結束時可重複豁免，成功則結束自身所受效果。",
 {t:T.action,r:R.feet(90),c:C.vsm("a mirror shard"),d:D.conc(1,"minute")},
 {level:8,attack:false,parts:[{base:"7d6",kind:"damage"}]}],
["AU","illusory-dragon","Illusory Dragon","幻影龍",8,"I",1,0,"W","動作","120 呎","姿勢","專注，最長 1 分鐘",
 "創造巨型影龍幻象，敵人感知豁免失敗丟下物品並恐慌；可移動並吐息 6d6 傷害",
 "你以陰影物質在射程內未佔據空間創造一頭巨型影龍幻象。幻象佔據其空間如同一名生物，具有實體感，且免疫所有傷害與狀態。幻象出現時，能看見它的敵人必須進行感知豁免，失敗則丟下手中物品並在法術持續期間恐慌；恐慌的生物在回合結束時若看不見幻象，可重複豁免。你的回合，你可以附贈動作移動幻象至多 60 呎，移動期間可令它吐息，形成 60 呎錐形區域：區域內每個生物進行智力豁免，失敗受到 6d6 點你選定的酸蝕、寒冷、火焰、閃電、黯蝕或毒素傷害，成功減半。生物可以研究動作進行智力（調查）檢定對抗你的法術豁免 DC，成功則識破幻象，能看穿它，且對恐慌與吐息的豁免具有優勢。",
 {t:T.action,r:R.feet(120),c:C.s,d:D.conc(1,"minute")},
 {level:8,attack:false,parts:[{base:"6d6",kind:"damage"}]}],
["AU","iron-body","Iron Body","鋼鐵之軀",8,"T",1,0,"SKW","動作","觸碰","聲語、姿勢、材料（鑽石粉末、價值至少 250 金幣、會消耗）","專注，最長 1 小時",
 "觸碰的自願生物化為活體金屬，抗鈍擊／火焰／穿刺／揮砍，免疫毒素傷害與麻痺／石化／中毒",
 "你觸碰的一名自願生物化為活體金屬。法術持續期間，目標力竭等級不能增加；具有鈍擊、火焰、穿刺與揮砍傷害抗性；免疫毒素傷害以及麻痺、石化與中毒狀態。目標原有的麻痺、石化或中毒狀態立即結束。",
 {t:T.action,r:R.touch,c:C.priced("diamond dust worth 250+ GP",250,true),d:D.conc(1,"hour")}],
["AU","lightning-ring","Lightning Ring","閃電之環",8,"V",1,0,"DSKW","附贈動作","自身","聲語、姿勢、材料","專注，最長 10 分鐘",
 "10 呎散發使生物體質豁免，失敗受 3d6 閃電＋3d6 雷鳴傷害並耳聾；魔法動作射出 6d6 閃電線形",
 "你形成 10 呎散發的閃電之環。當散發進入生物空間、生物進入散發或在其中結束回合時，你可迫使它進行體質豁免：失敗受到 3d6 點閃電傷害加 3d6 點雷鳴傷害，並耳聾 1 分鐘；成功只受一半傷害。法術持續期間，你可以魔法動作射出一道 60 呎長、5 呎寬的閃電線形，區域內每個生物進行敏捷豁免，失敗受到 6d6 點閃電傷害，成功減半。",
 {t:T.bonus,r:R.self,c:C.vsm("fur and a glass ring"),d:D.conc(10,"minute")},
 {level:8,attack:false,parts:[{base:"3d6",kind:"damage"},{base:"3d6",kind:"damage"},{base:"6d6",kind:"damage"}]}],
["AU","moment-of-prescience","Moment of Prescience","剎時預知",8,"D",0,0,"W","反應（符合觸發條件時）","自身","聲語、姿勢","即效",
 "反應將你失敗的 D20 檢定改為 20，或將命中你的攻擊擲骰改為 1",
 "當你 D20 檢定失敗，或生物以攻擊擲骰命中你時，你可以反應施展此法術。將你失敗檢定的擲骰改為 20，或將觸發的攻擊擲骰改為 1。",
 {t:T.reaction("which you take when you fail a D20 Test or when a creature hits you with an attack roll"),r:R.self,c:C.vs,d:D.instant}],
["AU","detonate","Detonate","爆破術",9,"V",0,0,"SKW","動作","500 呎","聲語、姿勢、材料","即效",
 "目標體質豁免，失敗受 10d10 火焰傷害；爆炸波及 60 呎散發內其他生物，敏捷豁免受 10d10 火焰傷害",
 "你引爆一名射程內生物，目標必須進行體質豁免，失敗受到 10d10 點火焰傷害，成功減半。爆炸以目標為源頭，60 呎散發內每名其他生物必須進行敏捷豁免，失敗受到 10d10 點火焰傷害，成功減半；若初始目標因此降至 0 生命值，該敏捷豁免具有劣勢。區域內非魔法、未被穿戴或攜帶的物件受到相同傷害，可燃物件開始燃燒。",
 {t:T.action,r:R.feet(500),c:C.vsm("a piece of tinder"),d:D.instant},
 {level:9,attack:false,parts:[{base:"10d10",kind:"damage"}]}],
["AU","hindsight","Hindsight","回望術",9,"D",1,0,"W","10 分鐘","500 呎","聲語、姿勢、材料（微型沙漏、價值至少 500 金幣、會消耗）","專注，最長 1 小時",
 "觀看射程內過去 10 年的事件幻象，可慢放、暫停、倒轉與快轉",
 "你回望時間的織理，看見射程內過去 10 年間發生的事件幻象，以約每秒一天的速度飛逝。法術持續期間，你可自由慢放、暫停、倒轉或快轉這些幻象。",
 {t:T.minutes(10),r:R.feet(500),c:C.priced("a tiny hourglass worth 500+ GP",500,true),d:D.conc(1,"hour")}],
["AU","invulnerability","Invulnerability","無敵術",9,"A",1,0,"W","動作","自身","聲語、姿勢、材料（精金、價值至少 500 金幣、會消耗）","專注，最長 10 分鐘",
 "法術結束前免疫所有傷害",
 "法術結束前，你免疫所有傷害。",
 {t:T.action,r:R.self,c:C.priced("a piece of adamantine worth 500+ GP",500,true),d:D.conc(10,"minute")}],
["AU","vision-of-elapsing-eons","Vision of Elapsing Eons","亘古一瞥",9,"I",0,0,"BSKW","動作","120 呎","聲語、姿勢","1 分鐘",
 "目標智力豁免，失敗受 10d12 心靈傷害並麻痺，每回合結束重複豁免，失敗再增 1 級力竭",
 "你使一名射程內生物以為自己與周遭正如亘古流逝般崩解，目標必須進行智力豁免。豁免失敗者受到 10d12 點心靈傷害，並在法術持續期間麻痺。麻痺期間目標在每個回合結束時重複豁免：失敗增加 1 級力竭，成功則法術結束。5 呎內生物以動作將目標搖醒時，法術提早結束。",
 {t:T.action,r:R.feet(120),c:C.vs,d:D.timed(1,"minute")},
 {level:9,attack:false,parts:[{base:"10d12",kind:"damage"}]}],
["AU","wail-of-the-banshee","Wail of the Banshee","女妖之嚎",9,"N",0,0,"SKW","動作","60 呎","聲語","即效",
 "至多十名生物，生命值 50 或以下者死亡，其餘體質豁免失敗受 12d10 心靈傷害並耳聾",
 "你發出女妖般的哀嚎，選定至多十名射程內生物。生命值為 50 或以下者直接死亡；生命值超過 50 者必須進行體質豁免，失敗受到 12d10 點心靈傷害並耳聾 1 小時，成功只受一半傷害。聽不見你的生物不受影響。",
 {t:T.action,r:R.feet(60),c:C.v,d:D.instant},
 {level:9,attack:false,parts:[{base:"12d10",kind:"damage"}]}],
// ---- Forgotten Realms: Heroes of Faerûn (FRHOF) ----
["FRHOF","spellfire-flare","Spellfire Flare","魔火閃焰",1,"V",0,0,"SW","動作","60 呎","聲語、姿勢","即效",
 "遠程法術攻擊，目標不因半掩護或四分之三掩護受益，命中受 2d10 光耀傷害",
 "你射出一道魔火，對射程內一名生物進行遠程法術攻擊；目標不因半掩護或四分之三掩護受益。命中時目標受到 2d10 點光耀傷害。 升環施法：使用的法術位每比一環高一環，可多射出一道魔火，各自進行攻擊擲骰，可指向相同或不同目標。",
 {t:T.action,r:R.feet(60),c:C.vs,d:D.instant},
 {level:1,attack:true,parts:[{base:"2d10",kind:"damage"}]}],
["FRHOF","wardaway","Wardaway","破護術",1,"A",0,0,"BCPW","動作","60 呎","聲語、姿勢、材料","即效",
 "目標體質豁免，失敗受 2d4 力場傷害、速度減半且下回合只能用動作或附贈動作其一",
 "一名射程內生物必須進行體質豁免；構裝生物與不死生物自動成功。豁免失敗者受到 2d4 點力場傷害，速度減半直到你的下一個回合開始，且其下一個回合只能採取動作或附贈動作其中之一，不能兩者都用。豁免成功者只受一半傷害。 升環施法：使用的法術位每比一環高一環，傷害增加 2d4。",
 {t:T.action,r:R.feet(60),c:C.vsm("a miniature clay hand"),d:D.instant},
 {level:1,attack:false,parts:[{base:"2d4",kind:"damage",up:"2d4"}]}],
["FRHOF","death-armor","Death Armor","死亡護甲",2,"N",0,0,"SW","動作","觸碰","聲語、姿勢、材料（縞瑪瑙、價值至少 50 金幣、會消耗）","1 小時",
 "觸碰的生物死亡豁免具有優勢，5 呎內近戰命中它的攻擊者每回合一次受 2d4 黯蝕傷害",
 "墨色靈光環繞你觸碰的一名生物。法術持續期間，目標死亡豁免具有優勢；每回合一次，當 5 呎內生物以近戰攻擊擲骰命中目標時，攻擊者受到 2d4 點黯蝕傷害。",
 {t:T.action,r:R.touch,c:C.priced("an onyx worth 50+ GP",50,true),d:D.timed(1,"hour")},
 {level:2,attack:false,parts:[{base:"2d4",kind:"damage"}]}],
["FRHOF","deryans-helpful-homunculi","Deryan's Helpful Homunculi","德里安的勤僕魔像",2,"C",0,1,"CW","動作","自身","聲語、姿勢、材料（寶石粉末、價值至少 100 金幣、會消耗；另需一組你熟練的工匠工具）","8 小時",
 "召喚勤快精魂協助，熟練奧秘與所用工具，製作時視為一名助手使製作時間減半",
 "你召喚一群勤快的精魂小僕，牠們無形且不受傷害。精魂視為熟練奧秘，以及施法時所用的一組工匠工具。你進行製作時，精魂視為一名助手，使製作時間減半。",
 {t:T.action,r:R.self,c:C.priced("powdered gemstones worth 100+ GP and a set of Artisan's Tools you are proficient with",100,true),d:D.timed(8,"hour")}],
["FRHOF","elminsters-elusion","Elminster's Elusion","伊爾明斯特的迴避術",2,"A",1,0,"W","附贈動作","自身","聲語、姿勢","專注，最長 10 分鐘",
 "對法術與魔法效果的豁免具有優勢，豁免減半傷害改為全免",
 "法術持續期間，你對法術與魔法效果的豁免具有優勢；若豁免成功原本只使傷害減半，改為不受傷害。",
 {t:T.bonus,r:R.self,c:C.vs,d:D.conc(10,"minute")}],
["FRHOF","cacophonic-shield","Cacophonic Shield","喧囂護盾",3,"V",1,0,"BSW","動作","自身","聲語、姿勢","專注，最長 10 分鐘",
 "10 呎散發使生物體質豁免，失敗受 3d6 雷鳴傷害並耳聾；你抗雷鳴，遠程攻擊你具有劣勢",
 "你形成 10 呎散發的喧囂護盾，施法時可指定豁免的生物。當散發進入生物空間、生物進入散發或在其中結束回合時，該生物必須進行體質豁免（每回合至多一次）：失敗受到 3d6 點雷鳴傷害並耳聾，直到你的下一個回合開始；成功只受一半傷害。法術持續期間，你具有雷鳴傷害抗性，遠程攻擊擲骰攻擊你時具有劣勢。 升環施法：使用的法術位每比三環高一環，傷害增加 1d6。",
 {t:T.action,r:R.self,c:C.vs,d:D.conc(10,"minute")},
 {level:3,attack:false,parts:[{base:"3d6",kind:"damage",up:"1d6"}]}],
["FRHOF","conjure-constructs","Conjure Constructs","召喚構裝體",3,"C",1,0,"W","動作","60 呎","聲語、姿勢、材料","專注，最長 10 分鐘",
 "召喚構裝精魂群，以魔法動作造成 3d6 力場傷害或給予 1d6＋施法屬性調整值臨時生命值",
 "你召喚一群無形的秩序精魂，化為中型魔冢或其他構裝生物的群體，出現在射程內未佔據空間，持續至法術結束。施法時及之後每個回合，你可以魔法動作命令精魂影響其 5 呎內一名你能看見的生物或物件，選擇一種效果：發條之力——目標進行敏捷豁免，失敗受到 3d6 點力場傷害，成功減半；秩序守護——目標獲得 1d6＋你的施法屬性調整值點臨時生命值。你移動時，可同時將精魂移動至多 30 呎至你能看見的未佔據空間。 升環施法：使用的法術位每比三環高一環，傷害與臨時生命值各增加 1d6。",
 {t:T.action,r:R.feet(60),c:C.vsm("a brass cog"),d:D.conc(10,"minute")},
 {level:3,attack:false,parts:[{base:"3d6",kind:"damage",up:"1d6"}]}],
["FRHOF","laerals-silver-lance","Laeral's Silver Lance","萊拉爾銀槍",3,"V",0,0,"CSW","動作","自身","聲語、姿勢、材料（銀針、價值至少 250 金幣）","即效",
 "120 呎長線內選定生物力量豁免，失敗受 3d10 力場傷害並倒地，成功傷害減半",
 "你射出一道銀色長槍，形成 120 呎長、5 呎寬的線形區域。區域內你選定的每個生物必須進行力量豁免，失敗受到 3d10 點力場傷害並倒地，成功只受一半傷害。 升環施法：使用的法術位每比三環高一環，傷害增加 1d10。",
 {t:T.action,r:R.self,c:C.priced("a silver pin worth 250+ GP",250,false),d:D.instant},
 {level:3,attack:false,parts:[{base:"3d10",kind:"damage",up:"1d10"}]}],
["FRHOF","sylunes-viper","Sylune's Viper","希露妮毒蛇",3,"C",0,0,"DW","附贈動作","自身","聲語、姿勢、材料","1 小時",
 "獲得 15 點臨時生命值與等同速度的攀爬速度，魔法動作毒咬遠程法術攻擊造成 1d6 力場傷害並中毒失能",
 "你獲得 15 點臨時生命值；臨時生命值耗盡時法術提早結束。法術持續期間，你具有等同速度的攀爬速度。你可以魔法動作進行毒咬：對 50 呎內一名生物進行遠程法術攻擊，命中造成 1d6 點力場傷害，目標中毒直到你的下一個回合開始，中毒期間另失能。 升環施法：使用的法術位每比三環高一環，臨時生命值增加 5 點，毒咬傷害增加 1d6。",
 {t:T.bonus,r:R.self,c:C.vsm("a snake fang"),d:D.timed(1,"hour")},
 {level:3,attack:true,parts:[{base:"1d6",kind:"damage",up:"1d6"}]}],
["FRHOF","backlash","Backlash","反衝術",4,"A",0,0,"BSKW","反應（符合觸發條件時）","60 呎","聲語","即效",
 "反應減免 4d6＋施法屬性調整值傷害，來源生物體質豁免失敗另受 4d6 力場傷害",
 "當你受到傷害時，你可以反應施展此法術，將該傷害減免 4d6＋你的施法屬性調整值。若傷害來自射程內生物，該生物必須進行體質豁免，失敗受到 4d6 點力場傷害，成功減半。 升環施法：使用的法術位每比四環高一環，減免量與力場傷害各增加 1d6。",
 {t:T.reaction("which you take when you take damage"),r:R.feet(60),c:C.v,d:D.instant},
 {level:4,attack:false,parts:[{base:"4d6",kind:"damage",up:"1d6"}]}],
["FRHOF","doomtide","Doomtide","厄運之潮",4,"C",1,0,"BCK","動作","120 呎","聲語、姿勢、材料","專注，最長 1 分鐘",
 "20 呎半徑魔法黑暗球體，感知豁免失敗受 5d6 心靈傷害且豁免減 1d6，球體每回合遠離你 10 呎",
 "你在射程內創造一個 20 呎半徑的魔法黑暗球體；強風可將其吹散並結束法術。生物在球體出現時位於其中、球體移入其空間、進入球體或在其中結束回合時，必須進行感知豁免（每回合至多一次）：失敗受到 5d6 點心靈傷害，且直到其下一個回合結束，豁免擲骰減去 1d6；成功只受一半傷害。你的每個回合開始時，球體朝遠離你的方向移動 10 呎。 環法施法：至少五名副施法者參與時，另消耗一串潘德莫尼姆黑珍珠，射程提高為 1 哩，持續至被解除且不需專注；每名副施法者須消耗一個三環或更高法術位，否則法術失敗。任一參與者再參與另一場厄運之潮環法時，此法術提早結束。",
 {t:T.action,r:R.feet(120),c:C.vsm("soot and a dried eel"),d:D.conc(1,"minute")},
 {level:4,attack:false,parts:[{base:"5d6",kind:"damage"}]}],
["FRHOF","spellfire-storm","Spellfire Storm","魔火風暴",4,"V",1,0,"SW","動作","60 呎","聲語、姿勢","專注，最長 1 分鐘",
 "半徑 20 呎高 20 呎魔火柱體，體質豁免失敗受 4d10 光耀傷害，柱內施法可能消散",
 "你在射程內一點召喚魔火之柱，形成半徑 20 呎、高 20 呎的柱狀區域，散發明亮光線；施法時可指定豁免的生物。生物在區域出現時位於其中、每回合第一次進入或在其中結束回合時，必須進行體質豁免（每回合至多一次）：失敗受到 4d10 點光耀傷害，成功減半。在區域內施法的生物必須進行體質豁免，失敗則法術消散、所用動作／附贈動作／反應浪費，但法術位不消耗。 升環施法：使用的法術位每比四環高一環，傷害增加 1d10。 環法施法：另消耗一顆價值至少 25000 金幣的藍星光藍寶石，射程提高為 1 哩且不需專注；每名副施法者須消耗一個三環或更高法術位，否則法術失敗。副施法者 1–3 名時柱體半徑與高各 40 呎、持續 1 小時；4–6 名時各 60 呎、持續 8 小時；7 名以上時各 100 呎、持續 24 小時。任一參與者再參與另一場魔火風暴環法時，此法術提早結束。",
 {t:T.action,r:R.feet(60),c:C.vs,d:D.conc(1,"minute")},
 {level:4,attack:false,parts:[{base:"4d10",kind:"damage",up:"1d10"}]}],
["FRHOF","alustriels-mooncloak","Alustriel's Mooncloak","艾拉斯卓的月輝斗篷",5,"A",1,0,"BDRW","動作","自身","聲語、姿勢、材料（月光石、價值至少 50 金幣）","專注，最長 1 分鐘",
 "20 呎散發微光內你與盟友獲半掩護並抗寒冷／閃電／光耀，可結束法術改為豁免成功或回復 4d10＋施法屬性調整值生命",
 "月光填滿你周圍 20 呎散發，散發微光。法術持續期間，散發內的你與盟友具有半掩護，並具有寒冷、閃電與光耀傷害抗性。法術持續期間，你可選擇一種效果並立即結束法術：解放——當你為避免或結束恐慌、擒抱或束縛狀態的豁免失敗時，你可以反應改為豁免成功；休憩——以魔法動作使你或散發內一名盟友回復 4d10＋你的施法屬性調整值點生命值。",
 {t:T.action,r:R.self,c:C.priced("a moonstone worth 50+ GP",50,false),d:D.conc(1,"minute")},
 {level:5,attack:false,parts:[{base:"4d10",kind:"heal",ability:true}]}],
["FRHOF","songals-elemental-suffusion","Songal's Elemental Suffusion","桑格爾的元素灌注",5,"T",1,0,"DSW","動作","自身","聲語、姿勢、材料（珍珠、價值至少 100 金幣）","專注，最長 1 分鐘",
 "選擇一種元素抗性並獲 30 呎飛行速度，每回合開始放出 15 呎散發，敏捷豁免失敗受 2d6 元素傷害並倒地",
 "你選擇酸蝕、寒冷、火焰、閃電或雷鳴其一，獲得該類型傷害抗性，並具有 30 呎飛行速度且能懸停。施法時及之後你的每個回合開始時，你放出元素脈衝，形成 15 呎散發：散發內你選定的每個生物必須進行敏捷豁免，失敗受到 2d6 點所選類型傷害並倒地，成功只受一半傷害。 環法施法：施法時間改為 1 分鐘，持續改為專注最長 10 分鐘；每名副施法者可使脈衝多影響一名生物（至多多九名），每名副施法者須消耗一個二環或更高法術位。",
 {t:T.action,r:R.self,c:C.priced("a pearl worth 100+ GP",100,false),d:D.conc(1,"minute")},
 {level:5,attack:false,parts:[{base:"2d6",kind:"damage"}]}],
["FRHOF","dirge","Dirge","悲慟挽歌",6,"E",1,0,"BC","動作","自身","聲語","專注，最長 1 分鐘",
 "60 呎散發內生物不能回復生命，體質豁免失敗受 3d10 黯蝕傷害並倒地，成功傷害減半且速度減半",
 "你唱起挽歌，形成 60 呎散發；施法時可指定豁免的生物。散發內其他生物不能回復生命值。當散發進入生物空間、生物進入散發或在其中結束回合時，該生物必須進行體質豁免（每回合至多一次）：失敗受到 3d10 點黯蝕傷害並倒地；成功只受一半傷害且速度減半。 環法施法：至少兩名副施法者參與時，持續改為專注最長 10 分鐘；豁免失敗者另增加 1 級力竭，該力竭存在期間，長休既不回復其生命值也不降低其力竭。每名副施法者須消耗一個四環或更高法術位。",
 {t:T.action,r:R.self,c:C.v,d:D.conc(1,"minute")},
 {level:6,attack:false,parts:[{base:"3d10",kind:"damage"}]}],
["FRHOF","elminsters-effulgent-spheres","Elminster's Effulgent Spheres","伊爾明斯特的輝光球",6,"V",0,0,"DSW","動作","自身","聲語、姿勢、材料（蛋白石、價值至少 1000 金幣）","1 小時",
 "六顆輝光球環繞你，反應吸收元素傷害獲抗性，或附贈動作射出造成 3d6 元素傷害",
 "六顆彩色光球環繞你運行。法術持續期間，你可使用以下效果：吸收能量——當你受到酸蝕、寒冷、火焰、閃電或雷鳴傷害時，你可以反應消耗一顆光球，獲得觸發傷害類型的抗性，直到你的下一個回合開始；能量爆發——以附贈動作將一顆光球射向 120 呎內一名目標，進行遠程法術攻擊，命中造成 3d6 點你選定的酸蝕、寒冷、火焰、閃電或雷鳴傷害；光球無論命中與否都消耗。光球耗盡時法術提早結束。 升環施法：使用的法術位每比六環高一環，光球多一顆。",
 {t:T.action,r:R.self,c:C.priced("an opal worth 1,000+ GP",1000,false),d:D.timed(1,"hour")},
 {level:6,attack:true,parts:[{base:"3d6",kind:"damage"}]}],
["FRHOF","simbuls-synostodweomer","Simbul's Synostodweomer","欣布的法愈秘術",7,"T",0,0,"SW","動作","觸碰","聲語、姿勢","1 小時",
 "觸碰的生物以法術位施法時，可擲等同環階顆生命骰回復生命",
 "法術持續期間，目標以法術位施展法術時，可擲數量等同該法術位環階的未消耗生命骰，回復等同擲骰總和加你的施法屬性調整值的生命值；所擲生命骰隨之消耗。",
 {t:T.action,r:R.touch,c:C.vs,d:D.timed(1,"hour")}],
["FRHOF","holy-star-of-mystra","Holy Star of Mystra","密斯特拉聖星",8,"V",1,0,"CW","附贈動作","自身","聲語、姿勢","專注，最長 1 分鐘",
 "聖星給予四分之三掩護，附贈動作遠程法術攻擊命中造成 4d10＋施法屬性調整值力場或光耀傷害",
 "一顆發光光點懸浮在你上方，散發 5 呎明亮光線與再 5 呎微光。法術持續期間，你具有四分之三掩護。施法時及之後你的回合，你可以附贈動作對 120 呎內一名生物進行遠程法術攻擊，命中造成 4d10＋你的施法屬性調整值點力場或光耀傷害（由你選擇）。若你對一道只以你為目標、不創造區域的七環或更低法術豁免成功，你可以反應將該法術反彈回原施法者，由其以自身法術豁免 DC 進行豁免。",
 {t:T.bonus,r:R.self,c:C.vs,d:D.conc(1,"minute")},
 {level:8,attack:true,parts:[{base:"4d10",kind:"damage",ability:true}]}],
["FRHOF","blade-of-disaster","Blade of Disaster","災厄之刃",9,"C",1,0,"SKW","附贈動作","60 呎","聲語、姿勢","專注，最長 1 分鐘",
 "創造 3 呎刃形裂隙，兩次近戰法術攻擊命中各造成 10d6 力場傷害，18 以上重擊",
 "你在射程內創造一道 3 呎長的刃形位面裂隙，立即對裂隙 5 呎內生物或物件進行至多兩次近戰法術攻擊。命中造成 10d6 點力場傷害；d20 擲出 18 或以上即為重擊。之後你的回合，你可以附贈動作將裂隙移動至多 60 呎並重複兩次攻擊；攻擊可指向相同或不同目標。災厄之刃能無害穿過屏障，包括力場牆。",
 {t:T.bonus,r:R.feet(60),c:C.vs,d:D.conc(1,"minute")},
 {level:9,attack:true,parts:[{base:"10d6",kind:"damage"}]}],
// ---- Sword Coast Adventurer's Guide (SCAG, TCE reprint text) ----
["SCAG","booming-blade","Booming Blade","轟雷劍",0,"V",0,0,"AKSW","動作","自身","姿勢、材料（一把近戰武器、價值至少 1 銀幣）","1 輪",
 "近戰武器攻擊命中附加轟鳴能量，目標自願移動 5 呎以上受 1d8 雷鳴傷害",
 "你揮舞施法所用的武器，對 5 呎內一名生物進行一次近戰武器攻擊。命中時，目標承受該武器攻擊的正常效應，並被轟鳴能量包覆，直到你的下一個回合開始。若目標在此之前自願移動 5 呎以上，它受到 1d8 點雷鳴傷害，法術結束。 戲法強化：到達特定等級後，近戰攻擊命中時額外造成雷鳴傷害，且移動觸發的傷害提高：5級（命中額外 1d8、移動 2d8）、11級（命中額外 2d8、移動 3d8）、17級（命中額外 3d8、移動 4d8）。",
 {t:T.action,r:R.self,c:C.sm("a melee weapon worth 1+ SP", 0.1),d:D.round(1)}],
["SCAG","green-flame-blade","Green-Flame Blade","翠炎劍",0,"V",0,0,"AKSW","動作","自身","姿勢、材料（一把近戰武器、價值至少 1 銀幣）","即效",
 "近戰武器攻擊命中時，翠綠火焰跳向第一目標 5 呎內的另一名生物，造成等同施法屬性調整值的火焰傷害",
 "你揮舞施法所用的武器，對 5 呎內一名生物進行一次近戰武器攻擊。命中時，目標承受該武器攻擊的正常效應，翠綠火焰隨即自目標躍向其 5 呎內另一名你能看見且由你選擇的不同生物，該生物受到等同你施法屬性調整值的火焰傷害。 戲法強化：到達特定等級後，近戰攻擊命中時額外造成火焰傷害，且第二名生物受到的傷害提高：5級（命中額外 1d8、第二名 1d8＋施法屬性調整值）、11級（命中額外 2d8、第二名 2d8＋施法屬性調整值）、17級（命中額外 3d8、第二名 3d8＋施法屬性調整值）。",
 {t:T.action,r:R.self,c:C.sm("a melee weapon worth 1+ SP", 0.1),d:D.instant}],
["SCAG","lightning-lure","Lightning Lure","閃電誘引",0,"V",0,0,"AKSW","動作","自身","聲語","即效",
 "15 呎內一名生物力量豁免，失敗被朝你拉近至多 10 呎，進入你 5 呎內受 1d8 閃電傷害",
 "你創造一道閃電套索，擊向 15 呎內一名你能看見的生物。目標必須成功通過一次力量豁免，否則被沿直線朝你拉近至多 10 呎；若它因此進入你 5 呎內，它受到 1d8 點閃電傷害。 戲法強化：到達特定等級後，此戲法的傷害將增加 1d8：5級（2d8）、11級（3d8）、17級（4d8）。",
 {t:T.action,r:R.self,c:C.v,d:D.instant},
 {level:0,attack:false,parts:[{base:"1d8",kind:"damage",scale:{"1":"1d8","5":"2d8","11":"3d8","17":"4d8"}}]}],
["SCAG","sword-burst","Sword Burst","劍刃爆發",0,"C",0,0,"AKSW","動作","自身","聲語","即效",
 "你以外的 5 呎內每個生物敏捷豁免，失敗受 1d6 力場傷害",
 "你創造一圈瞬間成形的幽靈劍刃橫掃周身，你以外的 5 呎內每個生物必須成功通過一次敏捷豁免，否則受到 1d6 點力場傷害。 戲法強化：到達特定等級後，此戲法的傷害將增加 1d6：5級（2d6）、11級（3d6）、17級（4d6）。",
 {t:T.action,r:R.self,c:C.v,d:D.instant},
 {level:0,attack:false,parts:[{base:"1d6",kind:"damage",scale:{"1":"1d6","5":"2d6","11":"3d6","17":"4d6"}}]}],
];

const SOURCE_LABELS = {
  AU: "擴充 · Arcana Unleashed",
  FRHOF: "擴充 · 費倫 Heroes of Faerûn",
  SCAG: "擴充 · Sword Coast Adventurer's Guide",
};

function main() {
  const counts = {};
  for (const row of SPELLS) counts[row[0]] = (counts[row[0]] || 0) + 1;
  if (counts.AU !== 33 || counts.FRHOF !== 19 || counts.SCAG !== 4)
    throw new Error("Expansion counts drifted: " + JSON.stringify(counts));
  const ids = new Set(SPELLS.map((r) => r[1]));
  if (ids.size !== SPELLS.length) throw new Error("Duplicate expansion spell id");

  const tuples = SPELLS.map(([src, id, en, zh, lv, school, con, rit, cls, time, range, comp, dur, short, , sig]) =>
    [id, "", en, zh, lv, school, con, rit, cls, time, range, comp, dur, short, sig, src]);
  const rules = Object.fromEntries(SPELLS.map((r) => [r[1], r[14]]));
  const dice = Object.fromEntries(
    SPELLS.filter((r) => r[16]).map((r) => [r[2], r[16]]));

  const out = `/* 擴充法術資料（2024）：Arcana Unleashed 33 道 + Forgotten Realms: Heroes of Faerûn 19 道 + Sword Coast Adventurer's Guide 4 道。
   由 scripts/build-spell-expansion-catalog.mjs 產生，勿直接編輯本檔。
   功效為本站自撰精簡摘要（非逐字翻譯），2026-12-23 以公開法術清單逐項核對數字；
   戰鬥魔寵已有生物面板；植物及恐龍精魂數值已依使用者指定資料補入原創摘要，官方英文原文待核。
   SCAG 四道戲法文字採塔莎萬法鍋（TCE）重刊現行版，來源標示依站主裁決掛 SCAG。
   本檔須在 spells-phb-2024.js 與 spell-rules-2024.js 之後、quick-facts／preview／glance 之前載入：
   將 56 道擴充法術以相同 tuple 形狀併入 SPELLS_2024_TUPLES（PHB 釘版 391 不動，執行期共 447），
   全文併入 SPELLS_2024_FULL_RULES，tuple 第 16 欄為來源代碼（AU／FRHOF／SCAG）。
   職業代碼 A＝奇械師（AU 職業表有、創角尚無此職業，僅百科／篩選顯示）。
   fvttItemId 為空字串：擴充法術無 FVTT 對齊資料，不捏造。 */
(function () {
"use strict";
var SOURCE_LABELS = ${JSON.stringify(SOURCE_LABELS)};
var TUPLES = ${JSON.stringify(tuples)};
var RULES = ${JSON.stringify(rules)};
var DICE = ${JSON.stringify(dice)};
var tuples = globalThis.SPELLS_2024_TUPLES || (globalThis.SPELLS_2024_TUPLES = []);
var rules = globalThis.SPELLS_2024_FULL_RULES || (globalThis.SPELLS_2024_FULL_RULES = {});
var seen = new Set(tuples.map(function (r) { return r[0]; }));
var byId = {};
for (var i = 0; i < TUPLES.length; i++) {
  var row = TUPLES[i];
  if (seen.has(row[0])) continue;
  seen.add(row[0]);
  tuples.push(row);
  if (!rules[row[0]]) rules[row[0]] = RULES[row[0]];
  byId[row[0]] = row[15];
}
// Player presentation removes audited editorial provenance only; raw source
// text is retained for review and manual adjudication remains explicit.
globalThis.playerSpellRuleText2024 = function(id,value){
  var text=String(value||"");
  if(id==="battle-familiar")return text.replace("數值依使用者指定資料整理，官方英文原文待核。","");
  if(id==="summon-plant"||id==="summon-dinosaur")return text.replace("來源：使用者指定資料，數值為規則參考；官方原文待核，尚未連動專屬生物面板，由DM結算。","召喚生物的行動與效果由 DM 結算。");
  return text;
};
globalThis.SPELL_EXPANSION_2024 = Object.freeze({
  sourceLabels: Object.freeze(SOURCE_LABELS),
  sourceById: Object.freeze(byId),
  counts: Object.freeze({ AU: ${counts.AU}, FRHOF: ${counts.FRHOF}, SCAG: ${counts.SCAG}, total: ${SPELLS.length} }),
  dice: DICE,
});
})();
`;
  const target = resolve(root, "assets/data/spell-expansion-2024-catalog.js");
  if (process.argv.includes("--check")) {
    if (readFileSync(target, "utf8").replace(/\r\n/g, "\n") !== out)
      throw new Error("SPELL_EXPANSION_CATALOG_STALE: rerun scripts/build-spell-expansion-catalog.mjs");
    console.log("PASS spell expansion catalog matches generator (AU 33 + FRHOF 19 + SCAG 4)");
  } else {
    writeFileSync(target, out, "utf8");
    console.log("Generated assets/data/spell-expansion-2024-catalog.js (AU 33 + FRHOF 19 + SCAG 4 = 56)");
  }
}
main();
