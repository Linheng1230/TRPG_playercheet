import {describe,expect,it,vi} from "vitest";
import {boundOwner,isNativeCloudSyncEligible,syncNativeSave,readNativeCloudSave,resumeNativeCloudSave,type CloudApi,type CloudRecord} from "./creator-cloud-sync";
import {characterStorageKey,readLocalRaw,importCloudSaveToLocal,type RosterStorage} from "./local-roster";
import {validateCharacterJson} from "../convex/lib/characterPayload";

const id="cHouseContractQA",owner="test-owner-1";
const base=(v:10|11|12,level:number)=>JSON.stringify({
  v,id,ruleset:"2024",level,ts:level,
  meta:{name:"Synthetic Character"},
  ...(v===11?{houseBoonLifeNoAsi:true}:{}),
  ...(v===12?{houseP0:{profile:"house-2024-v0.48",hp:{"2":{roll:7,accepted:7}},compensation:{}}}:{}),
  custom:{source:"canonical",saved:"unmodified"},
});
function client(initial:string|null=null){
  const memory=new Map<string,string>();
  const storage:RosterStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>{memory.set(k,v)},removeItem:k=>memory.delete(k)};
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
      row={_id:"cloudHouseRow",ownerId:owner,characterId:id,originalJson:args.originalJson,revision:(row?.revision??0)+1};
      return {id:row._id,revision:row.revision};
    }
  };
  return {api,get row(){return row}};
}
const active=()=>true;

/** PR #243 synthetic future CAS contract is source-only, NOT an authorized Production runtime.
 * PR #246 release adapter must fail closed on v11/v12 before backend G4/G5 approval.
 * Future permitted Cloud deployment must re-enable the original CAS tests in its own release gate.
 */
describe("v11/v12 cloud release hold preserves original source and local data",()=>{
 it("preserves v10 Cloud revision when another device upgrades to Life v11 locally",async()=>{
  const a=client(base(10,4)),b=client(),remote=backend();
  expect((await syncNativeSave(a,remote.api,owner,id,active)).revision).toBe(1);
  await readNativeCloudSave(b,remote.api,owner,"cloudHouseRow",active);
  b.setItem(characterStorageKey(id),base(11,5));
  expect(validateCharacterJson(base(11,5)).saveVersion).toBe(11);
  expect(isNativeCloudSyncEligible(base(11,5))).toBe(false);
  await expect(syncNativeSave(b,remote.api,owner,id,active)).rejects.toThrow("LOCAL_ONLY_MODE_CLOUD_DISABLED");
  expect(remote.row?.revision).toBe(1);
  expect(remote.row?.originalJson).toBe(base(10,4));
  expect(readLocalRaw(b,id)).toBe(base(11,5));
 });
 it("concurrent Life v11 and House v12 local upgrades cannot upload over a v10 Cloud record",async()=>{
  const a=client(base(10,4)),b=client(),remote=backend();
  await syncNativeSave(a,remote.api,owner,id,active);
  await readNativeCloudSave(b,remote.api,owner,"cloudHouseRow",active);
  a.setItem(characterStorageKey(id),base(11,5));
  b.setItem(characterStorageKey(id),base(12,6));
  expect(validateCharacterJson(base(12,6)).saveVersion).toBe(12);
  expect(isNativeCloudSyncEligible(base(12,6))).toBe(false);
  await expect(syncNativeSave(a,remote.api,owner,id,active)).rejects.toThrow("LOCAL_ONLY_MODE_CLOUD_DISABLED");
  await expect(syncNativeSave(b,remote.api,owner,id,active)).rejects.toThrow("LOCAL_ONLY_MODE_CLOUD_DISABLED");
  expect(remote.row?.originalJson).toBe(base(10,4));
  expect(readLocalRaw(a,id)).toBe(base(11,5));expect(readLocalRaw(b,id)).toBe(base(12,6));
 });
 it("F5 never calls a Cloud endpoint when an already-bound v10 Save became Life v11",async()=>{
  const a=client(base(10,4)),remote=backend();
  await syncNativeSave(a,remote.api,owner,id,active);
  a.setItem(characterStorageKey(id),base(11,5));
  const guarded:CloudApi={list:vi.fn(async()=>{throw Error("MUST_NOT_LIST");}),
   read:vi.fn(async()=>{throw Error("MUST_NOT_READ");}),
   upload:vi.fn(async()=>{throw Error("MUST_NOT_UPLOAD");})};
  await expect(resumeNativeCloudSave(a,guarded,owner,id,active)).rejects.toThrow("LOCAL_ONLY_MODE_CLOUD_DISABLED");
  expect(guarded.list).not.toHaveBeenCalled();
  expect(guarded.read).not.toHaveBeenCalled();
  expect(guarded.upload).not.toHaveBeenCalled();
  expect(boundOwner(a,id)).toBe(owner);
  expect(readLocalRaw(a,id)).toBe(base(11,5));
 });
 it("House v12 cannot silently fast-forward or replace a dirty local Life v11 Save",async()=>{
  const a=client(base(10,4)),remote=backend();
  await syncNativeSave(a,remote.api,owner,id,active);
  a.setItem(characterStorageKey(id),base(11,5));
  // Synthetic source-only backend row; not a real Production upload.
  await remote.api.upload({originalJson:base(12,6),expectedRevision:1,expectedOwnerId:owner});
  await expect(readNativeCloudSave(a,remote.api,owner,"cloudHouseRow",active))
   .rejects.toThrow("LOCAL_ONLY_MODE_CLOUD_DISABLED");
  expect(readLocalRaw(a,id)).toBe(base(11,5));
  expect(boundOwner(a,id)).toBe(owner);
 });
 it("foreign owner cannot read back House v12 into an empty local account",async()=>{
  const a=client(),remote=backend();
  await remote.api.upload({originalJson:base(12,6),expectedRevision:null,expectedOwnerId:owner});
  await expect(readNativeCloudSave(a,remote.api,"foreign-owner","cloudHouseRow",active))
   .rejects.toThrow("LOCAL_ONLY_MODE_CLOUD_DISABLED");
  expect(a.getItem(characterStorageKey(id))).toBeNull();
  expect(boundOwner(a,id)).toBeNull();
 });
});
