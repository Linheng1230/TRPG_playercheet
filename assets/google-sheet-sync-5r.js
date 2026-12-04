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
 function verifyCore(plan,actual){
  if(plan?.contract!==VERSION||!actual||typeof actual!=="object")throw Error("Invalid readback");
  const mismatches=plan.expected.filter(x=>!Object.hasOwn(actual,x.cell)||actual[x.cell]!==x.value).map(x=>({cell:x.cell,expected:x.value,actual:actual[x.cell]}));
  return {ok:mismatches.length===0,mismatches,previewOnly:true};
 }
 return Object.freeze({VERSION,DATA_TAB,coreValues,skillValues,planCore,verifyCore,selectLinkedFile});
});
