const run=(src,undoSrc)=>{
const a=src.indexOf("function uncannyMetabolismState2024("),b=src.indexOf("function expansionDiceAfterRoll2024("),code=a>=0?src.slice(a,b):"";
const u={};new Function("window",undoSrc)(u);const undo=u.PlayStatusUndo5R;
const cases=[];function t(n,f){try{cases.push([n,!!f()])}catch(e){cases.push([n,false,String(e)])}}
function setup({level=7,ruleset="2024",confirmed=true,wowClassId=null,spent=4,hp=10,used=0,slotUsed=1,cdMax=1,cls="武僧"}={}){
 const key="class-use:2024:"+[cls,"","uncanny-metabolism"].map(encodeURIComponent).join("|");
 const S={id:"m1",level,ruleset,cls:{n:cls},classLevels:{[cls]:level},classConfirmed:confirmed,wowClassId,play:{hp,hpMax:20,res:{ki:spent,[key]:used},resMax:{[key]:cdMax},turn:{action:true,bonus:true,reaction:true},ds:{s:0,f:0}},slotsUsed:{l2:slotUsed}};
 const api=new Function("S","houseP0DlcBlocked","frKey","classResources","mysticShortRestChoices2024",code+";return {run:typeof uncannyMetabolismCommit2024==='function'?uncannyMetabolismCommit2024:null};")(S,s=>!!s.wowClassId,(c,s,id)=>"class-use:2024:"+[c,s,id].map(encodeURIComponent).join("|"),()=>[{k:"ki",max:level},{k:key,max:1}],()=>slotUsed>0?[{key:"l2",cost:3,label:"2 環"}]:[]);
 const event={receipt:{expression:"1d20+3",total:14,rolls:[{faces:20,result:11}]},used:false};
 const run=(choice="",roll=()=>({total:level+3}),save=()=>true,ev=event)=>api.run(ev,choice,20,undo,save,roll);
 return {S,key,api,run,event};
}
t("real initiative restores all Focus and HP roll + level",()=>{const {S,key,run}=setup();return run()&&S.play.res.ki===0&&S.play.hp===20&&S.play.res[key]===1&&S.slotsUsed.l2===1});
t("L2 healing exact actual amount",()=>{const {S,run}=setup({level:2,spent:2,hp:5});return run("",e=>e==="1d6+2"?{total:5}:null)&&S.play.hp===10});
t("martial die thresholds L5/11/17",()=>[5,11,17].every((level,i)=>{const {run}=setup({level});return run("",e=>e==="1d"+[8,10,12][i]+"+"+level?{total:level+1}:null)}));
t("full Focus injured may choose",()=>{const {S,key,run}=setup({spent:0,hp:5});return run()&&S.play.hp===15&&S.play.res[key]===1});
t("once/LR guard independent of displayed override",()=>{const {S,run}=setup({used:1,cdMax:99});return !run()&&S.play.res.ki===4});
t("Mystic same event costs 3 after Focus refill",()=>{const {S,key,run}=setup();return run("l2")&&S.play.res.ki===3&&S.slotsUsed.l2===0&&S.play.res[key]===1});
t("invalid optional slot no heal roll, no mutation",()=>{const {S,run}=setup({slotUsed:0});let called=false;return !run("l2",()=>{called=true;return{total:10}})&&!called&&S.play.res.ki===4});
t("failed/canceled dice or out-of-range no mutation",()=>{const x=setup(),y=setup();return !x.run("",()=>null)&&x.S.play.hp===10&&!y.run("",()=>({total:500}))&&y.S.play.res.ki===4});
t("legacy/WoW/unconfirmed/L1/other class reject",()=>[{level:1},{confirmed:false},{ruleset:"2014"},{wowClassId:"wow"},{cls:"法師"}].every(o=>!setup(o).run()));
t("invalid non-d20 receipt blocked",()=>{const {S,run}=setup();return !run("",()=>({total:10}),()=>true,{receipt:{expression:"1d8",total:5},used:false})&&S.play.res.ki===4});
t("Undo restores HP, Focus, slot and cooldown; same receipt cannot reuse",()=>{const {S,key,run}=setup();return run("l2")&&undo.undo(S,20).ok&&S.play.hp===10&&S.play.res.ki===4&&S.slotsUsed.l2===1&&S.play.res[key]===0&&!run()});
t("save false/throw exact rollback",()=>{const a=setup(),b=setup();let oldA=JSON.stringify(a.S),oldB=JSON.stringify(b.S);return !a.run("l2",()=>({total:10}),()=>false)&&JSON.stringify(a.S)===oldA&&!b.run("l2",()=>({total:10}),()=>{throw Error("save")})&&JSON.stringify(b.S)===oldB});
t("no action economy changed",()=>{const {S,run}=setup();const old=JSON.stringify(S.play.turn);return run()&&JSON.stringify(S.play.turn)===old});
t("full HP and full Focus with spent slot remains eligible",()=>{const {S,key,run}=setup({spent:0,hp:20});return run("l2")&&S.play.hp===20&&S.play.res.ki===3&&S.slotsUsed.l2===0&&S.play.res[key]===1&&!run("l2")});
t("full HP and full Focus may consume optional feature, no excess healing",()=>{const {S,key,run}=setup({spent:0,hp:20,slotUsed:0});return run()&&S.play.hp===20&&S.play.res.ki===0&&S.play.res[key]===1});
return cases;
};
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');const root=path.resolve(__dirname,'..');const results=run(fs.readFileSync(path.join(root,'index.html'),'utf8'),fs.readFileSync(path.join(root,'assets','play-status-undo-5r.js'),'utf8'));console.log(results);assert(results.every(x=>x[1]===true));