import {describe,expect,it,vi} from "vitest";
vi.mock("@convex-dev/auth/server",()=>({getAuthUserId:vi.fn(async(ctx:{uid:string|null})=>ctx.uid)}));
import {create,createWithMode,setInitialRulesMode,share} from "../convex/campaigns";
import {assertCampaignCharacterMode} from "../convex/lib/campaignMode";
import {cloudModeIdentity} from "../convex/lib/characterPayload";

const save=(ruleset:"2014"|"2024",extra:Record<string,unknown>={})=>JSON.stringify({v:10,ruleset,id:"qa-mode-character",...extra});
const house=save("2024",{v:12,houseP0:{profile:"house-2024-v0.48",hp:{}}});
const legacyFeat=save("2024",{asi:{"4":{t:"feat",feat:"Synthetic",houseFeatMode:"house-2024-life-no-ability-increase"}}});
const wow=save("2024",{dlcId:"wow-2026",wowProvider:{campaignId:"campaign"}});

function fixture(mode?:"2014"|"2024"|"house"|"wow",raw=save("2024"),shareCount=0){
 const inserted:any[]=[];
 const docs:Record<string,any>={gm:{role:"admin"},other:{role:"admin"},player:{role:"user"},campaign:{_id:"campaign",ownerId:"gm",...(mode?{rulesMode:mode}:{})},character:{ownerId:"player",originalJson:raw}};
 const membership={campaignId:"campaign",userId:"player"};
 const shares=Array.from({length:shareCount},()=>({campaignId:"campaign",characterId:"character",ownerId:"player"}));
 const db={get:async(id:string)=>docs[id]??null,insert:async(table:string,row:any)=>{inserted.push({table,row});return "new-id";},
  patch:async(id:string,row:any)=>{inserted.push({table:id,row});Object.assign(docs[id],row);},
  query:(table:string)=>({withIndex:(_name:string,fn:any)=>{
   const filters:Record<string,string>={};const q={eq:(k:string,v:string)=>{filters[k]=v;return q;}};fn(q);
   const rows=(table==="memberships"?[membership]:table==="characterShares"?shares:[]).filter(row=>Object.entries(filters).every(([k,v])=>(row as any)[k]===v));
   return {unique:async()=>rows[0]??null,collect:async()=>rows,take:async(n:number)=>rows.slice(0,n)};
  }})};
 return {inserted,docs,shares,ctx:(uid:string|null)=>({uid,db})};
}

describe("campaign mode contract",()=>{
 it("uses the existing native mode identity and enforces WoW campaign binding",()=>{
  for(const [mode,raw] of [["2014",save("2014")],["2024",save("2024")],["house",save("2024",{v:11})],["house",house],["house",legacyFeat],["house",save("2024",{method:"double-ordered"})],["wow",wow]] as const)
   expect(()=>assertCampaignCharacterMode(mode,"campaign",raw)).not.toThrow();
  for(const [mode,raw] of [["2014",save("2024")],["2024",house],["2024",legacyFeat],["2024",save("2024",{v:11})],["house",save("2024")],["wow",save("2024")],["2024",wow],["2014",save("2014",{dlcId:"unknown"})]] as const)
   expect(()=>assertCampaignCharacterMode(mode,"campaign",raw)).toThrow("CAMPAIGN_RULES_MODE_MISMATCH");
  expect(()=>assertCampaignCharacterMode("wow","other",wow)).toThrow("CAMPAIGN_RULES_MODE_MISMATCH");
  expect(()=>assertCampaignCharacterMode(undefined,"campaign",save("2014"))).not.toThrow();
 });
 it("detects an ASI marker only on a 2024 legacy save",()=>{
  expect(cloudModeIdentity(legacyFeat)).toBe("2024:legacy-house");
  expect(cloudModeIdentity(save("2024",{bio:{notes:"house-2024-life-no-ability-increase"}}))).toBe("2024:core");
  expect(cloudModeIdentity(save("2014",{asi:{"4":{houseFeatMode:"house-2024-life-no-ability-increase"}}}))).toBe("2014:core");
  expect(cloudModeIdentity(save("2024",{asi:{"4":{houseFeatMode:"unknown"}}}))).toBe("2024:core");
 });
 it("stores the explicitly selected mode on the actual GM create handler",async()=>{
  const f=fixture();await (createWithMode as any)._handler(f.ctx("gm"),{name:"QA campaign",rulesMode:"house"});
  expect(f.inserted).toMatchObject([{table:"campaigns",row:{ownerId:"gm",name:"QA campaign",rulesMode:"house"}}]);
  await expect((createWithMode as any)._handler(f.ctx("player"),{name:"QA campaign",rulesMode:"2024"})).rejects.toThrow("GM_ONLY");
  const old=fixture();await (create as any)._handler(old.ctx("gm"),{name:"Old client"});
  expect(old.inserted[0].row).not.toHaveProperty("rulesMode");
 });
 it("enforces matching mode on the actual share handler before inserting",async()=>{
  for(const [mode,raw] of [["2014",save("2014")],["2024",save("2024")],["house",house]] as const){
   const f=fixture(mode,raw);
   await (share as any)._handler(f.ctx("player"),{campaignId:"campaign",characterId:"character"});
   expect(f.inserted).toHaveLength(1);
  }
  for(const [mode,raw] of [["2014",save("2024")],["2024",house],["house",save("2024")]] as const){
   const f=fixture(mode,raw);
   await expect((share as any)._handler(f.ctx("player"),{campaignId:"campaign",characterId:"character"})).rejects.toThrow("CAMPAIGN_RULES_MODE_MISMATCH");
   expect(f.inserted).toHaveLength(0);
  }
  const legacy=fixture(undefined,save("2024"));
  await (share as any)._handler(legacy.ctx("player"),{campaignId:"campaign",characterId:"character"});
  expect(legacy.inserted).toHaveLength(1);
 });
 it("sets a legacy mode only after checking every existing share, atomically",async()=>{
  const ok=fixture(undefined,save("2014"),2);
  expect(await (setInitialRulesMode as any)._handler(ok.ctx("gm"),{campaignId:"campaign",rulesMode:"2014"})).toEqual({checkedShares:2});
  expect(ok.inserted).toEqual([{table:"campaign",row:{rulesMode:"2014"}}]);
  const bad=fixture(undefined,save("2024"),1);
  await expect((setInitialRulesMode as any)._handler(bad.ctx("gm"),{campaignId:"campaign",rulesMode:"2014"})).rejects.toThrow("CAMPAIGN_RULES_MODE_MISMATCH");
  expect(bad.inserted).toEqual([]);
  const mixed=fixture(undefined,save("2014"),1);
  mixed.docs.second={ownerId:"player",originalJson:save("2024")};
  mixed.shares.push({campaignId:"campaign",characterId:"second",ownerId:"player"});
  await expect((setInitialRulesMode as any)._handler(mixed.ctx("gm"),{campaignId:"campaign",rulesMode:"2014"})).rejects.toThrow("CAMPAIGN_RULES_MODE_MISMATCH");
  expect(mixed.inserted).toEqual([]);
  const missing=fixture(undefined,save("2014"),1);delete missing.docs.character;
  await expect((setInitialRulesMode as any)._handler(missing.ctx("gm"),{campaignId:"campaign",rulesMode:"2014"})).rejects.toThrow("CAMPAIGN_SHARE_INVALID");
  expect(missing.inserted).toEqual([]);
  const departed=fixture(undefined,save("2014"),1);
  departed.docs.character.ownerId="former";
  departed.shares[0].ownerId="former";
  await expect((setInitialRulesMode as any)._handler(departed.ctx("gm"),{campaignId:"campaign",rulesMode:"2014"})).rejects.toThrow("CAMPAIGN_SHARE_INVALID");
  expect(departed.inserted).toEqual([]);
  const excessive=fixture(undefined,save("2024"),201);
  await expect((setInitialRulesMode as any)._handler(excessive.ctx("gm"),{campaignId:"campaign",rulesMode:"2024"})).rejects.toThrow("CAMPAIGN_MODE_TOO_MANY_SHARES");
  expect(excessive.inserted).toEqual([]);
  for(const uid of ["player","other"]){const f=fixture();await expect((setInitialRulesMode as any)._handler(f.ctx(uid),{campaignId:"campaign",rulesMode:"2024"})).rejects.toThrow();expect(f.inserted).toEqual([])}
  await expect((setInitialRulesMode as any)._handler(ok.ctx("gm"),{campaignId:"campaign",rulesMode:"2024"})).rejects.toThrow("CAMPAIGN_MODE_ALREADY_SET");
 });
});
