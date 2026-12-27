"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=process.env.QA_URL||`http://127.0.0.1:${server.address().port}/index.html?view=creator`,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox']}:{})});
try{for(const width of [390,1440]){const p=await b.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof renderPlayStatusTab==='function'&&!!window.CreatorDiceUI);
await p.evaluate(()=>{
 for(const id of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(id)?.classList.remove('open');
 resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='法師');S.level=5;S.classLevels={'法師':5};S.classConfirmed=true;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.base={str:10,dex:14,con:14,int:18,wis:12,cha:10};
 const n=e=>SPELLS.find(s=>s.eng===e).n;S.cantrips=new Set([n('Mage Hand')]);S.spellbook=new Set(['Misty Step','Shield','Magic Missile','Alarm','Chromatic Orb','Gentle Repose'].map(n));S.prepared=new Set(S.spellbook);document.getElementById('fName').value='施法驗收';
 if(!saveCurrent(true))throw Error('fixture');go(11);
});
const state=()=>p.evaluate(()=>({turn:{action:!!S.play.turn.action,bonus:!!S.play.turn.bonus,reaction:!!S.play.turn.reaction,ownSlot:!!S.play.turn.spellSlotCast2024},slots:{...S.slotsUsed},gear:JSON.stringify(S.gear)}));
const card=id=>p.locator('[data-ps-action-spell="2024:'+id+'"]');
const open=async id=>{const c=card(id);if(!await c.evaluate(e=>e.open))await c.locator(':scope > summary').click();return c};
const use=async(id,source,where)=>{const c=await open(id);await c.locator('[data-ps-cast-source]').selectOption(source);if(where)await c.locator('[data-ps-cast-turn]').selectOption(where);await c.locator('[data-ps-cast-confirm]').check();await c.locator('[data-ps-cast-record]').click()};
assert.equal(await card('mage-hand').locator('[data-ps-cast-record]').count(),1,'normal cantrip has native cast control');
assert.equal(await card('alarm').locator('[data-ps-cast-record]').count(),0,'long casting cannot be completed with one combat button');
const initial=await state();await use('mage-hand','cantrip');let a=await state();assert.equal(a.turn.action,true);assert.equal(a.turn.bonus,false);assert.deepEqual(a.slots,initial.slots);
await use('misty-step','slot:l2');let m=await state();assert.equal(m.turn.bonus,true);assert.equal(m.slots.l2,1);assert.equal(m.turn.ownSlot,true);
const shield=await open('shield');await shield.locator('[data-ps-cast-source]').selectOption('slot:l1');await shield.locator('[data-ps-cast-turn]').selectOption('own');await shield.locator('[data-ps-cast-confirm]').check();await shield.locator('[data-ps-cast-record]').click();assert.deepEqual(await state(),m,'own-turn second slot rejected');
await use('shield','slot:l1','other');let r=await state();assert.equal(r.turn.reaction,true);assert.equal(r.slots.l1,1);assert.equal(r.turn.action,true);assert.equal(r.turn.bonus,true);
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),m,'undo restores slot and reaction together');
await p.locator('[data-ps-action="turn-reset"]').click();const fresh=await state();assert.equal(fresh.turn.ownSlot,false);
await use('chromatic-orb','slot:l1');assert.deepEqual(await state(),fresh,'missing priced material may not consume action or slot');
await p.evaluate(()=>{window.__saveOrig=saveCurrent;window.saveCurrent=()=>false});await use('magic-missile','slot:l1');assert.deepEqual(await state(),fresh,'failed storage must rollback action and slot');await p.evaluate(()=>{window.saveCurrent=window.__saveOrig});
await use('magic-missile','slot:l1');const good=await state();assert.equal(good.turn.action,true);assert.equal(good.slots.l1,1);
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem(SK.char(S.id))).play.turn.action),true,'record persisted');
assert.equal(await p.evaluate(()=>arcanaRecoveryRecordedSlot2024("l1",hpTotal(),PlayStatusUndo5R)),true,"original subclass/feat consumer must accept the new exact slot receipt");
assert.equal(await p.evaluate(()=>S.play.undo.castReceipt2024?.spellId),"magic-missile","receipt identifies the actual spell for feature eligibility");

// A material-consuming spell must update coin inventory, action and slot
// atomically, including failed storage and persisted undo after load.
await p.locator('[data-ps-action="turn-reset"]').click();
await p.evaluate(()=>{S.gear.gold={pp:0,gp:0,sp:0,cp:10};if(!saveCurrent(true))throw Error("coins fixture");renderPlayStatusTab()});
const coinsBefore=await state();
await p.evaluate(()=>{window.__saveOrig=saveCurrent;window.saveCurrent=()=>false});
await use("gentle-repose","slot:l2");assert.deepEqual(await state(),coinsBefore,"failed material commit restores inventory and resource together");
await p.evaluate(()=>{window.saveCurrent=window.__saveOrig});
await use("gentle-repose","slot:l2");const coinsAfter=await state();
assert.equal(JSON.parse(coinsAfter.gear).gold.cp,8);assert.equal(coinsAfter.turn.action,true);assert.equal(coinsAfter.slots.l2,2);
await p.evaluate(()=>{loadChar(S.id);go(11)});assert.deepEqual(await state(),coinsAfter,"actual character reload restores cast state");
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),coinsBefore,"undo restores copper and action/slot");
// An actual high elf fighter can cast its species spell without a slot.
await p.evaluate(()=>{
 resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="戰士");S.level=5;S.classLevels={"戰士":5};S.classConfirmed=true;
 S.sp=SPECIES_2024.find(s=>s.n==="精靈");S.spChoices.eLine="高等精靈";S.spChoices.eCast="cha";S.bg=BACKGROUNDS_2024[0];S.base={str:14,dex:14,con:14,int:10,wis:12,cha:12};
 document.getElementById('fName').value="物種施法驗收";if(!saveCurrent(true))throw Error("species fixture");go(11);
});
const key=await p.evaluate(()=>playStatusSpeciesSpellGrants().find(x=>x.name==="迷蹤步").k);
const freeBefore=await state();await use("misty-step","free:"+key);const freeAfter=await state();
assert.equal(freeAfter.turn.bonus,true);assert.deepEqual(freeAfter.slots,freeBefore.slots);assert.equal(await p.evaluate(k=>S.play.res[k],key),1);
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),freeBefore);assert.equal(await p.evaluate(k=>S.play.res[k]||0,key),0);
// Magic Initiate is always prepared (even without a class-list entry), and
// free and ordinary slot routes must be different choices for the same card.
await p.evaluate(()=>{
 resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="法師");S.level=5;S.classLevels={"法師":5};S.classConfirmed=true;S.sp=SPECIES_2024[0];
 S.bg=BACKGROUNDS_2024.find(x=>x.n==="侍僧");S.bgConfirmed=true;
 S.base={str:10,dex:14,con:14,int:18,wis:14,cha:10};const n=e=>SPELLS.find(s=>s.eng===e).n;
 S.featSpells={ogbg:{ab:"感知",c1:n("Guidance"),c2:n("Light"),s1:n("Healing Word")}};S.cantrips=new Set([n("Mage Hand")]);S.prepared=new Set();S.spellbook=new Set();
 document.getElementById('fName').value="起源專長施法驗收";if(!saveCurrent(true))throw Error("feat fixture");go(11);
});
const featKey=await p.evaluate(()=>playStatusFeatResources().find(r=>r.k.includes("magic-initiate")).k);
const feat=await open("healing-word");
assert.equal(await feat.locator('[data-ps-cast-source] option[value="slot:l1"]').count(),1,"Magic Initiate must permit legal slot casting");
assert.equal(await feat.locator('[data-ps-cast-source] option[value="free:'+featKey+'"]').count(),1,"Magic Initiate must permit its own free use");
const featBefore=await state();await use("healing-word","free:"+featKey);assert.equal((await state()).turn.bonus,true);assert.deepEqual((await state()).slots,featBefore.slots);
assert.equal(await p.evaluate(k=>S.play.res[k],featKey),1);
assert.deepEqual(errors,[]);console.log('PASS native cast routing '+width);await p.close();
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
