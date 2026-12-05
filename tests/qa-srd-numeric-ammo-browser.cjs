"use strict";
/* Human-equivalent local browser acceptance: no direct go() or state changes. */
const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium}=require("playwright");

const fs=require("node:fs"),http=require("node:http");
const worktree=path.resolve(__dirname,"..");
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".pdf":"application/pdf",".woff2":"font/woff2",".xlsx":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"};
const server=http.createServer((req,res)=>{const p=path.resolve(worktree,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));const rel=path.relative(worktree,p);if(rel.startsWith("..")||path.isAbsolute(rel)){res.writeHead(403).end();return}fs.readFile(p,(e,d)=>{if(e){res.writeHead(404).end();return}res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"}).end(d)})});
let base;

(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));base=process.env.QA_BASE||"http://127.0.0.1:"+server.address().port+"/";
 const browser=await chromium.launch({headless:true,...(process.platform==="win32"?{channel:"chrome"}:{})});
 const report=[];
 try{
  for(const width of [390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:width===390?844:900}});
   const page=await ctx.newPage(),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   page.on("dialog",d=>d.accept());
   await page.goto(base+"academy.html",{waitUntil:"domcontentloaded"});
   for(let i=0;i<10;i++){
    await page.locator(".academy-choice").first().click();
    await page.locator(".academy-nav button").last().click();
   }
   const recommended=await page.locator("#academyResult2 h3").innerText();
   await page.locator("#academyResult2 [data-action=academy-start-class]").click();
   await page.waitForURL(/index\.html\?view=creator/);
   // URL commit is not proof that the creator's inline State has initialized.
   // Avoid racing the first S read on slower hosted Chrome runners.
   // Wait for the complete routed creator document (including its rule chooser).
   // domcontentloaded/S alone can precede the chooser's final open state.
   await page.waitForLoadState("networkidle");
   try{
    await page.waitForFunction(()=>typeof S!=="undefined"&&typeof go==="function"&&!!document.querySelector("#classGrid"),null,{timeout:20000});
   }catch(error){throw new Error("Creator did not initialize after academy navigation at "+page.url()+"; page errors: "+errors.join(" | "),{cause:error})}
   if(await page.locator("#rulesetModal.open").isVisible())await page.locator("#closeRuleset").click();
   await page.locator("#rulesetModal.open").waitFor({state:"hidden",timeout:5000});
   assert.equal(await page.evaluate(()=>S.cls),null);
   assert.equal(await page.locator("#classGrid [data-class-name].selected").count(),1);
   await page.locator('[data-step="0"] .class-confirm-controls button').click();
   assert.equal(await page.evaluate(()=>S.cls.n),recommended);
   await page.locator("#next0").click();
   await page.waitForFunction(()=>!!S.bg&&!!S.sp);
   const bg=await page.evaluate(()=>S.bg.n),sp=await page.evaluate(()=>S.sp.n);
   for(const sel of await page.locator("#bgDetail select[data-bg24tool]").all()){
    if(await sel.locator("option").count()>1)await sel.selectOption({index:1});
   }
   const originOptions=page.locator("#bgDetail [data-originpick]");
   for(let i=0;i<3;i++){
    const ready=await page.locator(".confirm-bg button").isEnabled();
    if(ready)break;
    const first=originOptions.filter({hasNot:page.locator("[aria-pressed=true]")}).first();
    if(await first.count())await first.click();
   }
   assert.equal(await page.locator(".confirm-bg button").isEnabled(),true,"background still requires inputs: "+bg);
   await page.locator(".confirm-bg button").click();
   assert.equal(await page.evaluate(()=>S.bgConfirmed),true);
   const options=page.locator("#spDetail select[data-spch]");
   for(const select of await options.all()){
    const items=select.locator("option");if(await items.count()>1&&await select.isEnabled())await select.selectOption({index:1});
   }
   const speciesChoiceConfirm=page.locator("#spDetail [data-confirm-species-choices]");
   if(await speciesChoiceConfirm.count()&&await speciesChoiceConfirm.isEnabled())await speciesChoiceConfirm.click();
   assert.equal(await page.locator(".confirm-sp button").isEnabled(),true,"species still needs inputs: "+sp);
   await page.locator(".confirm-sp button").click();
   assert.equal(await page.evaluate(()=>S.spConfirmed),true);
   assert.equal(await page.locator("#next1").isEnabled(),true,"must allow advancing to abilities");
   await page.locator("#next1").click();
   assert.equal(await page.evaluate(()=>S.step),2,"real next1 click must navigate to abilities");
   await page.locator("#academyApplySuggestedAbilities").click();
   assert.equal(await page.locator("#confirmAbilities").isEnabled(),true,"background bonuses and ability values must satisfy existing gates");
   await page.locator("#confirmAbilities").click();
   assert.equal(await page.evaluate(()=>S.abilitiesConfirmed),true,"original final ability confirmation used");

   const levelNav=page.locator("#stepNav .nav-secondary button").filter({hasText:"升級"});
   assert.equal(await levelNav.count(),1);
   await levelNav.click();
   for(let n=1;n<5;n++){await page.locator("#lvUp").click();assert.equal(await page.evaluate(()=>S.level),n+1)}
   const gearNav=page.locator("#stepNav .nav-secondary button").filter({hasText:"初始裝備"});
   await gearNav.click();
   await page.locator('[data-classgear="B"]').click();await page.locator('[data-bggear="B"]').click();
   const before=await page.evaluate(()=>S.gear.gold.gp);
   const pane=page.locator('[data-starting-resources-2024]'),slots=pane.locator('.sr5-slot');
   assert.equal(await slots.count(),2);
   const d10=pane.locator('input[type=number]').first();await d10.fill("5");await d10.press("Tab");
   const c=slots.nth(0),u=slots.nth(1);
   assert.deepEqual(await c.locator("select").first().locator("option").evaluateAll(es=>es.map(e=>e.value)),["choose","custom"]);
   assert.equal(await pane.locator("a").count(),0);
   await pane.locator("summary").click();
   const common=await page.evaluate(()=>ZIZI_5R_MAGIC_ITEMS.find(x=>x.rarity==="common").id),id="1-arrow|xdmg";
   const payload={tables:{"arcana:common":[{min:1,max:100,id:common}],"armaments:uncommon":[{min:1,max:100,id}]}};
   const chooser=page.waitForEvent("filechooser");await pane.locator("input[type=file]").click();await (await chooser).setFiles({name:"synthetic-ammo-qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(payload))});
   await u.locator("select").first().locator('option[value="official"]').waitFor({state:"attached"});
   await c.locator("select").first().selectOption("official");await c.locator("input[type=number]").fill("1");await c.locator("input[type=number]").press("Tab");
   await u.locator("select").first().selectOption("official");assert.equal(await u.locator("select").nth(1).inputValue(),"armaments");
   await u.locator("input[type=number]").first().fill("100");await u.locator("input[type=number]").first().press("Tab");
   assert.equal(await u.locator("select").last().inputValue(),id);assert(await pane.locator(".sr5-confirm").isDisabled());
   await u.locator("input[type=number]").last().fill("20");await u.locator("input[type=number]").last().press("Tab");
   assert(await pane.locator(".sr5-confirm").isEnabled());
   await pane.locator(".sr5-confirm").click();assert.equal(await page.evaluate(()=>S.gear.gold.gp),before+625);
   await page.locator("[data-startgear-final]").click();await page.locator("#nextGear").click();
   assert.equal(await page.locator("#finalSheet .pr-magic-owned").count(),2);
   const snap=()=>page.evaluate(()=>({id:S.id,gear:S.gear,normal:weaponLine("\u9577\u5f13"),options:MagicItemImport5R.ammoOptions(S,"1-arrow|xdmg",weaponLine)}));
   const count=x=>x.gear.magicItems.find(v=>v.id===id)?.qty||0;
   let state=await snap();assert.equal(count(state),20);assert.deepEqual(state.gear.startingResources2024.quantities,[1,20]);
   const receipt=state.gear.startingResources2024;
   await page.locator("#wpnAdd").selectOption("\u9577\u5f13");
   state=await snap();assert.equal(state.options.length,1);assert.equal(state.options[0].attack,state.normal.atk+1);
   const normal=state.normal;
   await page.locator(".fs-to-play").click();
   const row=page.locator('[data-ammo-row="'+id+'"]');
   const open=async()=>{if(!await row.evaluate(el=>el.open))await row.locator(":scope > summary").click()};
   await open();assert((await row.innerText()).includes(state.options[0].damage));
   const fire=async outcome=>{await open();await row.locator("[data-ammo-result]").selectOption(outcome);await row.locator("[data-ammo-resolve]").click()};
   await fire("miss-recovered");assert.equal(count(await snap()),20);
   await fire("hit-recovered");state=await snap();assert.equal(count(state),19);assert.equal(state.gear.customInventory[0].qty,1);
   await fire("hit-lost");assert.equal(count(await snap()),18);
   await fire("miss-lost");state=await snap();assert.equal(count(state),17);
   assert.equal(state.normal.atk,normal.atk);assert.equal(state.normal.dmg,normal.dmg);
   assert.deepEqual(state.gear.startingResources2024,receipt);
   await page.reload({waitUntil:"networkidle"});state=await snap();assert.equal(count(state),17);assert.equal(state.gear.customInventory[0].qty,1);
   assert.equal(state.gear.gold.gp,before+625);assert.deepEqual(state.gear.startingResources2024,receipt);
   const nav=()=>page.locator("#stepNav .nav-primary button").filter({hasText:/^\u89d2\u8272\u5361$/}).click();await nav();
   // Reference add quantity is separately DM-confirmed, and not an additional starting award.
   await page.locator("#finalSheet [data-magic-open-reference]").click();
   await page.locator('[data-ammo-add-qty="'+id+'"]').fill("10");
   await page.locator('[data-magic-add="'+id+'"]').click();assert.equal(count(await snap()),27);await nav();
   await page.locator(".fs-export-options > summary").click();
   let d=page.waitForEvent("download",{timeout:60000});await page.locator('.fs-export-options button[onclick="exportJSON()"]').click();
   const j=JSON.parse(fs.readFileSync(await(await d).path(),"utf8"));assert.equal(j._save.gear.magicItems.find(v=>v.id===id).qty,27);assert.equal(j._save.gear.customInventory[0].qty,1);
   const PDFLib=require(worktree+"/assets/vendor/pdf-lib.min.js"),JSZip=require(worktree+"/assets/vendor/jszip.min.js");
   d=page.waitForEvent("download",{timeout:60000});await page.getByRole("button",{name:"\u4e0b\u8f09\u89d2\u8272\u7d19 PDF",exact:true}).click();
   const form=(await PDFLib.PDFDocument.load(fs.readFileSync(await(await d).path()))).getForm();assert(form.getTextField("Equip").getText().includes("\u7bad +1"));
   d=page.waitForEvent("download",{timeout:60000});await page.locator('.fs-export-options button[onclick="exportCharacterWorkbook()"]').click();
   const zip=await JSZip.loadAsync(fs.readFileSync(await(await d).path()));let xml="";for(const f of Object.keys(zip.files).filter(x=>/^xl\/worksheets\/sheet\d+\.xml$/.test(x)))xml+=await zip.file(f).async("string");assert(xml.includes("\u7bad +1"));
   assert((await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))<=3,"page overflow");
   assert.deepEqual(errors,[]);
   console.log("PASS AMMO REAL UI",width,"D100 quantity -> 4 outcomes -> permanent stats unchanged -> reload -> reference quantity -> actual exports");
   await ctx.close();
  }
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
