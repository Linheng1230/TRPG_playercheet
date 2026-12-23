// 驗證 assets/data/feat-expansion-2024-catalog.js 資料完整性（不載入 index.html）。
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../assets/data/feat-expansion-2024-catalog.js', import.meta.url), 'utf8');
const window = {};
new Function('window', src)(window);
const feats = window.ZIZI_EXPANSION_FEATS_2024;
assert.ok(Array.isArray(feats), '匯出應為陣列');
assert.equal(feats.length, 81, '應為 81 筆（費倫34+Doki26+奧術覺醒16+WoW5）');

// ID 唯一與前綴
const ids = feats.map(f => f.id);
assert.equal(new Set(ids).size, 81, 'ID 應唯一');
for (const f of feats) {
  if (f.source === 'frhof-2025') assert.match(f.id, /^frhof-2025\/[a-z0-9-]+$/, f.id);
  else if (f.source === 'arcana-unleashed') assert.match(f.id, /^arcana-unleashed\/[a-z0-9-]+$/, f.id);
  else if (f.source === 'wow') assert.match(f.id, /^wow\/[a-z0-9-]+$/, f.id);
  else assert.match(f.id, /^third-party\/doki-v9\.1\/[a-z0-9-]+$/, f.id);
}
assert.equal(feats.filter(f => f.source === 'frhof-2025').length, 34, '費倫 34 項');
assert.equal(feats.filter(f => f.source === 'doki-v9.1').length, 26, 'Doki 26 項');
assert.equal(feats.filter(f => f.source === 'arcana-unleashed').length, 16, '奧術覺醒 16 項（起源1+通用15）');
assert.equal(feats.filter(f => f.source === 'wow').length, 5, 'WoW 擴充 5 項');
// #230 reviewed adoption list (2026-12-10); counts alone cannot detect replacing
// adopted feats with deferred ones. Use English source identities, not translations.
const adoptedDoki = [
  'Natural Climber', 'Fisherman', 'Streetwise', 'Lucid Dreamer',
  'Riot Control', 'Immovable', 'Mounted Defense', 'Hemomancy',
  'Stout & Sturdy', 'Adept Repairman', 'Archaeomancer', 'Master of Disguise',
  "Leomund's Renovation", 'Lightbringer', 'Messenger', 'Minstrel',
  'Runic Eyes', 'Storm Chaser', 'Diving Adept', 'Pole Vaulter',
  'Waterborne', 'Artisan of Ruin', 'Euphonious Voice', 'Fishy Mutation',
  'Graceful', 'Hat Trick'
];
const actualDoki = feats.filter(f => f.source === 'doki-v9.1').map(f => f.en);
const missingDoki = adoptedDoki.filter(n => !actualDoki.includes(n));
const unexpectedDoki = actualDoki.filter(n => !adoptedDoki.includes(n));
assert.deepEqual({ missing: missingDoki, unexpected: unexpectedDoki },
  { missing: [], unexpected: [] }, '#230 adopted Doki exact source identity drift');
// This assertion deliberately leaves the reviewed Leomund HOLD to its existing
// runtime guard. Authorization to review an item is not authorization to enable it.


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
assert.equal(byCat('origin').length, 9, '起源 9 項（費倫8+魔寵之友）');
assert.equal(byCat('general').length, 59, '通用 59 項（費倫13+Doki26+奧術覺醒15+WoW5）');
assert.equal(byCat('boon').length, 13, '恩惠 13 項');
for (const f of byCat('boon')) assert.equal(f.minLevel, 19, `${f.id} 恩惠 minLevel 應為 19`);
for (const f of byCat('general').filter(f => f.source === 'frhof-2025' || f.source === 'arcana-unleashed'))
  assert.equal(f.minLevel, 4, `${f.id} 官方擴充通用 minLevel 應為 4`);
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
// 費倫/奧術覺醒保留官方 ASI：一般/恩惠 asiBonus=1 且 ab 非空；起源 0
for (const f of feats.filter(x => (x.source === 'frhof-2025' || x.source === 'arcana-unleashed') && x.category !== 'origin'))
  assert.equal(f.asiBonus, 1, `${f.id} 官方擴充保留 ASI`);
// 奧術覺醒全數戰鬥分類、不可入生活槽
for (const f of feats.filter(x => x.source === 'arcana-unleashed')) {
  assert.equal(f.purpose, 'combat', `${f.id} AU 分類戰鬥`);
  assert.equal(f.lifeSlotAllowed, false, `${f.id} AU 不入生活槽`);
  assert.ok(!f.hold, `${f.id} AU 不 hold`);
}
assert.deepEqual(feats.filter(f => f.source === 'arcana-unleashed').map(f => f.en).sort(), [
  'Familiar Friend','Abjuration Adept','Conjuration Adept','Divination Adept','Enchantment Adept',
  'Evocation Adept','Illusion Adept','Necromancy Adept','Transmutation Adept','Elemental Familiar',
  'Otherworldly Familiar','Magic Connoisseur','Soothing Familiar','Spell Resistant','Spell Subterfuge',
  'Warlike Familiar'].sort(), 'AU exact identity');
// 魔寵前置鏈：4 魔寵通用專長前置魔寵之友；魔法行家前置法術新手
for (const en of ['Elemental Familiar','Otherworldly Familiar','Soothing Familiar','Warlike Familiar']) {
  const f = feats.find(x => x.en === en);
  assert.ok(JSON.stringify(f.guard).includes('feat:arcana-unleashed/familiar-friend'), en);
}
assert.ok(JSON.stringify(feats.find(x => x.en === 'Magic Connoisseur').guard).includes('feat:magic-initiate'));
// WoW 擴充專長：5 項、一般擴充內容註明來源、可正常選用（無私人授權/隔離池）
assert.equal(window.ZIZI_WOW_PENDING_FEATS_2024, undefined, 'WoW 隔離池已刪除');
const wowFeats = feats.filter(f => f.source === 'wow');
assert.deepEqual(wowFeats.map(f => f.en).sort(),
  ['Clearcasting','Elusive Brawler','Fingers of Frost','Fists of Fury','Hot Streak'].sort());
for (const f of wowFeats) {
  assert.equal(f.category, 'general', f.id);
  assert.ok(!f.hold && !f.status, f.id + ' 不得 hold/pending');
  assert.match(f.sourceLabel, /WoW/, f.id);
}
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

// Owner issue #230: the accepted House ruling is narrower than the original Doki text.
const water=feats.find(f=>f.id==='third-party/doki-v9.1/waterborne');
assert.equal(water.grants.find(g=>g.kind==='speed').swimBonusFeet,10);
assert.match(water.d,/游泳速度 \+10 呎/);
assert.doesNotMatch(water.d,/\+20 呎/);
assert.equal(water.guard.children.find(g=>g.type==='ability').min,16);
assert.equal(water.guard.children.find(g=>g.type==='trait').trait,'swimming-speed');
const artisan=feats.find(f=>f.id==='third-party/doki-v9.1/artisan-of-ruin');
const choice=artisan.grants.find(g=>g.of==='scoped-check-advantage');
assert.equal(choice?.count,1);
assert.deepEqual(choice.options.map(x=>x.id),['treasure-perception','treasure-investigation','value-history']);
assert.match(artisan.d,/固定選擇一項/);
assert.match(artisan.d,/攻擊物件時額外造成等於等級一半（向上取整）的傷害/);

// Restored reviewed identities; unverified runtime/source details remain blocked.
assert.deepEqual(feats.filter(f=>f.hold).map(f=>f.en).sort(), [
  "Leomund's Renovation","Archaeomancer","Master of Disguise","Minstrel","Euphonious Voice","Hat Trick"
].sort());
assert.deepEqual(feats.filter(f=>f.presumed).map(f=>f.en).sort(),[]);
assert.deepEqual(feats.find(f=>f.en==="Immovable").ab,["str","con"]);
assert.deepEqual(feats.find(f=>f.en==="Mounted Defense").ab,["dex","wis"]);
console.log(`OK feat-expansion catalog: ${feats.length} 筆, life ${life.length}, 待核 ${feats.filter(f => f.d.includes('待核')).length} 筆`);
// #230 content-owner balance pass, 2026-12-11: not the original unrestricted versions.
const riot=feats.find(f=>f.en==="Riot Control");
assert.deepEqual(riot.ab,["str","con"]);
assert.equal(riot.asiBonus,1);
assert.match(riot.d,/每回合至多選一名/);
assert.match(riot.d,/自己回合.*攻擊動作/);
const pole=feats.find(f=>f.en==="Pole Vaulter");
assert.match(pole.d,/選一名/);
assert.match(pole.d,/15 呎/);
const storm=feats.find(f=>f.en==="Storm Chaser");
assert.match(storm.d,/8 環/);
assert.match(storm.d,/10 分鐘/);
assert.match(storm.d,/戶外/);
assert.match(storm.d,/5 英里/);
assert.match(storm.d,/8 小時專注/);
assert.match(storm.d,/1d4×10 分鐘/);
