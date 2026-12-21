// 驗證 assets/data/feat-expansion-2024-catalog.js 資料完整性（不載入 index.html）。
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../assets/data/feat-expansion-2024-catalog.js', import.meta.url), 'utf8');
const window = {};
new Function('window', src)(window);
const feats = window.ZIZI_EXPANSION_FEATS_2024;
assert.ok(Array.isArray(feats), '匯出應為陣列');
assert.equal(feats.length, 60, '應為 60 筆');

// ID 唯一與前綴
const ids = feats.map(f => f.id);
assert.equal(new Set(ids).size, 60, 'ID 應唯一');
for (const f of feats) {
  if (f.source === 'frhof-2025') assert.match(f.id, /^frhof-2025\/[a-z0-9-]+$/, f.id);
  else assert.match(f.id, /^third-party\/doki-v9\.1\/[a-z0-9-]+$/, f.id);
}
assert.equal(feats.filter(f => f.source === 'frhof-2025').length, 34, '費倫 34 項');
assert.equal(feats.filter(f => f.source === 'doki-v9.1').length, 26, 'Doki 26 項');

// 欄位完整
const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const GUARD_TYPES = new Set(['all', 'any', 'ability', 'level_at_least', 'trait', 'feature', 'proficiency']);
function checkGuard(g, id) {
  assert.ok(g && GUARD_TYPES.has(g.type), `${id} guard 節點型別: ${g?.type}`);
  if (g.type === 'all' || g.type === 'any') { assert.ok(g.children?.length, `${id} guard children`); g.children.forEach(c => checkGuard(c, id)); }
  if (g.type === 'ability') { assert.ok(ABILITIES.includes(g.ability) && g.min > 0, `${id} ability guard`); }
  if (g.type === 'level_at_least') assert.ok(g.level >= 1, `${id} level guard`);
  if (g.type === 'trait') assert.ok(g.trait && g.note, `${id} trait guard 需註明`);
}
for (const f of feats) {
  for (const k of ['id','n','en','source','category','purpose','lifeSlotAllowed','minLevel','p','guard','ab','asiBonus','d','grants','resources','sourceLabel'])
    assert.ok(k in f, `${f.id} 缺欄位 ${k}`);
  assert.ok(f.n && f.en && f.p && f.d && f.sourceLabel, `${f.id} 文字欄位不可空`);
  assert.ok(['origin','general','boon'].includes(f.category), f.id);
  assert.ok(['life','combat'].includes(f.purpose), f.id);
  assert.equal(typeof f.lifeSlotAllowed, 'boolean', f.id);
  assert.ok(Array.isArray(f.ab) && f.ab.every(a => ABILITIES.includes(a)), f.id);
  assert.ok([0,1].includes(f.asiBonus), f.id);
  if (f.asiBonus === 1) assert.ok(f.ab.length > 0, `${f.id} 有 ASI 須列可選屬性`);
  if (f.asiBonus === 0) assert.deepEqual(f.ab, [], `${f.id} 無 ASI 時 ab 應為 []`);
  assert.ok(Array.isArray(f.grants) && f.grants.every(g => g.kind), f.id);
  assert.ok(Array.isArray(f.resources) && f.resources.every(r => r.id && r.name && r.uses && r.recharge), f.id);
  checkGuard(f.guard, f.id);
}

// 分類與等級
const byCat = c => feats.filter(f => f.category === c);
assert.equal(byCat('origin').length, 8, '起源 8 項');
assert.equal(byCat('general').length, 39, '通用 39 項（費倫13+Doki26）');
assert.equal(byCat('boon').length, 13, '恩惠 13 項');
for (const f of byCat('boon')) assert.equal(f.minLevel, 19, `${f.id} 恩惠 minLevel 應為 19`);
for (const f of byCat('general').filter(f => f.source === 'frhof-2025'))
  assert.equal(f.minLevel, 4, `${f.id} 費倫通用 minLevel 應為 4`);
for (const f of byCat('general')) assert.ok(f.minLevel >= 4, `${f.id} 通用 minLevel 至少 4`);
for (const f of byCat('origin')) { assert.equal(f.minLevel, 1, f.id); assert.equal(f.asiBonus, 0, f.id); }

// life 8 項；lifeSlotAllowed 僅 Doki 生活 4 項，費倫生活 4 項走官方槽
const life = feats.filter(f => f.purpose === 'life');
assert.equal(life.length, 8, 'life 應為 8 項');
for (const f of feats)
  assert.equal(f.lifeSlotAllowed, f.source === 'doki-v9.1' && f.purpose === 'life', `${f.id} lifeSlotAllowed 僅 Doki 生活`);
for (const en of ['Emerald Enclave Fledgling','Harper Agent','Enclave Magic','Boon of Communication']) {
  const f = feats.find(x => x.en === en);
  assert.equal(f.lifeSlotAllowed, false, `${en} 費倫生活走官方槽`);
  assert.equal(f.purpose, 'life', en);
}
// 費倫保留官方 ASI：一般/恩惠 asiBonus=1 且 ab 非空；起源 0
for (const f of feats.filter(x => x.source === 'frhof-2025' && x.category !== 'origin'))
  assert.equal(f.asiBonus, 1, `${f.id} 費倫保留官方 ASI`);
// 站內術語一致（意思不變）
for (const f of feats) {
  assert.ok(!f.d.includes('英雄啟示') && !f.d.includes('借機攻擊'), `${f.id} 術語`);
}
// 待核已全數解除（2026-12-21 公開來源補齊翡翠/散塔林/迷鎖 3 筆）
assert.equal(feats.filter(f => f.d.includes('待核')).length, 0, '待核 0 筆');

// Doki 生活 4 項零 ASI
const dokiLife = feats.filter(f => f.source === 'doki-v9.1' && f.purpose === 'life');
assert.equal(dokiLife.length, 4, 'Doki 生活 4 項');
for (const f of dokiLife) assert.equal(f.asiBonus, 0, `${f.id} Doki 生活零 ASI`);

// hold：Leomund's Renovation（地圖幾何）+ Vehicle Training（未批准替代提案，暫不啟用）
const held = feats.filter(f => f.hold);
assert.deepEqual(held.map(f => f.en).sort(), ["Leomund's Renovation", 'Vehicle Training'].sort(), 'hold 兩項');
const vt = feats.find(f => f.en === 'Vehicle Training');
assert.match(vt.holdReason, /未批准替代提案/); assert.match(vt.d, /未批准替代提案，暫不啟用/);
// 推定選入 8 項（待與私人26項名單對齊），不含載具訓練
const presumed = feats.filter(f => f.presumed);
assert.deepEqual(presumed.map(f => f.en).sort(),
  ['Adept Chef','Efficient Enchanting','Fishy Mutation','Graceful','Linguist','Merchant','Trained Blacksmith','Trained Enchanter'].sort(),
  '推定選入 8 項');
for (const f of presumed) { assert.match(f.d, /推定選入：待與私人26項名單對齊/, f.en); assert.ok(!f.hold, f.en); }

console.log(`OK feat-expansion catalog: ${feats.length} 筆, life ${life.length}, 待核 ${feats.filter(f => f.d.includes('待核')).length} 筆`);
