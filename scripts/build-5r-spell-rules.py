import json,re,html,hashlib,sys
from pathlib import Path
from opencc import OpenCC

ROOT=Path(__file__).resolve().parents[1]
SRC=Path(r"D:\Tools\zizi-ai-runtime\trpg-playercheet-qa\5rtools-2024\data__spells__spells-phb2024.json")
PINNED_SHA256="9a45afaea0ad571011fb80b7af80c17a2aa1d321d39c4cb96dbf2d73f43ad0ea"
# Source-verified PHB2024 tables already shipped in the canonical corpus.
# Gate the exact pinned table shape; never invent rule rows or expand to other spells.
VERIFIED_TABLE_ROWS={
    "augury":4,"confusion":4,"control-weather":16,"creation":5,
    "divine-word":4,"prismatic-spray":8,"prismatic-wall":7,
    "reincarnate":5,"scrying":6,"teleport":6,
}
OUT=ROOT/"assets"/"data"/"spell-rules-2024.js"
cc=OpenCC("s2twp")

def flat(x,include_tables=True):
    if isinstance(x,str): return [x]
    if isinstance(x,list):
        out=[]
        for i in x: out+=flat(i,include_tables)
        return out
    if isinstance(x,dict):
        out=[]
        if x.get("name"): out.append(str(x["name"])+"：")
        # For this scoped PR, preserve the Augury omens rows.
        # Other table-bearing spells require separate semantic review, not
        # silent broad changes to existing full-rule projections.
        if include_tables and isinstance(x.get("rows"),list):
            # Preserve explicit table captions and each row's mechanical meaning.
            if x.get("caption") and x.get("caption")!="\u9884\u5146":out.append(chr(0x3010)+str(x["caption"])+chr(0x3011))
            labels=x.get("colLabels") or []
            for row in x["rows"]:
                cells=row.get("row") if isinstance(row,dict) and "row" in row else row
                if isinstance(cells,list):
                    parts=[" ".join(flat(cell,include_tables)).strip() for cell in cells]
                    if x.get("caption")=="\u9884\u5146":out.append(chr(0xff1a).join(part for part in parts if part))
                    elif len(parts)==4 and len(labels)==4:
                        out.append(parts[0]+chr(0xff1a)+parts[1]+chr(0xff1b)+parts[2]+chr(0xff1a)+parts[3])
                    elif len(parts)==5 and len(labels)==5:
                        out.append(chr(0xff1b).join(str(label)+chr(0xff1a)+part for label,part in zip(labels,parts)))
                    else:out.append(chr(0xff1a).join(part for part in parts if part))
                else:out+=flat(cells,include_tables)
        for k in ("entry","entries","items"):
            if k in x: out+=flat(x[k],include_tables)
        return out
    return []

def table_row_count(x):
    if isinstance(x,list): return sum(table_row_count(item) for item in x)
    if not isinstance(x,dict): return 0
    rows=x.get("rows")
    own=len(rows) if isinstance(rows,list) else 0
    return own+sum(table_row_count(value) for key,value in x.items() if key!="rows")

# Exact 2024 source-only repairs for already verified live canonical mechanics:
# Prismatic Wall >= 25 Cold / >=60 Force / >=25 Fire;
# Reincarnate new body (2024, not 2014 new adult body);
# Scrying firsthand means met the target; Teleport 2d12 miles.
# Every replacement carries source context and must occur once or fail closed.
VERIFIED_POST66_REPAIRS={
    'cone-of-cold': [('以你為源點的60呎錐狀區域內的每名生物', '寒氣從你所在位置向選定方向延伸成長60呎的錐形，最遠端寬60呎。範圍內每名生物（包含友軍，除非你選擇包含自身所在位置，否則不包含你）'), ],
    'bigbys-hand': [('以其所處空間為源點發出攻擊或其他效應', '從巨手所佔空間發出的攻擊或其他效應'), ],
    'web': [('蛛網覆蓋以該點為源點的 20 呎立方區域', '蛛網從指定點向選定方向延伸，形成邊長20呎的立方體（指定點位於立方體的一個面，水平放置時為4×4格）'), ],
    'calm-emotions': [('你指定施法距離內一點，以該點為源點半徑20呎球狀區域內的每個類人生物', '你指定施法距離內的一點，以該點為中心形成半徑20呎（直徑40呎）的球形範圍。區域內每個類人生物'), ],
    # 2024 PHB / SRD 5.2.1 geometry and timing clarification, 2026-12-23.
    # https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary
    # https://www.dndbeyond.com/sources/dnd/br-2024/spell-descriptions
    'thunderwave': [('你施放出一道雷鳴能量。在以你為源點15呎立方區域內的每名生物必須進行一次體質豁免。豁免失敗者將受到2d8點雷鳴傷害，並被向遠離你的方向推離10呎。豁免成功則只受一半傷害。 此外，所有完全位於該區域內且未被固定住的物件都將被推離10呎。該法術還會發出距你300呎內都能聽見的雷霆巨響。 升環施法：使用的法術位每比一環高一環，傷害就提高1d8。', '你朝選定的方向釋放雷鳴能量，形成邊長15呎的立方體（水平放置時為3×3格）。你位於立方體的一個面上，而不是中心；除非你選擇讓自身所在位置也受影響，否則不包含自己。 範圍內每名生物（包含友軍）必須進行一次體質豁免。豁免失敗者受到2d8點雷鳴傷害，並被向遠離你的方向推離10呎。豁免成功者受到一半傷害，不被推離。 完全位於範圍內且未被固定的物件也會被向遠離你的方向推離10呎。距你300呎內可以聽見雷鳴聲。 升環施法：每比1環高1環，傷害增加1d8。')],
    'arms-of-hadar': [('你祈喚哈達的力量，讓觸鬚從你身上蔓延而出。以你為源點的10呎光環區域內，每個生物都必須進行一次力量豁免。豁免失敗的生物將受到2d6點黯蝕傷害，並其直到下一回合前都無法執行反應。豁免成功的生物僅受到一半傷害。 升環施法：你使用的法術位每比一環高一環，法術的傷害就增加1d6點。', '你祈喚哈達的力量，讓觸鬚從身上蔓延而出。光環從你所佔空間向四周延伸10呎，除非你選擇讓自身所在位置也受影響，否則不包含自己。範圍內每名生物（包含友軍）必須進行一次力量豁免。豁免失敗者受到2d6點黯蝕傷害，且直到其下一回合開始前無法執行反應。豁免成功者僅受到一半傷害。 升環施法：每比1環高1環，傷害增加1d6。')],
    'burning-hands': [('你向前噴射出一片火焰。處於15呎錐狀區域內的生物必須進行一次敏捷豁免。豁免失敗者受到3d6火焰傷害，豁免成功者受到一半傷害。 在此錐狀區域內的未被著裝或攜帶的易燃物件會開始燃燒。 升環施法：你使用的法術位每比一環高一環，此法術的傷害就會提升1d6。', '你朝選定方向噴射火焰，形成長15呎的錐形範圍（從你所在位置向外逐漸變寬，最遠端寬15呎）。除非你選擇讓自身所在位置也受影響，否則不包含自己。範圍內每名生物（包含友軍）必須進行一次敏捷豁免。豁免失敗者受到3d6火焰傷害，豁免成功者受到一半傷害。 在此錐狀區域內的未被著裝或攜帶的易燃物件會開始燃燒。 升環施法：你使用的法術位每比一環高一環，此法術的傷害就會提升1d6。')],
    'color-spray': [('你射出一道炫目的閃耀彩光。以你為源點的15呎錐狀區域內的每個生物必須成功透過一次體質豁免，否則陷入目盲狀態，持續至下個你的回合結束。', '你朝選定方向射出閃耀彩光，形成長15呎的錐形範圍（從你所在位置向外逐漸變寬，最遠端寬15呎）。除非你選擇讓自身所在位置也受影響，否則不包含自己。範圍內每名生物（包含友軍）必須成功透過一次體質豁免，否則陷入目盲狀態，持續至你下一回合結束。')],
    'create-or-destroy-water': [('你選擇其一執行： 造水術： 你在施法距離內一個開啟的容器中創造至多10加侖乾淨的水。作為另一種選項，你使施法距離內一處30呎的立方區域降下雨水並澆滅區域內不受遮蓋的火焰。 枯水術： 你使施法距離內一個開啟的容器裡至多10加侖水枯竭不見。作為另一種選項，你使施法距離內一片30呎立方區域的濃霧消失不見。 升環施法：使用的法術位每比一環高一環，法術就多創造或多枯竭10加侖額外的水分，另一種選項能影響的立方區域邊長增加5呎。', '你選擇其一執行： 造水術： 你在施法距離內一個開啟的容器中創造至多10加侖乾淨的水。作為另一種選項，你使施法距離內一處邊長30呎的立方體（水平放置時為6×6格）降下雨水並澆滅區域內不受遮蓋的火焰。 枯水術： 你使施法距離內一個開啟的容器裡至多10加侖水枯竭不見。作為另一種選項，你使施法距離內一處邊長30呎的立方體（水平放置時為6×6格）的濃霧消失不見。 升環施法：使用的法術位每比一環高一環，法術就多創造或多枯竭10加侖額外的水分，另一種選項能影響的立方區域邊長增加5呎。')],
    'entangle': [('纏繞的植物在施法距離內從20呎方狀區域地面中破土而出。在法術持續時間內，這片被植物覆蓋的區域變為困難地形。法術結束時，這些植物會消失。 在你施展法術時，該區域內的生物（除你之外）必須成功於一次力量豁免，否則陷入束縛狀態，直到法術終止。一名因此被束縛的生物可以用其動作進行一次力量（運動）檢定對抗該法術的豁免DC。檢定成功則成功擺脫纏繞在其身上的藤蔓並不再被其束縛。', '纏繞的植物在施法距離內從邊長20呎的正方形地面（4×4格）中破土而出。在法術持續時間內，這片被植物覆蓋的區域變為困難地形。法術結束時，這些植物會消失。 只在施法當下，該區域內的生物（除你之外，包含友軍）必須成功於一次力量豁免，否則陷入束縛狀態，直到法術終止。一名因此被束縛的生物可以用其動作進行一次力量（運動）檢定對抗該法術的豁免DC。檢定成功則成功擺脫纏繞在其身上的藤蔓並不再被其束縛。')],
    'faerie-fire': [('施法距離內一處20呎立方區域內每個物件的輪廓都將被藍色、綠色、或紫色的光芒所勾勒（顏色由你指定）。區域內的生物則必須進行一次敏捷豁免，豁免失敗時也會被彩色光芒勾勒出輪廓。受術物件和生物在法術持續時間內發出10呎半徑的微光光照。 受術生物或物件無法受益於隱形狀態，且任何能看見他們的攻擊者對其發動的攻擊檢定具有優勢。', '施法距離內一處邊長20呎的立方體（水平放置時為4×4格）內每個物件的輪廓都將被藍色、綠色、或紫色的光芒所勾勒（顏色由你指定）。區域內每名生物（包含友軍）則必須進行一次敏捷豁免，豁免失敗時也會被彩色光芒勾勒出輪廓。受術物件和生物在法術持續時間內發出10呎半徑的微光光照。 受術生物或物件無法受益於隱形狀態，且任何能看見他們的攻擊者對其發動的攻擊檢定具有優勢。')],
    'fog-cloud': [('你以施法距離內一點為中心創造一片半徑20呎的球狀濃霧。球狀區域被重度遮蔽。濃霧持續至法術持續時間結束，被強風（比如造風術Gust of Wind創造的風）吹散時法術也將提前結束。 升環施法：使用的法術位每比一環高一環，濃霧的半徑就增加20呎。', '你以施法距離內一點為中心創造一片半徑20呎（直徑40呎）的球狀濃霧。球狀區域被重度遮蔽。濃霧持續至法術持續時間結束，被強風（比如造風術Gust of Wind創造的風）吹散時法術也將提前結束。 升環施法：使用的法術位每比一環高一環，濃霧的半徑就增加20呎。')],
    'grease': [('你在施法距離內指定一點，光滑的不可燃油脂以該點為中心覆蓋一處10呎的方狀區域。在法術持續時間內。該區域變為困難地形。 油脂出現時，站在其範圍內的每個生物必須成功透過一次敏捷豁免，否則陷入倒地狀態。進入該區域或在區域內結束其回合的生物也必須進行該敏捷豁免，豁免失敗則陷入倒地。', '你在施法距離內指定一點，光滑的不可燃油脂以該點為中心覆蓋邊長10呎的正方形地面（2×2格）。在法術持續時間內，該區域變為困難地形。 油脂出現時，站在其範圍內的每名生物（包含友軍與你自己）必須成功透過一次敏捷豁免，否則陷入倒地狀態。進入該區域或在區域內結束其回合的生物也必須進行該敏捷豁免，豁免失敗則陷入倒地。')],
    'hail-of-thorns': [('當你攻擊命中生物時，法術會從你的遠端武器或彈藥中創造出棘刺，並形成一片棘刺之雨。目標和在目標周圍5呎內每個生物必須進行一次敏捷豁免檢定，豁免失敗者將受到1d10點穿刺傷害，豁免成功則受到一半傷害。 升環施法：使用的法術位每比一環高一環，此法術的傷害就增加1d10。', '當你攻擊命中生物時，法術會從你的遠端武器或彈藥中創造出棘刺，並形成一片棘刺之雨。原本被命中的目標，以及以該目標為基準的5呎內每名其他生物（包含友軍）必須進行一次敏捷豁免檢定，豁免失敗者將受到1d10點穿刺傷害，豁免成功則受到一半傷害。 升環施法：使用的法術位每比一環高一環，此法術的傷害就增加1d10。')],
    'ice-knife': [('你製造出一塊冰晶裂片，並將它射向施法距離內的一個生物。你對目標進行一次遠端法術攻擊。若擊中，目標受到1d10點穿刺傷害。無論擊中與否，裂片都會在那之後立刻爆裂。攻擊目標和其5呎範圍內的每名生物都必須透過一次敏捷豁免檢定，否則將受到2d6點寒冷傷害。 升環施法：你使用的法術位每比一環高一環，寒冷傷害就增加1d6。', '你製造出一塊冰晶裂片，並將它射向施法距離內的一個生物。你對目標進行一次遠端法術攻擊。若擊中，目標受到1d10點穿刺傷害。無論命中或未命中，冰晶都會立刻爆裂。原目標與原目標5呎內每名其他生物（包含友軍）必須進行一次敏捷豁免。豁免失敗者受到2d6點寒冷傷害，豁免成功則不受寒冷傷害。 升環施法：你使用的法術位每比一環高一環，寒冷傷害就增加1d6。')],
    'purify-food-and-drink': [('以施法距離內一點為中心，你移除半徑5呎球狀區域內非魔法食物與飲品中的毒素和腐敗。', '以施法距離內一點為中心，你移除半徑5呎（直徑10呎）的球狀區域內非魔法食物與飲品中的毒素和腐敗。')],
    'silent-image': [('你創造一個影像，其形象來自一個大小不超過邊長15呎立方體的物件，生物或其他的可視現象。影像出現在施法距離內的一處位置並在法術持續時間內持續存在。該影像是純粹的視覺影像；它不會被聽覺，嗅覺或其他感官感受到。 你可以使用魔法動作將影像移動到施法距離內的另一個位置。影像改變位置時，你可以改變影像的外觀使其移動得更自然。例如，如果你創造了一生物的影像並移動它，則你可以改變影像，使它看起來就像是在走路。 由於影像無法被碰到，任何與該影像進行的物理互動都會暴露其幻象的本質。一個生物使用研究動作調查影像時，它可以進行一次對抗法術豁免DC的智力（調查）檢定。辨出幻象的生物可以看破該影像，在該生物看來會透過影像看到其背後的事物。', '你創造一個物件、生物或其他可視現象的影像，整個影像必須容納在長、寬、高均不超過15呎的立方體內。影像出現在施法距離內的一處位置並在法術持續時間內持續存在。該影像是純粹的視覺影像；它不會被聽覺，嗅覺或其他感官感受到。 你可以使用魔法動作將影像移動到施法距離內的另一個位置。影像改變位置時，你可以改變影像的外觀使其移動得更自然。例如，如果你創造了一生物的影像並移動它，則你可以改變影像，使它看起來就像是在走路。 由於影像無法被碰到，任何與該影像進行的物理互動都會暴露其幻象的本質。一個生物使用研究動作調查影像時，它可以進行一次對抗法術豁免DC的智力（調查）檢定。辨出幻象的生物可以看破該影像，在該生物看來會透過影像看到其背後的事物。')],
    'sleep': [('以施法距離內一點為源點，5呎半徑球狀區域內每個你選擇的生物都必須成功透過一次感知豁免否則直到其下個回合結束陷入失能狀態。在其下個回合結束時，它必須重複此豁免。如果目標第二次豁免失敗，目標在持續時間內陷入昏迷狀態。如果目標受到傷害，或其5呎內有人用一個動作將它搖醒，目標身上的法術結束。 不需要睡眠的生物（例如精靈）或免疫力竭狀態的生物自動成功透過對抗此法術的豁免。', '選擇施法距離內的一點為球體中心，形成半徑5呎（直徑10呎）的球狀區域。法術只影響你選擇的生物，這些目標都必須成功透過一次感知豁免否則直到其下個回合結束陷入失能狀態。在其下個回合結束時，它必須重複此豁免。如果目標第二次豁免失敗，目標在持續時間內陷入昏迷狀態。如果目標受到傷害，或其5呎內有人用一個動作將它搖醒，目標身上的法術結束。 不需要睡眠的生物（例如精靈）或免疫力竭狀態的生物自動成功透過對抗此法術的豁免。')],
    'thunderous-smite': [('你的打擊發出距你300呎內都能聽見的雷鳴。被該次攻擊檢定命中的目標會在此次攻擊中額外受到2d6點雷鳴傷害，如果目標是一名生物，則它必須成功於一次力量豁免，否則其被向著遠離你的方向推離10呎並陷入倒地狀態。 升環施法：使用的法術位每比一環高一環，傷害就提高1d6。', '你的打擊發出距你300呎內都能聽見的雷鳴。被該次攻擊檢定命中的目標會在此次攻擊中額外受到2d6點雷鳴傷害，如果目標是一名生物，則它必須進行一次力量豁免。豁免失敗才被向遠離你的方向推離10呎並陷入倒地狀態；豁免成功仍承受前述傷害。 升環施法：使用的法術位每比一環高一環，傷害就提高1d6。')],
    'alarm': [('你設定一個針對不速之客的警報。在施法距離內指定一扇門窗或選擇一個邊長不大於20 呎的立方區域。在法術持續時間內，任何觸碰或進入被法術保護區域的生物都會觸發警報。施法時，你可以決定哪些生物不會觸發警報，還可以選擇警報方式為聲音警報或是精神警報。 聲音警報Audible Alarm。警報將在其保護區域 60 呎範圍內響起持續 10 秒搖鈴聲。 精神警報Mental Alarm。 如果你距離目標區域不超過 1 裡，警報會在你腦海中會傳來"乒"的警報聲。如果你在睡覺，則警報將使你驚醒。', '你設定一個針對不速之客的警報。在施法距離內指定一扇門窗或選擇一個邊長不大於20呎的立方體（水平放置時最多4×4格）。在法術持續時間內，任何觸碰或進入被法術保護區域的生物都會觸發警報。施法時，你可以決定哪些生物不會觸發警報，還可以選擇警報方式為聲音警報或是精神警報。 聲音警報Audible Alarm。警報將在其保護區域 60 呎範圍內響起持續 10 秒搖鈴聲。 精神警報Mental Alarm。 如果你距離目標區域不超過 1 裡，警報會在你腦海中會傳來"乒"的警報聲。如果你在睡覺，則警報將使你驚醒。')],
    # PHB 2024 errata p.240 and official Shapechange text p.315; reviewed 2026-12-02.
    # https://www.dndbeyond.com/sources/dnd/sae/players-handbook
    'animal-shapes': [('選擇施法距離內任意數量的自願生物。', '選擇施法距離內任意數量你可見的自願生物。'), ('目標獲得等於野獸形態生命值的臨時生命值。該變形會在持續時間結束或目標失去所有臨時生命值時結束，目標也能以一個附贈動作變回原型以結束此法術。', '目標獲得等於首次變形的野獸形態生命值的臨時生命值。法術結束時，剩餘的這些臨時生命值消失。變形持續至法術持續時間結束，或直到該目標使用附贈動作結束自身的變形。')],
    'shapechange': [('新形態生物的挑戰等級必須不高於你的等級或挑戰等級的生物。', '新形態生物的挑戰等級不得高於你的等級或挑戰等級。'), ('@b 生命值}、@b 生命骰}、@b 熟練}', '生命值、生命骰、各項熟練')],

    "cloud-of-daggers": [('\u4f60\u6307\u5b9a\u65bd\u6cd5\u8ddd\u96e2\u5167\u4e00\u9ede\uff0c\u5728\u4ee5\u8a72\u9ede\u70ba\u4e2d\u5fc3\u76845\u544e\u7acb\u65b9\u5340\u57df\u5167\u5492\u559a\u51fa\u65cb\u8f49\u7684\u5315\u9996\u3002\u5340\u57df\u5167\u7684\u6bcf\u540d\u751f\u7269\u53d7\u52304d4\u9ede\u63ee\u780d\u50b7\u5bb3\u3002\u6bcf\u7576\u7acb\u65b9\u5340\u57df\u79fb\u52d5\u5230\u4e00\u540d\u751f\u7269\u5340\u57df\u5167\u6642\u3001\u4e00\u540d\u751f\u7269\u9032\u5165\u7acb\u65b9\u5340\u57df\u6216\u662f\u5728\u8a72\u5340\u57df\u7d50\u675f\u5176\u56de\u5408\u6642\uff0c\u8a72\u751f\u7269\u540c\u6a23\u6703\u53d7\u5230\u6b64\u50b7\u5bb3\u3002\u4e00\u540d\u751f\u7269\u4e00\u56de\u95a4\u4e2d\u53ea\u6703\u53d7\u5230\u4e00\u6b21\u8a72\u50b7\u5bb3\u3002 \u5728\u4f60\u5f8c\u7e8c\u7684\u56de\u5408\u4e2d\uff0c\u4f60\u80fd\u5920\u4ee5\u4e00\u500b\u9b54\u6cd5\u52d5\u4f5c\u5c07\u7acb\u65b9\u5340\u57df\u50b3\u9001\u81f3\u591a30\u544e\u3002 \u5347\u74b0\u65bd\u6cd5\uff1a\u4f7f\u7528\u7684\u6cd5\u8853\u4f4d\u6bcf\u6bd4\u4e8c\u74b0\u9ad8\u4e00\u74b0\uff0c\u6b64\u6cd5\u8853\u7684\u50b7\u5bb3\u5c31\u589e\u52a02d4\u3002', '\u4f60\u5728\u65bd\u6cd5\u8ddd\u96e2\u5167\u9078\u64c7\u4e00\u9ede\uff0c\u53ec\u559a\u65cb\u8f49\u7684\u5315\u9996\uff0c\u5f62\u6210\u4ee5\u8a72\u9ede\u70ba\u4e2d\u5fc3\u3001\u908a\u95775\u544e\u7684\u7acb\u65b9\u5340\u57df\u3002\u65bd\u6cd5\u6642\uff0c\u5340\u57df\u5167\u7684\u6bcf\u540d\u751f\u7269\u90fd\u53d7\u52304d4\u9ede\u63ee\u780d\u50b7\u5bb3\u3002\u7576\u751f\u7269\u9032\u5165\u8a72\u5340\u57df\u3001\u5728\u8a72\u5340\u57df\u5167\u7d50\u675f\u5176\u56de\u5408\uff0c\u6216\u8a72\u5340\u57df\u79fb\u5165\u751f\u7269\u6240\u5360\u64da\u7684\u7a7a\u9593\u6642\uff0c\u8a72\u751f\u7269\u4e5f\u6703\u53d7\u5230\u76f8\u540c\u50b7\u5bb3\u3002\u6bcf\u540d\u751f\u7269\u6bcf\u56de\u5408\u6700\u591a\u53d7\u5230\u4e00\u6b21\u6b64\u6cd5\u8853\u7684\u50b7\u5bb3\u3002 \u5728\u4f60\u5f8c\u7e8c\u7684\u56de\u5408\u4e2d\uff0c\u4f60\u53ef\u4ee5\u4f7f\u7528\u4e00\u500b\u9b54\u6cd5\u52d5\u4f5c\u5c07\u8a72\u7acb\u65b9\u5340\u57df\u50b3\u9001\u81f3\u591a30\u544e\u3002 \u5347\u74b0\u65bd\u6cd5\uff1a\u4f7f\u7528\u7684\u6cd5\u8853\u4f4d\u6bcf\u9ad8\u65bc2\u74b0\u4e00\u74b0\uff0c\u50b7\u5bb3\u4fbf\u589e\u52a02d4\u3002')],
    'find-steed': [('命中：1d8+法術環階點光耀（天族）、心靈（妖精）、黯蝕（邪魔）傷害。', '傷害：1d8+法術環階點光耀（天族）、心靈（妖精）、黯蝕（邪魔）傷害。')],
    'summon-fey': [('命中：2d6+3+法術環階的力場傷害。', '傷害：2d6+3+法術環階的力場傷害。')],
    'summon-undead': [('所有在以靈魄為源點5呎光環區域內開始其回合的生物（除了你）', '所有在靈魄所佔空間向四周延伸5呎的光環內開始其回合的生物（除了你）'), ('命中：1d8+3+法術環階的黯蝕傷害，且目標陷入恐慌}狀態直至其下一回合結束。', '傷害：1d8+3+法術環階的黯蝕傷害。命中後，目標陷入恐慌狀態直至其下一回合結束。'), ('命中：2d4+3+法術環階的黯蝕傷害。', '傷害：2d4+3+法術環階的黯蝕傷害。'), ('命中：1d6+3+法術環階的揮砍傷害。', '傷害：1d6+3+法術環階的揮砍傷害。')],
    'giant-insect': [('命中：1d6+3+法術環階點穿刺傷害+1d4點毒素傷害。', '傷害：1d6+3+法術環階點穿刺傷害+1d4點毒素傷害。'), ('命中：1d10+3+法術環階點鈍擊傷害，且目標的速度降為0直至巨蟲的下個回合開始。', '傷害：1d10+3+法術環階點鈍擊傷害。命中後，目標的速度降為0直至巨蟲的下個回合開始。')],
    'summon-aberration': [('命中：1d10+3+法術環階的揮砍傷害，目標無法恢復生命值直至靈魄的下一回合開始。', '傷害：1d10+3+法術環階的揮砍傷害。命中後，目標無法恢復生命值直至靈魄的下一回合開始。'), ('0呎。命中：1d8+3+法術環階的心靈傷害。', '0呎。傷害：1d8+3+法術環階的心靈傷害。'), ('5呎。命中：1d8+3+法術環階的心靈傷害。', '5呎。傷害：1d8+3+法術環階的心靈傷害。')],
    'summon-construct': [('命中：1d8+4+法術環階的鈍擊傷害。', '傷害：1d8+4+法術環階的鈍擊傷害。')],
    'summon-elemental': [('命中：1d10+4+法術環階的鈍擊（僅土）、寒冷（僅水）、閃電（僅氣）、火焰（僅火）傷害。', '傷害：1d10+4+法術環階的鈍擊（僅土）、寒冷（僅水）、閃電（僅氣）、火焰（僅火）傷害。')],
    'animate-objects': [('命中：1d4+3（中型）、2d6+3+你的施法調整值（大型）或2d12+3+你的施法調整值（巨型）的力場傷害。', '傷害：1d4+3（中型或更小）、2d6+3+你的施法調整值（大型）或2d12+3+你的施法調整值（巨型）的力場傷害。')],
    'summon-celestial': [('命中：2d6+2+法術環階的光耀傷害。', '傷害：2d6+2+法術環階的光耀傷害。'), ('命中：1d10+3+法術環階的光耀傷害，且靈魄可選擇自己或其10呎內可見的另一生物，令其獲得1d10臨時生命值。', '傷害：1d10+3+法術環階的光耀傷害。命中後，靈魄可選擇自己或攻擊目標10呎內可見的另一生物，令其獲得1d10臨時生命值。')],
    'summon-dragon': [('命中：1d6+4+法術環階的穿刺傷害。', '傷害：1d6+4+法術環階的穿刺傷害。')],
    'summon-fiend': [('以靈魄為源點10呎光環區域內的每個生物', '從靈魄所佔空間向四周延伸10呎的光環內每名生物'), ('命中：1d12+3+法術環階的黯蝕傷害。', '傷害：1d12+3+法術環階的黯蝕傷害。'), ('命中：1d8+3+法術環階的揮砍傷害。', '傷害：1d8+3+法術環階的揮砍傷害。'), ('命中：2d6+3+法術環階的火焰傷害。', '傷害：2d6+3+法術環階的火焰傷害。')],

    'summon-beast': [['命中：1d8+4+法術環階的揮砍傷害。', '傷害：1d8+4+法術環階的穿刺傷害。'], ['它遵從於你的口頭指令（無需任何動作）。如果你不發令，它將執行迴避動作並遠離危險。', '你可以口頭命令靈魄行動（無需消耗你的動作或附贈動作）。若未下達命令，靈魄會執行迴避動作並遠離危險。'], ['智力 5（-3）', '智力 4（-3）']],

    'prismatic-wall': [('以施法距離內你一點為源點，各種色彩的光芒', '你在施法距離內指定一點作為法牆出現的位置，各種色彩的光芒'),
        ('\u64ca\u7121\u6cd5\u7a7f\u904e\u6b64\u5c64\uff0c\u6b64\u5c64\u53d7\u5230\u7d2f\u8a0825\u9ede\u5bd2\u51b7\u50b7\u5bb3\u5f8c\u88ab\u6467\u6bc0\u3002 \u6a59\uff1a\u8c41', '\u64ca\u7121\u6cd5\u7a7f\u904e\u6b64\u5c64\uff0c\u6b64\u5c64\u53d7\u5230\u81f3\u5c1125\u9ede\u5bd2\u51b7\u50b7\u5bb3\u5f8c\u88ab\u6467\u6bc0\u3002 \u6a59\uff1a\u8c41'),
        ('\u534a\u50b7\u3002\u984d\u5916\u6548\u61c9\uff1a\u6b64\u5c64\u53d7\u5230\u7d2f\u8a0860\u9ede\u529b\u5834\u50b7\u5bb3\u5f8c\u88ab\u6467\u6bc0\u3002 \u7da0\uff1a\u8c41', '\u534a\u50b7\u3002\u984d\u5916\u6548\u61c9\uff1a\u6b64\u5c64\u53d7\u5230\u81f3\u5c1160\u9ede\u529b\u5834\u50b7\u5bb3\u5f8c\u88ab\u6467\u6bc0\u3002 \u7da0\uff1a\u8c41'),
        ('\u534a\u50b7\u3002\u984d\u5916\u6548\u61c9\uff1a\u6b64\u5c64\u53d7\u523025\u9ede\u706b\u7130\u50b7\u5bb3\u5f8c\u88ab\u6467\u6bc0\u3002 \u975b\uff1a\u8c41', '\u534a\u50b7\u3002\u984d\u5916\u6548\u61c9\uff1a\u6b64\u5c64\u53d7\u5230\u81f3\u5c1125\u9ede\u706b\u7130\u50b7\u5bb3\u5f8c\u88ab\u6467\u6bc0\u3002 \u975b\uff1a\u8c41'),
    ],
    'reincarnate': [
        ('\uff0c\u5247\u6cd5\u8853\u6703\u5275\u9020\u51fa\u4e00\u5177\u65b0\u7684\u6210\u5e74\u8eab\u9ad4\uff0c\u4e26\u547c\u559a\u8a72\u751f\u7269\u7684\u9748\u9b42\u9032\u5165\u6b64\u65b0', '\uff0c\u5247\u6cd5\u8853\u6703\u5275\u9020\u51fa\u4e00\u5177\u65b0\u7684\u8eab\u9ad4\uff0c\u4e26\u547c\u559a\u8a72\u751f\u7269\u7684\u9748\u9b42\u9032\u5165\u6b64\u65b0'),
    ],
    'scrying': [
        ('\uff09\uff1a+5 \u76f4\u63a5\u8cc7\u8a0a\uff08\u4f60\u66fe\u7d93\u898b\u904e\u76ee\u6a19\uff09\uff1a+0 \u719f\u6089\uff08\u4f60\u5c0d\u76ee\u6a19\u5f88\u77ad\u89e3\uff09', '\uff09\uff1a+5 \u76f4\u63a5\u8cc7\u8a0a\uff08\u4f60\u66fe\u8207\u76ee\u6a19\u898b\u9762\uff09\uff1a+0 \u719f\u6089\uff08\u4f60\u5c0d\u76ee\u6a19\u5f88\u77ad\u89e3\uff09'),
    ],
    'teleport': [
        ('\u76ee\u7684\u5730\u96a8\u6a5f\u65b9\u5411\u4e0a2d12\u88e1\u8ddd\u96e2\u7684\u4e00\u9ede\u3002\u9ab01d8\u4f86\u5224\u8aa4\u5dee\u51fa\u73fe', '\u76ee\u7684\u5730\u96a8\u6a5f\u65b9\u5411\u4e0a2d12\u54e9\u8ddd\u96e2\u7684\u4e00\u9ede\u3002\u9ab01d8\u4f86\u5224\u8aa4\u5dee\u51fa\u73fe'),
    ],
}
def apply_verified_post66_repair(identifier,text):
    for previous,corrected in VERIFIED_POST66_REPAIRS.get(identifier,[]):
        if text.count(previous)==1:
            text=text.replace(previous,corrected,1)
        elif text.count(corrected)!=1:
            raise ValueError("Pinned 2024 source drift: "+identifier)
    return text
def expand_readable_save_outcome(identifier,text):
    # Apply after source repairs, preserving the pinned repair idempotence.
    if identifier in {"summon-dragon","summon-fiend","prismatic-spray","prismatic-wall"}:
        return re.sub(r"半傷(?!害)","受到一半傷害",text)
    return text
def expand_readable_stat_labels(identifier,text):
    # Only this reviewed stat block group and four fixed difficulty descriptions.
    # Retain raw AC/HP numeric tokens: creator compact metrics use them.
    summons={"find-steed","summon-beast","giant-insect","summon-aberration",
             "summon-construct","summon-elemental","animate-objects","summon-celestial",
             "summon-dragon","summon-fiend","summon-fey","summon-undead"}
    if identifier in summons:
        text=re.sub(r"(?<!護甲等級 )\bAC(?= +[0-9])","護甲等級 AC",text)
        text=re.sub(r"(?<!生命值 )\bHP(?= +[0-9])","生命值 HP",text)
        text=re.sub(r"\bPB(?=等(?:於|同於)你的熟練加值)","熟練加值",text)
    if identifier in {"hex","hunters-mark"}:
        text=text.replace("HP降至0","生命值降至0")
    if identifier=="dispel-magic":
        text=text.replace("（DC 10+目標法術環階）","（檢定難度 DC 10+目標法術環階）")
    if identifier=="contact-other-plane":
        text=text.replace("DC15的智力豁免","難度 DC15 的智力豁免")
    if identifier=="earthquake":
        text=text.replace("DC20的力量（運動）檢定","難度 DC20 的力量（運動）檢定")
    if identifier=="maze":
        text=text.replace("DC20的智力（調查）檢定","難度 DC20 的智力（調查）檢定")
    return text
def repair_verified_readability_typos(identifier,text):
    # Taiwan localization of exact, official-source-confirmed mile units and
    # malformed OpenCC/source phrases. No numerical change.
    turns={"command","hex","zone-of-truth","bestow-curse"}
    if identifier in turns: text=text.replace("回閤","回合")
    changes={
        "alarm":[("不超過 1 裡","不超過 1 哩")],
        "find-steed":[("心靈感應1裡","心靈感應1哩")],
        "phantom-steed":[("每小時可行進13裡","每小時可行進13哩")],
        "commune-with-nature":[("3裡內","3哩內")],
        "mirage-arcane":[("至多 1 裡方形區域","邊長至多1哩的方形區域")],
        "sequester":[("目標周圍 1 裡範圍內","目標周圍1哩範圍內"),("目標周圍1裡範圍內","目標周圍1哩範圍內")],
        "shatter":[("如果法術的範圍記憶體在不被任何生物著裝攜帶的非魔法物件，則它也要受到該傷害。","法術範圍內未被任何生物穿戴或攜帶的非魔法物件，也會受到該法術的傷害。")],
        "command":[("在它自己的下一回合中，其必須服從這道命令列事。","目標在自己的下一回合必須依照命令行動。")],
        "find-familiar":[("遵循你的命令列事","依照你的命令行動")],
        "speak-with-plants":[("按你的簡單命令列事","依照你的簡單命令行動")],
        'animate-objects':[('中型或小型目標計為一個物件', '中型或更小的目標計為一個物件'), ('你以該法術活化的每名生物都是你的盟友（對你的其它盟友亦是如此）。它在戰鬥中使用你的先攻，並在你的回合結束後立即進行其回合。', '每個活化物件都是你及你的其他盟友的盟友。每個活化物件在戰鬥中與你共用先攻值，並在你的回合結束後立即進行自己的回合。'), ('如果你不發令，它將執行迴避動作且只會為躲避危險而移動。', '若你未對某個活化物件下達指令，該活化物件執行迴避動作，且只會為躲避危險而移動。'), ('2d6+3+你的施法調整值（大型）或2d12+3+你的施法調整值（巨型）', '2d6+3+你的施法屬性調整值（大型）或2d12+3+你的施法屬性調整值（巨型）')],
        'glyph-of-warding':[('已準備的的三環', '已準備的三環'), ('設定為隻影響異怪', '設定為只影響異怪')],
        'summon-fey':[('免疫：魅惑}', '免疫：魅惑')],
    }
    for old,new in changes.get(identifier,[]):
        if old in text: text=text.replace(old,new,1)
        elif new not in text: raise ValueError("Reviewed 2024 localization drift: "+identifier)
    return text
def repair_verified_source_typos(identifier,text):
    if identifier=="augury":
        original=' \u5409\uff1a\u597d\u7684\u7d50\u679c\u3002 \u5147\uff1a\u58de\u7684\u7d50\u679c\u3002 \u5409\u51f6\u4e26\u5b58\uff1a\u7d50\u679c\u65e2\u6709\u597d\u7684\u65b9\u9762\uff0c\u4e5f\u6709\u58de\u7684\u65b9\u9762\u3002 \u7121\uff1a\u7d50\u679c\u4e26\u7121\u660e\u986f\u7684\u597d\u58de\u5206\u5225'
        localized='\u5409\u5146\uff08\u597d\u7d50\u679c\uff09\u3001\u51f6\u5146\uff08\u58de\u7d50\u679c\uff09\u3001\u5409\u51f6\u53c3\u534a\uff08\u597d\u58de\u517c\u6709\uff09\u3001\u7121\u5409\u7121\u51f6\uff08\u65e2\u4e0d\u597d\u4e5f\u4e0d\u58de\uff09'
        if original not in text: raise ValueError("Augury pinned source table changed")
        return text.replace(original,localized,1)
    # Exact, 2024-only repairs validated against the official English mechanics.
    # Fail closed if the pinned 5RTools wording changes; do not silently remap
    # another rule edition or grow a second prose catalog.
    changes={
        "control-weather":(
            "距你5裡內的天氣","距你5哩內的天氣"
        ),
        "divine-word":(
            "若其生命值低於50","若其生命值為50或以下"
        ),
        "locate-animals-or-plants":(
            "如果5裡記憶體在該類生物或植物",
            "如果5哩範圍內存在該類生物或植物"
        ),
        "animal-messenger":(
            "一段不超過二十五個單次的資訊",
            "一則不超過25個詞的訊息"
        )
    }
    if identifier not in changes: return apply_verified_post66_repair(identifier,text)
    previous,corrected=changes[identifier]
    if previous in text:
        text=text.replace(previous,corrected,1)
    elif corrected not in text:
        raise ValueError("2024 canonical Chinese source changed; editorial review needed for "+identifier)
    if identifier=="animal-messenger":
        # Existing live 2024 rule: flying 50 miles / walking 25 miles.
        # Chinese 裡 is not the Taiwan mileage unit 哩 in this projection.
        for old,new in (("50裡","50哩"),("25裡","25哩")):
            if text.count(old)==1: text=text.replace(old,new,1)
            elif text.count(new)!=1:
                raise ValueError("Animal Messenger mileage source changed; editorial review needed")
    return apply_verified_post66_repair(identifier,text)

def clean(t):
    t=html.unescape(str(t))
    t=re.sub(r"\{@(?:damage|dice|dc|hit|chance|scaledice|scaledamage) ([^}|]+)(?:\|[^}]*)?\}",r"\1",t)
    t=re.sub(r"\{@[^ }]+ ([^}|]+)(?:\|[^}]*)?\}",r"\1",t)
    t=re.sub(r"<[^>]+>"," ",t)
    t=t.replace("Former自己","自己")
    t=re.sub(r"\s+"," ",t).strip()
    for _ in range(3):
        n=cc.convert(t)
        if n==t: break
        t=n
    # Normalize damage-type names, preserving physical acid and school names.
    t=t.replace("一灘強酸", "一灘__ACID_MATERIAL__").replace("強酸中泡澡", "__ACID_MATERIAL__中泡澡")
    t=t.replace("強酸", "酸蝕").replace("暗蝕", "黯蝕").replace("__ACID_MATERIAL__", "強酸")
    # Normalize 2024 actions; do not rewrite the PHB2014 spell corpus.
    t=t.replace("疾走", "疾行").replace("操作動作", "使用物件動作")
    t=re.sub(r"\u5c3a(?!\u5bf8)","\u544e",t)
    return t

def ident(eng):
    out=re.sub(r"[^a-z0-9]+","-",eng.lower().replace("'","").replace("’","")).strip("-")
    return {"branding-smite":"shining-smite","lightning-arrows":"lightning-arrow","jailarzis-storm-of-radiance":"jailarzs-storm-of-radiance","antipathysympathy":"antipathy-sympathy"}.get(out,out)

source_bytes=SRC.read_bytes()
source_sha256=hashlib.sha256(source_bytes).hexdigest()
if source_sha256!=PINNED_SHA256:
    raise ValueError("Pinned PHB2024 source SHA changed; independent review required")
data=json.loads(source_bytes.decode("utf-8-sig"))
rules={}
for sp in data["spell"]:
    key=ident(sp.get("ENG_name",""))
    entries=sp.get("entries",[])
    required_rows=VERIFIED_TABLE_ROWS.get(key)
    if required_rows is not None and table_row_count(entries)!=required_rows:
        raise ValueError("Verified PHB2024 rule table changed for "+key)
    rules[key]=repair_verified_readability_typos(key,expand_readable_stat_labels(key,expand_readable_save_outcome(key,repair_verified_source_typos(key,clean(" ".join(flat(entries,key in VERIFIED_TABLE_ROWS)))))))

if len(rules)!=391: raise ValueError("Unexpected PHB2024 spell count")

js="/* Single canonical spell text generated from fixed 5RTools PHB2024 snapshot; Traditional Chinese via OpenCC. */\n"
js+="globalThis.SPELLS_2024_FULL_RULES="+json.dumps(rules,ensure_ascii=False,separators=(",",":"))+";\n"
payload=js.encode("utf-8")
if len(sys.argv)>2 or any(arg!="--check" for arg in sys.argv[1:]):
    raise ValueError("Usage: build-5r-spell-rules.py [--check]")
if "--check" in sys.argv[1:]:
    if not OUT.is_file() or OUT.read_bytes().replace(b"\r\n",b"\n")!=payload:
        actual_hash=hashlib.sha256(OUT.read_bytes()).hexdigest() if OUT.is_file() else None
        raise ValueError("Pinned-source projection parity mismatch: actual="+str(actual_hash)+" rebuilt="+hashlib.sha256(payload).hexdigest())
else:
    OUT.write_bytes(payload)
print(json.dumps({"rules":len(rules),"output":str(OUT),"check_only":"--check" in sys.argv[1:],"source_sha256":source_sha256,"output_sha256":hashlib.sha256(payload).hexdigest()},ensure_ascii=True))
