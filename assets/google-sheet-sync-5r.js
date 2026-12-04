/* Native Google Sheets V5.5.1 candidate. Pure plan only: no network, OAuth, storage,
 * rule evaluation, or production activation. Consume the existing workbook collector. */
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.GoogleSheetSync5R=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const VERSION="v5.5.1-core-preview-1",DATA_TAB="網站同步資料";
 const KEYS=["str","dex","con","int","wis","cha"];
 // Explicit source identity → V5.5.1 row, not display-name matching or a second rules table.
 const SKILL_ROWS=Object.freeze({"運動":27,"雜技":28,"巧手":29,"隱匿":30,"奧秘":31,"歷史":32,"調查":33,"自然":34,"宗教":35,"動物馴養":36,"洞悉":37,"醫藥":38,"察覺":39,"求生":40,"欺瞞":41,"威嚇":42,"表演":43,"說服":44});
 const validId=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
 const int=(v,label)=>{if(!Number.isSafeInteger(v))throw Error("Invalid canonical "+label);return v;};
 const str=(v,label)=>{if(typeof v!=="string")throw Error("Invalid canonical "+label);return v;};
 function binding(input){
  if(!input||!validId(input.accountKey)||!validId(input.characterId))throw Error("Unverified owner / character identity");
  return {accountKey:input.accountKey,characterId:input.characterId};
 }
 function selectLinkedFile(files,identity,templateId){
  const key=binding(identity);
  if(!Array.isArray(files))throw Error("Incomplete Drive search");
  const matches=files.filter(f=>f?.appProperties?.dnd5rAccount===key.accountKey&&f.appProperties.dnd5rCharacter===key.characterId);
  if(matches.length>1)throw Error("Multiple linked files; resolve rather than create another");
  if(!matches.length)return null;
  const f=matches[0];
  if(!validId(f.id)||f.id===templateId||f.trashed!==false||f.mimeType!=="application/vnd.google-apps.spreadsheet"||f.capabilities?.canEdit!==true)throw Error("Linked file cannot be updated");
  return {id:f.id,revision:f.appProperties.dnd5rRevision??null};
 }
 function coreValues(snapshot){
  if(!snapshot||!Array.isArray(snapshot.abilities)||snapshot.abilities.length!==6)throw Error("Incomplete canonical abilities");
  const a=new Map(snapshot.abilities.map(v=>[v.key,v]));
  if(a.size!==6||KEYS.some(k=>!a.has(k)))throw Error("Missing canonical ability identity");
  const entries=[
   ["name","C7",str(snapshot.name,"name"),"input"],
   ["player","P7",str(snapshot.player,"player"),"input"],
   ["hpMax","AA27",int(snapshot.hp,"HP maximum"),"derived"],
   ["hpCurrent","X27",int(snapshot.currentHP??snapshot.hp,"HP current"),"input"],
   ["tempHP","AB25",int(snapshot.tempHP,"temporary HP"),"input"],
   ["ac","AN27",int(snapshot.ac?.total,"AC"),"derived"],
   ["initiative","AI27",int(snapshot.initiative,"initiative"),"derived"],
   ["speed","AY18",int(snapshot.speed,"speed"),"input"],
   ["passive","C46",int(snapshot.passive,"passive perception"),"derived"],
   ["pb","C47",int(snapshot.proficiency,"proficiency"),"derived"]
  ];
  for(const [i,k] of KEYS.entries()){
   const x=a.get(k),r=15+i;
   if(typeof x.proficient!=="boolean")throw Error("Invalid save proficiency");
   entries.push([k+".score","G"+r,int(x.score,k+" score"),"input"],
    [k+".mod","J"+r,int(x.mod,k+" modifier"),"derived"],
    [k+".save","W"+r,int(x.save,k+" save"),"derived"],
    [k+".proficient","Q"+r,x.proficient,"input"]);
  }
  return entries.map(([key,cell,value,kind])=>({key,cell,value,kind}));
 }
 function skillValues(snapshot){
  const rows=Object.entries(SKILL_ROWS);
  if(!Array.isArray(snapshot?.skills)||snapshot.skills.length!==rows.length)throw Error("Incomplete canonical skills");
  const byName=new Map(snapshot.skills.map(x=>[x.rawName,x]));
  if(byName.size!==rows.length||rows.some(([n])=>!byName.has(n)))throw Error("Missing canonical skill identity");
  return rows.flatMap(([name,row])=>{
   const s=byName.get(name);
   if(typeof s.proficient!=="boolean"||typeof s.expert!=="boolean"||!Array.isArray(s.parts)||s.expert&&!s.proficient)throw Error("Invalid canonical skill "+name);
   // Read the producer's classification; no bonus recalculation.
   const half=s.parts.some(x=>/萬事通|全能高手|冠軍/.test(x.label)&&x.amount>0);
   return [{key:"skill."+name+".bonus",cell:"C"+row,value:int(s.bonus,name+" bonus"),kind:"derived"},
    {key:"skill."+name+".training",cell:"N"+row,value:s.expert?"x2":s.proficient?"●":half?"½":"",kind:"input"}];
  });
 }
 function addr(a){
  const m=/^([A-Z]+)([1-9]\d*)$/.exec(a);if(!m)throw Error("Invalid A1");
  let c=0;for(const ch of m[1])c=c*26+ch.charCodeAt(0)-64;
  return {rowIndex:Number(m[2])-1,columnIndex:c-1};
 }
 const typed=v=>typeof v==="number"?{numberValue:v}:typeof v==="boolean"?{boolValue:v}:{stringValue:v};
 function update(sheetId,cell,value){
  return {updateCells:{start:{sheetId,...addr(cell)},rows:[{values:[{userEnteredValue:value}]}],fields:"userEnteredValue"}};
 }
 function planCore({snapshot,identity,revision,mainSheetId,dataSheetId,includeSkills=false}){
  const who=binding(identity);
  int(revision,"revision");
  if(revision<0||!Number.isSafeInteger(mainSheetId)||!Number.isSafeInteger(dataSheetId)||mainSheetId<0||dataSheetId<0||mainSheetId===dataSheetId)throw Error("Invalid sheet binding");
  const cells=coreValues(snapshot).concat(includeSkills?skillValues(snapshot):[]);
  const data=[["contract",VERSION],["account",who.accountKey],["character",who.characterId],["revision",revision],...cells.map(x=>[x.key,x.value])];
  const requests=[{updateCells:{start:{sheetId:dataSheetId,rowIndex:0,columnIndex:0},rows:data.map(row=>({values:row.map(v=>({userEnteredValue:typed(v)}))})),fields:"userEnteredValue"}}];
  for(const [i,x] of cells.entries()){
   // Never parse player text as formulas. Only static, internally generated references.
   const value=x.kind==="derived"?{formulaValue:"='"+DATA_TAB+"'!B"+(i+5)}:typed(x.value);
   requests.push(update(mainSheetId,x.cell,value));
  }
  return {contract:VERSION,previewOnly:true,readyForLive:false,identity:who,revision,requests,expected:cells.map(x=>({cell:x.cell,value:x.value})),unsupported:["class/subclass and background choices",...(includeSkills?["feats"]:["skills and feats"]),"equipment and weapons","spell list and slots","creature instances","portrait and narrative","rest resources and temporary effects","cloud identity and revision locking"]};
 }
 // User-supplied 5R-upgraded v4.8.5 native workbook (14 original tabs).
 // Reuse canonical data and batch semantics; only its display coordinates differ.
 const ORIGINAL_CONTRACT="dnd5r-v485-5r-core-v1";
 function planOriginalCore(args){
  const p=planCore({...args,includeSkills:true});
  const map={C7:"C7",P7:"O7",AA27:"Y27",X27:"V27",AB25:"Z25",AN27:"AE27",AI27:"AM32",AY18:"AW18",C46:"C47",C47:"C49"};
  for(let r=15;r<=20;r++)for(const [a,b] of [["G","F"],["J","I"],["Q","N"],["W","U"]])map[a+r]=b+r;
  for(let r=27;r<=44;r++)for(const c of ["C","N"])map[c+r]=c+r;
  if(p.expected.length!==70||Object.keys(map).length!==70||new Set(Object.values(map)).size!==70||p.expected.some(x=>!map[x.cell]))throw Error("Original template mapping mismatch");
  const data=p.requests[0];
  data.updateCells.rows[0].values[1].userEnteredValue=typed(ORIGINAL_CONTRACT);
  return {...p,contract:ORIGINAL_CONTRACT,requests:[data,...p.expected.map((x,i)=>({updateCells:{...p.requests[i+1].updateCells,start:{sheetId:args.mainSheetId,...addr(map[x.cell])}}}))],expected:p.expected.map(x=>({...x,cell:map[x.cell]}))};
 }
 // Native template geometry: capacity is a layout constraint, never a rules table.
 const SLOT_CELLS=Object.freeze({l1:["G7","H7","I7","J7"],l2:["G8","H8","I8"],l3:["G9","H9","I9"],l4:["G10","H10","I10"],l5:["G11","H11","I11"],l6:["L7","M7"],l7:["L8","M8"],l8:["L9"],l9:["L10"],pact:["J13","K13","L13","M13"]});
 const SLOT_NOTE="網站單向同步：已勾選代表已消耗；空白代表沒有此法術位。";
 function slotValues(snapshot){
  if(!Array.isArray(snapshot?.spellStore?.slots))throw Error("Incomplete canonical slots");
  const byKey=new Map();
  for(const s of snapshot.spellStore.slots){
   if(!Object.hasOwn(SLOT_CELLS,s.key)||byKey.has(s.key))throw Error("Invalid or duplicate slot identity");
   int(s.level,"slot level");int(s.total,"slot total");int(s.used,"slot used");
   if(s.level<1||s.level>9||s.key!=="pact"&&s.key!=="l"+s.level||s.key==="pact"&&s.level>5||s.total<1||s.total>SLOT_CELLS[s.key].length||s.used<0||s.used>s.total)throw Error("Unrepresentable slot state: "+s.key);
   byKey.set(s.key,s);
  }
  return Object.entries(SLOT_CELLS).map(([key,cells])=>{
   const s=byKey.get(key);
   return {key,level:s?.level??(key==="pact"?0:Number(key.slice(1))),total:s?.total??0,used:s?.used??0,cells:cells.map((cell,i)=>({cell,available:i<(s?.total??0),used:i<(s?.used??0)}))};
  });
 }
 function planNativeSlots({snapshot,spellSheetId,dataSheetId,dataStartRow,dataRowCount,conditionalFormats,installedNote}){
  for(const v of [spellSheetId,dataSheetId,dataStartRow,dataRowCount])if(!Number.isSafeInteger(v)||v<0)throw Error("Invalid slot sheet binding");
  if(spellSheetId===dataSheetId||!Array.isArray(conditionalFormats))throw Error("Missing slot metadata");
  const groups=slotValues(snapshot),slots=groups.flatMap(x=>x.cells);
  const coordKey=(r,c)=>r+":"+c;
  const coordinates=new Set(slots.map(x=>{const p=addr(x.cell);return coordKey(p.rowIndex,p.columnIndex)}));
  const oldIndices=[],oldCovered=new Set();
  for(const [i,rule] of conditionalFormats.entries()){
   const rangeCells=[];
   let intersects=false,external=false;
   for(const range of rule.ranges||[]){
    if(range.sheetId!==spellSheetId)continue;
    const r0=range.startRowIndex??0,r1=range.endRowIndex??Infinity,c0=range.startColumnIndex??0,c1=range.endColumnIndex??Infinity;
    const hits=slots.map(x=>addr(x.cell)).filter(x=>x.rowIndex>=r0&&x.rowIndex<r1&&x.columnIndex>=c0&&x.columnIndex<c1);
    if(hits.length){intersects=true;if((r1-r0)*(c1-c0)!==hits.length)external=true;rangeCells.push(...hits);}
    else external=true;
   }
   if(!intersects)continue;
   const f=rule.booleanRule?.condition;
   if(external||f?.type!=="CUSTOM_FORMULA"||!/^=\$D\$?1[23]<\d+$/.test(f.values?.[0]?.userEnteredValue||""))throw Error("Unknown slot conditional format; stop instead of overwriting");
   oldIndices.push(i);
   for(const x of rangeCells)oldCovered.add(coordKey(x.rowIndex,x.columnIndex));
  }
  // Native V5.5.1 contains one old slot rule per checkbox (some share ranges).
  // After migration a note marks the managed range; do not silently alter another layout.
  if(oldIndices.length&&oldCovered.size!==coordinates.size)throw Error("Incomplete slot format ownership");
  if(!oldIndices.length&&installedNote!==SLOT_NOTE)throw Error("Slot migration not established");
  if(installedNote&&installedNote!==SLOT_NOTE)throw Error("Unmanaged slot note; preserve it");
  const requests=oldIndices.sort((a,b)=>b-a).map(index=>({deleteConditionalFormatRule:{sheetId:spellSheetId,index}}));
  const rows=groups.flatMap(x=>[[x.key+".level",x.level],[x.key+".total",x.total],[x.key+".used",x.used]]);
  if(dataStartRow+rows.length>dataRowCount)requests.push({appendDimension:{sheetId:dataSheetId,dimension:"ROWS",length:dataStartRow+rows.length-dataRowCount}});
  requests.push({updateCells:{start:{sheetId:dataSheetId,rowIndex:dataStartRow,columnIndex:0},rows:rows.map(row=>({values:row.map(v=>({userEnteredValue:typed(v)}))})),fields:"userEnteredValue"}});
  for(const x of slots){
   const cell={userEnteredFormat:{backgroundColorStyle:{rgbColor:x.available?{red:1,green:1,blue:1}:{red:0.02745098,green:0.08235294,blue:0.16862746}}}};
   if(x.available){cell.userEnteredValue={boolValue:x.used};cell.dataValidation={condition:{type:"BOOLEAN"},strict:true,showCustomUi:true};}
   requests.push({updateCells:{start:{sheetId:spellSheetId,...addr(x.cell)},rows:[{values:[cell]}],fields:"userEnteredValue,dataValidation,userEnteredFormat.backgroundColorStyle"}});
  }
  const pact=groups.find(x=>x.key==="pact"),levelText=pact.total?["","一環","二環","三環","四環","五環"][pact.level]:"";
  requests.push(update(spellSheetId,"H13",typed(levelText)));
  requests.push({updateCells:{start:{sheetId:spellSheetId,...addr("F6")},rows:[{values:[{note:SLOT_NOTE}]}],fields:"note"}});
  return {previewOnly:true,readyForLive:false,groups,slots,levelText,requests,dataStartRow,expectedData:rows};
 }
 // Single atomic Sheets batch for the same canonical snapshot and revision.
 function planCoreWithSlots({snapshot,identity,revision,mainSheetId,dataSheetId,spellSheetId,dataRowCount,conditionalFormats,installedNote}){
  if(mainSheetId===spellSheetId)throw Error("Main and spell tabs must be distinct");
  const core=planCore({snapshot,identity,revision,mainSheetId,dataSheetId,includeSkills:true});
  const start=core.requests[0].updateCells.rows.length;
  if(!Number.isSafeInteger(dataRowCount)||dataRowCount<start)throw Error("Data tab too small for core projection");
  const spell=planNativeSlots({snapshot,spellSheetId,dataSheetId,dataStartRow:start,dataRowCount,conditionalFormats,installedNote});
  return {...core,requests:core.requests.concat(spell.requests),spell,unsupported:core.unsupported.map(x=>x==="spell list and slots"?"spell list and casting profiles":x)};
 }
 // V5.5.1 visible identity and casting profile projection. The live native
 // dropdown lists are supplied by the caller; unsupported identities fail closed.
 const CLASS_ALIASES=Object.freeze({"聖武士":"聖騎士","遊蕩者":"盜賊","邪術師":"契術師"});
 function classToken(name){str(name,"class identity");return Object.hasOwn(CLASS_ALIASES,name)?CLASS_ALIASES[name]:name;}
 function pickLabel(name,choices,separator,label){
  str(name,label);
  if(!Array.isArray(choices)||!name.trim())throw Error("Missing "+label+" identity/options");
  const exact=choices.filter(x=>typeof x==="string"&&(x===name||x.split(separator)[0]===name));
  if(exact.length!==1)throw Error("Unsupported or ambiguous "+label+": "+name);
  return exact[0];
 }
 function profileValues(snapshot,options){
  const level=int(snapshot.level,"character level");
  if(level<1||level>20)throw Error("Unrepresentable character level");
  const edition=snapshot.ruleset;
  // Existing collector classSummary is an explicit presentation contract:
  // 2014 names + levels separated by ／, 2024 one class + total level.
  // Do not infer from subclass or recalculate any rules.
  let classes;
  if(edition==="D&D 5e（2014）"){
   classes=str(snapshot.className,"class summary").split("／").map(x=>{
    const m=/^(.+) ([1-9]\d*)$/.exec(x);
    if(!m)throw Error("Unrecognized canonical class summary");
    return {name:classToken(m[1]),level:int(Number(m[2]),"class level")};
   });
  }else if(edition==="D&D 5R（2024）")classes=[{name:classToken(str(snapshot.className,"class name")),level}];
  else throw Error("Unsupported ruleset");
  if(classes.length>3||classes.some(x=>x.level<1||x.level>20)||new Set(classes.map(x=>x.name)).size!==classes.length||classes.reduce((n,x)=>n+x.level,0)!==level)throw Error("Unrepresentable class slots/levels");
  const profiles=snapshot.spellStore?.profiles;
  if(!Array.isArray(profiles)||profiles.some(x=>!classes.some(c=>c.name===classToken(x.name)))||new Set(profiles.map(x=>classToken(x.name))).size!==profiles.length)throw Error("Unmatched canonical casting profile");
  const values=[
   {key:"profile.species",tab:"角色卡",cell:"Y7",value:pickLabel(snapshot.species,options?.species," ","species")},
   {key:"profile.background",tab:"角色卡",cell:"AY9",value:pickLabel(snapshot.background,options?.backgrounds," ","background")},
   {key:"profile.level",tab:"角色卡",cell:"AL20",value:level}
  ];
  for(let i=0;i<3;i++){
   const c=classes[i],r=16+i,sr=8+2*i,p=c?profiles.find(x=>classToken(x.name)===c.name):null;
   values.push({key:"profile.class."+i+".name",tab:"角色卡",cell:"AB"+r,value:c?pickLabel(c.name,options?.classes,"-","class"):""},
    {key:"profile.class."+i+".level",tab:"角色卡",cell:"AL"+r,value:c?c.level:""},
    {key:"profile.class."+i+".dc",tab:"法術表",cell:"O"+sr,value:p?int(p.dc,"casting DC"):""},
    {key:"profile.class."+i+".attack",tab:"法術表",cell:"V"+sr,value:p?int(p.attack,"casting attack"):""});
  }
  return values;
 }
 function planV551WithProfile(args){
  const core=planCoreWithSlots(args),values=profileValues(args.snapshot,args.options);
  const start=core.spell.dataStartRow+core.spell.expectedData.length;
  const rows=values.map(x=>[x.key,x.value]),requests=[];
  const effectiveRows=Math.max(args.dataRowCount,start);
  if(start+rows.length>effectiveRows)requests.push({appendDimension:{sheetId:args.dataSheetId,dimension:"ROWS",length:start+rows.length-effectiveRows}});
  requests.push({updateCells:{start:{sheetId:args.dataSheetId,rowIndex:start,columnIndex:0},rows:rows.map(row=>({values:row.map(v=>({userEnteredValue:typed(v)}))})),fields:"userEnteredValue"}});
  for(const [i,x] of values.entries()){
   // Preserve the original AL20 SUM and dropdown cells; DC/attack are website-authoritative.
   if(x.cell==="AL20")continue;
   const value=x.tab==="法術表"&&x.value!==""?{formulaValue:"='"+DATA_TAB+"'!B"+(start+i+1)}:typed(x.value);
   requests.push(update(x.tab==="法術表"?args.spellSheetId:args.mainSheetId,x.cell,value));
  }
  return {...core,requests:core.requests.concat(requests),profile:{expected:values,expectedData:rows,dataStartRow:start},unsupported:core.unsupported.map(x=>x==="class/subclass and background choices"?"subclass/lineage and edition-specific feature text":x==="spell list and casting profiles"?"spell list":x)};
 }
 // V5.5.1 active spell list: use native level sections, not the old lookup
 // rules. The source index is only a presentation-name/validation adapter.
 const SPELL_SECTIONS=Object.freeze([[18,27],[33,42],[48,55],[61,68],[74,81],[87,94],[100,105],[111,116],[122,125],[131,134]]);
 const SPELL_COLUMNS=["C","D","E","H","I","L","N","P","Q","R","S","T","U","V"];
 function activeSpellValues(snapshot,options){
  const rows=snapshot?.spellStore?.rows;
  if(!Array.isArray(rows)||!Array.isArray(options?.catalog)||!Array.isArray(options?.filters)||options.filters.length!==10||!Array.isArray(options?.sources))throw Error("Missing canonical spells or native options");
  if(!options.sources.includes("其他"))throw Error("Missing other spell source option");
  const groups=Array.from({length:10},()=>[]),seen=new Set();
  for(const s of rows){
   const level=int(s.level,"spell level");
   if(level<0||level>9||s.available!==true||seen.has(s.name))throw Error("Invalid active spell identity");
   seen.add(str(s.name,"spell name"));
   const matches=options.catalog.filter(x=>x.level===level&&(s.eng?x.eng===s.eng:x.name===s.name));
   if(matches.length!==1||!options.filters[level].includes(matches[0].name))throw Error("Unsupported or ambiguous native spell: "+s.name);
   for(const k of ["school","time","range","duration","components","effect"])if(typeof s[k]!=="string"||!s[k].trim()||s[k]==="—")throw Error("Incomplete canonical spell "+s.name+": "+k);
   if(typeof s.concentration!=="boolean"||typeof s.ritual!=="boolean"||!Array.isArray(s.origins)||s.origins.some(x=>typeof x!=="string"))throw Error("Incomplete canonical spell flags");
   const source=classToken(s.source||"其他"),label=options.sources.includes(source)?source:"其他";
   const effect=[s.damage?"傷害 "+s.damage:"",s.save?s.save+"豁免":"",s.attack||"",s.effect].filter(Boolean).join("；");
   const origins=s.origins.length?"\n來源："+s.origins.join("／"):"";
   const comp=s.components,flags=comp.split(/[（(]/)[0];
   groups[level].push([true,label,matches[0].name,s.school,s.time,s.range,effect+origins,s.duration,s.concentration,s.ritual,/聲|(?:\bV\b)/.test(flags),/勢|(?:\bS\b)/.test(flags),/材|(?:\bM\b)/.test(flags),comp]);
  }
  const expected=[];
  for(const [level,[start,end]] of SPELL_SECTIONS.entries()){
   if(groups[level].length>end-start+1)throw Error("Spell section capacity exceeded: "+level);
   for(let r=start;r<=end;r++){
    const values=groups[level][r-start]||[false,"","","","","","","",false,false,false,false,false,""];
    SPELL_COLUMNS.forEach((c,i)=>expected.push({cell:c+r,value:values[i]}));
   }
  }
  return expected;
 }
 function planV551ActiveSpells(args){
  const core=planV551WithProfile(args),expected=activeSpellValues(args.snapshot,args.spellOptions);
  if(!Array.isArray(args.spellLayout))throw Error("Native spell layout verification required");
  const layout=new Map(args.spellLayout.map(x=>[x.cell,x]));
  for(const [level,[start,end]] of SPELL_SECTIONS.entries())for(let r=start;r<=end;r++){
   const c=layout.get("C"+r),d=layout.get("D"+r),e=layout.get("E"+r);
   if(!c||!d||!e||!(c.type==="BOOLEAN"||r===40&&c.type===""&&c.blank===true)||d.type!=="ONE_OF_RANGE"||d.range!=="='索引資料'!$E$3:$E$14"||e.type!=="ONE_OF_RANGE"||e.range!=="='法術篩選'!$"+String.fromCharCode(65+level)+"$2:$"+String.fromCharCode(65+level)+"$200")throw Error("Native spell layout mismatch at row "+r);
  }
  const requests=[];
  const cells=new Map(expected.map(x=>[x.cell,x.value]));
  for(const [start,end] of SPELL_SECTIONS){
   for(const c of SPELL_COLUMNS)requests.push({updateCells:{start:{sheetId:args.spellSheetId,...addr(c+start)},rows:Array.from({length:end-start+1},(_,i)=>({values:[{userEnteredValue:typed(cells.get(c+(start+i)))}]})),fields:"userEnteredValue"}});
   requests.push(update(args.spellSheetId,"C"+(start-2),typed("已選用")));
   requests.push(update(args.spellSheetId,"V"+(start-2),typed("構材說明")));
  }
  if(layout.get("C40").type==="")requests.push({updateCells:{start:{sheetId:args.spellSheetId,...addr("C40")},rows:[{values:[{dataValidation:{condition:{type:"BOOLEAN"},strict:true,showCustomUi:true}}]}],fields:"dataValidation"}});
  return {...core,requests:core.requests.concat(requests),activeSpells:{expected,layout:expected.filter(x=>/^[CDE]\d+$/.test(x.cell)).map(x=>({cell:x.cell,type:x.cell.startsWith("C")?"BOOLEAN":"ONE_OF_RANGE",range:x.cell.startsWith("C")?"":layout.get(x.cell).range})),headers:SPELL_SECTIONS.flatMap(([start])=>[{cell:"C"+(start-2),value:"已選用"},{cell:"V"+(start-2),value:"構材說明"}]),count:args.snapshot.spellStore.rows.length},unsupported:core.unsupported.map(x=>x==="spell list"?"spellbook and unsupported spell identity":x)};
 }
 function verifyCore(plan,actual){
  if(![VERSION,ORIGINAL_CONTRACT].includes(plan?.contract)||!actual||typeof actual!=="object")throw Error("Invalid readback");
  const mismatches=plan.expected.filter(x=>!Object.hasOwn(actual,x.cell)||actual[x.cell]!==x.value).map(x=>({cell:x.cell,expected:x.value,actual:actual[x.cell]}));
  return {ok:mismatches.length===0,mismatches,previewOnly:true};
 }
 return Object.freeze({VERSION,DATA_TAB,coreValues,skillValues,planCore,verifyCore,selectLinkedFile,slotValues,planNativeSlots,planCoreWithSlots,SLOT_NOTE,ORIGINAL_CONTRACT,planOriginalCore,profileValues,planV551WithProfile,activeSpellValues,planV551ActiveSpells});
});
