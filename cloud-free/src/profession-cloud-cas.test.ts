import {describe,expect,it,vi} from "vitest";
import {createRequire} from "node:module";
vi.mock("@convex-dev/auth/server",()=>({getAuthUserId:vi.fn(async(ctx:{authUserId:string|null})=>ctx.authUserId)}));
import {listMine,getMineForDownload,upload} from "../convex/characters";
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
 const db={get:async(id:string)=>id===owner||id==="player-b"?{_id:id,role:"user"}:id===rowId?row:null,
 query:(table:string)=>({withIndex:(_index:string,select:(q:any)=>unknown)=>{if(table!=="characters")throw Error("UNEXPECTED_TABLE");const filters:Record<string,string>={};const q={eq:(name:string,value:string)=>{filters[name]=value;return q;}};select(q);const match=()=>row&&Object.entries(filters).every(([k,v])=>row[k]===v)?row:null;return {unique:async()=>match(),collect:async()=>match()?[match()]:[]};}}),
 insert:async(table:string,value:object)=>{if(table!=="characters"||row)throw Error("UNEXPECTED_INSERT");row={_id:rowId,...value};writes++;return rowId;},
 patch:async(id:string,value:object)=>{if(id!==rowId||!row)throw Error("UNEXPECTED_PATCH");row={...row,...value};writes++;}};
 const ctx=(authUserId:string|null)=>({db,authUserId});
 const api=(authUserId:string):CloudApi=>({list:async()=>(listMine as any)._handler(ctx(authUserId),{}),read:async(id)=>(getMineForDownload as any)._handler(ctx(authUserId),{id}),upload:async(args)=>(upload as any)._handler(ctx(authUserId),args),remove:async()=>{throw Error("NOT_TESTED");}});
 return {api,ctx,get row(){return row},get writes(){return writes}};
}
function prepared(house:boolean){const profile=house?h.PROFILE:null, selection=house?{primary:"alchemy",secondary:"gathering"}:null;
 const craft=(house?h.professionTrialRecipes:h.professionOfficialRecipes).find((r:any)=>r.id===(house?"kcg107.alchemy.potion.potion-of-healing":"srd52.potion-of-healing"));
 const base={ruleset:"2024",profile,selection,totalLevel:5,proficiencyBonus:3,recipeId:craft.id,toolProficiencies:craft.tools,heldTools:craft.tools,gmConfirmed:true,completedHours:craft.hours};
 const gear={armor:"",weapons:[],magicItems:[],magicAttuned:[],items:"",gold:{gp:10},professionMaterials24:Object.fromEntries(craft.ingredients.map((i:any)=>[i.id,i.quantity]))};
 let work=h.updateProfessionWork({...base,gear},"start");expect(work).toBeTruthy();
 for(let i=0;i<craft.hours;i++){work=h.updateProfessionWork({...base,gear:work},"hour");expect(work).toBeTruthy();}
 const done=h.finishProfessionWork({...base,gear:work,timeConfirmed:true});expect(done.ok).toBe(true);expect(done.gear.professionMaterials24).toEqual({});expect(done.outputId).toBe("potion-of-healing|xdmg");
 expect(done.gear.professionHistory24).toEqual([{recipeId:craft.id,hours:craft.hours,quantity:1}]);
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
