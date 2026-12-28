"use strict";
/*
 * PDF 名字版耦合驗證(2026-12-27 使用者裁決改版):
 * 舊版驗「PDF 欄位逐字帶有完整 canonical 規則」;新裁決下 PDF 只列名稱——
 * 本測試改驗:
 *  - 職業/子職業在目前等級內的每個特性「顯示名稱」都出現在 class-a 欄位;
 *  - 規則講解句不得出現(以靈能力量/念刃/石中精妙的代表性講解片段反向斷言);
 *  - 物種特性只列名稱(矮人各特性名齊全、講解片段不出現);
 *  - 無任何 5r-appendix-* 欄位、fitReport 無 overflow、字體不小於 5。
 */
const {chromium}=require("playwright");
const fs=require("fs");
const path=require("path");
const PDFLib=require(path.resolve("assets/vendor/pdf-lib.min.js"));
const url=process.env.QA_URL||"http://127.0.0.1:18766/index.html";
const output=path.resolve("tmp/qa-2024-dwarf-soulknife.pdf");

(async()=>{
 fs.mkdirSync(path.dirname(output),{recursive:true});
 const browser=await chromium.launch({headless:true,channel:"chrome"});
 const page=await browser.newPage();
 const errs=[];page.on("pageerror",e=>errs.push(String(e)));
 await page.goto(url,{waitUntil:"networkidle"});
 await page.evaluate(()=>{
   document.getElementById("rulesetModal")?.classList.remove("open");
   S.ruleset="2024";syncRulesetUI();
   S.cls=CLASSES.find(x=>x.n==="遊蕩者");S.level=3;S.classLevels={遊蕩者:3};
   S.sub=PROG_2024["遊蕩者"].subs.findIndex(x=>x.n==="靈魂之刃");
   S.sp=SPECIES_2024.find(x=>x.n==="矮人");S.spChoices={};
   S.bg=BACKGROUNDS_2024.find(x=>x.n==="罪犯")||BACKGROUNDS_2024[0];
   S.base={str:8,dex:17,con:16,int:10,wis:12,cha:10};
   S.skills=new Set(["隱匿","巧手","察覺","欺瞞"]);
   S.gear={armor:"鑲釘皮甲",unarmored:"auto",shield:false,weapons:["匕首"],miscAC:0,miscLabel:"",items:"盜賊工具、背包",gold:{pp:0,gp:20,sp:0,cp:0}};
   S.bio={look:"",traits:"",story:"",allies:"",notes:""};
   document.getElementById("fName").value="矮人魂刃PDF回歸";
   update();
 });
 const dl=page.waitForEvent("download");
 await page.evaluate(()=>exportOfficialCharacterSheet());
 const download=await dl;await download.saveAs(output);
 const state=await page.evaluate(()=>{
   const cls=S.cls.n,p=prog(),sub=p.subs[S.sub],names=[];
   for(const [subName,levels] of [["",p.f],[sub.n,sub.f]])for(const [lv,raw] of Object.entries(levels||{})){
    if(+lv>S.level)continue;
    for(const name of String(raw).split("、")){
     const key=name.split("(")[0].trim().replace(/^武器掌握增至\s*\d+\s*種$/,"武器掌握");
     names.push(displayFeatureName5R(cls,subName,name,+lv)||key);
    }
   }
   const traitNames=(S.sp.traits||[]).map(x=>speciesTraitDisplayName5R(String(x).split(/[:：]/)[0].trim()));
   return {fit:window.__lastPdfFitReport,expectedNames:names,traitNames};
 });
 await browser.close();
 if(errs.length)throw new Error("page errors: "+errs.join(" | "));
 for(const [name,result] of Object.entries(state.fit||{}))if(result?.overflow)throw new Error("PDF overflow: "+name+" "+JSON.stringify(result));
 if(state.fit?.classFeatures?.continued||state.fit?.classFeatures?.appendixPages)throw new Error("class features must not continue to an appendix");
 const doc=await PDFLib.PDFDocument.load(fs.readFileSync(output));const form=doc.getForm();
 if(form.getFields().some(f=>f.getName().startsWith("5r-appendix-")))throw new Error("appendix fields must not exist");
  // Check rendered widget appearance, not just the stored field text.
  for(const fieldName of ['class-a-1','class-a-2']){
    const widget=form.getTextField(fieldName).acroField.getWidgets()[0];
    const stream=doc.context.lookup(widget.getAppearances().normal);
    const appearance=Buffer.from(PDFLib.decodePDFRawStream(stream).decode()).toString('latin1');
    const baselines=[...appearance.matchAll(/1 0 0 1 [0-9.-]+ ([0-9.-]+) Tm/g)].map(m=>Number(m[1]));
    if(!baselines.length || baselines.some(y=>y<1 || y>widget.getRectangle().height))
      throw new Error('Clipped class feature appearance: '+fieldName+' '+baselines.join(','));
  }

 const species=form.getTextField("speice-trat").getText()||"";
 const classText=(form.getTextField("class-a-1").getText()||"")+"\n"+(form.getTextField("class-a-2").getText()||"");
 const norm=s=>String(s||"").replace(/\s+/g,"");
 const speciesNorm=norm(species),classNorm=norm(classText);
 if(state.expectedNames.length<6)throw new Error("Too few feature names resolved");
 for(const name of state.expectedNames)if(!classNorm.includes(norm(name)))throw new Error("PDF feature name missing: "+name+"\n"+classText);
 for(const name of state.traitNames)if(!speciesNorm.includes(norm(name)))throw new Error("species trait name missing: "+name+"\n"+species);
 // 講解不得出現:以下皆為舊版全文才有的規則句子片段
 const bannedClass=["遊蕩者3級：靈能骰d6，共4枚","完成一次長休時重獲所有已消耗的靈能骰","1d6點心靈傷害","附加用於該次攻擊檢定的屬性調整值","60/120呎","此附贈攻擊的傷害骰為1d4"];
 const bannedSpecies=["震顫感知","10分鐘","你讓感官沉入"];
 for(const t of bannedClass)if(classNorm.includes(norm(t)))throw new Error("class PDF must be names only, found explanation: "+t);
 for(const t of bannedSpecies)if(speciesNorm.includes(norm(t)))throw new Error("species PDF must be names only, found explanation: "+t);
 if((state.fit?.species?.size||0)<5)throw new Error("species PDF font too small: "+JSON.stringify(state.fit.species));
 if((state.fit?.classFeatures?.size||0)<5)throw new Error("class PDF font too small: "+JSON.stringify(state.fit.classFeatures));
 console.log(JSON.stringify({
   pass:true,
   fit:state.fit,
   speciesChars:species.length,
   classChars:classText.length,
   species,
   classText
 },null,2));
})().catch(e=>{console.error(e);process.exit(1)});
