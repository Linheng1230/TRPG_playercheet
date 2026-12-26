"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=process.env.QA_URL||`http://127.0.0.1:${server.address().port}/index.html?view=creator`,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox']}:{})});
try{for(const width of [390,1440]){const p=await b.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof renderPlayStatusTab==='function'&&!!window.CreatorDiceUI);

const setup=async(lv)=>p.evaluate(lv=>{for(const id of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(id)?.classList.remove('open');resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='遊蕩者');S.classConfirmed=true;S.level=lv;S.classLevels={'遊蕩者':lv};S.sub=PROG_2024['遊蕩者'].subs.findIndex(x=>x.n==='鬼魅');S.subConfirmed=true;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.base={str:10,dex:18,con:14,int:10,wis:12,cha:10};S.name='隔離鬼魅哀嚎測試';if(!saveCurrent(true))throw Error('fixture');go(11);S.play.turn.action=true;saveCurrent(true);renderPlayStatusTab();},lv);
await setup(13);

const host=p.locator('[data-phantom-capture]'),capture=host.locator('[data-ps-action="rthw-phantom-capture"]'),confirm=host.locator('[data-phantom-capture-confirm]'),replace=host.locator('[data-phantom-capture-replace]');assert.equal(await capture.count(),1,'native trinket capture');
const state=()=>p.evaluate(()=>({held:phantomSoulHeld2024()?.held,max:phantomSoulHeld2024()?.max,reaction:S.play.turn.reaction,action:S.play.turn.action}));
const old=await state();assert.equal(old.held,2);assert.equal(old.max,3);await capture.click();assert.deepEqual(await state(),old);
await confirm.check();await p.evaluate(()=>{window.__oldSave=saveCurrent;saveCurrent=()=>false});await capture.click();assert.deepEqual(await state(),old);await p.evaluate(()=>{saveCurrent=window.__oldSave;delete window.__oldSave});
await confirm.check();await capture.click();assert.deepEqual(await state(),{...old,held:3,reaction:true});assert.equal(await capture.isDisabled(),true);
await p.locator('[data-ps-action="turn-reset"]').click();const full=await state();assert.equal(full.held,3);assert.equal(full.reaction,false);
await confirm.check();await capture.click();assert.deepEqual(await state(),full,'full pool requires explicit replacement');
await confirm.check();await replace.check();await capture.click();assert.deepEqual(await state(),{...full,reaction:true},'replacement spends reaction but no new token');
const saved=await p.evaluate(()=>serialize());assert.equal(await p.evaluate(v=>{const r=deserialize(v);go(11);renderPlayStatusTab();return r.ok},saved),true);assert.equal((await state()).reaction,true);await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),full);
await p.evaluate(()=>{S.play.conditions2024={incapacitated:true};renderPlayStatusTab()});assert.equal(await capture.isDisabled(),true);
await setup(8);assert.equal(await host.count(),0);assert.deepEqual(errors,[]);console.log('PASS',width,'Phantom trinket capture native reaction, pool cap and replacement, rollback/Undo/load and level guard');await p.close();
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
