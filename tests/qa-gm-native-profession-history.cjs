const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=process.env.QA_GM_NATIVE_ROOT||path.resolve(__dirname,'..');
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/legacy-wizard.json'),'utf8')).save;
const nonce='0123456789abcdef0123456789abcdef';
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
let raw='';
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 if(u.pathname==='/qa-gm-parent.html'){const compact=u.searchParams.get('compact')==='1'?'&gm-summary=1':'';
  res.writeHead(200,{'content-type':types['.html']});
  return res.end('<!doctype html><meta charset=utf-8><div id="status"></div><iframe id="f" sandbox="allow-scripts" style="width:100%;height:90vh" src="/index.html?view=sheet&gm-native='+nonce+compact+'"></iframe><script>const nonce='+JSON.stringify(nonce)+',raw='+JSON.stringify(raw)+',f=document.getElementById("f"),status=document.getElementById("status");addEventListener("message",e=>{if(e.source!==f.contentWindow||e.data?.nonce!==nonce)return;if(e.data.type==="gm-native-ready")f.contentWindow.postMessage({type:"gm-native-snapshot",nonce,raw},"*");if(e.data.type==="gm-native-rendered")status.dataset.rendered="1";if(e.data.type==="gm-native-failed")status.dataset.failed="1"});</script>');
 }
 const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(!file.startsWith(path.resolve(root)+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end('not found')}
 res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(file).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
 const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch(process.env.QA_BROWSER?{headless:true,executablePath:process.env.QA_BROWSER,args:['--no-sandbox']}:{headless:true});
  const pageFor=async(viewport={width:390,height:900})=>{const context=await browser.newContext({viewport});await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());return context.newPage()};
  const seed=await pageFor({width:1440,height:900});
  await seed.goto(base+'/index.html');await seed.waitForFunction(()=>typeof window.serialize==='function');
  raw=await seed.evaluate(f=>{
   if(!deserialize({...f,v:10,id:'qa-gm-profession-history',meta:{...f.meta,name:'QA GM Craft'}}).ok)throw Error('fixture invalid');
   S.houseP0={profile:window.HouseRulesP0.PROFILE,groups:null,choice:null,hp:{}};
   S.hpRolls={};S.hpRollsByClass={};S.step=7;renderFinal();
   S.gear={...S.gear,professionMaterials24:{'house.mat.moonmoss':3},professionWork24:{'house.recipe.potion-climbing':3},professionHistory24:[{recipeId:'kcg107.alchemy.potion.potion-of-healing',hours:2,quantity:1}]};
   if(!window.HouseRulesP0.professionGearModeOk(S.gear,{ruleset:S.ruleset,profile:S.houseP0.profile}))throw Error('craft fixture invalid');
   return JSON.stringify(serialize());
  },fixture);
  const v=JSON.parse(raw);assert.equal(v.v,12);assert.equal(v.gear.professionMaterials24['house.mat.moonmoss'],3);await seed.close();
  const page=await pageFor(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/qa-gm-parent.html');
  await page.waitForFunction(()=>document.getElementById('status').dataset.rendered==='1'||document.getElementById('status').dataset.failed==='1',null,{timeout:35000});
  assert.equal(await page.locator('#status').getAttribute('data-failed'),null,'valid v12 snapshot renders in real opaque GM iframe');
  const frame=page.frames().find(f=>f.url().includes('gm-native='+nonce));assert(frame);
  const sheet=frame.locator('[data-house-profession-sheet]');assert.equal(await sheet.count(),1);
  const visible=await sheet.innerText();console.log('REAL_GM_READONLY_PROFESSION',JSON.stringify(visible));
  assert.match(visible,/月光苔\s*×\s*3/,'current stock remains visible');
  assert.equal(await frame.evaluate(()=>{try{void localStorage.length;return 'accessible'}catch(e){return e.name}}),'SecurityError');
  const original=await frame.evaluate(()=>JSON.stringify(serialize().gear));
  assert.match(visible,/攀爬藥水[^\n]*3\s*\/\s*8/,'in-progress craft and recorded hours missing from GM native sheet');
  assert.match(visible,/治療藥水[^\n]*×\s*1[^\n]*2\s*小時/,'completed craft receipt missing from GM native sheet');
  assert.equal(await frame.locator('[data-house-profession-sheet] button,[data-house-profession-sheet] input').count(),0,'GM craft display may never create mutation controls');
  assert.equal(await frame.evaluate(()=>JSON.stringify(serialize().gear)),original,'view does not modify materials or records');
  for(const width of [320,390,1440]){
   await page.setViewportSize({width,height:900});
   const v=await sheet.locator('[data-gm-profession-work]').evaluate(e=>{const r=e.getBoundingClientRect();return {overflow:e.scrollWidth-e.clientWidth,width:r.width}});
   assert(v.width>0&&v.overflow<=1,'work display stays within '+width+'px frame');
  }
  const compact=await pageFor();
  await compact.goto(base+'/qa-gm-parent.html?compact=1');
  await compact.waitForFunction(()=>document.getElementById('status').dataset.rendered==='1'||document.getElementById('status').dataset.failed==='1');
  assert.equal(await compact.locator('#status').getAttribute('data-failed'),null);
  const cframe=compact.frames().find(f=>f.url().includes('gm-native='+nonce));assert(cframe);
  assert.equal(await cframe.locator('[data-gm-profession-work]').count(),0,'compact GM roster must not expand history');await compact.close();
  const native=await pageFor();await native.goto(base+'/index.html');await native.waitForFunction(()=>typeof window.serialize==='function');
  const player=await native.evaluate(saved=>{const r=deserialize(JSON.parse(saved));if(!r.ok)throw Error('player snapshot invalid');S.step=7;renderFinal();return {work:document.querySelectorAll('[data-gm-profession-work]').length,gear:JSON.stringify(serialize().gear)}},raw);
  assert.equal(player.work,0,'ordinary player card must remain unchanged');assert.equal(player.gear,original);
  await native.close();

  // Standard 2024 recipes are stored in the same canonical native Save fields,
  // but are not house life skills. Verify the full native GM snapshot separately.
  const officialSeed=await pageFor({width:1440,height:900});
  await officialSeed.goto(base+'/index.html');await officialSeed.waitForFunction(()=>typeof window.serialize==='function');
  const official=await officialSeed.evaluate(f=>{
   if(!deserialize({...f,v:10,id:'qa-gm-official-craft',meta:{...f.meta,name:'QA Official Craft'}}).ok)throw Error('official fixture invalid');
   const api=window.HouseRulesP0,work=api.professionOfficialRecipes.find(r=>r.id==='srd52.potion-of-healing'),done=api.professionOfficialRecipes.find(r=>r.id==='srd52.antitoxin'),mat=api.professionOfficialMaterials.find(m=>m.id===work.ingredients[0].id);
   if(houseP0Enabled()||S.ruleset!=='2024')throw Error('wrong mode');
   S.gear={...S.gear,professionMaterials24:{[mat.id]:3},professionWork24:{[work.id]:3},professionHistory24:[{recipeId:done.id,hours:done.hours,quantity:1}]};
   if(!api.professionGearModeOk(S.gear,{ruleset:S.ruleset,profile:null}))throw Error('official craft fixture invalid');
   return {raw:JSON.stringify(serialize()),mat:mat.name,work:work.name,workHours:work.hours,done:done.name,doneHours:done.hours};
  },fixture);await officialSeed.close();
  raw=official.raw;assert.equal(JSON.parse(raw).v,10);assert.equal(JSON.parse(raw).ruleset,'2024');
  const officialPage=await pageFor();await officialPage.goto(base+'/qa-gm-parent.html');
  await officialPage.waitForFunction(()=>document.getElementById('status').dataset.rendered==='1'||document.getElementById('status').dataset.failed==='1',null,{timeout:35000});
  assert.equal(await officialPage.locator('#status').getAttribute('data-failed'),null,'valid standard 2024 native snapshot renders');
  const oframe=officialPage.frames().find(f=>f.url().includes('gm-native='+nonce));assert(oframe);
  assert.equal(await oframe.locator('[data-house-profession-sheet]').count(),0,'never present house life skills to standard 2024');
  const officialView=oframe.locator('[data-gm-official-craft-sheet]');
  assert.equal(await officialView.count(),1,'standard 2024 native GM sheet missing official crafting history');
  const ov=await officialView.innerText();console.log('OFFICIAL_GM_CRAFT_READONLY',JSON.stringify(ov));
  assert(ov.includes(official.mat+' ×3'));assert(ov.includes(official.work+'｜3 / '+official.workHours+' 小時'));
  assert(ov.includes(official.done+'｜')&&ov.includes('×1｜'+official.doneHours+' 小時'));
  assert.equal(await officialView.locator('button,input').count(),0);assert.deepEqual(await oframe.evaluate(()=>JSON.parse(JSON.stringify(serialize().gear))),JSON.parse(raw).gear);
  for(const width of [320,390,1440]){await officialPage.setViewportSize({width,height:900});assert(await officialView.evaluate(e=>e.clientWidth>0&&e.scrollWidth<=e.clientWidth+1),'official GM overflow '+width)}
  await officialPage.close();
  const officialCompact=await pageFor();await officialCompact.goto(base+'/qa-gm-parent.html?compact=1');
  await officialCompact.waitForFunction(()=>document.getElementById('status').dataset.rendered==='1'||document.getElementById('status').dataset.failed==='1');
  assert.equal(await officialCompact.locator('#status').getAttribute('data-failed'),null);
  assert.equal(await officialCompact.frames().find(f=>f.url().includes('gm-native='+nonce)).locator('[data-gm-official-craft-sheet]').count(),0);await officialCompact.close();
  const ordinaryOfficial=await pageFor();await ordinaryOfficial.goto(base+'/index.html');await ordinaryOfficial.waitForFunction(()=>typeof window.serialize==='function');
  const oplayer=await ordinaryOfficial.evaluate(saved=>{if(!deserialize(JSON.parse(saved)).ok)throw Error('official player snapshot invalid');S.step=7;renderFinal();return {count:document.querySelectorAll('[data-gm-official-craft-sheet]').length,gear:JSON.parse(JSON.stringify(serialize().gear))}},raw);
  assert.equal(oplayer.count,0);assert.deepEqual(oplayer.gear,JSON.parse(raw).gear);await ordinaryOfficial.close();
  assert.deepEqual(errors,[]);console.log('GM_NATIVE_PROFESSION_READONLY_PASS 320/390/1440, compact and player isolation');
 }catch(e){console.error(e.stack);process.exitCode=1}
 finally{if(browser)await browser.close();server.close()}
});
