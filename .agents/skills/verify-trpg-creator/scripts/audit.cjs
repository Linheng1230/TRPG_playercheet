"use strict";
const fs=require('node:fs'), path=require('node:path'), cp=require('node:child_process'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../../..');
const REQUIRED_AREAS=new Set(['entry','creator','spells','combat','sheet','cloud','campaign','craft','shop','reference','ui','release']);
const map=JSON.parse(fs.readFileSync(path.join(__dirname,'../feature-map.json'),'utf8'));
const {GROUPS}=require(path.join(root,'tests/qa-release-gate-chain.cjs'));
const files=group=>group.map(x=>typeof x==='string'?x:x.file);
const chains={node:new Set(files(GROUPS.node)),browser:new Set(files(GROUPS.browser))};
const exists=f=>typeof f==='string'&&!path.isAbsolute(f)&&!f.split('/').includes('..')&&fs.existsSync(path.join(root,f))&&fs.statSync(path.join(root,f)).isFile();
function validate(m){
  assert.equal(m.schema,1); assert.ok(m.areas.length>0);const ids=new Set();
  for(const area of m.areas){assert.ok(!ids.has(area.id),`duplicate area ${area.id}`); ids.add(area.id);assert.ok(area.sources.length&&area.tests.length&&area.human_or_external,`incomplete area ${area.id}`); for(const file of [...area.sources,...area.tests])assert.ok(exists(file),`missing ${area.id}: ${file}`);}
  assert.deepEqual(ids,REQUIRED_AREAS,'all 12 verification areas required');
  for(const file of [...m.smoke,...m.policy_documents])assert.ok(exists(file),`missing ${file}`);
  for(const file of [...chains.node,...chains.browser])assert.ok(exists('tests/'+file),`gate file missing ${file}`);
}
function placement(file, workflows){const base=path.basename(file);return {test:file,chain:chains.node.has(base)?'node':chains.browser.has(base)?'browser':null,workflowReferences:workflows.filter(x=>x.text.includes(file)||x.text.includes(base)).map(x=>x.name)};}
function noStaleSummary(text){ const top=text.split(/\n## 2026-12-22 擴充盤點/)[0]; assert.ok(!/共\s*\d+\s*支/.test(top),"current release summary hardcodes QA counts; derive from gate chain"); }
function policyCoverage(scripts,workflows){
  // References locate candidate enforcement; they are not evidence a test ran.
  const bodies=new Map(scripts.map(f=>['tests/'+f,fs.readFileSync(path.join(root,'tests',f),'utf8')]));
  const docs=new Map();
  for(const document of map.policy_documents){
    const refs=fs.readFileSync(path.join(root,document),'utf8').matchAll(/(?:tests\/)?\b(qa-[a-zA-Z0-9_.-]+\.(?:js|cjs|mjs|py))\b/g);
    for(const match of refs){
      const file='tests/'+match[1];if(/2014/.test(file))continue;
      if(!docs.has(file))docs.set(file,new Set());docs.get(file).add(document);
    }
  }
  return [...docs].sort(([a],[b])=>a.localeCompare(b)).map(([test,documents])=>{
    const where=placement(test,workflows),body=bodies.get(test)||'';
    const sourceConditional=/FIVERTOOLS_ROOT/.test(body)&&/\bSKIP\b/.test(body);
    const directGate=Boolean(where.chain||where.workflowReferences.length);
    const possibleIndirectCallers=[...bodies].filter(([file,src])=>file!==test&&src.includes(path.basename(test))).map(([file])=>file).sort();
    return {...where,documents:[...documents].sort(),directGate,sourceConditional,possibleIndirectCallers,
      status:!exists(test)?'MISSING':sourceConditional?'SOURCE_CONDITIONAL_NOT_VERIFIED':directGate?'DIRECT_REFERENCE_NOT_EXECUTION':possibleIndirectCallers.length?'INDIRECT_REFERENCE_NOT_EXECUTION':'NO_REFERENCE_FOUND'};
  });
}
function indirectGateCoverage(){
  const result=[];
  for(const [chain,group] of Object.entries(chains))for(const caller of group){
    const body=fs.readFileSync(path.join(root,'tests',caller),'utf8');
    for(const [kind,pattern] of [
      ['require',/\brequire\(["']\.\/(qa-[a-zA-Z0-9_.-]+\.(?:js|cjs|mjs))["']\)/g],
      ['execFileSync',/\.execFileSync\(\s*process\.execPath\s*,\s*\[\s*require\(["']node:path["']\)\.join\(\s*__dirname\s*,\s*["'](qa-[a-zA-Z0-9_.-]+\.(?:js|cjs|mjs))["']\)/g]
    ])for(const match of body.matchAll(pattern)){
      const test='tests/'+match[1];
      result.push({test,caller:'tests/'+caller,chain,kind,status:exists(test)?'CALLSITE_REFERENCE_NOT_EXECUTION':'MISSING'});
    }
  }
  return result;
}
function cloudPackageCoverage(){
  const p=path.join(root,'cloud-free'),pkg=JSON.parse(fs.readFileSync(path.join(p,'package.json'),'utf8'));
  const config=fs.readFileSync(path.join(p,'vitest.config.ts'),'utf8');
  const files=fs.readdirSync(path.join(p,'src'),{recursive:true,encoding:'utf8'}).filter(f=>f.endsWith('.test.ts')).map(f=>'cloud-free/src/'+f.split(path.sep).join('/')).sort();
  const exactInclude=/include:\s*\[["']src\/\*\*\/\*\.test\.ts["']\]/.test(config);
  return {script:pkg.scripts.test,include:"src/**/*.test.ts",includeVerified:exactInclude,files,runner:"tests/qa-cloud-source-release.cjs",releaseReference:chains.browser.has("qa-cloud-source-release.cjs"),status:"PACKAGE_REFERENCE_NOT_EXECUTION"};
}
function inventory(){validate(map);noStaleSummary(fs.readFileSync(path.join(root,"docs/RELEASE_GATE_CHAIN_20261221.md"),"utf8"));const workflowDir=path.join(root,'.github/workflows');const wf=fs.readdirSync(workflowDir).filter(x=>/\.ya?ml$/.test(x)).map(name=>({name,text:fs.readFileSync(path.join(workflowDir,name),'utf8')}));const areas=map.areas.map(a=>({...a,tests:a.tests.map(f=>placement(f,wf))}));const scripts=fs.readdirSync(path.join(root,'tests')).filter(f=>/^qa-.*\.(js|cjs|mjs|py)$/.test(f));const policy=map.policy_documents.map(file=>({file,bytes:fs.statSync(path.join(root,file)).size}));const sources=map.policy_documents.flatMap(file=>[...fs.readFileSync(path.join(root,file),'utf8').matchAll(/tests\/(qa-[a-zA-Z0-9_.-]+\.(?:js|cjs|mjs|py))/g)].map(match=>({document:file,test:'tests/'+match[1]}))); const missing=sources.filter(x=>!exists(x.test));return {revision:cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),scope:map.scope,inventoryStatus:'INVENTORY_ONLY_NOT_FUNCTIONAL_PASS',scriptCount:scripts.length,releaseChain:{nodeEntries:GROUPS.node.length,browserEntries:GROUPS.browser.length,nodeDistinct:chains.node.size,browserDistinct:chains.browser.size},areas,policy,missingPolicyTestReferences:missing,policyReferenceCoverage:policyCoverage(scripts,wf),cloudPackageCoverage:cloudPackageCoverage(),indirectGateCoverage:indirectGateCoverage(),testInventory:scripts.map(f=>placement("tests/"+f,wf)),unmappedTests:scripts.filter(f=>!map.areas.some(a=>a.tests.includes('tests/'+f)))};}
function selfTest(){validate(map);const bad=structuredClone(map);bad.areas[0].tests.push('tests/nonexistent-pstack-regression.cjs');assert.throws(()=>validate(bad),/missing/);const dup=structuredClone(map);dup.areas.push(dup.areas[0]);assert.throws(()=>validate(dup),/duplicate/);const omitted=structuredClone(map);omitted.areas=omitted.areas.filter(a=>a.id!=='release');assert.throws(()=>validate(omitted),/all 12/);const missing=structuredClone(map);missing.areas[0].human_or_external='';assert.throws(()=>validate(missing),/incomplete/);assert.throws(()=>noStaleSummary('目前共 57 支'),/hardcodes QA counts/);noStaleSummary('即時清單由程式產生\n## 2026-12-22 擴充盤點\n歷史共 57 支');console.log('PASS: inventory valid; missing test, duplicate/omitted area, missing human gate and stale counts rejected');}
function smoke(){validate(map);let failed=0,skipped=0;for(const file of map.smoke){const r=cp.spawnSync(process.execPath,[file],{cwd:root,encoding:'utf8',env:process.env,timeout:180000});const output=(r.stdout||'')+'\n'+(r.stderr||'');const skip=/\bSKIP\b/i.test(output);const status=r.status!==0||r.error?'FAIL':skip?'SKIP_OR_PARTIAL':'PASS';console.log(JSON.stringify({file,status,exit:r.status,tail:output.slice(-1600)}));if(status==='FAIL')failed++;if(status==='SKIP_OR_PARTIAL')skipped++;}console.log(JSON.stringify({total:map.smoke.length,failed,skipped,verdict:failed?'FAIL':skipped?'PARTIAL':'SMOKE_PASS_NOT_FULL_RELEASE'}));if(failed||skipped)process.exitCode=1;}
function maintenance(previous){ const result=inventory(); if(!previous)return {...result,maintenanceStatus:'NO_BASELINE_SUPPLIED_COMPARE_MANUALLY'};assert.match(previous,/^[0-9a-f]{40}$/,'previous verified commit SHA required');const changed=cp.execFileSync('git',['diff','--name-only',previous,'HEAD'],{cwd:root,encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);const relevant=changed.filter(f=>/^(assets\/|cloud-free\/|cloud-vault\/|tests\/|docs\/|scripts\/|\.github\/workflows\/|\.agents\/skills\/)|^[^/]+\.html$|^PROJECT_RULES\.md$/.test(f));return {...result,maintenanceStatus:'REVIEW_CHANGED_SURFACES_NOT_FUNCTIONAL_PASS',previous,changed:relevant.map(file=>({file,areas:map.areas.filter(a=>[...a.sources,...a.tests].includes(file)).map(a=>a.id)}))};}
const command=process.argv[2]||'inventory';if(command==='inventory'||command==='maintain'){const result=command==='maintain'?maintenance(process.argv[3]):inventory();console.log(JSON.stringify(result,null,2));if(result.missingPolicyTestReferences.length)process.exitCode=1;}else if(command==='self-test')selfTest();else if(command==='smoke')smoke();else throw Error('usage: audit.cjs inventory|maintain|self-test|smoke');
