"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url=process.env.QA_URL||`http://127.0.0.1:${server.address().port}/index.html?view=creator`,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox']}:{})});
 try{for(const width of [390,1440]){
  const p=await b.newPage({viewport:{width,height:900}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof mysticFocusCommit2024==='function'&&typeof renderPlayStatusTab==='function');
  const ctx=await p.evaluate(()=>{
   for(const id of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(id)?.classList.remove('open');
   resetAll();S.ruleset='2024';syncRulesetUI();
   S.cls=CLASSES.find(c=>c.n==='武僧');S.level=7;S.classLevels={'武僧':7};S.classConfirmed=true;
   S.sub=PROG_2024['武僧'].subs.findIndex(x=>x.n==='神秘武者');S.subConfirmed=true;
   S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.base={str:10,dex:16,con:14,int:10,wis:16,cha:10};S.name='Mystic QA';
   const first=playStatusSlots().find(s=>s.level===1),second=playStatusSlots().find(s=>s.level===2);
   if(!first||!second)throw Error('Lv7 Mystic slot fixture missing');
   S.slotsUsed[first.key]=0;S.slotsUsed[second.key]=0;S.play.res.ki=4;
   S.play.turn={action:true,bonus:true,reaction:true,move:15};
   if(!saveCurrent(true))throw Error('fixture save');
   go(11);renderPlayStatusTab();
   return {id:S.id,first:first.key,second:second.key,firstMax:first.max,secondMax:second.max};
  });
  const resource=p.locator('[data-ps-resource="ki"]'),select=resource.locator('[data-au-mystic-slot]'),confirm=resource.locator('[data-au-mystic-confirm]'),button=resource.locator('[data-ps-action="au-mystic-focus"]');
  const value=()=>p.evaluate(x=>({used:S.play.res.ki??0,max:S.play.resMax?.ki??classResources().find(r=>r.k==='ki').max,first:S.slotsUsed[x.first]??0,second:S.slotsUsed[x.second]??0,turn:JSON.parse(JSON.stringify(S.play.turn||{})),undo:S.play.undo?.label||''}),ctx);
  const before=await value();
  assert.equal(await button.count(),1);assert(await button.isVisible());assert(await button.isEnabled());
  assert(await resource.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'Mystic resource horizontal overflow');
  assert.equal(await select.locator('option[value='+JSON.stringify(ctx.second)+']').count(),1);
  await select.selectOption(ctx.second);await button.click();assert.deepEqual(await value(),before,'unchecked confirmation must not debit anything');
  await select.selectOption(ctx.second);await confirm.check();await button.click();
  let got=await value();assert.equal(got.used,2);assert.equal(got.second,1);assert.equal(got.first,0);assert.deepEqual(got.turn,before.turn);assert.match(got.undo,/神秘專注/);
  // Reopen from persisted localStorage, not just rerender. Browser reload and native loadChar must preserve the transaction and Undo.
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof loadChar==='function'&&typeof mysticFocusCommit2024==='function');
  await p.evaluate(id=>{for(const el of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(el)?.classList.remove('open');loadChar(id);if(S.id!==id)throw Error('native reload wrong character');go(11);renderPlayStatusTab()},ctx.id);
  assert.deepEqual(await value(),got,'saved transaction/turn not retained after actual reload');
  await p.locator('[data-ps-action="undo"]').click();got=await value();
  assert.equal(got.used,before.used);assert.equal(got.first,before.first);assert.equal(got.second,before.second);assert.deepEqual(got.turn,before.turn);
  // Effective native displayed cap and last slot omission; clamp recovery to actual spent Focus.
  await p.evaluate(x=>{S.play.resMax.ki=8;S.play.res.ki=8;S.slotsUsed[x.first]=0;S.slotsUsed[x.second]=0;if(!saveCurrent(true))throw Error('cap fixture');renderPlayStatusTab()},ctx);
  assert.equal((await value()).max,8);assert.match(await resource.locator('.ps-counter-info').textContent(),/8\s*\/\s*8/);
  await select.selectOption(ctx.first);await confirm.check();await button.click();got=await value();assert.equal(got.used,7);assert.equal(got.max,8);assert.equal(got.first,1);assert.deepEqual(got.turn,before.turn);
  await p.evaluate(x=>{S.play.res.ki=1;S.slotsUsed[x.first]=x.firstMax;S.slotsUsed[x.second]=x.secondMax-1;if(!saveCurrent(true))throw Error('clamp fixture');renderPlayStatusTab()},ctx);
  assert.equal(await select.locator('option[value='+JSON.stringify(ctx.first)+']').count(),0);
  assert.match(await select.locator('option[value='+JSON.stringify(ctx.second)+']').textContent(),/恢復\s*1\s*點/);
  await select.selectOption(ctx.second);await confirm.check();await button.click();got=await value();assert.equal(got.used,0);assert.equal(got.second,ctx.secondMax);assert.equal(got.first,ctx.firstMax);assert.deepEqual(got.turn,before.turn);assert(await button.isDisabled());
  // Render an ordinary 2014 Monk and an official-mode Monk with the WoW DLC guard; feature must never appear.
  await p.evaluate(()=>{
   resetAll();S.ruleset='2014';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='武僧');S.level=7;S.classLevels={'武僧':7};S.classConfirmed=true;S.sub=0;S.subConfirmed=true;S.sp=SPECIES_2014[0];S.bg=BACKGROUNDS_2014[0];S.base={str:10,dex:16,con:14,int:10,wis:16,cha:10};S.play.res.ki=4;
   go(11);renderPlayStatusTab();if(mysticFocusState2024()!==null)throw Error('2014 candidate leak');
  });
  assert.equal(await p.locator('[data-ps-action="au-mystic-focus"]').count(),0,'2014 UI leak');
  await p.evaluate(()=>{
   resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='武僧');S.level=7;S.classLevels={'武僧':7};S.classConfirmed=true;S.sub=0;S.subConfirmed=true;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.base={str:10,dex:16,con:14,int:10,wis:16,cha:10};S.play.res.ki=4;S.dlcId='wow-2026';
   go(11);renderPlayStatusTab();if(mysticFocusState2024()!==null)throw Error('WoW DLC candidate leak');
  });
  assert.equal(await p.locator('[data-ps-action="au-mystic-focus"]').count(),0,'WoW DLC UI leak');
  assert.deepEqual(errors,[]);console.log('PASS',width,'Mystic native render/cancel/debit/save+reload/Undo/turn/clamp/cap/last slot/legacy/DLC guard');await p.close();
 }}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
