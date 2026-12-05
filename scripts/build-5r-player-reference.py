
from pathlib import Path
import json,re,math,subprocess,os

REPO=Path(__file__).resolve().parents[1]
QA=Path(r"D:\Tools\zizi-ai-runtime\trpg-playercheet-qa")
UP=Path(os.environ.get("FIVETOOLS_SRC", str(QA/"5etools-v2.37.0")))
COMMIT="8c026b807fac21862a309379a0c3228a0683198b"
VERSION="v2.37.0"

def strip_tags(s):
    s=str(s or "").replace("{@h}","Hit: ").replace("{@m}","Miss: ")
    def repl(m):
        tag=m.group(1).lower(); parts=m.group(2).split("|")
        if tag=="dc": return "DC "+parts[0]
        if tag=="hit": return ("+" if parts and not parts[0].startswith(("+","-")) else "")+(parts[0] if parts else "")
        if tag in {"damage","dice","chance","scaledice","scaledamage"}: return parts[0] if parts else ""
        if tag=="recharge": return "Recharge "+(parts[0] if parts and parts[0] else "6")
        return parts[2] if len(parts)>=3 and parts[2] else parts[0] if parts else ""
    prev=None
    while prev!=s:
        prev=s
        s=re.sub(r"\{@([A-Za-z0-9]+)\s+([^{}]+)\}",repl,s)
    s=re.sub(r"\{@[^{}]*\}","",s)
    return re.sub(r"\s+"," ",s).strip()

def flat(v):
    out=[]
    if v is None:return out
    if isinstance(v,str):
        t=strip_tags(v)
        if t:out.append(t)
    elif isinstance(v,(int,float)):out.append(str(v))
    elif isinstance(v,list):
        for x in v:out.extend(flat(x))
    elif isinstance(v,dict):
        if v.get("type")=="table":
            cap=strip_tags(v.get("caption",""))
            if cap:out.append(cap+":")
            labs=[strip_tags(x) for x in v.get("colLabels",[])]
            if labs:out.append(" | ".join(labs))
            for row in v.get("rows",[]):
                if isinstance(row,list):out.append(" | ".join(" ".join(flat(c)) for c in row))
            return out
        name=strip_tags(v.get("name",""))
        if name:out.append(name+":")
        for k in ("entries","entry","items","headerEntries","footerEntries"):
            if k in v:out.extend(flat(v[k]))
    return [x for x in out if x]

def sections(v):
    lines=flat(v); out=[]; h=""; buf=[]
    for line in lines:
        if line.endswith(":") and len(line)<=100:
            if h or buf:out.append({"h":h,"t":" ".join(buf).strip()})
            h=line[:-1];buf=[]
        else:buf.append(line)
    if h or buf:out.append({"h":h,"t":" ".join(buf).strip()})
    return [x for x in out if x["h"] or x["t"]]

def typ(t):
    return t if isinstance(t,str) else str(t.get("type","")) if isinstance(t,dict) else ""

def swarm(t,name):
    return (isinstance(t,dict) and bool(t.get("swarmSize"))) or str(name).lower().startswith("swarm of ")

def crnum(v):
    if isinstance(v,dict):v=v.get("cr")
    if v is None:return None
    try:
        s=str(v)
        if "/" in s:
            a,b=s.split("/",1);return float(a)/float(b)
        return float(s)
    except:return None

def crtext(v):
    if isinstance(v,dict):return str(v.get("cr","—"))
    return str(v if v is not None else "—")

def speed(v):
    if not isinstance(v,dict):return {}
    out={}
    for k,x in v.items():
        if k=="canHover":continue
        if isinstance(x,(int,float)):out[k]=x
        elif isinstance(x,dict) and x.get("number") is not None:out[k]=x["number"]
        elif isinstance(x,str):
            m=re.search(r"\d+",x)
            if m:out[k]=int(m.group())
    return out

def ac(v):
    arr=v if isinstance(v,list) else [v]; out=[]
    for x in arr:
        if isinstance(x,(int,float)):out.append(str(x))
        elif isinstance(x,dict):
            if x.get("special"):out.append(strip_tags(x["special"]));continue
            z=str(x.get("ac",""))
            if x.get("from"):z+=" ("+", ".join(strip_tags(q) for q in x["from"])+")"
            if x.get("condition"):z+=" "+strip_tags(x["condition"])
            if z:out.append(z)
    return "; ".join(out)

def simple(v):
    if v is None:return ""
    if isinstance(v,str):return strip_tags(v)
    if isinstance(v,list):
        a=[]
        for x in v:
            if isinstance(x,str):a.append(strip_tags(x))
            elif isinstance(x,dict):a.append(strip_tags(x.get("note") or x.get("special") or x.get("name") or ""))
        return ", ".join(x for x in a if x)
    return strip_tags(v)


# Reviewed SRD 5.2.1 p.253 numeric weapons. Base stats remain in creator WEAPONS.
NUMERIC_WEAPON_BASE_ZH={
 "Battleaxe":"\u6230\u65a7","Blowgun":"\u5439\u7bad\u7b52","Club":"\u68cd\u68d2","Dagger":"\u5315\u9996",
 "Dart":"\u98db\u93e2","Flail":"\u9023\u67b7","Glaive":"\u9577\u67c4\u65a7","Greataxe":"\u5de8\u65a7",
 "Greatclub":"\u5de8\u68d2","Greatsword":"\u5de8\u528d","Halberd":"\u621f","Hand Crossbow":"\u624b\u5f29",
 "Handaxe":"\u624b\u65a7","Heavy Crossbow":"\u91cd\u5f29","Javelin":"\u6a19\u69cd","Lance":"\u9a0e\u69cd",
 "Light Crossbow":"\u8f15\u5f29","Light Hammer":"\u8f15\u9318","Longbow":"\u9577\u5f13","Longsword":"\u9577\u528d",
 "Mace":"\u91d8\u982d\u9318","Maul":"\u5de8\u9318","Morningstar":"\u6668\u661f","Musket":"\u706b\u69cd",
 "Pike":"\u9577\u69cd","Pistol":"\u624b\u69cd","Quarterstaff":"\u6728\u6756","Rapier":"\u523a\u528d",
 "Scimitar":"\u5f4e\u5200","Shortbow":"\u77ed\u5f13","Shortsword":"\u77ed\u528d","Sickle":"\u942e\u5200",
 "Sling":"\u6295\u77f3\u7d22","Spear":"\u77db","Trident":"\u4e09\u53c9\u621f","War Pick":"\u6230\u93ac",
 "Warhammer":"\u6230\u9318","Whip":"\u97ad"
}
def numeric_weapon_variants(up):
    base=json.loads((up/"data/items-base.json").read_text(encoding="utf-8"))["baseitem"]
    base=[b for b in base if b.get("source")=="XPHB" and b.get("weapon") is True]
    assert len(base)==38 and set(NUMERIC_WEAPON_BASE_ZH)=={b["name"] for b in base}
    assert all(b.get("srd52") is True and b.get("weaponCategory") in ("simple","martial") and b["type"] in ("M|XPHB","R|XPHB") for b in base)
    variants=json.loads((up/"data/magicvariants.json").read_text(encoding="utf-8"))["magicvariant"]
    result=[]
    for n,rarity in ((1,"uncommon"),(2,"rare"),(3,"very rare")):
        vv=[v for v in variants if v.get("name")==f"+{n} Weapon" and v.get("inherits",{}).get("source")=="XDMG"]
        assert len(vv)==1
        v=vv[0];i=v["inherits"]
        assert v["requires"]==[{"weapon":True}] and not v.get("excludes")
        assert i["srd52"] is True and i["rarity"]==rarity and i["bonusWeapon"]==f"+{n}" and not i.get("reqAttune")
        for b in base:
            title=f"+{n} "+b["name"]
            result.append({"id":re.sub(r"[^a-z0-9]+","-",title.lower()).strip("-")+"|xdmg",
                "name":title,"source":"XDMG","page":i["page"],"type":b["type"].split("|")[0],"rarity":rarity,
                "attunement":False,"attunementText":"","baseItem":b["name"].lower()+"|xphb","charges":None,"bonusAc":None,
                "bonusWeapon":f"+{n}","bonusSpellAttack":None,"bonusSpellSaveDc":None,
                "sections":[{"h":"","t":f"Attacks made using this weapon gain +{n} to both the attack roll and the damage roll."}],
                "variantRule":"numeric-weapon-srd521","baseNameZh":NUMERIC_WEAPON_BASE_ZH[b["name"]],
                "ruleSource":{"name":"SRD 5.2.1","page":253,"license":"CC BY 4.0","url":"https://www.dndbeyond.com/srd"}})
    assert len(result)==114 and len({x["id"] for x in result})==114
    return result
def numeric_weapon_zh(x):
    assert x["variantRule"]=="numeric-weapon-srd521" and x["bonusWeapon"] in ("+1","+2","+3")
    t=f"\u4f7f\u7528\u6b64\u9b54\u6cd5\u6b66\u5668\u653b\u64ca\u6642\uff0c\u653b\u64ca\u6aa2\u5b9a\u8207\u50b7\u5bb3\u64f2\u9ab0\u5404\u7372\u5f97 {x['bonusWeapon']} \u52a0\u503c\u3002"
    return {"nameZh":x["baseNameZh"]+" "+x["bonusWeapon"],"attunementTextZh":"","sectionsZh":[{"h":"","t":t}],"bodyZh":t}

# Individually reviewed SRD 5.2.1 p.210 / p.243; no additional base stats here.
NUMERIC_ARMOR_BASE_ZH={
 "Breastplate":"\u80f8\u7532","Chain Mail":"\u934a\u7532","Chain Shirt":"\u934a\u7532\u886b",
 "Half Plate Armor":"\u534a\u8eab\u677f\u7532","Hide Armor":"\u7378\u76ae\u7532","Leather Armor":"\u76ae\u7532",
 "Padded Armor":"\u896f\u588a\u7532","Plate Armor":"\u5168\u8eab\u677f\u7532","Ring Mail":"\u74b0\u7532",
 "Scale Mail":"\u9c57\u7532","Splint Armor":"\u677f\u689d\u7532","Studded Leather Armor":"\u9472\u91d8\u76ae\u7532",
 "Shield":"\u76fe\u724c"
}
def numeric_armor_variants(up):
    base=json.loads((up/"data/items-base.json").read_text(encoding="utf-8"))["baseitem"]
    base=[b for b in base if b.get("source")=="XPHB" and b["name"] in NUMERIC_ARMOR_BASE_ZH]
    assert len(base)==13 and all(b.get("srd52") is True for b in base)
    variants=json.loads((up/"data/magicvariants.json").read_text(encoding="utf-8"))["magicvariant"]
    result=[]
    for n in (1,2,3):
        for shield in (False,True):
            v=[v for v in variants if v.get("name")==f"+{n} "+("Shield (*)" if shield else "Armor") and v.get("inherits",{}).get("source")=="XDMG"]
            assert len(v)==1
            v=v[0];i=v["inherits"];rarity=("uncommon","rare","very rare")[n-1] if shield else ("rare","very rare","legendary")[n-1]
            assert i["srd52"] is True and i["rarity"]==rarity and i["bonusAc"]==f"+{n}" and not i.get("reqAttune")
            matches=[b for b in base if any(all(b.get(k)==val for k,val in req.items()) for req in v["requires"]) and not (v.get("excludes") and all(b.get(k)==val for k,val in v["excludes"].items()))]
            assert len(matches)==(1 if shield else 12)
            for b in matches:
                title=f"+{n} "+b["name"];typ=b["type"].split("|")[0]
                assert (typ=="S") if shield else typ in ("LA","MA","HA")
                rule=f"While holding this shield, gain +{n} AC in addition to its normal shield bonus." if shield else f"While wearing this armor, gain +{n} AC."
                result.append({"id":re.sub(r"[^a-z0-9]+","-",title.lower()).strip("-")+"|xdmg","name":title,
                    "source":"XDMG","page":i["page"],"type":typ,"rarity":rarity,"attunement":False,"attunementText":"",
                    "baseItem":b["name"].lower()+"|xphb","charges":None,"bonusAc":f"+{n}","bonusWeapon":None,
                    "bonusSpellAttack":None,"bonusSpellSaveDc":None,"sections":[{"h":"","t":rule}],
                    "variantRule":"numeric-armor-srd521","baseNameZh":NUMERIC_ARMOR_BASE_ZH[b["name"]],
                    "ruleSource":{"name":"SRD 5.2.1","page":243 if shield else 210,"license":"CC BY 4.0","url":"https://www.dndbeyond.com/srd"}})
    assert len(result)==39 and len({x["id"] for x in result})==39
    return result
def numeric_armor_zh(x):
    assert x["variantRule"]=="numeric-armor-srd521" and x["bonusAc"] in ("+1","+2","+3")
    bonus=x["bonusAc"]
    t=(f"\u6301\u7528\u6b64\u76fe\u724c\u6642\uff0c\u9664\u76fe\u724c\u539f\u6709\u7684\u8b77\u7532\u7b49\u7d1a\u52a0\u503c\u5916\uff0c\u984d\u5916\u7372\u5f97 {bonus} \u8b77\u7532\u7b49\u7d1a\u52a0\u503c\u3002" if x["type"]=="S" else f"\u7a7f\u8457\u6b64\u8b77\u7532\u6642\uff0c\u8b77\u7532\u7b49\u7d1a\u7372\u5f97 {bonus} \u52a0\u503c\u3002")
    return {"nameZh":x["baseNameZh"]+" "+bonus,"attunementTextZh":"","sectionsZh":[{"h":"","t":t}],"bodyZh":t}


# SRD 5.2.1 p.209. Single pieces, not bundles; no exotic non-reviewed ammunition.
NUMERIC_AMMO_BASE_ZH={"Arrow":"\u7bad","Bolt":"\u5f29\u77e2","Firearm Bullet":"\u706b\u5668\u5f48\u4e38","Needle":"\u5439\u91dd","Sling Bullet":"\u6295\u77f3\u7d22\u5f48\u4e38"}
def numeric_ammo_variants(up):
    bases=json.loads((up/"data/items-base.json").read_text(encoding="utf-8"))["baseitem"]
    bases=[b for b in bases if b.get("source")=="XPHB" and b["name"] in NUMERIC_AMMO_BASE_ZH]
    assert len(bases)==5 and all(b["type"]=="A|XPHB" and b.get("srd52") is True for b in bases)
    variants=json.loads((up/"data/magicvariants.json").read_text(encoding="utf-8"))["magicvariant"]
    result=[]
    for n,rarity in ((1,"uncommon"),(2,"rare"),(3,"very rare")):
        v=[x for x in variants if x.get("name")==f"+{n} Ammunition" and x.get("inherits",{}).get("source")=="XDMG"]
        assert len(v)==1 and {"type":"A|XPHB"} in v[0]["requires"]
        i=v[0]["inherits"];assert i["srd52"] is True and i["rarity"]==rarity and i["bonusWeapon"]==f"+{n}" and not i.get("reqAttune")
        for b in bases:
            title=f"+{n} "+b["name"]
            rule=f"An attack using this single piece of ammunition gains +{n} to its attack and damage rolls. A hit ends its magic. It is commonly acquired in lots of 10 or 20; ten pieces have the value of a potion of the same rarity."
            result.append({"id":re.sub(r"[^a-z0-9]+","-",title.lower()).strip("-")+"|xdmg","name":title,"source":"XDMG","page":i["page"],"type":"A","rarity":rarity,"attunement":False,"attunementText":"","baseItem":b["name"].lower()+"|xphb","charges":None,"bonusAc":None,"bonusWeapon":f"+{n}","bonusSpellAttack":None,"bonusSpellSaveDc":None,"sections":[{"h":"","t":rule}],"variantRule":"numeric-ammo-srd521","baseNameZh":NUMERIC_AMMO_BASE_ZH[b["name"]],"unitWeightLb":b["weight"],"ruleSource":{"name":"SRD 5.2.1","page":209,"license":"CC BY 4.0","url":"https://www.dndbeyond.com/srd"}})
    assert len(result)==15 and len({x["id"] for x in result})==15
    return result
def numeric_ammo_zh(x):
    n=x["bonusWeapon"]
    t=f"\u4f7f\u7528\u6b64\u55ae\u767c\u9b54\u6cd5\u5f48\u85e5\u9032\u884c\u653b\u64ca\u6642\uff0c\u653b\u64ca\u6aa2\u5b9a\u8207\u50b7\u5bb3\u64f2\u9ab0\u5404\u7372\u5f97 {n} \u52a0\u503c\u3002\u547d\u4e2d\u5f8c\u6b64\u767c\u5f48\u85e5\u4e0d\u518d\u5177\u6709\u9b54\u6cd5\u3002\u901a\u5e38\u4ee5 10 \u6216 20 \u767c\u70ba\u4e00\u7d44\u53d6\u5f97\u6216\u8cfc\u8cb7\uff1b10 \u767c\u50f9\u503c\u76f8\u7576\u65bc\u540c\u7a00\u6709\u5ea6\u7684\u85e5\u6c34\u3002"
    return {"nameZh":x["baseNameZh"]+" "+n,"attunementTextZh":"","sectionsZh":[{"h":"","t":t}],"bodyZh":t}


# SRD 5.2.1 pp.209, 220, 231. Explicit family constraints, shared base armor registry.
SPECIAL_ARMOR_RULES={
 "Adamantine Armor":("Adamantine","adamantine","uncommon",209,8,None,
    "While worn, this armor turns Critical Hits against the wearer into normal hits."),
 "Mithral Armor":("Mithral","mithral","uncommon",231,8,None,
    "This armor is light and flexible enough to wear beneath ordinary clothes. It removes its normal Strength requirement and its normal Disadvantage on Dexterity (Stealth) checks."),
 "Elven Chain":("Elven","elven","rare",220,2,"+1",
    "While wearing this armor, gain +1 AC and count as trained with this particular armor, even without Medium or Heavy armor training.")
}
def special_armor_variants(up):
    base=json.loads((up/"data/items-base.json").read_text(encoding="utf-8"))["baseitem"]
    base=[b for b in base if b.get("source")=="XPHB" and b["name"] in NUMERIC_ARMOR_BASE_ZH]
    variants=json.loads((up/"data/magicvariants.json").read_text(encoding="utf-8"))["magicvariant"]
    result=[]
    for family,(prefix,mode,rarity,page,count,bonus,rule) in SPECIAL_ARMOR_RULES.items():
        v=[v for v in variants if v.get("name")==family and v.get("inherits",{}).get("source")=="XDMG"]
        assert len(v)==1
        v=v[0];i=v["inherits"]
        assert i["srd52"] is True and i["rarity"]==rarity and i.get("bonusAc")==bonus and not i.get("reqAttune")
        matches=[b for b in base if any(all(b.get(k)==val for k,val in req.items()) for req in v["requires"]) and not (v.get("excludes") and all(b.get(k)==val for k,val in v["excludes"].items()))]
        assert len(matches)==count and all(b.get("srd52") is True and b["type"] in ("MA|XPHB","HA|XPHB") and b["name"]!="Hide Armor" for b in matches)
        for b in matches:
            title=prefix+" "+b["name"]
            result.append({"id":re.sub(r"[^a-z0-9]+","-",title.lower()).strip("-")+"|xdmg","name":title,"source":"XDMG","page":i["page"],"type":b["type"].split("|")[0],"rarity":rarity,"attunement":False,"attunementText":"","baseItem":b["name"].lower()+"|xphb","charges":None,"bonusAc":bonus,"bonusWeapon":None,"bonusSpellAttack":None,"bonusSpellSaveDc":None,"sections":[{"h":"","t":rule}],"variantRule":"special-armor-srd521","armorMode":mode,"baseNameZh":NUMERIC_ARMOR_BASE_ZH[b["name"]],"ruleSource":{"name":"SRD 5.2.1","page":page,"license":"CC BY 4.0","url":"https://www.dndbeyond.com/srd"}})
    assert len(result)==18 and len({x["id"] for x in result})==18
    return result
def special_armor_zh(x):
    mode=x["armorMode"]
    prefix={"adamantine":"\u7cbe\u91d1","mithral":"\u79d8\u9280","elven":"\u7cbe\u9748"}[mode]
    t={
     "adamantine":"\u7a7f\u8457\u6b64\u8b77\u7532\u6642\uff0c\u5c0d\u4f60\u9020\u6210\u7684\u4efb\u4f55\u91cd\u64ca\u6539\u70ba\u666e\u901a\u547d\u4e2d\u3002",
     "mithral":"\u6b64\u8b77\u7532\u8f15\u76c8\u4e14\u67d4\u97cc\uff0c\u53ef\u7a7f\u5728\u666e\u901a\u8863\u7269\u4e0b\u65b9\u3002\u82e5\u539f\u672c\u6709\u529b\u91cf\u9700\u6c42\uff0c\u6216\u4f7f\u654f\u6377\uff08\u96b1\u533f\uff09\u6aa2\u5b9a\u5177\u6709\u52a3\u52e2\uff0c\u6b64\u7248\u672c\u7686\u4e0d\u5177\u6709\u8a72\u9650\u5236\u3002",
     "elven":"\u7a7f\u8457\u6b64\u8b77\u7532\u6642\uff0c\u8b77\u7532\u7b49\u7d1a\u7372\u5f97 +1 \u52a0\u503c\u3002\u5373\u4f7f\u672a\u53d7\u904e\u4e2d\u7532\u6216\u91cd\u7532\u8a13\u7df4\uff0c\u4f60\u4ecd\u8996\u70ba\u5df2\u53d7\u904e\u9019\u4ef6\u8b77\u7532\u7684\u8a13\u7df4\u3002"
    }[mode]
    return {"nameZh":prefix+x["baseNameZh"],"attunementTextZh":"","sectionsZh":[{"h":"","t":t}],"bodyZh":t}


def main():
    head=subprocess.run(["git","rev-parse","HEAD"],cwd=UP,capture_output=True,text=True,check=True).stdout.strip()
    if head!=COMMIT:raise SystemExit(f"upstream pin mismatch {head}")
    items=json.loads((UP/"data/items.json").read_text(encoding="utf-8"))["item"]
    xdmg=[x for x in items if x.get("source")=="XDMG"]
    magic=[]
    for x in xdmg:
        if x.get("rarity") in (None,"none"):continue
        magic.append({
            "id":re.sub(r"[^a-z0-9]+","-",x["name"].lower()).strip("-")+"|xdmg",
            "name":x["name"],"source":"XDMG","page":x.get("page"),
            "type":str(x.get("type","")).split("|")[0] or ("wondrous" if x.get("wondrous") else "item"),
            "rarity":x.get("rarity"),"attunement":bool(x.get("reqAttune")),
            "attunementText":strip_tags(x.get("reqAttune","")) if isinstance(x.get("reqAttune"),str) else "",
            "baseItem":strip_tags(x.get("baseItem","")),"charges":x.get("charges"),
            "bonusAc":x.get("bonusAc"),"bonusWeapon":x.get("bonusWeapon"),
            "bonusSpellAttack":x.get("bonusSpellAttack"),"bonusSpellSaveDc":x.get("bonusSpellSaveDc"),
            "sections":sections(x.get("entries",[]))
        })
    base_magic_count=len(magic)
    weapons=numeric_weapon_variants(UP)
    armor=numeric_armor_variants(UP)
    ammo=numeric_ammo_variants(UP)
    special_armor=special_armor_variants(UP)
    variants=weapons+armor+ammo+special_armor
    assert not ({x["id"] for x in magic}&{x["id"] for x in variants})
    magic.extend(variants)
    magic.sort(key=lambda z:(z["rarity"],z["name"]))

    mons=[]
    for fn in ("bestiary-xmm.json","bestiary-xphb.json","bestiary-xdmg.json"):
        mons.extend(json.loads((UP/"data/bestiary"/fn).read_text(encoding="utf-8"))["monster"])
    spells=json.loads((UP/"data/spells/spells-xphb.json").read_text(encoding="utf-8"))["spell"]
    refmap={}
    for sp in spells:
        blob=json.dumps(sp.get("entries",[]),ensure_ascii=False)
        for m in re.finditer(r"\{@creature\s+([^}|]+)(?:\|([^}|]+))?(?:\|([^}]+))?\}",blob):
            refmap.setdefault((m.group(1),m.group(2) or "XMM"),[]).append(sp["name"])
    rank={"T":0,"S":1,"M":2,"L":3,"H":4,"G":5}
    creatures=[]
    for x in mons:
        src=x.get("source"); tt=typ(x.get("type")); isbeast=tt=="beast"; isswarm=swarm(x.get("type"),x.get("name",""))
        c=crnum(x.get("cr")); spd=speed(x.get("speed")); fly=bool(spd.get("fly"))
        sizes=x.get("size") or [];sizes=sizes if isinstance(sizes,list) else [sizes]
        wb=None
        if isbeast and not isswarm and c is not None:
            if c<=0.25 and not fly:wb=2
            elif c<=0.5 and not fly:wb=4
            elif c<=1:wb=8
        wm=None
        if isbeast and not isswarm and c is not None:
            wm=max(3,int(math.ceil(c*3-1e-9)))
            if fly:wm=max(8,wm)
            if wm>20:wm=None
        mount=isbeast and not isswarm and any(rank.get(s,-1)>=3 for s in sizes) and bool(spd.get("walk"))
        hp=x.get("hp") if isinstance(x.get("hp"),dict) else {}
        creatures.append({
            "id":re.sub(r"[^a-z0-9]+","-",x["name"].lower()).strip("-")+"|"+src.lower(),
            "name":x["name"],"source":src,"page":x.get("page"),"sizeCodes":sizes,"size":"/".join(sizes),
            "type":tt,"cr":crtext(x.get("cr")),"crValue":c,"ac":ac(x.get("ac")),
            "hp":hp.get("average"),"hpFormula":hp.get("formula",""),"hpSpecial":strip_tags(hp.get("special","")),
            "speed":spd,"str":x.get("str"),"dex":x.get("dex"),"con":x.get("con"),"int":x.get("int"),"wis":x.get("wis"),"cha":x.get("cha"),
            "save":x.get("save") or {},"skill":x.get("skill") or {},
            "vulnerable":simple(x.get("vulnerable")),"resist":simple(x.get("resist")),"immune":simple(x.get("immune")),
            "conditionImmune":simple(x.get("conditionImmune")),"senses":simple(x.get("senses")),"passive":x.get("passive"),
            "languages":simple(x.get("languages")),"familiar":bool(x.get("familiar")),"summonedBySpell":strip_tags(x.get("summonedBySpell","")),
            "summonedByClass":strip_tags(x.get("summonedByClass","")),"spellRefs":refmap.get((x["name"],src),[]),"isBeast":isbeast,"isSwarm":isswarm,"hasFly":fly,
            "wildBaseMin":wb,"wildMoonMin":wm,"mountCandidate":mount,
            "traits":sections(x.get("trait",[])),"spellcasting":sections(x.get("spellcasting",[])),
            "actions":sections(x.get("action",[])),"bonus":sections(x.get("bonus",[])),"reactions":sections(x.get("reaction",[])),"legendary":sections(x.get("legendary",[]))
        })
    creatures.sort(key=lambda z:(z["source"],99 if z["crValue"] is None else z["crValue"],z["name"]))
    meta={"upstream":"5etools-mirror-3/5etools-src","version":VERSION,"commit":COMMIT,
          "rawXDMGItems":len(xdmg),"magicItems":len(magic),"baseMagicItems":base_magic_count,"srdNumericWeaponVariants":len(weapons),"srdNumericArmorVariants":len(armor),"srdNumericAmmoVariants":len(ammo),"srdSpecialArmorVariants":len(special_armor),
          "creatures":{"XMM":sum(x["source"]=="XMM" for x in creatures),"XPHB":sum(x["source"]=="XPHB" for x in creatures),"XDMG":sum(x["source"]=="XDMG" for x in creatures)},
          "playerCategories":{"summonedBySpell":sum(bool(x["summonedBySpell"]) for x in creatures),"summonedByClass":sum(bool(x["summonedByClass"]) for x in creatures),
                              "familiar":sum(x["familiar"] for x in creatures),"spellRefs":sum(bool(x["spellRefs"]) for x in creatures),
                              "wildBase":sum(x["wildBaseMin"] is not None for x in creatures),"wildMoon":sum(x["wildMoonMin"] is not None for x in creatures),
                              "mountCandidate":sum(x["mountCandidate"] for x in creatures)}}
    d=REPO/"assets/data"
    (d/"magic-items-5r.js").write_text("window.ZIZI_5R_MAGIC_ITEMS=Object.freeze("+json.dumps(magic,ensure_ascii=False,separators=(",",":"))+");\n",encoding="utf-8")
    (d/"creatures-5r.js").write_text("window.ZIZI_5R_CREATURES=Object.freeze("+json.dumps(creatures,ensure_ascii=False,separators=(",",":"))+");\n",encoding="utf-8")
    (d/"player-reference-5r-meta.js").write_text("window.ZIZI_5R_PLAYER_REFERENCE_META=Object.freeze("+json.dumps(meta,ensure_ascii=False,separators=(",",":"))+");\n",encoding="utf-8")
    print(json.dumps(meta,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
