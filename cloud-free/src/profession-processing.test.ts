import {describe,expect,it,vi} from "vitest";
import {createRequire} from "node:module";const h=createRequire(import.meta.url)("../../assets/house-rules-p0-5r.js");
vi.mock("@convex-dev/auth/server",()=>({getAuthUserId:vi.fn(async(ctx:{authUserId:string|null})=>ctx.authUserId)}));
import {playerProposeProcessing,gmApproveProcessing,playerClaimProcessing,playerUndoProcessing,playerProcessingCurrent,gmRejectProcessing,playerWithdrawProcessing} from "../convex/professionReviews";
const input="house.mat.flax-thread",output="house.mat.cloth",requestId="8f44835d-8731-4bbb-9ac0-28c0c2d9f83a";
function fixture(held=3,materials?:Record<string,number>){
 let character:any={_id:"char",ownerId:"p",characterId:"qaCraftTest",ruleset:"2024",revision:2,originalJson:JSON.stringify({v:12,id:"qaCraftTest",ruleset:"2024",houseP0:{profile:"house-2024-v0.48",hp:{}},gear:{professionMaterials24:materials??{[input]:held}},play:{hp:8}})};
 let share:any={_id:"share",campaignId:"camp",characterId:"char",ownerId:"p"};
 const requests:any[]=[];let gmRole="admin",failReceipt=false;
 const db={get:async(id:string)=>id==="char"?character:id==="camp"?{_id:id,ownerId:"gm"}:id==="gm"?{_id:id,role:gmRole}:id==="other-gm"?{_id:id,role:"admin"}:id==="p"||id==="other-p"?{_id:id,role:"user"}:null,
  query:(table:string)=>({withIndex:(_i:string,f:(q:any)=>unknown)=>{const filters:Record<string,unknown>={};const q={eq:(k:string,v:unknown)=>{filters[k]=v;return q}};f(q);const matches=()=>{const list=table==="characterShares"?(share?[share]:[]):table==="memberships"?[{campaignId:"camp",userId:"p"}]:table==="professionProcessing"?requests:[];return list.filter(r=>Object.entries(filters).every(([k,v])=>r[k]===v))};return {unique:async()=>{const a=matches();if(a.length>1)throw Error("DUPLICATE");return a[0]??null},collect:async()=>matches(),first:async()=>matches()[0]??null}}}),
  insert:async(table:string,data:object)=>{if(table!=="professionProcessing")throw Error("UNEXPECTED_WRITE");const id="req"+requests.length;requests.push({_id:id,...data});return id},
  patch:async(id:string,data:object)=>{if(id==="char"){character={...character,...data};return}const r=requests.find(x=>x._id===id);if(!r)throw Error("UNKNOWN_PATCH");if(failReceipt&&(data as any).status==="applied")throw Error("SIMULATED_RECEIPT_FAILURE");Object.assign(r,data)}};
 const ctx=(id:string|null)=>({authUserId:id,db});
 const args={campaignId:"camp",characterId:"char",expectedShareId:"share",requestId,expectedRevision:2,catalogVersion:2,pairId:"flax-cloth"};
 // Fixture models Convex mutation rollback; actual production DB is not accessed.
 const call=async(fn:any,id:string|null,overrides:object={})=>{const old=structuredClone(character),rows=structuredClone(requests);try{return await fn._handler(ctx(id),{...args,...overrides})}catch(e){character=old;requests.splice(0,requests.length,...rows);throw e}};
 return {get character(){return character},requests,propose:(id:string|null="p",overrides:object={})=>call(playerProposeProcessing,id,{inputQty:3,outputQty:2,...overrides}),approve:(id:string|null="gm",overrides:object={})=>call(gmApproveProcessing,id,overrides),reject:(id:string|null="gm",overrides:object={})=>call(gmRejectProcessing,id,overrides),withdraw:(id:string|null="p",overrides:object={})=>call(playerWithdrawProcessing,id,overrides),claim:(id:string|null="p",overrides:object={})=>call(playerClaimProcessing,id,overrides),undo:(id:string|null="p",overrides:object={})=>call(playerUndoProcessing,id,overrides),list:(id:string|null="p",catalogVersion:number=2)=>(playerProcessingCurrent as any)._handler(ctx(id),{campaignId:"camp",characterId:"char",catalogVersion}),revoke:()=>{share=null},downgrade:()=>{gmRole="user"},failReceipt:()=>{failReceipt=true},revise:()=>{character={...character,revision:character.revision+1}}};
}
describe("bounded GM-confirmed manual house processing",()=>{
 it("data-driven second pair is exact house raw wood to ordinary charcoal powder, and the same GM claim/undo applies",async()=>{
  const wood="house.mat.hardwood",charcoal="house.mat.charcoal",f=fixture(3,{[wood]:3,[input]:1});const before=f.character.originalJson;
  const list=await f.list();expect(list.options.map((x:any)=>[x.id,x.inputId,x.outputId])).toEqual([["flax-cloth",input,output],["wood-charcoal",wood,charcoal]]);
  const native=h.projectProfessionProcessingHints({ruleset:"2024",profile:h.PROFILE,gear:JSON.parse(f.character.originalJson).gear,visibleMaterials:h.professionHouseMaterials});
  expect(native.map((p:any)=>[p.id,p.inputId,p.outputId,p.inputName,p.outputName,p.inputHeld])).toEqual(list.options.map((p:any)=>[p.id,p.inputId,p.outputId,p.inputName,p.outputName,p.inputStock]));
  expect(h.projectProfessionProcessingHints({ruleset:"2024",profile:null,gear:{},visibleMaterials:h.professionHouseMaterials})).toEqual([]);
  expect(h.projectProfessionProcessingHints({ruleset:"2024",profile:h.PROFILE,gear:{},visibleMaterials:h.professionHouseMaterials.filter((m:any)=>m.id===output)})).toEqual([]);
  for(const opt of list.options){const a=h.professionHouseMaterials.find((x:any)=>x.id===opt.inputId),b=h.professionHouseMaterials.find((x:any)=>x.id===opt.outputId);expect([a.name,b.name]).toEqual([opt.inputName,opt.outputName]);expect(a.sourceLabel).toContain("房規");expect(b.sourceLabel).toContain("房規");expect([a.rarity,b.rarity]).toEqual(["common","common"]);expect(opt.source).toContain(a.region);expect(opt.source).toContain(b.region)}
  await expect(f.list("p",1)).rejects.toThrow("PROCESS_CATALOG_VERSION");
  await expect(f.propose("p",{pairId:"unknown"})).rejects.toThrow("PROCESS_PAIR");
  await expect(f.propose("p",{pairId:"wood-charcoal",catalogVersion:1})).rejects.toThrow("PROCESS_CATALOG_VERSION");
  await f.propose("p",{pairId:"wood-charcoal"});expect(f.character.originalJson).toBe(before);
  await expect(f.propose("p",{requestId:"19541ed6-6ae0-4db6-9fa8-93bc769c1908",inputQty:1,outputQty:1})).rejects.toThrow("PROCESS_IN_FLIGHT");await expect(f.reject()).rejects.toThrow("PROCESS_PAIR");await expect(f.withdraw()).rejects.toThrow("PROCESS_PAIR");
  expect((await f.list()).rows[0]).toMatchObject({pairId:"wood-charcoal"});
  await expect(f.approve()).rejects.toThrow("PROCESS_PAIR");await f.approve("gm",{pairId:"wood-charcoal"});
  await expect(f.claim()).rejects.toThrow("PROCESS_PAIR");await f.claim("p",{pairId:"wood-charcoal"});
  const gear=JSON.parse(f.character.originalJson).gear;expect(gear.professionMaterials24).toEqual({[charcoal]:2,[input]:1});expect(h.validateProfessionGear(gear)).toBe(true);
  expect(h.professionRecipeMissing(gear,h.professionHouseRecipes.find((r:any)=>r.id==="house.recipe.smoke-bomb")).some((m:any)=>m.id===charcoal)).toBe(false);
  await expect(f.undo("p",{expectedRevision:3})).rejects.toThrow("PROCESS_PAIR");await f.undo("p",{expectedRevision:3,pairId:"wood-charcoal"});
  expect(JSON.parse(f.character.originalJson).gear.professionMaterials24).toEqual({[wood]:3,[input]:1});
 });
 it("one pending or approved request per active share; GM rejection and owner withdrawal preserve history, stock and revision",async()=>{
  const another="19541ed6-6ae0-4db6-9fa8-93bc769c1908",third="c0148e08-99bb-42e2-9de6-6deca0d28d91",f=fixture(),before=f.character.originalJson;
  await f.propose();await expect(f.propose("p",{requestId:another})).rejects.toThrow("PROCESS_IN_FLIGHT");
  await expect(f.reject("p")).rejects.toThrow("GM_ONLY");await expect(f.reject("other-gm")).rejects.toThrow("FORBIDDEN");
  await f.reject();expect(f.character.originalJson).toBe(before);expect(f.character.revision).toBe(2);expect(f.requests[0]).toMatchObject({status:"rejected",closedBy:"gm"});expect(typeof f.requests[0].closedAt).toBe("number");
  await expect(f.claim()).rejects.toThrow("PROCESS_NOT_APPROVED");await expect(f.withdraw()).rejects.toThrow("PROCESS_NOT_OPEN");
  await f.propose("p",{requestId:another});await f.approve("gm",{requestId:another});
  await expect(f.propose("p",{requestId:third})).rejects.toThrow("PROCESS_IN_FLIGHT");
  await expect(f.withdraw("other-p",{requestId:another})).rejects.toThrow("FORBIDDEN");
  await f.withdraw("p",{requestId:another});expect(f.character.originalJson).toBe(before);expect(f.character.revision).toBe(2);
  expect(f.requests.map(r=>r.status)).toEqual(["rejected","withdrawn"]);expect(f.requests[1]).toMatchObject({status:"withdrawn",closedBy:"p"});expect((await f.list()).rows.map((r:any)=>r.status).sort()).toEqual(["rejected","withdrawn"]);await expect(f.claim("p",{requestId:another})).rejects.toThrow("PROCESS_NOT_APPROVED");
  await f.propose("p",{requestId:third});expect(f.requests).toHaveLength(3);
 });
 it("stale pending and approved proposals close only against current revision and active share, without stock or revision edits",async()=>{
  const f=fixture(),another="19541ed6-6ae0-4db6-9fa8-93bc769c1908",before=f.character.originalJson;
  await f.propose();await f.revise();
  await expect(f.withdraw()).rejects.toThrow("REVISION_CONFLICT");await expect(f.reject()).rejects.toThrow("REVISION_CONFLICT");
  await expect(f.propose("p",{requestId:another,expectedRevision:3})).rejects.toThrow("PROCESS_IN_FLIGHT");
  await f.withdraw("p",{expectedRevision:3});expect(f.requests[0].status).toBe("withdrawn");expect(f.character.revision).toBe(3);expect(f.character.originalJson).toBe(before);
  await f.propose("p",{requestId:another,expectedRevision:3});await f.approve("gm",{requestId:another,expectedRevision:3});await f.revise();
  await expect(f.reject("gm",{requestId:another,expectedRevision:4,expectedShareId:"old"})).rejects.toThrow("SHARE_CHANGED");
  await f.reject("gm",{requestId:another,expectedRevision:4});expect(f.requests[1].status).toBe("rejected");expect(f.character.revision).toBe(4);expect(f.character.originalJson).toBe(before);
 });
 it("terminal applied and reversed requests cannot be rejected or withdrawn; revoked share cannot close",async()=>{
  const f=fixture();await f.propose();await f.approve();await f.claim();const after=f.character.originalJson;
  await expect(f.withdraw("p",{expectedRevision:3})).rejects.toThrow("PROCESS_NOT_OPEN");await expect(f.reject("gm",{expectedRevision:3})).rejects.toThrow("PROCESS_NOT_OPEN");expect(f.character.originalJson).toBe(after);
  await f.undo("p",{expectedRevision:3});await expect(f.withdraw("p",{expectedRevision:4})).rejects.toThrow("PROCESS_NOT_OPEN");
  const g=fixture();await g.propose();g.revoke();await expect(g.withdraw()).rejects.toThrow("SHARE_REVOKED");await expect(g.reject()).rejects.toThrow("SHARE_REVOKED");
 });
 it("requires owner proposal, GM approval then explicit owner claim; records atomic stock and allows one exact revision undo",async()=>{
  const f=fixture(),before=f.character.originalJson;
  await f.propose();expect(f.character.originalJson).toBe(before);
  await expect(f.claim()).rejects.toThrow("PROCESS_NOT_APPROVED");
  await f.approve();expect(f.character.originalJson).toBe(before);
  await f.claim();expect(f.character.revision).toBe(3);expect(JSON.parse(f.character.originalJson).gear.professionMaterials24).toEqual({[output]:2});
  const afterGear=JSON.parse(f.character.originalJson).gear;expect(h.validateProfessionGear(afterGear)).toBe(true);expect(h.professionRecipeMissing(afterGear,h.professionHouseRecipes.find((r:any)=>r.id==="house.recipe.smoke-bomb")).some((m:any)=>m.id===output)).toBe(false);
  await expect(f.claim()).rejects.toThrow("REVISION_CONFLICT");
  expect((await f.list()).rows[0].status).toBe("applied");
  await f.undo("p",{expectedRevision:3});expect(f.character.revision).toBe(4);expect(JSON.parse(f.character.originalJson).gear.professionMaterials24).toEqual({[input]:3});expect(f.requests[0].status).toBe("reversed");
  await expect(f.undo("p",{expectedRevision:4})).rejects.toThrow("PROCESS_NOT_APPLIED");
 });
 it("rejects revoked GM rights and rolls back both native stock deltas if receipt persistence fails (transaction fixture)",async()=>{
  const denied=fixture();await denied.propose();await denied.approve();denied.downgrade();const prior=denied.character.originalJson;
  await expect(denied.claim()).rejects.toThrow("PROCESS_APPROVAL_REVOKED");expect(denied.character.originalJson).toBe(prior);
  const f=fixture();await f.propose();await f.approve();f.failReceipt();const old=f.character.originalJson;
  await expect(f.claim()).rejects.toThrow("SIMULATED_RECEIPT_FAILURE");expect(f.character.originalJson).toBe(old);expect(f.character.revision).toBe(2);expect(f.requests[0].status).toBe("approved");
 });
 it("blocks unauthorized, stale, revoked, insufficient, duplicate, invalid quantities and never mutates on rejection",async()=>{
  const f=fixture(),old=f.character.originalJson;
  await expect(f.propose("other-p")).rejects.toThrow("FORBIDDEN");
  await expect(f.propose("p",{inputQty:4})).rejects.toThrow("PROCESS_STOCK");
  await expect(f.propose("p",{outputQty:0})).rejects.toThrow("PROCESS_QUANTITY");
  await f.propose();await expect(f.propose()).rejects.toThrow("PROCESS_DUPLICATE");
  await expect(f.approve("p")).rejects.toThrow("GM_ONLY");await expect(f.approve("other-gm")).rejects.toThrow("FORBIDDEN");
  await f.approve();await f.revise();await expect(f.claim("p",{expectedRevision:3})).rejects.toThrow("PROCESS_STALE");
  f.revoke();await expect(f.claim("p",{expectedRevision:3})).rejects.toThrow("SHARE_REVOKED");expect(f.character.originalJson).toBe(old);
 });
});