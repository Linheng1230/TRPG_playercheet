const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),esbuild=require('../cloud-free/node_modules/esbuild');
const root=path.resolve(__dirname,'..');
(async()=>{
 const result=await esbuild.build({entryPoints:[path.join(root,'cloud-free/src/main.tsx')],bundle:true,write:false,jsx:'automatic',platform:'browser',format:'iife',define:{'import.meta.env.VITE_ENABLE_GOOGLE_AUTH':'"true"'},loader:{'.css':'empty'},plugins:[{name:'qa-providers',setup(build){
  build.onResolve({filter:/^convex\/react$/},()=>({path:'convex-react',namespace:'qa'}));
  build.onResolve({filter:/^@convex-dev\/auth\/react$/},()=>({path:'auth-react',namespace:'qa'}));
  build.onResolve({filter:/^\.\/cloud-client$/},()=>({path:'cloud-client',namespace:'qa'}));
  build.onResolve({filter:/^\.\/shared-auth-panel$/},()=>({path:'auth-panel',namespace:'qa'}));
  build.onLoad({filter:/.*/,namespace:'qa'},args=>({loader:'js',resolveDir:path.join(root,'cloud-free'),contents:args.path==='convex-react'?`import {getFunctionName} from 'convex/server';export const useConvexAuth=()=>({isAuthenticated:true,isLoading:false});export const useQuery=(ref,args)=>args==='skip'?undefined:window.qaQuery(getFunctionName(ref));export const useMutation=ref=>args=>window.qaMutation(getFunctionName(ref),args);export const useConvex=()=>window.qaClient;`:args.path==='auth-react'?`export const ConvexAuthProvider=({children})=>children;export const useAuthActions=()=>({signOut:async()=>{}});`:args.path==='auth-panel'?`export const AuthPanel=()=>null;`:`export const connected=true,syncEnabled=true,client=window.qaClient;`}));
 }}]});
 const code=result.outputFiles[0].text;
 const bootstrap=`const raw=JSON.stringify({v:10,ruleset:'2024',id:'qa-legacy-house',meta:{name:'合成角色'},asi:{'4':{t:'feat',feat:'演員',houseFeatMode:'house-2024-life-no-ability-increase'}}});
 window.qaRaw=raw;window.qaWrites=[];
 window.qaQuery=name=>name==='users:myIdentity'?'ownerA':name==='users:myRole'?'admin':name==='characters:listMine'?[{_id:'cloudRow',ownerId:'ownerA',characterId:'qa-legacy-house',revision:3,ruleset:'2024',saveVersion:10,displayName:'合成角色'}]:name==='campaigns:myCampaigns'?{owned:[{_id:'legacyCampaign',ownerId:'ownerA',name:'合成舊戰役'}],joined:[]}:null;
 window.qaMutation=async(name,args)=>{window.qaWrites.push({name,args});if(window.qaFailNext&&name==='characters:upload'){window.qaFailNext=false;throw Error('REVISION_CONFLICT')}return {checkedShares:0}};
 window.qaClient={query:async(ref,args)=>args&&args.id==='cloudRow'?{_id:'cloudRow',ownerId:'ownerA',characterId:'qa-legacy-house',originalJson:raw,revision:3}: 'ownerA',mutation:async()=>{throw Error('unexpected direct mutation')}};`;
 const server=http.createServer((req,res)=>{
  const files={'/app.js':['text/javascript',code],'/bootstrap.js':['text/javascript',bootstrap],'/style.css':['text/css; charset=utf-8',fs.readFileSync(path.join(root,'cloud-free/src/style.css'))]};
  if(files[req.url]){res.writeHead(200,{'Content-Type':files[req.url][0]});return res.end(files[req.url][1])}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><div id="root"></div><script src="/bootstrap.js"></script><script src="/app.js"></script>');
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/cloud-vault/`);
  const name=page.getByLabel('戰役名稱'),mode=page.getByLabel('戰役規則模式',{exact:true}),create=page.getByRole('button',{name:'建立戰役'});
  await name.fill('合成新戰役');assert(await create.isDisabled());await mode.selectOption('house');await create.click();
  await page.getByText('戰役已建立',{exact:true}).waitFor();
  assert.deepEqual((await page.evaluate(()=>window.qaWrites))[0],{name:'campaigns:createWithMode',args:{name:'合成新戰役',rulesMode:'house'}});
  await page.getByLabel('設定舊戰役規則模式').selectOption('2014');await page.getByRole('button',{name:'設定戰役規則'}).click();
  await page.getByText('戰役規則模式已設定。',{exact:true}).waitFor();
  assert.deepEqual((await page.evaluate(()=>window.qaWrites))[1],{name:'campaigns:setInitialRulesMode',args:{campaignId:'legacyCampaign',rulesMode:'2014'}});
  await page.getByRole('button',{name:'存回本機角色庫'}).click();
  await page.getByText(/角色已存回本機角色庫/).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('dnd5r:char:qa-legacy-house')),await page.evaluate(()=>window.qaRaw));
  const normalized=await page.evaluate(()=>{const save=JSON.parse(window.qaRaw);save.v=11;const raw=JSON.stringify(save);localStorage.setItem('dnd5r:char:qa-legacy-house',raw);return raw});
  await page.getByRole('button',{name:'重新掃描'}).click();
  const manual=page.getByRole('button',{name:'儲存此角色到雲端'});assert(await manual.isEnabled());
  page.once('dialog',dialog=>dialog.accept());await manual.click();
  await page.getByText('已從本機角色庫儲存到雲端。',{exact:true}).waitFor();
  assert.deepEqual((await page.evaluate(()=>window.qaWrites))[2],{name:'characters:upload',args:{originalJson:normalized,expectedRevision:3,expectedOwnerId:'ownerA'}});
  await page.evaluate(()=>{window.qaFailNext=true});page.once('dialog',dialog=>dialog.accept());await manual.click();
  await page.getByText(/雲端已有較新的角色版本/).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('dnd5r:char:qa-legacy-house')),normalized);
  const localEdit=await page.evaluate(()=>{const x=JSON.parse(window.qaRaw);x.meta.name='本機未儲存變更';const raw=JSON.stringify(x);localStorage.setItem('dnd5r:char:qa-legacy-house',raw);return raw});
  page.once('dialog',dialog=>dialog.dismiss());
  await page.getByRole('button',{name:'存回本機角色庫'}).click();
  await page.getByText('已取消，本機角色保持不變。',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('dnd5r:char:qa-legacy-house')),localEdit);
  const widths=[];
  for(const width of [320,390,1440]){await page.setViewportSize({width,height:844});const dims=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));assert(dims.scroll<=dims.client+1,`overflow at ${width}`);widths.push(dims)}
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({createMode:true,legacySetup:true,exactManualDownload:true,manualCasUpload:true,staleRevisionExplained:true,conflictingLocalPreserved:true,mutationCount:(await page.evaluate(()=>window.qaWrites)).length,widths}));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
