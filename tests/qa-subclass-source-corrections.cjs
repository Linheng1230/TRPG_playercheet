"use strict";
// Regression for reviewed factual trigger/recipient constraints; does not mark candidate source text as fully verified.
// Sources: D&D Beyond RTHW/AU publisher previews and user-approved 5R translation reference.
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),ctx={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,"assets/data/feature-5r-full-rules.js"),"utf8"),ctx);
const rules=ctx.window.ZIZI_5R_FULL_FEATURE_RULES;
const parts={
 "法師|咒法系|強化咒法|6":["每個該生物首次出現","只有該生物仍保有這些臨時生命值","並非施法者獲抗性"],
 "邪術師|殘影宗主|殘影化身|14":["使90呎內的殘影夥伴","角色本人不變形"],
 "邪術師|殘影宗主|殘影夥伴|3":["進行1分鐘魔法儀式"],
 "武僧|神秘武者|法術連擊|6":["施法時間為動作的術士戲法","替換一次徒手打擊"],
 "武僧|神秘武者|震懾法術|11":["無論震懾打擊的目標豁免成功或失敗"],
 "戰士|奧術射手|導引射擊|7":["具彈藥特性的武器","重新擲攻擊檢定"],
 "邪術師|不死宗主|墓地之觸|6":["施放會造成傷害的法術時","攻擊檢定命中且造成黯蝕"],
 "邪術師|不死宗主|靈魂投射|14":["飛行速度等同其步行速度"],
 "遊蕩者|鬼魅|逝者信物|9":["以魔法動作摧毀","若知道該信物原主"],
 "遊蕩者|鬼魅|死亡之友|17":["同時作用於原偷襲目標及第二名目標","不改變偷襲本身的傷害類型"],
 "牧師|墳墓領域|生死輪迴|3":["透過法術或攻擊檢定","生命值未滿"],
 "牧師|奧秘領域|奧秘引導|3":["該法術的一名目標","成功通過該法術的第一次豁免"],
 "法師|變化系|精進變化石|10":["最多兩項不同增益","兩種抗性但類型必須不同","獨立用量","保留記憶、溝通","不自動免除"],
 "法師|變化系|變化石|3":["再次創造此石才消失","法師法術施法法器","消耗法術位"],
 "法師|變化系|變形法術|3":["水下可用附贈動作疾行","2d6同類型傷害","維持專注"],
 "法師|變化系|變化大師|14":["需花10分鐘完成處理","向下取整","詛咒物品同調","自願生物"],
 "法師|死靈系|不死僕從|6":["持有法術書","你控制且位於60呎內","皆可選擇視同提高一環","生命值上限與目前生命值","尋獲魔寵屬咒法學派"],
 "法師|死靈系|死靈法術|3":["通常允許的野獸形態","指定生物類型為不死生物","不限其生物類型"],
 "法師|死靈系|不死強化|14":["任意數量","以死靈學派法術創造或召喚","長休回復一次"],
 "法師|死靈系|生命抽取|10":["受到傷害而進入浴血","受你控制"],
 "法師|死靈系|屍爆|14":["持有法術書","其下回合開始前"],
 "法師|惑控系|催眠凝視|3":["一名你可見的生物","魔法動作","法術豁免DC","既看不見也聽不見"],
 "法師|惑控系|分裂惑控|6":["額外目標","可選擇","智力調整值（最低0）"],
 "法師|惑控系|本能魅惑|10":["攻擊者命中你時","使該次攻擊不命中你","另行判定是否命中"],
 "法師|惑控系|改變記憶|14":["消耗法術位","選擇其中一名","法術結束前一次","法術豁免DC"],
 "戰士|奧術射手|奧術箭矢|7":["非魔法彈藥","可見的堅固表面","被動察覺","每個物件最多一把鎖","300呎","無需動作","不恢復生命值"],
 "遊俠|空洞守衛|腐朽與暴虐|11":["變身期間武器攻擊命中"],
 "術士|幽影術法|幽影形態|18":["同一次啟動天生魔源","無需動作解除","6點魔源點","只恢復使用次數","力場與光耀","1d10"],
 "術士|幽影術法|凶兆之獸|6":["再次施放時先前召喚立即結束"]
};
for(const [key,expected] of Object.entries(parts)){
 assert.equal(typeof rules[key],"string",key);
 for(const phrase of expected)assert(rules[key].includes(phrase),key+": "+phrase);
 assert(rules[key].includes("待核"),key+" candidate marker");
}
assert(!rules["邪術師|殘影宗主|殘影夥伴|3"].includes("歸零1分鐘後恢復"));
assert(!rules["法師|咒法系|強化咒法|6"].includes("施法者對除"));
vm.runInNewContext(fs.readFileSync(path.join(root,"assets/data/subclass-expansion-2024.js"),"utf8"),ctx);
const secondary=ctx.window.ZIZI_5R_SUBCLASS_EXPANSION.rules;
for(const [key,phrases] of Object.entries({
 "術士|暗影術法|幽影形態|18":["同一次啟動天生魔源","無需動作解除","6點魔源點","只恢復使用次數"],
 "戰士|奧術射手|魔法彈藥|7":["非魔法彈藥","被動察覺","每個物件最多一把鎖","300呎","無需動作"],
 "法師|惑控師|催眠存在|3":["一名你可見的生物","魔法動作","法術豁免DC","既看不見也聽不見"],
 "法師|惑控師|分裂惑控|6":["額外目標","可選擇","智力調整值（最低0）"],
 "法師|惑控師|本能魅惑|10":["另行判定是否命中"],
 "法師|惑控師|記憶篡改|14":["消耗法術位","選擇其中一名","法術結束前一次","法術豁免DC"]
}))for(const phrase of phrases)assert(secondary[key].includes(phrase),key+": "+phrase);
console.log("PASS reviewed subclass source triggers and recipients",Object.keys(parts).length);
