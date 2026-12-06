'use strict';
const assert=require('node:assert/strict');
const fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const PDFLib=require(path.resolve('assets/vendor/pdf-lib.min.js'));
const url=process.env.QA_URL||'http://127.0.0.1:18766/index.html';
const outDir=path.resolve('tmp/qa-wow-private-pdf');
fs.mkdirSync(outDir,{recursive:true});
async function readFields(file){
 const doc=await PDFLib.PDFDocument.load(fs.readFileSync(file)),form=doc.getForm();
 const txt=n=>{try{return form.getTextField(n).getText()||''}catch{return ''}};
 return {className:txt('class'),sub:txt('sub'),level:txt('LV')};
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(url+'?view=creator&wow-private=1',{waitUntil:'networkidle'});
  if(await page.locator('#rulesetModal').evaluate(el=>el.classList.contains('open')))
    await page.locator('#rulesetModal [data-ruleset="2024"]').click();
  await page.waitForFunction(()=>window.WowDlcPublicMetadata?.classes?.length===13&&window.WowDlcPublicMetadata?.specializations?.length===40);
  await page.evaluate(()=>{
    const specs=window.WowDlcPublicMetadata.specializations.filter(x=>x.classId==='death-knight');
    const records={},rows=[];
    specs.forEach((spec,i)=>{
      const id='wowpdf'+String(i).padStart(10,'0');
      records[id]={id,pack:'classes',name:'PDF 私人能力 '+spec.zh,description:'PRIVATE_PDF_RULE '+spec.id,sourceSha:'a'.repeat(64),translationSha:'b'.repeat(64),mechanics:{}};
      [1,2,3].forEach(level=>rows.push({classId:'death-knight',specializationId:spec.id,level,eligibility:'BASE_LEVEL_OK',subclassAvailable:level===3,grantItemIds:level===3?[id]:[],overrideItemIds:[],spellTableItemIds:[],spellIds:[],resourceItemIds:[],choiceItemIds:[],coreProgressionInherited:true}));
    });
    window.WowPrivateRulesProvider={ok:true,campaignId:'campaign_pdf',revision:1,manifestSha:'m'.repeat(64),contentBundleSha:'c'.repeat(64),sourceSnapshotSha:'s'.repeat(64),manifest:{classes:[{id:'death-knight',coreClassId:'paladin',minLevel:3}],specializations:specs,progressionRows:rows,records:Object.fromEntries(Object.entries(records).map(([id,r])=>[id,{pack:r.pack,sourceSha:r.sourceSha,translationSha:r.translationSha}]))},contentBundle:{records}};
    resetState();S.ruleset='2024';syncRulesetUI();
    S.cls=wowCoreClass5R('death-knight');S.level=3;S.classLevels={[S.cls.n]:3};
    S.wowClassId='death-knight';S.wowSpecializationId='death-knight.blood';S.sub=0;S.subConfirmed=true;S.classConfirmed=true;
    S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];
    S.base={str:15,dex:10,con:14,int:8,wis:12,cha:14};
    S.skills=new Set();S.gear.weapons=[];S.gear.items='';
    document.getElementById('fName').value='PDF Death Knight';
    document.getElementById('fPlayer').value='QA';
    update();
  });
  assert.deepEqual(await page.evaluate(()=>({campaign:wowPrivateProvider5R()?.campaignId,spec:prog()?.subs?.[S.sub]?.wowSpecializationId})),{campaign:'campaign_pdf',spec:'death-knight.blood'});
  const wowDl=page.waitForEvent('download');await page.evaluate(()=>exportOfficialCharacterSheet());
  const wowPath=path.join(outDir,'wow-death-knight.pdf');await (await wowDl).saveAs(wowPath);
  const wow=await readFields(wowPath);
  assert.match(wow.className,/死亡騎士|Death Knight/);assert.match(wow.sub,/血魄|Blood/);assert.equal(String(wow.level),'3');

  await page.evaluate(()=>{
    window.WowPrivateRulesProvider=null;
    // Deliberately keep stale IDs: exporter must fail closed without a live provider.
    S.wowClassId='death-knight';S.wowSpecializationId='death-knight.blood';
    update();
  });
  const coreDl=page.waitForEvent('download');await page.evaluate(()=>exportOfficialCharacterSheet());
  const corePath=path.join(outDir,'core-with-stale-wow-ids.pdf');await (await coreDl).saveAs(corePath);
  const core=await readFields(corePath);
  assert.ok(!/死亡騎士|Death Knight/.test(core.className),JSON.stringify(core));
  assert.ok(!/血魄|Blood/.test(core.sub),JSON.stringify(core));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({status:'WOW_PRIVATE_PDF_IDENTITY_PASS',wow,core,providerRequired:true,pageErrors:0}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
