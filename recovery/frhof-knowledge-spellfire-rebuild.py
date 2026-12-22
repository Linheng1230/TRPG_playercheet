from pathlib import Path
import json,re,hashlib
p=Path('index.html');s=p.read_text()
def rep(a,b):
 global s
 assert a in s,a[:100]
 s=s.replace(a,b,1)
def before(a,b):rep(a,b+a)
for cls,title,en,slug,features in [('牧師','知識領域','Knowledge Domain','knowledge-domain',{3:'知識祝福、知識領域法術、心靈魔法',6:'無礙心智',17:'神聖預知'}),('術士','魔焰術法','Spellfire Sorcery','spellfire-sorcery',{3:'魔焰爆發、魔焰法術',6:'吸收法術',14:'精鍊魔焰',18:'魔焰之冠'})]:
 st=s.index('"'+cls+'":{asi:',s.index('const PROG_2024='));end=s.index(']}',s.index('subs:[',st))
 rec=dict(n=title,id='frhof-2025/'+slug,source='frhof-2025',en=en,expansion2024=True,sourceStatus='factual-verified',sourceLabel='費倫擴充',d='費倫英雄擴充。',f=features)
 s=s[:end]+',\n  '+json.dumps(rec,ensure_ascii=False,separators=(',',':'))+s[end:]
before('function renderClassChoices2024(name,lv){','''const FR_KNOW_SKILLS=Object.freeze(["奧秘","歷史","自然","宗教"]);
const FR_KNOW_DIV=Object.freeze(["Comprehend Languages","Detect Magic","Detect Thoughts","Identify","Mind Spike","Tongues","Arcane Eye","Legend Lore","Scrying"]);
function knowledgeActive(at=3){return frSubclass("牧師","知識領域",at)}
function spellfireActive(at=3){return frSubclass("術士","魔焰術法",at)}
function knowSkills(){const x=S.classChoices2024?.["牧師"]?.knowledgeSkills;return knowledgeActive()&&Array.isArray(x)&&x.length===2&&new Set(x).size===2&&x.every(n=>FR_KNOW_SKILLS.includes(n))?x:[]}
function knowSaveBase(){return new Set([...(S.cls?.saves||[]),...extraSaves()])}
function knowSaveChoice(){const base=knowSaveBase(),opts=Object.keys(ABN).filter(k=>!base.has(k));return base.has("int")?opts.find(k=>ABN[k]===S.classChoices2024?.["牧師"]?.knowledgeSave):"int"}
function knowMindSpells(){return knowledgeActive()?alwaysPrepared().filter(g=>FR_KNOW_DIV.includes(SPELLS.find(x=>x.n===g.n)?.eng)):[]}
function knowKey(){return frKey("牧師","知識領域","foreknowledge")}
function spellfireKey(){return frKey("術士","魔焰術法","crown")}
function spellfireCrown(){return spellfireActive(18)&&Number(S.play?.spellfireCrown2024?.rounds)>0}
function knowForeknowledge(){return knowledgeActive(17)&&Number(S.play?.knowledgeForeknowledge2024?.rounds)>0}
''')
rep(' if(bladeActive())h+=sel("bladesingerSkill"', ''' if(knowledgeActive()){
 h+=sel("knowledgeTool","知識祝福 · 工匠工具",ARTISAN_TOOLS_2014);
 h+=multi("knowledgeSkills","知識祝福 · 任選兩項技能與專精",FR_KNOW_SKILLS,2,"skill");
 if(knowledgeActive(6)&&knowSaveBase().has("int"))h+=sel("knowledgeSave","無礙心智 · 額外豁免熟練",Object.keys(ABN).filter(k=>!knowSaveBase().has(k)).map(k=>ABN[k]));
 }
 if(bladeActive())h+=sel("bladesingerSkill"''')
rep('   if(bladeSkill())add("戰歌訓練"', '''   if(knowledgeActive()){add("知識祝福",knowSkills().join("、"));if(st.knowledgeTool)add("工匠工具",st.knowledgeTool);if(knowledgeActive(6)&&knowSaveChoice())add("無礙心智豁免",ABN[knowSaveChoice()]);}
   if(bladeSkill())add("戰歌訓練"''')
rep(' if(bladeActive()&&!bladeSkill()', ' if(knowledgeActive()&&(!ARTISAN_TOOLS_2014.includes(st.knowledgeTool)||knowSkills().length!==2||knowledgeActive(6)&&!knowSaveChoice()))return false;\n if(bladeActive()&&!bladeSkill()')
rep('   if(bladeSkill())skills.add(bladeSkill());','   knowSkills().forEach(n=>{skills.add(n);expertise.add(n)});\n   if(bladeSkill())skills.add(bladeSkill());')
rep('   if(name==="戰士"&&sub==="戰鬥大師"&&S.level>=3&&ARTISAN_TOOLS_2014.includes(st.studentTool))', '   if(knowledgeActive()&&ARTISAN_TOOLS_2014.includes(st.knowledgeTool))tools.push(st.knowledgeTool);\n   if(name==="戰士"&&sub==="戰鬥大師"&&S.level>=3&&ARTISAN_TOOLS_2014.includes(st.studentTool))')
rep(' const out=[...extraSaves()];',' const out=[...extraSaves()];if(knowledgeActive(6)&&knowSaveChoice())out.push(knowSaveChoice());')
rep('"thirdEye","bladesingerSkill"','"thirdEye","knowledgeTool","knowledgeSkills","knowledgeSave","bladesingerSkill"')
# exact spell table is canonical asset; loaded through existing mapper
rep('["施法","戰鬥風格","魔法奧秘","天眼","天眼通"].includes(rec.key)','["施法","戰鬥風格","魔法奧秘","天眼","天眼通"].includes(rec.key)||rec.sub==="知識領域"||rec.sub==="魔焰術法"')
rep('const PLAY_CLASS_LIMITED_USE_META_2024=Object.freeze([','const PLAY_CLASS_LIMITED_USE_META_2024=Object.freeze([\n ["牧師","知識領域","神聖預知",17,"foreknowledge","one","long","神聖預知","附贈動作，1小時D20檢定優勢。長休或6環+法術位回復。"],\n ["術士","魔焰術法","魔焰之冠",18,"crown","one","long","魔焰之冠","改變天生魔源；長休或花費5魔源點回復。"],')
# native resource and turn ledgers, no fake target automation
rep(' const p=S.play||{},t=p.turn||{},rs=classResources();\n let h="";',''' const p=S.play||{},t=p.turn||{},rs=classResources();
 let h="";
 if(knowledgeActive()){
  const cd=rs.find(x=>x.k==="cd"),remaining=(cd?.max||0)-(p.res?.cd||0);
  h+='<section class="ps-section" id="frKnowledge"><h4>心靈魔法</h4><p>消耗引導神力×1，以魔法動作施放已準備的預言學派領域法術，不需材料與法術位。</p><select data-fr-mind>'+knowMindSpells().map(g=>'<option value="'+escFeatureHTML(g.n)+'">'+spellNameText(g.n)+'</option>').join("")+'</select><label><input type="checkbox" data-fr-mind-ok>確認施法條件</label><button data-ps-action="fr-know-mind" '+(remaining<1||t.action?"disabled":"")+'>消耗引導神力</button>';
  if(knowledgeActive(6))h+='<p>60呎心靈感應；同時可聯絡 '+Math.max(1,mod(finalScore("wis")??10))+' 名生物。</p>';
  if(knowledgeActive(17)){h+='<h4>神聖預知</h4><p>'+(knowForeknowledge()?"剩餘 "+p.knowledgeForeknowledge2024.rounds+" 輪；所有D20檢定有優勢":"未啟用")+'</p><button data-ps-action="fr-know-fore" '+(t.bonus||p.res?.[knowKey()]?"disabled":"")+'>附贈動作啟用</button><select data-fr-know-slot>'+playStatusSlots().filter(x=>x.level>=6&&(S.slotsUsed[x.key]||0)<x.max).map(x=>'<option value="'+x.key+'">'+x.label+'</option>').join("")+'</select><button data-ps-action="fr-know-recover">消耗6環以上法術位恢復次數</button>'}
  h+='</section>';
 }
 if(spellfireActive()){
  const sp=rs.find(x=>x.k==="sp"),rem=(sp?.max||0)-(p.res?.sp||0);
  h+='<section class="ps-section" id="frSpellfire"><h4>魔焰爆發</h4><p>自己回合以魔法動作或附贈動作花費魔源點後，每回合一次。剩餘魔源點 '+rem+'</p><label><input type="checkbox" data-fr-spent>已確認本回合合法花費至少1魔源點（不要再扣一次）</label><select data-fr-burst><option value="self">自己暫時生命值</option><option value="ally">30呎內盟友暫時生命值</option><option value="fire">30呎內敵人火焰傷害</option><option value="radiant">30呎內敵人光耀傷害</option></select><button data-ps-action="fr-spellfire-burst" '+(t.frSpellfireBurst?"disabled":"")+'>記錄魔焰爆發</button>';
  if(spellfireActive(6))h+='<label><input type="checkbox" data-fr-counter>確認目標對反制法術豁免失敗</label><button data-ps-action="fr-spellfire-absorb">恢復1d4魔源點</button>';
  if(spellfireActive(18))h+='<h4>魔焰之冠</h4><p>'+(spellfireCrown()?"剩餘 "+p.spellfireCrown2024.rounds+" 輪；飛行60呎、懸浮。":"未啟用")+'</p><label><input type="checkbox" data-fr-crown>確認以附贈動作啟用天生魔源</label><button data-ps-action="fr-spellfire-crown" '+(t.bonus||p.res?.[spellfireKey()]?"disabled":"")+'>啟用魔焰之冠</button><button data-ps-action="fr-spellfire-recover" '+(rem<5||!p.res?.[spellfireKey()]?"disabled":"")+'>花費5魔源點恢復</button><p>魔焰之冠期間遭攻擊命中可每回合消耗生命骰減傷；遭可半傷魔法豁免時成功無傷、失敗半傷（失能時不適用）。請用既有傷害輸入結算。</p>';
  h+='</section>';
 }''')
rep('   if(action==="fr-blade-start"','''   if(action==="fr-know-mind"&&knowledgeActive()&&!turn.action&&room("cd")&&root.querySelector("[data-fr-mind-ok]")?.checked){const sp=knowMindSpells().find(g=>g.n===root.querySelector("[data-fr-mind]")?.value);if(!sp)return;pl.res.cd=used("cd")+1;turn.action=true;msg="心靈魔法："+sp.n+"（不耗法術位或材料）";}
   else if(action==="fr-know-fore"&&knowledgeActive(17)&&!turn.bonus&&room(knowKey())){pl.res[knowKey()]=1;pl.knowledgeForeknowledge2024={rounds:600};turn.bonus=true;msg="神聖預知啟用1小時";}
   else if(action==="fr-know-recover"&&knowledgeActive(17)&&used(knowKey())>0){const slot=playStatusSlots().find(x=>x.level>=6&&x.key===root.querySelector("[data-fr-know-slot]")?.value);if(!slot||(S.slotsUsed[slot.key]||0)>=slot.max)return;S.slotsUsed[slot.key]=(S.slotsUsed[slot.key]||0)+1;pl.res[knowKey()]=0;msg="神聖預知使用次數已恢復";}
   else if(action==="fr-spellfire-burst"&&spellfireActive()&&!turn.frSpellfireBurst&&root.querySelector("[data-fr-spent]")?.checked){const mode=root.querySelector("[data-fr-burst]")?.value;if(!["self","ally","fire","radiant"].includes(mode))return;const heal=["self","ally"].includes(mode),bonus=heal?mod(finalScore("cha")??10)+(spellfireActive(14)?S.level:0):0;const receipt=window.CreatorDiceUI?.roll((heal||!spellfireActive(14)?"1d4":"1d8")+(bonus?fmt(bonus):""),"魔焰爆發","damage",false);if(!receipt||!Number.isFinite(receipt.total))return;turn.frSpellfireBurst=true;if(mode==="self")pl.thp=Math.max(pl.thp||0,receipt.total);msg="魔焰爆發："+receipt.total+(heal?"暫時生命值":mode==="fire"?"火焰傷害":"光耀傷害");}
   else if(action==="fr-spellfire-absorb"&&spellfireActive(6)&&root.querySelector("[data-fr-counter]")?.checked&&used("sp")>0){const receipt=window.CreatorDiceUI?.roll("1d4","吸收法術","damage",false);if(!receipt||!Number.isFinite(receipt.total))return;pl.res.sp=Math.max(0,used("sp")-receipt.total);msg="吸收法術：最多回復 "+receipt.total+" 魔源點";}
   else if(action==="fr-spellfire-crown"&&spellfireActive(18)&&!turn.bonus&&room(spellfireKey())&&room("is")&&root.querySelector("[data-fr-crown]")?.checked){pl.res.is=used("is")+1;pl.res[spellfireKey()]=1;pl.spellfireCrown2024={rounds:10};turn.bonus=true;msg="魔焰之冠啟用1分鐘";}
   else if(action==="fr-spellfire-recover"&&spellfireActive(18)&&used(spellfireKey())>0&&(res.find(x=>x.k==="sp")?.max||0)-used("sp")>=5){pl.res.sp=used("sp")+5;pl.res[spellfireKey()]=0;msg="已花費5魔源點恢復次數";}
   else if(action==="fr-blade-start"''')
rep('turn.frScionSneak=false;if(bladeSong())','turn.frScionSneak=false;turn.frSpellfireBurst=false;if(knowForeknowledge()&&!--pl.knowledgeForeknowledge2024.rounds)pl.knowledgeForeknowledge2024=null;if(spellfireCrown()&&!--pl.spellfireCrown2024.rounds)pl.spellfireCrown2024=null;if(bladeSong())')
rep('move===0&&!bladeSong()&&!turn.frScionSneak','move===0&&!bladeSong()&&!turn.frScionSneak&&!turn.frSpellfireBurst&&!knowForeknowledge()&&!spellfireCrown()')
rep('if(bladeActive())S.play.bladesong2024=null;', 'if(bladeActive())S.play.bladesong2024=null;if(knowledgeActive())S.play.knowledgeForeknowledge2024=null;if(spellfireActive())S.play.spellfireCrown2024=null;')
rep('...(wowDracthyrFlightActive5R()?{fly:Math.max(0,sp)}:{})','...(spellfireCrown()?{fly:60}:wowDracthyrFlightActive5R()?{fly:Math.max(0,sp)}:{})')
# innate sorcery DC remains only while crown's native Innate Sorcery use is active
rep('dc:8+pb()+mod(score),abilityLabel:ci.ability,abilityMod:mod(score),attack:spellAttackBonus(score)','dc:8+pb()+mod(score)+(spellfireCrown()?1:0),abilityLabel:ci.ability,abilityMod:mod(score),attack:spellAttackBonus(score),...(spellfireCrown()?{dcBonus:1,attackAdvantage:"天生魔源"}:{})')
p.write_text(s)
f=Path('assets/data/subclass-spells-5r.js');x=f.read_text();start=x.index('{');end=x.index('});',start)+1;d=json.loads(x[start:end]);d.update({
'知識領域':{'3':['Command','Comprehend Languages','Detect Magic','Detect Thoughts','Identify','Mind Spike'],'5':['Dispel Magic','Nondetection','Tongues'],'7':['Arcane Eye','Banishment','Confusion'],'9':['Legend Lore','Scrying','Synaptic Static']},
'魔焰術法':{'3':['Cure Wounds','Guiding Bolt','Lesser Restoration','Scorching Ray'],'5':['Aura of Vitality','Dispel Magic'],'6':['Counterspell'],'7':['Fire Shield','Wall of Fire'],'9':['Greater Restoration','Flame Strike']}});f.write_text(x[:start]+json.dumps(d,ensure_ascii=False,separators=(',',':'))+x[end:])
rules={
'牧師|知識領域|知識祝福|3':'選一種工匠工具熟練，另選奧秘、歷史、自然、宗教中兩項技能熟練及專精。',
'牧師|知識領域|知識領域法術|3':'按牧師等級解鎖領域法術並恆定準備。',
'牧師|知識領域|心靈魔法|3':'魔法動作花費一次引導神力，施放領域表中已準備的預言法術，不消耗法術位與材料。',
'牧師|知識領域|無礙心智|6':'60呎心靈感應，可同時聯絡感知調整值數量（至少1）的生物。獲智力豁免熟練，已熟練則另選一項未熟練屬性豁免。',
'牧師|知識領域|神聖預知|17':'附贈動作，1小時D20檢定優勢。每長休一次；亦可無需動作消耗6環以上法術位恢復使用次數。',
'術士|魔焰術法|魔焰爆發|3':'自己回合以魔法或附贈動作花費至少1魔源點後，可每回合一次：自己或30呎內可見生物獲1d4＋魅力暫時生命值；或30呎內可見生物受1d4火焰或光耀傷害。',
'術士|魔焰術法|魔焰法術|3':'按術士等級解鎖魔焰法術並恆定準備。',
'術士|魔焰術法|吸收法術|6':'恆定準備 Counterspell；目標未通過你施放的反制法術豁免時回復1d4魔源點。',
'術士|魔焰術法|精鍊魔焰|14':'魔焰爆發的暫時生命值加術士等級，傷害骰升為1d8。',
'術士|魔焰術法|魔焰之冠|18':'啟用天生魔源時可選擇魔焰之冠。長休恢復，或無需動作花5魔源點恢復使用次數。期間飛行60呎、可懸浮；每回合受到攻擊命中時可消耗最多魅力調整值（至少1）顆生命骰，依總額減傷；可豁免半傷的魔法效果成功無傷、失敗半傷，但失能時不適用。'}
f=Path('assets/data/feature-5r-full-rules.js');x=f.read_text();d=json.loads(x[x.index('{'):x.rfind('}')+1]);d.update(rules);f.write_text(x[:x.index('{')]+json.dumps(d,ensure_ascii=False,separators=(',',':'))+x[x.rfind('}')+1:])
f=Path('assets/play-status-undo-5r.js');x=f.read_text().replace('"bladesong2024","turn"','"bladesong2024","knowledgeForeknowledge2024","spellfireCrown2024","turn"');f.write_text(x)
p=Path('index.html');x=p.read_text()
for f in ['assets/data/subclass-spells-5r.js','assets/data/feature-5r-full-rules.js','assets/play-status-undo-5r.js']:
 h=hashlib.sha256(Path(f).read_bytes()).hexdigest()[:16];x=re.sub(re.escape(f)+r'\?v=[^"]+',f+'?v='+h,x)
p.write_text(x)
