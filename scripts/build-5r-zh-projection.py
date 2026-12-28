from pathlib import Path
import json,re,subprocess
from opencc import OpenCC

REPO=Path(__file__).resolve().parents[1]
CN=Path(r"D:\Tools\zizi-ai-runtime\trpg-playercheet-qa\5etools-cn")
DATA=CN/"data"
cc=OpenCC("s2twp")
CN_COMMIT=subprocess.run(["git","rev-parse","HEAD"],cwd=CN,capture_output=True,text=True,check=True).stdout.strip()
CORRECTIONS=json.loads((REPO/"assets/data/player-reference-zh-corrections.json").read_text(encoding="utf-8"))

def load_js(path):
    s=path.read_text(encoding="utf-8")
    a=s.index("Object.freeze(")+len("Object.freeze(")
    b=s.rindex(");")
    return json.loads(s[a:b])

def collect_pairs(v,out):
    if isinstance(v,dict):
        en=v.get("ENG_name"); zh=v.get("name")
        if isinstance(en,str) and isinstance(zh,str) and en and zh:
            out[en]=cc.convert(zh)
        for x in v.values(): collect_pairs(x,out)
    elif isinstance(v,list):
        for x in v: collect_pairs(x,out)

TAG=re.compile(r"\{@([A-Za-z0-9]+)(?:\s+([^{}]+))?\}")
def strip_5e_tags(s):
    s=str(s or "").replace("{@h}","命中：").replace("{@m}","未命中：")
    def rep(m):
        tag=m.group(1).lower(); parts=(m.group(2) or "").split("|"); first=parts[0] if parts else ""
        if tag=="dc": return "難度 "+first
        if tag=="hit": return ("+" if first and not first.startswith(("+","-")) else "")+first
        if tag in {"damage","dice","scaledice","scaledamage"}: return first
        if tag=="chance": return first if first.endswith("%") else first+"%"
        if tag=="recharge": return "充能 "+(first or "6")
        if tag=="atkr": return {"m":"近戰攻擊檢定：","r":"遠程攻擊檢定：","mr":"近戰或遠程攻擊檢定：","m,r":"近戰或遠程攻擊檢定："}.get(first,first)
        if tag=="actsave": return {"str":"力量","dex":"敏捷","con":"體質","int":"智力","wis":"感知","cha":"魅力"}.get(first.lower(),first)+"豁免檢定："
        if tag=="actsavefail": return {"1":"第一次豁免失敗：","2":"第二次豁免失敗："}.get(first,"豁免失敗：")
        if tag=="actsavesuccess": return "豁免成功："
        if tag=="actsavesuccessorfail": return "豁免成功或失敗："
        if tag=="actsavefailby": return "豁免失敗差距 "+first+"："
        if tag=="acttrigger": return "觸發條件："
        if tag=="actresponse": return "反應："
        if tag=="hityourspellattack": return "法術攻擊命中："
        if len(parts)>=3 and parts[2]: return parts[2]
        return first
    old=None
    while old!=s:
        old=s; s=TAG.sub(rep,s)
    return re.sub(r"\{@[^{}]*\}","",s)

def zh_text(s,pairs):
    s=strip_5e_tags(s)
    protected=[]
    dice_tokens=sorted(set(re.findall(r"(?:\d+)?d\d+(?:\s*[+-]\s*\d+)?",s,re.I)),key=len,reverse=True)
    for token in dice_tokens:
        protected.append(token)
        s=s.replace(token,f"§{len(protected)-1}§")
    s=cc.convert(s)
    # XMM/XDMG 2024 action term; leave the pinned upstream source unchanged.
    s=s.replace("疾走", "疾行")
    replacements={
        "DC":"難度","AC":"護甲等級","HP":"生命值","PB":"熟練加值","XP":"經驗值",
        " GP":" 金幣"," SP":" 銀幣"," CP":" 銅幣"," gp":" 金幣"," sp":" 銀幣"," cp":" 銅幣","DM":"地城主","NPC":"非玩家角色","summonSpellLevel":"召喚法術環位","環階":"環位",
        "（Auran）":"","(Auran)":"","（Terran）":"","(Terran)":"",
        "（Ignan）":"","(Ignan)":"","（Aquan）":"","(Aquan)":"",
    }
    for a,b in replacements.items(): s=s.replace(a,b)
    s=re.sub(r"(?<![A-Za-z])(?:GP|SP|CP)(?![A-Za-z])",lambda m:{"gp":"金幣","sp":"銀幣","cp":"銅幣"}[m.group(0).lower()],s,flags=re.I)
    for fix in CORRECTIONS.get("contextFixes",[]): s=s.replace(fix["from"],fix["to"])
    # Replace known bilingual inline English terms with their Chinese pair.
    for en,zh in sorted(pairs.items(),key=lambda kv:len(kv[0]),reverse=True):
        if en and en in s:
            s=s.replace(zh+en,zh).replace(zh+" "+en,zh).replace(en,zh)
    # Restore protected dice and formulas after removing Latin prose.
    s=re.sub(r"[A-Za-z][A-Za-z0-9'’._-]*(?:\s+[A-Za-z][A-Za-z0-9'’._-]*)*","",s)
    for i,v in enumerate(protected): s=s.replace(f"§{i}§",v)
    # 2024 projection only: expand ambiguous short save outcome wording.
    s=re.sub(r"豁免成功：：?\s*(僅)?半傷(?!害)",lambda m:"豁免成功："+(m[1] or "")+"受到一半傷害",s)
    s=re.sub(r"半傷(?!害)","一半傷害",s)
    s=re.sub(r"[ \t]+"," ",s)
    s=re.sub(r"\s+([，。；：！？、）])",r"\1",s)
    return s.strip()

def flat(v,pairs):
    out=[]
    if v is None: return out
    if isinstance(v,str):
        t=zh_text(v,pairs)
        if t: out.append(t)
    elif isinstance(v,(int,float)):
        out.append(str(v))
    elif isinstance(v,list):
        for x in v: out.extend(flat(x,pairs))
    elif isinstance(v,dict):
        if v.get("name"):
            n=zh_text(v["name"],pairs)
            if n: out.append(n+"：")
        if v.get("type")=="table":
            cap=zh_text(v.get("caption",""),pairs)
            if cap: out.append(cap+"：")
            labs=[zh_text(x,pairs) for x in v.get("colLabels",[])]
            if any(labs): out.append("｜".join(labs))
            for row in v.get("rows",[]):
                if isinstance(row,list):
                    cells=[]
                    for c in row:
                        cells.append(zh_text(c,pairs) if isinstance(c,str) else " ".join(flat(c,pairs)))
                    out.append("｜".join(cells))
            return out
        for k in ("entries","entry","items","headerEntries","footerEntries"):
            if k in v: out.extend(flat(v[k],pairs))
    return [x for x in out if x]

def sections(v,pairs):
    lines=flat(v,pairs); out=[]; cur={"h":"","t":[]}
    for line in lines:
        if line.endswith("：") and len(line)<=100:
            if cur["h"] or cur["t"]: out.append({"h":cur["h"],"t":" ".join(cur["t"]).strip()})
            cur={"h":line[:-1],"t":[]}
        else:
            cur["t"].append(line)
    if cur["h"] or cur["t"]: out.append({"h":cur["h"],"t":" ".join(cur["t"]).strip()})
    return [x for x in out if x["h"] or x["t"]]

def simple(v,pairs):
    if v is None: return ""
    if isinstance(v,str): return zh_text(v,pairs)
    if isinstance(v,list):
        vals=[]
        for x in v:
            if isinstance(x,str): vals.append(zh_text(x,pairs))
            else: vals.extend(flat(x,pairs))
        return "、".join(x for x in vals if x)
    return "、".join(flat(v,pairs)) if isinstance(v,dict) else zh_text(v,pairs)

def ac_display(v,pairs):
    vals=v if isinstance(v,list) else [v]
    out=[]
    for x in vals:
        if isinstance(x,(int,float)):
            out.append(str(x)); continue
        if not isinstance(x,dict): continue
        if x.get("special"):
            out.append(zh_text(x["special"],pairs)); continue
        base=str(x.get("ac","")).strip()
        detail=[]
        for f in x.get("from",[]) or []:
            z=zh_text(f,pairs)
            if z: detail.append(z)
        cond=zh_text(x.get("condition",""),pairs)
        if cond: detail.append(cond)
        out.append(base+("（"+"、".join(detail)+"）" if detail else ""))
    return "；".join(x for x in out if x)

def hp_display(v,pairs):
    if not isinstance(v,dict): return zh_text(v,pairs)
    if v.get("special"): return zh_text(v["special"],pairs)
    avg=v.get("average"); formula=v.get("formula","")
    if avg is None: return zh_text(formula,pairs)
    return str(avg)+("（"+zh_text(formula,pairs)+"）" if formula else "")

ITEM_REF=re.compile(r"^\{#itemEntry\s+([^|{}]+)\|([^{}]+)\}$")
ITEM_VAR=re.compile(r"\{\{([^{}]+)\}\}")
def expand_item_entries(v,item,ix):
    if isinstance(v,str):
        m=ITEM_REF.fullmatch(v.strip())
        if not m: return v
        template=ix.get((m.group(1),m.group(2)))
        if not template: raise ValueError("Unknown itemEntry reference: "+v)
        def replace_var(m):
            expr=m.group(1).strip()
            if expr.startswith("getFullImmRes "): expr=expr[len("getFullImmRes "):]
            if not expr.startswith("item."): raise ValueError("Unknown itemEntry variable: "+expr)
            val=item.get(expr[5:],"")
            if isinstance(val,list): return "、".join(str(x) for x in val)
            return str(val)
        return [ITEM_VAR.sub(replace_var,entry) if isinstance(entry,str) else entry for entry in template.get("entriesTemplate",[])]
    if isinstance(v,list):
        out=[]
        for x in v:
            z=expand_item_entries(x,item,ix)
            if isinstance(x,str) and ITEM_REF.fullmatch(x.strip()): out.extend(z)
            else: out.append(z)
        return out
    if isinstance(v,dict):
        return {k:expand_item_entries(x,item,ix) if k in ("entries","entry","items","headerEntries","footerEntries") else x for k,x in v.items()}
    return v

items=load_js(REPO/"assets/data/magic-items-5r.js")
creatures=load_js(REPO/"assets/data/creatures-5r.js")
cn_items=json.loads((DATA/"items.json").read_text(encoding="utf-8"))["item"]
item_entries=json.loads((DATA/"items-base.json").read_text(encoding="utf-8"))["itemEntry"]
item_entry_ix={(x.get("name"),x.get("source")):x for x in item_entries}
cn_mon=[]
for fn in ("bestiary-xmm.json","bestiary-xphb.json","bestiary-xdmg.json"):
    cn_mon.extend(json.loads((DATA/"bestiary"/fn).read_text(encoding="utf-8"))["monster"])
cn_spells=json.loads((DATA/"spells"/"spells-xphb.json").read_text(encoding="utf-8"))["spell"]

item_ix={(x.get("ENG_name"),x.get("source")):x for x in cn_items if x.get("ENG_name")}
mon_ix={(x.get("ENG_name"),x.get("source")):x for x in cn_mon if x.get("ENG_name")}
spell_ix={x.get("ENG_name"):cc.convert(x.get("name","")) for x in cn_spells if x.get("ENG_name")}
pairs={}
for src in (cn_items,cn_mon,cn_spells):
    collect_pairs(src,pairs)

item_zh={}
missing=[]
for x in items:
    src=item_ix.get((x["name"],"XDMG"))
    if not src:
        missing.append(("item",x["name"])); continue
    sec=sections(expand_item_entries(src.get("entries",[]),src,item_entry_ix),pairs)
    item_zh[x["id"]]={
        "nameZh":cc.convert(src.get("name","")),
        "attunementTextZh":zh_text(src.get("reqAttune",""),pairs) if isinstance(src.get("reqAttune"),str) else ("需要同調" if src.get("reqAttune") else ""),
        "sectionsZh":sec,
        "bodyZh":" ".join(((z["h"]+"："+z["t"]) if z["h"] else z["t"]) for z in sec).strip(),
    }

def clarify_attack_result_text(text, english=""):
    # Change only numeric, explicitly damaging hit results, never attack rolls,
    # miss results, automatic-hit wording, or non-damaging hit effects.
    pattern = re.compile(r"(?<!\u672a)(?<!\u653b\u64ca)(?<!\u81ea\u52d5)\u547d\u4e2d\s*[:\uff1a](?:\s*[:\uff1a])*(\s*)(?=\d)")
    def result(m):
        clause = re.split(r"[\u3002\uff1b;]",text[m.end():],maxsplit=1)[0]
        return "\u50b7\u5bb3\uff1a"+m.group(1) if "\u50b7\u5bb3" in clause else m.group(0)
    text = pattern.sub(result,text)
    # The Chinese source sometimes drops the value of this attack modifier.
    # Only recover it from the exact matching canonical English action.
    if "Bonus equals your spell attack modifier" in english:
        empty = re.compile(r"\u6cd5\u8853\u653b\u64ca\u547d\u4e2d\uff1a(?=\s*[,\uff0c])")
        if empty.search(text):
            prefix=""
            if text.lstrip().startswith("\u6cd5\u8853\u653b\u64ca\u547d\u4e2d\uff1a"):
                prefix=("\u8fd1\u6230\u6216\u9060\u7aef" if english.startswith("m,r ") else "\u8fd1\u6230" if english.startswith("m ") else "\u9060\u7aef" if english.startswith("r ") else "")+"\u653b\u64ca\u6aa2\u5b9a\uff1a"
            text=empty.sub(prefix+"\u52a0\u503c\u7b49\u65bc\u4f60\u7684\u6cd5\u8853\u653b\u64ca\u52a0\u503c",text)
    return text

def source_action_english(src, x, source_key, raw_key, i):
    source_rows=src.get(source_key,[]) or []
    if i>=len(source_rows): return ""
    name=source_rows[i].get("ENG_name","")
    matches=[a for a in x.get(raw_key,[]) if a.get("h")==name]
    return matches[0].get("t","") if len(matches)==1 else ""

srdfacts=json.loads((REPO/"scripts/srd-2024-monster-spell-lists.json").read_text(encoding="utf-8"))["records"]
creature_zh={}
for x in creatures:
    src=mon_ix.get((x["name"],x["source"]))
    if not src:
        missing.append(("creature",x["name"],x["source"])); continue
    ent={"nameZh":cc.convert(src.get("name","")),"acZh":ac_display(src.get("ac"),pairs),"hpZh":hp_display(src.get("hp"),pairs)}
    for k in ("vulnerable","resist","immune","conditionImmune","senses","languages"):
        ent[k+"Zh"]=simple(src.get(k),pairs)
    for src_k,out_k in (("trait","traitsZh"),("spellcasting","spellcastingZh"),("action","actionsZh"),("bonus","bonusZh"),("reaction","reactionsZh"),("legendary","legendaryZh")):
        ent[out_k]=sections(src.get(src_k,[]),pairs)
    for corr in CORRECTIONS.get("corrections",[]):
        parts=corr.get("id","").split("|")
        if len(parts)!=3 or parts[0]!=x["name"] or parts[1]!=x["source"]: continue
        feature=parts[2]
        if corr.get("section")=="action":
            raw=[a for a in x.get("actions",[]) if a.get("h")==feature]
            matches=[i for i,a in enumerate(src.get("action",[]) or []) if a.get("ENG_name")==feature]
            if len(raw)!=1 or raw[0].get("t")!=corr["englishCanonical"] or len(matches)!=1:
                raise ValueError("Pinned English/source action drift: "+corr["id"])
            i=matches[0]
            if i>=len(ent["actionsZh"]) or ent["actionsZh"][i]["t"]!=corr["zhBefore"]:
                raise ValueError("Pinned Chinese action projection drift: "+corr["id"])
            ent["actionsZh"][i]["t"]=corr["zhTraditional"]
            continue
        for i,tr in enumerate(src.get("trait",[]) or []):
            if tr.get("ENG_name")==feature and i<len(ent["traitsZh"]):
                ent["traitsZh"][i]["t"]=corr["zhTraditional"]
    for source_key,raw_key,out_key in (("action","actions","actionsZh"),("bonus","bonus","bonusZh"),("reaction","reactions","reactionsZh"),("legendary","legendary","legendaryZh")):
        for i,row in enumerate(ent[out_key]):
            row["t"]=clarify_attack_result_text(row["t"],source_action_english(src,x,source_key,raw_key,i))
    spell_en=str(x.get("summonedBySpell","")).split("|")[0]
    ent["summonedBySpellZh"]=spell_ix.get(spell_en,"") if spell_en else ""
    ent["summonedByClassZh"]="遊俠" if x.get("summonedByClass") else ""
    ent["spellRefsZh"]=[spell_ix.get(n,n) for n in x.get("spellRefs",[])]
    if x["id"] in srdfacts:
        fact=srdfacts[x["id"]]
        rows=ent["spellcastingZh"]
        match=[v for v in rows if v["h"]=="施法" and v["t"].rstrip("：")==fact["zhBefore"]]
        if len(match)==1:
            match[0]["t"]=fact.get("zhHeader",fact["zhBefore"])+"："+fact["zh"]+"。"
        else:
            # A short sentence ending in a colon can be split as a second heading
            # by sections(); rejoin only the exact known empty heading pair.
            heading_pairs=[i for i in range(len(rows)-1) if rows[i]=={"h":"施法","t":""} and rows[i+1]=={"h":fact["zhBefore"],"t":""}]
            if len(heading_pairs)!=1: raise ValueError("Pinned Traditional Chinese SRD spellcasting header drift: "+x["id"])
            i=heading_pairs[0]; rows[i:i+2]=[{"h":"施法","t":fact.get("zhHeader",fact["zhBefore"])+"："+fact["zh"]+"。"}]
    allsec=[]
    for k in ("traitsZh","spellcastingZh","actionsZh","bonusZh","reactionsZh","legendaryZh"):
        allsec.extend(ent[k])
    ent["bodyZh"]=" ".join(((z["h"]+"："+z["t"]) if z["h"] else z["t"]) for z in allsec).strip()
    # PHB 2024 p325: nested conditional damage lists were dropped by flat().
    # https://roll20.net/compendium/dnd5e/Monsters%3AElemental%20Spirit?expansion=32231
    if x["id"]=="elemental-spirit|xphb":
        if ent["resistZh"]!="" or ent["immuneZh"]!="毒素":
            raise ValueError("Pinned Elemental Spirit Chinese defense projection drift")
        ent["resistZh"]="閃電、雷鳴（僅氣）；穿刺、揮砍（僅土）；強酸（僅水）"
        ent["immuneZh"]="毒素；火焰（僅火）"
    # 2024 conditional defenses lost from the structured source by flat().
    # Official Basic Rules/SRD: Archmage, Rakshasa, Vampire Familiar.
    # Licensed 2024 MM: https://roll20.net/compendium/dnd5e/Monsters%3AHalf-Dragon?expansion=34653
    # https://roll20.net/compendium/dnd5e/Monsters%3AJuvenile%20Shadow%20Dragon?expansion=34653
    # https://roll20.net/compendium/dnd5e/Monsters%3AShadow%20Dragon?expansion=34653
    conditional_defense_zh_fixes = {
        'vampire-familiar|xmm': ('conditionImmuneZh', '魅惑（吸血鬼尊長施加的魅惑除外）'),
        'archmage|xmm': ('conditionImmuneZh', '魅惑（心靈屏障生效時）'),
        'rakshasa|xmm': ('vulnerableZh', '受祝福術影響的生物以武器造成的穿刺傷害'),
        'half-dragon|xmm': ('resistZh', '龍族起源特性所指定的傷害類型（地城主選擇）'),
        'juvenile-shadow-dragon|xmm': ('resistZh', '身處微光光照或黑暗時，對力場、心靈及光耀以外的傷害具有抗性（活體幽影）'),
        'shadow-dragon|xmm': ('resistZh', '身處微光光照或黑暗時，對力場、心靈及光耀以外的傷害具有抗性（活體幽影）'),
    }
    if x["id"] in conditional_defense_zh_fixes:
        key, after=conditional_defense_zh_fixes[x["id"]]
        if ent[key]!="":
            raise ValueError("Pinned conditional Chinese defense drift: "+x["id"])
        ent[key]=after
    creature_zh[x["id"]]=ent

if missing:
    raise SystemExit("Missing exact Chinese mappings: "+repr(missing[:20]))

# Reviewed 5R area wording; preserve numeric values and explicit shape. 2026-12-23.
# https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary
def clarify_area_origin_records(records, repairs):
    for identifier,pairs in repairs.items():
        rec=json.dumps(records[identifier],ensure_ascii=False,separators=(",",":"))
        for previous,corrected,expected in pairs:
            if rec.count(previous)!=expected:
                raise ValueError("Pinned area wording drift: "+identifier)
            rec=rec.replace(previous,corrected)
        records[identifier]=json.loads(rec)

clarify_area_origin_records(item_zh, {
    'instrument-of-illusions|xdmg': [('在以樂器為源點的5呎光環內', '在從樂器向四周延伸5呎的光環內', 2)],
    'staff-of-the-magi|xdmg': [('充斥以此法杖為源點的30呎光環區域', '充斥從法杖所在位置向四周延伸30呎的光環區域', 2)],
    'staff-of-swarming-insects|xdmg': [('充滿一個以你為源點的30呎光環', '充滿從你所佔空間向四周延伸30呎的光環', 2)],
    'wand-of-wonder|xdmg': [('法術或其他魔法效應的源點', '法術或其他魔法效應的指定位置', 2), ('你以選擇的源點最近', '你以距離指定點最近', 2), ('選擇的源點位置', '指定位置', 4), ('選擇的源點處', '指定位置', 16), ('以選擇的源點為中心', '以指定點為中心', 4), ('選擇的源點', '指定點', 8), ('離源點', '離指定點', 2), ('選定源點', '指定點', 2)],
    'dust-of-disappearance|xdmg': [('你和以你為源點的10呎光環內', '你，以及從你所佔空間向四周延伸10呎的光環內', 2)],
    'eversmoking-bottle|xdmg': [('充滿以此瓶為源點的60呎光環', '充滿從瓶子所在位置向四周延伸60呎的光環', 2)],
    'ring-of-shooting-stars|xdmg': [('以該點為源點，15呎立方內', '從指定點向選定方向延伸的邊長15呎立方體（指定點位於立方體的一個面，水平放置時為3×3格）內', 2)],
    'shield-of-the-cavalier|xdmg': [('一個以你為源點的無法移動的5呎光環', '一個從你當時所佔空間向四周延伸5呎、無法移動的光環', 2)],
    'staff-of-power|xdmg': [('以其為源點的30呎光環範圍內', '從法杖所在位置向四周延伸30呎的光環範圍內', 2)],
    'staff-of-thunder-and-lightning|xdmg': [('以你為源點60呎光環區域內', '從你所佔空間向四周延伸60呎的光環區域內', 2)],
})
# Magic-item text fidelity repairs, 2026-12-27 audit vs XDMG English (5etools raw entries).
# The cn source flattens {@filter}/{@book} tags and keeps only the trailing parameter
# (e.g. "class=Warlock" -> "=魔契師", "{@book Abyss|XDMG|5|Abyss}" -> "5"), and drops or
# garbles the clauses listed here. Each repair is pinned with its occurrence count
# (sectionsZh + bodyZh = 2) so upstream drift fails the build instead of reverting silently.
clarify_area_origin_records(item_zh, {
    '1-rod-of-the-pact-keeper|xdmg': [('你的=魔契師的法術攻擊檢定和豁免難度獲得', '你的魔契師法術的法術攻擊檢定和豁免難度獲得', 2), ('你能夠以一個魔法動作恢復一個法術位。該詞條一經使用', '你能夠以一個魔法動作恢復一個已消耗的法術位。此能力一經使用', 2)],
    '2-rod-of-the-pact-keeper|xdmg': [('你的=魔契師的法術攻擊檢定和豁免難度獲得', '你的魔契師法術的法術攻擊檢定和豁免難度獲得', 2), ('你能夠以一個魔法動作恢復一個法術位。該詞條一經使用', '你能夠以一個魔法動作恢復一個已消耗的法術位。此能力一經使用', 2)],
    '3-rod-of-the-pact-keeper|xdmg': [('你的=魔契師的法術攻擊檢定和豁免難度獲得', '你的魔契師法術的法術攻擊檢定和豁免難度獲得', 2), ('你能夠以一個魔法動作恢復一個法術位。該詞條一經使用', '你能夠以一個魔法動作恢復一個已消耗的法術位。此能力一經使用', 2)],
    'hat-of-many-spells|xdmg': [('骰值為1-3，=；骰值為4-5，=；骰值為6，=。', '骰值為1-3，普通；骰值為4-5，非普通；骰值為6，珍稀。', 2)],
    'candle-of-invocation|xdmg': [('01-05｜5', '01-05｜無底深淵', 2), ('06-10｜5', '06-10｜修羅場', 2), ('11-17｜5', '11-17｜奔放之野', 2), ('18-25｜5', '18-25｜世外桃源', 2), ('26-33｜5', '26-33｜獸鄉', 2), ('34-41｜5', '34-41｜雙生天堂', 2), ('42-46｜5', '42-46｜卡瑟利', 2), ('47-54｜5', '47-54｜極樂境', 2), ('55-59｜5', '55-59｜格赫納', 2), ('60-64｜5', '60-64｜冥界', 2), ('65-69｜5', '65-69｜混沌海', 2), ('70-77｜5', '70-77｜機械境', 2), ('78-85｜5', '78-85｜天堂山', 2), ('86-90｜5', '86-90｜九層地獄', 2), ('91-95｜5', '91-95｜喧癲空隧', 2), ('96-00｜5', '96-00｜伊斯加德', 2), ('微光光照光照', '微光光照', 2)],
    'potion-of-healing|xdmg': [('當你以附贈動作飲下這瓶藥水時將恢復2d4 + 2生命值。這瓶藥水的紅色藥液在搖晃時總會閃爍。', '這瓶藥水是魔法物品。你可以以一個附贈動作飲下它，或將它餵服給你5呎內的另一名生物。飲下這瓶中魔法紅色液體的生物恢復2d4 + 2生命值。這瓶藥水的紅色藥液在搖晃時總會閃爍。', 2)],
    'bag-of-holding|xdmg': [('霍華德便利袋、球狀或其他類似物品', '霍華德便利袋、次元洞或其他類似物品', 2)],
    'mirror-of-life-trapping|xdmg': [('次元袋、全身掩護或其他類似物品', '次元袋、次元洞或其他類似物品', 2)],
    'enspelled-staff-cantrip|xdmg': [('則法杖失去其詞條並變為一把非魔法長棍', '則法杖失去其特性並變為一把非魔法長棍', 2), ('該法術的難度為', '該法術的豁免難度為', 2)],
    'enspelled-staff-level-1|xdmg': [('這柄法杖中銘刻了一道=1。', '這柄法杖中銘刻了一道1環法術。', 2), ('則法杖失去其詞條並變為一把非魔法長棍', '則法杖失去其特性並變為一把非魔法長棍', 2), ('該法術的難度為', '該法術的豁免難度為', 2)],
    'enspelled-staff-level-2|xdmg': [('這柄法杖中銘刻了一道=2。', '這柄法杖中銘刻了一道2環法術。', 2), ('則法杖失去其詞條並變為一把非魔法長棍', '則法杖失去其特性並變為一把非魔法長棍', 2), ('該法術的難度為', '該法術的豁免難度為', 2)],
    'enspelled-staff-level-3|xdmg': [('這柄法杖中銘刻了一道=3。', '這柄法杖中銘刻了一道3環法術。', 2), ('則法杖失去其詞條並變為一把非魔法長棍', '則法杖失去其特性並變為一把非魔法長棍', 2), ('該法術的難度為', '該法術的豁免難度為', 2)],
    'enspelled-staff-level-4|xdmg': [('這柄法杖中銘刻了一道=4。', '這柄法杖中銘刻了一道4環法術。', 2), ('則法杖失去其詞條並變為一把非魔法長棍', '則法杖失去其特性並變為一把非魔法長棍', 2), ('該法術的難度為', '該法術的豁免難度為', 2)],
    'enspelled-staff-level-5|xdmg': [('這柄法杖中銘刻了一道=5。', '這柄法杖中銘刻了一道5環法術。', 2), ('則法杖失去其詞條並變為一把非魔法長棍', '則法杖失去其特性並變為一把非魔法長棍', 2), ('該法術的難度為', '該法術的豁免難度為', 2)],
    'enspelled-staff-level-6|xdmg': [('這柄法杖中銘刻了一道=6。', '這柄法杖中銘刻了一道6環法術。', 2), ('則法杖失去其詞條並變為一把非魔法長棍', '則法杖失去其特性並變為一把非魔法長棍', 2), ('該法術的難度為', '該法術的豁免難度為', 2)],
    'enspelled-staff-level-7|xdmg': [('這柄法杖中銘刻了一道=7。', '這柄法杖中銘刻了一道7環法術。', 2), ('則法杖失去其詞條並變為一把非魔法長棍', '則法杖失去其特性並變為一把非魔法長棍', 2), ('該法術的難度為', '該法術的豁免難度為', 2)],
    'enspelled-staff-level-8|xdmg': [('這柄法杖中銘刻了一道=8。', '這柄法杖中銘刻了一道8環法術。', 2), ('則法杖失去其詞條並變為一把非魔法長棍', '則法杖失去其特性並變為一把非魔法長棍', 2), ('該法術的難度為', '該法術的豁免難度為', 2)],
})
# Attunement restriction wording (2026-12-27 user ruling): class and spellcaster
# restrictions in attunementTextZh read "限定X", not "由X" (displayed as
# "同調：限定契術師"). Only the attunement field is rewritten, with per-value
# counts pinned so upstream drift fails the build. Non-class conditions
# (race/creature requirements) and the separate "需…" phrasings are
# intentionally untouched, pending a separate ruling.
def limit_attunement_class_records(records, expected):
    seen={}
    for rec in records.values():
        value=rec.get("attunementTextZh","")
        if value in expected:
            rec["attunementTextZh"]="限定"+value[1:]
            seen[value]=seen.get(value,0)+1
    if seen!=expected:
        raise ValueError("Pinned attunement wording drift: "+repr(seen))
limit_attunement_class_records(item_zh, {
    '由施法者': 19,
    '由吟遊詩人': 7,
    '由魔契師': 4,
    '由法師': 3,
    '由術士、魔契師或法師': 3,
    '由吟遊詩人、牧師、德魯伊、術士、魔契師或法師': 2,
    '由德魯伊、術士、魔契師或法師': 2,
    '由牧師或聖武士': 1,
    '由吟遊詩人、牧師或德魯伊': 1,
    '由牧師、德魯伊或魔契師': 1,
    '由德魯伊': 1,
    '由德魯伊或遊俠': 1,
})
# Magic-item cosmetic text-fidelity repairs, 2026-12-27 (second audit pass).
# The cn source renders every "property" as 詞條. Per-context corrections:
# artifact random properties and item properties -> 特性; use-lockout
# references to a usable property -> 能力 (following the pact-keeper rod
# precedent); weapon properties (thrown/finesse) -> 屬性, following the
# in-file dwarven-thrower precedent. Also restores the Rival Coin example
# names flattened to "8" (Iggwilv = 伊格薇爾伏, the site's own Demonomicon
# rendering; Mordenkainen = 莫登凱南; Tiamat = 提亞瑪特; Venger has no
# established Traditional Chinese rendering and stays in English, pending
# review), moves the Candle of Invocation Gate paragraph out of the heading
# field, and fixes the scattered typos/word order listed in the audit.
# Attunement "需..." phrasings and race conditions are intentionally not
# touched here (pending a separate ruling).
clarify_area_origin_records(item_zh, {
    'axe-of-the-dwarvish-lords|xdmg': [('隨機詞條', '隨機特性', 4), ('增益詞條', '增益特性', 4), ('減益詞條', '減益特性', 2), ('具有投擲（20/60呎）詞條', '具有投擲（20/60呎）屬性', 2), ('該詞條一經使用', '此能力一經使用', 4)],
    'book-of-exalted-deeds|xdmg': [('隨機詞條', '隨機特性', 4), ('增益詞條', '增益特性', 4)],
    'book-of-vile-darkness|xdmg': [('隨機詞條', '隨機特性', 4), ('增益詞條', '增益特性', 4), ('減益詞條', '減益特性', 4)],
    'demonomicon-of-iggwilv|xdmg': [('隨機詞條', '隨機特性', 2), ('增益詞條', '增益特性', 2), ('減益詞條', '減益特性', 4), ('具有以下隨機屬性', '具有以下隨機特性', 2)],
    'eye-of-vecna|xdmg': [('隨機詞條', '隨機特性', 4), ('增益詞條', '增益特性', 4), ('減益詞條', '減益特性', 2), ('法眼詞條', '法眼特性', 2)],
    'hand-of-vecna|xdmg': [('隨機詞條', '隨機特性', 4), ('增益詞條', '增益特性', 4), ('減益詞條', '減益特性', 2), ('魔掌詞條', '魔掌特性', 2)],
    'orb-of-dragonkind|xdmg': [('隨機詞條', '隨機特性', 4), ('增益詞條', '增益特性', 2), ('減益詞條', '減益特性', 4), ('該詞條一經使用', '此能力一經使用', 2)],
    'sword-of-kas|xdmg': [('隨機詞條', '隨機特性', 4), ('增益詞條', '增益特性', 4), ('減益詞條', '減益特性', 4), ('祈願詞條', '祈願特性', 2)],
    'wand-of-orcus|xdmg': [('隨機詞條', '隨機特性', 4), ('增益詞條', '增益特性', 4), ('減益詞條', '減益特性', 6), ('該詞條一經使用', '此能力一經使用', 2)],
    'wave|xdmg': [('該詞條一經使用', '此能力一經使用', 2), ('法術法術無效結界', '法術無效結界', 2)],
    'whelm|xdmg': [('具有投擲（射程60/180呎）詞條', '具有投擲（射程60/180呎）屬性', 2), ('該詞條一經使用', '此能力一經使用', 2)],
    'clockwork-amulet|xdmg': [('該詞條一經使用', '此能力一經使用', 2)],
    'dark-shard-amulet|xdmg': [('再次使用該詞條', '再次使用該能力', 2)],
    'hat-of-wizardry|xdmg': [('此詞條一經使用', '此能力一經使用', 2)],
    'ruby-of-the-war-mage|xdmg': [('要使該詞條生效', '要使該特性生效', 2)],
    'armor-of-invulnerability|xdmg': [('該詞條一經使用', '此能力一經使用', 2)],
    'rod-of-lordly-might|xdmg': [('三個額外詞條', '三個額外特性', 2), ('詞條的描述見下文', '特性的描述見下文', 2), ('該詞條一經使用', '此能力一經使用', 6)],
    'tome-of-the-stilled-tongue|xdmg': [('該詞條一經使用', '此能力一經使用', 2)],
    'boots-of-speed|xdmg': [('該靴子的詞條', '該靴子的特性', 2)],
    'cloak-of-displacement|xdmg': [('該詞條將被壓制', '該特性將被壓制', 2)],
    'cloak-of-the-bat|xdmg': [('該詞條一經使用', '此能力一經使用', 2)],
    'rod-of-rulership|xdmg': [('該詞條一經使用', '此能力一經使用', 2)],
    'staff-of-charming|xdmg': [('以下詞條', '以下特性', 2), ('這項詞條一經使用', '這項能力一經使用', 2)],
    'staff-of-the-woodlands|xdmg': [('失去其所有詞條', '失去其所有特性', 2)],
    'sun-blade|xdmg': [('具有靈巧詞條的魔法長劍', '具有靈巧屬性的魔法長劍', 2)],
    'javelin-of-lightning|xdmg': [('該詞條都無法再使用', '該能力都無法再使用', 2)],
    'saddle-of-the-cavalier|xdmg': [('此詞條在你處於失能狀態期間失效', '此特性在你處於失能狀態期間失效', 2)],
    'staff-of-the-python|xdmg': [('再次使用法杖的詞條', '再次使用法杖的能力', 2)],
    'cauldron-of-rebirth|xdmg': [('此項詞條', '此項能力', 2)],
    'cloak-of-arachnida|xdmg': [('該詞條一經使用', '此能力一經使用', 2)],
    'hat-of-many-spells|xdmg': [('具有以下詞條', '具有以下特性', 2), ('再次使用此詞條', '再次使用此能力', 2)],
    'quarterstaff-of-the-acrobat|xdmg': [('以下額外詞條', '以下額外特性', 2), ('該詞條在你完成一次短或長休前無法再次使用', '該能力在你完成一次短或長休前無法再次使用', 2), ('具有投擲（30/120）詞條', '具有投擲（30/120）屬性', 2)],
    'ring-of-shooting-stars|xdmg': [('使用以下詞條', '使用以下特性', 2)],
    'rod-of-alertness|xdmg': [('具有以下詞條', '具有以下特性', 2), ('該詞條一經使用', '此能力一經使用', 2)],
    'rod-of-security|xdmg': [('該詞條被使用後', '此能力被使用後', 2), ('如同花費了1個生命值骰一般地恢復生命值', '如同花費了1個生命骰一般地恢復生命值', 2)],
    'shield-of-the-cavalier|xdmg': [('以下額外詞條', '以下額外特性', 2), ('此詞條一經使用', '此能力一經使用', 2)],
    'staff-of-power|xdmg': [('其他所有詞條', '其他所有特性', 2)],
    'staff-of-thunder-and-lightning|xdmg': [('以下額外詞條', '以下額外特性', 2), ('其中的某項詞條一經使用', '其中的某項能力一經使用', 2), ('電閃和雷鳴詞條', '電閃和雷鳴特性', 2), ('雷霆詞條的使用次數', '雷霆特性的使用次數', 2)],
    'thunderous-greatclub|xdmg': [('以下附加詞條', '以下附加特性', 2), ('這項詞條一經使用', '這項能力一經使用', 2)],
    'heward-s-handy-haversack|xdmg': [('一個附贈動作動作（由你選擇）', '一個附贈動作（由你選擇）', 2), ('揹包的每個袋子都容納有足夠其中需呼吸生物呼吸10除以該袋內呼吸生物的數量分鐘數的空氣', '揹包的每個袋子都含有足夠的空氣，供呼吸10分鐘，再除以袋內呼吸生物的數量', 2), ('星光位面', '星界位面', 4)],
    'portable-hole|xdmg': [('星光位面', '星界位面', 4)],
    'mirror-of-life-trapping|xdmg': [('星光位面', '星界位面', 4)],
    'sovereign-glue|xdmg': [('被粘在一起的東西就只能用萬溶劑、以太化之油或法術祈願術才能分開', '被粘在一起的東西就只能用萬溶劑、以太化之油，或施展祈願術，才能分開', 2)],
    'bag-of-beans|xdmg': [('任意麵數的骰子', '任意面數的骰子', 4), ('從地下爬出來併發起攻擊', '從地下爬出來並發起攻擊', 2)],
    'spell-scroll-level-7|xdmg': [('法術卷軸上的巫師法術可以被抄寫到法術書中', '法術卷軸上的法師法術可以被抄寫到法術書中', 2)],
    'rival-coin|xdmg': [('例如，一枚勁敵硬幣的一面可能是8，而另一面是8；或者一面是8，另一面是8。', '例如，一枚勁敵硬幣的一面可能是伊格薇爾伏，而另一面是莫登凱南；或者一面是Venger，另一面是提亞瑪特。', 2)],
    'candle-of-invocation|xdmg': [('"h":"另外，當你首次點亮祈神蠟燭時，你可以用它施展一次法術異界之門。這樣做會立刻摧毀這根蠟燭，而此法術所創造的傳送門會連線至某一特定的外層位面，由地城主選擇或擲以下表格決定","t":"1d100｜外層位面', '"h":"","t":"另外，當你首次點亮祈神蠟燭時，你可以用它施展一次法術異界之門。這樣做會立刻摧毀這根蠟燭，而此法術所創造的傳送門會連線至某一特定的外層位面，由地城主選擇或擲以下表格決定。 1d100｜外層位面', 1), ('另外，當你首次點亮祈神蠟燭時，你可以用它施展一次法術異界之門。這樣做會立刻摧毀這根蠟燭，而此法術所創造的傳送門會連線至某一特定的外層位面，由地城主選擇或擲以下表格決定：1d100｜外層位面', '另外，當你首次點亮祈神蠟燭時，你可以用它施展一次法術異界之門。這樣做會立刻摧毀這根蠟燭，而此法術所創造的傳送門會連線至某一特定的外層位面，由地城主選擇或擲以下表格決定。 1d100｜外層位面', 1)],
    'ring-of-elemental-command-air|xdmg': [('以下兩種詞條', '以下兩種特性', 2), ('額外詞條', '額外特性', 2)],
    'ring-of-elemental-command-earth|xdmg': [('以下兩種詞條', '以下兩種特性', 2), ('額外詞條', '額外特性', 2)],
    'ring-of-elemental-command-fire|xdmg': [('以下兩種詞條', '以下兩種特性', 2), ('額外詞條', '額外特性', 2)],
    'ring-of-elemental-command-water|xdmg': [('以下兩種詞條', '以下兩種特性', 2), ('額外詞條', '額外特性', 2)],
    'figurine-of-wondrous-power-bronze-griffon|xdmg': [('異能塑像的詞條', '異能塑像的特性', 2)],
    'figurine-of-wondrous-power-ebony-fly|xdmg': [('異能塑像的詞條', '異能塑像的特性', 2)],
    'figurine-of-wondrous-power-golden-lions|xdmg': [('異能塑像的詞條', '異能塑像的特性', 2)],
    'figurine-of-wondrous-power-ivory-goats|xdmg': [('異能塑像的詞條', '異能塑像的特性', 2)],
    'figurine-of-wondrous-power-marble-elephant|xdmg': [('異能塑像的詞條', '異能塑像的特性', 2)],
    'figurine-of-wondrous-power-onyx-dog|xdmg': [('異能塑像的詞條', '異能塑像的特性', 2)],
    'figurine-of-wondrous-power-serpentine-owl|xdmg': [('異能塑像的詞條', '異能塑像的特性', 2)],
    'figurine-of-wondrous-power-silver-raven|xdmg': [('異能塑像的詞條', '異能塑像的特性', 2)],
    'figurine-of-wondrous-power-obsidian-steed|xdmg': [('異能塑像的詞條', '異能塑像的特性', 2)],
})
# Magic-item name-restoration repairs, 2026-12-27 (third audit pass).
# Same cn tag-flattening defect as the Rival Coin: seven more items had a
# proper name reduced to "8". Pairings cross-checked against the 2024 DMG
# text on Roll20 / D&D Beyond / dnd2024.wikidot (the repo English file is
# flattened the same way and cannot serve as evidence):
# Vecna (Book of Vile Darkness, Eye/Hand of Vecna, Sword of Kas, Tome of
# the Stilled Tongue) = 維克那, the dominant in-file rendering (52x, incl.
# the items' own nameZh and later sentences of the same items); Iggwilv =
# 伊格薇爾伏 (site Demonomicon precedent); Tiamat = 提亞瑪特 (5Rtool
# precedent); Baba Yaga = 芭芭·雅嘎 (this item's own nameZh; 5Rtool's
# dominant form). The Eye/Hand lore paragraphs also carry a truncated
# 維克 for the same person and a 維克納 variant inside the three Vecna
# items; both are unified to 維克那 here. Wave's 法術無效結界 was audited
# and is NOT a defect: Wave grants Globe of Invulnerability, whose site
# spell name is 法術無效結界 (反魔法場 is Antimagic Field) -- do not
# "fix" it.
clarify_area_origin_records(item_zh, {
    'book-of-vile-darkness|xdmg': [('巫妖之神8撰寫了', '巫妖之神維克那撰寫了', 2)],
    'demonomicon-of-iggwilv|xdmg': [('由8撰寫', '由伊格薇爾伏撰寫', 2)],
    'eye-of-vecna|xdmg': [('8是一名強大的法師', '維克那是一名強大的法師', 2), ('擁有強大力量的維克依然畏懼死亡', '擁有強大力量的維克那依然畏懼死亡', 2), ('維克納', '維克那', 8)],
    'hand-of-vecna|xdmg': [('8是一名強大的法師', '維克那是一名強大的法師', 2), ('擁有強大力量的維克依然畏懼死亡', '擁有強大力量的維克那依然畏懼死亡', 2), ('維克納', '維克那', 4)],
    'sword-of-kas|xdmg': [('侍奉8的強大戰士', '侍奉維克那的強大戰士', 2), ('維克納', '維克那', 4)],
    'orb-of-dragonkind|xdmg': [('傳播8信仰', '傳播提亞瑪特信仰', 2), ('龍族神祇（如8）', '龍族神祇（如提亞瑪特）', 2)],
    'tome-of-the-stilled-tongue|xdmg': [('背叛了巫妖8的僕人', '背叛了巫妖維克那的僕人', 2)],
    'baba-yaga-s-dancing-broom|xdmg': [('至高妖精8精心製作了', '至高妖精芭芭·雅嘎精心製作了', 2)],
})
clarify_area_origin_records(creature_zh, {
    'gnoll-demoniac|xmm': [('鬣狗人以60呎內其可見的一點為源點，30呎立方區域內咒喚魔法黑暗', '鬣狗人在60呎內指定一個可見點，從該點向選定方向延伸的邊長30呎立方體內召喚魔法黑暗（指定點位於立方體的一個面）', 2)],
    'storm-giant|xmm': [('以500呎內風暴巨人可見一點為源點，半徑10呎、高40呎的柱狀區域內', '在500呎內指定風暴巨人可見的一點，作為圓柱頂面或底面的圓心；半徑10呎、高40呎的圓柱區域內', 2)],
    'elemental-cataclysm|xmm': [('以 150 呎內地面上一點為源點，90呎立方區域內', '在150呎內指定地面上的一點，從該點所在的一面延伸成邊長90呎的立方體範圍內', 2)],
})


# Fix only confirmed 2024 actor/template and duplicate-token errors. The matching
# pinned English Pounce and Spellcasting entries refer to their own dragon.
clarify_area_origin_records(creature_zh, {
    'adult-brass-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '黃銅龍移動至多等於其速度一半的距離', 2)],
    'adult-white-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '白龍移動至多等於其速度一半的距離', 2)],
    'shadow-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '幽影龍移動至多等於其速度一半的距離', 2)],
    'adult-copper-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '赤銅龍移動至多等於其速度一半的距離', 2), ('D20 檢定檢定', 'D20 檢定', 2)],
    'adult-bronze-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '青銅龍移動至多等於其速度一半的距離', 2)],
    'adult-green-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '綠龍移動至多等於其速度一半的距離', 2)],
    'adult-silver-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '銀龍移動至多等於其速度一半的距離', 2)],
    'adult-gold-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '金龍移動至多等於其速度一半的距離', 2)],
    'ancient-brass-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '黃銅龍移動至多等於其速度一半的距離', 2)],
    'ancient-white-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '白龍移動至多等於其速度一半的距離', 2)],
    'ancient-black-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '黑龍移動至多等於其速度一半的距離', 2)],
    'ancient-copper-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '赤銅龍移動至多等於其速度一半的距離', 2), ('D20 檢定檢定', 'D20 檢定', 2)],
    'ancient-bronze-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '青銅龍移動至多等於其速度一半的距離', 2)],
    'ancient-green-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '綠龍移動至多等於其速度一半的距離', 2)],
    'ancient-silver-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '銀龍移動至多等於其速度一半的距離', 2), ('紅龍施展以下一道法術', '銀龍施展以下一道法術', 2)],
    'ancient-gold-dragon|xmm': [('紅龍移動至多等於其速度一半的距離', '金龍移動至多等於其速度一半的距離', 2)],
    'aboleth|xmm': [('生物。。豁免', '生物。豁免', 2)],
})
clarify_area_origin_records(item_zh, {
    'cloak-of-billowing|xdmg': [('附贈動作動作', '附贈動作', 2)],
})

# Verified against 2024 Basic Rules / official Monster Manual reference:
# Adult Bronze Dragon Thunderclap: selected point within 90 ft, not 120.
# Gelatinous Cube Engulf: successful escape destination within 5 ft OF the cube.
clarify_area_origin_records(creature_zh, {
    'adult-bronze-dragon|xmm': [('以120呎內青銅龍可見一點為中心', '以青銅龍可見且距離青銅龍90呎內的一點為中心', 2)],
    'erinyes|xmm': [('魔繩離開罪魔身邊 5 +呎超過 1 小時', '魔繩距離罪魔至少5呎達1小時或更久', 2), ('優勢優勢', '優勢', 2)],
    'gelatinous-cube|xmm': [('豁免成功：受到一半傷害，且目標被移動至5呎內的一處未佔據空間中。若5呎內沒有未佔據空間，則目標的此次豁免改為失敗。', '豁免成功：目標僅受到一半傷害，並移動至距離方塊5呎內的一處未佔據空間。若距離方塊5呎內沒有未佔據空間，則目標此次豁免改為失敗。', 2), ('見泥怪立方特質','見泥怪方塊特質',1)],
})

# XDMG dimension and adjudication repairs verified against official Basic Rules
# and licensed 2024 Compendium Whelm. No English rules or mechanical data changed.
clarify_area_origin_records(item_zh, {
    'universal-solvent|xdmg': [('至多1呎立方的粘合劑', '至多1平方呎的粘合劑', 2)],
    'bag-of-holding|xdmg': [('從內部看，袋口約兩平方呎，深約4呎', '內部約為長2呎、寬2呎、深4呎', 2), ('在門扉周邊10呎球狀區域內', '在以傳送門為中心、半徑10呎的球狀區域內', 2)],
    'whelm|xdmg': [('位於你60呎內的每個你選擇的生物', '你選擇的每名距離撞擊點60呎內且位於地面上的生物', 2), ('一旦你施展任一項法術，直至次日黎明你都無法再次從中施展法術', '一旦你施展其中一道法術，那道法術直到次日黎明前都無法再次透過此武器施展', 2)],
})

out=REPO/"assets/data"
license_header="/* Traditional Chinese localized data: tjliqy/5etools-cn cn2.0, CC BY-NC-SA 4.0; OpenCC s2twp conversion. */\n"
(out/"magic-items-5r-zh.js").write_text(license_header+"window.ZIZI_5R_MAGIC_ITEMS_ZH=Object.freeze("+json.dumps(item_zh,ensure_ascii=False,separators=(",",":"))+");\n",encoding="utf-8")
(out/"creatures-5r-zh.js").write_text(license_header+"window.ZIZI_5R_CREATURES_ZH=Object.freeze("+json.dumps(creature_zh,ensure_ascii=False,separators=(",",":"))+");\n",encoding="utf-8")
# Reviewed material labels from the pinned English spell components (cost/consumption are canonical).
SUMMON_MATERIAL_LABELS={'Animate Dead': '一滴血、一塊肉、一撮骨粉', 'Awaken': '瑪瑙', 'Create Undead': '每具屍體一顆黑色縞瑪瑙（每顆最低價值如下）', 'Find Familiar': '燃香', 'Summon Aberration': '裝有醃漬觸手及眼球的鑲鉑金小瓶', 'Summon Beast': '裝有一根羽毛、一撮毛髮及一條魚尾的鍍金橡實', 'Summon Celestial': '聖物匣', 'Summon Construct': '帶鎖的箱子', 'Summon Dragon': '雕刻龍圖案的物件', 'Summon Elemental': '裝有空氣、石子、灰燼及水的鑲金小瓶', 'Summon Fey': '鍍金花朵', 'Summon Fiend': '沾血的小瓶', 'Summon Undead': '鍍金頭骨'}
reference_meta=load_js(out/"player-reference-5r-meta.js")
assert set(SUMMON_MATERIAL_LABELS)=={k for k,v in reference_meta["summonMaterials"].items() if v["hasMaterial"]}
meta={"source":"tjliqy/5etools-cn","sourceUrl":"https://github.com/tjliqy/5etools-cn","branch":"cn2.0","commit":CN_COMMIT,"license":"CC BY-NC-SA 4.0","items":len(item_zh),"creatures":len(creature_zh),"conversion":"OpenCC s2twp","canonicalEnglishUnchanged":True}
meta["summonMaterialLabels"]=SUMMON_MATERIAL_LABELS
(out/"player-reference-zh-meta.js").write_text("window.ZIZI_5R_PLAYER_REFERENCE_ZH_META=Object.freeze("+json.dumps(meta,ensure_ascii=False,separators=(",",":"))+");\n",encoding="utf-8")
print(json.dumps(meta,ensure_ascii=False,indent=2))
