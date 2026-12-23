const run=(src,restsrc)=>{
const a=src.indexOf("function mysticShortRestChoices2024("),b=src.indexOf("function arcanaRecoveryState2024("),code=a>=0?src.slice(a,b):"";
const restWindow={};new Function("window",restsrc)(restWindow);const rest=restWindow.PlayStatusRest5R;
const cases=[];function t(n,f){try{cases.push([n,!!f()])}catch(e){cases.push([n,false,String(e)])}}
function setup({level=7,sub="神秘武者",ruleset="2024",confirmed=true,wowClassId=null,spent=4,slot=1,focusMax=null}={}){
 const S={id:"monk1",level,ruleset,cls:{n:"武僧"},classLevels:{"武僧":level},subConfirmed:confirmed,wowClassId,play:{hp:20,hd:level,res:{ki:spent},resMax:focusMax==null?{}:{ki:focusMax}},slotsUsed:{l1:slot,l2:1,l3:1,l4:1}};
 const slots=[{key:"l1",level:1,max:4,label:"1 環"},{key:"l2",level:2,max:2,label:"2 環"},{key:"l3",level:3,max:2,label:"3 環"},{key:"l4",level:4,max:1,label:"4 環"},{key:"pact",level:2,max:1,label:"契約"}];
 const rs=[{k:"ki",max:level,label:"專注點"}];
 const api=new Function("S","frSubclass","classResources","playStatusSlots","mysticFocusState2024",code+";return {choices:typeof mysticShortRestChoices2024==='function'?mysticShortRestChoices2024:null,apply:typeof mysticShortRestApply2024==='function'?mysticShortRestApply2024:null};")(S,(cls,sv,at)=>S.ruleset==="2024"&&!S.wowClassId&&S.cls.n===cls&&sub===sv&&S.level>=at,()=>rs,()=>slots,()=>S.ruleset==="2024"&&!S.wowClassId&&sub==="神秘武者"&&level>=6&&confirmed?{used:S.play.res.ki,max:S.play.resMax.ki??level}:null);
 const native=(kind="short")=>rest.apply(S,kind,{maxHP:20,hitDie:8,diceCount:0,resources:rs,slots});
 return {S,api,native};
}
t("L6 options only first ring",()=>{const {api}=setup({level:6});return api.choices().map(x=>x.key).join()==="l1"});
t("L7 second ring costs 3, not pact",()=>{const {api}=setup();return api.choices().map(x=>[x.key,x.cost]).join()==="l1,2,l2,3"});
t("L13 third, L19 fourth",()=>{const a=setup({level:13}),b=setup({level:19});return a.api.choices().map(x=>x.cost).join()==="2,3,5"&&b.api.choices().map(x=>x.cost).join()==="2,3,5,6"});
t("native short rest resets spent Focus then conversion spends exact and restores one",()=>{const {S,api,native}=setup();let result=native();return S.play.res.ki===0&&api.apply("l2",result)&&S.play.res.ki===3&&S.slotsUsed.l2===0&&S.slotsUsed.l1===1});
t("one completed rest plan cannot be applied twice",()=>{const {S,api,native}=setup();let result=native();return api.apply("l1",result)&&!api.apply("l2",result)&&S.play.res.ki===2&&S.slotsUsed.l1===0&&S.slotsUsed.l2===1});
t("no conversion if no selection, no phantom spends",()=>{const {S,api,native}=setup();let result=native();return api.apply("",result)&&S.play.res.ki===0&&S.slotsUsed.l1===1});
t("long rest result rejects",()=>{const {S,api,native}=setup();let result=native("long");return !api.apply("l2",result)&&S.play.res.ki===0});
t("invalid key, pact, not spent disallowed",()=>{const {S,api,native}=setup({slot:0});let result=native();return !api.apply("l1",result)&&!api.apply("pact",result)&&!api.apply("bogus",result)&&S.play.res.ki===0});
t("effective focus cap gates recovery costs",()=>{const {api}=setup({focusMax:2});return api.choices().map(x=>x.key).join()==="l1"});
t("all source/mode guards",()=>[{confirmed:false},{level:5},{sub:"開手之道"},{ruleset:"2014"},{wowClassId:"wow"}].every(o=>setup(o).api.choices().length===0));
return cases;
};
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');const root=path.resolve(__dirname,'..');const results=run(fs.readFileSync(path.join(root,'index.html'),'utf8'),fs.readFileSync(path.join(root,'assets','play-status-rest-5r.js'),'utf8'));console.log(results);assert(results.every(x=>x[1]===true));