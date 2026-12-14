const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),esbuild=require('../cloud-free/node_modules/esbuild');
const root=path.resolve(__dirname,'..');
(async()=>{
 const code=(await esbuild.build({stdin:{resolveDir:path.join(root,'cloud-free'),sourcefile:'recovery-harness.tsx',loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';import {CreatorCloudSyncPanel} from './src/creator-cloud-sync-panel';
const raw=JSON.stringify({v:10,ruleset:'2024',id:'qa-legacy-house',asi:{'4':{t:'feat',feat:'演員',houseFeatMode:'house-2024-life-no-ability-increase'}}});
window.calls={query:0,mutation:0};window.qaClient={query:async()=>{window.calls.query++;return {_id:'cloudRow',ownerId:'ownerA',characterId:'qa-legacy-house',revision:1,originalJson:raw}},mutation:async()=>{window.calls.mutation++;throw Error('unexpected write')}};
createRoot(document.getElementById('root')).render(<main><CreatorCloudSyncPanel owner="ownerA" rows={[{_id:'cloudRow',ownerId:'ownerA',characterId:'qa-legacy-house',revision:1,displayName:'合成角色'}]} isOwner={()=>true}/></main>);
`},plugins:[{name:'mock-convex-react',setup(build){build.onResolve({filter:/^convex\/react$/},()=>({path:'react-mock',namespace:'qa'}));build.onLoad({filter:/.*/,namespace:'qa'},()=>({contents:'export const useConvex=()=>window.qaClient;export const useConvexAuth=()=>({isAuthenticated:true});export const useQuery=()=>null;',loader:'js'}));}}],bundle:true,write:false,jsx:'automatic',platform:'browser',format:'iife'})).outputFiles[0].text;
 const server=http.createServer((req,res)=>{
  if(req.url==='/app.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(code)}
  if(req.url==='/style.css'){res.writeHead(200,{'Content-Type':'text/css; charset=utf-8'});return res.end(fs.readFileSync(path.join(root,'cloud-free/src/style.css')))}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><div id="root"></div><script src="/app.js"></script>');
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:320,height:700}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/cloud-vault/creator-bridge.html`);
  await page.getByRole('button',{name:'讀回並同步'}).click();
  const status=page.getByRole('status');await status.getByText(/已停止同步/).waitFor();
  assert.match(await status.innerText(),/存回本機角色庫/);
  const link=status.getByRole('link',{name:'開啟雲端角色庫'});assert.equal(await link.getAttribute('href'),'./');
  assert.equal(await link.evaluate(a=>new URL(a.href).pathname),'/cloud-vault/');
  assert.deepEqual(await page.evaluate(()=>window.calls),{query:1,mutation:0});
  assert.equal(await page.evaluate(()=>localStorage.length),0);
  const widths=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));
  assert(widths.scroll<=widths.client+1);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({recoveryLink:true,writeCalls:0,localDataUnchanged:true,...widths}));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
