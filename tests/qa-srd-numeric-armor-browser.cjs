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

 try {
 for(const width of [390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},acceptDownloads:true});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  await page.goto(new URL("index.html",base).href,{waitUntil:"networkidle"});if(await page.locator("#firstVisitModal.open").count())await page.locator("#firstVisitExpert").click();if(await page.locator("#rulesetModal.open").count())await page.locator('#rulesetModal [data-ruleset="2024"]').click();
  const save=JSON.parse(fs.readFileSync(worktree+"/tests/fixtures/legacy-fighter.json","utf8")).save;
  save.id="qa_numeric_armor_"+width;save.meta.name=save.id;save.gear={...save.gear,armor:"\u76ae\u7532",shield:true,magicItems:[],magicAttuned:[],miscAC:0,miscLabel:""};
  const load=async s=>{await page.locator("#btnRoster").click();const f=page.waitForEvent("filechooser");await page.locator("#actImport").click();await(await f).setFiles({name:"qa-armor.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(s))});await page.waitForFunction(n=>document.querySelector("#fName")?.value===n,s.meta.name);if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click()};
  await load(save);
  const nav=()=>page.locator("#stepNav .nav-primary button").filter({hasText:/^\u89d2\u8272\u5361$/}).click();await nav();
  const snap=()=>page.evaluate(()=>({id:S.id,ac:acInfo(),eq:effectiveGear5R(),speed:speedInfo(),gear:S.gear,trained:armorProf(),dex:mod(finalScore("dex"))}));
  const original=await snap();assert(original.trained["\u76fe\u724c"]);assert.equal(original.eq.armor,"\u76ae\u7532");assert(original.eq.shield);
  const ids=["1-plate-armor|xdmg","2-chain-mail|xdmg","3-shield|xdmg"];
  await page.locator("#finalSheet [data-magic-open-reference]").click();
  for(const id of ids){await page.locator('[data-magic-add="'+id+'"]').click();assert((await page.locator('[data-magic-count="'+id+'"]').innerText()).includes("1"))}
  await nav();assert.equal((await snap()).ac.total,original.ac.total);
  const open=async id=>{const c=page.locator('#finalSheet [data-magic-owned-id="'+id+'"]');if(!await c.locator(":scope > summary").evaluate(el=>el.parentElement.open))await c.locator(":scope > summary").click();if(!await c.locator('[data-inv-field="worn"]').isVisible())await c.locator(".pr-inv-copy > summary").click();return c};
  const wear=async(id,on=true,review=false)=>{const c=await open(id);await c.locator('[data-inv-field="worn"]').setChecked(on);if(review)await c.locator('[data-inv-field="reviewMiscAC"]').check();await c.locator('[data-inv-save-copy]').click()};
  await wear(ids[0]);let a=await snap();assert.equal(a.eq.armorCopy.id,ids[0]);assert.equal(a.ac.total,original.ac.total-11-original.dex+18+1);
  await wear(ids[1]);a=await snap();assert.equal(a.eq.armorCopy.id,ids[1]);assert(!a.gear.magicItemDetails[ids[0]][0].worn);assert.equal(a.ac.total,original.ac.total-11-original.dex+16+2);
  await wear(ids[2]);a=await snap();assert.equal(a.eq.shieldCopy.id,ids[2]);assert.equal(a.ac.total,original.ac.total-11-original.dex+16+2+3);
  assert.equal(a.ac.rows.filter(r=>r.l==="\u76fe\u724c").length,1);assert.equal(a.gear.armor,original.gear.armor);assert.equal(a.gear.shield,true);
  assert(await page.locator("[data-effective-magic-armor]").isVisible());
  assert(await page.locator("[data-effective-magic-armor]").innerText().then(t=>t.includes("Chain Mail")&&t.includes("Shield")));
  assert.equal(a.gear.magicAttuned.length,0);
  const active=a;
  await page.waitForFunction(id=>!!localStorage.getItem("dnd5r:char:"+id),active.id);
  await page.reload({waitUntil:"networkidle"});if(await page.locator("#rulesetModal.open").count())await page.locator("#closeRuleset").click();if(await page.evaluate(()=>S.id)!==active.id){await page.locator("#btnRoster").click();await page.locator('[data-load="'+active.id+'"]').click()}await nav();
  assert.equal((await snap()).ac.total,active.ac.total);
  // Actual JSON/PDF/XLSX buttons and real output fields, not direct export API.
  await page.locator(".fs-export-options > summary").click();
  let d=page.waitForEvent("download",{timeout:60000});await page.locator('.fs-export-options button[onclick="exportJSON()"]').click();const j=JSON.parse(fs.readFileSync(await(await d).path(),"utf8"));
  assert.equal(j["\u8b77\u7532\u7b49\u7d1a"],active.ac.total);assert.equal(j["\u9b54\u6cd5\u8b77\u7532ID"],ids[1]);assert.equal(j["\u9b54\u6cd5\u76fe\u724cID"],ids[2]);assert.equal(j._save.gear.armor,"\u76ae\u7532");
  const PDFLib=require(worktree+"/assets/vendor/pdf-lib.min.js"),JSZip=require(worktree+"/assets/vendor/jszip.min.js");
  d=page.waitForEvent("download",{timeout:60000});await page.getByRole("button",{name:"\u4e0b\u8f09\u89d2\u8272\u7d19 PDF",exact:true}).click();const form=(await PDFLib.PDFDocument.load(fs.readFileSync(await(await d).path()))).getForm();assert.equal(Number(form.getTextField("AC").getText()),active.ac.total);assert(form.getCheckBox("shld").isChecked());
  d=page.waitForEvent("download",{timeout:60000});await page.locator('.fs-export-options button[onclick="exportCharacterWorkbook()"]').click();const zip=await JSZip.loadAsync(fs.readFileSync(await(await d).path())),xml=await zip.file("xl/worksheets/sheet1.xml").async("string");
  function cell(ref){return xml.match(new RegExp('<c\\b(?=[^>]*\\br="'+ref+'")[^>]*>([\\s\\S]*?)<\\/c>'))?.[1]||""}
  assert(cell("BH27").includes("Chain Mail"));assert(cell("AE27").includes("<v>"+active.ac.total+"</v>"));assert(cell("BW27").includes("<v>16</v>"));
  // Existing manual AC cannot be added twice. Unlabelled source needs confirmation.
  await page.locator("#miscAC").fill("2");await page.locator("#miscAC").press("Tab");a=await snap();assert.equal(a.eq.armorCopy.bonus,0);assert.equal(a.eq.shieldCopy.bonus,0);
  await wear(ids[2],true,true);a=await snap();assert.equal(a.eq.shieldCopy.bonus,3);
  await page.locator("#miscAC").fill("0");await page.locator("#miscAC").press("Tab");assert.equal((await snap()).ac.total,active.ac.total);
  await page.locator("#restoreOrdinaryArmor").click();a=await snap();assert.equal(a.ac.total,original.ac.total);assert(!a.eq.armorCopy&&!a.eq.shieldCopy);assert.equal(a.gear.magicItems.length,3);
  // No shield proficiency: neither +2 nor magic enhancement may enter AC.
  const wizard=JSON.parse(fs.readFileSync(worktree+"/tests/fixtures/legacy-wizard.json","utf8")).save;wizard.id="qa_numeric_wizard_"+width;wizard.meta.name=wizard.id;wizard.gear={...wizard.gear,armor:"",shield:false,magicItems:[{id:ids[2],qty:1}],magicAttuned:[],miscAC:0,miscLabel:"",weapons:[]};
  await load(wizard);await nav();const untrained=await snap();assert(!untrained.trained["\u76fe\u724c"]);await wear(ids[2]);a=await snap();assert(a.eq.shield);assert.equal(a.ac.total,untrained.ac.total);assert(a.ac.notes.some(n=>n.includes("\u672a\u53d7\u904e\u76fe\u724c\u8a13\u7df4")));
  assert((await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))<=3);assert.deepEqual(errors,[]);
  console.log("ARMOR REAL UI PASS",width,"wear/swap/shield/AC/export/reload/restore/untrained");await ctx.close();
 }
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
