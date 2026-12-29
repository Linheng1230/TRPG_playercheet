"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=process.env.QA_URL||`http://127.0.0.1:${server.address().port}/index.html?view=creator`,b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox']}:{})});try{for(const width of [390,1440]){const p=await b.newPage({viewport:{width,height:900}});let reject=false;const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>reject?(reject=false,d.dismiss()):d.accept());await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof renderPlayStatusTab==='function'&&!!window.CreatorDiceUI);
const setup=async(cls,sub,lv)=>p.evaluate(({cls,sub,lv})=>{for(const id of ['rulesetModal','firstVisitModal','rosterModal'])document.getElementById(id)?.classList.remove('open');resetAll();S.ruleset='2024';syncRulesetUI();S.cls=CLASSES.find(c=>c.n===cls);S.level=lv;S.classLevels={[cls]:lv};S.classConfirmed=true;S.sub=PROG_2024[cls].subs.findIndex(x=>x.n===sub);S.subConfirmed=true;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.base={str:10,dex:14,con:14,int:18,wis:14,cha:12};S.name='隔離測試角色';if(!saveCurrent(true))throw Error('fixture');go(11);renderPlayStatusTab();},{cls,sub,lv});
// A subclass preview remains readable, but it cannot create executable counters.
await setup('法師','咒法系',14);
const previewKey=await p.evaluate(()=>classResources().find(r=>r.k.endsWith('au-conjurer-double')).k);
const previewResource=p.locator('[data-ps-res-help="'+previewKey+'"]');
assert.equal(await previewResource.count(),1,'confirmed subclass exposes native resource');
const previewCheck=await p.evaluate(key=>{S.play.res[key]=1;S.play.resMax[key]=1;S.subConfirmed=false;renderPlayStatusTab();return {granted:classResources().some(r=>r.k===key),used:S.play.res[key],max:S.play.resMax[key],description:subclassPreview5R(PROG_2024[S.cls.n],S.sub).includes('咒法系')};},previewKey);
assert.deepEqual(previewCheck,{granted:false,used:1,max:1,description:true});
assert.equal(await previewResource.count(),0,'preview must not present an actionable resource');
await p.evaluate(()=>{S.subConfirmed=true;renderPlayStatusTab()});
assert.equal(await previewResource.count(),1,'confirming restores the original resource projection');
assert.equal(await p.evaluate(key=>S.play.res[key],previewKey),1,'prior resource usage is retained');
console.log('PASS expansion preview separates readable feature from confirmed native resource');
// Arcane Archer preview must not acquire a formal combat spellcasting profile.
await setup('戰士','奧術射手',3);
const arcaneHud=p.locator('[data-ps-caster="奧術射手"]');
const arcaneProfileSnapshot=await p.evaluate(()=>{const row=playStatusSpellcasting().find(r=>r.name==='奧術射手');return {row,expected:8+pb()+frInt()};});
assert.equal(arcaneProfileSnapshot.row?.dc,arcaneProfileSnapshot.expected);
assert.equal(await arcaneHud.count(),1,'confirmed Arcane Archer displays exactly one combat profile');
assert.equal(await arcaneHud.locator('.ps-run-magic-stat strong').last().innerText(),String(arcaneProfileSnapshot.expected));
await p.evaluate(()=>{S.subConfirmed=false;renderPlayStatusTab()});
assert.equal(await arcaneHud.count(),0,'subclass preview does not display the combat DC');
assert.equal(await p.evaluate(()=>playStatusSpellcasting().some(r=>r.name==='奧術射手')),false);
assert.equal(await p.evaluate(()=>subclassPreview5R(PROG_2024[S.cls.n],S.sub).includes('奧術射手')),true,'preview description remains readable');
await p.evaluate(()=>{S.subConfirmed=true;S.classConfirmed=false;renderPlayStatusTab()});
assert.equal(await arcaneHud.count(),0,'class preview does not display the combat DC');
await p.evaluate(()=>{S.classConfirmed=true;renderPlayStatusTab()});
assert.equal(await arcaneHud.count(),1);
assert.equal(await arcaneHud.locator('.ps-run-magic-stat strong').last().innerText(),String(arcaneProfileSnapshot.expected));
console.log('PASS Arcane Archer preview cannot display a formal casting profile');

// Scion of the Three deity selection remains readable, but is not a formal combat profile until confirmed.
await setup('遊蕩者','三神後裔',3);
const scionHUD=p.locator('[data-ps-caster="恐怖信誓"]');
for(const deity of ['巴爾','班恩','米爾寇']){
 await p.evaluate(deity=>{classChoiceStore2024('遊蕩者').scionDeity=deity;S.classConfirmed=true;S.subConfirmed=true;renderPlayStatusTab()},deity);
 assert.equal(await scionHUD.count(),1,'confirmed deity has exactly one combat profile');
 const granted=await p.evaluate(()=>{const spell=scionSpell()?.n;return {spell,grant:classFeatureGrantedSpells2024().some(g=>g.n===spell&&g.src.includes('恐怖信誓')),actions:playStatusSpellRows5R().picked.filter(r=>r.n===spell&&r.src.includes('恐怖信誓')).flatMap(r=>r.castChoices||[]).map(c=>c.id)}});
 assert(granted.spell&&granted.grant&&granted.actions.includes('cantrip'),'confirmed deity retains native cantrip action');
 assert.equal(await p.evaluate(()=>playStatusSpellcasting().find(r=>r.name==='恐怖信誓')?.dc),await p.evaluate(()=>8+pb()+frInt()));
 const scionResist=p.locator('[data-ps-action="fr-scion-resist"]');
 await p.evaluate(()=>{S.play.hp=20;S.play.thp=0;});
 assert.equal(await scionResist.count(),1);
 await p.locator('[data-fr-resist]').fill('10');await scionResist.click();
 assert.equal(await p.evaluate(()=>S.play.hp),15,'confirmed resistance reduces 10 damage to 5');
 // A stale rendered button must not execute after either confirmation is revoked.
 await p.evaluate(()=>{S.subConfirmed=false;S.play.hp=20;S.play.thp=0;});
 await p.locator('[data-fr-resist]').fill('10');await scionResist.click();
 assert.equal(await p.evaluate(()=>S.play.hp),20,'stale resistance button cannot change HP for a preview');
 for(const [classConfirmed,subConfirmed] of [[true,false],[false,true],[false,false]]){
  await p.evaluate(({classConfirmed,subConfirmed})=>{S.classConfirmed=classConfirmed;S.subConfirmed=subConfirmed;renderPlayStatusTab()},{classConfirmed,subConfirmed});
  assert.equal(await scionHUD.count(),0,'unconfirmed deity must not display a formal combat profile');
  assert.equal(await scionResist.count(),0,'unconfirmed deity must not expose combat actions');
  assert.equal(await p.evaluate(()=>classFeatureGrantedSpells2024().some(g=>g.src.includes('恐怖信誓'))),false,'unconfirmed deity must not grant a castable spell');
  assert.equal(await p.evaluate(()=>playStatusSpellRows5R().picked.some(r=>r.src.includes('恐怖信誓'))),false,'unconfirmed deity must not expose a spell action');
  assert.equal(await p.evaluate(()=>playStatusSpellcasting().some(r=>r.name==='恐怖信誓')),false);
  assert.equal(await p.evaluate(()=>classChoiceStore2024('遊蕩者').scionDeity),deity,'retained selection remains intact');
 }
}
await p.evaluate(()=>{S.classConfirmed=true;S.subConfirmed=true;renderPlayStatusTab()});
assert.equal(await scionHUD.count(),1,'confirming restores the selected deity profile');
console.log('PASS Scion preview cannot display a formal casting profile');

// Existing FR combat UI/dispatch must use actual confirmation, not the preview helper.
for(const [cls,sub,lv,prefix] of [['戰士','旗手',15,'fr-banneret-'],['吟遊詩人','月亮學院',14,'fr-moon-'],['遊俠','極境行者',15,'fr-winter-'],['聖武士','巨靈之誓',20,'fr-genie-'],['牧師','知識領域',17,'fr-know-'],['術士','魔焰術法',18,'fr-spellfire-'],['法師','劍詠者',14,'fr-blade-']]){
 await setup(cls,sub,lv);const buttons=p.locator('[data-ps-action^="'+prefix+'"]');
 assert((await buttons.count())>0,(sub+' confirmed controls exist'));
 for(const [classConfirmed,subConfirmed] of [[true,false],[false,true],[false,false]]){
  await p.evaluate(({classConfirmed,subConfirmed})=>{S.classConfirmed=classConfirmed;S.subConfirmed=subConfirmed;renderPlayStatusTab()},{classConfirmed,subConfirmed});
  assert.equal(await buttons.count(),0,sub+' preview cannot expose subclass combat controls');
  assert(await p.evaluate(()=>subclassPreview5R(PROG_2024[S.cls.n],S.sub).length>0),'preview text retained');
 }
 await p.evaluate(()=>{S.classConfirmed=true;S.subConfirmed=true;renderPlayStatusTab()});assert((await buttons.count())>0,sub+' controls restored after confirm');
}
await setup('遊俠','極境行者',15);
for(const [classConfirmed,subConfirmed] of [[true,false],[false,true],[false,false]]){
 await p.evaluate(()=>{S.classConfirmed=true;S.subConfirmed=true;S.play.thp=0;S.play.turn={};DND5RSessionEffects.start(S.play,'其他專注');renderPlayStatusTab()});
 await p.locator('[data-fr-winter-mark]').check();
 const before=await p.evaluate(({classConfirmed,subConfirmed})=>{S.classConfirmed=classConfirmed;S.subConfirmed=subConfirmed;return JSON.stringify([S.play.thp,S.play.turn,S.play.concentration2024])},{classConfirmed,subConfirmed});
 await p.locator('[data-ps-action="fr-winter-rime"]').click();
 assert.equal(await p.evaluate(()=>JSON.stringify([S.play.thp,S.play.turn,S.play.concentration2024])),before,'stale winter action cannot mutate THP, turn or concentration');
}
await setup('遊俠','極境行者',15);await p.evaluate(()=>{S.play.thp=0;S.play.turn={};renderPlayStatusTab()});await p.locator('[data-fr-winter-mark]').check();await p.locator('[data-ps-action="fr-winter-rime"]').click();assert(await p.evaluate(()=>S.play.thp>=16&&S.play.turn.frWinterRime&&DND5RSessionEffects.huntersMark(S.play.concentration2024)),'confirmed Winter remains executable');
console.log('PASS seven FR preview panels and stale combat dispatch are confirmation-bound');


// Retained, formerly active subclass effects do not grant derived combat bonuses to an unconfirmed preview.
for(const [cls,sub,lv,act,field] of [['法師','劍詠者',14,'fr-blade-start','bladesong2024'],['聖武士','巨靈之誓',20,'fr-genie-noble','genieNoble2024'],['術士','魔焰術法',18,'fr-spellfire-crown','spellfireCrown2024'],['牧師','知識領域',17,'fr-know-fore','knowledgeForeknowledge2024']]){
 await setup(cls,sub,lv);
 await p.evaluate(()=>{S.play.turn={};S.gear.armor='';S.gear.shield=false;renderPlayStatusTab()});
 if(field==='spellfireCrown2024')await p.locator('[data-fr-crown]').check();
 const snapshot=()=>p.evaluate(field=>({stored:JSON.stringify(S.play[field]??null),rounds:S.play[field]?.rounds??0,blade:bladeSong(),genie:genieNobleActive(),crown:spellfireCrown(),fore:knowForeknowledge(),acRows:acInfo().rows.filter(r=>r.l==='劍歌（智力）'),speedRows:speedInfo().rows.filter(r=>r.l==='劍歌'),fly:speedInfo().fly??0,dcBonus:playStatusSpellcasting().some(r=>r.dcBonus===1||r.attackAdvantage==='天生魔源')}),field);
 const baseline=await snapshot();assert.equal(baseline.rounds,0);
 await p.locator('[data-ps-action="'+act+'"]').click();
 const active=await snapshot();assert(active.rounds>0,sub+' authentic activation stores remaining duration');
 if(field==='bladesong2024'){assert(active.blade&&active.acRows.length===1&&active.speedRows.length===1,'confirmed song applies actual AC and speed');}
 if(field==='genieNoble2024'){assert(active.genie&&active.fly===60,'confirmed genie grants flight');}
 if(field==='spellfireCrown2024'){assert(active.crown&&active.fly===60&&active.dcBonus,'confirmed crown grants flight/spell DC');}
 if(field==='knowledgeForeknowledge2024'){assert(active.fore,'confirmed foreknowledge is active');}
 for(const [classConfirmed,subConfirmed] of [[true,false],[false,true],[false,false]]){
  await p.evaluate(({classConfirmed,subConfirmed})=>{S.classConfirmed=classConfirmed;S.subConfirmed=subConfirmed;renderPlayStatusTab()},{classConfirmed,subConfirmed});
  const preview=await snapshot();
  assert.equal(preview.stored,active.stored,sub+' retained effect is not erased');
  assert.deepEqual([preview.blade,preview.genie,preview.crown,preview.fore],[false,false,false,false],sub+' preview does not activate a retained effect');
  assert.deepEqual([preview.acRows,preview.speedRows,preview.fly,preview.dcBonus],[baseline.acRows,baseline.speedRows,baseline.fly,baseline.dcBonus],sub+' preview has no derived effect bonus');
  await p.evaluate(()=>{S.play.turn.bonus=true;renderPlayStatusTab()});await p.locator('[data-ps-action="turn-reset"]').click();assert.equal((await snapshot()).stored,active.stored,sub+' preview turn advance does not consume retained effect duration');
 }
 await p.evaluate(()=>{S.classConfirmed=true;S.subConfirmed=true;renderPlayStatusTab()});assert.deepEqual(await snapshot(),active,sub+' re-confirm restores exactly the retained effect');
 await p.evaluate(()=>{S.play.turn.bonus=true;renderPlayStatusTab()});await p.locator('[data-ps-action="turn-reset"]').click();assert.equal((await snapshot()).rounds,active.rounds-1,sub+' confirmed duration still advances');
}
console.log('PASS confirmed Faerun persistent combat effects suppress preview bonuses without deleting records');


// Subclass entitlement is determined before merging its spells with other legitimate sources.
const grantCases=[['戰士','旗手',15],['吟遊詩人','月亮學院',14],['牧師','奧秘領域',17],['戰士','奧術射手',3],['吟遊詩人','靈魂學院',6],['遊蕩者','鬼魅',9],['牧師','知識領域',17],['術士','魔焰術法',18],['聖武士','巨靈之誓',20],['遊俠','極境行者',15]];
for(const [cls,sub,lv] of grantCases){
 await setup(cls,sub,lv);
 await p.evaluate(({cls,sub})=>{const st=classChoiceStore2024(cls);if(sub==='旗手'){const slot=languageRuleState().slots.find(s=>s.k==='banneret1');setLanguageSlotValue(slot,FR_BANNERET_LANGUAGES[0]);S.languageLocks[languageSlotKey(slot)]=FR_BANNERET_LANGUAGES[0]}if(sub==='月亮學院')st.moonBardCantrip=spells2024ForMode().find(x=>x.eng==='Druidcraft').n;if(sub==='奧秘領域'){st.auArcanaCantrips=classChoiceSpellOptions2024('W',0).slice(0,2);for(const sl of [6,7,8,9])st['auArcana'+sl]=classChoiceSpellOptions2024('W',sl,{level:sl})[0]}if(sub==='奧術射手')st.auArcherCantrip=spells2024ForMode().find(x=>x.eng==='Druidcraft').n;renderPlayStatusTab()},{cls,sub});
 const snap=()=>p.evaluate(sub=>{const own=x=>String(x.src||'').split('／').some(s=>s===sub||s.startsWith(sub+' · '));return {raw:JSON.stringify([...alwaysPrepared().filter(own),...classFeatureGrantedSpells2024().filter(own)]),play:playStatusSpellRows5R().picked.filter(own).map(x=>({n:x.n,src:x.src,actions:(x.castChoices||[]).map(c=>c.id)})),effective:grantedSpells2024({confirmedGameplay:true}).filter(own).map(x=>x.n),choice:JSON.stringify(S.classChoices2024),language:JSON.stringify(S.languageChoices)}},sub);
 const confirmed=await snap();assert(confirmed.play.length>0&&confirmed.effective.length>0,sub+' confirmed spell grants remain present');
 for(const [classConfirmed,subConfirmed] of [[true,false],[false,true],[false,false]]){
  await p.evaluate(({classConfirmed,subConfirmed})=>{S.classConfirmed=classConfirmed;S.subConfirmed=subConfirmed;renderPlayStatusTab()},{classConfirmed,subConfirmed});
  const preview=await snap();assert.equal(preview.raw,confirmed.raw,sub+' creator preview grant details unchanged');
  assert.equal(preview.choice,confirmed.choice,sub+' saved choice unchanged');assert.equal(preview.language,confirmed.language,sub+' language choice unchanged');
  assert.deepEqual(preview.effective,[],sub+' preview must not have gameplay-only grant entitlement');
  assert.deepEqual(preview.play,[],sub+' preview must not present formal spell cards');
 }
 await p.evaluate(()=>{S.classConfirmed=true;S.subConfirmed=true;renderPlayStatusTab()});assert.deepEqual(await snap(),confirmed,sub+' confirming restores exact original spell entitlement');
}
await setup('牧師','奧秘領域',17);
const sameSpell=await p.evaluate(()=>{const sp=spells2024ForMode().find(x=>x.eng==='Dispel Magic'&&x.cls.includes('C'));if(!sp||!alwaysPrepared().some(g=>g.n===sp.n))throw Error('independent spell fixture');S.prepared.add(sp.n);renderPlayStatusTab();return sp.n});
await p.evaluate(()=>{S.subConfirmed=false;renderPlayStatusTab()});
const independent=await p.evaluate(name=>playStatusSpellRows5R().picked.find(x=>x.n===name),sameSpell);
assert(independent?.src.includes('已準備')&&independent.castChoices?.some(c=>c.id==='slot:l3'),'independent ordinary prepared entitlement survives removal of subclass grant');
assert(!independent.src.includes('奧秘領域'));
await p.evaluate(()=>{S.subConfirmed=true;renderPlayStatusTab()});assert(await p.evaluate(n=>playStatusSpellRows5R().picked.find(x=>x.n===n).src.includes('奧秘領域'),sameSpell),'both eligible sources merge when confirmed');

// A stale rendered spell card must recheck its source before any action/resource mutation.
for(const flags of [[true,false],[false,true],[false,false],[true,true]]){
 await setup('吟遊詩人','月亮學院',14);
 const id=await p.evaluate(()=>{S.play.hp=25;S.play.turn={};classChoiceStore2024('吟遊詩人').moonBardCantrip=spells2024ForMode().find(x=>x.eng==='Druidcraft').n;renderPlayStatusTab();return playStatusSpellRows5R().picked.find(x=>x.src.includes('原始傳說')).id});
 const card=p.locator('[data-ps-action-spell="'+id+'"]');await card.locator('summary').evaluate(e=>e.scrollIntoView({block:'center'}));await card.locator('summary').click();await card.locator('[data-ps-cast-source]').selectOption('cantrip');await card.locator('[data-ps-cast-confirm]').check();
 const before=await p.evaluate(flags=>{[S.classConfirmed,S.subConfirmed]=flags;return JSON.stringify([S.play.turn,S.slotsUsed])},flags);
 await card.locator('[data-ps-cast-record]').click();const after=await p.evaluate(()=>JSON.stringify([S.play.turn,S.slotsUsed]));
 if(flags.every(Boolean))assert(await p.evaluate(()=>S.play.turn.action===true),'confirmed native cantrip still records action');
 else assert.equal(after,before,'stale preview spell card cannot consume action or slot');
}

for(const flags of [[true,false],[false,true],[false,false],[true,true]]){
 await setup('戰士','旗手',15);await p.evaluate(()=>{const slot=languageRuleState().slots.find(x=>x.k==='banneret1');setLanguageSlotValue(slot,FR_BANNERET_LANGUAGES[0]);S.languageLocks[languageSlotKey(slot)]=FR_BANNERET_LANGUAGES[0];renderPlayStatusTab()});
 const old=await p.evaluate(()=>S.languageChoices.banneret1);await p.locator('[data-ps-action="rest-long"]').click();await p.locator('#psLongRestChoice').selectOption({index:1});const pick=await p.locator('#psLongRestChoice').inputValue();assert.notEqual(pick,old);
 await p.evaluate(flags=>{[S.classConfirmed,S.subConfirmed]=flags},flags);await p.locator('#psRestDialog [data-rest-submit]').click();await p.waitForFunction(()=>document.querySelector('#psRestDialog')?.textContent?.includes('長休完成'));await p.locator('#psRestDialog [data-rest-close]').click();
 assert.equal(await p.evaluate(()=>S.languageChoices.banneret1),flags.every(Boolean)?pick:old,'rest may complete, but stale unconfirmed subclass choice cannot replace language');
}
await p.evaluate(()=>{S.subConfirmed=false;renderPlayStatusTab()});await p.locator('[data-ps-action="rest-long"]').click();assert.equal(await p.locator('#psLongRestChoice').count(),0,'new preview rest does not offer subclass choice');await p.locator('#psRestDialog [data-rest-close]').click();
console.log('PASS expansion spell grants preserve preview and independent sources; stale cast and rest choices cannot execute');

// Beasts of Ill Omen is a real active summon, not a shortcut to the ordinary collection.
await setup('術士','幽影術法',6);
const beastSetup=await p.evaluate(()=>{S.creatureLibrary={...(S.creatureLibrary||{}),summons:[{creatureId:'bestial-spirit|xphb',spell:'Summon Beast',form:'Air',slot:4}]};S.play.creatureHp={'summon|bestial-spirit|xphb|Summon Beast':{current:7}};S.play.res.sp=0;S.slotsUsed.l2=1;DND5RSessionEffects.start(S.play,'其他專注');if(!saveCurrent(true))throw Error('beast fixture');renderPlayStatusTab();return {library:JSON.stringify(S.creatureLibrary),hp:JSON.stringify(S.play.creatureHp),slots:JSON.stringify(S.slotsUsed),gear:JSON.stringify(S.gear),prepared:JSON.stringify([...S.prepared])};});
const beastUse=p.locator('[data-ps-action="rthw-beast-cast"]'),beastForm=p.locator('[data-rthw-beast-form]'),beastNoConc=p.locator('[data-rthw-beast-no-conc]'),beastConfirm=p.locator('[data-rthw-beast-confirm]'),beastEnd=p.locator('[data-ps-action="rthw-beast-end"]'),beastCard=p.locator('[data-psc-kind="shadowBeast"]');
const beastState=()=>p.evaluate(()=>({active:S.play.shadowBeast2024??null,sp:S.play.res.sp||0,bonus:!!S.play.turn?.bonus,conc:S.play.concentration2024||'',library:JSON.stringify(S.creatureLibrary),hp:JSON.stringify(S.play.creatureHp),slots:JSON.stringify(S.slotsUsed),gear:JSON.stringify(S.gear),prepared:JSON.stringify([...S.prepared])}));
assert.equal(await beastUse.count(),1,'active Beasts of Ill Omen control missing');
const beastBefore=await beastState();assert.equal(beastBefore.active,null);for(const [k,v] of Object.entries(beastSetup))assert.equal(beastBefore[k],v);
await beastForm.selectOption('Land');await beastNoConc.check();await beastUse.click();assert.deepEqual(await beastState(),beastBefore,'DM confirmation required');
await beastForm.selectOption('Land');await beastNoConc.check();await beastConfirm.check();
assert(await p.evaluate(()=>{const old=JSON.stringify(S.play);return !shadowBeastCastCommit2024('Land',true,true,syncPlayHP(),window.PlayStatusUndo5R,()=>false)&&old===JSON.stringify(S.play)}),'failed save restores old summon, resource and action');
await beastUse.click();let active=await beastState();assert.deepEqual(active,{...beastBefore,active:{form:'Land',rounds:10,concentrating:false,currentHP:30},sp:3,bonus:true});
assert.equal(await beastCard.count(),1);assert.match(await beastCard.textContent(),/護甲等級\s*13/);assert.match(await beastCard.locator('[data-psc-hp-key]').innerText(),/30 \/ 30/);assert.equal(await beastCard.locator('[data-ci-config], [data-psc-op="reset"], [data-psc-op="max"]').count(),0);
await beastCard.locator('[data-psc-amount]').fill('4');await beastCard.locator('[data-psc-op="damage"]').click();assert.equal((await beastState()).active.currentHP,26);
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.equal((await beastState()).active.currentHP,26);
await p.locator('[data-ps-action="undo"]').click();assert.equal((await beastState()).active.currentHP,30);
await p.locator('[data-session-end]').click();assert.equal((await beastState()).active.currentHP,30,'unrelated concentration end must not end nonconcentration summon');
await p.locator('[data-ps-action="turn-reset"]').click();assert.equal((await beastState()).active.rounds,9);
await beastForm.selectOption('Air');await beastConfirm.check();await beastUse.click();active=await beastState();assert.equal(active.sp,6);assert.deepEqual(active.active,{form:'Air',rounds:600,concentrating:true,currentHP:20});assert.match(active.conc,/凶兆之獸/);
await p.locator('#psHPAmount').fill('1');await p.locator('[data-ps-action="damage"]').click();assert.equal((await beastState()).active.currentHP,20);assert.equal(await p.locator('[data-session-save="fail"]').count(),1);
await p.locator('[data-session-save="fail"]').click();assert.equal((await beastState()).active,null,'failed concentration save removes active summon');
await p.locator('[data-ps-action="undo"]').click();assert.equal((await beastState()).active.currentHP,20);
await p.evaluate(()=>{clearTimeout(autoT);window.QA_houndSave=saveCurrent;saveCurrent=()=>false;});
await beastCard.locator('[data-psc-amount]').fill('20');await beastCard.locator('[data-psc-op="damage"]').click();assert.equal((await beastState()).active.currentHP,20,'failed HP save retains active and concentration');
await p.evaluate(()=>{saveCurrent=window.QA_houndSave;delete window.QA_houndSave;});
await beastCard.locator('[data-psc-amount]').fill('20');await beastCard.locator('[data-psc-op="damage"]').click();assert.equal((await beastState()).active,null);assert.equal((await beastState()).conc,'');assert.equal((await beastState()).hp,beastBefore.hp);
await setup('術士','幽影術法',6);await beastForm.selectOption('Water');await beastNoConc.check();await beastConfirm.check();await beastUse.click();assert.equal((await beastState()).active.currentHP,30);
for(let i=0;i<10;i++)await p.locator('[data-ps-action="turn-reset"]').click();assert.equal((await beastState()).active,null,'manual round timer expires');
await setup('術士','幽影術法',6);await beastForm.selectOption('Land');await beastNoConc.check();await beastConfirm.check();await beastUse.click();await beastEnd.click();assert.equal((await beastState()).active,null);
await setup('術士','幽影術法',6);await beastForm.selectOption('Air');await beastConfirm.check();await beastUse.click();await p.locator('[data-ps-action="rest-short"]').click();await p.locator('#psRestDialog [data-rest-submit]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await beastState()).active,null);
await setup('術士','幽影術法',6);await beastForm.selectOption('Air');await beastConfirm.check();await beastUse.click();await p.evaluate(()=>{S.play.hp=1;renderPlayStatusTab()});await p.locator('[data-ps-action="damage1"]').click();assert.equal((await beastState()).active,null,'falling to zero ends own concentration');await p.locator('[data-ps-action="undo"]').click();assert.equal((await beastState()).active.currentHP,20);
await setup('術士','幽影術法',6);await p.evaluate(()=>{S.play.res.sp=4;renderPlayStatusTab()});assert(await beastUse.isDisabled(),'less than3 points');
await setup('術士','幽影術法',6);assert(await p.evaluate(()=>{S.subConfirmed=false;return !PlayStatusCreatures5R.shadowBeastEligible(S)}));
assert(await p.evaluate(()=>{S.subConfirmed=true;S.dlcId='wow-2026';return !PlayStatusCreatures5R.shadowBeastEligible(S)}));
assert(await p.evaluate(()=>{S.dlcId=null;S.ruleset='2014';return !PlayStatusCreatures5R.shadowBeastEligible(S)}));
await setup('術士','幽影術法',5);assert.equal(await beastUse.count(),0);
await setup('術士','魔焰術法',6);assert.equal(await beastUse.count(),0);
console.log('PASS Beasts of Ill Omen independent active summon, canonical forms HP, no slot/material/prep change, concentration, round expiry, recast, rest, native HP, Undo and guards');
// Umbral Form shares the exact Innate Sorcery activation; 6 points reset the form, not the activation.
await setup('術士','幽影術法',18);
const umbral=await p.evaluate(()=>{const r=classResources().find(x=>x.k.endsWith('rthw-shadow-umbral'));if(!r)return null;S.play.resMax[r.k]=99;S.play.res[r.k]=0;S.play.res.is=0;S.play.res.sp=0;if(!saveCurrent(true))throw Error('umbral fixture');renderPlayStatusTab();return {k:r.k};});
assert(umbral,'Umbral Form tracker');
const uHost=p.locator('[data-ps-resource='+JSON.stringify(umbral.k)+']');
const uNew=uHost.locator('[data-ps-action="rthw-umbral-new"]'),uRecorded=uHost.locator('[data-ps-action="rthw-umbral-recorded"]'),uReset=uHost.locator('[data-ps-action="rthw-umbral-reset"]'),uConfirm=uHost.locator('[data-rthw-umbral-confirm]');
const uState=()=>p.evaluate(k=>({used:S.play.res[k]||0,max:S.play.resMax[k],is:S.play.res.is||0,sp:S.play.res.sp||0,hp:S.play.hp,bonus:!!S.play.turn?.bonus,slots:{...S.slotsUsed}}),umbral.k);
assert.equal(await uNew.count(),1,'Umbral Form same-activation control missing');assert.equal(await uHost.locator('[data-ps-action="res"]').count(),0);
const uBefore=await uState();assert.equal(uBefore.max,1);assert(await uReset.isDisabled());assert(await uRecorded.isDisabled());
await uNew.click();assert.deepEqual(await uState(),uBefore,'DM confirmation required');
await uConfirm.check();
assert(await p.evaluate(()=>{const old=JSON.stringify(S.play);return !umbralFormCommit2024('new',true,syncPlayHP(),window.PlayStatusUndo5R,()=>false)&&old===JSON.stringify(S.play)}),'failed save restores all pools');
await uNew.click();assert.deepEqual(await uState(),{...uBefore,used:1,is:1,bonus:true});
await uReset.click();assert.deepEqual(await uState(),{...uBefore,used:0,is:1,sp:6,bonus:true});assert(await uNew.isDisabled(),'no second bonus action');
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.deepEqual(await uState(),{...uBefore,used:0,is:1,sp:6,bonus:true});
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await uState(),{...uBefore,used:1,is:1,bonus:true});
await p.evaluate(()=>{S.play.res.sp=13;renderPlayStatusTab()});assert(await uReset.isDisabled(),'insufficient six points');
await p.locator('[data-ps-action="rest-short"]').click();await p.locator('#psRestDialog [data-rest-submit]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await uState()).used,1);
await p.locator('[data-ps-action="rest-long"]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await uState()).used,0);
await setup('術士','幽影術法',18);
await p.locator('[data-ps-action="res"][data-ps-key="is"][data-ps-delta="1"]').click();assert(!(await uRecorded.isDisabled()),'latest native innate use receipt permits same action');const uPaid=await uState();
await uConfirm.check();await uRecorded.click();assert.deepEqual(await uState(),{...uPaid,used:1,bonus:true},'do not charge innate twice');
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await uState(),uPaid);
await setup('術士','幽影術法',18);await p.evaluate(()=>{S.play.res.is=2;S.play.res.sp=1;renderPlayStatusTab()});const uFallback=await uState();
await uConfirm.check();await uNew.click();assert.deepEqual(await uState(),{...uFallback,used:1,sp:3,bonus:true},'2-point Innate Sorcery fallback when native uses spent');
await setup('術士','幽影術法',18);await p.evaluate(()=>{S.play.res.is=2;S.play.res.sp=17;renderPlayStatusTab()});assert(await uNew.isDisabled(),'not enough points for fallback');
await setup('術士','幽影術法',17);assert.equal(await uHost.count(),0);
await setup('術士','魔焰術法',18);assert.equal(await uHost.count(),0);
console.log('PASS Umbral Form same Innate activation, genuine receipt, six-point independent recovery, fallback, Undo, save, rest and guards');
// Magical Ammunition: native one-use cap, one magic action; Second Wind reset never heals.
await setup('戰士','奧術射手',7);
const arrow=await p.evaluate(()=>{const r=classResources().find(x=>x.k.endsWith('au-archer-arrow'));if(!r)return null;S.play.resMax[r.k]=99;S.play.res[r.k]=0;S.play.res.sw=0;S.play.hp=hpTotal()-3;if(!saveCurrent(true))throw Error('arrow fixture');renderPlayStatusTab();return {k:r.k};});
assert(arrow,'Magical Ammunition tracker');
const arrowHost=p.locator('[data-ps-resource='+JSON.stringify(arrow.k)+']');
const arrowUse=arrowHost.locator('[data-ps-action="au-archer-arrow-use"]'),arrowReset=arrowHost.locator('[data-ps-action="au-archer-arrow-reset"]'),arrowConfirm=arrowHost.locator('[data-au-archer-confirm]'),arrowChoice=arrowHost.locator('[data-au-archer-choice]');
const arrowState=()=>p.evaluate(k=>({used:S.play.res[k]||0,max:S.play.resMax[k],sw:S.play.res.sw||0,hp:S.play.hp,action:!!S.play.turn?.action,bonus:!!S.play.turn?.bonus,slots:{...S.slotsUsed}}),arrow.k);
assert.equal(await arrowUse.count(),1,'dedicated Magical Ammunition control missing');assert.equal(await arrowHost.locator('[data-ps-action="res"]').count(),0);
const arrowBefore=await arrowState();assert.equal(arrowBefore.max,1);assert(await arrowReset.isDisabled());
await arrowChoice.selectOption('shadow');await arrowUse.click();assert.deepEqual(await arrowState(),arrowBefore,'no confirmation');
await arrowChoice.selectOption('shadow');await arrowConfirm.check();
assert(await p.evaluate(()=>{const old=JSON.stringify(S.play);return !archerAmmunitionCommit2024('use','shadow',true,syncPlayHP(),window.PlayStatusUndo5R,()=>false)&&old===JSON.stringify(S.play)}),'failed save restores action and uses');
await arrowUse.click();assert.deepEqual(await arrowState(),{...arrowBefore,used:1,action:true});assert(await arrowUse.isDisabled());
await arrowReset.click();assert.deepEqual(await arrowState(),{...arrowBefore,used:0,action:true,sw:1});
assert(await arrowUse.isDisabled(),'cannot use second magic action this turn');
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.deepEqual(await arrowState(),{...arrowBefore,used:0,action:true,sw:1});
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await arrowState(),{...arrowBefore,used:1,action:true});
await p.evaluate(()=>{const r=classResources().find(x=>x.k==='sw');S.play.res.sw=S.play.resMax.sw??r.max;renderPlayStatusTab()});assert(await arrowReset.isDisabled());
await p.locator('[data-ps-action="rest-short"]').click();await p.locator('#psRestDialog [data-rest-submit]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await arrowState()).used,0);
await p.locator('[data-ps-action="rest-long"]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await arrowState()).used,0);
await setup('戰士','奧術射手',6);assert.equal(await arrowHost.count(),0);
await setup('戰士','旗手',7);assert.equal(await arrowHost.count(),0);
console.log('PASS Magical Ammunition fixed cap, magic action, confirmed choice, atomic Second Wind without healing, reload, Undo, rests and mode guards');
// Split Enchantment has an INT-based daily count and requires explicit DM-confirmed, paid eligible spell use.
await setup('法師','惑控系',6);
const split=await p.evaluate(()=>{const r=classResources().find(x=>x.k.endsWith('au-enchanter-split'));if(!r)return null;S.play.resMax[r.k]=99;S.play.res[r.k]=0;if(!saveCurrent(true))throw Error('split fixture');renderPlayStatusTab();return {k:r.k,max:frInt()};});
assert(split,'Split Enchantment native finite-use counter missing');
const splitHost=p.locator('[data-ps-resource='+JSON.stringify(split.k)+']');
const splitState=()=>p.evaluate(k=>({used:S.play.res[k]||0,max:S.play.resMax[k],slots:{...S.slotsUsed}}),split.k);
const splitBefore=await splitState();assert.equal(splitBefore.max,split.max);
assert.match(await splitHost.textContent(),/已扣除法術位/);
reject=true;await splitHost.locator('[data-ps-action="res"][data-ps-delta="1"]').click();assert.deepEqual(await splitState(),splitBefore,'refusal must not count');
assert(await p.evaluate(k=>{const before=JSON.stringify({p:S.play,s:S.slotsUsed});return !freeSubclassCastCommit2024(k,1,syncPlayHP(),window.PlayStatusUndo5R,()=>false)&&before===JSON.stringify({p:S.play,s:S.slotsUsed})},split.k),'save failure rolls back');
await p.locator('[data-ps-action="slot"][data-ps-key="l1"][data-ps-delta="1"]').click();
const splitPaid=await splitState();
await splitHost.locator('[data-ps-action="res"][data-ps-delta="1"]').click();assert.deepEqual(await splitState(),{...splitPaid,used:1},'one optional use recorded without duplicate slot charge');
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.deepEqual(await splitState(),{...splitPaid,used:1});
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await splitState(),splitPaid);
for(let n=0;n<split.max;n++)await splitHost.locator('[data-ps-action="res"][data-ps-delta="1"]').click();
assert(await splitHost.locator('[data-ps-action="res"][data-ps-delta="1"]').isDisabled());
await p.locator('[data-ps-action="rest-short"]').click();await p.locator('#psRestDialog [data-rest-submit]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await splitState()).used,split.max);
await p.locator('[data-ps-action="rest-long"]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await splitState()).used,0);
await p.evaluate(()=>{S.base.int=7;renderPlayStatusTab()});assert.equal(await p.evaluate(()=>Math.max(0,frInt())),0);assert.equal(await splitHost.count(),0,'nonpositive INT gives no available uses');
await setup('法師','惑控系',5);assert.equal(await splitHost.count(),0);
await setup('法師','咒法系',6);assert.equal(await splitHost.count(),0);
console.log('PASS Split Enchantment INT limit, explicit DM confirmation, slots unchanged, save, Undo, rest and subclass guard');
// Shape-Shifter has two independent once-per-long-rest benefits; no automatic form or slot changes.
await setup('法師','變化系',10);
const shape=await p.evaluate(()=>{const free=classResources().find(x=>x.k.endsWith('au-trans-poly')),mod=classResources().find(x=>x.k.endsWith('au-trans-shape-mod'));if(!free||!mod)return null;S.play.resMax[free.k]=99;S.play.resMax[mod.k]=99;S.play.res[free.k]=0;S.play.res[mod.k]=0;if(!saveCurrent(true))throw Error('shape fixture');renderPlayStatusTab();return {free:free.k,mod:mod.k,spell:SPELLS.find(x=>x.eng==='Polymorph').n};});
assert(shape,'Shape-Shifter needs an independent self-modification tracker');
const freeHost=p.locator('[data-ps-resource='+JSON.stringify(shape.free)+']'),modHost=p.locator('[data-ps-resource='+JSON.stringify(shape.mod)+']');
const shapes=()=>p.evaluate(({free,mod})=>({a:S.play.res[free]||0,b:S.play.res[mod]||0,maxA:S.play.resMax[free],maxB:S.play.resMax[mod],slots:{...S.slotsUsed}}),shape);
const priorShape=await shapes();assert.equal(priorShape.maxA,1);assert.equal(priorShape.maxB,1);
await freeHost.locator('[data-sref='+JSON.stringify(shape.spell)+']').click();assert(await p.locator('#spellTip').isVisible());await p.keyboard.press('Escape');
await freeHost.locator('[data-ps-action="res"][data-ps-delta="1"]').click();assert.deepEqual(await shapes(),{...priorShape,a:1});
reject=true;await modHost.locator('[data-ps-action="res"][data-ps-delta="1"]').click();assert.deepEqual(await shapes(),{...priorShape,a:1});
assert(await p.evaluate(k=>{const old=JSON.stringify({p:S.play,slots:S.slotsUsed});return !freeSubclassCastCommit2024(k,1,syncPlayHP(),window.PlayStatusUndo5R,()=>false)&&old===JSON.stringify({p:S.play,slots:S.slotsUsed})},shape.mod),'save failure restores manual modifier count');
await modHost.locator('[data-ps-action="res"][data-ps-delta="1"]').click();assert.deepEqual(await shapes(),{...priorShape,a:1,b:1});
assert(await freeHost.locator('[data-ps-action="res"][data-ps-delta="1"]').isDisabled());assert(await modHost.locator('[data-ps-action="res"][data-ps-delta="1"]').isDisabled());
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.deepEqual(await shapes(),{...priorShape,a:1,b:1});
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await shapes(),{...priorShape,a:1});
await modHost.locator('[data-ps-action="res"][data-ps-delta="1"]').click();
await p.locator('[data-ps-action="rest-short"]').click();await p.locator('#psRestDialog [data-rest-submit]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await shapes()).a,1);assert.equal((await shapes()).b,1);
await p.locator('[data-ps-action="rest-long"]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await shapes()).a,0);assert.equal((await shapes()).b,0);
await setup('法師','變化系',9);assert.equal(await freeHost.count(),0);assert.equal(await modHost.count(),0);
await setup('法師','咒法系',10);assert.equal(await freeHost.count(),0);assert.equal(await modHost.count(),0);
console.log('PASS Shape-Shifter independent manual record, canonical spell popover, fixed counters, rest, save, Undo and subclass guard');
await setup('法師','死靈系',3);
const necroHP=await p.evaluate(()=>{S.play.hp=hpTotal();S.play.thp=2;if(!saveCurrent(true))throw Error('necro fixture');renderPlayStatusTab();return {hp:S.play.hp,thp:S.play.thp};});
const necroButton=p.locator('[data-ps-action="au-necro-resist-damage"][data-ps-damage-type="黯蝕"]');
assert.equal(await necroButton.count(),1,'confirmed level 3 Necromancer must have native necrotic resistance action');
const nHP=()=>p.evaluate(()=>({hp:S.play.hp,thp:S.play.thp}));
await p.locator('#psHPAmount').fill('9');await necroButton.click();assert.deepEqual(await nHP(),{hp:necroHP.hp-2,thp:0});
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.deepEqual(await nHP(),{hp:necroHP.hp-2,thp:0});
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await nHP(),necroHP);
await p.locator('#psHPAmount').fill('1');await necroButton.click();assert.deepEqual(await nHP(),necroHP);
await necroButton.evaluate(el=>el.dataset.psDamageType='火焰');await p.locator('[data-ps-action="au-necro-resist-damage"][data-ps-damage-type="火焰"]').click();assert.deepEqual(await nHP(),necroHP);

// Unconfirmed wizard preview must never enable or apply the native subclass resistance.
const necroChoice=await p.evaluate(()=>S.sub);
for(const flags of [[true,true],[true,false],[false,true],[false,false],[true,true]]){
  await p.evaluate(([cc,sc])=>{[S.classConfirmed,S.subConfirmed]=[cc,sc];renderPlayStatusTab()},flags);
  assert.equal(await necroButton.count(),Number(flags.every(Boolean)));
  assert.equal(await p.evaluate(()=>auNecroResistance2024()),flags.every(Boolean));
  assert.equal(await p.evaluate(()=>S.sub),necroChoice,'preserve selected subclass');
  assert.equal(await p.locator('[data-ps-action="damage"]').count(),1,'ordinary damage remains available');
}
await p.locator('#psHPAmount').fill('9');await p.evaluate(()=>S.classConfirmed=false);
const staleNecroHP=await nHP();await necroButton.evaluate(e=>e.scrollIntoView({block:'center'}));await necroButton.click();
assert.deepEqual(await nHP(),staleNecroHP,'old resistance button cannot apply HP reduction');
await p.evaluate(()=>{S.classConfirmed=true;S.subConfirmed=true;renderPlayStatusTab()});
assert.equal(await necroButton.count(),1);
console.log('PASS Necromancer confirmed-class resistance guard, stale action and retained choice');

// Grave Power: source-backed held-spellbook restriction, atomic native Arcane Recovery.
await p.locator('[data-ps-action="rest-short"]').click();
assert.equal(await p.locator('#psRestDialog [data-rest-confirm-condition]').count(),0);
await p.locator('#psRestDialog [data-rest-close]').click();
await setup('法師','死靈系',6);
const graveInit=await p.evaluate(()=>{S.play.exhaustion2024=3;S.play.res.ar=0;S.slotsUsed={l1:2,l2:2,l3:1};if(!saveCurrent(true))throw Error('grave fixture');renderPlayStatusTab();return {ar:S.play.res.ar,ex:S.play.exhaustion2024,slots:{...S.slotsUsed}}});
const graveState=()=>p.evaluate(()=>({ar:S.play.res.ar??0,ex:S.play.exhaustion2024??0,slots:{...S.slotsUsed}}));
const openGrave=()=>p.locator('[data-ps-action="rest-short"]').click();
const graveBox=p.locator('#psRestDialog [data-rest-confirm-condition]'),graveSelect=p.locator('#psShortRestChoice');
await openGrave();assert.equal(await graveBox.count(),1,'confirmed Lv6 Necromancer needs held-spellbook confirmation in native short rest');
assert.match(await p.locator('#psRestDialog').innerText(),/奧術恢復.*3.*持握.*法術書/s);
assert.equal(await graveSelect.locator('option[value="l1:2,l2:1"]').count(),0,'cannot exceed the 3-level limit');
assert.equal(await graveSelect.locator('option[value="l1:3"]').count(),0,'cannot restore more than spent');
assert.equal(await graveSelect.locator('option[value="l1:1,l2:1"]').count(),1,'valid mixed recovery');
await graveBox.check();await graveSelect.selectOption('l1:1,l2:1');await p.locator('#psRestDialog [data-rest-close]').click();assert.deepEqual(await graveState(),graveInit);
await openGrave();await graveBox.check();await p.locator('#psRestDialog [data-rest-submit]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.deepEqual(await graveState(),graveInit,'short rest / holding book alone cannot reduce exhaustion');
await openGrave();await graveSelect.selectOption('l1:1,l2:1');await p.locator('#psRestDialog [data-rest-submit]').click();await p.locator('#psRestDialog [data-rest-close]').click();
assert.deepEqual(await graveState(),{ar:1,ex:3,slots:{l1:1,l2:1,l3:1}},'Arcane Recovery works normally without held book');
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await graveState(),graveInit);
await openGrave();await graveBox.check();await graveSelect.selectOption('l1:1,l2:1');await p.locator('#psRestDialog [data-rest-submit]').click();
assert.match(await p.locator('#psRestDialog').innerText(),/力竭：3 → 2 級/);
await p.locator('#psRestDialog [data-rest-close]').click();assert.deepEqual(await graveState(),{ar:1,ex:2,slots:{l1:1,l2:1,l3:1}});
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.deepEqual(await graveState(),{ar:1,ex:2,slots:{l1:1,l2:1,l3:1}});
await openGrave();assert.equal(await graveBox.count(),0,'no second Arcane Recovery before long rest');await p.locator('#psRestDialog [data-rest-close]').click();
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await graveState(),graveInit);
await openGrave();await graveBox.check();await graveSelect.selectOption('l1:1,l2:1');
await p.evaluate(()=>{clearTimeout(autoT);window.QA_graveSave=saveCurrent;saveCurrent=()=>false;});
await p.locator('#psRestDialog [data-rest-submit]').click();assert.deepEqual(await graveState(),graveInit,'save failure restores all three values');
await p.evaluate(()=>{saveCurrent=window.QA_graveSave;delete window.QA_graveSave;});
await openGrave();await graveSelect.selectOption('l1:1,l2:1');await graveBox.check();
await p.evaluate(()=>{S.slotsUsed.l1=1;renderPlayStatusTab()});
await p.locator('#psRestDialog [data-rest-submit]').click();
assert.deepEqual(await graveState(),{ar:0,ex:3,slots:{l1:1,l2:2,l3:1}},'stale dialog must not use a changed character');
await p.locator('#psRestDialog [data-rest-close]').click();
await setup('法師','死靈系',12);
await p.evaluate(()=>{S.play.exhaustion2024=2;S.play.res.ar=0;S.slotsUsed={l1:1,l5:1,l6:1};if(!saveCurrent(true))throw Error('high-level fixture');renderPlayStatusTab()});
await openGrave();assert.equal(await graveSelect.locator('option[value="l6:1"]').count(),0,'sixth-level slots are excluded even with a 6-level budget');assert.equal(await graveSelect.locator('option[value="l1:1,l5:1"]').count(),1);
await graveSelect.selectOption('l1:1,l5:1');await graveBox.check();await p.locator('#psRestDialog [data-rest-submit]').click();await p.locator('#psRestDialog [data-rest-close]').click();
assert.deepEqual(await graveState(),{ar:1,ex:1,slots:{l1:0,l5:0,l6:1}});
await p.locator('[data-ps-action="rest-long"]').click();await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await graveState()).ar,0);assert.equal((await graveState()).ex,0);
await setup('法師','死靈系',6);
await p.evaluate(()=>{S.subConfirmed=false;S.play.exhaustion2024=3;S.slotsUsed.l1=1;renderPlayStatusTab()});await openGrave();assert.equal(await graveBox.count(),0,'unconfirmed subclass cannot grant recovery');await p.locator('#psRestDialog [data-rest-close]').click();
await setup('法師','死靈系',3);
console.log('PASS Grave Power: real short-rest choice, mixed-slot cap, held-book condition, no double use, save failure, stale, Undo, long rest and level isolation');

// Existing familiar card, actual same-character save and play projection; no slot/free cast.
await p.evaluate(()=>{go(7);renderFinal()});
const familiar=p.locator('#warlockFamiliar');
assert.equal(await familiar.count(),1,'confirmed Necromancer has familiar importer');
await familiar.locator('#wfSearch').fill('Zombie');
assert.equal(await familiar.locator('[data-wf-choose="zombie|xmm"]').count(),1);
const slotsBefore=await p.evaluate(()=>JSON.stringify(S.slotsUsed));
await familiar.locator('[data-wf-choose="zombie|xmm"]').click();
const imported=await p.evaluate(()=>({record:S.familiar,stats:WarlockFamiliar.selectedStats(S),slots:JSON.stringify(S.slotsUsed),saved:serialize().familiar}));
assert.equal(imported.record.spirit,'undead');assert.equal(imported.record.necroFamiliar,true);assert.deepEqual(imported.record,imported.saved);assert.equal(imported.slots,slotsBefore);assert.match(imported.stats,/不死生物.*放棄一次攻擊.*反應/s);
assert.equal(await familiar.locator('[data-wf-spirit]').count(),0);
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});
const undead=p.locator('[data-psc-kind="familiar"][data-psc-id="zombie|xmm"]');
assert.equal(await undead.count(),1);assert.equal(await undead.locator('[data-psc-op="damage"]').count(),1);
await undead.locator('[data-psc-amount]').fill('3');await undead.locator('[data-psc-op="damage"]').click();
assert.match(await undead.locator('[data-psc-hp-key]').innerText(),/12 \/ 15/);
await p.evaluate(()=>{S.sub=PROG_2024['法師'].subs.findIndex(x=>x.n==='咒法系');renderPlayStatusTab()});
assert.equal(await undead.locator('[data-psc-op="damage"]').count(),0);
assert.match(await undead.innerText(),/不符合/);
assert.equal(await p.evaluate(()=>PlayStatusCreatures5R.adjust(S,'familiar','zombie|xmm','','damage',3)),false);
await setup('法師','死靈系',6);
await p.evaluate(()=>{go(7);renderFinal()});
await familiar.locator('#wfSearch').fill('Owl');
const owlChoice=familiar.locator('[data-wf-choose="owl|xmm"]');
assert.equal(await owlChoice.count(),1);await owlChoice.click();
const owlBefore=await p.evaluate(()=>({familiar:S.familiar,slots:JSON.stringify(S.slotsUsed),hp:window.ZIZI_5R_CREATURES.find(x=>x.id==='owl|xmm').hp}));
assert.equal(owlBefore.familiar.spirit,'fey');
assert.equal(await familiar.locator('[data-wf-spirit]').count(),4);
assert.match(await familiar.innerText(),/放棄一次攻擊.*反應/);
reject=true;await familiar.locator('[data-wf-spirit="undead"]').click();
assert.equal(await p.evaluate(()=>S.familiar.spirit),'fey');
await familiar.locator('[data-wf-spirit="undead"]').click();
assert.equal(await p.evaluate(()=>S.familiar.spirit),'undead');
assert.equal(await p.evaluate(()=>S.familiar.necroFamiliar===true),false);
assert.equal(await p.evaluate(()=>JSON.stringify(S.slotsUsed)),owlBefore.slots);
assert.match(await familiar.innerText(),/不死生物/);
assert.match(await familiar.innerText(),/額外造成 4 點黯蝕傷害.*不增加魔寵生命值/);
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});
const owlCard=p.locator('[data-psc-kind="familiar"][data-psc-id="owl|xmm"]');
assert.equal(await owlCard.locator('[data-psc-op="damage"]').count(),1);
assert.match(await owlCard.locator('[data-psc-hp-key]').innerText(),new RegExp(owlBefore.hp+' / '+owlBefore.hp));
await p.evaluate(()=>{S.sub=PROG_2024['法師'].subs.findIndex(x=>x.n==='咒法系');renderPlayStatusTab()});
assert.equal(await owlCard.locator('[data-psc-op="damage"]').count(),0);
assert.equal(await p.evaluate(()=>PlayStatusCreatures5R.adjust(S,'familiar','owl|xmm','','damage',1)),false);
await p.evaluate(()=>{S.sub=PROG_2024['法師'].subs.findIndex(x=>x.n==='死靈系');go(7);renderFinal()});
await familiar.locator('[data-wf-spirit="fey"]').click();
assert.equal(await p.evaluate(()=>S.familiar.spirit),'fey');
const ruleText=await p.evaluate(()=>Object.fromEntries([['死靈法術',3],['不死僕從',6],['不死強化',14],['屍爆',14]].map(([n,lv])=>[n,resolveFeatureRule2024('法師','死靈系',n,lv)])));
assert.match(ruleText['死靈法術'],/野獸形態.*指定生物類型為不死生物.*不限其生物類型/);
assert.match(ruleText['不死僕從'],/生命值上限與目前生命值.*皆可選擇視同提高一環.*尋獲魔寵屬咒法學派/);
assert.match(ruleText['不死強化'],/任意數量.*死靈學派法術創造或召喚.*長休回復一次/);
assert.match(ruleText['屍爆'],/該名受傷生物的下一個回合開始前不能使用反應.*該不死生物不受你控制.*消耗反應及5環以上法術位/);
await setup('法師','死靈系',14);
const buff=await p.evaluate(()=>{let r=classResources().find(v=>v.k.includes('au-necro-buff'));S.play.resMax[r.k]=99;S.play.res[r.k]=0;renderPlayStatusTab();r=classResources().find(v=>v.k.includes('au-necro-buff'));return {k:r.k,max:r.max,fixed:r.fixedMax,storedMax:S.play.resMax[r.k],rule:r.rule}});
assert.equal(buff.max,1);assert.equal(buff.storedMax,1);assert.equal(buff.fixed,true);
assert.match(buff.rule,/創造或召喚/);
assert.equal(await p.locator('[data-ps-resource='+JSON.stringify(buff.k)+']').count(),1);
console.log('PASS ordinary familiar Undead type, attack exception, source-backed Withering Strike, confirmation, persistence, subclass guard and native death master rule/resource');
await setup('法師','死靈系',2);assert.equal(await necroButton.count(),0);
await setup('法師','咒法系',3);assert.equal(await necroButton.count(),0);
await setup('法師','變化系',10);
const stone=await p.evaluate(()=>{const st=classChoiceStore2024('法師');st.auStoneHolder='自身';st.auStoneBoosts=['火焰抗性','寒冷抗性'];S.play.hp=hpTotal();S.play.thp=3;if(!saveCurrent(true))throw Error('stone fixture');renderPlayStatusTab();return {hp:S.play.hp,thp:S.play.thp};});
const fireButton=p.locator('[data-ps-action="au-stone-resist-damage"][data-ps-damage-type="火焰"]'),coldButton=p.locator('[data-ps-action="au-stone-resist-damage"][data-ps-damage-type="寒冷"]');
assert.equal(await fireButton.count(),1,'currently selected fire resistance must be usable during play');
assert.equal(await coldButton.count(),1,'second current resistance at level 10');
const health=()=>p.evaluate(()=>({hp:S.play.hp,thp:S.play.thp}));
await p.locator('#psHPAmount').fill('9');await fireButton.click();assert.deepEqual(await health(),{hp:stone.hp-1,thp:0},'halve before temporary HP, round down');
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.deepEqual(await health(),{hp:stone.hp-1,thp:0});
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await health(),stone);
await p.locator('#psHPAmount').fill('1');await fireButton.click();assert.deepEqual(await health(),stone,'one resisted damage rounds down to zero');
await fireButton.evaluate(el=>el.dataset.psDamageType='毒素');await p.locator('[data-ps-action="au-stone-resist-damage"][data-ps-damage-type="毒素"]').click();assert.deepEqual(await health(),stone,'reject forged unselected damage type');
await p.evaluate(()=>{classChoiceStore2024('法師').auStoneHolder='他人';renderPlayStatusTab()});assert.equal(await p.locator('[data-ps-action="au-stone-resist-damage"]').count(),0);
await setup('法師','變化系',9);await p.evaluate(()=>{const st=classChoiceStore2024('法師');st.auStoneHolder='自身';st.auStoneBoosts=['火焰抗性','寒冷抗性'];renderPlayStatusTab()});
assert.equal(await p.locator('[data-ps-action="au-stone-resist-damage"]').count(),0,'invalid low-level dual selection fail closed');
for(const [sub,lv,id,eng] of [['變化系',3,'au-trans-alter','Alter Self'],['死靈系',6,'au-necro-animate','Animate Dead']]){
 await setup('法師',sub,lv);
 const a=await p.evaluate(({id,eng})=>{const r=classResources().find(x=>x.k.includes(id)),sp=SPELLS.find(x=>x.eng===eng);S.play.resMax[r.k]=99;S.play.res[r.k]=0;if(!saveCurrent(true))throw Error('fixture');renderPlayStatusTab();return {k:r.k,n:sp.n};},{id,eng});
 const host=p.locator(`[data-ps-resource=${JSON.stringify(a.k)}]`);
 const state=()=>p.evaluate(k=>({used:S.play.res[k],max:S.play.resMax[k],slots:{...S.slotsUsed}}),a.k);
 assert.equal((await state()).max,1,'single daily free cast must not allow inflated resource cap');
 const link=host.locator(`[data-sref=${JSON.stringify(a.n)}]`);
 assert.equal(await link.count(),1,'free cast must link canonical spell card');
 const pageUrl=p.url();await link.click();assert(await p.locator('#spellTip').isVisible());assert.equal(p.url(),pageUrl);await p.keyboard.press('Escape');
 const before=await state();
 assert(await p.evaluate(k=>{const prior=JSON.stringify({p:S.play,slots:S.slotsUsed});return !freeSubclassCastCommit2024(k,1,syncPlayHP(),window.PlayStatusUndo5R,()=>false)&&prior===JSON.stringify({p:S.play,slots:S.slotsUsed})},a.k),"failed save rolls back usage and undo");
 await host.locator('[data-ps-action="res"][data-ps-delta="1"]').click();
 assert.deepEqual(await state(),{...before,used:1},'free cast uses feature instead of slot');
 assert(await host.locator('[data-ps-action="res"][data-ps-delta="1"]').isDisabled(),'second free cast disallowed');
 await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});
 assert.deepEqual(await state(),{...before,used:1});
 await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await state(),before);
 await host.locator('[data-ps-action="res"][data-ps-delta="1"]').click();
 await p.locator('[data-ps-action="rest-short"]').click();await p.locator('#psRestDialog [data-rest-submit]').click();
 await p.waitForFunction(()=>document.querySelector('#psRestDialog')?.textContent?.includes("短休完成"));
 await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await state()).used,1);
 await p.locator('[data-ps-action="rest-long"]').click();await p.waitForFunction(()=>document.querySelector('#psRestDialog')?.textContent?.includes("長休完成"));
 await p.locator('#psRestDialog [data-rest-close]').click();assert.equal((await state()).used,0);
 await setup('法師',sub,lv-1);
 assert.equal(await host.count(),0,'not available before subclass feature level');
}
await setup('法師','咒法系',14);const record=await p.evaluate(()=>{const a=classResources().find(x=>x.k.includes('au-conjurer-transpose')),b=classResources().find(x=>x.k.includes('au-conjurer-double'));S.play.res[a.k]=1;S.play.res[b.k]=1;S.play.resMax[a.k]=99;S.play.resMax[b.k]=99;if(!saveCurrent(true))throw Error('fixture cast');renderPlayStatusTab();return {a:a.k,b:b.k,slot3:playStatusSlots().find(x=>x.level===3).key,slot5:playStatusSlots().find(x=>x.level===5).key}});
const rec=(k)=>p.locator(`[data-ps-resource=${JSON.stringify(k)}]`),get=()=>p.evaluate(r=>({a:S.play.res[r.a],b:S.play.res[r.b],max:S.play.resMax[r.a],s3:S.slotsUsed[r.slot3]||0,s5:S.slotsUsed[r.slot5]||0}),record);
assert.equal((await get()).max,4);assert.equal(await rec(record.b).locator(`option[value=${JSON.stringify(record.slot3)}]`).count(),0);await rec(record.a).locator('[data-au-recharge-slot]').selectOption(record.slot3);await rec(record.a).locator('[data-ps-action="au-recharge"]').click();assert.deepEqual(await get(),{a:0,b:1,max:4,s3:1,s5:0});
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.equal((await get()).s3,1);await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await get(),{a:1,b:1,max:4,s3:0,s5:0});await rec(record.b).locator('[data-au-recharge-slot]').selectOption(record.slot5);await rec(record.b).locator('[data-ps-action="au-recharge"]').click();assert.deepEqual(await get(),{a:1,b:0,max:4,s3:0,s5:1});
await setup('遊蕩者','鬼魅',17);const ghost=await p.evaluate(()=>{const r=classResources().find(x=>x.k.includes('rthw-phantom-soul-trinkets'));S.play.res[r.k]=3;S.play.resMax[r.k]=4;if(!saveCurrent(true))throw Error('ghost fixture');renderPlayStatusTab();return r.k});
const roll=async(label,mode)=>{await p.locator(`[data-sd-label=${JSON.stringify(label)}]`).first().evaluate(el=>el.click());if(mode)await p.locator(`[data-sd-mode=${JSON.stringify(mode)}]`).click({force:true});if(mode)await p.locator(`[data-sd-label=${JSON.stringify(label)}]`).first().evaluate(el=>el.click());return p.evaluate(()=>JSON.parse(localStorage.getItem('dnd5r.shared-dice.v1:2024:'+encodeURIComponent(S.id)))[0])};
assert.match((await roll('體質豁免','normal')).expr,/^2d20kh1/);assert.match((await roll('體質豁免','dis')).expr,/^1d20/);assert.match((await roll('敏捷豁免','normal')).expr,/^1d20/);
await p.evaluate(k=>{S.play.res[k]=4;S.play.hp=0;if(!saveCurrent(true))throw Error('zero fixture');renderPlayStatusTab()},ghost);assert.match((await roll('死亡豁免','normal')).expr,/^1d20/);reject=true;await roll('先攻');assert.equal(await p.evaluate(k=>S.play.res[k],ghost),4);await roll('先攻');assert.equal(await p.evaluate(k=>S.play.res[k],ghost),3);await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.equal(await p.evaluate(k=>S.play.res[k],ghost),3);assert.match((await roll('死亡豁免','normal')).expr,/^2d20kh1/);await setup('戰士','奧術射手',9);let archer=await p.evaluate(()=>{const r=classResources().find(x=>x.k.includes('au-archer-shot'));S.play.res[r.k]=2;S.play.resMax[r.k]=r.max;if(!saveCurrent(true))throw Error('archer fixture');renderPlayStatusTab();return r.k});
await roll('先攻');assert.equal(await p.evaluate(k=>S.play.res[k],archer),2,'below level 10 no restoration');
await setup('戰士','奧術射手',10);archer=await p.evaluate(()=>{const r=classResources().find(x=>x.k.includes('au-archer-shot'));S.play.res[r.k]=2;S.play.resMax[r.k]=r.max;if(!saveCurrent(true))throw Error('archer fixture');renderPlayStatusTab();return r.k});
const initial=await p.evaluate(()=>({hp:S.play.hp,slots:S.slotsUsed}));
await roll('敏捷豁免','normal');assert.equal(await p.evaluate(k=>S.play.res[k],archer),2);
reject=true;await roll('先攻');assert.equal(await p.evaluate(k=>S.play.res[k],archer),2);
await roll('先攻');assert.equal(await p.evaluate(k=>S.play.res[k],archer),1,'native initiative restores one use');
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.equal(await p.evaluate(k=>S.play.res[k],archer),1);
await p.locator('[data-ps-action="undo"]').click();assert.equal(await p.evaluate(k=>S.play.res[k],archer),2);
assert.deepEqual(await p.evaluate(()=>({hp:S.play.hp,slots:S.slotsUsed})),initial);
await setup('法師','惑控系',10);const enchant=await p.evaluate(()=>{
 const r=classResources().find(x=>x.k.includes('au-enchanter-reflect'));
 const charm=SPELLS.find(s=>s.eng==='Charm Person'),missile=SPELLS.find(s=>s.eng==='Magic Missile'),hold=SPELLS.find(s=>s.eng==='Hold Person');
 S.prepared=new Set([charm.n,missile.n,hold.n]);S.play.res[r.k]=1;S.play.resMax[r.k]=99;
 if(!saveCurrent(true))throw Error('enchanter fixture');renderPlayStatusTab();
 return {k:r.k,charm:charm.identifier,missile:missile.identifier,hold:hold.identifier};
});
const ec=rec(enchant.k),evalue=()=>p.evaluate(k=>({used:S.play.res[k],slot:S.slotsUsed.l1||0,hp:S.play.hp}),enchant.k);
assert.equal(await p.evaluate(k=>S.play.resMax[k],enchant.k),1,"fixed maximum cannot be manually inflated");
assert.equal(await ec.locator('[data-au-enchanter-spell]').count(),1,'native Enchanter slot-trigger control missing');
assert.equal(await ec.locator('[data-ps-action="au-enchanter-recorded"]').isDisabled(),true);
await p.locator('[data-ps-action="slot"][data-ps-key="l1"][data-ps-delta="1"]').click();
assert.equal(await ec.locator('option[value='+JSON.stringify(enchant.missile)+']').count(),0,'non-Enchantment excluded');
assert.equal(await ec.locator('option[value='+JSON.stringify(enchant.hold)+']').count(),0,'cannot use a level 2 spell with level 1 slot');
await ec.locator('[data-au-enchanter-spell]').selectOption(enchant.charm);
const old=await evalue();
const rollback=await p.evaluate(spell=>{const before=JSON.stringify({p:S.play,s:S.slotsUsed});const result=enchanterRecordedCommit2024(spell,true,syncPlayHP(),window.PlayStatusUndo5R,()=>false);return !result&&before===JSON.stringify({p:S.play,s:S.slotsUsed});},enchant.charm);
assert(rollback,"save failure preserves resource, slot and receipt");
await ec.locator('[data-ps-action="au-enchanter-recorded"]').click();
assert.deepEqual(await evalue(),old,'unconfirmed cast no mutation');
await ec.locator('[data-au-enchanter-spell]').selectOption(enchant.charm);
await ec.locator('[data-au-enchanter-confirm]').check();await ec.locator('[data-ps-action="au-enchanter-recorded"]').click();
assert.deepEqual(await evalue(),{...old,used:0},'restore resource but no double slot charge');
await p.evaluate(()=>{loadChar(S.id);go(11);renderPlayStatusTab()});assert.equal((await evalue()).used,0);
await p.locator('[data-ps-action="undo"]').click();assert.deepEqual(await evalue(),old);
assert.equal(await ec.locator('[data-ps-action="au-enchanter-recorded"]').isDisabled(),true,'receipt cannot be reused after undo');
await setup('法師','惑控系',9);assert.equal(await p.locator('[data-au-enchanter-spell]').count(),0);

// Actual non-scroll craft recipe: a subclass-only prepared spell is a real entitlement only when confirmed.
async function wandRecipe(flags,independent=false){
 await setup('牧師','奧秘領域',5);
 await p.evaluate(({flags,independent})=>{[S.classConfirmed,S.subConfirmed]=flags;S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.gear.gold={gp:5000};S.gear.items="木雕工具";S.skills=new Set(["奧秘"]);S.bgChoice2024={tool:"木雕工具"};S.cantrips=new Set();S.spellbook=new Set();S.prepared=new Set();const slug=independent?"detect-magic":"magic-missile",sp=spells2024ForMode().find(x=>x.identifier===slug);if(!alwaysPrepared().some(g=>g.n===sp.n))throw Error('domain grant missing');if(independent){if(!sp.cls.includes('C'))throw Error('independent cleric source missing');S.prepared.add(sp.n)}S.gear.professionMaterials24={[independent?"srd52.raw-materials.wand-of-magic-detection":"srd52.raw-materials.wand-of-magic-missiles"]:1};if(!saveCurrent(true))throw Error("craft fixture");go(13)},{flags,independent});
 await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator('[data-hpc-tier="intermediate"]').click();await p.locator("#hpcSearch5R").fill(independent?"Wand of Magic Detection":"Wand of Magic Missiles");return p.locator('[data-hpc-recipe="'+(independent?'srd52.wand-of-magic-detection':'srd52.wand-of-magic-missiles')+'"] [data-hpc-work="start"]');
}
for(const flags of [[true,true],[true,false],[false,true],[false,false]]){const wand=await wandRecipe(flags);assert.equal(await wand.isEnabled(),flags.every(Boolean),'Arcana domain-only Magic Missile grants wand crafting only when confirmed');}
const staleWand=await wandRecipe([true,true]);const oldCraft=await p.evaluate(()=>{S.subConfirmed=false;return JSON.stringify(S.gear)});await staleWand.click();assert.equal(await p.evaluate(()=>JSON.stringify(S.gear)),oldCraft,'stale craft control rechecks known-spell entitlement without consuming materials or starting work');
assert(await (await wandRecipe([true,false],true)).isEnabled(),'independently prepared cleric Detect Magic preserves another wand recipe during subclass preview');
console.log('PASS non-scroll craft source eligibility and stale action recheck');

// Native Mystic spellcasting only after class/subclass confirmation; preview and independent sources remain.
{const failures=[];
if(await p.locator("#sharedDicePanel").isVisible())await p.locator("[data-sd-close]").click();
await p.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetAll();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(c=>c.n==="武僧");S.level=8;S.classLevels={"武僧":8};S.classConfirmed=true;S.sub=PROG_2024["武僧"].subs.findIndex(x=>x.id==="au-2026/warrior-of-mystic-arts");assertFixture();function assertFixture(){if(S.sub<0)throw Error("no subclass")}S.subConfirmed=true;S.sp=SPECIES_2024[0];S.bg=BACKGROUNDS_2024[0];S.base={str:10,dex:16,con:14,int:10,wis:16,cha:10};const n=e=>spells2024ForMode().find(x=>x.eng===e).n;S.cantrips=new Set([n("Fire Bolt")]);S.prepared=new Set([n("Magic Missile")]);S.name="隔離神秘武者角色";if(!saveCurrent(true))throw Error("fixture");go(11);renderPlayStatusTab()});
const projection=()=>p.evaluate(()=>({preview:castInfo()?.type,slots:playStatusSlots().length,profile:playStatusSpellcasting().length,focus:mysticFocusState2024()!==null,spells:playStatusSpellRows5R().picked.filter(x=>x.castChoices?.length).map(x=>({id:x.id,choices:x.castChoices.length})),turn:JSON.stringify(S.play.turn),spent:JSON.stringify(S.slotsUsed)}));
const yes=await projection();if(!yes.slots||!yes.profile||!yes.focus||!yes.spells.length)throw Error("positive missing");
for(const [cc,sc] of [[true,false],[false,true],[false,false]]){await p.evaluate(([cc,sc])=>{S.classConfirmed=cc;S.subConfirmed=sc;renderPlayStatusTab()},[cc,sc]);const actual=await projection();if(actual.preview!=="third"||actual.slots!==0||actual.profile!==0||actual.focus||actual.spells.some(x=>["2024:fire-bolt","2024:magic-missile"].includes(x.id)))failures.push(`${width} unconfirmed ${cc}/${sc}: ${JSON.stringify(actual)}`)}
await p.evaluate(()=>{S.classConfirmed=true;S.subConfirmed=true;S.play.turn={};renderPlayStatusTab()});
const card=p.locator('[data-ps-action-spell="2024:fire-bolt"]');await card.locator('summary').evaluate(e=>e.scrollIntoView({block:'center'}));await card.locator('summary').click();await card.locator('[data-ps-cast-source]').selectOption('cantrip');await card.locator('[data-ps-cast-confirm]').check();await p.evaluate(()=>S.subConfirmed=false);const prev=await projection();await card.locator('[data-ps-cast-record]').click();const next=await projection();if(prev.turn!==next.turn||prev.spent!==next.spent)failures.push(`${width} stale cantrip mutated state`);await p.evaluate(()=>{S.classConfirmed=true;S.subConfirmed=true;renderPlayStatusTab()});const restored=await projection();if(restored.slots!==yes.slots||restored.profile!==yes.profile||!restored.spells.some(x=>x.id==="2024:fire-bolt")||!restored.spells.some(x=>x.id==="2024:magic-missile"))failures.push(`${width} confirmed selections not restored`);
// Stale slot action must not consume a stored spell slot or main action.
await p.evaluate(()=>{S.play.turn={};renderPlayStatusTab()});const slotCard=p.locator('[data-ps-action-spell="2024:magic-missile"]');await slotCard.locator('summary').evaluate(e=>e.scrollIntoView({block:'center'}));await slotCard.locator('summary').click();await slotCard.locator('[data-ps-cast-source]').selectOption('slot:l1');await slotCard.locator('[data-ps-cast-confirm]').check();await p.evaluate(()=>S.subConfirmed=false);const slotBefore=await projection();await slotCard.locator('[data-ps-cast-record]').click();const slotAfter=await projection();if(slotBefore.turn!==slotAfter.turn||slotBefore.spent!==slotAfter.spent)failures.push(`${width} stale slot cast mutated state`);
// Same cantrip independently granted by high elf must survive the preview guard.
await p.evaluate(()=>{S.sp=SPECIES_2024.find(x=>x.n==="精靈");S.spConfirmed=true;S.speciesChoicesConfirmed=true;S.spChoices={eLine:"高等精靈",highElfCantrip:spells2024ForMode().find(x=>x.eng==="Fire Bolt").n};renderPlayStatusTab()});const elf=await projection();if(!elf.spells.some(x=>x.id==="2024:fire-bolt")||elf.spells.some(x=>x.id==="2024:magic-missile")||elf.slots!==0)failures.push(`${width} independent species spell projection: ${JSON.stringify(elf)}`);
// Actual wand recipe uses the ordinary Mystic prepared spell; a preview cannot satisfy it.
await p.evaluate(()=>{S.sp=SPECIES_2024[0];S.spConfirmed=false;S.spChoices={};S.classConfirmed=true;S.subConfirmed=true;S.bg=BACKGROUNDS.find(b=>b.n==="工匠");S.gear.gold={gp:5000};S.gear.items="木雕工具";S.skills=new Set(["奧秘"]);S.bgChoice2024={tool:"木雕工具"};S.gear.professionMaterials24={"srd52.raw-materials.wand-of-magic-missiles":1};if(!saveCurrent(true))throw Error("craft fixture");go(13)});await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator('[data-hpc-tier="intermediate"]').click();await p.locator("#hpcSearch5R").fill("Wand of Magic Missiles");const wand=p.locator('[data-hpc-recipe="srd52.wand-of-magic-missiles"] [data-hpc-work="start"]');if(!await wand.isEnabled())failures.push(`${width} confirmed Mystic wand fixture not eligible`);else{const gear=await p.evaluate(()=>{S.subConfirmed=false;return JSON.stringify(S.gear)});await wand.click();if(gear!==await p.evaluate(()=>JSON.stringify(S.gear)))failures.push(`${width} stale Mystic wand started`)}
assert.deepEqual(failures,[],"Mystic preview cannot grant spellcasting or crafting");console.log("PASS Mystic qualification, stale casts, independent species source, and crafting");}

// Confirmed Arcana Unearthed passive modifiers, independent sources and stale damage dispatch.
{const failures=[];
if(await p.locator("#sharedDicePanel").isVisible())await p.locator("[data-sd-close]").click();
await setup("法師","變化系",10);
await p.evaluate(()=>{const st=classChoiceStore2024("法師");st.auStoneHolder="自身";st.auStoneBoosts=["速度＋10呎","火焰抗性"];S.play.hp=hpTotal();S.play.thp=0;renderPlayStatusTab()});
const snapshot=()=>p.evaluate(()=>({speed:speedInfo().rows.some(x=>x.l.includes("變化石")),con:extraSaveProfs().includes("con"),res:auStoneResistanceTypes2024(),holder:S.classChoices2024["法師"].auStoneHolder,boosts:S.classChoices2024["法師"].auStoneBoosts,hp:S.play.hp}));
for(const flags of [[true,true],[true,false],[false,true],[false,false]]){await p.evaluate(([cc,sc])=>{[S.classConfirmed,S.subConfirmed]=[cc,sc];renderPlayStatusTab()},flags);const v=await snapshot(),yes=flags.every(Boolean);if(v.speed!==yes||v.con!==yes||v.res.includes("火焰")!==yes||v.holder!=="自身"||v.boosts.length!==2)failures.push({width,kind:"stone",flags,v})}
await p.evaluate(()=>{S.classConfirmed=true;S.subConfirmed=true;renderPlayStatusTab()});const stone=p.locator('[data-ps-action="au-stone-resist-damage"][data-ps-damage-type="火焰"]');assert.equal(await stone.count(),1);await p.locator("#psHPAmount").fill("9");await p.evaluate(()=>S.classConfirmed=false);const beforeStone=await snapshot();await stone.evaluate(e=>e.scrollIntoView({block:"center"}));await stone.click();if((await snapshot()).hp!==beforeStone.hp)failures.push({width,kind:"stale stone"});
await p.evaluate(()=>{S.asi[4]={t:"feat",feat:"堅韌不拔",featAb:"con"};S.classConfirmed=true;S.subConfirmed=false;renderPlayStatusTab()});const independent=await p.evaluate(()=>({con:saveProfSet().has("con"),stone:auStoneOwn(),boosts:S.classChoices2024["法師"].auStoneBoosts}));if(!independent.con||independent.stone||independent.boosts.length!==2)failures.push({width,kind:"independent feat",independent});
await setup("法師","惑控系",10);await p.evaluate(()=>{S.skills=new Set(["說服"]);classChoiceStore2024("法師").auEnchanterSkill="說服";renderPlayStatusTab()});
const rollButton=p.locator('[data-ps-skill-key="說服"] [data-sd-expr]');
for(const flags of [[true,true],[true,false],[false,true],[false,false],[true,true],[true,false]]){await p.evaluate(([cc,sc])=>{[S.classConfirmed,S.subConfirmed]=[cc,sc];renderPlayStatusTab()},flags);const v=await p.evaluate(()=>({detail:skillCheckDetails(SKILLS.find(x=>x.n==="說服")),choice:S.classChoices2024["法師"].auEnchanterSkill}));const expected=flags.every(Boolean)?4:0,bonus=v.detail.parts.find(x=>x.label==="迷人魅力")?.amount??0;const expr=await rollButton.getAttribute("data-sd-expr");if(bonus!==expected||expr!=="1d20+"+v.detail.total||!v.detail.trained||v.choice!=="說服")failures.push({width,kind:"enchanter",flags,v,expr})}
await p.locator("#psSkills > summary").evaluate(e=>e.scrollIntoView({block:"center"}));await p.locator("#psSkills > summary").click();await rollButton.evaluate(e=>e.scrollIntoView({block:"center"}));const expectedRoll=await rollButton.getAttribute("data-sd-expr");await rollButton.click();const actualRoll=await p.locator("#sharedDicePanel .sd-result").first().locator("small").innerText();assert(actualRoll.startsWith(expectedRoll+"："),"actual native skill roll uses corrected bonus");await p.locator("[data-sd-close]").click();
assert.deepEqual(failures,[],"unconfirmed expansion passive modifiers must not apply");console.log("PASS confirmed transmuter passive, stale damage, independent Resilient, and native enchanter skill roll");}

// Actual native saving throws and initiative receipt must respect both confirmation flags.
{await setup("遊蕩者","鬼魅",17);
const soulKey=await p.evaluate(()=>{S.play.hp=hpTotal();return phantomSoulHeld2024().k});
const selectedPhantom=await p.evaluate(()=>S.sub);
for(const flags of [[true,true],[true,false],[false,true],[false,false]]){
 await p.evaluate(([cc,sc,k])=>{S.play.resMax[k]=4;S.play.res[k]=2;S.classConfirmed=cc;S.subConfirmed=sc;renderPlayStatusTab()},[...flags,soulKey]);
 const yes=flags.every(Boolean),v=await p.evaluate(k=>({held:phantomSoulHeld2024()?.held??null,mode:expansionDiceMode2024("體質豁免","normal"),cancel:expansionDiceMode2024("體質豁免","dis"),death:expansionDiceMode2024("死亡豁免","normal"),used:S.play.res[k],cap:S.play.resMax[k],sub:S.sub}),soulKey);
 assert.deepEqual(v,{held:yes?2:null,mode:yes?"adv":"normal",cancel:yes?"normal":"dis",death:yes?"adv":"normal",used:2,cap:4,sub:selectedPhantom});
 const saveRoll=p.locator('[data-sd-label="體質豁免"]').first();await saveRoll.evaluate(e=>e.scrollIntoView({block:"center"}));await saveRoll.click();
 const receipt=await p.locator("#sharedDicePanel .sd-result").first().locator("small").innerText();assert(receipt.startsWith(yes?"2d20kh1":"1d20"));await p.locator("[data-sd-close]").click();
}
for(const yes of [false,true]){
 await p.evaluate(k=>{S.classConfirmed=true;S.subConfirmed=true;S.play.resMax[k]=4;S.play.res[k]=4;go(7);renderFinal()},soulKey);
 const init=p.locator('[data-sd-label="先攻"]:visible').first();assert.equal(await init.count(),1);await init.evaluate(e=>e.scrollIntoView({block:"center"}));if(!yes)await p.evaluate(()=>S.classConfirmed=false);
 await init.click();assert.equal(await p.evaluate(k=>S.play.res[k],soulKey),yes?3:4);await p.locator("[data-sd-close]").click();
}
console.log("PASS Phantom confirmed passive native save and initiative recovery; retained soul records");}

assert.deepEqual(errors,[]);console.log('PASS',width,'Conjurer paid recharge, fixed cap, undo and persistence; Phantom save advantage, Archer initiative and Enchanter verified slot-trigger, Necromancer/Transmuter free cast links, persistence and rollback');await p.close();}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exit(1)});
