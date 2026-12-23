const run=(src)=>{
const a=src.indexOf("function trueStrikeActionHint2024("),b=src.indexOf("function spellSheetEntry(",a),code=a>=0?src.slice(a,b):"";
const cases=[];function t(n,f){try{cases.push([n,!!f()])}catch(e){cases.push([n,false,String(e)])}}
function get({level=5,cls="戰士",sub="魔能騎士",ruleset="2024",wow=false,confirmed=true,id="true-strike"}={}){const S={level,ruleset,cls:{n:cls},subConfirmed:confirmed,wowClassId:wow?"wow":null};const f=new Function("S","houseP0DlcBlocked","activeCoreSubclass2024",code+";return typeof trueStrikeActionHint2024==='function'?trueStrikeActionHint2024:null;")(S,s=>!!s.wowClassId,()=>({n:sub}));return f?f({identifier:id}):null}
t("level5 fighter explicit one True Strike plus two ordinary attacks with Surge",()=>/1次克敵機先/.test(get())&&/2次普通攻擊/.test(get())&&/動作如潮不能增加魔法動作/.test(get()));
t("level7 EK exception 2+2, wizard cantrip condition",()=>{const s=get({level:7});return /2次克敵機先/.test(s)&&/2次普通攻擊/.test(s)&&/法師戲法/.test(s)&&/每個攻擊動作/.test(s)});
t("unconfirmed L7 doesn't grant exception",()=>!get({level:7,confirmed:false}).includes("每個攻擊動作"));
t("other class generic normal Magic vs Attack only",()=>{const s=get({cls:"法師"});return /魔法動作/.test(s)&&/額外攻擊.*攻擊動作/.test(s)&&!/動作如潮/.test(s)});
t("higher EK generic replacement, no false count",()=>{const s=get({level:11});return /每個攻擊動作/.test(s)&&!/2次普通攻擊/.test(s)});
t("2014, private DLC and other spell no hint",()=>get({ruleset:"2014"})===""&&get({wow:true})===""&&get({id:"fire-bolt"})==="");
return cases};
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');const root=path.resolve(__dirname,'..');const results=run(fs.readFileSync(path.join(root,'index.html'),'utf8'));console.log(results);assert(results.every(x=>x[1]===true));