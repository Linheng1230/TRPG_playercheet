/* 擴充專長資料（2024）：費倫《Heroes of Faerûn》34 項 + Doki v9.1 第三方 26 項 + 《奧術覺醒》Arcana Unleashed 16 項（起源 1：魔寵之友；通用 15）。
   AU 功效為本站自撰精簡摘要，2026-12-23 依參考站四級通用專長頁（AU 區）逐項核對，魔寵之友另以公開來源（dnd2024.wikidot）交叉確認；AU 全數分類戰鬥、保留 ASI、官方模式可選。
   WoW 魔獸世界 5 項為一般擴充專長（source=wow，註明來源），可由來源篩選單獨檢視並正常選用；無私人授權模式。
   功效為本站自撰精簡摘要（非逐字翻譯）；2026-12-20 已以公開來源逐項核對數字；原 3 項待核已於 2026-12-21 以公開來源（dnd2024.wikidot 對應頁，Pocket DM／Dungeon Mister 交叉一致）補齊解除。
   guard AST 節點：all/any/ability/level_at_least/trait/feature/proficiency；前置專長、體型、速度等無法表達者以 trait 標記並註明。
   lifeSlotAllowed 僅 Doki 生活 4 項為 true（房規生活槽、零 ASI）；費倫生活用途 4 項走官方槽並保留官方 ASI。
   費倫官方與房規皆可選；Doki 僅房規模式。原 #230 名單已對齊；李歐蒙小屋與四項施法／選擇接線尚 hold；魚類突變與優雅身姿已對照原採用裁決，保留手動條件及固定技能熟練。
   本檔由 index.html 載入，執行期併入起源/一般/恩惠選項池（assets/feat-expansion-2024.js）。 */
window.ZIZI_EXPANSION_FEATS_2024=Object.freeze(
[
 {
  "id": "frhof-2025/cult-of-the-dragon-initiate",
  "n": "拜龍教入門者",
  "en": "Cult of the Dragon Initiate",
  "source": "frhof-2025",
  "category": "origin",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 1,
  "p": "無（起源專長）",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 1
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "習得龍語；若取得專長前已掌握龍語，改選玩家手冊或費倫語言表的一門語言。以魔法動作令 30 呎內可見生物作感知豁免（DC＝8＋熟練加值＋感知調整值），失敗則恐慌至你的下一回合結束，成功或效果結束後 24 小時內免疫。你使生物恐慌且你是其恐慌來源時，若無英雄激勵可獲得之，每短休或長休一次。",
  "grants": [
   {
    "kind": "language",
    "value": "draconic",
    "duplicateChoice": "phb-fr-language"
   }
  ],
  "resources": [
   {
    "id": "heroic-inspiration-on-frighten",
    "name": "恐慌換取英雄激勵",
    "uses": "1",
    "recharge": "short-or-long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/emerald-enclave-fledgling",
  "n": "翠綠閒庭雛鳥",
  "en": "Emerald Enclave Fledgling",
  "source": "frhof-2025",
  "category": "origin",
  "purpose": "life",
  "lifeSlotAllowed": false,
  "minLevel": 1,
  "p": "無（起源專長）",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 1
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "originChoice": "casting",
  "d": "固定準備動物交談；取得時選智力、感知或魅力為此法術施法屬性。可用現有法術位施展；儀式施法持續8小時（一般施法依原法術）。協助動作時可與 5 呎內自願盟友交換位置，不引發藉機攻擊，盟友失能時不可。",
  "grants": [
   {
    "kind": "spell",
    "spell": "speak-with-animals",
    "alwaysPrepared": true,
    "abilityChoice": ["int", "wis", "cha"],
    "note": "儀式施法持續8小時；一般施法依原法術"
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/harper-agent",
  "n": "豎琴手特務",
  "en": "Harper Agent",
  "source": "frhof-2025",
  "category": "origin",
  "purpose": "life",
  "lifeSlotAllowed": false,
  "minLevel": 1,
  "p": "無（起源專長）",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 1
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "習得盜賊黑話與一項自選樂器熟練。協助盟友攻擊時，被干擾的敵人可在你 30 呎內（須能看見或聽見你），不需貼近。",
  "grants": [
   {
    "kind": "language",
    "value": "thieves-cant"
   },
   {
    "kind": "choice",
    "of": "tool",
    "options": "musical-instrument",
    "count": 1
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/lords-alliance-agent",
  "n": "領主聯盟特務",
  "en": "Lords' Alliance Agent",
  "source": "frhof-2025",
  "category": "origin",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 1,
  "p": "無（起源專長）",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 1
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "你造成重擊時每回合一次，可令 30 呎內能看見或聽見你且無英雄激勵的一名盟友獲得英雄激勵。你看見的敵人傷害你 5 呎內盟友後，你在下一回合結束前對該敵人的下一次攻擊檢定具優勢。",
  "grants": [],
  "resources": [
   {
    "id": "heroic-inspiration-on-crit",
    "name": "重擊給予英雄激勵",
    "uses": "每回合1次",
    "recharge": "turn"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/purple-dragon-rook",
  "n": "紫龍新兵",
  "en": "Purple Dragon Rook",
  "source": "frhof-2025",
  "category": "origin",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 1,
  "p": "無（起源專長）",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 1
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "自洞悉、表演、說服擇一獲得熟練。擲先攻且未失能時，令 30 呎內可見、至多等同熟練加值數量的生物獲得英雄激勵，每長休一次。",
  "grants": [
   {
    "kind": "choice",
    "of": "skill",
    "options": [
     "insight",
     "performance",
     "persuasion"
    ],
    "count": 1
   }
  ],
  "resources": [
   {
    "id": "rallying-cry",
    "name": "先攻鼓舞",
    "uses": "1",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/spellfire-spark",
  "n": "咒火火花",
  "en": "Spellfire Spark",
  "source": "frhof-2025",
  "category": "origin",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 1,
  "p": "無（起源專長）",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 1
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "每回合一次，未失能時你受法術或魔法效應傷害可減少 1d4。習得聖火術戲法（施法屬性自智力／感知／魅力擇一），且每長休可將其以附贈動作施展熟練加值次數。",
  "grants": [
   {
    "kind": "spell",
    "spell": "sacred-flame",
    "cantrip": true,
    "abilityChoice": [
     "int",
     "wis",
     "cha"
    ],
    "bonusActionCasts": "proficiency-bonus"
   }
  ],
  "resources": [
   {
    "id": "bonus-action-sacred-flame",
    "name": "附贈動作聖火術",
    "uses": "proficiency-bonus",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/tyro-of-the-gauntlet",
  "n": "鐵腕教團新手",
  "en": "Tyro of the Gauntlet",
  "source": "frhof-2025",
  "category": "origin",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 1,
  "p": "無（起源專長）",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 1
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "可用反應阻止 5 呎內盟友被推拉位移（盟友失能時不可）。你使用預備動作後、下一回合開始前，下一次對你的攻擊檢定具劣勢。",
  "grants": [],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/zhentarim-ruffian",
  "n": "散塔林打手",
  "en": "Zhentarim Ruffian",
  "source": "frhof-2025",
  "category": "origin",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 1,
  "p": "無（起源專長）",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 1
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "你的藉機攻擊傷害骰擲兩次取任一。擲先攻時可消耗英雄激勵，令你與盟友的先攻檢定具優勢。",
  "grants": [],
  "resources": [
   {
    "id": "heroic-inspiration-initiative",
    "name": "消耗英雄激勵換先攻優勢",
    "uses": "消耗英雄啟示",
    "recharge": "heroic-inspiration"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/cold-caster",
  "n": "寒霜施法者",
  "en": "Cold Caster",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "智力／感知／魅力 +1。習得冷凍射線戲法（已有則改學另一法師戲法），施法屬性同所提升屬性。每回合一次，攻擊命中並造成寒冷傷害時，目標在你的下一回合結束前的下一次豁免檢定減 1d4。",
  "grants": [
   {
    "kind": "spell",
    "spell": "ray-of-frost",
    "cantrip": true
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/dragonscarred",
  "n": "龍痕者",
  "en": "Dragonscarred",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；拜龍教入門者專長",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "trait",
     "trait": "feat:frhof-2025/cult-of-the-dragon-initiate",
     "note": "前置專長以 trait 標記，待 eligibility 模組支援 feat 節點後改寫"
    }
   ]
  },
  "ab": [
   "con",
   "cha"
  ],
  "asiBonus": 1,
  "d": "體質或魅力 +1。自酸、寒冷、火焰、閃電、毒素擇一獲得抗性。你的回合以攻擊或魔法動作造成傷害後，可用附贈動作使用拜龍教入門者的恐慌效應。",
  "grants": [
   {
    "kind": "choice",
    "of": "resistance",
    "options": ["acid","cold","fire","lightning","poison"],
    "count": 1
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/enclave-magic",
  "n": "結社魔法",
  "en": "Enclave Magic",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "life",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；翠綠閒庭雛鳥專長",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "trait",
     "trait": "feat:frhof-2025/emerald-enclave-fledgling",
     "note": "前置專長以 trait 標記，待 eligibility 模組支援 feat 節點後改寫"
    }
   ]
  },
  "ab": [
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "智力／感知／魅力 +1。影響野獸的檢定具優勢。野獸感官恆常備妥：每長休一次免法術位施展且不需專注，亦可用法術位施展（需專注如常），施法屬性同所提升屬性。",
  "grants": [
   {
    "kind": "spell",
    "spell": "beast-sense",
    "note": "每長休1次免法術位且免專注；法術位施展需專注"
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/fairy-trickster",
  "n": "妖精騙徒",
  "en": "Fairy Trickster",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [
   "dex",
   "cha"
  ],
  "asiBonus": 1,
  "d": "敏捷或魅力 +1。你撤離時移動忽略困難地形。攻擊命中時可迫使目標作感知豁免（DC＝8＋熟練加值＋所提升屬性調整值），失敗則豁免檢定具劣勢至你的下一回合結束；每長休可用熟練加值次。",
  "grants": [],
  "resources": [
   {
    "id": "flustering-strike",
    "name": "命中令豁免劣勢",
    "uses": "proficiency-bonus",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/genie-magic",
  "n": "巨靈魔法",
  "en": "Genie Magic",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "智力／感知／魅力 +1。每長休一次，以魔法動作不耗法術位施展任一施法時間 1 動作的 1 環術士法術（施展當下選擇）；11 級起視同 2 環、17 級起視同 3 環法術位。",
  "grants": [
   {
    "kind": "spell",
    "spell": "any-1st-level-sorcerer",
    "freeCasts": 1,
    "upcast": "11級2環、17級3環"
   }
  ],
  "resources": [
   {
    "id": "wish-magic",
    "name": "巨靈願望魔法",
    "uses": "1",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/harper-teamwork",
  "n": "豎琴手協作",
  "en": "Harper Teamwork",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；豎琴手特務專長",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "trait",
     "trait": "feat:frhof-2025/harper-agent",
     "note": "前置專長以 trait 標記，待 eligibility 模組支援 feat 節點後改寫"
    }
   ]
  },
  "ab": [
   "dex",
   "cha"
  ],
  "asiBonus": 1,
  "d": "敏捷或魅力 +1。受你協助的盟友攻擊的敵人，在你的下一回合開始前的第一次豁免檢定具劣勢。你以豁免解除自身恐慌或麻痺時，可令 30 呎內可見且具相同狀態的一名盟友該狀態立即結束。",
  "grants": [],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/lordly-resolve",
  "n": "領主決意",
  "en": "Lordly Resolve",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；領主聯盟特務專長",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "trait",
     "trait": "feat:frhof-2025/lords-alliance-agent",
     "note": "前置專長以 trait 標記，待 eligibility 模組支援 feat 節點後改寫"
    }
   ]
  },
  "ab": [
   "str",
   "cha"
  ],
  "asiBonus": 1,
  "d": "力量或魅力 +1。每長休一次，以附贈動作選 60 呎內能看見你的至多 3 名生物，持續 1 分鐘或至你失能：目標可用反應自倒地起身，且不能被附身、不能獲得魅惑或恐慌；已受該狀態影響者對新豁免具優勢（不直接解除）。",
  "grants": [],
  "resources": [
   {
    "id": "standard-bearer",
    "name": "舉旗",
    "uses": "1",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/mythal-touched",
  "n": "秘鎖觸碰者",
  "en": "Mythal Touched",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "智力／感知／魅力 +1（上限 20）。法術攻擊命中你或你對法術豁免失敗時，可用反應擲 1d20 觸發隨機秘鎖效應，每長休可用熟練加值次；效應需豁免時 DC＝8＋熟練加值＋所提升屬性調整值。效應表摘要：1–2 你與 15 呎內生物敏捷豁免，失敗受觸發法術環階×1d8 力場傷害（成功減半）；3–7 與施法者心靈連結 1 小時；8–10 以你為中心反轉重力 1 分鐘；11–13 你與施法者體質豁免，失敗震懾至其下回合結束；14–17 AC +2 持續 1 分鐘（可能使觸發的法術攻擊落空）；18–19 施法者 10 呎內未被穿戴攜帶的可燃非魔法物品起火受 1d4 火焰傷害；20 觸發法術消散無效，施展所用動作浪費、法術位不消耗。",
  "grants": [],
  "resources": [
   {
    "id": "mythal-ward",
    "name": "秘鎖守護（反應擲效應表）",
    "uses": "proficiency-bonus",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/orders-resilience",
  "n": "騎士團堅韌",
  "en": "Order's Resilience",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；鐵腕教團新手專長",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "trait",
     "trait": "feat:frhof-2025/tyro-of-the-gauntlet",
     "note": "前置專長以 trait 標記，待 eligibility 模組支援 feat 節點後改寫"
    }
   ]
  },
  "ab": [
   "str",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "力量／感知／魅力 +1。自倒地起身僅需 5 呎移動。你與 5 呎內一名未失能盟友相鄰時，雙方力量豁免檢定具優勢。",
  "grants": [],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/purple-dragon-commandant",
  "n": "紫龍指揮官",
  "en": "Purple Dragon Commandant",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；紫龍新兵專長或軍用武器熟練",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "any",
     "children": [
      {
       "type": "trait",
       "trait": "feat:frhof-2025/purple-dragon-rook",
       "note": "前置專長以 trait 標記，待 eligibility 模組支援 feat 節點後改寫"
      },
      {
       "type": "proficiency",
       "proficiency": "martial-weapons"
      }
     ]
    }
   ]
  },
  "ab": [
   "str",
   "dex"
  ],
  "asiBonus": 1,
  "d": "力量或敏捷 +1。以附贈動作令 30 呎內可見的一名盟友（不能選自己）獲得 2d6＋所提升屬性調整值點臨時生命值，每長休可用熟練加值次。你重傷（生命值半數以下）時攻擊檢定具優勢。",
  "grants": [
   {
    "kind": "hp",
    "temporary": "2d6+所提升屬性調整值",
    "target": "ally"
   }
  ],
  "resources": [
   {
    "id": "encourage-ally",
    "name": "鼓舞盟友臨時生命",
    "uses": "proficiency-bonus",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/spellfire-adept",
  "n": "咒火熟手",
  "en": "Spellfire Adept",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；咒火火花專長；施法或契約魔法特性",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "trait",
     "trait": "feat:frhof-2025/spellfire-spark",
     "note": "前置專長以 trait 標記，待 eligibility 模組支援 feat 節點後改寫"
    },
    {
     "type": "any",
     "children": [
      {
       "type": "feature",
       "feature": "spellcasting"
      },
      {
       "type": "feature",
       "feature": "pact-magic"
      }
     ]
    }
   ]
  },
  "ab": [
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "智力／感知／魅力 +1。每回合一次，法術造成光耀傷害時可消耗至多 2 枚生命骰，將其擲骰總和加到該法術一次傷害擲骰。你的光耀傷害忽略抗性，但不忽略免疫。",
  "grants": [],
  "resources": [
   {
    "id": "fueled-spellfire",
    "name": "消耗生命骰強化光耀",
    "uses": "每次消耗至多2枚生命骰",
    "recharge": "hit-dice"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/street-justice",
  "n": "街頭正義",
  "en": "Street Justice",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [
   "str",
   "dex"
  ],
  "asiBonus": 1,
  "d": "力量或敏捷 +1。盟友攻擊被你擒抱的生物具優勢。你以鎖鏈、手銬或繩索綑綁目標時，掙脫或掙斷 DC 加你的熟練加值。敵對態度不使你影響該生物的魅力（威嚇）檢定具劣勢。",
  "grants": [],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/zhentarim-tactics",
  "n": "散塔林戰術",
  "en": "Zhentarim Tactics",
  "source": "frhof-2025",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；散塔林打手專長",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "trait",
     "trait": "feat:frhof-2025/zhentarim-ruffian",
     "note": "前置專長以 trait 標記，待 eligibility 模組支援 feat 節點後改寫"
    }
   ]
  },
  "ab": [
   "dex",
   "cha"
  ],
  "asiBonus": 1,
  "d": "敏捷或魅力 +1。5 呎內生物以近戰攻擊命中你後，你可立即對其作藉機攻擊。每次長休後選一項已熟練技能獲得專精，持續至下次長休，可更換。",
  "grants": [
   {
    "kind": "choice",
    "of": "skill",
    "expertise": true,
    "changeable": true,
    "note": "長休後可更換"
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-bloodshed",
  "n": "殺戮恩惠",
  "en": "Boon of Bloodshed",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "str",
   "dex",
   "con",
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "任一屬性 +1（上限 30）。你看見的敵人生命值降至 0 時，你在下一回合結束前的下一次攻擊檢定具優勢。你重傷時，每回合一次攻擊可額外造成等於熟練加值的傷害，類型同該次攻擊。",
  "grants": [],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-bountiful-health",
  "n": "豐沛健康恩惠",
  "en": "Boon of Bountiful Health",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "str",
   "dex",
   "con",
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "任一屬性 +1。你獲得臨時生命值時額外多得 5 點。你以生命骰回復生命值時，生命骰取最大值（不擲骰）。",
  "grants": [
   {
    "kind": "hp",
    "temporaryBonus": 5,
    "hitDice": "max"
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-communication",
  "n": "溝通恩惠",
  "en": "Boon of Communication",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "life",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "智力／感知／魅力 +1。你能理解所聞語言、所見手語與文字的字面意義，並具 120 呎心靈感應。你影響敵對生物的檢定不因敵對而具劣勢。",
  "grants": [
   {
    "kind": "language",
    "value": "understand-all"
   },
   {
    "kind": "choice",
    "of": "telepathy",
    "note": "120 呎"
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-desperate-resilience",
  "n": "絕境堅韌恩惠",
  "en": "Boon of Desperate Resilience",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "str",
   "con"
  ],
  "asiBonus": 1,
  "d": "力量或體質 +1。你重傷（生命值半數以下）時，除力場外所有傷害類型皆具抗性。",
  "grants": [
   {
    "kind": "resistance",
    "value": "all-except-force",
    "condition": "bloodied"
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-exquisite-radiance",
  "n": "絕美光輝恩惠",
  "en": "Boon of Exquisite Radiance",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "str",
   "dex",
   "con",
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "任一屬性 +1。每長休一次，你造成光耀傷害的一次傷害擲骰每顆取最大值。被你降至 0 生命值的生物不能成為不死生物。",
  "grants": [],
  "resources": [
   {
    "id": "radiant-max",
    "name": "光耀傷害取最大值",
    "uses": "1",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-fluid-forms",
  "n": "流形恩惠",
  "en": "Boon of Fluid Forms",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "智力／感知／魅力 +1。每長休一次，以魔法動作變形為挑戰等級 10 以下的野獸、人形或怪獸，持續 1 小時，獲得等於該形態生命值加 20 的臨時生命值；臨時生命值耗盡或再用魔法動作可提前結束。",
  "grants": [
   {
    "kind": "choice",
    "of": "polymorph",
    "maxCR": 10,
    "types": [
     "beast",
     "humanoid",
     "monstrosity"
    ],
    "note": "魔法動作，持續1小時，每長休1次"
   }
  ],
  "resources": [
   {
    "id": "fluid-forms",
    "name": "變形",
    "uses": "1",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-fortunes-favor",
  "n": "命運眷顧恩惠",
  "en": "Boon of Fortune's Favor",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "str",
   "dex",
   "con",
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "任一屬性 +1。你豁免檢定失敗時可重擲，必須採用新結果；使用後至你的下一回合開始才能再用。",
  "grants": [],
  "resources": [
   {
    "id": "reroll-save",
    "name": "重擲豁免",
    "uses": "1/round",
    "recharge": "round"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-poison-mastery",
  "n": "毒素精通恩惠",
  "en": "Boon of Poison Mastery",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "str",
   "dex",
   "con",
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "任一屬性 +1。你免疫毒素傷害與中毒狀態。每回合一次，你造成毒素傷害時，該次毒素傷害骰每顆取最大值（其他傷害類型不取）。",
  "grants": [
   {
    "kind": "immunity",
    "value": [
     "poison-damage",
     "poisoned"
    ]
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-revelry",
  "n": "狂歡恩惠",
  "en": "Boon of Revelry",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "智力／感知／魅力 +1。奧圖迷舞恆常備妥，每長休一次免法術位施展，亦可用法術位施展；施展時不需法術成分，受傷不中斷其專注。被其魅惑的生物不能施展含言語成分的法術。",
  "grants": [
   {
    "kind": "spell",
    "spell": "ottos-irresistible-dance",
    "freeCasts": 1,
    "note": "免成分；受傷不中斷專注"
   }
  ],
  "resources": [
   {
    "id": "revelry-dance",
    "name": "免費施展迷舞",
    "uses": "1",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-terror",
  "n": "恐懼恩惠",
  "en": "Boon of Terror",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "cha"
  ],
  "asiBonus": 1,
  "d": "魅力 +1。你免疫恐慌，獲得威嚇熟練與專精。已恐慌的生物在你 60 呎內開始其回合且你能看見時，可用反應迫其作感知豁免（DC＝8＋熟練加值＋魅力調整值），失敗則該回合以最快方式遠離你；每短休或長休一次。",
  "grants": [
   {
    "kind": "immunity",
    "value": [
     "frightened"
    ]
   },
   {
    "kind": "skill",
    "skill": "intimidation",
    "expertise": true
   }
  ],
  "resources": [
   {
    "id": "flee-fools",
    "name": "反應驅散恐慌者",
    "uses": "1",
    "recharge": "short-or-long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-the-bright-sun",
  "n": "熾日恩惠",
  "en": "Boon of the Bright Sun",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "con",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "體質／感知／魅力 +1。以附贈動作展開 30 呎明亮光照靈光，無次數與時長上限，至你解除、死亡或失能；與法術黑暗重疊時驅散該法術。你的每回合開始時，你與靈光內可見盟友各獲得 10 點臨時生命值。",
  "grants": [
   {
    "kind": "hp",
    "temporary": 10,
    "emanationFeet": 30,
    "note": "附贈動作啟動"
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-the-furious-storm",
  "n": "狂嵐恩惠",
  "en": "Boon of the Furious Storm",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上；施法或契約魔法特性",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    },
    {
     "type": "any",
     "children": [
      {
       "type": "feature",
       "feature": "spellcasting"
      },
      {
       "type": "feature",
       "feature": "pact-magic"
      }
     ]
    }
   ]
  },
  "ab": [
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "智力／感知／魅力 +1。你具閃電與雷鳴抗性，重傷時該抗性變為免疫。生物對你造成閃電／雷鳴傷害的法術豁免具劣勢。",
  "grants": [
   {
    "kind": "resistance",
    "value": "lightning-and-thunder",
    "condition": "bloodied→immunity"
   }
  ],
  "resources": [],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/boon-of-the-soul-drinker",
  "n": "飲魂者恩惠",
  "en": "Boon of the Soul Drinker",
  "source": "frhof-2025",
  "category": "boon",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 19,
  "p": "19級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 19
    }
   ]
  },
  "ab": [
   "str",
   "dex",
   "con",
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "任一屬性 +1。你具寒冷與黯蝕抗性。120 呎內敵人生命值降至 0 時，可用反應回復 50 點生命值，每短休或長休一次。",
  "grants": [
   {
    "kind": "resistance",
    "value": [
     "cold",
     "necrotic"
    ]
   },
   {
    "kind": "hp",
    "heal": 50
   }
  ],
  "resources": [
   {
    "id": "siphon-life",
    "name": "汲取生命",
    "uses": "1",
    "recharge": "short-or-long-rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "third-party/doki-v9.1/natural-climber",
  "n": "天生攀爬者",
  "en": "Natural Climber",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "life",
  "lifeSlotAllowed": true,
  "minLevel": 4,
  "p": "4級以上；力量10以上；具攀爬速度",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "ability",
     "ability": "str",
     "min": 10
    },
    {
     "type": "trait",
     "trait": "climbing-speed",
     "note": "攀爬速度以 trait 標記"
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "你可攀爬天花板而不需額外檢定；攀附表面或倒吊時可舒適休息乃至入睡。",
  "grants": [
   {
    "kind": "speed",
    "climb": "ceiling-without-check"
   }
  ],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/fisherman",
  "n": "漁夫",
  "en": "Fisherman",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "life",
  "lifeSlotAllowed": true,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "以釣線、網、魚叉或飛餌釣魚的擲骰加熟練加值。觀察液體表面 1 分鐘（60 呎內）可知其中是否有活物。捕捉游泳生物相關知識檢定具優勢。",
  "grants": [],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/streetwise",
  "n": "街頭智慧",
  "en": "Streetwise",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "life",
  "lifeSlotAllowed": true,
  "minLevel": 4,
  "p": "4級以上；魅力8以上；欺瞞熟練",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "ability",
     "ability": "cha",
     "min": 8
    },
    {
     "type": "proficiency",
     "proficiency": "skill:deception"
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "與有智生物交談時，魅力（調查）檢定具優勢；辨識謊言的魅力（欺瞞）檢定 +1。僅以眼神接觸即可作威嚇檢定。",
  "grants": [],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/lucid-dreamer",
  "n": "清明夢者",
  "en": "Lucid Dreamer",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "life",
  "lifeSlotAllowed": true,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "你可控制自己的夢境且不會做惡夢（除非自願）。作夢時可邀請 30 呎內任意數量昏迷生物共享夢境；不自願者作魅力豁免，DC＝8＋兩倍熟練加值，失敗入夢且每分鐘可重豁免。夢中傷害與狀態不帶回現實。",
  "grants": [],
  "resources": [
   {
    "id": "shared-dream",
    "name": "共享夢境",
    "uses": "作夢時",
    "recharge": "sleep"
   }
  ],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/diving-adept",
  "n": "潛水好手",
  "en": "Diving Adept",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；體質8以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "ability",
     "ability": "con",
     "min": 8
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "游泳速度等於步行速度；閉氣時間加倍。",
  "grants": [
   {
    "kind": "speed",
    "swim": "equal-walking"
   }
  ],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/runic-eyes",
  "n": "符文之眼",
  "en": "Runic Eyes",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "習得一門自選語言。10 呎內未被遮蔽的文字（非刻於生物血肉者）你能以魔法讀懂，無需視力；你的書寫在你願意時清晰易讀，同樣無需視力。",
  "grants": [
   {
    "kind": "choice",
    "of": "language",
    "count": 1
   }
  ],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/artisan-of-ruin",
  "n": "廢墟鑑賞家",
  "en": "Artisan of Ruin",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "取得時固定選擇一項：尋找貴重物品的感知（察覺）、尋找貴重物品的智力（調查），或鑑定價值的智力（歷史）。只有所選用途的檢定具優勢。你攻擊物件時額外造成等於等級一半（向上取整）的傷害。",
  "grants": [
   {
    "kind": "choice",
    "of": "scoped-check-advantage",
    "count": 1,
    "options": [
     {"id": "treasure-perception", "label": "感知（察覺）：尋找貴重物品"},
     {"id": "treasure-investigation", "label": "智力（調查）：尋找貴重物品"},
     {"id": "value-history", "label": "智力（歷史）：鑑定價值"}
    ]
   }
  ],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/adept-repairman",
  "n": "修理達人",
  "en": "Adept Repairman",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "習得修復術戲法；自選兩項工具獲得專精。你的修復術可修補任一維度達 3 呎的破損。",
  "grants": [
   {
    "kind": "spell",
    "spell": "mending",
    "cantrip": true
   },
   {
    "kind": "choice",
    "of": "tool",
    "expertise": true,
    "count": 2
   }
  ],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/waterborne",
  "n": "水行者",
  "en": "Waterborne",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；力量16以上；具游泳速度",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "ability",
     "ability": "str",
     "min": 16
    },
    {
     "type": "trait",
     "trait": "swimming-speed",
     "note": "游泳速度以 trait 標記"
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "游泳速度 +10 呎。游泳時力量（運動）檢定與體質豁免具優勢；游泳時可用附贈動作疾走，且疾走時可逆瀑布而上（由 GM 依環境判定）。",
  "grants": [
   {
    "kind": "speed",
    "swimBonusFeet": 10
   }
  ],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/pole-vaulter",
  "n": "撐竿跳者",
  "en": "Pole Vaulter",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；力量與敏捷8以上；雙足生物",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "ability",
     "ability": "str",
     "min": 8
    },
    {
     "type": "ability",
     "ability": "dex",
     "min": 8
    },
    {
     "type": "trait",
     "trait": "bipedal",
     "note": "雙足以 trait 標記"
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "持長柄武器（長戟、斧槍、長槍、長棍、矛、三叉戟）時可用附贈動作令下一次跳躍距離加倍；若跳躍達 15 呎以上且結束移動時位於敵人觸及內，選一名符合條件的敵人，其在你下回合結束前對你的首次攻擊具劣勢。由 GM 確認實際移動及目標。",
  "grants": [],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/riot-control",
  "n": "鎮暴盾手",
  "en": "Riot Control",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；盾牌訓練",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "proficiency",
     "proficiency": "shield-training"
    }
   ]
  },
  "ab": [
   "str",
   "con"
  ],
  "asiBonus": 1,
  "d": "力量或體質 +1（上限 20）。自己回合持盾採取攻擊動作時，每回合至多選一名本次攻擊的目標；至下回合開始前，你對該目標享有半掩護，且其對你繳械具劣勢。目標及掩護由 GM 判定。",
  "grants": [],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/hemomancy",
  "n": "血魔法",
  "en": "Hemomancy",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；體質10以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "ability",
     "ability": "con",
     "min": 10
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "你命中僅以一名生物為目標的攻擊後，可消耗一枚生命骰並將其擲骰加到傷害。以動作對觸及內一名生物作近戰法術攻擊（體質為施法屬性）；命中則你回復一枚已消耗生命骰且目標震懾至其下回合開始。每長休一次。",
  "grants": [],
  "resources": [
   {
    "id": "hemomancy-stun",
    "name": "血魔法暈眩攻擊",
    "uses": "1",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/stout-and-sturdy",
  "n": "矮壯結實",
  "en": "Stout & Sturdy",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上；小型種族",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    },
    {
     "type": "trait",
     "trait": "size:small",
     "note": "體型以 trait 標記"
    }
   ]
  },
  "ab": [
   "str",
   "con"
  ],
  "asiBonus": 1,
  "d": "力量或體質 +1（上限 20）。步行速度若為 25 呎以下則 +5 呎。掙脫擒抱的力量（運動）／敏捷（雜技）檢定具優勢；計算負重與推拉舉重量時視為大一體型。（變體重型武器規則下大型武器力量需求降為 14。）",
  "grants": [
   {
    "kind": "speed",
    "walkingBonusFeet": 5,
    "condition": "walking<=25"
   }
  ],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/lightbringer",
  "n": "引光者",
  "en": "Lightbringer",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "習得光亮術戲法。3 級起習得晝明術，每長休可施展兩次；以更高環階施展晝明術時，可驅散低於該環階法術造成的黑暗。",
  "grants": [
   {
    "kind": "spell",
    "spell": "light",
    "cantrip": true
   },
   {
    "kind": "spell",
    "spell": "daylight",
    "fromLevel": 3,
    "freeCasts": 2
   }
  ],
  "resources": [
   {
    "id": "daylight",
    "name": "晝明術",
    "uses": "2",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/messenger",
  "n": "傳訊者",
  "en": "Messenger",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 4,
  "p": "4級以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 4
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "習得傳訊術戲法且可以附贈動作施展；習得一門自選語言。6 級起習得短訊術，每長休可不耗法術位施展熟練加值次數。",
  "grants": [
   {
    "kind": "spell",
    "spell": "message",
    "cantrip": true,
    "bonusAction": true
   },
   {
    "kind": "choice",
    "of": "language",
    "count": 1
   },
   {
    "kind": "spell",
    "spell": "sending",
    "fromLevel": 6,
    "freeCasts": "proficiency-bonus"
   }
  ],
  "resources": [
   {
    "id": "sending",
    "name": "傳送術",
    "uses": "proficiency-bonus",
    "recharge": "long-rest"
   }
  ],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/storm-chaser",
  "n": "逐風暴者",
  "en": "Storm Chaser",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 16,
  "p": "16級以上；感知16以上",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 16
    },
    {
     "type": "ability",
     "ability": "wis",
     "min": 16
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "習得德魯伊伎倆與操控天氣（8 環）。操控天氣可免法術位與材料施展一次，短休或長休回復；仍須戶外施法 10 分鐘，範圍 5 英里，最多 8 小時專注；每次天氣變化需 1d4×10 分鐘，依原法術規則及 GM 判定。",
  "grants": [
   {
    "kind": "spell",
    "spell": "druidcraft",
    "cantrip": true
   },
   {
    "kind": "spell",
    "spell": "control-weather",
    "freeCasts": 1
   }
  ],
  "resources": [
   {
    "id": "control-weather",
    "name": "操控天氣",
    "uses": "1",
    "recharge": "short-or-long-rest"
   }
  ],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
 },
 {
  "id": "third-party/doki-v9.1/leomunds-renovation",
  "n": "李歐蒙的擴建",
  "en": "Leomund's Renovation",
  "source": "doki-v9.1",
  "category": "general",
  "purpose": "combat",
  "lifeSlotAllowed": false,
  "minLevel": 6,
  "p": "6級以上；能施展李歐蒙小屋",
  "guard": {
   "type": "all",
   "children": [
    {
     "type": "level_at_least",
     "level": 6
    },
    {
     "type": "trait",
     "trait": "can-cast:leomunds-tiny-hut",
     "note": "可施展特定法術以 trait 標記"
    }
   ]
  },
  "ab": [],
  "asiBonus": 0,
  "d": "【hold：GM 地圖幾何待驗】你施展李歐蒙小屋時，外側穹頂半徑仍 10 呎，內部擴為以你為原點的 20 呎立方；內部生物最大巨型，超過 18 名生物、或超過 3 名巨型／10 名大型時法術提前結束。法術結束時，擴展區內的生物與物件被推至最近相鄰空間。",
  "grants": [],
  "resources": [],
  "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）",
  "hold": true
 },
{
 "id": "third-party/doki-v9.1/fishy-mutation",
 "n": "魚類突變",
 "en": "Fishy Mutation",
 "source": "doki-v9.1",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   }
  ]
 },
 "ab": [],
 "asiBonus": 0,
 "d": "水下呼吸總額為累計 4 小時；須在可呼吸環境完成短休或長休才恢復（手動記錄）。非魔法造成的混濁或黑暗水域，20 呎內仍可看清。",
 "grants": [],
 "resources": [{"id":"underwater-breath","name":"水下呼吸","uses":"累計 4 小時","recharge":"可呼吸環境內短休或長休"}],
 "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
},
{
 "id": "third-party/doki-v9.1/immovable",
 "n": "不動如山",
 "en": "Immovable",
 "source": "doki-v9.1",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   }
  ]
 },
 "ab": [
  "str",
  "con"
 ],
 "asiBonus": 1,
 "d": "力量或體質加1（上限20）。抵抗被推移或倒地的力量／體質檢定與豁免有優勢。可見敵人攻擊你時，若其體型至多大你一級，可反應推撞；依2024推撞規則由GM裁定，成功可推離15呎並使其倒地。",
 "grants": [],
 "resources": [],
 "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
},
{
 "id": "third-party/doki-v9.1/mounted-defense",
 "n": "騎乘防禦",
 "en": "Mounted Defense",
 "source": "doki-v9.1",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   }
  ]
 },
 "ab": [
  "dex",
  "wis"
 ],
 "asiBonus": 1,
 "d": "敏捷或感知加1（上限20）。騎乘且未失能時，5呎內敵人不使你對其的遠程攻擊因近距離而具劣勢；攻擊正在擒抱或攀爬你坐騎的生物時，重擊範圍擴大2點。由GM確認騎乘及目標條件。",
 "grants": [],
 "resources": [],
 "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
},
{
 "id": "third-party/doki-v9.1/archaeomancer",
 "n": "考古秘法師",
 "en": "Archaeomancer",
 "source": "doki-v9.1",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；歷史熟練",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "proficiency",
    "proficiency": "skill:history"
   }
  ]
 },
 "ab": [],
 "asiBonus": 0,
 "d": "調查檢定獲得 +1 加值（不影響其他技能）。習得鑑定術，以智力施法；每長休可不耗法術位施展一次，也可以使用自身法術位。施法需1分鐘、聲語、姿勢及價值至少100 金幣的珍珠（不消耗），依原法術的觸碰限制，沒有降低材料價格或豁免材料。",
 "grants": [{"kind":"spell","spell":"identify","freeCasts":1,"note":"智力施法；免費或使用自身法術位均在專長資源區確認"}],
 "resources": [{"id":"identify","name":"專長施展鑑定術","uses":"1","recharge":"long-rest"}],
 "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）",
 "hold": false
},
{
 "id": "third-party/doki-v9.1/master-of-disguise",
 "n": "偽裝大師",
 "en": "Master of Disguise",
 "source": "doki-v9.1",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；智力或魅力8以上",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "any",
    "children": [
     {
      "type": "ability",
      "ability": "int",
      "min": 8
     },
     {
      "type": "ability",
      "ability": "cha",
      "min": 8
     }
    ]
   }
  ]
 },
 "ab": [],
 "asiBonus": 0,
 "d": "取得本專長前已具易容工具熟練者，該工具檢定採雙倍熟練加值；否則取得易容工具熟練。使用工具準備至少1小時，可用妝容或道具改變自己及隨身物品的外觀；外觀變化不增加肢體或裝備的實際功能。重新偽裝或以動作解除前持續，由GM裁定。每長休一次，以魔法動作對自己施展迴避偵測，不耗法術位；此專長的效果僅持續1小時。仍需聲語、姿勢及價值至少25 金幣的鑽石粉末（會消耗），依法術的其他限制。",
 "grants": [{"kind":"tool","tool":"易容工具","expertise":"if-already-proficient"}],
 "resources": [{"id":"nondetection","name":"專長施展迴避偵測","uses":"1","recharge":"long-rest"}],
 "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）",
 "hold": false
},
{
 "id": "third-party/doki-v9.1/minstrel",
 "n": "吟遊樂師",
 "en": "Minstrel",
 "source": "doki-v9.1",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；至少一種樂器熟練",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "proficiency",
    "proficiency": "musical-instrument",
    "note": "至少一種樂器熟練"
   }
  ]
 },
 "ab": [],
 "asiBonus": 0,
 "d": "從已熟練的樂器中固定選擇一種獲得專精（雙倍熟練加值）。任何已熟練且實際持用的樂器可作施法法器，只可替代無標價且不消耗的材料。以魔法動作顯現一件已熟練樂器的幽體形態，最長1小時，維持專注；提供你選擇顏色的10呎微光，專注結束即消失。實際時間、光照顏色與效果由GM裁定。",
 "grants": [{"kind":"choice","of":"instrument","expertise":true,"count":1}],
 "resources": [],
 "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）",
 "hold": false
},
{
 "id": "third-party/doki-v9.1/euphonious-voice",
 "n": "天籟之聲",
 "en": "Euphonious Voice",
 "source": "doki-v9.1",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；魅力10以上並能說話",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "ability",
    "ability": "cha",
    "min": 10
   },
   {
    "type": "trait",
    "trait": "can-speak",
    "note": "能說話"
   }
  ]
 },
 "ab": [],
 "asiBonus": 0,
 "d": "與歌唱相關的檢定具有優勢（由GM判斷是否屬歌唱）。可控制音量，極大音量最遠傳至2哩，實際可聞仍依環境及障礙；聽過對方說話或歌唱至少1分鐘才能模仿其聲音。角色以魅力（欺瞞或表演）檢定進行模仿；聽者以感知（洞悉）辨認，GM依房規暗骰，只描述可得線索。至少低聲唱出戲法時，可省略該戲法的姿勢成分；聲語及材料仍按原規則，環級法術不適用。",
 "grants": [],
 "resources": [],
 "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）",
 "hold": false
},
{
 "id": "third-party/doki-v9.1/hat-trick",
 "n": "有備無患",
 "en": "Hat Trick",
 "source": "doki-v9.1",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；巧手熟練",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "proficiency",
    "proficiency": "skill:sleight-of-hand"
   }
  ]
 },
 "ab": [],
 "asiBonus": 0,
 "d": "以附贈動作，用空出的一隻手從有足夠空間的容器取出普通冒險用品，並扣除該物品的2024版標價。特殊物品由GM裁定，網站不自動取得。每長休可使用等於熟練加值一半（向下取整）的次數。",
 "grants": [],
 "resources": [{"id":"acquire","name":"取得冒險用品","uses":"half-proficiency-bonus","recharge":"long-rest"}],
 "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
},
{
 "id": "third-party/doki-v9.1/graceful",
 "n": "優雅身段",
 "en": "Graceful",
 "source": "doki-v9.1",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；敏捷8以上",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "ability",
    "ability": "dex",
    "min": 8
   }
  ]
 },
 "ab": [],
 "asiBonus": 0,
 "d": "獲得隱匿熟練。落在困難地形時維持站立的豁免具優勢。若你受過該護甲訓練，穿中型或重型護甲不使敏捷（隱匿）檢定具劣勢。",
 "grants": [{"kind":"skill","skill":"stealth","expertise":false}],
 "resources": [],
 "sourceLabel": "Doki《Revised Feats for 5th Edition》v9.1（第三方）"
},
{
 "id": "arcana-unleashed/familiar-friend",
 "n": "魔寵之友",
 "en": "Familiar Friend",
 "source": "arcana-unleashed",
 "category": "origin",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 1,
 "p": "無（起源專長）",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 1
   }
  ]
 },
 "ab": [],
 "asiBonus": 0,
 "d": "恆常備妥尋獲魔寵，選取時自智力、感知、魅力擇一為施法屬性；每長休一次可不耗法術位與材料成分施展，也可用法術位施展。施展尋獲魔寵時，魔寵生命值上限與目前生命值增加等於角色等級兩倍。魔寵在你 5 呎內時，你以具熟練的技能作屬性檢定具優勢，使用次數等於熟練加值，長休回復。",
 "grants": [
  {
   "kind": "spell",
   "spell": "find-familiar",
   "freeCasts": 1,
   "abilityChoice": [
    "int",
    "wis",
    "cha"
   ],
   "note": "恆常備妥；每長休一次免法術位與材料成分"
  }
 ],
 "resources": [
  {
   "id": "find-familiar",
   "name": "尋獲魔寵免費施展",
   "uses": "1",
   "recharge": "long-rest"
  },
  {
   "id": "helpful-friend",
   "name": "魔寵協助技能檢定優勢",
   "uses": "proficiency-bonus",
   "recharge": "long-rest"
  }
 ],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/abjuration-adept",
 "n": "防護專家",
 "en": "Abjuration Adept",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；施法或契約魔法特性",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "any",
    "children": [
     {
      "type": "feature",
      "feature": "spellcasting"
     },
     {
      "type": "feature",
      "feature": "pact-magic"
     }
    ]
   }
  ]
 },
 "ab": [
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "智力／感知／魅力 +1（上限 20）。額外法術：具備對應環階法術位後，該環及以下法術恆常備妥——1環護盾術、2環次級復原術、3環防護能量、4環放逐術、5環群體療傷術（以法術位施展；多職業以最高法術位判定）。防護結界：消耗法術位施展防護學派法術時，你或 30 呎內可見生物獲得等於所耗環階兩倍的臨時生命值。",
 "grants": [
  {
   "kind": "spell",
   "spell": "shield",
   "slotLevel": 1,
   "fromLevel": 4,
   "note": "恆常備妥（具 1 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "lesser-restoration",
   "slotLevel": 2,
   "fromLevel": 4,
   "note": "恆常備妥（具 2 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "protection-from-energy",
   "slotLevel": 3,
   "fromLevel": 5,
   "note": "恆常備妥（具 3 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "banishment",
   "slotLevel": 4,
   "fromLevel": 7,
   "note": "恆常備妥（具 4 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "mass-cure-wounds",
   "slotLevel": 5,
   "fromLevel": 9,
   "note": "恆常備妥（具 5 環法術位後），以法術位施展"
  }
 ],
 "resources": [],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/conjuration-adept",
 "n": "咒法專家",
 "en": "Conjuration Adept",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；施法或契約魔法特性",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "any",
    "children": [
     {
      "type": "feature",
      "feature": "spellcasting"
     },
     {
      "type": "feature",
      "feature": "pact-magic"
     }
    ]
   }
  ]
 },
 "ab": [
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "智力／感知／魅力 +1（上限 20）。額外法術：具備對應環階法術位後，該環及以下法術恆常備妥——1環糾纏術、2環迷蹤步、3環咒喚獸群、4環任意門、5環召喚元素生物（以法術位施展；多職業以最高法術位判定）。持續咒法：維持咒法學派法術專注的體質豁免，獲得等於本專長所提升屬性調整值的加值。",
 "grants": [
  {
   "kind": "spell",
   "spell": "entangle",
   "slotLevel": 1,
   "fromLevel": 4,
   "note": "恆常備妥（具 1 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "misty-step",
   "slotLevel": 2,
   "fromLevel": 4,
   "note": "恆常備妥（具 2 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "conjure-animals",
   "slotLevel": 3,
   "fromLevel": 5,
   "note": "恆常備妥（具 3 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "dimension-door",
   "slotLevel": 4,
   "fromLevel": 7,
   "note": "恆常備妥（具 4 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "conjure-elemental",
   "slotLevel": 5,
   "fromLevel": 9,
   "note": "恆常備妥（具 5 環法術位後），以法術位施展"
  }
 ],
 "resources": [],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/divination-adept",
 "n": "預言專家",
 "en": "Divination Adept",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；施法或契約魔法特性",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "any",
    "children": [
     {
      "type": "feature",
      "feature": "spellcasting"
     },
     {
      "type": "feature",
      "feature": "pact-magic"
     }
    ]
   }
  ]
 },
 "ab": [
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "智力／感知／魅力 +1（上限 20）。額外法術：具備對應環階法術位後，該環及以下法術恆常備妥——1環偵測善惡、2環心靈尖刺、3環鷹眼術、4環預言術、5環探知（以法術位施展；多職業以最高法術位判定）。先見干預：60 呎內可見生物作 d20 檢定時，你可用反應令該檢定具優勢或劣勢（你選擇）；每長休一次，消耗法術位施展預言學派法術時亦可回復此效應。",
 "grants": [
  {
   "kind": "spell",
   "spell": "detect-evil-and-good",
   "slotLevel": 1,
   "fromLevel": 4,
   "note": "恆常備妥（具 1 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "mind-spike",
   "slotLevel": 2,
   "fromLevel": 4,
   "note": "恆常備妥（具 2 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "clairvoyance",
   "slotLevel": 3,
   "fromLevel": 5,
   "note": "恆常備妥（具 3 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "divination",
   "slotLevel": 4,
   "fromLevel": 7,
   "note": "恆常備妥（具 4 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "scrying",
   "slotLevel": 5,
   "fromLevel": 9,
   "note": "恆常備妥（具 5 環法術位後），以法術位施展"
  }
 ],
 "resources": [
  {
   "id": "prescient-intervention",
   "name": "先見干預",
   "uses": "1",
   "recharge": "long-rest"
  }
 ],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/enchantment-adept",
 "n": "惑控專家",
 "en": "Enchantment Adept",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；施法或契約魔法特性",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "any",
    "children": [
     {
      "type": "feature",
      "feature": "spellcasting"
     },
     {
      "type": "feature",
      "feature": "pact-magic"
     }
    ]
   }
  ]
 },
 "ab": [
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "智力／感知／魅力 +1（上限 20）。額外法術：具備對應環階法術位後，該環及以下法術恆常備妥——1環不諧低語、2環迷惑術、3環類人定身術、4環支配野獸、5環篡改記憶（以法術位施展；多職業以最高法術位判定）。精妙附魔：消耗法術位施展惑控學派法術時，可免除言語、姿勢與材料成分，但標明價值且會消耗的材料成分除外。",
 "grants": [
  {
   "kind": "spell",
   "spell": "dissonant-whispers",
   "slotLevel": 1,
   "fromLevel": 4,
   "note": "恆常備妥（具 1 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "enthrall",
   "slotLevel": 2,
   "fromLevel": 4,
   "note": "恆常備妥（具 2 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "hold-person",
   "slotLevel": 3,
   "fromLevel": 5,
   "note": "恆常備妥（具 3 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "dominate-beast",
   "slotLevel": 4,
   "fromLevel": 7,
   "note": "恆常備妥（具 4 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "modify-memory",
   "slotLevel": 5,
   "fromLevel": 9,
   "note": "恆常備妥（具 5 環法術位後），以法術位施展"
  }
 ],
 "resources": [],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/evocation-adept",
 "n": "塑能專家",
 "en": "Evocation Adept",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；施法或契約魔法特性",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "any",
    "children": [
     {
      "type": "feature",
      "feature": "spellcasting"
     },
     {
      "type": "feature",
      "feature": "pact-magic"
     }
    ]
   }
  ]
 },
 "ab": [
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "智力／感知／魅力 +1（上限 20）。額外法術：具備對應環階法術位後，該環及以下法術恆常備妥——1環繁彩球、2環粉碎音波、3環火球術、4環濃酸球、5環力場牆（以法術位施展；多職業以最高法術位判定）。塑能強化：每回合一次，施展塑能學派法術造成傷害時，可擲至多兩枚未消耗生命骰並將總和加到該法術的一次傷害擲骰，生命骰隨後消耗。",
 "grants": [
  {
   "kind": "spell",
   "spell": "chromatic-orb",
   "slotLevel": 1,
   "fromLevel": 4,
   "note": "恆常備妥（具 1 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "shatter",
   "slotLevel": 2,
   "fromLevel": 4,
   "note": "恆常備妥（具 2 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "fireball",
   "slotLevel": 3,
   "fromLevel": 5,
   "note": "恆常備妥（具 3 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "vitriolic-sphere",
   "slotLevel": 4,
   "fromLevel": 7,
   "note": "恆常備妥（具 4 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "wall-of-force",
   "slotLevel": 5,
   "fromLevel": 9,
   "note": "恆常備妥（具 5 環法術位後），以法術位施展"
  }
 ],
 "resources": [
  {
   "id": "fueled-evocation",
   "name": "消耗生命骰強化塑能傷害",
   "uses": "每次消耗至多2枚生命骰",
   "recharge": "hit-dice"
  }
 ],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/illusion-adept",
 "n": "幻術專家",
 "en": "Illusion Adept",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；施法或契約魔法特性",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "any",
    "children": [
     {
      "type": "feature",
      "feature": "spellcasting"
     },
     {
      "type": "feature",
      "feature": "pact-magic"
     }
    ]
   }
  ]
 },
 "ab": [
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "智力／感知／魅力 +1（上限 20）。額外法術：具備對應環階法術位後，該環及以下法術恆常備妥——1環無聲幻影、2環魅影之力、3環高等幻象、4環幻景、5環偽裝術（以法術位施展；多職業以最高法術位判定）。精通幻術：以法術位施展幻術學派法術時，可免除言語、姿勢與材料成分，但標明價值且會消耗的材料成分除外；生物以智力（調查）辨識你幻術真實本質時具劣勢。",
 "grants": [
  {
   "kind": "spell",
   "spell": "silent-image",
   "slotLevel": 1,
   "fromLevel": 4,
   "note": "恆常備妥（具 1 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "phantasmal-force",
   "slotLevel": 2,
   "fromLevel": 4,
   "note": "恆常備妥（具 2 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "major-image",
   "slotLevel": 3,
   "fromLevel": 5,
   "note": "恆常備妥（具 3 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "hallucinatory-terrain",
   "slotLevel": 4,
   "fromLevel": 7,
   "note": "恆常備妥（具 4 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "seeming",
   "slotLevel": 5,
   "fromLevel": 9,
   "note": "恆常備妥（具 5 環法術位後），以法術位施展"
  }
 ],
 "resources": [],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/necromancy-adept",
 "n": "死靈專家",
 "en": "Necromancy Adept",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；施法或契約魔法特性",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "any",
    "children": [
     {
      "type": "feature",
      "feature": "spellcasting"
     },
     {
      "type": "feature",
      "feature": "pact-magic"
     }
    ]
   }
  ]
 },
 "ab": [
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "智力／感知／魅力 +1（上限 20）。額外法術：具備對應環階法術位後，該環及以下法術恆常備妥——1環致傷術、2環衰弱射線、3環吸血鬼之觸、4環枯萎術、5環死者復活（以法術位施展；多職業以最高法術位判定）。生命操控：消耗法術位施展死靈學派法術時，可立即擲至多兩枚未消耗生命骰，恢復等於擲骰總和加所耗環階的生命值，生命骰隨後消耗。",
 "grants": [
  {
   "kind": "spell",
   "spell": "inflict-wounds",
   "slotLevel": 1,
   "fromLevel": 4,
   "note": "恆常備妥（具 1 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "ray-of-enfeeblement",
   "slotLevel": 2,
   "fromLevel": 4,
   "note": "恆常備妥（具 2 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "vampiric-touch",
   "slotLevel": 3,
   "fromLevel": 5,
   "note": "恆常備妥（具 3 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "blight",
   "slotLevel": 4,
   "fromLevel": 7,
   "note": "恆常備妥（具 4 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "raise-dead",
   "slotLevel": 5,
   "fromLevel": 9,
   "note": "恆常備妥（具 5 環法術位後），以法術位施展"
  }
 ],
 "resources": [
  {
   "id": "life-manipulation",
   "name": "消耗生命骰回復生命",
   "uses": "每次消耗至多2枚生命骰",
   "recharge": "hit-dice"
  }
 ],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/transmutation-adept",
 "n": "變化專家",
 "en": "Transmutation Adept",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；施法或契約魔法特性",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "any",
    "children": [
     {
      "type": "feature",
      "feature": "spellcasting"
     },
     {
      "type": "feature",
      "feature": "pact-magic"
     }
    ]
   }
  ]
 },
 "ab": [
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "智力／感知／魅力 +1（上限 20）。額外法術：具備對應環階法術位後，該環及以下法術恆常備妥——1環跳躍術、2環蛛行術、3環緩慢術、4環變形術、5環活化物件（以法術位施展；多職業以最高法術位判定）。魔法增幅：你的回合消耗法術位施展變化學派法術時，速度提升等於所耗環階五倍的呎數，持續至該回合結束。",
 "grants": [
  {
   "kind": "spell",
   "spell": "jump",
   "slotLevel": 1,
   "fromLevel": 4,
   "note": "恆常備妥（具 1 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "spider-climb",
   "slotLevel": 2,
   "fromLevel": 4,
   "note": "恆常備妥（具 2 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "slow",
   "slotLevel": 3,
   "fromLevel": 5,
   "note": "恆常備妥（具 3 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "polymorph",
   "slotLevel": 4,
   "fromLevel": 7,
   "note": "恆常備妥（具 4 環法術位後），以法術位施展"
  },
  {
   "kind": "spell",
   "spell": "animate-objects",
   "slotLevel": 5,
   "fromLevel": 9,
   "note": "恆常備妥（具 5 環法術位後），以法術位施展"
  }
 ],
 "resources": [],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/elemental-familiar",
 "n": "元素魔寵",
 "en": "Elemental Familiar",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；魔寵之友專長",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "trait",
    "trait": "feat:arcana-unleashed/familiar-friend",
    "note": "前置專長以 trait 標記，eligibility 模組以 ownedFeatIds 判定"
   }
  ]
 },
 "ab": [
  "str",
  "dex",
  "con",
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "任選一項屬性 +1（上限 20）。施展尋獲魔寵時自酸蝕、寒冷、火焰、閃電、雷鳴擇一注入元素能量，持續至再次施展尋獲魔寵：魔寵對所選傷害具抗性。你可用附贈動作命令 120 呎內魔寵以反應釋放能量脈衝，魔寵 5 呎光環內所有生物作敏捷豁免（DC＝8＋尋獲魔寵施法屬性調整值＋熟練加值），失敗受 2d4 所選類型傷害，中型或更小者並陷入伏地。",
 "grants": [
  {
   "kind": "choice",
   "of": "familiar-element",
   "options": [
    "acid",
    "cold",
    "fire",
    "lightning",
    "thunder"
   ],
   "count": 1
  }
 ],
 "resources": [],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/otherworldly-familiar",
 "n": "異界魔寵",
 "en": "Otherworldly Familiar",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；魔寵之友專長",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "trait",
    "trait": "feat:arcana-unleashed/familiar-friend",
    "note": "前置專長以 trait 標記，eligibility 模組以 ownedFeatIds 判定"
   }
  ]
 },
 "ab": [
  "str",
  "dex",
  "con",
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "任選一項屬性 +1（上限 20）。施展尋獲魔寵時可賦予魔寵異界之力，持續至再次施展尋獲魔寵：自黯蝕、毒素、心靈、光耀、雷鳴擇一，魔寵對所選傷害具抗性；魔寵可穿越其他生物與物件如同困難地形，回合結束時若在物件內，移至先前最後一個未佔據空間。",
 "grants": [
  {
   "kind": "choice",
   "of": "familiar-energy-resistance",
   "options": [
    "necrotic",
    "poison",
    "psychic",
    "radiant",
    "thunder"
   ],
   "count": 1
  }
 ],
 "resources": [],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/magic-connoisseur",
 "n": "魔法行家",
 "en": "Magic Connoisseur",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；法術新手專長",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "trait",
    "trait": "feat:magic-initiate",
    "note": "前置專長以 trait 標記，eligibility 模組以 ownedFeatIds 判定"
   }
  ]
 },
 "ab": [
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "智力／感知／魅力 +1（上限 20）。自你為法術新手所選法術列表擇一環與二環法術各一道，恆常備妥；每長休各可不耗法術位施展一次，也可用相應環階法術位施展，施法屬性同法術新手所選。升級時可將其中一道換成同列表同環階法術。所選法術請手動記錄。",
 "grants": [
  {
   "kind": "choice",
   "of": "magic-connoisseur-spells",
   "options": "magic-initiate-list-1st-and-2nd",
   "count": 2
  }
 ],
 "resources": [
  {
   "id": "magic-connoisseur-free-casts",
   "name": "魔法行家免費施展（兩道各一次）",
   "uses": "1",
   "recharge": "long-rest"
  }
 ],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/soothing-familiar",
 "n": "療癒魔寵",
 "en": "Soothing Familiar",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；魔寵之友專長",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "trait",
    "trait": "feat:arcana-unleashed/familiar-friend",
    "note": "前置專長以 trait 標記，eligibility 模組以 ownedFeatIds 判定"
   }
  ]
 },
 "ab": [
  "str",
  "dex",
  "con",
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "任選一項屬性 +1（上限 20）。魔寵在你 120 呎內時散發 5 呎正能量光環；光環內盟友擲骰決定恢復生命值時，擲出的 1 或 2 可視為 3。",
 "grants": [],
 "resources": [],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/spell-resistant",
 "n": "法術抗性",
 "en": "Spell Resistant",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   }
  ]
 },
 "ab": [
  "dex",
  "con"
 ],
 "asiBonus": 1,
 "d": "敏捷或體質 +1（上限 20）。取得時自黯蝕、心靈、光耀、雷鳴擇一獲得抗性。對抗法術或魔法效果的豁免失敗時，可擲 1d6 加到豁免總和，可能改為成功；使用次數等於熟練加值，長休回復。",
 "grants": [
  {
   "kind": "choice",
   "of": "resistance",
   "options": [
    "necrotic",
    "psychic",
    "radiant",
    "thunder"
   ],
   "count": 1
  }
 ],
 "resources": [
  {
   "id": "magic-resistant",
   "name": "法術豁免加 1d6",
   "uses": "proficiency-bonus",
   "recharge": "long-rest"
  }
 ],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/spell-subterfuge",
 "n": "法術詭計",
 "en": "Spell Subterfuge",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；施法或契約魔法特性",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "any",
    "children": [
     {
      "type": "feature",
      "feature": "spellcasting"
     },
     {
      "type": "feature",
      "feature": "pact-magic"
     }
    ]
   }
  ]
 },
 "ab": [
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "智力／感知／魅力 +1（上限 20）。隱蔽法術：以法術位施展施法時間為動作的法術後，可用附贈動作同時執行疾行與躲藏，使用次數等於本專長所提升屬性調整值，長休回復。潛行施法：處於躲藏賦予的隱形狀態時，施展具言語成分法術或作法術攻擊，只要回合結束時在四分之三或完全掩護後，隱形不因此解除。",
 "grants": [],
 "resources": [
  {
   "id": "shrouding-spells",
   "name": "隱蔽法術（疾行＋躲藏）",
   "uses": "本專長所提升屬性調整值",
   "recharge": "long-rest"
  }
 ],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
{
 "id": "arcana-unleashed/warlike-familiar",
 "n": "戰爭魔寵",
 "en": "Warlike Familiar",
 "source": "arcana-unleashed",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；魔寵之友專長",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "trait",
    "trait": "feat:arcana-unleashed/familiar-friend",
    "note": "前置專長以 trait 標記，eligibility 模組以 ownedFeatIds 判定"
   }
  ]
 },
 "ab": [
  "str",
  "dex",
  "con",
  "int",
  "wis",
  "cha"
 ],
 "asiBonus": 1,
 "d": "任選一項屬性 +1（上限 20）。恆常備妥戰鬥魔寵（奧術覺醒法術），每長休一次可不耗法術位施展，也可用相應環階法術位施展，施法屬性同魔寵之友所選。攔截攻擊：魔寵 5 呎內生物被攻擊檢定命中時，魔寵可用反應令該生物 AC 獲得等於你熟練加值的加值，可能使攻擊落空。",
 "grants": [
  {
   "kind": "spell",
   "spell": "battle-familiar",
   "freeCasts": 1,
   "note": "恆常備妥；每長休一次免法術位；法術庫未收錄，手動記錄"
  }
 ],
 "resources": [
  {
   "id": "battle-familiar",
   "name": "戰鬥魔寵免費施展",
   "uses": "1",
   "recharge": "long-rest"
  }
 ],
 "sourceLabel": "Arcana Unleashed《奧術覺醒》"
},
/* WoW 魔獸世界擴充專長 5 項：一般擴充內容，註明來源，可正常選用（來源篩選可單獨檢視）。 */
{
 "id": "wow/fingers-of-frost",
 "n": "冰霜之指",
 "en": "Fingers of Frost",
 "source": "wow",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   }
  ]
 },
 "ab": [
  "int"
 ],
 "asiBonus": 1,
 "d": "智力 +1（上限 20）。寒冰精通：你施展的法術無視寒冷傷害抗性。凍瘡：對束縛狀態生物造成寒冷傷害時，額外造成等於熟練加值枚 d4 總和的寒冷傷害。",
 "grants": [],
 "resources": [],
 "sourceLabel": "WoW 魔獸世界（擴充）"
},
{
 "id": "wow/fists-of-fury",
 "n": "怒火連拳",
 "en": "Fists of Fury",
 "source": "wow",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；敏捷與感知13+",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "ability",
    "ability": "dex",
    "min": 13
   },
   {
    "type": "ability",
    "ability": "wis",
    "min": 13
   }
  ]
 },
 "ab": [
  "dex",
  "wis"
 ],
 "asiBonus": 1,
 "d": "敏捷或感知 +1（上限 20）。精準打擊：徒手打擊或輕型武器攻擊擲傷害骰時，擲出的 1 可視為 2。連擊：以徒手打擊傷害生物時，若本回合此前曾以近戰攻擊命中該生物，本次傷害擲骰 +1（每次命中皆可）。",
 "grants": [],
 "resources": [],
 "sourceLabel": "WoW 魔獸世界（擴充）"
},
{
 "id": "wow/hot-streak",
 "n": "焦炎之痕",
 "en": "Hot Streak",
 "source": "wow",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   }
  ]
 },
 "ab": [
  "int"
 ],
 "asiBonus": 1,
 "d": "智力 +1（上限 20）。火焰精通：你施展的法術無視火焰傷害抗性。點燃：以法術對生物造成火焰傷害時，目標開始燃燒；對已燃燒生物再造成火焰傷害時，燃燒傷害增加 1d4。",
 "grants": [],
 "resources": [],
 "sourceLabel": "WoW 魔獸世界（擴充）"
},
{
 "id": "wow/elusive-brawler",
 "n": "飄渺絕學",
 "en": "Elusive Brawler",
 "source": "wow",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上；敏捷與感知13+",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   },
   {
    "type": "ability",
    "ability": "dex",
    "min": 13
   },
   {
    "type": "ability",
    "ability": "wis",
    "min": 13
   }
  ]
 },
 "ab": [
  "dex",
  "wis"
 ],
 "asiBonus": 1,
 "d": "敏捷或感知 +1（上限 20）。敏銳閃避：受到傷害時，你可用反應執行閃避動作。",
 "grants": [],
 "resources": [],
 "sourceLabel": "WoW 魔獸世界（擴充）"
},
{
 "id": "wow/clearcasting",
 "n": "清晰施法",
 "en": "Clearcasting",
 "source": "wow",
 "category": "general",
 "purpose": "combat",
 "lifeSlotAllowed": false,
 "minLevel": 4,
 "p": "4級以上",
 "guard": {
  "type": "all",
  "children": [
   {
    "type": "level_at_least",
    "level": 4
   }
  ]
 },
 "ab": [
  "int"
 ],
 "asiBonus": 1,
 "d": "智力 +1（上限 20）。清晰施法：以法術攻擊檢定造成重擊時，你可用反應施展施法時間為動作的戲法。力場精通：你施展法術造成力場傷害擲傷害骰時，擲出的 1 可視為 2。",
 "grants": [],
 "resources": [],
 "sourceLabel": "WoW 魔獸世界（擴充）"
}

]);
