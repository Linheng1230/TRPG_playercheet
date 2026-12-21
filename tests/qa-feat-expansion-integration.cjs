// 擴充專長整合層 QA（node）：模式隔離、guard 正反、生活槽、資源投影。
const assert = require('node:assert/strict');
global.window = globalThis;
require('../assets/data/feat-expansion-2024-catalog.js');
const X = require('../assets/feat-expansion-2024.js');
const F = X.catalog();
assert.equal(F.length, 60);
const byEn = en => F.find(f => f.en === en);

// 模式隔離：費倫官方+房規；Doki 僅房規；hold 皆不可
assert.equal(X.modeAllowed(byEn('Cold Caster'), { house: false }), true);
assert.equal(X.modeAllowed(byEn('Cold Caster'), { house: true }), true);
assert.equal(X.modeAllowed(byEn('Fisherman'), { house: false }), false);
assert.equal(X.modeAllowed(byEn('Fisherman'), { house: true }), true);
assert.equal(X.modeAllowed(byEn("Leomund's Renovation"), { house: true }), false);
assert.match(X.modeBlockReason(byEn("Leomund's Renovation"), { house: true }), /hold/);
// 載具訓練：未批准替代提案 hold，房規亦不可選，原因明示
assert.equal(X.modeAllowed(byEn('Vehicle Training'), { house: true }), false);
assert.match(X.modeBlockReason(byEn('Vehicle Training'), { house: true }), /未批准替代提案，暫不啟用/);
let rv = X.eligibility(byEn('Vehicle Training'), { ruleset:'2024', house:true, level:8, score:()=>16, ownedFeatIds:new Set(), canCast:true, proficiencies:new Set() });
assert.equal(rv.ok, false); assert.match(rv.warnings.join(), /既有存檔保留讀取/);
// 推定選入 8 項：可選（不硬擋）、警告標示
for (const en of ['Fishy Mutation','Linguist','Adept Chef','Merchant','Trained Blacksmith','Trained Enchanter','Efficient Enchanting','Graceful']) {
  assert.equal(X.presumedSelection(byEn(en)), true, en);
  assert.equal(X.modeAllowed(byEn(en), { house: true }), true, en);
}
let rp = X.eligibility(byEn('Fishy Mutation'), { ruleset:'2024', house:true, level:8, score:()=>16, ownedFeatIds:new Set(), canCast:true, proficiencies:new Set() });
assert.equal(rp.ok, true); assert.match(rp.warnings.join(), /推定選入/);
assert.equal(X.modeAllowed(byEn('Cold Caster'), { ruleset: '2014', house: true }), false);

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
assert.equal(X.resourceCounters(byEn('Cult of the Dragon Initiate')).length, 0);
assert.ok(X.manualResourceNotes(byEn('Cult of the Dragon Initiate')).length >= 1);
assert.equal(X.pendingCheck(byEn('Spellfire Spark')), false);
assert.equal(F.filter(f => X.pendingCheck(f)).length, 0);
assert.equal(X.resourceCounters(byEn('Mythal Touched'))[0].max, 'pb');

console.log('OK feat-expansion integration (module): 60 筆, 模式/guard/生活槽/資源');
