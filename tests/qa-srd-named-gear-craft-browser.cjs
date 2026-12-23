"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/index.html?view=creator",b=await chromium.launch({headless:true,...(process.env.QA_CHROMIUM?{executablePath:process.env.QA_CHROMIUM,args:["--no-sandbox"]}:{})});
try{for(const width of [390,1440]){
const c=await b.newContext({viewport:{width,height:900}}),p=await c.newPage(),errors=[],dialogs=[];p.on("pageerror",e=>errors.push(e.message));let declinePaid=false;p.on("dialog",d=>{dialogs.push(d.message());if(declinePaid){declinePaid=false;return d.dismiss()}return d.accept()});p.setDefaultTimeout(30000);await p.route("**/*",r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof serialize==="function"&&!!window.SRD52PlusOneWeapons);
const initial=await p.evaluate(()=>{for(const id of ["rulesetModal","firstVisitModal","rosterModal"])document.getElementById(id)?.classList.remove("open");resetState();S.ruleset="2024";syncRulesetUI();S.cls=CLASSES.find(x=>x.n==="戰士");S.classConfirmed=true;S.classLevels={"戰士":1};S.sp=SPECIES.find(x=>x.n==="人類")||SPECIES[0];S.bg=BACKGROUNDS.find(b=>b.n==="工匠");for(const a of ABILITIES)S.base[a.k]=12;S.base.str=16;S.base.dex=14;S.bgChoice2024={tool:"鐵匠工具"};S.skills=new Set(["奧秘"]);S.gear.items="鐵匠工具";S.gear.gold={gp:500};if(!saveCurrent(true))throw Error("fixture");go(13);return {gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases)}});

const cases=[["dagger-of-venom","淬毒匕首","Dagger of Venom","匕首","鐵匠工具",400,2000,2,1,false],["mace-of-smiting","打擊之錘","Mace of Smiting","釘頭錘","鐵匠工具",400,2000,5,1,false],["staff-of-striking","強襲法杖","Staff of Striking","木杖","木雕工具",1000,20000,.2,3,true],["staff-of-thunder-and-lightning","雷霆法杖","Staff of Thunder and Lightning","木杖","木雕工具",1000,20000,.2,2,true]];
for(const [slug,name,search,base,tool,hours,raw,baseGp,bonus,attuned] of cases){
 const id="srd52."+slug,itemId=slug+"|xdmg";
 await p.evaluate(tool=>{S.bgChoice2024={tool};S.gear.items=tool;if(!saveCurrent(true))throw Error("tool save");go(13)},tool);
 await p.getByRole("button",{name:"製作配方",exact:true}).click();await p.locator('[data-hpc-tier="advanced"]').click();await p.locator("#hpcSearch5R").fill(search);const card=p.locator('[data-hpc-recipe="'+id+'"]');
 assert((await card.innerText()).includes(String(raw)+" GP"));
 for(const mid of ["srd52.raw-materials."+slug,"srd52.paid-base."+slug]){await card.locator('[data-hpc-material-link="'+mid+'"]').click();const add=p.locator('[data-hpc-material="'+mid+'"] [data-hpc-add]');if(mid.includes("paid-base")){declinePaid=true;await add.click();assert.match(dialogs.at(-1),/基底武器另行全價購得/);assert.equal(await p.evaluate(mid=>S.gear.professionMaterials24[mid]||0,mid),0)}await add.click();if(mid.includes("paid-base"))assert.match(dialogs.at(-1),/基底武器另行全價購得/);await p.locator("[data-hpc-return]").click()}
 assert(dialogs.some(d=>/基底武器另行全價購得/.test(d)));
 await card.locator('[data-hpc-work="start"]').click();await card.locator("[data-hpc-log-hours]").fill(String(hours));await card.locator('[data-hpc-work="hours"]').click();await card.locator('[data-hpc-craft="'+id+'"]').click();
 const state=await p.evaluate(()=>({gold:moneyCp(),weapons:JSON.stringify(S.gear.weapons),purchases:JSON.stringify(S.gear.purchases),stock:S.gear.professionMaterials24,magic:S.gear.magicItems}));assert.equal(state.gold,initial.gold);assert.equal(state.weapons,initial.weapons);assert.equal(state.purchases,initial.purchases);assert.deepEqual(state.stock,{});assert(state.magic.some(x=>x.id===itemId&&x.qty===1));
 await p.evaluate(()=>{loadChar(S.id);go(7);renderFinal()});
 const editor=p.locator('[data-magic-copy-editor="'+itemId+'"]');const reveal=()=>editor.evaluate(e=>{for(let x=e;x;x=x.parentElement)if(x.tagName==="DETAILS")x.open=true});await reveal();await editor.locator('[data-inv-field="worn"]').check();await editor.locator("[data-inv-save-copy]").click();
 if(attuned){
  assert.equal(await p.evaluate(id=>MagicItemImport5R.configuredWeaponLines(S,weaponLine).filter(x=>x.magicId===id).length,itemId),0);
  await reveal();await p.locator('[data-magic-owned-id="'+itemId+'"] button[data-magic-attune]').click();
 }
 const vals=await p.evaluate(({base,id})=>({base:weaponLine(base),x:MagicItemImport5R.configuredWeaponLines(S,weaponLine).find(x=>x.magicId===id)}),{base,id:itemId});
 assert(vals.x,slug);assert.equal(vals.x.atk,vals.base.atk+bonus);assert.equal(vals.x.bonus,bonus);
 const die=vals.x.die,modifier=vals.base.ab+bonus;
 assert.equal(vals.x.dmg,die+"+"+modifier+" "+vals.x.type);
 await p.evaluate(()=>{if(!saveCurrent(true))throw Error("save");loadChar(S.id);go(11)});
 const active=p.locator("[data-ps-action-weapon]").filter({hasText:name}).filter({hasText:"攻擊動作"});assert.equal(await active.count(),1);
 const diePanel=p.locator("#sharedDicePanel");for(const formula of ["1d20+"+vals.x.atk,die+"+"+modifier]){const btn=active.locator('button[data-sd-expr="'+formula+'"]');assert.equal(await btn.count(),1);await btn.click();await diePanel.waitFor({state:"visible"});const receipt=diePanel.locator(".sd-result").first();await receipt.waitFor({state:"visible"});assert((await receipt.locator("small").innerText()).replace(/\s/g,"").startsWith(formula));await diePanel.locator("[data-sd-close]").click()}
}
assert.deepEqual(errors,[]);console.log("PASS",width,"four named magic weapons/staves craft, paid base, save, wear, attune and actual dice");await c.close();
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exit(1)});
