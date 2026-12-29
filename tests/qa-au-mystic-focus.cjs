const run=(src,undoSrc)=>{
const a=src.indexOf("function mysticFocusState2024("),b=src.indexOf("function arcanaRecoveryState2024("),code=a>=0?src.slice(a,b):"";
const undoWindow={};new Function("window",undoSrc)(undoWindow);const undo=undoWindow.PlayStatusUndo5R;
const cases=[];function t(n,f){try{cases.push([n,!!f()])}catch(e){cases.push([n,false,String(e)])}}
function setup({level=7,sub="神秘武者",ruleset="2024",confirmed=true,classConfirmed=true,wowClassId=null,spent=4,slot=0,focusMax=null}={}){
 const S={id:"monk1",level,ruleset,cls:{n:"武僧"},classLevels:{"武僧":level},classConfirmed,subConfirmed:confirmed,wowClassId,play:{hp:20,res:{ki:spent},resMax:focusMax==null?{}:{ki:focusMax},turn:{action:true,bonus:true,reaction:true}},slotsUsed:{l1:slot,l2:0}};
 const slots=[{key:"l1",level:1,max:4},{key:"l2",level:2,max:2}];
 const api=new Function("S","frSubclass","classResources","playStatusSlots",code+";return {run:typeof mysticFocusCommit2024==='function'?mysticFocusCommit2024:null};")(S,(cls,sv,at)=>S.ruleset==="2024"&&!S.wowClassId&&S.cls.n===cls&&sub===sv&&S.level>=at,()=>[{k:"ki",max:level}],()=>slots);
 const run=(key,confirmed=true,save=()=>true,undoAPI=undo)=>api.run(key,confirmed,20,undoAPI,save);
 return {S,run};
}
t("2nd-level slot restores 2 spent Focus",()=>{const {S,run}=setup();return run("l2")&&S.play.res.ki===2&&S.slotsUsed.l2===1&&S.slotsUsed.l1===0});
t("L6 and 1st-level slot restores 1",()=>{const {S,run}=setup({level:6});return run("l1")&&S.play.res.ki===3&&S.slotsUsed.l1===1});
t("no action economy consumed",()=>{const {S,run}=setup();const prior=JSON.stringify(S.play.turn);return run("l2")&&JSON.stringify(S.play.turn)===prior});
t("less spent than slot level clamps to zero never overfills",()=>{const {S,run}=setup({spent:1});return run("l2")&&S.play.res.ki===0&&S.slotsUsed.l2===1});
t("no spent Focus or slot available blocks",()=>{const x=setup({spent:0}),y=setup({slot:4});return !x.run("l1")&&!y.run("l1")&&x.S.slotsUsed.l1===0&&y.S.play.res.ki===4});
t("cancellation and invalid slot fail closed",()=>{const {S,run}=setup();const prior=JSON.stringify(S);return !run("l2",false)&&!run("pact")&&!run("l3")&&JSON.stringify(S)===prior});
t("other mode / class level / unconfirmed rejects",()=>[{level:5},{confirmed:false},{classConfirmed:false},{ruleset:"2014"},{wowClassId:"wow"},{sub:"開手之道"}].every(o=>{const {S,run}=setup(o);return !run("l1")&&S.slotsUsed.l1===0&&S.play.res.ki===4}));
t("cap respects native override; corrupt values fail closed",()=>{const x=setup({spent:8,focusMax:8}),y=setup({spent:9,focusMax:8});return x.run("l1")&&x.S.play.res.ki===7&&!y.run("l1")&&y.S.slotsUsed.l1===0});
t("repeat if another slot and spent points remain; no more when empty",()=>{const {S,run}=setup({spent:3});return run("l2")&&run("l1")&&!run("l1")&&S.slotsUsed.l2===1&&S.slotsUsed.l1===1&&S.play.res.ki===0});
t("Undo restores slot and Focus",()=>{const {S,run}=setup();return run("l2")&&undo.undo(S,20).ok&&S.play.res.ki===4&&S.slotsUsed.l2===0});
t("false storage return rolls back exact state",()=>{const {S,run}=setup();const prior=JSON.stringify(S);return !run("l2",true,()=>false)&&JSON.stringify(S)===prior});
t("thrown storage/undo record rolls back",()=>{const {S,run}=setup();const prior=JSON.stringify(S);return !run("l2",true,()=>{throw Error("save")})&&JSON.stringify(S)===prior&&!run("l2",true,()=>true,{...undo,record(){throw Error("record")}})&&JSON.stringify(S)===prior});
return cases;};
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');const root=path.resolve(__dirname,'..');const results=run(fs.readFileSync(path.join(root,'index.html'),'utf8'),fs.readFileSync(path.join(root,'assets','play-status-undo-5r.js'),'utf8'));console.log(results);assert(results.every(x=>x[1]===true));