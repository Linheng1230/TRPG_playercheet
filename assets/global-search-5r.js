/* Global 5R search: a read-only index over canonical, already-rendered references. */
(()=>{"use strict";
const $=id=>document.getElementById(id),N=v=>String(v??"").toLocaleLowerCase("zh-Hant").normalize("NFKD").replace(/[\s\-_|｜()（）【】\[\]、，,.']/g,""),E=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));let all=[],active=-1,ime=false;const labels={spell:"法術",item:"魔法物品",equipment:"裝備",creature:"生物",class:"職業",subclass:"子職業",species:"物種",background:"背景",feat:"專長",ability:"能力",condition:"狀態",rule:"規則",profession:"專業",recipe:"製作配方",material:"製作素材",wowClass:"WoW 職業",wowSpec:"WoW 專精",wowSpecies:"WoW 物種",wowBranch:"WoW 分支",wowSpell:"WoW 法術"};
let indexedMode="";
const wow=()=>S?.ruleset==="2024"&&(new URLSearchParams(location.search).get("wow-private")==="1"||houseP0DlcBlocked(S)),
 ed=()=>S?.ruleset||"2024", mode=()=>wow()?"wow:"+(window.WowDlcPublicMetadata?"ready":"pending"):houseP0Enabled()?"house:"+S.level+":"+(S.houseP0.professionChoices?.primary||"")+"/"+(S.houseP0.professionChoices?.secondary||""):ed(),
 later=f=>requestAnimationFrame(()=>requestAnimationFrame(f)),
 find=(selector,value)=>[...document.querySelectorAll(selector)].find(n=>N(n.textContent)===N(value));
function show(node){
 if(!node)return false;
 const d=node.closest("details");if(d)d.open=true;
 node.scrollIntoView({block:"center",behavior:"instant"});node.classList.add("flash");
 setTimeout(()=>node.classList.remove("flash"),1200);return true;
}
function reveal(target,tries=24){
 if(show(target?.()))return;
 if(tries>0)requestAnimationFrame(()=>reveal(target,tries-1));
}
function ref(step,tab,prepare,target){refTab=tab;prepare?.();go(step);/* Combat cards are rendered synchronously by go(); do not defer their open state to animation frames. */if((tab==="conditions"||tab==="actions")&&show(target?.()))return;later(()=>reveal(target))}
function add(type,name,aliases,open,meta="",id=""){
 if(!name)return;
 const names=[...new Set([name,...(aliases||[]),...(window.SearchMatch5R?.aliasesFor(name)||[])].filter(Boolean).map(String))];
 all.push({type,name:String(name),aliases:names,keys:[...new Set(names.map(N).filter(Boolean))],open,meta,id});
}
function aliasIndex(){
 const index=new Map();
 const put=(kind,zh,alias)=>{
  if(!zh||!alias)return;
  const k=kind+"|"+N(zh);
  if(!index.has(k))index.set(k,new Set());
  index.get(k).add(alias);
 };
 for(const [kind,table] of Object.entries(NAMES5R||{})){
  if(!table||typeof table!=="object")continue;
  for(const [key,value] of Object.entries(table)){
   const zh=typeof value==="string"?value:value?.zh;
   let en=typeof value==="object"&&value?.en?value.en:key;
   if(kind==="subclasses")en=key.split("|").slice(1).join("|");
   if(kind==="classFeatures"||kind==="subclassFeatures"){
    const parts=key.split("|");
    if(!/^\d+$/.test(parts.at(-1)||""))continue;
    put(kind+":"+parts[0]+"|"+parts.at(-1),zh,parts.at(-2));
    continue;
   }
   put(kind,zh,en);
  }
 }
 for(const [kind,table] of Object.entries(NAME_MIGRATIONS_5R||{})){
  for(const [old,shown] of Object.entries(table||{})){
   if(typeof shown==="string")put(kind,shown,old);
  }
 }
 const spellNames=Object.keys({...globalThis.SPELLS_2024_LEGACY_NAMES,...SPELL_NAME_MIGRATIONS_2024,...SPELL_DISPLAY_SOURCE_BY_NAME_2024});
 if(ed()==="2024")for(const old of spellNames)put("spellLegacy",normalizeSpellName2024(old),old);
 else for(const [old,shown] of Object.entries(PHB14_SPELL_ALIAS||{}))put("spellLegacy",shown,old);
 return (kind,...names)=>[...new Set(names.flatMap(n=>[...(index.get(kind+"|"+N(n))||[])]))];
}
function build(){
 all=[];indexedMode=mode();
 if(wow()){
  // WoW rules option: search indexes the WoW catalogue
  // (13 classes / 40 specializations / 16 species chapters / 5 branches),
  // source-labelled; no authorization gate.
  const meta=window.WowDlcPublicMetadata;if(!meta)return;
  const open=section=>()=>window.WowDlcEntry?.openCatalog?.(section);
  const note="WoW 擴充・註明來源";
  for(const c of meta.classes||[])add("wowClass",c.zh,[c.en,c.id],open("classes"),c.en+" · "+note,"wow-class:"+c.id);
  const classById=new Map((meta.classes||[]).map(c=>[c.id,c]));
  for(const x of meta.specializations||[]){const c=classById.get(x.classId);add("wowSpec",(c?c.zh+"・":"")+x.zh,[x.en,(c?c.en+" ":"")+x.en,x.id],open("specializations"),"Lv3 選擇 · "+note,"wow-spec:"+x.id)}
  for(const x of meta.species||[])add("wowSpecies",x.zh,[x.en,x.id],open("species"),x.en+" · "+note,"wow-species:"+x.id);
  for(const x of meta.branches||[])add("wowBranch",x.zh,[x.id],open("branches"),note,"wow-branch:"+x.id);
  return;
 }
 const version=ed(),aliases=aliasIndex();
 for(const x of spellDb()){
  const n=version==="2024"?spellDisplayZh2024(x):x.n;
  const en=x.eng||spellMetaDb()[x.n]?.eng||"";
  add("spell",n,[x.n,en,x.srcLabel||"",x.expansion==="AU"?"AU Arcana Unleashed":x.expansion==="FRHOF"?"費倫 Faerûn Heroes of Faerûn":"",...aliases("spellLegacy",x.n),...(version==="2024"?aliases("spells",n,x.n):[])],()=>gotoSpell(x.n),[en,x.lv?x.lv+" 環":"戲法",x.srcLabel||""].filter(Boolean).join(" · "),x.n);
 }
 if(version==="2024"){
  for(const x of window.ZIZI_5R_MAGIC_ITEMS||[]){
   if((window.SRD52PlusOneWeapons?.find(x.id)||window.SRD52PlusOneWeapons?.armorFind(x.id))&&!window.SRD52PlusOneWeapons.supported(S))continue;
   const z=prItemZh(x),n=z.nameZh||x.name;
   add("item",n,[x.name,...aliases("items",n)],()=>ref(13,"item",()=>Object.assign(itemRefState,{q:x.name,rarity:"all",attune:"all"}),()=>find(".item-card .pr-name",n+"｜"+x.name)?.closest(".item-card")),[x.name,PR_RARITY[x.rarity],window.ShopMarket5R?.quote(x)?.label].filter(Boolean).join(" · "),x.id);
  }
  for(const x of window.ZIZI_5R_CREATURES||[]){
   const z=prCreatureZh(x),n=z.nameZh||x.name;
   add("creature",n,[x.name,...prTags(x)],()=>ref(13,"creature",()=>{Object.assign(creatureRefState,{q:x.name,cr:"all"});["mode","source","size","type"].forEach(k=>creatureRefState[k]?.clear())},()=>find(".creature-card .pr-name",n+"｜"+x.name)?.closest(".creature-card")),[x.name,"CR "+(x.cr??"—"),prTags(x).find(t=>t.startsWith("參考價 "))].filter(Boolean).join(" · "),x.id);
  }
 }
 const detailedTools=new Set();
 if(version==="2024")for(const t of window.ZIZI_5R_TOOL_REFERENCE?.tools||[]){
  detailedTools.add(t.zh);
  add("equipment",t.zh,[t.en,...aliases("tools",t.zh),...aliases("items",t.zh)],()=>{
   refTab="tool";go(8);
   document.querySelector('[data-tool-group="all"]')?.click();
   const q=$("toolRefQ");if(q){q.value=t.en;q.dispatchEvent(new Event("input",{bubbles:true}))}
   setTimeout(()=>reveal(()=>find(".tool-ref-card .pr-name",t.zh+" "+t.en)?.closest(".tool-ref-card"),90),200); // after 110ms search debounce re-render
  },t.en+" · 工具 · "+t.price,t.en);
 }
 for(const x of shopCatalog()){
  if(x.marketKind==="magic"||x.cat==="魔法物品")continue;
  const kind=x.id.startsWith("w:")?"weapons":x.id.startsWith("a:")?"armors":x.id.startsWith("t:")?"tools":"";
  const n=kind?displayName5R(kind,x.n):x.n;
  if(kind==="tools"&&(detailedTools.has(n)||detailedTools.has(x.n)))continue;
  add("equipment",n,[x.n,...aliases("items",n,x.n),...aliases(kind,n,x.n)],()=>{
   if(kind==="weapons"){
    ref(8,"weapon",null,()=>[...document.querySelectorAll("#refBody tr")].find(r=>N(r.cells?.[0]?.textContent)===N(n)));
   }else{
    Object.assign(shopFilter,{q:n,cat:x.cat,showAll:true});go(10);
    later(()=>reveal(()=>document.querySelector('[data-buy="'+CSS.escape(x.id)+'"]')?.closest(".shop-item")));
   }
  },version==="2024"?[x.cat,x.priceLabel||(Number.isSafeInteger(x.cp)?priceText(x.cp):"DM 核價")].join(" · "):x.cat,x.id);
 }
 if(version==="2024")for(const c of CLASSES){
  const n=displayName5R("classes",c.n);
  add("class",n,[c.n,CLASS_REF_EN_5R[c.n],...aliases("classes",n,c.n)],()=>ref(12,"class",()=>Object.assign(classRefState5R,{className:c.n,subName:"",band:"all",q:""}),()=>$("cr5rDetail")),CLASS_REF_EN_5R[c.n]||"職業",c.n);
  for(const sub of PROG_2024[c.n]?.subs||[]){
   const sn=displayName5R("subclasses",sub.n),title=bilingualProperTitle5R("subclasses",sub,c.n);
   const srcLabel=typeof subclassSourceLabel5R==="function"?subclassSourceLabel5R(sub):"";
   add("subclass",sn,[sub.n,title,sub.en||"",srcLabel,...aliases("subclasses",sn,sub.n)],()=>ref(12,"class",()=>Object.assign(classRefState5R,{className:c.n,subName:sub.n,band:"all",q:""}),()=>$("cr5rTimeline")),n+" · "+title+(srcLabel?" · "+srcLabel:""),c.n+"|"+sub.n);
  }
 }
 for(const [type,kind,rows] of [["species","species",version==="2014"?SPECIES_2014:SPECIES_2024],["background","backgrounds",version==="2014"?BACKGROUNDS_2014:BACKGROUNDS_2024]]){
  for(const x of rows){
   const n=displayName5R(kind,x.n),title=bilingualProperTitle5R(kind,x.n);
   add(type,n,[x.n,title,...aliases(type==="species"?"races":kind,n,x.n)],()=>ref(12,type,null,()=>find(".catalog-reference-grid .asi-block h3",title)?.closest("article")),title,x.n);
  }
 }
 for(const f of version==="2024"?featReferenceRows5R():GFEATS){
  const id=f.id||f.n,n=canonicalFeatName5R(f),en=version==="2024"?(f.en||window.ZIZI_5R_FEAT_RULES?.[id]?.eng||NAMES5R.feats?.[id]?.en||""):"";
  add("feat",n,[f.n,en,id,...aliases("feats",n,f.n)],()=>ref(12,"gfeat",()=>{Object.assign(gfeatRefFilter,{q:n,category:"all",purpose:"all",source:"all",eligibleOnly:false,edition:f.source==="doki-v9.1"?"house":"official"});gfeatRefFilter.abilities.clear()},()=>version==="2024"?document.querySelector('[data-gfeat-id="'+CSS.escape(id)+'"]'):[...document.querySelectorAll("#refBody tr")].find(r=>N(r.cells?.[0]?.textContent)===N(n))),en||"專長",id);
 }
 if(version==="2024"){
  for(const r of abilityRefRows()){
   const id=r.id||[r.kind,r.source,r.level,r.name].join("|");
   add("ability",r.name,[r.id,NAMES5R.feats?.[r.id]?.en,...aliases("classFeatures:"+CLASS_REF_EN_5R[r.classId]+"|"+r.level,r.name),...aliases("subclassFeatures:"+CLASS_REF_EN_5R[r.classId]+"|"+r.level,r.name),...aliases("activeOptions",r.name),...aliases("speciesTraits",r.name)],()=>ref(8,"ability",()=>{const f=abilityRefFilter;f.q=r.name;f.mode="all";f.actions.clear();f.categories.clear();f.classes.clear();f.subclasses.clear();f.levelBands.clear();if(["class","subclass","choice"].includes(r.kind)){f.categories.add("class");f.classes.add(r.classId);if(r.kind==="subclass")f.subclasses.set(r.classId,new Set([r.subclassId]))}},()=>[...document.querySelectorAll(".ability-ref-card")].find(n=>N(n.querySelector(".ability-ref-name")?.textContent)===N(r.name)&&N(n.querySelector(".ability-ref-source")?.textContent)===N(r.source+" · "+r.level+"級"))),r.source+" · "+r.level+"級",id);
  }
  for(const [tab,rows,type,filter] of [["conditions",COMBAT_CONDITIONS_5R,"condition","all"],["conditions",COMBAT_HAZARDS_5R,"rule","hazard"],["actions",[...COMBAT_ACTIONS_5R,...COMBAT_OTHER_5R],"rule",""]]){
   for(const x of rows)add(type,x[0],[x[1]],()=>ref(8,tab,()=>{if(filter)combatConditionFilter5R=filter},()=>find("#refBody .rc-card summary > span:not(.rc-summary-short)",x[1])?.closest(".rc-card")),x[1],x[1]);
  }
  for(const n of Object.keys(MASTERY)){
   const shown=displayName5R("masteries",n);
   add("rule",shown,[n,...aliases("masteries",shown,n)],()=>ref(8,"mastery",null,()=>find(".asi-block .t",shown)?.closest(".asi-block")),"武器精通",n);
  }
 }
 if(version==="2024"&&window.HouseRulesP0?.professionRecipes){
  const house=houseP0Enabled(),api=window.HouseRulesP0;
  const catalog=api.projectProfessionRecipeCatalog({ruleset:S.ruleset,profile:house?S.houseP0.profile:null,selection:house?S.houseP0.professionChoices:null,totalLevel:S.level,proficiencyBonus:pb(),recipes:api.professionRecipes,materials:api.professionMaterials});
  if(catalog.ok){
   for(const r of catalog.recipes)add("recipe",r.name,[r.id,r.english,r.sourceLabel,craftRecipePreviewEffect5R(r),...r.tools,...r.ingredients.map(i=>i.name)],()=>{craftCatalogPending5R={view:"recipes",q:r.name,source:r.mode,tier:r.tier};ref(13,"craft",null,()=>document.querySelector('[data-hpc-recipe="'+CSS.escape(r.id)+'"]'))},(r.sourceLabel||"")+" · "+r.hours+" 小時",r.id);
   const recipeById=new Map(catalog.recipes.map(r=>[r.id,r])),materialNameCounts=new Map();
   for(const m of catalog.materials)if(m.id.startsWith("srd52.paid-base."))materialNameCounts.set(m.name,(materialNameCounts.get(m.name)||0)+1);
   for(const m of catalog.materials){
    const sameName=m.id.startsWith("srd52.paid-base.")&&materialNameCounts.get(m.name)>1;
    const recipeNames=sameName?m.recipeIds.map(id=>recipeById.get(id)?.name).filter(Boolean):[];
    const meta=[m.sourceLabel||"製作素材",recipeNames.length?"對應配方："+recipeNames.join("、"):""].filter(Boolean).join(" · ");
    add("material",m.name,[m.id,m.category,m.sourceLabel,m.acquisition],()=>{craftCatalogPending5R={view:"materials",q:m.name,source:m.mode,materialId:m.id};ref(13,"craft",null,()=>document.querySelector('[data-hpc-material="'+CSS.escape(m.id)+'"]'))},meta,m.id);
   }
   for(const r of (api.professionOfficialReferenceRecipes||[]).filter(x=>x.referenceOnly))add("recipe",r.name,[r.id,r.english,r.category,r.sourceLabel,r.requirement,r.materialSummary,r.effect,...r.tools],()=>{craftCatalogPending5R={view:"official",q:r.name,source:"official"};ref(13,"craft",null,()=>document.querySelector('[data-official-craft-recipe="'+CSS.escape(r.id)+'"]'))},(r.sourceLabel||"")+" · 官方速查 · "+r.hours+" 小時",r.id);
  }
 }
 if(mode().startsWith("house"))for(const p of window.HouseRulesP0.professionOptions){
  add("profession",p.name,[p.id],()=>{go(2);later(()=>reveal(()=>{
   const grouped=window.HouseRulesP0?.professionCreatorOptions?.find(option=>option.tools?.some(tool=>tool.id===p.id));
   const card=id=>document.querySelector('[data-profession-card="'+CSS.escape(id)+'"]');
   return card(p.id)||(grouped?card(grouped.id):null);
  }))},"生活技能",p.id);
 }
}
const derived=x=>(x.type==="recipe"||x.type==="material")?1:0;
let lastTotal=0;
function rows(q){
 if(indexedMode!==mode())build();
 const needle=N(q);if(!needle)return [];
 const matched=[];
 for(let i=0;i<all.length;i++){
  const x=all[i];let score=9;
  if(window.SearchMatch5R){const s=SearchMatch5R.score(x.keys,q);score=s<0?9:s}
  else for(const v of x.keys){if(v===needle){score=0;break}if(v.startsWith(needle))score=Math.min(score,1);else if(v.includes(needle))score=Math.min(score,2)}
  if(score<9)matched.push({...x,s:score,i});
 }
 matched.sort((a,b)=>(a.s>=4?1:0)-(b.s>=4?1:0)||a.s-b.s||derived(a)-derived(b)||Number(a.type==="ability")-Number(b.type==="ability")||a.name.localeCompare(b.name,"zh-Hant")||a.i-b.i);
 lastTotal=matched.length;
 return matched.slice(0,36);
}
function suggest(q){
 const SM=window.SearchMatch5R;if(!SM)return [];
 const ts=SM.terms(q),needle=SM.norm(q);if(!needle)return [];
 const cand=[];
 for(let i=0;i<all.length;i++){
  const x=all[i];let rank=9;
  for(const k of x.keys){
   if(k.length>=2&&needle.includes(k))rank=Math.min(rank,0);
   else if(ts.some(t=>t.length>=2&&k.includes(t)))rank=Math.min(rank,1);
   else if(needle.length>=2&&k.startsWith(needle.slice(0,2)))rank=Math.min(rank,2);
  }
  if(rank<9)cand.push({x,rank,i});
 }
 return cand.sort((a,b)=>a.rank-b.rank||derived(a.x)-derived(b.x)||a.x.name.localeCompare(b.x.name,"zh-Hant")||a.i-b.i).slice(0,5).map(c=>c.x);
}
function render(){const input=$("globalSearch5RInput"),box=$("globalSearch5RResults"),r=rows(input.value);active=r.length&&active>=0?Math.min(active,r.length-1):-1;box.hidden=!input.value.trim();input.setAttribute("aria-expanded",String(!box.hidden));input.setAttribute("aria-activedescendant",active<0?"":"gs5r-option-"+active);box._rows=r;box._suggests=[];
 if(r.length)box.innerHTML=(lastTotal>r.length?'<div class="gs5r-count" role="status">共 '+lastTotal+' 項結果，顯示前 '+r.length+' 項</div>':"")+r.map((x,i)=>'<button id="gs5r-option-'+i+'" type="button" class="gs5r-result" role="option" aria-selected="'+(i===active)+'" data-gs-index="'+i+'"><span class="gs5r-name">'+E(x.name)+'</span><span class="gs5r-type">'+E(labels[x.type]||x.type)+'</span><span class="gs5r-meta">'+E(x.meta||x.aliases.find(a=>a!==x.name)||"")+'</span></button>').join("");
 else if(input.value.trim()){const sug=suggest(input.value);box._suggests=sug;box.innerHTML='<div class="gs5r-empty" role="status">'+(wow()?'找不到 WoW 目錄名稱。':'找不到符合的項目。')+'</div>'+(sug.length?'<div class="gs5r-suggest-label">你是不是要找：</div>'+sug.map((x,i)=>'<button type="button" class="gs5r-result" data-gs-suggest="'+i+'"><span class="gs5r-name">'+E(x.name)+'</span><span class="gs5r-type">'+E(labels[x.type]||x.type)+'</span><span class="gs5r-meta">'+E(x.meta||x.aliases.find(a=>a!==x.name)||"")+'</span></button>').join(""):"")}
 else box.innerHTML='<div class="gs5r-empty" role="status">'+(wow()?'找不到 WoW 目錄名稱。':'找不到目前規則版本可用的項目。')+'</div>'}
function choose(i){const box=$("globalSearch5RResults"),x=box._rows?.[i],input=$("globalSearch5RInput");if(!x)return;if(indexedMode!==mode()){build();active=-1;render();return}box.hidden=true;input.value="";input.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant");x.open()}
function chooseSuggest(i){const box=$("globalSearch5RResults"),x=box._suggests?.[i],input=$("globalSearch5RInput");if(!x)return;if(indexedMode!==mode()){build();active=-1;render();return}box.hidden=true;input.value="";input.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant");x.open()}
function install(){const mount=$("globalSearch5RMount");if(!mount)return;mount.innerHTML='<div class="gs5r"><label class="gs5r-sr" for="globalSearch5RInput">全域規則搜尋</label><input id="globalSearch5RInput" class="gs5r-input" type="search" role="combobox" autocomplete="off" spellcheck="false" aria-controls="globalSearch5RResults" aria-expanded="false" aria-autocomplete="list" placeholder="搜尋規則、法術、裝備…"><span class="gs5r-key" aria-hidden="true">Ctrl K</span><div id="globalSearch5RResults" class="gs5r-results" role="listbox" hidden></div></div>';const input=$("globalSearch5RInput"),box=$("globalSearch5RResults");input.addEventListener("compositionstart",()=>ime=true);input.addEventListener("compositionend",()=>{ime=false;active=-1;render()});input.addEventListener("input",()=>{if(!ime){active=-1;render()}});input.addEventListener("focus",render);input.addEventListener("keydown",e=>{if(ime||e.isComposing)return;const r=box._rows||[];if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(r.length){active=active<0?(e.key==="ArrowDown"?0:r.length-1):(active+(e.key==="ArrowDown"?1:r.length-1))%r.length;render()}}else if(e.key==="Enter"&&r.length){e.preventDefault();choose(active<0?0:active)}else if(e.key==="Escape"){box.hidden=true;input.value="";input.setAttribute("aria-expanded","false");input.blur()}});box.addEventListener("click",e=>{const b=e.target.closest("[data-gs-index]");if(b)choose(+b.dataset.gsIndex);const s=e.target.closest("[data-gs-suggest]");if(s)chooseSuggest(+s.dataset.gsSuggest)});document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();input.focus();input.select()}});document.addEventListener("click",e=>{if(!mount.contains(e.target)){box.hidden=true;input.setAttribute("aria-expanded","false")}});build();window.GlobalSearch5R=Object.freeze({rebuild:()=>{build();active=-1;render()},refreshMode:()=>{if(indexedMode!==mode()){build();active=-1;render()}},count:()=>{if(indexedMode!==mode())build();return all.length},total:q=>{rows(q);return lastTotal},results:q=>rows(q).map(x=>({name:x.name,type:x.type,id:x.id}))});
 const gsq=new URLSearchParams(location.search).get("gsq");if(gsq){input.value=gsq;active=-1;render()}}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",install,{once:true}):install()})();
