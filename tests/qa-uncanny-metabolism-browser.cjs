"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=process.env.QA_URL||`http://127.0.0.1:${server.address().port}/index.html?view=creator`,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox']}:{})});try{for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:900}}),errors=[];let reject=false,picked="0",dialogs=0;
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{if(/非凡代謝/.test(d.message()))dialogs++;return reject?(reject=false,d.dismiss()):d.type()==='prompt'?d.accept(picked):d.accept()});
 await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof uncannyMetabolismCommit2024==='function'&&!!window.CreatorDiceUI);
 const setup=async(sub)=>p.evaluate(sub=>{for(const id of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(id)?.classList.remove('open');resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='武僧');S.level=7;S.classLevels={'武僧':7};S.classConfirmed=true;S.sub=PROG_2024['武僧'].subs.findIndex(x=>x.n===sub);if(S.sub<0)throw Error('sub fixture');S.subConfirmed=true;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.base={str:10,dex:16,con:14,int:10,wis:16,cha:10};S.name='Uncanny QA';S.play.hp=5;S.play.res.ki=4;const key=classResources().find(x=>x.k.includes('uncanny-metabolism')).k;S.play.res[key]=0;S.play.hd=6;S.play.turn={action:true,bonus:true,reaction:true,move:15};const max=hpTotal(),slot=playStatusSlots().find(s=>s.level===2);if(slot)S.slotsUsed[slot.key]=1;if(!saveCurrent(true))throw Error('fixture');go(11);renderPlayStatusTab();return {id:S.id,key,max,slot:slot?.key||""}},sub);
 const value=x=>p.evaluate(x=>({used:S.play.res[x.key]??0,focus:S.play.res.ki??0,hp:S.play.hp,slot:x.slot?(S.slotsUsed[x.slot]??0):0,turn:JSON.parse(JSON.stringify(S.play.turn||{})),undo:S.play.undo?.label||""}),x);
 const initiative=()=>p.locator('[data-sd-label="先攻"]').first().evaluate(el=>el.click());
 let ctx=await setup('開手之道'),before=await value(ctx);assert.equal(await p.locator('[data-ps-key='+JSON.stringify(ctx.key)+'][data-ps-action="res"]').count(),0);
 reject=true;await initiative();assert.deepEqual(await value(ctx),before);
 const n=dialogs;await initiative();let got=await value(ctx);assert.equal(dialogs,n+1);assert.equal(got.used,1);assert.equal(got.focus,0);assert.ok(got.hp>=Math.min(ctx.max,before.hp+8)&&got.hp<=Math.min(ctx.max,before.hp+15));assert.deepEqual(got.turn,before.turn);
 assert.match(await p.locator('#sharedDicePanel .sd-result').first().innerText(),/1d8\+7/);
 await initiative();assert.equal(dialogs,n+1);assert.deepEqual(await value(ctx),got);
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof loadChar==='function'&&typeof uncannyMetabolismCommit2024==='function');
 await p.evaluate(id=>{for(const el of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(el)?.classList.remove('open');loadChar(id);go(11);renderPlayStatusTab()},ctx.id);
 assert.deepEqual(await value(ctx),got);await p.locator('[data-ps-action="undo"]').click();got=await value(ctx);assert.equal(got.focus,before.focus);assert.equal(got.hp,before.hp);assert.equal(got.used,0);assert.deepEqual(got.turn,before.turn);
 // Short rest does not recharge consumed Uncanny; Long Rest does.
 await initiative();assert.equal((await value(ctx)).used,1);await p.locator('[data-ps-action="rest-short"]').click();await p.locator('#psRestDialog [data-rest-submit]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await value(ctx)).used,1);
 await p.locator('[data-ps-action="rest-long"]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await value(ctx)).used,0);
 // Mystic optional reverse uses the same successful initiative event and one persistent transaction.
 ctx=await setup('神秘武者');before=await value(ctx);assert.equal(before.slot,1);picked="1";await initiative();got=await value(ctx);assert.equal(got.used,1);assert.equal(got.focus,3);assert.equal(got.slot,0);assert.deepEqual(got.turn,before.turn);await p.locator('[data-ps-action="undo"]').click();got=await value(ctx);assert.equal(got.used,0);assert.equal(got.focus,before.focus);assert.equal(got.slot,before.slot);assert.equal(got.hp,before.hp);
 // Full HP + Focus still permits the optional Mystic slot conversion.
 await p.evaluate(x=>{S.play.hp=x.max;S.play.res.ki=0;S.slotsUsed[x.slot]=1;if(!saveCurrent(true))throw Error('full fixture');renderPlayStatusTab()},ctx);
 before=await value(ctx);reject=true;await initiative();assert.deepEqual(await value(ctx),before);
 picked="1";await initiative();got=await value(ctx);assert.equal(got.hp,ctx.max);assert.equal(got.focus,3);assert.equal(got.slot,0);assert.equal(got.used,1);assert.match(await p.locator('#sharedDicePanel .sd-result').first().innerText(),/1d8\+7/);
 const fullDialogs=dialogs;await initiative();assert.equal(dialogs,fullDialogs);assert.deepEqual(await value(ctx),got);
 await p.locator('[data-ps-action="undo"]').click();got=await value(ctx);assert.equal(got.hp,ctx.max);assert.equal(got.focus,0);assert.equal(got.slot,1);assert.equal(got.used,0);
 // Receipt mode gate and no healing on noninitiative dice.
 let priorDialogs=dialogs;await p.locator('[data-sd-label="體質豁免"]').first().evaluate(el=>el.click());assert.equal(dialogs,priorDialogs);assert.deepEqual(await value(ctx),got);
 await p.evaluate(()=>{S.dlcId='wow-2026';S.sub=0;renderPlayStatusTab()});priorDialogs=dialogs;await initiative();assert.equal(dialogs,priorDialogs);assert.equal((await value(ctx)).used,0);
 assert.deepEqual(errors,[]);console.log('PASS',width,'actual initiative cancel/use/heal die/cooldown/reload/Undo/SR-LR/Mystic one paid slot/WoW guard');await p.close();
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exit(1)});
