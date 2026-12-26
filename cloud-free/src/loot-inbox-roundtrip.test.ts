import {describe,expect,it} from "vitest";
import {isNativeCloudSyncEligible,saveDigest,syncNativeSave,readNativeCloudSave,type CloudApi,type CloudRecord} from "./creator-cloud-sync";
import {characterStorageKey,readLocalRaw,importCloudSaveToLocal,type RosterStorage} from "./local-roster";
import {validateCharacterJson} from "../convex/lib/characterPayload";

/* 戰利品快速記錄（2026-12-27）：gear.lootInbox 是附加欄位，
 * 雲端契約必須原樣通過、round-trip 逐位元不變，不得被拒或被剝。 */
const id="cLootInboxQA",owner="test-owner-loot";
const lootInbox=[
 {id:"loot:qa1:1",name:"防護斗篷",qty:1,note:"地城三層"},
 {id:"loot:qa1:2",name:"閃亮的圓石",qty:2,note:""}
];
const save=(v:10|12)=>JSON.stringify({
 v,id,ruleset:"2024",level:5,ts:5,
 meta:{name:"Loot Inbox QA"},
 ...(v===12?{houseP0:{profile:"house-2024-v0.48",hp:{"2":{roll:7,accepted:7}},compensation:{}}}:{}),
 gear:{armor:"",weapons:[],magicItems:[],magicAttuned:[],items:"",lootInbox,gold:{pp:0,gp:10,sp:0,cp:0},purchases:{}},
});
function client(initial:string|null=null){
 const memory=new Map<string,string>();
 const storage:RosterStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>{memory.set(k,v)},removeItem:k=>{memory.delete(k)}};
 if(initial)importCloudSaveToLocal(storage,initial);
 return storage;
}
function backend(){
 let row:CloudRecord|null=null;
 const api:CloudApi={
  list:async()=>row?[{_id:row._id,characterId:row.characterId,revision:row.revision}]:[],
  read:async()=>{if(!row)throw Error("NOT_FOUND");return {...row}},
  upload:async args=>{
   if(args.expectedOwnerId!==owner)throw Error("ACCOUNT_CHANGED");
   if((row?.revision??null)!==args.expectedRevision)throw Error("REVISION_CONFLICT");
   const parsed=JSON.parse(args.originalJson);
   if(parsed.id!==id)throw Error("INVALID_CHARACTER_ID");
   row={_id:"cloudLootRow",ownerId:owner,characterId:id,originalJson:args.originalJson,revision:(row?.revision??0)+1};
   return {id:row._id,revision:row.revision};
  },
  remove:async(_id:string,expectedRevision:number)=>{if(!row||row._id!==_id||row.revision!==expectedRevision)throw Error("REVISION_CONFLICT");row=null;}
 };
 return {api,get row(){return row}};
}
const active=()=>true;

describe("lootInbox cloud round-trip",()=>{
 it("contract accepts a save carrying gear.lootInbox (v10 and v12)",()=>{
  expect(validateCharacterJson(save(10)).characterId).toBe(id);
  expect(validateCharacterJson(save(12)).saveVersion).toBe(12);
  expect(isNativeCloudSyncEligible(save(10))).toBe(true);
  expect(isNativeCloudSyncEligible(save(12))).toBe(true);
 });
 it("v10 save with lootInbox round-trips byte-for-byte",async()=>{
  const a=client(save(10)),b=client(),remote=backend();
  expect((await syncNativeSave(a,remote.api,owner,id,active)).revision).toBe(1);
  expect(remote.row?.originalJson).toBe(save(10));
  await readNativeCloudSave(b,remote.api,owner,"cloudLootRow",active);
  expect(readLocalRaw(b,id)).toBe(save(10));
  expect(await saveDigest(readLocalRaw(b,id))).toBe(await saveDigest(save(10)));
  expect(JSON.parse(readLocalRaw(b,id)).gear.lootInbox).toEqual(lootInbox);
 });
 it("house v12 save with lootInbox round-trips byte-for-byte",async()=>{
  const a=client(save(12)),b=client(),remote=backend();
  expect((await syncNativeSave(a,remote.api,owner,id,active)).revision).toBe(1);
  await readNativeCloudSave(b,remote.api,owner,"cloudLootRow",active);
  expect(readLocalRaw(b,id)).toBe(save(12));
  expect(JSON.parse(readLocalRaw(b,id)).gear.lootInbox).toEqual(lootInbox);
 });
 it("a legacy save without lootInbox still validates and syncs",async()=>{
  const legacy=JSON.stringify({v:10,id,ruleset:"2024",level:3,ts:3,meta:{name:"Legacy"},gear:{armor:"",weapons:[],magicItems:[],items:"舊裝備文字",gold:{pp:0,gp:0,sp:0,cp:0},purchases:{}}});
  const a=client(legacy),remote=backend();
  expect(validateCharacterJson(legacy).characterId).toBe(id);
  expect((await syncNativeSave(a,remote.api,owner,id,active)).revision).toBe(1);
  expect(remote.row?.originalJson).toBe(legacy);
  expect(characterStorageKey(id)).toBeTruthy();
 });
});
