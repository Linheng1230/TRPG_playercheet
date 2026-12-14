import {describe,expect,it,vi} from "vitest";
vi.mock("@convex-dev/auth/server",()=>({getAuthUserId:vi.fn(async(ctx:{uid:string|null})=>ctx.uid)}));
import {dmRoster,dmReadShared} from "../convex/campaigns";

function fixture(){
 const raw=JSON.stringify({v:10,ruleset:"2024",id:"local-a",meta:{name:"QA player"}});
 const docs:Record<string,any>={gm:{role:"admin"},other:{role:"admin"},player:{role:"user"},campaign:{ownerId:"gm"},character:{_id:"character",ownerId:"player",characterId:"local-a",ruleset:"2024",revision:1,originalJson:raw}};
 let shared=true,member=true;
 const share={campaignId:"campaign",characterId:"character",ownerId:"player"};
 const membership={campaignId:"campaign",userId:"player"};
 const db={
  get:async(id:string)=>docs[id]??null,
  query:(table:string)=>({withIndex:(_name:string,fn:any)=>{
   const filters:Record<string,string>={};
   const q={eq:(k:string,v:string)=>{filters[k]=v;return q;}};
   fn(q);
   const rows=(table==="characterShares"?(shared?[share]:[]):table==="memberships"?(member?[membership]:[]):[]).filter(row=>Object.entries(filters).every(([k,v])=>(row as any)[k]===v));
   return {collect:async()=>rows,unique:async()=>rows[0]??null};
  }})
 };
 return {docs,raw,ctx:(uid:string|null)=>({uid,db}),revoke:()=>{shared=false;},leave:()=>{member=false;}};
}
const roster=(f:ReturnType<typeof fixture>,uid:string|null="gm")=>(dmRoster as any)._handler(f.ctx(uid),{campaignId:"campaign"});
const read=(f:ReturnType<typeof fixture>,uid:string|null="gm",characterId="character")=>(dmReadShared as any)._handler(f.ctx(uid),{campaignId:"campaign",characterId});
describe("actual GM shared read handlers",()=>{
 it("returns only the authorized character and exact updated revision",async()=>{
  const f=fixture();
  expect(await roster(f)).toMatchObject([{id:"character",characterId:"local-a",revision:1}]);
  expect(await read(f)).toMatchObject({originalJson:f.raw,characterId:"local-a",revision:1});
  f.docs.character.revision=2;
  expect(await roster(f)).toMatchObject([{revision:2}]);expect(await read(f)).toMatchObject({revision:2});
 });
 it("denies unauthenticated access, players and non-owner admins",async()=>{
  const f=fixture();
  for(const [uid,error] of [[null,"UNAUTHENTICATED"],["player","GM_ONLY"],["other","FORBIDDEN"]] as const){
   await expect(roster(f,uid)).rejects.toThrow(error);await expect(read(f,uid)).rejects.toThrow(error);
  }
 });
 it("denies campaign owner after role downgrade",async()=>{
  const f=fixture();await read(f);f.docs.gm.role="user";
  await expect(roster(f)).rejects.toThrow("GM_ONLY");await expect(read(f)).rejects.toThrow("GM_ONLY");
 });
 it("denies an unshared character ID even in the owner's campaign",async()=>{
  const f=fixture();f.docs.otherCharacter={...f.docs.character,_id:"otherCharacter"};
  await expect(read(f,"gm","otherCharacter")).rejects.toThrow("SHARE_REVOKED");
 });
 it("immediately removes revoked shares from roster and denies direct read",async()=>{
  const f=fixture();await read(f);f.revoke();
  expect(await roster(f)).toEqual([]);await expect(read(f)).rejects.toThrow("SHARE_REVOKED");
 });
 it("denies member departure and ownership mismatch",async()=>{
  const f=fixture();f.leave();
  expect(await roster(f)).toEqual([]);await expect(read(f)).rejects.toThrow("SHARE_REVOKED");
  const g=fixture();g.docs.character.ownerId="other";
  expect(await roster(g)).toEqual([]);await expect(read(g)).rejects.toThrow("SHARE_REVOKED");
 });
 it("rechecks configured campaign mode on every roster and direct read, retaining legacy access",async()=>{
  const f=fixture();await read(f);
  f.docs.campaign.rulesMode="2024";
  expect(await roster(f)).toHaveLength(1);
  expect(await read(f)).toMatchObject({originalJson:f.raw});
  f.docs.campaign.rulesMode="2014";
  expect(await roster(f)).toEqual([]);
  await expect(read(f)).rejects.toThrow("CAMPAIGN_RULES_MODE_MISMATCH");
  f.docs.campaign.rulesMode="house";
  f.docs.character.originalJson=JSON.stringify({...JSON.parse(f.raw),v:11});
  expect(await roster(f)).toHaveLength(1);await read(f);
  f.docs.character.originalJson=f.raw;
  expect(await roster(f)).toEqual([]);
  await expect(read(f)).rejects.toThrow("CAMPAIGN_RULES_MODE_MISMATCH");
 });
});
