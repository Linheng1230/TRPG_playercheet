import {describe,expect,it,vi} from "vitest";
import {createRequire} from "node:module";
vi.mock("@convex-dev/auth/server",()=>({getAuthUserId:vi.fn(async(ctx:{authUserId:string|null})=>ctx.authUserId)}));
import {listMine,getMineForDownload,upload} from "../convex/characters";
import {dmReadShared} from "../convex/campaigns";
import {syncNativeSave,readNativeCloudSave,saveDigest,type CloudApi} from "./creator-cloud-sync";
import {characterStorageKey,importCloudSaveToLocal,readLocalRaw,type RosterStorage} from "./local-roster";
const req=createRequire(import.meta.url), h=req("../../assets/house-rules-p0-5r.js");
const owner="player-a", characterId="qaCraftCloud",rowId="cloud-craft-row";

const active=()=>true;
function device(initial?:string){const m=new Map<string,string>();const storage:RosterStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>{m.set(k,v)},removeItem:k=>{m.delete(k)}};if(initial)importCloudSaveToLocal(storage,initial);return storage;}
// Only persistence is mocked. Both the real player sync adapter and the actual
// exported Convex handlers run; no live user, OAuth, or backend deployment.
function syntheticBackend(){
 let row:any=null, writes=0;
 const gm="gm-qa",campaign="craft-campaign",otherGm="gm-other",otherCampaign="other-campaign";
 let member=true,shared=true;
 const db={get:async(id:string)=>id===owner||id==="player-b"?{_id:id,role:"user"}:id===gm||id===otherGm?{_id:id,role:"admin"}:id===campaign?{_id:campaign,ownerId:gm}:id===otherCampaign?{_id:otherCampaign,ownerId:otherGm}:id===rowId?row:null,
 query:(table:string)=>({withIndex:(_index:string,select:(q:any)=>unknown)=>{const filters:Record<string,string>={};const q={eq:(name:string,value:string)=>{filters[name]=value;return q;}};select(q);const match=()=>{const source=table==="characters"?row:table==="memberships"&&member?{campaignId:campaign,userId:owner}:table==="characterShares"&&shared?{campaignId:campaign,characterId:rowId,ownerId:owner}:null;return source&&Object.entries(filters).every(([k,v])=>source[k]===v)?source:null;};return {unique:async()=>match(),collect:async()=>match()?[match()]:[]};}}),
 insert:async(table:string,value:object)=>{if(table!=="characters"||row)throw Error("UNEXPECTED_INSERT");row={_id:rowId,...value};writes++;return rowId;},
 patch:async(id:string,value:object)=>{if(id!==rowId||!row)throw Error("UNEXPECTED_PATCH");row={...row,...value};writes++;}};
 const ctx=(authUserId:string|null)=>({db,authUserId});
 const api=(authUserId:string):CloudApi=>({list:async()=>(listMine as any)._handler(ctx(authUserId),{}),read:async(id)=>(getMineForDownload as any)._handler(ctx(authUserId),{id}),upload:async(args)=>(upload as any)._handler(ctx(authUserId),args),remove:async()=>{throw Error("NOT_TESTED");}});
 return {api,ctx,gm,campaign,otherGm,otherCampaign,revokeShare:()=>{shared=false},leave:()=>{member=false},get row(){return row},get writes(){return writes}};
}
function prepared(house:boolean){const profile=house?h.PROFILE:null, selection=house?{primary:"alchemy",secondary:"gathering"}:null;
 const craft=(house?h.professionTrialRecipes:h.professionOfficialRecipes).find((r:any)=>r.id===(house?"kcg107.alchemy.potion.potion-of-healing":"srd52.potion-of-healing"));
 const base={ruleset:"2024",profile,selection,totalLevel:5,proficiencyBonus:3,recipeId:craft.id,toolProficiencies:craft.tools,heldTools:craft.tools,gmConfirmed:true,completedHours:craft.hours};
 const gear={armor:"",weapons:[],magicItems:[],magicAttuned:[],items:"",gold:{gp:10},professionMaterials24:Object.fromEntries(craft.ingredients.map((i:any)=>[i.id,i.quantity]))};
 let work=h.updateProfessionWork({...base,gear},"start");expect(work).toBeTruthy();
 for(let i=0;i<craft.hours;i++){work=h.updateProfessionWork({...base,gear:work},"hour");expect(work).toBeTruthy();}
 const receiptId=house?"e63a931b-f0ff-4269-a92e-ef91efcf3610":"bbf0052b-7c3e-45ae-a70d-4b93bb02ffc2";
 const done=h.finishProfessionWork({...base,gear:work,timeConfirmed:true,receiptId});expect(done.ok).toBe(true);expect(done.gear.professionMaterials24).toEqual({});expect(done.outputId).toBe("potion-of-healing|xdmg");
 expect(done.gear.professionHistory24).toEqual([{recipeId:craft.id,hours:craft.hours,quantity:1,receiptId}]);
 // These are the actual plan receipts; existing native browser QA separately tests output insertion.
 const save=(g:any,ts:number)=>JSON.stringify({v:house?12:10,id:characterId,ruleset:"2024",level:5,ts,meta:{name:"Synthetic Craft"},...(house?{houseP0:{profile,hp:{},professionChoices:selection}}:{}),gear:g});
 return {started:save(work,1),finished:save(done.gear,2)};
}
describe("native crafting receipts through actual cloud save handlers",()=>{
 for(const house of [false,true])it(`${house?"house v12":"official v10"} keeps material, work and craft receipt exact, rejects stale duplicate`,async()=>{
  const p=prepared(house),a=device(p.started),b=device(),c=device(),server=syntheticBackend(),api=server.api(owner);
  expect((await syncNativeSave(a,api,owner,characterId,active)).revision).toBe(1);
  await readNativeCloudSave(b,api,owner,rowId,active);expect(readLocalRaw(b,characterId)).toBe(p.started);
  a.setItem(characterStorageKey(characterId),p.finished);expect((await syncNativeSave(a,api,owner,characterId,active)).revision).toBe(2);
  b.setItem(characterStorageKey(characterId),JSON.stringify({...JSON.parse(p.finished),meta:{name:"stale completion"}}));
  await expect(syncNativeSave(b,api,owner,characterId,active)).rejects.toThrow("REVISION_CONFLICT");
  expect(server.writes).toBe(2);expect(server.row.originalJson).toBe(p.finished);
  await readNativeCloudSave(c,api,owner,rowId,active);expect(readLocalRaw(c,characterId)).toBe(p.finished);expect(await saveDigest(readLocalRaw(c,characterId))).toBe(await saveDigest(p.finished));
  await expect(server.api("player-b").read(rowId)).rejects.toThrow("FORBIDDEN");expect(server.writes).toBe(2);
 });
});

describe("actual GM shared craft receipt access is read-only",()=>{
 for(const house of [false,true])it(`${house?"house":"official"} GM sees exact revision only while shared and member`,async()=>{
   const p=prepared(house),a=device(p.started),s=syntheticBackend(),api=s.api(owner);
   const read=(uid:string,campaignId=s.campaign)=> (dmReadShared as any)._handler(s.ctx(uid),{campaignId,characterId:rowId});
   await syncNativeSave(a,api,owner,characterId,active);
   expect(await read(s.gm)).toMatchObject({originalJson:p.started,revision:1,characterId,ruleset:"2024"});
   await expect(read(s.otherGm)).rejects.toThrow("FORBIDDEN");
   await expect(read(s.otherGm,s.otherCampaign)).rejects.toThrow("SHARE_REVOKED");
   await expect(read(owner)).rejects.toThrow("FORBIDDEN");
   a.setItem(characterStorageKey(characterId),p.finished);await syncNativeSave(a,api,owner,characterId,active);
   expect(await read(s.gm)).toMatchObject({originalJson:p.finished,revision:2});
   expect(s.writes).toBe(2);s.revokeShare();await expect(read(s.gm)).rejects.toThrow("SHARE_REVOKED");
   const t=syntheticBackend(),b=device(p.started);await syncNativeSave(b,t.api(owner),owner,characterId,active);t.leave();
   await expect((dmReadShared as any)._handler(t.ctx(t.gm),{campaignId:t.campaign,characterId:rowId})).rejects.toThrow("SHARE_REVOKED");
   expect(s.writes).toBe(2);expect(t.writes).toBe(1);
 });
});
