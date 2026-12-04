/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { anyApi } from "convex/server";
import { describe, expect, it, vi } from "vitest";
import schema from "../convex/schema";
import { createRequire } from "node:module";
import type { ActionCtx } from "../convex/_generated/server";
import { syncExistingGoogleSheet } from "../convex/lib/googleSheetCoordinator";
const {snapshot,grid}=createRequire(import.meta.url)("../../tests/qa-google-sheet-transport-5r.cjs");
// Actual transaction handlers and authz; synthetic session adapter only.
vi.mock("@convex-dev/auth/server", () => ({
  getAuthUserId: async (ctx: {auth:{getUserIdentity():Promise<{subject:string}|null>}}) => (await ctx.auth.getUserIdentity())?.subject ?? null,
}));
const modules = import.meta.glob("../convex/**/*.{ts,js}");
const locks = anyApi.googleSheetLocks;
const raw = (id: string, name="QA") => JSON.stringify({v:10,ruleset:"2024",id,meta:{name}});
async function setup() {
  const t = convexTest(schema, modules);
  const seed = await t.run(async ctx => {
    const owner = await ctx.db.insert("users",{role:"user",createdAt:1});
    const other = await ctx.db.insert("users",{role:"user",createdAt:1});
    const char = await ctx.db.insert("characters",{ownerId:owner,characterId:"char-A",originalJson:raw("char-A"),saveVersion:10,ruleset:"2024",revision:1,updatedAt:1});
    const second = await ctx.db.insert("characters",{ownerId:owner,characterId:"char-B",originalJson:raw("char-B"),saveVersion:10,ruleset:"2024",revision:1,updatedAt:1});
    const foreign = await ctx.db.insert("characters",{ownerId:other,characterId:"char-A",originalJson:raw("char-A"),saveVersion:10,ruleset:"2024",revision:1,updatedAt:1});
    return {owner,other,char,second,foreign};
  });
  const a=t.withIdentity({subject:seed.owner,issuer:"qa-device-a"}),b=t.withIdentity({subject:seed.owner,issuer:"qa-device-b"}),c=t.withIdentity({subject:seed.other,issuer:"qa-other"});
  const op={characterDocId:seed.char,spreadsheetId:"qa-sheet",operationId:"operation-a-12345678",expectedRevision:1};
  const args={...op,templateId:"qa-template",originalJson:raw("char-A")};
  const state=()=>t.run(ctx=>ctx.db.query("googleSheetLinks").collect());
  const save=()=>a.mutation(anyApi.characters.upload,{originalJson:raw("char-A","QA updated"),expectedRevision:1});
  return {t,a,b,c,seed,op,args,state,save};
}
describe("V5.5.1 persistent transaction lock",()=>{
  it("allows exactly one of two concurrent sessions to acquire the same revision, rejects reentry",async()=>{
    const {a,b,args,state}=await setup();
    const r=await Promise.allSettled([a.mutation(locks.begin,args),b.mutation(locks.begin,{...args,operationId:"operation-b-12345678"})]);
    expect(r.filter(x=>x.status==="fulfilled")).toHaveLength(1);
    expect(r.filter(x=>x.status==="rejected")).toHaveLength(1);
    expect(await state()).toHaveLength(1);
    const row=(await state())[0];
    await expect(a.mutation(locks.begin,{...args,operationId:row.pending!.operationId})).rejects.toThrow("SHEET_SYNC_BUSY");
  });
  it("rejects missing session, foreign owner, stale version, modified snapshot and mother",async()=>{
    const {t,a,c,args,state}=await setup();
    await expect(t.mutation(locks.begin,args)).rejects.toThrow("UNAUTHENTICATED");
    await expect(c.mutation(locks.begin,args)).rejects.toThrow("FORBIDDEN");
    await expect(a.mutation(locks.begin,{...args,expectedRevision:2})).rejects.toThrow("REVISION_CONFLICT");
    await expect(a.mutation(locks.begin,{...args,originalJson:raw("char-A","changed")})).rejects.toThrow("REVISION_CONFLICT");
    await expect(a.mutation(locks.begin,{...args,spreadsheetId:args.templateId})).rejects.toThrow("INVALID_SHEET_OPERATION");
    expect(await state()).toHaveLength(0);
  });
  it("enforces one spreadsheet across characters/accounts and stable same-file binding",async()=>{
    const {a,c,seed,op,args,state}=await setup();
    await a.mutation(locks.begin,args);
    await a.mutation(locks.finish,{...op,outcome:"not_sent"});
    await expect(a.mutation(locks.begin,{...args,characterDocId:seed.second,originalJson:raw("char-B")})).rejects.toThrow("SHEET_ALREADY_BOUND");
    await expect(c.mutation(locks.begin,{...args,characterDocId:seed.foreign})).rejects.toThrow("SHEET_ALREADY_BOUND");
    await expect(a.mutation(locks.begin,{...args,spreadsheetId:"replacement"})).rejects.toThrow("SHEET_BINDING_CONFLICT");
    expect(await state()).toHaveLength(1);
  });
  it("rejects a dispatch when the character was saved by another device after reservation",async()=>{
    const {a,b,op,args,save,state}=await setup();
    await a.mutation(locks.begin,args);
    expect((await save()).revision).toBe(2);
    await expect(b.mutation(locks.markDispatched,op)).rejects.toThrow("REVISION_CONFLICT");
    await a.mutation(locks.finish,{...op,outcome:"not_sent"});
    expect((await state())[0].lastVerifiedRevision).toBe(0);
    await expect(a.mutation(locks.begin,args)).rejects.toThrow("REVISION_CONFLICT");
  });
  it("serializes old dispatched write and new cloud save, then accepts newer revision",async()=>{
    const {a,b,op,args,save,state}=await setup();
    await a.mutation(locks.begin,args);
    await a.mutation(locks.markDispatched,op);
    await expect(a.mutation(locks.markDispatched,op)).rejects.toThrow("SHEET_ALREADY_DISPATCHED");
    await expect(b.mutation(locks.finish,{...op,operationId:"different-operation",outcome:"verified"})).rejects.toThrow("SHEET_LOCK_LOST");
    await expect(b.mutation(locks.finish,{...op,outcome:"not_sent"})).rejects.toThrow("SHEET_OUTCOME_UNCERTAIN");
    await save();
    const next={...args,operationId:"operation-b-12345678",expectedRevision:2,originalJson:raw("char-A","QA updated")};
    await expect(b.mutation(locks.begin,next)).rejects.toThrow("SHEET_SYNC_BUSY");
    expect(await a.mutation(locks.finish,{...op,outcome:"verified"})).toEqual({pending:false,verifiedRevision:1,currentRevision:2});
    await b.mutation(locks.begin,next);
    const {templateId:_,originalJson:__,...nextOp}=next;
    await b.mutation(locks.markDispatched,nextOp);
    await b.mutation(locks.finish,{...nextOp,outcome:"verified"});
    await expect(a.mutation(locks.finish,{...op,outcome:"verified"})).rejects.toThrow("SHEET_LOCK_LOST");
    expect((await state())[0].lastVerifiedRevision).toBe(2);
  });
  it("does not expire ambiguous write locks, even after a week",async()=>{
    const {a,b,op,args,save,state,t}=await setup();
    await a.mutation(locks.begin,args);
    await a.mutation(locks.markDispatched,op);
    await a.mutation(locks.finish,{...op,outcome:"uncertain"});
    await save();
    await t.run(async ctx=>{const row=await ctx.db.query("googleSheetLinks").unique();await ctx.db.patch(row!._id,{pending:{...row!.pending!,startedAt:Date.now()-7*86400000}})});
    await expect(b.mutation(locks.begin,{...args,expectedRevision:2,originalJson:raw("char-A","QA updated")})).rejects.toThrow("SHEET_OUTCOME_UNCERTAIN");
    await expect(a.mutation(locks.finish,{...op,outcome:"verified"})).rejects.toThrow("SHEET_OUTCOME_UNCERTAIN");
    expect((await state())[0].pending?.phase).toBe("uncertain");
  });
});

describe("coordinator + Convex transaction + actual preview transport (Google mock)",()=>{
  async function harness() {
    const f=await setup();
    const source=await f.a.query(locks.getSource,{characterDocId:f.seed.char,expectedRevision:1,originalJson:f.args.originalJson});
    const ctx=(client:typeof f.a)=>({runQuery:client.query,runMutation:client.mutation}) as unknown as ActionCtx;
    const input={characterDocId:f.seed.char,expectedRevision:1,originalJson:f.args.originalJson,snapshot,spreadsheetId:f.args.spreadsheetId,templateId:f.args.templateId};
    const g=(revision:number)=>grid(revision,{identity:source.identity,fileId:input.spreadsheetId});
    // Simulate a pre-provisioned sheet with revision zero using the already tested
    // template. No production file, account or credential is used.
    let current=g(1);
    const hidden=current.sheets.find((s:any)=>s.properties.title==="網站同步資料");
    hidden.data.find((d:any)=>d.startRow===3&&d.startColumn===1).rowData[0].values[0].effectiveValue.numberValue=0;
    let writes=0;
    const api={getFile:async()=>({id:input.spreadsheetId,mimeType:"application/vnd.google-apps.spreadsheet",ownedByMe:true,trashed:false,capabilities:{canEdit:true},appProperties:{dnd5rAccount:source.identity.accountKey,dnd5rCharacter:source.identity.characterId}}),getGrid:async()=>current,write:async (_file:string,_requests:unknown[])=>{writes++;current=g(1);return {spreadsheetId:input.spreadsheetId}}};
    return {...f,ctx,input,api,g,setGrid:(v:any)=>{current=v},writes:()=>writes};
  }
  it("dispatches once, verifies the entire result, then same-revision retry reads only",async()=>{
    const h=await harness();
    const r=await syncExistingGoogleSheet(h.ctx(h.a),h.input,h.api);
    expect(r).toMatchObject({verified:true,readyForLive:false,revision:1,syncPending:false});
    expect(h.writes()).toBe(1);
    const repeated=await syncExistingGoogleSheet(h.ctx(h.b),h.input,h.api);
    expect(repeated).toMatchObject({verified:true,unchanged:true});
    expect(h.writes()).toBe(1);expect((await h.state())[0]).toMatchObject({lastVerifiedRevision:1});
    expect((await h.state())[0].pending).toBeUndefined();
  });
  it("keeps the pending lock when a dispatch result cannot be verified",async()=>{
    const h=await harness();let attempts=0;
    const broken={...h.api,write:async()=>{attempts++;throw Error("simulated network interruption")}};
    await expect(syncExistingGoogleSheet(h.ctx(h.a),h.input,broken)).rejects.toThrow("WRITE_OUTCOME_UNCERTAIN");
    expect((await h.state())[0].pending?.phase).toBe("uncertain");
    await expect(syncExistingGoogleSheet(h.ctx(h.b),h.input,broken)).rejects.toThrow("SHEET_OUTCOME_UNCERTAIN");
    expect(attempts).toBe(1);
  });
  it("rejects a foreign Google owner before establishing any cloud link",async()=>{
    const h=await harness();
    await expect(syncExistingGoogleSheet(h.ctx(h.a),h.input,{...h.api,getFile:async()=>({...await h.api.getFile(),ownedByMe:false})})).rejects.toThrow("FILE_BINDING_MISMATCH");
    expect(await h.state()).toHaveLength(0);expect(h.writes()).toBe(0);
  });
  it("holds the lock across an in-flight Google write while another device saves",async()=>{
    const h=await harness();
    let signal!:()=>void,release!:()=>void;
    const started=new Promise<void>(r=>{signal=r}),blocked=new Promise<void>(r=>{release=r});
    const slow={...h.api,write:async(f:string,r:unknown[])=>{signal();await blocked;return h.api.write(f,r)}};
    const running=syncExistingGoogleSheet(h.ctx(h.a),h.input,slow);
    await started;
    await h.save();
    try{
      await expect(syncExistingGoogleSheet(h.ctx(h.b),{...h.input,expectedRevision:2,originalJson:raw("char-A","QA updated")},h.api)).rejects.toThrow("SHEET_SYNC_BUSY");
    }finally{release()}
    expect(await running).toMatchObject({verified:true,revision:1,currentRevision:2,syncPending:true});
    expect(h.writes()).toBe(1);
  });
});
