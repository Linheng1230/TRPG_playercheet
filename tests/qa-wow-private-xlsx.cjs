'use strict';
const assert=require('node:assert/strict');
const fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const JSZip=require(path.resolve('assets/vendor/jszip.min.js'));
const url=process.env.QA_URL||'http://127.0.0.1:18766/index.html';
const outDir=path.resolve('tmp/qa-wow-private-xlsx');fs.mkdirSync(outDir,{recursive:true});
async function sheetText(file){
 const zip=await JSZip.loadAsync(fs.readFileSync(file));
 return await zip.file('xl/worksheets/sheet1.xml').async('string');
}
function cellText(xml,ref){
 const m=xml.match(new RegExp('<c[^>]*r="'+ref+'"[^>]*>([\\s\\S]*?)<\\/c>'));
 if(!m)return '';
 const inline=m[1].match(/<t[^>]*>([\s\S]*?)<\/t>/);
 const value=m[1].match(/<v[^>]*>([\s\S]*?)<\/v>/);
 return (inline?.[1]||value?.[1]||'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
}
async function setup(page){
 await page.evaluate(()=>{
   const specs=window.WowDlcPublicMetadata.specializations.filter(x=>x.classId==='death-knight');
   const records={},rows=[];
   specs.forEach((spec,i)=>{
     const id='wowxlsx'+String(i).padStart(9,'0');
     records[id]={id,pack:'classes',name:'XLSX 私人能力 '+spec.zh,description:'PRIVATE_XLSX_RULE '+spec.id,sourceSha:'a'.repeat(64),translationSha:'b'.repeat(64),mechanics:{}};
     [1,2,3].forEach(level=>rows.push({classId:'death-knight',specializationId:spec.id,level,eligibility:'BASE_LEVEL_OK',subclassAvailable:level===3,grantItemIds:level===3?[id]:[],overrideItemIds:[],spellTableItemIds:[],spellIds:[],resourceItemIds:[],choiceItemIds:[],coreProgressionInherited:true}));
   });
   window.WowPrivateRulesProvider={ok:true,campaignId:'campaign_xlsx',revision:1,manifestSha:'m'.repeat(64),contentBundleSha:'c'.repeat(64),sourceSnapshotSha:'s'.repeat(64),manifest:{classes:[{id:'death-knight',coreClassId:'paladin',minLevel:3}],specializations:specs,progressionRows:rows,records:Object.fromEntries(Object.entries(records).map(([id,r])=>[id,{pack:r.pack,sourceSha:r.sourceSha,translationSha:r.translationSha}]))},contentBundle:{records}};
   resetState();S.ruleset='2024';syncRulesetUI();S.cls=wowCoreClass5R('death-knight');S.level=3;S.classLevels={[S.cls.n]:3};
   S.wowClassId='death-knight';S.wowSpecializationId='death-knight.blood';S.sub=0;S.subConfirmed=true;S.classConfirmed=true;
   S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.base={str:15,dex:10,con:14,int:8,wis:12,cha:14};S.skills=new Set();S.gear.weapons=[];S.gear.items='';
   document.getElementById('fName').value='XLSX Death Knight';document.getElementById('fPlayer').value='QA';update();
 });
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(url+'?view=creator&wow-private=1',{waitUntil:'networkidle'});
  if(await page.locator('#rulesetModal').evaluate(el=>el.classList.contains('open')))await page.locator('#rulesetModal [data-ruleset="2024"]').click();
  await page.waitForFunction(()=>window.WowDlcPublicMetadata?.specializations?.length===40);
  await setup(page);
  assert.deepEqual(await page.evaluate(()=>({campaign:wowPrivateProvider5R()?.campaignId,spec:prog()?.subs?.[S.sub]?.wowSpecializationId})),{campaign:'campaign_xlsx',spec:'death-knight.blood'});
  const wowDl=page.waitForEvent('download');await page.evaluate(()=>exportCharacterWorkbook());
  const wowPath=path.join(outDir,'wow-death-knight.xlsx');await (await wowDl).saveAs(wowPath);
  const wowXml=await sheetText(wowPath),wowClass=cellText(wowXml,'Z15');
  assert.match(wowClass,/死亡騎士|Death Knight/);assert.match(wowXml,/血魄|Blood/);

  await page.evaluate(()=>{window.WowPrivateRulesProvider=null;S.wowClassId='death-knight';S.wowSpecializationId='death-knight.blood';update();});
  const coreDl=page.waitForEvent('download');await page.evaluate(()=>exportCharacterWorkbook());
  const corePath=path.join(outDir,'core-with-stale-wow-ids.xlsx');await (await coreDl).saveAs(corePath);
  const coreXml=await sheetText(corePath),coreClass=cellText(coreXml,'Z15');
  assert.ok(!/死亡騎士|Death Knight/.test(coreClass),coreClass);
  assert.ok(!/血魄|Blood/.test(coreXml));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({status:'WOW_PRIVATE_XLSX_IDENTITY_PASS',wowClass,coreClass,providerRequired:true,pageErrors:0}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
