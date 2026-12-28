// 擴充專長整合層 QA（node）：模式隔離、guard 正反、生活槽、資源投影。
const assert = require('node:assert/strict');
global.window = globalThis;
require('../assets/data/feat-expansion-2024-catalog.js');
const X = require('../assets/feat-expansion-2024.js');
const F = X.catalog();
assert.equal(F.length, 81);
const byEn = en => F.find(f => f.en === en);

// 模式隔離：費倫官方+房規；Doki 僅房規；hold 皆不可
assert.equal(X.modeAllowed(byEn('Cold Caster'), { house: false }), true);
assert.equal(X.modeAllowed(byEn('Cold Caster'), { house: true }), true);
assert.equal(X.modeAllowed(byEn('Fisherman'), { house: false }), false);
assert.equal(X.modeAllowed(byEn('Fisherman'), { house: true }), true);
assert.equal(X.modeAllowed(byEn("Leomund's Renovation"), { house: true }), false);
assert.match(X.modeBlockReason(byEn("Leomund's Renovation"), { house: true }), /暫停選取/);
assert.equal(byEn("Leomund's Renovation").hold,true);
assert.match(byEn("Leomund's Renovation").d,/【hold：GM 地圖幾何待驗】/);
assert(!/hold|待驗/.test(X.playerRuleText(byEn("Leomund's Renovation"))));
assert(!/hold|待驗/.test(X.modeBlockReason(byEn("Leomund's Renovation"),{house:true})));
// Exact reviewed options; three unresolved provider/event contracts remain hold.
// Voice is an ordinary house-only feat. The speaking/singing circumstance is a DM check,
// never an automatic waiver of verbal components or of leveled-spell somatic components.
const euphonious=byEn("Euphonious Voice");
assert.equal(X.modeAllowed(euphonious,{house:true}),true,"reviewed Euphonious Voice should be selectable in house mode");
assert.equal(X.modeAllowed(euphonious,{house:false}),false);
assert.equal(X.modeAllowed(euphonious,{house:true,wow:true}),false);
assert.equal(X.modeAllowed(euphonious,{house:true,ruleset:"2014"}),false);
assert.equal(X.eligibility(euphonious,{house:true,level:4,score:()=>9}).ok,false);
assert.equal(X.eligibility(euphonious,{house:true,level:3,score:()=>10}).ok,false);
assert.equal(X.eligibility(euphonious,{house:true,level:4,score:()=>10}).ok,true);
assert.equal(euphonious.asiBonus,0);
assert.match(euphonious.d,/至少低聲唱出.*戲法.*姿勢/);
assert.match(euphonious.d,/洞悉.*GM.*暗骰/);
const disguise=byEn("Master of Disguise");
assert.equal(X.modeAllowed(disguise,{house:true}),true,"reviewed Master of Disguise should be selectable in house mode");
assert.equal(X.modeAllowed(disguise,{house:false}),false);
assert.equal(X.modeAllowed(disguise,{house:true,wow:true}),false);
assert.equal(X.eligibility(disguise,{house:true,level:3,score:()=>16}).ok,false);
assert.equal(X.eligibility(disguise,{house:true,level:4,score:()=>7}).ok,false);
assert.equal(X.eligibility(disguise,{house:true,level:4,score:k=>k==="int"?8:7}).ok,true);
assert.equal(disguise.asiBonus,0);
assert.deepEqual(X.resourceCounters(disguise),[{part:"nondetection",label:"專長施展迴避偵測",max:1,rest:"long"}]);
assert.match(disguise.d,/雙倍熟練/);assert.match(disguise.d,/25 金幣.*消耗/);
const minstrel=byEn("Minstrel");
assert.equal(X.modeAllowed(minstrel,{house:true}),true,"reviewed Minstrel should be selectable in house mode");
assert.equal(X.modeAllowed(minstrel,{house:false}),false);
assert.equal(X.modeAllowed(minstrel,{house:true,wow:true}),false);
assert.equal(X.eligibility(minstrel,{house:true,level:4,proficiencies:new Set()}).ok,false);
assert.equal(X.eligibility(minstrel,{house:true,level:4,proficiencies:new Set(["musical-instrument"])}).ok,true);
assert.equal(minstrel.asiBonus,0);
assert.match(minstrel.d,/已熟練.*專精/);
assert.match(minstrel.d,/1\s*小時.*專注/);
const archaeomancer=byEn("Archaeomancer");
assert.equal(X.modeAllowed(archaeomancer,{house:true}),true,"reviewed Archaeomancer should be selectable in house mode");
assert.equal(X.modeAllowed(archaeomancer,{house:false}),false);
assert.equal(X.modeAllowed(archaeomancer,{house:true,wow:true}),false);
assert.equal(X.eligibility(archaeomancer,{house:true,level:4,proficiencies:new Set()}).ok,false);
assert.equal(X.eligibility(archaeomancer,{house:true,level:4,proficiencies:new Set(["skill:history"])}).ok,true);
assert.equal(archaeomancer.asiBonus,0);
assert.deepEqual(X.resourceCounters(archaeomancer),[{part:"identify",label:"專長施展鑑定術",max:1,rest:"long"}]);
assert.match(archaeomancer.d,/調查檢定.*\+1/);assert.match(archaeomancer.d,/智力.*100 金幣.*不消耗/);
for(const en of ["Immovable","Mounted Defense","Fishy Mutation","Graceful"]){
  assert.equal(X.modeAllowed(byEn(en),{house:true}),true,en);
  assert.equal(X.modeAllowed(byEn(en),{house:false}),false,en);
  assert.equal(X.eligibility(byEn(en),{ruleset:"2024",house:true,level:3,score:()=>16}).ok,false,en);
  assert.equal(X.eligibility(byEn(en),{ruleset:"2024",house:true,level:4,score:()=>16}).ok,true,en);
}
for(const en of ["Linguist","Vehicle Training","Adept Chef","Merchant","Trained Blacksmith","Trained Enchanter","Efficient Enchanting"])assert.equal(byEn(en),undefined,en);
assert.equal(X.modeAllowed(byEn('Cold Caster'), { ruleset: '2014', house: true }), false);
// WoW rules option separately enabled: only WoW-source expansion feats grant
// effects there; WoW feats are also selectable as general expansion content.
for(const f of F){
 assert.equal(X.modeAllowed(f,{ruleset:"2024",house:false,wow:true}),f.source==="wow"&&!f.hold&&!f.presumed,f.id);
 if(f.source!=="wow")assert.match(X.modeBlockReason(f,{ruleset:"2024",house:false,wow:true}),/WoW/);
}


const ctx = (over = {}) => ({
  ruleset: '2024', house: true, level: 8,
  score: () => 16, ownedFeatIds: new Set(), canCast: true,
  proficiencies: new Set(['martial-weapons', 'shield-training', 'skill:deception']),
  ...over,
});
// 前置專長正反
let r = X.eligibility(byEn('Dragonscarred'), ctx());
assert.equal(r.ok, false); assert.match(r.reasons.join(), /拜龍教入門者/);
r = X.eligibility(byEn('Dragonscarred'), ctx({ ownedFeatIds: new Set(['frhof-2025/cult-of-the-dragon-initiate']) }));
assert.equal(r.ok, true, r.reasons.join());
// any：紫龍指揮官 前置專長或軍用武器熟練
assert.equal(X.eligibility(byEn('Purple Dragon Commandant'), ctx()).ok, true);
assert.equal(X.eligibility(byEn('Purple Dragon Commandant'),
  ctx({ proficiencies: new Set() })).ok, false);
// 施法特性
assert.equal(X.eligibility(byEn('Spellfire Adept'),
  ctx({ ownedFeatIds: new Set(['frhof-2025/spellfire-spark']), canCast: false })).ok, false);
assert.equal(X.eligibility(byEn('Boon of the Furious Storm'),
  ctx({ level: 19, canCast: false })).ok, false);
assert.equal(X.eligibility(byEn('Boon of the Furious Storm'), ctx({ level: 19 })).ok, true);
// 等級門檻
assert.equal(X.eligibility(byEn('Storm Chaser'), ctx({ level: 8 })).ok, false);
assert.equal(X.eligibility(byEn('Storm Chaser'), ctx({ level: 16 })).ok, true);
assert.equal(X.eligibility(byEn('Boon of Terror'), ctx({ level: 18 })).ok, false);
// 屬性門檻正反
assert.equal(X.eligibility(byEn('Waterborne'), ctx({ score: () => 15 })).ok, false);
assert.equal(X.eligibility(byEn('Waterborne'), ctx({ score: () => 16 })).ok, true);
assert.equal(X.eligibility(byEn('Streetwise'), ctx({ score: k => k === 'cha' ? 7 : 16 })).ok, false);
// 熟練門檻
assert.equal(X.eligibility(byEn('Riot Control'), ctx({ proficiencies: new Set() })).ok, false);
assert.equal(X.eligibility(byEn('Riot Control'), ctx()).ok, true);
// 不可判定 trait 只警告不硬擋
r = X.eligibility(byEn('Natural Climber'), ctx());
assert.equal(r.ok, true); assert.match(r.warnings.join(), /攀爬速度/);
r = X.eligibility(byEn('Stout & Sturdy'), ctx());
assert.equal(r.ok, true); assert.match(r.warnings.join(), /小型/);

// 生活槽：僅 Doki 生活 4 項、零 ASI、等級、重複、未知保留
assert.deepEqual(X.lifeFeatOptions().map(f => f.n).sort(),
  ['天生攀爬者', '漁夫', '街頭智慧', '清明夢者'].sort());
for (const f of X.lifeFeatOptions()) assert.equal(f.asiBonus, 0);
assert.deepEqual(
  X.validateLifeSelections({ 'house-life-level-4': 'third-party/doki-v9.1/fisherman' }, 4),
  { 'house-life-level-4': 'third-party/doki-v9.1/fisherman' });
assert.throws(() => X.validateLifeSelections(
  { 'house-life-level-4': 'frhof-2025/enclave-magic' }, 8), /not allowed/);
assert.throws(() => X.validateLifeSelections(
  { 'house-life-level-8': 'third-party/doki-v9.1/fisherman' }, 4), /above/);
assert.throws(() => X.validateLifeSelections({
  'house-life-level-4': 'third-party/doki-v9.1/fisherman',
  'house-life-level-8': 'third-party/doki-v9.1/fisherman',
}, 8), /Duplicate/);
assert.deepEqual(
  X.validateLifeSelections({ 'house-life-level-4': 'unknown/future-feat' }, 4),
  { 'house-life-level-4': 'unknown/future-feat' }, '未知值保留不清除');

// 資源投影：已確認次數建計次器；待核不建
assert.deepEqual(X.resourceCounters(byEn('Purple Dragon Rook')),
  [{ part: 'rallying-cry', label: '先攻鼓舞', max: 1, rest: 'long' }]);
assert.equal(X.resourceCounters(byEn('Spellfire Spark'))[0].max, 'pb');
assert.equal(X.modeAllowed(byEn('Hat Trick'),{house:true}),true);
assert.equal(X.modeAllowed(byEn('Hat Trick'),{house:false}),false);
assert.deepEqual(X.resourceCounters(byEn('Hat Trick')),[{part:'acquire',label:'取得冒險用品',max:'half-pb',rest:'long'}]);
// FRHoF: exact source-reviewed rest cadence and PB counters; conditional triggers remain GM decisions.
assert.deepEqual(X.resourceCounters(byEn('Cult of the Dragon Initiate')),[{part:'heroic-inspiration-on-frighten',label:'恐慌換取英雄激勵',max:1,rest:'short'}]);
assert.deepEqual(X.resourceCounters(byEn('Fairy Trickster')),[{part:'flustering-strike',label:'命中令豁免劣勢',max:'pb',rest:'long'}]);
assert.deepEqual(X.resourceCounters(byEn('Purple Dragon Commandant')),[{part:'encourage-ally',label:'鼓舞盟友臨時生命',max:'pb',rest:'long'}]);
for (const en of ['Cult of the Dragon Initiate','Fairy Trickster','Purple Dragon Commandant']) assert.deepEqual(X.manualResourceNotes(byEn(en)),[],en);
for (const en of ["Lords' Alliance Agent",'Zhentarim Ruffian','Spellfire Adept',"Boon of Fortune's Favor"]) assert.equal(X.resourceCounters(byEn(en)).length,0,en+' non-rest event must not become a false daily counter');
assert.equal(X.pendingCheck(byEn('Spellfire Spark')), false);
assert.equal(F.filter(f => X.pendingCheck(f)).length, 0);
assert.equal(X.resourceCounters(byEn('Mythal Touched'))[0].max, 'pb');
const fishy=byEn('Fishy Mutation');
assert.match(fishy.d,/累計 4 小時/);
assert.match(fishy.d,/可呼吸環境.*短休或長休/);
assert.equal(X.resourceCounters(fishy).length,0);
assert.equal(X.manualResourceNotes(fishy).length,1);
assert.deepEqual(byEn('Graceful').grants.filter(g=>g.kind==='skill'),
  [{kind:'skill',skill:'stealth',expertise:false}]);


// 奧術覺醒：官方模式可選、戰鬥分類保留 ASI、魔寵前置鏈
for (const en of ['Familiar Friend','Abjuration Adept','Warlike Familiar','Spell Resistant']) {
  assert.equal(X.modeAllowed(byEn(en), { house: false }), true, en + ' 官方可選');
  assert.equal(byEn(en).purpose, 'combat', en);
}
assert.equal(byEn('Familiar Friend').category, 'origin');
assert.equal(X.eligibility(byEn('Warlike Familiar'), ctx()).ok, false, '無魔寵之友不可選戰爭魔寵');
assert.match(X.eligibility(byEn('Warlike Familiar'), ctx()).reasons.join(), /魔寵之友/);
assert.equal(X.eligibility(byEn('Warlike Familiar'),
  ctx({ ownedFeatIds: new Set(['arcana-unleashed/familiar-friend']) })).ok, true);
assert.equal(X.eligibility(byEn('Magic Connoisseur'), ctx()).ok, false);
assert.match(X.eligibility(byEn('Magic Connoisseur'), ctx()).reasons.join(), /法術新手/);
assert.equal(X.eligibility(byEn('Magic Connoisseur'),
  ctx({ ownedFeatIds: new Set(['magic-initiate']) })).ok, true);
assert.equal(X.eligibility(byEn('Abjuration Adept'), ctx({ canCast: false })).ok, false, '學派專家需施法特性');
assert.equal(X.eligibility(byEn('Abjuration Adept'), ctx()).ok, true);
assert.match(X.sourceLabel(byEn('Abjuration Adept')), /奧術覺醒/);
assert.deepEqual(X.resourceCounters(byEn('Spell Resistant')),
  [{ part: 'magic-resistant', label: '法術豁免加 1d6', max: 'pb', rest: 'long' }]);
// WoW 擴充專長：在 catalog、註明來源、正常可選（無私人授權模式）
assert.equal(X.wowPending, undefined);
const wowFeats = F.filter(f => f.source === 'wow');
assert.equal(wowFeats.length, 5);
for (const f of wowFeats) {
  assert.equal(X.byId(f.id), f, f.id);
  assert.equal(X.modeAllowed(f, { house: true }), true, f.id);
  assert.equal(X.modeAllowed(f, { house: false }), true, f.id);
  assert.equal(X.modeAllowed(f, { wow: true }), true, f.id);
  assert.equal(X.modeBlockReason(f, { house: true }), '', f.id);
  assert.match(X.sourceLabel(f), /WoW/);
}
console.log('OK feat-expansion integration (module): 81 筆（含WoW擴充5）, 模式/guard/生活槽/資源');
