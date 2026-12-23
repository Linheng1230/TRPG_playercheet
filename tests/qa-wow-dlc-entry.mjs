import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installWowDlcEntry } from "../assets/wow-dlc-entry.mjs";
import { WOW_PUBLIC_SPECIES, WOW_PUBLIC_CLASSES, WOW_BASE_CLASS_IDS, WOW_PUBLIC_SPECIALIZATIONS, WOW_PUBLIC_ORIGIN_BRANCHES } from "../assets/wow-dlc-policy.mjs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.match(html, /<script defer src="assets\/wow-dlc-entry\.js/);
assert.match(html, /data-ruleset="2014"/);
assert.match(html, /data-ruleset="2024"/);
assert.doesNotMatch(html, /data-ruleset="wow(?:-2026)?"/);
assert.match(html, /S\.ruleset=o\.ruleset==="2014"\?"2014":"2024"/);

class MockNode {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.nodes = []; this.style = {};
    this.handlers = {}; this.attributes = {}; this.textContent = ""; this.id = "";
    this.classes = new Set();
    this.classList = {toggle:(name,active)=>active?this.classes.add(name):this.classes.delete(name),
      remove:name=>this.classes.delete(name)};
  }
  appendChild(node) { this.nodes.push(node); return node; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener(name, fn) { this.handlers[name] = fn; }
  click() { this.handlers.click?.(); }
  showModal() { this.open = true; }
  close() { this.open = false; }
}
const chooser = new MockNode("div");
const body = new MockNode("body");
const step = new MockNode("section");
const modal = new MockNode("div");
modal.id = "rulesetModal";
modal.classes.add("open");
const win = {
  location: new URL("https://example.test/index.html?view=creator"),
  history: {state:null,replaceState(_state,_title,url){win.location=new URL(url);}},
  confirm:()=>true,
  addEventListener:()=>{},dispatchEvent:()=>{},
};
globalThis.S = {ruleset:"2024",cls:null,houseP0:null};
globalThis.resetState = ()=>{S.cls=null;S.houseP0=null;};
globalThis.syncRulesetUI = ()=>{};
globalThis.refreshAll = ()=>{};
let currentStep = -1;
globalThis.go = stepNo => {currentStep=stepNo;};
globalThis.toast = ()=>{};
const doc = {
  body, defaultView:win, head:new MockNode("head"),
  createElement: tag => new MockNode(tag),
  querySelector: selector => selector === ".ruleset-chooser" ? chooser :
    selector === '.step-panel[data-step="0"]' ? step : null,
  getElementById: id => id === "rulesetModal" ? modal :
    [...chooser.nodes, ...body.nodes, ...step.nodes].find(x => x.id === id) || null,
};
assert.deepEqual(installWowDlcEntry({ ...doc, querySelector: () => null }), { ok: false, reason: "CHOOSER_NOT_FOUND" });
const first = installWowDlcEntry(doc);
assert.equal(first.ok, true);
assert.equal(first.modeSelectable, true);
assert.equal(first.privateProviderRequired, false);
assert.equal(first.publicRulebookReleaseBlocked, false);
assert.equal(chooser.nodes.length, 1);
const button = chooser.nodes[0];
assert.equal(button.id, "wowDlcEntry");
assert.equal(button.tagName, "BUTTON");
assert.equal(button.attributes["aria-haspopup"], undefined);
assert.equal(button.attributes["aria-pressed"], "false");
assert.equal(button.attributes["data-ruleset"], undefined);
assert.match(button.nodes[0].textContent, /魔獸世界 DLC/);
assert.match(button.nodes[1].textContent, /單獨啟用 WoW 規則選項.*無需授權/);
const dialog = body.nodes[0];
assert.equal(dialog.tagName, "DIALOG");
assert.equal(dialog.nodes.some(x => x.tagName === "UL" && x.nodes.length === 5), true);
assert.equal(WOW_PUBLIC_SPECIES.length, 16);
assert.equal(WOW_PUBLIC_CLASSES.length, 13);
assert.equal(new Set(WOW_PUBLIC_SPECIES.map(x => x.journalId)).size, 16);
assert.equal(new Set(WOW_PUBLIC_CLASSES.map(x => x.id)).size, 13);
assert.equal(WOW_PUBLIC_SPECIALIZATIONS.length, 40);
assert.equal(new Set(WOW_PUBLIC_SPECIALIZATIONS.map(x => x.id)).size, 40);
for (const row of [...WOW_PUBLIC_SPECIES, ...WOW_PUBLIC_CLASSES]) {
  assert.match(row.zh, /[一-鿿]/u);
  assert.match(row.en, /^[A-Za-z ]+$/);
  assert.match(row.journalId, /^wow[A-Za-z0-9]{6,}$/);
}
for (const row of WOW_PUBLIC_CLASSES) assert.equal(row.coreClassId, WOW_BASE_CLASS_IDS[row.id]);
const previews=dialog.nodes.filter(x => x.tagName === "DETAILS");
assert.equal(previews.length, 4); // species/classes/specializations/branches; no pending-authorization spell placeholder
assert.equal(WOW_PUBLIC_SPECIALIZATIONS.length,40);
assert.equal(WOW_PUBLIC_ORIGIN_BRANCHES.length,5);
assert.equal(previews[2].nodes.length,15); // summary + Lv3 note + 13 class rows
assert.match(previews[2].nodes[0].textContent,/40 個專精/);
assert.match(previews[3].nodes[1].textContent,/機械地精.*虛無精靈/);
assert.equal(new Set(WOW_PUBLIC_SPECIALIZATIONS.map(x=>x.id)).size,40);
assert.ok(WOW_PUBLIC_SPECIALIZATIONS.every(x=>WOW_PUBLIC_CLASSES.some(c=>c.id===x.classId)&&["classId,en,id,zh","classId,coreSubclassName,en,id,sourceKind,zh"].includes(Object.keys(x).sort().join())));
assert.match(previews[0].nodes[0].textContent, /16 類.*僅名稱預覽/);
assert.match(previews[1].nodes[0].textContent, /13 類.*僅名稱預覽/);
assert.match(previews[2].nodes[0].textContent, /40 個專精.*僅名稱預覽/);
assert.match(previews[0].nodes[1].textContent, /龍希爾 Dracthyr/);
assert.match(previews[0].nodes[1].textContent, /哈拉尼爾 Haranir/);
assert.match(previews[1].nodes[1].textContent, /死亡騎士 Death Knight/);
const nestedText=node=>[node.textContent||"",...(node.nodes||[]).map(nestedText)].join(" ");
assert.match(nestedText(previews[2]), /酒仙 Brewmaster/);
assert.ok(!dialog.nodes.some(x => x.textContent.includes("已開放正式創角")));
assert.equal(dialog.nodes.find(x => x.tagName === "H3").textContent, "魔獸世界 DLC｜開始創角");
assert.match(dialog.nodes.find(x => x.tagName === "BUTTON").style.cssText, /background:#b89a5d;color:#20190f/);
button.click();
assert.equal(dialog.open, undefined, "clicking WoW must not open the old preview modal");
assert.equal(win.location.searchParams.get("wow-private"), "1", "one click selects WoW mode");
assert.equal(S.ruleset, "2024");
assert.equal(currentStep, 0);
assert.equal(modal.classes.has("open"), false, "native ruleset chooser closes");
assert.equal(button.attributes["aria-pressed"], "true");
const inline = step.nodes.find(x=>x.id==="wowDlcInlineAccess");
assert.ok(inline, "WoW rules option is presented inline in the existing creator");
assert.equal(inline.hidden, false, "WoW option panel visible without authorization");
assert.equal(body.classes.has("wow-private-awaiting"), false, "no authorization-waiting gate hides the creator");
assert.ok(!inline.nodes.some(x=>x.tagName==="A"&&String(x.href).includes("wow-campaign-setup")),
  "campaign authorization flow deleted");
assert.deepEqual(installWowDlcEntry(doc), { ok: true, alreadyInstalled: true });
assert.equal(chooser.nodes.length, 1);
assert.equal(body.nodes.length, 1);
const access=dialog.nodes.find(x=>x.id==="wowDlcPrivateAccess");
assert.ok(access,"optional advanced rules-file panel is present");
assert.ok(access.nodes.some(x=>x.id==="wowPrivateLoadLocal"),"local private file loader is actionable");
const inputIds=access.nodes.flatMap(x=>x.nodes).filter(x=>x.tagName==="INPUT").map(x=>x.id);
assert.deepEqual(inputIds,["wowPrivateManifestFile","wowPrivateBundleFile"]);
// Public catalogue metadata feeds global search: four source-labelled sections, no placeholder.
assert.equal(win.WowDlcPublicMetadata.classes.length,13);
assert.equal(win.WowDlcPublicMetadata.specializations.length,40);
assert.equal(win.WowDlcPublicMetadata.species.length,16);
assert.equal(win.WowDlcPublicMetadata.branches.length,5);
assert.equal(win.WowDlcPublicMetadata.spells,undefined,"no pending-authorization spell placeholder");
assert.equal(typeof win.WowDlcEntry.openCatalog,"function");
assert.equal(win.WowDlcEntry.openCatalog("specializations"),true);
assert.equal(dialog.open,true,"catalog opens the public name dialog");
assert.equal(previews[2].open,true,"specializations section expands");
assert.equal(previews[0].open,false,"other sections stay closed");
assert.match(nestedText(previews[2]),/Lv3 才正式選擇.*Lv1–2 不會提前給予/);
assert.ok(!nestedText(dialog).includes("2026/12/19"),"stale one-shot event copy removed");
const authStatus=inline.nodes.find(x=>x.id==="wowDlcAuthStatus");
assert.match(authStatus.textContent,/全域搜尋查詢 WoW 名稱.*WoW 擴充專長.*來源篩選.*選用/);
assert.ok(inline.nodes.some(x=>x.id==="wowDlcCatalogButton"),"WoW option can browse catalogue");
// Lv3 specialization gate lives in the confirm handler and save restore, not only rendering.
assert.match(html,/if\(pcLevel<subLevel\(\)\)\{toast\("升至 "/);
assert.match(html,/提前專精已移除，未給予專精能力/);
assert.match(html,/sub\.wowLabel\|\|bilingualProperTitle5R\("subclasses",sub,cls\)/);
assert.match(html,/id="houseRulesEntry"/);
assert.match(html,/function chooseHouseRules5R\(/);
console.log("PASS wow-dlc-entry: real four-mode choices, signed local private importer and authorized Cloud path");
