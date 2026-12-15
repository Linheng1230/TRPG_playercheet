const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const esbuild=require('../cloud-free/node_modules/esbuild');
const root=path.resolve(__dirname,'..');
const code=esbuild.buildSync({stdin:{resolveDir:path.join(root,'cloud-free'),sourcefile:'mode-harness.tsx',loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';
import {CampaignModeSetup} from './src/campaign-mode-setup';
window.attempts=[];
createRoot(document.getElementById('root')).render(<main className="panel"><CampaignModeSetup onSave={async mode=>{window.attempts.push(mode);await new Promise(r=>setTimeout(r,60));if(mode==='2014')throw Error('CAMPAIGN_RULES_MODE_MISMATCH');}}/></main>);
`},bundle:true,write:false,jsx:'automatic',platform:'browser',format:'iife'}).outputFiles[0].text;
const server=http.createServer((req,res)=>{
 if(req.url==='/app.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(code)}
 if(req.url==='/style.css'){res.writeHead(200,{'Content-Type':'text/css; charset=utf-8'});return res.end(fs.readFileSync(path.join(root,'cloud-free/src/style.css')))}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><div id="root"></div><script src="/app.js"></script>');
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(`http://127.0.0.1:${server.address().port}/`);
   const select=page.getByLabel('設定舊戰役規則模式'),button=page.getByRole('button',{name:'設定戰役規則'});
   assert(await button.isDisabled());
   await select.selectOption('2014');await button.click();
   await page.getByRole('status').getByText(/現有分享角色與所選模式不相容/).waitFor();
   assert.deepEqual(await page.evaluate(()=>window.attempts),['2014']);
   await select.selectOption('house');await button.click();
   await page.getByRole('status').getByText('戰役規則模式已設定。').waitFor();
   assert.deepEqual(await page.evaluate(()=>window.attempts),['2014','house']);
   assert.deepEqual(errors,[]);
   const widths=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));
   assert(widths.scroll<=widths.client+1,`overflow at ${width}px`);
   console.log(JSON.stringify({width,compatibleSave:'house',mismatchShown:true,...widths}));
   await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
