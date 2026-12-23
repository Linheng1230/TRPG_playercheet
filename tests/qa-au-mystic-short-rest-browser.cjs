"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=process.env.QA_URL||`http://127.0.0.1:${server.address().port}/index.html?view=creator`,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox']}:{})});try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof mysticShortRestChoices2024==='function'&&!!window.PlayStatusRest5R);
 const ctx=await p.evaluate(()=>{for(const id of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(id)?.classList.remove('open');resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='武僧');S.level=7;S.classLevels={'武僧':7};S.classConfirmed=true;S.sub=PROG_2024['武僧'].subs.findIndex(x=>x.n==='神秘武者');S.subConfirmed=true;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.base={str:10,dex:16,con:14,int:10,wis:16,cha:10};S.name='Mystic Rest QA';const first=playStatusSlots().find(s=>s.level===1),second=playStatusSlots().find(s=>s.level===2);if(!first||!second)throw Error('slot fixture');S.slotsUsed[first.key]=1;S.slotsUsed[second.key]=1;S.play.res.ki=4;S.play.hp=hpTotal();S.play.hd=6;if(!saveCurrent(true))throw Error('fixture');go(11);renderPlayStatusTab();return{id:S.id,first:first.key,second:second.key}});
 const value=()=>p.evaluate(x=>({used:S.play.res.ki??0,first:S.slotsUsed[x.first]??0,second:S.slotsUsed[x.second]??0,hp:S.play.hp,hd:S.play.hd,undo:S.play.undo?.label||''}),ctx);
 const short=()=>p.locator('[data-ps-action="rest-short"]').click(),dlg=p.locator('#psRestDialog'),choice=dlg.locator('#psShortRestChoice'),submit=dlg.locator('[data-rest-submit]'),close=dlg.locator('[data-rest-close]');
 let before=await value();
 // Cancel a preselected paid conversion: neither rest nor cost occurs.
 await short();await choice.selectOption(ctx.second);await close.click();assert.deepEqual(await value(),before);
 // Short-rest validation must reject an intervening state change while dialog is open.
 await short();await choice.selectOption(ctx.second);await p.evaluate(()=>{S.play.res.ki=5});await submit.click();
 assert.equal(await submit.count(),1);assert.equal((await value()).used,5);assert.equal((await value()).second,1);await close.click();
 await p.evaluate(()=>{S.play.res.ki=4;if(!saveCurrent(true))throw Error('stale fixture cleanup');renderPlayStatusTab()});before=await value();
 // Exactly one spent slot paid after the real short rest; no free second slot.
 await short();assert.match(await choice.locator('option[value='+JSON.stringify(ctx.first)+']').textContent(),/耗2點/);assert.match(await choice.locator('option[value='+JSON.stringify(ctx.second)+']').textContent(),/耗3點/);
 await choice.selectOption(ctx.second);await submit.click();
 let got=await value();assert.equal(got.used,3);assert.equal(got.first,1);assert.equal(got.second,0);assert.equal(got.hp,before.hp);assert.equal(got.hd,before.hd);assert.match(got.undo,/短休＋神秘專注/);
 assert.match(await dlg.textContent(),/花費3點專注/);assert.equal(await dlg.locator('[data-rest-submit]').count(),0);await close.click();
 // Persistent reload and single Undo restore the pre-rest state, including both resources.
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof loadChar==='function'&&typeof mysticShortRestApply2024==='function');
 await p.evaluate(id=>{for(const el of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(el)?.classList.remove('open');loadChar(id);if(S.id!==id)throw Error('wrong role');go(11);renderPlayStatusTab()},ctx.id);
 assert.deepEqual(await value(),got);await p.locator('[data-ps-action="undo"]').click();got=await value();assert.equal(got.used,before.used);assert.equal(got.first,before.first);assert.equal(got.second,before.second);assert.equal(got.hp,before.hp);assert.equal(got.hd,before.hd);
 // Explicitly decline optional conversion: native Short Rest only, no slot restored.
 await short();assert.equal(await choice.inputValue(),"");await submit.click();got=await value();assert.equal(got.used,0);assert.equal(got.first,1);assert.equal(got.second,1);await close.click();
 // Failed synchronous save (in this isolated test only): exact full rollback and no success modal.
 await p.evaluate(()=>{S.play.res.ki=4;if(!saveCurrent(true))throw Error('rollback fixture');renderPlayStatusTab();clearTimeout(autoT);window.QA_mysticSave=saveCurrent;saveCurrent=()=>{throw Error('QA simulated save failure')}});
 before=await value();await short();await choice.selectOption(ctx.first);await submit.click();
 await dlg.waitFor({state:'detached'});assert.deepEqual(await value(),before);
 await p.evaluate(()=>{saveCurrent=window.QA_mysticSave;delete window.QA_mysticSave;});
 // Completing a later independent short rest with new confirmed selection is valid and independent.
 await short();await choice.selectOption(ctx.first);await submit.click();got=await value();assert.equal(got.used,2);assert.equal(got.first,0);assert.equal(got.second,1);await close.click();
 // Long Rest is normal and does not expose or make a paid conversion.
 await p.locator('[data-ps-action="rest-long"]').click();assert.equal(await choice.count(),0);got=await value();assert.equal(got.used,0);assert.equal(got.first,0);assert.equal(got.second,0);await close.click();
 // No arbitrary reverse action exists in normal resources.
 assert.equal(await p.locator('[data-ps-action="au-mystic-reverse"]').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS',width,'Mystic exact short rest optional conversion, cancel/stale, one slot and cost, persisted reload/Undo, save failure rollback, decline, independent rest, long rest unchanged');await p.close();
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exit(1)});
