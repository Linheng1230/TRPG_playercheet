/* 擴充專長資料（2024）：費倫《Heroes of Faerûn》34 項 + Doki v9.1 第三方 17 項。
   功效為本站自撰精簡摘要（非逐字翻譯）；標「待核」者為公開來源未能確認的機制數字，啟用前須核對授權文本。
   guard AST 節點：all/any/ability/level_at_least/trait/feature/proficiency；前置專長、體型、速度等無法表達者以 trait 標記並註明。
   lifeSlotAllowed 僅 Doki 生活 4 項為 true（房規生活槽、零 ASI）；費倫生活用途 4 項走官方槽並保留官方 ASI。
   費倫官方與房規皆可選；Doki 僅房規模式。Leomund's Renovation hold:true 不可選（GM 地圖幾何待驗）。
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
  "d": "習得龍語。以魔法動作令一名生物作感知豁免（DC 公式待核，推定 8＋熟練加值＋感知調整值），失敗則恐慌至其下一回合結束（距離待核）。你令生物陷入恐慌時可獲得英雄激勵（次數限制待核，公開評測稱每休一次）。",
  "grants": [
   {
    "kind": "language",
    "value": "draconic"
   }
  ],
  "resources": [
   {
    "id": "heroic-inspiration-on-frighten",
    "name": "恐慌換取英雄激勵",
    "uses": "待核（疑每休1次）",
    "recharge": "rest"
   }
  ],
  "sourceLabel": "Forgotten Realms: Heroes of Faerûn (2025)"
 },
 {
  "id": "frhof-2025/emerald-enclave-fledgling",
  "n": "翡翠結社雛鳥",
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
  "d": "可施展與動物交談（次數／是否僅儀式待核）。你使用協助動作時，可與 5 呎內一名盟友交換位置（是否需盟友自願待核）。",
  "grants": [
   {
    "kind": "spell",
    "spell": "speak-with-animals",
    "note": "施展方式待核"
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
  "d": "習得盜賊黑話與一項自選樂器熟練。協助動作協助攻擊時，目標盟友可在你 30 呎內（不需貼近敵人，細節待核）。",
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
  "d": "你造成重擊時可給予英雄激勵（對象與次數待核）。你 5 呎內盟友被敵人命中後，你對該敵人的下一次攻擊檢定具優勢（時限待核）。",
  "grants": [],
  "resources": [
   {
    "id": "heroic-inspiration-on-crit",
    "name": "重擊給予英雄激勵",
    "uses": "待核",
    "recharge": "待核"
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
  "d": "自洞悉、表演、說服擇一獲得熟練。擲先攻時可令數名盟友獲得英雄激勵，每次長休一次（人數與距離待核）。",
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
  "n": "鐵手套新手",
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
  "d": "可用反應阻止 5 呎內盟友被推拉位移（觸發與限制待核）。你維持預備動作期間，對你的攻擊檢定具劣勢（細節待核）。",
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
  "d": "你的藉機攻擊傷害骰擲兩次取高。擲先攻時可消耗英雄激勵，令你與盟友先攻檢定具優勢（盟友範圍與人數待核）。",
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
  "d": "智力／感知／魅力 +1。習得冷凍射線戲法（施法屬性同所選屬性，待核）。你造成寒冷傷害的攻擊命中後，目標下一次豁免檢定減 1d4（時限與疊加待核）。",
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
  "d": "體質或魅力 +1。獲得一項自選傷害抗性（可選類型待核）。你作攻擊或魔法動作的回合，可將拜龍教入門者的恐慌效應改以附贈動作使用（限制待核）。",
  "grants": [
   {
    "kind": "choice",
    "of": "resistance",
    "options": "待核",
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
  "p": "4級以上；翡翠結社雛鳥專長",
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
  "d": "智力／感知／魅力 +1。影響野獸的檢定具優勢。習得野獸感官，且施展時不需專注（次數／法術位方式待核）。",
  "grants": [
   {
    "kind": "spell",
    "spell": "beast-sense",
    "note": "免專注；施展方式待核"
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
  "d": "敏捷或魅力 +1。你撤離（Disengage）時移動忽略困難地形。你的攻擊命中時可令目標下一次豁免檢定具劣勢，每長休可用數次（推定熟練加值次，待核）。",
  "grants": [],
  "resources": [
   {
    "id": "flustering-strike",
    "name": "命中令豁免劣勢",
    "uses": "待核（疑熟練加值）",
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
  "d": "智力／感知／魅力 +1。每長休一次，可不耗法術位施展任一 1 環術士法術（施展當下選擇）；等級提升後以 2 環、3 環升環施展（門檻等級待核）。",
  "grants": [
   {
    "kind": "spell",
    "spell": "any-1st-level-sorcerer",
    "freeCasts": 1,
    "upcast": "待核"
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
  "d": "敏捷或魅力 +1。受你協助的盟友攻擊的目標，其下一次豁免檢定具劣勢。你成功豁免恐慌或麻痺時，可令一名盟友也作該豁免（距離與時機待核）。",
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
  "d": "力量或魅力 +1。每長休一次，以附贈動作展開旗幟效應 1 分鐘：範圍內盟友可用反應自倒地起身，且免疫附身、魅惑與恐慌，已受影響者更易解除（範圍與解除機制待核）。",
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
  "n": "迷鎖觸碰者",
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
  "d": "智力／感知／魅力 +1。你被法術命中或對法術豁免失敗時擲 d20 觸發隨機迷鎖效應（完整效應表待核，不在此重製）。觸發次數限制待核。",
  "grants": [],
  "resources": [],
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
  "p": "4級以上；鐵手套新手專長",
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
  "d": "力量／感知／魅力 +1。自倒地起身僅需 5 呎移動。你與貼近盟友的力量豁免檢定具優勢（盟友距離待核）。",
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
  "d": "力量或敏捷 +1。以附贈動作令盟友獲得臨時生命值（數值公式待核，公開評測約 10 點），每長休數次（推定熟練加值次，待核）。你處於重傷（生命值半數以下）時攻擊檢定具優勢。",
  "grants": [
   {
    "kind": "hp",
    "temporary": "待核（約10）",
    "target": "ally"
   }
  ],
  "resources": [
   {
    "id": "encourage-ally",
    "name": "鼓舞盟友臨時生命",
    "uses": "待核（疑熟練加值）",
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
  "d": "智力／感知／魅力 +1。你施展造成光耀傷害的法術時，可消耗 2 枚生命骰，將其擲骰總和加到該法術一次傷害擲骰。你的法術忽略光耀傷害抗性（是否及於免疫待核）。",
  "grants": [],
  "resources": [
   {
    "id": "fueled-spellfire",
    "name": "消耗生命骰強化光耀",
    "uses": "每次消耗2枚生命骰",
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
  "d": "力量或敏捷 +1。盟友攻擊被你擒抱的生物具優勢。你綑綁受制目標更為牢固，且威嚇敵對生物的檢定更有利（具體加值／優勢待核）。",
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
  "d": "敏捷或魅力 +1。5 呎內生物攻擊你時，你可對其作藉機攻擊（次數限制待核）。你擁有一項可更換的專精（更換時機待核，推定長休後）。",
  "grants": [
   {
    "kind": "choice",
    "of": "skill",
    "expertise": true,
    "changeable": true,
    "note": "更換時機待核"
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
  "d": "任一屬性 +1（上限 30，待核）。敵人生命值降至 0 時，你下一次攻擊檢定具優勢。你重傷時，每回合一次攻擊命中額外造成等於熟練加值的傷害（傷害類型待核）。",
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
  "d": "智力／感知／魅力 +1。你能理解任何語言並具心靈感應（距離待核）。你影響敵對生物的檢定不因敵對而具劣勢（表演增益細節待核）。",
  "grants": [
   {
    "kind": "language",
    "value": "understand-all"
   },
   {
    "kind": "choice",
    "of": "telepathy",
    "note": "距離待核"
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
  "d": "任一屬性 +1。每長休一次，你造成光耀傷害的一次傷害擲骰取最大值。被你殺死的生物不能被喚起為不死生物（細節待核）。",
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
  "d": "智力／感知／魅力 +1。你可變形為挑戰等級 10 以下的野獸、人形或怪獸，並獲得其生命值作為臨時生命值（動作、持續時間與次數待核）。",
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
    "note": "動作/持續/次數待核"
   }
  ],
  "resources": [
   {
    "id": "fluid-forms",
    "name": "變形",
    "uses": "待核",
    "recharge": "待核"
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
  "d": "任一屬性 +1。每輪一次，你豁免檢定失敗時可重擲（是否需反應、須否接受新結果待核）。",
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
  "d": "任一屬性 +1。你免疫毒素傷害與中毒狀態。每回合一次，你造成毒素傷害的一次傷害擲骰取最大值（範圍待核）。",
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
  "d": "智力／感知／魅力 +1。習得強化版奧圖迷舞（細節待核），每長休可免費施展一次（亦可用法術位施展與否待核）；另有鼓舞舞蹈／解放之歌增益（細節待核）。",
  "grants": [
   {
    "kind": "spell",
    "spell": "ottos-irresistible-dance",
    "freeCasts": 1,
    "note": "強化細節待核"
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
  "d": "魅力 +1。你免疫恐慌。獲得威嚇熟練與專精。可用反應令已恐慌的生物逃離你（豁免、次數與持續待核）。",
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
    "uses": "待核",
    "recharge": "待核"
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
  "d": "體質／感知／魅力 +1。你可展開 30 呎明亮光照靈光（啟動動作待核）；靈光內你與盟友在你回合開始時獲得 10 點臨時生命值（是否含自身與上限待核）。",
  "grants": [
   {
    "kind": "hp",
    "temporary": 10,
    "emanationFeet": 30,
    "note": "啟動動作待核"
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
  "d": "智力／感知／魅力 +1。你具閃電或雷鳴抗性（擇一或兩者待核），重傷時該抗性變為免疫。生物對你造成閃電／雷鳴傷害的法術豁免具劣勢。",
  "grants": [
   {
    "kind": "resistance",
    "value": "lightning-or-thunder（待核）",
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
  "d": "任一屬性 +1。你具寒冷與黯蝕抗性。敵人生命值降至 0 時可用反應回復 50 點生命值，每休一次（短休或長休待核）。",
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
    "recharge": "rest（待核）"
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
  "d": "尋找看似貴重物品的感知（察覺）／智力（調查）檢定與鑑定價值的智力（歷史）檢定具優勢。你攻擊物件時額外造成等於等級一半（向上取整）的傷害。",
  "grants": [],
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
  "d": "游泳速度 +20 呎。游泳時力量（運動）檢定與體質豁免具優勢；游泳時可用附贈動作疾走，且疾走時可逆瀑布而上。",
  "grants": [
   {
    "kind": "speed",
    "swimBonusFeet": 20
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
  "d": "持長柄武器（長戟、斧槍、長槍、長棍、矛、三叉戟）時可用附贈動作令下一次跳躍距離加倍；若跳躍達 15 呎以上且結束移動時在敵人觸及內，該敵人對你的第一次攻擊（至你下回合結束前）具劣勢。",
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
   "dex",
   "con",
   "int",
   "wis",
   "cha"
  ],
  "asiBonus": 1,
  "d": "任一屬性 +1（上限 20）。持盾且作僅以一名生物為目標的攻擊時，至你下回合開始前你對該目標視為半掩護；受益期間該目標繳械你具劣勢。",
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
  "d": "習得德魯伊伎倆戲法與操控天氣；操控天氣可不耗法術位與材料施展一次，短休或長休後回復。",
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
 }
]);
