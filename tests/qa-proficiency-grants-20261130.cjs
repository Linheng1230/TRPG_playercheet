"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
const PDFLib=require(path.join(__dirname,"../assets/vendor/pdf-lib.min.js"));
const base=(process.env.QA_BASE||"http://127.0.0.1:18766").replace(/\/$/,"");
(async()=>{
 const browser=await chromium.launch({headless:true});
 let checks=0;
 try{
  for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:900},acceptDownloads:true});
   try{
    const page=await context.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(String(e)));
    for(const entry of ["index.html","dnd5r-繁體中文角色建立器.html"]){
     await page.goto(base+"/"+encodeURI(entry)+"?qa-proficiency-20261130=1",{waitUntil:"load"});
     await page.waitForFunction(()=>typeof armorProf==="function"&&typeof S==="object");
     const main=entry==="index.html";
     const n=await page.evaluate(({main})=>{
      let count=0;
      const check=(ok,name)=>{if(!ok)throw Error(name);count++};
      const setup=(name,lv,sub="",rule="2024")=>{
       S.ruleset=rule;syncRulesetUI();
       S.cls=CLASSES.find(c=>c.n===name);S.level=lv;
       S.classLevels={[name]:lv};S.classSubs={};S.sub=sub?prog().subs.findIndex(x=>x.n===sub):null;
       if(sub&&S.sub<0)throw Error("missing subclass "+sub);
       S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS[0];S.spChoices={};
       S.base={str:14,dex:14,con:14,int:12,wis:12,cha:12};S.bonus={b2:"",b1:"",c1:"",c2:"",c3:""};
       S.skills=new Set();S.asi={};S.asiByClass={};S.classChoices14={};S.classChoices2024={};S.originFeatChoices={};S.bgChoice2024={tool:""};
       S.featSpells={};S.mastery=new Set();S.expertise=new Set();S.invocations=new Set();S.style="";S.primalOrder="";S.divineOrder="";
       S.boon="";S.gear.armor="";S.gear.shield=false;S.gear.unarmored="auto";S.gear.miscAC=0;
       S.gear.weapons=[];document.getElementById("rulesetModal")?.classList.remove("open");
       document.getElementById("fName").value="熟練回歸 QA";
      };
      const great=WEAPONS.find(w=>w[1]==="巨劍")||WEAPONS.find(w=>w[0]==="軍用近戰"&&/重型/.test(w[3]));
      const mail=ARMORS.find(a=>a.cat==="中甲");
      setup("吟遊詩人",2,"勇氣學院");
      check(!armorProf().中甲&&!armorProf().盾牌&&!weaponProf(great),"Lv2 stale subclass must not grant");
      S.level=3;S.classLevels.吟遊詩人=3;
      check(armorProf().輕甲&&armorProf().中甲&&armorProf().盾牌&&!armorProf().重甲&&weaponProf(great),"Valor Lv3 grants");
      S.gear.armor=mail.n;S.gear.shield=true;
      const info=acInfo();check(!info.notes.some(x=>x.includes("未受過")),"trained AC has no false warning");
      check(weaponLine(great[1]).prof&&weaponLine(great[1]).atk===weaponLine(great[1]).ab+pb(),"trained weapon PB");
      check(proficiencySummary14().armor.includes("中甲")&&proficiencySummary14().armor.includes("盾牌"),"combined armor summary");
      if(main){
       const panel=new DOMParser().parseFromString(gearPanel(),"text/html");
       check(!!panel.querySelector('optgroup[label="中甲"]'),"gear option group reads training");
       const saved=serialize();const loaded=deserialize(saved);
       check(loaded?.ok!==false&&armorProf().中甲&&armorProf().盾牌&&weaponProf(great),"save round-trip");
      }
      setup("吟遊詩人",3,"傳識學院");check(!armorProf().中甲&&!armorProf().盾牌&&!weaponProf(great),"other bard negative");
      setup("法師",4);const baseAC=acInfo().total;S.gear.shield=true;
      check(acInfo().total===baseAC&&acInfo().notes.some(x=>x.includes("無法獲得盾牌")),"untrained 2024 shield gives zero AC");
      S.gear.armor=mail.n;check(acInfo().notes.some(x=>x.includes("攻擊檢定")&&x.includes("無法施放法術")),"armor penalty complete");
      S.asi={4:{t:"feat",feat:"中甲適應",featAb:"dex"}};
      check(!armorProf().中甲,"invalid medium feat cannot self-grant");
      setup("吟遊詩人",4,"傳識學院");S.asi={4:{t:"feat",feat:"中甲適應",featAb:"dex"}};
      check(armorProf().中甲&&!armorProf().盾牌,"medium feat does not grant shield");
      setup("遊蕩者",8);check(!weaponProf(great),"rogue not trained with greatsword");
      S.asi={4:{t:"feat",feat:"軍用武器訓練",featAb:"str"},8:{t:"feat",feat:"武器大師",featAb:"str",featMasteryWeapon:great[1]}};
      check(weaponProf(great)&&weaponLine(great[1]).mastery===great[4],"martial feat and mastery reach weapon calculation");
      setup("牧師",1);S.divineOrder="衛道者";check(armorProf().重甲&&weaponProf(great),"cleric order");
      setup("德魯伊",1);S.primalOrder="守望者";check(armorProf().中甲&&weaponProf(great),"druid order");
      setup("武僧",3);const ranged=WEAPONS.find(w=>w[0]==="簡易遠端");check(!weaponLine(ranged[1]).monkNote,"monk ranged not martial arts");
      const melee=WEAPONS.find(w=>w[0]==="簡易近戰");check(weaponLine(melee[1]).monkNote.includes("d6"),"2024 monk die");
      S.gear.armor=mail.n;check(!weaponLine(melee[1]).monkNote,"armor disables martial arts");
      if(main){
       setup("法師",12);S.asi={4:{t:"feat",feat:"中甲適應",featAb:"dex"},8:{t:"feat",feat:"輕甲適應",featAb:"dex"}};
       check(!!featEligibility2024(GFEATS.find(x=>x.n==="中甲適應"),4),"future armor feat cannot qualify earlier feat");
       S.asi={4:{t:"feat",feat:"演員"},8:{t:"a2",a1:"cha"}};
       check(!!featEligibility2024(GFEATS.find(x=>x.n==="演員"),4),"own or future ability cannot qualify feat");
       S.asi={4:{t:"a2",a1:"cha"}};check(!featEligibility2024(GFEATS.find(x=>x.n==="演員"),8),"prior ability can qualify feat");
       setup("吟遊詩人",3,"勇氣學院");S.classChoices2024.吟遊詩人={classInstruments:INSTRUMENTS_2014.slice(0,3)};
       check(INSTRUMENTS_2014.slice(0,3).every(t=>proficiencySummary14().tools.includes(displayName5R("tools",t))),"bard instruments reach summary");
       setup("武僧",3,"慈悲之手");check(allSkills().has("洞悉")&&allSkills().has("醫藥")&&proficiencySummary14().tools.includes(displayName5R("tools","草藥工具")),"Mercy fixed skills and tool");
       setup("遊蕩者",3,"刺客");check(["盜賊工具","易容工具","毒藥工具"].every(t=>proficiencySummary14().tools.includes(displayName5R("tools",t))),"Assassin tools");
      }
      setup("吟遊詩人",3,"勇氣學院","2014");check(armorProf().中甲&&armorProf().盾牌&&weaponProf(great),"2014 Valor preserved");
      setup("吟遊詩人",3,"勇氣學院");S.gear.armor=mail.n;S.gear.shield=true;S.gear.weapons=[great[1]];
      if(main)S.classChoices2024.吟遊詩人={classInstruments:INSTRUMENTS_2014.slice(0,3)};
      return count;
     },{main});
     checks+=n;
     if(main&&width===1440){
      const jsonEvent=page.waitForEvent("download",{timeout:30000});await page.evaluate(()=>exportJSON());const json=JSON.parse(fs.readFileSync(await (await jsonEvent).path(),"utf8"));
      assert.match(json.護甲受訓,/中甲/);assert.match(json.護甲受訓,/盾牌/);assert.match(json.武器熟練,/軍用/);checks+=3;
      const pdfEvent=page.waitForEvent("download",{timeout:45000});await page.evaluate(()=>exportOfficialCharacterSheet());const download=await pdfEvent;
      const output=path.resolve(process.env.QA_PDF_FILE||"tmp/qa-valor-proficiency.pdf");fs.mkdirSync(path.dirname(output),{recursive:true});await download.saveAs(output);
      const pdf=await PDFLib.PDFDocument.load(fs.readFileSync(output));const form=pdf.getForm();
      const armor=form.getTextField("wp_pro").getText()||"";assert.match(armor,/中甲/);assert.match(armor,/盾牌/);assert.match(armor,/軍用/);assert(!armor.includes("重甲"));
      const expectedTools=await page.evaluate(()=>INSTRUMENTS_2014.slice(0,3).map(t=>displayName5R("tools",t)));
      const toolText=form.getTextField("tool_pro").getText()||"";for(const t of expectedTools)assert(toolText.replace(/\s+/g,"").includes(t),"PDF missing tool "+t+": "+toolText);
      const baked=await page.evaluate(()=>window.__lastPdfCriticalBake);assert(baked.light&&baked.medium&&baked.heavy&&baked.shield,"PDF critical marks not baked");checks+=8;
     }
     assert.deepEqual(errors,[],entry+" page errors");
    }
   }finally{await context.close()}
  }
  console.log(JSON.stringify({pass:true,checks,entries:2,viewports:2,base}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
