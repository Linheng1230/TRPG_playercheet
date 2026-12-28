// 擴充專長整合 QA（瀏覽器）：圖鑑 92（含WoW5+AU/RHW起源11）、搜尋、每種槽、模式、資格、JSON 往返、生活槽。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const URL = process.env.QA_URL || 'http://127.0.0.1:18766/index.html';
(async () => {
  const browser = await chromium.launch({ headless: true, channel: process.env.QA_CHROME_CHANNEL || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: Number(process.env.QA_WIDTH || 390), height: 844 }, hasTouch: Number(process.env.QA_WIDTH || 390) === 390 });
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.goto(URL, { waitUntil: 'networkidle' });
    if (await page.locator('#firstVisitModal.open').count()) await page.locator('#firstVisitExpert').click();
    if (await page.locator('#closeRuleset').isVisible()) await page.locator('#closeRuleset').click();

    // 圖鑑：157 = PHB 65 + 擴充 92（含 WoW 5）；來源/用途篩選；待核與 hold 標示；語意色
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
        wrongVehicle: !!document.querySelector('[data-gfeat-id="third-party/doki-v9.1/vehicle-training"]'),
        held: document.querySelectorAll('[data-expansion-hold]').length,
        presumed: document.querySelectorAll('[data-expansion-presumed]').length,
        dokiBlocked: document.querySelector('[data-gfeat-id="third-party/doki-v9.1/fisherman"] [data-expansion-blocked]')?.textContent || '',
        coldSemantic: document.querySelector('[data-gfeat-id="frhof-2025/cold-caster"] .damage-semantic')?.dataset.damageType || '',
        overflow: document.body.scrollWidth - innerWidth,
      };
      gfeatRefFilter.source = 'doki'; renderRef();
      out.doki = document.querySelectorAll('tr[data-expansion-feat]').length;
      gfeatRefFilter.source = 'frhof'; renderRef();
      out.frhof = document.querySelectorAll('tr[data-expansion-feat]').length;
      gfeatRefFilter.source = 'au'; renderRef();
      out.au = document.querySelectorAll('tr[data-expansion-feat]').length;
      out.auSource = document.querySelector('[data-gfeat-id="au-2026/abjuration-adept"] [data-feat-source]')?.textContent || '';
      gfeatRefFilter.source = 'wow'; renderRef();
      out.wow = document.querySelectorAll('tr[data-expansion-feat]').length;
      out.wowPending = document.querySelectorAll('[data-wow-pending]').length;
      out.wowImport = document.querySelectorAll('tr[data-expansion-feat] [data-feat-import]').length;
      out.wowInGeneralPool = GFEATS_2024.filter(f => f.source === 'wow').length;
      gfeatRefFilter.source = 'all'; gfeatRefFilter.category = 'general'; renderRef();
      out.generalRows = document.querySelectorAll('tr[data-gfeat-id]').length;
      gfeatRefFilter.source = 'wow'; renderRef();
      out.wowCategoryRows = document.querySelectorAll('tr[data-gfeat-id]').length;
      gfeatRefFilter.category = 'all';
      gfeatRefFilter.source = 'all'; gfeatRefFilter.purpose = 'life'; renderRef();
      out.lifeExpansion = [...document.querySelectorAll('tr[data-expansion-feat]')].length;
      gfeatRefFilter.purpose = 'all'; gfeatRefFilter.q = '待核'; renderRef();
      out.pendingSearch = document.querySelectorAll('tr[data-expansion-feat]').length;
      Object.assign(gfeatRefFilter, { q: '', purpose: 'all', source: 'all' }); renderRef();
      return out;
    });
    assert.equal(ref.total, 157, JSON.stringify(ref));
    assert.equal(ref.expansion, 92); // 擴充 92（含 WoW 5，百科列）
    assert.equal(ref.pending, 0);
    assert.match(ref.hold, /暫停選取/);
    assert(!/hold|待驗/.test(ref.hold),"player-facing feat shows status, not engineering notes");
    assert.equal(ref.wrongVehicle, false); assert.equal(ref.held, 1);
    assert.equal(ref.presumed, 0, '名單不得有推定選入');
    assert.match(ref.dokiBlocked, /房規/);
    assert.equal(ref.coldSemantic, 'cold');
    assert.ok(ref.overflow <= 2, '390px overflow ' + ref.overflow);
    assert.equal(ref.doki, 26); assert.equal(ref.frhof, 34); assert.equal(ref.au, 27);
    assert.match(ref.auSource, /奧術覺醒/);
    assert.equal(ref.wow, 5); assert.equal(ref.wowPending, 0, 'WoW 隔離標示已刪除');
    assert.equal(ref.wowInGeneralPool, 5, 'WoW 擴充專長入通用池可選');
    assert.equal(ref.generalRows, 102); assert.equal(ref.wowCategoryRows, 5);
    assert.equal(ref.lifeExpansion, 14); assert.equal(ref.pendingSearch, 0);

    // 全域搜尋索引含擴充（中英）
    const search = await page.evaluate(() => ({
      zh: window.GlobalSearch5R.results('寒霜施法者').map(x => x.id),
      en: window.GlobalSearch5R.results('Fisherman').map(x => x.id),
      au: window.GlobalSearch5R.results('防護專家').map(x => x.id),
      familiar: window.GlobalSearch5R.results('魔寵之友').map(x => x.id),
      wow: window.GlobalSearch5R.results('冰霜之指').map(x => x.id),
      abilityAu: abilityRefRows().filter(r => r.id === 'au-2026/warlike-familiar').length,
      legacyAu: ['abjuration-adept','warlike-familiar','familiar-friend'].map(slug => ({byId:window.FeatExpansion2024.byId('arcana-unleashed/'+slug)?.id, saved:featId5R('arcana-unleashed/'+slug)})),
      abilityWow: abilityRefRows().filter(r => r.id === 'wow/fingers-of-frost').length,
    }));
    assert.ok(search.zh.includes('frhof-2025/cold-caster'), JSON.stringify(search));
    assert.ok(search.en.includes('third-party/doki-v9.1/fisherman'), JSON.stringify(search));
    assert.ok(search.au.includes('au-2026/abjuration-adept'), JSON.stringify(search));
    assert.ok(search.familiar.includes('au-2026/familiar-friend'), JSON.stringify(search));
    assert.ok(search.wow.includes('wow/fingers-of-frost'), JSON.stringify(search));
    assert.equal(search.abilityAu, 1);
    assert.deepEqual(search.legacyAu,['abjuration-adept','warlike-familiar','familiar-friend'].map(slug=>({byId:'au-2026/'+slug,saved:'au-2026/'+slug}))); assert.equal(search.abilityWow, 1);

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

    // Pending Doki feat prerequisites must use the same native skill state as the sheet.
    // Keep the six held entries unavailable; a skill prerequisite is a separate gate.
    const pendingSkillGuard = await page.evaluate(() => {
      const prior = { bg:S.bg, skills:S.skills, spChoices:S.spChoices };
      S.bg = BACKGROUNDS.find(b => b.n === '士兵');
      S.spChoices = {...S.spChoices,hSkill:'察覺'};
      const result = (skills) => {
        S.skills = new Set(skills);
        const ctx=expansionGuardContext2024(4);
        const skillNames=['歷史','巧手','欺瞞'];
        const keys=['skill:history','skill:sleight-of-hand','skill:deception'];
        const defs=['third-party/doki-v9.1/archaeomancer','third-party/doki-v9.1/hat-trick'];
        return {trained:skillNames.map(n=>allSkills().has(n)),projected:keys.map(k=>ctx.proficiencies.has(k)),
          guards:defs.map(id=>window.FeatExpansion2024.eligibility(window.FeatExpansion2024.byId(id),{...ctx,house:true}).reasons)};
      };
      const have=result(['歷史','巧手','欺瞞']),lack=result([]);
      Object.assign(S,prior);
      return {have,lack};
    });
    assert.deepEqual(pendingSkillGuard.have.trained,[true,true,true]);
    assert.deepEqual(pendingSkillGuard.have.projected,[true,true,true],'native trained History and Sleight of Hand must reach expansion guard');
    assert.deepEqual(pendingSkillGuard.lack.trained,[false,false,false]);
    assert.deepEqual(pendingSkillGuard.lack.projected,[false,false,false]);
    for (const reasons of pendingSkillGuard.have.guards) assert.equal(reasons.filter(r=>r.includes('尚未具有')).length,0);
    assert.match(pendingSkillGuard.lack.guards[0].join('；'),/歷史熟練/);
    assert.match(pendingSkillGuard.lack.guards[1].join('；'),/巧手熟練/);
    assert.equal(pendingSkillGuard.have.guards[0].filter(r=>r.includes('暫停選取')).length,0,'Archaeomancer source and runtime are verified');
    assert.equal(pendingSkillGuard.have.guards[1].filter(r=>r.includes('暫停選取')).length,0,'Hat Trick release is gated by verified transaction tests');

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

    // The reviewed Voice feat is actionable only on an eligible confirmed house character.
    // Canonical spell components must remain unchanged. Singing itself is DM-confirmed.
    const voice = await page.evaluate(() => {
      const snapshot=JSON.parse(JSON.stringify(serialize()));
      S.cls=CLASSES.find(c=>c.n==='法師'); S.level=4; S.classLevels={'法師':4};
      S.base.cha=13; S.asi={4:{t:'feat',feat:'天籟之聲'}}; S.featConfirmed={}; S.houseP0={...S.houseP0,lifeSelections:{}}; S.sub=null; S.subConfirmed=false;
      const name=SPELLS.find(s=>s.identifier==='true-strike').n, leveled=SPELLS.find(s=>s.identifier==='magic-missile').n;
      const read=n=>{
        const sp=SPELLS.find(s=>s.n===n);
        const doc=new DOMParser().parseFromString(spellTipHTML(n),'text/html');
        const sheet=new DOMParser().parseFromString(spellSheetEntry({n,lv:sp.lv}),'text/html');
        return {tip:doc.querySelector('[data-euphonious-voice-hint]')?.textContent||'',sheet:sheet.querySelector('[data-euphonious-voice-hint]')?.textContent||'',comp:SPELL_META[n].comp,sig:JSON.stringify(sp.signature.c)};
      };
      const before=read(name); confirmFeatSelection('法師',4);const confirmed=featIsConfirmed('法師',4);
      const active=read(name),other=read(leveled);const full=playStatusSelectedFeats().find(r=>r.name==='天籟之聲')?.full;
      const saved=JSON.parse(JSON.stringify(serialize())),restored=deserialize(saved);const after=read(name);
      const priorHouse=S.houseP0; S.houseP0=null;const official=read(name);S.houseP0=priorHouse;
      deserialize(snapshot);
      return {before,confirmed,active,other,full,restored:restored.ok,restoreWarn:restored.warn,after,official};
    });
    assert.equal(voice.confirmed,true);assert.equal(voice.before.tip,'');assert.equal(voice.before.sheet,'');
    assert.match(voice.active.tip,/至少低聲.*姿勢.*聲語.*材料/);assert.equal(voice.active.sheet,voice.active.tip);
    assert.equal(voice.active.comp,voice.before.comp);assert.equal(voice.active.sig,voice.before.sig);
    assert.equal(voice.other.tip,'');assert.equal(voice.other.sheet,'');
    assert.match(voice.full,/歌唱.*優勢/);assert.match(voice.full,/洞悉.*GM.*暗骰/);
    assert.equal(voice.restored,true,JSON.stringify(voice.restoreWarn));assert.equal(voice.after.tip,voice.active.tip);assert.equal(voice.official.tip,'');
    console.log('PASS reviewed house Voice confirmation, conditional somatic note, canonical components and save/mode isolation');
    const voiceUi=await page.evaluate(()=>{
      const snapshot=JSON.parse(JSON.stringify(serialize()));
      S.cls=CLASSES.find(c=>c.n==='法師');S.classConfirmed=true;S.level=4;S.classLevels={'法師':4};
      S.sub=0;S.subConfirmed=true;S.base.cha=13;S.asi={4:{t:'feat',feat:'天籟之聲'}};S.featConfirmed={};
      S.houseP0={...S.houseP0,lifeSelections:{}};
      const ts=SPELLS.find(s=>s.identifier==='true-strike'), other=SPELLS.find(s=>s.lv===0&&s.cls.includes('W')&&!spellComponentFlags(s).s);
      S.cantrips=new Set([ts.n]);S.prepared=new Set();S.slotsUsed={};
      confirmFeatSelection('法師',4);
      const noSomatic=other?euphoniousVoiceHint2024(other):null;
      go(7);renderFinal();
      const before=JSON.stringify({play:S.play,slots:S.slotsUsed,feat:S.asi,level:S.level});
      return {snapshot,name:ts.n,before,noSomatic};
    });
    assert.equal(voiceUi.noSomatic,'','S-free cantrips must not receive a waiver hint');
    const voiceCard=page.locator('#finalSheet [data-sheet-spell='+JSON.stringify(voiceUi.name)+']').first();
    assert.equal(await voiceCard.locator('[data-euphonious-voice-hint]').count(),1);
    const voiceTrigger=voiceCard.locator('[data-sref='+JSON.stringify(voiceUi.name)+']').first();
    await voiceTrigger.scrollIntoViewIfNeeded();
    if(Number(process.env.QA_WIDTH||390)===390)await voiceTrigger.tap();else await voiceTrigger.press('Enter');
    const voicePopup=page.locator('#spellTip [data-euphonious-voice-hint]');
    await voicePopup.waitFor({state:'visible'});assert.equal(await voicePopup.textContent(),voice.active.tip);
    await page.locator('#spellTip [data-rule-popover-close]').click();
    assert.equal(await page.evaluate(()=>JSON.stringify({play:S.play,slots:S.slotsUsed,feat:S.asi,level:S.level})),voiceUi.before);
    const playBefore=await page.evaluate(()=>{go(11);renderPlayStatusTab();return JSON.stringify({play:S.play,slots:S.slotsUsed,feat:S.asi,level:S.level})});
    const voicePlay=page.locator('[data-ps-action-spell="2024:true-strike"]').first();
    assert.equal(await voicePlay.locator('[data-euphonious-voice-hint]').count(),1);
    assert.equal(await voicePlay.locator('[data-euphonious-voice-hint]').textContent(),voice.active.tip);
    await voicePlay.locator('summary').click();assert.equal(await voicePlay.evaluate(el=>el.open),true);
    assert.equal(await page.evaluate(()=>JSON.stringify({play:S.play,slots:S.slotsUsed,feat:S.asi,level:S.level})),playBefore);
    const negative=await page.evaluate(snapshot=>{
      const sp=SPELLS.find(s=>s.identifier==='true-strike');S.dlcId='wow-2026';const wow=euphoniousVoiceHint2024(sp);
      delete S.dlcId;S.ruleset='2014';const legacy=euphoniousVoiceHint2024(sp);deserialize(snapshot);return {wow,legacy};
    },voiceUi.snapshot);
    assert.deepEqual(negative,{wow:'',legacy:''});
    console.log('PASS real character sheet, tapped/keyboard popup, native play spell card, no mutation and WoW/legacy exclusion');

    // Exact numeric expansion resource caps must not be coerced to the default one-use cap.
    const lightbringer = await page.evaluate(() => {
      const prior=S.asi;
      S.asi={4:{t:'feat',feat:'引光者'}};
      const row=playStatusFeatResources().find(r=>r.label.includes('引光者')&&r.label.includes('晝明術'));
      S.asi=prior;
      return row&&{max:row.max,rest:row.rest};
    });
    assert.deepEqual(lightbringer,{max:2,rest:'long'},'引光者 every long rest grants two uses, not one');
    const lightFixture=await page.evaluate(()=>{
      const original=JSON.parse(JSON.stringify(serialize()));
      S.asi={4:{t:'feat',feat:'引光者'}};S.play={hp:12,hpMax:null,thp:0,hd:4,ds:{s:0,f:0},insp:false,res:{},resMax:{},custom:[],notes:''};
      go(11);renderPlayStatusTab();
      return {original,key:playStatusFeatResources().find(r=>r.label.includes('引光者')&&r.label.includes('晝明術')).k};
    });
    const lightRow=page.locator('#psResources [data-ps-resource="'+lightFixture.key+'"]');
    assert.equal(await lightRow.count(),1);
    assert.match(await lightRow.innerText(),/剩餘 2/);
    const spend=lightRow.locator('[data-ps-action="res"][data-ps-delta="1"]');
    await spend.click();await spend.click();
    assert.equal(await page.evaluate(key=>S.play.res[key],lightFixture.key),2);
    assert.equal(await spend.isEnabled(),false);
    const lightSaved=await page.evaluate(()=>JSON.parse(JSON.stringify(serialize())));
    assert.equal(lightSaved.play.res[lightFixture.key],2);
    assert.equal(await page.evaluate(o=>{const r=deserialize(o);go(11);renderPlayStatusTab();return r.ok;},lightSaved),true);
    assert.equal(await page.evaluate(key=>S.play.res[key],lightFixture.key),2);
    await page.locator('#playStatusBody [data-ps-action="rest-short"]').click();
    await page.locator('#psRestDialog [data-rest-submit]').click();
    assert.equal(await page.evaluate(key=>S.play.res[key],lightFixture.key),2);
    await page.locator('#psRestDialog [data-rest-close]').click();
    await page.locator('#playStatusBody [data-ps-action="rest-long"]').click();
    assert.equal(await page.evaluate(key=>S.play.res[key],lightFixture.key),0);
    await page.locator('#psRestDialog [data-rest-close]').click();
    assert.equal(await page.evaluate(o=>deserialize(o).ok,lightFixture.original),true);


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

    // Imported historical selections cannot grant effects outside their authorized mode.
    {
const results=await page.evaluate(()=>{
 function fixture(house){
 resetState();S.ruleset='2024';S.cls=CLASSES.find(c=>c.n==='戰士');S.classConfirmed=true;S.level=19;S.classLevels={'戰士':19};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');S.sp=SPECIES_2024.find(x=>x.n==='人類');S.base={str:15,dex:14,con:14,int:10,wis:16,cha:13};S.skills=new Set(['運動','欺瞞']);S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};S.asi={};S.method='array';S.houseP0=house?{profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{},lifeSelections:{}}:null;syncRulesetUI();
 const f=n=>window.FeatExpansion2024.catalog().find(x=>x.en===n).n;
 S.asi={4:{t:'feat',feat:f('Riot Control'),featAb:'str'},6:{t:'feat',feat:f('Adept Repairman'),featTools:['珠寶工工具','木工工具']},8:{t:'feat',feat:f('Messenger')},12:{t:'feat',feat:f('Cold Caster'),featAb:'int'},16:{t:'feat',feat:f('Storm Chaser')}};
 S.boon=f('Boon of Terror');S.boonAb='cha';S.featConfirmed={'戰士|4':f('Riot Control')};
 }
 const snapshot=()=>({ability:featAbilityMap(),boon:boonAbilityMap(),skills:[...allSkills()],tools:proficiencySummary14().tools,language:languageRuleState().slots.filter(x=>x.k.startsWith('expansion-lang-')).length,spells:featGrantedSpells({keepDistinctSources:true}).filter(x=>x.src.startsWith('專長 ·')).map(x=>({n:x.n,note:x.note})),resources:playStatusFeatResources().map(r=>({label:r.label,rest:r.rest})),owned:expansionOwnedFeats().map(x=>x.feat.en),rows:playStatusSelectedFeats().filter(x=>expansionFeatOf(x.name)).map(x=>({name:x.name,blocked:!!x.blocked,full:x.full})),ids:[...ownedFeatIds2024()],origin:originFeatOptions(),eligibility:featEligibility2024(GFEATS.find(x=>x.id==='third-party/doki-v9.1/riot-control'),4)});
 fixture(true);const house=snapshot();
 fixture(false);const officialRaw=JSON.parse(JSON.stringify(serialize()));const rd=deserialize(officialRaw);const official=snapshot(),saved=JSON.parse(JSON.stringify(serialize()));
 // Public synthetic WoW mode marker, no provider payload or authenticated test-world writes.
 S.dlcId='wow-2026';const wow=snapshot();S.dlcId=null;const recovered=snapshot();
 return {house,official,wow,recovered,raw:officialRaw.asi,restored:saved.asi,ok:rd.ok,warn:rd.warn,boon:saved.boon};
});assert(results.ok);assert.deepEqual(results.raw,results.restored);assert(results.warn.some(x=>x.includes('保留原紀錄')));
const {house,official,wow,recovered}=results;
assert.equal(house.ability.str,1);assert.equal(house.ability.int,1);assert.equal(house.boon.cha,1);assert.equal(house.language,1);assert(house.tools.includes('珠寶工工具')&&house.tools.includes('木工工具'));assert(house.spells.some(x=>x.n==='操控天氣'&&x.note.includes('每短休或長休')));assert(house.resources.some(x=>x.label.includes('操控天氣')&&x.rest==='short'));assert(house.owned.includes('Messenger'));
assert.equal(official.ability.str,0);assert.equal(official.ability.int,1);assert.equal(official.boon.cha,1);assert.equal(official.language,0);assert(!official.tools.includes('珠寶工工具')&&!official.tools.includes('木工工具'));assert.deepEqual(official.spells.map(x=>x.n),["冷凍射線"]);assert(!official.resources.some(x=>x.label.includes('傳訊者')||x.label.includes('操控天氣')));assert.deepEqual(official.owned,["Cold Caster","Boon of Terror"]);assert(!official.ids.includes('third-party/doki-v9.1/riot-control'));assert(official.rows.filter(x=>x.blocked).length===4);assert(official.rows.filter(x=>x.blocked).every(x=>/未授予效果/.test(x.full)));assert.match(official.eligibility,/房規/);
assert.equal(wow.ability.int,0);assert.equal(wow.ability.str,0);assert.equal(wow.boon.cha,0);assert.equal(wow.owned.length,0);assert.equal(wow.spells.length,0);assert.equal(wow.rows.filter(x=>!x.blocked).length,0);assert.equal(wow.resources.filter(x=>/操控天氣|傳訊者|恐懼恩惠/.test(x.label)).length,0);assert(!wow.origin.some(n=>n==='豎琴手特務'));assert.match(wow.eligibility,/WoW/);assert.deepEqual(recovered.ability,official.ability);
    }
    // Hat Trick: paid adventuring gear must use the original inventory + turn + feat counter,
    // not a merchant sale. All sample state is this isolated test character.
    let acceptDialogs=true; page.on('dialog',dialog=>acceptDialogs?dialog.accept():dialog.dismiss());
    const hat=await page.evaluate(()=>{
      resetState();S.ruleset='2024';S.cls=CLASSES.find(c=>c.n==='戰士');S.classConfirmed=true;
      S.level=9;S.classLevels={'戰士':9};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');
      S.sp=SPECIES_2024.find(s=>s.n==='人類');S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};
      S.base={str:15,dex:14,con:14,int:10,wis:12,cha:13};S.skills=new Set(['運動','巧手']);
      S.method='array';S.houseP0={profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{},lifeSelections:{}};
      S.asi={};syncRulesetUI();const f=GFEATS_2024.find(x=>x.id==='third-party/doki-v9.1/hat-trick');
      const eligible=featEligibility2024(f,4);S.asi={4:{t:'feat',feat:f.n}};
      S.gear.gold={pp:0,gp:10,sp:0,cp:0};S.gear.purchases={};S.gear.shopLedger=[];
      S.play={hp:12,hpMax:null,thp:0,hd:4,ds:{s:0,f:0},insp:false,res:{},resMax:{},custom:[],notes:''};
      go(11);renderPlayStatusTab();const row=playStatusFeatResources().find(x=>x.label.includes('有備無患'));
      const item=shopCatalog().find(x=>x.id==='g:火把');
      return {eligible,key:row?.k,max:row?.max,rest:row?.rest,price:item.cp,gold:moneyCp(),history:JSON.stringify(S.gear.shopHistory||[]),orders:JSON.stringify(S.gear.shopOrders||[])};
    });
    assert.equal(hat.eligible,'','approved Hat Trick must be selectable with native Sleight of Hand proficiency');
    assert.equal(hat.max,2);assert.equal(hat.rest,'long');
    const select=page.locator('[data-ps-hat-gear]'),confirmHat=page.locator('[data-ps-hat-confirm]'),take=page.locator('[data-ps-action="hat-trick-acquire"]');
    assert.equal(await select.count(),1);
    const hatLayout=await select.evaluate(e=>{const row=e.closest('[data-ps-resource]');return {overflow:row.scrollWidth-row.clientWidth,selectWidth:e.getBoundingClientRect().width,rowWidth:row.getBoundingClientRect().width}});
    assert(hatLayout.overflow<=2&&hatLayout.selectWidth<=hatLayout.rowWidth,'Hat Trick controls must stay within the native resource card');
    const options=await select.locator('option').evaluateAll(es=>es.map(x=>x.value));
    assert(options.includes('g:火把')&&!options.some(x=>/^(w:|a:|magic:|t:)/.test(x)), 'only ordinary priced adventuring gear, no automatic special goods');
    await select.selectOption('g:火把');
    const stateHat=()=>page.evaluate(key=>({gold:moneyCp(),qty:S.gear.purchases['g:火把']||0,used:S.play.res[key]||0,bonus:!!S.play.turn.bonus,ledger:S.gear.shopLedger,history:JSON.stringify(S.gear.shopHistory||[]),orders:JSON.stringify(S.gear.shopOrders||[])}),hat.key);
    const before=await stateHat();
    const caps=await page.evaluate(()=>{
      const old=S.level,oldLevels=S.classLevels;
      const caps=[4,5,9,13,17].map(lv=>{S.level=lv;S.classLevels={'戰士':lv};return hatTrickResource5R()?.max});
      S.level=old;S.classLevels=oldLevels;return caps;
    });
    assert.deepEqual(caps,[1,1,2,2,3]);
    await take.click();
    assert.deepEqual(await stateHat(),before,'unchecked empty-hand/container confirmation must not debit anything');
    await page.evaluate(()=>{S.gear.gold={pp:0,gp:0,sp:0,cp:0};renderPlayStatusTab();});
    const poor=await stateHat();
    await select.selectOption('g:火把');await confirmHat.check();await take.click();
    assert.deepEqual(await stateHat(),poor,'insufficient gold must not debit or consume');
    await page.evaluate(()=>{S.gear.gold={pp:0,gp:10,sp:0,cp:0};renderPlayStatusTab();});
    await select.evaluate(e=>{const o=new Option('不合法武器','w:匕首');e.add(o);e.value=o.value;});
    await confirmHat.check();await take.click();
    assert.deepEqual(await stateHat(),before,'tampered DOM cannot turn weapon into ordinary gear');
    await select.selectOption('g:火把');await confirmHat.check();
    await page.evaluate(()=>{window.__hatSave=saveCurrent;saveCurrent=()=>false;});
    await take.click();
    assert.deepEqual(await stateHat(),before,'save failure rolls back coins, gear, use and turn');
    await page.evaluate(()=>{saveCurrent=window.__hatSave;delete window.__hatSave;});
    await select.selectOption('g:火把');await confirmHat.check();await take.click();
    const obtained=await stateHat();
    assert.equal(obtained.gold,hat.gold-hat.price);assert.equal(obtained.qty,1);assert.equal(obtained.used,1);assert.equal(obtained.bonus,true);
    assert.equal(obtained.ledger.at(-1).source,'feat');assert.equal(obtained.ledger.at(-1).cp,hat.price);
    assert.equal(obtained.ledger.at(-1).shopId,null);assert.equal(obtained.history,hat.history);assert.equal(obtained.orders,hat.orders);
    assert.equal(await take.isEnabled(),false,'no second bonus action in same turn');
    await page.locator('[data-ps-action="undo"]').click();assert.deepEqual(await stateHat(),before,'undo restores all four state surfaces');
    await select.selectOption('g:火把');await confirmHat.check();await take.click();
    const savedHat=await page.evaluate(()=>JSON.parse(JSON.stringify(serialize())));
    assert.equal(await page.evaluate(o=>{const r=deserialize(o);go(11);renderPlayStatusTab();return r.ok;},savedHat),true);
    assert.deepEqual(await stateHat(),obtained,'roundtrip preserves gold, item, provenance, turn, use and merchant isolation');
    await page.locator('[data-ps-action="turn-reset"]').click();await select.selectOption('g:火把');await confirmHat.check();await take.click();
    assert.equal((await stateHat()).used,2);assert.equal((await stateHat()).qty,2);
    await page.locator('[data-ps-action="turn-reset"]').click();assert.equal(await take.isEnabled(),false,'two uses at proficiency bonus four');
    await page.evaluate(key=>{S.play.resMax[key]=99;renderPlayStatusTab();},hat.key);
    assert.equal(await take.isEnabled(),false,'manual legacy max cannot overrule the fixed feat cap');
    await page.locator('#playStatusBody [data-ps-action="rest-short"]').click();await page.locator('#psRestDialog [data-rest-submit]').click();await page.locator('#psRestDialog [data-rest-close]').click();
    assert.equal((await stateHat()).used,2,'short rest does not recover Hat Trick');
    await page.locator('#playStatusBody [data-ps-action="rest-long"]').click();assert.equal((await stateHat()).used,0);await page.locator('#psRestDialog [data-rest-close]').click();
    assert.equal((await stateHat()).qty,2,'long rest must not duplicate or remove items');
    const beforeRemove=await stateHat();await page.evaluate(()=>refundShopItem('g:火把'));
    const afterRemove=await stateHat();assert.equal(afterRemove.gold,beforeRemove.gold);assert.equal(afterRemove.qty,1);assert.equal(afterRemove.used,0);
    assert.equal(await page.evaluate(()=>{S.skills=new Set(['運動']);renderPlayStatusTab();return !!document.querySelector('[data-ps-hat-gear]')||playStatusFeatResources().some(r=>r.hatTrick);}),false,'missing native proficiency blocks ability and resource');
    assert.equal(await page.evaluate(()=>{S.skills.add('巧手');S.houseP0=null;renderPlayStatusTab();return !!document.querySelector('[data-ps-hat-gear]');}),false,'official mode cannot use Doki ability');

    // Master of Disguise: actual source-specific resource and the original material stock
    // must commit together, even for a noncaster; no generic ordinary cast path.
    const dg=await page.evaluate(()=>{
      resetState();S.ruleset='2024';S.cls=CLASSES.find(c=>c.n==='戰士');S.classConfirmed=true;
      S.level=4;S.classLevels={'戰士':4};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');
      S.sp=SPECIES_2024.find(s=>s.n==='人類');S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};
      S.base={str:15,dex:14,con:14,int:10,wis:12,cha:13};S.skills=new Set(['運動','巧手']);
      S.method='array';S.houseP0={profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{},lifeSelections:{}};
      S.asi={4:{t:'feat',feat:'偽裝大師'}};S.featConfirmed={};S.gear.materials={};S.gear.materialLog=[];
      S.play={hp:12,hpMax:null,thp:0,hd:4,ds:{s:0,f:0},insp:false,res:{},resMax:{},custom:[],notes:''};syncRulesetUI();
      const draft=!!masterDisguiseResource5R();confirmFeatSelection('戰士',4);const confirmed=featIsConfirmed('戰士',4);
      go(11);renderPlayStatusTab();const r=masterDisguiseResource5R(),spell=masterDisguiseSpell5R(),req=window.SpellMaterial5R.requirement(spell);
      return {draft,confirmed,key:r?.k,max:r?.max,rest:r?.rest,spellId:spell?.identifier,req,tool:proficiencySummary14().tools,toolName:displayName5R('tools','易容工具'),expertise:playStatusSelectedFeats().find(f=>f.name==='偽裝大師')?.choices,receipt:S.asi[4].featDisguiseExpertise,normal:grantedSpells2024().some(s=>s.n===spell.n),tip:spellTipHTML(spell.n)};
    });
    assert.equal(dg.draft,false);assert.equal(dg.confirmed,true);assert.equal(dg.max,1);assert.equal(dg.rest,'long');assert.equal(dg.spellId,'nondetection');
    assert.equal(dg.req.key,'mat:鑽石粉末');assert.equal(dg.req.costCp,2500);assert.equal(dg.req.consumed,true);
    assert(dg.tool.split('、').includes(dg.toolName));assert.match(dg.expertise,/易容工具熟練：\+2/);assert.equal(dg.receipt,false);assert.equal(dg.normal,false,'feat-only cast must not grant normal prepared spell');
    assert.match(dg.tip,/data-master-disguise-hint/);assert.match(dg.tip,/僅對自己.*持續1小時/);
    const dbtn=page.locator('[data-ps-action="disguise-cast"]'),dconfirm=page.locator('[data-ps-disguise-confirm]');
    assert.equal(await dbtn.count(),1);assert.equal(await dbtn.isEnabled(),false);assert.equal(await page.locator('[data-material-cast="nondetection"]').count(),0);
    const ds=()=>page.evaluate(key=>({stock:S.gear.materials,log:S.gear.materialLog,used:S.play.res[key]||0,action:!!S.play.turn.action,slots:S.slotsUsed}),dg.key);
    const empty=await ds();await dconfirm.check();await dbtn.evaluate(b=>{b.disabled=false;b.click()});
    assert.deepEqual(await ds(),empty,'tampered DOM cannot cast without material');
    await page.evaluate(()=>{window.SpellMaterial5R.addMaterial(S.gear,'mat:鑽石粉末',2500,2);renderPlayStatusTab()});
    const stocked=await ds();await dbtn.click();assert.deepEqual(await ds(),stocked,'unchecked source-specific action cannot commit');
    await dconfirm.check();acceptDialogs=false;await dbtn.click();acceptDialogs=true;assert.deepEqual(await ds(),stocked,'cancel preserves item/use/action');
    await dconfirm.check();await page.evaluate(()=>{window.__disguiseSave=saveCurrent;saveCurrent=()=>false;});
    await dbtn.click();assert.deepEqual(await ds(),stocked,'save failure restores material, resource and action');
    await page.evaluate(()=>{saveCurrent=window.__disguiseSave;delete window.__disguiseSave});
    await dconfirm.check();await dbtn.click();const casted=await ds();
    assert.equal(casted.stock['mat:鑽石粉末']['2500'],1);assert.equal(casted.used,1);assert.equal(casted.action,true);assert.deepEqual(casted.slots,stocked.slots);
    assert.equal(casted.log.length,stocked.log.length+1);assert.equal(casted.log.at(-1).spellId,'nondetection');assert.equal(await dbtn.isEnabled(),false);
    await page.locator('[data-ps-action="undo"]').click();assert.deepEqual(await ds(),stocked,'undo restores material, log, action and feat resource');
    await dconfirm.check();await dbtn.click();const savedDisguise=await page.evaluate(()=>JSON.parse(JSON.stringify(serialize())));
    assert.equal(await page.evaluate(o=>{const r=deserialize(o);go(11);renderPlayStatusTab();return r.ok;},savedDisguise),true);
    const readDisguise=await ds();assert.equal(readDisguise.stock['mat:鑽石粉末']['2500'],1);assert.equal(readDisguise.used,1);
    await page.locator('[data-ps-action="turn-reset"]').click();assert.equal(await dbtn.isEnabled(),false);
    await page.locator('#playStatusBody [data-ps-action="rest-short"]').click();await page.locator('#psRestDialog [data-rest-submit]').click();await page.locator('#psRestDialog [data-rest-close]').click();
    assert.equal((await ds()).used,1);
    await page.locator('#playStatusBody [data-ps-action="rest-long"]').click();await page.locator('#psRestDialog [data-rest-close]').click();
    assert.equal((await ds()).used,0);assert.equal((await ds()).stock['mat:鑽石粉末']['2500'],1);
    assert.equal(await page.evaluate(()=>{S.houseP0=null;renderPlayStatusTab();return !!masterDisguiseResource5R()||!!document.querySelector('[data-ps-action="disguise-cast"]')}),false);
    const preTrained=await page.evaluate(()=>{
      S.houseP0={profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{},lifeSelections:{}};
      S.bg=BACKGROUNDS_2024.find(b=>b.n==='豎琴手');S.asi={4:{t:'feat',feat:'偽裝大師'}};S.featConfirmed={};syncRulesetUI();
      confirmFeatSelection('戰士',4);
      return {receipt:S.asi[4].featDisguiseExpertise,choices:playStatusSelectedFeats().find(x=>x.name==='偽裝大師')?.choices};
    });assert.equal(preTrained.receipt,true);assert.match(preTrained.choices,/專精.*熟練加值 ×2（\+4/);
    console.log('PASS Master of Disguise: tool, special cast, material, save failure, Undo, rest, reload and mode isolation');

    // Minstrel: actual existing proficiency choice, physical spell focus, and the
    // original concentration/action/Undo state (no independent concentration engine).
    const mn=await page.evaluate(()=>{
      resetState();S.ruleset='2024';S.cls=CLASSES.find(c=>c.n==='戰士');S.classConfirmed=true;
      S.level=4;S.classLevels={'戰士':4};S.bg=BACKGROUNDS.find(b=>b.n==='士兵');
      S.sp=SPECIES_2024.find(s=>s.n==='人類');S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};
      S.base={str:15,dex:14,con:14,int:10,wis:12,cha:13};S.skills=new Set(['運動','巧手']);
      S.method='array';S.houseP0={profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{},lifeSelections:{}};
      S.asi={4:{t:'feat',feat:'吟遊樂師'}};S.featConfirmed={};S.gear.items='';S.gear.purchases={};S.gear.materials={};S.gear.materialLog=[];
      S.play={hp:12,hpMax:null,thp:0,hd:4,ds:{s:0,f:0},insp:false,res:{},resMax:{},custom:[],notes:''};syncRulesetUI();
      const f=expansionFeatOf('吟遊樂師'),missing=featEligibility2024(f,4);
      S.bgChoice2024={tool:'長笛'};const tampered=featEligibility2024(f,4);S.bg=BACKGROUNDS_2024.find(b=>b.n==='藝人');const eligible=featEligibility2024(f,4),opts=minstrelInstruments5R();
      S.asi[4].featTools=['提琴'];confirmFeatSelection('戰士',4);const wrong=featIsConfirmed('戰士',4);
      S.asi[4].featTools=[];go(5);renderLevel();return {missing,tampered,eligible,opts,wrong};
    });
    assert.match(mn.missing,/樂器熟練/);assert.match(mn.tampered,/樂器熟練/);assert.equal(mn.eligible,'');assert.deepEqual(mn.opts,['長笛']);assert.equal(mn.wrong,false);
    const toolPick=page.locator('[data-featpick="featTools"][data-value="長笛"]');assert.equal(await toolPick.count(),1);
    assert.equal(await page.locator('[data-featpick="featTools"][data-value="提琴"]').count(),0);
    await toolPick.click();
    await page.locator('[data-confirm-feat="4"]').click();
    const trained=await page.evaluate(()=>{const f=playStatusSelectedFeats().find(x=>x.name==='吟遊樂師');return {confirmed:featIsConfirmed('戰士',4),tools:S.asi[4].featTools,extra:f?.choices}});
    assert.equal(trained.confirmed,true);assert.deepEqual(trained.tools,['長笛']);assert.match(trained.extra,/長笛.*熟練加值 ×2（\+4/);
    const foci=await page.evaluate(()=>{
      const api=window.SpellMaterial5R,light=SPELLS.find(s=>s.identifier==='light'),nondetection=SPELLS.find(s=>s.identifier==='nondetection');
      const row=s=>({...s,comp:SPELL_META[s.n]?.comp||''});
      S.gear.purchases={'t:提琴':1};const wrong=api.check(S,row(light));S.gear.purchases={'t:長笛':1};const right=api.check(S,row(light)),priced=api.check(S,row(nondetection));
      return {wrong,right,priced};
    });
    assert.equal(foci.wrong.ok,false);assert.equal(foci.right.ok,true);assert.match(foci.right.heldText,/長笛.*吟遊樂師/);assert.equal(foci.priced.ok,false);
    await page.evaluate(()=>{go(11);renderPlayStatusTab();DND5RSessionEffects.start(S.play,'祝福術');renderPlayStatusTab()});
    await page.locator('#psSelectedFeats > summary').click();
    const choose=page.locator('[data-ps-minstrel-instrument]'),conjure=page.locator('[data-ps-action="minstrel-conjure"]');
    const ms=()=>page.evaluate(()=>({concentration:S.play.concentration2024,checks:S.play.concentrationChecks2024,action:!!S.play.turn.action,slots:S.slotsUsed}));
    const original=await ms();await conjure.click();assert.deepEqual(await ms(),original);
    await choose.selectOption('長笛');acceptDialogs=false;await conjure.click();acceptDialogs=true;assert.deepEqual(await ms(),original,'cancel preserves old concentration');
    await choose.selectOption('長笛');await conjure.click();
    const summoned=await ms();assert.match(summoned.concentration,/幽體樂器.*長笛.*1小時/);assert.equal(summoned.action,true);assert.deepEqual(summoned.slots,original.slots);
    await page.locator('[data-ps-action="undo"]').click();assert.deepEqual(await ms(),original,'Undo restores previous concentration and action');
    await page.locator('#psSelectedFeats > summary').click();await choose.selectOption('長笛');await conjure.click();
    const savedMn=await page.evaluate(()=>JSON.parse(JSON.stringify(serialize())));assert.equal(await page.evaluate(o=>{const r=deserialize(o);go(11);renderPlayStatusTab();return r.ok},savedMn),true);
    assert.match((await ms()).concentration,/幽體樂器/);
    await page.evaluate(()=>{DND5RSessionEffects.damage(S.play,14);DND5RSessionEffects.resolve(S.play,false);renderPlayStatusTab()});
    assert.equal((await ms()).concentration,'','failed concentration check dismisses the instrument');
    await page.evaluate(()=>{S.play.turn.action=false;renderPlayStatusTab()});
    await page.locator('#psSelectedFeats > summary').click();await choose.selectOption('長笛');await conjure.click();
    const end=page.locator('[data-ps-action="minstrel-end"]');await page.locator('#psSelectedFeats > summary').click();await end.click();
    assert.equal((await ms()).concentration,'');assert.equal((await ms()).action,true,'ending concentration does not refund action');
    const isolation=await page.evaluate(()=>{const sp=SPELLS.find(s=>s.identifier==='light'),spell={...sp,comp:SPELL_META[sp.n].comp};S.houseP0=null;renderPlayStatusTab();return {focus:window.SpellMaterial5R.check(S,spell).ok,control:!!document.querySelector('[data-ps-action="minstrel-conjure"]')}});
    assert.deepEqual(isolation,{focus:false,control:false});
    console.log('PASS Minstrel: real instrument choice, expertise, restricted material substitute, concentration/action/undo/reload and mode');

    // Archaeomancer's exact reviewed 5R adaptation: +1 Investigation even without
    // proficiency, normal 100 GP reusable pearl, INT, once per long rest or a real slot.
    const ar=await page.evaluate(()=>{
      resetState();S.ruleset='2024';S.cls=CLASSES.find(c=>c.n==='戰士');S.classConfirmed=true;
      S.level=4;S.classLevels={'戰士':4};S.bg=BACKGROUNDS_2024.find(b=>b.n==='士兵');
      S.sp=SPECIES_2024.find(s=>s.n==='人類');S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};
      S.base={str:15,dex:14,con:14,int:12,wis:12,cha:13};S.skills=new Set(['運動']);S.method='array';
      S.houseP0={profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{},lifeSelections:{}};
      S.asi={4:{t:'feat',feat:'考古秘法師'}};S.featConfirmed={};S.gear.materials={};S.gear.materialLog=[];S.slotsUsed={};
      S.play={hp:12,hpMax:null,thp:0,hd:4,ds:{s:0,f:0},insp:false,res:{},resMax:{},custom:[],notes:''};syncRulesetUI();
      const f=expansionFeatOf('考古秘法師'),missing=featEligibility2024(f,4);S.skills.add('歷史');const eligible=featEligibility2024(f,4);
      const sk=SKILLS.find(s=>s.n==='調查'),other=SKILLS.find(s=>s.n==='奧秘'),pre=skillCheckDetails(sk),otherPre=skillCheckTotal(other);
      const noDraft=!archaeomancerResource5R()&&!featGrantedSpells().some(x=>x.n==='鑑定術');confirmFeatSelection('戰士',4);
      const post=skillCheckDetails(sk),otherPost=skillCheckTotal(other),grant=featGrantedSpells().find(x=>x.n==='鑑定術');
      go(11);renderPlayStatusTab();const r=archaeomancerResource5R(),spell=archaeomancerSpell5R(),req=window.SpellMaterial5R.requirement(spell);
      return {missing,eligible,pre,post,otherPre,otherPost,noDraft,grant,key:r?.k,req,tip:spellTipHTML(spell.n)};
    });
    assert.match(ar.missing,/歷史熟練/);assert.equal(ar.eligible,'');assert(ar.noDraft);
    assert.equal(ar.post.total,ar.pre.total+1);assert(ar.post.parts.some(x=>x.label==='考古秘法師'&&x.amount===1));assert.equal(ar.otherPost,ar.otherPre);
    assert.match(ar.grant.note,/智力施法/);assert.equal(ar.req.costCp,10000);assert.equal(ar.req.consumed,false);assert.equal(ar.req.key,'mat:珍珠');
    assert.match(ar.tip,/data-archaeomancer-hint/);
    const abtn=page.locator('[data-ps-action="archaeomancer-cast"]'),amethod=page.locator('[data-ps-archaeo-method]'),aconfirm=page.locator('[data-ps-archaeo-confirm]');
    assert.equal(await abtn.count(),1);assert.equal(await abtn.isEnabled(),false);assert.equal(await page.locator('[data-material-cast="identify"]').count(),0);
    const as=()=>page.evaluate(key=>({stock:S.gear.materials,log:S.gear.materialLog,used:S.play.res[key]||0,slots:S.slotsUsed}),ar.key);
    await page.evaluate(()=>{window.SpellMaterial5R.addMaterial(S.gear,'mat:珍珠',5000,1);renderPlayStatusTab()});
    assert.equal(await abtn.isEnabled(),false,'legacy 50 GP pearl cannot satisfy reviewed 2024 requirement');
    await page.evaluate(()=>{window.SpellMaterial5R.addMaterial(S.gear,'mat:珍珠',10000,1);renderPlayStatusTab()});
    const stockedAr=await as();await amethod.selectOption('free');await abtn.click();assert.deepEqual(await as(),stockedAr);
    await aconfirm.check();acceptDialogs=false;await abtn.click();acceptDialogs=true;assert.deepEqual(await as(),stockedAr);
    await amethod.selectOption('free');await aconfirm.check();await abtn.click();const freeAr=await as();
    assert.equal(freeAr.used,1);assert.deepEqual(freeAr.stock,stockedAr.stock);assert.deepEqual(freeAr.slots,stockedAr.slots);
    assert.equal(freeAr.log.length,stockedAr.log.length+1);assert.equal(await abtn.isEnabled(),false);
    await page.locator('[data-ps-action="undo"]').click();assert.deepEqual(await as(),stockedAr);
    const slotsAr=await page.evaluate(()=>{
      S.cls=CLASSES.find(c=>c.n==='法師');S.classConfirmed=true;S.classLevels={'法師':4};S.sub=0;S.subConfirmed=true;
      S.asi={4:{t:'feat',feat:'考古秘法師'}};S.featConfirmed={};S.skills=new Set(['歷史','奧秘']);S.slotsUsed={};S.play.res={};confirmFeatSelection('法師',4);go(11);renderPlayStatusTab();
      const r=archaeomancerResource5R(),slot=archaeomancerAvailableSlots5R()[0];return {key:r.k,slot:slot.key};
    });
    const paidState=()=>page.evaluate(key=>({stock:S.gear.materials,log:S.gear.materialLog,used:S.play.res[key]||0,slots:S.slotsUsed}),slotsAr.key);
    const beforePaid=await paidState();await amethod.selectOption(slotsAr.slot);await aconfirm.check();await page.evaluate(()=>{window.__archSave=saveCurrent;saveCurrent=()=>false});await abtn.click();assert.deepEqual(await paidState(),beforePaid);
    await page.evaluate(()=>{saveCurrent=window.__archSave;delete window.__archSave});
    await amethod.selectOption(slotsAr.slot);await aconfirm.check();await abtn.click();const paid=await paidState();
    assert.equal(paid.slots[slotsAr.slot],1);assert.equal(paid.used,0);assert.deepEqual(paid.stock,beforePaid.stock);assert.equal(paid.log.length,beforePaid.log.length+1);
    await amethod.selectOption('free');await aconfirm.check();await abtn.click();const both=await paidState();
    assert.equal(both.used,1);assert.deepEqual(both.slots,paid.slots);
    const savedAr=await page.evaluate(()=>JSON.parse(JSON.stringify(serialize())));assert.equal(await page.evaluate(o=>{const r=deserialize(o);go(11);renderPlayStatusTab();return r.ok},savedAr),true);assert.deepEqual(await paidState(),both);
    await page.locator('#playStatusBody [data-ps-action="rest-short"]').click();await page.locator('#psRestDialog [data-rest-submit]').click();await page.locator('#psRestDialog [data-rest-close]').click();
    assert.equal((await paidState()).used,1);
    await page.locator('#playStatusBody [data-ps-action="rest-long"]').click();await page.locator('#psRestDialog [data-rest-close]').click();
    assert.equal((await paidState()).used,0);assert.deepEqual((await paidState()).stock,both.stock);
    const outside=await page.evaluate(()=>{S.houseP0=null;const b=skillCheckDetails(SKILLS.find(s=>s.n==='調查'));return {grant:featGrantedSpells().some(s=>s.src.includes('考古秘法師')),resource:!!archaeomancerResource5R(),bonus:b.parts.some(x=>x.label==='考古秘法師')}});
    assert.deepEqual(outside,{grant:false,resource:false,bonus:false});
    console.log('PASS Archaeomancer: skill bonus, INT grant, unchanged pearl, free/slot transaction, rollback, Undo, rest and mode');

    // Three FRHoF entries already had confirmed source rules, but noncanonical counter strings hid them.
    const frhofResources=await page.evaluate(()=>{
      resetState();S.ruleset='2024';S.cls=CLASSES.find(c=>c.n==='戰士');S.classConfirmed=true;
      S.level=8;S.classLevels={'戰士':8};S.bg=BACKGROUNDS.find(b=>b.n==='拜龍教徒');
      S.sp=SPECIES_2024.find(s=>s.n==='人類');S.spChoices={hFeat:'警覺',hSkill:'察覺',sizeChoice:'中型'};
      S.base={str:15,dex:14,con:14,int:10,wis:12,cha:13};S.skills=new Set(['運動','巧手']);S.method='array';
      S.asi={4:{t:'feat',feat:'妖精騙徒',featAb:'dex'},6:{t:'feat',feat:'紫龍指揮官',featAb:'str'}};S.featConfirmed={};
      S.play={hp:20,hpMax:null,thp:0,hd:8,ds:{s:0,f:0},insp:false,res:{},resMax:{},custom:[],notes:''};
      syncRulesetUI();confirmFeatSelection('戰士',4);confirmFeatSelection('戰士',6);go(11);renderPlayStatusTab();
      const parts=['heroic-inspiration-on-frighten','flustering-strike','encourage-ally'];
      const rows=playStatusFeatResources();
      return {confirmed:[featIsConfirmed('戰士',4),featIsConfirmed('戰士',6)],rows:parts.map(part=>rows.find(r=>decodeURIComponent(r.k).endsWith('|'+part))||null)};
    });
    assert.deepEqual(frhofResources.confirmed,[true,true]);
    assert.ok(frhofResources.rows.every(Boolean),'FRHoF fixed-rest resources must appear on play status');
    assert.deepEqual(frhofResources.rows.map(r=>[r.max,r.rest]),[[1,'short'],[3,'long'],[3,'long']]);
    const frhofRow=r=>page.locator('[data-ps-resource="'+r.k+'"]');
    const frhofUsed=()=>page.evaluate(ks=>ks.map(k=>S.play.res[k]||0),frhofResources.rows.map(r=>r.k));
    for(const r of frhofResources.rows)assert.equal(await frhofRow(r).count(),1);
    const cultRow=frhofRow(frhofResources.rows[0]),cultButton=cultRow.locator('[data-ps-action="frhof-cult-inspire"]'),cultCheck=cultRow.locator('[data-cult-inspire-confirm]');
    const cultState=()=>page.evaluate(k=>({used:S.play.res[k]||0,insp:S.play.insp,turn:S.play.turn}),frhofResources.rows[0].k);
    assert.equal(await cultRow.locator('[data-ps-action="res"]').count(),0);
    const cultOriginal=await cultState();await cultButton.click();assert.deepEqual(await cultState(),cultOriginal,'unconfirmed external trigger cannot grant inspiration');
    await page.evaluate(()=>{S.play.insp=true;renderPlayStatusTab()});assert.equal(await cultButton.isDisabled(),true);
    await page.evaluate(()=>{S.play.insp=false;renderPlayStatusTab()});
    await cultCheck.check();await page.evaluate(()=>{window.__oldCultSave=saveCurrent;saveCurrent=()=>false});await cultButton.click();assert.deepEqual(await cultState(),cultOriginal);
    await page.evaluate(()=>{saveCurrent=window.__oldCultSave;delete window.__oldCultSave});await cultCheck.check();await cultButton.click();
    assert.deepEqual(await cultState(),{...cultOriginal,used:1,insp:true});assert.equal(await cultButton.isDisabled(),true);
    await page.locator('[data-ps-action="undo"]').click();assert.deepEqual(await cultState(),cultOriginal);await cultCheck.check();await cultButton.click();
    const fairyRow=frhofRow(frhofResources.rows[1]),purpleRow=frhofRow(frhofResources.rows[2]);
    await fairyRow.locator('[data-frhof-feat-confirm]').check();await fairyRow.locator('[data-ps-action="frhof-fairy-strike"]').click();
    await purpleRow.locator('[data-frhof-feat-confirm]').check();await purpleRow.locator('[data-ps-action="frhof-purple-encourage"]').click();
    assert.deepEqual(await frhofUsed(),[1,1,1]);
    await page.locator('[data-ps-action="undo"]').click();assert.deepEqual(await frhofUsed(),[1,1,0]);
    await purpleRow.locator('[data-frhof-feat-confirm]').check();await purpleRow.locator('[data-ps-action="frhof-purple-encourage"]').click();
    const frhofSave=await page.evaluate(()=>JSON.parse(JSON.stringify(serialize())));
    assert.equal(await page.evaluate(v=>{const r=deserialize(v);go(11);renderPlayStatusTab();return r.ok},frhofSave),true);
    assert.deepEqual(await frhofUsed(),[1,1,1]);
    await page.locator('#playStatusBody [data-ps-action="rest-short"]').click();await page.locator('#psRestDialog [data-rest-submit]').click();await page.locator('#psRestDialog [data-rest-close]').click();
    assert.deepEqual(await frhofUsed(),[0,1,1]);
    await page.locator('#playStatusBody [data-ps-action="rest-long"]').click();await page.locator('#psRestDialog [data-rest-close]').click();assert.deepEqual(await frhofUsed(),[0,0,0]);
    console.log('PASS FRHoF: native counters, consumption, Undo, save/load and short/long rest');

    assert.deepEqual(errors, [], 'page errors: ' + errors.join(' | '));
    console.log('OK feat-expansion browser: 圖鑑92含WoW擴充5/搜尋/起源·一般·恩惠·生活槽/模式/JSON/升級');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
