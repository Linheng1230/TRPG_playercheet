"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
const ctx={window:{}};vm.runInNewContext(read("assets/data/feat-5r-full-rules.js"),ctx);vm.runInNewContext(read("assets/data/feature-5r-full-rules.js"),ctx);vm.runInNewContext(read("assets/data/species-5r-full-rules.js"),ctx);
const feats=ctx.window.ZIZI_5R_FEAT_RULES,feature=ctx.window.ZIZI_5R_FULL_FEATURE_RULES,species=ctx.window.ZIZI_5R_SPECIES_RULES;
const engine=vm.runInNewContext("["+read("index.html").match(/const GFEATS_2024=\[([\s\S]*?)\n\];/)[1]+"]");
assert.equal(engine.length,43);const names={str:"力量",dex:"敏捷",con:"體質",int:"智力",wis:"感知",cha:"魅力"};
for(const f of engine){const t=feats[f.id]?.text;assert(t,f.id);assert.match(t,/先決條件：角色等級4級以上/,f.id+" missing 4+");
 const req=f.p==="具有施法特性"?"具有施法或契約魔法特性":f.p;if(req!=="—")assert(t.includes(req),f.id+" missing specific prerequisite");
 if(f.id==="ability-score-improvement"){assert(t.includes("提升2")&&t.includes("各提升1"),f.id);continue}
 const ab=t.match(/屬性值提升：([^。]*)。/)?.[1];assert(ab,f.id+" missing ability-score increase");assert.match(ab,/提升1/);assert.match(ab,/20/);
 if(f.id!=="resilient"&&f.id!=="skill-expert"){const found=Object.values(names).filter(n=>ab.includes(n));assert.deepEqual(found.sort(),Array.from(f.ab,k=>names[k]).sort(),f.id+" ability choice differs from confirmed engine and source");}
}
for(const [id,f] of Object.entries(feats).filter(([id,x])=>x.kind==="boons"))assert.match(f.text,/先決條件：角色等級19級以上/,id);
for(const [id,f] of Object.entries(feats).filter(([id,x])=>x.kind==="styles"))assert.match(f.text,/先決條件：具有戰鬥風格特性/,id);
assert.match(feats["weapon-master"].text,/精通詞條/);assert(!feats["weapon-master"].text.includes("feature type=mp"));
assert.match(feature["遊蕩者||詭詐打擊|14"],/2d6.*6d6.*3d6/);
for(const raw of [...Object.values(feats).map(x=>x.text),...Object.values(feature),...Object.values(species)])assert(!/feature type=|\{@|\ufffd/.test(raw),"unresolved import markup");
console.log("PASS 43 general feats prerequisites and ASI; 12 epic boon and 10 style prerequisites; no unresolved import markup");
