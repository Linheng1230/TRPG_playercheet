import {describe,it,expect,vi} from "vitest";
vi.mock("@convex-dev/auth/server",()=>({getAuthUserId:vi.fn(async()=> "u")}));
import {upload} from "../convex/characters";
import {share,dmReadShared,dmRoster} from "../convex/campaigns";
import {readWowCharacterScope,assertWowProviderBinding} from "../convex/lib/wowCharacterScope";
import {requireWowCharacterAccess} from "../convex/lib/wowCharacterAccess";
import {WOW_PRIVATE_LV1_3_MANIFEST_SHA256 as manifestSha,WOW_PRIVATE_LV1_3_CONTENT_BUNDLE_SHA256 as contentBundleSha,WOW_PRIVATE_LV1_3_SOURCE_SNAPSHOT_SHA256 as sourceSnapshotSha} from "../convex/lib/wowPrivateManifest";
const pins={manifestSha,contentBundleSha,sourceSnapshotSha};
const core={v:10,id:"char_test",ruleset:"2024",level:3};
const save={...core,dlcId:"wow-2026",wowClassId:"demon-hunter",wowSpecializationId:"demon-hunter.devourer",subConfirmed:true,wowProvider:{campaignId:"campaign_a",revision:1,...pins}};
const raw=(o:any=save)=>JSON.stringify(o);
const manifestJson=JSON.stringify({schemaVersion:1,dlcId:"wow-2026",sourceSnapshotSha,levels:[1,2,3],classes:[{id:"demon-hunter",minLevel:3},...Array.from({length:12},(_,i)=>({id:"c"+i,minLevel:1}))],specializations:[{id:"demon-hunter.devourer",classId:"demon-hunter"},...Array.from({length:39},(_,i)=>({id:"s"+i,classId:"c0"}))],progressionRows:Array.from({length:120},(_,i)=>({i})),records:Object.fromEntries(Array.from({length:47},(_,i)=>["r"+i,{i}]))});
const row={campaignId:"campaign_a",revision:1,...pins,manifestJson};
function ctx(opts:{member?:boolean;owner?:boolean;provider?:any;campaign?:boolean}={}){
 const db={normalizeId:vi.fn((_t:string,id:string)=>id==="campaign_a"?id:null),get:vi.fn(async()=>opts.campaign===false?null:{ownerId:opts.owner?"u":"gm"}),query:vi.fn((table:string)=>({withIndex:()=>({unique:async()=>table==="memberships"?(opts.member===false?null:{userId:"u"}):opts.provider===undefined?row:opts.provider})}))};
 return {db} as any;
}
describe("WoW character scope and GM access",()=>{
 it("preserves ordinary characters without campaign lookup",async()=>{const c=ctx();expect(await requireWowCharacterAccess(c,"u" as any,raw(core))).toBeNull();expect(c.db.get).not.toHaveBeenCalled()});
 it("allows valid member",async()=>expect(await requireWowCharacterAccess(ctx(),"u" as any,raw(),"campaign_a" as any)).toMatchObject({classId:"demon-hunter",level:3}));
 it("allows campaign owner",async()=>expect(await requireWowCharacterAccess(ctx({owner:true,member:false}),"u" as any,raw())).not.toBeNull());
 it("rejects another campaign",async()=>expect(requireWowCharacterAccess(ctx(),"u" as any,raw(),"campaign_b" as any)).rejects.toThrow("WOW_CHARACTER_WRONG_CAMPAIGN"));
 it("rejects removed membership",async()=>expect(requireWowCharacterAccess(ctx({member:false}),"u" as any,raw())).rejects.toThrow("WOW_CHARACTER_NOT_MEMBER"));
 it("rejects deleted campaign",async()=>expect(requireWowCharacterAccess(ctx({campaign:false}),"u" as any,raw())).rejects.toThrow("WOW_CHARACTER_CAMPAIGN_INVALID"));
 it("rejects removed provider",async()=>expect(requireWowCharacterAccess(ctx({provider:null}),"u" as any,raw())).rejects.toThrow("WOW_CHARACTER_PROVIDER_MISMATCH"));
 it("rejects changed provider revision",()=>expect(()=>assertWowProviderBinding(readWowCharacterScope(raw())!,{...row,revision:2})).toThrow("WOW_CHARACTER_PROVIDER_MISMATCH"));
 it("rejects changed hash",()=>expect(()=>assertWowProviderBinding(readWowCharacterScope(raw())!,{...row,manifestSha:"f".repeat(64)})).toThrow("WOW_CHARACTER_PROVIDER_MISMATCH"));
 it("rejects partial scope",()=>expect(()=>readWowCharacterScope(raw({...save,dlcId:undefined}))).toThrow("WOW_CHARACTER_SCOPE_MISSING"));
 it("rejects below class minimum",()=>expect(()=>assertWowProviderBinding(readWowCharacterScope(raw({...save,level:2,wowSpecializationId:null}))!,row)).toThrow("WOW_CHARACTER_CLASS_LEVEL_INVALID"));
 it("rejects unconfirmed spec",()=>expect(()=>readWowCharacterScope(raw({...save,subConfirmed:false}))).toThrow("WOW_CHARACTER_SCOPE_INVALID"));
 it("rejects specialization from another class",()=>expect(()=>assertWowProviderBinding(readWowCharacterScope(raw({...save,wowSpecializationId:"s0"}))!,row)).toThrow("WOW_CHARACTER_SPECIALIZATION_INVALID"));
 it("does not add level 3 hard cap",()=>expect(()=>assertWowProviderBinding(readWowCharacterScope(raw({...save,level:20}))!,row)).not.toThrow());
});

function handlerCtx(opts:{member?:boolean;provider?:any;existing?:any;owner?:string}={}){
 const ch={_id:"char_doc",ownerId:"u",characterId:"char_test",revision:1,ruleset:"2024",originalJson:raw()};
 const link={_id:"share_doc",ownerId:"u",characterId:"char_doc",campaignId:"campaign_a"};
 const state={writes:[] as string[]};
 const db={normalizeId:(_t:string,id:string)=>id==="campaign_a"?id:null,
 get:async(id:string)=>id==="u"?{role:"admin"}:id==="campaign_a"?{_id:id,ownerId:opts.owner??"u"}:id==="char_doc"?ch:null,
 query:(table:string)=>({withIndex:()=>({unique:async()=>table==="memberships"?(opts.member===false?null:{userId:"u"}):table==="wowRuleManifests"?(opts.provider===undefined?row:opts.provider):table==="characters"?(opts.existing??null):table==="characterShares"?link:null,collect:async()=>table==="characterShares"?[link]:[]})}),
 insert:async(table:string)=>{state.writes.push("insert:"+table);return "new_doc"},
 patch:async(id:string)=>{state.writes.push("patch:"+id)}};
 return {ctx:{db} as any,state,ch};
}
describe("WoW guards at actual Convex handler entry points (synthetic DB)",()=>{
 it("upload valid scope, exact original JSON route",async()=>{const {ctx,state}=handlerCtx();await expect((upload as any)._handler(ctx,{originalJson:raw(),expectedRevision:null})).resolves.toMatchObject({revision:1});expect(state.writes).toEqual(["insert:characters"])});
 it("upload missing provider rejects without write",async()=>{const {ctx,state}=handlerCtx({provider:null});await expect((upload as any)._handler(ctx,{originalJson:raw(),expectedRevision:null})).rejects.toThrow("WOW_CHARACTER_PROVIDER_MISMATCH");expect(state.writes).toEqual([])});
 it("upload cannot downgrade existing WoW save to core",async()=>{const {ctx,state}=handlerCtx({existing:{_id:"char_doc",revision:1,originalJson:raw()}});await expect((upload as any)._handler(ctx,{originalJson:raw(core),expectedRevision:1})).rejects.toThrow("WOW_CHARACTER_SCOPE_CHANGE_REQUIRES_MIGRATION");expect(state.writes).toEqual([])});
 it("share validates provider even for existing share",async()=>{const {ctx,state}=handlerCtx({provider:null});await expect((share as any)._handler(ctx,{campaignId:"campaign_a",characterId:"char_doc"})).rejects.toThrow("WOW_CHARACTER_PROVIDER_MISMATCH");expect(state.writes).toEqual([])});
 it("GM read exact save when entitled",async()=>{const {ctx}=handlerCtx();await expect((dmReadShared as any)._handler(ctx,{campaignId:"campaign_a",characterId:"char_doc"})).resolves.toMatchObject({originalJson:raw()})});
 it("GM read and roster fail closed after provider removal",async()=>{const {ctx}=handlerCtx({provider:null});await expect((dmReadShared as any)._handler(ctx,{campaignId:"campaign_a",characterId:"char_doc"})).rejects.toThrow("WOW_CHARACTER_PROVIDER_MISMATCH");await expect((dmRoster as any)._handler(ctx,{campaignId:"campaign_a"})).resolves.toEqual([])});
});
