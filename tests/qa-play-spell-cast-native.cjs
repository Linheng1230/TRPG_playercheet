"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=process.env.QA_URL||`http://127.0.0.1:${server.address().port}/index.html?view=creator`,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox']}:{})});
try{for(const width of [390,1440]){const p=await b.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof renderPlayStatusTab==='function'&&!!window.CreatorDiceUI);
await p.evaluate(()=>{
 for(const id of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(id)?.classList.remove('open');
 resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n==='法師');S.level=5;S.classLevels={'法師':5};S.classConfirmed=true;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.base={str:10,dex:14,con:14,int:18,wis:12,cha:10};
 const n=e=>SPELLS.find(s=>s.eng===e).n;S.cantrips=new Set([n('Mage Hand'),n('Booming Blade'),n('Green-Flame Blade')]);S.spellbook=new Set(['Misty Step','Shield','Magic Missile','Alarm','Chromatic Orb','Gentle Repose'].map(n));S.prepared=new Set(S.spellbook);document.getElementById('fName').value='施法驗收';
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
// Actual SCAG weapon cantrips: no pouch substitution or coin payment.
for(const id of ["booming-blade","green-flame-blade"]){
 // Previous cast undo already returned to a fresh turn; no reset is available.
 assert.deepEqual((await state()).turn,{action:false,bonus:false,reaction:false,ownSlot:false});
 assert.equal(await p.locator('[data-ps-action="turn-reset"]').isEnabled(),false,"a fresh turn cannot be reset again");
 await p.evaluate(()=>{S.gear.items="材料包";if(!saveCurrent(true))throw Error("SCAG fixture");renderPlayStatusTab()});
 const baseline=await state(),c=await open(id);
 assert.match(await c.innerText(),/近戰武器.*1 銀幣.*不可用法器或材料包替代/);
 assert.equal(await c.evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"action");
 await c.locator('[data-ps-cast-source]').selectOption("cantrip");
 await c.locator('[data-ps-cast-record]').click();
 assert.deepEqual(await state(),baseline,"without explicit actual weapon confirmation do not consume action");
 // DM confirms the required actual weapon; tracking is manual, not auto-inferred.
 await use(id,"cantrip");const after=await state();
 assert.equal(after.turn.action,true);assert.deepEqual(after.slots,baseline.slots);
 assert.deepEqual(JSON.parse(after.gear).gold,JSON.parse(baseline.gear).gold);
 assert.equal(JSON.parse(after.gear).materialLog.at(-1).deducted,null);
 await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),baseline);
}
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
// Class/subclass free spells use the existing shared resource, not a new counter.
const setupSource=async(cls,sub,level)=>p.evaluate(({cls,sub,level})=>{
 resetAll();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n===cls);S.level=level;S.classLevels={[cls]:level};S.classConfirmed=true;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];
 S.base={str:12,dex:14,con:14,int:10,wis:16,cha:12};S.sub=sub?PROG_2024[cls].subs.findIndex(x=>x.n===sub):null;S.subConfirmed=!!sub;
 S.prepared=new Set();S.cantrips=new Set();document.getElementById("fName").value="來源施法驗收";if(!saveCurrent(true))throw Error("source fixture");go(11);
},{cls,sub,level});
await setupSource("遊俠","空洞守衛",5);
const mark=await open("hunters-mark");
assert.equal(await mark.locator('[data-ps-cast-source] option[value="free:hm"]').count(),1,"Hunter's Mark uses the same Favored Enemy resource");
const markBefore=await state();await use("hunters-mark","free:hm");assert.equal((await state()).turn.bonus,true);assert.deepEqual((await state()).slots,markBefore.slots);
assert.equal(await p.evaluate(()=>S.play.res.hm),1);
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),markBefore);assert.equal(await p.evaluate(()=>S.play.res.hm||0),0);
await setupSource("德魯伊","星辰結社",5);
const stars=await open("guiding-bolt");
assert.equal(await stars.locator('[data-ps-cast-source] option[value="free:stars-guiding-bolt"]').count(),1,"Star Map free spell reuses existing star map pool");
const starsBefore=await state();await use("guiding-bolt","free:stars-guiding-bolt");assert.equal((await state()).turn.action,true);assert.deepEqual((await state()).slots,starsBefore.slots);
assert.equal(await p.evaluate(()=>S.play.res["stars-guiding-bolt"]),1);
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),starsBefore);
await setupSource("戰士","旗手",5);
const languages=card("comprehend-languages");
assert.equal(await languages.evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"other","Knightly Envoy source-only ritual cannot be a main action cast");
assert.equal(await languages.locator("[data-ps-cast-record]").count(),0);
// Existing high-level class free-use pools must appear as spell cast sources.
await setupSource("邪術師","邪魔宗主",20);
await p.evaluate(()=>{const st=classChoiceStore2024("邪術師");st.arcanum6=SPELLS.find(s=>s.eng==="Circle of Death").n;st.arcanum7=SPELLS.find(s=>s.eng==="Finger of Death").n;st.arcanum8=SPELLS.find(s=>s.eng==="Power Word Stun").n;st.arcanum9=SPELLS.find(s=>s.eng==="Power Word Kill").n;renderPlayStatusTab();});
const arcanumKey=await p.evaluate(()=>frKey("邪術師","","mystic-arcanum-6"));
const arcanum=await open("circle-of-death");
assert.equal(await arcanum.locator('[data-ps-cast-source] option[value="free:'+arcanumKey+'"]').count(),1,"Mystic Arcanum must use existing sixth-level resource");
assert.equal(await arcanum.locator('[data-ps-cast-source] option[value^="slot:"]').count(),0,"Mystic Arcanum cannot use fifth-level Pact slots");
const seventhKey=await p.evaluate(()=>frKey("邪術師","","mystic-arcanum-7"));
const seventhBefore=await state();await use("finger-of-death","free:"+seventhKey);
assert.equal((await state()).turn.action,true);assert.deepEqual((await state()).slots,seventhBefore.slots);
assert.equal(await p.evaluate(k=>S.play.res[k],seventhKey),1);
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),seventhBefore);
await use("finger-of-death","free:"+seventhKey);
await p.locator('[data-ps-action="rest-short"]').click();await p.locator('#psRestDialog [data-rest-submit]').click();
assert.equal(await p.evaluate(k=>S.play.res[k],seventhKey),1,"Mystic Arcanum does not recover on short rest");
await p.locator('#psRestDialog [data-rest-close]').click();
await p.locator('[data-ps-action="rest-long"]').click();
assert.equal(await p.evaluate(k=>S.play.res[k]||0,seventhKey),0,"Mystic Arcanum recovers on long rest");
await p.locator('#psRestDialog [data-rest-close]').click();

await setupSource("法師",null,20);
await p.evaluate(()=>{const st=classChoiceStore2024("法師"),n=e=>SPELLS.find(s=>s.eng===e).n;S.spellbook=new Set(["Magic Missile","Scorching Ray","Fireball","Lightning Bolt"].map(n));st.spellMastery1=n("Magic Missile");st.spellMastery2=n("Scorching Ray");st.signatureSpells=[n("Fireball"),n("Lightning Bolt")];renderPlayStatusTab();});
const signatureKey=await p.evaluate(()=>frKey("法師","","signature-spell-1"));
const signature=await open("fireball");
assert.equal(await signature.locator('[data-ps-cast-source] option[value="free:'+signatureKey+'"]').count(),1,"Signature Spell shares its existing short-rest resource");
assert.equal(await signature.locator('[data-ps-cast-source] option[value="slot:l3"]').count(),1,"Signature Spell also supports legal slots");
const mastery=await open("magic-missile");
assert.equal(await mastery.locator('[data-ps-cast-source] option[value="free:spell-mastery-1"]').count(),1);
const masteryBefore=await state();await use("magic-missile","free:spell-mastery-1");assert.deepEqual((await state()).slots,masteryBefore.slots);
assert.equal(await p.evaluate(()=>S.play.res["spell-mastery-1"]),undefined,"At-will spells must not create a use counter");
await p.locator('[data-ps-action="turn-reset"]').click();
await use("magic-missile","free:spell-mastery-1");
await p.locator('[data-ps-action="turn-reset"]').click();
await p.evaluate(()=>{S.gear.purchases={...(S.gear.purchases||{}),"g:材料包":1};if(!saveCurrent(true))throw Error("pouch fixture");renderPlayStatusTab()});
await use("fireball","free:"+signatureKey);assert.equal(await p.evaluate(k=>S.play.res[k],signatureKey),1);
await p.locator('[data-ps-action="rest-short"]').click();await p.locator('#psRestDialog [data-rest-submit]').click();
assert.equal(await p.evaluate(k=>S.play.res[k]||0,signatureKey),0,"Signature Spell recovers on short rest");
await p.locator('#psRestDialog [data-rest-close]').click();

await setupSource("聖武士",null,5);
const smite=await open("divine-smite"),smiteKey=await p.evaluate(()=>frKey("聖武士","","smite-free"));
assert.equal(await smite.locator('[data-ps-cast-source] option[value="free:'+smiteKey+'"]').count(),1,"Divine Smite's free cast links original class counter");
const smiteBefore=await state();await use("divine-smite","free:"+smiteKey);
assert.equal((await state()).turn.bonus,true);assert.deepEqual((await state()).slots,smiteBefore.slots);
assert.equal(await p.evaluate(k=>S.play.res[k],smiteKey),1);
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),smiteBefore);
const steedKey=await p.evaluate(()=>frKey("聖武士","","steed-free")),steed=await open("find-steed");
assert.equal(await steed.locator('[data-ps-cast-source] option[value="free:'+steedKey+'"]').count(),1,"Find Steed's free cast links original class counter");

await setupSource("邪術師",null,5);
await p.evaluate(()=>{S.invocations=new Set(["鎖鏈之契"]);renderPlayStatusTab()});
const chainAlt=card("find-familiar:chain");
assert.equal(await chainAlt.count(),1,"Pact of the Chain needs its own Magic action route, not ordinary one-hour cast");
assert.equal(await chainAlt.evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"action");
assert.match(await chainAlt.locator("summary").innerText(),/魔法動作（鎖鏈之契）/);
const chainBefore=await state();await use("find-familiar:chain","free:pact-chain-familiar");
assert.deepEqual(await state(),chainBefore,"Pact Chain cannot waive priced consumed incense");
await p.evaluate(()=>{SpellMaterial5R.addMaterial(S.gear,"mat:薰香",1000);if(!saveCurrent(true))throw Error("incense fixture");renderPlayStatusTab()});
const chainWithMaterial=await state();await use("find-familiar:chain","free:pact-chain-familiar");
assert.equal((await state()).turn.action,true);assert.deepEqual((await state()).slots,chainWithMaterial.slots);
assert.equal(await p.evaluate(()=>S.play.res["pact-chain-familiar"]),undefined);
assert.notEqual((await state()).gear,chainWithMaterial.gear);
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),chainWithMaterial);
await p.evaluate(()=>{S.invocations.clear();renderPlayStatusTab()});
assert.equal(await chainAlt.count(),0,"Removing the invocation removes only the alternate route");

await setupSource("術士",null,5);
await p.evaluate(()=>{S.metamagic=new Set(["加速法術","強效法術"]);const n=e=>SPELLS.find(s=>s.eng===e).n;S.cantrips=new Set([n("Fire Bolt")]);S.prepared=new Set([n("Magic Missile"),n("Shield"),n("Misty Step")]);renderPlayStatusTab()});
const quickened=card("magic-missile:quickened");
assert.equal(await quickened.count(),1,"Selected Quickened Spell must have a separate bonus-action route");
assert.equal(await quickened.evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"bonus");
const qBefore=await state();await use("magic-missile:quickened","slot:l1");let qAfter=await state();
assert.equal(qAfter.turn.bonus,true);assert.equal(qAfter.turn.action,false);assert.equal(qAfter.slots.l1,1);
assert.equal(await p.evaluate(()=>S.play.res.sp),2);assert.equal(await p.evaluate(()=>S.play.turn.quickenedSpell2024),true);
await p.evaluate(()=>{loadChar(S.id);go(11)});
assert.equal(await p.evaluate(()=>S.play.turn.quickenedSpell2024),true,"Quickened restriction survives actual reload");
assert.equal(await p.evaluate(()=>S.play.res.sp),2);

assert.equal(await card("magic-missile").locator("[data-ps-cast-record]").isDisabled(),true);
assert.equal(await card("fire-bolt").locator("[data-ps-cast-record]").isDisabled(),false);
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),qBefore);assert.equal(await p.evaluate(()=>S.play.res.sp||0),0);
await use("magic-missile","slot:l1");
assert.equal(await card("fire-bolt:quickened").locator("[data-ps-cast-record]").isDisabled(),true,"normal leveled spell blocks later quickened cantrip");
await p.locator('[data-ps-action="turn-reset"]').click();
await use("fire-bolt:quickened","cantrip");assert.equal(await p.evaluate(()=>S.play.turn.quickenedSpell2024),true);
const ownShield=await open("shield");await ownShield.locator('[data-ps-cast-source]').selectOption("slot:l1");await ownShield.locator('[data-ps-cast-turn]').selectOption("own");await ownShield.locator('[data-ps-cast-confirm]').check();
const ownBlocked=await state();await ownShield.locator('[data-ps-cast-record]').click();assert.deepEqual(await state(),ownBlocked,"quickened cantrip blocks own-turn leveled reaction");
await use("shield","slot:l1","other");assert.equal((await state()).turn.reaction,true,"the subsequent other-creature turn can use a leveled reaction");
await p.locator('[data-ps-action="turn-reset"]').click();


await p.evaluate(()=>{S.sp=SPECIES_2024.find(s=>s.n==="精靈");S.spChoices.eLine="高等精靈";S.spChoices.eCast="cha";S.spConfirmed=true;renderPlayStatusTab()});
const freeDetect=await p.evaluate(()=>playStatusSpeciesSpellGrants().find(x=>x.name===SPELLS.find(y=>y.eng==="Detect Magic").n).k);
await use("detect-magic","free:"+freeDetect);
assert.equal((await state()).turn.action,true);assert.equal((await state()).turn.bonus,false);assert.equal((await state()).turn.ownSlot,false);
assert.equal(await card("fire-bolt:quickened").locator("[data-ps-cast-record]").isDisabled(),true,"Free main-action leveled spell blocks quickening even with bonus and slot still available");
await p.locator('[data-ps-action="turn-reset"]').click();
const freeMisty=await p.evaluate(()=>playStatusSpeciesSpellGrants().find(x=>x.name===SPELLS.find(y=>y.eng==="Misty Step").n).k);
await use("misty-step","free:"+freeMisty);
assert.equal(await p.evaluate(()=>S.play.turn.leveledSpellCast2024),true,"Slot-free species spells still count as leveled spells");
await p.locator('[data-ps-action="turn-reset"]').click();
await p.evaluate(()=>{S.play.res.sp=5;renderPlayStatusTab()});
assert.equal(await card("fire-bolt:quickened").locator("[data-ps-cast-record]").isDisabled(),true,"Insufficient sorcery points prevent accelerated cast");
await setupSource("術士",null,20);
await p.evaluate(()=>{S.metamagic=new Set(["加速法術","強效法術"]);const n=e=>SPELLS.find(s=>s.eng===e).n;S.cantrips=new Set([n("Fire Bolt")]);S.prepared=new Set([n("Magic Missile")]);S.play.res.sp=20;renderPlayStatusTab()});
const cap=await open("fire-bolt:quickened"),capBefore=await state();
await cap.locator('[data-ps-cast-source]').selectOption("cantrip");await cap.locator('[data-ps-cast-confirm]').check();await cap.locator('[data-ps-cast-record]').click();assert.deepEqual(await state(),capBefore,"Level 20 free metamagic requires active innate sorcery and first-use confirmation");
await cap.locator('[data-ps-quickened-free]').check();await cap.locator('[data-ps-cast-record]').click();
assert.equal((await state()).turn.bonus,true);assert.equal(await p.evaluate(()=>S.play.res.sp),20);assert.equal(await p.evaluate(()=>S.play.turn.quickenedSpell2024),true);
await setupSource("邪術師",null,5);
await p.evaluate(()=>{S.invocations=new Set(["暗影護甲","邪魔活力","陰影同遊","異界跳躍","深海饋贈"]);renderPlayStatusTab()});
const armor=await open("mage-armor");
assert.equal(await armor.locator('[data-ps-cast-source] option[value="free:invocation-armor-of-shadows"]').count(),1,"Armor of Shadows needs actual at-will source");
assert.equal(await armor.locator('[data-ps-cast-source] option[value^="slot:"]').count(),0,"Invocation alone does not grant normal slot casting");
await p.evaluate(()=>{S.gear.purchases={...(S.gear.purchases||{}),"g:材料包":1};if(!saveCurrent(true))throw Error("invocation material fixture");renderPlayStatusTab()});
const armorBefore=await state();await use("mage-armor","free:invocation-armor-of-shadows");
assert.equal((await state()).turn.action,true);assert.deepEqual((await state()).slots,armorBefore.slots);assert.equal(await p.evaluate(()=>S.play.res["invocation-armor-of-shadows"]),undefined);
await p.locator('[data-ps-action="turn-reset"]').click();
await use("false-life","free:invocation-fiendish-vigor");assert.equal(await p.evaluate(()=>S.play.thp),12,"Fiendish Vigor uses max temporary HP, not a random roll");
await p.locator('[data-ps-action="undo"]').click();assert.equal(await p.evaluate(()=>S.play.thp),0);
await use("water-breathing","free:invocation-gift-of-depths");assert.equal(await p.evaluate(()=>S.play.res["invocation-gift-of-depths"]),1);assert.equal((await state()).turn.action,true);
await p.locator('[data-ps-action="rest-short"]').click();await p.locator('#psRestDialog [data-rest-submit]').click();assert.equal(await p.evaluate(()=>S.play.res["invocation-gift-of-depths"]),1);await p.locator('#psRestDialog [data-rest-close]').click();
await p.locator('[data-ps-action="rest-long"]').click();assert.equal(await p.evaluate(()=>S.play.res["invocation-gift-of-depths"]||0),0);await p.locator('#psRestDialog [data-rest-close]').click();
const shadow=await open("invisibility");assert.match(await shadow.locator('[data-ps-cast-source] option[value="free:invocation-one-with-shadows"]').innerText(),/昏暗光線或黑暗/);
const jump=card("jump");assert.equal(await jump.evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"bonus");
await setupSource("邪術師",null,1);
await p.evaluate(()=>{S.invocations=new Set(["邪魔活力"]);renderPlayStatusTab()});
assert.equal(await p.evaluate(()=>validInvocationsSet2024().has("邪魔活力")),false,"2024 Fiendish Vigor is level two, not one");
assert.equal(await card("false-life").count(),0);

await setupSource("邪術師","至高妖精宗主",6);
const feyMistyKey=await p.evaluate(()=>frKey("邪術師","至高妖精宗主","steps-of-the-fey"));
const feyMisty=await open("misty-step");
assert.equal(await feyMisty.locator('[data-ps-cast-source] option[value="free:'+feyMistyKey+'"]').count(),1,"Archfey free Misty Step must reuse the existing subclass resource");
const escapeMisty=card("misty-step:misty-escape");
assert.equal(await escapeMisty.count(),1,"Level 6 Archfey must also have a reaction casting route");
assert.equal(await escapeMisty.evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"reaction");
const escapeBefore=await state();await use("misty-step:misty-escape","free:"+feyMistyKey,"other");
assert.equal((await state()).turn.reaction,true);assert.equal((await state()).turn.bonus,false);assert.deepEqual((await state()).slots,escapeBefore.slots);
assert.equal(await p.evaluate(k=>S.play.res[k],feyMistyKey),1);
assert.equal(await feyMisty.locator('[data-ps-cast-source] option[value="free:'+feyMistyKey+'"]').count(),0,"Both Misty Step routes share the same pool");
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),escapeBefore);
await setupSource("遊俠","精類浪遊者",15);
const summonFeyKey=await p.evaluate(()=>frKey("遊俠","精類浪遊者","fey-reinforcements"));
const mistyWandererKey=await p.evaluate(()=>frKey("遊俠","精類浪遊者","misty-wanderer"));
const feySummon=await open("summon-fey");
assert.equal(await feySummon.locator('[data-ps-cast-source] option[value="free:'+summonFeyKey+'"]').count(),1);
const feySummonBefore=await state();await use("summon-fey","free:"+summonFeyKey);
assert.equal((await state()).turn.action,true);assert.deepEqual((await state()).gear,feySummonBefore.gear,"Fey Reinforcements waives priced component");assert.deepEqual((await state()).slots,feySummonBefore.slots);
await p.locator('[data-ps-action="turn-reset"]').click();await use("summon-fey","slot:l3");
assert.equal((await state()).slots.l3,1);assert.deepEqual((await state()).gear,feySummonBefore.gear,"Slot-cast via Fey Reinforcements retains material waiver");
const wander=await open("misty-step");assert.equal(await wander.locator('[data-ps-cast-source] option[value="free:'+mistyWandererKey+'"]').count(),1);
await setupSource("法師","幻術師",6);
for(const [id,suffix] of [["summon-beast","beast"],["summon-fey","fey"]]){
 const key=await p.evaluate(x=>frKey("法師","幻術師","illusory-creature-"+x),suffix),c=await open(id);
 assert.equal(await c.locator('[data-ps-cast-source] option[value="free:'+key+'"]').count(),1,"Each illusion summon has its own existing daily pool");
 assert.match(await c.locator('[data-ps-cast-source] option[value="free:'+key+'"]').innerText(),/半數HP/);
}
await setupSource("術士","龍族血脈",18);
const dragonKey=await p.evaluate(()=>frKey("術士","龍族血脈","dragon-companion-free")),dragonBefore=await state();
await use("summon-dragon","free:"+dragonKey);assert.equal((await state()).turn.action,true);assert.deepEqual((await state()).gear,dragonBefore.gear);assert.deepEqual((await state()).slots,dragonBefore.slots);

// Species action cards record the same original resource and real turn flag.
const setSpecies=async(name,choice={})=>p.evaluate(({name,choice})=>{S.sp=SPECIES_2024.find(x=>x.n===name);S.spChoices=choice;S.spConfirmed=true;S.play.thp=0;S.play.res={};S.play.resMax={};S.play.turn={action:false,bonus:false,reaction:false};S.play.undo=null;if(!saveCurrent(true))throw Error("species feature fixture");renderPlayStatusTab()},{name,choice});
await setupSource("戰士",null,5);await setSpecies("獸人");
const trait=(name)=>p.locator('[data-ps-species-action="'+name+'"]');
assert.equal(await trait("腎上腺衝刺").evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"bonus");
assert.equal(await trait("不屈堅韌").evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"other");
const runTrait=async(name)=>{const row=trait(name);const group=row.locator("xpath=ancestor::details[@data-ps-action-group][1]");if(!await group.evaluate(e=>e.open))await group.locator(":scope > summary").click();await row.locator("summary").click();await row.locator("[data-ps-species-confirm]").check();await row.locator("[data-ps-species-use]").click();};
const orcBefore=await state();await runTrait("腎上腺衝刺");assert.equal((await state()).turn.bonus,true);
assert.equal(await p.evaluate(()=>S.play.thp),await p.evaluate(()=>pb()));assert.equal(await p.evaluate(()=>S.play.res[playStatusSpeciesResources().find(x=>decodeURIComponent(x.k).endsWith("|腎上腺衝刺")).k]),1);
assert.equal(await trait("腎上腺衝刺").locator("[data-ps-species-use]").isDisabled(),true);
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),orcBefore);assert.equal(await p.evaluate(()=>S.play.thp),0);
await setSpecies("阿斯莫");assert.equal(await trait("治癒之手").evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"action");
assert.equal(await trait("天界啟示(3級起)").evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"bonus");
await setSpecies("龍裔",{dAnc:"紅龍"});assert.equal(await trait("吐息武器").evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"action");
assert.equal(await trait("吐息武器").locator("[data-ps-species-use]").count(),1);
const breathBefore=await state();await runTrait("吐息武器");assert.equal((await state()).turn.action,false,"breath replaces one attack, not whole action");assert.deepEqual((await state()).slots,breathBefore.slots);
await setSpecies("歌利亞",{giant:"石巨人的堅韌"});assert.equal(await trait("巨人血統").evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"reaction");await runTrait("巨人血統");assert.equal((await state()).turn.reaction,true);
await setSpecies("歌利亞",{giant:"火巨人的灼燒"});assert.equal(await trait("巨人血統").evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"other");const giantBefore=await state();await runTrait("巨人血統");assert.deepEqual(await state(),giantBefore,"on-hit ancestry consumes its counter but not action or slot");
await setSpecies("歌利亞",{giant:"雲巨人的躍遷"});assert.equal(await trait("巨人血統").evaluate(e=>e.closest("[data-ps-action-group]")?.dataset.psActionGroup),"bonus");
assert.deepEqual(errors,[]);console.log('PASS native cast routing '+width);await p.close();
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
