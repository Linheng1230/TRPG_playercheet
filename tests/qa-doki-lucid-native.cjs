"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=process.env.QA_URL||`http://127.0.0.1:${server.address().port}/index.html?view=creator`,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox']}:{})});
try{for(const width of [390,1440]){const p=await b.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));let breathable=false;p.on('dialog',d=>d.message().includes('可呼吸環境')?(breathable?d.accept():d.dismiss()):d.accept());await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof renderPlayStatusTab==='function'&&!!window.CreatorDiceUI);


await p.evaluate(()=>{for(const id of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(id)?.classList.remove('open');resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='戰士');S.level=4;S.classLevels={'戰士':4};S.classConfirmed=true;S.sp=SPECIES_2024.find(s=>s.n==='矮人');S.bg=BACKGROUNDS_2024.find(x=>x.n==='士兵');S.bgConfirmed=true;S.base={str:15,dex:14,con:14,int:10,wis:12,cha:8};S.houseP0={profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{},lifeSelections:{}};S.asi={};S.houseP0.lifeSelections={'house-life-level-4':'third-party/doki-v9.1/lucid-dreamer'};syncRulesetUI();S.name='隔離魚類突變測試';if(!saveCurrent(true))throw Error('fixture');go(11);renderPlayStatusTab();});

const host=p.locator('[data-lucid-dreamer]');assert.equal(await host.count(),1,'Lucid Dreamer shows native current proficiency DC');
const open=async()=>{if(!await host.isVisible())await p.locator('#psSelectedFeats > summary').click();};
await open();assert.match(await host.innerText(),/DC 12/);
await p.evaluate(()=>{S.level=5;S.classLevels={'戰士':5};renderPlayStatusTab()});await open();assert.match(await host.innerText(),/DC 14/);
assert.equal(await host.locator('button[data-ps-action]').count(),0,'no false automated dream/other target effects');
await p.evaluate(()=>{S.houseP0.profile=null;renderPlayStatusTab()});assert.equal(await host.count(),0,'official mode excludes Doki');
assert.deepEqual(errors,[]);console.log('PASS',width,'Lucid Dreamer life slot, live DC 8 + twice PB, manual external targets and mode isolation');await p.close();
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
