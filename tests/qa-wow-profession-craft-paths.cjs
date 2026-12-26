"use strict";
// WoW production-profession craft paths (2026-12-25): paths annotate the
// existing official 5R magic items; they never add recipes or items, so the
// canonical catalog counts must stay exactly as they were.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const api=require("../assets/house-rules-p0-5r.js");
const cx={window:{}};cx.globalThis=cx;vm.createContext(cx);
vm.runInContext(read("assets/data/magic-items-5r.js"),cx);
const items=cx.window.ZIZI_5R_MAGIC_ITEMS,byId=new Map(items.map(x=>[x.id,x])),byName=new Map(items.map(x=>[x.name,x]));

// Existing catalog counts are untouched by the path layer.
assert.equal(api.professionOfficialReferenceRecipes.length,937);
assert.equal(api.professionOfficialRecipes.length,923);
assert.equal(api.professionOfficialReferenceRecipes.filter(r=>r.referenceOnly).length,14);
assert.equal(api.professionRecipes.filter(r=>r.mode==="official").length,923);

// Professions and tiers metadata.
assert.equal(api.wowProfessionSourceLabel,"WoW 魔獸世界（擴充）");
assert.deepEqual(api.wowProfessions.map(p=>p.id),["alchemy","blacksmithing","cooking","enchanting","engineering","inscription","jewelcrafting","leatherworking","tailoring"]);
for(const p of api.wowProfessions)assert(p.name&&p.en&&p.tools.length>=1,p.id);
assert.deepEqual(Object.keys(api.wowProfessionTiers).map(Number),[2,3,4,5,6]);

// Path rows: 182 rarity-verified + 2 noted book/official rarity mismatches.
const paths=api.wowProfessionPaths;
assert.equal(paths.length,184);
assert.equal(new Set(paths.map(p=>p.item+"|"+p.profession)).size,184,"duplicate path rows");
const noted=paths.filter(p=>p.note);
assert.equal(noted.length,2);
const haversack=paths.find(p=>p.item==="heward-s-handy-haversack|xdmg");
assert(haversack&&haversack.profession==="leatherworking"&&haversack.bonus===3&&haversack.note);
assert.equal(byId.get(haversack.item).rarity,"rare","official rarity stays Rare");
const crystal=paths.find(p=>p.item==="crystal-ball-of-telepathy|xdmg");
assert(crystal&&crystal.profession==="jewelcrafting"&&crystal.bonus===5&&crystal.note);
assert.equal(byId.get(crystal.item).rarity,"legendary","official rarity stays Legendary");
for(const p of paths){
 const item=byId.get(p.item);assert(item,"path target missing from item catalog: "+p.item);
 assert(api.wowProfessions.some(x=>x.id===p.profession),"bad profession "+p.profession);
 const tier=api.wowProfessionTiers[p.bonus];assert(tier,"bad bonus "+p.bonus);
 if(!p.note)assert.equal(item.rarity,tier.rarity,p.item+" rarity must match its tier");
}
// Split: most paths also surface on an existing registerable recipe card.
const recipeOutputs=new Set(api.professionRecipes.map(r=>r.output&&r.output.id).filter(Boolean));
assert.equal(paths.filter(p=>recipeOutputs.has(p.item)).length,131);

// Cooking four: held in 2026-12-25 on a single secondary source; verified
// on 2026-12-26 against the book's own Chapter 3 text (Apprentice list
// verbatim in two independent full-text renderings), so they are listed.
for(const name of ["Bead of Nourishment","Bead of Refreshment","Heward's Handy Spice Pouch","Tankard of Sobriety"]){
 const item=byName.get(name);assert(item,"cooking item should exist on site: "+name);
 const path=api.wowProfessionPathFor(item.id);
 assert(path&&path.profession==="cooking"&&path.bonus===2,name+" must carry a cooking apprentice path");
 assert.equal(item.rarity,"common",name+" official rarity stays Common");
}
// The eight book-only entries have no official item and no path.
for(const name of ["Philosopher's Stone","Goblin Trike","Goblin Jumper Cables","Flying Machine","Mechano-Hog","Mekgineer's Chopper","Experimental Goblin Jetpack","Figurine of Wondrous Power, Jade Panther"])
 assert(!byName.has(name),"unexpected site item: "+name);

// Category grants: 54 rows, all valid professions/tiers.
assert.equal(api.wowProfessionCategories.length,54);
for(const c of api.wowProfessionCategories){
 assert(api.wowProfessions.some(x=>x.id===c.profession),"bad category profession");
 assert(api.wowProfessionTiers[c.bonus],"bad category bonus");
 assert(c.label.length>=4,"category label too short");
}
// Mundane general items: only references to recipes that already exist.
const recipeIds=new Set(api.professionRecipes.map(r=>r.id));
const mundane=Object.entries(api.wowProfessionMundaneRecipes);
assert.equal(mundane.reduce((n,[,ids])=>n+ids.length,0),62);
for(const [prof,ids] of mundane){assert(api.wowProfessions.some(x=>x.id===prof),prof);for(const id of ids)assert(recipeIds.has(id),"mundane recipe missing: "+id)}
assert(!("cooking" in api.wowProfessionMundaneRecipes),"cooking mundane stays pending too");

// Lookup helper text carries profession, tier and the WoW source label.
const jug=api.wowProfessionPathText("alchemy-jug|xdmg");
assert(jug.includes("鍊金術・熟練級")&&jug.includes("+3")&&jug.includes("WoW 魔獸世界（擴充）"),jug);
const crystalText=api.wowProfessionPathText("crystal-ball-of-telepathy|xdmg");
assert(crystalText.includes("工匠級")&&crystalText.includes("傳奇"),crystalText);
assert.equal(api.wowProfessionPathText("no-such-item"),"");
assert.equal(api.wowProfessionPathFor("no-such-item"),null);

// UI wiring: recipe cards, item compendium body and the WoW tab overview.
const html=read("index.html"),ref=read("assets/player-reference-5r.js");
assert(html.includes("data-wow-craft-path"),"recipe card path line missing");
assert(html.includes("wowProfessionPathText(r.output.id)"),"recipe card must look up by output id");
assert(html.includes("wowProfCard")&&html.includes("生產專業製作路徑"),"WoW tab professions card missing");
assert(ref.includes("data-wow-craft-path")&&ref.includes("wowProfessionPathText"),"item compendium path line missing");

// Rendered item body actually shows the path line (and the mismatch note).
const noop=()=>{},doc={addEventListener:noop,getElementById:()=>null,querySelectorAll:()=>[],createElement:()=>({textContent:""}),head:{appendChild:noop}};
const cx2={window:{addEventListener:noop},document:doc,S:{cls:{n:"戰士"},step:8,gear:{weapons:[],magicItems:[]}},escFeatureHTML:s=>String(s),toast:noop,autoSave:noop,update:noop,renderFinal:noop,setTimeout:noop,location:{search:""},URLSearchParams};
vm.createContext(cx2);
vm.runInContext(read("assets/data/magic-items-5r.js"),cx2);
vm.runInContext(read("assets/data/magic-items-5r-zh.js"),cx2);
vm.runInContext(read("assets/house-rules-p0-5r.js"),cx2);
vm.runInContext("window.HouseRulesP0=HouseRulesP0",cx2); // browser: window is the global object
vm.runInContext(ref,cx2);
const body=vm.runInContext('prMagicItemRulesHTML((window.ZIZI_5R_MAGIC_ITEMS||[]).find(x=>x.id==="crystal-ball-of-telepathy|xdmg"))',cx2);
assert(body.includes("data-wow-craft-path")&&body.includes("珠寶加工・工匠級")&&body.includes("傳奇"),"rendered mismatch path line wrong");
const plain=vm.runInContext('prMagicItemRulesHTML((window.ZIZI_5R_MAGIC_ITEMS||[]).find(x=>x.id==="alchemy-jug|xdmg"))',cx2);
assert(plain.includes("data-wow-craft-path")&&plain.includes("鍊金術・熟練級"),"rendered path line missing");
const none=vm.runInContext('prMagicItemRulesHTML((window.ZIZI_5R_MAGIC_ITEMS||[]).find(x=>x.id==="bead-of-nourishment|xdmg"))',cx2);
assert(none.includes("data-wow-craft-path")&&none.includes("烹飪・學徒級"),"verified cooking item must show its path");
console.log("qa-wow-profession-craft-paths: PASS (184 paths = 131 recipe-card + 53 compendium-only, 54 categories, 62 mundane refs, counts 937/923/14 unchanged)");
