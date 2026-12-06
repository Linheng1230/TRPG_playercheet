import {describe,expect,it} from "vitest";
import {syncNativeSave,readNativeCloudSave,resumeNativeCloudSave,type CloudApi,type CloudRecord} from "./creator-cloud-sync";
import {characterStorageKey,readLocalRaw,importCloudSaveToLocal,type RosterStorage} from "./local-roster";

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
describe("v10/v11/v12 cloud source-preserving upgrade with owner CAS",()=>{
  it("retains the same stable ID across v10 -> v11 -> v12 and cross-device reload",async()=>{
    const a=client(base(10,4)),b=client(),remote=backend();
    expect((await syncNativeSave(a,remote.api,owner,id,active)).revision).toBe(1);
    await readNativeCloudSave(b,remote.api,owner,"cloudHouseRow",active);
    expect(readLocalRaw(b,id)).toBe(base(10,4));
    b.setItem(characterStorageKey(id),base(11,5));
    expect((await syncNativeSave(b,remote.api,owner,id,active)).revision).toBe(2);
    await readNativeCloudSave(a,remote.api,owner,"cloudHouseRow",active);
    expect(readLocalRaw(a,id)).toBe(base(11,5));
    a.setItem(characterStorageKey(id),base(12,6));
    expect((await syncNativeSave(a,remote.api,owner,id,active)).revision).toBe(3);
    await readNativeCloudSave(b,remote.api,owner,"cloudHouseRow",active);
    expect(readLocalRaw(b,id)).toBe(base(12,6));
    expect(remote.row?.originalJson).toBe(base(12,6));
    expect(remote.row?.revision).toBe(3);
  });
  it("keeps local v11 dirty and remote v12 safe on concurrent conflicting revisions",async()=>{
    const a=client(base(10,4)),b=client(),remote=backend();
    await syncNativeSave(a,remote.api,owner,id,active);
    await readNativeCloudSave(b,remote.api,owner,"cloudHouseRow",active);
    a.setItem(characterStorageKey(id),base(11,5));
    b.setItem(characterStorageKey(id),base(12,6));
    await syncNativeSave(b,remote.api,owner,id,active);
    await expect(syncNativeSave(a,remote.api,owner,id,active)).rejects.toThrow("REVISION_CONFLICT");
    await expect(readNativeCloudSave(a,remote.api,owner,"cloudHouseRow",active)).rejects.toThrow("LOCAL_REVISION_CONFLICT");
    expect(readLocalRaw(a,id)).toBe(base(11,5));
    expect(remote.row?.originalJson).toBe(base(12,6));
  });
  it("F5 fast-forwards a clean bound 2024 v11 local Save to remote v12 without uploading old bytes",async()=>{
    const brave=client(base(11,5)),chrome=client(),remote=backend();
    await syncNativeSave(brave,remote.api,owner,id,active);
    await readNativeCloudSave(chrome,remote.api,owner,"cloudHouseRow",active);
    chrome.setItem(characterStorageKey(id),base(12,6));
    await syncNativeSave(chrome,remote.api,owner,id,active);
    const noUpload:CloudApi={...remote.api,upload:async()=>{throw Error("OLD_VERSION_UPLOAD_FORBIDDEN")}};
    const reloaded=await resumeNativeCloudSave(brave,noUpload,owner,id,active);
    expect(reloaded.refreshed).toBe(true);
    expect(reloaded.record.revision).toBe(2);
    expect(readLocalRaw(brave,id)).toBe(base(12,6));
    expect(remote.row?.originalJson).toBe(base(12,6));
  });
  it("F5 refuses to overwrite dirty v11 life-feat edits after another device saved v12",async()=>{
    const brave=client(base(10,4)),chrome=client(),remote=backend();
    await syncNativeSave(brave,remote.api,owner,id,active);
    await readNativeCloudSave(chrome,remote.api,owner,"cloudHouseRow",active);
    brave.setItem(characterStorageKey(id),base(11,5));
    chrome.setItem(characterStorageKey(id),base(12,6));
    await syncNativeSave(chrome,remote.api,owner,id,active);
    await expect(resumeNativeCloudSave(brave,remote.api,owner,id,active)).rejects.toThrow("LOCAL_REVISION_CONFLICT");
    expect(readLocalRaw(brave,id)).toBe(base(11,5));
    expect(remote.row?.originalJson).toBe(base(12,6));
  });
  it("denies another owner a v12 character even when character ID is known",async()=>{
    const a=client(base(12,6)),remote=backend();
    await syncNativeSave(a,remote.api,owner,id,active);
    await expect(readNativeCloudSave(client(),remote.api,"other-owner","cloudHouseRow",active)).rejects.toThrow("CLOUD_IDENTITY_MISMATCH");
  });
});
