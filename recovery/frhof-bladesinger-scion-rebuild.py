from pathlib import Path
import re,json,hashlib
p=Path('index.html');s=p.read_text()
def rep(a,b):
 global s
 assert a in s,a[:150]
 s=s.replace(a,b,1)
def add_before(a,b):rep(a,b+a)
# append stable core subclasses
for cls,title,en,slug,description,features in [
 ('遊蕩者','三神後裔','Scion of the Three','scion-of-the-three','藉死亡三神追擊受傷敵人。',{3:'嗜血渴望、恐怖信誓',9:'恐懼打擊',13:'惡意靈光',17:'恐懼化身'}),
 ('法師','劍詠者','Bladesinger','bladesinger','結合劍歌、武技與施法。',{3:'劍歌、戰歌訓練',6:'額外攻擊',10:'防禦之歌',14:'勝利之歌'})]:
 st=s.index('"'+cls+'":{asi:',s.index('const PROG_2024='))
 end=s.index(']}',s.index('subs:[',st))
 # existing final sub object ends just before ]}; append
 rec=dict(n=title,id='frhof-2025/'+slug,source='frhof-2025',en=en,expansion2024=True,sourceStatus='factual-verified',sourceLabel='費倫擴充',d=description,f=features)
 s=s[:end]+',\n  '+json.dumps(rec,ensure_ascii=False,separators=(',',':'))+s[end:]
# only 2024; not 2014 or WoW
rep('...p,\n asi:PHB14_ASI', '...p,subs:p.subs.filter(x=>!x.expansion2024),\n asi:PHB14_ASI')
rep('return wow||(S.cls?PROG[S.cls.n]:null)','const p=S.cls?PROG[S.cls.n]:null;return wow||(p&&S.ruleset==="2024"&&houseP0DlcBlocked(S)?{...p,subs:p.subs.filter(x=>!x.expansion2024)}:p)')
rep('if(!S.wowClassId)return PROG_2024[name]?.subs?.[S.sub]||null;', 'if(!S.wowClassId){const rec=PROG_2024[name]?.subs?.[S.sub];return rec&&(!rec.expansion2024||S.ruleset==="2024"&&!houseP0DlcBlocked(S))?rec:null;}')
rep('const subN=p.subs[S.sub].n;', 'const subN=p.subs[S.sub]?.n;if(!subN)return out;')
# helper functions
add_before('function renderClassChoices2024(name,lv){', '''const FR_BLADE_SKILLS=Object.freeze(["雜技","運動","表演","說服"]);
const FR_SCION=Object.freeze({"班恩":{res:"心靈",en:"Minor Illusion"},"巴爾":{res:"毒素",en:"Blade Ward"},"米爾寇":{res:"黯蝕",en:"Chill Touch"}});
function frSubclass(cls,sub,at=3){return S.ruleset==="2024"&&!houseP0DlcBlocked(S)&&S.cls?.n===cls&&S.level>=at&&activeCoreSubclass2024(cls)?.n===sub}
function bladeActive(at=3){return frSubclass("法師","劍詠者",at)}
function scionActive(at=3){return frSubclass("遊蕩者","三神後裔",at)}
function bladeSkill(){const x=S.classChoices2024?.["法師"]?.bladesingerSkill;return bladeActive()&&FR_BLADE_SKILLS.includes(x)&&!skillOwnedOutsideClassChoice2024(x)?x:null}
function bladeEligible(){return bladeActive()&&!S.gear?.armor&&!S.gear?.shield&&!((S.play?.conditions2024||[]).some?.(x=>(x?.name||x)==="失能"))}
function bladeSong(){return bladeEligible()&&Number(S.play?.bladesong2024?.rounds)>0}
function bladeReconcile(){if(S.play?.bladesong2024&&!bladeEligible())S.play.bladesong2024=null}
function bladeWeapon(w){return !!w&&w[0].includes("近戰")&&!/重型|雙手/.test(w[3])}
function frInt(){return mod(finalScore("int")??10)}
function scionDeity(){const x=S.classChoices2024?.["遊蕩者"]?.scionDeity;return scionActive()&&Object.hasOwn(FR_SCION,x)?x:null}
function scionSpell(){return scionDeity()?spells2024ForMode().find(x=>x.eng===FR_SCION[scionDeity()].en):null}
function frKey(cls,sub,id){return "class-use:2024:"+[cls,sub,id].map(encodeURIComponent).join("|")}
function bladeKey(){return frKey("法師","劍詠者","bladesong")}
function scionKey(){return frKey("遊蕩者","三神後裔","bloodthirst")}
function frScionDice(cost=0,critical=false){const n=Math.ceil(S.level/2)-cost;if(n<0)return null;return n*(critical?2:1)}
''')
rep(' let h="";\n if(name==="吟遊詩人")h+=multi("classInstruments"', ''' let h="";
 if(bladeActive())h+=sel("bladesingerSkill","戰歌訓練 · 額外技能",classSkillChoiceOptions2024(st.bladesingerSkill,FR_BLADE_SKILLS));
 if(scionActive())h+=sel("scionDeity","恐怖信誓 · 選擇神祇（長休可更換）",Object.keys(FR_SCION))+(scionDeity()?'<p>抗性：'+FR_SCION[scionDeity()].res+'；戲法：'+spellNameText(scionSpell()?.n||"")+'（智力）</p>':"");
 if(name==="吟遊詩人")h+=multi("classInstruments"''')
rep(' if(current){\n   const style=', ''' if(current){
   if(bladeSkill())add("戰歌訓練",bladeSkill());
   if(scionDeity())add("恐怖信誓",scionDeity()+" · "+FR_SCION[scionDeity()].res+"抗性");
   const style=''')
rep(' if(S.level>=3&&!selected)return false;', ' if(S.level>=3&&!selected)return false;\n if(bladeActive()&&!bladeSkill()||scionActive()&&!scionDeity())return false;')
rep('["施法","戰鬥風格","魔法奧秘","天眼","天眼通"].includes(rec.key)', '["施法","戰鬥風格","魔法奧秘","天眼","天眼通"].includes(rec.key)||rec.sub==="三神後裔"&&rec.key==="恐怖信誓"')
rep(' const st=S.cls?classChoiceStore2024(S.cls.n):{},sub=S.cls&&S.sub!=null?activeCoreSubclass2024()?.n:"";', ' if(scionActive())add(scionSpell(),{src:"三神後裔 · 恐怖信誓",at:3,mode:"feature-cast"});\n const st=S.cls?classChoiceStore2024(S.cls.n):{},sub=S.cls&&S.sub!=null?activeCoreSubclass2024()?.n:"";')
rep('   if(S.cls.n==="吟遊詩人"&&S.level>=3&&sub==="勇氣學院")return true;', '   if(bladeActive()&&bladeWeapon(w))return true;\n   if(S.cls.n==="吟遊詩人"&&S.level>=3&&sub==="勇氣學院")return true;')
rep(' const str=finalScore("str");\n if(a&&a.str&&str!=null&&str<a.str){sp-=10;', ' if(bladeSong()){sp+=10;rows.push({l:"劍歌",v:10})}\n const str=finalScore("str");\n if(a&&a.str&&str!=null&&str<a.str){sp-=10;')
rep(' return {total,rows,notes};\n}\n/* 武器計算 */\nfunction weaponLine', ' if(bladeSong()){const b=Math.max(1,frInt());total+=b;rows.push({l:"劍歌（智力）",v:b})}\n return {total,rows,notes};\n}\n/* 武器計算 */\nfunction weaponLine')
rep(' const prof=weaponProf(w);\n const archery=', ' const prof=weaponProf(w);\n if(bladeSong()&&S.play.bladesong2024.useInt!==false&&prof){ab=frInt();abn="智力"}\n const archery=')
rep('   if(S.cls.n==="戰士"&&sub==="戰鬥大師"&&S.level>=3&&FIGHTER_STUDENT_SKILLS_2024.includes(cs.studentSkill)', '   if(bladeSkill())skills.add(bladeSkill());\n   if(S.cls.n==="戰士"&&sub==="戰鬥大師"&&S.level>=3&&FIGHTER_STUDENT_SKILLS_2024.includes(cs.studentSkill)')
rep('const PLAY_CLASS_LIMITED_USE_META_2024=Object.freeze([','const PLAY_CLASS_LIMITED_USE_META_2024=Object.freeze([\n ["法師","劍詠者","劍歌",3,"bladesong","int","long","劍歌","長休全回；奧術恢復回一次。"],\n ["遊蕩者","三神後裔","嗜血渴望",3,"bloodthirst","int","long","嗜血渴望","長休全回；17級短休恢復一次。"],')
rep('const cap=kind=>kind==="wis"?wis:', 'const cap=kind=>kind==="int"?Math.max(1,frInt()):kind==="wis"?wis:')
rep('const effectiveRest=n==="牧師"', 'const effectiveRest=n==="遊蕩者"&&subName==="三神後裔"&&L>=17?"short-one":n==="牧師"')
rep('const origin=wowOriginCastProfile5R();if(origin)rows.push(origin);return rows;', 'const origin=wowOriginCastProfile5R();if(origin)rows.push(origin);if(scionDeity())rows.push({name:"恐怖信誓",dc:8+pb()+frInt(),abilityLabel:"智力",abilityMod:frInt(),attack:spellAttackBonus(finalScore("int")??10)});return rows;')
# use native action and resource
add_before('function playStatusFeatureCards(){','''function frSubclassPlayHTML(){
 const p=S.play||{},t=p.turn||{},rs=classResources();
 let h="";
 if(bladeActive()){
  const r=rs.find(x=>x.k===bladeKey()),used=p.res?.[bladeKey()]||0;
  h+='<section class="ps-section" id="frBlade"><h4>劍歌</h4><p>'+ (bladeSong()?"剩餘 "+p.bladesong2024.rounds+" 輪；AC、速度與專注已列出":"未啟用")+'；剩餘 '+Math.max(0,(r?.max||0)-used)+'</p><button data-ps-action="fr-blade-start" '+(!r||used>=r.max||bladeSong()||t.bonus||!bladeEligible()?"disabled":"")+'>附贈動作：劍歌</button><button data-ps-action="fr-blade-end" '+(!bladeSong()?"disabled":"")+'>結束</button><button data-ps-action="fr-blade-int" '+(!bladeSong()?"disabled":"")+'>切換智力武器加值</button><p>劍歌時雜技檢定有優勢；維持專注豁免額外加 '+frInt()+'</p><label><input type="checkbox" data-fr-recover>已確認奧術恢復</label><button type="button" data-ps-action="fr-blade-recover">恢復一次劍歌</button>';
  if(bladeActive(10))h+='<label><input type="checkbox" data-fr-defense>確認遭受傷害</label><select data-fr-slot>'+playStatusSlots().filter(x=>(S.slotsUsed[x.key]||0)<x.max).map(x=>'<option value="'+x.key+'">'+x.label+'</option>').join("")+'</select><button data-ps-action="fr-blade-defense">反應：防禦之歌</button>';
  if(bladeActive(6))h+='<p>額外攻擊：攻擊動作可進行兩次攻擊；可使用一個動作戲法代替一次攻擊。</p>';
  if(bladeActive(14))h+='<p>勝利之歌：以動作施法後可用附贈動作武器攻擊；由玩家確認本回合觸發。</p>';
  h+='</section>';
 }
 if(scionDeity()){
  const r=rs.find(x=>x.k===scionKey()),used=p.res?.[scionKey()]||0;
  h+='<section class="ps-section" id="frScion"><h4>嗜血渴望</h4><p>'+scionDeity()+' · '+FR_SCION[scionDeity()].res+'抗性；剩餘 '+Math.max(0,(r?.max||0)-used)+'</p><label><input type="checkbox" data-fr-blood>30呎內可見敵人剛受傷後浴血且未死亡；已確認可傳送目的地</label>';
  if(scionActive(13))h+='<select data-fr-aura><option value="origin">原位置</option><option value="destination">目的地</option></select><p>所選10呎內生物各受 '+Math.max(0,frInt())+' '+FR_SCION[scionDeity()].res+'傷害（忽略抗性，由DM結算）</p>';
  h+='<button data-ps-action="fr-scion-blood" '+(!r||used>=r.max||t.reaction?"disabled":"")+'>消耗反應並傳送</button><p>傳送後可進行近戰攻擊。</p>';
  if(scionActive(9))h+='<label><input type="checkbox" data-fr-terrify>恐懼打擊（支付1d6）</label><label><input type="checkbox" data-fr-sneak>符合偷襲條件且本回合未使用</label><button data-ps-action="fr-scion-sneak">擲偷襲</button><p>恐懼打擊感知豁免 DC '+(8+pb()+mod(finalScore("dex")??10))+'，失敗恐慌1分鐘、對其攻擊有優勢，每回合結束重擲。'+(scionActive(17)?"偷襲每顆1或2可視為3。":"")+'</p>';
  h+='</section>';
 }
 return h;
}
''')
rep('function renderPlayStatusTab(){','function renderPlayStatusTab(){\n bladeReconcile();')
rep('<h3>特性／專長資源</h3>${resHTML','<h3>特性／專長資源</h3>${frSubclassPlayHTML()}${resHTML')
rep('const turnResetDisabled=!turn.action&&!turn.bonus&&!turn.reaction&&turn.move===0;', 'const turnResetDisabled=!turn.action&&!turn.bonus&&!turn.reaction&&turn.move===0&&!bladeSong()&&!turn.frScionSneak;')
add_before('  const undoLabels={','''  if(action.startsWith("fr-")){
   const res=classResources(),used=k=>pl.res[k]||0,room=k=>used(k)<(res.find(x=>x.k===k)?.max||0);let msg="";
   if(action==="fr-blade-start"&&bladeEligible()&&!bladeSong()&&!turn.bonus&&room(bladeKey())){pl.res[bladeKey()]=used(bladeKey())+1;pl.bladesong2024={rounds:10,useInt:true};turn.bonus=true;msg="劍歌啟用";}
   else if(action==="fr-blade-end"&&bladeSong()){pl.bladesong2024=null;msg="劍歌結束";}
   else if(action==="fr-blade-int"&&bladeSong()){pl.bladesong2024.useInt=!pl.bladesong2024.useInt;msg="已切換智力攻擊";}
   else if(action==="fr-blade-recover"&&bladeActive()&&used(bladeKey())>0&&!used("ar")&&root.querySelector("[data-fr-recover]")?.checked){pl.res.ar=1;pl.res[bladeKey()]=used(bladeKey())-1;msg="恢復一次劍歌";}
   else if(action==="fr-blade-defense"&&bladeActive(10)&&bladeSong()&&!turn.reaction&&root.querySelector("[data-fr-defense]")?.checked){const slot=playStatusSlots().find(x=>x.key===root.querySelector("[data-fr-slot]")?.value);if(!slot||(S.slotsUsed[slot.key]||0)>=slot.max)return;S.slotsUsed[slot.key]=(S.slotsUsed[slot.key]||0)+1;turn.reaction=true;msg="減傷 "+(slot.level*5)+"，請結算剩餘傷害";}
   else if(action==="fr-scion-blood"&&scionDeity()&&!turn.reaction&&room(scionKey())&&root.querySelector("[data-fr-blood]")?.checked){pl.res[scionKey()]=used(scionKey())+1;turn.reaction=true;msg="已消耗反應，傳送後可進行近戰攻擊；由 DM 確認目標。";}
   else if(action==="fr-scion-sneak"&&scionActive(9)&&!turn.frScionSneak&&root.querySelector("[data-fr-sneak]")?.checked){const cost=root.querySelector("[data-fr-terrify]")?.checked?1:0,n=frScionDice(cost);if(n<1)return;const receipt=window.CreatorDiceUI?.roll(n+"d6","偷襲傷害","damage",false);if(!receipt||!Number.isFinite(receipt.total))return;turn.frScionSneak=true;msg="偷襲 "+receipt.total+(cost?"，目標感知豁免 DC "+(8+pb()+mod(finalScore("dex")??10)):"");if(scionActive(17))msg+="（如骰出1、2，可依規則視為3，請確認實際骰面）";}
   else return;
   undo?.record(S,msg,before,maxHP);renderPlayStatusTab();autoSave();toast(msg);return;
  }
''')
rep('else if(action==="turn-reset"){turn.action=false;turn.bonus=false;turn.reaction=false;turn.move=0;}','else if(action==="turn-reset"){turn.action=false;turn.bonus=false;turn.reaction=false;turn.move=0;turn.frScionSneak=false;if(bladeSong()){pl.bladesong2024.rounds--;if(!pl.bladesong2024.rounds)pl.bladesong2024=null;}}')
rep('longRestChoice:action==="rest-long"&&S.spConfirmed&&wowBloodCantripChoices5R().length?', 'longRestChoice:action==="rest-long"&&scionDeity()?{label:"恐怖信誓",current:scionDeity(),options:Object.keys(FR_SCION)}:action==="rest-long"&&S.spConfirmed&&wowBloodCantripChoices5R().length?')
rep('notify:toast,onUpdate:(choice)=>{if(wowOriginInfo5R()', 'notify:toast,onUpdate:(choice)=>{if(bladeActive())S.play.bladesong2024=null;if(scionActive()&&action==="rest-long"&&Object.hasOwn(FR_SCION,choice))classChoiceStore2024("遊蕩者").scionDeity=choice;if(S.play.turn)S.play.turn.frScionSneak=false;if(wowOriginInfo5R()')
rep('"thirdEye","savantInitial"','"thirdEye","bladesingerSkill","scionDeity","savantInitial"')
rep('function autoSave(){','function autoSave(){\n bladeReconcile();')
p.write_text(s)
# data: concise original summaries from prior exact factual verification
rules={
'法師|劍詠者|戰歌訓練|3':'熟練不含重型或雙手屬性的軍用近戰武器。熟練的近戰武器可作為法師施法法器。另選雜技、運動、表演或說服熟練。',
'法師|劍詠者|劍歌|3':'附贈動作啟動1分鐘。不能穿甲或持盾；失能、穿甲、持盾或雙手武器攻擊時結束。AC 加智力調整值（至少1），速度加10呎，雜技有優勢，熟練武器攻擊與傷害可用智力，維持專注的體質豁免加智力。智力調整值次數（至少1），長休全回，奧術恢復回一次。',
'法師|劍詠者|額外攻擊|6':'攻擊動作可攻擊兩次；可用一個施法時間為動作的法師戲法代替一次。',
'法師|劍詠者|防禦之歌|10':'劍歌時受傷可用反應花費法術位，每環降低5點傷害。',
'法師|劍詠者|勝利之歌|14':'用動作施法後，可用附贈動作進行一次武器攻擊。',
'遊蕩者|三神後裔|嗜血渴望|3':'30呎內可見敵人剛受傷後浴血但未死亡時，用反應傳送至其5呎內可見空位，接著可近戰攻擊。智力調整值次數（至少1）；長休全回。',
'遊蕩者|三神後裔|恐怖信誓|3':'選班恩（心靈抗性、Minor Illusion）、巴爾（毒素抗性、Blade Ward）或米爾寇（黯蝕抗性、Chill Touch）。戲法採智力；長休可更換。',
'遊蕩者|三神後裔|恐懼打擊|9':'狡詐打擊可支付1d6偷襲骰使目標進行感知豁免，失敗恐慌1分鐘且你對其攻擊有優勢；每回合結束重骰。',
'遊蕩者|三神後裔|惡意靈光|13':'嗜血渴望傳送時選出發位置或目的地，該處10呎內由你選擇的生物受智力調整值傷害，類型與恐怖信誓相同；忽略抗性而非免疫。',
'遊蕩者|三神後裔|恐懼化身|17':'短休回一次嗜血渴望。偷襲傷害骰的1或2可視為3。'}
f=Path('assets/data/feature-5r-full-rules.js');x=f.read_text();d=json.loads(x[x.index('{'):x.rfind('}')+1]);d.update(rules);f.write_text(x[:x.index('{')]+json.dumps(d,ensure_ascii=False,separators=(',',':'))+x[x.rfind('}')+1:])
f=Path('assets/play-status-undo-5r.js');x=f.read_text().replace('"turn"]','"bladesong2024","turn"]',1);x=x.replace('    return out;', '    const deity=state.classChoices2024?.["遊蕩者"]?.scionDeity;if(["班恩","巴爾","米爾寇"].includes(deity))out.scionDeity=deity;\n    return out;',1);x=x.replace('    [...fields,...effectFields].forEach(k => { if(own(old,k))state.play[k]=old[k]; });','    [...fields,...effectFields].forEach(k => { if(own(old,k))state.play[k]=old[k]; });\n    if(own(old,"scionDeity")&&state.classChoices2024?.["遊蕩者"])state.classChoices2024["遊蕩者"].scionDeity=old.scionDeity;');f.write_text(x)
p=Path('index.html');x=p.read_text()
for f in ['assets/data/feature-5r-full-rules.js','assets/play-status-undo-5r.js']:
 h=hashlib.sha256(Path(f).read_bytes()).hexdigest()[:16];x=re.sub(re.escape(f)+r'\?v=[^"]+',f+'?v='+h,x)
p.write_text(x)
