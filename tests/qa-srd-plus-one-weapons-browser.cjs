"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
try{for(const width of [390,1440]){
const c=await b.newContext({viewport:{width,height:900}}),p=await c.newPage(),errors=[],dialogs=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>{dialogs.push(d.message());return d.accept()});p.setDefaultTimeout(30000);await p.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof serialize==="function"&&!!window.SRD52PlusOneWeapons);
const initial=await p.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="戰士");S.classConfirmed=true;S.classLevels={"戰士":1};S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS.find(b=>b.n==="工匠");for(const a of ABILITIES)S.base[a.k]=12;S.base.str=16;S.base.dex=14;S.bgChoice2024={tool:"鐵匠工具"};S.skills=new Set(["奧秘"]);S.gear.items="鐵匠工具";S.gear.gold={gp:500};if(!saveCurrent(true))throw Error("fixture");go(13);return {gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases)}});
await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator('[data-hpc-tier="intermediate"]').click();await p.locator("#hpcSearch5R").fill("+1 Longsword");const card=p.locator('[data-hpc-recipe="srd52.weapon-plus-1-longsword"]');
assert.match(await card.innerText(),/80/);assert.match(await card.innerText(),/200 GP/);assert.match(await card.innerText(),/15 GP/);
for(const id of ["srd52.raw-materials.weapon-plus-1","srd52.paid-base.weapon-plus-1-longsword"]){await card.locator('[data-hpc-material-link="'+id+'"]').click();await p.locator('[data-hpc-material="'+id+'"] [data-hpc-add]').click();await p.locator("[data-hpc-return]").click()}
assert(dialogs.some(d=>/基底武器另行全價購得/.test(d)));
await card.locator('[data-hpc-work="start"]').click();await card.locator("[data-hpc-log-hours]").fill("80");await card.locator('[data-hpc-work="hours"]').click();await card.locator('[data-hpc-craft="srd52.weapon-plus-1-longsword"]').click();
const state=await p.evaluate(()=>({gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases),stock:S.gear.professionMaterials24,magic:S.gear.magicItems,history:S.gear.professionCraftHistory24}));
assert.equal(state.gold,initial.gold);assert.equal(state.weapons,initial.weapons);assert.equal(state.purchases,initial.purchases);assert.deepEqual(state.stock,{});assert(state.magic.some(x=>x.id==="weapon-plus-1-longsword|srd52"&&x.qty===1));assert.equal(await p.evaluate(()=>deserialize(serialize()).ok),true);
await p.evaluate(()=>{loadChar(S.id);go(7);renderFinal()});
const editor=p.locator('[data-magic-copy-editor="weapon-plus-1-longsword|srd52"]');await editor.evaluate(e=>{for(let x=e;x;x=x.parentElement)if(x.tagName==="DETAILS")x.open=true});await editor.locator('[data-inv-field="worn"]').check();await editor.locator("[data-inv-save-copy]").click();
const vals=await p.evaluate(()=>{const base=weaponLine("長劍"),x=MagicItemImport5R.configuredWeaponLines(S,weaponLine).find(x=>x.magicId==="weapon-plus-1-longsword|srd52");return{base,x,weight:MagicItemImport5R.copyDetails(S,x.magicId,0).weightLb}});
assert.equal(vals.x.atk,vals.base.atk+1);assert.match(vals.x.dmg,new RegExp("1d8\\+"+(vals.base.ab+1)));assert.match(vals.x.vers,new RegExp("1d10\\+"+(vals.base.ab+1)));assert.equal(vals.weight,3);
await p.evaluate(()=>{if(!saveCurrent(true))throw Error("save");loadChar(S.id);go(11)});
assert.equal(await p.evaluate(()=>MagicItemImport5R.configuredWeaponLines(S,weaponLine).find(x=>x.magicId==="weapon-plus-1-longsword|srd52").atk),vals.x.atk);
assert.match(await p.locator("body").innerText(),/長劍 \+1/);
const activeWeapon=p.locator("[data-ps-action-weapon]").filter({hasText:"長劍 +1"}).filter({hasText:"攻擊動作"});
assert.equal(await activeWeapon.count(),1);
const attackFormula="1d20+"+vals.x.atk,normalFormula="1d8+"+(vals.base.ab+1),critFormula="2d8+"+(vals.base.ab+1);
const diePanel=p.locator("#sharedDicePanel");
async function verifyRoll(card,formula){
 const btn=card.locator('button[data-sd-expr="'+formula+'"]');
 assert.equal(await btn.count(),1,"native shared dice formula "+formula);
 const before=await p.evaluate(()=>JSON.stringify({gear:S.gear,play:S.play}));
 await btn.click();await diePanel.waitFor({state:"visible"});
 const receipt=diePanel.locator(".sd-result").first();await receipt.waitFor({state:"visible"});
 assert((await receipt.locator("small").innerText()).replace(/\s/g,"").startsWith(formula),"actual roll receipt formula "+formula);
 assert(Number.isFinite(Number(await receipt.locator("b").innerText())));
 await diePanel.locator("[data-sd-close]").click();
 assert.equal(await p.evaluate(()=>JSON.stringify({gear:S.gear,play:S.play})),before,"roll leaves shared gear and resource State intact");
}
await verifyRoll(activeWeapon,attackFormula);await verifyRoll(activeWeapon,normalFormula);await verifyRoll(activeWeapon,critFormula);
await p.evaluate(()=>{S.gear.weapons=["短劍"];S.mastery=new Set(["匕首"]);const id="weapon-plus-1-dagger|srd52";if(!MagicItemImport5R.add(S,id).ok||!MagicItemImport5R.setCopyDetails(S,id,0,{worn:true}).ok)throw Error("fixture: +1 dagger");renderPlayStatusTab()});
const nick=p.locator("[data-ps-action-weapon]").filter({hasText:"匕首 +1"}).filter({hasText:"迅捷（輕型額外攻擊）"});
assert.equal(await nick.count(),1,"native Nick extra attack");
await verifyRoll(nick,"1d4+1");await verifyRoll(nick,"2d4+1");
const matrix=await p.evaluate(()=>{
 const previous=JSON.parse(JSON.stringify(S.gear));const out=[];
 for(const desc of window.SRD52PlusOneWeapons.rows){
  S.gear.magicItems=[];S.gear.magicItemDetails={};S.gear.magicAttuned=[];
  const base=weaponLine(desc.baseName),item=ZIZI_5R_MAGIC_ITEMS.find(x=>x.id===desc.id);
  if(!base||!item||!MagicItemImport5R.add(S,desc.id).ok||!MagicItemImport5R.setCopyDetails(S,desc.id,0,{worn:true}).ok)throw Error(desc.id);
  const all=MagicItemImport5R.configuredWeaponLines(S,weaponLine),line=all[0],d=base.w[2].match(/^(\d+d\d+|\d+)\s*(\S+)$/);
  const n=base.ab+1,modifier=n>0?"+"+n:n<0?String(n):"";
  out.push({id:desc.id,valid:all.length===1&&line.atk===base.atk+1&&line.dmg===d[1]+modifier+" "+d[2]&&line.mastery===base.mastery&&line.w[3]===base.w[3]&&line.bonus===1&&ShopMarket5R.quote(item).cp===40000+SHOP_WEAPON_PRICE[desc.baseName]&&MagicItemImport5R.copyDetails(S,desc.id,0).weightLb===desc.weightLb});
 }
 S.gear=previous;renderPlayStatusTab();return out;
});
assert.equal(matrix.length,31);assert.equal(new Set(matrix.map(x=>x.id)).size,31);assert.deepEqual(matrix.filter(x=>!x.valid),[],"actual base metadata, native weapon calculator, exact shop price, and weight for all 31");

assert.deepEqual(errors,[]);console.log("PASS browser",width,"actual craft → reload → equip → native +1 attack and damage, paid base ledger, play card");await c.close()
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exit(1)});
