import {describe,expect,it,vi} from "vitest";
import {boundOwner,isNativeCloudSyncEligible,readNativeCloudSave,resumeNativeCloudSave,syncNativeSave,type CloudApi,type CloudRecord} from "./creator-cloud-sync";
import {characterStorageKey,importCloudSaveToLocal,readLocalRaw,type RosterStorage} from "./local-roster";
import {upload,getMineForDownload} from "../convex/characters";
import {createUserGoogle} from "../convex/users";
vi.mock("@convex-dev/auth/server",()=>({getAuthUserId:vi.fn(async()=>"ownerA")}));
const id="cP0Test";
const raw=(hp=21,ts=1)=>JSON.stringify({v:10,ruleset:"2024",id,meta:{name:"合成角色"},play:{hp},ts});
function storage(seed?:string):RosterStorage{
 const m=new Map<string,string>();const s={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}};
 if(seed)importCloudSaveToLocal(s,seed);
 return s;
}
function backend(){
 let row:CloudRecord|null=null;
 const api:CloudApi={list:async()=>row?[{_id:row._id,characterId:row.characterId,revision:row.revision}]:[],
 read:async()=>{if(!row)throw Error("MISSING");return {...row}},
 upload:async(args)=>{if(args.expectedOwnerId!=="ownerA")throw Error("ACCOUNT_CHANGED");
 if((row?.revision??null)!==args.expectedRevision)throw Error("REVISION_CONFLICT");
 row={_id:"cloudRow",ownerId:"ownerA",characterId:id,originalJson:args.originalJson,revision:(row?.revision??0)+1};return{id:row._id,revision:row.revision}},
 remove:async(_id:string,expectedRevision:number)=>{if(!row||row._id!==_id||row.revision!==expectedRevision)throw Error("REVISION_CONFLICT");row=null}};
 return {api,get row(){return row}};
}
const current=()=>true;
describe("existing Convex upload/read adapter (fixture transport, not hosted runtime)",()=>{
 it("explicitly binds, saves, ignores bookkeeping timestamp and reads on another device",async()=>{
  const a=storage(raw()),b=storage(),server=backend();
  expect((await syncNativeSave(a,server.api,"ownerA",id,current)).revision).toBe(1);
  a.setItem(characterStorageKey(id),raw(21,2));
  expect((await syncNativeSave(a,server.api,"ownerA",id,current)).revision).toBe(1);
  a.setItem(characterStorageKey(id),raw(17,3));
  expect((await syncNativeSave(a,server.api,"ownerA",id,current)).revision).toBe(2);
  await readNativeCloudSave(b,server.api,"ownerA","cloudRow",current);
  expect(readLocalRaw(b,id)).toBe(raw(17,3));expect(boundOwner(b,id)).toBe("ownerA");
  b.setItem(characterStorageKey(id),raw(15,4));
  await syncNativeSave(b,server.api,"ownerA",id,current);
  await readNativeCloudSave(a,server.api,"ownerA","cloudRow",current);
  expect(readLocalRaw(a,id)).toBe(raw(15,4));
 });
 it("does not overwrite dirty local edits or a newer remote revision",async()=>{
  const a=storage(raw()),b=storage(),server=backend();
  await syncNativeSave(a,server.api,"ownerA",id,current);
  await readNativeCloudSave(b,server.api,"ownerA","cloudRow",current);
  a.setItem(characterStorageKey(id),raw(10));b.setItem(characterStorageKey(id),raw(11));
  await syncNativeSave(b,server.api,"ownerA",id,current);
  await expect(syncNativeSave(a,server.api,"ownerA",id,current)).rejects.toThrow("REVISION_CONFLICT");
  await expect(readNativeCloudSave(a,server.api,"ownerA","cloudRow",current)).rejects.toThrow("LOCAL_REVISION_CONFLICT");
  expect(readLocalRaw(a,id)).toBe(raw(10));expect(server.row?.originalJson).toBe(raw(11));
 });
 it("rejects unproved ownership and account switches, never automatically merges",async()=>{
  const a=storage(raw()),server=backend();
  await syncNativeSave(a,server.api,"ownerA",id,current);
  await expect(syncNativeSave(a,server.api,"ownerB",id,current)).rejects.toThrow("LOCAL_ACCOUNT_MISMATCH");
  await expect(readNativeCloudSave(storage(),server.api,"ownerB","cloudRow",current)).rejects.toThrow("CLOUD_IDENTITY_MISMATCH");
  await expect(syncNativeSave(storage(raw()),server.api,"ownerA",id,()=>false)).rejects.toThrow("ACCOUNT_CHANGED");
  const other=storage(raw(9));await expect(syncNativeSave(other,server.api,"ownerA",id,current)).rejects.toThrow("REVISION_CONFLICT");
  expect(server.row?.originalJson).toBe(raw());
 });
});

describe("P0 cross-browser F5 cloud revision recovery, synthetic Lv4 to Lv6",()=>{
 const leveled=(level:number,ts=1)=>JSON.stringify({...JSON.parse(raw(21,ts)),level});
 it("proves the original F5 upload-only path rejects a clean older Lv4 after cloud advances to Lv6",async()=>{
  const brave=storage(leveled(4)),chrome=storage(),server=backend();
  await syncNativeSave(brave,server.api,"ownerA",id,current);
  await readNativeCloudSave(chrome,server.api,"ownerA","cloudRow",current);
  chrome.setItem(characterStorageKey(id),leveled(6,2));
  await syncNativeSave(chrome,server.api,"ownerA",id,current);
  // This is the old resuming call, NOT the new safe read path.
  await expect(syncNativeSave(brave,server.api,"ownerA",id,current)).rejects.toThrow("REVISION_CONFLICT");
  expect(readLocalRaw(brave,id)).toBe(leveled(4));
  expect(server.row?.revision).toBe(2);
 });
 it("F5 on a clean bound Brave Lv4 safely fast-forwards cloud Chrome Lv6 and never uploads old data",async()=>{
  const brave=storage(leveled(4)),chrome=storage(),server=backend();
  await syncNativeSave(brave,server.api,"ownerA",id,current);
  await readNativeCloudSave(chrome,server.api,"ownerA","cloudRow",current);
  chrome.setItem(characterStorageKey(id),leveled(6,2));
  await syncNativeSave(chrome,server.api,"ownerA",id,current);
  expect(server.row?.revision).toBe(2);
  const noUpload:CloudApi={...server.api,upload:async()=>{throw Error("STALE_LOCAL_UPLOAD_FORBIDDEN");}};
  const resumed=await resumeNativeCloudSave(brave,noUpload,"ownerA",id,current);
  expect(resumed.refreshed).toBe(true);
  expect(resumed.record.revision).toBe(2);
  expect(readLocalRaw(brave,id)).toBe(leveled(6,2));
  expect(server.row?.originalJson).toBe(leveled(6,2));
  expect((await resumeNativeCloudSave(brave,noUpload,"ownerA",id,current)).refreshed).toBe(false);
 });
 it("a dirty Lv5 local copy must not overwrite newer cloud Lv6 or lose unsynced edits",async()=>{
  const brave=storage(leveled(4)),chrome=storage(),server=backend();
  await syncNativeSave(brave,server.api,"ownerA",id,current);
  await readNativeCloudSave(chrome,server.api,"ownerA","cloudRow",current);
  brave.setItem(characterStorageKey(id),leveled(5,3));
  chrome.setItem(characterStorageKey(id),leveled(6,4));
  await syncNativeSave(chrome,server.api,"ownerA",id,current);
  await expect(resumeNativeCloudSave(brave,server.api,"ownerA",id,current)).rejects.toThrow("LOCAL_REVISION_CONFLICT");
  expect(readLocalRaw(brave,id)).toBe(leveled(5,3));
  expect(server.row?.originalJson).toBe(leveled(6,4));
 });
 it("an unchanged cloud permits a dirty local Lv5 to update through existing CAS and F5 reads its own revision",async()=>{
  const brave=storage(leveled(4)),server=backend();
  await syncNativeSave(brave,server.api,"ownerA",id,current);
  brave.setItem(characterStorageKey(id),leveled(5,3));
  const changed=await resumeNativeCloudSave(brave,server.api,"ownerA",id,current);
  expect(changed.refreshed).toBe(false);
  expect(changed.record.revision).toBe(2);
  expect(server.row?.originalJson).toBe(leveled(5,3));
 });
 it("a changed backend payload at the same revision fails closed instead of silently overwriting",async()=>{
  const brave=storage(leveled(4)),server=backend();
  await syncNativeSave(brave,server.api,"ownerA",id,current);
  const altered:CloudApi={...server.api,read:async()=>({...server.row!,originalJson:leveled(6,8)})};
  await expect(resumeNativeCloudSave(brave,altered,"ownerA",id,current)).rejects.toThrow("CLOUD_BASELINE_MISMATCH");
  expect(readLocalRaw(brave,id)).toBe(leveled(4));
 });
 it("F5 does not adopt a linked character under a different account",async()=>{
  const brave=storage(leveled(4)),server=backend();
  await syncNativeSave(brave,server.api,"ownerA",id,current);
  await expect(resumeNativeCloudSave(brave,server.api,"ownerB",id,current)).rejects.toThrow("LOCAL_ACCOUNT_MISMATCH");
  expect(readLocalRaw(brave,id)).toBe(leveled(4));
 });
});
describe("actual Convex handlers, synthetic transaction stubs",()=>{
 it("new Google user is never promoted or matched by name/email",async()=>{
  const insert=vi.fn(async()=>"freshUser");
  const result=await (createUserGoogle as any)._handler({db:{insert}},{method:{name:"google",profile:{id:"fixture",email:"admin@example.test",name:"admin",emailVerified:true}}});
  expect(result).toBe("freshUser");
  expect(insert).toHaveBeenCalledWith("users",{role:"user",createdAt:expect.any(Number)});
 });
 it("guard denies switched session before character query or write",async()=>{
  const query=vi.fn();const insert=vi.fn();
  const ctx={db:{get:vi.fn(async()=>({role:"user"})),query,insert}};
  await expect((upload as any)._handler(ctx,{originalJson:raw(),expectedRevision:null,expectedOwnerId:"ownerB"})).rejects.toThrow("ACCOUNT_CHANGED");
  expect(query).not.toHaveBeenCalled();expect(insert).not.toHaveBeenCalled();
 });
 it("old clients can still create without the additive owner argument; read remains owner scoped",async()=>{
  const insert=vi.fn(async()=>"cloudRow");
  const ctx={db:{get:vi.fn(async(id:string)=>id==="ownerA"?{role:"user"}:{ownerId:"ownerB"}),query:()=>({withIndex:()=>({unique:async()=>null})}),insert}};
  expect(await (upload as any)._handler(ctx,{originalJson:raw(),expectedRevision:null})).toEqual({id:"cloudRow",revision:1});
  expect(insert).toHaveBeenCalledWith("characters",expect.objectContaining({ownerId:"ownerA",originalJson:raw()}));
  await expect((getMineForDownload as any)._handler(ctx,{id:"foreign"})).rejects.toThrow("FORBIDDEN");
 });
});

describe("all native modes sync under the 2026-12-24 owner ruling",()=>{
 const entry=(ext:Record<string,unknown>)=>JSON.stringify({...JSON.parse(raw()),...ext});
 const modes=[
  ["House v12",{v:12,houseP0:{profile:"house-2024-v0.48",hp:{}}}],
  ["Life v11",{v:11,houseBoonLifeNoAsi:true}],
  ["WoW class v10",{v:10,dlcId:"wow-2026",wowClassId:"monk",wowSpecializationId:"monk.brewmaster"}],
  ["House-only method v10",{v:10,method:"double-ordered"}],
  ["Legacy House marker v10",{v:10,asi:{"4":{t:"feat",houseFeatMode:"house-2024-life-no-ability-increase"}}}],
  ["WoW lineage v10",{v:10,spChoices:{wowOriginId:"elf:wowsptBloodElf00"}}],
 ] as const;
 for(const [mode,ext] of modes){
  it(mode+" is eligible, uploads, binds and resumes like any other Save",async()=>{
   const json=entry(ext),s=storage(json),server=backend();
   expect(isNativeCloudSyncEligible(json)).toBe(true);
   expect((await syncNativeSave(s,server.api,"ownerA",id,current)).revision).toBe(1);
   expect(server.row?.originalJson).toBe(json);
   expect(boundOwner(s,id)).toBe("ownerA");
   expect(readLocalRaw(s,id)).toBe(json);
   const resumed=await resumeNativeCloudSave(s,server.api,"ownerA",id,current);
   expect(resumed.refreshed).toBe(false);
   expect(resumed.record.revision).toBe(1);
  });
 }
 it("remote House v12 record imports and binds into a local roster",async()=>{
  const s=storage(),json=entry({v:12,houseP0:{profile:"house-2024-v0.48",hp:{}}});
  const calls={list:vi.fn(async()=>[]),upload:vi.fn(async()=>({id:"x",revision:1})),
   read:vi.fn(async()=>({_id:"remote",characterId:id,ownerId:"ownerA",revision:1,originalJson:json})),remove:vi.fn(async()=>{})};
  const record=await readNativeCloudSave(s,calls,"ownerA","remote",current);
  expect(record.originalJson).toBe(json);
  expect(readLocalRaw(s,id)).toBe(json);expect(boundOwner(s,id)).toBe("ownerA");
  expect(calls.upload).not.toHaveBeenCalled();expect(calls.list).not.toHaveBeenCalled();
 });
 it("a mode change under the same ID still fails closed instead of overwriting the Cloud row",async()=>{
  const s=storage(raw()),server=backend();
  await syncNativeSave(s,server.api,"ownerA",id,current);
  const house=entry({v:12,houseP0:{profile:"house-2024-v0.48",hp:{}}});
  s.setItem(characterStorageKey(id),house);
  await expect(syncNativeSave(s,server.api,"ownerA",id,current)).rejects.toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
  expect(server.row?.originalJson).toBe(raw());
  expect(readLocalRaw(s,id)).toBe(house);
 });
 it("2014 v9 and 2024 v10 original Saves keep normal Cloud upload, readback and ownership",async()=>{
  for(const [v,ruleset] of [[9,"2014"],[10,"2024"]] as const){
   const json=entry({v,ruleset,houseBoonLifeNoAsi:false});
   const s=storage(json),server=backend();
   expect(isNativeCloudSyncEligible(json)).toBe(true);
   expect((await syncNativeSave(s,server.api,"ownerA",id,current)).revision).toBe(1);
   expect(boundOwner(s,id)).toBe("ownerA");
   expect(readLocalRaw(s,id)).toBe(json);
  }
 });
 it("a rejected original upload never creates an unacknowledged local owner binding",async()=>{
  const json=raw(),s=storage(json);
  const calls={list:vi.fn(async()=>[]),upload:vi.fn(async()=>{throw Error("MOCK_BACKEND_REJECTS");}),
   read:vi.fn(async()=>{throw Error("UNEXPECTED_READ");}),remove:vi.fn(async()=>{})};
  await expect(syncNativeSave(s,calls,"ownerA",id,current)).rejects.toThrow("MOCK_BACKEND_REJECTS");
  expect(calls.upload).toHaveBeenCalledOnce();
  expect(boundOwner(s,id)).toBeNull();
  expect(readLocalRaw(s,id)).toBe(json);
 });
});


describe("owner binding only after acknowledged remote import",()=>{
 it("a rejected remote import leaves no unacknowledged account binding",async()=>{
  const s=storage(),json=raw();
  s.setItem("dnd5r:roster","{malformed");
  const calls={list:vi.fn(async()=>[]),upload:vi.fn(async()=>{throw Error("MUST_NOT_UPLOAD");}),
   read:vi.fn(async()=>({_id:"remote",characterId:id,ownerId:"ownerA",revision:1,originalJson:json})),remove:vi.fn(async()=>{})};
  await expect(readNativeCloudSave(s,calls,"ownerA","remote",current)).rejects.toThrow("ROSTER_CORRUPT");
  expect(boundOwner(s,id)).toBeNull();
  expect(s.getItem(characterStorageKey(id))).toBeNull();
  expect(s.getItem("dnd5r:roster")).toBe("{malformed");
  expect(calls.upload).not.toHaveBeenCalled();
 });
});


describe("a different-mode local tab must never downgrade a newer Cloud mode",()=>{
 it("a previously bound original v10 tab cannot overwrite a later-mode remote revision",async()=>{
  const local=raw(),s=storage(local);
  const later=JSON.stringify({...JSON.parse(raw()),v:12,houseP0:{profile:"house-2024-v0.48",hp:{}}});
  // Legitimate old clients may have kept a baseline for a remote row that subsequently upgraded.
  s.setItem("dnd5r:convex-sync:"+id,JSON.stringify({ownerId:"ownerA",baseline:{ownerId:"ownerA",revision:2,digest:"a".repeat(64)}}));
  const api:CloudApi={
   list:vi.fn(async()=>[{_id:"newerHouseRow",characterId:id,revision:2}]),
   read:vi.fn(async()=>({_id:"newerHouseRow",ownerId:"ownerA",characterId:id,revision:2,originalJson:later})),
   upload:vi.fn(async()=>({id:"newerHouseRow",revision:3})),
   remove:vi.fn(async()=>{}),
  };
  await expect(syncNativeSave(s,api,"ownerA",id,current)).rejects.toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
  await expect(resumeNativeCloudSave(s,api,"ownerA",id,current)).rejects.toThrow("CLOUD_MODE_CHANGE_REQUIRES_COPY");
  expect(api.upload).not.toHaveBeenCalled();
  expect(readLocalRaw(s,id)).toBe(local);
  expect(boundOwner(s,id)).toBe("ownerA");
 });
});

describe("live incoming update pre-commit protection",()=>{
 it("blocks an edit arriving during asynchronous remote read without changing the cache or baseline",async()=>{
  const desktop=storage(raw()),phone=storage(),server=backend();
  await syncNativeSave(desktop,server.api,"ownerA",id,current);
  await readNativeCloudSave(phone,server.api,"ownerA","cloudRow",current);
  phone.setItem(characterStorageKey(id),raw(12,2));
  await syncNativeSave(phone,server.api,"ownerA",id,current);
  const prior=desktop.getItem("dnd5r:convex-sync:"+id);
  let checked=0;
  await expect(resumeNativeCloudSave(desktop,server.api,"ownerA",id,current,()=>{
    checked++;throw Error("LOCAL_REVISION_CONFLICT");
  })).rejects.toThrow("LOCAL_REVISION_CONFLICT");
  expect(checked).toBe(1);expect(readLocalRaw(desktop,id)).toBe(raw());
  expect(desktop.getItem("dnd5r:convex-sync:"+id)).toBe(prior);
  expect(server.row?.originalJson).toBe(raw(12,2));
  expect((await resumeNativeCloudSave(desktop,server.api,"ownerA",id,current,()=>{checked++})).refreshed).toBe(true);
  expect(readLocalRaw(desktop,id)).toBe(raw(12,2));
 });
});

describe("semantic digest and existing binding compatibility",()=>{
 it("ignores nested object key order without manufacturing revisions, but preserves array order",async()=>{
  const one=JSON.stringify({...JSON.parse(raw()),gear:{armor:"",purchases:{},shopEquipped:{}}});
  const two=JSON.stringify({...JSON.parse(raw()),gear:{shopEquipped:{},purchases:{},armor:""}});
  const local=storage(one),server=backend();
  await syncNativeSave(local,server.api,"ownerA",id,current);
  local.setItem(characterStorageKey(id),two);
  expect((await syncNativeSave(local,server.api,"ownerA",id,current)).revision).toBe(1);
  expect(server.row?.originalJson).toBe(one);
 });
 it("migrates an acknowledged insertion-order digest without changing server revision",async()=>{
  const json=raw(),s=storage(json),server=backend();
  await syncNativeSave(s,server.api,"ownerA",id,current);
  const x=JSON.parse(json);delete x.ts;
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(x)))),b=>b.toString(16).padStart(2,"0")).join("");
  s.setItem("dnd5r:convex-sync:"+id,JSON.stringify({ownerId:"ownerA",baseline:{ownerId:"ownerA",revision:1,digest}}));
  expect((await resumeNativeCloudSave(s,server.api,"ownerA",id,current)).record.revision).toBe(1);
  expect(JSON.parse(s.getItem("dnd5r:convex-sync:"+id)!).baseline.digestVersion).toBe(2);
 });
});
