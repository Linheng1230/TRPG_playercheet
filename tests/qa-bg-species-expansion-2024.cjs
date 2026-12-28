"use strict";
/* 背景／物種擴充（FRHoF 18 + AU 10 + RTHW 2）資料與接線驗證。
 * 欄位真值：5etools 公開資料（adamrusted/5etools-src 鏡像 data/backgrounds.json、data/feats.json）
 * 於 2026-12-23 逐項核對；Genie Touched 起源專長以其 entries 正文（Magic Initiate (Wizard)）補正結構化欄位缺漏；
 * Mulhorandi Tomb Raider 方案 A 金額 26 GP 依其裝備正文（Waterskin 26 GP）。
 * EFotA（艾伯倫）背景 17／物種 5／龍紋專長 13 已依使用者 2026-12-24 裁決全數抽除、先不加入，
 * 本 QA 另斷言站內不得出現 efa-2025／艾伯倫 條目（解禁後再另批恢復）。 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

function pick(name, next, scope = {}) {
  const start = html.indexOf("const " + name + "=");
  const end = html.indexOf(next, start);
  assert.ok(start >= 0 && end > start, "boundary " + name);
  const ctx = { ...scope };
  vm.runInNewContext(html.slice(start, end) + "\n;this.value=" + name + ";", ctx, { timeout: 3000 });
  return JSON.parse(JSON.stringify(ctx.value));
}
const SKILLS = ["運動","雜技","巧手","隱匿","奧秘","歷史","調查","自然","宗教","動物馴養","洞悉","醫藥","察覺","求生","欺瞞","威嚇","表演","說服"];
const AB = ["str","dex","con","int","wis","cha"];
const ARTISAN = ["煉金工具","釀酒工具","書法工具","木匠工具","製圖工具","鞋匠工具","廚具","玻璃工具","珠寶工具","皮匠工具","石工工具","繪畫工具","陶匠工具","鐵匠工具","修補工具","織布工具","木雕工具"];
const INSTRUMENTS = ["風笛","鼓","揚琴","長笛","魯特琴","里拉琴","號角","排笛","蘆笛","提琴"];
const GAMING = ["骰子組","龍棋組","撲克牌組","三龍牌組"];
const TOOLS = new Set([...ARTISAN, ...INSTRUMENTS, ...GAMING, "書法用具", "盜賊工具","易容工具","偽造工具","草藥工具","領航工具","毒藥工具","一種工匠工具","一種樂器","一種賭具"]);

const backgrounds = pick("BACKGROUNDS_2024", "/* 2024 起源專長");
const species = pick("SPECIES_2024", "/* 2014 PHB 核心起源資料");
const gear = pick("BG_GEAR_2024", "function resolvedBgGear24", { S: { bg: null, bgChoice2024: {} } });
const toolChoices = (() => {
  const start = html.indexOf("const BG_TOOL_CHOICES_2024=");
  const end = html.indexOf("function classChoiceStore2024", start);
  assert.ok(start >= 0 && end > start, "boundary BG_TOOL_CHOICES_2024");
  const ctx = { ARTISAN_TOOLS_2014: ARTISAN, INSTRUMENTS_2014: INSTRUMENTS, GAMING_2014: GAMING };
  vm.runInNewContext(html.slice(start, end) + "\n;this.value=Object.fromEntries(Object.entries(BG_TOOL_CHOICES_2024).map(([k,f])=>[k,f()]));", ctx, { timeout: 3000 });
  return ctx.value;
})();
assert.equal(backgrounds.length, 46, "背景總數 16 核心 + 18 FRHoF + 10 AU + 2 RTHW 普通起源");
assert.equal(species.length, 10, "物種總數 10 核心 + 0 擴充");
const expBg = backgrounds.filter(b => b.expansion2024);
const expSp = species.filter(s => s.expansion2024);
assert.equal(expBg.length, 30);
assert(expBg.every(b=>!/原文待核|擴充候選|已核對|審核中|使用者指定/.test([b.desc,b.sourceLabel].join(" "))),"player background descriptions must not expose internal reviewer notes");
assert(species.every(b=>!/原文待核|擴充候選|已核對|審核中|使用者指定/.test([b.desc,...b.traits].join(" "))),"species cards must not expose internal review notes");
assert.equal(expSp.length, 0, "擴充物種應為 0（EFotA 先不加入）");
assert.equal(expBg.filter(b => b.source === "frhof-2025").length, 18, "FRHoF 背景 18");
assert.equal(expBg.filter(b => b.source === "au-2026").length, 10, "AU 背景 10");
assert.equal(expBg.filter(b => b.source === "rthw-2026").length, 2, "RTHW 普通起源背景2");
assert.ok(!backgrounds.some(b=>["迷霧行者","通靈媒者"].includes(b.n)), "Dark Gift限定背景不進可選池");

// EFotA 抽除回歸斷言：任何 efa-2025／艾伯倫 條目不得存在
assert.ok(!backgrounds.some(b => b.source === "efa-2025"), "背景不得含 efa-2025");
assert.ok(!species.some(s => s.source === "efa-2025"), "物種不得含 efa-2025");
assert.ok(!html.includes("efa-2025"), "index.html 不得含 efa-2025");
assert.ok(!html.includes("艾伯倫"), "index.html 不得含艾伯倫");

// 專長解析：PHB 起源專長 + 擴充目錄（不得含 efa-2025 龍紋）
const win = {}; win.window = win;
vm.runInNewContext(fs.readFileSync(path.join(root, "assets/data/feat-expansion-2024-catalog.js"), "utf8"), win);
const catalog = win.ZIZI_EXPANSION_FEATS_2024;
assert.equal(catalog.length, 81, "擴充專長目錄 81");
assert.equal(catalog.filter(f => f.source === "efa-2025").length, 0, "EFA 龍紋專長應為 0");
const PHB_ORIGIN = new Set(["警覺","匠人","治療者","幸運","樂師","蠻力攻擊者","多才多藝","酒館鬥士","堅韌","法術新手(牧師)","法術新手(德魯伊)","法術新手(法師)"]);
vm.runInNewContext(fs.readFileSync(path.join(root, "assets/data/feat-expansion-au-rhw-2024.js"), "utf8"), win);
const catalogNames = new Set([...catalog,...win.ZIZI_EXPANSION_AU_RHW_FEATS_2024].map(f => f.n));

// 每項擴充背景欄位實證值（ab/sk/tool/feat/gp 皆對照公開資料）
const EXPECT = {
  "瓊達斯掠劫者": [["str","dex","wis"], ["運動","巧手"], "織布工具", "多才多藝", 38],
  "死魔法區居民": [["str","con","wis"], ["醫藥","求生"], "皮匠工具", "治療者", 32],
  "拜龍教徒": [["dex","con","int"], ["欺瞞","隱匿"], "書法用具", "拜龍教入門者", 30],
  "翠綠閒庭照護者": [["con","int","wis"], ["自然","求生"], "草藥工具", "翠綠閒庭雛鳥", 13],
  "焰拳傭兵": [["str","con","cha"], ["威嚇","察覺"], "鐵匠工具", "堅韌", 4],
  "巨靈觸碰者": [["dex","wis","cha"], ["察覺","說服"], "玻璃工具", "法術新手(法師)", 2],
  "豎琴手": [["dex","int","cha"], ["表演","巧手"], "易容工具", "豎琴手特務", 14],
  "冰釣者": [["str","dex","con"], ["動物馴養","運動"], "木雕工具", "警覺", 32],
  "鐵腕教團騎士": [["str","int","wis"], ["運動","醫藥"], "鐵匠工具", "鐵腕教團新手", 9],
  "領主聯盟封臣": [["str","int","cha"], ["洞悉","說服"], "書法用具", "領主聯盟特務", 13],
  "月井朝聖者": [["con","wis","cha"], ["自然","表演"], "繪畫工具", "法術新手(德魯伊)", 38],
  "穆爾霍蘭德盜墓者": [["dex","con","int"], ["調查","宗教"], "石工工具", "幸運", 26],
  "秘鎖守護者": [["int","wis","cha"], ["奧秘","歷史"], "珠寶工具", "匠人", 16],
  "紫龍侍從": [["str","wis","cha"], ["動物馴養","洞悉"], "領航工具", "紫龍新兵", 9],
  "萊瑟曼流浪者": [["str","con","cha"], ["威嚇","察覺"], "製圖工具", "堅韌", 23],
  "影主流亡者": [["dex","int","cha"], ["雜技","隱匿"], "盜賊工具", "蠻力攻擊者", 3],
  "咒火入門者": [["con","int","cha"], ["奧秘","察覺"], "一種賭具", "咒火火花", 36],
  "散塔林傭兵": [["str","dex","cha"], ["威嚇","察覺"], "偽造工具", "散塔林打手", 11],
  "第九羽筆特工":[["dex", "int", "cha"], ["奧秘", "巧手"], "盜賊工具", "奧術滲透者", 17],
  "珠光秘會間諜":[["dex", "wis", "cha"], ["欺瞞", "察覺"], "易容工具", "奧術雄辯家", 5],
  "寰宇黎明實驗體":[["str", "dex", "con"], ["運動", "求生"], "一種工匠工具", "變形者解剖學", 30],
  "墳墓盟約新兵":[["str", "int", "wis"], ["歷史", "醫藥"], "草藥工具", "奧術送葬者", 16],
  "熔爐看守追風人":[["str", "con", "int"], ["運動", "自然"], "玻璃工具", "奧術超載", 15],
  "魔寵訓練師":[["con", "int", "wis"], ["動物馴養", "奧秘"], "一種賭具", "魔寵之友", 44],
  "地平線織者初學者":[["dex", "con", "wis"], ["雜技", "求生"], "織布工具", "傳送門躍遷者", 18],
  "幻象馬戲團表演者":[["dex", "con", "cha"], ["欺瞞", "表演"], "易容工具", "奧術藝術家", 12],
  "先知學徒":[["int", "wis", "cha"], ["歷史", "洞悉"], "領航工具", "奧術預兆", 11],
  "庇護之手被監護者":[["con", "wis", "cha"], ["洞悉", "醫藥"], "廚具", "奧法庇護", 40],
  "受縈者":[["con", "wis", "cha"], ["奧秘", "求生"], "一種賭具", "生存者", 14],
  "調查員":[["int", "wis", "cha"], ["洞悉", "調查"], "易容工具", "銳眼", 16],
};
assert.deepEqual(Object.keys(EXPECT).sort(), expBg.map(b => b.n).sort(), "擴充背景名單與實證表一致");
for (const b of expBg) {
  const [ab, sk, tool, feat, gp] = EXPECT[b.n];
  assert.deepEqual([...b.ab].sort(), [...ab].sort(), b.n + " 屬性三選");
  assert.equal(new Set(b.ab).size, 3, b.n + " 屬性三選不重複");
  assert.ok(b.ab.every(a => AB.includes(a)), b.n + " 屬性鍵合法");
  assert.deepEqual([...b.sk].sort(), [...sk].sort(), b.n + " 技能");
  assert.ok(b.sk.every(s => SKILLS.includes(s)), b.n + " 技能名合法");
  assert.equal(b.tool, tool, b.n + " 工具");
  assert.ok(TOOLS.has(b.tool), b.n + " 工具在站內工具集內");
  assert.equal(b.feat, feat, b.n + " 起源專長");
  assert.ok(PHB_ORIGIN.has(b.feat) || catalogNames.has(b.feat), b.n + " 起源專長可解析：" + b.feat);
  const g = gear[b.n];
  assert.ok(g, b.n + " BG_GEAR_2024 存在");
  assert.equal(g.gp, gp, b.n + " 方案 A 金額");
  assert.ok(typeof g.items === "string" && g.items.length > 0, b.n + " 方案 A 物品");
  if (["一種工匠工具","一種樂器","一種賭具"].includes(b.tool)) {
    assert.ok(toolChoices[b.n], b.n + " 工具選擇接線 BG_TOOL_CHOICES_2024");
    assert.ok(g.items.includes(b.tool), b.n + " 方案 A 物品含工具佔位字串供替換");
  }
}

// 接線函式存在性（不另建第二套；通用選擇接線保留）
for (const needle of [
  'c.codes?[...new Map(c.codes.flatMap',
  'if(S.ruleset==="2024"&&S.sp?.ch)for(const c of S.sp.ch)',
]) assert.ok(html.includes(needle), "接線存在：" + needle);

console.log("PASS bg-species expansion batch1: 背景 30（FRHoF 18 + AU 10 + RTHW 2）欄位實證、EFotA 已依裁決抽除（擴充物種 0、龍紋專長 0、efa-2025 歸零）");
