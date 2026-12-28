const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const PDFLib = require(path.resolve("assets/vendor/pdf-lib.min.js"));

const url = process.env.QA_URL || "http://127.0.0.1:18766/index.html";
const output = path.resolve("tmp/qa-2024-export.pdf");

(async () => {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const browser = await chromium.launch({ headless: true,...(process.platform==="win32"?{channel:"chrome"}:{}) });
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "networkidle" });

  const spellUi = await page.evaluate(() => {
    S.ruleset = "2014"; syncRulesetUI();
    S.cls = CLASSES.find(x => x.n === "法師"); S.level = 1; S.classLevels = { 法師: 1 };
    S.sp = SPECIES_2014.find(x => x.n === "人類");
    S.bg = BACKGROUNDS_2014.find(x => x.n === "賢者");
    S.spellByClass = {}; renderSpells2014();
    const chips = [...document.querySelectorAll("#spellBody .spell-chip")];
    return { chips: chips.length, linked: chips.filter(x => x.querySelector(".sref[data-sref]")).length };
  });
  if (!spellUi.chips || spellUi.linked !== spellUi.chips) throw new Error(`2014 spell hover links incomplete: ${JSON.stringify(spellUi)}`);

  await page.evaluate(() => {
    S.ruleset = "2024"; syncRulesetUI();
    S.cls = CLASSES.find(x => x.n === "術士"); S.level = 4; S.classLevels = { 術士: 4 };
    S.sp = SPECIES_2024.find(x => x.n === "人類"); S.spChoices = { hFeat: "警覺", hSkill: "察覺" };
    S.bg = BACKGROUNDS_2024.find(x => x.n === "流浪兒");
    S.asi = { 4: { t: "feat", feat: "戰鬥施法者" } };
    S.base = { str: 8, dex: 14, con: 14, int: 12, wis: 10, cha: 17 };
    S.skills = new Set(["欺瞞", "說服"]); S.gear.weapons = []; S.gear.items = "";
    document.getElementById("fName").value = "QA-2024";
    update();
  });
  const downloadPromise = page.waitForEvent("download",{timeout:90000});
  await page.evaluate(() => exportOfficialCharacterSheet());
  const download = await downloadPromise; await download.saveAs(output);
  await browser.close();

  const doc = await PDFLib.PDFDocument.load(fs.readFileSync(output));
  const form = doc.getForm();
  const fields=form.getFields(),names=new Set(fields.map(f=>f.getName()));
  const baked=["Ali","light","medium","heavy","shld_pro"];
  const template=await PDFLib.PDFDocument.load(fs.readFileSync(path.resolve("assets/character-sheets/dnd-2024-中文角色紙.pdf")));
  const required=template.getForm().getFields().map(f=>f.getName()).filter(n=>!baked.includes(n));
  const expectedNames=new Set(required);
  if(required.length!==422||required.filter(n=>n.startsWith("skill-label-")).length!==18||required.filter(n=>!n.startsWith("skill-label-")).length!==404||names.size!==fields.length||baked.some(n=>names.has(n))||required.some(n=>!names.has(n)))throw new Error("2024 PDF fields mismatch: original non-baked fields must be preserved exactly");
  // 名字版(2026-12-27 裁決):PDF 不產生任何附頁/續頁欄位(法術未溢出時)。
  const appendix=fields.filter(f=>!expectedNames.has(f.getName()));
  if(appendix.length)throw new Error("unexpected extra PDF fields (appendix abolished): "+appendix.map(f=>f.getName()).join(","));
  if(doc.getPageCount()!==template.getPageCount())throw new Error("PDF page count must equal the template when nothing overflows");
  const get = (name) => form.getTextField(name).getText()||"";
  const feat = get("feat-trat"), tool = get("tool_pro"), species = get("speice-trat"), cls = get("class-a-1")+"\n"+get("class-a-2");
  for (const expected of ["背景起源專長", "幸運", "額外起源專長", "警覺", "4級專長", "戰地施法者"]) if (!feat.includes(expected)) throw new Error(`missing feat export: ${expected}`);
  // 專長只列名稱:不得出現專長增益講解(戰地施法者的增益標題即講解內容)
  for (const banned of ["專注", "響應法術", "姿勢成分", "幸運點"]) if (feat.includes(banned)) throw new Error(`feat export must be names only, found explanation: ${banned}`);
  if (!tool.includes("盜賊工具")) throw new Error(`missing background tool: ${tool}`);
  if (!species.includes("物種：人類") || !cls.includes("術士")) throw new Error("species/class feature export missing");
  // 物種特性與職業特性同樣只列名稱:不得出現規則講解句
  if (species.includes("每當你完成長休時")) throw new Error("species export must be names only");
  if (cls.includes("你從你的天生魔法汲取魔力")) throw new Error("class feature export must be names only");
  console.log(JSON.stringify({ spellUi, feat, tool, species: species.slice(0, 60), cls: cls.slice(0, 60) }));
})().catch(error => { console.error(error); process.exit(1); });
