/* 2024 職業速查：僅投影既有 CLASSES / PROG_2024 / canonical Feature rules，不維護第二份規則。 */
const classRefState5R={className:"野蠻人",subName:"",band:"all",q:""};
const CLASS_REF_EN_5R={野蠻人:"Barbarian",吟遊詩人:"Bard",牧師:"Cleric",德魯伊:"Druid",戰士:"Fighter",武僧:"Monk",聖武士:"Paladin",遊俠:"Ranger",遊蕩者:"Rogue",術士:"Sorcerer",邪術師:"Warlock",法師:"Wizard"};
function cr5rEsc(value){return escFeatureHTML(String(value==null?"":value));}
function cr5rTitle(cls,sub,name,level){
 const clean=String(name||"").trim();
 return typeof displayFeatureName5R==="function"?displayFeatureName5R(cls,sub,clean,level):clean;
}
function cr5rSplit(value){return String(value||"").split("、").map(s=>s.trim()).filter(Boolean);}
/* 規則正文只取 canonical 原文；以下僅負責閱讀排版，不另存摘要或改動機制。 */
function cr5rRuleText5R(value){return typeof featureSemanticHTML5R==="function"?featureSemanticHTML5R(value,false):cr5rEsc(value)}
function cr5rRuleHTML(value){
 const source=String(value||"").replace(/\r\n?/g,"\n").trim();
 if(!source)return "";
 // Explicitly numbered, named entries are authored as one line each; render
 // them separately instead of packing two unrelated options into one paragraph.
 const lines=source.split("\n").map(s=>s.trim()).filter(Boolean);
 const named=/^(\d{1,2})[ \t]+([^：:\n]{1,20})[：:]\s*(.+)$/u;
 if(lines.filter(line=>named.test(line)).length>=2){
  const blocks=[];let prose=[];
  const flush=()=>{if(prose.length){blocks.push(cr5rRuleHTML(prose.join(" ")));prose=[];}};
  for(const line of lines){
   const entry=line.match(named);
   if(!entry){
    // Explicit introductory labels are separated too; don't join two different
    // timing or resource rules into a single heading-less paragraph.
    const intro=line.match(/^(隨機引導|控制引導|持續時間|釋放靈魂|學習選項|使用時機|使用次數|豁免DC)[:：]\s*(.+)$/u);
    if(intro){flush();blocks.push('<p class="cr5r-rule-lead"><strong>'+cr5rEsc(intro[1])+'：</strong>'+cr5rRuleText5R(intro[2])+'</p>');}
    else prose.push(line);
    continue;
   }
   flush();
   blocks.push('<section class="cr5r-numbered-option" data-cr5r-numbered-option="'+cr5rEsc(entry[1])+'"><h4 class="cr5r-rule-heading">'+cr5rEsc(entry[1]+" "+entry[2])+'</h4>'+cr5rRuleHTML(entry[3])+'</section>');
  }
  flush();return blocks.join("");
 }
 // Expansions with explicitly authored effect labels or slot rows are not
 // prose paragraphs. Keep one readable line per label/level, including on phones.
 const explicit=/^(遠古護甲|潛獵報復|不安靈光|武器掌握|暗影|開鎖|藤蔓|死亡喪鐘|生命精華|靈魂詢問|取得信物|飛行|朦朧形體|虛體移動|死亡輓歌|死亡吸引|強化法術|頑固法術|傷害|使用次數|目標|戲法|準備法術|準備法術數量（按武僧等級）|法術位數量（按武僧等級）|\d+(?:–\d+)? 級)[:：]\s*(.*)$/u;
 if(lines.filter(line=>explicit.test(line)).length>=2){
  return lines.map(line=>{
   const entry=line.match(explicit);
   if(entry)return '<p class="cr5r-explicit-rule-line"><strong>'+cr5rEsc(entry[1])+'：</strong>'+cr5rRuleText5R(entry[2])+'</p>';
   return '<p>'+cr5rRuleText5R(line)+'</p>';
  }).join("")+(typeof conditionCardsHTML5R==="function"?conditionCardsHTML5R(source,{edition:"2024"}):"");
 }
 // 上游以空格串接子項與條列，先還原可識別的自然分界。
 const prepared=source.replace(/：[ \t]+(?=[\u3400-\u9fff])/g,"：\n");
 const chunks=(prepared.match(/[^。！？\n]+(?:[。！？]+)?[ \t]*|\n+/g)||[])
   .map(s=>s.trim()).filter(Boolean);
 let html="",paragraph=[],items=[],offerList=false;
 function flushParagraph(){
  if(paragraph.length){html+='<p>'+cr5rRuleText5R(paragraph.join(" "))+'</p>';paragraph=[];}
 }
 function flushItems(){
  if(items.length){html+='<ul class="cr5r-rule-list">'+items.map(x=>'<li>'+cr5rRuleText5R(x)+'</li>').join("")+'</ul>';items=[];}
 }
 for(const chunk of chunks){
  const heading=/^[\u3400-\u9fff（）「」· ]{2,18}[A-Z][A-Za-z0-9'(), \-]{2,56}[。！？]$/.test(chunk);
  if(heading){
   flushParagraph();flushItems();offerList=false;
   html+='<h4 class="cr5r-rule-heading">'+cr5rEsc(chunk)+'</h4>';
   continue;
  }
  if(chunk.endsWith("：")){
   flushParagraph();flushItems();
   html+='<p class="cr5r-rule-lead">'+cr5rEsc(chunk)+'</p>';
   offerList=/以下|下列|任一|選項|方式/.test(chunk);
   continue;
  }
  if(offerList&&chunk.length<=52){
   flushParagraph();items.push(chunk);continue;
  }
  flushItems();offerList=false;
  paragraph.push(chunk);
  if(paragraph.length>=2||paragraph.join("").length>=115)flushParagraph();
 }
 flushParagraph();flushItems();
 return html+(typeof conditionCardsHTML5R==="function"?conditionCardsHTML5R(source,{edition:"2024"}):"");
}
function cr5rRule(cls,sub,raw,level){
 const db=window.ZIZI_5R_FULL_FEATURE_RULES||{};
 const name=String(raw||"").trim();
 const base=name.replace(/\([^)]*\)|（[^）]*）/g,"").replace(/增至\s*\d+\s*種.*$/,"").trim();
 const keys=[name,base];
 // Nested options are a separate canonical projection, not part of the flattened parent.
 for(const k of keys){
  const id=[cls,sub||"",k,level].join("|");
  const nested=window.ZIZI_5R_NESTED_CHOICE_RULES?.[id];
  if(nested)return {text:nested.intro,canonical:true,nested};
 }
 const candidates=[];
 keys.forEach(k=>{
  candidates.push(cls+"|"+(sub||"")+"|"+k+"|"+level);
  if(sub)candidates.push(cls+"||"+k+"|"+level);
 });
 for(const id of candidates)if(db[id])return {text:window.playerFeatureRuleText2024?.(db[id])??db[id],canonical:true};
 // 只能取同一職業／子職業之原有特性；不把其他職業的同名特性混進來。
 if(typeof window.resolveFeatureRule2024==="function"){
  for(const k of keys){
   const text=window.resolveFeatureRule2024(cls,sub||"",k,level);
   if(text)return {text,canonical:true};
  }
 }
 const fallback=(typeof CLASSDESC_2024!=="undefined"&&CLASSDESC_2024[cls]||{})[base]
   ||(typeof SUBD!=="undefined"&&SUBD[base])
   ||(typeof FDESC!=="undefined"&&FDESC[base])||"";
 return {text:fallback,canonical:false};
}
/* Encyclopedia is always 2024 and shows every available option, not character State. */
function cr5rNestedHTML(nested){
 if(!nested)return "";
 return '<section data-cr5r-supplement="nested" aria-label="可選能力">'+
  '<p class="cr5r-rule-lead">可選 '+cr5rEsc(nested.count)+' 項；依上方取得或更換時機，不會同時取得全部效果。</p>'+
  nested.options.map(o=>'<div data-cr5r-option="'+cr5rEsc(o.eng)+'"><h4 class="cr5r-rule-heading">'+cr5rEsc(o.name)+' '+cr5rEsc(o.eng)+'</h4>'+cr5rRuleHTML(o.text)+'</div>').join("")+'</section>';
}
function cr5rSpellTables(sub,key,lv){
 if(typeof expansionSubclassSpellAnchor5R==="function"&&expansionSubclassSpellAnchor5R(sub,key,lv)){const table=window.ZIZI_5R_SUBCLASS_SPELLS_ENG?.[sub];return table?[[sub,table]]:[];}
 if(sub==="大地結社"&&key==="結社法術"&&lv===3)return Object.entries(window.ZIZI_5R_LAND_SPELLS_ENG||{});
 const generic=lv===3&&["領域法術","結社法術","誓言法術","流派法術","起源法術","宗主法術"].includes(key);
 const expansion=(window.ZIZI_5R_SUBCLASS_EXPANSION?.spellFeatures?.[sub]||[]).includes(key);
 if(!generic&&!expansion)return [];
 const table=window.ZIZI_5R_SUBCLASS_SPELLS_ENG?.[sub];
 return table?[[sub,table]]:[];
}
function cr5rSpellTableHTML(tables){
 return tables.map(([title,rows])=>'<section data-cr5r-spell-table="'+cr5rEsc(title)+'"><h4 class="cr5r-rule-heading">'+cr5rEsc(title)+'｜固定準備法術</h4><ul class="cr5r-rule-list">'+Object.entries(rows).sort((a,b)=>+a[0]-+b[0]).map(([lv,names])=>'<li data-cr5r-spell-level="'+cr5rEsc(lv)+'"><strong>'+cr5rEsc(lv)+' 級：</strong>'+names.map(en=>'<button type="button" class="sref inline-link" data-cr5r-spell="'+cr5rEsc(en)+'" data-sref="'+cr5rEsc(spellNameFromEng2024(en)||en)+'">'+cr5rEsc(spellNameFromEng2024(en)||en)+'</button>').join('、')+'</li>').join("")+'</ul></section>').join("");
}
function cr5rFeatureBody(rule,sub,key,lv){
 const tables=cr5rSpellTables(sub,key,lv);
 let body=rule.text;
 // These two flattened source records already carry their five spell rows.
 // Remove ONLY that known inline table; preserve all following mechanical text.
 if(tables.length&&sub==="精類浪遊者")body=body.replace(/妖精漫遊者法術\s+3｜\S+\s+5｜\S+\s+9｜\S+\s+13｜\S+\s+17｜\S+\s*/," ");
 if(tables.length&&sub==="幽域追獵者")body=body.replace(/幽域追獵者法術\s+3｜\S+\s+5｜\S+\s+9｜\S+\s+13｜\S+\s+17｜\S+\s*/," ");
 const maneuvers=sub==="戰鬥大師"&&key==="戰鬥優勢"&&lv===3?Object.entries(window.ZIZI_5R_MANEUVERS||{}):[];
 const menu=maneuvers.length?'<details data-cr5r-supplement="maneuvers"><summary>完整戰技選項（'+maneuvers.length+' 項）</summary>'+maneuvers.map(([name,text])=>'<div data-cr5r-maneuver="'+cr5rEsc(name)+'"><h4 class="cr5r-rule-heading">'+cr5rEsc(displayName5R("maneuvers",name))+'</h4>'+cr5rRuleHTML(text)+'</div>').join("")+'</details>':"";
 return cr5rRuleHTML(body)+cr5rNestedHTML(rule.nested)+cr5rSpellTableHTML(tables)+menu;
}
function cr5rSpellTier(prog,lv){
 if(prog.caster==="full")return "最高 "+Math.min(9,Math.ceil(lv/2))+" 環法術位";
 if(prog.caster==="half")return "最高 "+Math.min(5,Math.ceil(lv/4))+" 環法術位";
 if(prog.caster==="pact")return "魔契法術位最高 "+Math.min(5,Math.ceil(lv/2))+" 環";
 return "";
}
function cr5rNumerics(cls,sub,lv){
 return window.ClassResourceMetrics5R.describe(cls,sub,lv,{
  fullSlots:SLOTS_FULL,halfSlots:SLOTS_HALF,pact:PACT,
  thirdSlots:SLOTS_THIRD,thirdPrepared:THIRD_PREP,thirdSubclasses:THIRD_SUBS,
  caster:CASTER,masteries:MAST_COUNT,progression:PROG_2024
 });
}
function cr5rNumericCells(rows){
 return '<div class="cr5r-numeric-grid" aria-label="目前等級資源與施法數值">'+rows.map(r=>
  '<div class="cr5r-numeric-item" data-cr5r-stat="'+cr5rEsc(r.key)+'"'+(r.detail?' title="'+cr5rEsc(r.detail)+'"':'')+'><span>'+cr5rEsc(r.label)+'</span><strong>'+cr5rEsc(r.value)+'</strong></div>'
 ).join("")+'</div>';
}
function cr5rOverview(cls,prog,sub){
 const names=lv=>cr5rLevelRecords(prog,sub,lv).map(x=>cr5rTitle(cls.n,x.sub,x.raw,lv)).join("、")||"—";
 const rows=Array.from({length:20},(_,i)=>{
  const lv=i+1,metrics=cr5rNumerics(cls.n,sub.n,lv);
  const resources=metrics.filter(r=>!["spell-slots","cantrips","prepared","spellbook"].includes(r.key));
  const spells=metrics.filter(r=>["spell-slots","cantrips","prepared","spellbook"].includes(r.key));
  const text=a=>a.map(r=>cr5rEsc(r.label)+"："+cr5rEsc(r.value)).join("；")||"—";
  return '<tr data-cr5r-overview-lv="'+lv+'"><th scope="row">'+lv+'</th><td>+'+(2+Math.floor((lv-1)/4))+'</td><td>'+text(resources)+'</td><td>'+text(spells)+'</td><td>'+cr5rEsc(names(lv))+'</td></tr>';
 }).join("");
 return '<details class="cr5r-overview"><summary>查看 '+cr5rEsc(displayName5R("classes",cls.n))+'／'+cr5rEsc(displayName5R("subclasses",sub.n))+' 的 1～20 等完整數值總表</summary>'
 +'<div class="cr5r-overview-scroll" role="region" aria-label="職業 1 到 20 級成長數值表" tabindex="0"><table><thead><tr><th scope="col">等級</th><th scope="col">熟練</th><th scope="col">資源／成長</th><th scope="col">法術</th><th scope="col">取得特性</th></tr></thead><tbody>'+rows+'</tbody></table></div></details>';
}
function cr5rLevelRecords(prog,sub,lv){
 const rows=cr5rSplit(prog.f[lv]).map(raw=>({raw,kind:"職業",sub:""}));
 if(sub)cr5rSplit(sub.f[lv]).forEach(raw=>rows.push({raw,kind:"子職業",sub:sub.n}));
 if((prog.asi||[]).includes(lv))rows.push({raw:"屬性值提升／通用專長",kind:"升級",sub:"",general:true});
 if(lv===19)rows.push({raw:"史詩恩賜專長",kind:"升級",sub:"",general:true});
 return rows;
}
function cr5rCards(cls,prog,sub){
 return Array.from({length:20},(_,i)=>{
  const lv=i+1,rows=cr5rLevelRecords(prog,sub,lv),metrics=cr5rNumerics(cls.n,sub.n,lv);
  const band=classRefState5R.band;
  if(band!=="all"&&(Math.ceil(lv/5)!==Number(band)))return "";
  const pb=2+Math.floor((lv-1)/4);
  const extras=cr5rSpellTier(prog,lv);
  const headline=rows.map(x=>cr5rTitle(cls.n,x.sub,x.raw,lv)).join("、")||"本級無新增職業特性";
  let blocks=rows.map(x=>{
   const name=cr5rTitle(cls.n,x.sub,x.raw,lv);
   let rule=x.general?{text:lv===19?"於第 19 級依 2024 升級規則取得一項史詩恩賜專長；實際選項與先決條件請參照「專長」速查。":"於此級取得屬性值提升特性，可依 2024 規則選擇適用的通用專長；實際選項與先決條件請參照「專長」速查。",canonical:true}:cr5rRule(cls.n,x.sub,x.raw,lv);
   return '<div class="cr5r-feature" data-cr5r-feature="'+cr5rEsc([cls.n,x.sub,x.raw,lv].join('|'))+'"><div class="cr5r-feature-head"><span class="cr5r-kind">'+cr5rEsc(x.kind)+'</span><strong>'+cr5rEsc(name)+'</strong></div>'
    +(rule.text?'<div class="cr5r-rule">'+cr5rFeatureBody(rule,x.sub,x.raw,lv)+'</div>':'<p class="cr5r-no-rule">本級進程列有此項變動，但目前規則庫沒有獨立的完整說明；請對照職業特性或「能力速查」，勿將本處視為完整規則。</p>')
    +'</div>';
  }).join("");
  if(!rows.length)blocks='<p class="cr5r-level-empty">此級未新增職業／子職業特性；生命值、法術準備及相關數值仍依各職業升級規則進展。</p>';
  return '<details class="cr5r-level" id="cr5rLv'+lv+'"'+(lv===3?' open':'')+'><summary><span class="cr5r-level-badge">Lv '+lv+'</span><span class="cr5r-level-summary"><strong>'+cr5rEsc(headline)+'</strong><small>熟練加值 +'+pb+(extras?' · '+cr5rEsc(extras):'')+'</small></span></summary><div class="cr5r-level-body"><h4 class="cr5r-numeric-heading">本級資源／成長數值</h4>'+cr5rNumericCells(metrics)+'<h4 class="cr5r-feature-heading">本級取得的能力</h4>'+blocks+'</div></details>';
 }).join("");
}
function renderClassRef5R(){
 const classes=CLASSES,dict=PROG_2024;
 const current=classes.find(c=>c.n===classRefState5R.className)||classes[0];
 if(!current)return '<p>無可用的職業資料。</p>';
 classRefState5R.className=current.n;
 const prog=dict[current.n];
 const sub=prog.subs.find(s=>s.n===classRefState5R.subName)||prog.subs[0];
 classRefState5R.subName=sub.n;
 const isLegacy=S.ruleset==="2014";
 const classButtons=classes.map(c=>{
  const active=c.n===current.n;
  return '<button type="button" class="cr5r-class'+(active?' is-active':'')+'" data-cr5r-class="'+cr5rEsc(c.n)+'" aria-pressed="'+active+'"><strong>'+cr5rEsc(displayName5R("classes",c.n))+'</strong><small>'+cr5rEsc(CLASS_REF_EN_5R[c.n]||"")+'</small></button>';
 }).join("");
 const subButtons=prog.subs.map(s=>{
  const active=s.n===sub.n;
  const srcLabel=typeof subclassSourceLabel5R==="function"?subclassSourceLabel5R(s):"";
  return '<button type="button" class="cr5r-sub'+(active?' is-active':'')+'" data-cr5r-sub="'+cr5rEsc(s.n)+'" aria-pressed="'+active+'"><strong>'+cr5rEsc(displayName5R("subclasses",s.n))+'</strong><small>'+cr5rEsc(s.d)+(srcLabel?'（'+cr5rEsc(srcLabel)+'）':'')+'</small></button>';
 }).join("");
 const title=displayName5R("classes",current.n);
 const skills=current.sk.map(n=>cr5rEsc(displayName5R("skills",n))).join("、");
 const bands=[["all","1～20 等"],["1","1～5 等"],["2","6～10 等"],["3","11～15 等"],["4","16～20 等"]].map(x=>{
  const active=x[0]===classRefState5R.band;
  return '<button type="button" class="'+(active?'is-active':'')+'" data-cr5r-band="'+x[0]+'" aria-pressed="'+active+'">'+x[1]+'</button>';
 }).join("");
 return '<section class="cr5r" id="cr5rTop">'
  +'<p class="cr5r-intro">先選職業，再選子職業。下方列出 1～20 等所有等級，點開等級可查職業特性、子職業能力及其效果。內容直接讀取本站 2024 創角／升級的共用規則資料。</p>'
  +(isLegacy?'<p class="cr5r-warning"><strong>規則版本提醒：</strong>目前角色選用 2014；以下職業百科固定展示 2024（5R）規則，不會替換或套用 2014 角色的能力。</p>':'')
  +'<div class="cr5r-section-head"><h3>選擇職業 <small>12 種</small></h3><button type="button" data-cr5r-ability>改用能力速查</button></div>'
  +'<label class="cr5r-search-label" for="cr5rSearch">搜尋職業</label><input id="cr5rSearch" type="search" placeholder="輸入職業中文／英文名稱…" autocomplete="off" value="'+cr5rEsc(classRefState5R.q)+'">'
  +'<div class="cr5r-classes" id="cr5rClasses">'+classButtons+'</div><p id="cr5rNoMatches" class="cr5r-no-matches" hidden>找不到符合的職業。</p>'
  +'<section class="cr5r-detail" id="cr5rDetail"><h3>'+cr5rEsc(title)+' <small>'+cr5rEsc(CLASS_REF_EN_5R[current.n]||"")+'</small></h3><p>'+cr5rEsc(current.desc)+'</p>'
  +'<div class="cr5r-metadata"><span><b>主要屬性</b>'+cr5rEsc(current.pri)+'</span><span><b>生命骰</b>d'+current.hd+'</span><span><b>豁免熟練</b>'+current.saves.map(k=>cr5rEsc(ABN[k]||k)).join("、")+'</span><span><b>技能熟練</b>任選 '+current.skc+' 項</span><span><b>護甲訓練</b>'+cr5rEsc(current.armor)+'</span><span><b>武器熟練</b>'+cr5rEsc(current.weapon)+'</span></div>'
  +'<details class="cr5r-skills"><summary>可選技能一覽</summary><p>'+skills+'</p></details></section>'
  +'<section id="cr5rSubSection" class="cr5r-detail"><div class="cr5r-section-head"><h3>選擇子職業 <small>'+prog.subs.length+' 種 · 3 級起</small></h3><button type="button" data-cr5r-top>返回職業</button></div>'
  +'<div class="cr5r-subs">'+subButtons+'</div><p class="cr5r-sub-note">目前查看：<strong>'+cr5rEsc(displayName5R("subclasses",sub.n))+'</strong>'+(typeof subclassSourceLabel5R==="function"&&subclassSourceLabel5R(sub)?'（'+cr5rEsc(subclassSourceLabel5R(sub))+'）':'')+'。切換子職業後，1～20 等表會同步顯示該子職業的能力。</p></section>'
  +'<section id="cr5rTimeline" class="cr5r-detail"><div class="cr5r-section-head"><h3>1～20 等能力成長</h3><button type="button" data-cr5r-subtop>返回子職業</button></div>'
  +'<div class="cr5r-bands" role="group" aria-label="篩選職業等級">'+bands+'</div>'
  +'<p class="cr5r-progress-note">每級皆列出目前可用的資源上限、準備法術、魔法伎倆與各環法術位（依職業而異）。資源次數依既有角色計算共用數值；未指定角色屬性時以「屬性調整值」表示，不假設實際次數。魔能祈喚是可選數量，並非消耗次數。可展開總表快速比較 1～20 等。</p>'
  +'<div class="cr5r-overview-wrap">'+cr5rOverview(current,prog,sub)+'</div><div class="cr5r-levels">'+cr5rCards(current,prog,sub)+'</div>'
  +'<div class="cr5r-footer"><button type="button" data-cr5r-top>↑ 返回職業列表</button><button type="button" data-cr5r-subtop>↑ 返回子職業</button><button type="button" data-cr5r-ability>前往能力速查</button></div></section>'
  +'<p class="cr5r-source">資料版本：PHB 2024（5R）核心職業 12 種、子職業 48 種，另含費倫擴充 8 種、AU 擴充 8 種、Ravenloft 擴充 6 種，共 70 種（擴充子職業標示來源）。共用本站既有的職業等級進程與完整特性規則；不另建獨立文字副本。</p>'
  +'</section>';
}
function cr5rScrollTo(id){
 requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({behavior:"smooth",block:"start"}));
}
document.addEventListener("input",e=>{
 if(e.target?.id!=="cr5rSearch")return;
 const input=e.target;
 classRefState5R.q=input.value;
 let visible=0;
 document.querySelectorAll("#cr5rClasses [data-cr5r-class]").forEach(btn=>{
  const name=btn.dataset.cr5rClass||"";
  const word=(name+" "+displayName5R("classes",name)+" "+(CLASS_REF_EN_5R[name]||"")).toLocaleLowerCase();
  btn.hidden=window.SearchMatch5R?!!SearchMatch5R.norm(classRefState5R.q)&&!SearchMatch5R.matches([name,displayName5R("classes",name),CLASS_REF_EN_5R[name]||""],classRefState5R.q):!word.includes(classRefState5R.q.trim().toLocaleLowerCase());
  if(!btn.hidden)visible++;
 });
 const empty=document.getElementById("cr5rNoMatches");if(empty)empty.hidden=visible!==0;
});
document.addEventListener("click",e=>{
 const node=e.target.closest?.("[data-cr5r-class],[data-cr5r-sub],[data-cr5r-band],[data-cr5r-top],[data-cr5r-subtop],[data-cr5r-ability]");
 if(!node||!document.getElementById("refBody")?.contains(node))return;
 if(node.hasAttribute("data-cr5r-class")){
  classRefState5R.className=node.dataset.cr5rClass;classRefState5R.subName="";
  classRefState5R.band="all";classRefState5R.q="";
  renderRef();cr5rScrollTo("cr5rDetail");return;
 }
 if(node.hasAttribute("data-cr5r-sub")){
  classRefState5R.subName=node.dataset.cr5rSub;
  renderRef();cr5rScrollTo("cr5rTimeline");return;
 }
 if(node.hasAttribute("data-cr5r-band")){
  classRefState5R.band=node.dataset.cr5rBand;
  renderRef();cr5rScrollTo("cr5rTimeline");return;
 }
 if(node.hasAttribute("data-cr5r-top")){cr5rScrollTo("cr5rTop");return;}
 if(node.hasAttribute("data-cr5r-subtop")){cr5rScrollTo("cr5rSubSection");return;}
 if(node.hasAttribute("data-cr5r-ability"))document.querySelector('#refTabs [data-r="ability"]')?.click();
});