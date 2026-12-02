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
   const common=await page.evaluate(()=>ZIZI_5R_MAGIC_ITEMS.find(x=>x.rarity==="common").id);
   const variantIds=await page.evaluate(()=>ZIZI_5R_MAGIC_ITEMS.filter(x=>x.variantRule==="numeric-weapon-srd521"&&x.rarity==="uncommon").map(x=>x.id));
   assert.equal(variantIds.length,38);
   const payload={tables:{"arcana:common":[{min:1,max:100,id:common}],"armaments:uncommon":[{min:1,max:100,ids:variantIds}]}};
   const chooser=page.waitForEvent("filechooser");await pane.locator("input[type=file]").click();await (await chooser).setFiles({name:"synthetic-srd-weapon-qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(payload))});
   await u.locator("select").first().locator('option[value="official"]').waitFor({state:"attached"});
   await c.locator("select").first().selectOption("official");await c.locator("input[type=number]").fill("1");await c.locator("input[type=number]").press("Tab");
   await u.locator("select").first().selectOption("official");assert.equal(await u.locator("select").nth(1).inputValue(),"armaments");
   await u.locator("input[type=number]").fill("100");await u.locator("input[type=number]").press("Tab");
   const variantId="1-longbow|xdmg";
   assert.deepEqual((await u.locator("select").last().locator("option").evaluateAll(es=>es.map(e=>e.value).filter(Boolean))).sort(),variantIds.sort());
   await u.locator("select").last().selectOption(variantId);
   await pane.locator(".sr5-confirm").click();assert.equal(await page.evaluate(()=>S.gear.gold.gp),before+625);
   await page.locator("[data-startgear-final]").click();await page.locator("#nextGear").click();
   assert.equal(await page.locator("#finalSheet .pr-magic-owned").count(),2);
   const snapshot=await page.evaluate(()=>({id:S.id,level:S.level,gold:S.gear.gold.gp,items:S.gear.magicItems,receipt:S.gear.startingResources2024}));
   assert(snapshot.items.some(x=>x.id===variantId&&x.qty===1));
   assert(snapshot.items.some(x=>x.id===common&&x.qty===1));
   assert.deepEqual(snapshot.receipt.records[0],{mode:"official",theme:"arcana",themeRoll:null,d100:1,verification:"local-table"});
   assert.deepEqual(snapshot.receipt.records[1],{mode:"official",theme:"armaments",themeRoll:null,d100:100,verification:"local-table"});
   const open=async()=>{const card=page.locator('#finalSheet [data-magic-owned-id="'+variantId+'"]');if(!await card.locator(":scope > summary").evaluate(el=>el.parentElement.open))await card.locator(":scope > summary").click();if(!await card.locator('[data-inv-field="worn"]').isVisible())await card.locator(".pr-inv-copy > summary").click();return card};
   const snap=()=>page.evaluate(id=>{const x=ZIZI_5R_MAGIC_ITEMS.find(x=>x.id===id),b=weaponLine(x.baseNameZh),w=MagicItemImport5R.configuredWeaponLines(S,weaponLine).find(v=>v.magicId===id);return {base:b,weapon:w,details:MagicItemImport5R.copyDetails(S,id,0),ordinary:S.gear.weapons}},variantId);
   assert.equal((await snap()).weapon,undefined);
   let card=await open();await card.locator('[data-inv-field="worn"]').check();await card.locator('[data-inv-save-copy]').click();
   // Use the actual current character's weapon resolver for every concrete numeric variant.
   // Isolated cloned inventory: no mutation of the player save or D100 receipt.
   const matrix=await page.evaluate(()=>{
    const variants=ZIZI_5R_MAGIC_ITEMS.filter(x=>x.variantRule==="numeric-weapon-srd521"),problems=[];
    for(const x of variants){
     const test={...S,gear:{...S.gear,magicItems:[],magicItemDetails:{},magicAttuned:[],magicAttunedCopy:{}}};
     const base=weaponLine(x.baseNameZh),bonus=Number(x.bonusWeapon),api=MagicItemImport5R;
     if(!base||!api.add(test,x.id).ok||!api.setCopyDetails(test,x.id,0,{worn:true}).ok){problems.push(x.id+" setup");continue}
     const rows=api.configuredWeaponLines(test,weaponLine),actual=rows[0],d=base.dmg.match(/^(\d+d\d+|\d+)(?:[+-]\d+)?\s+(.+)$/),signed=n=>n>0?"+"+n:n<0?String(n):"";
     if(rows.length!==1||!d||actual.atk!==base.atk+bonus||actual.dmg!==d[1]+signed(base.ab+bonus)+" "+d[2]||actual.prof!==base.prof||actual.mastery!==base.mastery||actual.ammo!==base.ammo||actual.thrown!==base.thrown||api.copyDetails(test,x.id,0).weightLb===null)problems.push(x.id+" projection");
     if(api.configuredWeaponLines({...test,ruleset:"2014"},weaponLine).length)problems.push(x.id+" 2014 leakage");
    }
    return {count:variants.length,problems};
   });
   assert.equal(matrix.count,114);assert.deepEqual(matrix.problems,[],"actual character weapon matrix");
   console.log("REAL RUNTIME NUMERIC WEAPON MATRIX",width,matrix.count);
   const held=await snap();assert.equal(held.weapon.atk,held.base.atk+1);assert.equal(held.weapon.dmg,'1d8'+(held.base.ab+1>0?'+'+(held.base.ab+1):held.base.ab+1<0?String(held.base.ab+1):'')+' '+held.weapon.type);
   assert.equal(held.details.weightLb,2);assert.equal(held.ordinary.length,0);
   assert((await page.locator('#finalSheet [data-magic-owned-id="'+variantId+'"]').innerText()).includes(held.weapon.name.split("?")[0]));
   await page.locator(".fs-to-play").click();
   assert(await page.locator('[data-ps-action-group="action"]').innerText().then(t=>t.includes(held.weapon.name.split("?")[0])&&t.includes(held.weapon.dmg)));
   await page.locator("#stepNav .nav-primary button").filter({hasText:/^\u89d2\u8272\u5361$/}).click();
   await page.locator(".fs-export-options > summary").click();
   let d=page.waitForEvent("download",{timeout:60000});await page.locator('.fs-export-options button[onclick="exportJSON()"]').click();
   const j=JSON.parse(fs.readFileSync(await(await d).path(),"utf8"));assert(j._save.gear.magicItemDetails[variantId][0].worn);
   const PDFLib=require(worktree+"/assets/vendor/pdf-lib.min.js"),JSZip=require(worktree+"/assets/vendor/jszip.min.js");
   d=page.waitForEvent("download",{timeout:60000});await page.getByRole("button",{name:"\u4e0b\u8f09\u89d2\u8272\u7d19 PDF",exact:true}).click();
   const pdf=await PDFLib.PDFDocument.load(fs.readFileSync(await(await d).path()));const form=pdf.getForm();
   assert(form.getTextField("attack-wp-name1").getText().includes("Longbow"));
   assert.equal(Number(form.getTextField("tohit1").getText()),held.weapon.atk);
   assert.equal(form.getTextField("dmg-type1").getText(),held.weapon.dmg);
   d=page.waitForEvent("download",{timeout:60000});await page.locator('.fs-export-options button[onclick="exportCharacterWorkbook()"]').click();
   const zip=await JSZip.loadAsync(fs.readFileSync(await(await d).path())),xml=await zip.file("xl/worksheets/sheet1.xml").async("string");
   function cell(ref){return xml.match(new RegExp('<c\\b(?=[^>]*\\br="'+ref+'")[^>]*>([\\s\\S]*?)<\\/c>'))?.[1]}
   assert(cell("V37").includes("Longbow"));assert(cell("AI37").includes("<v>"+held.weapon.atk+"</v>"));assert(cell("AL37").includes(held.weapon.dmg.split(" ")[0]));
   console.log("ACTUAL EXPORT JSON PDF XLSX PASS",width);

   await page.reload({waitUntil:"networkidle"});
   assert.equal(await page.evaluate(()=>S.gear.gold.gp),before+625);
   assert.deepEqual(await page.evaluate(()=>S.gear.startingResources2024),snapshot.receipt);
   assert.equal((await snap()).weapon.atk,held.weapon.atk);
   await page.locator("#stepNav .nav-primary button").filter({hasText:/^\u89d2\u8272\u5361$/}).click();
   card=await open();await card.locator('[data-inv-field="worn"]').uncheck();await card.locator('[data-inv-save-copy]').click();
   assert.equal((await snap()).weapon,undefined);
   assert((await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))<=3,"page overflow");
   assert.deepEqual(errors,[]);
   console.log("PASS full native path academy -> creator -> level 5 -> gear -> final sheet -> reload",width,"synthetic D100 -> exact new numeric weapon -> hold, deck, reload, unhold");
   await ctx.close();
  }
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
