// 擴充專長整合 QA（瀏覽器）：圖鑑 60、搜尋、每種槽、模式隔離、資格、JSON 往返、生活槽。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const URL = process.env.QA_URL || 'http://127.0.0.1:18766/index.html';
(async () => {
  const browser = await chromium.launch({ headless: true, channel: process.env.QA_CHROME_CHANNEL || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.goto(URL, { waitUntil: 'networkidle' });
    if (await page.locator('#firstVisitModal.open').count()) await page.locator('#firstVisitExpert').click();
    if (await page.locator('#closeRuleset').isVisible()) await page.locator('#closeRuleset').click();

    // 圖鑑：125 = PHB 65 + 擴充 60；來源/用途篩選；待核與 hold 標示；語意色
    const ref = await page.evaluate(() => {
      S.ruleset = '2024'; syncRulesetUI(); go(12); refTab = 'gfeat';
      Object.assign(gfeatRefFilter, { q: '', category: 'all', purpose: 'all', source: 'all', edition: 'official' });
      gfeatRefFilter.abilities.clear(); renderRef();
      const rows = [...document.querySelectorAll('tr[data-gfeat-id]')];
      const expansion = rows.filter(r => r.dataset.expansionFeat);
      const out = {
        total: rows.length, expansion: expansion.length,
        pending: document.querySelectorAll('[data-expansion-pending]').length,
        hold: document.querySelector('[data-gfeat-id="third-party/doki-v9.1/leomunds-renovation"]')?.textContent || '',
        vehicleHold: document.querySelector('[data-gfeat-id="third-party/doki-v9.1/vehicle-training"]')?.textContent || '',
        presumed: document.querySelectorAll('[data-expansion-presumed]').length,
        dokiBlocked: document.querySelector('[data-gfeat-id="third-party/doki-v9.1/fisherman"] [data-expansion-blocked]')?.textContent || '',
        coldSemantic: document.querySelector('[data-gfeat-id="frhof-2025/cold-caster"] .damage-semantic')?.dataset.damageType || '',
        overflow: document.body.scrollWidth - innerWidth,
      };
      gfeatRefFilter.source = 'doki'; renderRef();
      out.doki = document.querySelectorAll('tr[data-expansion-feat]').length;
      gfeatRefFilter.source = 'frhof'; renderRef();
      out.frhof = document.querySelectorAll('tr[data-expansion-feat]').length;
      gfeatRefFilter.source = 'all'; gfeatRefFilter.purpose = 'life'; renderRef();
      out.lifeExpansion = [...document.querySelectorAll('tr[data-expansion-feat]')].length;
      gfeatRefFilter.purpose = 'all'; gfeatRefFilter.q = '待核'; renderRef();
      out.pendingSearch = document.querySelectorAll('tr[data-expansion-feat]').length;
      Object.assign(gfeatRefFilter, { q: '', purpose: 'all', source: 'all' }); renderRef();
      return out;
    });
    assert.equal(ref.total, 125, JSON.stringify(ref));
    assert.equal(ref.expansion, 60);
    assert.equal(ref.pending, 3);
    assert.match(ref.hold, /暫停選取/);
    assert.match(ref.vehicleHold, /暫停選取/); assert.match(ref.vehicleHold, /未批准替代提案/);
    assert.equal(ref.presumed, 8, '推定選入標示 8 項');
    assert.match(ref.dokiBlocked, /房規/);
    assert.equal(ref.coldSemantic, 'cold');
    assert.ok(ref.overflow <= 2, '390px overflow ' + ref.overflow);
    assert.equal(ref.doki, 26); assert.equal(ref.frhof, 34);
    assert.equal(ref.lifeExpansion, 8); assert.equal(ref.pendingSearch, 3);

    // 全域搜尋索引含擴充（中英）
    const search = await page.evaluate(() => ({
      zh: window.GlobalSearch5R.results('寒霜施法者').map(x => x.id),
      en: window.GlobalSearch5R.results('Fisherman').map(x => x.id),
    }));
    assert.ok(search.zh.includes('frhof-2025/cold-caster'), JSON.stringify(search));
    assert.ok(search.en.includes('third-party/doki-v9.1/fisherman'), JSON.stringify(search));

    // 角色案例：起源（紫龍新兵技能）+ 一般（寒霜 ASI/法術）+ 資格反向 + 模式隔離
    const official = await page.evaluate(() => {
      S.ruleset = '2024'; S.houseP0 = null;
      S.cls = CLASSES.find(c => c.n === '法師'); S.level = 8; S.classLevels = { '法師': 8 };
      S.bg = BACKGROUNDS.find(b => b.n === '賢者'); S.sp = SPECIES_2024.find(x => x.n === '人類');
      S.base = { str: 8, dex: 14, con: 14, int: 15, wis: 12, cha: 10 };
      S.bonusMode = '21'; S.bonus = { b2: 'int', b1: 'con', c1: '', c2: '', c3: '' };
      S.skills = new Set(['奧秘', '歷史']); S.spChoices = { hFeat: '紫龍新兵', hSkill: '察覺', sizeChoice: '中型' };
      S.originFeatChoices = { human: { feat: '紫龍新兵', picks: ['說服'] } };
      S.asi = { 4: { t: 'feat', feat: '寒霜施法者', featAb: 'int' } };
      S.boon = ''; S.featSpells = {};
      const cold = GFEATS_2024.find(f => f.n === '寒霜施法者');
      const dragon = GFEATS_2024.find(f => f.n === '龍痕者');
      const fisherman = GFEATS_2024.find(f => f.n === '漁夫');
      return {
        originOptions: originFeatOptions().includes('紫龍新兵'),
        skill: allSkills().has('說服'),
        intScore: finalScore('int'), // 15+2背景+1專長=18
        spell: featGrantedSpells().some(x => x.n === '冷凍射線'),
        coldEligible: featEligibility2024(cold, 4),
        dragonBlocked: featEligibility2024(dragon, 8),
        dokiBlocked: featEligibility2024(fisherman, 8),
        playCards: playStatusSelectedFeats().map(x => x.name),
        resources: playStatusFeatResources().map(x => x.label),
      };
    });
    assert.equal(official.originOptions, true);
    assert.equal(official.skill, true);
    assert.equal(official.intScore, 18, JSON.stringify(official));
    assert.equal(official.spell, true);
    assert.equal(official.coldEligible, '');
    assert.match(official.dragonBlocked, /拜龍教入門者/);
    assert.match(official.dokiBlocked, /房規/);
    assert.ok(official.playCards.includes('紫龍新兵') && official.playCards.includes('寒霜施法者'));

    // 恩惠槽：溝通恩惠 ASI + 語言；狂嵐需施法（法師可、戰士不可）
    const boon = await page.evaluate(() => {
      S.level = 19; S.classLevels = { '法師': 19 };
      S.boon = '溝通恩惠'; S.boonAb = 'wis'; S.houseBoonLifeNoAsi = false;
      const wis = finalScore('wis'); // 12+1
      const lang = languageSummary().text;
      const storm = BOONS.find(f => f.n === '狂嵐恩惠');
      const stormWizard = window.FeatExpansion2024.eligibility(storm, expansionGuardContext2024(19)).ok;
      S.cls = CLASSES.find(c => c.n === '戰士'); S.classLevels = { '戰士': 19 };
      const stormFighter = window.FeatExpansion2024.eligibility(storm, expansionGuardContext2024(19)).ok;
      return { wis, lang, stormWizard, stormFighter };
    });
    assert.equal(boon.wis, 13, JSON.stringify(boon));
    assert.match(boon.lang, /理解任何語言/);
    assert.equal(boon.stormWizard, true); assert.equal(boon.stormFighter, false);

    // 房規：Doki 一般（傳訊者法術/語言槽）+ 生活槽（零 ASI）+ JSON 往返 + 升級回讀
    const house = await page.evaluate(() => {
      S.ruleset = '2024';
      S.cls = CLASSES.find(c => c.n === '戰士'); S.level = 8; S.classLevels = { '戰士': 8 };
      S.bg = BACKGROUNDS.find(b => b.n === '士兵'); S.sp = SPECIES_2024.find(x => x.n === '人類');
      S.base = { str: 15, dex: 14, con: 14, int: 10, wis: 12, cha: 13 };
      S.bonus = { b2: 'str', b1: 'con', c1: '', c2: '', c3: '' };
      S.skills = new Set(['運動', '欺瞞']); S.spChoices = { hFeat: '警覺', hSkill: '察覺', sizeChoice: '中型' };
      S.originFeatChoices = {};
      S.asi = { 4: { t: 'feat', feat: '傳訊者' }, 6: { t: 'a2', a1: 'str' } };
      S.boon = ''; S.boonAb = '';
      S.houseP0 = { profile: window.HouseRulesP0.PROFILE, groups: null, choice: null, hp: {},
        lifeSelections: { 'house-life-level-4': 'third-party/doki-v9.1/fisherman',
                          'house-life-level-8': 'third-party/doki-v9.1/streetwise' } };
      S.method = 'array';
      const before = {
        house: houseP0Enabled(),
        messengerEligible: featEligibility2024(GFEATS_2024.find(f => f.n === '傳訊者'), 4),
        spells: featGrantedSpells().map(x => x.n),
        langSlot: languageRuleState().slots.some(x => x.k.startsWith('expansion-lang-')),
        featAb: featAbilityMap(),
        play: playStatusSelectedFeats().map(x => x.name),
        slotsHTML: houseFeatSlotsHTML(),
      };
      const json = JSON.parse(JSON.stringify(serialize()));
      const restored = deserialize(json);
      const after = {
        ok: restored.ok, warn: restored.warn,
        life: S.houseP0?.lifeSelections, asi4: S.asi[4]?.feat, hFeat: S.spChoices.hFeat,
        play: playStatusSelectedFeats().map(x => x.name),
      };
      // 升級回讀：升至 12 級後生活槽多一個名額且舊選擇保留
      S.level = 12; S.classLevels = { '戰士': 12 };
      after.lifeSlots12 = window.HouseRulesP0.lifeSlotIds(S.ruleset, S.houseP0.profile, S.level);
      after.slotsHTML12 = houseFeatSlotsHTML();
      return { before, after, version: json.v };
    });
    assert.equal(house.before.house, true);
    assert.equal(house.before.messengerEligible, '');
    assert.ok(house.before.spells.includes('傳訊術') && house.before.spells.includes('短訊術'), JSON.stringify(house.before.spells));
    assert.equal(house.before.langSlot, true);
    assert.deepEqual(house.before.featAb, { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }, 'Doki/生活零 ASI');
    assert.ok(house.before.play.includes('漁夫') && house.before.play.includes('街頭智慧'));
    assert.match(house.before.slotsHTML, /data-house-life-choice="house-life-level-4"/);
    assert.ok(!house.before.slotsHTML.includes('結社魔法'), '費倫生活不可入生活槽');
    assert.equal(house.after.ok, true, JSON.stringify(house.after.warn));
    assert.deepEqual(house.after.life, {
      'house-life-level-4': 'third-party/doki-v9.1/fisherman',
      'house-life-level-8': 'third-party/doki-v9.1/streetwise',
    });
    assert.equal(house.after.asi4, '傳訊者');
    assert.ok(house.after.play.includes('漁夫'));
    assert.deepEqual(house.after.lifeSlots12,
      ['house-life-level-4', 'house-life-level-8', 'house-life-level-12']);
    assert.match(house.after.slotsHTML12, /data-house-life-choice="house-life-level-12"/);

    // 未知值保留：恩惠與生活槽未知 ID 不被清除
    const unknown = await page.evaluate(() => {
      const json = JSON.parse(JSON.stringify(serialize()));
      json.boon = '未來恩惠X';
      json.houseP0.lifeSelections['house-life-level-12'] = 'unknown/future-feat';
      const r = deserialize(json);
      return { ok: r.ok, boon: S.boon, life: S.houseP0?.lifeSelections,
               roundtrip: serialize().houseP0?.lifeSelections };
    });
    assert.equal(unknown.ok, true);
    assert.equal(unknown.boon, '未來恩惠X');
    assert.equal(unknown.life['house-life-level-12'], 'unknown/future-feat');
    assert.equal(unknown.roundtrip['house-life-level-12'], 'unknown/future-feat');

    assert.deepEqual(errors, [], 'page errors: ' + errors.join(' | '));
    console.log('OK feat-expansion browser: 圖鑑60/搜尋/起源·一般·恩惠·生活槽/模式/JSON/升級');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
