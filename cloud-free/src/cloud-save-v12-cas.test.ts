import {describe,expect,it,vi} from "vitest";
import {boundOwner,isNativeCloudSyncEligible,saveDigest,syncNativeSave,readNativeCloudSave,resumeNativeCloudSave,type CloudApi,type CloudRecord} from "./creator-cloud-sync";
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
const wowSave=(level=3)=>JSON.stringify({
  v:10,id,ruleset:"2024",level,ts:level,
  meta:{name:"Synthetic WoW Character"},
  dlcId:"wow-2026",wowClassId:"monk",wowSpecializationId:"monk.brewmaster",subConfirmed:true,
  wowProvider:{campaignId:"qaCampaignABC",manifestSha:"a".repeat(64),contentBundleSha:"b".repeat(64),sourceSnapshotSha:"c".repeat(64),revision:1},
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
    },
    remove:async(_id:string,expectedRevision:number)=>{if(!row||row._id!==_id||row.revision!==expectedRevision)throw Error("REVISION_CONFLICT");row=null;}
  };
  return {api,get row(){return row}};
}
const active=()=>true;

/** Owner ruling (2026-12-24) supersedes the PR #243/#246 release hold: v11
 * Life and v12 House Saves now sync like every other native Save. What stays
 * fail-closed is a rules-mode change under the same character ID — the Cloud
 * row must never be overwritten across modes (CLOUD_MODE_CHANGE_REQUIRES_COPY,
 * the same rule the server enforces) — plus the usual CAS/digest/ownership
 * guards. These tests pin both halves of that contract. */
describe("v11/v12/WoW sync after the 2026-12-24 owner ruling",()=>{
 it("House v12 is eligible and round-trips byte-for-byte with receipts intact",async()=>{
  const a=client(base(12,6)),b=client(),remote=backend();
  expect(isNativeCloudSyncEligible(base(12,6))).toBe(true);
  expect((await syncNativeSave(a,remote.api,owner,id,active)).revision).toBe(1);
  expect(remote.row?.originalJson).toBe(base(12,6));
  await readNativeCloudSave(b,remote.api,owner,"cloudHouseRow",active);
  expect(readLocalRaw(b,id)).toBe(base(12,6));
  expect(await saveDigest(readLocalRaw(b,id))).toBe(await saveDigest(base(12,6)));
  const stored=JSON.parse(readLocalRaw(b,id));
  expect(stored.houseP0).toEqual({profile:"house-2024-v0.48",hp:{"2":{roll:7,accepted:7}},compensation:{}});
  expect(stored.custom).toEqual({source:"canonical",saved:"unmodified"});
  expect(boundOwner(b,id)).toBe(owner);
 });
 it("Life v11 is eligible and round-trips byte-for-byte",async()=>{
  const a=client(base(11,5)),b=client(),remote=backend();
  expect(isNativeCloudSyncEligible(base(11,5))).toBe(true);
  expect((await syncNativeSave(a,remote.api,owner,id,active)).revision).toBe(1);
  await readNativeCloudSave(b,remote.api,owner,"cloudHouseRow",active);
  expect(readLocalRaw(b,id)).toBe(base(11,5));
  expect(JSON.parse(readLocalRaw(b,id)).houseBoonLifeNoAsi).toBe(true);
 });
 it("WoW v10 character syncs and reads back with its WoW identity fields intact",async()=>{
  const a=client(wowSave()),b=client(),remote=backend();
  expect(isNativeCloudSyncEligible(wowSave())).toBe(true);
  expect((await syncNativeSave(a,remote.api,owner,id,active)).revision).toBe(1);
  await readNativeCloudSave(b,remote.api,owner,"cloudHouseRow",active);
  expect(readLocalRaw(b,id)).toBe(wowSave());
  const stored=JSON.parse(readLocalRaw(b,id));
  expect(stored.dlcId).toBe("wow-2026");
  expect(stored.wowClassId).toBe("monk");
  expect(stored.wowProvider.campaignId).toBe("qaCampaignABC");
 });
 it("dual-device conflict behavior is unchanged for House v12",async()=>{
  const a=client(base(12,6)),b=client(),remote=backend();
  await syncNativeSave(a,remote.api,owner,id,active);
  await readNativeCloudSave(b,remote.api,owner,"cloudHouseRow",active);
  a.setItem(characterStorageKey(id),base(12,7));
  b.setItem(characterStorageKey(id),base(12,8));
  await syncNativeSave(a,remote.api,owner,id,active);
  await expect(syncNativeSave(b,remote.api,owner,id,active)).rejects.toThrow("REVISION_CONFLICT");
  expect(remote.row?.originalJson).toBe(base(12,7));
  expect(readLocalRaw(b,id)).toBe(base(12,8));
 });
});

describe("mode change under one character ID stays fail-closed",()=>{
 it("a bound v10 Cloud revision is not overwritten when a device upgrades locally to Life v11",async()=>{
  const a=client(base(10,4)),b=client(),remote=backend();
  expect((await syncNativeSave(a,remote.api,owner,id,active)).revision).toBe(1);
  await readNativeCloudSave(b,remote.api,owner,"cloudHouseRow",active);
  b.setItem(characterStorageKey(id),base(11,5));
  expect(validateCharacterJson(base(11,5)).saveVersion).toBe(11);
  expect(isNativeCloudSyncEligible(base(11,5))).toBe(true);
  await expect(syncNativeSave(b,remote.api,owner,id,active)).rejects.toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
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
  expect(isNativeCloudSyncEligible(base(12,6))).toBe(true);
  await expect(syncNativeSave(a,remote.api,owner,id,active)).rejects.toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
  await expect(syncNativeSave(b,remote.api,owner,id,active)).rejects.toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
  expect(remote.row?.originalJson).toBe(base(10,4));
  expect(readLocalRaw(a,id)).toBe(base(11,5));expect(readLocalRaw(b,id)).toBe(base(12,6));
 });
 it("F5 resume of a bound Save whose local mode changed never uploads",async()=>{
  const a=client(base(10,4)),remote=backend();
  await syncNativeSave(a,remote.api,owner,id,active);
  a.setItem(characterStorageKey(id),base(11,5));
  const guarded:CloudApi={...remote.api,upload:vi.fn(async()=>{throw Error("MUST_NOT_UPLOAD");})};
  await expect(resumeNativeCloudSave(a,guarded,owner,id,active)).rejects.toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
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
   .rejects.toThrow("LOCAL_REVISION_CONFLICT");
  expect(readLocalRaw(a,id)).toBe(base(11,5));
  expect(boundOwner(a,id)).toBe(owner);
 });
 it("foreign owner cannot read back House v12 into an empty local account",async()=>{
  const a=client(),remote=backend();
  await remote.api.upload({originalJson:base(12,6),expectedRevision:null,expectedOwnerId:owner});
  await expect(readNativeCloudSave(a,remote.api,"foreign-owner","cloudHouseRow",active))
   .rejects.toThrow("CLOUD_IDENTITY_MISMATCH");
  expect(a.getItem(characterStorageKey(id))).toBeNull();
  expect(boundOwner(a,id)).toBeNull();
 });
});
