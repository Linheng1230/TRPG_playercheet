/* DND-MATERIAL: spell material / shop / backpack linkage (2024).
   One material stock lives on the character save (gear.materials); casting
   deducts only after an explicit confirmed cast, atomically, and a retried
   castId never deducts twice. Cancelled, failed or under-supplied casts
   mutate nothing. Non-consumed priced materials are checked, never removed.
   Compound materials that cannot be reduced to one price/flag (see
   scripts/build-5r-spell-data.js verifiedCompoundMaterials) require manual
   DM confirmation and are never auto-deducted. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SpellMaterial5R = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Source tuples carry no cost for these two; facts are the 2024 rules as
  // confirmed for this batch (Chromatic Orb diamond >= 50 gp, not consumed;
  // Gentle Repose 2 copper coins, consumed). Presentation text is mirrored
  // in scripts/build-5r-spell-data.js verifiedCompoundMaterials.
  const OVERRIDES = Object.freeze({
    "chromatic-orb": { label: "鑽石", costCp: 5000, consumed: false, detail: "一顆鑽石、價值至少 50 金幣（不消耗）" },
    "gentle-repose": { label: "銅幣", costCp: 2, consumed: true, coins: true, detail: "2 枚銅幣（會消耗）" }
  });
  const COMPOUND = new Set(["warding-bond", "leomunds-secret-chest", "legend-lore", "clone", "astral-projection"]);
  const FOCUS_IDS = ["g:材料包", "g:奧術法器", "g:德魯伊法器", "g:聖徽"];
  const LOG_CAP = 200;

  const coinText = cp => cp >= 100 && cp % 100 === 0 ? (cp / 100) + " gp" : cp >= 10 && cp % 10 === 0 ? (cp / 10) + " sp" : cp + " cp";
  const family = label => String(label || "").replace(/^(一顆|一瓶|一撮|燃燒的)/, "").trim();
  // Accept a SPELLS object {identifier,n,signature:{c},comp} or a raw tuple.
  function spellFacts(spell) {
    if (Array.isArray(spell)) return { id: spell[0], name: spell[3], comp: spell[11] || "", c: spell[14]?.c || [] };
    return { id: spell?.identifier || spell?.id || "", name: spell?.n || spell?.name || "", comp: spell?.comp || "", c: spell?.signature?.c || [] };
  }
  function labelFromComp(comp) {
    const m = String(comp || "").match(/材料（([^）]*)）/);
    if (!m) return null;
    const parts = m[1].split("、").filter(p => p && !p.startsWith("價值") && p !== "會消耗");
    return parts.join("、") || null;
  }
  function requirement(spell) {
    const { id, name, comp, c } = spellFacts(spell);
    if (!c[2]) return { kind: "none", spellId: id, name, consumed: false, detail: "無材料成分" };
    if (OVERRIDES[id]) {
      const o = OVERRIDES[id];
      return { kind: o.coins ? "coins" : "priced", spellId: id, name, label: o.label, key: "mat:" + family(o.label),
        costCp: o.costCp, consumed: o.consumed, detail: o.detail };
    }
    if (COMPOUND.has(id)) return { kind: "compound", spellId: id, name, consumed: false, manual: true,
      detail: (comp.match(/材料（([^）]*)）/) || [])[1] || comp };
    const costGp = c[3];
    if (costGp == null) return { kind: "focus", spellId: id, name, consumed: false,
      detail: "無標價材料：以材料包或施法法器替代" };
    const label = labelFromComp(comp);
    const costCp = Math.round(costGp * 100);
    return { kind: "priced", spellId: id, name, label,
      key: label ? "mat:" + family(label) : "spell:" + id,
      costCp, consumed: !!c[4],
      detail: (label ? label + "、" : "") + "價值至少 " + coinText(costCp) + (c[4] ? "（會消耗）" : "（不消耗）") };
  }

  function normalize(gear) {
    if (!gear || typeof gear !== "object") return gear;
    const stock = {};
    if (gear.materials && typeof gear.materials === "object" && !Array.isArray(gear.materials)) {
      for (const [k, v] of Object.entries(gear.materials)) {
        if (typeof k !== "string" || k.length > 120 || !v || typeof v !== "object" || Array.isArray(v)) continue;
        const tiers = {};
        for (const [valueCp, qty] of Object.entries(v)) {
          const value = Number(valueCp), n = Number(qty);
          if (Number.isSafeInteger(value) && value > 0 && value <= 999999999 &&
              Number.isSafeInteger(n) && n > 0 && n <= 9999) tiers[value] = n;
        }
        if (Object.keys(tiers).length) stock[k] = tiers;
      }
    }
    gear.materials = stock;
    gear.materialLog = (Array.isArray(gear.materialLog) ? gear.materialLog : [])
      .filter(x => x && typeof x.castId === "string" && x.castId && typeof x.spellId === "string")
      .slice(-LOG_CAP);
    return gear;
  }
  const stockOf = gear => (gear && typeof gear.materials === "object" && gear.materials) || {};
  function addMaterial(gear, key, valueCp, qty = 1) {
    if (!gear || typeof key !== "string" || !Number.isSafeInteger(valueCp) || valueCp <= 0 ||
        !Number.isSafeInteger(qty) || qty <= 0) return false;
    normalize(gear);
    const tiers = gear.materials[key] || (gear.materials[key] = {});
    tiers[valueCp] = Math.min(9999, (tiers[valueCp] || 0) + qty);
    return true;
  }
  function removeMaterial(gear, key, valueCp, qty = 1) {
    const tiers = stockOf(gear)[key];
    if (!tiers || !(tiers[valueCp] >= qty)) return false;
    tiers[valueCp] -= qty;
    if (!tiers[valueCp]) delete tiers[valueCp];
    if (!Object.keys(tiers).length) delete gear.materials[key];
    return true;
  }
  // Smallest held tier that satisfies the requirement (exact value first).
  function findStock(gear, req) {
    const tiers = stockOf(gear)[req.key] || {};
    const values = Object.keys(tiers).map(Number).filter(v => v >= req.costCp && tiers[v] > 0).sort((a, b) => a - b);
    return values.length ? { valueCp: values[0], qty: tiers[values[0]] } : null;
  }
  const moneyCp = gear => { const g = gear?.gold || {}; return (g.pp || 0) * 1000 + (g.gp || 0) * 100 + (g.sp || 0) * 10 + (g.cp || 0); };
  function setMoneyCp(gear, cp) {
    cp = Math.max(0, Math.floor(cp));
    gear.gold = { pp: 0, gp: Math.floor(cp / 100), sp: Math.floor(cp % 100 / 10), cp: cp % 10 };
  }
  function hasFocus(state) {
    const gear = state?.gear || {};
    if (FOCUS_IDS.some(id => (gear.purchases?.[id] || 0) > 0)) return true;
    return /材料包|奧術法器|德魯伊法器|聖徽|施法法器/.test(String(gear.items || ""));
  }
  const reqLabel = req => req.label || (req.name + "材料");

  function check(state, spell) {
    const req = requirement(spell), gear = state?.gear || {};
    if (req.kind === "none") return { req, ok: true, missing: [], heldText: "不需材料" };
    if (req.kind === "compound") return { req, ok: false, manual: true, missing: [],
      heldText: "複合材料，請由 DM 確認持有後手動處理，不自動扣除" };
    if (req.kind === "focus") {
      const ok = hasFocus(state);
      return { req, ok, heldText: ok ? "已持有材料包／法器" : "未持有材料包或施法法器",
        missing: ok ? [] : [{ label: "材料包或施法法器", needText: "1 件", haveText: "0 件" }] };
    }
    if (req.kind === "coins") {
      const have = moneyCp(gear), ok = have >= req.costCp;
      return { req, ok, heldText: "持有金錢 " + coinText(have),
        missing: ok ? [] : [{ label: req.label, needText: coinText(req.costCp), haveText: coinText(have) }] };
    }
    const held = findStock(gear, req);
    // Holy water / ink bought as ordinary gear also count as material stock.
    const gearHeld = !held && req.key === "mat:聖水" && (gear.purchases?.["g:聖水"] || 0) > 0 && req.costCp <= 2500
      ? { valueCp: 2500, qty: gear.purchases["g:聖水"], fromGear: "g:聖水" }
      : !held && req.key === "mat:墨水" && (gear.purchases?.["mkt:墨水"] || 0) > 0 && req.costCp <= 1000
      ? { valueCp: 1000, qty: gear.purchases["mkt:墨水"], fromGear: "mkt:墨水" } : null;
    const found = held || gearHeld;
    return { req, ok: !!found, held: found,
      heldText: found ? "持有 " + reqLabel(req) + "（" + coinText(found.valueCp) + "）×" + found.qty : "背包沒有符合的材料",
      missing: found ? [] : [{ label: reqLabel(req), needText: "價值至少 " + coinText(req.costCp) + " ×1", haveText: "0" }] };
  }
  const missingText = result => result.missing.map(m => "缺「" + m.label + "」：需要 " + m.needText + "，目前 " + m.haveText).join("；");

  /* Atomic confirmed cast. opts: {castId, confirmed, failBeforeCommit}.
     Only a confirmed, fully supplied cast mutates state, exactly once per
     castId. The deduction and its log entry commit together or not at all. */
  function cast(state, spell, opts = {}) {
    const { castId, confirmed } = opts;
    if (!state?.gear) return { ok: false, message: "找不到角色背包" };
    if (typeof castId !== "string" || !castId) return { ok: false, message: "缺少施法識別，未扣除任何材料" };
    const prior = (Array.isArray(state.gear.materialLog) ? state.gear.materialLog : [])
      .find(x => x && x.castId === castId);
    if (prior) return { ok: true, duplicate: true, deducted: prior.deducted || null,
      message: "本次施法已記錄，未重複扣除" };
    if (confirmed !== true) return { ok: false, cancelled: true, message: "已取消施法，未扣除任何材料" };
    const result = check(state, spell), req = result.req;
    if (req.kind === "compound" && opts.manualConfirmed !== true)
      return { ok: false, manual: true, req, message: "複合材料須由 DM 確認持有（" + req.detail + "），未自動扣除" };
    if (!result.ok && req.kind !== "compound")
      return { ok: false, req, missing: result.missing, message: "材料不足，未施法也未扣除。" + missingText(result) };
    const draft = JSON.parse(JSON.stringify(state.gear));
    normalize(draft);
    let deducted = null;
    try {
      if (req.kind === "coins" && req.consumed) {
        if (moneyCp(draft) < req.costCp) throw Error("金錢不足");
        setMoneyCp(draft, moneyCp(draft) - req.costCp);
        deducted = { kind: "coins", label: req.label, cp: req.costCp };
      } else if (req.kind === "priced" && req.consumed) {
        const held = check({ gear: draft }, spell).held;
        if (!held) throw Error("材料不足");
        if (held.fromGear) {
          draft.purchases[held.fromGear]--;
          if (!draft.purchases[held.fromGear]) delete draft.purchases[held.fromGear];
        } else if (!removeMaterial(draft, req.key, held.valueCp)) throw Error("材料不足");
        deducted = { kind: "material", label: reqLabel(req), key: req.key, valueCp: held.valueCp };
      }
      draft.materialLog = [...draft.materialLog,
        { castId, spellId: req.spellId, name: req.name, at: new Date().toISOString(), deducted }].slice(-LOG_CAP);
      if (typeof opts.failBeforeCommit === "function") opts.failBeforeCommit();
    } catch (e) {
      return { ok: false, req, message: "施法未完成，未扣除任何材料（" + (e.message || e) + "）" };
    }
    state.gear = draft;
    return { ok: true, req, deducted,
      message: deducted ? "已施放「" + req.name + "」，扣除 " + deducted.label +
          (deducted.kind === "coins" ? " " + coinText(deducted.cp) : "（" + coinText(deducted.valueCp) + "）×1")
        : "已施放「" + req.name + "」，材料不消耗，未扣除" };
  }

  /* Shop catalog derived from priced requirements; unnamed materials stay
     spell-specific instead of inventing a name. Coins and compound
     materials are not sold as stock. */
  function catalog(spells) {
    const byId = new Map();
    for (const spell of spells || []) {
      const req = requirement(spell);
      if (req.kind !== "priced") continue;
      const id = "mat:" + req.key + "|" + req.costCp;
      const row = byId.get(id) || { id, n: "施法材料：" + reqLabel(req) + "（至少 " + coinText(req.costCp) + "）",
        cat: "施法材料", cp: req.costCp, materialKey: req.key, valueCp: req.costCp,
        marketKind: "material", spells: [], consumedAny: false };
      row.spells.push(req.name);
      row.consumedAny ||= req.consumed;
      byId.set(id, row);
    }
    return [...byId.values()].map(row => ({ ...row,
      note: "供 " + row.spells.join("、") + " 使用" + (row.consumedAny ? " · 施放時會消耗" : " · 不消耗，只需持有") }))
      .sort((a, b) => a.cp - b.cp || a.n.localeCompare(b.n, "zh-Hant"));
  }
  function readiness(state, spells) {
    return (spells || []).map(spell => ({ spell, ...check(state, spell) }))
      .filter(r => r.req.kind !== "none");
  }
  function stockRows(gear, spells) {
    const names = new Map((spells || []).map(sp => { const f = spellFacts(sp); return [f.id, f.name]; }));
    return Object.entries(stockOf(gear)).flatMap(([key, tiers]) =>
      Object.entries(tiers).map(([valueCp, qty]) => ({
        key, valueCp: Number(valueCp), qty,
        label: key.startsWith("mat:") ? key.slice(4) : (names.get(key.slice(6)) || key.slice(6)) + "材料"
      }))).sort((a, b) => a.label.localeCompare(b.label, "zh-Hant") || a.valueCp - b.valueCp);
  }
  /* Shop/backpack cross-check: what prepared spells need, what is missing,
     and a one-click buy for purchasable gaps (existing data-buy handler). */
  function shopHTML(state, spells, catalogRows) {
    const rows = readiness(state, spells), stock = stockRows(state?.gear, spells);
    if (!rows.length && !stock.length) return "";
    const buyFor = r => (catalogRows || []).find(x => x.materialKey === r.req.key && x.valueCp >= r.req.costCp);
    const line = r => {
      const buy = !r.ok && r.req.kind === "priced" ? buyFor(r) : null;
      const status = r.manual ? "DM 確認" : r.ok ? "材料齊備" : "缺料";
      return '<div class="shop-trading-row"><span><b>' + esc(r.req.name) + "</b> · " + esc(r.req.detail) +
        " · " + status + (r.ok || r.manual ? "（" + esc(r.heldText) + "）" : "：" + esc(missingText(r))) + "</span>" +
        (buy ? '<button type="button" data-buy="' + esc(buy.id) + '">購買 ' + esc(buy.n) + "（" + coinText(buy.cp) + "）</button>" : "") + "</div>";
    };
    return '<section class="shop-trading" data-spell-materials><h3>施法材料對照</h3>' +
      "<p>依目前已準備／已知的法術檢查背包材料。消耗型施放成功後才扣除；未消耗型只檢查持有。複合材料請由 DM 確認，不自動扣除。</p>" +
      (stock.length ? "<p>背包材料：" + stock.map(s => esc(s.label) + "（" + coinText(s.valueCp) + "）×" + s.qty).join("、") + "</p>" : "<p>背包尚無施法材料庫存。</p>") +
      (rows.length ? '<div class="shop-trading-list">' + rows.map(line).join("") + "</div>" : "") + "</section>";
  }
  /* Action-deck line + cast button for one spell row. */
  function deckHTML(result, spellId) {
    if (!result || result.req.kind === "none") return "";
    const r = result;
    const status = r.manual ? "複合材料：DM 確認持有，不自動扣除"
      : r.ok ? "材料齊備（" + r.heldText + "）" : "缺料：" + missingText(r);
    return '<div class="ps-ad-usage" data-spell-material><p>施法材料：' + esc(r.req.detail) + " · " + esc(status) + "</p>" +
      '<button type="button" data-material-cast="' + esc(spellId) + '">確認施放並處理材料</button>' +
      "<p>確認施放成功後才扣除消耗型材料；取消或材料不足不扣。法術位仍在原有計數器記錄。</p></div>";
  }
  return Object.freeze({ OVERRIDES, COMPOUND, requirement, check, cast, catalog, readiness,
    addMaterial, removeMaterial, findStock, stockRows, normalize, shopHTML, deckHTML, missingText, coinText });
});
