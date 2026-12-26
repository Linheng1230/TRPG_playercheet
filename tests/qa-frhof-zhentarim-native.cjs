"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=process.env.QA_URL||`http://127.0.0.1:${server.address().port}/index.html?view=creator`,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox']}:{})});
try{for(const width of [390,1440]){const p=await b.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof renderPlayStatusTab==='function'&&!!window.CreatorDiceUI);

const setup=async(bg)=>p.evaluate(bg=>{for(const id of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(id)?.classList.remove('open');resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='戰士');S.level=1;S.classLevels={'戰士':1};S.classConfirmed=true;S.sp=SPECIES_2024.find(s=>s.n==='矮人');S.bg=BACKGROUNDS_2024.find(x=>x.n===bg);S.bgConfirmed=true;S.base={str:15,dex:14,con:14,int:10,wis:12,cha:8};S.name='隔離散塔林測試';if(!saveCurrent(true))throw Error('fixture');go(11);S.play.insp=true;S.play.exhaustion2024=1;renderPlayStatusTab();},bg);
await setup('散塔林傭兵');
const host=p.locator('[data-zhent-initiative]'),btn=host.locator('[data-ps-action="frhof-zhent-initiative"]'),confirm=host.locator('[data-zhent-confirm]'),dis=host.locator('[data-zhent-disadvantage]');
assert.equal(await btn.count(),1,'native Zhentarim initiative action');
await p.locator('#psSelectedFeats summary').click();
const state=()=>p.evaluate(()=>({insp:S.play.insp,turn:S.play.turn,history:JSON.parse(localStorage.getItem('dnd5r.shared-dice.v1:2024:'+encodeURIComponent(S.id))||'[]')}));
const old=await state();await btn.click();assert.deepEqual(await state(),old,'unconfirmed initiative no roll or debit');
await confirm.check();await p.evaluate(()=>{window.__oldSave=saveCurrent;saveCurrent=()=>false});await btn.click();assert.deepEqual(await state(),old,'save failure no roll receipt and no debit');await p.evaluate(()=>{saveCurrent=window.__oldSave;delete window.__oldSave});
await confirm.check();await btn.click();let s=await state();assert.equal(s.insp,false);assert.deepEqual(s.turn,old.turn);assert.equal(s.history.length,1);assert.equal(s.history[0].expr,'2d20kh1'+fmtForTest(0));assert.equal(await btn.isDisabled(),true);
await p.locator('[data-ps-action="undo"]').click();assert.equal((await state()).insp,true);
if(!await btn.isVisible())await p.locator('#psSelectedFeats summary').click();await confirm.check();await dis.check();await btn.click();s=await state();assert.equal(s.insp,false);assert.equal(s.history[0].expr,'1d20+0','explicit disadvantage cancels advantage');assert.equal(s.history.length,2);
const saved=await p.evaluate(()=>serialize());assert.equal(await p.evaluate(v=>{const r=deserialize(v);go(11);renderPlayStatusTab();return r.ok},saved),true);assert.equal((await state()).insp,false);assert.equal(await btn.isDisabled(),true);
await p.evaluate(()=>{S.bg=BACKGROUNDS_2024.find(x=>x.n==='士兵');renderPlayStatusTab()});assert.equal(await host.count(),0,'revoked feature hidden');
assert.deepEqual(errors,[]);console.log('PASS',width,'Zhentarim native initiative, real dice receipt, Heroic Inspiration spend, disadvantage cancellation, rollback/Undo/save');await p.close();
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
function fmtForTest(x){return x>=0?'+'+x:String(x)}
