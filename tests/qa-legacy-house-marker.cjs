const {chromium}=require('playwright');const assert=require('node:assert/strict');const path=require('node:path');const {pathToFileURL}=require('node:url');const Module=require('node:module');
const esbuild=require('../cloud-free/node_modules/esbuild');
const compiled=esbuild.buildSync({entryPoints:[path.resolve(__dirname,'../cloud-free/src/manual-cloud-upload.ts')],platform:'node',format:'cjs',bundle:true,write:false}).outputFiles[0].text;
const implementation=new Module('legacy-manual-migration');implementation.filename=path.join(__dirname,'legacy-manual-migration.cjs');implementation.paths=module.paths;implementation._compile(compiled,implementation.filename);
(async()=>{const browser=await chromium.launch({headless:true,channel:'chrome'});try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href,{waitUntil:'domcontentloaded'});
 const r=await page.evaluate(()=>{
  S.ruleset='2024';S.cls=CLASSES.find(c=>c.n==='戰士');S.level=4;S.classLevels={'戰士':4};
  const feat=GFEATS.find(f=>featPurpose5R(featId5R(f.n))==='life');if(!feat)throw Error('No life feat');
  S.asi={'4':{t:'feat',feat:feat.n,houseFeatMode:HOUSE_LIFE_FEAT_MODE_5R}};
  S.id='qa-legacy-life-marker';let original=serialize();original.v=10;
  const loaded=deserialize(original);const restored=serialize();
  const changed=Object.keys({...original,...restored}).filter(k=>JSON.stringify(original[k])!==JSON.stringify(restored[k]));
  const gearChanged=Object.keys({...original.gear,...restored.gear}).filter(k=>JSON.stringify(original.gear[k])!==JSON.stringify(restored.gear[k]));
  return {feat:feat.n,loaded:loaded.ok,inputVersion:original.v,outputVersion:restored.v,marker:restored.asi['4']?.houseFeatMode,changed,gearChanged,original,restored};
 });
 assert.equal(r.loaded,true);assert.equal(r.outputVersion,11);assert.equal(r.marker,'house-2024-life-no-ability-increase');assert.deepEqual(errors,[]);
 const before=JSON.stringify(r.original),after=JSON.stringify(r.restored);
 assert.equal(implementation.exports.isManualCloudUploadEligible(before),true);
 assert.equal(implementation.exports.isManualCloudUploadEligible(after),true);
 assert.doesNotThrow(()=>implementation.exports.assertManualCloudUpdateCompatible(before,after));
 const {original,restored,...summary}=r;console.log(JSON.stringify(summary));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
