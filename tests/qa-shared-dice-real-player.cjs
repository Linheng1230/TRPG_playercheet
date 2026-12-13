"use strict";
// Native UI acceptance, called only after the existing real creator path has saved a role.
const assert=require("node:assert/strict");
const panelSel="#sharedDicePanel";
const snapshot=p=>p.evaluate(()=>JSON.stringify({id:S.id,edition:S.ruleset,level:S.level,cls:S.cls?.n,play:S.play,slots:S.slotsUsed,gear:S.gear,cantrips:[...(S.cantrips||[])],prepared:[...(S.prepared||[])]}));
async function exercise(page,{width,caster}){
 await page.waitForFunction(()=>!!window.CreatorDiceUI&&!!window.SharedDiceCore&&!!S.id);
 const panel=page.locator(panelSel),dock=page.locator("#sharedDiceDock .sd-toggle");
 const before=await snapshot(page),edition=await page.evaluate(()=>S.ruleset);
 let rolls=0,weapon=0,spell=0;
 async function result(expr){
  await panel.waitFor({state:"visible"});
  const row=panel.locator(".sd-result").first();await row.waitFor({state:"visible"});
  assert((await row.locator("small").innerText()).replace(/\s/g,"").startsWith(expr.replace(/\s/g,"")),"visible dice formula "+expr);
  assert(Number.isFinite(Number(await row.locator("b").innerText())),"finite result");
  const rect=await panel.boundingBox();assert(rect&&rect.x>=0&&rect.x+rect.width<=width+1,"dice drawer fits viewport");
  assert.equal(await panel.locator(".sd-result").count(),++rolls);
  await panel.locator("[data-sd-close]").click();assert(await panel.isHidden());
 }
 async function roll(button){assert(await button.count(),"generated roll button exists");const expr=await button.getAttribute("data-sd-expr");assert(expr);await button.scrollIntoViewIfNeeded();await button.click();await result(expr);}
 const ability=page.locator("#playStatusBody .ps-ability").first();
 assert.equal(await ability.locator("button[data-sd-expr]").count(),2,"ability and save both rollable");
 await roll(ability.locator("button[data-sd-expr]").first());
 await roll(ability.locator("button[data-sd-expr]").last());
 const weaponCard=page.locator("#playStatusBody [data-ps-action-weapon]").first();
 if(await weaponCard.count()){
  const separate=weaponCard.getByText("分開擲骰",{exact:true});
  if(await separate.count())await separate.click();
  const b=weaponCard.locator("button[data-sd-expr]");
  assert(await b.count()>=2,"separate weapon attack and damage remain available");
  await roll(b.first());await roll(b.nth(1));weapon=2;
 }
 else assert(caster,"noncaster must have a rollable starting weapon");
 if(caster){await roll(page.locator("#playStatusBody .ps-run-magic-stat button[data-sd-expr]").first());
 const details=page.locator("#playStatusBody details[data-ps-action-spell]:has(button[data-sd-expr])").first();
 if(await details.count()){if(!await details.evaluate(n=>n.open))await details.locator("summary").click();await roll(details.locator("button[data-sd-expr]").first());spell++;}}
 await dock.click();await panel.locator("[data-sd-mode=adv]").click();await panel.locator("[data-sd-quick='1d20']").focus();await page.keyboard.press("Enter");await result("2d20kh1");
 await dock.click();await panel.locator("[data-sd-mode=normal]").click();await panel.locator("input").fill("2d6+3");await panel.locator("form button").click();await result("2d6+3");
 assert.equal(await snapshot(page),before,"rolling must never alter character state/resources");
 const receipt=await page.evaluate(()=>({id:S.id,edition:S.ruleset,count:JSON.parse(localStorage.getItem("dnd5r.shared-dice.v1:"+encodeURIComponent(S.ruleset)+":"+encodeURIComponent(S.id))||"[]").length}));
 assert.equal(receipt.count,rolls,"scoped persistent history");
 console.log("PASS REAL_PLAYER_DICE",JSON.stringify({edition,width,caster,rolls,weapon,spell}));return receipt;
}
async function reloaded(page,receipt){await page.locator("#sharedDiceDock .sd-toggle").click();const panel=page.locator(panelSel);assert.equal(await panel.locator(".sd-result").count(),receipt.count);assert.deepEqual(await page.evaluate(()=>({id:S.id,edition:S.ruleset})),{id:receipt.id,edition:receipt.edition});await panel.locator("[data-sd-close]").click();}
module.exports={exercise,reloaded};
