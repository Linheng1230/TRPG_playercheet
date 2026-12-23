const run=(files)=>{
const g={};for(const path of ["assets/data/spells-phb-2024.js","assets/data/spell-rules-2024.js","assets/spell-quick-facts-2024.js","assets/creator-spell-preview-2024.js","assets/data/shared-spell-dice-5r.js","assets/shared-spell-dice-5r.js"])new Function("globalThis",files[path])(g);
const cases=[];function t(n,f){try{cases.push([n,!!f()])}catch(e){cases.push([n,false,String(e)])}}
const row=id=>g.SPELLS_2024_TUPLES.find(r=>r[0]===id),spell=id=>{const r=row(id);return{identifier:id,eng:r[2],lv:r[4],d:g.SPELLS_2024_FULL_RULES[id]}};
const q=id=>g.ZIZI_5R_SPELL_QUICK_FACTS_2024(spell(id),17),pv=id=>g.ZIZI_CREATOR_SPELL_PREVIEW_2024.preview(spell(id),17,{}).text;
const rolls=(id,edition="2024",profile={attack:9,abilityMod:4})=>g.SharedSpellDice5R.options(edition,spell(id),17,[5,6,7],profile);
t("Conjure Fey concise actual attack, no creature service",()=>/近戰法術攻擊/.test(row("conjure-fey")[13])&&!/為你服務/.test(row("conjure-fey")[13]));
t("Conjure Fey actual quick damage/modifier and attack",()=>q("conjure-fey").attack==="近戰法術攻擊"&&/3d12.*施法屬性調整值.*心靈/.test(q("conjure-fey").damage)&&q("conjure-fey").save==="");
t("Conjure Fey actual active preview correct lead",()=>/近戰法術攻擊/.test(pv("conjure-fey"))&&/3d12/.test(pv("conjure-fey"))&&/恐慌/.test(pv("conjure-fey"))&&!/為你服務/.test(pv("conjure-fey")));
t("Conjure Fey actual dice rank, modifier, crit metadata",()=>{const r=rolls("conjure-fey");return r.some(x=>x.kind==="d20"&&x.expression==="1d20+9")&&r.some(x=>x.rank===6&&x.expression==="3d12+4"&&x.attackDamage)&&r.some(x=>x.rank===7&&x.expression==="4d12+4"&&x.attackDamage)});
t("Conjure Fey missing caster modifier not fake damage",()=>rolls("conjure-fey","2024",{attack:9}).every(x=>x.kind==="d20"));
t("Banishing Smite conditional save in preview and sheet field",()=>/50/.test(pv("banishing-smite"))&&/魅力豁免/.test(pv("banishing-smite"))&&!/低血量目標被放逐/.test(pv("banishing-smite"))&&/50.*魅力豁免/.test(q("banishing-smite").saveText));
t("Banishing damage remains no generic attack",()=>rolls("banishing-smite").length===1&&rolls("banishing-smite")[0].expression==="5d10"&&!rolls("banishing-smite")[0].attackDamage);
t("True Strike weapon classification not spell attack",()=>q("true-strike").attack==="武器攻擊（施法屬性）"&&/武器攻擊/.test(pv("true-strike"))&&rolls("true-strike").length===0);
return cases;
};
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');const root=path.resolve(__dirname,'..'),files={};for(const p of ["assets/data/spells-phb-2024.js","assets/data/spell-rules-2024.js","assets/spell-quick-facts-2024.js","assets/creator-spell-preview-2024.js","assets/data/shared-spell-dice-5r.js","assets/shared-spell-dice-5r.js"])files[p]=fs.readFileSync(path.join(root,p),'utf8');const results=run(files);console.log(results);assert(results.every(x=>x[1]===true));